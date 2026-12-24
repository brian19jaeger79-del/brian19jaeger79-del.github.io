/* Rover Rumpel – Mondrover mit Bordkanone: Hügel, Asteroiden, Drohnen, Abwehrtürme, Mutterschiff.
   Springen (up), Saltos in der Luft (links/rechts), Krater, Rampen, Stacheln und Panzerblöcke; Saltos ohne Unfall erhöhen den Multiplikator.
   Physik: zwei Räder und eine Kanzel als Punkte mit Abstandsregeln (steht die Kanzel auf dem Boden = Unfall). */
(function () {
  "use strict";
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on;
  var MO = (window.ACA_MODELS && window.ARC && ACA_MODELS.r[ARC.worn().r]) || null; /* gewähltes Modell, siehe modelle.js */
  var BODY = S(MO && MO.txt || `
......ppppp.........
....pp77ccppp.......
...pp7cccccipp......
...p7ccccciiip......
...pccccciiiip......
..999999999999999...
.9aaaaaaaaaaaaa999..
99a9999999999999944.
9999988888888999944.
.44444444444444444..
..qqq5.......5qqq...
`, MO && { pal: MO.pal }), WHEEL = S(`
..qqqqq..
.q55555q.
q5566655q
q56rrr65q
q56r7r65q
q56rrr65q
q5566655q
.q55555q.
..qqqqq..
`, MO && { pal: MO.w }), GUN = S(`
rr66666
r777777
rr66666
`), DRONE = S(`
......pp
....pp77
...p7ccc
.nnnnnnn
nnoooonn
naoooaoo
.noooooo
...kkkkk
.....a..
`, { mir: 1 }), TOWER = S(`
.....88
....888
...rrrr
..rr666
..rqq8a
..rqq88
..rr666
...rrrr
..kqrrq
..kqrrq
..kqrqq
.kkqrrq
.kqqrrq
kkqqrqq
kqqrrrq
kqqqqqq
`, { mir: 1 }), WALL = S(`
.4444444.
4f4mmm4f4
44m444m44
.6666666.
6q6qqq6q6
66q666q66
.4444444.
4f4mmm4f4
44m444m44
.9999999.
9a9a9a9a9
99a9a9a99
`), BATT = S(`
...66...
.llllll.
.bbbbbb.
.b7bbbb.
.b7bab3.
.bbaab3.
.baaa33.
.bbab33.
.bb3333.
.333333.
`), GEM = S(`
...p...
..p7p..
.p7ccp.
p7ccccp
pcccccp
.pccip.
..cip..
...i...
`), CRATE = S(`
9999999999
9aaaaaaaa9
9a944449a9
9a49aa94a9
9a4aaaa4a9
9a4aaaa4a9
9a49aa94a9
9a944449a9
9aaaaaaaa9
9999999999
`), BOSS = S(`
................ppp
.............ppp777
...........pp77cccc
..........p7ccccccc
.........pcccccciii
.....jjjjjjjjjjjjjj
...jj88888888888888
.jj8888eeeeeeeeeeee
j888888888888888888
j8a88j8a88j8a88j8a8
jj88888888888888888
..jjjjjjjjjjjjjjjjj
....kkkqqqqqqqqqqqq
......kkkkrrrrrrrrr
.........kkkk8aaaaa
............kk8aaaa
..............kk888
`, { mir: 1 }), ROCKS = [], BOMB = S(`
.q.q.
qrrrq
qr8rq
qrrrq
.qqq.
`), BLOCK = S(`
.66666666666.
6777777777776
67rrrrrrrrr56
67r5rrrrr5r56
67rrrrrrrrr56
678888888888.
67aa00aa00aa6
670aa00aa0056
67rrrrrrrrr56
67rrrrrrrrr56
67rqqqqqqqr56
67rqkkkkkqr56
67rqkkkkkqr56
67rqkkkkkqr56
67rqqqqqqqr56
67rrrrrrrrr56
67r5rrrrr5r56
67rrrrrrrrr56
6555555555556
qqqqqqqqqqqqq
`);
  for (var i = 0; i < 6; i++) ROCKS.push(PX.rock(6 + i * 1.3, i % 2 ? null : ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"], i * 7 + 2));
  var sky, farR, midR, planet, moon, stars = PX.stars(90);
  function size(w, h) { sky = PX.sky(w, h, ["#0b0b2a", "#141446", "#2a1a5e", "#5a2470", "#a03a74", "#e8705f", "#ffb36b"], ["#1d1b58", "#3a2478", "#6a2f8f"]);
    farR = PX.ridge(512, 120, 70, 48, ["#3a1f5c", "#55297a", "#7a3a8c", "#b0588f"], { seed: 3 }); midR = PX.ridge(448, 130, 60, 34, ["#1f1440", "#2f1c58", "#472871", "#6d3b86"], { seed: 8 }); }
  planet = PX.planet(34, ["#3a1240", "#7e2553", "#c2416a", "#ff7f6e", "#ffb87a", "#ffe0a8"], { band: 1, seed: 4 }); moon = PX.planet(10, ["#1d2b53", "#3d5a9a", "#7aa8d8", "#d8f0ff"], { seed: 2 });

  var B, F, H, s1, s2, hearts, fuel, safe, cd, shots, foes, balls, items, best, t, spin, airT, ang, trip, turbo, boss, bossAt, nextFoe, nextItem, nextRock, kills, cam, camY, gone, wheel, warn, dieT, empty, feats, nextFt, nFt, mult, heat, hot, jb, jh, jumped, jt, sink, fresh, tut, nBatt;
  var RW = 5, L = 24;
  function hill(x) { var r = PX.clamp((x - 90) / 420, 0, 1), k = PX.clamp(x / 9000, 0, 1); return r * (Math.sin(x / 96 + s1) * (13 + 13 * k) + Math.sin(x / 43 + s2) * (4 + 5 * k) + Math.sin(x / 210 + s2) * 16) - r * 4; }
  /* Hindernis f: s = Beginn (mit Rampe), a..b = Krater/Stacheln/Block, y = ebene Höhe dort, r = Rampenhöhe, br = Energiebrücke (Turbo) */
  function lv(x) { var v = hill(x); for (var i = 0; i < feats.length; i++) { var f = feats[i]; if (x > f.s - 60 && x < f.b + 60) { var w = Math.min(1, (x - f.s + 60) / 60, (f.b + 60 - x) / 60); w = w * w * (3 - 2 * w); v += (f.y - v) * w; } } return v; }
  function pit(x) { for (var i = 0; i < feats.length; i++) { var f = feats[i]; if (f.k === "pit" && !f.br && x >= f.a && x < f.b) return f; } return null; }
  function g(x) { var v = lv(x); for (var i = 0; i < feats.length; i++) { var f = feats[i]; if (f.r && x >= f.s && x < f.a) v -= f.r * Math.pow((x - f.s) / (f.a - f.s), 1.5); } return pit(x) ? v + 150 : v; }
  function sl(x) { var m = g(x), a = g(x + 1) - m, b = m - g(x - 1); if (Math.abs(a) > 3) a = Math.abs(b) > 3 ? 0 : b; if (Math.abs(b) > 3) b = a; return (a + b) / 2; }
  function free(x) { feats.forEach(function (f) { if (x > f.s - 55 && x < f.b + 75) x = f.b + 78; }); return x; }
  function build(right) { while (nextFt < right + 520) { var far = nextFt / 1000, q = Math.random(), n = nFt++, k = n === 0 ? "pit" : n === 1 ? "block" : n === 2 ? "ramp" : n === 3 ? "spike" : q < .46 ? "pit" : q < .62 ? "spike" : q < .8 ? "block" : "ramp", f = { k: k, s: nextFt, r: 0 }, i;
      if (boss && k === "ramp") k = f.k = "pit";
      var big = k === "pit" && n > 5 && !boss && Math.random() < .4, len = 0, w = 0;
      if (k === "pit") w = big ? rnd(95, 125) + Math.min(55, far * 5) : n ? rnd(46, 62) + Math.min(52, far * 6) : 44; if (k === "spike") w = rnd(26, 36) + Math.min(44, far * 5); if (k === "block") w = 14;
      if (big || k === "ramp") { f.r = big ? 26 : 32; len = 72; } f.a = f.s + len; f.b = f.a + w; f.y = hill((f.s + f.b) / 2); feats.push(f);
      var c = f.r ? f.a + (big ? w / 2 : 105) : (f.a + f.b) / 2, m = f.r ? 7 : 5, sp = f.r ? 150 : w + 50; for (i = 0; i < m; i++) items.push({ k: "gem", x: c + (i / (m - 1) - .5) * sp, y: f.y - (f.r ? 62 : 32) - Math.sin(i / (m - 1) * 3.14) * 26 });
      nextFt = f.b + rnd(270, 400) - Math.min(60, far * 5) + (f.r ? 190 : 0); }
    feats = feats.filter(function (f) { return f.b > cam - 90; }); }
  function pt(x, y) { return { x: x, y: y, vx: 0, vy: 0, px: x, py: y, gr: false }; }
  function place(x, vx) { B = pt(x - L / 2, 0); F = pt(x + L / 2, 0); B.y = Math.min(g(B.x), g(F.x)) - 12; F.y = B.y; H = pt(x - 1, B.y - 17); [B, F, H].forEach(function (p) { p.vx = vx || 0; }); }
  function reset() { feats = []; s1 = Math.random() * 6; s2 = Math.random() * 6; t = 0; place(70, 40); hearts = 3; fuel = 100; safe = 1.5; cd = 0; shots = []; foes = []; balls = []; items = []; best = 70; spin = 0; airT = 0; trip = 0; turbo = 0; boss = null; bossAt = 3200; nextFoe = 420; nextItem = 330; nextRock = 3; kills = 0; cam = 0; camY = 0; gone = false; wheel = 0; warn = 0; empty = 0; ang = 0; nextFt = 780; nFt = 0; mult = 1; heat = 0; hot = false; jb = 0; jh = 0; jumped = false; jt = 9; sink = 0; fresh = false; tut = 0; nBatt = 0; }
  /* Handy und Tablet: Die Kanone feuert von allein (etwas langsamer, dafür ohne Hitze), man lenkt und springt nur */
  function auto() { return PX.isTouch(); } function firing() { return auto() || on.fire; }
  function X() { return (B.x + F.x) / 2; } function Y() { return (B.y + F.y) / 2; }
  function hurt() { if (safe > 0 || turbo > 0 || gone) return; hearts--; safe = 2; if (mult > 1) PX.pop("SERIE WEG", X(), Y() - 44, "#ff77a8"); mult = 1; PX.fx("hurt"); PX.shake(5); PX.spark(X(), Y() - 6, 18, ["#fff1e8", "#ff004d", "#7e2553"], 110, { g: 160 }); if (hearts <= 0) { gone = true; PX.boom(X(), Y() - 5, 30, { col: ["#ffa300", "#ffec27", "#8a90ab"] }); PX.over(); } }
  function kill(f, pts) { kills++; pts *= mult; PX.add(pts); PX.pop("+" + pts, f.x, f.y - 12); PX.boom(f.x, f.y, f.r * 1.35, { col: f.col || ["#8a90ab", "#454b63"] }); f.dead = true; if (kills % 7 === 0) items.push({ k: PX.pick(hearts < 3 ? ["heart", "trip", "turbo"] : ["trip", "turbo", "trip"]), x: free(f.x + 40), y: lv(free(f.x + 40)) - 15, vy: 0 }); }

  function respawn(x, v) { place(x, v); [B, F, H].forEach(function (p) { p.y -= 14; p.vy = -70; }); ang = 0; spin = 0; airT = 0; sink = 0; jumped = false; jt = 9; }
  function phys(dt) {
    var P = [B, F, H], tb = turbo > 0, max = tb ? 250 : 168, i, k; [B, F].forEach(function (p) { p.gr = false; });
    var dx = (F.x - B.x) / L, dy = (F.y - B.y) / L, gas = (on.right || tb) && fuel > 0, brk = on.left && !tb, air = airT > .06, up = jh > 0 && on.up && B.vy + F.vy < 0;
    jb -= dt; jt += dt; jh = on.up ? jh - dt : 0; if (!on.right) fresh = false; if (jumped && !on.up && jt < .35 && B.vy + F.vy < -140) P.forEach(function (p) { p.vy *= .6; });
    if (jb > 0 && airT < .1 && !jumped) { jb = 0; jh = .35; jt = 0; jumped = true; var v0 = Math.min(0, (B.vy + F.vy) / 2) * .75 - 152; P.forEach(function (p) { p.vy = v0; }); airT = .07; spin = 0; up = air = true; if (tut < 2) tut++; PX.fx("jump"); PX.spark(X(), Y() + 5, 9, ["#fff1e8", "#8fd4ff", "#29adff"], 70, { a: 1.57, sp: 1.6, t: .35 }); }
    P.forEach(function (p) { p.vy += (up ? 150 : 330) * dt; });
    if (air) { /* Drehen: links = rückwärts, rechts neu gedrückt = vorwärts, sonst richtet sich der Rover sanft zum Boden aus */
      var om = ((F.vy - B.vy) * dx - (F.vx - B.vx) * dy) / L, dir = on.left ? -1 : on.right && fresh ? 1 : 0, mx = X(), my = Y(), ux = (B.vx + F.vx) / 2, uy = (B.vy + F.vy) / 2, to = Math.atan2(lv(mx + ux * .3 + 8) - lv(mx + ux * .3 - 8), 16) - ang, w; to = Math.atan2(Math.sin(to), Math.cos(to));
      w = dir ? dir * 8.8 : Math.abs(to) < 1.35 ? PX.clamp(to * 7, -5, 5) : (om < 0 ? -3 : 3); om += PX.clamp(w - om, -55 * dt, 55 * dt);
      P.forEach(function (p) { var rx = p.x - mx, ry = p.y - my; p.vx = ux - om * ry; p.vy = uy + om * rx; }); }
    P.forEach(function (p) { p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt; });
    /* Kanten: knapp zu tief = freundlich hochheben, deutlich zu tief = Kraterwand */
    [B, F].forEach(function (p) { var h = g(p.x), e = p.y - h + RW; if (Math.abs(h - g(p.px)) < 4 + 2 * Math.abs(p.x - p.px) || e < 1) return; if (e > 14) p.x = p.px; else P.forEach(function (o) { o.y -= e; o.py -= e; }); });
    function link(a, b, l, st, wa) { var x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1, e = (d - l) / d * st; a.x += x * e * wa; a.y += y * e * wa; b.x -= x * e * (1 - wa); b.y -= y * e * (1 - wa); }
    for (k = 0; k < 5; k++) { link(B, F, L, 1, .5); link(B, H, 19.5, .5, .25); link(F, H, 20.5, .5, .25);
      [B, F].forEach(function (p) { var m = sl(p.x), c = 1 / Math.sqrt(1 + m * m), d = (g(p.x) - p.y) * c - RW; if (d < -9) { p.x = p.px; return; } if (d < .6) p.gr = true; if (d < 0) { p.x += m * c * -d; p.y += d * c; } }); }
    P.forEach(function (p) { p.vx = (p.x - p.px) / dt; p.vy = Math.max(-430, (p.y - p.py) / dt); });
    [B, F].forEach(function (p) { if (!p.gr) return; var m = sl(p.x), c = 1 / Math.sqrt(1 + m * m), v = p.vx * c + p.vy * m * c, a = 0; if (gas) a = v < max ? 330 : 0; else if (brk) a = v > 0 ? -420 : v > -60 ? -190 : 0; else a = -v * .5; p.vx += a * c * dt; p.vy += a * m * c * dt; if (gas && Math.random() < .12) PX.spark(p.x - 3, p.y + 4, 1, ["#ffccaa", "#b0588f", "#55297a"], 40, { a: Math.PI * 1.15, vx: p.vx * .2, g: 80, t: .5 }); });
    var a2 = Math.atan2(F.y - B.y, F.x - B.x), da = Math.atan2(Math.sin(a2 - ang), Math.cos(a2 - ang)); ang = a2; wheel += ((B.vx + F.vx) / 2) * dt / RW;
    if (B.gr || F.gr) { if (jt > .15) jumped = false; var n = Math.floor((Math.abs(spin) + 1.4) / 6.283);
      if (airT > .25 && n && Math.cos(ang) > .2) { mult = Math.min(4, mult + 1); var pt2 = 100 * n * n * mult; tut = 3; fuel = Math.min(100, fuel + 10 * n); PX.add(pt2); PX.pop((n > 2 ? n + "x SALTO! +" : n > 1 ? "DOPPELSALTO! +" : "SALTO! +") + pt2, X(), Y() - 34, "#7dffb0"); PX.fx("power"); if (n > 1) { turbo = Math.max(turbo, 3); PX.pop("TURBO!", X(), Y() - 50, "#8fd4ff"); } }
      else if (airT > 1.5) { PX.add(25 * mult); PX.pop("WEITSPRUNG +" + 25 * mult, X(), Y() - 34, "#8fd4ff"); } if (airT > .35) PX.spark(X(), Y() + 5, 8, ["#ffccaa", "#b0588f"], 60, { a: -1.57, sp: 2.6, g: 120 }); if (jt > .15) { airT = 0; spin = 0; fresh = false; } } else { airT += dt; spin += da; }
    /* Krater: Turbo baut eine Brücke, sonst Absturz = ein Herz, weiter geht es dahinter */
    if (tb) feats.forEach(function (f) { if (f.k === "pit" && !f.br && f.a - F.x < 90 && X() < f.b && Y() < f.y + 4) f.br = true; });
    var hole = null; [B, F].forEach(function (p) { var f = pit(p.x); if (f && p.y > f.y + 4) hole = f; }); sink = hole ? sink + dt : 0;
    if (hole && (Y() > hole.y + 60 || sink > .8)) { PX.boom(X(), Y(), 10); safe = 0; turbo = 0; hurt(); if (!gone) respawn(hole.b + 34, 90); return; }
    if (!hole && H.y > g(H.x) - 4) { var x = free(X()), v = Math.max(30, B.vx * .4); PX.boom(H.x, H.y, 10); safe = Math.min(safe, 0) ; turbo = 0; hurt(); if (!gone) respawn(x, v); }
    if (B.x < cam + 8) { [B, F, H].forEach(function (p) { p.x += 1; p.vx = Math.max(p.vx, 10); }); }
  }
  function target() { var x = X(), b = null, bd = 1e9; foes.concat(boss && boss.in ? [boss] : []).forEach(function (f) { if (f.dead || f.x < x - 14 || f.x > cam + V.w + 4 || f.y < camY - 10) return; var d = Math.hypot(f.x - x, (f.y - Y()) * 1.2) - (f.k === "rock" ? 26 : f.k === "wall" ? 30 : 0); if (d < bd) { bd = d; b = f; } }); return b; }
  function fire() { var f = target(), x = X() + Math.sin(ang) * 16, y = Y() - Math.cos(ang) * 16, a = ang - .06; if (f) { var tt = Math.hypot(f.x - x, f.y - y) / 430; a = Math.atan2(f.y + (f.vy || 0) * tt - y, f.x + ((f.vx || 0) - B.vx * .5) * tt - x); } H.aim = a; (trip > 0 ? [-.13, 0, .13] : [0]).forEach(function (o) { shots.push({ x: x + Math.cos(a) * 9, y: y + Math.sin(a) * 9, vx: Math.cos(a + o) * 430 + B.vx * .5, vy: Math.sin(a + o) * 430, t: .95 }); }); if (!auto() || Math.random() < .45) PX.fx("shoot"); PX.spark(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 3, ["#fff1e8", "#ffa300"], 60, { a: a, vx: B.vx, t: .15 }); cd = auto() ? .24 : .17; if (trip <= 0 && !auto()) { heat += .088; if (heat >= 1) { heat = 1; hot = true; PX.fx("bad"); PX.pop("ÜBERHITZT!", X(), Y() - 34, "#ff77a8"); } } }
  function spawn(dt) { var x = X(), D = x - 70, right = cam + V.w; build(right);
    if (!boss && D > bossAt) { boss = { x: right + 60, y: lv(x) - 110, r: 30, hp: 26 + Math.floor(bossAt / 3200) * 10, t: 0, cd: 2, col: ["#ff004d", "#99003a", "#8a90ab"] }; boss.max = boss.hp; warn = 2.4; PX.fx("warn"); }
    while (nextFoe < right + 40) { var fx = free(nextFoe), q = Math.random(), far = fx / 1000; if (!boss) { if (q < .42 || far < .9) foes.push({ k: "drone", x: fx, y: 0, h: rnd(62, 96), r: 9, hp: 2, t: rnd(0, 6), cd: rnd(1, 2.4), col: ["#c56cf0", "#6a2fb5", "#29adff"] }); else if (q < .72) foes.push({ k: "wall", x: fx, y: g(fx) - 5, r: 8, hp: 3, col: ["#ab5236", "#ffccaa", "#ffa300"] }); else foes.push({ k: "tower", x: fx, y: g(fx) - 8, r: 10, hp: 4, cd: 1.2, col: ["#8a90ab", "#ff004d", "#454b63"] }); } nextFoe = fx + rnd(235, 360) - Math.min(110, far * 14); }
    while (nextItem < right + 40) { var ix0 = free(nextItem), n = Math.random() < .5 ? 5 : 4; if (nBatt++ % 2 === 0) items.push({ k: "batt", x: ix0, y: lv(ix0) - (nBatt > 3 && Math.random() < .45 ? 56 : 15) }); else for (var i = 0; i < n; i++) { var gx = ix0 + i * 15; if (g(gx) > lv(gx) - 2) items.push({ k: "gem", x: gx, y: lv(gx) - 16 - Math.sin(i / (n - 1) * 3.14) * 18 }); } nextItem = ix0 + rnd(250, 350) + Math.min(170, D / 60); }
    nextRock -= dt; if (nextRock < 0 && D > 300) { nextRock = rnd(1.6, 3.6) - Math.min(1, D / 9000); var ix = x + B.vx * 1.4 + rnd(-20, 110), im = PX.pick(ROCKS); foes.push({ k: "rock", x: ix + 105, y: camY - 18, vx: -70 + B.vx * .12, vy: rnd(95, 130), r: im.width / 2.5, hp: 1, im: im, a: 0, col: ["#ffccaa", "#ab5236", "#83769c"] }); } }

  function hazards() { feats.forEach(function (f) { if (f.done) return;
      if (f.k === "block" && Math.abs(X() - f.a - 7) < 19 && Y() + 4 > f.y - 16) { f.done = true; PX.boom(f.a + 7, f.y - 10, 11, { col: ["#c2c3c7", "#8a90ab", "#ff004d"] }); if (turbo > 0) { PX.add(25 * mult); PX.pop("+" + 25 * mult, f.a, f.y - 26); } else if (safe <= 0) { hurt(); [B, F, H].forEach(function (p) { p.vx *= .5; }); } }
      if (f.k === "spike" && safe <= 0 && turbo <= 0 && !gone && [B, F].some(function (p) { return p.x > f.a + 1 && p.x < f.b - 1 && p.y > f.y - 12; })) { hurt(); [B, F, H].forEach(function (p) { p.vy = -130; }); } }); }
  function step(dt) { t += dt; safe = Math.max(0, safe - dt); trip = Math.max(0, trip - dt); turbo = Math.max(0, turbo - dt); warn = Math.max(0, warn - dt); cd -= dt;
    phys(dt); if (gone) return; var x = X(), y = Y(); if (x > best) { PX.add((x - best) / 8); best = x; }
    cam += (x - V.w * (V.w > V.h ? .27 : .2) + B.vx * .12 - cam) * Math.min(1, dt * 7); camY += (Math.min(lv(x + 30), y + 24) - V.h * (V.w > V.h ? .72 : .6) - camY) * Math.min(1, dt * 4);
    fuel -= dt * (on.right ? 4.3 : 1.7) * (1 + Math.min(.5, best / 24000)); if (fuel <= 0) { fuel = 0; empty += dt; if (empty > 1.2 && Math.abs(B.vx) < 14 || empty > 6) { gone = true; PX.pop("AKKU LEER", x, y - 34, "#ff77a8"); return PX.over(); } } else empty = 0;
    if (hot || !on.fire || auto()) heat = Math.max(0, heat - dt * (hot ? .7 : .85)); if (hot && heat <= 0) hot = false; if (firing() && cd <= 0 && !hot) fire(); spawn(dt); hazards();
    if (turbo > 0) PX.spark(B.x - 10, B.y - 3, 2, ["#fff1e8", "#8fd4ff", "#29adff", "#2b2a6b"], 70, { a: Math.PI, t: .35 });
    shots = shots.filter(function (s) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (feats.some(function (f) { return f.k === "block" && !f.done && Math.abs(s.x - f.a - 7) < 9 && s.y > f.y - 21; })) { PX.spark(s.x, s.y, 4, ["#fff1e8", "#8a90ab"], 60); PX.fx("click"); return false; } if (s.y > g(s.x)) { PX.spark(s.x, s.y, 3, ["#ffec27", "#ffa300"], 40); return false; }
      var all = foes; for (var i = 0; i < all.length; i++) { var f = all[i]; if (!f.dead && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 4) { f.hp--; f.fl = .06; PX.fx("hit"); PX.spark(s.x, s.y, 4, ["#fff1e8", "#ffec27"], 70); if (f.hp <= 0) kill(f, { rock: 20, drone: 40, wall: 25, tower: 60 }[f.k]); return false; } }
      for (i = 0; i < balls.length; i++) if (Math.hypot(balls[i].x - s.x, balls[i].y - s.y) < 6) { PX.spark(s.x, s.y, 6, ["#ff77a8", "#ff004d"], 60); balls.splice(i, 1); return false; }
      if (boss && boss.in && Math.abs(boss.x - s.x) < 34 && Math.abs(boss.y - s.y) < 15) { boss.hp--; boss.fl = .05; PX.fx("hit"); PX.spark(s.x, s.y, 4, ["#fff1e8", "#ffec27"], 70); if (boss.hp <= 0) { PX.add(500 * mult); PX.pop("MUTTERSCHIFF +" + 500 * mult, boss.x, boss.y - 20, "#7dffb0"); for (var j = 0; j < 7; j++) PX.boom(boss.x + rnd(-34, 34), boss.y + rnd(-14, 14), rnd(12, 26), { col: boss.col }); PX.fx("win"); items.push({ k: "heart", x: free(boss.x + 60), y: lv(free(boss.x + 60)) - 15 }, { k: "batt", x: free(boss.x + 60) + 25, y: lv(free(boss.x + 60) + 25) - 15 }); boss = null; bossAt = x + 4200; nextFoe = Math.max(nextFoe, cam + V.w + 120); } return false; }
      return s.t > 0; });
    foes = foes.filter(function (f) { if (f.dead) return false; f.fl = Math.max(0, (f.fl || 0) - dt); var dx = f.x - x, d = Math.hypot(dx, f.y - (y - 5));
      if (f.k === "drone") { f.t += dt; f.y = lv(f.x) - f.h + Math.sin(f.t * 2) * 7; if (dx < V.w * .5) f.x += (B.vx * .55 - 12) * dt; f.cd -= dt; if (f.cd < 0 && Math.abs(dx) < 110) { f.cd = 1.9; balls.push({ x: f.x, y: f.y + 8, vx: B.vx * .3, vy: 20, g: 150, im: BOMB }); PX.fx("click"); } }
      if (f.k === "rock") { f.a += dt * 3; f.x += f.vx * dt; f.y += f.vy * dt; if (Math.random() < .4) PX.spark(f.x + 3, f.y - 4, 1, ["#ffec27", "#ffa300", "#ff004d", "#7e2553"], 22, { t: .5, z: 2 }); if (f.y > g(f.x) - 4) { PX.boom(f.x, g(f.x) - 3, 13, { col: f.col }); return false; } }
      if (f.k === "tower") { f.cd -= dt; if (f.cd < 0 && dx < V.w * .75 && dx > 20) { f.cd = 2; var a = Math.atan2(y - 8 - f.y + 6, x + B.vx * .5 - f.x); balls.push({ x: f.x, y: f.y - 7, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, g: 0 }); PX.fx("laser"); } }
      if (d < f.r + 11) { if (turbo > 0) { kill(f, 25); return false; } if (safe <= 0) { hurt(); PX.boom(f.x, f.y, f.r * 1.3, { col: f.col }); if (f.k === "wall") [B, F, H].forEach(function (p) { p.vx *= .45; }); return false; } if (f.k === "wall") { PX.boom(f.x, f.y, 9, { col: f.col }); return false; } }
      return f.x > cam - 40; });
    balls = balls.filter(function (b) { b.vy += (b.g || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - x, b.y - y + 6) < 13) { hurt(); return false; } if (b.y > g(b.x)) { PX.boom(b.x, g(b.x) - 2, b.im ? 9 : 5); return false; } return b.x > cam - 20 && b.x < cam + V.w + 60 && b.y > camY - 60; });
    items = items.filter(function (i) { if (Math.hypot(i.x - x, i.y - y + 5) < (i.k === "gem" ? 20 : 27)) { if (i.k === "gem") { PX.add(10 * mult); PX.fx("coin"); } else { PX.fx("power"); if (i.k === "batt") { fuel = Math.min(100, fuel + 38); PX.pop("AKKU", i.x, i.y - 14, "#7dffb0"); } if (i.k === "heart") { hearts = Math.min(3, hearts + 1); PX.pop("REPARIERT", i.x, i.y - 14, "#ff77a8"); } if (i.k === "trip") { trip = 11; PX.pop("DREIFACH-LASER", i.x, i.y - 14); } if (i.k === "turbo") { turbo = 3.6; PX.pop("TURBO!", i.x, i.y - 14, "#8fd4ff"); } } PX.spark(i.x, i.y, 10, i.k === "gem" ? ["#fff", "#8fd4ff", "#29adff"] : ["#fff", "#ffec27", "#ffa300"], 80); return false; } return i.x > cam - 30; });
    if (boss) { boss.t += dt; boss.fl = Math.max(0, (boss.fl || 0) - dt); boss.in = boss.x < cam + V.w - 6; var tx = cam + V.w * .7 + Math.sin(boss.t * .8) * V.w * .17, ty = camY + V.top + 44 + Math.sin(boss.t * 1.3) * 12; boss.x += (tx - boss.x) * Math.min(1, dt * 2.2); boss.y += (ty - boss.y) * Math.min(1, dt * 2.5); boss.cd -= dt; if (boss.cd < 0) { boss.cd = boss.hp < boss.max / 2 ? 1.1 : 1.6; var aa = Math.atan2(y - 6 - boss.y, x + B.vx * .45 - boss.x), n = boss.hp < boss.max / 2 ? 2 : 1; for (var k = 0; k < n; k++) balls.push({ x: boss.x + (k ? 18 : -18) * (n > 1), y: boss.y + 14, vx: Math.cos(aa) * 95 + B.vx * .7, vy: Math.sin(aa) * 95, g: 0 }); PX.fx("laser"); } } }

  var GC = ["#ffd9a8", "#f2955f", "#c45c5a", "#8f3a5e", "#662a5a", "#4a2052", "#361848"];
  function draw(c, w, h, mode) { if (!sky) size(w, h); var T = PX.time(); if (mode === "menu") { cam += .6; camY += (Math.min(g(cam + 100), 0) - h * .6 - camY) * .05; }
    c.drawImage(sky, 0, 0); PX.drawStars(c, stars, cam * .25, h * .6, T); c.drawImage(planet, Math.round(w * .7 - (cam * .012) % (w + 80)), Math.round(h * .2)); c.drawImage(moon, Math.round(w * .3 - (cam * .02) % (w * .5)), Math.round(h * .15));
    var hy = Math.round(-camY * .35 + h * .12); PX.tile(c, farR, cam * .15, h * .52 - 46 + hy * .3); PX.tile(c, midR, cam * .38, h * .62 - 40 + hy * .5); c.fillStyle = "#1f1440"; c.fillRect(0, Math.round(h * .62 + 88 + hy * .5), w, h);
    var cx = Math.floor(cam), cy = Math.floor(camY);
    for (var i = 0; i < w; i++) { var wx = cx + i, hole = pit(wx), y = Math.round(g(wx) - cy); if (hole) { y = Math.round(hole.y - cy); var e = Math.min(wx - hole.a, hole.b - wx), fl = Math.round(Math.sin(wx / 5 + T * 5) * 1.5); c.fillStyle = "#150a26"; c.fillRect(i, y + 3, 1, h); c.fillStyle = e < 2 ? "#8f3a5e" : e < 5 ? "#4a2052" : e < 9 ? "#2a1238" : "#150a26"; c.fillRect(i, y + 2 + Math.max(0, 3 - e), 1, 60); c.fillStyle = "#4a1030"; c.fillRect(i, y + 34 + (wx & 1) * 2 + fl, 1, 14); c.fillStyle = "#c22a3c"; c.fillRect(i, y + 42 + fl, 1, 6); c.fillStyle = "#ffa300"; c.fillRect(i, y + 47 + fl, 1, 4); ["#ffec27", "#ffa300", "#e8552f", "#c22a3c", "#7e2553", "#4a1030", "#2a1038"].forEach(function (q, n) { c.fillStyle = q; c.fillRect(i, y + [50, 55, 62, 72, 86, 104, 126][n] + fl + (n && wx & 1 ? 2 : 0), 1, h); }); continue; }
      var lit = sl(wx) < -.05, dep = [2, 5, 10, 18, 30, 48]; c.fillStyle = lit ? "#fff1d8" : GC[0]; c.fillRect(i, y, 1, 2); for (var k = 0; k < 6; k++) { c.fillStyle = GC[k + 1]; var o = (wx * 7 % 5) - 2 + ((wx >> 1) & 1); c.fillRect(i, y + dep[k] + (k ? o : 0), 1, k === 5 ? h : 22); } }
    for (var q = Math.floor(cx / 23); q < (cx + w) / 23 + 1; q++) { var n = Math.abs(Math.sin(q * 91.7) * 1000) % 1, rx = q * 23 + n * 12 - cx; if (feats.some(function (f) { return rx + cx > f.s - 14 && rx + cx < f.b + 8; })) continue; var ry = g(q * 23 + n * 12) - cy; if (n < .45) { c.fillStyle = "#8f3a5e"; c.fillRect(Math.round(rx), Math.round(ry + 9 + n * 40), 5, 2); c.fillStyle = "#4a2052"; c.fillRect(Math.round(rx) + 1, Math.round(ry + 11 + n * 40), 5, 1); } if (n > .72) { c.fillStyle = "#c45c5a"; c.fillRect(Math.round(rx), Math.round(ry) - 2, 4, 3); c.fillStyle = "#ffd9a8"; c.fillRect(Math.round(rx), Math.round(ry) - 2, 3, 1); } if (n > .93) { c.fillStyle = "#12c2b0"; c.fillRect(Math.round(rx) + 7, Math.round(ry) - 7, 2, 8); c.fillStyle = "#7dffb0"; c.fillRect(Math.round(rx) + 7, Math.round(ry) - 7, 1, 7); c.fillRect(Math.round(rx) + 10, Math.round(ry) - 4, 1, 4); } }
    feats.forEach(function (f) { var y = Math.round(f.y - cy), x, k; if (f.s - cx > w + 20) { if (f.s - cx < w + 110 && mode === "play" && Math.floor(T * 7) % 2) PX.text(c, "!", w - 9, PX.clamp(y - 34, V.top + 40, h - 40), { size: 16, c: "#ff004d" }); return; }
      if (f.r) for (x = Math.floor(f.s) + 6; x < f.a; x++) { k = Math.round(g(x) - cy); c.fillStyle = "#0b0b1e"; c.fillRect(x - cx, k - 1, 1, 7); c.fillStyle = ((x + 9999) >> 2) % 3 ? "#ffa300" : "#742f29"; c.fillRect(x - cx, k, 1, 4); c.fillStyle = "#ffec27"; c.fillRect(x - cx, k, 1, 1); if (x > f.a - 4) { c.fillStyle = x > f.a - 2 ? "#454b63" : "#8a90ab"; c.fillRect(x - cx, k + 4, 1, f.r - 5); } }
      if (f.br) { c.fillStyle = "#29adff"; c.fillRect(Math.round(f.a - cx), y - 1, Math.round(f.b - f.a), 4); c.fillStyle = "#fff1e8"; c.fillRect(Math.round(f.a - cx), y, Math.round(f.b - f.a), 1); }
      if (f.k === "spike") { var m = Math.round((f.b - f.a) / 7), z = (f.b - f.a) / m; for (k = 0; k < m; k++) for (x = 0; x < 12; x++) { var hw = Math.floor(x / 3.2), sx = Math.round(f.a + (k + .5) * z - cx); c.fillStyle = "#0b0b1e"; c.fillRect(sx - hw - 1, y - 12 + x, hw * 2 + 3, 1); c.fillStyle = x < 4 ? "#ff004d" : "#8a90ab"; c.fillRect(sx - hw, y - 12 + x, hw * 2 + 1, 1); c.fillStyle = x < 4 ? "#ff77a8" : "#fff1e8"; c.fillRect(sx - hw, y - 12 + x, 1, 1); } }
      if (f.k === "block" && !f.done) PX.put(c, BLOCK, f.a + 7 - cx, y - 9); });
    items.forEach(function (i) { var by = Math.sin(T * 4 + i.x) * 2; PX.put(c, i.k === "gem" ? GEM : i.k === "batt" ? BATT : i.k === "heart" ? PX.HEART : CRATE, i.x - cx, i.y - cy + by, i.k === "heart" ? { z: 1 } : 0); if (i.k !== "gem" && Math.floor(T * 5) % 2) PX.circle(c, i.x - cx, i.y - cy + by, 10, "#ffffff"); });
    foes.forEach(function (f) { var x = f.x - cx, y = f.y - cy, o = { flash: f.fl > 0 }; if (f.k === "drone") { PX.put(c, DRONE, x, y, o); if (Math.floor(T * 14) % 2) { c.fillStyle = "#8fd4ff"; c.fillRect(Math.round(x - 5), Math.round(y + 7), 2, 2); c.fillRect(Math.round(x + 4), Math.round(y + 7), 2, 2); } } if (f.k === "rock") { o.a = Math.round(f.a * 4) / 4; PX.put(c, f.im, x, y, o); } if (f.k === "wall") PX.put(c, WALL, x, y, o); if (f.k === "tower") PX.put(c, TOWER, x, y, o); });
    if (boss) { PX.put(c, BOSS, boss.x - cx, boss.y - cy, { flash: boss.fl > 0 }); if (Math.floor(T * 10) % 2) { c.fillStyle = "#ffec27"; for (var z = -2; z < 3; z++) c.fillRect(Math.round(boss.x - cx + z * 7), Math.round(boss.y - cy + 9), 3, 2); } }
    balls.forEach(function (b) { if (b.im) return PX.put(c, b.im, b.x - cx, b.y - cy); PX.disc(c, b.x - cx, b.y - cy, 3, "#ff004d"); PX.disc(c, b.x - cx, b.y - cy, 1.5, Math.floor(T * 16) % 2 ? "#fff1e8" : "#ff77a8"); });
    shots.forEach(function (s) { var a = Math.hypot(s.vx, s.vy), ux = s.vx / a, uy = s.vy / a; PX.line(c, s.x - cx - ux * 7, s.y - cy - uy * 7, s.x - cx, s.y - cy, trip > 0 ? "#ff77a8" : "#ffa300", 2); PX.line(c, s.x - cx - ux * 3, s.y - cy - uy * 3, s.x - cx, s.y - cy, "#fff1e8", 1); });
    if (!gone && !(safe > 0 && Math.floor(T * 14) % 2 && mode === "play")) { var x = X() - cx, y = Y() - cy, a = ang; if (mode === "menu") { x = w * .28; y = g(cx + x) - cy - 5; a = Math.atan(sl(cx + x)); wheel += .1; }
      var hx = Math.sin(a), hyy = -Math.cos(a), hd = mode === "menu" ? 9 : PX.clamp(Math.hypot(H.x - X(), H.y - Y()) - 7, 6, 13);
      PX.put(c, GUN, x + hx * (hd + 4) + Math.cos(a) * 6, y + hyy * (hd + 4) + Math.sin(a) * 6, { a: firing() && H.aim != null ? H.aim : a }); PX.put(c, BODY, x + hx * hd * .8, y + hyy * hd * .8 + 1, { a: a });
      [-1, 1].forEach(function (s) { PX.put(c, WHEEL, x + Math.cos(a) * s * L / 2, y + Math.sin(a) * s * L / 2, { a: Math.round(wheel * 3) / 3 }); }); if (turbo > 0) PX.circle(c, x, y - 6, 20 + Math.sin(T * 20) * 1.5, "#8fd4ff"); }
    PX.parts(c, cx, cy); if (mode === "menu") return;
    var ty = V.top; PX.hearts(c, hearts, 3, 6, ty); PX.bar(c, 46, ty + 1, 44, fuel / 100, fuel < 25 && Math.floor(T * 6) % 2 ? "#ff004d" : "#00e436"); PX.text(c, "AKKU", 96, ty + 1, { al: "l", c: fuel < 25 ? "#ff77a8" : "#c2c3c7" });
    if (!auto() || trip > 0) { PX.bar(c, 46, ty + 11, 44, trip > 0 ? trip / 11 : heat, trip > 0 ? "#ff77a8" : hot ? (Math.floor(T * 8) % 2 ? "#ff004d" : "#7e2553") : heat > .7 ? "#ff004d" : "#ffa300"); PX.text(c, hot ? "ZU HEISS" : trip > 0 ? "DREIFACH" : "HITZE", 96, ty + 11, { al: "l", c: hot ? "#ff77a8" : "#c2c3c7" }); }
    if (mult > 1) PX.text(c, "x" + mult, w - 6, ty + 1, { al: "r", size: 16, c: ["", "", "#7dffb0", "#ffec27", "#ff77a8"][mult] });
    if (boss) { PX.bar(c, w / 2 - 50, ty + 24, 100, boss.hp / boss.max, "#ff004d"); } if (warn > 0 && Math.floor(T * 5) % 2) { c.fillStyle = "#ff004d"; c.fillRect(0, h * .4 - 4, w, 1); c.fillRect(0, h * .4 + 18, w, 1); PX.text(c, "WARNUNG!", w / 2, h * .4, { size: 16, c: "#ff004d" }); }
    if (mode !== "play" || warn > 0) return; var tc = PX.isTouch(), nx = feats.filter(function (f) { return f.b > X(); })[0], near = nx && nx.s - X() < 260, msg = t < 2.4 ? (tc ? "LINKS FAHREN, RECHTS SPRINGEN" : "PFEILE FAHREN, LEERTASTE FEUER") : tut < 2 && near ? (tc ? "PFEIL HOCH: SPRINGEN" : "PFEIL HOCH = SPRINGEN") : tut === 2 && t < 40 ? "IM SPRUNG LINKS = SALTO" : ""; if (msg) { PX.text(c, msg, w / 2, h * .34, { c: "#ffec27" }); if (msg.indexOf("HOCH") > 0) PX.text(c, "LANGE DRÜCKEN = HOCH", w / 2, h * .34 + 12, { c: "#fff1e8" }); } }
  PX.game({ id: "rover-rumpel", title: "Rover Rumpel", how: "Spring über Krater, Stacheln und Panzerblöcke und schieß Asteroiden, Drohnen und Türme ab. Die Kanone zielt selbst. <b>Auf Handy und Tablet</b> feuert sie auch von allein, du lenkst und springst nur. Halte im Sprung <b>links</b> für einen Salto rückwärts oder drück <b>rechts</b> neu für vorwärts: Jeder Salto lädt den Akku und erhöht deine Punkte bis x4, ein Doppelsalto zündet den Turbo. <b>Tastatur:</b> Pfeil links und rechts fahren, Pfeil hoch springen (lange drücken = höher), Leertaste feuern (Dauerfeuer überhitzt).", chips: 220, tempo: 152, size: size,
    buttons: [{ n: "left", side: "l", c: "#ff77a8" }, { n: "right", side: "l", c: "#00e436" }, { n: "up", side: "r", c: "#29adff" }],
    key: function (n) { if (n === "up") jb = .13; if (n === "right" && airT > .06) fresh = true; },
    tune: { lead: [64, 0, 67, 0, 71, 0, 69, 67, 0, 64, 0, 62, 64, 0, 0, 0, 60, 0, 64, 0, 67, 0, 66, 64, 0, 62, 0, 59, 62, 0, 0, 0, 64, 0, 67, 0, 71, 0, 72, 71, 0, 69, 0, 67, 69, 0, 71, 0, 72, 0, 71, 0, 69, 0, 67, 66, 0, 67, 69, 66, 64, 0, 0, 0], bass: [40, 40, 52, 40, 40, 40, 52, 40, 40, 40, 52, 40, 40, 40, 52, 50, 36, 36, 48, 36, 36, 36, 48, 36, 38, 38, 50, 38, 38, 38, 50, 38], arp: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [50, 54, 57]], dr: "k.h.s.hhk.k.s.h." },
    reset: reset, step: step, draw: draw });
  window.__game = { get s() { return { x: X(), y: Y(), hearts: hearts, fuel: fuel, boss: !!boss, score: PX.inst.score, mode: PX.inst.mode, vx: B.vx, ang: ang, foes: foes.length, air: airT, spin: spin, mult: mult, heat: heat, hot: hot, turbo: turbo, t: t, sink: sink, next: feats.filter(function (f) { return f.b > X(); }).map(function (f) { return { k: f.k, s: f.s, a: f.a, b: f.b, r: f.r, y: f.y }; })[0] }; } };
})();
