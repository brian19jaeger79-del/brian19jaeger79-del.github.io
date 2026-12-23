/* Traktorstrahl – Bergungsgleiter „Magnetta“ schwingt sich am Strahl von Asteroid zu Asteroid.
   Halten = Strahl, Loslassen = Abflug und Raketensalve auf Minen, Drohnen und Piratenkreuzer. Hinten frisst ein Schwarzes Loch auf. */
(function () {
  "use strict";
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, FLOOR = 300;
  var MO = (window.ACA_MODELS && window.ARC && ACA_MODELS.m[ARC.worn().m]) || null; /* gewähltes Modell, siehe modelle.js */
  var SHIP = S(MO && MO.txt || `
.rr.............
.r6rr...........
..r66rrrrr......
..866666ppprr...
9a8777777cpp7rr.
aa87777777ccp777
9a8666666iiirr..
..8qqqqqqqqq....
..q5qqqqq.......
.q5qq...........
.qq.............
`), MINE = S(`
.....66
.....qq
.q...qr
..6qqqq
...qrrr
..qr666
66qr6rr
qqqrr88
`, { mir: 1 }), DRONE = S(`
...rrrr
..r6666
.r66rrr
qr6r888
qrrr8aa
qrrr888
.qrrrrr
..qqqqq
.hh..qq
hl.....
`, { mir: 1 }), CRUISER = S(`
..............nnn.........
...........nnnoonn........
........888888888888......
.....jj8eeeeeeeeeee888....
q99jj8888888888888888888..
aa9j88j7788j7788j7788j8888
q99jj888888888888888888jj.
.....jjjjjjjjjjjjjjjjjj...
.......kqqqqqqqqqqqk......
.........k99k...k99k......
`), GEM = S(`
...a...
..a7a..
.a7a99.
a7aaa99
9aaa994
.9a994.
..994..
...4...
`), SAT = S(`
iiiii.....rr.....iiiii
icpci....r66r....icpci
ipccirrrr6776rrrripcci
icpci...r6666r...icpci
iiiiirrrr6886rrrriiiii
ipcci...r6886r...ipcci
icpci....qrrq....icpci
iiiii.....qq.....iiiii
`), MISS = S(`
8.66..
.8776a
8.66..
`), ROCKS = [], CRACK = [];
  for (var i = 0; i < 5; i++) { ROCKS.push(PX.rock(10 + i * 1.6, i % 2 ? ["#16324f", "#245a7a", "#3f93a8", "#7fd0cf", "#d8fff0"] : null, i * 5 + 1)); CRACK.push(PX.rock(10 + i, ["#4a1414", "#8f2f1c", "#d9652b", "#ffa04a", "#ffe08a"], i * 9 + 4)); }
  var sky, far, stars = PX.stars(130), planet = PX.planet(46, ["#0b2540", "#0f4a5e", "#148a86", "#4fd6a4", "#b8ffd0"], { seed: 6 }), ringed = PX.planet(18, ["#3a1240", "#7a2f7a", "#c56cf0", "#ffb8f0"], { band: 1, seed: 3 });
  function size(w, h) { sky = PX.sky(w, h, ["#050518", "#0a0c2e", "#0f1a4a", "#152a5e", "#1d3f70"], ["#1a1f66", "#46238a", "#8a2f9a", "#d0508f"]); far = [];
    for (var i = 0; i < 26; i++) far.push({ im: PX.rock(rnd(2, 5), ["#141a44", "#232c66", "#39458a"], i), x: Math.random(), y: rnd(.05, .9), v: rnd(.2, .42) }); }
  var p, anchors, foes, orbs, items, miss, hook, len, hearts, safe, gems, turbo, hole, cam, camY, nextA, nextF, best, t, gone, a, held, swing, streak, lastA, trail, big;
  function reset() { p = { x: 60, y: 120, vx: 150, vy: -120 }; anchors = []; foes = []; orbs = []; items = []; miss = []; hook = null; hearts = 3; safe = 1; gems = 0; turbo = 0; hole = -260; cam = -40; camY = 0; nextA = 125; nextF = 520; best = 60; t = 0; gone = false; a = 0; held = false; swing = 0; streak = 0; lastA = null; trail = []; big = 2600; }
  function spawn() { while (nextA < cam + V.w + 160) { var d = nextA, k = d > 900 && Math.random() < Math.min(.45, d / 12000) ? "crack" : Math.random() < .16 ? "sat" : "rock", im = k === "crack" ? PX.pick(CRACK) : k === "sat" ? SAT : PX.pick(ROCKS), y = rnd(70, 135);
      anchors.push({ x: d, y: y, k: k, im: im, r: k === "sat" ? 8 : im.width / 2.6, life: 1.7, a: 0, w: rnd(-.4, .4), o: rnd(0, 6) });
      if (Math.random() < .75) { var n = 5, R = rnd(62, 84); for (var i = 0; i < n; i++) { var q = .5 + i / (n - 1) * 2.1; items.push({ k: "gem", x: d + 6 - Math.cos(q) * R, y: y + Math.sin(q) * R }); } }
      if (d > 700 && Math.random() < .1) items.push({ k: PX.pick(["heart", "turbo"]), x: d + 60, y: y - rnd(10, 40) });
      nextA += rnd(105, 140) + Math.min(38, d / 260); }
    while (nextF < cam + V.w + 120) { var f = nextF; if (f > big) { big += 2600; foes.push({ k: "cruiser", x: f + 60, y: 70, r: 14, hp: 6, cd: 1.5, t: 0 }); PX.fx("warn"); } else if (Math.random() < .55) foes.push({ k: "mine", x: f, y: rnd(60, 235), r: 8, hp: 1, t: rnd(0, 6) }); else foes.push({ k: "drone", x: f, y: rnd(90, 190), y0: rnd(95, 185), r: 8, hp: 1, t: rnd(0, 6), cd: rnd(1, 3) }); nextF += rnd(150, 270) - Math.min(100, f / 70); } }
  function pickA() { var b = null, bs = 1e9; anchors.forEach(function (q) { if (q.dead) return; var dx = q.x - p.x, d = Math.hypot(dx, q.y - p.y); if (d > 165 || dx < -45 || q.y > p.y + 40) return; var s = Math.abs(dx - 55) + d * .35 + (q === lastA ? 45 : 0); if (s < bs) { bs = s; b = q; } }); return b; }
  function grab() { var q = pickA(); if (!q) return; hook = q; len = Math.max(30, Math.hypot(q.x - p.x, q.y - p.y)); swing = 0; PX.fx("hook"); PX.spark(q.x, q.y, 8, ["#fff", "#7dffb0", "#12c2b0"], 60); }
  function release(fire) { if (!hook) return; lastA = hook; hook = null; if (fire === false) return; if (p.vx > 0) { p.vy -= 34; p.vx += 14; } var T = foes.filter(function (f) { return !f.dead && f.x > p.x - 40 && f.x < cam + V.w + 10; }).sort(function (u, v) { return Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y); }), n = 2; for (var i = 0; i < n; i++) miss.push({ x: p.x, y: p.y, a: a + (i ? .5 : -.5), t: 1.6, f: T[i] || T[0] }); PX.fx("shoot"); }
  function hurt(up) { if (gone || safe > 0 && !up) return; if (safe <= 0) { hearts--; PX.fx("hurt"); PX.shake(6); PX.spark(p.x, p.y, 20, ["#fff1e8", "#ff004d", "#7e2553"], 120); } safe = 1.8; streak = 0; release(false); if (up) { p.vy = -300; p.vx = Math.max(120, p.vx * .7); PX.fx("jump"); } if (hearts <= 0) { gone = true; PX.boom(p.x, p.y, 28, { col: ["#8a90ab", "#ff004d", "#29adff"], g: 60 }); PX.over(); } }
  function kill(f, pts) { f.dead = true; streak = Math.min(5, streak + 1); pts *= streak; PX.add(pts); PX.pop("+" + pts + (streak > 1 ? " x" + streak : ""), f.x, f.y - 14); PX.boom(f.x, f.y, f.r * (f.k === "cruiser" ? 2 : 1.5), { col: ["#8a90ab", "#ff004d", "#454b63"], g: 50 }); if (f.k === "cruiser") { for (var i = 0; i < 5; i++) PX.boom(f.x + rnd(-22, 22), f.y + rnd(-9, 9), rnd(10, 20)); items.push({ k: hearts < 3 ? "heart" : "turbo", x: f.x + 40, y: f.y + 40 }); } }
  function step(dt) { t += dt; safe = Math.max(0, safe - dt); turbo = Math.max(0, turbo - dt); spawn();
    if (on.fire) { if (!hook) grab(); held = true; } else if (held) { held = false; release(true); }
    var sp = Math.hypot(p.vx, p.vy), m = turbo > 0 ? 360 : 285;
    p.vy += 245 * dt; if (hook) { var u = p.vx / (sp || 1), v = p.vy / (sp || 1), dir = p.vx >= -25 || p.y > hook.y + 20 && p.vx > -60 ? 1 : 0; if (sp < m) { p.vx += u * 95 * dt * dir; p.vy += v * 95 * dt * dir; } if (p.y > hook.y && p.vx < 60) p.vx += 130 * dt; }
    else if (p.vx < 105) p.vx += 90 * dt; if (turbo > 0) { p.vx += 200 * dt; if (!hook && p.y > 200) p.vy -= 520 * dt; }
    sp = Math.hypot(p.vx, p.vy); if (sp > m) { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (hook) { if (hook.k === "crack") { hook.life -= dt; if (Math.random() < .2) PX.spark(hook.x, hook.y + 6, 1, ["#ffa04a", "#8f2f1c"], 30, { g: 150, z: 2 }); if (hook.life <= 0) { PX.boom(hook.x, hook.y, 15, { col: ["#ffa04a", "#d9652b"] }); hook.dead = true; release(false); held = false; on.fire = false; } } }
    if (hook) { len = Math.max(34, len - dt * 26); var dx = p.x - hook.x, dy = p.y - hook.y, d = Math.hypot(dx, dy) || 1; if (d > len) { dx /= d; dy /= d; p.x = hook.x + dx * len; p.y = hook.y + dy * len; var r = p.vx * dx + p.vy * dy; if (r > 0) { p.vx -= r * dx; p.vy -= r * dy; } } }
    if (p.y < -60) { p.y = -60; p.vy = Math.max(0, p.vy); } if (p.x > best) { PX.add((p.x - best) / 8); best = p.x; }
    a += Math.atan2(Math.sin(Math.atan2(p.vy, Math.max(40, p.vx)) - a), Math.cos(Math.atan2(p.vy, Math.max(40, p.vx)) - a)) * Math.min(1, dt * 10);
    if (p.y > FLOOR - 14) { p.y = FLOOR - 15; if (turbo > 0) p.vy = -240; else hurt(true); if (gone) return; }
    trail.unshift([p.x - Math.cos(a) * 9, p.y - Math.sin(a) * 9]); if (trail.length > 46) trail.pop();
    if (Math.random() < .5) PX.spark(p.x - Math.cos(a) * 9, p.y - Math.sin(a) * 9, 1, turbo > 0 ? ["#fff", "#ffec27", "#ff77a8"] : ["#fff1e8", "#ffa300", "#ff004d", "#2b2a6b"], 30, { t: .4 });
    hole = Math.max(hole + (58 + Math.min(80, best / 90)) * dt, cam - 130); if (p.x < hole + 18) { p.vx = 260; p.vy = -170; p.x = hole + 22; hurt(); if (gone) return; }
    cam += (p.x - V.w * (V.w > V.h ? .33 : .27) + (hook ? 0 : 10) - cam) * Math.min(1, dt * 5); camY += (PX.clamp(p.y - V.h * .5, -400, FLOOR + 22 - V.h) - camY) * Math.min(1, dt * 4);
    foes = foes.filter(function (f) { if (f.dead) return false; f.t += dt; f.fl = Math.max(0, (f.fl || 0) - dt); if (f.k === "mine") f.y += Math.sin(f.t * 2) * 6 * dt; if (f.k === "drone") { f.y = f.y0 + Math.sin(f.t * 1.6) * 34; f.cd -= dt; if (f.cd < 0 && f.x > p.x + 30 && f.x < cam + V.w) { f.cd = 2.8; shoot(f, 80); } }
      if (f.k === "cruiser") { if (f.x < cam + V.w - 40) f.x += (Math.max(70, p.vx * .8) - 8) * dt; f.y = 62 + Math.sin(f.t) * 26; f.cd -= dt; if (f.cd < 0 && f.x < cam + V.w) { f.cd = 1.5; shoot(f, 95); } }
      if (Math.hypot(f.x - p.x, f.y - p.y) < f.r + 7) { if (turbo > 0) { kill(f, 30); return false; } if (safe <= 0) { hurt(); PX.boom(f.x, f.y, f.r * 1.4); if (f.k !== "cruiser") return false; } } return f.x > cam - 40; });
    function shoot(f, v) { var q = Math.atan2(p.y - f.y, p.x + p.vx * .5 - f.x); orbs.push({ x: f.x, y: f.y, vx: Math.cos(q) * v + 20, vy: Math.sin(q) * v, t: 5 }); PX.fx("laser"); }
    orbs = orbs.filter(function (o) { o.t -= dt; o.x += o.vx * dt; o.y += o.vy * dt; if (Math.hypot(o.x - p.x, o.y - p.y) < 9) { hurt(); return false; } return o.t > 0 && o.x > cam - 20; });
    miss = miss.filter(function (s) { s.t -= dt; if (s.f && !s.f.dead) { var q = Math.atan2(s.f.y - s.y, s.f.x - s.x); s.a += Math.atan2(Math.sin(q - s.a), Math.cos(q - s.a)) * Math.min(1, dt * 9); } s.x += Math.cos(s.a) * 370 * dt; s.y += Math.sin(s.a) * 370 * dt; if (Math.random() < .6) PX.spark(s.x, s.y, 1, ["#fff1e8", "#ffa300", "#5f574f"], 14, { t: .35 });
      for (var i = 0; i < foes.length; i++) { var f = foes[i]; if (!f.dead && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 5) { f.hp--; f.fl = .08; PX.boom(s.x, s.y, 7); if (f.hp <= 0) kill(f, f.k === "cruiser" ? 150 : 25); return false; } } return s.t > 0; });
    items = items.filter(function (i) { if (Math.hypot(i.x - p.x, i.y - p.y) < 17) { if (i.k === "gem") { PX.add(5); gems++; PX.fx("coin"); if (gems >= 15) { gems = 0; go(); } } else { PX.fx("power"); if (i.k === "heart") { hearts = Math.min(3, hearts + 1); PX.pop("REPARIERT", i.x, i.y - 12, "#ff77a8"); } else go(); } PX.spark(i.x, i.y, 7, ["#fff", "#ffec27", "#ffa300"], 70); return false; } return i.x > cam - 20; });
    function go() { turbo = 4.5; PX.pop("TURBO!", p.x, p.y - 20, "#8fd4ff"); PX.fx("power"); }
    anchors = anchors.filter(function (q) { q.a += q.w * dt; return !q.dead && q.x > cam - 60; }); if (hook && anchors.indexOf(hook) < 0) hook = null; }
  function draw(c, w, h, mode) { if (!sky) size(w, h); var T = PX.time(), menu = mode === "menu"; if (menu) { cam += .5; camY = PX.clamp(120 - h * .5, -400, FLOOR + 22 - h); spawn(); anchors = anchors.filter(function (q) { return q.x > cam - 60; }); }
    c.drawImage(sky, 0, 0); PX.drawStars(c, stars, cam * .3, h, T); c.drawImage(planet, Math.round(w * .62 - (cam * .015) % (w + 120)), Math.round(h * .34)); var rx = Math.round(w * .22 - (cam * .02) % (w * .5)), ry = Math.round(h * .2); c.drawImage(ringed, rx, ry); for (var z = -28; z <= 28; z++) { var yy = Math.sqrt(1 - z * z / 800) * 6; c.fillStyle = z % 3 ? "#ffb8f0" : "#c56cf0"; if (Math.abs(z) > 17) c.fillRect(rx + 19 + z, Math.round(ry + 19 - yy + z * .3), 1, 1); c.fillRect(rx + 19 + z, Math.round(ry + 19 + yy + z * .3), 1, 2); }
    far.forEach(function (f) { var x = ((f.x * (w + 40) - cam * f.v) % (w + 40) + w + 40) % (w + 40) - 20; c.drawImage(f.im, Math.round(x), Math.round(f.y * h)); });
    var cx = Math.floor(cam), cy = Math.floor(camY), i, fy = FLOOR - cy;
    for (i = 0; i < w; i++) { var X = cx + i, y = fy - 8 + Math.sin(X / 17 + T * 2) * 3 + Math.sin(X / 7 - T * 3) * 2; if (y < h) { c.fillStyle = "#fff1e8"; c.fillRect(i, Math.round(y), 1, 1); c.fillStyle = "#ff77a8"; c.fillRect(i, Math.round(y) + 1, 1, 3); c.fillStyle = "#c2307a"; c.fillRect(i, Math.round(y) + 4 + ((X + (T * 20 | 0)) % 3), 1, 7); c.fillStyle = "#7e2553"; c.fillRect(i, Math.round(y) + 10 + (X % 4), 1, 12); c.fillStyle = "#3a1240"; c.fillRect(i, Math.round(y) + 22, 1, h); } }
    items.forEach(function (g) { var x = g.x - cx, y = g.y - cy + Math.sin(T * 4 + g.x) * 1.5; if (g.k === "gem") return PX.put(c, GEM, x, y); PX.circle(c, x, y, 10, Math.floor(T * 5) % 2 ? "#fff" : g.k === "heart" ? "#ff77a8" : "#29adff"); if (g.k === "heart") PX.put(c, PX.HEART, x, y); else PX.text(c, "T", x + 1, y - 4, { c: "#8fd4ff" }); });
    var next = !menu && !hook && mode === "play" ? pickA() : null;
    anchors.forEach(function (q) { var x = q.x - cx + (q === hook && q.k === "crack" ? rnd(-1, 1) : 0), y = q.y - cy + Math.sin(T + q.o) * 1.5; PX.put(c, q.im, x, y, { a: q.k === "sat" ? Math.sin(T * .5 + q.o) * .3 : Math.round(q.a * 6) / 6 }); if (q === next) { var r = q.im.width / 2 + 4 + Math.sin(T * 8); [0, 1, 2, 3].forEach(function (k) { var e = T * 2 + k * 1.571; c.fillStyle = "#7dffb0"; c.fillRect(Math.round(x + Math.cos(e) * r) - 1, Math.round(y + Math.sin(e) * r) - 1, 3, 3); }); } });
    if (hook && !gone) { var x0 = p.x - cx, y0 = p.y - cy, x1 = hook.x - cx, y1 = hook.y - cy, D = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / D, ny = (x1 - x0) / D; for (i = 0; i < D; i++) { var k = i / D, s = Math.sin(i * .35 - T * 26) * 3 * Math.sin(k * 3.14), bx = x0 + (x1 - x0) * k, by = y0 + (y1 - y0) * k; c.fillStyle = "#12c2b0"; c.fillRect(Math.round(bx + nx * s), Math.round(by + ny * s), 1, 1); c.fillStyle = "#7dffb0"; c.fillRect(Math.round(bx - nx * s), Math.round(by - ny * s), 1, 1); c.fillStyle = "#fff"; c.fillRect(Math.round(bx), Math.round(by), 1, 1); } PX.circle(c, x1, y1, hook.im.width / 2 + 2 + Math.sin(T * 20), "#7dffb0"); }
    foes.forEach(function (f) { var o = { flash: f.fl > 0 }, x = f.x - cx, y = f.y - cy; if (f.k === "mine") { PX.put(c, MINE, x, y, o); if (Math.floor(T * 4 + f.t) % 2) { PX.disc(c, x, y, 2, "#ff77a8"); PX.circle(c, x, y, 11, "#7e2553"); } } else if (f.k === "drone") PX.put(c, DRONE, x, y, o); else { o.fx = 1; PX.put(c, CRUISER, x, y, o); PX.bar(c, x - 14, y - 16, 28, f.hp / 6, "#ff004d"); } });
    orbs.forEach(function (o) { PX.disc(c, o.x - cx, o.y - cy, 3, "#ff004d"); PX.disc(c, o.x - cx, o.y - cy, 1.5, Math.floor(T * 16) % 2 ? "#fff" : "#ffa300"); });
    miss.forEach(function (s) { PX.put(c, MISS, s.x - cx, s.y - cy, { a: s.a }); });
    if (!gone) { for (i = trail.length - 1; i > 0; i -= 2) { c.fillStyle = turbo > 0 ? ["#ff004d", "#ffa300", "#ffec27", "#00e436", "#29adff", "#c56cf0"][(i >> 1) % 6] : i < 12 ? "#29adff" : i < 28 ? "#065ab5" : "#1d2b53"; if (!menu) c.fillRect(Math.round(trail[i][0] - cx), Math.round(trail[i][1] - cy), turbo > 0 ? 3 : 1, turbo > 0 ? 3 : 1); }
      if (!(safe > 0 && Math.floor(T * 14) % 2 && mode === "play")) PX.put(c, SHIP, menu ? w * .3 : p.x - cx, menu ? h * .5 + Math.sin(T * 2) * 8 : p.y - cy, { a: menu ? 0 : a }); }
    PX.parts(c, cx, cy);
    if (!menu) { var hx = hole - cx; if (hx > -70) { for (y = 0; y < h; y += 1) { var e = hx + Math.sin(y / 13 + T * 5) * 5 + Math.sin(y / 5 - T * 8) * 3; c.fillStyle = "#050510"; c.fillRect(0, y, Math.max(0, Math.round(e)), 1); c.fillStyle = "#6a2fb5"; c.fillRect(Math.round(e), y, 3, 1); c.fillStyle = "#ff77a8"; c.fillRect(Math.round(e) + 3, y, 1, 1); if ((y * 7 + (T * 60 | 0)) % 23 < 2) { c.fillStyle = "#c56cf0"; c.fillRect(Math.round(e) + 5 + (y * 13 + (T * 90 | 0)) % 18, y, 3, 1); } } }
      var ty = V.top; PX.hearts(c, hearts, 3, 6, ty); PX.bar(c, 46, ty + 1, 44, turbo > 0 ? turbo / 4.5 : gems / 15, turbo > 0 && Math.floor(T * 10) % 2 ? "#ffffff" : "#ffa300"); PX.text(c, "TURBO", 96, ty + 1, { al: "l", c: turbo > 0 ? "#ffec27" : "#c2c3c7" }); if (hx > -60 && Math.floor(T * 4) % 2 && mode === "play") PX.text(c, "SCHWARZES LOCH!", w / 2, ty + 16, { c: "#ff77a8" });
      if (t < 5 && mode === "play") PX.text(c, on.fire ? "LOSLASSEN = ABFLUG" : "HALTEN = STRAHL", w / 2, h * .3, { c: "#7dffb0" }); } }
  PX.game({ id: "traktorstrahl", title: "Traktorstrahl", how: "Halte gedrückt: Der Strahl packt den markierten Asteroiden und du schwingst los. Lass im Schwung los: Du fliegst weiter und feuerst zwei Raketen ab. 15 Kristalle zünden den Turbo. <b>Tastatur:</b> Leertaste.", chips: 170, tempo: 138, size: size, tapKey: "fire", allKeys: "fire",
    tune: { lead: [69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 72, 0, 74, 72, 69, 0, 65, 0, 0, 69, 0, 0, 72, 0, 71, 0, 67, 0, 71, 0, 74, 0, 69, 0, 0, 72, 0, 0, 76, 0, 79, 0, 76, 0, 74, 76, 72, 0, 77, 0, 76, 0, 72, 0, 69, 0, 71, 72, 71, 67, 69, 0, 0, 0], bass: [45, 0, 45, 45, 0, 45, 57, 0, 45, 0, 45, 45, 0, 45, 57, 55, 41, 0, 41, 41, 0, 41, 53, 0, 43, 0, 43, 43, 0, 43, 55, 43], arp: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], dr: "k.h.s.h.k.k.s.hh" },
    reset: reset, step: step, draw: draw });
  window.__game = { get s() { return { x: p.x | 0, y: p.y | 0, vx: p.vx | 0, hearts: hearts, score: PX.inst.score | 0, mode: PX.inst.mode, hook: !!hook, hole: hole - p.x | 0 }; }, bot: function () { if (hook) { if (p.x > hook.x + len * .5 && p.vy < -20 || p.x > hook.x + 60) on.fire = false; } else on.fire = p.vy > -40 && !!pickA(); } };
})();
