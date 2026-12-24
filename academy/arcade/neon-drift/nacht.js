/* Neon Drift – Bildaufbau: gerendert wird in einem groben Pixelraster, danach kommen Leuchten, Tempo-Unschärfe, Boost-Effekt und Farbstimmung dazu.
   ND_POST(renderer) → { size(), render(szene, kamera, werte), wet(material, nässe), level(n), px }
   Spiegelungen: Die Straße verfolgt Strahlen im vorherigen Bild (Farbe + Tiefe). Dadurch spiegelt sich alles, was man sieht: Schilder, Laternen, Autos, Flammen. */
window.ND_POST = function (R) {
  "use strict";
  var T = window.THREE, LEVELS = [216, 300, 432], lv = 1, ss = 2, W = 1, H = 1, A, B, bl = [], frame = 0;
  var U = { tPrev: { value: null }, tPrevD: { value: null }, uPV: { value: new T.Matrix4() }, uNF: { value: new T.Vector2(.4, 1700) }, uRays: { value: 2 }, uOn: { value: 0 } };
  var quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  var VS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
  function mat(fs, u) { return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: "varying vec2 v;" + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }); }
  var bright = mat("uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=min(texture2D(t,v+o*p).rgb,vec3(9.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.);}", { t: { value: null }, p: { value: new T.Vector2() } });
  var down = mat("uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+p*vec2(1.,1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v-p).rgb;gl_FragColor=vec4(c/8.,1.);}", { t: { value: null }, p: { value: new T.Vector2() } });
  var up = mat("uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(t,v+vec2(cos(a),sin(a))*p*1.5).rgb;}gl_FragColor=vec4(c/8.*k+texture2D(b,v).rgb,1.);}", { t: { value: null }, b: { value: null }, p: { value: new T.Vector2() }, k: { value: .9 } });
  var fin = mat([
    "uniform sampler2D t,b;uniform vec2 px,g,c0;uniform float boost,speed,pulse,time,fade,dark;",
    "float h1(float n){return fract(sin(n*91.7)*4375.5);}",
    "float bay(vec2 p){ivec2 q=ivec2(mod(p,4.));int i=q.x+q.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.-.5;}",
    "void main(){vec2 d=v-c0;d.x*=g.x/g.y;float r=length(d);vec2 u=v;",
    /* Druckwelle beim Zünden */
    "float w=1.-pulse,ring=w>0.&&pulse>0.?exp(-pow((r-w*1.5)*9.,2.))*pulse:0.;u-=normalize(v-c0+1e-5)*ring*.05;",
    /* Unschärfe zum Bildrand hin, im Boost kräftig und mit Farbsaum */
    "float amt=(speed*.018+boost*.085)*smoothstep(.2,1.,r);vec2 dir=(u-c0)*amt;vec3 c=vec3(0.),ws=vec3(0.);float j=(bay(gl_FragCoord.xy)+.5)/10.;",
    "for(int i=0;i<10;i++){float f=float(i)/10.+j;vec2 o=(vec2(i%2,(i/2)%2)-.5)*px;vec3 q=min(texture2D(t,u-dir*f+o).rgb,vec3(12.));vec3 m=vec3(1.+boost*(1.-f*2.)*.9,1.,1.+boost*(f*2.-1.)*.9);c+=q*m;ws+=m;}c/=ws;",
    "c+=texture2D(b,u).rgb*.3;",
    /* Tempostreifen */
    "float a=atan(d.y,d.x)*38.,id=floor(a),fr=abs(fract(a)-.5),z=h1(id),tr=fract(z*7.+time*(1.6+z*1.8)-r*.55);",
    "float ln=smoothstep(.5,.1,fr/(.25+z*.5))*step(.62,h1(id+floor(z*7.+time*(1.6+z*1.8)-r*.55)*13.))*smoothstep(0.,.25,tr)*smoothstep(1.,.5,tr)*smoothstep(.42,1.05,r);",
    "c+=mix(vec3(.55,.75,1.),vec3(.25,.8,1.6),z)*ln*(boost*.55+max(0.,speed-.85)*.5);",
    "c+=vec3(.25,.6,1.4)*ring*.25;c*=mix(vec3(1.),vec3(.62,.86,1.25),clamp(boost,0.,1.)*smoothstep(.25,1.,r));",
    /* Filmkurve und Farbstimmung: Schatten blaugrün, Lichter warm */
    "c*=1.12*(1.-smoothstep(.6,1.55,r)*.62);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.59,.11));c=mix(c*vec3(.86,1.02,1.1)+vec3(0.,.004,.008),c*vec3(1.06,1.,.92),smoothstep(.08,.6,l));c=mix(vec3(l),c,1.14);",
    "c*=1.-dark;c=pow(clamp(c,0.,1.),vec3(1./2.2));",
    "float n=26.;c=floor(c*n+.5+bay(gl_FragCoord.xy)*.85)/n;gl_FragColor=vec4(c*(1.-fade),1.);}"].join("\n"),
    { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, g: { value: new T.Vector2() }, c0: { value: new T.Vector2(.5, .47) }, boost: { value: 0 }, speed: { value: 0 }, pulse: { value: 0 }, time: { value: 0 }, fade: { value: 0 }, dark: { value: 0 } });
  function rt(w, h, depth) { var q = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: !!depth }); if (depth) { q.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); q.depthTexture.minFilter = q.depthTexture.magFilter = T.NearestFilter; } return q; }
  var P = { px: 1, get lv() { return lv; }, get ss() { return ss; } };
  P.size = function () { var dpr = devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr, px = Math.max(1, Math.round(Math.min(w, h) / LEVELS[lv])); W = Math.ceil(w / px); H = Math.ceil(h / px); P.px = px; P.w = W; P.h = H; R.setPixelRatio(1); R.setSize(W, H, false); var s = R.domElement.style; s.width = W * px / dpr + "px"; s.height = H * px / dpr + "px"; s.right = s.bottom = "auto"; s.imageRendering = "pixelated";
    [A, B].concat(bl).forEach(function (q) { if (q) { if (q.depthTexture) q.depthTexture.dispose(); q.dispose(); } }); A = rt(W * ss, H * ss, true); B = rt(W * ss, H * ss, true); bl = []; var a = W, b = H; for (var i = 0; i < 5; i++) { bl.push(rt(Math.max(2, a), Math.max(2, b)), rt(Math.max(2, a), Math.max(2, b))); a = Math.ceil(a / 2); b = Math.ceil(b / 2); } U.uOn.value = 0; };
  P.level = function (n) { lv = (n + 3) % 3; P.size(); return lv; };
  /* Zu langsam? Erst weniger Strahlen, dann Glättung aus, dann gröbere Pixel */
  P.slower = function () { if (U.uRays.value > 1) U.uRays.value = 1; else if (ss > 1) { ss = 1; P.size(); } else if (lv > 0) P.level(lv - 1); else return false; return true; };
  function pass(m, to) { quad.material = m; R.setRenderTarget(to || null); R.render(qs, qc); }
  P.render = function (S, cam, o) { frame++; U.uNF.value.set(cam.near, cam.far); var info = R.info; info.autoReset = false; info.reset();
    U.tPrev.value = B.texture; U.tPrevD.value = B.depthTexture; R.setRenderTarget(A); R.clear(); R.render(S, cam); U.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uOn.value = 1; P.calls = info.render.calls; P.tri = info.render.triangles;
    var u = bright.uniforms, i; u.t.value = A.texture; u.p.value.set(.5 / W, .5 / H); pass(bright, bl[0]);
    for (i = 1; i < 5; i++) { u = down.uniforms; u.t.value = bl[i * 2 - 2].texture; u.p.value.set(1 / bl[i * 2 - 2].width, 1 / bl[i * 2 - 2].height); pass(down, bl[i * 2]); }
    var last = bl[8]; for (i = 3; i >= 0; i--) { u = up.uniforms; u.t.value = last.texture; u.b.value = bl[i * 2].texture; u.p.value.set(1 / last.width, 1 / last.height); pass(up, bl[i * 2 + 1]); last = bl[i * 2 + 1]; }
    u = fin.uniforms; u.t.value = A.texture; u.b.value = last.texture; u.px.value.set(.5 / W, .5 / H); u.g.value.set(W, H); u.boost.value = o.boost || 0; u.speed.value = o.speed || 0; u.pulse.value = o.pulse || 0; u.time.value = o.time || 0; u.fade.value = o.fade || 0; u.dark.value = o.dark || 0; if (o.c) u.c0.value.set(o.c[0], o.c[1]); pass(fin, null); var q = A; A = B; B = q; };
  /* nasser Belag */
  P.wet = function (m, wet) { m.onBeforeCompile = function (s) { Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; }); s.uniforms.uWet = { value: wet };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", ["#include <common>", "varying vec3 vWP;uniform sampler2D tPrev,tPrevD;uniform mat4 uPV;uniform vec2 uNF;uniform float uWet,uOn;uniform int uRays;",
        "float nh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+1.),f.x),f.y);}",
        "float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}",
        "vec3 trace(vec3 o,vec3 d,float j){float t=.25+j*.25;vec2 uv=vec2(-1.);float e=1.;for(int i=0;i<20;i++){vec4 c=uPV*vec4(o+d*t,1.);if(c.w<.1)break;vec2 q=c.xy/c.w*.5+.5;if(q.x<.001||q.x>.999||q.y>.999||q.y<.001){e=0.;break;}uv=q;float s=ld(texture2D(tPrevD,q).r),df=c.w-s;if(df>0.02&&df<t*.45+.7){e=1.;vec2 b=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(0.),vec2(.08),1.-q);return min(texture2D(tPrev,q).rgb,vec3(5.))*min(1.,b.x+.35)*b.y;}t=t*1.3+.22+j*.06;}",
        "if(uv.x<0.)return vec3(.012,.016,.024);return min(texture2D(tPrev,uv).rgb,vec3(2.))*(e>.5?.8:.35);}"].join("\n"))
      .replace("#include <opaque_fragment>", ["{vec3 vd=vWP-cameraPosition;float ds=length(vd);vd/=ds;float pud=smoothstep(.42,.7,nn(vWP.xz*.13)*.7+nn(vWP.xz*.45)*.3)*uWet;",
        "float ro=mix(.085,.012,pud);vec2 q=vWP.xz*mix(5.,1.6,pud);float a1=nn(q)-.5,a2=nn(q+37.)-.5;vec3 rf=vec3(0.);",
        "float jt=nh(gl_FragCoord.xy);if(uOn>.5&&ds<170.){int nr=uRays;for(int i=0;i<nr;i++){float k=(float(i)+jt)/float(nr)-.5;vec3 n=normalize(vec3(a1*ro+vd.x*k*ro*2.2,1.,a2*ro+vd.z*k*ro*2.2));vec3 r=reflect(vd,n);r.y=abs(r.y)+.004;rf+=trace(vWP+vec3(0.,.03,0.),r,jt);}rf/=float(nr);}",
        "float fr=mix(.2,.95,pow(1.-clamp(-vd.y,0.,1.),4.));outgoingLight*=mix(1.,.55,pud);outgoingLight+=rf*fr*mix(.55,1.05,pud)*uWet;}", "#include <opaque_fragment>"].join("\n")); }; m.customProgramCacheKey = function () { return "wet" + wet; }; return m; };
  P.size(); return P;
};
