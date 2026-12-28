/* Sternenhagel – klassischer Weltraum-Shooter: Angriffswellen, Asteroiden, Stationen mit Geschützen, alle fünf Wellen ein Boss.
   Sechs Welten mit eigener Kulisse und eigener Gefahr (WORLD), sechs Bosse (bosse.js), danach beginnt die Runde schwerer von vorn.
   Zwischen den Wellen: nach der zweiten Welle jeder Welt eine Hindernisstrecke (COURSE), in Welt 2, 3 und 6 als Flucht vor einer Welle von hinten (FLU, haz „wel“); ab Welle 2 mischen sich Hindernisse unter die Gegner (OBS).
   Waffen: Die letzten beiden aufgesammelten bleiben im Gepäck (aktiv = sp/wep, Reserve = alt), swap() wechselt. Fundwaffen verbrauchen nur Energie, wenn sie aktiv sind.
   Kapseln = Power-Ups (take), Kisten = Fundwaffen mit begrenzter Energie (sp/spT), beides fällt aus zerstörten Maschinen.
   Das Schiff feuert selbst. Steuern: Finger ziehen, Maus oder Pfeiltasten; Superbombe über Taste, Klick oder Leertaste.
   Spielfeld F breit (am Rechner mit Seitentafeln), Koordinaten gelten im Feld. Alle Gegner sind unbemannte Maschinen.
   Grafik: boden.js malt die gestufte Pixel-Landschaft (ohne WebGL springt der gemalte Himmel ein), effekte.js Explosionen, Licht, Schatten, Druckwellen und Klänge,
   bosse.js Relief-Baukasten für große Schiffe und die Bosse mit ihren Kampfphasen. */
(function () {
  "use strict";
  PX.boom = EF.boom;
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, F = 260, H = 240, ox = 0, side = 0;
  /* Eigenes Schiff rund 12 % größer: je zwei Spalten und Zeilen verdoppelt, so bleibt es symmetrisch und im Pixelraster. Trefferfläche unverändert. */
  function groesser(s) { var w = s.width, h = s.height, a = Math.round(w * .3), X = [a, w - 1 - a], Y = [Math.round(h * .36), Math.round(h * .66)], c = PX.mk(w + 2, h + 2), x = c.getContext("2d"), i, j, u, v; for (j = v = 0; j < h; j++) for (var m = Y.indexOf(j) < 0 ? 1 : 2; m--; v++) for (i = u = 0; i < w; i++) for (var n = X.indexOf(i) < 0 ? 1 : 2; n--; u++) x.drawImage(s, i, j, 1, 1, u, v, 1, 1); return c; }
  /* Eigenes Schiff: ein Bild oder mehrere (Flügelschlag, ACA_SHIPS_FREI); wird vor jeder Runde neu geholt, damit ein Wechsel im Hangar sofort gilt */
  var SHIP, FLOTTE = {}, STAFFEL = [], KEY0 = "";
  function flotte(k) { if (!FLOTTE[k]) { var a = (window.ACA_SHIPS_FREI || {})[k] || [(window.ACA_SHIPS || {})[k] || window.ACA_SHIPS[""]]; FLOTTE[k] = a.map(function (t) { return groesser(S(t, { mir: 2 })); }); } return FLOTTE[k]; }
  function schiffHolen() { STAFFEL = flotte(window.ARC && ARC.worn().s || ""); if (STAFFEL.length > 2) STAFFEL = STAFFEL.concat(STAFFEL.slice(1, -1).reverse()); SHIP = STAFFEL[0]; }
  schiffHolen();
  var GRUNT = S(`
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
  var OGL = ["#ff2050", "#ff9010", "#a040ff", "#2090ff"], WGL = ["#ff9020", "#2088ff", "#ff6020", "#20ff70", "#ffe040", "#ff50a0"];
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
`), HEAL = (function () { var c = PX.mk(21, 17), x = c.getContext("2d"); x.fillStyle = "#0b0b1e"; x.fillRect(0, 4, 21, 9); x.fillStyle = "#8a90ab"; x.fillRect(1, 5, 19, 7); PX.disc(x, 10, 8, 8, "#0b0b1e"); PX.disc(x, 10, 8, 7, "#008751"); PX.disc(x, 10, 7, 6, "#00e436"); x.fillStyle = "#fff"; x.fillRect(9, 3, 3, 10); x.fillRect(5, 6, 11, 3); return c; })();
  /* Zeichen für Kapseln und Fundkisten */
  var IC = { ">": S(`
...7...
..777..
.77.77.
77.7.77
..777..
.77.77.
77...77
`), D: DRONE, T: S(`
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
`), 5: S(`
.eeeee.
ee777ee
e7...7e
7.eee.7
.e777e.
.7...7.
`) };
  var ICE = [12, 10, 8].map(function (r, i) { return PX.rock(r, ["#123a66", "#2a6ea8", "#62b0e0", "#b0e6ff", "#ffffff"], i * 7 + 3); }), METEOR = PX.rock(8, ["#5a1008", "#b03010", "#ff7a1a", "#ffd050", "#ffffff"], 9);
  var ROCK = [0, 1, 2, 3, 4, 5].map(function (i) { return PX.rock(i < 3 ? 11 + i * 2 : 5 + (i - 3), i % 2 ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 5 + 2); });
  /* Große Schiffe aus dem Relief-Baukasten (bosse.js) */
  var Rp = RELIEF.P, Rc = RELIEF.C, Rr = RELIEF.R, CARR = RELIEF.bild(70, 42, [Rp(2, 4, "a", [[0, 2], [20, 0], [34, 10], [35, 24], [24, 34], [8, 40], [0, 41]]), Rr(8, 2, "c", 16, 8, 28, 26), Rp(9, 4, "a", [[0, 0], [9, 2], [12, 22], [7, 38], [0, 41]]), Rp(10, 2, "b", [[29, 10], [34, 12], [34, 24], [28, 28]])], { a: ["#0a1c20", "#1a3e42", "#2f6664", "#549488", "#92ccb4", "#e0ffee"], b: ["#3a2408", "#7a4c0c", "#b87c18", "#e8ac30", "#ffd860", "#fff6c0"], l: "#ffec27" }, 41);
  var PLC = [["#141a34", "#232c50", "#36426e", "#5a6898", "#8f9ec8"], ["#0a2226", "#143a3e", "#22585a", "#3f8680", "#86c8b0"], ["#24120e", "#40221a", "#643a28", "#96603c", "#d09a60"], ["#12253e", "#234264", "#3c6890", "#6c9ec4", "#c0e4f8"], ["#1c1236", "#30205a", "#4a3484", "#7058b0", "#50d8d0"], ["#1e1614", "#362a24", "#54463a", "#84705a", "#c8b088"]], PLS = {};
  function ramp(w) { return ["#0b0b1e"].concat(PLC[w]); }
  var AKZ = [["#3a1240", "#7e2553", "#c2416a", "#ff7f6e", "#ffb87a", "#ffe0a8"], ["#0a2a2c", "#12504c", "#1f8070", "#3cb494", "#84e6b8", "#e0fff0"], ["#4a1008", "#8a2a10", "#d05a18", "#ff9030", "#ffc860", "#fff0c0"], ["#1a4a78", "#347cae", "#66b0d6", "#a8def0", "#e0f8ff", "#ffffff"], ["#340a2c", "#701650", "#b0287a", "#e84ca0", "#ff8cc0", "#ffdcec"], ["#46221a", "#7e4422", "#b8782e", "#e8b450", "#fff2b8", "#ffffff"]];
  /* Raumstation unter den Geschütztürmen, drei Bauformen */
  function plat(w, k) { var id = w + "," + k; return PLS[id] || (PLS[id] = RELIEF.bild(120, 194, [[Rp(2, 6, "a", [[0, 0], [28, 0], [36, 14], [56, 20], [58, 52], [40, 62], [46, 84], [58, 92], [57, 116], [34, 124], [34, 164], [22, 192], [0, 193]]), Rc(6, 4, "b", 47, 36, 9), Rc(6, 4, "b", 46, 104, 9)], [Rp(2, 6, "a", [[0, 0], [20, 0], [40, 10], [40, 60], [54, 72], [54, 108], [38, 118], [44, 150], [30, 178], [0, 193]]), Rr(7, 2, "c", 42, 78, 52, 102), Rp(6, 3, "b", [[30, 14], [38, 16], [38, 54], [30, 54]])], [Rp(2, 6, "a", [[0, 4], [34, 0], [44, 22], [38, 48], [48, 74], [44, 110], [50, 134], [40, 168], [16, 193], [0, 193]]), Rc(6, 3, "c", 38, 134, 9), Rc(6, 3, "c", 36, 24, 9)]][k].concat([Rp(9, 5, "a", [[0, 8], [14, 12], [16, 60], [11, 96], [14, 150], [6, 186], [0, 188]]), Rc(9, 3, "c", 22, 33, 10), Rc(9, 3, "c", 30, 89, 10), Rc(9, 3, "c", 18, 145, 10), Rc(15, 3, "b", 0, 61, 10), Rc(15, 3, "b", 0, 117, 10), Rr(9, 1, "n", 1, 164, 3, 182)]), { a: ramp(w), b: AKZ[w], l: w === 4 ? "#ff2fa0" : "#ffa300", n: w === 4 ? "#ff2fa0" : "#ffec27" }, 11 + k)); }
  var PLN = [PX.planet(44, ["#3a1240", "#7e2553", "#c2416a", "#ff7f6e", "#ffb87a", "#ffe0a8"], { band: 1, seed: 4 }), PX.planet(30, ["#0b2540", "#0f4a5e", "#148a86", "#4fd6a4", "#b8ffd0"], { seed: 6 }), PX.planet(16, ["#1d2b53", "#3d5a9a", "#7aa8d8", "#d8f0ff"], { seed: 2 }), PX.planet(50, ["#0a1c3a", "#1a4470", "#3a80b0", "#7cc4e4", "#c8f0ff"], { band: 1, seed: 9 })];
  /* Welten: Name, Himmel, Nebel, Planeten [Bild, x, y, Tempo], Bodenbild, Tonlage der Musik, Gefahr */
  var WORLD = [
    { n: "VIOLETTER NEBEL", s: ["#060620", "#0b0d38", "#151452", "#231a68"], b: ["#1d1b68", "#46238a", "#8a2f9a", "#ff77a8"], p: [0, 2], t: 0 },
    { n: "SMARAGDSTURM", s: ["#04121c", "#06222e", "#0a3844", "#0f5058"], b: ["#0c4a5a", "#128a80", "#4fd6a4"], p: [1, 0], g: clouds, t: 3, z: "bolt" },
    { n: "GLUTWELT", s: ["#1a0612", "#2e0a1e", "#4a1228", "#6e1f30"], b: null, p: [], g: lava, t: -2, z: "met" },
    { n: "EISRINGE", s: ["#040c20", "#081a38", "#0e2c54", "#17426e"], b: ["#12355e", "#1f5a88", "#3a8ab4"], p: [3, 2], g: ring, t: 5, z: "ice" },
    { n: "NEONSTADT", s: ["#07060f", "#0a0818", "#0e0a20", "#120c28"], b: null, p: [], g: city, t: 1, z: "gate" },
    { n: "SCHWARZES LOCH", s: ["#030208", "#080512", "#120816", "#200e16"], b: ["#1c0c20", "#3c1626", "#6e2c26"], p: [], hole: 1, t: -4, z: "well" },
    { n: "TIEFSEE", s: ["#0a2648", "#145c8e"], b: null, p: [], t: -5, q: 1 },
    { n: "STAHLFESTUNG", s: ["#141430", "#302450"], b: null, p: [], t: 2, q: 1 }];
  /* Reihenfolge der Welten in einem Durchlauf; q = Seitenansicht (quer.js). Die Nummern sind die Plätze in WORLD, PLAN, COURSE und bei den Bossen */
  var ORD = [0, 1, 6, 2, 3, 7, 4, 5], NW = ORD.length, quer = false, TOP = 16, oy = 0, FA = null, reise = 0, nachF = 0;
  var pult = false, skies = [], grounds = [], stars = [], panel, GH = 256;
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
  var BIG = [0, 1].map(function (i) { return PX.rock(21, i ? ["#3a1d2e", "#742f29", "#ab5236", "#e08a4e", "#ffccaa"] : null, i * 9 + 4); }), COIN = [4, 3, 2, 0, 2, 3].map(function (r, n) { /* Sammelmünze: klein, dreht sich */ var c = PX.mk(11, 11), x = c.getContext("2d"), y, w, o = function (R, W, f) { x.fillStyle = f; for (y = -R; y <= R; y++) { w = Math.round(Math.sqrt(Math.max(0, R * R + R * .6 - y * y)) * W / R); x.fillRect(5 - w, 5 + y, w * 2 + 1, 1); } };
    o(5, r + 1, "#3a2000"); o(4, r, n > 3 ? "#ffd84a" : "#d88a10"); if (r > 1) o(3, r - 1, "#ffc21a"); x.fillStyle = "#fffbe0"; x.fillRect(5, 3, 1, 5); if (r > 3) { x.fillRect(4, 4, 3, 1); x.fillRect(3, 3, 1, 2); } return c; }), walls = [];
  /* Wandstruktur der Tunnel und Tore, in den Farben der Welt */
  function wall(k) { return walls[k] || (walls[k] = paint(function (x, y) { var C = PLC[k], r = Math.floor(y / 16), X = x + (r % 2) * 11, a = Math.floor(X / 22), u = X % 22, v = y % 16, n = hs(a + k * 7, r); if (u === 0 || v === 0) return "#0b0b1e"; if (u === 1 || v === 1) return C[3]; if (u === 21 || v === 15) return C[0]; if (n > .8 && u > 6 && u < 16 && v > 5 && v < 11) return v % 2 ? C[0] : C[1]; if ((u === 3 || u === 19) && (v === 3 || v === 13)) return C[4]; return n > .5 ? C[2] : C[1]; })); }
  /* Weite Ansicht: mindestens 320 Spielpunkte hoch (min unten), das Feld bleibt höher als breit; höchstens 440 breit, so weit reicht die Bodenkarte */
  function lay() { quer = !!WORLD[world()].q; if (quer) { /* Seitenansicht: volle Breite ist die Flugrichtung */ side = 0; ox = 0; H = V.w; pult = V.h > V.w * 1.15; if (pult) { /* hochkant: Anzeigen in einer Leiste oben, Tasten in einer Leiste unten, dazwischen die Welt */ var tr = PX.tastenR(), fu = PX.isTouch() ? PX.fuss() : 0, pu = (PX.isTouch() ? tr * 2 + 26 : 22) + fu; oy = TOP + 48; F = Math.min(V.h - oy - pu, 440); PX.tasten(Math.round(oy + F + (V.h - fu - oy - F) / 2)); } else { oy = TOP + (V.h < 300 ? 13 : 24); F = Math.min(V.h - oy - 6, 440); PX.tasten(0); } V.top = 12; PX.quer = { H: H, oy: oy, top: TOP, an: false }; return; } PX.quer = null; pult = false; PX.tasten(0); V.top = TOP; oy = 0; side = V.w - 180 >= 236 ? Math.floor((V.w - Math.min(440, Math.max(330, Math.round(V.h * .85)), V.w - 180)) / 2) : 0; F = V.w - side * 2; H = V.h; ox = side; }
  function size() { TOP = V.top; lay(); skies = []; grounds = []; walls = []; panel = null; }
  function sky(k) { return skies[k] || (skies[k] = PX.sky(F, H, WORLD[k].s, WORLD[k].b)); }
  function ground(k) { return grounds[k] || (grounds[k] = WORLD[k].g()); }

  var p, shots, foes, orbs, drops, plats, wave, queue, qt, score0, hearts, bombs, wep, lvl, shield, safe, cd, mcd, mult, chain, chainT, kills, boss, gone, t, scroll, ban, banT, flash, sector, clearT, dropN, born = [], haz, hzT, sp, spT, spM, drones, trail, slow, over2, star, twice, bolts, wipe, warp, alt, course, ran, clean, hint, dunkel = 0, muenz = 0, narben = [], hazNeu = [], WK = -1, spaeter = [], gabT = 0, hilfT = 0, hilfN = 0, notT = 0, mut = 0, mutN = 0;
  /* Plattformen der Welt im Leerlauf vorbereiten, damit es im Spiel nicht hakt */
  function prep(k) { if (WORLD[k].q) { [function () { QU.vorrat(k); }, function () { BS.vor(k, lap()); }].forEach(function (f, i) { setTimeout(f, 300 + i * 260); }); return; } [0, 1, 2].forEach(function (i) { setTimeout(function () { EF.side(plat(k, i), 9); }, 700 + i * 260); setTimeout(function () { if (i === 1) GEB.vor(k); if (i === 2) BS.vor(k, lap()); }, 1600 + i * 300); }); if (k === 5) setTimeout(function () { BS.vor(8, lap()); FI.vor(); }, 2700); }
  /* Alle großen Bilder schon in Startfenster und Pause malen, je Schritt eins */
  function vorrat() { var L = [[wtex, 0], [wtex, 1], [wtex, 2]], k, i; for (k = 0; k < 6; k++) { L.push([BS.vor, k, 0]); for (i = 0; i < 3; i++) L.push([plat, k, i]); L.push([GEB.vor, k]); } [6, 7].forEach(function (k) { L.push([QU.vorrat, k], [BS.vor, k, 0]); }); L.push([BO.vor], [BS.vor, 8, 0], [FI.vor], [QU.vorTunnel, 2], [QU.vorTunnel, 4]); (function next() { if (!L.length) return; if (PX.inst && PX.inst.mode !== "play") { var q = L.shift(); q[0](q[1], q[2]); setTimeout(next, 70); } else setTimeout(next, 500); })(); }
  function reset() { vorab = 0; heft = null; fin = 0; if (window.FUNK) { FUNK.weg(); FUNK.vor(); } BO.leer(); FI.leer(); schiffHolen(); sector = 0; FA = null; reise = 0; nachF = 0; lay(); EF.clear(); BS.weg(); GEB.leer(); MUS.neu(); spaeter = []; gabT = 0; hilfT = 0; hilfN = 0; notT = 0; mut = 0; mutN = 0; RU.neu(); narben = []; hazNeu = []; muenz = 0; prep(0); p = { x: F / 2, y: H * .78, tx: F / 2, ty: H * .78, b: 0 }; shots = []; foes = []; orbs = []; drops = []; plats = []; wave = 0; queue = []; qt = 0; hearts = 3; bombs = 2; wep = 0; lvl = 1; shield = 0; safe = 1.5; cd = 0; mcd = 0; mult = 1; chain = 0; chainT = 0; kills = 0; boss = null; gone = false; t = 0; scroll = 0; flash = 0; sector = 0; clearT = 1.2; dropN = 0; born = []; haz = []; hzT = 6; sp = -1; spT = 0; spM = 1; drones = 0; trail = []; slow = 0; over2 = 0; star = 0; twice = 0; bolts = []; wipe = false; warp = 0; alt = null; course = false; ran = 0; clean = true; hint = 0; anfang(); tuneTo(WORLD[world()].t); banner("SEKTOR " + (sector + 1)); }
  /* Startauswahl zum Ausprobieren, nur in der eigenen Arcade der Lehrkraft (ARC.lg); solche Testläufe zählen nicht für Rekord und Bestenliste */
  /* TOKEN: Jede geschaffte Welt bringt einen, höchstens TOKMAX auf Vorrat. Ein Token startet die Runde in einer schon erreichten Welt und gibt VORSCHUSS (80 %) des eigenen besten Punktestands mit, den man beim Erreichen dieser Welt hatte: Selbst spielen lohnt sich also immer mehr.
     Gespeichert in ARC.stage als drei Zähler, die nur steigen und deshalb zwischen Geräten zusammenpassen: SHW = höchste erreichte Welt, SHP = verdient, SHM = eingelöst; dazu SHW + ".3" = bester Punktestand beim Erreichen von Platz 3 usw. */
  var stau = 0; var TOKMAX = 9, VORSCHUSS = .8, TOK = 0, vorab = 0, SHW = "sternenhagel", SHP = "sternenhagel.p", SHM = "sternenhagel.m";
  function stufe(k, n) { return (window.ARC && ARC.stage && ARC.stage(k, n)) || 0; }
  function token() { return Math.max(0, stufe(SHP) - stufe(SHM)); }
  function vorschuss(i) { return Math.floor(stufe(SHW + "." + i) * VORSCHUSS / 10) * 10; }
  function tokenPlus() { if (WAHL) return false; stufe(SHW, sector + 1); stufe(SHW + "." + (sector + 1), Math.floor(PX.inst.score)); if (token() >= TOKMAX) return false; stufe(SHP, stufe(SHP) + 1); return true; }
  function tokenHtml() { var n = token(), w = Math.min(NW * 3 - 1, stufe(SHW)), i, h = ""; if (window.ARC && ARC.playLeft() <= 0) return ""; if (!w) return '<p class="tk-i">🎟️ Für jede geschaffte Welt bekommst du einen Token. Damit fliegst du später von dort weiter.</p>';
    for (i = w; i > 0; i--) { var q = WORLD[ORD[i % NW]].n; h += '<button type="button" class="tk-b" data-s="' + i + '"' + (n ? "" : " disabled") + "><b>" + (i >= NW ? "Durchlauf " + (Math.floor(i / NW) + 1) + ", " : "") + "Welt " + (i % NW + 1) + "</b> " + q.charAt(0) + q.slice(1).toLowerCase() + "<small>Start mit " + vorschuss(i).toLocaleString("de-DE") + " Punkten</small></button>"; }
    return '<div class="tk"><p><b>🎟️ ' + (n ? n + " Token" : "Kein Token") + "</b><br>" + (n ? "Ein Token bringt dich direkt dorthin, mit 80 % deiner besten Punkte bis zu dieser Welt." : "Schaff eine Welt, dann kannst du wieder von hier starten:") + '</p><div class="tk-l">' + h + "</div></div>"; }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".tk-b"), g = document.getElementById("go"); if (!b || b.disabled) return; TOK = +b.dataset.s; if (TITEL.an) TITEL.start(); else if (g) g.click(); TOK = 0; });
  function weiter() { var s = TOK; TOK = 0; if (!s || !token() || s > stufe(SHW)) return; stufe(SHM, stufe(SHM) + 1); vorab = vorschuss(s); PX.add(vorab); sector = s; wave = s * 5; lvl = Math.min(5, 2 + Math.ceil(s / 2)); hearts = s > 3 ? 4 : 3; shield = 1; drones = s > 4 ? 1 : 0; lay(); prep(world()); if (quer) { QU.neu(); fahrtLos(true); } }
  var WAHL = 0; function anfang() { var a = document.getElementById("sh-lauf"), b = document.getElementById("sh-welt"); if (a && b) WAHL = +a.value * NW + +b.value; if (!WAHL) return weiter(); sector = WAHL; wave = WAHL * 5; lvl = 4; hearts = 5; bombs = 3; lay(); prep(world()); if (quer) { QU.neu(); fahrtLos(true); } }
  function wahlHtml() { if (!(window.ARC && ARC.lg)) return ""; var o = function (id, L, v) { return '<select id="' + id + '" style="font:inherit;padding:8px 10px;margin:4px;max-width:100%">' + L.map(function (t, i) { return '<option value="' + i + '"' + (i === v ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select>"; }; return '<p><b>Nur für dich zum Testen:</b><br>' + o("sh-lauf", ["Durchlauf 1", "Durchlauf 2", "Durchlauf 3"], Math.floor(WAHL / NW)) + o("sh-welt", ORD.map(function (n, i) { var w = WORLD[n]; return "Welt " + (i + 1) + ": " + w.n.charAt(0) + w.n.slice(1).toLowerCase(); }), WAHL % NW) + "<br><small>Wer nicht ganz vorn startet, spielt einen Testlauf ohne Rekord und Bestenliste.</small></p>"; }
  function world() { return ORD[(sector || 0) % NW]; } function lap() { return Math.floor((sector || 0) / NW); } function gun() { return sp >= 0 ? sp : wep; }
  function banner(s, c) { ban = s; banT = 2.8; banner.c = c || "#ffec27"; }
  var spM0 = 16, WN = ["VULKAN", "LASER", "RAKETEN", "PLASMA", "BLITZ", "WELLE", "MEGALASER", "SCHWARM", "GRAVITON", "PHÖNIX"], WC = ["#ffa300", "#29adff", "#ff004d", "#00e436", "#ffec27", "#ff77a8", "#7df0ff", "#ff9a3a", "#c898f8", "#ff6a1a"];
  function hsc() { return Math.sqrt(H / 240); } function hard() { return Math.floor((wave - 1) * .75); } /* acht statt sechs Welten: gleiche Steigerung je Durchlauf */
  function foe(k, x, y, o) { var D = { grunt: [GRUNT, 1, 8, 20], diver: [DIVER, 1, 8, 25], kami: [KAMI, 2, 8, 30], guns: [GUNS, 14, 12, 120], tur: [TUR, 6, 8, 60], gen: [GEN, 4, 6, 50], mine: [MINE, 3, 8, 25], rock: [null, 5, 13, 30], peb: [null, 1, 6, 15],
      spin: [SPIN, 6, 8, 60], snip: [SNIP, 5, 8, 80], shld: [SHLD, 8, 9, 90], layer: [LAYER, 11, 9, 100], split: [SPLIT, 6, 9, 50], half: [HALF, 2, 6, 25], cloak: [CLOAK, 5, 8, 80], carr: [CARR, 60, 20, 400], heal: [HEAL, 6, 8, 90], gold: [GOLD, 12, 10, 250], big: [null, 14, 19, 80], seek: [MINE, 4, 8, 40], ice: [null, 6, 10, 40], met: [METEOR, 5, 8, 40] }[k] || RU.D[k], f = Object.assign({ k: k, im: D[0], hp: Math.ceil(D[1] * (1 + hard() * (D[1] > 2 ? .05 : .02))), r: D[2], pts: D[3], x: x, y: y, t: 0, fl: 0, cd: rnd(1, 3), a: 0 }, o); if (k === "rock") { f.im = ROCK[Math.floor(Math.random() * 3)]; f.w = rnd(-1.6, 1.6); } if (k === "big") { f.im = PX.pick(BIG); f.w = rnd(-.7, .7); } if (k === "peb") { f.im = ROCK[3 + Math.floor(Math.random() * 3)]; f.w = rnd(-3, 3); } if (k === "ice") { f.im = ICE[Math.floor(Math.random() * 3)]; f.w = rnd(-1.2, 1.2); } if (k === "met") f.w = 5; if (k === "spin") f.w = 3.4; if (quer && f.im && k !== "carr") { /* Seitenansicht: Gegner größer, damit man sie gut erkennt und trifft */ f.im = QU.gross(f.im); f.r = Math.round(f.r * 1.3); } f.max = f.hp; born.push(f); return f; }
  function q(d, f) { queue.push([d, f]); }
  /* Wellen: jede Funktion legt Gegner mit Verzögerung in die Warteschlange */
  var W = {
    snake: function () { for (var s = 0; s < 2 + (hard() > 6); s++) (function (s) { var cx = F * (s % 2 ? .7 : .3), A = F * .22; for (var i = 0; i < 8; i++) q(i ? .24 : s ? 1.3 : .2, function () { foe("diver", cx, -12, { path: function (f) { f.x = cx + Math.sin(f.t * 1.9 + s * 3.1) * A; f.y = -12 + f.t * 52 * hsc(); } }); }); })(s); },
    block: function () { var n = F > 300 ? 8 : 6, rows = hard() > 5 ? 4 : 3; for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) (function (r, i) { var l = r % 2; q(i ? .13 : .5, function () { foe(r ? "grunt" : "kami", l ? -14 : F + 14, H * .5, { hx: F / 2 + (i - (n - 1) / 2) * Math.min(30, F / (n + 1)), hy: V.top + 22 + r * 18, st: 0, dive: 3 + Math.random() * 9, path: form }); }); })(r, i); },
    rocks: function () { var n = 11 + Math.min(12, hard()); for (var i = 0; i < n; i++) q(i ? .62 - Math.min(.25, hard() * .02) : .2, function () { foe("rock", rnd(14, F - 14), -18, { vx: rnd(-16, 16), vy: rnd(34, 62) * hsc() }); }); },
    guns: function () { var n = 2 + (hard() > 5); for (var i = 0; i < n; i++) (function (i) { q(i ? 1.1 : .3, function () { foe("guns", F * (i + 1) / (n + 1), -16, { cd: 1.4 + i * .5, path: function (f) { var y = V.top + 34 + (i % 2) * 24; f.y += (y - f.y) * .012; f.x = F * (i + 1) / (n + 1) + Math.sin(f.t * .9 + i * 2) * F * .12; } }); }); })(i); W.dash(4); },
    dash: function (n) { for (var i = 0; i < (n || 9); i++) q(i ? .75 : 1.2, function () { var x = rnd(14, F - 14); foe("kami", x, -12, { path: function (f, dt) { if (f.t < .7) f.y += 48 * dt; else { if (f.va == null) { f.va = Math.atan2(p.y - f.y, p.x - f.x); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 165 * hsc() * dt; f.y += Math.sin(f.va) * 165 * hsc() * dt; } } }); }); },
    base: function () { q(.2, function () { for (var k = 0; k < 2; k++) { var im = plat(world(), (wave + k) % 3), P = { im: im, x: F * (k ? .7 : .3), y: -im.height / 2 - k * 170, n: 8, loch: [], ab: 0 }; plats.push(P); [[-22, -64], [22, -64], [-30, -8], [30, -8], [0, -36], [-18, 48], [18, 48], [0, 20]].forEach(function (g, i) { foe(i === 4 || i === 7 ? "gen" : "tur", P.x + g[0], P.y + g[1], { on: P, gx: g[0], gy: g[1], cd: rnd(.6, 3) }); }); } }); for (var i = 0; i < 4; i++) q(2.4, function () { var l = Math.random() < .5; for (var j = 0; j < 3; j++) foe("grunt", l ? -12 - j * 18 : F + 12 + j * 18, V.top + 20 + j * 8, { path: function (f, dt) { f.x += (l ? 62 : -62) * dt; f.y += Math.sin(f.t * 3) * 14 * dt; } }); }); },
    mines: function () { for (var r = 0; r < 4; r++) (function (r) { q(r ? 1.5 : .3, function () { var n = Math.floor(F / 44), gap = Math.floor(Math.random() * n); for (var i = 0; i < n; i++) if (i !== gap) foe("mine", (i + .5) * F / n, -14 - (i % 2) * 14, { vx: 0, vy: 40 * hsc() }); }); })(r); W.dash(3); },
    spins: function () { var n = 4 + Math.min(3, Math.floor(hard() / 5)); for (var i = 0; i < n; i++) (function (i) { q(i ? .8 : .3, function () { var cx = F * (i % 2 ? .72 : .28), cy = V.top + 34 + (i % 3) * 26; foe("spin", cx, -12, { cd: 1.6 + i * .3, path: function (f, dt) { var k = Math.min(1, f.t / 1.6); f.x = cx + Math.sin(f.t * .8 + i) * F * .2 * k; f.y = -12 + (cy + 12) * k + Math.sin(f.t * 1.7 + i) * 12 * k; } }); }); })(i); W.dash(hard() > 4 ? 3 : 1); },
    snipers: function () { var n = 3 + Math.min(3, Math.floor(hard() / 6)); for (var i = 0; i < n; i++) (function (i) { q(i ? .7 : .3, function () { var X = F * (i + .5) / n; foe("snip", X, -14, { cd: 2 + i * .7, path: function (f, dt) { f.y += (V.top + 22 + (i % 2) * 16 - f.y) * dt * 1.6; if (f.cd > .9) f.x += PX.clamp(PX.clamp(X + (p.x - F / 2) * .4, 16, F - 16) - f.x, -26 * dt, 26 * dt); if (f.cd < .5 && f.la == null) { f.la = aim(f); } } }); }); })(i); W.rocksFew(5); },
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
    flucht: function (n) { q(.8, function () { haz.push({ k: "wel", s: n, t: 0, dur: 23, lv: -.04, y: H + 30, b: 1.2, o: 1.2, g: 0 }); if (n === 1) haz.push({ k: "tun", t: 0, off: 0, len: 100 * hsc() * 21, v: 100 * hsc(), a: rnd(0, 6), b: rnd(0, 6), w: Math.min(66, F * .25), fels: 1, c: 24, m: 1e9 }); }); },
    coins: function (n) { for (var i = 0; i < n; i++) (function (i) { q(i ? .5 : 1, function () { drops.push({ k: "*", x: F / 2 + Math.sin(i * .55) * F * .3, y: -8, t: 0, v: 60 * hsc() }); }); })(i); },
    gold: function () { q(1.5, function () { var l = Math.random() < .5, Y = V.top + 26; foe("gold", l ? -18 : F + 18, Y, { path: function (f, dt) { f.x += (l ? 52 : -52) * dt; f.y = Y + Math.sin(f.t * 2.4) * 14; } }); }); } };
  /* Suchermine: treibt auf das Schiff zu, blinkt in der Nähe und platzt dann */
  function seek(f, dt) { var a = aim(f), d = Math.hypot(p.x - f.x, p.y - f.y), v = f.arm ? 10 : 42 * hsc(); if (!f.arm && d < 46 && f.y > V.top) { f.arm = .75; PX.fx("click"); } f.x += Math.cos(a) * v * dt; f.y += (f.y < p.y ? Math.max(Math.sin(a) * v, 24) : 60) * dt; if (f.arm) { f.arm -= dt; if (f.arm <= 0) { f.dead = true; PX.boom(f.x + ox, f.y, 14); for (var i = 0; i < 8; i++) shot(f.x, f.y, i * .785, spd() * .8, 0); } } }
  /* Tunnel: u = Strecke seit dem Eingang; tc = Mitte, tw = halbe Breite der Fahrrinne (null = keine Wand auf dieser Höhe) */
  function tc(z, u) { return F / 2 + (Math.sin(u / 92 + z.a) * .62 + Math.sin(u / 49 + z.b) * .38) * F * .24 * Math.min(1, Math.max(0, u) / 130); }
  function tw(z, u) { return u < 0 || u > z.len ? null : z.w + Math.max(0, 1 - u / 120, 1 - (z.len - u) / 90) * (F / 2 + 12 - z.w); }
  function dw(z) { return 15 + (z.br || 0) + (1 + Math.sin(z.t * 2.5 + z.o)) * 17; }
  /* Feste Wand an dieser Stelle? (hält eigene und fremde Schüsse auf) */
  function solid(x, y) { if (quer) return QU.fest(x, y); return haz.some(function (z) { if (z.k === "tun") { var w = tw(z, z.off - y); return w != null && Math.abs(x - tc(z, z.off - y)) > w; } return z.k === "door" && Math.abs(y - z.y) < 9 && Math.abs(x - z.x) > dw(z); }); }
  var COURSE = [["bigs:9", "rocksFew:14", "coins:22"], ["flucht:0"], ["flucht:1"], ["tunnel"], ["doors:7", "coins:26", "seeks:4"], ["flucht:2"]],
    OBS = [["", "bigs", "comets:4", "seeks:4"], ["mills", "", "comets", "seeks"], ["", "mills", "seeks", "doors"], ["doors", "comets", "mills", "seeks"], ["", "mills", "comets", "bigs"], ["doors", "mills", "seeks", "comets"]];
  function rush(f, dt) { if (f.va == null) { f.va = aim(f); f.a = f.va - 1.571; } f.x += Math.cos(f.va) * 125 * hsc() * dt; f.y += Math.sin(f.va) * 125 * hsc() * dt; }
  function gate() { var l = null; haz.forEach(function (z) { if (z.k === "gate" && (!l || z.y < l.y)) l = z; }); if (l && l.y < V.top + 74) return; /* immer genug Abstand und erreichbare Lücke */
    haz.push({ k: "gate", y: V.top - 6, x: l ? PX.clamp(l.x + rnd(-80, 80), 44, F - 44) : rnd(44, F - 44), w: Math.max(27, 34 - lap() * 3), v: 46 * hsc(), o: rnd(0, 6), t: 0 }); }
  /* Vier Wellen je Welt (durch Komma getrennt = gleichzeitig), danach der Boss */
  var PLAN = [["snake", "block,gold", "spins", "guns,gold"], ["layers,gold", "base", "snake,spins", "mines,guns"], ["rocks,dash", "splits,gold", "base,snipers", "block,snipers"], ["icefall,gold", "shields", "carrier", "block,healers"], ["gates,snake", "cloaks,gold", "base,snipers", "gates,shields"], ["splits,spins", "cloaks,snipers,gold", "carrier,healers", "layers,shields"]];
  var ARG = { rocksFew: 4, dash: 5, healers: 2 };
  function form(f, dt) { if (f.st === 0) { var k = Math.min(1, f.t / 1.5), e = 1 - Math.pow(1 - k, 3), sx = f.x0 = f.x0 == null ? f.x : f.x0; f.x = sx + (f.hx - sx) * e; f.y = H * .5 + Math.sin(k * 3.14) * H * .12 + (f.hy - H * .5) * e; if (k === 1) f.st = 1; } else if (f.st === 1) { f.x = f.hx + Math.sin(t * 1.1) * 12; f.y = f.hy + Math.sin(t * 2 + f.hx * .05) * 2; f.dive -= dt; if (f.dive < 0) { f.st = 2; f.dx = f.x; f.dt = 0; f.dd = p.x > f.x ? 1 : -1; PX.fx("click"); } } else { f.dt += dt; f.y += (30 + f.dt * 95) * hsc() * dt; f.x += Math.cos(f.dt * 3.2) * f.dd * 80 * dt; if (f.y > H + 14) { f.y = -14; f.st = 3; } if (f.st === 3) { f.st = 1; f.dive = rnd(2, 6); } } }
  function nextWave() { wave++; if (wave % 5 === 0) { boss = BS.neu(world(), wave / 5); PX.fx("warn"); return; } var rd = Math.min(2, lap()), L = (quer ? QU.PLAN[rd] : rd ? RU.PLAN[rd - 1] : PLAN)[world()][(wave - 1) % 5].split(","); if (!rd && !quer && OBS[world()][(wave - 1) % 5]) L.push(OBS[world()][(wave - 1) % 5]); if (lap() > 2) L.push("dash"); line(L); }
  function strecke() { return quer ? QU.COURSE[world()] : (lap() ? RU.COURSE : COURSE)[world()]; }
  /* ---------- Flucht: eine Welle steigt von unten, Pfeile drücken sie zurück ----------
     n Titel, c Farben hell → dunkel, l Licht auf dem Boden, g Leuchten des Kamms, f Funken */
  var FLU = [{ n: "STURMFLUT!", c: ["#ffffff", "#c8fff0", "#7ae8d0", "#2ab0a8", "#127a84", "#0c4a5c", "#08283c"], l: [.35, .9, .85], g: "#50ffe0", f: ["#ffffff", "#c8fff0", "#7ae8d0"] }, { n: "LAVAWELLE!", c: ["#fff6c8", "#ffd050", "#ff9020", "#e84a10", "#a82018", "#5a1424", "#2a0a18"], l: [1, .5, .15], g: "#ff7a20", f: ["#fff6c8", "#ffd050", "#ff9020", "#a82018"] }, { n: "SUPERNOVA!", c: ["#ffffff", "#d8f4ff", "#8ad0ff", "#5a7cff", "#8a3ad8", "#4a1470", "#180628"], l: [.6, .75, 1], g: "#80c0ff", f: ["#ffffff", "#c8ecff", "#8ab0ff", "#ffb070"] }], WTX = [];
  function flucht() { for (var i = 0; i < haz.length; i++) if (haz[i].k === "wel") return haz[i]; return null; }
  /* Bild der Welle: Zellen wie Lavaschollen bzw. Schaumnetz. Lava: oben flüssig und hell, nach unten erkaltete Platten mit glühenden Rissen; Wasser: oben Gischt, darunter Lichtnetz, nach unten dunkel */
  function wtex(s) { if (WTX[s]) return WTX[s]; var c = PX.mk(256, 150), x = c.getContext("2d"), C = FLU[s].c, X, Y, i, a, b, CX = 32, CY = 20, hz = function (i, j, n) { var v = Math.sin((((i % 8) + 8) % 8) * 127.1 + j * 311.7 + n * 74.7 + s * 9) * 43758.5453; return v - Math.floor(v); };
    for (Y = 0; Y < 150; Y++) for (X = 0; X < 256; X++) { var px = X + Math.sin(Y * .11 + X * .0491) * 4, py = Y + Math.sin(X * .0982) * 3, gi = Math.floor(px / CX), gj = Math.floor(py / CY), d1 = 1e9, d2 = 1e9, oy1 = 0, nr = 0; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) { var dx = (gi + a + .15 + .7 * hz(gi + a, gj + b, 1)) * CX - px, dy = ((gj + b + .15 + .7 * hz(gi + a, gj + b, 2)) * CY - py) * 1.35, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; oy1 = dy; nr = hz(gi + a, gj + b, 3); } else if (d < d2) d2 = d; }
      var e = d2 - d1, D = dith(X, Y), N = vn(Y / 9 + 5, X / 16, 16), n;
      if (s === 1) { var m = Math.max(0, 1 - Y / 74), w = 1.6 + 13 * m * m + N * 2; n = Y < 2 ? 0 : e < w * .3 ? 0 : e < w * .6 ? 1 : e < w ? 2 : e < w + 1.6 ? 3 : oy1 > 2 && e < w + 5 ? 4 : nr + N * .6 + D * .5 > .95 ? 5 : 6; if (n > 0 && n < 4 && Y > 84) n += Y > 118 ? 2 : 1; if (n < 3 && Y < 30 && N + D * .3 > .72) n = Math.max(0, n - 1); }
      else { n = Math.floor(2.3 + Y / 150 * 3.6 + (N - .5) * 1.6 + D * .9); if (e < 1.5 + Math.max(0, 1 - Y / 30) * 6) n = Y < 26 ? (D > .1 || Y < 12 ? 0 : 1) : Math.max(1, n - 2); else if (e < 3 && Y < 100) n -= 1; if (Y < 4) n = 0; else if (Y < 9 && D > 0) n = Math.min(n, 1); }
      x.fillStyle = C[PX.clamp(n, 0, 6)]; x.fillRect(X, Y, 1, 1); }
    return WTX[s] = [c, RELIEF.tief(c, C[6], .4), RELIEF.tief(c, C[6], .66)]; }
  /* Oberkante der Welle an der Stelle x */
  function kamm(z, x) { if (z.s === 2) { var q = (x - F / 2) / (F / 2); return z.y + q * q * 30 + Math.sin(x * .33 + z.t * 11) * .8 + Math.sin(z.t * 1.3) * 5; } return z.y + Math.sin(x * .045 + z.t * 2.6) * 5 + Math.sin(x * .1 - z.t * 4.1) * 3 + Math.sin(z.t * 1.2) * 5; }
  function welle(z, dt) { if (z.s === 2) nova(z, dt); var W = FLU[z.s], raus = z.t > z.dur, tun = null, v = 100 * hsc(), y; haz.forEach(function (o) { if (o.k === "tun") tun = o; });
    if (z.s === 1 && !raus) { /* Lava: rückt stetig nach, in Schüben; wer nicht an die Wände kommt, entkommt knapp */ var k = PX.clamp((z.t - 3.2) / (z.dur - 3.2), 0, 1); z.ab = Math.max(0, (z.ab || 0) - .008 * dt); z.lv = -.04 + .25 * Math.min(1, z.t / 3.2) + .42 * k + Math.sin(z.t * 1.15) * .018 * Math.min(1, z.t / 3.2) - z.ab; } else z.lv = raus ? z.lv - .55 * dt : Math.min(.43, z.lv + (z.t < 3.2 ? .078 : z.t > 13 && z.t < 14.4 ? .09 : .045 + lap() * .005) * dt); y = H * (1.03 - z.lv); z.y += (y - z.y) * Math.min(1, dt * 3.2); if (z.t > 13 && !z.auf) { z.auf = true; banner("SIE HOLT AUF!", "#ff004d"); PX.fx("warn"); } if ((z.g -= dt) < 0) { z.g = 1.7; PX.fx("grollen"); }
    if (Math.random() < dt * 34) { var X = rnd(0, F); PX.spark(X + ox, kamm(z, X), 2, W.f, 60, { a: -1.57, sp: 1.6, t: .6, g: 120, z: Math.random() < .4 ? 2 : 1 }); if (z.s === 1 && Math.random() < .3) EF.flamme(X + ox, kamm(z, X) - 2, 1); }
    /* Fontänen */ if (z.s < 2 && (z.fo = (z.fo == null ? 1 : z.fo) - dt) < 0) { z.fo = rnd(.5, 1.1); X = rnd(12, F - 12); PX.spark(X + ox, kamm(z, X), 16, W.f, 150, { a: -1.57, sp: .55, t: .8, g: 190, z: 2 }); if (z.s === 1) for (y = 0; y < 3; y++) EF.flamme(X + ox + rnd(-6, 6), kamm(z, X) - 4, 2); }
    if (raus) { if (!z.raus) { z.raus = true; if (!gone) { warp = Math.max(warp, 1.5); if (!MUS.laeuft()) PX.fx("win"); banner("ENTKOMMEN!", "#7dffb0"); PX.add(750); } } }
    else { if (z.s !== 1 && (z.b -= dt) < 0) { z.b = 2.7; drops.push({ k: ">", x: tun ? tc(tun, tun.off + 8) : PX.clamp(p.x + rnd(-.3, .3) * F, 20, F - 20), y: -8, t: 0, v: v }); }
      if (z.t < z.dur - 2.5 && (z.o -= dt) < 0) { if (z.s === 0) { z.o = Math.max(.5, .74 - lap() * .08) * (H < 300 ? 2 : H < 380 ? 1.35 : 1); var g = Math.random() < .35; foe(g ? "big" : "rock", rnd(16, F - 16), -26, { vx: rnd(-14, 14), vy: v * rnd(.85, 1.2) * (H < 300 ? .8 : 1) }); } else if (z.s === 2) { z.o = Math.max(.5, .7 - lap() * .07) * (H < 300 ? 1.8 : H < 380 ? 1.25 : 1); truemmer(z, v); } else z.o = 9; } }
    var K = kamm(z, p.x) - 9; if (p.y > K && !gone) { if (safe <= 0 && star <= 0) { hit(); z.lv -= .13; z.ab = Math.min(.16, (z.ab || 0) + .08); PX.spark(p.x + ox, p.y + 8, 22, W.f, 130, { a: -1.57, sp: 2, t: .6, g: 90 }); } p.y = Math.max(V.top + 20, Math.min(p.y, K + 5) - 130 * dt); p.ty = Math.min(p.ty, p.y - 8); }
    return !raus || z.y < H + 34; }
  /* Supernova: die Druckwelle verbrennt alles, was sie einholt, und schickt Stöße voraus */
  function nova(z, dt) { if (!z.an) { z.an = true; z.tor = 3.2; flash = Math.max(flash, .52); PX.fx("big"); PX.shake(9); EF.nova(F / 2 + ox, H, H * .8); } if ((z.st = (z.st == null ? 1 : z.st) - dt) < 0) { z.st = 2.2; EF.wave(F / 2 + ox, z.y + 150, 5, 150 + H * .5, 1.1); }
    foes.forEach(function (f) { if (!f.dead && f.y > kamm(z, f.x) + 2) { f.dead = true; PX.boom(f.x + ox, f.y, f.r * 1.3, { col: ["#fff", "#8ad0ff", "#5a7cff"] }); } }); orbs.forEach(function (o) { if (o.y > kamm(z, o.x)) o.dead = 1; });
    if ((z.tor -= dt) < 0 && z.t < z.dur - 3.4) { z.tor = 5.2 - Math.min(1.2, lap() * .3); z.o = Math.max(z.o, .9); hazNeu.push({ k: "door", x: F / 2 + rnd(-.24, .24) * F, y: V.top - 14, v: 100 * hsc(), o: rnd(0, 6), t: 0, br: 14 }); } }
  /* Trümmer und Kampfschiffe, die auf der Flucht vor der Supernova im Weg sind */
  function truemmer(z, v) { var r = Math.random(), x = rnd(16, F - 16); if (r < .42) foe("rock", x, -20, { vx: rnd(-18, 18), vy: v * rnd(.85, 1.25) }); else if (r < .58) foe("big", x, -26, { vx: rnd(-14, 14), vy: v * rnd(.8, 1) }); else if (r < .78) foe("kami", x, -14, { path: rush }); else foe(r < .92 ? "diver" : "grunt", x, -14, { cd: .8, path: function (f, dt) { f.y += v * .62 * dt; f.x = PX.clamp(x + Math.sin(f.t * 2.2) * 34, 10, F - 10); } }); }
  var NOV = null;
  function drawNova(c, z, T, h) { var x, y, i, d; if (!NOV) { NOV = PX.mk(256, 256); var q = NOV.getContext("2d"), X, Y, C = FLU[2].c; for (Y = 0; Y < 256; Y++) for (X = 0; X < 256; X++) { d = vn(X / 5 + 40, Y / 32, 8) * .5 + vn(X / 2.5, Y / 16, 16) * .3 + vn(X / 17 + 9, Y / 64, 4) * .2; i = PX.clamp(Math.floor((1 - d) * 8.6 - .2 + dith(X, Y) * .9), 1, 6); q.fillStyle = d > .73 ? "#ffd0a0" : d > .69 ? "#ff8a4a" : C[i]; q.fillRect(X, Y, 1, 1); } }
    /* Vorläufer: dünne Stoßfronten eilen voraus */ for (i = 0; i < 3; i++) { d = 6 + ((T * 34 + i * 16) % 48); c.globalAlpha = .55 * (1 - d / 56); c.fillStyle = i % 2 ? "#8ad0ff" : "#e0f6ff"; for (x = 0; x < F; x += 2) c.fillRect(x, Math.round(kamm(z, x) - d), 2, 1); }
    c.globalAlpha = 1; for (x = 0; x < F; x += 2) { y = Math.round(kamm(z, x)); if (y >= h) continue; var L = h - y, s = 255 - Math.floor(T * 90) % 256, m = Math.min(L, 256 - s); c.globalAlpha = .9; c.drawImage(NOV, x % 256, s, 2, m, x, y, 2, m); if (L > m) c.drawImage(NOV, x % 256, 0, 2, Math.min(256, L - m), x, y + m, 2, Math.min(256, L - m));
      [[0, 2, "#ffffff", 1], [2, 3, "#e8faff", .92], [5, 5, "#b0e4ff", .72], [10, 8, "#7ab4ff", .5], [18, 14, "#5a7cff", .28]].forEach(function (b) { c.globalAlpha = b[3]; c.fillStyle = b[2]; c.fillRect(x, y + b[0], 2, b[1]); }); /* nach hinten dunkler */ c.fillStyle = "#12041e"; for (i = 1; i < 6 && y + 22 + i * 16 < h; i++) { c.globalAlpha = .2; c.fillRect(x, y + 22 + i * 16, 2, h); } } c.globalAlpha = 1;
    for (i = 0; i < F + 20; i += 20) { y = kamm(z, i); EF.glow(c, i, y, 44, "#a0d8ff", .42 + .1 * Math.sin(T * 9 + i)); EF.glow(c, i, y + 34, 50, "#6a50ff", .3); } }
  /* drei Wellen hintereinander, Zungen am Kamm, Schein darüber */
  function drawWelle(c, z, T, h) { if (z.s === 2) return drawNova(c, z, T, h); var W = FLU[z.s], X = wtex(z.s), i, x, y, k;
    for (i = 0; i < F + 30; i += 30) { EF.glow(c, i, kamm(z, i) - 8, 74, W.g, .26 + .07 * Math.sin(T * 3 + i)); }
    [[2, -19, 13, 1.9, 9], [1, -9, -24, 1.1, 7], [0, 0, 38, 0, 5]].forEach(function (l, n) { for (x = 0; x < F; x += 4) { y = Math.round(kamm(z, x + l[3] * 60) + l[1] + (n < 2 ? Math.sin(x * .03 + T * (1.1 + n) + n * 2) * 7 : 0)); if (y >= h) continue; k = Math.max(0, Math.round(Math.sin(x * .06 + T * 2 + n) * l[4])); c.drawImage(X[l[0]], ((Math.floor(x + T * l[2]) % 256) + 256) % 256 & ~3, k, 4, 150 - k, x, y, 4, 150 - k); if (n === 2) { /* nach unten immer weiter, dunkler */ var Y = y + 150 - k, sx = ((Math.floor(x + T * 38) % 256) + 256) % 256 & ~3; for (; Y < h; Y += 92) c.drawImage(X[Y < y + 200 ? 1 : 2], sx, 58, 4, 92, x, Y, 4, 92); } }
      /* Zungen und heller Rand */ for (x = 0; x < F; x += 2) { y = Math.round(kamm(z, x + l[3] * 60) + l[1] + (n < 2 ? Math.sin(x * .03 + T * (1.1 + n) + n * 2) * 7 : 0)); if (y >= h) continue; var q = Math.max(0, Math.sin(x * .085 + T * (3.4 - n)) * Math.sin(x * .033 - T * 2.3 + n * 2)), g = Math.round(q * q * 13); if (g > 1) { c.fillStyle = W.c[n < 2 ? 3 : 2]; c.fillRect(x, y - g, 2, g + 1); if (g > 5) { c.fillStyle = W.c[n < 2 ? 2 : 1]; c.fillRect(x, y - g + 3, 2, g - 3); } } c.fillStyle = W.c[n < 2 ? 1 + (n ? 0 : 1) : 0]; c.fillRect(x, y - g, 2, n < 2 ? 1 : 2); } });
    /* Blasen, die aufsteigen und platzen */ for (i = 0; i < 9; i++) { var u = (T * (.5 + i * .06) + i * .37) % 1; x = Math.round((Math.sin(i * 91.7 + Math.floor(T * (.5 + i * .06) + i * .37) * 17.3) * .5 + .5) * F); y = kamm(z, x) + 46 * (1 - u); k = Math.round(2 + u * 4); if (y > h) continue; c.fillStyle = W.c[z.s === 1 ? 2 : 1]; c.fillRect(x - k, Math.round(y) - k + 1, k * 2, k * 2 - 2); c.fillRect(x - k + 1, Math.round(y) - k, k * 2 - 2, k * 2); c.fillStyle = W.c[0]; c.fillRect(x - k + 1, Math.round(y) - k + 1, 2, 2); }
    for (i = 0; i < F + 20; i += 22) EF.glow(c, i, kamm(z, i) + 2, 38, W.g, .22 + .07 * Math.sin(T * 5 + i)); }
  /* Felswände der Lavaschlucht: Stufen aus Rauschen, nach unten hin glühend geädert */
  function fels(k) { return walls[k + 20] || (walls[k + 20] = paint(function (x, y) { var C = PLC[k], a = vn(x / 30, y / 32, 8) * .6 + vn(x / 11 + 7, y / 16, 16) * .4, b = vn((x + 2) / 30, (y + 2) / 32, 8) * .6 + vn((x + 2) / 11 + 7, (y + 2) / 16, 16) * .4, l = Math.floor(a * 5.5), m = Math.floor(b * 5.5), g = Math.abs(vn(x / 24 + 50, y / 32 + 3, 8) - .5); if (g < .012) return "#ff9020"; if (g < .026) return "#a83018"; if (l > m) return C[3]; if (l < m) return "#0b0b1e"; var n = PX.clamp(Math.floor((a - .25) * 3.6 + dith(x, y) * .7), 0, 2); return C[n]; })); }
  function startCourse() { ran = wave; course = true; clean = true; var fl = /^flucht:(.)/.exec(strecke()[0]); if (fl && fl[1] === "1") fels(world()); banner(fl ? FLU[fl[1]].n : strecke()[0] === "fisch" ? "HINTER DIR!" : quer ? "ENGSTELLE!" : "AUSWEICHEN!", fl ? "#ffa300" : "#7dffb0"); PX.fx("warn"); line(strecke()); }
  function line(L) {
    /* gleichzeitige Gruppen: jede Gruppe wird auf absolute Zeiten umgerechnet und einsortiert */
    var all = []; L.forEach(function (n, i) { var z = n.split(":"); n = z[0]; queue = []; (W[n] || RU.W[n] || QU.W[n])(z[1] ? +z[1] : ARG[n]); var at = i * 1.6; queue.forEach(function (e) { at += e[0]; all.push([at, e[1]]); }); }); all.sort(function (a, b) { return a[0] - b[0]; }); var z = 0; queue = all.map(function (e) { var d = e[0] - z; z = e[0]; return [d, e[1]]; }); }
  function shot(x, y, a, v, k) { if (orbs.length < 200) orbs.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: k || 0 }); }
  function aim(f) { return Math.atan2(p.y - f.y, p.x - f.x); } function spd() { return (66 + Math.min(40, hard() * 1.05)) * hsc(); }
  var BAG = ["P", "D", "S", "L", "P", "E", "B", "R", "T", "P", "H", "X", "V", "G", "S", "H"];
  function put(k, x, y) { drops.push({ k: k, x: PX.clamp(x, 14, F - 14), y: y, t: 0 }); }
  function deck(dt) { /* Bauwerke am Boden, in Tunneln kommen keine neuen dazu */ GEB.step(world(), scroll, F, H, !course); if (WK !== world()) { WK = world(); narben = []; } narben = narben.filter(function (z) { return z.y + scroll < H + 40; }); var fl = flucht(); dunkel += ((boss ? .34 : fl ? .16 : 0) - dunkel) * Math.min(1, dt * 1.5); blitz = Math.max(0, blitz - dt); }
  var blitz = 0;
  /* ---------- Kapseln mit Gespür ----------
     Zeitlupe, Turbofeuer, Unverwundbarkeit und doppelte Punkte (ZEIT) fallen nur, wenn es sich lohnt; sonst warten sie in spaeter auf den nächsten guten Moment.
     Ist das Schiff fast zerstört, kommt Hilfe: in den ersten vier Welten schnell und reichlich, danach selten. */
  var ZEIT = "TEGX";
  function bossDa() { return !!boss && !boss.dying && !boss.inv && !boss.wp && boss.t > 3; }
  function sicht() { return foes.filter(function (f) { return !f.dead && f.y > V.top - 6 && f.y < H; }).length; }
  /* Wie viel ist gerade los? 0 = nichts, 1 = volle Gefahr */
  function wirkt() { if (boss) return bossDa() ? 1 : 0; if (course && haz.length) return 1; return Math.min(1, (sicht() + orbs.length / 5 + haz.length * 1.5) / 3); }
  /* Kommt noch genug, damit sich eine Wirkung auf Zeit lohnt? */
  function lohnt() { if (boss) return bossDa() && !(boss.ph === boss.D.ph.length - 1 && boss.hp[boss.ph] < boss.pool[boss.ph] * .3); if (course) { var z = haz.filter(function (o) { return o.k === "wel" || o.k === "tun"; })[0]; return z ? (z.k === "wel" ? z.t > 1 && z.t < z.dur - 9 : z.off > 0 && z.off < z.len * .55) : queue.length > 3; } return queue.length > 3 || sicht() > 4; }
  function drop(x, y) { var k = BAG[dropN++ % BAG.length], n = 0; while (ZEIT.indexOf(k) >= 0 && !lohnt() && n++ < 16) { if (spaeter.indexOf(k) < 0) spaeter.push(k); k = BAG[dropN++ % BAG.length]; } put(k, x, y); }
  /* Kapsel fällt gerade und zügig in die Nähe des Schiffs, im Tunnel mitten in die Fahrrinne, beim Boss unter ihm hervor */
  function fallen(k, d) { var z = haz.filter(function (o) { return o.k === "tun" && o.off > 0 && o.off < o.len; })[0], y = boss ? PX.clamp(boss.y + boss.bot, V.top, H * .5) : -8; drops.push({ k: k, x: quer && !boss ? QU.mitte(-8) + d * .5 : z ? tc(z, z.off + 8) : PX.clamp(p.x + d, 20, F - 20), y: z ? -8 - Math.abs(d) * .5 : y, t: 0, v: z ? z.v : 66 * hsc() }); }
  function liegt(L) { return drops.some(function (o) { return L.indexOf(o.k) >= 0; }); }
  function nachschub(dt) { gabT -= dt; hilfT -= dt; if (gone) return; var frueh = sector < 5, not = hearts === 1 && !shield, karg = !!boss && !lap() && world() === 3 /* Boss der Eisringe: nur halb so viel Hilfe, Herz und Schild im Wechsel */, eng = frueh && hearts === 2 && !shield && (!!boss || course), i;
    if (spaeter.length && gabT <= 0 && lohnt() && (boss || course || sicht() > 3) && slow <= 0 && star <= 0 && !liegt(ZEIT)) { i = Math.max(0, spaeter.findIndex(function (k) { return k === "G" || k === "T"; })); fallen(spaeter.splice(i, 1)[0], rnd(-40, 40)); gabT = 10; }
    notT = not || eng ? notT + dt : 0; if (notT < 1 || hilfT > 0 || liegt("HS") || boss && !bossDa()) return;
    if (not && karg) { fallen(hilfN++ % 2 ? "S" : "H", rnd(-20, 20)); PX.pop("HILFE KOMMT!", p.x + ox, p.y - 30, "#ffb0cc"); } else if (not) { fallen("H", -16); if (frueh) fallen(boss ? "S" : "H", 18); PX.pop("HILFE KOMMT!", p.x + ox, p.y - 30, "#ffb0cc"); } else fallen("S", rnd(-24, 24)); hilfT = karg ? 32 : frueh ? 22 : 50; }
  var crateN = Math.floor(Math.random() * 3); function crate(x, y) { var K = RU.KISTEN[Math.min(2, lap())]; put(K[crateN++ % K.length], x, y); }
  /* ---------- Zwei Waffen im Gepäck ---------- */
  function held() { return sp >= 0 ? { g: sp, e: spT } : { g: wep, e: 0 }; }
  function equip(o) { if (o.g > 2) { sp = o.g; spT = o.e; } else { sp = -1; wep = o.g; } cd = Math.max(cd, .1); }
  function pick(g) { var e = g > 2 ? spM0 : 0; if (g !== gun()) { PX.fx("waffe"); alt = held(); if (!hint) hint = 5; } equip({ g: g, e: e }); }
  function swap() { if (gone || BO.an) return; if (!alt) return PX.fx("bad"); var o = held(); equip(alt); alt = o; hint = Math.min(hint, .01) || .01; PX.fx("waffe"); PX.pop(WN[gun()], p.x + ox, p.y - 22, WC[gun()]); }
  function kill(f) { f.dead = true; RU.kill(f); if (f.on) geschuetzWeg(f); kills++; chain++; chainT = 2.6; var m = Math.min(5, 1 + Math.floor(chain / 8)); if (m > mult) { PX.pop("x" + m + "!", p.x + ox, p.y - 24, "#7dffb0", 16); PX.fx("power"); } mult = m; var s = f.pts * mult * (twice > 0 ? 2 : 1); PX.add(s); if (f.pts >= 50) PX.pop("+" + s, f.x + ox, f.y); PX.boom(f.x + ox, f.y, f.r * 1.5, { g: 30, col: f.k === "rock" || f.k === "peb" || f.k === "big" ? ["#ffccaa", "#83769c", "#ab5236"] : ["#8a90ab", "#ff004d", "#ffec27"] });
    if (f.k === "big") for (var b = 0; b < 2; b++) foe("rock", f.x + (b ? 10 : -10), f.y, { vx: b ? rnd(20, 40) : rnd(-40, -20), vy: f.vy * 1.15 }); if (f.k === "rock") for (var i = 0; i < 2; i++) foe("peb", f.x + (i ? 6 : -6), f.y, { vx: i ? rnd(18, 42) : rnd(-42, -18), vy: f.vy * 1.1 }); if (f.k === "mine") for (i = 0; i < 6; i++) if (hard() > 4) shot(f.x, f.y, i * 1.047, spd() * .7, 1); if (f.k === "split") for (i = 0; i < 2; i++) foe("half", f.x + (i ? 7 : -7), f.y, { vx: i ? 95 : -95, vy: -20, path: function (f, dt) { var a = aim(f), v = 62 * hsc(); f.vx += (Math.cos(a) * v - f.vx) * dt * 1.6; f.vy += (Math.sin(a) * v - f.vy) * dt * 1.6; if (f.t > 6) f.vy = 90; f.x += f.vx * dt; f.y += f.vy * dt; } });
    if (f.k === "ice") for (i = 0; i < 5; i++) shot(f.x, f.y, i * 1.257 + f.x, spd() * .62, 3); if (f.k === "gold" || f.k === "carr") crate(f.x, f.y); if (f.k === "carr") { drop(f.x + 20, f.y); PX.boom(f.x + ox, f.y, 26); }
    if (kills % (10 + lvl * 2) === 0) drop(f.x, f.y); }
  /* Schaden an einem Gegner. thru = durchdringt Schilde (Laser, Blitz) */
  /* ---------- Plattformen: sind alle Geschütze zerstört, bricht das Schiff auseinander und stürzt ab ---------- */
  function geschuetzWeg(f) { var P = f.on; P.loch.push([f.gx, f.gy]); if (P.loch.length < P.n || P.ab) return; P.ab = .001; PX.fx("warn"); PX.shake(4); }
  /* an einer gezackten Linie in zwei Wrackteile trennen */
  function brich(P) { var w = P.im.width, h = P.im.height, m = h * rnd(.42, .56), s = rnd(-.35, .35); return [0, 1].map(function (u) { var c = PX.mk(w, h), x = c.getContext("2d"), i, y; x.drawImage(P.im, 0, 0); for (i = 0; i < w; i += 2) { y = Math.round(m + (i - w / 2) * s + (hs(i >> 3, 5) - .5) * 22 + (hs(i >> 1, 9) - .5) * 7); if (u) x.clearRect(i, 0, 2, y); else x.clearRect(i, y, 2, h); x.globalCompositeOperation = "source-atop"; x.fillStyle = hs(i, 3) > .5 ? "#ffa030" : "#c83a20"; x.fillRect(i, u ? y : y - 2, 2, 2); x.fillStyle = "#1a1018"; x.fillRect(i, u ? y + 2 : y - 5, 2, 3); x.globalCompositeOperation = "source-over"; }
      var H0 = Math.ceil(h * .56), d = PX.mk(w, H0), oy = u ? h - H0 : 0; d.getContext("2d").drawImage(c, 0, -oy); return { im: d, x: P.x, y: P.y - h / 2 + oy + H0 / 2, vx: (u ? 1 : -1) * rnd(9, 20), vy: u ? 34 : 4, a: 0, w: (u ? 1 : -1) * rnd(.3, .6), r: 44, l: u ? 1.5 : 1.9 }; }); }
  function plattform(P, dt) { var v = 34 * hsc(), i, o; if (P.st) return P.st.length ? (P.st = P.st.filter(function (z) { return wrack(z, dt, v); })).length > 0 : false; P.y += v * dt;
    if (P.loch.length && Math.random() < dt * 4 * P.loch.length) { o = PX.pick(P.loch); EF.flamme(P.x + o[0] + ox + rnd(-4, 4), P.y + o[1], Math.random() < .3 ? 2 : 1); }
    if (P.ab) { P.ab += dt; if (Math.random() < dt * (7 + P.ab * 12)) PX.boom(P.x + ox + rnd(-42, 42), P.y + rnd(-80, 80), rnd(7, 15), { col: ["#8a90ab", "#ffa300", "#454b63"] });
      if (P.ab > 1) { P.st = brich(P); EF.boom(P.x + ox, P.y, 30, {}); EF.wave(P.x + ox, P.y, 8, 200, .6); PX.shake(8); PX.freeze(.06); PX.fx("big"); o = 500 * mult * (twice > 0 ? 2 : 1); PX.add(o); PX.pop("ABSTURZ!", PX.clamp(P.x, 68, F - 68) + ox, PX.clamp(P.y, V.top + 30, H - 40), "#ffec27", 16); PX.pop("+" + o, PX.clamp(P.x, 68, F - 68) + ox, PX.clamp(P.y, V.top + 30, H - 40) + 18, "#7dffb0"); for (i = 0; i < 6; i++) drops.push({ k: "*", x: PX.clamp(P.x + Math.cos(i * 1.047) * 26, 14, F - 14), y: P.y + Math.sin(i * 1.047) * 26, t: 0 }); } }
    return P.y - P.im.height / 2 < H; }
  /* Wrackteil: trudelt, wird mit der Höhe kleiner und schlägt am Boden ein */
  function wrack(z, dt, v) { z.t = (z.t || 0) + dt; var u = z.t / z.l; z.x += z.vx * dt; z.y += (z.vy + v * (1 - u * .4)) * dt; z.a += z.w * dt; if (Math.random() < dt * 16) EF.flamme(z.x + ox + rnd(-z.r, z.r) * .6 * (1 - u * .5), z.y + rnd(-z.r, z.r) * .5 * (1 - u * .5), Math.random() < .5 ? 2 : 1); if (Math.random() < dt * 14) PX.spark(z.x + ox + rnd(-20, 20), z.y, 2, ["#5f574f", "#3a3040", "#ffa300"], 22, { t: .8, z: 2 });
    if (u < 1) return true; for (var i = 0; i < 4; i++) PX.boom(z.x + ox + rnd(-22, 22), z.y + rnd(-20, 20), rnd(14, 26), { col: ["#8a90ab", "#ff004d", "#ffec27"] }); EF.wave(z.x + ox, z.y, 6, 150, .5); PX.shake(6); narben.push({ x: z.x, y: z.y - scroll, s: Math.random() * 99 | 0, t: t }); return false; }
  /* Brandfleck am Einschlag, bleibt auf der Landschaft liegen */
  var NARB = null; function narbe(c, z, land) { if (!land) return; if (!NARB) { NARB = PX.mk(64, 50); var x = NARB.getContext("2d"), i, j; for (j = 0; j < 50; j++) for (i = 0; i < 64; i++) { var d = Math.hypot((i - 32) / 30, (j - 25) / 23) + (hs(i >> 2, j >> 2) - .5) * .4 + (hs(i, j) - .5) * .15; if (d > .95) continue; x.fillStyle = d < .3 ? "#08060c" : d < .6 ? "#140e14" : "#221a20"; x.globalAlpha = d < .7 ? .85 : .5; x.fillRect(i, j, 1, 1); } }
    var Y = z.y + Math.floor(scroll), g = Math.max(0, 1 - (t - z.t) / 7); c.drawImage(NARB, Math.round(z.x) - 32, Math.round(Y) - 25); if (g > 0) { EF.glow(c, z.x, Y, 30, "#ff5a18", g * .8); for (var k = 0; k < 9; k++) { c.fillStyle = hs(k, z.s) > .5 ? "#ff8c12" : "#a01c24"; if (hs(k, z.s + 2) < g) c.fillRect(Math.round(z.x + (hs(k, z.s + 4) - .5) * 38), Math.round(Y + (hs(k, z.s + 6) - .5) * 26), 2, 1); } } }
  function hurt(f, d, thru) { if (f.al != null && f.al < .3) return; if (f.sh > 0 && !thru) { f.sh -= d; f.sf = .08; if (f.sh <= 0) { PX.fx("boom"); PX.spark(f.x + ox, f.y + 10, 14, ["#fff", "#7dffb0", "#00e436"], 90); } return; } f.hp -= d; f.fl = .05; if (f.hp <= 0) kill(f); else PX.fx("hit"); }
  function splash(x, y, r, d) { foes.forEach(function (f) { if (!f.dead && f.y > -6 && Math.hypot(f.x - x, f.y - y) < r + f.r) hurt(f, d); }); orbs.forEach(function (o) { if (Math.hypot(o.x - x, o.y - y) < r) { o.dead = 1; PX.spark(o.x + ox, o.y, 1, ["#fff", "#7dffb0"], 30); } }); }
  function hit() { if (safe > 0 || star > 0 || gone) return; clean = false; if (shield > 0) { shield--; safe = .9; PX.fx("hit"); PX.shake(3); PX.spark(p.x + ox, p.y, 24, ["#fff", "#8fd4ff", "#29adff"], 120); return; } hearts--; chain = 0; mult = 1; if (lvl > 2) lvl--; safe = 2.2; wipe = true; if (drones) { drones--; PX.boom(p.x + ox + 16, p.y, 8); } PX.fx("hurt"); PX.shake(7); PX.boom(p.x + ox, p.y, 16, { col: ["#fff1e8", "#29adff", "#8a90ab"] }); if (hearts <= 0) { gone = true; for (var i = 0; i < 5; i++) PX.boom(p.x + ox + rnd(-14, 14), p.y + rnd(-12, 12), rnd(12, 28), { col: ["#29adff", "#8a90ab"] }); PX.over(); } }
  function bomb() { if (BO.an) return BO.salve(); if (!gone && BS.rufen()) return; if (bombs <= 0 || gone) { PX.fx("bad"); return; } bombs--; flash = .5; safe = Math.max(safe, 1.2); PX.shake(7); PX.fx("big"); orbs.forEach(function (o) { PX.spark(o.x + ox, o.y, 2, ["#fff", "#ffec27"], 40); PX.add(1); }); orbs = []; haz = haz.filter(function (z) { return /^(tun|bolt|met|wel|dark|sperre|unten)$/.test(z.k); }); foes.slice().forEach(function (f) { if (f.y > -10 && !f.dead) { f.sh = 0; f.hp -= 15; f.fl = .1; if (f.hp <= 0) kill(f); } }); BS.alle(26); EF.nova(p.x + ox, p.y, Math.max(F, H * .7)); EF.wave(p.x + ox, p.y, 9, H, .8); for (var i = 0; i < 7; i++) PX.boom(ox + rnd(20, F - 20), rnd(V.top, H * .7), rnd(16, 30)); }
  function zap() { var m = 3 + Math.floor(lvl / 2), pts = [[p.x, p.y - 10]], used = [], d = (2.2 + lvl * .25) * spM; while (m--) { var q = pts[pts.length - 1], b = null, bd = used.length ? 78 : H * .75; foes.forEach(function (f) { if (f.dead || f.y < V.top - 8 || used.indexOf(f) >= 0 || f.al != null && f.al < .3 || !used.length && f.y > p.y) return; var e = Math.hypot(f.x - q[0], f.y - q[1]); if (e < bd) { bd = e; b = f; } }); if (!b && boss) { var z = BS.nah(q[0], q[1]); if (z && used.indexOf(z.q) < 0) { used.push(z.q); pts.push([z.x, z.y]); BS.schaden(z, d * 2.2); PX.spark(z.x + ox, z.y, 2, ["#fff", "#ffec27"], 70, { t: .2 }); continue; } } if (!b) break; used.push(b); pts.push([b.x, b.y]); hurt(b, d, true); PX.spark(b.x + ox, b.y, 2, ["#fff", "#ffec27"], 70, { t: .2 }); } if (pts.length < 2) pts.push([p.x + rnd(-14, 14), p.y - rnd(40, 60)]); bolts.push({ p: pts, t: .09 }); }
  function special() { var x = p.x, y = p.y - 10, up = 1 + (lvl - 1) * .14, i; if (sp > 5) cd = RU.waffe(sp, x, y, up, lvl); else if (sp === 3) { cd = .3; for (i = 0; i < (lvl > 3 ? 2 : 1); i++) shots.push({ k: 3, x: x + (lvl > 3 ? i * 16 - 8 : 0), y: y, vx: 0, vy: -250, d: 6 * up, r: 6 }); PX.fx("plasma"); } else if (sp === 4) { cd = .13; zap(); PX.fx("blitz"); } else { cd = .19; shots.push({ k: 5, x: x, y: y, vx: 0, vy: -300, d: 2.4 * up, r: 7, hit: [], t: 0 }); PX.fx("welle"); } }
  function fire() { var x = p.x, y = p.y - 9, i, n; EF.lvl = lvl; EF.pan = PX.clamp(p.x / F * 2 - 1, -1, 1) * .3; if (sp >= 0) special(); else if (wep === 1) { cd = .15; n = lvl < 2 ? 1 : lvl < 4 ? 2 : 3; for (i = 0; i < n; i++) shots.push({ k: 1, x: x + (i - (n - 1) / 2) * 9, y: y, vx: 0, vy: -470, d: 2 + (lvl > 2 ? .6 : 0), r: 3, hit: [] }); PX.fx("laser"); } else { var A = wep === 0 ? [[0, 0], [0, .1], [0, .1, .22], [0, .09, .2, .34], [0, .08, .18, .3, .44]][lvl - 1] : [0]; cd = .115; A.forEach(function (a, k) { (k && a ? [-a, a] : [-1, 1]).forEach(function (z, j) { shots.push({ k: 0, x: x + (k && a ? (j ? 4 : -4) : z * 3), y: y, vx: k && a ? Math.sin(z) * 400 : 0, vy: -400, d: 1, r: 2 }); }); }); PX.fx("vulkan"); }
    for (i = 0; i < drones; i++) { var o = dpos(i); shots.push({ k: 0, x: o[0], y: o[1] - 5, vx: 0, vy: -400, d: .8, r: 2 }); } if (over2 > 0) cd *= .55; }
  function dpos(i) { var o = trail[Math.min(trail.length - 1, 10)] || [p.x, p.y]; return [o[0] + (i ? 19 : -19), o[1] + 5 + Math.sin(t * 4 + i * 3) * 2]; }
  /* Schüsse der kleinen Maschinen */
  function foeFire(f) { var j, a; if (RU.feuer(f)) return; if (f.k === "guns") { f.cd = Math.max(.9, 1.8 - hard() * .035); for (j = -1; j < 2; j++) shot(f.x, f.y + 10, aim(f) + j * .28, spd(), 2); PX.fx("gegner"); } else if (f.k === "tur") { f.cd = Math.max(1.3, 2.7 - hard() * .05); shot(f.x, f.y, aim(f), spd(), 0); }
    else if (f.k === "spin") { f.cd = Math.max(1.6, 3 - hard() * .035); for (j = 0; j < 5; j++) shot(f.x, f.y, f.a + j * 1.257, spd() * .72, 3); PX.fx("click"); } else if (f.k === "snip") { a = f.la == null ? aim(f) : f.la; f.la = null; f.cd = Math.max(1.9, 3 - hard() * .035); shot(f.x, f.y + 8, a, spd() * 2, 0); PX.fx("gegner"); }
    else if (f.k === "shld") { f.cd = Math.max(1.8, 2.8 - hard() * .03); for (j = 0; j < 2; j++) shot(f.x + j * 12 - 6, f.y + 8, aim(f), spd() * .95, 1); } else if (f.k === "carr") { f.cd = 1.7; for (j = -2; j < 3; j++) shot(f.x, f.y + 14, aim(f) + j * .24, spd() * .9, 2); PX.fx("gegner"); }
    else if ((f.k === "grunt" || f.k === "diver") && Math.random() < .27 + Math.min(.28, hard() * .018)) { f.cd = rnd(1.8, 3.6); shot(f.x, f.y + 5, aim(f), spd(), 1); } else f.cd = 1.2; }
  /* Gefahren der Welten */
  function hazard(dt) { var z = WORLD[world()].z; if (z && !(boss && (boss.dying || boss.k === 8)) && warp <= 0 && !course) { hzT -= dt; if (hzT < 0) { hzT = ({ bolt: 3.4, met: 2.2, ice: 4.2, gate: 9, well: 24 }[z] - Math.min(1, lap() * .5)) * rnd(.8, 1.2) * (boss ? 1.7 : 1);
        if (z === "bolt") { for (var i = 0; i < 1 + (Math.random() < .35); i++) haz.push({ k: "bolt", x: i ? rnd(12, F - 12) : PX.clamp(p.x + rnd(-30, 30), 10, F - 10), t: 0, s: Math.random() * 99 }); } else if (z === "met") haz.push({ k: "met", x: PX.clamp(p.x + rnd(-60, 60), 12, F - 12), t: 0 }); else if (z === "ice") foe("ice", rnd(14, F - 14), -16, { vx: rnd(-14, 14), vy: 48 * hsc() }); else if (z === "gate") { if (!boss) gate(); } else haz.push({ k: "well", x: rnd(40, F - 40), y: H * rnd(.36, .56), t: 0 }); } }
    haz = haz.filter(function (z) { var o = z.t; z.t += dt; if (z.k === "bolt") { if (o < .95 && z.t >= .95) { PX.fx("donner"); blitz = .5; EF.lights.push({ x: z.x + ox, y: H * .5, r: 120, i0: 2.4, i: 2.4, t: 0, l: .35, c: [.4, 1, .75] }); PX.shake(4); } if (z.t > .95 && z.t < 1.15 && Math.abs(p.x - z.x) < 9) hit(); return z.t < 1.25; } if (z.k === "met") { if (z.t > .75) { foe("met", z.x, -14, { vx: rnd(-14, 14), vy: 175 * hsc() }); return false; } return true; }
      if (RU.H[z.k]) return RU.H[z.k](z, dt); if (QU.H[z.k]) return QU.H[z.k](z, dt);
      if (z.k === "wel") return welle(z, dt);
      if (z.k === "gate") { z.y += z.v * dt; z.gx = PX.clamp(z.x + Math.sin(z.t * .8 + z.o) * 22, z.w + 6, F - z.w - 6); if (Math.abs(p.y - z.y) < 6 && Math.abs(p.x - z.gx) > z.w - 5) hit(); return z.y < H + 10; }
      if (z.k === "tun") { z.off += z.v * dt; var u = z.off - p.y, w = tw(z, u); if (w != null && p.y > 0) { var m = tc(z, u), e = p.x - m; if (Math.abs(e) > w - 6) { hit(); p.x = m + (e > 0 ? 1 : -1) * (w - 7); if (Math.abs(p.tx - m) > w) p.tx = p.x; } }
        while (z.off + 8 > z.c && z.c < z.len) { drops.push({ k: "*", x: tc(z, z.c), y: z.off - z.c, t: 0, v: z.v }); z.c += 27; } if (z.off > z.m && z.m < z.len - 120) { foe("mine", tc(z, z.m) + rnd(-.5, .5) * z.w, z.off - z.m - 12, { vx: 0, vy: z.v }); z.m += rnd(190, 260); } return z.off < z.len + H + 10; }
      if (z.k === "mill") { z.y += z.v * dt; z.a += z.w * dt; var cx = Math.cos(z.a), cy = Math.sin(z.a), X0 = p.x - z.x, Y0 = p.y - z.y, l = PX.clamp(X0 * cx + Y0 * cy, -z.r, z.r); if (Math.hypot(X0 - cx * l, Y0 - cy * l) < 6 || Math.hypot(X0, Y0) < 12) hit(); return z.y < H + z.r + 6; }
      if (z.k === "door") { z.y += z.v * dt; var h = dw(z); if (Math.abs(p.y - z.y) < 14 && Math.abs(p.x - z.x) > h - 5) { hit(); } return z.y < H + 14; }
      if (z.k === "com") { if (o < .9 && z.t >= .9) PX.fx("gegner"); if (z.t < .9) return true; var s = z.d > 0 ? -14 : F + 14; z.x = s + z.d * (z.t - .9) * 250 * hsc(); var yy = z.yy = z.y + (z.t - .9) * 16; PX.spark(z.x + ox - z.d * 5, yy, 1, ["#fff", "#8fd4ff", "#29adff", "#2b2a6b"], 18, { vx: -z.d * 60, t: .5, z: 2 }); if (Math.hypot(p.x - z.x, p.y - yy) < 11) hit(); return z.x > -30 && z.x < F + 30; }
      var k = Math.min(1, z.t, 7 - z.t), dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) + 1, g = Math.min(52, 4200 / d) * k * dt * .3 /* sanfter Zug, auf dem Handy sonst zu nervig */; if (star <= 0) { p.x += dx / d * g; p.y += dy / d * g; p.tx += dx / d * g; p.ty += dy / d * g; } if (d < 12 && k > .5) hit(); orbs.forEach(function (o) { var X = z.x - o.x, Y = z.y - o.y, e = Math.hypot(X, Y) + 1; if (e < 8 && k > .5) { o.dead = 1; return; } if (e < 90) { o.vx += X / e * 27 * k * dt; o.vy += Y / e * 27 * k * dt; } }); if (Math.random() < .4) { var a = Math.random() * 6.28; PX.spark(z.x + ox + Math.cos(a) * 30, z.y + Math.sin(a) * 30, 1, ["#ffa300", "#ff004d", "#5a1630"], 4, { vx: -Math.cos(a) * 55 - Math.sin(a) * 30, vy: -Math.sin(a) * 55 + Math.cos(a) * 30, t: .6 }); } return z.t < 7; }); }
  /* ---------- Perspektivwechsel: Kapseln einsammeln, 3D-Fahrt, mittendrin wechselt die Welt ---------- */
  function fahrtLos(kurz) { drops.forEach(function (o) { if ("HPBS".indexOf(o.k) >= 0 && !kurz) take(o.k); }); shots = []; orbs = []; foes = []; born = []; haz = []; hazNeu = []; plats = []; drops = []; queue = []; reise = 0; var s = sector + (kurz ? 0 : 1), z = WORLD[ORD[s % NW]], vq = quer && !kurz; FA = { t: kurz ? 1.3 : 0, zu: ORD[s % NW], von: vq ? [H - p.y, p.x + oy] : [p.x + ox, p.y], nach: null, q0: vq, q1: !!z.q, im: SHIP, da: !!kurz, titel: s % NW ? "SEKTOR " + (s + 1) : "DURCHLAUF " + (Math.floor(s / NW) + 1), name: z.n }; if (kurz) ziel(); PX.fx("fahrt"); }
  function ziel() { p.x = p.tx = quer ? QU.mitte(H * .78) : F / 2; p.y = p.ty = H * .78; p.b = 0; trail = []; FA.nach = quer ? [H - p.y, p.x + oy] : [p.x + ox, p.y]; }
  function fahrt(dt) { FA.t += dt; t += dt; scroll += dt * 40; EF.tick(dt); banT -= dt; flash = Math.max(0, flash - dt); if (!FA.da && FA.t > QU.WECHSEL) { FA.da = true; sector++; lay(); if (quer) QU.neu(); hzT = 5; tuneTo(WORLD[world()].t); prep(world()); ziel(); } if (FA.t > 3.3 && quer) QU.step(dt * .5); if (FA.t >= QU.DAUER) { FA = null; clearT = 1; safe = 2; nachF = 16; course = false; banner((sector % NW ? "SEKTOR " + (sector + 1) : "DURCHLAUF " + (lap() + 1))); } }
  /* Comic-Seiten (comic.js): kurz nach dem Sieg über einen Boss, jede nur einmal; das Spiel steht so lange still */
  var heft = null, heftT = 0; function blatt(id, nach) { if (window.COMIC && COMIC.neu(id)) { heft = id; heftT = nach; COMIC.vorab(id); } }
  /* Bilder der nächsten Comicseite schon während des Bosskampfs holen */
  var bossV = null; function comicVorab() { bossV = boss; if (boss && sector < 7 && window.COMIC && COMIC.neu("w" + (sector + 1))) COMIC.vorab("w" + (sector + 1)); }
  /* Outro (outro.js) nach Welt 8 im ersten Durchlauf: von selbst nur beim ersten Mal, in Testläufen der Lehrkraft immer. Die Runde hält an (PX.inst.halt sichert die Punkte), danach geht es mit Durchlauf 2 weiter oder man beendet sie.
     Fehlen die Bilder nach 6 Sekunden noch, kommt die Comicseite w8. */
  var fin = 0, finW = 0; function finaleBald() { if (!window.FILM || !window.COMIC || !WAHL && COMIC.kennt("outro")) return; fin = 2.6; finW = 0; FILM.laden("outro").catch(function () {}); }
  function finale() { if (!FILM.hat("outro")) { finW += .3; if (finW < 6) { fin = .3; return; } COMIC.merk("outro"); safe = Math.max(safe, 2.2); return COMIC.zeig(["w8"], null, { ende: "Weiter" }); }
    if (!PX.inst.halt('<p style="margin:0 0 6px;font-weight:700">Durchlauf 1 geschafft!</p><h1>Es geht weiter!</h1><p><b>Durchlauf 2: Gegenangriff</b></p><p>Neue Gegner, neue Hindernisse, neue Waffen und viele neue Punkte warten auf dich.</p><div class="big">' + Math.floor(PX.inst.score).toLocaleString("de-DE") + "</div>" + (WAHL ? "" : "<p>Deine Punkte sind schon gesichert.</p>") + '<button class="go" type="button" id="go">Weiter geht’s!</button><button class="lnk" type="button" id="aus">Runde beenden</button>', function () { safe = Math.max(safe, 2.5); })) return;
    COMIC.merk("w8"); COMIC.merk("outro"); MUS.kino = true; MUS.titel = "outro"; MUS.pegel = .8; FILM.zeig(function () { MUS.kino = MUS.titel = false; MUS.pegel = 1; var g = document.getElementById("go"); if (g) g.focus({ preventScroll: true }); }, "outro"); }
  /* Einführung (einfuehrung.js): Lage der Anzeigen in Bildschirmpunkten */
  function orte() { var q = V.s / V.r, w = V.w, R = function (X, Y, W, Hh) { return [X * q, Y * q, W * q, Hh * q]; }, sx = quer ? H - p.y : p.x + ox, sy = quer ? p.x + oy : p.y, o = { schiff: [R(sx - 13, sy - 14, 26, 28)], knoepfe: [], oben: ["snd", "ps"].map(function (n) { var b = document.getElementById(n).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }) };
    var T = PX.tastenOrte(); if (T.length) { var x0 = Math.min.apply(0, T.map(function (b) { return b.x - b.r; })), x1 = Math.max.apply(0, T.map(function (b) { return b.x + b.r; })), y0 = Math.min.apply(0, T.map(function (b) { return b.y - b.r; })), y1 = Math.max.apply(0, T.map(function (b) { return b.y + b.r; })); if (PX.unten) o.knoepfe = T.map(function (b) { return R(b.x - b.r - 3, b.y - b.r - 7, b.r * 2 + 6, b.r * 2 + 10); }); else o.knoepfe = [R(x0 - 9, y0 - 4, x1 - x0 + 11, y1 - y0 + 8)]; }
    if (side) { var Z = big(), ty = Math.ceil(TOP / Z), X = Math.round((w - side) / Z) + 9, S = function (a, b, c, d) { return R(a * Z, b * Z, c * Z, d * Z); }; o.leben = [S(4, ty + 38, 58, 27), S(X, ty + 76, 60, 64)]; o.waffe = [S(X, ty + 4, 62, 36)]; o.bomben = [S(X, ty + 76, 60, 34)]; } else { o.leben = [R(2, TOP - 4, 70, 32)]; o.waffe = [R(w - 58, TOP - 3, 56, 22)]; o.bomben = [R(2, TOP + 8, 36, 19)]; } return o; }
  function einfuehren() { var x0 = p.x, b0 = ban, c0 = banner.c; banT = 0; EINF.los({ orte: orte, schiff: function (u) { if (!quer) { p.x = p.tx = PX.clamp(x0 + u * 16, 9, F - 9); } }, ende: function () { p.x = p.tx = x0; safe = Math.max(safe, 2); einfDa = true; if (t < 3) { ban = b0; banner.c = c0; banT = 2.8; } } }); } var einfDa = false;
  function step(dt) { if (window.COMIC && COMIC.offen) return; if (window.FUNK && !BO.an) FUNK.tick(gone ? 9 : dt); if (t > .3 && !gone && !FA && !BO.an && window.EINF && EINF.will()) return einfuehren(); if (boss !== bossV) comicVorab(); if (fin > 0 && !gone && !FA && (fin -= dt) <= 0) return finale(); if (heft && !gone && !(FA && FA.t < 4) && (heftT -= dt) <= 0) { var id = heft; heft = null; safe = Math.max(safe, 2.2); return COMIC.zeig([id], null, { ende: "Weiter" }); } if (FA) return fahrt(dt); if (BO.an) { t += dt; scroll += dt * 34; banT -= dt; flash = Math.max(0, flash - dt); EF.tick(dt); deck(dt); BS.wrack(dt); if (window.FUNK) FUNK.tick(dt); FI.tick(dt); return BO.step(dt); } if (!quer) BO.suche(dt); if (reise > 0 && !gone && (reise -= dt) <= 0) return fahrtLos(); nachF = Math.max(0, nachF - dt); if (hazNeu.length) { haz = haz.concat(hazNeu); hazNeu = []; } var rdt = dt; t += dt; EF.tick(dt); var wk = wirkt(); /* Wirkungen auf Zeit laufen nur ab, solange etwas los ist */ slow = Math.max(0, slow - dt * wk); over2 = Math.max(0, over2 - dt * wk); star = Math.max(0, star - dt * wk); twice = Math.max(0, twice - dt * wk); warp = Math.max(0, warp - dt); hint = hint > .01 ? Math.max(.01, hint - dt) : hint; if (sp >= 0 && (foes.length || boss)) { spT -= dt; if (spT <= 0) { sp = -1; if (alt) { equip(alt); alt = null; } PX.fx("click"); PX.pop(WN[gun()], p.x + ox, p.y - 22, "#8fd4ff"); } } bolts = bolts.filter(function (b) { return (b.t -= dt) > 0; }); safe = Math.max(0, safe - dt); cd -= dt; mcd -= dt; banT -= dt; flash = Math.max(0, flash - dt); scroll += dt * ((boss ? 14 : flucht() ? 130 : 34) + warp * 260); chainT -= dt; if (chainT < 0 && chain) { chain = 0; mult = 1; }
    var kx = (on.right ? 1 : 0) - (on.left ? 1 : 0), ky = (on.down ? 1 : 0) - (on.up ? 1 : 0), ax = p.x, i; if (quer) { i = kx; kx = ky; ky = -i; } if (kx || ky) { var z = kx && ky ? .72 : 1; p.x += kx * 165 * z * dt; p.y += ky * 165 * z * dt; p.tx = p.x; p.ty = p.y; } else { var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), m = 330 * hsc() * dt; if (d > m) { dx *= m / d; dy *= m / d; } p.x += dx; p.y += dy; }
    p.x = PX.clamp(p.x, 9, F - 9); p.y = PX.clamp(p.y, V.top + 20, H - 14); if (quer) QU.step(dt); trail.unshift([p.x, p.y]); if (trail.length > 12) trail.pop(); if (star > 0) PX.spark(p.x + ox + rnd(-8, 8), p.y + rnd(-6, 8), 1, [PX.pick(PX.STARC)], 30, { t: .4 }); p.b += (PX.clamp((p.x - ax) / dt / 120, -1, 1) - p.b) * Math.min(1, dt * 10);
    PX.spark(p.x + ox + rnd(-1, 1), p.y + 9, Math.random() < .6 ? 1 : 0, ["#fff1e8", "#ffec27", "#ffa300", "#ff004d"], 14, { vy: 70, t: .3 });
    if (cd <= 0) fire(); if (sp < 0 && wep === 2 && mcd <= 0) { mcd = over2 > 0 ? .36 : .62; for (i = 0; i < Math.min(5, lvl + 1); i++) shots.push({ k: 2, x: p.x + (i % 2 ? 7 : -7), y: p.y, a: -1.57 + (i - lvl / 2) * .5, d: 3, r: 4, t: 2.2 }); PX.fx("rakete"); }
    dt *= slow > 0 && wk > 0 ? .42 : 1; foes = foes.concat(born); born = [];
    /* Bleibt eine Welle ewig stehen, fliegen die Letzten nach 40 s davon */ if (queue.length || boss || !foes.length || reise) stau = 0; else if ((stau += dt) > 40) { stau = 30; foes.forEach(function (f) { if (!f.on) { f.path = null; f.vx = 0; f.vy = 80; } }); }
    if (queue.length) { qt += dt; while (queue.length && qt >= queue[0][0]) { qt -= queue[0][0]; queue.shift()[1](); } clearT = .9; } else if (course && haz.length) { clearT = .9; } else if (!foes.length && !boss && !reise) { clearT -= dt; if (clearT < 0) { qt = 0; clearT = .9; if (course) { course = false; if (clean) { var bo = 500 * (1 + sector); PX.add(bo); PX.pop("FEHLERFREI +" + bo, F / 2 + ox, H * .5, "#ffec27"); drop(F / 2, V.top + 20); PX.fx("win"); clearT = 2; return; } } if (wave % 5 === 2 && ran !== wave) startCourse(); else if ((wave + 1) % 5 === 0 && BO.warte()) clearT = .4; else nextWave(); } }
    hazard(dt); foes = foes.concat(born); born = [];
    deck(dt); plats = plats.filter(function (P) { return plattform(P, dt); });
    foes = foes.filter(function (f) { if (f.dead) return false; f.t += dt; f.fl -= dt; if (f.w) f.a += f.w * dt; if (f.on) { f.x = f.on.x + f.gx; f.y = f.on.y + f.gy; } else if (f.path) f.path(f, dt); else { if (f.k === "met") PX.spark(f.x + ox, f.y - 6, Math.random() < .7 ? 1 : 0, ["#fff1e8", "#ffa300", "#ff004d", "#5a1630"], 16, { t: .4, z: 2 }); f.x += f.vx * dt; f.y += f.vy * dt; if (f.x < f.r && f.vx < 0 || f.x > F - f.r && f.vx > 0) f.vx *= -1; } if (quer && !f.on && f.wand == null && f.an == null && f.k !== "met") f.x = QU.klemm(f.x, f.y, Math.min(f.r, 12)); /* niemand steckt im Gelände */
      f.cd -= dt; var vis = f.y > V.top - 6 && f.y < H * .72; if (f.cd < 0 && vis) foeFire(f);
      if (!f.on && Math.hypot(f.x - p.x, f.y - p.y) < f.r + 4 && !gone && !(f.al != null && f.al < .5)) { if (star > 0) { f.sh = 0; f.hp -= 60 * rdt * (f.hp > 12 ? 1 : 20); f.fl = .05; if (f.hp <= 0) kill(f); } else if (safe <= 0) { hit(); f.hp -= 6; if (f.hp <= 0) kill(f); } } return !f.dead && f.y < H + 24 && f.x > -90 && f.x < F + 90; }); foes = foes.concat(born); born = []; f0();
    if (gone) return; if (boss) BS.step(dt); BS.wrack(dt); FI.tick(dt); if (gone) return;
    dt = rdt;
    if (!gone) RU.step(dt); shots = shots.filter(function (s) { if (s.k > 5) return RU.schuss(s, dt); if (s.k === 5) { s.t += dt; s.r = Math.min(24, 7 + s.t * 34); } if (s.k === 2) { s.t -= dt; var b = null, bd = 1e9; foes.forEach(function (f) { if (f.dead || f.y < 0) return; var d = Math.hypot(f.x - s.x, f.y - s.y); if (d < bd) { bd = d; b = f; } }); b = b || BS.nah(s.x, s.y); if (b) { var w = Math.atan2(b.y - s.y, b.x - s.x); s.a += Math.atan2(Math.sin(w - s.a), Math.cos(w - s.a)) * Math.min(1, dt * 8); } s.x += Math.cos(s.a) * 250 * dt; s.y += Math.sin(s.a) * 250 * dt; if (Math.random() < .5) PX.spark(s.x + ox, s.y, 1, ["#fff1e8", "#ffa300", "#5f574f"], 10, { t: .3 }); if (s.t < 0) return false; } else { s.x += s.vx * dt; s.y += s.vy * dt; }
      if (s.y < V.top - 22 || s.x < -10 || s.x > F + 10 || s.y > H + 10) return false; if (solid(s.x, s.y)) { PX.spark(s.x + ox, s.y, 2, ["#fff", WC[s.k]], 40, { t: .2 }); return false; } for (var i = 0; i < foes.length; i++) { var f = foes[i]; if (f.dead || s.hit && s.hit.indexOf(f) >= 0) continue; if (Math.abs(f.x - s.x) < f.r + s.r && Math.abs(f.y - s.y) < f.r + (s.k === 1 ? 8 : 4)) { if (f.al != null && f.al < .3) continue; if (RU.treffer(f, s)) return false; PX.spark(f.r > 15 || s.r < 6 ? s.x + ox : f.x + ox, s.y - 3, 2, ["#fff", WC[s.k]], 50, { t: .2 }); var bl = f.sh > 0; hurt(f, s.d, s.k === 1); if (s.k === 3) { PX.boom(s.x + ox, s.y, 13, { col: ["#7dffb0", "#00e436"] }); splash(s.x, s.y, 30, s.d * .7); return false; } if (s.k === 5 && bl) return false; if (s.hit) { s.hit.push(f); continue; } if (s.k === 2) PX.boom(s.x + ox, s.y, 6); return false; } }
      if (boss && BS.treffer(s)) { if (s.k === 3) { PX.boom(s.x + ox, s.y, 11, { col: ["#7dffb0", "#00e436"] }); splash(s.x, s.y, 30, 0); } return false; } return true; });
    var od = dt * (slow > 0 ? .42 : 1); orbs = orbs.filter(function (o) { if (o.dead || solid(o.x, o.y)) return false; if (o.hold) { o.hold -= od; if (o.hold <= 0) { o.hold = 0; var a = aim(o); o.vx = Math.cos(a) * o.v2; o.vy = Math.sin(a) * o.v2; } else { o.vx *= 1 - od * 2.2; o.vy *= 1 - od * 2.2; } } o.x += o.vx * od; o.y += o.vy * od; var nh = Math.hypot(o.x - p.x, o.y - p.y); if (nh < 5) { if (safe <= 0) { hit(); return false; } } else if (nh < 14 && !o.g && safe <= 0 && star <= 0 && !gone) { o.g = 1; streif(o); } return o.x > -8 && o.x < F + 8 && o.y > -12 && o.y < H + 8; }); if (wipe) { wipe = false; orbs = orbs.filter(function (o) { return Math.hypot(o.x - p.x, o.y - p.y) > 70; }); }
    nachschub(rdt);
    if (!muenz && drops.some(function (o) { return o.k === "*" && o.y > V.top; })) muenz = t + 4.5; /* Hinweis nur beim ersten Mal je Spiel */
    drops = drops.filter(function (o) { o.t += dt; if (quer) o.x = QU.klemm(o.x, o.y, 10); var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < 44) { o.x += (p.x - o.x) * dt * 7; o.y += (p.y - o.y) * dt * 7; } else if (o.v) o.y += o.v * dt; else { o.y += 30 * hsc() * dt; o.x += Math.sin(o.t * 2) * 14 * dt; } if (d < 15) { take(o.k); return false; } return o.y < H + 12; }); }
  /* Streifschuss: knapp vorbeigeflogene Schüsse laden eine Bombe auf (MUTN Stück = eine Bombe) */
  var MUTN = 25;
  function streif(o) { mut++; mutN++; PX.add(5 * mult); PX.fx("streif"); PX.spark((o.x + p.x) / 2 + ox, (o.y + p.y) / 2, 3, ["#fff", "#c56cf0", "#8fd4ff"], 60, { t: .25 }); if (mutN === 1) PX.pop("KNAPP! LÄDT DIE BOMBE", p.x + ox, p.y - 24, "#e0a0ff"); if (mut < MUTN) return; mut = 0; if (bombs < 5) { bombs++; PX.pop("BOMBE GELADEN!", p.x + ox, p.y - 24, "#e0a0ff", 16); } else { PX.add(500); PX.pop("+500", p.x + ox, p.y - 24, "#e0a0ff", 16); } PX.fx("power"); EF.wave(p.x + ox, p.y, 4, 90, .4); }
  /* Symbol mit Anzahl: Bomben und Schilde, blass bei null */
  function vorrat2(c, k, n, x, y) { c.globalAlpha = n ? 1 : .4; c.drawImage(KAPSEL.klein(k), x, y); c.globalAlpha = 1; PX.text(c, n, x + 18, y + 1, { al: "l", size: 16, c: n ? "#fff1e8" : "#83769c" }); }
  function mutBar(c, x, y, w) { if (!mutN) return; c.fillStyle = "#2b2a6b"; c.fillRect(x, y, w, 2); c.fillStyle = "#e0a0ff"; c.fillRect(x, y, Math.ceil(w * mut / MUTN), 2); }
  function f0() { if (star > 0 && boss && !boss.dying && Math.abs(p.x - boss.x) < boss.hw && p.y < boss.y + boss.bot + 14) BS.alle(.4); }
  PX.STARC = ["#ff004d", "#ffa300", "#ffec27", "#00e436", "#29adff", "#ff77a8"];
  function take(k) { var s; if (k === "*") { PX.add(15 * mult); PX.fx("coin"); PX.spark(p.x + ox, p.y - 6, 4, ["#fff", "#ffec27"], 50, { t: .25 }); return; } if (+k) { pick(+k); s = WN[sp] + "!"; PX.add(75); PX.pop("FUNDWAFFE", p.x + ox, p.y - 36, WC[sp]); } else if (k === "D") { if (drones > 1) PX.add(150); drones = Math.min(2, drones + 1); s = "BEGLEITER"; } else if (k === "T") { slow = 6; s = "ZEITLUPE"; } else if (k === "E") { over2 = 8; s = "TURBOFEUER"; } else if (k === "G") { star = 6; s = "UNVERWUNDBAR"; } else if (k === ">") { var fw = flucht(); if (fw) fw.lv = Math.max(.1, fw.lv - .11); EF.wave(p.x + ox, p.y + 20, 4, 90, .4); PX.spark(p.x + ox, p.y + 10, 26, ["#fff", "#8fd4ff", "#29adff"], 150, { a: 1.57, sp: .9, t: .5 }); s = "SCHUB!"; } else if (k === "X") { twice = 14; s = "DOPPELTE PUNKTE"; } else if (k === "H") { hearts = Math.min(5, hearts + 1); s = "REPARIERT"; } else if (k === "S") { shield = Math.min(3, shield + 1); s = "SCHILD"; } else if (k === "B") { bombs = Math.min(5, bombs + 1); s = "BOMBE"; } else { if (k !== "P") pick("VLR".indexOf(k)); if (lvl === 5) PX.add(100); lvl = Math.min(5, lvl + 1); s = WN[gun()] + " " + lvl; } PX.add(25); PX.fx("power"); PX.pop(s, p.x + ox, p.y - 22, "#7dffb0"); PX.spark(p.x + ox, p.y, 16, ["#fff", "#ffec27", "#7dffb0"], 90); }
  /* Welten in Seitenansicht (quer.js) */
  var QU = QUER({ get F() { return F; }, get H() { return H; }, get oy() { return oy; }, get p() { return p; }, get foes() { return foes; }, get haz() { return haz; }, get hazNeu() { return hazNeu; }, get orbs() { return orbs; }, get drops() { return drops; }, get boss() { return boss; }, get star() { return star; }, welt: function () { return WORLD[world()].q ? world() : 6; }, lap: lap, banner: banner, eng: function () { return haz.some(function (z) { return z.k === "eng"; }); }, ruhig: function () { return course || !!FA || reise > 0 || clearT > 1.2; }, foe: foe, q: q, hit: hit, hsc: hsc });
  /* Neues ab dem zweiten Durchlauf (runden.js) */
  var RU = RUNDEN({ get F() { return F; }, get H() { return H; }, get ox() { return ox; }, get p() { return p; }, get foes() { return foes; }, get born() { return born; }, get haz() { return haz; }, get hazNeu() { return hazNeu; }, get orbs() { return orbs; }, get shots() { return shots; }, get drops() { return drops; }, get boss() { return boss; }, get star() { return star; }, get sp() { return sp; }, spaet: [],
    foe: foe, q: q, shot: shot, hit: hit, hsc: hsc, spd: spd, banner: banner, rush: rush, zig: zig, splash: splash, hurt: hurt, put: put, nimm: function (o) { drops = drops.filter(function (d) { return d !== o; }); }, halt: function (x, y, a, v, z, v2) { shot(x, y, a, v, 1); var o = orbs[orbs.length - 1]; if (o) { o.hold = z; o.v2 = v2; } }, ziele: function () { return boss ? BS.ziele() : []; }, schaden: function (z, d) { if (boss) BS.schaden(z, d); } });
  /* Bosse (bosse.js) */
  var BO = BONUS({ get F() { return F; }, get H() { return H; }, get ox() { return ox; }, get p() { return p; }, get boss() { return boss; }, get sector() { return sector; }, get scroll() { return scroll; }, get warp() { return warp; }, get ruhig() { return course || !!boss || !!FA || reise > 0 || warp > 0 || gone; }, banner: banner, narbe: function (x, y) { narben.push({ x: x, y: y - scroll, s: Math.random() * 99, t: t }); if (narben.length > 26) narben.shift(); }, bild: function (k) { return { grunt: GRUNT, diver: DIVER, guns: GUNS, carr: CARR }[k]; },
    get bs() { return BS; }, funk: funk, herz: function () { if (hearts > 1) { hearts--; wipe = true; } clean = false; PX.fx("hurt"); }, geheim: function () { blatt("geheim", 3.4); }, leeren: function () { drops.forEach(function (o) { if ("HPBS".indexOf(o.k) >= 0) take(o.k); }); shots = []; orbs = []; foes = []; born = []; haz = []; hazNeu = []; plats = []; drops = []; }, schutz: function () { safe = Math.max(safe, 1.5); }, fertig: function (ramm) { if (ramm) { safe = 2.5; trail = []; cd = .2; return; } /* Beute für den Bosskampf */ ["H", "P", "B", "S"].forEach(function (k, i) { drops.push({ k: k, x: F * (.2 + i * .2), y: V.top + 30, t: 0 }); }); safe = 3; clearT = 3; trail = []; cd = .2; } });
  /* Funkspruch über dem Wal bzw. dem Schiff, der Graf meldet sich unter dem Boss */
  function funk(wer, s, d, y) { if (window.FUNK) { var q = V.s / V.r; if (wer === "graf") FUNK.sag(wer, s, d, (boss ? Math.max(V.top + 60, boss.y + boss.bot + 20) : V.top + 60) * q, true); else FUNK.sag(wer, s, d, (y || Math.min(p.y - 34, H - 90)) * q); } }
  /* Finale in Welt 8 (finale.js) */
  var FI = FINALE({ get F() { return F; }, get H() { return H; }, get ox() { return ox; }, get p() { return p; }, get boss() { return boss; }, get foes() { return foes; }, get orbs() { return orbs; }, get shots() { return shots; }, get bs() { return BS; }, get bo() { return BO; }, ort: ((document.currentScript || {}).src || "/academy/arcade/sternenhagel/").replace(/[^\/]*$/, ""),
    lap: lap, hsc: hsc, foe: foe, shot: shot, funk: funk, banner: banner, leer: function () { BSG.leer(); }, punkte: function (n, x, y) { BSG.punkte(n, x, y); }, gabe: function (k, x, y) { BSG.gabe(k, x, y); }, zieh: function (x, y) { BSG.zieh(x, y); }, turbo: function (n) { over2 = Math.max(over2, n); },
    herz: function () { if (hearts > 1) { hearts--; wipe = true; } clean = false; PX.fx("hurt"); }, schiff: function (c, x, y) { c.drawImage(SHIP, Math.round(x - SHIP.width / 2), Math.round(y - SHIP.height / 2)); EF.glow(c, x, y + 11, 13, "#ff8020", .5); }, fertig: function () { safe = 2.5; trail = []; cd = .2; } }); FI.dazu(RU.D);
  var BSG, BS = BOSSE(BSG = { get fin() { return FI; }, kennt: function () { return BO.kennt(); },
    /* Nach der Singularität übernimmt der eigentliche Endboss */ wechsel: function (b, x, y) { boss = b; flash = .52; var s = 2000 * (twice > 0 ? 2 : 1); PX.add(s); PX.pop("+" + s, x + ox, y, "#7dffb0", 16); haz = []; orbs = []; ["H", "P", "B"].forEach(function (k, i) { drops.push({ k: k, x: PX.clamp(x + (i - 1) * 24, 14, F - 14), y: y, t: 0 }); }); },
    funk: function (w, s, d) { funk(w, s, d); }, wal: function () { BO.rammlos(); }, haz: function (o) { hazNeu.push(Object.assign({ t: 0 }, o)); }, zusatz: function (b, dt, v) { RU.boss(b, dt, v); }, eng: function () { return RU.eng(); }, lap: lap, get F() { return F; }, get H() { return H; }, get ox() { return ox; }, get p() { return p; }, shot: shot, spd: spd, hit: hit, banner: banner, farbe: function (k) { return WC[k]; }, kraft: function (n) { var l = lap(), i = sector % NW; return l > 1 ? 1900 + ((l - 2) * NW + i) * 60 : l ? 1500 + i * 80 : (KRAFT[0] + (1 + i * 5 / 7) * KRAFT[1]) * 2.34; },
    punkte: function (n, x, y) { n *= mult * (twice > 0 ? 2 : 1); PX.add(n); PX.pop("+" + n, x + ox, y - 8); }, gabe: function (k, x, y) { drops.push({ k: k, x: PX.clamp(x, 14, F - 14), y: y, t: 0 }); },
    leer: function () { orbs.forEach(function (o) { PX.spark(o.x + ox, o.y, 2, ["#fff", "#ffec27"], 40); }); orbs = []; foes.forEach(function (f) { if (f.y > -10 && !f.dead) { f.sh = 0; f.hp = 0; kill(f); } }); haz = []; }, safe: function (s) { safe = Math.max(safe, s); }, blitz: function (f) { flash = Math.max(flash, f); },
    zahl: function (k) { return foes.concat(born).filter(function (f) { return f.k === k && !f.dead; }).length; }, sucher: function (x, y) { foe("seek", x, y, { path: seek }); }, schwarm: function (x, y) { foe("kami", x, y, { path: rush }); }, brocken: function (x) { foe("ice", x, -14, { vx: rnd(-14, 14), vy: 50 * hsc() }); }, sog: function () { if (!haz.length) haz.push({ k: "well", x: rnd(40, F - 40), y: H * .56, t: 0 }); },
    halt: function (x, y, a, v, z, v2) { shot(x, y, a, v, 1); var o = orbs[orbs.length - 1]; if (o) { o.hold = z; o.v2 = v2; } }, zieh: function (x, y) { if (star > 0) return; p.x += x; p.y += y; p.tx += x; p.ty += y; },
    sieg: function (x, y) { boss = null; flash = .52; var s = (1000 + 500 * sector) * (twice > 0 ? 2 : 1); PX.add(s); PX.pop("+" + s, x + ox, y, "#7dffb0", 16); drops.push({ k: "H", x: PX.clamp(x - 24, 14, F - 14), y: y, t: 0 }, { k: "P", x: PX.clamp(x, 14, F - 14), y: y, t: 0 }, { k: "B", x: PX.clamp(x + 24, 14, F - 14), y: y, t: 0 }); haz = []; if (sector < 7) blatt("w" + (sector + 1), 2.6); else if (sector === 7) finaleBald(); if (tokenPlus()) PX.pop("TOKEN +1", x + ox, y - 22, "#ffec27", 16); crate(F / 2, V.top + 20); clearT = 3.4; PX.fx("power"); if (WORLD[ORD[(sector + 1) % NW]].q ? !quer : quer) { reise = 3.6; QU.vorTunnel(ORD[(sector + 1) % NW]); return; } sector++; hzT = 5; warp = 2.4; tuneTo(WORLD[world()].t); prep(world()); banner(sector % NW ? "SEKTOR " + (sector + 1) : "DURCHLAUF " + (lap() + 1)); } }), KRAFT = [130, 90];

  /* Breite Seitentafeln (großer Bildschirm): Anzeigen doppelt so groß */
  function big() { return side >= 200 && V.h >= V.top + 400 ? 2 : 1; }
  function tablet(c, w, h) { if (!panel) { panel = PX.mk(side, h); var x = panel.getContext("2d"), i, y, R = function (f, X, Y, W, Hh) { x.fillStyle = f; x.fillRect(X, Y, W, Hh); }, M = ["#1b1e34", "#252a45", "#323958", "#454e70", "#6a759a", "#a8b4d4"], T0 = V.top, SW = side - 13, SH = 170 * big();
      for (y = 0; y < h; y++) for (i = 0; i < side - 8; i++) R(M[(hs(Math.floor(i / 9), y) > .72 ? 1 : 0) + (i > side - 20 ? 1 : 0)], i, y, 1, 1); [["#0b0b1e", 1], [M[5], 1], [M[4], 2], [M[3], 2], [M[1], 1], ["#0b0b1e", 1]].reduce(function (X, q) { R(q[0], X, 0, q[1], h); return X + q[1]; }, side - 8);
      for (y = 0; y < h; y += 40) { R("#0b0b1e", 0, y, side - 8, 1); R(M[3], 0, y + 1, side - 8, 1); }
      R("#0b0b1e", 2, T0 - 3, SW + 3, SH + 5); R(M[4], 2, T0 + SH + 2, SW + 4, 1); R(M[4], SW + 5, T0 - 3, 1, SH + 5); for (y = 0; y < SH; y++) R(y % 2 ? "#0d1238" : "#101746", 4, T0 - 1 + y, SW - 1, 1); R("#1c2a6a", 4, T0 - 1, SW - 1, 1);
      var sy = T0 + SH + 12; for (y = sy; y < h - 8; y++) for (i = 0; i < 4; i++) R(["#ff004d", "#ffa300", "#ffec27", "#29adff"][i], side - 24 - i * 5 - Math.round((y - sy) * .45), y, 3, 1); [[4, 4], [side - 15, 4], [4, h - 7], [side - 15, h - 7]].forEach(function (q) { R("#0b0b1e", q[0], q[1], 4, 4); R(M[4], q[0], q[1], 3, 3); R(M[5], q[0], q[1], 1, 1); }); }
    if (!PX.glows && PX.light) { PX.light.clearRect(0, 0, side, h); PX.light.clearRect(w - side, 0, side, h); }
    c.drawImage(panel, 0, 0); c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(panel, 0, 0); c.restore(); }
  /* Leisten oben und unten in der Seitenansicht (Hochformat) */
  var pultBild = null; function malPult(c, w, h, T) { var id = w + "x" + h + "x" + oy + "x" + F, y1 = oy + F; if (!pultBild || pultBild.id !== id) { pultBild = PX.mk(w, h); pultBild.id = id; var x = pultBild.getContext("2d"), i, y, M = ["#1b1e34", "#252a45", "#323958", "#454e70", "#6a759a", "#a8b4d4"], R = function (f, X, Y, W, Hh) { x.fillStyle = f; x.fillRect(X, Y, W, Hh); };
      for (y = 0; y < h; y++) if (y < oy || y >= y1) for (i = 0; i < w; i += 3) R(M[hs(Math.floor(i / 9), y) > .72 ? 1 : 0], i, y, 3, 1); [[oy - 6, 1], [y1 + 5, -1]].forEach(function (q) { [["#0b0b1e", 0], [M[4], 1], [M[5], 2], [M[3], 3], [M[1], 4], ["#0b0b1e", 5]].forEach(function (z) { R(z[0], 0, q[0] + z[1] * q[1], w, 1); }); }); for (i = 9; i < w; i += 34) [oy - 12, y1 + 10].forEach(function (Y) { R("#0b0b1e", i, Y, 3, 3); R(M[4], i, Y, 2, 2); R(M[5], i, Y, 1, 1); });
      for (i = 0; i < 4; i++) R(["#ff004d", "#ffa300", "#ffec27", "#29adff"][i], w * .5 - 26, h - 12 + i * 2, 52, 1); }
    c.drawImage(pultBild, 0, 0); var m = PX.unten; PX.text(c, "SEKTOR", w / 2, m - 12, { c: "#8fd4ff" }); PX.text(c, sector + 1, w / 2, m - 1, { size: 16, c: "#ffec27" }); if (PX.isTouch()) { var r = PX.tastenR(); if (h - y1 > r * 2 + 22) { PX.text(c, "BOMBE", w * .8, m + r + 4, { c: "#e0a0ff" }); PX.text(c, "WAFFE", w * .2, m + r + 4, { c: "#8fd4ff" }); } }
    if (PX.glows) QU.saum(oy, y1); else if (PX.light) { PX.light.clearRect(0, 0, w, oy); PX.light.clearRect(0, y1, w, h - y1); } }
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
    if (z.k === "tun") { im = z.fels ? fels(world()) : wall(world()); for (y = 0; y < h; y++) { var u = z.off - y, w = tw(z, u); if (w == null) continue; var m = tc(z, u), L = Math.round(m - w), R = Math.round(m + w), v = ((Math.floor(-u) % GH) + GH) % GH, g = Math.floor(u / 6) % 4 === 0; if (L > 0) { c.fillStyle = "rgba(4,3,14,.42)"; c.fillRect(L, y, 10, 1); c.drawImage(im, 0, v, L, 1, 0, y, L, 1); c.fillStyle = "#0b0b1e"; c.fillRect(L - 4, y, 1, 1); c.fillStyle = g ? "#ffec27" : "#8a90ab"; c.fillRect(L - 3, y, 2, 1); c.fillStyle = "#fff1e8"; c.fillRect(L - 1, y, 1, 1); c.fillStyle = PLC[world()][0]; c.fillRect(L, y, 3, 1); } if (R < F) { c.drawImage(im, R, v, F - R, 1, R, y, F - R, 1); c.fillStyle = "#fff1e8"; c.fillRect(R, y, 1, 1); c.fillStyle = g ? "#ffec27" : "#8a90ab"; c.fillRect(R + 1, y, 2, 1); c.fillStyle = "#0b0b1e"; c.fillRect(R + 3, y, 1, 1); c.fillStyle = PLC[world()][3]; c.fillRect(R - 3, y, 3, 1); } } }
    else if (z.k === "mill") { var cx = Math.cos(z.a), cy = Math.sin(z.a), X = cx * z.r, Y = cy * z.r; for (i = -3; i < 4; i++) EF.glow(c, x + X * i / 3, y + Y * i / 3, 19, "#ff2050", .5); [[5, "#7a0a34"], [3, "#ff2f5a"], [1, Math.floor(T * 20) % 2 ? "#fff" : "#ffc0d0"]].forEach(function (q) { PX.line(c, x - X - (q[0] >> 1), y - Y - (q[0] >> 1), x + X - (q[0] >> 1), y + Y - (q[0] >> 1), q[1], q[0]); }); [-1, 1].forEach(function (s) { PX.disc(c, x + X * s, y + Y * s, 5, "#0b0b1e"); PX.disc(c, x + X * s, y + Y * s, 4, "#8a90ab"); PX.disc(c, x + X * s, y + Y * s, 2, "#ffec27"); }); PX.disc(c, x, y, 10, "#0b0b1e"); PX.disc(c, x, y, 9, "#454b63"); PX.disc(c, x - 1, y - 1, 7, "#8a90ab"); PX.disc(c, x, y, 4, "#0b0b1e"); PX.disc(c, x, y, 3, Math.floor(T * 5) % 2 ? "#ffec27" : "#ff004d"); }
    else if (z.k === "door") { im = wall(world()); var d = dw(z); [[0, Math.round(z.x - d)], [Math.round(z.x + d), F]].forEach(function (q, n) { var W = q[1] - q[0]; if (W <= 0) return; c.fillStyle = "#0b0b1e"; c.fillRect(q[0], y - 10, W, 20); c.drawImage(im, n ? 0 : F - W, 0, W, 16, q[0], y - 8, W, 16); c.fillStyle = "#c2c3c7"; c.fillRect(q[0], y - 9, W, 1); var e = n ? q[0] : q[1] - 10; for (i = 0; i < 18; i++) for (var j = 0; j < 10; j++) { c.fillStyle = (i + j >> 2) % 2 ? "#ffec27" : "#0b0b1e"; c.fillRect(e + j, y - 9 + i, 1, 1); } }); }
    else if (z.t < .9) { y = Math.round(z.y); c.fillStyle = Math.floor(T * 12) % 2 ? "#8fd4ff" : "#2a5a90"; for (i = 0; i < F; i += 9) c.fillRect(i, y, 4, 1); PX.text(c, "!", z.d > 0 ? 8 : F - 8, y - 11, { c: "#ffec27" }); }
    else { y = Math.round(z.yy); EF.glow(c, x, y, 30, "#3090ff", .9); PX.disc(c, x, y, 8, "#0b0b1e"); PX.disc(c, x, y, 7, "#29adff"); PX.disc(c, x + z.d, y, 5, "#8fd4ff"); PX.disc(c, x + z.d * 2, y - 1, 3, "#fff"); } }
  function effects(c, x, y, al) { var an = wirkt() > 0; /* angehaltene Wirkungen erscheinen blasser */ [["T", slow, 6], ["E", over2, 8], ["G", star, 6], ["X", twice, 14]].forEach(function (e) { if (e[1] <= 0) return; c.globalAlpha = an ? 1 : .5; c.drawImage(KAPSEL.klein(e[0]), x - 1, y - 2); c.globalAlpha = 1; c.fillStyle = "#0b0b1e"; c.fillRect(x, y + 14, 13, 3); c.fillStyle = "#7dffb0"; c.fillRect(x, y + 14, Math.ceil(13 * e[1] / e[2]), 2); x += al * 17; }); }
  /* Wetter je Welt: Staub, Regen, Funkenflug, Schnee, Neonregen, Sog zum Schwarzen Loch */
  function wetter(c, k, T, h) { var i, x, y, a, r, m = function (v, n) { return ((v % n) + n) % n; };
    if (k === 0) for (i = 0; i < 20; i++) { x = m(hs(i, 3) * F + Math.sin(T * .7 + i) * 16, F); y = m(hs(i, 5) * h + scroll * (.7 + hs(i, 6) * .9), h); c.fillStyle = i % 4 ? "#8a5ac0" : "#ff9ad0"; c.fillRect(Math.round(x), Math.round(y), 1, 1); if (i % 4 === 0) EF.glow(c, x, y, 7, "#ff50b0", .35 + .25 * Math.sin(T * 2 + i)); }
    else if (k === 1 || k === 4) for (i = 0; i < 34; i++) { var v = 300 + hs(i, 2) * 160; y = m(hs(i, 5) * (h + 20) + T * v, h + 20) - 10; x = m(hs(i, 3) * F - y * .22 + T * 9, F); c.fillStyle = k === 1 ? (i % 3 ? "#2a7a74" : "#6ad0b8") : i % 5 ? "#3a3a78" : i % 2 ? "#c03a90" : "#30a8b8"; for (a = 0; a < 3; a++) c.fillRect(Math.round(x) - a, Math.round(y) + a * 3, 1, 3); }
    else if (k === 2) for (i = 0; i < 30; i++) { x = m(hs(i, 3) * F + Math.sin(T + i) * 12, F); y = m(hs(i, 5) * h + scroll * .9 - T * 22 * (hs(i, 9) - .3), h); c.fillStyle = i % 3 ? "#ff7a2a" : "#ffd050"; c.fillRect(Math.round(x), Math.round(y), i % 7 ? 1 : 2, 1); if (i % 5 === 0) EF.glow(c, x, y, 8, "#ff6a20", .5 + .3 * Math.sin(T * 5 + i)); }
    else if (k === 3) for (i = 0; i < 40; i++) { r = hs(i, 6); x = m(hs(i, 3) * F + T * (10 + r * 18) + Math.sin(T * 1.3 + i) * 7, F); y = m(hs(i, 5) * h + T * (26 + r * 46) + scroll * .4, h); c.fillStyle = r > .6 ? "#eaffff" : "#7ab4d8"; c.fillRect(Math.round(x), Math.round(y), r > .85 ? 2 : 1, r > .85 ? 2 : 1); }
    else for (i = 0; i < 34; i++) { r = 1 - m(hs(i, 3) + T * (.05 + hs(i, 7) * .05), 1); a = hs(i, 5) * 6.283 + (1 - r) * 3.4; r = 34 + r * r * h * .7; x = F / 2 + Math.cos(a) * r; y = h * .31 + Math.sin(a) * r * .8; c.fillStyle = r < 90 ? "#ffd080" : i % 3 ? "#7a4a3a" : "#c88a5a"; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x + Math.sin(a) * 2), Math.round(y - Math.cos(a) * 2), 1, 1); } }
  /* Pixel-Landschaft; ruckelt sie auf einem schwachen Gerät dauerhaft, übernimmt der einfache gemalte Himmel */
  var off = 0, last = 0, avg = 16, lag = 0; try { off = +sessionStorage.getItem("sh-flach") || 0; } catch (e) {}
  function floor(c, k, h, T, menu) { if (off) return false; var n = performance.now(), d = n - last; last = n; if (!menu && d < 120 && !flucht()) { avg += (d - avg) * .06; lag = avg > 34 ? lag + d : 0; if (lag > 3000) { off = 1; try { sessionStorage.setItem("sh-flach", 1); } catch (e) {} } }
    var L = menu ? [] : EF.lights.slice(-7).map(function (l) { return { x: l.x - ox, y: l.y, r: l.r, i: l.i || 0, c: l.c }; }); if (!menu && !gone) L.push({ x: p.x, y: p.y + 14, r: 13, i: .5, c: [1, .5, .2] }); var fl = menu ? null : flucht(); if (fl) L.unshift({ x: F / 2, y: fl.y - 10, r: 130, i: 1.1, c: FLU[fl.s].l }); if (boss && !menu) { var hell = boss.wp || boss.beams.some(function (z) { return z.t > z.tel; }); L.push({ x: boss.wp ? boss.wp.t < .45 ? boss.wp.a : boss.wp.b : boss.x, y: boss.wp || !hell ? boss.y + 60 : h * .6, r: hell ? 60 : 44, i: hell ? 1.2 : .7, c: hell && boss.k !== 8 ? [.3, .7, 1] : [1, .35, .3] }); }
    BODEN.dunkel = dunkel; BODEN.blitz = Math.min(.9, flash * 1.2 + (blitz > 0 ? blitz * 2 : 0)); BODEN.wellen = EF.waves;
    return BODEN.draw(k, F, h, scroll * (k < 5 ? 1 : .6), T, L, ox); }
  var RUND = /^(rock|peb|big|ice|met|mine|seek|spin|tur|gen|schutt|fass)$/; /* sehen von allen Seiten gleich aus */
  function draw(c, w, h, mode) { lay(); if (window.FUNK && (mode === "menu" || mode === "end")) FUNK.weg(); var sh = h, T = PX.time(); SHIP = STAFFEL[Math.floor(T * 9) % STAFFEL.length]; var i, menu = mode === "menu", k = menu ? 0 : world(), w0 = WORLD[k]; if (menu) scroll += .5; if (quer) { h = H; BODEN.wellen = EF.waves.map(function (v) { return Object.assign({}, v, { x: H - v.y, y: v.x + oy }); }); EF.off = 0; QU.hinten(c, T, w, sh); } c.save(); if (quer) { c.transform(0, 1, -1, 0, H, oy); PX.quer.an = true; } else c.translate(ox, 0); EF.off = ox; var land = quer ? false : floor(c, k, h, T, menu); if (!land && !quer) { c.drawImage(sky(k), 0, 0);
    w0.p.forEach(function (n, i) { var P = PLN[n], y = i ? (scroll * .1 + h * .6) % (h + 160) - 80 : (scroll * .16 + h * .25) % (h + 260) - 90; c.drawImage(P, Math.round(F * (i ? .12 : .66) - (n === 0 && i ? 30 : 0)), Math.round(y)); });
    if (w0.g) { var gr = ground(k), gy = Math.floor(scroll * (w0.p.length ? .8 : .55)) % GH - GH; for (; gy < h; gy += GH) c.drawImage(gr, 0, gy); } }
    if (k === 4 && !land) for (i = 0; i < 26; i++) { var cy = i % 2, L = cy ? ((T * (24 + i) + i * 47) % (h + 20)) - 10 : 0, cx = Math.floor(hs(i, 7) * F / 32) * 32 + (i % 4 > 1 ? 1 : 3); if (cy) { c.fillStyle = i % 4 > 1 ? "#ff5a7a" : "#ffe0a0"; c.fillRect(cx, Math.round(i % 4 > 1 ? h - L : L), 1, 2); } }
    if (w0.hole && !land) hole(c, F / 2, h * .3, T);
    var wl = !quer && warp > 0 && !menu ? Math.round(Math.sin(Math.min(1, warp / 2.4) * 3.14) * 26) : 0; if (!land && (w0.p.length || w0.hole) || wl) stars.forEach(function (s) { var y = (s[1] * (h + 10) + scroll * s[2] * 3) % (h + 10) - 5; c.fillStyle = s[2] > .8 ? "#fff" : s[2] > .4 ? "#8f98d8" : "#4b4f8f"; c.fillRect(Math.floor(s[0] * F), Math.floor(y), 1, (s[2] > .8 ? 3 : 1) + Math.round(wl * s[2])); });
    if (!menu) narben.forEach(function (z) { narbe(c, z, land && k < 5); });
    if (land && !menu) GEB.draw(c, k, scroll, F, h, T, dunkel);
    if (land && k < 5) { plats.forEach(function (q) { if (q.st) q.st.forEach(function (s) { var u = 1 - (s.t || 0) / s.l; EF.shadow(c, s.im, s.x + 16 * u, s.y + 26 * u, s.a, .45); }); else EF.shadow(c, q.im, q.x + 16, q.y + 26, 0, .45); }); foes.forEach(function (f) { if (!f.on && f.y > -20) EF.shadow(c, f.im, f.x + 13, f.y + 21, f.w ? Math.round(f.a * 5) / 5 : f.va != null ? f.a : 0, .4 * (f.al == null ? 1 : f.al)); }); BS.schatten(c); if (!gone && !BO.an) EF.shadow(c, SHIP, (menu ? F / 2 : p.x) + 13, (menu ? h * .8 : p.y) + 21, 0, .42); }
    if (!menu) { BO.unten(c, T); if (!quer) FI.unten(c, T); } if (quer) QU.vor(c, T); else wetter(c, k, T, h);
    haz.forEach(function (z) { if (z.k === "wel") return; if (RU.Z[z.k]) return RU.Z[z.k](c, z, T, h); if (QU.H[z.k]) return QU.Z[z.k] && QU.Z[z.k](c, z, T); (/^(tun|mill|door|com)$/.test(z.k) ? drawObs : drawHaz)(c, z, T, h); });
    plats.forEach(function (q) { if (q.st) return q.st.forEach(function (s) { var u = (s.t || 0) / s.l; PX.put(c, s.im, s.x, s.y, { a: s.a, z: 1 - u * .45 }); EF.glow(c, s.x, s.y, 50, "#ff6a20", .55); }); if (q.ab) { c.save(); c.translate(Math.round(rnd(-1.4, 1.4)), 0); } c.drawImage(EF.side(q.im, 9), Math.round(q.x - q.im.width / 2), Math.round(q.y - q.im.height / 2)); PX.put(c, q.im, q.x, q.y); if (q.ab) c.restore(); });
    RU.vor(c, T);
    foes.forEach(function (f) { var o = { flash: f.fl > 0 }; if (f.al != null) c.globalAlpha = Math.max(.1, Math.floor(f.al * 6) / 6); if (f.tg) { PX.line(c, f.x, f.y, f.tg.x, f.tg.y, Math.floor(T * 12) % 2 ? "#7dffb0" : "#00a040"); } if (f.k === "snip" && f.cd < .9 && f.y > V.top - 6) { var sa = f.la == null ? aim(f) : f.la, q; c.fillStyle = f.cd < .5 ? "#ff004d" : "#a02048"; for (q = 12; q < h * 1.2; q += f.cd < .5 ? 3 : 6) c.fillRect(Math.round(f.x + Math.cos(sa) * q), Math.round(f.y + Math.sin(sa) * q), 1, 1); } if (f.w || f.va != null) o.a = f.w ? Math.round(f.a * 5) / 5 : f.a; PX.put(c, quer && !RUND.test(f.k) ? QU.seit(f.im) : f.im, f.x, f.y, o); c.globalAlpha = 1; if (f.sh > 0) for (var z = -9; z < 10; z++) { var zz = Math.round(Math.sqrt(150 - z * z) - 1); c.fillStyle = f.sf > 0 ? "#fff" : f.sh < 4 ? "#ffa300" : "#7dffb0"; c.fillRect(Math.round(f.x) + z, Math.round(f.y) + zz, 1, 2); } f.sf = (f.sf || 0) - .016; if (f.k === "carr") { PX.disc(c, f.x, f.y + 6, 4, "#0b0b1e"); PX.disc(c, f.x, f.y + 6, 3, Math.floor(T * 5) % 2 ? "#ffec27" : "#ff004d"); if (f.hp < f.max) PX.bar(c, f.x - 21, f.y - 28, 40, f.hp / f.max, "#ff004d"); } if (f.k === "gold" && Math.random() < .2) PX.spark(f.x + ox + rnd(-10, 10), f.y + rnd(-4, 4), 1, ["#fff", "#ffec27"], 8, { t: .4 }); if (f.k === "tur" && f.fl <= 0) { var a = aim(f); PX.line(c, f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3, f.x + Math.cos(a) * 9, f.y + Math.sin(a) * 9, "#c2c3c7", 2); } if (f.k === "seek") { PX.circle(c, f.x, f.y, 11 + (f.arm ? Math.floor(T * 16) % 3 * 2 : 0), f.arm ? (Math.floor(T * 16) % 2 ? "#fff" : "#ff004d") : "#ffa300"); PX.disc(c, f.x, f.y, 2, f.arm ? "#ff004d" : "#ffec27"); } if (f.k === "mine" && Math.floor(T * 4 + f.x) % 2) PX.disc(c, f.x, f.y, 2, "#ff77a8"); if ((f.k === "kami" || f.k === "diver") && Math.floor(T * 20) % 2 && f.va == null) { c.fillStyle = "#8fd4ff"; c.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 8, 2, 3); } });
    RU.nach(c, T); BS.draw(c, h, T); if (quer) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); PX.quer.an = false; QU.gelaende(c, T); PX.quer.an = true; c.restore(); } if (!menu) RU.dunkel(c, h, T);
    drops.forEach(function (o) { var y = Math.round(o.y), x = Math.round(o.x); if (o.k === "*") { /* grüner Leuchtring = einsammeln; ein Lichtlauf zieht die Münzstraße entlang */ var lz = Math.pow(.5 + .5 * Math.sin(T * 5 + o.y * .035), 3); EF.glow(c, x, y, 16, "#30ff90", .5 + .35 * lz); PX.circle(c, x, y, 7, lz > .6 ? "#e0ffee" : "#4dffa0"); PX.steh(c, x, y, function (c) { c.drawImage(COIN[Math.floor(T * 7) % 9 < 4 ? 0 : (Math.floor(T * 7) % 9 - 3) % 6], -5, -5); }); return; } EF.glow(c, x, y, 23, KAPSEL.licht(o.k), .35 + .15 * Math.sin(T * 6)); PX.steh(c, x, y, function (c) { c.drawImage(KAPSEL.bild(o.k, +o.k && Math.floor(T * 4) % 2), -11, -11); }); });
    if (!menu) RU.malMega(c, T); shots.forEach(function (s) { if (s.k > 5) return RU.malSchuss(c, s, T); var x = Math.round(s.x), y = Math.round(s.y); EF.glow(c, x, y, s.k === 3 ? 20 : s.k === 1 ? 13 : s.k === 5 ? s.r : 8, WGL[s.k], s.k === 3 ? .8 : .5); if (s.k === 3) { PX.disc(c, x, y, 6, "#0b5a2a"); PX.disc(c, x, y, 5, "#00e436"); PX.disc(c, x, y, 3 + Math.floor(T * 16) % 2, "#7dffb0"); PX.disc(c, x, y, 1, "#fff"); } else if (s.k === 5) { for (var i = -Math.round(s.r); i <= s.r; i++) { var u = i / s.r, yy = y + Math.round(u * u * 7); c.fillStyle = "#c2307a"; c.fillRect(x + i, yy + 2, 1, 2); c.fillStyle = Math.abs(u) < .6 ? "#fff1e8" : "#ff77a8"; c.fillRect(x + i, yy, 1, 2); } } else if (s.k === 1) { c.fillStyle = "#065ab5"; c.fillRect(x - 2, y - 8, 5, 16); c.fillStyle = "#29adff"; c.fillRect(x - 1, y - 9, 3, 18); c.fillStyle = "#fff"; c.fillRect(x, y - 8, 1, 16); } else if (s.k === 2) PX.put(c, MISS, x, y, { a: s.a + 1.571 }); else { c.fillStyle = "#ffa300"; c.fillRect(x - 1, y - 3, 3, 7); c.fillStyle = "#fff1e8"; c.fillRect(x, y - 4, 1, 6); } });
    bolts.forEach(function (b) { for (var i = 1; i < b.p.length; i++) { zig(c, b.p[i - 1], b.p[i], i % 2 ? "#ffec27" : "#fff1e8"); EF.glow(c, b.p[i][0], b.p[i][1], 24, "#ffd840", .8); EF.glow(c, (b.p[i - 1][0] + b.p[i][0]) / 2, (b.p[i - 1][1] + b.p[i][1]) / 2, 24, "#ffd840", .4); } });
    var FW = menu ? null : flucht(); if (FW) drawWelle(c, FW, T, h);
    if (!gone && !menu && !FA) for (i = 0; i < (BO.an ? 0 : drones); i++) { var dp = dpos(i); PX.put(c, quer ? QU.seit(DRONE) : DRONE, dp[0], dp[1]); c.fillStyle = "#29adff"; c.fillRect(Math.round(dp[0]) - 1, Math.round(dp[1]) + 4, 2, 2 + Math.floor(T * 18) % 2); }
    if (!gone && !menu && !BO.an && star > 0 && (star > 1.5 || Math.floor(T * 10) % 2)) for (i = 0; i < 3; i++) PX.circle(c, p.x, p.y, 13 + i, PX.STARC[(Math.floor(T * 12) + i) % 6]);
    if (!gone && !menu && !BO.an && over2 > 0) PX.circle(c, p.x, p.y - 1, 11 + Math.floor(T * 14) % 2, "#ffa300");
    if (!menu && !quer) { FI.oben(c, T); BO.oben(c, T); }
    if (!gone && !FA && !(BO.an && !BO.sinkt) && !(safe > 0 && star <= 0 && Math.floor(T * 14) % 2 && mode === "play")) { var X = menu ? F / 2 : p.x, Y = menu ? h * .8 : p.y, B = menu ? 0 : p.b, s = SHIP, sw = Math.round(s.width * (1 - Math.abs(B) * .28)); if (sw % 2 === 0) sw--; if (quer) PX.put(c, QU.seit(s, PX.clamp(Math.round(-B * 4), -4, 4)), X, Y); else c.drawImage(s, Math.round(X - sw / 2), Math.round(Y - s.height / 2), sw, s.height); EF.glow(c, X, Y + 11, 15, "#ff8020", .8 + .2 * Math.sin(T * 50)); c.fillStyle = Math.floor(T * 24) % 2 ? "#ffec27" : "#ffa300"; c.fillRect(Math.round(X) - 1, Math.round(Y) + 8, 3, 3 + Math.floor(T * 18) % 3); if (shield > 0 && !menu) for (i = 0; i < shield; i++) PX.circle(c, X, Y, 14 + i * 2, i ? "#065ab5" : "#8fd4ff"); }
    orbs.forEach(function (o) { EF.glow(c, o.x, o.y, 11, OGL[o.k], .5); c.drawImage(ORB[o.k], Math.round(o.x) - 4, Math.round(o.y) - 4); }); if (slow > 0 && !menu) { c.fillStyle = "rgba(41,120,255," + Math.min(.13, slow * .1) + ")"; c.fillRect(0, 0, F, h); } if (quer) { EF.draw(c); PX.parts(c, 0, 0, 1); } c.restore(); EF.off = 0; h = sh; if (quer) { PX.quer.an = false; PX.parts(c, 0, 0, 2); } else { EF.draw(c); PX.parts(c, 0, 0); }
    if (flash > .3) { c.fillStyle = "rgba(255,241,232," + Math.min(.62, (flash - .3) * 4) + ")"; c.fillRect(ox, 0, quer ? w : F, h); } if (FA) { if (PX.glows) PX.glows.edge = 0; if (side) tablet(c, w, h); QU.malFahrt(c, w, h, FA, T); return; } if (PX.glows) PX.glows.edge = side; if (side) tablet(c, w, h); if (menu) return; var ty = TOP; if (pult) malPult(c, w, h, T);
    if (side) { var Z = big(), L = 8, R = Math.round((w - side) / Z) + 14; c.save(); c.scale(Z, Z); ty = Math.ceil(ty / Z); PX.text(c, "SEKTOR", L, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, sector + 1, L, ty + 19, { al: "l", size: 16, c: "#ffec27" }); PX.text(c, "SCHIFF", L, ty + 42, { al: "l", c: "#8fd4ff" }); PX.hearts(c, hearts, Math.max(3, hearts), L, ty + 54); PX.text(c, "KETTE", L, ty + 72, { al: "l", c: "#8fd4ff" }); PX.text(c, "x" + mult, L, ty + 83, { al: "l", size: 16, c: mult > 1 ? "#7dffb0" : "#c2c3c7" });
      PX.text(c, "WAFFE", R, ty + 8, { al: "l", c: "#8fd4ff" }); PX.text(c, WN[gun()], R, ty + 20, { al: "l", c: gun() === 2 ? "#ff77a8" : WC[gun()] }); for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[gun()] : "#2b2a6b"; c.fillRect(R + i * 10, ty + 32, 8, 5); } if (sp >= 0) { c.fillStyle = "#2b2a6b"; c.fillRect(R, ty + 40, 48, 3); c.fillStyle = spT < 4 && Math.floor(T * 6) % 2 ? "#ff004d" : "#fff1e8"; c.fillRect(R, ty + 40, Math.ceil(48 * spT / spM0), 3); } PX.text(c, "RESERVE", R, ty + 50, { al: "l", c: "#8fd4ff" }); PX.text(c, alt ? WN[alt.g] : "-", R, ty + 61, { al: "l", c: alt ? WC[alt.g] : "#83769c" }); if (alt && alt.g > 2) { c.fillStyle = "#2b2a6b"; c.fillRect(R, ty + 71, 48, 2); c.fillStyle = "#fff1e8"; c.fillRect(R, ty + 71, Math.ceil(48 * alt.e / spM0), 2); } PX.text(c, "BOMBEN", R, ty + 80, { al: "l", c: "#8fd4ff" }); vorrat2(c, "B", bombs, R, ty + 90); mutBar(c, R, ty + 108, 48); PX.text(c, "SCHILD", R, ty + 114, { al: "l", c: "#8fd4ff" }); vorrat2(c, "S", shield, R, ty + 124); effects(c, R, ty + 145, 1); c.restore(); ty = TOP; }
    else { PX.hearts(c, hearts, Math.max(3, hearts), 6, ty); vorrat2(c, "B", bombs, 5, ty + 11); vorrat2(c, "S", shield, 42, ty + 11); mutBar(c, 5, ty + 28, 31); PX.text(c, WN[gun()], w - 6, ty, { al: "r", c: gun() === 2 ? "#ff77a8" : WC[gun()] }); if (alt) { PX.text(c, WN[alt.g], w - 6, ty + 24, { al: "r", c: "#9a94b8" }); if (alt.g > 2) { c.fillStyle = "#2b2a6b"; c.fillRect(w - 46, ty + 34, 39, 1); c.fillStyle = "#c2c3c7"; c.fillRect(w - 46, ty + 34, Math.ceil(39 * alt.e / spM0), 1); } } effects(c, w - 20, ty + (alt ? 39 : 24), -1); if (sp >= 0) { c.fillStyle = "#2b2a6b"; c.fillRect(w - 46, ty + 18, 39, 2); c.fillStyle = spT < 4 && Math.floor(T * 6) % 2 ? "#ff004d" : "#fff1e8"; c.fillRect(w - 46, ty + 18, Math.ceil(39 * spT / spM0), 2); } for (i = 0; i < 5; i++) { c.fillStyle = i < lvl ? WC[gun()] : "#2b2a6b"; c.fillRect(w - 46 + i * 8, ty + 12, 7, 4); } if (mult > 1) PX.text(c, "x" + mult, w / 2, ty + (boss ? 18 : 0), { c: "#7dffb0" }); }
    BO.hud(c, w / 2, ty + (side ? 0 : 4), T); BS.hud(c, w / 2, ty, h, T, ox, quer ? w : ox + F); FI.hud(c, w / 2, h, T);
    if (banT > 0) { var bz = quer ? w : F, bl = ban.length * 16 > bz && ban.indexOf(" ") > 0 ? ban.split(" ") : [ban]; /* zu breit für den Bildschirm: umbrechen */ while (bl.length > 2) bl.splice(0, 2, bl[0] + " " + bl[1]); bl.forEach(function (s, i) { PX.text(c, s, w / 2, h * .4 - (bl.length - 1 - i) * 19, { size: 16, c: banner.c }); }); if (/^(SEKTOR|DURCHLAUF)/.test(ban)) PX.text(c, ban.charAt(0) === "D" ? RU.NAME[Math.min(2, lap())] || w0.n : w0.n, w / 2, h * .4 + 21, { c: "#8fd4ff" }); }
    var hy = Math.round(h * (PX.isTouch() && h > w ? .28 : .54)); /* hochkant oben, damit die Tasten rechts frei bleiben */
    if (FW && FW.t > 1.6 && FW.t < 6.5 && mode === "play") { PX.text(c, quer ? "FLIEG NACH RECHTS!" : "FLIEG NACH OBEN!", w / 2, hy + 24, { c: "#ffec27" }); PX.text(c, FW.s === 1 ? "NICHT AN DIE WÄNDE!" : "BLAUE PFEILE = SCHUB", w / 2, hy + 36, { c: "#8fd4ff" }); }
    else if (muenz > t && mode === "play") PX.text(c, "MÜNZEN SAMMELN = PUNKTE", w / 2, hy + 24, { c: "#7dffb0" });
    else if (alt && hint > .01 && mode === "play") PX.text(c, PX.isTouch() ? "PFEIL-KNOPF = WAFFE WECHSELN" : "Q / RECHTSKLICK = WAFFE", w / 2, hy + 24, { c: "#ffec27" });
    if (t < 6 && t > 1.6 && mode === "play" && !einfDa) { PX.text(c, PX.isTouch() ? "FINGER ZIEHEN = FLIEGEN" : "MAUS ODER PFEILE = FLIEGEN", w / 2, hy, { c: "#7dffb0" }); PX.text(c, PX.isTouch() ? "BOMBEN-KNOPF = SUPERBOMBE" : "KLICK / LEERTASTE = BOMBE", w / 2, hy + 12, { c: "#7dffb0" }); } }
  var BOMB = "\n.....99..\n....9..a.\n...0.....\n..0000...\n.007000..\n.070000..\n.000000..\n.000000..\n..0000...\n";
  /* Musik: gleiche Melodie, je Welt in anderer Tonlage */
  var TUNE = { lead: [64, 0, 64, 67, 0, 71, 0, 76, 0, 74, 0, 71, 72, 0, 71, 0, 60, 0, 60, 64, 0, 67, 0, 72, 0, 71, 0, 67, 69, 0, 67, 0, 62, 0, 62, 66, 0, 69, 0, 74, 0, 72, 0, 69, 71, 0, 69, 0, 71, 0, 72, 71, 0, 69, 67, 66, 0, 64, 0, 0, 63, 0, 66, 0], bass: [40, 40, 40, 52, 40, 40, 52, 40, 40, 40, 40, 52, 40, 50, 52, 40, 36, 36, 36, 48, 36, 36, 48, 36, 36, 36, 36, 48, 36, 47, 48, 36, 38, 38, 38, 50, 38, 38, 50, 38, 38, 38, 38, 50, 38, 48, 50, 38, 47, 47, 35, 47, 47, 35, 47, 47, 47, 47, 35, 47, 47, 45, 47, 35], arp: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [48, 52, 55], [50, 54, 57], [50, 54, 57], [47, 51, 54], [47, 51, 54]], dr: "k.s.kks.k.s.k.sh" }, TB = JSON.parse(JSON.stringify(TUNE));
  function tuneTo(d) { var m = function (n) { return n ? n + d : 0; }; TUNE.lead = TB.lead.map(m); TUNE.bass = TB.bass.map(m); TUNE.arp = TB.arp.map(function (a) { return a.map(m); }); }
  MUS.laden(((document.currentScript || {}).src || "/academy/arcade/sternenhagel/").replace(/[^\/]*$/, "") + "klang/"); MUS.quelle = function () { if (!p) return null; var fl = flucht(); var B = boss && !boss.dying && !(boss.wart > 0) ? boss : null, l = B && B.t > 3 && B.ph === B.D.ph.length - 1; return { jagd: quer && QU.jagd(), wal: BO.an || !!(B && B.hymne), fahrt: !!FA, welt: FA ? FA.zu : world(), boss: B, sieg: !!boss && (!!boss.dying || boss.wart > 0), letzte: !!l, schluss: !!l && B.hp[B.ph] < B.pool[B.ph] * .5, kurs: BO.an || course && !(quer && QU.jagd()) && !(fl && fl.t > fl.dur), flucht: !!fl && fl.t < fl.dur || quer && QU.jagd() || !!FA || nachF > 0 && !B, slow: BO.still ? 1 : slow > 0 && wirkt() > 0 ? slow : 0, hearts: hearts, bombs: bombs }; };
  PX.game({ beat: function (alt) { return function (n, at, st, o, noise, ac, bus) { if (!MUS.an(ac, bus)) alt(n, at, st, o, noise); }; }, id: "sternenhagel", title: "Sternenhagel", how: "Dein Schiff feuert von allein, du weichst aus. Sammle Kapseln und hol dir aus den goldenen Transportern Fundwaffen. Zerstörst du alle Geschütze einer Plattform, stürzt sie ab. Weich in den Hindernisstrecken Wänden, Toren und Drehkreuzen aus. Du behältst immer die letzten zwei Waffen. Bosse kämpfen in mehreren Phasen: erst die markierten Ziele ausschalten, dann den Kern treffen. Fliegst du knapp an Schüssen vorbei, lädt sich eine Bombe auf. Für jede geschaffte Welt bekommst du einen Token, mit dem du später direkt dort einsteigst. In zwei Welten wechselt die Ansicht, dann fliegst du von links nach rechts. Nach acht Sektoren beginnt ein neuer Durchlauf mit neuen Gegnern, Hindernissen und Waffen.", laut: .8, chips: 800, tempo: 164, voll: function () { return TITEL.vollbild(); }, wach: function () { return TITEL.wach() || !!(window.COMIC && COMIC.offen); }, glow: true, min: [340, 320], minHandy: [220, 220], gpu: BODEN, smooth: true, fx: Object.assign({}, EF.fx, RU.fx, QU.fx, BO.fx, TITEL.fx, COMIC.fx, window.FUNK ? FUNK.fx : {}, { sonar: function (t, o) { o(920, t, .5, .05, "sine", 760); o(920, t + .16, .4, .02, "sine", 760); } }), after: function (dt) { EF.tick(dt); }, size: size,
    stack: true, icons: { fire: BOMB }, buttons: [{ n: "fire", c: "#c56cf0", d: "#6a2fb5", ok: function () { return BO.an ? BO.bereit() : bombs > 0 || BS.ruf(); }, zahl: function () { return BO.an || BS.ruf() && Math.floor(t * 4) % 2 ? "+" : bombs; } }, { n: "swap", c: "#29adff", d: "#065ab5", ok: function () { return !!alt; } }], key: function (n) { if (n === "fire") bomb(); if (n === "swap") swap(); }, char: function (k) { if (/^[qe]$/i.test(k)) swap(); },
    tap: function (x, y, id, ty, b) { if (ty === "mouse") return b === 2 ? swap() : bomb(); }, hover: function (x, y, id, ty) { if (p && ty === "mouse") { p.tx = quer ? y - oy : x - ox; p.ty = quer ? H - x : y; } },
    steer: function (dx, dy) { if (!p) return; if (quer) { var d = dx; dx = dy; dy = -d; } p.tx = PX.clamp(p.tx + dx * 1.35, 9, F - 9); p.ty = PX.clamp(p.ty + dy * 1.35, V.top + 20, H - 14); },
    /* Startbildschirm: titel.js */ startMenu: function (S) { S.tokenHtml = tokenHtml; S.token = function () { var w = Math.min(NW * 3 - 1, stufe(SHW)); return { n: token(), w: w, name: (w >= NW ? "Durchlauf " + (Math.floor(w / NW) + 1) + ", " : "") + "Welt " + (w % NW + 1) }; }; TITEL.auf(S); }, titelZu: TITEL.zu, verdeckt: function () { return TITEL.an; }, pauseInfo: function () { return '<button type="button" class="lnk ti-einf">Einführung noch einmal ansehen</button><button type="button" class="lnk ti-ein">Einstellungen</button>'; },
    startInfo: function () { return wahlHtml() + '<button type="button" class="lnk ti-einf" style="margin-bottom:14px">Einführung im Spiel zeigen</button>'; }, endInfo: tokenHtml, probe: function () { return WAHL > 0; }, tune: TUNE,
    reset: reset, step: step, draw: draw });
  setTimeout(vorrat, 1500);
  window.SCHIFFE = { bilder: flotte, zeig: QU.koerper };
  window.__game = { bo: BO, bs: BS, fi: FI, get vorab() { return vorab; }, token: function () { return [token(), stufe(SHW)]; }, tokenPlus: tokenPlus, set: function (o) { if (o.h != null) hearts = o.h; if (o.sh != null) shield = o.sh; if (o.sec != null) sector = o.sec; if (o.sp) spaeter = o.sp; if (o.safe != null) safe = o.safe; }, get drops() { return drops; }, get uhr() { return { slow: slow, star: star, wk: wirkt(), spaeter: spaeter.slice(), lohnt: lohnt() }; }, get s() { return { geb: GEB.n, wave: wave, sector: sector, hearts: hearts, bombs: bombs, w: WN[wep] + lvl, sh: shield, sp: sp, alt: alt && WN[alt.g], gun: WN[gun()], spT: spT, course: course, dr: drones, kinds: foes.map(function (f) { return f.k; }).join(), haz: haz.length, boss: boss && boss.hp.map(Math.round).join("/"), ph: boss && boss.ph, bx: boss && boss.x, wp: !!(boss && boss.wp), bt: boss && boss.t, foes: foes.length, orbs: orbs.length, score: PX.inst.score | 0, mode: PX.inst.mode, x: p.x | 0, y: p.y | 0 }; }, wave: function (n) { wave = n - 1; sector = Math.floor((n - 1) / 5); FA = null; reise = 0; lay(); if (quer) QU.neu(); queue = []; foes = []; plats = []; orbs = []; boss = null; BS.weg(); warp = 0; course = false; born = []; haz = []; lvl = 3; nextWave(); }, take: function (k) { take(k); }, get ru() { return { mut: mut, haz: haz.concat(hazNeu).map(function (z) { return z.k; }).join(), lap: lap(), world: world(), queue: queue.length }; }, swap: function () { swap(); }, qu: function () { return { quer: quer, FA: FA && FA.t, F: F, H: H, oy: oy, reise: reise, QU: QU }; }, fahrt: function () { fahrtLos(); }, course: function (n) { sector = n; lay(); if (quer) QU.neu(); wave = n * 5 + 2; queue = []; foes = []; haz = []; startCourse(); }, roh: function () { return { foes: foes, haz: haz, p: p, shots: shots, t: t, cd: cd }; }, slots: function () { return [held(), alt]; }, haz: function () { hzT = 0; }, god: function () { safe = 1e9; hearts = 5; }, leben: function (n) { safe = Math.min(safe, 2.2); hearts = n; gone = false; }, phase: function () { boss.t = Math.max(boss.t, 3.3); boss.inv = 0; var n = 0, a = boss.ph; while (boss && boss.ph === a && !boss.dying && n++ < 99) BS.ziele().forEach(function (z) { if (boss && boss.ph === a) BS.schaden(z, 40); }); },
    kugeln: function () { return orbs; }, schritt: function (n) { while (n-- > 0 && !gone) step(1 / 120); },
    sim2: function (sec) { for (var n = 0; n < sec * 120; n++) { p.tx = F * (.5 + .3 * Math.sin(t * 1.1)); step(1 / 120); } },
    sim: function (sec, sk) { var n = 0; while (n < sec * 120 && !gone) { if (n % 8 === 0) this.bot(sk); step(1 / 120); n++; if (bombs && orbs.length > 60 && n % 60 === 0) bomb(); } return n / 120; },
    bot: function (sk) { var best = -1e9, bx, by, tg = null; foes.forEach(function (f) { if (f.y > 0 && f.y < p.y && (!tg || f.y > tg.y)) tg = f; }); if (boss) tg = BS.nah(p.x, p.y) || boss; var dr = drops[0]; for (var i = 0; i < 26; i++) { var x = i ? PX.clamp(p.x + rnd(-60, 60), 12, F - 12) : p.x, y = i ? PX.clamp(p.y + rnd(-34, 34), flucht() ? H * .3 : H * .55, H - 18) : p.y, s = -Math.abs(y - H * .82) * .1 - Math.abs(x - (dr ? dr.x : tg ? tg.x : F / 2)) * .25; if (Math.random() < sk) orbs.concat(foes).forEach(function (o) { for (var q = .05; q < .5; q += .15) { var d = Math.hypot(o.x + (o.vx || 0) * q - x, o.y + (o.vy || 40) * q - y); if (d < 22) s -= (22 - d) * 9; } }); if (quer) s -= Math.max(0, QU.lo(y) + 16 - x, QU.lo(y - 30) + 14 - x, x - F + QU.hi(y) + 16, x - F + QU.hi(y - 30) + 14) * 14; haz.forEach(function (z) { if (z.k === "gey" && Math.abs(z.y - y) < 20 && x > F * .36) s -= 160; if (z.k === "prs" && Math.abs(z.y - y) < 26) s -= Math.abs(x - (QU.lo(y) + F - QU.hi(y)) / 2) * 2 + ((z.t + z.o) % 2.7 > .9 ? 200 : 0); if (z.k === "wand") s -= Math.max(0, z.s[0] + 26 - x, x - F + z.s[1] + 26) * 12; if (z.k === "sperre" && (z.s < 0 ? x < F * .42 + 12 : x > F * .58 - 12)) s -= 300; if (z.k === "unten" && z.x.some(function (u) { return Math.abs(u - x) < 16; })) s -= 260; if (z.k === "ziel") s -= Math.max(0, 34 - Math.hypot(x - z.x, y - z.y)) * 7; if (z.k === "mag") s -= Math.max(0, 40 - Math.hypot(x - z.x, y - z.y)) * 7; if (z.k === "schr" && z.y < y + 10 && z.y > y - 40 && Math.floor(x / (F / z.n)) % 2 === z.o % 2) s -= 90; if (z.k === "wel") s -= Math.max(0, y - kamm(z, x) + 46) * 12; if (z.k === "bolt" && z.t > .3 && Math.abs(x - z.x) < 13) s -= 220; if (z.k === "well") s -= Math.max(0, 60 - Math.hypot(x - z.x, y - z.y)) * 6; if (z.k === "tun") { for (var u0 = 0; u0 < 60; u0 += 12) { var tq = tw(z, z.off - y + u0); if (tq != null) s -= Math.max(0, Math.abs(x - tc(z, z.off - y + u0)) - tq + 14) * 7; } } if (z.k === "door" && z.y < y + 16 && z.y > y - 70) s -= Math.max(0, Math.abs(x - z.x) - 5) * 6; if (z.k === "mill") s -= Math.max(0, z.r + 14 - Math.hypot(x - z.x, y - z.y)) * 7; if (z.k === "com" && Math.abs(y - z.y - 8) < 18) s -= 200; if (z.k === "gate" && z.y < y + 10 && z.y > y - 90) s -= Math.max(0, Math.abs(x - z.gx) - 12) * 5; }); if (boss) { boss.beams.forEach(function (z) { var a = z.a0 + (z.a1 - z.a0) * Math.max(0, z.t - z.tel + .15) / z.dur; if (Math.abs(x - boss.x - z.x - (y - boss.y - z.y) * Math.tan(a)) < 24) s -= 200; }); if (Math.abs(x - boss.x) < boss.hw + 12) { if (y < boss.y + boss.bot + 26) s -= 260; if (boss.man && boss.man.m < 3 && Math.abs(x - boss.man.x) < boss.man.w + 12 && y < boss.man.y + boss.bot + 12) s -= 300 + 6 * (boss.man.w + 12 - Math.abs(x - boss.man.x)); if (boss.st && (boss.st.m === 1 && boss.st.t > .3 || boss.st.m === 2)) s -= 260; } } if (s > best) { best = s; bx = x; by = y; } } p.tx = bx; p.ty = by; } };
})();
