/* Sternenhagel – Symbole der Kapseln (KAPSEL). Die Form zeigt die Art, das Bild die Wirkung:
   Platte = Waffe (Bild zeigt den Schuss) · runde Glaskugel = Hilfe und Ausbau · Sechseck = Wirkung auf Zeit.
   Gezeichnet wird achtfach vergrößert und dann verkleinert. KAPSEL.bild(k, gold) = 23 Punkte im Spiel, KAPSEL.klein(k) = 15 Punkte für die Anzeige. */
window.KAPSEL = (function () {
  "use strict";
  var Q = 8, A = {}, D = document;
  /* Form, Farben dunkel → hell */
  var K = { V: ["w", "#ff9a1a"], L: ["w", "#38b4ff"], R: ["w", "#ff3a55"], 3: ["w", "#2cf06a"], 4: ["w", "#ffe03a"], 5: ["w", "#ff86b4"],
    P: ["r", "#064a26", "#12a050", "#7dffb0"], D: ["r", "#1c2c58", "#4668b8", "#b4ccff"], S: ["r", "#06404a", "#1496a8", "#90f4ff"], B: ["r", "#2e1260", "#7a3cc8", "#dcb0ff"], H: ["r", "#5a0a30", "#c8286a", "#ffb0cc"], ">": ["r", "#08307a", "#1c78f0", "#a8dcff"],
    T: ["s", "#082a60", "#1a6cc0", "#94d8ff"], E: ["s", "#5a1c06", "#d05a18", "#ffc880"], G: ["s", "#5a0c50", "#c83aa0", "#ffb8f0"], X: ["s", "#4a3400", "#b88a08", "#fff0a0"] };
  function weg(x, p) { x.beginPath(); p.forEach(function (q, i) { x[i ? "lineTo" : "moveTo"](q[0], q[1]); }); x.closePath(); }
  function rund(x, r, e) { x.beginPath(); x.moveTo(-r + e, -r); x.arcTo(r, -r, r, r, e); x.arcTo(r, r, -r, r, e); x.arcTo(-r, r, -r, -r, e); x.arcTo(-r, -r, r, -r, e); x.closePath(); }
  function form(x, f, r) { if (f === "w") rund(x, r * .92, r * .3); else if (f === "r") { x.beginPath(); x.arc(0, 0, r, 0, 7); } else weg(x, [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * 1.0472 - 1.5708; return [Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06]; })); }
  function voll(x, f) { x.fillStyle = f; x.fill(); }
  function linie(x, f, w) { x.strokeStyle = f; x.lineWidth = w; x.lineCap = x.lineJoin = "round"; x.stroke(); }
  function pfeil(x, y, f) { x.beginPath(); x.moveTo(-4.6, y + 3.6); x.lineTo(0, y - 1); x.lineTo(4.6, y + 3.6); linie(x, f, 2.3); }
  /* Bilder: Mitte 0|0, Platz etwa ± 6.5 */
  var Z = {
    V: function (x) { [-.52, 0, .52].forEach(function (a) { x.save(); x.translate(0, 9); x.rotate(a); x.beginPath(); x.moveTo(0, -8.4); x.lineTo(0, -14); linie(x, "#ff8a10", 3.2); x.beginPath(); x.moveTo(0, -11); x.lineTo(0, -14.2); linie(x, "#fff4c0", 1.7); x.beginPath(); x.moveTo(0, -4.2); x.lineTo(0, -5.6); linie(x, "#c85a08", 1.8); x.restore(); }); },
    L: function (x) { [[4.8, "rgba(40,150,255,.45)"], [2.8, "#48c0ff"], [1.3, "#ffffff"]].forEach(function (q) { x.beginPath(); x.moveTo(0, 6); x.lineTo(0, -6); linie(x, q[1], q[0]); }); },
    R: function (x) { x.save(); x.rotate(.6); weg(x, [[-2, 3], [-4.4, 6], [-1.6, 5]]); voll(x, "#ff3a55"); weg(x, [[2, 3], [4.4, 6], [1.6, 5]]); voll(x, "#ff3a55"); x.beginPath(); x.moveTo(0, -7.4); x.quadraticCurveTo(3.4, -3.6, 2.1, 4); x.lineTo(-2.1, 4); x.quadraticCurveTo(-3.4, -3.6, 0, -7.4); voll(x, "#f2f4ff"); x.beginPath(); x.moveTo(0, -7.4); x.quadraticCurveTo(2.3, -5, 2.5, -3); x.lineTo(-2.5, -3); x.quadraticCurveTo(-2.3, -5, 0, -7.4); voll(x, "#ff3a55"); weg(x, [[-1.6, 4.6], [0, 8.6], [1.6, 4.6]]); voll(x, "#ffc83a"); x.restore(); },
    3: function (x) { var g = x.createRadialGradient(-1, -1, .5, 0, 0, 6.4); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#a8ffc4"); g.addColorStop(.7, "#18d858"); g.addColorStop(1, "rgba(0,140,50,0)"); x.beginPath(); x.arc(0, 0, 6.4, 0, 7); voll(x, g); [[-.6, 0], [1.6, 2.1], [3.7, 4.2]].forEach(function (q) { x.beginPath(); x.arc(0, 0, 5.2, q[0], q[0] + 1); linie(x, "#d8ffe4", 1); }); },
    4: function (x) { weg(x, [[2, -7], [-4.4, 1], [-.4, 1], [-2.2, 7], [4.6, -1.8], [.6, -1.8]]); linie(x, "#8a6a00", 1.4); voll(x, "#fff27a"); },
    5: function (x) { [[-3.6, "#ffffff", 1.7], [.2, "#ffb0d0", 1.8], [4, "#ff5a98", 1.8]].forEach(function (q, i) { x.beginPath(); x.arc(0, q[0] + 6, 6.6 - i * .9, -2.5, -.64); linie(x, q[1], q[2]); }); },
    P: function (x) { pfeil(x, -4, "#ffffff"); pfeil(x, .8, "#d0ffe0"); },
    ">": function (x) { pfeil(x, -4, "#ffffff"); pfeil(x, .8, "#c8e8ff"); },
    D: function (x) { weg(x, [[0, -5.6], [2, -1], [6.2, 3], [6.2, 5], [1.6, 3.4], [0, 5], [-1.6, 3.4], [-6.2, 5], [-6.2, 3], [-2, -1]]); voll(x, "#f2f6ff"); x.beginPath(); x.arc(0, -.6, 1.3, 0, 7); voll(x, "#2a7cff"); },
    S: function (x) { x.beginPath(); x.moveTo(0, -6.4); x.quadraticCurveTo(3, -4.4, 5.4, -4.4); x.quadraticCurveTo(5.6, 3, 0, 6.6); x.quadraticCurveTo(-5.6, 3, -5.4, -4.4); x.quadraticCurveTo(-3, -4.4, 0, -6.4); voll(x, "#ffffff"); x.beginPath(); x.moveTo(0, -4.4); x.quadraticCurveTo(2, -3, 3.8, -2.9); x.quadraticCurveTo(3.8, 2.2, 0, 4.6); x.closePath(); voll(x, "#38c4d8"); },
    B: function (x) { x.beginPath(); x.arc(-.8, 1.4, 4.7, 0, 7); voll(x, "#1a0a34"); linie(x, "#f0dcff", 1); x.beginPath(); x.arc(-2.4, -.2, 1.2, 0, 7); voll(x, "#fff"); x.beginPath(); x.moveTo(2.2, -2.4); x.quadraticCurveTo(3.4, -5, 5, -4.8); linie(x, "#f0dcff", 1.3); x.beginPath(); x.arc(5.2, -4.8, 1.7, 0, 7); voll(x, "#ffd23a"); },
    H: function (x) { x.beginPath(); x.moveTo(0, 6); x.bezierCurveTo(-9.4, -.6, -5.6, -7.6, 0, -3); x.bezierCurveTo(5.6, -7.6, 9.4, -.6, 0, 6); voll(x, "#ffffff"); x.beginPath(); x.moveTo(0, 4); x.bezierCurveTo(-6.8, -.6, -4.2, -5.2, 0, -1.2); x.bezierCurveTo(4.2, -5.2, 6.8, -.6, 0, 4); voll(x, "#ff3a62"); },
    T: function (x) { x.beginPath(); x.arc(0, 0, 5.8, 0, 7); voll(x, "#f4faff"); linie(x, "#0a2c60", 1); x.beginPath(); x.moveTo(0, -3.7); x.lineTo(0, 0); x.lineTo(2.9, 1.7); linie(x, "#0a2c60", 1.5); },
    E: function (x) { [-3.6, 0, 3.6].forEach(function (d, i) { var h = i === 1 ? -6.6 : -4; x.beginPath(); x.moveTo(d - 1.3, 5); x.lineTo(d - 1.3, h + 2.4); x.quadraticCurveTo(d, h - 1, d + 1.3, h + 2.4); x.lineTo(d + 1.3, 5); x.closePath(); voll(x, "#ffffff"); x.fillStyle = "#ffb020"; x.fillRect(d - 1.3, 2, 2.6, 3.4); }); },
    G: function (x) { weg(x, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = i * .62832 - 1.5708, r = i % 2 ? 3 : 7; return [Math.cos(a) * r, Math.sin(a) * r + .4]; })); linie(x, "#7a1060", 1); voll(x, "#fff6b0"); },
    X: function (x) { x.font = "900 11px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 2.4; x.lineJoin = "round"; x.strokeStyle = "#4a3400"; x.strokeText("×2", 0, .6); x.fillStyle = "#fff"; x.fillText("×2", 0, .6); } };
  function mal(k, n, gold) { var c = D.createElement("canvas"), x, q = K[k], m, i; if (!q) return null; c.width = c.height = n * Q; x = c.getContext("2d"); x.scale(n * Q / 23, n * Q / 23); x.translate(11.5, 11.5);
    if (q[0] === "w") { form(x, "w", 11.4); voll(x, "#0b0b1e"); form(x, "w", 10.6); m = x.createLinearGradient(-8, -10, 8, 10); if (gold) { m.addColorStop(0, "#fff6c0"); m.addColorStop(.5, "#e0a020"); m.addColorStop(1, "#8a5808"); } else { m.addColorStop(0, "#ffffff"); m.addColorStop(.3, q[1]); m.addColorStop(1, q[1]); } voll(x, m); form(x, "w", 8.9); m = x.createLinearGradient(0, -9, 0, 9); m.addColorStop(0, "#343a66"); m.addColorStop(1, "#10122c"); voll(x, m); }
    else { form(x, q[0], 11.2); voll(x, "#0b0b1e"); form(x, q[0], 10.3); voll(x, q[3]); form(x, q[0], 8.9); m = x.createRadialGradient(-2, -4, 1, 0, 0, 10); m.addColorStop(0, q[2]); m.addColorStop(1, q[1]); voll(x, m); x.save(); form(x, q[0], 8.9); x.clip(); x.beginPath(); x.ellipse(0, -7.6, 8, 4.4, 0, 0, 7); voll(x, "rgba(255,255,255,.26)"); x.restore(); }
    x.save(); x.scale(n < 20 ? 1.12 : 1.04, n < 20 ? 1.12 : 1.04); Z[k](x); x.restore();
    /* Mittelwert je Bildpunkt, damit es in jedem Browser gleich aussieht */
    var o = D.createElement("canvas"), y = o.getContext("2d"), I = x.getImageData(0, 0, n * Q, n * Q).data, E = y.createImageData(n, n), a, b, u, v, s, p; o.width = o.height = n;
    for (b = 0; b < n; b++) for (a = 0; a < n; a++) { s = [0, 0, 0, 0]; for (v = 0; v < Q; v++) for (u = 0; u < Q; u++) { p = ((b * Q + v) * n * Q + a * Q + u) * 4; i = I[p + 3]; s[0] += I[p] * i; s[1] += I[p + 1] * i; s[2] += I[p + 2] * i; s[3] += i; } p = (b * n + a) * 4; if (s[3]) { E.data[p] = s[0] / s[3]; E.data[p + 1] = s[1] / s[3]; E.data[p + 2] = s[2] / s[3]; } E.data[p + 3] = s[3] / Q / Q; }
    y.putImageData(E, 0, 0); return o; }
  return { bild: function (k, gold) { var id = k + (gold ? "g" : ""); return A[id] || (A[id] = mal(k, 23, gold)); }, klein: function (k) { return A["k" + k] || (A["k" + k] = mal(k, 15)); }, licht: function (k) { var q = K[k]; return q[0] === "w" ? q[1] : q[2]; } };
})();
