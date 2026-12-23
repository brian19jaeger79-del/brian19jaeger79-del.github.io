/* Startbild der Fortbildungsseite (Dezember 2026).
   Vor dem Klick: Weltraum, halbfertiger Planet, sieben Symbole und der plastische Titel, live gezeichnet (WebGL).
   Nach dem Klick: Planet fährt in Position, dann übernimmt nahtlos der fertig gerechnete Film
   bilder/szene-q.mp4 (Querformat 2112x1008, 60 B/s) bzw. szene-h.mp4 (Hochformat 900x1800). Den Film spielt der Browser
   wie jedes normale Video ab, deshalb ruckelt nichts. Zeitachse: j = Bild bei 24 B/s, 0..292.
   Überspringen: Knopf (erscheint 5,5 Sekunden nach dem Klick), Taste Esc, Link mit #start oder ?direkt. */
(function () {
  "use strict";
  var skip = /[?&]direkt\b/.test(location.search) || location.hash.length > 1;
  try { if (/\/lernwelten-fortbildung[^/]*\/./.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  try { if (history.state && history.state.lwiDone) skip = true; } catch (e) {}
  try { if (/^\/demo(\/|$)/.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  if (skip) return;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BASE = ""; try { BASE = document.currentScript.src.replace(/[^/]+(\?.*)?$/, ""); } catch (e) {}
  var B = BASE + "bilder/";

  var css =
    "#lwi{position:fixed;inset:0;z-index:99999;overflow:hidden;color:#f4fbff;background:#0a0f33;font-family:Inter,system-ui,'Segoe UI',Arial,sans-serif;transition:opacity .95s ease;-webkit-user-select:none;user-select:none}" +
    "#lwi.gone{opacity:0;pointer-events:none}" +
    "#lwi canvas,#lwi .bg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}" +
    "#lwi .bg{object-fit:cover;will-change:transform}" +
    "#lwi .c-gl{z-index:10}" +
    "#lwi video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:25;opacity:0;pointer-events:none;transition:opacity .24s linear}#lwi.film video{opacity:1}#lwi.nurfilm .bg,#lwi.nurfilm .c-gl{visibility:hidden}" +
    "#lwi .top{display:block;min-height:0;position:absolute;top:clamp(18px,5.2vh,54px);left:0;right:0;text-align:center;z-index:30;padding:0 16px;pointer-events:none;text-shadow:0 2px 14px #050a24cc;transition:opacity .7s ease,transform .9s cubic-bezier(.4,0,.6,1)}" +
    "#lwi .kick{display:inline-flex;align-items:center;gap:1em;font:700 clamp(12px,2vh,17px)/1.4 Orbitron,Inter,sans-serif;letter-spacing:.42em;margin-right:-.42em}" +
    "#lwi .kick::before{content:'';width:2.1em;height:3px;background:#ffba72;box-shadow:0 0 10px #fb8c42b0;transform:skewX(-40deg)}" +
    "#lwi h1{position:relative;margin:max(-3.2vh,-26px) auto max(-3.4vh,-28px);padding:0;width:min(98vw,104vh,1120px);aspect-ratio:10/3;background:none;font:0/0 a;color:transparent}" +
    "#lwi h1 img{position:absolute;inset:0;width:100%;height:100%;display:none}#lwi.flach h1 img{display:block}" +
    "#lwi .date{display:inline-block;padding:1px;clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px);background:linear-gradient(99deg,#ffb26a,#bb96e7 46%,#74ecff)}" +
    "#lwi .date b{display:block;padding:.5em 1.25em;clip-path:inherit;background:linear-gradient(105deg,#2b1a3ff2,#0a2a4cf5);font-weight:600;font-size:clamp(14px,2.1vh,18px);text-shadow:none}" +
    "#lwi .pl{position:absolute;z-index:20;border:0;padding:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#lwi .pl:focus{outline:none}#lwi .pl:focus-visible{outline:3px solid #ffba72;outline-offset:8px}" +
    "#lwi .ring{position:absolute;left:0;top:0;border-radius:50%;border:1.5px solid #8fe3ff;opacity:.34;pointer-events:none;transition:opacity .6s}" +
    "#lwi .ring.b{z-index:2;clip-path:inset(0 -4px 50% -4px)}#lwi .ring.f{z-index:21;clip-path:inset(50% -4px 0 -4px)}" +
    "#lwi .sat{position:absolute;left:0;top:0;border:0;background:none;color:inherit;padding:0;width:var(--s);cursor:pointer;font:600 clamp(13px,1.9vh,16px)/1.15 Inter,system-ui,sans-serif;text-align:center;will-change:transform;-webkit-tap-highlight-color:transparent;transition:opacity .55s ease}" +
    "#lwi .sat img{display:block;width:131.25%;height:auto;aspect-ratio:1;margin:-15.625%;max-width:none;transition:transform .25s cubic-bezier(.3,1.5,.5,1)}" +
    "#lwi .sat span{display:block;margin:6px -40px 0;text-shadow:0 1px 3px #050a24,0 0 12px #050a24;white-space:nowrap}" +
    "#lwi .sat:hover img,#lwi .sat:focus-visible img{transform:scale(1.13)}#lwi .sat:focus{outline:none}#lwi .sat:focus-visible span{outline:2px solid #ffba72;outline-offset:3px;margin-inline:0}" +
    "#lwi .hint{position:absolute;left:0;right:0;bottom:clamp(14px,3.4vh,34px);z-index:30;text-align:center;pointer-events:none;transition:opacity .5s}" +
    "#lwi .hint button{pointer-events:auto;cursor:pointer;min-height:46px;border:0;padding:0 1.5em;font:600 clamp(15px,2.1vh,18px)/1.2 Inter,system-ui,sans-serif;color:#1c1230;background:linear-gradient(180deg,#ffd9ab,#ffba72);clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 10px,100% calc(100% - 10px),calc(100% - 10px) 100%,10px 100%,0 calc(100% - 10px),0 10px);transition:filter .2s}" +
    "#lwi .hint button:hover,#lwi .hint button:focus-visible{filter:brightness(1.1)}#lwi .hint button:focus-visible{outline:3px solid #fff;outline-offset:-5px}" +
    "#lwi .ctl{position:absolute;right:clamp(12px,1.6vw,24px);bottom:clamp(14px,3.4vh,34px);z-index:40;display:flex;gap:8px}" +
    "#lwi .ctl button{min-height:44px;padding:0 15px;font:600 15px Inter,system-ui,sans-serif;color:#edfbff;background:#071a30cc;border:1px solid #8cc9ee66;border-radius:12px;cursor:pointer}" +
    "#lwi .ctl button:hover{border-color:#ffba72;color:#ffd9ab}#lwi .ctl button:focus-visible{outline:3px solid #ffba72;outline-offset:2px}" +
    /* Überspringen gibt es erst, wenn der Film eine Weile läuft, damit niemand aus Versehen draufklickt */
    "#lwi .ctl .skip{opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .8s ease,transform .8s ease,visibility 0s .8s,border-color .2s,color .2s}#lwi.spaet .ctl .skip{opacity:1;visibility:visible;transform:none;transition-delay:0s}" +
    "#lwi .flash{position:absolute;inset:0;z-index:35;background:#d6eeff;opacity:0;pointer-events:none}" +
    "#lwi.go .top{opacity:0;transform:translateY(-26px)}#lwi.go .hint{opacity:0}#lwi.go .hint button,#lwi.go .pl,#lwi.go .sat{pointer-events:none}#lwi.go .ring,#lwi.go .sat{opacity:0!important}" +
    "@media (max-width:760px),(max-aspect-ratio:82/100){#lwi .hint{bottom:78px}#lwi .ctl{left:0;right:0;bottom:18px;justify-content:center}#lwi .sat span{font-size:13px}#lwi h1{width:101vw;margin:-2.5vw 0 -3vw -16.5px}#lwi .date b{font-size:14px}}" +
    "@media (prefers-reduced-motion:reduce){#lwi *{transition:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var hoch = innerWidth / innerHeight < 1.25;                      /* Hochformat-Fassung */
  var FILM = hoch ? { W: 900, H: 1800, k: 900 / 880, x: 450, y: 792 } : { W: 2112, H: 1008, k: 1.4, x: 1056, y: 487 };
  var SATS = [["escape", "Escape Rooms"], ["uebung", "Übungsseiten"], ["pruefung", "Prüfungstrainer"], ["ki", "KI-Rückmeldung"], ["quiz", "Live-Quiz"], ["fach", "Fachbegriffe"], ["ideen", "Ideen-Board"]];
  var root = document.createElement("div"); root.id = "lwi"; root.tabIndex = -1; root.style.outline = "none"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Willkommen zur Fortbildung Lernwelten selbst gestalten");
  root.innerHTML =
    '<img class="bg" alt="" src="' + B + "start-weltraum-" + (hoch ? "h" : "q") + '.webp"><div class="ring b"></div><canvas class="c-gl"></canvas><div class="ring f"></div>' +
    '<button class="pl" type="button" aria-label="Planet anklicken: zur Fortbildung reisen"></button>' +
    SATS.map(function (s) { return '<button type="button" class="sat" tabindex="-1" aria-label="' + s[1] + ': zur Fortbildung"><img alt="" draggable="false" src="' + B + "start-" + s[0] + '.webp"><span>' + s[1] + "</span></button>"; }).join("") +
    '<video muted playsinline preload="auto" tabindex="-1" aria-hidden="true"></video>' +
    '<div class="top"><div class="kick">FORTBILDUNG</div><h1>Lernwelten selbst gestalten<img src="' + B + 'titel.webp" alt=""></h1><div class="date"><b>Montag, 18. Januar 2027 · 7./8. Stunde</b></div></div>' +
    '<div class="hint"><button type="button">Planet anklicken – los geht\'s!</button></div>' +
    '<div class="flash"></div><div class="ctl"><button type="button" class="snd" aria-pressed="true"></button><button type="button" class="skip">Überspringen</button></div>';
  document.body.appendChild(root);
  var prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
  var q = function (s) { return root.querySelector(s); };
  var bg = q(".bg"), cGl = q(".c-gl"), h1 = q("h1"), planet = q(".pl"), flash = q(".flash"), rings = root.querySelectorAll(".ring"), sats = [].slice.call(root.querySelectorAll(".sat")), video = q("video");
  video.muted = true;

  /* ---------- Maße ---------- */
  var vw, vh, dpr, tall, home, scene, orbit, tit, low = false;
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(low ? 1 : 1.5, window.devicePixelRatio || 1, Math.sqrt(3.2e6 / (vw * vh)));
    cGl.width = Math.round(vw * dpr); cGl.height = Math.round(vh * dpr); tall = vw / vh < .82;
    /* home: Planet vor dem Klick; scene: genau dort, wo er im ersten Bild des Films steht */
    var f = Math.max(vw / FILM.W, vh / FILM.H); scene = { x: vw / 2 + (FILM.x - FILM.W / 2) * f, y: vh / 2 + (FILM.y - FILM.H / 2) * f, r: 210 * FILM.k * f };
    home = tall ? { x: vw / 2, y: vh * .575, r: Math.min(vw * .235, vh * .15) } : { x: vw / 2, y: vh * .618, r: Math.min(vh * .17, vw * .15) };
    var s = tall ? Math.min(112, vw * .175) : Math.max(62, Math.min(126, vh * .138, vw * .09));
    orbit = { s: s, rx: tall ? Math.min(vw / 2 - s / 2 - 14, home.r * 2.6) : Math.min(vw / 2 - s - 20, home.r * 3.4), ry: tall ? home.r * 1.62 : home.r * .92, tilt: tall ? 0 : -.07 };
    root.style.setProperty("--s", s + "px");
    planet.style.cssText = "left:" + (home.x - home.r) + "px;top:" + (home.y - home.r) + "px;width:" + 2 * home.r + "px;height:" + 2 * home.r + "px";
    [].forEach.call(rings, function (r) { r.style.width = 2 * orbit.rx + "px"; r.style.height = 2 * orbit.ry + "px"; r.style.transform = "translate(" + (home.x - orbit.rx) + "px," + (home.y - orbit.ry) + "px) rotate(" + orbit.tilt + "rad)"; });
    if (!clicked) { var b = h1.getBoundingClientRect(); tit = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }
  }
  var clicked = 0; size(); addEventListener("resize", size); if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);

  /* ---------- WebGL: Sterne, Planet und Titel ---------- */
  var FSP = `#version 300 es
precision highp float;uniform vec2 C;uniform float T,B,S,Q;uniform sampler2D M;out vec4 o;const float P=3.14159265;
float ln(float a,float n){float q=a*n/P;float w=fwidth(q);if(w>.4)return 0.;return clamp(1.5-abs(q-round(q))/w,0.,1.);}
float wob(vec3 p){return .07*sin(p.y*9.+Q*.5)+.04*sin(p.y*23.-Q*.8)+.03*sin(p.z*17.+Q*.6);}
void main(){vec2 v=(gl_FragCoord.xy-C)/S;float r=length(v);
 vec3 ice=vec3(.5,.88,1.);float d=max(0.,r-1.);float ed=smoothstep(1.95,1.45,r);vec3 col=(vec3(.2,.55,1.)*exp(-d*7.)*.55+vec3(.3,.7,1.)*exp(-d*38.)*.45)*ed;float A=max(col.b,0.);
 float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(v,z);float t=.22;vec3 p=vec3(n.x*cos(t)+n.y*sin(t),-n.x*sin(t)+n.y*cos(t),n.z);
 float lat=asin(clamp(p.y,-1.,1.)),lon=atan(p.x,p.z)-T*.075;vec2 u=vec2(lon/(2.*P)+.33,.5-lat/P);
 vec2 dx=dFdx(u),dy=dFdy(u);dx.x-=round(dx.x);dy.x-=round(dy.x);vec3 tx=textureGrad(M,u,dx,dy).rgb;
 vec3 L=normalize(vec3(-.55,.5,.72));float l=max(0.,dot(n,L));float day=smoothstep(-.02,.75,l);
 vec3 ti=pow(tx,vec3(1.12))*(.24+1.08*day);float sea=clamp((tx.b-tx.r)*2.2,0.,1.);
 ti+=vec3(1.,.93,.8)*pow(max(0.,dot(reflect(-L,n),vec3(0,0,1))),42.)*sea*.38;
 float land=smoothstep(.0,.09,tx.g-tx.b);float coast=clamp(length(vec2(dFdx(land),dFdy(land)))*1.6,0.,1.);
 float g=max(ln(lon,12.),ln(lat,12.));vec3 h=vec3(.03,.10,.24)+tx*.10+ice*(g*.55+coast*.5+land*.10);
 float e=mix(.02,1.35,B)+wob(p);float m=smoothstep(-.03,.03,p.x-e);float s=exp(-pow((p.x-e)*24.,2.))*(1.-smoothstep(.96,1.,B));
 vec3 b=mix(ti,h,m)+ice*s*(.55+.6*step(.001,B)*(1.-B));
 b+=vec3(.35,.72,1.)*pow(1.-z,2.8)*(.35+.75*max(day,m));
 float k=clamp((1.-r)*S+.5,0.,1.);o=vec4(mix(col,b,k),mix(min(A,1.),1.,k));}`;
  var VSS = `#version 300 es
in vec4 a;uniform vec3 V;uniform vec2 D;uniform float T,X,A;out float o;
void main(){float d=.3+fract(a.w*7.3);vec2 p=((a.xy-.5)*V.xy-D*d)*X/V.xy*2.;gl_Position=vec4(p.x,-p.y,0.,1.);gl_PointSize=(1.6+a.z*2.6)*V.z;o=A*(.25+.7*abs(sin(T*(.35+a.z*.7)+a.w*6.3)));}`;
  var FSS = "#version 300 es\nprecision mediump float;in float o;out vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;c=vec4(.92,.96,1.,1.)*o*smoothstep(1.,.45,r);}";
  /* Titel: titel-relief.webp enthält oben Oberflächenrichtung + Umriss, unten Vorderseite/Tiefe/Lichthof. Das Licht wandert über die Kanten. */
  var VST = `#version 300 es
uniform vec2 R,K;uniform vec4 P;uniform float Z;out vec2 u;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);u=c;vec2 p=(c-.5)*P.zw*Z;float z=p.x*sin(K.x)+p.y*sin(K.y),w=1.+z/(P.z*1.1);
 vec2 s=(P.xy+vec2(p.x*cos(K.x),p.y*cos(K.y))/w)/R*2.-1.;gl_Position=vec4(s.x*w,-s.y*w,0.,w);}`;
  var FST = `#version 300 es
precision highp float;uniform sampler2D M;uniform vec2 L2;uniform float T,A;in vec2 u;out vec4 o;
void main(){vec3 a=texture(M,vec2(u.x,u.y*.498+.001)).rgb,b=texture(M,vec2(u.x,u.y*.498+.501)).rgb;
 vec2 n=a.rg*2.-1.;n*=step(.02,a.b);float nz=sqrt(max(.02,1.-min(dot(n,n),.98)));vec3 N=normalize(vec3(n,nz));
 float g=step(.56,u.y),y=g>.5?(u.y*480.-312.)/58.:(u.y*480.-95.)/121.;y=clamp(y,0.,1.);
 vec3 L=normalize(vec3(L2.x,.55+L2.y,.8));float d=max(dot(N,L),0.),s=pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),26.);
 vec3 f=2.*N.z*N-vec3(0,0,1);vec3 e=mix(vec3(.10,.11,.42),vec3(.62,.90,1.),smoothstep(-.7,.8,f.y))+vec3(.95,.38,.80)*smoothstep(.15,.95,-f.x)*.55+vec3(.25,.55,1.)*smoothstep(.15,.95,f.x)*.5;
 vec3 c1=mix(mix(vec3(1.),vec3(.66,.83,1.),smoothstep(.15,.95,y)),mix(vec3(1.,.95,.80),vec3(1.,.67,.34),y),g);
 float x=u.x+u.y*.22-(fract(T*.12)*2.6-.7);float w=exp(-x*x*210.);
 vec3 face=c1*(.50+.58*d)+e*(1.-N.z)*.95+vec3(1.,.97,.9)*(s*.75*(1.-smoothstep(.985,1.,N.z)*.75)+w*.42);
 vec3 side=mix(mix(vec3(.24,.50,1.),vec3(.05,.07,.36),b.g),mix(vec3(.95,.46,.15),vec3(.30,.07,.16),b.g),g)*(.42+.95*d)+e*.10+w*.12;
 vec3 c=mix(side,face,smoothstep(.35,.65,b.r));float h=b.b*(1.-a.b);
 o=vec4(min(c,1.)*a.b+vec3(.20,.45,1.)*h*(.55+.12*sin(T*1.3)),a.b+h*.38)*A;}`;
  var gl = null, PP, PS, PT, aS, bS, tMap, tTit, uP = {}, uS = {}, uT = {}, mapReady = false, titReady = false;
  function prog(v, f, u, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); names.split(" ").forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return p;
  }
  function load(tex, img) {
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
    var a = gl.getExtension("EXT_texture_filter_anisotropic"); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  function maps() { if (!gl) return; if (map.complete && map.naturalWidth && !mapReady) { load(tMap, map); mapReady = true; } if (rel.complete && rel.naturalWidth && !titReady) { load(tTit, rel); titReady = true; } }
  function setupGL() {
    gl = cGl.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) return;
    PP = prog("#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}", FSP, uP, "C T B S Q"); PS = prog(VSS, FSS, uS, "V D T X A"); PT = prog(VST, FST, uT, "R K P Z L2 T A");
    var d = new Float32Array(360); for (var i = 0; i < 360; i++) d[i] = Math.random(); bS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); aS = gl.getAttribLocation(PS, "a"); gl.vertexAttribPointer(aS, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tMap = gl.createTexture(); tTit = gl.createTexture(); mapReady = titReady = false; maps();
  }
  var map = new Image(), rel = new Image(); map.onload = rel.onload = maps; map.src = B + "planet-karte.webp"; rel.src = B + "titel-relief.webp";
  try { setupGL(); } catch (e) { gl = null; }
  if (!gl) { planet.style.background = "radial-gradient(circle at 32% 28%,#a5e6ff,#2f86d8 40%,#0c2b66 85%)"; root.classList.add("flach"); }
  cGl.addEventListener("webglcontextlost", function (e) { e.preventDefault(); mapReady = titReady = false; });
  cGl.addEventListener("webglcontextrestored", function () { try { setupGL(); } catch (e) { gl = null; } });

  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }

  var turn = 2, wob = 2, T0 = 2, UM = 2 * Math.PI / .075, WM = 20 * Math.PI, from = null, born = performance.now();
  var mx = 0, my = 0, ax = 0, ay = 0; if (!calm) addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { mx = e.clientX / vw - .5; my = e.clientY / vh - .5; } });
  function draw(now, m) {
    var x = mix(home.x, scene.x, m), y = mix(home.y, scene.y, m), r = mix(home.r, scene.r, m), ruhe = 1 - m, t = now / 1000 % 6000;
    ax += (mx - ax) * .05; ay += (my - ay) * .05;
    bg.style.transform = "translate3d(" + (-ax * 16 * ruhe).toFixed(2) + "px," + (-ay * 11 * ruhe).toFixed(2) + "px,0) scale(" + (1 + .035 * ruhe).toFixed(4) + ")";
    if (!gl) return;
    gl.viewport(0, 0, cGl.width, cGl.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (ruhe > .01) { gl.useProgram(PS); gl.enableVertexAttribArray(aS); gl.uniform3f(uS.V, vw, vh, dpr); gl.uniform2f(uS.D, ax * 46, ay * 30); gl.uniform1f(uS.T, t); gl.uniform1f(uS.X, 1); gl.uniform1f(uS.A, ruhe); gl.drawArrays(gl.POINTS, 0, 90); gl.disableVertexAttribArray(aS); }
    if (mapReady) {
      var S = r * dpr, X = x * dpr, Y = cGl.height - y * dpr, w = S * 1.95;
      gl.useProgram(PP); gl.bindTexture(gl.TEXTURE_2D, tMap); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, X - w | 0), Math.max(0, Y - w | 0), Math.ceil(2 * w), Math.ceil(2 * w));
      gl.uniform2f(uP.C, X, Y); gl.uniform1f(uP.T, turn); gl.uniform1f(uP.Q, wob); gl.uniform1f(uP.B, 0); gl.uniform1f(uP.S, S); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    }
    if (titReady && !root.classList.contains("flach")) {      /* Titel: fliegt herein, schwebt, beim Klick auf uns zu */
      var e = calm ? 1 : 1 - Math.pow(1 - cl((now - born) / 1500), 3), out = clicked ? cl((now - clicked) / 620) : 0, a = cl((now - born) / 500) * (1 - out);
      if (a > 0) {
        var sw = calm ? 0 : 1; gl.useProgram(PT); gl.bindTexture(gl.TEXTURE_2D, tTit); gl.uniform2f(uT.R, vw, vh);
        gl.uniform4f(uT.P, tit.x, tit.y + Math.sin(t * .9) * 3 * sw, tit.w, tit.h); gl.uniform1f(uT.Z, mix(1.55, 1, e) + out * out * .7);
        gl.uniform2f(uT.K, (Math.sin(t * .55) * .10 + ax * .42) * sw, (Math.sin(t * .43 + 1) * .07 - ay * .34) * sw + (1 - e) * .9);
        gl.uniform2f(uT.L2, sw * (Math.sin(t * .8) * .95 + ax * 1.6) + (calm ? -.4 : 0), .15 - ay * .9); gl.uniform1f(uT.T, calm ? .2 : t); gl.uniform1f(uT.A, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }
  function drawSats(t) {
    var n = sats.length, c = Math.cos(orbit.tilt), d = Math.sin(orbit.tilt);
    for (var i = 0; i < n; i++) {
      var a = 1.1 + i / n * 6.2832 + t * 6.2832 / 64000, X = Math.cos(a) * orbit.rx, Y = Math.sin(a) * orbit.ry, x = X * c - Y * d, y = X * d + Y * c, near = (Math.sin(a) + 1) / 2, k = mix(.7, 1.04, near), e = sats[i];
      e.style.transform = "translate3d(" + (home.x + x - orbit.s / 2).toFixed(1) + "px," + (home.y + y - orbit.s / 2).toFixed(1) + "px,0) scale(" + k.toFixed(3) + ")";
      e.style.zIndex = near > .5 ? 22 : 3; if (!clicked) e.style.opacity = mix(.72, 1, near).toFixed(2);
    }
  }

  /* ---------- Film: vorab ganz laden, damit er beim Abspielen nie nachladen muss ---------- */
  var blobUrl = "", src = "", dts = [];
  function loadFilm() {
    if (calm || src) return; src = B + (hoch ? "szene-h.mp4?v=2" : low ? "szene-q-klein.mp4?v=2" : "szene-q.mp4?v=2");
    function direct() { video.onerror = null; video.src = src; video.load(); }
    fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (ended) return; blobUrl = URL.createObjectURL(b); video.onerror = direct; video.src = blobUrl; video.load(); }).catch(direct);
  }
  function measure(dt) { if (dts.length < 45 && dt > 0) { dts.push(dt); if (dts.length === 45) { if (dts.slice(10).sort(function (a, b) { return a - b; })[20] > .03) { low = true; size(); } loadFilm(); } } }

  var raf = 0, ended = false, last = 0, phase = 0, cue = {}, gaps = [];
  function frame(now) {
    raf = requestAnimationFrame(frame); var raw = (now - (last || now)) / 1000, dt = Math.min(.05, raw); last = now;
    if (phase === 2) {                                   /* der Film läuft: hier nur Klang und Ende */
      var T = video.currentTime, j = T * 24; gaps.push(raw);
      if (!NEU) {
      if (j > 4) once("fan", heroFanfare); if (j > 86) once("build", buildSnd); if (j > 134) once("turn", turnWhoosh); if (j > 216) once("warp", warpSnd); }
      if (j > 290 || video.ended) { flash.style.opacity = 1; done(); }
      return;
    }
    if (!clicked) { if (!calm) { turn += dt; wob += dt; measure(raw); } draw(now, 0); drawSats(calm ? 0 : now); return; }
    var since = now - clicked, m = sm(since / 1150); turn = mix(from.t, from.t1, m); wob = mix(from.w, from.w1, m); draw(now, m); if (since < 700) drawSats(now);
    if (phase === 0 && since > 1150 && video.readyState >= 3) {
      phase = 1; var shown = function () { if (phase !== 1) return; phase = 1.5; if (NEU && szene) { var soll = KF + video.currentTime; if (Math.abs(ac.currentTime - szene.t0 - soll) > .07) szeneAb(soll, true); } root.classList.add("film"); setTimeout(function () { root.classList.add("nurfilm"); phase = 2; last = 0; }, 300); };
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(shown); else video.addEventListener("timeupdate", shown, { once: true });
      var p = video.play(); if (p && p.catch) p.catch(ohneFilm);
    }
    if (phase < 1.5 && since > 12000) ohneFilm();
  }
  function ohneFilm() { if (ended || phase === 9) return; phase = 9; flash.style.transition = "opacity .5s"; flash.style.opacity = 1; setTimeout(done, 520); }
  function once(k, f) { if (!cue[k]) { cue[k] = 1; f(); } }

  /* ---------- Sphärenklang & Fanfare (schnelle Hall-Erzeugung ohne Klick-Ruckler) ---------- */
  var ac = null, master, verb, bus, on = true, timers = [];
  try { on = localStorage.getItem("lwf-sound") !== "0"; } catch (e) {}
  /* ENTWURF Filmton (?klang=neu): zwei fertige Tondateien statt der erzeugten Töne. klang-weltraum = Schleife vor dem Klick (Sekunde 1 bis 25),
     klang-szene = Ton ab dem Klick, der Film beginnt darin bei 1,25 s. Gebaut mit neu-material/werkzeuge/klang-szene.py */
  var NEU = /[?&]klang=neu\b/.test(location.search), KF = 1.25, roh = {}, buf = {}, laut = null, szene = null, szGain = null;
  if (NEU) ["weltraum", "szene"].forEach(function (n) { roh[n] = fetch(B + "klang-" + n + ".mp3?v=2").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(function () { return null; }); });
  function decode() { Object.keys(roh).forEach(function (n) { var r = roh[n]; delete roh[n]; r.then(function (a) { return a && ac.decodeAudioData(a); }).then(function (b) { buf[n] = b; if (n === "weltraum") { playing = false; wake(); } }).catch(function () {}); }); }
  function szeneAb(pos, blende) {
    if (!buf.szene || !audio() || ended) return; var t = ac.currentTime, g = ac.createGain(), s = ac.createBufferSource(); s.buffer = buf.szene; s.connect(g).connect(master);
    g.gain.setValueAtTime(blende ? 0 : 1, t); if (blende) g.gain.linearRampToValueAtTime(1, t + .12); if (szGain) { szGain.gain.setValueAtTime(1, t); szGain.gain.linearRampToValueAtTime(0, t + .12); }
    s.start(t, Math.max(0, pos)); szene = { t0: t - pos }; szGain = g;
  }
  var sndBtn = root.querySelector(".snd");
  function label() { sndBtn.textContent = on ? "🔊 Klang an" : "🔇 Klang aus"; sndBtn.setAttribute("aria-pressed", on); }
  label();
  function audio() {
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
      verb = ac.createConvolver(); var len = Math.floor(ac.sampleRate * 1.4), ir = ac.createBuffer(2, len, ac.sampleRate);
      var mul = Math.exp(-4.2 / len);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c), env = 1; for (var i = 0; i < len; i++) { d[i] = (Math.random() * 2 - 1) * env; env *= mul; } }
      verb.buffer = ir; var vg = ac.createGain(); vg.gain.value = .52; verb.connect(vg).connect(master);
      bus = ac.createGain(); bus.gain.value = 0; bus.connect(master); if (!NEU) bus.connect(verb); else { master.gain.value = on ? .9 : 0; decode(); }
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(f1, f2, t0, dur, type, vol, dest, atk) {
    var o = ac.createOscillator(), g = ac.createGain(); atk = atk || .008;
    o.type = type; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur * .8);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); if (dest) g.connect(dest); else { g.connect(master); g.connect(verb); } o.start(t0); o.stop(t0 + dur + .05);
  }
  var SW = [[523.25, 659.25, 783.99], [587.33, 739.99, 880], [523.25, 698.46, 880], [493.88, 587.33, 783.99]], SP = [1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093], playing = false;
  function swellNote(f, t0) { var o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.013, t0 + 2.2); g.gain.linearRampToValueAtTime(0, t0 + 6); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 6.1); }
  function startAmb() {
    if (playing || !on || clicked || !audio() || ac.state !== "running") return; if (NEU && !buf.weltraum) return; playing = true;
    var t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(1, t + 1.2);
    if (NEU) { if (!laut) { laut = ac.createBufferSource(); laut.buffer = buf.weltraum; laut.loop = true; laut.loopStart = 1; laut.loopEnd = 25; laut.connect(bus); laut.start(0, 1); } return; }
    var si = 0;
    (function swell() { if (!playing) return; var t = ac.currentTime; SW[si].forEach(function (f, k) { swellNote(f, t + k * .25); }); si = (si + 1) % SW.length; timers.push(setTimeout(swell, 5500 + Math.random() * 2500)); })();
    (function spark() { if (!playing) return; var t = ac.currentTime, i0 = Math.floor(Math.random() * SP.length), run = Math.random() < .5 ? 3 : 1;
      for (var k = 0; k < run; k++) tone(SP[Math.min(i0 + k, SP.length - 1)], 0, t + k * .14, 1.6, "sine", .022, bus);
      timers.push(setTimeout(spark, 1400 + Math.random() * 2600)); })();
  }
  function stopAmb(sec) { if (!ac || !playing) return; playing = false; timers.forEach(clearTimeout); timers = [];
    var t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + (sec || .6)); }
  function wake() { if (!on) return; var a = audio(); if (!a) return; if (a.state === "running") startAmb(); else a.resume().then(startAmb).catch(function () {}); }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { root.addEventListener(ev, wake, { capture: true, passive: true }); });
  wake();
  sndBtn.addEventListener("click", function (e) { e.stopPropagation(); on = !on; try { localStorage.setItem("lwf-sound", on ? "1" : "0"); } catch (x) {} label(); if (NEU && on) audio(); if (NEU && ac) master.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, .08); on ? wake() : stopAmb(.4); });
  function heroFanfare() { if (!on || !audio()) return; var t = ac.currentTime;
    [[392, .12, .38, .052], [523.25, .36, .42, .065], [659.25, .62, .44, .065], [783.99, .90, .70, .07], [1046.5, 1.22, 1.3, .06]].forEach(function (n) {
      tone(n[0], 0, t + n[1], n[2], "triangle", n[3], null, .045);
      tone(n[0] * .5, 0, t + n[1], n[2], "sine", n[3] * .55, null, .045);
    });
  }
  function turnWhoosh() { if (!on || !audio()) return; var t = ac.currentTime;
    tone(523.25, 880, t, .48, "triangle", .038, null, .06);
    tone(783.99, 1174.66, t + .12, .56, "sine", .034, null, .06);
  }
  function warpSnd() { if (!on || !audio()) return; var t = ac.currentTime;
    var len = ac.sampleRate * 2.8, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(4000, t + 2.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 2.75);
    src.connect(bp).connect(g); g.connect(master); g.connect(verb); src.start(t);
    tone(196, 1180, t, 2.3, "sine", .048, null, .55); tone(1318.5, 0, t + 1.2, 1.4, "sine", .06, null, .08); tone(1975.5, 0, t + 1.45, 1.4, "sine", .05, null, .1); tone(2637, 0, t + 1.72, 1.6, "sine", .038, null, .12); }

  function buildSnd() { if (!on || !audio()) return; var t = ac.currentTime;
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 2093].forEach(function (f, k) { tone(f, 0, t + k * .13, 1.1, "sine", .034, null, .02); });
    tone(1046.5, 0, t + 1.45, 1.8, "triangle", .04, null, .05); tone(1567.98, 0, t + 1.45, 1.8, "sine", .035, null, .05); }

  /* ---------- Start & Ende ---------- */
  function done() {
    if (ended) return; ended = true;
    try { var v = video.getVideoPlaybackQuality(); window.__lwiStat = { bilder: v.totalVideoFrames, ausgelassen: v.droppedVideoFrames, film: src.replace(/.*\//, "") }; } catch (e) {}
    try { history.replaceState(Object.assign({}, history.state || {}, { lwiDone: 1 }), ""); } catch (e) {}
    root.classList.add("gone"); document.documentElement.style.overflow = prevOverflow; window.scrollTo(0, 0); stopAmb(1.2);
    if (NEU && ac && szGain && !(phase === 2 && video.currentTime > 11.5)) szGain.gain.setTargetAtTime(0, ac.currentTime, .3);   /* übersprungen: Ton ausblenden */ removeEventListener("keydown", esc);
    setTimeout(function () { cancelAnimationFrame(raf); video.pause(); video.onerror = null; video.removeAttribute("src"); video.load(); if (blobUrl) URL.revokeObjectURL(blobUrl); removeEventListener("resize", size); if (root.parentNode) root.parentNode.removeChild(root);
      if (gl) { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } }, 1050);
    if (ac) setTimeout(function () { try { ac.close(); } catch (e) {} }, NEU ? 7500 : 4500);
    try { dispatchEvent(new Event("lwi-done")); } catch (e) {}
  }
  function launch() {
    if (clicked || ended) return; wake(); if (calm) { done(); return; }
    loadFilm(); clicked = performance.now(); if (NEU) szeneAb(0); root.classList.add("go"); stopAmb(1.6); setTimeout(function () { if (!ended) root.classList.add("spaet"); }, 5500);
    /* Planet dreht sich schwungvoll genau in die Stellung des ersten Filmbilds */
    var d = ((T0 - turn) % UM + UM) % UM, w = ((T0 - wob) % WM + WM) % WM; if (w > WM / 2) w -= WM; from = { t: turn, t1: turn + d, w: wob, w1: wob + w };
  }
  function esc(e) { if (e.key === "Escape") done(); }
  planet.addEventListener("click", launch); sats.forEach(function (b) { b.addEventListener("click", launch); }); q(".hint button").addEventListener("click", launch); q(".skip").addEventListener("click", done); addEventListener("keydown", esc);
  raf = requestAnimationFrame(frame);
  setTimeout(function () { try { root.focus({ preventScroll: true }); } catch (e) {} }, 300);
})();
