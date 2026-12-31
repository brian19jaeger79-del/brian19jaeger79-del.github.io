/* Neon Drift 11 · STERNENFLUT
 * Sternentor → Prismengarten → Uhrwerk → Sonnensturz → Tiefenriff → Flutstadt.
 * Die Zahl v bezeichnet eine Ecke der Streckenzeichnung. Streckenmeter und
 * Abzweige bleiben von der Grafikstufe und der Fahrtrichtung unabhängig. */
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
  const SLIM=[[3.24,3.8,5.75,7.65,"PRISMENGARTEN"],[11.7,12.52,6.2,8.15,"TIEFENRIFF"]];
  const TUN=[11.5,13.47];
  const TRACK={
    n:"Sternenflut",info:"Ringplanet, Sternenuhr, Sonnensturz & Tiefenriff",laps:3,bank:.115,weather:"none",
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
    SLIM.forEach(function (z) { var w = ramp(z[0], z[1], 26); for (var i = 0; i < N; i++) { var a = w(i), q = P[i]; if (!a) continue; q.hw = lerp(q.hw, z[2], a); q.wall = lerp(q.wall, z[3], a); q.slim = Math.max(q.slim, a); } });
    var tun=zone(TUN),traffic=[[.27,1.65],[8.93,9.33],[14.81,16.75]].map(zone);
    for(i=0;i<N;i++){
      q=P[i];q.tun=tun(i);q.via=1;q.pit=false;q.town=false;q.skirt=-1.38;
      if(!traffic.some(f=>f(i)))q.slim=Math.max(.03,q.slim);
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
  function asphalt(m){
    const orig=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.normalScale.setScalar(.23);m.roughness=.54;m.metalness=.15;
    m.onBeforeCompile=function(s,r){
      orig.call(m,s,r);
      s.uniforms.sfMap=m.userData.sfMap;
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
        }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>"sternendeck|"+key;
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
    const {k,cuts,ticks,back}=c, {P,N,at}=k,rand=rng(73172);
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
        face(loc(i,-q.wall,-1.34),loc(i,q.wall,-1.34),loc(j,b.wall,-1.34),loc(j,-b.wall,-1.34),night,.47);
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
      // Lichtpfeile an der Außenkante, auch bei umgekehrter Fahrtrichtung.
      for(let i=0;i<N;i+=4){
        const q=P[i],curve=P[(i+(back?-6:6)+N)%N].k;
        if(Math.abs(curve)<.0076)continue;
        const s=curve<0?1:-1;
        if(c.inCutOpen(i,s))continue;
        const p=loc(i,s*(q.wall+.75),1.96),dir=axis(q).multiplyScalar(back?-1:1);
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
      const places=[[75,66,526,103,71,29,.28],[-561,53,40,112,81,20,.14],[-199,108,-535,138,84,38,1.8],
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
  function scenery(c){
    const {k,group,ticks,sky}=c, U=sky.U, N=k.N, P=k.P, at=k.at, rand=rng(5089);
    group.traverse(o=>{if(o.material?.userData?.sfMap)o.material.userData.sfMap.value=sky.mesh.material.map;});
    c.addRoof(at(TUN[0]),at(TUN[1]));
    buildWorld(c);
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
    return {bind(s,a,b){scene=s;sun=a;hemi=b;scene.userData.look=look;},
      phase(n,cut){goal=n%3;from=U.sfMood.value;blend=cut?1:0;if(cut)U.sfMood.value=goal;},
      get value(){return U.sfMood.value;},names:["Sternenwind","Blaue Flut","Sonnenfeuer"]};
  }
  return {TRACK,WORLD,CORNERS,path,guide,tune,sky,warm,zones,fixtures,surfaces,rail,railGlow:.84,walk,verge,asphalt,
    settle:C.settle,seams:C.seams,aprons:C.aprons,lane:C.lane,prop,parasols,
    tunnels:k=>[[k.at(TUN[0]),k.at(TUN[1])]],ground:()=>()=>-140,scenery};
})();
