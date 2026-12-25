/* Sternenhagel – klassischer Weltraum-Shooter: Angriffswellen, Asteroiden, Stationen mit Geschützen, alle fünf Wellen ein Boss.
   Sechs Welten mit eigener Kulisse und eigener Gefahr (WORLD), sechs Bosse (BOSS), danach beginnt die Runde schwerer von vorn.
   Zwischen den Wellen: nach der zweiten Welle jeder Welt eine Hindernisstrecke (COURSE); ab Welle 2 mischen sich Hindernisse unter die Gegner (OBS).
   Waffen: Die letzten beiden aufgesammelten bleiben im Gepäck (aktiv = sp/wep, Reserve = alt), swap() wechselt. Fundwaffen verbrauchen nur Energie, wenn sie aktiv sind.
   Kapseln = Power-Ups (take), Kisten = Fundwaffen mit begrenzter Energie (sp/spT), beides fällt aus zerstörten Maschinen.
   Das Schiff feuert selbst. Steuern: Finger ziehen, Maus oder Pfeiltasten; Superbombe über Taste, Klick oder Leertaste.
   Spielfeld F breit (am Rechner mit Seitentafeln), Koordinaten gelten im Feld. Alle Gegner sind unbemannte Maschinen.
   Grafik: boden.js malt die gestufte Pixel-Landschaft (ohne WebGL springt der gemalte Himmel ein), effekte.js Explosionen, Licht, Schatten und Klänge. */
(function () {
  "use strict";
  PX.boom = EF.boom;
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, F = 260, H = 240, ox = 0, side = 0;
  var SHIP = S((window.ACA_SHIPS || {})[window.ARC && ARC.worn().s || ""] || `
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
`), ORB = [["#ff004d", "#ff77a8", "#fff"], ["#ffa300", "#ffec27", "#fff"], ["#8a3fd0", "#e08aff", "#fff"], ["#1f78d8", "#8fd4ff", "#fff"]].map(function (q) { var c = PX.mk(9, 9), x = c.getContext("2d"); PX.disc(x, 4, 4, 4, "#0b0b1e"); PX.disc(x, 4, 4, 3, q[0]); PX.disc(x, 4, 4, 2, q[1]); PX.disc(x, 4, 4, 1, q[2]); return c; });
  var OGL = ["#ff2050", "#ff9010", "#a040ff", "#2090ff"], WGL = ["#ff9020", "#2088ff", "#ff6020", "#20ff70", "#ffe040", "#a0b0c0", "#ff50a0"];
  // Oberseite unten spiegeln, damit Mine und Geschütz rund sind
  MINE = (function () { var c = PX.mk(16, 17), x = c.getContext("2d"); x.drawImage(MINE, 0, 0); x.save(); x.translate(0, 17); x.scale(1, -1); x.drawImage(MINE, 0, 0, 16, 8, 0, 0, 16, 8); x.restore(); return c; })();
  function flip(top, h) { var c = PX.mk(top.width, h), x = c.getContext("2d"), q = Math.ceil(h / 2); x.drawImage(top, 0, 0); x.clearRect(0, q, c.width, h); x.save(); x.translate(0, h); x.scale(1, -1); x.drawImage(top, 0, 0, top.width, q, 0, 0, top.width, q); x.restore(); return c; }
  var SPIN = flip(S(`
.......c
......cc
.....ici
cc..iiii
.cciippp
..iipp77
..iip7aa
.cipp7a8
`, { mir: 2 }), 17), SNIP = S(`
...qq..q
..qrrqqr
.qr666rr
qr66nn66
r6.6nnn7
6...6nn7
.....66n
......66
......q6
......q6
......q6
.......8
`, { mir: 2 }), SHLD = S(`
....qqqq
..qqrrrr
.qrr6666
qrr66333
qr663bbb
qr663b77
.qr6633b
..qrr666
...qqrrr
`, { mir: 1 }), LAYER = S(`
......9999
..mm99aaaa
mm499aa777
m449944444
mm44mmmmmm
..mm88mm88
....88..88
`, { mir: 1 }), SPLIT = S(`
....oooo
..oonnnn
.onn777n
.on7nnnn
onnnnoo8
onnnno88
.onnnoo8
.oonnnnn
..oooonn
....oooo
`, { mir: 1 }), HALF = S(`
..ooo
.onnn
on7n8
onn88
.onno
..ooo
`, { mir: 1 }), CLOAK = S(`
......hh
.....hll
h...hhl7
hh.hhhl7
.hhh1hhh
..hh11hh
...h.1.h
......hh
`, { mir: 1 }), GOLD = S(`
......9999
..99aaaaaa
999aa77777
9a9aa7aaaa
99999a9999
.4499944aa
...44..499
...cc..cc.
`, { mir: 1 }), DRONE = S(`
..7..
.6c6.
66i66
6.r.6
8...8
`), SAW = S(`
..6..66..
.6666666.
666rrr666
.6rqqqr6.
66rq8qr66
.6rqqqr6.
666rrr666
.6666666.
..66..6..
`), HEAL = (function () { var c = PX.mk(21, 17), x = c.getContext("2d"); x.fillStyle = "#0b0b1e"; x.fillRect(0, 4, 21, 9); x.fillStyle = "#8a90ab"; x.fillRect(1, 5, 19, 7); PX.disc(x, 10, 8, 8, "#0b0b1e"); PX.disc(x, 10, 8, 7, "#008751"); PX.disc(x, 10, 7, 6, "#00e436"); x.fillStyle = "#fff"; x.fillRect(9, 3, 3, 10); x.fillRect(5, 6, 11, 3); return c; })();
  /* Zeichen für Kapseln und Fundkisten */
  var IC = { D: DRONE, T: S(`
.777.
7.8.7
7.887
7...7
.777.
`), E: S(`
..aa
.aa.
aaaa
.aa.
aa..
`), G: S(`
..7..
77777
.777.
77.77
7...7
`), 3: S(`
.bbb.
bb7lb
b7llb
blllb
.bbb.
`), 4: S(`
...aa.
..aa..
.aaaa.
...aa.
..aa..
.a....
`), 5: SAW, 6: S(`
.eeeee.
ee777ee
e7...7e
7.eee.7
.e777e.
.7...7.
`) };
  var ICE = [12, 10, 8].map(function (r, i) { return PX.rock(r, ["#123a66", "#2a6ea8", "#62b0e0", "#b0e6ff", "#ffffff"], i * 7 + 3); }), METEOR = PX.rock(8, ["#5a1008", "#b03010", "#ff7a1a", "#ffd050", "#ffffff"], 9);
  var ROCK = [0, 1, 2, 3, 4, 5].map(function (i) { return PX.rock(i < 3 ? 11 + i * 2 : 5 + (i - 3), i % 2 ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 5 + 2); });
  /* Rumpf-Baukasten für große Schiffe: Umriss f(0..1) = halbe Breite, dazu Platten, Kanten und Lichter */
  function hull(w, h, f, cols, seed, lamp) { var c = PX.mk(w, h), x = c.getContext("2d"), m = w / 2, hs = function (a, b) { var n = Math.sin(a * 127.1 + b * 311.7 + seed * 17) * 43758.5; return n - Math.floor(n); };
    for (var y = 0; y < h; y++) { var W = Math.round(f(y / h) * m), up = Math.round(f(Math.max(0, y - 1) / h) * m), dn = Math.round(f(Math.min(h - 1, y + 1) / h) * m); for (var i = 0; i < W; i++) { var bx = Math.floor(i / 6), by = Math.floor((y + (bx % 2) * 3) / 7), n = hs(bx, by), l = 2 + (n > .72 ? 1 : n < .25 ? -1 : 0); if (i % 6 === 5 || (y + (bx % 2) * 3) % 7 === 6) l -= 1; if (i % 6 === 0 && n > .4) l += 1; if (i > W - 3) l = 1; if (i >= W - 1 || i >= up || i >= dn || y === 0 || y === h - 1) l = -1; if (i >= up - 1 && y > 0 && i < W - 1) l = 4; if (i < 2) l = Math.min(4, l + 1);
        var q = l < 0 ? "#0b0b1e" : cols[Math.max(0, Math.min(4, l))]; if (l > 0 && hs(i, y) > .975) q = lamp; [m + i, m - 1 - i].forEach(function (X, k) { x.fillStyle = k && l > 0 && l < 4 && i > 3 ? cols[Math.min(4, l + (n > .5 ? 1 : 0))] : q; x.fillRect(X, y, 1, 1); }); } } return c; }
  var BOSS = [
    { n: "KREUZER RAMMBOCK", im: hull(92, 58, function (t) { return t < .12 ? .3 : t < .3 ? .96 : t < .52 ? .78 : t < .62 ? .95 : t < .8 ? .42 : .24; }, ["#3a0f2a", "#7a1838", "#b52a48", "#e8566a", "#ffb0a8"], 3, "#ffec27"), g: [[-36, 8], [36, 8], [-18, 22], [18, 22]] },
    { n: "FESTUNG STAHLKERN", im: hull(108, 52, function (t) { return .6 + .38 * Math.sin(t * 3.14) - (t > .42 && t < .58 ? .06 : 0); }, ["#1a2444", "#2e4270", "#4a68a0", "#7fa4d0", "#d0ecff"], 8, "#7dffb0"), g: [[-44, 0], [44, 0], [-24, 16], [24, 16]] },
    { n: "ZERSTÖRER NACHTFALTER", im: hull(116, 60, function (t) { return t < .2 ? .16 + t * 1.2 : t < .5 ? .4 + (t - .2) * 2 : t < .6 ? 1 : t < .78 ? .55 : t < .9 ? .8 : .3; }, ["#200f3a", "#43207a", "#6a35b0", "#a066e0", "#e8c0ff"], 5, "#ff77a8"), g: [[-48, 6], [48, 6], [-28, 20], [28, 20]] },
    { n: "EISBRECHER FROSTZAHN", im: hull(112, 62, function (t) { return t < .15 ? .5 : t < .45 ? .7 + t * .6 : t < .55 ? .96 : Math.max(.12, 1.5 - t * 1.42) * (Math.floor(t * 16) % 2 ? .9 : 1); }, ["#0c2a4a", "#1c527e", "#3a8cba", "#84cdea", "#eaffff"], 21, "#ff77a8"), g: [[-42, 0], [42, 0], [-22, 18], [22, 18]] },
    { n: "NEONWÄCHTER", im: hull(124, 54, function (t) { return t < .18 ? .98 : t < .3 ? .5 : t < .62 ? .82 : t < .74 ? .98 : t < .88 ? .4 : .22; }, ["#14102a", "#2c2250", "#4a3a80", "#7a66b8", "#58f0e0"], 27, "#ff2fa0"), g: [[-42, 12], [42, 12], [-20, 18], [20, 18]], bm: [-42, 42] },
    { n: "SINGULARITÄT", im: hull(104, 66, function (t) { var u = Math.sqrt(Math.max(0, 1 - Math.pow(t * 2 - 1, 2))); return Math.max(.1, u * (Math.floor(t * 11) % 3 === 0 ? 1 : .84)); }, ["#1a0a08", "#46201a", "#8a4a24", "#d89a40", "#fff0b0"], 33, "#ff004d"), g: [[-38, -6], [38, -6], [-26, 16], [26, 16]] }], CARR = hull(66, 38, function (t) { return t < .2 ? .5 : t < .55 ? .98 : t < .75 ? .7 : .35; }, ["#0f2a2e", "#1f4c50", "#3a7a78", "#74b8a8", "#d0ffe0"], 41, "#ffec27");
  var PLC = [["#141a34", "#232c50", "#36426e", "#5a6898", "#8f9ec8"], ["#0a2226", "#143a3e", "#22585a", "#3f8680", "#86c8b0"], ["#24120e", "#40221a", "#643a28", "#96603c", "#d09a60"], ["#12253e", "#234264", "#3c6890", "#6c9ec4", "#c0e4f8"], ["#1c1236", "#30205a", "#4a3484", "#7058b0", "#50d8d0"], ["#1e1614", "#362a24", "#54463a", "#84705a", "#c8b088"]], PLS = {};
  function plat(w, k) { var id = w + "," + k; return PLS[id] || (PLS[id] = hull(118 - k * 14, 190, function (t) { return [.9, .7, 1, .8, .55, .95, .75][Math.floor(t * 6.99)]; }, PLC[w], 11 + k, w === 4 ? "#ff2fa0" : "#ffa300")); }
  var PLN = [PX.planet(44, ["#3a1240", "#7e2553", "#c2416a", "#ff7f6e", "#ffb87a", "#ffe0a8"], { band: 1, seed: 4 }), PX.planet(30, ["#0b2540", "#0f4a5e", "#148a86", "#4fd6a4", "#b8ffd0"], { seed: 6 }), PX.planet(16, ["#1d2b53", "#3d5a9a", "#7aa8d8", "#d8f0ff"], { seed: 2 }), PX.planet(50, ["#0a1c3a", "#1a4470", "#3a80b0", "#7cc4e4", "#c8f0ff"], { band: 1, seed: 9 })];
  /* Welten: Name, Himmel, Nebel, Planeten [Bild, x, y, Tempo], Bodenbild, Tonlage der Musik, Gefahr */
  var WORLD = [
    { n: "VIOLETTER NEBEL", s: ["#060620", "#0b0d38", "#151452", "#231a68"], b: ["#1d1b68", "#46238a", "#8a2f9a", "#ff77a8"], p: [0, 2], t: 0 },
    { n: "SMARAGDSTURM", s: ["#04121c", "#06222e", "#0a3844", "#0f5058"], b: ["#0c4a5a", "#128a80", "#4fd6a4"], p: [1, 0], g: clouds, t: 3, z: "bolt" },
    { n: "GLUTWELT", s: ["#1a0612", "#2e0a1e", "#4a1228", "#6e1f30"], b: null, p: [], g: lava, t: -2, z: "met" },
    { n: "EISRINGE", s: ["#040c20", "#081a38", "#0e2c54", "#17426e"], b: ["#12355e", "#1f5a88", "#3a8ab4"], p: [3, 2], g: ring, t: 5, z: "ice" },
    { n: "NEONSTADT", s: ["#07060f", "#0a0818", "#0e0a20", "#120c28"], b: null, p: [], g: city, t: 1, z: "gate" },
    { n: "SCHWARZES LOCH", s: ["#030208", "#080512", "#120816", "#200e16"], b: ["#1c0c20", "#3c1626", "#6e2c26"], p: [], hole: 1, t: -4, z: "well" }];
  var skies = [], grounds = [], stars = [], panel, GH = 256;
  function hs(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }
  /* Rauschen, senkrecht nahtlos (py = Zahl der Zellen auf GH Pixel) */
  function vn(x, y, py) { var a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, m = function (q) { return (q % py + py) % py; }; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var p0 = hs(a, m(b)), p1 = hs(a + 1, m(b)), p2 = hs(a, m(b + 1)), p3 = hs(a + 1, m(b + 1)); return (p0 + (p1 - p0) * f) * (1 - g) + (p2 + (p3 - p2) * f) * g; }
  function paint(f) { var c = PX.mk(F, GH), x = c.getContext("2d"), y, i, q, o; for (y = 0; y < GH; y++) for (i = 0; i < c.width; i = o) { q = f(i, y); for (o = i + 1; o < c.width && f(o, y) === q; o++); if (q) { x.fillStyle = q; x.fillRect(i, y, o - i, 1); } } return c; }
  function memo(f) { var k = -1, v; return paint(function (x, y) { if (k !== y * 4096 + x) { v = f(x, y); k = y * 4096 + x; } return v; }); }
  function dith(x, y) { return ((x + y * 2) % 4 + (x % 2) * .5) / 5; }
  function clouds() { return memo(function (x, y) { var v = vn(x / 42, y / 32, 8) * .6 + vn(x / 17 + 9, y / 16, 16) * .3 + vn(x / 7, y / 8, 32) * .1, l = (v - .56) * 14 + dith(x, y) * .9; return l < .6 ? "" : l < 1.5 ? "#0b3f48" : l < 2.4 ? "#10565a" : "#1a7470"; }); }
  function lava() { return memo(function (x, y) { var v = vn(x / 38, y / 32, 8) * .62 + vn(x / 15 + 4, y / 16, 16) * .38, e = Math.abs(v - .5), n = vn(x / 9 + 30, y / 8, 32) + dith(x, y) * .3; if (e < .012) return "#b04a20"; if (e < .026) return "#7c2418"; if (e < .05) return "#48141c"; return n > .92 ? "#38202c" : n > .5 ? "#26131f" : "#1b0d18"; }); }
  function ring() { var c = PX.mk(F, GH), x = c.getContext("2d"), i; for (i = 0; i < 95; i++) { var r = i < 70 ? 1 + hs(i, 2) * 2 : 3 + hs(i, 3) * 6, X = hs(i, 1) * F, Y = hs(i, 4) * GH, im = PX.rock(r, i < 70 ? ["#16365c", "#285a86", "#4480a8"] : ["#0e2648", "#1b4470", "#2f6c98", "#5698bc"], i); [-GH, 0, GH].forEach(function (d) { x.drawImage(im, Math.round(X - im.width / 2), Math.round(Y - im.height / 2 + d)); }); } return c; }
  function city() { var c = PX.mk(F, GH), x = c.getContext("2d"), bw = 32, bh = 32, a, b, i; x.fillStyle = "#0c0a1c"; x.fillRect(0, 0, F, GH);
    for (b = 0; b < GH / bh; b++) for (a = -1; a < F / bw + 1; a++) { var X = a * bw + 6, Y = b * bh + 5, n = hs(a, b), w = bw - 7, h = bh - 7, col = ["#161230", "#1b1638", "#121a34", "#221438"][Math.floor(n * 4)], neon = ["#8a2468", "#1c7a86", "#4a3a9a", "#8a5a24"][Math.floor(hs(b, a) * 4)];
      x.fillStyle = "#07060f"; x.fillRect(X + 2, Y + 3, w, h); x.fillStyle = col; x.fillRect(X, Y, w, h); x.fillStyle = "#2c2450"; x.fillRect(X, Y, w, 1); x.fillRect(X, Y, 1, h); if (n > .35) { x.fillStyle = neon; x.fillRect(X + 3, Y + 3, w - 6, 1); x.fillRect(X + 3, Y + h - 4, w - 6, 1); x.fillRect(X + 3, Y + 3, 1, h - 6); x.fillRect(X + w - 4, Y + 3, 1, h - 6); }
      if (n > .7) { PX.disc(x, X + w / 2, Y + h / 2, 5, "#0b0b1e"); PX.circle(x, X + w / 2, Y + h / 2, 5, neon); } else for (i = 0; i < 12; i++) if (hs(i + a * 9, b * 5) > .45) { x.fillStyle = hs(i, a + b) > .6 ? "#8a7434" : "#34306a"; x.fillRect(X + 6 + (i % 4) * 4, Y + 7 + Math.floor(i / 4) * 5, 2, 2); } } return c; }
  for (var i = 0; i < 110; i++) stars.push([Math.random(), Math.random(), PX.pick([.2, .2, .45, 1])]);
  var BIG = [0, 1].map(function (i) { return PX.rock(21, i ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 9 + 4); }), COIN = S(`
...a...
..a7a..
.a7a9a.
a7aaa94
.aaa94.
..a94..
...4...
`), walls = [];
  /* Wandstruktur der Tunnel und Tore, in den Farben der Welt */
  function wall(k) { return walls[k] || (walls[k] = paint(function (x, y) { var C = PLC[k], r = Math.floor(y / 16), X = x + (r % 2) * 11, a = Math.floor(X / 22), u = X % 22, v = y % 16, n = hs(a + k * 7, r); if (u === 0 || v === 0) return "#0b0b1e"; if (u === 1 || v === 1) return C[3]; if (u === 21 || v === 15) return C[0]; if (n > .8 && u > 6 && u < 16 && v > 5 && v < 11) return v % 2 ? C[0] : C[1]; if ((u === 3 || u === 19) && (v === 3 || v === 13)) return C[4]; return n > .5 ? C[2] : C[1]; })); }
  /* Weite Ansicht: mindestens 320 Spielpunkte hoch (min unten), das Feld bleibt höher als breit; höchstens 440 breit, so weit reicht die Bodenkarte */
  function lay() { side = V.w - 180 >= 236 ? Math.floor((V.w - Math.min(440, Math.max(330, Math.round(V.h * .85)), V.w - 180)) / 2) : 0; F = V.w - side * 2; H = V.h; ox = side; }
  function size() { lay(); skies = []; grounds = []; walls = []; panel = null; }
  function sky(k) { return skies[k] || (skies[k] = PX.sky(F, H, WORLD[k].s, WORLD[k].b)); }
  function ground(k) { return grounds[k] || (grounds[k] = WORLD[k].g()); }

  var p, shots, foes, orbs, drops, plats, wave, queue, qt, score0, hearts, bombs, wep, lvl, shield, safe, cd, mcd, mult, chain, chainT, kills, boss, gone, t, scroll, ban, banT, flash, sector, clearT, drag, dropN, born = [], haz, hzT, sp, spT, spM, drones, trail, slow, over2, star, twice, bolts, wipe, warp, alt, course, ran, clean, hint;
  /* Plattformen der Welt im Leerlauf vorbereiten, damit es im Spiel nicht hakt */
  function prep(k) { [0, 1, 2].forEach(function (i) { setTimeout(function () { EF.side(plat(k, i), 9); }, 700 + i * 260); }); }
  function reset() { lay(); EF.clear(); prep(0); p = { x: F / 2, y: H * .78, tx: F / 2, ty: H * .78, b: 0 }; shots = []; foes = []; orbs = []; drops = []; plats = []; wave = 0; queue = []; qt = 0; hearts = 3; bombs = 2; wep = 0; lvl = 1; shield = 0; safe = 1.5; cd = 0; mcd = 0; mult = 1; chain = 0; chainT = 0; kills = 0; boss = null; gone = false; t = 0; scroll = 0; flash = 0; sector = 0; clearT = 1.2; drag = null; dropN = 0; born = []; haz = []; hzT = 6; sp = -1; spT = 0; spM = 1; drones = 0; trail = []; slow = 0; over2 = 0; star = 0; twice = 0; bolts = []; wipe = false; warp = 0; alt = null; course = false; ran = 0; clean = true; hint = 0; tuneTo(0); banner("SEKTOR 1"); }
  function world() { return sector % 6; } function lap() { return Math.floor(sector / 6); } function gun() { return sp >= 0 ? sp : wep; }
  function banner(s, c) { ban = s; banT = 2.8; banner.c = c || "#ffec27"; }
  var spM0 = 16, WN = ["VULKAN", "LASER", "RAKETEN", "PLASMA", "BLITZ", "SÄGEN", "WELLE"], WC = ["#ffa300", "#29adff", "#ff004d", "#00e436", "#ffec27", "#c2c3c7", "#ff77a8"];
  function hsc() { return Math.sqrt(H / 240); } function hard() { return wave - 1; }
  function foe(k, x, y, o) { var D = { grunt: [GRUNT, 1, 8, 20], diver: [DIVER, 1, 8, 25], kami: [KAMI, 2, 8, 30], guns: [GUNS, 14, 12, 120], tur: [TUR, 6, 8, 60], gen: [GEN, 4, 6, 50], mine: [MINE, 3, 8, 25], rock: [null, 5, 13, 30], peb: [null, 1, 6, 15],
      spin: [SPIN, 6, 8, 60], snip: [SNIP, 5, 8, 80], shld: [SHLD, 8, 9, 90], layer: [LAYER, 11, 9, 100], split: [SPLIT, 6, 9, 50], half: [HALF, 2, 6, 25], cloak: [CLOAK, 5, 8, 80], carr: [CARR, 60, 20, 400], heal: [HEAL, 6, 8, 90], gold: [GOLD, 12, 10, 250], big: [null, 14, 19, 80], seek: [MINE, 4, 8, 40], ice: [null, 6, 10, 40], met: [METEOR, 5, 8, 40] }[k], f = Object.assign({ k: k, im: D[0], hp: Math.ceil(D[1] * (1 + hard() * (D[1] > 2 ? .07 : .03))), r: D[2], pts: D[3], x: x, y: y, t: 0, fl: 0, cd: rnd(1, 3), a: 0 }, o); if (k === "rock") { f.im = ROCK[Math.floor(Math.random() * 3)]; f.w = rnd(-1.6, 1.6); } if (k === "big") { f.im = PX.pick(BIG); f.w = rnd(-.7, .7); } if (k === "peb") { f.im = ROCK[3 + Math.floor(Math.random() * 3)]; f.w = rnd(-3, 3); } if (k === "ice") { f.im = ICE[Math.floor(Math.random() * 3)]; f.w = rnd(-1.2, 1.2); } if (k === "met") f.w = 5; if (k === "spin") f.w = 3.4; f.max = f.hp; born.push(f); return f; }
  function q(d, f) { queue.push([d, f]); }
  /* Wellen: jede Funktion legt Gegner mit Verzögerung in die Warteschlange */
  var W = {
    snake: function () { for (var s = 0; s < 2 + (hard() > 6); s++) (function (s) { var cx = F * (s % 2 ? .7 : .3), A = F * .22; for (var i = 0; i < 8; i++) q(i ? .24 : s ? 1.3 : .2, function () { foe("diver", cx, -12, { path: function (f) { f.x = cx + Math.sin(f.t * 1.9 + s * 3.1) * A; f.y = -12 + f.t * 52 * hsc(); } }); }); })(s); },
    block: function () { var n = F > 300 ? 8 : 6, rows = hard() > 5 ? 4 : 3; for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) (function (r, i) { var l = r % 2; q(i ? .13 : .5, function () { foe(r ? "grunt" : "kami", l ? -14 : F + 14, H * .5, { hx: F / 2 + (i - (n - 1) / 2) * Math.min(30, F / (n + 1)), hy: V.top + 22 + r * 18, st: 0, dive: 3 + Math.random() * 9, path: form }); }); })(r, i); },
    rocks: function () { var n = 11 + Math.min(12, hard()); for (var i = 0; i < n; i++) q(i ? .62 - Math.min(.25, hard() * .02) : .2, function () { foe("rock", rnd(14, F - 14), -18, { vx: rnd(-16, 16), vy: rnd(34, 62) * hsc() }); }); },
    guns: function () { var n = 2 + (hard() > 5); for (var i = 0; i < n; i++) (function (i) { q(i ? 1.1 : .3, function () { foe("guns", F * (i + 1) / (n + 1), -16, { cd: 1.4 + i * .5, path: function (f) { var y = V.top + 34 + (i % 2) * 24; f.y += (y - f.y) * .012; f.x = F * (i + 1) / (n + 1) + Math.sin(f.t * .9 + i * 2) * F * .12; } }); }); })(i); W.dash(4); },
    dash: function (n) { for (var i = 0; i < (n || 9); i++) q(i ? .75 : 1.2, function () { var x = rnd(14, F - 14); foe("kami", x, -12, { path: function (f, dt) { if (f.t < .7) f.y += 48 * dt; else { if (f.va == null) { f.va = Math.atan2(p.y - f.y, p.x - f.x); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 165 * hsc() * dt; f.y += Math.sin(f.va) * 165 * hsc() * dt; } } }); }); },
    base: function () { q(.2, function () { for (var k = 0; k < 2; k++) { var im = plat(world(), (wave + k) % 3), P = { im: im, x: F * (k ? .7 : .3), y: -im.height / 2 - k * 170 }; plats.push(P); [[-22, -64], [22, -64], [-30, -8], [30, -8], [0, -36], [-18, 48], [18, 48], [0, 20]].forEach(function (g, i) { foe(i === 4 || i === 7 ? "gen" : "tur", P.x + g[0], P.y + g[1], { on: P, gx: g[0], gy: g[1], cd: rnd(.6, 3) }); }); } }); for (var i = 0; i < 4; i++) q(2.4, function () { var l = Math.random() < .5; for (var j = 0; j < 3; j++) foe("grunt", l ? -12 - j * 18 : F + 12 + j * 18, V.top + 20 + j * 8, { path: function (f, dt) { f.x += (l ? 62 : -62) * dt; f.y += Math.sin(f.t * 3) * 14 * dt; } }); }); },
    mines: function () { for (var r = 0; r < 4; r++) (function (r) { q(r ? 1.5 : .3, function () { var n = Math.floor(F / 44), gap = Math.floor(Math.random() * n); for (var i = 0; i < n; i++) if (i !== gap) foe("mine", (i + .5) * F / n, -14 - (i % 2) * 14, { vx: 0, vy: 40 * hsc() }); }); })(r); W.dash(3); },
    spins: function () { var n = 4 + Math.min(3, Math.floor(hard() / 5)); for (var i = 0; i < n; i++) (function (i) { q(i ? .8 : .3, function () { var cx = F * (i % 2 ? .72 : .28), cy = V.top + 34 + (i % 3) * 26; foe("spin", cx, -12, { cd: 1.6 + i * .3, path: function (f, dt) { var k = Math.min(1, f.t / 1.6); f.x = cx + Math.sin(f.t * .8 + i) * F * .2 * k; f.y = -12 + (cy + 12) * k + Math.sin(f.t * 1.7 + i) * 12 * k; } }); }); })(i); W.dash(hard() > 4 ? 3 : 1); },
    snipers: function () { var n = 3 + Math.min(3, Math.floor(hard() / 6)); for (var i = 0; i < n; i++) (function (i) { q(i ? .7 : .3, function () { var X = F * (i + .5) / n; foe("snip", X, -14, { cd: 2 + i * .7, path: function (f, dt) { f.y += (V.top + 22 + (i % 2) * 16 - f.y) * dt * 1.6; if (f.cd > .9) f.x += PX.clamp(X + (p.x - F / 2) * .4 - f.x, -26 * dt, 26 * dt); if (f.cd < .5 && f.la == null) { f.la = aim(f); } } }); }); })(i); W.rocksFew(5); },
    rocksFew: function (n) { for (var i = 0; i < n; i++) q(1, function () { foe("rock", rnd(14, F - 14), -18, { vx: rnd(-16, 16), vy: rnd(40, 66) * hsc() }); }); },
    shields: function () { var n = 3 + Math.min(2, Math.floor(hard() / 8)); for (var r = 0; r < 2; r++) for (var i = 0; i < n; i++) (function (i, r) { q(i ? .25 : r ? 3.2 : .3, function () { var X = F * (i + .5) / n; foe("shld", X, -14, { sh: 10 + hard() * .4, cd: 2 + i * .35, path: function (f, dt) { f.y += (V.top + 30 + (r ? 0 : 34) + Math.sin(f.t + i) * 5 - f.y) * dt * 1.5; f.x = X + Math.sin(f.t * .7 + r * 2) * F * .07; } }); }); })(i, r); },
    layers: function () { for (var i = 0; i < 3 + (hard() > 9); i++) (function (i) { q(i ? 1.8 : .3, function () { var l = i % 2; foe("layer", l ? -16 : F + 16, V.top + 18 + i * 12, { d: l ? 1 : -1, n: 0, md: .7, path: function (f, dt) { f.x += f.d * 64 * dt; f.md -= dt; if (f.md < 0 && f.x > 12 && f.x < F - 12) { f.md = Math.max(.75, 1.15 - hard() * .02); foe("mine", f.x, f.y + 8, { vx: 0, vy: 44 * hsc() }); } if (f.d > 0 ? f.x > F + 20 : f.x < -20) { f.d *= -1; f.y += 14; if (++f.n > 5) f.y = H + 99; } } }); }); })(i); W.dash(4); },
    splits: function () { var n = 7 + Math.min(6, Math.floor(hard() / 3)); for (var i = 0; i < n; i++) (function (i) { q(i ? .8 : .3, function () { var X = rnd(28, F - 28); foe("split", X, -14, { path: function (f, dt) { f.y += 44 * hsc() * dt; f.x = X + Math.sin(f.t * 2 + i) * 18; } }); }); })(i); },
    cloaks: function () { var n = 4 + Math.min(4, Math.floor(hard() / 5)); for (var i = 0; i < n; i++) (function (i) { q(i ? .55 : .3, function () { foe("cloak", rnd(20, F - 20), V.top + 20 + (i % 3) * 24, { c: -i * .5, al: 0, path: function (f, dt) { f.c += dt; if (f.c > 3.6) { f.c = 0; f.x = PX.clamp(p.x + rnd(-70, 70), 16, F - 16); f.y = V.top + rnd(16, H * .34); f.sh1 = 0; } f.al = f.c < 0 ? 0 : f.c < .7 ? f.c / .7 : f.c < 2.7 ? 1 : Math.max(0, 1 - (f.c - 2.7) / .6); f.y += Math.sin(f.t * 3) * 8 * dt; if (f.c > 1.1 && !f.sh1) { f.sh1 = 1; for (var j = -1; j < 2; j++) shot(f.x, f.y + 5, aim(f) + j * .16, spd() * 1.1, 1); } } }); }); })(i); W.dash(3); },
    carrier: function () { for (var i = 0; i < 1 + (hard() > 17); i++) (function (i) { q(i ? 6 : .4, function () { foe("carr", F / 2, -24, { cd: 2, sp: 2.5, path: function (f, dt) { f.y += (V.top + 32 + i * 30 - f.y) * dt; f.x = F / 2 + Math.sin(f.t * .5 + i * 3) * F * .26; f.sp -= dt; if (f.sp < 0 && foes.length < 16) { f.sp = 3.6; for (var j = 0; j < 2; j++) foe("kami", f.x + (j ? 26 : -26), f.y + 8, { path: rush }); PX.fx("click"); } } }); }); })(i); if (hard() > 7) W.healers(2); W.dash(3); },
    healers: function (n) { for (var i = 0; i < n; i++) (function (i) { q(1, function () { foe("heal", i % 2 ? F + 12 : -12, V.top + 20, { path: function (f, dt) { var g = null; foes.forEach(function (o) { if (o.dead || o.k === "heal" || o.k === "gold" || o.on || !o.path || o.y < 0) return; if (!g || o.hp / o.max < g.hp / g.max) g = o; }); f.tg = g; var X = g ? g.x + (i % 2 ? 22 : -22) : F * (i % 2 ? .7 : .3), Y = g ? Math.max(V.top + 8, g.y - 20) : V.top + 24; f.x += PX.clamp(X - f.x, -70 * dt, 70 * dt); f.y += PX.clamp(Y - f.y, -50 * dt, 50 * dt); if (g && Math.hypot(g.x - f.x, g.y - f.y) < 60) g.hp = Math.min(g.max, g.hp + 2.5 * dt); else f.tg = null; } }); }); })(i); },
    icefall: function () { var n = 10 + Math.min(10, hard() / 2); for (var i = 0; i < n; i++) q(i ? .7 : .2, function () { foe("ice", rnd(14, F - 14), -16, { vx: rnd(-14, 14), vy: rnd(36, 58) * hsc() }); }); },
    gates: function () { for (var i = 0; i < 5; i++) q(i ? 2.3 : .3, function () { gate(); }); },
    /* Hindernisse zum Ausweichen */
    bigs: function (n) { for (var i = 0; i < (n || 4); i++) q(i ? 2.1 : .4, function () { foe("big", rnd(26, F - 26), -26, { vx: rnd(-14, 14), vy: rnd(30, 42) * hsc() }); }); },
    seeks: function (n) { for (var i = 0; i < (n || 5); i++) q(i ? 1.5 : .5, function () { foe("seek", rnd(16, F - 16), -12, { path: seek }); }); },
    comets: function (n) { for (var i = 0; i < (n || 6); i++) q(i ? 1.7 : .6, function () { haz.push({ k: "com", d: Math.random() < .5 ? 1 : -1, y: PX.clamp(p.y + rnd(-30, 24), V.top + 40, H - 22), t: 0 }); }); },
    mills: function (n) { for (var i = 0; i < (n || 3); i++) (function (i) { q(i ? 3.1 : .4, function () { haz.push({ k: "mill", x: F * (i % 2 ? rnd(.62, .74) : rnd(.26, .38)), y: V.top - 50, v: 38 * hsc(), r: Math.min(50, F * .19), a: rnd(0, 3), w: (i % 2 ? -1 : 1) * (1.15 + Math.min(.6, lap() * .2)), t: 0 }); }); })(i); },
    doors: function (n) { for (var i = 0; i < (n || 4); i++) q(i ? 2.6 : .4, function () { haz.push({ k: "door", x: F / 2 + rnd(-.22, .22) * F, y: V.top - 14, v: 44 * hsc(), o: rnd(0, 6), t: 0 }); }); },
    tunnel: function () { q(1.2, function () { haz.push({ k: "tun", t: 0, off: 0, len: 900 + Math.min(300, sector * 40), v: (62 + Math.min(18, sector * 2)) * hsc(), a: rnd(0, 6), b: rnd(0, 6), w: Math.max(33, 46 - sector * 1.6), c: 24, m: 300 }); }); },
    coins: function (n) { for (var i = 0; i < n; i++) (function (i) { q(i ? .5 : 1, function () { drops.push({ k: "*", x: F / 2 + Math.sin(i * .55) * F * .3, y: -8, t: 0, v: 60 * hsc() }); }); })(i); },
    gold: function () { q(1.5, function () { var l = Math.random() < .5, Y = V.top + 26; foe("gold", l ? -18 : F + 18, Y, { path: function (f, dt) { f.x += (l ? 52 : -52) * dt; f.y = Y + Math.sin(f.t * 2.4) * 14; } }); }); } };
  /* Suchermine: treibt auf das Schiff zu, blinkt in der Nähe und platzt dann */
  function seek(f, dt) { var a = aim(f), d = Math.hypot(p.x - f.x, p.y - f.y), v = f.arm ? 10 : 42 * hsc(); if (!f.arm && d < 46 && f.y > V.top) { f.arm = .75; PX.fx("click"); } f.x += Math.cos(a) * v * dt; f.y += (f.y < p.y ? Math.max(Math.sin(a) * v, 24) : 60) * dt; if (f.arm) { f.arm -= dt; if (f.arm <= 0) { f.dead = true; PX.boom(f.x + ox, f.y, 14); for (var i = 0; i < 8; i++) shot(f.x, f.y, i * .785, spd() * .8, 0); } } }
  /* Tunnel: u = Strecke seit dem Eingang; tc = Mitte, tw = halbe Breite der Fahrrinne (null = keine Wand auf dieser Höhe) */
  function tc(z, u) { return F / 2 + (Math.sin(u / 92 + z.a) * .62 + Math.sin(u / 49 + z.b) * .38) * F * .24 * Math.min(1, Math.max(0, u) / 130); }
  function tw(z, u) { return u < 0 || u > z.len ? null : z.w + Math.max(0, 1 - u / 120, 1 - (z.len - u) / 90) * (F / 2 + 12 - z.w); }
  function dw(z) { return 15 + (1 + Math.sin(z.t * 2.5 + z.o)) * 17; }
  /* Feste Wand an dieser Stelle? (hält eigene und fremde Schüsse auf) */
  function solid(x, y) { return haz.some(function (z) { if (z.k === "tun") { var w = tw(z, z.off - y); return w != null && Math.abs(x - tc(z, z.off - y)) > w; } return z.k === "door" && Math.abs(y - z.y) < 9 && Math.abs(x - z.x) > dw(z); }); }
  var COURSE = [["bigs:9", "rocksFew:14", "coins:22"], ["tunnel"], ["mills:5", "comets:7", "coins:22"], ["tunnel"], ["doors:7", "coins:26", "seeks:4"], ["tunnel"]],
    OBS = [["", "bigs", "comets:4", "seeks:4"], ["mills", "", "comets", "seeks"], ["", "mills", "seeks", "doors"], ["doors", "comets", "mills", "seeks"], ["", "mills", "comets", "bigs"], ["doors", "mills", "seeks", "comets"]];
  function rush(f, dt) { if (f.va == null) { f.va = aim(f); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 125 * hsc() * dt; f.y += Math.sin(f.va) * 125 * hsc() * dt; }
  function gate() { var l = null; haz.forEach(function (z) { if (z.k === "gate" && (!l || z.y < l.y)) l = z; }); if (l && l.y < V.top + 74) return; /* immer genug Abstand und erreichbare Lücke */
    haz.push({ k: "gate", y: V.top - 6, x: l ? PX.clamp(l.x + rnd(-80, 80), 44, F - 44) : rnd(44, F - 44), w: Math.max(27, 34 - lap() * 3), v: 46 * hsc(), o: rnd(0, 6), t: 0 }); }
  /* Vier Wellen je Welt (durch Komma getrennt = gleichzeitig), danach der Boss */
  var PLAN = [["snake", "block,gold", "spins", "guns,gold"], ["layers,gold", "base", "snake,spins", "mines,guns"], ["rocks,dash", "splits,gold", "base,snipers", "block,snipers"], ["icefall,gold", "shields", "carrier", "block,healers"], ["gates,snake", "cloaks,gold", "base,snipers", "gates,shields"], ["splits,spins", "cloaks,snipers,gold", "carrier,healers", "layers,shields"]];
  var ARG = { rocksFew: 4, dash: 5, healers: 2 };
  function form(f, dt) { if (f.st === 0) { var k = Math.min(1, f.t / 1.5), e = 1 - Math.pow(1 - k, 3), sx = f.x0 = f.x0 == null ? f.x : f.x0; f.x = sx + (f.hx - sx) * e; f.y = H * .5 + Math.sin(k * 3.14) * H * .12 + (f.hy - H * .5) * e; if (k === 1) f.st = 1; } else if (f.st === 1) { f.x = f.hx + Math.sin(t * 1.1) * 12; f.y = f.hy + Math.sin(t * 2 + f.hx * .05) * 2; f.dive -= dt; if (f.dive < 0) { f.st = 2; f.dx = f.x; f.dt = 0; f.dd = p.x > f.x ? 1 : -1; PX.fx("click"); } } else { f.dt += dt; f.y += (30 + f.dt * 95) * hsc() * dt; f.x += Math.cos(f.dt * 3.2) * f.dd * 80 * dt; if (f.y > H + 14) { f.y = -14; f.st = 3; } if (f.st === 3) { f.st = 1; f.dive = rnd(2, 6); } } }
  function nextWave() { wave++; if (wave % 5 === 0) { var k = (wave / 5 - 1) % 6, D = BOSS[k], n = wave / 5; boss = { D: D, k: k, x: F / 2, y: -40, hp: 170 + n * 160 + Math.max(0, n - 6) * 120, t: 0, fl: 0, cd: 2, sp: 0, dying: 0, beam: 0, mv: 0, wt: 1.2, wp: null }; boss.max = boss.hp; banner("WARNUNG!", "#ff004d"); PX.fx("warn"); return; } var L = PLAN[world()][(wave - 1) % 5].split(","); if (OBS[world()][(wave - 1) % 5]) L.push(OBS[world()][(wave - 1) % 5]); if (lap()) L.push("dash"); line(L); }
  function startCourse() { ran = wave; course = true; clean = true; banner("AUSWEICHEN!", "#7dffb0"); PX.fx("warn"); line(COURSE[world()]); }
  function line(L) {
    /* gleichzeitige Gruppen: jede Gruppe wird auf absolute Zeiten umgerechnet und einsortiert */
    var all = []; L.forEach(function (n, i) { var z = n.split(":"); n = z[0]; queue = []; W[n](z[1] ? +z[1] : ARG[n]); var at = i * 1.6; queue.forEach(function (e) { at += e[0]; all.push([at, e[1]]); }); }); all.sort(function (a, b) { return a[0] - b[0]; }); var z = 0; queue = all.map(function (e) { var d = e[0] - z; z = e[0]; return [d, e[1]]; }); }
  function shot(x, y, a, v, k) { if (orbs.length < 200) orbs.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: k || 0 }); }
  function aim(f) { return Math.atan2(p.y - f.y, p.x - f.x); } function spd() { return (69 + Math.min(50, hard() * 1.7)) * hsc(); }
  var BAG = ["P", "D", "S", "L", "P", "E", "B", "R", "T", "P", "H", "X", "V", "G", "S"];
  function put(k, x, y) { drops.push({ k: k, x: PX.clamp(x, 14, F - 14), y: y, t: 0 }); }
  function drop(x, y) { put(BAG[dropN++ % BAG.length], x, y); }
  var crateN = Math.floor(Math.random() * 4); function crate(x, y) { put(String(3 + crateN++ % 4), x, y); }
  /* ---------- Zwei Waffen im Gepäck ---------- */
  function held() { return sp >= 0 ? { g: sp, e: spT } : { g: wep, e: 0 }; }
  function equip(o) { if (o.g > 2) { sp = o.g; spT = o.e; } else { sp = -1; wep = o.g; } cd = Math.max(cd, .1); }
  function pick(g) { var e = g > 2 ? spM0 : 0; if (g !== gun()) { PX.fx("waffe"); alt = held(); if (!hint) hint = 5; } equip({ g: g, e: e }); }
  function swap() { if (gone) return; if (!alt) return PX.fx("bad"); var o = held(); equip(alt); alt = o; hint = Math.min(hint, .01) || .01; PX.fx("waffe"); PX.pop(WN[gun()], p.x + ox, p.y - 22, WC[gun()]); }
  function kill(f) { f.dead = true; kills++; chain++; chainT = 2.6; var m = Math.min(5, 1 + Math.floor(chain / 8)); if (m > mult) { PX.pop("x" + m + "!", p.x + ox, p.y - 24, "#7dffb0", 16); PX.fx("power"); } mult = m; var s = f.pts * mult * (twice > 0 ? 2 : 1); PX.add(s); if (f.pts >= 50) PX.pop("+" + s, f.x + ox, f.y); PX.boom(f.x + ox, f.y, f.r * 1.5, { g: 30, col: f.k === "rock" || f.k === "peb" || f.k === "big" ? ["#ffccaa", "#83769c", "#ab5236"] : ["#8a90ab", "#ff004d", "#ffec27"] });
    if (f.k === "big") for (var b = 0; b < 2; b++) foe("rock", f.x + (b ? 10 : -10), f.y, { vx: b ? rnd(20, 40) : rnd(-40, -20), vy: f.vy * 1.15 }); if (f.k === "rock") for (var i = 0; i < 2; i++) foe("peb", f.x + (i ? 6 : -6), f.y, { vx: i ? rnd(18, 42) : rnd(-42, -18), vy: f.vy * 1.1 }); if (f.k === "mine") for (i = 0; i < 6; i++) if (hard() > 4) shot(f.x, f.y, i * 1.047, spd() * .7, 1); if (f.k === "split") for (i = 0; i < 2; i++) foe("half", f.x + (i ? 7 : -7), f.y, { vx: i ? 95 : -95, vy: -20, path: function (f, dt) { var a = aim(f), v = 62 * hsc(); f.vx += (Math.cos(a) * v - f.vx) * dt * 1.6; f.vy += (Math.sin(a) * v - f.vy) * dt * 1.6; if (f.t > 6) f.vy = 90; f.x += f.vx * dt; f.y += f.vy * dt; } });
    if (f.k === "ice") for (i = 0; i < 5; i++) shot(f.x, f.y, i * 1.257 + f.x, spd() * .62, 3); if (f.k === "gold" || f.k === "carr") crate(f.x, f.y); if (f.k === "carr") { drop(f.x + 20, f.y); PX.boom(f.x + ox, f.y, 26); }
    if (kills % (10 + lvl * 2) === 0) drop(f.x, f.y); }
  /* Schaden an einem Gegner. thru = durchdringt Schilde (Laser, Blitz) */
  function hurt(f, d, thru) { if (f.al != null && f.al < .3) return; if (f.sh > 0 && !thru) { f.sh -= d; f.sf = .08; if (f.sh <= 0) { PX.fx("boom"); PX.spark(f.x + ox, f.y + 10, 14, ["#fff", "#7dffb0", "#00e436"], 90); } return; } f.hp -= d; f.fl = .05; if (f.hp <= 0) kill(f); else PX.fx("hit"); }
  function splash(x, y, r, d) { foes.forEach(function (f) { if (!f.dead && f.y > -6 && Math.hypot(f.x - x, f.y - y) < r + f.r) hurt(f, d); }); orbs.forEach(function (o) { if (Math.hypot(o.x - x, o.y - y) < r) { o.dead = 1; PX.spark(o.x + ox, o.y, 1, ["#fff", "#7dffb0"], 30); } }); }
  function hit() { if (safe > 0 || star > 0 || gone) return; clean = false; if (shield > 0) { shield--; safe = .9; PX.fx("hit"); PX.shake(3); PX.spark(p.x + ox, p.y, 24, ["#fff", "#8fd4ff", "#29adff"], 120); return; } hearts--; chain = 0; mult = 1; lvl = Math.max(1, lvl - 1); safe = 2.2; wipe = true; if (drones) { drones--; PX.boom(p.x + ox + 16, p.y, 8); } PX.fx("hurt"); PX.shake(7); PX.boom(p.x + ox, p.y, 16, { col: ["#fff1e8", "#29adff", "#8a90ab"] }); if (hearts <= 0) { gone = true; for (var i = 0; i < 5; i++) PX.boom(p.x + ox + rnd(-14, 14), p.y + rnd(-12, 12), rnd(12, 28), { col: ["#29adff", "#8a90ab"] }); PX.over(); } }
  function bomb() { if (bombs <= 0 || gone) { PX.fx("bad"); return; } bombs--; flash = .5; safe = Math.max(safe, 1.2); PX.shake(7); PX.fx("big"); orbs.forEach(function (o) { PX.spark(o.x + ox, o.y, 2, ["#fff", "#ffec27"], 40); PX.add(1); }); orbs = []; haz = haz.filter(function (z) { return z.k === "tun" || z.k === "bolt" || z.k === "met"; }); foes.slice().forEach(function (f) { if (f.y > -10 && !f.dead) { f.sh = 0; f.hp -= 15; f.fl = .1; if (f.hp <= 0) kill(f); } }); if (boss && !boss.dying) hurtBoss(45); for (var i = 0; i < 7; i++) PX.boom(ox + rnd(20, F - 20), rnd(V.top, H * .7), rnd(16, 30)); }
  function hurtBoss(d) { if (boss.y < 10 || boss.wp) return; boss.hp -= d; boss.fl = .04; if (boss.hp <= 0 && !boss.dying) { boss.dying = .001; orbs = []; PX.fx("win"); banner("BESIEGT!", "#7dffb0"); } }
  function zap() { var m = 3 + Math.floor(lvl / 2), pts = [[p.x, p.y - 10]], used = [], d = (2.2 + lvl * .25) * spM; while (m--) { var q = pts[pts.length - 1], b = null, bd = used.length ? 78 : H * .75; foes.forEach(function (f) { if (f.dead || f.y < V.top - 8 || used.indexOf(f) >= 0 || f.al != null && f.al < .3 || !used.length && f.y > p.y) return; var e = Math.hypot(f.x - q[0], f.y - q[1]); if (e < bd) { bd = e; b = f; } }); if (!b && boss && !boss.dying && used.indexOf(boss) < 0 && boss.y > 10) b = boss; if (!b) break; used.push(b); pts.push([b.x, b.y]); if (b === boss) hurtBoss(d * 2.6); else hurt(b, d, true); PX.spark(b.x + ox, b.y, 2, ["#fff", "#ffec27"], 70, { t: .2 }); } if (pts.length < 2) pts.push([p.x + rnd(-14, 14), p.y - rnd(40, 60)]); bolts.push({ p: pts, t: .09 }); }
  function special() { var x = p.x, y = p.y - 10, up = 1 + (lvl - 1) * .14, i; if (sp === 3) { cd = .3; for (i = 0; i < (lvl > 3 ? 2 : 1); i++) shots.push({ k: 3, x: x + (lvl > 3 ? i * 16 - 8 : 0), y: y, vx: 0, vy: -250, d: 6 * up, r: 6 }); PX.fx("plasma"); } else if (sp === 4) { cd = .13; zap(); PX.fx("blitz"); } else if (sp === 5) { cd = .36; for (i = 0; i < (lvl > 2 ? 3 : 2); i++) shots.push({ k: 5, x: x, y: y, vx: (i - (lvl > 2 ? 1 : .5)) * 110, vy: -360, d: 1.7 * up, r: 7, hit: [], tk: .1, t: 0 }); PX.fx("saegen"); } else { cd = .19; shots.push({ k: 6, x: x, y: y, vx: 0, vy: -300, d: 2.4 * up, r: 7, hit: [], t: 0 }); PX.fx("welle"); } }
  function fire() { var x = p.x, y = p.y - 9, i, n; EF.lvl = lvl; EF.pan = PX.clamp(p.x / F * 2 - 1, -1, 1) * .3; if (sp >= 0) special(); else if (wep === 1) { cd = .15; n = lvl < 2 ? 1 : lvl < 4 ? 2 : 3; for (i = 0; i < n; i++) shots.push({ k: 1, x: x + (i - (n - 1) / 2) * 9, y: y, vx: 0, vy: -470, d: 2 + (lvl > 2 ? .6 : 0), r: 3, hit: [] }); PX.fx("laser"); } else { var A = wep === 0 ? [[0, 0], [0, .1], [0, .1, .22], [0, .09, .2, .34], [0, .08, .18, .3, .44]][lvl - 1] : [0]; cd = .115; A.forEach(function (a, k) { (k && a ? [-a, a] : [-1, 1]).forEach(function (z, j) { shots.push({ k: 0, x: x + (k && a ? (j ? 4 : -4) : z * 3), y: y, vx: k && a ? Math.sin(z) * 400 : 0, vy: -400, d: 1, r: 2 }); }); }); PX.fx("vulkan"); }
    for (i = 0; i < drones; i++) { var o = dpos(i); shots.push({ k: 0, x: o[0], y: o[1] - 5, vx: 0, vy: -400, d: .8, r: 2 }); } if (over2 > 0) cd *= .55; }
  function dpos(i) { var o = trail[Math.min(trail.length - 1, 10)] || [p.x, p.y]; return [o[0] + (i ? 19 : -19), o[1] + 5 + Math.sin(t * 4 + i * 3) * 2]; }
  /* Schüsse der kleinen Maschinen */
  function foeFire(f) { var j, a; if (f.k === "guns") { f.cd = Math.max(.9, 1.8 - hard() * .035); for (j = -1; j < 2; j++) shot(f.x, f.y + 10, aim(f) + j * .28, spd(), 2); PX.fx("gegner"); } else if (f.k === "tur") { f.cd = Math.max(1.3, 2.7 - hard() * .05); shot(f.x, f.y, aim(f), spd(), 0); }
    else if (f.k === "spin") { f.cd = Math.max(1.6, 3 - hard() * .035); for (j = 0; j < 5; j++) shot(f.x, f.y, f.a + j * 1.257, spd() * .72, 3); PX.fx("click"); } else if (f.k === "snip") { a = f.la == null ? aim(f) : f.la; f.la = null; f.cd = Math.max(1.9, 3 - hard() * .035); shot(f.x, f.y + 8, a, spd() * 2, 0); PX.fx("gegner"); }
    else if (f.k === "shld") { f.cd = Math.max(1.8, 2.8 - hard() * .03); for (j = 0; j < 2; j++) shot(f.x + j * 12 - 6, f.y + 8, aim(f), spd() * .95, 1); } else if (f.k === "carr") { f.cd = 1.7; for (j = -2; j < 3; j++) shot(f.x, f.y + 14, aim(f) + j * .24, spd() * .9, 2); PX.fx("gegner"); }
    else if ((f.k === "grunt" || f.k === "diver") && Math.random() < .33 + Math.min(.37, hard() * .03)) { f.cd = rnd(1.8, 3.6); shot(f.x, f.y + 5, aim(f), spd(), 1); } else f.cd = 1.2; }
  /* Gefahren der Welten */
  function hazard(dt) { var z = WORLD[world()].z; if (z && !(boss && boss.dying) && warp <= 0 && !course) { hzT -= dt; if (hzT < 0) { hzT = ({ bolt: 3.4, met: 2.2, ice: 4.2, gate: 9, well: 10 }[z] - Math.min(1, lap() * .5)) * rnd(.8, 1.2) * (boss ? 1.7 : 1);
        if (z === "bolt") { for (var i = 0; i < 1 + (Math.random() < .35); i++) haz.push({ k: "bolt", x: i ? rnd(12, F - 12) : PX.clamp(p.x + rnd(-30, 30), 10, F - 10), t: 0, s: Math.random() * 99 }); } else if (z === "met") haz.push({ k: "met", x: PX.clamp(p.x + rnd(-60, 60), 12, F - 12), t: 0 }); else if (z === "ice") foe("ice", rnd(14, F - 14), -16, { vx: rnd(-14, 14), vy: 48 * hsc() }); else if (z === "gate") { if (!boss) gate(); } else haz.push({ k: "well", x: rnd(40, F - 40), y: H * rnd(.36, .56), t: 0 }); } }
    haz = haz.filter(function (z) { var o = z.t; z.t += dt; if (z.k === "bolt") { if (o < .95 && z.t >= .95) { PX.fx("donner"); EF.lights.push({ x: z.x + ox, y: H * .5, r: 120, i0: 2.4, i: 2.4, t: 0, l: .35, c: [.4, 1, .75] }); PX.shake(4); } if (z.t > .95 && z.t < 1.15 && Math.abs(p.x - z.x) < 9) hit(); return z.t < 1.25; } if (z.k === "met") { if (z.t > .75) { foe("met", z.x, -14, { vx: rnd(-14, 14), vy: 175 * hsc() }); return false; } return true; }
      if (z.k === "gate") { z.y += z.v * dt; z.gx = PX.clamp(z.x + Math.sin(z.t * .8 + z.o) * 22, z.w + 6, F - z.w - 6); if (Math.abs(p.y - z.y) < 6 && Math.abs(p.x - z.gx) > z.w - 5) hit(); return z.y < H + 10; }
      if (z.k === "tun") { z.off += z.v * dt; var u = z.off - p.y, w = tw(z, u); if (w != null && p.y > 0) { var m = tc(z, u), e = p.x - m; if (Math.abs(e) > w - 6) { hit(); p.x = m + (e > 0 ? 1 : -1) * (w - 7); if (Math.abs(p.tx - m) > w) p.tx = p.x; } }
        while (z.off + 8 > z.c && z.c < z.len) { drops.push({ k: "*", x: tc(z, z.c), y: z.off - z.c, t: 0, v: z.v }); z.c += 27; } if (z.off > z.m && z.m < z.len - 120) { foe("mine", tc(z, z.m) + rnd(-.5, .5) * z.w, z.off - z.m - 12, { vx: 0, vy: z.v }); z.m += rnd(190, 260); } return z.off < z.len + H + 10; }
      if (z.k === "mill") { z.y += z.v * dt; z.a += z.w * dt; var cx = Math.cos(z.a), cy = Math.sin(z.a), X0 = p.x - z.x, Y0 = p.y - z.y, l = PX.clamp(X0 * cx + Y0 * cy, -z.r, z.r); if (Math.hypot(X0 - cx * l, Y0 - cy * l) < 6 || Math.hypot(X0, Y0) < 12) hit(); return z.y < H + z.r + 6; }
      if (z.k === "door") { z.y += z.v * dt; var h = dw(z); if (Math.abs(p.y - z.y) < 14 && Math.abs(p.x - z.x) > h - 5) { hit(); } return z.y < H + 14; }
      if (z.k === "com") { if (o < .9 && z.t >= .9) PX.fx("gegner"); if (z.t < .9) return true; var s = z.d > 0 ? -14 : F + 14; z.x = s + z.d * (z.t - .9) * 250 * hsc(); var yy = z.yy = z.y + (z.t - .9) * 16; PX.spark(z.x + ox - z.d * 5, yy, 1, ["#fff", "#8fd4ff", "#29adff", "#2b2a6b"], 18, { vx: -z.d * 60, t: .5, z: 2 }); if (Math.hypot(p.x - z.x, p.y - yy) < 11) hit(); return z.x > -30 && z.x < F + 30; }
      var k = Math.min(1, z.t, 7 - z.t), dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) + 1, g = Math.min(52, 4200 / d) * k * dt; if (star <= 0) { p.x += dx / d * g; p.y += dy / d * g; p.tx += dx / d * g; p.ty += dy / d * g; } if (d < 12 && k > .5) hit(); orbs.forEach(function (o) { var X = z.x - o.x, Y = z.y - o.y, e = Math.hypot(X, Y) + 1; if (e < 8 && k > .5) { o.dead = 1; return; } if (e < 90) { o.vx += X / e * 90 * k * dt; o.vy += Y / e * 90 * k * dt; } }); if (Math.random() < .4) { var a = Math.random() * 6.28; PX.spark(z.x + ox + Math.cos(a) * 30, z.y + Math.sin(a) * 30, 1, ["#ffa300", "#ff004d", "#5a1630"], 4, { vx: -Math.cos(a) * 55 - Math.sin(a) * 30, vy: -Math.sin(a) * 55 + Math.cos(a) * 30, t: .6 }); } return z.t < 7; }); }
  function step(dt) { var rdt = dt; t += dt; EF.tick(dt); slow = Math.max(0, slow - dt); over2 = Math.max(0, over2 - dt); star = Math.max(0, star - dt); twice = Math.max(0, twice - dt); warp = Math.max(0, warp - dt); hint = hint > .01 ? Math.max(.01, hint - dt) : hint; if (sp >= 0 && (foes.length || boss)) { spT -= dt; if (spT <= 0) { sp = -1; if (alt) { equip(alt); alt = null; } PX.fx("click"); PX.pop(WN[gun()], p.x + ox, p.y - 22, "#8fd4ff"); } } bolts = bolts.filter(function (b) { return (b.t -= dt) > 0; }); safe = Math.max(0, safe - dt); cd -= dt; mcd -= dt; banT -= dt; flash = Math.max(0, flash - dt); scroll += dt * ((boss ? 14 : 34) + warp * 260); chainT -= dt; if (chainT < 0 && chain) { chain = 0; mult = 1; }
    var kx = (on.right ? 1 : 0) - (on.left ? 1 : 0), ky = (on.down ? 1 : 0) - (on.up ? 1 : 0), ax = p.x, i; if (kx || ky) { var z = kx && ky ? .72 : 1; p.x += kx * 165 * z * dt; p.y += ky * 165 * z * dt; p.tx = p.x; p.ty = p.y; } else { var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), m = 330 * hsc() * dt; if (d > m) { dx *= m / d; dy *= m / d; } p.x += dx; p.y += dy; }
    p.x = PX.clamp(p.x, 9, F - 9); p.y = PX.clamp(p.y, V.top + 20, H - 14); trail.unshift([p.x, p.y]); if (trail.length > 12) trail.pop(); if (star > 0) PX.spark(p.x + ox + rnd(-8, 8), p.y + rnd(-6, 8), 1, [PX.pick(PX.STARC)], 30, { t: .4 }); p.b += (PX.clamp((p.x - ax) / dt / 120, -1, 1) - p.b) * Math.min(1, dt * 10);
    PX.spark(p.x + ox + rnd(-1, 1), p.y + 9, Math.random() < .6 ? 1 : 0, ["#fff1e8", "#ffec27", "#ffa300", "#ff004d"], 14, { vy: 70, t: .3 });
    if (cd <= 0) fire(); if (sp < 0 && wep === 2 && mcd <= 0) { mcd = over2 > 0 ? .36 : .62; for (i = 0; i < Math.min(5, lvl + 1); i++) shots.push({ k: 2, x: p.x + (i % 2 ? 7 : -7), y: p.y, a: -1.57 + (i - lvl / 2) * .5, d: 3, r: 4, t: 2.2 }); PX.fx("rakete"); }
    dt *= slow > 0 ? .42 : 1; foes = foes.concat(born); born = [];
    if (queue.length) { qt += dt; while (queue.length && qt >= queue[0][0]) { qt -= queue[0][0]; queue.shift()[1](); } clearT = .9; } else if (course && haz.length) { clearT = .9; } else if (!foes.length && !boss) { clearT -= dt; if (clearT < 0) { qt = 0; clearT = .9; if (course) { course = false; if (clean) { var bo = 500 * (1 + sector); PX.add(bo); PX.pop("FEHLERFREI +" + bo, F / 2 + ox, H * .5, "#ffec27"); drop(F / 2, V.top + 20); PX.fx("win"); clearT = 2; return; } } if (wave % 5 === 2 && ran !== wave) startCourse(); else nextWave(); } }
    hazard(dt); foes = foes.concat(born); born = [];
    plats = plats.filter(function (P) { P.y += 34 * hsc() * dt; return P.y - P.im.height / 2 < H; });
    foes = foes.filter(function (f) { if (f.dead) return false; f.t += dt; f.fl -= dt; if (f.w) f.a += f.w * dt; if (f.on) { f.x = f.on.x + f.gx; f.y = f.on.y + f.gy; } else if (f.path) f.path(f, dt); else { if (f.k === "met") PX.spark(f.x + ox, f.y - 6, Math.random() < .7 ? 1 : 0, ["#fff1e8", "#ffa300", "#ff004d", "#5a1630"], 16, { t: .4, z: 2 }); f.x += f.vx * dt; f.y += f.vy * dt; if (f.x < f.r && f.vx < 0 || f.x > F - f.r && f.vx > 0) f.vx *= -1; }
      f.cd -= dt; var vis = f.y > V.top - 6 && f.y < H * .72; if (f.cd < 0 && vis) foeFire(f);
      if (!f.on && Math.hypot(f.x - p.x, f.y - p.y) < f.r + 4 && !gone && !(f.al != null && f.al < .5)) { if (star > 0) { f.sh = 0; f.hp -= 60 * rdt * (f.hp > 12 ? 1 : 20); f.fl = .05; if (f.hp <= 0) kill(f); } else if (safe <= 0) { hit(); f.hp -= 6; if (f.hp <= 0) kill(f); } } return !f.dead && f.y < H + 24 && f.x > -90 && f.x < F + 90; }); foes = foes.concat(born); born = []; f0();
    if (gone) return; if (boss) bossStep(dt); if (gone) return;
    dt = rdt;
    shots = shots.filter(function (s) { if (s.k === 5) { s.t += dt; s.vy += 560 * dt; if (s.t > .7) s.vx += (p.x - s.x) * dt * 6; if ((s.tk -= dt) < 0) { s.tk = .11; s.hit = []; } if (s.t > .7 && s.y > p.y - 4) return false; } if (s.k === 6) { s.t += dt; s.r = Math.min(24, 7 + s.t * 34); } if (s.k === 2) { s.t -= dt; var b = null, bd = 1e9; foes.forEach(function (f) { if (f.dead || f.y < 0) return; var d = Math.hypot(f.x - s.x, f.y - s.y); if (d < bd) { bd = d; b = f; } }); if (boss && !boss.dying) b = b || boss; if (b) { var w = Math.atan2(b.y - s.y, b.x - s.x); s.a += Math.atan2(Math.sin(w - s.a), Math.cos(w - s.a)) * Math.min(1, dt * 8); } s.x += Math.cos(s.a) * 250 * dt; s.y += Math.sin(s.a) * 250 * dt; if (Math.random() < .5) PX.spark(s.x + ox, s.y, 1, ["#fff1e8", "#ffa300", "#5f574f"], 10, { t: .3 }); if (s.t < 0) return false; } else { s.x += s.vx * dt; s.y += s.vy * dt; }
      if (s.y < V.top - 22 || s.x < -10 || s.x > F + 10 || s.y > H + 10) return false; if (solid(s.x, s.y)) { PX.spark(s.x + ox, s.y, 2, ["#fff", WC[s.k]], 40, { t: .2 }); return false; } for (var i = 0; i < foes.length; i++) { var f = foes[i]; if (f.dead || s.hit && s.hit.indexOf(f) >= 0) continue; if (Math.abs(f.x - s.x) < f.r + s.r && Math.abs(f.y - s.y) < f.r + (s.k === 1 ? 8 : 4)) { if (f.al != null && f.al < .3) continue; PX.spark(f.r > 15 || s.r < 6 ? s.x + ox : f.x + ox, s.y - 3, 2, ["#fff", WC[s.k]], 50, { t: .2 }); var bl = f.sh > 0; hurt(f, s.d, s.k === 1); if (s.k === 3) { PX.boom(s.x + ox, s.y, 13, { col: ["#7dffb0", "#00e436"] }); splash(s.x, s.y, 30, s.d * .7); return false; } if (s.k === 6 && bl) return false; if (s.hit) { s.hit.push(f); continue; } if (s.k === 2) PX.boom(s.x + ox, s.y, 6); return false; } }
      if (boss && !boss.dying && Math.abs(s.x - boss.x) < boss.D.im.width * .42 && s.y < boss.y + 16 && s.y > boss.y - 30) { hurtBoss(s.d * (s.k === 5 ? 4 : s.k === 6 ? 2 : s.k === 3 ? 2.4 : 1)); if (s.k === 3) { PX.boom(s.x + ox, s.y, 11, { col: ["#7dffb0", "#00e436"] }); splash(s.x, s.y, 30, 0); } PX.spark(s.x + ox, s.y, 3, ["#fff", WC[s.k]], 70, { t: .25 }); return false; } return true; });
    var od = dt * (slow > 0 ? .42 : 1); orbs = orbs.filter(function (o) { if (o.dead || solid(o.x, o.y)) return false; if (o.hold) { o.hold -= od; if (o.hold <= 0) { o.hold = 0; var a = aim(o); o.vx = Math.cos(a) * o.v2; o.vy = Math.sin(a) * o.v2; } else { o.vx *= 1 - od * 2.2; o.vy *= 1 - od * 2.2; } } o.x += o.vx * od; o.y += o.vy * od; if (Math.hypot(o.x - p.x, o.y - p.y) < 5) { if (safe <= 0) { hit(); return false; } } return o.x > -8 && o.x < F + 8 && o.y > -12 && o.y < H + 8; }); if (wipe) { wipe = false; orbs = orbs.filter(function (o) { return Math.hypot(o.x - p.x, o.y - p.y) > 70; }); }
    drops = drops.filter(function (o) { o.t += dt; var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < 44) { o.x += (p.x - o.x) * dt * 7; o.y += (p.y - o.y) * dt * 7; } else if (o.v) o.y += o.v * dt; else { o.y += 30 * hsc() * dt; o.x += Math.sin(o.t * 2) * 14 * dt; } if (d < 15) { take(o.k); return false; } return o.y < H + 12; }); }
  function f0() { if (star > 0 && boss && !boss.dying && Math.abs(p.x - boss.x) < boss.D.im.width * .4 && Math.abs(p.y - boss.y) < 26) hurtBoss(.5); }
  PX.STARC = ["#ff004d", "#ffa300", "#ffec27", "#00e436", "#29adff", "#ff77a8"];
  function take(k) { var s; if (k === "*") { PX.add(15 * mult); PX.fx("coin"); PX.spark(p.x + ox, p.y - 6, 4, ["#fff", "#ffec27"], 50, { t: .25 }); return; } if (+k) { pick(+k); s = WN[sp] + "!"; PX.add(75); PX.pop("FUNDWAFFE", p.x + ox, p.y - 36, WC[sp]); } else if (k === "D") { if (drones > 1) PX.add(150); drones = Math.min(2, drones + 1); s = "BEGLEITER"; } else if (k === "T") { slow = 6; s = "ZEITLUPE"; } else if (k === "E") { over2 = 8; s = "TURBOFEUER"; } else if (k === "G") { star = 6; s = "UNVERWUNDBAR"; } else if (k === "X") { twice = 14; s = "DOPPELTE PUNKTE"; } else if (k === "H") { hearts = Math.min(5, hearts + 1); s = "REPARIERT"; } else if (k === "S") { shield = Math.min(3, shield + 1); s = "SCHILD"; } else if (k === "B") { bombs = Math.min(5, bombs + 1); s = "BOMBE"; } else { if (k !== "P") pick("VLR".indexOf(k)); if (lvl === 5) PX.add(100); lvl = Math.min(5, lvl + 1); s = WN[gun()] + " " + lvl; } PX.add(25); PX.fx("power"); PX.pop(s, p.x + ox, p.y - 22, "#7dffb0"); PX.spark(p.x + ox, p.y, 16, ["#fff", "#ffec27", "#7dffb0"], 90); }
  function newBoss(b, ph, half, v, g) { var k, n, a;
    if (b.k === 3) { if (ph === 0) { b.cd = half ? 1.35 : 1.7; n = Math.ceil(F / 17); var gap = PX.clamp(p.x + rnd(-70, 70), 26, F - 26); for (k = 0; k <= n; k++) { var X = k * F / n; if (Math.abs(X - gap) > 25) { shot(X, b.y + 6, 1.571, v * .8, 3); } } } else if (ph === 1) { b.cd = half ? .7 : .95; k = g[b.sp % 2]; a = Math.atan2(p.y - b.y - k[1], p.x - b.x - k[0]); for (n = -2; n < 3; n++) shot(b.x + k[0], b.y + k[1], a + n * .2, v * (1.15 - Math.abs(n) * .1), 0); } else { b.cd = 1.3; if (foes.length < 6) for (k = 0; k < 2; k++) foe("ice", b.x + (k ? 40 : -40), b.y + 10, { vx: k ? rnd(10, 50) : rnd(-50, -10), vy: 52 * hsc() }); } }
    else if (b.k === 4) { if (ph === 1) { b.cd = half ? .9 : 1.2; n = half ? 16 : 13; for (k = 0; k < n; k++) shot(b.x, b.y + 8, k / n * 6.283 + b.sp * .2, v * (k % 2 ? .75 : 1), k % 2 ? 2 : 1); } else { b.cd = half ? .15 : .2; for (k = 0; k < 2; k++) shot(b.x + g[k][0], b.y + g[k][1], 1.571 + Math.sin(b.sp * .33) * .8 * (k ? 1 : -1), v, k ? 0 : 3); } }
    else { if (ph === 0) { b.cd = half ? .15 : .19; for (k = 0; k < 3; k++) shot(b.x, b.y + 4, b.sp * .27 + k * 2.094, v * .8, k); } else if (ph === 1) { b.cd = half ? 1.1 : 1.5; n = 9; for (k = 0; k < n; k++) { shot(b.x, b.y, .35 + k / (n - 1) * 2.44, v * 1.5, 1); var o = orbs[orbs.length - 1]; if (o) { o.hold = .75 + k * .09; o.v2 = v * 1.25; } } } else { b.cd = 1.2; if (!haz.length && half) haz.push({ k: "well", x: rnd(40, F - 40), y: H * .55, t: 0 }); if (foes.length < 5) for (k = 0; k < 2; k++) foe("kami", b.x + (k ? 40 : -40), b.y + 10, { path: rush }); } } }
  function bossStep(dt) { var b = boss, half = b.hp < b.max / 2, rage = b.hp < b.max / 4; b.t += dt; b.fl -= dt; if (b.dying) { b.dying += dt; b.y += 6 * dt; if (Math.random() < .12) PX.boom(b.x + ox + rnd(-48, 48), b.y + rnd(-24, 24), rnd(8, 20), { col: ["#8a90ab", "#ffec27"] }); if (b.dying > 1.9) { for (var i = 0; i < 9; i++) PX.boom(b.x + ox + rnd(-50, 50), b.y + rnd(-24, 24), rnd(18, 36), { col: ["#8a90ab", "#ff004d", "#ffec27"] }); flash = .5; var s = (1000 + 500 * sector) * (twice > 0 ? 2 : 1); PX.add(s); PX.pop("+" + s, b.x + ox, b.y, "#7dffb0", 16); drops.push({ k: "H", x: b.x - 24, y: b.y, t: 0 }, { k: "P", x: b.x, y: b.y, t: 0 }, { k: "B", x: b.x + 24, y: b.y, t: 0 }); boss = null; sector++; haz = []; hzT = 5; warp = 2.4; crate(F / 2, V.top + 20); clearT = 3.4; tuneTo(WORLD[world()].t); prep(world()); PX.fx("power"); banner("SEKTOR " + (sector + 1)); } return; }
    b.y += (V.top + 44 - b.y) * dt * 1.2; var A = Math.max(0, F / 2 - b.D.im.width * .5);
    /* b.mv = Stelle der Pendelbewegung (läuft stetig weiter, auch wenn sich das Tempo ändert). Ab halber Energie warpt der Boss ab und zu auf eine andere Seite: wp.t < .45 verschwinden, danach am markierten Ort auftauchen */
    if (b.wp) { b.wp.t += dt; b.x = b.wp.t < .45 ? b.wp.a : b.wp.b; if (b.wp.t < 1) return; b.wp = null; b.cd = Math.max(b.cd, .45); }
    if (half && !b.beam && b.t > 2.2) { b.wt -= dt; if (b.wt < 0) { b.wt = rnd(rage ? 4.5 : 6, 9); var m0 = Math.sin(b.mv), m1 = m0 > .25 ? rnd(-.95, -.35) : m0 < -.25 ? rnd(.35, .95) : (Math.random() < .5 ? -1 : 1) * rnd(.65, .95); b.mv = Math.random() < .5 ? Math.asin(m1) : Math.PI - Math.asin(m1); b.wp = { t: 0, a: b.x, b: F / 2 + m1 * A }; PX.fx("warp"); return; } }
    if (b.t > 2) { b.mv += dt * (half ? .9 : .6); b.x = F / 2 + Math.sin(b.mv) * A; } b.cd -= dt * (rage ? 1.25 : 1); var g = b.D.g, v = spd() * (rage ? 1.1 : 1);
    if (b.t > 2.2 && (b.k === 1 && half && b.sp % 4 === 3 || b.k === 4 && b.sp % 14 === 13) && !b.beam && b.cd < 0) { b.beam = 2.2; b.sp++; PX.fx("warn"); }
    if (b.beam) { b.beam = Math.max(0, b.beam - dt); if (b.beam < 1.2 && b.beam > .1) { if (Math.random() < .3) PX.shake(2); (b.D.bm || [0]).forEach(function (o) { if (Math.abs(p.x - b.x - o) < 12 && p.y > b.y) hit(); }); } if (b.cd < 0) { b.cd = .5; if (b.k === 4 && half) shot(b.x, b.y + 14, aim(b), v * .9, 3); } }
    else if (b.cd < 0 && b.t > 2.2) { b.sp++; var ph = Math.floor(b.sp / 6) % 3, k; if (b.k > 2) newBoss(b, ph, half, v, g); else if (b.k === 0) { if (ph === 1) { b.cd = .22; k = g[b.sp % 4]; shot(b.x + k[0], b.y + k[1], 1.571 + Math.sin(b.sp * .7) * .7, v * 1.15, 1); } else { b.cd = half ? .85 : 1.15; g.slice(0, 2).forEach(function (q) { var a = Math.atan2(p.y - b.y - q[1], p.x - b.x - q[0]); for (var j = -1; j < 2; j++) shot(b.x + q[0], b.y + q[1], a + j * .25, v, 0); }); } } else if (b.k === 1) { b.cd = half ? .95 : 1.3; var n = 12 + (half ? 4 : 0); for (k = 0; k < n; k++) shot(b.x, b.y + 10, k / n * 6.283 + b.sp * .13, v * .85, 2); } else { if (ph === 2) { b.cd = 1.1; if (foes.length < 6) for (k = 0; k < 2; k++) foe("kami", b.x + (k ? 40 : -40), b.y + 10, { path: function (f, dt) { if (f.va == null) { f.va = aim(f); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 125 * hsc() * dt; f.y += Math.sin(f.va) * 125 * hsc() * dt; } }); } else { b.cd = half ? .11 : .15; shot(b.x, b.y + 12, b.sp * .42, v * .8, 2); shot(b.x, b.y + 12, b.sp * .42 + 3.14, v * .8, 0); } } PX.fx("click"); }
    if (Math.abs(p.x - b.x) < b.D.im.width * .4 && Math.abs(p.y - b.y) < 24) hit(); }

  var CAP = { D: "#3a5a9a", T: "#065ab5", E: "#a8481c", G: "#b5308a", X: "#8a6a00", P: "#00a040", V: "#c96a00", L: "#065ab5", R: "#c2002e", S: "#12808a", B: "#6a2fb5", H: "#c2307a" };
  /* Breite Seitentafeln (großer Bildschirm): Anzeigen doppelt so groß */
  function big() { return side >= 200 && V.h >= V.top + 400 ? 2 : 1; }
  function tablet(c, w, h) { if (!panel) { panel = PX.mk(side, h); var x = panel.getContext("2d"), i, y, R = function (f, X, Y, W, Hh) { x.fillStyle = f; x.fillRect(X, Y, W, Hh); }, M = ["#1b1e34", "#252a45", "#323958", "#454e70", "#6a759a", "#a8b4d4"], T0 = V.top, SW = side - 13, SH = 170 * big();
      for (y = 0; y < h; y++) for (i = 0; i < side - 8; i++) R(M[(hs(Math.floor(i / 9), y) > .72 ? 1 : 0) + (i > side - 20 ? 1 : 0)], i, y, 1, 1); [["#0b0b1e", 1], [M[5], 1], [M[4], 2], [M[3], 2], [M[1], 1], ["#0b0b1e", 1]].reduce(function (X, q) { R(q[0], X, 0, q[1], h); return X + q[1]; }, side - 8);
      for (y = 0; y < h; y += 40) { R("#0b0b1e", 0, y, side - 8, 1); R(M[3], 0, y + 1, side - 8, 1); }
      R("#0b0b1e", 2, T0 - 3, SW + 3, SH + 5); R(M[4], 2, T0 + SH + 2, SW + 4, 1); R(M[4], SW + 5, T0 - 3, 1, SH + 5); for (y = 0; y < SH; y++) R(y % 2 ? "#0d1238" : "#101746", 4, T0 - 1 + y, SW - 1, 1); R("#1c2a6a", 4, T0 - 1, SW - 1, 1);
      var sy = T0 + SH + 12; for (y = sy; y < h - 8; y++) for (i = 0; i < 4; i++) R(["#ff004d", "#ffa300", "#ffec27", "#29adff"][i], side - 24 - i * 5 - Math.round((y - sy) * .45), y, 3, 1); [[4, 4], [side - 15, 4], [4, h - 7], [side - 15, h - 7]].forEach(function (q) { R("#0b0b1e", q[0], q[1], 4, 4); R(M[4], q[0], q[1], 3, 3); R(M[5], q[0], q[1], 1, 1); }); }
    if (!PX.glows && PX.light) { PX.light.clearRect(0, 0, side, h); PX.light.clearRect(w - side, 0, side, h); }
    c.drawImage(panel, 0, 0); c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(panel, 0, 0); c.restore(); }
  function zig(c, a, b, col) { var n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)), x = a[0], y = a[1]; for (var i = 1; i <= n; i++) { var k = i / n, X = a[0] + (b[0] - a[0]) * k + (i < n ? rnd(-5, 5) : 0), Y = a[1] + (b[1] - a[1]) * k + (i < n ? rnd(-3, 3) : 0); PX.line(c, x + 1, y, X + 1, Y, "#a86a00"); PX.line(c, x, y, X, Y, col, 1); x = X; y = Y; } }
  /* Schwarzes Loch mit kreisender Scheibe */
  function hole(c, x, y, T) { var f = function (front) { for (var i = 0; i < 210; i++) { var r = 34 + Math.pow(hs(i, 1), 1.4) * 62, a = hs(i, 2) * 6.283 + T * 34 / r, s = Math.sin(a); if (s > 0 !== front) continue; c.fillStyle = r < 44 ? "#c88a4a" : r < 58 ? "#9a4a2a" : r < 76 ? "#5e2430" : "#381830"; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + s * r * .3 + Math.cos(a) * r * .12), r < 58 ? 3 : 2, 1); } }; f(false); PX.disc(c, x, y, 27, "#5e2430"); PX.disc(c, x, y, 26, "#b0703a"); PX.disc(c, x, y, 24, "#000004"); f(true); }
  function drawHaz(c, z, T, h) { var i, x = Math.round(z.x), y = Math.round(z.y);
    if (z.k === "bolt") { if (z.t < .95) { c.fillStyle = Math.floor(T * 12) % 2 ? "#4fd6a4" : "#17605c"; for (i = V.top; i < h; i += 7) { c.fillRect(x - 8, i, 1, 3); c.fillRect(x + 8, i, 1, 3); } PX.text(c, "!", x, V.top + 4, { c: "#ffec27" }); } else { c.fillStyle = "rgba(125,255,176,.25)"; c.fillRect(x - 8, 0, 17, h); for (i = 0; i < 2; i++) zig(c, [x + i * 4 - 2, 0], [x, h], i ? "#fff" : "#7dffb0"); } }
    else if (z.k === "met") { if (Math.floor(T * 12) % 2) { PX.text(c, "!", x, V.top + 4, { c: "#ff004d" }); } c.fillStyle = "#a83a1e"; for (i = V.top + 16; i < h * .6; i += 10) c.fillRect(x, i, 1, 3); }
    else if (z.k === "gate") { var g = Math.round(z.gx || z.x), L = g - z.w, R = g + z.w; [[0, L], [R, F]].forEach(function (q) { for (var u = q[0]; u < q[1]; u += 14) EF.glow(c, u + 7, y, 18, "#ff2090", .5); c.fillStyle = "#8a1458"; c.fillRect(q[0], y - 3, q[1] - q[0], 6); c.fillStyle = "#ff2fa0"; c.fillRect(q[0], y - 2, q[1] - q[0], 4); c.fillStyle = Math.floor(T * 20) % 2 ? "#fff" : "#ffb0dc"; c.fillRect(q[0], y - 1, q[1] - q[0], 2); }); [L, R].forEach(function (X) { PX.disc(c, X, y, 6, "#0b0b1e"); PX.disc(c, X, y, 5, "#8a90ab"); PX.disc(c, X, y, 2, "#58f0e0"); }); }
    else { var k = Math.min(1, z.t, 7 - z.t); for (i = 0; i < 40; i++) { var r = (14 + hs(i, 3) * 22) * k, a = hs(i, 4) * 6.283 + T * 60 / (r + 8); c.fillStyle = r < 20 ? "#ffd080" : r < 28 ? "#ff7a2a" : "#a8324a"; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 1); } PX.disc(c, x, y, 11 * k, "#ffa300"); PX.disc(c, x, y, 9 * k, "#000004"); } }
  /* Tunnel, Drehkreuze, Tore und Kometen */
  function drawObs(c, z, T, h) { var i, x = Math.round(z.x), y = Math.round(z.y), im;
    if (z.k === "tun") { im = wall(world()); for (y = 0; y < h; y++) { var u = z.off - y, w = tw(z, u); if (w == null) continue; var m = tc(z, u), L = Math.round(m - w), R = Math.round(m + w), v = ((Math.floor(-u) % GH) + GH) % GH, g = Math.floor(u / 6) % 4 === 0; if (L > 0) { c.fillStyle = "rgba(4,3,14,.42)"; c.fillRect(L, y, 10, 1); c.drawImage(im, 0, v, L, 1, 0, y, L, 1); c.fillStyle = "#0b0b1e"; c.fillRect(L - 4, y, 1, 1); c.fillStyle = g ? "#ffec27" : "#8a90ab"; c.fillRect(L - 3, y, 2, 1); c.fillStyle = "#fff1e8"; c.fillRect(L - 1, y, 1, 1); c.fillStyle = PLC[world()][0]; c.fillRect(L, y, 3, 1); } if (R < F) { c.drawImage(im, R, v, F - R, 1, R, y, F - R, 1); c.fillStyle = "#fff1e8"; c.fillRect(R, y, 1, 1); c.fillStyle = g ? "#ffec27" : "#8a90ab"; c.fillRect(R + 1, y, 2, 1); c.fillStyle = "#0b0b1e"; c.fillRect(R + 3, y, 1, 1); c.fillStyle = PLC[world()][3]; c.fillRect(R - 3, y, 3, 1); } } }
    else if (z.k === "mill") { var cx = Math.cos(z.a), cy = Math.sin(z.a), X = cx * z.r, Y = cy * z.r; for (i = -3; i < 4; i++) EF.glow(c, x + X * i / 3, y + Y * i / 3, 19, "#ff2050", .5); [[5, "#7a0a34"], [3, "#ff2f5a"], [1, Math.floor(T * 20) % 2 ? "#fff" : "#ffc0d0"]].forEach(function (q) { PX.line(c, x - X - (q[0] >> 1), y - Y - (q[0] >> 1), x + X - (q[0] >> 1), y + Y - (q[0] >> 1), q[1], q[0]); }); [-1, 1].forEach(function (s) { PX.disc(c, x + X * s, y + Y * s, 5, "#0b0b1e"); PX.disc(c, x + X * s, y + Y * s, 4, "#8a90ab"); PX.disc(c, x + X * s, y + Y * s, 2, "#ffec27"); }); PX.disc(c, x, y, 10, "#0b0b1e"); PX.disc(c, x, y, 9, "#454b63"); PX.disc(c, x - 1, y - 1, 7, "#8a90ab"); PX.disc(c, x, y, 4, "#0b0b1e"); PX.disc(c, x, y, 3, Math.floor(T * 5) % 2 ? "#ffec27" : "#ff004d"); }
    else if (z.k === "door") { im = wall(world()); var d = dw(z); [[0, Math.round(z.x - d)], [Math.round(z.x + d), F]].forEach(function (q, n) { var W = q[1] - q[0]; if (W <= 0) return; c.fillStyle = "#0b0b1e"; c.fillRect(q[0], y - 10, W, 20); c.drawImage(im, n ? 0 : F - W, 0, W, 16, q[0], y - 8, W, 16); c.fillStyle = "#c2c3c7"; c.fillRect(q[0], y - 9, W, 1); var e = n ? q[0] : q[1] - 10; for (i = 0; i < 18; i++) for (var j = 0; j < 10; j++) { c.fillStyle = (i + j >> 2) % 2 ? "#ffec27" : "#0b0b1e"; c.fillRect(e + j, y - 9 + i, 1, 1); } }); }
    else if (z.t < .9) { y = Math.round(z.y); c.fillStyle = Math.floor(T * 12) % 2 ? "#8fd4ff" : "#2a5a90"; for (i = 0; i < F; i += 9) c.fillRect(i, y, 4, 1); PX.text(c, "!", z.d > 0 ? 8 : F - 8, y - 11, { c: "#ffec27" }); }
    else { y = Math.round(z.yy); EF.glow(c, x, y, 30, "#3090ff", .9); PX.disc(c, x, y, 8, "#0b0b1e"); PX.disc(c, x, y, 7, "#29adff"); PX.disc(c, x + z.d, y, 5, "#8fd4ff"); PX.disc(c, x + z.d * 2, y - 1, 3, "#fff"); } }
  function effects(c, x, y, al) { [["T", slow, 6], ["E", over2, 8], ["G", star, 6], ["X", twice, 14]].forEach(function (e) { if (e[1] <= 0) return; PX.disc(c, x + 6, y + 6, 6, CAP[e[0]]); if (IC[e[0]]) PX.put(c, IC[e[0]], x + 7, y + 7); else PX.text(c, "2", x + 7, y + 2, { ol: null, c: "#ffec27" }); c.fillStyle = "#0b0b1e"; c.fillRect(x, y + 14, 13, 3); c.fillStyle = "#7dffb0"; c.fillRect(x, y + 14, Math.ceil(13 * e[1] / e[2]), 2); x += al * 17; }); }
  /* Pixel-Landschaft; ruckelt sie auf einem schwachen Gerät dauerhaft, übernimmt der einfache gemalte Himmel */
  var off = 0, last = 0, avg = 16, lag = 0; try { off = +sessionStorage.getItem("sh-flach") || 0; } catch (e) {}
  function floor(c, k, h, T, menu) { if (off) return false; var n = performance.now(), d = n - last; last = n; if (!menu && d < 120) { avg += (d - avg) * .06; lag = avg > 34 ? lag + d : 0; if (lag > 3000) { off = 1; try { sessionStorage.setItem("sh-flach", 1); } catch (e) {} } }
    var L = menu ? [] : EF.lights.slice(-7).map(function (l) { return { x: l.x - ox, y: l.y, r: l.r, i: l.i || 0, c: l.c }; }); if (!menu && !gone) L.push({ x: p.x, y: p.y + 14, r: 13, i: .5, c: [1, .5, .2] }); if (boss && !menu && (boss.wp || boss.beam && boss.beam < 1.2)) L.push({ x: boss.wp ? boss.wp.t < .45 ? boss.wp.a : boss.wp.b : boss.x, y: boss.wp ? boss.y : h * .6, r: 60, i: 1.2, c: [.3, .7, 1] });
    return BODEN.draw(k, F, h, scroll * (k < 5 ? 1 : .6), T, L, ox); }
  function draw(c, w, h, mode) { lay(); var T = PX.time(), i, menu = mode === "menu", k = menu ? 0 : world(), w0 = WORLD[k]; if (menu) scroll += .5; c.save(); c.translate(ox, 0); EF.off = ox; var land = floor(c, k, h, T, menu); if (!land) { c.drawImage(sky(k), 0, 0);
    w0.p.forEach(function (n, i) { var P = PLN[n], y = i ? (scroll * .1 + h * .6) % (h + 160) - 80 : (scroll * .16 + h * .25) % (h + 260) - 90; c.drawImage(P, Math.round(F * (i ? .12 : .66) - (n === 0 && i ? 30 : 0)), Math.round(y)); });
    if (w0.g) { var gr = ground(k), gy = Math.floor(scroll * (w0.p.length ? .8 : .55)) % GH - GH; for (; gy < h; gy += GH) c.drawImage(gr, 0, gy); } }
    if (k === 4 && !land) for (i = 0; i < 26; i++) { var cy = i % 2, L = cy ? ((T * (24 + i) + i * 47) % (h + 20)) - 10 : 0, cx = Math.floor(hs(i, 7) * F / 32) * 32 + (i % 4 > 1 ? 1 : 3); if (cy) { c.fillStyle = i % 4 > 1 ? "#ff5a7a" : "#ffe0a0"; c.fillRect(cx, Math.round(i % 4 > 1 ? h - L : L), 1, 2); } }
    if (k === 2) for (i = 0; i < 14; i++) { c.fillStyle = i % 3 ? "#ff7a2a" : "#ffd050"; c.fillRect(Math.round((hs(i, 3) * F + Math.sin(T + i) * 12 + F) % F), Math.round((hs(i, 5) * h + scroll * .9 + T * 9 * (1 + i % 3)) % h), 1, 1); }
    if (w0.hole && !land) hole(c, F / 2, h * .3, T);
    var wl = warp > 0 && !menu ? Math.round(Math.sin(Math.min(1, warp / 2.4) * 3.14) * 26) : 0; if (!land && (w0.p.length || w0.hole) || wl) stars.forEach(function (s) { var y = (s[1] * (h + 10) + scroll * s[2] * 3) % (h + 10) - 5; c.fillStyle = s[2] > .8 ? "#fff" : s[2] > .4 ? "#8f98d8" : "#4b4f8f"; c.fillRect(Math.floor(s[0] * F), Math.floor(y), 1, (s[2] > .8 ? 3 : 1) + Math.round(wl * s[2])); });
    if (land && k < 5) { plats.forEach(function (q) { EF.shadow(c, q.im, q.x + 16, q.y + 26, 0, .45); }); foes.forEach(function (f) { if (!f.on && f.y > -20) EF.shadow(c, f.im, f.x + 13, f.y + 21, f.w ? Math.round(f.a * 5) / 5 : f.va != null ? f.a : 0, .4 * (f.al == null ? 1 : f.al)); }); if (boss && !boss.wp) EF.shadow(c, boss.D.im, boss.x + 22, boss.y + 36, 0, .45); if (!gone) EF.shadow(c, SHIP, (menu ? F / 2 : p.x) + 13, (menu ? h * .8 : p.y) + 21, 0, .42); }
    haz.forEach(function (z) { (/^(tun|mill|door|com)$/.test(z.k) ? drawObs : drawHaz)(c, z, T, h); });
    plats.forEach(function (q) { c.drawImage(EF.side(q.im, 9), Math.round(q.x - q.im.width / 2), Math.round(q.y - q.im.height / 2)); PX.put(c, q.im, q.x, q.y); });
    foes.forEach(function (f) { var o = { flash: f.fl > 0 }; if (f.al != null) c.globalAlpha = Math.max(.1, Math.floor(f.al * 6) / 6); if (f.tg) { PX.line(c, f.x, f.y, f.tg.x, f.tg.y, Math.floor(T * 12) % 2 ? "#7dffb0" : "#00a040"); } if (f.k === "snip" && f.cd < .9 && f.y > V.top - 6) { var sa = f.la == null ? aim(f) : f.la, q; c.fillStyle = f.cd < .5 ? "#ff004d" : "#a02048"; for (q = 12; q < h * 1.2; q += f.cd < .5 ? 3 : 6) c.fillRect(Math.round(f.x + Math.cos(sa) * q), Math.round(f.y + Math.sin(sa) * q), 1, 1); } if (f.w || f.va != null) o.a = f.w ? Math.round(f.a * 5) / 5 : f.a; PX.put(c, f.im, f.x, f.y, o); c.globalAlpha = 1; if (f.sh > 0) for (var z = -9; z < 10; z++) { var zz = Math.round(Math.sqrt(150 - z * z) - 1); c.fillStyle = f.sf > 0 ? "#fff" : f.sh < 4 ? "#ffa300" : "#7dffb0"; c.fillRect(Math.round(f.x) + z, Math.round(f.y) + zz, 1, 2); } f.sf = (f.sf || 0) - .016; if (f.k === "carr") { PX.disc(c, f.x, f.y + 6, 4, "#0b0b1e"); PX.disc(c, f.x, f.y + 6, 3, Math.floor(T * 5) % 2 ? "#ffec27" : "#ff004d"); if (f.hp < f.max) PX.bar(c, f.x - 21, f.y - 28, 40, f.hp / f.max, "#ff004d"); } if (f.k === "gold" && Math.random() < .2) PX.spark(f.x + ox + rnd(-10, 10), f.y + rnd(-4, 4), 1, ["#fff", "#ffec27"], 8, { t: .4 }); if (f.k === "tur" && f.fl <= 0) { var a = aim(f); PX.line(c, f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3, f.x + Math.cos(a) * 9, f.y + Math.sin(a) * 9, "#c2c3c7", 2); } if (f.k === "seek") { PX.circle(c, f.x, f.y, 11 + (f.arm ? Math.floor(T * 16) % 3 * 2 : 0), f.arm ? (Math.floor(T * 16) % 2 ? "#fff" : "#ff004d") : "#ffa300"); PX.disc(c, f.x, f.y, 2, f.arm ? "#ff004d" : "#ffec27"); } if (f.k === "mine" && Math.floor(T * 4 + f.x) % 2) PX.disc(c, f.x, f.y, 2, "#ff77a8"); if ((f.k === "kami" || f.k === "diver") && Math.floor(T * 20) % 2 && f.va == null) { c.fillStyle = "#8fd4ff"; c.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 8, 2, 3); } });
    if (boss && boss.wp) { var wb = boss.wp, u = wb.t; if (u < .45) EF.warp(c, boss.D.im, wb.a, boss.y, u / .45, T); else EF.warp(c, boss.D.im, wb.b, boss.y, Math.max(0, 1 - (u - .5) / .45), T); if (u < .55) { /* Zielmarke, damit niemand überrascht wird */ var zw = Math.round(boss.D.im.width / 2 * (1.25 - u * .5)), zh = Math.round(boss.D.im.height / 2 * (1.25 - u * .5)); c.fillStyle = Math.floor(T * 16) % 2 ? "#ffffff" : "#29adff"; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var X = Math.round(wb.b + q[0] * zw), Y = Math.round(boss.y + q[1] * zh); c.fillRect(q[0] < 0 ? X : X - 7, Y, 8, 1); c.fillRect(X, q[1] < 0 ? Y : Y - 7, 1, 8); }); EF.glow(c, wb.b, boss.y, 46, "#2080ff", .25 + u); } }
    else if (boss) { var b = boss, bx = b.x + (b.dying ? rnd(-2, 2) : 0); if (b.beam) (b.D.bm || [0]).forEach(function (bo) { var bx = b.x + bo; if (b.beam > 1.2) { c.fillStyle = Math.floor(T * 14) % 2 ? "#ff004d" : "#ff77a8"; c.fillRect(Math.round(bx), Math.round(b.y), 1, h); } else { [[12, "#065ab5"], [9, "#29adff"], [5, "#8fd4ff"], [2, "#fff"]].forEach(function (q) { var r = q[0] + Math.round(Math.sin(T * 40)); c.fillStyle = q[1]; c.fillRect(Math.round(bx - r), Math.round(b.y), r * 2, h); }); } }); c.drawImage(EF.side(b.D.im, 6), Math.round(bx - b.D.im.width / 2), Math.round(b.y - b.D.im.height / 2)); PX.put(c, b.D.im, bx, b.y); EF.glow(c, bx, b.y + 4, 30, b.hp < b.max / 2 ? "#ff1040" : "#10d0c0", .55 + .2 * Math.sin(T * 6)); if (b.beam && b.beam < 1.2) (b.D.bm || [0]).forEach(function (o) { for (var y = b.y; y < h + 20; y += 26) EF.glow(c, bx + o, y, 38, "#2090ff", .7); }); b.D.g.forEach(function (g) { EF.glow(c, bx + g[0], b.y + g[1], 11, "#ff6020", .5); PX.disc(c, bx + g[0], b.y + g[1], 5, "#0b0b1e"); PX.disc(c, bx + g[0], b.y + g[1], 4, "#454b63"); PX.disc(c, bx + g[0], b.y + g[1], 2, Math.floor(T * 6) % 2 ? "#ffec27" : "#ff004d"); }); var r = 7 + Math.sin(T * 6); PX.disc(c, bx, b.y + 4, r + 2, "#0b0b1e"); PX.disc(c, bx, b.y + 4, r, b.fl > 0 ? "#ffec27" : b.hp < b.max / 2 ? "#ff004d" : "#12c2b0"); PX.disc(c, bx - 1, b.y + 3, r * .5, "#fff1e8"); }
    drops.forEach(function (o) { var y = Math.round(o.y), x = Math.round(o.x); EF.glow(c, x, y, o.k === "*" ? 10 : 20, o.k === "*" ? "#ffd020" : +o.k ? "#ffe060" : "#60a0ff", .35 + .15 * Math.sin(T * 6)); if (o.k === "*") { PX.put(c, COIN, x, y); if (Math.floor(T * 6 + o.y * .05) % 5 === 0) { c.fillStyle = "#fff"; c.fillRect(x - 2, y - 2, 2, 2); } return; } if (+o.k) { c.fillStyle = Math.floor(T * 6) % 2 ? "#fff1e8" : "#ffec27"; c.fillRect(x - 10, y - 10, 21, 21); c.fillStyle = "#0b0b1e"; c.fillRect(x - 9, y - 9, 19, 19); c.fillStyle = "#2b2a6b"; c.fillRect(x - 8, y - 8, 17, 17); c.fillStyle = WC[+o.k]; c.fillRect(x - 8, y + 7, 17, 2); PX.put(c, IC[o.k], x + 1, y); return; } PX.disc(c, x, y, 9, Math.floor(T * 6) % 2 ? "#fff1e8" : "#0b0b1e"); PX.disc(c, x, y, 7, CAP[o.k]); if (o.k === "H") PX.put(c, PX.HEART, x, y); else if (IC[o.k]) PX.put(c, IC[o.k], x + 1, y + 1); else if (o.k === "X") PX.text(c, "2", x + 1, y - 4, { ol: null, c: "#ffec27" }); else PX.text(c, o.k, x + 1, y - 4, { ol: null }); });
    shots.forEach(function (s) { var x = Math.round(s.x), y = Math.round(s.y); EF.glow(c, x, y, s.k === 3 ? 20 : s.k === 1 ? 13 : s.k === 6 ? s.r : 8, WGL[s.k], s.k === 3 ? .8 : .5); if (s.k === 3) { PX.disc(c, x, y, 6, "#0b5a2a"); PX.disc(c, x, y, 5, "#00e436"); PX.disc(c, x, y, 3 + Math.floor(T * 16) % 2, "#7dffb0"); PX.disc(c, x, y, 1, "#fff"); } else if (s.k === 5) PX.put(c, SAW, x, y, { a: Math.floor(T * 22) * .5 }); else if (s.k === 6) { for (var i = -Math.round(s.r); i <= s.r; i++) { var u = i / s.r, yy = y + Math.round(u * u * 7); c.fillStyle = "#c2307a"; c.fillRect(x + i, yy + 2, 1, 2); c.fillStyle = Math.abs(u) < .6 ? "#fff1e8" : "#ff77a8"; c.fillRect(x + i, yy, 1, 2); } } else if (s.k === 1) { c.fillStyle = "#065ab5"; c.fillRect(x - 2, y - 8, 5, 16); c.fillStyle = "#29adff"; c.fillRect(x - 1, y - 9, 3, 18); c.fillStyle = "#fff"; c.fillRect(x, y - 8, 1, 16); } else if (s.k === 2) PX.put(c, MISS, x, y, { a: s.a + 1.571 }); else { c.fillStyle = "#ffa300"; c.fillRect(x - 1, y - 3, 3, 7); c.fillStyle = "#fff1e8"; c.fillRect(x, y - 4, 1, 6); } });
    bolts.forEach(function (b) { for (var i = 1; i < b.p.length; i++) { zig(c, b.p[i - 1], b.p[i], i % 2 ? "#ffec27" : "#fff1e8"); EF.glow(c, b.p[i][0], b.p[i][1], 24, "#ffd840", .8); EF.glow(c, (b.p[i - 1][0] + b.p[i][0]) / 2, (b.p[i - 1][1] + b.p[i][1]) / 2, 24, "#ffd840", .4); } });
    if (!gone && !menu) for (i = 0; i < drones; i++) { var dp = dpos(i); PX.put(c, DRONE, dp[0], dp[1]); c.fillStyle = "#29adff"; c.fillRect(Math.round(dp[0]) - 1, Math.round(dp[1]) + 4, 2, 2 + Math.floor(T * 18) % 2); }
    if (!gone && !menu && star > 0 && (star > 1.5 || Math.floor(T * 10) % 2)) for (i = 0; i < 3; i++) PX.circle(c, p.x, p.y, 13 + i, PX.STARC[(Math.floor(T * 12) + i) % 6]);
    if (!gone && !menu && over2 > 0) PX.circle(c, p.x, p.y - 1, 11 + Math.floor(T * 14) % 2, "#ffa300");
    if (!gone && !(safe > 0 && star <= 0 && Math.floor(T * 14) % 2 && mode === "play")) { var X = menu ? F / 2 : p.x, Y = menu ? h * .8 : p.y, B = menu ? 0 : p.b, s = SHIP, sw = Math.round(s.width * (1 - Math.abs(B) * .28)); if (sw % 2 === 0) sw--; c.drawImage(s, Math.round(X - sw / 2), Math.round(Y - s.height / 2), sw, s.height); EF.glow(c, X, Y + 11, 15, "#ff8020", .8 + .2 * Math.sin(T * 50)); c.fillStyle = Math.floor(T * 24) % 2 ? "#ffec27" : "#ffa300"; c.fillRect(Math.round(X) - 1, Math.round(Y) + 8, 3, 3 + Math.floor(T * 18) % 3); if (shield > 0 && !menu) for (i = 0; i < shield; i++) PX.circle(c, X, Y, 14 + i * 2, i ? "#065ab5" : "#8fd4ff"); }
    orbs.forEach(function (o) { EF.glow(c, o.x, o.y, 11, OGL[o.k], .5); c.drawImage(ORB[o.k], Math.round(o.x) - 4, Math.round(o.y) - 4); }); if (slow > 0 && !menu) { c.fillStyle = "rgba(41,120,255," + Math.min(.13, slow * .1) + ")"; c.fillRect(0, 0, F, h); } c.restore(); EF.off = 0; EF.draw(c); PX.parts(c, 0, 0);
    if (flash > .3) { c.fillStyle = "rgba(255,241,232," + (flash - .3) * 4 + ")"; c.fillRect(ox, 0, F, h); } if (PX.glows) PX.glows.edge = side; if (side) tablet(c, w, h); if (menu) return; var ty = V.top;
    if (side) { var Z = big(), L = 8, R = Math.round((w - side) / Z) + 14; c.save(); c.scale(Z, Z); ty = Math.ceil(ty / Z); PX.text(c, "SEKTOR", L, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, sector + 1, L, ty + 19, { al: "l", size: 16, c: "#ffec27" }); PX.text(c, "SCHIFF", L, ty + 42, { al: "l", c: "#8fd4ff" }); PX.hearts(c, hearts, Math.max(3, hearts), L, ty + 54); PX.text(c, "KETTE", L, ty + 72, { al: "l", c: "#8fd4ff" }); PX.text(c, "x" + mult, L, ty + 83, { al: "l", size: 16, c: mult > 1 ? "#7dffb0" : "#c2c3c7" });
      PX.text(c, "WAFFE", R, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, WN[gun()], R, ty + 20, { al: "l", c: gun() === 2 ? "#ff77a8" : WC[gun()] }); for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[gun()] : "#2b2a6b"; c.fillRect(R + i * 10, ty + 32, 8, 5); } if (sp >= 0) { c.fillStyle = "#2b2a6b"; c.fillRect(R, ty + 40, 48, 3); c.fillStyle = spT < 4 && Math.floor(T * 6) % 2 ? "#ff004d" : "#fff1e8"; c.fillRect(R, ty + 40, Math.ceil(48 * spT / spM0), 3); } PX.text(c, "RESERVE", R, ty + 50, { al: "l", c: "#8fd4ff" }); PX.text(c, alt ? WN[alt.g] : "-", R, ty + 61, { al: "l", c: alt ? WC[alt.g] : "#83769c" }); if (alt && alt.g > 2) { c.fillStyle = "#2b2a6b"; c.fillRect(R, ty + 71, 48, 2); c.fillStyle = "#fff1e8"; c.fillRect(R, ty + 71, Math.ceil(48 * alt.e / spM0), 2); } PX.text(c, "BOMBEN", R, ty + 80, { al: "l", c: "#8fd4ff" }); for (i = 0; i < bombs; i++) { PX.disc(c, R + 4 + i * 11, ty + 95, 4, "#c56cf0"); c.fillStyle = "#fff"; c.fillRect(R + 2 + i * 11, ty + 93, 2, 2); } PX.text(c, "SCHILD", R, ty + 107, { al: "l", c: "#8fd4ff" }); PX.text(c, shield, R, ty + 118, { al: "l", c: "#fff1e8" }); effects(c, R, ty + 134, 1); c.restore(); ty = V.top; }
    else { PX.hearts(c, hearts, Math.max(3, hearts), 6, ty); for (i = 0; i < bombs; i++) { PX.disc(c, 9 + i * 10, ty + 15, 3, "#c56cf0"); c.fillStyle = "#fff"; c.fillRect(8 + i * 10, ty + 13, 1, 1); } PX.text(c, WN[gun()], w - 6, ty, { al: "r", c: gun() === 2 ? "#ff77a8" : WC[gun()] }); if (alt) { PX.text(c, WN[alt.g], w - 6, ty + 24, { al: "r", c: "#9a94b8" }); if (alt.g > 2) { c.fillStyle = "#2b2a6b"; c.fillRect(w - 46, ty + 34, 39, 1); c.fillStyle = "#c2c3c7"; c.fillRect(w - 46, ty + 34, Math.ceil(39 * alt.e / spM0), 1); } } effects(c, w - 20, ty + (alt ? 39 : 24), -1); if (sp >= 0) { c.fillStyle = "#2b2a6b"; c.fillRect(w - 46, ty + 18, 39, 2); c.fillStyle = spT < 4 && Math.floor(T * 6) % 2 ? "#ff004d" : "#fff1e8"; c.fillRect(w - 46, ty + 18, Math.ceil(39 * spT / spM0), 2); } for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[gun()] : "#2b2a6b"; c.fillRect(w - 46 + i * 8, ty + 12, 7, 4); } if (mult > 1) PX.text(c, "x" + mult, w / 2, ty + (boss ? 18 : 0), { c: "#7dffb0" }); }
    if (boss && !boss.dying) { PX.bar(c, w / 2 - 50, ty, 100, boss.hp / boss.max, "#ff004d"); if (boss.t < 4.5) PX.text(c, boss.D.n, w / 2, ty + 10, { c: "#ff77a8" }); }
    if (banT > 0 && (ban !== "WARNUNG!" || Math.floor(T * 5) % 2)) { PX.text(c, ban, w / 2, h * .4, { size: 16, c: banner.c }); if (ban.indexOf("SEKTOR") === 0) PX.text(c, w0.n, w / 2, h * .4 + 21, { c: "#8fd4ff" }); }
    if (alt && hint > .01 && mode === "play") PX.text(c, PX.isTouch() ? "PFEIL-KNOPF = WAFFE WECHSELN" : "Q / RECHTSKLICK = WAFFE", w / 2, h * .6, { c: "#ffec27" });
    if (t < 6 && t > 1.6 && mode === "play") { PX.text(c, PX.isTouch() ? "FINGER ZIEHEN = FLIEGEN" : "MAUS ODER PFEILE = FLIEGEN", w / 2, h * .54, { c: "#7dffb0" }); PX.text(c, PX.isTouch() ? "KNOPF = SUPERBOMBE" : "KLICK / LEERTASTE = BOMBE", w / 2, h * .54 + 12, { c: "#7dffb0" }); } }
  /* Musik: gleiche Melodie, je Welt in anderer Tonlage */
  var TUNE = { lead: [64, 0, 64, 67, 0, 71, 0, 76, 0, 74, 0, 71, 72, 0, 71, 0, 60, 0, 60, 64, 0, 67, 0, 72, 0, 71, 0, 67, 69, 0, 67, 0, 62, 0, 62, 66, 0, 69, 0, 74, 0, 72, 0, 69, 71, 0, 69, 0, 71, 0, 72, 71, 0, 69, 67, 66, 0, 64, 0, 0, 63, 0, 66, 0], bass: [40, 40, 40, 52, 40, 40, 52, 40, 40, 40, 40, 52, 40, 50, 52, 40, 36, 36, 36, 48, 36, 36, 48, 36, 36, 36, 36, 48, 36, 47, 48, 36, 38, 38, 38, 50, 38, 38, 50, 38, 38, 38, 38, 50, 38, 48, 50, 38, 47, 47, 35, 47, 47, 35, 47, 47, 47, 47, 35, 47, 47, 45, 47, 35], arp: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [48, 52, 55], [50, 54, 57], [50, 54, 57], [47, 51, 54], [47, 51, 54]], dr: "k.s.kks.k.s.k.sh" }, TB = JSON.parse(JSON.stringify(TUNE));
  function tuneTo(d) { var m = function (n) { return n ? n + d : 0; }; TUNE.lead = TB.lead.map(m); TUNE.bass = TB.bass.map(m); TUNE.arp = TB.arp.map(function (a) { return a.map(m); }); }
  PX.game({ id: "sternenhagel", title: "Sternenhagel", how: "Dein Schiff feuert von allein, du weichst aus. Sammle Kapseln und hol dir aus den goldenen Transportern Fundwaffen. Weich in den Hindernisstrecken Wänden, Toren und Drehkreuzen aus. Du behältst immer die letzten zwei Waffen.", chips: 800, tempo: 164, glow: true, min: [340, 320], minHandy: [220, 220], gpu: BODEN, smooth: true, fx: EF.fx, after: function (dt) { EF.tick(dt); }, size: size,
    noSlide: true, buttons: [{ n: "fire", side: "r", c: "#c56cf0" }, { n: "swap", side: "r", c: "#29adff" }], key: function (n) { if (n === "fire") bomb(); if (n === "swap") swap(); }, char: function (k) { if (/^[qe]$/i.test(k)) swap(); },
    tap: function (x, y, id, ty, b) { if (ty === "mouse") return b === 2 ? swap() : bomb(); drag = { id: id, x: x, y: y }; }, hover: function (x, y, id, ty) { if (!p) return; if (ty === "mouse") { p.tx = x - ox; p.ty = y; } else if (drag && drag.id === id) { p.tx = PX.clamp(p.tx + (x - drag.x) * 1.35, 9, F - 9); p.ty = PX.clamp(p.ty + (y - drag.y) * 1.35, V.top + 20, H - 14); drag.x = x; drag.y = y; } },
    tune: TUNE,
    reset: reset, step: step, draw: draw });
  window.__game = { get s() { return { wave: wave, sector: sector, hearts: hearts, bombs: bombs, w: WN[wep] + lvl, sh: shield, sp: sp, alt: alt && WN[alt.g], gun: WN[gun()], spT: spT, course: course, dr: drones, kinds: foes.map(function (f) { return f.k; }).join(), haz: haz.length, boss: boss && Math.round(boss.hp), bx: boss && boss.x, wp: !!(boss && boss.wp), bt: boss && boss.t, foes: foes.length, orbs: orbs.length, score: PX.inst.score | 0, mode: PX.inst.mode, x: p.x | 0, y: p.y | 0 }; }, wave: function (n) { wave = n - 1; sector = Math.floor((n - 1) / 5); queue = []; foes = []; plats = []; boss = null; born = []; haz = []; lvl = 3; nextWave(); }, take: function (k) { take(k); }, swap: function () { swap(); }, course: function (n) { sector = n; wave = n * 5 + 2; queue = []; foes = []; haz = []; startCourse(); }, slots: function () { return [held(), alt]; }, haz: function () { hzT = 0; }, god: function () { safe = 1e9; hearts = 5; }, hp: function (v) { boss.hp = v; },
    sim: function (sec, sk) { var n = 0; while (n < sec * 120 && !gone) { if (n % 8 === 0) this.bot(sk); step(1 / 120); n++; if (bombs && orbs.length > 60 && n % 60 === 0) bomb(); } return n / 120; },
    bot: function (sk) { var best = -1e9, bx, by, tg = null; foes.forEach(function (f) { if (f.y > 0 && f.y < p.y && (!tg || f.y > tg.y)) tg = f; }); if (boss) tg = boss; var dr = drops[0]; for (var i = 0; i < 26; i++) { var x = i ? PX.clamp(p.x + rnd(-60, 60), 12, F - 12) : p.x, y = i ? PX.clamp(p.y + rnd(-34, 34), H * .55, H - 18) : p.y, s = -Math.abs(y - H * .82) * .1 - Math.abs(x - (dr ? dr.x : tg ? tg.x : F / 2)) * .25; if (Math.random() < sk) orbs.concat(foes).forEach(function (o) { for (var q = .05; q < .5; q += .15) { var d = Math.hypot(o.x + (o.vx || 0) * q - x, o.y + (o.vy || 40) * q - y); if (d < 22) s -= (22 - d) * 9; } }); haz.forEach(function (z) { if (z.k === "bolt" && z.t > .3 && Math.abs(x - z.x) < 13) s -= 220; if (z.k === "well") s -= Math.max(0, 60 - Math.hypot(x - z.x, y - z.y)) * 6; if (z.k === "tun") { for (var u0 = 0; u0 < 60; u0 += 12) { var tq = tw(z, z.off - y + u0); if (tq != null) s -= Math.max(0, Math.abs(x - tc(z, z.off - y + u0)) - tq + 14) * 7; } } if (z.k === "door" && z.y < y + 16 && z.y > y - 70) s -= Math.max(0, Math.abs(x - z.x) - 5) * 6; if (z.k === "mill") s -= Math.max(0, z.r + 14 - Math.hypot(x - z.x, y - z.y)) * 7; if (z.k === "com" && Math.abs(y - z.y - 8) < 18) s -= 200; if (z.k === "gate" && z.y < y + 10 && z.y > y - 90) s -= Math.max(0, Math.abs(x - z.gx) - 12) * 5; }); if (boss && boss.beam) (boss.D.bm || [0]).forEach(function (o) { if (Math.abs(x - boss.x - o) < 22) s -= 200; }); if (s > best) { best = s; bx = x; by = y; } } p.tx = bx; p.ty = by; } };
})();
