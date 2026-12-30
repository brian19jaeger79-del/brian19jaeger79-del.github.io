/* Neon Drift – Strecke 6 „Küstenstraße“: Highway, Pastellstadt und Strand im Stil der frühen 90er.
   Eigene Datei, damit die fünf bisherigen Strecken unverändert bleiben. Geladen vor dem Streckenteil in index.html.
   ND_COAST.path(d)      → Verlauf im selben Format wie ND_TRACK.path
   ND_COAST.sky(R, w)    → drei gemalte Himmel (Tag, Dämmerung, Sonnenuntergang) mit weicher Überblendung
   ND_COAST.ground(x)    → Gelände, Küstenlinie, Meer
   ND_COAST.scenery(x)   → Palmen, Stadt, Strand, Highway; liefert die Steuerung für den Lichtwechsel pro Runde */
window.ND_COAST = (function () {
  "use strict";
  var T = window.THREE, GROUND = 3.2 /* Höhe der Stadtebene */, HW = 8.5, WALL = 12.6, STEP = 3;
  function ss(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ================= Verlauf =================
     Eckpunkte [x, z, Kurvenradius]. x nach Osten, z nach Süden (Meer). Gefahren wird rechtsherum.
     Alle übrigen Angaben stehen in Eckpunkt-Nummern: 3.5 liegt auf halbem Weg zwischen Ecke 3 und 4. */
  var CORNERS = [
    [-640, 0, 150],      /* 0  langer Bogen zurück auf den Highway */
    [150, -26, 900],     /* 1  Highway */
    [745, 0, 42],        /* 2  scharfe Rechtskurve */
    [612, 262, 138],     /* 3  langer Linksbogen in die Stadt */
    [905, 352, 35],      /* 4  Stadteinfahrt, rechts */
    [905, 592, 33],      /* 5  hinter der Unterführung, rechts */
    [712, 592, 33],      /* 6  rechts, bergauf */
    [712, 450, 33],      /* 7  rechts auf die Hochstraße */
    [965, 450, 62],      /* 8  Schikane oben */
    [1015, 418, 62],     /* 9 */
    [1112, 418, 37],     /* 10 rechts */
    [1112, 560, 52],     /* 11 Schikane unten */
    [1078, 618, 52],     /* 12 */
    [1078, 768, 42],     /* 13 rechts an den Strand */
    [700, 768, 135],     /* 14 links auf die Brücke */
    [420, 1016, 165],    /* 15 lange Rechts-Driftkurve über dem Wasser */
    [165, 774, 108],     /* 16 links zurück an Land */
    [-130, 936, 150],    /* 17 rechts */
    [-318, 660, 230],    /* 18 */
    [-440, 330, 420]     /* 19 */
  ];
  /* Höhen in Metern über dem Meer */
  var HEIGHTS = [
    [0, 9.5], [.35, 6.2], [.8, 5.2], [1.2, 7.4], [1.6, 5.4], [2, 6], [2.5, 10.5], [3, 9], [3.5, 4.6],
    [4, 3.4], [4.42, -2.6], [4.6, -2.6], [5, 2.8], [5.5, 3.6], [6, 4.4], [6.5, 7.6], [7, 11.2], [7.35, 12.4], [8, 12.4], [9, 12.2],
    [9.5, 10.4], [10, 6.2], [10.5, 3.7], [11, 3.4], [12, 4.6], [12.55, 7.2], [13, 4.2], [13.35, 3.8], [13.7, 4.6],
    [14, 7.5], [14.5, 12.8], [15, 14.6], [15.5, 9.8], [16, 4.8], [16.35, 7.8], [16.7, 11.6], [17, 7.2], [17.4, 5], [17.7, 9.4],
    [18, 11.6], [18.4, 7.4], [18.8, 6.2], [19, 8], [19.5, 12.5]
  ];
  /* Bauart: Hochstraße/Brücke auf Pfeilern, Stadt ohne Böschung */
  var VIADUCT = [[6.72, 10.15], [13.8, 15.86]], CITY = [3.55, 13.55];

  function build(d) {
    var n = CORNERS.length, i, j, raw = [], mark = [];
    /* Ecken ausrunden */
    for (i = 0; i < n; i++) {
      var a = CORNERS[(i + n - 1) % n], b = CORNERS[i], c = CORNERS[(i + 1) % n];
      var ux = b[0] - a[0], uz = b[1] - a[1], ul = Math.hypot(ux, uz), vx = c[0] - b[0], vz = c[1] - b[1], vl = Math.hypot(vx, vz);
      ux /= ul; uz /= ul; vx /= vl; vz /= vl;
      var turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), tan = b[2] * Math.tan(Math.abs(turn) / 2);
      var px = b[0] - ux * tan, pz = b[1] - uz * tan, m = Math.max(2, Math.ceil(b[2] * Math.abs(turn) / 1.2)), h0 = Math.atan2(uz, ux), sg = Math.sign(turn);
      var first = raw.length;
      for (j = 0; j <= m; j++) {
        var h = h0 + turn * j / m;
        raw.push([px + sg * b[2] * (Math.sin(h) - Math.sin(h0)), pz - sg * b[2] * (Math.cos(h) - Math.cos(h0))]);
      }
      mark.push((first + raw.length - 1) / 2);
    }
    /* gleichmäßig in 1-m-Schritten, danach glätten: so entstehen weiche Übergänge in jede Kurve */
    var sum = [0]; for (i = 1; i <= raw.length; i++) { var p = raw[i % raw.length], q = raw[i - 1]; sum.push(sum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var L = sum[raw.length], M = Math.round(L), fine = [];
    function resample(src, len, count) { var out = [], k = 0; for (var i = 0; i < count; i++) { var s = i * len[src.length] / count; while (len[k + 1] < s) k++; var t = (s - len[k]) / Math.max(1e-9, len[k + 1] - len[k]), a = src[k % src.length], b = src[(k + 1) % src.length]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return out; }
    fine = resample(raw, sum, M);
    var keyS = mark.map(function (m) { var f = Math.floor(m); return lerp(sum[f], sum[f + 1], m - f) / L; });
    for (var pass = 0; pass < 3; pass++) fine = fine.map(function (p, i) { var x = 0, z = 0; for (var j = -5; j <= 5; j++) { var o = fine[(i + j + M) % M]; x += o[0]; z += o[1]; } return [x / 11, z / 11]; });
    var sum2 = [0]; for (i = 1; i <= M; i++) { p = fine[i % M]; q = fine[i - 1]; sum2.push(sum2[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var len = sum2[M], N = Math.round(len / STEP);
    /* Startlinie auf dem Highway: Bogenlänge an der x-Position aus der Streckenbeschreibung */
    var s0 = 0, best = 1e9; for (i = 0; i < M; i++) if (Math.abs(fine[i][1]) < 40) { var e = Math.abs(fine[i][0] - d.startX); if (e < best) { best = e; s0 = sum2[i] / len; } }
    function key(v) { var f = Math.floor(v), a = keyS[f % n], b = keyS[(f + 1) % n]; if (b < a) b += 1; return a + (b - a) * (v - f); }          /* Anteil auf der unverschobenen Linie */
    function U(v) { var u = key(v) - s0; return u - Math.floor(u); }                                                                              /* Anteil ab der Startlinie */
    var shifted = [], sum3; { var start = Math.round(s0 * M); for (i = 0; i < M; i++) shifted.push(fine[(i + start) % M]); sum3 = [0]; for (i = 1; i <= M; i++) { p = shifted[i % M]; q = shifted[i - 1]; sum3.push(sum3[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); } }
    var plan = resample(shifted, sum3, N);
    /* Höhen: monotone kubische Interpolation, ohne Überschwinger zwischen den Stützstellen */
    var H = HEIGHTS.map(function (q) { return [U(q[0]), q[1]]; }).sort(function (a, b) { return a[0] - b[0]; }), hn = H.length, D = [], S = [];
    function X(i) { return H[((i % hn) + hn) % hn][0] + Math.floor(i / hn); } function Y(i) { return H[((i % hn) + hn) % hn][1]; }
    for (i = 0; i < hn; i++) D.push((Y(i + 1) - Y(i)) / (X(i + 1) - X(i)));
    for (i = 0; i < hn; i++) { var d0 = D[(i + hn - 1) % hn], d1 = D[i]; S.push(d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1)); }
    var ys = plan.map(function (p, i) { var u = i / N, k = -1; while (X(k + 1) <= u) k++; var w = X(k + 1) - X(k), t = (u - X(k)) / w, a = S[((k % hn) + hn) % hn] * w, b = S[(((k + 1) % hn) + hn) % hn] * w; return Y(k) * (1 + 2 * t) * (1 - t) * (1 - t) + a * t * (1 - t) * (1 - t) + Y(k + 1) * t * t * (3 - 2 * t) + b * t * t * (t - 1); });
    for (pass = 0; pass < 2; pass++) ys = ys.map(function (y, i) { var s = 0; for (var j = -3; j <= 3; j++) s += ys[(i + j + N) % N]; return s / 7; });
    return { plan: plan, ys: ys, N: N, len: len, U: U };
  }

  function path(d) {
    var r = build(d), N = r.N, len = r.len, dl = len / N, U = r.U, P = [], i, j;
    function at(v) { return Math.round(U(v) * N) % N; }
    /* Zonen und Kuppe in Anteile umrechnen, damit der Streckenbauer sie wie gewohnt liest */
    var layout = Object.assign({}, d);
    ["cuts", "splits"].forEach(function (name) { layout[name] = d[name].map(function (z) { return Object.assign({}, z, { u0: U(z.v0), u1: U(z.v1) }); }); });
    layout.crests = d.crests.map(function (c) { return Object.assign({}, c, { u: U(c.v) }); });
    var pts = r.plan.map(function (p, i) { return new T.Vector3(p[0], r.ys[i], p[1]); });
    /* Dünensprung: erst steil, dann weich auslaufend */
    layout.crests.forEach(function (c) { var i0 = Math.round(c.u * N), span = Math.round(124 / dl); for (var i = 0; i <= span; i++) { var t = i / span, s = t < .38 ? t / .38 : (1 - t) / .62; pts[(i0 + i) % N].y += c.h * s * s * (3 - 2 * s); } });
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], t = b.clone().sub(a).normalize(); P.push({ p: pts[i], t: t, r: new T.Vector3(-t.z, 0, t.x).normalize(), h: Math.atan2(t.x, t.z), hw: HW, wall: WALL, isl: 0 }); }
    for (i = 0; i < N; i++) { var dh = P[(i + 1) % N].h - P[(i + N - 1) % N].h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; P[i].k0 = -dh / (2 * dl); }
    for (i = 0; i < N; i++) { var s = 0; for (j = -2; j <= 2; j++) s += P[(i + j + N) % N].k0; P[i].k = s / 5; }
    for (i = 0; i < N; i++) { s = 0; for (j = -12; j <= 12; j++) s += P[(i + j + N) % N].k; P[i].bank = clamp(s / 25 * 26, -1, 1) * d.bank; }
    function ramp(v0, v1, m) { /* 0…1-Fenster zwischen zwei Eckpunkt-Angaben, m Meter weich */
      var s0 = U(v0) * len, w = ((U(v1) - U(v0) + 1) % 1) * len;
      return function (i) { var x = ((i * dl - s0) % len + len) % len; if (x > w + m) x -= len; return ss(-m, m * .2, x) * ss(w + m, w - m * .2, x); };
    }
    /* Breiten: vier Spuren auf dem Highway, enge Gassen, breite Driftkurven */
    var hwy = ramp(19.75, 1.86, 70), city = ramp(3.7, 13.4, 60), bay = ramp(14.0, 16.2, 60), curveWide = [];
    for (i = 0; i < N; i++) { var kk = Math.abs(P[i].k); curveWide.push(ss(.0055, .021, kk)); }
    for (i = 0; i < N; i++) {
      s = 0; for (j = -9; j <= 9; j++) s += curveWide[(i + j + N) % N]; s /= 19;
      var h = hwy(i), c = city(i), q = P[i];
      q.hw = HW + 4.3 * h - .9 * c * (1 - s) + 3.1 * s * (1 - h) + 1.0 * bay(i);
      q.wall = q.hw + 4.1 - .7 * h - 1.35 * c;
      q.hwy = h; q.city = c;
    }
    (layout.splits || []).forEach(function (sp) {
      var i0 = Math.round(sp.u0 * N), i1 = Math.round(sp.u1 * N), span = i1 - i0;
      for (i = i0; i <= i1; i++) { var q = P[i % N], u = (i - i0) / span, wOut = ss(0, .2, u) * ss(1, .8, u), wIn = ss(.18, .3, u) * ss(.82, .7, u); q.hw = Math.max(q.hw, HW + sp.extra * wOut); q.wall = Math.max(q.wall, q.hw + 3.4); q.isl = Math.max(q.isl, sp.isl * wIn); q.bank *= 1 - wOut * .75; }
    });
    /* Auslauf an den Ausfahrten der Abkürzungen */
    layout.cuts.forEach(function (c) { var idx = Math.round(c.u1 * N) + 12; for (var j = -28; j <= 44; j++) { var q = P[(idx + j) % N], e = 4.4 * ss(-28, -7, j) * ss(44, 20, j); q.hw += e; q.wall += e; } });
    function zone(v0, v1) { var a = at(v0), b = at(v1); return function (i) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }; }
    var via = VIADUCT.map(function (z) { return zone(z[0], z[1]); }), town = zone(CITY[0], CITY[1]);
    for (i = 0; i < N; i++) { P[i].via = via[0](i) ? 1 : via[1](i) ? 2 : 0; P[i].town = town(i); P[i].skirt = P[i].town ? Math.min(-.5, GROUND - .4 - P[i].p.y) : -2.6; }
    var V = P.map(function (q) { return Math.min(64, Math.sqrt(30 / Math.max(.0001, Math.abs(q.k)))); });
    for (j = 0; j < 2; j++) for (i = N * 2 - 1; i >= 0; i--) { var u = i % N, v = (i + 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 19 * dl)); }
    for (i = 0; i < N * 2; i++) { u = i % N; v = (i + N - 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 11 * dl)); }
    P.forEach(function (q, i) { q.v = V[i]; q.n = new T.Vector3(); q.b = q.r.clone(); q.b.y = -Math.tan(q.bank); q.b.normalize(); q.n.crossVectors(q.b, q.t).normalize(); if (q.n.y < 0) q.n.negate(); });
    return { junction: null, village: null, layout: layout, basis: N, spiral: null, P: P, N: N, len: len, dl: dl, U: U, at: at };
  }

  var TRACK = { n: "Küstenstraße", info: "Highway, Pastellstadt & Palmenstrand", laps: 3, bank: .065, weather: "none", coast: true, mid: [290, 470], zoom: .092, startX: -190,
    cuts: [{ v0: 7.95, v1: 10.86, side: 1, lift: 0, name: "POOL-PASSAGE", via: [[1010, 466, 10.6], [1062, 506, 7.2]], out: [[40, 13.5], [20, 6.6]] }, { v0: 13.62, v1: 16.55, side: 1, lift: 0, name: "HOLZSTEG", via: [[770, 742, 4.9], [650, 733, 3.9], [500, 729, 3.6], [360, 731, 3.7], [240, 733, 4.2], [165, 741, 4.9], [105, 764, 5.4]], out: [[78, 21], [50, 12.6], [25, 6.4]] }],
    splits: [{ v0: 1.06, v1: 1.5, extra: 9.2, isl: 3.2, kind: "palms", name: "PALMENALLEE" }],
    crests: [{ v: 18.2, span: .049, h: 4.25, name: "DÜNENSPRUNG" }, { v: .635, span: .049, h: 4.1, name: "HIGHWAY-WELLE" }], catchers: [], narrows: [] };

  /* ---------- Anschluss der Abkürzungen ----------
     Alles wird an der wirklichen Kante der Hauptstraße ausgerichtet: Belag ab Fahrbahnrand, Wände ab Leitplanke. */
  function onMain(k, x, z, lo, hi) { /* nächster Punkt der Hauptstraße: Nummer, seitlicher Abstand, Höhe der Fahrbahnebene */
    var N = k.N, best = 1e9, bi = 0, i; for (i = lo; i <= hi; i++) { var p = k.P[((i % N) + N) % N].p, d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < best) { best = d; bi = i; } }
    var q = k.P[((bi % N) + N) % N], dx = x - q.p.x, dz = z - q.p.z, al = dx * q.t.x + dz * q.t.z, o = k.P[(((bi + (al > 0 ? 1 : -1)) % N) + N) % N], f = clamp(Math.abs(al) / k.dl, 0, 1);
    var rx = lerp(q.r.x, o.r.x, f), rz = lerp(q.r.z, o.r.z, f), rl = Math.hypot(rx, rz), px = lerp(q.p.x, o.p.x, f), py = lerp(q.p.y, o.p.y, f), pz = lerp(q.p.z, o.p.z, f), dd = ((x - px) * rx + (z - pz) * rz) / rl;
    return { i: bi, d: dd, far: Math.sqrt(best), y: py - Math.tan(lerp(q.bank, o.bank, f)) * dd, hw: lerp(q.hw, o.hw, f), wall: lerp(q.wall, o.wall, f) };
  }
  function settle(k, pts, n) { /* Höhe im Bereich der Hauptstraße übernehmen */
    var lo0 = onMain(k, pts[0].x, pts[0].z, 0, k.N - 1).i, hi0 = onMain(k, pts[n].x, pts[n].z, 0, k.N - 1).i;
    for (var i = 0; i <= n; i++) { var a = i < n / 2, m = onMain(k, pts[i].x, pts[i].z, a ? lo0 - 6 : hi0 - 90, a ? lo0 + 60 : hi0 + 6); if (a ? i > 45 : i < n - 70) continue; pts[i].y = lerp(pts[i].y, m.y + .03, ss(m.hw + 15, m.hw + 1, m.d)); }
  }
  function seams(k, sc) {
    function hit(end, sd) { /* erster Querschnitt, an dem die Wand der Abkürzung außerhalb der Leitplanke steht */
      for (var j = 0; j <= Math.min(sc.N - 4, 110); j++) { var n = end ? sc.N - j : j, q = sc.P[n], w = sd * (sc.WALL + sc.mouth(n * sc.dl, sd)), m = onMain(k, q.p.x + q.r.x * w, q.p.z + q.r.z * w, end ? sc.i1 - 130 : sc.i0 - 4, end ? sc.i1 + 6 : sc.i0 + 70); if (m.d >= m.wall + .2) return { main: m.i, cut: n }; }
      return null;
    }
    ["inOuter", "inInner", "outOuter", "outInner"].forEach(function (e) { var h = hit(e.indexOf("out") === 0, e.indexOf("Outer") > 0 ? 1 : -1); if (h) sc[e] = h; });
  }
  function aprons(k, cuts, taper) { /* Randstreifen nur in der Öffnung zurücknehmen und neben der Gasse nie breiter als der freie Platz */
    var N = k.N, i; for (i = 0; i < N; i++) { taper[i] = 0; k.P[i].room = 99; }
    cuts.forEach(function (sc) {
      [[sc.inOuter.main, sc.inInner.main], [sc.outInner.main, sc.outOuter.main]].forEach(function (z) { for (var i = z[0] + 1; i < z[1]; i++) taper[i % N] = 1; });
      for (var n = 0; n <= sc.N; n++) { var q = sc.P[n], w = -(sc.WALL + sc.mouth(n * sc.dl, -1) + .45), m = onMain(k, q.p.x + q.r.x * w, q.p.z + q.r.z * w, n < sc.N / 2 ? sc.i0 - 6 : sc.i1 - 140, n < sc.N / 2 ? sc.i0 + 80 : sc.i1 + 8); if (m.d < 0 || m.far > 40) continue; for (var j = -1; j <= 1; j++) { var p = k.P[(((m.i + j) % N) + N) % N]; p.room = Math.min(p.room, Math.max(p.wall + .4, m.d)); } }
    });
  }
  function edges(k, sc) { /* linker und rechter Rand des Belags je Querschnitt */
    if (sc.edges) return sc.edges; var E = sc.edges = [];
    for (var n = 0; n <= sc.N; n++) (function (n) {
      var q = sc.P[n], s = n * sc.dl, L = -(sc.WALL + sc.mouth(s, -1)), Rr = sc.WALL + sc.mouth(s, 1), head = n < sc.N / 2, lo = head ? sc.i0 - 6 : sc.i1 - 130, hi = head ? sc.i0 + 70 : sc.i1 + 6;
      function side(t) { return onMain(k, q.p.x + q.r.x * t, q.p.z + q.r.z * t, lo, hi); }
      function solve(f) { var a = -22, b = 16; for (var e = 0; e < 22; e++) { var c = (a + b) / 2; if (f(side(c)) > 0) b = c; else a = c; } return (a + b) / 2; }
      if (n < sc.inInner.cut || n > sc.outInner.cut) L = solve(function (m) { return m.d - m.hw + .3; });
      if (n < sc.inOuter.cut || n > sc.outOuter.cut) Rr = Math.max(L, Math.min(Rr, solve(function (m) { return m.d - m.wall + .02; })));
      E.push([L, Rr]);
    })(n);
    return E;
  }
  function lane(k, sc, x) {
    var N = sc.N, cols = 7, pos = [], uv = [], idx = [], n, j, ED = edges(k, sc);
    for (n = 0; n <= N; n++) {
      var q = sc.P[n], L = ED[n][0], Rr = ED[n][1], head = n < sc.inInner.cut + 6, tail = n > sc.outInner.cut - 6, lo = head ? sc.i0 - 6 : sc.i1 - 130, hi = head ? sc.i0 + 70 : sc.i1 + 6;
      for (j = 0; j < cols; j++) {
        var t = lerp(L, Rr, j / (cols - 1)), y = q.p.y + .05 - .03 * Math.min(1, Math.abs(t) / sc.HW);
        if (head || tail) { var m = onMain(k, q.p.x + q.r.x * t, q.p.z + q.r.z * t, lo, hi); y = lerp(m.y + .02, y, ss(m.hw - .2, m.hw + 7, m.d)); }
        pos.push(q.p.x + q.r.x * t, y, q.p.z + q.r.z * t); uv.push(.5 + t / (2 * sc.HW), n * sc.dl / (sc.surf === "cobble" ? 6 : 12.3));
      }
    }
    for (n = 0; n < N; n++) for (j = 0; j < cols - 1; j++) { var o = n * cols + j; idx.push(o, o + 1, o + cols, o + 1, o + cols + 1, o + cols); }
    var top = x.add(x.geo(pos, uv, idx), x.top); top.name = "Abkürzung"; x.bake(top, sc, 0, cols);
    /* Unterbau nur zwischen den Anschlüssen */
    pos = []; uv = []; idx = []; var a0 = sc.inInner.cut, a1 = sc.outInner.cut; for (n = a0; n <= a1; n++) { q = sc.P[n]; var wl = sc.WALL + sc.mouth(n * sc.dl, -1) + .3, wr = sc.WALL + sc.mouth(n * sc.dl, 1) + .3; [[wr, -.1], [wr, -1.5], [-wl, -1.5], [-wl, -.1]].forEach(function (e, m) { pos.push(q.p.x + q.r.x * e[0], q.p.y + e[1], q.p.z + q.r.z * e[0]); uv.push(m / 3, n / 3); }); }
    for (n = 0; n < a1 - a0; n++) for (j = 0; j < 3; j++) { o = n * 4 + j; idx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); } x.add(x.geo(pos, uv, idx), x.under);
    /* Brüstungen im selben Profil wie an der Hauptstraße. Beide Enden sitzen genau auf der Leitplanke */
    [1, -1].forEach(function (sd) {
      var s0 = sd > 0 ? sc.inOuter : sc.inInner, s1 = sd > 0 ? sc.outOuter : sc.outInner, rows = [], prof = [[-.12, -.3, 0], [-.06, .22, .22], [0, .61, .72], [.08, .67, .82], [.24, .67, .9], [.32, .59, .94], [.34, -1.4, 1]];
      function main(i) { var q = k.P[((i % k.N) + k.N) % k.N]; return [q.p.x + q.r.x * q.wall, q.p.y - Math.tan(q.bank) * q.wall, q.p.z + q.r.z * q.wall, q.r.x, q.r.z]; }
      function own(n) { var q = sc.P[n], w = sd * (sc.WALL + sc.mouth(n * sc.dl, sd)); return [q.p.x + q.r.x * w, q.p.y, q.p.z + q.r.z * w, q.r.x * sd, q.r.z * sd]; }
      if (sd > 0) rows.push(main(s0.main)); for (var n = s0.cut + (sd > 0 ? 1 : 0); n <= s1.cut; n++) rows.push(own(n)); if (sd > 0) rows.push(main(s1.main));
      var pos = [], uv = [], idx = [], len = 0; rows.forEach(function (e, m) { if (m) len += Math.hypot(e[0] - rows[m - 1][0], e[2] - rows[m - 1][2]); prof.forEach(function (f) { pos.push(e[0] + e[3] * f[0], e[1] + f[1], e[2] + e[4] * f[0]); uv.push(f[2], len / 8); }); });
      for (var m = 0; m < rows.length - 1; m++) for (var j = 0; j < 6; j++) { var o = m * 7 + j; if (sd > 0) idx.push(o, o + 1, o + 7, o + 1, o + 8, o + 7); else idx.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); }
      var w = x.add(x.geo(pos, uv, idx), x.wall); w.name = "Brüstung Abkürzung";
    });
  }

  /* Leitpunkte der Abkürzungen: eigener Verlauf quer durch den Block bzw. über den Strand */
  function guide(cd, k, q0, p1, merge, q4) {
    return [q0, p1].concat(cd.via.map(function (v) { return new T.Vector3(v[0], v[2], v[1]); }), cd.out.map(function (m) { return merge(m[0], m[1]); }), [q4]);
  }

  /* ================= Licht: drei Stimmungen, eine pro Runde =================
     Die Himmelsrichtung der Sonne bleibt gleich (Südwest, über dem Meer), nur ihre Höhe ändert sich. */
  var AZX = -.8, AZZ = .6;
  function sunAt(deg) { var a = deg * Math.PI / 180, c = Math.cos(a); return [AZX * c, Math.sin(a), AZZ * c]; }
  var LIGHT = [
    { name: "Mittag", sun: sunAt(47), sunC: 0xffedc8, sunI: 3.0, hemi: [0xc6dafa, 0xccb6b4, 1.24], fog: 0x8ccaf0, near: 260, far: 1900, cloud: .5, bounce: 1, neon: 2.1, bloom: .09, shaft: .8, amb: 0xc6cfdc,
      dusk: 0, mist: .15, deep: 0x7fc0ea, high: 0xffffff, shadow: [.93, .985, 1.10], glow: .9, win: .0, dry: 0, shade: [.62, 0],
      sea: [0x0a49a8, 0x23b8d4, 0x7fc4ee, 0xffffff, .55] },
    { name: "Dämmerung", sun: sunAt(13), sunC: 0xffa6bf, sunI: 2.7, hemi: [0xcfa0ff, 0xa0788c, 1.55], fog: 0xf0a4d2, near: 210, far: 1700, cloud: .3, bounce: .7, neon: 2.8, bloom: .15, shaft: .72, amb: 0xd2c2f4,
      dusk: .56, mist: .24, deep: 0xc870c0, high: 0xffe9fa, shadow: [1.02, .9, 1.18], glow: 2.7, win: 1.7, dry: .34, shade: [0, .42],
      sea: [0x5a3aa8, 0xa86ad0, 0xf2a0cc, 0xffd6ee, .9] },
    { name: "Sonnenuntergang", sun: sunAt(8.5), sunC: 0xff7a3c, sunI: 3.3, hemi: [0xb070c8, 0x8a4a4c, 1.35], fog: 0xe05a62, near: 190, far: 1650, cloud: .2, bounce: .6, neon: 3.5, bloom: .21, shaft: 1.35, amb: 0xd4b4ea,
      dusk: 1, mist: .30, deep: 0xa83a62, high: 0xffe2cc, shadow: [1.0, .88, 1.16], glow: 3.4, win: 2.5, dry: .62, shade: [0, .5],
      sea: [0x3a2a86, 0xa03c8c, 0xf0584a, 0xffb060, 1.5] }
  ];
  var WORLD = { coast: true, night: false, snow: false, sun: LIGHT[0].sun.slice(), sunC: LIGHT[0].sunC, sunI: LIGHT[0].sunI, hemi: LIGHT[0].hemi.slice(), fog: [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far],
    road: ["#4a6480", "#ffffff", "#ffd23c"], curb: ["#ff86b6", "#fff6f2"], rail: "coast", lamp: [16, 0xffe2b0, 0xffc890], sky: [[0, "#1668d8"], [1, "#bfe6ff"]] };

  /* ---------- Himmel ---------- */
  function canvas(w, h, f) { var c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
  function paintSky(mode) {
    return canvas(2048, 1024, function (x, W, H) {
      var rnd = rng(77 + mode * 13), mid = 512, i, j, g = x.createLinearGradient(0, 0, 0, mid);
      [
        [[0, "#02125e"], [.36, "#04279a"], [.66, "#0b4cc6"], [.86, "#2b84dc"], [.96, "#7cc0ec"], [1, "#b4def4"]],
        [[0, "#5a86dc"], [.34, "#9d93ea"], [.6, "#e58be0"], [.82, "#ff9fd2"], [.95, "#ffc0cf"], [1, "#ffd0c6"]],
        [[0, "#1e1a6c"], [.36, "#54299a"], [.6, "#a02a90"], [.8, "#dc2f68"], [.93, "#f24a56"], [1, "#ff6a4e"]]
      ][mode].forEach(function (s) { g.addColorStop(s[0], s[1]); });
      x.fillStyle = g; x.fillRect(0, 0, W, mid + 1);
      var low = ["#8cc8ee", "#c07fb4", "#a83a5e"][mode], floor = x.createLinearGradient(0, mid, 0, H); floor.addColorStop(0, ["#b4def4", "#ffd0c6", "#ff6a4e"][mode]); floor.addColorStop(.06, low); floor.addColorStop(1, ["#b9a98c", "#6a4a74", "#3c2350"][mode]);
      x.fillStyle = floor; x.fillRect(0, mid, W, H - mid);
      var sx = Math.atan2(AZZ, -AZX) / 6.2831853 * W; if (sx < 0) sx += W;
      function disc(cx, cy, r, fill) { [-W, 0, W].forEach(function (o) { x.fillStyle = fill; x.beginPath(); x.arc(cx + o, cy, r, 0, 7); x.fill(); }); }
      function halo(cx, cy, r, stops) { [-W, 0, W].forEach(function (o) { var q = x.createRadialGradient(cx + o, cy, 0, cx + o, cy, r); stops.forEach(function (s) { q.addColorStop(s[0], s[1]); }); x.fillStyle = q; x.fillRect(cx + o - r, cy - r, r * 2, Math.min(r * 2, mid - cy + r)); }); }
      var sy = mid - LIGHT[mode].sun[1] / 1 * 0 - Math.asin(LIGHT[mode].sun[1]) / Math.PI * H;
      if (mode === 0) { halo(sx, sy, 210, [[0, "#ffffffcc"], [.08, "#fffbe8cc"], [.22, "#dff2ff66"], [1, "#ffffff00"]]); disc(sx, sy, 13, "#fffef2"); }
      if (mode === 1) { halo(sx, sy + 20, 420, [[0, "#ffe2b8e6"], [.2, "#ffc6b488"], [1, "#ffb0d000"]]); disc(sx, sy, 21, "#fff0cf"); }
      if (mode === 2) {
        halo(sx, sy, 430, [[0, "#ff9a40b0"], [.2, "#ff6a3c70"], [.5, "#ff4a5a30"], [1, "#ff4a5a00"]]);
      }
      function bigSun() { /* große, flächige Sonne wie auf den Vorlagen, vor den Wolken */
        var g = x.createLinearGradient(0, sy - 60, 0, sy + 60); g.addColorStop(0, "#ffa03a"); g.addColorStop(.5, "#ff7a2c"); g.addColorStop(1, "#ff4a34"); disc(sx, sy, 60, g);
      }
      /* Wolken: aus vielen kleinen Scheiben getupft, mit heller Kante zur Sonne */
      function puff(cx, cy, w, h, body, rim, alpha) {
        var n = Math.round(26 + w * .34);
        for (var pass = 0; pass < 2; pass++) for (var i = 0; i < n; i++) {
          var u = i / n * 2 - 1, env = Math.sqrt(1 - u * u), r = h * (.16 + .3 * rnd()) * (.45 + env * .7), px = cx + u * w + (rnd() - .5) * 9, py = cy - rnd() * h * env * (.35 + .65 * Math.pow(rnd(), .7));
          x.globalAlpha = alpha * (pass ? .92 : .8); x.fillStyle = pass ? body : rim;
          [-W, 0, W].forEach(function (o) { if (px + o < -90 || px + o > W + 90) return; x.beginPath(); x.ellipse(px + o + (pass ? 0 : (px < sx ? 3 : -3)), py + (pass ? 2.5 : -1), r * 1.35, r, 0, 0, 7); x.fill(); });
        }
        x.globalAlpha = 1;
      }
      function streak(cx, cy, w, h, c, alpha) { x.globalAlpha = alpha; x.fillStyle = c; for (var i = 0; i < 16; i++) { var px = cx + (rnd() - .5) * w, py = cy + (rnd() - .5) * h, l = w * (.12 + .3 * rnd()); [-W, 0, W].forEach(function (o) { x.beginPath(); x.ellipse(px + o, py, l, 1 + rnd() * h * .12, 0, 0, 7); x.fill(); }); } x.globalAlpha = 1; }
      if (mode === 0) { for (i = 0; i < 26; i++) puff(rnd() * W, mid - 16 - rnd() * 34, 30 + rnd() * 90, 11 + rnd() * 26, "#e3f3ff", "#ffffff", .8); for (i = 0; i < 5; i++) streak(rnd() * W, 250 + rnd() * 120, 300, 20, "#ffffff", .10); }
      if (mode === 1) { for (i = 0; i < 17; i++) puff(rnd() * W, mid - 24 - rnd() * 140, 40 + rnd() * 120, 18 + rnd() * 46, "#b06ad0", "#ff9ed6", .78); for (i = 0; i < 12; i++) streak(rnd() * W, mid - 30 - rnd() * 170, 420, 24, i % 2 ? "#ffd6ea" : "#c884dc", .3); }
      if (mode === 2) { for (i = 0; i < 15; i++) puff(rnd() * W, mid - 30 - rnd() * 170, 50 + rnd() * 130, 14 + rnd() * 34, "#8a2f86", "#ff6a62", .72); for (i = 0; i < 16; i++) streak(rnd() * W, mid - 18 - rnd() * 190, 460, 20, i % 2 ? "#ff7a5a" : "#7a2c8c", .34); bigSun(); for (i = 0; i < 5; i++) streak(sx + (rnd() - .5) * 90, sy + 8 + i * 10, 200, 4, i % 2 ? "#c8306a" : "#e8404e", .6); }
      /* ferne Bergkette mit Ortslichtern im Norden und Osten, das Meer im Südwesten bleibt frei */
      var hill = ["#2f5a94", "#8a5aa8", "#4a2468"], back = ["#5f97c8", "#b87cc4", "#7a3478"];
      for (var layer = 0; layer < 2; layer++) {
        x.fillStyle = (layer ? hill : back)[mode]; x.beginPath(); x.moveTo(0, mid + 2);
        for (i = 0; i <= W; i += 2) { var a = i / W * 6.2831853, d = Math.abs(((i - sx) / W + 1.5) % 1 - .5) * 2, open = ss(.36, .62, d);
          var y = (Math.sin(a * 3 + layer * 2) * .3 + Math.sin(a * 7 + 1 + layer) * .25 + Math.sin(a * 17 + layer * 3) * .1 + Math.sin(a * 41) * .035 + .62) * (layer ? 26 : 40) * open; x.lineTo(i, mid + 1 - y); }
        x.lineTo(W, mid + 2); x.fill();
      }
      x.fillStyle = ["#f2f6ff", "#ffe6b8", "#ffd27a"][mode];
      for (i = 0; i < 420; i++) { var px = rnd() * W, dd = Math.abs(((px - sx) / W + 1.5) % 1 - .5) * 2; if (dd < .56) continue; x.globalAlpha = .4 + rnd() * .6; x.fillRect(px, mid - 1 - rnd() * rnd() * 7, 1 + rnd() * 3, 1); } x.globalAlpha = 1;
      /* feines Farbkorn wie bei Siebdrucken jener Zeit */
      for (i = 0; i < 26000; i++) { x.fillStyle = i % 2 ? "#ffffff0c" : "#0000200c"; x.fillRect(rnd() * W, rnd() * mid, 1.4, 1.4); }
    });
  }
  function sky(R) {
    WORLD.sun = LIGHT[0].sun.slice(); WORLD.fog = [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far];
    var maps = [0, 1, 2].map(function (m) { var t = new T.CanvasTexture(paintSky(m)); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; });
    var junk = [], U = { a: { value: maps[0] }, b: { value: maps[1] }, m: { value: 0 } };
    var mat = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D a,b;uniform float m;varying vec2 v;void main(){gl_FragColor=vec4(mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m),1.);}" });
    mat.map = maps[0]; /* der Wagenlack liest den Himmel über material.map */
    var geo = new T.SphereGeometry(1500, 72, 36), mesh = new T.Mesh(geo, mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
    /* Umgebungslicht je Stimmung aus verkleinerten Himmeln, einmal beim Laden */
    var pm = new T.PMREMGenerator(R), targets = maps.map(function (t) {
      var small = new T.CanvasTexture(canvas(128, 64, function (x, W, H) { x.drawImage(t.image, 0, 0, W, H); })); small.colorSpace = T.SRGBColorSpace; small.wrapS = T.RepeatWrapping;
      var s = new T.Scene(), e = new T.Mesh(geo, new T.MeshBasicMaterial({ map: small, side: T.BackSide, fog: false, depthWrite: false })); e.scale.setScalar(.02); s.add(e);
      var out = pm.fromScene(s, 0, .1, 100); small.dispose(); e.material.dispose(); return out; }); pm.dispose();
    return { mesh: mesh, env: targets[0].texture, junk: junk, target: { dispose: function () { junk.forEach(function (t) { t.dispose(); }); targets.forEach(function (t) { t.dispose(); }); maps.forEach(function (t) { t.dispose(); }); } }, stop: function () {}, maps: maps, envs: targets.map(function (t) { return t.texture; }), U: U };
  }

  /* ---------- Oberflächen ---------- */
  function rail(x, W, H) { /* weiße Betonbrüstung mit rosa und türkisem Streifen */
    x.fillStyle = "#f4ede8"; x.fillRect(0, 0, W, H); var r = rng(5); for (var i = 0; i < 700; i++) { x.fillStyle = r() < .5 ? "#00000010" : "#ffffff40"; x.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 3); }
    x.fillStyle = "#b9aaa8"; x.fillRect(0, 0, 40, H); x.fillStyle = "#ff8fbc"; x.fillRect(110, 0, 30, H); x.fillStyle = "#39c3cc"; x.fillRect(152, 0, 16, H); x.fillStyle = "#cbbdb8"; x.fillRect(0, 0, W, 2); x.fillRect(0, 64, W, 2);
  }
  function walk(x, W, H) { /* Gehwegplatten in Rosa und Creme */
    x.fillStyle = "#f3a9c4"; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#f6b6cd" : "#ee9dbb"; x.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    var r = rng(9); for (i = 0; i < 1500; i++) { x.fillStyle = r() < .5 ? "#7a305018" : "#ffffff30"; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2); }
  }
  function surfaces(S, tex, cv, mk) {
    /* Poolterrasse: helles Schachbrett · Holzsteg: quer liegende Bohlen */
    var tiles = cv(256, 256, function (x) { for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#dfe9ea" : "#79c9cd"; x.fillRect(i * 32, j * 32, 32, 32); } x.strokeStyle = "#ffffff66"; for (i = 0; i <= 8; i++) { x.strokeRect(i * 32, -2, 0, 260); x.strokeRect(-2, i * 32, 260, 0); } var r = rng(3); for (i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? "#00203018" : "#ffffff30"; x.fillRect(r() * 256, r() * 256, 2, 2); } });
    var planks = cv(256, 512, function (x) { var r = rng(8); for (var j = 0; j < 32; j++) { var v = r(); x.fillStyle = "rgb(" + Math.round(176 + v * 34) + "," + Math.round(134 + v * 30) + "," + Math.round(96 + v * 26) + ")"; x.fillRect(0, j * 16, 256, 16); x.fillStyle = "#4a2c1cb0"; x.fillRect(0, j * 16, 256, 1.8); x.fillStyle = "#ffffff2a"; x.fillRect(0, j * 16 + 2, 256, 1.2); for (var i = 0; i < 9; i++) { x.fillStyle = "#5a341c26"; x.fillRect(r() * 256, j * 16 + 3 + r() * 11, 20 + r() * 70, .9); } x.fillStyle = "#4a3428"; [22, 128, 234].forEach(function (p) { x.fillRect(p, j * 16 + 7, 2.4, 2.4); }); } });
    S.concrete = pbr(mk(tex(tiles, 1, 1), .8, 0, .02), "tiles", cv, tex); S.concrete.color.setHex(0xe6ecec); S.cobble = pbr(mk(tex(planks, 1, 1), .85, 0, .02), "planks", cv, tex); S.cobble.color.setHex(0xd9b593);
  }
  /* Randstreifen: Gehweg neben der Brüstung, danach Kante bis zum Gelände */
  function verge(q, s) {
    var h = q.hw, w = q.wall, wide = q.via ? .55 : q.town ? 5.6 : 2.2;
    if (s > 0 && q.room < w + wide + .2) wide = Math.max(.35, q.room - w - .15);
    return [[s * (h - .05), -.015, 0], [s * w, -.03, 1], [s * (w + wide), -.03, 1 + wide * .32], [s * (w + wide + .1), q.via ? -1.5 : q.skirt || -2.6, 2 + wide * .32]];
  }

  /* ================= Gelände, Küstenlinie, Meer ================= */
  function toHalf(v) { if (v === 0) return 0; var s = v < 0 ? 0x8000 : 0; v = Math.abs(v); var e = Math.floor(Math.log2(v)); if (e < -14) return s; return s | (e + 15) << 10 | Math.min(1023, Math.round((v / Math.pow(2, e) - 1) * 1024)); }
  // Die gleichen Gitterpunkte werden für viele benachbarte Pixel abgefragt.
  // Fester Platzbedarf (256 KiB), volle Genauigkeit, kein periodisches Kacheln.
  var gridX = new Int32Array(16384), gridY = new Int32Array(16384), gridV = new Float64Array(16384);
  function lattice(a, b) {
    var i = (a & 127) | ((b & 127) << 7);
    if (gridX[i] === a && gridY[i] === b) return gridV[i]; // (0,0) ergibt auch anfangs 0
    var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    gridX[i] = a; gridY[i] = b;
    return gridV[i] = n - Math.floor(n);
  }
  function noise2(x, y) {
    var a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b;
    f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    return (lattice(a, b) * (1 - f) + lattice(a + 1, b) * f) * (1 - g) +
      (lattice(a, b + 1) * (1 - f) + lattice(a + 1, b + 1) * f) * g;
  }
  function fbm(x, y) { return noise2(x, y) * .55 + noise2(x * 2.1 + 9, y * 2.1) * .28 + noise2(x * 4.3, y * 4.3 + 5) * .17; }
  var BOX = [-1050, 1620, -520, 1260];

  function ground(c) {
    var k = c.k, N = k.N, i, j, coast = [];
    /* Küste: im Osten vor der Uferpromenade, unter dem Holzsteg eine kleine Bucht, im Westen entlang der Straße */
    [[1700, 852], [1300, 846], [1120, 838], [980, 834], [880, 826], [800, 806], [740, 782], [660, 772], [575, 768], [520, 742], [492, 706], [452, 690], [408, 700], [384, 742], [330, 790], [280, 838], [225, 868]].forEach(function (p) { coast.push(p); });
    for (i = k.at(16.2); i < k.at(19.98); i += 7) { var q = k.P[i], off = q.wall + 40 + 15 * Math.sin(i * .043) + 9 * Math.sin(i * .11); coast.push([q.p.x - q.r.x * off, q.p.z - q.r.z * off]); }
    [[-640, 40], [-700, -60], [-790, -190], [-930, -330], [-1200, -520], [-1200, -1500], [2200, -1500], [2200, 852]].forEach(function (p) { coast.push(p); });
    /* vorzeichenbehafteter Abstand zur Küste auf einem 12-m-Raster (+ = Land) */
    var CS = 12, sw = Math.round((BOX[1] - BOX[0]) / CS) + 1, sh = Math.round((BOX[3] - BOX[2]) / CS) + 1, sd = new Float32Array(sw * sh), cn = coast.length;
    for (j = 0; j < sh; j++) for (i = 0; i < sw; i++) {
      var x = BOX[0] + i * CS, z = BOX[2] + j * CS, best = 1e9, inn = false;
      for (var a = 0, b = cn - 1; a < cn; b = a++) {
        var A = coast[a], B = coast[b], ex = B[0] - A[0], ez = B[1] - A[1], wx = x - A[0], wz = z - A[1], u = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1), dx = wx - ex * u, dz = wz - ez * u, d2 = dx * dx + dz * dz;
        if (d2 < best) best = d2; if ((A[1] > z) !== (B[1] > z) && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) inn = !inn;
      }
      sd[j * sw + i] = (inn ? 1 : -1) * Math.sqrt(best);
    }
    function shore(x, z) { var u = clamp((x - BOX[0]) / CS, 0, sw - 1.001), v = clamp((z - BOX[2]) / CS, 0, sh - 1.001), a = Math.floor(u), b = Math.floor(v), q = b * sw + a; u -= a; v -= b; return (sd[q] * (1 - u) + sd[q + 1] * u) * (1 - v) + (sd[q + sw] * (1 - u) + sd[q + sw + 1] * u) * v; }
    function inTown(x, z) { return ss(655, 700, x) * ss(1240, 1195, x) * ss(318, 352, z) * ss(840, 800, z); }
    function natural(x, z) {
      var s = shore(x, z), y = s < 0 ? Math.max(-8, s * .11) : 2.5 * ss(0, 30, s) + 1.1 * ss(26, 90, s), f = fbm(x * .006 + 3, z * .006);
      if (s > 0) {
        var north = ss(-62, -330, z), east = ss(1215, 1430, x) * ss(860, 700, z), knoll = Math.max(0, 1 - Math.hypot((x - 130) / 330, (z - 330) / 200));
        y += north * (26 + 58 * f) + east * (24 + 44 * f) * (1 - north * .5) + ss(0, 1, knoll) * (19 + 13 * f) + 3.5 * f * ss(60, 200, s) * (1 - north);
        var west = Math.max(0, 1 - Math.hypot((x + 215) / 170, (z - 300) / 210)); y += ss(0, 1, west) * 15 * (.6 + f);
      }
      return lerp(y, GROUND, inTown(x, z));
    }
    /* Straßenpunkte in ein grobes Raster einsortieren */
    var cell = Object.create(null), R0 = 70;
    function drop(p, w, kind) { for (var a = Math.floor((p.x - R0) / 40); a <= Math.floor((p.x + R0) / 40); a++) for (var b = Math.floor((p.z - R0) / 40); b <= Math.floor((p.z + R0) / 40); b++) { var id = a + ":" + b; (cell[id] || (cell[id] = [])).push([p.x, p.z, p.y, w, kind]); } }
    for (i = 0; i < N; i += 2) { q = k.P[i]; drop(q.p, q.wall, q.via ? 1 : q.town ? 2 : 0); }
    c.cuts.forEach(function (sc, ci) { for (var i = 4; i < sc.N - 4; i += 2) drop(sc.P[i].p, sc.WALL, ci ? 3 : 1); });
    function height(x, z) {
      var h = natural(x, z), near = cell[Math.floor(x / 40) + ":" + Math.floor(z / 40)]; if (!near) return h;
      var top = 1e9, up = h, wet = shore(x, z);
      for (var n = 0; n < near.length; n++) {
        var o = near[n], d = Math.hypot(o[0] - x, o[1] - z), e = d - o[3];
        if (o[4] === 0) { up = Math.max(up, lerp(h, o[2] - .7, ss(50, 7, e))); top = Math.min(top, o[2] - .75 + Math.max(0, e - 3.4) * .55); }
        else if (o[4] === 1) top = Math.min(top, o[2] - 3.4 + Math.max(0, e - 1) * .9);
        else if (o[4] === 2) top = Math.min(top, o[2] - .7 + Math.max(0, e - 6) * 1.1);
        else { if (wet > -3) up = Math.max(up, lerp(h, o[2] - .8, ss(26, 4, e) * ss(-3, 8, wet))); top = Math.min(top, o[2] - .9 + Math.max(0, e - 1) * .7); }
      }
      return Math.min(up, top);
    }
    var G = 8, gw = Math.round((BOX[1] - BOX[0]) / G) + 1, gh = Math.round((BOX[3] - BOX[2]) / G) + 1, H = new Float32Array(gw * gh);
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) H[j * gw + i] = height(BOX[0] + i * G, BOX[2] + j * G);
    function hgt(x, z) { var u = (x - BOX[0]) / G, v = (z - BOX[2]) / G, a = Math.floor(u), b = Math.floor(v); if (a < 0 || b < 0 || a >= gw - 1 || b >= gh - 1) return -3; u -= a; v -= b; var q = b * gw + a; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + gw] * (1 - u) + H[q + gw + 1] * u) * v; }
    hgt.shore = shore; hgt.town = inTown;
    /* Farben: heller Sand, sattes Grün, helle Stadtflächen */
    function C(h) { return new T.Color(h); }
    var sand = C(0xf6dfb8), damp = C(0xcfa77c), grass = C(0x58ab35), grass2 = C(0x86c545), dark = C(0x2f7d3c), pave = C(0xf0dcd4), bed = C(0x7fd6cf), t0 = new T.Color();
    function shade(x, z, y, slope) {
      var s = shore(x, z), f = fbm(x * .02 + 4, z * .02), v = fbm(x * .11, z * .11 + 7);
      if (s < 0) return t0.copy(damp).lerp(bed, ss(0, -22, s));
      t0.copy(damp).lerp(sand, ss(3, 12, s));
      var g = ss(34, 52, s + (f - .5) * 30); t0.lerp(f > .52 ? grass2 : grass, g); if (g > .1) t0.lerp(dark, g * ss(.5, .72, v) * .55 + g * ss(.16, .5, slope) * .6);
      var tw = inTown(x, z); t0.lerp(pave, tw); if (tw > .5) t0.lerp(v > .5 ? grass2 : grass, ss(.47, .53, f)); return t0.multiplyScalar(.93 + .14 * v);
    }
    var grain = c.tex(c.cv(256, 256, function (x) { x.fillStyle = "#f4f4f4"; x.fillRect(0, 0, 256, 256); var r = rng(21); for (var i = 0; i < 5200; i++) { x.fillStyle = r() < .55 ? "#00000016" : "#ffffff70"; x.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); } }), 1, 1);
    var mat = pbr(new T.MeshLambertMaterial({ vertexColors: true, map: grain }), "sand", c.cv, c.tex), blocks = 5, bx = Math.ceil((gw - 1) / 7), bz = Math.ceil((gh - 1) / blocks);
    for (var bj = 0; bj < blocks; bj++) for (var bi = 0; bi < 7; bi++) {
      var i0 = bi * bx, i1 = Math.min(gw - 1, i0 + bx), j0 = bj * bz, j1 = Math.min(gh - 1, j0 + bz), pos = [], nor = [], uv = [], col = [], idx = [], wd = i1 - i0 + 1, any = false;
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
        var X = BOX[0] + i * G, Z = BOX[2] + j * G, y = H[j * gw + i], hx = (H[j * gw + Math.min(gw - 1, i + 1)] - H[j * gw + Math.max(0, i - 1)]) / (2 * G), hz = (H[Math.min(gh - 1, j + 1) * gw + i] - H[Math.max(0, j - 1) * gw + i]) / (2 * G), nl = Math.hypot(hx, 1, hz);
        if (y > -6) any = true; pos.push(X, y, Z); nor.push(-hx / nl, 1 / nl, -hz / nl); uv.push(X / 11, Z / 11); var s = shade(X, Z, y, 1 - 1 / nl); col.push(s.r, s.g, s.b);
      }
      if (!any) continue;
      for (j = 0; j < j1 - j0; j++) for (i = 0; i < i1 - i0; i++) { var o = j * wd + i; idx.push(o, o + wd, o + 1, o + 1, o + wd, o + wd + 1); }
      var gm = new T.BufferGeometry(); gm.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gm.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); gm.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gm.setAttribute("color", new T.Float32BufferAttribute(col, 3)); gm.setIndex(idx);
      c.add(gm, mat).name = "Küstenland";
    }
    /* Meer: eine Fläche. Der Küstenabstand steckt in einer kleinen Textur und liefert Türkis im Flachen und anlaufende Schaumkronen */
    var half = new Uint16Array(sw * sh); for (i = 0; i < half.length; i++) half[i] = toHalf(clamp(sd[i], -400, 60));
    var Tex = Object.getPrototypeOf(T.CanvasTexture), map = new Tex(); map.isDataTexture = true; map.image = { data: half, width: sw, height: sh }; map.format = 1028 /* RedFormat */; map.type = T.HalfFloatType; map.generateMipmaps = false; map.flipY = false; map.unpackAlignment = 1; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
    var ripple = c.tex(c.cv(256, 256, function (x) { var im = x.createImageData(256, 256); if (!im.data || im.data.length !== 262144) return; for (var i = 0; i < 65536; i++) { var u = (i & 255) / 256 * 6.2831853, v = (i >> 8) / 256 * 6.2831853, a = 0, b = 0, w = [[3, 5, 0], [7, 2, 1.3], [5, 11, 2.2], [13, 7, .4], [2, 17, 3.1], [19, 5, 1.9], [11, 23, 5]]; for (var j = 0; j < 7; j++) { var s = Math.sin(u * w[j][0] + v * w[j][1] + w[j][2] + 1.4 * Math.sin(v * 2 + j)); a += s / (1 + j * .35); b += Math.cos(u * w[j][1] - v * w[j][0] + w[j][2] + Math.sin(u * 3 + j)) / (1 + j * .35); } im.data[i * 4] = 128 + a * 34; im.data[i * 4 + 1] = 128 + b * 34; im.data[i * 4 + 2] = 128 + (a + b) * 20; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }), 1, 1);
    ripple.colorSpace = ""; ripple.needsUpdate = true;
    var S = { shoreT: { value: map }, wave: { value: ripple }, t: { value: 0 }, deep: { value: new T.Color() }, flat: { value: new T.Color() }, hor: { value: new T.Color() }, glint: { value: new T.Color() }, sun: { value: new T.Vector3() }, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(300, 1800) }, box: { value: new T.Vector4(BOX[0], BOX[2], 1 / (CS * sw), 1 / (CS * sh)) } };
    var sea = new T.Mesh(new T.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2).translate(300, 0, 300), new T.ShaderMaterial({ uniforms: S, transparent: true,
      vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D shoreT,wave;uniform float t;uniform vec3 deep,flat_,hor,glint,sun,fogC;uniform vec2 fogR;uniform vec4 box;varying vec3 w;",
        "void main(){",
        " vec3 v=w-cameraPosition;float ds=length(v);v/=ds;",
        " vec2 uv=(w.xz-box.xy)*box.zw+.5*vec2(1./" + sw + ".,1./" + sh + ".);",
        " vec2 edge=max(abs(uv-.5)-.5,0.);float d=-texture2D(shoreT,clamp(uv,0.,1.)).r+length(edge/box.zw);",
        " if(d<-9.)discard;",
        " vec3 a=texture2D(wave,w.xz*.021+vec2(t*.011,t*.017)).rgb,b=texture2D(wave,w.xz*.0063-vec2(t*.006,-t*.004)).rgb;",
        " vec2 n=(a.xy-.5)*.55+(b.xy-.5)*.75;float far=smoothstep(60.,900.,ds);",
        " vec3 c=mix(flat_,deep,smoothstep(2.,74.,d+n.x*26.));",
        // breite, ruhige Farbbänder wie auf den gemalten Vorlagen
        " float band=smoothstep(.50,.56,b.z*.55+a.z*.45);c=mix(c,c*1.22+vec3(.0,.012,.02),band*(1.-far*.6));",
        " vec3 nn=normalize(vec3(n.x*.42,1.,n.y*.42));float fr=pow(1.-clamp(dot(-v,nn),0.,1.),4.);c=mix(c,hor,fr*.62);",
        " vec3 r=reflect(v,nn);float g=max(0.,dot(r,sun));c+=glint*(pow(g,46.)*.55+pow(g,420.)*3.);",
        // anrollende Wellen parallel zum Ufer
        " float wob=(b.x-.5)*15.+(a.y-.5)*5.;float x=d+wob;",
        " float roll=fract((x+t*2.1)/17.);float lines=smoothstep(.0,.05,roll)*smoothstep(.24+.1*a.x,.07,roll)*smoothstep(46.,8.,d)*smoothstep(.38,.55,a.z+.22*smoothstep(30.,4.,d));",
        " float lap=smoothstep(3.6+1.6*sin(t*.7+b.y*9.),.4,x*.75);float foam=clamp(lines*.8+lap*.9,0.,1.);",
        " c=mix(c,mix(vec3(1.),hor,.25)*.93,foam);",
        " float al=mix(.62,1.,smoothstep(1.,24.,d));al=max(al,foam);al=max(al,far);",
        " c=mix(c,fogC,smoothstep(fogR.x,fogR.y*.98,ds));gl_FragColor=vec4(c,al);}"].join("\n").replace(/flat_/g, "flat0") }));
    sea.material.uniforms.flat0 = S.flat; sea.renderOrder = 1; sea.name = "Meer"; c.group.add(sea);
    c.ticks.push(function (t) { S.t.value = t; });
    c.sky.junk.push(map, ripple); hgt.sea = S; return hgt;
  }
//SCENERY

  /* ================= Kulisse ================= */
  var INK = { white: 0xfff8f0, pink: 0xffa9c6, hot: 0xff5fa0, mint: 0x9fe3cf, aqua: 0x4fcbd6, butter: 0xffe49a, peach: 0xffc09a, lilac: 0xc9b3f2, sky: 0xa7d8f5, coral: 0xff8272, glass: 0x2b5f8f, dark: 0x2a2f45 };
  var PAIRS = [["pink", "white"], ["mint", "coral"], ["butter", "aqua"], ["white", "hot"], ["peach", "aqua"], ["lilac", "butter"], ["sky", "pink"], ["white", "aqua"], ["coral", "butter"], ["mint", "lilac"]];

  /* ---------- Fassadenbogen: ein Bild für alle Häuser, ein zweites (halb so groß) für das Abendlicht ---------- */
  var SHOPS = [["TAPE DECK", "#ff4f98", "VIDEO & HIFI"], ["CAFÉ LIMON", "#1ba39c", "ESPRESSO BAR"], ["SURF & SONNE", "#2f7fe0", "BOARDS · BIKINIS"], ["ARCADE 2000", "#7a3fd0", "25 AUTOMATEN"], ["ROLLER DISCO", "#ff7a30", "FR & SA"], ["FOTO 1H", "#e8b400", "FILME · RAHMEN"], ["GELATO", "#ff7fa8", "18 SORTEN"], ["BAR AZUR", "#1f5fa8", "HAPPY HOUR"]];
  var HOTELS = [["AZURO", "#ff4fa0"], ["SOLARA", "#ffb020"], ["CORALINA", "#ff6a50"], ["VELA", "#28c8e0"], ["MARISOL", "#c45cff"], ["LAGUNA", "#20d0a0"], ["PALMIRA", "#ff4f7a"], ["BAHIA 9", "#4f8cff"]];
  var ADS = [["PIXEL COLA", "kalt. kälter. pixel.", "#ff3f86", "#ffe14a"], ["RADIO SUNSET 98.6", "nur Sommerhits", "#ff8a30", "#5a2a9c"], ["WALKTAPE", "Musik für unterwegs", "#18b7c9", "#fff3d8"], ["NEON DRIFT ’96", "Küstenrennen · Sonntag", "#5a2ad0", "#ff5fa0"], ["AQUA PARK", "Ausfahrt 7", "#1f7fe0", "#ffffff"], ["MODEM 14.4", "schnell wie nie", "#2a2f45", "#6ff0d0"], ["SONNENMILCH 12", "ohne Streifen", "#ffd23c", "#ff5f7a"], ["MOTEL PALMA", "Pool · Farb-TV", "#ff6fae", "#fff6c0"]];
  var ROOFS = [["HOTEL SOLARA", "#ff4fa0"], ["SUNSET INN", "#ffb020"], ["CLUB ’96", "#28d8e8"], ["MEERBLICK", "#b06cff"]];
  var AW = 2048, AH = 2560;
  function atlas(cv, lit) {
    return cv(lit ? AW / 2 : AW, lit ? AH / 2 : AH, function (x) {
      if (lit && x.scale) x.scale(.5, .5);
      var r = rng(41), i, j, f, W = 512;
      x.fillStyle = lit ? "#000" : "#fff"; x.fillRect(0, 0, AW, AH);
      function box(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
      function fade(c0, c1, a, b, w, h) { var g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(a, b, w, h); }
      function pane(a, b, w, h, deep) { var on = r(), cur = r();
        if (lit) { if (on < .5) { var g0 = x.createLinearGradient(0, b, 0, b + h); g0.addColorStop(0, on < .12 ? "#ff9ad0" : on < .2 ? "#8fe6ff" : "#ffc878"); g0.addColorStop(1, "#8a4a28"); x.fillStyle = g0; x.fillRect(a, b, w, h); if (cur > .6) box("#00000060", a, b, w * .3, h); } return; }
        fade(deep ? "#1c4a80" : "#6fb8e6", deep ? "#4f98cc" : "#1f4c80", a, b, w, h);
        /* Vorhang, Jalousie oder heller Raum hinter der Scheibe */
        if (cur > .72) box("#f4ead8b0", a, b, w * .32, h); else if (cur > .55) for (var l = 0; l < h * .5; l += 5) box("#ffffff70", a, b + l, w, 2.4); else if (cur < .12) box("#ffd9a050", a, b + h * .4, w, h * .6);
        x.fillStyle = "#ffffff38"; x.beginPath(); x.moveTo(a + w * .1, b + h); x.lineTo(a + w * .46, b); x.lineTo(a + w * .66, b); x.lineTo(a + w * .3, b + h); x.fill();
      }
      function frame(a, b, w, h, n, deep) { /* tief sitzendes Fenster: Laibungsschatten, Rahmen, Teilung, Sims mit Schlagschatten */
        if (!lit) { box("#2a3a6a48", a - 7, b - 7, w + 14, h + 9); box("#ffffff", a - 3, b - 2, w + 6, h + 5); }
        var u = (w - (n - 1) * 5) / n; for (var m = 0; m < n; m++) pane(a + m * (u + 5), b, u, h, deep);
        if (!lit) { fade("#10204c90", "#10204c00", a, b, w, h * .34); box("#14265070", a, b, 5, h); box("#ffffff", a - 10, b + h + 3, w + 20, 7); fade("#2a3a6a60", "#2a3a6a00", a - 8, b + h + 10, w + 16, 9); }
      }
      if (!lit) { /* Putz: feines Korn und schwache Wasserläufer */
        for (i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? "#3a4a8009" : "#ffffff50"; x.fillRect(r() * AW, r() * 512, 2 + r() * 5, 1 + r() * 3); }
        for (i = 0; i < 220; i++) fade("#4a5a9012", "#4a5a9000", r() * AW, Math.floor(r() * 4) * 128 + 4, 2 + r() * 7, 40 + r() * 70);
      }
      /* 0 Fensterband, 1 Appartement mit französischem Balkon, 2 Loggia hinter Balkon, 3 Seitenwand – je 4 Achsen × 4 Geschosse */
      for (f = 0; f < 4; f++) for (i = 0; i < 4; i++) {
        var y = f * 128;
        for (var s = 0; s < 4; s++) { var X = s * W + i * 128;
          if (s === 0) { if (!lit) { fade("#24346a70", "#24346a00", X, y, 128, 30); box("#2a3a6a16", X, y + 116, 128, 3); box("#2a3a6a16", X, y + 123, 128, 3); } frame(X + 13, y + 32, 102, 60, 3); }
          if (s === 1) { if (!lit) { fade("#24346a50", "#24346a00", X, y, 128, 22); box("#2a3a6a12", X + 4, y, 3, 128); box("#2a3a6a12", X + 121, y, 3, 128); } frame(X + 30, y + 24, 68, 78, 2); if (!lit) { fade("#24346a60", "#24346a00", X + 20, y + 112, 90, 12); for (j = 0; j < 11; j++) box("#ffffff", X + 21 + j * 8.6, y + 72, 2.8, 36); box("#ffffff", X + 18, y + 70, 94, 5); box("#ffffff", X + 18, y + 106, 94, 5); } }
          if (s === 2) { if (!lit) box("#c9d3ea", X, y, 128, 128); pane(X + 6, y + 8, 54, 120, true); pane(X + 66, y + 8, 50, 120, true); if (!lit) { box("#ffffff", X + 60, y + 4, 5, 124); box("#ffffff", X + 119, y, 9, 128); box("#f2f6ff", X, y, 6, 128); fade("#0c1a48d0", "#0c1a4800", X, y, 128, 74); } }
          if (s === 3) { if (!lit) { box("#2a3a6a14", X, y + 124, 128, 4); if (i === 0) for (j = 0; j < 5; j++) box("#2a3a6a12", X + 22 + j * 18, y, 4, 128); } if (i === 1 || i === 2) frame(X + 40, y + 34, 48, 50, 1); if (i === 3) { if (!lit) { box("#2a3a6a30", X + 46, y, 36, 128); for (j = 0; j < 8; j++) for (var g3 = 0; g3 < 2; g3++) box(j % 2 ? "#9fd8ea" : "#c4ecf4", X + 49 + g3 * 16, y + j * 16 + 1, 14, 14); } else for (j = 0; j < 8; j++) box("#5fb8d060", X + 49, y + j * 16 + 1, 30, 14); } }
        } }
      /* Ladenzeilen */
      SHOPS.forEach(function (q, n) { var a = n % 4 * 512, b = 512 + (n >> 2) * 256;
        if (!lit) { box("#fff6ee", a, b, 512, 256); box(q[1], a, b + 6, 512, 70); fade("#ffffff30", "#00000028", a, b + 6, 512, 70); }
        var g = x.createLinearGradient(0, b + 90, 0, b + 246); g.addColorStop(0, lit ? "#ffd8a0" : "#24507c"); g.addColorStop(1, lit ? "#c06a50" : "#3f7ca8"); x.fillStyle = g; x.fillRect(a + 14, b + 92, 322, 150); x.fillRect(a + 372, b + 92, 122, 164);
        for (i = 0; i < 34; i++) { x.fillStyle = ["#ff5fa0", "#ffd23c", "#38d0d8", "#ffffff", "#7a3fd0", "#ff7a30"][i % 6] + (lit ? "90" : "d8"); var bw = 10 + r() * 28, bh = 10 + r() * 46; x.fillRect(a + 20 + r() * 284, b + 238 - bh - r() * 50, bw, bh); }
        if (!lit) { fade("#0c1a48c0", "#0c1a4800", a + 14, b + 92, 480, 52); x.fillStyle = "#fff"; [12, 118, 226, 332, 370, 432, 492].forEach(function (p) { x.fillRect(a + p, b + 90, 6, 160); }); box("#ffffff", a + 12, b + 238, 326, 6); box("#d8c8c8", a + 12, b + 244, 326, 12); x.fillStyle = "#ffffff30"; [[60, 90], [230, 40]].forEach(function (p) { x.beginPath(); x.moveTo(a + p[0], b + 242); x.lineTo(a + p[0] + 90, b + 92); x.lineTo(a + p[0] + 90 + p[1] * .5, b + 92); x.lineTo(a + p[0] + p[1] * .5, b + 242); x.fill(); }); }
        x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 50px Hud, 'Arial Black', sans-serif"; if (!lit) { x.fillStyle = "#00000050"; x.fillText(q[0], a + 259, b + 38, 470); } x.fillStyle = lit ? q[1] : "#fff"; x.fillText(q[0], a + 256, b + 34, 470); x.font = "700 20px Hud, Arial, sans-serif"; x.fillStyle = lit ? "#fff0d0" : "#ffffffd8"; x.fillText(q[2], a + 256, b + 65, 440); });
      /* senkrechte Hotelschilder */
      HOTELS.forEach(function (q, n) { var a = n * 256, b = 1024; if (!lit) { box("#fff8f0", a, b, 256, 512); box(q[1], a + 10, b + 10, 236, 492); box("#ffffff", a + 20, b + 20, 216, 472); } else { x.strokeStyle = q[1]; x.lineWidth = 12; x.strokeRect(a + 15, b + 15, 226, 482); }
        x.fillStyle = q[1]; x.textAlign = "center"; x.textBaseline = "middle"; var l = q[0].split(""), h = 440 / l.length; x.font = "900 " + Math.round(Math.min(96, h * 1.12)) + "px Hud, 'Arial Black', sans-serif"; l.forEach(function (ch, i) { x.fillText(ch, a + 128, b + 40 + h * (i + .5)); }); });
      /* Werbetafeln */
      ADS.forEach(function (q, n) { var a = n % 4 * 512, b = 1536 + (n >> 2) * 256, bg = q[2], fg = q[3]; if (lit) { x.globalAlpha = .42; } box(bg, a, b, 512, 256);
        x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip(); for (i = 0; i < 24; i++) { x.fillStyle = [fg, "#ffffff", "#38d0d8", "#ffd23c", "#ff5fa0"][i % 5]; x.globalAlpha = lit ? .2 : .55; x.save(); x.translate(a + r() * 512, b + r() * 256); x.rotate(r() * 6); var k = i % 4; if (k === 0) x.fillRect(-5, -5, 26, 8); else if (k === 1) { x.beginPath(); x.moveTo(-11, 9); x.lineTo(0, -11); x.lineTo(11, 9); x.fill(); } else if (k === 2) { x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); } else { x.strokeStyle = x.fillStyle; x.lineWidth = 4; x.beginPath(); for (j = 0; j < 7; j++) x.lineTo(j * 8 - 24, j % 2 ? 6 : -6); x.stroke(); } x.restore(); } x.restore(); x.globalAlpha = lit ? .9 : 1;
        x.fillStyle = bg; x.globalAlpha = lit ? 0 : .8; x.fillRect(a + 24, b + 62, 464, 132); x.globalAlpha = lit ? .9 : 1; x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 76px Hud, 'Arial Black', sans-serif"; x.fillText(q[0], a + 256, b + 112, 450); x.font = "700 34px Hud, Arial, sans-serif"; x.fillText(q[1], a + 256, b + 168, 440); x.globalAlpha = 1; });
      /* Friese: Zickzack, Sonnenfächer, Wellen, Rauten als Relief */
      for (f = 0; f < 4; f++) { var fx = f * 512, fy = 2048; if (!lit) { fade("#ffffff", "#e6eaf6", fx, fy, 512, 128); for (i = 0; i < 8; i++) for (var pass = 0; pass < 2; pass++) { x.strokeStyle = pass ? "#ffffff" : "#5a6aa070"; x.fillStyle = x.strokeStyle; x.lineWidth = 7; var o = pass ? 0 : 4, cx = fx + i * 64 + 32, cy = fy + 64 + o; x.save(); x.beginPath(); x.rect(fx, fy, 512, 128); x.clip(); x.beginPath();
          if (f === 0) for (j = 0; j < 3; j++) { x.moveTo(cx - 32, cy + 34 - j * 26); x.lineTo(cx, cy + 4 - j * 26); x.lineTo(cx + 32, cy + 34 - j * 26); } if (f === 1) for (j = 0; j < 7; j++) { x.moveTo(cx, cy + 44); x.lineTo(cx + Math.cos(Math.PI * j / 6) * 30, cy + 44 - Math.sin(Math.PI * j / 6) * 84); } if (f === 2) for (j = 0; j < 3; j++) { x.moveTo(cx - 32, cy + 30 - j * 28); x.quadraticCurveTo(cx - 16, cy + 6 - j * 28, cx, cy + 30 - j * 28); x.quadraticCurveTo(cx + 16, cy + 54 - j * 28, cx + 32, cy + 30 - j * 28); } if (f === 3) { x.moveTo(cx, cy - 42); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 42); x.lineTo(cx - 26, cy); x.closePath(); x.moveTo(cx, cy - 18); x.lineTo(cx + 11, cy); x.lineTo(cx, cy + 18); x.lineTo(cx - 11, cy); x.closePath(); } x.stroke(); x.restore(); } } }
      /* Dachschilder */
      ROOFS.forEach(function (q, n) { var a = n * 512, b = 2176; box(lit ? "#000" : "#1c2248", a, b, 512, 128); x.strokeStyle = q[1]; x.lineWidth = 7; x.strokeRect(a + 9, b + 9, 494, 110); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 78px Hud, 'Arial Black', sans-serif"; x.fillStyle = q[1]; x.fillText(q[0], a + 256, b + 68, 456); x.fillStyle = "#ffffff"; x.globalAlpha = lit ? .7 : .92; x.fillText(q[0], a + 254, b + 65, 456); x.globalAlpha = 1; });
      /* Wandbilder für fensterlose Seiten */
      for (f = 0; f < 4; f++) { var a = f * 512, b = 2304; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip(); if (lit) { x.restore(); continue; }
        if (f === 0) { fade("#5a2ad0", "#ff6fae", a, b, 512, 256); x.fillStyle = "#ffd23c"; x.beginPath(); x.arc(a + 256, b + 170, 104, 0, 7); x.fill(); x.fillStyle = "#ff5f8a"; for (j = 0; j < 6; j++) x.fillRect(a + 130, b + 128 + j * 24, 252, 4 + j * 2); x.fillStyle = "#1f2f7a"; x.fillRect(a, b + 214, 512, 60); [[110, 1], [408, .8]].forEach(function (p) { x.strokeStyle = x.fillStyle = "#1a1c50"; x.lineWidth = 11; x.beginPath(); x.moveTo(a + p[0], b + 256); x.quadraticCurveTo(a + p[0] + 16, b + 160, a + p[0] + 8, b + 84); x.stroke(); for (j = 0; j < 9; j++) { var an = j / 9 * 6.283; x.lineWidth = 9; x.beginPath(); x.moveTo(a + p[0] + 8, b + 84); x.quadraticCurveTo(a + p[0] + 8 + Math.cos(an) * 34, b + 62 + Math.sin(an) * 30, a + p[0] + 8 + Math.cos(an) * 66, b + 92 + Math.sin(an) * 38); x.stroke(); } }); }
        if (f === 1) { box("#38c4cc", a, b, 512, 256); ["#ff5fa0", "#ffd23c", "#ffffff", "#5a2ad0", "#ff8a4a"].forEach(function (c, m) { x.fillStyle = x.strokeStyle = c; for (j = 0; j < 7; j++) { var px = a + r() * 512, py = b + r() * 256; x.save(); x.translate(px, py); x.rotate(r() * 6); if (m % 3 === 0) { x.beginPath(); x.moveTo(-28, 22); x.lineTo(0, -28); x.lineTo(28, 22); x.fill(); } else if (m % 3 === 1) { x.lineWidth = 12; x.beginPath(); for (var z = 0; z < 7; z++) x.lineTo(z * 16 - 48, z % 2 ? 14 : -14); x.stroke(); } else { x.lineWidth = 10; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.stroke(); } x.restore(); } }); }
        if (f === 2) { ["#ff4f7a", "#ff7a4a", "#ffb03c", "#ffe07a", "#8fe0d0", "#38b8d0", "#2a6ac8", "#3a2a9c"].forEach(function (c, m) { x.fillStyle = c; x.beginPath(); x.moveTo(a, b + 256); x.arc(a + 256, b + 290, 300 - m * 34, Math.PI, 0); x.fill(); if (!m) { x.fillRect(a, b, 512, 256); } }); }
        if (f === 3) { box("#ffd23c", a, b, 512, 256); box("#2a2f55", a + 70, b + 36, 372, 184); box("#ff5fa0", a + 94, b + 58, 324, 64); box("#fff6ee", a + 150, b + 136, 212, 46); x.fillStyle = "#ffffff"; [196, 316].forEach(function (p) { x.beginPath(); x.arc(a + p, b + 159, 20, 0, 7); x.fill(); }); x.fillStyle = "#2a2f55"; [196, 316].forEach(function (p) { x.beginPath(); x.arc(a + p, b + 159, 9, 0, 7); x.fill(); }); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 48px Hud, 'Arial Black', sans-serif"; x.fillText("SOMMER ’96", a + 256, b + 92, 300); }
        x.restore(); }
    });
  }
  var TILE = []; for (var ti = 0; ti < 4; ti++) TILE.push([ti * 512, 0, 512, 512]); for (ti = 0; ti < 8; ti++) TILE.push([ti % 4 * 512, 512 + (ti >> 2) * 256, 512, 256]); for (ti = 0; ti < 8; ti++) TILE.push([ti * 256, 1024, 256, 512]); for (ti = 0; ti < 8; ti++) TILE.push([ti % 4 * 512, 1536 + (ti >> 2) * 256, 512, 256]);
  for (ti = 0; ti < 8; ti++) TILE.push([ti % 4 * 512, 2048 + (ti >> 2) * 128, 512, 128]); for (ti = 0; ti < 4; ti++) TILE.push([ti * 512, 2304, 512, 256]);
  /* Nummern: 0–3 Fassaden, 4–11 Läden, 12–19 Hotelschilder, 20–27 Werbung, 28–31 Friese, 32–35 Dachschilder, 36–39 Wandbilder */
  var SOLID = [4, 516, 3, 2];   /* reinweißer Fleck */

  /* ---------- Sammler für unbewegte Flächen ---------- */
  function Batch() { this.p = []; this.n = []; this.u = []; this.c = []; this.f = []; }
  var tmpC = {}; function rgb(h) { return tmpC[h] || (tmpC[h] = new T.Color(h)); }
  function mixHex(a, b, t) { var c = 0; for (var s = 0; s < 24; s += 8) c |= Math.round(lerp(a >> s & 255, b >> s & 255, t)) << s; return c; }
  function groundShade(y) { return y > 11 ? 1 : lerp(.76, 1, ss(-1, 11, y)); }   /* Gassen sind unten dunkler */
  /* b: Helligkeit, eine Zahl oder [unten, oben] · N: vier Normalen für runde Flächen */
  Batch.prototype.quad = function (A, B, C, D, color, b, tile, part, N) {
    var ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 1e-6) { vx = C[0] - A[0]; vy = C[1] - A[1]; vz = C[2] - A[2]; }
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, i = this.p.length / 3, q = rgb(color), s = tile == null ? SOLID : TILE[tile], w = part || [0, 0, 1, 1];
    b = b == null ? 1 : b; var b0 = b.length ? b[0] : b, b1 = b.length ? b[1] : b; this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]);
    for (var k = 0; k < 4; k++) { if (N) this.n.push(N[k][0], N[k][1], N[k][2]); else this.n.push(nx / l, ny / l, nz / l); var e = k < 2 ? b0 : b1; this.c.push(q.r * e, q.g * e, q.b * e); }
    var pad = tile == null ? 0 : 1.5, u0 = (s[0] + pad + (s[2] - 2 * pad) * w[0]) / AW, u1 = (s[0] + pad + (s[2] - 2 * pad) * w[2]) / AW, v0 = 1 - (s[1] + s[3] - pad - (s[3] - 2 * pad) * w[1]) / AH, v1 = 1 - (s[1] + s[3] - pad - (s[3] - 2 * pad) * w[3]) / AH;
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.f.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  Batch.prototype.tri = function (A, B, C, color, b) { var i = this.p.length / 3, q = rgb(color), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, u = (SOLID[0] + 1) / AW, v = 1 - (SOLID[1] + 1) / AH; b = b == null ? 1 : b; this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]); for (var k = 0; k < 3; k++) { this.n.push(nx / l, ny / l, nz / l); this.c.push(q.r * b, q.g * b, q.b * b); this.u.push(u, v); } this.f.push(i, i + 1, i + 2); };
  /* Wand aus Kacheln: 4 Achsen je 4 m, 4 Geschosse je 3,25 m */
  Batch.prototype.wall = function (F, x0, x1, y0, y1, z, color, b, tile, side) {
    if (tile == null || tile > 3) { this.quad(F(x0, y0, z), F(x1, y0, z), F(x1, y1, z), F(x0, y1, z), color, b.length ? b : [b * groundShade(y0), b * groundShade(y1)], tile); return; }
    var w = x1 - x0, bays = Math.max(1, Math.round(w / 4)), fl = Math.max(1, Math.round((y1 - y0) / 3.25)), bw = w / bays, fh = (y1 - y0) / fl;
    for (var i = 0; i < bays; i += 4) for (var j = 0; j < fl; j += 4) { var n = Math.min(4, bays - i), m = Math.min(4, fl - j), ya = y0 + j * fh, yb = y0 + (j + m) * fh; this.quad(F(x0 + i * bw, ya, z), F(x0 + (i + n) * bw, ya, z), F(x0 + (i + n) * bw, yb, z), F(x0 + i * bw, yb, z), color, [b * groundShade(ya), b * groundShade(yb)], tile, [0, 0, n / 4, m / 4]); }
  };
  /* Quader im Hauskoordinatensystem: x längs der Fassade, z zur Straße */
  Batch.prototype.box = function (F, x, y, z, w, h, d, color, front, side, b, back) {
    var l = x - w / 2, r = x + w / 2, k = z - d; b = b == null ? 1 : b;
    this.wall(F, l, r, y, y + h, z, color, b, front);
    this.wall(function (a, y, c) { return F(r + (c), y, z - a); }, 0, d, y, y + h, 0, color, b * .97, side); this.wall(function (a, y, c) { return F(l - (c), y, k + a); }, 0, d, y, y + h, 0, color, b * .97, side);
    if (back) this.wall(function (a, y, c) { return F(r - a, y, k - c); }, 0, w, y, y + h, 0, color, b, side);
    this.quad(F(l, y + h, z), F(r, y + h, z), F(r, y + h, k), F(l, y + h, k), color, b); if (y > .5) this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b * .72);
  };
  /* Körper mit runden Ecken (o.r vorn, o.br hinten): Grundform der Stromlinien-Häuser, Vordächer, Balkone und Türme */
  function outline(w, d, r, br, seg) {
    var s = [], h = w / 2; r = Math.min(r || 0, h - .01, d - .01); br = Math.min(br || 0, h - .01, d - r - .01);
    function arc(cx, cz, R, a0) { if (R < .05) return; for (var i = 0; i < seg; i++) { var a = a0 + i / seg * 1.5707963, b = a0 + (i + 1) / seg * 1.5707963; s.push([cx + R * Math.sin(a), cz + R * Math.cos(a), cx + R * Math.sin(b), cz + R * Math.cos(b), Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), i / seg, (i + 1) / seg]); } }
    function flat(x0, z0, x1, z1, nx, nz, back) { if (Math.hypot(x1 - x0, z1 - z0) > .05) s.push([x0, z0, x1, z1, nx, nz, nx, nz, null, back]); }
    arc(-h + r, -r, r, -1.5707963); flat(-h + r, 0, h - r, 0, 0, 1, 0); arc(h - r, -r, r, 0); flat(h, -r, h, -d + br, 1, 0, 1); arc(h - br, -d + br, br, 1.5707963); flat(h - br, -d, -h + br, -d, 0, -1, 2); arc(-h + br, -d + br, br, 3.1415927); flat(-h, -d + br, -h, -r, -1, 0, 1); return s;
  }
  Batch.prototype.slab = function (F, x, y, z, w, h, d, o) {
    var self = this, c = o.c, b = o.b == null ? 1 : o.b, L = outline(w, d, o.r, o.br, o.seg || 4), O = F(0, 0, 0), y1 = y + h, fl = o.tile == null ? 1 : Math.max(1, Math.round(h / 3.25)), fh = h / fl;
    function nv(nx, nz) { var p = F(nx, 0, nz); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; }
    L.forEach(function (e) {
      var A = [x + e[0], z + e[1]], B = [x + e[2], z + e[3]], N0 = nv(e[4], e[5]), N1 = nv(e[6], e[7]), arc = e[8] != null, tile = arc ? o.tile : e[9] ? (o.side === undefined ? o.tile : o.side) : o.tile, len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (e[9] === 2 && !arc && o.open) return;
      if (tile == null) { self.quad(F(A[0], y, A[1]), F(B[0], y, B[1]), F(B[0], y1, B[1]), F(A[0], y1, A[1]), c, o.flat ? b : [b * groundShade(y), b * groundShade(y1)], null, null, [N0, N1, N1, N0]); return; }
      var bays = arc ? 1 : Math.max(1, Math.round(len / 4));
      for (var i = 0; i < bays; i += 4) for (var j = 0; j < fl; j += 4) { var n = Math.min(4, bays - i), m = Math.min(4, fl - j), t0 = i / bays, t1 = (i + n) / bays, ya = y + j * fh, yb = y + (j + m) * fh, P = [lerp(A[0], B[0], t0), lerp(A[1], B[1], t0)], Q = [lerp(A[0], B[0], t1), lerp(A[1], B[1], t1)];
        self.quad(F(P[0], ya, P[1]), F(Q[0], ya, Q[1]), F(Q[0], yb, Q[1]), F(P[0], yb, P[1]), c, [b * groundShade(ya), b * groundShade(yb)], tile, arc ? [e[8] / 4, 0, e[9] / 4, m / 4] : [0, 0, n / 4, m / 4], [N0, N1, N1, N0]); }
    });
    if (o.top !== false) { var M = F(x, y1, z - d / 2); L.forEach(function (e) { self.tri(M, F(x + e[0], y1, z + e[1]), F(x + e[2], y1, z + e[3]), o.topC == null ? c : o.topC, b); }); }
    if (o.bot) { var K = F(x, y, z - d / 2); L.forEach(function (e) { self.tri(K, F(x + e[2], y, z + e[3]), F(x + e[0], y, z + e[1]), c, b * .66); }); }
  };
  Batch.prototype.drum = function (F, x, y, z, r0, r1, h, n, color, a0, a1, b, tile) { a0 = a0 || 0; a1 = a1 == null ? 6.2831853 : a1; var O = F(0, 0, 0), sl = (r0 - r1) / Math.max(.01, h), sq = 1 / Math.sqrt(1 + sl * sl); function nv(a) { var p = F(Math.sin(a) * sq, sl * sq, Math.cos(a) * sq); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; }
    for (var i = 0; i < n; i++) { var p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, N0 = nv(p), N1 = nv(q); this.quad(F(x + r0 * Math.sin(p), y, z + r0 * Math.cos(p)), F(x + r0 * Math.sin(q), y, z + r0 * Math.cos(q)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), color, b, tile && tile.t != null ? tile.t : tile, tile == null ? null : tile.t != null ? [i / n * tile.u % 1, 0, i / n * tile.u % 1 + tile.u / n, tile.v] : [i / n, 0, (i + 1) / n, 1], [N0, N1, N1, N0]); if (r1 > .02) this.tri(F(x, y + h, z), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), color, b); } };
  Batch.prototype.ball = function (F, x, y, z, rx, ry, rz, color, n, m) { n = n || 10; m = m || 6; var O = F(0, 0, 0); function P(i, j) { var a = i / n * 6.2831853, b = j / m * 3.1415927 - 1.5707963, c = Math.cos(b); return [Math.sin(a) * c, Math.sin(b), Math.cos(a) * c]; } function pt(q) { return F(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz); } function nr(q) { var l = Math.hypot(q[0] / rx, q[1] / ry, q[2] / rz), p = F(q[0] / rx / l, q[1] / ry / l, q[2] / rz / l); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; }
    for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) { var a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); this.quad(pt(a), pt(b), pt(c), pt(d), color, 1, null, null, [nr(a), nr(b), nr(c), nr(d)]); } };
  /* Rohr entlang von Punkten (Hauskoordinaten), Halbmesser je Punkt */
  Batch.prototype.tube = function (F, pts, rad, color, n) { n = n || 8; var O = F(0, 0, 0), rings = pts.map(function (p, i) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / l, t[1] / l, t[2] / l]; var u = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], sl = Math.hypot(s[0], s[1], s[2]) || 1; s = [s[0] / sl, s[1] / sl, s[2] / sl]; var v = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], R = rad.length ? rad[Math.min(i, rad.length - 1)] : rad, out = []; for (var j = 0; j <= n; j++) { var A = j / n * 6.2831853, c = Math.cos(A), e = Math.sin(A), N = [s[0] * c + v[0] * e, s[1] * c + v[1] * e, s[2] * c + v[2] * e], q = F(N[0], N[1], N[2]); out.push([F(p[0] + N[0] * R, p[1] + N[1] * R, p[2] + N[2] * R), [q[0] - O[0], q[1] - O[1], q[2] - O[2]]]); } return out; });
    for (var i = 0; i < rings.length - 1; i++) for (var j = 0; j < n; j++) { var a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j]; this.quad(a[0], b[0], c[0], d[0], color, 1, null, null, [a[1], b[1], c[1], d[1]]); } };
  Batch.prototype.ring = function (F, x, y, z, R, r, color, n, m, yaw) { /* stehender Reifen, Achse in z */ var pts = []; for (var i = 0; i <= n; i++) { var a = i / n * 6.2831853; pts.push([x + Math.sin(a) * R, y + Math.cos(a) * R, z]); } this.tube(F, pts, r, color, m || 6); };
  Batch.prototype.disc = function (F, x, y, z, r, color, n, b) { n = n || 12; for (var i = 0; i < n; i++) { var a = i / n * 6.2831853, c = (i + 1) / n * 6.2831853; this.tri(F(x, y, z), F(x + r * Math.cos(a), y + r * Math.sin(a), z), F(x + r * Math.cos(c), y + r * Math.sin(c), z), color, b); } };
  /* schräge Leiste zwischen zwei Punkten der Fassadenebene, Dicke w, Tiefe d */
  Batch.prototype.bar = function (F, x0, y0, x1, y1, z, w, d, color, b) { var l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, G = function (a, y, c) { return F(x0 + ux * a - uy * y, y0 + uy * a + ux * y, z + c); }; this.quad(G(0, -w / 2, 0), G(l, -w / 2, 0), G(l, w / 2, 0), G(0, w / 2, 0), color, b); this.quad(G(l, -w / 2, -d), G(0, -w / 2, -d), G(0, w / 2, -d), G(l, w / 2, -d), color, b); this.quad(G(0, w / 2, 0), G(l, w / 2, 0), G(l, w / 2, -d), G(0, w / 2, -d), color, b); this.quad(G(0, -w / 2, -d), G(l, -w / 2, -d), G(l, -w / 2, 0), G(0, -w / 2, 0), color, (b || 1) * .75); this.quad(G(l, -w / 2, 0), G(l, -w / 2, -d), G(l, w / 2, -d), G(l, w / 2, 0), color, b); this.quad(G(0, -w / 2, -d), G(0, -w / 2, 0), G(0, w / 2, 0), G(0, w / 2, -d), color, b); };
  Batch.prototype.mesh = function (mat) { if (!this.f.length) return null; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.f); g.computeBoundingSphere(); var m = new T.Mesh(g, mat); m.userData.cast = true; return m; };
  function frame(x, y, z, ox, oz) { return function (a, b, c) { return [x + a * oz + c * ox, y + b, z - a * ox + c * oz]; }; }

  /* ================= Häuser =================
     B = Fassaden, G = Leuchtlinien. Rückgabe: Höhe. */
  var PI2 = 6.2831853;
  function awning(B, F, x, w, y, out, c) { var n = Math.max(4, Math.round(w / .95)), h = .95; for (var m = 0; m < n; m++) { var a = x - w / 2 + w * m / n, b = x - w / 2 + w * (m + 1) / n, col = m % 2 ? 0xffffff : c; B.quad(F(a, y, out), F(b, y, out), F(b, y + h, .06), F(a, y + h, .06), col); B.quad(F(a, y - .32, out), F(b, y - .32, out), F(b, y, out), F(a, y, out), col, .92); B.quad(F(b, y - .02, out), F(a, y - .02, out), F(a, y + h - .02, .06), F(b, y + h - .02, .06), col, .55); } }
  function planter(B, F, x, z, w) { B.slab(F, x, 0, z, w, .62, .9, { c: 0xffffff, r: .3, br: .3, seg: 2 }); B.ball(F, x - w * .24, .95, z - .45, w * .3, .5, .46, 0x3f9a44, 6, 4); B.ball(F, x + w * .24, .9, z - .45, w * .3, .46, .44, 0x58b548, 6, 4); B.ball(F, x, 1.02, z - .42, w * .2, .4, .36, 0xff7fae, 6, 4); }
  function rooftop(B, G, F, w, d, H, seed) { /* Aufzugshaus, Wassertank, Lüfter, Antenne, Pergola */
    var s = seed % 2 ? 1 : -1; B.box(F, s * w * .24, H, -d * .5, 3.4, 2.5, 3.6, 0xf4eae4, null, null, 1, true); B.box(F, s * w * .24, H + 2.5, -d * .5 + .2, 3.9, .22, 4, 0xffffff); B.box(F, s * w * .24, H, -d * .5 + .04, 1.1, 1.9, .06, 0x8fb8cc);
    if (seed % 3 === 0) { var x = -s * w * .26, z = -d * .62; [-.8, .8].forEach(function (a) { [-.8, .8].forEach(function (c) { B.box(F, x + a, H, z + c, .14, 1.5, .14, 0xc8b8b4); }); }); B.drum(F, x, H + 1.5, z, 1.35, 1.35, 2.1, 9, 0xe8d2c0); B.drum(F, x, H + 3.6, z, 1.5, .05, .9, 9, 0xff8f86); }
    else if (seed % 3 === 1) { for (var m = 0; m < 3; m++) { var a = -s * w * (.1 + m * .11); B.box(F, a, H, -d * .6, 1.3, .9, 1.2, 0xe6e6ea); B.quad(F(a - .42, H + .92, -d * .6 - .18), F(a + .42, H + .92, -d * .6 - .18), F(a + .42, H + .92, -d * .6 - 1.02), F(a - .42, H + .92, -d * .6 - 1.02), 0x5a6488); } B.box(F, -s * w * .36, H, -d * .3, .1, 5.4, .1, 0xffffff); [3.4, 4.2, 5].forEach(function (y, m) { B.box(F, -s * w * .36, H + y, -d * .3, 1.7 - m * .4, .07, .07, 0xffffff); }); }
    else { var px = -s * w * .2, pw = Math.min(6, w * .36); [-1, 1].forEach(function (a) { [-.6, -4].forEach(function (c) { B.box(F, px + a * pw / 2, H, c - d * .14, .18, 2.3, .18, 0xffffff); }); }); for (m = 0; m < 7; m++) B.box(F, px, H + 2.3, -.3 - d * .14 - m * .62, pw + .8, .14, .16, 0xffffff); B.box(F, px, H, -1 - d * .14, pw * .7, .5, 1, 0xff8fb4); }
  }
  function roofSign(B, G, F, w, H, seed, b) { var W = Math.min(11, w * .62), h = W / 4; [-.4, 0, .4].forEach(function (e) { B.box(F, e * W, H, -.7, .16, h + 1.2, .16, 0xf0e6e0); }); B.box(F, 0, H + 1, -.45, W + .3, h + .3, .2, 0xffffff, null, null, 1, true); B.quad(F(-W / 2, H + 1.15, -.43), F(W / 2, H + 1.15, -.43), F(W / 2, H + 1.15 + h, -.43), F(-W / 2, H + 1.15 + h, -.43), 0xffffff, 1, 32 + seed % 4); G.box(F, 0, H + 1.34 + h, -.42, W + .3, .1, .08, b); }
  function sideArt(B, F, w, d, y, h, seed, s) { /* Wandbild auf der Schmalseite */ var W = Math.min(d * .74, h * 2 * .8), hh = W / 2; if (hh < 2.2) return; var x = s * (w / 2 + .05), z0 = -d * .5 - s * W / 2, z1 = -d * .5 + s * W / 2, y0 = y + (h - hh) * .5; B.quad(F(x, y0, z1), F(x, y0, z0), F(x, y0 + hh, z0), F(x, y0 + hh, z1), 0xffffff, 1, 36 + seed % 4); }
  function shopRow(B, F, w, gf, z, seed) { var units = Math.max(1, Math.round(w / 11)); for (var m = 0; m < units; m++) B.quad(F(-w / 2 + w * m / units, 0, z), F(-w / 2 + w * (m + 1) / units, 0, z), F(-w / 2 + w * (m + 1) / units, gf, z), F(-w / 2 + w * m / units, gf, z), 0xffffff, [.86, .7], 4 + (seed + m * 3) % 8); return units; }

  function deco(F, w, d, fl, pair, seed, B, G, back) { /* back: Haus der zweiten Reihe, ohne Kleinteile */
    var a = INK[pair[0]], b = INK[pair[1]], gf = 4.5, H = gf + fl * 3.25, m, e, half = w / 2, kind = seed % 4, v = Math.floor(seed / 4);
    B.box(F, 0, -3, 0, w, 3.05, d, 0xe9d8d2);
    if (kind === 0) { /* Stromlinie: runde Ecken, umlaufende Fensterbänder und Gesimse */
      var r = Math.min(3.4, w * .22);
      B.slab(F, 0, 0, -1.3, w - 1.2, gf, d - 1.3, { c: 0xfff6ee, r: r * .7, br: 0, top: false }); shopRow(B, F, w - 1.2 - r * 1.4, gf - .5, -1.27, seed); for (m = -1; m <= 1; m += 2) for (e = 0; e < 3; e++) B.drum(F, m * (half - 1 - e * (half - 1.4) * .42), 0, -.42, .24, .24, gf - .4, 8, 0xffffff);
      B.slab(F, 0, gf - .62, 1.5, w + .6, .5, d * .5 + 1.5, { c: 0xffffff, r: r + .8, bot: true }); G.slab(F, 0, gf - .44, 1.54, w + .68, .12, d * .5 + 1.5, { c: b, r: r + .84, top: false, flat: true, open: true });
      B.slab(F, 0, gf - .12, 0, w, H - gf + .12, d, { c: a, r: r, tile: 0, side: seed % 3 ? 3 : 0, top: false });
      for (e = 0; e < fl; e++) { B.slab(F, 0, gf + e * 3.25 + 2.62, .62, w + 1.24, .2, Math.min(d * .62, 7) + .62, { c: 0xffffff, r: r + .62, bot: true }); B.slab(F, 0, gf + e * 3.25 + .42, .1, w + .2, .16, Math.min(d * .7, 8), { c: b, r: r + .1, top: false, open: true }); }
      B.slab(F, 0, H, .12, w + .24, .95, d + .12, { c: 0xffffff, r: r + .12, topC: 0xe8dcd8 }); [.2, .5].forEach(function (y) { B.slab(F, 0, H + y, .18, w + .36, .12, d * .6, { c: b, r: r + .18, top: false, open: true }); });
      var fx = v % 2 ? 0 : (v % 4 < 2 ? 1 : -1) * w * .2; B.box(F, fx, gf - .1, 1, 2.5, H - gf + 3, 1.6, b); B.box(F, fx, gf, 1.3, .5, H - gf + 4.6, 1.8, 0xffffff); [-.85, .85].forEach(function (x) { B.box(F, fx + x, gf, 1.14, .22, H - gf + 2.6, .4, 0xffffff); G.box(F, fx + x, gf + .4, 1.19, .08, H - gf + 1.8, .05, b); }); for (e = 0; e < 3; e++) { B.disc(F, fx, H + .3 + e * .95, 1.34, .34, INK.glass, 10); }
      if (!back) { planter(B, F, -half * .5, 1.9, 2.4); planter(B, F, half * .5, 1.9, 2.4); }
    } else if (kind === 1) { /* Zickzack: Pfeiler, Friese, Stufengiebel, Markisen */
      B.box(F, 0, 0, 0, w, H, d, a, 1, 3, 1, seed % 2 === 0); var units = shopRow(B, F, w, gf, .03, seed); for (m = 0; m < units; m++) awning(B, F, -half + w * (m + .5) / units, w / units * .86, 3.2, 1.9, (m + v) % 2 ? b : INK.hot);
      B.quad(F(-half, gf, .1), F(half, gf, .1), F(half, gf + .95, .1), F(-half, gf + .95, .1), b, 1.05, 28 + v % 4, [0, 0, Math.min(1, w / 16), 1]); B.box(F, 0, gf + .95, .16, w + .2, .16, .3, 0xffffff); B.box(F, 0, gf - .12, .16, w + .2, .14, .3, 0xffffff);
      var k = Math.max(2, Math.round(w / 4)); for (m = 0; m <= k; m++) { var t = Math.abs(m / k * 2 - 1), top = H + 1.1 + (1 - t) * 1.7; B.box(F, -half + w * m / k, gf + 1.1, .42, .56, top - gf - 1.1, .5, 0xffffff); B.box(F, -half + w * m / k, gf + 1.3, .5, .18, top - gf - 2.1, .12, b); B.box(F, -half + w * m / k, top, .5, .8, .24, .66, b); }
      B.box(F, 0, H, .12, w, 1.2, d * .2, a); B.quad(F(-half, H - .1, .2), F(half, H - .1, .2), F(half, H + 1, .2), F(-half, H + 1, .2), 0xffffff, 1, 28 + (v + 1) % 4, [0, 0, Math.min(1, w / 16), 1]); B.box(F, 0, H + 1.2, .3, w * .56, .9, .9, 0xffffff); B.box(F, 0, H + 2.1, .3, w * .36, .9, .9, a); B.box(F, 0, H + 3, .3, w * .17, 1.1, .9, 0xffffff); B.disc(F, 0, H + 2.5, .34, .62, 0xffd23c, 14); G.box(F, 0, H + 2, .34, w * .56, .1, .06, b); B.box(F, 0, H, -d * .2, w, .5, d * .8, 0xffffff);
    } else if (kind === 2) { /* Eckturm: liegende Streifen und ein runder Turm mit Flossen */
      var sd = v % 2 ? 1 : -1, R = 3.3; B.slab(F, 0, 0, 0, w, gf, d, { c: 0xfff6ee, r: 1.2, top: false }); shopRow(B, F, w - 2.4, gf - .3, .03, seed); B.slab(F, 0, gf - .34, 1.7, w, .36, 3.6, { c: 0xffffff, r: 1.7, bot: true }); G.slab(F, 0, gf - .22, 1.74, w + .06, .1, 3.6, { c: b, r: 1.74, top: false, flat: true, open: true });
      B.slab(F, 0, gf, 0, w, H - gf, d, { c: a, r: 1.6, tile: 0, side: 3, top: false }); for (e = 0; e < fl; e++) for (m = 0; m < 3; m++) B.slab(F, 0, gf + e * 3.25 + .12 + m * .24, .09, w + .18, .1, d * .8, { c: m === 1 ? b : 0xffffff, r: 1.7, top: false, open: true }); B.slab(F, 0, H, .2, w + .4, .8, d + .2, { c: 0xffffff, r: 1.8, topC: 0xe8dcd8 });
      var tx = sd * (half - R + .5), tz = -R + 1; B.drum(F, tx, gf - .3, tz, R, R, H - gf + 3.3, 16, 0xfffaf4); for (e = 0; e < fl; e++) { B.drum(F, tx, gf + e * 3.25, tz, R + .04, R + .04, 3.25, 16, 0xfffaf4, 0, PI2, 1, { t: 0, u: 1, v: .25 }); B.drum(F, tx, gf + e * 3.25 + 2.55, tz, R + .5, R + .5, .18, 16, b); } for (e = 0; e < 3; e++) { B.drum(F, tx, H + 1.5 + e * .55, tz, R + .45 - e * .1, R + .45 - e * .1, .2, 16, e % 2 ? 0xffffff : b); } G.drum(F, tx, H + 1.36, tz, R + .5, R + .5, .1, 16, b); B.drum(F, tx, H + 3, tz, R * .62, R * .5, 1.6, 12, a); B.drum(F, tx, H + 4.6, tz, R * .3, R * .24, 2, 10, 0xffffff); B.drum(F, tx, H + 6.6, tz, .16, .05, 4, 6, 0xffffff); B.ball(F, tx, H + 10.6, tz, .3, .3, .3, 0xffd23c, 6, 4);
      if (!back) planter(B, F, -sd * half * .4, 2.2, 3);
    } else { /* Balkonhotel */
      B.box(F, 0, 0, 0, w, H, d, a, 1, 3, 1, true); B.box(F, 0, 0, .02, w, gf - .4, .1, 0xffffff); shopRow(B, F, w * .94, gf - .4, .06, seed); B.slab(F, 0, gf - .4, 2.2, w * .5, .3, 2.2, { c: b, r: 1, bot: true }); [-1, 1].forEach(function (s) { B.drum(F, s * w * .2, 0, 1.7, .16, .16, gf - .4, 8, 0xffffff); awning(B, F, s * w * .37, w * .22, 3, 1.5, b); });
      var n = Math.max(2, Math.round(w / 5)), bw = w / n; for (e = 0; e < fl; e++) for (m = 0; m < n; m++) { var x = -half + bw * (m + .5), y = gf + e * 3.25; B.slab(F, x, y - .06, 1.35, bw * .78, .16, 1.35, { c: 0xffffff, r: .9, bot: true, open: true }); B.slab(F, x, y + .1, 1.33, bw * .78 - .04, .78, 1.33, { c: (e + m) % 2 ? 0xffffff : b, r: .88, top: false, open: true }); B.slab(F, x, y + .92, 1.37, bw * .78 + .06, .08, 1.35, { c: 0xffffff, r: .92, open: true }); }
      B.box(F, 0, H, .5, w + .8, .3, d + 1, 0xffffff); B.box(F, 0, H + .3, 0, w * .98, .7, d * .98, a); B.box(F, 0, H + 1, .1, w, .16, d, 0xffffff); [-1, 1].forEach(function (s) { B.box(F, s * (half - .3), gf, .5, .6, H - gf + 1.8, .7, b); G.box(F, s * (half - .3), gf + .4, .55, .1, H - gf + .8, .06, b); });
    }
    rooftop(B, G, F, w, d, H + (kind === 0 ? .95 : .8), seed);
    if (kind === 1 || kind === 3) { if (seed % 3) sideArt(B, F, w, d, gf + .5, H - gf - .6, seed, seed % 2 ? 1 : -1); }
    if (!back && kind !== 2 && v % 2 === 0 && fl > 1) roofSign(B, G, F, w, H + (kind === 1 ? 3.4 : 1), seed + v, b);
    if (!back && kind === 3 && fl > 2) { var th = Math.min(7.4, fl * 2.4), sw = th / 2; B.box(F, half * .62, gf + 1, 1.75, .3, th + .4, sw + .3, 0xffffff); [1, -1].forEach(function (s) { var x = half * .62 + s * .17, z0 = 1.65 - (s > 0 ? 0 : sw), z1 = 1.65 - (s > 0 ? sw : 0); B.quad(F(x, gf + 1.2, z0), F(x, gf + 1.2, z1), F(x, gf + 1.2 + th, z1), F(x, gf + 1.2 + th, z0), 0xffffff, 1, 12 + seed % 8); }); }
    return H + 3;
  }
  function corner(F, w, d, fl, pair, seed, B, G) { /* Eckhaus: ganze Stirn als Bogen, oben Laterne mit Nadel */
    var a = INK[pair[0]], b = INK[pair[1]], gf = 4.5, H = gf + fl * 3.25, r = Math.min(w, d) * .47, e, S = 8;
    B.box(F, 0, -3, -r, w * .98, 3, d - r, 0xe9d8d2); B.slab(F, 0, 0, -.5, w - 1, gf, d - .6, { c: 0xffffff, r: r - .5, seg: S, tile: 2, top: false }); for (e = -3; e <= 3; e++) { var A = e * .44; B.drum(F, (r - .2) * Math.sin(A) * (w / 2 / r), 0, -r + (r - .2) * Math.cos(A), .22, .22, gf, 7, 0xffffff); }
    B.slab(F, 0, gf - .7, 1.6, w + 2.4, .55, d * .6 + 1.6, { c: 0xffffff, r: r + 1.4, seg: S, bot: true }); G.slab(F, 0, gf - .5, 1.65, w + 2.5, .13, d * .6 + 1.6, { c: b, r: r + 1.45, seg: S, top: false, flat: true, open: true });
    B.slab(F, 0, gf - .15, 0, w, H - gf + .15, d, { c: a, r: r, seg: S, tile: 0, side: 1, top: false });
    for (e = 0; e < fl; e++) { B.slab(F, 0, gf + e * 3.25 + 2.58, .8, w + 1.6, .22, d * .74, { c: 0xffffff, r: r + .8, seg: S, bot: true }); B.slab(F, 0, gf + e * 3.25 + .3, .12, w + .24, .2, d * .74, { c: b, r: r + .12, seg: S, top: false, open: true }); }
    B.slab(F, 0, H, .3, w + .6, 1, d + .3, { c: 0xffffff, r: r + .3, seg: S, topC: 0xe8dcd8 }); var z = -r; B.drum(F, 0, H + 1, z, r * .6, r * .6, .5, 16, b); B.drum(F, 0, H + 1.5, z, r * .46, r * .46, 2.4, 16, INK.glass, 0, 6.2831853, 1.2); for (e = 0; e < 8; e++) { A = e * .7854; B.drum(F, r * .48 * Math.sin(A), H + 1.5, z + r * .48 * Math.cos(A), .13, .13, 2.4, 5, 0xffffff); } B.drum(F, 0, H + 3.9, z, r * .6, r * .5, .4, 16, 0xffffff); G.drum(F, 0, H + 3.8, z, r * .63, r * .63, .12, 16, b); B.drum(F, 0, H + 4.3, z, r * .4, r * .1, 1.8, 14, a); B.drum(F, 0, H + 6, z, .2, .06, 4.4, 6, 0xffffff); B.ball(F, 0, H + 10.4, z, .34, .34, .34, 0xffd23c, 6, 4); return H + 8;
  }
  function podium(B, G, F, w, d, seed, a, b, back) { B.slab(F, 0, -3, 2, w + 4, 7.4, d + 4, { c: 0xfff6ee, r: 2.6, br: 1, topC: 0xf0dcd4 }); if (!back) { shopRow(B, F, w - 1, 4, 2.04, seed); awning(B, F, -w * .26, w * .34, 3.1, 1.8 + 2, b); } B.slab(F, 0, 4.4, 2.5, w + 5, .4, d + 5, { c: 0xffffff, r: 3.1, br: 1.4, bot: true, topC: 0xe6d4cc }); G.slab(F, 0, 4.55, 2.55, w + 5.1, .1, d * .6, { c: b, r: 3.15, top: false, flat: true, open: true }); if (!back) for (var s = -1; s <= 1; s += 2) { planter(B, function (x, y, z) { return F(x, y + 4.8, z); }, s * w * .34, 1.7, 3); } }
  function condo(F, w, d, fl, pair, seed, B, G, back) {
    var a = INK[pair[0]], b = INK[pair[1]], y0 = 4.8, fh = 3.25, H = y0 + fl * fh, e, s, kind = seed % 4; podium(B, G, F, w, d, seed, a, b, back);
    if (kind === 0) { /* Wellenturm: runde Ecken, umlaufende Balkone, Farbe läuft nach oben aus */
      B.slab(F, 0, y0, 0, w, H - y0, d, { c: 0xffffff, r: 3.6, br: 2, seg: 3, tile: 2, top: false });
      for (e = 0; e < fl; e++) { var c = mixHex(a, b, e / fl); B.slab(F, 0, y0 + e * fh - .1, 1.3, w + 2.6, .22, d + 2.6, { c: 0xffffff, r: 4.9, br: 3.2, seg: 3, bot: true, top: false }); B.slab(F, 0, y0 + e * fh + .12, 1.3, w + 2.6, .86, d + 2.6, { c: e % 4 === 3 ? 0xffffff : c, r: 4.9, br: 3.2, seg: 3, top: false }); }
      B.slab(F, 0, H, 1.3, w + 2.6, .5, d + 2.6, { c: 0xffffff, r: 4.9, br: 3.2, seg: 3, bot: true }); B.slab(F, 0, H + .5, -2, w * .6, 3.4, d * .6, { c: b, r: 2.6, br: 2, seg: 3, tile: 0 }); B.slab(F, 0, H + 3.9, -1.2, w * .68, .36, d * .7, { c: 0xffffff, r: 3, br: 2, seg: 3 }); G.slab(F, 0, H + .2, 1.36, w + 2.7, .16, d + 2.7, { c: b, r: 5, br: 3.2, seg: 3, top: false, flat: true }); B.box(F, w * .14, H + 4.2, -d * .3, .22, 8, .22, 0xffffff); H += 4;
    } else if (kind === 1) { /* Terrassenhotel: drei Stufen mit Grün und farbigen Flossen */
      var y = y0, W = w, D = d, z = 0; for (s = 0; s < 3; s++) { var n = Math.max(2, Math.round(fl * [.45, .33, .22][s])), h = n * fh; B.box(F, 0, y, z, W, h, D, s === 1 ? 0xfff6ee : 0xffffff, 2, 1, 1, true); for (e = 0; e < n; e++) { B.box(F, 0, y + e * fh - .1, z + 1.1, W * .96, .2, 1.1, 0xffffff); B.box(F, 0, y + e * fh + .1, z + 1.1, W * .96, .8, .1, mixHex(a, 0xffffff, .25 + .25 * s)); }
        var k = Math.max(2, Math.round(W / 6)); for (e = 0; e <= k; e++) B.box(F, -W / 2 + W * e / k, y, z + 1.4, .42, h + .9, 1.5, e === 0 || e === k ? b : 0xffffff); y += h; B.box(F, 0, y, z + 1.2, W + .6, .36, D + 1.4, 0xffffff); if (s < 2) { for (e = -1; e <= 1; e++) B.ball(F, e * W * .3, y + .7, z - .4, W * .15, .75, .7, e ? 0x3f9a44 : 0x58b548, 7, 4); } G.box(F, 0, y + .1, z + 1.26, W + .6, .12, .06, b); W *= .74; D *= .82; z -= 2.8; }
      B.box(F, 0, y, z - 1, W * .5, 4.4, D * .5, a, null, null, 1, true); B.box(F, 0, y + 4.4, z - .8, W * .3, 2, D * .3, 0xffffff, null, null, 1, true); B.drum(F, 0, y + 6.4, z - D * .2, .22, .05, 7, 6, 0xffffff); H = y + 5;
    } else if (kind === 2) { /* Rundturm mit Ringbalkonen und Aussichtsteller */
      var r = Math.min(w, d) * .5, O = { r: r, br: r, seg: 5 }; function disk(y, R, h, c, o) { B.slab(F, 0, y, R - d / 2, R * 2, h, R * 2, Object.assign({ c: c, r: R, br: R, seg: 5 }, o || {})); } disk(y0, r, H - y0, 0xffffff, { tile: 2, top: false });
      for (e = 0; e < fl; e++) { disk(y0 + e * fh - .1, r + 1.3, .2, 0xffffff, { bot: true, top: false }); disk(y0 + e * fh + .1, r + 1.3, .86, e % 3 === 2 ? b : mixHex(a, 0xffffff, .55 * e / fl), { top: false }); } disk(H, r + .3, 1, 0xffffff); disk(H + 1, r * .5, 2.6, a, { top: false }); disk(H + 3.6, r * 1.12, .4, 0xffffff, { bot: true }); disk(H + 4, r * 1.08, 1.7, INK.glass, { b: 1.2, top: false }); disk(H + 5.7, r * 1.18, .5, 0xffffff, { bot: true }); G.slab(F, 0, H + 5.8, r * 1.2 - d / 2, r * 2.4, .16, r * 2.4, { c: b, r: r * 1.2, br: r * 1.2, seg: 5, top: false, flat: true }); B.drum(F, 0, H + 6.2, -d / 2, .4, .08, 11, 7, 0xffffff); H += 6;
    } else { /* Rasterturm mit durchgehenden Farbflossen und Zwillingskrone */
      B.box(F, 0, y0, 0, w, H - y0, d, 0xffffff, 1, 1, 1, true); k = Math.max(3, Math.round(w / 4)); for (e = 0; e <= k; e++) B.box(F, -w / 2 + w * e / k, y0, .7, .5, H - y0 + (e % 2 ? 1 : 2.4), .8, e % 2 ? 0xffffff : a); for (e = 2; e < fl; e += 3) { B.box(F, 0, y0 + e * fh - .3, .5, w, .5, .6, b); }
      B.box(F, -w * .3, H, -d * .1, w * .26, 6, d * .7, a, 3, 3, 1, true); B.box(F, w * .3, H, -d * .1, w * .26, 6, d * .7, a, 3, 3, 1, true); B.box(F, 0, H + 3.6, -d * .2, w * .4, 1, d * .4, 0xffffff, null, null, 1, true); [-1, 1].forEach(function (s) { B.box(F, s * w * .3, H + 6, 0, w * .3, .5, d * .8, 0xffffff); G.box(F, s * w * .3, H + 6.1, .05, w * .3, .14, .06, b); B.box(F, s * w * .3, H + 6.5, -d * .4, .2, 5, .2, 0xffffff); }); H += 6;
    }
    return H;
  }
  function shop(F, w, d, pair, seed, B, G) { /* Kiosk mit riesiger Dachfigur */
    var a = INK[pair[0]], b = INK[pair[1]], H = 5.6, kind = seed % 4, e; B.box(F, 0, -3, 0, w, 3, d, 0xe9d8d2); B.slab(F, 0, 0, 0, w, H, d, { c: a, r: 1.6 }); B.quad(F(-w / 2 + 1.6, 0, .03), F(w / 2 - 1.6, 0, .03), F(w / 2 - 1.6, 4.4, .03), F(-w / 2 + 1.6, 4.4, .03), 0xffffff, [.9, .72], 4 + [6, 0, 1, 7][kind]); awning(B, F, 0, w * .84, 3.1, 1.9, b); B.slab(F, 0, H, .5, w + 1, .4, d + 1, { c: 0xffffff, r: 2.1, bot: true }); G.slab(F, 0, H + .12, .55, w + 1.1, .12, d, { c: b, r: 2.15, top: false, flat: true, open: true }); planter(B, F, -w * .36, 2.6, 2); planter(B, F, w * .36, 2.6, 2);
    var y = H + .4, z = -d * .4;
    if (kind === 0) { /* Eistüte */ B.drum(F, 0, y, z, .15, 1.9, 4.2, 12, 0xe0a058); B.drum(F, 0, y + 4, z, 2, 2.05, .4, 12, 0xc88440); B.ball(F, -.85, y + 5.2, z + .3, 1.35, 1.3, 1.35, 0xff8fb8, 10, 7); B.ball(F, .9, y + 5.2, z + .1, 1.35, 1.3, 1.35, 0xfff3d8, 10, 7); B.ball(F, 0, y + 6.7, z, 1.35, 1.3, 1.35, 0x9fe3cf, 10, 7); B.ball(F, 0, y + 8.2, z, .42, .42, .42, 0xff3a4a, 7, 5); }
    if (kind === 1) { /* Kassette */ B.box(F, 0, y + .3, z, 8, 5, .9, 0x2a2f45, null, null, 1.3, true); B.box(F, 0, y + 1.9, z + .06, 7, 3, .1, 0xff5fa0); B.box(F, 0, y + 2.2, z + .12, 4.6, 1.5, .1, 0xfff6ee); [-1.3, 1.3].forEach(function (x) { B.disc(F, x, y + 2.95, z + .16, .55, 0x2a2f45, 12, 1.2); B.disc(F, x, y + 2.95, z + .2, .26, 0xffffff, 8); }); for (e = 0; e < 3; e++) B.box(F, 0, y + 4 + e * .28, z + .12, 6.4, .12, .06, [0xffd23c, 0x38d0d8, 0xffffff][e]); B.box(F, 0, y + .3, z + .2, 4.6, 1, .4, 0x444a68); }
    if (kind === 2) { /* Cocktailglas */ B.drum(F, 0, y, z, 1.4, 1.2, .3, 14, 0xffffff); B.drum(F, 0, y + .3, z, .16, .16, 2.4, 8, 0xffffff); B.drum(F, 0, y + 2.7, z, .2, 2.3, 2.6, 16, 0xff9a4a); B.drum(F, 0, y + 5.3, z, 2.3, 2.45, .2, 16, 0xffffff); B.tube(F, [[-.6, y + 3.4, z], [1.4, y + 7.4, z], [2.4, y + 7.7, z]], .16, 0xff5fa0, 7); B.ring(F, -1.9, y + 5.9, z, 1.05, .3, 0xffb020, 14, 6); B.disc(F, -1.9, y + 5.9, z + .02, .95, 0xffe08a, 12); B.ball(F, .5, y + 5.6, z + .4, .4, .4, .4, 0xff3a4a, 7, 5); }
    if (kind === 3) { /* Donut */ B.box(F, 0, y, z, 1, 1.4, .6, 0xffffff); B.ring(F, 0, y + 4, z, 2.1, 1.05, 0xe0a058, 18, 8); B.ring(F, 0, y + 4, z + .25, 2.1, .94, 0xff8fb8, 18, 8); var R = rng(seed); for (e = 0; e < 22; e++) { var A = R() * 6.28, rr = 1.6 + R() * 1; B.ball(F, Math.sin(A) * rr, y + 4 + Math.cos(A) * rr, z + 1.12, .17, .09, .09, [0xffd23c, 0x38d0d8, 0xffffff, 0x7a4fe0][e % 4], 4, 3); } }
    return H + 8;
  }

  /* ---------- Palmen ---------- */
  function frondTex(cv) {
    return cv(256, 512, function (x) { x.clearRect(0, 0, 256, 512); var r = rng(17);
      /* links der Wedel (Spitze oben), rechter Streifen Rinde */
      for (var pass = 0; pass < 3; pass++) for (var i = 0; i < 74; i++) { var v = i / 73, y = 500 - v * 470, len = 92 * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + v * .86)), .62) * (.86 + r() * .2); [-1, 1].forEach(function (s) { var up = 26 + 54 * v, X = 100, w = pass === 2 ? 1.3 : 4.6 - pass * 1.6; x.strokeStyle = pass === 0 ? "#12582c" : pass === 1 ? (v > .5 ? "#3fae44" : "#2a8f3e") : "#c8f2a0"; if (pass === 2 && i % 2) return; x.lineWidth = w; x.lineCap = "round"; x.beginPath(); x.moveTo(X, y); x.quadraticCurveTo(X + s * len * .55, y - up * .2 - pass * 2, X + s * len, y + 8 - up * .35 - pass * 2.4); x.stroke(); }); }
      x.strokeStyle = "#d9d68a"; x.lineWidth = 5; x.beginPath(); x.moveTo(100, 511); x.lineTo(100, 26); x.stroke();
      x.fillStyle = "#c08a6c"; x.fillRect(204, 0, 52, 512); for (i = 0; i < 64; i++) { x.fillStyle = i % 2 ? "#a06c55" : "#d8a686"; x.fillRect(204, i * 8, 52, 3.4); x.fillStyle = "#7a4a3c60"; x.fillRect(204, i * 8 + 5, 52, 1.6); } });
  }
  function palmGeo(kind, far) { /* far: vereinfachte Fassung für die Ferne */
    var p = [], n = [], u = [], c = [], f = [], r = rng(90 + kind), H = [15.5, 10.5, 8.2][kind], bend = [.35, 4.6, 2.3][kind], base = [.34, .3, .26][kind], tip = [.2, .17, .16][kind], i, j;
    function v(a, b, uv, l) { p.push(a[0], a[1], a[2]); n.push(b[0], b[1], b[2]); u.push(uv[0], uv[1]); c.push(l, l, l); return p.length / 3 - 1; }
    function mid(t) { return [bend * (kind === 1 ? Math.pow(t, .62) * .9 + .1 * t : t * t), H * (kind === 1 ? Math.pow(t, 1.28) : t), 0]; }
    var rings = far ? 3 : kind === 1 ? 9 : 6, sides = far ? 3 : 6; for (i = 0; i <= rings; i++) { var t = i / rings, m = mid(t), w = (base + (tip - base) * Math.pow(t, .5)) * (i ? 1 : 1.5); for (j = 0; j <= sides; j++) { var a = j / sides * 6.2831853, s = Math.sin(a), k = Math.cos(a); v([m[0] + w * k, m[1] - (i ? 0 : .8), w * s], [k, .15, s], [.82 + .16 * (j / sides), t * H / 7], 1); if (i < rings && j < sides) { var o = i * (sides + 1) + j; f.push(o, o + sides + 1, o + 1, o + 1, o + sides + 1, o + sides + 2); } } }
    var top = mid(1), count = (far ? [11, 8, 8] : [21, 14, 12])[kind], len0 = [3.1, 4.5, 3.9][kind];
    for (i = 0; i < count; i++) {
      var ring = kind === 0 ? i % 3 : i % 2, az = i * 2.39996 + r() * .3, rise = kind === 0 ? [.95, .25, -.65][ring] : [.62, .12][ring], L = len0 * (.86 + r() * .28), droop = (kind === 0 ? .9 : 1.45) + r() * .35, half = (kind === 0 ? .78 : .92) * (far ? 1.35 : 1), cx = Math.cos(az), cz = Math.sin(az), seg = far ? 2 : 4, first = p.length / 3;
      for (j = 0; j <= seg; j++) { t = j / seg; var ang = rise + .32 - droop * t * t * 1.15, x = 0, y = 0, e; for (e = 0; e < j; e++) { var q = rise + .32 - droop * Math.pow((e + .5) / seg, 2) * 1.15; x += Math.cos(q) * L / seg; y += Math.sin(q) * L / seg; } var hw = half * (j === 0 ? .55 : 1), sag = .30 * half, l = .8 + .34 * t + (ring ? 0 : .12), ny = Math.cos(ang), nh = -Math.sin(ang);
        [-1, 0, 1].forEach(function (sd) { v([top[0] + cx * x - cz * hw * sd, top[1] + y - Math.abs(sd) * sag, cz * x + cx * hw * sd], [cx * nh * .5 - cz * sd * .3, ny * .7 + .5, cz * nh * .5 + cx * sd * .3], [.39 + sd * .37, .02 + .95 * t], l); });
        if (j < seg) { o = first + j * 3; f.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); } }
    }
    if (kind && !far) for (i = 0; i < 5; i++) { a = i * 1.26; var q0 = [top[0] + .3 * Math.cos(a), top[1] - .3, .3 * Math.sin(a)], b0 = p.length / 3; [[0, .2, 0], [.19, 0, 0], [0, 0, .19], [-.19, 0, 0], [0, 0, -.19], [0, -.2, 0]].forEach(function (d) { v([q0[0] + d[0], q0[1] + d[1], q0[2] + d[2]], [d[0] * 5, d[1] * 5, d[2] * 5], [.9, .1], .8); }); [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]].forEach(function (d) { f.push(b0 + d[0], b0 + d[1], b0 + d[2]); }); }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(f); return g;
  }

  /* ---------- Zerstörbare Kleinteile ---------- */
  function prop(i, bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    if (i === 0) return merge([bx(.12, 1, .5, -.62, .5, 0, 0xd9a066), bx(.12, 1, .5, .62, .5, 0, 0xd9a066), bx(1.4, .1, .1, 0, .6, .12, 0xd9a066), tint(new T.SphereGeometry(1, 8, 6).scale(.27, 1.12, .07).translate(-.3, 1.15, 0), 0xff5fa0), tint(new T.SphereGeometry(1, 8, 6).scale(.27, 1.2, .07).translate(.3, 1.2, .1), 0x38d0d8)]);
    if (i === 1) return merge([bx(.95, 1.75, .8, 0, .88, 0, 0xff4f86), bx(.72, .95, .84, 0, 1.1, 0, 0xfff3d8), bx(.5, .2, .86, 0, .38, 0, 0x2a2f45), bx(.98, .16, .83, 0, 1.68, 0, 0xffd23c)]);
    if (i === 2) return merge([bx(.7, .1, 1.5, 0, .36, .1, 0xffffff), bx(.7, .1, .8, 0, .62, -.82, 0x38d0d8), bx(.08, .36, .08, -.3, .18, .6, 0xfff3d8), bx(.08, .36, .08, .3, .18, .6, 0xfff3d8), bx(.08, .36, .08, -.3, .18, -.5, 0xfff3d8), bx(.08, .36, .08, .3, .18, -.5, 0xfff3d8)]);
    return merge([cyl(.11, .15, 1.05, 8, 0xffffff, 0, .52, 0), cyl(.13, .13, .2, 8, 0xff5fa0, 0, .72, 0), tint(new T.SphereGeometry(.2, 8, 6).translate(0, 1.2, 0), 0xffe49a)]);
  }
  function parasols(k, put, open, split) { /* Sonnenschirme auf der Promenade und am Strandweg */
    for (var i = 0; i < k.N; i += 11) { var q = k.P[i]; if (q.via || q.hwy > .1 || split(i) || Math.abs(q.k) > .012) continue; var s = q.town ? (i % 22 ? 1 : -1) : -1; if (open(i, s)) continue; if (i > k.at(13.1) && i < k.at(13.6) || !q.town && i < k.at(19) && i % 33 === 0) put(i, s * (q.hw + 1.7), 6); }
  }

  /* ================= Oberflächenrelief (PBR) =================
     Zu jeder gemalten Textur entsteht aus einem Höhenbild eine Normalen- und eine Rauheitskarte:
     Fugen, Fensterlaibungen und Bohlen fangen dadurch wirklich Licht, Glas und Fliesen glänzen, Putz und Sand bleiben matt. */
  function coarse() { try { return matchMedia("(pointer:coarse)").matches; } catch (e) { return false; } }
  function relief(cv, w, h, strength, draw, rough, wrap) {
    // Die Höhenmaske wird nur ausgelesen. Keine Synchronisation mit dem
    // laufenden 3D-Aufbau für dieses temporäre Canvas erzwingen.
    var src = document.createElement("canvas"); src.width = w; src.height = h;
    var x = src.getContext("2d", { willReadFrequently: true }); draw(x, w, h);
    var im = x.getImageData(0, 0, w, h), a = im && im.data; if (!a || a.length !== w * h * 4) return null;
    var H = new Float32Array(w * h), i, X, Y; for (i = 0; i < H.length; i++) H[i] = a[i * 4];
    function make(f) { return cv(w, h, function (c) { var o = c.createImageData(w, h); f(o.data); c.putImageData(o, 0, 0); }); }
    var n = make(function (d) { for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) { var l = Y * w + (X ? X - 1 : wrap ? w - 1 : 0), r = Y * w + (X < w - 1 ? X + 1 : wrap ? 0 : X), u = (Y ? Y - 1 : wrap ? h - 1 : 0) * w + X, b = (Y < h - 1 ? Y + 1 : wrap ? 0 : Y) * w + X, sx = (H[l] - H[r]) / 255 * strength, sy = (H[b] - H[u]) / 255 * strength, q = 127 / Math.sqrt(1 + sx * sx + sy * sy); i = (Y * w + X) * 4; d[i] = 128 + sx * q; d[i + 1] = 128 + sy * q; d[i + 2] = 128 + q; d[i + 3] = 255; } });
    var g = make(function (d) { for (i = 0; i < H.length; i++) { d[i * 4 + 1] = rough(H[i], i) * 255; d[i * 4 + 3] = 255; } });
    return [n, g];
  }
  function dress(m, maps, tex, scale, rep) { if (!maps) return m; var t = maps.map(function (c) { var q = tex(c, rep || 1, rep || 1); q.colorSpace = ""; q.anisotropy = 4; return q; }); m.normalMap = t[0]; m.normalScale.setScalar(scale); if (m.isMeshStandardMaterial) { m.roughnessMap = t[1]; m.roughness = 1; } return m; }
  function grit(x, w, h, n, a, r) { for (var i = 0; i < n; i++) { x.fillStyle = r() < .5 ? "rgba(0,0,0," + a + ")" : "rgba(255,255,255," + a + ")"; x.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.8); } }
  var RELIEF = {
    walk: [256, 256, 3.2, function (x, w, h) { x.fillStyle = "#303030"; x.fillRect(0, 0, w, h); var r = rng(4); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = 150 + Math.round(r() * 26); [[2, 120], [4, v]].forEach(function (e) { x.fillStyle = "rgb(" + e[1] + "," + e[1] + "," + e[1] + ")"; x.fillRect(i * 64 + e[0], j * 64 + e[0], 64 - e[0] * 2, 64 - e[0] * 2); }); } grit(x, w, h, 5200, .10, r); }, function (h) { return h < 90 ? .95 : .62; }, .8],
    rail: [128, 256, 2, function (x, w, h) { var r = rng(9); x.fillStyle = "#909090"; x.fillRect(0, 0, w, h); x.fillStyle = "#c8c8c8"; x.fillRect(54, 0, 32, h); x.fillStyle = "#202020"; x.fillRect(0, 0, w, 3); x.fillRect(0, 128, w, 3); grit(x, w, h, 3600, .09, r); }, function (h) { return .48; }, .55],
    tiles: [256, 256, 3.4, function (x, w, h) { x.fillStyle = "#484848"; x.fillRect(0, 0, w, h); var r = rng(5); for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { var v = 168 + Math.round(r() * 30); [[1, 120], [2, v]].forEach(function (e) { x.fillStyle = "rgb(" + e[1] + "," + e[1] + "," + e[1] + ")"; x.fillRect(i * 32 + e[0], j * 32 + e[0], 32 - e[0] * 2, 32 - e[0] * 2); }); } grit(x, w, h, 900, .05, r); }, function (h) { return h < 110 ? .9 : .22; }, .7],
    planks: [256, 512, 4.2, function (x, w, h) { var r = rng(8); for (var j = 0; j < 32; j++) { var v = 128 + Math.round(r() * 60); x.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; x.fillRect(0, j * 16, w, 16); for (var i = 0; i < 26; i++) { x.fillStyle = r() < .5 ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.12)"; x.fillRect(r() * w, j * 16 + 2 + r() * 12, 30 + r() * 90, 1); } x.fillStyle = "#181818"; x.fillRect(0, j * 16, w, 2); x.fillStyle = "#101010"; [22, 128, 234].forEach(function (p) { x.fillRect(p, j * 16 + 7, 3, 3); }); } }, function (h) { return h < 60 ? .95 : .58; }, .9],
    sand: [256, 256, 2.6, function (x, w, h) { var im = x.createImageData(w, h); if (!im.data || im.data.length !== w * h * 4) return; for (var i = 0; i < w * h; i++) { var u = i % w / w * 6.2831853, v = Math.floor(i / w) / h * 6.2831853, a = 128 + 26 * Math.sin(u * 7 + 2.2 * Math.sin(v * 2) + 1.1 * Math.sin(u * 3 + v)) + 18 * Math.sin(v * 11 + u * 3 + 1.6 * Math.sin(u * 2)) + 12 * Math.sin(u * 19 - v * 13); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = a; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); grit(x, w, h, 9000, .16, rng(3)); }, function () { return .95; }, .6]
  };
  function pbr(m, kind, cv, tex) { if (coarse() && kind === "sand") return m; var k = RELIEF[kind]; return dress(m, relief(cv, k[0], k[1], k[2], k[3], k[4], true), tex, k[5]); }
  /* Höhenbild des Fassadenbogens, halb so groß wie die Farbe. Alles unter 70 ist Glas und wird glatt. */
  function facadeRelief(cv) {
    return relief(cv, AW / 2, AH / 2, 3.4, function (x) {
      x.scale(.5, .5); var i, f, s, j, r = rng(12); function box(v, a, b, w, h) { x.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; x.fillRect(a, b, w, h); }
      box(150, 0, 0, AW, AH); for (i = 0; i < 15000; i++) { x.fillStyle = r() < .5 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.08)"; x.fillRect(r() * AW, r() * 512, 2 + r() * 5, 2 + r() * 4); }
      function win(a, b, w, h, n) { box(104, a - 7, b - 7, w + 14, h + 12); box(176, a - 3, b - 2, w + 6, h + 5); var u = (w - (n - 1) * 5) / n; for (var m = 0; m < n; m++) box(40, a + m * (u + 5), b, u, h); box(232, a - 10, b + h + 3, w + 20, 7); }
      for (f = 0; f < 4; f++) for (i = 0; i < 4; i++) { var y = f * 128; for (s = 0; s < 4; s++) { var X = s * 512 + i * 128;
        if (s === 0) { box(110, X, y + 116, 128, 3); box(110, X, y + 123, 128, 3); win(X + 13, y + 32, 102, 60, 3); }
        if (s === 1) { box(110, X + 4, y, 3, 128); box(110, X + 121, y, 3, 128); win(X + 30, y + 24, 68, 78, 2); for (j = 0; j < 11; j++) box(214, X + 21 + j * 8.6, y + 72, 3, 36); box(240, X + 18, y + 70, 94, 5); box(240, X + 18, y + 106, 94, 5); }
        if (s === 2) { box(40, X + 6, y + 8, 54, 120); box(40, X + 66, y + 8, 50, 120); box(190, X + 60, y + 4, 5, 124); box(230, X + 119, y, 9, 128); }
        if (s === 3) { box(112, X, y + 124, 128, 4); if (i === 0) for (j = 0; j < 5; j++) box(112, X + 22 + j * 18, y, 4, 128); if (i === 1 || i === 2) win(X + 40, y + 34, 48, 50, 1); if (i === 3) { box(100, X + 46, y, 36, 128); for (j = 0; j < 8; j++) for (var g = 0; g < 2; g++) box(60, X + 49 + g * 16, y + j * 16 + 1, 14, 14); } } } }
      for (f = 0; f < 8; f++) { var a = f % 4 * 512, b = 512 + (f >> 2) * 256; box(190, a, b + 6, 512, 70); box(110, a, b + 76, 512, 8); box(40, a + 14, b + 92, 480, 160); [12, 118, 226, 332, 370, 432, 492].forEach(function (p) { box(200, a + p, b + 90, 6, 160); }); box(210, a + 12, b + 238, 326, 6); }
      box(150, 0, 1024, AW, 1024);
      for (f = 0; f < 4; f++) for (i = 0; i < 8; i++) { var cx = f * 512 + i * 64 + 32, cy = 2112; x.strokeStyle = "#e8e8e8"; x.lineWidth = 8; x.save(); x.beginPath(); x.rect(f * 512, 2048, 512, 128); x.clip(); x.beginPath(); if (f === 0) for (j = 0; j < 3; j++) { x.moveTo(cx - 32, cy + 34 - j * 26); x.lineTo(cx, cy + 4 - j * 26); x.lineTo(cx + 32, cy + 34 - j * 26); } if (f === 1) for (j = 0; j < 7; j++) { x.moveTo(cx, cy + 44); x.lineTo(cx + Math.cos(Math.PI * j / 6) * 30, cy + 44 - Math.sin(Math.PI * j / 6) * 84); } if (f === 2) for (j = 0; j < 3; j++) { x.moveTo(cx - 32, cy + 30 - j * 28); x.quadraticCurveTo(cx - 16, cy + 6 - j * 28, cx, cy + 30 - j * 28); x.quadraticCurveTo(cx + 16, cy + 54 - j * 28, cx + 32, cy + 30 - j * 28); } if (f === 3) { x.moveTo(cx, cy - 42); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 42); x.lineTo(cx - 26, cy); x.closePath(); } x.stroke(); x.restore(); }
    }, function (h) { return h < 72 ? .1 : h > 185 ? .5 : .84; }, false);
  }

  /* ================= Sonne mit echten Schlagschatten =================
     Die Kulisse steht still, die Sonne wechselt nur einmal pro Runde. Deshalb genügt je Stimmung eine große Tiefenkarte,
     die einmal gezeichnet und danach nur noch abgefragt wird (keine zweite Szene pro Bild).
     Beim Rundenwechsel blenden zwei Karten ineinander. Dazu ziehen weiche Wolkenschatten über Land und Straße. */
  var CASTDEG = [47, 24, 19];   /* Schattenwinkel: abends etwas steiler als die sichtbare Sonne, sonst läge die ganze Stadt im Dunkeln */
  function Sunlight(R, group, opt) { /* opt (muenster.js): eigene Schattenrichtung je Stimmung, Ausschnitt und Ebene für unsichtbare Schattengeber */
    var small = false; try { small = matchMedia("(pointer:coarse)").matches; } catch (e) {}
    var size = small || R.capabilities.maxTextureSize < 8192 ? 2048 : 4096, slots = [null, null], held = [-1, -1], casters = [], self = this;
    var U = this.U = { ndSA: { value: null }, ndSB: { value: null }, ndMA: { value: new T.Matrix4() }, ndMB: { value: new T.Matrix4() }, ndSP: { value: new T.Vector4(0, 1 / size, 0, 0) }, ndSun: { value: new T.Vector3(0, 1, 0) }, ndCloud: { value: null }, ndSkA: { value: null }, ndSkB: { value: null }, ndExp: { value: new T.Vector4(1, .85, .5, 0) }, ndAmb: { value: new T.Color(1, 1, 1) } };
    group.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && o.userData.cast) casters.push(o); });
    var depthM = new T.MeshBasicMaterial({ side: T.DoubleSide }), stage = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2); stage.overrideMaterial = depthM; stage.children = casters; depthM.colorWrite = false; if (opt && opt.layer) cam.layers.enable(opt.layer);
    function target() { var t = new T.WebGLRenderTarget(size, size, { format: 1028 /* Red */, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); t.depthTexture = new T.DepthTexture(size, size, 1012 /* 16 Bit */); t.depthTexture.compareFunction = 515 /* LessEqual */; t.depthTexture.minFilter = t.depthTexture.magFilter = T.LinearFilter; return t; }
    function bake(p) {
      var s = p % 2; if (held[s] === p) return; held[s] = p; if (!slots[s]) slots[s] = target();
      var d = opt ? opt.dir(p) : sunAt(CASTDEG[p]), D = new T.Vector3(d[0], d[1], d[2]), mid = opt ? new T.Vector3(opt.mid[0], opt.mid[1], opt.mid[2]) : new T.Vector3(270, 20, 480), lo = opt ? opt.lo : [-760, -3, -190], hi = opt ? opt.hi : [1300, 124, 1190]; cam.position.copy(mid).addScaledVector(D, 1500); cam.up.set(0, 1, 0); cam.lookAt(mid); cam.updateMatrixWorld(); var inv = cam.matrixWorld.clone().invert(), b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], v = new T.Vector3();
      for (var i = 0; i < 8; i++) { v.set(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]).applyMatrix4(inv); b[0] = Math.min(b[0], v.x); b[1] = Math.max(b[1], v.x); b[2] = Math.min(b[2], v.y); b[3] = Math.max(b[3], v.y); b[4] = Math.min(b[4], -v.z); b[5] = Math.max(b[5], -v.z); }
      cam.left = b[0]; cam.right = b[1]; cam.bottom = b[2]; cam.top = b[3]; cam.near = b[4] - 5; cam.far = b[5] + 5; cam.updateProjectionMatrix();
      var old = R.getRenderTarget(), info = R.info.autoReset; R.setRenderTarget(slots[s]); R.clear(); R.render(stage, cam); R.setRenderTarget(old); R.info.autoReset = info;
      var M = (s ? U.ndMB : U.ndMA).value; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    }
    this.mix = function (a, t) { /* Stimmung a nach a+1, Anteil t */ if (t < .999) bake(a); if (t > .001) bake(a + 1); U.ndSA.value = (slots[0] || slots[1]).depthTexture; U.ndSB.value = (slots[1] || slots[0]).depthTexture; U.ndSP.value.x = a % 2 ? 1 - t : t; };
    this.free = function () { slots.forEach(function (t) { if (t) { t.depthTexture.dispose(); t.dispose(); } }); depthM.dispose(); };
    var VERT = "#include <project_vertex>\n vec4 ndW=vec4(transformed,1.);vec3 ndN=objectNormal;\n#ifdef USE_INSTANCING\n ndW=instanceMatrix*ndW;ndN=mat3(instanceMatrix)*ndN;\n#endif\n vNW=(modelMatrix*ndW).xyz;vNN=normalize(mat3(modelMatrix)*ndN);";
    var FRAG = ["#include <common>", "varying vec3 vNW,vNN;uniform highp sampler2DShadow ndSA,ndSB;uniform mat4 ndMA,ndMB;uniform vec4 ndSP,ndExp;uniform vec3 ndSun,ndAmb;uniform sampler2D ndCloud,ndSkA,ndSkB;",
      "float ndTap(highp sampler2DShadow m,mat4 M,vec3 w){vec3 p=(M*vec4(w,1.)).xyz;if(p.x<.002||p.x>.998||p.y<.002||p.y>.998||p.z>1.)return 1.;p.z-=.00012;float e=ndSP.y*.8;",
      " return .25*(texture(m,p+vec3(e,e*.4,0.))+texture(m,p+vec3(-e*.4,e,0.))+texture(m,p+vec3(-e,-e*.4,0.))+texture(m,p+vec3(e*.4,-e,0.)));}",
      "float ndLight(vec3 n){vec3 w=vNW+n*.34;float s=1.;if(ndSP.x<.999)s=ndTap(ndSA,ndMA,w);if(ndSP.x>.001)s=mix(s,ndTap(ndSB,ndMB,w),ndSP.x);",
      " vec2 q=vNW.xz;float c=texture2D(ndCloud,q/1250.+vec2(ndSP.w*.0021,ndSP.w*.0011)).r*.72+texture2D(ndCloud,q/390.+vec2(ndSP.w*.0043,-ndSP.w*.0015)).r*.28;",
      " return s*(1.-ndSP.z*smoothstep(.50,.66,c));}",
      "vec3 ndSky(sampler2D m,vec3 d){return texture2D(m,vec2(fract(atan(d.z,-d.x)*.15915494),1.-acos(clamp(d.y,-1.,1.))*.31830989)).rgb;}"].join("\n");
    var seen = new Set();
    function patch(mesh, m) {
      if (!m || seen.has(m) || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial)) return; seen.add(m);
      var old = m.onBeforeCompile, oldKey = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey") ? m.customProgramCacheKey.call(m) : String(old).length + ":" + (mesh.geometry.attributes.ndStreet ? 1 : 0), glass = m.userData.glass ? 1 : 0;
      m.onBeforeCompile = function (s, r) {
        if (old) old.call(m, s, r); Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
        s.vertexShader = "varying vec3 vNW,vNN;\n" + s.vertexShader.replace("#include <project_vertex>", VERT);
        s.fragmentShader = s.fragmentShader.replace("#include <common>", FRAG).replace("#include <lights_fragment_maps>", glass && m.isMeshStandardMaterial ? "#include <lights_fragment_maps>\n iblIrradiance*=.16;radiance*=.55;" : "#include <lights_fragment_maps>").replace("#include <lights_fragment_end>", ["#include <lights_fragment_end>", " vec3 ndG=normalize(vNN);if(!gl_FrontFacing)ndG=-ndG;float ndF=ndLight(ndG);",
          " reflectedLight.directDiffuse*=ndF*ndExp.x;reflectedLight.directSpecular*=ndF*ndExp.x;",
          /* Schattenseiten bekommen das Blau des Himmels, Straßenschluchten werden unten dunkler, sonnenbeschienener Boden hellt von unten auf */
          " reflectedLight.indirectDiffuse*=mix(ndAmb,vec3(1.),ndF)*mix(ndExp.y,1.,smoothstep(-.5,.85,ndG.y+.25));",
          glass ? " reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.83,.72)*ndExp.z*.16*max(0.,-ndG.y*.5+.5)*smoothstep(26.,3.,vNW.y);" : ""].join("\n"));
        if (glass) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", ["{",
          " float gl=smoothstep(.09,.24,sampledDiffuseColor.b-sampledDiffuseColor.r)*step(.6,vMapUv.y);",
          " if(gl>.01){vec2 cell=floor(vMapUv*vec2(64.,40.));vec2 h=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1)))+floor(vNW.xz*.12+vNW.y*.31).x)*43758.5);",
          "  vec3 V=normalize(vNW-cameraPosition),N=normalize(ndG+vec3(h.x-.5,(h.y-.5)*.5,h.y-.5)*.045),Q=reflect(V,N);vec3 up=Q;up.y=abs(Q.y)*.9+.015;",
          "  vec3 sk=mix(ndSky(ndSkA,up),ndSky(ndSkB,up),ndExp.w);sk=mix(sk*vec3(.42,.46,.56),sk,smoothstep(-.10,.04,Q.y+(h.x-.5)*.08));",
          "  float fr=.20+.80*pow(1.-clamp(dot(-V,N),0.,1.),3.);outgoingLight=mix(outgoingLight,sk*1.05,gl*fr);",
          "  float sp=max(0.,dot(Q,ndSun));outgoingLight+=gl*ndF*vec3(1.,.86,.62)*(pow(sp,900.)*7.+pow(sp,60.)*.35);}", "}", "#include <opaque_fragment>"].join("\n"));
      };
      m.customProgramCacheKey = function () { return "coastSun" + glass + "|" + oldKey; }; m.needsUpdate = true;
    }
    this.cover = function () { group.traverse(function (o) { if (o.isMesh) [].concat(o.material).forEach(function (m) { patch(o, m); }); }); };
  }

  /* ================= Aufbau ================= */
  function scenery(c) {
    var k = c.k, P = k.P, N = k.N, hgt = c.hgt, R = rng(4711), i, j, s, q, PI2 = 6.2831853, night = [], cv = c.cv;
    function V(v) { return k.at(v); }
    function between(i, a, b) { a = V(a); b = V(b); return a <= b ? i >= a && i <= b : i >= a || i <= b; }
    var day = c.tex(atlas(cv, false), 1, 1), lit = c.tex(atlas(cv, true), 1, 1); day.anisotropy = 8;
    var houseM = coarse() ? new T.MeshLambertMaterial({ map: day, vertexColors: true, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0 }) : dress(new T.MeshStandardMaterial({ map: day, vertexColors: true, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0, metalness: 0, roughness: .85 }), facadeRelief(cv), function (a) { return c.tex(a, 1, 1); }, .85); houseM.userData.glass = true;
    var plainM = new T.MeshLambertMaterial({ vertexColors: true });
    var glowM = new T.MeshBasicMaterial({ vertexColors: true });
    /* freier Platz: kein Fahrbahnrand, keine Abkürzung näher als r */
    function clear(x, z, r) {
      for (var i = 0; i < N; i += 2) { var q = P[i], dx = q.p.x - x, dz = q.p.z - z, w = q.wall + r; if (dx * dx + dz * dz < w * w) return false; }
      for (var a = 0; a < c.cuts.length; a++) for (i = 0; i <= c.cuts[a].N; i += 2) { q = c.cuts[a].P[i].p; dx = q.x - x; dz = q.z - z; w = 7.8 + r; if (dx * dx + dz * dz < w * w) return false; }
      return true;
    }
    function rib(i0, i1, fn, mat, vs) { /* Band entlang der Strecke mit festen Höhen: fn → [[Abstand, Höhe, u], …] */
      var pos = [], uv = [], idx = [], m = 0; for (var i = i0; i <= i1; i++) { var q = P[(i + N) % N], a = fn(q, i); m = a.length; a.forEach(function (e) { pos.push(q.p.x + q.r.x * e[0], e[1], q.p.z + q.r.z * e[0]); uv.push(e[2], i * k.dl / (vs || 8)); }); }
      for (i = 0; i < i1 - i0; i++) for (var j = 0; j + 1 < m; j++) { var o = i * m + j; idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); } return c.add(c.geo(pos, uv, idx), mat);
    }

    /* ---- Brücken und Hochstraße: helle Unterseite, Pfeiler, Bögen über dem Wasser ---- */
    var conc = new T.MeshLambertMaterial({ color: 0xf0e4dc, side: T.DoubleSide }), piers = [], arcs = new Batch();
    VIADUCT.forEach(function (z, zi) {
      var a = V(z[0]), b = V(z[1]); rib(a, b, function (q) { var w = q.wall + .62, y = q.p.y; return [[-w, y - .15, 0], [-w + .1, y - 1.5, .1], [-w + 2.4, y - 2.1, .2], [w - 2.4, y - 2.1, .8], [w - .1, y - 1.5, .9], [w, y - .15, 1]]; }, conc).userData.cast = true;
      for (i = a + 3; i < b - 2; i += zi ? 9 : 6) {
        q = P[i % N]; [-1, 1].forEach(function (s) {
          var d = s * (q.wall * .62), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y0 = Math.max(-7, hgt(x, z)) - .5, y1 = q.p.y - 1.9; if (y1 - y0 < 1.2) return;
          for (var n = 0; n < N; n += 1) { var o = P[n]; if (Math.abs(n - i) > 30 && o.p.y < q.p.y - 6 && Math.hypot(o.p.x - x, o.p.z - z) < o.wall + 1.6) return; }
          piers.push({ x: x, y: (y0 + y1) / 2, z: z, ry: q.h, sx: zi ? 2.4 : 1.7, sy: y1 - y0, sz: zi ? 2.4 : 1.7 });
        });
        if (zi) { var F = frame(q.p.x, q.p.y - 2.1, q.p.z, q.t.x, q.t.z); arcs.box(F, 0, -.9, .9, q.wall * 1.7, 1, 1.8, 0xf6ebe4); }
      }
    });
    c.inst(new T.CylinderGeometry(.5, .56, 1, 10), new T.MeshLambertMaterial({ color: 0xf3e8e0 }), piers);

    /* ---- Unterführung: Wandbilder mit 90er-Mustern, Deckel bis zur Stadtebene, Lichtlinien ---- */
    var mural = c.tex(cv(1024, 128, function (x, W, H) {
      x.fillStyle = "#38bfc8"; x.fillRect(0, 0, W, H); var r = rng(6), cs = ["#ff5fa0", "#ffd23c", "#ffffff", "#7a4fe0", "#ff8a4a", "#1f5fa8"];
      for (var i = 0; i < 150; i++) { x.fillStyle = x.strokeStyle = cs[i % 6]; x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 6.28); var k = i % 5; if (k === 0) x.fillRect(-20, -4, 40, 8); else if (k === 1) { x.beginPath(); x.moveTo(-15, 12); x.lineTo(0, -15); x.lineTo(15, 12); x.closePath(); x.fill(); } else if (k === 2) { x.lineWidth = 6; x.beginPath(); for (var j = 0; j < 8; j++) x.lineTo(j * 9 - 32, j % 2 ? 8 : -8); x.stroke(); } else if (k === 3) { x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.stroke(); } else for (j = 0; j < 9; j++) { x.beginPath(); x.arc(j % 3 * 9, (j / 3 | 0) * 9, 2.4, 0, 7); x.fill(); } x.restore(); }
      x.fillStyle = "#fff6ee"; x.fillRect(0, 0, W, 9); x.fillRect(0, H - 6, W, 6); }), 1, 1);
    var muralM = new T.MeshLambertMaterial({ map: mural, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: mural, emissiveIntensity: .12 }), paveM = new T.MeshLambertMaterial({ color: 0xf0d8dc, side: T.DoubleSide });
    var tr = [N, 0]; for (i = V(3.9); i < V(5.6); i++) if (P[i].p.y < GROUND - .5) { tr[0] = Math.min(tr[0], i); tr[1] = Math.max(tr[1], i); }
    [-1, 1].forEach(function (s) {
      var wall = rib(tr[0], tr[1], function (q) { var d = s * (q.wall + 5.7); return [[d, q.p.y - .4, 0], [d, GROUND + 1, 1]]; }, muralM, 1), uv = wall.geometry.attributes.uv; for (i = 0; i < uv.count; i++) { var row = tr[0] + (i >> 1), h = GROUND + 1.4 - P[row].p.y; uv.setXY(i, row * k.dl / 46, i % 2 ? 1 : 1 - Math.min(1, h / 7)); }
      rib(tr[0] - 1, tr[1] + 1, function (q) { var d = q.wall + 5.7; return s > 0 ? [[d, GROUND + 1, 0], [d + .5, GROUND + 1, .1], [d + .55, GROUND + .05, .2], [d + 13, GROUND + .03, 1]] : [[-d - 13, GROUND + .03, 1], [-d - .55, GROUND + .05, .2], [-d - .5, GROUND + 1, .1], [-d, GROUND + 1, 0]]; }, paveM);
    });
    c.addRoof(V(4.36), V(4.62));

    /* ================= Pastellstadt ================= */
    var chunks = Object.create(null), taken = [], occl = 0;
    function chunk(x, z) { var id = Math.floor(x / 170) + ":" + Math.floor(z / 170); return chunks[id] || (chunks[id] = { b: new Batch(), g: new Batch() }); }
    function place(x, z, r, gap) { for (var i = 0; i < taken.length; i++) { var o = taken[i]; if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r + (gap || 0)) return false; } taken.push([x, z, r]); return true; }
    var blockers = []; function shadowOf(x, z, top, r) { blockers.push([x, z, top, r]); }
    function pool(F, x, z, w, d, B) { B.box(F, x, -.3, z + 1.3, w + 2.6, .42, d + 2.6, 0xfff6ee); B.quad(F(x - w / 2, .15, z), F(x + w / 2, .15, z), F(x + w / 2, .15, z - d), F(x - w / 2, .15, z - d), 0x35c6ee, 1.12); B.quad(F(x - w / 2, .16, z), F(x - w * .1, .16, z), F(x + w * .16, .16, z - d), F(x - w / 2, .16, z - d), 0x7fe2fa, 1.1); }
    var lonePalms = [];
    /* ================= Wahrzeichen =================
       Stehen zuerst fest, alles andere weicht ihnen aus. Jedes liegt in der Blickachse einer Geraden oder Kurve. */
    var neonM = new T.MeshBasicMaterial({ vertexColors: true }), NG = 0x2dff92;
    var paintM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -190 }), paint = new Batch();
    function own() { var o = { b: new Batch(), g: new Batch(), n: new Batch() }; o.done = function (name) { [[o.b, houseM], [o.g, glowM], [o.n, neonM]].forEach(function (e, i) { var m = e[0].mesh(e[1]); if (m) { m.name = name; if (i) m.userData.cast = false; c.group.add(m); } }); }; return o; }
    function sign(w, h, tw, th, draw, name) { var t = c.tex(cv(tw, th, function (x) { x.textAlign = "center"; x.textBaseline = "middle"; draw(x, tw, th); }), 1, 1), m = c.add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: false })); m.name = name || "Schild"; signs.push(m.material); return m; }
    function hang(m, F, a, b, z, ox, oz) { var p = F(a, b, z); m.position.set(p[0], p[1], p[2]); m.rotation.y = Math.atan2(ox, oz); return m; }
    var signs = [];

    /* ---- Seebrücke mit Riesenrad, Karussell und Freifallturm: liegt genau in der Achse der Geraden vor der langen Rechtskurve ---- */
    (function pier() {
      var q = P[V(16.86)], ox = -q.r.x, oz = -q.r.z, base = q.wall + 9, Y = 7.2, len = 168, half = 14, o = own(), B = o.b, G = o.g, N = o.n, e, s, m;
      /* a quer zur Brücke, c hinaus aufs Meer */
      var F = frame(q.p.x + ox * base, Y, q.p.z + oz * base, ox, oz); for (m = 0; m < len; m += 14) { var pp = F(0, 0, m); taken.push([pp[0], pp[2], 20]); }
      B.box(F, 0, -.9, len, half * 2, .9, len, 0xe0bd92); for (m = 3; m < len; m += 3) B.quad(F(-half + .5, .02, m + .1), F(half - .5, .02, m + .1), F(half - .5, .02, m), F(-half + .5, .02, m), 0xa87c58); [-1, 1].forEach(function (s) { B.box(F, s * half, -1, len, .5, 1.2, len, 0xffffff); B.box(F, s * half, 1.05, len, .16, .14, len, 0xffffff); N.box(F, s * (half + .28), -.3, len, .06, .16, len, s > 0 ? INK.hot : INK.aqua); for (m = 0; m <= len; m += 4) B.box(F, s * half, .2, m, .16, .9, .16, 0xffffff); for (m = 18; m < len; m += 12) { B.drum(F, s * (half - 2), -13, m, .7, .6, 12.2, 8, 0xc8b0a4); B.drum(F, s * 4, -13, m, .7, .6, 12.2, 8, 0xc8b0a4); } }); for (m = 18; m < len; m += 12) B.box(F, 0, -1.7, m + .5, half * 2 - 1, .8, 1, 0xd8c4b8);
      /* Eingangsbogen mit Sonnenfächer */
      for (e = 0; e < 11; e++) { var A = Math.PI * e / 10, A2 = Math.PI * (e + .5) / 10; B.bar(F, Math.cos(A) * 3, 9.1 + Math.sin(A) * 3, Math.cos(A) * (9 + (e % 2)), 9.1 + Math.sin(A) * (6.4 + (e % 2)), 2.2, 1.1, .5, [INK.hot, 0xffd23c, INK.aqua][e % 3]); } [-1, 1].forEach(function (s) { B.box(F, s * 10.6, 0, 2.6, 1.6, 8.6, 1.6, 0xffffff); B.box(F, s * 10.6, 8.6, 2.8, 2.1, .5, 2, INK.hot); B.ball(F, s * 10.6, 10, 1.8, 1, 1, 1, 0xffd23c, 9, 6); N.box(F, s * 10.6, .6, 2.66, .14, 7.6, .06, INK.aqua); }); B.box(F, 0, 5.6, 2.5, 21, 2.7, .6, 0x2a2f55, null, null, 1.2, true);
      /* von der Straße aus gesehen steht das Schild andersherum */
      var inb = sign(18, 2.4, 1024, 136, function (x, w, h) { x.fillStyle = "#20184a"; x.fillRect(0, 0, w, h); x.font = "italic 900 118px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#ff4fa0"; x.fillText("LUNA PIER ’96", w / 2 + 5, h / 2 + 9, 960); x.fillStyle = "#ffffff"; x.fillText("LUNA PIER ’96", w / 2, h / 2 + 4, 960); }); hang(inb, F, 0, 6.95, 1.84, -ox, -oz);
      /* Buden */
      for (e = 0; e < 8; e++) { s = e % 2 ? 1 : -1; m = 18 + Math.floor(e / 2) * 13; var bF = (function (s, m) { return function (x, y, z) { return F(s * (half - 3.6) - s * z, y, m + s * x); }; })(s, m), bc = [INK.hot, INK.aqua, 0xffd23c, INK.coral][e % 4]; B.box(bF, 0, 0, 0, 7, 3.2, 4, 0xfff6ee, null, null, 1, true); B.quad(bF(-3.2, .9, .03), bF(3.2, .9, .03), bF(3.2, 2.7, .03), bF(-3.2, 2.7, .03), 0xffffff, .9, 4 + e % 8); awning(B, bF, 0, 7.4, 2.9, 1.7, bc); B.box(bF, 0, 3.2, .1, 7.4, .3, 4.3, bc); B.box(bF, 0, 3.5, -2, .12, 3.4, .12, 0xffffff); B.tri(bF(.06, 6.8, -2), bF(.06, 5.5, -2), bF(2, 6.1, -2), bc); B.tri(bF(.06, 5.5, -2), bF(.06, 6.8, -2), bF(2, 6.1, -2), bc); }

      /* Riesenrad: blickt den heranfahrenden Autos entgegen */
      var W = F(0, 0, 112), look = P[V(16.12)].p, nx = look.x - W[0], nz = look.z - W[2], nl = Math.hypot(nx, nz); nx /= nl; nz /= nl; var R0 = 31, hubY = 36, K0 = 20, D = frame(W[0], W[1], W[2], nx, nz);
      [-1, 1].forEach(function (s) { [-1, 1].forEach(function (e) { B.tube(D, [[e * 13, 0, s * 5.4], [e * 1.2, hubY, s * 3.4]], [1, .7], 0xffffff, 8); B.tube(D, [[e * 9.4, 10, s * 4.9], [e * 5.4, 22, s * 4.4]], .3, INK.hot, 6); }); B.tube(D, [[-9.4, 10, s * 4.9], [9.4, 10, s * 4.9]], .34, INK.aqua, 6); B.tube(D, [[-5.4, 22, s * 4.4], [5.4, 22, s * 4.4]], .3, INK.aqua, 6); }); B.tube(D, [[0, hubY, -4], [0, hubY, 4]], 1.5, INK.hot, 12); B.box(D, 0, 0, 7.4, 17, 1.2, 14, 0xffffff, null, null, 1, true); B.box(D, 0, 1.2, 7.4, 17.4, .2, 14.4, INK.aqua);
      var wb = new Batch(), wg = new Batch(), I = frame(0, 0, 0, 0, 1); [-1.7, 1.7].forEach(function (z) { wb.ring(I, 0, 0, z, R0, .42, 0xffffff, 48, 6); wb.ring(I, 0, 0, z, R0 * .72, .22, INK.hot, 36, 5); wb.ring(I, 0, 0, z, R0 * .3, .3, 0xffd23c, 24, 5); for (var i = 0; i < K0; i++) { var a = i / K0 * PI2; wb.bar(I, Math.sin(a) * 1.4, Math.cos(a) * 1.4, Math.sin(a) * R0, Math.cos(a) * R0, z + .12, .3, .24, i % 2 ? 0xffffff : INK.aqua); var b = (i + 1) / K0 * PI2; wb.bar(I, Math.sin(a) * R0 * .72, Math.cos(a) * R0 * .72, Math.sin((a + b) / 2) * R0, Math.cos((a + b) / 2) * R0, z + .1, .16, .16, 0xffffff); wb.bar(I, Math.sin(b) * R0 * .72, Math.cos(b) * R0 * .72, Math.sin((a + b) / 2) * R0, Math.cos((a + b) / 2) * R0, z + .1, .16, .16, 0xffffff); } });
      for (e = 0; e < K0; e++) { A = e / K0 * PI2; wb.tube(I, [[Math.sin(A) * R0, Math.cos(A) * R0, -1.7], [Math.sin(A) * R0, Math.cos(A) * R0, 1.7]], .24, 0xffffff, 5); }
      [2.05, -2.05].forEach(function (z) { for (var i = 0; i < 16; i++) { var a = i / 16 * PI2, b = (i + 1) / 16 * PI2, col = [INK.hot, 0xffd23c, INK.aqua, 0xffffff][i % 4], A = [0, 0, z], C = [Math.sin(a) * R0 * .27, Math.cos(a) * R0 * .27, z], E = [Math.sin(b) * R0 * .27, Math.cos(b) * R0 * .27, z]; if (z > 0) wb.tri(A, E, C, col); else wb.tri(A, C, E, col); } wg.ring(I, 0, 0, z, R0 + .1, .2, INK.hot, 60, 5); wg.ring(I, 0, 0, z, R0 * .72, .15, INK.aqua, 44, 4); for (i = 0; i < 60; i++) { a = i / 60 * PI2; wg.ball(I, Math.sin(a) * (R0 - .9), Math.cos(a) * (R0 - .9), z, .3, .3, .3, i % 2 ? 0xffe49a : 0xffffff, 5, 3); } });
      var wheel = new T.Group(), hub = D(0, hubY, 0); wheel.position.set(hub[0], hub[1], hub[2]); wheel.rotation.y = Math.atan2(nx, nz); var spin = new T.Group(); spin.add(wb.mesh(plainM)); spin.add(wg.mesh(neonM)); spin.children.forEach(function (m) { m.userData.cast = false; }); wheel.add(spin); c.group.add(wheel);
      var cab = new Batch(); cab.drum(I, 0, -3.5, 0, 1.2, 1.75, .7, 10, 0xffffff); cab.drum(I, 0, -2.8, 0, 1.75, 1.75, 1, 10, 0xffffff); cab.drum(I, 0, -1.9, 0, 1.7, 1.7, .16, 10, 0x9aa8c0); for (e = 0; e < 5; e++) { A = e / 5 * PI2; cab.tube(I, [[Math.sin(A) * 1.6, -1.9, Math.cos(A) * 1.6], [Math.sin(A) * 1.6, -.6, Math.cos(A) * 1.6]], .08, 0xffffff, 4); } cab.drum(I, 0, -.7, 0, 2, .2, .95, 10, 0xffffff); var cg = cab.mesh(plainM).geometry; cg.deleteAttribute("uv");
      var list = []; for (e = 0; e < K0; e++) list.push({ x: hub[0], y: hub[1], z: hub[2], c: [INK.hot, 0xffd23c, INK.aqua, INK.coral, INK.mint][e % 5] }); var cabs = c.inst(cg, new T.MeshLambertMaterial({ vertexColors: true }), list, true); cabs.frustumCulled = false; var M = new T.Matrix4();
      c.ticks.push(function (t) { var r = t * .085; spin.rotation.z = -r; for (var i = 0; i < K0; i++) { var a = i / K0 * PI2 + r, p = D(Math.sin(a) * R0, hubY + Math.cos(a) * R0, 0); M.makeRotationY(wheel.rotation.y + .05 * Math.sin(t * 1.3 + i)); M.setPosition(p[0], p[1], p[2]); cabs.setMatrixAt(i, M); } cabs.instanceMatrix.needsUpdate = true; });

      /* Karussell */
      var kb = new Batch(), kg = new Batch(), kp = F(0, 0, 74); kb.drum(I, 0, 0, 0, 7.4, 7.4, .6, 20, 0xffffff); for (e = 0; e < 20; e++) { var a0 = e / 20 * PI2, a1 = (e + 1) / 20 * PI2; kb.drum(I, 0, 6, 0, 8.2, .3, 3.6, 1, e % 2 ? INK.hot : 0xffffff, a0, a1); kb.drum(I, 0, 5.1, 0, 8.2, 8.2, .9, 1, e % 2 ? 0xffd23c : INK.aqua, a0, a1); } kb.drum(I, 0, .6, 0, 2, 2, 5, 12, 0xffd23c); for (e = 0; e < 8; e++) { A = e / 8 * PI2; kb.drum(I, Math.sin(A) * 5.4, .6, Math.cos(A) * 5.4, .09, .09, 4.8, 5, 0xffe49a); kb.ball(I, Math.sin(A) * 5.4, 2 + (e % 2) * .5, Math.cos(A) * 5.4, .5, .55, 1.1, [0xffffff, INK.hot, INK.aqua, 0xffd23c][e % 4], 7, 5); } kb.ball(I, 0, 10, 0, .7, .7, .7, 0xffd23c, 8, 5); for (e = 0; e < 24; e++) { A = e / 24 * PI2; kg.ball(I, Math.sin(A) * 8.3, 5.1, Math.cos(A) * 8.3, .2, .2, .2, 0xffe6a0, 4, 3); }
      var kar = new T.Group(); kar.position.set(kp[0], kp[1], kp[2]); kar.add(kb.mesh(plainM), kg.mesh(neonM)); kar.children.forEach(function (m) { m.userData.cast = false; }); c.group.add(kar); c.ticks.push(function (t) { kar.rotation.y = t * .5; });

      /* Freifallturm */
      var TF = (function () { var p = F(3, 0, 152); return frame(p[0], p[1], p[2], nx, nz); })(), TH = 46; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { B.box(TF, a * 1.5, 0, b * 1.5 + .2, .4, TH, .4, 0xffffff); }); }); for (e = 0; e < 11; e++) { [1.6, -1.4].forEach(function (z) { B.bar(TF, -1.5, e * 4.1 + .3, 1.5, e * 4.1 + 4.1, z, .22, .2, INK.hot); B.bar(TF, 1.5, e * 4.1 + .3, -1.5, e * 4.1 + 4.1, z, .22, .2, INK.hot); }); } B.box(TF, 0, 0, 5, 10, 1, 10, 0xffffff); B.drum(TF, 0, TH, 0, 3.4, 2.6, 1.6, 12, INK.aqua); B.drum(TF, 0, TH + 1.6, 0, 2.6, .1, 4.4, 12, INK.hot); B.drum(TF, 0, TH + 6, 0, .16, .05, 5, 6, 0xffffff); [-1, 1].forEach(function (a) { N.box(TF, a * 1.76, 1, 1.75, .12, TH - 1, .06, a > 0 ? INK.aqua : INK.hot); });
      var db = new Batch(); db.drum(I, 0, 0, 0, 3.6, 3.6, .7, 14, INK.hot); db.drum(I, 0, .7, 0, 2.3, 2.3, 1.7, 14, 0xffffff); for (e = 0; e < 12; e++) { A = e / 12 * PI2; db.box(I, Math.sin(A) * 3.1, .7, Math.cos(A) * 3.1 + .3, .6, 1.3, .6, [0xffd23c, INK.aqua][e % 2]); } var drop = db.mesh(plainM); drop.userData.cast = false; var dp = TF(0, 0, 0); drop.position.set(dp[0], dp[1] + 2, dp[2]); c.group.add(drop); c.ticks.push(function (t) { var f = t % 16; drop.position.y = dp[1] + 2 + 38 * (f < 9 ? ss(0, 9, f) : f < 11 ? 1 : f < 13 ? 1 - Math.pow((f - 11) / 2, 2) * .96 : .04 * ss(14.5, 13, f)); });
      o.done("Seebrücke"); shadowOf(W[0], W[2], 60, 9);
    })();

    /* ---- Leuchtturm auf der Felsinsel vor der Brücke ---- */
    var LX = 436, LZ = 1086; (function lighthouse() {
      taken.push([LX, LZ, 34]); var F = frame(LX, 4, LZ, -.25, -.97), o = own(), B = o.b, N = o.n, H = 34, r0 = 5, r1 = 3.1, e, n = 7; B.drum(F, 0, -4, 0, 7.6, 7, 4.6, 16, 0xe8d8cc); for (e = 0; e < n; e++) B.drum(F, 0, .6 + e * H / n, 0, lerp(r0, r1, e / n), lerp(r0, r1, (e + 1) / n), H / n, 18, e % 2 ? 0xff4f68 : 0xffffff); for (e = 1; e < 6; e++) { var A = e * 1.1 - 2; B.box(F, Math.sin(A * .3) * .8, e * 5.2, lerp(r0, r1, e * 5.2 / H) + .06, .9, 1.7, .4, INK.glass); }
      B.drum(F, 0, H + .6, 0, 4.9, 5.1, .6, 18, 0xffffff); for (e = 0; e < 16; e++) { A = e / 16 * PI2; B.drum(F, Math.sin(A) * 4.8, H + 1.2, Math.cos(A) * 4.8, .07, .07, 1.2, 4, 0xffffff); } B.ring(function (x, y, z) { return F(x, z + H + 2.4, y); }, 0, 0, 0, 4.8, .1, 0xffffff, 20, 4); B.drum(F, 0, H + 1.2, 0, 2.5, 2.5, .8, 14, 0xff4f68); N.drum(F, 0, H + 2, 0, 1.5, 1.5, 3, 12, 0xffe6a0); for (e = 0; e < 8; e++) { A = e / 8 * PI2; B.drum(F, Math.sin(A) * 2.4, H + 2, Math.cos(A) * 2.4, .1, .1, 3, 4, 0xffffff); } B.drum(F, 0, H + 5, 0, 3.1, .3, 2.6, 14, 0xff4f68); B.ball(F, 0, H + 7.9, 0, .5, .5, .5, 0xffd23c, 7, 5); B.drum(F, 0, H + 8.2, 0, .08, .04, 3, 4, 0xffffff);
      B.box(F, 11, -2.4, 3, 9, 5.6, 7, 0xfffaf4, 3, 3, 1, true); B.quad(F(6, 3.2, 3.6), F(16, 3.2, 3.6), F(16, 5.8, -.5), F(6, 5.8, -.5), 0xff6f78); B.quad(F(16, 3.2, -4.6), F(6, 3.2, -4.6), F(6, 5.8, -.5), F(16, 5.8, -.5), 0xe85a68); [15.5, 6.5].forEach(function (x, i) { var a = F(x, 3.2, 3), b = F(x, 3.2, -4), t = F(x, 5.6, -.5); i ? B.tri(b, a, t, 0xfffaf4) : B.tri(a, b, t, 0xfffaf4); }); B.tube(F, [[7, -.6, 7], [0, -.8, 10], [-7, -1.2, 9]], .3, 0xffffff, 6); o.done("Leuchtturm");
      /* umlaufende Lichtkegel in der Dämmerung */
      var g = new T.BufferGeometry(), p = [], col = [], ix = []; [1, -1].forEach(function (s) { [0, 1].forEach(function (up) { var i = p.length / 3; p.push(0, 0, 0, s * 150, up ? 13 : 0, up ? 0 : 13, s * 150, up ? -13 : 0, up ? 0 : -13); col.push(1, .86, .55, 0, 0, 0, 0, 0, 0); ix.push(i, i + 1, i + 2); }); }); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); beamM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); var bm = new T.Mesh(g, beamM), bp = F(0, H + 3.5, 0); bm.position.set(bp[0], bp[1], bp[2]); bm.renderOrder = 4; c.group.add(bm); c.ticks.push(function (t) { bm.rotation.y = t * .55; bm.visible = beamM.opacity > .01; });
    })();
    var beamM;

    /* ---- Schriftzug an der Strandpromenade ---- */
    var GLYPH = { C: [[[.95, 1.12], [.72, 1.4], [.24, 1.4], [0, 1.12], [0, .28], [.24, 0], [.72, 0], [.95, .28]]], O: [[[.24, 0], [.72, 0], [.96, .28], [.96, 1.12], [.72, 1.4], [.24, 1.4], [0, 1.12], [0, .28], [.24, 0]]], S: [[[.93, 1.16], [.72, 1.4], [.24, 1.4], [0, 1.18], [0, .93], [.22, .74], [.74, .66], [.95, .46], [.95, .22], [.72, 0], [.22, 0], [0, .24]]], T: [[[0, 1.4], [1, 1.4]], [[.5, 1.4], [.5, 0]]], A: [[[0, 0], [.4, 1.4], [.6, 1.4], [1, 0]], [[.18, .5], [.82, .5]]], N: [[[0, 0], [0, 1.4], [.94, 0], [.94, 1.4]]], E: [[[.9, 1.4], [0, 1.4], [0, 0], [.9, 0]], [[0, .72], [.72, .72]]] };
    (function letters() { var q = P[V(13.3)], s = -1, d = q.wall + 27, ox = -q.r.x * s * .97 + -q.t.x * .24, oz = -q.r.z * s * .97 + -q.t.z * .24, l = Math.hypot(ox, oz); ox /= l; oz /= l; var front = new Batch(), word = "COSTA NEON", U = 5.6, x0, W = 0, i, o = own(), B = o.b, N = o.n; for (i = 0; i < word.length; i++) W += word[i] === " " ? U * .6 : U * 1.34; W -= U * .34; var cx = q.p.x + q.r.x * s * d, cz = q.p.z + q.r.z * s * d, y = 1e9; for (i = -2; i <= 2; i++) y = Math.min(y, hgt(cx + i / 4 * W * oz, cz - i / 4 * W * ox)); var F = frame(cx, y + .2, cz, ox, oz); for (i = -4; i <= 4; i++) { var p = F(i / 8 * W, 0, 0); taken.push([p[0], p[2], 6.5]); }
      B.slab(F, 0, -2, 1.6, W + 6, 3.1, 4, { c: 0xffffff, r: 1.4, br: 1.4 }); N.slab(F, 0, .8, 1.66, W + 6.1, .12, 4.1, { c: INK.aqua, r: 1.46, br: 1.4, top: false, flat: true }); x0 = -W / 2;
      for (i = 0; i < word.length; i++) { var gl = GLYPH[word[i]]; if (!gl) { x0 += U * .6; continue; } var col = mixHex(mixHex(0xff4f98, 0xff9a3c, Math.min(1, i / 5)), 0x28c8d8, Math.max(0, (i - 5) / 4)); gl.forEach(function (st) { for (var k = 0; k < st.length - 1; k++) { var a = st[k], b = st[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / L * .08, ey = (b[1] - a[1]) / L * .08; B.bar(F, x0 + (a[0] - ex) * U, 2 + (a[1] - ey) * U, x0 + (b[0] + ex) * U, 2 + (b[1] + ey) * U, .5, 1.05, 1.1, mixHex(col, 0x3a1a60, .25)); front.bar(F, x0 + (a[0] - ex) * U, 2 + (a[1] - ey) * U, x0 + (b[0] + ex) * U, 2 + (b[1] + ey) * U, .54, 1.05, .02, col); N.bar(F, x0 + a[0] * U, 2 + a[1] * U, x0 + b[0] * U, 2 + b[1] * U, .6, .2, .05, 0xfff2d0); } }); for (var z = 0; z < 2; z++) B.box(F, x0 + U * (.2 + z * .6), 1, -.5, .22, 3, .22, 0xffffff); x0 += U * 1.34; }
      o.done("Schriftzug"); var fm = front.mesh(paintM); fm.userData.cast = false; c.group.add(fm); })();

    /* ---- Sonnenturm: abgestufter Art-déco-Turm mitten im Häuserblock, von fast überall in der Stadt zu sehen ---- */
    (function suntower() { var X = 808, Z = 521, o = own(), B = o.b, G = o.g, N = o.n, e, m, SC = 1.32; taken.push([X, Z, 32]); shadowOf(X, Z, 108, 14);
      function big(f) { return function (x, y, z) { var p = f(x, y, z); return [X + (p[0] - X) * SC, GROUND + (p[1] - GROUND) * SC, Z + (p[2] - Z) * SC]; }; }
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (a, side) { var q0 = 15; function face(w) { return big(frame(X + a[0] * w / 2, GROUND, Z + a[1] * w / 2, a[0], a[1])); } var F = face(32);
        if (!side) { B.slab(F, 0, -2, 0, 32, 11.5, 32, { c: 0xfff6ee, r: 4, br: 4, topC: 0xf0dcd4 }); B.slab(F, 0, 9.3, .8, 33.6, .7, 33.6, { c: 0xffffff, r: 4.8, br: 4.8, bot: true }); G.slab(F, 0, 9.5, .86, 33.7, .16, 33.7, { c: INK.hot, r: 4.86, br: 4.86, top: false, flat: true }); var S = [[23, 10, 32, 0xffd9c0], [17.5, 42, 17, 0xffb9a8], [12, 59, 11, 0xff9f9c], [7.5, 70, 6, 0xffd23c]]; S.forEach(function (s, i) { var f = face(s[0]); B.slab(f, 0, s[1], 0, s[0], s[2], s[0], { c: s[3], r: 1.4, br: 1.4, seg: 2, tile: i < 3 ? 2 : null, side: i < 3 ? 2 : undefined }); B.slab(f, 0, s[1] + s[2] - .6, .7, s[0] + 1.4, 1, s[0] + 1.4, { c: 0xffffff, r: 1.8, br: 1.8, seg: 2, bot: true }); }); }
        for (m = 0; m < 3; m++) B.quad(F(-12 + m * 8, 0, .06), F(-4 + m * 8, 0, .06), F(-4 + m * 8, 5, .06), F(-12 + m * 8, 5, .06), 0xffffff, [.86, .7], 4 + (side * 3 + m) % 8); B.quad(F(-12, 5.6, .06), F(12, 5.6, .06), F(12, 8.6, .06), F(-12, 8.6, .06), INK.aqua, 1, 29);
        [[23, 10, 34.5, 6], [17.5, 42, 19, 5], [12, 59, 12.6, 4]].forEach(function (s, i) { var f = face(s[0]); for (var k = 0; k <= s[3]; k++) { var x = (k / s[3] - .5) * (s[0] - 1.6), t = 1 - Math.abs(k / s[3] * 2 - 1); B.box(f, x, s[1], .75, .62, s[2] + t * 2.4, .9, k % 2 ? 0xffffff : [INK.aqua, INK.hot, 0xffffff][i]); } });
        F = face(17.5); B.disc(F, 0, 53, 1.1, 3.1, 0xffffff, 20); B.ring(F, 0, 53, 1.1, 3.1, .26, 0xffd23c, 22, 5); B.bar(F, 0, 53, 0, 55.2, 1.2, .26, .06, 0x2a2f55, 1.2); B.bar(F, 0, 53, 1.5, 53.8, 1.2, .26, .06, 0x2a2f55, 1.2);
        F = face(12); for (e = 0; e <= 12; e++) { var A = Math.PI * e / 12, L = e % 2 ? 6.2 : 8.4; B.bar(F, Math.cos(A) * 2.2, 71 + Math.sin(A) * 2.2, Math.cos(A) * L, 71 + Math.sin(A) * L, .9, .66, .3, e % 2 ? 0xffffff : 0xffc23c); if (e % 2 === 0) N.bar(F, Math.cos(A) * 2.6, 71 + Math.sin(A) * 2.6, Math.cos(A) * (L - .3), 71 + Math.sin(A) * (L - .3), .95, .14, .05, 0xffe07a); } B.disc(F, 0, 71.4, .96, 2.3, 0xff6a50, 18);
        F = face(23); [-1, 1].forEach(function (s) { N.box(F, s * 11.2, 11, .3, .16, 32, .1, INK.aqua); }); });
      var F = big(frame(X, GROUND, Z, 0, 1)); B.drum(F, 0, 76, 0, 3, 2, 2.4, 14, 0xffffff); B.drum(F, 0, 78.4, 0, 1.7, .1, 13, 12, 0xffd23c); B.ball(F, 0, 86, 0, .9, .9, .9, 0xffffff, 8, 5); o.done("Sonnenturm"); })();

    /* ---- Turm mit Himmelsfenster: steht am Ende der Stadteinfahrt genau in der Kurve ---- */
    (function gap() { var X = 957, Z = 343, F = frame(X, GROUND, Z, -1, .06), o = own(), B = o.b, G = o.g, N = o.n, w = 38, d = 13, H = 58, x0 = -4, x1 = 8, y0 = 29, y1 = 41, e; [-14, 0, 14].forEach(function (a) { var p = F(a, 0, -d / 2); taken.push([p[0], p[2], 10]); }); shadowOf(X + 6, Z, 58, 14);
      podium(B, G, F, w, d, 3, INK.aqua, INK.hot); function part(l, r, b, t) { B.box(F, (l + r) / 2, b, 0, r - l, t - b, d, 0xffffff, 1, 1, 1, true); } part(-w / 2, x0, 4.8, H); part(x1, w / 2, 4.8, H); part(x0, x1, 4.8, y0); part(x0, x1, y1, H);
      /* Innenseiten in Gelb, rote Wendeltreppe */
      B.quad(F(x0, y0, 0), F(x0, y0, -d), F(x0, y1, -d), F(x0, y1, 0), 0xffd23c); B.quad(F(x1, y0, -d), F(x1, y0, 0), F(x1, y1, 0), F(x1, y1, -d), 0xffc020); B.quad(F(x0, y0 + .03, 0), F(x1, y0 + .03, 0), F(x1, y0 + .03, -d), F(x0, y0 + .03, -d), 0xffe9a0); B.quad(F(x0, y1 - .03, -d), F(x1, y1 - .03, -d), F(x1, y1 - .03, 0), F(x0, y1 - .03, 0), 0xff9a3c); var pts = []; for (e = 0; e <= 40; e++) { var A = e / 40 * PI2 * 2; pts.push([4 + Math.sin(A) * 2, y0 + e * .3, -5 + Math.cos(A) * 2]); } B.tube(F, pts, .26, 0xf23a48, 6); B.drum(F, 4, y0, -5, .3, .3, y1 - y0, 8, 0xf23a48); [[x0, y0, x0, y1], [x1, y0, x1, y1], [x0, y0, x1, y0], [x0, y1, x1, y1]].forEach(function (l) { B.bar(F, l[0], l[1], l[2], l[3], .3, .7, .5, INK.hot); N.bar(F, l[0], l[1], l[2], l[3], .36, .16, .05, 0xff9ac4); });
      /* farbige Formen auf der Fassade */
      [0, 1, 2, 3].forEach(function (k) { var a = [INK.aqua, 0xffd23c, INK.hot, INK.aqua][k], y = 10 + k * 5; B.box(F, -w / 2 + 6.4, y, 1.6, 7, 1.2, 1.6, a); }); for (e = 0; e < 5; e++) B.box(F, w / 2 - 5, 8 + e * 9.7, 1.3, 6, 1, 1.3, e % 2 ? 0xffd23c : INK.coral); [-1, 1].forEach(function (s) { B.box(F, s * (w / 2 + .3), 4.8, .6, .8, H - 2, d + 1.2, s > 0 ? INK.hot : INK.aqua); }); B.box(F, 0, H, .5, w + 1.6, .8, d + 1, 0xffffff); var a = F(-14, H + .8, .2), b = F(-2, H + .8, .2), t = F(-14, H + 11, .2), a2 = F(-14, H + .8, -1), b2 = F(-2, H + .8, -1), t2 = F(-14, H + 11, -1); B.tri(a, b, t, 0xffd23c); B.tri(b2, a2, t2, 0xffd23c); B.quad(b, b2, t2, t, 0xf0b820); B.quad(a2, a, t, t2, 0xf0b820); B.drum(F, 10, H + .8, -5, 3.6, 3.6, 4.6, 16, INK.coral); B.drum(F, 10, H + 5.4, -5, 4.1, 4.1, .5, 16, 0xffffff); var p = F(-1.4, y0, -6); gapPalm = [p[0], p[2], p[1]]; o.done("Himmelsfenster"); })();
    var gapPalm;

    /* ---- Riesenflamingos hinter der scharfen Kurve am Ende des Highways ---- */
    (function flamingos() { var X = 806, Z = -20, o = own(), B = o.b, N = o.n, y = 0, e; [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].forEach(function (a) { y = Math.max(y, hgt(X + a[0], Z + a[1])); }); taken.push([X, Z, 26]); var F = frame(X, y, Z, -.99, .12);
      B.slab(F, 0, -8, 12, 52, 9.2, 24, { c: 0xfff6ee, r: 9, br: 9, seg: 5, topC: 0x7fd4ea }); B.slab(F, 0, 1.2, 12.5, 53, .5, 25, { c: 0xffffff, r: 9.5, br: 9.5, seg: 5, topC: 0x58c8e4 }); N.slab(F, 0, .7, 12.6, 53.2, .16, 25.2, { c: INK.aqua, r: 9.6, br: 9.6, seg: 5, top: false, flat: true });
      function bird(x, z, s, h, flip, bow) { function L(a, b, d) { return F(x + a * s * flip, h * 0 + b * s + 1.6, z + d * s); } var P1 = 0xff6fa6, P2 = 0xff97c0, P3 = 0xff4f90; B.tube(L, [[.5, 0, .3], [.35, 5.2, .1], [.5, 9.8, 0]], [.2, .26, .34], 0xff8fb0, 7); B.tube(L, [[-1, 9.4, -.4], [-1.3, 6, -.8], [1.5, 5.4, -.9], [1.1, 4.7, -.9]], [.3, .24, .2, .16], 0xff8fb0, 7); B.tube(L, [[.5, .15, .3], [1.6, .1, .8]], .16, 0xff8fb0, 5); B.ball(L, -.4, 11.2, 0, 3.6, 2.2, 1.9, P1, 14, 9); B.ball(L, -1.5, 11.5, .9, 2.9, 1.5, 1.3, P2, 12, 7); B.ball(L, -1.5, 11.5, -.9, 2.9, 1.5, 1.3, P2, 12, 7); B.ball(L, -3.9, 11.1, 0, 1.6, .7, .8, P3, 9, 6);
        var n = bow ? [[2.4, 12, 0], [4.4, 13.2, 0], [5.4, 15, 0], [5, 17, 0], [4, 18.2, 0], [4.3, 19.4, 0], [5.4, 19.9, 0]] : [[2.4, 12, 0], [4.2, 12.8, 0], [4.9, 14.6, 0], [4, 16.6, 0], [3, 18.6, 0], [3.4, 20.6, 0], [4.7, 21.4, 0]]; B.tube(L, n, [1, .78, .62, .54, .5, .52, .6], P1, 10); var hd = n[6]; B.ball(L, hd[0] + .3, hd[1], 0, 1, .85, .75, P2, 10, 7); B.tube(L, [[hd[0] + 1, hd[1] - .05, 0], [hd[0] + 1.9, hd[1] - .4, 0], [hd[0] + 2.2, hd[1] - 1.2, 0]], [.5, .38, .1], 0xfff0e0, 7); B.tube(L, [[hd[0] + 1.85, hd[1] - .5, 0], [hd[0] + 2.2, hd[1] - 1.35, 0]], [.36, .06], 0x2a2f45, 7); B.ball(L, hd[0] + .55, hd[1] + .25, .62, .17, .2, .12, 0x20243c, 6, 4); B.ball(L, hd[0] + .55, hd[1] + .25, -.62, .17, .2, .12, 0x20243c, 6, 4); }
      bird(9.5, 1, 1.72, 0, -1, true); bird(-10, -1, 1.5, 0, 1, false); [-22, 22, 18].forEach(function (a, i) { var p = F(a, 1.4, i === 2 ? -7 : 2); lonePalms.push([p[0], p[2], p[1], i ? .9 : 1.05]); }); for (e = 0; e < 9; e++) { A = e / 9 * 3.1 - 1.55; B.ball(F, Math.sin(A) * 22, 1.7, Math.cos(A) * 10, 1.6, 1, 1.2, e % 2 ? 0x3f9a44 : 0xff8fb4, 7, 4); } var A; o.done("Flamingos"); shadowOf(X, Z, y + 20, 5); })();

    /* ---- Abkürzungen: grüner Neonrahmen, Schild und Leuchtkanten wie auf den anderen Strecken ---- */
    var BK = !!c.back, DR = BK ? 1 : -1; /* Rückwärts zeigen Schilder und Rahmen zur anderen Seite */
    c.cuts.forEach(function (sc, ci) {
      var o = own(), B = o.b, N = o.n, n, j, name = sc.name, ED = edges(k, sc);
      function lean(n) { var q = sc.P[n]; return frame(q.p.x, q.p.y, q.p.z, DR * q.t.x / Math.hypot(q.t.x, q.t.z), DR * q.t.z / Math.hypot(q.t.x, q.t.z)); }
      function arch(n, big) { var F = lean(n), w = sc.WALL + Math.max(sc.mouth(n * sc.dl, 1), sc.mouth(n * sc.dl, -1)) + 1, h = big ? 7.6 : 6.4, k = big ? 2.4 : 1.8, L = [[-w, -.6], [-w, h - k], [-w + k, h], [w - k, h], [w, h - k], [w, -.6]]; for (var i = 0; i < 5; i++) { var a = L[i], b = L[i + 1]; B.bar(F, a[0], a[1], b[0], b[1], .3, big ? .8 : .42, .7, 0xffffff); [[.02, NG, big ? .4 : .28], [big ? .46 : .3, big ? INK.hot : INK.aqua, .1]].forEach(function (e) { var s = e[0], mx = w - s, A = [clamp(a[0], -mx, mx), Math.min(a[1], h - s)], C = [clamp(b[0], -mx, mx), Math.min(b[1], h - s)]; N.bar(F, A[0], A[1], C[0], C[1], .42, e[2], .1, e[1]); N.bar(F, A[0], A[1], C[0], C[1], -.44, e[2], .1, e[1]); }); }
        [-1, 1].forEach(function (s) { B.box(F, s * w, -.8, .7, big ? 1.5 : 1, 1.5, 1.4, 0xffffff); N.box(F, s * w, .5, .76, big ? 1.56 : 1.06, .12, 1.5, NG); }); return F; }
      var g0 = BK ? sc.outInner.cut - 3 : sc.inInner.cut + 3, F = arch(g0, true), q = sc.P[g0], tx = DR * q.t.x, tz = DR * q.t.z;
      B.box(F, 0, 7.9, .3, 13.4, 3.3, .5, 0xffffff, null, null, 1, true); hang(sign(12.8, 2.8, 1024, 224, function (x, W, H) { x.fillStyle = "#04231c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#2dff92"; x.lineWidth = 11; x.strokeRect(12, 12, W - 24, H - 24); x.fillStyle = "#2dff92"; x.font = "italic 900 92px Hud, 'Arial Black', sans-serif"; x.fillText("ABKÜRZUNG", W / 2, 80, 640); x.fillStyle = "#ffffff"; x.font = "italic 900 66px Hud, 'Arial Black', sans-serif"; x.fillText(name, W / 2, 162, 640); [116, W - 116].forEach(function (p) { x.fillStyle = "#2dff92"; x.beginPath(); x.moveTo(p, 38); x.lineTo(p + 56, 104); x.lineTo(p + 24, 104); x.lineTo(p + 24, 184); x.lineTo(p - 24, 184); x.lineTo(p - 24, 104); x.lineTo(p - 56, 104); x.fill(); }); }), F, 0, 9.55, .34, tx, tz); N.box(F, 0, 11.24, .4, 13.6, .14, .2, NG);
      var step = ci ? 26 : 13; for (n = g0 - DR * step; BK ? n > sc.inInner.cut + 7 : n < sc.outInner.cut - 7; n -= DR * step) if (!sc.lip || Math.abs(n - sc.lip) > 8) arch(n, false);
      /* Leuchtkanten auf beiden Brüstungen */
      [1, -1].forEach(function (sd) { var a = (sd > 0 ? sc.inOuter : sc.inInner).cut + 1, b = (sd > 0 ? sc.outOuter : sc.outInner).cut - 1; function pt(n, up, e) { var q = sc.P[n], w = sd * (sc.WALL + sc.mouth(n * sc.dl, sd) + e); return [q.p.x + q.r.x * w, q.p.y + up, q.p.z + q.r.z * w]; } for (n = a; n < b; n++) { var col = NG; N.quad(pt(n, .69, .06), pt(n + 1, .69, .06), pt(n + 1, .69, .2), pt(n, .69, .2), col); N.quad(pt(n, .69, .2), pt(n + 1, .69, .2), pt(n + 1, .69, .06), pt(n, .69, .06), col); N.quad(pt(n, .60, -.02), pt(n + 1, .60, -.02), pt(n + 1, .70, .04), pt(n, .70, .04), col); N.quad(pt(n + 1, .60, -.02), pt(n, .60, -.02), pt(n, .70, .04), pt(n + 1, .70, .04), col); } });
      /* Pfeile auf dem Belag und grüne Kante entlang der Hauptstraße */
      function on(n, d) { var q = sc.P[Math.max(0, Math.min(sc.N, n))]; return [q.p.x + q.r.x * d, q.p.y + .1, q.p.z + q.r.z * d]; }
      for (n = BK ? sc.N - 7 : 7; BK ? n >= g0 - 6 : n <= g0 + 6; n -= DR * 4) { var open = BK ? n > sc.outInner.cut : n < sc.inInner.cut, mid = open ? (ED[n][0] + ED[n][1]) / 2 : 0, sz = open ? Math.min(2.6, (ED[n][1] - ED[n][0]) * .3) : 2.6; if (sz < 1) continue; [-1, 1].forEach(function (s) { var e = -DR; if (BK) paint.quad(on(n + e, mid + s * sz), on(n + 2 * e, mid), on(n + e, mid), on(n, mid + s * sz), NG); else paint.quad(on(n, mid + s * sz), on(n + 1, mid), on(n + 2, mid), on(n + 1, mid + s * sz), NG); }); }
      [[sc.inOuter.main + 1, sc.inInner.main + 1], [sc.outInner.main, sc.outOuter.main]].forEach(function (z) { for (var i = z[0]; i < z[1]; i++) { if (i % 2) continue; var A = P[i % k.N], C = P[(i + 1) % k.N]; function e(q, x) { return [q.p.x + q.r.x * x, q.p.y - Math.tan(q.bank) * x + .06, q.p.z + q.r.z * x]; } paint.quad(e(A, A.hw - .55), e(A, A.hw - .2), e(C, C.hw - .2), e(C, C.hw - .55), NG); } });
      /* Prallkissen an den Spitzen */
      [[sc.inInner.cut, sc.inInner.main, BK ? 0 : 1], [sc.outInner.cut, sc.outInner.main, BK ? 1 : 0]].forEach(function (z) { var q = sc.P[z[0]], w = -(sc.WALL + sc.mouth(z[0] * sc.dl, -1) + .3), x = q.p.x + q.r.x * w, zz = q.p.z + q.r.z * w, f = frame(x, q.p.y - .3, zz, DR * q.t.x, DR * q.t.z); for (var i = 0; i < 4; i++) B.drum(f, 0, i * .34, 0, .8, .8, .34, 12, i % 2 ? 0x2a2f45 : 0xffd23c); N.drum(f, 0, 1.36, 0, .62, .62, .1, 12, NG); if (z[2]) { B.box(f, 0, 1.3, 0, .16, 1.4, .16, 0xffffff); B.box(f, 0, 2.6, .1, 2.2, 1.5, .16, 0x04231c, null, null, 1, true); [0, 1].forEach(function (k) { N.bar(f, -DR * (.2 + k * .5 - .5), 2.85, -DR * (.55 + k * .5 - .5), 3.35, .14, .16, .03, NG); N.bar(f, -DR * (.55 + k * .5 - .5), 3.35, -DR * (.2 + k * .5 - .5), 3.85, .14, .16, .03, NG); }); } });
      /* Vorwegweiser rechts an der Hauptstraße */
      var i0 = BK ? sc.i1 + Math.round(78 / k.dl) : sc.i0 - Math.round(78 / k.dl), m = P[(i0 + k.N) % k.N], off = m.wall + 2.7, sx = m.p.x + m.r.x * off, sz2 = m.p.z + m.r.z * off; taken.push([sx, sz2, 3]); var yaw = [DR * m.t.x + -m.r.x * .22, DR * m.t.z + -m.r.z * .22], yl = Math.hypot(yaw[0], yaw[1]); yaw = [yaw[0] / yl, yaw[1] / yl]; var f2 = frame(sx, m.p.y - .4, sz2, yaw[0], yaw[1]); [-2, 2].forEach(function (a) { B.box(f2, a, -1, 0, .22, 7.4, .22, 0xffffff); }); B.box(f2, 0, 3.5, .1, 5.9, 3.1, .3, 0xffffff, null, null, 1, true); hang(sign(5.6, 2.8, 512, 256, function (x, W, H) { x.fillStyle = "#04231c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#2dff92"; x.lineWidth = 10; x.strokeRect(11, 11, W - 22, H - 22); x.fillStyle = "#2dff92"; x.font = "italic 900 58px Hud, 'Arial Black', sans-serif"; x.fillText("ABKÜRZUNG", W / 2, 66, 430); x.fillStyle = "#ffffff"; x.font = "900 54px Hud, 'Arial Black', sans-serif"; x.fillText("80 m", BK ? 352 : 160, 172, 220); if (BK) { x.translate(W, 0); x.scale(-1, 1); } x.fillStyle = "#2dff92"; x.beginPath(); x.moveTo(300, 206); x.lineTo(300, 158); x.lineTo(388, 158); x.lineTo(388, 122); x.lineTo(462, 176); x.lineTo(388, 230); x.lineTo(388, 194); x.lineTo(338, 194); x.lineTo(338, 206); x.fill(); }), f2, 0, 5.05, .14, yaw[0], yaw[1]); N.box(f2, 0, 6.66, .16, 6, .12, .16, NG);
      o.done("Neonrahmen " + name);
    });
    /* ---- Hinweis vor den Kuppen ---- */
    k.layout.crests.forEach(function (cr) { var o = own(), B = o.b, N = o.n, lip = Math.round(cr.u * k.basis) + Math.round((BK ? 77 : 47) / k.dl), m = P[((lip + DR * Math.round(74 / k.dl)) % k.N + k.N) % k.N]; [-1, 1].forEach(function (s) { var x = m.p.x + m.r.x * s * (m.wall + 2.4), z = m.p.z + m.r.z * s * (m.wall + 2.4), F = frame(x, m.p.y - .5, z, DR * m.t.x, DR * m.t.z); taken.push([x, z, 3]); B.box(F, 0, -1, 0, .24, 5, .24, 0xffffff); B.box(F, 0, 3.6, .1, 3.6, 2.7, .24, 0xffffff, null, null, 1, true); hang(sign(3.3, 2.4, 256, 186, function (x, W, H) { x.fillStyle = "#ffc52e"; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = "#1c2030"; x.lineWidth = 8; x.strokeRect(9, 9, W - 18, H - 18); x.beginPath(); x.moveTo(26, 156); x.quadraticCurveTo(98, 150, 124, 92); x.quadraticCurveTo(150, 150, 230, 156); x.fill(); x.save(); x.translate(172, 58); x.rotate(-.24); x.fillRect(-34, -8, 68, 20); x.fillRect(-18, -22, 34, 16); x.beginPath(); x.arc(-20, 14, 9, 0, 7); x.arc(20, 14, 9, 0, 7); x.fill(); x.restore(); }), F, 0, 4.95, .14, DR * m.t.x, DR * m.t.z); N.box(F, 0, 6.34, .14, 3.6, .1, .16, 0xffb52a); }); o.done("Kuppe"); });

    /* Pool-Passage: Dachterrassen mit Becken beiderseits der Abkürzung */
    var decks = []; (function () { var sc = c.cuts[0]; [[20, 1], [29, -1], [36, 1], [46, -1]].forEach(function (e, n) { var q = sc.P[e[0]], s = e[1], w = 19, d = 13, off = 9.2, fx = q.p.x + q.r.x * s * off, fz = q.p.z + q.r.z * s * off, ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, ok = true; [[-.5, 0], [.5, 0], [-.5, -1], [.5, -1], [0, -1]].forEach(function (a) { if (!clear(fx + a[0] * w * oz + a[1] * d * ox, fz - a[0] * w * ox + a[1] * d * oz, .8)) ok = false; }); if (!ok || !place(cx, cz, 10)) return;
      var y = q.p.y - .25, F = frame(fx, y, fz, ox, oz), ch = chunk(cx, cz), a = PAIRS[n * 3 % 10]; ch.b.box(F, 0, GROUND - y - 2, 0, w, y - GROUND + 2, d, INK[a[0]], null, null, 1, true); pool(F, -2, -3, 10.5, 6, ch.b); ch.b.box(F, 7, .05, -3, 3, 2.7, 3, 0xffffff); ch.b.box(F, 7, 2.75, -2.4, 4.4, .25, 4.2, INK[a[1]]); ch.g.box(F, 7, 2.82, -2.36, 4.4, .1, .06, INK.hot); decks.push([F(4.6, .1, -2.4), F(4.6, .1, -5.5), F(-8.4, .1, -3), F(-8.4, .1, -6.5), F(-3, .1, -11)]); }); })();
    /* Häuserzeilen an beiden Straßenseiten */
    [[3.62, 13.5]].forEach(function (z) {
      [-1, 1].forEach(function (s) {
        for (var i = V(z[0]) + (s > 0 ? 3 : 0), last = V(z[1]), n = s > 0 ? 3 : 0; i < last; i++) {
          var q = P[i], ocean = between(i, 13.02, 13.6), hi = q.via === 1; if (ocean && s < 0) continue; if (c.inCutOpen(i, s) || c.inCutOpen(i + 3, s) || c.inCutOpen(i - 3, s)) continue; if (i > V(6.55) && i < V(7.05)) { }
          var tall = hi || R() < .13, kind = tall ? "condo" : R() < .16 ? "shop" : R() < .14 ? "corner" : "deco", w = kind === "condo" ? 17 + R() * 8 : kind === "shop" ? 13 : 13 + Math.round(R() * 3) * 4, d = kind === "condo" ? 15 : 11 + R() * 4, r = Math.hypot(w, d) / 2 * .8;
          var off = q.wall + (q.via ? 3.2 : 6.1) + (kind === "condo" ? 1.6 : .35), fx = q.p.x + q.r.x * s * off, fz = q.p.z + q.r.z * s * off, ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, ok = true;
          [[-.5, 0], [0, 0], [.5, 0], [-.5, -1], [.5, -1], [0, -.5], [0, -1]].forEach(function (e) { var x = fx + e[0] * w * oz + e[1] * d * ox, z = fz - e[0] * w * ox + e[1] * d * oz; if (ok && !clear(x, z, q.via ? 2.6 : 5.4)) ok = false; if (ok && hgt.shore(x, z) < 14) ok = false; }); if (!ok || !place(cx, cz, r, .3)) continue;
          var F = frame(fx, GROUND, fz, ox, oz), ch = chunk(cx, cz), pair = PAIRS[(n * 3 + (s > 0 ? 0 : 4)) % PAIRS.length], seed = n * 5 + (s > 0 ? 1 : 2), top; n++;
          if (kind === "condo") top = condo(F, w, d, hi ? 6 + Math.floor(R() * 6) : 5 + Math.floor(R() * 4), pair, seed, ch.b, ch.g); else if (kind === "shop") top = shop(F, w, d, pair, seed, ch.b, ch.g); else if (kind === "corner") top = corner(F, w, d + 3, 2 + Math.floor(R() * 2), pair, seed, ch.b, ch.g); else top = deco(F, w, d, 2 + Math.floor(R() * 2.4), pair, seed, ch.b, ch.g);
          shadowOf(cx, cz, GROUND + top, Math.min(w, d) * .62); i += Math.max(2, Math.round(w * .62 / k.dl));
        }
      });
    });
    /* zweite Reihe: höhere weiße Türme füllen die Blöcke und geben der Stadt eine Silhouette */
    for (j = 0; j < 420; j++) { var x = 640 + R() * 640, z = 330 + R() * 400, w = 16 + R() * 9, d = 15 + R() * 5, r = Math.hypot(w, d) / 2 * .86; if (hgt.town(x, z) < .8 || !clear(x, z, r + 9) || !place(x, z, r, 3)) continue; var a = Math.floor(R() * 4) * Math.PI / 2, ch = chunk(x, z), pair = PAIRS[j % 10], F = frame(x + Math.sin(a) * d / 2, GROUND, z + Math.cos(a) * d / 2, Math.sin(a), Math.cos(a)), tall = R() < .62, top = tall ? condo(F, w, d, 7 + Math.floor(R() * R() * 15), pair, j, ch.b, ch.g, true) : deco(F, w, d, 3, pair, j, ch.b, ch.g, true); shadowOf(x, z, GROUND + top, w * .5); }

    /* ---- Villen, Motels und Holzhäuser außerhalb der Stadt ---- */
    function villa(F, w, d, pair, B, G) { B.box(F, 0, -4, 0, w, 4.1, d, 0xf2e6de); B.box(F, 0, 0, 0, w, 3.6, d, 0xfff9f2, 0, 3, 1, true); B.box(F, 0, 3.6, .9, w + 1.8, .4, d + 1.8, 0xffffff); B.box(F, -w * .2, 4, -d * .15, w * .52, 3.3, d * .7, INK[pair[0]], 0, 3, 1, true); B.box(F, -w * .2, 7.3, -d * .15 + .6, w * .52 + 1.2, .35, d * .7 + 1.2, 0xffffff); G.box(F, 0, 3.7, .96, w + 1.8, .1, .06, INK[pair[1]]); pool(F, w * .24, 9.5, w * .34, 5.4, B); }
    function boards(F, w, d, B) { /* weißes Strandhaus mit Veranda */
      B.box(F, 0, .9, 0, w, 3.4, d, 0xffffff, 3, 3, 1, true); for (var e = 0; e < 9; e++) B.box(F, 0, 1.15 + e * .36, .04, w, .05, .05, 0xc6d8ea); B.box(F, 0, .55, 3.2, w + 1, .35, d + 4, 0xf4e4d0); [-1, 1].forEach(function (s) { for (var e = 0; e < 2; e++) B.box(F, s * (w / 2 - .1 - e * w * .3), -2, 3, .22, 6.2, .22, 0xffffff); }); B.box(F, 0, 1.75, 3.1, w + .8, .12, .12, 0xffffff); for (e = 0; e < Math.floor(w / .55); e++) B.box(F, -w / 2 + .3 + e * .55, .9, 3.08, .09, .9, .09, 0xffffff);
      B.quad(F(-w / 2 - .7, 4.1, 3.7), F(w / 2 + .7, 4.1, 3.7), F(w / 2 + .7, 6.4, -d / 2), F(-w / 2 - .7, 6.4, -d / 2), 0x9fd0e8); B.quad(F(w / 2 + .7, 4.1, -d - .7), F(-w / 2 - .7, 4.1, -d - .7), F(-w / 2 - .7, 6.4, -d / 2), F(w / 2 + .7, 6.4, -d / 2), 0x8cc0dc); [-1, 1].forEach(function (s) { var a = F(s * w / 2, 4.3, 0), b = F(s * w / 2, 4.3, -d), t = F(s * w / 2, 6.2, -d / 2); s > 0 ? B.quad(a, b, t, t, 0xffffff) : B.quad(b, a, t, t, 0xffffff); }); }
    function house(i, s, off, w, d, fn) { var q = P[(i + N) % N], fx = q.p.x + q.r.x * s * (q.wall + off), fz = q.p.z + q.r.z * s * (q.wall + off), ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, r = Math.hypot(w, d) / 2; if (!clear(cx, cz, r * .82 + 2) || hgt.shore(cx, cz) < r + 6 || !place(cx, cz, r, 2)) return; var y = Math.max(hgt(fx, fz), hgt(cx, cz), hgt(fx + oz * w / 2, fz - ox * w / 2), hgt(fx - oz * w / 2, fz + ox * w / 2)), ch = chunk(cx, cz); fn(frame(fx, y + .1, fz, ox, oz), ch); }
    for (i = 0; i < N; i += 13) { q = P[i]; if (q.town || q.via) continue; [-1, 1].forEach(function (s) { if (R() < .3) return; var hw = q.hwy > .3, coastSide = !hw && s < 0; if (coastSide) return; if (!hw && between(i, 16.3, 19.2) && R() < .5) house(i, s, 15 + R() * 10, 10, 7, function (F, ch) { boards(F, 10, 7, ch.b); }); else house(i, s, 24 + R() * 34, 15 + R() * 6, 10, function (F, ch) { villa(F, 16, 10, PAIRS[i % 10], ch.b, ch.g); }); }); }
    for (j = 0; j < 260; j++) { x = -420 + R() * 1300; z = -330 + R() * 1000; if (hgt.town(x, z) > 0 || hgt.shore(x, z) < 60 || !clear(x, z, 26) || !place(x, z, 11, 9)) continue; q = null; var a = Math.atan2(200 - x, 60 - z) + (R() - .5), y = Math.max(hgt(x, z), hgt(x + 7, z), hgt(x - 7, z), hgt(x, z + 7), hgt(x, z - 7)), ch = chunk(x, z); if (y - Math.min(hgt(x + 8, z), hgt(x - 8, z), hgt(x, z + 8), hgt(x, z - 8)) > 5) continue; villa(frame(x, y, z, Math.sin(a), Math.cos(a)), 15, 10, PAIRS[j % 10], ch.b, ch.g); }

    /* ---- Werbetafeln, Highway-Schilder, Tankstelle, Startbogen ---- */
    var stand = new Batch(), standG = new Batch();
    function board(i, s, off, id, size) { q = P[(i + N) % N]; var x = q.p.x + q.r.x * s * (q.wall + off), z = q.p.z + q.r.z * s * (q.wall + off); if (!clear(x, z, 6) || !place(x, z, 7)) return; var y = hgt(x, z), a = BK ? q.h - s * .32 : q.h + Math.PI + s * .32, F = frame(x, Math.max(y, q.p.y - 3), z, Math.sin(a), Math.cos(a)), w = size || 15, h = w / 2, b = 7.2; [-.3, .3].forEach(function (e) { stand.box(F, e * w, -5, -.3, .5, b + 5.4, .5, 0xf4ece6); }); stand.box(F, 0, b - .3, 0, w + .8, h + .6, .6, 0xffffff, null, null, 1, true); stand.quad(F(-w / 2, b, .04), F(w / 2, b, .04), F(w / 2, b + h, .04), F(-w / 2, b + h, .04), 0xffffff, 1, 20 + id % 8); standG.box(F, 0, b + h + .34, .08, w + .8, .12, .08, id % 2 ? INK.hot : INK.aqua); }
    [[19.9, 1], [.55, -1], [.92, 1], [1.62, -1], [1.86, 1], [2.55, -1], [3.35, 1], [16.35, 1], [17.55, 1], [18.75, 1], [19.45, 1]].forEach(function (e, n) { board(V(e[0]), e[1], 7.5, n + 2, n < 5 ? 17 : 14); }); board(V(.72), 1, 7.5, 1, 17);
    function gantry(i, lines, col) { q = P[i % N]; var w = q.wall, F = frame(q.p.x, q.p.y, q.p.z, DR * q.t.x, DR * q.t.z); [-1, 1].forEach(function (s) { stand.box(F, s * (w + 1.2), -2, .4, .8, 11.4, .8, 0xffffff); }); stand.box(F, 0, 8.6, .3, 2 * w + 3.2, .7, .6, 0xffffff); standG.box(F, 0, 8.45, .34, 2 * w + 3.2, .1, .1, INK.hot);
      lines.forEach(function (l, n) { var W = Math.min(11.5, 2 * w / lines.length - 1), X = (n - (lines.length - 1) / 2) * (W + .9), t = c.tex(cv(512, 192, function (x) { x.fillStyle = l[1]; x.fillRect(0, 0, 512, 192); x.strokeStyle = "#fff"; x.lineWidth = 8; x.strokeRect(9, 9, 494, 174); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 74px Hud, 'Arial Black', sans-serif"; x.fillText(l[0], 256, 72, 450); x.font = "700 40px Hud, Arial, sans-serif"; x.fillText(l[2], 256, 140, 440); }), 1, 1), m = c.add(new T.PlaneGeometry(W, W * .375), new T.MeshBasicMaterial({ map: t })), p = F(X, 9.1 + W * .19, .72); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + (BK ? 0 : Math.PI); signs.push(m.material); stand.box(F, X, 8.95, .7, W + .3, W * .375 + .3, .25, 0xffffff); }); }
    if (BK) { gantry(V(1.94), [["HIGHWAY 90", "#1f6fc0", "Freie Fahrt"], ["KÜSTE", "#ff5f98", "Runde beenden"]]); gantry(V(16.9), [["STRAND", "#18a7b0", "Links: Holzsteg"]]); } else { gantry(V(1.68), [["ZENTRUM", "#1f8f6a", "Ausfahrt rechts · 300 m"], ["PASTELLSTADT", "#1f6fc0", "Hotels · Strand"]]); gantry(V(19.86), [["HIGHWAY 90", "#1f6fc0", "Freie Fahrt"], ["KÜSTE", "#ff5f98", "Runde beenden"]]); gantry(V(13.52), [["STRAND", "#18a7b0", "Rechts: Holzsteg"]]); }
    (function start() { q = P[0]; var w = q.wall + 1.3, F = frame(q.p.x, q.p.y, q.p.z, DR * q.t.x, DR * q.t.z), n = 18; for (var i = 0; i < n; i++) { var a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n; [[0, INK.hot], [1.1, 0xffffff], [2, INK.aqua]].forEach(function (b, e) { var r0 = w + b[0], r1 = w + b[0] + 1, sy = .72; [.6, -.6].forEach(function (z) { var A = F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), z), B = F(r1 * Math.cos(a0), r1 * sy * Math.sin(a0), z), C = F(r1 * Math.cos(a1), r1 * sy * Math.sin(a1), z), D = F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), z); z > 0 ? stand.quad(A, B, C, D, b[1]) : stand.quad(B, A, D, C, b[1]); if (z > 0 && e !== 1) standG.quad(F((r0 + .42) * Math.cos(a0), (r0 + .42) * sy * Math.sin(a0), z + .05), F((r0 + .58) * Math.cos(a0), (r0 + .58) * sy * Math.sin(a0), z + .05), F((r0 + .58) * Math.cos(a1), (r0 + .58) * sy * Math.sin(a1), z + .05), F((r0 + .42) * Math.cos(a1), (r0 + .42) * sy * Math.sin(a1), z + .05), b[1]); }); stand.quad(F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), .6), F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), -.6), F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), -.6), F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), .6), b[1], .85); }); }
      var t = c.tex(cv(1024, 192, function (x) { var g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, "#ff4f98"); g.addColorStop(.5, "#ff8a4a"); g.addColorStop(1, "#28b8cc"); x.fillStyle = g; x.fillRect(0, 0, 1024, 192); x.fillStyle = "#ffffff"; for (var i = 0; i < 16; i++) for (var j = 0; j < 6; j++) if ((i + j) % 2 && (i < 3 || i > 12)) x.fillRect(i * 64, j * 32, 64, 32); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 104px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#5a1a70"; x.fillText("NEON DRIFT ’96", 517, 104, 620); x.fillStyle = "#fff"; x.fillText("NEON DRIFT ’96", 512, 98, 620); }), 1, 1), m = c.add(new T.PlaneGeometry(17, 3.2), new T.MeshBasicMaterial({ map: t })); var p = F(0, 9.6, .3); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + (BK ? 0 : Math.PI); signs.push(m.material); [-1, 1].forEach(function (s) { stand.box(F, s * 6.6, 9, .1, .14, 4, .14, 0xffffff); }); stand.box(F, 0, 7.85, .2, 17.4, 3.5, .3, 0xffffff); })();
    (function gas() { /* Tankstelle am Highway */ i = V(1.0); q = P[i]; var s = -1, d = q.wall + 24, x = q.p.x + q.r.x * s * d, z = q.p.z + q.r.z * s * d; if (!place(x, z, 22)) return; var y = Math.max(hgt(x, z), q.p.y - 1), F = frame(x, y, z, -q.r.x * s, -q.r.z * s); stand.box(F, 0, -5, 11, 36, 5.05, 26, 0xeaded8); stand.box(F, 0, 5, 9, 25, 1.1, 10, 0xffffff); standG.box(F, 0, 5.45, 9.06, 25, .22, .08, INK.hot); standG.box(F, 0, 5.1, 9.06, 25, .12, .08, INK.aqua); [-8, 8].forEach(function (e) { stand.box(F, e, 0, 4.5, .8, 5, .8, 0xffffff); stand.box(F, e + 2.4, 0, 4.6, 1, 1.9, .8, INK.hot); stand.box(F, e - 2.4, 0, 4.6, 1, 1.9, .8, INK.aqua); }); stand.box(F, 0, 0, -5, 22, 4.6, 8, 0xfff6ee, null, 3); stand.quad(F(-9, 0, -4.96), F(9, 0, -4.96), F(9, 4.5, -4.96), F(-9, 4.5, -4.96), 0xffffff, 1, 9); stand.box(F, 15, 0, 9, .8, 13, .8, 0xffffff); stand.box(F, 15, 9, 9.6, 6.2, 4.4, 1.2, INK.hot, null, null, 1, true); stand.quad(F(12.2, 9.3, 9.65), F(17.8, 9.3, 9.65), F(17.8, 12.1, 9.65), F(12.2, 12.1, 9.65), 0xffffff, 1, 21); })();

    /* ---- Palmen: Alleen am Highway und an der Uferstraße, Gruppen am Strand, Kübelpalmen in der Stadt ---- */
    var palms = [[], [], []], shadows = [], loose = [];
    function palm(kind, x, z, size, road, y) { var h = y == null ? hgt(x, z) : y; if (h < .5) return; var e = { x: x, y: h - .15, z: z, ry: R() * PI2, s: size, c: new T.Color().setHSL(.09 + R() * .16, .22, .82 + R() * .14) }; palms[kind].push(e); var tall = [15.5, 10.5, 8.2][kind] * size; if (road != null) shadows.push([x, z, h, tall, road, kind]); else if (y == null) loose.push([x, z, h, tall, -1, kind]); }
    function row(v0, v1, step, off, kind, sides) { for (var i = V(v0), last = V(v1), n = 0; i !== last && n < 900; i = (i + 1) % N, n++) if (n % step === 0) { var q = P[i]; sides.forEach(function (s) { if (c.inCutOpen(i, s) || c.inCutOpen(i + 2, s)) return; var d = s * (q.wall + off + R() * .8), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (clear(x, z, 1.1) && place(x, z, .8, .2)) palm(kind, x, z, .88 + R() * .3, i, Math.max(hgt(x, z), q.town ? Math.min(GROUND, q.p.y) : -9)); }); } }
    row(19.6, .98, 7, 3.4, 0, [-1, 1]); row(1.56, 1.93, 7, 3.4, 0, [-1, 1]); row(.98, 1.56, 7, 3.6, 0, [-1, 1]); row(2.2, 3.5, 8, 3.6, 2, [-1, 1]); row(4.75, 6.4, 7, 3.4, 2, [-1, 1]); row(10.2, 12.9, 7, 3.4, 2, [-1, 1]); row(13.05, 13.75, 5, 3.6, 0, [-1, 1]); row(16.3, 19.6, 6, 3.2, 1, [-1]); row(16.6, 19.5, 9, 4, 0, [1]);
    c.splits.forEach(function (sp) { for (var i = sp.nose + 7; i < sp.end - 4; i += 5) { var q = P[i]; palm(0, q.p.x, q.p.z, .9 + R() * .2, i, q.p.y + .4); } });
    decks.forEach(function (l) { palm(2, l[4][0], l[4][2], .85, null, l[4][1]); }); lonePalms.forEach(function (l) { palm(0, l[0], l[1], l[3], null, l[2]); }); palm(2, gapPalm[0], gapPalm[1], .9, null, gapPalm[2]);
    for (j = 0; j < 900 && palms[1].length < 330; j++) { x = BOX[0] + 200 + R() * 2100; z = -120 + R() * 1150; var sd = hgt.shore(x, z); if (sd < 9 || sd > 62 || !clear(x, z, 3.5) || !place(x, z, 1.2, 2.2)) continue; palm(R() < .72 ? 1 : 2, x, z, .85 + R() * .5, null); if (R() < .5) { var x2 = x + 2.5 + R() * 2, z2 = z + (R() - .5) * 5; if (clear(x2, z2, 3) && place(x2, z2, .9)) palm(1, x2, z2, .8 + R() * .4, null); } }
    for (j = 0; j < 900 && palms[2].length < 440; j++) { x = -520 + R() * 1700; z = -210 + R() * 950; if (hgt.shore(x, z) < 55 || !clear(x, z, 5) || !place(x, z, 1.4, 3)) continue; palm(R() < .4 ? 0 : 2, x, z, .8 + R() * .5, null); }
    var frond = c.tex(frondTex(cv), 1, 1); frond.wrapS = frond.wrapT = T.RepeatWrapping; var palmM = new T.MeshLambertMaterial({ map: frond, vertexColors: true, alphaTest: .42, side: T.DoubleSide }), sway = { value: 0 };
    palmM.onBeforeCompile = function (s) { s.uniforms.sway = sway; s.vertexShader = "uniform float sway;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;float up=smoothstep(3.,14.,position.y);transformed.x+=up*(.16*sin(sway*1.1+ph)+.07*sin(sway*2.7+ph*2.+position.z));transformed.y+=.05*up*sin(sway*2.1+position.x*2.+ph);\n#endif"); }; palmM.customProgramCacheKey = function () { return "coastPalm"; };
    palms.forEach(function (l, n) { var a = c.inst(palmGeo(n), palmM, l), b = c.inst(palmGeo(n, true), palmM, l); if (a) { a.userData.to = 165; b.userData.from = 165; } }); c.ticks.push(function (t) { sway.value = t; });

    /* ---- Palmenschatten auf der Fahrbahn: harte Balken am Mittag, lange Streifen am Abend ---- */
    var shT = c.tex(cv(128, 512, function (x) { x.fillStyle = "#000"; x.fillRect(0, 0, 128, 512); x.fillStyle = "#fff"; x.fillRect(59, 120, 10, 392); x.strokeStyle = "#fff"; x.lineCap = "round"; for (var i = 0; i < 17; i++) { var a = i / 17 * PI2, l = 46 + 14 * Math.sin(i * 5); x.lineWidth = 8; x.beginPath(); x.moveTo(64, 78); x.quadraticCurveTo(64 + Math.cos(a) * l * .6, 78 + Math.sin(a) * l * .9 - 10, 64 + Math.cos(a) * l, 78 + Math.sin(a) * l * 1.2 + 6); x.stroke(); for (var j = 2; j < 8; j++) { var u = j / 8, px = 64 + Math.cos(a) * l * u, py = 78 + Math.sin(a) * l * 1.1 * u; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px - Math.sin(a) * 9, py + Math.cos(a) * 9); x.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6); x.lineTo(px + Math.sin(a) * 9, py - Math.cos(a) * 9); x.stroke(); } } }), 1, 1); shT.colorSpace = "";
    function roadShadows(deg, cap) {
      var tiles = {}, pos, uv, idx, sx = -AZX, sz = -AZZ, tan = Math.tan(deg * Math.PI / 180);
      function surface(x, z, hint) { /* Höhe und Zone: 1 Fahrbahn, 2 Gehweg, 3 Gelände, 0 nichts */
        if (hint < 0) return [hgt(x, z) + .1, 3];
        var best = 1e9, bi = 0, m; for (m = -16; m <= 16; m++) { var q = P[(hint + m + N) % N], d = (q.p.x - x) * (q.p.x - x) + (q.p.z - z) * (q.p.z - z); if (d < best) { best = d; bi = (hint + m + N) % N; } }
        q = P[bi]; var dx = x - q.p.x, dz = z - q.p.z, dd = dx * q.r.x + dz * q.r.z, al = dx * q.t.x + dz * q.t.z, ad = Math.abs(dd), base = q.p.y + q.t.y * al - Math.tan(q.bank) * dd, wide = q.via ? .5 : q.town ? 5.5 : 2.1;
        if (ad < q.wall - .15) return [base + (ad < q.hw ? .05 * (1 - dd * dd / q.hw / q.hw) : -.02) + .075, ad > q.isl + .1 ? 1 : 0];
        if (ad > q.wall + .4 && ad < q.wall + wide) return [base + .05, dd > 0 && q.room < q.wall + 9 ? 0 : 2]; if (ad > q.wall + wide + .3 && !q.via && !q.town && q.room > 90) return [hgt(x, z) + .1, 3]; return [0, 0];
      }
      function strip(e) {
        var id = Math.floor(e[0] / 260) + ':' + Math.floor(e[1] / 260), tl = tiles[id] || (tiles[id] = [[], [], []]); pos = tl[0]; uv = tl[1]; idx = tl[2];
        var len = Math.min(cap, e[3] / tan), cw = e[5] === 0 ? 7 : 8.6, crown = e[5] === 0 ? 6.4 : 7.6, total = len + crown * .5, nu = 4, nv = Math.max(5, Math.ceil(total / 1.7)), grid = [], a, b;
        if (e[4] < 0) { nu = 2; nv = 4; if (clear(e[0], e[1], 120) || !clear(e[0] + sx * total * .5, e[1] + sz * total * .5, 7)) return; }
        for (b = 0; b <= nv; b++) for (a = 0; a <= nu; a++) { var t = total * b / nv, w = (a / nu - .5) * cw, x = e[0] + sx * t - sz * w, z = e[1] + sz * t + sx * w, s = surface(x, z, e[4]); grid.push([x, s[0], z, s[1], a / nu, t <= len - crown * .5 ? .74 * (t / Math.max(.1, len - crown * .5)) : .74 + .26 * (t - (len - crown * .5)) / crown]); }
        for (b = 0; b < nv; b++) for (a = 0; a < nu; a++) { var A = grid[b * (nu + 1) + a], B = grid[b * (nu + 1) + a + 1], C = grid[(b + 1) * (nu + 1) + a], D = grid[(b + 1) * (nu + 1) + a + 1]; if (!A[3] || B[3] !== A[3] || C[3] !== A[3] || D[3] !== A[3]) continue; var o = pos.length / 3; [A, B, C, D].forEach(function (g) { pos.push(g[0], g[1], g[2]); uv.push(g[4], g[5]); }); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      shadows.forEach(strip); loose.forEach(strip);
      var mat = new T.MeshBasicMaterial({ color: 0x1a2550, alphaMap: shT, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -170 }), grp = new T.Group(); grp.material = mat;
      Object.keys(tiles).forEach(function (id) { var m = new T.Mesh(c.geo(tiles[id][0], tiles[id][1], tiles[id][2]), mat); m.renderOrder = 1; m.name = "Palmenschatten"; grp.add(m); }); c.group.add(grp); return grp;
    }
    var shDay = roadShadows(47, 40), shLow = roadShadows(17, 34);

    /* ---- Blühende Büsche, Hecken, Felsen ---- */
    var br = rng(33), bush = new T.SphereGeometry(1, 11, 7), bp = bush.attributes.position; for (i = 0; i < bp.count; i++) { var l = 1 + .11 * Math.sin(bp.getX(i) * 6.1 + bp.getY(i) * 5.3) * Math.cos(bp.getZ(i) * 5.7 + bp.getX(i) * 2); bp.setXYZ(i, bp.getX(i) * l, bp.getY(i) * l * .84, bp.getZ(i) * l); } bush.computeVertexNormals();
    var bloom = c.tex(cv(512, 256, function (x) { x.fillStyle = "#12502c"; x.fillRect(0, 0, 512, 256); for (var n = 0; n < 5200; n++) { var f = n > 2600, px = br() * 512, py = br() * 256, clump = fbm(px * .02, py * .02); if (f && clump < .47) continue; x.fillStyle = f ? ["#ff6f9c", "#ff8fb4", "#f0407c", "#ffd0de"][n % 4] : ["#1f7a3c", "#2f9a48", "#48b85a"][n % 3]; x.beginPath(); x.arc(px, py, f ? 2.2 + br() * 2.6 : 2 + br() * 2.6, 0, 7); x.fill(); } }), 1, 1), bushM = new T.MeshLambertMaterial({ map: bloom });
    var bushes = []; for (i = 0; i < N; i += 5) { q = P[i]; if (q.via || q.town) continue; [-1, 1].forEach(function (s) { if (R() < .52 || c.inCutOpen(i, s)) return; var d = s * (q.wall + 4.6 + R() * 5), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (hgt.shore(x, z) < 22 || !clear(x, z, 2.6) || !place(x, z, 1.5)) return; var b = 1.1 + R() * 1.7; bushes.push({ x: x, y: hgt(x, z) + b * .35, z: z, ry: R() * 6, sx: b * 1.2, sy: b, sz: b * 1.1 }); }); }
    c.splits.forEach(function (sp) { for (var i = sp.nose + 4; i < sp.end - 3; i += 5) { var q = P[i]; bushes.push({ x: q.p.x, y: q.p.y + .8, z: q.p.z, ry: i, sx: 1.25, sy: .8, sz: 1.7 }); } });
    c.inst(bush, bushM, bushes);
    var rockG = new T.IcosahedronGeometry(1, 1), rp = rockG.attributes.position, rc = []; for (i = 0; i < rp.count; i++) { l = .78 + .4 * Math.abs(Math.sin(rp.getX(i) * 5.3 + rp.getY(i) * 3.1 + rp.getZ(i) * 6.7)); rp.setXYZ(i, rp.getX(i) * l, rp.getY(i) * l, rp.getZ(i) * l); } rockG.computeVertexNormals(); for (i = 0; i < rp.count; i += 3) { var g = .8 + br() * .35; for (j = 0; j < 3; j++) rc.push(.42 * g, .33 * g, .34 * g); } rockG.setAttribute("color", new T.Float32BufferAttribute(rc, 3));
    var rocks = []; for (j = 0; j < 900 && rocks.length < 120; j++) { x = BOX[0] + 250 + R() * 1300; z = 100 + R() * 1000; sd = hgt.shore(x, z); if (sd < -16 || sd > 5 || fbm(x * .013, z * .013) < .5 || !clear(x, z, 6)) continue; var b = 1 + R() * R() * 4; rocks.push({ x: x, y: Math.max(-1, hgt(x, z)) + b * .15, z: z, rx: R() * 3, ry: R() * 6, sx: b * 1.3, sy: b, sz: b }); }
    /* Felsinsel unter dem Leuchtturm */
    for (j = 0; j < 34; j++) { var a = R() * PI2, d = Math.sqrt(R()) * 21, b = 3 + R() * 5; rocks.push({ x: LX + 3 + Math.cos(a) * d, y: 1.6 - d * .15 + R(), z: LZ + Math.sin(a) * d, rx: R(), ry: R() * 6, sx: b * 1.4, sy: b * .8, sz: b * 1.2 }); } c.inst(rockG, plainM, rocks);

    /* ---- Strandleben ---- */
    var shade = new T.ConeGeometry(1.9, .75, 10, 1, true).toNonIndexed(), sc = []; shade.translate(0, 2.35, 0); for (i = 0; i < shade.attributes.position.count; i += 3) { var on = (i / 3 >> 1) % 2; for (j = 0; j < 3; j++) sc.push(1, on ? 1 : .28, on ? 1 : .5); } shade.setAttribute("color", new T.Float32BufferAttribute(sc, 3)); shade.deleteAttribute("uv"); shade.computeVertexNormals();
    var pole = c.tint(new T.CylinderGeometry(.05, .05, 2.5, 5).translate(0, 1.2, 0), 0xffffff), umbrella = c.merge([shade, pole]), towelG = c.merge([c.tint(new T.BoxGeometry(.85, .12, 2).translate(0, .3, 0), 0xffffff), c.tint(new T.BoxGeometry(.85, .1, .8).rotateX(-.7).translate(0, .55, -1.2), 0xffffff)]);
    var um = [], tw = []; decks.forEach(function (l) { l.forEach(function (a, n) { (n === 4 ? tw : n % 2 ? tw : um).push({ x: a[0], y: a[1], z: a[2], ry: n, c: [0xffffff, 0xffd23c, 0xaef0ff, 0xff7fae, 0xffffff][n] }); }); }); for (j = 0; j < 1500 && um.length < 210; j++) { x = -640 + R() * 1800; z = 60 + R() * 900; sd = hgt.shore(x, z); if (sd < 9 || sd > 25 || !clear(x, z, 3) || !place(x, z, 1.7, 1.3)) continue; var y = hgt(x, z); um.push({ x: x, y: y, z: z, ry: R() * 6, rz: (R() - .5) * .2, c: [0xffffff, 0xfff0a0, 0xaef0ff][j % 3] }); tw.push({ x: x + 1.2, y: y, z: z + .4, ry: Math.atan2(-.5, .8) + R() * .4, c: [0xff7fae, 0x4fcbd6, 0xffd23c, 0xffffff][j % 4] }); }
    var softM = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); c.inst(umbrella, softM, um); c.inst(towelG, softM, tw);
    /* bunte Rettungsschwimmer-Häuschen */
    function hut(x, z, n) { sd = hgt.shore(x, z); if (sd < 6 || !clear(x, z, 6) || !place(x, z, 4)) return; var a = PAIRS[n % 10], y = hgt(x, z), e = 4, gx = hgt.shore(x + e, z) - hgt.shore(x - e, z), gz = hgt.shore(x, z + e) - hgt.shore(x, z - e), l = Math.hypot(gx, gz) || 1, F = frame(x, y, z, -gx / l, -gz / l); [-1, 1].forEach(function (s) { [-.6, -3.2].forEach(function (d) { stand.box(F, s * 1.6, -1, d, .22, 3, .22, 0xffffff); }); }); stand.box(F, 0, 2, .8, 5, .22, 5.4, INK[a[1]]); stand.box(F, 0, 2.2, -.6, 3.3, 2.5, 3.2, INK[a[0]], null, null, 1, true); stand.quad(F(-1.1, 3.1, -.56), F(1.1, 3.1, -.56), F(1.1, 4.2, -.56), F(-1.1, 4.2, -.56), INK.glass, 1.2); stand.box(F, 0, 4.7, .5, 4.4, .24, 5.2, 0xffffff); stand.box(F, 0, 4.94, -.6, 2.4, .3, 2.6, INK[a[1]]); for (var m = 0; m < 6; m++) stand.box(F, 1.9, 1.7 - m * .34, 1.2 + m * .5, 1, .12, .5, 0xffffff); stand.box(F, -2.2, 2.2, .7, .1, 4.4, .1, 0xffffff); stand.quad(F(-2.15, 5.6, .7), F(-.7, 5.6, .7), F(-.7, 6.5, .7), F(-2.15, 6.5, .7), INK.hot); }
    for (i = V(13.1), n0 = 0; i < V(13.7); i += 15) { q = P[i]; hut(q.p.x - q.r.x * (q.wall + 28), q.p.z - q.r.z * (q.wall + 28), n0++); } var n0; for (i = V(16.4); i < V(19.3); i += 24) { q = P[i]; hut(q.p.x - q.r.x * (q.wall + 24), q.p.z - q.r.z * (q.wall + 24), n0++); } hut(620, 752, 3); hut(330, 758, 6); hut(700, 756, 1);
    /* Holzpfähle unter dem Steg */
    var pile = []; var sc2 = c.cuts[1]; for (i = 6; i < sc2.N - 8; i += 4) { q = sc2.P[i]; [-1, 1].forEach(function (s) { var x = q.p.x + q.r.x * s * 6.6, z = q.p.z + q.r.z * s * 6.6, y0 = Math.max(-5, hgt(x, z)) - .8; if (q.p.y - y0 > 1.9) pile.push({ x: x, y: (q.p.y - .7 + y0) / 2, z: z, sx: 1, sy: q.p.y - .7 - y0, sz: 1 }); }); } c.inst(new T.CylinderGeometry(.24, .28, 1, 7), new T.MeshLambertMaterial({ color: 0x9a7258 }), pile);
    /* Segelboote und Yachten */
    var sailB = new Batch(); for (j = 0; j < 90 && sailB.f.length < 2400; j++) { x = -900 + R() * 1900; z = 760 + R() * 900; if (z < 1255 ? hgt.shore(x, z) > -55 : false) continue; if (!place(x, z, 24) || !clear(x, z, 26)) continue; var a = R() * PI2, F = frame(x, .1, z, Math.sin(a), Math.cos(a)), g = 1.3 + R() * 1.3; if (j % 4) { sailB.box(F, 0, 0, 1 * g, 7.4 * g, .9 * g, 2 * g, 0xffffff); sailB.box(F, 0, .9 * g, .08, .16, 11 * g, .16, 0xf4e8dc); [[.3, 4.4, 10], [-.3, -3.4, 8.4]].forEach(function (e) { var A = F(e[0] * g, 1.7 * g, 0), B = F(e[1] * g, 1.7 * g, .5 * g), C = F(e[0] * g, e[2] * g + 1.5 * g, 0); sailB.quad(A, B, C, C, 0xffffff); sailB.quad(B, A, C, C, 0xf2f6ff); }); } else { sailB.box(F, 0, 0, 1.6 * g, 11 * g, 1.5 * g, 3.2 * g, 0xffffff); sailB.box(F, -.8 * g, 1.5 * g, 1.2 * g, 6 * g, 1.2 * g, 2.4 * g, 0xffffff); sailB.box(F, -.6 * g, 1.8 * g, 1.24 * g, 5.4 * g, .5 * g, 2.48 * g, INK.glass); sailB.box(F, -1.4 * g, 2.7 * g, 1 * g, 3 * g, .9 * g, 2 * g, 0xffffff); } } var boats = sailB.mesh(plainM); if (boats) c.group.add(boats);

    /* ---- Straßenlampen: geschwungene weiße Masten mit rosa Leuchtkugeln ---- */
    var mastP = [], bulb = [], arm = []; for (i = 5; i < N; i += 15) { q = P[i]; if (q.isl > .1) continue; s = (i / 15 | 0) % 2 ? 1 : -1; if (c.inCutOpen(i, s) || c.inCutOpen(i + 1, s) || c.inCutOpen(i - 1, s) || s > 0 && q.room < q.wall + 2.4) continue; var d = s * (q.wall + .75), b = [q.p.x + q.r.x * d, q.p.y - .6, q.p.z + q.r.z * d], e = s * (q.wall - 2.2); mastP.push({ x: b[0], y: b[1] + 4.2, z: b[2], sx: 1, sy: 8.4, sz: 1 }); var top = [b[0], b[1] + 8.2, b[2]], tip = [q.p.x + q.r.x * e, q.p.y + 8.3, q.p.z + q.r.z * e]; arm.push([top, tip, .11, .11]); bulb.push({ x: tip[0], y: tip[1] - .2, z: tip[2] }); }
    c.inst(new T.CylinderGeometry(.09, .16, 1, 7), new T.MeshLambertMaterial({ color: 0xffffff }), mastP); c.struts(arm, new T.MeshLambertMaterial({ color: 0xffffff })); var bulbM = new T.MeshBasicMaterial({ color: 0xfff0dc }); c.inst(new T.SphereGeometry(.36, 8, 6), bulbM, bulb);
    var halo = c.glows(bulb.map(function (b) { return [b.x, b.y, b.z]; }), 5.2, 0xffb48c, 0);
    var cg = new T.CylinderGeometry(.22, 3.6, 7.9, 14, 1, true).translate(0, -4.1, 0), cp = cg.attributes.position, cc = []; for (i = 0; i < cp.count; i++) { var up = cp.getY(i) > -4 ? 1 : 0; cc.push(up, .72 * up, .55 * up); } cg.setAttribute("color", new T.Float32BufferAttribute(cc, 3)); cg.deleteAttribute("uv");
    var coneU = { o: { value: 0 } }, coneM = new T.ShaderMaterial({ uniforms: coneU, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, vertexShader: "attribute vec3 color;varying vec3 c,n,e;void main(){c=color;vec4 w=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;m=mat3(instanceMatrix)*m;\n#endif\nw=modelViewMatrix*w;n=normalMatrix*m;e=-w.xyz;gl_Position=projectionMatrix*w;}",
      fragmentShader: "uniform float o;varying vec3 c,n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*c*(f*f*(3.-2.*f))*o*smoothstep(1.,9.,length(e)),1.);}" }), cones = c.inst(cg, coneM, bulb); if (cones) { cones.renderOrder = 4; c.ticks.push(function () { cones.visible = coneU.o.value > .01; }); }
    /* Telefonmasten mit Leitungen am Highway */
    var wires = [], poles = [], prev = null; for (n0 = 0, i = V(19.7); n0 < 26; n0++, i += 13) { q = P[i % N]; var d = -(q.wall + 9), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (!clear(x, z, 3) || q.hwy < .3) { prev = null; continue; } var y = hgt(x, z); poles.push({ x: x, y: y + 5.2, z: z, sx: .22, sy: 11.6, sz: .22 }); poles.push({ x: x, y: y + 10, z: z, ry: q.h, sx: 2.6, sy: .16, sz: .16 }); var cur = [-1.1, 1.1].map(function (e) { return [x + q.r.x * e, y + 10.1, z + q.r.z * e]; }); if (prev) for (j = 0; j < 2; j++) { var A = prev[j], C = cur[j], M = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - 1, (A[2] + C[2]) / 2]; wires.push([A, M, .07, .07], [M, C, .07, .07]); } prev = cur; }
    c.inst(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0x7a5a50 }), poles); c.struts(wires, new T.MeshLambertMaterial({ color: 0x6a6080 }), new T.BoxGeometry(1, 1, 1));

    /* ---- Luftschiff mit Werbung ---- */
    var ship = new T.Group(), sb = new Batch(), sF = frame(0, 0, 0, 0, 1); for (i = 0; i < 9; i++) { var f0 = i / 9, f1 = (i + 1) / 9, r0 = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(f0 * 2 - 1, 2))), r1 = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(f1 * 2 - 1, 2))); for (j = 0; j < 14; j++) { var a0 = j / 14 * PI2, a1 = (j + 1) / 14 * PI2, X0 = (f0 - .5) * 44, X1 = (f1 - .5) * 44; sb.quad([X0, r0 * Math.sin(a0), r0 * Math.cos(a0)], [X1, r1 * Math.sin(a0), r1 * Math.cos(a0)], [X1, r1 * Math.sin(a1), r1 * Math.cos(a1)], [X0, r0 * Math.sin(a1), r0 * Math.cos(a1)], j % 7 === 3 ? INK.aqua : i < 2 || i > 6 ? INK.hot : 0xfff6ee); } }
    sb.box(sF, 0, -9.2, 1.2, 7, 2, 2.4, 0xffffff); [[0, 1], [0, -1]].forEach(function (e) { sb.box(sF, -19, e[1] > 0 ? 3 : -8.6, .2, 6, 5.6, .4, INK.hot); }); sb.box(sF, -19, -.2, 8, 6, .4, 16, INK.hot); ship.add(sb.mesh(plainM)); var banner = c.tex(cv(1024, 192, function (x) { x.clearRect(0, 0, 1024, 192); x.fillStyle = "#5a2ad0"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 150px Hud, 'Arial Black', sans-serif"; x.fillText("NEON DRIFT", 512, 100, 980); }), 1, 1); [1, -1].forEach(function (s) { var m = new T.Mesh(new T.PlaneGeometry(24, 4.5), new T.MeshBasicMaterial({ map: banner, transparent: true })); m.position.set(0, .4, s * 7.7); if (s < 0) m.rotation.y = Math.PI; ship.add(m); }); c.group.add(ship); c.ticks.push(function (t) { var a = t * .012 + 2.2; ship.position.set(360 + Math.cos(a) * 420, 122 + Math.sin(t * .2) * 3, 420 + Math.sin(a) * 300); ship.rotation.y = -a - Math.PI / 2; });

    Object.keys(chunks).forEach(function (id) { var h = chunks[id].b.mesh(houseM), g = chunks[id].g.mesh(glowM); if (h) { h.name = "Häuser " + id; c.group.add(h); } if (g) c.group.add(g); });
    var pm = paint.mesh(paintM); if (pm) { pm.name = "Markierung"; pm.userData.cast = false; c.group.add(pm); } neonM.color.setScalar(1.5);
    c.group.add(stand.mesh(houseM)); c.group.add(standG.mesh(glowM)); var am = arcs.mesh(plainM); if (am) c.group.add(am);

    /* ================= Lichtsteuerung ================= */
    var sunlight = null, link = null, now = 0, from = 0, goal = 0, clock = 1, CA = new T.Color(), CB = new T.Color(), look = { dusk: 0, mist: 0, sun: [0, 1, 0], deep: new T.Color(), high: new T.Color(), shadow: new T.Vector3() }, last = null;
    /* Fahrzeuge kennen die Schattenkarte nicht. Steht der Spieler im Schatten eines Hauses, dimmt die Sonne für alle Wagen, die Kulisse gleicht es wieder aus. */
    var exposure = 1; function shadeCars(cam, h) { var e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, x = cam.position.x - e[8] / l * 9, z = cam.position.z - e[10] / l * 9, y = cam.position.y - 1.6, d = sunAt(lerp(CASTDEG[Math.min(1, Math.floor(now))], CASTDEG[Math.min(1, Math.floor(now)) + 1], now - Math.min(1, Math.floor(now)))), lh = Math.hypot(d[0], d[2]), ux = d[0] / lh, uz = d[2] / lh, tan = d[1] / lh, want = 1;
      for (var i = 0; i < blockers.length; i++) { var o = blockers[i], ax = o[0] - x, az = o[1] - z, u = ax * ux + az * uz; if (u < 1 || u > 260) continue; var side = Math.abs(ax * uz - az * ux), gap = o[2] - y - tan * Math.max(0, u - o[3]); if (gap > 0 && side < o[3] + 1.5) want = Math.min(want, 1 - .62 * ss(0, 3, gap) * ss(o[3] + 1.5, o[3] - 1, side)); }
      exposure += (want - exposure) * Math.min(1, h * 7); link.sun.intensity = baseSun * exposure; sunlight.U.ndExp.value.x = 1 / exposure; }
    var baseSun = 1;
    function mixC(out, a, b, t) { return out.setHex(a).lerp(CB.setHex(b), t); }
    function apply(v) {
      var a = Math.min(1, Math.floor(v)), t = v - a, A = LIGHT[a], B = LIGHT[a + 1], W = WORLD, near = v < .5 ? 0 : v < 1.5 ? 1 : 2, num = function (k) { return lerp(A[k], B[k], t); }, i;
      for (i = 0; i < 3; i++) W.sun[i] = lerp(A.sun[i], B.sun[i], t); var l = Math.hypot(W.sun[0], W.sun[1], W.sun[2]); for (i = 0; i < 3; i++) look.sun[i] = W.sun[i] /= l;
      c.sky.U.a.value = c.sky.maps[a]; c.sky.U.b.value = c.sky.maps[a + 1]; c.sky.U.m.value = t; c.sky.mesh.material.map = c.sky.maps[near];
      if (sunlight) { sunlight.mix(a, t); var Z = sunlight.U; Z.ndSun.value.fromArray(W.sun); Z.ndSkA.value = c.sky.maps[a]; Z.ndSkB.value = c.sky.maps[a + 1]; Z.ndExp.value.w = t; Z.ndSP.value.z = lerp(A.cloud, B.cloud, t); Z.ndExp.value.z = lerp(A.bounce, B.bounce, t); mixC(Z.ndAmb.value, A.amb, B.amb, t); look.shaft = { U: Z, color: mixC(look.shaftC || (look.shaftC = new T.Color()), A.sunC, B.sunC, t), power: lerp(A.shaft, B.shaft, t) }; }
      look.dusk = num("dusk"); look.mist = num("mist"); mixC(look.deep, A.deep, B.deep, t); mixC(look.high, A.high, B.high, t); look.shadow.set(lerp(A.shadow[0], B.shadow[0], t), lerp(A.shadow[1], B.shadow[1], t), lerp(A.shadow[2], B.shadow[2], t));
      var S = hgt.sea; mixC(S.deep.value, A.sea[0], B.sea[0], t); mixC(S.flat.value, A.sea[1], B.sea[1], t); mixC(S.hor.value, A.sea[2], B.sea[2], t); mixC(S.glint.value, A.sea[3], B.sea[3], t).multiplyScalar(lerp(A.sea[4], B.sea[4], t)); S.sun.value.fromArray(W.sun); mixC(S.fogC.value, A.fog, B.fog, t); S.fogR.value.set(num("near"), num("far")); W.fog[2] = num("far");
      var gl = num("glow"); glowM.color.setScalar(gl); neonM.color.setScalar(lerp(A.neon, B.neon, t)); look.bloom = lerp(A.bloom, B.bloom, t); if (coneU) coneU.o.value = .34 * ss(.35, 1.5, v); paintM.color.setScalar(lerp(1.05, 1.5, Math.min(1, v))); if (beamM) beamM.opacity = .5 * ss(.4, 1.6, v); bulbM.color.setRGB(1 * gl, .82 * gl, .66 * gl); houseM.emissiveIntensity = num("win"); muralM.emissiveIntensity = .12 + num("win") * .3; signs.forEach(function (m) { m.color.setScalar(.95 + .25 * num("win")); }); if (halo) { halo.material.opacity = .34 * ss(.3, 1.4, v); halo.visible = v > .3; }
      shDay.material.opacity = lerp(A.shade[0], B.shade[0], t); shLow.material.opacity = lerp(A.shade[1], B.shade[1], t); shDay.visible = shDay.material.opacity > .01; shLow.visible = shLow.material.opacity > .01;
      if (link) { link.scene.fog.color.copy(S.fogC.value); link.scene.fog.near = num("near"); link.scene.fog.far = num("far"); mixC(link.sun.color, A.sunC, B.sunC, t); baseSun = num("sunI"); link.sun.intensity = baseSun * exposure; mixC(link.hemi.color, A.hemi[0], B.hemi[0], t); mixC(link.hemi.groundColor, A.hemi[1], B.hemi[1], t); link.hemi.intensity = lerp(A.hemi[2], B.hemi[2], t); link.U.ndDry.value = num("dry"); link.scene.userData.look = look; link.coat.sky.value = c.sky.maps[near]; link.coat.sun = W.sun; if (link.K.env !== c.sky.envs[near]) { link.K.env = c.sky.envs[near]; link.scene.environment = c.sky.envs[near]; } }
      now = v;
    }
    c.ticks.push(function (t, camera) { var h = last == null ? 0 : clamp(t - last, 0, .1); last = t; if (sunlight) { sunlight.U.ndSP.value.w = t; if (link && camera) shadeCars(camera, h); } if (clock < 1) { clock = Math.min(1, clock + h / 5); apply(lerp(from, goal, ss(0, 1, clock))); } });
    var ctl = { bind: function (scene, sun, hemi, U, coat, K) { link = { scene: scene, sun: sun, hemi: hemi, U: U, coat: coat, K: K }; if (!sunlight && c.R) { sunlight = new Sunlight(c.R, c.group); sunlight.U.ndCloud = U.ndRain; sunlight.cover(); } apply(now); }, phase: function (n, cut) { goal = clamp(n, 0, 2); if (cut) { clock = 1; apply(goal); } else { from = now; clock = 0; } }, get value() { return now; }, names: LIGHT.map(function (l) { return l.name; }), free: function () { if (sunlight) sunlight.free(); }, blockers: blockers };
    apply(0); return ctl;
  }

  return { TRACK: TRACK, path: path, guide: guide, settle: settle, seams: seams, aprons: aprons, lane: lane, WORLD: WORLD, sky: sky, rail: rail, walk: walk, surfaces: surfaces, pbr: pbr, verge: verge, ground: ground, scenery: scenery, prop: prop, parasols: parasols,
    /* gemeinsame Bausteine, auch für skyline.js und muenster.js */ kit: { palmGeo: palmGeo, frondTex: frondTex, fbm: fbm, toHalf: toHalf, Sunlight: Sunlight } };
})();
