/* Bewegte Bilder: schaltet Animationen nur ein, solange sie sichtbar sind, und dreht den Planeten der Demo-Karte als Kugel.
   bilder/planet-ebenen.webp: oben die abgewickelte Oberfläche, unten links die Beleuchtung, unten rechts die Maske (Ring liegt davor). */
/* Kommt die Seite nach dem Film, erscheint „Hier geht's los“ erst nach 2,5 Sekunden: zoomt sanft aus der Tiefe heran (Aussehen in szenen.css) */
(function () {
  "use strict";
  var los = document.querySelector(".los"); if (!los || !document.getElementById("lwi")) return;
  los.classList.add("warte"); addEventListener("lwi-done", function () { setTimeout(function () { los.classList.remove("warte"); los.classList.add("da"); }, 2500); }, { once: true });
})();
/* „Hier geht's los“: sanft hinunterfahren statt springen */
(function () {
  "use strict";
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var z = document.getElementById(a.getAttribute("href").slice(1)); if (!z || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
      var y0 = scrollY, y1 = Math.max(0, Math.min(y0 + z.getBoundingClientRect().top - 12, document.documentElement.scrollHeight - innerHeight)), t0 = 0, stop = false;
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { scrollTo(0, y1); return; }
      var halt = function () { stop = true; }; ["wheel", "touchstart", "keydown"].forEach(function (n) { addEventListener(n, halt, { once: true, passive: true }); });
      requestAnimationFrame(function lauf(now) { t0 = t0 || now; if (stop) return; var k = Math.min(1, (now - t0) / 1150), s = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
        scrollTo(0, y0 + (y1 - y0) * s); if (k < 1) requestAnimationFrame(lauf); });
    });
  });
})();
(function () {
  "use strict";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, seen = new Set(), planets = [];
  var BASE = ""; try { BASE = document.currentScript.src.replace(/[^/]+(\?.*)?$/, ""); } catch (e) {}
  if (calm || !("IntersectionObserver" in window)) return;
  function intro() { return document.getElementById("lwi"); }
  function sync() { var on = !intro(); seen.forEach(function (e) { e.classList.toggle("lauf", on); }); planets.forEach(function (p) { p.run(on && seen.has(p.box)); }); }
  var io = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) seen.add(x.target); else { seen.delete(x.target); x.target.classList.remove("lauf"); } }); sync(); }, { rootMargin: "40px" });
  document.querySelectorAll(".sz,.wackel,.titel3d").forEach(function (e) { io.observe(e); });
  addEventListener("lwi-done", function () { setTimeout(sync, 1100); });

  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 v;uniform sampler2D F,S;uniform float T;" +
    "void main(){float r=dot(v,v);if(r>1.)discard;float z=sqrt(1.-r),c=.93969,s=-.34202;" +                 /* Achse -20 Grad gekippt */
    "float x=v.x*c-v.y*s,y=v.x*s+v.y*c,Y=y*.96815+z*.25038,Z=-y*.25038+z*.96815;" +                         /* 14,5 Grad zu uns geneigt */
    "vec2 u=vec2((atan(x,Z)+1.08210)/1.74497-T,.5+asin(clamp(Y,-1.,1.))/3.14159265);" +
    "vec3 k=texture2D(F,u,-1.6).rgb*texture2D(S,vec2(v.x*.25+.25,v.y*.5+.5)).rgb*2.;float a=texture2D(S,vec2(v.x*.249+.75,v.y*.498+.5)).r;gl_FragColor=vec4(min(k,1.)*a,a);}";
  function planet(cv) {
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return;
    var im = new Image(), raf = 0, on = false, ok = false, last = 0, t = 0, uT;
    function sh(k, s) { var x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    function tex(i, y, wrap) { var c = document.createElement("canvas"); c.width = 1024; c.height = 512; c.getContext("2d").drawImage(im, 0, -y); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    im.onload = function () {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
      tex(0, 0, gl.REPEAT); tex(1, 512, gl.CLAMP_TO_EDGE); gl.uniform1i(gl.getUniformLocation(p, "F"), 0); gl.uniform1i(gl.getUniformLocation(p, "S"), 1); uT = gl.getUniformLocation(p, "T"); ok = true; if (on) start();
    };
    im.src = BASE + "bilder/planet-ebenen.webp?v=2";
    function draw(now) {
      raf = on ? requestAnimationFrame(draw) : 0; t += Math.min(.05, (now - (last || now)) / 1000); last = now;
      var n = Math.max(64, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1))); if (cv.width !== n) { cv.width = cv.height = n; } gl.viewport(0, 0, n, n); gl.uniform1f(uT, t * .075 % 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function start() { if (ok && !raf) { last = 0; raf = requestAnimationFrame(draw); } }
    cv.addEventListener("webglcontextlost", function () { ok = false; on = false; cancelAnimationFrame(raf); raf = 0; cv.style.display = "none"; });
    planets.push({ box: cv.closest(".sz"), run: function (x) { on = x; if (x) start(); }, zeit: function (x) { t = x; } });
  }
  document.querySelectorAll(".pl2 canvas").forEach(planet);

  /* ---------- Titel oben auf der Seite: plastisch wie auf dem Startbild (dieselben Shader wie in intro.js) ----------
     Schwebt, neigt sich langsam hin und her und folgt leicht der Maus. Ohne WebGL2 bleibt das normale Titelbild stehen. */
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
  function titel(box) {
    var cv = box.querySelector("canvas"), gl = cv && cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: false }); if (!gl) return;
    var im = new Image(), u = {}, ok = false, on = false, raf = 0, mx = 0, my = 0, ax = 0, ay = 0;
    addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
    im.onload = function () {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, VST], [gl.FRAGMENT_SHADER, FST]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); gl.attachShader(p, s); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p); "R K P Z L2 T A".split(" ").forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      ok = true; if (on) start();
    };
    im.src = BASE + "bilder/titel-relief.webp";
    function draw(now) {
      raf = on ? requestAnimationFrame(draw) : 0; var t = now / 1000 % 6000, w = cv.clientWidth || box.clientWidth * 1.2, h = cv.clientHeight || box.clientHeight * 1.4, d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      var N = window.LWNeig || {}, kipp = !!N.an, f = kipp ? .16 : .05; ax += ((kipp ? N.x : mx) - ax) * f; ay += ((kipp ? N.y : my) - ay) * f; var nx = kipp ? -ax : ax; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.R, w, h); gl.uniform4f(u.P, w / 2, h / 2 + Math.sin(t * .9) * 3, w / 1.2, h / 1.4); gl.uniform1f(u.Z, 1);
      gl.uniform2f(u.K, Math.sin(t * .55) * (kipp ? .05 : .16) + nx * (kipp ? .62 : .42), Math.sin(t * .43 + 1) * (kipp ? .03 : .10) - ay * (kipp ? .55 : .34)); gl.uniform2f(u.L2, Math.sin(t * .8) * (kipp ? .35 : .95) + nx * (kipp ? 3 : 1.6), .15 - ay * .9 * (kipp ? -1.4 : 1));
      gl.uniform1f(u.T, t); gl.uniform1f(u.A, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); box.classList.add("an");
    }
    function start() { if (ok && !raf) raf = requestAnimationFrame(draw); }
    cv.addEventListener("webglcontextlost", function () { ok = on = false; cancelAnimationFrame(raf); raf = 0; box.classList.remove("an"); });
    planets.push({ box: box, run: function (x) { on = x; if (x) start(); } });
  }
  document.querySelectorAll(".titel3d").forEach(titel);
})();

/* ---------- Tiefe: Karten kippen, ihre Bilder und der Weltraum verschieben sich – per Neigung (iPad/Handy) oder Maus (Computer) ----------
   Rechnet nur, solange sich etwas ändert, und nur an Karten, die gerade zu sehen sind. */
(function () {
  "use strict";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  var N = window.LWNeig || {}, fenster = document.createElement("div"), raum = document.createElement("i"); fenster.className = "weltraum"; fenster.setAttribute("aria-hidden", "true"); fenster.appendChild(raum); document.body.appendChild(fenster); document.body.classList.add("tief");
  var mx = 0, my = 0, bx = 0, by = 0, raf = 0, maus = null, px = 0, py = 0, KIPP = 7;
  var teile = [].map.call(document.querySelectorAll(".file,.soonbox,.giftbox,.worlds li"), function (e) {
    var klein = e.tagName === "LI", t = { e: e, klein: klein, da: false, x: 0, y: 0, ebenen: [] };
    function lege(wahl, tiefe) { e.querySelectorAll(wahl).forEach(function (b) { t.ebenen.push({ b: b, t: tiefe }); }); }
    if (klein) lege("img", -9);                                          /* minus = schwebt vor der Karte, plus = liegt dahinter */
    else { lege(".sz>.b,.thumb.bild>img", 15); lege(".pl2 .schwebe", -24); lege(".gx .scheibe,.gx .kern", -9); lege(".pic.sym img", -14); }
    return t;
  });
  var io = new IntersectionObserver(function (l) { l.forEach(function (x) { teile.forEach(function (t) { if (t.e === x.target) t.da = x.isIntersecting; }); }); los(); }, { rootMargin: "60px" });
  teile.forEach(function (t) { io.observe(t.e); });

  function setze(t) {
    var weg = Math.abs(t.x) < .002 && Math.abs(t.y) < .002, k = (N.an ? -1 : 1) * KIPP * (t.klein ? 2.2 : 1);   /* Maus: zur Maus hin; Neigen: Karte bleibt im Raum stehen */
    t.e.style.transform = weg ? "" : "perspective(" + (t.klein ? 500 : 1100) + "px) rotateX(" + (-t.y * KIPP * (N.an ? -1 : 1) * (t.klein ? 2.2 : 1)).toFixed(2) + "deg) rotateY(" + (t.x * k).toFixed(2) + "deg)";
    t.ebenen.forEach(function (o) { o.b.style.translate = weg ? "" : (-t.x * o.t).toFixed(1) + "px " + (-t.y * o.t).toFixed(1) + "px"; });
  }
  function bild() {
    raf = 0; if (document.getElementById("lwi") && !document.querySelector("#lwi.gone")) { raf = 0; return; }
    var kipp = !!N.an, f = kipp ? .16 : .1, unruhe = 0, zx = kipp ? N.x : mx, zy = kipp ? N.y : my;
    bx += (zx - bx) * f; by += (zy - by) * f; unruhe = Math.max(Math.abs(zx - bx), Math.abs(zy - by));
    if (scrollY < 1000) raum.style.transform = "translate3d(" + (-bx * (kipp ? 60 : 26)).toFixed(1) + "px," + (-by * (kipp ? 44 : 18)).toFixed(1) + "px,0)";
    teile.forEach(function (t) {
      if (!t.da) return; var tx = 0, ty = 0;
      if (kipp) { tx = N.x; ty = N.y; }
      else if (maus && t.e.contains(maus)) { var r = t.r || (t.r = t.e.getBoundingClientRect()); tx = Math.max(-.5, Math.min(.5, (px - r.left) / r.width - .5)); ty = Math.max(-.5, Math.min(.5, (py - r.top) / r.height - .5)); } else t.r = null;
      if (tx === 0 && ty === 0 && t.x === 0 && t.y === 0) return;
      t.x += (tx - t.x) * f; t.y += (ty - t.y) * f; var d = Math.max(Math.abs(tx - t.x), Math.abs(ty - t.y)); unruhe = Math.max(unruhe, d);
      if (tx === 0 && ty === 0 && d < .002) t.x = t.y = 0; setze(t);
    });
    if (kipp || unruhe > .001) los();
  }
  function los() { if (!raf && !document.hidden) raf = requestAnimationFrame(bild); }
  addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; maus = e.target; px = e.clientX; py = e.clientY; mx = px / innerWidth - .5; my = py / innerHeight - .5; los(); }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { maus = null; mx = my = 0; los(); });
  addEventListener("scroll", function () { teile.forEach(function (t) { t.r = null; }); }, { passive: true });
  addEventListener("deviceorientation", los); addEventListener("lwi-done", los); document.addEventListener("visibilitychange", los);
})();
