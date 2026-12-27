/* Imbiss am Ende der Milchstraße – unten kochen, oben schießen. Zutaten antippen, dann den Gast; Asteroiden und Reklame-Drohnen am Himmel antippen.
   Nach jeder Schicht wird von den Münzen ausgebaut. Punkte = alles, was je verdient wurde. 5 Herzen: kosten wütende Gäste und Treffer aufs Dach. */
(function () {
  "use strict";
  /* Farben der Bude: gewähltes Modell aus modelle.js oder das Original */
  var LOOK = (window.ACA_MODELS && window.ARC && ACA_MODELS.i[ARC.worn().i]) || { m: [["#ff004d", "#99003a"], ["#fff1e8", "#c2c3c7"]], t: ["#12708a", "#0f4a5e"], k: "#ffa300" };
  var V = PX.V, rnd = PX.rnd, S = PX.spr;
  var A = [
    ["\n...b......\n...a......\n..bbb.....\n.bbbbbb...\nbbbbbbbbbb\nbbb7777bbb\nbbb7007bbb\nbb37007bbb\nbbb7777bbb\nbbbbbbbbbb\nb3bb00000b\n.bbbb888b.\n..bbbbbbb.\n.333333333\n3bbbbbbbbb\n3bbbbbbbbb\n", 2], // Zyklop
    ["\nn.........\nnn....nnnn\n.nnnnnnnnn\n.nnnnnnnnn\nnnnnnnnnnn\nnn777nnnnn\nnn707nnnnn\nnn777nnnnn\nnnnnnnnnnn\nno.nnnn000\nnnnnnnn777\n.nnnnnnnnn\n..oooooooo\n.ooooooooo\nonnnnnnnnn\nonnnnnnnnn\n", 1],
    ["\n....999999\n..99999999\n.999999999\n.99f999999\n9999999999\n99aaa99999\n99a0a99999\n99aaa99999\n9999999999\n99999.0000\n9999990888\n.999999999\n99.99.99.9\n99.99.99.9\n9.99.99.99\n9.9..9..99\n", 1],
    ["\n.c........\n.7c.......\n..c..ccccc\n...ccccccc\n..cccccccc\n.ccc77cccc\n.cc7007ccc\n.cc7007ccc\n.ccc77cccc\n.ccccccccc\n.ciccccc00\n..cccccccc\n...iiiiiii\n..iccccccc\n.icccccccc\n.icccccccc\n", 1],
    ["\n......rrrr\n....rr6666\n...r666666\n..r6666666\n..r6000000\n..r60ll000\n..r60ll000\n..r6000000\n..r6666666\n..r66q6q6q\n...r666666\n....rrrrrr\n...8888888\n..88888888\n.888a88888\n.888888888\n", 1]];
  A = A.map(function (a) { return S(a[0], { mir: a[1] }); });
  var B2 = [["b", "#ff77a8", "3", "#c2307a"], ["n", "#ffec27", "o", "#c98a00"], ["9", "#12c2b0", "f", "#7dffb0"], ["c", "#ff6a5a", "i", "#99003a"]], SRC = null;
  var ING = [["Nudeln", `
..........
..ff..ff..
.fafafafa.
.afafafaf.
ffafafafff
9faafaafa9
.9afaafa9.
.99999999.
..999999..
..........
`, "#ffa300"], ["Alge", `
....bb....
..b.bb.b..
..bb.b.bb.
.b.b.bb.b.
.bb.bb.bb.
..bbbb3b..
...3bb3...
...3bb3...
....33....
....33....
`, "#00a040"], ["Käse", `
..........
.......aa.
.....aaaa.
...aaaaaa.
.aaaa9aaa.
aaaaaaaaaa
a9aaaa9aaa
aaaa9aaaaa
aaaaaaaaa9
9999999999
`, "#e0b800"], ["Chili", `
......bb..
.....bb...
....8e8...
...88e88..
...8888...
..8888....
..888.....
.888......
.88.......
.8........
`, "#ff004d"], ["Tentakel", `
...nnnn...
..nnnnnn..
..n7nn7n..
..n0nn0n..
..nnnnnn..
.nnnnnnnn.
.n.nnnn.n.
.n.n..n.n.
nn.n..n.nn
o..oo.oo.o
`, "#8a3fd0"], ["Mondei", `
...7777...
..777777..
.77777777.
.777aa777.
.77aaaa77.
.77aa9a77.
.777997776
.777777776
..7777766.
...6666...
`, "#7aa8d8"]].map(function (i) { return { n: i[0], s: S(i[1]), c: i[2] }; });
  var BOWL = S(`
7777777777777
c77c77c77c77c
c88c88c88c88c
.c7c77c77c7c.
.iccccccccci.
..iccccccci..
...iiiiiii...
`), TRASH = S(`
...rrrr...
.rrrrrrrr.
rr666666rr
.qqqqqqqq.
.r6q6q6qr.
.r6q6q6qr.
.r6q6q6qr.
.r6q6q6qr.
.r6q6q6qr.
.qqqqqqqq.
`), DR = S(`
rr....
.r.rrr
..r666
.88888
8e8a8a
888888
.jjjjj
...qqq
`, { mir: 1 }), SHIPB = S(`
................nnn
.............nnn777
...........nn77cccc
..........n7ccccccc
.....kkkkkkkkkkkkkk
...kkqqqqqqqqqqqqqq
.kkqqrrrrrrrrrrrrrr
kqrrrrrrrrrrrrrrrrr
kqaqrkqaqrkqaqrkqaq
kkqqqqqqqqqqqqqqqqq
..kkkkkkkkkkkkkkkkk
......88888k8888888
........jjj...jjjjj
`, { mir: 1 }), COIN = S(`
..aaa..
.a779a.
a7aa99a
a7a99ma
a9a99ma
.a999a.
..mmm..
`), BOMB = S(`
...a.
..9..
.qqq.
q6qqq
qqqqq
qqqqq
.qqq.
`), GUNB = S(`
...kkkkkk...
..kqqqqqqk..
.kqrrrrrrqk.
kqrr8888rrqk
kqqqqqqqqqqk
`);
  var UP = [
    { id: "sign", n: "Leuchtreklame", d: "Gäste zahlen 25 % mehr", p: 70, max: 4 }, { id: "music", n: "Kuschelmusik", d: "Gäste warten länger", p: 60, max: 4 }, { id: "laser", n: "Doppellaser", d: "Schüsse treffen doppelt", p: 80, max: 2 },
    { id: "blast", n: "Streuschuss", d: "Größere Explosionen", p: 70, max: 3 }, { id: "auto", n: "Dachkanone", d: "Schießt von allein mit", p: 120, max: 3 }, { id: "shield", n: "Dachschild", d: "2 Treffer pro Schicht frei", p: 90, max: 3 }, { id: "heart", n: "Reparatur", d: "Ein Herz zurück", p: 50, max: 99 }];
  var sky, city, stars = PX.stars(120), planet = PX.planet(30, ["#2a0f3a", "#5a1f5a", "#a03a74", "#e8705f", "#ffb36b", "#ffe8b0"], { band: 1, seed: 5 }), moon = PX.planet(9, ["#1d2b53", "#3d5a9a", "#7aa8d8", "#d8f0ff"], { seed: 2 }), gal, ROCK = [];
  for (var i = 0; i < 6; i++) ROCK.push(PX.rock(6 + (i % 3) * 2.6, i % 2 ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 6 + 3));
  var Y = {}, seats, foes, bowl, hearts, money, day, time, dayLen, phase, cards, up, spawnC, spawnA, combo, t, shots, beam, gone, shield, autoT, fly, nIng, boss, say, sayT, served, earned, shootCd, hov = [-99, -99], tut;
  function size(w, h) { sky = PX.sky(w, h, ["#050518", "#0b0d34", "#161650", "#2b1c66", "#4d2478", "#7e2f80"], ["#1d1b68", "#46238a", "#8a2f9a", "#ff77a8"]); city = PX.ridge(384, 80, 60, 30, ["#120c30", "#1d1444", "#2c1c5e", "#47307e"], { seed: 5 }); lay(); }
  function lay() { var w = V.w, h = V.h, port = h > w * 1.1, u = V.r / V.s, bh = Math.max(30, Math.min(44, Math.round((port ? 66 : 48) * u))), pad = port ? Math.round(22 * u) : 4; Y.bt = h - bh - pad; Y.bh = bh; Y.ct = Y.bt - 27; Y.seat = Y.ct; Y.roof = Y.ct - 50; Y.port = port; Y.ox = Math.max(0, Math.round((w - 440) / 2)); Y.w = w - Y.ox * 2; Y.gx = Math.round(w / 2); Y.gy = Y.roof - 6; }
  function nSeats() { return V.w > 330 ? 4 : 3; }
  function reset() { if (!Y.bt) lay(); hearts = 5; money = 0; day = 0; up = {}; combo = 0; t = 0; gone = false; bowl = []; fly = []; shots = []; foes = []; beam = null; served = 0; tut = 0; seats = []; for (var i = 0; i < nSeats(); i++) seats.push(null); shift(); }
  function shift() { day++; phase = "work"; time = 0; dayLen = 38 + day * 3; spawnC = .4; spawnA = day === 1 ? 7 : 3; foes = []; nIng = Math.min(6, 2 + day); shield = (up.shield || 0) * 2; autoT = 2; boss = day % 3 === 0 ? 1 : 0; earned = 0; talk("SCHICHT " + day); bowl = []; }
  function talk(s) { say = s; sayT = 2.2; }
  function sx(i) { return Y.ox + Y.w * (i + .5) / seats.length; }
  function order() { var n = Math.min(4, 1 + Math.floor(Math.random() * (day === 1 ? 2 : Math.min(3.99, 1.8 + day * .4)))) , o = []; if (day > 1 && n < 2) n = 2; while (n--) o.push(Math.floor(Math.random() * nIng)); return o.sort(); }
  function guest(i) { var mx = (22.5 - Math.min(16, day)) * (1 + .18 * (up.music || 0)) + (day === 1 ? 7 : 0); seats[i] = { im: Math.floor(Math.random() * A.length), al: Math.random() < .5, o: order(), mx: mx, p: mx, y: 38, st: "in", sh: 0, t: Math.random() * 6, w: 0 }; PX.fx("click"); }
  /* Ungeduld 0 bis 1: ab 45 % Restzeit wackelt der Gast und seine Bestellung wird röter, ab .6 (rund 18 % Restzeit) pocht sie */
  function urge(g) { return g.st === "sit" ? PX.clamp((.45 - g.p / g.mx) / .45, 0, 1) : 0; }
  function mix(a, b, k) { k = Math.round(k * 10) / 10; var o = "#"; for (var i = 1; i < 7; i += 2) { var x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); o += (256 + Math.round(x + (y - x) * k)).toString(16).slice(1); } return o; }
  function fit(o) { if (o.length !== bowl.length) return false; var b = bowl.slice().sort(); return o.every(function (x, i) { return x === b[i]; }); }
  function pay(g, i, x) { var pr = Math.round((8 + 7 * g.o.length + 8 * g.p / g.mx) * (1 + .25 * (up.sign || 0))); combo++; if (combo >= 3) pr += Math.min(20, combo * 2); money += pr; earned += pr; PX.add(pr); PX.pop("+" + pr + (combo >= 3 ? " x" + combo : ""), x, Y.ct - 58, "#7dffb0"); PX.fx(combo >= 3 ? "power" : "coin"); for (var k = 0; k < 6; k++) fly.push({ x: x, y: Y.ct - 20, vx: rnd(-60, 60), vy: rnd(-140, -70), t: .8 }); g.st = "out"; g.happy = true; served++; }
  function serve(i) { var g = seats[i]; if (!g || g.st !== "sit") return; if (!bowl.length) return PX.fx("click"); if (fit(g.o)) { pay(g, i, sx(i)); bowl = []; tut = Math.max(tut, 2); } else { g.sh = .4; g.p -= 2.5; combo = 0; PX.fx("bad"); } }
  function loseHeart(x, y, s) { if (gone) return; hearts--; combo = 0; PX.shake(6); PX.fx("hurt"); PX.pop(s, x, y, "#ff77a8"); if (hearts <= 0) { gone = true; for (var i = 0; i < 9; i++) PX.boom(Y.ox + rnd(20, Y.w - 20), Y.roof + rnd(0, 40), rnd(14, 28), { col: ["#ff004d", "#ffec27", "#ab5236"] }); PX.over(); } }
  function hitAt(x, y, dmg, r, from) { var any = false; foes.forEach(function (f) { if (f.dead) return; if (Math.hypot(f.x - x, (f.y - y) * (f.k === "boss" ? 1.6 : 1)) < f.r + r) { any = true; f.hp -= dmg; f.fl = .08; if (f.hp <= 0) { f.dead = true; var p = { rock: 5, drone: 20, bomb: 5, boss: 200 }[f.k]; money += p; earned += p; PX.add(p); PX.pop("+" + p, f.x, f.y - 10); PX.boom(f.x, f.y, f.r * 1.5, { col: f.k === "rock" ? ["#ffccaa", "#ab5236", "#83769c"] : ["#ff004d", "#8a90ab", "#ffec27"], g: 70 }); if (f.k === "boss") { for (var i = 0; i < 7; i++) PX.boom(f.x + rnd(-34, 34), f.y + rnd(-10, 10), rnd(12, 24)); PX.fx("win"); talk("KREUZER ERLEDIGT!"); } } else PX.fx("hit"); } }); if (!any) PX.spark(x, y, 6, ["#7dffb0", "#12c2b0"], 40); else PX.spark(x, y, 8, ["#fff", "#ffec27", "#ffa300"], 90); return any; }
  function shoot(x, y, auto) { beam = { x: x, y: y, t: .11, a: auto }; PX.fx("laser"); hitAt(x, y, auto ? 1 : 1 + (up.laser || 0), 9 + 7 * (up.blast || 0)); if (up.blast) PX.boom(x, y, 5 + 3 * up.blast); }
  function add(i) { if (i >= nIng) return; if (bowl.length >= 4) { PX.fx("bad"); return; } bowl.push(i); tut = Math.max(tut, 1); PX.fx("jump"); var b = btnPos(i); fly.push({ ing: i, x: b.x + b.w / 2, y: b.y, tx: V.w / 2, ty: Y.ct + 6, t: .16, l: .16, sx: b.x + b.w / 2, sy: b.y }); }
  function btnPos(i) { var n = nIng + 1, g = 3, w = Math.min(64, Math.floor((V.w - 8 - g * (n - 1)) / n)), x0 = Math.round((V.w - (w * n + g * (n - 1))) / 2); return { x: x0 + i * (w + g), y: Y.bt, w: w, h: Y.bh }; }
  function inB(b, x, y) { return x >= b.x - 1 && x <= b.x + b.w + 1 && y >= b.y - 2 && y <= b.y + b.h + 8; }
  function tap(x, y) { if (phase === "shop") return shopTap(x, y); for (var i = 0; i <= nIng; i++) if (inB(btnPos(i), x, y)) { if (i === nIng) { if (bowl.length) { bowl = []; PX.fx("bad"); } } else add(i); return; }
    if (y > Y.roof + 6) { var b = Math.floor((x - Y.ox) / Y.w * seats.length); return serve(PX.clamp(b, 0, seats.length - 1)); } if (shootCd <= 0) { shootCd = .11; var f = null, bd = 17; foes.forEach(function (q) { var d = Math.hypot(q.x - x, q.y - y) - q.r; if (!q.dead && d < bd) { bd = d; f = q; } }); shoot(f && f.k !== "boss" ? f.x : x, f && f.k !== "boss" ? f.y : y); } }
  function price(u) { return Math.round(u.p * 1.4 * (1 + .7 * (u.id === "heart" ? 0 : up[u.id] || 0))); }
  function shop() { phase = "shop"; foes = []; bowl = []; PX.fx("win"); var p = UP.filter(function (u) { return (up[u.id] || 0) < u.max && (u.id !== "heart" || hearts < 5); }).sort(function () { return Math.random() - .5; }); cards = p.slice(0, 3); var hz = UP[UP.length - 1]; if (hearts < 4 && cards.indexOf(hz) < 0) cards[2] = hz; cards = cards.map(function (u) { return { u: u, sold: false }; }); }
  function cardPos(i) { var W = Math.min(V.w - 16, 250), h = 36, y0 = Math.max(V.top + 38, Math.round(V.h / 2) - 52); return { x: Math.round((V.w - W) / 2), y: y0 + i * (h + 5), w: W, h: h }; }
  function shopTap(x, y) { for (var i = 0; i < cards.length; i++) { var b = cardPos(i), q = cards[i]; if (inB(Object.assign({}, b, { h: b.h - 8 }), x, y) && !q.sold) { var p = price(q.u); if (money < p) { PX.fx("bad"); PX.pop("ZU TEUER", x, y - 8, "#ff77a8"); return; } money -= p; q.sold = true; if (q.u.id === "heart") hearts = Math.min(5, hearts + 1); else up[q.u.id] = (up[q.u.id] || 0) + 1; PX.fx("power"); PX.spark(b.x + b.w / 2, b.y + 18, 24, ["#fff", "#ffec27", "#7dffb0"], 110); return; } } if (inB(cardPos(cards.length), x, y)) { PX.fx("power"); shift(); } }

  function step(dt) { t += dt; sayT -= dt; shootCd = Math.max(0, (shootCd || 0) - dt); if (beam && (beam.t -= dt) < 0) beam = null; fly = fly.filter(function (f) { f.t -= dt; if (f.ing == null) { f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } return f.t > 0; });
    if (phase === "shop") return; time += dt; if (seats.length !== nSeats() && !seats.some(Boolean)) { seats = []; for (var z = 0; z < nSeats(); z++) seats.push(null); }
    var open = time < dayLen; spawnC -= dt; if (open && spawnC < 0) { var fr = seats.map(function (s, i) { return s ? -1 : i; }).filter(function (i) { return i >= 0; }); if (fr.length) { guest(PX.pick(fr)); spawnC = Math.max(1.2, 4.7 - day * .35) * rnd(.75, 1.2) * (V.w > 330 ? .9 : 1.05); } else spawnC = .5; }
    seats.forEach(function (g, i) { if (!g) return; g.t += dt; g.sh = Math.max(0, g.sh - dt); if (g.st === "in") { g.y = Math.max(0, g.y - 80 * dt); if (!g.y) g.st = "sit"; } else if (g.st === "out") { g.y += (g.happy ? 60 : 110) * dt; if (g.y > 40) seats[i] = null; } else { g.p -= dt; var ur = urge(g); g.w += dt * (9 + 15 * ur); if (ur > .6 && !g.hu) { g.hu = true; PX.fx("hurry"); } if (g.p <= 0) { g.st = "out"; loseHeart(sx(i), Y.ct - 56, "HUNGRIG!"); } } });
    var H = Y.roof - V.top; spawnA -= dt; if (open && spawnA < 0) { spawnA = Math.max(.75, 4.6 - day * .42) * rnd(.7, 1.3); var q = Math.random(), x = Y.ox + rnd(16, Y.w - 16); if (day > 1 && q < .3) { var l = Math.random() < .5; foes.push({ k: "drone", x: l ? -14 : V.w + 14, y: V.top + rnd(14, H * .5), vx: (l ? 1 : -1) * rnd(32, 48), r: 9, hp: 2, cd: rnd(1, 2), t: 0 }); } else { var im = PX.pick(ROCK), R = im.width / 2.4; foes.push({ k: "rock", x: x, y: -14, vx: rnd(-9, 9), vy: (H / 7.5) * (1 + Math.min(.9, day * .09)) * rnd(.8, 1.2), r: R, hp: R > 9 ? 2 : 1, im: im, a: 0, w: rnd(-2, 2) }); } }
    if (boss === 1 && time > dayLen * .45) { boss = 2; foes.push({ k: "boss", x: V.w / 2, y: -20, r: 20, hp: 12 + day * 2, mx: 12 + day * 2, cd: 2, t: 0 }); PX.fx("warn"); talk("WERBEKREUZER!"); }
    foes = foes.filter(function (f) { if (f.dead) return false; f.fl = Math.max(0, (f.fl || 0) - dt); f.t = (f.t || 0) + dt;
      if (f.k === "drone") { f.x += f.vx * dt; f.y += Math.sin(f.t * 3) * 8 * dt; f.cd -= dt; if (f.cd < 0 && f.x > 14 && f.x < V.w - 14) { f.cd = 3; foes.push({ k: "bomb", x: f.x, y: f.y + 8, vx: 0, vy: 26, r: 5, hp: 1 }); } return f.x > -20 && f.x < V.w + 20; }
      if (f.k === "boss") { f.y += (V.top + 26 - f.y) * dt * 1.5; f.x = V.w / 2 + Math.sin(f.t * .6) * Math.min(150, V.w * .3); f.cd -= dt; if (f.cd < 0) { f.cd = 2.1; foes.push({ k: "bomb", x: f.x + rnd(-20, 20), y: f.y + 10, vx: 0, vy: 26, r: 5, hp: 1 }); PX.fx("click"); } return true; }
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === "bomb") f.vy += 14 * dt; if (f.a != null) { f.a += f.w * dt; if (Math.random() < .35) PX.spark(f.x, f.y - f.r, 1, ["#ffec27", "#ffa300", "#ff004d", "#7e2553"], 14, { t: .5, z: 2, vy: -20 }); }
      if (f.y > Y.roof - (shield > 0 ? 10 : 2)) { PX.boom(f.x, f.y, f.r * 1.7, { col: ["#ffccaa", "#ab5236"] }); if (shield > 0) { shield--; PX.pop("SCHILD", f.x, f.y - 12, "#8fd4ff"); } else loseHeart(f.x, f.y - 14, "DACHSCHADEN!"); return false; } return true; });
    if (up.auto) { autoT -= dt; if (autoT < 0) { var n = null; foes.forEach(function (f) { if (f.y > V.top - 4 && (!n || f.y > n.y)) n = f; }); if (n) { shoot(n.x, n.y, true); autoT = 3.1 - .7 * up.auto; } else autoT = .3; } }
    if (!open && !seats.some(Boolean) && !gone) { if (foes.some(function (f) { return f.k === "boss"; }) && time < dayLen + 25) return; hearts && shop(); } }

  function panel(c, x, y, w, h, f, l, d) { c.fillStyle = "#0b0b1e"; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = f; c.fillRect(x, y, w, h); c.fillStyle = l; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h); c.fillStyle = d; c.fillRect(x, y + h - 2, w, 2); c.fillRect(x + w - 1, y, 1, h); }
  function alien(g) { if (g.al && g.im < 4) { var k = "x" + g.im; if (!alien[k]) { var im = A[g.im], m = PX.mk(im.width, im.height), x = m.getContext("2d"); x.drawImage(im, 0, 0); var d = x.getImageData(0, 0, m.width, m.height), q = d.data, P = PX.PAL, r = B2[g.im]; for (var i = 0; i < q.length; i += 4) for (var j = 0; j < 4; j += 2) { var a = P[r[j]]; if (q[i + 3] && q[i] === parseInt(a.slice(1, 3), 16) && q[i + 1] === parseInt(a.slice(3, 5), 16) && q[i + 2] === parseInt(a.slice(5, 7), 16)) { var b = r[j + 1]; q[i] = parseInt(b.slice(1, 3), 16); q[i + 1] = parseInt(b.slice(3, 5), 16); q[i + 2] = parseInt(b.slice(5, 7), 16); break; } } x.putImageData(d, 0, 0); alien[k] = m; } return alien[k]; } return A[g.im]; }
  function draw(c, w, h, mode) { if (!sky || sky.width !== w || sky.height !== h) size(w, h); lay(); var T = PX.time(), i, L = Y.ox, R = Y.ox + Y.w; if (mode === "menu" && !seats) reset();
    c.drawImage(sky, 0, 0); PX.drawStars(c, stars, T * 5, Y.roof + 40, T); c.drawImage(planet, Math.round(w * .74), Math.round(Y.roof * .3)); c.drawImage(moon, Math.round(w * .16), Math.round(Y.roof * .42)); PX.tile(c, city, T * 3, Y.ct - 76); c.fillStyle = "#120c30"; c.fillRect(0, Y.ct + 4, w, h);
    foes.forEach(function (f) { var o = { flash: f.fl > 0 }; if (f.k === "rock") { o.a = Math.round(f.a * 5) / 5; PX.put(c, f.im, f.x, f.y, o); if (f.y < V.top) { c.fillStyle = "#ff004d"; if (Math.floor(T * 6) % 2) c.fillRect(Math.round(f.x) - 2, V.top + 12, 4, 3); } } else if (f.k === "drone") { PX.put(c, DR, f.x, f.y, o); if (Math.floor(T * 20) % 2) { c.fillStyle = "#c2c3c7"; c.fillRect(Math.round(f.x) - 9, Math.round(f.y) - 6, 7, 1); c.fillRect(Math.round(f.x) + 2, Math.round(f.y) - 6, 7, 1); } } else if (f.k === "bomb") PX.put(c, BOMB, f.x, f.y, o); else { PX.put(c, SHIPB, f.x, f.y, o); PX.bar(c, f.x - 25, f.y - 14, 50, f.hp / f.mx, "#ff004d"); c.fillStyle = ["#ffec27", "#ff77a8", "#7dffb0"][Math.floor(T * 4) % 3]; for (i = -3; i < 4; i++) c.fillRect(Math.round(f.x) + i * 5, Math.round(f.y) + 2, 3, 2); } });
    // Imbiss: Rückwand, Regal, Markise, Neonschild
    c.fillStyle = "#0b0b1e"; c.fillRect(L + 3, Y.roof, Y.w - 6, 60); c.fillStyle = "#3b1d4f"; c.fillRect(L + 4, Y.roof, Y.w - 8, 58); for (i = L + 4; i < R - 4; i += 9) { c.fillStyle = "#4d2866"; c.fillRect(i, Y.roof + 12, 1, 46); } c.fillStyle = "#ffb36b14"; for (i = 0; i < seats.length; i++) for (var z = 0; z < 34; z += 2) c.fillRect(Math.round(sx(i)) - 8 - (z >> 1), Y.roof + 14 + z, 16 + z, 2);
    c.fillStyle = "#6b3a2a"; c.fillRect(L + 6, Y.roof + 27, Y.w - 12, 2); for (i = L + 10; i < R - 12; i += 11) { var q = (i * 7) % 5; c.fillStyle = ["#12c2b0", "#ffa300", "#ff77a8", "#29adff", "#00a040"][q]; c.fillRect(i, Y.roof + 21 - (q % 3), 5, 6 + (q % 3)); c.fillStyle = "#ffffff66"; c.fillRect(i + 1, Y.roof + 22 - (q % 3), 1, 3); }
    for (i = L; i < R; i++) { var st = Math.floor((i - L) / 10) % LOOK.m.length, sc = Math.round(Math.sin(((i - L) % 10) / 10 * 3.14) * 3); c.fillStyle = LOOK.m[st][0]; c.fillRect(i, Y.roof, 1, 9 + sc); c.fillStyle = LOOK.m[st][1]; c.fillRect(i, Y.roof + 7, 1, 2 + sc); } c.fillStyle = "#0b0b1e"; c.fillRect(L - 2, Y.roof - 4, Y.w + 4, 5); c.fillStyle = "#8a90ab"; c.fillRect(L - 1, Y.roof - 3, Y.w + 2, 1); c.fillStyle = "#454b63"; c.fillRect(L - 1, Y.roof - 2, Y.w + 2, 2);
    var bw = 62; [[L + 12, "IMBISS"], [R - 12 - bw, "24 h"]].forEach(function (b, k) { var on = Math.sin(T * 2.3 + k * 2) > -.95 || Math.floor(T * 20) % 2; c.fillStyle = "#454b63"; c.fillRect(b[0] + 8, Y.roof - 8, 2, 5); c.fillRect(b[0] + bw - 10, Y.roof - 8, 2, 5); panel(c, b[0], Y.roof - 21, bw, 14, "#1a1038", on ? k ? "#29adff" : "#ff77a8" : "#3d3f6e", on ? k ? "#29adff" : "#ff77a8" : "#3d3f6e"); PX.text(c, b[1], b[0] + bw / 2, Y.roof - 18, { c: on ? k ? "#8fd4ff" : "#ffb8d8" : "#5a3a6a", ol: on ? k ? "#065ab5" : "#c2307a" : null }); });
    var ga = beam ? Math.atan2(beam.y - Y.gy, beam.x - Y.gx) : Math.atan2(hov[1] - Y.gy, hov[0] - Y.gx); if (hov[0] < 0 && !beam || ga > 0) ga = -1.57; c.save(); c.translate(Y.gx, Y.gy - 2); c.rotate(ga); c.fillStyle = "#0b0b1e"; c.fillRect(0, -3, 15, 6); c.fillStyle = "#c2c3c7"; c.fillRect(0, -2, 14, 4); c.fillStyle = "#fff1e8"; c.fillRect(0, -2, 14, 1); c.fillStyle = "#ff004d"; c.fillRect(11, -2, 2, 4); c.restore(); PX.put(c, GUNB, Y.gx, Y.gy);
    if (shield > 0) for (i = 0; i < Y.w; i++) { var yy = Y.roof - 26 - Math.sin(i / Y.w * 3.14) * 6; if ((i + Math.floor(T * 20)) % 4) { c.fillStyle = (i + Math.floor(T * 30)) % 17 < 3 ? "#fff" : "#29adff"; c.fillRect(L + i, Math.round(yy), 1, 1); } }
    if (beam) { var gx = Y.gx + Math.cos(ga) * 14, gy = Y.gy - 2 + Math.sin(ga) * 14; PX.line(c, gx, gy, beam.x, beam.y, "#12c2b0", 3); PX.line(c, gx + 1, gy + 1, beam.x + 1, beam.y + 1, "#fff", 1); PX.disc(c, beam.x, beam.y, 4, "#fff"); }
    // Gäste
    seats.forEach(function (g, i) { var x = Math.round(sx(i)), big = seats.length ? Y.w / seats.length : 90, ax = x - 21; c.fillStyle = "#454b63"; c.fillRect(ax - 1, Y.ct - 4, 3, 6); c.fillStyle = "#c2307a"; c.fillRect(ax - 7, Y.ct - 5, 15, 2); if (!g) return; var im = alien(g), ur = urge(g), sw = ur ? Math.sin(g.w) * (.35 + .65 * ur) : 0, sh = (g.sh > 0 ? Math.round(rnd(-1, 1)) : 0) + Math.round(sw * 3), bob = g.st === "sit" ? Math.round(Math.sin(g.t * 3) * .8) : 0; c.save(); c.beginPath(); c.rect(0, 0, w, Y.ct); c.clip(); PX.put(c, im, ax + sh, Y.ct - 17 + g.y + bob, { z: 2, a: Math.round(sw * 9) / 60 }); c.restore();
      if (g.st === "sit") { var n = g.o.length, hot = ur > .6, puls = hot && Math.sin(g.w * .5) > 0, bx = x + 4 + (hot ? Math.round(sw) : 0), bw = 34, by = Y.ct - 38, bh = 31, ok = fit(g.o) && bowl.length, pap = puls ? "#ff4a5e" : mix("#fff1e8", "#ff7a7a", Math.min(1, ur * 1.5)); if (hot && !ok) { c.fillStyle = puls ? "#ffec27" : "#ff004d"; c.fillRect(bx - 3, by - 3, bw + 6, bh + 6); } panel(c, bx, by, bw, bh, ok ? Math.floor(T * 6) % 2 ? "#ffffff" : "#d8ffe4" : pap, ur ? mix("#ffffff", "#ffb0b0", ur) : "#ffffff", ok ? "#00e436" : mix("#c2b8c8", "#99003a", ur)); c.fillStyle = ok ? "#fff1e8" : pap; c.fillRect(bx - 3, by + 17, 3, 3); c.fillRect(bx - 2, by + 20, 2, 1); if (ok) { c.fillStyle = "#00e436"; c.fillRect(bx - 2, by - 2, bw + 4, 1); c.fillRect(bx - 2, by + bh + 1, bw + 4, 1); c.fillRect(bx - 2, by - 2, 1, bh + 4); c.fillRect(bx + bw + 1, by - 2, 1, bh + 4); }
        g.o.forEach(function (o, k) { PX.put(c, ING[o].s, bx + (n === 1 ? 17 : 9 + (k % 2) * 16), by + (n < 3 ? 13 : 7 + (k >> 1) * 12)); }); var v = g.p / g.mx; c.fillStyle = ur ? "#4a0d2a" : "#83769c"; c.fillRect(bx + 2, by + bh - 5, bw - 4, 3); c.fillStyle = v > .5 ? "#00a040" : v > .25 ? "#ffa300" : puls ? "#ffec27" : "#ff004d"; c.fillRect(bx + 2, by + bh - 5, Math.round((bw - 4) * v), 3); }
      else if (g.happy) PX.put(c, PX.HEART, ax + 24, Y.ct - 28 - g.y * .4); });
    // Theke und Schüssel
    c.fillStyle = "#0b0b1e"; c.fillRect(L - 1, Y.ct - 1, Y.w + 2, 27); c.fillStyle = "#c2cbe8"; c.fillRect(L, Y.ct, Y.w, 1); c.fillStyle = "#8a90ab"; c.fillRect(L, Y.ct + 1, Y.w, 4); c.fillStyle = "#565f8c"; c.fillRect(L, Y.ct + 5, Y.w, 2); for (i = L; i < R; i++) { c.fillStyle = Math.floor((i - L) / 6) % 2 ? LOOK.t[1] : LOOK.t[0]; c.fillRect(i, Y.ct + 7, 1, 8); c.fillStyle = Math.floor((i - L) / 6) % 2 ? LOOK.t[0] : LOOK.t[1]; c.fillRect(i, Y.ct + 15, 1, 8); } c.fillStyle = LOOK.k; c.fillRect(L, Y.ct + 23, Y.w, 1);
    PX.put(c, BOWL, w / 2, Y.ct + 14, { z: 2 }); bowl.forEach(function (o, k) { PX.put(c, ING[o].s, w / 2 - (bowl.length - 1) * 5.5 + k * 11, Y.ct + 3 + (k % 2)); });
    fly.forEach(function (f) { if (f.ing == null) return PX.put(c, COIN, f.x, f.y); var k = 1 - f.t / f.l; PX.put(c, ING[f.ing].s, f.sx + (f.tx - f.sx) * k, f.sy + (f.ty - f.sy) * k - Math.sin(k * 3.14) * 14); });
    // Tasten
    c.fillStyle = "#120c30"; c.fillRect(0, Y.bt - 2, w, h); for (i = 0; i <= nIng; i++) { var b = btnPos(i), tr = i === nIng, hv = inB(b, hov[0], hov[1]); panel(c, b.x, b.y, b.w, b.h, tr ? "#3d3f6e" : hv ? "#34367a" : "#232560", tr ? "#83769c" : ING[i].c, tr ? "#2b2a4b" : ING[i].c); PX.put(c, tr ? TRASH : ING[i].s, b.x + b.w / 2, b.y + b.h / 2 - 1, { z: b.w > 34 && b.h > 28 ? 2 : 1 }); if (!tr && !PX.isTouch()) PX.text(c, i + 1, b.x + 7, b.y + 3, { c: "#fff1e8" }); }
    PX.parts(c, 0, 0); if (mode === "menu") return;
    var ty = V.top; PX.hearts(c, hearts, 5, 6, ty); c.drawImage(COIN, w - 14, ty - 1); PX.text(c, money, w - 17, ty, { al: "r", c: "#ffec27" }); if (phase === "work") PX.bar(c, w / 2 - 25, ty + 1, 50, 1 - time / dayLen, "#29adff");
    if (sayT > 0 && phase === "work") PX.text(c, say, w / 2, Math.max(ty + 14, Y.roof * .55), { size: 16, c: Math.floor(T * 6) % 2 ? "#ffec27" : "#fff1e8" });
    else if (day === 1 && phase === "work" && mode === "play") { var tx = tut === 0 ? "ZUTATEN ANTIPPEN" : tut === 1 ? "DANN DEN GAST ANTIPPEN" : foes.length ? "ASTEROIDEN ABSCHIESSEN!" : ""; if (tx) PX.text(c, tx, w / 2, Math.max(ty + 14, Y.roof * .6), { c: "#7dffb0" }); }
    if (phase === "shop") { c.fillStyle = "#07071acc"; c.fillRect(0, 0, w, h); PX.text(c, "SCHICHT " + day + " GESCHAFFT!", w / 2, cardPos(0).y - 24, { c: "#ffec27" }); PX.text(c, "Münzen: " + money, w / 2, cardPos(0).y - 12, { c: "#7dffb0" });
      cards.forEach(function (q, i) { var b = cardPos(i), p = price(q.u), can = money >= p && !q.sold; panel(c, b.x, b.y, b.w, b.h, q.sold ? "#123a2a" : can ? "#232560" : "#1a1a38", can ? "#29adff" : "#3d3f6e", can ? "#29adff" : "#3d3f6e"); PX.text(c, q.u.n, b.x + 7, b.y + 6, { al: "l", c: can || q.sold ? "#fff1e8" : "#83769c" }); PX.text(c, q.sold ? "GEKAUFT" : p, b.x + b.w - 7, b.y + 6, { al: "r", c: q.sold ? "#7dffb0" : can ? "#ffec27" : "#83769c" }); PX.text(c, q.u.d, b.x + 7, b.y + 21, { al: "l", c: can || q.sold ? "#8fd4ff" : "#5a5f86" }); }); var b2 = cardPos(cards.length); b2.h = 26; panel(c, b2.x, b2.y, b2.w, b2.h, "#ff004d", "#ff77a8", "#99003a"); PX.text(c, "NÄCHSTE SCHICHT", b2.x + b2.w / 2, b2.y + 9); PX.parts(c, 0, 0); } }
  PX.game({ id: "imbiss", title: "Imbiss am Ende der Milchstraße", how: "Tippe die Zutaten aus der Sprechblase an und dann den Gast. Gleichzeitig rücken Asteroiden und Reklame-Drohnen an: Tippe sie am Himmel ab, bevor sie dein Dach treffen. Nach jeder Schicht baust du aus.", chips: 110, tempo: 126, size: size, fx: { hurry: function (t, o) { o(587, t, .07, .045, "square"); o(587, t + .11, .07, .045, "square"); } }, min: [240, 224],
    tune: { lead: [67, 0, 71, 74, 0, 71, 74, 0, 76, 0, 74, 71, 0, 67, 0, 0, 65, 0, 69, 72, 0, 69, 72, 0, 74, 0, 72, 69, 0, 65, 0, 0, 67, 0, 71, 74, 0, 71, 74, 0, 79, 0, 78, 76, 0, 74, 0, 76, 72, 0, 71, 0, 69, 0, 66, 0, 67, 0, 62, 0, 67, 0, 0, 0], bass: [43, 0, 50, 0, 43, 0, 50, 0, 43, 0, 50, 0, 43, 0, 50, 0, 41, 0, 48, 0, 41, 0, 48, 0, 41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 50, 0, 40, 0, 47, 0, 40, 0, 47, 0, 45, 0, 52, 0, 38, 0, 45, 0, 43, 0, 50, 0, 43, 0, 47, 0], dr: "k.s.k.shk.s.kks." },
    reset: reset, step: step, draw: draw, tap: tap, hover: function (x, y) { hov = [x, y]; }, char: function (k) { if (phase === "work" && k >= "1" && k <= "6") add(+k - 1); else if (phase === "work" && k === "Backspace") bowl = []; } });
  window.__game = { get s() { return { day: day, phase: phase, hearts: hearts, money: money, served: served, up: up, foes: foes.length, score: PX.inst.score | 0, mode: PX.inst.mode }; }, bot: function (n) { if (n % 16) return; if (phase === "shop") { var i = cards.findIndex(function (q) { return !q.sold && price(q.u) <= money; }), b = cardPos(i < 0 ? cards.length : i); return tap(b.x + 20, b.y + 10); } var f = foes.filter(function (q) { return q.y > V.top; }).sort(function (a, b) { return b.y - a.y; })[0]; if (f && (n % 48 === 0 || f.y > Y.roof * .6)) return tap(f.x, f.y); var g = null, gi = 0; seats.forEach(function (q, i) { if (q && q.st === "sit" && (!g || q.p < g.p)) { g = q; gi = i; } }); if (!g) return; if (fit(g.o)) return tap(sx(gi), Y.ct - 10); var need = g.o.slice(), bad = false; bowl.forEach(function (x) { var k = need.indexOf(x); if (k < 0) bad = true; else need.splice(k, 1); }); if (bad) { var tb = btnPos(nIng); return tap(tb.x + 5, tb.y + 5); } var bb = btnPos(need[0]); tap(bb.x + 5, bb.y + 5); } };
})();
