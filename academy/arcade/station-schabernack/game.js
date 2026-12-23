/* Station Schabernack – ein kleiner Putzroboter will raus, der Bordcomputer hat andere Pläne. 12 Räume mit Fallen, 10 Ersatzroboter.
   Raum = 24 × 13 Felder zu 10 Pixeln. # fest · a–m bewegliche Gruppen · 1–5 Stacheln unten · 6–9 Stacheln oben · S Start · D Tür · F falsche Tür
   C Kiste · T/U Geschütz (schießt nach links/rechts) · O Bordcomputer. „go“ läuft in jedem Schritt und löst die Gemeinheiten aus. */
(function () {
  "use strict";
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, RW = 240, RH = 130, U = 10;
  var BP = { pal: { w: "#fff1e8", s: "#8a90ab", y: "#29adff" } };
  var MO = (window.ACA_MODELS && window.ARC && ACA_MODELS.b[ARC.worn().b]) || null; /* gewählter Avatar, siehe modelle.js */
  function bot(l) { if (MO) { var m = ACA_MODELS.bot(MO, l); return S(m.txt, { pal: m.pal }); } return S("\n....a....\n....s....\n.wwwwwww.\nwwsssssws\nwsyy7yy7s\nwsyyyyyys\nwwsssssss\n.99aaa99.\n.9w9aa9s.\n" + l, BP); }
  var B0 = bot(".999999..\n.qq..qq..\n.rr..rr..\n"), B1 = bot(".999999..\nqq....qq.\nr......rr\n"), B2 = bot(".999999..\n..qqqq...\n..rrr....\n"), BJ = bot(".999999..\nqqq..qqq.\n.........\n");
  var DOOR = S(`
.kkkkkkkkkk.
kqrrrrrrrrqk
kr66666666rk
kr6qqqqqq6rk
kr6qccccq6rk
kr6qcp7cq6rk
kr6qccccq6rk
kr6qqqqqq6rk
kr66655666rk
kr66655666rk
kr66655666rk
kr66b55b66rk
kr66b55b66rk
kr66655666rk
kr69955996rk
kr99a55a99rk
kr66655666rk
kqrrrrrrrrqk
`), DFAKE = S(`
.kkkkkkkkkk.
kqrrrrrrrrqk
kr66666666rk
kr6qqqqqq6rk
kr6q8cc8q6rk
kr6qcp7cq6rk
kr6qc88cq6rk
kr6qqqqqq6rk
kr66655666rk
kr66655666rk
kr66655666rk
kr66b55b66rk
kr66b55b66rk
kr66655666rk
kr69955996rk
kr99a55a99rk
kr66655666rk
kqrrrrrrrrqk
`), TUR = S(`
.....rrrr..
....r6666r.
qqqqr6886q.
66668a88q6.
qqqqr6886q.
....rqqqqr.
...kkrrrkk.
..kqqrrrqqk
..kqqqqqqqk
`), CRATE = S(`
4444444444
4ffffffff4
4f944449f4
4f49449454
4f44994454
4f44994454
4f49449454
4f94444954
4555555554
4444444444
`, { ol: null }), CORE = S(`
......kkkk
...kkkqqqq
..kqqrrrrr
.kqrr66666
.kqr66jjjj
kqrr6j8888
kqr6j88eee
kqr6j8e777
kqr6j8e700
kqr6j8e700
kqr6j8e777
kqr6j88eee
kqrr6j8888
.kqr66jjjj
.kqrr66666
..kqqrrrrr
...kkkqqqq
......kkkk
`, { mir: 1 }), ROLL = PX.planet(26, ["#1d2b53", "#0f6a8a", "#12a8b0", "#5fe0c8", "#d8fff0"], { seed: 3 });
  function M(r) { var o = []; for (var y = 0; y < 13; y++) o.push(r[y] || (y === 0 || y > 9 ? "########################" : "#......................#")); return o; }
  var FL = 100;
  var LV = [
    { say: "Willkommen! Die Tür ist rechts. Alles ist sicher.", map: M({ 9: "#.S..................D.#", 10: "##########aaaa##########", 11: "##########aaaa##########", 12: "##########aaaa##########" }), go: function (L) { once("a", P.x > 91, function () { mv("a", 0, 90, 240); talk("Hoppla. Der Boden war nur geliehen."); }); } },
    { say: "Bitte einfach geradeaus gehen.", map: M({ 9: "#.S....11....22....33D.#" }), go: function () { once("1", P.x > 48, function () { sp(1, 1); }); once("2", P.x > 107, function () { sp(2, 1); }); once("3", P.x > 163, function () { sp(3, 1); talk("Frisch geschliffen!"); }); } },
    { say: "Diese Tür mag dich nicht besonders.", map: M({ 9: "#...........S........D.#", 10: "########aaa#############", 11: "########aaa#############", 12: "########aaa#############" }), go: function (L) {
      once("1", P.x > 172, function () { door(20, 380); talk("Huch! Sie ist schüchtern."); }); once("2", L.f["1"] && P.x < 128, function () { mv("a", 0, 90, 260); }); once("3", L.f["1"] && P.x < 56, function () { door(210, 380); talk("Fast! Noch einmal quer durch den Raum."); }); } },
    { say: "Vorsicht, die Decke ist müde.", map: M({ 1: "#....aaa...bbb...ccc...#", 2: "#....aaa...bbb...ccc...#", 3: "#....aaa...bbb...ccc...#", 9: "#.S..................D.#" }), go: function () { crush("a", P.x > 34, 0); crush("b", P.x > 94, 0); crush("c", P.x > 150, .22); if (P.x > 60) talkOnce("Die war aber auch schwer."); } },
    { say: "Die Plattformen sind geprüft. Von mir.", map: M({ 7: "#..........bbb.........#", 9: "#S...aaa.......ccc...D.#", 10: "####................####", 11: "####................####", 12: "####................####" }), go: function (L) {
      stand("a", .3, function () { mv("a", 0, 80, 110); }); once("b", P.x > 78 && !P.gr, function () { mv("b", 12, 0, 60); }); stand("b", .5, function () { mv("b", 0, 90, 90); }); once("c", P.x > 128 && !P.gr, function () { mv("c", -6, 6, 60); }); stand("c", .28, function () { mv("c", 0, 80, 170); talk("Prüfung nicht bestanden."); }); } },
    { say: "Neu: dein Putz-Laser! Bitte nur für Schmutz.", map: M({ 6: "#.............C........#", 7: "#.............C........#", 8: "#........C....C........#", 9: "#.S......C....C....T.D.#", 1: "#.............#........#", 2: "#.............#........#", 3: "#.............#........#", 4: "#.............#........#", 5: "#.............#........#" }), go: function (L) { once("t", turrets.length === 1 && turrets[0].hp <= 0, function () { turrets.push({ x: 20, y: 20, ty: FL - 9, d: 1, hp: 3, cd: 1.1, vy: 0 }); talk("Überraschung! Hinter dir!"); }); } },
    { say: "Wartung: Links und rechts sind vertauscht.", inv: 1, map: M({ 9: "#.S................11D.#", 10: "########..####...#######", 11: "########..####...#######", 12: "########..####...#######" }), go: function () { once("1", P.x > 163, function () { sp(1, 1); }); } },
    { say: "Tür 1: Ausgang. Tür 2: Müllpresse. Oder umgekehrt?", map: M({ 9: "#.S.........F........D.#", 10: "################aaa#####", 11: "################aaa#####", 12: "################aaa#####" }), go: function () { once("f", P.x > 78 && P.x < 125, function () { fake.tx = fake.x - 22; }); once("a", P.x > 151, function () { mv("a", 0, 90, 240); talk("Der Weg gehört auch zur Müllpresse."); }); } },
    { say: "Die Schwerkraft macht gerade Pause.", map: M({ 1: "#............66........#", 9: "#.S.......11111111...D.#" }), vis: [1, 6], go: function (L) { once("g", P.x > 70, function () { flip(-1); PX.fx("power"); talk("Hui! Bitte nicht aus dem Fenster fallen."); }); once("h", P.x > 183, function () { flip(1); PX.fx("power"); }); } },
    { say: "Putzzeit! Die Walze kommt gleich.", roll: 1, map: M({ 8: "#...........C..........#", 9: "#..S........C...11...D.#", 10: "#######..###############", 11: "#######..###############", 12: "#######..###############" }), go: function (L) { once("1", P.x > 132, function () { sp(1, 1); }); if (L.t > .5 && roll) { roll.x += 80 * step1; roll.on = true; } } },
    { say: "Stromsparmodus. Nichts ist gefährlich. Ehrlich.", dark: 1, map: M({ 9: "#.S........11........D.#", 10: "######..#######..#######", 11: "######..#######..#######", 12: "######..#######..#######" }), vis: [1], go: function (L) { once("d", P.x > 188, function () { door(20, 900); L.lit = 1.4; talk("BUH! Die Tür war gar nicht da."); PX.fx("warn"); }); if (L.lit > 0) L.lit -= step1; } },
    { say: "GENUG! Jetzt räumt der Chef persönlich auf.", boss: 1, map: M({ 7: "#........aaa...........#", 9: "#.S..1111.....2222.....#" }), go: function (L) { if (!core || core.hp <= 0) { sp(1, 0); sp(2, 0); return; } var c = L.t % 4.4; sp(1, c > 1.4 && c < 2.5, c > .8 && c < 1.4); sp(2, c > 3.4, c > 2.8 && c < 3.4); } },
  ];
  var P, G, spk, crates, turrets, orbs, shots, dr, fake, core, roll, lv = 0, L, grav, lives, dead, won, cd, msg, msgT, bg, sky, stars = PX.stars(80), t, deaths, end, step1 = 1 / 120, finale;
  function talk(s) { if (s === msg) return; msg = s; msgT = 0; } function talkOnce(s) { once("say" + s, true, function () { talk(s); }); }
  function once(k, c, f) { if (c && !L.f[k]) { L.f[k] = 1; f(); } }
  function mv(k, x, y, v) { G[k].tx += x; G[k].ty += y; G[k].v = v; if (y > 50) PX.fx("hit"); } function sp(n, o, w) { var s = spk[n]; if (!s) return; if (o && !s.on) PX.fx("click"); s.on = !!o; s.warn = !!w; }
  function door(x, v) { dr.tx = x; dr.v = v; PX.fx("jump"); }
  function crush(k, c, wait) { var g = G[k]; once(k, c, function () { g.cr = wait + .001; }); if (g.cr == null) return; g.cr += step1; g.sh = g.cr < wait ? 1 : 0; if (g.cr > wait && g.st == null) { g.st = 1; g.ty = 60; g.v = 300; } if (g.st === 1 && g.y >= 60) { g.st = 2; g.w = .5; PX.shake(5); PX.fx("boom"); PX.spark(g.cx, FL, 14, ["#c2c3c7", "#5f574f"], 70, { a: -1.57, sp: 3, g: 150 }); } if (g.st === 2 && (g.w -= step1) < 0) { g.st = 3; g.ty = 0; g.v = 75; } }
  function stand(k, d, f) { var g = G[k]; if (P.on === g) g.sd = (g.sd || 0) + .0001; if (g.sd) { g.sd += step1; g.sh = 1; } if (g.sd > d) once("s" + k, true, function () { g.sh = 0; f(); }); }
  function load(i) { lv = i; L = { t: 0, f: {}, lit: 0 }; var D = LV[i]; G = {}; spk = {}; crates = []; turrets = []; orbs = []; shots = []; fake = null; core = null; roll = D.roll ? { x: -34, on: false } : null; grav = 1; dead = 0; won = 0; cd = 0; dr = null; t = 0; msg = ""; talk(D.say);
    D.map.forEach(function (r, y) { for (var x = 0; x < 24; x++) { var q = r[x], X = x * U, Y = y * U; if (/[a-m]/.test(q)) { var g = G[q] = G[q] || { c: [], x: 0, y: 0, tx: 0, ty: 0, v: 100, cx: 0 }; g.c.push([X, Y]); g.cx = g.c.reduce(function (a, b) { return a + b[0] + 5; }, 0) / g.c.length; } else if (/[1-9]/.test(q)) { var s = spk[q] = spk[q] || { c: [], h: 0, on: (D.vis || []).indexOf(+q) >= 0, up: q < 6 }; s.c.push([X, Y]); if (s.on) s.h = 1; } else if (q === "S") P = { x: X + 5, y: Y + U, vx: 0, vy: 0, d: 1, gr: false, co: 0, jb: 0, on: null, a: 0 }; else if (q === "D") dr = { x: X, y: Y + U, tx: X, v: 100 }; else if (q === "F") fake = { x: X, y: Y + U, tx: X }; else if (q === "C") crates.push({ x: X, y: Y, hp: 2 }); else if (q === "T") turrets.push({ x: X, y: Y + 1, ty: Y + 1, d: -1, hp: 4, cd: 1.2 }); } });
    if (D.boss) core = { x: 192, y: 60, hp: 14, cd: 1.6, fl: 0 }; bg = BG[i] || (BG[i] = room(D.map)); }
  var BG;
  function reset() { lives = 10; deaths = 0; end = ""; finale = false; load(0); }
  function solid(x0, y0, x1, y1, no) { var m = LV[lv].map; for (var y = Math.max(0, Math.floor(y0 / U)); y <= Math.min(12, Math.floor((y1 - .01) / U)); y++) for (var x = Math.max(0, Math.floor(x0 / U)); x <= Math.min(23, Math.floor((x1 - .01) / U)); x++) if (m[y][x] === "#") return { x: x * U, y: y * U, w: U, h: U };
    for (var k in G) { var g = G[k]; for (var i = 0; i < g.c.length; i++) { var a = g.c[i][0] + g.x, b = g.c[i][1] + g.y; if (x1 > a && x0 < a + U && y1 > b && y0 < b + U) return { x: a, y: b, w: U, h: U, g: g }; } }
    for (i = 0; i < crates.length; i++) { var c = crates[i]; if (x1 > c.x && x0 < c.x + U && y1 > c.y && y0 < c.y + U) return { x: c.x, y: c.y, w: U, h: U, c: c }; } return null; }
  var HW = 3.5, HH = 12;
  function box() { return grav > 0 ? [P.x - HW, P.y - HH, P.x + HW, P.y] : [P.x - HW, P.y, P.x + HW, P.y + HH]; }
  function die(m) { if (dead || won) return; dead = .85; lives--; deaths++; PX.boom(P.x, P.y - 6 * grav, 14, { col: ["#ffa300", "#fff1e8", "#8a90ab", "#29adff"], g: 220 }); PX.fx("hurt"); if (m) talk(m); else if (Math.random() < .5) talk(PX.pick(["Das kommt ins Protokoll.", "Ich habe nichts gemacht. Fast nichts.", "Und ich hatte gerade gewischt.", "Interessanter Versuch!", "Ersatzroboter kommt sofort.", "Tipp: Nicht explodieren."])); if (lives <= 0) { end = "Keine Roboter mehr!"; PX.over(); } }
  function step(dt) { step1 = dt; L.t += dt; msgT += dt; t += dt; cd -= dt; var D = LV[lv], k, i;
    if (dead) { dead -= dt; if (dead <= 0 && lives > 0) { var tm = L.t, n = (L.n || 0) + 1; load(lv); L.n = n; L.old = tm; } return; }
    if (won) { won += dt; if (won > .8) { if (lv === LV.length - 1) { end = "Station geknackt!"; PX.add(lives * 50); PX.over(); won = .8; } else { var plus = lv % 3 === 2; if (plus) lives += 2; load(lv + 1); if (plus) PX.pop("+2 ROBOTER", P.x + 30, P.y - 24, "#7dffb0"); } } return; }
    D.go(L);
    for (k in G) { var g = G[k], ox = g.x, oy = g.y; g.x += PX.clamp(g.tx - g.x, -g.v * dt, g.v * dt); g.y += PX.clamp(g.ty - g.y, -g.v * dt, g.v * dt); if (P.on === g) { P.x += g.x - ox; P.y += g.y - oy; } else if (g.x !== ox || g.y !== oy) { var b = box(), h = solid(b[0] + 1, b[1] + 2, b[2] - 1, b[3] - 2); if (h && h.g === g) return die("Platt wie ein Putzlappen."); } }
    for (k in spk) { var s = spk[k]; s.h += PX.clamp((s.on ? 1 : s.warn ? .25 : 0) - s.h, -8 * dt, 9 * dt); }
    var mx = ((on.right ? 1 : 0) - (on.left ? 1 : 0)) * (D.inv ? -1 : 1); if (mx) P.d = mx; P.vx += PX.clamp(mx * 80 - P.vx, -900 * dt, 900 * dt); P.vy += 540 * grav * dt; P.vy = PX.clamp(P.vy, -330, 330); P.jb -= dt; P.co -= dt;
    if (P.jb > 0 && P.co > 0) { P.vy = -181 * grav; P.jb = P.co = 0; P.on = null; PX.fx("jump"); P.jh = true; } if (P.jh && !on.up && P.vy * grav < -70) { P.vy = -70 * grav; P.jh = false; } if (P.vy * grav > 0) P.jh = false;
    P.x += P.vx * dt; var q = box(), hit = solid(q[0], q[1], q[2], q[3] - (grav > 0 ? .2 : 0)); if (grav < 0) hit = solid(q[0], q[1] + .2, q[2], q[3]); if (hit) { P.x = P.vx > 0 ? hit.x - HW : P.vx < 0 ? hit.x + hit.w + HW : P.x; P.vx = 0; }
    P.y += P.vy * dt; q = box(); hit = solid(q[0], q[1], q[2], q[3]); P.gr = false; P.on = null; if (hit) { if (P.vy * grav >= 0) { P.y = grav > 0 ? hit.y : hit.y + hit.h; P.gr = true; P.on = hit.g || null; P.co = .09; } else P.y = grav > 0 ? hit.y + hit.h + HH : hit.y - HH; P.vy = 0; }
    P.a += Math.abs(P.vx) * dt; q = box(); if (P.y > RH + 14 || P.y < -14) return die("Tschüss! Grüß den Keller.");
    for (k in spk) if (spk[k].h > .6) for (i = 0; i < spk[k].c.length; i++) { var c = spk[k].c[i], y0 = spk[k].up ? c[1] + 3 : c[1], y1 = spk[k].up ? c[1] + 10 : c[1] + 7; if (q[2] > c[0] + 1.5 && q[0] < c[0] + 8.5 && q[3] > y0 && q[1] < y1) return die(); }
    if (on.fire && cd <= 0 && lv >= 5) { cd = .2; shots.push({ x: P.x + P.d * 7, y: P.y - 6 * grav, v: P.d * 230 }); PX.fx("shoot"); PX.spark(P.x + P.d * 8, P.y - 6 * grav, 3, ["#fff", "#7dffb0"], 40, { a: P.d > 0 ? 0 : 3.14, t: .15 }); }
    shots = shots.filter(function (s) { s.x += s.v * dt; var h = solid(s.x - 2, s.y - 1, s.x + 2, s.y + 1); if (h) { PX.spark(s.x, s.y, 5, ["#fff", "#7dffb0", "#12c2b0"], 60); if (h.c && --h.c.hp <= 0) { crates.splice(crates.indexOf(h.c), 1); PX.add(5); PX.boom(h.x + 5, h.y + 5, 8, { col: ["#ab5236", "#ffccaa"] }); } else PX.fx("hit"); return false; }
      for (var i = 0; i < turrets.length; i++) { var u = turrets[i]; if (u.hp > 0 && Math.abs(s.x - u.x - 5) < 8 && Math.abs(s.y - u.y - 4) < 7) { u.hp--; u.fl = .07; PX.fx("hit"); if (u.hp <= 0) { PX.boom(u.x + 5, u.y + 4, 15, { col: ["#8a90ab", "#ff004d"] }); PX.add(30); PX.pop("+30", u.x + 5, u.y - 8); } return false; } }
      if (core && core.hp > 0 && Math.hypot(s.x - core.x, s.y - core.y) < 13) { core.hp--; core.fl = .06; PX.fx("hit"); PX.spark(s.x, s.y, 5, ["#fff", "#ff77a8"], 70); if (core.hp <= 0) { for (i = 0; i < 9; i++) PX.boom(core.x + rnd(-16, 16), core.y + rnd(-16, 16), rnd(8, 24), { col: ["#8a90ab", "#ff004d", "#454b63"] }); PX.add(300); PX.pop("+300", core.x, core.y - 18, "#7dffb0", 16); PX.fx("win"); orbs = []; dr = { x: 210, y: FL, tx: 210, v: 0 }; talk("Na gut ... geh doch ... bzzzt ..."); } return false; } return s.x > 0 && s.x < RW; });
    turrets.forEach(function (u) { u.fl = Math.max(0, (u.fl || 0) - dt); if (u.y < u.ty) { u.y = Math.min(u.ty, u.y + 170 * dt); if (u.y === u.ty) { PX.shake(3); PX.fx("boom"); } return; } if (u.hp <= 0) return; u.cd -= dt; if (u.cd < 0) { u.cd = 1.35; orbs.push({ x: u.x + (u.d > 0 ? 12 : -2), y: u.y + 4, vx: u.d * 98, vy: 0 }); PX.fx("laser"); } if (q[2] > u.x && q[0] < u.x + 10 && q[3] > u.y + 1) die(); }); if (dead) return;
    if (core && core.hp > 0) { core.fl -= dt; core.y = 58 + Math.sin(L.t * 1.25) * 30; core.cd -= dt; if (core.cd < 0) { core.cd = core.hp < 7 ? .95 : 1.4; var a = Math.atan2(P.y - 6 - core.y, P.x - core.x); orbs.push({ x: core.x - 12, y: core.y, vx: Math.cos(a) * 88, vy: Math.sin(a) * 88 }); PX.fx("laser"); } if (Math.hypot(P.x - core.x, P.y - 6 - core.y) < 17) return die(); }
    orbs = orbs.filter(function (o) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x > q[0] - 2 && o.x < q[2] + 2 && o.y > q[1] - 1 && o.y < q[3] + 1) { die(); return false; } if (solid(o.x - 1, o.y - 1, o.x + 1, o.y + 1)) { PX.spark(o.x, o.y, 6, ["#ff77a8", "#ff004d"], 50); return false; } return o.x > -5 && o.x < RW + 5; }); if (dead) return;
    if (roll && roll.on && P.x < roll.x + 24) return die("Jetzt glänzt du richtig!");
    if (fake) { fake.x += PX.clamp(fake.tx - fake.x, -190 * dt, 190 * dt); if (q[2] > fake.x + 1 && q[0] < fake.x + 9 && q[3] > fake.y - 16) return die("Falsche Tür! Das war die Müllpresse."); }
    if (dr) { dr.x += PX.clamp(dr.tx - dr.x, -dr.v * dt, dr.v * dt); if (Math.abs(dr.x - dr.tx) < 1 && q[2] > dr.x + 2 && q[0] < dr.x + 8 && q[3] > dr.y - 15 && q[1] < dr.y) { won = .001; var bonus = Math.max(0, Math.round(50 - (L.t + (L.old || 0)) * 3)) + (L.n ? 0 : 50); PX.add(100 + bonus); PX.pop("+" + (100 + bonus), P.x, P.y - 22, "#7dffb0"); PX.fx("win"); PX.spark(P.x, P.y - 6, 24, ["#fff", "#7dffb0", "#ffec27", "#29adff"], 90); } } }
  function flip(g) { grav = g; P.y += g * HH; P.vy = 0; P.co = 0; P.gr = false; }
  function key(n) { if (n === "up") P.jb = .12; }

  function room(m) { var c = PX.mk(RW, RH), x = c.getContext("2d"), h = function (a, b) { var n = Math.sin(a * 91.3 + b * 47.7 + lv * 13) * 999; return n - Math.floor(n); }, hue = [["#141a3c", "#1b2350", "#242e66"], ["#1c1638", "#271e50", "#352a6a"], ["#0f2434", "#163348", "#1f4560"]][lv % 3], i, j;
    x.fillStyle = hue[1]; x.fillRect(0, 0, RW, RH); for (j = 0; j < 5; j++) for (i = 0; i < 9; i++) { x.fillStyle = h(i, j) < .5 ? hue[1] : hue[0]; x.fillRect(i * 30, j * 28, 29, 27); x.fillStyle = hue[2]; x.fillRect(i * 30, j * 28, 29, 1); x.fillRect(i * 30, j * 28, 1, 27); x.fillStyle = "#0b0b1e55"; x.fillRect(i * 30 + 28, j * 28, 1, 27); [[3, 3], [25, 3], [3, 23], [25, 23]].forEach(function (q) { x.fillStyle = hue[2]; x.fillRect(i * 30 + q[0], j * 28 + q[1], 1, 1); }); }
    for (i = 0; i < 3; i++) { var wx = 28 + i * 74 + Math.floor(h(i, 9) * 14), wy = 28; x.fillStyle = "#0b0b1e"; x.fillRect(wx - 2, wy - 2, 38, 28); x.fillStyle = "#8a90ab"; x.fillRect(wx - 1, wy - 1, 36, 26); x.fillStyle = "#454b63"; x.fillRect(wx, wy, 35, 25); x.drawImage(WIN[(lv + i) % 3], wx + 1, wy + 1); x.fillStyle = "#ffffff18"; for (j = 0; j < 22; j++) x.fillRect(wx + 8 + 12 - Math.floor(j / 2), wy + 1 + j, 6, 1); }
    x.fillStyle = "#0b0b1e"; x.fillRect(10, 17, 220, 5); x.fillStyle = "#454b63"; x.fillRect(10, 18, 220, 3); x.fillStyle = "#8a90ab"; x.fillRect(10, 18, 220, 1); for (i = 0; i < 6; i++) { x.fillStyle = "#c96a2a"; x.fillRect(26 + i * 38, 16, 4, 7); x.fillStyle = "#ffa04a"; x.fillRect(26 + i * 38, 16, 1, 7); }
    for (j = 0; j < 13; j++) for (i = 0; i < 24; i++) if (m[j][i] === "#") tile(x, i * U, j * U, h(i, j), !(m[j - 1] && /[#]/.test(m[j - 1][i])), !(m[j + 1] && m[j + 1][i] === "#") && j < 12); return c; }
  function tile(x, X, Y, r, top, bot) { x.fillStyle = "#3d4468"; x.fillRect(X, Y, U, U); x.fillStyle = "#565f8c"; x.fillRect(X, Y, U, 1); x.fillRect(X, Y, 1, U); x.fillStyle = "#262b48"; x.fillRect(X, Y + 9, U, 1); x.fillRect(X + 9, Y, 1, U); if (r < .2) { x.fillStyle = "#2e3454"; x.fillRect(X + 2, Y + 3, 6, 1); x.fillRect(X + 2, Y + 5, 6, 1); x.fillRect(X + 2, Y + 7, 6, 1); } else if (r < .3) { x.fillStyle = "#262b48"; x.fillRect(X + 2, Y + 2, 1, 1); x.fillRect(X + 7, Y + 2, 1, 1); x.fillRect(X + 2, Y + 7, 1, 1); x.fillRect(X + 7, Y + 7, 1, 1); }
    if (top) { x.fillStyle = "#c2cbe8"; x.fillRect(X, Y, U, 1); x.fillStyle = "#8a90ab"; x.fillRect(X, Y + 1, U, 2); x.fillStyle = "#262b48"; x.fillRect(X, Y + 3, U, 1); } if (bot) { for (var i = 0; i < U; i++) { x.fillStyle = (X + i) % 8 < 4 ? "#ffa300" : "#1d1d2e"; x.fillRect(X + i, Y + 8, 1, 2); } } }
  var WIN = [0, 1, 2].map(function (n) { var w = PX.sky(33, 23, ["#050518", "#10124a", "#2a1a6e"], ["#46238a", "#c2307a"]), x = w.getContext("2d"); for (var i = 0; i < 12; i++) { x.fillStyle = "#fff"; x.fillRect(Math.random() * 33 | 0, Math.random() * 23 | 0, 1, 1); } x.drawImage(PX.planet(5 + n * 2, [["#3a1240", "#c2416a", "#ffb87a"], ["#0b2540", "#148a86", "#b8ffd0"], ["#1d2b53", "#7aa8d8", "#fff"]][n], { seed: n + 1 }), 6 + n * 4, 7 - n * 2); return w; });
  var TC = (function () { var c = PX.mk(U, U); tile(c.getContext("2d"), 0, 0, .5, true, false); return c; })(), T2 = (function () { var c = PX.mk(U, U); tile(c.getContext("2d"), 0, 0, .25, false, false); return c; })(), hull;
  function size(w, h) { sky = PX.sky(w, h, ["#050518", "#0c0e34", "#1a1450", "#331c66"], ["#2b1a6e", "#6a2f8f", "#c2307a"]); hull = PX.planet(Math.round(Math.min(70, h * .3)), ["#2a0f3a", "#5a1f5a", "#a03a74", "#e8705f", "#ffb36b", "#ffe8b0"], { band: 1, seed: 9 }); }
  function spike(c, x, y, h, up) { var n = Math.round(h * 9); if (n < 1) return; for (var k = 0; k < 2; k++) for (var i = 0; i < n; i++) { var w = Math.ceil(i * 5 / 9), X = x + k * 5 + 2, Y = up ? y + 10 - n + i : y + n - 1 - i; c.fillStyle = "#6a7199"; c.fillRect(X - (w >> 1), Y, w || 1, 1); c.fillStyle = i < 2 ? "#ff77a8" : "#fff1e8"; c.fillRect(X - (w >> 1), Y, 1, 1); } }
  function draw(c, w, h, mode) { if (!sky) size(w, h); var T = PX.time(), i, k; c.drawImage(sky, 0, 0); PX.drawStars(c, stars, T * 8, h, T); c.drawImage(hull, Math.round(w - hull.width * .7), Math.round(h - hull.height * .75));
    var port = h > w * 1.1, ox = Math.floor((w - RW) / 2), oy = port ? Math.floor(h * .3) : Math.max(V.top + 25, Math.floor((h - RH) / 2) + 4); if (!port) oy = Math.min(oy, Math.max(V.top + 25, h - RH - 2));
    [[-6, 12], [RW - 4, 12]].forEach(function (q) { c.fillStyle = "#262b48"; c.fillRect(ox + q[0], oy + 16, 10, RH - 32); }); c.fillStyle = "#0b0b1e"; c.fillRect(ox - 3, oy - 3, RW + 6, RH + 6); c.fillStyle = "#8a90ab"; c.fillRect(ox - 2, oy - 2, RW + 4, RH + 4); c.fillStyle = "#454b63"; c.fillRect(ox - 1, oy - 1, RW + 2, RH + 2);
    if (!port) { for (i = 0; i < 3; i++) { [-1, 1].forEach(function (s) { var x = s < 0 ? ox - 14 - i * 26 - 24 : ox + RW + 14 + i * 26; c.fillStyle = "#0b0b1e"; c.fillRect(x - 1, oy + 29, 26, 52); c.fillStyle = "#065ab5"; c.fillRect(x, oy + 30, 24, 50); c.fillStyle = "#29adff"; for (var z = 0; z < 5; z++) c.fillRect(x, oy + 30 + z * 10, 24, 1); c.fillRect(x + 11, oy + 30, 1, 50); c.fillStyle = "#8fd4ff"; c.fillRect(x + 2, oy + 32, 6, 1); c.fillStyle = "#8a90ab"; c.fillRect(s < 0 ? x + 24 : x - 3, oy + 53, 3, 4); }); } }
    c.save(); c.beginPath(); c.rect(ox, oy, RW, RH); c.clip(); c.translate(ox, oy); c.drawImage(bg, 0, 0);
    for (i = 0; i < 8; i++) { c.fillStyle = Math.sin(T * 3 + i * 2.1) > 0 ? ["#ff004d", "#00e436", "#ffec27"][i % 3] : "#1d2b53"; c.fillRect(20 + i * 28, 60, 2, 2); }
    if (LV[lv].map[12].indexOf("..") > 0) for (i = 0; i < 24; i++) if (LV[lv].map[12][i] === "." || G[LV[lv].map[12][i]]) { c.fillStyle = "#3a0a2a"; c.fillRect(i * U, 118, U, 12); for (k = 0; k < U; k++) { c.fillStyle = "#ff004d"; c.fillRect(i * U + k, 122 + Math.round(Math.sin((i * U + k) / 5 + T * 4) * 1.6), 1, 9); c.fillStyle = "#ffa300"; c.fillRect(i * U + k, 122 + Math.round(Math.sin((i * U + k) / 5 + T * 4) * 1.6), 1, 1); } }
    if (dr) { PX.put(c, DOOR, dr.x + 5 + (won ? 0 : 0), dr.y - 9); if (Math.floor(T * 3) % 2) { c.fillStyle = "#00e436"; c.fillRect(Math.round(dr.x) + 3, dr.y - 22, 4, 2); } } if (fake) { PX.put(c, dead && Math.abs(fake.x + 5 - P.x) < 14 ? DFAKE : Math.sin(T * 1.7) > .97 ? DFAKE : DOOR, fake.x + 5, fake.y - 9); PX.text(c, "1", fake.x + 6, fake.y - 29, { c: "#7dffb0" }); PX.text(c, "2", dr.x + 6, dr.y - 29, { c: "#ff77a8" }); }
    for (k in spk) spk[k].c.forEach(function (q) { spike(c, q[0], q[1], spk[k].h, spk[k].up); });
    crates.forEach(function (q) { c.drawImage(CRATE, q.x - 1, q.y - 1); }); for (k in G) { var g = G[k], sx = g.sh ? Math.round(rnd(-1, 1)) : 0, tops = {}; g.c.forEach(function (q) { tops[q[0]] = Math.min(tops[q[0]] == null ? 999 : tops[q[0]], q[1]); }); g.c.forEach(function (q) { c.drawImage(q[1] === tops[q[0]] && q[1] > 40 ? TC : T2, Math.round(q[0] + g.x) + sx, Math.round(q[1] + g.y)); if (q[1] === 30 && g.c.length === 9) { for (var z = 0; z < U; z++) { c.fillStyle = (q[0] + z) % 6 < 3 ? "#ffec27" : "#0b0b1e"; c.fillRect(Math.round(q[0] + g.x) + sx + z, Math.round(q[1] + g.y) + 8, 1, 2); } } }); }
    turrets.forEach(function (u) { if (u.hp > 0) PX.put(c, TUR, u.x + 5, u.y + 4, { fx: u.d > 0, flash: u.fl > 0 }); });
    if (core && core.hp > 0) { PX.put(c, CORE, core.x, core.y, { flash: core.fl > 0 }); var ea = Math.atan2(P.y - core.y, P.x - core.x); PX.disc(c, core.x + Math.cos(ea) * 3, core.y + Math.sin(ea) * 3, 2, "#0b0b1e"); PX.line(c, core.x, core.y - 11, core.x, 10, "#454b63", 2); PX.bar(c, 70, 13, 100, core.hp / 14, "#ff004d"); }
    orbs.forEach(function (o) { PX.disc(c, o.x, o.y, 3, "#ff004d"); PX.disc(c, o.x, o.y, 1.5, "#ffec27"); }); shots.forEach(function (s) { c.fillStyle = "#12c2b0"; c.fillRect(Math.round(s.x) - 4, Math.round(s.y) - 1, 8, 3); c.fillStyle = "#fff"; c.fillRect(Math.round(s.x) - 3, Math.round(s.y), 6, 1); });
    if (!dead && lives > 0 && won < .25) { var f = !P.gr ? BJ : Math.abs(P.vx) < 8 ? B0 : [B1, B0, B2, B0][Math.floor(P.a / 6) % 4]; c.save(); c.translate(Math.round(P.x), Math.round(P.y - 6 * grav)); c.scale(P.d, grav); c.drawImage(f, -5, -8); c.restore(); }
    if (roll) { c.save(); c.translate(Math.round(roll.x), 74); c.rotate(roll.x / 26); c.drawImage(ROLL, -27, -27); c.restore(); for (i = 0; i < 12; i++) { var e = roll.x / 26 + i * .524; PX.line(c, roll.x + Math.cos(e) * 25, 74 + Math.sin(e) * 25, roll.x + Math.cos(e) * 29, 74 + Math.sin(e) * 29, "#d8fff0", 1); } if (roll.on && Math.random() < .7) PX.spark(roll.x + 18, 98, 1, ["#fff", "#8fd4ff"], 40, { a: -1.2, t: .6, z: 2 }); }
    PX.parts(c, 0, 0);
    if (LV[lv].dark && !(L.lit > 0) && !won) { for (var y = 0; y < RH; y += 2) for (var x = 0; x < RW; x += 2) { var d = Math.hypot(x - P.x - P.d * 6, y - P.y + 6), b = ((x >> 1) + (y >> 1)) % 2; if (d > 30 || d > 23 && b) { c.fillStyle = "#050510"; c.fillRect(x, y, 2, 2); } } if (dr && Math.floor(T * 3) % 2) { c.fillStyle = "#00e436"; c.fillRect(Math.round(dr.x) + 3, dr.y - 22, 4, 2); } }
    if (won > .25 || L.t < .3 && !dead) { var R = won ? Math.max(0, 1 - (won - .25) * 2.2) : Math.min(1, L.t / .3); c.fillStyle = "#050510"; for (y = 0; y < RH; y += 2) { var dy = y - P.y + 6, rr = R * 240, hw = rr * rr > dy * dy ? Math.sqrt(rr * rr - dy * dy) : -1; if (hw < 0) c.fillRect(0, y, RW, 2); else { c.fillRect(0, y, Math.max(0, P.x - hw), 2); c.fillRect(P.x + hw, y, RW, 2); } } }
    c.restore();
    if (mode === "menu") return; var ty = V.top, s = msg.slice(0, Math.floor(msgT * 34)), max = Math.floor((RW - 4) / 8), ln = [], cur = ""; msg.split(" ").forEach(function (q) { if ((cur + " " + q).trim().length > max) { ln.push(cur); cur = q; } else cur = (cur + " " + q).trim(); }); ln.push(cur); var left = s.length;
    ln.forEach(function (q, i) { if (left > 0) PX.text(c, q.slice(0, left), w / 2 - q.length * 4, oy - 8 - ln.length * 10 + i * 10 + 3, { al: "l", c: "#7dffb0" }); left -= q.length + 1; });
    var iy = port ? oy + RH + 8 : ty - 12, ix = port ? ox : null; if (port) { c.drawImage(B0, ox, iy - 3); PX.text(c, "x" + lives, ox + 14, iy, { al: "l" }); PX.text(c, "RAUM " + (lv + 1) + "/12", ox + RW, iy, { al: "r", c: "#ffec27" }); } else { iy = oy + 5; c.fillStyle = "#0b0b1ecc"; c.fillRect(ox + 12, oy + RH - 14, 44, 11); c.fillRect(ox + RW - 100, oy + RH - 14, 88, 11); c.drawImage(B0, 0, 0, 11, 11, ox + 14, oy + RH - 15, 11, 11); PX.text(c, "x" + lives, ox + 27, oy + RH - 12, { al: "l", ol: null }); PX.text(c, "RAUM " + (lv + 1) + "/12", ox + RW - 14, oy + RH - 12, { al: "r", c: "#ffec27", ol: null }); } }
  BG = []; load(0);
  PX.game({ id: "station-schabernack", title: "Station Schabernack", how: "Bring den Putzroboter zur Tür. Klingt einfach, aber der Bordcomputer spielt dir in jedem Raum einen Streich. Du startest mit 10 Ersatzrobotern, 12 Räume warten, ab Raum 6 auch einen Laser. <b>Tastatur:</b> Pfeiltasten und Leertaste.", chips: 190, tempo: 144, size: size, min: [244, 160], endTitle: function () { return end; },
    buttons: [{ n: "left", side: "l", c: "#29adff" }, { n: "right", side: "l", c: "#29adff" }, { n: "up", side: "r", c: "#00e436" }, { n: "fire", side: "r", c: "#ffa300" }], key: key,
    tune: { lead: [60, 0, 63, 0, 66, 0, 65, 0, 63, 0, 60, 0, 58, 0, 60, 0, 0, 67, 0, 66, 0, 65, 0, 63, 65, 0, 63, 0, 60, 0, 0, 0, 60, 0, 63, 0, 66, 0, 65, 0, 68, 0, 67, 0, 63, 0, 60, 0, 58, 0, 59, 0, 60, 0, 63, 0, 60, 0, 0, 0, 72, 0, 0, 0], bass: [36, 0, 48, 0, 39, 0, 51, 0, 41, 0, 53, 0, 42, 0, 43, 0], arp: [[48, 51, 55], [53, 56, 60]], dr: "k.hhs.h.k.hhs.sh" },
    reset: reset, step: step, draw: draw });
  window.__game = { load: load, step: step, set lives(n) { lives = n; }, get s() { return { lv: lv, x: P.x | 0, y: P.y | 0, lives: lives, won: won, dead: dead, core: core && core.hp, dr: dr && dr.x, score: PX.inst.score | 0, mode: PX.inst.mode, tur: turrets.filter(function (u) { return u.hp > 0; }).length, crates: crates.length, f: Object.keys(L.f).length }; } };
})();
