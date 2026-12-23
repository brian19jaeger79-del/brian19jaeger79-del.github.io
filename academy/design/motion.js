/* Lerngalaxie Academy – bewegte Illustrationen (Himmel oben, Planetenoberfläche unten)
   Himmel: Planet mit Ring schwebt leicht, die Wolkenbänder des Planeten drehen sich langsam, der Astronaut schwebt.
   Landschaft: Windräder drehen sich, Gräser wiegen sich im Wind.
   - Die ursprünglichen Bilder (sky.webp / surface.webp) stehen als Hintergrund der Zeichenflächen da:
     beim Laden, bei „Bewegung reduzieren“ und falls etwas nicht lädt, sieht man einfach das Standbild.
   - Gezeichnet wird nur, solange die Fläche sichtbar und der Tab aktiv ist (max. 30 Bilder/s).
   - Gekaufte Welten und Outfits (look.js) ersetzen Bild und Astronaut; die Bewegung der Welten zeichnet worlds.js auf eine
     eigene Fläche direkt unter dieser hier (ohne WebGL2 oder bei „Bewegung reduzieren“ bleibt das Standbild).
   - Alle Ebenen liegen auf einer gemeinsamen Zeichenfläche von 2172 × 724 px (Koordinaten ab links oben). */
(function () {
  "use strict";
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const skyCv = document.getElementById("skyArt"), landCv = document.getElementById("landArt");
  if (!skyCv || !landCv || !window.requestAnimationFrame) return;
  const BASE = "/academy/design/art/motion/", W = 2172, H = 724;
  /* Zuschnitte der Ebenen [links, oben, rechts, unten] in Pixeln der Zeichenfläche */
  const BOX = { "ring-back": [975, 14, 2172, 459], planet: [1282, 18, 1949, 625], "ring-front": [957, 74, 2172, 513], astronaut: [1295, 130, 1991, 639],
    "rotor-01": [22, 241, 65, 272], "rotor-02": [72, 204, 121, 267], "rotor-03": [155, 204, 212, 271], "rotor-04": [339, 260, 380, 298], "rotor-05": [389, 267, 443, 310],
    "grass-1": [0, 363, 500, 660], "grass-2": [1076, 568, 1282, 724], "grass-3": [1278, 572, 1562, 724], "grass-4": [1558, 435, 2041, 724] };
  /* Windräder: Nabe x, y und Sekunden pro Umdrehung */
  const ROTORS = [[46.6, 259.2, 15], [89.9, 238.4, 11.8], [185.9, 241, 13.4], [358.7, 281.9, 16.9], [412.1, 291.7, 14.2]];
  /* Grasgruppen: Bodenlinie (Anker), um die sich die Halme neigen */
  const GRASS_BASE = [616, 724, 724, 724];
  /* Planetenkugel (Ellipse) und Neigung der Wolkenbänder */
  const PG = { cx: 1615.5, cy: 322, rx: 330.5, ry: 300, tilt: -15 * Math.PI / 180, turn: 160 /* Sekunden pro Umdrehung */, intro: 6 /* Sekunden Überblendung */ };
  const WIND = 0.9;

  const LK = window.ACA_LOOK, look = () => LK ? LK.now : { w: "", o: "" }, custom = () => { const l = look(); return !!(l.w || l.o); };
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  function star(c, x, y, r, a, col) { c.globalAlpha = Math.max(0, a); c.fillStyle = col || "#fff"; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .16 : r, w = i * Math.PI / 4; c.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } c.fill(); }
  /* Funkeln auf besonderen Outfits: Punkte auf der Zeichenfläche */
  const SHINE = { gold: ["#fff6c8", 11], silber: ["#ffffff", 6], ritter: ["#ffffff", 6], galaxie: ["#e6d2ff", 9] };
  const SPOTS = [[1810, 160], [1905, 255], [1850, 340], [1770, 330], [1690, 395], [1560, 370], [1480, 420], [1400, 555], [1335, 505], [1940, 370], [1620, 290], [1720, 480]];
  function shine(c, o, t, dx, dy) { const q = SHINE[o]; if (!q) return; for (let i = 0; i < q[1]; i++) { const p = SPOTS[i]; star(c, p[0] + dx, p[1] + dy, 15 + rnd(i, 3) * 9, Math.pow(Math.max(0, Math.sin(t * (.9 + rnd(i, 4) * .5) + i * 1.9)), 6), q[0]); } c.globalAlpha = 1; }
  /* Outfits: Bild 877 × 585, so gelegt, dass Kopf und Schuhe genau auf dem ursprünglichen Astronauten liegen */
  const FIT = [1204, 77, 877, 585];

  const load = (n) => new Promise((ok, no) => { const im = new Image(); im.decoding = "async"; im.onload = () => ok(im); im.onerror = () => no(n); im.src = (n.charAt(1) === "-" ? "/academy/design/art/shop/" : BASE) + n + ".webp"; });
  const dprMax = () => Math.min(window.devicePixelRatio || 1, 1.5);

  /* Größe der Zeichenfläche passend zur Anzeige (nicht größer als nötig, nie größer als das Original) */
  function fitCanvas(cv) {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return 0;
    const cover = getComputedStyle(cv).objectFit === "cover";
    const shownW = cover ? Math.max(r.width, r.height * W / H) : r.width;
    const k = Math.max(0.2, Math.min(1, shownW * dprMax() / W));
    const w = Math.round(W * k), h = Math.round(H * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return k;
  }

  /* ---------- Planet: Wolkenbänder als Kugel drehen ---------- */
  function Planet(img, map, light) {
    const b = BOX.planet, bw = b[2] - b[0], bh = b[3] - b[1];
    const tex = document.createElement("canvas"); tex.width = map.naturalWidth; tex.height = map.naturalHeight;
    const tctx = tex.getContext("2d"); tctx.drawImage(map, 0, 0);
    const T = tctx.getImageData(0, 0, tex.width, tex.height).data, TW = tex.width, TH = tex.height;
    const out = document.createElement("canvas"), octx = out.getContext("2d");
    let k = 0, n = 0, idx, lonX, rowY, wLimb, shade, pr, pg, pb, pa, imgData;
    function build(scale) {
      k = scale; const w = Math.max(1, Math.round(bw * k)), h = Math.max(1, Math.round(bh * k));
      out.width = w; out.height = h;
      const tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h; const c = tmp.getContext("2d");
      c.drawImage(img, 0, 0, w, h); const P = c.getImageData(0, 0, w, h).data;
      c.clearRect(0, 0, w, h); c.drawImage(light, 0, 0, w, h); const L = c.getImageData(0, 0, w, h).data;
      const cos = Math.cos(PG.tilt), sin = Math.sin(PG.tilt), list = [];
      const tmpLon = [], tmpRow = [], tmpW = [], tmpS = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (P[i * 4 + 3] === 0) continue;
        const X = b[0] + (x + 0.5) / k, Y = b[1] + (y + 0.5) / k;
        const nx = (X - PG.cx) / PG.rx, ny = (Y - PG.cy) / PG.ry, r2 = nx * nx + ny * ny;
        list.push(i);
        if (r2 >= 1) { tmpLon.push(0); tmpRow.push(0); tmpW.push(1); tmpS.push(0); continue; }
        const z = Math.sqrt(1 - r2), u = cos * nx + sin * ny, v = -sin * nx + cos * ny;
        const lat = Math.asin(Math.max(-1, Math.min(1, v))), lon = Math.atan2(u, z);
        let wl = (Math.sqrt(r2) - 0.72) / 0.26; wl = wl < 0 ? 0 : wl > 1 ? 1 : wl; wl = wl * wl * (3 - 2 * wl);
        tmpLon.push(((lon / (2 * Math.PI)) * TW + TW) % TW);
        tmpRow.push(Math.min(TH - 1, Math.max(0, Math.round((lat / Math.PI + 0.5) * (TH - 1)))) * TW);
        tmpW.push(wl); tmpS.push(L[i * 4] / 255 * 1.6);
      }
      n = list.length; idx = Int32Array.from(list); lonX = Float32Array.from(tmpLon); rowY = Int32Array.from(tmpRow);
      wLimb = Float32Array.from(tmpW); shade = Float32Array.from(tmpS);
      pr = new Uint8Array(n); pg = new Uint8Array(n); pb = new Uint8Array(n); pa = new Uint8Array(n);
      for (let j = 0; j < n; j++) { const q = idx[j] * 4; pr[j] = P[q]; pg[j] = P[q + 1]; pb[j] = P[q + 2]; pa[j] = P[q + 3]; }
      imgData = octx.createImageData(w, h);
    }
    function render(t) {
      const D = imgData.data, off = (t / PG.turn) * TW, intro = Math.max(0, 1 - t / PG.intro), fade = intro * intro * (3 - 2 * intro);
      for (let j = 0; j < n; j++) {
        const q = idx[j] * 4, s = shade[j];
        let w = wLimb[j]; if (fade > w) w = fade;
        const tq = (rowY[j] + ((lonX[j] + off) | 0) % TW) * 4, a = 1 - w;
        D[q] = (T[tq] * s) * a + pr[j] * w; D[q + 1] = (T[tq + 1] * s) * a + pg[j] * w; D[q + 2] = (T[tq + 2] * s) * a + pb[j] * w; D[q + 3] = pa[j];
      }
      octx.putImageData(imgData, 0, 0);
    }
    return { canvas: out, box: b, build, render, get k() { return k; } };
  }

  /* worlds.js wird erst geholt, wenn wirklich eine gekaufte Welt zu sehen ist */
  let wjs = null, noGL = false;
  const worldsJs = () => wjs || (wjs = new Promise((ok, no) => {
    if (!window.WebGL2RenderingContext) { noGL = true; return no("kein WebGL2"); }
    const s = document.createElement("script"); s.src = "/academy/design/worlds.js?v=1"; s.onload = () => ok(window.ACA_WORLDS); s.onerror = () => { wjs = null; no("worlds.js"); }; document.head.appendChild(s); }));

  /* Welten mit eigener Datei (Canvas 2D, brauchen kein WebGL) */
  const OWN = { schlacht: ["/academy/design/schlacht.js?v=2", "ACA_SCHLACHT"] }, own = {};
  const engine = (w) => !OWN[w] ? worldsJs() : own[w] || (own[w] = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = OWN[w][0]; s.onload = () => ok(window[OWN[w][1]]); s.onerror = () => { own[w] = null; no(OWN[w][0]); }; document.head.appendChild(s); }));

  /* ---------- eine bewegte Fläche ---------- */
  function Scene(cv, part, names, draw, prepare) {
    const ctx = cv.getContext("2d");
    const S = { im: null, k: 0, ready: false, visible: false, t: 0, wind: 0, last: 0, raf: 0, shown: false, prep: prepare };
    S.resize = () => { if (!S.ready || RM.matches && !custom()) return; const k = fitCanvas(cv); if (!k) return; if (k !== S.k) { S.k = k; S.wiped = false; if (S.prep) S.prep(k); } paint(); };
    /* bewegte Welt: eigene Zeichenfläche mit denselben Klassen (gleicher Zuschnitt, gleiche Maske) direkt unter dieser */
    function drop() { S.glFor = ""; S.wiped = false; if (S.gl) { S.gl.close(); S.gl = null; cv.classList.remove("over"); } }
    function world() {
      const w = S.look.w; if (S.glFor === w) return; drop(); if (!w || RM.matches || noGL && !OWN[w]) return; S.glFor = w;
      engine(w).then((A) => S.glFor === w ? A.open(w, part, S.im["w-" + w + "-" + part]) : null).then((g) => {
        if (!g) return; if (S.glFor !== w || S.gl) return g.close();
        S.gl = g; g.canvas.className = cv.className; g.canvas.setAttribute("aria-hidden", "true"); paint(); cv.before(g.canvas); cv.classList.add("over"); S.kick();
      }).catch((e) => { console.warn("Bewegte Welt nicht verfügbar, Standbild bleibt.", e); });
    }
    function paint() {
      if (S.gl && S.gl.lost) { drop(); S.lost = (S.lost || 0) + 1; if (S.lost < 3) world(); }
      if (S.gl) { S.gl.size(S.k * W); S.gl.draw(S.t); }
      ctx.setTransform(S.k, 0, 0, S.k, 0, 0); draw(ctx, S); if (!S.shown) { S.shown = true; cv.classList.add("live"); } }
    function frame(now) {
      S.raf = 0; if (!S.run()) return;
      if (!S.last || now - S.last >= 1000 / 31) { const dt = S.last ? Math.min(0.075, (now - S.last) / 1000) : 0; S.t += dt; S.wind += dt * WIND; S.last = now; paint(); }
      S.raf = requestAnimationFrame(frame);
    }
    S.run = () => S.ready && S.visible && !document.hidden && !RM.matches;
    S.kick = () => { if (S.run() && !S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); } };
    /* lädt, was gerade gebraucht wird; das alte Bild bleibt stehen, bis das neue da ist */
    S.im = {}; S.look = { w: "", o: "" };
    S.load = () => {
      const l = look(), key = l.w + "/" + l.o; if (S.want === key) return; S.want = key;
      const need = names(l).filter((n) => !S.im[n]);
      Promise.all(need.map(load)).then((arr) => { need.forEach((n, i) => { S.im[n] = arr[i]; }); if (S.want !== key) return; S.look = l; S.ready = true; S.k = 0; if (S.glFor !== l.w) drop(); S.resize(); S.kick(); world(); }).catch(() => { if (S.want === key) S.want = ""; });
    };
    S.world = world;
    S.change = () => { if (S.visible && (!RM.matches || custom())) S.load(); else { S.want = ""; if (RM.matches) still(cv); } };
    new IntersectionObserver((es) => { es.forEach((e) => { S.visible = e.isIntersecting; if (S.visible && (!RM.matches || custom())) S.load(); S.kick(); }); }, { rootMargin: "300px 0px" }).observe(cv);
    return S;
  }

  /* Himmel: Hintergrund → Ring hinten → Planet → Ring vorn → Astronaut */
  let planet = null;
  const STD = ["sky-bg", "ring-back", "planet", "ring-front", "planet-map", "planet-light"];
  const still = (cv) => { const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); };
  const sky = Scene(skyCv, "himmel", (l) => (l.w ? ["w-" + l.w + "-himmel"] : STD).concat(l.o ? "o-" + l.o : "astronaut"), (c, S) => {
    const im = S.im, t = S.t, drift = 3 * Math.sin(t * 0.49);
    const put = (n, dx, dy) => { const b = BOX[n]; c.drawImage(im[n], b[0] + dx, b[1] + dy, b[2] - b[0], b[3] - b[1]); };
    const L = S.look, ax = 1.6 * Math.sin(0.63 * t), ay = drift + 4 * Math.sin(0.93 * t);
    const crew = () => { if (!L.o) return put("astronaut", ax, ay); c.drawImage(im["o-" + L.o], FIT[0] + ax, FIT[1] + ay, FIT[2], FIT[3]); shine(c, L.o, t, ax, ay); };
    if (L.w) {
      const X = LK.WORLDS[L.w]; if (S.gl) c.clearRect(0, 0, W, H); else c.drawImage(im["w-" + L.w + "-himmel"], 0, 0, W, H);
      /* ruhiger Schleier hinter der Schrift */
      const v = c.createLinearGradient(0, 0, W * .56, 0); v.addColorStop(0, `rgba(${X.veil},.46)`); v.addColorStop(.6, `rgba(${X.veil},.34)`); v.addColorStop(1, `rgba(${X.veil},0)`); c.fillStyle = v; c.fillRect(0, 0, W * .56, H);
      crew(); return;
    }
    c.drawImage(im["sky-bg"], 0, 0, W, H);
    put("ring-back", 0, drift);
    if (planet) { if (!S.pf || S.t - S.pf >= 1 / 16 || S.t < S.pf) { planet.render(t); S.pf = S.t; } const b = planet.box; c.drawImage(planet.canvas, b[0], b[1] + drift, b[2] - b[0], b[3] - b[1]); }
    else put("planet", 0, drift);
    put("ring-front", 0, drift);
    crew();
  }, (k) => {
    if (sky.look.w) return;
    try { if (!planet) planet = Planet(sky.im.planet, sky.im["planet-map"], sky.im["planet-light"]); planet.build(k); sky.pf = -1; }
    catch (e) { planet = null; } /* falls der Browser keine Pixel lesen darf: Planet schwebt nur */
  });

  /* Landschaft: Hintergrund mit Masten → Rotoren → Gräser */
  const land = Scene(landCv, "land", (l) => l.w ? ["w-" + l.w + "-land"] : ["surface-bg", "rotor-01", "rotor-02", "rotor-03", "rotor-04", "rotor-05", "grass-1", "grass-2", "grass-3", "grass-4"], (c, S) => {
    const im = S.im, w = S.wind, k = S.k;
    if (S.look.w) { if (S.gl) { if (!S.wiped) c.clearRect(0, 0, W, H); S.wiped = true; } else c.drawImage(im["w-" + S.look.w + "-land"], 0, 0, W, H); return; }
    c.drawImage(im["surface-bg"], 0, 0, W, H);
    ROTORS.forEach(([x, y, period], i) => {
      const n = "rotor-0" + (i + 1), b = BOX[n];
      c.setTransform(k, 0, 0, k, 0, 0); c.translate(x, y); c.rotate(2 * Math.PI * w / period);
      c.drawImage(im[n], b[0] - x, b[1] - y, b[2] - b[0], b[3] - b[1]);
    });
    /* die Spitzen schwingen weiter als die am Boden verankerten Halme; die mittleren Gruppen gemeinsam */
    const gust = Math.sin(w * 1.83) * 0.72 + Math.sin(w * 3.35) * 0.19 + Math.sin(w * 0.79) * 0.35;
    for (let i = 0; i < 4; i++) {
      const n = "grass-" + (i + 1), b = BOX[n], base = GRASS_BASE[i];
      const wave = i === 0 ? 0.75 * Math.sin(w * 1.7) + 0.23 * Math.sin(w * 3.15) + 0.25 * Math.sin(w * 0.72) : gust + 0.055 * Math.sin(w * (i * 0.15 + 1.1));
      const shear = WIND * (i === 0 ? 0.025 : 0.023) * wave;
      c.setTransform(k, 0, 0, k, 0, 0); c.transform(1, 0, -shear, 1, base * shear, 0);
      c.drawImage(im[n], b[0], b[1], b[2] - b[0], b[3] - b[1]);
    }
    c.setTransform(k, 0, 0, k, 0, 0);
  });

  let rq = 0;
  addEventListener("resize", () => { clearTimeout(rq); rq = setTimeout(() => { sky.resize(); land.resize(); }, 150); });
  document.addEventListener("visibilitychange", () => { sky.kick(); land.kick(); });
  /* „Bewegung reduzieren“ eingeschaltet: Standbild (Original) zeigen */
  const onRM = () => {
    if (RM.matches) { [skyCv, landCv].forEach(still); if (custom()) { sky.change(); land.change(); sky.resize(); land.resize(); } }
    else { sky.k = land.k = 0; sky.resize(); land.resize(); sky.world(); land.world(); sky.kick(); land.kick(); }
  };
  addEventListener("acalook", () => { sky.change(); land.change(); });
  if (RM.addEventListener) RM.addEventListener("change", onRM); else if (RM.addListener) RM.addListener(onRM);
})();
