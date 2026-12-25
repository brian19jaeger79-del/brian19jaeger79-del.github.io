/* Neon Drift – Autos: Karosserien mit echten Proportionen (Sportcoupé, Sportlimousine, Kompakter …), aber ohne fremde Marken und Logos.
   Maße in Metern, vorne ist +z, Mitte unten ist 0. Die Form entsteht aus Seitenlinie (deck = Hauben und Gürtellinie, cab = Scheiben und Dach) und Grundriss (plan).
   Scheiben, Leuchten, Fugen und Kühler sind auf eine Textur gemalt (Seite, oben, hinten, vorn), siehe paintCar().
   ND_AUTOS.L[<Kürzel>] = Modell (Kürzel wie im Shop, core.js „c.…“): c Lack, form Bauform (F), rim Felgen, neon Unterbodenlicht, dazu Extras.
   ND_AUTOS.build(modell) → { g Gruppe, wheels [vl, vr, hl, hr], brake (setRGB = Helligkeit der Rückleuchten), shiny Materialien mit Lichtreflexen }
   Bilder für die Lumina Station (autos/<Kürzel>.webp) sind mit genau diesen Modellen gerendert. */
window.ND_AUTOS = (function () {
  "use strict";
  var T = window.THREE, PI = Math.PI;
  var F = {
    /* flaches zweitüriges Sportcoupé, lange Haube, kurzes Heck */
    coupe: { r: .335, ax: [-1.36, 1.38], fl: .17, deck: [[-2.2, .78], [-2.16, .92], [-2.0, .965], [-1.5, .965], [-.6, .925], [.95, .895], [1.5, .85], [1.95, .765], [2.18, .665], [2.26, .54]], cab: [[-1.7, .94], [-1.02, 1.265], [-.72, 1.33], [-.2, 1.352], [.16, 1.325], [.34, 1.27], [1.12, .88]], plan: [[-2.2, .77], [-2.1, .86], [-1.8, .915], [-1.36, .935], [0, .91], [1.38, .935], [1.8, .885], [2.08, .79], [2.26, .6]], cw: [.8, .575], win: [-1.18, .86], pil: [-.32], doors: [.92, -.42], tail: "block", face: "vier", lip: 1, ex: 4 },
    /* rundes Reisecoupé */
    gt: { r: .34, ax: [-1.36, 1.42], fl: .18, deck: [[-2.24, .7], [-2.2, .86], [-2.02, .935], [-1.5, .965], [-.6, .93], [.95, .905], [1.55, .87], [2.0, .775], [2.24, .65], [2.32, .5]], cab: [[-1.86, .93], [-1.25, 1.2], [-.75, 1.335], [-.2, 1.365], [.2, 1.33], [.42, 1.255], [1.18, .89]], plan: [[-2.24, .72], [-2.12, .84], [-1.8, .905], [-1.36, .93], [0, .915], [1.42, .93], [1.85, .87], [2.14, .74], [2.32, .5]], cw: [.8, .56], win: [-1.3, .92], pil: [], doors: [.96, -.46], tail: "keil", face: "oval", ex: 2 },
    /* viertürige Sportlimousine mit Lufthutze */
    rallye: { r: .33, ax: [-1.3, 1.32], fl: .19, deck: [[-2.14, .82], [-2.1, .98], [-1.95, 1.01], [-1.5, 1.0], [-.6, .955], [.9, .925], [1.45, .89], [1.92, .8], [2.12, .69], [2.18, .55]], cab: [[-1.58, .97], [-1.08, 1.33], [-.8, 1.4], [-.25, 1.425], [.12, 1.4], [.3, 1.345], [.98, .91]], plan: [[-2.14, .8], [-2.04, .87], [-1.7, .915], [-1.3, .935], [0, .895], [1.32, .935], [1.75, .885], [2.0, .81], [2.18, .64]], cw: [.785, .585], win: [-1.16, .74], pil: [-.18, -.92], doors: [.86, -.12, -.9], tail: "trapez", face: "rund", lip: 1, hutze: 1, ex: 2 },
    /* große Limousine */
    limo: { r: .34, ax: [-1.42, 1.44], fl: .19, deck: [[-2.32, .82], [-2.28, .97], [-2.1, 1.0], [-1.6, 1.0], [-.6, .955], [1.0, .925], [1.6, .885], [2.1, .8], [2.32, .69], [2.4, .55]], cab: [[-1.76, .97], [-1.18, 1.35], [-.85, 1.42], [-.2, 1.445], [.2, 1.42], [.4, 1.36], [1.12, .91]], plan: [[-2.32, .8], [-2.2, .88], [-1.85, .92], [-1.42, .935], [0, .915], [1.44, .935], [1.9, .885], [2.2, .8], [2.4, .62]], cw: [.8, .6], win: [-1.34, .88], pil: [-.14, -.98], doors: [.98, -.1, -.98], tail: "block", face: "vier", ex: 2 },
    /* sportlicher Kompakter mit Heckklappe */
    klein: { r: .325, ax: [-1.24, 1.28], fl: .19, deck: [[-1.86, .8], [-1.86, .96], [-1.7, 1.0], [-1.0, .985], [.72, .94], [1.3, .895], [1.76, .8], [1.96, .69], [2.02, .54]], cab: [[-1.84, .95], [-1.56, 1.31], [-1.38, 1.41], [-.6, 1.455], [-.02, 1.435], [.2, 1.37], [.84, .92]], plan: [[-1.86, .81], [-1.74, .875], [-1.24, .925], [0, .895], [1.28, .925], [1.66, .87], [1.88, .78], [2.02, .6]], cw: [.785, .605], win: [-1.44, .62], pil: [-.3], doors: [.72, -.4], tail: "hoch", face: "rund", dl: 1, ex: 2 },
    bus: { r: .34, ax: [-1.34, 1.42], fl: .22, deck: [[-2.16, .86], [-2.18, 1.1], [-1.9, 1.14], [0, 1.13], [1.5, 1.1], [1.86, 1.02], [2.1, .84], [2.16, .56]], cab: [[-2.16, 1.08], [-2.04, 1.74], [-1.88, 1.86], [-.4, 1.91], [.78, 1.88], [1.06, 1.79], [1.76, 1.06]], plan: [[-2.18, .84], [-2.0, .9], [-1.34, .93], [0, .93], [1.42, .93], [1.8, .87], [2.02, .77], [2.16, .6]], cw: [.85, .72], win: [-1.96, 1.5], pil: [.52, -.72], doors: [1.42, .42, -.76], tail: "hoch", face: "rund", ex: 2 },
    wagen: { r: .42, ax: [-1.34, 1.4], fl: .36, deck: [[-2.12, .94], [-2.14, 1.14], [-1.9, 1.18], [-.4, 1.16], [.86, 1.12], [1.6, 1.08], [2.0, 1.0], [2.12, .86], [2.16, .7]], cab: [[-2.08, 1.12], [-1.92, 1.62], [-1.74, 1.73], [-.5, 1.78], [.2, 1.755], [.42, 1.69], [.98, 1.1]], plan: [[-2.14, .85], [-2.0, .91], [-1.34, .96], [0, .92], [1.4, .96], [1.84, .9], [2.06, .82], [2.16, .7]], cw: [.83, .68], win: [-1.86, .78], pil: [-.12, -1.02], doors: [.88, -.08, -.98], tail: "hoch", face: "rund", ex: 2 },
    /* flacher Mittelmotor-Keilsportwagen ohne großen Flügel */
    keil: { r: .34, ax: [-1.38, 1.38], fl: .15, deck: [[-2.24, .76], [-2.2, .92], [-1.95, .95], [-1.2, .92], [.4, .86], [1.35, .79], [1.92, .68], [2.2, .56], [2.28, .44]], cab: [[-1.78, .92], [-.82, 1.16], [-.25, 1.22], [.25, 1.21], [.58, 1.14], [1.34, .78]], plan: [[-2.24, .82], [-2.12, .92], [-1.6, .97], [-1.38, .99], [0, .94], [1.38, .96], [1.86, .9], [2.14, .78], [2.28, .58]], cw: [.78, .54], win: [-.96, 1.02], pil: [], doors: [1.02, -.42], tail: "keil", face: "oval", lip: 1, ex: 4 },
    /* klassisches Muscle-Coupé mit langer Haube und kraftvollem Heck */
    muscle: { r: .345, ax: [-1.38, 1.44], fl: .18, deck: [[-2.28, .82], [-2.24, .98], [-2.05, 1.01], [-1.35, .99], [-.4, .96], [1.05, .94], [1.75, .9], [2.16, .82], [2.3, .68], [2.36, .54]], cab: [[-1.92, .98], [-1.2, 1.29], [-.72, 1.37], [-.2, 1.39], [.18, 1.36], [.38, 1.29], [1.06, .92]], plan: [[-2.28, .82], [-2.16, .9], [-1.75, .94], [-1.38, .965], [0, .925], [1.44, .95], [1.96, .9], [2.24, .82], [2.36, .68]], cw: [.8, .59], win: [-1.32, .82], pil: [-.28], doors: [.9, -.46], tail: "block", face: "vier", lip: 1, hutze: 1, ex: 4 },
    /* tiefergelegter Sport-Kombi */
    kombi: { r: .335, ax: [-1.36, 1.4], fl: .18, deck: [[-2.24, .82], [-2.2, .98], [-1.96, 1.01], [-1.2, .99], [.85, .95], [1.5, .9], [2.0, .81], [2.22, .69], [2.3, .55]], cab: [[-2.14, .96], [-1.86, 1.38], [-1.62, 1.44], [-.5, 1.46], [.12, 1.43], [.34, 1.36], [1.04, .91]], plan: [[-2.24, .82], [-2.12, .89], [-1.7, .93], [-1.36, .945], [0, .915], [1.4, .94], [1.86, .88], [2.14, .79], [2.3, .62]], cw: [.8, .62], win: [-1.78, .82], pil: [-.1, -.96], doors: [.92, -.08, -.94], tail: "hoch", face: "vier", dl: 1, ex: 2 }
  };
  /* sportliche Formen: breiter und tiefer als die Serie */
  ["coupe", "gt", "rallye", "limo", "klein", "keil", "muscle", "kombi"].forEach(function (k) { var f = F[k], w = k === "limo" || k === "kombi" ? 1.035 : 1.055, t = k === "limo" || k === "kombi" ? .025 : .04; f.r += .008; f.fl -= .025; f.deck.forEach(function (p) { p[1] -= t; }); f.cab.forEach(function (p) { p[1] -= t * 1.15; }); f.plan.forEach(function (p) { p[1] *= w; }); f.fw = 1; });
  var L = {
    "": { c: 0xd01420, form: "coupe", rim: 0xb8bcc4, neon: 0xff4a28 },
    sonne: { c: 0xf2a900, form: "coupe", rim: 0x24262b, neon: 0xffb020 },
    kugel: { c: 0x3fb89a, form: "klein", rim: 0xe4e6ea, top: 0x15171b, neon: 0x40ffc0 },
    bus: { c: 0xe8702a, form: "bus", rim: 0xd8dade, top: 0xf4ead6, board: 1, neon: 0xff8a30 },
    wueste: { c: 0xa98c5a, form: "wagen", rim: 0x1c1d20, lamps: 1, spare: 1 },
    nacht: { c: 0x0c0d12, form: "gt", rim: 0x202228, neon: 0x20ffb0 },
    blaulicht: { c: 0xf0f2f6, form: "limo", rim: 0x9aa0a8, blue: 1, band: "#1746b8", neon: 0x3070ff },
    schwebe: { c: 0xaab6cc, form: "gt", hover: 1, neon: 0x9a6cff },
    rallye: { c: 0x1638a8, form: "rallye", rim: 0xc89a38, neon: 0x3078ff },
    kombi: { c: 0x7a1628, form: "kombi", rim: 0x9e7c48, neon: 0xff5040 },
    klassik: { c: 0x14583c, form: "muscle", rim: 0xcad0d8, stripe: "#dce2e8" },
    keil: { c: 0x9ea6b2, form: "keil", rim: 0x22252b, neon: 0xffb040 }
  };
/* Reihenfolge in der Auswahl. Namen wie in der Lumina Station. Preise und Besitz stehen nur dort (core.js, SHOP) */
  var GARAGE = [
    { key: "", name: "Roter Blitz", info: "Klassisches Sportcoupé" },
    { key: "sonne", name: "Sonnenkeil", info: "Flaches Coupé mit schwarzen Felgen" },
    { key: "kugel", name: "Knutschkugel", info: "Wendiger Kompakt-Sportler" },
    { key: "bus", name: "Strandbus", info: "Kult-Bus mit Brettern auf dem Dach" },
    { key: "wueste", name: "Wüstenfuchs", info: "Robust mit Dachlampen & Ersatzrad" },
    { key: "rallye", name: "Rallye-Turbo", info: "Viertürer mit Lufthutze & Goldfelgen" },
    { key: "kombi", name: "Street-Kombi", info: "Tiefergelegter Sport-Kombi" },
    { key: "nacht", name: "Nachtfalke", info: "Tiefschwarzes Reisecoupé" },
    { key: "blaulicht", name: "Blaulicht", info: "Sportlimousine mit Blaulicht" },
    { key: "klassik", name: "Muscle-Coupé", info: "Kraftvolles Coupé mit Rennstreifen" },
    { key: "keil", name: "Flach-Sportler", info: "Extra flacher Mittelmotor-Keil" },
    { key: "schwebe", name: "Schwebeflitzer", info: "Schwebt leise über dem Asphalt" }
  ];
  /* Gegner */
  var RIV = [[0x1240b0, "coupe", 0xc8ccd4, 0x2890ff], [0xc4c8ce, "gt", 0x8a8e96, 0xb8d8ff], [0xf0f2f4, "rallye", 0xa87c3a, 0xffb040], [0xf0c010, "coupe", 0x1c1d20, 0], [0x15171c, "limo", 0xb0b4bc, 0xb050ff], [0x108048, "klein", 0xd8dade, 0x40ff80], [0x3a4450, "rallye", 0xc0c4cc, 0xff3060]].map(function (r) { return { c: r[0], form: r[1], rim: r[2], neon: r[3] }; });

  /* weiche Kurve durch Stützpunkte, ohne Überschwingen */
  function curve(p) { var n = p.length, d = [], m = [], i; for (i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / Math.max(1e-4, p[i + 1][0] - p[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); return function (z) { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; for (i = 0; i < n - 2 && z > p[i + 1][0]; i++); var h = Math.max(1e-4, p[i + 1][0] - p[i][0]), t = (z - p[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * m[i + 1]; }; }
  function paintG(g, col) { var c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute("color", new T.BufferAttribute(a, 3)); return g; }
  function box(w, h, d, x, y, z, col, rx, ry) { var g = new T.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); g.deleteAttribute("uv"); return paintG(g, col); }
  function cyl(r, r2, h, n, x, y, z, col, ax) { var g = new T.CylinderGeometry(r, r2, h, n).toNonIndexed(); if (ax === "z") g.rotateX(PI / 2); if (ax === "x") g.rotateZ(PI / 2); g.translate(x, y, z); g.deleteAttribute("uv"); return paintG(g, col); }

  /* Maße einer Bauform, einmal ausgerechnet */
  var SH = {}; function shape(k) { if (SH[k]) return SH[k]; var f = F[k], s = { f: f, deck: curve(f.deck), cab: curve(f.cab), plan: curve(f.plan), z0: f.plan[0][0], z1: f.plan[f.plan.length - 1][0], c0: f.cab[0][0], c1: f.cab[f.cab.length - 1][0], R: f.r + .06 }; s.H = Math.max.apply(0, f.cab.map(function (p) { return p[1]; })) + .06; s.Z = 2.5;
    s.cabH = function (z) { return z <= s.c0 || z >= s.c1 ? -1 : s.cab(z); };
    s.fl = function (z) { var e = Math.min(z - s.z0, s.z1 - z); return f.fl + Math.max(0, .3 - e) * .28; };
    s.arch = function (z) { var y = s.fl(z); f.ax.forEach(function (a) { var d = Math.abs(z - a); if (d < s.R) y = Math.max(y, f.r + Math.sqrt(s.R * s.R - d * d)); }); return y; };
    s.flare = function (z) { var b = 0; f.ax.forEach(function (a) { var d = Math.abs(z - a) / (s.R * 1.55); if (d < 1) b = Math.max(b, Math.pow(1 - d * d, 1.5) * (f.fw ? .06 : .045)); }); return b; };
    /* Breite der Kabine in Höhe y */
    s.cx = function (z, y) { var b = s.deck(z), u = Math.max(0, Math.min(1, (y - b) / (s.H - .06 - b))); return Math.min(s.plan(z) * .9, f.cw[0]) * (1 - u) + f.cw[1] * u; };
    return (SH[k] = s); }

  /* Karosserie als Haut aus Querschnitten */
  var BG = {}; function bodyGeo(k) { if (BG[k]) return BG[k]; var s = shape(k), f = s.f, zs = [], i; for (i = 0; i <= 40; i++) zs.push(s.z0 + (s.z1 - s.z0) * i / 40); f.deck.concat(f.cab).forEach(function (p) { zs.push(p[0]); }); [.02, .05, .09, .14].forEach(function (e) { zs.push(s.z0 + e, s.z1 - e); }); f.ax.forEach(function (a) { [-1, -.96, -.86, -.7, -.5, -.25, 0, .25, .5, .7, .86, .96, 1].forEach(function (q) { zs.push(a + s.R * q); }); }); zs = zs.filter(function (z) { return z >= s.z0 && z <= s.z1; }).sort(function (a, b) { return a - b; }).filter(function (z, i, a) { return !i || z - a[i - 1] > .012; });
    function half(z) { var w = s.plan(z), fw = w + s.flare(z), b = s.arch(z), d = s.deck(z), top = d - .035, c = s.cabH(z), h = c > d ? c - d : 0, P = [], ys = function (y) { return Math.max(b + (y - f.fl) * .02, Math.min(y, top)); };
      P.push([w * .8, Math.min(b, d - .1)], [w * .955, b], [Math.max(w * .985, fw - .012), ys(f.fl + .1)], [fw, ys(f.r + .16)], [fw, ys(f.r + .3)], [w * .992, ys(Math.max(f.r + .34, top - .15))], [w * .965, top]);
      if (h > .015) { var bx = s.cx(z, d), y1 = d + h, tx = s.cx(z, y1); P.push([Math.min(w * .94, bx + .035), d + .004], [bx, d + .02 * Math.min(1, h * 5)], [bx + (tx - bx) * .5 + .008 * Math.min(1, h * 4), d + h * .5], [tx + .012, y1 - Math.min(.07, h * .3)], [tx - .05, y1 - .008], [tx * .55, y1 + .018], [0, y1 + .026]); }
      else P.push([w * .92, d - .008], [w * .86, d + .004], [w * .78, d + .01], [w * .66, d + .016], [w * .5, d + .022], [w * .28, d + .027], [0, d + .03]);
      return P; }
    var pos = [], R = zs.map(function (z) { var h = half(z), a = h.map(function (p) { return [-p[0], p[1], z]; }), b = h.slice(0, -1).reverse().map(function (p) { return [p[0], p[1], z]; }); return a.concat(b); }), m = R[0].length, tri = function (a, b, c) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
    for (i = 0; i + 1 < zs.length; i++) for (var j = 0; j + 1 < m; j++) { tri(R[i][j], R[i + 1][j], R[i + 1][j + 1]); tri(R[i][j], R[i + 1][j + 1], R[i][j + 1]); }
    [0, zs.length - 1].forEach(function (e) { var r = R[e]; for (j = 0; j < (m - 1) / 2; j++) { var a = r[j], b = r[j + 1], c = r[m - 2 - j], d = r[m - 1 - j]; if (e) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } } });
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g = T.toCreasedNormals(g, .5);
    /* Textur: Seite oben, Draufsicht in der Mitte, Heck und Front unten */
    var p = g.attributes.position, uv = new Float32Array(p.count * 2), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); for (i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); var zc = (A.z + B.z + C.z) / 3; var n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(), v = Math.abs(n.z) > .55 && (zc > Math.max(s.z1 - .5, s.c1 + .02) || zc < (f.tail === "hoch" ? s.z0 + .4 : Math.min(s.c0, s.z0 + .3))) ? (zc > 0 ? 3 : 2) : Math.abs(n.x) > .5 ? 0 : Math.abs(n.y) > .55 || Math.abs(n.z) > .6 ? 1 : 0; [A, B, C].forEach(function (q, k) { var U, V; if (v === 0) { U = (q.z + s.Z) / (2 * s.Z); V = .3 * (1 - q.y / s.H); } else if (v === 1) { U = (q.z + s.Z) / (2 * s.Z); V = .3 + .34 * (q.x + 1.05) / 2.1; } else { U = ((v === 2 ? -q.x : q.x) + 1.05) / 2.1 * .5 + (v === 3 ? .5 : 0); V = .64 + .36 * (1 - q.y / s.H); } uv[(i + k) * 2] = U; uv[(i + k) * 2 + 1] = 1 - V; }); }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2)); return (BG[k] = g); }

  /* Malt Lack, Scheiben, Leuchten und Fugen. Drei Bilder zugleich: Farbe, Oberfläche (grün rau, blau metallisch), Leuchten */
  var MAT = { lack: "rgb(0,66,120)", glas: "rgb(0,18,235)", matt: "rgb(0,190,0)", chrom: "rgb(0,40,255)", licht: "rgb(0,40,30)" }, EM = {}, N = 1024;
  function cvs() { var c = document.createElement("canvas"); c.width = c.height = N; return c.getContext("2d"); }
  function hex(c) { return "#" + ("00000" + c.toString(16)).slice(-6); }
  function paintCar(m) { var s = shape(m.form), f = s.f, X = [cvs(), cvs(), cvs()], body = hex(m.c), i;
    X[0].fillStyle = body; X[0].fillRect(0, 0, N, N); X[1].fillStyle = MAT.lack; X[1].fillRect(0, 0, N, N); X[2].fillStyle = "#000"; X[2].fillRect(0, 0, N, N);
    var kz = N / (2 * s.Z), ky = .3 * N / s.H, kx = .34 * N / 2.1, kw = .5 * N / 2.1, kh = .36 * N / s.H;
    function view(v) { X.forEach(function (x) { x.restore(); x.save(); x.beginPath(); if (v === 0) { x.rect(0, 0, N, .3 * N); x.clip(); x.setTransform(kz, 0, 0, -ky, s.Z * kz, .3 * N); } else if (v === 1) { x.rect(0, .3 * N, N, .34 * N); x.clip(); x.setTransform(kz, 0, 0, kx, s.Z * kz, .3 * N + 1.05 * kx); } else { var o = v === 3 ? .5 * N : 0; x.rect(o, .64 * N, .5 * N, .36 * N); x.clip(); x.setTransform(kw, 0, 0, -kh, o + 1.05 * kw, N); } }); } X.forEach(function (x) { x.save(); });
    function poly(P, col, mat, em) { X.forEach(function (x, i) { var c = i === 0 ? col : i === 1 ? mat && MAT[mat] : em; if (!c) return; x.beginPath(); P.forEach(function (p, j) { j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.fillStyle = c; x.fill(); }); }
    function rect(x0, y0, x1, y1, col, mat, em) { poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col, mat, em); }
    function disc(x, y, r, col, mat, em) { X.forEach(function (q, i) { var c = i === 0 ? col : i === 1 ? mat && MAT[mat] : em; if (!c) return; q.beginPath(); q.ellipse(x, y, r, r, 0, 0, 7); q.fillStyle = c; q.fill(); }); }
    function line(P, w, col, closed) { var x = X[0]; x.beginPath(); P.forEach(function (p, j) { j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); if (closed) x.closePath(); x.lineWidth = w; x.lineJoin = "round"; x.strokeStyle = col; x.stroke(); }
    function both(fn) { fn(1); fn(-1); }
    var GL = "#46525f", GAP = "rgba(0,0,0,.62)", HI = "rgba(255,255,255,.22)", BK = "#0e0f12", zr = s.z0, zf = s.z1, yT = s.deck(zr + .12);

    /* ---- Seite ---- */ view(0);
    var g = X[0].createLinearGradient(0, f.fl, 0, .95); g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(.45, "rgba(0,0,0,.12)"); g.addColorStop(1, "rgba(255,255,255,.07)"); X[0].fillStyle = g; X[0].fillRect(-s.Z, 0, 2 * s.Z, s.H);
    if (m.top != null) { var tp = [[s.c0, s.deck(s.c0) - .02]]; for (i = 0; i <= 30; i++) { var z = s.c0 + (s.c1 - s.c0) * i / 30; tp.push([z, s.H]); } tp.push([s.c1, s.deck(s.c1)]); poly(tp, hex(m.top)); }
    rect(-s.Z, 0, s.Z, f.fl + .05, BK, "matt"); if (m.band) rect(zr, .56, zf - .2, .7, m.band);
    f.ax.forEach(function (a) { disc(a, f.r, s.R + .028, "rgba(0,0,0,.55)"); });
    /* Sicke */ var sk = [], sk2 = []; for (i = 0; i <= 24; i++) { z = zr + .1 + (zf - zr - .25) * i / 24; var y = s.deck(z) - .16; sk.push([z, y]); sk2.push([z, y + .016]); } line(sk, .016, "rgba(0,0,0,.28)"); line(sk2, .012, HI); line([[f.ax[0] + s.R + .05, f.fl + .12], [f.ax[1] - s.R - .05, f.fl + .1]], .014, "rgba(0,0,0,.35)");
    /* Seitenscheiben: folgt der Dachlinie, hinten schräge Säule */
    var w0 = f.win[0], w1 = f.win[1], P = [], Q = [], n = 28; for (i = 0; i <= n; i++) { z = w0 + (w1 - w0) * i / n; var lo = s.deck(z) + .035, hi = s.cabH(z) - .062; hi = Math.min(hi, lo + (z - w0) * 1.5 + .05); if (hi < lo + .012) hi = lo + .006; P.push([z, hi]); Q.unshift([z, lo]); } var W = P.concat(Q); line(W, .05, BK, true); poly(W, GL, "glas"); X[0].save(); X[0].beginPath(); W.forEach(function (p, j) { j ? X[0].lineTo(p[0], p[1]) : X[0].moveTo(p[0], p[1]); }); X[0].clip(); f.pil.forEach(function (z) { X[0].fillStyle = BK; X[0].beginPath(); X[0].moveTo(z - .05, .8); X[0].lineTo(z + .05, .8); X[0].lineTo(z - .02, 2); X[0].lineTo(z - .1, 2); X[0].fill(); }); X[0].restore();
    /* Türen, Griffe, Tankdeckel, Blinker */
    f.doors.forEach(function (z, j) { var t = s.deck(z) - .01; line([[z + (j ? .02 : -.04), t], [z, t - .25], [z, f.fl + .16], [z + (j ? .05 : -.08), f.fl + .1]], .013, GAP); if (j) { rect(z + .07, t - .135, z + .25, t - .105, "rgba(0,0,0,.45)"); rect(z + .07, t - .122, z + .25, t - .1, body, "lack"); } }); line([[f.doors[f.doors.length - 1], f.fl + .1], [f.doors[0] - .08, f.fl + .1]], .012, GAP);
    X[0].beginPath(); X[0].ellipse(f.ax[0] + .02, s.deck(f.ax[0]) - .13, .075, .075, 0, 0, 7); X[0].lineWidth = .009; X[0].strokeStyle = GAP; X[0].stroke(); rect(f.ax[1] - s.R - .16, .66, f.ax[1] - s.R - .06, .69, "#e88020", "licht");
    line([[zr, .56], [zr + .3, .56], [zr + .36, .4]], .012, GAP); line([[zf, .5], [zf - .3, .53], [zf - .36, .38]], .012, GAP);
    /* Leuchten laufen um die Ecke */
    var hy = s.deck(zf - .3), ty = yT; rect(zr - .1, ty - .25, zr + (f.tail === "hoch" ? .1 : .2), ty - .07, "#a01018", "licht", "#c81420"); if (f.tail === "hoch") rect(zr - .1, ty - .34, zr + .12, ty + .02, "#a01018", "licht", "#c81420"); poly([[zf + .1, hy - .2], [zf - .36, hy - .13], [zf - .42, hy - .035], [zf + .1, hy - .06]], "#c8d4e0", "chrom", "#303438");

    /* ---- Draufsicht ---- */ view(1);
    if (m.stripe) both(function (k) { rect(zr, k * .05, zf, k * .22, m.stripe, "lack"); });
    if (m.top != null) { var ro = f.cab.filter(function (p) { return p[1] > s.H - .2; }); rect(ro[0][0] - .02, -.8, ro[ro.length - 1][0] + .02, .8, hex(m.top)); }
    function pane(za, zb, a, b) { poly([[za, -a], [zb, -b], [zb, b], [za, a]], BK, "matt"); var d = zb > za ? .035 : -.035; poly([[za + d, -a + .045], [zb - d, -b + .04], [zb - d, b - .04], [za + d, a - .045]], GL, "glas"); }
    var top = f.cab.filter(function (p) { return p[1] > s.H - .16; }), tz0 = top[0][0], tz1 = top[top.length - 1][0]; pane(s.c1 + .02, tz1 - .02, s.cx(s.c1 - .08, s.deck(s.c1)) + .01, f.cw[1] - .02); pane(s.c0 - .01, tz0 + .02, s.cx(s.c0 + .1, s.deck(s.c0)) - .02, f.cw[1] - .03);
    line([[s.c1 - .02, -.5], [s.c1 - .1, .1]], .016, "#050506"); line([[s.c1 - .02, 0], [s.c1 - .1, .55]], .016, "#050506");
    /* Haube: Fugen und zwei Sicken */ both(function (k) { line([[s.c1 + .04, k * .77], [zf - .5, k * .74], [zf - .22, k * .62]], .013, GAP); line([[s.c1 + .08, k * .4], [zf - .3, k * .27]], .03, "rgba(0,0,0,.16)"); line([[s.c1 + .08, k * .425], [zf - .3, k * .295]], .014, HI); }); line([[zf - .22, -.62], [zf - .16, 0], [zf - .22, .62]], .013, GAP); line([[s.c1 + .05, -.77], [s.c1 + .05, .77]], .02, GAP);
    /* Heckdeckel */ if (!f.dl && f.tail !== "hoch") both(function (k) { line([[s.c0 - .06, k * .7], [zr + .02, k * .68]], .013, GAP); });
    /* Leuchten von oben */ both(function (k) { poly([[zf - .42, k * .86], [zf - .14, k * .82], [zf + .05, k * .5], [zf - .06, k * .5], [zf - .26, k * .66]], "#c8d4e0", "chrom", "#26292c"); });

    /* ---- Heck ---- */ view(2);
    if (m.stripe) both(function (k) { rect(k * .05, .45, k * .22, yT, m.stripe, "lack"); });
    g = X[0].createLinearGradient(0, f.fl, 0, yT); g.addColorStop(0, "rgba(0,0,0,.4)"); g.addColorStop(.5, "rgba(0,0,0,.05)"); g.addColorStop(1, "rgba(255,255,255,.06)"); X[0].fillStyle = g; X[0].fillRect(-1.05, 0, 2.1, s.H);
    rect(-1.05, 0, 1.05, f.fl + .14, BK, "matt"); [-.3, -.1, .1, .3].forEach(function (x) { rect(x - .012, f.fl - .06, x + .012, f.fl + .12, "#26282d", "matt"); }); line([[-.95, .55], [.95, .55]], .014, GAP); line([[-.95, .535], [.95, .535]], .012, HI);
    var RD = "#b01019", RL = "#ff2a30", lw = s.plan(zr + .06);
    both(function (k) { var a = k * (lw + .1), b = k * .4, q;
      if (f.tail === "block") { poly([[a, yT - .26], [b, yT - .25], [b - k * .04, yT - .08], [a, yT - .055]], RD, "licht", "#a00c14"); q = yT - .2; rect(k * .44, q - .03, a, q + .028, "#f0a848", "licht", "#40200a"); rect(k * .46, yT - .145, a, yT - .085, "#ff5048", "licht", RL); rect(k * .4, q - .03, k * .52, q + .028, "#e8e8ec", "licht"); }
      else if (f.tail === "keil") { poly([[a, yT - .28], [k * .5, yT - .22], [k * .36, yT - .1], [a, yT - .07]], RD, "licht", "#a00c14"); poly([[a, yT - .2], [k * .52, yT - .165], [k * .44, yT - .115], [a, yT - .1]], "#ff5048", "licht", RL); poly([[a, yT - .26], [k * .56, yT - .215], [k * .56, yT - .185], [a, yT - .215]], "#e8e0d8", "licht"); }
      else if (f.tail === "trapez") { poly([[a, yT - .3], [k * .5, yT - .29], [k * .42, yT - .09], [a, yT - .07]], "#7a0c14", "licht", "#500408"); disc(k * .74, yT - .185, .082, "#ff5048", "licht", RL); disc(k * .74, yT - .185, .03, "#f0f0f0", "licht", "#602020"); disc(k * .565, yT - .185, .062, "#ff7060", "licht", "#d01820"); }
      else { rect(k * .66, yT - .36, a, yT + .02, RD, "licht", "#a00c14"); disc(k * .76, yT - .08, .066, "#ff5048", "licht", RL); disc(k * .76, yT - .25, .06, "#f0c080", "licht", "#401808"); }
      line([[k * .38, yT - .01], [k * .38, .56]], .011, f.tail === "hoch" ? "rgba(0,0,0,0)" : GAP); rect(k * .55, .4, k * .8, .43, "#c01820", "licht", "#300408"); });
    if (f.tail === "hoch") { var y0 = yT + .05, y1 = s.H - .13, xa = s.cx(zr + .1, s.deck(zr)) - .03, xb = f.cw[1] - .03; poly([[-xa - .03, y0 - .03], [xa + .03, y0 - .03], [xb + .03, y1 + .05], [-xb - .03, y1 + .05]], BK, "matt"); poly([[-xa, y0], [xa, y0], [xb, y1], [-xb, y1]], GL, "glas"); line([[-.02, y0 + .015], [.3, y0 + .05]], .016, "#050506"); }
    if (f.tail !== "hoch") { rect(-.38, yT - .055, .38, yT - .03, "rgba(0,0,0,.5)"); rect(-.2, yT - .075, .2, yT - .058, "#ff3030", "licht", RL); } else { both(function (k) { line([[k * .62, .58], [k * .62, yT]], .012, GAP); }); }
    var py = f.tail === "hoch" ? .66 : yT - .3; rect(-.29, py - .075, .29, py + .075, "rgba(0,0,0,.4)"); rect(-.26, py - .055, .26, py + .055, "#f2f2ec", "matt", "#2a2a28"); rect(-.26, py - .055, -.225, py + .055, "#1840a0", "matt");
    X[0].save(); X[0].translate(.015, py); X[0].scale(.001, -.001); X[0].fillStyle = "#16181c"; X[0].font = "700 92px Arial, sans-serif"; X[0].textAlign = "center"; X[0].textBaseline = "middle"; X[0].fillText("ND " + (10 + (m.c % 89)), 0, 4); X[0].restore();

    /* ---- Front ---- */ view(3);
    X[0].fillStyle = g; X[0].fillRect(-1.05, 0, 2.1, s.H); rect(-1.05, 0, 1.05, f.fl + .03, BK, "matt"); poly([[-.62, f.fl + .05], [.62, f.fl + .05], [.54, f.fl + .2], [-.54, f.fl + .2]], "#08090b", "matt"); for (i = 0; i < 5; i++) rect(-.56, f.fl + .07 + i * .026, .56, f.fl + .078 + i * .026, "#24262b", "matt"); both(function (k) { rect(k * .62, f.fl + .08, k * .8, f.fl + .18, "#0a0b0d", "matt"); disc(k * .7, f.fl + .13, .038, "#e8eef4", "chrom", "#30322c"); });
    line([[-.9, .5], [.9, .5]], .012, GAP); rect(-.4, .52, .4, .62, "#0a0b0d", "matt"); [.545, .57, .595].forEach(function (y) { rect(-.38, y - .005, .38, y + .005, "#8a9098", "chrom"); }); if (f.face !== "rund") rect(-.018, .52, .018, .62, body, "lack");
    both(function (k) { poly([[k * .46, .55], [k * .95, .56], [k * .95, .72], [k * .5, .66]], "#14171b", "glas"); if (f.face === "vier") [[.56, .045], [.7, .052]].forEach(function (q) { disc(k * q[0], .612, q[1], "#e8f0f8", "chrom", "#8890a0"); }); else if (f.face === "oval") poly([[k * .5, .575], [k * .8, .585], [k * .82, .66], [k * .54, .645]], "#e8f0f8", "chrom", "#8890a0"); else disc(k * .64, .615, .066, "#e8f0f8", "chrom", "#8890a0"); });
    X.forEach(function (x) { x.restore(); });
    var tx = X.map(function (x, i) { var t = new T.CanvasTexture(x.canvas); if (i !== 1) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }); return new T.MeshStandardMaterial({ map: tx[0], roughnessMap: tx[1], metalnessMap: tx[1], roughness: 1, metalness: 1, emissive: 0xffffff, emissiveMap: tx[2], emissiveIntensity: 1.5, envMapIntensity: 1.55, side: T.DoubleSide }); }

  function build(m) { var s = shape(m.form), f = s.f, g = new T.Group(), D = [], P = [], hov = m.hover ? .12 : 0, dk = 0x101114, zr = s.z0, zf = s.z1, i, C = m.c, gl = [];
    var skin = paintCar(m), b = new T.Mesh(bodyGeo(m.form), skin); b.position.y = hov; g.add(b);
    /* Unterboden, Radkästen */ D.push(box(1.3, .34, zf - zr - .3, 0, f.fl + .22, (zr + zf) / 2, 0x08090a)); f.ax.forEach(function (a) { D.push(box(1.62, .5, s.R * 1.9, 0, f.r + .13, a, 0x060607)); });
    /* Auspuff, Heckschürze, Frontlippe, Schweller */
    if (!m.hover) (f.ex === 4 ? [.46, .58] : [.52]).forEach(function (x) { [-1, 1].forEach(function (k) { D.push(cyl(.044, .044, .16, 12, k * x, f.fl + .125, zr + .02, 0xa8acb4, "z")); D.push(cyl(.034, .034, .165, 12, k * x, f.fl + .125, zr + .016, 0x050505, "z")); }); }); D.push(box(1.2, .03, .2, 0, f.fl + .055, zf - .1, 0x08090a)); [-1, 1].forEach(function (k) { D.push(box(.05, .06, f.ax[1] - f.ax[0] - s.R * 2.1, k * (s.plan(0) - .03), f.fl + .005, (f.ax[0] + f.ax[1]) / 2, dk)); });
    /* Spiegel */ var mz = f.win[1] - .1, my = s.deck(mz) + .1; [-1, 1].forEach(function (k) { P.push(box(.17, .115, .09, k * (s.plan(mz) + .045), my, mz, C, 0, k * -.18)); D.push(box(.15, .09, .01, k * (s.plan(mz) + .045), my, mz - .05, 0x39424c, 0, k * -.18)); D.push(box(.1, .03, .05, k * (s.plan(mz) - .05), my - .05, mz + .01, dk)); });
    /* kleine Abrisskante statt Flügel */ if (f.lip) { var ly = s.deck(zr + .05); P.push(box(1.36, .028, .12, 0, ly + .026, zr + .075, C, .22)); }
    if (f.hutze) { P.push(box(.5, .07, .42, 0, s.deck(1.3) + .055, 1.3, C, .1)); D.push(box(.42, .045, .02, 0, s.deck(1.5) + .068, 1.512, 0x050506)); }
    if (f.dl) P.push(box(1.12, .03, .2, 0, s.H - .1, -1.6, C, .12));
    var gmax = s.H - .03; if (m.board) { D.push(box(1.36, .04, .05, 0, gmax + .06, -1.1, dk)); D.push(box(1.36, .04, .05, 0, gmax + .06, .4, dk)); [[-.27, 0x38c8a0], [.31, 0xffd23c]].forEach(function (q) { var e = new T.SphereGeometry(1, 16, 8).toNonIndexed(); e.scale(.29, .045, 1.35); e.translate(q[0], gmax + .13, -.35); e.deleteAttribute("uv"); P.push(paintG(e, q[1])); }); }
    if (m.lamps) { D.push(box(1.3, .05, .06, 0, gmax + .06, .14, dk)); [-.45, -.15, .15, .45].forEach(function (x) { D.push(cyl(.09, .09, .1, 14, x, gmax + .15, .15, 0xffe9b0, "z")); }); D.push(box(1.15, .05, 1.3, 0, gmax + .05, -.95, 0x26282c)); D.push(box(.5, .2, .8, .2, gmax + .17, -1, 0x46543a)); }
    if (m.spare) { D.push(cyl(.37, .37, .2, 20, 0, 1.0, zr - .12, 0x15161a, "z")); D.push(cyl(.2, .2, .22, 14, 0, 1.0, zr - .125, 0x9a9ea6, "z")); }
    if (m.blue) { D.push(box(1.05, .05, .24, 0, gmax + .04, -.35, dk)); [-1, 1].forEach(function (k) { var mt = new T.MeshBasicMaterial({ color: k < 0 ? 0x2a6cff : 0xff3048 }), h = new T.Mesh(new T.BoxGeometry(.44, .11, .2), mt); h.position.set(k * .27, gmax + .12 + hov, -.35); g.add(h); gl.push(mt); }); }
    if (m.neon) { var np = new T.Mesh(new T.PlaneGeometry(3.8, 6.3), new T.MeshBasicMaterial({ color: m.neon, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -300, opacity: .88, blending: T.AdditiveBlending, depthWrite: false, map: soft() })); np.rotation.x = -PI / 2; np.position.y = .06; np.userData.glow = 1; g.add(np); }
    var paint = new T.MeshStandardMaterial({ vertexColors: true, metalness: .45, roughness: .24, envMapIntensity: 1.38 }), dark = new T.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .6 }); [[P, paint], [D, dark]].forEach(function (q) { if (!q[0].length) return; var h = new T.Mesh(T.mergeGeometries(q[0]), q[1]); h.position.y = hov; g.add(h); });
    /* Räder */ var wheels = []; f.ax.slice().reverse().forEach(function (z) { [-1, 1].forEach(function (k) { var p = new T.Group(), w = new T.Mesh(wheel(f.r, m.hover, m.rim == null ? 0xc8ccd4 : m.rim), wheelMat()), o = s.plan(z) + s.flare(z) - .02; if (m.hover) { w.rotation.z = PI / 2; p.position.set(k * (o - .2), .26, z); p.userData.hover = 1; } else p.position.set(k * (o - .125), f.r, z); if (k < 0) w.scale.x = -1; p.add(w); p.userData.w = w; g.add(p); wheels.push(p); }); });
    return { shiny: [skin, paint], g: g, wheels: wheels, brake: { color: { setRGB: function (r) { skin.emissiveIntensity = r > 3 ? 5.5 : 1.7; } } }, blue: gl, r: f.r, len: zf - zr, w: s.plan(zr + .06) * 2, back: zr, exY: f.fl + .125, lampY: s.deck(zr + .12) - .16, form: m.form }; }
  /* geparkte Autos: Karosserie und Kleinteile als je eine Geometrie */
  function parked(m) { var b = build(m), A = [], out = []; b.g.updateMatrixWorld(true); b.g.traverse(function (h) { if (!h.isMesh || h.userData.glow) return; if (h.geometry.attributes.uv && h.geometry.attributes.uv.count) { h.material.emissiveIntensity = .12; out.push([h.geometry.clone().applyMatrix4(h.matrixWorld), h.material]); } else { var a = h.geometry.clone(); if (a.index) a = a.toNonIndexed(); if (a.attributes.color) A.push(a.applyMatrix4(h.matrixWorld)); } }); out.push([T.mergeGeometries(A), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3, side: T.DoubleSide })]); return out; }

  var WG = {}, WM; function wheelMat() { return WM || (WM = new T.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .4 })); }
  function wheel(r, hov, rim) { var k = r + (hov ? "h" : "") + rim; if (WG[k]) return WG[k]; var A = [], i, cy = function (R, w, x, col, n) { A.push(cyl(R, R, w, n || 24, x, 0, 0, col, "x")); };
    if (hov) { cy(r * .95, .1, 0, 0x2a2c34); cy(r * .7, .12, 0, 0xb8a0ff); return (WG[k] = T.mergeGeometries(A)); }
    cy(r, .25, 0, 0x0e0f11, 26); cy(r * .74, .252, 0, 0x08090a); cy(r * .5, .03, .1, 0x6a6e76, 20); A.push(box(.05, r * .3, r * .2, .115, 0, r * .42, 0xb01818));
    for (i = 0; i < 5; i++) [-.11, .11].forEach(function (o) { var b = new T.BoxGeometry(.028, r * .68, r * .09).toNonIndexed(); b.translate(.128, r * .36, 0); b.rotateX(i * PI * .4 + o); b.deleteAttribute("uv"); A.push(paintG(b, rim)); });
    cy(r * .13, .04, .125, rim, 12); var t = new T.TorusGeometry(r * .72, .022, 6, 28).toNonIndexed(); t.rotateY(PI / 2); t.translate(.12, 0, 0); t.deleteAttribute("uv"); A.push(paintG(t, rim)); return (WG[k] = T.mergeGeometries(A)); }
  var SF; function soft() { if (SF) return SF; var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d"), q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, "#fff"); q.addColorStop(.5, "#ffffff70"); q.addColorStop(1, "#fff0"); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return (SF = new T.CanvasTexture(c)); }
  return { L: L, RIV: RIV, F: F, GARAGE: GARAGE, build: build, parked: parked, soft: soft };
})();
