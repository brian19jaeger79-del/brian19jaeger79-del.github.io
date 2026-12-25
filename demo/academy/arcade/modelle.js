/* Modelle für die Arcade-Spiele (nur Optik: Trefferfläche, Tempo und Punkte sind immer gleich). Titel und Preise: core.js (SHOP).
   Farben wie in pixel.js (PAL), eigene Zusatzfarben je Modell in pal. Raumschiffe für Sternenhagel: ships.js.
   m Traktorstrahl: Gleiter von der Seite, vorne ist rechts, rund 17 × 11
   b Station Schabernack: Kopf und Körper, 9 × 9, Blick nach rechts, darunter die Beine (9 Hüfte, q Beine, r Füße)
   i Imbiss: Farben der Markise [Streifen: oben, Schatten], der Theke [hell, dunkel] und der Kante
   c Neon Drift: 3D-Autos, siehe neon-drift/autos.js; Vorschaubilder neon-drift/autos/<key>.webp („original“ = ohne Kürzel)
   Kometen (k) sind gemalte Bilder: kometenritt/art/juno-<key>.webp und schweif-<key>.webp (rubin und gold nutzen den normalen Schweif). */
window.ACA_MODELS = {
  /* l Paper Garden: Farben der Lichtspur [innen, Mitte, Rand] */
  l: { "": ["#fffbe6", "#ffd56b", "#e79a2c"], rosen: ["#fff4f7", "#f7a8c0", "#d4607f"], mond: ["#ffffff", "#bcd6f7", "#6f93cf"], farn: ["#f8ffe9", "#a9d69a", "#4f8f5f"], glut: ["#fff3da", "#ff9f6b", "#d64f45"], nacht: ["#fdf3ff", "#b79af0", "#5b49b0"] },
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
/* Avatar mit Beinen: legs = Text der Beine oder 0 für die Standhaltung */
ACA_MODELS.bot = function (m, legs) { var L = { 9: "X", q: "Y", r: "Z" }; legs = legs || ".999999..\n.qq..qq..\n.rr..rr..\n";
  return { txt: "\n" + m.txt.trim() + "\n" + legs.replace(/[9qr]/g, function (c) { return L[c]; }), pal: Object.assign({}, m.pal, { X: m.legs[9], Y: m.legs.q, Z: m.legs.r }) }; };
