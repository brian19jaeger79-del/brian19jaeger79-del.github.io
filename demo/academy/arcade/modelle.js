/* Modelle für die Arcade-Spiele (nur Optik: Trefferfläche, Tempo und Punkte sind immer gleich). Titel und Preise: core.js (SHOP).
   Farben wie in pixel.js (PAL), eigene Zusatzfarben je Modell in pal. Raumschiffe für Sternenhagel: ships.js.
   r Rover Rumpel: 20 × 11, vorne ist rechts, w = Farben der Räder (5 Reifen, 6 Felge, r Nabe, 7 Mitte)
   m Traktorstrahl: Gleiter von der Seite, vorne ist rechts, rund 17 × 11
   b Station Schabernack: Kopf und Körper, 9 × 9, Blick nach rechts, darunter die Beine (9 Hüfte, q Beine, r Füße)
   i Imbiss: Farben der Markise [Streifen: oben, Schatten], der Theke [hell, dunkel] und der Kante
   c Neon Drift: Autos von hinten: c = Farben [Lack, hell, dunkel], sh = Bauform (keil, kugel, bus, gelaende, schwebe, laster), dazu Extras; gezeichnet von ACA_MODELS.car
   Kometen (k) sind gemalte Bilder: kometenritt/art/juno-<key>.webp und schweif-<key>.webp (rubin und gold nutzen den normalen Schweif). */
window.ACA_MODELS = {
  /* l Paper Garden: Farben der Lichtspur [innen, Mitte, Rand] */
  l: { "": ["#fffbe6", "#ffd56b", "#e79a2c"], rosen: ["#fff4f7", "#f7a8c0", "#d4607f"], mond: ["#ffffff", "#bcd6f7", "#6f93cf"], farn: ["#f8ffe9", "#a9d69a", "#4f8f5f"], glut: ["#fff3da", "#ff9f6b", "#d64f45"], nacht: ["#fdf3ff", "#b79af0", "#5b49b0"] },
  r: {
    "": { txt: `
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
` },
    taxi: { txt: `
.......7777.........
......7aaaa7........
....0000000000......
...0ppcc0pcccc0.....
..0ppccc0ccccci0....
.aaaaaaaaaaaaaaaaaa.
.a7aaaaaaaaaaaaaaaa7
.0a0a0a0a0a0a0a0a0a7
.a0a0a0a0a0a0a0a0a09
.999999999999999999.
..qqq5.......5qqq...
` },
    feuerwehr: { txt: `
.66666666666666.....
.6.6.6.6.6.6.6......
.66666666666666cc...
.88888888888888888..
.8e8888888888ppccc..
.88877888888pcccci8.
.88877888888cccci88.
.8888888888888888887
.77777777777777777a7
.jjjjjjjjjjjjjjjjjj.
..qqq5.......5qqq...
` },
    eis: { txt: `
.....ee77...........
....eee777..........
.....4ff4...........
.77777f77777777.....
.7e7e7e7e7e777ppp...
.7777777777777pccp..
.7hhhhhh777777pccip.
.7hllllh777777ccciie
.eeeeeeeeeeeeeeeeeea
.nnnnnnnnnnnnnnnnnn.
..qqq5.......5qqq...
`, w: { 5: "#7e2553", 6: "#ff77a8", r: "#fff1e8" } },
    kaefer: { txt: `
.....0..0...........
......00............
....88888888........
...8e880888088......
..8e8880088pccp.....
.88088808880pcci....
.888888088888ccc88..
.80088880888888888a.
.8888088888088888j9.
.jjjjjjjjjjjjjjjjj..
..qqq5.......5qqq...
` },
    gurke: { txt: `
......77............
.....7cc7...........
....7cccc7..........
...33bbbbbb333......
..3bblbbbblbbbb33...
.3blbbbbbbbbbbbbb33.
33bbbbblbbbbbblbbbb3
3bbbbbbbbblbbbbbbbb3
.33bbblbbbbbbbblb33.
...33333333333333...
..qqq5.......5qqq...
`, w: { 5: "#7a3b1f", 6: "#d98a3d", r: "#ffccaa" } },
    flitzer: { txt: `
.66.................
.866......pppp......
..866...ppcccci.....
...8888ppccccci88...
.88888888888888888..
988a88888888888888e.
99aa988888877788888e
9aa7aa9888877788888a
.99aa998888888888888
..jjjjjjjjjjjjjjjjj.
..qqq5.......5qqq...
`, w: { 6: "#ffec27", r: "#ffa300" } }
  },
  m: {
    "": { txt: `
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
` },
    papier: { txt: `
77..............
.7777...........
..777777........
...77777777.....
9a8.66677777777.
aa88rr6666777777
9a8..qqrr6666...
.....qrrr.......
.....qr.........
....qq..........
................
` },
    banane: { txt: `
.44.............
.4aa............
..aaa....ppp....
..aaaa..pccip...
9a8aaaaaaccaaa..
aa88aaaaaaaaaaa4
9a8.9aaaaaaaaa44
.....99aaaaa99..
.......99999....
................
................
` },
    wal: { txt: `
...........p.p..
i.i.........p...
iii...cccccc....
.iicccccccccccc.
9a8ccccccccc70cc
aa88cccccccc00cc
9a8ccccccccccccc
...i77777777777.
...ii.7777777...
....ii..........
................
` },
    libelle: { txt: `
...pp7...pp7....
...p77p.p77p....
....p77pp77.....
.....p77p7..3bb.
9a83b3b3b3bbb80b
aa88b3b3b3bbb88b
9a83b3b3b3bbbbb.
.....q.q.q..3b..
................
................
................
` },
    drache: { txt: `
......nn........
.....nnno...7...
....nnnoo..77...
n..nnnoo..nnnn..
9a8nnnnnnnnna0n.
aa88nnnnnnnnnnnn
9a8nneeeeennn777
....eeeee..nn8..
....oo.oo.......
................
................
` },
    komet: { txt: `
...aaaaa........
..a999999a......
.a99aaaaa99.....
.9aaa7777aa9.pp.
9a89aa77777aapci
aa889a77777aacci
9a89aa77777aaii.
.9aaa7777aa9....
.a99aaaaa99.....
..a999999a......
...aaaaa........
` }
  },
  b: {
    "": { txt: `
....a....
....s....
.wwwwwww.
wwsssssws
wsyy7yy7s
wsyyyyyys
wwsssssss
.99aaa99.
.9w9aa9s.
`, pal: { w: "#fff1e8", s: "#8a90ab", y: "#29adff" }, legs: { 9: "#ffa300", q: "#454b63", r: "#8a90ab" } },
    katze: { txt: `
9.....9..
99...999.
99999999.
9999999f9
99b0990b9
9999e9999
.9f777f9.
.99fff99.
.9ffff9.9
`, pal: { b: "#7dffb0" }, legs: { 9: "#ffa300", q: "#ab5236", r: "#ffccaa" } },
    ninja: { txt: `
.........
.0gggg0..
8gggggg..
.888888..
8ffffff8.
.f0ff0f..
.gggggg..
.ggg8gg..
.g8888g..
`, pal: { g: "#2b2a6b" }, legs: { 9: "#2b2a6b", q: "#1d2b53", r: "#454b63" } },
    pinguin: { txt: `
..1111...
.111111..
.1771771.
.1071071.
.17799971
11777771.
117777711
1.77777.1
..77777..
`, pal: { 1: "#26325c" }, legs: { 9: "#26325c", q: "#ffa300", r: "#ffa300" } },
    kuerbis: { txt: `
....3....
...33....
.9949949.
994994999
99a9999a9
9aaa9aaa9
999999999
9a9a9a9a9
.9aaaaa9.
`, legs: { 9: "#ab5236", q: "#5f574f", r: "#454b63" } },
    pirat: { txt: `
..00000..
.0007000.
000707000
.888888..
.f00f7f..
.0000f0ff
.ff444f..
.778877..
.788778..
`, legs: { 9: "#5f574f", q: "#742f29", r: "#1d2b53" } },
    astro: { txt: `
.777777..
76666667.
76999997.
769a9997.
76999997.
.777777..
r777c777.
r7787777.
r777777..
`, legs: { 9: "#fff1e8", q: "#c2c3c7", r: "#8a90ab" } }
  },
  i: {
    "": { m: [["#ff004d", "#99003a"], ["#fff1e8", "#c2c3c7"]], t: ["#12708a", "#0f4a5e"], k: "#ffa300" },
    ozean: { m: [["#29adff", "#065ab5"], ["#fff1e8", "#c2c3c7"]], t: ["#1c86a8", "#125a7a"], k: "#ffec27" },
    minze: { m: [["#12c2b0", "#008751"], ["#fff1e8", "#c2c3c7"]], t: ["#2a9a72", "#17694e"], k: "#fff1e8" },
    watte: { m: [["#ff77a8", "#c2307a"], ["#8fd4ff", "#4f8fd0"]], t: ["#b0508f", "#7e2f6a"], k: "#ffb8d8" },
    lava: { m: [["#ffa300", "#ab5236"], ["#3b1020", "#1d0812"]], t: ["#8f2f1c", "#4a1414"], k: "#ff004d" },
    regenbogen: { m: [["#ff004d", "#99003a"], ["#ffa300", "#ab5236"], ["#ffec27", "#c9a400"], ["#00c853", "#008751"], ["#29adff", "#065ab5"], ["#c56cf0", "#6a2fb5"]], t: ["#4b4f9f", "#2b2a6b"], k: "#ffec27" }
  }
};
/* Rad des Rovers (für die Vorschau) und Avatar mit Beinen: legs = Text der Beine oder 0 für die Standhaltung */
ACA_MODELS.wheel = `
..qqqqq..
.q55555q.
q5566655q
q56rrr65q
q56r7r65q
q56rrr65q
q5566655q
.q55555q.
..qqqqq..
`;
ACA_MODELS.bot = function (m, legs) { var L = { 9: "X", q: "Y", r: "Z" }; legs = legs || ".999999..\n.qq..qq..\n.rr..rr..\n";
  return { txt: "\n" + m.txt.trim() + "\n" + legs.replace(/[9qr]/g, function (c) { return L[c]; }), pal: Object.assign({}, m.pal, { X: m.legs[9], Y: m.legs.q, Z: m.legs.r }) }; };

/* ---------- Neon Drift ---------- */
ACA_MODELS.c = {
  "": { c: ["#ff2fa0", "#ff9ad0", "#a01468"], sh: "keil", wing: "#12e0e0", strip: "#12e0e0" },
  sonne: { c: ["#ffc21a", "#fff0a0", "#c27a00"], sh: "keil", wing: "#1d1b38", strip: "#1d1b38" },
  kugel: { c: ["#7ddcc0", "#d8fff0", "#3a9a86"], sh: "kugel", strip: "#fff1e8" },
  bus: { c: ["#ff8a3d", "#ffd0a0", "#b8501c"], sh: "bus", top: "#fff1e8", board: 1 },
  wueste: { c: ["#c9a26a", "#f0d8a8", "#86643a"], sh: "gelaende", lamps: 1 },
  nacht: { c: ["#2b2a4b", "#6a68a8", "#14132a"], sh: "keil", wing: "#7dffb0", strip: "#7dffb0" },
  blaulicht: { c: ["#fff1e8", "#ffffff", "#b8bccc"], sh: "keil", strip: "#065ab5", blue: 1 },
  schwebe: { c: ["#8fd4ff", "#ffffff", "#3a78c0"], sh: "schwebe", wing: "#c56cf0", strip: "#c56cf0" }
};
/* Auto von hinten, 80 x 62, steht auf Zeile 58. turn -3 … 3 = Nase nach links … rechts (3 = Drift) */
ACA_MODELS.car = function (m, turn) {
  var W = 80, H = 62, c = document.createElement("canvas"), x, d = Math.round((turn || 0) * 5), B = 58, X = 40, C = m.c, sh = m.sh; c.width = W; c.height = H; x = c.getContext("2d");
  function r(col, a, b, w, h) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); }
  function trap(col, cx, y0, y1, h0, h1) { for (var y = y0; y < y1; y++) { var q = Math.round(h0 + (h1 - h0) * (y - y0) / Math.max(1, y1 - y0 - 1)); r(col, Math.round(cx) - q, y, q * 2, 1); } }
  var hw = sh === "kugel" ? 18 : sh === "bus" || sh === "laster" ? 21 : sh === "gelaende" ? 21 : 24, top = { keil: 24, kugel: 26, bus: 28, gelaende: 25, schwebe: 23, laster: 20 }[sh], roof = { keil: 39, kugel: 40, bus: 46, gelaende: 40, schwebe: 38, laster: 52 }[sh], hov = sh === "schwebe" ? 5 : 0, tw = sh === "bus" ? 19 : sh === "laster" ? 22 : sh === "gelaende" ? 16 : sh === "kugel" ? 11 : 12, n = Math.abs(d), s = d < 0 ? -1 : 1, i;
  /* Räder vorn (nur beim Einlenken zu sehen), hinten */
  if (!hov) { r("#14132a", X - hw - 1, B - 13, 9, 13); r("#14132a", X + hw - 8, B - 13, 9, 13); r("#454b63", X - hw + 1, B - 8, 2, 4); r("#454b63", X + hw - 3, B - 8, 2, 4); }
  else { r("#29adff", X - hw + 4, B - 4, 12, 2); r("#29adff", X + hw - 16, B - 4, 12, 2); r("#fff", X - hw + 7, B - 4, 6, 1); r("#fff", X + hw - 13, B - 4, 6, 1); }
  /* Seite */
  for (i = n; i > 0; i--) { r(i > n - 2 ? C[0] : C[2], X - hw + s * i, B - top - (i >> 2) + 1 - hov, hw * 2, top - 5); trap(i === Math.round(n * .6) || i === n ? C[2] : "#1d2b53", X + s * i * .7, B - roof - hov, B - top + 1, tw, Math.min(hw - 3, tw + 7)); }
  if (n && !hov) { i = X + s * (hw + n * .62) - 3; if (n < 9) i = X + s * (hw + 3) - 3; r("#0b0b1e", i - 1, B - 15 - (n >> 3), 8, 14); r("#14132a", i, B - 13 - (n >> 3), 6, 12); r("#8a90ab", i + 2, B - 9 - (n >> 3), 2, 4); }
  /* Kabine */
  trap(m.top || C[0], X, B - roof - hov, B - top + 1 - hov, tw, sh === "bus" || sh === "laster" ? hw : Math.min(hw - 2, tw + 8)); r(m.top ? "#ffffff" : C[1], X - tw, B - roof - hov, tw * 2, 1);
  if (sh !== "laster") { trap("#16224a", X, B - roof + 3 - hov, B - top - 1 - hov, tw - 2, Math.min(hw - 5, tw + 4)); trap("#3d6ab0", X - 2, B - roof + 3 - hov, B - roof + 6 - hov, tw - 6, tw - 5); r("#8fd4ff", X - tw + 4, B - roof + 4 - hov, 5, 1); }
  /* Heck */
  r(C[0], X - hw, B - top - hov, hw * 2, top - 4); r(C[1], X - hw + 1, B - top - hov, hw * 2 - 2, 2); r(C[2], X - hw, B - 10 - hov, hw * 2, 5); if (sh === "kugel") { r(C[0], X - hw - 2, B - top + 6, hw * 2 + 4, 10); r(C[2], X - hw - 2, B - 10, hw * 2 + 4, 2); }
  if (sh === "laster") { r(C[0], X - hw, B - roof, hw * 2, roof - 10); r(C[1], X - hw, B - roof, hw * 2, 2); r(C[2], X - 1, B - roof + 3, 1, roof - 16); r(C[2], X - hw + 3, B - roof + 4, 1, roof - 18); r(C[2], X + hw - 4, B - roof + 4, 1, roof - 18); r("#c2c3c7", X - 4, B - 26, 2, 6); r("#c2c3c7", X + 2, B - 26, 2, 6); if (m.strip) r(m.strip, X - hw, B - roof + 9, hw * 2, 6); }
  else if (m.strip) r(m.strip, X - hw, B - top + 3 - hov, hw * 2, 1);
  var ly = B - top + (sh === "laster" ? 6 : 5) - hov; if (sh === "laster") ly = B - 16;
  if (sh === "keil" || sh === "schwebe") { r("#1a1030", X - hw + 2, ly, hw * 2 - 4, 6); r("#ff004d", X - hw + 3, ly + 1, hw - 9, 4); r("#ff004d", X + 6, ly + 1, hw - 9, 4); r("#ff9ab0", X - hw + 4, ly + 2, hw - 12, 1); r("#ff9ab0", X + 7, ly + 2, hw - 12, 1); }
  else { r("#ff004d", X - hw + 2, ly, 6, 6); r("#ff004d", X + hw - 8, ly, 6, 6); r("#ffb0b8", X - hw + 3, ly + 1, 3, 2); r("#ffb0b8", X + hw - 7, ly + 1, 3, 2); }
  r("#fff1e8", X - 5, B - 13 - hov, 10, 4); r("#5f574f", X - 3, B - 11 - hov, 6, 1); r("#2b2a4b", X - hw + 1, B - 7 - hov, hw * 2 - 2, 3); if (!hov) { r("#8a90ab", X - 14, B - 5, 4, 2); r("#8a90ab", X + 10, B - 5, 4, 2); }
  if (m.wing) { r(C[2], X - 16, B - top - 3 - hov, 3, 4); r(C[2], X + 13, B - top - 3 - hov, 3, 4); r(m.wing, X - hw - 1, B - top - 5 - hov, hw * 2 + 2, 3); r("#ffffff", X - hw, B - top - 5 - hov, hw * 2, 1); }
  if (m.blue) { r("#29adff", X - 9, B - roof - 4, 8, 4); r("#ff004d", X + 1, B - roof - 4, 8, 4); r("#d8f0ff", X - 8, B - roof - 4, 3, 1); r("#ffd0d8", X + 2, B - roof - 4, 3, 1); }
  if (m.lamps) { for (i = -2; i < 3; i++) if (i) r("#ffec27", X + i * 6 - 2, B - roof - 4, 4, 3); r("#454b63", X - 14, B - roof - 1, 28, 1); r("#14132a", X - 5, B - top + 1, 11, 9); r("#5f574f", X - 2, B - top + 4, 5, 3); }
  if (m.board) { r("#7dffb0", X - 14, B - roof - 4, 28, 3); r("#fff1e8", X - 14, B - roof - 3, 28, 1); r("#5f574f", X - 9, B - roof - 1, 2, 1); r("#5f574f", X + 7, B - roof - 1, 2, 1); }
  /* dunkle Kontur */
  var o = document.createElement("canvas"); o.width = W; o.height = H; var y = o.getContext("2d"); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (e) { y.drawImage(c, e[0], e[1]); }); y.globalCompositeOperation = "source-in"; y.fillStyle = "#0b0b1e"; y.fillRect(0, 0, W, H); y.globalCompositeOperation = "source-over"; y.drawImage(c, 0, 0); return o;
};
