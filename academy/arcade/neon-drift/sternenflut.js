/* Neon Drift 11 · STERNENFLUT
 * Sternentor → Prismengarten → Uhrwerk → Sonnensturz → Tiefenriff → Flutstadt.
 * Die Zahl v bezeichnet eine Ecke der Streckenzeichnung. Streckenmeter und
 * Abzweige bleiben von der Grafikstufe unabhängig. */
window.ND_STERNENFLUT = (function(){
  "use strict";
  const T=window.THREE, C=window.ND_COAST, KIT=window.ND_SKYLINE.kit;
  const {ss,lerp,clamp,rng,canvas}=KIT;
  const V=T.Vector3, PI=Math.PI, PI2=2*PI, HW=8.5, WALL=12.6, STEP=3;
  const mobile=!!window.ndIsIPad || (window.matchMedia && matchMedia("(pointer:coarse)").matches);
  const CORNERS=[
    [760,520,112],[220,522,640],[-490,520,74], // 0–2 · Start und erste Driftkurve
    [-490,258,78],[-655,98,72],[-655,-165,66],
    [-335,-165,77],[-335,35,77],[-535,35,77], // 6–8 · 270° um die Sternenuhr
    [-535,-538,116],[505,-538,96],             // 9–10 · Katapult
    [505,-235,77],[244,-235,100],[95,-120,115],
    [95,150,64],[350,150,74],[530,15,72],[760,15,79]
  ];
  const HEIGHTS=[
    [0,33],[.38,36],[.74,35],[1.3,18],[1.63,12],[2,11],[2.67,10],
    [3.1,14],[4.2,0],[5,4],[5.53,7],[6,14],[7,28],[8,43],[8.65,60],
    [9,67],[9.26,74],[9.43,76],[9.57,67],[9.82,41],[10,36],[10.54,34],
    [11,14],[11.7,-9],[12.55,-19],[13,-20],[14,-14],[14.5,-8],[15,5],
    [16,8],[17,13],[17.52,25]
  ];
  const CRESTS=[{v:9.406,h:6.25,len:138},{v:14.27,h:2.45,len:87}];
  const SLIM=[[3.38,3.68,1.67,1.94,"PRISMENSPALT"],[11.73,12.5,2.52,2.94,"TIEFENRIFF"]];
  const TUN=[11.5,13.47];
  const TRACK={
    n:"Sternenflut",info:"Ab Runde 2 · Sturz auf die neue Lichtstraße",laps:3,bank:.115,weather:"none",
    skyline:true,sternenflut:true,hang:true,startX:316,mid:[52,-9],zoom:.079,
    cuts:[
      {v0:1.695,v1:2.64,side:1,name:"MONDSICHEL",wide:3.7,via:[[-371,483,12],[-430,431,11.3]],out:[[68,18],[31,8.5]]},
      {v0:9.783,v1:10.59,side:1,name:"LICHTSPRUNG",wide:3.6,via:[[380,-494,37],[445,-437,36]],out:[[65,16],[29,7.8]]}
    ],
    splits:[{v0:17.16,v1:17.82,extra:9.5,isl:3.65,kind:"tidal",name:"ZWILLINGSTOR"}],
    crests:CRESTS,catchers:[],narrows:[]
  };
  // Bewährte Kreisfillets, Abtastung und KI-Bremskurve aus dem V49-Streckenbau.
  function build(d) {
    var n = CORNERS.length, i, j, raw = [], mark = [];
    for (i = 0; i < n; i++) {
      var a = CORNERS[(i + n - 1) % n], b = CORNERS[i], c = CORNERS[(i + 1) % n];
      var ux = b[0] - a[0], uz = b[1] - a[1], ul = Math.hypot(ux, uz), vx = c[0] - b[0], vz = c[1] - b[1], vl = Math.hypot(vx, vz);
      ux /= ul; uz /= ul; vx /= vl; vz /= vl;
      var turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), tan = b[2] * Math.tan(Math.abs(turn) / 2);
      var px = b[0] - ux * tan, pz = b[1] - uz * tan, m = Math.max(2, Math.ceil(b[2] * Math.abs(turn) / 1.2)), h0 = Math.atan2(uz, ux), sg = Math.sign(turn), first = raw.length;
      for (j = 0; j <= m; j++) { var h = h0 + turn * j / m; raw.push([px + sg * b[2] * (Math.sin(h) - Math.sin(h0)), pz - sg * b[2] * (Math.cos(h) - Math.cos(h0))]); }
      mark.push((first + raw.length - 1) / 2);
    }
    /* gleichmäßig in 1-m-Schritten, danach glätten: weiche Übergänge in jede Kurve */
    var sum = [0], p, q; for (i = 1; i <= raw.length; i++) { p = raw[i % raw.length]; q = raw[i - 1]; sum.push(sum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var L = sum[raw.length], M = Math.round(L), fine;
    function resample(src, len, count) { var out = [], k = 0; for (var i = 0; i < count; i++) { var s = i * len[src.length] / count; while (len[k + 1] < s) k++; var t = (s - len[k]) / Math.max(1e-9, len[k + 1] - len[k]), a = src[k % src.length], b = src[(k + 1) % src.length]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return out; }
    fine = resample(raw, sum, M);
    var keyS = mark.map(function (m) { var f = Math.floor(m); return lerp(sum[f], sum[f + 1], m - f) / L; });
    for (var pass = 0; pass < 3; pass++) fine = fine.map(function (p, i) { var x = 0, z = 0; for (var j = -5; j <= 5; j++) { var o = fine[(i + j + M) % M]; x += o[0]; z += o[1]; } return [x / 11, z / 11]; });
    var sum2 = [0]; for (i = 1; i <= M; i++) { p = fine[i % M]; q = fine[i - 1]; sum2.push(sum2[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var len = sum2[M], N = Math.round(len / STEP);
    /* Startlinie im Sternentor */
    var s0 = 0, best = 1e9; for (i = 0; i < M; i++) if (fine[i][1] > 400) { var e = Math.abs(fine[i][0] - d.startX); if (e < best) { best = e; s0 = sum2[i] / len; } }
    function key(v) { var f = Math.floor(v), a = keyS[((f % n) + n) % n], b = keyS[(((f + 1) % n) + n) % n]; if (b < a) b += 1; return a + (b - a) * (v - f); }
    function U(v) { var u = key(v) - s0; return u - Math.floor(u); }
    var shifted = [], start = Math.round(s0 * M), sum3 = [0]; for (i = 0; i < M; i++) shifted.push(fine[(i + start) % M]); for (i = 1; i <= M; i++) { p = shifted[i % M]; q = shifted[i - 1]; sum3.push(sum3[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var plan = resample(shifted, sum3, N);
    /* Höhen: monotone kubische Interpolation, ohne Überschwinger zwischen den Stützstellen */
    var H = HEIGHTS.map(function (q) { return [U(q[0]), q[1]]; }).sort(function (a, b) { return a[0] - b[0]; }), hn = H.length, D = [], S = [];
    function X(i) { return H[((i % hn) + hn) % hn][0] + Math.floor(i / hn); } function Y(i) { return H[((i % hn) + hn) % hn][1]; }
    for (i = 0; i < hn; i++) D.push((Y(i + 1) - Y(i)) / (X(i + 1) - X(i)));
    for (i = 0; i < hn; i++) { var d0 = D[(i + hn - 1) % hn], d1 = D[i]; S.push(d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1)); }
    var ys = plan.map(function (p, i) { var u = i / N, k = -1; while (X(k + 1) <= u) k++; var w = X(k + 1) - X(k), t = (u - X(k)) / w, a = S[((k % hn) + hn) % hn] * w, b = S[(((k + 1) % hn) + hn) % hn] * w; return Y(k) * (1 + 2 * t) * (1 - t) * (1 - t) + a * t * (1 - t) * (1 - t) + Y(k + 1) * t * t * (3 - 2 * t) + b * t * t * (t - 1); });
    for (pass = 0; pass < 2; pass++) ys = ys.map(function (y, i) { var s = 0; for (var j = -2; j <= 2; j++) s += ys[(i + j + N) % N]; return s / 5; });
    return { plan: plan, ys: ys, N: N, len: len, U: U };
  }

  function path(d) {
    var r = build(d), N = r.N, len = r.len, dl = len / N, U = r.U, P = [], i, j, q, s;
    function at(v) { return Math.round(U(v) * N) % N; }
    function zone(z) { var a = at(z[0]), b = at(z[1]); return function (i) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }; }
    var layout = Object.assign({}, d);
    ["cuts", "splits"].forEach(function (name) { layout[name] = d[name].map(function (z) { return Object.assign({}, z, { u0: U(z.v0), u1: U(z.v1) }); }); });
    layout.crests = CRESTS.map(function (c) { return { v: c.v, h: c.h, len: c.len, u: U(c.v) }; });
    layout.narrows = SLIM.map(function (z) { return { u0: U(z[0]), u1: U(z[1]), kind: "city", name: z[4] }; });
    var pts = r.plan.map(function (p, i) { return new T.Vector3(p[0], r.ys[i], p[1]); });
    /* Sprungkuppe: erst steil, dann weich auslaufend */
    layout.crests.forEach(function (c) { var i0 = Math.round(c.u * N), span = Math.round(c.len / dl); for (var i = 0; i <= span; i++) { var t = i / span, s = t < .38 ? t / .38 : (1 - t) / .62; pts[(i0 + i) % N].y += c.h * s * s * (3 - 2 * s); } });
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], t = b.clone().sub(a).normalize(); P.push({ p: pts[i], t: t, r: new T.Vector3(-t.z, 0, t.x).normalize(), h: Math.atan2(t.x, t.z), hw: HW, wall: WALL, isl: 0 }); }
    for (i = 0; i < N; i++) { var dh = P[(i + 1) % N].h - P[(i + N - 1) % N].h; while (dh > Math.PI) dh -= PI2; while (dh < -Math.PI) dh += PI2; P[i].k0 = -dh / (2 * dl); }
    for (i = 0; i < N; i++) { s = 0; for (j = -2; j <= 2; j++) s += P[(i + j + N) % N].k0; P[i].k = s / 5; }
    for (i = 0; i < N; i++) { s = 0; for (j = -12; j <= 12; j++) s += P[(i + j + N) % N].k; P[i].bank = clamp(s / 25 * 26, -1, 1) * d.bank; }
    function ramp(v0, v1, m) { /* 0…1-Fenster zwischen zwei Eckpunkt-Angaben, m Meter weich */
      var s0 = U(v0) * len, w = ((U(v1) - U(v0) + 1) % 1) * len;
      return function (i) { var x = ((i * dl - s0) % len + len) % len; if (x > w + m) x -= len; return ss(-m, m * .2, x) * ss(w + m, w - m * .2, x); };
    }
    /* Breiten: vier Spuren im Sternentor, breite Driftkurven, sehr schmale Röhren */
    var hwy=ramp(.34,1.59,75),web=ramp(11.45,13.45,52),curveWide=[];
    for (i = 0; i < N; i++) curveWide.push(ss(.0055, .021, Math.abs(P[i].k)));
    var smooth = []; for (i = 0; i < N; i++) { s = 0; for (j = -9; j <= 9; j++) s += curveWide[(i + j + N) % N]; smooth.push(s / 19); }
    for (i = 0; i < N; i++) { var h = hwy(i); q = P[i]; s = smooth[i]; q.hw = HW + 4.3 * h + 4.5 * s * (1 - h) - .6 * web(i); q.wall = q.hw + 4 - .7 * h - 1.1 * web(i); q.hwy = h; q.slim = 0; }
    layout.splits.forEach(function (sp) {
      var i0 = Math.round(sp.u0 * N), i1 = Math.round(sp.u1 * N), span = i1 - i0;
      for (var i = i0; i <= i1; i++) { var q = P[i % N], u = (i - i0) / span, wOut = ss(0, .2, u) * ss(1, .8, u), wIn = ss(.18, .3, u) * ss(.82, .7, u); q.hw = Math.max(q.hw, HW + sp.extra * wOut); q.wall = Math.max(q.wall, q.hw + 3.4); q.isl = Math.max(q.isl, sp.isl * wIn); }
    });
    layout.cuts.forEach(function (c) { var idx = Math.round(c.u1 * N) + 12; for (var j = -28; j <= 44; j++) { var q = P[(idx + j + N) % N], e = (c.wide == null ? 4.4 : c.wide) * ss(-28, -7, j) * ss(44, 20, j); q.hw += e; q.wall += e; } });
    SLIM.forEach(function (z) { var w = ramp(z[0], z[1], 68); for (var i = 0; i < N; i++) { var a = w(i), q = P[i]; if (!a) continue; q.hw = lerp(q.hw, z[2], a); q.wall = lerp(q.wall, z[3], a); q.slim = Math.max(q.slim, a); } });
    var tun=zone(TUN),lock=zone([8.18,8.84]);
    for(i=0;i<N;i++){
      q=P[i];q.tun=tun(i);q.via=1;q.pit=false;q.town=false;q.skirt=-1.38;
      // Außerhalb der Engstellen, der beweglichen Schleuse und der
      // beiden Sprungzonen bleibt die Strecke für den Flugverkehr offen.
      const m=i*dl;
      q.sfRoll=m>=70&&m<=550;
      if(lock(i)||(m>2960&&m<3300)||(m>4560&&m<4790))q.slim=Math.max(.03,q.slim);
    }
    var V = P.map(function (q) { return Math.min(64, Math.sqrt(30 / Math.max(.0001, Math.abs(q.k)))); }), u, v;
    for (j = 0; j < 2; j++) for (i = N * 2 - 1; i >= 0; i--) { u = i % N; v = (i + 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 19 * dl)); }
    for (i = 0; i < N * 2; i++) { u = i % N; v = (i + N - 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 11 * dl)); }
    P.forEach(function (q, i) { q.v = V[i]; q.n = new T.Vector3(); q.b = q.r.clone(); q.b.y = -Math.tan(q.bank); q.b.normalize(); q.n.crossVectors(q.b, q.t).normalize(); if (q.n.y < 0) q.n.negate(); });
    /* Zeitlupe: Bereich um den großen Sprung in Streckenmetern */
    var hang = [U(9.376) * len, U(9.67) * len];
    return { junction: null, village: null, layout: layout, basis: N, spiral: null, P: P, N: N, len: len, dl: dl, U: U, at: at, hang: hang };
  }
  function guide(cd,k,q0,p1,merge,q4){
    return [q0,p1,...cd.via.map(a=>new V(a[0],a[2],a[1])),...cd.out.map(a=>merge(...a)),q4];
  }
  const WORLD={skyline:true,sternenflut:true,night:true,dayMix:0,snow:false,
    sun:[-.82,.53,-.25],sunC:0xffe6ca,sunI:2.24,hemi:[0xadc6ff,0xa582cf,1.58],fog:[0x705ca5,66,748],
    road:["#252642","#dfeaff","#ffb65b"],curb:["#141e38","#77eafc"],rail:"sternenflut",
    lamp:[10,0x68ecff,0xffcb88],sky:[[0,"#190936"],[1,"#86ddff"]]};
  const tune={raised:1,wet:.97,headroom:8,glass:[0x69f9ff,0xff946b],kerb:WORLD.curb,under:0x221f43,
    surf:["metal","metal"],propCol:[0xffba57,0xff8244,0x63dfff,0xc0adff,0x64fcff],propMat:["sign","cone","glass","glass","metal"]};
  function zones(k){
    return [[1.82,2.95,4.7,5.75,8.85,9.25,9.78,10.94,11.56,12.42,13.43,14.7,15.87,17.1,17.95].map(k.U),
      [0x6adeff,0xf5a4ff,0x32fbe3,0x829fff,0xffbc63,0x7deaff,0xff793b,0xffb05c,0xfe56c5,0x56eaff,0x37ffe2,0xa768ff,0xff80ae,0xffbd67,0x88beff,0x6adeff]];
  }
  function fixtures(k,list,col){
    const pal=zones(k);let j=0;
    for(let i=0;i<k.N;i+=5){
      if(i/k.N>pal[0][j])j++;
      const q=k.P[i];
      list.push([i,(i%2?1:-1)*q.hw*.72,8.6,13,col(pal[1][j]),q.tun?.165:.1]);
    }
  }
  const color=h=>new T.Color(h);
  function tex(c){
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  // 360°-Panorama. Kleine Lichtkarte sofort verfügbar, großes Bild nur bei Bedarf.
  const source="/academy/arcade/neon-drift/strecken/11-kosmos.webp?v=1";
  let preload;
  function warm(){
    if(!preload){preload=new Image();preload.decoding="async";preload.src=source;}
    return preload;
  }
  function sky(R){
    const sm=canvas(256,128,(x,w,h)=>{
      let g=x.createLinearGradient(0,0,0,h);
      ["#04051b","#151644","#536cd4","#e1a3e6","#293260","#150c34","#0a1028"].forEach((a,i)=>g.addColorStop(i/6,a));
      x.fillStyle=g;x.fillRect(0,0,w,h);
      [[245,"#ffecbf"],[125,"#ff8752"],[57,"#689aff"]].forEach(([a,b])=>{
        const f=x.createRadialGradient(a,58,1,a,58,29);f.addColorStop(0,b);f.addColorStop(1,b+"00");x.fillStyle=f;x.fillRect(0,0,w,h);
      });
    });
    let disposed=false;
    const map=tex(sm),img=warm(),light=tex(sm),pm=new T.PMREMGenerator(R),target=pm.fromEquirectangular(light);
    pm.dispose();light.dispose();
    function ready(){
      if(disposed||!img.naturalWidth)return;
      if(map.version)map.dispose();
      if(mobile||R.capabilities.maxTextureSize<4096)map.image=canvas(2048,1024,(x,w,h)=>x.drawImage(img,0,0,w,h));
      else map.image=img;
      map.needsUpdate=true;
    }
    map.wrapT=T.ClampToEdgeWrapping;if(img.complete)ready();else img.addEventListener("load",ready,{once:true});
    const U={baseSky:{value:map},sfT:{value:0},sfMood:{value:0}};
    const m=new T.ShaderMaterial({side:T.BackSide,uniforms:U,depthWrite:false,
      vertexShader:`varying vec2 v;varying vec3 dir;
        void main(){v=uv;dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D baseSky;uniform float sfT,sfMood;varying vec2 v;varying vec3 dir;
        void main(){
          vec3 d=normalize(dir),b=texture2D(baseSky,v).rgb;
          float cold=1.-abs(sfMood-1.),gold=max(0.,sfMood-1.);
          vec3 polar=vec3(b.r*.34+b.b*.09,b.b*.65+b.g*.59,b.g*.72+b.b*.66);
          vec3 dawn=vec3(b.b*.66+b.r*.84,b.g*.68+b.r*.21,b.b*.62+b.g*.15);
          vec3 c=mix(mix(b,polar,.83*cold),dawn,.82*gold);
          float g=distance(d,normalize(vec3(-.952,.087,-.29)));
          c+=vec3(3.,1.62,.75)*exp(-45.*g);
          c+=b*smoothstep(.72,1.,max(b.r,b.b))*(.15+.09*sin(sfT*.77));
          gl_FragColor=vec4(c,1.);
        }`});
    m.map=map;
    const mesh=new T.Mesh(new T.SphereGeometry(1510,96,48),m);mesh.renderOrder=-10;mesh.frustumCulled=false;
    return {mesh,env:target.texture,target,U,stop(){disposed=true;img.removeEventListener("load",ready);map.dispose();}};
  }
  function rail(x,w,h){
    x.fillStyle="#101329";x.fillRect(0,0,w,h);
    for(const [a,b,c] of [[6,17,"#7294be"],[12,6,"#d1f6ff"],[29,58,"#263654"],[37,8,"#090f24"],[69,3,"#ae844b"],[89,9,"#64e8ff"],[101,18,"#18172e"]]){
      x.fillStyle=c;x.fillRect(0,a,w,b);
    }
    for(let i=0;i<4;i++){x.fillStyle="#050921";x.fillRect(64*i,23,3,68);x.fillStyle="#fdb45b";x.fillRect(64*i+10,47,19,7);}
  }
  function walk(x,w,h){
    x.fillStyle="#35395a";x.fillRect(0,0,w,h);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      x.fillStyle="#14152b";x.fillRect(i*88,j*64,86,62);
      x.fillStyle="#535372";x.fillRect(i*88+2,j*64+2,83,59);
      x.fillStyle="#20283c";x.fillRect(i*88+7,j*64+7,70,44);
      x.fillStyle="#675478";for(let k=0;k<6;k++)x.fillRect(i*88+k*10+12,j*64+14,4,30);
    }
    x.fillStyle="#e0b872";x.fillRect(15,0,4,h);x.fillRect(w-20,0,4,h);
  }
  function verge(q,s){
    let h=q.hw,w=q.wall,e=clamp(q.room-w-.14,.22,.85);
    return [[s*(h-.05),-.015,0],[s*w,-.03,1],[s*(w+e),-.03,1.24],[s*(w+e),-1.42,1.73]];
  }
  function surfaces(S,pack,cv,mk){
    const metal=cv(512,512,(x,w,h)=>{
      x.fillStyle="#313555";x.fillRect(0,0,w,h);
      for(let j=0;j<8;j++){
        x.fillStyle="#171b3b";x.fillRect(0,j*64,w,3);
        x.fillStyle="#7882a8";x.fillRect(0,j*64+4,w,2);
        for(let i=0;i<2;i++){
          x.fillStyle="#97ffea";x.fillRect(i*437+26,j*64+3,23,47);
          x.fillStyle="#df9950";x.fillRect(i*374+66,j*64+8,6,40);
        }
      }
    });
    S.metal=mk(pack(metal,1,1),.43,.34,.82);
  }
  // V49-Wet-Layer bleibt aktiv. Bei fehlender Bildschirmreflexion auch
  // auf kleinen Geräten eine gefilterte Spiegelung des Himmels im Deck.
  const prismGLSL=`
      // Zwölf breite, ruhige Glasbahnen. Die Kanten laufen in der Ferne
      // weich ineinander, statt beim Fahren zwischen Pixeln zu springen.
      vec3 prismTone(float h){
        vec3 p=clamp(abs(fract(h+vec3(0.,.66667,.33333))*6.-3.)-1.,0.,1.);
        return .024+.976*p*p;
      }
      vec3 prismDeck(vec2 uv,vec2 fw,vec3 road,float clock){
        float x=clamp(uv.x,0.,.99999)*12.;
        float lane=floor(x),u=fract(x),dx=max(.004,12.*fw.x);
        float hue=.945-(lane+.5)*.081;
        vec3 tint=prismTone(hue);
        float side=sign(u-.5),dist=min(u,1.-u);
        vec3 adj=prismTone(hue-.081*side);
        tint=mix(adj,tint,.5+.5*smoothstep(0.,.08+dx*.5,dist));
        float near=1.-smoothstep(.085,.65,dx);
        // Ein leuchtender Kern pro Glasbahn. Die benachbarten Farben
        // strahlen in die Fuge, ohne weitere Linien oder Blitzlichter.
        float core=smoothstep(.01,.49,dist);
        float beam=mix(.53,core,near);
        float caustic=.5+.5*cos(uv.y*.64+uv.x*4.);
        vec3 halo=prismTone(.945-x*.081);
        vec3 glass=vec3(.014,.022,.051)+tint*(.32+.62*beam);
        glass+=halo*(.20+.11*caustic)+vec3(.065,.083,.115)*beam*beam;
        vec3 gloss=road/(vec3(1.)+road*1.6);
        // Eine weiche Lichtwelle läuft quer über die zwölf bestehenden Bahnen.
        // Der Mittelwert bleibt stabil. In der Ferne verschwimmen die Phasen.
        float phase=mix(x,lane+.5,.8*smoothstep(.0,.22,dist));
        float glow=.5+.5*cos(1.63*clock-phase*1.04719755+uv.y*.113);
        glow=mix(.5,glow,near);
        glass+=glow*(.21*halo+.085*tint+.058*vec3(.74,.87,1.))*(.62+.38*beam);
        return glass+gloss*.43;
      }
`;
  function asphalt(m){
    const orig=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.normalScale.setScalar(.23);m.roughness=.54;m.metalness=.15;
    m.onBeforeCompile=function(s,r){
      orig.call(m,s,r);
      s.uniforms.sfMap=m.userData.sfMap;
      s.vertexShader="varying vec2 sfRoad;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n sfRoad=uv;");
      s.fragmentShader=`      varying vec2 sfRoad;
${prismGLSL}`+s.fragmentShader;
      s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nuniform sampler2D sfMap;")
        .replace("vec3 rf=sky;",`
        vec2 uvS=vec2(atan(ray.z,-ray.x)*.15915494, .5+asin(clamp(ray.y,-1.,1.))*.31830989);
        vec3 ether=texture2D(sfMap,uvS,1.3).rgb;
        float outside=smoothstep(-9.,4.,vWP.y);
        sky=mix(vec3(.015,.16,.21),ether*.63+sky*.42,outside);
        vec3 rf=sky;`)
        .replace("#include <opaque_fragment>",`{
          float ax=abs(vMapUv.x-.5)*2.,gutter=smoothstep(.69,1.,ax);
          vec3 cool=mix(vec3(.02,.86,1.),vec3(1.,.28,.05),smoothstep(18.,58.,vWP.y)*smoothstep(280.,450.,-vWP.z));
          float band=abs(ax-.912),wave=fract(vMapUv.y*.32-ndWeather.x*.43);
          float gleam=exp(-band*42.)*(.44+.56*wave);
          float cells=abs(fract(vMapUv.y*1.5)-.5);
          float joint=1.-smoothstep(.0,.012+min(.3,fwidth(cells)),cells);
          outgoingLight*=1.-.24*joint*gutter;
          outgoingLight+=cool*(.07*gleam+.009*gutter);
          float metre=sfRoad.y*15.;
          float gate=smoothstep(4468.,4514.,metre)*(1.-smoothstep(5294.,5338.,metre));
          vec2 fw=fwidth(vec2(sfRoad.x,metre));
          if(gate>0.)outgoingLight=mix(outgoingLight,prismDeck(sfRoad,fw,outgoingLight,ndWeather.x),gate);
        }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>"sternendeck72|"+key;
    m.userData.sfMap={value:null};
  }
  function prop(n,bx,tint,merge){
    let cyan=n%2===0?0x49fffe:0xfe8bd1;
    const cyl=(a,b,h,y,c)=>tint(new T.CylinderGeometry(a,b,h,6).translate(0,y,0),c);
    return merge([cyl(.36,.5,.21,.115,0x212b49),cyl(.25,.36,.15,.29,0xf4ad6a),
      cyl(.32,.23,.69,.71,cyan),cyl(.02,.32,n===3?.9:.49,n===3?1.50:1.30,cyan),cyl(.34,.34,.06,1.02,0xffdc98)]);
  }
  function parasols(k,put,open,split,o){
    for(let i=9;i<k.N-10;i+=9){
      const q=k.P[i],sd=q.k>.002?-1:q.k<-.002?1:i%2?1:-1;
      if(split(i)||open(i,sd)||q.slim>.3)continue;
      if(Math.abs(q.k)>.007||q.tun)put(i,sd*(q.hw+.76),5);
    }
  }
  const up=new V(0,1,0),east=new V(1,0,0),south=new V(0,0,1);
  const gold=0xb17b53,brass=0xffd797,night=0x211c40,slate=0x39395f,ceramic=0xb7cbea;
  const aqua=0x4eedff,pink=0xff64b1,amber=0xffab42,pearl=0xffebbd;
  const rad=(a,u=east,v=south)=>u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
  const move=(p,d,s)=>p.clone().addScaledVector(d,s);
  function plateMap(){
    return tex(canvas(256,512,(x,w,h)=>{
      let rand=rng(67791);
      x.fillStyle="#ece7fa";x.fillRect(0,0,w,h);
      for(let j=0;j<1200;j++){
        x.fillStyle=j%3?"#120d4210":"#fffee738";x.fillRect(rand()*w,rand()*h,rand()*14,.8+rand()*1.25);
      }
      for(let j=0;j<4;j++){
        x.save();x.translate(0,j*128);
        x.fillStyle="#3c3a65";x.fillRect(0,0,256,2);x.fillRect(0,0,3,128);
        x.fillStyle="#ffffff";x.fillRect(3,2,w,2);x.fillRect(3,2,2,125);
        x.strokeStyle="#4a376975";x.lineWidth=1.5;x.strokeRect(10,9,231,109);
        x.fillStyle="#564671";for(let i=0;i<8;i++)x.fillRect(i*4+172,17,2,7);
        x.fillStyle="#3e3a5f85";x.fillRect(13,10,3,105);x.fillRect(108,105,22,3);
        for(let i=0;i<4;i++){x.fillStyle="#382c50";x.fillRect(20+i%2*207,16+(i>>1)*91,4,4);}
        x.restore();
      }
    }));
  }
  // Ein Detailatlas, statische Beleuchtung und lokale Geometrieblöcke.
  // Im Fernbereich entfallen die feinen Bauteile vollständig.
  function architecture(c){
    const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,map:plateMap()});
    const cells=new Map(),layers=[],LIGHT=new V(-.82,.53,-.25).normalize();
    let buffer,local=false;
    function select(p,detail=false){
      if(local)return;
      const key=(Math.floor(p.x/190)+12)*64+Math.floor(p.z/190)+(detail?4096:0);
      if(!cells.has(key))cells.set(key,{v:[],rgb:[],ix:[],uv:[],detail});
      buffer=cells.get(key);
    }
    function finish(b){
      const g=new T.BufferGeometry();
      for(const [name,arr,n] of [["position",b.v,3],["color",b.rgb,3],["uv",b.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
      g.setIndex(b.ix);g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);c.group.add(mesh);
      return mesh;
    }
    function solo(p,fn){
      local=true;const old=buffer;buffer={v:[],rgb:[],ix:[],uv:[]};fn();
      let m=finish(buffer);m.position.copy(p);local=false;buffer=old;return m;
    }
    function flush(){
      cells.forEach(b=>{
        if(!b.ix.length)return;
        let m=finish(b),s=m.geometry.boundingSphere;
        layers.push([m,s.center,(s.radius+(b.detail?(mobile?157:262):(mobile?545:790)))**2]);
      });cells.clear();
      c.ticks.push((t,cam)=>{if(cam)for(const l of layers)l[0].visible=l[1].distanceToSquared(cam.position)<l[2];});
    }
    function face(a,b,d,e,h,gain=1,end=gain,detail=false){
      const l=buffer.v.length/3, base=color(h),A=base.clone().multiplyScalar(gain),B=base.multiplyScalar(end);
      const u=detail?Math.max(.25,a.distanceTo(b)*.115):.0001,v=detail?Math.max(.23,b.distanceTo(d)*.07):.0001;
      const x=detail?0:.252,y=detail?0:.089;
      buffer.v.push(a.x,a.y,a.z,b.x,b.y,b.z,d.x,d.y,d.z);
      buffer.rgb.push(A.r,A.g,A.b,A.r,A.g,A.b,B.r,B.g,B.b);
      buffer.uv.push(x,y,x+u,y,x+u,y+v);buffer.ix.push(l,l+1,l+2);
      if(e){buffer.v.push(e.x,e.y,e.z);buffer.rgb.push(B.r,B.g,B.b);buffer.uv.push(x,y+v);buffer.ix.push(l,l+2,l+3);}
    }
    function bar(a,b,width,depth,h,power=0,toward=null){
      const d=b.clone().sub(a).normalize(),n=toward|| (Math.abs(d.y)>.94?east:up);
      const u=new V().crossVectors(n,d).normalize(),v=new V().crossVectors(d,u).normalize();
      const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>move(p,u,x*width*.5).addScaledVector(v,y*depth*.5));
      let A=ring(a),B=ring(b);
      for(let j=0;j<4;j++){
        const f=[v,u,v,u][j],s=(j===0||j===3?-1:1);
        let l=power||(.35+.35*Math.max(0,f.y*s)+.85*Math.max(0,f.dot(LIGHT)*s));
        face(A[j],A[(j+1)%4],B[(j+1)%4],B[j],h,l,l,!power&&width>1.3);
      }
      face(...A,h,power||.41);face(...B,h,power||.91);
    }
    function column(p,r1,r2,height,h,steps=8,glow=0,spin=0){
      const top=move(p,up,height);
      let u=rad(spin),a=move(p,u,r1),b=move(top,u,r2);
      for(let j=1;j<=steps;j++){
        u=rad(spin+PI2*j/steps);
        const d=move(p,u,r1),e=move(top,u,r2);
        let f=glow||(.48+.75*Math.max(0,rad(spin+PI2*(j-.5)/steps).dot(LIGHT))+.12*Math.sin(j*23));
        face(a,d,e,b,h,f*(glow?1:.65),f,!glow&&r1>1.7);
        if(r2)face(b,e,top,null,h,glow||1.02);
        if(r1)face(a,d,p,null,h,glow||.35);
        a=d;b=e;
      }
    }
    function arc(p,u,v,r,w,z,h,glow=0,a0=0,a1=PI2,n=36){
      const norm=new V().crossVectors(u,v).normalize();
      const slice=a=>{
        const dir=rad(a,u,v);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>move(p,dir,r+w*x*.5).addScaledVector(norm,z*y*.5));
      };
      let A=slice(a0);
      for(let j=1;j<=n;j++){
        let angle=lerp(a0,a1,j/n),B=slice(angle);
        let f=glow||(.45+.93*Math.pow(Math.sin(angle*2+.5),4));
        for(let a=0;a<4;a++)face(A[a],A[(a+1)%4],B[(a+1)%4],B[a],h,glow||f*[.85,.56,1,.43][a]);
        A=B;
      }
    }
    return {select,face,bar,column,arc,solo,flush};
  }
  function buildWorld(c){
    const {k,cuts,ticks}=c, {P,N,at}=k,rand=rng(73172);
    const {bar,select,face,column,arc,solo,flush}=architecture(c);
    const glint=[[],[],[]],dust=[],falls=[],swarm=[];
    const loc=(i,d=0,y=0)=>new V(...c.at(k,i,d,y));
    const flare=(p,j=0)=>glint[j].push(p.toArray());
    const hue=i=>c.tints[(i+N)%N];
    const axis=q=>new V(q.t.x,0,q.t.z).normalize();
    const ring=(p,r,w,t,h,power=0)=>arc(p,east,south,r,w,t,h,power,0,PI2,mobile?24:40);
    // Freiraum auch über dem zweiten Deck und beiden Zufahrten prüfen.
    const roads=[];
    for(const lane of [k,...cuts])for(let i=0;i<lane.P.length;i+=3){
      const q=lane.P[i];roads.push([q.p.x,q.p.z,(q.wall||10)+4]);
    }
    function clear(p,r){
      for(const q of roads)if((p.x-q[0])**2+(p.z-q[1])**2<(q[2]+r)**2)return false;
      return true;
    }
    // Brückenkörper mit eingelassenen, farbigen Leuchtbändern.
    function deck(){
      for(let i=0;i<N;i++){
        const j=(i+1)%N,q=P[i],b=P[j];
        select(q.p);
        const count=q.bowl||b.bowl?10:1;
        for(let u=0;u<count;u++){
          const a=2*u/count-1,d=2*(u+1)/count-1;
          face(loc(i,a*q.wall,-1.34),loc(i,d*q.wall,-1.34),loc(j,d*b.wall,-1.34),loc(j,a*b.wall,-1.34),night,.47);
        }
        for(const s of [-1,1]){
          if(c.inCutOpen(i,s)||c.inCutOpen(j,s))continue;
          const rail=(z,y)=>loc(z,s*(P[z].wall+.035),y);
          face(rail(i,.49),rail(j,.49),rail(j,.635),rail(i,.635),hue(i),2.52);
          const edge=(z,y)=>loc(z,s*(P[z].wall+.86),y);
          face(edge(i,-1.23),edge(j,-1.23),edge(j,-.91),edge(i,-.91),hue(i),1.85);
          if(i%5===1){
            const a=edge(i,-.8),b=edge(i,1.08);
            bar(a,b,.44,.42,slate);bar(move(b,up,-.35),b,.46,.44,hue(i),2.8);
          }
          if(i%10===0){
            let t=axis(q),v=q.r.clone().multiplyScalar(s);
            const p=loc(i,s*(q.wall+1.23),-.23);
            if(!clear(move(p,v,6.1),1.4)||q.tun)continue;
            const B=move(p,v,1.05).addScaledVector(up,3.8);
            bar(p,B,.55,.72,night,0,t);
            bar(move(p,v,-.38),move(B,v,-.38),.15,.18,hue(i),2.15,t);
            bar(move(B,up,-.44),move(B,up,.67),.36,.6,brass,1.46);
            flare(B,i%20?1:0);
          }
        }
      }
      // Lichtpfeile an der Außenkante.
      for(let i=0;i<N;i+=4){
        const q=P[i],curve=P[(i+(6)+N)%N].k;
        if(Math.abs(curve)<.0076)continue;
        const s=curve<0?1:-1;
        if(c.inCutOpen(i,s))continue;
        const p=loc(i,s*(q.wall+.75),1.96),dir=axis(q).multiplyScalar(1);
        select(p);
        const towards=move(p,q.r,-s*.55),v=move(towards,dir,.68),base=move(towards,dir,-.67);
        bar(move(p,up,-1.52),move(p,up,1.35),.29,.34,slate);
        bar(move(p,dir,-1.65),move(p,dir,1.65),.37,2.38,night);
        for(let y of [-.88,.88])bar(move(base,up,y),v,.3,.28,amber,3.1,q.r);
      }
    }
    function spire(p,r,h,clr,rich){
      select(p);
      const A=y=>move(p,up,y);
      column(A(-h*.17),r*.62,r*1.1,h*.17,night,8);
      column(p,r*1.08,r*.78,h*.08,ceramic,8);
      column(A(.08*h),r*.76,r*.56,h*.58,slate,8);
      column(A(.66*h),r*.57,r*.2,.21*h,gold,8);
      column(A(.87*h),r*.19,0,h*.18,clr,6,1.8);
      for(let n=0;n<6;n++){
        const v=rad(n*PI/3+.21),tip=.68+.12*(n%2);
        bar(move(A(h*.06),v,r*.83),move(A(h*tip),v,r*.49),r*.28,r*.34,n%2?ceramic:gold);
        bar(move(A(h*.09),v,r*1.057),move(A(h*.57),v,r*.8),r*.061,r*.062,clr,1.8);
      }
      if(!rich)return;
      column(A(h*.57),r*.96,r*1.35,h*.045,gold,12);
      column(A(h*.615),r*1.35,r*1.31,h*.018,clr,12,2.6);
      column(A(h*.633),r*1.35,r*.73,h*.026,ceramic,12);
      select(p,true);
      for(let j=0;j<(mobile?4:9);j++)column(A(h*(.16+j*.04)),r*(.94-j*.018),r*(.94-j*.018),.28,j%3?brass:clr,8,j%3?1.13:2.1);
      if(!mobile)ring(A(h*.72),r*1.41,.4,.29,brass,1.52);
      flare(A(1.02*h),1);
    }
    // Basaltplatten mit polygonalen Schichten und hängenden Gesteinsspitzen.
    function rock(p,r,h,clr,water=false){
      select(p);
      const n=mobile?8:11,levels=[[.07,-1],[.56,-.44],[.91,-.21],[1,-.078],[.94,0]];
      const ringPts=[];
      for(let j=0;j<n;j++){
        const d=rad(PI2*(j+rand()*.31)/n),size=.77+.23*rand();
        ringPts.push(levels.map(([w,y],i)=>move(p,d,r*w*size).addScaledVector(up,h*y*(.79+rand()*.32))));
      }
      for(let j=0;j<n;j++){
        const a=ringPts[j],b=ringPts[(j+1)%n],l=.24+rand()*.62;
        for(let i=0;i<4;i++){
          face(a[i],b[i],b[i+1],null,slate,l*.55,l*1.3);
          face(b[i+1],a[i+1],a[i],null,i===3?0x645281:night,l*1.1,l*.85);
        }
        face(a[4],b[4],p,null,0x535379,.9,.57);
        if(j%3===0)face(a[3],b[3],move(b[3],up,.36),move(a[3],up,.36),clr,1.6);
        if(j%3===1&&r>11)column(move(a[2],up,-h*.43),.09,r*.12,h*.46,night,4);
      }
      if(water&&r>10){
        for(let j=0;j<n;j+=4){
          const a=ringPts[j][4],b=ringPts[(j+1)%n][4];
          falls.push([move(a,up,.5),move(b,up,.5),h*2.35+40,clr]);
        }
      }
    }
    function citadel(p,r,h,clr,rich){
      rock(p,r,r*(1.3+.53*rand()),clr,rich);
      spire(p,r*.33,h,clr,rich);
      for(let j=0;j<(rich?5:3);j++)spire(move(p,rad(PI2*j/(rich?5:3)),r*.61),r*(.087+rand()*.058),h*(.23+rand()*.45),j%2?brass:clr,false);
    }
    function crystal(p,r,h,clr,lean,dir){
      select(p);
      const peak=move(p,up,h).addScaledVector(dir,lean),core=move(p,up,h*.69).addScaledVector(dir,lean*.69);
      let a=move(p,east,r*.74),b=move(core,east,r);
      for(let j=1;j<=5;j++){
        const u=rad(j*PI2/5),d=move(p,u,r*.74),e=move(core,u,r);
        const v=.07+rand()*.58;
        face(a,d,e,b,clr,.04,v);face(b,e,peak,null,clr,v*.46,1.9);
        if(j%2)face(b,move(b,u,r*.1),peak,null,pearl,1,1.7);
        a=d;b=e;
      }
    }
    function grove(p,r,clr){
      rock(p,r,r*1.74,clr);
      const n=mobile?4:7;
      for(let j=0;j<n;j++){
        const d=rad(j*PI2/n);
        crystal(move(p,d,r*(j?.52:.08)),r*(.1+rand()*.18),r*(j?.5+rand()*1.55:2.79),j%3?clr:0xb091ff,r*(j?.55:.21),d);
      }
      flare(move(p,up,1.4*r),0);
    }
    function islands(){
      // Gestaffelte Silhouetten. Beidseits des Sprungs bleibt die Blickachse frei.
      const fixed=[
        [165,19,429,35,104,aqua],[-67,9,636,47,146,brass],[-300,-6,398,41,97,pink],
        [492,11,410,58,136,amber],[-434,8,-373,38,96,amber],[645,5,-374,48,142,pink],
        [230,-26,330,49,135,aqua],[404,-20,-93,44,174,pink],[671,-18,195,46,87,amber],
        [882,3,382,62,165,amber],[35,4,36,26,93,aqua],[50,-22,-73,21,76,brass]
      ];
      for(const [x,y,z,r,h,clr] of fixed){
        const p=new V(x,y,z);if(clear(p,r*1.12))citadel(p,r,h,clr,true);
      }
      for(let a=0;a<112;a++){
        let p=new V(rand()*2030-922,rand()*94-62,rand()*1530-764),r=9+rand()*44;
        if(!clear(p,r+10)||fixed.some(([x,y,z,m])=>Math.hypot(p.x-x,p.z-z)<r+m+16))continue;
        if(p.x< -290&&p.z<210&&p.z> -256)continue;
        if(p.x> -400&&p.x<420&&p.z< -400){p.y-=90;rock(p,r,r*1.5,pink);continue;}
        if(a%3===0&&p.x>0)citadel(p,r,52+rand()*112,a%2?pink:aqua,false);
        else if(a%3===1)grove(p,r,a%2?0xa35cff:0x50c5ff);
        else rock(p,r,r*1.64,pink,a%7===0);
      }
      for(let i=at(2.55);i<at(5.13);i+=mobile?10:7){
        const side=i%2?1:-1;
        for(const s of [side,-side]){
          let r=6+rand()*12,p=loc(i,s*(P[i].wall+r*1.35+4+rand()*5),-5-rand()*12);
          if(clear(p,r*1.24))grove(p,r,i%4?0x38fcea:0xff68cf);
        }
      }
      // Am Rückweg wird aus den einzelnen Inseln eine ganze Hafenstadt.
      for(let i=at(13.71);i<at(17.94);i+=mobile?14:10){
        for(let s of [-1,1]){
          let r=8+rand()*8,p=loc(i,s*(P[i].wall+r*1.3+6+rand()*8),-10-rand()*19);
          if(!clear(p,r*1.1))continue;
          rock(p,r,r*1.72,pink,i%3===0);spire(p,r*.64,23+rand()*58,i%3?0xff7c96:0x71eaff,true);
        }
      }
    }
    function portal(i,r,col,kind=0){
      const q=P[i],u=q.r,v=up,d=axis(q),p=loc(i,0,.2);
      select(p);
      function h(a,b,f){return move(move(p,u,a),v,b).addScaledVector(d,f);}
      let count=mobile?18:30;
      for(let s of [-1,1]){
        bar(h(s*r,-7,0),h(s*r,4,0),1.75,2.15,slate,0,d);
        bar(h(s*r,-3,-1.15),h(s*r,3.6,-1.15),.53,.39,col,2.2);
        flare(h(s*r,3,0),kind?1:0);
      }
      // Nur seitliche Lichtpylone vor dem Sprung. Freie Sicht auf die Planeten.
      if(i>=at(9.17)&&i<=at(9.73))return;
      // Großzügiger Querschnitt sogar im Sprung. Der Ring ist außen offen.
      const center=move(p,up,3.5);
      arc(center,u,v,r,1.6,2.3,slate,0,-.04,PI+.04,count);
      arc(center,u,v,r-.94,.34,1.31,col,2.69,0,PI,count);
      for(let s of [-1,1])arc(move(center,d,s*1.2),u,v,r+.33,.27,.15,brass,1.29,0,PI,count);
      if(kind){
        for(let j=0;j<=16;j++){
          const a=j*PI/16,radial=rad(a,u,v);
          bar(move(center,radial,r+.72),move(center,radial,r+(j%4?1.87:4.7)),j%4?.64:1.55,1.72,gold,0,d);
          if(j%2===0)bar(move(center,radial,r+1.18),move(center,radial,r+2.6),.54,2.15,col,2.07,d);
        }
      }
    }
    function archway(){
      portal(0,18.3,aqua,1);
      for(let s of [-1,1]){
        const p=loc(0,s*21,-12);
        spire(p,3.65,33,amber,true);
      }
      // Die Startmarke ist von beiden Richtungen lesbar.
      const label=tex(canvas(1024,128,(x,w,h)=>{
        x.fillStyle="#100f2b";x.fillRect(0,0,w,h);
        for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0){
          x.fillStyle="#70faff";x.fillRect(i*30,j*32,30,32);x.fillRect(w-120+i*30,j*32,30,32);
        }
        x.fillStyle="#fff6d8";x.textAlign="center";x.textBaseline="middle";
        x.font="italic 900 83px Hud, sans-serif";x.fillText("STERNENFLUT",512,67,733);
      }));
      let mat=new T.MeshBasicMaterial({map:label,color:color(0xffffff).multiplyScalar(1.76)});
      for(const s of [1,-1]){
        const pos=loc(0,0,10.54).addScaledVector(axis(P[0]),s*.38);
        const m=c.add(new T.PlaneGeometry(19.2,2.4),mat);
        m.position.copy(pos);m.rotation.y=P[0].h+(s>0?0:PI);
        select(pos);
        bar(loc(0,9.76*s,10.54),loc(0,17.1*s,10.54),.65,.99,gold);
        bar(loc(0,8.75*s,11.76),loc(0,8.75*s,19.5),.24,.23,brass,1.14);
      }
      for(let a of [2.93,4.59,8.69,13.89,16.51])portal(at(a),P[at(a)].wall+3,a<5?aqua:pink,1);
      for(let a of [9.18,9.244,9.296,9.338,9.373,9.402,9.428,9.455]){
        portal(at(a),16.7+(9.46-a)*25,amber,a<9.2||a>9.45);
      }
      for(let a of [9.635,9.67,9.715])portal(at(a),18.6,amber,0);
      // Energiesäulen im zentralen Streifen der Gabelung.
      let sp=c.splits[0];
      for(let j=sp.nose+6;j<=sp.end-6;j+=7){
        if(P[j].isl<2.8)continue;
        const p=loc(j,0,.37);
        select(p);column(p,2,1.75,1.2,slate);
        crystal(move(p,up,1),1.44,9,j%2?aqua:pink,0,up);
        ring(move(p,up,3.7),2.24,.17,.17,brass,1.75);
        flare(move(p,up,6),j%2?0:2);
      }
      // Schmale Tore markieren beide Enden jeder Abkürzung.
      for(let sc of cuts)for(let j of [sc.inInner.cut+7,sc.outInner.cut-8]){
        const q=sc.P[j];if(!q)continue;
        select(q.p);
        arc(move(q.p,up,1.52),q.r,up,8.9,.61,1.09,slate,0,-.18,PI+.18,22);
        arc(move(q.p,up,1.52),q.r,up,8.47,.24,.68,0x6affb7,2.32,-.18,PI+.18,22);
      }
    }
    deck();islands();archway();
    // Schmale Prismen außerhalb beider Fahrbahnränder.
    const prismColors=[0x37edff,0xa660ff,0xff51ab,0xffbd30,0x68ffa7];
    for(let i=1500;i<1774;i+=7)for(const side of [-1,1]){
      const q=P[i],n=(i-1500)/7,p=loc(i,side*(q.wall+2),-.65);
      const shade=prismColors[(n+(side<0?2:0))%5];
      crystal(p,.56,3.8+1.6*Math.sin(i*.108),shade,side*1.35,q.r);
      if(n%2===0)flare(move(p,up,2.4),n%3);
    }
    // Sanft auslaufendes Streulicht an den beiden Rändern der Lichtbrücke.
    // Ein statisches Mesh für beide Seiten, keine zusätzlichen Lichtquellen.
    {
      const positions=[],tex=[],indices=[];
      for(const side of [-1,1]){
        const start=Math.floor(4468/k.dl),end=Math.ceil(5338/k.dl);
        for(let i=start;i<=end;i++){
          const base=positions.length/3,metre=i*k.dl;
          const weight=ss(4468,4514,metre)*(1-ss(5294,5338,metre));
          for(const h of [0,1]){
            const p=loc(i,side*(P[i].wall-.38+h*.92),.04+h*2.65);
            positions.push(p.x,p.y,p.z);tex.push(side*weight,h);
          }
          if(i>start)indices.push(base-2,base-1,base,base,base-1,base+1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
      g.setAttribute("uv",new T.Float32BufferAttribute(tex,2));g.setIndex(indices);
      const mist=new T.Mesh(g,new T.ShaderMaterial({
        transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
        vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 st;void main(){
          float strength=abs(st.x)*(1.-st.y)*(1.-st.y);
          vec3 col=mix(vec3(.12,.65,1.),vec3(.93,.22,.78),step(0.,st.x));
          gl_FragColor=vec4(col*.42*strength,1.);
        }`
      }));
      mist.name="Prismenlicht";c.group.add(mist);
    }
    // FEATURES
    // Die Sternenuhr steht frei in der Kehre. Drei tatsächlich gegeneinander
    // rotierende Achsen, ein leuchtender Kern und ein eigener Satellit.
    function observatory(){
      const o=new V(-435,39,-65);
      const plinth=move(o,up,-65);rock(plinth,54,102,amber,true);select(o);
      column(plinth,43,24,16,night,16);column(move(o,up,-49),25,36,6,gold,16);
      column(move(o,up,-43),36,35,1.8,aqua,16,2.4);
      for(let j=0;j<12;j++){
        const d=rad(j*PI/6),p=move(plinth,d,43);
        spire(p,3.8,24+(j%3)*7,brass,false);
      }
      const core=c.add(new T.SphereGeometry(23,40,22),new T.ShaderMaterial({
        uniforms:{t:c.sky.U.sfT,mood:c.sky.U.sfMood},
        vertexShader:`varying vec3 v,n;void main(){v=normal;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float t,mood;varying vec3 v,n;
          void main(){
            vec3 q=v*7.;q+=.63*sin(q.yzx*1.6+t*.47)+.32*sin(q.zxy*2.7-t*.85);
            float e=.38*sin(2.15*q.y+sin(q.x+t*.37)+q.z)+.24*cos(1.7*q.x-2.7*q.z+.14*t);
            float edge=pow(1.-clamp(normalize(n).z,.0,1.),2.);
            vec3 h=mix(vec3(1.,.21,.028),vec3(.035,.48,1.),1.-abs(mood-1.));
            gl_FragColor=vec4(h*(1.15+e+1.55*edge)+vec3(1.,.79,.45)*(edge*.63+.26*smoothstep(.15,.55,e)),1.);
          }`}));
      core.position.copy(o);
      const origin=new V();
      for(let j=0;j<3;j++){
        const r=28+6*j,spokes=j===2?24:12;
        const axis=solo(o,()=>{
          ring(origin,r,1.65,2.1,gold);
          ring(origin,r-.98,.4,1.2,j===1?aqua:pearl,2.65);
          for(let a=0;a<spokes;a++){
            const v=rad(a*PI2/spokes);
            bar(move(origin,v,r+.7),move(origin,v,r+(a%3?2.55:5)),a%3?.8:2.1,1.57,a%3?brass:amber,1.4);
          }
          column(new V(r,-2,0),2.75,3.1,4.8,ceramic,8);
        });
        ticks.push(t=>axis.rotation.set(.43+j*.86+.16*Math.cos(t*.17+j),t*[.157,-.23,.11][j],.28+j*.78));
      }
      const glow=new T.Sprite(new T.SpriteMaterial({map:c.soft,color:0xff7c28,depthWrite:false,blending:T.AdditiveBlending,opacity:.66}));
      glow.scale.set(150,150,1);glow.position.copy(o);c.group.add(glow);
      // Das Tragwerk sitzt neben der unteren Fahrbahn, ohne Stütze im Kreuzungspunkt.
      for(let j of [at(8.23),at(8.44)]){
        const p=loc(j,0,-1.62);select(p);
        column(move(p,up,-50),6,2.2,46,slate);
        column(move(p,up,-5),2.35,12.4,5,gold);
        ring(move(p,up,-5),6,.57,.53,aqua,1.75);
      }
    }
    function reef(){
      const i0=at(TUN[0]),i1=at(TUN[1]),sides=mobile?18:30,v=[],uv=[],ix=[];
      // Ein gekrümmtes Gewölbe. Die Farben wandern entlang der Bogenlänge,
      // dadurch laufen Wellen auch in den Kurven ohne Naht durch die Röhre.
      for(let i=i0;i<=i1;i++){
        const q=P[i],r=q.wall+4,roof=loc(i,0,1),w=(i-i0)*k.dl;
        select(roof);
        for(let j=0;j<=sides;j++){
          const a=-.28+(PI+.56)*j/sides,radial=rad(a,q.r,up);
          const p=move(roof,radial,r),idx=v.length/3;
          v.push(p.x,p.y,p.z);uv.push(j/sides,w);
          if(i!==i1&&j<sides)ix.push(idx,idx+1,idx+sides+1,idx+1,idx+sides+2,idx+sides+1);
        }
        if((i-i0)%5===0){
          arc(roof,q.r,up,r-.54,.93,1.38,night,0,-.27,PI+.27,18);
          arc(roof,q.r,up,r-1.06,.22,.52,i%2?0x4af9ff:0x9588ff,1.76,-.27,PI+.27,18);
          for(let s of [-1,1]){
            const a=loc(i,s*(q.wall+1.6),.2),b=loc(i,s*(q.wall+2),6.1);
            bar(a,b,.72,.72,slate);bar(move(a,up,1),move(a,up,4.3),.82,.82,aqua,1.55);
            flare(b);
          }
        }
      }
      const veil=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:c.sky.U.sfT},
        vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float t;varying vec2 v;void main(){
          float a=v.x*12.,b=v.y*.084;
          vec2 uv=vec2(a,b);
          vec2 q=uv+.44*vec2(sin(b*.56+t*.6),cos(1.5*a-t*.53));
          q+=.14*sin(q.yx*2.7+t*.46);
          vec2 m=sin(q*3.2)+cos(q.yx*2.45-.48*t);
          float seam=abs(m.x+m.y*.84);
          float f=1.-smoothstep(.0,.15+fwidth(seam),seam);
          float s=.5+.5*cos(a*1.5+b*.32+t*.72+sin(b*1.2));
          float ray=pow(max(0.,cos(b*1.4-.95*t+a+sin(a*1.82))),13.);
          vec3 sea=mix(vec3(.008,.015,.087),vec3(.011,.23,.34),s);
          vec3 caustic=vec3(.07,.82,.86)*(.26*f+.085*ray)*(.25+.75*s);
          float ribs=pow(max(0.,cos(15.*a+.5*sin(b*.5+t))),34.);
          gl_FragColor=vec4(sea+caustic+vec3(.07,.05,.19)*ribs,1.);
        }`});
      c.add(c.geo(v,uv,ix),veil);
      for(let j of [i0,i1]){
        portal(j,P[j].wall+4.25,aqua,1);
        for(let s of [-1,1]){
          let p=loc(j,s*(P[j].wall+15),-11);
          if(clear(p,11))grove(p,10.5,0x1afed8);
        }
      }
    }
    function streams(){
      const pts=[],uv=[],co=[],ix=[];
      for(let [a,b,h,clr] of falls){
        let n=pts.length/3,r=color(clr);
        for(let top of [a,b])for(let f of [0,1]){
          pts.push(top.x,top.y-h*f,top.z);uv.push(top===a?0:1,f);co.push(r.r,r.g,r.b);
        }
        ix.push(n,n+1,n+2,n+1,n+3,n+2);
      }
      if(ix.length){
        const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,vertexColors:true,
          depthWrite:false,uniforms:{t:c.sky.U.sfT},
          vertexShader:`varying vec2 v;varying vec3 tint;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);
          tint=color*(1.-smoothstep(220.,640.,-p.z));gl_Position=projectionMatrix*p;}`,
          fragmentShader:`uniform float t;varying vec2 v;varying vec3 tint;void main(){
            float u=v.x+.009*sin(18.*v.y+t),x=u*146.;
            float str=.36+.14*sin(x+.1*t)+.18*cos(x*.62)+.15*sin(1.6*x+v.y*5.+t);
            float glint=.5+.49*cos(62.*v.y+3.*sin(x*.6)+7.*t);
            float a=smoothstep(.0,.13,u)*(1.-smoothstep(.86,1.,u))*(1.-smoothstep(.08,.98,v.y));
            gl_FragColor=vec4(tint*.78+vec3(.13,.25,.31),a*(str+.34*glint));}`});
        mat.forceSinglePass=true;c.add(c.geo(pts,uv,ix,co),mat);
      }
    }
    observatory();reef();streams();
    // Rochen: Mondsichelflossen, rollende Flügelwelle und ein nachlaufender
    // Schwanz. Alle Tiere eines Schwarms teilen sich Geometrie und Shader.
    function rays(){
      const pos=[],uv=[],ix=[],L=mobile?18:32,H=mobile?7:13;
      for(let i=0;i<=L;i++){
        const w=i/L*2-1,u=Math.abs(w),head=.29+.18*Math.exp(-((u-.14)**2)/.003)-.68*Math.pow(u,1.66);
        const tail=-.58+.46*Math.sin(Math.pow(u,.57)*PI)*.87+.19*u;
        for(let j=0;j<=H;j++){
          const f=j/H,o=pos.length/3;
          pos.push(w,-.088*Math.sin(PI*f)*Math.exp(-u*4),lerp(tail,head,f));uv.push(w,f);
          if(i<L&&j<H)ix.push(o,o+1,o+H+1,o+1,o+H+2,o+H+1);
        }
      }
      for(let j=0;j<=24;j++){
        let o=pos.length/3,f=j/24;
        for(let s of [-1,1]){pos.push(s*(.021-.018*f),0,-.55-f*1.12);uv.push(s*.002,-.01-f);}
        if(j<24)ix.push(o,o+1,o+2,o+1,o+2,o+3);
      }
      const places=[[75,66,526,103,71,29,.28],[-561,53,40,112,81,20,.14],[-199,116,-388,138,48,38,1.8],
        [406,47,149,104,75,27,1.24],[99,36,-80,98,52,21,2.1]];
      const geo=new T.BufferGeometry();geo.setIndex(ix);
      geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      geo.computeBoundingSphere();geo.boundingSphere.center.set(0,0,0);geo.boundingSphere.radius=2.15;
      const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:c.sky.U.sfT},
        vertexShader:`uniform float t;varying vec2 v;varying float fog;
          void main(){
            v=uv;vec3 p=position;float u=abs(uv.x),f=max(0.,-uv.y);
            float a=t*1.97+instanceMatrix[0].x*.18-u*2.9+p.z*1.35;
            p.y+=u*u*.31*sin(a)+.11*u+.16*f*sin(1.7*t-f*3.);
            p.x+=.12*f*sin(1.63*t-f*3.);
            vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
            fog=smoothstep(220.,650.,-mv.z);
            gl_Position=projectionMatrix*mv;
          }`,
        fragmentShader:`varying vec2 v;varying float fog;uniform float t;void main(){
          float x=abs(v.x),y=v.y;
          float vein=abs(fract(x*12.+.37*sin(y*3.1)+.52*y)-.5);
          float seam=(1.-smoothstep(.0,.051+fwidth(vein),vein))*smoothstep(.1,.4,x);
          float rim=1.-smoothstep(.014,.057,min(y,1.-y));
          float trim=pow(.5+.5*cos(31.*y+4.*sin(4.5*x)),12.);
          float spot=length(vec2(x-.10,y-.833)*vec2(1.,.75));
          vec3 a=mix(vec3(.019,.011,.078),vec3(.029,.29,.49),.72*x+.21*y);
          a+=vec3(.038,.72,1.1)*(.27*seam+.22*trim+.31*pow(x,3.));
          a+=mix(vec3(.13,1.5,1.84),vec3(1.7,.39,.69),x)*rim;
          a+=vec3(1.93,1.15,.42)*(1.-smoothstep(.011,.028,spot));
          gl_FragColor=vec4(mix(a,vec3(.17,.14,.42),fog),1.);
        }`});
      const n=mobile?2:4,flock=new T.InstancedMesh(geo,mat,n*places.length),tmp=new T.Group();
      flock.frustumCulled=false;if(T.DynamicDrawUsage)flock.instanceMatrix.setUsage(T.DynamicDrawUsage);c.group.add(flock);
      ticks.push((t,cam)=>{
        let count=0;
        for(const [x,y,z,rx,rz,r,phase] of places){
          if(cam&&Math.hypot(x-cam.position.x,z-cam.position.z)>560)continue;
          for(let j=0;j<n;j++){
            const a=t*.133+phase-j*.24,ca=Math.cos(a),sa=Math.sin(a),b=j%2?1:-1;
            const size=j===0?r:r*(.21+j*.056);
            tmp.position.set(x+sa*(rx+b*j*12),y+Math.sin(2*a)*5+(j?10+b*j*2:0),z+ca*(rz+b*j*14));
            tmp.rotation.set(-.1*Math.cos(2*a),Math.atan2(rx*ca,-rz*sa),.27*Math.sin(a+.4)+.22,"YXZ");
            tmp.scale.setScalar(size);tmp.updateMatrix();flock.setMatrixAt(count++,tmp.matrix);
          }
        }
        flock.count=count;flock.instanceMatrix.needsUpdate=true;
      });
    }
    function moteField(){
      const xyz=[];
      for(let i=0;i<(mobile?630:2150);i++){
        const j=Math.floor(rand()*N),side=rand()<.5?1:-1;
        const p=loc(j,side*(P[j].wall+rand()*30),-5+rand()*38);
        xyz.push(p.x,p.y,p.z);
      }
      const mat=new T.ShaderMaterial({uniforms:{t:c.sky.U.sfT},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
        vertexShader:`uniform float t;varying float l;void main(){
          vec3 p=position;p.y+=3.8*sin(t*.71+p.z)+1.2*cos(t*.85+p.x);
          p.x+=1.55*sin(.41*t+p.z);
          vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
          l=(1.-smoothstep(42.,230.,-q.z))*(.55+.45*sin(t*1.5+p.x));
          gl_PointSize=clamp(144./max(1.,-q.z),1.,12.);
        }`,
        fragmentShader:`varying float l;void main(){float a=length(gl_PointCoord-.5);gl_FragColor=vec4(.6,1.5,1.6,l*(1.-smoothstep(.01,.5,a)));}`});
      c.group.add(new T.Points(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(xyz,3)),mat));
    }
    rays();moteField();
    flush();
    for(let i=0;i<3;i++)c.glows(glint[i],i===1?10:7,[aqua,amber,pink][i],.44);
  }
  // Gleiche Querschnitte für die sichtbaren Schienen und die Fahrphysik.
  // Die Startzeit des Rennens bestimmt die Schleuse.
  function tideGate({k,group}){
    const a=k.at(8.24),b=k.at(8.78),rows=[];
    for(let i=a;i<=b;i++){
      const q=k.P[i];
      rows.push({q,i,bank:Math.tan(q.bank),wall:q.wall,hw:q.hw,
        weight:ss(0,74,k.dl*Math.min(i-a,b-i))});
    }
    const geo=new T.BufferGeometry(),indices=[],rgb=[],profiles=[
      [0,-.16,0x263068],[0,.14,0x394889],[0,.16,0x99faff],[0,.24,0x99faff],
      [0,.25,0x132044],[0,1.08,0x344075],[0,1.1,0x66eeff],[0,1.28,0xeeffff],
      [.025,1.29,0x4065aa],[.1,1.58,0x445586],[.13,1.59,0x232960],[1,.12,0x141d45]
    ],n=profiles.length;
    const pos=new T.BufferAttribute(new Float32Array(rows.length*2*n*3),3);
    for(let j=0;j<rows.length;j++)for(let side=0;side<2;side++)for(let p=0;p<n;p++){
      const idx=(2*j+side)*n+p,l=idx-2*n;
      const col=color(profiles[p][2]).multiplyScalar(p===6||p===7||p===2||p===3?2.3:j%4===0?.52:1);
      rgb.push(col.r,col.g,col.b);
      if(j&&p)indices.push(l-1,l,idx,idx,l-1,idx-1);
    }
    geo.setIndex(indices);geo.setAttribute("position",pos);geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    const fence=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    fence.name="Sternenschleuse";group.add(fence);
    // Vor jeder Einfahrt zeigen drei Pfeilpaare die Verengung an.
    const signals=new T.MeshBasicMaterial({color:0xffffff}),amber=new T.MeshBasicMaterial({color:color(0xffac38).multiplyScalar(2.4)});
    const arrow=new T.InstancedMesh(new T.BoxGeometry(.24,.23,1),amber,48);
    const alert=new T.InstancedMesh(arrow.geometry,signals,24),dummy=new T.Group();
    let nc=0,ns=0;
    for(const span of [...SLIM,[8.24,8.78]])for(const dir of [-1,1]){
      const origin=k.at(span[dir===1?0:1]);
      for(let j=0;j<3;j++){
        const q=k.P[origin-dir*(32-5*j)];
        for(const side of [-1,1])for(const dy of [-1,1]){
          const d=side*(q.wall-1.42);
          dummy.position.copy(q.p).addScaledVector(q.r,d);
          dummy.position.y+=2.12+dy*.43-d*Math.tan(q.bank);
          dummy.rotation.set(0,q.h+PI/2,side*dy*.8,"YXZ");
          dummy.scale.set(1,1,1.45);dummy.updateMatrix();
          if(span.length===2)alert.setMatrixAt(ns++,dummy.matrix);else arrow.setMatrixAt(nc++,dummy.matrix);
        }
      }
    }
    group.add(arrow,alert);
    // Leuchtband und Richtungsanzeige liegen vor dem Beginn des beweglichen Teils.
    const map=tex(canvas(1024,128,(x,w,h)=>{
      x.fillStyle="#10112c";x.fillRect(0,0,w,h);
      x.fillStyle="#84ecff";x.fillRect(0,0,w,5);x.fillRect(0,h-5,w,5);
      x.fillStyle="#f1faff";x.font="italic 900 78px Hud, sans-serif";
      x.textAlign="center";x.textBaseline="middle";x.fillText("STERNENSCHLEUSE",512,67,820);
      x.fillStyle="#ffb02b";
      for(const sign of [-1,1])for(let i=0;i<2;i++){
        const edge=512+sign*(500-40*i);
        x.beginPath();x.moveTo(edge,26);x.lineTo(edge-sign*33,64);x.lineTo(edge,102);
        x.lineTo(edge-sign*18,102);x.lineTo(edge-sign*51,64);x.lineTo(edge-sign*18,26);x.fill();
      }
    }));
    const badge=new T.MeshBasicMaterial({map}),label=new T.PlaneGeometry(16,2);
    for(const dir of [-1,1]){
      const q=k.P[dir>0?a-8:b+8],panel=new T.Mesh(label,badge);
      panel.position.copy(q.p);panel.position.y+=8.7;panel.rotation.y=q.h+(dir>0?PI:0);
      group.add(panel);
      const signal=new T.Mesh(new T.BoxGeometry(15.95,.16,.28),signals);
      signal.position.copy(panel.position);signal.position.y-=1.12;signal.rotation.y=q.h;group.add(signal);
    }

    // Ein Schwarm aus glühenden Meteoren zieht abwechselnd über die Schleuse.
    const count=mobile?6:11;
    const streak=new T.InstancedMesh(new T.ConeGeometry(.68,24,6),new T.MeshBasicMaterial({color:color(0xff8133).multiplyScalar(2.1),transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false}),count);
    const heads=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:color(0xffebbd).multiplyScalar(3)}),count);
    group.add(streak,heads);
    const axis=new V(1,.21,-.19).normalize(),yAxis=new V(0,1,0);
    function pulse(seconds,course){
      const theta=seconds*PI2/14,alpha=.5-.5*Math.cos(theta);
      signals.color.setHex(Math.sin(theta)>.05?0xff731c:0x2dffed).multiplyScalar(2.7);
      let offset=0;
      for(const row of rows){
        const {q,bank,wall,hw,i,weight}=row;
        q.wall=lerp(wall,2.85,alpha*weight);q.hw=lerp(hw,2.5,alpha*weight);
        for(let side=-1;side<=1;side+=2)for(let p=0;p<n;p++){
          const d=side*lerp(q.wall,wall,profiles[p][0]);
          pos.setXYZ(offset++,q.p.x+d*q.r.x,q.p.y+profiles[p][1]-bank*d,q.p.z+d*q.r.z);
        }
      }
      pos.needsUpdate=true;
      for(let i=0;i<count;i++){
        const u=(seconds+.42*i)%7,scale=.55+(i%4)*.26;
        const q=rows[16+(i*19)%66].q;
        dummy.position.copy(q.p).addScaledVector(axis,(3.5-u)*82);
        dummy.position.y+=23+(i*7)%27;
        dummy.scale.setScalar(scale);dummy.quaternion.setFromUnitVectors(yAxis,axis);
        dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);
        dummy.position.addScaledVector(axis,12*scale);dummy.updateMatrix();streak.setMatrixAt(i,dummy.matrix);
      }
      heads.instanceMatrix.needsUpdate=streak.instanceMatrix.needsUpdate=true;
    }
    pulse(0);
    // Feste Sichtkugeln umfassen auch die Bahnenden der bewegten Elemente.
    geo.computeBoundingSphere();geo.boundingSphere.radius+=16;
    for(const o of [heads,streak]){o.computeBoundingSphere();o.boundingSphere.center.copy(rows[46].q.p);o.boundingSphere.radius=490;}
    return pulse;
  }

  // Fünf Verkehrstypen, je ein Rumpf- und ein Lichtnetz. Die ID ist im
  // Onlinespiel stabil. Größere Schiffe haben einen passenden Kollisionsbereich.
  const hulls=[
    ["Pfeil",4.3,1.92],["Manta",4.3,1.92],["Kurier",4.3,1.92],
    ["Frachtfähre",5.04,2.32],["Sternenliner",5.31,2.21]
  ];
  function trafficHull(car){
    const type=[0,1,3,2,0,4,1,2][car.nid%8],h=hulls[type];
    car.kind=type;car.sfLength=h[1];car.sfWidth=h[2];
  }
  // Gleicher Flugkorridor. Hinter einer wartenden Fähre versetzt abbremsen.
  function follow(c,cars,L){
    let v=c.v;
    for(let i=0;i<cars.length;i++){
      const other=cars[i];
      if(c===other||other.idle||other.hit>0||other.dir!==c.dir)continue;
      let gap=(other.s-c.s)*c.dir;
      if(gap<0)gap+=L;
      if(gap<52)v=Math.min(v,Math.max(0,other.v+(gap-12)*.76));
    }
    return v;
  }
  function skiff(id){
    const type=id%5,paint=[0xef5d2f,0x65e3cf,0xffcb37,0x738bff,0xd66aff,0x59ddff,0xff417c,0x8feb68][id%8],
      ice=0xeaf0ff,graphite=0x202645,glass=0x164673,flame=[0x31edff,0xff639b,0x62a0ff,0xffae33,0x45faff][type];
    const buffers=[[],[]],colors=[[],[]];
    function face(a,b,c,d,h,lit=false){
      const j=+lit,v=color(h).multiplyScalar(lit?3.4:1);
      for(const p of [a,b,c,a,c,d]){buffers[j].push(...p);colors[j].push(v.r,v.g,v.b);}
    }
    // Profil = z, halbe Breite, halbe Höhe, Mittellinie, Farbe, seitlicher Versatz.
    function loft(side,sections,segments=8,lit=false){
      let prev;
      for(const [z,w,h,y,tint,x=0] of sections){
        const ring=[];
        for(let j=0;j<segments;j++){
          const a=(j+.5)*PI2/segments;
          ring.push([side*x+w*Math.cos(a),y+h*Math.sin(a),z]);
        }
        if(prev)for(let j=0;j<segments;j++){
          const next=(j+1)%segments;
          face(prev[j],prev[next],ring[next],ring[j],tint,lit);
        }
        prev=ring;
      }
    }
    if(type>=3){
      // Breite Frachtfähre mit Ladebehältern und ein schlankes Passagierschiff.
      const cargo=type===3,trim=cargo?0xffae33:0x45faff;
      if(cargo){
        loft(0,[[-2.85,0,0,1.05],[-2.8,.89,.76,1.04,graphite],[-2.55,.93,.8,1.05,ice],
          [.68,.93,.8,1.05,paint],[.93,.89,.76,1.05,graphite],[1.24,.75,.73,1.14,ice],
          [1.95,.71,.55,1.05,paint],[2.67,.59,.31,.89,glass],[2.84,0,0,.81,graphite]]);
        // Drei voneinander abgesetzte Container, Halterungen und Positionslichter.
        for(let bay=0;bay<3;bay++){
          const a=-2.56+bay*1.07;
          loft(0,[[a,0,0,1.57],[a+.08,1.02,.68,1.57,graphite],[a+.17,1.02,.7,1.57,ice],
            [a+.95,1.02,.7,1.57,bay===1?0x344463:paint],[a+1,0,0,1.57,graphite]],8);
          for(const d of [-1,1])loft(d,[[a+.18,0,0,1.77,0,.95],[a+.2,.042,.058,1.77,trim,.95],
            [a+.85,.042,.058,1.77,trim,.95],[a+.87,0,0,1.77,trim,.95]],4,true);
        }
      }else{
        loft(0,[[-2.96,0,0,1.2],[-2.65,.58,.48,1.14,graphite],[-1.88,.89,.77,1.11,ice],
          [1.15,.88,.72,1.12,ice],[2.46,.57,.45,.91,glass],[3.07,.26,.23,.74,paint],[3.31,0,0,.71,ice]],10);
        loft(0,[[-2.83,0,0,1.36],[-2.32,.08,.54,1.79,paint],[-2.12,.08,.54,1.79,ice],[-.83,0,0,1.57,paint]],4);
      }
      for(const d of [-1,1]){
        const x=cargo?1.09:1.04,r=cargo?.35:.28;
        loft(d,[[-2.92,0,0,.91,0,x],[-2.88,r,.42,.91,graphite,x],[-2.57,r,.43,.91,ice,x],
          [-1.59,r,.43,.91,paint,x],[-1.45,r,.42,.91,graphite,x],[1.2,r,.37,.88,cargo?graphite:paint,x],
          [2.28,.13,.15,.78,ice,.87],[2.52,0,0,.75,graphite,.78]]);
        loft(d,[[-3.34,0,0,.91,0,x],[-2.96,r*.75,.25,.91,trim,x],[-2.88,r*.91,.32,.91,ice,x]],8,true);
        loft(d,[[1.27,0,0,1,0,x],[1.67,.1,.07,1,trim,x],[2.28,0,0,.83,ice,.88]],6,true);
        if(!cargo)for(let win=0;win<7;win++){
          const z=-1.63+win*.36;
          face([d*.843,1.24,z],[d*.843,1.24,z+.23],[d*.802,1.42,z+.23],[d*.802,1.42,z],trim,true);
        }
      }
      loft(0,[[-2.89,0,0,.97],[-2.84,.49,.075,.97,trim],[-2.52,.62,.09,.97,trim]],6,true);
    }else{
      const w=[.44,.59,.63][type],nose=[2.19,1.95,1.88][type],end=[-1.65,-1.23,-1.84][type];
      loft(0,[[end,0,0,.68],[end,w*.88,.28,.7,graphite],[-.92,w,.36,.72,paint],
        [-.63,w,.36,.72,ice],[.48,w,.28,.68,paint],[nose-.23,w*(type===2?.8:.2),.12,.54,paint],[nose,0,0,.51,graphite]]);
      loft(0,[[-1.28,0,0,.86],[-.57,.35,.32,1,graphite],[-.39,.35,.33,1,ice],
        [.25,.32,.28,.97,glass],[1.23,0,0,.65,0x3288b7]],10);
      for(const side of [-1,1]){
        const tx=[.69,.84,.74][type],z=[-1.92,-1.73,-2.05][type],wide=type===2?.29:.21;
        // Flügel, Seitenflossen und abgesetzte Gondeln.
        loft(side,[[-1.5,0,0,.72,0,.69],[-1.19,.44,.12,.74,graphite,.67],
          [-.94,.44,.12,.73,ice,.65],[type===1?.83:-.27,type===1?.44:.32,.1,.65,paint,.61],
          [type===1?1.77:1.04,0,0,.55,ice,.38]],4);
        loft(side,[[z+.06,0,0,.64,0,tx],[z+.06,wide,.24,.64,graphite,tx],[z+.49,wide+.02,.25,.64,graphite,tx],
          [z+.6,wide+.02,.25,.64,ice,tx],[type===1?.77:-.32,wide,.22,.64,paint,tx],
          [type===0?1.57:1.21,.05,.06,.57,graphite,tx],[type===0?1.67:1.31,0,0,.57,ice,tx]]);
        loft(side,[[z+.06,0,0,.75,0,tx],[z+.26,.045,.36,type===1?.9:1.12,paint,tx+.09],
          [z+.4,.05,.33,type===1?.88:1.05,ice,tx+.08],[-.49,0,0,.77,graphite,tx]],4);
        loft(side,[[z-.37,0,0,.64,0,tx],[z-.06,wide*.62,.13,.64,flame,tx],
          [z+.025,wide*.81,.18,.64,0xf1ffff,tx],[z+.035,0,0,.64,flame,tx]],8,true);
        loft(side,[[.2,0,0,.8,0,tx],[.58,.034,.052,.77,flame,tx],[1.18,0,0,.59,ice,tx]],6,true);
      }
      if(type===2){
        // Breites drittes Triebwerk unter dem Heck des Kuriers.
        loft(0,[[-2.2,0,0,.54],[-1.95,.29,.12,.54,flame],[-1.84,.32,.13,.54,ice]],8,true);
      }else if(type===1){
        // Nach oben gezogene Leuchtkanten des Manta.
        for(const s of [-1,1]){
          face([s*.31,.81,-1.26],[s*1.04,1.08,-1.41],[s*1.04,1.15,-1.41],[s*.31,.88,-1.26],flame,true);
          face([s*.31,.81,-1.26],[s*1.04,1.08,-1.41],[s*.81,.82,.65],[s*.38,.7,.21],paint);
        }
      }else{
        loft(0,[[-1.55,0,0,1],[-1.22,.047,.39,1.25,paint],[-1.11,.048,.34,1.26,ice],[-.44,0,0,1.04,paint]],4);
      }
    }
    return buffers.map((v,j)=>{
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));
      g.setAttribute("color",new T.Float32BufferAttribute(colors[j],3));g.computeVertexNormals();
      const m=j?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
        new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.27,roughness:.36});
      return [g,m];
    });
  }
  function fleet(parent,total){
    const meshes=[],stock=[];
    function batch(g,m){
      const o=new T.InstancedMesh(g,m,total);
      o.count=0;o.frustumCulled=false;meshes.push(o);parent.add(o);return o;
    }
    for(let i=0;i<hulls.length;i++){
      const [paint,light]=skiff([5,6,7,3,4][i]);
      stock.push({name:hulls[i][0],body:batch(...paint),light:batch(...light)});
    }
    const bm=batch(new T.PlaneGeometry(2.8,4.2).rotateX(-PI/2),new T.MeshBasicMaterial({
      map:window.ND_AUTOS.soft(),transparent:true,opacity:.39,depthWrite:false,blending:T.AdditiveBlending,color:0x58caff}));
    const right=new V(),n=new V(),ahead=new V(),mat=new T.Matrix4(),roll=new T.Matrix4();
    return {stock,bm,begin(){for(const o of meshes)o.count=0;},
      draw(c,camera,limit){
        if(c.idle||(c.x-camera.position.x)**2+(c.z-camera.position.z)**2>limit*limit)return;
        const {body,light}=stock[c.kind];
        n.set(c.nx,c.ny,c.nz);ahead.set(Math.sin(c.h),0,Math.cos(c.h));
        right.crossVectors(n,ahead).normalize();ahead.crossVectors(right,n);
        mat.makeBasis(right,n,ahead).setPosition(c.x,c.y+.06,c.z);
        bm.setMatrixAt(bm.count++,mat);
        mat.multiply(roll.makeRotationZ(-.58*(c.steer||0)));
        mat.setPosition(c.x,c.y+.11+.055*Math.sin(.126*c.travel+c.nid),c.z);
        body.setMatrixAt(body.count++,mat);light.setMatrixAt(light.count++,mat);
      },
      end(){for(const o of meshes){o.visible=o.count>0;if(o.count)o.instanceMatrix.needsUpdate=true;}}};
  }

  // Fahrkoordinaten bleiben s/d in der Fahrbahnebene. Für die 3D-Darstellung
  // wird jeder Querschnitt um die Mittellinie gedreht. Die beiden Enden
  // liegen ganz auf der Geraden und vor dem Anschluss der Mondsichel.
  function corkscrew(k){
    const P=k.P,first=34,last=174,ax=new V(1,0,0),spin=new T.Quaternion(),m=new T.Matrix4(),v=new V();
    const transform=new T.Matrix4(),zero=new T.Matrix4();
    const lo=P[last].p.x,hi=P[first].p.x;
    function frame(x,y,z){
      if(x>=hi||x<=lo||z<497||z>546)return false;
      const i=clamp(Math.floor(first+(hi-x)*(last-first)/(hi-lo)),first,last-1);
      const a=P[i].p,b=P[i+1].p,u=(x-a.x)/(b.x-a.x);
      const cy=lerp(a.y,b.y,u),cz=lerp(a.z,b.z,u);
      if(Math.abs(y-cy)>15||Math.abs(z-cz)>22)return false;
      const f=(hi-x)/(hi-lo);
      // Durchgehende Drehung. Nur beim Ein- und Ausfahren wird sanft
      // beschleunigt bzw. abgebremst. Auch bei 180° bleibt die Steigung konstant.
      const ramp=.105,edge=Math.min(f,1-f),blend=Math.min(edge/ramp,1);
      const integral=edge<ramp?ramp*(blend**3-.5*blend**4):edge-ramp*.5;
      const theta=PI2*(f<=.5?integral/(1-ramp):1-integral/(1-ramp));
      // Tangente der leicht abschüssigen Geraden als Drehachse.
      ax.subVectors(a,b).normalize();
      spin.setFromAxisAngle(ax,theta);
      transform.makeRotationFromQuaternion(spin);
      const e=transform.elements;
      transform.setPosition(x-e[0]*x-e[4]*cy-e[8]*cz,
        cy-e[1]*x-e[5]*cy-e[9]*cz,cz-e[2]*x-e[6]*cy-e[10]*cz);
      return true;
    }
    function matrix(mat){
      const e=mat.elements;
      if(frame(e[12],e[13],e[14]))mat.premultiply(transform);
      return mat;
    }
    function instances(o){
      if(!o)return;
      for(let j=0;j<o.count;j++){
        o.getMatrixAt(j,m);
        const e=m.elements;
        if(!frame(e[12],e[13],e[14]))continue;
        o.setMatrixAt(j,m.premultiply(transform));
      }
      o.instanceMatrix.needsUpdate=true;
    }
    function ribbon(p,start=0,end=p.count,n=null){
      let changed=false;
      for(let i=start;i<end;i++){
        const x=p.getX(i);
        if(x>=hi||x<=lo||!frame(x,p.getY(i),p.getZ(i)))continue;
        v.fromBufferAttribute(p,i).applyMatrix4(transform);p.setXYZ(i,v.x,v.y,v.z);
        if(n){v.fromBufferAttribute(n,i).applyQuaternion(spin);n.setXYZ(i,v.x,v.y,v.z);}
        changed=true;
      }
      if(changed){p.needsUpdate=true;if(n)n.needsUpdate=true;}
      return changed;
    }
    function bake(root){
      const seen=new Set();
      root.updateMatrixWorld(true);
      root.traverse(o=>{
        if(!o.geometry||!o.matrixWorld.equals(zero))return;
        if(o.isInstancedMesh){
          instances(o);o.userData.trackMatrix=matrix;
          if(o.boundingSphere)o.computeBoundingSphere();
          return;
        }
        const g=o.geometry;
        if(seen.has(g)||!g.attributes.position)return;
        seen.add(g);
        if(ribbon(g.attributes.position,0,g.attributes.position.count,g.attributes.normal)){
          g.computeBoundingSphere();if(g.boundingBox)g.computeBoundingBox();
        }
      });
    }
    function pose(o){
      o.position.applyMatrix4(transform);o.quaternion.premultiply(spin);
    }
    function vehicles(all,cam,me,fire,blob,beams,trails,fx){
      for(const c of all){
        if(!frame(c.x,c.y,c.z))continue;
        pose(c.b.g);
        if(c===me){
          pose(cam);cam.up.applyQuaternion(spin);pose(fire);
          cam.updateMatrixWorld(true);
        }
      }
      instances(blob);instances(beams);
      ribbon(trails.geometry.attributes.position);
      for(const obj of fx)if(obj?.isInstancedMesh&&obj.visible)instances(obj);
    }
    return {bake,matrix,ribbon,instances,vehicles};
  }

  // Jede Durchfahrt hat ihre eigene Inszenierung. Der Anflug ist an die
  // Entfernung gebunden, die Explosion und ihre Stoßfront laufen in Spielzeit.
  function conjunction(k,group){
    const dir=1,hit=2970,origin=575;
    const scene=new T.Group();scene.name="Konjunktion";scene.visible=false;group.add(scene);
    const center=new V(origin,214,-538);
    const clock={value:0},heat={value:0};
    const vert=`varying vec3 local;varying vec3 viewDir;
      void main(){local=position;vec4 p=modelMatrix*vec4(position,1.);
        viewDir=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
    const noiseMap={value:null},economy={value:0};
    const noise=`
      uniform sampler2D sfNoise;
      uniform float sfEconomy;
      float grain(vec3 p){
        vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        vec2 st=(i.xy+vec2(37.,17.)*i.z+u.xy+.5)/256.;
        vec2 v=textureLod(sfNoise,st,0.).rg;
        return mix(v.r,v.g,u.z);
      }
      float fbm(vec3 p){
        float v=.54*grain(p)+.27*grain(p*2.15+5.);
        if(sfEconomy>.5)return v+.095;
        return v+.13*grain(p*4.4)+.06*grain(p*9.3);
      }`;
    // Die Oberfläche besteht aus geschlossenen Krustenstücken. Die Platten
    // bleiben am Kontaktpunkt noch verbunden, bis die Bruchfront sie erreicht.
    const age={value:-1},power={value:1},relief={value:1};
    function crust(){
      // Das duale Netz liefert Zellen mit gemeinsamen, unregelmäßigen Kanten.
      const src=new T.IcosahedronGeometry(1,3),p=src.attributes.position;
      const pos=[],cores=[],edges=[],seed=rng(3871),cells=new Map();
      function read(i){
        const v=new V().fromBufferAttribute(p,i),key=v.toArray().map(x=>x.toFixed(4)).join("/");
        if(!cells.has(key))cells.set(key,{v,rim:[]});
        return cells.get(key);
      }
      for(let j=0;j<p.count;j+=3){
        const tri=[read(j),read(j+1),read(j+2)],center=new V();
        for(const c of tri)center.addScaledVector(c.v,.24+seed()*.98);
        center.normalize();
        for(const c of tri)c.rim.push(center);
      }
      src.dispose();
      for(const {v,rim} of cells.values()){
        const u=rim[0].clone().cross(v).normalize(),w=u.clone().cross(v);
        const angle=a=>Math.atan2(a.dot(u),a.dot(w));
        rim.sort((a,b)=>angle(a)-angle(b));
        const mid=v.clone().multiplyScalar(.92),jitter=seed();
        const vertex=(x,e,t)=>{pos.push(...x.toArray());cores.push(...mid.toArray(),jitter);edges.push(e,t);};
        const inner=v.clone().multiplyScalar(.6+.25*seed());
        for(let l=0;l<rim.length;l++){
          const a=rim[l],b=rim[(l+1)%rim.length];
          const h=a.clone().lerp(b,.5).normalize();
          const wobble=.021*Math.sin(h.x*280.+h.z*57.);
          h.addScaledVector(east,wobble).addScaledVector(up,-wobble*.51).normalize();
          for(const [x,y] of [[a,h],[h,b]]){
            vertex(x,0,0);vertex(y,0,0);vertex(v,1,0);
            vertex(y,0,1);vertex(x,0,1);vertex(inner,0,1);
          }
        }
      }
      const g=new T.BufferGeometry();
      for(const [name,data,size] of [["position",pos,3],["plate",cores,4],["edge",edges,2]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,size));
      return g;
    }
    const sphere=crust();
    const worlds=[-1,1].map(side=>{
      const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sfNoise:noiseMap,sfEconomy:economy,clock,heat,age,relief,signZ:{value:side*dir},ice:{value:side<0?1:0}},
        vertexShader:`
        attribute vec4 plate;attribute vec2 edge;
        uniform float age,signZ; varying vec3 local,viewDir,outer;varying vec2 border;varying float split,burn;
        vec3 spinPlate(vec3 v,vec3 axis,float t){
          return v*cos(t)+cross(axis,v)*sin(t)+axis*dot(axis,v)*(1.-cos(t));
        }
        void main(){
          float j=plate.w;
          vec3 n=normalize(plate.xyz);
          // Der Bruch wandert vom Ort des Aufpralls zur abgewandten Seite.
          float delay=(.5+.5*n.z*signZ)*.64+.16*j;
          split=max(0.,age-delay);
          burn=smoothstep(2.15+1.65*j,3.55+1.65*j,split);
          vec3 d=normalize(n+vec3(.36*sin(j*77.),.39*cos(j*45.),signZ*.21));
          vec3 axis=normalize(vec3(.24+j,sin(j*55.),cos(j*18.)));
          float a=split*(.82+2.6*j);
          vec3 q=plate.xyz+spinPlate(position-plate.xyz,axis,a);
          // Die Krustenstücke breiten sich im Hintergrund seitlich aus.
          // Die größeren Flugkörper im Vordergrund haben eigene Bahnen.
          d.x*=.14;
          vec2 away=normalize(vec2(d.y+.001,d.z+signZ*.45)+vec2(.0001));
          q.yz+=away*max(0.,split-1.)*max(0.,split-1.)*.22;
          q+=d*(split*(.38+1.34*j)+.066*split*split);
          // Kleine Bruchstücke glühen von der Kante her auf und ziehen
          // sich zu Funken zusammen. Kein zeitgesteuertes Pixelrauschen.
          q-=spinPlate(position-plate.xyz,axis,a)*(burn*burn);
          local=position;outer=spinPlate(normalize(position),axis,a);border=edge;
          vec4 wp=modelMatrix*vec4(q,1.);viewDir=cameraPosition-wp.xyz;
          gl_Position=projectionMatrix*viewMatrix*wp;
        }`,fragmentShader:noise+`
        uniform float clock,heat,age,signZ,ice,relief;
        varying vec3 local,viewDir,outer;varying vec2 border;varying float split,burn;
        void main(){
          vec3 v=normalize(viewDir),n=normalize(outer);
          vec3 sun=normalize(vec3(.35*v.x,.34,-signZ));
          float edge=pow(1.-abs(dot(n,v)),3.);
          float light=max(0.,dot(n,sun)),dawn=smoothstep(-.25,.4,dot(n,sun));
          vec3 p=normalize(local);float t=(clock-max(age,0.))*.074*signZ;
          p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz;
          float cloud=fbm(p*5.2+vec3(0.,clock*.016,0.));
          float ridges=fbm(p*11.+2.8*cloud);
          float sea=smoothstep(.43,.64,cloud+.21*(ridges-.5));
          vec3 tint=mix(vec3(1.,.24,.045),vec3(.09,.62,1.),ice);
          vec3 land=mix(vec3(.016,.01,.05),tint*.8,sea);
          land+=vec3(.74,.87,1.)*smoothstep(.59,.76,ridges)*(.26+.74*ice);
          float cracks=1.-smoothstep(.003,.04+.025*heat,abs(ridges-.5));
          vec3 c=land*(.14+1.23*light)+tint*(edge*(.44+1.25*dawn)+.09*dawn);
          c+=mix(tint,vec3(1.,.53,.1),heat)*cracks*(.14+heat*1.35)*(.06+light);
          float fracture=smoothstep(.2,.8,heat)*(.14+.86*smoothstep(-.08,.38,age));
          float vein=exp(-border.x*17.)*fracture;
          float cool=exp(-split*1.35);
          float seam=smoothstep(.43,.64,ridges+.145*cloud);
          vec3 core=vec3(.04,.012,.008)+vec3(1.8,.29,.014)*(.04+1.4*seam*seam)*(.11+cool);
          c*=.14+.86*cool;
          c=mix(c,core,border.y*.92)+vein*vec3(1.8,.56,.11)*(.12+cool);
          c+=vec3(1.,.6,.24)*pow(light,5.)*heat*2.7*cool;
          float ember=smoothstep(.01,.52,burn+.13*seam-.08*border.x)*smoothstep(0.,.15,burn);
          vec3 coal=mix(vec3(.86,.064,.008),vec3(1.95,.49,.038),seam);
          c=mix(c,coal,ember)*(1.-smoothstep(.77,1.,burn));
          gl_FragColor=vec4(c*mix(1.,relief,smoothstep(.0,.25,split)),1.);
        }`});
      const o=new T.Mesh(sphere,mat);o.frustumCulled=false;scene.add(o);return o;
    });
    // Turbulenter Feuerball hinter den äußeren Gesteinsplatten.
    const nova=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      uniforms:{sfNoise:noiseMap,sfEconomy:economy,age,power},side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:vert,fragmentShader:noise+`
      varying vec3 local;uniform float age,power;
      void main(){
        vec2 p=local.xy*2.;float r=length(p);
        if(r>=.99)discard;
        float a=atan(p.y,p.x);
        float u=max(0.,age),rad=.08+.84*(1.-exp(-.94*u));
        vec2 flow=p/max(.24,.57+u*.44);
        float b=fbm(vec3(flow*6.,u*.87));
        float c=fbm(vec3(cos(a)*7.,sin(a)*7.,u*.37));
        float plume=fbm(vec3(flow*14.+b*4.,u*1.42));
        float d=r+(.52-b)*.47+(.51-plume)*.24;
        float fire=1.-smoothstep(.055,.54,d+.055*u);
        float rim=exp(-abs(r-rad)*120.)+exp(-abs(r-rad)*24.)*.25;
        float core=exp(-8.*r)*(2.2+3.1*exp(-u*5.));
        float rays=exp(-r*3.2)*pow(c,5.)*19.;
        float flare=exp(-abs(p.y+.105*p.x)*112.-abs(p.x)*4.5-2.55*u);
        vec3 col=mix(vec3(1.6,.125,.006),vec3(2.4,1.1,.175),plume)*fire*(.48+plume*1.6);
        col+=vec3(1.,.69,.34)*rays+vec3(1.,.91,.73)*core;
        col+=vec3(.33,.66,1.)*rim*2.4+vec3(1.,.7,.45)*flare*4.6;
        gl_FragColor=vec4(col*power*(1.-smoothstep(.88,.99,r)),1.);
      }`}));
    nova.material.forceSinglePass=true;
    nova.position.copy(center);nova.position.x-=dir*38;nova.rotation.y=-dir*PI/2;scene.add(nova);
    // Die Druckfront wächst zu einem Lichtbogen mit einem breiten Nachlauf.
    const count=64,points=[],uv=[],ix=[],wavePower={value:0};
    for(let i=0;i<=count;i++){
      const a=i/count*PI;
      for(let j=0;j<=1;j++){
        points.push(j*54,(46+5*j)*Math.sin(a)-2,(52+6*j)*Math.cos(a));uv.push(i/count,j);
      }
      const l=i*2;if(i)ix.push(l-2,l,l-1,l-1,l,l+1);
    }
    for(const [x,y,z,u,v] of [[0,.21,-44,0,0],[0,.21,44,1,0],[54,.22,-44,0,1],[54,.22,44,1,1]]){
      points.push(x,y,z);uv.push(u,v);
    }
    const base=points.length/3-4;
    ix.push(base,base+1,base+2,base+1,base+3,base+2);
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
    const surf=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{wavePower},transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;uniform float wavePower;
        void main(){
          float v=st.y;
          float a=exp(-v*23.)+.34*exp(-v*4.)+.24*exp(-abs(v-.35)*17.);
          gl_FragColor=vec4(mix(vec3(.12,.48,1.),vec3(.69,1.,1.),a*.72)*a*wavePower*1.52,1.);
        }`}));
    surf.name="Druckwelle";scene.add(surf);
    const frontLight=new T.Mesh(new T.PlaneGeometry(126,58),new T.ShaderMaterial({
      uniforms:{wavePower,age},transparent:true,side:T.DoubleSide,depthWrite:false,premultipliedAlpha:true,
      vertexShader:vert,fragmentShader:`varying vec3 local;uniform float wavePower,age;
        void main(){
          vec2 p=local.xy+vec2(0.,.5);
          float r=length(vec2(p.x*1.21,(p.y+.034)*.79));
          float edge=abs(r-.5);
          float rim=exp(-edge*117.)+.31*exp(-edge*28.);
          float y=p.y-.22*p.x*p.x+.012*sin(24.*p.x+age*3.);
          float stripe=exp(-abs(y-.113)*78.)+.40*exp(-abs(y-.105)*21.);
          float veil=(.10+.08*cos(22.*r-3.*age))*(1.-smoothstep(.26,.50,r));
          // Ein blauer Saum bleibt auch vor dem hellen Feuerball lesbar.
          float shell=exp(-abs(r-.466)*35.);
          float gain=wavePower*(1.-smoothstep(.445,.50,abs(p.x)));
          vec3 light=vec3(.24,.57,1.)*(veil+stripe*.68)+vec3(.52,.98,1.)*rim;
          light+=vec3(.018,.19,.53)*shell;
          gl_FragColor=vec4(light*gain,clamp((.59*shell+.17*rim+.25*stripe)*gain,0.,.75));
        }`}));
    frontLight.position.y=28.7;frontLight.rotation.y=PI/2;surf.add(frontLight);
    const rand=rng(68431),n=mobile?140:280,shards=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshBasicMaterial({fog:false,color:color(0xffbf62).multiplyScalar(2.4)}),n);
    const paths=Array.from({length:n},()=>[rand()*PI2, 82+rand()*340, rand()*240-150, .48+rand()*3.8]);
    shards.frustumCulled=false;scene.add(shards);
    const tmp=new T.Group();
    // Die äußeren Brocken fliegen auf Augenhöhe an der Strecke vorbei.
    // 27 m Mindestabstand zur Mittellinie, kein Eintrag in der Kollisionsliste.
    const sizes=[6.7,4.2,5.4,8.2,3.8,5.6,4.4,3.2,4.8,6.1,3.3,4.5];
    const rocks=mobile?8:12,stone=new T.IcosahedronGeometry(1,1);
    const rockMat=new T.ShaderMaterial({uniforms:{sfNoise:noiseMap,sfEconomy:economy,age},vertexShader:`
      varying vec3 loc,normalW;varying float distanceX;
      void main(){
        loc=position;float crag=1.+.17*sin(loc.x*9.+loc.y*12.)+.12*cos(loc.z*11.);
        vec4 p=instanceMatrix*vec4(position*crag,1.);
        normalW=normalize(mat3(instanceMatrix)*normal);
        distanceX=abs(cameraPosition.x-p.x);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,fragmentShader:noise+`
      varying vec3 loc,normalW;varying float distanceX;uniform float age;
      void main(){
        vec3 n=normalize(normalW);float ash=fbm(loc*4.);
        float lava=1.-smoothstep(.007,.062,abs(ash-.49));
        float hot=.5+.5*dot(n,normalize(vec3(.25,.36,-.75)));
        vec3 c=vec3(.16,.095,.08)*(.21+ash)*(.35+hot);
        c+=vec3(1.,.17,.012)*(.04+.44*hot*hot+lava*(.58+.77*hot));
        c+=vec3(.57,.21,.045)*pow(1.-abs(n.x),3.);
        gl_FragColor=vec4(c,1.);
      }`});
    const chunks=new T.InstancedMesh(stone,rockMat,rocks);
    const wakes=new T.InstancedMesh(new T.ConeGeometry(1,1,7),
      new T.MeshBasicMaterial({fog:false,color:color(0xff6a16).multiplyScalar(1.7),
        transparent:true,blending:T.AdditiveBlending,opacity:.38,depthWrite:false}),rocks);
    chunks.frustumCulled=wakes.frustumCulled=false;scene.add(chunks,wakes);
    const toUp=new V(0,1,0),wake=new V();
    const flights=Array.from({length:rocks},(_,i)=>{
      const sign=(i%2?-1:1)*dir,delay=.12+i*.054;
      const speed=[340,414,270,314,380,236,300,285,350,400,324,278][i];
      const offset=sign*[28,37,43,32,55,36,51,60,30,46,54,38][i];
      return {delay,speed,offset,z0:sign*(4+rand()*19),y0:center.y+rand()*54-24,
        y1:76+rand()*29,wide:sign*(12+rand()*28),size:sizes[i]};
    });
    // Jeden Brocken erst hinter dem Fahrer samt Nachleuchten ausmustern.
    // Kein Ablauf per Lebenszeit.
    const passed=new Uint8Array(rocks);
    function fly(dt,playerX){
      let count=0;
      for(let i=0;i<rocks;i++){
        if(passed[i])continue;
        const f=flights[i],t=dt-f.delay;
        if(t<=0)continue;
        const dist=t*f.speed;
        if(dir*(playerX-origin)+dist>22+7*f.size){
          passed[i]=1;continue;
        }
        const u=Math.min(1,dist/524);
        const x=origin-dir*dist,y=lerp(f.y0,f.y1,u)+Math.sin(u*PI)*11 - 11*ss(.35,2.4,t);
        const dz=lerp(f.z0,f.offset,u)+f.wide*Math.max(0,dist-524)/410;
        const radius=f.size*ss(0,.15,t);
        tmp.position.set(x,y,-538+dz);tmp.rotation.set(t*3+i,t*2.7+i*.24,t*1.77);
        tmp.scale.set(radius*1.18,radius,radius*.81);
        tmp.updateMatrix();chunks.setMatrixAt(count,tmp.matrix);
        wake.set(dir,dist<524?(f.y0-f.y1)/524:0,dist<524?(f.z0-f.offset)/524:-f.wide/410).normalize();
        tmp.position.addScaledVector(wake,radius*3.3);
        tmp.scale.set(radius*.69,radius*6.6,radius*.69);
        tmp.quaternion.setFromUnitVectors(toUp,wake);tmp.updateMatrix();
        wakes.setMatrixAt(count++,tmp.matrix);
      }
      chunks.count=wakes.count=count;chunks.visible=wakes.visible=count>0;
      chunks.instanceMatrix.needsUpdate=wakes.instanceMatrix.needsUpdate=true;
    }

    let warning=false,fracture=false,fired=false;
    let lastLap=-1,previous=-Infinity,burst=-1,crossed=false,previousTime=-1;
    function update(me,t,active,quiet,shock,cue=()=>{},stage=0){
      const lap=Math.floor(me.s/k.len),s=me.s-lap*k.len;
      const progress=me.s-(k.len+(hit));
      if(!active||lap!==lastLap||t<previousTime){
        burst=-1;passed.fill(0);crossed=false;warning=fracture=false;previous=-Infinity;lastLap=lap;
      }
      previousTime=t;
      // Die Startaufstellung hat negative Wegwerte. Runde zwei beginnt bei k.len.
      // Bei einem Rücksetzer über die Rundenlinie bleibt das Ereignis verbraucht.
      if(!active||lap!==1){scene.visible=false;return;}
      if(!fired&&previous<0&&progress>=0&&progress<45){
        fired=true;burst=t;cue("rupture");
        shards.count=stage>=5?Math.round(.50*n):stage>=2?Math.round(.74*n):n;
      }
      previous=progress;
      const dt=burst<0?-1:t-burst;
      scene.visible=active&&(burst<0?!fired&&progress> -430&&progress<45:dt<7.5||passed.includes(0));
      if(!scene.visible)return;
      economy.value=stage>=2?1:0;clock.value=t;age.value=dt;
      const approach=clamp(1+progress/400,0,1);
      const close=burst<0?approach:1;
      const seconds=Math.max(0,dt);
      heat.value=ss(.62,1,close);relief.value=quiet?.52:1;
      worlds.forEach((o,j)=>{
        const sign=j?1:-1,r=j?82:104;
        o.scale.setScalar(r);
        o.position.copy(center);
        o.position.z+=dir*sign*(r+175*(1-close)-32*(1-Math.exp(-seconds*2.4)));
        o.position.y+=sign*(5+35*(1-close));
      });
      const fade=ss(-430,-340,progress);
      if(burst<0)for(const o of worlds)o.scale.multiplyScalar(Math.max(.001,fade));
      nova.visible=shards.visible=dt>=0&&dt<4.95;
      surf.visible=chunks.visible=wakes.visible=false;
      if(dt<0)return;
      power.value=(quiet?.42:1.28)*(1-ss(.85,4.95,dt));
      nova.scale.setScalar(148+860*ss(0,1.52,dt)+dt*32);
      fly(dt,Number.isFinite(me.x)?me.x:k.P[Math.floor(s/k.dl)%k.N].p.x);
      if(!fracture&&dt>.55){fracture=true;cue("fly");}
      const travelScale=dt*(1+.55*Math.exp(-dt*2.1));
      if(shards.visible)for(let i=0;i<shards.count;i++){
        const [a,v,h,r]=paths[i],rad=travelScale*v;
        tmp.position.copy(center);tmp.position.x+=h*dt*(1.28-dt*0.11);
        tmp.position.y+=rad*Math.sin(a)-8.2*dt*dt + Math.sin(dt*5.4+i)*2.4;
        tmp.position.z+=rad*Math.cos(a) + Math.cos(dt*3.8+i*0.6)*2.8;
        tmp.rotation.set(-a,0,0);tmp.scale.set(r,r,r*(5.4-dt*.8)).multiplyScalar(Math.max(.001,power.value));
        tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
      }
      if(shards.visible)shards.instanceMatrix.needsUpdate=true;
      // Nach dem Aufbau verliert die Front Tempo. Ton und Bild verwenden
      // dieselbe Entfernung zur Welle, auch bei Boost.
      const travel=Math.max(0,dt-.48),tail=120*Math.exp(-travel/1.1);
      const offset=525-70*travel-(120-tail);
      const remaining=offset-progress;
      const front=hit+dir*offset,u=front/k.dl,j=Math.floor(u);
      if(!warning&&travel>0&&remaining>0){
        const closing=70+clamp(me.v||0,0,110);
        let lead=remaining/closing;
        for(let i=0;i<3;i++)lead=(remaining-tail*(1-Math.exp(-lead/1.1)))/closing;
        if(lead<=2.24){warning=true;cue("warning",lead);}
      }
      const rise=ss(.06,1.32,dt);
      wavePower.value=(quiet?.34:1.22)*ss(.06,.97,dt)*(1-ss(54,85,-remaining));
      if(remaining> -85){
        surf.visible=true;surf.position.lerpVectors(k.P[j].p,k.P[j+1].p,u-j);
        surf.scale.set(1,.15+.85*rise,.15+.85*rise);
        surf.rotation.y=0;
      }
      if(!crossed&&remaining<=0){crossed=true;shock(quiet);}
    }
    // Nur für die aktive Strecke erzeugen und beim Wechsel freigeben.
    update.prepare=()=>{
      const random=rng(7310),data=new Uint8Array(65536);
      for(let i=0;i<data.length;i++)data[i]=random()*256;
      const image=canvas(256,256,ctx=>{
        const pixels=ctx.createImageData(256,256),p=pixels.data;
        for(let i=0;i<data.length;i++){
          p[4*i]=data[i];p[4*i+1]=data[(((i>>8)+17)&255)*256+((i+37)&255)];p[4*i+3]=255;
        }
        ctx.putImageData(pixels,0,0);
      });
      const texture=new T.CanvasTexture(image);
      texture.flipY=false;texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.magFilter=texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
      noiseMap.value=texture;
    };
    update.free=()=>{if(noiseMap.value)noiseMap.value.dispose();noiseMap.value=null;};
    update.reset=()=>{fired=false;lastLap=-2;scene.visible=false;};
    return update;
  }

  // Gemeinsamer Effektbus mit Lautstärkeregelung und Limiter des Spiels.
  const windBuffers=new WeakMap();
  function starSound(ac,out,type,at=ac.currentTime,lead=1.25){
    let wind=windBuffers.get(ac);
    if(!wind){
      wind=ac.createBuffer(1,Math.ceil(ac.sampleRate*3),ac.sampleRate);
      const data=wind.getChannelData(0),rand=rng(69291);
      for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
      windBuffers.set(ac,wind);
    }
    function layer(shape,delay,hz,end,attack,decay,level,pan=0,q=.8){
      const start=at+delay,peak=start+attack,finish=peak+decay;
      const gain=ac.createGain(),air=shape==="bandpass"||shape==="lowpass";
      const src=air?ac.createBufferSource():ac.createOscillator();
      const f=air?ac.createBiquadFilter():src;
      if(air){src.buffer=wind;src.loop=true;src.connect(f);f.Q.value=q;}
      f.type=shape;
      f.frequency.setValueAtTime(hz,start);
      f.frequency.exponentialRampToValueAtTime(end,attack>decay?peak:start+decay*.78);
      f.connect(gain);gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(level,peak);
      gain.gain.exponentialRampToValueAtTime(.0001,finish);
      if(ac.createStereoPanner&&pan){
        const p=ac.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(out);
      }else gain.connect(out);
      if(air)src.start(start,(delay*9+Math.abs(hz*.007)+pan+1)%2);
      else src.start(start);
      src.stop(finish+.01);
    }
    if(type==="rupture"){
      layer("lowpass",0,2500,96,.009,2.4,.74);
      layer("sine",.018,138,29,.012,1.93,.36);
      layer("triangle",.033,267,53,.008,1.16,.19);
      layer("bandpass",.09,630,74,.15,2.08,.67,-.23);
      for(let i=0;i<8;i++){
        const d=.055+i*.079+.028*Math.sin(i*17);
        layer("bandpass",d,4400-287*i,240,.003,.24+.027*i,.44-i*.024,i%2?.54:-.61,1.1);
      }
    }else if(type==="fly"){
      for(const [d,pan] of [[.06,-.73],[.51,.79],[1.06,-.65],[1.7,.74]]){
        layer("bandpass",d,2700,155,.32,.82,.39,pan,.9);
        layer("triangle",d+.14,256,57,.16,.49,.055,pan);
      }
    }else if(type==="warning"){
      // Das Crescendo erreicht seinen Höhepunkt kurz vor der Wellenfront.
      const rise=clamp(lead-.07,.42,2.4);
      layer("sine",0,33,86,rise,.56,.27);
      layer("triangle",0,71,172,rise,.43,.105);
      layer("bandpass",0,140,1860,rise,.54,.48,-.38,1.18);
      layer("lowpass",0,109,3250,rise,.48,.32,.43);
    }else if(type==="impact"){
      layer("lowpass",0,7800,74,.005,1.65,.88);
      layer("sine",.004,127,30,.016,2.65,.52);
      layer("triangle",.013,225,47,.012,1.57,.235);
      layer("bandpass",.038,960,90,.085,2.37,.78,.28);
      layer("lowpass",.15,409,62,.18,2.68,.74,-.45);
      layer("sine",.21,86,33,.05,1.82,.22);
    }
  }

  // Streckenmeter. Es werden dieselben Querschnitte für die Straße und ihre Physik verwendet.
  function orbital(c){
    const {k,group}=c,{P,dl,len:L,N}=k,dir=1;
    const pipes=[[1299,1449,.036],[1560,1734,.036],[5820,6111,.024]];
    const segments=pipes.map(([a,b,gain])=>{
      const q=P[Math.round((a+b)*.5/dl)],mid=Math.round((a+b)*.5/dl)*dl;
      const scale=1/Math.hypot(q.t.x,q.t.z);
      for(let j=Math.round(a/dl);j<=Math.round(b/dl);j++){
        const s=j*dl;P[j].bowl=gain*ss(a,a+49,s)*ss(b,b-49,s);
      }
      return {q,mid,a,b,tx:q.t.x*scale,tz:q.t.z*scale};
    });
    // Die Strecke behält ihre Checkpoints. Die echten Bogenlängen der Lichtstraße
    // werden separat gemessen, damit auch die KI jeden Meter fahren muss.
    const lip=Math.round((3132)/dl),span=86;
    const lipS=(lip)*dl,ref=P[lip].p,baseX=ref.x;
    const rows=[],bend=25,apex=40,exit=62,settle=69,unit=span/86;
    const edge=Math.round(exit*unit),jump=lipS+edge*dl;
    const angle=(n,turn)=>{
      const x=n/unit,left=-PI/3;
      if(x<bend)return 0;
      if(x<apex)return lerp(0,left,(x-bend)/(apex-bend));
      if(x<exit)return lerp(left,turn,(x-apex)/(exit-apex));
      return turn*clamp((86-x)/(86-settle),0,1);
    };
    // Den Ausfahrtswinkel so wählen, dass die letzte Linkskurve exakt
    // auf der alten Mittellinie endet.
    let lo=0,hi=PI/2;
    for(let i=0;i<32;i++){
      const turn=(lo+hi)*.5;
      let z=0;
      for(let j=0;j<span;j++)z+=Math.sin(angle(j+.5,turn));
      if(z<0)lo=turn;else hi=turn;
    }
    const turn=(lo+hi)*.5;
    let lengthX=0;
    for(let n=0;n<span;n++)lengthX+=Math.cos(angle(n+.5,turn));
    const stride=(P[lip+dir*span].p.x-baseX)*dir/lengthX;
    let px=baseX,pz=ref.z;
    const takeY=P[lip+edge*dir].p.y+4.8;
    for(let n=0;n<=span;n++){
      const i=lip+n*dir,q=P[i],u=n/unit,a=angle(n,turn);
      const k=n===span?0:(angle(n+.5,turn)-angle(n-.5,turn))/stride;
      const bank=.075*(-ss(21,31,u)+2*ss(32,48,u)-ss(50,62,u));
      const deck=ref.y-13.4-3*ss(3,31,u);
      const top=lerp(deck,takeY,ss(29,60,u));
      const y=n===0||n>edge?q.p.y:top;
      rows.push({i,x:q.p.x,y:q.p.y,z:q.p.z,center:new V(px,y,pz),a,k,bank,
        right:new V(-Math.sin(a)*dir,0,Math.cos(a)*dir)});
      px+=Math.cos(angle(n+.5,turn))*stride*dir;
      pz+=Math.sin(angle(n+.5,turn))*stride*dir;
    }
    function routePoint(n,original,sign){
      const row=rows[n],q={...original},b=rows[Math.min(n+1,span)],a=rows[Math.max(n-1,0)];
      q.p=row.center.clone();
      const slope=n<=1||n===edge?0:n===edge+1?(b.center.y-row.center.y)/stride:(b.center.y-a.center.y)/(2*stride);
      q.t=new V(dir*Math.cos(row.a),slope,dir*Math.sin(row.a)).multiplyScalar(sign).normalize();
      q.r=row.right.clone().multiplyScalar(sign);
      q.bank=row.bank*sign;
      q.b=q.r.clone();q.b.y=-Math.tan(q.bank);q.b.normalize();
      q.n=new V().crossVectors(q.b,q.t).normalize();if(q.n.y<0)q.n.negate();
      q.h=Math.atan2(q.t.x,q.t.z);
      q.k=q.k0=sign*row.k;
      q.v=Math.min(64,Math.sqrt(54/Math.max(.0001,Math.abs(q.k))));
      q.slim=1;q.sfBridge=true;
      q.sfNext=n<span?dl/stride:1;q.sfPrev=n?dl/stride:1;
      return q;
    }
    const pads=[
      [90,0,1],[212,0,1],[375,0,1],[509,0,1],
      [900,-.30,.43],[1341,0,.60],[1629,.24,.53],[2229,0,.58],
      [2478,-.25,.48],[2766,0,.58],[3744,.15,.57],[4401,0,.55],
      [4716,-.13,.58],[5145,.2,.55],[5502,-.53,.29],[5502,.53,.29],
      [5910,0,.55],[6072,0,.57]
    ].map(([s,d,w])=>{
      const i=Math.round(s/dl),q=P[i],width=q.wall-1;
      return {i,s:(i)*dl,d:d*width*dir,w:w*width};
    });
    // Dreifachpfeile aus einem gemeinsamen Netz, mit der Rolle mitgedreht.
    function sheet(name){
      const xyz=[],rgb=[],idx=[];
      function point(i,d,h,tone){
        const j=Math.floor(i),q=P[j],b=P[j+1],f=i-j,u=d/q.hw;
        xyz.push(lerp(q.p.x,b.p.x,f)+q.r.x*d,lerp(q.p.y,b.p.y,f)-Math.tan(q.bank)*d+Math.max(0,.05*(1-u*u))+h,lerp(q.p.z,b.p.z,f)+q.r.z*d);
        rgb.push(...tone);
      }
      function quad(a,b,l,r,h,tone,sl=0,sr=0){
        const j=xyz.length/3;
        point(a+sl,l,h,tone);point(a+sr,r,h,tone);point(b+sr,r,h,tone);point(b+sl,l,h,tone);
        idx.push(j,j+1,j+2,j,j+2,j+3);
      }
      function finish(){
        const geo=new T.BufferGeometry();
        geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
        geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);
        const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
        mesh.name=name;group.add(mesh);return mesh;
      }
      return {quad,finish};
    }
    const paint=sheet("Impulsfelder"),ice=[.37,2.1,2.6],mint=[.07,1.7,.76];
    for(const {i,d,w} of pads){
      const mid=d*dir,m=Math.max(2,Math.ceil(w/2));
      for(let j=-3;j<3;j++)for(let n=-m;n<m;n++){
        const a=i+dir*j,l=mid+w*n/m,r=l+w/m;
        paint.quad(a,a+dir,l,r,.102,[.025,.105,.27]);
        for(const z of [-1,1])if(n===(z<0?-m:m-1)){
          const edge=mid+z*w;paint.quad(a,a+dir,edge,edge-z*.25,.145,mint);
        }
        if(!(j%2))continue;
        const tilt=n=>1.15*(1-Math.abs(n/m));
        paint.quad(a,a+dir*.59,l,r,.155,j===-1?ice:mint,dir*tilt(n),dir*tilt(n+1));
      }
    }
    for(const [a,b] of pipes)for(let i=Math.ceil(a/dl);i<b/dl-1;i++){
      for(const sign of [-1,1]){
        const edge=sign*(P[i].wall-1.6);
        paint.quad(i,i+1,edge,edge+sign*.22,.086,i%10<7?ice:[.77,.16,1.8]);
      }
    }
    paint.finish();
    // Ein einziges Netz für den Lichtteppich, die Randlichter und die Kurvenpfeile.
    const clock={value:0},head={value:-80};
    function makeBridge(){
      const xyz=[],coords=[],modes=[],idx=[];
      function point(n,d,h,type){
        const r=rows[n],p=r.center;
        xyz.push(p.x+d*r.right.x,p.y+h-d*Math.tan(r.bank)+.05*(1-d*d/156.25),p.z+d*r.right.z);
        coords.push(.5+d/25,n*stride);modes.push(type);
      }
      function band(l,r,h,h2,type){
        const start=modes.length;
        for(let n=1;n<=edge;n++){
          point(n,l,h,type);point(n,r,h2,type);
          if(n===edge)break;
          const i=start+(n-1)*2;idx.push(i,i+1,i+2,i+1,i+3,i+2);
        }
      }
      for(let j=0;j<12;j++)band((j-6)*25/12,(j-5)*25/12,0,0,0);
      for(const side of [-1,1]){
        band(side*12.23,side*12.5,0,.045,1);
        band(side*12.5,side*12.5,-.7,.04,2);
        band(side*12.46,side*12.52,.62,.75,1);
        band(side*12.45,side*12.45,.04,.62,3);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(coords,2));
      geo.setAttribute("kind",new T.Float32BufferAttribute(modes,1));geo.setIndex(idx);
      const material=new T.ShaderMaterial({side:T.DoubleSide,
        uniforms:{clock,head,extent:{value:stride*edge},stepLen:{value:stride*unit}},
        vertexShader:`attribute float kind;varying float part;varying vec2 coord;
          void main(){coord=uv;part=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:prismGLSL+`
        varying float part;varying vec2 coord;uniform float clock,head,extent,stepLen;
        void main(){
          float x=coord.x,m=coord.y,n=m/stepLen;
          float id=floor(clamp(x,.0,.9999)*12.);
          float range=head-m+4.8*sin(1.81*id)+3.3*cos(4.76*id);
          vec2 uv=vec2(x,m/15.);
          vec3 tone=prismDeck(uv,fwidth(coord),vec3(.18,.24,.43),clock);
          float seam=abs(fract(12.*x)-.5);
          float run=.5+.5*cos(1.75*clock-.075*m+id*1.35);
          float trace=smoothstep(.43,.5,seam);
          vec3 light=mix(vec3(.25,1.65,2.4),vec3(1.75,.65,2.2),x);
          vec3 c=tone*(.92+.19*run)+light*trace*.10;
          if(part>.5)c=part<1.5?light*1.55:part<2.5?light*.44:vec3(.027,.043,.15)+.15*tone;
          // Blöcke schießen von unten nach vorn, mit versetzten leuchtenden Spitzen.
          float flare=1.-smoothstep(.0,9.,abs(range));
          if(range<0.)discard;
          c+=flare*(light+vec3(1.8))*(.6+.4*run);
          float turn=n<36.?-1.:1.;
          if(part<.5&&((n>16.&&n<32.)||(n>36.&&n<55.))){
            float lateral=(x-.5)*25.;
            float stepZ=mod(m,13.)-6.5;
            float arrow=abs(lateral*turn+abs(stepZ)*.92+5.4);
            float stripe=(1.-smoothstep(.42,.64,arrow))*(1.-smoothstep(3.,3.35,abs(stepZ)));
            c=mix(c,vec3(2.4,2.7,3.3),stripe);
          }
          if(part<.5&&extent-m<12.){
            float line=abs(mod(extent-m+abs(x-.5)*(-6.),3.8)-1.9);
            c+=light*(1.-smoothstep(.3,.52,line))*1.6;
          }
          gl_FragColor=vec4(c,1.);
        }`});
      const mesh=new T.Mesh(geo,material);mesh.visible=false;
      mesh.name="Sternenflut · Lichtstraße";group.add(mesh);return mesh;
    }
    const bridge=makeBridge();
    const lines=sheet("Bruchkante");
    for(let n=-6;n<6;n++){
      const end=lip-dir*(n%2?.15:.04);
      lines.quad(end-dir*.44,end,n*2,n*2+1.94,.104,n%2?[1.9,.47,.03]:[.06,.04,.14]);
    }
    const guides=lines.finish();guides.visible=false;
    const dustCount=mobile?28:56,rand=rng(7617),dummy=new T.Group();
    function batch(name,geometry,count){
      const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),count);
      mesh.name=name;mesh.visible=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);return mesh;
    }
    // Eine gebrochene Verbundplatte mit Leuchtfuge und alter Spurmarkierung.
    // Alle Platten teilen sich dasselbe Netz und denselben Zeichenaufruf.
    function fragment(){
      const xyz=[],rgb=[],edge=[[-.51,-.47],[.16,-.51],[.23,-.33],[.48,-.23],[.5,.4],[-.21,.53],[-.45,.29],[-.34,.04]];
      function point(i,h,tone){
        const [x,z]=edge[i%8],f=h<0?.85:1;
        xyz.push(x*f,h,z*f);rgb.push(...tone);
      }
      function band(i,a,b,tone){
        for(const [j,h] of [[i,a],[i+1,a],[i,b],[i,b],[i+1,a],[i+1,b]])point(j,h,tone);
      }
      for(let i=0;i<8;i++){
        const f=.07+.09*(i%3);
        for(const h of [-.5,.5]){
          const tone=h<0?[.036,.025,.095]:[.16,.135,.29];
          xyz.push(0,h,0);rgb.push(...tone);
          point(i,h,tone);point(i+1,h,tone);
        }
        band(i,.26,.5,[.075,.07,.155]);
        band(i,.10,.26,i%3?[2.8,.58,.055]:[.25,1.66,2.4]);
        band(i,-.5,.10,[f*.62,f*.49,f]);
      }
      for(const [x,z] of [[-.36,-.17],[.4,-.17],[.4,-.11],[-.36,-.17],[.4,-.11],[-.36,-.11]]){
        xyz.push(x,.506,z);rgb.push(.80,.88,1.15);
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
      g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));return g;
    }
    const slabs=batch("Bruchstücke",fragment(),dustCount),chunks=[];
    slabs.material.vertexColors=true;slabs.material.side=T.DoubleSide;
    for(let j=0;j<dustCount;j++){
      const sign=j%2?1:-1,n=Math.floor(j/4)*2+1;
      chunks.push([n,sign*(j%4<2?3:9),sign*(6+rand()*12),rand()*16,rand()*4-2,3.8+rand()*2.2,2.2+rand()*3.7]);
      slabs.setColorAt(j,color([0xffc5a6,0xc0daff,0xd3c6ff,0xfbfbff][j%4]));
    }
    const fan=mobile?26:48;
    const flares=batch("Sternenfeuer",new T.BoxGeometry(),fan*3),rays=[];
    const shows=[575,1010,1483,1960,2570,3790,4530,5090,5630,6090].map((s,j)=>{
      const q=P[Math.round(s/dl)];
      return {s:(s),p:q.p.clone().addScaledVector(q.r,j%2?40:-40).addScaledVector(up,31+j%3*8)};
    });
    for(let j=0;j<fan*3;j++){
      const v=1-2*((j%fan)+.5)/fan,r=Math.sqrt(1-v*v),a=j*2.39996;
      const axis=new V(Math.cos(a)*r,v,Math.sin(a)*r);
      rays.push({axis,rotation:new T.Quaternion().setFromUnitVectors(south,axis),speed:.72+.38*rand()});
      flares.setColorAt(j,color([0xff4365,0x85eaff,0xffbc48,0xb87aff,0x39ffca][j%6===0?2:Math.floor(j/fan)*2]).multiplyScalar(3.2));
    }
    function fireworks(s,t,quiet,lean){
      flares.visible=false;if(quiet)return;
      const show=shows.find(a=>(a.s-s+L)%L<275);
      if(!show)return;
      let visible=false;
      for(let b=0;b<3;b++){
        const u=(t+b*1.14)%3.42,f=u<1.78?Math.sin(PI*u/1.78):0;
        const count=lean?Math.ceil(fan*.55):fan;
        for(let j=b*fan;j<(b+1)*fan;j++){
          const ray=rays[j];
          if(!f||j>=b*fan+count){dummy.scale.setScalar(0);dummy.updateMatrix();}
          else{
            visible=true;
            dummy.position.copy(show.p).addScaledVector(ray.axis,ray.speed*21*(1-Math.exp(-u*2.65)));
            dummy.position.y+=b*4-u*u*5;dummy.position.x+=(b-1)*21;dummy.position.z+=(b-1)*15;
            dummy.quaternion.copy(ray.rotation);dummy.scale.set(.36*f,.36*f,(3.4-1.55*u)*f);dummy.updateMatrix();
          }
          flares.setMatrixAt(j,dummy.matrix);
        }
      }
      flares.visible=visible;flares.instanceMatrix.needsUpdate=true;
    }
    // Nur die Bereiche der Straße speichern, die beim Bruch ihre Lage wechseln.
    const patches=[],cache=new Map();
    function link(batches){for(const row of batches)cache.set(row.mesh,row);}
    function bake(){
      const seen=new Set(),identity=new T.Matrix4();
      group.updateMatrixWorld(true);
      group.traverse(mesh=>{
        if(!mesh.geometry||mesh===slabs||mesh===flares||mesh===bridge||mesh===guides||!mesh.matrixWorld.equals(identity))return;
        const inst=mesh.isInstancedMesh,geo=mesh.geometry,attr=inst?mesh.instanceMatrix:geo.attributes.position;
        if(!attr||seen.has(attr))return;
        seen.add(attr);
        const stride=inst?16:3,arr=attr.array,changes=[];
        let changed=false;
        for(let p=inst?12:0;p<arr.length;p+=stride){
          const x=arr[p],y=arr[p+1],z=arr[p+2];
          if(z<-512&&z>-564&&x>-456&&x<285){
            const step=(x-baseX)*dir/dl,n=Math.round(step),row=rows[n];
            if(row&&step>.025&&step<span&&Math.abs(y-row.y)<9){
              // Fahrbahnteile im Loch absenken. Hinter der Sprungkante das
              // Originalmaterial mitsamt Leitplanken der Auslaufkurve anpassen.
              const u=Math.floor(step),a=rows[u],b=rows[u+1],f=step-u;
              const lateral=(z-ref.z)*dir;
              const X=lerp(a.center.x+a.right.x*lateral,b.center.x+b.right.x*lateral,f);
              const Z=lerp(a.center.z+a.right.z*lateral,b.center.z+b.right.z*lateral,f);
              changes.push([p,x,y,z,X,n<=edge?y-260:y,Z]);
            }
          }
          if(y< -7||y>46||!(z>492||x< -367))continue;
          for(const {q,mid,a,b,tx,tz} of segments){
            const dx=x-q.p.x,dz=z-q.p.z;
            if(Math.abs(dx)>180||Math.abs(dz)>180)continue;
            const s=mid+tx*dx+tz*dz;
            if(s<a||s>b)continue;
            const d=q.r.x*dx+q.r.z*dz;
            if(Math.abs(d)>19)continue;
            const j=Math.floor(s/dl),l=P[j],r=P[j+1],u=s/dl-j;
            if(Math.abs(y-lerp(l.p.y,r.p.y,u))>6)continue;
            const coeff=lerp(l.bowl||0,r.bowl||0,u);
            arr[p+1]+=coeff*d*d;changed=true;break;
          }
        }
        if(changed){
          attr.needsUpdate=true;
          if(!inst&&geo.index&&geo.attributes.normal)geo.computeVertexNormals();
          if(inst&&mesh.boundingSphere)mesh.computeBoundingSphere();
          if(!inst)geo.computeBoundingSphere();
        }
        if(changes.length)patches.push({attr,changes,mesh});
      });
      // Schnappschuss der Instanzen wird nach der Verformung erstellt.
    }
    let damaged=false,course=null,when=-1,ignition=-1;
    const saved=[];
    function setBroken(value,t){
      if(value===damaged)return;
      damaged=value;when=value?t:-1;guides.visible=value;bridge.visible=value;
      ignition=-1;head.value=-80;
      for(const {attr,changes,mesh} of patches){
        const row=cache.get(mesh),arr=row?row.src:attr.array;
        for(const [p,x,y,z,X,Y,Z] of changes){
          const a=value?X:x,b=value?Y:y,c=value?Z:z;
          if(row){
            const base=(p-12)/4;
            row.bounds[base]+=a-arr[p];row.bounds[base+1]+=b-arr[p+1];row.bounds[base+2]+=c-arr[p+2];
          }
          arr[p]=a;arr[p+1]=b;arr[p+2]=c;
        }
        if(row)row.slots.fill(-1);
        attr.needsUpdate=true;
      }
      if(value){
        for(let n=0;n<=span;n++){
          const j=(lip)+n,i=rows[n].i;
          saved.push([course.P,j,course.P[j]]);
          course.P[j]=routePoint(n,course.P[j],1);
        }
      }else{
        for(const [road,j,q] of saved)road[j]=q;
        saved.length=0;
      }
    }
    function reset(){
      setBroken(false,0);slabs.visible=flares.visible=false;seenPads=new WeakMap();
    }
    let seenPads=new WeakMap();
    function pad(car,prev){
      if(car.sc||car.s<=prev||car.s-prev>12)return false;
      const lap=Math.floor(car.s/L),s=car.s-lap*L;
      if(lap<0||seenPads.get(car)>=car.s)return false;
      for(const pad of pads){
        if(Math.abs(s-pad.s)>9||Math.abs(car.d-pad.d)>pad.w+.32)continue;
        seenPads.set(car,lap*L+pad.s+10);return true;
      }
      return false;
    }
    function update(K,me,t,active,quiet,stage){
      course=K;const s=me.s%L;
      slabs.visible=false;flares.visible=false;
      if(!active)return;
      fireworks(s,t,quiet,stage>=3);
      // Der Aufbruch liegt unabhängig vom Tempo im Sichtfeld der Fahrer.
      if(!damaged&&me.s>=L+lipS-94)
        setBroken(true,me.s>=2*L||s>lipS?t-4:t);
      if(!damaged)return;
      clock.value=quiet?0:t;
      // Erst beim Sturz schließt sich die Lücke. Die nächsten Fahrbahnbänder
      // eilen dem Wagen voraus, auch mit vollem Nitro oder nach einem Rücksetzer.
      const distance=me.s-L-lipS;
      if(ignition<0&&distance>=-6)ignition=t;
      if(ignition>=0)head.value=Math.max(head.value,quiet?400:Math.max((t-ignition)*157-5,distance*2.15+4));
      const age=t-when;if(age<0||age>3)return;
      slabs.visible=!quiet;if(quiet)return;
      for(let j=0;j<dustCount;j++){
        const [n,d,v,h,r,w,l]=chunks[j],u=Math.max(0,age-n*.017),row=rows[n];
        dummy.position.set(row.x+u*r,row.y+u*(h-11*u)-.8,row.z+d+v*u);
        dummy.rotation.set(u*r,u*r*.63,u*(r+1));dummy.scale.set(w,.96,l);
        dummy.updateMatrix();slabs.setMatrixAt(j,dummy.matrix);
      }
      slabs.instanceMatrix.needsUpdate=true;
    }
    return {bake,link,pad,reset,update,lip:lipS,jump,span:span*dl,meters:stride*span,get broken(){return damaged;}};
  }

  function scenery(c){
    const {k,group,ticks,sky}=c, U=sky.U, N=k.N, P=k.P, at=k.at, rand=rng(5089);
    group.traverse(o=>{if(o.material?.userData?.sfMap)o.material.userData.sfMap.value=sky.mesh.material.map;});
    c.addRoof(at(TUN[0]),at(TUN[1]));
    const orbit=orbital(c);
    buildWorld(c);
    const pulse=tideGate(c),roll=corkscrew(k),event=conjunction(k,group);
    const look={dusk:0,mist:.17,vol:1.04,bloom:.155,deep:color(0x302567),high:color(0xfffaff),shadow:new V(.98,1.02,1.15),rain:0,soak:.22};
    let scene,sun,hemi,last=null,goal=0,from=0,blend=0;
    const air=color(WORLD.fog[0]),reef=color(0x09547b),corona=color(0xb05963),ice=color(0x52ebff),
      white=color(WORLD.sunC),hot=color(0xff9a62),ambient=color(WORLD.hemi[0]);
    ticks.push((t,cam)=>{
      const dt=last===null?0:clamp(t-last,0,.1);last=t;
      U.sfT.value=t;blend=Math.min(1,blend+dt*.19);U.sfMood.value=lerp(from,goal,ss(0,1,blend));
      if(!cam||!scene)return;
      const p=cam.position,dive=ss(-4,-14,p.y),rise=ss(20,60,p.y)*ss(-230,-445,p.z);
      const moon=1-Math.abs(1-U.sfMood.value),day=Math.max(0,U.sfMood.value-1);
      scene.fog.color.copy(air).lerp(reef,.36*moon).lerp(corona,.42*day).lerp(corona,rise*.55).lerp(reef,dive);
      scene.fog.far=748-dive*382;sun.color.copy(white).lerp(ice,moon*.53).lerp(hot,day*.46).lerp(hot,rise*.54).lerp(ice,dive);
      sun.intensity=2.24-dive*1.72;hemi.color.copy(ambient).lerp(ice,dive*.72);
      hemi.intensity=1.58-dive*.32;look.mist=.15+dive*.12;
    });
    event.prepare();
    return {pulse,roll,event,orbit,free:event.free,bind(s,a,b){scene=s;sun=a;hemi=b;scene.userData.look=look;},
      phase(n,cut){if(cut&&n===0){event.reset();orbit.reset();}goal=n%3;from=U.sfMood.value;blend=cut?1:0;if(cut)U.sfMood.value=goal;},
      get value(){return U.sfMood.value;},names:["Sternenwind","Blaue Flut","Sonnenfeuer"]};
  }
  return {starSound,fleet,trafficHull,follow,TRACK,WORLD,CORNERS,path,guide,tune,sky,warm,zones,fixtures,surfaces,rail,railGlow:.84,walk,verge,asphalt,
    settle:C.settle,seams:C.seams,aprons:C.aprons,lane:C.lane,prop,parasols,
    tunnels:k=>[[k.at(TUN[0]),k.at(TUN[1])]],ground:()=>()=>-140,scenery};
})();
