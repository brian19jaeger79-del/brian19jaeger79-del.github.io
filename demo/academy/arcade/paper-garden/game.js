/* Paper Garden – englische Wörter auf Papierblüten, Schmetterlingen und Laternen mit einem Lichtstrich zerschneiden.
   Zwei Arten von Runden (TASKS): „split“ = genau an der richtigen Stelle trennen, „find“ = nur bestimmte Wörter schneiden.
   Jeder richtige Schnitt lässt den Garten unten wachsen. Bilder: art/ (von Brian mit Nano Banana), Wörter: woerter.js, Lichtspuren: modelle.js (l).
   Jedes Wort wird beim Start einmal als eigenes kleines Bild vorgezeichnet (make), beim Schnitt in zwei Hälften geteilt (halves). */
(function () {
  "use strict";
  var ART = "/academy/arcade/paper-garden/art/", D = window.PG_WORDS, I = {}, W = 900, H = 600, INK = "#4a3a5c", TAU = Math.PI * 2;
  ["quer", "hoch", "b0", "b1", "b2", "b3", "b4", "b5", "f0", "f1", "f2", "l0", "l1", "l2", "p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "v0", "v1", "v2", "r1"].forEach(function (n) { var i = new Image(); i.onload = function () { I[n] = i; }; i.src = ART + n + ".webp?v=1"; });
  var TR = (window.ACA_MODELS && ACA_MODELS.l[window.ARC && ARC.worn().l || ""]) || ["#fffbe6", "#ffd56b", "#e79a2c"];
  var TASKS = [
    { k: "comp", split: 1, t: "Zwei Wörter in einem", s: "Schneide genau zwischen die beiden Wörter.", x: "moon | light" },
    { k: "adj", t: "Find the adjectives", l: "Nur Adjektive schneiden", s: "Schneide nur Adjektive. Alles andere darf weiterfliegen.", x: "brave, gentle, famous …" },
    { k: "pre", split: 1, t: "Prefixes", s: "Trenne die Vorsilbe vom Wort.", x: "un | happy" },
    { k: "spell", t: "Spelling", l: "Nur Falschgeschriebenes schneiden", s: "Schneide nur falsch geschriebene Wörter.", x: "freind  →  friend" },
    { k: "suf", split: 1, t: "Suffixes", s: "Trenne die Nachsilbe vom Wort.", x: "hope | less" },
    { k: "past", t: "Past forms", l: "Nur falsche Formen schneiden", s: "Schneide nur falsche Vergangenheitsformen.", x: "goed  →  went" },
    { k: "verb", t: "Find the verbs", l: "Nur Verben schneiden", s: "Schneide nur Verben. Alles andere darf weiterfliegen.", x: "decide, explain, grow …" }];
  var objs, halves, bits, pops, trails = {}, lives, chain, round, task, queue, wait, intro, wind, windTo, windT, t = 0, garden, grown, flies, lastX, learn, clean, bag = {}, thornT, shakeT, hitN;
  function rnd(a, b) { return a + Math.random() * (b - a); } function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function mult() { return Math.min(5, 1 + Math.floor(chain / 6)); }
  /* Wörter ziehen, ohne Wiederholung bis die Liste leer ist */
  function draw1(id, src) { if (!bag[id] || !bag[id].length) bag[id] = src.split(" ").sort(function () { return Math.random() - .5; }); return bag[id].pop(); }
  function word() { var k = task.k; if (task.split) { var w = draw1(k, D[k]), i = w.indexOf("|"); return { s: w.replace("|", ""), cut: i, ok: true, sol: w.replace("|", " | ") }; }
    var good = Math.random() < .58, q = draw1(k + good, D[k][good ? "a" : "b"]).split(">"); return { s: q[0], ok: good, sol: q[1] || q[0], fix: q[1] }; }

  /* ---------- Runden ---------- */
  function reset(w, h) { W = w; H = h; objs = []; halves = []; bits = []; pops = []; trails = {}; lives = 5; chain = 0; round = 0; wind = 0; windTo = 0; windT = 4; grown = 0; flies = []; lastX = W / 2; learn = []; bag = {}; thornT = 9; shakeT = 0; hitN = 0; plant(); next(); }
  function next() { round++; task = TASKS[(round - 1) % TASKS.length]; queue = 8 + Math.min(7, round); intro = 3.4; wait = .2; clean = true; }
  /* Schwierigkeit: 0 in Runde 1, steigt je Runde gleichmäßig bis 1.2 in Runde 14. flight = Sekunden, die ein Wort in der Luft ist; Abstand der Wörter: wait in spawn() */
  function lvl() { return Math.min(1.2, (round - 1) / 13 * 1.2); }
  function flight() { return 5.2 - 1.95 * lvl(); }
  function plant() { garden = []; var n = clamp(Math.round(W / 42), 16, 30), i, s = 7; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (i = 0; i < n; i++) { var back = i % 3 === 0; garden.push({ x: ((i + .5 + (r() - .5) * .7) / n) * W, y: H - (back ? rowY() * .62 : rowY() * .2 * r()) + 6, h: (back ? 92 : 128) + r() * 46, im: "p" + Math.floor(r() * 8), g: 0, to: 0, o: r() * 6, f: r() < .5 }); }
    var ord = garden.slice().sort(function () { return r() - .5; }); ord.forEach(function (p, j) { p.n = j; }); garden.sort(function (a, b) { return a.y - b.y; }); }
  function rowY() { return H > W ? H * .13 : H * .15; }
  function grow() { grown++; var i = Math.floor((grown - 1) / 3), p = garden.filter(function (q) { return q.n === i; })[0]; if (p) { p.to = Math.min(1, p.to + .34); if (p.to > .99) { dust(p.x, p.y - p.h * .7, 10, 60); G.fx("bloom"); } } else if (flies.length < 26) flies.push({ x: rnd(0, W), y: rnd(H * .45, H * .95), o: rnd(0, 6), v: rnd(.4, 1) }); if (grown % 6 === 0 && flies.length < 26) flies.push({ x: rnd(0, W), y: rnd(H * .5, H * .95), o: rnd(0, 6), v: rnd(.4, 1) }); }

  /* ---------- Wortbild vorzeichnen; Nullpunkt = Mitte des Banners ---------- */
  function curve(o, x) { var u = clamp(x / (o.bw / 2), -1.15, 1.15); return -9 + 17 * u * u; }
  var K = 1.6, FS = 31;
  function make(q) { var c = document.createElement("canvas"), x = c.getContext("2d"), o = q; x.font = "700 " + FS + "px DM,system-ui,sans-serif"; var sp = 2.2, e = [0], i; for (i = 0; i < q.s.length; i++) e.push(e[i] + x.measureText(q.s[i]).width + sp); var tw = e[e.length - 1]; o.e = e.map(function (v) { return v - tw / 2; }); o.bw = Math.max(112, tw + 34);
    var kind = pick(["b", "b", "b", "f", "f", "l"]), im = I[kind + (kind === "b" ? Math.floor(Math.random() * 6) : Math.floor(Math.random() * 3))], rw = o.bw / 255 * 351; o.kind = kind; o.w = Math.max(rw, 190) + 16; o.up = kind === "l" ? 138 : 118; o.dn = kind === "f" ? 74 : 78; o.h = o.up + o.dn;
    c.width = Math.ceil(o.w * K); c.height = Math.ceil(o.h * K); x = c.getContext("2d"); x.setTransform(K, 0, 0, K, o.w / 2 * K, o.up * K); x.imageSmoothingQuality = "high";
    if (im) { var ih = kind === "b" ? 168 : kind === "f" ? 156 : 190, iw = ih * im.width / im.height, cy = kind === "b" ? -26 : kind === "f" ? -30 : -36; x.drawImage(im, -iw / 2, cy - ih / 2, iw, ih); }
    if (I.r1) { x.shadowColor = "#2c1d3a66"; x.shadowBlur = 9 * K; x.shadowOffsetY = 3 * K; x.drawImage(I.r1, -rw / 2, -36, rw, 100); x.shadowColor = "transparent"; } else { x.fillStyle = "#fdf3dc"; x.fillRect(-o.bw / 2, -24, o.bw, 46); }
    x.font = "700 " + FS + "px DM,system-ui,sans-serif"; x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle";
    for (i = 0; i < q.s.length; i++) { var m = (o.e[i] + o.e[i + 1]) / 2; x.save(); x.translate(m, curve(o, m) + 2); x.rotate(Math.atan(34 * m / (o.bw / 2) / (o.bw / 2))); x.fillText(q.s[i], 0, 0); x.restore(); }
    o.im = c; return o; }
  /* Start unten, Bogen nach oben, wieder hinunter */
  function launch(o, T) { var m = Math.min(W / 2, o.w / 2 + 4), x, i = 0, top = H * rnd(.3, .46), y0 = H + 90, h = y0 - top; do { x = rnd(m, W - m); } while (Math.abs(x - lastX) < Math.min(230, W * .32) && ++i < 20); lastX = x; o.m = m; o.x = x; o.y = y0; o.g = 8 * h / (T * T); o.vy = -4 * h / T; o.vx = clamp((W / 2 - x) * .05, -16, 16) + rnd(-10, 10); o.a = 0; o.o = rnd(0, 6); o.t = 0; objs.push(o); return o; }
  function spawn() { queue--; launch(make(word()), flight() * (task.split ? 1 : .94)); wait = (task.split ? 2.3 : 1.75) - (task.split ? 1.1 : .88) * lvl(); if (round > 6 && Math.random() < .22) wait = .35; }
  function thorn() { launch({ thorn: 1, im: null, v: "v" + Math.floor(Math.random() * 3), w: 130, h: 130, s: rnd(-1, 1) }, flight() * .92); }

  /* ---------- Ablauf ---------- */
  function step(dt) { t += dt; shakeT = Math.max(0, shakeT - dt); windT -= dt; if (windT < 0) { windT = rnd(4, 8); windTo = rnd(-1, 1) * (.35 + .65 * lvl()); } wind += (windTo - wind) * dt * .8;
    fade(dt); if (intro > 0) { intro -= dt; return; }
    wait -= dt; if (queue > 0 && wait <= 0) spawn(); if (round > 1 && queue > 0) { thornT -= dt; if (thornT < 0) { thornT = rnd(6, 10) - 3.4 * lvl(); thorn(); } }
    objs = objs.filter(function (o) { if (o.dead) return false; o.t += dt; o.vy += o.g * dt; o.y += o.vy * dt; o.x += (o.vx + wind * 34) * dt; if (o.x < o.m) { o.x = o.m; o.vx = Math.abs(o.vx); } if (o.x > W - o.m) { o.x = W - o.m; o.vx = -Math.abs(o.vx); } o.a = o.thorn ? o.a + o.s * dt : Math.sin(o.t * 1.3 + o.o) * .07 + wind * .07;
      if (o.vy > 0 && o.y > H + 95) { if (!o.thorn && o.ok) miss(o); return false; } return true; });
    if (!queue && !objs.length && lives > 0) { var b = clean ? 100 * round : 0; if (b) { G.add(b); say("Fehlerfrei! +" + b, W / 2, H * .4, 1); G.fx("bloom"); } if (lives < 5) { lives++; say("+1 Laterne", W / 2, H * .4 + 44, 1); } next(); } }
  function fade(dt) { halves = halves.filter(function (h) { h.t -= dt; h.vy += 420 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.va * dt; return h.t > 0; });
    bits = bits.filter(function (b) { b.t -= dt; b.vy += b.g * dt; b.vx += (wind * 60 - b.vx * .9) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; return b.t > 0; });
    pops = pops.filter(function (p) { p.t -= dt; p.y -= 16 * dt; return p.t > 0; });
    garden.forEach(function (p) { p.g += (p.to - p.g) * Math.min(1, dt * 3); }); }
  function say(s, x, y, c) { pops.push({ s: s, x: x, y: y, c: c, t: 1.9 }); }
  function note(o) { if (learn.indexOf(o.sol) < 0) learn.unshift((o.fix ? o.s + " → " : "") + o.sol); learn = learn.slice(0, 6); }
  function loseLife() { chain = 0; clean = false; lives--; shakeT = .35; if (lives <= 0) { G.over(); } }
  function miss(o) { note(o); say(o.fix ? o.s + " → " + o.sol : task.split ? o.sol : o.s, clamp(o.x, 130, W - 130), H - 60, 0); if (round === 1) { chain = 0; clean = false; return; } G.fx("miss"); loseLife(); }
  function dust(x, y, n, v) { while (n--) { var a = Math.random() * TAU, s = v * rnd(.3, 1); bits.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g: 40, t: rnd(.5, 1.2), l: 1, a: 0, w: 0, r: rnd(1.5, 4), c: pick(TR) }); } }
  var PCOL = { b: ["#c9b2e0", "#f3bd9f", "#f7ecd0", "#d79ca4", "#b5d0ec", "#e9c675"], f: ["#d8c2e6", "#f3cfa5", "#f7ecd0"], l: ["#ffe9ae", "#f5c6a8", "#fff3cf"] };
  function petals(o, n) { while (n--) { var a = Math.random() * TAU, s = rnd(40, 210); bits.push({ x: o.x + rnd(-40, 40), y: o.y - rnd(0, 60), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 120, t: rnd(1, 2), l: 1.4, a: Math.random() * 6, w: rnd(-4, 4), r: rnd(6, 12), petal: 1, c: pick(PCOL[o.kind]) }); } }

  /* ---------- Schneiden ---------- */
  function local(o, x, y) { var dx = x - o.x, dy = y - o.y, c = Math.cos(-o.a), s = Math.sin(-o.a); return [dx * c - dy * s, dx * s + dy * c]; }
  function near(ax, ay, bx, by, x, y) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0; return Math.hypot(ax + dx * k - x, ay + dy * k - y); }
  function slash(tr, ax, ay, bx, by) { if (G.mode !== "play" || intro > 0) return; if (Math.hypot(bx - ax, by - ay) < .5) return;
    objs.slice().forEach(function (o) { if (o.dead || G.mode !== "play") return;
      if (o.thorn) { if (near(ax, ay, bx, by, o.x, o.y) < 44) { o.dead = 1; for (var i = 0; i < 16; i++) bits.push({ x: o.x + rnd(-40, 40), y: o.y + rnd(-40, 40), vx: rnd(-120, 120), vy: rnd(-160, 40), g: 260, t: rnd(.5, 1.1), l: 1, a: rnd(0, 6), w: rnd(-6, 6), r: rnd(4, 9), petal: 1, c: pick(["#4d2a48", "#6a3a5c", "#38203a"]) }); say("Autsch, Dornen!", clamp(o.x, 120, W - 120), o.y - 50, 0); G.fx("bad"); loseLife(); } return; }
      var a = local(o, ax, ay), b = local(o, bx, by), fa = a[1] - curve(o, a[0]), fb = b[1] - curve(o, b[0]), hit = null;
      if (fa * fb <= 0 && fa !== fb) { var k = fa / (fa - fb), x = a[0] + (b[0] - a[0]) * k; if (Math.abs(x) < o.bw / 2 + 8) hit = x; }
      if (!task.split) { if (hit == null && near(a[0], a[1], b[0], b[1], 0, -22) < 46) hit = clamp((a[0] + b[0]) / 2, -40, 40); if (hit != null) find(o, hit, a, b, tr); }
      else if (hit != null) split(o, hit, a, b, tr); }); }
  function dirOf(tr, a, b) { var p = tr.p, n = p.length, q = p[Math.max(0, n - 5)], z = p[n - 1], dx = z ? z[0] - q[0] : 0, dy = z ? z[1] - q[1] : 0; if (Math.hypot(dx, dy) < 6) { dx = b[0] - a[0]; dy = b[1] - a[1]; } var d = Math.atan2(dy, dx); if (d < 0) d += Math.PI; return clamp(d, .7, Math.PI - .7); }
  function part(o, x, d, ok) { o.dead = 1; [-1, 1].forEach(function (s) { halves.push({ im: o.im, w: o.w, h: o.h, up: o.up, cx: x, cy: curve(o, x), d: d, s: s, x: o.x, y: o.y, a: o.a, vx: o.vx + s * (ok ? 95 : 40), vy: ok ? -150 : 30, va: s * (ok ? .9 : .3), t: ok ? 1.5 : 1.1, l: ok ? 1.5 : 1.1, bad: !ok }); }); }
  function right(o, tr, pts, txt) { chain++; tr.n = (tr.n || 0) + 1; hitN++; pts *= mult(); G.add(pts); petals(o, 13); dust(o.x, o.y, 14, 190); grow(); say(txt, clamp(o.x, 140, W - 140), o.y - 74, 1); if (chain % 6 === 0 && mult() > 1 && chain <= 24) say("x" + mult(), clamp(o.x, 60, W - 60), o.y - 116, 2); G.fx("cut"); }
  function wrong(o) { note(o); G.fx("bad"); loseLife(); }
  function split(o, x, a, b, tr) { var seam = o.e[o.cut], lw = (o.e[o.e.length - 1] - o.e[0]) / o.s.length, off = Math.abs(x - seam), d = dirOf(tr, a, b);
    if (off <= Math.max(17, lw * 1.2)) { var perfect = off < Math.max(6, lw * .5); part(o, seam, d, true); right(o, tr, perfect ? 20 : 10, (perfect ? "✦ " : "") + o.sol); }
    else { part(o, x, d, false); say(o.sol, clamp(o.x, 140, W - 140), o.y - 70, 0); wrong(o); } }
  function find(o, x, a, b, tr) { var d = dirOf(tr, a, b); if (o.ok) { part(o, x, d, true); right(o, tr, 12, o.fix ? o.sol : o.s + " ✓"); }
    else { part(o, x, d, false); say(task.k === "adj" ? "kein Adjektiv" : task.k === "verb" ? "kein Verb" : "war richtig!", clamp(o.x, 140, W - 140), o.y - 70, 0); chain = 0; if (learn.indexOf(o.s) < 0) learn.unshift(o.s); learn = learn.slice(0, 6); G.fx("bad"); loseLife(); } }
  function done(tr) { if (tr.n > 1 && G.mode === "play") { var b = tr.n * 15; G.add(b); var p = tr.p[tr.p.length - 1] || [W / 2, H / 2]; say(tr.n + "er-Kombo +" + b, clamp(p[0], 150, W - 150), clamp(p[1] - 30, 180, H - 80), 2); G.fx("combo"); } tr.end = 1; }

  /* ---------- Zeichnen ---------- */
  var glow; function halo(c, x, y, r, a) { if (!glow) { glow = document.createElement("canvas"); glow.width = glow.height = 64; var q = glow.getContext("2d"), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff6c8ff"); g.addColorStop(.3, "#ffdd8a88"); g.addColorStop(1, "#ffcf7000"); q.fillStyle = g; q.fillRect(0, 0, 64, 64); } c.globalAlpha = a; c.drawImage(glow, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  var bg = null, bgK = ""; function back(c, w, h) { var im = I[w > h ? "quer" : "hoch"]; if (!im) { c.fillStyle = "#cdbfd2"; c.fillRect(0, 0, w, h); return; } var cv = c.canvas, id = cv.width + "x" + cv.height; if (bgK !== id) { bgK = id; bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; var x = bg.getContext("2d"), z = 1.045, s = Math.max(cv.width / im.width, cv.height / im.height) * z; x.imageSmoothingQuality = "high"; x.drawImage(im, (cv.width - im.width * s) / 2, (cv.height - im.height * s) * .62, im.width * s, im.height * s); } c.drawImage(bg, 0, 0, w, h); }
  function plants(c) { garden.forEach(function (p) { var im = I[p.im]; if (p.g < .02 || !im) return; var h = p.h * (.25 + .75 * p.g), w = h * im.width / im.height, k = Math.sin(t * 1.1 + p.o) * .025 + wind * .07; c.save(); c.translate(p.x, p.y); c.transform(p.f ? -1 : 1, 0, -k, 1, 0, 0); c.globalAlpha = Math.min(1, p.g * 2.5); c.drawImage(im, -w / 2, -h, w, h); c.restore(); }); c.globalAlpha = 1; }
  function paper(c, x, y, w, h, r) { c.fillStyle = "#2c1d3a33"; c.beginPath(); c.roundRect(x - w / 2, y - h / 2 + 4, w, h, r); c.fill(); c.fillStyle = "#fff8e8f2"; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); }
  function draw(c, w, h, mode) { if (w !== W || h !== H) { var ow = W, oh = H; W = w; H = h; if (garden) { var old = garden; plant(); garden.forEach(function (p) { old.forEach(function (q) { if (q.n === p.n) { p.g = q.g; p.to = q.to; } }); }); objs.forEach(function (o) { o.x *= W / ow; o.y *= H / oh; o.m = Math.min(o.m, W / 2); }); } }
    if (mode !== "play") t += 1 / 60; if (mode === "end") fade(1 / 60); c.save(); if (shakeT > 0) c.translate(Math.sin(t * 70) * 6 * shakeT, 0); back(c, w, h);
    if (round > 1 && mode !== "menu") { c.globalAlpha = Math.min(.3, (round - 1) * .025); c.fillStyle = "#241c4a"; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    plants(c); if (mode === "menu") { var show = [["b0", .16, .36, 150], ["f1", .84, .3, 150], ["b1", .87, .74, 130], ["l0", .12, .76, 170]]; show.forEach(function (q, i) { var im = I[q[0]]; if (im) { var hh = q[3], ww = hh * im.width / im.height; c.save(); c.translate(w * q[1], h * q[2] + Math.sin(t * 1.2 + i * 2) * 10); c.rotate(Math.sin(t * .8 + i) * .08); c.drawImage(im, -ww / 2, -hh / 2, ww, hh); c.restore(); } }); c.restore(); return; }
    flies.forEach(function (f) { halo(c, f.x + Math.sin(t * f.v + f.o) * 40, f.y + Math.cos(t * f.v * 1.3 + f.o) * 24, 13, .45 + .45 * Math.sin(t * 2.4 * f.v + f.o)); });
    objs.forEach(function (o) { c.save(); c.translate(o.x, o.y); c.rotate(o.a); if (o.thorn) { var im = I[o.v]; if (im) { c.scale(1, 1); halo(c, 0, 0, 1, 0); var ih = 118, iw = ih * im.width / im.height; if (iw > 140) { ih *= 140 / iw; iw = 140; } c.fillStyle = "#ff9c8a2e"; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.fill(); c.drawImage(im, -iw / 2, -ih / 2, iw, ih); } } else { if (o.kind === "l") halo(c, 0, -30, 120, .5 + .12 * Math.sin(t * 3 + o.o)); c.drawImage(o.im, -o.w / 2, -o.up, o.w, o.h); } c.restore(); });
    halves.forEach(function (p) { c.save(); c.globalAlpha = Math.min(1, p.t / p.l * 1.8) * (p.bad ? .75 : 1); c.translate(p.x, p.y); c.rotate(p.a); var dx = Math.cos(p.d) * 400, dy = Math.sin(p.d) * 400, nx = Math.sin(p.d) * 500 * p.s, ny = -Math.cos(p.d) * 500 * p.s; c.beginPath(); c.moveTo(p.cx - dx, p.cy - dy); c.lineTo(p.cx + dx, p.cy + dy); c.lineTo(p.cx + dx + nx, p.cy + dy + ny); c.lineTo(p.cx - dx + nx, p.cy - dy + ny); c.closePath(); c.clip(); c.drawImage(p.im, -p.w / 2, -p.up, p.w, p.h); if (!p.bad && p.t > p.l - .35) { c.strokeStyle = TR[1]; c.lineWidth = 7 * (p.t - p.l + .35) / .35; c.beginPath(); c.moveTo(p.cx - dx * .2, p.cy - dy * .2); c.lineTo(p.cx + dx * .2, p.cy + dy * .2); c.stroke(); } c.restore(); });
    bits.forEach(function (b) { c.globalAlpha = clamp(b.t / b.l * 1.6, 0, 1); c.fillStyle = b.c; if (b.petal) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, .35 + .5 * Math.abs(Math.sin(b.a * 1.7))); c.beginPath(); c.moveTo(-b.r, 0); c.quadraticCurveTo(0, -b.r, b.r, 0); c.quadraticCurveTo(0, b.r, -b.r, 0); c.fill(); c.restore(); } else { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); } }); c.globalAlpha = 1;
    streaks(c); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    pops.forEach(function (p) { var z = p.t > 1.75 ? 1 + (p.t - 1.75) * 2 : 1; c.globalAlpha = Math.min(1, p.t * 1.8); c.font = "700 " + Math.round((p.c === 2 ? 36 : 29) * z) + "px Space,sans-serif"; c.lineWidth = 8; c.strokeStyle = p.c ? "#fffaf0" : "#fff1ee"; c.strokeText(p.s, p.x, p.y); c.fillStyle = p.c === 2 ? "#a8651a" : p.c ? "#3f6b4f" : "#a8384e"; c.fillText(p.s, p.x, p.y); }); c.globalAlpha = 1; c.restore();
    /* Anzeige oben: Laternen und Aufgabe */
    var hy = 62 * 600 / Math.min(innerWidth, innerHeight) + 24, i, L = I.l2; for (i = 0; i < 5; i++) { var X = w / 2 + (i - 2) * 30; if (i < lives) halo(c, X, hy, 24, .8); c.globalAlpha = i < lives ? 1 : .28; if (L) c.drawImage(L, X - 10, hy - 20, 20, 41); } c.globalAlpha = 1;
    if (mode === "play" && intro <= 0) { c.font = "700 18px DM,sans-serif"; var ts = task.l || task.t + "  ·  " + task.x, tw = c.measureText(ts).width + 34; paper(c, w / 2, hy + 42, tw, 32, 16); c.fillStyle = INK; c.fillText(ts, w / 2, hy + 43); if (chain > 5) { c.font = "700 24px Space,sans-serif"; c.lineWidth = 6; c.strokeStyle = "#fffaf0"; c.strokeText("x" + mult(), w / 2 + 104, hy); c.fillStyle = "#a8651a"; c.fillText("x" + mult(), w / 2 + 104, hy); } }
    if (mode === "play" && intro > 0) { var al = Math.min(1, intro * 3, (3.4 - intro) * 4), pw = Math.min(w - 40, 560); c.globalAlpha = al; var py = h * .47; paper(c, w / 2, py, pw, 190, 26); c.fillStyle = "#a8651a"; c.font = "700 18px DM,sans-serif"; c.fillText("Runde " + round, w / 2, py - 71); c.fillStyle = INK; c.font = "700 34px Space,sans-serif"; c.fillText(task.t, w / 2, py - 32); c.font = "19px DM,sans-serif"; c.fillStyle = "#6b5b7a"; wrap(c, task.s, w / 2, py + 8, pw - 50); c.fillStyle = "#3f6b4f"; c.font = "700 27px Space,sans-serif"; c.fillText(task.x, w / 2, py + 62); c.globalAlpha = 1; } c.textBaseline = "alphabetic"; }
  function wrap(c, s, x, y, w) { if (c.measureText(s).width <= w) return c.fillText(s, x, y); var a = s.split(" "), l = ""; while (a.length && c.measureText(l + a[0]).width < w) l += a.shift() + " "; c.fillText(l, x, y - 10); c.fillText(a.join(" "), x, y + 13); }
  /* Lichtspur: läuft zum Ende spitz zu */
  function streaks(c) { var now = performance.now(); Object.keys(trails).forEach(function (id) { var tr = trails[id], p = tr.p = tr.p.filter(function (q) { return now - q[2] < 190; }), n = p.length; if (n < 2) { if (tr.end) delete trails[id]; return; }
      [[15, TR[2], .35], [8, TR[1], .9], [3.4, TR[0], 1]].forEach(function (z) { c.globalAlpha = z[2]; c.fillStyle = z[1]; var L = [], R = []; for (var i = 0; i < n; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = z[0] * Math.pow(i / (n - 1), .8) * (i === n - 1 ? .5 : 1), nx = -(b[1] - a[1]) / d * r, ny = (b[0] - a[0]) / d * r; L.push([p[i][0] + nx, p[i][1] + ny]); R.unshift([p[i][0] - nx, p[i][1] - ny]); } c.beginPath(); L.concat(R).forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); }); c.globalAlpha = 1; }); }

  /* ---------- Klang: Harfe und Spieluhr ---------- */
  var PEN = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98], CH = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 392]];
  function beat(n, at, st, tone) { var q = CH[Math.floor(n / 16) % 4], i = [0, 2, 1, 3, 2, 1, 3, 2][n % 8]; if (n % 2 === 0 || n % 16 > 11) tone(q[i] * (n % 16 > 7 ? 2 : 1), at, st * 3.4, .026, "sine"); if (n % 16 === 0) { tone(q[0] / 2, at, st * 15, .05, "sine"); tone(q[2] / 2, at, st * 15, .02, "sine"); } if (n % 32 === 20 || n % 32 === 27) tone(PEN[(n * 7 + Math.floor(n / 32) * 3) % 6 + 2], at, st * 4, .014, "triangle"); }
  var FX = { cut: function (at, tone, noise) { var i = chain % 7; noise(at, .13, .07, 7000, 1500); tone(PEN[i], at + .02, .5, .06, "sine"); tone(PEN[i + 2], at + .09, .6, .045, "sine"); },
    combo: function (at, tone) { [0, 2, 4, 6, 8].forEach(function (i, k) { tone(PEN[i], at + k * .05, .5, .05, "sine"); }); }, bloom: function (at, tone) { [0, 2, 3, 5].forEach(function (i, k) { tone(PEN[i], at + k * .09, .8, .04, "triangle"); }); },
    bad: function (at, tone, noise) { noise(at, .22, .09, 1800, 300); tone(233, at, .4, .07, "triangle", 155); }, miss: function (at, tone) { tone(330, at, .4, .05, "sine", 220); } };
  var G = ArcadeGame({ id: "paper-garden", title: "Paper Garden", how: "Zieh mit dem Finger oder mit gedrückter Maustaste einen Lichtstrich durch die Papierblüten. Mal trennst du ein Wort an der richtigen Stelle, mal schneidest du nur bestimmte Wörter. Lass die Dornen in Ruhe und bring deinen Garten zum Blühen.", fit: true, tempo: 88, beat: beat, FX: FX, endDelay: 1100,
    endTitle: function () { return "Runde " + round + " erreicht"; },
    endInfo: function () { var n = Math.min(garden.length, Math.floor(grown / 3)); return "<p>🌸 In deinem Garten " + (n === 1 ? "blüht 1" : "blühen " + n) + " von " + garden.length + " Pflanzen.</p>" + (learn.length ? '<p style="margin-bottom:16px">Zum Merken:<br><b>' + learn.slice(0, 5).join(" · ") + "</b></p>" : ""); },
    reset: reset, step: step, draw: draw, down: function () {}, up: function () {} });
  /* ---------- Finger und Maus ---------- */
  var cv = document.getElementById("cv"); function pos(e) { return [e.clientX * W / innerWidth, e.clientY * H / innerHeight, performance.now()]; }
  cv.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button) return; trails[e.pointerId] = { p: [pos(e)], n: 0 }; });
  addEventListener("pointermove", function (e) { var tr = trails[e.pointerId]; if (!tr || tr.end) return; var l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!l.length) l = [e]; l.forEach(function (v) { var a = tr.z || tr.p[tr.p.length - 1] || pos(v), b = pos(v); tr.z = b; tr.p.push(b); slash(tr, a[0], a[1], b[0], b[1]); }); });
  ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function (e) { var tr = trails[e.pointerId]; if (tr && !tr.end) done(tr); }); });
  if (document.fonts) document.fonts.load("700 31px DM");
  /* Für Tests */
  window.__game = { get s() { return { round: round, k: task.k, lives: lives, chain: chain, grown: grown, queue: queue, intro: intro, hits: hitN, objs: objs.map(function (o) { return { s: o.s, x: o.x, y: o.y, vy: o.vy, ok: o.ok, thorn: o.thorn, seam: o.cut ? o.e[o.cut] : 0 }; }), score: G.score, mode: G.mode, W: W, H: H }; }, step: step, go: function (n) { round = n - 1; objs = []; next(); intro = 0; }, bloom: function (n) { while (n--) grow(); }, god: function () { lives = 5; } };
})();
