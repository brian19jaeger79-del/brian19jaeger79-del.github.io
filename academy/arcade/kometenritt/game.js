/* Kometenritt – der kleine Komet Juno fliegt durch eine Kristallschlucht. Halten = steigen, loslassen = sinken.
   Fünf Splitter ergeben ein Schutzschild, das einen Stoß abfängt. Alle WL Einheiten beginnt eine neue Welt (Liste WORLDS).
   Bilder: art/<welt>/ (Wand, Berge, Kristalle), Himmel aus design/art. Juno und Schweif stammen aus design/art/arcade-kometenritt.webp.
   TEMPO: Alles Aufwendige wird einmal vorgezeichnet – die Schlucht in Teilstücken (chunk), Himmel und Berge je Welt (layer),
   Figuren in Bildschirmgröße (spr). Pro Bild wird nur noch kopiert. Bitte keine Masken/Verläufe in draw() ergänzen.
   TESTEN: Lehrkräfte und Demo-Test können mit ?welt=3 direkt in einer Welt starten. */
(function () {
  var W = 900, H = 600, X, P, items, spikes, tail, d, speed, hold = 0, shield, bits, safe, t = 0, sx, seed;
  var ART = "/academy/arcade/kometenritt/art/", DA = "/academy/design/art/", I = {}, PX = 263, PY = 83, WL = 6500;
  /* sky: Himmel · veil: Schleier davor, damit Hindernisse gut zu sehen sind · f: wo der Planet im Himmelsbild sitzt (0–1) · line/rim/snow: Kanten der Schlucht · base/shade: Fels · mist: Nebel · bit: was durch die Luft schwebt */
  var WORLDS = [
    { id: "eis", name: "Kristallschlucht", sky: "motion/sky-bg", f: .8, line: "#1f6a8c", rim: "#d5f6fccc", snow: "#f7fdfff2", base: "#5c93c8", shade: "36,80,143", mist: "230,238,251", bit: "snow", up: 0 },
    { id: "dschungel", veil: "#cfe0a440", name: "Dschungelplanet", sky: "shop/w-dschungel-himmel", f: .74, line: "#0f4a3a", rim: "#c9efa8cc", snow: "#a6dc74f2", base: "#4f8a62", shade: "18,58,48", mist: "233,226,174", bit: "fly", up: 60 },
    { id: "kirsch", veil: "#fde4ec4d", name: "Kirschblütental", sky: "shop/w-kirsch-himmel", f: .74, line: "#8a2f5e", rim: "#ffe3efcc", snow: "#fff6faf2", base: "#c487b8", shade: "122,58,118", mist: "253,234,240", bit: "petal", up: 60 },
    { id: "wasser", veil: "#3aa6b833", name: "Unterwasserwelt", sky: "shop/w-unterwasser-himmel", f: .72, line: "#0c3a58", rim: "#b8fff4aa", snow: "#ffe9b8f2", base: "#2f8aa6", shade: "10,48,88", mist: "92,185,200", bit: "bubble", up: 70 },
    { id: "glut", veil: "#4a161c70", name: "Glutwelt", sky: "shop/w-glut-himmel", f: .74, line: "#2a0f14", rim: "#ffb45ccc", snow: "#ff9a3cf2", base: "#5f3640", shade: "32,12,22", mist: "180,90,68", bit: "ember", up: 70 },
    { id: "zucker", veil: "#f6ecff4d", name: "Süßigkeitenwelt", sky: "shop/w-zucker-himmel", f: .74, line: "#7a3a8c", rim: "#fff3fbcc", snow: "#fffdf4f2", base: "#dc98cc", shade: "140,76,152", mist: "251,230,246", bit: "candy", up: 70 },
    { id: "loch", veil: "#1a183466", name: "Schwarzes Loch", sky: "shop/w-loch-himmel", f: .74, line: "#0d0d20", rim: "#ffd88acc", snow: "#ffcf70f2", base: "#3a3e62", shade: "10,10,26", mist: "34,31,58", bit: "star", up: 70 }];
  function load(k, u, w) { if (k in I) return; I[k] = null; var i = new Image(); i.onload = function () { I[k] = i; if (w) for (var n in chunks) if (chunks[n].ws.indexOf(w) >= 0) chunks[n].old = true; }; i.onerror = function () { delete I[k]; }; i.src = u; }
  function need(n) { var w = WORLDS[n % WORLDS.length]; if (w.asked) return; w.asked = 1; load(w.id + "/sky", DA + w.sky + ".webp"); ["wand", "kristall-1", "kristall-2", "kristall-3", "kristall-4", "kristall-5"].forEach(function (x) { load(w.id + "/" + x, ART + w.id + "/" + x + ".webp?v=1", w.id); }); ["berge-fern", "berge-nah"].forEach(function (x) { load(w.id + "/" + x, ART + w.id + "/" + x + ".webp?v=1"); }); }
  var chunks = {}, pool = [], layers = {}, sprites = {}, k = 0, kw = 0, kh = 0, CP, CU, flash = 0, banner = 0, world = 0;
  /* gewählter Komet: juno-<key>.webp, dazu passender Schweif und Funken [außen, innen] */
  var SK = window.ARC && ARC.worn().k || "", TC = { rosen: ["#ff8fc0", "#ffe3ef"], amethyst: ["#b58aff", "#efe2ff"], smaragd: ["#6fdc7a", "#ecffc4"], nacht: ["#5aaeff", "#dff2ff"] }[SK];
  load("juno", ART + "juno" + (SK ? "-" + SK : "") + ".webp?v=1"); load("schweif", ART + "schweif" + (TC ? "-" + SK : "") + ".webp?v=1"); load("splitter", ART + "splitter.webp?v=1"); if (!TC) TC = ["#ffb14a", "#fff0b0"]; load("planet", DA + "motion/planet.webp");
  var N = 262, A = 330, C = 392;
  function mid(x) { return H / 2 + Math.sin(x / 430 + seed) * 85 + Math.sin(x / 210 + seed * 2) * 26; }
  function gap(x) { return Math.max(250, 410 - x / 130); }
  function top(x) { return mid(x) - gap(x) / 2 + Math.sin(x / 47) * 7; }
  function bot(x) { return mid(x) + gap(x) / 2 + Math.sin(x / 53 + 2) * 7; }
  function reset(w, h) { W = w; H = h; seed = Math.random() * 6; d = 0; speed = 255; X = Math.min(230, W * .26); P = { y: mid(X), v: 0 }; items = []; spikes = []; tail = []; bits = []; shield = 0; safe = 0; hold = 0; flash = 0; banner = 0;
    var z = window.ARC && ARC.teacher && +(/[?&]welt=(\d+)/.exec(location.search) || [])[1]; if (z > 1) d = (z - 1) * WL - X - 420;
    world = Math.max(0, Math.floor((d + X) / WL)); need(world); if (!world) need(1); P.y = mid(d + X); sx = d + 1300; for (var n in chunks) drop(n); spawn(); }
  function spawn() { while (sx < d + W + 800) { var e = sx % WL; if (sx > WL / 2 && (e < 170 || e > WL - 230)) { sx += 200; continue; } var up = Math.random() < .5, g = gap(sx);
      spikes.push({ x: sx, up: up, h: g * (.2 + Math.random() * .17), w: 34 + Math.random() * 20, k: Math.random() });
      var m = sx + 190, n = 3; for (var i = 0; i < n; i++) items.push({ x: m + i * 48, y: mid(m + i * 48) + (up ? -1 : 1) * g * .17 }); sx += 440 + Math.random() * 190; } }
  function hit(wx, y, r) { if (y - r < top(wx) || y + r > bot(wx)) return true;
    return spikes.some(function (s) { var q = Math.abs(wx - s.x); if (q > s.w) return false; var l = s.h * (1 - q / s.w); return s.up ? y - r < top(s.x) + l : y + r > bot(s.x) - l; }); }
  function step(dt) { t += dt; speed = Math.min(500, speed + dt * 4.2); d += speed * dt; G.add(speed * dt / 40);
    P.v += (hold ? -1450 : 1250) * dt; P.v = Math.max(-370, Math.min(370, P.v)); P.y += P.v * dt; safe = Math.max(0, safe - dt); spawn(); flash = Math.max(0, flash - dt * 1.6); banner = Math.max(0, banner - dt);
    var wx = d + X, nw = Math.floor(wx / WL); if (nw > world) { world = nw; flash = 1; banner = 2.6; G.fx("shield"); burst(wx, P.y, "#fff6d0", 16); } if (wx > world * WL + 1200) need(world + 1);
    tail.unshift({ x: wx, y: P.y }); if (tail.length > 34) tail.pop();
    items = items.filter(function (i) { if (Math.hypot(i.x - wx, i.y - P.y) < 34) { G.add(5); G.fx("star"); burst(i.x, i.y, "#ffd66b", 6); if (shield < 5 && ++shield === 5) { G.fx("shield"); G.pop("Schild!", X, P.y - 46, /glut|loch|wasser|dschungel/.test(WORLDS[world % WORLDS.length].id) ? "#fff" : "#1c7c86"); } return false; } return i.x > d - 60; });
    spikes = spikes.filter(function (s) { return s.x > d - 100; });
    bits = bits.filter(function (b) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; });
    if (!safe && hit(wx, P.y, 13)) { burst(wx, P.y, "#ff9d6e", 22); if (shield >= 5) { shield = 0; safe = 1.5; G.fx("bump"); } else G.over(); }
    if (safe) { var a = top(wx) + 18, b = bot(wx) - 18; if (P.y < a) { P.y = a; P.v = 120; } if (P.y > b) { P.y = b; P.v = -120; } } }
  function burst(x, y, c, n) { while (n--) { var a = Math.random() * 6.3, v = 60 + Math.random() * 190; bits.push({ r: Math.random() * 6, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .4 + Math.random() * .5, c: c }); } }
  /* ---------- Vorzeichnen ---------- */
  function cvs(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function drop(n) { pool.push(chunks[n].c); delete chunks[n]; }
  /* Bildschirmgröße geändert: alles neu */
  function fresh(q) { k = q; kw = W; kh = H; chunks = {}; pool = []; layers = {}; sprites = {}; CP = Math.round(256 * k); CU = CP / k; }
  /* Bild einmal sauber auf Bildschirmgröße bringen */
  function spr(n, w, h) { if (!sprites[n]) { if (!I[n]) return null; var c = cvs(w * k, h * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(I[n], 0, 0, c.width, c.height); sprites[n] = c; } return sprites[n]; }
  function star(x, r) { x.beginPath(); for (var a = 0; a < 8; a++) { var q = a * Math.PI / 4, l = a % 2 ? r * .28 : r; x.lineTo(Math.sin(q) * l, -Math.cos(q) * l); } x.fill(); }
  function dot(key, r, paint) { if (!sprites[key]) { var c = cvs(r * 2 * k, r * 2 * k), x = c.getContext("2d"); x.setTransform(k, 0, 0, k, r * k, r * k); paint(x); sprites[key] = c; } return sprites[key]; }
  function spark(c, x, y, r, col) { c.drawImage(dot("s" + col, 12, function (q) { q.fillStyle = col; star(q, 12); }), x - r, y - r, r * 2, r * 2); }
  /* Kante der Schlucht: feste Punkte in der Welt mit kleinen Zacken */
  function edge(c, f, o) { for (var q = Math.floor(o / 26) - 2; q * 26 < o + CU + 60; q++) { var j = Math.sin(q * 127.1) * 43758.5; c.lineTo(q * 26 - o, f(q * 26) + (j - Math.floor(j) - .5) * 9); } }
  function wall(c, f, up, o, w) {
    var far = up ? -12 : H + 12, i = I[w.id + "/wand"], y; c.save(); c.beginPath(); c.moveTo(-90, far); edge(c, f, o); c.lineTo(CU + 90, far); c.closePath(); c.fillStyle = w.base; c.fill(); c.clip();
    if (i) for (var x = -(o % 512); x < CU; x += 512) for (y = up ? 0 : H - 384; up ? y < H * .75 : y > H * .25 - 384; y += up ? 384 : -384) c.drawImage(i, x, y, 512.5, 384.5);
    var g = c.createLinearGradient(0, up ? 0 : H, 0, up ? H * .42 : H * .58); g.addColorStop(0, "rgba(" + w.shade + ",.5)"); g.addColorStop(1, "rgba(" + w.shade + ",0)"); c.fillStyle = g; c.fillRect(0, up ? 0 : H * .5, CU, H * .5);
    c.lineJoin = "round"; [[64, .15], [34, .22], [up ? 13 : 20, 1]].forEach(function (l) { c.globalAlpha = l[1]; c.beginPath(); edge(c, f, o); c.lineWidth = l[0]; c.strokeStyle = up ? w.rim : w.snow; c.stroke(); });
    c.restore(); c.beginPath(); edge(c, f, o); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = w.line; c.stroke(); }
  /* Teilstück n der Schlucht mit Kristallen; an einer Weltgrenze werden beide Welten nebeneinander gezeichnet */
  function chunk(n) {
    var o = n * CU, h = chunks[n] || { c: pool.pop() || cvs(CP, H * k) }, c = h.x || (h.x = h.c.getContext("2d")), a = Math.max(0, Math.floor(o / WL)), b = Math.max(0, Math.floor((o + CU) / WL)); h.ws = []; h.old = false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, h.c.width, h.c.height); c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = "high";
    for (var m = a; m <= b; m++) { var w = WORLDS[m % WORLDS.length], l = m === a ? -1 : m * WL - o, r = m === b ? CU + 1 : (m + 1) * WL - o; h.ws.push(w.id); c.save(); c.beginPath(); c.rect(l, 0, r - l, H); c.clip();
      spikes.forEach(function (s) { var x = s.x - o; if (x < -80 || x > CU + 80) return; var e = s.up ? top(s.x) : bot(s.x), as = s.h / s.w / 2, i = I[w.id + "/kristall-" + (as < .95 ? 1 : as < 1.35 ? (s.k < .5 ? 2 : 3) : s.k < .5 ? 4 : 5)], z = s.w * 1.16;
        c.save(); c.translate(x, e); if (s.up) c.scale(1, -1); if (i) c.drawImage(i, -z, -s.h, z * 2, s.h + 14); else { c.fillStyle = w.rim; c.beginPath(); c.moveTo(-s.w, 14); c.lineTo(0, -s.h); c.lineTo(s.w, 14); c.fill(); } c.restore(); });
      wall(c, top, true, o, w); wall(c, bot, false, o, w); c.restore(); }
    chunks[n] = h; }
  /* Himmel und Berge einer Welt; baut höchstens ein Teil pro Aufruf */
  function prep(m) {
    var w = WORLDS[m % WORLDS.length], L = layers[w.id] || (layers[w.id] = {}), i, c, x, g;
    if (!L.sky && (i = I[w.id + "/sky"]) && (w.id !== "eis" || I.planet)) { var iw = Math.max(Math.min(H, 700) * 3, W + 200), ih = iw / 3, o = Math.max(0, Math.min(iw - W - 200, w.f * iw - W * .74));
      c = cvs((W + 200) * k, ih * k); x = c.getContext("2d", { alpha: false }); x.imageSmoothingQuality = "high"; x.setTransform(k, 0, 0, k, 0, 0); x.drawImage(i, -o, 0, iw, ih); if (w.veil) { x.fillStyle = w.veil; x.fillRect(0, 0, W + 200, ih); } if (w.id === "eis") { x.globalAlpha = .5; x.drawImage(I.planet, W * .72, ih / 2 - 150, 160, 146); } L.sky = c; L.y = (H - ih) / 2; return; }
    if (!L.fern && (i = I[w.id + "/berge-fern"])) { c = cvs(1095 * k, 260 * k); x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); L.fern = c; return; }
    if (!L.nah && (i = I[w.id + "/berge-nah"])) { c = cvs(1095 * k, 345 * k); x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, 260 * k); g = x.createLinearGradient(0, 70 * k, 0, 190 * k); g.addColorStop(0, "rgba(" + w.mist + ",0)"); g.addColorStop(1, "rgb(" + w.mist + ")"); x.fillStyle = g; x.fillRect(0, 70 * k, c.width, c.height); L.nah = c; } }
  /* ab hier wird in echten Bildschirmpunkten kopiert */
  function strip(c, i, par, y) { if (!i) return; for (var x = -Math.round(d * par * k) % i.width; x < W * k; x += i.width) c.drawImage(i, x, Math.round(y * k)); }
  function scene(c, m) { var w = WORLDS[m % WORLDS.length], L = layers[w.id] || {}; if (L.sky) c.drawImage(L.sky, -Math.max(0, Math.min(198, (d + X - m * WL) * .03)) * k, Math.round(L.y * k)); else { c.fillStyle = "rgb(" + w.mist + ")"; c.fillRect(0, 0, W * k, H * k); }
    strip(c, L.fern, .12, H / 2 - 60 + w.up); strip(c, L.nah, .26, H / 2 + 10 + w.up); }
  /* Schneeflocken, Blüten, Blasen, Funken … */
  var AIR = { snow: [16, -26, "#ffffff"], fly: [16, 6, "#f6ff9c"], petal: [18, -34, "#ff9fc4"], bubble: [18, 40, "#d8fffb"], ember: [22, 46, "#ffb04a"], candy: [16, -22, "#ff7fc0"], star: [20, 0, "#ffe9b0"] };
  function air(c, w, al) { var a = AIR[w.bit], i = dot("a" + w.bit, 8, function (x) { x.fillStyle = x.strokeStyle = a[2]; x.beginPath();
      if (w.bit === "petal") { x.ellipse(0, 0, 7, 4, .6, 0, 7); x.fill(); } else if (w.bit === "bubble") { x.lineWidth = 1.4; x.arc(0, 0, 6, 0, 7); x.stroke(); x.beginPath(); x.arc(-2, -2, 1.5, 0, 7); x.fill(); } else if (w.bit === "candy" || w.bit === "star") star(x, 7.5);
      else { var g = x.createRadialGradient(0, 0, 0, 0, 0, 8); g.addColorStop(0, "#fff"); g.addColorStop(.35, a[2]); g.addColorStop(1, a[2] + "00"); x.fillStyle = g; x.arc(0, 0, 8, 0, 7); x.fill(); } });
    for (var n = 0; n < a[0]; n++) { var u = n * .618 % 1, z = .5 + (n * .37 % 1) * .7, ww = W + 40, x = ((u * ww * 3 - d * .45 * z - 20) % ww + ww) % ww - 20, y = H / 2 - 310 + ((n * 97.3 - t * a[1] * z) % 620 + 620) % 620; c.globalAlpha = al * (.55 + .4 * Math.sin(t * 2.4 + n * 1.9)); c.drawImage(i, x + Math.sin(t * 1.3 + n) * 9 - 8 * z, y - 8 * z, 16 * z, 16 * z); } c.globalAlpha = 1; }
  function draw(c, w, h) { W = w; H = h; var q = c.getTransform().a; if (q !== k || W !== kw || H !== kh) fresh(q);
    var p = d + X - world * WL, mix = world && p < 420 && WORLDS.length > 1 ? Math.max(0, p / 420) : 1, n, i;
    prep(world); if (mix < 1) prep(world - 1); else { if (WL - p < 1500) prep(world + 1); for (n in layers) if (n !== WORLDS[world % WORLDS.length].id && n !== WORLDS[(world + 1) % WORLDS.length].id) delete layers[n]; }
    c.setTransform(1, 0, 0, 1, 0, 0); if (mix < 1) { scene(c, world - 1); c.globalAlpha = mix; } scene(c, world); c.globalAlpha = 1;
    c.setTransform(k, 0, 0, k, 0, 0); air(c, WORLDS[world % WORLDS.length], mix);
    /* Schlucht: fehlende Teilstücke sofort, die nächsten vorausschauend eins pro Bild */
    var a = Math.floor(d / CU), b = Math.floor((d + W) / CU), one = 1; for (n in chunks) if (+n < a) drop(n);
    c.setTransform(1, 0, 0, 1, 0, 0); for (n = a; n <= b; n++) { if (!chunks[n]) chunk(n); c.drawImage(chunks[n].c, n * CP - Math.round(d * k), 0); }
    for (n = a; n <= b + 2 && one; n++) if (!chunks[n] || chunks[n].old) { chunk(n); one = 0; }
    c.setTransform(k, 0, 0, k, 0, 0);
    /* Lichtvorhang am Tor zur nächsten Welt */
    for (n = world; n <= world + 1; n++) { var gx = n * WL - d; if (n && gx > -120 && gx < W + 120) { i = sprites.gate; if (!i) { i = sprites.gate = cvs(220, 2); var gc = i.getContext("2d"), gg = gc.createLinearGradient(0, 0, 220, 0); [[0, 0], [.3, .28], [.46, .95], [.54, .95], [.7, .28], [1, 0]].forEach(function (s) { gg.addColorStop(s[0], "rgba(255,250,225," + s[1] + ")"); }); gc.fillStyle = gg; gc.fillRect(0, 0, 220, 2); }
        var gw = 200 + Math.sin(t * 5) * 16; c.drawImage(i, gx - gw / 2, 0, gw, H); for (i = 0; i < 14; i++) spark(c, gx + Math.sin(i * 2.7 + t) * 46, H - (i * 83 + t * 120) % H, 5 + i % 3 * 2.5, "#ffd873"); } }
    var sp = spr("splitter", 52, 52); items.forEach(function (i) { var x = i.x - d, y = i.y + Math.sin(t * 4 + i.x) * 4; if (x > W + 40) return; if (!sp) return spark(c, x, y, 17, "#ffc64e"); c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2.2 + i.x) * .22); c.drawImage(sp, -26, -26, 52, 52); c.restore(); });
    /* Funkenspur entlang der Flugbahn */
    for (i = tail.length - 1; i > 4; i -= 2) { var e = tail[i], z = 1 - i / tail.length, o = Math.sin(e.x * 1.7) * 15 * (1.2 - z); c.globalAlpha = z * .9; spark(c, e.x - d - i * 2.4, e.y + o, 3 + 4 * z * Math.abs(Math.sin(e.x + t * 5)), i % 3 ? TC[0] : TC[1]); }
    bits.forEach(function (b) { c.globalAlpha = Math.min(1, b.t * 2.5); spark(c, b.x - d, b.y, 9 + 3 * Math.sin(t * 14 + b.r), b.c); });
    var al = safe && Math.floor(t * 12) % 2 ? .45 : 1, sc = .45, sw = spr("schweif", 346 * sc, 167 * sc), ju = spr("juno", 59.4, 60.3); c.globalAlpha = al; c.save(); c.translate(X, P.y);
    /* Schweif: Bild mit Drehpunkt PX/PY = Mitte von Juno, zwei leicht flackernde Lagen */
    c.save(); c.rotate(P.v / 800); if (sw) [[1 + Math.sin(t * 13) * .05, 1 + Math.sin(t * 17) * .04, 1], [1.16 + Math.sin(t * 9 + 1) * .07, .9 + Math.sin(t * 21) * .06, .45]].forEach(function (f) { c.globalAlpha = al * f[2]; c.drawImage(sw, -PX * sc * f[0], -PY * sc * f[1], 346 * sc * f[0], 167 * sc * f[1]); }); c.restore(); c.globalAlpha = al;
    c.save(); c.rotate(P.v / 1300 + Math.sin(t * 3) * .04); if (ju) c.drawImage(ju, -29.7, -30.2, 59.4, 60.3); else { c.fillStyle = "#9fdcee"; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); } c.restore();
    if (shield >= 5) { var r = 40 + Math.sin(t * 4); c.drawImage(dot("bubble", 44, function (x) { var q = x.createRadialGradient(0, 0, 24, 0, 0, 40); q.addColorStop(0, "#bff4ff00"); q.addColorStop(1, "#8fe6f7a0"); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); x.strokeStyle = "#2fa3bd"; x.lineWidth = 2.5; x.stroke(); x.strokeStyle = "#ffffffe6"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.arc(0, 0, 34, 3.6, 4.5); x.stroke(); }), -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); }
    c.restore(); c.globalAlpha = 1;
    var hy = H > W ? 124 : 86; c.fillStyle = "#ffffffd9"; c.beginPath(); c.arc(W / 2 - 46, hy, 15, Math.PI / 2, Math.PI * 1.5); c.arc(W / 2 + 46, hy, 15, -Math.PI / 2, Math.PI / 2); c.fill();
    for (i = 0; i < 5; i++) { if (i < shield && sp) c.drawImage(sp, W / 2 - 59 + i * 22, hy - 15, 30, 30); else spark(c, W / 2 - 44 + i * 22, hy, 9, i < shield ? "#ffb52e" : "#b9cbe2"); }
    if (flash > 0) { c.globalAlpha = flash * .4; c.fillStyle = "#fffbe8"; c.fillRect(0, 0, W, H); }
    if (banner > 0) { c.globalAlpha = Math.min(1, banner * 2, (2.6 - banner) * 4); var nm = WORLDS[world % WORLDS.length].name; c.font = "700 30px Space,sans-serif"; c.textAlign = "center"; var tw = c.measureText(nm).width / 2 + 6, ty = hy + 54; c.fillStyle = "#193257e6"; c.beginPath(); c.arc(W / 2 - tw, ty, 26, Math.PI / 2, Math.PI * 1.5); c.arc(W / 2 + tw, ty, 26, -Math.PI / 2, Math.PI / 2); c.fill(); c.fillStyle = "#ffe3b3"; c.fillText(nm, W / 2, ty + 10); }
    c.globalAlpha = 1; }
  var G = ArcadeGame({ id: "kometenritt", title: "Kometenritt", how: "Finger halten: Juno steigt. Loslassen: Juno sinkt. Fünf goldene Splitter geben dir ein Schutzschild. Wie viele der sieben Welten schaffst du?", fit: true, chips: 35, tempo: 112,
    song: [N * 2, 0, A * 2, C * 2, 0, A * 2, N * 2, 0, 440, 0, 523, 659, 0, 523, 440, 0, 349, 0, 440, 523, 0, 440, 349, 0, 392, 494, 587, 0, 494, 0, 392, 0], bass: [131, 110, 87, 98],
    reset: reset, step: step, draw: draw, down: function () { hold = 1; }, up: function () { hold = 0; } });
  window.__game = { get y() { return P.y; }, get world() { return world; }, aim: function () { var wx = d + X + 70, y = mid(wx); spikes.forEach(function (s) { if (s.x > d + X - 50 && s.x < d + X + 230) y = mid(s.x) + (s.up ? 1 : -1) * gap(s.x) * .2; }); return y; }, G: G };
})();
