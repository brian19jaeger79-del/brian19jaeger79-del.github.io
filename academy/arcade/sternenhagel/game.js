/* Sternenhagel – klassischer Weltraum-Shooter: Angriffswellen, Asteroiden, Stationen mit Geschützen, alle fünf Wellen ein Boss.
   Das Schiff feuert selbst. Steuern: Finger ziehen, Maus oder Pfeiltasten; Superbombe über Taste, Klick oder Leertaste.
   Spielfeld F breit (am Rechner mit Seitentafeln), Koordinaten gelten im Feld. Alle Gegner sind unbemannte Maschinen. */
(function () {
  "use strict";
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, F = 260, H = 240, ox = 0, side = 0;
  var SHIP = S(`
.......7
......77
......7c
.....67c
.....6cc
.....6ci
8...666i
8...6r66
6..66r66
6.666r68
66666r68
6666rr66
666qrr6r
66qq.rrr
r8q..q99
.8...qqq
`, { mir: 2 }), GRUNT = S(`
b.....33
bb...3bb
.bb.3bbb
.3bbbb77
..3bbb70
..33bb77
.33.3bbb
33...3bb
3.....33
`, { mir: 1 }), DIVER = S(`
......99
.....99a
9....9aa
99..99a7
4999999a
.4499988
..444988
....4498
.....449
......44
`, { mir: 1 }), KAMI = S(`
8.....88
88...888
.88.88ee
.j8888e7
..j888e7
...j88ee
....j888
.....j88
......j8
`, { mir: 1 }), GUNS = S(`
......kkkkkk
...kkkqqqqqq
..kqqqrrrrrr
.kqqrr666666
kqqrr66nnnnn
kqrr66nnooon
kqrr6nnoeeeo
qqrr6nnoe77e
qqrr66nnoeee
kqqrrr6nnooo
.kqqqrrrnnnn
..k99qqqrrrr
..k99..kqqqq
...99...k88k
........k88k
`, { mir: 1 }), TUR = S(`
...kkkk
..kqqqq
.kqrrrr
kqrr666
kqr6688
kqr688a
kqr688a
kqr6688
kqrr666
.kqrrrr
..kqqqq
...kkkk
`, { mir: 1 }), GEN = S(`
hhhhhh
hllllh
hl77lh
hl77lh
hllllh
hhhhhh
`, { pal: { h: "#0f6a8a" } }), MINE = S(`
.....66
.....qq
.q...qr
..6qqqq
...qrrr
..qr666
66qr6rr
qqqrr88
`, { mir: 1 }), MISS = S(`
..7..
.777.
.686.
.666.
.666.
86668
8.6.8
`), ORB = [["#ff004d", "#ff77a8", "#fff"], ["#ffa300", "#ffec27", "#fff"], ["#8a3fd0", "#e08aff", "#fff"]].map(function (q) { var c = PX.mk(9, 9), x = c.getContext("2d"); PX.disc(x, 4, 4, 4, "#0b0b1e"); PX.disc(x, 4, 4, 3, q[0]); PX.disc(x, 4, 4, 2, q[1]); PX.disc(x, 4, 4, 1, q[2]); return c; });
  // Oberseite unten spiegeln, damit Mine und Geschütz rund sind
  MINE = (function () { var c = PX.mk(16, 17), x = c.getContext("2d"); x.drawImage(MINE, 0, 0); x.save(); x.translate(0, 17); x.scale(1, -1); x.drawImage(MINE, 0, 0, 16, 8, 0, 0, 16, 8); x.restore(); return c; })();
  var ROCK = [0, 1, 2, 3, 4, 5].map(function (i) { return PX.rock(i < 3 ? 11 + i * 2 : 5 + (i - 3), i % 2 ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 5 + 2); });
  /* Rumpf-Baukasten für große Schiffe: Umriss f(0..1) = halbe Breite, dazu Platten, Kanten und Lichter */
  function hull(w, h, f, cols, seed, lamp) { var c = PX.mk(w, h), x = c.getContext("2d"), m = w / 2, hs = function (a, b) { var n = Math.sin(a * 127.1 + b * 311.7 + seed * 17) * 43758.5; return n - Math.floor(n); };
    for (var y = 0; y < h; y++) { var W = Math.round(f(y / h) * m), up = Math.round(f(Math.max(0, y - 1) / h) * m), dn = Math.round(f(Math.min(h - 1, y + 1) / h) * m); for (var i = 0; i < W; i++) { var bx = Math.floor(i / 6), by = Math.floor((y + (bx % 2) * 3) / 7), n = hs(bx, by), l = 2 + (n > .72 ? 1 : n < .25 ? -1 : 0); if (i % 6 === 5 || (y + (bx % 2) * 3) % 7 === 6) l -= 1; if (i % 6 === 0 && n > .4) l += 1; if (i > W - 3) l = 1; if (i >= W - 1 || i >= up || i >= dn || y === 0 || y === h - 1) l = -1; if (i >= up - 1 && y > 0 && i < W - 1) l = 4; if (i < 2) l = Math.min(4, l + 1);
        var q = l < 0 ? "#0b0b1e" : cols[Math.max(0, Math.min(4, l))]; if (l > 0 && hs(i, y) > .975) q = lamp; [m + i, m - 1 - i].forEach(function (X, k) { x.fillStyle = k && l > 0 && l < 4 && i > 3 ? cols[Math.min(4, l + (n > .5 ? 1 : 0))] : q; x.fillRect(X, y, 1, 1); }); } } return c; }
  var BOSS = [
    { n: "KREUZER RAMMBOCK", im: hull(92, 58, function (t) { return t < .12 ? .3 : t < .3 ? .96 : t < .52 ? .78 : t < .62 ? .95 : t < .8 ? .42 : .24; }, ["#3a0f2a", "#7a1838", "#b52a48", "#e8566a", "#ffb0a8"], 3, "#ffec27"), g: [[-36, 8], [36, 8], [-18, 22], [18, 22]] },
    { n: "FESTUNG STAHLKERN", im: hull(108, 52, function (t) { return .6 + .38 * Math.sin(t * 3.14) - (t > .42 && t < .58 ? .06 : 0); }, ["#1a2444", "#2e4270", "#4a68a0", "#7fa4d0", "#d0ecff"], 8, "#7dffb0"), g: [[-44, 0], [44, 0], [-24, 16], [24, 16]] },
    { n: "ZERSTÖRER NACHTFALTER", im: hull(116, 60, function (t) { return t < .2 ? .16 + t * 1.2 : t < .5 ? .4 + (t - .2) * 2 : t < .6 ? 1 : t < .78 ? .55 : t < .9 ? .8 : .3; }, ["#200f3a", "#43207a", "#6a35b0", "#a066e0", "#e8c0ff"], 5, "#ff77a8"), g: [[-48, 6], [48, 6], [-28, 20], [28, 20]] }];
  var PLAT = [0, 1, 2].map(function (k) { return hull(118 - k * 14, 190, function (t) { return [.9, .7, 1, .8, .55, .95, .75][Math.floor(t * 6.99)]; }, ["#141a34", "#232c50", "#36426e", "#5a6898", "#8f9ec8"], 11 + k, "#ffa300"); });
  var PLN = [PX.planet(44, ["#3a1240", "#7e2553", "#c2416a", "#ff7f6e", "#ffb87a", "#ffe0a8"], { band: 1, seed: 4 }), PX.planet(30, ["#0b2540", "#0f4a5e", "#148a86", "#4fd6a4", "#b8ffd0"], { seed: 6 }), PX.planet(16, ["#1d2b53", "#3d5a9a", "#7aa8d8", "#d8f0ff"], { seed: 2 })];
  var THEME = [[["#060620", "#0b0d38", "#151452", "#231a68"], ["#1d1b68", "#46238a", "#8a2f9a", "#ff77a8"]], [["#04121c", "#06222e", "#0a3844", "#0f5058"], ["#0c4a5a", "#128a80", "#4fd6a4"]], [["#1a0612", "#2e0a1e", "#4a1228", "#6e1f30"], ["#5a1630", "#a83242", "#ff8a4e"]]], skies = [], stars = [], panel;
  for (var i = 0; i < 110; i++) stars.push([Math.random(), Math.random(), PX.pick([.2, .2, .45, 1])]);
  function lay() { side = V.w - 180 >= 236 ? Math.floor((V.w - Math.min(330, V.w - 180)) / 2) : 0; F = V.w - side * 2; H = V.h; ox = side; }
  function size() { lay(); skies = []; panel = null; }
  function sky(k) { return skies[k] || (skies[k] = PX.sky(F, H, THEME[k][0], THEME[k][1])); }

  var p, shots, foes, orbs, drops, plats, wave, queue, qt, score0, hearts, bombs, wep, lvl, shield, safe, cd, mcd, mult, chain, chainT, kills, boss, gone, t, scroll, ban, banT, flash, sector, clearT, drag, seen, dropN;
  function reset() { lay(); p = { x: F / 2, y: H * .78, tx: F / 2, ty: H * .78, b: 0 }; shots = []; foes = []; orbs = []; drops = []; plats = []; wave = 0; queue = []; qt = 0; hearts = 3; bombs = 2; wep = 0; lvl = 1; shield = 0; safe = 1.5; cd = 0; mcd = 0; mult = 1; chain = 0; chainT = 0; kills = 0; boss = null; gone = false; t = 0; scroll = 0; flash = 0; sector = 0; clearT = 1.2; drag = null; dropN = 0; banner("SEKTOR 1"); }
  function banner(s, c) { ban = s; banT = 2.2; banner.c = c || "#ffec27"; }
  var WN = ["VULKAN", "LASER", "RAKETEN"], WC = ["#ffa300", "#29adff", "#ff004d"];
  function hsc() { return Math.sqrt(H / 240); } function hard() { return wave - 1; }
  function foe(k, x, y, o) { var D = { grunt: [GRUNT, 1, 8, 20], diver: [DIVER, 1, 8, 25], kami: [KAMI, 2, 8, 30], guns: [GUNS, 14, 12, 120], tur: [TUR, 6, 8, 60], gen: [GEN, 4, 6, 50], mine: [MINE, 3, 8, 25], rock: [null, 5, 13, 30], peb: [null, 1, 6, 15] }[k], f = Object.assign({ k: k, im: D[0], hp: Math.ceil(D[1] * (1 + hard() * (D[1] > 2 ? .07 : .03))), r: D[2], pts: D[3], x: x, y: y, t: 0, fl: 0, cd: rnd(1, 3), a: 0 }, o); if (k === "rock") { f.im = ROCK[Math.floor(Math.random() * 3)]; f.w = rnd(-1.6, 1.6); } if (k === "peb") { f.im = ROCK[3 + Math.floor(Math.random() * 3)]; f.w = rnd(-3, 3); } foes.push(f); return f; }
  function q(d, f) { queue.push([d, f]); }
  /* Wellen: jede Funktion legt Gegner mit Verzögerung in die Warteschlange */
  var W = {
    snake: function () { for (var s = 0; s < 2 + (hard() > 6); s++) (function (s) { var cx = F * (s % 2 ? .7 : .3), A = F * .22; for (var i = 0; i < 8; i++) q(i ? .24 : s ? 1.3 : .2, function () { foe("diver", cx, -12, { path: function (f) { f.x = cx + Math.sin(f.t * 1.9 + s * 3.1) * A; f.y = -12 + f.t * 52 * hsc(); } }); }); })(s); },
    block: function () { var n = F > 300 ? 8 : 6, rows = hard() > 5 ? 4 : 3; for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) (function (r, i) { var l = r % 2; q(i ? .13 : .5, function () { foe(r ? "grunt" : "kami", l ? -14 : F + 14, H * .5, { hx: F / 2 + (i - (n - 1) / 2) * Math.min(30, F / (n + 1)), hy: V.top + 22 + r * 18, st: 0, dive: 3 + Math.random() * 9, path: form }); }); })(r, i); },
    rocks: function () { var n = 11 + Math.min(12, hard()); for (var i = 0; i < n; i++) q(i ? .62 - Math.min(.25, hard() * .02) : .2, function () { foe("rock", rnd(14, F - 14), -18, { vx: rnd(-16, 16), vy: rnd(34, 62) * hsc() }); }); },
    guns: function () { var n = 2 + (hard() > 7); for (var i = 0; i < n; i++) (function (i) { q(i ? 1.1 : .3, function () { foe("guns", F * (i + 1) / (n + 1), -16, { cd: 1.4 + i * .5, path: function (f) { var y = V.top + 34 + (i % 2) * 24; f.y += (y - f.y) * .012; f.x = F * (i + 1) / (n + 1) + Math.sin(f.t * .9 + i * 2) * F * .12; } }); }); })(i); W.dash(4); },
    dash: function (n) { for (var i = 0; i < (n || 9); i++) q(i ? .75 : 1.2, function () { var x = rnd(14, F - 14); foe("kami", x, -12, { path: function (f, dt) { if (f.t < .7) f.y += 48 * dt; else { if (f.va == null) { f.va = Math.atan2(p.y - f.y, p.x - f.x); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 165 * hsc() * dt; f.y += Math.sin(f.va) * 165 * hsc() * dt; } } }); }); },
    base: function () { q(.2, function () { for (var k = 0; k < 2; k++) { var im = PLAT[(wave + k) % 3], P = { im: im, x: F * (k ? .7 : .3), y: -im.height / 2 - k * 170 }; plats.push(P); [[-22, -64], [22, -64], [-30, -8], [30, -8], [0, -36], [-18, 48], [18, 48], [0, 20]].forEach(function (g, i) { foe(i === 4 || i === 7 ? "gen" : "tur", P.x + g[0], P.y + g[1], { on: P, gx: g[0], gy: g[1], cd: rnd(.6, 3) }); }); } }); for (var i = 0; i < 4; i++) q(2.4, function () { var l = Math.random() < .5; for (var j = 0; j < 3; j++) foe("grunt", l ? -12 - j * 18 : F + 12 + j * 18, V.top + 20 + j * 8, { path: function (f, dt) { f.x += (l ? 62 : -62) * dt; f.y += Math.sin(f.t * 3) * 14 * dt; } }); }); },
    mines: function () { for (var r = 0; r < 4; r++) (function (r) { q(r ? 1.5 : .3, function () { var n = Math.floor(F / 44), gap = Math.floor(Math.random() * n); for (var i = 0; i < n; i++) if (i !== gap) foe("mine", (i + .5) * F / n, -14 - (i % 2) * 14, { vx: 0, vy: 40 * hsc() }); }); })(r); W.dash(3); } };
  var PLAN = [["snake", "block", "rocks", "guns"], ["base", "snake", "mines", "block"], ["rocks", "guns", "base", "dash"]];
  function form(f, dt) { if (f.st === 0) { var k = Math.min(1, f.t / 1.5), e = 1 - Math.pow(1 - k, 3), sx = f.x0 = f.x0 == null ? f.x : f.x0; f.x = sx + (f.hx - sx) * e; f.y = H * .5 + Math.sin(k * 3.14) * H * .12 + (f.hy - H * .5) * e; if (k === 1) f.st = 1; } else if (f.st === 1) { f.x = f.hx + Math.sin(t * 1.1) * 12; f.y = f.hy + Math.sin(t * 2 + f.hx * .05) * 2; f.dive -= dt; if (f.dive < 0) { f.st = 2; f.dx = f.x; f.dt = 0; f.dd = p.x > f.x ? 1 : -1; PX.fx("click"); } } else { f.dt += dt; f.y += (30 + f.dt * 95) * hsc() * dt; f.x += Math.cos(f.dt * 3.2) * f.dd * 80 * dt; if (f.y > H + 14) { f.y = -14; f.st = 3; } if (f.st === 3) { f.st = 1; f.dive = rnd(2, 6); } } }
  function nextWave() { wave++; if (wave % 5 === 0) { var k = (wave / 5 - 1) % 3, D = BOSS[k], n = wave / 5; boss = { D: D, k: k, x: F / 2, y: -40, hp: 250 + n * 130, t: 0, fl: 0, cd: 2, sp: 0, dying: 0, beam: 0 }; boss.max = boss.hp; banner("WARNUNG!", "#ff004d"); PX.fx("warn"); return; } var L = PLAN[sector % 3]; W[L[(wave - 1) % 5]](); }
  function shot(x, y, a, v, k) { if (orbs.length < 170) orbs.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: k || 0 }); }
  function aim(f) { return Math.atan2(p.y - f.y, p.x - f.x); } function spd() { return (68 + Math.min(45, hard() * 2.4)) * hsc(); }
  function drop(x, y) { var k = ["P", "R", "S", "L", "P", "B", "V"][dropN++ % 7]; drops.push({ k: k, x: PX.clamp(x, 12, F - 12), y: y, t: 0 }); }
  function kill(f) { f.dead = true; kills++; chain++; chainT = 2.6; var m = Math.min(5, 1 + Math.floor(chain / 8)); if (m > mult) { PX.pop("x" + m + "!", p.x + ox, p.y - 24, "#7dffb0", 16); PX.fx("power"); } mult = m; var s = f.pts * mult; PX.add(s); if (f.pts >= 50) PX.pop("+" + s, f.x + ox, f.y); PX.boom(f.x + ox, f.y, f.r * 1.5, { g: 30, col: f.k === "rock" || f.k === "peb" ? ["#ffccaa", "#83769c", "#ab5236"] : ["#8a90ab", "#ff004d", "#ffec27"] });
    if (f.k === "rock") for (var i = 0; i < 2; i++) foe("peb", f.x + (i ? 6 : -6), f.y, { vx: i ? rnd(18, 42) : rnd(-42, -18), vy: f.vy * 1.1 }); if (f.k === "mine") for (i = 0; i < 6; i++) if (hard() > 4) shot(f.x, f.y, i * 1.047, spd() * .7, 1); if (kills % (13 + lvl * 3) === 0) drop(f.x, f.y); }
  function hit() { if (safe > 0 || gone) return; if (shield > 0) { shield--; safe = .9; PX.fx("hit"); PX.shake(3); PX.spark(p.x + ox, p.y, 24, ["#fff", "#8fd4ff", "#29adff"], 120); return; } hearts--; chain = 0; mult = 1; lvl = Math.max(1, lvl - 1); safe = 2.2; orbs = orbs.filter(function (o) { return Math.hypot(o.x - p.x, o.y - p.y) > 70; }); PX.fx("hurt"); PX.shake(7); PX.boom(p.x + ox, p.y, 16, { col: ["#fff1e8", "#29adff", "#8a90ab"] }); if (hearts <= 0) { gone = true; for (var i = 0; i < 5; i++) PX.boom(p.x + ox + rnd(-14, 14), p.y + rnd(-12, 12), rnd(12, 28), { col: ["#29adff", "#8a90ab"] }); PX.over(); } }
  function bomb() { if (bombs <= 0 || gone) { PX.fx("bad"); return; } bombs--; flash = .5; safe = Math.max(safe, 1.2); PX.shake(7); PX.fx("big"); orbs.forEach(function (o) { PX.spark(o.x + ox, o.y, 2, ["#fff", "#ffec27"], 40); PX.add(1); }); orbs = []; foes.slice().forEach(function (f) { if (f.y > -10 && !f.dead) { f.hp -= 15; f.fl = .1; if (f.hp <= 0) kill(f); } }); if (boss && !boss.dying) hurtBoss(45); for (var i = 0; i < 7; i++) PX.boom(ox + rnd(20, F - 20), rnd(V.top, H * .7), rnd(16, 30)); }
  function hurtBoss(d) { if (boss.y < 10) return; boss.hp -= d; boss.fl = .04; if (boss.hp <= 0 && !boss.dying) { boss.dying = .001; orbs = []; PX.fx("win"); banner("ZERSTÖRT!", "#7dffb0"); } }
  function fire() { var x = p.x, y = p.y - 9, i, n; if (wep === 1) { cd = .15; n = lvl < 2 ? 1 : lvl < 4 ? 2 : 3; for (i = 0; i < n; i++) shots.push({ k: 1, x: x + (i - (n - 1) / 2) * 9, y: y, vx: 0, vy: -470, d: 2 + (lvl > 2 ? .6 : 0), r: 3, hit: [] }); PX.fx("laser"); } else { var A = wep === 0 ? [[0, 0], [0, .1], [0, .1, .22], [0, .09, .2, .34], [0, .08, .18, .3, .44]][lvl - 1] : [0]; cd = .115; A.forEach(function (a, k) { (k && a ? [-a, a] : [-1, 1]).forEach(function (z, j) { shots.push({ k: 0, x: x + (k && a ? (j ? 4 : -4) : z * 3), y: y, vx: k && a ? Math.sin(z) * 400 : 0, vy: -400, d: 1, r: 2 }); }); }); if (Math.random() < .6) PX.fx("shoot"); } }
  function step(dt) { t += dt; safe = Math.max(0, safe - dt); cd -= dt; mcd -= dt; banT -= dt; flash = Math.max(0, flash - dt); scroll += dt * (boss ? 14 : 34); chainT -= dt; if (chainT < 0 && chain) { chain = 0; mult = 1; }
    var kx = (on.right ? 1 : 0) - (on.left ? 1 : 0), ky = (on.down ? 1 : 0) - (on.up ? 1 : 0), ax = p.x, i; if (kx || ky) { var z = kx && ky ? .72 : 1; p.x += kx * 165 * z * dt; p.y += ky * 165 * z * dt; p.tx = p.x; p.ty = p.y; } else { var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), m = 330 * hsc() * dt; if (d > m) { dx *= m / d; dy *= m / d; } p.x += dx; p.y += dy; }
    p.x = PX.clamp(p.x, 9, F - 9); p.y = PX.clamp(p.y, V.top + 20, H - 14); p.b += (PX.clamp((p.x - ax) / dt / 120, -1, 1) - p.b) * Math.min(1, dt * 10);
    PX.spark(p.x + ox + rnd(-1, 1), p.y + 9, Math.random() < .6 ? 1 : 0, ["#fff1e8", "#ffec27", "#ffa300", "#ff004d"], 14, { vy: 70, t: .3 });
    if (cd <= 0) fire(); if (wep === 2 && mcd <= 0) { mcd = .62; for (i = 0; i < Math.min(5, lvl + 1); i++) shots.push({ k: 2, x: p.x + (i % 2 ? 7 : -7), y: p.y, a: -1.57 + (i - lvl / 2) * .5, d: 3, r: 4, t: 2.2 }); }
    if (queue.length) { qt += dt; while (queue.length && qt >= queue[0][0]) { qt -= queue[0][0]; queue.shift()[1](); } clearT = .9; } else if (!foes.length && !boss) { clearT -= dt; if (clearT < 0) { qt = 0; clearT = .9; nextWave(); } }
    plats = plats.filter(function (P) { P.y += 34 * hsc() * dt; return P.y - P.im.height / 2 < H; });
    foes = foes.filter(function (f) { if (f.dead) return false; f.t += dt; f.fl -= dt; if (f.w) f.a += f.w * dt; if (f.on) { f.x = f.on.x + f.gx; f.y = f.on.y + f.gy; } else if (f.path) f.path(f, dt); else { f.x += f.vx * dt; f.y += f.vy * dt; if (f.x < f.r && f.vx < 0 || f.x > F - f.r && f.vx > 0) f.vx *= -1; }
      f.cd -= dt; var vis = f.y > V.top - 6 && f.y < H * .72; if (f.cd < 0 && vis) { if (f.k === "guns") { f.cd = Math.max(1, 1.9 - hard() * .05); for (var j = -1; j < 2; j++) shot(f.x, f.y + 10, aim(f) + j * .28, spd(), 2); PX.fx("laser"); } else if (f.k === "tur") { f.cd = Math.max(1.4, 2.9 - hard() * .08); shot(f.x, f.y, aim(f), spd(), 0); } else if ((f.k === "grunt" || f.k === "diver") && Math.random() < .3 + Math.min(.4, hard() * .04)) { f.cd = rnd(2, 4); shot(f.x, f.y + 5, aim(f), spd(), 1); } else f.cd = 1.2; }
      if (!f.on && Math.hypot(f.x - p.x, f.y - p.y) < f.r + 4 && !gone) { if (safe <= 0) { hit(); f.hp -= 6; if (f.hp <= 0) kill(f); } } return !f.dead && f.y < H + 24 && f.x > -90 && f.x < F + 90; });
    if (gone) return; if (boss) bossStep(dt); if (gone) return;
    shots = shots.filter(function (s) { if (s.k === 2) { s.t -= dt; var b = null, bd = 1e9; foes.forEach(function (f) { if (f.dead || f.y < 0) return; var d = Math.hypot(f.x - s.x, f.y - s.y); if (d < bd) { bd = d; b = f; } }); if (boss && !boss.dying) b = b || boss; if (b) { var w = Math.atan2(b.y - s.y, b.x - s.x); s.a += Math.atan2(Math.sin(w - s.a), Math.cos(w - s.a)) * Math.min(1, dt * 8); } s.x += Math.cos(s.a) * 250 * dt; s.y += Math.sin(s.a) * 250 * dt; if (Math.random() < .5) PX.spark(s.x + ox, s.y, 1, ["#fff1e8", "#ffa300", "#5f574f"], 10, { t: .3 }); if (s.t < 0) return false; } else { s.x += s.vx * dt; s.y += s.vy * dt; }
      if (s.y < V.top - 22 || s.x < -10 || s.x > F + 10 || s.y > H + 10) return false; for (var i = 0; i < foes.length; i++) { var f = foes[i]; if (f.dead || s.hit && s.hit.indexOf(f) >= 0) continue; if (Math.abs(f.x - s.x) < f.r + s.r && Math.abs(f.y - s.y) < f.r + (s.k === 1 ? 8 : 4)) { f.hp -= s.d; f.fl = .05; PX.spark(s.x + ox, s.y - 3, 2, ["#fff", WC[s.k]], 50, { t: .2 }); if (f.hp <= 0) kill(f); else PX.fx("hit"); if (s.k === 1) { s.hit.push(f); continue; } if (s.k === 2) PX.boom(s.x + ox, s.y, 6); return false; } }
      if (boss && !boss.dying && Math.abs(s.x - boss.x) < boss.D.im.width * .42 && s.y < boss.y + 16 && s.y > boss.y - 30) { hurtBoss(s.d); PX.spark(s.x + ox, s.y, 3, ["#fff", WC[s.k]], 70, { t: .25 }); return false; } return true; });
    orbs = orbs.filter(function (o) { o.x += o.vx * dt; o.y += o.vy * dt; if (Math.hypot(o.x - p.x, o.y - p.y) < 5) { if (safe <= 0) { hit(); return false; } } return o.x > -8 && o.x < F + 8 && o.y > -12 && o.y < H + 8; });
    drops = drops.filter(function (o) { o.t += dt; var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < 44) { o.x += (p.x - o.x) * dt * 7; o.y += (p.y - o.y) * dt * 7; } else { o.y += 30 * hsc() * dt; o.x += Math.sin(o.t * 2) * 14 * dt; } if (d < 15) { take(o.k); return false; } return o.y < H + 12; }); }
  function take(k) { var s; if (k === "H") { hearts = Math.min(5, hearts + 1); s = "REPARIERT"; } else if (k === "S") { shield = Math.min(3, shield + 1); s = "SCHILD"; } else if (k === "B") { bombs = Math.min(5, bombs + 1); s = "BOMBE"; } else { if (k !== "P") wep = "VLR".indexOf(k); if (lvl === 5) PX.add(100); lvl = Math.min(5, lvl + 1); s = WN[wep] + " " + lvl; } PX.add(25); PX.fx("power"); PX.pop(s, p.x + ox, p.y - 22, "#7dffb0"); PX.spark(p.x + ox, p.y, 16, ["#fff", "#ffec27", "#7dffb0"], 90); }
  function bossStep(dt) { var b = boss, half = b.hp < b.max / 2; b.t += dt; b.fl -= dt; if (b.dying) { b.dying += dt; b.y += 6 * dt; if (Math.random() < .12) PX.boom(b.x + ox + rnd(-48, 48), b.y + rnd(-24, 24), rnd(8, 20), { col: ["#8a90ab", "#ffec27"] }); if (b.dying > 1.9) { for (var i = 0; i < 9; i++) PX.boom(b.x + ox + rnd(-50, 50), b.y + rnd(-24, 24), rnd(18, 36), { col: ["#8a90ab", "#ff004d", "#ffec27"] }); flash = .5; var s = 1000 + 500 * sector; PX.add(s); PX.pop("+" + s, b.x + ox, b.y, "#7dffb0", 16); drops.push({ k: "H", x: b.x - 24, y: b.y, t: 0 }, { k: "P", x: b.x, y: b.y, t: 0 }, { k: "B", x: b.x + 24, y: b.y, t: 0 }); boss = null; sector++; clearT = 3; banner("SEKTOR " + (sector + 1)); } return; }
    b.y += (V.top + 44 - b.y) * dt * 1.2; if (b.t > 2) b.x = F / 2 + Math.sin((b.t - 2) * (half ? .9 : .6)) * Math.max(0, F / 2 - b.D.im.width * .5); b.cd -= dt; var g = b.D.g, v = spd();
    if (b.k === 1 && half && !b.beam && b.cd < 0 && b.sp % 4 === 3) { b.beam = 2.2; b.sp++; PX.fx("warn"); }
    if (b.beam) { b.beam = Math.max(0, b.beam - dt); if (b.beam < 1.2 && b.beam > .1) { if (Math.random() < .3) PX.shake(2); if (Math.abs(p.x - b.x) < 12 && p.y > b.y) hit(); } if (b.cd < 0) b.cd = .3; }
    else if (b.cd < 0 && b.t > 2.2) { b.sp++; var ph = Math.floor(b.sp / 6) % 3, k; if (b.k === 0) { if (ph === 1) { b.cd = .22; k = g[b.sp % 4]; shot(b.x + k[0], b.y + k[1], 1.571 + Math.sin(b.sp * .7) * .7, v * 1.15, 1); } else { b.cd = half ? .85 : 1.15; g.slice(0, 2).forEach(function (q) { var a = Math.atan2(p.y - b.y - q[1], p.x - b.x - q[0]); for (var j = -1; j < 2; j++) shot(b.x + q[0], b.y + q[1], a + j * .25, v, 0); }); } } else if (b.k === 1) { b.cd = half ? .95 : 1.3; var n = 12 + (half ? 4 : 0); for (k = 0; k < n; k++) shot(b.x, b.y + 10, k / n * 6.283 + b.sp * .13, v * .85, 2); } else { if (ph === 2) { b.cd = 1.1; if (foes.length < 6) for (k = 0; k < 2; k++) foe("kami", b.x + (k ? 40 : -40), b.y + 10, { path: function (f, dt) { if (f.va == null) { f.va = aim(f); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 125 * hsc() * dt; f.y += Math.sin(f.va) * 125 * hsc() * dt; } }); } else { b.cd = half ? .11 : .15; shot(b.x, b.y + 12, b.sp * .42, v * .8, 2); shot(b.x, b.y + 12, b.sp * .42 + 3.14, v * .8, 0); } } PX.fx("click"); }
    if (Math.abs(p.x - b.x) < b.D.im.width * .4 && Math.abs(p.y - b.y) < 24) hit(); }

  var CAP = { P: "#00a040", V: "#c96a00", L: "#065ab5", R: "#c2002e", S: "#12808a", B: "#6a2fb5", H: "#c2307a" };
  function tablet(c, w, h) { if (!panel) { panel = PX.mk(side, h); var x = panel.getContext("2d"), i, y; for (y = 0; y < h; y++) for (i = 0; i < side; i++) { var d = side - i; x.fillStyle = d < 2 ? "#0b0b1e" : d < 4 ? "#8a90ab" : d < 7 ? "#454b63" : ["#12123a", "#181848"][(Math.floor(i / 8) + Math.floor(y / 8)) % 2]; x.fillRect(i, y, 1, 1); } for (y = 0; y < h; y++) for (i = 0; i < 4; i++) { x.fillStyle = ["#ff004d", "#ffa300", "#ffec27", "#29adff"][i]; x.fillRect(side - 26 - i * 5 - Math.round(Math.sin(y / h * 3.14) * 18), y, 3, 1); } x.fillStyle = "#12123a"; x.fillRect(4, V.top + 2, side - 14, 104); } c.drawImage(panel, 0, 0); c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(panel, 0, 0); c.restore(); }
  function draw(c, w, h, mode) { lay(); if (!skies.length || !skies[0] && !skies[sector % 3]) skies = []; var T = PX.time(), i, menu = mode === "menu", k = sector % 3; if (menu) scroll += .5; c.save(); c.translate(ox, 0); var sk = sky(k), sy = Math.floor(scroll * .12) % H; c.drawImage(sk, 0, 0); 
    var P = PLN[k], py = ((scroll * .16 + h * .25) % (h + 260)) - 90; c.drawImage(P, Math.round(F * .66), Math.round(py)); P = PLN[(k + 2) % 3]; c.drawImage(P, Math.round(F * .12), Math.round(((scroll * .1 + h * .6) % (h + 160)) - 80));
    stars.forEach(function (s) { var y = (s[1] * (h + 10) + scroll * s[2] * 3) % (h + 10) - 5; c.fillStyle = s[2] > .8 ? "#fff" : s[2] > .4 ? "#8f98d8" : "#4b4f8f"; c.fillRect(Math.floor(s[0] * F), Math.floor(y), 1, s[2] > .8 ? 3 : 1); });
    plats.forEach(function (q) { c.globalAlpha = .45; c.fillStyle = "#04040f"; c.fillRect(Math.round(q.x - q.im.width / 2 + 7), Math.round(q.y - q.im.height / 2 + 10), q.im.width - 8, q.im.height); c.globalAlpha = 1; PX.put(c, q.im, q.x, q.y); });
    foes.forEach(function (f) { var o = { flash: f.fl > 0 }; if (f.w || f.va != null) o.a = f.w ? Math.round(f.a * 5) / 5 : f.a; PX.put(c, f.im, f.x, f.y, o); if (f.k === "tur" && f.fl <= 0) { var a = aim(f); PX.line(c, f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3, f.x + Math.cos(a) * 9, f.y + Math.sin(a) * 9, "#c2c3c7", 2); } if (f.k === "mine" && Math.floor(T * 4 + f.x) % 2) PX.disc(c, f.x, f.y, 2, "#ff77a8"); if ((f.k === "kami" || f.k === "diver") && Math.floor(T * 20) % 2 && f.va == null) { c.fillStyle = "#8fd4ff"; c.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 8, 2, 3); } });
    if (boss) { var b = boss, bx = b.x + (b.dying ? rnd(-2, 2) : 0); if (b.beam) { if (b.beam > 1.2) { c.fillStyle = Math.floor(T * 14) % 2 ? "#ff004d" : "#ff77a8"; c.fillRect(Math.round(bx), Math.round(b.y), 1, h); } else { [[12, "#065ab5"], [9, "#29adff"], [5, "#8fd4ff"], [2, "#fff"]].forEach(function (q) { var r = q[0] + Math.round(Math.sin(T * 40)); c.fillStyle = q[1]; c.fillRect(Math.round(bx - r), Math.round(b.y), r * 2, h); }); } } PX.put(c, b.D.im, bx, b.y); b.D.g.forEach(function (g) { PX.disc(c, bx + g[0], b.y + g[1], 5, "#0b0b1e"); PX.disc(c, bx + g[0], b.y + g[1], 4, "#454b63"); PX.disc(c, bx + g[0], b.y + g[1], 2, Math.floor(T * 6) % 2 ? "#ffec27" : "#ff004d"); }); var r = 7 + Math.sin(T * 6); PX.disc(c, bx, b.y + 4, r + 2, "#0b0b1e"); PX.disc(c, bx, b.y + 4, r, b.fl > 0 ? "#ffec27" : b.hp < b.max / 2 ? "#ff004d" : "#12c2b0"); PX.disc(c, bx - 1, b.y + 3, r * .5, "#fff1e8"); }
    drops.forEach(function (o) { var y = Math.round(o.y), x = Math.round(o.x); PX.disc(c, x, y, 9, Math.floor(T * 6) % 2 ? "#fff1e8" : "#0b0b1e"); PX.disc(c, x, y, 7, CAP[o.k]); if (o.k === "H") PX.put(c, PX.HEART, x, y); else PX.text(c, o.k, x + 1, y - 4, { ol: null }); });
    shots.forEach(function (s) { var x = Math.round(s.x), y = Math.round(s.y); if (s.k === 1) { c.fillStyle = "#065ab5"; c.fillRect(x - 2, y - 8, 5, 16); c.fillStyle = "#29adff"; c.fillRect(x - 1, y - 9, 3, 18); c.fillStyle = "#fff"; c.fillRect(x, y - 8, 1, 16); } else if (s.k === 2) PX.put(c, MISS, x, y, { a: s.a + 1.571 }); else { c.fillStyle = "#ffa300"; c.fillRect(x - 1, y - 3, 3, 7); c.fillStyle = "#fff1e8"; c.fillRect(x, y - 4, 1, 6); } });
    if (!gone && !(safe > 0 && Math.floor(T * 14) % 2 && mode === "play")) { var X = menu ? F / 2 : p.x, Y = menu ? h * .8 : p.y, B = menu ? 0 : p.b, s = SHIP, sw = Math.round(s.width * (1 - Math.abs(B) * .28)); if (sw % 2 === 0) sw--; c.drawImage(s, Math.round(X - sw / 2), Math.round(Y - s.height / 2), sw, s.height); c.fillStyle = Math.floor(T * 24) % 2 ? "#ffec27" : "#ffa300"; c.fillRect(Math.round(X) - 1, Math.round(Y) + 8, 3, 3 + Math.floor(T * 18) % 3); if (shield > 0 && !menu) for (i = 0; i < shield; i++) PX.circle(c, X, Y, 14 + i * 2, i ? "#065ab5" : "#8fd4ff"); }
    orbs.forEach(function (o) { c.drawImage(ORB[o.k], Math.round(o.x) - 4, Math.round(o.y) - 4); }); c.restore(); PX.parts(c, 0, 0);
    if (flash > .3) { c.fillStyle = "rgba(255,241,232," + (flash - .3) * 4 + ")"; c.fillRect(ox, 0, F, h); } if (side) tablet(c, w, h); if (menu) return; var ty = V.top;
    if (side) { var L = 8, R = w - side + 14; PX.text(c, "SEKTOR", L, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, sector + 1, L, ty + 19, { al: "l", size: 16, c: "#ffec27" }); PX.text(c, "SCHIFF", L, ty + 42, { al: "l", c: "#8fd4ff" }); PX.hearts(c, hearts, Math.max(3, hearts), L, ty + 54); PX.text(c, "KETTE", L, ty + 72, { al: "l", c: "#8fd4ff" }); PX.text(c, "x" + mult, L, ty + 83, { al: "l", size: 16, c: mult > 1 ? "#7dffb0" : "#c2c3c7" });
      PX.text(c, "WAFFE", R, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, WN[wep], R, ty + 20, { al: "l", c: WC[wep] === "#ff004d" ? "#ff77a8" : WC[wep] }); for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[wep] : "#2b2a6b"; c.fillRect(R + i * 10, ty + 32, 8, 5); } PX.text(c, "BOMBEN", R, ty + 48, { al: "l", c: "#8fd4ff" }); for (i = 0; i < bombs; i++) { PX.disc(c, R + 4 + i * 11, ty + 64, 4, "#c56cf0"); c.fillStyle = "#fff"; c.fillRect(R + 2 + i * 11, ty + 62, 2, 2); } PX.text(c, "SCHILD", R, ty + 76, { al: "l", c: "#8fd4ff" }); PX.text(c, shield, R, ty + 87, { al: "l", c: "#fff1e8" }); }
    else { PX.hearts(c, hearts, Math.max(3, hearts), 6, ty); for (i = 0; i < bombs; i++) { PX.disc(c, 9 + i * 10, ty + 15, 3, "#c56cf0"); c.fillStyle = "#fff"; c.fillRect(8 + i * 10, ty + 13, 1, 1); } PX.text(c, WN[wep], w - 6, ty, { al: "r", c: wep === 2 ? "#ff77a8" : WC[wep] }); for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[wep] : "#2b2a6b"; c.fillRect(w - 46 + i * 8, ty + 12, 7, 4); } if (mult > 1) PX.text(c, "x" + mult, w / 2, ty + (boss ? 18 : 0), { c: "#7dffb0" }); }
    if (boss && !boss.dying) { PX.bar(c, w / 2 - 50, ty, 100, boss.hp / boss.max, "#ff004d"); if (boss.t < 4.5) PX.text(c, boss.D.n, w / 2, ty + 10, { c: "#ff77a8" }); }
    if (banT > 0 && (ban !== "WARNUNG!" || Math.floor(T * 5) % 2)) PX.text(c, ban, w / 2, h * .4, { size: 16, c: banner.c });
    if (t < 6 && t > 1.6 && mode === "play") { PX.text(c, PX.isTouch() ? "FINGER ZIEHEN = FLIEGEN" : "MAUS ODER PFEILE = FLIEGEN", w / 2, h * .54, { c: "#7dffb0" }); PX.text(c, PX.isTouch() ? "KNOPF = SUPERBOMBE" : "KLICK / LEERTASTE = BOMBE", w / 2, h * .54 + 12, { c: "#7dffb0" }); } }
  PX.game({ id: "sternenhagel", title: "Sternenhagel", how: "Dein Schiff feuert von allein, du weichst aus. Zieh irgendwo mit dem Finger oder nimm Maus oder Pfeiltasten. Sammle die Kapseln: Vulkan, Laser, Raketen, Schild und Bomben. Nach vier Wellen kommt ein Boss. <b>Superbombe:</b> Knopf, Klick oder Leertaste.", chips: 1000, tempo: 164, size: size,
    buttons: [{ n: "fire", side: "r", c: "#c56cf0" }], key: function (n) { if (n === "fire") bomb(); },
    tap: function (x, y, id, ty) { if (ty === "mouse") return bomb(); drag = { id: id, x: x, y: y }; }, hover: function (x, y, id, ty) { if (!p) return; if (ty === "mouse") { p.tx = x - ox; p.ty = y; } else if (drag && drag.id === id) { p.tx = PX.clamp(p.tx + (x - drag.x) * 1.35, 9, F - 9); p.ty = PX.clamp(p.ty + (y - drag.y) * 1.35, V.top + 20, H - 14); drag.x = x; drag.y = y; } },
    tune: { lead: [64, 0, 64, 67, 0, 71, 0, 76, 0, 74, 0, 71, 72, 0, 71, 0, 60, 0, 60, 64, 0, 67, 0, 72, 0, 71, 0, 67, 69, 0, 67, 0, 62, 0, 62, 66, 0, 69, 0, 74, 0, 72, 0, 69, 71, 0, 69, 0, 71, 0, 72, 71, 0, 69, 67, 66, 0, 64, 0, 0, 63, 0, 66, 0], bass: [40, 40, 40, 52, 40, 40, 52, 40, 40, 40, 40, 52, 40, 50, 52, 40, 36, 36, 36, 48, 36, 36, 48, 36, 36, 36, 36, 48, 36, 47, 48, 36, 38, 38, 38, 50, 38, 38, 50, 38, 38, 38, 38, 50, 38, 48, 50, 38, 47, 47, 35, 47, 47, 35, 47, 47, 47, 47, 35, 47, 47, 45, 47, 35], arp: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [48, 52, 55], [50, 54, 57], [50, 54, 57], [47, 51, 54], [47, 51, 54]], dr: "k.s.kks.k.s.k.sh" },
    reset: reset, step: step, draw: draw });
  window.__game = { get s() { return { wave: wave, sector: sector, hearts: hearts, bombs: bombs, w: WN[wep] + lvl, sh: shield, boss: boss && Math.round(boss.hp), foes: foes.length, orbs: orbs.length, score: PX.inst.score | 0, mode: PX.inst.mode, x: p.x | 0, y: p.y | 0 }; }, wave: function (n) { wave = n - 1; sector = Math.floor((n - 1) / 5); queue = []; foes = []; plats = []; boss = null; lvl = 3; nextWave(); },
    bot: function (sk) { var best = -1e9, bx, by, tg = null; foes.forEach(function (f) { if (f.y > 0 && f.y < p.y && (!tg || f.y > tg.y)) tg = f; }); if (boss) tg = boss; var dr = drops[0]; for (var i = 0; i < 26; i++) { var x = i ? PX.clamp(p.x + rnd(-60, 60), 12, F - 12) : p.x, y = i ? PX.clamp(p.y + rnd(-34, 34), H * .55, H - 18) : p.y, s = -Math.abs(y - H * .82) * .1 - Math.abs(x - (dr ? dr.x : tg ? tg.x : F / 2)) * .25; if (Math.random() < sk) orbs.concat(foes).forEach(function (o) { for (var q = .05; q < .5; q += .15) { var d = Math.hypot(o.x + (o.vx || 0) * q - x, o.y + (o.vy || 40) * q - y); if (d < 22) s -= (22 - d) * 9; } }); if (s > best) { best = s; bx = x; by = y; } } p.tx = bx; p.ty = by; } };
})();
