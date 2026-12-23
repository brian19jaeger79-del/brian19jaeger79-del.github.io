/* Kometenritt – der kleine Komet Juno fliegt durch eine Kristallschlucht. Halten = steigen, loslassen = sinken.
   Fünf Splitter ergeben ein Schutzschild, das einen Stoß abfängt.
   Gemalte Bilder: art/ (Juno und Schweif stammen aus design/art/arcade-kometenritt.webp), Himmel aus design/art/motion. */
(function () {
  var W = 900, H = 600, X, P, items, spikes, tail, d, speed, hold = 0, shield, bits, safe, t = 0, sx, seed;
  var ART = "/academy/arcade/kometenritt/art/", MO = "/academy/design/art/motion/", I = {}, PX = 263, PY = 83;
  function load(k, u) { var i = new Image(); i.onload = function () { I[k] = i; }; i.src = u; }
  ["juno", "schweif", "splitter", "eiswand", "berge-fern", "berge-nah", "kristall-1", "kristall-2", "kristall-3", "kristall-4", "kristall-5"].forEach(function (n) { load(n, ART + n + ".webp?v=1"); });
  load("sky", MO + "sky-bg.webp"); load("planet", MO + "planet.webp");
  var N = 262, A = 330, C = 392;
  function mid(x) { return H / 2 + Math.sin(x / 430 + seed) * 85 + Math.sin(x / 210 + seed * 2) * 26; }
  function gap(x) { return Math.max(250, 410 - x / 130); }
  function top(x) { return mid(x) - gap(x) / 2 + Math.sin(x / 47) * 7; }
  function bot(x) { return mid(x) + gap(x) / 2 + Math.sin(x / 53 + 2) * 7; }
  function reset(w, h) { W = w; H = h; seed = Math.random() * 6; d = 0; speed = 255; X = Math.min(230, W * .26); P = { y: mid(X), v: 0 }; items = []; spikes = []; tail = []; bits = []; shield = 0; safe = 0; hold = 0; sx = 1300; }
  function spawn() { while (sx < d + W + 500) { var up = Math.random() < .5, g = gap(sx);
      spikes.push({ x: sx, up: up, h: g * (.2 + Math.random() * .17), w: 34 + Math.random() * 20, k: Math.random() });
      var m = sx + 190, n = 3; for (var i = 0; i < n; i++) items.push({ x: m + i * 48, y: mid(m + i * 48) + (up ? -1 : 1) * g * .17 }); sx += 440 + Math.random() * 190; } }
  function hit(wx, y, r) { if (y - r < top(wx) || y + r > bot(wx)) return true;
    return spikes.some(function (s) { var q = Math.abs(wx - s.x); if (q > s.w) return false; var l = s.h * (1 - q / s.w); return s.up ? y - r < top(s.x) + l : y + r > bot(s.x) - l; }); }
  function step(dt) { t += dt; speed = Math.min(500, speed + dt * 4.2); d += speed * dt; G.add(speed * dt / 40);
    P.v += (hold ? -1450 : 1250) * dt; P.v = Math.max(-370, Math.min(370, P.v)); P.y += P.v * dt; safe = Math.max(0, safe - dt); spawn();
    var wx = d + X; tail.unshift({ x: wx, y: P.y }); if (tail.length > 34) tail.pop();
    items = items.filter(function (i) { if (Math.hypot(i.x - wx, i.y - P.y) < 34) { G.add(5); G.fx("star"); burst(i.x, i.y, "#ffd66b", 6); if (shield < 5 && ++shield === 5) { G.fx("shield"); G.pop("Schild!", X, P.y - 40, "#1c7c86"); } return false; } return i.x > d - 60; });
    spikes = spikes.filter(function (s) { return s.x > d - 100; });
    bits = bits.filter(function (b) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; });
    if (!safe && hit(wx, P.y, 13)) { burst(wx, P.y, "#ff9d6e", 22); if (shield >= 5) { shield = 0; safe = 1.5; G.fx("bump"); } else G.over(); }
    if (safe) { var a = top(wx) + 18, b = bot(wx) - 18; if (P.y < a) { P.y = a; P.v = 120; } if (P.y > b) { P.y = b; P.v = -120; } } }
  function burst(x, y, c, n) { while (n--) { var a = Math.random() * 6.3, v = 60 + Math.random() * 190; bits.push({ r: Math.random() * 6, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .4 + Math.random() * .5, c: c }); } }
  /* Kante der Schlucht: feste Punkte in der Welt mit kleinen Zacken, damit sie wie gebrochenes Eis wirkt */
  function edge(c, f) { for (var q = Math.floor(d / 26) - 1; q * 26 < d + W + 52; q++) { var j = Math.sin(q * 127.1) * 43758.5; c.lineTo(q * 26 - d, f(q * 26) + (j - Math.floor(j) - .5) * 9); } }
  function wall(c, f, up) {
    var far = up ? -12 : H + 12, i = I.eiswand; c.save(); c.beginPath(); c.moveTo(-60, far); edge(c, f); c.lineTo(W + 60, far); c.closePath();
    c.fillStyle = "#5c93c8"; c.fill(); c.clip();
    if (i) for (var x = -(d % 512); x < W; x += 512) for (var y = up ? 0 : H - 384; up ? y < H * .75 : y > H * .25 - 384; y += up ? 384 : -384) c.drawImage(i, x, y, 512.5, 384.5);
    var g = c.createLinearGradient(0, up ? 0 : H, 0, up ? H * .42 : H * .58); g.addColorStop(0, "#24508f88"); g.addColorStop(1, "#1d3f7a00"); c.fillStyle = g; c.fillRect(0, up ? 0 : H * .5, W, H * .5);
    c.lineJoin = "round"; [[64, "#d8f6ff26"], [34, "#d8f6ff38"], [up ? 13 : 20, up ? "#d5f6fccc" : "#f7fdfff2"]].forEach(function (l) { c.beginPath(); edge(c, f); c.lineWidth = l[0]; c.strokeStyle = l[1]; c.stroke(); });
    c.restore(); c.beginPath(); edge(c, f); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = "#1f6a8c"; c.stroke(); }
  function strip(c, i, par, y, h, w) { if (!i) return; for (var x = -((d * par) % w); x < W; x += w) c.drawImage(i, x, y, w + .5, h); }
  function sky(c) { var i = I.sky, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9cc8f5"); g.addColorStop(.6, "#d5e6fb"); g.addColorStop(1, "#fde3dc"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (i) { var w = H * 3, n = Math.floor(d * .03 / w), x = n * w - d * .03; for (; x < W; x += w, n++) { if (n % 2) { c.save(); c.translate(x + w, 0); c.scale(-1, 1); c.drawImage(i, 0, 0, w + 1, H); c.restore(); } else c.drawImage(i, x, 0, w + 1, H); } }
    if (I.planet) { var s = 160, z = W + 500, px = W * .72 - (d * .02) % z; if (px < -s) px += z; c.globalAlpha = .5; c.drawImage(I.planet, px, H / 2 - 150, s, s * .91); c.globalAlpha = 1; } }
  function spark(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (var a = 0; a < 8; a++) { var q = a * Math.PI / 4, l = a % 2 ? r * .28 : r; c.lineTo(x + Math.sin(q) * l, y - Math.cos(q) * l); } c.fill(); }
  function draw(c, w, h) { W = w; H = h; c.imageSmoothingQuality = "high"; sky(c);
    strip(c, I["berge-fern"], .12, H * .5 - 60, 260, 1095); strip(c, I["berge-nah"], .26, H * .5 + 10, 260, 1095);
    var g = c.createLinearGradient(0, H * .5 + 80, 0, H * .5 + 200); g.addColorStop(0, "#e6eefb00"); g.addColorStop(1, "#e6eefb"); c.fillStyle = g; c.fillRect(0, H * .5 + 80, W, H);
    spikes.forEach(function (s) { var x = s.x - d, b = s.up ? top(s.x) : bot(s.x), as = s.h / s.w / 2, i = I["kristall-" + (as < .95 ? 1 : as < 1.35 ? (s.k < .5 ? 2 : 3) : s.k < .4 ? 4 : 5)], z = s.w * 1.16, l = s.h + 14; if (x > W + 90) return;
      c.save(); c.translate(x, b); if (s.up) c.scale(1, -1);
      if (i) c.drawImage(i, -z, -s.h, z * 2, l); else { c.fillStyle = "#6fd0dc"; c.beginPath(); c.moveTo(-s.w, 14); c.lineTo(0, -s.h); c.lineTo(s.w, 14); c.fill(); } c.restore(); });
    wall(c, top, true); wall(c, bot, false);
    items.forEach(function (i) { var x = i.x - d, y = i.y + Math.sin(t * 4 + i.x) * 4; if (x > W + 40) return; c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2.2 + i.x) * .22); var z = 50 + Math.sin(t * 5 + i.x) * 3; if (I.splitter) c.drawImage(I.splitter, -z / 2, -z / 2, z, z); else spark(c, 0, 0, 17, "#ffc64e"); c.restore(); });
    /* Funkenspur entlang der Flugbahn */
    for (var i = tail.length - 1; i > 4; i--) { var a = tail[i], z = 1 - i / tail.length, o = Math.sin(a.x * 1.7) * 15 * (1.2 - z); c.globalAlpha = z * .9; spark(c, a.x - d - i * 2.4, a.y + o, 3 + 4 * z * Math.abs(Math.sin(a.x + t * 5)), i % 3 ? "#ffb14a" : "#fff0b0"); } c.globalAlpha = 1;
    bits.forEach(function (b) { c.globalAlpha = Math.min(1, b.t * 2.5); spark(c, b.x - d, b.y, 9 + 3 * Math.sin(t * 14 + b.r), b.c); }); c.globalAlpha = safe && Math.floor(t * 12) % 2 ? .45 : 1;
    var al = c.globalAlpha; c.save(); c.translate(X, P.y);
    /* Schweif: Bild mit Drehpunkt PX/PY = Mitte von Juno, zwei leicht flackernde Lagen */
    var sc = 54 / 120, sw = I.schweif; c.save(); c.rotate(P.v / 800);
    if (sw) [[1 + Math.sin(t * 13) * .05, 1 + Math.sin(t * 17) * .04, 1], [1.16 + Math.sin(t * 9 + 1) * .07, .9 + Math.sin(t * 21) * .06, .45]].forEach(function (f) { c.globalAlpha = al * f[2]; c.save(); c.scale(sc * f[0], sc * f[1]); c.drawImage(sw, -PX, -PY); c.restore(); }); c.restore(); c.globalAlpha = al;
    c.save(); c.rotate(P.v / 1300 + Math.sin(t * 3) * .04); if (I.juno) { var jw = 264 / 2 * sc, jh = 268 / 2 * sc; c.drawImage(I.juno, -jw / 2, -jh / 2, jw, jh); } else { c.fillStyle = "#9fdcee"; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); } c.restore();
    if (shield >= 5) { var r = 39 + Math.sin(t * 4), q = c.createRadialGradient(0, 0, r * .6, 0, 0, r); q.addColorStop(0, "#bff4ff00"); q.addColorStop(1, "#8fe6f7a0"); c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = "#2fa3bd"; c.lineWidth = 2.5; c.stroke(); c.strokeStyle = "#ffffffe6"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, r - 6, 3.6, 4.5); c.stroke(); c.lineCap = "butt"; }
    c.restore(); c.globalAlpha = 1;
    var hy = H > W ? 124 : 86; c.fillStyle = "#ffffffd9"; c.beginPath(); c.arc(W / 2 - 46, hy, 15, Math.PI / 2, Math.PI * 1.5); c.arc(W / 2 + 46, hy, 15, -Math.PI / 2, Math.PI / 2); c.fill();
    for (i = 0; i < 5; i++) { if (i < shield && I.splitter) c.drawImage(I.splitter, W / 2 - 44 + i * 22 - 15, hy - 15, 30, 30); else spark(c, W / 2 - 44 + i * 22, hy, 9, i < shield ? "#ffb52e" : "#b9cbe2"); } }
  var G = ArcadeGame({ id: "kometenritt", title: "Kometenritt", how: "Finger halten: Juno steigt. Loslassen: Juno sinkt. Fünf goldene Splitter geben dir ein Schutzschild.", chips: 35, tempo: 112,
    song: [N * 2, 0, A * 2, C * 2, 0, A * 2, N * 2, 0, 440, 0, 523, 659, 0, 523, 440, 0, 349, 0, 440, 523, 0, 440, 349, 0, 392, 494, 587, 0, 494, 0, 392, 0], bass: [131, 110, 87, 98],
    reset: reset, step: step, draw: draw, down: function () { hold = 1; }, up: function () { hold = 0; } });
  window.__game = { get y() { return P.y; }, aim: function () { var wx = d + X + 70, y = mid(wx); spikes.forEach(function (s) { if (s.x > d + X - 50 && s.x < d + X + 230) y = mid(s.x) + (s.up ? 1 : -1) * gap(s.x) * .2; }); return y; }, G: G };
})();
