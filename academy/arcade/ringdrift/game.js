/* Ringdrift – der Eisschlitten „Flitz“ kreist auf drei Ringen um einen Planeten. Tippen = nächste Ringbahn
   (innen → Mitte → außen → Mitte → innen). Eisbrocken versperren Bahnen; knappes Ausweichen gibt Extrapunkte. */
(function () {
  var R = [152, 203, 254], NG = 7, S2 = Math.PI * 2, a, w, ring, dir, r, gates, orbs, combo, tapAt, from, bits, trail, t = 0, passed, stars = [];
  for (var i = 0; i < 90; i++) stars.push([Math.random(), Math.random(), Math.random() * 2 + .6]);
  function fill(g) { var two = passed > 14 && Math.random() < Math.min(.4, passed / 150), o = Math.floor(Math.random() * 3); g.b = [0, 0, 0]; if (two) { g.b = [1, 1, 1]; g.b[o] = 0; } else g.b[o] = 1; g.ok = false; }
  function orb(o) { o.r = Math.floor(Math.random() * 3); o.on = Math.random() < .75; }
  function reset() { a = -Math.PI / 2; w = .95; ring = 1; dir = 1; r = R[1]; combo = 0; tapAt = -9; from = -1; bits = []; trail = []; passed = 0; gates = []; orbs = [];
    for (var i = 0; i < NG; i++) { var g = { at: a + (i + 1.4) * S2 / NG, b: [0, 0, 0] }; if (i) fill(g); gates.push(g); var o = { at: a + (i + .9) * S2 / NG }; orb(o); orbs.push(o); } }
  function tap() { from = ring; tapAt = t; if (ring + dir > 2 || ring + dir < 0) dir = -dir; ring += dir; G.fx("swap"); }
  function nextDir() { return ring + dir > 2 || ring + dir < 0 ? -dir : dir; }
  function burst(n, c) { var x = Math.cos(a) * r, y = Math.sin(a) * r; while (n--) { var q = Math.random() * 6.3, v = 50 + Math.random() * 170; bits.push({ x: x, y: y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t: .4 + Math.random() * .5, c: c }); } }
  function step(dt) { t += dt; w = Math.min(1.5, w + dt * .008); a += w * dt; r += (R[ring] - r) * Math.min(1, dt * 22);
    trail.unshift([a, r]); if (trail.length > 26) trail.pop(); bits = bits.filter(function (b) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; });
    for (var i = 0; i < NG; i++) { var g = gates[i], o = orbs[i];
      if (a >= g.at) { var hit = g.b.some(function (z, j) { return z && Math.abs(r - R[j]) < 23; }), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
        if (hit) { burst(26, "#8fd8ee"); g.at += S2; return G.over(); }
        passed++; G.add(10);
        if (t - tapAt < .34 && from >= 0 && g.b[from]) { combo = Math.min(5, combo + 1); G.add(10 * combo); G.fx("close"); G.pop("Knapp! ×" + combo, px, py - 26, "#fff"); burst(8, "#ffd66b"); } else if (g.b.some(Boolean) && t - tapAt < 1) combo = 0;
        g.at += S2; g.w = 1; }
      if (g.w && a > g.at - S2 + Math.PI * .75) { g.w = 0; fill(g); }
      if (a >= o.at) { if (o.on && Math.abs(r - R[o.r]) < 24) { G.add(5); G.fx("star"); burst(6, "#ffd66b"); } o.on = false; o.at += S2; o.w = 1; }
      if (o.w && a > o.at - S2 + Math.PI * .75) { o.w = 0; orb(o); } } }
  var cx = 300, cy = 320;
  function draw(c, W, H) { cx = W / 2; cy = H / 2 + (H > W ? 0 : 24); var z = H > W ? 1 : .98; var g = c.createRadialGradient(cx, cy, 60, cx, cy, Math.max(W, H) * .75); g.addColorStop(0, "#8fb8ec"); g.addColorStop(.5, "#5b7fc4"); g.addColorStop(1, "#3c5596"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffffffaa"; stars.forEach(function (s) { c.fillRect(s[0] * W, s[1] * H, s[2], s[2]); });
    c.save(); c.translate(cx, cy); c.scale(z, z);
    ["#ffe2b8", "#ffcf9e", "#ffe9cf"].forEach(function (f, i) { c.strokeStyle = f; c.globalAlpha = .82; c.lineWidth = 38; c.beginPath(); c.arc(0, 0, R[i], 0, 7); c.stroke(); c.globalAlpha = .4; c.strokeStyle = "#d58f57"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R[i] - 7, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, R[i] + 8, 0, 7); c.stroke(); }); c.globalAlpha = 1;
    c.fillStyle = "#ef8f62"; c.beginPath(); c.arc(0, 0, 96, 0, 7); c.fill(); c.save(); c.clip(); ["#f7ad7c", "#e27a52", "#ffc794"].forEach(function (f, i) { c.fillStyle = f; c.beginPath(); c.ellipse(Math.sin(t * .3 + i) * 14, -44 + i * 42, 120, 11 + i * 2, .12, 0, 7); c.fill(); }); c.restore();
    c.fillStyle = "#172e50"; c.beginPath(); c.arc(-20, -8, 6, 0, 7); c.arc(20, -8, 6, 0, 7); c.fill(); c.strokeStyle = "#172e50"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.arc(0, 4, 14, .35, 2.8); c.stroke();
    orbs.forEach(function (o) { if (!o.on) return; c.fillStyle = "#fff"; c.beginPath(); c.arc(Math.cos(o.at) * R[o.r], Math.sin(o.at) * R[o.r], 10, 0, 7); c.fill(); c.fillStyle = "#f29a1f"; c.beginPath(); c.arc(Math.cos(o.at) * R[o.r], Math.sin(o.at) * R[o.r], 7, 0, 7); c.fill(); });
    gates.forEach(function (q) { if (q.w) return; q.b.forEach(function (b, j) { if (!b) return; c.save(); c.rotate(q.at); c.translate(R[j], 0); c.fillStyle = "#2f7fa8"; poly(c, 21); c.fillStyle = "#b9f0ff"; c.translate(-3, -3); poly(c, 14); c.restore(); }); });
    for (var i = trail.length - 1; i > 0; i--) { c.globalAlpha = (1 - i / trail.length) * .6; c.fillStyle = "#fff"; c.beginPath(); c.arc(Math.cos(trail[i][0]) * trail[i][1], Math.sin(trail[i][0]) * trail[i][1], 9 * (1 - i / trail.length) + 1, 0, 7); c.fill(); }
    bits.forEach(function (b) { c.globalAlpha = Math.min(1, b.t * 2.5); c.fillStyle = b.c; c.fillRect(b.x - 4, b.y - 4, 8, 8); }); c.globalAlpha = 1;
    c.save(); c.rotate(a); c.translate(r, 0); var n = nextDir(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(n * 31, 0); c.lineTo(n * 21, -6); c.lineTo(n * 21, 6); c.fill();
    c.fillStyle = "#7a3fb8"; c.beginPath(); c.moveTo(0, 23); c.quadraticCurveTo(17, 4, 11, -17); c.lineTo(-11, -17); c.quadraticCurveTo(-17, 4, 0, 23); c.fill(); c.fillStyle = "#d9c2ff"; c.beginPath(); c.arc(0, 2, 7, 0, 7); c.fill(); c.restore(); c.restore(); }
  function poly(c, s) { c.beginPath(); for (var i = 0; i < 6; i++) { var q = i * S2 / 6 + .3, l = s * (i % 2 ? .86 : 1); c.lineTo(Math.cos(q) * l, Math.sin(q) * l); } c.fill(); }
  var G = ArcadeGame({ id: "ringdrift", title: "Ringdrift", how: "Tippe, um die Ringbahn zu wechseln. Der weiße Pfeil zeigt, wohin es geht. Weiche den Eisbrocken aus: Je knapper, desto mehr Punkte.", chips: 45, tempo: 100,
    song: [330, 0, 494, 0, 587, 494, 0, 440, 0, 370, 0, 494, 0, 440, 370, 0, 294, 0, 440, 0, 554, 440, 0, 370, 0, 330, 0, 415, 494, 0, 415, 0], bass: [82, 92, 73, 82], reset: reset, step: step, draw: draw, down: tap });
  window.__game = { need: function () { var g = gates.slice().sort(function (p, q) { return p.at - q.at; })[0]; return g.at - a < .5 * w && t - tapAt > .1 && g.b[ring]; }, tap: tap, G: G };
})();
