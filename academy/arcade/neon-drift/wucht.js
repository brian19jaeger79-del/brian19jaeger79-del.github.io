/* Neon Drift – Wucht: echter Schlagschatten der Autos, Schwaden für Rauch und Gischt, Sichtbeton und der LKW-Unfall im Hafen.
   Alles wird hier berechnet und gezeichnet, es werden keine Bilder geladen. index.html ruft nur die Funktionen von ND_WUCHT auf. */
window.ND_WUCHT = (function () {
  "use strict";
  var T = window.THREE, PI = Math.PI;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function cv(w, h, f) { var c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
  function tex(c, data) { var t = new T.CanvasTexture(c); if (!data) t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; return t; }
  function coarse() { try { return matchMedia("(pointer:coarse)").matches; } catch (e) { return false; } }

  /* ================= Schlagschatten der Autos =================
     Der Umriss aller Wagen um den Spieler wird aus Sicht der Lichtquelle in eine kleine Karte gezeichnet.
     Die Straße liest daraus den Schatten: richtige Silhouette, passend zu Steigung und Kurve, und beim Sprung
     löst er sich vom Auto. Nachts wirft die nächste Laterne den Schatten, tagsüber die Sonne. */
  function Caster(R, U) {
    var size = coarse() ? 512 : 1024, HALF = 15, rt = null, cam = new T.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 90);
    var ink = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, depthTest: false, depthWrite: false, fog: false });
    var stage = new T.Scene(), L = new T.Vector3(0, 1, 0), want = new T.Vector3(), mid = new T.Vector3(), old = new T.Color(), black = new T.Color(0), list = [], cold = true;
    stage.overrideMaterial = ink; stage.matrixWorldAutoUpdate = false;
    this.reset = function () { cold = true; };
    /* cars: Gruppen der Rennwagen, more: weitere Netze (Verkehr, LKW), dir: Richtung zum Licht */
    this.draw = function (cars, more, x, y, z, dir, day, h) {
      if (!rt) { rt = new T.WebGLRenderTarget(size, size, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }); U.ndSil.value = rt.texture; }
      want.copy(dir); var flat = Math.hypot(want.x, want.z), low = day ? .34 : .62; if (want.y < flat * low) want.y = Math.max(.01, flat * low); want.normalize();
      if (cold) L.copy(want); else L.lerp(want, 1 - Math.exp(-7 * h)).normalize(); cold = false;
      list.length = 0;
      cars.forEach(function (g) { g.updateMatrixWorld(true); g.traverse(function (o) { if (o.isMesh && o.visible && !o.material.transparent && o.name !== "Plaketten" && o.name !== "Projektoren" && o.name !== "Bremssattel" && o.name !== "Bremslichter") list.push(o); }); });
      more.forEach(function (o) { if (o && o.visible && (!o.isInstancedMesh || o.count > 0)) list.push(o); });
      stage.children = list;
      mid.set(x, y, z); cam.position.copy(mid).addScaledVector(L, 45); cam.up.set(0, 0, Math.abs(L.y) > .99 ? 1 : 0); if (Math.abs(L.y) <= .99) cam.up.set(0, 1, 0);
      cam.lookAt(mid); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
      var to = R.getRenderTarget(), a = R.getClearAlpha(); R.getClearColor(old); R.setClearColor(black, 0);
      R.setRenderTarget(rt); R.clear(); R.render(stage, cam); R.setRenderTarget(to); R.setClearColor(old, a); stage.children = [];
      U.ndSilM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      U.ndSilOn.value = size;
    };
    this.off = function () { U.ndSilOn.value = 0; };
  }
  /* Uniforms und Shaderzeilen für die Straße */
  var SIL_U = function () { return { ndSil: { value: null }, ndSilM: { value: new T.Matrix4() }, ndSilOn: { value: 0 } }; };
  var SIL_HEAD = "uniform sampler2D ndSil;uniform mat4 ndSilM;uniform float ndSilOn;";
  var SIL_BODY = ["  if(ndSilOn>.5){",
    "    vec3 sp=(ndSilM*vec4(vWP,1.)).xyz;vec2 rim=min(sp.xy,1.-sp.xy);float inside=smoothstep(0.,.07,min(rim.x,rim.y));shade=0.;",
    "    if(inside>0.){float e=.0021;vec2 a=vec2(e,e*.42),b=vec2(-e*.42,e);",
    "      shade=texture2D(ndSil,sp.xy).r*.2+.13*(texture2D(ndSil,sp.xy+a).r+texture2D(ndSil,sp.xy-a).r+texture2D(ndSil,sp.xy+b).r+texture2D(ndSil,sp.xy-b).r)",
    "        +.07*(texture2D(ndSil,sp.xy+a*2.1+b).r+texture2D(ndSil,sp.xy-a*2.1-b).r+texture2D(ndSil,sp.xy+b*2.1-a).r+texture2D(ndSil,sp.xy-b*2.1+a).r);shade*=inside;}",
    "  }"].join("\n");

  /* ================= Schwaden =================
     Vier verschiedene Wolken in einer Textur, oben heller als unten. Jede Schwade hat eigene Drehung und Deckkraft. */
  var cloud = null;
  function cloudTex() {
    if (cloud) return cloud;
    var N = 128, S = N * 2, lat = new Float32Array(64 * 64), r = rng(5501); for (var i = 0; i < lat.length; i++) lat[i] = r();
    function vn(x, y) { var u = Math.floor(x), v = Math.floor(y), p = x - u, q = y - v; p *= p * (3 - 2 * p); q *= q * (3 - 2 * q); var a = lat[(u & 63) + (v & 63) * 64], b = lat[(u + 1 & 63) + (v & 63) * 64], c = lat[(u & 63) + (v + 1 & 63) * 64], d = lat[(u + 1 & 63) + (v + 1 & 63) * 64]; return (a + (b - a) * p) * (1 - q) + (c + (d - c) * p) * q; }
    function fb(x, y) { return vn(x, y) * .5 + vn(x * 2.1, y * 2.1) * .27 + vn(x * 4.3, y * 4.3) * .15 + vn(x * 8.7, y * 8.7) * .08; }
    cloud = tex(cv(S, S, function (x) {
      var im = x.createImageData(S, S), a = im.data; if (!a || a.length !== S * S * 4) return;
      for (var t = 0; t < 4; t++) {
        var ox = (t & 1) * N, oy = (t >> 1) * N, den = new Float32Array(N * N), i, j;
        for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
          var u = (i + .5) / N * 2 - 1, v = (j + .5) / N * 2 - 1, n = fb(u * 2.3 + t * 9.7 + 20, v * 2.3 + t * 5.1 + 20), rad = Math.hypot(u, v * 1.06) + (n - .5) * 1.05;
          den[i + j * N] = ss(1.0, .22, rad) * ss(.24, .62, n + .16) * ss(1, .84, Math.max(Math.abs(u), Math.abs(v)));
        }
        for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
          var up = den[i + Math.max(0, j - 9) * N], dn = den[i + Math.min(N - 1, j + 9) * N], l = clamp(.80 + (dn - up) * .42, .5, 1.12), k = ((oy + j) * S + ox + i) * 4;
          a[k] = a[k + 1] = a[k + 2] = Math.min(255, 228 * l); a[k + 3] = 255 * den[i + j * N];
        }
      }
      x.putImageData(im, 0, 0);
    })); return cloud;
  }
  function Schwaden(n) {
    var g = new T.PlaneGeometry(1, 1), m = new T.MeshBasicMaterial({ map: cloudTex(), color: 0xffffff, transparent: true, depthWrite: false });
    m.onBeforeCompile = function (s) {
      s.vertexShader = "attribute vec3 iP;varying float vA;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv=uv*.5+iP.xy*.5;vA=iP.z;");
      s.fragmentShader = "varying float vA;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.a*=vA;");
    };
    m.customProgramCacheKey = function () { return "nd_schwaden"; };
    var h = new T.InstancedMesh(g, m, n), Attr = h.instanceMatrix.constructor, p = new Attr(new Float32Array(n * 3), 3); p.setUsage(T.DynamicDrawUsage); g.setAttribute("iP", p);
    h.name = "Schwaden"; h.frustumCulled = false; h.renderOrder = 3; h.instanceMatrix.setUsage(T.DynamicDrawUsage);
    var a = [], c = new T.Color(1, 1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), P = new T.Vector3(), S = new T.Vector3(), i;
    for (i = 0; i < n; i++) { a.push({ t: 0 }); h.setColorAt(i, c); h.setMatrixAt(i, M.makeScale(0, 0, 0)); }
    return { m: h, a: a, i: 0, soft: true,
      /* wide: flach gezogene Gischt */
      step: function (dt, cam, night) {
        var any = false;
        for (var i = 0; i < n; i++) {
          var q = a[i]; if (q.t <= 0) continue; any = true; q.t -= dt; if (q.t <= 0) { h.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
          q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; var br = 1 - Math.min(.9, 1.5 * dt); q.vx *= br; q.vz *= br; q.vy *= 1 - Math.min(.9, .9 * dt);
          var u = 1 - q.t / q.l, s = lerp(q.s0, q.s1, Math.sqrt(u)), wide = q.wide;
          Q.copy(cam.quaternion).multiply(QZ.setFromAxisAngle(Z, (q.rot || 0) + (q.spin || 0) * u * q.l));
          h.setMatrixAt(i, M.compose(P.set(q.x, q.y + s * .22, q.z), Q, S.set(wide ? s * 1.5 : s * 1.15, wide ? s * .82 : s, s)));
          p.setXYZ(i, q.tile & 1, q.tile >> 1, (q.a || .5) * ss(1.6, 5, Math.hypot(q.x - cam.position.x, q.y - cam.position.y, q.z - cam.position.z)) * Math.min(1, u * 9) * Math.pow(1 - u, 1.25));
        }
        if (any) { h.instanceMatrix.needsUpdate = true; p.needsUpdate = true; } h.visible = any;
      } };
  }
  var QZ = new T.Quaternion();

  /* Stehende Nebelbänke: große, langsam ziehende Schwaden an festen Orten. Ganz nah an der Kamera lösen sie sich auf. */
  function Nebel(list, hex) {
    var p = Schwaden(list.length), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), c = new T.Color(hex), iP = p.m.geometry.attributes.iP; p.m.name = "Nebelbänke"; p.m.renderOrder = 4;
    list.forEach(function (q, i) { p.m.setColorAt(i, c); });
    return { m: p.m, step: function (t, cam, on) {
      p.m.visible = on; if (!on) return; var e = cam.position;
      list.forEach(function (q, i) { var x = q.x + Math.sin(t * .11 + q.r * 40) * 2.6, z = q.z + Math.cos(t * .09 + q.r * 23) * 2.6, y = q.y + Math.sin(t * .17 + q.r * 9) * .35, far = Math.hypot(x - e.x, z - e.z);
        Q.copy(cam.quaternion); p.m.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.set(q.s, q.s * .42, 1))); iP.setXYZ(i, i & 1, i >> 1 & 1, q.a * ss(5, 19, far) * ss(210, 120, far)); });
      p.m.instanceMatrix.needsUpdate = true; iP.needsUpdate = true;
    } };
  }

  /* ================= Sichtbeton =================
     Schalungsfugen, Ankerlöcher, Regenläufer, Schmutz und Graffiti. Eine Kachel = 8 m hoch, 36 m lang (x = Höhe, y = Fahrtrichtung). */
  function concrete(o) {
    o = o || {}; var r = rng(o.seed || 77), H = 512, W = 1024 * 2, small = coarse() ? .5 : 1;
    function plain(x) { /* Zeichenfläche liegend: W breit (36 m), H hoch (8 m), unten = Straße */
      x.fillStyle = o.base || "#8d97ab"; x.fillRect(0, 0, W, H); var i, k, px = W / 36;
      for (i = 0; i < 260; i++) { x.globalAlpha = .035 + r() * .05; x.fillStyle = r() < .5 ? "#26304a" : "#dfe6f2"; x.beginPath(); x.ellipse(r() * W, r() * H, 20 + r() * 130, 12 + r() * 50, r() * 3, 0, 7); x.fill(); }
      for (i = 0; i < 5200; i++) { x.globalAlpha = .05 + r() * .12; x.fillStyle = r() < .55 ? "#1c2436" : "#eef3fb"; x.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 2.4); }
      /* Schalungstafeln 3 × 2,6 m, jede etwas anders getönt */
      for (i = 0; i < 12; i++) for (k = 0; k < 4; k++) { var X = i * 3 * px, Y = H - (k + 1) * 2.6 * H / 8; x.globalAlpha = .10 + r() * .08; x.fillStyle = r() < .5 ? "#1a2338" : "#cfd8e8"; x.fillRect(X, Y, 3 * px, 2.6 * H / 8);
        x.globalAlpha = .62; x.fillStyle = "#222a3b"; x.fillRect(X - 1, Y, 3, 2.6 * H / 8); x.fillRect(X, Y - 1, 3 * px, 3); x.globalAlpha = .35; x.fillStyle = "#e3eaf6"; x.fillRect(X + 2, Y, 1.5, 2.6 * H / 8); x.fillRect(X, Y + 2, 3 * px, 1.5);
        for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { var ax = X + (.22 + a * .56) * 3 * px, ay = Y + (.25 + b * .5) * 2.6 * H / 8; x.globalAlpha = .8; x.fillStyle = "#1b2130"; x.beginPath(); x.arc(ax, ay, 4, 0, 7); x.fill(); x.globalAlpha = .3; x.fillStyle = "#1b2130"; x.fillRect(ax - 1.5, ay, 3, 10 + r() * 46); } }
      /* Regenläufer von oben, Spritzwasser unten */
      for (i = 0; i < 90; i++) { var lx = r() * W, lw = 2 + r() * 12, ll = 60 + r() * 330, gr = x.createLinearGradient(0, 0, 0, ll); gr.addColorStop(0, "rgba(18,24,38,.42)"); gr.addColorStop(1, "rgba(18,24,38,0)"); x.globalAlpha = .35 + r() * .5; x.fillStyle = gr; x.fillRect(lx, 0, lw, ll); }
      x.globalAlpha = 1; var dirt = x.createLinearGradient(0, H, 0, H - 120); dirt.addColorStop(0, "rgba(14,17,26,.82)"); dirt.addColorStop(.45, "rgba(20,24,36,.34)"); dirt.addColorStop(1, "rgba(20,24,36,0)"); x.fillStyle = dirt; x.fillRect(0, H - 120, W, 120);
    }
    function tag(x, word, X, Y, size, c1, c2, slant) {
      x.save(); x.translate(X, Y); x.rotate(slant || 0); x.font = "900 italic " + size + "px 'Arial Black',Impact,system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
      x.globalAlpha = .9; x.lineWidth = size * .34; x.strokeStyle = "#10131f"; x.strokeText(word, size * .06, size * .07); x.lineWidth = size * .2; x.strokeStyle = "#f3f6ff"; x.strokeText(word, 0, 0);
      var g = x.createLinearGradient(0, -size * .5, 0, size * .5); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillText(word, 0, 0);
      x.globalAlpha = .55; x.fillStyle = "#fff"; x.fillRect(-size * .9, -size * .3, size * .35, size * .06);
      for (var i = 0; i < 9; i++) { x.globalAlpha = .7; x.fillStyle = r() < .5 ? c2 : "#f3f6ff"; x.fillRect((r() - .5) * size * word.length * .62, size * .38, 2 + r() * 2.5, 8 + r() * 34); } x.restore(); x.globalAlpha = 1;
    }
    function scribble(x, X, Y, s, c) { x.save(); x.translate(X, Y); x.globalAlpha = .8; x.strokeStyle = c; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.moveTo(-s, 0); for (var i = 0; i < 6; i++) x.quadraticCurveTo(-s + (i + .5) * s / 3, (r() - .5) * s * 1.5, -s + (i + 1) * s / 3, (r() - .5) * s * .5); x.stroke(); x.restore(); x.globalAlpha = 1; }
    function face(draw) { /* liegendes Bild hochkant in die Kachel legen; flip: Schrift auf der anderen Wandseite lesbar */
      return cv(Math.round(H * small), Math.round(W * small), function (x) { x.scale(small, small); x.translate(H, 0); x.rotate(PI / 2); if (o.flip) { x.translate(W, 0); x.scale(-1, 1); } draw(x); });
    }
    var flat = cv(W, H, function (x) {
      plain(x);
      if (o.graffiti) {
        tag(x, "DRIFT", 330, 250, 118, "#ff5fb0", "#6a2cff", -.05); scribble(x, 640, 190, 46, "#7df3ff"); tag(x, "NEON", 1010, 285, 104, "#54f0ff", "#1c7bff", .04); scribble(x, 1290, 320, 40, "#ffcf4a");
        tag(x, "3 AM", 1560, 250, 96, "#ffd84a", "#ff6a2a", -.03); scribble(x, 1850, 210, 54, "#ff7bc4");
      }
    });
    var map = tex(face(function (x) { x.drawImage(flat, 0, 0); })); map.wrapS = map.wrapT = T.RepeatWrapping;
    var out = { map: map };
    if (o.lamps) { /* Lichtkegel der Wandleuchten: alle 9 m, 4 m hoch */
      out.glow = tex(face(function (x) { x.fillStyle = "#000"; x.fillRect(0, 0, W, H); /* ein Rest Streulicht, damit Beton und Graffiti auch zwischen den Leuchten lesbar sind */ x.globalAlpha = .34; x.drawImage(flat, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "lighter"; for (var i = 0; i < 4; i++) { var X = (i + .5) / 4 * W, Y = H - 4.1 / 8 * H; [[1.5, .9], [3.9, .5]].forEach(function (q) { var R0 = q[0] * W / 36, g = x.createRadialGradient(X, Y + 12, 2, X, Y + 40, R0); g.addColorStop(0, "rgba(" + o.lamps + "," + q[1] + ")"); g.addColorStop(1, "rgba(" + o.lamps + ",0)"); x.fillStyle = g; x.save(); x.beginPath(); x.moveTo(X - 14, Y - 6); x.lineTo(X + 14, Y - 6); x.lineTo(X + R0 * 1.1, H); x.lineTo(X - R0 * 1.1, H); x.closePath(); x.clip(); x.fillRect(0, 0, W, H); x.restore(); }); } }));
      out.glow.wrapS = out.glow.wrapT = T.RepeatWrapping;
    }
    return out;
  }

  /* ================= LKW-Unfall im Hafen =================
     Runde 1: Der Container-Zug fährt normal mit. Runde 2: Warntafel und Blitzleuchten, der Zug schwankt, kippt auf die linke Seite
     und verliert vier Container. Danach liegt das Wrack abgesichert da. Rechts bleibt immer eine breite Spur frei. */
  function col(c) { return new T.Color().setHex(c); }
  function paint(g, c) { if (g.index) g = g.toNonIndexed(); var n = g.attributes.position.count, a = new Float32Array(n * 3), k = c.isColor ? c : col(c); for (var i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute("color", new T.BufferAttribute(a, 3)); return g; }
  function box(w, h, l, x, y, z, c) { return paint(new T.BoxGeometry(w, h, l).translate(x, y, z), c); }
  function cyl(r, w, x, y, z, c, seg) { return paint(new T.CylinderGeometry(r, r, w, seg || 18).rotateZ(PI / 2).translate(x, y, z), c); }
  function bare(list) { list = list.map(function (g) { g.deleteAttribute("uv"); return g; }); return T.mergeGeometries(list); }

  var CL = 6.06, CW = 2.44, CH = 2.59; /* 20-Fuß-Container */
  function containerTex(name, hex) {
    return tex(cv(1024, 512, function (x) {
      var R0 = hex >> 16 & 255, G0 = hex >> 8 & 255, B0 = hex & 255, pale = R0 + G0 + B0 > 560;
      function tone(k) { return "rgb(" + Math.min(255, R0 * k) + "," + Math.min(255, G0 * k) + "," + Math.min(255, B0 * k) + ")"; }
      var i, r = rng(name.length * 91 + 7); x.fillStyle = tone(1); x.fillRect(0, 0, 1024, 512);
      function rib(X, Y, W, H, step) { for (var a = X; a < X + W; a += step) { var g = x.createLinearGradient(a, 0, a + step, 0); g.addColorStop(0, tone(1.12)); g.addColorStop(.32, tone(1.02)); g.addColorStop(.46, tone(.44)); g.addColorStop(.62, tone(.62)); g.addColorStop(.86, tone(.95)); g.addColorStop(1, tone(1.12)); x.fillStyle = g; x.fillRect(a, Y, step + 1, H); } }
      function dirt(X, Y, W, H) { for (var k = 0; k < 120; k++) { x.globalAlpha = .12 + r() * .3; x.fillStyle = r() < .5 ? "#3a1d10" : "#20242c"; var a = X + r() * W; x.fillRect(a, r() < .5 ? Y : Y + H - 40 * r() - 4, 1 + r() * 4, 6 + r() * 44); } for (k = 0; k < 60; k++) { x.globalAlpha = .25 + r() * .3; x.fillStyle = "#4a2412"; x.beginPath(); x.ellipse(X + r() * W, Y + r() * H, 1 + r() * 7, 1 + r() * 5, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; var g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, "rgba(0,0,0,.18)"); g.addColorStop(.12, "rgba(0,0,0,0)"); g.addColorStop(.8, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.42)"); x.fillStyle = g; x.fillRect(X, Y, W, H); }
      rib(0, 0, 1024, 300, 34); x.save(); x.globalAlpha = .95; x.fillStyle = pale ? "#1d3f6e" : "#fff"; x.font = "900 118px 'Arial Black',Impact,system-ui,sans-serif"; x.textBaseline = "middle"; x.lineWidth = 7; x.strokeStyle = pale ? "rgba(255,255,255,.4)" : "rgba(0,0,0,.4)"; x.textAlign = "left"; x.strokeText(name, 60, 138, 760); x.fillText(name, 60, 138, 760);
      x.font = "700 30px ui-monospace,monospace"; x.fillStyle = pale ? "#22303f" : "#f8f8f8"; x.textAlign = "right"; x.fillText("NDRU 26" + (100 + Math.floor(r() * 890)) + " 4", 994, 40); x.fillText("22G1", 994, 76); x.restore(); dirt(0, 0, 1024, 300);
      rib(0, 306, 500, 206, 25); dirt(0, 306, 500, 206); /* Dach und Boden */
      x.fillStyle = tone(.95); x.fillRect(512, 306, 206, 206); for (i = 0; i < 2; i++) { var a = 516 + i * 101; x.fillStyle = tone(.84); x.fillRect(a, 312, 96, 194); x.fillStyle = tone(.45); x.fillRect(a + 6, 348, 84, 3); x.fillRect(a + 6, 420, 84, 3); x.fillStyle = "#c9ced4"; x.fillRect(a + 24, 312, 7, 194); x.fillRect(a + 66, 312, 7, 194); x.fillStyle = "#555"; x.fillRect(a + 16, 430, 24, 7); x.fillRect(a + 58, 430, 24, 7); } x.fillStyle = "#333"; x.fillRect(612, 306, 4, 206); dirt(512, 306, 206, 206);
      x.fillStyle = tone(.5); x.fillRect(724, 306, 300, 206); /* glatte Fläche für Rahmen */
    }));
  }
  function matOf(t) { return new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .6, metalness: .2, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .17 }); }
  function container(color, name) {
    function quad(g, u0, v0, u1, v1) { var a = g.attributes.uv; for (var i = 0; i < a.count; i++) a.setXY(i, lerp(u0, u1, a.getX(i)), 1 - lerp(v1, v0, a.getY(i))); return g; }
    var c = col(0xffffff), dark = col(0xffffff), parts = [], w = CW / 2, h = CH / 2, l = CL / 2, s, e;
    function face(W, H, f, u0, v0, u1, v1) { var g = quad(new T.PlaneGeometry(W, H), u0, v0, u1, v1); f(g); parts.push(paint(g, c)); }
    for (s = -1; s <= 1; s += 2) face(CL - .1, CH - .1, function (g) { g.rotateY(s * PI / 2).translate(s * (w - .05), 0, 0); }, 0, 0, 1, 300 / 512);
    for (s = -1; s <= 1; s += 2) face(CL - .1, CW - .1, function (g) { g.rotateY(PI / 2).rotateZ(s > 0 ? PI / 2 : -PI / 2).translate(0, s * (h - .04), 0); }, 0, 306 / 512, 500 / 1024, 1);
    face(CW - .1, CH - .1, function (g) { g.rotateY(PI).translate(0, 0, -l + .05); }, 512 / 1024, 306 / 512, 718 / 1024, 1); face(CW - .1, CH - .1, function (g) { g.translate(0, 0, l - .05); }, 0, 306 / 512, 206 / 1024, 1);
    function bar(W, H, L, x, y, z, k) { var g = new T.BoxGeometry(W, H, L).translate(x, y, z), a = g.attributes.uv; for (var i = 0; i < a.count; i++) a.setXY(i, .85, .2); parts.push(paint(g, k || dark)); }
    for (s = -1; s <= 1; s += 2) for (e = -1; e <= 1; e += 2) { bar(.15, CH, .15, s * (w - .075), 0, e * (l - .075)); bar(.15, .15, CL, s * (w - .075), e * (h - .075), 0); bar(CW, .15, .15, 0, s * (h - .075), e * (l - .075)); for (var q = -1; q <= 1; q += 2) bar(.2, .16, .22, q * (w - .09), s * (h - .07), e * (l - .1), col(0x55585f)); }
    parts = parts.map(function (g) { return g.index ? g.toNonIndexed() : g; });
    var m = new T.Mesh(T.mergeGeometries(parts), matOf(containerTex(name, color))); m.name = "Container " + name; return m;
  }
  function lorry() {
    var g = new T.Group(), P = [], G = [], E = [], A = [], R = [], i, s, blue = 0xe8e4da, trim = 0xd4541e, steel = 0x2b313c, dark = 0x14171d, chrome = 0xb9c2cc;
    /* Fahrerhaus: Seitenprofil in Blickrichtung, 2,45 m breit */
    var sh = new T.Shape(); [[4.75, .62], [7.02, .62], [7.12, 1.2], [7.08, 1.95], [6.86, 3.05], [6.66, 3.34], [5.0, 3.46], [4.75, 3.3]].forEach(function (p, i) { sh[i ? "lineTo" : "moveTo"](-p[0], p[1]); });
    P.push(paint(new T.ExtrudeGeometry(sh, { depth: 2.33, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, steps: 1 }).translate(0, 0, -1.165).rotateY(PI / 2), blue));
    P.push(box(2.47, .3, .5, 0, .62, 6.98, steel), box(2.2, .12, .12, 0, .98, 7.14, chrome), box(2.1, .5, .05, 0, 1.35, 7.13, dark)); for (i = 0; i < 4; i++) P.push(box(2.0, .035, .05, 0, 1.17 + i * .12, 7.16, chrome));
    P.push(box(2.5, .16, 2.2, 0, 1.75, 5.9, trim), box(2.36, .1, .34, 0, 3.12, 7.03, trim)); /* Zierstreifen, Sonnenblende */
    P.push(box(2.0, .5, 1.1, 0, 3.66, 5.65, blue), box(1.7, .3, .4, 0, 3.6, 6.3, blue));
    var ws = new T.PlaneGeometry(2.14, 1.06).rotateX(-.2).translate(0, 2.5, 7.045); G.push(paint(ws, 0x0d1a26)); for (s = -1; s <= 1; s += 2) { G.push(box(.05, .72, 1.1, s * 1.23, 2.45, 6.1, 0x0d1a26)); P.push(box(.08, .62, .3, s * 1.42, 2.42, 7.0, dark), box(.22, .05, .05, s * 1.32, 2.72, 6.96, dark), box(.1, 2.1, .1, s * 1.1, 2.5, 4.55, chrome), box(.62, .62, 1.3, s * .93, .85, 3.7, chrome)); }
    /* Rahmen, Auflieger und Fahrgestell */
    for (s = -1; s <= 1; s += 2) P.push(box(.2, .3, 13.6, s * .5, 1.05, -.05, steel), box(.12, .2, 12.9, s * 1.12, 1.17, -.4, trim)); for (i = -6; i <= 5; i++) P.push(box(2.4, .16, .16, 0, 1.13, i * 1.04 - .4, steel));
    P.push(box(2.4, .22, .2, 0, .62, -6.85, steel)); for (i = 0; i < 6; i++) P.push(box(.36, .16, .05, -1 + i * .4, .62, -6.98, i % 2 ? 0xf0f0f0 : 0xc4231c)); for (s = -1; s <= 1; s += 2) P.push(box(.14, 1.0, .14, s * .8, .6, 1.7, steel), box(.3, .8, .06, s * 1.0, .62, -6.7, dark));
    /* Räder mit Felgen und Kotflügeln */
    [[6.25, 0], [4.35, 1], [3.0, 1], [-4.1, 1], [-5.25, 1], [-6.2, 1]].forEach(function (a) { for (var s = -1; s <= 1; s += 2) { P.push(cyl(.5, a[1] ? .56 : .32, s * (a[1] ? .94 : 1.04), .5, a[0], 0x0b0c0e, 20), cyl(.29, .06, s * 1.235, .5, a[0], chrome, 14), cyl(.12, .1, s * 1.25, .5, a[0], dark, 8), box(.6, .06, 1.12, s * .94, 1.07, a[0], dark)); } });
    var body = new T.Mesh(bare(P), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25, emissive: 0x16222a, side: T.DoubleSide })); body.name = "LKW"; g.add(body);
    var glass = new T.Mesh(bare(G), new T.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .85, side: T.DoubleSide })); glass.name = "LKW Scheiben"; g.add(glass);
    for (s = -1; s <= 1; s += 2) E.push(box(.42, .24, .06, s * .88, .98, 7.17, 0xffffff)); for (i = -2; i <= 2; i++) E.push(box(.16, .1, .06, i * .42, 3.96, 6.12, 0xffd9a0));
    var head = new T.Mesh(bare(E), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(5, 4.7, 4) })); head.name = "LKW Scheinwerfer"; g.add(head);
    for (s = -1; s <= 1; s += 2) { R.push(box(.44, .16, .06, s * .92, .88, -6.98, 0xffffff)); for (i = 0; i < 5; i++) R.push(box(.03, .07, .16, s * 1.19, 1.17, -5.8 + i * 2.5, 0xffffff)); }
    var back = new T.Mesh(bare(R), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(4.6, .12, .06) })); back.name = "LKW Rücklichter"; g.add(back);
    for (s = -1; s <= 1; s += 2) A.push(box(.2, .16, .05, s * 1.13, 1.12, -6.98, 0xffffff), box(.2, .16, .06, s * 1.1, 1.2, 7.13, 0xffffff), box(.26, .18, .26, s * .82, 4.0, 5.5, 0xffffff));
    var amber = new T.Mesh(bare(A), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(6, 2.6, .2) })); amber.name = "LKW Blinker"; g.add(amber);
    return { g: g, body: body, amber: amber };
  }

  function crash(H) {
    var K = H.K, S = H.S, L = K.len, OFF = K.reverse ? 275 - 2592 : 0, at0 = H.pos, root = new T.Group(), SITE = 2592, WARN = 2250, SHOW = 2150;
    var truck = lorry(), G = truck.g, X = new T.Vector3(), Y = new T.Vector3(), F = new T.Vector3(), B = new T.Matrix4(), M = new T.Matrix4(), N = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
    H = Object.assign({}, H, { pos: function (s, d) { return at0(((s + OFF) % L + L) % L, d); } }); root.name = "Unfallstelle"; S.add(root); root.add(G);
    /* Endlage: s, d (rechts = plus), Drehung auf der Straße, Rollwinkel, Ablösezeit, Aufschlagzeit */
    var cargo = [[0xd9641f, "NORDKAI", 0, CH, 2.95, 2566, -2.75, .5, -PI / 2, .62, 1.18], [0x178d86, "BLAUWAL", 0, 0, 2.95, 2579, -12.2, -.32, -PI / 2, .84, 1.5], [0xb92f28, "MÖWE LINES", 0, CH, -3.3, 2606, -2.5, 1.32, -PI, .55, 1.34], [0xd8d2c0, "KAI 9", 0, 0, -3.3, 2616, -8.6, .14, -PI / 2, .8, 1.62]].map(function (a) {
      var m = container(a[0], a[1]); m.matrixAutoUpdate = false; root.add(m); return { m: m, y: 1.24 + CH / 2 + a[3], z: a[4], s1: a[5], d1: a[6], yaw1: a[7], roll1: a[8], t0: a[9], t1: a[10], s: 0, d: 0, yaw: 0, vs: 0, vd: 0, vy: 0, loose: false, down: false, q0: new T.Quaternion(), p0: new T.Vector3(), low: 0, col: a[0] };
    });
    G.matrixAutoUpdate = false;
    /* Lichthöfe: Warnblinker und Rücklichter sind schon von weit her zu erkennen */
    function halos(list, size, c) { var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(list, 3)); var h = new T.Points(g, new T.PointsMaterial({ size: size, map: H.soft, color: c, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false })); G.add(h); return h; }
    var flashM = halos([-1.13, 1.2, -7.1, 1.13, 1.2, -7.1, -.82, 4.1, 5.5, .82, 4.1, 5.5], 3.6, new T.Color(.9, .42, .06)).material; halos([-.92, .9, -7.1, .92, .9, -7.1], 1.9, new T.Color(.8, .03, .02));
    var soft = H.soft, shade = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: soft, color: 0, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -200 })); shade.matrixAutoUpdate = false; shade.renderOrder = 2; root.add(shade);

    /* ---- Warntafel, Blitzleuchten, Pfeile, Leitkegel ---- */
    function frame(s, d, yaw, out) { var q = H.pos(((s % L) + L) % L, d), h = q.h + (yaw || 0); Y.set(q.nx, q.ny, q.nz).normalize(); F.set(Math.sin(h), 0, Math.cos(h)); F.addScaledVector(Y, -F.dot(Y)).normalize(); X.crossVectors(Y, F).normalize(); out.makeBasis(X, Y, F).setPosition(q.x, q.y, q.z); return q; }
    function board(state) { return tex(cv(1024, 256, function (x) {
      x.fillStyle = "#07090d"; x.fillRect(0, 0, 1024, 256); x.textBaseline = "middle"; x.textAlign = "left"; var c = state ? "#ffb21e" : "#6dffb0";
      function warn(X) { x.strokeStyle = "#ff4a2a"; x.lineWidth = 16; x.lineJoin = "round"; x.beginPath(); x.moveTo(X, 38); x.lineTo(X + 92, 212); x.lineTo(X - 92, 212); x.closePath(); x.stroke(); x.fillStyle = "#ffd34a"; x.fillRect(X - 9, 96, 18, 62); x.fillRect(X - 9, 172, 18, 18); }
      x.fillStyle = c; if (state) { warn(120); x.font = "900 88px 'Arial Black',system-ui,sans-serif"; x.fillText(state === 1 ? "ACHTUNG LADUNG" : "UNFALLSTELLE", 240, 84, 750); x.fillText("RECHTS  ➜", 240, 184, 560); } else { x.font = "900 84px 'Arial Black',system-ui,sans-serif"; x.fillText("CONTAINER-TERMINAL", 60, 84, 900); x.fillText("FREIE FAHRT", 60, 184, 700); }
      /* Punktraster einer LED-Tafel */ x.fillStyle = "rgba(0,0,0,.5)"; for (var i = 0; i < 1024; i += 8) x.fillRect(i, 0, 2.4, 256); for (i = 0; i < 256; i += 8) x.fillRect(0, i, 1024, 2.4);
    })); }
    var boards = [board(0), board(1), board(2)], led = new T.MeshBasicMaterial({ map: boards[0], color: new T.Color(1.9, 1.9, 1.9) });
    (function () { var g = new T.Group(), p = [], w = 11.9, s; frame(2238, 0, 0, M);
      for (s = -1; s <= 1; s += 2) p.push(box(.42, 8.2, .42, s * w, 3.4, 0, 0x38424f), box(1.1, .8, 1.1, s * w, 0, 0, 0x5b626c)); p.push(box(w * 2, .3, .3, 0, 7.2, 0, 0x38424f), box(w * 2, .22, .22, 0, 6.2, 0, 0x2a323d)); for (s = -10; s < 10; s++) p.push(paint(new T.BoxGeometry(.1, 1.35, .1).rotateZ(s % 2 ? .8 : -.8).translate(s * 1.18 + .6, 6.7, 0), 0x2f3945)); p.push(box(10.6, 2.86, .34, 0, 6.7, -.3, 0x0c0f14));
      g.add(new T.Mesh(bare(p), new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .5 }))); var f = new T.Mesh(new T.PlaneGeometry(10.2, 2.55).rotateY(PI).translate(0, 6.7, -.49), led); g.add(f); g.matrixAutoUpdate = false; g.matrix.copy(M); root.add(g); })();
    var posts = [], halo, lampM = new T.MeshBasicMaterial({ color: 0xffffff }), pts = [];
    function free(x, z, r) { return !K.cuts.some(function (c) { return c.P.some(function (q) { return Math.hypot(q.p.x - x, q.p.z - z) < c.HW + r; }); }); }
    for (var s = 2262; s <= 2560; s += 21) for (var e = -1; e <= 1; e += 2) { var bd = K.bounds(s + OFF), q = H.pos(s, e * (bd.wall - 1.1)); if (!free(q.x, q.z, 2.2)) continue; posts.push([s, e * (bd.wall - 1.1)]); pts.push(q.x, q.y + 1.55, q.z); }
    (function () { var stick = new T.InstancedMesh(bare([box(.16, 1.3, .16, 0, .65, 0, 0xd8dce2), box(.18, .26, .18, 0, .95, 0, 0xd23a1e), box(.5, .12, .5, 0, .06, 0, 0x1b1e24)]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), posts.length), bulb = new T.InstancedMesh(new T.CylinderGeometry(.17, .2, .34, 10).translate(0, 1.47, 0), lampM, posts.length); posts.forEach(function (p, i) { frame(p[0], p[1], 0, M); stick.setMatrixAt(i, M); bulb.setMatrixAt(i, M); }); stick.computeBoundingSphere(); bulb.computeBoundingSphere(); root.add(stick, bulb);
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts, 3)); halo = new T.Points(g, new T.PointsMaterial({ size: 3.1, map: soft, color: new T.Color(.62, .30, .05), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); root.add(halo); })();
    /* Pfeile auf der Straße führen nach rechts in die freie Spur */
    var arrows = []; (function () { var t = tex(cv(128, 128, function (x) { x.clearRect(0, 0, 128, 128); x.strokeStyle = "#fff"; x.lineWidth = 24; x.lineJoin = "miter"; x.beginPath(); x.moveTo(12, 100); x.lineTo(64, 40); x.lineTo(116, 100); x.stroke(); }));
      for (var i = 0; i < 7; i++) { var s = 2452 + i * 14, d = lerp(-3.6, 6.8, ss(0, 5.2, i)), slope = clamp((lerp(-3.6, 6.8, ss(0, 5.2, i + .5)) - lerp(-3.6, 6.8, ss(0, 5.2, i - .5))) / 14, 0, .8), a = Math.atan(slope) + .34, ca = Math.cos(a), sa = Math.sin(a), pos = [];
        [[-2.3, -2.6], [2.3, -2.6], [2.3, 2.6], [-2.3, 2.6]].forEach(function (p) { var q = H.pos(s + p[1] * ca - p[0] * sa, d + p[0] * ca + p[1] * sa); pos.push(q.x, q.y + .035, q.z); });
        var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
        var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, color: new T.Color(2.6, 1.35, .16), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -420 })); m.renderOrder = 2; root.add(m); arrows.push(m); } })();
    var cones = [], coneM, coneL, coneC = new T.Color(); (function () { var n = 9; coneM = new T.InstancedMesh(bare([paint(new T.CylinderGeometry(.05, .27, .86, 12).translate(0, .47, 0), 0xf0561c), paint(new T.CylinderGeometry(.13, .185, .2, 12).translate(0, .5, 0), 0xf4f4f0), box(.62, .07, .62, 0, .035, 0, 0x16181c)]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, emissive: 0x2a1006 }), n); coneL = new T.InstancedMesh(new T.SphereGeometry(.13, 8, 6).translate(0, .98, 0), new T.MeshBasicMaterial({ color: 0xffffff }), n); coneM.frustumCulled = coneL.frustumCulled = false; for (var i = 0; i < n; i++) cones.push({ s: 2505 + i * 5.8, d: lerp(-13, .55, i / (n - 1)), hit: false }); root.add(coneM, coneL); })();

    /* ---- Zustand ---- */
    var mode = "off", T0 = 0, clock = 0, s = 0, d = 0, v = 0, yaw = 0, roll = 0, sTrip = 0, dTrip = 0, sent = {}, sway = 0, warned = false, boxes = [], list = [], entry = [0, 1, 2].map(function () { return { s: 0, d: 0, v: 0, dir: 1, hit: 0 }; }), last = -9;
    function place() { /* LKW setzen: kippt um die untere Kante der Seite, zu der er sich neigt */
      frame(s, d, yaw, B); var e = roll < 0 ? 1.25 : -1.25; M.makeTranslation(e, 0, 0); N.makeRotationZ(roll); G.matrix.copy(B).multiply(M).multiply(N); M.makeTranslation(-e, 0, 0); G.matrix.multiply(M); G.matrixWorldNeedsUpdate = true;
      var lie = Math.min(1, -roll / 1.5); frame(s, d - Math.max(0, lie) * 2.6, yaw, M); N.makeScale(4.6 + Math.max(0, lie) * 2.2, 1, 19); M.multiply(N); M.elements[13] += .05; shade.matrix.copy(M); shade.matrixWorldNeedsUpdate = true;
      cargo.forEach(function (c) { if (c.loose) return; M.makeTranslation(0, c.y, c.z); c.m.matrix.copy(G.matrix).multiply(M); c.m.matrixWorldNeedsUpdate = true; });
    }
    var q1 = new T.Quaternion(), p1 = new T.Vector3(), up = new T.Vector3();
    function rest(c, k, hop) { /* Container in Lage k (0 = Ablösen, 1 = Endlage); er liegt immer genau auf der Straße auf */
      var e = 1 - (1 - k) * (1 - k); frame(c.s1 + c.vs0, c.d1 + c.vd0, c.yaw1 + c.vy0, B); up.set(B.elements[4], B.elements[5], B.elements[6]); N.makeRotationZ(c.roll1); M.copy(B).multiply(N); q1.setFromRotationMatrix(M); Q.copy(c.q0).slerp(q1, k >= 1 ? 1 : e); N.makeRotationFromQuaternion(Q); var a = N.elements;
      var ext = Math.abs(a[1]) * CW / 2 + Math.abs(a[5]) * CH / 2 + Math.abs(a[9]) * CL / 2; p1.setFromMatrixPosition(B); V.copy(c.p0).lerp(p1, e); var ground = lerp(c.g0, p1.y, e); V.y = ground + ext + hop; c.low = hop; c.m.matrix.compose(V, Q, ONE); c.m.matrixWorldNeedsUpdate = true; return V;
    }
    function gap(a, b) { var x = (a - b) % L; return x > L / 2 ? x - L : x < -L / 2 ? x + L : x; }
    function near() { var q = H.pos(s, d), m = H.me(); return clamp(1 - Math.hypot(m.x - q.x, m.z - q.z) / 190, 0, 1); }
    function spark(x, y, z, n, vs) { var q = H.pos(s, 0); H.sparks(x, y, z, Math.sin(q.h) * vs, 2.4, Math.cos(q.h) * vs, n, y - .1, 10); }
    function boxesNow() {
      boxes.length = 0; if (mode === "off") return;
      var lie = clamp(-roll / 1.5, 0, 1), off = lie * 2.95; boxes.push({ s: s - off * Math.sin(yaw), d: d - off * Math.cos(yaw), yaw: yaw, hl: 7.1, hw: lerp(1.3, 1.95, lie), heavy: true });
      cargo.forEach(function (c) { if (c.loose && c.low < 1.6) boxes.push({ s: c.sn, d: c.dn, yaw: c.yn, hl: CL / 2, hw: Math.abs(Math.cos(c.roll1)) > .5 ? CW / 2 : CH / 2, c: c }); });
    }
    function reset() { mode = "off"; warned = false; sway = roll = yaw = 0; T0 = 0; last = -9; sent = {}; cargo.forEach(function (c) { c.loose = c.down = c.done = false; c.vs0 = c.vd0 = c.vy0 = 0; c.vs = c.vd = c.vy = 0; c.low = 9; }); cones.forEach(function (c) { c.hit = false; }); led.map = boards[0]; arrows.forEach(function (a) { a.material.opacity = 0; }); showCones(false); visible(false); boxes.length = 0; list.length = 0; }
    function visible(on) { G.visible = shade.visible = on; cargo.forEach(function (c) { c.m.visible = on; }); }
    function showCones(on) { cones.forEach(function (c, i) { if (on && !c.hit) frame(c.s, c.d, 0, M); else M.makeScale(0, 0, 0); coneM.setMatrixAt(i, M); coneL.setMatrixAt(i, M); }); coneM.instanceMatrix.needsUpdate = coneL.instanceMatrix.needsUpdate = true; coneM.visible = coneL.visible = on; }
    function drive0(at, side, speed) { mode = "fahrt"; s = at; d = side; v = speed; yaw = roll = sway = 0; visible(true); place(); }
    function trip() { mode = "kippt"; T0 = 0; sTrip = s; dTrip = d; H.sound("kipp", near()); H.fx("reifen", near()); }
    function step(h, racing) {
      /* z = Auto, das den Unfall auslöst: offline das eigene, online das führende. So kippt der Zug bei allen zugleich. */
      clock += h; var m = H.me(), z = H.lead ? H.lead() : m, solo = z === m; if (!racing || !m) { if (mode !== "off") reset(); blink(h, false); return; }
      var mine = m.s - OFF - (K.reverse ? L : 0), here = z.s - OFF - (K.reverse ? L : 0), lap = Math.floor(here / L), ms = here - lap * L, main = K.reverse ? (H.laps() > 1 ? 0 : 99) : Math.min(1, H.laps() - 1);
      if (lap < main) { /* Runde 1: ganz normaler Verkehr */
        if (mode === "off" && !K.reverse && ms > SHOW && ms < SHOW + 90) drive0(2440, 3.75, 17);
        if (mode === "fahrt" && gap(here, s) > 240 && (solo || gap(mine, s) > 120 || gap(mine, s) < -420)) { mode = "off"; visible(false); }
      } else if (lap === main && !sent.done) {
        if (mode === "fahrt" && !sent.start && ms > 200) { mode = "off"; visible(false); }
        if (!sent.start && ms > SHOW) { sent.start = true; drive0(2478, 1.2, 15); }
        if (!warned && ms > WARN - (K.reverse ? 95 : 34)) { warned = true; led.map = boards[1]; if (solo || Math.abs(gap(mine, s)) < 330) { sent["n" + Math.floor(mine / L)] = true; H.talk("ACHTUNG, LADUNG!", "LKW SCHWANKT · RECHTS VORBEI", 2.6); H.sound("alarm", 1); } }
        if (mode === "fahrt" && sent.start) { sway = Math.min(1, sway + h * (warned ? .75 : .2)); v = clamp(z.v * .3, 12, 21); if (s > 2552) v *= clamp((2572 - s) / 20, .12, 1); if (ms > clamp(2562 - z.v * 2.35, 2390, 2440)) { sent.done = true; trip(); } }
      } else if (solo && warned && lap > main && !sent.third && ms > WARN - (K.reverse ? 95 : 60) && (!K.reverse || lap < H.laps() - 1)) { sent.third = true; H.talk("UNFALLSTELLE", "RECHTS VORBEI", 1.9); H.sound("alarm", .6); }
      if (!solo && warned) { /* Wer hinter dem Führenden ankommt, wird je Runde einmal gewarnt */
        var ml = Math.floor(mine / L), mm = mine - ml * L; if (ml >= main && !sent["n" + ml] && mm > WARN - (K.reverse ? 95 : 60) && mm < SITE && (!K.reverse || ml < H.laps() - 1)) { sent["n" + ml] = true; H.talk("UNFALLSTELLE", "RECHTS VORBEI", 1.9); H.sound("alarm", .6); }
      }
      if (mode === "fahrt") {
        s += v * h; var wob = Math.sin(clock * 2.7); if (sway) { d = lerp(d, -3.2 + wob * 1.1 * sway, 1 - Math.exp(-1.1 * h)); roll = -.075 * sway * Math.sin(clock * 2.7 + .9); yaw = -.05 * sway * Math.cos(clock * 2.7); }
        if (lap > main - 1 && sway > .4 && Math.random() < h * 14) { var w = H.pos(s - 5, d + 1.2 * (Math.random() < .5 ? -1 : 1)); H.smoke(w.x, w.y + .2, w.z, 0, .9, 0, .5, 2.6, .8, "reifen"); }
        place();
      } else if (mode === "kippt") fall(h);
      cargoStep(h); boxesNow(); traffic(m, lap >= main && warned);
      if (mode === "liegt" && lap > main && !sent.cones && ms < 1800) { sent.cones = true; led.map = boards[2]; showCones(true); }
      if (sent.cones) cones.forEach(function (c, i) { if (!c.hit && Math.abs(gap(mine, c.s)) < 2.1 && Math.abs(m.d - c.d) < 1.25) { c.hit = true; frame(c.s, c.d, 0, M); H.debris(M.elements[12], M.elements[13] + .5, M.elements[14], Math.sin(m.phi) * m.v * .7, 3, Math.cos(m.phi) * m.v * .7, 0xf0561c, 6, M.elements[13]); H.fx("kegel", 1); showCones(true); } });
      blink(h, warned);
      list.length = 0; if (mode === "fahrt") entry.forEach(function (e, i) { e.s = ((s + OFF + (i - 1) * 6.6) % L + L) % L; e.d = d; e.v = v; list.push(e); });
    }
    function fall(h) {
      var a = T0; T0 += h; var e = clamp(T0 / 2.15, 0, 1), o = 1 - (1 - e) * (1 - e); s = lerp(sTrip, SITE, o); d = lerp(dTrip, -4.9, ss(0, .75, e)); yaw = lerp(-.05, .2, ss(0, 1, e)) - .16 * Math.sin(PI * clamp(e * 1.6, 0, 1));
      var tip = Math.pow(clamp((T0 - .1) / .9, 0, 1), 2.3); roll = -PI / 2 * tip; if (T0 > 1) roll += .075 * Math.exp(-(T0 - 1) * 5) * Math.abs(Math.sin((T0 - 1) * 11)); place(); var k = near();
      if (a < 1 && T0 >= 1) { H.sound("wrack", k); H.shake(.62 * k, .5 * k); for (var i = 0; i < 16; i++) { var w = H.pos(s - 6 + Math.random() * 13, d - 1.6 - Math.random() * 3.4); H.smoke(w.x, w.y + .3, w.z, (Math.random() - .5) * 7, 1.6 + Math.random() * 2, (Math.random() - .5) * 7, 1.6, 6.5, 1.7, "staub"); } w = H.pos(s + 5, d - 3); H.debris(w.x, w.y + 1, w.z, 0, 3, 0, 0xbfd6e4, 12, w.y, "glass"); }
      if (T0 > 1 && T0 < 2.2) for (i = 0; i < 2; i++) { w = H.pos(s - 6 + Math.random() * 13, d - 1.2 - Math.random() * 3); spark(w.x, w.y + .15, w.z, 5, 12 * (1 - e) + 3); }
      cargo.forEach(function (c) { if (!c.loose && T0 >= c.t0) { c.loose = true; c.m.matrix.decompose(c.p0, c.q0, V); var q = H.pos(s + c.z, d); c.g0 = q.y; c.sa = s + c.z; c.da = d; N.makeRotationFromQuaternion(c.q0); var r = N.elements; c.h0 = Math.max(0, c.p0.y - c.g0 - (Math.abs(r[1]) * CW / 2 + Math.abs(r[5]) * CH / 2 + Math.abs(r[9]) * CL / 2)); } });
      if (T0 >= 2.5) { mode = "liegt"; s = SITE; }
    }
    function cargoStep(h) {
      cargo.forEach(function (c) {
        if (!c.loose) return;
        if (mode === "kippt" || !c.done) {
          var fly = c.t1 - c.t0, t = T0 - c.t0, slide = clamp(t / (fly + .75), 0, 1), hop = t < fly ? c.h0 * (1 - (t / fly) * (t / fly)) : .5 * Math.max(0, Math.sin((t - fly) / .32 * PI)) * (t - fly < .32 ? 1 : 0);
          var p = rest(c, slide, hop), e = 1 - (1 - slide) * (1 - slide); c.sn = lerp(c.sa, c.s1, e); c.dn = lerp(c.da, c.d1, e); c.yn = c.yaw1 * e;
          if (!c.down && t >= fly) { c.down = true; var k = near(); H.sound("container", k, c.d1 < -6 ? -.4 : 0); H.shake(.5 * k, .35 * k); spark(p.x, p.y - 1, p.z, 18, 9); for (var i = 0; i < 7; i++) H.smoke(p.x + (Math.random() - .5) * 5, p.y - .8, p.z + (Math.random() - .5) * 5, (Math.random() - .5) * 8, 1.2 + Math.random(), (Math.random() - .5) * 8, 1.1, 4.6, 1.3, "staub"); H.debris(p.x, p.y, p.z, 0, 2, 0, c.col, 7, p.y - 1.2, "metal"); }
          if (c.down && slide < .95) spark(p.x, p.y - 1.15, p.z, 2, 6);
          if (slide >= 1) c.done = true;
        }
        if (c.vs || c.vd || c.vy) { /* vom Spieler angeschoben: rutscht ein Stück, bleibt aber links der freien Spur */
          c.vs0 += c.vs * h; c.vd0 += c.vd * h; c.vy0 += c.vy * h; if (c.d1 + c.vd0 > -2.2) { c.vd0 = -2.2 - c.d1; c.vd = 0; } var f = Math.exp(-3.2 * h); c.vs *= f; c.vd *= f; c.vy *= f; if (Math.abs(c.vs) + Math.abs(c.vd) < .15) c.vs = c.vd = c.vy = 0; var pp = rest(c, 1, 0); c.sn = c.s1 + c.vs0; c.dn = c.d1 + c.vd0; c.yn = c.yaw1 + c.vy0; if (c.vs > 2) spark(pp.x, pp.y - 1.15, pp.z, 2, 8);
        }
      });
    }
    function traffic(m, on) { if (!on) return; var cars = H.cars(); for (var i = 0; i < cars.length; i++) { var c = cars[i], r = gap(c.s - OFF, SITE); if (c.hit > 0 || r < -215 || r > 150) continue; var far = Math.abs(gap(c.s, m.s)); if (far > 165 && !(H.guest && H.guest())) { c.s = ((m.s + L * .5 + i * 17) % L + L) % L; H.setCar(c, null); } else if (c.dir < 0) { if (r > 30) c.s = ((SITE + OFF + 150) % L + L) % L; H.setCar(c, -10.5); } else if (r > -150) H.setCar(c, 11); } }
    function blink(h, on) { var p = (clock * 1.7) % 1, a = on && p < .16 || on && p > .3 && p < .46; lampM.color.setRGB(a ? 7 : .5, a ? 3.4 : .22, a ? .5 : .05); halo.material.opacity = a ? .85 : 0; var k = on && mode !== "off";
      arrows.forEach(function (m, i) { var w = k ? .34 + .66 * Math.pow(Math.max(0, Math.cos((clock * 1.5 - i / 7) * PI * 2)), 3) : 0; m.material.opacity += (w - m.material.opacity) * Math.min(1, h * 12); m.visible = m.material.opacity > .01; });
      var hz = (clock * 1.35) % 1 < .5; flashM.opacity = hz && on ? .95 : 0; truck.amber.material.color.setRGB(hz && on ? 7 : .8, hz && on ? 3 : .34, .1); coneL.material.color.setRGB(a ? 7 : .7, a ? 3 : .3, .15); }
    /* Zusammenstoß des Spielers: kostet Tempo, danach geht es rechts weiter */
    function resolve(h) {
      var m = H.me(); if (!boxes.length || m.sc || m.crash || m.y > at0(m.s, m.d).y + 2.4) return; last += h; var mine = m.s - OFF;
      for (var i = 0; i < boxes.length; i++) { var b = boxes[i], g0 = gap(mine, ((b.s % L) + L) % L); if (Math.abs(g0) > 12) continue; var ca = Math.cos(b.yaw), sa = Math.sin(b.yaw);
        for (var k = -1; k <= 1; k += 2) { var ds = gap(m.s - OFF, ((b.s % L) + L) % L) + k * 1.2, dd = m.d - b.d, lx = ds * ca - dd * sa, ly = ds * sa + dd * ca, qx = clamp(lx, -b.hl, b.hl), qy = clamp(ly, -b.hw, b.hw), ex = lx - qx, ey = ly - qy, dist = Math.hypot(ex, ey), rad = .98, nx, ny, pen; if (dist >= rad) continue;
          if (dist > 1e-4) { nx = ex / dist; ny = ey / dist; pen = rad - dist; } else { var px = b.hl - Math.abs(lx), py = b.hw - Math.abs(ly); if (px < py) { nx = Math.sign(lx) || -1; ny = 0; pen = px + rad; } else { nx = 0; ny = Math.sign(ly) || 1; pen = py + rad; } }
          var ns = nx * ca + ny * sa, nd = -nx * sa + ny * ca; H.shove(m, ns * pen, nd * pen); var head = Math.max(0, -ns), rel = m.v * head;
          if (last > .35 && (rel > 5 || m.v > 14)) { last = 0; var before = m.v, side = nd >= 0 ? 1 : -1; m.v = Math.max(Math.min(before, 13), before * (1 - clamp(.05 + .5 * head, .05, b.heavy ? .62 : .48))); H.hit(m, side, before, head, b.heavy); if (b.c && b.c.done !== undefined) { b.c.vs += before * .34 * (.3 + head); b.c.vd += -nd * before * .1; b.c.vy += (nd >= 0 ? -1 : 1) * .5 * head; } }
          else if (last > .05) H.scrape(.5);
          H.steer(m, h, head); } }
    }
    /* Gegner: freie Spur rechts, früh einordnen */
    function aim(c, local, tgt) { if (!warned || c.sc) return tgt; var r = gap(local - OFF, SITE); if (r < -210 || r > 45) return tgt; var lane = 4.6 + (c.id % 3) * 2.7; return lerp(tgt, Math.max(tgt, lane), ss(-210, -120, r)); }
    function keep(c, local) { if (!warned || c.sc) return; var r = gap(local - OFF, SITE); if (r > -48 && r < 34 && c.d < 2.3) { c.d = Math.min(2.3, c.d + .12); if (c.lv < 0) c.lv = 0; } }
    /* Unfallstelle belegt die linke Seite: Wiedereinstieg nach einem Takedown nur rechts davon */
    function blocked(local) { var r = gap(local - OFF, SITE); return warned && r > -62 && r < 40; }
    reset();
    return { blocked: blocked, step: step, resolve: resolve, reset: reset, aim: aim, keep: keep, list: list, casters: [truck.body].concat(cargo.map(function (c) { return c.m; })), boxes: boxes, get state() { return { mode: mode, s: s, d: d, t: T0, roll: roll, warned: warned, cones: !!sent.cones, boxes: boxes.map(function (b) { return [b.s.toFixed(1), b.d.toFixed(2), b.yaw.toFixed(2)]; }) }; } };
  }

  return { Caster: Caster, silU: SIL_U, silHead: SIL_HEAD, silBody: SIL_BODY, Schwaden: Schwaden, Nebel: Nebel, concrete: concrete, crash: crash };
})();
