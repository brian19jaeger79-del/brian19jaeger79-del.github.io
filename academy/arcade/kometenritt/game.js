/* Kometenritt – der kleine Komet Juno fliegt durch eine Kristallschlucht. Halten = steigen, loslassen = sinken.
   Fünf Splitter ergeben ein Schutzschild, das einen Stoß abfängt. */
(function () {
  var W = 900, H = 600, X, P, items, spikes, tail, d, speed, hold = 0, shield, bits, safe, t = 0, sx, seed;
  var N = 262, A = 330, C = 392;
  function mid(x) { return H / 2 + Math.sin(x / 430 + seed) * 85 + Math.sin(x / 210 + seed * 2) * 26; }
  function gap(x) { return Math.max(250, 410 - x / 130); }
  function top(x) { return mid(x) - gap(x) / 2 + Math.sin(x / 47) * 7; }
  function bot(x) { return mid(x) + gap(x) / 2 + Math.sin(x / 53 + 2) * 7; }
  function reset(w, h) { W = w; H = h; seed = Math.random() * 6; d = 0; speed = 255; X = Math.min(230, W * .26); P = { y: mid(X), v: 0 }; items = []; spikes = []; tail = []; bits = []; shield = 0; safe = 0; hold = 0; sx = 1300; }
  function spawn() { while (sx < d + W + 500) { var up = Math.random() < .5, g = gap(sx);
      spikes.push({ x: sx, up: up, h: g * (.2 + Math.random() * .17), w: 34 + Math.random() * 20 });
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
  function burst(x, y, c, n) { while (n--) { var a = Math.random() * 6.3, v = 60 + Math.random() * 190; bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .4 + Math.random() * .5, c: c }); } }
  function wall(c, f, edge, fill, line) { c.beginPath(); c.moveTo(-10, edge); for (var x = -10; x <= W + 14; x += 14) c.lineTo(x, f(d + x)); c.lineTo(W + 14, edge); c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = 5; c.strokeStyle = line; c.stroke(); }
  function draw(c, w, h) { W = w; H = h; var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#bfe3ff"); g.addColorStop(.55, "#fde9da"); g.addColorStop(1, "#ffd9c4"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (var L = 0; L < 2; L++) { c.fillStyle = L ? "#e9c6d8aa" : "#d9cdf0aa"; c.beginPath(); c.moveTo(0, H); for (var x = 0; x <= W + 20; x += 20) { var q = (d * (L ? .3 : .15) + x) / (L ? 120 : 170); c.lineTo(x, H * (L ? .62 : .5) + Math.sin(q) * 46 + Math.abs(Math.sin(q * 2.3)) * -50); } c.lineTo(W + 20, H); c.fill(); }
    spikes.forEach(function (s) { var x = s.x - d, b = s.up ? top(s.x) - 14 : bot(s.x) + 14, e = s.up ? top(s.x) + s.h : bot(s.x) - s.h;
      c.fillStyle = "#55c2c4"; c.beginPath(); c.moveTo(x - s.w, b); c.lineTo(x, e); c.lineTo(x + s.w, b); c.fill(); c.fillStyle = "#a9ebe4"; c.beginPath(); c.moveTo(x - s.w * .55, b); c.lineTo(x, e); c.lineTo(x + s.w * .05, b); c.fill(); });
    wall(c, top, -10, "#3b4f86", "#7fd6d6"); wall(c, bot, H + 10, "#3b4f86", "#7fd6d6");
    items.forEach(function (i) { var x = i.x - d, y = i.y + Math.sin(t * 4 + i.x) * 4; c.save(); c.translate(x, y); c.rotate(t * 1.5 + i.x); c.fillStyle = "#fff3c4"; c.fillRect(-10, -10, 20, 20); c.fillStyle = "#ffb52e"; c.fillRect(-7, -7, 14, 14); c.restore(); });
    for (var i = tail.length - 1; i > 0; i--) { var a = tail[i], z = 1 - i / tail.length; c.globalAlpha = z * .55; c.fillStyle = i % 3 ? "#ff9d5c" : "#ffd27a"; c.beginPath(); c.arc(a.x - d - i * 1.2, a.y, 15 * z + 1, 0, 7); c.fill(); } c.globalAlpha = 1;
    bits.forEach(function (b) { c.globalAlpha = Math.min(1, b.t * 2.5); c.fillStyle = b.c; c.fillRect(b.x - d - 4, b.y - 4, 8, 8); }); c.globalAlpha = safe && Math.floor(t * 12) % 2 ? .45 : 1;
    c.save(); c.translate(X, P.y); c.rotate(P.v / 900); if (shield >= 5) { c.strokeStyle = "#1fa7b0"; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 29, 0, 7); c.stroke(); }
    c.fillStyle = "#ff7b45"; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.fillStyle = "#ffc06a"; c.beginPath(); c.arc(4, -3, 12, 0, 7); c.fill();
    c.fillStyle = "#172e50"; c.beginPath(); c.arc(5, -4, 3, 0, 7); c.arc(13, -3, 3, 0, 7); c.fill(); c.strokeStyle = "#172e50"; c.lineWidth = 2; c.beginPath(); c.arc(9, 3, 4, .3, 2.6); c.stroke(); c.restore(); c.globalAlpha = 1;
    for (i = 0; i < 5; i++) { c.fillStyle = i < shield ? "#ffb52e" : "#ffffff88"; c.beginPath(); c.arc(W / 2 - 36 + i * 18, 84, 6, 0, 7); c.fill(); } }
  var G = ArcadeGame({ id: "kometenritt", title: "Kometenritt", how: "Finger halten: Juno steigt. Loslassen: Juno sinkt. Fünf goldene Splitter geben dir ein Schutzschild.", chips: 35, tempo: 112,
    song: [N * 2, 0, A * 2, C * 2, 0, A * 2, N * 2, 0, 440, 0, 523, 659, 0, 523, 440, 0, 349, 0, 440, 523, 0, 440, 349, 0, 392, 494, 587, 0, 494, 0, 392, 0], bass: [131, 110, 87, 98],
    reset: reset, step: step, draw: draw, down: function () { hold = 1; }, up: function () { hold = 0; } });
  window.__game = { get y() { return P.y; }, aim: function () { var wx = d + X + 70, y = mid(wx); spikes.forEach(function (s) { if (s.x > d + X - 50 && s.x < d + X + 230) y = mid(s.x) + (s.up ? 1 : -1) * gap(s.x) * .2; }); return y; }, G: G };
})();
