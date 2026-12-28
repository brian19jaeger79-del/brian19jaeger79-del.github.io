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

  var TRACK = { n: "Küstenstraße", info: "Highway, Pastellstadt & Palmenstrand", laps: 3, bank: .065, weather: "none", coast: true, startX: -190,
    cuts: [{ v0: 7.95, v1: 10.86, side: 1, lift: 0, name: "POOL-PASSAGE", via: [[1010, 466, 10.6], [1062, 506, 7.2]], out: [[40, 13.5], [20, 6.6]] }, { v0: 13.62, v1: 16.55, side: 1, lift: 0, name: "HOLZSTEG", via: [[770, 742, 4.9], [650, 733, 3.9], [500, 729, 3.6], [360, 734, 3.7], [230, 748, 4.2], [140, 768, 5.2]], out: [[62, 18], [28, 7]] }],
    splits: [{ v0: 1.06, v1: 1.5, extra: 9.2, isl: 3.2, kind: "palms", name: "PALMENALLEE" }],
    crests: [{ v: 18.2, span: .049, h: 4.25 }], catchers: [], narrows: [] };

  /* Leitpunkte der Abkürzungen: eigener Verlauf quer durch den Block bzw. über den Strand */
  function guide(cd, k, q0, p1, merge, q4) {
    return [q0, p1].concat(cd.via.map(function (v) { return new T.Vector3(v[0], v[2], v[1]); }), cd.out.map(function (m) { return merge(m[0], m[1]); }), [q4]);
  }

  /* ================= Licht: drei Stimmungen, eine pro Runde =================
     Die Himmelsrichtung der Sonne bleibt gleich (Südwest, über dem Meer), nur ihre Höhe ändert sich. */
  var AZX = -.8, AZZ = .6;
  function sunAt(deg) { var a = deg * Math.PI / 180, c = Math.cos(a); return [AZX * c, Math.sin(a), AZZ * c]; }
  var LIGHT = [
    { name: "Mittag", sun: sunAt(47), sunC: 0xfff0d6, sunI: 2.55, hemi: [0xc2daf8, 0xaeb2d6, 1.2], fog: 0x86c2ea, near: 380, far: 1900,
      dusk: 0, mist: .10, deep: 0x7fc0ea, high: 0xffffff, shadow: [.93, .985, 1.10], glow: .9, win: .0, dry: 0, shade: [.62, 0],
      sea: [0x0a49a8, 0x23b8d4, 0x7fc4ee, 0xffffff, .55] },
    { name: "Dämmerung", sun: sunAt(13), sunC: 0xffa6cf, sunI: 2.0, hemi: [0xcfa0ff, 0xa0788c, 1.7], fog: 0xf0a4d2, near: 230, far: 1700,
      dusk: .56, mist: .24, deep: 0xc870c0, high: 0xffe9fa, shadow: [1.02, .9, 1.18], glow: 2.5, win: 1.15, dry: .34, shade: [0, .42],
      sea: [0x5a3aa8, 0xa86ad0, 0xf2a0cc, 0xffd6ee, .9] },
    { name: "Sonnenuntergang", sun: sunAt(8.5), sunC: 0xff7a3c, sunI: 2.6, hemi: [0xb070c8, 0x8a4a4c, 1.4], fog: 0xe05a62, near: 200, far: 1650,
      dusk: 1, mist: .30, deep: 0xa83a62, high: 0xffe2cc, shadow: [1.0, .88, 1.16], glow: 3.1, win: 1.7, dry: .62, shade: [0, .5],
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
    S.concrete = mk(tex(tiles, 1, 1), .8, 0, .02); S.cobble = mk(tex(planks, 1, 1), .85, 0, .02);
  }
  /* Randstreifen: Gehweg neben der Brüstung, danach Kante bis zum Gelände */
  function verge(q, s) {
    var h = q.hw, w = q.wall, wide = q.via ? .55 : q.town ? 5.6 : 2.2;
    return [[s * (h - .05), -.015, 0], [s * w, -.03, 1], [s * (w + wide), -.03, 1 + wide * .32], [s * (w + wide + .1), q.via ? -1.5 : q.skirt || -2.6, 2 + wide * .32]];
  }

  /* ================= Gelände, Küstenlinie, Meer ================= */
  function toHalf(v) { if (v === 0) return 0; var s = v < 0 ? 0x8000 : 0; v = Math.abs(v); var e = Math.floor(Math.log2(v)); if (e < -14) return s; return s | (e + 15) << 10 | Math.min(1023, Math.round((v / Math.pow(2, e) - 1) * 1024)); }
  function noise2(x, y) { function h(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); } var a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h(a, b) * (1 - f) + h(a + 1, b) * f) * (1 - g) + (h(a, b + 1) * (1 - f) + h(a + 1, b + 1) * f) * g; }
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
    var mat = new T.MeshLambertMaterial({ vertexColors: true, map: grain }), blocks = 5, bx = Math.ceil((gw - 1) / 7), bz = Math.ceil((gh - 1) / blocks);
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

  /* ---------- Fassadenbogen: ein Bild für alle Häuser, ein zweites für das Abendlicht ---------- */
  var SHOPS = [["TAPE DECK", "#ff4f98", "VIDEO & HIFI"], ["CAFÉ LIMON", "#1ba39c", "ESPRESSO BAR"], ["SURF & SONNE", "#2f7fe0", "BOARDS · BIKINIS"], ["ARCADE 2000", "#7a3fd0", "25 AUTOMATEN"], ["ROLLER DISCO", "#ff7a30", "FR & SA"], ["FOTO 1H", "#e8b400", "FILME · RAHMEN"], ["GELATO", "#ff7fa8", "18 SORTEN"], ["BAR AZUR", "#1f5fa8", "HAPPY HOUR"]];
  var HOTELS = [["AZURO", "#ff4fa0"], ["SOLARA", "#ffb020"], ["CORALINA", "#ff6a50"], ["VELA", "#28c8e0"], ["MARISOL", "#c45cff"], ["LAGUNA", "#20d0a0"], ["PALMIRA", "#ff4f7a"], ["BAHIA 9", "#4f8cff"]];
  var ADS = [["PIXEL COLA", "kalt. kälter. pixel.", "#ff3f86", "#ffe14a"], ["RADIO SUNSET 98.6", "nur Sommerhits", "#ff8a30", "#5a2a9c"], ["WALKTAPE", "Musik für unterwegs", "#18b7c9", "#fff3d8"], ["NEON DRIFT ’96", "Küstenrennen · Sonntag", "#5a2ad0", "#ff5fa0"], ["AQUA PARK", "Ausfahrt 7", "#1f7fe0", "#ffffff"], ["MODEM 14.4", "schnell wie nie", "#2a2f45", "#6ff0d0"], ["SONNENMILCH 12", "ohne Streifen", "#ffd23c", "#ff5f7a"], ["MOTEL PALMA", "Pool · Farb-TV", "#ff6fae", "#fff6c0"]];
  function atlas(cv, lit) {
    return cv(2048, 2048, function (x) {
      var r = rng(41), i, j, f, W = 512;
      x.fillStyle = lit ? "#000" : "#fff"; x.fillRect(0, 0, 2048, 2048);
      function box(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
      function pane(a, b, w, h) { var on = r();
        if (lit) { if (on < .55) { var g0 = x.createLinearGradient(0, b, 0, b + h); g0.addColorStop(0, on < .16 ? "#ff9ad0" : on < .24 ? "#8fe6ff" : "#ffc878"); g0.addColorStop(1, "#8a4a28"); x.fillStyle = g0; x.fillRect(a, b, w, h); } return; }
        var g = x.createLinearGradient(a, b, a + w * .5, b + h); g.addColorStop(0, "#7fc4ec"); g.addColorStop(.45, "#3f86bf"); g.addColorStop(1, "#1f4a7c"); x.fillStyle = g; x.fillRect(a, b, w, h);
        x.fillStyle = "#ffffff50"; x.beginPath(); x.moveTo(a + w * .1, b + h); x.lineTo(a + w * .42, b); x.lineTo(a + w * .6, b); x.lineTo(a + w * .28, b + h); x.fill(); if (on > .8) box("#fff4e4c0", a, b, w, h * .4); }
      /* 0: Art déco, 1: Appartements, 2: Hochhaus mit Balkonen, 3: ruhige Seitenwand – je 4 Achsen × 4 Geschosse */
      for (f = 0; f < 4; f++) for (i = 0; i < 4; i++) {
        var y = f * 128;
        for (var s = 0; s < 4; s++) { var X = s * W + i * 128;
          if (s === 0) { if (!lit) { box("#00000012", X, y + 122, 128, 6); box("#ffffff", X + 12, y + 24, 104, 72); } pane(X + 18, y + 30, 28, 60); pane(X + 50, y + 30, 28, 60); pane(X + 82, y + 30, 28, 60); if (!lit) box("#00203a30", X + 18, y + 30, 92, 7); }
          if (s === 1) { if (!lit) { box("#0000000e", X, y + 120, 128, 8); box("#ffffff", X + 26, y + 22, 76, 82); } pane(X + 32, y + 28, 30, 70); pane(X + 66, y + 28, 30, 70); if (!lit) { for (j = 0; j < 9; j++) box("#ffffff", X + 24 + j * 10, y + 76, 3, 30); box("#ffffff", X + 20, y + 74, 88, 5); } }
          if (s === 2) { pane(X + 5, y + 26, 57, 86); pane(X + 66, y + 26, 57, 86); if (!lit) { box("#ffffff", X, y + 112, 128, 16); box("#e4ecf2", X, y + 82, 128, 30); box("#9fc4dcb0", X + 6, y + 86, 116, 24); } }
          if (s === 3) { if (!lit) box("#0000000c", X, y + 124, 128, 4); if (i === 1 || i === 2) { if (!lit) box("#ffffff", X + 40, y + 36, 48, 52); pane(X + 45, y + 41, 38, 42); } }
        } }
      /* Ladenzeilen */
      SHOPS.forEach(function (q, n) { var a = n % 4 * 512, b = 512 + (n >> 2) * 256;
        if (!lit) { box("#fff6ee", a, b, 512, 256); box(q[1], a, b + 6, 512, 70); }
        var g = x.createLinearGradient(0, b + 90, 0, b + 246); g.addColorStop(0, lit ? "#ffd8a0" : "#3c6f98"); g.addColorStop(1, lit ? "#c06a50" : "#163a5c"); x.fillStyle = g; x.fillRect(a + 14, b + 92, 322, 150); x.fillRect(a + 372, b + 92, 122, 164);
        for (i = 0; i < 26; i++) { x.fillStyle = ["#ff5fa0", "#ffd23c", "#38d0d8", "#ffffff", "#7a3fd0", "#ff7a30"][i % 6] + (lit ? "90" : "d8"); var bw = 12 + r() * 30, bh = 10 + r() * 46; x.fillRect(a + 20 + r() * 280, b + 238 - bh - r() * 50, bw, bh); }
        if (!lit) { x.fillStyle = "#fff"; [14, 118, 226, 332, 372, 432, 490].forEach(function (p) { x.fillRect(a + p, b + 90, 5, 160); }); x.fillStyle = "#ffffff3a"; x.beginPath(); x.moveTo(a + 60, b + 242); x.lineTo(a + 150, b + 92); x.lineTo(a + 190, b + 92); x.lineTo(a + 100, b + 242); x.fill(); }
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = lit ? q[1] : "#fff"; x.font = "italic 900 50px Hud, 'Arial Black', sans-serif"; x.fillText(q[0], a + 256, b + 34, 470); x.font = "700 20px Hud, Arial, sans-serif"; x.fillStyle = lit ? "#fff0d0" : "#ffffffd8"; x.fillText(q[2], a + 256, b + 65, 440); });
      /* senkrechte Hotelschilder */
      HOTELS.forEach(function (q, n) { var a = n * 256, b = 1024; if (!lit) { box("#fff8f0", a, b, 256, 512); box(q[1], a + 10, b + 10, 236, 492); box("#ffffff", a + 20, b + 20, 216, 472); } else { x.strokeStyle = q[1]; x.lineWidth = 12; x.strokeRect(a + 15, b + 15, 226, 482); }
        x.fillStyle = q[1]; x.textAlign = "center"; x.textBaseline = "middle"; var l = q[0].split(""), h = 440 / l.length; x.font = "900 " + Math.round(Math.min(96, h * 1.12)) + "px Hud, 'Arial Black', sans-serif"; l.forEach(function (ch, i) { x.fillText(ch, a + 128, b + 40 + h * (i + .5)); }); });
      /* Werbetafeln */
      ADS.forEach(function (q, n) { var a = n % 4 * 512, b = 1536 + (n >> 2) * 256, bg = q[2], fg = q[3]; if (lit) { x.globalAlpha = .42; } box(bg, a, b, 512, 256);
        x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip(); for (i = 0; i < 24; i++) { x.fillStyle = [fg, "#ffffff", "#38d0d8", "#ffd23c", "#ff5fa0"][i % 5]; x.globalAlpha = lit ? .2 : .55; x.save(); x.translate(a + r() * 512, b + r() * 256); x.rotate(r() * 6); var k = i % 4; if (k === 0) x.fillRect(-5, -5, 26, 8); else if (k === 1) { x.beginPath(); x.moveTo(-11, 9); x.lineTo(0, -11); x.lineTo(11, 9); x.fill(); } else if (k === 2) { x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); } else { x.strokeStyle = x.fillStyle; x.lineWidth = 4; x.beginPath(); for (j = 0; j < 7; j++) x.lineTo(j * 8 - 24, j % 2 ? 6 : -6); x.stroke(); } x.restore(); } x.restore(); x.globalAlpha = lit ? .9 : 1;
        x.fillStyle = bg; x.globalAlpha = lit ? 0 : .8; x.fillRect(a + 24, b + 62, 464, 132); x.globalAlpha = lit ? .9 : 1; x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 76px Hud, 'Arial Black', sans-serif"; x.fillText(q[0], a + 256, b + 112, 450); x.font = "700 34px Hud, Arial, sans-serif"; x.fillText(q[1], a + 256, b + 168, 440); x.globalAlpha = 1; });
    });
  }
  var TILE = []; for (var ti = 0; ti < 4; ti++) TILE.push([ti * 512, 0, 512, 512]); for (ti = 0; ti < 8; ti++) TILE.push([ti % 4 * 512, 512 + (ti >> 2) * 256, 512, 256]); for (ti = 0; ti < 8; ti++) TILE.push([ti * 256, 1024, 256, 512]); for (ti = 0; ti < 8; ti++) TILE.push([ti % 4 * 512, 1536 + (ti >> 2) * 256, 512, 256]);
  var SOLID = [4, 116, 2, 2];   /* reinweißer Fleck */

  /* ---------- Sammler für unbewegte Flächen ---------- */
  function Batch() { this.p = []; this.n = []; this.u = []; this.c = []; this.f = []; }
  var tmpC = {}; function rgb(h) { return tmpC[h] || (tmpC[h] = new T.Color(h)); }
  Batch.prototype.quad = function (A, B, C, D, color, b, tile, part) {
    var ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 1e-6) { vx = C[0] - A[0]; vy = C[1] - A[1]; vz = C[2] - A[2]; }
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, i = this.p.length / 3, q = rgb(color), s = tile == null ? SOLID : TILE[tile], w = part || [0, 0, 1, 1];
    b = b == null ? 1 : b; this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]);
    for (var k = 0; k < 4; k++) { this.n.push(nx / l, ny / l, nz / l); this.c.push(q.r * b, q.g * b, q.b * b); }
    var pad = tile == null ? 0 : 1.5, u0 = (s[0] + pad + (s[2] - 2 * pad) * w[0]) / 2048, u1 = (s[0] + pad + (s[2] - 2 * pad) * w[2]) / 2048, v0 = 1 - (s[1] + s[3] - pad - (s[3] - 2 * pad) * w[1]) / 2048, v1 = 1 - (s[1] + s[3] - pad - (s[3] - 2 * pad) * w[3]) / 2048;
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.f.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  /* Wand aus Kacheln: 4 Achsen je 4 m, 4 Geschosse je 3,25 m */
  Batch.prototype.wall = function (F, x0, x1, y0, y1, z, color, b, tile, side) {
    if (tile == null || tile > 3) { this.quad(F(x0, y0, z), F(x1, y0, z), F(x1, y1, z), F(x0, y1, z), color, b, tile); return; }
    var w = x1 - x0, bays = Math.max(1, Math.round(w / 4)), fl = Math.max(1, Math.round((y1 - y0) / 3.25)), bw = w / bays, fh = (y1 - y0) / fl;
    for (var i = 0; i < bays; i += 4) for (var j = 0; j < fl; j += 4) { var n = Math.min(4, bays - i), m = Math.min(4, fl - j); this.quad(F(x0 + i * bw, y0 + j * fh, z), F(x0 + (i + n) * bw, y0 + j * fh, z), F(x0 + (i + n) * bw, y0 + (j + m) * fh, z), F(x0 + i * bw, y0 + (j + m) * fh, z), color, b, tile, [0, 0, n / 4, m / 4]); }
  };
  /* Quader im Hauskoordinatensystem: x längs der Fassade, z zur Straße */
  Batch.prototype.box = function (F, x, y, z, w, h, d, color, front, side, b, back) {
    var l = x - w / 2, r = x + w / 2, k = z - d; b = b == null ? 1 : b;
    this.wall(F, l, r, y, y + h, z, color, b, front);
    this.wall(function (a, y, c) { return F(r + (c), y, z - a); }, 0, d, y, y + h, 0, color, b * .97, side); this.wall(function (a, y, c) { return F(l - (c), y, k + a); }, 0, d, y, y + h, 0, color, b * .97, side);
    if (back) this.wall(function (a, y, c) { return F(r - a, y, k - c); }, 0, w, y, y + h, 0, color, b, side);
    this.quad(F(l, y + h, z), F(r, y + h, z), F(r, y + h, k), F(l, y + h, k), color, b); if (y > .5) this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b * .8);
  };
  Batch.prototype.drum = function (F, x, y, z, r0, r1, h, n, color, a0, a1, b, tile) { a0 = a0 || 0; a1 = a1 == null ? 6.2831853 : a1; for (var i = 0; i < n; i++) { var p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; this.quad(F(x + r0 * Math.sin(p), y, z + r0 * Math.cos(p)), F(x + r0 * Math.sin(q), y, z + r0 * Math.cos(q)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), color, b, tile, tile == null ? null : [i / n, 0, (i + 1) / n, 1]); if (r1 > .02) this.quad(F(x, y + h, z), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x, y + h, z), color, b); } };
  Batch.prototype.mesh = function (mat) { if (!this.f.length) return null; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.f); g.computeBoundingSphere(); return new T.Mesh(g, mat); };
  function frame(x, y, z, ox, oz) { return function (a, b, c) { return [x + a * oz + c * ox, y + b, z - a * ox + c * oz]; }; }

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

  /* ================= Aufbau ================= */
  function scenery(c) {
    var k = c.k, P = k.P, N = k.N, hgt = c.hgt, R = rng(4711), i, j, s, q, PI2 = 6.2831853, night = [], cv = c.cv;
    function V(v) { return k.at(v); }
    function between(i, a, b) { a = V(a); b = V(b); return a <= b ? i >= a && i <= b : i >= a || i <= b; }
    var day = c.tex(atlas(cv, false), 1, 1), lit = c.tex(atlas(cv, true), 1, 1); day.anisotropy = 8;
    var houseM = new T.MeshLambertMaterial({ map: day, vertexColors: true, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0 });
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
      var a = V(z[0]), b = V(z[1]); rib(a, b, function (q) { var w = q.wall + .62, y = q.p.y; return [[-w, y - .15, 0], [-w + .1, y - 1.5, .1], [-w + 2.4, y - 2.1, .2], [w - 2.4, y - 2.1, .8], [w - .1, y - 1.5, .9], [w, y - .15, 1]]; }, conc);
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
    function shadowOf(x, z, top, r) { c.shade.push([x, z, top, r]); }
    function deco(F, w, d, fl, pair, seed, B, G) {
      var a = INK[pair[0]], b = INK[pair[1]], gf = 4.5, H = gf + fl * 3.25, m, e, half = w / 2;
      B.box(F, 0, -3, 0, w, 3.05, d, 0xe9d8d2); 
      var units = Math.max(1, Math.round(w / 13)); for (m = 0; m < units; m++) B.quad(F(-half + w * m / units, 0, .02), F(-half + w * (m + 1) / units, 0, .02), F(-half + w * (m + 1) / units, gf, .02), F(-half + w * m / units, gf, .02), 0xffffff, 1, 4 + (seed + m * 3) % 8);
      B.box(F, 0, 0, 0, w, gf, d, a, null, null); B.box(F, 0, gf, 0, w, H - gf, d, a, 0, seed % 3 ? 3 : 0, 1, seed % 2 === 0);
      /* Vordach mit Streifenkante */
      B.box(F, 0, 3.72, 2.5, w * .96, .34, 2.5, 0xffffff); G.box(F, 0, 3.8, 2.56, w * .96, .1, .08, b); for (m = -1; m <= 1; m += 2) for (e = 0; e < 2; e++) B.box(F, m * (half - .8 - e * (half - 2.2) * .62), 0, 2.2, .3, 3.72, .3, 0xffffff);
      /* „Augenbrauen“ über den Fenstern, rund auslaufend */
      for (e = 0; e < fl; e++) for (m = -1; m <= 1; m += 2) { B.box(F, m * (half * .56 + .3), gf + e * 3.25 + 2.62, .72, half * .82, .2, .72, 0xffffff); if (e === fl - 1) G.box(F, m * (half * .56 + .3), gf + e * 3.25 + 2.66, .77, half * .82, .09, .06, b); }
      /* Mittelrisalit mit Stufengiebel */
      B.box(F, 0, gf, .95, 3.1, H - gf + 2.6, .95, b); B.box(F, -1.9, gf, .6, .5, H - gf + 1.5, .6, 0xffffff); B.box(F, 1.9, gf, .6, .5, H - gf + 1.5, .6, 0xffffff);
      G.box(F, -1.62, gf + .4, .99, .1, H - gf + 1.9, .06, b); G.box(F, 1.62, gf + .4, .99, .1, H - gf + 1.9, .06, b);
      B.box(F, 0, H, 0, w, .7, d, 0xffffff); B.box(F, 0, H + .7, -.1, w * .62, .9, .8, a); B.box(F, 0, H + 1.6, -.1, w * .4, .8, .8, a); for (m = 0; m < 3; m++) B.box(F, 0, H - .62 + m * .22, .06, w * .98, .09, .08, b);
      B.box(F, w * .24, H + .7, -d * .55, 3.2, 2.1, 3.4, 0xf2e8e2); 
      if (seed % 3 !== 1 && fl > 1) { var t = 12 + seed % 8, sh = Math.min(7.4, fl * 2.5), sw = sh / 2; B.box(F, 0, gf + .5, 1.25, sw * .92, sh + .3, .3, 0xffffff); B.quad(F(-sw * .42, gf + .65, 1.27), F(sw * .42, gf + .65, 1.27), F(sw * .42, gf + .65 + sh, 1.27), F(-sw * .42, gf + .65 + sh, 1.27), 0xffffff, 1, t); }
      return H + 3;
    }
    function corner(F, w, d, fl, pair, seed, B, G) { /* Eckhaus mit runder Stirn und Turm */
      var a = INK[pair[0]], b = INK[pair[1]], gf = 4.5, H = gf + fl * 3.25, r = Math.min(w, d) * .46, e;
      B.box(F, 0, -3, -r, w * .98, 3, d - r, 0xe9d8d2); B.box(F, 0, 0, -r, w, H, d - r, a, 1, 1, 1, true); B.drum(F, 0, -3, -r, r, r, 3 + gf, 14, 0xfff6ee, -1.57, 1.57); B.drum(F, 0, gf, -r, r, r, H - gf, 14, a, -1.57, 1.57, 1);
      for (e = 0; e < fl; e++) { B.drum(F, 0, gf + e * 3.25 + .85, -r, r + .05, r + .05, 1.55, 14, INK.glass, -1.5, 1.5, 1.15); B.drum(F, 0, gf + e * 3.25 + 2.5, -r, r + .85, r + .85, .2, 14, 0xffffff, -1.57, 1.57); G.drum(F, 0, gf + e * 3.25 + 2.56, -r, r + .9, r + .9, .08, 14, b, -1.5, 1.5); }
      B.drum(F, 0, 3.6, -r, r + 2, r + 2, .4, 14, 0xffffff, -1.57, 1.57); B.box(F, 0, H, -r, w, .6, d - r, 0xffffff); B.drum(F, 0, H, -r, r * .62, r * .62, 2.4, 12, 0xffffff); B.drum(F, 0, H + 2.4, -r, r * .44, r * .44, 2.2, 12, b); B.drum(F, 0, H + 4.6, -r, r * .26, r * .2, 3.4, 10, 0xffffff); G.drum(F, 0, H + 2.3, -r, r * .66, r * .66, .12, 12, b); return H + 8;
    }
    function condo(F, w, d, fl, pair, seed, B, G) {
      var a = INK[pair[0]], b = INK[pair[1]], H = 5 + fl * 3.25, e; B.box(F, 0, -3, 0, w + 3, 7.6, d + 2, 0xfff6ee, null, null); B.box(F, 0, 4.6, -1, w, H - 4.6, d, 0xffffff, 2, 2, 1, true);
      for (e = 1; e < fl; e += 1) B.box(F, 0, 4.6 + e * 3.27, .1, w * .94, .18, 1.1, 0xffffff);
      [-1, 1].forEach(function (s) { B.box(F, s * (w / 2 - .3), 4.6, .35, 1.5, H - 4.6 + 1.6, 2.6, a); B.box(F, s * (w / 2 - .3), 4.6, -d + .6, 1.5, H - 4.6 + 1.6, 2.6, a); G.box(F, s * (w / 2 - .3), 5, .4, .14, H - 4, .06, b); }); B.box(F, 0, 4.6, .3, 1.7, H - 2, 1.4, b); B.box(F, 0, H, -d * .2, w * .56, 3.4, d * .56, a, 3, 3, 1, true); B.box(F, 0, H + 3.4, -d * .2, w * .6, .4, d * .6, 0xffffff); G.box(F, 0, H + 3.5, -d * .2 + .05, w * .6, .16, .06, b); return H + 4;
    }
    function shop(F, w, d, pair, seed, B, G) {
      var a = INK[pair[0]], b = INK[pair[1]], H = 6.4; B.box(F, 0, -3, 0, w, 3, d, 0xe9d8d2); B.box(F, 0, 0, 0, w, H, d, a, null, null, 1, true); B.quad(F(-w / 2, 0, .03), F(w / 2, 0, .03), F(w / 2, 4.6, .03), F(-w / 2, 4.6, .03), 0xffffff, 1, 4 + seed % 8);
      for (var m = 0; m < 8; m++) B.quad(F(-w / 2 + w * m / 8, 3.1, 1.9), F(-w / 2 + w * (m + 1) / 8, 3.1, 1.9), F(-w / 2 + w * (m + 1) / 8, 3.9, .1), F(-w / 2 + w * m / 8, 3.9, .1), m % 2 ? 0xffffff : b); B.box(F, 0, H, 0, w * 1.02, .5, d * 1.02, 0xffffff); B.box(F, 0, H + .5, -.2, w * .5, 2.2, .5, b); G.box(F, 0, H + .1, .06, w, .12, .06, b); return H + 2;
    }
    function pool(F, x, z, w, d, B) { B.box(F, x, -.3, z + 1.3, w + 2.6, .42, d + 2.6, 0xfff6ee); B.quad(F(x - w / 2, .15, z), F(x + w / 2, .15, z), F(x + w / 2, .15, z - d), F(x - w / 2, .15, z - d), 0x35c6ee, 1.12); B.quad(F(x - w / 2, .16, z), F(x - w * .1, .16, z), F(x + w * .16, .16, z - d), F(x - w / 2, .16, z - d), 0x7fe2fa, 1.1); }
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
    for (j = 0; j < 420; j++) { var x = 640 + R() * 640, z = 330 + R() * 400, w = 16 + R() * 9, d = 15 + R() * 5, r = Math.hypot(w, d) / 2 * .86; if (hgt.town(x, z) < .8 || !clear(x, z, r + 9) || !place(x, z, r, 3)) continue; var a = Math.floor(R() * 4) * Math.PI / 2, ch = chunk(x, z), pair = PAIRS[j % 10], F = frame(x + Math.sin(a) * d / 2, GROUND, z + Math.cos(a) * d / 2, Math.sin(a), Math.cos(a)), tall = R() < .62, top = tall ? condo(F, w, d, 7 + Math.floor(R() * R() * 15), pair, j, ch.b, ch.g) : deco(F, w, d, 3, pair, j, ch.b, ch.g); shadowOf(x, z, GROUND + top, w * .5); }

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
    function board(i, s, off, id, size) { q = P[(i + N) % N]; var x = q.p.x + q.r.x * s * (q.wall + off), z = q.p.z + q.r.z * s * (q.wall + off); if (!clear(x, z, 6) || !place(x, z, 7)) return; var y = hgt(x, z), a = q.h + Math.PI + s * .32, F = frame(x, Math.max(y, q.p.y - 3), z, Math.sin(a), Math.cos(a)), w = size || 15, h = w / 2, b = 7.2; [-.3, .3].forEach(function (e) { stand.box(F, e * w, -5, -.3, .5, b + 5.4, .5, 0xf4ece6); }); stand.box(F, 0, b - .3, 0, w + .8, h + .6, .6, 0xffffff, null, null, 1, true); stand.quad(F(-w / 2, b, .04), F(w / 2, b, .04), F(w / 2, b + h, .04), F(-w / 2, b + h, .04), 0xffffff, 1, 20 + id % 8); standG.box(F, 0, b + h + .34, .08, w + .8, .12, .08, id % 2 ? INK.hot : INK.aqua); }
    [[19.9, 1], [.55, -1], [.92, 1], [1.62, -1], [1.86, 1], [2.55, -1], [3.35, 1], [16.35, 1], [17.55, 1], [18.75, 1], [19.45, 1]].forEach(function (e, n) { board(V(e[0]), e[1], 7.5, n + 2, n < 5 ? 17 : 14); }); board(V(.72), 1, 7.5, 1, 17);
    function gantry(i, lines, col) { q = P[i % N]; var w = q.wall, F = frame(q.p.x, q.p.y, q.p.z, -q.t.x, -q.t.z); [-1, 1].forEach(function (s) { stand.box(F, s * (w + 1.2), -2, .4, .8, 11.4, .8, 0xffffff); }); stand.box(F, 0, 8.6, .3, 2 * w + 3.2, .7, .6, 0xffffff); standG.box(F, 0, 8.45, .34, 2 * w + 3.2, .1, .1, INK.hot);
      lines.forEach(function (l, n) { var W = Math.min(11.5, 2 * w / lines.length - 1), X = (n - (lines.length - 1) / 2) * (W + .9), t = c.tex(cv(512, 192, function (x) { x.fillStyle = l[1]; x.fillRect(0, 0, 512, 192); x.strokeStyle = "#fff"; x.lineWidth = 8; x.strokeRect(9, 9, 494, 174); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 74px Hud, 'Arial Black', sans-serif"; x.fillText(l[0], 256, 72, 450); x.font = "700 40px Hud, Arial, sans-serif"; x.fillText(l[2], 256, 140, 440); }), 1, 1), m = c.add(new T.PlaneGeometry(W, W * .375), new T.MeshBasicMaterial({ map: t })), p = F(X, 9.1 + W * .19, .72); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + Math.PI; signs.push(m.material); stand.box(F, X, 8.95, .7, W + .3, W * .375 + .3, .25, 0xffffff); }); }
    var signs = [];
    gantry(V(1.68), [["ZENTRUM", "#1f8f6a", "Ausfahrt rechts · 300 m"], ["PASTELLSTADT", "#1f6fc0", "Hotels · Strand"]]); gantry(V(19.86), [["HIGHWAY 90", "#1f6fc0", "Freie Fahrt"], ["KÜSTE", "#ff5f98", "Runde beenden"]]); gantry(V(13.52), [["STRAND", "#18a7b0", "Rechts: Holzsteg"]]);
    (function start() { q = P[0]; var w = q.wall + 1.3, F = frame(q.p.x, q.p.y, q.p.z, -q.t.x, -q.t.z), n = 18; for (var i = 0; i < n; i++) { var a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n; [[0, INK.hot], [1.1, 0xffffff], [2, INK.aqua]].forEach(function (b, e) { var r0 = w + b[0], r1 = w + b[0] + 1, sy = .72; [.6, -.6].forEach(function (z) { var A = F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), z), B = F(r1 * Math.cos(a0), r1 * sy * Math.sin(a0), z), C = F(r1 * Math.cos(a1), r1 * sy * Math.sin(a1), z), D = F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), z); z > 0 ? stand.quad(A, B, C, D, b[1]) : stand.quad(B, A, D, C, b[1]); if (z > 0 && e !== 1) standG.quad(F((r0 + .42) * Math.cos(a0), (r0 + .42) * sy * Math.sin(a0), z + .05), F((r0 + .58) * Math.cos(a0), (r0 + .58) * sy * Math.sin(a0), z + .05), F((r0 + .58) * Math.cos(a1), (r0 + .58) * sy * Math.sin(a1), z + .05), F((r0 + .42) * Math.cos(a1), (r0 + .42) * sy * Math.sin(a1), z + .05), b[1]); }); stand.quad(F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), .6), F(r0 * Math.cos(a1), r0 * sy * Math.sin(a1), -.6), F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), -.6), F(r0 * Math.cos(a0), r0 * sy * Math.sin(a0), .6), b[1], .85); }); }
      var t = c.tex(cv(1024, 192, function (x) { var g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, "#ff4f98"); g.addColorStop(.5, "#ff8a4a"); g.addColorStop(1, "#28b8cc"); x.fillStyle = g; x.fillRect(0, 0, 1024, 192); x.fillStyle = "#ffffff"; for (var i = 0; i < 16; i++) for (var j = 0; j < 6; j++) if ((i + j) % 2 && (i < 3 || i > 12)) x.fillRect(i * 64, j * 32, 64, 32); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 104px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#5a1a70"; x.fillText("NEON DRIFT ’96", 517, 104, 620); x.fillStyle = "#fff"; x.fillText("NEON DRIFT ’96", 512, 98, 620); }), 1, 1), m = c.add(new T.PlaneGeometry(17, 3.2), new T.MeshBasicMaterial({ map: t })); var p = F(0, 9.6, .3); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + Math.PI; signs.push(m.material); [-1, 1].forEach(function (s) { stand.box(F, s * 6.6, 9, .1, .14, 4, .14, 0xffffff); }); stand.box(F, 0, 7.85, .2, 17.4, 3.5, .3, 0xffffff); })();
    (function gas() { /* Tankstelle am Highway */ i = V(1.0); q = P[i]; var s = -1, d = q.wall + 24, x = q.p.x + q.r.x * s * d, z = q.p.z + q.r.z * s * d; if (!place(x, z, 22)) return; var y = Math.max(hgt(x, z), q.p.y - 1), F = frame(x, y, z, -q.r.x * s, -q.r.z * s); stand.box(F, 0, -5, 11, 36, 5.05, 26, 0xeaded8); stand.box(F, 0, 5, 9, 25, 1.1, 10, 0xffffff); standG.box(F, 0, 5.45, 9.06, 25, .22, .08, INK.hot); standG.box(F, 0, 5.1, 9.06, 25, .12, .08, INK.aqua); [-8, 8].forEach(function (e) { stand.box(F, e, 0, 4.5, .8, 5, .8, 0xffffff); stand.box(F, e + 2.4, 0, 4.6, 1, 1.9, .8, INK.hot); stand.box(F, e - 2.4, 0, 4.6, 1, 1.9, .8, INK.aqua); }); stand.box(F, 0, 0, -5, 22, 4.6, 8, 0xfff6ee, null, 3); stand.quad(F(-9, 0, -4.96), F(9, 0, -4.96), F(9, 4.5, -4.96), F(-9, 4.5, -4.96), 0xffffff, 1, 9); stand.box(F, 15, 0, 9, .8, 13, .8, 0xffffff); stand.box(F, 15, 9, 9.6, 6.2, 4.4, 1.2, INK.hot, null, null, 1, true); stand.quad(F(12.2, 9.3, 9.65), F(17.8, 9.3, 9.65), F(17.8, 12.1, 9.65), F(12.2, 12.1, 9.65), 0xffffff, 1, 21); })();

    /* ---- Palmen: Alleen am Highway und an der Uferstraße, Gruppen am Strand, Kübelpalmen in der Stadt ---- */
    var palms = [[], [], []], shadows = [];
    function palm(kind, x, z, size, road, y) { var h = y == null ? hgt(x, z) : y; if (h < .5) return; var e = { x: x, y: h - .15, z: z, ry: R() * PI2, s: size, c: new T.Color().setHSL(.09 + R() * .16, .22, .82 + R() * .14) }; palms[kind].push(e); if (road != null) shadows.push([x, z, h, [15.5, 10.5, 8.2][kind] * size, road, kind]); }
    function row(v0, v1, step, off, kind, sides) { for (var i = V(v0), last = V(v1), n = 0; i !== last && n < 900; i = (i + 1) % N, n++) if (n % step === 0) { var q = P[i]; sides.forEach(function (s) { if (c.inCutOpen(i, s) || c.inCutOpen(i + 2, s)) return; var d = s * (q.wall + off + R() * .8), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (clear(x, z, 1.1) && place(x, z, .8, .2)) palm(kind, x, z, .88 + R() * .3, i, Math.max(hgt(x, z), q.town ? Math.min(GROUND, q.p.y) : -9)); }); } }
    row(19.6, .98, 7, 3.4, 0, [-1, 1]); row(1.56, 1.93, 7, 3.4, 0, [-1, 1]); row(.98, 1.56, 7, 3.6, 0, [-1, 1]); row(2.2, 3.5, 8, 3.6, 2, [-1, 1]); row(4.75, 6.4, 7, 3.4, 2, [-1, 1]); row(10.2, 12.9, 7, 3.4, 2, [-1, 1]); row(13.05, 13.75, 5, 3.6, 0, [-1, 1]); row(16.3, 19.6, 6, 3.2, 1, [-1]); row(16.6, 19.5, 9, 4, 0, [1]);
    c.splits.forEach(function (sp) { for (var i = sp.nose + 7; i < sp.end - 4; i += 5) { var q = P[i]; palm(0, q.p.x, q.p.z, .9 + R() * .2, i, q.p.y + .4); } });
    decks.forEach(function (l) { palm(2, l[4][0], l[4][2], .85, null, l[4][1]); });
    for (j = 0; j < 900 && palms[1].length < 330; j++) { x = BOX[0] + 200 + R() * 2100; z = -120 + R() * 1150; var sd = hgt.shore(x, z); if (sd < 9 || sd > 62 || !clear(x, z, 3.5) || !place(x, z, 1.2, 2.2)) continue; palm(R() < .72 ? 1 : 2, x, z, .85 + R() * .5, null); if (R() < .5) { var x2 = x + 2.5 + R() * 2, z2 = z + (R() - .5) * 5; if (clear(x2, z2, 3) && place(x2, z2, .9)) palm(1, x2, z2, .8 + R() * .4, null); } }
    for (j = 0; j < 900 && palms[2].length < 440; j++) { x = -520 + R() * 1700; z = -210 + R() * 950; if (hgt.shore(x, z) < 55 || !clear(x, z, 5) || !place(x, z, 1.4, 3)) continue; palm(R() < .4 ? 0 : 2, x, z, .8 + R() * .5, null); }
    var frond = c.tex(frondTex(cv), 1, 1); frond.wrapS = frond.wrapT = T.RepeatWrapping; var palmM = new T.MeshLambertMaterial({ map: frond, vertexColors: true, alphaTest: .42, side: T.DoubleSide }), sway = { value: 0 };
    palmM.onBeforeCompile = function (s) { s.uniforms.sway = sway; s.vertexShader = "uniform float sway;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;float up=smoothstep(3.,14.,position.y);transformed.x+=up*(.16*sin(sway*1.1+ph)+.07*sin(sway*2.7+ph*2.+position.z));transformed.y+=.05*up*sin(sway*2.1+position.x*2.+ph);\n#endif"); }; palmM.customProgramCacheKey = function () { return "coastPalm"; };
    palms.forEach(function (l, n) { var a = c.inst(palmGeo(n), palmM, l), b = c.inst(palmGeo(n, true), palmM, l); if (a) { a.userData.to = 210; b.userData.from = 210; } }); c.ticks.push(function (t) { sway.value = t; });

    /* ---- Palmenschatten auf der Fahrbahn: harte Balken am Mittag, lange Streifen am Abend ---- */
    var shT = c.tex(cv(128, 512, function (x) { x.fillStyle = "#000"; x.fillRect(0, 0, 128, 512); x.fillStyle = "#fff"; x.fillRect(59, 120, 10, 392); x.strokeStyle = "#fff"; x.lineCap = "round"; for (var i = 0; i < 17; i++) { var a = i / 17 * PI2, l = 46 + 14 * Math.sin(i * 5); x.lineWidth = 8; x.beginPath(); x.moveTo(64, 78); x.quadraticCurveTo(64 + Math.cos(a) * l * .6, 78 + Math.sin(a) * l * .9 - 10, 64 + Math.cos(a) * l, 78 + Math.sin(a) * l * 1.2 + 6); x.stroke(); for (var j = 2; j < 8; j++) { var u = j / 8, px = 64 + Math.cos(a) * l * u, py = 78 + Math.sin(a) * l * 1.1 * u; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px - Math.sin(a) * 9, py + Math.cos(a) * 9); x.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6); x.lineTo(px + Math.sin(a) * 9, py - Math.cos(a) * 9); x.stroke(); } } }), 1, 1); shT.colorSpace = "";
    function roadShadows(deg, cap) {
      var pos = [], uv = [], idx = [], sx = -AZX, sz = -AZZ, tan = Math.tan(deg * Math.PI / 180);
      shadows.forEach(function (e) {
        var len = Math.min(cap, e[3] / tan), cw = e[5] === 0 ? 7 : 8.6, crown = e[5] === 0 ? 6.4 : 7.6, total = len + crown * .5, nu = 4, nv = Math.max(5, Math.ceil(total / 1.7)), grid = [];
        for (var b = 0; b <= nv; b++) for (var a = 0; a <= nu; a++) {
          var t = total * b / nv, w = (a / nu - .5) * cw, x = e[0] + sx * t - sz * w, z = e[1] + sz * t + sx * w, best = 1e9, bi = 0; for (var m = -16; m <= 16; m++) { var q = P[(e[4] + m + N) % N], d = (q.p.x - x) * (q.p.x - x) + (q.p.z - z) * (q.p.z - z); if (d < best) { best = d; bi = (e[4] + m + N) % N; } }
          q = P[bi]; var dx = x - q.p.x, dz = z - q.p.z, dd = dx * q.r.x + dz * q.r.z, al = (dx * q.t.x + dz * q.t.z), ad = Math.abs(dd), on = ad < q.wall - .15 && ad > q.isl + .1; grid.push([x, q.p.y + q.t.y * al - Math.tan(q.bank) * dd + (ad < q.hw ? .05 * (1 - dd * dd / q.hw / q.hw) : -.02) + .075, z, on, a / nu, 1 - (1 - (t <= len - crown * .5 ? .74 * (t / Math.max(.1, len - crown * .5)) : .74 + .26 * (t - (len - crown * .5)) / crown))]);
        }
        for (b = 0; b < nv; b++) for (a = 0; a < nu; a++) { var A = grid[b * (nu + 1) + a], B = grid[b * (nu + 1) + a + 1], C = grid[(b + 1) * (nu + 1) + a], D = grid[(b + 1) * (nu + 1) + a + 1]; if (!A[3] || !B[3] || !C[3] || !D[3]) continue; var o = pos.length / 3; [A, B, C, D].forEach(function (g) { pos.push(g[0], g[1], g[2]); uv.push(g[4], g[5]); }); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      });
      var m = c.add(c.geo(pos, uv, idx), new T.MeshBasicMaterial({ color: 0x1a2550, alphaMap: shT, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -170 })); m.renderOrder = 1; m.name = "Palmenschatten"; return m;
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
    /* Felsinsel mit Leuchtturm vor der Brücke */
    var LX = 436, LZ = 1078; for (j = 0; j < 26; j++) { var a = R() * PI2, d = Math.sqrt(R()) * 17, b = 3 + R() * 4.5; rocks.push({ x: LX + Math.cos(a) * d, y: 1.4 - d * .16 + R(), z: LZ + Math.sin(a) * d, rx: R(), ry: R() * 6, sx: b * 1.4, sy: b * .8, sz: b * 1.2 }); } c.inst(rockG, plainM, rocks);
    (function () { var F = frame(LX, 3.5, LZ, 0, -1), w = 3.1; for (var e = 0; e < 5; e++) stand.drum(F, 0, e * 4.2, 0, w - e * .28, w - (e + 1) * .28, 4.2, 14, e % 2 ? 0xff5f78 : 0xffffff); stand.drum(F, 0, 21, 0, 2.6, 2.6, .5, 14, 0xffffff); stand.drum(F, 0, 21.5, 0, 1.3, 1.3, 2.4, 10, 0xffe49a); stand.drum(F, 0, 23.9, 0, 1.8, .05, 1.8, 12, 0xff5f78); standG.drum(F, 0, 21.8, 0, 1.36, 1.36, 1.8, 10, 0xffe6a0); })();

    /* ---- Strandleben ---- */
    var shade = new T.ConeGeometry(1.9, .75, 10, 1, true).toNonIndexed(), sc = []; shade.translate(0, 2.35, 0); for (i = 0; i < shade.attributes.position.count; i += 3) { var on = (i / 3 >> 1) % 2; for (j = 0; j < 3; j++) sc.push(1, on ? 1 : .28, on ? 1 : .5); } shade.setAttribute("color", new T.Float32BufferAttribute(sc, 3)); shade.deleteAttribute("uv"); shade.computeVertexNormals();
    var pole = c.tint(new T.CylinderGeometry(.05, .05, 2.5, 5).translate(0, 1.2, 0), 0xffffff), umbrella = c.merge([shade, pole]), towelG = c.merge([c.tint(new T.BoxGeometry(.85, .12, 2).translate(0, .3, 0), 0xffffff), c.tint(new T.BoxGeometry(.85, .1, .8).rotateX(-.7).translate(0, .55, -1.2), 0xffffff)]);
    var um = [], tw = []; decks.forEach(function (l) { l.forEach(function (a, n) { (n === 4 ? tw : n % 2 ? tw : um).push({ x: a[0], y: a[1], z: a[2], ry: n, c: [0xffffff, 0xffd23c, 0xaef0ff, 0xff7fae, 0xffffff][n] }); }); }); for (j = 0; j < 1500 && um.length < 210; j++) { x = -640 + R() * 1800; z = 60 + R() * 900; sd = hgt.shore(x, z); if (sd < 9 || sd > 25 || !clear(x, z, 3) || !place(x, z, 1.7, 1.3)) continue; var y = hgt(x, z); um.push({ x: x, y: y, z: z, ry: R() * 6, rz: (R() - .5) * .2, c: [0xffffff, 0xfff0a0, 0xaef0ff][j % 3] }); tw.push({ x: x + 1.2, y: y, z: z + .4, ry: Math.atan2(-.5, .8) + R() * .4, c: [0xff7fae, 0x4fcbd6, 0xffd23c, 0xffffff][j % 4] }); }
    var softM = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); c.inst(umbrella, softM, um); c.inst(towelG, softM, tw);
    /* bunte Rettungsschwimmer-Häuschen */
    function hut(x, z, n) { sd = hgt.shore(x, z); if (sd < 6 || !clear(x, z, 6) || !place(x, z, 4)) return; var a = PAIRS[n % 10], y = hgt(x, z), e = 4, gx = hgt.shore(x + e, z) - hgt.shore(x - e, z), gz = hgt.shore(x, z + e) - hgt.shore(x, z - e), l = Math.hypot(gx, gz) || 1, F = frame(x, y, z, -gx / l, -gz / l); [-1, 1].forEach(function (s) { [-.6, -3.2].forEach(function (d) { stand.box(F, s * 1.6, -1, d, .22, 3, .22, 0xffffff); }); }); stand.box(F, 0, 2, .8, 5, .22, 5.4, INK[a[1]]); stand.box(F, 0, 2.2, -.6, 3.3, 2.5, 3.2, INK[a[0]], null, null, 1, true); stand.quad(F(-1.1, 3.1, -.56), F(1.1, 3.1, -.56), F(1.1, 4.2, -.56), F(-1.1, 4.2, -.56), INK.glass, 1.2); stand.box(F, 0, 4.7, .5, 4.4, .24, 5.2, 0xffffff); stand.box(F, 0, 4.94, -.6, 2.4, .3, 2.6, INK[a[1]]); for (var m = 0; m < 6; m++) stand.box(F, 1.9, 1.7 - m * .34, 1.2 + m * .5, 1, .12, .5, 0xffffff); stand.box(F, -2.2, 2.2, .7, .1, 4.4, .1, 0xffffff); stand.quad(F(-2.15, 5.6, .7), F(-.7, 5.6, .7), F(-.7, 6.5, .7), F(-2.15, 6.5, .7), INK.hot); }
    for (i = V(13.1), n0 = 0; i < V(13.7); i += 15) { q = P[i]; hut(q.p.x - q.r.x * (q.wall + 28), q.p.z - q.r.z * (q.wall + 28), n0++); } var n0; for (i = V(16.4); i < V(19.3); i += 24) { q = P[i]; hut(q.p.x - q.r.x * (q.wall + 24), q.p.z - q.r.z * (q.wall + 24), n0++); } hut(620, 752, 3); hut(330, 758, 6); hut(700, 756, 1);
    /* Holzpfähle unter dem Steg */
    var pile = []; var sc2 = c.cuts[1]; for (i = 6; i < sc2.N - 8; i += 4) { q = sc2.P[i]; [-1, 1].forEach(function (s) { var x = q.p.x + q.r.x * s * 6.6, z = q.p.z + q.r.z * s * 6.6, y0 = Math.max(-5, hgt(x, z)) - .8; if (q.p.y - y0 > 1.3) pile.push({ x: x, y: (q.p.y + y0) / 2, z: z, sx: 1, sy: q.p.y - y0, sz: 1 }); }); } c.inst(new T.CylinderGeometry(.24, .28, 1, 7), new T.MeshLambertMaterial({ color: 0x9a7258 }), pile);
    /* Segelboote und Yachten */
    var sailB = new Batch(); for (j = 0; j < 90 && sailB.f.length < 2400; j++) { x = -900 + R() * 1900; z = 760 + R() * 900; if (z < 1255 ? hgt.shore(x, z) > -55 : false) continue; if (!place(x, z, 24) || !clear(x, z, 26)) continue; var a = R() * PI2, F = frame(x, .1, z, Math.sin(a), Math.cos(a)), g = 1.3 + R() * 1.3; if (j % 4) { sailB.box(F, 0, 0, 1 * g, 7.4 * g, .9 * g, 2 * g, 0xffffff); sailB.box(F, 0, .9 * g, .08, .16, 11 * g, .16, 0xf4e8dc); [[.3, 4.4, 10], [-.3, -3.4, 8.4]].forEach(function (e) { var A = F(e[0] * g, 1.7 * g, 0), B = F(e[1] * g, 1.7 * g, .5 * g), C = F(e[0] * g, e[2] * g + 1.5 * g, 0); sailB.quad(A, B, C, C, 0xffffff); sailB.quad(B, A, C, C, 0xf2f6ff); }); } else { sailB.box(F, 0, 0, 1.6 * g, 11 * g, 1.5 * g, 3.2 * g, 0xffffff); sailB.box(F, -.8 * g, 1.5 * g, 1.2 * g, 6 * g, 1.2 * g, 2.4 * g, 0xffffff); sailB.box(F, -.6 * g, 1.8 * g, 1.24 * g, 5.4 * g, .5 * g, 2.48 * g, INK.glass); sailB.box(F, -1.4 * g, 2.7 * g, 1 * g, 3 * g, .9 * g, 2 * g, 0xffffff); } } var boats = sailB.mesh(plainM); if (boats) c.group.add(boats);

    /* ---- Straßenlampen: geschwungene weiße Masten mit rosa Leuchtkugeln ---- */
    var mastP = [], bulb = [], arm = []; for (i = 5; i < N; i += 15) { q = P[i]; if (q.isl > .1) continue; s = (i / 15 | 0) % 2 ? 1 : -1; if (c.inCutOpen(i, s) || c.inCutOpen(i + 1, s)) continue; var d = s * (q.wall + .75), b = [q.p.x + q.r.x * d, q.p.y - .6, q.p.z + q.r.z * d], e = s * (q.wall - 2.2); mastP.push({ x: b[0], y: b[1] + 4.2, z: b[2], sx: 1, sy: 8.4, sz: 1 }); var top = [b[0], b[1] + 8.2, b[2]], tip = [q.p.x + q.r.x * e, q.p.y + 8.3, q.p.z + q.r.z * e]; arm.push([top, tip, .11, .11]); bulb.push({ x: tip[0], y: tip[1] - .2, z: tip[2] }); }
    c.inst(new T.CylinderGeometry(.09, .16, 1, 7), new T.MeshLambertMaterial({ color: 0xffffff }), mastP); c.struts(arm, new T.MeshLambertMaterial({ color: 0xffffff })); var bulbM = new T.MeshBasicMaterial({ color: 0xfff0dc }); c.inst(new T.SphereGeometry(.36, 8, 6), bulbM, bulb);
    var halo = c.glows(bulb.map(function (b) { return [b.x, b.y, b.z]; }), 5.2, 0xffb48c, 0);
    /* Telefonmasten mit Leitungen am Highway */
    var wires = [], poles = [], prev = null; for (n0 = 0, i = V(19.7); n0 < 26; n0++, i += 13) { q = P[i % N]; var d = -(q.wall + 9), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (!clear(x, z, 3) || q.hwy < .3) { prev = null; continue; } var y = hgt(x, z); poles.push({ x: x, y: y + 5.2, z: z, sx: .22, sy: 11.6, sz: .22 }); poles.push({ x: x, y: y + 10, z: z, ry: q.h, sx: 2.6, sy: .16, sz: .16 }); var cur = [-1.1, 1.1].map(function (e) { return [x + q.r.x * e, y + 10.1, z + q.r.z * e]; }); if (prev) for (j = 0; j < 2; j++) { var A = prev[j], C = cur[j], M = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - 1, (A[2] + C[2]) / 2]; wires.push([A, M, .07, .07], [M, C, .07, .07]); } prev = cur; }
    c.inst(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0x7a5a50 }), poles); c.struts(wires, new T.MeshLambertMaterial({ color: 0x6a6080 }), new T.BoxGeometry(1, 1, 1));

    /* ---- Luftschiff mit Werbung ---- */
    var ship = new T.Group(), sb = new Batch(), sF = frame(0, 0, 0, 0, 1); for (i = 0; i < 9; i++) { var f0 = i / 9, f1 = (i + 1) / 9, r0 = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(f0 * 2 - 1, 2))), r1 = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(f1 * 2 - 1, 2))); for (j = 0; j < 14; j++) { var a0 = j / 14 * PI2, a1 = (j + 1) / 14 * PI2, X0 = (f0 - .5) * 44, X1 = (f1 - .5) * 44; sb.quad([X0, r0 * Math.sin(a0), r0 * Math.cos(a0)], [X1, r1 * Math.sin(a0), r1 * Math.cos(a0)], [X1, r1 * Math.sin(a1), r1 * Math.cos(a1)], [X0, r0 * Math.sin(a1), r0 * Math.cos(a1)], j % 7 === 3 ? INK.aqua : i < 2 || i > 6 ? INK.hot : 0xfff6ee); } }
    sb.box(sF, 0, -9.2, 1.2, 7, 2, 2.4, 0xffffff); [[0, 1], [0, -1]].forEach(function (e) { sb.box(sF, -19, e[1] > 0 ? 3 : -8.6, .2, 6, 5.6, .4, INK.hot); }); sb.box(sF, -19, -.2, 8, 6, .4, 16, INK.hot); ship.add(sb.mesh(plainM)); var banner = c.tex(cv(1024, 192, function (x) { x.clearRect(0, 0, 1024, 192); x.fillStyle = "#5a2ad0"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 150px Hud, 'Arial Black', sans-serif"; x.fillText("NEON DRIFT", 512, 100, 980); }), 1, 1); [1, -1].forEach(function (s) { var m = new T.Mesh(new T.PlaneGeometry(24, 4.5), new T.MeshBasicMaterial({ map: banner, transparent: true })); m.position.set(0, .4, s * 7.7); if (s < 0) m.rotation.y = Math.PI; ship.add(m); }); c.group.add(ship); c.ticks.push(function (t) { var a = t * .012 + 2.2; ship.position.set(360 + Math.cos(a) * 420, 122 + Math.sin(t * .2) * 3, 420 + Math.sin(a) * 300); ship.rotation.y = -a - Math.PI / 2; });

    Object.keys(chunks).forEach(function (id) { var h = chunks[id].b.mesh(houseM), g = chunks[id].g.mesh(glowM); if (h) { h.name = "Häuser " + id; c.group.add(h); } if (g) c.group.add(g); });
    c.group.add(stand.mesh(houseM)); c.group.add(standG.mesh(glowM)); var am = arcs.mesh(plainM); if (am) c.group.add(am);

    /* ================= Lichtsteuerung ================= */
    var link = null, now = 0, from = 0, goal = 0, clock = 1, CA = new T.Color(), CB = new T.Color(), look = { dusk: 0, mist: 0, sun: [0, 1, 0], deep: new T.Color(), high: new T.Color(), shadow: new T.Vector3() }, last = null;
    function mixC(out, a, b, t) { return out.setHex(a).lerp(CB.setHex(b), t); }
    function apply(v) {
      var a = Math.min(1, Math.floor(v)), t = v - a, A = LIGHT[a], B = LIGHT[a + 1], W = WORLD, near = v < .5 ? 0 : v < 1.5 ? 1 : 2, num = function (k) { return lerp(A[k], B[k], t); }, i;
      for (i = 0; i < 3; i++) W.sun[i] = lerp(A.sun[i], B.sun[i], t); var l = Math.hypot(W.sun[0], W.sun[1], W.sun[2]); for (i = 0; i < 3; i++) look.sun[i] = W.sun[i] /= l;
      c.sky.U.a.value = c.sky.maps[a]; c.sky.U.b.value = c.sky.maps[a + 1]; c.sky.U.m.value = t; c.sky.mesh.material.map = c.sky.maps[near];
      look.dusk = num("dusk"); look.mist = num("mist"); mixC(look.deep, A.deep, B.deep, t); mixC(look.high, A.high, B.high, t); look.shadow.set(lerp(A.shadow[0], B.shadow[0], t), lerp(A.shadow[1], B.shadow[1], t), lerp(A.shadow[2], B.shadow[2], t));
      var S = hgt.sea; mixC(S.deep.value, A.sea[0], B.sea[0], t); mixC(S.flat.value, A.sea[1], B.sea[1], t); mixC(S.hor.value, A.sea[2], B.sea[2], t); mixC(S.glint.value, A.sea[3], B.sea[3], t).multiplyScalar(lerp(A.sea[4], B.sea[4], t)); S.sun.value.fromArray(W.sun); mixC(S.fogC.value, A.fog, B.fog, t); S.fogR.value.set(num("near"), num("far")); W.fog[2] = num("far");
      var gl = num("glow"); glowM.color.setScalar(gl); bulbM.color.setRGB(1 * gl, .82 * gl, .66 * gl); houseM.emissiveIntensity = num("win"); muralM.emissiveIntensity = .12 + num("win") * .3; signs.forEach(function (m) { m.color.setScalar(.95 + .25 * num("win")); }); if (halo) { halo.material.opacity = .34 * ss(.3, 1.4, v); halo.visible = v > .3; }
      shDay.material.opacity = lerp(A.shade[0], B.shade[0], t); shLow.material.opacity = lerp(A.shade[1], B.shade[1], t); shDay.visible = shDay.material.opacity > .01; shLow.visible = shLow.material.opacity > .01;
      if (link) { link.scene.fog.color.copy(S.fogC.value); link.scene.fog.near = num("near"); link.scene.fog.far = num("far"); mixC(link.sun.color, A.sunC, B.sunC, t); link.sun.intensity = num("sunI"); mixC(link.hemi.color, A.hemi[0], B.hemi[0], t); mixC(link.hemi.groundColor, A.hemi[1], B.hemi[1], t); link.hemi.intensity = lerp(A.hemi[2], B.hemi[2], t); link.U.ndDry.value = num("dry"); link.scene.userData.look = look; link.coat.sky.value = c.sky.maps[near]; link.coat.sun = W.sun; if (link.K.env !== c.sky.envs[near]) { link.K.env = c.sky.envs[near]; link.scene.environment = c.sky.envs[near]; } }
      now = v;
    }
    c.ticks.push(function (t) { var h = last == null ? 0 : clamp(t - last, 0, .1); last = t; if (clock < 1) { clock = Math.min(1, clock + h / 5); apply(lerp(from, goal, ss(0, 1, clock))); } });
    var ctl = { bind: function (scene, sun, hemi, U, coat, K) { link = { scene: scene, sun: sun, hemi: hemi, U: U, coat: coat, K: K }; apply(now); }, phase: function (n, cut) { goal = clamp(n, 0, 2); if (cut) { clock = 1; apply(goal); } else { from = now; clock = 0; } }, get value() { return now; }, names: LIGHT.map(function (l) { return l.name; }) };
    apply(0); return ctl;
  }

  return { TRACK: TRACK, path: path, guide: guide, WORLD: WORLD, sky: sky, rail: rail, walk: walk, surfaces: surfaces, verge: verge, ground: ground, scenery: scenery, prop: prop, parasols: parasols };
})();
