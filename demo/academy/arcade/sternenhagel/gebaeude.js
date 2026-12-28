/* Sternenhagel – Bauwerke am Boden (GEB): Windräder, Fabriken, Tanklager, Funkstationen, Dachlüfter. Reine Kulisse, nichts davon ist Ziel oder Gefahr.
   Jedes Bauwerk steht fest auf der Landschaft (gleiche Perspektive wie der Untergrund in boden.js) und besteht aus Scheiben, die je Höhe versetzt übereinanderliegen.
   Es bewegen sich nur Flügel, Rauch und Antennen, keines fährt oder fliegt selbst.
   GEB.step(welt, weg, breite, höhe, neu) setzt und entfernt, GEB.draw(c, welt, weg, breite, höhe, zeit, dunkel) malt. */
window.GEB = (function () {
  "use strict";
  var Z = 330, list = [], next = 0, was = -1, last = -1, IM = {}, tmp = PX.mk(200, 200), tx = tmp.getContext("2d"), rnd = PX.rnd;
  /* je Welt: Schatten, Wand, Wand hell, Dach, Dach hell, Fenster, Rauch */
  var PAL = [["#1a1028", "#46345a", "#5c4872", "#8a7698", "#b4a2bc", "#d8a060", "#cabcd6"], ["#0a1c1c", "#32504a", "#44685e", "#7c9a8c", "#aac4b0", "#d8c070", "#cfe0d8"], ["#180c10", "#3e2a2c", "#543a38", "#7c5c52", "#a88474", "#d08040", "#a8948c"],
    ["#14243a", "#34506c", "#46688a", "#7898b2", "#a8c2d4", "#d8b878", "#e4f0f8"], ["#0a0916", "#26243e", "#343052", "#54507a", "#7c76a0", "#a88c60", "#9a94bc"]];
  /* Teile: [x, y, b, t, z0, z1, rund, Fenster], Maße in Spielpixeln ab Mitte */
  var ART = {
    fabrik: { p: [[-25, -17, 50, 34, 0, 2], [-21, -13, 28, 25, 2, 14, 0, 1], [-21, -13, 28, 4, 14, 18], [-21, -4, 28, 4, 14, 18], [-21, 5, 28, 4, 14, 18], [9, -2, 12, 14, 2, 10, 0, 1], [10, -13, 7, 7, 2, 32, 1], [17, -11, 6, 6, 2, 26, 1]], rauch: [[13, -10, 32], [20, -8, 26]] },
    tanks: { p: [[-24, -15, 48, 30, 0, 2], [-21, -12, 15, 15, 2, 13, 1], [-4, -12, 15, 15, 2, 13, 1], [-6, -6, 5, 3, 5, 8], [-20, 5, 24, 7, 2, 9, 0, 1], [11, -5, 3, 12, 4, 7], [13, 4, 7, 7, 2, 25, 1]], rauch: [[16, 7, 25]] },
    funk: { p: [[-19, -14, 38, 28, 0, 2], [-15, -10, 17, 19, 2, 11, 0, 1], [6, -2, 9, 9, 2, 8, 1], [10, -11, 2, 2, 2, 26]], teller: [-7, -1, 14], licht: [11, -10, 27] },
    rad: { p: [[-5, -5, 10, 10, 0, 2, 1], [-2, -2, 4, 4, 2, 14, 1], [-1, -1, 3, 3, 14, 31], [-2, -2, 4, 5, 31, 34]], rotor: [0, 1, 34] },
    luft: { p: [[-13, -13, 26, 26, 0, 6, 0, 1], [-10, -10, 20, 20, 6, 8, 1]], fan: [0, 0, 8] } };
  var WELT = [["funk", "fabrik", "park"], ["park", "fabrik", "park"], ["fabrik", "tanks"], ["funk", "park", "tanks"], ["luft", "luft", "tanks"]];
  function form(x, q, col) { x.fillStyle = col; if (!q[6]) return x.fillRect(q[0] + 32, q[1] + 32, q[2], q[3]); var r = q[2] / 2, i, w; for (i = 0; i < q[3]; i++) { w = Math.round(Math.sqrt(Math.max(0, r * r - Math.pow(i + .5 - r, 2)))); x.fillRect(q[0] + 32 + Math.round(r) - w, q[1] + 32 + i, w * 2, 1); } }
  /* Scheiben und Schlagschatten eines Bauwerks, einmal je Welt gemalt */
  function bild(k, a) { var id = k + a; if (IM[id]) return IM[id]; var C = PAL[k], P = ART[a].p, top = 0, s = [], z, i, c, x; P.forEach(function (q) { top = Math.max(top, q[5]); });
    for (z = 0; z < top; z++) { c = PX.mk(64, 64); x = c.getContext("2d"); P.forEach(function (q) { if (z < q[4] || z >= q[5]) return; var X = q[0] + 32, Y = q[1] + 32;
      if (z < q[5] - 1) { form(x, q, z === q[4] ? C[0] : z % 5 === 4 ? C[2] : C[1]); if (q[7] && z % 5 > 1 && z % 5 < 4 && z > 3) { x.fillStyle = C[5]; for (i = 3; i < q[2] - 3; i += 5) if ((i * 7 + z - z % 5 + q[0] * 3) % 4) x.fillRect(X + i, Y + q[3] - 1, 2, 1); } return; }
      form(x, q, C[0]); x.save(); x.globalCompositeOperation = "source-atop"; form(x, [q[0], q[1], q[2], q[3], 0, 0, q[6]], z < 3 ? C[2] : C[4]); if (q[2] > 3) form(x, [q[0] + 1, q[1] + 1, q[2] - 1, q[3] - 1, 0, 0, q[6]], z < 3 ? C[1] : C[3]); if (q[6] && q[5] > 20 && q[2] > 4) form(x, [q[0] + 2, q[1] + 2, q[2] - 4, q[3] - 4, 0, 0, 1], C[0]); x.restore(); }); s.push(c); }
    var sh = PX.mk(120, 130); x = sh.getContext("2d"); for (z = 0; z < top; z++) x.drawImage(s[z], Math.round(z * .72), Math.round(z * .9)); x.globalCompositeOperation = "source-in"; x.fillStyle = "#05040f"; x.fillRect(0, 0, 120, 130);
    return IM[id] = { s: s, sh: sh }; }
  /* Fester Ort (x, y, z) der Landschaft -> Bildpunkt */
  function px(o, x, z, F) { z += o.z; return (o.x + x - F / 2 * z / Z) / (1 - z / Z); }
  function py(o, y, z, sc, H) { z += o.z; return (o.y + y + sc - H * 1.02 * z / Z) / (1 - z / Z); }
  /* Ebenste Stelle in der Nähe suchen: kein Wasser, keine Lava, keine Steilkante */
  function platz(k, x, y, r) { var lo = 1e9, hi = -1, a, b, h; for (b = -r; b <= r; b += r / 3) for (a = -r; a <= r; a += r / 3) { h = BODEN.hoehe(k, x + a, y + b); if (h < lo) lo = h; if (h > hi) hi = h; } return { lo: lo, hi: hi }; }
  function setz(k, a, F, y, x0, x1) { var r = a === "rad" ? 5 : a === "luft" ? 11 : 20, best = null, bs = 1e9, i, x, yy, q, s; for (i = 0; i < 46; i++) { x = rnd(x0, x1); yy = y - rnd(0, 70); q = platz(k, x, yy, r); s = q.hi - q.lo + (k && q.lo < 4 ? 40 : 0); if (list.some(function (o) { return Math.hypot(o.x - x, o.y - yy) < (a === "rad" && o.a === "rad" ? 30 : 64); })) s += 99; if (s < bs) { bs = s; best = { a: a, x: Math.round(x), y: Math.round(yy), z: q.hi, tief: q.hi - q.lo, t: rnd(0, 9) }; } }
    if (bs < (a === "rad" ? 14 : 20)) { list.push(best); return best; } }
  function neu(k, F, y) { var W = WELT[k], i; do i = Math.floor(Math.random() * W.length); while (W.length > 1 && W[i] === W[last]); last = i; var a = W[i];
    if (a === "park") { var m = rnd(.2, .8) * F; for (i = 0; i < 3; i++) setz(k, "rad", F, y - i * 12, Math.max(16, m - 58), Math.min(F - 16, m + 58)); } else for (i = 0; i < 4; i++) if (setz(k, a, F, y - i * 30, 34, F - 34)) break; }
  function step(k, sc, F, H, ok) { sc = Math.floor(sc); if (k !== was || sc < next - 900) { was = k; list = []; last = -1; next = sc; if (k < 5 && BODEN.hoehe(k, 0, 0) != null) neu(k, F, H * .45 - sc); else if (k < 5) was = -1; next = sc + 60; }
    if (k > 4 || was < 0) return; if (sc >= next) { next = sc + rnd(210, 330); if (ok) neu(k, F, -80 - sc); }
    list = list.filter(function (o) { return py(o, 0, 0, sc, H) < H + 90; }); }
  function linie(c, x, y, a, l, col) { for (var i = 1; i <= l; i++) { c.fillStyle = col; c.fillRect(Math.round(x + Math.cos(a) * i), Math.round(y + Math.sin(a) * i), i < l * .55 ? 2 : 1, i < l * .55 ? 2 : 1); } }
  function draw(c, k, sc, F, H, T, dk) { if (k > 4 || k !== was) return; sc = Math.floor(sc); var C = PAL[k];
    list.forEach(function (o) { var A = ART[o.a], B = bild(k, o.a), bx = Math.round(px(o, 0, 0, F)), by = Math.round(py(o, 0, 0, sc, H)), i, z, t = T + o.t; if (by < -90) return;
      c.globalAlpha = .4; c.drawImage(B.sh, bx - 32, by - 32);
      if (A.rotor) for (i = 0; i < 3; i++) linie(c, bx + 24, by + 30, t * 1.1 + i * 2.094, 13, "#05040f"); c.globalAlpha = 1;
      var X = function (x, z) { return Math.round(px(o, x, z, F)) - bx + 100; }, Y = function (y, z) { return Math.round(py(o, y, z, sc, H)) - by + 130; };
      tx.clearRect(0, 0, 200, 200); /* Sockel gleicht Unebenheiten aus */ for (z = -Math.ceil(o.tief); z < 0; z++) tx.drawImage(B.s[0], X(0, z) - 32, Y(0, z) - 32); B.s.forEach(function (s, z) { tx.drawImage(s, X(0, z) - 32, Y(0, z) - 32); });
      var q = A.rotor; if (q) { var rx = X(q[0], q[2]), ry = Y(q[1], q[2]); for (i = 0; i < 3; i++) { linie(tx, rx, ry + 1, t * 1.1 + i * 2.094, 14, C[0]); linie(tx, rx, ry, t * 1.1 + i * 2.094, 14, C[4]); } tx.fillStyle = C[3]; tx.fillRect(rx - 1, ry - 1, 3, 3); }
      if (q = A.fan) { rx = X(q[0], q[2]); ry = Y(q[1], q[2]); PX.disc(tx, rx, ry, 8, C[0]); for (i = 0; i < 4; i++) linie(tx, rx, ry, t * 1.6 + i * 1.571, 7, C[3]); tx.fillStyle = C[4]; tx.fillRect(rx - 1, ry - 1, 3, 3); }
      if (q = A.teller) { rx = X(q[0], q[2]); ry = Y(q[1], q[2]); var a = t * .35; PX.disc(tx, rx, ry, 7, C[0]); PX.disc(tx, rx, ry, 6, C[4]); PX.disc(tx, rx + Math.round(Math.cos(a) * 1.4), ry + Math.round(Math.sin(a) * 1.4), 4, C[3]); linie(tx, rx, ry, a, 6, C[0]); }
      if ((q = A.licht) && t % 2.4 < .5) { tx.fillStyle = C[5]; tx.fillRect(X(q[0], q[2]), Y(q[1], q[2]), 2, 2); }
      if (dk > .01) { tx.globalCompositeOperation = "source-atop"; tx.fillStyle = "rgba(5,4,15," + Math.min(.8, dk) + ")"; tx.fillRect(0, 0, 200, 200); tx.globalCompositeOperation = "source-over"; }
      c.drawImage(tmp, bx - 100, by - 130);
      (A.rauch || []).forEach(function (r, n) { for (var i = 0; i < 8; i++) { var u = (t * .16 + i / 8 + n * .4) % 1, h = r[2] + u * 16; c.globalAlpha = Math.floor((1 - u) * Math.min(1, u * 8) * 6) / 6 * .62 * (1 - dk); PX.disc(c, Math.round(px(o, r[0] + u * 30 + Math.sin(i * 2.4 + t * .5) * 2 * u, h, F)), Math.round(py(o, r[1] - u * 7, h, sc, H)), 2 + Math.round(u * 5), C[6]); } }); c.globalAlpha = 1; }); }
  /* Für das Schlachtschiff (bonus.js): Bauwerke im Umkreis zerstören, Anzahl zurück; nah = irgendeines im Streifen y0 bis y1 */
  function lage(o, sc, F, H) { sc = Math.floor(sc); return [px(o, 0, 6, F), py(o, 0, 6, sc, H)]; }
  function treffer(x, y, r, sc, F, H) { var n = list.length; list = list.filter(function (o) { var q = lage(o, sc, F, H); return Math.hypot(q[0] - x, q[1] - y) > r; }); return n - list.length; }
  function nah(sc, F, H, y0, y1) { for (var i = 0; i < list.length; i++) { var q = lage(list[i], sc, F, H); if (q[1] > y0 && q[1] < y1) return q; } return null; }
  return { treffer: treffer, nah: nah, step: step, draw: draw, leer: function () { list = []; was = -1; next = 0; }, vor: function (k) { if (k < 5) WELT[k].forEach(function (a) { bild(k, a === "park" ? "rad" : a); }); }, get n() { return list.map(function (o) { return o.a; }).join(); } };
})();
