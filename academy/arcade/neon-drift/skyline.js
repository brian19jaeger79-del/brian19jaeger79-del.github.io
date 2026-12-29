/* Neon Drift – Strecke 7 „Skyline-Bucht“: Uferboulevard, Hängebrücke, Häuserschlucht, Tunnel, Hochstraße und Villenhügel
   vom Abendrot bis in die Nacht. Eigene Datei nach dem Muster von kueste.js, damit alle bisherigen Strecken unverändert bleiben.
   ND_SKYLINE.path(d)      → Verlauf im selben Format wie ND_TRACK.path
   ND_SKYLINE.sky(R, w)    → drei gemalte Himmel (Abendrot, blaue Stunde, Nacht) mit weicher Überblendung
   ND_SKYLINE.ground(x)    → Gelände, Ufer, Wasser mit Lichtspiegelungen
   ND_SKYLINE.scenery(x)   → Stadt, Brücke, Tunnel, Hügel; liefert die Steuerung für den Lichtwechsel pro Runde */
window.ND_SKYLINE = (function () {
  "use strict";
  var T = window.THREE, GROUND = 3.2 /* Höhe der Stadtebene */, HW = 8.5, WALL = 12.6, STEP = 3;
  function ss(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ================= Verlauf =================
     Eckpunkte [x, z, Kurvenradius]. x nach Osten, z nach Süden (Wasser). Gefahren wird rechtsherum.
     Alle übrigen Angaben stehen in Eckpunkt-Nummern: 3.5 liegt auf halbem Weg zwischen Ecke 3 und 4. */
  var CORNERS = [
    [470, 388, 64],      /* 0  rechts auf den Uferboulevard, der Sonne entgegen */
    [240, 396, 520],     /* 1  Boulevard, sanfte Bögen am Wasser */
    [-120, 354, 620],    /* 2 */
    [-470, 402, 520],    /* 3 */
    [-770, 384, 66],     /* 4  rechts auf die Brücke */
    [-782, 40, 900],     /* 5  Brückenmitte */
    [-770, -330, 46],    /* 6  rechts in die Stadt */
    [-486, -330, 62],    /* 7  Schikane am Platz */
    [-424, -366, 62],    /* 8 */
    [62, -366, 46],      /* 9  rechts, steil hinunter in den Tunnel */
    [62, -120, 50],      /* 10 Tunnelbogen rechts */
    [-190, -96, 300],    /* 11 */
    [-436, -104, 50],    /* 12 rechts auf die Rampe */
    [-436, -366, 54],    /* 13 rechts auf die Hochstraße, genau über die Gasse */
    [96, -366, 130],     /* 14 links hinauf */
    [236, -500, 120],    /* 15 */
    [500, -512, 52],     /* 16 rechts um den Villenhügel */
    [510, -276, 80],     /* 17 links */
    [646, -160, 56],     /* 18 rechts */
    [646, 24, 56],       /* 19 rechts */
    [492, 132, 70]       /* 20 links hinunter ans Wasser */
  ];
  /* Höhen in Metern über dem Wasser */
  var HEIGHTS = [
    [0, 4.6], [.5, 5.2], [1, 5.6], [1.6, 7.8], [2, 5.8], [2.6, 5.2], [3, 5.6], [3.6, 5], [4, 5.4],
    [4.35, 10], [4.75, 18.5], [5, 20.6], [5.25, 18.5], [5.62, 9.6], [5.85, 5], [6, 4.2],
    [6.4, 3.6], [7, 3.8], [8, 3.6], [8.4, 3.4], [8.86, 3.2], [9, 1.6], [9.42, -6.4], [9.75, -9.4], [10, -9.8], [10.5, -9.8], [10.95, -9.2],
    [11.3, -4], [11.62, 1.6], [12, 5], [12.4, 9.6], [12.8, 14.2], [13, 15.4], [13.3, 15.8], [13.95, 16.4],
    [14.35, 21], [14.8, 28.5], [15, 30.6], [15.5, 33.5], [16, 35], [16.45, 33.4], [17, 27], [17.45, 19.5], [18, 14.8], [18.5, 12.6], [19, 11], [19.5, 7.4], [20, 5.6], [20.5, 4.8]
  ];
  /* Bauart: Brücke, Hochstraße auf Pfeilern · Tunnel · Stadt ohne Böschung */
  var BRIDGE = [4.26, 5.72], VIADUCT = [11.86, 14.5], TUNNEL = [9.4, 11.16], CITY = [5.86, 14.4];
  /* schmale Abschnitte: [von, bis, halbe Fahrbahn, Wandabstand] */
  var SLIM = [[6.6, 6.88, 4.9, 6.0, "HÄUSERSCHLUCHT"], [8.2, 8.84, 4.9, 6.0, "GASSE UNTER DER HOCHSTRASSE"], [9.4, 11.3, 5.4, 6.7, "TUNNEL"]];

  function build(d) {
    var n = CORNERS.length, i, j, raw = [], mark = [];
    for (i = 0; i < n; i++) {
      var a = CORNERS[(i + n - 1) % n], b = CORNERS[i], c = CORNERS[(i + 1) % n];
      var ux = b[0] - a[0], uz = b[1] - a[1], ul = Math.hypot(ux, uz), vx = c[0] - b[0], vz = c[1] - b[1], vl = Math.hypot(vx, vz);
      ux /= ul; uz /= ul; vx /= vl; vz /= vl;
      var turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), tan = b[2] * Math.tan(Math.abs(turn) / 2);
      var px = b[0] - ux * tan, pz = b[1] - uz * tan, m = Math.max(2, Math.ceil(b[2] * Math.abs(turn) / 1.2)), h0 = Math.atan2(uz, ux), sg = Math.sign(turn);
      var first = raw.length;
      for (j = 0; j <= m; j++) { var h = h0 + turn * j / m; raw.push([px + sg * b[2] * (Math.sin(h) - Math.sin(h0)), pz - sg * b[2] * (Math.cos(h) - Math.cos(h0))]); }
      mark.push((first + raw.length - 1) / 2);
    }
    /* gleichmäßig in 1-m-Schritten, danach glätten: weiche Übergänge in jede Kurve */
    var sum = [0]; for (i = 1; i <= raw.length; i++) { var p = raw[i % raw.length], q = raw[i - 1]; sum.push(sum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var L = sum[raw.length], M = Math.round(L), fine;
    function resample(src, len, count) { var out = [], k = 0; for (var i = 0; i < count; i++) { var s = i * len[src.length] / count; while (len[k + 1] < s) k++; var t = (s - len[k]) / Math.max(1e-9, len[k + 1] - len[k]), a = src[k % src.length], b = src[(k + 1) % src.length]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return out; }
    fine = resample(raw, sum, M);
    var keyS = mark.map(function (m) { var f = Math.floor(m); return lerp(sum[f], sum[f + 1], m - f) / L; });
    for (var pass = 0; pass < 3; pass++) fine = fine.map(function (p, i) { var x = 0, z = 0; for (var j = -5; j <= 5; j++) { var o = fine[(i + j + M) % M]; x += o[0]; z += o[1]; } return [x / 11, z / 11]; });
    var sum2 = [0]; for (i = 1; i <= M; i++) { p = fine[i % M]; q = fine[i - 1]; sum2.push(sum2[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var len = sum2[M], N = Math.round(len / STEP);
    /* Startlinie auf dem Boulevard */
    var s0 = 0, best = 1e9; for (i = 0; i < M; i++) if (fine[i][1] > 330) { var e = Math.abs(fine[i][0] - d.startX); if (e < best) { best = e; s0 = sum2[i] / len; } }
    function key(v) { var f = Math.floor(v), a = keyS[((f % n) + n) % n], b = keyS[(((f + 1) % n) + n) % n]; if (b < a) b += 1; return a + (b - a) * (v - f); }
    function U(v) { var u = key(v) - s0; return u - Math.floor(u); }
    var shifted = [], start = Math.round(s0 * M), sum3 = [0]; for (i = 0; i < M; i++) shifted.push(fine[(i + start) % M]); for (i = 1; i <= M; i++) { p = shifted[i % M]; q = shifted[i - 1]; sum3.push(sum3[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var plan = resample(shifted, sum3, N);
    /* Höhen: monotone kubische Interpolation, ohne Überschwinger zwischen den Stützstellen */
    var H = HEIGHTS.map(function (q) { return [U(q[0]), q[1]]; }).sort(function (a, b) { return a[0] - b[0]; }), hn = H.length, D = [], S = [];
    function X(i) { return H[((i % hn) + hn) % hn][0] + Math.floor(i / hn); } function Y(i) { return H[((i % hn) + hn) % hn][1]; }
    for (i = 0; i < hn; i++) D.push((Y(i + 1) - Y(i)) / (X(i + 1) - X(i)));
    for (i = 0; i < hn; i++) { var d0 = D[(i + hn - 1) % hn], d1 = D[i]; S.push(d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1)); }
    var ys = plan.map(function (p, i) { var u = i / N, k = -1; while (X(k + 1) <= u) k++; var w = X(k + 1) - X(k), t = (u - X(k)) / w, a = S[((k % hn) + hn) % hn] * w, b = S[(((k + 1) % hn) + hn) % hn] * w; return Y(k) * (1 + 2 * t) * (1 - t) * (1 - t) + a * t * (1 - t) * (1 - t) + Y(k + 1) * t * t * (3 - 2 * t) + b * t * t * (t - 1); });
    for (pass = 0; pass < 3; pass++) ys = ys.map(function (y, i) { var s = 0; for (var j = -3; j <= 3; j++) s += ys[(i + j + N) % N]; return s / 7; });
    return { plan: plan, ys: ys, N: N, len: len, U: U };
  }

  function path(d) {
    var r = build(d), N = r.N, len = r.len, dl = len / N, U = r.U, P = [], i, j;
    function at(v) { return Math.round(U(v) * N) % N; }
    var layout = Object.assign({}, d);
    ["cuts", "splits"].forEach(function (name) { layout[name] = d[name].map(function (z) { return Object.assign({}, z, { u0: U(z.v0), u1: U(z.v1) }); }); });
    layout.crests = d.crests.map(function (c) { return Object.assign({}, c, { u: U(c.v) }); });
    layout.narrows = SLIM.map(function (z) { return { u0: U(z[0]), u1: U(z[1]), kind: "city", name: z[4] }; });
    var pts = r.plan.map(function (p, i) { return new T.Vector3(p[0], r.ys[i], p[1]); });
    /* Sprungkuppen: erst steil, dann weich auslaufend */
    layout.crests.forEach(function (c) { var i0 = Math.round(c.u * N), span = Math.round(124 / dl); for (var i = 0; i <= span; i++) { var t = i / span, s = t < .38 ? t / .38 : (1 - t) / .62; pts[(i0 + i) % N].y += c.h * s * s * (3 - 2 * s); } });
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], t = b.clone().sub(a).normalize(); P.push({ p: pts[i], t: t, r: new T.Vector3(-t.z, 0, t.x).normalize(), h: Math.atan2(t.x, t.z), hw: HW, wall: WALL, isl: 0 }); }
    for (i = 0; i < N; i++) { var dh = P[(i + 1) % N].h - P[(i + N - 1) % N].h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; P[i].k0 = -dh / (2 * dl); }
    for (i = 0; i < N; i++) { var s = 0; for (j = -2; j <= 2; j++) s += P[(i + j + N) % N].k0; P[i].k = s / 5; }
    for (i = 0; i < N; i++) { s = 0; for (j = -12; j <= 12; j++) s += P[(i + j + N) % N].k; P[i].bank = clamp(s / 25 * 26, -1, 1) * d.bank; }
    function ramp(v0, v1, m) { /* 0…1-Fenster zwischen zwei Eckpunkt-Angaben, m Meter weich */
      var s0 = U(v0) * len, w = ((U(v1) - U(v0) + 1) % 1) * len;
      return function (i) { var x = ((i * dl - s0) % len + len) % len; if (x > w + m) x -= len; return ss(-m, m * .2, x) * ss(w + m, w - m * .2, x); };
    }
    /* Breiten: vier Spuren auf dem Boulevard, breite Driftkurven, sehr schmale Gassen */
    var hwy = ramp(.3, 3.72, 70), city = ramp(5.95, 13.5, 60), curveWide = [];
    for (i = 0; i < N; i++) curveWide.push(ss(.0055, .021, Math.abs(P[i].k)));
    var smooth = []; for (i = 0; i < N; i++) { s = 0; for (j = -9; j <= 9; j++) s += curveWide[(i + j + N) % N]; smooth.push(s / 19); }
    for (i = 0; i < N; i++) {
      var h = hwy(i), q = P[i]; s = smooth[i];
      q.hw = HW + 4.3 * h + 2.7 * s * (1 - h); q.wall = q.hw + 4.0 - .7 * h - .8 * city(i); q.hwy = h; q.slim = 0;
    }
    (layout.splits || []).forEach(function (sp) {
      var i0 = Math.round(sp.u0 * N), i1 = Math.round(sp.u1 * N), span = i1 - i0;
      for (i = i0; i <= i1; i++) { var q = P[i % N], u = (i - i0) / span, wOut = ss(0, .2, u) * ss(1, .8, u), wIn = ss(.18, .3, u) * ss(.82, .7, u); q.hw = Math.max(q.hw, HW + sp.extra * wOut); q.wall = Math.max(q.wall, q.hw + 3.4); q.isl = Math.max(q.isl, sp.isl * wIn); }
    });
    layout.cuts.forEach(function (c) { var idx = Math.round(c.u1 * N) + 12; for (var j = -28; j <= 44; j++) { var q = P[(idx + j + N) % N], e = (c.wide == null ? 4.4 : c.wide) * ss(-28, -7, j) * ss(44, 20, j); q.hw += e; q.wall += e; } });
    SLIM.forEach(function (z) { var w = ramp(z[0], z[1], 26); for (i = 0; i < N; i++) { var a = w(i), q = P[i]; if (!a) continue; q.hw = lerp(q.hw, z[2], a); q.wall = lerp(q.wall, z[3], a); q.slim = Math.max(q.slim, a); } });
    function zone(v0, v1) { var a = at(v0), b = at(v1); return function (i) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }; }
    var br = zone(BRIDGE[0], BRIDGE[1]), via = zone(VIADUCT[0], VIADUCT[1]), town = zone(CITY[0], CITY[1]), tun = zone(TUNNEL[0], TUNNEL[1]);
    for (i = 0; i < N; i++) { q = P[i]; q.via = br(i) ? 2 : via(i) ? 1 : 0; q.tun = tun(i); q.town = town(i); q.skirt = q.town ? Math.min(-.5, GROUND - .4 - q.p.y) : -2.6; }
    var V = P.map(function (q) { return Math.min(64, Math.sqrt(30 / Math.max(.0001, Math.abs(q.k)))); });
    for (j = 0; j < 2; j++) for (i = N * 2 - 1; i >= 0; i--) { var u = i % N, v = (i + 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 19 * dl)); }
    for (i = 0; i < N * 2; i++) { u = i % N; v = (i + N - 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 11 * dl)); }
    P.forEach(function (q, i) { q.v = V[i]; q.n = new T.Vector3(); q.b = q.r.clone(); q.b.y = -Math.tan(q.bank); q.b.normalize(); q.n.crossVectors(q.b, q.t).normalize(); if (q.n.y < 0) q.n.negate(); });
    return { junction: null, village: null, layout: layout, basis: N, spiral: null, P: P, N: N, len: len, dl: dl, U: U, at: at };
  }

  var TRACK = { n: "Skyline-Bucht", info: "Brücke, Tunnel, Hochstraße & Häuserschlucht", laps: 3, bank: .065, weather: "none", skyline: true, startX: 300,
    cuts: [
      { v0: 5.63, v1: 6.35, side: 1, name: "LIEFERHOF", wide: 3.4, via: [[-740, -226, 6.8], [-716, -272, 5.2]], out: [[42, 15], [18, 7]] },
      { v0: 12.42, v1: 13.32, side: 1, name: "DACHSPRUNG", wide: 4, via: [[-398, -262, 13.4], [-352, -312, 15.4]], out: [[60, 14], [28, 7]] },
      { v0: 15.42, v1: 16.5, side: 1, name: "POOLTERRASSE", wide: 4, via: [[414, -484, 34.6], [456, -450, 34.8], [482, -404, 34.2]], out: [[26, 7]] },
      { v0: 16.86, v1: 20.2, side: 1, name: "PARKHAUS", wide: 4.4, via: [[494, -190, 22], [490, -90, 16], [488, 10, 10]], out: [[84, 15], [36, 8]] }
    ],
    splits: [{ v0: 1.32, v1: 2.02, extra: 9.2, isl: 3.2, kind: "palms", name: "PALMENINSEL" }],
    crests: [{ v: 13.56, span: .049, h: 4.25 }], catchers: [], narrows: [] };

  function guide(cd, k, q0, p1, merge, q4) {
    return [q0, p1].concat(cd.via.map(function (v) { return new T.Vector3(v[0], v[2], v[1]); }), cd.out.map(function (m) { return merge(m[0], m[1]); }), [q4]);
  }

  /* ================= Bausteine für den Streckenmotor ================= */
  function tunnels(k) { return [[k.at(TUNNEL[0]), k.at(TUNNEL[1])]]; }
  /* Lichtfarben entlang der Strecke: Anteile und Töne für Asphalt, Lack und Laternen */
  function zones(k) { return [[k.U(2.5), k.U(4.3), k.U(5.8), k.U(7), k.U(8.25), k.U(9.45), k.U(11.3), k.U(13.1), k.U(14.6), k.U(17), k.U(19.4)],
    [0xffb27a, 0xff9fd0, 0xbfe0ff, 0xffa05a, 0xff5fd0, 0x4fd8ff, 0xc04fff, 0xff9a58, 0x8fd0ff, 0xffc890, 0xffb070, 0xff9fb8]]; }
  /* Lichtflecken auf der Fahrbahn: Gasse im Wechsel, Tunnel violett und rot */
  function fixtures(k, list, col) {
    var i, n = 0, a = k.at(8.18), b = k.at(8.9), pal = [0xff3fb8, 0x2fc8ff, 0xb050ff, 0xff8a3c].map(col);
    for (i = a; i < b; i += 5, n++) list.push([i, n % 2 ? 2.6 : -2.6, 6.5, 9, pal[n % 4], .085]);
    a = k.at(6.56); b = k.at(6.92); for (i = a; i < b; i += 6, n++) list.push([i, n % 2 ? 3 : -3, 6, 10, pal[(n * 3) % 4], .07]);
    a = k.at(TUNNEL[0]); b = k.at(TUNNEL[1]); for (i = a, n = 0; i < b; i += 8, n++) list.push([i, n % 2 ? 4 : -4, 7, 14, [0xb030ff, 0xff2f70, 0x5a40ff].map(col)[n % 3], .08]);
  }

  /* ================= Licht: drei Stimmungen, eine pro Runde =================
     Sonne und Mond stehen über dem Ende des Boulevards. Die Sonne sinkt bis zur zweiten Runde, zur dritten steigt der Mond. */
  var AZX = -.975, AZZ = .222;
  function sunAt(deg) { var a = deg * Math.PI / 180, c = Math.cos(a); return [AZX * c, Math.sin(a), AZZ * c]; }
  var LIGHT = [
    { name: "Abendrot", sun: sunAt(6.2), sunC: 0xff7a5a, sunI: 2.1, hemi: [0x9a6ae0, 0x5a3048, 1.75], fog: 0x9a3f86, near: 210, far: 1560,
      dusk: .8, mist: .20, deep: 0x7a2f86, high: 0xffe6dc, shadow: [1.0, .9, 1.16], glow: 2.1, win: .95, ratio: .36, glass: 0x8a3a86, sunG: 0xff7a3a, stars: .22, street: .7,
      sea: [0x1c1258, 0x3a2a8e, 0xe0508a, 0xffa060, 1.5], foam: 0xffb8d8, col: .55 },
    { name: "Blaue Stunde", sun: sunAt(-13), sunC: 0x9a5cff, sunI: .75, hemi: [0x5a70f0, 0x4a2a70, 1.5], fog: 0x4a2f9e, near: 190, far: 1540,
      dusk: 0, mist: .30, deep: 0x5a2fa8, high: 0xf0e8ff, shadow: [.96, .92, 1.2], glow: 3.0, win: 1.45, ratio: .56, glass: 0x4a35b0, sunG: 0x000000, stars: .5, street: 1,
      sea: [0x0a1a6a, 0x1a58b0, 0xa030b8, 0x9a60ff, .5], foam: 0x3fe8ff, col: 1 },
    { name: "Nacht", sun: sunAt(16.5), sunC: 0xc4b0ff, sunI: .62, hemi: [0x4650b4, 0x2c1c48, 1.22], fog: 0x1d1450, near: 170, far: 1520,
      dusk: 0, mist: .34, deep: 0x2c1c78, high: 0xf2ecff, shadow: [.92, .92, 1.2], glow: 3.5, win: 1.8, ratio: .46, glass: 0x1c1c62, sunG: 0x000000, stars: 1, street: 1.15,
      sea: [0x060a34, 0x0c2c78, 0x4a2a8c, 0xf0b0e8, 1.1], foam: 0x2adfff, col: 1.15 }
  ];
  var WORLD = { skyline: true, night: true, snow: false, sun: LIGHT[0].sun.slice(), sunC: LIGHT[0].sunC, sunI: LIGHT[0].sunI, hemi: LIGHT[0].hemi.slice(), fog: [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far],
    road: ["#1a1b26", "#eef2ff", "#ffb84a"], curb: ["#3a2f66", "#c3c6e4"], rail: "skyline", lamp: [13, 0xffc890, 0xffb080], sky: [[0, "#1a0a7c"], [1, "#ff6a7a"]] };

  /* ---------- Himmel ---------- */
  function canvas(w, h, f) { var c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
  function sunPx(W) { var sx = Math.atan2(AZZ, -AZX) / 6.2831853 * W; return sx < 0 ? sx + W : sx; }
  function paintSky(mode, W, H) {
    return canvas(W, H, function (x) {
      var rnd = rng(177 + mode * 13), mid = H / 2, f = W / 2048, i, g = x.createLinearGradient(0, 0, 0, mid), sx = sunPx(W);
      [
        [[0, "#090558"], [.3, "#150a80"], [.56, "#2c0e92"], [.76, "#50108e"], [.89, "#7e1884"], [.97, "#b42c74"], [1, "#d84a6c"]],
        [[0, "#03206e"], [.3, "#0a46c4"], [.52, "#1f48cc"], [.7, "#4634c0"], [.85, "#8a1cb0"], [.95, "#d4229e"], [1, "#d8408e"]],
        [[0, "#050420"], [.32, "#0e0a48"], [.6, "#1e1270"], [.82, "#38207e"], [.95, "#5a2a84"], [1, "#6c3084"]]
      ][mode].forEach(function (s) { g.addColorStop(s[0], s[1]); });
      x.fillStyle = g; x.fillRect(0, 0, W, mid + 1);
      /* zur Sonne hin wärmer, gegenüber kühler */
      [-W, 0, W].forEach(function (o) {
        var q = x.createRadialGradient(sx + o, mid, 0, sx + o, mid, 620 * f), c = [["#ff7a4a90", "#f0305a30"], ["#ff4fa055", "#c020a028"], ["#7a40b050", "#50309022"]][mode];
        q.addColorStop(0, c[0]); q.addColorStop(.42, c[1]); q.addColorStop(1, "#00000000"); x.fillStyle = q; x.fillRect(sx + o - 620 * f, mid - 620 * f, 1240 * f, 620 * f);
        q = x.createLinearGradient(sx + o + W * .28, 0, sx + o + W * .72, 0); q.addColorStop(0, "#00000000"); q.addColorStop(.5, ["#1a0a6ab0", "#0a0a5090", "#04042060"][mode]); q.addColorStop(1, "#00000000"); x.fillStyle = q; x.fillRect(sx + o + W * .28, 0, W * .44, mid);
      });
      /* lange, dünne Wolkenbänder wie auf den Vorlagen */
      function streak(cx, cy, w, h, c, a) { x.fillStyle = c; for (var i = 0; i < 26; i++) { var u = rnd() - .5, px = cx + u * w, py = cy + (rnd() - .5) * h * (1 - Math.abs(u)), l = w * (.1 + .22 * rnd()); x.globalAlpha = a * (.4 + .6 * rnd()); [-W, 0, W].forEach(function (o) { x.beginPath(); x.ellipse(px + o, py, l, (1 + rnd() * h * .16), 0, 0, 7); x.fill(); }); } x.globalAlpha = 1; }
      var cols = [["#ff8a8a", "#5a148a", "#ff5a9a", "#3a0f86"], ["#e040c0", "#3a2aa8", "#ff50a8", "#1e2a92"], ["#3a2a88", "#1a1260", "#5a3490", "#120c4a"]][mode];
      for (i = 0; i < 30; i++) { var e = Math.pow(rnd(), 1.5); streak(rnd() * W, mid - (18 + e * 270) * f, (260 + rnd() * 460) * f, (9 + rnd() * 20) * f, cols[i % 4], [.075, .085, .07][mode]); }
      var low = ["#9a3f86", "#4a2f9e", "#1d1450"][mode]; x.fillStyle = low; x.fillRect(0, mid, W, H - mid);
      for (i = 0; i < 20000; i++) { x.fillStyle = i % 2 ? "#ffffff0a" : "#0000200c"; x.fillRect(rnd() * W, rnd() * mid, 1.4, 1.4); }
    });
  }
  /* ferne Stadt rund um den Horizont: R = Silhouette, G = Fenster, B = nahe Reihe */
  function paintBand() {
    return canvas(4096, 512, function (x, W, H) {
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H); var r = rng(1999), sx = (sunPx(1) * 2 % 1) * W, i;
      function rise(px) { var d = Math.abs(((px - sx) / W + 1.5) % 1 - .5) * 2; return .42 + .58 * ss(.42, .02, d) + .22 * Math.sin(px / W * 25.13 + 1); }
      function tower(px, w, h, near, k) {
        var y = H - h, c = near ? "#ff00ff" : "#ff0000", a, b, dy = near ? 7 : 5, dx = near ? 5 : 4;
        x.fillStyle = c; x.fillRect(px, y, w, h);
        if (k === 1) { x.fillRect(px + w * .18, y - h * .07, w * .64, h * .08); x.fillRect(px + w * .34, y - h * .13, w * .32, h * .08); x.fillRect(px + w * .48, y - h * .28, Math.max(1.5, w * .05), h * .18); }
        if (k === 2) { x.beginPath(); x.moveTo(px, y); x.lineTo(px + w / 2, y - w * .9); x.lineTo(px + w, y); x.fill(); }
        if (k === 3) x.fillRect(px + w * .7, y - 26, 2, 28);
        var ribbon = r() < .3, dens = (near ? .26 : .34) + r() * .2;
        for (b = y + 5; b < H - 4; b += dy) { var row = r(); for (a = px + 2.5; a < px + w - 3; a += dx) { if (ribbon ? row < .55 && r() < .9 : r() < dens) { var v = Math.round(110 + r() * 145); x.fillStyle = near ? "rgb(255," + v + ",255)" : "rgb(255," + v + ",0)"; x.fillRect(a, b, ribbon ? dx - .5 : dx * .5, dy * .45); } } }
      }
      for (var layer = 0; layer < 2; layer++) for (i = -20; i < W;) { var w = (layer ? 30 : 24) + r() * (layer ? 46 : 34), hh = (layer ? 60 : 110) + r() * r() * (layer ? 105 : 250) * rise(i); tower(i, w, hh, layer, r() < .16 ? 1 : r() < .1 ? 2 : r() < .3 ? 3 : 0); i += w + (r() < .3 ? r() * 26 : -2); }
      /* drei prägende Türme direkt vor der Sonne */
      tower(sx - 118, 44, 330, 0, 1); tower(sx - 30, 58, 392, 0, 3); tower(sx + 40, 42, 300, 0, 0); tower(sx + 118, 46, 338, 0, 2); tower(sx - 210, 50, 280, 0, 0);
    });
  }
  function sky(R) {
    WORLD.sun = LIGHT[0].sun.slice(); WORLD.fog = [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far];
    var maps = [0, 1, 2].map(function (m) { var t = new T.CanvasTexture(paintSky(m, 1536, 768)); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; });
    var junk = [], U = { a: { value: maps[0] }, b: { value: maps[1] }, m: { value: 0 }, S: { value: new T.Vector3() }, M: { value: new T.Vector3() }, sunOn: { value: 1 }, moonOn: { value: 0 }, stars: { value: 0 }, t: { value: 0 } };
    var mat = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){v=uv;d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D a,b;uniform float m,sunOn,moonOn,stars,t;uniform vec3 S,M;varying vec2 v;varying vec3 d;",
        "float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
        "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}",
        "void main(){vec3 k=normalize(d);vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m);float up=smoothstep(-.004,.0,k.y);",
        // Sterne: ein kleines Raster, jeder zweite Punkt funkelt langsam
        " if(stars>.01&&k.y>.03){vec2 p=vec2(atan(k.z,k.x)*92.,asin(k.y)*92.);vec2 i=floor(p);float r=h(i);if(r>.955){vec2 o=fract(p)-.2-.6*vec2(h(i+7.),h(i+13.));float s=smoothstep(.13,.0,length(o));c+=vec3(.9,.88,1.)*s*stars*(.35+.65*h(i+3.))*(.7+.3*sin(t*1.3+r*400.))*smoothstep(.03,.3,k.y);}}",
        // große Sonne: oben pink, unten gelb-orange, im unteren Drittel feine Streifen
        " if(sunOn>.01){float g=distance(k,S);float R=.178;float y=(k.y-S.y)/R;vec3 q=mix(vec3(1.,.62,.12),vec3(1.,.36,.11),smoothstep(-.75,.15,y));q=mix(q,vec3(1.,.045,.17),smoothstep(-.05,.95,y));",
        "  float line=smoothstep(.36,.5,abs(fract(y*9.)-.5))*smoothstep(-.05,-.6,y)*.42;",
        "  c+=vec3(1.,.16,.20)*sunOn*(.34*exp(-max(g-R,0.)*7.)+.10*exp(-max(g-R,0.)*2.2))*up;c=mix(c,q*(2.5-line*1.6),smoothstep(R,R-.0022,g)*up*sunOn);}",
        " if(moonOn>.01){float g=distance(k,M);float R=.047;vec3 e=normalize(cross(vec3(0.,1.,0.),M));vec2 p=vec2(dot(k-M,e),k.y-M.y)/R;float sea=.62*n(p*1.9+3.1)+.38*n(p*4.7);vec3 q=vec3(1.,.70,.90)*(1.42-.62*smoothstep(.42,.72,sea));",
        "  c+=vec3(.55,.26,.62)*moonOn*(.30*exp(-max(g-R,0.)*13.)+.09*exp(-max(g-R,0.)*3.))*up;c=mix(c,q,smoothstep(R,R-.0018,g)*up*moonOn);}",
        " gl_FragColor=vec4(c,1.);}"].join("\n") });
    mat.map = maps[0]; /* der Wagenlack liest den Himmel über material.map */
    var geo = new T.SphereGeometry(1500, 72, 36), mesh = new T.Mesh(geo, mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
    var bandT = new T.CanvasTexture(paintBand()); bandT.wrapS = T.RepeatWrapping; bandT.anisotropy = 4; bandT.colorSpace = ""; junk.push(bandT);
    var B = { t: { value: bandT }, far: { value: new T.Color() }, near: { value: new T.Color() }, fogC: { value: new T.Color() }, win: { value: 1 }, S: U.S, sunOn: U.sunOn };
    var bg = new T.CylinderGeometry(1420, 1420, 330, 96, 1, true), band = new T.Mesh(bg, new T.ShaderMaterial({ uniforms: B, side: T.BackSide, transparent: true, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){d=position;v=vec2(atan(position.z,-position.x)/3.14159265,(position.y+165.)/330.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D t;uniform vec3 far,near,fogC,S;uniform float win,sunOn;varying vec2 v;varying vec3 d;void main(){",
        " vec2 u=vec2(atan(d.z,-d.x)/3.14159265,v.y);vec4 q=texture2D(t,u,-.5);float on=smoothstep(.4,.6,q.r);if(on<.01)discard;",
        " vec3 k=normalize(vec3(d.x,0.,d.z));float s=smoothstep(.93,1.,dot(k,normalize(vec3(S.x,0.,S.z))))*sunOn;",
        " vec3 c=mix(far,near,q.b);c=mix(c,vec3(.62,.05,.16),s*.55*(1.-q.b)*smoothstep(.05,.8,v.y));",
        " float hue=fract(floor(u.x*310.)*.379);vec3 w=hue<.62?vec3(1.,.72,.38):hue<.84?vec3(.72,.82,1.):vec3(1.,.4,.8);",
        " c+=w*q.g*step(.36,q.g)*win*(.45+.55*q.b);c=mix(fogC,c,smoothstep(.0,.30,v.y));gl_FragColor=vec4(c,on);}"].join("\n") }));
    band.position.y = 133; band.renderOrder = -9; band.frustumCulled = false; mesh.add(band);
    /* Umgebungslicht je Stimmung aus verkleinerten Himmeln, einmal beim Laden */
    var pm = new T.PMREMGenerator(R), targets = maps.map(function (t) {
      var small = new T.CanvasTexture(canvas(128, 64, function (x, W, H) { x.drawImage(t.image, 0, 0, W, H); })); small.colorSpace = T.SRGBColorSpace; small.wrapS = T.RepeatWrapping;
      var s = new T.Scene(), e = new T.Mesh(geo, new T.MeshBasicMaterial({ map: small, side: T.BackSide, fog: false, depthWrite: false })); e.scale.setScalar(.02); s.add(e);
      var out = pm.fromScene(s, 0, .1, 100); small.dispose(); e.material.dispose(); return out; }); pm.dispose();
    return { mesh: mesh, env: targets[0].texture, junk: junk, target: { dispose: function () { junk.forEach(function (t) { t.dispose(); }); targets.forEach(function (t) { t.dispose(); }); maps.forEach(function (t) { t.dispose(); }); bg.dispose(); band.material.dispose(); } }, stop: function () {}, maps: maps, envs: targets.map(function (t) { return t.texture; }), U: U, B: B };
  }

  /* ---------- Oberflächen ---------- */
  function rail(x, W, H) { /* dunkle Betonbrüstung mit pinkem und türkisem Lichtband */
    x.fillStyle = "#20203a"; x.fillRect(0, 0, W, H); var r = rng(5); for (var i = 0; i < 700; i++) { x.fillStyle = r() < .5 ? "#00000030" : "#8080c010"; x.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 3); }
    x.fillStyle = "#12121f"; x.fillRect(0, 0, 40, H); x.fillStyle = "#ff3fb0"; x.fillRect(146, 0, 9, H); x.fillStyle = "#2fd0ff"; x.fillRect(172, 0, 7, H); x.fillStyle = "#0a0a14"; x.fillRect(0, 0, W, 3); x.fillRect(0, 64, W, 3);
  }
  function walk(x, W, H) { /* Gehwegplatten, dunkel mit violettem Schimmer */
    x.fillStyle = "#4a4866"; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#514e70" : "#45435f"; x.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); }
    var r = rng(9); for (i = 0; i < 1700; i++) { x.fillStyle = r() < .5 ? "#0a081c40" : "#b0a8e018"; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2); }
  }
  function surfaces(S, tex, cv, mk) {
    var tiles = cv(256, 256, function (x) { for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#a8b4d0" : "#3a86a0"; x.fillRect(i * 32, j * 32, 32, 32); } x.strokeStyle = "#1a2a5080"; for (i = 0; i <= 8; i++) { x.strokeRect(i * 32, -2, 0, 260); x.strokeRect(-2, i * 32, 260, 0); } });
    /* Dach: Bitumenbahnen mit gelben Randstreifen · Parkhaus: glatter Beton mit Pfeilen */
    var roof = cv(256, 512, function (x) { x.fillStyle = "#34344a"; x.fillRect(0, 0, 256, 512); var r = rng(8); for (var i = 0; i < 3000; i++) { x.fillStyle = r() < .5 ? "#00001028" : "#c0c0f014"; x.fillRect(r() * 256, r() * 512, 2 + r() * 3, 2); } x.fillStyle = "#1a1a28"; for (i = 0; i < 512; i += 128) x.fillRect(0, i, 256, 4); x.fillStyle = "#ffb53a"; x.fillRect(5, 0, 8, 512); x.fillRect(243, 0, 8, 512); });
    var deck = cv(256, 512, function (x) { x.fillStyle = "#55566c"; x.fillRect(0, 0, 256, 512); var r = rng(18); for (var i = 0; i < 3600; i++) { x.fillStyle = r() < .5 ? "#0a0a1a26" : "#e0e0ff14"; x.fillRect(r() * 256, r() * 512, 2 + r() * 4, 1 + r() * 3); } x.fillStyle = "#262738"; x.fillRect(0, 0, 256, 5); x.fillStyle = "#ffe08a"; [[118, 190], [118, 446]].forEach(function (p) { x.fillRect(p[0], p[1] - 60, 20, 74); x.beginPath(); x.moveTo(p[0] - 18, p[1] - 56); x.lineTo(p[0] + 10, p[1] - 104); x.lineTo(p[0] + 38, p[1] - 56); x.fill(); }); x.fillStyle = "#f4f4ff"; x.fillRect(6, 0, 7, 512); x.fillRect(243, 0, 7, 512); });
    S.tiles = mk(tex(tiles, 1, 1), .5, 0, .5); S.metal = mk(tex(roof, 1, 1), .8, 0, .5); S.concrete = mk(tex(deck, 1, 1), .7, 0, .42);
  }
  /* Randstreifen: Gehweg neben der Brüstung, danach Kante bis zum Gelände */
  function verge(q, s) {
    var h = q.hw, w = q.wall, low = q.town && q.p.y < GROUND - .5, wide = low || q.tun ? .4 : q.via ? .55 : q.slim > .02 ? lerp(5.4, 1.9, q.slim) : q.town ? 5.4 : q.hwy > .1 ? 7.5 : 2.2;
    if (s > 0 && q.room < w + wide + .2) wide = Math.max(.35, q.room - w - .15);
    return [[s * (h - .05), -.015, 0], [s * w, -.03, 1], [s * (w + wide), -.03, 1 + wide * .32], [s * (w + wide + .1), q.via ? -1.5 : low || q.tun ? -.6 : q.skirt || -2.6, 2 + wide * .32]];
  }

  /* ================= Gelände, Uferlinie, Wasser ================= */
  var C = window.ND_COAST, fbm = C.kit.fbm, toHalf = C.kit.toHalf; /* Bausteine der Küstenstraße: Anschlüsse der Abkürzungen, Rauschen */
  var BOX = [-1180, 1300, -1080, 640];
  var SHORE = [[2300, 560], [1100, 480], [720, 440], [560, 434], [400, 432], [240, 440], [60, 420], [-120, 398], [-300, 420], [-470, 446], [-640, 440], [-770, 432], [-860, 402], [-886, 350], [-860, 296],
    [-760, 286], [-640, 292], [-560, 276], [-516, 214], [-520, 90], [-528, -40], [-560, -140], [-640, -186], [-760, -192], [-860, -200], [-960, -250], [-1080, -380], [-1180, -560], [-1600, -700], [-1600, -2000], [2300, -2000]];
  /* Lichtsäulen im Wasser: [x, z, Breite, Stärke, Farbe] – Inseltürme, Innenstadt, Brückenpfeiler */
  var COLUMNS = [[-560, 900, 20, 1.2, 0xb050ff], [-470, 930, 17, 1.4, 0xff5fd8], [-300, 960, 20, 1.2, 0xa050ff], [-190, 930, 15, 1, 0x5fd0ff], [-30, 960, 18, 1.1, 0xc060ff], [120, 940, 16, .9, 0xff8a50], [330, 960, 18, 1.1, 0xff5fc0],
    [-470, 190, 16, 1.1, 0xb060ff], [-480, 80, 13, 1, 0xffa060], [-480, -30, 15, 1.1, 0x4fd8ff], [-560, -230, 14, 1, 0xff60c0], [-700, -290, 13, .9, 0xffb070], [-782, 170, 9, 1.2, 0xbfd8ff], [-782, -90, 9, 1.2, 0xbfd8ff]];

  function ground(c) {
    var k = c.k, N = k.N, i, j, q, coast = SHORE, G = 10, CS = 12, sw = Math.round((BOX[1] - BOX[0]) / CS) + 1, sh = Math.round((BOX[3] - BOX[2]) / CS) + 1, sd = new Float32Array(sw * sh), cn = coast.length;
    /* vorzeichenbehafteter Abstand zum Ufer auf einem 12-m-Raster (+ = Land) */
    for (j = 0; j < sh; j++) for (i = 0; i < sw; i++) {
      var x = BOX[0] + i * CS, z = BOX[2] + j * CS, best = 1e9, inn = false;
      for (var a = 0, b = cn - 1; a < cn; b = a++) {
        var A = coast[a], B = coast[b], ex = B[0] - A[0], ez = B[1] - A[1], wx = x - A[0], wz = z - A[1], u = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1), dx = wx - ex * u, dz = wz - ez * u, d2 = dx * dx + dz * dz;
        if (d2 < best) best = d2; if ((A[1] > z) !== (B[1] > z) && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) inn = !inn;
      }
      sd[j * sw + i] = (inn ? 1 : -1) * Math.sqrt(best);
    }
    function shore(x, z) { var u = clamp((x - BOX[0]) / CS, 0, sw - 1.001), v = clamp((z - BOX[2]) / CS, 0, sh - 1.001), a = Math.floor(u), b = Math.floor(v), q = b * sw + a; u -= a; v -= b; return (sd[q] * (1 - u) + sd[q + 1] * u) * (1 - v) + (sd[q + sw] * (1 - u) + sd[q + sw + 1] * u) * v; }
    function hill(x, z) { return ss(0, .56, 1 - Math.hypot((x - 500) / 400, (z + 440) / 345)); }
    function natural(x, z) {
      var s = shore(x, z), f = fbm(x * .006 + 3, z * .006); if (s < 0) return Math.max(-8, s * .14);
      var y = lerp(.2, GROUND, ss(2, 22, s)); y += hill(x, z) * (31 + 4 * f);
      y += ss(820, 1250, x) * 34 * (.4 + f) * ss(420, 100, z) + ss(-860, -1080, z) * 30 * (.4 + f);
      return y;
    }
    /* Straßenpunkte in ein grobes Raster einsortieren: 0 Damm, 1 aufgeständert, 2 Stadt, 3 Rampe unter Stadtniveau */
    var cell = Object.create(null), R0 = 70;
    function drop(p, w, kind) { for (var a = Math.floor((p.x - R0) / 40); a <= Math.floor((p.x + R0) / 40); a++) for (var b = Math.floor((p.z - R0) / 40); b <= Math.floor((p.z + R0) / 40); b++) { var id = a + ":" + b; (cell[id] || (cell[id] = [])).push([p.x, p.z, p.y, w, kind]); } }
    for (i = 0; i < N; i += 2) { q = k.P[i]; if (q.tun) continue; drop(q.p, q.wall, q.via ? 1 : q.town ? (q.p.y < GROUND - .4 ? 4 : 2) : 0); }
    c.cuts.forEach(function (sc, ci) { for (var i = 4; i < sc.N - 4; i += 2) drop(sc.P[i].p, sc.WALL, ci === 0 ? 2 : ci === 2 ? 5 : 1); });
    function height(x, z) {
      var h = natural(x, z), near = cell[Math.floor(x / 40) + ":" + Math.floor(z / 40)]; if (!near) return h;
      var top = 1e9, up = h;
      for (var n = 0; n < near.length; n++) {
        var o = near[n], d = Math.hypot(o[0] - x, o[1] - z), e = d - o[3];
        if (o[4] === 5) { up = Math.max(up, lerp(h, o[2] - 1.1, ss(60, 20, e))); top = Math.min(top, o[2] - 1.1 + Math.max(0, e - 23) * .7); }
        else if (o[4] === 0) { up = Math.max(up, lerp(h, o[2] - .7, ss(56, 8, e))); top = Math.min(top, o[2] - .8 + Math.max(0, e - 4) * .55); }
        else if (o[4] === 1) top = Math.min(top, o[2] - 3.4 + Math.max(0, e - 1) * .9);
        else if (o[4] === 2) { up = Math.max(up, lerp(h, Math.min(o[2] - .7, GROUND), ss(30, 6, e))); top = Math.min(top, o[2] - .75 + Math.max(0, e - 6) * 1.1); }
        else if (o[4] === 4) top = Math.min(top, 1e8);
      }
      return Math.min(up, top);
    }
    var gw = Math.round((BOX[1] - BOX[0]) / G) + 1, gh = Math.round((BOX[3] - BOX[2]) / G) + 1, H = new Float32Array(gw * gh);
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) H[j * gw + i] = height(BOX[0] + i * G, BOX[2] + j * G);
    function hgt(x, z) { var u = (x - BOX[0]) / G, v = (z - BOX[2]) / G, a = Math.floor(u), b = Math.floor(v); if (a < 0 || b < 0 || a >= gw - 1 || b >= gh - 1) return z > 560 ? -3 : GROUND - 1; u -= a; v -= b; var q = b * gw + a; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + gw] * (1 - u) + H[q + gw + 1] * u) * v; }
    hgt.shore = shore; hgt.hill = hill;
    function C(h) { return new T.Color(h); }
    var sand = C(0xb09a96), damp = C(0x5a4a66), grass = C(0x1f5a34), grass2 = C(0x2f7a3a), pave = C(0x4a4664), pave2 = C(0x3a3856), bed = C(0x1a4a7a), t0 = new T.Color();
    function shade(x, z, slope) {
      var s = shore(x, z), f = fbm(x * .02 + 4, z * .02), v = fbm(x * .11, z * .11 + 7); if (s < 0) return t0.copy(damp).lerp(bed, ss(0, -22, s));
      t0.copy(damp).lerp(sand, ss(3, 11, s)); t0.lerp(v > .5 ? pave : pave2, ss(20, 28, s));
      var g = Math.max(ss(.08, .35, hill(x, z)), ss(.55, .62, f) * ss(24, 36, s)); t0.lerp(f > .5 ? grass2 : grass, g); return t0.multiplyScalar(.85 + .3 * v);
    }
    var grain = c.tex(c.cv(256, 256, function (x) { x.fillStyle = "#ececf4"; x.fillRect(0, 0, 256, 256); var r = rng(21); for (var i = 0; i < 5200; i++) { x.fillStyle = r() < .55 ? "#0000101c" : "#ffffff70"; x.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); } }), 1, 1);
    /* Rasen und Sand ohne Plattenrelief: erkennbar an der Eckenfarbe */
    function soft(m) { m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "float turf=max(smoothstep(1.05,1.35,vColor.g/max(vColor.r,.001)),smoothstep(1.02,1.25,vColor.r/max(vColor.b,.001)));vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,turf));roughnessFactor=mix(roughnessFactor,.96,turf);"); }; m.customProgramCacheKey = function () { return "skylineGround"; }; return m; }
    /* über den offenen Tunnelrampen bleibt das Gelände frei, dort liegen eigene Platten */
    var pits = [], ta = k.at(TUNNEL[0]), tb = k.at(TUNNEL[1]); for (i = ta - 60; i <= tb + 60; i++) { q = k.P[i]; if (q.p.y < GROUND - .35 && (!q.tun || i < ta + 7 || i > tb - 7)) pits.push(q); }
    function pit(x, z) { for (var n = 0; n < pits.length; n++) { var o = pits[n]; if (Math.hypot(o.p.x - x, o.p.z - z) < o.wall + 8.6) return true; } return false; }
    var mat = soft(pbr("platten", { vertexColors: true, map: grain, envMapIntensity: .55 }, 3.4, 3.4, .7)), cols = 5, rows = 4, bx = Math.ceil((gw - 1) / cols), bz = Math.ceil((gh - 1) / rows);
    for (var bj = 0; bj < rows; bj++) for (var bi = 0; bi < cols; bi++) {
      var i0 = bi * bx, i1 = Math.min(gw - 1, i0 + bx), j0 = bj * bz, j1 = Math.min(gh - 1, j0 + bz), pos = [], nor = [], uv = [], col = [], idx = [], wd = i1 - i0 + 1, any = false;
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
        var X = BOX[0] + i * G, Z = BOX[2] + j * G, y = H[j * gw + i], hx = (H[j * gw + Math.min(gw - 1, i + 1)] - H[j * gw + Math.max(0, i - 1)]) / (2 * G), hz = (H[Math.min(gh - 1, j + 1) * gw + i] - H[Math.max(0, j - 1) * gw + i]) / (2 * G), nl = Math.hypot(hx, 1, hz);
        if (y > -6) any = true; pos.push(X, y, Z); nor.push(-hx / nl, 1 / nl, -hz / nl); uv.push(X / 11, Z / 11); var s = shade(X, Z, 1 - 1 / nl); col.push(s.r, s.g, s.b);
      }
      if (!any) continue;
      for (j = 0; j < j1 - j0; j++) for (i = 0; i < i1 - i0; i++) { var o = j * wd + i; if (pit(BOX[0] + (i0 + i + .5) * G, BOX[2] + (j0 + j + .5) * G)) continue; idx.push(o, o + wd, o + 1, o + 1, o + wd, o + wd + 1); }
      var gm = new T.BufferGeometry(); gm.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gm.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); gm.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gm.setAttribute("color", new T.Float32BufferAttribute(col, 3)); gm.setIndex(idx); c.add(gm, mat).name = "Stadtland";
    }
    /* ruhige Fläche hinter dem Raster bis in den Dunst */
    var rim = new T.MeshLambertMaterial({ color: 0x34305a }); [[-1600, 2300, -2000, BOX[2] + 4], [BOX[1] - 4, 2300, BOX[2], 540], [-1600, BOX[0] + 4, -2000, -690]].forEach(function (r) { c.add(c.geo([r[0], 1.2, r[2], r[1], 1.2, r[2], r[0], 1.2, r[3], r[1], 1.2, r[3]], [0, 0, 1, 0, 0, 1, 1, 1], [0, 2, 1, 1, 2, 3]), rim); });
    /* Wasser: Uferabstand in kleiner Textur, dazu gestreckte Lichtsäulen der Stadt */
    var half = new Uint16Array(sw * sh); for (i = 0; i < half.length; i++) half[i] = toHalf(clamp(sd[i], -400, 60));
    var Tex = Object.getPrototypeOf(T.CanvasTexture), map = new Tex(); map.isDataTexture = true; map.image = { data: half, width: sw, height: sh }; map.format = 1028 /* RedFormat */; map.type = T.HalfFloatType; map.generateMipmaps = false; map.flipY = false; map.unpackAlignment = 1; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
    var ripple = c.tex(c.cv(256, 256, function (x) { var im = x.createImageData(256, 256); if (!im.data || im.data.length !== 262144) return; for (var i = 0; i < 65536; i++) { var u = (i & 255) / 256 * 6.2831853, v = (i >> 8) / 256 * 6.2831853, a = 0, b = 0, w = [[3, 5, 0], [7, 2, 1.3], [5, 11, 2.2], [13, 7, .4], [2, 17, 3.1], [19, 5, 1.9], [11, 23, 5]]; for (var j = 0; j < 7; j++) { var s = Math.sin(u * w[j][0] + v * w[j][1] + w[j][2] + 1.4 * Math.sin(v * 2 + j)); a += s / (1 + j * .35); b += Math.cos(u * w[j][1] - v * w[j][0] + w[j][2] + Math.sin(u * 3 + j)) / (1 + j * .35); } im.data[i * 4] = 128 + a * 34; im.data[i * 4 + 1] = 128 + b * 34; im.data[i * 4 + 2] = 128 + (a + b) * 20; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }), 1, 1);
    ripple.colorSpace = ""; ripple.needsUpdate = true;
    var S = { shoreT: { value: map }, wave: { value: ripple }, t: { value: 0 }, deep: { value: new T.Color() }, flat0: { value: new T.Color() }, hor: { value: new T.Color() }, glint: { value: new T.Color() }, foamC: { value: new T.Color() }, colK: { value: 1 }, sun: { value: new T.Vector3() }, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(300, 1500) }, box: { value: new T.Vector4(BOX[0], BOX[2], 1 / (CS * sw), 1 / (CS * sh)) },
      cp: { value: COLUMNS.map(function (q) { return new T.Vector4(q[0], q[1], q[2], q[3]); }) }, cc: { value: COLUMNS.map(function (q) { return new T.Color(q[4]); }) } };
    var sea = new T.Mesh(new T.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2).translate(-100, 0, 300), new T.ShaderMaterial({ uniforms: S, transparent: true,
      vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D shoreT,wave;uniform float t,colK;uniform vec3 deep,flat0,hor,glint,foamC,sun,fogC;uniform vec2 fogR;uniform vec4 box;uniform vec4 cp[" + COLUMNS.length + "];uniform vec3 cc[" + COLUMNS.length + "];varying vec3 w;",
        "void main(){",
        " vec3 v=w-cameraPosition;float ds=length(v);v/=ds;",
        " vec2 uv=(w.xz-box.xy)*box.zw+.5*vec2(1./" + sw + ".,1./" + sh + ".);",
        " vec2 edge=max(abs(uv-.5)-.5,0.);float d=-texture2D(shoreT,clamp(uv,0.,1.)).r+length(edge/box.zw);",
        " if(d<-9.)discard;",
        " vec3 a=texture2D(wave,w.xz*.021+vec2(t*.011,t*.017)).rgb,b=texture2D(wave,w.xz*.0063-vec2(t*.006,-t*.004)).rgb;",
        " vec2 n=(a.xy-.5)*.55+(b.xy-.5)*.75;float far=smoothstep(60.,900.,ds);",
        " vec3 c=mix(flat0,deep,smoothstep(2.,70.,d+n.x*26.));",
        " float band=smoothstep(.50,.56,b.z*.55+a.z*.45);c*=1.+band*.28*(1.-far*.6);",
        " vec3 nn=normalize(vec3(n.x*.42,1.,n.y*.42));float fr=pow(1.-clamp(dot(-v,nn),0.,1.),4.);c=mix(c,hor,fr*.6);",
        " vec3 r=reflect(v,nn);float g=max(0.,dot(r,sun));c+=glint*(pow(g,38.)*.62+pow(g,320.)*2.6);",
        // Lichtsäulen: schmale Streifen vom Turm zum Betrachter, von den Wellen zerteilt
        " vec2 V=w.xz-cameraPosition.xz;float vl=length(V);",
        " for(int i=0;i<" + COLUMNS.length + ";i++){vec2 L=cp[i].xy-cameraPosition.xz;float ll=length(L);vec2 q=L/ll;float al=dot(V,q)/ll;if(al<.08||al>1.02)continue;",
        "  float pd=(q.x*V.y-q.y*V.x)/al+n.x*26.;float s=exp(-pd*pd/(cp[i].z*cp[i].z));s*=smoothstep(.1,.72,al)*(.35+1.1*smoothstep(.42,.6,a.z*.5+b.z*.5))*smoothstep(1500.,700.,ll);c+=cc[i]*s*cp[i].w*colK*.62;}",
        // anrollende, leuchtende Wellen parallel zum Ufer
        " float wob=(b.x-.5)*15.+(a.y-.5)*5.;float x=d+wob;",
        " float roll=fract((x+t*2.1)/19.);float lines=smoothstep(.0,.05,roll)*smoothstep(.30+.1*a.x,.07,roll)*smoothstep(44.,8.,d)*smoothstep(.36,.55,a.z+.22*smoothstep(30.,4.,d));",
        " float lap=smoothstep(3.6+1.6*sin(t*.7+b.y*9.),.4,x*.75);float foam=clamp(lines*.8+lap*.9,0.,1.);",
        " c=mix(c,foamC*(.55+.7*a.z),foam*(1.-far*.7));c+=foamC*.10*smoothstep(26.,0.,d);",
        " float al=mix(.7,1.,smoothstep(1.,20.,d));al=max(al,max(foam,far));",
        " c=mix(c,fogC,smoothstep(fogR.x,fogR.y*.98,ds)*.92);gl_FragColor=vec4(c,al);}"].join("\n") }));
    sea.renderOrder = 1; sea.name = "Bucht"; c.group.add(sea);
    c.ticks.push(function (t) { S.t.value = t; c.sky.U.t.value = t; });
    c.sky.junk.push(map, ripple); hgt.sea = S; return hgt;
  }

  /* ================= PBR-Oberflächen =================
     Höhenbilder für Beton, Ziegel, Gehwegplatten und Tunnelpaneele. Daraus entstehen Normalen- und Rauheitstexturen.
     packed = beides in einem Bild (R, G Neigung, B Rauheit) für den Fassadenshader. */
  function relief(kind) {
    var S = 256, M = S - 1, n = S * S, H = new Float32Array(n), Q = new Float32Array(n), r = rng(300 + kind.length * 7), g = new Float32Array(4096), i; for (i = 0; i < 4096; i++) g[i] = r();
    function v(x, y, f) { x = x / S * f; y = y / S * f; var a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b; p *= p * (3 - 2 * p); q *= q * (3 - 2 * q); function h(u, w) { return g[((u % f + f) % f) + ((w % f + f) % f) * 64 & 4095]; } return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q; }
    for (i = 0; i < n; i++) {
      var x = i & M, y = i >> 8, big = v(x, y, 5) * .6 + v(x, y, 13) * .4, fine = v(x, y, 47) - .5, h = 0, q = .8;
      if (kind === "beton") { var jx = Math.min(x % 128, 128 - x % 128), jy = Math.min(y % 128, 128 - y % 128), hole = Math.hypot(x % 128 - 26 - (x % 128 > 64 ? 76 : 0), y % 128 - 26 - (y % 128 > 64 ? 76 : 0)); h = fine * .5 + (jx < 2 || jy < 2 ? -1.5 : 0) + (hole < 4 ? -1.3 : 0) + (v(x, y * .12, 30) - .5) * .35; q = .78 + .2 * (big - .5) - .16 * ss(.55, .8, v(x, y * .2, 24)); }
      if (kind === "ziegel") { var row = y >> 4, ox = (x + (row & 1) * 16) & M, m = y % 16 < 2 || ox % 32 < 2, id = g[(ox >> 5) + row * 16 & 4095]; h = m ? -1.6 : fine * .9 + (id - .5) * .9; q = m ? .95 : .62 + .26 * id; }
      if (kind === "platten") { var c = Math.floor(x / 64) + (y >> 6) * 4, k = Math.min(x % 64, 63 - x % 64, y % 64, 63 - y % 64); h = (k < 2 ? -1.9 : k < 4 ? -.5 : 0) + fine * .7 + (g[c * 7] - .5) * .8; q = .66 + .22 * (big - .5) - .34 * ss(.52, .72, big) + (k < 2 ? .2 : 0); }
      if (kind === "paneel") { var e = Math.min(x % 64, 63 - x % 64, y % 128, 127 - y % 128); h = (e < 2 ? -2.2 : e < 5 ? -.6 : 0) + fine * .16; q = .24 + .22 * big + (e < 2 ? .5 : 0); }
      H[i] = h; Q[i] = clamp(q, .04, 1);
    }
    function image(f) { return canvas(S, S, function (c) { var im = c.createImageData(S, S); if (!im || !im.data || im.data.length !== n * 4) return; for (var i = 0; i < n; i++) { var x = i & M, y = i >> 8, dx = H[y << 8 | (x - 1 & M)] - H[y << 8 | (x + 1 & M)], dy = H[(y + 1 & M) << 8 | x] - H[(y - 1 & M) << 8 | x], l = Math.sqrt(1 + dx * dx + dy * dy); f(im.data, i * 4, dx / l, dy / l, 1 / l, Q[i]); im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); }); }
    function data(cn) { var t = new T.CanvasTexture(cn); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = ""; t.anisotropy = 4; return t; }
    return { normal: function () { return data(image(function (d, i, a, b, c) { d[i] = 128 + a * 127; d[i + 1] = 128 + b * 127; d[i + 2] = 128 + c * 127; })); }, rough: function () { return data(image(function (d, i, a, b, c, q) { d[i] = d[i + 1] = d[i + 2] = q * 255; })); }, packed: function () { return data(image(function (d, i, a, b, c, q) { d[i] = 128 + a * 127; d[i + 1] = 128 + b * 127; d[i + 2] = q * 255; })); } };
  }
  /* Standardmaterial mit Relief. rx, ry = Wiederholungen des Reliefs je Einheit der Bildkoordinaten */
  function pbr(kind, opt, rx, ry, depth) { var f = relief(kind), n = f.normal(), r = f.rough(); n.repeat.set(rx, ry); r.repeat.set(rx, ry); return new T.MeshStandardMaterial(Object.assign({ normalMap: n, roughnessMap: r, roughness: 1, metalness: 0, normalScale: new T.Vector2(depth || .8, depth || .8), envMapIntensity: .7 }, opt)); }

  /* ================= Fassaden: Fenster werden im Shader gezeichnet =================
     Jede Wand ist eine einzige Fläche. uv = Meter an der Fassade, kind = [Bauart, Zufallswert, Leuchtfarbe, –].
     Bauarten: 0 glatt, 1 Büroraster, 2 Lichtbänder, 3 Apartmentturm mit leuchtenden Deckenkanten, 4 Glas, 5 Art déco, 6 Altbau, 7 angestrahlter Stein */
  var HUE = [0xa04dff, 0xff3fae, 0x2fbcff, 0x2fffd0, 0xff8a30, 0xc8d8ff];
  function facadeMaterial() {
    var U = { fWin: { value: 1 }, fRat: { value: .4 }, fGlass: { value: new T.Color() }, fSunC: { value: new T.Color() }, fSunD: { value: new T.Vector3(0, 1, 0) }, fStreet: { value: 1 }, fA: { value: relief("beton").packed() }, fB: { value: relief("ziegel").packed() } };
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .9 });
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = "attribute vec4 kind;attribute vec2 fuv;varying vec4 vK;varying vec2 vM;varying vec3 vNW,vPW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vK=kind;vM=fuv;vNW=normal;vPW=position;");
      s.fragmentShader = [
        "uniform sampler2D fA,fB;uniform float fWin,fRat,fStreet;uniform vec3 fGlass,fSunC,fSunD;varying vec4 vK;varying vec2 vM;varying vec3 vNW,vPW;",
        "float fh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
        "vec3 fHue(float h){return h<.5?vec3(.38,.08,1.):h<1.5?vec3(1.,.05,.42):h<2.5?vec3(.03,.50,1.):h<3.5?vec3(.03,1.,.62):h<4.5?vec3(1.,.25,.03):vec3(.55,.68,1.);}",
        "float fLit(vec2 c,float s,float r,float b){float f=fh(vec2(c.y*1.7+s*91.,s*37.));r=mix(r,clamp(r*2.1*step(.38,f)*(.6+f),0.,.97),b);return step(1.-r,fh(c+s*vec2(311.,173.)))*(.35+.65*fh(c.yx+s*77.));}"
      ].join("\n") + "\n" + s.fragmentShader.replace("#include <color_fragment>", [
        "#include <color_fragment>",
        "vec3 fEm=vec3(0.);float fR=.8,fM=0.;vec2 fN=vec2(0.);{",
        " float ty=floor(vK.x+.5),sd=floor(vK.y*10000.+.5)*.0001;vec2 dM=max(fwidth(vM),vec2(1e-4));vec3 hue=fHue(vK.z);",
        // Relief in Metern: Ziegel 2 m, Beton 5 m je Kachel, waagerechte Flächen nach Weltkoordinaten
        " bool flatTop=abs(vNW.y)>.7;vec2 rm=(flatTop?vPW.xz:vM);vec3 re=ty>5.5&&ty<6.5&&!flatTop?texture2D(fB,rm*.5).rgb:texture2D(fA,rm*(ty>6.5?.33:.2)).rgb;",
        " fR=re.b;fN=(re.rg*2.-1.)*(1.-smoothstep(.05,.30,max(dM.x,dM.y)))*1.1;",
        " if(ty>.5&&ty<6.5){",
        "  vec2 ce=vec2(2.7,3.5),wi=vec2(.62,.55);float ra=1.,ba=0.;",
        "  if(ty>5.5){ce=vec2(3.2,3.5);wi=vec2(.42,.52);ra=.95;}else if(ty>4.5){ce=vec2(3.,3.6);wi=vec2(.46,.62);ra=.9;}else if(ty>3.5){ce=vec2(1.8,3.6);wi=vec2(.90,.86);ra=.5;ba=.6;}",
        "  else if(ty>2.5){ce=vec2(4.,3.2);wi=vec2(.84,.56);ra=.72;}else if(ty>1.5){ce=vec2(5.4,3.6);wi=vec2(.965,.44);ra=1.5;ba=.75;}",
        "  vec2 g=vM/ce,fw=dM/ce;vec2 L=max(log2(fw*1.35),0.),l0=floor(L),lf=smoothstep(.2,.9,L-l0),s0=exp2(l0);",
        "  vec2 ca=floor(g/s0),cb=floor(g/(s0*2.));float r=fRat*ra;",
        "  float li=mix(mix(fLit(ca,sd,r,ba),fLit(vec2(cb.x,ca.y),sd,r,ba),lf.x),mix(fLit(vec2(ca.x,cb.y),sd,r,ba),fLit(cb,sd,r,ba),lf.x),lf.y);",
        "  vec2 f=abs(fract(g)-.5),m2=clamp((wi*.5-f)/fw+.5,0.,1.);m2=mix(m2,wi,smoothstep(.35,.9,fw));float mk=m2.x*m2.y;",
        "  float w=fh(floor(g/max(s0,vec2(1.)))*.7+sd*53.);vec3 wc=w<.60?vec3(1.,.63,.27):w<.80?vec3(1.,.80,.52):w<.92?vec3(.55,.78,1.):hue;",
        "  float near=1.-smoothstep(.03,.14,fw.y);vec2 wu=clamp((fract(g)-.5)/wi+.5,0.,1.);float bay=ty>1.5&&ty<2.5?4.:ty>3.5&&ty<4.5?1.:2.;vec2 fu=dM/(ce*wi);",
        "  float bx=abs(fract(wu.x*bay+.5)-.5)/bay,bar=1.-clamp((bx-.018)/max(fu.x,.004),0.,1.);float tr=1.-clamp((abs(wu.y-.74)-.012)/max(fu.y,.006),0.,1.);float fr0=max(bar,tr*step(ty,3.5));",
        "  float id=fh(floor(g)+floor(wu.x*bay)*.37+sd*17.);float blind=step(1.-id*.75,wu.y)*step(.45,id);",
        "  float room=(.50+.62*wu.y)*(1.-.42*blind)*(.82+.36*fh(floor(vec2(wu.x*9.,wu.y*5.))+floor(g)*3.));",
        "  float inside=mix(1.,room*(1.-.92*fr0),near);",
        "  diffuseColor.rgb*=mix(1.,.86+.2*step(.5,fract(g.y*.5)),.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.25,.36),mk*(1.-li*.8));",
        // Fensterglas: glatt und spiegelnd, Laibung und Rahmen geben Tiefe
        "  fR=mix(fR,.07+.10*fh(floor(g)+sd*9.),mk);fM=mk*.88*(1.-near*fr0);fN*=1.-mk;fN+=(vec2(fh(floor(g)+3.),fh(floor(g)+8.))-.5)*.05*mk;vec2 ed=(wi*.5-f)*ce;vec2 sgn=sign(fract(g)-.5);fN-=sgn*smoothstep(.16,.02,abs(ed-.05))*step(-.12,min(ed.x,ed.y))*near*.8;",
        "  fEm+=wc*li*mk*inside*fWin*(ty>1.5&&ty<2.5?.82:1.05);",
        "  vec3 vw=normalize(vPW-cameraPosition);float fr=pow(1.-abs(dot(vw,vNW)),2.);vec3 rf=reflect(vw,vNW);float up=smoothstep(-.1,.5,rf.y);",
        "  fEm+=mk*(1.-li)*fGlass*(.03+.30*fr)*(1.-.55*up);",
        "  float sg=max(dot(normalize(rf*vec3(1.,.4,1.)),fSunD),0.);fEm+=fSunC*mk*(pow(sg,7.)*.95+pow(max(dot(vNW,fSunD),0.),3.)*.16)*(.55+.45*fh(ca*3.1+sd));",
        "  if(ty>2.5&&ty<3.5){float e=clamp((.075-abs(fract(g.y+.04)-.04))/fw.y+.5,0.,1.);e=mix(e,.15,smoothstep(.35,.9,fw.y));fEm+=hue*e*fWin*.62;}",
        "  if(ty>4.5&&ty<5.5){float p=clamp((abs(fract(g.x)-.5)-.36)/fw.x+.5,0.,1.);diffuseColor.rgb*=1.+p*.7;fEm+=hue*p*.10*fStreet*exp(-vM.y*.012);}",
        "  fEm+=(hue*.11+vec3(.05,.028,.018))*exp(-max(vM.y,0.)*.105)*fStreet;",
        " }else if(ty>6.5){float j=smoothstep(.0,.08,abs(fract(vM.y/2.2)-.5)*2.);float st=.55+.45*fh(floor(vM/vec2(4.4,2.2))+vec2(step(1.,mod(floor(vM.y/2.2),2.))*.5,0.));diffuseColor.rgb*=.6+.6*st;fEm+=hue*(.035+.30*exp(-max(vM.y,0.)*.05))*fStreet*(.45+.55*j)*st;}",
        "}"].join("\n")).replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(fR,.05,1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=fM;").replace("#include <normal_fragment_maps>", "{vec3 nw=normalize(vNW);vec3 tb=abs(nw.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);vec3 tt=normalize(cross(tb,nw));vec3 bb=cross(nw,tt);normal=normalize(normal+mat3(viewMatrix)*(tt*fN.x+bb*fN.y));}").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=fEm;");
    };
    m.customProgramCacheKey = function () { return "skylineFacadePBR"; }; m.userData.U = U; return m;
  }

  /* ---------- Sammler für Häuser ---------- */
  var tmpC = {}; function rgb(h) { return tmpC[h] || (tmpC[h] = new T.Color(h)); }
  function City() { this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.f = []; }
  City.prototype.quad = function (A, B, C, D, color, b, kind, uv) {
    var ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, q = rgb(color), i = this.p.length / 3, k = kind || [0, 0, 0], w = uv || [0, 0, 1, 1]; b = b == null ? 1 : b;
    this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]);
    for (var e = 0; e < 4; e++) { this.n.push(nx / l, ny / l, nz / l); this.c.push(q.r * b, q.g * b, q.b * b); this.k.push(k[0], k[1], k[2], 0); }
    this.u.push(w[0], w[1], w[2], w[1], w[2], w[3], w[0], w[3]); this.f.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  var CELL = [1, 2.7, 5.4, 4, 1.8, 3, 3.2, 4.4];
  /* Quader im Hauskoordinatensystem: x längs der Fassade, z zur Straße. base = Höhe des Fußes über Straßenniveau */
  City.prototype.box = function (F, x, y, z, w, h, d, color, kind, b, opt) {
    var l = x - w / 2, r = x + w / 2, k = z - d, self = this, t = kind ? kind[0] : 0, c = CELL[t], v0 = (opt && opt.base || 0) + y; b = b == null ? 1 : b;
    function wall(f, len, s) { var n = t ? Math.max(1, Math.round(len / c)) * c : len, o = t ? Math.floor((kind[1] * 97 + s * 13) % 61) * c : 0; self.quad(f(0, y), f(len, y), f(len, y + h), f(0, y + h), color, b, kind, [o, v0, o + n, v0 + h]); }
    wall(function (a, y) { return F(l + a, y, z); }, w, 0); wall(function (a, y) { return F(r, y, z - a); }, d, 1); wall(function (a, y) { return F(l, y, k + a); }, d, 2); if (!(opt && opt.open)) wall(function (a, y) { return F(r - a, y, k); }, w, 3);
    this.quad(F(l, y + h, z), F(r, y + h, z), F(r, y + h, k), F(l, y + h, k), color, b * .8); if (opt && opt.floor) this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b * .7);
  };
  City.prototype.drum = function (F, x, y, z, r0, r1, h, n, color, kind, b, base) { for (var i = 0; i < n; i++) { var p = 6.2831853 * i / n, q = 6.2831853 * (i + 1) / n, c = 6.2831853 * r0 / n; this.quad(F(x + r0 * Math.sin(p), y, z + r0 * Math.cos(p)), F(x + r0 * Math.sin(q), y, z + r0 * Math.cos(q)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), color, b, kind, [i * c, (base || 0) + y, (i + 1) * c, (base || 0) + y + h]); if (r1 > .05) this.quad(F(x, y + h, z), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x, y + h, z), color, b); } };
  City.prototype.mesh = function (mat) { if (!this.f.length) return null; var g = new T.BufferGeometry(), a = this; [["position", a.p, 3], ["normal", a.n, 3], ["color", a.c, 3], ["kind", a.k, 4], ["fuv", a.u, 2]].forEach(function (q) { g.setAttribute(q[0], new T.Float32BufferAttribute(q[1], q[2])); }); g.setIndex(a.f); g.computeBoundingSphere(); return new T.Mesh(g, mat); };
  /* leuchtende Flächen und Schilder: Position, Farbe, Bildausschnitt */
  var SOLID = [2040, 2040, 8, 8]; /* weißes Eck im Bilderbogen für reine Leuchtflächen */
  function Glow() { this.p = []; this.c = []; this.u = []; this.f = []; }
  Glow.prototype.quad = function (A, B, C, D, color, b, tile, flip) { var q = rgb(color), i = this.p.length / 3, s = tile || SOLID; b = (b == null ? 1 : b) * (tile ? .55 : 1); this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]); for (var e = 0; e < 4; e++) this.c.push(q.r * b, q.g * b, q.b * b); var u0 = (s[0] + 1.5) / 2048, u1 = (s[0] + s[2] - 1.5) / 2048, v0 = 1 - (s[1] + s[3] - 1.5) / 2048, v1 = 1 - (s[1] + 1.5) / 2048; this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.f.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  Glow.prototype.box = function (F, x, y, z, w, h, d, color, b) { var l = x - w / 2, r = x + w / 2, k = z - d, t = y + h; this.quad(F(l, y, z), F(r, y, z), F(r, t, z), F(l, t, z), color, b); this.quad(F(r, y, z), F(r, y, k), F(r, t, k), F(r, t, z), color, b); this.quad(F(l, y, k), F(l, y, z), F(l, t, z), F(l, t, k), color, b); this.quad(F(r, y, k), F(l, y, k), F(l, t, k), F(r, t, k), color, b); this.quad(F(l, t, z), F(r, t, z), F(r, t, k), F(l, t, k), color, b); this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b); };
  Glow.prototype.mesh = function (mat) { if (!this.f.length) return null; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.f); g.computeBoundingSphere(); return new T.Mesh(g, mat); };
  function frame(x, y, z, ox, oz) { return function (a, b, c) { return [x + a * oz + c * ox, y + b, z - a * ox + c * oz]; }; }

  /* ---------- Bilderbogen: 12 Läden, 8 senkrechte Schilder, 12 Werbetafeln (alles erfundene Namen) ---------- */
  var SHOPS = [["PLATTENKISTE", "#ff4fb0", "VINYL · KASSETTEN"], ["NUDELBAR 88", "#ff5a3c", "BIS 5 UHR"], ["SPÄTI", "#38d8ff", "24 STUNDEN"], ["ARCADE", "#b060ff", "40 AUTOMATEN"], ["NACHTCAFÉ", "#ffb03a", "ESPRESSO · KUCHEN"], ["WASCHSALON", "#40ffd0", "SB · MÜNZEN"], ["FOTO 1H", "#ffd84a", "FILME · RAHMEN"], ["TONSTUDIO", "#ff4f7a", "AUFNAHME LÄUFT"], ["PIXELKINO", "#6a7aff", "HEUTE: DOPPELNACHT"], ["SUSHI BUCHT", "#ff6fc8", "FRISCH VOM KAI"], ["MODEM & CO", "#58ff9a", "COMPUTER · SPIELE"], ["BLUMEN NOVA", "#ff8ad0", "AUCH NACHTS"]];
  var UPRIGHT = [["HOTEL", "#ff4fae"], ["KINO", "#38d0ff"], ["BAR", "#ffb03a"], ["JAZZ", "#b060ff"], ["CLUB", "#ff3f7a"], ["RAMEN", "#ff6a3a"], ["DISCO", "#40ffd0"], ["LOFTS", "#8a9aff"]];
  var ADS = [["WALKTAPE", "Musik für die Nacht", 0], ["PIXEL COLA", "kalt. kälter. pixel.", 1], ["RADIO 99.9", "Nachtfahrt · live", 2], ["NEON DRIFT", "Skyline-Bucht", 3], ["MODEM 56K", "schnell wie nie", 4], ["HOTEL LUNA", "Zimmer mit Aussicht", 5], ["AQUA 2000", "Baden bei Mondschein", 6], ["KASSETTEN-CLUB", "Freitag ab 22 Uhr", 7], ["TURBO", "Reifen · Lack · Klang", 8], ["SKYLINE TV", "Kanal 7", 9], ["LICHTSPIELE", "Heute Nacht", 10], ["PALMA AIR", "täglich in die Sonne", 11]];
  var T_SHOP = [], T_UP = [], T_AD = [], ti;
  for (ti = 0; ti < 12; ti++) T_SHOP.push([ti % 4 * 512, (ti >> 2) * 256, 512, 256]); for (ti = 0; ti < 8; ti++) T_UP.push([ti * 256, 768, 256, 512]); for (ti = 0; ti < 12; ti++) T_AD.push([ti % 4 * 512, 1280 + (ti >> 2) * 256, 512, 256]);
  function signSheet(cv) {
    return cv(2048, 2048, function (x) {
      var r = rng(77), i, j; x.fillStyle = "#000"; x.fillRect(0, 0, 2048, 2048); x.textAlign = "center"; x.textBaseline = "middle";
      function neon(s, px, py, size, col, max, font) { x.font = (font || "italic 900 ") + size + "px Hud, 'Arial Black', sans-serif"; x.shadowColor = col; x.shadowBlur = size * .42; x.fillStyle = col; x.fillText(s, px, py, max); x.fillText(s, px, py, max); x.shadowBlur = 0; x.fillStyle = "#ffffffd0"; x.font = (font || "italic 900 ") + size + "px Hud, 'Arial Black', sans-serif"; x.globalAlpha = .62; x.fillText(s, px, py, max); x.globalAlpha = 1; }
      SHOPS.forEach(function (q, n) { var a = T_SHOP[n][0], b = T_SHOP[n][1]; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip();
        x.fillStyle = "#0a0a18"; x.fillRect(a, b, 512, 256); var warm = n % 3 !== 2, g = x.createLinearGradient(0, b + 86, 0, b + 250); g.addColorStop(0, warm ? "#ffd49a" : "#9fe4ff"); g.addColorStop(.6, warm ? "#c86a48" : "#3a7ac0"); g.addColorStop(1, "#1a1030");
        x.fillStyle = g; x.fillRect(a + 14, b + 92, 330, 152); x.fillRect(a + 376, b + 92, 120, 164);
        for (i = 0; i < 34; i++) { x.fillStyle = [q[1], "#ffe9a8", "#7ae0ff", "#2a1238", "#ff7ac0", "#1a1a34"][i % 6]; x.globalAlpha = .75; var w = 8 + r() * 30, h = 8 + r() * 52; x.fillRect(a + 18 + r() * 300, b + 242 - h - (i % 3) * 34, w, h); } x.globalAlpha = 1;
        /* Gäste als Schattenriss */ x.fillStyle = "#140a22"; for (i = 0; i < 4; i++) { var px = a + 44 + i * 78 + r() * 30; x.beginPath(); x.arc(px, b + 168, 11, 0, 7); x.fill(); x.fillRect(px - 15, b + 178, 30, 70); }
        x.fillStyle = "#06060f"; [10, 120, 232, 342, 372, 434, 494].forEach(function (p) { x.fillRect(a + p, b + 88, 6, 168); }); x.fillRect(a, b + 84, 512, 8); x.fillRect(a + 14, b + 140, 330, 3);
        x.strokeStyle = q[1]; x.lineWidth = 4; x.strokeRect(a + 10, b + 8, 492, 70); neon(q[0], a + 256, b + 36, 48, q[1], 450); x.fillStyle = "#fff0d8"; x.font = "700 17px Hud, Arial, sans-serif"; x.fillText(q[2], a + 256, b + 66, 420); x.restore(); });
      UPRIGHT.forEach(function (q, n) { var a = T_UP[n][0], b = T_UP[n][1]; x.fillStyle = "#0c0a1c"; x.fillRect(a, b, 256, 512); x.shadowColor = q[1]; x.shadowBlur = 24; x.strokeStyle = q[1]; x.lineWidth = 9; x.strokeRect(a + 18, b + 18, 220, 476); x.shadowBlur = 0; x.strokeStyle = "#ffffffa0"; x.lineWidth = 3; x.strokeRect(a + 18, b + 18, 220, 476); var l = q[0].split(""), h = 440 / l.length; l.forEach(function (ch, i) { neon(ch, a + 128, b + 38 + h * (i + .5), Math.min(112, h * 1.05), q[1], 200, "900 "); }); });
      ADS.forEach(function (q, n) { var a = T_AD[n][0], b = T_AD[n][1], k = q[2]; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip();
        var pal = [["#0a2a9c", "#d818b0"], ["#c01048", "#ff8a3a"], ["#1a0a6a", "#ff4f9a"], ["#2a0a8a", "#ff6a5a"], ["#042a4a", "#10b0a0"], ["#120a4a", "#6a2ab0"], ["#0a3a9c", "#40e0ff"], ["#4a0a7a", "#ff3f8a"], ["#1a1a2a", "#ff5a20"], ["#0a0a3a", "#4a5aff"], ["#3a0a2a", "#ffb03a"], ["#1a6ad0", "#ffb8d8"]][k], g = x.createLinearGradient(a, b, a, b + 256); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(a, b, 512, 256);
        if (k === 3 || k === 2 || k === 11) { var s = x.createLinearGradient(0, b + 60, 0, b + 230); s.addColorStop(0, "#ff4fa0"); s.addColorStop(1, "#ffe07a"); x.fillStyle = s; x.beginPath(); x.arc(a + 390, b + 150, 84, 0, 7); x.fill(); x.fillStyle = "#1a0a3a"; for (i = 0; i < 18; i++) { var h0 = 30 + r() * 96; x.fillRect(a + 230 + i * 17, b + 256 - h0, 15, h0); } }
        if (k === 0 || k === 7) { x.fillStyle = "#141428"; x.fillRect(a + 330, b + 62, 150, 116); x.fillStyle = "#c8d0f0"; x.fillRect(a + 344, b + 76, 122, 60); x.fillStyle = "#141428"; [374, 436].forEach(function (p) { x.beginPath(); x.arc(a + p, b + 106, 17, 0, 7); x.fill(); x.fillStyle = "#e8ecff"; x.beginPath(); x.arc(a + p, b + 106, 6, 0, 7); x.fill(); x.fillStyle = "#141428"; }); for (i = 0; i < 4; i++) { x.fillStyle = i ? "#8a90b8" : "#ff4f80"; x.fillRect(a + 344 + i * 32, b + 150, 26, 14); } }
        if (k === 6 || k === 5) { x.strokeStyle = "#d8ffff"; x.lineWidth = 5; for (j = 0; j < 5; j++) { x.beginPath(); for (i = 0; i <= 20; i++) x.lineTo(a + 260 + i * 13, b + 130 + j * 24 + Math.sin(i * .9 + j) * 6); x.stroke(); } x.fillStyle = "#ffe0f4"; x.beginPath(); x.arc(a + 420, b + 70, 30, 0, 7); x.fill(); }
        if (k === 1 || k === 8 || k === 4 || k === 9 || k === 10) for (i = 0; i < 46; i++) { x.fillStyle = ["#ffffff", pal[1], "#ffe04a", "#38d8ff"][i % 4]; x.globalAlpha = .5; var z = 8 + (i % 4) * 8; x.fillRect(a + 280 + Math.floor(r() * 9) * 26, b + 20 + Math.floor(r() * 8) * 27, z, z); } x.globalAlpha = 1;
        x.fillStyle = "#00001050"; x.fillRect(a, b + 60, 350, 134); x.textAlign = "left"; x.font = "italic 900 70px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#fff"; x.fillText(q[0], a + 22, b + 112, 400); x.font = "700 30px Hud, Arial, sans-serif"; x.fillStyle = "#ffe8b0"; x.fillText(q[1], a + 24, b + 166, 380); x.textAlign = "center"; x.strokeStyle = "#ffffffb0"; x.lineWidth = 6; x.strokeRect(a + 5, b + 5, 502, 246); x.restore(); });
      x.fillStyle = "#fff"; x.fillRect(2039, 2039, 9, 9);
    });
  }

  /* ---------- Zerstörbare Kleinteile ---------- */
  function prop(i, bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    if (i === 0) return merge([bx(1.04, .16, 1.04, 0, .08, 0, 0x7a1828), bx(1.08, .34, 1.08, 0, 2.34, 0, 0xff3a50), bx(.82, .2, 1.1, 0, 2.34, 0, 0xfff0d0), bx(.1, 2.1, .1, -.47, 1.15, -.47, 0xe03048), bx(.1, 2.1, .1, .47, 1.15, -.47, 0xe03048), bx(.1, 2.1, .1, -.47, 1.15, .47, 0xe03048), bx(.1, 2.1, .1, .47, 1.15, .47, 0xe03048), bx(.84, 1.96, .84, 0, 1.16, 0, 0xbfeaff), bx(.86, .06, .86, 0, .8, 0, 0xe03048), bx(.86, .06, .86, 0, 1.5, 0, 0xe03048)]);
    if (i === 1) return merge([bx(.7, .92, .56, 0, .72, 0, 0x28b0d8), bx(.56, .4, .6, 0, .9, 0, 0xfff4d0), bx(.74, .1, .6, 0, 1.22, 0, 0x1a5a78), bx(.12, .3, .12, -.24, .14, 0, 0x2a2a40), bx(.12, .3, .12, .24, .14, 0, 0x2a2a40)]);
    if (i === 2) return merge([bx(.78, .6, .72, -.3, .3, 0, 0xb88a56), bx(.7, .52, .64, .42, .26, .1, 0xa07444), bx(.62, .5, .6, -.12, .85, .04, 0xc89a64), bx(.8, .05, .16, -.3, .61, 0, 0xe8c890)]);
    return merge([cyl(.2, .26, .24, 8, 0x26263e, 0, .12, 0), cyl(.075, .075, 1.9, 8, 0xff5fc8, 0, 1.15, 0), cyl(.13, .13, .12, 8, 0x26263e, 0, 2.12, 0)]);
  }
  /* 8 Glasscheibe im Rahmen, 9 Leuchtreklame, 10 Cafétisch mit Stühlen */
  function extra(bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    function chair(x, r) { var c = [bx(.46, .08, .46, 0, .46, 0, 0xff5fa8), bx(.46, .5, .07, 0, .74, -.22, 0xff5fa8), bx(.06, .46, .06, -.18, .23, .18, 0xd0d4f0), bx(.06, .46, .06, .18, .23, .18, 0xd0d4f0), bx(.06, .46, .06, -.18, .23, -.18, 0xd0d4f0), bx(.06, .46, .06, .18, .23, -.18, 0xd0d4f0)]; return merge(c).rotateY(r).translate(x, 0, 0); }
    return [
      merge([bx(3.9, 2.5, .05, 0, 1.35, 0, 0x6fd8ff), bx(4.1, .14, .14, 0, 2.66, 0, 0xffffff), bx(4.1, .14, .14, 0, .07, 0, 0xffffff), bx(.14, 2.7, .14, -2.02, 1.35, 0, 0xffffff), bx(.14, 2.7, .14, 2.02, 1.35, 0, 0xffffff), bx(.5, 3, .03, -.8, 1.35, .03, 0xc8f4ff), bx(.2, 2.6, .03, .2, 1.35, .03, 0xc8f4ff)]),
      merge([bx(1.9, 1.15, .22, 0, 1.02, 0, 0x2a1050), bx(1.96, .1, .26, 0, 1.6, 0, 0xff3fae), bx(1.96, .1, .26, 0, .45, 0, 0xff3fae), bx(.1, 1.24, .26, -.96, 1.02, 0, 0xff3fae), bx(.1, 1.24, .26, .96, 1.02, 0, 0xff3fae), bx(1.4, .2, .27, 0, 1.24, 0, 0x4fe0ff), bx(1, .16, .27, 0, .92, 0, 0xffc040), bx(.14, .46, .14, -.6, .22, 0, 0x181828), bx(.14, .46, .14, .6, .22, 0, 0x181828)]),
      merge([cyl(.5, .5, .06, 12, 0xf4f0ff, 0, .78, 0), cyl(.05, .05, .78, 6, 0xb8bce0, 0, .39, 0), cyl(.28, .3, .05, 8, 0xb8bce0, 0, .03, 0), cyl(.07, .09, .2, 6, 0xffc860, .1, .9, .05), chair(-.92, 1.57), chair(.92, -1.57)])
    ];
  }
  var PM = {};
  function propMat(kind) { if (kind === 8) return PM.glass = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide }); if (kind === 9) return PM.neon = new T.MeshBasicMaterial({ vertexColors: true }); return null; }

  function parasols(k, put, open, split, o) {
    var i, j, n = 0, R = rng(909), N = k.N;
    function road(kind, i, d, r, c, mat, turn) { i = (i + N) % N; if (split(i) || o.inTun(i) || open(i, d > 0 ? 1 : -1) || open((i + 4) % N, d > 0 ? 1 : -1)) return; var p = o.at(k, i, d, .02); o.add(kind, p[0], p[1], p[2], k.P[i].h + (turn || 0), r, c, mat); }
    function lane(sc, kind, j, d, r, c, mat, turn, up) { if (j < 0 || j > sc.N) return; var p = o.scAt(sc, j, d, .04 + (up || 0)); o.add(kind, p[0], p[1], p[2], sc.P[j].h + (turn || 0), r, c, mat); }
    /* Boulevard: Cafétische und Schirme auf beiden Seiten, dazwischen Leuchtreklamen */
    for (i = k.at(.35); i !== k.at(3.7); i = (i + 1) % N) { n++; if (n % 9) continue; var q = k.P[i], s = n % 18 ? 1 : -1, d = s * (q.hw + 1.35); if (n % 27 === 0) { if (!split(i) && !open(i, s)) put(i, d, 6); } else road(10, i, d, 1.05, 0xff7ab8, "wood", R() * 3); road(n % 36 ? 10 : 9, i + 2, d, 1.1, 0xff5fb8, n % 36 ? "wood" : "glass", R() * .4); }
    /* Häuserschlucht und Gasse: dichte Folge am Rand, die Mitte bleibt frei */
    [[6.58, 6.9], [8.16, 8.86]].forEach(function (z, e) { for (i = k.at(z[0]), n = 0; i < k.at(z[1]); i += 4, n++) { var s = n % 2 ? 1 : -1, d = s * (k.P[i].hw - .35), kd = [3, 4, 9, 1, 4, 3, 2][n % 7]; road(kd, i, d, .85, { 1: 0xff7a18, 2: 0xd83048, 3: 0x2fa8c8, 4: 0xc89a64, 9: 0xff5fb8 }[kd], { 1: "cone", 2: "glass", 3: "metal", 4: "cardboard", 9: "glass" }[kd], kd === 9 ? 0 : s * 1.57); } });
    /* Kurvenränder: Stapel aus Kartons, Telefonzellen, Reklamen */
    [5.92, 6.08, 6.98, 7.5, 8.05, 11.86, 12.12, 12.9, 13.12, 14.5, 15.1, 16.95, 17.5, 18.1, 19.1, 19.8, 20.3, 3.9, 4.1].forEach(function (v, e) { i = k.at(v); for (j = 0; j < 5; j++) { var q = k.P[(i + j * 2) % N], s = q.k > 0 ? -1 : 1; road([4, 2, 4, 9, 3][(j + e) % 5], i + j * 2, s * (q.hw + 1.1), 1, [0xc89a64, 0xd83048, 0xc89a64, 0xff5fb8, 0x2fa8c8][(j + e) % 5], ["cardboard", "glass", "cardboard", "glass", "metal"][(j + e) % 5], R()); } });
    /* Hochstraße: Kegel und Reklamen an der Sprungkuppe */
    for (i = k.at(13.4); i < k.at(13.95); i += 5) { q = k.P[i]; road(1, i, q.hw - .5, .8, 0xff7a18, "cone"); road(i % 2 ? 9 : 1, i + 2, -(q.hw - .4), .9, 0xff5fb8, i % 2 ? "glass" : "cone"); }
    /* Abkürzungen: Glasfronten quer über die ganze Breite, dahinter Kartons, Tische, Reklamen */
    function front(sc, j, up) { [-4.1, 0, 4.1].forEach(function (d) { lane(sc, 8, j, d, 2.0, 0x9fe8ff, "glass", 0, up); }); }
    o.cuts.forEach(function (sc, c) {
      var a = Math.max(23, sc.inInner.cut + 5), b = Math.min(sc.N - 20, sc.outInner.cut - 5);
      if (c === 0) { front(sc, a + 2); for (j = a + 6; j < b; j += 4) { lane(sc, 4, j, -3.4 + (j % 3) * 1.1, 1, 0xc89a64, "cardboard", R()); lane(sc, j % 8 ? 4 : 3, j + 1, 3.6 - (j % 3), 1, 0xc89a64, "cardboard", R()); } front(sc, b - 1); }
      if (c === 1) { front(sc, a); front(sc, sc.lip + 7, 1.6); for (j = sc.lip + 18; j < b; j += 5) { lane(sc, 9, j, 4.4, 1, 0xff5fb8, "glass"); lane(sc, 4, j + 2, -4.4, 1, 0xc89a64, "cardboard", R()); } }
      if (c === 2) { front(sc, a); for (j = a + 5; j < b; j += 4) { lane(sc, j % 8 ? 10 : 6, j, (j % 8 ? 1 : -1) * 4, 1.05, 0xff7ab8, "wood", R() * 3); lane(sc, 10, j + 2, -4.3, 1.05, 0xff7ab8, "wood", R() * 3); } front(sc, b); }
      if (c === 3) { front(sc, a + 6); for (j = a + 12; j < b; j += 6) { lane(sc, [1, 9, 1, 4, 2][(j / 6 | 0) % 5], j, (j / 6 | 0) % 2 ? 4.6 : -4.6, .95, 0xff7a18, ["cone", "glass", "cone", "cardboard", "glass"][(j / 6 | 0) % 5]); } front(sc, Math.round((a + b) / 2)); front(sc, b - 2); }
    });
  }

  /* ================= Aufbau der Kulisse ================= */
  function scenery(c) {
    var k = c.k, P = k.P, N = k.N, hgt = c.hgt, R = rng(4711), i, j, s, q, n, PI2 = 6.2831853, cv = c.cv, cuts = c.cuts;
    function V(v) { return k.at(v); }
    function between(i, a, b) { a = V(a); b = V(b); return a <= b ? i >= a && i <= b : i >= a || i <= b; }
    function P_(i) { return P[((i % N) + N) % N]; }
    var cityM = facadeMaterial(), FU = cityM.userData.U, plainM = new T.MeshLambertMaterial({ vertexColors: true });
    var sheet = c.tex(signSheet(cv), 1, 1), glowM = new T.MeshBasicMaterial({ map: sheet, vertexColors: true }), dim = []; sheet.anisotropy = 8;
    /* freier Platz: kein Fahrbahnrand, keine Abkürzung näher als r. Über dem Tunnel darf gebaut werden */
    function clear(x, z, r, own) {
      for (var i = 0; i < N; i += 2) { var q = P[i]; if (q.tun) continue; var dx = q.p.x - x, dz = q.p.z - z, w = q.wall + r; if (dx * dx + dz * dz < w * w) return false; }
      for (var a = 0; a < cuts.length; a++) for (i = 0; i <= cuts[a].N; i += 2) { q = cuts[a].P[i].p; dx = q.x - x; dz = q.z - z; w = 7.8 + (own === a ? Math.min(r, .6) : r); if (dx * dx + dz * dz < w * w) return false; }
      return true;
    }
    function rib(i0, i1, fn, mat, vs) { /* Band entlang der Strecke: fn → [[Abstand, absolute Höhe, u], …] */
      var pos = [], uv = [], idx = [], m = 0; for (var i = i0; i <= i1; i++) { var q = P_(i), a = fn(q, i); m = a.length; a.forEach(function (e) { pos.push(q.p.x + q.r.x * e[0], e[1], q.p.z + q.r.z * e[0]); uv.push(e[2], i * k.dl / (vs || 8)); }); }
      for (i = 0; i < i1 - i0; i++) for (var j = 0; j + 1 < m; j++) { var o = i * m + j; idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); } return c.add(c.geo(pos, uv, idx), mat);
    }
    var chunks = Object.create(null), taken = [];
    function chunk(x, z) { var id = Math.floor(x / 360) + ":" + Math.floor(z / 360); if (!chunks[id]) { chunks[id] = { b: new City(), g: new Glow() }; chunks[id].s = chunks[id].g; } return chunks[id]; }
    function place(x, z, r, gap) { for (var i = 0; i < taken.length; i++) { var o = taken[i], e = o[2] + r + (gap || 0), dx = o[0] - x, dz = o[1] - z; if (dx * dx + dz * dz < e * e) return false; } taken.push([x, z, r]); return true; }
    var beacons = [], halos = { pink: [], cyan: [], warm: [], white: [], violet: [] };
    var BK = !!c.back, DR = BK ? 1 : -1; /* Rückwärts zeigen Schilder zur anderen Seite */
    function along(i, d, y) { q = P_(i); return frame(q.p.x + q.r.x * (d || 0), y == null ? q.p.y : y, q.p.z + q.r.z * (d || 0), DR * q.t.x, DR * q.t.z); } /* z zum Fahrer hin */

    /* ================= Hochhäuser ================= */
    var WALLC = [0x2a2a48, 0x34304e, 0x26304a, 0x3c2f4c, 0x22263e, 0x30384e, 0x453a56];
    function crown(F, w, d, H, ch, hue, t) { /* Dachaufbau, Lichtkante, Mast mit rotem Blinklicht */
      ch.b.box(F, 0, H, -d * .28, w * .5, 3.4, d * .42, 0x2a2a40); if (hue >= 0) { ch.g.box(F, 0, H - .1, .08, w + .3, .34, .14, HUE[hue]); ch.g.box(F, 0, H - .1, -d + .06, w + .3, .34, .14, HUE[hue]); [-1, 1].forEach(function (s) { ch.g.box(F, s * (w / 2 + .05), H - .1, 0, .14, .34, d, HUE[hue]); }); }
      if (t) { ch.b.box(F, w * .12, H + 3.4, -d * .45, .5, t, .5, 0x4a4a66); var p = F(w * .12, H + 3.6 + t, -d * .47); beacons.push(p); }
    }
    function tower(F, w, d, H, ty, seed, ch) {
      var hue = Math.floor(seed * 997) % 6, col = WALLC[Math.floor(seed * 7919) % 7], kd = [ty, seed, hue], ant = H > 62 && seed * 31 % 1 < .5 ? 8 + seed * 57 % 1 * 18 : 0;
      ch.b.box(F, 0, -4, 0, w, 4, d, 0x24243a);
      if (ty === 5 && H > 34) { var h1 = H * .58, h2 = H * .24, h3 = H - h1 - h2; ch.b.box(F, 0, 0, 0, w, h1, d, col, kd); ch.g.box(F, 0, h1 - .1, .1, w + .2, .3, .16, HUE[hue]); ch.b.box(F, 0, h1, -d * .1, w * .76, h2, d * .8, col, kd); ch.b.box(F, 0, h1 + h2, -d * .22, w * .5, h3, d * .56, col, kd); var tp = H, r = w * .3; for (var e = 0; e < 3; e++) { ch.b.box(F, 0, tp, -d * .5 + r * .9 * (1 - e * .3), r * 1.8 * (1 - e * .3), 3.2, r * 1.8 * (1 - e * .3), 0x3c3a58); ch.g.box(F, 0, tp + 2.8, -d * .5 + r * .9 * (1 - e * .3) + .1, r * 1.8 * (1 - e * .3) + .2, .3, .14, HUE[hue]); tp += 3.2; } ch.b.drum(F, 0, tp, -d * .5, 1.1, .12, H * .2, 6, 0x5a5878); beacons.push(F(0, tp + H * .2, -d * .5)); return; }
      if (ty === 3) { /* Apartmentturm: helle Ecklisenen, violette Kanten */ ch.b.box(F, 0, 0, 0, w, H, d, 0x4a3f70, [3, seed, hue < 2 ? hue : seed * 71 % 1 < .7 ? 0 : 1]); hue = hue < 2 ? hue : 0; [-1, 1].forEach(function (s) { ch.g.box(F, s * (w / 2 - .1), 5, .22, .28, H - 4, .24, HUE[hue], .9); ch.g.box(F, s * (w / 2 - .1), 5, -d + .02, .28, H - 4, .24, HUE[hue], .9); }); crown(F, w, d, H, ch, hue, ant); return; }
      ch.b.box(F, 0, 0, 0, w, H, d, ty === 4 ? 0x1c2c44 : col, kd);
      if (H > 46 && seed * 13 % 1 < .45) { ch.b.box(F, 0, H, -d * .12, w * .72, H * .16, d * .74, col, kd); crown(function (a, b, z) { return F(a, b + H * .16, z - d * .12); }, w * .72, d * .74, H, ch, seed * 17 % 1 < .7 ? hue : -1, ant); } else crown(F, w, d, H, ch, seed * 17 % 1 < .6 ? hue : -1, ant);
    }
    /* Straßenseite: Ladenzeile, Vordach mit Lichtkante, senkrechtes Schild, Werbetafel */
    function street(F, w, H, seed, ch) {
      var units = Math.max(1, Math.round(w / 9.6)), hue = Math.floor(seed * 997) % 6, m, t; for (m = 0; m < units; m++) ch.s.quad(F(-w / 2 + w * m / units, 0, .06), F(-w / 2 + w * (m + 1) / units, 0, .06), F(-w / 2 + w * (m + 1) / units, 4.8, .06), F(-w / 2 + w * m / units, 4.8, .06), 0xffffff, .95, T_SHOP[Math.floor(seed * 7717 + m * 5) % 12]);
      ch.b.box(F, 0, 4.8, 1.5, w * .98, .3, 1.5, 0x20203a, null, 1, { floor: true }); ch.g.box(F, 0, 4.86, 1.58, w * .98, .16, .08, HUE[hue]);
      if (seed * 19 % 1 < .62 && H > 14) { t = T_UP[Math.floor(seed * 5309) % 8]; var x = (seed * 23 % 1 - .5) * (w - 4), h = 7.6, y = 6; ch.b.box(F, x, y - .15, 3.9, .36, h + .3, 3.8, 0x14142a, null, 1, { floor: true }); [1, -1].forEach(function (s) { ch.s.quad(F(x + s * .2, y, s > 0 ? 3.88 : .16), F(x + s * .2, y, s > 0 ? .16 : 3.88), F(x + s * .2, y + h, s > 0 ? .16 : 3.88), F(x + s * .2, y + h, s > 0 ? 3.88 : .16), 0xffffff, 1.25, t); }); }
      if (seed * 29 % 1 < .3 && H > 26) { t = T_AD[Math.floor(seed * 6151) % 12]; var bw = Math.min(w - 2, 13); ch.b.box(F, 0, 13.6, .5, bw + .6, bw / 2 + .6, .5, 0x10101e, null, 1, { floor: true }); ch.s.quad(F(-bw / 2, 13.9, .54), F(bw / 2, 13.9, .54), F(bw / 2, 13.9 + bw / 2, .54), F(-bw / 2, 13.9 + bw / 2, .54), 0xffffff, 1.1, t); }
    }
    /* Häuserzeile entlang einer Fahrbahn. off(q) = Abstand der Fassade zur Mitte */
    function row(path, count, i0, i1, sides, off, make, own) {
      sides.forEach(function (s) {
        for (var i = i0; i < i1; i++) {
          var q = path.P[((i % count) + count) % count], b = make(i, s, q); if (!b) continue; var w = b.w, d = b.d, o = off(q, i, s), fx = q.p.x + q.r.x * s * o, fz = q.p.z + q.r.z * s * o, ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, ok = true;
          [[-.5, 0], [0, 0], [.5, 0], [-.5, -1], [.5, -1], [0, -.5], [0, -1], [-.5, -.5], [.5, -.5]].forEach(function (e) { if (!ok) return; var x = fx + e[0] * w * oz + e[1] * d * ox, z = fz - e[0] * w * ox + e[1] * d * oz; if (!clear(x, z, b.gap, own) || hgt.shore(x, z) < (b.shore == null ? 12 : b.shore)) ok = false; });
          if (!ok || !place(cx, cz, Math.min(w, d) * .5 + Math.abs(w - d) * .22, .2)) continue;
          var y = b.y == null ? GROUND : b.y(fx, fz, cx, cz); b.fn(frame(fx, y, fz, ox, oz), chunk(cx, cz), R(), w, d, y); i += Math.max(1, Math.round(w * .9 / path.dl) - 1);
        }
      });
    }
    function pickType(H) { var r = R(); return H < 22 ? (r < .6 ? 6 : r < .8 ? 5 : 1) : r < .24 ? 1 : r < .42 ? 2 : r < .60 ? 3 : r < .78 ? 4 : 5; }
    function block(hMin, hMax, gap, shops) { return function () { var H = hMin + Math.pow(R(), 1.5) * (hMax - hMin), w = 15 + R() * 13, d = 15 + R() * 8, ty = pickType(H); return { w: w, d: d, gap: gap, fn: function (F, ch, seed, w, d) { tower(F, w, d, H, ty, seed, ch); if (shops) street(F, w, H, seed, ch); } }; }; }

    /* ---- Parkhaus zuerst: die Rampe der vierten Abkürzung läuft mitten hindurch ---- */
    (function garage() {
      var sc = cuts[3], j0 = 0, j1 = 0; for (j = 4; j < sc.N - 4; j++) { var z = sc.P[j].p.z; if (z > -188 && !j0) j0 = j; if (z < 34) j1 = j; }
      var B = new City(), G = new Glow(), W = sc.WALL + .5, step = 3, levels = 7, FH = 3.7, base = GROUND - .4, top = base + levels * FH, carC = [0x9a2f3f, 0x2f4a8a, 0xc8c8d8, 0x3a3a4a, 0x2f7a70, 0xb08a30];
      for (j = j0; j < j1; j += step) {
        var a = sc.P[j], b = sc.P[Math.min(sc.N, j + step)], L = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z), F = frame(a.p.x, 0, a.p.z, -a.t.x, -a.t.z), m = (j - j0) / step, y = (a.p.y + b.p.y) / 2, lo = Math.min(a.p.y, b.p.y), hi = Math.max(a.p.y, b.p.y);
        /* Decke über der Rampe mit Leuchtröhren quer zur Fahrt */
        if (hi + 5.6 < top + 3) { B.quad(F(-W, a.p.y + 5.4, 0), F(W, a.p.y + 5.4, 0), F(W, b.p.y + 5.4, -L), F(-W, b.p.y + 5.4, -L), 0x5a5c78, .9); B.quad(F(-W, b.p.y + 5.75, -L), F(W, b.p.y + 5.75, -L), F(W, a.p.y + 5.75, 0), F(-W, a.p.y + 5.75, 0), 0x3a3a52); G.box(F, m % 2 ? -3.4 : 3.4, y + 5.16, -L * .5, 3.6, .14, .3, 0xe8f6ff, 1); G.box(F, m % 2 ? 3.4 : -3.4, y + 5.2, -L * .5, 1.2, .1, .3, 0x3fffc0, .8); }
        [-1, 1].forEach(function (s) {
          var cx = s * (W + .5), o = F(s * (W + 9.5), 0, -L / 2); if (!clear(o[0], o[2], 10.5, 3)) return;
          B.box(F, cx, base - 6, 0, .75, top - base + 6, .75, 0x7a7a98); B.box(F, s * (W + 17.4), base - 6, 0, .8, top - base + 7, .8, 0x6a6a88);
          for (var e = 0; e <= levels; e++) { var yy = base + e * FH; if (yy > lo - .7 && yy < hi + .25) continue; B.box(F, s * (W + 9), yy - .34, 0, 17.4, .34, L + .02, 0x62627e, null, 1, { floor: true });
            if (e < levels) { G.box(F, s * (W + 9), yy + FH - .62, -L * .5, 9, .1, .2, e % 2 ? 0xffe8c0 : 0xdff0ff, .72); if (R() < .62) { var p = carC[Math.floor(R() * 6)], X = s * (W + 6.4 + (R() < .5 ? 0 : 6.4)); B.box(F, X, yy + .25, -L * .5 + .95, 4.3, .78, 1.9, p); B.box(F, X - s * .2, yy + 1.02, -L * .5 + .8, 2.3, .6, 1.6, 0x10101e); G.box(F, X - s * 2.16, yy + .55, -L * .5 + .7, .06, .16, 1.4, s > 0 ? 0xff3038 : 0xfff0d0, .7); } }
            B.box(F, s * (W + 17.6), yy, 0, .22, 1.05, L + .02, 0x8080a4); if (e) G.box(F, s * (W + 17.72), yy + .98, 0, .1, .12, L + .02, e % 2 ? 0x2fc8ff : 0xff3fae); }
          if (m % 3 === 0) place(o[0], o[2], 12);
        });
      }
      function sign(j, txt, tile, y) { var a = sc.P[j], F = frame(a.p.x, a.p.y, a.p.z, DR * a.t.x, DR * a.t.z); [-1, 1].forEach(function (s) { B.box(F, s * (W + .7), -3, .3, .7, y + 6, .6, 0x3a3a58); }); B.box(F, 0, y, .4, 2 * W + 2, 2.3, .6, 0x14142a, null, 1, { floor: true }); G.box(F, 0, y - .1, .46, 2 * W + 2, .14, .1, 0xff3fae); G.box(F, 0, y + 2.28, .46, 2 * W + 2, .14, .1, 0x2fc8ff); label(txt, F(0, y + 1.15, .5), a.h + (BK ? 0 : Math.PI), 12, 2, "#ffd24a", "#14142a"); }
      sign(j0 - 1, BK ? "AUSFAHRT  ↑" : "PARKHAUS  ↓", 0, 6.2); sign(j1 + 1, BK ? "PARKHAUS  ↑" : "AUSFAHRT  ↑", 0, 6.2);
      [[B, cityM], [G, glowM]].forEach(function (e) { var m = e[0].mesh(e[1]); if (m) { m.name = "Parkhaus"; c.group.add(m); } });
      for (j = j0; j < j1; j += 6) sc.lanterns.push(c.scAt(sc, j, 0, 5));
    })();
    function label(txt, p, ry, w, h, col, bg) { var t = c.tex(cv(1024, Math.round(1024 * h / w), function (x, W, H) { x.fillStyle = bg || "#0c0a1c"; x.fillRect(0, 0, W, H); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 " + Math.round(H * .66) + "px Hud, 'Arial Black', sans-serif"; x.shadowColor = col; x.shadowBlur = H * .2; x.fillStyle = col; x.fillText(txt, W / 2, H * .53, W * .94); x.shadowBlur = 0; x.fillStyle = "#ffffffb0"; x.fillText(txt, W / 2, H * .53, W * .94); }), 1, 1), m = c.add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); m.position.set(p[0], p[1], p[2]); m.rotation.y = ry; dim.push(m.material); return m; }

    /* ---- Dachsprung: ein Häuserblock unter der Fahrbahn, Technik und Reklame auf den Dächern ---- */
    (function roofs() {
      var sc = cuts[1], a = sc.inInner.cut + 3, b = sc.outInner.cut - 3, B = new City(), G = new Glow(), S = G, n = 0;
      for (j = a; j < b; j += 5, n++) {
        var p = sc.P[j], e = sc.P[Math.min(sc.N, j + 5)], L = Math.hypot(e.p.x - p.p.x, e.p.z - p.p.z) + .4, dx = (e.p.x - p.p.x) / L, dz = (e.p.z - p.p.z) / L, F = frame(p.p.x, 0, p.p.z, -dx, -dz), y = GROUND, lo = 1e9; for (var m = j; m <= j + 5; m++) lo = Math.min(lo, sc.P[Math.min(sc.N, m)].p.y - (sc.lip ? 3.65 * ss(-41, 0, (m - sc.lip) * sc.dl) * ss(68, 0, (m - sc.lip) * sc.dl) : 0)); lo -= 1.7;
        var wL = 6 + (n * 7 % 5) * 1.6, wR = 6 + (n * 11 % 5) * 1.6, seed = R(), okL = fits(F, -(sc.WALL + wL), -L), okR = fits(F, sc.WALL + wR, -L); if (!okL) wL = .6; if (!okR) wR = .6;
        B.box(function (x, y, z) { return F(x, y + GROUND, z); }, (wR - wL) / 2, -3, 0, sc.WALL * 2 + wL + wR, lo - GROUND + 3, L, 0x342f4c, [n % 3 ? 6 : 1, seed, n % 6]);
        [[-1, wL, okL], [1, wR, okR]].forEach(function (z) { if (!z[2]) return; var s = z[0], x = s * (sc.WALL + z[1] / 2 + .4); B.box(F, s * (sc.WALL + z[1] - .2), lo, 0, .3, .9, L, 0x4a4668); G.box(F, s * (sc.WALL + z[1] - .02), lo + .74, 0, .1, .12, L, HUE[n % 6]);
          if (n % 3 === 0) { B.box(F, x, lo, -3, 3, 2.2, 3.4, 0x6a6a88); B.box(F, x, lo + 2.2, -3.6, 1.6, .5, 2, 0x3a3a50); } else if (n % 3 === 1) { B.drum(F, x, lo + 2.4, -6, 1.9, 1.9, 3.2, 10, 0x6a4a48); B.drum(F, x, lo + 5.6, -6, 2.1, .1, 1.4, 10, 0x4a3438); [-1, 1].forEach(function (u) { B.box(F, x + u * 1.2, lo, -5, .2, 2.4, .2, 0x2a2a3a); B.box(F, x + u * 1.2, lo, -7, .2, 2.4, .2, 0x2a2a3a); }); } else { B.box(F, x, lo + 1.4, -7, 4.4, 2.6, .3, 0x10101e); S.quad(F(x - 2.1, lo + 1.5, -6.95), F(x + 2.1, lo + 1.5, -6.95), F(x + 2.1, lo + 3.9, -6.95), F(x - 2.1, lo + 3.9, -6.95), 0xffffff, 1.1, T_AD[n % 12]); } });
        var o = F(0, 0, -L / 2); place(o[0], o[2], 13);
      }
      /* Rahmen der Scheibe hinter dem Absprung */
      var g = sc.P[sc.lip + 7], F2 = frame(g.p.x, g.p.y + 1.6, g.p.z, -g.t.x, -g.t.z); [-1, 1].forEach(function (s) { B.box(F2, s * 6.7, -6, .2, .4, 9.4, .4, 0x8a8ab0); }); G.box(F2, 0, 3, .2, 13.8, .34, .4, 0xff3fae); label("DURCH!", F2(0, 4.2, .3), g.h + Math.PI, 7, 1.7, "#4fe6ff");
      [[B, cityM], [G, glowM]].forEach(function (e) { var m = e[0].mesh(e[1]); if (m) c.group.add(m); }); for (j = a; j < b; j += 9) sc.lanterns.push(c.scAt(sc, j, j % 2 ? 5 : -5, 5));
      function fits(F, x, L) { for (var e = 0; e < 3; e++) { var p = F(x, 0, L * e / 2); if (!clear(p[0], p[2], 1.2, 1)) return false; } return true; }
    })();

    /* ---- Häuserschlucht und Gasse: geschlossene Fronten mit Läden, dahinter die Türme ---- */
    row(k, N, V(6.5), V(6.96), [-1, 1], function (q) { return q.wall + 2.3 + 3.2 * (1 - q.slim); }, block(52, 104, 1.7, true));
    row(k, N, V(7.98), V(8.98), [-1, 1], function () { return 15.4; }, block(46, 118, 1.4, true));
    row(k, N, V(5.9), V(8.1), [-1, 1], function (q) { return q.wall + 5.9; }, block(26, 74, 4.6, true));
    /* Rampen und Hochstraße: Fassaden dicht an der Brüstung */
    row(k, N, V(11.5), V(13.1), [-1, 1], function (q) { return q.wall + 6; }, block(30, 86, 3.4, true));
    row(k, N, V(13), V(14.4), [-1, 1], function (q) { return q.wall + 3.4; }, block(40, 96, 2.4, true));
    row(k, N, V(8.9), V(9.42), [-1, 1], function (q) { return q.wall + 14.5; }, block(24, 60, 4, true));
    /* Lieferhof: niedrige Backsteinhallen mit Rolltoren */
    row(cuts[0], cuts[0].N + 1, 16, cuts[0].N - 12, [-1, 1], function () { return 9; }, function () { var H = 8 + R() * 9; return { w: 11 + R() * 5, d: 10, gap: .7, fn: function (F, ch, seed, w, d) { ch.b.box(F, 0, -3, 0, w, H + 3, d, 0x5a3a48, [6, seed, 4], 1, { base: 0 }); ch.b.box(F, 0, 3.9, 1.4, w * .9, .24, 1.4, 0x2a2a40, null, 1, { floor: true }); ch.g.box(F, 0, 3.92, 1.46, w * .9, .12, .08, HUE[Math.floor(seed * 40) % 6]); for (var m = -1; m <= 1; m += 2) { ch.b.box(F, m * w * .23, 0, .12, w * .34, 3.4, .12, 0x8a8aa8); ch.g.box(F, m * w * .23, 3.5, .2, w * .3, .12, .1, 0xffd8a0, .9); } } }; }, 0);
    for (j = 20; j < cuts[0].N - 14; j += 8) cuts[0].lanterns.push(c.scAt(cuts[0], j, j % 16 ? 5 : -5, 4.4));
    /* Boulevard und Zufahrt: Hotels und Apartmenttürme auf der Landseite */
    row(k, N, V(.3), N, [1], function (q) { return q.wall + 9; }, block(24, 88, 5, true)); row(k, N, V(1), V(3.86), [1], function (q) { return q.wall + 9; }, block(22, 84, 5, true));
    row(k, N, V(19.1), N, [-1, 1], function (q) { return q.wall + 6.5; }, block(18, 64, 4.6, true)); row(k, N, 0, V(1), [1], function (q) { return q.wall + 9; }, block(24, 88, 5, true));
    row(cuts[3], cuts[3].N + 1, 110, cuts[3].N - 20, [-1, 1], function () { return 10.5; }, block(16, 44, 2, true), 3);

    /* ---- Wahrzeichen der Innenstadt, erfundene Bauten ---- */
    function big(x, z, w, d, H, ty, seed) { if (!clear(x, z, Math.max(w, d) * .62) || !place(x, z, Math.max(w, d) * .62)) return; tower(frame(x, GROUND, z + d / 2, 0, 1), w, d, H, ty, seed, chunk(x, z)); }
    big(-250, 150, 38, 38, 188, 5, .3131); big(-452, 196, 27, 24, 118, 3, .017); big(-404, 214, 27, 24, 146, 3, .0161); big(-352, 236, 26, 24, 102, 3, .0172); big(-458, 74, 30, 26, 152, 4, .4422); big(-448, -22, 28, 26, 104, 2, .7117); big(-120, 118, 40, 30, 168, 2, .5523); big(20, 176, 30, 30, 134, 4, .2917); big(150, 90, 34, 30, 154, 1, .6413); big(-20, 40, 32, 32, 122, 5, .1719); big(300, 170, 30, 26, 112, 3, .0195); big(250, 20, 30, 30, 96, 2, .8113); big(-330, 50, 30, 30, 128, 1, .9241); big(-210, 20, 30, 26, 108, 3, .0213);
    /* Rundturm mit Lichtringen */
    (function () { var x = -330, z = 142; if (!clear(x, z, 20) || !place(x, z, 20)) return; var ch = chunk(x, z), F = frame(x, GROUND, z, 0, 1); ch.b.drum(F, 0, 0, 0, 16, 16, 132, 24, 0x22304c, [4, .377, 2]); for (var e = 0; e < 5; e++) ringG(ch.g, F, 126 + e * 1.7, 16.2, HUE[e % 2 ? 1 : 2]); ringG(ch.g, F, 62, 16.2, HUE[2]); ch.b.drum(F, 0, 132, 0, 9, 9, 9, 16, 0x2a3650, [4, .377, 2]); ch.b.drum(F, 0, 141, 0, .7, .1, 30, 6, 0x6a6a8a); beacons.push(F(0, 171, 0)); })();
    function ringG(g, F, y, r, col) { for (var e = 0; e < 24; e++) { var a = PI2 * e / 24, b = PI2 * (e + 1) / 24; g.quad(F(r * Math.sin(a), y, r * Math.cos(a)), F(r * Math.sin(b), y, r * Math.cos(b)), F(r * Math.sin(b), y + .5, r * Math.cos(b)), F(r * Math.sin(a), y + .5, r * Math.cos(a)), col); } }

    /* ---- Blöcke: Raster aus Straßen, in der Mitte am höchsten, nach außen flacher ---- */
    function lots(x0, x1, z0, z1, hf, dens) { for (var x = x0; x < x1; x += 30) for (var z = z0; z < z1; z += 30) { if (R() > dens) continue; var X = x + (R() - .5) * 5, Z = z + (R() - .5) * 5, H = hf(X, Z) * (.45 + R() * .9), w = 17 + R() * 7, d = 17 + R() * 7; if (H < 7 || hgt.shore(X, Z) < 16 || hgt.hill(X, Z) > .06 || !clear(X, Z, 15.5) || !place(X, Z, 11.6, .4)) continue; tower(frame(X, GROUND, Z + d / 2, 0, 1), w, d, H, pickType(H), R(), chunk(X, Z)); } }
    lots(-500, 480, -90, 350, function (x, z) { return 22 + 82 * Math.exp(-((x + 170) * (x + 170) / 72000 + (z - 90) * (z - 90) / 26000)); }, .92);
    lots(-420, 40, -330, -130, function () { return 34; }, .95);
    lots(-1000, 220, -800, -392, function (x, z) { return 16 + 58 * Math.exp(-((x + 260) * (x + 260) / 110000 + (z + 460) * (z + 460) / 20000)); }, .85);
    lots(-1000, -500, -390, -205, function () { return 30; }, .9); lots(540, 860, 80, 400, function () { return 24; }, .85); lots(700, 1180, -160, 380, function () { return 17; }, .7);

    /* ---- Inseltürme gegenüber dem Boulevard, violett angestrahlt wie auf der Vorlage ---- */
    (function island() { var ch = { b: new City(), g: new Glow() }; COLUMNS.slice(0, 7).forEach(function (o, n) { var H = [118, 176, 150, 92, 162, 78, 126][n], w = [38, 30, 34, 36, 30, 34, 32][n]; tower(frame(o[0], 1.6, o[1] + 12, 0, -1), w, 24, H, [3, 3, 3, 1, 3, 5, 3][n], [.0171, .0163, .0185, .433, .0161, .521, .0193][n], ch); });
      for (j = 0; j < 46; j++) { var x = -700 + j * 25 + R() * 10; tower(frame(x, 1.6, 1010 + R() * 40, 0, -1), 14 + R() * 12, 12, 10 + R() * R() * 60, 1 + Math.floor(R() * 6), R(), ch); } var F = frame(-120, -1, 860, 0, -1); ch.b.box(F, 0, 0, 0, 1240, 2.6, 260, 0x14121f); for (j = 0; j < 80; j++) { var X = -610 + j * 15.4; ch.g.box(F, X, 2.6, .2, 2.2, .9, .3, j % 5 ? 0xffc890 : 0xff5fae, .9); }
      var a = ch.b.mesh(cityM), b = ch.g.mesh(glowM); a.name = "Insel"; c.group.add(a); c.group.add(b); })();

    /* ---- Hängebrücke: Steinpfeiler mit Spitzbogen, Tragseile mit Lichterketten ---- */
    (function bridge() {
      var a = V(BRIDGE[0]), b = V(BRIDGE[1]), p1 = V(4.58), p2 = V(5.36), B = new City(), G = new Glow(), bulbs = [], ropes = [], TOP = 42;
      rib(a, b, function (q) { var w = q.wall + .9, y = q.p.y; return [[-w, y - .1, 0], [-w, y - 2.6, .1], [-w + 1.4, y - 2.9, .2], [w - 1.4, y - 2.9, .8], [w, y - 2.6, .9], [w, y - .1, 1]]; }, pbr("beton", { color: 0x3a3654, side: T.DoubleSide }, 5, 1.6, .9));
      function pylon(i) {
        var q = P[i], F = frame(q.p.x, 0, q.p.z, -q.t.x, -q.t.z), y = q.p.y, w = q.wall + 1.2, o = w + 5.4, kd = [7, .3, 0], col = 0x5a5478, seg = 10, D = 7; function K(x, h, z) { return F(x, h, z + D / 2); }
        [-1, 1].forEach(function (s) { B.box(K, s * (w + o) / 2, -9, 0, o - w, y + TOP + 9, D, col, kd, 1, { base: -y }); B.box(K, s * (w + o) / 2, -9, .8, o - w + 1.6, y + 5, D + 1.6, 0x4a4468, kd, 1, { base: -y }); });
        /* Spitzbogen: zwei Kreisbögen, darüber Mauerwerk */
        for (var e = 0; e < seg * 2; e++) { var u0 = e / seg - 1, u1 = (e + 1) / seg - 1, h = function (u) { return y + 12 + 13 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 1.75))) * (1 - .12 * Math.abs(u)); }, x0 = u0 * w, x1 = u1 * w, t = y + 30; [[0, 1], [-D, -1]].forEach(function (z) { var A = K(x0, h(u0), z[0]), C = K(x1, h(u1), z[0]), E = K(x1, t, z[0]), H = K(x0, t, z[0]), uv = [x0, h(u0) - y, x1, 30]; z[1] > 0 ? B.quad(A, C, E, H, col, 1, kd, uv) : B.quad(C, A, H, E, col, 1, kd, uv); }); B.quad(K(x0, h(u0), -D), K(x1, h(u1), -D), K(x1, h(u1), 0), K(x0, h(u0), 0), col, .8, kd, [0, 8, 4, 12]); }
        /* oberes Geschoss mit zwei Fenstern */
        B.box(K, 0, y + 36, 0, 2 * w, 6, D, col, kd, 1, { base: -y, floor: true }); B.box(K, 0, y + 30, 0, 2.6, 6, D, col, kd, 1, { base: -y }); B.box(K, 0, y + TOP, .9, 2 * o + 1.8, 1.6, D + 1.8, 0x6a6490, kd, 1, { base: -y, floor: true });
        G.box(K, 0, y + TOP - .3, 1, 2 * o + 2, .34, .2, HUE[0]); G.box(K, 0, y + TOP - .3, -D - .8, 2 * o + 2, .34, .2, HUE[0]); beacons.push(K(-o + 1, y + TOP + 3, -3), K(o - 1, y + TOP + 3, -3));
      }
      pylon(p1); pylon(p2);
      function rope(i) { var u, y0 = P[p1].p.y + TOP - 1, y1 = P[p2].p.y + TOP - 1; if (i >= p1 && i <= p2) { u = (i - p1) / (p2 - p1); var mid = P[Math.round((p1 + p2) / 2)].p.y + 4.2; return lerp(y0, y1, u) - ((y0 + y1) / 2 - mid) * 4 * u * (1 - u); } if (i < p1) { u = (i - a) / (p1 - a); return lerp(P[a].p.y + 2, y0, Math.pow(u, 1.55)); } u = (b - i) / (b - p2); return lerp(P[b].p.y + 2, y1, Math.pow(u, 1.55)); }
      [-1, 1].forEach(function (s) { var prev = null; for (var i = a; i <= b; i += 3) { var q = P[i], d = s * (q.wall + 2.2), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y = rope(i), cur = [x, y, z]; if (prev) ropes.push([prev, cur, .42, .42]); if (i % 2 === a % 2 && y - q.p.y > 2.4 && Math.abs(i - p1) > 2 && Math.abs(i - p2) > 2) ropes.push([[x, q.p.y - .4, z], [x, y, z], .1, .1]); bulbs.push([x, y + .5, z]); prev = cur; } });
      c.struts(ropes, new T.MeshLambertMaterial({ color: 0x5a5678, emissive: 0x120c2a }), new T.BoxGeometry(1, 1, 1));
      var bm = new T.MeshBasicMaterial({ color: 0xdfe8ff }); dim.push(bm); c.inst(new T.SphereGeometry(.34, 8, 6), bm, bulbs.map(function (p) { return { x: p[0], y: p[1], z: p[2] }; })); bulbs.forEach(function (p) { halos.white.push(p); });
      /* Lichtband an der Fahrbahnkante */ for (i = a; i < b; i += 2) [-1, 1].forEach(function (s) { var q = P[i], e = P[i + 1], d0 = s * (q.wall + .95), A = [q.p.x + q.r.x * d0, q.p.y - .7, q.p.z + q.r.z * d0], C = [e.p.x + e.r.x * d0, e.p.y - .7, e.p.z + e.r.z * d0]; if (s > 0) { var t = A; A = C; C = t; } G.quad(A, C, [C[0], C[1] + .22, C[2]], [A[0], A[1] + .22, A[2]], i % 4 ? HUE[0] : HUE[1]); });
      var m = B.mesh(cityM), g = G.mesh(glowM); m.name = "Brücke"; c.group.add(m); c.group.add(g);
    })();

    /* ---- Hochstraße: Unterseite, Pfeiler mit Neonringen, Leuchtröhren über der Gasse ---- */
    (function deck() {
      var a = V(VIADUCT[0]), b = V(VIADUCT[1]), piers = [], B = new City(), G = new Glow();
      rib(a, b, function (q) { var w = q.wall + .62, y = q.p.y; return [[-w, y - .15, 0], [-w + .1, y - 1.5, .1], [-w + 2.6, y - 2.1, .2], [w - 2.6, y - 2.1, .8], [w - .1, y - 1.5, .9], [w, y - .15, 1]]; }, pbr("beton", { color: 0x4a4664, side: T.DoubleSide }, 5, 1.6, 1));
      for (i = a + 3; i < b - 2; i += 6) { q = P[i]; var low = null, best = 400; for (n = V(6.9); n < V(9.3); n++) { var o = P[n], e = (o.p.x - q.p.x) * (o.p.x - q.p.x) + (o.p.z - q.p.z) * (o.p.z - q.p.z); if (e < best) { best = e; low = o; } }
        [-1, 1].forEach(function (s) { var d = s * (low ? 9.3 : q.wall * .62), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y0 = hgt(x, z) - 1, y1 = q.p.y - 1.9; if (y1 - y0 < 1.6) return; for (var n = 0; n < N; n++) { var o = P[n]; if (!o.tun && Math.abs(n - i) > 30 && o.p.y < q.p.y - 5 && Math.hypot(o.p.x - x, o.p.z - z) < o.wall + 1.4) return; } piers.push({ x: x, y: (y0 + y1) / 2, z: z, ry: q.h, sx: 1.5, sy: y1 - y0, sz: 1.5 }); if (low) { var F = frame(x, GROUND, z, -q.t.x, -q.t.z); G.box(F, 0, 3.4, .84, 1.66, .16, 1.68, HUE[(i / 6 | 0) % 2 ? 1 : 2]); G.box(F, 0, 4, .84, 1.66, .16, 1.68, HUE[(i / 6 | 0) % 2 ? 2 : 1]); } });
        var FD = frame(q.p.x, q.p.y - 2.1, q.p.z, -q.t.x, -q.t.z); B.box(FD, 0, -.9, .8, q.wall * 1.8, .9, 1.6, 0x4a4664, null, 1, { floor: true }); }
      c.inst(new T.CylinderGeometry(.5, .56, 1, 10), pbr("beton", { color: 0x6a6488 }, 1, 2.5, 1), piers);
      /* Leuchtröhren und Hängeschilder unter dem Deck, im Takt der Fahrt */
      for (i = V(8.02), n = 0; i < V(8.96); i += 4, n++) { q = P[i]; var F = frame(q.p.x, q.p.y, q.p.z, DR * q.t.x, DR * q.t.z), hu = HUE[[1, 2, 0, 4][n % 4]]; G.box(F, 0, 9.3, .2, 13, .2, .34, hu); [-1, 1].forEach(function (s) { G.box(F, s * 6.5, 5.6, .2, .18, 3.7, .3, hu); }); c.canopy.push([q.p.x, q.p.y + 7.4, q.p.z]); if (n % 2) c.lights.push([q.p.x, q.p.y + 8.9, q.p.z, new T.Color(hu)]); if (n % 6 === 3) { var t = T_AD[(n * 5) % 12], ch = chunk(q.p.x, q.p.z); B.box(F, 0, 5.9, .6, 8.6, 3.1, .3, 0x10101e, null, 1, { floor: true }); ch.s.quad(F(-4, 6.05, .64), F(4, 6.05, .64), F(4, 8.85, .64), F(-4, 8.85, .64), 0xffffff, 1.15, t); } }
      c.addRoof(V(8.02), V(8.96)); var m = B.mesh(cityM), g = G.mesh(glowM); m.name = "Hochstraße"; c.group.add(m); c.group.add(g);
    })();

    /* ---- Häuserschlucht: Leuchtbögen und Lichterketten quer über die Straße ---- */
    (function canyon() { var B = new City(), G = new Glow(), wires = [], lamps = []; for (i = V(6.6), n = 0; i < V(6.9); i += 6, n++) { q = P[i]; var F = frame(q.p.x, q.p.y, q.p.z, DR * q.t.x, DR * q.t.z), hu = HUE[[4, 1, 2][n % 3]], w = q.wall + 1.1; [-1, 1].forEach(function (s) { G.box(F, s * w, .8, .2, .16, 7.2, .26, hu); }); G.box(F, 0, 8, .2, w * 2 + .2, .2, .3, hu); if (n % 2) { var ch = chunk(q.p.x, q.p.z); [-1, 1].forEach(function (s) { ch.s.quad(F(s * 6.8 - 1.5, 9.4, .1), F(s * 6.8 + 1.5, 9.4, .1), F(s * 6.8 + 1.5, 15.4, .1), F(s * 6.8 - 1.5, 15.4, .1), 0xffffff, 1.2, T_UP[(n + s + 8) % 8]); }); } }
      for (i = V(6.96), n = 0; i < V(7.96); i += 5, n++) { q = P[i]; var A = null; for (j = 0; j <= 8; j++) { var u = j / 8 * 2 - 1, d = u * (q.wall + 4), C = [q.p.x + q.r.x * d, q.p.y + 9.4 - 2 * (1 - u * u), q.p.z + q.r.z * d]; if (A) wires.push([A, C, .05, .05]); lamps.push({ x: C[0], y: C[1] - .2, z: C[2], c: [0xffd8a0, 0xff7ac8, 0x7ae0ff][(j + n) % 3] }); A = C; } }
      c.struts(wires, new T.MeshLambertMaterial({ color: 0x2a2a40 }), new T.BoxGeometry(1, 1, 1)); var lm = new T.MeshBasicMaterial({ color: 0xffffff }); dim.push(lm); c.inst(new T.SphereGeometry(.2, 6, 5), lm, lamps); c.group.add(G.mesh(glowM)); })();

    /* ---- Tunnel: violette Wandplatten, Lichtbögen, zwei Leuchtenreihen an der schwarzen Decke ---- */
    var nm = new T.MeshBasicMaterial({ color: 0xff4fc8 }), palmAt = [], emis = [];
    (function tunnel() {
      var a = V(TUNNEL[0]), b = V(TUNNEL[1]), i0, i1, G = new Glow(), B = new City(), spots = [];
      function W(q) { return q.wall + .5; }
      function tube(i0, i1, fn, mat, vs) { return rib(i0, i1, function (q) { return fn(q).map(function (e) { return [e[0], q.p.y + e[1], e[2]]; }); }, mat, vs); }
      var tt = c.tex(cv(1024, 1024, function (x, w, h) { /* x quer über Wand–Decke–Wand, y längs (48 m) */
        x.fillStyle = "#06050e"; x.fillRect(0, 0, w, h); var r = rng(12), i, j, m;
        for (m = 0; m < 2; m++) { x.save(); if (m) { x.translate(w, 0); x.scale(-1, 1); }
          var g = x.createLinearGradient(0, 0, 400, 0); g.addColorStop(0, "#160a34"); g.addColorStop(.12, "#5a1a86"); g.addColorStop(.5, "#7a2296"); g.addColorStop(.86, "#3a1260"); g.addColorStop(1, "#0a0618"); x.fillStyle = g; x.fillRect(0, 0, 400, h);
          [[120, "#ff2f6a", 210], [430, "#3a3aff", 230], [700, "#ff3fa0", 200], [930, "#6a30ff", 170]].forEach(function (p, n) { var y = (p[0] + m * 230) % h; [-h, 0, h].forEach(function (o) { var q = x.createRadialGradient(190, y + o, 0, 190, y + o, p[2]); q.addColorStop(0, p[1] + "c8"); q.addColorStop(.5, p[1] + "50"); q.addColorStop(1, p[1] + "00"); x.fillStyle = q; x.fillRect(0, y + o - p[2], 400, p[2] * 2); }); });
          x.fillStyle = "#0c0620b0"; for (i = 28; i < 390; i += 34) x.fillRect(i, 0, 3, h); for (j = 0; j < h; j += 128) x.fillRect(0, j, 390, 3);
          x.fillStyle = "#05040c"; x.fillRect(0, 0, 20, h); x.fillStyle = "#ff8ae0"; x.fillRect(24, 0, 5, h);
          /* gestapelte Lichtstriche im Bogen */ for (var s = 0; s < 2; s++) for (i = 0; i < 9; i++) { var y = (s * 512 + 250 + m * 256) % h + Math.sin(i / 8 * 3.14) * 26; x.fillStyle = "#4a6aff"; x.fillRect(70 + i * 26, y - 5, 17, 34); x.fillStyle = "#e8f0ff"; x.fillRect(73 + i * 26, y, 11, 24); }
          x.restore(); }
        for (i = 0; i < 5200; i++) { x.fillStyle = r() < .5 ? "#00000030" : "#ffffff0c"; x.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
      }), 1, 1); tt.anisotropy = 8;
      var tm = pbr("paneel", { map: tt, emissive: 0xffffff, emissiveMap: tt, side: T.DoubleSide, metalness: .25, envMapIntensity: .5 }, 3, 6, .9); emis.push([tm, .86]);
      tube(a, b, function (q) { var w = W(q); return [[-w, -.4, 0], [-w - .12, 3.1, .22], [-w + .7, 5.5, .36], [-w + 2.4, 7, .42], [w - 2.4, 7, .58], [w - .7, 5.5, .64], [w + .12, 3.1, .78], [w, -.4, 1]]; }, tm, 48);
      for (i = a + 1; i < b; i += 4) { q = P[i]; var F = along(i), w = W(q); [-1, 1].forEach(function (s) { G.box(F, s * (w - 2.7), 6.72, .9, .3, .12, 1.8, 0xffb0f0, 1); spots.push(F(s * (w - 2.7), 6.6, 0)); c.canopy.push(F(s * (w - 2.7), 6.6, 0)); }); }
      spots.forEach(function (p, n) { halos.violet.push(p); if (n % 2 === (n >> 1) % 2) c.lights.push([p[0], p[1], p[2], new T.Color(n % 8 < 4 ? 0xd060ff : 0xff5090)]); }); c.addRoof(a, b);
      /* Rampen: Stützwände mit Leuchtlinien und Pfeilen */
      var wt = c.tex(cv(512, 256, function (x, w, h) { x.fillStyle = "#1c1636"; x.fillRect(0, 0, w, h); x.fillStyle = "#120e26"; for (var i = 0; i < 512; i += 64) x.fillRect(i, 0, 3, h); x.fillStyle = "#ff3fae"; x.fillRect(0, 60, w, 7); x.fillStyle = "#2fc8ff"; x.fillRect(0, 84, w, 5); x.strokeStyle = "#ff8ae0"; x.lineWidth = 11; for (i = 0; i < 4; i++) { x.beginPath(); x.moveTo(40 + i * 128, 206); x.lineTo(76 + i * 128, 166); x.lineTo(40 + i * 128, 126); x.stroke(); } x.fillStyle = "#6a40c0"; x.fillRect(0, 0, w, 10); }), 1, 1), wm = pbr("beton", { map: wt, emissive: 0xffffff, emissiveMap: wt, side: T.DoubleSide, envMapIntensity: .4 }, 4, 1, .8); emis.push([wm, .9]);
      for (i0 = a; P[i0 - 1].town && P[i0 - 1].p.y < GROUND - .5; i0--); for (i1 = b; P[i1 + 1].town && P[i1 + 1].p.y < GROUND - .5; i1++);
      var pav = pbr("platten", { color: 0x4a4668, side: T.DoubleSide }, 6, 3, .8);
      [[i0, a], [b, i1]].forEach(function (z) { [-1, 1].forEach(function (s) {
        var m = rib(z[0], z[1], function (q) { var d = s * (q.wall + .5); return [[d, q.p.y - .5, 0], [d, GROUND + .9, 1]]; }, wm, 1), uv = m.geometry.attributes.uv; for (var e = 0; e < uv.count; e++) { var rw = z[0] + (e >> 1), hh = GROUND + 1.4 - P_(rw).p.y; uv.setXY(e, rw * k.dl / 24, e % 2 ? 1 : 1 - Math.min(1, hh / 9)); }
        rib(z[0] - 1, z[1] + 1, function (q) { var d = q.wall + .5; return s > 0 ? [[d, GROUND + .9, 0], [d + .5, GROUND + .9, .1], [d + .55, GROUND + .05, .2], [d + 17, GROUND + .04, 1]] : [[-d - 17, GROUND + .04, 1], [-d - .55, GROUND + .05, .2], [-d - .5, GROUND + .9, .1], [-d, GROUND + .9, 0]]; }, pav); }); });
      [[a, a + 9], [b - 9, b]].forEach(function (z) { rib(z[0], z[1], function (q) { var d = q.wall + 17; return [[-d, GROUND + .04, 0], [d, GROUND + .04, 1]]; }, pav); });
      /* Portale */
      [[a, 1], [b, -1]].forEach(function (z) { var q = P[z[0]], w = W(q), y = q.p.y, t = Math.max(8.6, GROUND + 2.2 - y), F0 = frame(q.p.x, q.p.y, q.p.z, -q.t.x, -q.t.z), F = z[1] > 0 ? F0 : function (x, h, u) { return F0(-x, h, -u); }, kd = [7, .4, 0], col = 0x4a4070;
        B.box(F, 0, 6.95, .5, 2 * w + 3, t - 6.95, 1.2, col, kd, 1, { floor: true }); [-1, 1].forEach(function (s) { B.box(F, s * (w + .85), -.6, .5, 1.5, 7.6, 1.2, col, kd); var A = F(s * w, 7, .45), C = F(s * (w - 2.4), 7, .45), D = F(s * (w + .1), 3.1, .45), E = F(s * (w - .7), 5.5, .45); s > 0 ? (B.quad(A, C, E, E, col), B.quad(A, E, D, D, col)) : (B.quad(C, A, E, E, col), B.quad(A, D, E, E, col)); });
        [[[-w, 0], [-w - .12, 3.1]], [[-w - .12, 3.1], [-w + .7, 5.5]], [[-w + .7, 5.5], [-w + 2.4, 7]], [[-w + 2.4, 7], [w - 2.4, 7]], [[w - 2.4, 7], [w - .7, 5.5]], [[w - .7, 5.5], [w + .12, 3.1]], [[w + .12, 3.1], [w, 0]]].forEach(function (e) { c.struts([[F(e[0][0], e[0][1], .75), F(e[1][0], e[1][1], .75), .26, .26]], nm, new T.BoxGeometry(1, 1, 1)); });
        label((z[1] > 0) !== BK ? "BUCHT-TUNNEL" : BK ? "ZENTRUM ↑" : "HOCHSTRASSE ↑", F(0, Math.min(t - .9, 8), .62), q.h + (z[1] > 0 ? Math.PI : 0), 9, 1.25, z[1] > 0 ? "#ff5fd0" : "#4fe0ff"); });
      /* Zwischenzeit in der Rundenmitte */
      i = Math.round(N / 2); if (P[i].tun) { var Fc = along(i), wc = W(P[i]); B.box(Fc, 0, 5.35, .3, 2 * wc - 3.2, 1.35, .3, 0x10101e, null, 1, { floor: true }); G.box(Fc, 0, 5.22, .34, 2 * wc - 3, .12, .1, 0xffb030); label("CHECKPOINT", Fc(0, 6.02, .36), P[i].h + (BK ? 0 : Math.PI), 8.6, 1.2, "#ffb030"); } else c.gateAt = i;
      var g = G.mesh(glowM), m = B.mesh(cityM); g.name = "Tunnel"; c.group.add(g); if (m) c.group.add(m);
    })();

    /* ---- Startbogen, Schilder am Weg, Werbetafeln ---- */
    var stand = new City(), standG = new Glow(), standS = standG;
    (function start() { q = P[0]; var w = q.wall + 1.4, F = along(0), e; [-1, 1].forEach(function (s) { stand.box(F, s * w, -2, .7, 1.5, 12.4, 1.4, 0x2a2848); [0, 1, 2].forEach(function (n) { standG.box(F, s * (w - .3 + n * .3), .6, .78, .12, 9.4, .1, HUE[[1, 2, 0][n]]); }); }); stand.box(F, 0, 8.6, .6, 2 * w + 1.5, 3.6, 1.2, 0x14122a, null, 1, { floor: true }); standG.box(F, 0, 8.46, .68, 2 * w + 1.5, .16, .1, HUE[1]); standG.box(F, 0, 12.18, .68, 2 * w + 1.5, .16, .1, HUE[2]);
      var t = c.tex(cv(2048, 256, function (x) { var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#1a0a5a"); g.addColorStop(.6, "#a01c98"); g.addColorStop(1, "#ff6a6a"); x.fillStyle = g; x.fillRect(0, 0, 2048, 256); var s = x.createLinearGradient(0, 40, 0, 256); s.addColorStop(0, "#ff4f9a"); s.addColorStop(1, "#ffd87a"); x.fillStyle = s; x.beginPath(); x.arc(1024, 236, 190, 0, 7); x.fill(); var r = rng(3); x.fillStyle = "#160a3c"; for (var i = 0; i < 74; i++) { var h = 30 + r() * 110 * (1 - Math.abs(i / 37 - 1) * .5); x.fillRect(i * 28, 256 - h, 26, h); } x.fillStyle = "#fff"; for (i = 0; i < 32; i++) for (var j = 0; j < 8; j++) if ((i + j) % 2 && (i < 4 || i > 27)) x.fillRect(i * 64, j * 32, 64, 32); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 150px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#12083a"; x.fillText("SKYLINE-BUCHT", 1032, 140, 1420); x.shadowColor = "#ff4fd0"; x.shadowBlur = 40; x.fillStyle = "#fff"; x.fillText("SKYLINE-BUCHT", 1024, 132, 1420); }), 1, 1), m = c.add(new T.PlaneGeometry(2 * w - 1, 3.2), new T.MeshBasicMaterial({ map: t })), p = F(0, 10.4, .66); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + (BK ? 0 : Math.PI); dim.push(m.material); })();
    function board(v, s, off, id, size) { i = V(v); q = P[i]; var x = q.p.x + q.r.x * s * (q.wall + off), z = q.p.z + q.r.z * s * (q.wall + off); if (!clear(x, z, 5) || !place(x, z, 6)) return; var a = BK ? q.h - s * .3 : q.h + Math.PI + s * .3, y = Math.max(hgt(x, z), q.p.y - 4), F = frame(x, y, z, Math.sin(a), Math.cos(a)), w = size, h = w / 2, b = Math.max(6.4, q.p.y - y + 4); [-.3, .3].forEach(function (e) { stand.box(F, e * w, -6, -.3, .5, b + 6.4, .5, 0x3a3a58); }); stand.box(F, 0, b - .3, 0, w + .8, h + .6, .6, 0x14142a); standS.quad(F(-w / 2, b, .05), F(w / 2, b, .05), F(w / 2, b + h, .05), F(-w / 2, b + h, .05), 0xffffff, 1.1, T_AD[id % 12]); standG.box(F, 0, b + h + .34, .1, w + .8, .14, .1, HUE[id % 3]); }
    [[2.3, -1, 0], [2.9, -1, 3], [3.4, -1, 6], [3.86, 1, 2], [5.78, -1, 11], [14.62, -1, 5], [15.2, -1, 9], [15.75, -1, 3], [16.9, -1, 7], [17.6, -1, 10], [18.6, -1, 1], [19.5, 1, 8]].forEach(function (e) { board(e[0], e[1], 5, e[2], 15); });
    function gantry(v, lines, back) { i = V(v); q = P[i]; var w = q.wall, F = along(i); [-1, 1].forEach(function (s) { stand.box(F, s * (w + 1), -3, .4, .7, 12.2, .7, 0x4a4a68); }); stand.box(F, 0, 8.5, .3, 2 * w + 2.7, .7, .6, 0x4a4a68, null, 1, { floor: true });
      lines.forEach(function (l, n) { var W = Math.min(10.4, 2 * w / lines.length - .8), X = (n - (lines.length - 1) / 2) * (W + .8), t = c.tex(cv(512, 192, function (x) { x.fillStyle = l[2]; x.fillRect(0, 0, 512, 192); x.strokeStyle = "#e8f0ff"; x.lineWidth = 7; x.strokeRect(9, 9, 494, 174); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 66px Hud, 'Arial Black', sans-serif"; x.fillText(l[0], 256, 70, 450); x.font = "700 38px Hud, Arial, sans-serif"; x.fillStyle = "#ffe08a"; x.fillText(l[1], 256, 138, 440); }), 1, 1), m = c.add(new T.PlaneGeometry(W, W * .375), new T.MeshBasicMaterial({ map: t })), p = F(X, 9 + W * .19, .66); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + (BK ? 0 : Math.PI); dim.push(m.material); stand.box(F, X, 8.9, .62, W + .3, W * .375 + .3, .24, 0x20203a); }); }
    if (BK) { gantry(20.52, [["PARKHAUS", "links hinauf", "#1a5a3a"], ["VILLENHÜGEL", "geradeaus", "#1a3a8a"]]); gantry(16.72, [["HOTEL LUNA", "links · Pool", "#0a5a7a"], ["AUSSICHT", "geradeaus", "#5a1a8a"]]); gantry(13.52, [["DÄCHER", "links · Sprung", "#8a1a5a"], ["TUNNEL", "geradeaus", "#1a3a8a"]]); gantry(6.5, [["LIEFERHOF", "links · schmal", "#8a3a1a"], ["HÄNGEBRÜCKE", "geradeaus", "#1a3a8a"]]); } else { gantry(3.62, [["HÄNGEBRÜCKE", "rechts halten", "#1a3a8a"], ["INNENSTADT", "über die Bucht", "#5a1a8a"]]); gantry(5.5, [["LIEFERHOF", "rechts · schmal", "#8a3a1a"], ["ZENTRUM", "geradeaus", "#1a3a8a"]]); gantry(12.2, [["DÄCHER", "rechts · Sprung", "#8a1a5a"], ["HOCHSTRASSE", "geradeaus", "#1a3a8a"]]); gantry(15.2, [["HOTEL LUNA", "rechts · Pool", "#0a5a7a"], ["AUSSICHT", "geradeaus", "#5a1a8a"]]); gantry(16.62, [["PARKHAUS", "rechts hinunter", "#1a5a3a"], ["STRAND", "geradeaus", "#1a3a8a"]]); }

    /* ---- Villenhügel: Häuser mit leuchtenden Pools über dem Lichtermeer ---- */
    var pools = new Glow();
    function pool(F, x, z, w, d, B) { B.box(F, x, -.5, z + 1.4, w + 2.8, .62, d + 2.8, 0xa8a4c8); pools.quad(F(x - w / 2, .16, z), F(x + w / 2, .16, z), F(x + w / 2, .16, z - d), F(x - w / 2, .16, z - d), 0x1fc8ff, 1); pools.quad(F(x - w / 2, .17, z - d * .12), F(x + w / 2, .17, z - d * .3), F(x + w / 2, .17, z - d * .42), F(x - w / 2, .17, z - d * .28), 0x8ff4ff, .8); halos.cyan.push(F(x, 1, z - d / 2)); }
    function villa(F, ch, seed, w, d) { var hue = Math.floor(seed * 97) % 6; ch.b.box(F, 0, -6, 0, w, 6.1, d, 0x3a3654); ch.b.box(F, 0, 0, 0, w, 3.7, d, 0x6a6490, [4, seed * .5, 4], 1); ch.b.box(F, 0, 3.7, 1.4, w + 2.8, .4, d + 2.8, 0xb0accc, null, 1, { floor: true }); ch.b.box(F, -w * .18, 4.1, -d * .2, w * .56, 3.4, d * .7, 0x5a5480, [4, seed + .1, 4]); ch.b.box(F, -w * .18, 7.5, -d * .2 + 1, w * .56 + 2, .36, d * .7 + 2, 0xb0accc, null, 1, { floor: true }); ch.g.box(F, 0, 3.74, 1.46, w + 2.8, .12, .08, HUE[hue]); }
    /* Poolterrasse der dritten Abkürzung */
    (function terrace() { var sc = cuts[2], a = sc.inInner.cut + 2, b = sc.outInner.cut - 3, B = new City(), n = 0; for (j = a + 2; j < b; j += 7, n++) [-1, 1].forEach(function (s) { var p = sc.P[j], o = sc.WALL + 1.6, w = 14, d = s > 0 ? 13 : 8, fx = p.p.x + p.r.x * s * o, fz = p.p.z + p.r.z * s * o, F = frame(fx, p.p.y + .72, fz, -p.r.x * s, -p.r.z * s), ok = true; [[-.5, -.1], [.5, -.1], [-.5, -1], [.5, -1], [0, -.6]].forEach(function (e) { var u = F(e[0] * w, 0, e[1] * d); if (!clear(u[0], u[2], .1, 2)) ok = false; }); if (!ok) return; var m = F(0, 0, -d / 2); if (!place(m[0], m[2], 8)) return;
      B.box(F, 0, -9, 1.2, w + 3, 9, d + 5, 0x8a86ac); pool(F, 0, -1.8, w - 2, d - 3, B); [-1, 1].forEach(function (e) { palmAt.push([F(e * (w / 2 + .6), 0, -d * .5 - 1.4), 2]); }); for (var e = -1; e <= 1; e++) B.box(F, e * 4, .1, -d + 1.2, .8, .4, 1.9, 0xe8e4ff); });
      var m = B.mesh(cityM); if (m) { m.name = "Poolterrasse"; c.group.add(m); } for (j = a; j < b; j += 7) sc.lanterns.push(c.scAt(sc, j, 0, 3)); })();
    row(k, N, V(14.55), V(18.9), [-1, 1], function (q) { return q.wall + 17 + R() * 12; }, function () { return { w: 16, d: 11, gap: 3, y: function (a, b, x, z) { return Math.max(hgt(a, b), hgt(x, z)) + .2; }, fn: function (F, ch, seed, w, d, y) { villa(F, ch, seed, w, d); if (seed < .8) pool(F, w * .1, 9, w * .5, 5.4, ch.b); } }; });
    for (j = 0; j < 220; j++) { var x = 180 + R() * 640, z = -760 + R() * 620; if (hgt.hill(x, z) < .12 || !clear(x, z, 24) || !place(x, z, 11, 6)) continue; var an = Math.atan2(-60 - x, 60 - z) + (R() - .5) * .6, y = Math.max(hgt(x, z), hgt(x + 7, z), hgt(x - 7, z), hgt(x, z + 7), hgt(x, z - 7)); villa(frame(x, y, z, Math.sin(an), Math.cos(an)), chunk(x, z), R(), 15, 10); }

    /* ---- Palmen: Allee am Boulevard, Insel, Promenade, Hügel ---- */
    var palms = [[], [], []], kit = window.ND_COAST.kit;
    function palm(kind, x, z, size, y) { var h = y == null ? hgt(x, z) : y; if (h < .4) return; palms[kind].push({ x: x, y: h - .15, z: z, ry: R() * PI2, s: size, c: new T.Color().setHSL(.62 + R() * .2, .22, .62 + R() * .16) }); }
    function alley(i0, i1, step, off, kind, sides) { for (var i = i0, n = 0; i < i1; i++, n++) if (n % step === 0) sides.forEach(function (s) { if (c.inCutOpen(i % N, s) || c.inCutOpen((i + 2) % N, s)) return; var q = P_(i), d = s * (q.wall + off + R() * .7), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (clear(x, z, .9) && place(x, z, .8, .2)) palm(kind, x, z, .92 + R() * .26, Math.max(hgt(x, z), q.p.y - .4)); }); }
    alley(V(20.6), N + V(3.9), 6, 2.6, 0, [-1, 1]); alley(V(14.7), V(19), 9, 3.2, 0, [-1, 1]); alley(V(19.2), V(20.5), 6, 2.8, 2, [-1, 1]); alley(V(6.96), V(7.9), 7, 3, 2, [-1, 1]);
    for (i = 0; i < V(3.9); i += 5) { q = P[i]; var dd = -(q.wall + 9 + R() * 13); x = q.p.x + q.r.x * dd; z = q.p.z + q.r.z * dd; if (hgt.shore(x, z) > 5 && place(x, z, 1.2, .6)) palm(1, x, z, .85 + R() * .5); }
    c.splits.forEach(function (sp) { for (var i = sp.nose + 7; i < sp.end - 4; i += 5) { var q = P[i]; palm(0, q.p.x, q.p.z, .9 + R() * .2, q.p.y + .4); } });
    palmAt.forEach(function (e) { palm(e[1], e[0][0], e[0][2], .8 + R() * .3, e[0][1]); });
    for (j = 0; j < 500 && palms[2].length < 170; j++) { x = 150 + R() * 700; z = -760 + R() * 720; if (hgt.hill(x, z) < .1 || !clear(x, z, 4) || !place(x, z, 1.4, 2)) continue; palm(R() < .5 ? 0 : 2, x, z, .8 + R() * .5); }
    var frond = c.tex(kit.frondTex(cv), 1, 1); frond.wrapS = frond.wrapT = T.RepeatWrapping; var palmM = new T.MeshLambertMaterial({ map: frond, vertexColors: true, alphaTest: .42, side: T.DoubleSide }), sway = { value: 0 };
    palmM.onBeforeCompile = function (s) { s.uniforms.sway = sway; s.vertexShader = "uniform float sway;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;float up=smoothstep(3.,14.,position.y);transformed.x+=up*(.16*sin(sway*1.1+ph)+.07*sin(sway*2.7+ph*2.+position.z));transformed.y+=.05*up*sin(sway*2.1+position.x*2.+ph);\n#endif"); }; palmM.customProgramCacheKey = function () { return "skylinePalm"; };
    palms.forEach(function (l, n) { var a = c.inst(kit.palmGeo(n), palmM, l), b = c.inst(kit.palmGeo(n, true), palmM, l); if (a) { a.userData.to = 190; b.userData.from = 190; } }); c.ticks.push(function (t) { sway.value = t; });

    /* ---- Straßenlampen mit doppeltem Lichtstab ---- */
    var mast = [], arm = [], heads = [], lampM = new T.MeshBasicMaterial({ color: 0xffffff }); dim.push(lampM);
    c.posts.forEach(function (e) { var i = e[0], s = e[1], q = P[i]; if (q.isl > .1 || i > V(7.98) && i < V(8.98) || q.slim > .3) return; var d = s * (q.wall + .8), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y = q.p.y - .6, e2 = s * (q.wall - 2.6), T2 = [q.p.x + q.r.x * e2, q.p.y + 7.9, q.p.z + q.r.z * e2], col = c.tints[i]; mast.push({ x: x, y: y + 4.1, z: z, sx: 1, sy: 8.4, sz: 1 }); arm.push([[x, y + 8.2, z], T2, .12, .12]); heads.push({ x: T2[0], y: T2[1] - .14, z: T2[2], ry: q.h, sx: .5, sy: .14, sz: 1.9, c: col }); c.lights.push([T2[0], T2[1] - .2, T2[2], col.clone().multiplyScalar(.9)]); halos.warm.push([T2[0], T2[1] - .3, T2[2]]); });
    var poleM = new T.MeshLambertMaterial({ color: 0x3a3a5a }); c.inst(new T.CylinderGeometry(.08, .15, 1, 7), poleM, mast); c.struts(arm, poleM, new T.BoxGeometry(1, 1, 1)); c.inst(new T.BoxGeometry(1, 1, 1), lampM, heads);

    /* ---- Lichtermeer: Straßenlaternen und Fenster bis zum Horizont, Verkehrsströme auf den Querstraßen ---- */
    (function sea() {
      var pos = [], col = [], cs = [0xffb060, 0xffd8a0, 0xff7ab0, 0x9fd8ff, 0xffe8c8].map(rgb); function dot(x, y, z, k) { var q = cs[k % 5]; pos.push(x, y, z); col.push(q.r, q.g, q.b); }
      for (j = 0; j < 5200; j++) { var x = -1500 + R() * 3300, z = -1700 + R() * 2150, far = x > 760 || z < -780; if (!far && R() < .55) { if (R() < .5) x = Math.round(x / 120) * 120 + 60; else z = Math.round(z / 120) * 120; } if (z > 380 || x < -540 && z > -230 && z < 300 || x < -1100 && z > -500) continue; if (!far && !clear(x, z, 14)) continue; dot(x, (far ? 4 + R() * R() * 40 : hgt(x, z) + 6) + (x > 820 ? ss(820, 1250, x) * 30 : 0), z, j); }
      var g = c.geo(pos, null, null, col), m = new T.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .95, depthWrite: false, blending: T.AdditiveBlending }); dim.push(m); var p = new T.Points(g, m); p.name = "Lichtermeer"; c.group.add(p);
      var st = c.tex(cv(64, 512, function (x) { x.fillStyle = "#000"; x.fillRect(0, 0, 64, 512); var r = rng(4); [[14, "#ffe8c0"], [50, "#ff2a3a"]].forEach(function (l) { for (var y = 10; y < 500; y += 26 + r() * 46) { x.fillStyle = l[1]; x.fillRect(l[0] - 6, y, 4, 9); x.fillRect(l[0] + 3, y, 4, 9); x.globalAlpha = .25; x.fillRect(l[0] - 6, y + 9, 13, 14); x.globalAlpha = 1; } }); }), 1, 1), lanes = new Glow();
      function avenue(x0, z0, x1, z1) { var L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, run = null; for (var a = 0; a <= L; a += 14) { var x = x0 + dx * a, z = z0 + dz * a, ok = clear(x, z, 9) && hgt.shore(x, z) > 14 && a < L; if (ok && run == null) run = a; if (!ok && run != null) { if (a - run > 40) { var e = 5, i0 = lanes.p.length / 3, A = run, B = a - 14; [[A, -e], [A, e], [B, e], [B, -e]].forEach(function (q) { lanes.p.push(x0 + dx * q[0] - dz * q[1], GROUND + .35, z0 + dz * q[0] + dx * q[1]); lanes.c.push(1, 1, 1); lanes.u.push(q[1] > 0 ? 1 : 0, q[0] / 110); }); lanes.f.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); } run = null; } } }
      for (x = -540; x < 820; x += 120) avenue(x, -780, x, 360); for (z = -720; z < 340; z += 120) avenue(-980, z, 860, z);
      var lm = new T.MeshBasicMaterial({ map: st, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); dim.push(lm); var mesh = lanes.mesh(lm); if (mesh) { mesh.name = "Querstraßen"; c.group.add(mesh); c.ticks.push(function (t) { st.offset.y = -t * .11 % 1; }); }
    })();

    /* ---- Yachten in der Bucht ---- */
    var yb = new City(), yg = new Glow(); for (j = 0; j < 160 && yb.f.length < 3600; j++) { x = -1000 + R() * 1700; z = R() < .3 ? -120 + R() * 340 : 470 + R() * 330; if (x > -560 && z < 400) continue; if (Math.abs(x + 780) < 40 && z < 300) continue; if (hgt.shore(x, z) > -22 || !place(x, z, 17)) continue; var a = R() * PI2, F = frame(x, .1, z, Math.sin(a), Math.cos(a)), g = 1.2 + R() * 1.1; yb.box(F, 0, 0, 1.6 * g, 11 * g, 1.6 * g, 3.2 * g, 0xc8c4e0); yb.box(F, -.8 * g, 1.6 * g, 1.2 * g, 6.2 * g, 1.2 * g, 2.4 * g, 0xd8d4f0, [4, R(), 4]); yb.box(F, -1.4 * g, 2.8 * g, 1 * g, 3 * g, .9 * g, 2 * g, 0xc8c4e0); yg.box(F, 0, 1.2 * g, 1.64 * g, 10 * g, .12, .06, HUE[j % 3]); yg.box(F, -.8 * g, 1.9 * g, 1.24 * g, 5.4 * g, .5 * g, .04, 0xffc880, .8); halos.white.push(F(-1.4 * g, 5.4 * g, 0)); yb.box(F, -1.4 * g, 3.7 * g, .1, .12, 1.8 * g, .12, 0xffffff); }
    [[yb, cityM], [yg, glowM], [stand, cityM], [standG, glowM]].forEach(function (e) { var m = e[0].mesh(e[1]); if (m) c.group.add(m); });
    var poolM = new T.MeshBasicMaterial({ vertexColors: true }), pm = pools.mesh(poolM); if (pm) c.group.add(pm);

    /* ---- Suchscheinwerfer über der Innenstadt, erst ab der blauen Stunde ---- */
    var beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float a;varying vec2 v;void main(){float s=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(vec3(.42,.46,1.)*a*s*s*(1.-v.y)*(1.-v.y),1.);}" }), beams = [];
    [[-250, 190, 131], [150, 157, 90], [-330, 136, 50]].forEach(function (b, n) { [0, 1].forEach(function (u) { var g = c.geo([-2, 0, 0, 2, 0, 0, -26, 520, 0, 26, 520, 0], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), m = c.add(g, beamM); m.position.set(b[0], GROUND + b[1], b[2]); m.renderOrder = 2; m.rotation.order = "YXZ"; m.rotation.y = u * Math.PI / 2; beams.push([m, n, u]); }); });
    c.ticks.push(function (t) { beams.forEach(function (b) { var s = .34 * Math.sin(t * .23 + b[1] * 2.1), e = .3 * Math.cos(t * .19 + b[1]); if (b[2]) { b[0].rotation.z = e; b[0].rotation.x = s; } else { b[0].rotation.z = s; b[0].rotation.x = -e; } }); });

    /* ---- Lichtlinien an den Leitwänden der Abkürzungen ---- */
    (function edges() { var G = new Glow(); cuts.forEach(function (sc, n) { [-1, 1].forEach(function (s) { var a = (s > 0 ? sc.inOuter : sc.inInner).cut + 1, b = (s > 0 ? sc.outOuter : sc.outInner).cut - 1; for (var j = a; j < b; j++) { var A = c.scAt(sc, j, s * (sc.WALL - .03), .66), B = c.scAt(sc, j + 1, s * (sc.WALL - .03), .66); if (s > 0) { var t = A; A = B; B = t; } G.quad(B, A, [A[0], A[1] + .13, A[2]], [B[0], B[1] + .13, B[2]], HUE[[4, 1, 2, 3][n]], .8); } }); }); var m = G.mesh(glowM); if (m) { m.material.side = T.DoubleSide; c.group.add(m); } })();

    /* ---- Lichthöfe und Blinklichter ---- */
    var HP = []; [["white", 5, 0xbfd4ff, .5], ["warm", 6.4, 0xffc090, .34], ["violet", 3.4, 0xff9af0, .34], ["cyan", 17, 0x2fd0ff, .20]].forEach(function (h) { var m = c.glows(halos[h[0]], h[1], h[2], h[3]); if (m) HP.push([m.material, h[3]]); });
    var redP = c.glows(beacons, 7, 0xff2a3a, .9); if (redP) c.ticks.push(function (t) { redP.material.opacity = .25 + .75 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 3); });

    Object.keys(chunks).forEach(function (id) { var a = chunks[id], b = a.b.mesh(cityM), g = a.g.mesh(glowM); if (b) { b.name = "Häuser " + id; c.group.add(b); } if (g) { g.name = "Neon " + id; c.group.add(g); } });

    /* ================= Lichtsteuerung ================= */
    var link = null, now = 0, from = 0, goal = 0, clock = 1, CB = new T.Color(), look = { dusk: 0, mist: 0, lamps: true, vol: 1, bloom: 0, shaftTint: new T.Color(0xff7a58), sun: [0, 1, 0], deep: new T.Color(), high: new T.Color(), shadow: new T.Vector3() }, last = null, sunD = new T.Vector3(), moonD = new T.Vector3();
    function mixC(out, a, b, t) { return out.setHex(a).lerp(CB.setHex(b), t); }
    function apply(v) {
      var a = Math.min(1, Math.floor(v)), t = v - a, A = LIGHT[a], B = LIGHT[a + 1], W = WORLD, near = v < .5 ? 0 : v < 1.5 ? 1 : 2, num = function (k) { return lerp(A[k], B[k], t); }, i;
      sunD.fromArray(sunAt(lerp(6.2, -15, Math.min(1, v)))); moonD.fromArray(sunAt(lerp(-9, 16.5, ss(1.05, 2, v)))); moonD.z += .10; moonD.normalize();
      var lead = v < 1 ? sunD : moonD; for (i = 0; i < 3; i++) look.sun[i] = W.sun[i] = lead.getComponent(i); var ly = Math.max(.06, W.sun[1]);
      var SU = c.sky.U, SB = c.sky.B; SU.a.value = c.sky.maps[a]; SU.b.value = c.sky.maps[a + 1]; SU.m.value = t; SU.S.value.copy(sunD); SU.M.value.copy(moonD); SU.sunOn.value = ss(1, .72, v); SU.moonOn.value = ss(1.08, 1.4, v); SU.stars.value = num("stars"); c.sky.mesh.material.map = c.sky.maps[near];
      mixC(SB.fogC.value, A.fog, B.fog, t); SB.far.value.copy(SB.fogC.value).multiplyScalar(lerp(.42, .5, v / 2)); SB.near.value.copy(SB.fogC.value).multiplyScalar(.2); SB.win.value = num("win") * .8;
      look.dusk = num("dusk"); look.mist = num("mist"); look.vol = lerp(1.35, 2.1, Math.min(1, v)); look.bloom = lerp(.10, .055, Math.min(1, v)); mixC(look.deep, A.deep, B.deep, t); mixC(look.high, A.high, B.high, t); look.shadow.set(lerp(A.shadow[0], B.shadow[0], t), lerp(A.shadow[1], B.shadow[1], t), lerp(A.shadow[2], B.shadow[2], t));
      var S = hgt.sea; mixC(S.deep.value, A.sea[0], B.sea[0], t); mixC(S.flat0.value, A.sea[1], B.sea[1], t); mixC(S.hor.value, A.sea[2], B.sea[2], t); mixC(S.glint.value, A.sea[3], B.sea[3], t).multiplyScalar(lerp(A.sea[4], B.sea[4], t) * (v < 1 ? ss(1, .6, v) : ss(1.1, 1.5, v))); mixC(S.foamC.value, A.foam, B.foam, t); S.colK.value = num("col"); S.sun.value.set(W.sun[0], ly, W.sun[2]).normalize(); mixC(S.fogC.value, A.fog, B.fog, t); S.fogR.value.set(num("near"), num("far")); W.fog[2] = num("far");
      var gl = num("glow"); glowM.color.setScalar(gl); dim.forEach(function (m) { m.color.setScalar(.82 + .22 * gl); }); emis.forEach(function (e) { e[0].emissiveIntensity = e[1] * (.72 + .22 * gl); }); lampM.color.setScalar(1.2 + gl * .8); poolM.color.setScalar(.7 + gl * .32); if (PM.neon) PM.neon.color.setScalar(.7 + .5 * gl);
      FU.fWin.value = num("win"); FU.fRat.value = num("ratio"); mixC(FU.fGlass.value, A.glass, B.glass, t); mixC(FU.fSunC.value, A.sunG, B.sunG, t); FU.fSunD.value.copy(sunD).setY(Math.max(.05, sunD.y)).normalize(); FU.fStreet.value = num("street");
      beamM.uniforms.a.value = .16 * ss(.5, 1.6, v); HP.forEach(function (h) { h[0].opacity = h[1] * lerp(.6, 1, Math.min(1, v)); });
      if (link) { link.scene.fog.color.copy(S.fogC.value); link.scene.fog.near = num("near"); link.scene.fog.far = num("far"); mixC(link.sun.color, A.sunC, B.sunC, t); link.sun.intensity = num("sunI"); mixC(link.hemi.color, A.hemi[0], B.hemi[0], t); mixC(link.hemi.groundColor, A.hemi[1], B.hemi[1], t); link.hemi.intensity = lerp(A.hemi[2], B.hemi[2], t); link.U.ndDry.value = 0; link.scene.userData.look = look; link.coat.sky.value = c.sky.maps[near]; link.coat.sun = W.sun; if (link.K.env !== c.sky.envs[near]) { link.K.env = c.sky.envs[near]; link.scene.environment = c.sky.envs[near]; } }
      now = v;
    }
    c.ticks.push(function (t) { var h = last == null ? 0 : clamp(t - last, 0, .1); last = t; if (clock < 1) { clock = Math.min(1, clock + h / 7); apply(lerp(from, goal, ss(0, 1, clock))); } });
    var ctl = { bind: function (scene, sun, hemi, U, coat, K) { link = { scene: scene, sun: sun, hemi: hemi, U: U, coat: coat, K: K }; apply(now); }, phase: function (n, cut) { goal = clamp(n, 0, 2); if (cut) { clock = 1; apply(goal); } else { from = now; clock = 0; } }, get value() { return now; }, names: LIGHT.map(function (l) { return l.name; }) };
    apply(0); return ctl;
  }

  return { TRACK: TRACK, path: path, guide: guide, WORLD: WORLD, sky: sky, rail: rail, railGlow: .95, walk: walk, surfaces: surfaces, verge: verge, settle: C.settle, seams: C.seams, aprons: C.aprons, lane: C.lane, tunnels: tunnels, zones: zones, fixtures: fixtures, ground: ground, scenery: scenery, prop: prop, extra: extra, propMat: propMat, parasols: parasols, CORNERS: CORNERS,
    /* gemeinsame Bausteine, auch für muenster.js */ kit: { ss: ss, lerp: lerp, clamp: clamp, rng: rng, relief: relief, pbr: pbr, canvas: canvas, rgb: rgb, City: City, Glow: Glow, frame: frame } };
})();
