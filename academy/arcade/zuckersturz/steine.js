/* Zuckersturz – alle Süßigkeiten, gezeichnet in Code (keine Bilddateien).
   ZS_STEINE.paint(ctx, s, kind, skin) malt ein Kästchen in 0…s. ZS_STEINE.piece(skin) = Vorschaubild für den Shop (shop.js, Art z).
   kind: I O T S Z J L = Spielsteine · keks, bruch (angeknackster Keks) · schoko (steigende Schokolade) · kara Karamell · gum Kaugummi · brause · regen Regenbogenbonbon
   skin (nur Optik, Preise in core.js SHOP): "" Naschmischung · lakritz · eis · macaron · donut · gold. Jede Sorte behält ihre Farbe, damit man sie überall erkennt. */
window.ZS_STEINE = (function () {
  "use strict";
  var TAU = Math.PI * 2;
  /* Farben je Stein: [hell, mitte, dunkel, Kante] */
  var C = {
    I: ["#b6f6ff", "#36c9ee", "#128fc4", "#0a5f8c"], O: ["#fff3a0", "#ffcf2b", "#ec9a0c", "#a8620a"], T: ["#e6c4ff", "#a65bf2", "#6d2cc0", "#451583"], S: ["#d5ff9c", "#6fd136", "#35971f", "#1d6414"],
    Z: ["#ffb3bd", "#ff476b", "#c9183f", "#850d2c"], J: ["#dba272", "#a9653a", "#743c1e", "#45200e"], L: ["#ffd79a", "#ff922b", "#dc5c0a", "#973906"],
    gum: ["#ffc9ee", "#ff6fcb", "#d9339d", "#8f1767"], kara: ["#ffe3a3", "#e9a441", "#b56a17", "#74400b"], schoko: ["#9a5a35", "#633018", "#43200f", "#2a1208"], brause: ["#ffffff", "#c8f0ff", "#7cc3ee", "#3f7fb8"]
  };
  function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
  function lin(x, y0, y1, c) { var g = x.createLinearGradient(0, y0, 0, y1); c.forEach(function (q, i) { g.addColorStop(i / (c.length - 1), q); }); return g; }
  function rad(x, a, b, r, c) { var g = x.createRadialGradient(a, b, 0, a, b, r); c.forEach(function (q, i) { g.addColorStop(i / (c.length - 1), q); }); return g; }
  function disc(x, a, b, r, f) { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
  function rng(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }

  /* Körper: Kante, Verlauf, Muster (auf die Form zugeschnitten), Schatten unten, Glanz oben */
  function body(x, s, c, o) {
    var i = s * .035, w = s - 2 * i, r = s * (o.r || .26);
    x.save(); rr(x, i, i, w, w, r); x.fillStyle = c[3]; x.fill();
    var j = s * .075, v = s - 2 * j; rr(x, j, j * .85, v, v, r * .86); x.fillStyle = lin(x, j, s - j, [c[0], c[1], c[1], c[2]]); x.fill(); x.clip();
    if (o.pat) o.pat(x, s, c);
    x.fillStyle = lin(x, s * .62, s, [c[3] + "00", c[3] + "99"]); x.fillRect(0, s * .62, s, s);
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = s * .05; rr(x, j + s * .025, j * .85 + s * .025, v - s * .05, v * 1.3, r * .8); x.stroke();
    x.restore(); if (!o.matt) gloss(x, s, o.g == null ? 1 : o.g); }
  function gloss(x, s, a) {
    x.save(); x.globalAlpha = a; x.fillStyle = lin(x, s * .12, s * .44, ["rgba(255,255,255,.85)", "rgba(255,255,255,.06)"]);
    x.beginPath(); x.moveTo(s * .19, s * .30); x.quadraticCurveTo(s * .19, s * .15, s * .34, s * .145); x.lineTo(s * .66, s * .145); x.quadraticCurveTo(s * .81, s * .15, s * .81, s * .30); x.quadraticCurveTo(s * .5, s * .46, s * .19, s * .30); x.fill();
    x.fillStyle = "rgba(255,255,255,.95)"; x.save(); x.translate(s * .28, s * .245); x.rotate(-.6); x.beginPath(); x.ellipse(0, 0, s * .062, s * .036, 0, 0, TAU); x.fill(); x.restore();
    x.fillStyle = "rgba(255,255,255,.5)"; x.beginPath(); x.ellipse(s * .73, s * .80, s * .07, s * .025, -.5, 0, TAU); x.fill(); x.restore(); }

  /* ---------- Muster der Naschmischung ---------- */
  function stripes(x, s, col, n, tilt) { x.fillStyle = col; for (var i = -n; i < n * 2; i++) { x.beginPath(); var a = i * s / n * 1.15; x.moveTo(a, 0); x.lineTo(a + s / n * .52, 0); x.lineTo(a + s / n * .52 + tilt * s, s); x.lineTo(a + tilt * s, s); x.fill(); } }
  function sugar(x, s, col, seed, n) { var r = rng(seed); for (var i = 0; i < n; i++) { var a = r() * s, b = r() * s, q = s * (.012 + r() * .016); x.fillStyle = i % 3 ? col : "rgba(255,255,255,.95)"; x.fillRect(a, b, q * 1.5, q * 1.5); } }
  var PAT = {
    I: function (x, s) { stripes(x, s, "rgba(255,255,255,.82)", 3, .55); },
    O: function (x, s) { x.fillStyle = rad(x, s * .5, s * .6, s * .5, ["rgba(255,250,190,.95)", "rgba(255,220,70,0)"]); x.fillRect(0, 0, s, s); sugar(x, s, "rgba(255,255,235,.85)", 77, 70); },
    T: function (x, s) { x.save(); x.translate(s / 2, s / 2); x.strokeStyle = "rgba(255,240,255,.78)"; x.lineWidth = s * .085; x.lineCap = "round"; x.beginPath(); for (var i = 0; i <= 70; i++) { var a = i / 70 * TAU * 2.15, r = s * (.02 + .5 * i / 70); if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r); else x.moveTo(0, 0); } x.stroke(); x.restore(); },
    S: function (x, s) { x.fillStyle = rad(x, s * .5, s * .68, s * .42, ["rgba(240,255,170,.95)", "rgba(170,240,80,0)"]); x.fillRect(0, 0, s, s); [[.3, .66, .05], [.62, .6, .035], [.7, .75, .055], [.46, .8, .03], [.4, .52, .025]].forEach(function (b) { x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = s * .018; x.beginPath(); x.arc(b[0] * s, b[1] * s, b[2] * s, 0, TAU); x.stroke(); }); },
    Z: function (x, s) { x.strokeStyle = "rgba(255,255,255,.88)"; x.lineWidth = s * .1; [-.12, .24, .6].forEach(function (o) { x.beginPath(); x.moveTo(-s * .05, (o + .32) * s); x.bezierCurveTo(s * .3, (o - .02) * s, s * .65, (o + .66) * s, s * 1.05, (o + .28) * s); x.stroke(); }); },
    J: function (x, s) { x.fillStyle = "rgba(60,25,8,.38)"; rr(x, s * .235, s * .255, s * .53, s * .53, s * .1); x.fill(); x.fillStyle = lin(x, s * .25, s * .75, ["#c98555", "#9a5830"]); rr(x, s * .235, s * .225, s * .53, s * .52, s * .1); x.fill(); x.strokeStyle = "#fff0d8"; x.lineWidth = s * .045; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(s * .3, s * .6); x.lineTo(s * .42, s * .42); x.lineTo(s * .5, s * .6); x.lineTo(s * .6, s * .42); x.lineTo(s * .7, s * .58); x.stroke(); },
    L: function (x, s) { x.save(); x.translate(s * .5, s * .53); disc(x, 0, 0, s * .38, "rgba(255,240,200,.95)"); for (var i = 0; i < 8; i++) { x.rotate(TAU / 8); x.fillStyle = "#ff9c33"; x.beginPath(); x.moveTo(s * .05, 0); x.lineTo(s * .30, -s * .095); x.quadraticCurveTo(s * .365, 0, s * .30, s * .095); x.closePath(); x.fill(); } x.restore(); }
  };

  /* ---------- Besondere Steine ---------- */
  var OWN = {
    keks: function (x, s) { cookie(x, s, 0); }, bruch: function (x, s) { cookie(x, s, 1); },
    schoko: function (x, s) { var c = C.schoko; x.fillStyle = lin(x, 0, s, [c[1], c[2], c[2]]); x.fillRect(-.5, -.5, s + 1, s + 1); x.strokeStyle = "rgba(190,120,75,.55)"; x.lineWidth = s * .05; x.lineCap = "round"; x.beginPath(); x.moveTo(s * .16, s * .34); x.quadraticCurveTo(s * .4, s * .2, s * .64, s * .32); x.stroke(); x.strokeStyle = "rgba(20,6,2,.35)"; x.beginPath(); x.moveTo(s * .3, s * .74); x.quadraticCurveTo(s * .6, s * .86, s * .86, s * .7); x.stroke(); },
    kara: function (x, s) { body(x, s, C.kara, { r: .34, pat: function (x, s) { x.fillStyle = "rgba(150,82,16,.5)"; x.beginPath(); x.moveTo(0, s * .5); x.bezierCurveTo(s * .25, s * .36, s * .35, s * .72, s * .55, s * .56); x.bezierCurveTo(s * .72, s * .42, s * .8, s * .68, s, s * .52); x.lineTo(s, s); x.lineTo(0, s); x.fill(); x.strokeStyle = "rgba(255,240,190,.8)"; x.lineWidth = s * .035; x.beginPath(); x.moveTo(0, s * .5); x.bezierCurveTo(s * .25, s * .36, s * .35, s * .72, s * .55, s * .56); x.bezierCurveTo(s * .72, s * .42, s * .8, s * .68, s, s * .52); x.stroke(); } }); },
    gum: function (x, s) { body(x, s, C.gum, { r: .42, pat: function (x, s) { x.fillStyle = rad(x, s * .5, s * .62, s * .36, ["rgba(255,225,246,.95)", "rgba(255,150,215,0)"]); x.fillRect(0, 0, s, s); x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = s * .03; x.beginPath(); x.arc(s * .5, s * .62, s * .2, 0, TAU); x.stroke(); } }); },
    brause: function (x, s) { var c = C.brause; disc(x, s / 2, s / 2, s * .47, c[3]); disc(x, s / 2, s * .49, s * .43, lin(x, 0, s, [c[0], c[1], c[2]])); x.save(); x.beginPath(); x.arc(s / 2, s * .49, s * .43, 0, TAU); x.clip(); sugar(x, s, "rgba(90,170,225,.55)", 31, 60); x.restore();
      x.fillStyle = "#ff4f8b"; x.beginPath(); for (var i = 0; i < 16; i++) { var r = i % 2 ? s * .13 : s * .29, a = i / 16 * TAU; x.lineTo(s / 2 + Math.cos(a) * r, s * .5 + Math.sin(a) * r); } x.closePath(); x.fill(); disc(x, s / 2, s / 2, s * .085, "#fff4a8"); gloss(x, s, .55); },
    regen: function (x, s) { var q = ["#ff4f6d", "#ff9a2e", "#ffd93b", "#63d644", "#36c5f0", "#a35bf2"], cx = s / 2, cy = s * .5; disc(x, cx, cy, s * .475, "#5b2a7a"); x.save(); x.beginPath(); x.arc(cx, cy, s * .43, 0, TAU); x.clip();
      for (var i = 0; i < 6; i++) { x.fillStyle = q[i]; x.beginPath(); x.moveTo(cx, cy); for (var j = 0; j <= 10; j++) { var a = i * TAU / 6 + j / 10 * 1.1, r = s * .5 * j / 10; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } for (j = 0; j <= 6; j++) { a = i * TAU / 6 + 1.1 + j / 6 * TAU / 6; x.lineTo(cx + Math.cos(a) * s * .5, cy + Math.sin(a) * s * .5); } for (j = 10; j >= 0; j--) { a = (i + 1) * TAU / 6 + j / 10 * 1.1; r = s * .5 * j / 10; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); }
      x.fillStyle = lin(x, s * .55, s, ["rgba(60,10,90,0)", "rgba(60,10,90,.5)"]); x.fillRect(0, 0, s, s); x.restore(); disc(x, cx, cy, s * .09, "#fff"); gloss(x, s, .9); }
  };
  function cookie(x, s, cr) { var r = rng(5), i, n = 22; x.save(); x.translate(s / 2, s / 2);
    function blob(q, dy) { x.beginPath(); for (i = 0; i <= n; i++) { var a = i / n * TAU, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), k = q * (.72 + .28 * Math.min(1.28, sq)) * (1 + .018 * Math.sin(i * 2.4)); x.lineTo(Math.cos(a) * k, Math.sin(a) * k + dy); } x.closePath(); }
    blob(s * .465, 0); x.fillStyle = "#7d4a1c"; x.fill(); blob(s * .43, -s * .015); x.fillStyle = rad(x, -s * .1, -s * .14, s * .62, ["#ffdf9f", "#eab868", "#c98a3e"]); x.fill(); x.clip();
    for (i = 0; i < 26; i++) { x.fillStyle = i % 2 ? "rgba(150,92,36,.35)" : "rgba(255,240,200,.45)"; x.fillRect((r() - .5) * s * .86, (r() - .5) * s * .86, s * .03, s * .025); }
    [[-.2, -.17, .085], [.17, -.2, .07], [.02, .03, .09], [-.22, .17, .07], [.22, .16, .085], [.0, .27, .05]].forEach(function (c) { disc(x, c[0] * s, c[1] * s + s * .012, c[2] * s, "#4a220d"); disc(x, c[0] * s, c[1] * s - s * .008, c[2] * s * .88, "#7b4020"); disc(x, c[0] * s - s * .02, c[1] * s - s * .03, c[2] * s * .28, "rgba(255,225,190,.7)"); });
    if (cr) { x.strokeStyle = "#3b1b08"; x.lineWidth = s * .055; x.lineJoin = "round"; x.beginPath(); x.moveTo(-s * .12, -s * .46); x.lineTo(-s * .02, -s * .2); x.lineTo(-s * .16, -s * .02); x.lineTo(s * .06, s * .14); x.lineTo(-s * .03, s * .46); x.moveTo(-s * .16, -s * .02); x.lineTo(-s * .45, s * .06); x.moveTo(s * .06, s * .14); x.lineTo(s * .45, s * .05); x.stroke(); }
    x.restore(); }

  /* ---------- Designs aus dem Shop ---------- */
  var SKIN = {
    lakritz: function (x, s, c) { var i = s * .04; x.save(); rr(x, i, i, s - 2 * i, s - 2 * i, s * .16); x.fillStyle = "#120d18"; x.fill(); rr(x, s * .08, s * .07, s * .84, s * .84, s * .12); x.clip(); [[0, .21, "#3a3144", "#201a29"], [.21, .43, c[0], c[1]], [.43, .57, "#3a3144", "#1b1522"], [.57, .79, c[1], c[2]], [.79, 1, "#332b3d", "#120d18"]].forEach(function (b) { x.fillStyle = lin(x, b[0] * s, b[1] * s, [b[2], b[3]]); x.fillRect(0, b[0] * s, s, (b[1] - b[0]) * s + 1); }); x.restore(); gloss(x, s, .5); },
    eis: function (x, s, c) { body(x, s, c, { r: .2, g: .9, pat: function (x, s) { x.fillStyle = "rgba(255,255,255,.38)"; x.fillRect(0, 0, s, s); x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = s * .03; x.lineCap = "round"; x.save(); x.translate(s * .5, s * .57); for (var i = 0; i < 6; i++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -s * .27); x.moveTo(0, -s * .17); x.lineTo(s * .075, -s * .24); x.moveTo(0, -s * .17); x.lineTo(-s * .075, -s * .24); x.stroke(); } x.restore(); } }); },
    macaron: function (x, s, c) { x.save(); x.fillStyle = c[3]; rr(x, s * .04, s * .1, s * .92, s * .82, s * .3); x.fill(); x.fillStyle = "#fff6e6"; rr(x, s * .09, s * .43, s * .82, s * .17, s * .05); x.fill(); x.fillStyle = lin(x, s * .55, s * .9, [c[1], c[2]]); rr(x, s * .07, s * .57, s * .86, s * .32, [s * .07, s * .07, s * .26, s * .26]); x.fill(); x.fillStyle = lin(x, s * .1, s * .48, [c[0], c[1]]); rr(x, s * .07, s * .12, s * .86, s * .33, [s * .28, s * .28, s * .07, s * .07]); x.fill();
      for (var i = 0; i < 8; i++) { disc(x, s * (.13 + i * .106), s * .45, s * .042, c[1]); disc(x, s * (.13 + i * .106), s * .585, s * .038, c[2]); } x.restore(); x.save(); x.translate(0, s * .01); gloss(x, s, .75); x.restore(); },
    donut: function (x, s, c) { disc(x, s / 2, s / 2, s * .475, "#8a5320"); disc(x, s / 2, s * .49, s * .44, lin(x, 0, s, ["#ffd99a", "#dd9a45"])); x.save(); x.translate(s / 2, s * .485); x.fillStyle = lin(x, -s * .4, s * .4, [c[0], c[1], c[2]]); x.beginPath(); for (var i = 0; i <= 40; i++) { var a = i / 40 * TAU, r = s * (.385 + .022 * Math.sin(a * 7)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); var q = ["#fff", "#ffe14d", "#ff5f8f", "#58d2ff", "#8be04e"], R = rng(12); for (i = 0; i < 15; i++) { a = i / 15 * TAU + R(); r = s * (.21 + R() * .13); x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.rotate(R() * 3); x.fillStyle = q[i % 5]; rr(x, -s * .035, -s * .013, s * .07, s * .026, s * .013); x.fill(); x.restore(); } x.restore(); disc(x, s / 2, s * .5, s * .135, "#8a5320"); disc(x, s / 2, s * .51, s * .105, "#3a1c3c"); gloss(x, s, .5); },
    gold: function (x, s, c) { var g = ["#fff6c4", "#f5cf58", "#b9801c", "#6f4708"]; body(x, s, g, { r: .2, g: .7, pat: function (x, s) { x.strokeStyle = "rgba(255,250,210,.75)"; x.lineWidth = s * .02; for (var i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * s * .13 - s * .05, 0); x.lineTo(i * s * .13 + (i % 2 ? .07 : -.04) * s, s); x.stroke(); } x.fillStyle = c[3]; x.beginPath(); x.moveTo(s * .5, s * .22); x.lineTo(s * .8, s * .54); x.lineTo(s * .5, s * .86); x.lineTo(s * .2, s * .54); x.fill(); x.fillStyle = lin(x, s * .25, s * .84, [c[0], c[1], c[2]]); x.beginPath(); x.moveTo(s * .5, s * .28); x.lineTo(s * .745, s * .54); x.lineTo(s * .5, s * .80); x.lineTo(s * .255, s * .54); x.fill(); } }); }
  };
  function paint(x, s, kind, skin) { x.save(); if (OWN[kind]) OWN[kind](x, s); else if (SKIN[skin]) SKIN[skin](x, s, C[kind]); else body(x, s, C[kind], { pat: PAT[kind], g: kind === "O" ? .55 : kind === "J" ? .45 : .9 }); x.restore(); }
  /* Vorschau im Shop: ein paar Steine auf Beerenfarbe */
  var SHOW = [["J", 0, 0], ["J", 0, 1], ["J", 1, 1], ["J", 2, 1], ["O", 3, 0], ["O", 4, 0], ["O", 3, 1], ["O", 4, 1], ["I", 0, 2], ["Z", 1, 2], ["Z", 2, 2], ["L", 3, 2], ["S", 4, 2]];
  function piece(skin) { var c = document.createElement("canvas"), n = 64, x; c.width = n * 5 + 40; c.height = n * 3 + 40; x = c.getContext("2d"); rr(x, 0, 0, c.width, c.height, 34); x.fillStyle = lin(x, 0, c.height, ["#6b2f77", "#43194f"]); x.fill(); SHOW.forEach(function (q) { x.save(); x.translate(20 + q[1] * n, 20 + q[2] * n); paint(x, n, q[0], skin); x.restore(); }); return c; }
  return { paint: paint, piece: piece, C: C };
})();
