/* Bewegte Bilder: schaltet Animationen nur ein, solange sie sichtbar sind, und dreht den Planeten der Demo-Karte als Kugel.
   bilder/planet-ebenen.webp: oben die abgewickelte Oberfläche, unten links die Beleuchtung, unten rechts die Maske (Ring liegt davor). */
(function () {
  "use strict";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, seen = new Set(), planets = [];
  var BASE = ""; try { BASE = document.currentScript.src.replace(/[^/]+(\?.*)?$/, ""); } catch (e) {}
  if (calm || !("IntersectionObserver" in window)) return;
  function intro() { return document.getElementById("lwi"); }
  function sync() { var on = !intro(); seen.forEach(function (e) { e.classList.toggle("lauf", on); }); planets.forEach(function (p) { p.run(on && seen.has(p.box)); }); }
  var io = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) seen.add(x.target); else { seen.delete(x.target); x.target.classList.remove("lauf"); } }); sync(); }, { rootMargin: "40px" });
  document.querySelectorAll(".sz,.wackel").forEach(function (e) { io.observe(e); });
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
})();
