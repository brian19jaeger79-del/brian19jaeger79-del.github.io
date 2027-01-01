/* Neon Drift – Strecke 8 „Lichter von Münster“, Fassung vom 29.12.2026 nach Brians Skizze: Start am Fernsehturm (links: Eddi K., Wohnhaus, Nettchen),
   Überführung, Feuerwehr, Kanalbrücke, Restaurantmeile, Bahntunnel, großer Kreisel, Aasee, Schloss, Kirmes mit Riesenrad, schnurgerade autofreie Promenade,
   im Grünen links um den weißen Buddenturm herum (seit 31.12.2026), Kiepenkerl, Domplatz mit Markt, Prinzipalmarkt, Lambertikirche mit Himmelsleiter, Kirchgasse, Bahnunterführung, Hafen (links), Kino, Klappbrücke, wellige Landstraße durchs Münsterland.
   Licht: Start in der Abenddämmerung, im Lauf des Rennens wird es gleitend Nacht (flow).
   Eigene Datei nach dem Muster von skyline.js, damit alle bisherigen Strecken unverändert bleiben.
   Alle Läden, Lokale, Schilder und Marken sind erfunden. Bauwerke sind frei nachempfunden, nicht vermessen.
   ND_MUENSTER.path(d)      → Verlauf im selben Format wie ND_TRACK.path
   ND_MUENSTER.sky(R, w)    → drei gemalte Himmel mit weicher Überblendung
   ND_MUENSTER.ground(x)    → Gelände, Kanal, Hafenbecken, Aasee
   ND_MUENSTER.scenery(x)   → Stadt und Wahrzeichen; liefert die Steuerung für den Lichtwechsel pro Runde */
window.ND_MUENSTER = (function () {
  "use strict";
  var T = window.THREE, SKY = window.ND_SKYLINE, C = window.ND_COAST, KIT = SKY.kit, CITYH = 6 /* Höhe der Stadtebene über dem Wasser */, HW = 8.5, WALL = 12.6, STEP = 3;
  var ss = KIT.ss, lerp = KIT.lerp, clamp = KIT.clamp, rng = KIT.rng, PI2 = 6.2831853;

  /* ================= Verlauf =================
     Eckpunkte [x, z, Kurvenradius]. x nach Osten, z nach Süden. Gefahren wird vom Fernsehturm nach Westen, dann im Uhrzeigersinn.
     Alle übrigen Angaben stehen in Eckpunkt-Nummern: 3.5 liegt auf halbem Weg zwischen Ecke 3 und 4. */
  var CORNERS = [
    [560, 0, 300],        /* 0  Start am Wohnhaus, Fernsehturm links */
    [230, -6, 500],       /* 1  hinter der Überführung */
    [-60, -30, 500],      /* 2  hinter der Kanalbrücke: Restaurantmeile */
    [-400, -22, 300],     /* 3  danach Bahntunnel */
    [-616.3, 69.5, 110],  /* 4  Kreisel: Einfahrt, rechts */
    [-713.6, 39.8, 50],   /* 5  Kreisel: links herum */
    [-759.9, 130.5, 110], /* 6  Kreisel: zweite Ausfahrt */
    [-850, 169, 250],     /* 7  ans Ufer */
    [-1400, 259, 84],    /* 8  Aasee, rechts nach Norden */
    [-1250, 20, 150],     /* 9  Allee am Schloss vorbei, links der Ehrenhof */
    [-1232, -606, 62],    /* 10 hinter der Kirmes rechts auf die Promenade */
    [-998, -608, 56],     /* 11 Ende der schnurgeraden Promenade: rechts um den Buddenturm herum */
    [-946, -565, 70],     /* 12 im Grünen, der weiße Turm steht links */
    [-895, -565, 72],     /* 13 links, geradewegs auf den Dom zu */
    [-828, -613, 98],     /* 14 Kiepenkerl, rechts auf den Domplatz */
    [-610, -613, 600],    /* 15 Ende des Domplatzes, Domgasse */
    [-450, -620, 48],     /* 16 rechts auf den Prinzipalmarkt */
    [-412, -488, 400],    /* 17 */
    [-368, -348, 60],     /* 18 links vor der Kirche in die Kirchgasse */
    [-215, -408, 110],    /* 19 hinab in die Bahnunterführung */
    [-30, -590, 50],      /* 20 Hafenkehre: rechts, das Hafenbecken liegt links */
    [-30, -150, 62],      /* 21 vor dem Kino links über die Klappbrücke */
    [235, -150, 120],     /* 22 links hinaus aufs Land */
    [345, -335, 130],     /* 23 Landstraße: rechts */
    [650, -405, 220],     /* 24 */
    [945, -330, 140],     /* 25 rechts */
    [1020, -130, 110],    /* 26 */
    [910, 0, 80]          /* 27 zurück auf die Startgerade */
  ];
  /* Mittelpunkt und Achse des Kreisels: Fahrbahnmitte auf 50 m Radius */
  var RING = { x: -688.1, z: 100, r: 50, y: 6.5, dx: -.9213, dz: .3889 };
  /* Höhen in Metern über dem Wasser */
  var HEIGHTS = [
    [0, 8.6], [.18, 9.7], [.32, 10.4], [.5, 9.3], [.8, 7.2], [1, 6.9], [1.3, 7.3], [1.545, 10], [1.75, 9.9], [1.92, 8], [2.14, 6.5], [2.5, 6.2], [2.94, 6.2], [3.08, 5.6],
    [3.29, 3.1], [3.42, 2.6], [3.58, 2.8], [3.8, 4.9], [4, 6.2], [4.3, 6.5], [5, 6.5], [5.7, 6.5], [6, 6.2], [6.5, 4.8], [7, 3.9], [7.5, 3.4], [8, 3.1], [8.5, 3.5], [9, 4.4], [9.3, 6.2], [9.6, 7], [10, 7.2], [11, 7.6],
    [12, 7.7], [13, 7.7], [14, 7.6], [14.5, 7.5], [15, 7.4], [15.5, 6.9], [16, 6.5], [17, 6.4], [18, 6.2], [18.5, 5.7], [18.85, 4.4], [19.12, 1.7], [19.3, 1.1], [19.42, 1.4], [19.62, 3], [20, 3],
    [20.3, 2.7], [20.7, 2.6], [21, 2.8], [21.27, 3.6], [21.5, 3.5], [22, 4.4], [22.5, 7], [22.85, 9.4], [23.2, 8.2], [23.42, 6.9], [23.8, 9], [24.1, 7.4], [24.3, 7], [24.62, 9.6], [25, 9.8], [25.35, 7.8],
    [25.75, 9.4], [26.2, 8], [26.6, 9.3], [27, 9], [27.4, 8.6]
  ];
  /* Sprungkuppen: Beginn, Höhe, Länge in Metern (Absprung nach 38 %) */
  var CRESTS = [{ v: .2, h: 4.4, len: 108 }, { v: 1.335, h: 6.2, len: 136 }, { v: 7.0175, h: 7.4, len: 128 }, { v: 21.272, h: 7, len: 108 }, { v: 25.4, h: 2.4, len: 62 }, { v: 27.13, h: 2.2, len: 70 }];
  /* Zwei sanfte Bodenwellen zwischen Hofsprung und Feldweg: Beginn, Höhe, Länge einer Welle in Metern, Anzahl.
     Sie enden gut 100 m vor dem Feldweg, damit das Auto dort am Boden ist und abbiegen kann. */
  var WELLEN = { v: 23.61, h: .8, len: 58, n: 2 };
  /* Bauart: Überführung, Kanalbrücke, Seebrücke, Klappbrücke · Tunnel · Tiefstraße zwischen Stützwänden · Pflaster */
  var FLYOVER = [.17, .47], CANALB = [1.36, 1.78], SEEB = [7.03, 7.62], HAFENB = [21.29, 21.505], TUNNEL = [3.32, 3.6], TUNNEL2 = [19.22, 19.4], RAMPT = [3.12, 3.32], RAMP2 = [3.6, 3.86], LOW = [18.97, 19.22], LOW2 = [19.4, 19.62],
    COBBLE = [[9.4, 9.6], [14.02, 18.86]], PLAZA = [14.3, 15.0], PROM = [10.26, 10.87], BUD = [10.9, 13.94], LAND = [22.3, 26.86];
  /* schmale Abschnitte: [von, bis, halbe Fahrbahn, Wandabstand, Name] */
  var SLIM = [[15.47, 15.7, 4.9, 6.0, "DOMGASSE"], [18.42, 18.8, 5.1, 6.3, "KIRCHGASSE"], [19.0, 19.5, 5.4, 6.8, "TIEFSTRASSE"]];

  /* Nur für Karte und Minikarte: Norden oben, die beiden Parallelstraßen etwas auseinandergezogen, damit man sie klein noch unterscheiden kann */
  var chart = { flip: -1, z: function (x, z) { return 1.15 * z; } };

  function build(d) {
    var n = CORNERS.length, i, j, raw = [], mark = [];
    for (i = 0; i < n; i++) {
      var a = CORNERS[(i + n - 1) % n], b = CORNERS[i], c = CORNERS[(i + 1) % n];
      var ux = b[0] - a[0], uz = b[1] - a[1], ul = Math.hypot(ux, uz), vx = c[0] - b[0], vz = c[1] - b[1], vl = Math.hypot(vx, vz);
      ux /= ul; uz /= ul; vx /= vl; vz /= vl;
      var turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), tan = b[2] * Math.tan(Math.abs(turn) / 2);
      var px = b[0] - ux * tan, pz = b[1] - uz * tan, m = Math.max(2, Math.ceil(b[2] * Math.abs(turn) / 1.2)), h0 = Math.atan2(uz, ux), sg = Math.sign(turn), first = raw.length;
      for (j = 0; j <= m; j++) { var h = h0 + turn * j / m; raw.push([px + sg * b[2] * (Math.sin(h) - Math.sin(h0)), pz - sg * b[2] * (Math.cos(h) - Math.cos(h0))]); }
      mark.push((first + raw.length - 1) / 2);
    }
    /* gleichmäßig in 1-m-Schritten, danach glätten: weiche Übergänge in jede Kurve */
    var sum = [0], p, q; for (i = 1; i <= raw.length; i++) { p = raw[i % raw.length]; q = raw[i - 1]; sum.push(sum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var L = sum[raw.length], M = Math.round(L), fine;
    function resample(src, len, count) { var out = [], k = 0; for (var i = 0; i < count; i++) { var s = i * len[src.length] / count; while (len[k + 1] < s) k++; var t = (s - len[k]) / Math.max(1e-9, len[k + 1] - len[k]), a = src[k % src.length], b = src[(k + 1) % src.length]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return out; }
    fine = resample(raw, sum, M);
    var keyS = mark.map(function (m) { var f = Math.floor(m); return lerp(sum[f], sum[f + 1], m - f) / L; });
    for (var pass = 0; pass < 3; pass++) fine = fine.map(function (p, i) { var x = 0, z = 0; for (var j = -5; j <= 5; j++) { var o = fine[(i + j + M) % M]; x += o[0]; z += o[1]; } return [x / 11, z / 11]; });
    var sum2 = [0]; for (i = 1; i <= M; i++) { p = fine[i % M]; q = fine[i - 1]; sum2.push(sum2[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    var len = sum2[M], N = Math.round(len / STEP);
    /* Startlinie auf der Geraden vor dem Wohnhaus */
    var s0 = 0, best = 1e9; for (i = 0; i < M; i++) if (Math.abs(fine[i][1]) < 20) { var e = Math.abs(fine[i][0] - d.startX); if (e < best) { best = e; s0 = sum2[i] / len; } }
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
    var r = build(d), N = r.N, len = r.len, dl = len / N, U = r.U, P = [], i, j, q, s;
    function at(v) { return Math.round(U(v) * N) % N; }
    var layout = Object.assign({}, d);
    ["cuts", "splits"].forEach(function (name) { layout[name] = d[name].map(function (z) { return Object.assign({}, z, { u0: U(z.v0), u1: U(z.v1) }); }); });
    layout.crests = CRESTS.map(function (c) { return { v: c.v, h: c.h, len: c.len, u: U(c.v) }; });
    layout.narrows = SLIM.map(function (z) { return { u0: U(z[0]), u1: U(z[1]), kind: "city", name: z[4] }; });
    var pts = r.plan.map(function (p, i) { return new T.Vector3(p[0], r.ys[i], p[1]); });
    /* Sprungkuppen: erst steil, dann weich auslaufend */
    layout.crests.forEach(function (c) { var i0 = Math.round(c.u * N), span = Math.round(c.len / dl); for (var i = 0; i <= span; i++) { var t = i / span, s = t < .38 ? t / .38 : (1 - t) / .62; pts[(i0 + i) % N].y += c.h * s * s * (3 - 2 * s); } });
    (function (c) { var i0 = Math.round(U(c.v) * N), span = Math.round(c.len * c.n / dl); for (var i = 0; i <= span; i++) pts[(i0 + i) % N].y += c.h * .5 * (1 - Math.cos(PI2 * c.n * i / span)); })(WELLEN);
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], t = b.clone().sub(a).normalize(); P.push({ p: pts[i], t: t, r: new T.Vector3(-t.z, 0, t.x).normalize(), h: Math.atan2(t.x, t.z), hw: HW, wall: WALL, isl: 0 }); }
    for (i = 0; i < N; i++) { var dh = P[(i + 1) % N].h - P[(i + N - 1) % N].h; while (dh > Math.PI) dh -= PI2; while (dh < -Math.PI) dh += PI2; P[i].k0 = -dh / (2 * dl); }
    for (i = 0; i < N; i++) { s = 0; for (j = -2; j <= 2; j++) s += P[(i + j + N) % N].k0; P[i].k = s / 5; }
    for (i = 0; i < N; i++) { s = 0; for (j = -12; j <= 12; j++) s += P[(i + j + N) % N].k; P[i].bank = clamp(s / 25 * 26, -1, 1) * d.bank; }
    function ramp(v0, v1, m) { /* 0…1-Fenster zwischen zwei Eckpunkt-Angaben, m Meter weich */
      var s0 = U(v0) * len, w = ((U(v1) - U(v0) + 1) % 1) * len;
      return function (i) { var x = ((i * dl - s0) % len + len) % len; if (x > w + m) x -= len; return ss(-m, m * .2, x) * ss(w + m, w - m * .2, x); };
    }
    /* Breiten: vier Spuren an Start und Allee, breite Driftkurven, sehr schmale Gassen */
    var hw1 = ramp(27.42, 1.2, 60), hw2 = ramp(9.1, 9.6, 60), prom = ramp(PROM[0], PROM[1], 30), bud = ramp(BUD[0], BUD[1], 26), land = ramp(LAND[0], LAND[1], 60), market = ramp(16.2, 17.86, 40), square = ramp(PLAZA[0], PLAZA[1], 46), tube = ramp(TUNNEL[0], TUNNEL[1], 24), tube2 = ramp(TUNNEL2[0], TUNNEL2[1], 24), ring = ramp(4.2, 5.8, 30), curveWide = [];
    for (i = 0; i < N; i++) curveWide.push(ss(.0055, .021, Math.abs(P[i].k)));
    var smooth = []; for (i = 0; i < N; i++) { s = 0; for (j = -9; j <= 9; j++) s += curveWide[(i + j + N) % N]; smooth.push(s / 19); }
    for (i = 0; i < N; i++) { var h = Math.max(hw1(i), hw2(i)); q = P[i]; s = smooth[i]; q.hw = HW + 4.1 * h + 2.8 * s * (1 - h) - .3 * market(i); q.wall = q.hw + 4 - .7 * h - .9 * market(i); q.hwy = h; q.slim = 0; q.bank *= 1 - ring(i); var sq = square(i); q.hw += 13 * sq; q.wall += 12.4 * sq; q.wall = lerp(q.wall, q.hw + 2.2, Math.max(tube(i), tube2(i)));
      /* Promenade: nur gut zwei Spuren, der Bordstein dicht am Wagen */ q.prom = prom(i); q.hw = lerp(q.hw, 5.9 + .9 * s, q.prom); q.wall = lerp(q.wall, 7.1 + 1.1 * s, q.prom); q.bud = bud(i); q.hw = lerp(q.hw, 7 + 1.1 * s, q.bud); q.wall = lerp(q.wall, 9.2 + 1.2 * s, q.bud); q.land = land(i); q.hw = lerp(q.hw, 7.3 + 1.2 * s, q.land); q.wall = lerp(q.wall, q.hw + 2.9, q.land); /* flacher Bordstein statt Leitwand */ q.rl = lerp(1, .26, Math.max(q.prom, q.bud, q.land)); var mk = market(i); q.hw = lerp(q.hw, 7.9 + 1.2 * s, mk); q.wall = lerp(q.wall, 10.7 + 1.4 * s, mk); }
    (layout.splits || []).forEach(function (sp) {
      var i0 = Math.round(sp.u0 * N), i1 = Math.round(sp.u1 * N), span = i1 - i0;
      for (var i = i0; i <= i1; i++) { var q = P[i % N], u = (i - i0) / span, wOut = ss(0, .2, u) * ss(1, .8, u), wIn = ss(.18, .3, u) * ss(.82, .7, u); q.hw = Math.max(q.hw, HW + sp.extra * wOut); q.wall = Math.max(q.wall, q.hw + 3.4); q.isl = Math.max(q.isl, sp.isl * wIn); }
    });
    layout.cuts.forEach(function (c) { var idx = Math.round(c.u1 * N) + 12; for (var j = -28; j <= 44; j++) { var q = P[(idx + j + N) % N], e = (c.wide == null ? 4.4 : c.wide) * ss(-28, -7, j) * ss(44, 20, j); q.hw += e; q.wall += e; } });
    SLIM.forEach(function (z) { var w = ramp(z[0], z[1], 26); for (var i = 0; i < N; i++) { var a = w(i), q = P[i]; if (!a) continue; q.hw = lerp(q.hw, z[2], a); q.wall = lerp(q.wall, z[3], a); q.slim = Math.max(q.slim, a); } });
    for (i = 0; i < N; i++) if (P[i].prom > .3 || P[i].bud > .3) P[i].slim = Math.max(P[i].slim, .5 * P[i].prom, .4 * P[i].bud); /* autofrei */
    function zone(z) { var a = at(z[0]), b = at(z[1]); return function (i) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }; }
    var br = [FLYOVER, CANALB, SEEB, HAFENB].map(zone), tun1 = zone(TUNNEL), tun2 = zone(TUNNEL2), tun = function (i) { return tun1(i) || tun2(i); }, cut = [LOW, LOW2, RAMPT, RAMP2].map(zone), stone = COBBLE.map(zone);
    for (i = 0; i < N; i++) { q = P[i]; q.via = 0; br.forEach(function (f, n) { if (f(i)) q.via = n + 1; }); q.tun = tun(i); q.pit = cut.some(function (f) { return f(i); }); q.town = true; q.plaza = stone.some(function (f) { return f(i); }); q.skirt = -2.4; }
    // Freier Landebereich bis hinter den Abzweig, auch in Gegenrichtung.
    for(i=at(6.89);i<=at(8.06);i++)P[i].slim=Math.max(P[i].slim,.04);
    var V = P.map(function (q) { return Math.min(64, Math.sqrt(30 / Math.max(.0001, Math.abs(q.k)))); }), u, v;
    for (j = 0; j < 2; j++) for (i = N * 2 - 1; i >= 0; i--) { u = i % N; v = (i + 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 19 * dl)); }
    for (i = 0; i < N * 2; i++) { u = i % N; v = (i + N - 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 11 * dl)); }
    P.forEach(function (q, i) { q.v = V[i]; q.n = new T.Vector3(); q.b = q.r.clone(); q.b.y = -Math.tan(q.bank); q.b.normalize(); q.n.crossVectors(q.b, q.t).normalize(); if (q.n.y < 0) q.n.negate(); });
    return { junction: null, village: null, layout: layout, basis: N, spiral: null, P: P, N: N, len: len, dl: dl, U: U, at: at };
  }

  var TRACK = { n: "Lichter von Münster", info: "Promenade, Prinzipalmarkt, Hafen & Landstraße", laps: 3, bank: .065, weather: "none", skyline: true, muenster: true, startX: 640, mid: [-120, -140], chart: chart, zoom: .1,
    cuts: [
      { v0: 7.74, v1: 8.84, side: 1, name: "SEEWIESE", wide: 3.6, via: [[-1250, 181, 4.8], [-1269, 126, 5.2]], out: [[52, 15], [22, 7]] },
      { v0: 15.22, v1: 16.62, side: 1, name: "BOGENGANG", wide: 3, via: [[-556, -562, 6.6], [-490, -527, 6.5]], out: [[42, 14], [18, 7]] },
      { v0: 24.42, v1: 25.7, side: 1, name: "FELDWEG", wide: 4, via: [[842, -312, 8.8], [902, -262, 9.2]], out: [[52, 15], [24, 7]] },
      { v0: 22.42, v1: 23.42, side: 1, name: "HOFSPRUNG", wide: 4, via: [[322, -262, 7.8], [388, -312, 8.2]], out: [[52, 15], [24, 7]] }
    ],
    splits: [{ v0: 9.12, v1: 9.4, extra: 8.6, isl: 2.6, kind: "palms", name: "LINDENALLEE" }],
    crests: CRESTS, catchers: [], narrows: [] };
  function guide(cd, k, q0, p1, merge, q4) { return [q0, p1].concat(cd.via.map(function (v) { return new T.Vector3(v[0], v[2], v[1]); }), cd.out.map(function (m) { return merge(m[0], m[1]); }), [q4]); }

  /* ================= Bausteine für den Streckenmotor ================= */
  function tunnels(k) { return [TUNNEL, TUNNEL2].map(function (t) { return [k.at(t[0]), k.at(t[1])]; }); }
  /* Lichtfarben entlang der Strecke: Anteile und Töne für Asphalt, Lack und Laternen */
  function zones(k) { return [[1.9, 3.1, 3.9, 9.1, 9.6, 10.2, 13.95, 15.1, 18.3, 18.98, 20.1, 21.2].map(k.U),
    [0xffd2a0, 0xffb070, 0xffa04a, 0xffd8a8, 0xffe0b0, 0xff9ac0, 0xffc070, 0xffd8a0, 0xffb45a, 0xffb868, 0x9fd0ff, 0x7ab4ff, 0xffc890]]; }
  /* Lichtflecken auf der Fahrbahn: Lokale, Tunnel, Kino, Hafenterrassen, Tiefstraße */
  function fixtures(k, list, col) {
    function run(a, b, step, off, w, len, pal, p) { a = k.at(a); b = k.at(b); for (var i = a, n = 0; i < b; i += step, n++) list.push([i, n % 2 ? off : -off, w, len, col(pal[n % pal.length]), p]); }
    run(2.05, 2.96, 5, 6.4, 6, 11, [0xffb45c, 0xff8a4a, 0xffc878, 0xff6a5a], .06); run(9.62, 9.96, 4, 5.8, 7, 12, [0xff4a8a, 0x4ac8ff, 0xffc84a, 0x8aff7a], .08); run(10.45, 13.9, 6, 4.4, 5, 9, [0xffc070, 0xffb050], .075);
    [TUNNEL, TUNNEL2].forEach(function (t) { run(t[0], t[1], 5, t === TUNNEL ? 5 : 3.4, 7, 10, [0xffa040, 0xffb860], .11); }); run(16.3, 17.9, 3, 6.1, 6.8, 8, [0xff9437, 0xffc171], .24); run(15.48, 15.7, 4, 2.4, 5, 8, [0xffa850], .09); run(18.44, 18.8, 4, 2.4, 5, 8, [0xffa850], .09); run(14.4, 14.95, 5, 14, 9, 13, [0xffb050, 0xffc070], .05);
    run(20.7, 21.0, 4, 5, 9, 14, [0x3f6aff, 0x5a50ff, 0xff4a5a], .09); run(20.22, 20.7, 4, 6.4, 7, 11, [0x35bbd6, 0xff8246, 0x52d5ef, 0xffb261], .13); run(18.99, 19.2, 7, 4.2, 5, 9, [0xffa648, 0xa8d8ff], .085); run(19.42, 19.6, 7, 4.2, 5, 9, [0xffa648, 0xa8d8ff], .085);
  }

  /* ================= Licht: drei Stimmungen, gleitend über das ganze Rennen =================
     Zum Start geht die Sonne gerade über dem Aasee unter, danach blaue Stunde, zuletzt Nacht mit Mond im Osten. */
  function dir(ax, az, deg) { var a = deg * Math.PI / 180, l = Math.hypot(ax, az), c = Math.cos(a) / l; return [ax * c, Math.sin(a), az * c]; }
  function sunAt(deg) { return dir(-.93, .36, deg); }
  function moonAt(deg) { return dir(.92, .40, deg); }
  /* Richtung der Schlagschatten je Stimmung: etwas steiler als das sichtbare Licht, sonst läge die ganze Altstadt im Dunkeln */
  function castDir(p) { return p === 0 ? dir(-.86, .50, 24) : p === 1 ? dir(-.7, .7, 52) : dir(.86, .5, 44); }
  var LIGHT = [
    { name: "Abenddämmerung", sunC: 0xff8a50, sunI: 1.52, hemi: [0x8a96c4, 0x6b5348, 1.48], fog: 0xb47863, near: 210, far: 1650, cloud: .15, bounce: .72, bloom: .088, shaft: .75, amb: 0xc4bce6,
      dusk: 1, mist: .24, deep: 0xa85652, high: 0xffeee0, shadow: [1.0, .95, 1.12], glow: 1.92, win: .82, ratio: .36, glass: 0x8a7ab8, sunG: 0xff8a50, stars: .05, street: .55, flood: .55, lamp: .95, dry: .2,
      sea: [0x133445, 0x235368, 0xe7956a, 0xffa060, 1.1], col: .6 },
    { name: "Blaue Stunde", sunC: 0x769ce4, sunI: .46, hemi: [0x5d84c2, 0x474357, 1.36], fog: 0x405e8c, near: 170, far: 1500, cloud: 0, bounce: .3, bloom: .075, shaft: 0, amb: 0xffffff,
      dusk: 0, mist: .30, deep: 0x284782, high: 0xf7f0e2, shadow: [.95, .97, 1.14], glow: 2.26, win: 1.37, ratio: .50, glass: 0x4a68c8, sunG: 0x000000, stars: .25, street: .8, flood: .8, lamp: 1, dry: 0,
      sea: [0x0c2e40, 0x175476, 0x528cca, 0xa0b0ff, .4], col: .9 },
    { name: "Nacht", sunC: 0xaabcff, sunI: .70, hemi: [0x405a89, 0x292734, 1.08], fog: 0x172b48, near: 150, far: 1420, cloud: 0, bounce: .2, bloom: .06, shaft: 0, amb: 0xdfe6ff,
      dusk: 0, mist: .34, deep: 0x1e2c66, high: 0xf4eeff, shadow: [.92, .95, 1.16], glow: 2.62, win: 1.46, ratio: .48, glass: 0x1c2860, sunG: 0x000000, stars: 1, street: 1, flood: 1.1, lamp: 1.15, dry: 0,
      sea: [0x061631, 0x0c3049, 0x34587f, 0xdfe6ff, 1.0], col: 1.1 }
  ];
  var WORLD = { skyline: true, muenster: true, night: false, dayMix: .5, snow: false, sun: sunAt(2.6), sunC: LIGHT[0].sunC, sunI: LIGHT[0].sunI, hemi: LIGHT[0].hemi.slice(), fog: [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far],
    road: ["#2c2e33", "#f2f0e8", "#f2f0e8"], curb: ["#b8322a", "#f0ece0"], rail: "muenster", lamp: [13, 0xffd9a8, 0xffc080], sky: [[0, "#3a66b8"], [1, "#ffc890"]] };

  /* ---------- Himmel ---------- */
  var canvas = KIT.canvas, fbm = C.kit.fbm, toHalf = C.kit.toHalf;
  function hx(h) { return [h >> 16 & 255, h >> 8 & 255, h & 255]; }
  function mixA(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function paintSky(mode, W, H) {
    /* Farbverlauf je Höhe, zur Sonne hin wärmer; darüber eine perspektivisch richtige Wolkendecke mit angestrahlten Unterseiten */
    var L = mode === 2 ? moonAt(22) : sunAt(mode ? 0 : 2.6), lh = Math.hypot(L[0], L[2]), lx = L[0] / lh, lz = L[2] / lh, i;
    var ramp = [
      [[0, 0xffce84], [.045, 0xff985b], [.12, 0xe57361], [.24, 0x8c7190], [.43, 0x436a96], [.7, 0x234880], [1, 0x0f2951]],
      [[0, 0xf39670], [.045, 0xc07377], [.12, 0x6b6697], [.24, 0x275895], [.45, 0x133b76], [.7, 0x0c2950], [1, 0x091b32]],
      [[0, 0x374b69], [.06, 0x21395e], [.18, 0x0f2245], [.4, 0x06132e], [.7, 0x080d2c], [1, 0x04081c]]][mode].map(function (q) { return [q[0], hx(q[1])]; });
    var near = [hx(0xff9a3c), hx(0xff8a4c), hx(0x4a5aa0)][mode], far = [hx(0x5279a0), hx(0x365985), hx(0x152a47)][mode], lit = [hx(0xffc777), hx(0xf59988), hx(0x5987a6)][mode], dark = [hx(0x614161), hx(0x2a305b), hx(0x0b1630)][mode], cover = [.50, .47, .50][mode];
    function grad(e) { for (var a = 0; a < ramp.length - 2 && e > ramp[a + 1][0]; a++); return mixA(ramp[a][1], ramp[a + 1][1], clamp((e - ramp[a][0]) / (ramp[a + 1][0] - ramp[a][0]), 0, 1)); }
    var w = W >> 1, h = H >> 2, small = canvas(w, h, function (x) {
      var im = x.createImageData(w, h); if (!im.data || im.data.length !== w * h * 4) return;
      for (var j = 0; j < h; j++) { var el = (1 - (j + .5) / h) * Math.PI / 2, sy = Math.sin(el), cy = Math.cos(el), base = grad(Math.pow(sy, .8));
        for (var i = 0; i < w; i++) {
          var az = (i + .5) / w * PI2, dx = -Math.cos(az) * cy, dz = Math.sin(az) * cy, facing = (dx * lx + dz * lz) / Math.max(.05, cy), g = Math.pow(Math.max(0, facing * .5 + .5), 5) * Math.pow(1 - sy, 5), b = Math.pow(Math.max(0, -facing * .5 + .5), 2) * Math.pow(1 - sy, 3);
          var c = mixA(mixA(base, far, b * .5), near, g * [.65, .60, .51][mode]);
          if (sy > .012) { /* Wolkenebene */ var s = 1 / (sy + .10), u = dx * s * 1.65 + 7.3 + mode * .21, v = dz * s * 1.5 + 2.2, q = fbm(u, v), r = fbm(u * 3.3 + q * 2.4, v * 3.3 - q * 1.7), n = q * .61 + r * .39, a = ss(cover, cover + .135, n) * ss(.012, .10, sy);
            if (a > .003) { var e = fbm(u + lx * .22, v + lz * .22) * .66 + r * .34, rim = clamp((n - e) * 5.2 + .41 + facing * .27, 0, 1); c = mixA(c, mixA(dark, lit, rim), a * [.86, .84, .66][mode]); } }
          var o = (j * w + i) * 4, nz = ((i * 7 + j * 13) % 5 - 2) * .5; im.data[o] = c[0] + nz; im.data[o + 1] = c[1] + nz; im.data[o + 2] = c[2] + nz; im.data[o + 3] = 255;
        } }
      x.putImageData(im, 0, 0);
    });
    return canvas(W, H, function (x) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(small, 0, 0, w, h, 0, 0, W, H / 2); x.fillStyle = "#" + LIGHT[mode].fog.toString(16).padStart(6, "0"); x.fillRect(0, H / 2, W, H / 2); });
  }
  /* Horizont des Münsterlands: Baumreihen, Dächer, Kirchtürme, Windräder. R = Silhouette, G = Fenster, B = nahe Reihe */
  function paintBand() {
    return canvas(4096, 512, function (x, W, H) {
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H); var r = rng(648), i, l;
      for (l = 0; l < 2; l++) {
        var c = l ? "#ff00ff" : "#ff0000", y0 = H - (l ? 52 : 92), n = 0;
        x.fillStyle = c; for (i = -20; i < W + 20;) { var rr = (l ? 9 : 7) + r() * (l ? 20 : 15), yy = y0 + 13 * Math.sin(i * .006 + l * 2) + 6 * Math.sin(i * .023); x.beginPath(); x.arc(i, yy + rr * .4, rr, 0, 7); x.fill(); x.fillRect(i - rr, yy + rr * .4, rr * 2, H); i += rr * (.7 + r() * .8); }
        for (i = 0; i < W;) { var w = 22 + r() * 34, h = 18 + r() * 24, b = y0 - 6 - r() * 14; x.fillStyle = c; x.fillRect(i, b, w, H - b); x.beginPath(); x.moveTo(i - 3, b); x.lineTo(i + w / 2, b - h * .6); x.lineTo(i + w + 3, b); x.fill(); x.fillStyle = l ? "#ffffff" : "#ffd000"; for (n = 0; n < 5; n++) if (r() < .55) x.fillRect(i + 4 + r() * (w - 9), b + 5 + r() * 26, 3.4, 4.4); i += w + 10 + r() * 90; }
      }
      /* Kirchtürme und Windräder in der Ferne */
      [[330, 105, 12], [1180, 146, 12], [2010, 105, 9], [2480, 140, 13], [2900, 98, 9], [3790, 90, 11]].forEach(function (s) { x.fillStyle = "#ff0000"; var b = H - 92 - s[1] * .45; x.fillRect(s[0] - s[2], b, s[2] * 2, 300); x.beginPath(); x.moveTo(s[0] - s[2] - 2, b); x.lineTo(s[0], b - s[1]); x.lineTo(s[0] + s[2] + 2, b); x.fill(); x.fillRect(s[0] - 1, b - s[1] - 14, 2, 18); x.fillStyle = "#ffe000"; x.fillRect(s[0] - 3, b + 18, 6, 10); });
      /* Die Silhouette am See hat ein breites Turmpaar und einen einzelnen, schlanken Helm. */
      function roof(cx,y,r,h) {
        x.fillStyle="#ff0000"; x.fillRect(cx-r,y,2*r,H-60-y);
        x.beginPath(); x.moveTo(cx-r-1,y); x.lineTo(cx,y-h); x.lineTo(cx+r+1,y); x.fill();
        x.fillRect(cx-1,y-h-7,2,10);
        x.fillStyle="#ff9a00"; for(var j=-1;j<=1;j++) x.fillRect(cx+j*r*.53-1.6,y+9,3.2,9);
      }
      roof(3272,339,19,44); roof(3324,339,19,44); x.fillStyle="#ff0000";x.fillRect(3234,375,181,70);
      roof(3436,300,17,125);
      [-15,-5,5,15].forEach(function(dx){roof(3436+dx,292,3,18);});
      x.strokeStyle = "#ff0000"; x.lineCap = "round"; [[540, 118], [610, 100], [680, 126], [1700, 110], [1770, 128], [3050, 116], [3120, 98], [3560, 120]].forEach(function (s, n) { var y = H - 86 - s[1]; x.lineWidth = 4; x.beginPath(); x.moveTo(s[0], H - 60); x.lineTo(s[0], y); x.stroke(); x.lineWidth = 3; for (var e = 0; e < 3; e++) { var a = n * .7 + e * 2.094; x.beginPath(); x.moveTo(s[0], y); x.lineTo(s[0] + Math.cos(a) * 50, y + Math.sin(a) * 50); x.stroke(); } });
    });
  }
  function sky(R) {
    WORLD.sun = sunAt(2.6); WORLD.fog = [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far]; WORLD.night = false; WORLD.dayMix = .5;
    var maps = [0, 1, 2].map(function (m) { var t = new T.CanvasTexture(paintSky(m, 2048, 1024)); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 2; return t; });
    var junk = [], U = { a: { value: maps[0] }, b: { value: maps[1] }, m: { value: 0 }, S: { value: new T.Vector3() }, M: { value: new T.Vector3() }, sunOn: { value: 1 }, moonOn: { value: 0 }, stars: { value: 0 }, t: { value: 0 } };
    var mat = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){v=uv;d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D a,b;uniform float m,sunOn,moonOn,stars,t;uniform vec3 S,M;varying vec2 v;varying vec3 d;",
        "float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
        "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}",
        "void main(){vec3 k=normalize(d);vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m);float up=smoothstep(-.004,.0,k.y),lum=dot(c,vec3(.3,.5,.2));",
        " if(stars>.01&&k.y>.03){vec2 p=vec2(atan(k.z,k.x)*92.,asin(k.y)*92.);vec2 i=floor(p);float r=h(i);if(r>.955){vec2 o=fract(p)-.2-.6*vec2(h(i+7.),h(i+13.));float s=smoothstep(.13,.0,length(o));c+=vec3(.86,.9,1.)*s*stars*(.35+.65*h(i+3.))*(.7+.3*sin(t*1.3+r*400.))*smoothstep(.03,.3,k.y)*smoothstep(.10,.02,lum);}}",
        // Sonne: kleine, sehr helle Scheibe mit weitem Schein, dünne Wolken ziehen davor
        " if(sunOn>.01){float g=distance(k,S);float veil=.55+.45*smoothstep(.2,.7,n(vec2(k.x*9.+t*.004,k.y*34.)));c+=vec3(1.,.60,.24)*sunOn*(.50*exp(-g*9.)+.20*exp(-g*2.8))*up;c+=vec3(1.,.86,.6)*sunOn*exp(-g*46.)*1.5*up;c=mix(c,vec3(5.2,3.9,2.2)*veil,smoothstep(.040,.034,g)*up*sunOn);}",
        " if(moonOn>.01){float g=distance(k,M);float R=.031;vec3 e=normalize(cross(vec3(0.,1.,0.),M));vec2 p=vec2(dot(k-M,e),k.y-M.y)/R;float sea=.62*n(p*1.9+3.1)+.38*n(p*4.7);vec3 q=vec3(1.,.96,.86)*(1.6-.62*smoothstep(.42,.72,sea));",
        "  c+=vec3(.42,.52,.86)*moonOn*(.30*exp(-max(g-R,0.)*13.)+.09*exp(-max(g-R,0.)*3.))*up;c=mix(c,q,smoothstep(R,R-.0018,g)*up*moonOn);}",
        " gl_FragColor=vec4(c,1.);}"].join("\n") });
    mat.map = maps[0]; /* der Wagenlack liest den Himmel über material.map */
    var geo = new T.SphereGeometry(1500, 72, 36), mesh = new T.Mesh(geo, mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
    var bandT = new T.CanvasTexture(paintBand()); bandT.wrapS = T.RepeatWrapping; bandT.anisotropy = 4; bandT.colorSpace = ""; junk.push(bandT);
    var B = { t: { value: bandT }, far: { value: new T.Color() }, near: { value: new T.Color() }, fogC: { value: new T.Color() }, win: { value: 1 } };
    var bg = new T.CylinderGeometry(1420, 1420, 210, 96, 1, true), band = new T.Mesh(bg, new T.ShaderMaterial({ uniforms: B, side: T.BackSide, transparent: true, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){d=position;v=vec2(0.,(position.y+105.)/210.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D t;uniform vec3 far,near,fogC;uniform float win;varying vec2 v;varying vec3 d;void main(){vec2 u=vec2(atan(d.z,-d.x)/3.14159265,v.y);vec4 q=texture2D(t,u,-.5);float on=smoothstep(.4,.6,q.r);if(on<.01)discard;vec3 c=mix(far,near,q.b);c+=vec3(1.,.70,.36)*q.g*step(.36,q.g)*win*(.4+.6*q.b);c=mix(fogC,c,smoothstep(.0,.34,v.y));gl_FragColor=vec4(c,on);}" }));
    band.position.y = 88; band.renderOrder = -9; band.frustumCulled = false; mesh.add(band);
    /* Umgebungslicht je Stimmung aus verkleinerten Himmeln, einmal beim Laden */
    var pm = new T.PMREMGenerator(R), targets = maps.map(function (t) {
      var small = new T.CanvasTexture(canvas(128, 64, function (x, W, H) { x.drawImage(t.image, 0, 0, W, H); })); small.colorSpace = T.SRGBColorSpace; small.wrapS = T.RepeatWrapping;
      var s = new T.Scene(), e = new T.Mesh(geo, new T.MeshBasicMaterial({ map: small, side: T.BackSide, fog: false, depthWrite: false })); e.scale.setScalar(.02); s.add(e);
      var out = pm.fromScene(s, 0, .1, 100); small.dispose(); e.material.dispose(); return out; }); pm.dispose();
    return { mesh: mesh, env: targets[0].texture, junk: junk, target: { dispose: function () { junk.forEach(function (t) { t.dispose(); }); targets.forEach(function (t) { t.dispose(); }); maps.forEach(function (t) { t.dispose(); }); bg.dispose(); band.material.dispose(); } }, stop: function () {}, maps: maps, envs: targets.map(function (t) { return t.texture; }), U: U, B: B };
  }

  /* ---------- Oberflächen ---------- */
  function rail(x, W, H) { /* heller Sandstein mit gelb-weiß-rotem Band, den Stadtfarben */
    var r=rng(391),g=x.createLinearGradient(0,0,W,0);
    ["#342a29","#5a5049","#a99275","#897e72","#c2ae94","#594f46"].forEach(function(col,i){g.addColorStop(i/5,col);});
    x.fillStyle=g;x.fillRect(0,0,W,H);
    for(var i=0;i<1850;i++){x.fillStyle=i%2?"#190e1138":"#fff0d12b";x.fillRect(r()*W,r()*H,.8+r()*5,r()*1.8);}
    x.fillStyle="#342a2b";x.fillRect(140,0,45,H);
    ["#de9d21","#fff4d9","#b92b29"].forEach(function(col,i){x.fillStyle=col;x.fillRect(144+i*12,0,11,H);});
    x.fillStyle="#eedfc4";x.fillRect(202,0,5,H);
    for(i=0;i<H;i+=32){
      x.fillStyle="#292730";x.fillRect(0,i,242,1.6);x.fillStyle="#efdebc";x.fillRect(52,i+1.6,158,.68);
      x.fillStyle="#342d2a";x.fillRect(62,i+4,60,1.1);
      if(i%64===0){x.fillStyle="#332e29";x.fillRect(88,i+14,60,9);x.fillStyle="#e7ad44";x.fillRect(94,i+15,48,7);x.fillStyle="#fff0ab";x.fillRect(127,i+15,15,7);}
    }
  }
  function walk(x,W,H){
    var r=rng(9);
    x.fillStyle="#332729";x.fillRect(0,0,W,H);
    for(var j=0;j<20;j++)for(var i=0;i<11;i++){
      var u=(i-j%2*.5)*W/10,v=j*H/20;
      x.fillStyle=["#7c4837","#9a5841","#7c5044","#653d37","#754637","#8b5544"][Math.floor(r()*6)];
      x.fillRect(u+.6,v+.55,W/10-1,H/20-1);
      x.fillStyle="#f1c49352";x.fillRect(u+.6,v+.6,W/10-1,.85);
    }
    for(i=0;i<1900;i++){x.fillStyle=i%2?"#120a0830":"#ffe8d42b";x.fillRect(r()*W,r()*H,1+r()*3,1+r()*2);}
  }
  /* Kopfsteinpflaster: gewölbte Steine in versetzten Reihen. Höhenbild → Normalen und Rauheit */
  function cobbles(size) {
    var S = size, M = S - 1, n = S * S, H = new Float32Array(n), Q = new Float32Array(n), K = new Float32Array(n), r = rng(1648), rows = 21, cols = 14, ids = []; for (var i = 0; i < rows * cols * 3; i++) ids.push(r());
    // Versetzte Granitsteine mit schmaler Fase, ungleich langen Seiten,
    // feinem Splitt und einer welligen Fuge. Alle Ränder schließen nahtlos.
    var offsets=new Float32Array(cols*rows);
    for(i=0;i<offsets.length;i++)offsets[i]=(r()-.5)*.32;
    for(var py=0;py<S;py++){
      var y=py/S,jy=y*rows,row=Math.floor(jy),fy=jy-row;
      var off=(row%2)*.5+(ids[row]-.5)*.57;
      for(var px=0;px<S;px++){
        i=py*S+px;
        var x=px/S,raw=x*cols+off,j=Math.floor(raw),cell=row*cols;
        var c=j%cols;
        if(raw-j<offsets[cell+c])j--;
        else if(raw-j>1+offsets[cell+(c+1)%cols])j++;
        c=(j+cols)%cols;
        var k=cell+c,a=offsets[k],b=1+offsets[cell+(c+1)%cols];
        var fx=(raw-j-a)/(b-a),id=ids[k],id2=ids[k+cols*rows];
        var grain=r()-.5,weather=fbm(x*27+id*13,y*27)-.5;
        var u=Math.min(fx,1-fx)*(b-a)*1.5,v=Math.min(fy,1-fy);
        var e=Math.min(u,v,.72*(u+v)-.038)+(weather*.038+grain*.015);
        var face=ss(.008,.113,e),dome=ss(.004,.25,e);
        H[i]=S/512*face*(1.9+.9*id+.74*dome+weather*.58+grain*.08+(fx-.5)*(id2-.5)*1.35);
        Q[i]=lerp(.83,.25+.29*id2+weather*.26+grain*.09,face);
        K[i]=lerp(49,83+id*62+weather*37+grain*21+.8*dome,ss(.005,.071,e));
      }
    }
    function img(f) { return canvas(S, S, function (c) { var im = c.createImageData(S, S); if (!im.data || im.data.length !== n * 4) return; for (var i = 0; i < n; i++) { f(im.data, i * 4, i % S, Math.floor(i / S), i); im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); }); }
    function tx(cn, srgb) { var t = new T.CanvasTexture(cn); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = srgb ? T.SRGBColorSpace : ""; t.anisotropy = 8; return t; }
    return { normal: tx(img(function (d, i, x, y) { var dx = H[y * S + (x - 1 & M)] - H[y * S + (x + 1 & M)], dy = H[(y + 1 & M) * S + x] - H[(y - 1 & M) * S + x], l = Math.sqrt(1 + dx * dx + dy * dy); d[i] = 128 + dx / l * 127; d[i + 1] = 128 + dy / l * 127; d[i + 2] = 128 + 127 / l; })),
      rough: tx(img(function (d, i, x, y, j) { d[i] = d[i + 1] = d[i + 2] = clamp(Q[j], 0, 1) * 255; })),
      map: tx(img(function (d,i,x,y,j) {
        var v=K[j],tint=(Q[j]-.42)*21;
        d[i]=v+tint;d[i+1]=v*.975;d[i+2]=v*.97-tint;
      }),true) };
  }
  /* iPadOS meldet mitunter Mac + feinen Zeiger. Die Erkennung des Spiels hat Vorrang. */
  function small() {
    if (window.ndIsIPad) return true;
    try { return matchMedia("(pointer:coarse)").matches && !matchMedia("(any-pointer:fine)").matches; }
    catch (e) { return false; }
  }
  var stoneM = null;
  function surfaces(S, tex, cv, mk) {
    var c = cobbles(small() ? 256 : 512); S.cobble = stoneM = mk(c.map, 1, 0, .5); S.cobble.roughnessMap = c.rough; S.cobble.normalMap = c.normal; S.cobble.normalScale.set(.66, .66); [c.map, c.rough, c.normal].forEach(function (t) { t.repeat.set(5, 2.08); });
    var gravel = cv(256, 512, function (x) { x.fillStyle = "#a58e6c"; x.fillRect(0, 0, 256, 512); var r = rng(8); for (var i = 0; i < 9000; i++) { x.fillStyle = ["#6a583e40", "#e0cda650", "#8a745440", "#c8b48c50"][i % 4]; x.fillRect(r() * 256, r() * 512, 1 + r() * 3, 1 + r() * 2); } [[0, 34], [222, 34]].forEach(function (e) { for (i = 0; i < 700; i++) { x.fillStyle = r() < .5 ? "#4a6a2ea0" : "#6a8a3c90"; x.fillRect(e[0] + r() * e[1], r() * 512, 2 + r() * 3, 3 + r() * 5); } }); });
    var yard = cv(256, 256, function (x) { x.fillStyle = "#5c5048"; x.fillRect(0, 0, 256, 256); var r = rng(28), i, j; for (j = 0; j < 16; j++) for (i = 0; i < 9; i++) { var v = 104 + r() * 34; x.fillStyle = "rgb(" + Math.round(v * 1.06) + "," + Math.round(v * .93) + "," + Math.round(v * .84) + ")"; x.fillRect(i * 32 - (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } });
    var deck = cv(256, 512, function (x) { x.fillStyle = "#6c6b68"; x.fillRect(0, 0, 256, 512); var r = rng(18); for (var i = 0; i < 3600; i++) { x.fillStyle = r() < .5 ? "#0a0a0a22" : "#ffffff14"; x.fillRect(r() * 256, r() * 512, 2 + r() * 4, 1 + r() * 3); } x.fillStyle = "#2c2b2a"; x.fillRect(0, 0, 256, 5); x.fillStyle = "#f2c230"; [[118, 190], [118, 446]].forEach(function (p) { x.fillRect(p[0], p[1] - 60, 20, 74); x.beginPath(); x.moveTo(p[0] - 18, p[1] - 56); x.lineTo(p[0] + 10, p[1] - 104); x.lineTo(p[0] + 38, p[1] - 56); x.fill(); }); x.fillStyle = "#f4f4f0"; x.fillRect(6, 0, 7, 512); x.fillRect(243, 0, 7, 512); });
    S.gravel = mk(tex(gravel, 1, 1), .95, 0, .12); S.tiles = mk(tex(yard, 1, 1), .8, 0, .4); S.concrete = mk(tex(deck, 1, 1), .7, 0, .42);
  }
  /* Mittelinsel der Allee: Rasen mit Sandsteinkante */
  function island(x, W, H) { x.fillStyle = "#58782f"; x.fillRect(0, 0, W, H); var r = rng(6), i; for (i = 0; i < 1500; i++) { x.fillStyle = ["#3f5a2280", "#7a9a4080", "#4c6a2880", "#a8b05060"][i % 4]; x.fillRect(r() * W, r() * H, 1.5, 2 + r() * 3); } x.fillStyle = "#c8bca0"; x.fillRect(0, 0, W * .2, H); x.fillRect(W * .8, 0, W * .2, H); x.fillStyle = "#8a7e6880"; for (i = 0; i < H; i += H / 4) x.fillRect(0, i, W, 1.5); x.fillStyle = "#58782f"; }
  /* Randstreifen: Gehweg neben der Brüstung, danach Kante bis zum Gelände */
  function verge(q, s) {
    var h = q.hw, w = q.wall, wide = q.prom > .2 ? 5.7 : q.land > .3 ? .8 : q.tun || q.pit ? .4 : q.via ? .7 : q.slim > .02 ? lerp(5.4, 1.5, q.slim) : 5.6;
    if (s > 0 && q.room < w + wide + .2) wide = Math.max(.35, q.room - w - .15);
    return [[s * (h - .05), -.015, 0], [s * w, -.03, 1], [s * (w + wide), -.03, 1 + wide * .32], [s * (w + wide + .1), q.via ? -1.2 : q.pit || q.tun ? -.6 : -2.4, 2 + wide * .32]];
  }

  /* ================= Gelände, Ufer, Wasser ================= */
  var BOX = [-1500, 1320, -900, 760];
  /* Kanal mit Hafenbecken, südlich davon quert die Klappbrücke; Aasee mit Bucht unter der Seebrücke */
  var CANAL = [[52, -1050], [96, -1050], [96, -540], [150, -540], [150, -262], [96, -262], [96, 640], [52, 640], [52, -262], [-2, -262], [-2, -540], [52, -540]];
  var LAKE = [[-640, 520], [-700, 340], [-776, 250], [-850, 230], [-900, 226], [-908, 150], [-930, 116], [-958, 118], [-976, 156], [-982, 230], [-1040, 232], [-1092, 242], [-1160, 251], [-1230, 264], [-1280, 255], [-1326, 215], [-1349, 167], [-1336, 108], [-1313, 54], [-1304, -40], [-1390, -100], [-1500, -130], [-1900, -150], [-1900, 1200], [-640, 1200]];
  /* Lichtsäulen im Wasser: [x, z, Breite, Stärke, Farbe] */
  var COLUMNS = [[-14, -300, 9, 1.1, 0xffb060], [-14, -345, 9, 1, 0xff8a50], [-8, -392, 10, 1.18, 0x53b8ef], [-14, -432, 9, 1, 0xff9a60], [-14, -475, 9, .9, 0xffd090], [-30, -128, 13, 1.5, 0x4a6aff], [120, -252, 9, .8, 0xffb060], [158, -380, 9, 1.1, 0xf98f5c],
    [-1010, 214, 7, 1, 0xffc070], [-1063, 262, 12, 1.1, 0xffb269], [-873, 272, 8, .91, 0xffc275], [-1336, 224, 10, .96, 0xffcf90], [-1330, 420, 12, .7, 0xffc880], [-800, 640, 12, .8, 0xff9a60]];
  function signed(poly, x, z) { var best = 1e9, inn = false; for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) { var A = poly[a], B = poly[b], ex = B[0] - A[0], ez = B[1] - A[1], wx = x - A[0], wz = z - A[1], u = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1), dx = wx - ex * u, dz = wz - ez * u, d2 = dx * dx + dz * dz; if (d2 < best) best = d2; if ((A[1] > z) !== (B[1] > z) && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) inn = !inn; } return (inn ? -1 : 1) * Math.sqrt(best); }

  function ground(c) {
    var k = c.k, N = k.N, i, j, q, G = 10, CS = 10, sw = Math.round((BOX[1] - BOX[0]) / CS) + 1, sh = Math.round((BOX[3] - BOX[2]) / CS) + 1, sd = new Float32Array(sw * sh);
    for (j = 0; j < sh; j++) for (i = 0; i < sw; i++) { var x = BOX[0] + i * CS, z = BOX[2] + j * CS; sd[j * sw + i] = Math.min(signed(CANAL, x, z), signed(LAKE, x, z)); }
    /* + = Land */
    function shore(x, z) { return Math.min(signed(CANAL, x, z), signed(LAKE, x, z)); }
    function park(x, z) { /* Rasen: Aaseewiesen, Schlosspark, Turmhügel */ return Math.max(ss(-775, -835, x) * ss(-170, -90, z), ss(.1, .5, 1 - Math.hypot((x + 1260) / 230, (z + 300) / 330)), .9 * ss(.05, .35, 1 - Math.hypot((x - 520) / 120, (z - 120) / 74)), ss(.02, .22, 1 - Math.hypot((x + 1000) / 205, (z + 598) / 94)), country(x, z), ss(500, 560, x) * ss(70, 100, z)); }
    function country(x, z) { return Math.max(ss(225, 300, x) * ss(-85, -125, z), ss(930, 985, x)); }
    function natural(x, z) {
      var f = fbm(x * .006 + 3, z * .006) - .5, y = CITYH + .5 * f, l = signed(LAKE, x, z), cn = signed(CANAL, x, z);
      y = lerp(y, 3.3 + 1.6 * f, ss(-790, -870, x) * ss(-120, 60, z)); y += 2.5 * ss(.02, .7, 1 - Math.hypot((x - 640) / 330, (z + 40) / 220));
      /* Querstraße unter der Überführung */ y += country(x, z) * (3.4 * fbm(x * .009 + 7, z * .009 + 2) - .6); y = lerp(y, 4.3, ss(24, 11, Math.abs(x - 452)) * ss(-78, -48, z) * ss(250, 180, z));
      if (l < 70) y = Math.min(y, l < 0 ? Math.max(-7, l * .16) : lerp(.25, y, ss(1, 46, l)));
      if (cn < 60) { var hb = ss(190, 250, -z) * ss(640, 580, -z) * ss(200, 170, x), q = 1.75; y = Math.min(y, cn < 7 ? -4 : lerp(q, y, ss(lerp(18, 58, hb), lerp(48, 95, hb), cn))); }
      return y;
    }
    /* Straßenpunkte in ein grobes Raster einsortieren: 0 Straße, 1 Brücke, 2 zwischen Stützwänden (bleibt frei) */
    var cell = Object.create(null), R0 = 70;
    function drop(p, w, kind) { for (var a = Math.floor((p.x - R0) / 40); a <= Math.floor((p.x + R0) / 40); a++) for (var b = Math.floor((p.z - R0) / 40); b <= Math.floor((p.z + R0) / 40); b++) { var id = a + ":" + b; (cell[id] || (cell[id] = [])).push([p.x, p.z, p.y, w, kind]); } }
    for (i = 0; i < N; i += 2) { q = k.P[i]; drop(q.p, q.wall, q.via ? 1 : q.pit || q.tun ? 2 : 0); }
    c.cuts.forEach(function (sc, ci) { for (var i = 4; i < sc.N - 4; i += 2) drop(sc.P[i].p, sc.WALL, 0); });
    function height(x, z) {
      var h = natural(x, z), near = cell[Math.floor(x / 40) + ":" + Math.floor(z / 40)]; if (!near) return h;
      var top = 1e9, up = h, wet = signed(CANAL, x, z) < 7 || signed(LAKE, x, z) < 1;
      for (var n = 0; n < near.length; n++) { var o = near[n], d = Math.hypot(o[0] - x, o[1] - z), e = d - o[3];
        if (o[4] === 0) { if (!wet) up = Math.max(up, lerp(h, o[2] - .7, ss(40, 6, e))); top = Math.min(top, o[2] - .75 + Math.max(0, e - 6) * .75); }
        else if (o[4] === 1) top = Math.min(top, o[2] - 3.2 + Math.max(0, e - 1) * .9); }
      return Math.min(up, top);
    }
    var gw = Math.round((BOX[1] - BOX[0]) / G) + 1, gh = Math.round((BOX[3] - BOX[2]) / G) + 1, H = new Float32Array(gw * gh);
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) H[j * gw + i] = height(BOX[0] + i * G, BOX[2] + j * G);
    function hgt(x, z) { var u = (x - BOX[0]) / G, v = (z - BOX[2]) / G, a = Math.floor(u), b = Math.floor(v); if (a < 0 || b < 0 || a >= gw - 1 || b >= gh - 1) return CITYH - 1; u -= a; v -= b; var q = b * gw + a; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + gw] * (1 - u) + H[q + gw + 1] * u) * v; }
    hgt.shore = shore; hgt.park = park; hgt.natural = natural;
    function K(h) { return new T.Color(h); }
    var fieldC = [K(0xb09a4c), K(0x5c7c32), K(0x7a9440), K(0x6e5a40), K(0xc4ac50)], pave = K(0x8c8278), pave2 = K(0x7a7068), grass = K(0x4c7030), grass2 = K(0x6a8a3a), grass3 = K(0x86984a), bank = K(0x7a705a), bed = K(0x24402e), t0 = new T.Color();
    function shade(x, z, slope) {
      var s = shore(x, z), f = fbm(x * .02 + 4, z * .02), v = fbm(x * .11, z * .11 + 7); if (s < 0) return t0.copy(bank).lerp(bed, ss(0, -16, s));
      t0.copy(v > .5 ? pave : pave2); var g = Math.max(park(x, z), ss(.02, .10, slope), ss(.56, .62, f) * .9); t0.lerp(f > .5 ? grass2 : grass, ss(.25, .55, g)); t0.lerp(grass3, ss(.25, .55, g) * ss(.5, .75, v) * .5); if (country(x, z) > .5 && slope < .12) { /* Felder: Stoppeln, Grünland, Raps, gepflügte Erde, in Fahrtrichtung der Trecker gestreift */ var a = x * .96 + z * .28, b = -x * .28 + z * .96, ca = Math.floor(a / 132 + .3 * Math.sin(Math.floor(b / 96) * 2.1)), cb = Math.floor(b / 96), id = fbm(ca * 3.7 + 11, cb * 5.3 + 3), n = Math.abs((ca * 7 + cb * 13) % 5); t0.copy(fieldC[n]).multiplyScalar(.86 + .36 * id); }
      return t0.multiplyScalar(.84 + .32 * v);
    }
    var grain = c.tex(c.cv(256, 256, function (x) { x.fillStyle = "#ececea"; x.fillRect(0, 0, 256, 256); var r = rng(21); for (var i = 0; i < 7000; i++) { x.fillStyle = r() < .55 ? "#0000001e" : "#ffffff70"; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 4); } }), 1, 1);
    /* Rasen ohne Plattenrelief: erkennbar an der Eckenfarbe */
    function soft(m) { m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "float turf=smoothstep(1.04,1.20,vColor.g/max(vColor.r,.001));vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,turf));roughnessFactor=mix(roughnessFactor,.96,turf);"); }; m.customProgramCacheKey = function () { return "muensterGround"; }; return m; }
    /* Tiefstraße, Tunnel und Rampen bleiben frei, dort liegen eigene Stützwände und Platten */
    var pits = []; for (i = 0; i < N; i++) { q = k.P[i]; if (q.tun || q.pit) pits.push(q); }
    function pit(x, z) { for (var n = 0; n < pits.length; n++) { var o = pits[n], dx = o.p.x - x, dz = o.p.z - z, w = o.wall + 8.6; if (dx * dx + dz * dz < w * w) return true; } return false; }
    var mat = soft(KIT.pbr("platten", { vertexColors: true, map: grain, envMapIntensity: .32 }, 3.4, 3.4, .7)), cols = 5, rows = 3, bx = Math.ceil((gw - 1) / cols), bz = Math.ceil((gh - 1) / rows);
    for (var bj = 0; bj < rows; bj++) for (var bi = 0; bi < cols; bi++) {
      var i0 = bi * bx, i1 = Math.min(gw - 1, i0 + bx), j0 = bj * bz, j1 = Math.min(gh - 1, j0 + bz), pos = [], nor = [], uv = [], col = [], idx = [], wd = i1 - i0 + 1, any = false;
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
        var X = BOX[0] + i * G, Z = BOX[2] + j * G, y = H[j * gw + i], hx = (H[j * gw + Math.min(gw - 1, i + 1)] - H[j * gw + Math.max(0, i - 1)]) / (2 * G), hz = (H[Math.min(gh - 1, j + 1) * gw + i] - H[Math.max(0, j - 1) * gw + i]) / (2 * G), nl = Math.hypot(hx, 1, hz);
        if (y > -5) any = true; pos.push(X, y, Z); nor.push(-hx / nl, 1 / nl, -hz / nl); uv.push(X / 11, Z / 11); var s = shade(X, Z, 1 - 1 / nl); col.push(s.r, s.g, s.b);
      }
      if (!any) continue;
      for (j = 0; j < j1 - j0; j++) for (i = 0; i < i1 - i0; i++) { var o = j * wd + i; if (pit(BOX[0] + (i0 + i + .5) * G, BOX[2] + (j0 + j + .5) * G)) continue; idx.push(o, o + wd, o + 1, o + 1, o + wd, o + wd + 1); }
      var gm = new T.BufferGeometry(); gm.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gm.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); gm.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gm.setAttribute("color", new T.Float32BufferAttribute(col, 3)); gm.setIndex(idx); var terrain=c.add(gm,mat);
      terrain.name="Stadtland";
      terrain.userData.msTerrain=6*(wd-1);
    }
    /* ruhige Fläche hinter dem Raster bis in den Dunst; im Südwesten geht der See weiter (1 gemeinsamer Draw-Call) */
    var rim = new T.MeshLambertMaterial({ color: 0x5a6a3c }), rp = [], ru = [], ri = [];
    [[-2200, 2300, -2000, BOX[2] + 4], [BOX[1] - 4, 2300, BOX[2], 2000], [-640, BOX[1], BOX[3] - 4, 2000], [-2200, BOX[0] + 4, BOX[2], -150]].forEach(function (r) { var o = rp.length / 3; rp.push(r[0], 4.6, r[2], r[1], 4.6, r[2], r[0], 4.6, r[3], r[1], 4.6, r[3]); ru.push(0, 0, 1, 0, 0, 1, 1, 1); ri.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); });
    c.add(c.geo(rp, ru, ri), rim).name = "Umland";
    /* Kaimauern aus Klinker mit Sandsteinkante und Pflasterstreifen */
    (function quay() {
      var pos = [], uv = [], idx = [], n = CANAL.length, top = 1.8, off = []; for (var e = 0; e < n; e++) { var A = CANAL[(e + n - 1) % n], B = CANAL[e], D = CANAL[(e + 1) % n], ux = B[0] - A[0], uz = B[1] - A[1], ul = Math.hypot(ux, uz), vx = D[0] - B[0], vz = D[1] - B[1], vl = Math.hypot(vx, vz), n0 = [uz / ul, -ux / ul], n1 = [vz / vl, -vx / vl], m = [n0[0] + n1[0], n0[1] + n1[1]], ml = Math.hypot(m[0], m[1]), co = (m[0] * n0[0] + m[1] * n0[1]) / ml; off.push([m[0] / ml / Math.max(.4, co), m[1] / ml / Math.max(.4, co)]); }
      var sgn = signed(CANAL, (CANAL[2][0] + CANAL[3][0]) / 2 + (off[2][0] + off[3][0]) * 2, (CANAL[2][1] + CANAL[3][1]) / 2 + (off[2][1] + off[3][1]) * 2) > 0 ? 1 : -1, run = 0;
      for (e = 0; e < n; e++) { A = CANAL[e]; B = CANAL[(e + 1) % n]; if (A[1] < -1049 && B[1] < -1049) continue; var L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = off[e], b = off[(e + 1) % n], prof = [[0, -2, 0], [0, top - .35, .30], [-.14, top - .35, .31], [-.14, top, .36], [.9, top, .44], [.9, top - .06, .45], [10, top - .12, 1]], o = pos.length / 3; prof.forEach(function (f) { var d = f[0] * sgn; pos.push(A[0] + a[0] * d, f[1], A[1] + a[1] * d, B[0] + b[0] * d, f[1], B[1] + b[1] * d); uv.push(f[2], run / 8, f[2], (run + L) / 8); }); for (j = 0; j < prof.length - 1; j++) idx.push(o + j * 2, o + j * 2 + 1, o + j * 2 + 2, o + j * 2 + 1, o + j * 2 + 3, o + j * 2 + 2); run += L; }
      var t = c.tex(c.cv(512, 256, function (x, W, H) { var r = rng(31), i, j; x.fillStyle = "#3c2a24"; x.fillRect(0, 0, W, H); for (i = 0; i < 24; i++) for (j = 0; j < 17; j++) { var v = r(); x.fillStyle = v < .3 ? "#6a4236" : v < .6 ? "#5c3a30" : v < .85 ? "#74493a" : "#4c332c"; x.fillRect(i * 6.4, j * 16 - (i % 2) * 8 + 1, 5.6, 14); } x.fillStyle = "#b4a488"; x.fillRect(152, 0, 74, H); for (i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? "#4a3e2c30" : "#fff2d830"; x.fillRect(152 + r() * 74, r() * H, 2, 2); } x.fillStyle = "#6e645a"; x.fillRect(226, 0, 286, H); for (i = 0; i < 18; i++) for (j = 0; j < 16; j++) { v = 96 + r() * 34; x.fillStyle = "rgb(" + (v + 8 | 0) + "," + (v | 0) + "," + (v - 8 | 0) + ")"; x.fillRect(228 + i * 16, j * 16 + 1 - (i % 2) * 8, 14.6, 14.4); } }), 1, 1);
      var m2 = c.add(c.geo(pos, uv, idx), new T.MeshStandardMaterial({ map: t, roughness: .86, side: T.DoubleSide, envMapIntensity: .4 })); m2.name = "Kaimauer";
    })();
    /* Wasser: Uferabstand in kleiner Textur, dazu gestreckte Lichtsäulen der Stadt */
    var half = new Uint16Array(sw * sh); for (i = 0; i < half.length; i++) half[i] = toHalf(clamp(sd[i], -400, 60));
    var Tex = Object.getPrototypeOf(T.CanvasTexture), map = new Tex(); map.isDataTexture = true; map.image = { data: half, width: sw, height: sh }; map.format = 1028 /* RedFormat */; map.type = T.HalfFloatType; map.generateMipmaps = false; map.flipY = false; map.unpackAlignment = 1; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
    var ripple = c.tex(c.cv(256, 256, function (x) { var im = x.createImageData(256, 256); if (!im.data || im.data.length !== 262144) return; for (var i = 0; i < 65536; i++) { var u = (i & 255) / 256 * PI2, v = (i >> 8) / 256 * PI2, a = 0, b = 0, w = [[3, 5, 0], [7, 2, 1.3], [5, 11, 2.2], [13, 7, .4], [2, 17, 3.1], [19, 5, 1.9], [11, 23, 5]]; for (var j = 0; j < 7; j++) { var s = Math.sin(u * w[j][0] + v * w[j][1] + w[j][2] + 1.4 * Math.sin(v * 2 + j)); a += s / (1 + j * .35); b += Math.cos(u * w[j][1] - v * w[j][0] + w[j][2] + Math.sin(u * 3 + j)) / (1 + j * .35); } im.data[i * 4] = 128 + a * 34; im.data[i * 4 + 1] = 128 + b * 34; im.data[i * 4 + 2] = 128 + (a + b) * 20; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }), 1, 1);
    ripple.colorSpace = ""; ripple.needsUpdate = true;
    var S = { skylineT: c.sky.B.t, shoreT: { value: map }, wave: { value: ripple }, skA: { value: c.sky.maps[0] }, skB: { value: c.sky.maps[1] }, skM: { value: 0 }, t: { value: 0 }, deep: { value: new T.Color() }, flat0: { value: new T.Color() }, hor: { value: new T.Color() }, glint: { value: new T.Color() }, colK: { value: 1 }, sun: { value: new T.Vector3() }, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(300, 1500) }, box: { value: new T.Vector4(BOX[0], BOX[2], 1 / (CS * sw), 1 / (CS * sh)) },
      cp: { value: COLUMNS.map(function (q) { return new T.Vector4(q[0], q[1], q[2], q[3]); }) }, cc: { value: COLUMNS.map(function (q) { return new T.Color(q[4]); }) } };
    var CL = COLUMNS.length, sea = new T.Mesh(new T.PlaneGeometry(4400, 4400).rotateX(-Math.PI / 2).translate(-300, 0, 200), new T.ShaderMaterial({ uniforms: S, transparent: true,
      vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: [
        "uniform sampler2D shoreT,wave,skA,skB,skylineT;uniform float t,colK,skM;uniform vec3 deep,flat0,hor,glint,sun,fogC;uniform vec2 fogR;uniform vec4 box;uniform vec4 cp[" + CL + "];uniform vec3 cc[" + CL + "];varying vec3 w;",
        "vec3 skyAt(sampler2D m,vec3 d){return texture2D(m,vec2(fract(atan(d.z,-d.x)*.15915494),1.-acos(clamp(d.y,-1.,1.))*.31830989)).rgb;}",
        "void main(){",
        " vec2 uv=(w.xz-box.xy)*box.zw+.5*vec2(1./" + sw + ".,1./" + sh + ".);float d=-texture2D(shoreT,clamp(uv,0.,1.)).r;if(d<-9.)discard;",
        " vec3 v=w-cameraPosition;float ds=length(v);v/=ds;",
        " vec3 a=texture2D(wave,w.xz*.034+vec2(t*.013,t*.019)).rgb,b=texture2D(wave,w.xz*.0083-vec2(t*.007,-t*.005)).rgb,e=texture2D(wave,w.xz*.12+vec2(-t*.03,t*.024)).rgb;",
        " float far=smoothstep(50.,700.,ds);vec2 n=(a.xy-.5)*.55+(b.xy-.5)*.55+(e.xy-.5)*.35*(1.-smoothstep(20.,90.,ds));",
        " vec3 c=mix(flat0,deep,smoothstep(1.,26.,d+n.x*8.));",
        " vec3 nn=normalize(vec3(n.x*mix(.20,.07,far),1.,n.y*mix(.20,.07,far)));float fr=.05+.95*pow(1.-clamp(dot(-v,nn),0.,1.),4.);vec3 r=reflect(v,nn);vec3 up=normalize(vec3(r.x,abs(r.y)+.02,r.z));",
        " vec3 sk=mix(skyAt(skA,up),skyAt(skB,up),skM);sk=mix(sk,hor,.18);c=mix(c,sk*.92,clamp(fr*1.12,0.,.94));",
        small() ? "" : " float horizon=clamp(1.-up.y*9.,0.,1.);vec3 band=texture2D(skylineT,vec2(atan(up.z,-up.x)*.31830989,up.y*6.76+.08+n.y*.07)).rgb;c=mix(c,deep*.48+vec3(.62,.32,.11)*band.g*colK,horizon*band.r*.67);",
        " float g=max(0.,dot(r,sun));c+=glint*(pow(g,72.)*.43+pow(g,620.)*3.8)*(1.-smoothstep(700.,1500.,ds));",
        " vec2 V=w.xz-cameraPosition.xz;",
        " for(int i=0;i<" + CL + ";i++){vec2 L=cp[i].xy-cameraPosition.xz;float ll=length(L);if(ll>900.||ll<.5)continue;vec2 q=L/ll;float al=dot(V,q)/ll;if(al<.08||al>1.02)continue;float pd=(q.x*V.y-q.y*V.x)/al+n.x*(6.+12.*al);float s=exp(-pd*pd/(cp[i].z*cp[i].z));s*=smoothstep(.1,.72,al)*(.3+1.2*smoothstep(.42,.62,a.z*.5+b.z*.5))*smoothstep(900.,300.,ll);c+=cc[i]*s*cp[i].w*colK*(.47+.63*s);}",
        " float lap=smoothstep(1.7+.5*sin(t*.7+b.y*9.),.2,d+(a.y-.5)*1.6)*(1.-far);c=mix(c,vec3(.8,.86,.9)*dot(sk,vec3(.36)),lap*.45);",
        " c=mix(c,fogC,smoothstep(fogR.x,fogR.y*.98,ds)*.94);gl_FragColor=vec4(c,mix(.82,1.,smoothstep(.5,8.,d)));}"].join("\n") }));
    sea.renderOrder = 1; sea.name = "Wasser"; c.group.add(sea);
    c.ticks.push(function (t) { S.t.value = t; c.sky.U.t.value = t; });
    c.sky.junk.push(map, ripple); hgt.sea = S; hgt.pit = pit; return hgt;
  }

  /* ================= Fassaden: Fenster, Mauerwerk und Dächer entstehen im Shader =================
     Jede Wand ist eine einzige Fläche. fuv = Meter an der Fassade, kind = [Bauart, Zufallswert, Leuchtfarbe, Anstrahlung 0…1].
     1 Backsteinhaus · 2 Bürobau · 3 Hafenbau mit Glasfront · 4 Leuchtglas · 5 Giebelhaus aus Sandstein · 6 Gründerzeit · 7 Quadermauer
     8 Ziegelwand · 9 Dachziegel · 10 Kupferdach · 11 Schloss · 12 Kirchenfenster (fuv 0…1) · 0 glatt */
  var CELL = [1, 2.9, 4.2, 2.4, 2.2, 2.1, 2.6, 1, 1, 1, 1, 3.4, 1];
  function facadeMaterial() {
    var U = { fWin: { value: 1 }, fRat: { value: .4 }, fGlass: { value: new T.Color() }, fSunC: { value: new T.Color() }, fSunD: { value: new T.Vector3(0, 1, 0) }, fStreet: { value: 1 }, fFlood: { value: 1 }, fA: { value: KIT.relief("beton").packed() }, fB: { value: KIT.relief("ziegel").packed() } };
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .55 });
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = "attribute vec4 kind;attribute vec2 fuv;varying vec4 vK;varying vec2 vM;varying vec3 vFn,vFp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vK=kind;vM=fuv;vFn=normal;vFp=position;");
      s.fragmentShader = [
        "uniform sampler2D fA,fB;uniform float fWin,fRat,fStreet,fFlood;uniform vec3 fGlass,fSunC,fSunD;varying vec4 vK;varying vec2 vM;varying vec3 vFn,vFp;",
        "float fh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
        "vec3 fHue(float h){return h<.5?vec3(1.,.55,.20):h<1.5?vec3(1.,.20,.10):h<2.5?vec3(.05,.16,1.):h<3.5?vec3(.2,.9,.5):h<4.5?vec3(1.,.76,.40):vec3(.62,.76,1.);}",
        "float fLit(vec2 c,float s,float r,float b){float f=fh(vec2(c.y*1.7+s*91.,s*37.));r=mix(r,clamp(r*2.1*step(.38,f)*(.6+f),0.,.97),b);return step(1.-r,fh(c+s*vec2(311.,173.)))*(.35+.65*fh(c.yx+s*77.));}",
        "float box(vec2 p,vec2 h,vec2 w){vec2 q=clamp((h-abs(p))/w+.5,0.,1.);return q.x*q.y;}"
      ].join("\n") + "\n" + s.fragmentShader.replace("#include <color_fragment>", [
        "#include <color_fragment>",
        "vec3 fEm=vec3(0.);float fR=.85,fM=0.;vec2 fN=vec2(0.);{",
        " float ty=floor(vK.x+.5),sd=floor(vK.y*10000.+.5)*.0001;vec2 dM=max(fwidth(vM),vec2(1e-4));float px=max(dM.x,dM.y);vec3 hue=fHue(vK.z);",
        " bool flatTop=abs(vFn.y)>.7,brick=ty==1.||ty==8.||ty==11.;vec2 rm=flatTop?vFp.xz:vM;vec3 re=brick&&!flatTop?texture2D(fB,rm*.5).rgb:texture2D(fA,rm*(ty==7.?.33:.2)).rgb;",
        " fR=re.b;fN=(re.rg*2.-1.)*(1.-smoothstep(.05,.30,px))*(ty==6.?.35:1.);float lum=1.;",
        /* Ziegelverband: Steinfarben schwanken, Fugen hell */
        " if(brick&&!flatTop){vec2 g=vM/vec2(.5,.125);g.x+=mod(floor(g.y),2.)*.5;float id=fh(floor(g)+sd*7.),n=1.-smoothstep(.10,.5,px);diffuseColor.rgb*=mix(1.,.72+.56*id,n*.8);diffuseColor.rgb*=1.-.10*fh(floor(vM*vec2(.23,.4))+sd);}",
        " if(ty==1.||ty==2.||ty==3.||ty==4.||ty==5.||ty==6.||ty==11.){",
        "  vec2 ce=vec2(2.9,3.1),wi=vec2(.42,.48);float ra=1.,ba=0.,fw0=.09,cy=.02;vec3 frame=vec3(.80,.78,.72);",
        "  if(ty==2.){ce=vec2(4.2,3.6);wi=vec2(.95,.48);ba=.7;ra=1.3;fw0=.05;frame=vec3(.10,.11,.13);}else if(ty==3.){ce=vec2(2.4,3.8);wi=vec2(.94,.78);ra=1.5;ba=.6;fw0=.06;cy=.05;frame=vec3(.07,.075,.085);}else if(ty==4.){ce=vec2(2.2,3.);wi=vec2(.95,.95);ra=3.;fw0=.05;frame=vec3(.05,.06,.12);}",
        "  else if(ty==5.){ce=vec2(2.1,3.7);wi=vec2(.44+.12*fract(sd*107.),.57+.10*fract(sd*53.));fw0=.14;ra=.86;frame=vec3(.58,.47,.32);}else if(ty==6.){ce=vec2(2.6,3.8);wi=vec2(.42,.55);fw0=.17;frame=vec3(.78,.75,.68);}else if(ty==11.){ce=vec2(3.4,5.2);wi=vec2(.40,.58);fw0=.26;frame=vec3(.68,.60,.46);ra=1.2;}",
        "  vec2 g=vM/ce,fw=dM/ce;vec2 L=max(log2(fw*1.35),0.),l0=floor(L),lf=smoothstep(.2,.9,L-l0),s0=exp2(l0);vec2 ca=floor(g/s0),cb=floor(g/(s0*2.));float r=clamp(fRat*ra,0.,.96);",
        "  float li=fLit(ca,sd,r,ba);if(lf.x+lf.y>0.)li=mix(mix(li,fLit(vec2(cb.x,ca.y),sd,r,ba),lf.x),mix(fLit(vec2(ca.x,cb.y),sd,r,ba),fLit(cb,sd,r,ba),lf.x),lf.y);",
        "  vec2 fc=fract(g)-.5-vec2(0.,cy),hw=wi*.5,pm=fc*ce,hm=hw*ce;float blend=smoothstep(.35,.9,max(fw.x,fw.y));",
        "  vec2 m2=mix(clamp((hw-abs(fc))/fw+.5,0.,1.),wi,smoothstep(.35,.9,fw));float mk=m2.x*m2.y;",
        /* Gewände, Sohlbank und Gesims */
        "  float fr0=box(pm,hm+fw0,dM)*(1.-blend),sill=box(pm+vec2(0.,hm.y+fw0*.9),vec2(hm.x+fw0*1.6,.09),dM)*(1.-blend);",
        "  if(ty==6.){float hood=box(pm-vec2(0.,hm.y+.30),vec2(hm.x+.26,.10),dM);sill=max(sill,hood*(1.-blend));float cor=box(vec2(0.,(fract(g.y+.5)-.5)*ce.y),vec2(9.,.12),dM)*(1.-blend);sill=max(sill,cor);}",
        "  if(ty==5.){vec2 stone=vM*vec2(.78,1.75);stone.x+=mod(floor(stone.y),2.)*.5;float aged=fh(floor(stone)+sd);float j=box(fract(stone)-.5,vec2(.493,.48),dM*vec2(.78,1.75));diffuseColor.rgb*=mix(1.,(.83+.25*aged)*(.84+.16*j),1.-smoothstep(.1,.45,px));diffuseColor.rgb*=.79+.21*smoothstep(0.,.26,.5-fc.y);}",
        "  if(ty==11.){float cor=box(vec2(0.,(fract(g.y+.5)-.5)*ce.y),vec2(9.,.20),dM);sill=max(sill,cor*(1.-blend));}",
        "  vec3 st=frame*(.9+.2*fh(floor(vM*3.)));diffuseColor.rgb=mix(diffuseColor.rgb,st,max(fr0,sill)*(ty>4.5||ty<1.5?1.:.0));if(max(fr0,sill)>.5)fN*=.3;",
        "  if(ty==3.){float slab=1.-mk;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.9,slab);}",
        "  float w=fh(floor(g/max(s0,vec2(1.)))*.7+sd*53.);vec3 wc=w<.62?vec3(1.,.48,.155):w<.86?vec3(1.,.69,.34):vec3(.86,.88,.92);if(ty==4.)wc=mix(hue,vec3(.25,.45,1.),w*.5);",
        "  float near=1.-smoothstep(.03,.14,fw.y);vec2 wu=clamp(fc/wi+.5,0.,1.);vec2 fu=dM/(ce*wi);float bay=ty==2.?4.:ty==3.||ty==4.?1.:2.;",
        "  float bx=abs(fract(wu.x*bay+.5)-.5)/bay,bar=1.-clamp((bx-(ty<4.5&&ty>1.5?.012:.035))/max(fu.x,.004),0.,1.);float tr=1.-clamp((abs(wu.y-.70)-.022)/max(fu.y,.006),0.,1.);float eg=1.-box(wu-.5,vec2(.455,.465),max(fu,vec2(.01)));float cr=max(max(bar,ty==2.||ty==4.?0.:tr),eg*step(ty,1.5)+eg*step(4.5,ty));",
        "  float id=fh(floor(g)+floor(wu.x*bay)*.37+sd*17.),cur=step(.42,abs(wu.x-.5)+.12*id)*step(.35,id);float room=(.23+.94*wu.y)*(1.-.45*cur)*(.8+.4*fh(floor(vec2(wu.x*7.,wu.y*5.))+floor(g)*3.));float inside=mix(.8,room*(1.-.96*cr),near);",
        "  vec3 gl=vec3(.024,.037,.060);diffuseColor.rgb=mix(diffuseColor.rgb,mix(gl,ty==2.||ty==3.||ty==4.?frame:vec3(.45,.388,.292),cr*near),mk);",
        "  fR=mix(fR,.06+.10*fh(floor(g)+sd*9.),mk*(1.-cr*near));fM=mk*.55*(1.-near*cr);fN*=1.-mk;fN+=(vec2(fh(floor(g)+3.),fh(floor(g)+8.))-.5)*.05*mk;",
        /* Laibung: Schatten oben und an einer Seite, helle Kante unten */
        "  vec2 ed=hm-abs(pm);float rec=mk*near;diffuseColor.rgb*=1.-rec*.55*smoothstep(.30,.0,(hm.y-pm.y));fN-=sign(fc)*smoothstep(.16,.02,abs(ed-.05))*step(-.12,min(ed.x,ed.y))*near*.7;",
        "  if(ty==5.||ty==6.||ty==11.){",
        "   float hood=smoothstep(.28,.50,fc.y);float lap=1.-smoothstep(.06,.31,abs(abs(pm.x)-hm.x-.16));",
        "   diffuseColor.rgb*=1.-near*(.42*hood+.18*lap*(1.-mk));",
        "   float curtain=smoothstep(.25,.42,abs(wu.x-.5))*(.45+.35*id);",
        "   inside*=1.-curtain*near;",
        "  }",
        "  fEm+=wc*li*mk*inside*fWin*(ty==4.?1.5:1.28);",
        "  vec3 vw=normalize(vFp-cameraPosition);float fr=pow(1.-abs(dot(vw,vFn)),2.);vec3 rf=reflect(vw,vFn);float up=smoothstep(-.1,.5,rf.y);",
        "  fEm+=mk*(1.-li)*(1.-cr*near)*fGlass*(.11+.51*fr)*(.32+.68*up);",
        "  float sg=max(dot(normalize(rf*vec3(1.,.5,1.)),fSunD),0.);fEm+=fSunC*mk*(1.-cr*near)*(pow(sg,9.)*1.15)*(.45+.55*fh(ca*3.1+sd));",
        "  fEm+=vec3(1.,.62,.32)*.075*diffuseColor.rgb*6.*exp(-max(vM.y,0.)*.16)*fStreet*(1.-mk)*(ty==5.?.29:.75);",
        " }else if(ty==7.){float ro=floor(vM.y/.9);vec2 q=vec2(vM.x/1.7+mod(ro,2.)*.5,vM.y/.9);float id=fh(floor(q)+sd),j=box(fract(q)-.5,vec2(.48,.465),dM/vec2(1.7,.9));float n=1.-smoothstep(.12,.7,px);diffuseColor.rgb*=mix(1.,(.80+.34*id)*(.72+.28*j),n);fN+=(fract(q)-.5)*(1.-j)*n*.4;}",
        " else if(ty==9.){vec2 q=vM/vec2(.34,.42);float n=1.-smoothstep(.08,.45,px),id=fh(floor(q)+sd*9.),f=fract(q.x),row=fract(q.y);diffuseColor.rgb*=mix(1.,(.74+.42*id)*(.62+.5*sin(f*3.1416))*(.70+.42*smoothstep(0.,.30,row)),n);diffuseColor.rgb*=.86+.22*fh(floor(vM*.5)+sd);fN=vec2((f-.5)*.9,.25)*n;fR=.78;}",
        " else if(ty==10.){float f=abs(fract(vM.x/1.1)-.5),n=1.-smoothstep(.1,.6,px);diffuseColor.rgb*=mix(1.,.72+.36*smoothstep(.0,.12,.5-f),n)*(.84+.30*fh(floor(vM*vec2(.9,.35))+sd));fN=vec2(0.);fR=.62;}",
        " else if(ty==12.){vec2 q=vM*2.-1.;q.x=abs(q.x);float y=vM.y,arch=y<.62?1.-q.x:1.-length(vec2(q.x+.55,(y-.62)*3.2))/1.55;vec2 d2=max(fwidth(q),vec2(1e-3));float in0=clamp(arch/max(d2.x,.01)*.7+.5,0.,1.),rim=1.-smoothstep(.0,.10,arch);",
        "  float mu=smoothstep(.045,.03,abs(fract(vM.x*4.)-.5)*.25*2.-.0),ros=y>.66?smoothstep(.05,.03,abs(length(vec2(q.x,(y-.76)*3.))-.36)):0.;mu=y>.70?ros:smoothstep(.10,.07,abs(fract(vM.x*4.+.5)-.5));mu=max(mu,smoothstep(.03,.015,abs(fract(y*5.)-.5)*.2));",
        "  float pn=fh(floor(vec2(vM.x*16.,y*26.))+sd);vec3 gc=pn<.34?vec3(1.,.50,.14):pn<.56?vec3(1.,.74,.34):pn<.74?vec3(.22,.36,1.):pn<.88?vec3(1.,.14,.10):vec3(.20,.8,.42);float gm=in0*(1.-max(mu,rim));",
        "  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.06,.08),gm);fEm+=gc*gm*fWin*(.85+.48*max(vK.w-.8,0.))*(.6+.4*fh(floor(vM*3.)+sd));fR=mix(fR,.15,gm);fEm+=gm*fGlass*.16;}",
        /* Anstrahlung von unten, warm wie an Dom und Prinzipalmarkt */
        " if(vK.w>.01){float h=flatTop?6.:max(ty==12.?6.:vM.y,0.);float spot=1.;if(ty==5.||ty==7.||ty==11.){float s0=abs(fract((vFp.x+vFp.z)*.146+sd)-.5);spot=(.14+1.12*(1.-smoothstep(.025,.16+min(h*.025,.31),s0)))*(ty==5.?.62:1.);}fEm+=diffuseColor.rgb*vec3(1.,.48,.15)*vK.w*fFlood*spot*(.20*exp(-h*.03)+.95*exp(-h*.15))*(flatTop?.3:1.);}",
        "}"].join("\n")).replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(fR,.05,1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=fM;").replace("#include <normal_fragment_maps>", "{vec3 nw=normalize(vFn);vec3 tb=abs(nw.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);vec3 tt=normalize(cross(tb,nw));vec3 bb=cross(nw,tt);normal=normalize(normal+mat3(viewMatrix)*(tt*fN.x+bb*fN.y));}").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=fEm;");
    };
    m.customProgramCacheKey = function () { return "muensterFacade7"; }; m.userData.U = U; return m;
  }

  /* ---------- Sammler für Häuser ---------- */
  var rgb = KIT.rgb, Glow = KIT.Glow, frame = KIT.frame;
  function Town() { this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.f = []; }
  Town.prototype.mesh = KIT.City.prototype.mesh;
  Town.prototype.quad = function (A, B, C, D, color, b, kind, uv) { KIT.City.prototype.quad.call(this, A, B, C, D, color, b, kind, uv); var m = this.n.length - 12, e; if (!(Math.abs(this.n[m]) + Math.abs(this.n[m + 1]) + Math.abs(this.n[m + 2]) > .5)) { /* Dreieck mit doppelter Ecke: Richtung über die andere Diagonale */ var ux = C[0] - A[0], uy = C[1] - A[1], uz = C[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) { nx = nz = 0; ny = l = 1; } for (e = 0; e < 4; e++) { this.n[m + e * 3] = nx / l; this.n[m + e * 3 + 1] = ny / l; this.n[m + e * 3 + 2] = nz / l; } } if (kind && kind[3]) for (e = 1; e <= 4; e++) this.k[this.k.length - e * 4 + 3] = kind[3]; };
  Town.prototype.tri = function (A, B, C, color, b, kind, uv) { this.quad(A, B, C, C, color, b, kind, uv || [0, 0, 1, 1]); this.f.length-=3; /* zweites Dreieck hat keine Fläche */ };
  /* Quader im Hauskoordinatensystem: x längs der Fassade, z zur Straße. base = Höhe des Fußes über Straßenniveau */
  Town.prototype.box = function (F, x, y, z, w, h, d, color, kind, b, opt) {
    var l = x - w / 2, r = x + w / 2, k = z - d, self = this, t = kind ? kind[0] : 0, c = CELL[t], v0 = (opt && opt.base || 0) + y; b = b == null ? 1 : b;
    function wall(f, len, s) { var n = c > 1 ? Math.max(1, Math.round(len / c)) * c : len, o = c > 1 ? Math.floor((kind[1] * 97 + s * 13) % 61) * c : 0; self.quad(f(0, y), f(len, y), f(len, y + h), f(0, y + h), color, b, kind, [o, v0, o + n, v0 + h]); }
    wall(function (a, y) { return F(l + a, y, z); }, w, 0); wall(function (a, y) { return F(r, y, z - a); }, d, 1); wall(function (a, y) { return F(l, y, k + a); }, d, 2); if (!(opt && opt.open)) wall(function (a, y) { return F(r - a, y, k); }, w, 3);
    if (!(opt && opt.lid === false)) this.quad(F(l, y + h, z), F(r, y + h, z), F(r, y + h, k), F(l, y + h, k), opt && opt.top || color, b * .9); if (opt && opt.floor) this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b * .7);
  };
  Town.prototype.drum = function (F, x, y, z, r0, r1, h, n, color, kind, b, base) { for (var i = 0; i < n; i++) { var p = PI2 * i / n, q = PI2 * (i + 1) / n, c = PI2 * r0 / n; this.quad(F(x + r0 * Math.sin(p), y, z + r0 * Math.cos(p)), F(x + r0 * Math.sin(q), y, z + r0 * Math.cos(q)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), color, b, kind, [i * c, (base || 0) + y, (i + 1) * c, (base || 0) + y + h]); if (r1 > .3) this.quad(F(x, y + h, z), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x, y + h, z), color, b); } };
  /* Satteldach: First längs der Straße (ax=0) oder quer dazu (ax=1). wall = Farbe und Bauart der Giebel */
  Town.prototype.gable = function (F, x, y, z, w, d, h, ax, color, kind, wallC, wallK, over) {
    var l = x - w / 2, r = x + w / 2, f = z, k = z - d, o = over == null ? .5 : over, s, L, self = this;
    if (!ax) { s = Math.hypot(d / 2, h); var m = z - d / 2, e = o * h / (d / 2); this.quad(F(l - o, y - e, f + o), F(r + o, y - e, f + o), F(r + o, y + h, m), F(l - o, y + h, m), color, 1, kind, [0, 0, w + 2 * o, s]); this.quad(F(r + o, y - e, k - o), F(l - o, y - e, k - o), F(l - o, y + h, m), F(r + o, y + h, m), color, .94, kind, [0, 0, w + 2 * o, s]); [[r, 1], [l, -1]].forEach(function (g) { var A = F(g[0], y, g[1] > 0 ? f : k), B = F(g[0], y, g[1] > 0 ? k : f), P = F(g[0], y + h, m); self.quad(A, B, P, P, wallC, 1, wallK, [0, y, d, y + h]); }); }
    else { s = Math.hypot(w / 2, h); e = o * h / (w / 2); this.quad(F(r + o, y - e, f), F(r + o, y - e, k - o), F(x, y + h, k - o), F(x, y + h, f), color, 1, kind, [0, 0, d, s]); this.quad(F(l - o, y - e, k - o), F(l - o, y - e, f), F(x, y + h, f), F(x, y + h, k - o), color, .94, kind, [0, 0, d, s]); this.quad(F(l, y, f), F(r, y, f), F(x, y + h, f), F(x, y + h, f), wallC, 1, wallK, [0, y, w, y + h]); this.quad(F(r, y, k), F(l, y, k), F(x, y + h, k), F(x, y + h, k), wallC, 1, wallK, [0, y, w, y + h]); }
  };
  /* Walm-, Mansard- und Zeltdächer: Rechteck unten → eingerücktes Rechteck oben */
  Town.prototype.hip = function (F, x, y, z, w, d, h, iw, id, color, kind, over) { var o = over || 0, l = x - w / 2 - o, r = x + w / 2 + o, f = z + o, k = z - d - o, l1 = x - w / 2 + iw, r1 = x + w / 2 - iw, f1 = z - id, k1 = z - d + id, sf = Math.hypot(id + o, h), sw = Math.hypot(iw + o, h); if (r1 < l1) l1 = r1 = x; if (f1 < k1) f1 = k1 = z - d / 2;
    this.quad(F(l, y, f), F(r, y, f), F(r1, y + h, f1), F(l1, y + h, f1), color, 1, kind, [0, 0, w, sf]); this.quad(F(r, y, f), F(r, y, k), F(r1, y + h, k1), F(r1, y + h, f1), color, .96, kind, [0, 0, d, sw]); this.quad(F(r, y, k), F(l, y, k), F(l1, y + h, k1), F(r1, y + h, k1), color, .94, kind, [0, 0, w, sf]); this.quad(F(l, y, k), F(l, y, f), F(l1, y + h, f1), F(l1, y + h, k1), color, .96, kind, [0, 0, d, sw]); if (r1 - l1 > .4 && f1 - k1 > .4) this.quad(F(l1, y + h, f1), F(r1, y + h, f1), F(r1, y + h, k1), F(l1, y + h, k1), color, .9); };
  /* Bogenöffnung in einer Wand: Mauerwerk zwischen Bogenlinie und Oberkante, dazu die Laibung. sp = Spitzbogen */
  Town.prototype.arch = function (F, x, y, z, w, spring, top, depth, color, kind, sp, seg) { var n = seg || 8, r = w / 2, i, self = this; function H(u) { return spring + (typeof sp === "number" ? sp * Math.sqrt(Math.max(0, 1 - u * u)) : sp ? r * 1.35 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 1.55))) : r * Math.sqrt(Math.max(0, 1 - u * u))); }
    for (i = 0; i < n; i++) { var a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, xa = x + a * r, xb = x + b * r, ha = y + H(a), hb = y + H(b); this.quad(F(xa, ha, z), F(xb, hb, z), F(xb, y + top, z), F(xa, y + top, z), color, 1, kind, [xa, ha, xb, y + top]); this.quad(F(xa, ha, z - depth), F(xb, hb, z - depth), F(xb, hb, z), F(xa, ha, z), color, .62, kind, [xa, 0, xb, depth]); }
    [-1, 1].forEach(function (s) { var X = x + s * r; s < 0 ? self.quad(F(X, y, z), F(X, y, z - depth), F(X, y + spring, z - depth), F(X, y + spring, z), color, .7, kind, [0, y, depth, y + spring]) : self.quad(F(X, y, z - depth), F(X, y, z), F(X, y + spring, z), F(X, y + spring, z - depth), color, .7, kind, [0, y, depth, y + spring]); }); };

  /* ---------- Bilderbogen: 12 Läden und Lokale, 8 senkrechte Schilder, 12 Plakate (alles erfundene Namen) ---------- */
  var SHOPS = [["ZUM SCHIEFEN GAUL", "#ffb03a", "GASTHAUS SEIT GESTERN", 0], ["DÖNER DELUXE", "#ff5a3c", "FRISCH VOM SPIESS", 0], ["LEEZENDOKTOR", "#38c8ff", "RÄDER · REPARATUR", 1], ["TRATTORIA LUNA", "#ff6a4a", "PIZZA · PASTA", 0], ["CAFÉ REGENDACH", "#ffd08a", "KAFFEE · KUCHEN", 0], ["NUDELHOLZ", "#ff8a3a", "HANDGEMACHT", 0],
    ["BUCH & BOHNE", "#7ad08a", "LESEN · TRINKEN", 1], ["SPÄTI 48", "#4fd8ff", "BIS DIE GLOCKE SCHLÄGT", 1], ["BLAUE LATERNE", "#ff4a4a", "TAPAS · WEIN", 0], ["EIS PINGUIN", "#8ae0ff", "24 SORTEN", 1], ["CURRY KÖNIGIN", "#ffc83a", "SCHARF · SCHÄRFER", 0], ["BOWL & BERG", "#7ae08a", "FRISCH · BUNT · GESUND", 0]];
  var UPRIGHT = [["NUDELN", "#ffb03a", 0], ["BOWLS", "#7ae08a", 1], ["DÖNER", "#ff6a3a", 2], ["PIZZA", "#ff5a3a", 3], ["SUSHI", "#ff8a9a", 4], ["CAFÉ", "#ffe0a0", 5], ["BURGER", "#ffc040", 6], ["EIS", "#8ae0ff", 7]], FOOD = [0, 1, 3, 4, 5, 6, 8, 9, 10, 11], SHOPICON = [8, 2, -1, 3, 5, 0, 5, -1, 8, 7, 6, 1];
  /* Leuchtende Zeichen für die Lokale: 0 Nudeln, 1 Bowl, 2 Döner, 3 Pizza, 4 Sushi, 5 Kaffee, 6 Burger, 7 Eis, 8 Glas. s = halbe Größe */
  function pict(x, kind, cx, cy, s, glow) {
    if (kind < 0) return; x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.lineCap = x.lineJoin = "round"; x.shadowColor = glow; x.shadowBlur = s * .22;
    function P(col, w, f) { x.beginPath(); f(); if (w) { x.strokeStyle = col; x.lineWidth = w; x.stroke(); } else { x.fillStyle = col; x.fill(); } }
    function dot(c, X, Y, r) { P(c, 0, function () { x.arc(X, Y, r, 0, 7); }); }
    function bowl(c, c2) { P(c, 0, function () { x.moveTo(-88, 6); x.bezierCurveTo(-82, 70, -40, 90, 0, 90); x.bezierCurveTo(40, 90, 82, 70, 88, 6); x.closePath(); }); P(c2, 9, function () { x.moveTo(-92, 6); x.lineTo(92, 6); }); P(c2, 7, function () { x.moveTo(-62, 44); x.quadraticCurveTo(0, 66, 62, 44); }); }
    var i;
    if (kind === 0) { for (i = 0; i < 6; i++) P(i % 2 ? "#ffe9a8" : "#ffd060", 9, (function (n) { return function () { x.moveTo(-66 + n * 26, 4); x.bezierCurveTo(-86 + n * 26, -44, -38 + n * 22, -34, -50 + n * 24, 2); }; })(i)); P("#ffd060", 8, function () { x.moveTo(20, 0); x.lineTo(34, -84); x.moveTo(34, 0); x.lineTo(46, -84); }); P("#ff7a3a", 9, function () { x.moveTo(-6, -92); x.lineTo(84, -74); x.moveTo(-8, -72); x.lineTo(84, -96); }); bowl("#c8322a", "#fff0d8"); }
    if (kind === 1) { dot("#ff8a5a", -54, -8, 27); dot("#8ad84a", -12, -26, 30); dot("#ffd84a", 34, -18, 27); dot("#ff5a7a", 64, -2, 19); dot("#fff4e0", 6, 0, 22); dot("#ffb030", 6, 0, 11); P("#3a8a3a", 8, function () { x.moveTo(-34, -40); x.quadraticCurveTo(-20, -80, 14, -70); }); bowl("#1f7a6a", "#d8fff0"); }
    if (kind === 2) { P("#e8e8e8", 7, function () { x.moveTo(0, -98); x.lineTo(0, 98); }); P("#a8482a", 0, function () { x.moveTo(-62, -70); x.quadraticCurveTo(0, -88, 62, -70); x.lineTo(30, 66); x.quadraticCurveTo(0, 78, -30, 66); x.closePath(); }); for (i = 0; i < 7; i++) P(i % 2 ? "#ffc070" : "#e87a3a", 9, (function (n) { return function () { var w = 56 - n * 5; x.moveTo(-w, -56 + n * 19); x.quadraticCurveTo(0, -42 + n * 19, w, -58 + n * 19); }; })(i)); P("#ffd8a0", 9, function () { x.moveTo(-44, 88); x.lineTo(44, 88); }); P("#ff5a2a", 9, function () { x.moveTo(84, -56); x.quadraticCurveTo(70, -20, 84, 6); x.quadraticCurveTo(98, 34, 82, 60); }); }
    if (kind === 3) { P("#ffcf5a", 0, function () { x.moveTo(0, 94); x.lineTo(-74, -50); x.quadraticCurveTo(0, -84, 74, -50); x.closePath(); }); P("#d8843a", 20, function () { x.moveTo(-78, -56); x.quadraticCurveTo(0, -94, 78, -56); }); dot("#d8322a", -26, -30, 17); dot("#d8322a", 30, -26, 16); dot("#d8322a", 2, 18, 15); dot("#4aa83a", 2, -44, 8); dot("#4aa83a", -14, 2, 7); dot("#4aa83a", 22, 8, 7); }
    if (kind === 4) { [[-48, 26], [48, 26], [0, -44]].forEach(function (p, n) { dot("#1a2a24", p[0], p[1], 46); dot("#ffffff", p[0], p[1], 36); dot(["#ff7a5a", "#8ad84a", "#ffb03a"][n], p[0], p[1], 16); }); P("#ff9a5a", 8, function () { x.moveTo(-90, 90); x.lineTo(92, 78); }); }
    if (kind === 5) { P("#fff4e0", 0, function () { x.moveTo(-64, -14); x.lineTo(46, -14); x.quadraticCurveTo(44, 62, 14, 66); x.lineTo(-34, 66); x.quadraticCurveTo(-62, 60, -64, -14); }); P("#fff4e0", 12, function () { x.arc(52, 16, 23, -1.4, 1.6); }); P("#ffd8a0", 9, function () { x.moveTo(-80, 84); x.lineTo(62, 84); }); [-36, -8, 20].forEach(function (u) { P("#ffc070", 8, function () { x.moveTo(u, -32); x.bezierCurveTo(u - 18, -52, u + 18, -66, u, -90); }); }); }
    if (kind === 6) { P("#e8963a", 0, function () { x.moveTo(-80, -14); x.quadraticCurveTo(-74, -82, 0, -82); x.quadraticCurveTo(74, -82, 80, -14); x.closePath(); }); [[-34, -50], [0, -60], [34, -50], [-14, -34], [20, -34]].forEach(function (p) { dot("#fff0c8", p[0], p[1], 5); }); P("#6ad04a", 14, function () { x.moveTo(-82, 2); x.quadraticCurveTo(-60, 18, -40, 2); x.quadraticCurveTo(-20, 18, 0, 2); x.quadraticCurveTo(20, 18, 40, 2); x.quadraticCurveTo(60, 18, 82, 2); }); P("#7a3a1c", 22, function () { x.moveTo(-70, 28); x.lineTo(70, 28); }); P("#ffd040", 8, function () { x.moveTo(-74, 14); x.lineTo(74, 14); }); P("#e8963a", 0, function () { x.moveTo(-78, 46); x.lineTo(78, 46); x.quadraticCurveTo(76, 80, 50, 80); x.lineTo(-50, 80); x.quadraticCurveTo(-76, 80, -78, 46); }); }
    if (kind === 7) { P("#e0a04a", 0, function () { x.moveTo(-44, 4); x.lineTo(44, 4); x.lineTo(0, 98); x.closePath(); }); P("#a86a2a", 5, function () { x.moveTo(-28, 30); x.lineTo(20, 52); x.moveTo(28, 30); x.lineTo(-20, 52); }); dot("#ff9ab8", -28, -20, 34); dot("#fff4d0", 28, -20, 34); dot("#8ae0d8", 0, -58, 34); dot("#e83a3a", 6, -94, 9); }
    if (kind === 8) { P("#ffc040", 0, function () { x.rect(-46, -44, 80, 118); }); P("#fff8e8", 0, function () { x.arc(-34, -50, 20, 0, 7); x.arc(-4, -60, 24, 0, 7); x.arc(26, -50, 19, 0, 7); }); P("#ffe8b8", 11, function () { x.arc(38, 14, 28, -1.4, 1.4); }); P("#e89a20", 6, function () { x.moveTo(-26, -20); x.lineTo(-26, 58); x.moveTo(-6, -20); x.lineTo(-6, 58); x.moveTo(14, -20); x.lineTo(14, 58); }); }
    x.restore();
  }
  var ADS = [["LEEZE PLUS", "Mehr Rad fürs Rad", 0], ["REGENLIEBE", "Schirme für jede Stadt", 1], ["RADIO DOMSTADT", "Läuft. Auch bei Regen.", 2], ["NEON DRIFT", "Lichter von Münster", 3], ["HAFENKLANG", "Live am Becken", 4], ["CINEPLEKS", "Heute: Doppelnacht", 5], ["SEEBLICK", "Tretboote · Kuchen", 6], ["PÖTTKES", "Kaffee aus der Region", 7], ["KIRMES", "Lichterfahrt ab 18 Uhr", 8], ["TURM FM", "aus 200 Metern Höhe", 9], ["MARKTTAG", "Mittwoch und Samstag", 10], ["KLINKER & CO", "Stein auf Stein", 11]];
  var T_SHOP = [], T_UP = [], T_AD = [], ti;
  for (ti = 0; ti < 12; ti++) T_SHOP.push([ti % 4 * 512, (ti >> 2) * 256, 512, 256]); for (ti = 0; ti < 8; ti++) T_UP.push([ti * 256, 768, 256, 512]); for (ti = 0; ti < 12; ti++) T_AD.push([ti % 4 * 512, 1280 + (ti >> 2) * 256, 512, 256]);
  function signSheet(cv) {
    return cv(2048, 2048, function (x) {
      var r = rng(77), i, j; x.fillStyle = "#000"; x.fillRect(0, 0, 2048, 2048); x.textAlign = "center"; x.textBaseline = "middle";
      function lamp(s, px, py, size, col, max, font) { x.font = (font || "900 ") + size + "px Hud, 'Arial Black', sans-serif"; x.shadowColor = col; x.shadowBlur = size * .34; x.fillStyle = col; x.fillText(s, px, py, max); x.shadowBlur = 0; x.fillStyle = "#fff8e8c0"; x.globalAlpha = .55; x.fillText(s, px, py, max); x.globalAlpha = 1; }
      SHOPS.forEach(function (q, n) { var a = T_SHOP[n][0], b = T_SHOP[n][1], g; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip();
        x.fillStyle = ["#2a1a12", "#1a1e22", "#2e2016", "#14201c"][n % 4]; x.fillRect(a, b, 512, 256); g = x.createLinearGradient(0, b + 86, 0, b + 250); g.addColorStop(0, q[3] ? "#ffe6bc" : "#ffc878"); g.addColorStop(.55, q[3] ? "#d8a878" : "#c87838"); g.addColorStop(1, "#3a1e10"); x.fillStyle = g; [[14, 158], [186, 158], [378, 116]].forEach(function (p) { x.fillRect(a + p[0], b + 92, p[1], 164); });
        /* Innenraum: Lampen, Regale oder Tische mit Gästen */
        for (i = 0; i < 9; i++) { var lx = a + 30 + i * 54, ly = b + 104 + (i * 7 % 3) * 5; x.strokeStyle = "#40281880"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, b + 90); x.lineTo(lx, ly); x.stroke(); g = x.createRadialGradient(lx, ly, 0, lx, ly, 26); g.addColorStop(0, "#fffbe6"); g.addColorStop(.25, "#ffe0a0c0"); g.addColorStop(1, "#ffb05000"); x.fillStyle = g; x.fillRect(lx - 26, ly - 26, 52, 52); }
        if (q[3]) for (j = 0; j < 3; j++) { x.fillStyle = "#4a2c1a"; x.fillRect(a + 14, b + 162 + j * 30, 330, 4); for (i = 0; i < 20; i++) { x.fillStyle = [q[1], "#f0e0c0", "#7a4a2a", "#3a5a7a", "#b04a3a", "#5a7a4a"][Math.floor(r() * 6)]; var h = 10 + r() * 15; x.fillRect(a + 18 + i * 16.4, b + 162 + j * 30 - h, 6 + r() * 9, h); } }
        else for (i = 0; i < 6; i++) { var px = a + 40 + i * 56 + r() * 16, col = ["#2a1810", "#3a2018", "#241a20", "#402a1c"][i % 4]; x.fillStyle = col; x.beginPath(); x.arc(px, b + 184, 11, 0, 7); x.fill(); x.beginPath(); x.ellipse(px, b + 216, 18, 24, 0, 0, 7); x.fill(); if (i % 2) { x.fillStyle = "#5a321a"; x.fillRect(px - 44, b + 214, 40, 5); x.fillStyle = "#fff0c0"; x.fillRect(px - 28, b + 204, 4, 10); } }
        x.fillStyle = "#120c0a"; [8, 92, 172, 262, 344, 370, 492].forEach(function (p) { x.fillRect(a + p, b + 88, p === 172 || p === 344 ? 14 : 5, 168); }); x.fillRect(a, b + 84, 512, 8); x.fillRect(a + 378, b + 226, 116, 30); x.fillStyle = "#ffffff18"; x.beginPath(); x.moveTo(a + 30, b + 256); x.lineTo(a + 110, b + 92); x.lineTo(a + 150, b + 92); x.lineTo(a + 70, b + 256); x.fill();
        x.fillStyle = "#00000050"; x.fillRect(a + 6, b + 6, 500, 74); var ic = SHOPICON[n], tx = ic < 0 ? 256 : 292; pict(x, ic, a + 46, b + 42, 34, q[1]); lamp(q[0], a + tx, b + 36, 44, q[1], ic < 0 ? 470 : 400); x.fillStyle = "#fff0d8"; x.font = "700 17px Hud, Arial, sans-serif"; x.fillText(q[2], a + tx, b + 68, 380); x.restore(); });
      // Holzvertäfelung, warme Oberlichter, Messinggriffe und kühle Spiegelung.
      T_SHOP.forEach(function(q,n){
        x.save();x.translate(q[0],q[1]);
        var shade=x.createLinearGradient(0,86,0,251);
        shade.addColorStop(0,"#261821de");shade.addColorStop(.4,"#37181812");
        shade.addColorStop(1,"#070b1a94");x.fillStyle=shade;x.fillRect(4,86,504,169);
        var col=["#45252a","#223536","#1e2b43","#3c2c22"][n%4];
        x.fillStyle=col;x.fillRect(0,234,512,22);x.fillRect(0,80,512,7);
        x.fillStyle="#ebb96f";x.fillRect(0,83,512,2);x.fillRect(0,234,512,2);
        [14,186,378].forEach(function(px){
          var w=px===378?114:158;
          x.fillStyle="#121115";x.fillRect(px,126,w,6);
          x.fillStyle="#c8a05b";x.fillRect(px,126,w,1.5);
          for(var u=19;u<w;u+=21){x.fillStyle="#462a22";x.fillRect(px+u,89,2,38);}
          x.fillStyle=col;x.fillRect(px,222,w,11);
          x.fillStyle="#949da438";x.beginPath();x.moveTo(px+9,214);x.lineTo(px+53,133);
          x.lineTo(px+91,133);x.lineTo(px+44,214);x.fill();
        });
        x.fillStyle="#ffd489";x.fillRect(391,167,4,36);
        x.fillRect(388,166,10,5);x.fillRect(388,200,10,5);
        x.restore();
      });
      UPRIGHT.forEach(function (q, n) { var a = T_UP[n][0], b = T_UP[n][1]; x.fillStyle = "#181315"; x.fillRect(a, b, 256, 512); x.strokeStyle = "#d9b478"; x.lineWidth = 4; x.strokeRect(a + 10, b + 10, 236, 492); x.strokeStyle = q[1]; x.lineWidth = 5; x.strokeRect(a + 20, b + 20, 216, 472); x.fillStyle = "#ffffff0e"; x.beginPath(); x.arc(a + 128, b + 176, 98, 0, 7); x.fill(); pict(x, q[2], a + 128, b + 176, 86, q[1]); lamp(q[0], a + 128, b + 364, 62, q[1], 198); x.fillStyle = "#d9b478"; x.fillRect(a + 52, b + 410, 152, 3); x.fillStyle = "#f8eedc"; x.font = "700 25px Hud, Arial, sans-serif"; x.fillText(["HANDGEMACHT", "FRISCH & BUNT", "VOM SPIESS", "STEINOFEN", "FRISCH GEROLLT", "& KUCHEN", "SAFTIG", "24 SORTEN"][n], a + 128, b + 446, 194); });
      ADS.forEach(function (q, n) { var a = T_AD[n][0], b = T_AD[n][1], k = q[2]; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip();
        var pal = [["#e8f0e8", "#8ad0c8"], ["#1a3a6a", "#5a9ad0"], ["#ffcf4a", "#ff8a3a"], ["#1a0a4a", "#ff6a4a"], ["#0a1a3a", "#2a6aa0"], ["#0a0a3a", "#3a4aff"], ["#8ad8f0", "#e8f8e0"], ["#4a2a1a", "#c08a5a"], ["#3a0a3a", "#ff4a6a"], ["#0a2a4a", "#ff9a5a"], ["#f8f0d8", "#a8d08a"], ["#8a3a2a", "#d88a5a"]][k], g = x.createLinearGradient(a, b, a + 200, b + 256); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(a, b, 512, 256);
        var dark = k === 0 || k === 6 || k === 10 || k === 2;
        if (k === 0) { x.strokeStyle = "#1a3a4a"; x.lineWidth = 7; [[330, 176], [440, 176]].forEach(function (p) { x.beginPath(); x.arc(a + p[0], b + p[1], 40, 0, 7); x.stroke(); }); x.strokeStyle = "#e84a3a"; x.lineWidth = 9; x.beginPath(); x.moveTo(a + 330, b + 176); x.lineTo(a + 364, b + 112); x.lineTo(a + 424, b + 112); x.lineTo(a + 384, b + 176); x.lineTo(a + 330, b + 176); x.moveTo(a + 440, b + 176); x.lineTo(a + 418, b + 96); x.lineTo(a + 440, b + 90); x.moveTo(a + 384, b + 176); x.lineTo(a + 358, b + 96); x.stroke(); }
        if (k === 1) { x.strokeStyle = "#ffffff60"; x.lineWidth = 2; for (i = 0; i < 70; i++) { var rx = a + r() * 512, ry = b + r() * 256; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 6, ry + 20); x.stroke(); } x.fillStyle = "#e8402e"; x.beginPath(); x.arc(a + 400, b + 150, 74, Math.PI, 0); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 6; x.beginPath(); x.moveTo(a + 400, b + 150); x.lineTo(a + 400, b + 214); x.stroke(); }
        if (k === 3 || k === 9) { x.fillStyle = "#ffd87a"; x.beginPath(); x.arc(a + 400, b + 170, 56, 0, 7); x.fill(); x.fillStyle = "#120a2a"; [[300, 60], [330, 130], [352, 40], [386, 150], [420, 60], [452, 100], [480, 40]].forEach(function (p) { x.fillRect(a + p[0], b + 256 - p[1], 24, p[1]); x.beginPath(); x.moveTo(a + p[0] - 2, b + 256 - p[1]); x.lineTo(a + p[0] + 12, b + 256 - p[1] - 46); x.lineTo(a + p[0] + 26, b + 256 - p[1]); x.fill(); }); }
        if (k === 4 || k === 8 || k === 5) for (i = 0; i < 26; i++) { x.fillStyle = ["#ffd060", "#ff5a7a", "#6ad8ff", "#fff"][i % 4]; x.globalAlpha = .8; x.beginPath(); x.arc(a + 290 + r() * 210, b + 100 + r() * 140, 3 + r() * 8, 0, 7); x.fill(); } x.globalAlpha = 1;
        if (k === 6) { x.fillStyle = "#3aa0c8"; x.fillRect(a, b + 190, 512, 66); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(a + 400, b + 80); x.lineTo(a + 400, b + 190); x.lineTo(a + 466, b + 190); x.fill(); x.fillStyle = "#e8503a"; x.fillRect(a + 350, b + 192, 120, 14); }
        if (k === 7) { x.fillStyle = "#fff4e0"; x.fillRect(a + 350, b + 120, 90, 80); x.strokeStyle = "#fff4e0"; x.lineWidth = 12; x.beginPath(); x.arc(a + 444, b + 156, 22, -1.5, 1.5); x.stroke(); }
        if (k === 10) for (i = 0; i < 12; i++) { x.fillStyle = ["#e84a3a", "#f0a030", "#6ab04a", "#f0d040"][i % 4]; x.beginPath(); x.arc(a + 320 + (i % 6) * 32, b + 170 + (i / 6 | 0) * 36, 17, 0, 7); x.fill(); }
        if (k === 11) for (j = 0; j < 8; j++) for (i = 0; i < 5; i++) { x.fillStyle = ["#a84a34", "#c0603f", "#8f3d2b"][(i * 3 + j) % 3]; x.fillRect(a + 300 + i * 46 - (j % 2) * 23, b + 100 + j * 20, 43, 17); }
        x.textAlign = "left"; x.fillStyle = dark ? "#1a2a3a" : "#fff"; x.font = "900 54px Hud, 'Arial Black', sans-serif"; x.fillText(q[0], a + 24, b + 54, 464); x.font = "700 25px Hud, Arial, sans-serif"; x.fillText(q[1], a + 26, b + 100, 340); x.textAlign = "center"; x.restore(); });
      x.fillStyle = "#fff"; x.fillRect(2040, 2040, 8, 8);
    });
  }

  /* ---------- Zerstörbare Kleinteile ---------- */
  function prop(i, bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    if (i === 0) return bike(bx, tint, merge, 0xc8342c);
    if (i === 1) return merge([bx(1.15, .62, .62, 0, .33, 0, 0x7a4a2c), bx(1.22, .08, .7, 0, .64, 0, 0x5a3420), tint(new T.IcosahedronGeometry(.34, 0).translate(-.32, .86, 0), 0x4a8a34), tint(new T.IcosahedronGeometry(.36, 0).translate(.1, .92, .05), 0x5a9a3a), tint(new T.IcosahedronGeometry(.3, 0).translate(.42, .84, -.04), 0x3f7a2e), bx(.16, .16, .16, -.3, 1.16, .1, 0xe83a3a), bx(.16, .16, .16, .08, 1.22, .14, 0xffd040), bx(.16, .16, .16, .4, 1.1, .1, 0xf07ab0), bx(.14, .14, .14, -.08, 1.12, .28, 0xffffff)]);
    if (i === 2) return merge([bx(.82, .42, .6, -.26, .21, 0, 0xb07a44), bx(.82, .42, .6, .5, .21, .12, 0x9a6638), bx(.8, .42, .6, .08, .64, .04, 0xc08a50), bx(.7, .12, .5, -.26, .43, 0, 0xd8412f), bx(.7, .12, .5, .08, .87, .04, 0x7ab03a)]);
    return merge([cyl(.13, .16, 1.0, 8, 0x2a2c30, 0, .5, 0), cyl(.15, .15, .10, 8, 0xf4efe2, 0, .82, 0), cyl(.15, .15, .08, 8, 0xc8342c, 0, .70, 0), cyl(.10, .14, .14, 8, 0x2a2c30, 0, 1.06, 0)]);
  }
  function bike(bx, tint, merge, col) { /* Leeze */
    var g = [], tube = function (a, b, r, c) { var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), L = A.distanceTo(B), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()), h = new T.CylinderGeometry(r, r, L, 3, 1, true); h.applyQuaternion(q); h.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.push(tint(h, c)); };
    [-.54, .54].forEach(function (z) { g.push(tint(new T.TorusGeometry(.34, .036, 3, 12).rotateY(Math.PI / 2).translate(0, .36, z), 0x1a1a1c)); for (var e = 0; e < 3; e++) { var a = e * 1.047; tube([0, .36 + Math.sin(a) * .32, z + Math.cos(a) * .32], [0, .36 - Math.sin(a) * .32, z - Math.cos(a) * .32], .009, 0xb8bcc0); } });
    tube([0, .36, -.54], [0, .40, -.04], .025, col); tube([0, .40, -.04], [0, .86, -.20], .028, col); tube([0, .40, -.04], [0, .84, .38], .032, col); tube([0, .80, -.18], [0, .90, .36], .028, col); tube([0, .36, -.54], [0, .80, -.18], .02, col); tube([0, .36, .54], [0, 1.02, .34], .028, 0xc0c4c8); tube([-.28, 1.06, .26], [.28, 1.06, .26], .022, 0xc0c4c8);
    g.push(bx(.16, .07, .28, 0, .93, -.22, 0x2a1a12), bx(.34, .24, .28, 0, .92, .56, 0x9a7444), bx(.05, .05, .05, 0, .68, -.60, 0xff3020)); return merge(g).rotateZ(.10);
  }
  /* 8 Tisch mit Stühlen, 9 Kreideaufsteller, 10 Bauzaun, 11 Biergarnitur, 12 zweites Rad, 13 Strohballen */
  function extra(bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    function chair(x, r) { var w = 0xb8834a, m = 0x2c2c2e, c = [bx(.44, .05, .44, 0, .46, 0, w), bx(.44, .12, .04, 0, .86, -.2, w), bx(.44, .1, .04, 0, .68, -.2, w), bx(.04, .92, .04, -.2, .46, -.2, m), bx(.04, .92, .04, .2, .46, -.2, m), bx(.04, .46, .04, -.2, .23, .2, m), bx(.04, .46, .04, .2, .23, .2, m)]; return merge(c).rotateY(r).translate(x, 0, 0); }
    var mesh = []; for (var e = 0; e < 11; e++) mesh.push(bx(.03, 1.7, .03, -1.5 + e * .3, 1.05, 0, 0xc8ccd0)); for (e = 0; e < 5; e++) mesh.push(bx(3.2, .03, .03, 0, .3 + e * .42, 0, 0xc8ccd0)); mesh.push(bx(.07, 2, .07, -1.62, 1, 0, 0xd8dce0), bx(.07, 2, .07, 1.62, 1, 0, 0xd8dce0), bx(.5, .16, .24, -1.6, .08, 0, 0x8a8a88), bx(.5, .16, .24, 1.6, .08, 0, 0x8a8a88), bx(1.3, .44, .05, 0, 1.3, .03, 0xf0ece0), bx(1.3, .14, .06, 0, 1.3, .035, 0xc8342c));
    return [
      merge([cyl(.46, .46, .05, 12, 0xc89458, 0, .76, 0), cyl(.04, .04, .76, 6, 0x2c2c2e, 0, .38, 0), cyl(.26, .28, .05, 8, 0x2c2c2e, 0, .03, 0), cyl(.05, .06, .16, 6, 0xffd880, .1, .87, .05), cyl(.045, .04, .13, 6, 0xf0f0ea, -.14, .85, -.1), chair(-.86, 1.57), chair(.86, -1.57)]),
      merge([bx(.74, 1.08, .05, 0, .60, -.18, 0x5a3a20, .16), bx(.74, 1.08, .05, 0, .60, .18, 0x5a3a20, -.16), bx(.62, .88, .06, 0, .64, -.19, 0x1e2422), bx(.62, .88, .06, 0, .64, .19, 0x1e2422), bx(.44, .06, .07, 0, .92, .195, 0xf0ece0), bx(.36, .05, .07, 0, .78, .195, 0xffd060), bx(.40, .05, .07, 0, .66, .195, 0xf0ece0), bx(.44, .06, .07, 0, .92, -.195, 0xf0ece0), bx(.36, .05, .07, 0, .78, -.195, 0xffd060)]),
      merge(mesh),
      merge([bx(2.2, .06, .5, 0, .76, 0, 0xe0a040), bx(2.2, .05, .26, 0, .46, -.62, 0xe0a040), bx(2.2, .05, .26, 0, .46, .62, 0xe0a040), bx(.06, .74, .44, -.9, .37, 0, 0x3a6a3a), bx(.06, .74, .44, .9, .37, 0, 0x3a6a3a), bx(.06, .44, .22, -.9, .22, -.62, 0x3a6a3a), bx(.06, .44, .22, .9, .22, -.62, 0x3a6a3a), bx(.06, .44, .22, -.9, .22, .62, 0x3a6a3a), bx(.06, .44, .22, .9, .22, .62, 0x3a6a3a), cyl(.06, .06, .2, 8, 0xffd060, -.5, .89, .08), cyl(.06, .06, .2, 8, 0xffd060, .3, .89, -.1), cyl(.06, .06, .06, 8, 0xffffff, .3, 1.01, -.1)]),
      bike(bx, tint, merge, 0x2a6ab8),
      merge([bx(1.1, .62, .7, 0, .31, 0, 0xd8b050), bx(1.12, .05, .72, 0, .2, 0, 0x9a7430), bx(1.12, .05, .72, 0, .44, 0, 0x9a7430)])
    ].concat(marketGoods(bx, tint, merge, cyl));
  }
  /* Marktplatz: 14 Stehlampe mit leuchtendem Schirm, 15 Parkbank, 16 Obstwagen, 17 Blumenstand, 18 Stehtisch auf Weinfass, 19 Lampionständer, 20 Obstkisten */
  function marketGoods(bx, tint, merge, cyl) {
    function ball(r, x, y, z, c) { return tint(new T.IcosahedronGeometry(r, 0).translate(x, y, z), c); }
    function wheel(x, z) { return tint(new T.CylinderGeometry(.36, .36, .07, 10).rotateX(Math.PI / 2).translate(x, .36, z), 0x4a2c18); }
    function lampion(x, c, hot, low) { return [[.10, .22, 2.17, low], [.22, .29, 2.05, c], [.29, .29, 1.93, hot], [.29, .22, 1.81, c], [.22, .10, 1.69, low]].map(function (r) { return cyl(r[0], r[1], .12, 12, r[3], x, r[2], 0); }).concat(cyl(.02, .02, .22, 4, 0xffd45a, x, 1.54, 0)); }
    var g, e, cart = [], stand = [], bench = [], fruit = [0xe8352a, 0xff8a1e, 0x9ccc34, 0xffd03a, 0x8a3a9a];
    for (e = 0; e < 3; e++) bench.push(bx(1.9, .05, .13, 0, .46, -.16 + e * .16, 0xa8662e), bx(1.9, .13, .05, 0, .62 + e * .17, -.27 - e * .03, 0xb87434));
    [-.78, .78].forEach(function (x) { bench.push(bx(.07, .46, .46, x, .23, 0, 0x24282c), bx(.07, .62, .07, x, .74, -.31, 0x24282c), bx(.06, .06, .5, x, .70, 0, 0x24282c)); });
    cart.push(bx(2.3, .12, 1.15, 0, .74, 0, 0x8a5426), bx(2.36, .2, .06, 0, .86, .58, 0x2f7a46), bx(2.36, .2, .06, 0, .86, -.58, 0x2f7a46), wheel(-.7, .62), wheel(-.7, -.62), wheel(.7, .62), wheel(.7, -.62), bx(.06, .06, .9, 1.4, .8, 0, 0x5a3420), bx(.4, .05, .05, 1.25, .8, .3, 0x5a3420), bx(.4, .05, .05, 1.25, .8, -.3, 0x5a3420));
    [[-1.08, .52], [1.08, .52], [-1.08, -.52], [1.08, -.52]].forEach(function (p) { cart.push(bx(.06, 1.35, .06, p[0], 1.45, p[1], 0xe8dcc0)); });
    for (e = 0; e < 8; e++) cart.push(bx(.31, .05, 1.5, -1.085 + e * .31, 2.16, 0, e % 2 ? 0xf6f0e0 : 0xd8322a), bx(.31, .2, .04, -1.085 + e * .31, 2.06, .76, e % 2 ? 0xf6f0e0 : 0xd8322a), bx(.31, .2, .04, -1.085 + e * .31, 2.06, -.76, e % 2 ? 0xf6f0e0 : 0xd8322a));
    for (e = 0; e < 15; e++) cart.push(ball(.17, -.9 + (e % 5) * .45, .92 + (e % 3 === 1 ? .1 : 0), -.34 + Math.floor(e / 5) * .34, fruit[e % 5]));
    cart.push(bx(.16, .16, .16, 0, 1.94, 0, 0xfff0b0));
    [[-.6, .30, 0], [.05, .30, 0], [.62, .30, 0], [-.3, .62, -.3], [.36, .62, -.3]].forEach(function (p, n) { var c = [0xf05a9a, 0xffd23c, 0xffffff, 0xe83a3a, 0xa86af0][n]; stand.push(cyl(.2, .15, .34, 7, 0x8a9298, p[0], p[1] - .13, p[2]), ball(.25, p[0], p[1] + .16, p[2], 0x3f8a36)); for (var i = 0; i < 4; i++) stand.push(bx(.13, .13, .13, p[0] + .15 * Math.cos(i * 1.6), p[1] + .34, p[2] + .15 * Math.sin(i * 1.6), c)); });
    stand.push(bx(1.7, .06, .4, 0, .42, -.32, 0x8a5426));
    var crates = [[-.36, .17, .1], [.4, .17, -.05], [0, .51, 0]]; g = []; crates.forEach(function (p, n) { g.push(bx(.72, .32, .52, p[0], p[1], p[2], [0xc08a4a, 0xb07a3e, 0xcc9654][n])); for (var i = 0; i < 6; i++) g.push(ball(.12, p[0] - .22 + (i % 3) * .22, p[1] + .2, p[2] - .11 + (i > 2 ? .22 : 0), fruit[(n * 2 + 1) % 5])); });
    return [
      merge([cyl(.05, .05, 1.75, 6, 0x15181c, 0, .9, 0), cyl(.24, .3, .08, 10, 0x15181c, 0, .04, 0), cyl(.2, .46, .5, 12, 0xffb45a, 0, 1.95, 0), cyl(.465, .465, .05, 12, 0xffe6b0, 0, 1.71, 0), cyl(.205, .205, .04, 12, 0xffe6b0, 0, 2.2, 0)]),
      merge(bench), merge(cart), merge(stand),
      merge([cyl(.30, .30, .22, 10, 0x8a5226, 0, .12, 0), cyl(.36, .36, .44, 10, 0xa0622e, 0, .44, 0), cyl(.30, .30, .22, 10, 0x8a5226, 0, .76, 0), cyl(.375, .375, .05, 10, 0x3a3e42, 0, .27, 0), cyl(.375, .375, .05, 10, 0x3a3e42, 0, .62, 0), cyl(.5, .5, .05, 12, 0xd09a58, 0, .9, 0), cyl(.05, .05, .2, 6, 0x9a1a34, .16, 1.02, 0), cyl(.05, .05, .2, 6, 0xffd060, -.14, 1.02, .1), cyl(.07, .07, .1, 6, 0xffe890, 0, .97, -.2)]),
      merge([cyl(.045, .045, 2.3, 6, 0x15181c, 0, 1.15, 0), cyl(.26, .3, .08, 10, 0x15181c, 0, .04, 0), bx(1.3, .05, .05, 0, 2.28, 0, 0x15181c), ball(.09, 0, 2.36, 0, 0xffe6b0)].concat(lampion(-.56, 0xff4a36, 0xffa070, 0xb02418), lampion(.56, 0x3aa8ff, 0xa8e4ff, 0x1c5cb0))),
      merge(g)
    ];
  }
  /* Lampenschirme und Lampions leuchten selbst, abends kräftiger (siehe apply) */
  var lampGlow = null, wareM = null, wareGlow = { value: 0 };
  function propMat(kind) {
    if (kind !== 14 && kind !== 19) { /* alles andere: nachts warm angeleuchtet, damit man es im Dunkeln gut sieht */
      if (!wareM || kind === 0) { wareM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .68, emissive: 0x261a0c, emissiveIntensity: .32 }); wareM.onBeforeCompile = function (s) { s.uniforms.wareGlow = wareGlow; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float wareGlow;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vec3(1.,.80,.56)*wareGlow;"); }; wareM.customProgramCacheKey = function () { return "muensterWare"; }; }
      return wareM;
    }
    if (!lampGlow || kind === 14) lampGlow = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.5, 1.5, 1.5) }); return lampGlow;
  }

  function parasols(k, put, open, split, o) {
    var i, j, n = 0, R = rng(909), N = k.N;
    function road(kind, i, d, r, c, mat, turn) { i = ((i % N) + N) % N; if (split(i) || o.inTun(i) || open(i, d > 0 ? 1 : -1) || open((i + 4) % N, d > 0 ? 1 : -1)) return; var p = o.at(k, i, d, .02); o.add(kind, p[0], p[1], p[2], k.P[i].h + (turn || 0), r, c, mat); }
    function lane(sc, kind, j, d, r, c, mat, turn) { if (j < 0 || j > sc.N) return; var p = o.scAt(sc, j, d, .04); o.add(kind, p[0], p[1], p[2], sc.P[j].h + (turn || 0), r, c, mat); }
    function each(a, b, step, fn) { a = k.at(a); b = k.at(b); for (var i = a, n = 0; i !== b && n < 900; i = (i + 1) % N, n++) if (n % step === 0) fn(i, n / step, k.P[i]); }
    var wood = 0xb8834a, red = 0xc8342c, blue = 0x2a6ab8;
    /* Lokale: Tische, Räder, Aufsteller und Schirme auf beiden Seiten */
    [[2.02, 2.96], [20.32, 20.5], [20.62, 20.86]].forEach(function (z) { each(z[0], z[1], 5, function (i, n, q) { var s = n % 2 ? 1 : -1, d = s * (q.hw + 1.5), e = n % 6; if (e === 5) { if (!split(i) && !open(i, s)) put(i, d, 6); } else road([8, 0, 8, 9, 12][e], i, d, 1, [wood, red, wood, 0x5a3a20, blue][e], e === 1 || e === 4 ? "metal" : "wood", e === 1 || e === 4 ? R() * .5 : R() * 3); }); });
    /* Hafenpromenade: Biergarnituren */
    each(20.32, 20.86, 6, function (i, n, q) { road(11, i, -(q.hw + 1.7), 1.2, 0xe0a040, "wood", 1.57 + R() * .3); });
    /* Aasee: Räder am Geländer, Strohballen vor der Kurve */
    each(6.4, 8.9, 7, function (i, n, q) { road(n % 3 ? 0 : 12, i, (n % 2 ? 1 : -1) * (q.hw + 1.6), .9, n % 3 ? red : blue, "metal", R() * .8); });
    /* Domplatz: Straßencafés und Wochenmarkt mitten auf dem Platz. Zum Drüberbrettern: nur zwei Fahrspuren (|d| 2,5 bis 6,5) bleiben frei */
    each(14.42, 14.93, 2, function (i, n, q) {
      if (q.hw < 17) return; var e, w = q.hw - 1.6;
      if (n % 4 === 0) { road([8, 11, 2][(n >> 2) % 3], i, (n % 8 ? -.4 : .4), 1.1, [wood, 0xe0a040, 0xb07a44][(n >> 2) % 3], "wood", n % 3 ? 0 : 1.57); }
      [-1, 1].forEach(function (s) { for (e = 0; e < 3; e++) { var d = s * (8.4 + e * 4.1 + (n % 2) * 1.5 + R() * .8); if (Math.abs(d) > w) continue; if (n % 4 === 1 && e === 1) { put(i, d, 6); continue; } if (n % 10 === 4 && e === 2) { put(i, d, 7); continue; } var kd = [8, 8, 11, 2, 8, 9, 1][(n * 3 + e * 2 + (s > 0 ? 1 : 0)) % 7]; road(kd, i, d, 1.05, { 8: wood, 11: 0xe0a040, 2: 0xb07a44, 9: 0x5a3a20, 1: 0x7a4a2c }[kd], "wood", R() * 3); } });
    });
    /* Marktplatz, zweite Lage: Lampen, Bänke, Obstwagen, Blumen, Weinfässer und Kisten auf der ganzen Fläche. Frei bleiben nur die beiden Fahrspuren der Gegner. */
    (function market() {
      var used = [], Z = rng(1229), a = k.at(PLAZA[0]), b = k.at(PLAZA[1]);
      var SIZE = { 6: 1.9, 7: 1.8, 14: .5, 15: 1.05, 16: 1.5, 17: 1, 18: .6, 19: .8, 20: .85 }, COL = { 14: 0xffc060, 15: 0xb87434, 16: 0xd8322a, 17: 0x3f8a36, 18: 0xa0622e, 19: 0xff6a4a, 20: 0xc08a4a }, MAT = { 14: "sign", 19: "glass" };
      o.each(function (p) { used.push([p.x, p.z, p.kind === 7 ? 1.7 : p.kind === 6 ? 1.6 : p.kind === 11 ? 1.2 : 1]); });
      function spot(i, d, kind, turn) {
        i = ((i % N) + N) % N; var q = k.P[i], r = SIZE[kind], e = Math.abs(d); if (q.hw < 14 || e > q.hw - .5 - r || e + r > 2.35 && e - r < 6.35) return false;
        var x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; for (var n = 0; n < used.length; n++) { var u = used[n], dx = u[0] - x, dz = u[1] - z, m = u[2] + r + .35; if (dx * dx + dz * dz < m * m) return false; }
        used.push([x, z, r]); if (kind < 8) put(i, d, kind); else road(kind, i, d, kind === 16 ? 1.35 : kind === 15 ? 1.05 : .85, COL[kind], MAT[kind] || "wood", turn); return true;
      }
      var len = b >= a ? b - a : b + N - a, e, s;
      /* Lichterreihen links und rechts der Fahrspuren, abwechselnd Lampenschirm und Lampions */
      for (e = 1; e < len; e += 4) [-1, 1].forEach(function (s) { spot(a + e, s * 7.3, (e >> 2) % 2 ? 19 : 14, 0) || spot(a + e + 1, s * 7.6, 14, 0); });
      for (e = 3; e < len; e += 5) spot(a + e, 0, [20, 18, 15, 17][(e / 5 | 0) % 4], (e / 5 | 0) % 4 === 2 ? 1.57 : Z() * .5);
      /* Marktstände in losen Reihen: große Teile zuerst, danach die Lücken füllen */
      [[16, 11, 7, 3.4], [15, 9.4, 6, 0], [17, 14, 6, 1.7], [16, 17.4, 9, 5], [15, 18.6, 7, 3], [6, 12.6, 11, 6]].forEach(function (g) { for (e = g[3] | 0; e < len; e += g[2]) [-1, 1].forEach(function (s) { for (var n = 0; n < 5; n++) if (spot(a + e + (s > 0 ? 2 : 0) + n, s * (g[1] + (Z() - .5) * 2.2), g[0], g[0] === 15 ? (Z() < .5 ? 1.57 : -1.57) + (Z() - .5) * .5 : Z() * 3)) break; }); });
      for (e = 0; e < 420; e++) spot(a + Math.floor(Z() * len), (Z() < .5 ? -1 : 1) * (7.2 + Z() * 13.6), [20, 18, 14, 17, 20, 15, 18][e % 7], Z() * 3);
    })();
    /* Prinzipalmarkt: Cafétische und Räder vor den Bogengängen */
    each(16.25, 17.86, 4, function (i, n, q) { var s = n % 2 ? 1 : -1, e = n % 5; road([8, 12, 8, 0, 1][e], i, s * (q.hw + 1.25), 1, [wood, blue, wood, red, 0x7a4a2c][e], e === 1 || e === 3 ? "metal" : "wood", e === 1 || e === 3 ? s * .3 : e === 4 ? 1.57 : R() * 3); });
    /* Landstraße: Strohballen und Milchkannen am Rand */
    each(22.6, 26.6, 23, function (i, n, q) { road(n % 3 ? 13 : 2, i, (n % 2 ? 1 : -1) * (q.hw + 1.3), 1.05, n % 3 ? 0xd8b050 : 0xb07a44, n % 3 ? "cardboard" : "wood", R()); });
    each(9.62, 9.98, 4, function (i, n, q) { road([2, 11, 9, 1][n % 4], i, (n % 2 ? 1 : -1) * (q.hw + 1.2), 1, [0xb07a44, 0xe0a040, 0x5a3a20, 0x7a4a2c][n % 4], "wood", R()); });
    /* Gasse und Tiefstraße: dichte Folge am Rand, die Mitte bleibt frei */
    each(15.48, 15.69, 4, function (i, n, q) { road([2, 0, 9, 12][n % 4], i, (n % 2 ? 1 : -1) * (q.hw - .3), .85, [0xb07a44, red, 0x5a3a20, blue][n % 4], n % 2 ? "metal" : "wood", 0); });
    each(18.45, 18.78, 4, function (i, n, q) { road([0, 2, 12, 9][n % 4], i, (n % 2 ? 1 : -1) * (q.hw - .3), .85, [red, 0xb07a44, blue, 0x5a3a20][n % 4], n % 2 ? "wood" : "metal", 0); });
    each(19.02, 19.2, 9, function (i, n, q) { road(1, i, (n % 2 ? 1 : -1) * (q.hw - .2), .8, 0x7a4a2c, "wood", 1.57); });
    /* Kurvenaußenseiten: Räderreihen, Kisten, Strohballen, Bauzäune */
    [4.95, 5.12, 6.95, 7.92, 8.1, 8.9, 9.97, 10.08, 16.02, 17.98, 18.12, 18.96, 19.9, 20.02, 20.14, 20.95, 21.05, 22.02, 23.0, 25.02, 26.0, 26.98].forEach(function (v, e) { i = k.at(v); for (j = 0; j < 6; j++) { var q = k.P[(i + j * 2) % N], s = q.k > 0 ? -1 : 1, d = [13, 0, 2, 13, 10, 12][(j + e) % 6]; road(d, i + j * 2, s * (q.hw + 1.3), d === 10 ? 1.5 : 1, [0xd8b050, red, 0xb07a44, 0xd8b050, 0xc8ccd0, blue][(j + e) % 6], ["cardboard", "metal", "wood", "cardboard", "metal", "metal"][(j + e) % 6], d === 10 ? 1.57 : R() * .6); } });
    /* Abkürzungen */
    function front(sc, j) { [-3.7, 0, 3.7].forEach(function (d) { lane(sc, 10, j, d, 1.8, 0xc8ccd0, "metal", 0); }); }
    o.cuts.forEach(function (sc, c) {
      var a = Math.max(23, sc.inInner.cut + 5), b = Math.min(sc.N - 20, sc.outInner.cut - 5);
      if (c === 0) { for (j = a; j < b; j += 6) lane(sc, [13, 0, 11, 12][(j / 6 | 0) % 4], j, (j / 6 | 0) % 2 ? 4.4 : -4.4, 1.05, 0xd8b050, (j / 6 | 0) % 2 ? "metal" : "cardboard", R() * 2); }
      if (c === 1) { front(sc, a); for (j = a + 5; j < b; j += 4) lane(sc, [8, 0, 9, 1][(j / 4 | 0) % 4], j, (j / 4 | 0) % 2 ? 4.3 : -4.3, 1, wood, (j / 4 | 0) % 2 ? "metal" : "wood", R() * 2); }
      if (c === 2) { for (j = a; j < b; j += 6) lane(sc, [13, 11, 13, 2][(j / 6 | 0) % 4], j, (j / 6 | 0) % 2 ? 4.4 : -4.4, 1.15, [0xd8b050, 0xe0a040, 0xd8b050, 0xb07a44][(j / 6 | 0) % 4], (j / 6 | 0) % 2 ? "wood" : "cardboard", R() * 2); }
      if (c === 3) { front(sc, a + 2); for (j = a + 8; j < b; j += 6) lane(sc, [13, 13, 2][(j / 6 | 0) % 3], j, (j / 6 | 0) % 2 ? 4.5 : -4.5, 1.1, [0xd8b050, 0xd8b050, 0xb07a44][(j / 6 | 0) % 3], ["cardboard", "cardboard", "wood"][(j / 6 | 0) % 3], R() * 2); }
    });
  }

  /* ================= Aufbau der Kulisse ================= */
  function scenery(c) {
    var k = c.k, P = k.P, N = k.N, hgt = c.hgt, R = rng(4711), i, j, s, q, n, cv = c.cv, cuts = c.cuts, MOB = small();
    function V(v) { return k.at(v); }
    function P_(i) { return P[((i % N) + N) % N]; }
    function span(a, b) { a = V(a); b = V(b); return b >= a ? b - a : b + N - a; }
    var townM = facadeMaterial(), FU = townM.userData.U, plainM = new T.MeshLambertMaterial({ vertexColors: true }), BX = new T.BoxGeometry(1, 1, 1);
    var sheet = c.tex(signSheet(cv), 1, 1), glowM = new T.MeshBasicMaterial({ map: sheet, vertexColors: true }), dim = [], lampMs = [], lampless = []; sheet.anisotropy = 8;
    /* freier Platz: kein Fahrbahnrand, keine Abkürzung näher als r */
    function clear(x, z, r, own) {
      for (var i = 0; i < N; i += 2) { var q = P[i], dx = q.p.x - x, dz = q.p.z - z, w = q.wall + r; if (dx * dx + dz * dz < w * w) return false; }
      for (var a = 0; a < cuts.length; a++) for (i = 0; i <= cuts[a].N; i += 2) { q = cuts[a].P[i].p; dx = q.x - x; dz = q.z - z; w = 7.8 + (own === a ? Math.min(r, .6) : r); if (dx * dx + dz * dz < w * w) return false; }
      return true;
    }
    function rib(i0, i1, fn, mat, vs) { /* Band entlang der Strecke: fn → [[Abstand, absolute Höhe, u], …] */
      var pos = [], uv = [], idx = [], m = 0; for (var i = i0; i <= i1; i++) { var q = P_(i), a = fn(q, i); m = a.length; a.forEach(function (e) { pos.push(q.p.x + q.r.x * e[0], e[1], q.p.z + q.r.z * e[0]); uv.push(e[2], i * k.dl / (vs || 8)); }); }
      for (i = 0; i < i1 - i0; i++) for (var j = 0; j + 1 < m; j++) { var o = i * m + j; idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); } return c.add(c.geo(pos, uv, idx), mat);
    }
    var chunks = Object.create(null), taken = [];
    function chunk(x, z) { var id = Math.floor(x / 330) + ":" + Math.floor(z / 330); return chunks[id] || (chunks[id] = { b: new Town(), g: new Glow() }); }
    function free(x, z, r, gap) { for (var i = 0; i < taken.length; i++) { var o = taken[i], e = o[2] + r + (gap || 0), dx = o[0] - x, dz = o[1] - z; if (dx * dx + dz * dz < e * e) return false; } return true; }
    function place(x, z, r, gap) { if (!free(x, z, r, gap)) return false; taken.push([x, z, r]); return true; }
    function reserve(x0, z0, x1, z1, r) { var L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.ceil(L / r)); for (var e = 0; e <= m; e++) taken.push([lerp(x0, x1, e / m), lerp(z0, z1, e / m), r]); }
    var kinoBikes = [], beacons = [], halos = { warm: [], white: [], blue: [], fire: [] }, people = [], sitters = [];
    var BK = !!c.back, DR = BK ? 1 : -1; /* Rückwärts zeigen Schilder zur anderen Seite */
    function along(i, d, y) { q = P_(i); return frame(q.p.x + q.r.x * (d || 0), y == null ? q.p.y : y, q.p.z + q.r.z * (d || 0), DR * q.t.x, DR * q.t.z); } /* z zum Fahrer hin */
    function sideF(i, s, off, y) { /* Blick von der Straße auf eine Fassade am Rand */ var q = P_(i), d = s * (q.wall + off), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; return frame(x, y == null ? Math.max(hgt(x, z), q.p.y - .6) : y, z, -q.r.x * s, -q.r.z * s); }
    function own() { return { b: new Town(), g: new Glow() }; }
    /* Kleinteile stehen am Ende des Indexpuffers. Entfernungswechsel ändern nur
       den Zeichenbereich. Silhouetten und die Zahl der Zeichenaufrufe bleiben gleich. */
    var detailRanges=[], smallSigns=[];
    function nearDetail(builder,first) {
      var tail=builder.detail || (builder.detail=[]), f=builder.f;
      for(var j=first;j<f.length;j++) tail.push(f[j]);
      f.length=first;
    }
    function facadeMesh(builder,material) {
      var base=builder.f.length;
      if(!builder.detail){
        var simple=builder.mesh(material);
        if(simple)simple.userData.msFacade=true;
        return simple;
      }
      builder.f=builder.f.concat(builder.detail); builder.detail=null;
      var mesh=builder.mesh(material), geo=mesh.geometry, sphere=geo.boundingSphere;
      mesh.userData.msFacade=true;
      mesh.userData.msBase=base;
      if(!sphere) { geo.computeBoundingSphere(); sphere=geo.boundingSphere; }
      var limit=sphere.radius+(MOB?155:210);
      detailRanges.push({geo:geo,center:sphere.center,radius:sphere.radius,range:limit-sphere.radius,base:base,full:geo.index.count});
      return mesh;
    }
    c.ticks.push(function(t,camera){
      if(!camera) return;
      var p=camera.position,j,item,load=c.group.userData.msLoad||0;
      const detail=load>=5?.54:load>=2?.75:1;
      for(j=0;j<detailRanges.length;j++) {
        item=detailRanges[j];
        const limit=item.radius+item.range*detail;
        item.geo.setDrawRange(0,item.center.distanceToSquared(p)<limit*limit?item.full:item.base);
      }
      for(j=0;j<smallSigns.length;j++) {
        item=smallSigns[j]; item.mesh.visible=item.mesh.position.distanceToSquared(p)<item.limit*detail;
      }
    });
    function done(o, name, noCast) { var m = facadeMesh(o.b,townM), g = facadeMesh(o.g,glowM); if (m) { m.name = name; m.userData.cast = !noCast; c.group.add(m); } if (g) { g.name = name + " Licht"; c.group.add(g); } }
    /* Alle Schilder teilen sich einen gemeinsamen Atlas (spart ~45 Draw-Calls und Texturen) */
    var labelItems = [];
    function label(txt, p, ry, w, h, col, bg, font) {
      labelItems.push({ txt: txt, p: p, ry: ry, w: w, h: h, col: col, bg: bg || "", font: font || "900 " });
    }
    function flushLabels() {
      if (!labelItems.length) return;
      var uniq = [], keyMap = Object.create(null);
      labelItems.forEach(function (it) {
        var k2 = it.txt + "|" + it.col + "|" + it.bg + "|" + it.font + "|" + (it.w / it.h).toFixed(1);
        if (keyMap[k2] == null) { keyMap[k2] = uniq.length; uniq.push(it); }
        it.slot = keyMap[k2];
      });
      /* Breite Schilder belegen mehrere Felder nebeneinander, damit die Schrift scharf und unverzerrt bleibt. */
      var cols = 4, cw = MOB ? 256 : 512, ch = MOB ? 96 : 160, cell = cw / ch, cx0 = 0, cy0 = 0;
      uniq.forEach(function (it) {
        var n = Math.max(1, Math.min(cols, Math.round(it.w / it.h / cell)));
        if (cx0 + n > cols) { cx0 = 0; cy0++; }
        it.cx = cx0; it.cy = cy0; it.span = n; cx0 += n;
      });
      var rows = cy0 + 1;
      var AW = cols * cw, AH = rows * ch;
      var at = c.tex(cv(AW, AH, function (x) {
        x.clearRect(0, 0, AW, AH); x.textAlign = "center"; x.textBaseline = "middle";
        uniq.forEach(function (it, idx) {
          var ox = it.cx * cw, oy = it.cy * ch, pad = 6, bw = it.span * cw, sx = bw / ch / (it.w / it.h);
          x.save(); x.beginPath(); x.rect(ox + 2, oy + 2, bw - 4, ch - 4); x.clip();
          if (it.bg) { x.fillStyle = it.bg; x.fillRect(ox + 2, oy + 2, bw - 4, ch - 4); }
          var fs = Math.round((ch - pad * 2) * .64);
          x.font = it.font + fs + "px Hud, 'Arial Black', sans-serif";
          if (!it.bg) { x.shadowColor = it.col; x.shadowBlur = ch * .14; }
          x.translate(ox + bw * .5, oy + ch * .53); x.scale(sx, 1); x.fillStyle = it.col; x.fillText(it.txt, 0, 0, (bw - pad * 3) / sx);
          x.restore();
        });
      }), 1, 1);
      at.anisotropy = 4;
      [false, true].forEach(function (trans) {
        var pos = [], uv = [], idx = [];
        labelItems.forEach(function (it) {
          if (Boolean(!it.bg) !== trans) return;
          var s = uniq[it.slot], cx = s.cx, cy = s.cy;
          var u0 = (cx * cw + 4) / AW, u1 = ((cx + s.span) * cw - 4) / AW;
          var v1 = 1 - (cy * ch + 4) / AH, v0 = 1 - ((cy + 1) * ch - 4) / AH;
          var ca = Math.cos(it.ry), sa = Math.sin(it.ry), hw = it.w * .5, hh = it.h * .5, o = pos.length / 3;
          pos.push(
            it.p[0] - ca * hw, it.p[1] - hh, it.p[2] + sa * hw,
            it.p[0] + ca * hw, it.p[1] - hh, it.p[2] - sa * hw,
            it.p[0] + ca * hw, it.p[1] + hh, it.p[2] - sa * hw,
            it.p[0] - ca * hw, it.p[1] + hh, it.p[2] + sa * hw
          );
          uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
          idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        });
        if (!idx.length) return;
        var mat = new T.MeshBasicMaterial({ map: at, transparent: trans, depthWrite: !trans, alphaTest: trans ? .06 : 0 });
        dim.push(mat);
        var m = c.add(c.geo(pos, uv, idx), mat);
        m.name = trans ? "Schilder Leucht" : "Schilder Atlas";
      });
    }
    function ring(g, F, y, r, h, col, b, m) { m = m || 20; for (var e = 0; e < m; e++) { var a = PI2 * e / m, d = PI2 * (e + 1) / m; g.quad(F(r * Math.sin(a), y, r * Math.cos(a)), F(r * Math.sin(d), y, r * Math.cos(d)), F(r * Math.sin(d), y + h, r * Math.cos(d)), F(r * Math.sin(a), y + h, r * Math.cos(a)), col, b); } }

    /* ================= 1 Fernsehturm und Wohnhaus am Start ================= */
    (function tower() {
      var x = 505, z = 104, o = own(), y = hgt(x, z), F0 = frame(x, y, z, 0, 1), F = function (a, b, d) { return F0(a * .86, b * .72, d * .86); }, B = o.b, G = o.g, con = [0, .21, 4, .5], col = 0xb9b4aa, e; taken.push([x, z, 17]);
      B.drum(F, 0, -4, 0, 13, 13, 9.5, 20, 0xa8a49a, [2, .31, 4]); B.drum(F, 0, 5.5, 0, 14, 14, .9, 20, 0x6a6a68); B.drum(F, 0, 6, 0, 5.8, 4.1, 86, 18, col, con); 
      /* Hauptkorb: Trichter, Fensterband, Dachkante */
      B.drum(F, 0, 88, 0, 4.2, 14.4, 6.2, 24, 0xa9a59c, [0, .2, 4, .4]); B.drum(F, 0, 94.2, 0, 14.4, 14.4, 3.2, 24, 0xcac6bc, [2, .52, 4]); B.drum(F, 0, 97.4, 0, 15, 14.6, 1, 24, 0xd2cec4); ring(G, F, 93.7, 14.5, .34, 0xffb468, .9, 24);
      [[101.5, 11.4], [107.4, 9.8], [113, 8.4], [118.4, 7.1]].forEach(function (p, n) { B.drum(F, 0, p[0] - 3, 0, 3.4, p[1], 2, 22, 0xa09c94); B.drum(F, 0, p[0] - 1, 0, p[1], p[1], 1.25, 22, 0xcfcbc1); ring(G, F, p[0] - 1.25, p[1] + .06, .22, n % 2 ? 0xc8342c : 0xffd49a, .8, 22); });
      B.drum(F, 0, 96, 0, 3.5, 2.6, 42, 14, col, [0, .2, 4]); for (e = 0; e < 7; e++) B.drum(F, 0, 138 + e * 7.4, 0, 1.5 - e * .15, 1.4 - e * .15, 7.4, 8, e % 2 ? 0xf0ece4 : 0xc8342c);
      beacons.push(F(0, 190.5, 0), F(0, 139, 3), F(0, 139, -3), F(15, 98, 0), F(-15, 98, 0), F(0, 98, 15)); for (e = 0; e < 4; e++) halos.warm.push(F(Math.sin(e * 1.57 + .7) * 9, 3, Math.cos(e * 1.57 + .7) * 9)); done(o, "Fernsehturm");
    })();
    function parked(F, x, z, ch, col, turn) { /* geparktes Auto */ var A = turn ? function (a, b, d) { return F(x + d, b, z - a); } : function (a, b, d) { return F(x + a, b, z + d); }; ch.b.box(A, 0, .28, .9, 4.2, .62, 1.8, col); ch.b.box(A, -.2, .9, .78, 2.3, .52, 1.56, 0x16181c); [-1.35, 1.35].forEach(function (e) { ch.b.box(A, e, 0, .95, .62, .6, 1.9, 0x101012); }); }
    var CARC = [0xb8bcc0, 0x24344c, 0x7a1c20, 0x2a2c30, 0xe8e6e0, 0x3a5a7a, 0x8a8c90];
    /* Links der Startgeraden, in Fahrtrichtung: Eddi K. · Nachbarhäuser · Wohnhaus · Nettchen. Danach die Querstraße. */
    function southF(x, off) { var b = 1e9, i0 = 0; for (var i = 0; i < N; i++) { var q = P[i], e = Math.abs(q.p.x - x) + (Math.abs(q.p.z) > 30 ? 1e6 : 0); if (e < b) { b = e; i0 = i; } } q = P[i0]; var z = q.p.z + q.wall + off; return frame(x, Math.max(hgt(x, z), q.p.y - .75) + .05, z, 0, -1); }
    (function home() {
      /* Klinkerbau mit Metallgeschoss, Pultdach, Durchfahrt und Balkonen. Frei gestaltet, ohne Hausnummer */
      var x = 640, F = southF(x, 12), p0 = F(0, 0, 0), z = p0[2], y = p0[1], o = own(), B = o.b, G = o.g, w = 58, d = 14, br = 0x8a4a3c, e; reserve(616, z + 7, 664, z + 7, 9);
      B.box(F, 0, -3, 0, w, 3, d, 0x4a4440); B.box(F, -6, 0, 0, w - 12, 9.6, d, br, [1, .3711, 4]); B.box(F, w / 2 - 6, 3.4, 0, 12, 6.2, d, br, [1, .3721, 4]); B.box(F, 0, 9.6, 0, w, 3.4, d, 0xb6babd, [6, .3731, 4]);
      /* Durchfahrt */ B.box(F, w / 2 - .4, 0, 0, .8, 3.4, d, br, [8, .37, 4]); B.box(F, w / 2 - 6, 0, -d + .4, 12, 3.4, .4, 0x2a2624); G.box(F, w / 2 - 6, 3.2, -3, 6, .1, .3, 0xffdca0, 1); G.box(F, w / 2 - 6, 3.2, -9, 6, .1, .3, 0xffdca0, 1);
      /* Pultdach mit Überstand */ B.quad(F(-w / 2 - 1.2, 15.2, 1.6), F(w / 2 + 1.2, 15.2, 1.6), F(w / 2 + 1.2, 13, -d - .8), F(-w / 2 - 1.2, 13, -d - .8), 0x5a5c60, 1, [10, .2, 4], [0, 0, w, d]); B.quad(F(-w / 2 - 1.2, 12.9, -d - .8), F(w / 2 + 1.2, 12.9, -d - .8), F(w / 2 + 1.2, 14.8, 1.6), F(-w / 2 - 1.2, 14.8, 1.6), 0x3a3a3c, .8); B.box(F, 0, 14.75, 1.7, w + 2.4, .5, .14, 0x2e3034); B.quad(F(-w / 2, 13, 0), F(w / 2, 13, 0), F(w / 2, 14.9, 0), F(-w / 2, 14.9, 0), 0xb6babd, 1, [10, .3, 4], [0, 0, w, 2]); B.tri(F(w / 2, 13, 0), F(w / 2, 13, -d), F(w / 2, 14.9, 0), 0xa6aaae); B.tri(F(-w / 2, 13, -d), F(-w / 2, 13, 0), F(-w / 2, 14.9, 0), 0xa6aaae);
      /* Treppenhausglas, Haustür, Balkone mit Sichtschutz */ B.box(F, -2, .2, .12, 3.6, 9, .3, 0x30343a, [3, .5511, 4]); B.box(F, -2, 2.6, 1.6, 4.6, .2, 1.6, 0x3a3c40, null, 1, { floor: true }); G.box(F, -2, 2.5, 1.2, 2.2, .06, .3, 0xffe0b0, 1); for (e = 0; e < 3; e++) { B.box(F, w / 2 + 1.4, 3.5 + e * 3.1, -2, 2.8, .22, 5, 0x8a8c90, null, 1, { floor: true }); B.box(F, w / 2 + 2.7, 3.7 + e * 3.1, -2, .1, 1.1, 5, e === 1 ? 0xb89a5c : 0x9a9ca0); }
      [-24, -19, -14, 9, 15].forEach(function (a, n) { parked(F, a, 5.4, o, CARC[n % 7]); });
      /* bemalte Schaltkästen am Gehweg */ [[-9, 0x2f7ac0], [-7.2, 0x3a94d0], [-5.6, 0xd87a3a]].forEach(function (p) { B.box(F, p[0], 0, 8.2, 1.5, 1.5, .7, p[1]); B.box(F, p[0], .1, 8.24, 1.3, .5, .05, 0xf0b040); }); G.box(F, 4, 11.1, .08, 1.2, 1.3, .04, 0xffc878, .5);
      halos.warm.push(F(-2, 2.4, 1), F(w / 2 - 6, 2.8, 0)); done(o, "Wohnhaus");
    })();

    /* ================= 2 Überführung ================= */
    var conM = KIT.pbr("beton", { color: 0x9c988e, side: T.DoubleSide }, 5, 1.6, .9), darkM = KIT.pbr("beton", { color: 0x6e6a64, side: T.DoubleSide }, 5, 1.6, .9);
    function deck(a, b, m, deep) { var h = rib(a, b, function (q) { var w = q.wall + .9, y = q.p.y; return [[-w, y - .1, 0], [-w, y - 1.0, .1], [-w + 1.6, y - (deep || 1.9), .2], [w - 1.6, y - (deep || 1.9), .8], [w, y - 1.0, .9], [w, y - .1, 1]]; }, m || conM); h.userData.cast = true; return h; }
    (function flyover() {
      var a = V(FLYOVER[0]), b = V(FLYOVER[1]), o = own(), B = o.b, G = o.g; deck(a, b);
      for (i = a; i <= b; i++) { q = P[i]; if ((i - a) % 9) continue; var dx = q.p.x - 452; if (Math.abs(dx) < 13) continue; var F = frame(q.p.x, 0, q.p.z, -q.t.x, -q.t.z), y0 = hgt(q.p.x, q.p.z) - 2; [-1, 1].forEach(function (s) { B.box(F, s * q.wall * .56, y0, .7, 1.6, q.p.y - 1.8 - y0, 1.4, 0x9a968c); }); }
      /* Widerlager neben der Querstraße, Lärmschutz aus Glas mit Pfosten */
      [-1, 1].forEach(function (s) { var X = 452 + s * 11.6; B.box(frame(X, 0, 17, 0, 1), 0, .4, 0, 3, 7.4, 36, 0x8c887e, [7, .2, 4]); });
      for (i = a - 6; i < b + 8; i += 2) [-1, 1].forEach(function (s) { q = P_(i); var F = along(i, s * (q.wall + 1.2)); B.box(F, 0, -.6, 0, .16, 3.6, .16, 0x3a4a44); });
      done(o, "Überführung");
    })();

    /* ================= 3 Kanalbrücke: zwei schlanke Stahlbögen mit Netzseilen ================= */
    (function canalBridge() {
      var a = V(CANALB[0]), b = V(CANALB[1]), m = b - a, y0 = P[a].p.y, y1 = P[b].p.y, top = 31, white = new T.MeshStandardMaterial({ color: 0xe9e9e6, roughness: .72, metalness: .03, envMapIntensity: .42 }), rope = new T.MeshLambertMaterial({ color: 0xc8ccd0 }), arcs = [], ropes = [], bulbs = [], o = own();
      deck(a, b, null, 2.4);
      function pt(s, u) { var f = a + u * m, i = Math.floor(f), t = f - i, q = P_(i), e = P_(i + 1), h = 4 * u * (1 - u), d = s * (q.wall + 2.0 - 3.2 * h), y = lerp(y0, y1, u) - 1 + top * Math.pow(h, .92); return [lerp(q.p.x + q.r.x * d, e.p.x + e.r.x * d, t), y, lerp(q.p.z + q.r.z * d, e.p.z + e.r.z * d, t)]; }
      [-1, 1].forEach(function (s) { var prev = null; for (var e = 0; e <= 34; e++) { var cur = pt(s, e / 34); if (prev) arcs.push([prev, cur, 1.25, 1.5]); if (e % 1 === 0 && e > 1 && e < 33) bulbs.push([cur[0], cur[1] - .9, cur[2]]); prev = cur; }
        for (e = 2; e < 33; e++) [-3, 3].forEach(function (k2) { var u = e / 34, w = clamp((e + k2) / 34, .03, .97), A = pt(s, u), i = Math.round(a + w * m), q = P_(i), d = s * (q.wall + 1.5); if (e % 2 === (k2 > 0 ? 0 : 1)) ropes.push([[q.p.x + q.r.x * d, q.p.y - .3, q.p.z + q.r.z * d], A, .10, .10]); }); });
      c.struts(arcs, white, BX); c.struts(ropes, rope, BX); var bm = new T.MeshBasicMaterial({ color: 0xffe2b4 }); lampMs.push([bm, 0xffe2b4, 1]); c.inst(new T.IcosahedronGeometry(.25, 0), bm, bulbs.map(function (p) { return { x: p[0], y: p[1], z: p[2] }; })); bulbs.forEach(function (p, n) { if (n % 2) halos.white.push(p); });
      [a + 2, V(1.52), V(1.66), b - 2].forEach(function (i) { q = P[i]; var F = frame(q.p.x, 0, q.p.z, -q.t.x, -q.t.z); [-1, 1].forEach(function (s) { o.b.box(F, s * (q.wall - 1.5), -4, 1, 2.4, q.p.y + 1.8, 2, 0x9a968c, [7, .3, 4]); }); });
      done(o, "Kanalbrücke");
      /* Schattenwurf der Bögen */ var sh = new Town(), F1 = frame(0, 0, 0, 0, 1); arcs.forEach(function (e) { var A = e[0], D = e[1]; sh.quad([A[0], A[1] - .8, A[2]], [D[0], D[1] - .8, D[2]], [D[0], D[1] + .8, D[2]], [A[0], A[1] + .8, A[2]], 0xffffff); }); var sm = sh.mesh(plainM); sm.userData.cast = true; sm.layers.set(1); c.group.add(sm);
    })();

    /* ================= Hausbau ================= */
    var PUTZ = [0xe6d9bc, 0xd9b48c, 0xc9cfc4, 0xe9e2d2, 0xd6a07c, 0xbfc7d2, 0xe0c894, 0xcf9c8c, 0xd9d4c8], KLINK = [0x8c5240, 0x7e4838, 0x9a5f48, 0x704238, 0xa06c52], DACH = [0x98503a, 0x8a4638, 0x6e3c34, 0x4e4c4e, 0xa05a40];
    var shopSeq = 0, upSeq = 0;
    function nextShop(awn) { var i = shopSeq++; return awn ? FOOD[i % FOOD.length] : i % SHOPS.length; }
    function sideShop(F, w, d, g0, seed, ch) {
      if (MOB && F(0, 0, 0)[2] >= -305) return;
      [-1, 1].forEach(function (s) {
        var K = function (x, y, z) { return F(s * (w / 2 + z), y, -d / 2 - x * s); };
        var a = ch, first = a.b.f.length, litFirst = a.g.f.length;
        relief(a.b, K, 0, -.8, .032, d, g0 + .8, 0x6a4839, .28);
        for (var j = -1; j <= 1; j++) {
          var x = j * d * .305;
          relief(a.b, K, x, .35, .065, d * .265, 3.38, 0x2b2530, .16);
          relief(a.g, K, x, .54, .092, d * .222, 2.88, 0xffc583, .10 + .15 * ((seed * 41 + j + 1) % 1));
          relief(a.b, K, x, .42, .12, .128, 3.16, 0x473326);
          relief(a.b, K, x, 2.56, .127, d * .23, .13, 0x473326);
          if (!MOB) a.b.box(K, x, .23, .22, d * .282, .27, .25, 0xc0ad8e);
        }
        a.b.box(K, 0, 3.88, .37, d, .32, .38, 0xcbb392);
        nearDetail(a.b, first); nearDetail(a.g, litFirst);
      });
    }
    function wallLantern(F, x, y, z, ch) {
      ch.b.box(F, x, y + .18, z + .24, .08, .08, .34, 0x202226);
      ch.b.box(F, x, y + .24, z + .38, .26, .08, .26, 0x202226);
      ch.g.box(F, x, y - .06, z + .36, .20, .30, .20, 0xffd088, 1.55);
    }
    function bladeSign(F, w, seed, ch, terrace, yBase) {
      var pick = seed * 29 % 1, B = ch.b, G = ch.g;
      if (pick < (terrace ? .36 : .24)) {
        var t = T_UP[(upSeq++) % UPRIGHT.length], X = (seed * 23 % 1 - .5) * Math.max(2, w - 3.6);
        var hh = 3.15 + (seed * 19 % 1) * .65, bw = 1.55 + (seed * 11 % 1) * .28, y = (yBase || 4.85) + (seed * 17 % 1) * 1.15;
        B.box(F, X, y + hh - .18, bw + .34, .10, .10, bw + .36, 0x1e1c20);
        B.box(F, X, y + .16, bw + .34, .10, .10, bw + .36, 0x1e1c20);
        B.box(F, X, y - .08, bw + .32, .22, hh + .16, bw + .08, 0x1b1518, null, 1, { floor: true });
        [1, -1].forEach(function (s) {
          G.quad(F(X + s * .125, y, s > 0 ? bw + .30 : .28), F(X + s * .125, y, s > 0 ? .28 : bw + .30), F(X + s * .125, y + hh, s > 0 ? .28 : bw + .30), F(X + s * .125, y + hh, s > 0 ? bw + .30 : .28), 0xfff2dc, .95, t);
        });
      } else if (terrace && pick < .68) {
        /* Schmiedeeiserner Wirtshaus-Ausleger mit warmer Laterne */
        var sx = (seed * 37 % 1 < .5 ? -1 : 1) * Math.max(1.4, w * .34), sy = (yBase || 4.7) + .35;
        B.box(F, sx, sy, 1.48, .08, .09, 1.55, 0x1e1e22);
        B.box(F, sx, sy - .38, .65, .07, .68, .07, 0x1e1e22);
        B.box(F, sx, sy - .92, 1.12, .14, .78, .92, 0x2c221e);
        B.box(F, sx, sy - .56, 1.14, .16, .08, .98, 0xd8b472);
        G.box(F, sx, sy - .48, 1.48, .24, .34, .24, 0xffd084, 1.65);
        halos.warm.push(F(sx, sy - .35, 1.55));
      }
    }
    function shopRow(F, w, H0, seed, ch, awn, opt) { /* Ladenzeile mit sauber platzierter Markise unter dem Schild, Unterlicht & Pilastern */
      var units = Math.max(1, Math.round(w / 8.2)), m, stoneC = opt && opt.stone || 0x726456, style = opt && opt.style || 0;
      var AWNC = [0x82242a, 0x1e4c3a, 0x223856, 0x2c3038, 0x9c482c, 0xb28634];
      for (m = 0; m < units; m++) {
        var a = -w / 2 + w * m / units, b = -w / 2 + w * (m + 1) / units, mid = (a + b) * .5, bw = b - a, id = nextShop(awn);
        ch.g.quad(F(a + .22, .06, .07), F(b - .22, .06, .07), F(b - .22, H0 - .04, .07), F(a + .22, H0 - .04, .07), 0xffffff, .94, T_SHOP[id]);
        ch.b.box(F, a, 0, .28, .54, H0, .36, stoneC, [7, seed + m * .07, 4, .32]);
        /* Markise sitzt sauber unterhalb der Laden-Schrift (y=2.92 statt quer im Schild) */
        if (awn && style !== 2 && ((seed * 31 + m * .37) % 1 < .68)) {
          var col = AWNC[(id + m) % AWNC.length], n = 6, y = 2.86, proj = 1.92, solid = (id + m) % 3 === 0;
          ch.b.box(F, mid, y + .06, .24, bw - .62, .16, .24, 0x242226);
          if (solid) {
            ch.b.quad(F(a + .42, y - .40, proj), F(b - .42, y - .40, proj), F(b - .42, y + .02, .14), F(a + .42, y + .02, .14), col);
            ch.b.quad(F(b - .42, y - .42, proj), F(a + .42, y - .42, proj), F(a + .42, y, .14), F(b - .42, y, .14), col, .42);
            ch.b.quad(F(a + .42, y - .64, proj), F(b - .42, y - .64, proj), F(b - .42, y - .40, proj), F(a + .42, y - .40, proj), 0xf0e4ce, .92);
          } else {
            for (var e = 0; e < n; e++) {
              var x0 = lerp(a + .42, b - .42, e / n), x1 = lerp(a + .42, b - .42, (e + 1) / n), cc = e % 2 ? 0xefe6d2 : col;
              ch.b.quad(F(x0, y - .40, proj), F(x1, y - .40, proj), F(x1, y + .02, .14), F(x0, y + .02, .14), cc);
              ch.b.quad(F(x1, y - .42, proj), F(x0, y - .42, proj), F(x0, y, .14), F(x1, y, .14), cc, .42);
              ch.b.quad(F(x0, y - .64, proj), F(x1, y - .64, proj), F(x1, y - .40, proj), F(x0, y - .40, proj), cc, .9);
            }
          }
          ch.g.box(F, mid, y - .26, 1.05, Math.max(1.2, bw - 1.8), .07, .14, 0xffd084, 1.25);
          halos.warm.push(F(mid, 2.3, 1.4));
        } else if (awn) {
          /* Schlankes Stahl-Glas-Vordach mit warmem Unterlicht als Kontrast zu Stoffmarkisen */
          ch.b.box(F, mid, 2.94, 1.42, bw - .72, .12, 1.42, 0x22262c, null, 1, { floor: true });
          ch.b.box(F, mid, 2.98, 1.46, bw - .68, .08, .08, 0xc8a468);
          ch.g.box(F, mid, 2.86, .95, Math.max(1.2, bw - 1.6), .06, .16, 0xffd490, 1.35);
          halos.warm.push(F(mid, 2.5, 1.1));
        }
        if (awn && !MOB) wallLantern(F, a + .04, 2.55, .14, ch);
      }
      ch.b.box(F, w / 2, 0, .28, .54, H0, .36, stoneC, [7, seed + .5, 4, .32]);
      ch.b.box(F, 0, H0, .42, w + .24, .38, .52, opt && opt.cornice || 0xd4c4a2, [0, 0, 4, .45], 1, { floor: true });
    }
    function dormer(F, x, y, z, ch, wc, dc) { ch.b.box(F, x, y, z, 1.7, 1.7, 1.8, wc, [1, .4, 4]); ch.b.gable(F, x, y + 1.7, z + .12, 1.9, 2.4, .8, 1, dc, [9, .3, 4], wc, [0, 0, 0], .15); }
    function balcony(F, x, y, bw, ch, stoneC) {
      var B = ch.b, first = B.f.length;
      B.box(F, x, y, 1.12, bw, .22, 1.12, stoneC || 0xd4c6a8, null, 1, { floor: true });
      [-bw * .38, bw * .38].forEach(function (u) { B.box(F, x + u, y - .38, .85, .24, .40, .82, stoneC || 0xc4b494); });
      B.box(F, x, y + 1.06, 1.10, bw, .07, .08, 0x202226);
      [-bw * .5 + .05, bw * .5 - .05].forEach(function (u) { B.box(F, x + u, y + .22, 1.10, .06, .88, 1.08, 0x202226); });
      var bars = Math.max(3, Math.round(bw / .72));
      for (var i = 0; i <= bars; i++) B.box(F, x - bw * .46 + bw * .92 * i / bars, y + .22, 1.08, .045, .86, .045, 0x202226);
      nearDetail(B, first);
    }
    /* 1. Gründerzeithaus: Putz oder Klinker, Balkone, Erker, Mansard-/Satteldach mit Gauben */
    function altbau(F, w, d, fl, seed, ch, shops, terrace) {
      var putz = seed * 13 % 1 < .60, wc = putz ? PUTZ[Math.floor(seed * 7919) % 9] : KLINK[Math.floor(seed * 7919) % 5], kd = [putz ? 6 : 1, seed, 4, terrace ? .26 : 0], fh = putz ? 3.75 : 3.15, g0 = shops ? 4.35 : 0, H = g0 + fl * fh, dc = DACH[Math.floor(seed * 3571) % 5], e, trimC = putz ? 0xe4d8be : 0xcab898;
      ch.b.box(F, 0, -4, 0, w, 4 + g0, d, shops ? 0x867662 : 0x6a5c50, shops ? [7, seed, 4, .22] : null);
      ch.b.box(F, 0, g0, 0, w, H - g0, d, wc, kd, 1, { base: -g0 });
      if (shops) { shopRow(F, w, g0, seed, ch, terrace, { stone: putz ? 0x8e7e68 : 0x62463a, cornice: trimC }); sideShop(F, w, d, g0, seed, ch); }
      /* Ecklisenen & Stockwerks-Gurtgesimse */
      [-1, 1].forEach(function (s) { ch.b.box(F, s * (w / 2 - .22), g0, .16, .42, H - g0, .24, trimC, [7, seed, 4, .2]); });
      if (fl >= 3) ch.b.box(F, 0, g0 + fh, .20, w + .16, .22, .28, trimC, [0, 0, 4, .3]);
      ch.b.box(F, 0, H, .58, w + .36, .54, d + .84, trimC, [0, 0, 4, .35], 1, { floor: true });
      if (seed * 17 % 1 < .48) {
        var ex = (seed * 53 % 1 - .5) * Math.max(1, w - 6.4);
        ch.b.box(F, ex, g0 + .4, 1.18, 3.5, fh * (fl - .55), 1.18, wc, kd, 1, { base: -g0 - .4, floor: true });
        ch.b.hip(F, ex, g0 + .4 + fh * (fl - .55), 1.18, 3.6, 1.24, .95, 1.2, .5, dc, [9, seed, 4], .16);
      } else if (terrace && fl >= 2 && w >= 10) {
        /* Schmiedeeiserne Balkone im 1. und 2. OG */
        var bx = (seed * 43 % 1 < .5 ? -.24 : .24) * w;
        balcony(F, bx, g0 + fh - .15, Math.min(4.2, w * .34), ch, trimC);
        if (fl >= 3 && !MOB) balcony(F, -bx, g0 + fh * 2 - .15, Math.min(3.6, w * .30), ch, trimC);
      }
      if (seed * 71 % 1 < .55) { ch.b.hip(F, 0, H + .54, 0, w, d, 3.6, .8, 1.5, dc, [9, seed, 4], .2); ch.b.hip(F, 0, H + 4.14, -1.5, w - 1.6, d - 3, 1.6, 3, d / 2 - 1.6, 0x4a4848, [9, seed, 4]); for (e = -1; e <= 1; e++) dormer(F, e * w * .29, H + 1.1, -.35, ch, 0xe2dac6, dc); }
      else { ch.b.gable(F, 0, H + .54, 0, w, d, d * .42, 0, dc, [9, seed, 4], wc, [putz ? 0 : 8, seed, 4], .3); for (e = -1; e <= 1; e += 2) dormer(F, e * w * .22, H + 1.2, -1.5, ch, 0xe2dac6, dc); }
      [-1, 1].forEach(function (s) { ch.b.box(F, s * (w / 2 - 1), H + 1, -d * .4, .9, 5, 1.1, 0x7a4436, [8, seed, 4]); });
      if (shops) bladeSign(F, w, seed, ch, terrace, g0 + .6);
    }
    /* 2. Westfälisches Giebel-Gasthaus: schmaler, Sandstein-Bogenportal, Treppen-/Schweifgiebel, warme Anstrahlung */
    function gastroGiebel(F, w, d, fl, seed, ch) {
      var B = ch.b, G = ch.g, brick = seed * 19 % 1 < .58, wc = brick ? KLINK[Math.floor(seed * 7919) % 5] : [0xdfd0ae, 0xd4be94, 0xe6dac0][Math.floor(seed * 31) % 3];
      var ST = 0xdecda8, g0 = 4.6, fh = 3.55, H = g0 + fl * fh, dc = DACH[Math.floor(seed * 3571) % 5], kd = [brick ? 1 : 5, seed, 4, .42], plain = [brick ? 8 : 7, seed, 4, .42];
      B.box(F, 0, -4, -.66, w, 4 + g0, d - .66, 0x7c6a56, [7, seed, 4, .36]);
      B.quad(F(-w / 2, .03, .06), F(w / 2, .03, .06), F(w / 2, .03, -.66), F(-w / 2, .03, -.66), 0x867c72);
      /* Bogen-Schaufenster & Naturstein-Pfeiler im Erdgeschoss */
      var bays = Math.max(2, Math.round(w / 4.2)), bw = w / bays, e, id = nextShop(true);
      G.quad(F(-w / 2 + .35, .1, -.58), F(w / 2 - .35, .1, -.58), F(w / 2 - .35, g0 - .4, -.58), F(-w / 2 + .35, g0 - .4, -.58), 0xffffff, .96, T_SHOP[id]);
      for (e = 0; e < bays; e++) {
        var bx = -w / 2 + bw * (e + .5);
        B.arch(F, bx, 0, .06, bw - .78, 2.75, g0, .72, ST, [7, seed, 4, .48], Math.min(1.25, (bw - .78) * .45), MOB ? 5 : 8);
        B.box(F, -w / 2 + bw * e + (e ? 0 : .2), 0, .14, e ? .78 : .40, g0, .82, ST, [7, seed, 4, .46]);
        if (!MOB) wallLantern(F, -w / 2 + bw * e + (e ? 0 : .26), 2.55, .16, ch);
      }
      B.box(F, w / 2 - .2, 0, .14, .40, g0, .82, ST, [7, seed, 4, .46]);
      halos.warm.push(F(0, 2.8, .9));
      B.box(F, 0, g0, 0, w, H - g0, d, wc, kd, 1, { base: -g0 });
      B.box(F, 0, g0, .34, w + .28, .42, .46, ST, [0, 0, 4, .65], 1, { floor: true });
      for (e = 1; e <= fl; e++) B.box(F, 0, g0 + e * fh - .14, .22, w + .18, .26, .30, ST, [0, 0, 4, .52]);
      /* Treppen- oder geschweifter Giebel */
      var gh = w * (.64 + (seed * 7 % 1) * .18), steps = 4;
      for (var g = 0; g < steps; g++) {
        var ww = w * (1 - g * .21), sh = gh / steps;
        B.box(F, 0, H + g * sh, .04, ww, sh, .78, wc, plain, 1, { base: -H });
        B.box(F, 0, H + (g + 1) * sh, .14, ww + .22, .22, .92, ST, [0, 0, 4, .65]);
      }
      B.gable(F, 0, H, -.6, w, d - .6, gh * .86, 1, dc, [9, seed, 4], wc, plain, .12);
      sideShop(F, w, d, g0, seed, ch);
      bladeSign(F, w, seed, ch, true, g0 + .5);
    }
    /* 3. Klinker- & Stahl-Loft-Brasserie: niedriger, zweigeschossiger Wintergarten & beleuchtete Dachterrasse */
    function gastroLoft(F, w, d, seed, ch) {
      var B = ch.b, G = ch.g, br = KLINK[Math.floor(seed * 4127) % 5], iron = 0x22262e, g0 = 4.35, midH = 7.6, topH = 11.4;
      B.box(F, 0, -4, 0, w, 4, d, 0x464240);
      /* Doppelgeschossige Stahl-Glas-Galerie vorn */
      B.box(F, 0, 0, 0, w, midH, d, iron, [3, seed, 4, .18]);
      shopRow(F, w, g0, seed, ch, true, { stone: iron, cornice: 0x2c3038, style: 2 });
      /* Warm leuchtende Galerie-Fenster im 1. OG über dem Laden */
      var bays = Math.max(3, Math.round(w / 3.4)), e;
      for (e = 0; e < bays; e++) {
        var bx = -w / 2 + w * (e + .5) / bays, bw = w / bays - .42;
        G.quad(F(bx - bw * .46, g0 + .45, .09), F(bx + bw * .46, g0 + .45, .09), F(bx + bw * .46, midH - .38, .09), F(bx - bw * .46, midH - .38, .09), 0xffc67a, .78);
        B.box(F, -w / 2 + w * e / bays, g0, .24, .24, midH - g0, .28, iron);
      }
      B.box(F, w / 2, g0, .24, .24, midH - g0, .28, iron);
      B.box(F, 0, midH, .38, w + .34, .34, d + .5, 0x2e323a, null, 1, { floor: true });
      /* Zurückgesetztes Klinker-Dachgeschoss + begrünte Dachterrasse mit Pergola & Lichtband */
      B.box(F, 0, midH + .34, -3.2, w - 1.2, topH - midH, d - 3.2, br, [1, seed + .2, 4, .25], 1, { base: -midH });
      B.box(F, 0, topH + .34, -3.0, w - .6, .42, d - 2.8, 0x36383e);
      /* Dachterrassen-Brüstung, Pflanzen & warme Lichter */
      B.box(F, 0, midH + .34, .22, w - .3, 1.05, .22, 0x2a2e34);
      G.box(F, 0, midH + 1.40, .24, w - .8, .09, .08, 0xffcc78, 1.45);
      B.box(F, 0, midH + .34, -.26, w - 1.2, .72, .72, 0x3a5a32);
      for (e = -1; e <= 1; e++) B.box(F, e * (w * .34), midH + .34, -.1, .16, 2.75, .16, iron);
      B.box(F, 0, midH + 3.05, -.1, w * .76, .14, .18, iron);
      halos.warm.push(F(0, midH + 2.2, -.2));
      sideShop(F, w, d, g0, seed, ch);
      bladeSign(F, w, seed, ch, true, g0 + .55);
    }
    /* 4. Terrassen-Hof / Pergola-Haus: Fassade tritt 3,4 m zurück → gemütliche Hof-Nische mit Holzpergola, Lichterketten & Bäumen */
    function gastroHof(F, w, d, fl, seed, ch) {
      var B = ch.b, G = ch.g, back = -3.4, H = 4.35 + fl * 3.35, putz = seed * 17 % 1 < .5;
      var wc = putz ? PUTZ[Math.floor(seed * 7919) % 9] : KLINK[Math.floor(seed * 7919) % 5], dc = DACH[Math.floor(seed * 3571) % 5];
      var Fb = function (x, y, z) { return F(x, y, z + back); };
      /* Zurückgesetztes Haupthaus */
      B.box(Fb, 0, -4, 0, w, 4 + 4.35, d + back, 0x726456);
      B.box(Fb, 0, 4.35, 0, w, H - 4.35, d + back, wc, [putz ? 6 : 1, seed, 4, .34], 1, { base: -4.35 });
      shopRow(Fb, w, 4.35, seed, ch, true, { stone: 0x625448, cornice: 0xdcccb0, style: 2 });
      B.box(Fb, 0, H, .48, w + .3, .46, d + back + .6, 0xd8ccb0);
      B.gable(Fb, 0, H + .46, 0, w, d + back, (d + back) * .42, 0, dc, [9, seed, 4], wc, [putz ? 0 : 8, seed, 4], .3);
      /* Vorplatz-Pflaster, niedrige Pflanzkästen & offene Holz-/Stahl-Pergola bis zur Straßenflucht */
      B.quad(F(-w * .5, .04, .4), F(w * .5, .04, .4), F(w * .5, .04, back), F(-w * .5, .04, back), 0x7c7268);
      var cols = Math.max(3, Math.round(w / 3.8)), e;
      for (e = 0; e <= cols; e++) {
        var px = -w * .46 + w * .92 * e / cols;
        B.box(F, px, 0, .15, .20, 3.35, .20, 0x3a2a20);
        B.box(F, px, 3.22, .15, .18, .18, 3.55, 0x4c3424);
      }
      B.box(F, 0, 3.26, .18, w * .94, .20, .24, 0x4c3424);
      /* Pflanztröge mit dunklem Grün links/rechts am Eingang */
      [-1, 1].forEach(function (s) {
        var tx = s * (w * .36);
        B.box(F, tx, 0, .38, 2.4, .75, .75, 0x5c463a);
        B.box(F, tx, .75, .34, 2.2, .72, .68, 0x30522c);
      });
      /* Warme Lichterketten-Lämpchen quer unter der Pergola */
      var first = G.f.length;
      for (e = 0; e < 7; e++) {
        var lx = -w * .40 + w * .80 * e / 6, ly = 3.02 - .22 * Math.sin(Math.PI * e / 6);
        G.box(F, lx, ly, -.45, .16, .18, .16, 0xffd68a, 1.8);
        G.box(F, lx, ly + .04, -1.85, .16, .18, .16, 0xffc472, 1.6);
      }
      nearDetail(G, first);
      halos.warm.push(F(-w * .24, 2.9, -1.0), F(w * .24, 2.9, -1.0));
    }
    /* 5. Modernes Stadthaus mit EG-Kolonnade & Staffelgeschoss */
    function gastroLoggia(F, w, d, fl, seed, ch) {
      var B = ch.b, G = ch.g, g0 = 4.6, fh = 3.5, H = g0 + fl * fh, col = [0xdfd8c8, 0xd4ccbc, 0xc8cec8, 0xe4d2b4][Math.floor(seed * 73) % 4], ST = 0xc8bca4;
      B.box(F, 0, -4, -2.1, w, 4 + g0, d - 2.1, 0x605850);
      /* Zurückliegende Ladenfront in der Loggia + echte Pfeiler vorn + warme Decken-Spots */
      var Fl = function (x, y, z) { return F(x, y, z - 2.1); };
      shopRow(Fl, w - .4, g0 - .2, seed, ch, true, { stone: 0x363a40, cornice: ST, style: 2 });
      B.quad(F(-w * .5, .04, 0), F(w * .5, .04, 0), F(w * .5, .04, -2.1), F(-w * .5, .04, -2.1), 0x827a72);
      B.quad(F(-w * .5, g0 - .12, -2.1), F(w * .5, g0 - .12, -2.1), F(w * .5, g0 - .12, 0), F(-w * .5, g0 - .12, 0), 0x9a8e7c, .7);
      var bays = Math.max(3, Math.round(w / 3.8)), e;
      for (e = 0; e <= bays; e++) {
        var px = -w * .5 + (e === 0 ? .32 : e === bays ? w - .32 : w * e / bays);
        B.box(F, px, 0, .06, .64, g0, .68, ST, [7, seed, 4, .45]);
        if (e < bays) {
          var mx = -w * .5 + w * (e + .5) / bays;
          G.box(F, mx, g0 - .16, -.95, .65, .08, .65, 0xffe0a8, 1.5);
        }
      }
      halos.warm.push(F(0, g0 - .8, -.8));
      /* Obergeschosse + Staffelgeschoss */
      B.box(F, 0, g0, 0, w, H - g0, d, col, [6, seed, 4, .22], 1, { base: -g0, floor: true });
      B.box(F, 0, g0, .28, w + .2, .38, .36, ST, [0, 0, 4, .4]);
      B.box(F, 0, H, .38, w + .28, .44, d + .5, ST);
      B.box(F, 0, H + .44, -2.2, w - 2.6, 3.2, d - 3.6, 0x3a4048, [3, seed + .3, 4, .2], 1, { base: -H });
      B.box(F, 0, H + 3.64, -1.9, w - 2.0, .34, d - 3.0, ST);
      G.box(F, 0, H + .46, -.15, w - 1.4, .08, .08, 0xffd288, 1.1);
      sideShop(F, w, d, g0, seed, ch);
      bladeSign(F, w, seed, ch, true, g0 + .7);
    }
    /* Wohnhaus der Umgebung: Klinker oder Putz, 4 variierte Dachformen statt gleichförmiger Zickzack-Reihe */
    function haus(F, w, d, fl, seed, ch, far) {
      var br = seed < .58, wc = br ? KLINK[Math.floor(seed * 7919) % 5] : PUTZ[Math.floor(seed * 7919) % 9];
      var style = Math.floor(seed * 137) % 4, fh = style === 3 ? 3.35 : 3.1, H = fl * fh;
      var dc = DACH[Math.floor(seed * 3571) % 5], kd = [!br && !far && seed * 23 % 1 < .42 ? 6 : 1, seed, 4];
      ch.b.box(F, 0, -5, 0, w, 5, d, 0x5c5048, null, 1, { lid: false });
      ch.b.box(F, 0, 0, 0, w, H, d, wc, kd, 1, { lid: style === 3 });
      if (!far) ch.b.box(F, 0, H, .26, w + .24, .28, d + .34, br ? 0x6a584c : 0xd8ccb4);
      if (style === 0 || style === 1) {
        var ax = style === 1 ? 1 : 0, rh = (ax ? w : d) * (.34 + (seed * 17 % 1) * .14);
        ch.b.gable(F, 0, H, 0, w, d, rh, ax, dc, [9, seed, 4], wc, [br ? 8 : 0, seed, 4], .40);
        if (!far && seed * 19 % 1 < .45) ch.b.box(F, w * .28, H + 1, -d * .4, .8, rh, .9, 0x6a3c30);
        if (!far && !ax && seed * 11 % 1 < .45) dormer(F, -w * .2, H + .5, -1.2, ch, wc, dc);
      } else if (style === 2) {
        /* Walmdach – bricht die gleichförmige Dreiecks-Silhouette auf */
        ch.b.hip(F, 0, H, 0, w, d, d * .36, Math.min(w * .32, 3.2), Math.min(d * .38, 3.6), dc, [9, seed, 4], .35);
      } else {
        /* Modernes Stadthaus mit Attika und kleinem Staffelgeschoss */
        ch.b.box(F, 0, H, .22, w + .3, .45, d + .3, 0x484a4e);
        if (!far && fl >= 2) ch.b.box(F, (seed - .5) * w * .2, H + .45, -1.8, w * .68, 2.7, d - 3.2, 0xdad4c6, [2, seed, 4]);
      }
    }
    /* Häuserzeile entlang einer Fahrbahn. off = Abstand der Fassade zur Leitwand */
    function row(i0, len, sides, off, make, path, cnt, own2) {
      sides.forEach(function (s) { for (var e = 0; e < len; e++) {
        var i = i0 + e, q = path ? path.P[clamp(i, 0, cnt)] : P_(i), b = make(i, s, q); if (!b) continue; var w = b.w, d = b.d, o = (path ? path.WALL : q.wall) + off, fx = q.p.x + q.r.x * s * o, fz = q.p.z + q.r.z * s * o, ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, ok = true;
        [[-.5, 0], [0, 0], [.5, 0], [-.5, -1], [.5, -1], [0, -.5], [0, -1], [-.5, -.5], [.5, -.5]].forEach(function (g) { if (!ok) return; var x = fx + g[0] * w * oz + g[1] * d * ox, z = fz - g[0] * w * ox + g[1] * d * oz; if (!clear(x, z, b.gap == null ? 3 : b.gap, own2) || hgt.shore(x, z) < (b.shore == null ? 9 : b.shore)) ok = false; });
        if (!ok) continue; var mm = Math.max(1, Math.round(w / d)), rr = d * .5; for (var g = 0; g < mm && ok; g++) { var u = (g + .5) / mm - .5; if (!free(cx + u * w * oz, cz - u * w * ox, rr * .86, 0)) ok = false; } if (!ok) continue; for (g = 0; g < mm; g++) { u = (g + .5) / mm - .5; taken.push([cx + u * w * oz, cz - u * w * ox, rr * .84]); }
        var y = path ? hgt(fx, fz) : Math.max(hgt(fx, fz), q.p.y - .8); b.fn(frame(fx, y, fz, ox, oz), chunk(cx, cz), R(), w, d, y); e += Math.max(1, Math.round(w / (path ? path.dl : k.dl)) - 1);
      } });
    }

    /* ================= 4 Bahntunnel: Klinkerdamm, Gleise, fahrende Züge ================= */
    var emis = [];
    function railway(TN, S0, S1, SIGN, NEAR) {
      var trains = [], a = V(TN[0]), b = V(TN[1]), m = Math.round((a + b) / 2), M = P[m], SPR = 5.6, RISE = 3.6, TOP = M.p.y + SPR + RISE + 2.3, dx = M.r.x, dz = M.r.z, o = own(), B = o.b, G = o.g, kl = 0x8c4a38;
      function W(q) { return q.wall + .5; }
      function prof(q) { var w = W(q), y = q.p.y, r = [[-w, y - .5, 0], [-w, y + SPR, .24]], e; for (e = 1; e < 10; e++) { var u = e / 10 * 2 - 1; r.push([u * w, y + SPR + RISE * Math.sqrt(1 - u * u), .24 + .52 * e / 10]); } r.push([w, y + SPR, .76], [w, y - .5, 1]); return r; }
      var tt = c.tex(cv(1024, 512, function (x, w, h) { var r = rng(12), i, j; x.fillStyle = "#4a3028"; x.fillRect(0, 0, w, h); for (j = 0; j < 64; j++) for (i = 0; i < 26; i++) { var v = r(); x.fillStyle = v < .3 ? "#7a4a3a" : v < .6 ? "#6a4034" : v < .85 ? "#8a5644" : "#5a3a32"; x.fillRect(i * 9.6 + 1, j * 8 + (i % 2) * 4 + .6, 8.4, 6.8); x.fillRect(w - i * 9.6 - 9.4, j * 8 + (i % 2) * 4 + .6, 8.4, 6.8); } x.fillStyle = "#2c2624"; x.fillRect(250, 0, w - 500, h); for (i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? "#0000002c" : "#ffe8c810"; x.fillRect(250 + r() * (w - 500), r() * h, 3 + r() * 5, 2 + r() * 3); }
        [0, 1].forEach(function (s) { x.save(); if (s) { x.translate(w, 0); x.scale(-1, 1); } x.fillStyle = "#e8e0cc"; x.fillRect(58, 0, 64, h); x.fillStyle = "#c22e28"; x.fillRect(58, 0, 7, h); x.fillStyle = "#e8b42c"; x.fillRect(115, 0, 7, h); x.fillStyle = "#1a1412"; x.fillRect(0, 0, 14, h); /* Piktogramm: Rad */ [90, 346].forEach(function (y) { x.strokeStyle = "#2a3a4a"; x.lineWidth = 5; [y - 26, y + 26].forEach(function (p) { x.beginPath(); x.arc(82, p, 14, 0, 7); x.stroke(); }); x.beginPath(); x.moveTo(82, y - 26); x.lineTo(104, y - 10); x.lineTo(104, y + 18); x.lineTo(82, y + 4); x.lineTo(82, y - 26); x.moveTo(82, y + 26); x.lineTo(110, y + 16); x.stroke(); }); x.restore(); }); }), 1, 1);
      var tm = KIT.pbr("ziegel", { map: tt, emissive: 0xffd8a8, emissiveMap: tt, side: T.DoubleSide, envMapIntensity: .22 }, 5, 5, .9); emis.push([tm, .34]);
      var tube = rib(a, b, prof, tm, 16); tube.name = "Tunnel"; tube.userData.cast = true;
      for (i = a + 1; i < b; i += 4) { q = P[i]; var F = along(i), w = W(q); [-1, 1].forEach(function (s) { G.box(F, s * w * .62, SPR + 1.72, .9, .5, .14, 1.9, 0xffc070, 1); halos.warm.push(F(s * w * .62, SPR + 1.6, 0)); c.canopy.push(F(s * w * .6, SPR + 1.6, 0)); }); if ((i - a) % 8 === 1) c.lights.push([q.p.x, q.p.y + SPR + 2, q.p.z, new T.Color(0xffa850)]); } c.addRoof(a, b);
      /* Portale mit Sandsteinbogen, Stützwände des Damms */
      [[a, -1], [b, 1]].forEach(function (z) {
        var q = P[z[0]], w = W(q), F = frame(q.p.x, q.p.y, q.p.z, dz === 0 ? 0 : z[1] * M.t.x, z[1] * M.t.z), t = TOP - q.p.y; /* z zeigt aus dem Tunnel heraus */
        var sgn = F(1, 0, 0)[0] * dx + F(1, 0, 0)[2] * dz > q.p.x * dx + q.p.z * dz ? 1 : -1, L0 = sgn > 0 ? S0 : -S1, L1 = sgn > 0 ? S1 : -S0;
        B.arch(F, 0, -.6, .3, 2 * w, SPR + .6, t + .6, 1.6, 0xc8b48c, [7, .31, 4, .35], RISE, 12);
        [[L0, -w], [w, L1]].forEach(function (e) { for (var x0 = e[0]; x0 < e[1] - .5; x0 += 22) { var x1 = Math.min(e[1], x0 + 22), mid = F((x0 + x1) / 2, 0, 0); B.quad(F(x0, -9, 0), F(x1, -9, 0), F(x1, t, 0), F(x0, t, 0), kl, 1, [8, .41, 4, .12], [x0, -9, x1, t]); if (Math.abs(x0) > w) B.box(F, x0, -9, .7, 1.5, t + 9, .7, 0x7c4030, [8, .43, 4, .12]); } });
        B.box(F, (L0 + L1) / 2, t, .5, L1 - L0, .4, .7, 0xc4b494); for (var e = L0 + 6; e < L1; e += 12) { var p = F(e, t + 1.2, 0); if (Math.abs(e) > 6) halos.warm.push(p); }
        label((z[1] < 0) !== BK ? SIGN[0] : SIGN[1], F(0, t - 1.1, .5), Math.atan2(z[1] * M.t.x, z[1] * M.t.z), 9, 1.3, "#ffffff", "#1c4a8a"); [-1, 1].forEach(function (s) { B.box(F, s * (w + 1.2), -.6, .9, 1.5, t + .9, 1.2, 0xd6c49c, [7, .3, 4, .4]); }); G.box(F, 0, t - .1, .62, 2 * w + 2, .12, .08, 0xffc070, 1);
      });
      /* Schotterbett, Gleise, Masten */
      var A = P[a].p, D = P[b].p, half = Math.abs((D.x - A.x) * M.t.x + (D.z - A.z) * M.t.z) / 2, cx = (A.x + D.x) / 2, cz = (A.z + D.z) / 2, FR = frame(cx, TOP + .8, cz, M.t.x, M.t.z); /* x längs der Gleise */
      var sg = FR(1, 0, 0)[0] * dx + FR(1, 0, 0)[2] * dz > cx * dx + cz * dz ? 1 : -1, l0 = sg > 0 ? S0 : -S1, l1 = sg > 0 ? S1 : -S0; taken.push([cx, cz, 10]); for (var e = l0; e <= l1; e += 24) { var p = FR(e, 0, 0); taken.push([p[0], p[2], half + 2]); }
      B.quad(FR(l0, 0, half), FR(l1, 0, half), FR(l1, 0, -half), FR(l0, 0, -half), 0x6a6058); var tracks = Math.floor((half * 2 - 8) / 9.4);
      for (n = 0; n <= tracks; n++) { var z = -half + 5 + n * (half * 2 - 10) / Math.max(1, tracks); B.quad(FR(l0, .1, z + 1.5), FR(l1, .1, z + 1.5), FR(l1, .1, z - 1.5), FR(l0, .1, z - 1.5), 0x4a423c); [-.75, .75].forEach(function (r) { B.box(FR, (l0 + l1) / 2, .1, z + r, l1 - l0, .2, .12, 0xb0aca6); });
        for (e = l0 + 20; e < l1; e += 46) { if (n % 2) continue; B.box(FR, e, 0, z + 2.6, .3, 8.4, .3, 0x5a605e); B.box(FR, e, 7.6, z + 2.6, .16, .16, 6.4, 0x5a605e, null, 1, { floor: true }); } if (n % 2 === 0) B.box(FR, (l0 + l1) / 2, 6.6, z, l1 - l0, .2, .16, 0x5a5c60); }
      /* Bahnhofshallen an beiden Enden verdecken Ein- und Ausfahrt der Züge */
      [l0, l1].forEach(function (e, id) { var X = e + (id ? 22 : -22), H = 15, e2; for (e2 = 0; e2 < 12; e2++) { var a0 = Math.PI * e2 / 12, a1 = Math.PI * (e2 + 1) / 12, Z0 = -Math.cos(a0) * (half + 1), Z1 = -Math.cos(a1) * (half + 1), Y0 = Math.sin(a0) * H, Y1 = Math.sin(a1) * H; [1, -1].forEach(function (f) { f > 0 ? B.quad(FR(X + 30, Y0 - .4, Z0), FR(X - 30, Y0 - .4, Z0), FR(X - 30, Y1 - .4, Z1), FR(X + 30, Y1 - .4, Z1), 0x6a7a88, .8, [4, .3, 4], [0, e2 * 5, 60, e2 * 5 + 5]) : B.quad(FR(X - 30, Y0, Z0), FR(X + 30, Y0, Z0), FR(X + 30, Y1, Z1), FR(X - 30, Y1, Z1), 0x7a8a94, 1, [10, .3, 4], [0, e2 * 5, 60, e2 * 5 + 5]); }); } B.box(FR, X, -TOP - 4, half + 1.4, 60, TOP + 6, 3, kl, [1, .77, 4]); B.box(FR, X, -TOP - 4, -half + 1.6, 60, TOP + 6, 3, kl, [1, .78, 4]); B.box(FR, X + (id ? 31 : -31), -TOP - 4, half + 1, 3, TOP + H + 3, half * 2 + 2, kl, [1, .79, 4]); });
      done(o, "Bahndamm");
      /* Züge: Triebwagen rot und Fernzug weiß, mit Fensterband */
      [[0xc8302a, 0, 21, 5, 0], [0xe8e8e4, 1, 25, 5, 1]].forEach(function (t, id) { var g = new T.Group(), tb = new Town(), tg = new Glow(), F0 = frame(0, 0, 0, 0, 1), len = t[3] * 24; for (var w = 0; w < t[3]; w++) { var X = -len / 2 + 12 + w * 24; tb.box(F0, X, .9, 1.45, 23, 3, 2.9, t[0]); tb.box(F0, X, .3, 1.2, 20, .7, 2.4, 0x2a2a2c); tb.box(F0, X, 3.9, 1.1, 22, .35, 2.2, 0x9a9c9e); [1.48, -1.44].forEach(function (z) { tb.box(F0, X, 2.05, z, 22, 1.05, .04, 0x14161a); tg.box(F0, X, 2.2, z > 0 ? 1.50 : -1.47, 20.6, .75, .03, 0xffdca0, .8); }); tb.box(F0, X, 1.35, 1.47, 23, .3, 2.94, id ? 0xc8302a : 0xe8e4dc); } [-1, 1].forEach(function (s) { tg.box(F0, s * len / 2, 1.5, 1.0, .1, .3, .4, s > 0 ? 0xfff4d8 : 0xff3028, 1.4); tg.box(F0, s * len / 2, 1.5, -.6, .1, .3, .4, s > 0 ? 0xfff4d8 : 0xff3028, 1.4); }); var bm = tb.mesh(plainM), gm = tg.mesh(glowM); g.add(bm); g.add(gm); c.group.add(g); var tr = Math.min(tracks, Math.round(tracks * t[1])), z = -half + 5 + tr * (half * 2 - 10) / Math.max(1, tracks); trains.push({ g: g, z: z, v: t[2], len: len, l0: l0 - 60, l1: l1 + 60, F: FR, s: id * 300, ry: Math.atan2(M.t.x, M.t.z) }); });
      /* Kommt der Spieler auf den Tunnel zu, fährt gerade ein Zug darüber: Fahrplan so verschieben, dass die Zugmitte bei der Ankunft über der Röhre ist */
      var hold = 0, near0 = V(BK ? NEAR[1] : NEAR[0]), pc = new T.Vector3();
      function timetable(t, cam) { if (!cam || t < hold) return; q = P[near0]; pc.set(q.p.x - cam.position.x, 0, q.p.z - cam.position.z); if (pc.length() > 34) return; hold = t + 20; trains.forEach(function (r, n) { var L = r.l1 - r.l0, per = L * 1.25, x0 = n ? r.l1 + (BK ? -70 : 30) : -r.l0 + (BK ? 0 : -60); r.s = ((x0 - (t + (BK ? 1.2 : 3.4)) * r.v) % per + per) % per; }); }
      c.ticks.push(function (t, camera) { timetable(t, camera); trains.forEach(function (r, n) { var L = r.l1 - r.l0, per = L * 1.25, u = (t * r.v + r.s) % per, x = n ? r.l1 - u : r.l0 + u, p = r.F(x, .3, r.z); r.g.scale.setScalar(1.28); r.g.position.set(p[0], p[1], p[2]); r.g.rotation.y = r.ry + (n ? Math.PI : 0); r.g.visible = u < L; }); });
    }
    railway(TUNNEL, -238, 292, ["KREISEL  ↑", "ALTSTADT  ↑"], [2.3, 3.95]);
    railway(TUNNEL2, -150, 40, ["HAFEN  ↑", "ALTSTADT  ↑"], [18.45, 19.9]);

    /* ================= Stützwände der Tiefstraße und der Tunnelrampen ================= */
    (function trench() {
      var o = own(), B = o.b, G = o.g, wt = c.tex(cv(2048, 256, function (x, w, h) { var r = rng(44), i, j; x.fillStyle = "#8a867e"; x.fillRect(0, 0, w, h); for (i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? "#0000001c" : "#ffffff16"; x.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 3); } for (i = 0; i < w; i += 128) { x.fillStyle = "#4a4844"; x.fillRect(i, 0, 3, h); } for (i = 0; i < 50; i++) { x.fillStyle = "#2a282420"; x.fillRect(r() * w, 0, 6 + r() * 20, 60 + r() * 190); }
        /* Graffiti mit erfundenen Schriftzügen */ [["LEEZE", "#e8b42c", "#c22e28"], ["48 GRAD", "#2ac0c8", "#1a3a7a"], ["PÖMMES", "#f06aa0", "#5a1a6a"], ["REGEN?", "#7ad05a", "#1a4a3a"], ["DRIFT", "#ff7a2a", "#3a1a2a"], ["TIEFER", "#8ab0ff", "#2a2a6a"]].forEach(function (g, n) { var X = 170 + n * 336; x.save(); x.translate(X, 172); x.rotate((n % 2 ? 1 : -1) * .045); x.font = "italic 900 104px Hud, 'Arial Black', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 26; x.strokeStyle = g[2]; x.strokeText(g[0], 0, 0, 300); x.lineWidth = 9; x.strokeStyle = "#f4f0e6"; x.strokeText(g[0], 0, 0, 300); var q = x.createLinearGradient(0, -50, 0, 50); q.addColorStop(0, "#fff6d8"); q.addColorStop(.35, g[1]); q.addColorStop(1, g[2]); x.fillStyle = q; x.fillText(g[0], 0, 0, 300); x.restore(); for (j = 0; j < 14; j++) { x.fillStyle = g[1] + "90"; x.beginPath(); x.arc(X - 150 + r() * 300, 110 + r() * 130, 1 + r() * 5, 0, 7); x.fill(); } }); }), 1, 1); wt.anisotropy = 8;
      var wm = KIT.pbr("beton", { map: wt, side: T.DoubleSide, envMapIntensity: .32 }, 24, 1, .7), bm = KIT.pbr("ziegel", { color: 0x9a5a46, side: T.DoubleSide, envMapIntensity: .32 }, 16, 2, .9), pav = KIT.pbr("platten", { color: 0x7c756c, side: T.DoubleSide }, 4, 1, .7);
      [[LOW, wm, 1], [LOW2, wm, 1], [RAMPT, bm, 0], [RAMP2, bm, 0]].forEach(function (z) {
        var i0 = V(z[0][0]), i1 = V(z[0][1]); [-1, 1].forEach(function (s) {
          function edge(q, d) { return Math.max(hgt(q.p.x + q.r.x * d, q.p.z + q.r.z * d), q.p.y + .1); }
          function top(q) { var h = 0; for (var e = 1; e < 16; e += 4) h = Math.max(h, edge(q, s * (q.wall + .5 + e))); return h + .06; }
          var tops = []; for (var i = i0; i <= i1; i++) tops.push(top(P_(i))); for (var p = 0; p < 3; p++) tops = tops.map(function (v, n) { return ((tops[n - 1] == null ? v : tops[n - 1]) + v + (tops[n + 1] == null ? v : tops[n + 1])) / 3; });
          var m = rib(i0, i1, function (q, i) { var d = s * (q.wall + .5); return [[d, q.p.y - .6, 0], [d, tops[i - i0] + .95, 1]]; }, z[1], 1), uv = m.geometry.attributes.uv; for (var e = 0; e < uv.count; e++) { var rw = e >> 1, hh = tops[rw] + 1.5 - P_(i0 + rw).p.y; uv.setXY(e, (s > 0 ? -1 : 1) * rw * k.dl / 58 + (s > 0 ? .31 : 0), e % 2 ? Math.min(1, hh / 7.2) : 0); } m.userData.cast = true;
          rib(i0, i1, function (q, i) { var d = q.wall + .5, t = tops[i - i0], g = function (e) { return Math.max(edge(q, s * (d + e)) + .05, t - e * .4); }, r = [[s * d, t + .95, 0], [s * (d + .5), t + .95, .05], [s * (d + .55), t, .1], [s * (d + 4), Math.max(t, edge(q, s * (d + 4)) + .05), .35], [s * (d + 9), Math.max(edge(q, s * (d + 9)) + .06, t - 1.4), .65], [s * (d + 17), edge(q, s * (d + 17)) - .02, 1]]; return s > 0 ? r : r.reverse(); }, pav);
          if (z[2]) for (i = i0 + 3; i < i1 - 2; i += 6) { var F = along(i, s * (q = P_(i), q.wall + .38)), t0 = tops[i - i0] - P_(i).p.y; if (t0 > 2.4) { G.box(F, 0, Math.min(t0 - .3, 3.5), .8, .12, .16, 1.6, (i - i0) % 12 < 6 ? 0xffc070 : 0xbfe0ff, 1); halos.warm.push(F(-s * .4, Math.min(t0 - .3, 3.4), 0)); } }
        });
      });
      /* Stahlträger quer über die Tiefstraße geben den Takt für das Tempo */
      [[19.02, 19.2], [19.42, 19.56]].forEach(function (z) { for (i = V(z[0]), n = 0; i < V(z[1]); i += 8, n++) { q = P[i]; var F = along(i), w = q.wall + .7, y = 6.6; B.box(F, 0, y, .5, 2 * w + 1.6, .7, 1, 0x7a3a2c, null, 1, { floor: true }); [-1, 1].forEach(function (s) { B.box(F, s * (w + .4), -.5, .4, .7, y + .6, .8, 0x7a3a2c); }); G.box(F, 0, y - .1, .54, 2 * w - 1, .10, .06, n % 2 ? 0xffb860 : 0xc8e4ff, 1); } });
      done(o, "Tiefstraße");
    })();

    /* ================= Neu nach der Skizze: Supermärkte, Feuerwehr, Querstraße, Buddenturm, Kiepenkerl ================= */
    var cones = [], blues = [];
    (function shopsAtStart() {
      function market(x, w, name, sub, main, ink, wall, off) {
        var F = southF(x, off), p = F(0, 0, 0), o = own(), B = o.b, G = o.g, d = 24, H = 6.6, e; reserve(x - w / 2 + 6, p[2] + 10, x + w / 2 - 6, p[2] + 10, 12); reserve(x - w / 2 + 5, p[2] - 9, x + w / 2 - 5, p[2] - 9, 5);
        /* Halle aus Klinker mit gläserner Front, Attika in der Hausfarbe, Pultdach */
        B.box(F, 0, -4, 0, w, 4, d, 0x5c5650); B.box(F, 0, 0, 0, w, H, d, wall, [8, .37, 4]); B.box(F, 0, H, .5, w + 1, 1.7, d + 1, main, [0, 0, 4, .5], 1, { floor: true }); G.box(F, 0, H - .02, .56, w + 1, .16, .08, ink, 1.1); G.box(F, 0, H + 1.7, .56, w + 1, .10, .08, ink, .8);
        B.box(F, 0, H + 1.7, -7, w * .5, 1.5, 8, 0x7c8084); [-1, 1].forEach(function (s) { B.box(F, s * w * .33, H + 1.7, -9, 3, 1.1, 3, 0x9a9ea2); });
        G.quad(F(-w * .42, .35, .08), F(w * .42, .35, .08), F(w * .42, 3.9, .08), F(-w * .42, 3.9, .08), 0xffe2b4, .62); for (e = 0; e <= 14; e++) B.box(F, -w * .42 + e * w * .06, .2, .22, .16, 3.8, .2, 0x24282e); B.box(F, 0, 3.8, .26, w * .86, .26, .3, 0x24282e); B.box(F, 0, 2.5, .22, w * .84, .10, .16, 0x24282e);
        /* Regale und Menschen hinter dem Glas */ for (e = 0; e < 13; e++) { var a = -w * .39 + e * w * .065; B.box(F, a, .4, .12, w * .045, 1.1 + (e * 7 % 3) * .28, .06, [0xb8382c, 0x3a7a4a, 0xe0a030, 0x2a5a9a][e % 4]); }
        /* Windfang mit Schiebetür */ B.box(F, w * .22, 0, 3.4, 8, 4.4, 3.4, 0x30343a, [3, .5521, 4]); B.box(F, w * .22, 4.4, 3.7, 8.8, .7, 4, main, [0, 0, 4, .5], 1, { floor: true }); G.box(F, w * .22, 4.3, 3.74, 8.8, .12, .08, 0xfff0d0, 1.2); G.quad(F(w * .22 - 1.8, .1, 3.46), F(w * .22 + 1.8, .1, 3.46), F(w * .22 + 1.8, 3, 3.46), F(w * .22 - 1.8, 3, 3.46), 0xffe8c4, 1);
        label(name, F(-w * .18, H + .86, .62), Math.PI, w * .44, 2.6, ink === 0xffd21c ? "#ffd21c" : "#ffffff", "#" + main.toString(16).padStart(6, "0")); label(sub, F(w * .22, 4.76, 3.78), Math.PI, 7.6, .62, "#ffffff", "#" + main.toString(16).padStart(6, "0"));
        /* Parkplatz: Platten, Autos, Einkaufswagen, Laternen mit Lichtkegeln */
        B.quad(F(-w / 2 - 2, .04, 12), F(w / 2 + 2, .04, 12), F(w / 2 + 2, .04, .2), F(-w / 2 - 2, .04, .2), 0x55565a); for (e = 0; e <= 9; e++) if (Math.abs(-w / 2 + 2 + e * (w - 4) / 9 - w * .22) > 5) { a = -w / 2 + 2 + e * (w - 4) / 9; B.quad(F(a - .07, .07, 11), F(a + .07, .07, 11), F(a + .07, .07, 6), F(a - .07, .07, 6), 0xe8e6dc); if (e % 3 !== 1) parked(F, a + 2.1, 8.4, o, CARC[(e * 3 + w | 0) % 7], true); }
        B.box(F, -w * .36, 0, 4.6, 5.6, .1, 2, 0x8a8e92); for (e = 0; e < 7; e++) B.box(F, -w * .36 - 2.2 + e * .7, .3, 4.2, .5, .7, .8, 0xc4c8cc); B.box(F, -w * .36, 2.4, 5, 6, .14, 2.6, main, null, 1, { floor: true }); [-2.8, 2.8].forEach(function (u) { B.box(F, -w * .36 + u, 0, 4.9, .12, 2.4, .12, 0x5a5e62); });
        [-w * .4, w * .02, w * .44].forEach(function (u) { B.drum(F, u, 0, 10.6, .10, .07, 6.4, 7, 0x3a4240); G.box(F, u, 6.3, 10.9, .9, .14, .5, 0xffe2b0, 1.6); halos.warm.push(F(u, 6.2, 10.6)); cones.push([F(u, 6.2, 10.6), 3.4, 6]); });
        /* Werbepylon, von der Straße aus lesbar */ var K = frame(p[0] + w / 2 + 1, p[1], p[2] - off + 3.2, 1, 0), q0 = K(0, 0, 0); if (clear(q0[0], q0[2], 1.4)) { taken.push([q0[0], q0[2], 2]); [-1.5, 1.5].forEach(function (u) { B.box(K, u, 0, 0, .22, 9, .22, 0x6a6e72); }); B.box(K, 0, 6.2, .1, 5.2, 3.4, .5, main, [0, 0, 4, .6], 1, { floor: true }); G.box(K, 0, 6.08, .14, 5.3, .12, .56, ink, 1.2); G.box(K, 0, 9.6, .14, 5.3, .12, .56, ink, 1.2); [1, -1].forEach(function (f) { label(name, K(0, 7.9, f > 0 ? .14 : -.44), f > 0 ? Math.PI / 2 : -Math.PI / 2, 5, 2.4, ink === 0xffd21c ? "#ffd21c" : "#ffffff", "#" + main.toString(16).padStart(6, "0")); }); }
        for (e = 0; e < (MOB ? 5 : 10); e++) people.push([F(-w * .4 + R() * w * .8, .05, 1 + R() * 4.6), R() * 6.3]); halos.white.push(F(-w * .2, H - .6, 1.6), F(w * .1, H - .6, 1.6)); done(o, name);
      }
      market(714, 42, "Eddi K.", "HIER KAUFT DIE NACHBARSCHAFT", 0x0f3f9a, 0xffd21c, 0x9a5a44, 15);
      market(562, 38, "Nettchen", "EINFACH NETT", 0xd8261c, 0xffd21c, 0xb8a88c, 15);
    })();
    (function crossStreet() {
      /* Querstraße unter der Überführung: Fahrbahn, Markierung, Verkehr */
      var X = 452, z0 = -46, z1 = 212, o = own(), B = o.b, G = o.g, F = frame(0, 0, 0, 0, 1), H = function (z) { return hgt(X, z) + .16; }; reserve(X, z0, X, z1, 10);
      for (var z = z0; z < z1; z += 6) { [[-7.6, 7.6, 0, 0x34363c], [-11, -7.6, .12, 0x8a7a70], [7.6, 11, .12, 0x8a7a70]].forEach(function (r) { B.quad(F(X + r[0], H(z + 6) + r[2], z + 6), F(X + r[1], H(z + 6) + r[2], z + 6), F(X + r[1], H(z) + r[2], z), F(X + r[0], H(z) + r[2], z), r[3]); }); B.quad(F(X - .08, H(z + 3) + .03, z + 3), F(X + .08, H(z + 3) + .03, z + 3), F(X + .08, H(z) + .03, z), F(X - .08, H(z) + .03, z), 0xe8e4d8); }
      [-30, 26, 66, 110, 156].forEach(function (z, n) { var s = n % 2 ? 1 : -1; B.drum(F, X + s * 9, H(z) - 1, z, .10, .07, 8.4, 7, 0x3a4240); G.box(F, X + s * 7.6, H(z) + 7.2, z, 1.4, .14, .5, 0xffd8a0, 1.5); halos.warm.push([X + s * 7.6, H(z) + 7.1, z]); cones.push([[X + s * 7.6, H(z) + 7.1, z], 3.6, 7]); });
      [-1, 1].forEach(function (s) { G.box(F, X + s * 9.8, H(0) + 4.6, 4, .12, .16, 9, 0xffc070, 1.2); }); done(o, "Querstraße", true);
      var F0 = frame(0, 0, 0, 0, 1), cars = [0xc8322c, 0xd8dade, 0x2a4a7a, 0xe0a42c].map(function (col, n) { var tb = new Town(), tg = new Glow(), g = new T.Group(); parked(F0, 0, 0, { b: tb }, col); [-.6, .6].forEach(function (d) { tg.box(F0, 2.12, .55, d + .12, .08, .16, .3, 0xfff2d8, 1.8); tg.box(F0, -2.12, .6, d + .12, .08, .14, .3, 0xff3028, 1.3); }); g.add(tb.mesh(plainM)); g.add(tg.mesh(glowM)); c.group.add(g); return { g: g, u: n * .27, v: 11 + n * 1.6, s: n % 2 ? 1 : -1 }; });
      c.ticks.push(function (t) { cars.forEach(function (a) { var L = z1 - z0, x = (a.u * L + t * a.v) % L, z = a.s > 0 ? z0 + x : z1 - x, f = Math.min(1, x / 12, (L - x) / 12); a.g.position.set(X - a.s * 3.6, H(z) + .02, z); a.g.rotation.y = a.s > 0 ? -Math.PI / 2 : Math.PI / 2; a.g.scale.setScalar(Math.max(.001, f)); }); });
    })();
    (function fireStation() {
      /* Feuerwache rechts vor der Kanalbrücke: Halle mit fünf Toren, Schlauchturm, zwei Löschzüge mit Blaulicht */
      var F = sideF(V(.80), 1, 19), p = F(0, 0, 0), o = own(), B = o.b, G = o.g, br = 0x9c3a2a, w = 50, d = 20, e, m = F(0, 0, -10); [-18, 0, 18].forEach(function (u) { var a = F(u, 0, -10), b2 = F(u, 0, 9); taken.push([a[0], a[2], 14], [b2[0], b2[2], 8]); });
      B.box(F, 0, -4, 0, w, 4, d, 0x5a5450); B.box(F, -4, 0, 0, w - 8, 8.2, d, br, [8, .33, 4]); B.box(F, -4, 8.2, .4, w - 7.4, .8, d + .8, 0xe8e2d4, [0, 0, 4, .5], 1, { floor: true }); B.box(F, -8, 9, -7, 30, 5.4, 12, br, [1, .4311, 4]); B.box(F, -8, 14.4, -6.7, 30.6, .5, 12.6, 0x4a4a4c);
      for (e = 0; e < 5; e++) { var x = -20.6 + e * 7.6, auf = e === 1 || e === 3; B.box(F, x, 0, .16, 5.9, 5.9, .3, 0xe8e2d4); if (auf) { G.quad(F(x - 2.6, .05, .34), F(x + 2.6, .05, .34), F(x + 2.6, 5.4, .34), F(x - 2.6, 5.4, .34), 0xffdca8, .8); B.box(F, x, 4.7, .5, 5.2, .7, .2, 0xc8281c); } else { B.box(F, x, .05, .36, 5.2, 5.4, .16, 0xc8281c, [0, 0, 4, .3]); for (var g = 0; g < 4; g++) G.quad(F(x - 2.2 + g * 1.14, 2.7, .39), F(x - 1.3 + g * 1.14, 2.7, .39), F(x - 1.3 + g * 1.14, 3.7, .39), F(x - 2.2 + g * 1.14, 3.7, .39), 0xffd49a, .7); } label(String(e + 1), F(x, 6.7, .3), Math.atan2(F(0, 0, 1)[0] - p[0], F(0, 0, 1)[2] - p[2]), 1.2, 1.2, "#ffffff", "#9c2a1c"); }
      var ry = Math.atan2(F(0, 0, 1)[0] - p[0], F(0, 0, 1)[2] - p[2]);
      /* Schlauchturm */ B.box(F, w / 2 - 4, 0, .8, 7.4, 24, 7.4, br, [8, .35, 4, .35], 1, { base: 0 }); [6, 12, 18].forEach(function (h) { G.box(F, w / 2 - 4, h, .86, 2, 2.6, .1, 0xffd8a0, .6); B.box(F, w / 2 - 4, h - .2, .9, 2.4, .2, .3, 0xe8e2d4); }); B.box(F, w / 2 - 4, 24, 1.3, 8.4, .8, 8.4, 0xe8e2d4, [0, 0, 4, .6], 1, { floor: true }); label("112", F(w / 2 - 4, 21.8, .96), ry, 5.6, 2.6, "#ffffff", "#c8281c"); beacons.push(F(w / 2 - 4, 26, -3)); blues.push(F(w / 2 - 4, 25.6, 1));
      label("FEUERWACHE", F(-5, 11.8, -6.8), ry, 22, 2.8, "#fff2d8"); B.quad(F(-w / 2 - 1, .05, 17), F(w / 2 + 1, .05, 17), F(w / 2 + 1, .05, .2), F(-w / 2 - 1, .05, .2), 0x5c5c60);
      function engine(X, Z, lad) { var A = function (a, b, dd) { return F(X + dd, b, Z - a); }, rd = 0xd01a12; B.box(A, -3.3, .5, 1.25, 2.3, 2.5, 2.5, rd, [0, 0, 4, .3]); B.box(A, 1.3, .5, 1.25, 6.6, 2.7, 2.5, rd, [0, 0, 4, .3]); B.box(A, 0, 1.2, 1.29, 9.2, .3, 2.58, 0xf4f0e8); B.box(A, 1.3, 1.6, 1.28, 5.6, 1.3, 2.56, 0xb8bcc0); B.box(A, -4.46, 1.6, 1.1, .06, 1.1, 2.2, 0x14181e); B.box(A, -3.4, 1.7, 1.28, 1.2, .9, 2.56, 0x14181e); [-3.2, 1, 3.2].forEach(function (u) { B.box(A, u, 0, 1.3, 1, 1, 2.6, 0x141416); }); if (lad) { B.box(A, .6, 3.3, .5, 9.6, .4, 1, 0xd8dadc); for (var g = 0; g < 9; g++) B.box(A, -3.8 + g * 1.1, 3.7, .5, .12, .12, 1, 0x8a8e92); } G.box(A, -3.4, 3.05, .95, .5, .32, .5, 0x3a70ff, 2.2); G.box(A, -3.4, 3.05, -.45, .5, .32, .5, 0x3a70ff, 2.2); [-.9, .9].forEach(function (u) { G.box(A, -4.5, .8, u + .2, .06, .3, .4, 0xfff4e0, 1.6); }); blues.push(A(-3.4, 3.5, .7), A(-3.4, 3.5, -.7)); }
      engine(-13, 10, false); engine(2.2, 9, true); for (e = 0; e < 6; e++) people.push([F(-8 + e * 3.1, .05, 13 + (e % 2)), e]); [-24, -5, 14].forEach(function (u) { B.drum(F, u, 0, 16, .10, .07, 6.4, 7, 0x3a4240); G.box(F, u, 6.3, 16.2, .9, .14, .5, 0xffe2b0, 1.6); halos.warm.push(F(u, 6.2, 16)); cones.push([F(u, 6.2, 16), 3.4, 6]); });
      done(o, "Feuerwache");
    })();
    /* Grünes Stück zwischen Promenade und Domplatz: links der weiße Buddenturm auf der Wiese, ringsum Bäume und vereinzelte kleine Wohnhäuser */
    var TOWER = [-926, -593], cottages = [];
    (function buddenturm() {
      var X = TOWER[0], Z = TOWER[1], y = hgt(X, Z), dl = Math.hypot(-.35, 1), F = frame(X, y, Z, -.35 / dl, 1 / dl), o = own(), B = o.b, G = o.g, WH = 0xf6f3ea, W2 = 0xe2dccd, ST = 0xc9b48f, RD = 5.7, H = 27.5, e, n, a, x, z;
      /* Wiese freihalten: hier stellt die Stadt keine Häuserblöcke hin, die Bäume kommen gezielt (siehe woods) */
      for (x = -1004; x <= -846; x += 12) for (z = -640; z <= -508; z += 12) if (clear(x, z, 1)) taken.push([x, z, 8]);
      function K(t, r) { return frame(X + Math.sin(t) * r, y, Z + Math.cos(t) * r, Math.sin(t), Math.cos(t)); }
      /* Sockel aus Sandstein, weiß gekalkter Rundturm, kaum sichtbar verjüngt */
      B.drum(F, 0, -3, 0, RD + .55, RD + .3, 4.5, 36, ST, [7, .31, 4, .9]); B.drum(F, 0, 1.5, 0, RD + .34, RD + .06, .3, 36, 0xd8c6a2, [0, 0, 4, 1]);
      B.drum(F, 0, 1.7, 0, RD, RD - .28, H - 1.7, 36, WH, [0, 0, 4, 1.25]);
      /* Kalkputz: leicht wolkige Flecken, unten mehr vom alten Mauerwerk */
      var r1 = rng(1540); for (e = 0; e < (MOB ? 60 : 170); e++) { a = r1() * PI2; var h = 2 + Math.pow(r1(), 1.35) * (H - 4), w = .5 + r1() * 1.3; relief(B, K(a, RD - .28 * h / H), 0, h, .035, w, .22 + r1() * .5, r1() < .72 ? W2 : 0xd2c8b4, 1.1); }
      /* schmales Gesims, Kegeldach aus roten Ziegeln mit knappem Überstand, Wetterfahne */
      B.drum(F, 0, H, 0, RD - .1, RD + .35, .5, 36, 0xe9e2d2, [0, 0, 4, 1.1]); B.drum(F, 0, H + .5, 0, RD + .62, RD + .62, .16, 36, 0x6e3222, [0, 0, 4, .5]);
      B.drum(F, 0, H + .66, 0, RD + .62, .12, 8.6, 36, 0xc0502e, [9, .31, 4, .7]); B.drum(F, 0, H + 9.1, 0, .16, .07, 2, 6, 0x3a3a3c); B.box(F, .45, H + 10.4, .04, 1.1, .5, .05, 0xe8b42c); B.box(F, 0, H + 11, .05, .1, .1, .1, 0xe8b42c);
      /* wenige kleine, dunkle Fenster, versetzt wie auf dem Foto; einzelne warm erleuchtet */
      [[-.1, 19.4, 0], [.08, 11, 1], [-.06, 4.6, 0], [1.15, 22.6, 1], [1.2, 15.4, 0], [1.1, 8.2, 0], [-1.2, 21, 0], [-1.15, 13.6, 1], [-1.3, 6.2, 0], [2.5, 18, 0], [3.3, 10, 0], [-2.4, 16, 0]].forEach(function (q) { var L = K(q[0] - .34, RD - .28 * q[1] / H); relief(B, L, 0, q[1] - .16, .05, 1.16, 1.5, 0xcabfa8, .9); relief(B, L, 0, q[1], .09, .8, 1.16, 0x1e1a1a); if (q[2]) relief(G, L, 0, q[1] + .1, .12, .56, .92, 0xffb45c, .85); B.box(L, 0, q[1] - .26, .2, 1.24, .14, .24, 0xd8ccb4); });
      /* Rest der alten Stadtmauer */
      for (e = 0; e < 5; e++) { B.box(F, RD + .7 + e * 1.5, -2, .5, 1.56, 9.4 - e * 1.5 - (e % 2) * .6, 1.3, e % 2 ? 0xbfae8e : 0xcbbb9a, [7, .4 + e * .01, 4, .8]); }
      /* Bodenstrahler rund um den Turm */
      for (e = 0; e < 8; e++) { a = PI2 * e / 8 + .2; var S = [X + Math.sin(a) * 9.4, 0, Z + Math.cos(a) * 9.4]; S[1] = hgt(S[0], S[2]) + .1; G.box(frame(S[0], S[1], S[2], 0, 1), 0, 0, .2, .6, .3, .5, 0xffe2b0, 1.7); if (e % 2) halos.warm.push([S[0], S[1] + .4, S[2]]); }
      halos.white.push(F(0, 5, RD + 1.6), F(2.6, 12, RD + 1)); done(o, "Buddenturm");
      /* brauner Wegweiser am linken Fahrbahnrand */
      var sg = own(), i = V(11.62), Q = along(i, -(P_(i).wall + 2.6)); [-1.5, 1.5].forEach(function (u) { sg.b.box(Q, u, -1, 0, .12, 3.3, .12, 0x4a4e50); }); sg.b.box(Q, 0, 1.2, .08, 3.9, 1.1, .12, 0x5a3420); label("BUDDENTURM", Q(0, 1.75, .12), P_(i).h + (BK ? 0 : Math.PI), 3.7, .92, "#fff4dc", "#6a3f26"); done(sg, "Turmschild", true);
    })();
    (function cottageRow() {
      /* kleine Wohnhäuser mit Satteldach, Gartentür, Hecke und Licht in den Fenstern */
      function house(X, Z, tx, tz, wall, roof, brick, ax) {
        if (!clear(X, Z, 7)) return; var dx = tx - X, dz = tz - Z, l = Math.hypot(dx, dz); dx /= l; dz /= l; var y = hgt(X, Z), F = frame(X + dx * 4.4, y, Z + dz * 4.4, dx, dz), ch = chunk(X, Z), B = ch.b, G = ch.g, W = ax ? 8.2 : 10.4, D = ax ? 10.4 : 8.4, H = 3.7, rh = ax ? 5.2 : 4.6, sd = (Math.abs(X * 7 + Z * 13) % 97) / 97, kd = [brick ? 8 : 0, sd, 4, .4], e;
        taken.push([X, Z, 8]); cottages.push([X, Z]);
        B.box(F, 0, -4, .1, W + .2, 4.35, D + .2, 0x5c5048); B.box(F, 0, .3, 0, W, H, D, wall, kd); B.gable(F, 0, H + .3, 0, W, D, rh, ax ? 1 : 0, roof, [9, sd, 4], wall, kd, .55); B.box(F, W * .27, H + 1.4, -D * .55, .8, rh - .2, .8, 0x7a4636, [8, sd, 4]);
        /* Tür mit Stufe und Lampe, Sprossenfenster mit Läden */
        relief(B, F, 0, .3, .05, 1.5, 2.5, 0xf0ebe0, .9); relief(B, F, 0, .3, .1, 1.14, 2.2, [0x2a5a48, 0x7a2c22, 0x2a4a72][Math.floor(sd * 3)], 1); B.box(F, 0, -.1, 1.1, 2, .34, 1.1, 0xa89c8a); G.box(F, .95, 2.3, .22, .2, .32, .18, 0xffd090, 1.5); halos.warm.push(F(.95, 2.4, .5));
        [-1, 1].forEach(function (s) { var u = s * W * .32; relief(B, F, u, 1.1, .05, 1.76, 1.7, 0xf4f0e6, 1); relief(G, F, u, 1.22, .09, 1.46, 1.44, 0xffc878, .85); B.box(F, u, 1.18, .14, .09, 1.5, .06, 0xf4f0e6); B.box(F, u, 1.92, .14, 1.5, .08, .06, 0xf4f0e6); [-1, 1].forEach(function (g) { relief(B, F, u + g * 1.2, 1.08, .07, .5, 1.74, [0x3c6a52, 0x8a3a2c, 0x3a5a84][Math.floor(sd * 3)], 1); }); });
        if (ax) { relief(B, F, 0, H + 1, .07, 1.6, 1.7, 0xf4f0e6, 1); relief(G, F, 0, H + 1.14, .11, 1.3, 1.42, 0xffb860, .7); B.box(F, 0, H + 1.1, .16, .08, 1.5, .06, 0xf4f0e6); }
        /* Vorgarten: Weg, Hecke, zwei Beete */
        B.quad(F(-.8, .06, 6), F(.8, .06, 6), F(.8, .1, 1), F(-.8, .1, 1), 0xa09684); [-1, 1].forEach(function (s) { B.box(F, s * (W * .28 + 1), -.6, 6.4, W * .5, 1.5, .8, 0x3f6630); B.box(F, s * (W * .5 + 1.2), -.6, 6.2, .8, 1.5, 6.4, 0x456e34); for (e = 0; e < 3; e++) B.box(F, s * (1.7 + e * 1.1), -.1, 1.3, .8, .5, .7, [0xd8485a, 0xf0c040, 0xb868c8][(e + (s > 0 ? 1 : 0)) % 3]); });
      }
      [[-1003, -633, -992, -602, 0xf0e8d8, 0x9a4632, 0, 1], [-893, -634, -888, -570, 0x9c5442, 0x4e4a4c, 1, 1], [-868, -626, -872, -580, 0xe8dcc0, 0xa24a32, 0, 0],
        [-1001, -562, -985, -596, 0x9a4e3c, 0x54484a, 1, 0], [-983, -545, -966, -580, 0xf2ecdf, 0x9c4430, 0, 1], [-968, -521, -958, -560, 0xa65a46, 0x7a3a2c, 1, 0], [-897, -533, -900, -566, 0xeee4cc, 0x94422e, 0, 1], [-873, -548, -882, -574, 0x9a5040, 0x504648, 1, 0], [-880, -516, -888, -560, 0xf0e8dc, 0xa04a34, 0, 0], [-850, -562, -858, -590, 0xe6dac4, 0x8c402e, 0, 1]].forEach(function (h) { house.apply(null, h); });
    })();
    (function kiepenkerl() {
      /* Der wandernde Händler mit der Kiepe auf dem Rücken, Bronze auf Sandstein */
      var X = -822, Z, dx = -.93, dz = .37; for (Z = -600; Z < -570 && !clear(X, Z, 7); Z++);
      var y = hgt(X, Z) + .1, F = frame(X, y, Z, dx, dz), o = own(), B = o.b, G = o.g, ST = 0xcdb890, BZ = 0x5a6a4e, B2 = 0x6e7a58, BR = 0x6a5236, kb = [0, 0, 4, .75], S = 1.75, e; taken.push([X, Z, 11]);
      [[6.4, .35], [5.2, .7], [4, 1.05]].forEach(function (r) { B.drum(F, 0, -1, 0, r[0], r[0], 1 + r[1], 8, 0xb0a084, [7, .2, 4, .8]); }); B.box(F, 0, 1.05, 1.7, 3.4, .5, 3.4, ST, [0, 0, 4, 1]); B.box(F, 0, 1.55, 1.35, 2.7, 3.2, 2.7, ST, [7, .3, 4, 1]); B.box(F, 0, 4.75, 1.6, 3.2, .45, 3.2, 0xe0d0a8, [0, 0, 4, 1], 1, { floor: true });
      var K = function (a, b, d) { return F(a * S, 5.2 + b * S, d * S); };
      [-.24, .24].forEach(function (s, n) { B.drum(K, s, 0, n ? .26 : -.14, .15, .17, 1.0, 8, BZ, kb); B.box(K, s, 0, (n ? .26 : -.14) + .34, .26, .16, .52, BR, kb); }); B.drum(K, 0, .85, .02, .46, .34, .7, 12, B2, kb); B.drum(K, 0, 1.5, .02, .34, .40, .62, 12, B2, kb); B.drum(K, 0, 2.12, .02, .40, .14, .16, 12, B2, kb);
      B.drum(K, 0, 2.24, .05, .13, .17, .12, 10, BZ, kb); B.drum(K, 0, 2.34, .06, .17, .17, .28, 10, 0x7a7458, kb); B.drum(K, 0, 2.60, .06, .36, .34, .05, 14, BZ, kb); B.drum(K, 0, 2.64, .06, .20, .17, .24, 12, BZ, kb); B.box(K, .12, 2.36, .40, .05, .05, .30, BR, kb); B.box(K, .12, 2.36, .46, .09, .15, .09, BR, kb);
      /* Kiepe */ B.box(K, 0, 1.05, -.36, .92, 1.42, .52, BR, kb, 1, { floor: true }); for (e = 0; e < 5; e++) B.box(K, 0, 1.1 + e * .28, -.33, .98, .08, .60, 0x86683e, kb, 1, { floor: true }); B.drum(K, -.2, 2.45, -.62, .2, .1, .22, 7, 0xb8a27a, kb); B.drum(K, .2, 2.45, -.62, .22, .08, .26, 7, 0x8a7048, kb);
      /* Arme und Stock */ c.struts([[K(-.42, 2.0, .04), K(-.62, 1.5, .22), .2 * S, .2 * S], [K(-.62, 1.5, .22), K(-.60, 1.36, .56), .17 * S, .17 * S], [K(.42, 2.0, .04), K(.52, 1.55, .20), .2 * S, .2 * S], [K(.52, 1.55, .2), K(.20, 1.62, .48), .17 * S, .17 * S], [K(-.60, 2.0, .56), K(-.64, 0, .60), .07 * S, .07 * S]], new T.MeshStandardMaterial({ color: BZ, roughness: .58, metalness: .35, emissive: 0x4a3a1c, emissiveIntensity: .28 }), BX);
      label("KIEPENKERL", F(0, 3.2, 1.42), Math.atan2(dx, dz), 2.3, .5, "#3a2a18", "#cdb890"); for (e = 0; e < 4; e++) { var a = e * 1.571 + .785, L = F(Math.sin(a) * 3.4, .5, Math.cos(a) * 3.4); G.box(frame(L[0], L[1], L[2], 0, 1), 0, 0, .2, .44, .26, .4, 0xffc878, 1.7); halos.warm.push(L); } for (e = 0; e < 7; e++) people.push([F(Math.sin(e * .9) * 8, 0, Math.cos(e * .9) * 8), e * .9 + 3.14]);
      done(o, "Kiepenkerl");
    })();
    /* ================= 5 Aasee: Seebrücke, Stege, Boote, Ballons ================= */
    var floats = [], balloons = [];
    (function lake() {
      var a = V(SEEB[0]), b = V(SEEB[1]), o = own(), B = o.b, G = o.g, wood = 0x8a6a48; deck(a, b, darkM, 1.6);
      for (i = a + 2; i < b; i += 5) { q = P[i]; if (hgt.shore(q.p.x, q.p.z) > 4) continue; var F = frame(q.p.x, 0, q.p.z, -q.t.x, -q.t.z); [-.8, -.27, .27, .8].forEach(function (e) { B.drum(F, e * q.wall, -5, 0, .45, .45, q.p.y + 3.6, 7, 0x6a5442); }); }
      [-1, 1].forEach(function (s) { for (i = a; i < b; i += 4) { q = P[i]; var F = along(i, s * (q.wall + 1.1)); B.box(F, 0, -.4, 0, .12, 4.4, .12, 0x2a2e30); G.box(F, 0, 4, .2, .42, .5, .42, 0xffe0a8, 1); halos.warm.push(F(0, 4.2, 0)); } });
      /* Stege */ [[-1030, 246, 0], [-870, 240, 0], [-1340, 190, 1]].forEach(function (p) { var F = p[2] ? frame(p[0], 0, p[1], -.82, .57) : frame(p[0], 0, p[1], 0, 1); B.box(F, 0, .7, 34, 3, .22, 40, wood, null, 1, { floor: true }); B.box(F, 0, .7, 36, 14, .22, 3, wood, null, 1, { floor: true }); for (var e = 0; e < 5; e++) [-1.4, 1.4].forEach(function (x) { B.drum(F, x, -3, 2 + e * 8, .14, .14, 4.8, 6, 0x5a4634); }); G.box(F, 0, 1.7, 33, .2, .25, .2, 0xffd8a0, 1); halos.warm.push(F(0, 1.9, 33)); });
      /* Die drei weißen Kugeln liegen im Dreieck zwischen Ufer und Abkürzung. */
      var balls=[[-1278,197],[-1290,178],[-1276,175]], ballGeo=new T.SphereGeometry(2.36,MOB?16:30,MOB?10:18);
      var normal=ballGeo.attributes.normal, tones=[];
      for(var l=0;l<normal.count;l++){
        var occlusion=.31+.69*ss(-.88,.41,normal.getY(l));
        tones.push(occlusion,occlusion,occlusion*.98);
      }
      ballGeo.setAttribute("color",new T.Float32BufferAttribute(tones,3));
      var ballMat=new T.MeshStandardMaterial({vertexColors:true,color:0xfff9ef,roughness:.86,emissive:0xd9d8e6,emissiveIntensity:.08});
      emis.push([ballMat,.105,1]);
      balls.forEach(function(p,n) {
        var x=p[0],z=p[1],h=hgt(x,z), f=frame(x,h,z,0,1);
        var m=new T.Mesh(ballGeo,ballMat);
        m.position.set(x,h+2.17,z); m.userData.cast=true; m.name="Aaseekugel "+(n+1); c.group.add(m);
        taken.push([x,z,5.3]);
        B.drum(f,0,-.8,0,1.55,1.37,.84,12,0x354323);
        /* flacher Kontaktschatten auf der geneigten Wiese */
        for(var t=0;t<14;t++) {
          var a=PI2*t/14, b=PI2*(t+1)/14;
          function foot(u){var xx=x+1.66*Math.sin(u),zz=z+1.66*Math.cos(u);return [xx,hgt(xx,zz)+.08,zz];}
          B.tri(foot(a),foot(b),f(0,.1,0),0x293d1a);
        }
      });
      if(!MOB) [[-1030,246,0],[-870,240,0],[-1340,190,1]].forEach(function(p){
        var f=p[2]?frame(p[0],0,p[1],-.82,.57):frame(p[0],0,p[1],0,1);
        for(var a=0;a<39;a++) B.box(f,0,.92,34-a,3.09,.088,.94,a%3?0xab8053:0x916a45);
        [-5.95,5.95].forEach(function(x){
          B.drum(f,x,-2,34.4,.16,.14,4.2,6,0x5d4434);
          G.box(f,x,2.2,34.56,.32,.24,.32,0xffcf88,.83);
        });
      });
      /* Seeterrassen: Glaspavillon mit Flugdach am Ufer */
      (function () { var x = -1062, z = 262, F = frame(x, 1.2, z, 0, -1); taken.push([x, z, 26]); B.box(F, 0, -4, 4, 46, 4.2, 24, 0xa89c88, [7, .3, 4]); B.box(F, 0, .2, 0, 38, 4.6, 14, 0x3a4046, [3, .2917, 4]); B.box(F, 0, 4.8, 3, 46, .5, 22, 0xd8d2c4, null, 1, { floor: true }); G.box(F, 0, 4.7, 3.05, 46, .10, .06, 0xffc070, 1); for (var e = -3; e <= 3; e++) halos.warm.push(F(e * 6, 2.6, 1.5)); label("SEETERRASSEN", F(0, 6.1, 1), Math.PI, 16, 1.7, "#ffd890"); for (e = 0; e < 26; e++) sitters.push([F(-20 + R() * 40, .2, 1.2 + R() * 2), R() * 6.3]); })();
      // Segeltuch über der Seeterrasse. Die hohen Ecken ziehen die Membran
      // zwischen den seitlichen Pfosten hoch, die Tiefpunkte liegen am Dach.
      (function sails(){
        var F=frame(-1062,1.2,262,0,-1);
        for(var bay=-1;bay<=1;bay++){
          var center=bay*14.25,count=MOB?5:9;
          function sail(u,d){return F(center+u*7.07,5.39+(d?5.9:1.04)*u*u+(d?0:1.27),d?2.45:-15);}
          for(var j=0;j<count;j++){
            var a=j*2/count-1,b=(j+1)*2/count-1;
            var p=sail(a,1),q=sail(b,1),r=sail(b,0),t=sail(a,0);
            B.quad(p,q,r,t,0xf2e5cf,1.03);B.quad(t,r,q,p,0xe0c39b,.8);
            G.quad([p[0],p[1]-.12,p[2]], [q[0],q[1]-.12,q[2]],q,p,0xffcb81,1.18);
          }
          for(j=-1;j<2;j++){
            B.box(F,center+j*4.4,.15,2.4,.15,4.6,.15,0x42322e);
            G.box(F,center+j*4.4,4.3,2.48,.5,.28,.5,0xffcd86,1.18);
          }
        }
        for(var j=0;j<=3;j++){
          var x=(j-1.5)*14.25;
          B.drum(F,x,.1,2.45,.19,.09,11.38,6,0x51413a);
          G.box(F,x,11.5,2.61,.26,.23,.26,0xffdd9d,1.28);
        }
      })();
      done(o, "Seebrücke");
      /* Segelboote, Tretboote und Schwäne: eigene kleine Körper, die langsam treiben */
      function boat(kind, x, z, col) { var tb = new Town(), g = new Glow(), F = frame(0, 0, 0, 0, 1); if (kind === 0) { tb.quad(F(-3, .7, .9), F(2, .7, .9), F(2, 0, .4), F(-3, 0, .4), 0xf0ece4); tb.quad(F(2, .7, -.9), F(-3, .7, -.9), F(-3, 0, -.4), F(2, 0, -.4), 0xf0ece4); tb.quad(F(2, .7, .9), F(3.6, .8, 0), F(2, 0, 0), F(2, 0, .4), 0xf0ece4); tb.quad(F(3.6, .8, 0), F(2, .7, -.9), F(2, 0, -.4), F(2, 0, 0), 0xf0ece4); tb.quad(F(-3, .7, .9), F(3.4, .7, .2), F(2, .7, -.9), F(-3, .7, -.9), 0xa87848); tb.box(F, .4, .6, .06, .12, 8, .12, 0xb89868);
          tb.box(F,-.25,.78,.62,1.78,.44,1.24,0xf5ebd6);
          tb.box(F,-.22,.93,.64,1.49,.18,1.28,0x344757);
          tb.box(F,.4,8.35,.04,.99,.33,.06,col);
          if(!MOB){
            tb.box(F,-1.23,1.27,.05,3.41,.09,.11,0x694e37);
            [-1,1].forEach(function(a){tb.box(F,-.52,.54,.93*a+.028,4.82,.095,.056,col);});
          }
           [[.55, 3.3, 1], [-2.9, .3, 0]].forEach(function (s) { var A = F(s[0], 1.4, 0), D = F(s[1], 1.5, .3), E = F(.4, s[2] ? 7 : 8.3, 0); tb.tri(A, D, E, s[2] ? 0xf6f2ea : col); tb.tri(D, A, E, s[2] ? 0xf6f2ea : col); }); }
        else { tb.box(F, 0, 0, 1, 2.6, .55, 2, col); tb.box(F, -.4, .55, .8, 1.2, .5, 1.6, 0xf0ece4); tb.box(F, 1.3, .3, .2, .4, 1.5, .4, 0xf6f4ee); tb.box(F, 1.5, 1.7, .22, .7, .42, .44, 0xf6f4ee); tb.box(F, 1.95, 1.78, .1, .3, .18, .2, 0xe8862a); g.box(F, -1.2, .6, .1, .15, .3, .2, 0xffd080, .8); }
        var gr = new T.Group(); gr.add(tb.mesh(plainM)); var gm = g.mesh(glowM); if (gm) gr.add(gm); gr.scale.setScalar(kind ? 1.3 : 1.6); c.group.add(gr); floats.push({ g: gr, x: x, z: z, a: R() * 6.28, r: kind ? 7 + R() * 8 : 14 + R() * 26, w: (kind ? .05 : .035) * (R() < .5 ? -1 : 1), k: kind }); }
      [[-880, 300], [-940, 340], [-1010, 372], [-1120, 330], [-1190, 300], [-1282, 322], [-1060, 440], [-1415, 185], [-840, 400], [-1430, 70], [-1160, 420]].forEach(function (p, n) { if (MOB && n % 2) return; boat(0, p[0], p[1], [0xc8342c, 0x2a6ab8, 0xe8b42c, 0xf4f0e8][n % 4]); });
      [[-945, 221], [-920, 262], [-990, 286], [-1040, 300], [-1100, 290], [-1210, 291], [-946, 160]].forEach(function (p, n) { boat(1, p[0], p[1], [0xc8342c, 0x3a8ad0, 0xe8b42c][n % 3]); });
      c.ticks.push(function (t) { floats.forEach(function (f) { var a = f.a + t * f.w; f.g.position.set(f.x + Math.cos(a) * f.r, .02 + Math.sin(t * 1.3 + f.a * 5) * .07, f.z + Math.sin(a) * f.r * .6); f.g.rotation.set(Math.sin(t * .9 + f.a) * .04, -a - (f.w > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(t * .7 + f.a) * .05); }); });
      /* Heißluftballons über dem See: abends bunt, nachts glühen sie im Takt der Brenner */
      var bt = c.tex(cv(1024, 256, function (x) { [["#c8342c", "#f4efe2", "#e8b42c"], ["#1c4a8a", "#5ab0e0", "#f4efe2"], ["#e87a2a", "#f8d050", "#c8342c"], ["#3a7a4a", "#f4efe2", "#a8d060"]].forEach(function (p, n) { for (var i = 0; i < 12; i++) { x.fillStyle = p[i % 3 === 2 ? 2 : i % 2]; x.fillRect(n * 256 + i * 21.4, 0, 22, 256); } x.fillStyle = p[0]; x.fillRect(n * 256, 108, 256, 34); x.fillStyle = p[1]; for (i = 0; i < 12; i++) { x.beginPath(); x.moveTo(n * 256 + i * 21.4, 142); x.lineTo(n * 256 + i * 21.4 + 10.7, 108); x.lineTo(n * 256 + i * 21.4 + 21.4, 142); x.fill(); } }); }), 1, 1);
      [[-1090, 96, 420, 0, 1.1], [-1240, 74, 330, 1, .9], [-930, 118, 520, 2, 1.2], [-1390, 130, 130, 3, 1], [-1010, 58, 620, 1, .8], [-1340, 62, -120, 2, .85], [-760, 142, 380, 0, .8]].forEach(function (p, n) { if (MOB && n > 4) return; var pr = [], e, g; for (e = 0; e <= 14; e++) { var u = e / 14, r = u < .62 ? 9 * Math.sin(Math.pow(u / .62, .72) * 1.5708) : 9 * Math.pow(Math.max(0, Math.cos((u - .62) / .38 * 1.5708)), .8); pr.push(new T.Vector2(Math.max(e ? .02 : 1.3, e ? Math.max(r, e < 4 ? 1.3 + e * 1.9 : 0) : 1.3), u * 21)); } g = new T.LatheGeometry(pr, 24); var uv = g.attributes.uv; for (e = 0; e < uv.count; e++) uv.setXY(e, (uv.getX(e) * .996 + .002 + p[3]) / 4, uv.getY(e)); var m = new T.MeshLambertMaterial({ map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0, side: T.DoubleSide }), G0 = new T.Group(); G0.add(new T.Mesh(g, m)); var bk = new Town(), F = frame(0, 0, 0, 0, 1); bk.box(F, 0, -5.2, .9, 1.8, 1.4, 1.8, 0x8a5a30); [[-.8, .8], [.8, .8], [-.8, -.8], [.8, -.8]].forEach(function (z) { bk.box(F, z[0], -3.8, z[1], .07, 4, .07, 0x3a2a1a); }); G0.add(bk.mesh(plainM)); G0.scale.setScalar(p[4]); c.group.add(G0); balloons.push({ g: G0, m: m, x: p[0], y: p[1], z: p[2], a: n * 1.7 }); });
    })();

    /* Fassadenrelief im vorhandenen Stadt-Mesh. Keine eigenen Materialien pro Fenster. */
    function relief(B, F, x, y, z, w, h, color, light) {
      var a=F(x-w/2,y,z), b=F(x+w/2,y,z), c=F(x+w/2,y+h,z), d=F(x-w/2,y+h,z);
      if(B instanceof Glow) B.quad(a,b,c,d,color,light);
      else B.quad(a,b,c,d,color,1,[0,0,4,light || 0],[0,y,w,y+h]);
    }
    function dial(B, F, x, y, z, radius, rim, fill, clock) {
      var first=B.f.length, m = MOB ? 16 : 28, k = [0,0,4,.86];
      function point(a,r,d) { return F(x+Math.cos(a)*radius*r,y+Math.sin(a)*radius*r,z+d); }
      for (var i=0; i<m; i++) {
        var a=i*PI2/m, b=(i+1)*PI2/m;
        B.quad(point(a,1,.04),point(b,1,.04),point(b,.85,.04),point(a,.85,.04),rim,1,k);
        B.tri(F(x,y,z),point(a,.86,0),point(b,.86,0),fill,1,[0,0,4,.15]);
      }
      if (!clock) { nearDetail(B,first); return; }
      function hand(a,r,l,w,d) {
        B.quad(point(a-w,r,d),point(a-w,l,d),point(a+w,l,d),point(a+w,r,d),rim,1,[0,0,4,1.6]);
      }
      for (i=0;i<12;i++) hand(i*PI2/12,.64,.78,i%3?.03:.055,.055);
      hand(2.62,.02,.51,.085,.07); hand(.54,.02,.7,.045,.08); nearDetail(B,first);
    }
    /* Dunkle Nische mit vorspringender Archivolte, auf allen Turmseiten verwendbar. */
    function roundArch(B,F,x,y,z,w,h,stone,glass) {
      var r=w*.5, t=w*.105, top=y+h-r, m=MOB?6:10, k=[0,0,4,.74];
      relief(B,F,x,y,z,w,h-r,glass,.08);
      var first=B.f.length;
      [-1,1].forEach(function(s) { B.box(F,x+s*(r+t*.5),y,z+.16,t,h-r,.22,stone,k); });
      function at(a,r,d) { return F(x+r*Math.cos(a),top+r*Math.sin(a),z+d); }
      for(var i=0;i<m;i++) {
        var a=Math.PI*i/m,b=Math.PI*(i+1)/m;
        B.tri(F(x,top,z),at(a,r,0),at(b,r,0),glass);
        B.quad(at(a,r+t,.16),at(b,r+t,.16),at(b,r,.16),at(a,r,.16),stone,i%2?.91:1,k);
        B.quad(at(a,r,.16),at(b,r,.16),at(b,r,0),at(a,r,0),stone,.48);
      }
      B.box(F,x,y-.18,z+.20,w+t*3,.20,.31,stone,k);
      nearDetail(B,first);
    }

    /* ================= 6 Schloss: Backstein und Sandstein, Mittelrisalit mit Laterne ================= */
    (function palace() {
      var X = -1322, Z = -278, y = hgt(X + 14, Z) + .3, SC = 1.24, F0 = frame(X, y, Z, 1, 0), F = function (a, b, d) { return F0(a * SC, b * SC, d * SC); }, o = own(), B = o.b, G = o.g, BR = 0x9c4c38, ST = 0xd9c69c, RF = 0x474b52, fl = .85, H = 15.6, e; reserve(X - 8, Z - 86, X - 8, Z + 86, 24); reserve(X + 26, Z - 60, X + 26, Z + 60, 12);
      function wing(x, z, w, d, q) { B.box(F, x, -3, z + .25, w + .5, 4, d + .5, ST, [7, .3, 4, fl]); B.box(F, x, 1, z, w, H - 1, d, BR, [11, q, 4, fl], 1, { base: -1 }); B.box(F, x, H, z + .7, w + 1.4, .9, d + 1.4, ST, [0, .1, 4, fl], 1, { floor: true }); B.hip(F, x, H + .9, z, w, d, 4.6, 1.7, 1.7, RF, [10, q, 4], .5); B.hip(F, x, H + 5.5, z - 1.7, w - 3.4, d - 3.4, 2, 4, d / 2 - 1.8, RF, [10, q, 4]); for (var g = -1; g <= 1; g += 2) [0, 1].forEach(function (b) { B.box(F, x + g * (w / 2 - .7), 1, z + .12 - b * (d + .24 - 1), 1.7, H - 1, 1, ST, [7, .2, 4, fl], 1, { base: 0 }); }); var m = Math.floor(w / 6.8); for (g = 0; g < m; g++) { var gx = x - w / 2 + (g + .5) * w / m; B.box(F, gx, H + 1.5, z + .1, 1.7, 2.1, 1.8, ST, [1, .4, 4]); B.gable(F, gx, H + 3.6, z + .2, 2.1, 2, .8, 1, RF, [10, .3, 4], ST, [0, 0, 0], .1); } }
      wing(-32, 0, 46, 17, .611); wing(32, 0, 46, 17, .612); [-1, 1].forEach(function (s) { wing(s * 60, 22, 19, 39, .613 + s * .001);
        /* Die Kopfbauten begrenzen den Ehrenhof. Tiefe Sandsteingesimse vor rotem Backstein. */
        var x=s*60;
        B.box(F,x,1,23,11,15,2,BR,[11,.54,4,1],1,{base:-1});
        B.box(F,x,15.92,23.5,12,.64,2.4,ST,[0,0,4,.85],1,{floor:true});
        B.hip(F,x,16.56,23.3,12,10,5.46,3.8,3.65,RF,[10,.36,4],.3);
        [-1,1].forEach(function(side){
          B.box(F,x+side*5,1,23.34,1.12,15.1,.68,ST,[7,.2,4,1.1]);
          B.drum(F,x+side*5,16.56,22.94,.45,.06,2.48,7,ST,[0,0,4,1]);
        });
        dial(B,F,x,13.83,23.42,1.48,0xf2deb3,0x68422c,false);
        for(var n=0;n<3;n++) {
          var p=s*(14.3+n*13.38);
          B.box(F,p,1,.43,.84,14.6,.6,ST,[7,.4,4,.88]);
          B.box(F,p,14.56,.74,1.41,.84,.83,ST,[0,0,4,1.12]);
          if(!MOB) for(var j=0;j<3;j++) {
            var px=p+s*(1.9+3.33*j);
            B.box(F,px,10.05,.32,2.26,.24,.46,0xf1dfbd,[0,0,4,.71],1,{floor:true});
            B.tri(F(px-1.09,10.3,.24),F(px+1.09,10.3,.24),F(px,11.02,.24),ST,1,[0,0,4,.83]);
          }
        }
         /* abgerundete Ecken aus Sandstein */ B.drum(F, s * 49.5, -2, 2.4, 3.6, 3.6, H + 2, 12, ST, [7, .33, 4, fl]); B.drum(F, s * 49.5, H, 2.4, 4.1, 4.1, .9, 12, ST, [0, 0, 4, fl]); B.drum(F, s * 49.5, H + .9, 2.4, 3.8, .4, 4.4, 12, RF, [10, .2, 4]); });
      /* Mittelbau: ganz aus Sandstein, geschwungener Giebel, Turmlaterne */
      B.box(F, 0, -3, 4.4, 23, 4, 22, ST, [7, .3, 4, 1]); B.box(F, 0, 1, 4, 22, H + 1.4, 21, ST, [11, .6171, 4, 1], 1, { base: -1 }); for (e = 0; e < 6; e++) B.drum(F, -10 + e * 4, 1, 4.5, .55, .5, H + .8, 8, 0xe6d6ae, [0, 0, 4, 1]); B.box(F, 0, H + 2.4, 4.8, 23.4, 1, 22, ST, [0, 0, 4, 1], 1, { floor: true });
      var pt = [[-10, 0], [-8, 2.4], [-5, 3.4], [-3.4, 5.4], [0, 6.4], [3.4, 5.4], [5, 3.4], [8, 2.4], [10, 0]]; for (e = 0; e < 8; e++) { var A = pt[e], D = pt[e + 1]; B.quad(F(A[0], H + 3.4, 4.4), F(D[0], H + 3.4, 4.4), F(D[0], H + 3.4 + D[1], 4.4), F(A[0], H + 3.4 + A[1], 4.4), ST, 1, [7, .4, 4, 1], [A[0], 18, D[0], 18 + D[1]]); B.quad(F(A[0], H + 3.4 + A[1], 4.4), F(D[0], H + 3.4 + D[1], 4.4), F(D[0], H + 3.4 + D[1], 2.6), F(A[0], H + 3.4 + A[1], 2.6), 0xe6d6ae); }
      dial(B,F,0,H+6.1,4.62,2.16,0xf3cf73,0x322c34,true);
      for(e=0;e<8;e++) {
        var a=pt[e],b=pt[e+1];
        B.quad(F(a[0],H+3.4+a[1],4.7),F(b[0],H+3.4+b[1],4.7),
          F(b[0],H+3.86+b[1],4.7),F(a[0],H+3.86+a[1],4.7),0xf3dfb2,1,[0,0,4,.92]);
      }
      [-1,1].forEach(function(side) {
        roundArch(B,F,side*4,.94,4.81,3.04,5.02,0xf0dcb3,0x412b2a);
        relief(G,F,side*4,1.18,4.86,2.7,3.41,0xffbc64,.31);
        for(var i=0;i<3;i++) {
          var x=side*(2+i*4);
          B.box(F,x,1,5.26,1.4,1.2,1.47,ST,[7,.2,4,1]);
          B.box(F,x,H+1.34,5.28,1.34,.88,1.4,ST,[0,0,4,1]);
          B.drum(F,x,H+3.55,3.2,.45,.21,1.54,8,0xf1dfbc,[0,0,4,.68]);
        }
      });
      B.box(F,0,6.7,6.93,11.24,.47,3.14,ST,[0,0,4,1],1,{floor:true});
      B.box(F,0,8.36,6.99,11.37,.23,.43,0xf1dcb6,[0,0,4,.85]);
      for(e=-9;e<=9;e++) B.drum(F,e*.61,7.17,6.76,.17,.1,1.2,5,ST,[0,0,4,.9]);
      B.hip(F, 0, H + 3.4, 2.4, 22, 19, 6, 4, 4, RF, [10, .5, 4], .4); B.drum(F, 0, H + 9, -7, 4.6, 4.2, 4, 8, ST, [0, 0, 4, 1]); B.drum(F, 0, H + 13, -7, 3.4, 3.4, 5.4, 8, ST, [5, .33, 4, 1]); B.drum(F, 0, H + 18.4, -7, 4, 4, .7, 8, ST); B.drum(F, 0, H + 19.1, -7, 3.6, 1.5, 3.2, 8, 0x5f9a86, [10, .2, 4, .6]); B.drum(F, 0, H + 22.3, -7, 1.3, 1.3, 2.6, 8, ST, [0, 0, 4, 1]); B.drum(F, 0, H + 24.9, -7, 1.7, .1, 4, 8, 0x5f9a86, [10, .2, 4, .6]); B.box(F, 0, H + 28.8, -6.9, .3, 2.4, .2, 0xe8b42c); G.box(F, 0, H + 14.4, -3.5, 2, 2.4, .1, 0xffcf80, .9);
      B.arch(F, 0, .9, 4.5, 3.6, 3.4, 6.2, .8, 0xe6d6ae, [0, 0, 4, 1], 1.6, 8); G.quad(F(-1.6, .9, 4.08), F(1.6, .9, 4.08), F(1.6, 5.4, 4.08), F(-1.6, 5.4, 4.08), 0xffc070, .75);
      /* Freitreppe, Balustrade, Buchsbeete, Kandelaber */
      for (e = 0; e < 5; e++) B.box(F, 0, -.3 + e * .24, 9 - e * .8, 12 - e * .7, .28, 5, 0xc8bca4); [-1, 1].forEach(function (s) { for (var g = 0; g < 3; g++) { B.box(F, s * (18 + g * 11), 0, 16, 8, .8, 1, 0x3a5a2c); B.box(F, s * (18 + g * 11), 0, 11, 8, .8, 1, 0x3a5a2c); B.box(F, s * (18 + g * 11), 0, 14.4, 6, .5, 2.6, g % 2 ? 0xb8383a : 0xd8a83a); } for (g = 0; g < 4; g++) { var L = F(s * (12.5 + g * 11), 0, 18); B.box(F, s * (12.5 + g * 11), 0, 18, .18, 4, .18, 0x2a2e30); G.box(F, s * (12.5 + g * 11), 4, 18.25, .6, .7, .6, 0xffdca0, 1); halos.warm.push([L[0], L[1] + 4.3, L[2]]); } });
      done(o, "Schloss");
    })();

    /* ================= 7 Dom: zwei Westtürme, Langhaus, Querhaus mit großem Maßwerkfenster ================= */
    (function cathedral() {
      var X = -664, Z = -667, y = hgt(X, Z + 10) + .25, F = frame(X, y, Z, 0, 1), o = own(), B = o.b, G = o.g, ST = 0xcdb68a, S2 = 0xbda678, CU = 0x6aa890, kd = [7, .417, 4, 1.48], cu = [10, .3, 4, .42], e;
      reserve(X - 62, Z - 15, X + 62, Z - 15, 21);
      /* Vor dem Dom steht nichts: Schon beim Einbiegen auf den Platz ist die ganze Westfassade zu sehen */
      [-706, -688, -670, -652, -640].forEach(function (z) { reserve(-856, z, X - 68, z, 13); });
      function win(x, y, z, w, h, sd) { B.quad(F(x - w / 2, y, z), F(x + w / 2, y, z), F(x + w / 2, y + h, z), F(x - w / 2, y + h, z), ST, 1, [12, sd, 4, 1.38], [0, 0, 1, 1]); }
      function glowDisc(K, cx, cy, cz, rad, seg, col, b) {
        var c0 = K(cx, cy, cz);
        for (var j = 0; j < seg; j++) {
          var a0 = j * PI2 / seg, a1 = (j + 1) * PI2 / seg;
          G.quad(c0, K(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad, cz), K(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad, cz), c0, col, b);
        }
      }
      /* Westansicht liegt quer zur Längsachse. Rundbogenpaare und tiefe Schallöffnungen. */
      function tower(x,z) {
        var west=function(a,b,d){ return F(x-7.5-d,b,z-7.5+a); };
        var south=function(a,b,d){ return F(x+a,b,z+d); };
        var east=function(a,b,d){ return F(x+7.5+d,b,z-7.5-a); };
        B.box(F,x,-3,z,15,41,15,ST,kd,1,{base:0});
        [west,south,east].forEach(function(K,n) {
          if(n===1 && z<0) return;
          [-1,1].forEach(function(s) {
            var trim=[7,.25,4,1.62];
            B.box(K,6.82*s,-2,.45,1.25,40.5,.57,0xe2cfa5,trim);
            B.box(K,s*3.1,-1,.19,.63,14,.32,S2,kd);
            roundArch(B,K,s*2.85,15.7,.08,3.18,6.6,0xe3cfa3,0x423930);
            if(n<2) relief(G,K,s*2.85,15.9,.11,2.65,4.15,0xdc8838,.18);
            B.box(K,s*2.85,15.63,.37,.27,5.58,.36,ST,trim);
            for(var a=0;a<2;a++) {
              var dx=s*(1.44+2.88*a);
              roundArch(B,K,dx,26.24,.08,2.16,6.67,0xead6ac,0x24212b);
              if(n<2) relief(G,K,dx,26.4,.10,1.72,4.1,0xc9742c,.11);
              if(!MOB) for(var j=0;j<5;j++) relief(B,K,dx,26.7+j*.83,.15,2.09,.16,0x674e39,.22);
            }
          });
          roundArch(B,K,0,6.1,.09,1.52,4.64,0xd5be95,0x46392e);
          if(n<2) relief(G,K,0,6.3,.11,1.18,3.05,0xe09242,.22);
          for(var a=-3;a<=3;a++) roundArch(B,K,a*1.76,35.22,.13,1.21,1.81,0xd9c298,0x94764e);
          B.tri(K(-7.48,39,.09),K(7.48,39,.09),K(0,46.6,.09),ST,1,kd,[0,39,15,46.6]);
          dial(B,K,0,41.45,.17,1.22,0xe4cc9d,0x5a4b41,false);
          if(n<2) {
            /* Bodenstrahler an den Turmpfeilern für warme Architektur-Anstrahlung */
            [-4.6,4.6].forEach(function(ux){
              B.box(K,ux,.05,1.35,.72,.38,.52,0x2c2e32);
              G.box(K,ux,.42,1.35,.54,.10,.34,0xffd088,1.55);
            });
          }
        });
        [4,13.54,23.67,33.66,38].forEach(function(h) {
          B.box(F,x,h,z+.61,16.22,h===38?1:.56,16.22,0xe4d2a7,[0,0,4,1.55],1,{floor:true});
          if(!MOB) B.box(F,x,h-.18,z+.46,15.93,.18,15.93,0x816340,kd);
        });
        /* Rautenhelm mit vier dreieckigen Giebeln und je zwei Kupferflächen. */
        var apex=F(x,54,z-7.5);
        for(var j=0;j<4;j++) {
          function crown(i,r,y) { var a=i*PI2/4; return F(x+r*Math.sin(a),y,z-7.5+r*Math.cos(a)); }
          var p=crown(j,7.56,46.6),q=crown(j+.5,10.86,39),r=crown(j+1,7.56,46.6);
          B.tri(p,q,apex,CU,.85,cu,[0,0,9,14]); B.tri(q,r,apex,CU,1,cu,[0,0,9,14]);
          if(j===2 || (j===0 && z<0)) B.tri(crown(j-.5,10.65,39),crown(j+.5,10.65,39),p,ST,1,kd);
        }
        B.box(F,x,53.8,z-7.4,.24,3.18,.24,0xe8b42c);
        B.box(F,x,55.8,z-7.4,1.54,.21,.23,0xe8b42c);
      }
      tower(-50,1); tower(-50,-26);
      var west=function(a,b,d){return F(-56-d,b,-20+a);};
      B.box(west,0,-2,0,12.4,26.5,16,ST,kd);
      B.gable(west,0,24.5,.1,12.4,16,6.1,1,CU,cu,ST,kd,.2);
      /* Warm beleuchtete West-Rosette (echte Kreisscheiben im Maßwerk) & Bogenportal */
      roundArch(B,west,0,1.2,.14,4.8,7.4,0xecd9b2,0x3c2924);
      relief(G,west,0,1.4,.17,4.1,4.6,0xe09040,.28);
      for(e=0;e<16;e++) {
        var a=e<12?e*PI2/12:(e-12+.5)*PI2/4, r=e<12?4.31:1.75;
        dial(B,west,r*Math.cos(a),16.36+r*Math.sin(a),.14,.91,0xf1dcb0,0x342f38,false);
        glowDisc(west,r*Math.cos(a),16.36+r*Math.sin(a),.165,.72,8,e<12?0xe89c46:0xffc86e,e<12?.42:.58);
      }
      dial(B,west,0,16.36,.15,1.15,0xf1dcb0,0x342f38,false);
      glowDisc(west,0,16.36,.175,.94,10,0xffd078,.68);
      halos.warm.push(west(0,16.4,1.4),west(0,4.2,1.6));
      B.box(west,0,22.54,.28,12.4,.32,.5,0xe6cf9e,kd);
      /* Langhaus mit Seitenschiff und Strebepfeilern */
      B.box(F, 3, -3, -8, 94, 24, 18, ST, kd, 1, { base: 0 }); B.gable(F, 3, 21, -8, 94, 18, 9.5, 0, CU, cu, ST, kd, .6); B.box(F, 2, -3, 0, 84, 14, 9, ST, kd, 1, { base: 0 }); B.quad(F(-40, 11, .5), F(44, 11, .5), F(44, 15, -8), F(-40, 15, -8), CU, 1, cu, [0, 0, 84, 9]); for (e = 0; e < 9; e++) { var x = -36 + e * 9; if (x > 4 && x < 26) continue; win(x, 2.6, .1, 3.6, 7.2, .41 + e * .01); B.box(F, x + 4.5, -3, 1.6, 1.5, 13, 1.8, S2, kd); win(x, 15.4, -7.9, 3, 5, .51 + e * .01); }
      /* Querhaus: hoher Giebel mit Rosette und Fialen */
      B.box(F, 15, -3, 7, 21, 25, 32, ST, kd, 1, { base: 0 }); B.gable(F, 15, 22, 7, 21, 32, 13, 1, CU, cu, ST, kd, .2); win(15, 5, 7.12, 11, 17.5, .612); [-1, 1].forEach(function (g) { B.box(F, 15 + g * 9.6, -3, 8.3, 2.6, 29, 2.6, S2, [7,.417,4,1.6]); B.drum(F, 15 + g * 9.6, 26, 7, 1.2, .08, 7, 6, 0xe8d5aa, [0, 0, 4, 1.6]); for (var z = 0; z < 5; z++) { var a = z / 5; B.drum(F, 15 + g * 10.2 * (1 - a), 22.5 + a * 12.6, 7.3, .34, .04, 2.6, 5, 0xe8d5aa, [0, 0, 4, 1.5]); } }); B.drum(F, 15, 34.6, 6.8, .5, .05, 5, 6, 0xecd9b0, [0, 0, 4, 1.6]);
      G.quad(F(13.2, .4, 7.2), F(16.8, .4, 7.2), F(16.8, 4.2, 7.2), F(13.2, 4.2, 7.2), 0xffc06a, .65);
      /* Warmes Streiflicht an Querhaus-Fassade */
      [-7.2, 7.2].forEach(function (ux) { B.box(F, 15 + ux, .05, 9.1, .75, .36, .5, 0x2c2e32); G.box(F, 15 + ux, .4, 9.1, .56, .1, .34, 0xffd088, 1.55); });
      /* Vierungstürmchen und Chor */ B.drum(F, 15, 29, -17, 1.6, 1.4, 5, 8, CU, cu); B.drum(F, 15, 34, -17, 1.8, .1, 8, 8, CU, cu); B.drum(F, 50, -3, -17, 11, 11, 22, 10, ST, kd); B.drum(F, 50, 19, -17, 11.6, .4, 9.6, 10, CU, cu);
      /* Paradies mit offener Vorhalle und gestaffelten Portalen zum Markt. */
      var porch=function(a,b,d){return F(a-24,b,d+8.45);};
      B.gable(porch,0,9.3,.22,20,9,6.4,1,CU,cu,ST,[7,.417,4,1.6],.38);
      for(e=-1;e<=1;e++) {
        var a=e*6.28;
        B.arch(porch,a,0,0,5.01,4.68,9.36,1.55,ST,[7,.417,4,1.6],false,MOB?8:14);
        B.arch(porch,a,0,-.52,4.42,4.49,8.78,1.55,S2,[7,.417,4,1.5],false,10);
        roundArch(B,porch,a,.15,-7.95,4,6,0xecd9ae,0x462e26);
        relief(G,porch,a,.45,-7.86,3.15,3.85,0xe89c48,.42);
        G.box(porch,a,5.85,-3.3,.56,.88,.48,0xffcf7e,1.35);
        halos.warm.push(porch(a,5.4,-2.4));
        cones.push([porch(a,5.7,-3.1),2.8,5.6]);
      }
      for(e=-1.5;e<=1.5;e++) {
        B.box(porch,e*6.28,-2,.07,1.35,11.36,2.21,ST,[7,.417,4,1.6]);
        B.drum(porch,e*6.28,0,.09,.46,.39,4.69,8,0xf4e3bd,[7,.417,4,1.6]);
        B.box(porch,e*6.28,4.39,.71,1.69,.5,2.68,0xf2e0b8,[0,0,4,1.65]);
        B.box(porch,e*6.28,.05,1.4,.55,.30,.42,0x2c2e32);
        G.box(porch,e*6.28,.34,1.4,.40,.08,.28,0xffd088,1.45);
      }
      B.box(porch,0,9.19,.8,20.56,.43,9.63,0xf2e2be,[0,0,4,1.65],1,{floor:true});
      dial(B,porch,0,11.96,.29,1.64,0xefdcb2,0x583f37,false);
      glowDisc(porch,0,11.96,.315,1.26,12,0xe89a44,.42);
      for (e = 0; e < 8; e++) halos.warm.push(F(-52 + e * 15, 2.2, 10.5));
      /* Leise Architektur-Lichtkegel an den Westtürmen und am Querhaus */
      cones.push([F(-56, 20, -1), 5.2, 19.5], [F(-56, 20, -26), 5.2, 19.5], [F(15, 20, 9.2), 5.6, 19.5]);
      done(o, "Dom");
      /* Wochenmarkt auf dem Domplatz: plastische Stände mit Rückwand, Holz-Tresen, Auslagen & Lichterkette */
      function marketStall(K, accent, idx, compact) {
        var C=K(0,0,0), ch=chunk(C[0],C[2]), B=ch.b, G=ch.g;
        var sw=compact?6.2:7.8, sd=compact?2.4:3.2, ridge=compact?4.25:4.68, eave=compact?3.08:3.24, nS=compact?8:10, wS=sw/nS;
        /* Gestreiftes Markisendach mit seitlichem Überstand & Volant */
        for(var j=0;j<nS;j++) {
          var x=-sw*.5+j*wS, col=j%2?accent:0xfff1d4;
          B.quad(K(x,eave,sd*.88),K(x+wS,eave,sd*.88),K(x+wS,ridge,0),K(x,ridge,0),col,1,[0,0,4,.52]);
          B.quad(K(x,ridge,0),K(x+wS,ridge,0),K(x+wS,eave,-sd*.82),K(x,eave,-sd*.82),col,.85);
          relief(B,K,x+wS*.5,eave-.44,sd*.89,wS,.46,col,.62);
        }
        /* Vier Holzpfosten + dunkle Rückwand-Verkleidung für echte Buden-Tiefe */
        [-sw*.47,sw*.47].forEach(function(px){
          B.box(K,px,-1,sd*.76,.16,eave+1.05,.16,0x4c3526);
          B.box(K,px,-1,-sd*.68,.16,eave+1.05,.16,0x4c3526);
        });
        B.box(K,0,-1,-sd*.66,sw*.96,eave+.9,.18,0x3c281c,[8,.2,4,.22]);
        /* Warmer beleuchteter Innenraum-Hintergrund & Holztresen mit Auslagekisten */
        G.quad(K(-sw*.44,1.22,-sd*.54),K(sw*.44,1.22,-sd*.54),K(sw*.44,eave-.45,-sd*.54),K(-sw*.44,eave-.45,-sd*.54),0xffba66,.34);
        B.box(K,0,-1,sd*.64,sw*.96,2.14,sd*.82,0x744a30,[0,0,4,.55]);
        B.box(K,0,1.14,sd*.70,sw*.99,.14,sd*.90,0xc69358,[0,0,4,.65],1,{floor:true});
        var bins=compact?4:5, bx0=-(bins-1)*.5, bStep=(sw*.86)/bins;
        for(var j=0;j<bins;j++){
          var x=(bx0+j)*bStep;
          B.box(K,x,1.26,sd*.64,bStep*.88,.28,1.34,0xb88248);
          B.box(K,x,1.52,sd*.56,bStep*.78,.24,1.02,[0xc43630,0xeba828,0x6ea038,0xd96834,0x8f4c84][(idx+j)%5],[0,0,4,.95]);
          if(!MOB) for(var t=-1;t<=1;t++) B.drum(K,x+t*(bStep*.24),1.74,sd*.32,.15,.11,.18+.22*((t+j+idx+4)%2),5,t===0?0xffe2d6:0xd45a3e,[0,0,4,.85]);
        }
        /* Kleine Schiefertafel am Pfosten + warme Lichterkette unter dem Vordach */
        B.box(K,sw*.47,1.45,sd*.84,.58,.86,.08,0x1e2024);
        B.box(K,sw*.47,2.14,sd*.86,.44,.10,.06,0xebd49c);
        var bulbs=compact?5:7, firstG=G.f.length;
        for(var j=0;j<bulbs;j++){
          var lx=-sw*.43+sw*.86*j/(bulbs-1);
          G.box(K,lx,eave-.52,sd*.86,.18,.20,.18,0xffcf78,1.45);
        }
        nearDetail(G,firstG);
        G.box(K,0,eave-.35,sd*.28,.46,.32,.46,0xffd68c,1.35);
        halos.warm.push(K(0,eave-.35,sd*.8));
        taken.push([C[0],C[2],compact?3.2:4.4]);
      }
      /* Nordseite vor dem Dom (Portal-Vorplatz bleibt in der Mitte frei) */
      [[14.34,0xb53337],[14.39,0xd1a049],[14.44,0x437564],[14.50,0xb53337],[14.55,0xe7a342],[14.86,0xb53337],[14.91,0x487868],[14.96,0xc96b34]].forEach(function(p,n) {
        var i=V(p[0]), q=P[i], K=sideF(i,-1,8.0,q.p.y-.24), C=K(0,0,0);
        if(c.inCutOpen(i,-1)||!clear(C[0],C[2],4.1)) return;
        marketStall(K,p[1],n,false);
      });
      /* Südseite des Domplatzes: kompakte Blumen-, Gebäck- und Spezialitäten-Stände vor der Häuserzeile */
      [[14.36,0x437564],[14.43,0xb53337],[14.51,0xd1a049],[14.62,0x365b7a],[14.74,0xb53337],[14.86,0x487868],[14.94,0xe7a342]].forEach(function(p,n) {
        var i=V(p[0]), q=P[i], K=sideF(i,1,3.0,q.p.y-.22), C=K(0,0,0);
        if(c.inCutOpen(i,1)||!clear(C[0],C[2],2.4)||!free(C[0],C[2],2.8,0)) return;
        marketStall(K,p[1],n+3,true);
      });
    })();

    /* ================= 8 Prinzipalmarkt: Giebelhäuser mit Bogengängen ================= */
    var flags = [];
    /* Das Rathaus und das Stadtweinhaus teilen nur den Bogengang mit den Kaufmannshäusern. */
    function ratFront(F,w,ch,wein) {
      var B=ch.b,G=ch.g, C=0xe8d7b2, trim=0xf8ebd0,
          stone=[7,.37,4,wein?1.32:1.52], edge=[0,0,4,wein?1.25:1.48], H=wein?14.1:15.9;
      B.box(F,0,5.2,0,w,H-5.2,15,C,stone,1,{floor:true});
      B.gable(F,0,H,-.7,w,14.3,wein?6.2:10.2,1,0x535160,[10,.36,4],C,stone,.18);
      B.box(F,0,5, .47,w+.2,.48,.56,trim,edge,1,{floor:true});
      if (wein) {
        /* Breiter Austritt mit Brüstung, zwei Fensterreihen und niedriger Treppengiebel. */
        for (var row=0; row<2; row++) for(var i=-2;i<=2;i++) {
          var x=i*w*.182, y=6+row*4.12;
          roundArch(B,F,x,y,.08,1.52,3.05,trim,0x343243);
          relief(G,F,x,y+.2,.12,1.24,1.94,0xffc878,i%2?.42:.22);
          B.box(F,x,y,.19,.095,2.4,.1,trim,edge);
        }
        B.box(F,0,5.32,2.14,w-.65,.48,2.25,C,stone,1,{floor:true});
        B.box(F,0,6.82,2.17,w-.7,.22,.33,trim,edge);
        for(i=-7;i<=7;i++) B.box(F,i*(w-1.1)/14,5.8,2.12,.19,1.07,.2,trim,edge);
        for(i=0;i<4;i++) {
          var ww=w*(1-.22*i);
          B.box(F,0,H+i*1.9,.12,ww,1.94,1,C,stone);
          B.box(F,0,H+i*1.9+1.79,.31,ww+.24,.2,1.3,trim,edge);
          for(var j=i-3;j<=3-i;j+=2) relief(B,F,j*1.42,H+i*1.9+.3,.17,.7,1.26,0x4c3a34);
        }
        return;
      }
      /* Vier große Maßwerkfenster, fünf Fialen, darüber die durchbrochene Giebelstaffel. */
      var pitch=(w-1.6)/4, i;
      for(i=0;i<4;i++) {
        var x=(i-1.5)*pitch;
        B.quad(F(x-1.49,6.3,.09),F(x+1.49,6.3,.09),F(x+1.49,15.2,.09),F(x-1.49,15.2,.09),C,1,[12,.6+i*.02,4,1.35]);
        B.arch(F,x,6.2,.44,3.12,5.95,9.42,.42,trim,edge,true,12);
        B.box(F,x,6.32,.29,.15,6.58,.13,trim,edge);
        B.box(F,x,6.0,.41,3.3,.25,.5,trim,edge);
      }
      B.box(F,0,H-.42,.56,w+.22,.52,.7,trim,edge,1,{floor:true});
      G.box(F,0,H+.10,.46,w-.8,.12,.14,0xffcb78,.85);
      for(i=-2;i<=2;i++) {
        var xp=i*pitch, h=28.3-4.45*Math.abs(i);
        B.box(F,xp,5.47,.66,.55,h-5.47,1.4,trim,edge);
        B.drum(F,xp,h,.29,.54,.42,1.55,6,C,edge);
        B.drum(F,xp,h+1.55,.29,.63,.025,3.44,6,trim,edge);
        if (!MOB) for(var t=0;t<3;t++) B.drum(F,xp,h+2.1+t*.84,.29,.68-t*.155,.32,.2,6,trim,edge);
      }
      for(var level=0;level<3;level++) {
        var y=H+level*4.28, width=(4-1.32*level)*pitch;
        B.box(F,0,y,-.18,width,4.32,.84,C,stone);
        B.box(F,0,y+4.14,.23,width+.26,.25,1.45,trim,edge);
        G.box(F,0,y+4.40,.18,width-.5,.09,.10,0xffca72,.68);
        for(var j=0;j<6-level*2;j++) {
          var x=((j+.5)/(6-level*2)-.5)*width;
          roundArch(B,F,x,y+.39,.05,1.36,3.36,trim,0x473e3b);
          if(!MOB) B.box(F,x,y+.36,.16,.12,2.75,.12,C,edge);
        }
      }
      dial(B,F,0,17.92,.74,1.42,0xf4cb74,0x643020,false);
      [0xf8c84c,0xf4ede1,0xc52927].forEach(function(col,i){relief(B,F,0,18.16-i*.43,.82,1.54,.43,col,1.15);});
      halos.warm.push(F(0,18.5,1.4));
    }
    // Die Gliederung der Lauben folgt jeder einzelnen Bogenöffnung. Alle
    // Zusätze bleiben in den bestehenden Haus- und Lichtgeometrien.
    function arcade(F,w,seed,ch,bays,bw,special){
      var B=ch.b,G=ch.g,iron=0x29272b,r=(bw-.95)*.5,h=Math.min(1.55,r);
      var first=B.f.length,segments=MOB?6:9;
      for(var bay=0;bay<bays;bay++){
        var mid=bw*(bay+.5)-w*.5;
        function key(t,dr,z){
          var u=t*2-1;
          return F(mid+(r+dr)*u,2.9+(h+dr)*Math.sqrt(Math.max(0,1-u*u)),z);
        }
        // Keilsteine mit zurückliegender tiefer Schattenfuge und warm angeleuchtetem Schlussstein.
        for(var j=0;j<segments;j++){
          var lo=j/segments,hi=(j+1)/segments,top=Math.abs((lo+hi)*.5-.5)<.09;
          B.quad(key(lo,.02,.025),key(hi,.02,.025),key(hi,.30,.032),key(lo,.30,.032),0x523f30,.48);
          var a=lo+.006,b=hi-.006,p=top?.40:.26;
          B.quad(key(a,.036,.055),key(b,.036,.055),key(b,p,.085),key(a,p,.085),top?0xffe4ad:j%2?0xdcc49a:0xc8ab82,1,[0,0,4,top?1.15:.85]);
        }
        var x=mid-bw*.5+(bay?0:.24),span=bay?1.04:.56;
        B.box(F,x,.03,.19,span,.48,1.05,0x584a3c);
        B.box(F,x,.51,.23,span+.07,.11,1.08,0xc4b08e);
      }
      // Eine geschmiedete, auskragende Wandlaterne pro Haus.
      var X=-w*.5+.26;
      B.box(F,X,2.96,.28,.22,1.12,.28,iron);
      B.box(F,X,3.98,1.24,.099,.098,1.19,iron);
      B.box(F,X,3.74,1.09,.075,.28,.075,iron);
      B.drum(F,X,3.51,1.03,.39,.09,.26,6,iron);
      B.drum(F,X,2.89,1.03,.09,.29,.15,6,iron);
      B.drum(F,X,3.48,1.03,.37,.36,.065,6,0xc7994f);
      G.box(F,X,3.035,1.25,.43,.45,.43,0xffc26c,1.75);
      halos.warm.push(F(X,3.26,1.46));
      if(!MOB)for(var j=0;j<4;j++)B.box(F,X+(j%2?1:-1)*.224,3.006,1.05+(j<2?1:-1)*.221,.044,.51,.045,iron);
      B.box(F,0,4.78,.16,w,.18,.26,0x5c483a);
      B.box(F,0,4.94,.27,w,.085,.29,0xcab490,[0,0,4,.95]);
      if(!special){
        var num=Math.round(w/.55);
        for(var j=0;j<num;j++){
          var u=(j+.5)/num,x=w*(u-.5),y=5.56+.31*Math.pow(2*u-1,2);
          G.quad(F(x-.055,y-.067,.365),F(x+.055,y-.067,.365),F(x+.055,y+.067,.365),F(x-.055,y+.067,.365),0xffc971,2.52);
        }
      }
      // Feine Zusatzteile nur bis zur bisherigen Detailgrenze zeichnen.
      nearDetail(B,first);
    }
    function giebelhaus(F, w, seed, ch, tall, special) {
      var B = ch.b, G = ch.g, D = 15, AR = 4.6, HA = 5.2, brick = seed * 37 % 1 < .24, cols = [0xd8c49a, 0xe2d2ae, 0xcdb68c, 0xe8dcc0, 0xc9ab7e, 0xd2bfa0], wc = brick ? 0xa2523c : cols[Math.floor(seed * 7919) % 6], ST = 0xe4d4ae, fl = tall || 3, fh = 3.7, H = HA + fl * fh, fd = .78 + .32*(seed*31%1), kd = [5, seed, 4, fd], plain = [brick ? 8 : 7, seed, 4, fd + .22], bays = special ? 4 : Math.max(2, Math.round(w / 3.75)), bw = w / bays, e, dc = [0x9a4632, 0x8a3e30, 0x5c4a48][Math.floor(seed * 911) % 3];
      // Dunklere Leibungen und warmes Streiflicht an den Marktlauben & Sandstein-Giebeln.
      ST=0xcab286;
      arcade(F,w,seed,ch,bays,bw,special);
      /* Bogengang: Pfeiler, Rundbögen, Gewölbe, dahinter beleuchtete Läden */
      for (e = 0; e < bays; e++) { var x = -w / 2 + bw * (e + .5); B.arch(F, x, 0, 0, bw - .95, 2.9, HA, .8, ST, [7, seed, 4, .42], Math.min(1.55, (bw - .95) / 2), MOB?6:9); B.box(F, -w / 2 + bw * e + (e ? 0 : .24), 0, .08, e ? .95 : .48, HA, .9, ST, [7, seed, 4, .42]); B.box(F, -w / 2 + bw * e + (e ? 0 : .24), 2.7, .2, e ? 1.15 : .6, .28, 1.1, 0xf2e4c2, [0, 0, 4, .9]); } B.box(F, w / 2 - .24, 0, .08, .48, HA, .9, ST, [7, seed, 4, .42]);
      for (e = 0; e < bays; e++) { x = -w / 2 + bw * (e + .5); B.box(F, x, 3.95, -1.5, .05, .8, .05, 0x26242a); G.box(F, x, 3.4, -1.36, .32, .52, .32, 0xffd288, 1.65); if (e % 2 === 0) halos.warm.push(F(x, 3.5, -.6)); }
      B.quad(F(-w / 2, HA - .5, -AR), F(w / 2, HA - .5, -AR), F(w / 2, HA - .5, -.8), F(-w / 2, HA - .5, -.8), 0x5c4836, .52); G.quad(F(-w / 2 + .3, 0, -AR + .06), F(w / 2 - .3, 0, -AR + .06), F(w / 2 - .3, HA - .55, -AR + .06), F(-w / 2 + .3, HA - .55, -AR + .06), 0xffffff, .98, T_SHOP[Math.floor(seed * 7717) % 12]); B.quad(F(-w / 2, .02, 0), F(w / 2, .02, 0), F(w / 2, .02, -AR), F(-w / 2, .02, -AR), 0x827870); G.box(F, 0, HA - 1.1, -2.2, .44, .54, .44, 0xffd490, 1.25); halos.warm.push(F(0, HA - 1, -1.6));
      B.box(F, 0, -4, -AR, w, HA + 4, D - AR, wc);
      if (special) { ratFront(F,w,ch,special===2); return; }
      B.box(F, 0, HA, 0, w, H - HA, D, wc, kd, 1, { base: -HA, floor:true });
      /* Sandsteinlaibungen und schmiedeeiserne Ausleger werfen kleine Schatten. */
      B.box(F,-w/2+.12,HA,.21,.23,H-HA,.29,0x927b60,plain);
      if(seed*31%1<.32) {
        var sx=w*.32, tab=T_UP[Math.floor(seed*193)%8];
        B.box(F,sx,7.77,2.12,.09,.13,2.1,0x26242a);
        B.box(F,sx,5.52,1.92,.15,2.16,1.23,0x30222a);
        [-1,1].forEach(function(s){
          var p=sx+.086*s, a=1.30+.54*s,b=1.30-.54*s;
          G.quad(F(p,5.61,a),F(p,5.61,b),F(p,7.6,b),F(p,7.6,a),0xffe6c6,.64,tab);
        });
      }
      if (!MOB) {
        var fineStart=B.f.length;
        B.drum(F,w/2-.16,0,.26,.08,.08,H,5,0x5d5648);
        if(seed<.48) for(var f=-1;f<=1;f+=2) {
          B.box(F,f*w*.25,5.72,.59,1.76,.29,.58,0x764331);
          B.box(F,f*w*.25,6.01,.57,1.85,.22,.53,0x365433);
          for(var a=-2;a<=2;a++) B.box(F,f*w*.25+a*.32,6.10,.66,.26,.15+.12*(a%2),.2,a%2?0xb92f38:0xffddbe);
        }
        if(seed>.64) dormer(F,0,H+1,-2.36,ch,wc,dc);
        nearDetail(B,fineStart);
      }
       B.box(F, 0, HA - .1, .22, w + .06, .4, .3, 0xf2e6c6, [0, 0, 4, 1.25]); for (e = 1; e <= fl; e++) B.box(F, 0, HA + e * fh - .2, .14, w + .02, .26, .2, 0xf2e6c6, [0, 0, 4, 1.05]);
      /* Giebel in vier Formen mit warmem Sandstein-Streiflicht an Staffelgesimsen & Fialen */
      var form = tall===4 ? 3 : Math.floor(seed * 6151) % 4, gh = w * (.72 + seed * 7 % 1 * .22), st, y0 = H, pin = function (x, y, h) { B.drum(F, x, y, -.3, .26, .20, h * .4, 5, 0xf4e8c8, [0, 0, 4, 1.28]); B.drum(F, x, y + h * .4, -.3, .34, .03, h * .6, 5, 0xf4e8c8, [0, 0, 4, 1.32]); };
      function step(m, k0) { var sw = w / 2 / m, sh = gh / m; for (var g = 0; g < m; g++) { var ww = w - 2 * g * sw * k0; B.box(F, 0, H + g * sh, 0, ww, sh, .7, wc, kd[0] === 5 && g < m - 1 && ww > 4 ? [5, seed + g * .01, 4, fd + .2] : plain, 1, { base: -H }); B.box(F, 0, H + (g + 1) * sh, .1, ww + .2, .22, .9, 0xf4e8c8, [0, 0, 4, 1.28]); [-1, 1].forEach(function (s) { pin(s * (ww / 2 - .3), H + (g + 1) * sh + .2, 1.5); }); } pin(0, H + gh + .2, 2.6); }
      if (form === 0) step(4, .92); else if (form === 1) step(3, .8); else if (form === 3) step(5, .95);
      else { /* geschweifter Giebel */ var cu = [[1, 0], [.98, .22], [.72, .34], [.66, .56], [.44, .68], [.36, .88], [.16, .97], [0, 1.02]]; for (e = 0; e < cu.length - 1; e++) { var A = cu[e], C1 = cu[e + 1], ya = H + A[1] * gh, yb = H + C1[1] * gh, xa = A[0] * w / 2, xb = C1[0] * w / 2; B.quad(F(-xa, ya, 0), F(xa, ya, 0), F(xb, yb, 0), F(-xb, yb, 0), wc, 1, plain, [-xa, ya - H + 12, xa, yb - H + 12]); [-1, 1].forEach(function (s) { var p0 = F(s * xa, ya, .15), p1 = F(s * xb, yb, .15), p2 = F(s * xb, yb, -.7), p3 = F(s * xa, ya, -.7); s > 0 ? B.quad(p0, p3, p2, p1, 0xf4e8c8, 1, [0, 0, 4, 1.28]) : B.quad(p3, p0, p1, p2, 0xf4e8c8, 1, [0, 0, 4, 1.28]); }); } B.box(F, 0, H + gh * .2, .06, 1.2, 1.9, .1, 0x3a3230, [5, seed, 4, 0]); pin(0, H + gh, 2.4); pin(-w / 2 + .4, H, 1.8); pin(w / 2 - .4, H, 1.8); }
      B.gable(F, 0, H, -.6, w, D - .6, gh * .86, 1, dc, [9, seed, 4], wc, plain, .1);
    }
    /* Nur die freiliegenden Stirnseiten an Einmündungen erhalten seitliche Schaufenster. */
    function endShop(H,s) {
      var F=function(x,y,z){return H.f(s*(H.w*.5+z),y,-9.8-s*x);};
      var B=H.ch.b, G=H.ch.g, st=[7,.184,4,.72];
      for(var j=-1;j<=1;j++){
        var x=j*3.4;
        B.arch(F,x,.08,.28,2.88,2.83,5.08,.24,0xe1caaa,st,1.24,8);
        G.quad(F(x-1.42,.19,.076),F(x+1.42,.19,.076),F(x+1.42,4.27,.076),F(x-1.42,4.27,.076),0xffead3,.58,T_SHOP[3+j]);
        B.box(F,x,.12,.19,.1,2.67,.1,0x342628);
        B.box(F,x,2.77,.2,2.92,.1,.1,0x342628);
      }
      for(j=-1.5;j<=1.5;j++) B.box(F,j*3.4,-.14,.36,.52,5.34,.42,0xd7bf99,st);
      B.box(F,0,5.14,.46,10.48,.29,.49,0xeee0bf,st,1,{floor:true});
    }
    (function market() {
      var i0 = V(16.24), i1 = V(17.80), L = (i1 - i0) * k.dl, OFF = 5.4, half=L*.51, banners=[], hallPlaced=false;
      [-1, 1].forEach(function (s) { var pos = 0, wein=false, previous=null, nextBanner=6; while (pos < L) { var seed = R(), hall = s < 0 && pos > half && !hallPlaced, w = hall ? 16.5 : wein ? 13.8 : 6.8 + seed * 5.2, f = i0 + (pos + w / 2) / k.dl, i = Math.round(f), q = P_(i), d = s * (q.wall + OFF), x = q.p.x + q.r.x * d + q.t.x * (f - i) * k.dl, z = q.p.z + q.r.z * d + q.t.z * (f - i) * k.dl, y = Math.max(hgt(x, z), q.p.y - .1), F = frame(x, y, z, -q.r.x * s, -q.r.z * s), ok = true;
          [[-.5, 1], [.5, 1], [-.5, -15], [.5, -15], [0, -7]].forEach(function (g) { var p = F(g[0] * w, 0, g[1]); if (!clear(p[0], p[2], .5)) ok = false; });
          if (ok) { var m = F(0, 0, -7.5); taken.push([m[0], m[2], 9]); var ch = chunk(m[0], m[2]); var special=hall?1:wein?2:0;
            giebelhaus(F,w,seed,ch,seed*13%1<.24?4:seed*29%1<.23?2:3,special);
            var house={f:F,ch:ch,w:w};
            if(!previous) endShop(house,s);
            previous=house;
            if(hall) hallPlaced=true;
            if(!special && pos>=nextBanner && seed*31%1>=.32) {
              banners.push(F); nextBanner=pos+25;
            }
            wein=hall;
          } else if(previous) {
            endShop(previous,-s); previous=null;
          }
          pos += w + .04;
        }
        if(previous) endShop(previous,-s);
      });
      /* Flatternde Stadtbanner parallel zu den seitlichen Auslegern, freie Turmsilhouette. */
      var wires=[],pos=[],col=[],ph=[],idx=[],cs=[0xe8b42c,0xf4efe2,0xc8342c].map(rgb);
      banners.forEach(function(F,i){
        var y=10.6;
        wires.push([F(0,y,-.35),F(0,y,2.74),.085,.085]);
        for(var j=0;j<3;j++) {
          var a=y-j*1.54,c0=cs[j],steps=MOB?5:9,b=pos.length/3;
          for(var h=0;h<=steps;h++){
            var u=h/steps,z=.52+2.02*u,fold=Math.sin(u*10.4+i*.83);
            var light=.74+.25*Math.cos(u*10.4+i*.83);
            for(var k0=0;k0<2;k0++){
              var height=a-(k0?0:1.54),v=F(.16*fold*(y-height)/4.62,height,z);
              pos.push(v[0],v[1],v[2]);col.push(c0.r*light,c0.g*light,c0.b*light);
              ph.push((y-height)/4.62,i*.7+z*.9+height*.6);
            }
            if(h){var e=b+h*2;idx.push(e-2,e,e+1,e-2,e+1,e-1);}
          }
        }
      });
      c.struts(wires, new T.MeshLambertMaterial({ color: 0x4a4238 }), BX); var fg = c.geo(pos, null, idx, col); fg.setAttribute("sw", new T.Float32BufferAttribute(ph, 2)); var fu = { value: 0 }, fm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); fm.onBeforeCompile = function (s) { s.uniforms.fw = fu; s.vertexShader = "attribute vec2 sw;uniform float fw;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed+=vec3(.42*sin(fw*3.1+sw.y),.10*sin(fw*4.7+sw.y*2.),.42*cos(fw*2.6+sw.y*1.3))*sw.x;"); }; fm.customProgramCacheKey = function () { return "muensterWimpel7"; }; var fh = c.add(fg, fm); fh.name = "Wimpel"; c.ticks.push(function (t) { fu.value = t; }); flags.push(fm);
    })();

    /* ================= 9 Lambertikirche: durchbrochener Turmhelm am Ende des Markts ================= */
    (function lamberti() {
      var A = P[V(17.35)], ax = A.t.x, az = A.t.z, al = Math.hypot(ax, az); ax /= al; az /= al; var C0 = CORNERS[18], X = C0[0] + ax * 40, Z = C0[1] + az * 40, y = hgt(X, Z) + .2, F = frame(X, y, Z, -ax, -az), o = own(), B = o.b, G = o.g, ST = 0xcfb68c, S2 = 0xbaa076, hi = 0xecdcb4, kd = [7, .517, 4, 1.48], e, g; taken.push([X, Z, 14]);
      reserve(X-ax*30,Z-az*30,X,Z,13); /* Kirchplatz bis zur Kurve von Zufallsbauten freihalten */
      reserve(X + ax * 16, Z + az * 16, X + ax * 62, Z + az * 62, 17);
      function win(x, y, z, w, h, sd, f) { (f || F); var K = f || F; B.quad(K(x - w / 2, y, z), K(x + w / 2, y, z), K(x + w / 2, y + h, z), K(x - w / 2, y + h, z), ST, 1, [12, sd, 4, 1.48], [0, 0, 1, 1]); }
      function quarter(n) { return [function (a, b, d) { return F(a, b, d); }, function (a, b, d) { return F(7 + d, b, -7 - a); }, function (a, b, d) { return F(-a, b, -14 - d); }, function (a, b, d) { return F(-7 - d, b, a - 7); }][n]; }
      B.box(F, 0, -3, 0, 14, 47, 14, ST, kd, 1, { base: 0 }); [12.5, 24, 33, 43.4].forEach(function (h) { B.box(F, 0, h, .5, 15, .7, 15, hi, [0, 0, 4, 1.55], 1, { floor: true }); });
      for (g = 0; g < 4; g++) { var K = quarter(g); win(0, 14.4, .1, 4.6, 8.8, .61 + g * .01, K); [-2.6, 2.6].forEach(function (x) { win(x, 34.4, .1, 3.2, 8.4, .65 + g * .01, K); win(x, 25, .1, 2.6, 7, .67, K); });
        [-1, 1].forEach(function (s) { B.box(K, s * 6.6, -3, 1.3, 1.9, 40, 1.4, S2, [7, .517, 4, 1.58]); B.drum(K, s * 6.6, 37, .6, .9, .05, 6, 5, hi, [0, 0, 4, 1.6]); }); /* Wimperg über der Glockenstube */ B.quad(K(-5, 44.2, .3), K(5, 44.2, .3), K(0, 52, .3), K(0, 52, .3), hi, 1, [7, .5, 4, 1.5], [0, 30, 6, 36]); B.quad(K(5, 44.2, .28), K(-5, 44.2, .28), K(0, 52, .28), K(0, 52, .28), hi, .6); }
      /* Goldene Zeiger, dunkle Körbe und die drei feinen Lichtpunkte unter der Uhr. */
      [0,1,3].forEach(function(n) { dial(B,quarter(n),0,29,.26,3.14,0xffdc7e,0x18202d,true); });
      [-1,0,1].forEach(function(j) {
        var x=j*2.35,y=19.45+(j===0?1.64:0);
        B.box(F,x,y+2.54,1.22,.14,1.72,1.26,0x261d17);
        for(var l=0;l<=2;l++) B.box(F,x,y+1.24*l,1.84,1.48,.15,1.32,0x211d1c);
        for(var l=-2;l<=2;l++) B.box(F,x+l*.33,y,1.82,.094,2.58,.11,0x211d1c);
        G.box(F,x+.14,y+1.45,1.33,.18,.28,.16,0xffbe62,1.95);
      });
      /* Portal mit warmer Innen-Anstrahlung & Bodenstrahlern an den Strebepfeilern */
      B.arch(F, 0, 0, 1.2, 6, 4.4, 11, 1.4, hi, [7, .4, 4, 1.62], true, 10); relief(B,F,0,0,.13,6,7.95,0x362222,.4);
      B.box(F,0,0,1.24,.32,5.3,1.2,hi,kd);
      for(e=-1;e<=1;e+=2) {
        roundArch(B,F,e*1.45,0,.25,2.14,4.9,hi,0x512d22);
        relief(G,F,e*1.45,3.20,.30,1.48,.52,0xffba66,.46);
        B.box(F,e*3.59,-1,1.32,1.1,12.85,1.4,hi,[7,.4,4,1.6]);
        B.box(F,e*6.6,.05,2.2,.75,.36,.52,0x2a2c30);
        G.box(F,e*6.6,.40,2.2,.56,.10,.34,0xffd088,1.55);
      }
      win(0,5.25,.36,3.4,3.4,.77);
      cones.push([F(-5.5, 22, 2.2), 4.6, 21.5], [F(5.5, 22, 2.2), 4.6, 21.5]);
      [[-6, -1], [6, -1], [-6, -13], [6, -13]].forEach(function (p) { B.drum(F, p[0], 44, p[1], 1.25, 1.1, 6, 6, hi, [0, 0, 4, 1]); B.drum(F, p[0], 50, p[1], 1.5, .05, 8, 6, hi, [0, 0, 4, 1]); });
      /* achteckige Laterne, darüber der Helm aus Rippen und Ringen */
      var ribs = [], CX = 0, CZ = -7, H0 = 44, H1 = 57, H2 = 98; for (g = 0; g < 8; g++) { var a0 = (g + .5) * Math.PI / 4, a1 = (g + 1.5) * Math.PI / 4, r = 5.4, x0 = Math.sin(a0) * r, z0 = Math.cos(a0) * r, x1 = Math.sin(a1) * r, z1 = Math.cos(a1) * r; ribs.push([F(CX + x0, H0, CZ + z0), F(CX + x0, H1 + 1.4, CZ + z0), .95, .95]); B.quad(F(CX + x0, H0, CZ + z0), F(CX + x1, H0, CZ + z1), F(CX + x1, H1, CZ + z1), F(CX + x0, H1, CZ + z0), ST, 1, [12, .7 + g * .01, 4, .9], [0, 0, 1, 1]); B.drum(F, CX + x0, H1 + 1, CZ + z0, .5, .04, 5.4, 5, hi, [0, 0, 4, 1]); B.quad(F(CX + (x0 * 1.02), H1, CZ + z0 * 1.02), F(CX + x1 * 1.02, H1, CZ + z1 * 1.02), F(CX + (x0 + x1) / 2 * 1.04, H1 + 5, CZ + (z0 + z1) / 2 * 1.04), F(CX + (x0 + x1) / 2 * 1.04, H1 + 5, CZ + (z0 + z1) / 2 * 1.04), hi, 1, [0, 0, 4, 1], [0, 30, 4, 34]);
        ribs.push([F(CX + x0 * .96, H1, CZ + z0 * .96), F(CX + x0 * .04, H2, CZ + z0 * .04), .62, .62]); for (e = 0; e < 9; e++) { var u = e / 9.4, u2 = (e + 1) / 9.4, f0 = .96 - .92 * u, f2 = .96 - .92 * u2, hy = lerp(H1, H2, u), hy2 = lerp(H1, H2, u2); ribs.push([F(CX + x0 * f0, hy, CZ + z0 * f0), F(CX + x1 * f0, hy, CZ + z1 * f0), .42, .42]); if (e < 7) { ribs.push([F(CX + x0 * f0, hy, CZ + z0 * f0), F(CX + x1 * f2, hy2, CZ + z1 * f2), .2, .2]); ribs.push([F(CX + x1 * f0, hy, CZ + z1 * f0), F(CX + x0 * f2, hy2, CZ + z0 * f2), .2, .2]); } } for (e = 1; e < 9; e++) { u = e / 9; f0 = (.96 - .92 * u) * 1.08; B.drum(F, CX + x0 * f0, lerp(H1, H2, u), CZ + z0 * f0, .32, .03, 1.5, 4, hi, [0, 0, 4, 1]); } }
      for (g = 0; g < 8; g++) { a0 = (g + .5) * Math.PI / 4; a1 = (g + 1.5) * Math.PI / 4; B.quad(F(CX + Math.sin(a0) * 3.6, H1, CZ + Math.cos(a0) * 3.6), F(CX + Math.sin(a1) * 3.6, H1, CZ + Math.cos(a1) * 3.6), F(CX + Math.sin(a1) * .1, H2 - 3, CZ + Math.cos(a1) * .1), F(CX + Math.sin(a0) * .1, H2 - 3, CZ + Math.cos(a0) * .1), 0x5a4a38, 1, [0, 0, 4, .5], [0, 30, 1, 60]); }
      var ribM = new T.MeshLambertMaterial({ color: 0xd2bb90, emissive: 0xff9a48, emissiveIntensity: 0 }); emis.push([ribM, .42, 1]); c.struts(ribs, ribM, BX); B.drum(F, 0, H2 - 1, -7, .7, .7, 1, 6, 0xe8b42c); B.box(F, 0, H2, -6.9, .22, 4, .22, 0xe8b42c); B.box(F, 0, H2 + 2.4, -6.9, 1.6, .22, .22, 0xe8b42c);
      G.box(F, 0, 58, -6, 2, 30, 2, 0xff9a40, .16);
      /* Langhaus */ B.box(F, 0, -3, -14, 22, 24, 52, ST, kd, 1, { base: 0 }); B.gable(F, 0, 21, -14, 22, 52, 15, 1, 0x7a4a3c, [9, .3, 4, .2], ST, kd, .5); [1, 3].forEach(function (n) { for (g = 0; g < 6; g++) { var s = n === 1 ? 1 : -1, z = -19 - g * 8.4, A = F(s * 11.08, 3.6, z + (s > 0 ? 2.1 : -2.1)), D = F(s * 11.08, 3.6, z - (s > 0 ? 2.1 : -2.1)); B.quad(A, D, [D[0], D[1] + 13, D[2]], [A[0], A[1] + 13, A[2]], ST, 1, [12, .8 + g * .01, 4, .8], [0, 0, 1, 1]); B.box(F, s * 11.8, -3, z + 5, 1.7, 21, 1.5, S2, kd); B.drum(F, s * 11.8, 18, z + 4.2, .8, .05, 5, 5, hi, [0, 0, 4, 1]); } }); B.drum(F, 0, -3, -66, 11, 11, 24, 8, ST, kd); B.drum(F, 0, 21, -66, 11.4, .3, 14, 8, 0x7a4a3c, [9, .3, 4, .2]);
      for (g = -3; g <= 3; g++) halos.warm.push(F(g * 4, .8, 5)); beacons.push(F(0, H2 + 4.6, -7)); done(o, "Lambertikirche");
      /* Himmelsleiter: leuchtende Leiter vom Turm hinauf in den Himmel. Eine Lichtwelle steigt langsam nach oben. */
      var LG2 = new Glow(), line = [[31, 1.7], [44, 1.7], [58, 1.0], [H2 + 1, -5.2], [H2 + 17, -7.4]], gold = 0xffc24a, HW2 = 1.15; function lz(h) { for (var n = 1; n < line.length - 1 && h > line[n][0]; n++); var A2 = line[n - 1], B3 = line[n]; return lerp(A2[1], B3[1], (h - A2[0]) / (B3[0] - A2[0])); }
      for (var h = 31, n = 0; h < H2 + 16; h += 1.6, n++) { var z0 = lz(h), z1 = lz(h + 1.6), nar = lerp(1, .72, (h - 31) / 84); [-1, 1].forEach(function (s) { var x0 = s * HW2 * nar; LG2.quad(F(x0 - .17, h, z0), F(x0 + .17, h, z0), F(x0 + .17, h + 1.6, z1), F(x0 - .17, h + 1.6, z1), gold, 1.5); LG2.quad(F(x0 + .02, h, z0 - .3), F(x0 + .02, h, z0 + .04), F(x0 + .02, h + 1.6, z1 + .04), F(x0 + .02, h + 1.6, z1 - .3), gold, 1.2); LG2.quad(F(x0 + .17, h, z0 - .3), F(x0 - .17, h, z0 - .3), F(x0 - .17, h + 1.6, z1 - .3), F(x0 + .17, h + 1.6, z1 - .3), gold, 1.2); }); LG2.box(F, 0, h + .7, lerp(z0, z1, .5) + .06, 2 * HW2 * nar, .26, .2, 0xffd67a, 1.7); if (n % 6 === 2) halos.warm.push(F(0, h, z0 + .4)); }
      var ladT = { value: 0 }, ladM = new T.MeshBasicMaterial({ map: sheet, vertexColors: true, side: T.DoubleSide, fog: false }); ladM.color = glowM.color; ladM.onBeforeCompile = function (s) { s.uniforms.ladT = ladT; s.vertexShader = "uniform float ladT;\n" + s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n float lw=.5+.5*cos(position.y*.16-ladT*1.5);vColor.rgb*=.62+1.05*pow(lw,4.);"); }; ladM.customProgramCacheKey = function () { return "msHimmelsleiter"; };
      var lad = LG2.mesh(ladM); lad.name = "Himmelsleiter"; c.group.add(lad); c.ticks.push(function (t) { ladT.value = t; });
    })();

    /* ================= 10 Hafen: Uferbauten, Terrassen, Klappbrücke, Frachter, Kräne, Kino ================= */
    (function harbour() {
      var o = own(), B = o.b, G = o.g, a = V(HAFENB[0]), b = V(HAFENB[1]), e; deck(a, b, darkM, 1.7);
      /* Klappbrücke: vier Portaltürme mit Gegengewichten, gelb-schwarz */
      [a - 1, b + 1].forEach(function (i, id) { q = P_(i); var F = frame(q.p.x, q.p.y, q.p.z, id ? q.t.x : -q.t.x, id ? q.t.z : -q.t.z), w = q.wall + 1.6; [-1, 1].forEach(function (s) { B.box(F, s * w, -6, 1, 1.6, 21, 1.8, 0x3f6f8a); for (var g = 0; g < 6; g++) B.box(F, s * w, 1 + g * .8, 1.06, 1.66, .4, 1.92, g % 2 ? 0x1c1c1e : 0xf0b82c); B.box(F, s * w, 12.4, 6, 1.1, 1.1, 15, 0x3f6f8a, null, 1, { floor: true }); B.box(F, s * w, 11.2, 7.4, 2.2, 3.2, 3.2, 0x2f4f62); }); B.box(F, 0, 14, .8, 2 * w + 1.6, 1.3, 1.4, 0x3f6f8a, null, 1, { floor: true }); G.box(F, 0, 13.8, .86, 2 * w, .14, .1, id ? 0xffb050 : 0x6ab0ff, 1); [-1, 1].forEach(function (s) { [1.14, -.88].forEach(function (z, n) { [-.62, .62].forEach(function (x) { G.box(F, s * w + x, 6.1, z, .13, 8.6, .08, id ? 0xffb050 : 0x6ab0ff, 1); }); for (var g = 1; g < 6; g += 2) G.box(F, s * w, 5.05 - g * .8 + .06, z, 1.5, .1, .07, 0xffc23a, .7); }); halos[id ? "warm" : "cool"] && halos[id ? "warm" : "cool"].push(F(s * w, 15.6, .6)); }); [-1, 1].forEach(function (s) { G.box(F, s * w, 15.4, .6, .5, .5, .5, 0xff3828, 1.4); }); });
      reserve(14, -254, 14, -186, 24); /* Südufer frei: Blick aufs Wasser bis zum Kino */
      /* Frachter im Stichbecken, unter der Brücke hindurch */
      (function () { var F = frame(66, 0, -400, 1, 0), hull = 0x24344c; for (e = 0; e < 1; e++) { B.box(F, 0, -.6, 5.4, 92, 2.5, 10.8, hull); B.box(F, 0, 1.9, 5.5, 92, .3, 11, 0xc8342c); B.quad(F(46, 2.2, 5.4), F(55, 2.6, 0), F(52, -.5, 0), F(46, -.5, 5.4), hull); B.quad(F(55, 2.6, 0), F(46, 2.2, -5.4), F(46, -.5, -5.4), F(52, -.5, 0), hull); B.quad(F(46, 2.2, 5.4), F(46, 2.2, -5.4), F(55, 2.6, 0), F(55, 2.6, 0), 0x5a5c60); B.box(F, 8, 2.2, 4.4, 62, .5, 8.8, 0x7a7c80); } B.box(F, -34, 2.2, 4, 12, 3.2, 8, 0xf0ece4, [2, .3, 4]); B.box(F, -35, 5.4, 3.4, 8, 2.4, 6.8, 0xf0ece4, [3, .41, 4]); B.box(F, -35, 7.8, 3.8, 9, .3, 7.6, 0xc8342c, null, 1, { floor: true }); for (e = 0; e < 7; e++) if (Math.abs(-14 + e * 8 - 0) > -1) B.box(F, -20 + e * 7, 2.7, 3.6, 6.2, 1.9, 7.2, [0xc8542c, 0x2a6a8a, 0xd8a83a, 0x4a7a4a, 0x8a3a34][e % 5]); G.box(F, -30.8, 6, 2, .1, .4, 4, 0xffe0a0, 1); })();
      /* Uferbauten der Promenade nach den Vorlagen: roter Klinker, schwarze Glasfronten, weiße Laubengänge */
      var kinds = [[0xa03c2a, 1], [0x26282c, 3], [0xe4e2da, 3], [0x8f4432, 2], [0x2c2f34, 3], [0xb8b4a8, 2]], cnt = 0;
      row(V(20.27), span(20.27, 20.9), [1], 12.5, function (i, s, q) { var kn = kinds[cnt % 6], w = 25 + R() * 9, fl = 4 + (cnt * 7 % 3), H = 4.6 + fl * 3.8; return { w: w, d: 18, gap: 8, shore: 3, fn: function (F, ch, seed) { cnt++; ch.b.box(F, 0, -4, -1.6, w, 8.6, 16.4, 0x3a3634); shopRow(function (a, b, d) { return F(a, b, d - 1.6); }, w, 4.6, seed, ch, false); ch.b.box(F, 0, 4.6, 0, w, H - 4.6, 18, kn[0], [kn[1], seed, 4], 1, { base: -4.6, floor: true });
          /* Außerhalb des Lagerhauses wechseln Loggien, Stahl und Glas. */
          if(cnt===3 || cnt===6) {
            var height=H+3.45, wide=w/5;
            ch.b.box(F,0,4.52,.46,w,height-4.52,2.1,0x874631,[8,seed,4,.46]);
            for(var bay=-2;bay<=2;bay++) {
              var x=wide*bay;
              ch.b.box(F,x,5.35,.61,wide*.69,height-7.1,.31,0x222835,[3,seed+bay*.017,4],1,{base:-5.35});
              ch.b.box(F,x+wide*.43,4.6,1.07,wide*.20,height-4.1,.69,0x985039,[8,seed,4,.58]);
              ch.b.box(F,x,5.35,.87,.17,height-7.1,.26,0x32353a);
              if(!MOB) for(var t=1;t<=fl;t++) {
                ch.b.box(F,x,5.32+t*3.8,.89,wide*.78,.15,.41,0x23252a);
                ch.b.box(F,x,5.55+t*3.8,.72,wide*.74,.09,.16,0xab9e82);
              }
              ch.g.box(F,x,5.48,.93,wide*.67,.12,.19,bay%2?0xff963a:0xffd686,.63);
            }
            ch.b.box(F,0,height,1.28,w+.6,.63,2.46,0xbba486);
            ch.b.box(F,0,height+.63,1.15,w+.23,.49,2.21,0x393e40);
            ch.b.box(F,0,height,-2.16,w*.71,3.54,10,0x343b46,[3,seed,4]);
            ch.g.box(F,0,height-.21,1.12,w,.14,.13,0xffac73,.62);
          }
          if (kn[1] === 3 && cnt!==3) for (var e = 1; e <= fl; e++) { ch.b.box(F, 0, 4.4 + (e - 1) * 3.8, 1.7, w - .6, .24, 1.7, kn[0] === 0x26282c ? 0x3a3c40 : 0xeceae2, null, 1, { floor: true }); ch.b.box(F, 0, 4.6 + (e - 1) * 3.8, 1.68, w - .6, 1, .05, 0x9ab0b4); }
          ch.b.box(F, w * .1, H, -4, w * .5, 3, 9, 0x4a4c50, [3, seed, 4]); ch.b.box(F, 0, H, .2, w + .3, .5, .5, 0x2c2c2e); var ac = [0xff5a3a, 0xffb050, 0xff7a4a][cnt % 3]; /* Gliederung der Terrassen und Pendelleuchten */
          for(var j=-1;j<=1;j++){
            var px=j*(w-6)*.37;
            ch.b.box(F,px,0,7.36,5.26,.81,1.09,0x6a4834);
            ch.b.box(F,px,.8,7.24,5.17,.54,.93,0x3e6638);
            ch.g.box(F,px,.3,7.41,4.96,.064,.08,ac,.9);
          }
          if(!MOB) for(var j=-4;j<=4;j++) {
            var px=j*(w-6)*.117;
            ch.b.box(F,px,2.72,4.72,.05,.62,.045,0x262523);
            ch.g.box(F,px,2.49,4.86,.34,.3,.34,0xffd7a1,.95);
          }
          /* Markise über der Terrasse */ ch.b.quad(F(-w / 2 + 2, 3.2, 5.4), F(w / 2 - 2, 3.2, 5.4), F(w / 2 - 2, 4.3, -1.4), F(-w / 2 + 2, 4.3, -1.4), cnt%3===0?0x34586a:cnt%3===1?0xb8382c:0xe9ca96); ch.b.quad(F(w / 2 - 2, 3.18, 5.4), F(-w / 2 + 2, 3.18, 5.4), F(-w / 2 + 2, 4.26, -1.4), F(w / 2 - 2, 4.26, -1.4), 0xd84a34, .8); ch.g.box(F, 0, 3.1, 5.44, w - 4, .10, .05, ac, 1.1); for (e = -2; e <= 2; e++) halos.warm.push(F(e * w * .19, 2.6, 2)); for (e = 0; e < (MOB ? 7 : 16); e++) sitters.push([F((R() - .5) * (w - 4), .05, -.8 + R() * 6.4), R() * 6.3]); } }; });
      /* Speicher und Kräne am Nordufer */
      [[118, -248, 30, 5, .11, 0], [156, -246, 40, 6, .72, 0], [118, -560, 34, 4, .23, 2], [156, -560, 36, 5, .84, 2], [164, -506, 42, 5, .31, 1], [164, -460, 40, 6, .57, 1], [164, -416, 40, 4, .19, 1], [164, -372, 42, 6, .66, 1], [164, -326, 42, 5, .43, 1], [164, -284, 34, 4, .91, 1]].forEach(function (p) {
        var x = p[0], z = p[1], w = p[2], d = 20, H = p[3] * 3.1 + 3, dx = [0, -1, 0][p[5]], dz = [-1, 0, 1][p[5]], mx = x - dx * 10, mz = z - dz * 10; if (!clear(mx, mz, 9)) return; reserve(mx - dz * (w / 2 - 8), mz - dx * (w / 2 - 8), mx + dz * (w / 2 - 8), mz + dx * (w / 2 - 8), 11); var F = frame(x, Math.max(2.2, hgt(x, z)) - .1, z, dx, dz), ch = chunk(x, z), kl = KLINK[Math.floor(p[4] * 50) % 5];
        ch.b.box(F, 0, -3, 0, w, H + 3, d, kl, [1, p[4], 4], 1, { lid: false }); for (var g = 0; g < 2; g++) { var K = (function (g) { return function (a, b, dd) { return F(a + (g - .5) * w / 2, b, dd); }; })(g); ch.b.gable(K, 0, H, 0, w / 2, d, w / 4 * .9, 1, 0x7a3a30, [9, p[4], 4], kl, [8, p[4], 4], .2); }
        ch.b.box(F, 0, 3.6, .3, w, .3, .5, 0xd8ccb0); for (g = 0; g < 5; g++) { var u = (g - 2) * w * .18; ch.g.quad(F(u - 1.5, .3, .12), F(u + 1.5, .3, .12), F(u + 1.5, 3, .12), F(u - 1.5, 3, .12), 0xffc070, .8); halos.warm.push(F(u, 2.6, 1.2)); } });
      /* Portal des Hafenkrans am Becken. Der Ausleger ragt über das Wasser. */
      (function crane(){
        var F=frame(-7.8,1.9,-452,1,0), iron=0x28414a, paint=0xb86737, steel=[];
        function girder(a,b,w) { steel.push([a,b,w,w]); }
        [-1,1].forEach(function(s) {
          B.box(F,s*5.4,-1,4,1.56,2,8,iron);
          [-1,1].forEach(function(z) {
            girder(F(s*5.4,.51,z*3.4),F(s*3.32,10.48,z*2.83),.73);
            girder(F(s*5.4,.93,z*3.4),F(s*3.32,10.35,-z*2.65),.23);
          });
          girder(F(s*5,3.64,-3.22),F(s*5,3.64,3.22),.35);
          B.box(F,s*2.7,10.7,4.26,.12,1,8.52,iron);
        });
        B.box(F,0,10,4.67,11.3,.96,9.34,paint,null,1,{floor:true});
        B.drum(F,0,10.93,0,3.61,3.3,1.97,12,iron);
        B.box(F,0,12.76,3.87,6.51,4.8,8.34,paint,[8,.27,4,.41]);
        B.box(F,1.41,14.16,4.51,4.55,3.43,6.94,0x222e34,[2,.726,4]);
        B.box(F,0,17.58,4.94,7.9,.61,9.83,iron,null,1,{floor:true});
        G.box(F,0,17.35,4.58,6.88,.18,.26,0xffb560,.9);
        B.box(F,0,13.4,-4.26,5.44,2.92,4.28,iron);
        var tip=F(5.5,35,26.5), hook=F(5.5,10,26.5);
        [-1,1].forEach(function(s){
          var top=F(s*1.35,28.6,-1.69);
          girder(F(s*2.65,18,1.95),top,.51);
          girder(F(s*2.65,18,-4.22),top,.45);
          girder(top,tip,.11);
          girder(F(s*2.91,17.88,-4.35),F(s*1.61,23,-1.36),.22);
          var last;
          for(var n=0;n<=9;n++) {
            var f=n/9, x=lerp(s*2.48,5.5,f),y=lerp(14,35,f),z=lerp(3,26.5,f), w=lerp(1.48,.35,f);
            var pair=[F(x,y+w,z-w*.61),F(x,y-w,z+w*.61)];
            if(n) {
              girder(last[0],pair[0],.28); girder(last[1],pair[1],.28);
              if(!MOB||s>0) girder(last[n%2],pair[1-n%2],.18);
            }
            if(n%2===0) girder(pair[0],pair[1],.2);
            last=pair;
          }
        });
        girder(F(-1.35,28.6,-1.69),F(1.35,28.6,-1.69),.49);
        girder(tip,hook,.105);
        B.box(F,5.5,8.39,27.14,1.32,1.61,1.28,paint);
        G.box(F,5.5,34.8,26.78,.53,.56,.56,0xff4434,1.44);
        beacons.push(tip);
        c.struts(steel,new T.MeshLambertMaterial({color:iron}),BX);
        /* Kranbahnen und unterleuchtete Bänke am Kai */
        var quay=frame(-8,1.96,-392,1,0);
        [-1,1].forEach(function(s){B.box(quay,0,-.08,s*3.44,174,.22,.21,0x554237);});
        for(var j=-3;j<=3;j++) {
          B.box(quay,j*14,-.4,1.41,9.25,1.02,2.6,0x675343);
          G.box(quay,j*14,.24,-1.24,8.68,.105,.15,j%2?0xffaf65:0x50c9e8,.9);
          if(!MOB) for(var l=-1;l<=1;l++) B.box(quay,j*14,.63,l*.83+.42,9.38,.14,.76,0xac7a4c);
        }
      })();
      (function smallCrane() { var F = frame(-8, 1.9, -318, 1, 0), y = 0xd8a02c; [-4, 4].forEach(function (x) { [-3, 3].forEach(function (z) { B.box(F, x, 0, z + .4, .8, 9, .8, y); }); }); B.box(F, 0, 9, 4.4, 9.6, 1, 8.8, y, null, 1, { floor: true }); B.box(F, 0, 10, 2.4, 4.6, 4.2, 4.8, 0x3f6f8a, [2, .3, 4]); B.box(F, 0, 14.2, 1, 1.2, 9, 1.2, y); var T0 = F(0, 14, 2), T1 = F(-6, 31, 22); c.struts([[T0, T1, .8, .8], [F(0, 23, .4), T1, .16, .16], [F(0, 23, .4), F(0, 13, -8), .3, .3], [T1, [T1[0], 10, T1[2]], .1, .1]], new T.MeshLambertMaterial({ color: y }), BX); B.box(frame(T1[0], 0, T1[2], 0, 1), 0, 8.6, .5, 1, 1.6, 1, 0x3a3c40); beacons.push([T1[0], T1[1] + .6, T1[2]]); })();
      // Niedrige Poller und Leuchtfelder entlang der wasserseitigen Kaikante.
      // Ein eigenes Raster trennt die Speicher am anderen Ufer optisch vom Kino.
      (function quayside(){
        var F=frame(-4,1.86,-401,-1,0);
        for(var j=-9;j<=9;j++){
          var x=j*14;
          B.box(F,x,-.36,.62,.47,1.51,.64,0x273337);
          G.box(F,x,.89,.67,.5,.18,.72,j%3?0xffbc6d:0x69edfa,1.14);
          if(j<9)B.box(F,x+7,.78,.42,14,.075,.09,0x42494d);
        }
        F=frame(154.5,2.12,-388,-1,0);
        for(j=-4;j<=4;j++){
          var light=j%3?0xffae5d:0x48d9ed;
          B.box(F,j*27,-.8,1,.28,5,.3,0x273237);
          G.box(F,j*27,3.98,1.16,.55,.44,.69,light,1.58);
          G.box(F,j*27,.12,1.02,21,.11,.14,light,.72);
          halos.warm.push(F(j*27,4.1,1.25));
        }
      })();
      done(o, "Hafen");
      /* Kino CINEPLEKS nach Brians Foto: blau leuchtender Glaswürfel mit weißem Raster, große Leuchtschrift, helles Portal, Filmkästen und Leezen davor.
         Leicht gedreht, damit man wie auf dem Foto zwei Glasseiten sieht. Schriftzug und Zeichen sind eigene Entwürfe. */
      (function cinema() {
        var x = -30, z = -131, y = Math.max(2.5, hgt(x, z - 6)), TH = .34, sn = Math.sin(TH), cs = Math.cos(TH), F = frame(x, y, z, sn, -cs), K = own(), KB = K.b, KG = K.g, H = 27, U0 = -25, U1 = 29, DP = 30, Z = rng(451), e, g, u;
        reserve(x - 24, z + 16, x + 26, z + 16, 19); reserve(x - 24, z + 34, x + 26, z + 34, 14); reserve(x - 36, z + 4, x - 36, z + 22, 15); reserve(x + 28, z - 20, x - 2, z - 22, 17); taken.push([x + 26, z - 46, 14]);
        var W = U1 - U0, M = (U0 + U1) / 2, p = F(U1, 0, -DP / 2), S = frame(p[0], p[1], p[2], -cs, -sn), q0 = F(U0, 0, -DP / 2), E = frame(q0[0], q0[1], q0[2], cs, sn);
        KB.box(F, M, -4, -1.3, W - .4, H + 4, DP - 2.6, 0x0c1034, [0, .2, 2]);
        /* eine Glasfront: Felder in Blau bis Violett, unten und oben von Strahlern aufgehellt, davor das weiße Stahlraster */
        function glass(A, w, cols, y0, rows) {
          var cw = w / cols, rh = (H - y0) / rows, c1 = new T.Color(0x1420e8), c2 = new T.Color(0x5a3cff), c3 = new T.Color(0x3a78ff), t = new T.Color();
          for (var i = 0; i < cols; i++) { var beam = .5 + .5 * Math.sin(i * 1.9 + 1); for (var j = 0; j < rows; j++) { var v = (j + .5) / rows, a = -w / 2 + i * cw, b = y0 + j * rh, lum = .15 + .50 * Math.pow(1 - v, 1.9) * (.45 + .75 * beam) + .24 * Math.pow(v, 3) + .06 * Z(); t.copy(c1).lerp(c2, .18 + .34 * v + .2 * Z()); if (beam > .6) t.lerp(c3, .45 * (1 - v)); KG.quad(A(a, b, 0), A(a + cw, b, 0), A(a + cw, b + rh, 0), A(a, b + rh, 0), t.getHex(), lum); } }
          for (i = 0; i <= cols; i++) KG.box(A, -w / 2 + i * cw, y0, .5, i % 4 ? .13 : .3, H - y0, .14, 0xaab6ff, i % 4 ? .5 : .72);
          for (j = 0; j <= rows; j++) KG.box(A, 0, y0 + j * rh, .46, w, j % 3 ? .12 : .26, .14, 0xaab6ff, j % 3 ? .46 : .7);
          /* schräge Zugstäbe */ if (!MOB) for (i = 0; i + 4 <= cols; i += 4) for (j = 0; j + 3 <= rows; j += 3) [[0, 0, 4, 3], [4, 0, 0, 3]].forEach(function (d) { var a0 = -w / 2 + (i + d[0]) * cw, a1 = -w / 2 + (i + d[2]) * cw, b0 = y0 + (j + d[1]) * rh, b1 = y0 + (j + d[3]) * rh; KG.quad(A(a0 - .05, b0, .3), A(a0 + .05, b0, .3), A(a1 + .05, b1, .3), A(a1 - .05, b1, .3), 0x8a98ff, .36); });
        }
        var FM = function (a, b, d) { return F(a + M, b, d); }; glass(FM, W, 20, 6.4, 9); glass(S, DP - .4, 11, 6.4, 9); glass(E, DP - .4, 8, 6.4, 6);
        /* Foyer-Ebenen hinter dem Glas: warmes Licht, Treppe, Menschen */
        [10.9, 15.5].forEach(function (h, n) { KG.quad(F(U0 + 1, h, .06), F(U1 - 1, h, .06), F(U1 - 1, h + .34, .06), F(U0 + 1, h + .34, .06), 0xffd8b0, .62); for (e = 0; e < 17; e++) { u = U0 + 3 + Z() * (W - 6); KB.quad(F(u - .24, h + .34, .1), F(u + .24, h + .34, .1), F(u + .18, h + 2, .1), F(u - .18, h + 2, .1), 0x0a0c22); } if (!n) for (e = 0; e < 5; e++) { u = U0 + 6 + e * 11; KG.quad(F(u - 2.4, h + 2.6, .05), F(u + 2.4, h + 2.6, .05), F(u + 2.4, h + 3.2, .05), F(u - 2.4, h + 3.2, .05), 0xffb870, .5); } });
        for (e = 0; e < 14; e++) KG.box(F, -14 + e * .95, 6.5 + e * .32, .2, 1, .16, .1, 0xffe4c0, .7);
        /* Dachkante */
        KB.box(F, M, H, 1.3, W + 2.6, .9, DP + 2.6, 0x3a4060, null, 1, { floor: true }); KG.box(F, M, H - .12, 1.34, W + 2.6, .16, .1, 0x6a7cff, 1.2); KG.box(S, 0, H - .12, 1.34, DP + 2.4, .16, .1, 0x6a7cff, 1.2);
        /* Erdgeschoss: Glas mit warmem Foyer, Portal in Weiß und Rot */
        KG.quad(F(U0 + .4, .1, -1.1), F(U1 - .4, .1, -1.1), F(U1 - .4, 6, -1.1), F(U0 + .4, 6, -1.1), 0xff9a50, .52); KG.quad(S(-DP / 2 + .5, .1, -1.1), S(DP / 2 - .5, .1, -1.1), S(DP / 2 - .5, 6, -1.1), S(-DP / 2 + .5, 6, -1.1), 0xff9a50, .42);
        for (e = 0; e <= 12; e++) KB.box(F, U0 + .3 + e * (W - .6) / 12, 0, .1, .34, 6.2, .5, 0x14182c); for (e = 0; e <= 7; e++) KB.box(S, -DP / 2 + .3 + e * (DP - .6) / 7, 0, .1, .34, 6.2, .5, 0x14182c);
        KB.box(F, M, 5.8, 1.7, W + 1.4, .7, 3, 0x1c2140, null, 1, { floor: true }); KG.box(F, M, 5.74, 1.72, W + 1.4, .12, .06, 0xffb070, 1);
        var PX = -7; KB.box(F, PX, 0, 4.2, 11.4, 6.9, 5, 0xe9e6ee, null, 1, { floor: true }); KG.quad(F(PX - 4.9, .1, 4.25), F(PX + 4.9, .1, 4.25), F(PX + 4.9, 5.5, 4.25), F(PX - 4.9, 5.5, 4.25), 0xff6a48, .92); KG.box(F, PX, 5.7, 4.36, 11.4, .5, .16, 0xff3326, 1.3); [-5.4, 5.4].forEach(function (d) { KG.box(F, PX + d, 0, 4.36, .5, 5.9, .16, 0xfff0e4, 1.1); });
        [-3.3, -1.1, 1.1, 3.3].forEach(function (d) { KG.quad(F(PX + d - .95, .1, 4.3), F(PX + d + .95, .1, 4.3), F(PX + d + .95, 4, 4.3), F(PX + d - .95, 4, 4.3), 0xffe0b4, .95); KB.box(F, PX + d - 1.1, .1, 4.42, .16, 5.2, .12, 0x7a1c18); }); KB.box(F, PX + 4.4, .1, 4.42, .16, 5.2, .12, 0x7a1c18);
        /* Filmkästen rechts vom Portal, zwei Reihen */
        for (g = 0; g < 2; g++) for (e = 0; e < 6; e++) { u = 4.4 + e * 4.1; var h0 = 1 + g * 4.1; KB.box(F, u, h0 - .14, 2.1, 3.5, 2.5, .3, 0x101424, null, 1, { floor: true }); KG.quad(F(u - 1.6, h0, 2.14), F(u + 1.6, h0, 2.14), F(u + 1.6, h0 + 2.2, 2.14), F(u - 1.6, h0 + 2.2, 2.14), 0xffffff, 1.05, T_AD[[3, 8, 2, 9, 4, 5, 0, 10, 6, 1, 7, 11][g * 6 + e]]); }
        /* geschlossener Saalbau links daneben, unten eine Bar */
        KB.box(F, U0 - 8, -4, -2, 16, 27, DP - 6, 0x9a8272, [0, 0, 4, .5]); KB.box(F, U0 - 8, 23, -1.7, 16.5, .7, DP - 5.4, 0x5a4c46, null, 1, { floor: true }); for (e = 0; e < 5; e++) KB.box(F, U0 - 15.4 + e * 3.7, 6, -1.85, .16, 17, .16, 0x7c6658, [0, 0, 4, .4]);
        KG.quad(F(U0 - 15, .3, -1.94), F(U0 - 1, .3, -1.94), F(U0 - 1, 4.4, -1.94), F(U0 - 15, 4.4, -1.94), 0xffc04a, .85); for (e = 0; e < 6; e++) KB.box(F, U0 - 15 + e * 2.8, 0, -1.7, .24, 4.6, .3, 0x2a1c14); label("KINOBAR", F(U0 - 8, 5.6, -1.6), Math.atan2(sn, -cs), 8, 1.3, "#ff5a48");
        /* Leuchtschrift: Glasröhren aus eigenen Linienzügen, weiß im Kern, blau im Schein, darunter ein Lichtband aus Glühlampen */
        var L = { C: [[[.92, .2], [.72, .04], [.36, .04], [.08, .3], [.08, .7], [.36, .96], [.72, .96], [.92, .8]]], I: [[[.5, .04], [.5, .96]]], N: [[[.1, .96], [.1, .04], [.9, .96], [.9, .04]]], E: [[[.9, .04], [.12, .04], [.12, .96], [.9, .96]], [[.12, .5], [.74, .5]]], P: [[[.12, .96], [.12, .04], [.62, .04], [.9, .16], [.9, .42], [.62, .56], [.12, .56]]], L: [[[.12, .04], [.12, .96], [.88, .96]]], K: [[[.12, .04], [.12, .96]], [[.88, .04], [.14, .54]], [[.38, .4], [.9, .96]]], S: [[[.88, .16], [.66, .04], [.3, .04], [.1, .18], [.12, .38], [.86, .62], [.9, .82], [.7, .96], [.32, .96], [.08, .84]]] };
        var st = c.tex(cv(MOB ? 1024 : 2048, MOB ? 256 : 512, function (X, w, h) {
          X.clearRect(0, 0, w, h); X.save(); X.scale(w / 2048, h / 512); X.lineCap = X.lineJoin = "round"; var word = "CINEPLEKS", wd = word.split("").map(function (l) { return l === "I" ? 70 : l === "C" ? 226 : 178; }), gap = 34, sum = wd.reduce(function (a, b) { return a + b + gap; }, -gap), x0 = 1024 - sum / 2;
          function draw(col, lw, blur, sc) { X.strokeStyle = col; X.lineWidth = lw; X.shadowColor = sc || "transparent"; X.shadowBlur = blur; var px = x0; word.split("").forEach(function (l, n) { var top = n ? 118 : 60, hh = 372 - top; L[l].forEach(function (s) { X.beginPath(); s.forEach(function (p, m) { var a = px + p[0] * wd[n], b = top + p[1] * hh; if (!m) X.moveTo(a, b); else X.lineTo(a, b); }); X.stroke(); }); px += wd[n] + gap; }); }
          draw("#101a78", 58, 0); draw("#2f56ff", 46, 34, "#3a62ff"); draw("#9fc0ff", 32, 12, "#6a92ff"); draw("#ffffff", 21, 0);
          X.shadowColor = "#ffb040"; X.shadowBlur = 16; for (var i = 0; i < 44; i++) { X.fillStyle = i % 2 ? "#fff0c4" : "#ffc860"; X.beginPath(); X.arc(x0 + 10 + i * (sum - 20) / 43, 440, 9.5, 0, 7); X.fill(); } X.restore();
        }), 1, 1); st.anisotropy = 8;
        var pos = [], uv = [], idx = []; [[F, 4, 20.2, 2.1, 43], [S, 0, 21.4, 1.9, 24]].forEach(function (a) { var A = a[0], w = a[4] / 2, h = a[4] / 8, o = pos.length / 3; [[-w, -h, 0, 0], [w, -h, 1, 0], [w, h, 1, 1], [-w, h, 0, 1]].forEach(function (c4) { var P1 = A(a[1] + c4[0], a[2] + c4[1], a[3]); pos.push(P1[0], P1[1], P1[2]); uv.push(c4[2], c4[3]); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
        var sm = new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }); lampMs.push([sm, 0xffffff, .62]); var sg = c.add(c.geo(pos, uv, idx), sm); sg.renderOrder = 2; sg.name = "Kinoschrift";
        [-12, 0, 12].forEach(function (d) { [-3.4, 3.4].forEach(function (v) { KB.box(F, 4 + d, 20.2 + v * .5, 2, .16, .16, 1.6, 0x2a3060); }); });
        for (e = 0; e < 3; e++) halos.blue.push(F(U0 + 8 + e * 19, 13, 4)); halos.blue.push(S(0, 12, 3)); halos.fire.push(F(PX, 3.4, 9)); for (e = 0; e < 7; e++) halos.warm.push(F(U0 + 4 + e * 7.6, 5, 3)); for (e = 0; e < 26; e++) people.push([F(U0 - 8 + Z() * (W + 8), .05, 5.6 + Z() * 4), Z() * 6.3]);
        /* Fahrradständer vor den Filmkästen */
        for (e = 0; e < (MOB ? 12 : 26); e++) { var b = F(3.4 + e * .92, 0, 4.4); kinoBikes.push([b[0], Math.max(hgt(b[0], b[2]), y) + .02, b[2], Math.atan2(sn, -cs)]); }
        KB.quad(F(U0 - 16, .04, 11), F(U1 + 4, .04, 11), F(U1 + 4, .04, -1), F(U0 - 16, .04, -1), 0x6e6862); beacons.push(F(U0, H + 1.6, 0), F(U1, H + 1.6, 0)); done(K, "Kino");
      })();
    })();

    /* ================= Abkürzungen: Parkdeck, Biergarten, Bogengang, Seewiese ================= */
    (function shortcuts() {
      var o = own(), B = o.b, G = o.g, sc, p, F;
      /* Bogengang: Klinkerhäuser dicht an der Gasse, darüber Schwibbögen */
      sc = cuts[1]; row(8, sc.N - 16, [-1, 1], 1.6, function (i, s) { return { w: 9 + R() * 3, d: 9, gap: .9, fn: function (F, ch, seed, w, d) { altbau(F, w, d, 2 + Math.floor(seed * 2), seed, ch, true, false); } }; }, sc, sc.N, 1);
      for (j = sc.inInner.cut + 4; j < sc.outInner.cut - 3; j += 7) { p = sc.P[j]; F = frame(p.p.x, p.p.y, p.p.z, -p.t.x, -p.t.z); B.arch(F, 0, 0, .8, sc.WALL * 2 + .6, 4.2, 8.6, 1.6, 0xd0b88c, [7, .4, 4, 1], 2.4, 10); B.box(F, 0, 8.6, .9, sc.WALL * 2 + 2, .4, 1.9, 0x9a4632, [9, .3, 4]); [-1, 1].forEach(function (s) { B.box(F, s * (sc.WALL + .9), -.6, .8, 1.2, 9.2, 1.6, 0xd0b88c, [7, .4, 4, 1]); }); G.box(F, 0, 6, .1, .5, .6, .5, 0xffc878, 1.1); halos.warm.push(F(0, 6.3, 0)); sc.lanterns.push(F(0, 5.6, 0)); }
      /* Feldweg und Hofsprung: Holzpfähle mit Laternen */
      [2, 3].forEach(function (n) { sc = cuts[n]; for (j = sc.inInner.cut + 3; j < sc.outInner.cut - 2; j += 8) [-1, 1].forEach(function (s) { var A = c.scAt(sc, j, s * (sc.WALL + .9), 0), K = frame(A[0], A[1], A[2], 0, 1); B.box(K, 0, -2, .1, .2, 4.3, .2, 0x5a4230); if ((j >> 3) % 2 === (s > 0 ? 1 : 0)) { G.box(K, 0, 2.2, .16, .32, .46, .32, 0xffc878, 1.4); halos.warm.push([A[0], A[1] + 2.4, A[2]]); sc.lanterns.push(c.scAt(sc, j, s * 5, 3)); } }); });
      done(o, "Abkürzungen");
      /* Lichtlinien an den Leitwänden */
      var E = new Glow(); cuts.forEach(function (sc, n) { [-1, 1].forEach(function (s) { var a = (s > 0 ? sc.inOuter : sc.inInner).cut + 1, b = (s > 0 ? sc.outOuter : sc.outInner).cut - 1; for (var j = a; j < b; j++) { var A = c.scAt(sc, j, s * (sc.WALL - .03), .66), D = c.scAt(sc, j + 1, s * (sc.WALL - .03), .66); if (s > 0) { var t = A; A = D; D = t; } E.quad(D, A, [A[0], A[1] + .12, A[2]], [D[0], D[1] + .12, D[2]], [0x9ad860, 0xffb860, 0xc8d860, 0xffb860][n], .7); } }); }); var em = E.mesh(glowM); if (em) { em.material.side = T.DoubleSide; c.group.add(em); }
    })();
    function addLamps(wires, lamps) { if (wires.length) c.struts(wires, new T.MeshLambertMaterial({ color: 0x2a2624 }), BX); var lm = new T.MeshBasicMaterial({ color: 0xffffff }); lampMs.push([lm, 0xffffff, 1]); if (lamps.length) c.inst(new T.IcosahedronGeometry(.18, 0), lm, lamps); }

    /* ================= Großer Kreisel hinter dem Bahntunnel ================= */
    var spins = [];
    (function roundabout() {
      var o = own(), B = o.b, G = o.g, X = RING.x, Z = RING.z, Y = RING.y, F = frame(X, Y, Z, 0, 1), e, tarT = c.tex(cv(256, 256, function (x) { x.fillStyle = "#2c2e33"; x.fillRect(0, 0, 256, 256); var r = rng(31); for (var i = 0; i < 5000; i++) { x.fillStyle = r() < .5 ? "#00000030" : "#ffffff12"; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); } }), 1, 1), tar = new T.MeshStandardMaterial({ map: tarT, roughness: .74, envMapIntensity: .48 }), pave = KIT.pbr("platten", { color: 0x8a837a }, 4, 4, .7), line = new T.MeshLambertMaterial({ color: 0xe6e4da });
      function disc(r0, r1, y, m, a0, a1, dash) { var pos = [], uv = [], idx = [], n = 96; for (var i = 0; i <= n; i++) { var a = lerp(a0 || 0, a1 || PI2, i / n), s = Math.sin(a), k2 = Math.cos(a); pos.push(X + s * r0, y, Z + k2 * r0, X + s * r1, y, Z + k2 * r1); uv.push(s * r0 / 6, k2 * r0 / 6, s * r1 / 6, k2 * r1 / 6); if (i < n && !(dash && i % 4 > 1)) { var b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } return c.add(c.geo(pos, uv, idx), m); }
      /* ganze Ringfahrbahn und Gehweg: die gefahrene Hälfte liegt einen Hauch höher darauf */
      disc(34, 62, Y - .10, tar); disc(62, 69, Y - .06, pave); disc(49.8, 50.15, Y - .075, line, 0, PI2, true); disc(60.6, 60.9, Y - .075, line);
      taken.push([X, Z, 70]);
      /* Einmündungen: erste und dritte Ausfahrt, abgesperrt */
      [1, -1].forEach(function (s) { var rx = -RING.dz * s, rz = RING.dx * s, st = [], uv = [], idx = [], n = 12; for (var i = 0; i <= n; i++) { var d = 58 + i * 7, w = i ? 7 : 11, x = X + rx * d, z = Z + rz * d, y = Math.max(hgt(x, z) + .22, lerp(Y - .09, hgt(x, z) + .22, Math.min(1, i / 3))); [-1, 1].forEach(function (g) { st.push(x - rz * w * g, y, z + rx * w * g); uv.push(g * w / 6, d / 6); }); if (i < n) { var b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } if (i > 1) taken.push([x, z, 9]); }
        var h = c.add(c.geo(st, uv, idx), tar); h.material.side = T.DoubleSide; var K = frame(X + rx * 72, Y, Z + rz * 72, -rx, -rz); for (i = -2; i <= 2; i++) { B.box(K, i * 3.2, .1, 0, 2.8, .9, .3, i % 2 ? 0xf0ece0 : 0xc8342c); G.box(K, i * 3.2, 1.1, .1, .3, .3, .3, 0xffa030, 1.3); } if (s < 0) { parked(K, -4, -9, o, 0xe8e6e0, true); parked(K, 3.4, -13, o, 0x24344c, true); parked(K, -3.6, -20, o, 0x7a1c20, true); } else { parked(K, 3.8, -8, o, 0x3a5a7a, true); parked(K, -3.6, -12, o, 0xb8bcc0, true); } });
      /* Insel: gewölbter Rasen, Beete in den Stadtfarben, Hecke, Springbrunnen */
      B.drum(F, 0, -1, 0, 29.6, 29.6, 1.5, 48, 0xc8bca0, [7, .2, 4]); [[29, 0x4c7030, .5, 26, .95], [26, 0x587c34, .95, 18, 1.5], [18, 0x628a3a, 1.5, 8, 1.8]].forEach(function (r) { B.drum(F, 0, r[2], 0, r[0], r[3], r[4] - r[2], 48, r[1]); });
      for (e = 0; e < 48; e++) { var a = PI2 * e / 48, s = Math.sin(a), k2 = Math.cos(a), K = frame(X + s * 24, Y + 1, Z + k2 * 24, s, k2); if (e % 6) B.box(K, 0, 0, 0, 2.9, .7, 1.8, [0xe8b42c, 0xf4efe2, 0xc8342c][(e / 2 | 0) % 3]); else { B.drum(K, 0, 0, 0, .1, .08, 5.4, 7, 0x2a302e); G.box(K, 0, 5.3, .25, .5, .7, .5, 0xffdca0, 1.2); halos.warm.push(K(0, 5.6, 0)); } if (e % 2) B.box(frame(X + s * 13, Y + 1.6, Z + k2 * 13, s, k2), 0, 0, 0, 1.6, .9, 1, 0x3a5a2a); }
      B.drum(F, 0, 1.4, 0, 8.6, 8.6, 1.2, 28, 0xd8caa6, [7, .3, 4, .8]); B.drum(F, 0, 2.5, 0, 7.9, 7.9, .05, 28, 0x6ab0d8); ring(G, F, 2.5, 8.66, .16, 0x9fd8ff, .9, 28); B.drum(F, 0, 2.4, 0, 1.6, .9, 2.4, 12, 0xd8caa6, [7, .3, 4, 1]); B.drum(F, 0, 4.8, 0, 1, 3.2, .7, 16, 0xe2d6b4, [0, 0, 4, 1]); halos.white.push(F(0, 5, 0), F(5, 3.4, 0), F(-5, 3.4, 0), F(0, 3.4, 5), F(0, 3.4, -5));
      /* Wasserstrahlen: Parabeln aus Tropfen */
      var drops = [], N0 = MOB ? 90 : 200, gm = new T.InstancedMesh(new T.IcosahedronGeometry(.16, 0), new T.MeshBasicMaterial({ color: 0xcfeaff }), N0), D = new T.Group(); for (e = 0; e < N0; e++) drops.push([PI2 * (e % 10) / 10, R(), e % 10 ? 1 : 0]); gm.frustumCulled = false; gm.name = "Springbrunnen"; c.group.add(gm); lampMs.push([gm.material, 0xcfeaff, .55]);
      c.ticks.push(function (t, cam) { gm.visible = !cam || Math.hypot(cam.position.x - X, cam.position.z - Z) < 420; if (!gm.visible) return; drops.forEach(function (d, i) { var u = (t * .62 + d[1]) % 1, r = d[2] ? 1 + u * 5.6 : (d[1] - .5) * .8, h = d[2] ? 5.2 + 5.6 * u * (1 - u) * 2.2 - u * 2.6 : 5.4 + 28 * u * (1 - u); D.position.set(X + Math.sin(d[0]) * r, Y + h, Z + Math.cos(d[0]) * r); D.scale.set(1, 1.8, 1); D.updateMatrix(); gm.setMatrixAt(i, D.matrix); }); gm.instanceMatrix.needsUpdate = true; });
      /* blaue Kreiselschilder und rot-weiße Pfeile am Inselrand der Einfahrt */
      for (e = -3; e <= 3; e++) { var b0 = Math.atan2(-RING.dx, -RING.dz) + e * .17, sx = Math.sin(b0), sz = Math.cos(b0), Q0 = frame(X + sx * 30.6, Y, Z + sz * 30.6, sx, sz); B.box(Q0, 0, .4, 0, .16, 1.4, .16, 0x5a605e); B.box(Q0, 0, 1.5, .12, 3, 1.5, .14, 0xc8342c); for (var g = 0; g < 3; g++) { [0, 1].forEach(function (u) { G.quad(Q0(-1.1 + g * .95 + (u ? 0 : 0), 1.62 + u * .62, .16), Q0(-.75 + g * .95, 1.62 + u * .62, .16), Q0(-.75 + g * .95, 2.24 + u * .62, .16), Q0(-1.1 + g * .95, 2.24 + u * .62, .16), 0xffffff, .45); }); } }
      done(o, "Kreisel");
    })();

    /* ================= Kirmes auf dem Schlossplatz: Riesenrad, Kettenkarussell, Buden ================= */
    (function fair() {
      var X = -1224, Z = -640, y = hgt(X, Z) + .1, ax = .05, az = Math.sqrt(1-ax*ax), o = own(), B = o.b, G = o.g, e, F = frame(X, y, Z, ax, az), RD = 33, HY = 38, LC = [0xff4a8a, 0x4ac8ff, 0xffd04a, 0x8aff7a, 0xff7a3a]; taken.push([X, Z, 27]); taken.push([X, Z - 26, 24]); taken.push([X - 62, Z + 34, 17]);
      /* Gestell */
      [-1, 1].forEach(function (s) { c.struts([[F(-17, -1, s * 5), F(0, HY, s * 2.6), 1, 1], [F(17, -1, s * 5), F(0, HY, s * 2.6), 1, 1], [F(-7.4, 12, s * 3.9), F(7.4, 12, s * 3.9), .4, .4]], new T.MeshLambertMaterial({ color: 0xf0ece4 }), BX); }); B.box(F, 0, -.6, 6, 34, 1.4, 12, 0x3a4a7a); for (e = 0; e < 17; e++) G.box(F, -16 + e * 2, .8, 6.1, .5, .5, .1, LC[e % 5], 1.2);
      /* Rad: eigene Gruppe, dreht sich langsam */
      var W = new T.Group(), wb = new Town(), wg = new Glow(), F0 = frame(0, 0, 0, 0, 1), m = 16; for (e = 0; e < m; e++) { var a = PI2 * e / m, b = PI2 * (e + 1) / m, p = [Math.sin(a), Math.cos(a)], q2 = [Math.sin(b), Math.cos(b)]; [-1.7, 1.7].forEach(function (z) { [RD, RD * .62].forEach(function (r) { wb.quad(F0(p[0] * r, p[1] * r, z), F0(q2[0] * r, q2[1] * r, z), F0(q2[0] * (r - .5), q2[1] * (r - .5), z), F0(p[0] * (r - .5), p[1] * (r - .5), z), 0xf0ece4); wb.quad(F0(q2[0] * r, q2[1] * r, z), F0(p[0] * r, p[1] * r, z), F0(p[0] * (r - .5), p[1] * (r - .5), z), F0(q2[0] * (r - .5), q2[1] * (r - .5), z), 0xf0ece4); });
          var nx = p[1] * .16, ny = -p[0] * .16; [1, -1].forEach(function (f) { wb.quad(F0(-nx * f, -ny * f, z), F0(nx * f, ny * f, z), F0(p[0] * RD + nx * f, p[1] * RD + ny * f, z), F0(p[0] * RD - nx * f, p[1] * RD - ny * f, z), 0xe6e2da); }); for (var u = 1; u < 9; u++) wg.box(F0, p[0] * RD * u / 9, p[1] * RD * u / 9 - .2, z + (z > 0 ? .3 : 0), .44, .44, .3, LC[(e + u) % 5], 1.3); for (u = 0; u < 4; u++) { var h = lerp(a, b, u / 4); wg.box(F0, Math.sin(h) * RD, Math.cos(h) * RD - .25, z + (z > 0 ? .34 : 0), .5, .5, .34, LC[(e + u) % 2 ? 2 : 0], 1.4); } }); }
      /* Am Außenring läuft eine sanfte Lichtwelle mit, die Speichen glühen abwechselnd. */
      var pulseTime={value:0}, bulbs=new T.MeshBasicMaterial({map:sheet,vertexColors:true});
      bulbs.color=glowM.color;
      bulbs.onBeforeCompile=function(shader) {
        shader.uniforms.fairTime=pulseTime;
        shader.vertexShader="uniform float fairTime;\n"+shader.vertexShader.replace("#include <color_vertex>",
          "#include <color_vertex>\n float arc=atan(position.y,position.x);float rad=length(position.xy);float wave=.5+.5*cos(arc*4.+rad*.42-fairTime*2.7);vColor.rgb*=.64+wave*wave*1.12;");
      };
      bulbs.customProgramCacheKey=function(){return "msSendLights";};
      W.add(wb.mesh(plainM)); W.add(wg.mesh(bulbs)); var spin = new T.Group(); spin.position.set.apply(spin.position, F(0, HY, 0)); spin.rotation.y = Math.atan2(ax, az); spin.add(W); c.group.add(spin); W.children.forEach(function (h) { h.name = "Riesenrad"; });
      var gb = c.merge([c.tint(new T.BoxGeometry(2.3, 1.3, 2.2).translate(0, -2.6, 0), 0xffffff), c.tint(new T.ConeGeometry(1.9, 1, 8).translate(0, -.3, 0), 0xf4efe2), c.tint(new T.BoxGeometry(.12, 1.7, .12).translate(1, -1.4, 0), 0xc0c4c8), c.tint(new T.BoxGeometry(.12, 1.7, .12).translate(-1, -1.4, 0), 0xc0c4c8)]), gm = new T.InstancedMesh(gb, new T.MeshLambertMaterial({ vertexColors: true }), m), D = new T.Group(); for (e = 0; e < m; e++) gm.setColorAt(e, new T.Color([0xc8342c, 0xe8b42c, 0x2a6ab8, 0x4a8a5a][e % 4])); gm.frustumCulled = false; gm.name = "Gondeln"; spin.add(gm);
      /* Stern um die Nabe und beleuchteter Schriftbogen am Fuß. */
      for(e=0;e<16;e++) {
        var t0=PI2*e/16,t1=PI2*(e+1)/16;
        var r0=e%2?2.45:4.7, r1=e%2?4.7:2.45;
        G.quad(F(0,HY,2.65),F(Math.cos(t0)*r0,HY+Math.sin(t0)*r0,2.65),F(Math.cos(t1)*r1,HY+Math.sin(t1)*r1,2.65),F(0,HY,2.65),e%2?0xffba39:0xffe6ab,.85);
      }
      G.box(F,0,HY-1.6,-2.62,3.2,3.2,.3,0xffc057,.78);
      B.box(F,0,3.73,6.51,13.42,3.98,.49,0x45223e);
      [-6.4,6.4].forEach(function(x){ B.box(F,x,0,6.37,.38,4,.4,0x4c3842); });
      label("S E N D",F(0,5.71,6.58),Math.atan2(ax,az),13.1,3.72,"#ffdf83","#642038");
      /* Kettenkarussell */
      var CX = X - 62, CZ = Z + 34, cy = hgt(CX, CZ) + .1, KF = frame(CX, cy, CZ, 0, 1); B.drum(KF, 0, -1, 0, 9, 9, 1.5, 24, 0x7a2430); B.drum(KF, 0, .5, 0, 1.6, 1.1, 11, 12, 0xe8b42c); var KG2 = new T.Group(), kb = new Town(), kg = new Glow(); kb.drum(F0, 0, 0, 0, 8.4, 8.4, 1.3, 20, 0xc8342c); kb.drum(F0, 0, 1.3, 0, 8.8, .5, 3, 20, 0xf0d8a0); ring(kg, F0, .1, 8.5, .3, 0xffd04a, 1.3, 20); ring(kg, F0, 1, 8.5, .3, 0xff4a8a, 1.3, 20); for (e = 0; e < 20; e++) { a = PI2 * e / 20; var s0 = Math.sin(a), k0 = Math.cos(a), r1 = 12.6, P0 = [s0 * 8, 0, k0 * 8], P1 = [s0 * r1, -5.4, k0 * r1]; [.05, -.05].forEach(function (g) { kb.quad([P0[0] + k0 * g, 0, P0[2] - s0 * g], [P0[0] - k0 * g, 0, P0[2] + s0 * g], [P1[0] - k0 * g, P1[1], P1[2] + s0 * g], [P1[0] + k0 * g, P1[1], P1[2] - s0 * g], 0xd0d4d8); }); kb.box(frame(P1[0], P1[1], P1[2], s0, k0), 0, -1.2, .3, .7, 1.2, .6, [0x2a6ab8, 0xe8b42c, 0x4a8a5a, 0xf0ece4][e % 4]); }
      KG2.add(kb.mesh(plainM)); KG2.add(kg.mesh(glowM)); KG2.position.set(CX, cy + 9.4, CZ); c.group.add(KG2);
      c.ticks.push(function (t) { pulseTime.value=t; var a = t * .11; W.rotation.z = -a; for (var e = 0; e < m; e++) { var b = PI2 * e / m + a; D.position.set(Math.sin(b) * RD, Math.cos(b) * RD, 0); D.updateMatrix(); gm.setMatrixAt(e, D.matrix); } gm.instanceMatrix.needsUpdate = true; KG2.rotation.y = t * .9; });
      /* Heller Zierkranz am Kettenkarussell und verschiedene Zeltdächer. */
      ring(G,KF,9.7,8.52,.23,0xffbf55,1.3,24);
      ring(G,KF,10.94,8.68,.22,0xff528a,1.15,24);
      /* Buden links und rechts der Straße: wechselnd Holz-Chalets (Crêpes/Mandeln/Waffeln) & gestreifte Kirmes-Zeltbuden mit echtem Tiefen-Innenraum */
      var L = span(9.62, 9.99), i0 = V(9.62);
      var BOOTH_NAMES = ["CRÊPES", "LOSE", "POMMES", "MANDELN", "PFEILE", "WAFFELN", "RINGE", "LIMO"];
      var BOOTH_BG = ["#4c1b24", "#1b2c4e", "#5a241c", "#462618", "#1a3c2e", "#521c2c", "#24264a", "#1e3a42"];
      [-1, 1].forEach(function (sd) {
        for (e = 2; e < L - 2; e += 3) {
          var F1 = sideF(i0 + e, sd, 6.4), idx = (e / 3 | 0), cc = [0xb82e2a, 0x245698, 0xc88a24, 0x2e6e48, 0x9c2c58][idx % 5], A = F1(0, 0, -2);
          if (!clear(A[0], A[2], 5) || !place(A[0], A[2], 3.6, 0)) continue;
          var chalet = idx % 2 === 0, bodyC = chalet ? 0x5c3a24 : 0x362a28, trimC = chalet ? 0xdcb46c : 0xf4e8ce;
          /* Rückwand & dunkler Innenraum-Korpus (zurückgesetzt für echte Verkaufs-Tiefe) */
          B.box(F1, 0, -1, -1.15, 6.6, 4.35, 2.85, bodyC, [8, .15 + idx * .07, 4, .32]);
          [-3.05, 3.05].forEach(function (px) {
            B.box(F1, px, -1, .18, .54, 4.35, 1.38, bodyC, [8, .2, 4, .4]);
            B.box(F1, px, -1, .26, .22, 4.35, .14, trimC, [0, 0, 4, .65]);
          });
          /* Warm beleuchtete Rückwand im Inneren der Bude + Regalböden */
          G.quad(F1(-2.72, 1.18, -1.08), F1(2.72, 1.18, -1.08), F1(2.72, 3.12, -1.08), F1(-2.72, 3.12, -1.08), 0xffb862, .56);
          B.box(F1, 0, 2.02, -.92, 5.1, .10, .28, 0x422a1c);
          B.box(F1, 0, 2.66, -.92, 5.1, .10, .28, 0x422a1c);
          /* Massiver Tresen-Unterbau mit Kassettierung & vorstehender Holz-Theke */
          B.box(F1, 0, -1, .34, 6.6, 2.16, 1.52, cc, [0, 0, 4, .42]);
          B.box(F1, 0, 1.14, .68, 6.76, .16, .92, 0xc8965a, [0, 0, 4, .58], 1, { floor: true });
          for (var p = -2; p <= 2; p++) {
            B.box(F1, p * 1.18, .16, .39, .92, .82, .08, chalet ? 0x482c1c : 0xf4ead6, [0, 0, 4, .48]);
          }
          /* Abgeschrägtes Vordach / Markise über der Theke */
          for (var g = 0; g < 8; g++) {
            var x0 = -3.3 + g * .825, x1 = x0 + .825, col = chalet ? (g % 2 ? 0x7c3626 : 0x5c281c) : (g % 2 ? 0xf6eed8 : cc);
            B.quad(F1(x0, 2.84, 1.38), F1(x1, 2.84, 1.38), F1(x1, 3.38, .14), F1(x0, 3.38, .14), col, 1, [0, 0, 4, .52]);
            B.quad(F1(x1, 2.82, 1.38), F1(x0, 2.82, 1.38), F1(x0, 3.36, .14), F1(x1, 3.36, .14), col, .45);
            relief(B, F1, (x0 + x1) * .5, 2.54, 1.39, .825, .32, col, .58);
          }
          /* Gerahmte Kirmes-Dachblende (Marquee) hinter der Leuchtschrift */
          B.box(F1, 0, 3.38, .48, 6.68, .58, 1.65, bodyC, [0, 0, 4, .42], 1, { floor: true });
          B.box(F1, 0, 3.94, .66, 6.1, 1.12, .22, 0x241c24);
          B.box(F1, 0, 5.06, .74, 6.28, .12, .28, trimC, [0, 0, 4, .85]);
          B.box(F1, 0, 3.86, .74, 6.28, .12, .28, trimC, [0, 0, 4, .85]);
          /* Warmes Unterlicht im Verkaufstresen + feine Glühbirnen-Lichterkette an Vordach & Blende */
          G.box(F1, 0, 3.06, .52, 4.9, .10, .18, 0xffd688, 1.45);
          [-1.6, 1.6].forEach(function (lx) { G.box(F1, lx, 2.86, -.35, .28, .32, .28, 0xffe09c, 1.4); });
          var firstG = G.f.length;
          for (g = 0; g < 11; g++) {
            var bx = -3.0 + g * .60;
            G.box(F1, bx, 3.88, .80, .15, .15, .12, g % 2 ? 0xffdf92 : LC[(idx + g) % 5], 1.55);
            if (!MOB && g % 2 === 0) G.box(F1, bx, 2.58, 1.42, .14, .16, .12, 0xffd482, 1.45);
          }
          nearDetail(G, firstG);
          halos.warm.push(F1(0, 2.6, 1.6));
          /* Dachform: abwechselnd gestreiftes Kirmes-Spitzzelt oder uriges Holz-Satteldach */
          var high = 5.9 + (idx % 4) * .42;
          if (!chalet) {
            for (var strip = 0; strip < 6; strip++) {
              var start = -3.26 + strip * 1.086;
              B.tri(F1(start, 3.96, .42), F1(start + 1.09, 3.96, .42), F1(0, high, -2.0), strip % 2 ? cc : 0xffefcf, 1, [0, 0, 4, .78]);
              B.tri(F1(start + 1.09, 3.96, -4.12), F1(start, 3.96, -4.12), F1(0, high, -2.0), strip % 2 ? cc : 0xffefcf);
            }
            [-1, 1].forEach(function (s) { B.tri(F1(s * 3.25, 3.96, -1.85 + s * 2.27), F1(s * 3.25, 3.96, -1.85 - s * 2.27), F1(0, high, -2.0), cc, 1, [0, 0, 4, .72]); });
            B.drum(F1, 0, high - .1, -2.0, .14, .04, .95, 6, 0xe8bc52);
            G.box(F1, 0, high + .62, -2.0, .28, .34, .28, 0xffdc92, 1.35);
          } else {
            B.gable(F1, 0, 3.96, .32, 6.7, 4.4, 2.15, 0, 0x6e3226, [9, .2 + idx * .07, 4], 0x5c3a24, [8, .2, 4, .45], .35);
          }
          /* Feinere Auslagen auf Theke & Regal (nur im Nahbereich gezeichnet) */
          if (!MOB) {
            var firstB = B.f.length;
            for (var j = -2; j <= 2; j++) {
              B.box(F1, j * 1.06, 1.30, .44, .48, .26 + ((j + idx + 4) % 3) * .12, .38, [0xe2c48a, 0xc84a34, 0x487a58, 0xd8943a][(idx + j + 4) % 4], [0, 0, 4, .6]);
              B.drum(F1, j * 1.06, 2.12, -.88, .16, .14, .34, 5, [0xd4a45c, 0xc63c36, 0x3a6e8c, 0xe6be54][(idx + j + 6) % 4], [0, 0, 4, .5]);
            }
            nearDetail(B, firstB);
          }
          var nameIdx = idx % BOOTH_NAMES.length;
          label(BOOTH_NAMES[nameIdx], F1(0, 4.50, .74), Math.atan2(F1(0, 0, 1)[0] - F1(0, 0, 0)[0], F1(0, 0, 1)[2] - F1(0, 0, 0)[2]), 5.5, .96, "#ffe8a4", BOOTH_BG[nameIdx]);
        }
      });
      [[-34, 30, 17], [0, 34, 17], [34, 30, 15], [-34, 4, 14], [48, 22, 14]].forEach(function (p) { taken.push([X + p[0], Z + p[1], p[2]]); });
      for (e = 0; e < 5; e++) halos.fire.push(F((e - 2) * 9, 4, 8)); beacons.push(F(0, HY + RD + 3, 0)); done(o, "Kirmes");
      /* Lichterketten über der Straße */
      var wires = [], lamps = []; for (i = V(9.6), n = 0; i < V(9.98); i += 5, n++) { q = P[i]; var A0 = null; for (j = 0; j <= 10; j++) { var u = j / 10 * 2 - 1, d = u * (q.wall + 4), T1 = [q.p.x + q.r.x * d, q.p.y + 9.4 - 2 * (1 - u * u), q.p.z + q.r.z * d]; if (A0) wires.push([A0, T1, .04, .04]); lamps.push({ x: T1[0], y: T1[1] - .16, z: T1[2], c: LC[(j + n) % 5] }); A0 = T1; } } addLamps(wires, lamps);
    })();

    /* ================= Restaurantmeile hin und zurück ================= */
    (function restaurants() {
      var kindSeq = 0;
      function make(i, s, q) {
        /* 5 abwechselnde Bautypen (Gründerzeit, Giebel-Gasthaus, Loft-Brasserie, Pergola-Hof, Kolonnaden-Loggia) */
        var knd = (kindSeq++) % 5;
        var w = knd === 1 ? 8.8 + R() * 2.8 : knd === 2 ? 12.2 + R() * 4.2 : knd === 3 ? 11.4 + R() * 4.2 : 10.6 + R() * 5.2;
        var fl = knd === 1 ? 2 + Math.floor(R() * 2) : knd === 3 ? 2 + Math.floor(R() * 2) : 2 + Math.floor(R() * 2.6);
        return { w: w, d: 13 + R() * 2.5, gap: 4.5, fn: function (F, ch, seed, w, d) {
          if (knd === 0) altbau(F, w, d, fl, seed, ch, true, true);
          else if (knd === 1) gastroGiebel(F, w, d, fl, seed, ch);
          else if (knd === 2) gastroLoft(F, w, d, seed, ch);
          else if (knd === 3) gastroHof(F, w, d, fl, seed, ch);
          else gastroLoggia(F, w, d, fl, seed, ch);
          if (!MOB || seed < .5) for (var e = 0; e < 3; e++) sitters.push([F((R() - .5) * (w - 2), .02, (knd === 3 ? -.4 : 1.4) + R() * 2.4), R() * 6.3]);
        } };
      }
      function gasse() {
        /* Altstadt-Gassen (Domgasse & Kirchgasse): Wechsel aus westfälischen Giebelhäusern & detailreichen Gründerzeit-Läden mit Laternen */
        var knd = (kindSeq++) % 2, fl = 2 + Math.floor(R() * 2.2);
        return { w: 7.8 + R() * 3.4, d: 11, gap: 1.5, fn: function (F, ch, seed, w, d) {
          if (knd === 0) gastroGiebel(F, w, d, fl, seed, ch);
          else altbau(F, w, d, fl, seed, ch, true, true);
        } };
      }
      function altstadtEck() {
        /* Rahmung direkt neben der Lambertikirche: Sandstein- & Klinker-Giebelhäuser im Stil des Prinzipalmarkts */
        var fl = 3 + Math.floor(R() * 1.4);
        return { w: 8.6 + R() * 2.8, d: 12.5, gap: 2.2, fn: function (F, ch, seed, w, d) {
          gastroGiebel(F, w, d, fl, seed, ch);
        } };
      }
      row(V(1.96), span(1.96, 3.04), [-1, 1], 5.9, make); row(V(18.12), span(18.12, 18.95), [-1, 1], 2.6, gasse); row(V(15.3), span(15.3, 16.2), [-1, 1], 2.4, gasse); row(V(14.98), span(14.98, 15.34), [-1], 7, altstadtEck);
      row(V(14.1), span(14.1, 15.3), [1], 7, make); row(V(17.98), span(17.98, 18.14), [-1, 1], 6.4, altstadtEck);
      /* Lichterketten quer über die Straße (erste Restaurantstraße bleibt bewusst frei, Domgasse verbindet Domplatz & Prinzipalmarkt) */
      var wires = [], lamps = []; [[15.44, 15.72], [18.44, 18.8], [20.32, 20.86]].forEach(function (z) { for (i = V(z[0]), n = 0; i < V(z[1]); i += 5, n++) { q = P[i]; var A = null; for (j = 0; j <= 9; j++) { var u = j / 9 * 2 - 1, d = u * (q.wall + 5), X = [q.p.x + q.r.x * d + q.t.x * (n % 2 ? u * 5 : 0), q.p.y + 9 - 2.2 * (1 - u * u), q.p.z + q.r.z * d + q.t.z * (n % 2 ? u * 5 : 0)]; if (A) wires.push([A, X, .04, .04]); lamps.push({ x: X[0], y: X[1] - .16, z: X[2], c: [0xffe0a8, 0xffc070, 0xffe0a8, 0xffa860][(j + n) % 4] }); A = X; } } }); addLamps(wires, lamps);
    })();

    /* ================= Straße um die Promenade herum: hier fahren die Autos ================= */
    (function ringRoad() {
      var pts = [[-1162, -790], [-1162, -690], [-1154, -668], [-1134, -656], [-1000, -655], [-834, -657], [-812, -669], [-804, -691], [-804, -790]], fine = [], o = own(), B = o.b, G = o.g, i, e, F0 = frame(0, 0, 0, 0, 1), sum = [0];
      for (i = 0; i < pts.length - 1; i++) { var A = pts[i], D = pts[i + 1], m = Math.ceil(Math.hypot(D[0] - A[0], D[1] - A[1]) / 6); for (e = 0; e < m; e++) fine.push([lerp(A[0], D[0], e / m), lerp(A[1], D[1], e / m)]); } fine.push(pts[pts.length - 1]); for (e = 0; e < 4; e++) fine = fine.map(function (p, n) { var a = fine[Math.max(0, n - 1)], b = fine[Math.min(fine.length - 1, n + 1)]; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4]; });
      var y = fine.map(function (p) { return Math.max(hgt(p[0], p[1]), hgt(p[0] + 5, p[1] + 5), hgt(p[0] - 5, p[1] - 5), hgt(p[0] + 5, p[1] - 5), hgt(p[0] - 5, p[1] + 5)) + .22; }); for (e = 0; e < 3; e++) y = y.map(function (v, n) { return Math.max(v, ((y[n - 1] || v) + v + (y[n + 1] || v)) / 3); });
      function nrm(n) { var a = fine[Math.max(0, n - 1)], b = fine[Math.min(fine.length - 1, n + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return [x / l, z / l]; }
      for (i = 0; i < fine.length - 1; i++) { var t0 = nrm(i), t1 = nrm(i + 1), a = fine[i], b = fine[i + 1]; sum.push(sum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); taken.push([a[0], a[1], 8]); [[-5.2, 5.2, 0, 0x36383e], [-7.4, -5.2, .12, 0x8a7a70], [5.2, 7.4, .12, 0x8a7a70], i % 2 ? null : [-.09, .09, .03, 0xe8e4d8]].forEach(function (r) { if (!r) return; function q(p, t, d, h) { return [p[0] - t[1] * d, h + r[2], p[1] + t[0] * d]; } B.quad(q(a, t0, r[0], y[i]), q(a, t0, r[1], y[i]), q(b, t1, r[1], y[i + 1]), q(b, t1, r[0], y[i + 1]), r[3]); });
        if (i % 5 === 2) { var s = i % 10 === 2 ? 1 : -1, P0 = [a[0] - t0[1] * 6.2 * s, y[i], a[1] + t0[0] * 6.2 * s]; B.drum(F0, P0[0], P0[1] - .5, P0[2], .09, .07, 7, 7, 0x3a4240); G.box(F0, P0[0] + t0[1] * s, P0[1] + 6.2, P0[2] - t0[0] * s, .5, .14, .5, 0xffd8a0, 1.5); halos.warm.push([P0[0], P0[1] + 6.2, P0[2]]); cones.push([[P0[0], P0[1] + 6.1, P0[2]], 3, 6]); } }
      done(o, "Ringstraße", true);
      var L = sum[sum.length - 1], cars = (MOB ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7]).map(function (n) { var tb = new Town(), tg = new Glow(), g = new T.Group(); parked(F0, 0, 0, { b: tb }, CARC[n * 3 % 7]); [-.6, .6].forEach(function (d) { tg.box(F0, 2.12, .55, d + .12, .08, .18, .34, 0xfff2d8, 2); tg.box(F0, -2.12, .6, d + .12, .08, .16, .34, 0xff3028, 1.4); }); g.add(tb.mesh(plainM)); g.add(tg.mesh(glowM)); c.group.add(g); return { g: g, u: (n >> 1) / (MOB ? 2 : 4) + n % 2 * .11, v: 9.5, s: n % 2 ? 1 : -1 }; });
      c.ticks.push(function (t, cam) { var on = !cam || Math.hypot(cam.position.x + 1000, cam.position.z + 640) < 420; cars.forEach(function (a) { a.g.visible = on; if (!on) return; var x = (a.u * L + t * a.v) % L, d = a.s > 0 ? x : L - x, i = 0; while (i < sum.length - 2 && sum[i + 1] < d) i++; var f = (d - sum[i]) / (sum[i + 1] - sum[i]), p = fine[i], q = fine[i + 1], t0 = nrm(i), t1 = nrm(i + 1), tx = lerp(t0[0], t1[0], f), tz = lerp(t0[1], t1[1], f); a.g.position.set(lerp(p[0], q[0], f) - tz * 2.6 * a.s, lerp(y[i], y[i + 1], f) + .02, lerp(p[1], q[1], f) + tx * 2.6 * a.s); a.g.rotation.y = Math.atan2(-tz * a.s, tx * a.s); a.g.scale.setScalar(Math.max(.001, Math.min(1, x / 14, (L - x) / 14))); }); });
    })();
    (function beerGarden() {
      /* Biergarten im Grünen neben der Promenade */
      var X = -932, Z = -536, o = own(), B = o.b, G = o.g, y = hgt(X, Z), F = frame(X, y, Z, 0, -1), wires = [], lamps = [], e, n; if (!clear(X, Z, 14)) return; taken.push([X, Z, 15], [X - 14, Z, 9], [X + 14, Z, 9]);
      B.quad(F(-20, .16, 9), F(20, .16, 9), F(20, .16, -9), F(-20, .16, -9), 0xa08a68); for (e = -3; e <= 3; e++) [-4.6, 0, 4.6].forEach(function (d, m) { B.box(F, e * 5.2, .8, d + .4, 2.4, .1, .8, 0xe0a040, null, 1, { floor: true }); [-.9, .9].forEach(function (u) { B.box(F, e * 5.2, .46, d + u + .15, 2.4, .08, .3, 0xe0a040, null, 1, { floor: true }); }); B.box(F, e * 5.2, .16, d + .1, 2, .7, .2, 0x3a6a3a); G.box(F, e * 5.2, .95, d + .1, .16, .24, .16, 0xffd070, 1.4); if ((e + m) % 2 === 0) sitters.push([F(e * 5.2 + .5, .02, d + .9), 3.1], [F(e * 5.2 - .5, .02, d - .9), 0]); });
      B.box(F, 0, 0, -11, 14, 3.2, 4, 0x8a5a34, [8, .2, 4]); B.gable(F, 0, 3.2, -11, 14, 4, 2, 0, 0x7a3a2c, [9, .2, 4], 0x8a5a34, [0, 0, 0], .7); G.quad(F(-6, 1, -10.94), F(6, 1, -10.94), F(6, 2.7, -10.94), F(-6, 2.7, -10.94), 0xffc878, 1.1); label("BIERGARTEN", F(0, 3.75, -10.2), Math.PI, 8, 1, "#ffe08a", "#4a2a18"); halos.warm.push(F(-3, 2, -10), F(3, 2, -10));
      [-19, 0, 19].forEach(function (u) { [-9, 9].forEach(function (d) { B.box(F, u, 0, d, .16, 5.4, .16, 0x4a3424); }); }); [[-19, -9, 0, 9], [0, 9, 19, -9], [-19, 9, 0, -9], [0, -9, 19, 9], [-19, -9, -19, 9], [19, -9, 19, 9], [0, -9, 0, 9]].forEach(function (w) { var prev = null; for (e = 0; e <= 9; e++) { var u = e / 9, p = F(lerp(w[0], w[2], u), 5.2 - 4.4 * u * (1 - u), lerp(w[1], w[3], u)); if (prev) wires.push([prev, p, .04, .04]); lamps.push({ x: p[0], y: p[1] - .15, z: p[2], c: [0xffd890, 0xffb060, 0xff8a60, 0xfff0c8][e % 4] }); prev = p; } }); done(o, "Biergarten"); addLamps(wires, lamps);
    })();
    var sway = { value: 0 };
    /* ================= Münsterland: Höfe, Weiden, Strohballen, Windräder ================= */
    (function countryside() {
      var o = own(), B = o.b, G = o.g, F0 = frame(0, 0, 0, 0, 1), e, n;
      function farm(X, Z, dx, dz, seed) { if (!clear(X, Z, 22)) return; taken.push([X, Z, 24]); var y = hgt(X, Z), F = frame(X, y, Z, dx, dz), ch = chunk(X, Z), D = ch.b, L = ch.g, br = 0x8c4836;
        /* Bauernhaus mit großem Tor, Scheune und Silo, davor der Hof */
        D.box(F, 0, -4, 6, 18, 4, 26, 0x5c5048); D.box(F, 0, 0, 6, 18, 4.6, 26, br, [1, seed, 4]); D.gable(F, 0, 4.6, 6, 18, 26, 8.4, 1, 0x7a3a2c, [9, seed, 4], 0xe2d8c2, [0, 0, 4, .25], .8); D.arch(F, 0, 0, 6.2, 5, 2.6, 4.6, .4, 0xe8dcc0, [0, 0, 4, .5], false, 8); relief(D, F, 0, 0, 6.12, 4.6, 4.4, 0x2a5a38, .3); [-6, 6].forEach(function (u) { D.box(F, u, 1.2, 6.2, 1.9, 2, .2, 0xf0ece0); L.quad(F(u - .8, 1.35, 6.24), F(u + .8, 1.35, 6.24), F(u + .8, 3.05, 6.24), F(u - .8, 3.05, 6.24), 0xffc878, .9); }); [-3, 0, 3].forEach(function (u) { L.quad(F(u - .6, 6, 6.1), F(u + .6, 6, 6.1), F(u + .6, 7.4, 6.1), F(u - .6, 7.4, 6.1), 0xffb860, .7); }); for (var h = 0; h < 4; h++) [-1, 1].forEach(function (s) { D.quad(F(s * (9 - h * 2.1), 4.6 + h * 1.96, 6.14), F(s * (8.7 - h * 2.1), 4.6 + h * 1.96, 6.14), F(s * (8.7 - h * 2.1), 5 + h * 1.96, 6.14), F(s * (9 - h * 2.1), 5 + h * 1.96, 6.14), 0x5a3a28); });
        D.box(F, -24, -3, 0, 13, 8.4, 24, 0x7a4434, [8, seed, 4]); D.gable(F, -24, 5.4, 0, 13, 24, 5.6, 1, 0x5a5250, [9, seed, 4], 0x7a4434, [8, seed, 4], .6); relief(D, F, -24, 0, .1, 6, 4.6, 0x3a4a34); D.drum(F, 21, -2, -10, 3.2, 3.2, 13, 16, 0xb8bcc0); D.drum(F, 21, 11, -10, 3.3, .3, 2.4, 16, 0x8a9096);
        D.quad(F(-30, .1, 17), F(16, .1, 17), F(16, .1, 6), F(-30, .1, 6), 0x8a7c68); D.drum(F, 12, 0, 13, .10, .07, 5.6, 7, 0x3a4240); L.box(F, 12, 5.5, 13.2, .6, .3, .5, 0xffdca8, 1.6); halos.warm.push(F(12, 5.4, 13), F(0, 3, 7)); cones.push([F(12, 5.4, 13), 3, 5.4]);
        /* Trecker */ var K = function (a, b, d) { return F(a - 13, b, d + 11); }; D.box(K, 0, .7, .5, 3, .9, 1, 0x3a7a34); D.box(K, -.7, 1.5, .65, 1.4, 1.5, 1.3, 0x2a3a2c); [[-.9, .85], [1.2, .5]].forEach(function (w) { [-.75, .75].forEach(function (s) { for (var a = 0; a < 10; a++) { var p = PI2 * a / 10, q = PI2 * (a + 1) / 10; D.quad(K(w[0], w[1], s + .16), K(w[0] + Math.cos(p) * w[1], w[1] + Math.sin(p) * w[1], s + .16), K(w[0] + Math.cos(q) * w[1], w[1] + Math.sin(q) * w[1], s + .16), K(w[0], w[1], s + .16), a % 2 ? 0x18181a : 0xc8a020); D.quad(K(w[0], w[1], s - .16), K(w[0] + Math.cos(q) * w[1], w[1] + Math.sin(q) * w[1], s - .16), K(w[0] + Math.cos(p) * w[1], w[1] + Math.sin(p) * w[1], s - .16), K(w[0], w[1], s - .16), 0x18181a); } }); }); }
      farm(505, -300, -.3, -.95, .31); farm(770, -462, .2, .98, .52); farm(1088, -250, -1, .1, .64); farm(420, -462, .4, .9, .22); farm(860, -170, .9, -.4, .44);
      /* Rundballen und schwarzbunte Kühe */
      var bales = []; for (e = 0, n = 0; n < (MOB ? 26 : 60) && e < 500; e++) { var x = 300 + R() * 900, z = -700 + R() * 590; if (!clear(x, z, 5) || !place(x, z, 1.6, .6)) continue; bales.push({ x: x, y: hgt(x, z) + .78, z: z, ry: R() * 6.3, s: .95 + R() * .2, c: [0xd8b456, 0xc8a044, 0xe0c068][n % 3] }); n++; }
      c.inst(new T.CylinderGeometry(.85, .85, 1.3, 14).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffffff }), bales);
      var bx = function (w, h, d, x, y, z, col) { return c.tint(new T.BoxGeometry(w, h, d).translate(x, y, z), col); }, cows = [], cow = c.merge([bx(.62, .72, 1.6, 0, 1.0, 0, 0xf2eee6), bx(.64, .46, .5, 0, 1.12, .3, 0x1a1818), bx(.64, .5, .42, 0, 1.02, -.52, 0x1a1818), bx(.36, .4, .52, 0, 1.36, 1.0, 0x1a1818), bx(.24, .2, .14, 0, 1.24, 1.3, 0xe8b0a0), bx(.13, .66, .13, .2, .33, .6, 0xf2eee6), bx(.13, .66, .13, -.2, .33, .6, 0xf2eee6), bx(.13, .66, .13, .2, .33, -.6, 0xf2eee6), bx(.13, .66, .13, -.2, .33, -.6, 0xf2eee6)]);
      [[455, -372, 8], [610, -340, 9], [700, -470, 7], [905, -245, 6], [1060, -350, 8]].forEach(function (g) { for (e = 0; e < g[2]; e++) { var x = g[0] + (R() - .5) * 44, z = g[1] + (R() - .5) * 26; if (clear(x, z, 4) && place(x, z, 1.3, .4)) cows.push({ x: x, y: hgt(x, z), z: z, ry: R() * 6.3, s: 1.15 + R() * .15 }); } });
      c.inst(cow, new T.MeshLambertMaterial({ vertexColors: true }), cows);
      /* Weidezäune und Leitpfosten entlang der Landstraße */
      var posts = [], rails = []; [[22.5, 23.9, -1], [23.5, 24.3, 1], [24.5, 26.6, -1], [25.8, 26.8, 1]].forEach(function (g) { var i0 = V(g[0]), L = span(g[0], g[1]), last = null; for (e = 0; e < L; e += 2) { var i = (i0 + e) % N, q = P_(i), d = g[2] * (q.wall + 7.4), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (c.inCutOpen(i, g[2]) || !clear(x, z, 2)) { last = null; continue; } var y = hgt(x, z); posts.push({ x: x, y: y + .5, z: z, sx: .15, sy: 1.5, sz: .15 }); if (last) [.55, 1.05].forEach(function (h) { rails.push([[last[0], last[1] + h, last[2]], [x, y + h, z], .09, .07]); }); last = [x, y, z]; } }); var wm = new T.MeshLambertMaterial({ color: 0x9a7c58 }); c.inst(BX, wm, posts); c.struts(rails, wm, BX);
      var lp = [], lt = []; [[V(LAND[0]), span(LAND[0], LAND[1]), 1], [V(PROM[0]), span(PROM[0], PROM[1]), 0]].forEach(function (g) { for (var i = Math.ceil(g[0] / 4) * 4; i < g[0] + g[1]; i += 4) [-1, 1].forEach(function (s) { var q = P_(i); if (c.inCutOpen(i, s)) return; var p = c.at(k, i % N, s * (q.wall + .14), 0); lp.push({ x: p[0], y: p[1] + .36, z: p[2], ry: q.h, sx: .15, sy: .84, sz: .12, c: g[2] ? 0xf4f2ec : 0x5a4634 }); if (g[2]) lt.push({ x: p[0], y: p[1] + .58, z: p[2], ry: q.h, sx: .16, sy: .14, sz: .13, c: 0x1a1a1c }); }); }); c.inst(BX, new T.MeshLambertMaterial({ color: 0xffffff }), lp); c.inst(BX, new T.MeshLambertMaterial({ color: 0xffffff }), lt);
      /* Maisfelder und Wegrand: Gras, Mohn und Kornblumen */
      var gt = c.tex(cv(512, 256, function (x) { x.clearRect(0, 0, 512, 256); var r = rng(91), i; x.lineCap = "round"; for (i = 0; i < 150; i++) { var X = 14 + r() * 228, h = 70 + r() * 150, b = (r() - .5) * 60, g = 90 + r() * 110; x.strokeStyle = "rgb(" + (g * .82 | 0) + "," + (g | 0) + "," + (g * .38 | 0) + ")"; x.lineWidth = 2.5 + r() * 3.5; x.beginPath(); x.moveTo(X, 256); x.quadraticCurveTo(X, 256 - h * .6, X + b, 256 - h); x.stroke(); if (i % 9 === 0) { x.fillStyle = ["#e8342a", "#5a7aff", "#fff2e0", "#ffcf3a"][(i / 9 | 0) % 4]; for (var e = 0; e < 5; e++) { x.beginPath(); x.arc(X + b + Math.cos(e * 1.26) * 6, 256 - h + Math.sin(e * 1.26) * 6, 6, 0, 7); x.fill(); } } }
        for (i = 0; i < 5; i++) { X = 280 + i * 50 + r() * 10; x.strokeStyle = "#7a9a3a"; x.lineWidth = 8; x.beginPath(); x.moveTo(X, 256); x.lineTo(X, 24); x.stroke(); for (e = 0; e < 9; e++) { var s = e % 2 ? 1 : -1, Y = 226 - e * 22; x.strokeStyle = ["#6a9a34", "#88b444", "#567f2a"][e % 3]; x.lineWidth = 9; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + s * 22, Y - 34, X + s * 38, Y - 4); x.stroke(); } x.strokeStyle = "#d8b04a"; x.lineWidth = 5; for (e = -1; e <= 1; e++) { x.beginPath(); x.moveTo(X, 30); x.lineTo(X + e * 10, 4); x.stroke(); } x.fillStyle = "#e8c04a"; x.fillRect(X + 4, 120, 9, 30); } }), 1, 1); gt.wrapS = gt.wrapT = T.ClampToEdgeWrapping;
      function cross(u0, u1, w, h, m) { var p = [], u = [], f = [], nn = []; for (var e = 0; e < m; e++) { var a = Math.PI * e / m, x = Math.cos(a) * w / 2, z = Math.sin(a) * w / 2, o = e * 4; p.push(-x, 0, -z, x, 0, z, x, h, z, -x, h, -z); u.push(u0, .01, u1, .01, u1, .99, u0, .99); nn.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); f.push(o, o + 1, o + 2, o, o + 2, o + 3); } var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setAttribute("normal", new T.Float32BufferAttribute(nn, 3)); g.setIndex(f); return g; }
      var gm = new T.MeshLambertMaterial({ map: gt, alphaTest: .42, side: T.DoubleSide }); gm.onBeforeCompile = function (s) { s.uniforms.sway = sway; s.vertexShader = "uniform float sway;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.x+=position.y*.09*sin(sway*1.6+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3);\n#endif"); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal=normalize(vNormal);"); }; gm.customProgramCacheKey = function () { return "muensterGras"; };
      var tufts = [], corn = [], i0 = V(LAND[0]), LL = span(LAND[0], LAND[1]); for (e = 0; e < (MOB ? 420 : 1300); e++) { var i = (i0 + Math.floor(R() * LL)) % N, s = R() < .5 ? -1 : 1, q = P_(i), d = s * (q.wall + .9 + Math.pow(R(), 1.6) * 9); x = q.p.x + q.r.x * d + q.t.x * R() * 3; z = q.p.z + q.r.z * d + q.t.z * R() * 3; if (c.inCutOpen(i, s) || c.inCutOpen(i + 1, s) || !clear(x, z, .5)) continue; tufts.push({ x: x, y: Math.max(hgt(x, z), Math.abs(d) < q.wall + 2 ? q.p.y - .7 : -9) - .1, z: z, ry: R() * 6.3, s: .7 + R() * .6 }); }
      [[23.32, 23.86, -1], [24.5, 24.9, -1], [25.95, 26.5, 1], [22.36, 22.62, -1]].forEach(function (g) { var a = V(g[0]), L = span(g[0], g[1]); for (var e = 0; e < L; e++) for (var w = 0; w < (MOB ? 3 : 6); w++) for (var h = 0; h < 2; h++) { var q = P_(a + e), d = g[2] * (q.wall + 10 + w * 1.7), x = q.p.x + q.r.x * d + q.t.x * h * 1.5, z = q.p.z + q.r.z * d + q.t.z * h * 1.5; if (!clear(x, z, 1.6)) continue; corn.push({ x: x, y: hgt(x, z) - .1, z: z, ry: R() * 6.3, s: .9 + R() * .25 }); if (h === 0 && e % 4 === 0 && w % 3 === 1) taken.push([x, z, 4]); } });
      var gi = c.inst(cross(.004, .49, 1.7, 1.15, 2), gm, tufts), ci = c.inst(cross(.52, .99, 2.3, 2.5, 2), gm, corn); if (gi) { gi.name = "Wegrand"; gi.userData.to = MOB ? 70 : 130; } if (ci) { ci.name = "Mais"; ci.userData.to = MOB ? 110 : 230; }
      /* Windräder */
      var rot = []; [[560, -640, 1], [760, -720, 1.1], [980, -600, 1], [1190, -430, 1.15], [1230, -120, 1]].forEach(function (w, n) { var X = w[0], Z = w[1], S = w[2], y = hgt(X, Z), F = frame(X, y, Z, -.55, .83); B.drum(F, 0, -3, 0, 2.2 * S, 1.1 * S, 72 * S, 14, 0xeef0f0); B.box(F, 0, 68 * S, 3.4 * S, 2.6 * S, 2.8 * S, 8 * S, 0xe6e8e8); beacons.push(F(0, 72.6 * S, -1)); taken.push([X, Z, 5]); var tb = new Town(); for (var a = 0; a < 3; a++) { var t = a * PI2 / 3, cx = Math.cos(t), sy = Math.sin(t), pt = function (l, w0, d) { return [cx * l - sy * w0, sy * l + cx * w0, d]; }; [[.2, 0], [-.2, 1]].forEach(function (g) { var Q = [pt(1, -1.1, g[0]), pt(1, 1.1, g[0]), pt(31, .3, g[0]), pt(31, -.2, g[0])]; if (g[1]) Q.reverse(); tb.quad(Q[0], Q[1], Q[2], Q[3], 0xf4f6f6); }); } tb.drum(F0, 0, -.9, .9, .9, .9, 1.8, 10, 0xe0e4e4); var g = new T.Group(), m = tb.mesh(plainM), p = F(0, 69.5 * S, 4.2 * S); g.add(m); m.scale.setScalar(S); g.position.set(p[0], p[1], p[2]); g.rotation.y = Math.atan2(-.55, .83); c.group.add(g); rot.push([m, n]); }); c.ticks.push(function (t) { rot.forEach(function (r) { r[0].rotation.z = -t * (.62 + r[1] * .05) - r[1]; }); });
      /* Glühwürmchen über den Wiesen */
      var fly = []; for (e = 0; e < (MOB ? 50 : 130); e++) { x = 300 + R() * 760; z = -470 + R() * 340; if (clear(x, z, 2)) fly.push([x, hgt(x, z) + .5 + R() * 1.8, z]); } var fm = c.glows(fly, .5, 0xd8ff70, .9); if (fm) c.ticks.push(function (t) { fm.material.opacity = ss(.8, 1.6, now) * (.55 + .45 * Math.sin(t * 1.7)); fm.position.x = Math.sin(t * .3) * 1.5; });
      done(o, "Münsterland");
    })();
    /* ================= Viertel zwischen den Straßen und Umgebung ================= */
    (function town() {
      /* Straßenränder außerhalb der Lokale */
      function wohn(lo, hi, gap) { return function () { return { w: 11 + R() * 9, d: 11 + R() * 3, gap: gap || 6, fn: function (F, ch, seed, w, d) { haus(F, w, d, lo + Math.floor(R() * (hi - lo + 1)), seed, ch, false); } }; }; }
      function gross() {
        var fl = 3 + Math.floor(R() * 3);
        return { w: 24 + R() * 12, d: 14, gap: 8, fn: function (F, ch, seed, w, d) {
          var g0 = 4.2, H = g0 + fl * 3.55, brick = seed < .62, wc = brick ? KLINK[Math.floor(seed * 40) % 5] : 0xd8d4c8, stC = brick ? 0x524640 : 0x7e7a72, B = ch.b, G = ch.g;
          B.box(F, 0, -4, 0, w, 4, d, 0x4a4644);
          /* Zurückliegende verglaste Lobby mit Kolonnaden-Pfeilern & warmem Vordachlicht */
          B.box(F, 0, 0, -1.6, w - .6, g0, d - 1.6, 0x262c34, [3, seed, 4, .18]);
          var cols = Math.max(4, Math.round(w / 5.2)), e;
          for (e = 0; e <= cols; e++) B.box(F, -w / 2 + .35 + (w - .7) * e / cols, 0, .06, .62, g0, .62, stC, [7, seed, 4, .25]);
          B.box(F, 0, g0, .38, w + .32, .42, d + .5, stC, [0, 0, 4, .3], 1, { floor: true });
          /* Hauptkörper mit Ecklisenen & verglastem Treppenhaus-Risalit (bricht Endlos-Bänder auf) */
          B.box(F, 0, g0 + .42, 0, w, H - g0, d, wc, [2, seed, 4, .18], 1, { base: -g0 });
          [-1, 1].forEach(function (s) { B.box(F, s * (w / 2 - .45), g0, .24, .9, H - g0 + .42, .32, stC, [7, seed, 4, .22]); });
          var rx = (seed * 19 % 1 < .5 ? -.26 : .26) * w;
          B.box(F, rx, 0, .62, 4.6, H + 1.1, 1.4, 0x2e343c, [3, seed + .4, 4, .28]);
          B.box(F, rx, 3.3, 1.9, 5.4, .26, 1.5, 0x2e3238, null, 1, { floor: true });
          G.box(F, rx, 3.2, 1.35, 4.2, .08, .22, 0xffd690, 1.45);
          halos.warm.push(F(rx, 2.8, 1.4));
          /* Dachkante & zurückgesetztes Staffelgeschoss / Technikaufbau */
          B.box(F, 0, H + .42, .34, w + .56, .52, d + .62, 0x3e4046);
          B.box(F, -rx * .5, H + .94, -2.6, w * .52, 2.9, d - 4.4, brick ? 0x62666c : 0x8a8c8e, [3, seed + .2, 4]);
          B.box(F, -rx * .5, H + 3.84, -2.4, w * .54, .32, d - 4.0, 0x3e4046);
        } };
      }
      row(V(27.5), span(27.5, .3), [1], 9, wohn(3, 4)); row(V(27.35), span(27.35, 27.62), [-1], 9, wohn(2, 3)); row(V(.42), span(.42, 1.36), [1], 10, gross); row(V(.5), span(.5, 1.36), [-1], 10, wohn(2, 4)); row(V(21.56), span(21.56, 22.0), [-1, 1], 10, wohn(2, 3)); row(V(8.9), span(8.9, 9.95), [1], 14, wohn(3, 4, 10)); row(V(10.4), span(10.4, 10.86), [1], 46, wohn(3, 4, 5)); row(V(3.8), span(3.8, 7), [1], 9, gross); row(V(3.8), span(3.8, 4.5), [-1], 9, wohn(3, 4)); row(V(5.6), span(5.6, 6.9), [-1], 10, wohn(2, 3)); row(V(16.1), span(16.1, 18.1), [-1, 1], 24, wohn(3, 4, 5)); row(V(19.62), span(19.62, 20.2), [-1], 10, wohn(3, 4));
      /* Häuserblöcke im Raster, leicht gedreht */
      function lots(x0, x1, z0, z1, stp, dens, fl, ang) { var ca = Math.cos(ang), sa = Math.sin(ang); for (var x = x0; x < x1; x += stp) for (var z = z0; z < z1; z += stp) { if (R() > dens) continue; var X = x + (R() - .5) * 4, Z = z + (R() - .5) * 4, w = 11 + R() * 7, d = 10 + R() * 3; if (hgt.shore(X, Z) < 16 || hgt.park(X, Z) > .35 || !clear(X, Z, 13) || !place(X, Z, 7.6, .6)) continue; var t = R() < .5 ? 0 : 1, ox = t ? sa : ca, oz = t ? ca : -sa; if (R() < .5) { ox = -ox; oz = -oz; } haus(frame(X + ox * d / 2, hgt(X, Z), Z + oz * d / 2, ox, oz), w, d, fl + Math.floor(R() * 2), R(), chunk(X, Z), true); } }
      lots(-560, 40, -340, -40, 20, .92, 3, .1); lots(-1180, -560, -560, -110, 21, .9, 3, -.08); lots(-690, 40, -560, -190, 20, .92, 3, .22); lots(-1200, 40, -880, -640, 24, .8, 2, .1); lots(110, 330, -118, -40, 20, .9, 2, .1); lots(186, 262, -640, -250, 21, .9, 2, .05); lots(-640, 10, 40, 420, 22, .82, 2, .3); lots(100, 430, 30, 420, 21, .86, 3, 0);
      lots(480, 900, 60, 460, 24, .7, 2, .1); lots(110, 250, -880, -640, 25, .7, 2, .1); lots(-300, -50, 180, 620, 21, .85, 3, .1); lots(0, 640, 430, 740, 25, .66, 1, .1); lots(-1480, -1370, -880, -420, 26, .55, 1, 0); lots(-660, -20, 430, 740, 27, .55, 1, .2);
      /* weitere Kirchen im Stadtbild, frei gestaltet */
      [[-300, -250, 46, 0], [214, -230, 50, 1], [-745, -760, 58, 0], [-330, 200, 44, 1], [300, 90, 40, 0], [-880, -330, 50, 1], [640, 220, 42, 0], [-1040, -440, 48, 1]].forEach(function (p, n) { if (!clear(p[0], p[1], 15) || !place(p[0], p[1], 12)) { p[0] += 26; if (!clear(p[0], p[1], 15) || !place(p[0], p[1], 10)) return; } var ch = chunk(p[0], p[1]), F = frame(p[0], hgt(p[0], p[1]), p[1], 0, 1), st = n % 2 ? 0xa2563e : 0xc8b288, kd = [n % 2 ? 8 : 7, .3 + n * .01, 4, .8], h = p[2] * .5; ch.b.box(F, 0, -4, 0, 9, h + 4, 9, st, kd); ch.b.hip(F, 0, h, 0, 9, 9, p[2] * .55, 4.4, 4.4, p[3] ? 0x5f9a86 : 0x4a4c52, [10, .2, 4, .4], .3); ch.b.box(F, 0, h + p[2] * .55, -4.4, .2, 2.4, .2, 0xe8b42c); ch.b.box(F, 0, -4, -9, 14, 16, 26, st, kd); ch.b.gable(F, 0, 12, -9, 14, 26, 8, 1, 0x8a3e30, [9, .3, 4], st, kd); for (var e = -1; e <= 1; e += 2) ch.b.quad(F(e * 2 - 1.1, h - 7, .1), F(e * 2 + 1.1, h - 7, .1), F(e * 2 + 1.1, h - 1.4, .1), F(e * 2 - 1.1, h - 1.4, .1), st, 1, [12, .4, 4, .8], [0, 0, 1, 1]); });
    })();

    /* ================= Leuchtende Schirme auf der Seewiese (eigene Skulpturen) ================= */
    var glowArt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 });
    (function umbrellas() {
      var B = new Town(), ps = [[-1086, 92, 9.5, 0], [-1128, 62, 12.5, 1], [-1070, 48, 8, 2], [-1164, 150, 10, 1], [-1216, -60, 9, 0], [-1150, -20, 11, 2], [-1020, 150, 8, 0]], cs = [[0xf0a838, 0xf8e0a0], [0xd84a38, 0xf8c8a8], [0x3a9ac8, 0xc8ecf8]];
      ps.forEach(function (p) { if (!clear(p[0], p[1], 5) || !place(p[0], p[1], 6)) return; var F = frame(p[0], hgt(p[0], p[1]), p[1], .3, .95), h = p[2], r = h * .62, m = 12; B.drum(F, 0, -1, 0, .22, .16, h + 1.8, 7, 0xe8e4da); for (var e = 0; e < m; e++) { var a = PI2 * e / m, b = PI2 * (e + 1) / m, col = cs[p[3]][e % 2]; [[0, 1, .42, .86], [.42, .86, .78, .52], [.78, .52, 1, 0]].forEach(function (z) { var y0 = h - r * .5 + z[1] * r * .5, y1 = h - r * .5 + z[3] * r * .5; B.quad(F(Math.sin(a) * r * z[2], y1, Math.cos(a) * r * z[2]), F(Math.sin(b) * r * z[2], y1, Math.cos(b) * r * z[2]), F(Math.sin(b) * r * z[0], y0, Math.cos(b) * r * z[0]), F(Math.sin(a) * r * z[0], y0, Math.cos(a) * r * z[0]), col); }); } halos.warm.push(F(0, h * .7, 0)); });
      var m = B.mesh(glowArt); if (m) { m.name = "Schirme"; m.userData.cast = true; c.group.add(m); }
    })();

    /* ================= Bäume: Blattbüschel auf Kugelkronen, nah detailliert, fern vereinfacht ================= */
    var trees = [[], [], [], [], [], []], shadeT = new Town();
    function tree(kind, x, z, size, y) { var h = y == null ? hgt(x, z) : y; if (h < .3) return; trees[kind].push({ x: x, y: h - .2, z: z, ry: R() * PI2, s: size, c: new T.Color().setHSL([.26, .20, .29, .12, .225, .215][kind] + (R() - .5) * .05, [.36, .42, .34, .10, .45, .52][kind], [.50, .54, .42, .82, .63, .62][kind] + (R() - .5) * .10) });
      /* Schlanker 4-seitiger Schatten-Proxy (spart ~60% Schatten-Dreiecke bei gleichem weichem Bodenschatten) */
      var r = [3.7, 3.0, 2.1, 3.3, 5, 4.6][kind] * size, cy = h + [7.0, 6.2, 8.2, 6.2, 8.1, 9.6][kind] * size, F = frame(x, cy, z, 0, 1);
      for (var e = 0; e < 4; e++) { var a = PI2 * e / 4, b = PI2 * (e + 1) / 4; shadeT.tri(F(Math.sin(a) * r, 0, Math.cos(a) * r), F(Math.sin(b) * r, 0, Math.cos(b) * r), F(0, r * 1.15, 0), 0xffffff); shadeT.tri(F(Math.sin(b) * r, 0, Math.cos(b) * r), F(Math.sin(a) * r, 0, Math.cos(a) * r), F(0, -r * .8, 0), 0xffffff); } }
    function alley(v0, v1, step, off, kind, sides, size) { var L = span(v0, v1), i0 = V(v0); for (var e = 0; e < L; e += step) sides.forEach(function (s) { var i = (i0 + e) % N; if (c.inCutOpen(i, s) || c.inCutOpen((i + 2) % N, s)) return; var q = P_(i), d = s * (q.wall + off + R() * .6), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d; if (hgt.shore(x, z) < 1.6 || !clear(x, z, 1.2) || !place(x, z, 1.1, .2)) return; tree(kind, x, z, (size || 1) * (.88 + R() * .28), Math.max(hgt(x, z), q.p.y - .5)); }); }
    alley(.55, 1.3, 7, 3.4, 0, [-1], .92); alley(.5, 1.3, 7, 3.4, 0, [1], .92); alley(27.6, .1, 9, 3.4, 0, [1], .92); alley(3.9, 7, 7, 3.6, 0, [1]); alley(5.7, 7.02, 6, 3.6, 0, [-1]); alley(7.64,7.83,6,4,0,[-1],1.03);
    alley(8.13,9.1,7,4,0,[1],1.07);
    [7.88,8.19,8.49,8.76,9.03].forEach(function(v,n){
      var q=P[V(v)], d=q.wall+6.6, x=q.p.x-q.r.x*d,z=q.p.z-q.r.z*d;
      if(hgt.shore(x,z)>1 && clear(x,z,3) && place(x,z,4.8)) tree(4,x,z,n%2?1.12:.94);
    });
     alley(9.02, 9.24, 5, 3.6, 0, [-1], 1.3); alley(9.02, 9.58, 5, 3.6, 0, [1], 1.3); alley(14.2, 15.1, 7, 3, 0, [1], .85); alley(19.66, 20.0, 7, 3.4, 0, [-1]); alley(22.2, 22.9, 6, 3.4, 0, [-1], 1.25); alley(23.45, 24.35, 5, 3.2, 2, [-1], 1.25); alley(24.9, 26.2, 7, 3.6, 0, [-1], 1.2); alley(23.6, 24.2, 7, 3.6, 0, [1], 1.15); alley(26.2, 26.9, 6, 3.4, 0, [-1, 1], 1.1);
    c.splits.forEach(function (sp) { for (var i = sp.nose + 5; i < sp.end - 3; i += 5) { var q = P[i % N]; if ((i - sp.nose) % 10 === 5) { var F = frame(q.p.x, q.p.y + .4, q.p.z, -q.t.x, -q.t.z), ch = chunk(q.p.x, q.p.z); ch.b.box(F, 0, 0, 1, 1.5, .5, 2, 0xcbbd9c); ch.b.drum(F, 0, .5, 0, .09, .07, 4.4, 7, 0x2a302e); ch.b.box(F, 0, 4.6, .08, 1.9, .1, .14, 0x2a302e); [-.9, .9].forEach(function (e) { ch.g.box(F, e, 4.1, .22, .44, .62, .44, 0xffdca0, 1.2); halos.warm.push(F(e, 4.4, 0)); }); } else { F = frame(q.p.x, q.p.y + .4, q.p.z, -q.t.x, -q.t.z); ch = chunk(q.p.x, q.p.z); ch.b.box(F, 0, 0, 3, 2.2, .55, 6, 0x3a5a2a); [-1.6, 0, 1.6].forEach(function (e, n) { ch.b.box(F, 0, .5, e + .6, 1.6, .28, 1.3, [0xc8342c, 0xe8b42c, 0xf0ece0][n]); }); } } });
    /* ================= Promenade: vier dichte Lindenreihen, Laternen, Laub ================= */
    var promLight = { value: 0 }, promLamps = [];
    (function promenade() {
      var a = V(PROM[0]) - 6, b = V(PROM[1]) + 4, i, e, q, leaves = [], LC = [0xd8a02c, 0xb8741c, 0xe0c048, 0x9a5a1c, 0xc8882a];
      function spot(i, s, off) { var q = P_(i), d = s * (q.wall + off); return [q.p.x + q.r.x * d, q.p.y, q.p.z + q.r.z * d]; }
      function plant(i, s, off, size) { if (c.inCutOpen(i, s) || c.inCutOpen(i + 1, s) || c.inCutOpen(i - 1, s)) return; var p = spot(i, s, off + R() * .3); if (!clear(p[0], p[2], .9) || !place(p[0], p[2], .9, .5)) return; tree(5, p[0], p[2], size * (.93 + R() * .16), Math.max(hgt(p[0], p[2]), p[1] - .4)); }
      for (i = a; i < b; i += 2) [-1, 1].forEach(function (s) { plant(i, s, 3.7, 1.7); }); for (i = a + 1; i < b; i += MOB ? 4 : 3) [-1, 1].forEach(function (s) { plant(i, s, 9.4, 1.6); });
      /* Laternen zwischen den Stämmen, abwechselnd links und rechts */
      for (i = a + 3, e = 0; i < b; i += 5, e++) { var s = e % 2 ? 1 : -1; if (c.inCutOpen(i, s)) s = -s; if (c.inCutOpen(i, s)) continue; var p = spot(i, s, 3.1); if (!clear(p[0], p[2], .3)) continue; promLamps.push([p, i, s]); cones.push([[p[0], p[1] + 4.7, p[2]], 2.9, 4.8]); }
      /* am Buddenturm weiter mit Altstadtlaternen, aber lichter */
      for (i = V(BUD[0]) + 5, e = 0; i < V(BUD[1]); i += 7, e++) { s = e % 2 ? 1 : -1; p = spot(i, s, 2.9); if (!clear(p[0], p[2], .3)) continue; promLamps.push([p, i, s]); cones.push([[p[0], p[1] + 4.7, p[2]], 2.9, 4.8]); }
      // Lichter zwischen den Linden. Die Bögen hängen mindestens 6,75 m
      // über der Promenade, bleiben beidseitig sichtbar und enden vor den Gassen.
      for(i=a+12;i<b-8;i+=12){
        if(c.inCutOpen(i,-1)||c.inCutOpen(i,1))continue;
        var pt=P_(i),lamp=chunk(pt.p.x,pt.p.z),spanW=pt.wall+3.7;
        var F=frame(pt.p.x,pt.p.y,pt.p.z,-pt.t.x,-pt.t.z);
        var steps=MOB?21:31;
        for(var j=0;j<=steps;j++){
          var u=2*j/steps-1,x=u*spanW,y=6.9+u*u*2.08;
          var l=.082+(j%5===3?.044:0);
          var p0=F(x-l,y-l*1.35,0),p1=F(x+l,y-l*1.35,0),p2=F(x+l,y+l,0),p3=F(x-l,y+l,0);
          lamp.g.quad(p0,p1,p2,p3,0xffc867,2.75);
          lamp.g.quad(p1,p0,p3,p2,0xffc867,2.75);
          if(j%5===3)halos.warm.push(F(x,y,0));
          if(j){
            var v=(j-1)*2/steps-1,h=6.9+v*v*2.08;
            lamp.b.quad(F(v*spanW,h,-.025),F(x,y,-.025),F(x,y+.033,-.025),F(v*spanW,h+.033,-.025),0x241e20);
          }
        }
      }
      /* Laub am Boden: dicht am Rand, einzelne Blätter auf der Fahrbahn */
      for (e = 0; e < (MOB ? 420 : 1500); e++) { i = a + Math.floor(R() * (b - a)); q = P_(i); s = R() < .5 ? -1 : 1; var edge = R() < .8, d = edge ? q.wall + 2.7 + Math.pow(R(), 1.4) * 8 : q.hw - Math.pow(R(), 2) * 3.4, x = q.p.x + q.r.x * s * d + q.t.x * R() * 3, z = q.p.z + q.r.z * s * d + q.t.z * R() * 3; if (edge && !clear(x, z, .1)) continue; leaves.push({ x: x, y: d < q.wall + 5.6 ? c.at(k, i, s * d, .11)[1] : Math.max(hgt(x, z), q.p.y - .5) + .14, z: z, ry: R() * 6.3, s: .7 + R() * .8, c: LC[Math.floor(R() * 5)] }); }
      /* Laubteppich zwischen den Stämmen */
      (function carpet() {
        var t = c.tex(cv(512, 512, function (x, W, H) { x.clearRect(0, 0, W, H); var r = rng(77); for (var i = 0; i < 1500; i++) { var u = r(), px = (u < .5 ? Math.pow(r(), 1.5) : 1 - Math.pow(r(), 1.5)) * W, py = r() * H, s = 6 + r() * 7; x.save(); x.translate(px, py); x.rotate(r() * 6.3); x.fillStyle = ["#d8a63a", "#c08024", "#e6cc5c", "#a8641e", "#cf9630", "#8f9a3a"][Math.floor(r() * 6)]; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .75, s, 0); x.quadraticCurveTo(0, s * .75, -s, 0); x.fill(); x.strokeStyle = "#5a341060"; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); } }), 1, 1), pos = [], uv = [], idx = [];
        function ok(i, s, d) { var q = P_(i); return !c.inCutOpen(i, s) && !c.inCutOpen(i + 1, s) && clear(q.p.x + q.r.x * s * d, q.p.z + q.r.z * s * d, -.2); }
        for (var i = a; i < b; i++) [-1, 1].forEach(function (s) { [[-2.5, -.06, 2], [2.85, 5.6, 0], [5.7, 12.6, 1]].forEach(function (z) { var q = P_(i), e = P_(i + 1), d0 = q.wall + z[0], d1 = q.wall + z[1]; if (z[2] < 2 ? !ok(i, s, d0 + .3) || !ok(i, s, d1) : c.inCutOpen(i, s) || c.inCutOpen(i + 1, s)) return; var o = pos.length / 3; [[q, d0, 0], [q, d1, 1], [e, e.wall + z[0], 0], [e, e.wall + z[1], 1]].forEach(function (g, n) { var x = g[0].p.x + g[0].r.x * s * g[1], w = g[0].p.z + g[0].r.z * s * g[1]; var gy = c.at(k, n > 1 ? i + 1 : i, s * g[1], .09)[1]; pos.push(x, z[2] === 1 ? Math.max(hgt(x, w) + .12, g[2] ? -9 : gy - .1) : gy, w); uv.push(z[2] === 2 ? .04 + (1 - g[2]) * .42 : g[2] * (z[1] - z[0]) / 5, (n > 1 ? i + 1 : i) * k.dl / 5); }); s > 0 ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }); });
        if (idx.length) { var m = c.add(c.geo(pos, uv, idx), new T.MeshLambertMaterial({ map: t, alphaTest: .4, side: T.DoubleSide, emissive: 0xffb050, emissiveMap: t, emissiveIntensity: .34, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.name = "Laubteppich"; }
      })();
      var lg = new T.CircleGeometry(.2, 5).scale(1, .66, 1).rotateX(-Math.PI / 2), lm = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), im = c.inst(lg, lm, leaves); if (im) { im.name = "Laub"; im.userData.to = MOB ? 60 : 110; }
      /* Wirbelndes Laub: fällt aus den Kronen und fliegt auf, wenn ein Wagen durchrauscht */
      var n = MOB ? 46 : 130, fl = new T.InstancedMesh(new T.CircleGeometry(.13, 5).scale(1, .62, 1), new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x6a400c, emissiveIntensity: .8 }), n), L = [], D = new T.Group(), old = null, lastT = 0, mid = P_((a + b) >> 1).p; fl.frustumCulled = false; fl.name = "Blätterwirbel"; c.group.add(fl); for (e = 0; e < n; e++) { fl.setColorAt(e, new T.Color(LC[e % 5])); L.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, a: R() * 6.3, w: 2 + R() * 5 }); }
      c.ticks.push(function (t, cam) {
        if (!cam) return; var h = clamp(t - lastT, 0, .05); lastT = t; var C = cam.position; if (Math.hypot(C.x - mid.x, C.z - mid.z) > 330) { fl.visible = false; old = null; return; } var best = 1e9, bi = -1; for (var i = a; i < b; i += 4) { var o = P[i].p, d2 = (o.x - C.x) * (o.x - C.x) + (o.z - C.z) * (o.z - C.z); if (d2 < best) { best = d2; bi = i; } } fl.visible = best < 3600; if (!fl.visible) { old = null; return; }
        var vx = 0, vz = 0; if (old && h > 0) { vx = clamp((C.x - old[0]) / h, -70, 70); vz = clamp((C.z - old[1]) / h, -70, 70); } old = [C.x, C.z]; var sp = Math.hypot(vx, vz), q0 = P[bi];
        L.forEach(function (l, e) { var dx = l.x - C.x, dz = l.z - C.z; if (l.y < q0.p.y - .6 || dx * dx + dz * dz > 1500) { var i = clamp(bi + Math.floor(Math.random() * 13) - 2, a, b), q = P_(i), d = (Math.random() * 2 - 1) * (q.wall + 2), low = sp > 14 && e % 2; l.x = q.p.x + q.r.x * d; l.z = q.p.z + q.r.z * d; l.y = q.p.y + (low ? .1 : 1 + Math.random() * 8); l.vy = low ? 1.5 + Math.random() * 3.4 : 0; l.vx = low ? vx * .16 + (Math.random() - .5) * 4 : 0; l.vz = low ? vz * .16 + (Math.random() - .5) * 4 : 0; }
          l.vx *= 1 - 1.1 * h; l.vz *= 1 - 1.1 * h; l.vy = Math.max(-1.5, l.vy - 3.6 * h); l.x += (l.vx + Math.sin(t * 1.7 + e) * .7) * h; l.z += (l.vz + Math.cos(t * 1.3 + e * 2) * .7) * h; l.y += l.vy * h; l.a += l.w * h; D.position.set(l.x, l.y, l.z); D.scale.setScalar(ss(16, 60, dx * dx + dz * dz)); D.rotation.set(l.a, l.a * .7 + e, Math.sin(l.a)); D.updateMatrix(); fl.setMatrixAt(e, D.matrix); }); fl.instanceMatrix.needsUpdate = true; });
    })();
    (function towerGreen() {
      /* Kulisse aus Bäumen hinter dem Turm, lockere Gruppen am Rand; die Sicht von der Straße auf den Turm bleibt frei */
      var list = [];
[[-1014, -634], [-1002, -619], [-992, -641], [-984, -630], [-976, -641], [-968, -631], [-959, -640], [-951, -629], [-943, -638], [-935, -627], [-928, -639], [-920, -628], [-912, -638], [-905, -627], [-897, -619], [-908, -615], [-988, -618], [-974, -620], [-961, -619], [-946, -618], [-880, -642], [-878, -616], [-866, -606], [-858, -638], [-899, -604], [-888, -606], [-849, -622], [-1000, -628], [-918, -616]].forEach(function (p, n) { list.push([p[0], p[1], [0, 2, 0, 0, 1][n % 5], n < 15 ? 1.55 : 1.15]); });
      [[-1018, -586], [-1022, -572], [-1010, -568], [-1024, -556], [-994, -571], [-990, -566], [-996, -548], [-975, -557], [-962, -545], [-957, -528], [-953, -516], [-908, -543], [-905, -520], [-884, -551], [-886, -528], [-862, -566], [-862, -536], [-846, -577], [-1012, -544], [-990, -528], [-976, -530], [-940, -512], [-924, -510], [-866, -520], [-850, -546], [-1002, -534], [-1022, -540], [-896, -514], [-858, -578]].forEach(function (p, n) { list.push([p[0], p[1], [0, 1, 0, 2, 1][n % 5], n % 3 ? 1.1 : 1.35]); });
      list.forEach(function (p) { if (!clear(p[0], p[1], 3.6)) return; for (var n = 0; n < cottages.length; n++) if (Math.hypot(cottages[n][0] - p[0], cottages[n][1] - p[1]) < 9.5) return; if (Math.hypot(p[0] + 932, p[1] + 536) < 18) return; tree(p[2], p[0], p[1], p[3] * (.88 + R() * .22)); });
    })();
    (function woods() {
      function scatter(n, x0, x1, z0, z1, test, kinds, size) { if (MOB) n *= .55; for (var e = 0, t = 0; e < n && t < n * 7; t++) { var x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if (!test(x, z) || hgt.shore(x, z) < 3 || !clear(x, z, 4.4) || !place(x, z, 1.7, .5)) continue; tree(kinds[Math.floor(R() * kinds.length)], x, z, size * (.8 + R() * .5)); e++; } }
      var pk = function (x, z) { return hgt.park(x, z) > .4; };
      scatter(150, -1330, -700, -160, 260, pk, [0, 0, 1, 2], 1.1); scatter(90, -1480, -1352, -640, -120, pk, [0, 0, 2], 1.2); scatter(MOB ? 40 : 80, -1190, -840, -638, -540, pk, [0, 0, 0, 1], 1.25); scatter(18, 480, 680, 30, 180, pk, [0, 1, 3], .8); scatter(40, 490, 790, -190, -30, function () { return true; }, [0, 1, 3], .9); scatter(150, -1480, -620, 262, 750, function (x, z) { return hgt.shore(x, z) < 60; }, [0, 2, 1], 1.15);
      scatter(190, -1160, 240, -880, -40, function () { return true; }, [0, 1, 0, 3], .85); scatter(110, -540, 440, 30, 720, function () { return true; }, [0, 1, 2], .9); scatter(60, 470, 1050, 30, 700, function () { return true; }, [0, 2, 1, 3], 1); /* Wallhecken und Baumgruppen zwischen den Feldern */ for (var hk = 0; hk < 9; hk++) { var hx = 300 + hk * 104, hz = -470 - (hk * 67 % 190), hd = hk % 2 ? 1 : 0; scatter(9, hx - (hd ? 6 : 70), hx + (hd ? 6 : 70), hz - (hd ? 60 : 6), hz + (hd ? 60 : 6), function () { return true; }, [0, 0, 2], 1.2); } scatter(14, 440, 880, -290, -130, function () { return true; }, [0, 0, 1], 1.2); scatter(26, 1060, 1300, -600, 200, function () { return true; }, [0, 2, 0], 1.2); scatter(60, 460, 830, -60, 60, function () { return true; }, [3, 3, 0], .85);
    })();
    (function foliage() {
      var LS = MOB ? 256 : 512, leaf = c.tex(cv(LS * 2, LS * 2, function (x) {
        x.clearRect(0, 0, LS * 2, LS * 2); var r = rng(17), k = LS / 512;
        for (var q = 0; q < 4; q++) { var ox = (q % 2) * LS + LS / 2, oy = (q >> 1) * LS + LS / 2;
          if (q === 3) { x.fillStyle = "#7a6552"; x.fillRect(LS, LS, LS, LS); for (var i = 0; i < 900; i++) { x.fillStyle = ["#3a2c2068", "#a4907658", "#5a483860", "#c0ac9040"][i % 4]; x.fillRect(LS + r() * LS, LS + r() * LS, (2 + r() * 5) * k, (14 + r() * 60) * k); } continue; }
          /* feine Zweige, dann Blätter in drei Lagen: hinten dunkel, vorn hell */
          x.strokeStyle = "#4a3a26"; x.lineCap = "round"; for (i = 0; i < 9; i++) { var a = r() * PI2, l = (90 + r() * 90) * k; x.lineWidth = (2 + r() * 2.5) * k; x.beginPath(); x.moveTo(ox, oy); x.quadraticCurveTo(ox + Math.cos(a + .4) * l * .6, oy + Math.sin(a + .4) * l * .6, ox + Math.cos(a) * l, oy + Math.sin(a) * l); x.stroke(); }
          for (var lay = 0; lay < 3; lay++) for (i = 0; i < [120, 120, 95][lay]; i++) { a = r() * PI2; var lobe = .80 + .20 * Math.sin(a * 5 + q * 1.9) * Math.sin(a * 3 + q), d = Math.sqrt(r()) * (lay === 2 ? 176 : 206) * lobe, px = ox + Math.cos(a) * d * k, py = oy + Math.sin(a) * d * k, s = (15 + r() * 11) * k, g = [86, 134, 176][lay] + r() * 34 + (py < oy ? 16 : -8), warm = r();
            x.save(); x.translate(px, py); x.rotate(a + (r() - .5) * 2.4); x.fillStyle = "rgb(" + (g * (.88 + warm * .20) | 0) + "," + (g | 0) + "," + (g * (.62 + r() * .14) | 0) + ")"; x.beginPath(); x.moveTo(-s, 0); x.bezierCurveTo(-s * .8, -s * .95, s * .35, -s * .8, s * 1.15, 0); x.bezierCurveTo(s * .35, s * .8, -s * .8, s * .95, -s, 0); x.fill(); if (lay) { x.strokeStyle = "rgba(255,255,220,.20)"; x.lineWidth = 1.3 * k; x.beginPath(); x.moveTo(-s * .8, 0); x.lineTo(s * .9, 0); x.stroke(); x.fillStyle = "rgba(0,0,0,.10)"; x.beginPath(); x.moveTo(-s, 0); x.bezierCurveTo(-s * .8, s * .95, s * .35, s * .8, s * 1.15, 0); x.fill(); } x.restore(); } }
      }), 1, 1); leaf.wrapS = leaf.wrapT = T.ClampToEdgeWrapping; leaf.anisotropy = 4;
      function geo(kind, far) { var p = [], nn = [], u = [], cl = [], f = [], of = [], r = rng(60 + kind), H = [7.0, 6.2, 8.2, 6.2, 8.1, 9.6][kind], rx = [3.7, 3.0, 1.7, 3.2, 4.4, 4.6][kind], ry = [3.7, 3.0, 6.0, 2.9, 3.2, 3.9][kind];
        function quad(A, B, C, D, N, uv, c0, c1) { var o = p.length / 3; [A, B, C, D].forEach(function (v, i) { p.push(v[0], v[1], v[2]); nn.push(N[0], N[1], N[2]); of.push(0, 0); var k = i < 2 ? c0 : c1; cl.push(k[0], k[1], k[2]); }); u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); f.push(o, o + 1, o + 2, o, o + 2, o + 3); }
        /* ein Büschel: vier Ecken am selben Punkt, der Versatz entsteht erst im Shader quer zur Blickrichtung */
        function tuft(P0, N, size, turn, q, c0, c1) { var o = p.length / 3, ux = (q % 2) * .5, uy = q >> 1 ? 0 : .5, ca = Math.cos(turn) * size, sa = Math.sin(turn) * size, up = Math.cos(turn) >= 0; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { p.push(P0[0], P0[1], P0[2]); nn.push(N[0], N[1], N[2]); var ox = e[0] * ca - e[1] * sa, oy = e[0] * sa + e[1] * ca, k = oy > 0 ? c1 : c0; of.push(ox, oy); cl.push(k[0], k[1], k[2]); u.push(ux + (e[0] > 0 ? .496 : .004), uy + (e[1] > 0 ? .496 : .004)); }); f.push(o, o + 1, o + 2, o, o + 2, o + 3); }
        function limb(A, B, r0, r1, m, c0, c1) { var dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1, sx = Math.abs(dy / l) > .92 ? [1, 0, 0] : [-dz / Math.hypot(dx, dz), 0, dx / Math.hypot(dx, dz)], t = [dy * sx[2] - dz * sx[1], dz * sx[0] - dx * sx[2], dx * sx[1] - dy * sx[0]], tl = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl]; function at(P1, a, q) { var c1 = Math.cos(a) * q, s1 = Math.sin(a) * q; return [P1[0] + sx[0] * c1 + t[0] * s1, P1[1] + sx[1] * c1 + t[1] * s1, P1[2] + sx[2] * c1 + t[2] * s1]; }
          for (var e = 0; e < m; e++) { var a = PI2 * e / m, b = PI2 * (e + 1) / m, h = (a + b) / 2, N = [sx[0] * Math.cos(h) + t[0] * Math.sin(h), sx[1] * Math.cos(h) + t[1] * Math.sin(h), sx[2] * Math.cos(h) + t[2] * Math.sin(h)]; quad(at(A, b, r0), at(A, a, r0), at(B, a, r1), at(B, b, r1), N, [.51 + e / m * .4, .01, .51 + (e + 1) / m * .4, .48], c0, c1); } }
        var th = H - ry * (kind === 2 ? .35 : .38), tr = [.25, .22, .20, .20, .30, .21][kind], b0 = [.62, .50, .40], b1 = [.80, .66, .52], e;
        limb([0, -.3, 0], [0, .9, 0], tr * 1.7, tr * 1.12, far ? 4 : 8, b0, b0); limb([0, .9, 0], [.05, th, .04], tr * 1.12, tr * .72, far ? 4 : 8, b0, b1); if (!far) for (e = 0; e < (kind === 2 ? 0 : 6); e++) { var a = e * 2.39 + r(), y0 = th * (.80 + .20 * r()), l = rx * (.55 + .25 * r()); limb([0, y0, 0], [Math.cos(a) * l, y0 + ry * (.34 + .5 * r()), Math.sin(a) * l], tr * .48, tr * .13, 4, b1, b1); }
        /* Krone: Büschel auf goldener Spirale, außen dicht, innen wenige dunkle für die Tiefe (optimiert für iGPU/60 FPS) */
        var m = far ? [12, 10, 10, 10, 12, 18][kind] : Math.round([66, 48, 46, 48, 60, 88][kind] * (MOB ? .55 : 1)), sz = [1.48, 1.32, 1.08, 1.32, 1.52, 1.56][kind] * (far ? 2.08 : MOB ? 1.32 : 1);
        for (e = 0; e < m; e++) { var inner = !far && e % 5 === 4, y = 1 - (e + .5) / m * 1.86, rr = Math.sqrt(Math.max(0, 1 - y * y)), an = e * 2.39996 + r() * .5, q = (inner ? .30 + r() * .3 : .76 + r() * .26) * (1 + .13 * Math.sin(an * 3 + kind * 2) * Math.cos(y * 5 + kind)), dx = Math.cos(an) * rr, dz = Math.sin(an) * rr, dy = y < -.35 ? -.35 + (y + .35) * .45 : y, size = sz * (.78 + r() * .46), N = [dx * .9, dy * .75 + .42, dz * .9], nl = Math.hypot(N[0], N[1], N[2]); N = [N[0] / nl, N[1] / nl, N[2] / nl];
          var lum = (.60 + .50 * ss(-.75, .85, dy)) * (inner ? .55 : .92 + r() * .20), hu = .95 + r() * .12, C0 = [lum * .80 * hu, lum * .82, lum * .80], C1 = [lum * 1.10 * hu, lum * 1.09, lum * .96]; tuft([dx * rx * q, H + dy * ry * q, dz * rx * q], N, size, (r() - .5) * 2.6, e % 3, C0, C1); }
        /* Weiden am Ufer: gerichtete Vorhänge aus demselben Blattatlas wie die Linden. */
        if(kind===4) {
          var count=far?16:MOB?26:44;
          for(var j=0;j<count;j++){
            var a=j*2.39996,rho=rx*(.66+.36*r()), nx=Math.cos(a),nz=Math.sin(a),w=far?2.45:.73+r()*1.14;
            var high=H+r()*2,low=.55+r()*2.75;
            function leafEnd(h,v,z){return [nx*(rho+z)-nz*v,h,nz*(rho+z)+nx*v];}
            quad(leafEnd(low,-w,.4),leafEnd(low,w,.4),leafEnd(high,w,-.52),leafEnd(high,-w,-.52),
              [nx,.38,nz],[.01,.51,.49,.99],[.46,.60,.28],[.98,1.11,.79]);
          }
        }
        var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nn, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setAttribute("tuft", new T.Float32BufferAttribute(of, 2)); g.setAttribute("color", new T.Float32BufferAttribute(cl, 3)); g.setIndex(f); g.computeBoundingSphere(); g.boundingSphere.radius += 1.6; return g; }
      var m = new T.MeshLambertMaterial({ map: leaf, vertexColors: true, alphaTest: .45, side: T.DoubleSide }); m.onBeforeCompile = function (s) { s.uniforms.sway = sway; s.vertexShader = "uniform float sway;attribute vec2 tuft;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n mat3 lbM=mat3(instanceMatrix);vec3 tr=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*lbM),tu=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*lbM);\n float fl=.09*sin(sway*1.9+position.x*3.+position.z*2.+instanceMatrix[3].x);vec2 tf=vec2(tuft.x-tuft.y*fl,tuft.y+tuft.x*fl);transformed+=tr*tf.x+tu*tf.y;\n float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;float up=smoothstep(2.,9.,position.y);transformed.x+=up*(.12*sin(sway*1.1+ph)+.05*sin(sway*2.7+ph*2.+position.z));transformed.y+=.04*up*sin(sway*2.1+position.x*2.+ph);\n#endif")
        /* Blattflächen von beiden Seiten gleich hell, sonst flackern die Rückseiten dunkel */ s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal=normalize(vNormal);"); }; m.customProgramCacheKey = function () { return "muensterLaub2"; };
      /* Linden der Promenade: gleiches Laub, aber von Laternen und Abendlicht durchleuchtet */
      var base = m.onBeforeCompile, m5 = m.clone(), lime = { value: 0 }; m5.onBeforeCompile = function (s) { base(s); s.uniforms.lime = lime; s.vertexShader = "varying vec3 vL;\n" + s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\n vL=position;"); s.fragmentShader = "uniform float lime;varying vec3 vL;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n float under=smoothstep(13.,6.,vL.y)*smoothstep(4.8,6.6,vL.y);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.80,.94,.30)*1.35,vec3(1.,.70,.28)*1.0,lime)*(mix(.34,.07,lime)+.76*under)*.62;"); }; m5.customProgramCacheKey = function () { return "muensterLinden2"; }; promLight = lime;
      trees.forEach(function (l, n) { var mm = n === 5 ? m5 : m, near = c.inst(geo(n), mm, l), far = c.inst(geo(n, true), mm, l); if (near) { near.userData.to = MOB ? 64 : 96; near.name = "Bäume"; } if (far) { far.userData.from = MOB ? 64 : 96; far.name = "Bäume fern"; } }); c.ticks.push(function (t) { sway.value = t; });
      var sm = shadeT.mesh(plainM); if (sm) { sm.userData.cast = true; sm.layers.set(1); sm.name = "Baumschatten"; c.group.add(sm); }
    })();

    /* ================= Menschen auf Terrassen, Radfahrende auf den Gehwegen ================= */
    (function crowd() {
      var tint = c.tint, skin = 0xe0b090, body = function (sit) { var cyl = function (a, b, h, n, col, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(0, y, z || 0), col); }; return c.merge(sit ? [cyl(.17, .21, .58, 6, 0xffffff, .78), tint(new T.IcosahedronGeometry(.14, 0).translate(0, 1.24, 0), skin), tint(new T.BoxGeometry(.34, .16, .46).translate(0, .48, .18), 0x4a5060), tint(new T.BoxGeometry(.3, .44, .14).translate(0, .22, .38), 0x4a5060), tint(new T.IcosahedronGeometry(.145, 0).scale(1, .8, 1).translate(0, 1.30, -.03), 0x3a2a1c)] : [cyl(.17, .22, .62, 6, 0xffffff, 1.14), tint(new T.IcosahedronGeometry(.14, 0).translate(0, 1.62, 0), skin), tint(new T.BoxGeometry(.32, .86, .2).translate(0, .43, 0), 0x4a5060), tint(new T.IcosahedronGeometry(.145, 0).scale(1, .8, 1).translate(0, 1.68, -.03), 0x3a2a1c)]); };
      var CL = [0xc8403a, 0x3a6ab0, 0xe8c04a, 0xf0ece4, 0x4a8a5a, 0x8a4a8a, 0xe08a4a, 0x2a3a5a, 0xc8a8c0], pm = new T.MeshLambertMaterial({ vertexColors: true }); lampless.push(pm);
      /* Spaziergänger an Promenade, Markt und Seeufer, immer hinter der Leitwand */
      [[14.2, 15.2, -1, 2.4], [14.2, 15.2, 1, 3], [16.3, 17.8, -1, 2.6], [16.3, 17.8, 1, 2.6], [7.64, 8.9, -1, 4], [7.7, 8.9, 1, 3], [20.3, 20.86, 1, 3.4], [9.62, 9.98, -1, 3], [9.62, 9.98, 1, 3], [10.5, 13.85, -1, 6.2], [10.5, 13.85, 1, 6.2], [2, 2.98, -1, 3], [.05, .3, 1, 5], [18.44, 18.8, 1, 1.6]].forEach(function (z) { var L = span(z[0], z[1]), i0 = V(z[0]); for (var e = 2; e < L; e += MOB ? 9 : 4) { var i = (i0 + e) % N; if (c.inCutOpen(i, z[2])) continue; q = P_(i); var d = z[2] * (q.wall + z[3] + (R() - .5) * 2), x = q.p.x + q.r.x * d, z1 = q.p.z + q.r.z * d; if (hgt.shore(x, z1) < 1.4 || !clear(x, z1, 1.2)) continue; people.push([[x, Math.max(hgt(x, z1), q.p.y - .05), z1], R() * 6.3]); if (R() < .4) people.push([[x + .7, Math.max(hgt(x, z1), q.p.y - .05), z1 + .4], R() * 6.3]); } });
      [[people, false], [sitters, true]].forEach(function (g) { var im = c.inst(body(g[1]), pm, g[0].filter(function (p) { return clear(p[0][0], p[0][2], .4); }).map(function (p) { return { x: p[0][0], y: p[0][1], z: p[0][2], ry: p[1], s: .94 + R() * .14, c: CL[Math.floor(R() * 9)] }; })); if (im) im.userData.to = MOB ? 130 : 240; });
      /* Radwege liegen auf dem Gehweg hinter der Brüstung. Öffnungen bleiben frei. */
      var racks=[];
      [-1,1].forEach(function(s) {
        var i0=V(10.44), i1=V(13.95);
        function edge(q,t) {
          var d=s*(q.wall+t);
          return [q.p.x+d*q.r.x,q.p.y+.014,q.p.z+d*q.r.z];
        }
        for(var i=i0;i<i1;i++) {
          if(c.inCutOpen(i,s)||c.inCutOpen(i+1,s)) continue;
          var q=P[i],r=P[i+1], K=chunk(q.p.x,q.p.z).b;
          function strip(a,b,col) {
            if(s<0){var t=a; a=b; b=t;}
            K.quad(edge(q,a),edge(q,b),edge(r,b),edge(r,a),col);
          }
          strip(.42,.52,0xe2d6c6);strip(.52,2.7,0xad4433);strip(2.7,2.8,0xe2d6c6);
        }
      });
      [[11.2,-1],[13.2,1],[14.49,1],[14.76,1],[20.45,1],[20.7,1]].forEach(function(a) {
        var i=V(a[0]), s=a[1], q=P[i],off=a[0]>10&&a[0]<14?7.6:1.75;
        var K=sideF(i,s,off,q.p.y);
        if(c.inCutOpen(i,s)||c.inCutOpen(i-2,s)||c.inCutOpen(i+2,s)) return;
        var count=MOB?4:8;
        for(var j=0;j<count;j++){
          var p=K((j-count*.5)*.84,0,Math.sin(j)*.22);
          if(!clear(p[0],p[2],.85)||!free(p[0],p[2],.53))continue;
          racks.push({x:p[0],y:Math.max(hgt(p[0],p[2]),p[1]-.06),z:p[2],ry:q.h+1.12+.18*Math.sin(j*1.7),c:CL[(j+i)%9]});
        }
      });
      /* Leezen in Bewegung */
      var routes = [[16.3, 17.75, 1, 3.8, 6], [7.7, 8.85, -1, 3.4, 6], [14.3, 15.1, -1, 2.6, 5], [1.98, 2.98, 1, 3.6, 5.6]], riders = []; routes.forEach(function (r, n) { for (var e = 0; e < (MOB ? 1 : 3); e++) riders.push({ i0: V(r[0]), L: span(r[0], r[1]), s: r[2], off: r[3] + (e % 2) * 1.1, v: r[4] + e * .5, u: e / 3 + n * .13, dir: e % 2 ? 1 : -1 }); });
      /* Promenade: ganz links und ganz rechts reger Radverkehr auf eigenen Streifen, außerhalb der Fahrbahn und nicht zu rammen */
      [-1, 1].forEach(function (s) { var m = MOB ? 8 : 19; for (var e = 0; e < m; e++) { var fwd = e % 3 !== 1; riders.push({ i0: V(10.46), L: span(10.46, 13.93), s: s, off: fwd === (s > 0) ? 1.05 : 2.05, v: (fwd ? 5.2 : 4.6), u: (e + .37 * (e * 7 % 3)) / m, dir: fwd ? 1 : -1 }); } });
      var bx = function (w, h, d, x, y, z, col) { return tint(new T.BoxGeometry(w, h, d).translate(x, y, z), col); }, rg = c.merge([bike(bx, tint, c.merge, 0xffffff).rotateZ(-.10), tint(new T.CylinderGeometry(.16, .2, .62, 6).rotateX(.35).translate(0, 1.26, -.06), 0xffffff), tint(new T.IcosahedronGeometry(.14, 0).translate(0, 1.72, .08), skin), tint(new T.BoxGeometry(.26, .5, .16).translate(0, .78, -.02), 0x3a4050), tint(new T.IcosahedronGeometry(.15, 0).scale(1, .75, 1).translate(0, 1.79, .06), 0xe8e4dc)]), rm = new T.InstancedMesh(rg, pm, riders.length), D = new T.Group(); riders.forEach(function (r, n) { rm.setColorAt(n, new T.Color(CL[n % 9])); }); rm.frustumCulled = false; rm.name = "Leezen"; c.group.add(rm);
      var lightG = c.merge([tint(new T.BoxGeometry(.13, .11, .08).translate(0, .96, .74), 0xfff2cc), tint(new T.BoxGeometry(.11, .09, .06).translate(0, .70, -.94), 0xff2010)]), lightM = new T.MeshBasicMaterial({ vertexColors: true }), rl2 = new T.InstancedMesh(lightG, lightM, riders.length); lampMs.push([lightM, 0xffffff, 1.3]); rl2.frustumCulled = false; rl2.name = "Radlichter"; c.group.add(rl2);
      kinoBikes.forEach(function (p, n) { if (clear(p[0], p[2], .8)) racks.push({ x: p[0], y: p[1], z: p[2], ry: p[3] + .14 * Math.sin(n * 1.9), c: CL[(n * 4 + 1) % 9] }); });
      if(racks.length) {
        var parkedBikes=c.inst(bike(bx,tint,c.merge,0xffffff),pm,racks);
        parkedBikes.name="Leezen"; parkedBikes.userData.to=MOB?64:112;
      }
      c.ticks.push(function (t) { riders.forEach(function (r, n) { var L = r.L * k.dl, x = ((r.u * L + r.dir * r.v * t) % L + L) % L, f = r.i0 + x / k.dl, i = Math.floor(f), q = P_(i), e = P_(i + 1), a = f - i, d = r.s * (lerp(q.wall, e.wall, a) + r.off), X = lerp(q.p.x + q.r.x * d, e.p.x + e.r.x * d, a), Z = lerp(q.p.z + q.r.z * d, e.p.z + e.r.z * d, a), fade = Math.min(1, x / 8, (L - x) / 8); D.position.set(X, Math.max(hgt(X, Z), lerp(q.p.y, e.p.y, a) - .04), Z); D.rotation.set(0, q.h + (r.dir < 0 ? Math.PI : 0), Math.sin(t * 2.4 + n) * .03); D.scale.setScalar(Math.max(.001, fade)); D.updateMatrix(); rm.setMatrixAt(n, D.matrix); rl2.setMatrixAt(n, D.matrix); }); rm.instanceMatrix.needsUpdate = rl2.instanceMatrix.needsUpdate = true; });
    })();

    /* ================= Straßenlampen: am Rand moderne Masten, in der Altstadt Laternen ================= */
    (function lamps() {
      var mast = [], arm = [], heads = [], oldP = [], oldH = [], lampM = new T.MeshBasicMaterial({ color: 0xffffff }), poleM = new T.MeshLambertMaterial({ color: 0x3a4240 }); lampMs.push([lampM, 0xffffff, 1.2]);
      c.posts.forEach(function (e) { var i = e[0], s = e[1], q = P[i]; if (q.isl > .1 || q.slim > .3 || q.pit || q.tun) return; var col = c.tints[i], d = s * (q.wall + .8), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y = q.p.y - .4;
        if (q.land > .4 && (i >> 3) % 2) return; /* auf dem Land nur wenige Laternen */ if (q.prom > .3) return; /* die Promenade hat eigene Laternen */
        if (q.plaza || i > V(9.6) && i < V(10.3)) { [-1, 1].forEach(function (s2) { if (c.inCutOpen(i, s2)) return; var d2 = s2 * (q.wall + .9), X = q.p.x + q.r.x * d2, Z = q.p.z + q.r.z * d2; oldP.push({ x: X, y: y, z: Z }); oldH.push({ x: X, y: y + 4.5, z: Z, c: col }); halos.warm.push([X, y + 4.6, Z]); if (s2 === s) c.lights.push([X - q.r.x * s2 * .4, y + 4.9, Z - q.r.z * s2 * .4, col.clone().multiplyScalar(.8)]); }); return; }
        var e2 = s * (q.wall - 2.4), T2 = [q.p.x + q.r.x * e2, q.p.y + 8.3, q.p.z + q.r.z * e2]; mast.push({ x: x, y: y + 4.3, z: z, sx: 1, sy: 8.8, sz: 1 }); arm.push([[x, y + 8.6, z], T2, .11, .11]); if (i % (MOB ? 4 : 2) === 0) cones.push([[T2[0], T2[1] - .2, T2[2]], 3.6, 8]); heads.push({ x: T2[0], y: T2[1] - .12, z: T2[2], ry: q.h, sx: .42, sy: .12, sz: 1.3, c: col }); c.lights.push([T2[0], T2[1] - .2, T2[2], col.clone().multiplyScalar(.9)]); halos.warm.push([T2[0], T2[1] - .3, T2[2]]); });
      promLamps.forEach(function (l) { var p = l[0], q = P_(l[1]), col = new T.Color(0xffc070); oldP.push({ x: p[0], y: p[1] - .3, z: p[2] }); oldH.push({ x: p[0], y: p[1] + 4.2, z: p[2], c: col }); halos.warm.push([p[0], p[1] + 4.3, p[2]]); c.lights.push([p[0] - q.r.x * l[2] * 1.2, p[1] + 4.6, p[2] - q.r.z * l[2] * 1.2, col.clone().multiplyScalar(.9)]); });
      c.inst(new T.CylinderGeometry(.07, .13, 1, 7), poleM, mast); c.struts(arm, poleM, BX); c.inst(BX, lampM, heads);
      var tint = c.tint, cy = function (a, b, h, n, y, col) { return tint(new T.CylinderGeometry(a, b, h, n).translate(0, y, 0), col || 0x2a302e); }; c.inst(c.merge([cy(.16, .22, .5, 8, .25), cy(.055, .09, 3.9, 8, 2.3), cy(.18, .10, .22, 6, 4.1), cy(.05, .34, .30, 6, 4.98), cy(.03, .05, .2, 5, 5.2)]), new T.MeshLambertMaterial({ vertexColors: true }), oldP); c.inst(new T.CylinderGeometry(.27, .17, .66, 6), lampM, oldH);
    })();

    /* ================= Startbogen, Schilder, Plakatwände, Zwischenzeit ================= */
    var stand = own();
    (function signs() {
      var B = stand.b, G = stand.g;
      (function start() { q = P[0]; var w = q.wall + 1.4, F = along(0); [-1, 1].forEach(function (s) { B.box(F, s * w, -2, .8, 1.7, 13.4, 1.6, 0xd2bd92, [7, .22, 4, 1]); B.box(F, s * w, 11.4, .95, 2.1, .6, 1.9, 0xe8dab4, [0, 0, 4, 1], 1, { floor: true }); B.drum(F, s * w, 12, 0, 1.1, .06, 2.6, 6, 0x5f9a86, [10, .2, 4, .5]); [[0, 0xe8b42c], [1, 0xf4efe2], [2, 0xc8342c]].forEach(function (e) { G.box(F, s * (w - .42 + e[0] * .42), .8, .86, .2, 8, .06, e[1], .9); }); }); B.box(F, 0, 8.4, .6, 2 * w + 1.4, 3.3, 1.1, 0x1c2430, null, 1, { floor: true }); G.box(F, 0, 8.26, .68, 2 * w + 1.4, .14, .08, 0xffd080); G.box(F, 0, 11.66, .68, 2 * w + 1.4, .14, .08, 0xffd080);
        var t = c.tex(cv(2048, 256, function (x) { var g = x.createLinearGradient(0, 0, 0, 256), r = rng(3), i, j; g.addColorStop(0, "#1c3a78"); g.addColorStop(.6, "#d8785a"); g.addColorStop(1, "#ffd08a"); x.fillStyle = g; x.fillRect(0, 0, 2048, 256); x.fillStyle = "#141c30"; for (i = 0; i < 60; i++) { var h = 30 + r() * 44, w = 26 + r() * 20, X = i * 35; x.fillRect(X, 256 - h, w, h); x.beginPath(); x.moveTo(X - 2, 256 - h); x.lineTo(X + w / 2, 256 - h - w * .7); x.lineTo(X + w + 2, 256 - h); x.fill(); } [[300, 176, 16], [560, 150, 20], [604, 150, 20], [1480, 206, 15], [1700, 140, 13]].forEach(function (s) { x.fillRect(s[0] - s[2], 256 - s[1] * .55, s[2] * 2, 200); x.beginPath(); x.moveTo(s[0] - s[2] - 2, 256 - s[1] * .55); x.lineTo(s[0], 256 - s[1]); x.lineTo(s[0] + s[2] + 2, 256 - s[1] * .55); x.fill(); }); x.fillStyle = "#fff"; for (i = 0; i < 32; i++) for (j = 0; j < 8; j++) if ((i + j) % 2 && (i < 3 || i > 28)) x.fillRect(i * 64, j * 32, 64, 32); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 142px Hud, 'Arial Black', sans-serif"; x.lineWidth = 18; x.strokeStyle = "#141c30"; x.lineJoin = "round"; x.strokeText("LICHTER VON MÜNSTER", 1024, 122, 1560); x.fillStyle = "#fff6e0"; x.fillText("LICHTER VON MÜNSTER", 1024, 122, 1560); }), 1, 1); t.anisotropy = 8; var m = new T.MeshBasicMaterial({ map: t }); dim.push(m); [1, -1].forEach(function (f) { var h = c.add(new T.PlaneGeometry(2 * w + .8, 3), m), p = F(0, 10, f > 0 ? .64 : -.54); h.position.set(p[0], p[1], p[2]); h.rotation.y = q.h + (BK ? 0 : Math.PI) + (f > 0 ? 0 : Math.PI); }); })();
      function board(v, s, off, id, size) { i = V(v); q = P[i]; var x = q.p.x + q.r.x * s * (q.wall + off), z = q.p.z + q.r.z * s * (q.wall + off); if (!clear(x, z, 4) || !place(x, z, 5) || hgt.shore(x, z) < 5) return; var a = BK ? q.h - s * .3 : q.h + Math.PI + s * .3, y = Math.max(hgt(x, z), q.p.y - 4), F = frame(x, y, z, Math.sin(a), Math.cos(a)), w = size, h = w / 2, b = Math.max(4.4, q.p.y - y + 3); [-.3, .3].forEach(function (e) { B.box(F, e * w, -6, -.3, .4, b + 6.4, .4, 0x4a4e50); }); B.box(F, 0, b - .3, 0, w + .7, h + .6, .5, 0x2a2e32); G.quad(F(-w / 2, b, .05), F(w / 2, b, .05), F(w / 2, b + h, .05), F(-w / 2, b + h, .05), 0xffffff, 1.05, T_AD[id % 12]); G.box(F, 0, b + h + .3, .5, w * .8, .1, .1, 0xffe8c0, .8); }
      [[.72, -1, 9], [1.24, 1, 0], [4.1, 1, 6], [6.6, 1, 1], [8.95, 1, 8], [10.0, -1, 2], [19.75, -1, 4], [21.6, -1, 11], [27.3, 1, 10]].forEach(function (e) { board(e[0], e[1], 5.2, e[2], 11); });
      var gPanels = [];
      function gantry(v, lines, historic) {
        i = V(v); q = P[i]; var w = q.wall, F = along(i);
        if (historic) {
          /* Altstadt-Wegweiserportal (Domplatz / Prinzipalmarkt): schlankes dunkles Schmiedeeisen auf Sandstein-Sockeln + 2 warme Laternen */
          [-1, 1].forEach(function (s) {
            B.box(F, s * (w + 1), -2.4, .48, 1.02, 3.3, 1.02, 0xd8c6a2, [7, .24, 4, .85]);
            B.box(F, s * (w + 1), .9, .54, 1.18, .28, 1.18, 0xe8d9b8, [0, 0, 4, .9]);
            B.box(F, s * (w + 1), 1.18, .28, .36, 10.2, .36, 0x26282e);
            B.drum(F, s * (w + 1), 11.35, .10, .28, .05, .95, 6, 0xd4b06a);
            G.box(F, s * (w + .3), 7.65, .28, .34, .48, .34, 0xffd284, 1.45);
            halos.warm.push(F(s * (w + .3), 7.9, .3));
          });
          B.box(F, 0, 8.22, .22, 2 * w + 2.4, .34, .36, 0x26282e, null, 1, { floor: true });
          B.box(F, 0, 8.58, .24, 2 * w + 2.2, .08, .08, 0xc8a45c);
          lines.forEach(function (l, n) {
            var W = Math.min(8.4, 2 * w / lines.length - 1.2), H = W * .33, X = (n - (lines.length - 1) / 2) * (W + 1.0), p = F(X, 8.55 + H * .5, .36);
            gPanels.push({ l: l, p: p, ry: q.h + (BK ? 0 : Math.PI), w: W, h: H, hist: true });
            B.box(F, X, 8.52, .28, W + .26, H + .16, .16, 0x242228);
            B.box(F, X, 8.55 + H + .06, .30, W + .34, .09, .22, 0xc8a45c);
          });
          return;
        }
        [-1, 1].forEach(function (s) { B.box(F, s * (w + 1), -3, .3, .55, 11.6, .55, 0x7a8080); }); B.box(F, 0, 8, .24, 2 * w + 2.5, .5, .48, 0x7a8080, null, 1, { floor: true });
        lines.forEach(function (l, n) { var W = Math.min(9.4, 2 * w / lines.length - .8), X = (n - (lines.length - 1) / 2) * (W + .8), p = F(X, 8.3 + W * .19, .4); gPanels.push({ l: l, p: p, ry: q.h + (BK ? 0 : Math.PI), w: W, h: W * .375 }); B.box(F, X, 8.3, .3, W + .2, W * .375 + .1, .16, 0x3a3e40); }); }
      if (BK) { gantry(27.2, [["MÜNSTERLAND", "Landstraße", 2]]); gantry(16.96, [["BOGENGANG", "links · eng", 2], ["DOMPLATZ", "geradeaus", 0]], true); gantry(9.12, [["SEEWIESE", "links · Schotter", 2], ["SEEBRÜCKE", "geradeaus", 0]]); gantry(6.45, [["KREISEL", "geradeaus durch", 1]]); gantry(1.96, [["KANALBRÜCKE", "Sprung", 1]]); }
      else { gantry(1.14, [["ALTSTADT", "Kanalbrücke · Sprung", 0], ["SCHLOSS", "über den Aasee", 1]]); gantry(3.92, [["KREISEL", "2. Ausfahrt", 1], ["AASEE", "geradeaus", 0]]); gantry(6.72, [["SEEBRÜCKE", "Sprung", 1], ["SCHLOSS", "geradeaus", 0]]); gantry(7.545, [["SCHLOSS", "geradeaus", 0], ["SEEWIESE", "rechts · Schotter", 2]]); gantry(9.6, [["KIRMES", "geradeaus", 1], ["PROMENADE", "rechts · autofrei", 2]]); gantry(15.08, [["MARKT", "geradeaus · eng", 0], ["BOGENGANG", "rechts", 2]], true); gantry(20.48, [["CINEPLEKS", "Achtung: links ab", 1]]); gantry(21.17, [["MÜNSTERLAND", "Klappbrücke · Sprung", 2]]); gantry(22.2, [["LANDSTRASSE", "freie Fahrt", 0], ["HOFSPRUNG", "rechts", 2]]); gantry(24.3, [["FERNSEHTURM", "geradeaus", 1], ["FELDWEG", "rechts · Schotter", 2]]); }
      /* Alle Schilderbrücken-Tafeln in einem einzigen Atlas-Mesh (spart ~17 Draw-Calls) */
      if (gPanels.length) {
        var gCols = 4, gRows = Math.ceil(gPanels.length / gCols), gCW = MOB ? 256 : 512, gCH = MOB ? 96 : 192, gAW = gCols * gCW, gAH = gRows * gCH;
        var gt2 = c.tex(cv(gAW, gAH, function (x) {
          x.clearRect(0, 0, gAW, gAH);
          gPanels.forEach(function (gp, n) {
            var ox = (n % gCols) * gCW, oy = Math.floor(n / gCols) * gCH, sc = gCW / 512, y = gp.l[2];
            x.save(); x.translate(ox, oy); x.scale(sc, sc);
            if (gp.hist) {
              /* Edle Altstadt-Tafeln: dunkles Anthrazit / Tannengrün mit Goldrahmen statt greller Autobahnschilder */
              x.fillStyle = y === 2 ? "#1b4434" : "#22252e"; x.fillRect(2, 2, 508, 188);
              x.strokeStyle = "#e0be70"; x.lineWidth = 6; x.strokeRect(10, 10, 492, 172);
              x.strokeStyle = "#e0be7060"; x.lineWidth = 2; x.strokeRect(19, 19, 474, 154);
              x.fillStyle = y === 2 ? "#f8f0dc" : "#ffdf8c"; x.textAlign = "center"; x.textBaseline = "middle";
              x.font = "900 60px Hud, 'Arial Black', sans-serif"; x.fillText(gp.l[0], 256, 70, 444);
              x.fillStyle = "#eee4cc";
              x.font = "700 34px Hud, Arial, sans-serif"; x.fillText(gp.l[1], 256, 138, 434);
            } else {
              x.fillStyle = ["#f2c21c", "#1c4f9c", "#2a7a3a"][y]; x.fillRect(2, 2, 508, 188);
              x.strokeStyle = y ? "#fff" : "#1a1a1a"; x.lineWidth = 7; x.strokeRect(10, 10, 492, 172);
              x.fillStyle = y ? "#fff" : "#1a1a1a"; x.textAlign = "center"; x.textBaseline = "middle";
              x.font = "900 62px Hud, 'Arial Black', sans-serif"; x.fillText(gp.l[0], 256, 70, 450);
              x.font = "700 36px Hud, Arial, sans-serif"; x.fillText(gp.l[1], 256, 138, 440);
            }
            x.restore();
          });
        }), 1, 1);
        gt2.anisotropy = 4;
        var gPos = [], gUv = [], gIdx = [];
        gPanels.forEach(function (gp, n) {
          var cx = n % gCols, cy = Math.floor(n / gCols);
          var u0 = (cx * gCW + 3) / gAW, u1 = ((cx + 1) * gCW - 3) / gAW, v1 = 1 - (cy * gCH + 3) / gAH, v0 = 1 - ((cy + 1) * gCH - 3) / gAH;
          var ca = Math.cos(gp.ry), sa = Math.sin(gp.ry), hw = gp.w * .5, hh = gp.h * .5, o = gPos.length / 3;
          gPos.push(gp.p[0] - ca * hw, gp.p[1] - hh, gp.p[2] + sa * hw, gp.p[0] + ca * hw, gp.p[1] - hh, gp.p[2] - sa * hw, gp.p[0] + ca * hw, gp.p[1] + hh, gp.p[2] - sa * hw, gp.p[0] - ca * hw, gp.p[1] + hh, gp.p[2] + sa * hw);
          gUv.push(u0, v0, u1, v0, u1, v1, u0, v1); gIdx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        });
        var gMat = new T.MeshBasicMaterial({ map: gt2 }); dim.push(gMat);
        c.add(c.geo(gPos, gUv, gIdx), gMat).name = "Schilderbrücken";
      }
      /* Zwischenzeit in der Rundenmitte */
      i = Math.round(N / 2); while (P[i].tun) i += 4; q = P[i]; var F = along(i), w = q.wall + 1.7; /* zwei Stelen statt Querbalken: Der Dom dahinter bleibt frei */ [-1, 1].forEach(function (s) { B.box(F, s * w, -2, .3, 2.5, 6.4, .5, 0x16181c, null, 1, { floor: true }); [-1.3, 1.3].forEach(function (u) { G.box(F, s * w + u, -.2, .36, .12, 4.6, .14, 0xffb030, 1.2); }); G.box(F, s * w, 4.36, .36, 2.7, .12, .14, 0xffb030, 1.2); label("CHECK", F(s * w, 3.5, .36), q.h + (BK ? 0 : Math.PI), 2.3, .8, "#ffb030", "#16181c"); label("POINT", F(s * w, 2.6, .36), q.h + (BK ? 0 : Math.PI), 2.3, .8, "#ffb030", "#16181c"); });
      done(stand, "Schilder");
      flushLabels();
    })();

    /* ================= Bodennebel über See, Wiesen und Kanal, nur in der blauen Stunde und nachts ================= */
    var mist = null; (function fogbanks() {
      var U = mist = { t: { value: 0 }, a: { value: 0 }, col: { value: new T.Color() }, w: { value: c.sky.junk[2] || null } }, pos = [], uv = [], idx = [];
      [[-1500, 200, -700, 760, .9, 3], [-1500, -160, -1262, 220, .9, 3], [-1260, -110, -760, 196, 4.2, 3], [40, -800, 108, 600, .8, 3], [-2, -540, 150, -262, .8, 2], [330, -760, 930, -440, 8.2, 2], [440, -300, 880, -110, 8.6, 2], [430, 60, 610, 190, 7.6, 2]].forEach(function (r) { for (var l = 0; l < r[5]; l++) { var nx = 6, nz = 6, o = pos.length / 3; for (var b = 0; b <= nz; b++) for (var a = 0; a <= nx; a++) { pos.push(lerp(r[0], r[2], a / nx), r[4] + l * .85, lerp(r[1], r[3], b / nz)); uv.push(Math.min(a, nx - a) ? 1 : 0, Math.min(b, nz - b) ? 1 : 0); } for (b = 0; b < nz; b++) for (a = 0; a < nx; a++) { var e = o + b * (nx + 1) + a; idx.push(e, e + nx + 1, e + 1, e + 1, e + nx + 1, e + nx + 2); } } });
      var m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: "varying vec3 w;varying vec2 v;void main(){w=position;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "uniform float t,a;uniform vec3 col;varying vec3 w;varying vec2 v;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}void main(){vec2 p=w.xz*.021+vec2(t*.05,t*.02)+w.y*3.7;float q=n(p)*.55+n(p*2.3+4.)*.3+n(p*5.1)*.15;vec3 d=w-cameraPosition;float ds=length(d),g=abs(d.y)/ds;float s=smoothstep(.30,.66,q)*v.x*v.y*smoothstep(4.,34.,ds)*smoothstep(900.,300.,ds)*smoothstep(.0,.05,g);gl_FragColor=vec4(col,s*a);}" });
      var mesh = new T.Mesh(c.geo(pos, uv, idx), m); mesh.renderOrder = 3; mesh.name = "Bodennebel"; mesh.frustumCulled = false; c.group.add(mesh); c.ticks.push(function (t) { U.t.value = t; mesh.visible = U.a.value > .01; });
    })();

    /* ================= Lichtstrahlen: Turm und Kino in der Nacht ================= */
    var beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float a;varying vec2 v;void main(){float s=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(vec3(.62,.70,1.)*a*s*s*(1.-v.y)*(1.-v.y),1.);}" }), beams = [];
    [[-10, 28, -116], [-56, 28, -128]].forEach(function (b, n) { [0, 1].forEach(function (u) { var g = c.geo([-1.2, 0, 0, 1.2, 0, 0, -20, 420, 0, 20, 420, 0], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), m = c.add(g, beamM); m.position.set(b[0], b[1], b[2]); m.renderOrder = 2; m.rotation.order = "YXZ"; m.rotation.y = u * Math.PI / 2; beams.push([m, n, u]); }); });
    c.ticks.push(function (t) { beams.forEach(function (b) { var s = .30 * Math.sin(t * .23 + b[1] * 2.1), e = .26 * Math.cos(t * .19 + b[1]); if (b[2]) { b[0].rotation.z = e; b[0].rotation.x = s; } else { b[0].rotation.z = s; b[0].rotation.x = -e; } }); });

    /* Lichtkegel unter Laternen: weicher Staub im Licht, NaN-sicher (kein schwarzer Rand auf AMD/D3D11) */
    var coneU = { a: { value: 0 }, t: { value: 0 } }; (function lightCones() {
      var g = new T.CylinderGeometry(.06, 1, 1, MOB ? 10 : 14, 1, true).translate(0, -.5, 0), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: coneU,
        vertexShader: "varying float h,f,ds;varying vec3 w;void main(){h=clamp(uv.y,0.,1.);vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;vec4 v=modelViewMatrix*p;ds=max(length(v.xyz),.001);vec3 n=normalize((modelViewMatrix*instanceMatrix*vec4(normalize(vec3(position.x,0.,position.z)+vec3(1e-5,0.,0.)),0.)).xyz);f=clamp(abs(dot(normalize(v.xyz),n)),0.,1.);gl_Position=projectionMatrix*v;}",
        fragmentShader: "uniform float a,t;varying float h,f,ds;varying vec3 w;void main(){float d=.82+.18*sin(w.x*1.7+w.y*2.3+t*.6)*sin(w.z*1.9-t*.4);float s=pow(max(f,1e-4),1.85)*smoothstep(.02,.20,f)*pow(max(h,1e-4),1.45)*smoothstep(.0,.14,h)*d*smoothstep(4.,18.,ds)*smoothstep(165.,68.,ds);gl_FragColor=vec4(vec3(1.,.68,.34)*a*s,1.);}" }), im = new T.InstancedMesh(g, m, Math.max(1, cones.length)), D = new T.Group();
      cones.forEach(function (o, n) { D.position.set(o[0][0], o[0][1], o[0][2]); D.scale.set(o[1], o[2], o[1]); D.updateMatrix(); im.setMatrixAt(n, D.matrix); }); im.frustumCulled = false; im.renderOrder = 3; im.name = "Lichtkegel"; c.group.add(im); c.ticks.push(function (t) { coneU.t.value = t; im.visible = coneU.a.value > .02; });
      var bl = c.glows(blues, 11, 0x3a6aff, .9); if (bl) c.ticks.push(function (t) { var u = t * 2.1 % 1; bl.material.opacity = u < .08 || u > .16 && u < .24 ? 1 : .10; });
    })();

    /* ================= Lichthöfe und Blinklichter ================= */
    var HP = []; [["fire", 24, 0xff3a4a, .22], ["white", 3.2, 0xffe8c8, .42], ["warm", 4.6, 0xffb468, .40], ["blue", 20, 0x4a6aff, .26]].forEach(function (h) { var m = c.glows(halos[h[0]], h[1], h[2], h[3]); if (m) HP.push([m.material, h[3]]); });
    var redP = c.glows(beacons, 6, 0xff2a2a, .9); if (redP) c.ticks.push(function (t) { redP.material.opacity = .22 + .78 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 3); });
    var blockers = []; Object.keys(chunks).forEach(function (id) { var a = chunks[id], b = facadeMesh(a.b,townM), g = facadeMesh(a.g,glowM); if (b) { b.name = "Häuser " + id; b.userData.cast = true; c.group.add(b); } if (g) { g.name = "Läden " + id; c.group.add(g); } });

    /* ================= Regen =================
       Ab Runde 2 fängt es leicht an zu regnen, ab Runde 3 etwas kräftiger. Straßen und Plätze werden dabei nach und nach nass (soak 0…1). */
    var wetGoal = 0, rainV = 0, soakV = 0, soakSet = 0, rainU = { t: { value: 0 }, amt: { value: 0 }, cov: { value: 1 }, vel: { value: new T.Vector3() }, eye: { value: new T.Vector3() }, warm: { value: 0 } };
    (function rain() {
      var M = MOB ? 420 : 1000, g = c.geo([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], null, [0, 1, 2, 0, 2, 3]), r = rng(77), a, b;
      var m = new T.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
        vertexShader: "uniform float t,amt,cov;uniform vec3 vel,eye;varying vec2 v;varying float a,w0;void main(){vec4 off=instanceMatrix[0];vec3 B=vec3(56.,32.,56.);vec3 q=off.xyz*B;q.y-=t*25.*(.8+.4*off.w);q.x+=t*2.;vec3 w=eye+mod(q-eye+B*.5,B)-B*.5;w.y+=6.;vec3 d=w-eye;float ds=length(d);vec3 fall=normalize(vec3(2.,-25.,0.)-vel*.42);vec3 side=normalize(cross(fall,normalize(d)));vec3 p=w+side*position.x*(.017+.0009*ds)-fall*position.y*(.7+length(vel)*.012);v=vec2(position.x+.5,position.y);w0=off.w;a=smoothstep(3.,9.,ds)*smoothstep(29.,19.,ds)*step(off.z,amt)*cov*.46;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
        fragmentShader: "uniform float warm;varying vec2 v;varying float a,w0;void main(){if(a<.004)discard;float s=1.-abs(v.x-.5)*2.;vec3 k=mix(vec3(.58,.70,1.),vec3(1.,.78,.50),step(.6,w0)*warm);gl_FragColor=vec4(k*s*(1.-v.y)*v.y*4.*a,1.);}" });
      var im = new T.InstancedMesh(g, m, M); for (a = 0; a < M; a++) for (b = 0; b < 4; b++) im.instanceMatrix.array[a * 16 + b] = r(); im.frustumCulled = false; im.renderOrder = 5; im.name = "Regen"; im.visible = false; c.group.add(im);
      var roofs = []; for (a = 0; a < N; a++) if (P[a].tun) roofs.push(P[a].p); var old = new T.Vector3(), lt = null, cov = 1;
      c.ticks.push(function (t, cam) {
        var h = lt == null ? 0 : clamp(t - lt, 0, .1), top = wetGoal; lt = t;
        rainV += clamp(top - rainV, -h * .1, h * .03); soakV += clamp((top > 0 ? 1 : 0) - soakV, -h * .1, h * .034 * ss(.02, .2, rainV));
        look.rain = rainV; look.soak = soakV; if (link) link.K.rainy = rainV > .2; if (Math.abs(soakV - soakSet) > .02) apply(now);
        im.visible = rainV > .005; if (!im.visible || !cam) return;
        var e = cam.position, under = false; if (h > .0005) { var vx = (e.x - old.x) / h, vy = (e.y - old.y) / h, vz = (e.z - old.z) / h, V3 = rainU.vel.value; if (Math.hypot(vx, vy, vz) < 140) { V3.x += (vx - V3.x) * .2; V3.y += (vy - V3.y) * .2; V3.z += (vz - V3.z) * .2; } } old.copy(e);
        for (var n = 0; n < roofs.length; n++) { var p = roofs[n]; if ((p.x - e.x) * (p.x - e.x) + (p.z - e.z) * (p.z - e.z) < 90 && e.y < p.y + 9) { under = true; break; } }
        cov += ((under ? 0 : 1) - cov) * Math.min(1, h * 9); rainU.cov.value = cov; rainU.t.value = t; rainU.amt.value = rainV; rainU.eye.value.copy(e); rainU.warm.value = ss(.3, 1.2, now); im.visible = cov > .02;
      });
    })();

    /* ================= Lichtsteuerung ================= */
    var sunlight = null, link = null, now = 0, from = 0, goal = 0, clock = 1, CB = new T.Color(), look = { dusk: 0, mist: 0, lamps: true, vol: 1, bloom: 0, rain: 0, soak: 0, shaftTint: new T.Color(0xffa860), shaftC: new T.Color(), sun: [0, 1, 0], deep: new T.Color(), high: new T.Color(), shadow: new T.Vector3() }, last = null, sunD = new T.Vector3(), moonD = new T.Vector3(), hazeM = [], burn = 0;
    function mixC(out, a, b, t) { return out.setHex(a).lerp(CB.setHex(b), t); }
    function apply(v) {
      var a = Math.min(1, Math.floor(v)), t = v - a, A = LIGHT[a], B = LIGHT[a + 1], W = WORLD, near = v < .5 ? 0 : v < 1.5 ? 1 : 2, num = function (k) { return lerp(A[k], B[k], t); }, i;
      sunD.fromArray(sunAt(lerp(2.6, -9, Math.min(1, v)))); moonD.fromArray(moonAt(lerp(-9, 24, ss(1.05, 2, v)))); var lead = v < 1 ? sunD : moonD; for (i = 0; i < 3; i++) look.sun[i] = W.sun[i] = lead.getComponent(i); if (W.sun[1] < .05) W.sun[1] = .05;
      /* Tag und Nacht der übrigen Technik (Autolack, Fahrbahn, Scheinwerfer) weich umschalten */
      W.dayMix = .5 * ss(.8, .1, v); W.night = v >= .22;
      var SU = c.sky.U, SB = c.sky.B; SU.a.value = c.sky.maps[a]; SU.b.value = c.sky.maps[a + 1]; SU.m.value = t; SU.S.value.copy(sunD); SU.M.value.copy(moonD); SU.sunOn.value = ss(.75, .3, v); SU.moonOn.value = ss(1.08, 1.4, v) * (1 - .3 * soakV); SU.stars.value = num("stars") * (1 - .7 * soakV); c.sky.mesh.material.map = c.sky.maps[near];
      mixC(SB.fogC.value, A.fog, B.fog, t); SB.far.value.copy(SB.fogC.value).multiplyScalar(lerp(.60, .5, v / 2)); SB.near.value.copy(SB.fogC.value).multiplyScalar(lerp(.34, .24, v / 2)); SB.win.value = num("win") * .8;
      if (sunlight) { sunlight.mix(a, t); var Z = sunlight.U; Z.ndSun.value.copy(sunD); Z.ndSkA.value = c.sky.maps[a]; Z.ndSkB.value = c.sky.maps[a + 1]; Z.ndExp.value.w = t; Z.ndSP.value.z = num("cloud"); Z.ndExp.value.z = num("bounce"); mixC(Z.ndAmb.value, A.amb, B.amb, t); look.shaft = v < .72 ? { U: Z, color: mixC(look.shaftC, A.sunC, B.sunC, t), power: num("shaft") } : null; }
      look.dusk = num("dusk") * ss(.8, .4, v); look.mist = num("mist"); look.vol = lerp(1.1, 1.9, Math.min(1, v)); look.bloom = num("bloom") + .022 * soakV; mixC(look.deep, A.deep, B.deep, t); mixC(look.high, A.high, B.high, t); look.shadow.set(lerp(A.shadow[0], B.shadow[0], t), lerp(A.shadow[1], B.shadow[1], t), lerp(A.shadow[2], B.shadow[2], t));
      var S = hgt.sea; mixC(S.deep.value, A.sea[0], B.sea[0], t); mixC(S.flat0.value, A.sea[1], B.sea[1], t); mixC(S.hor.value, A.sea[2], B.sea[2], t); mixC(S.glint.value, A.sea[3], B.sea[3], t).multiplyScalar(lerp(A.sea[4], B.sea[4], t) * (v < 1 ? ss(1, .6, v) : ss(1.1, 1.5, v))); S.colK.value = num("col"); S.sun.value.set(W.sun[0], Math.max(.06, W.sun[1]), W.sun[2]).normalize(); mixC(S.fogC.value, A.fog, B.fog, t); S.fogR.value.set(num("near"), num("far")); S.skA.value = c.sky.maps[a]; S.skB.value = c.sky.maps[a + 1]; S.skM.value = t; W.fog[2] = num("far");
      var gl = num("glow"), lp = num("lamp"); glowM.color.setScalar(gl); dim.forEach(function (m) { m.color.setScalar(.86 + .16 * gl); }); lampMs.forEach(function (m) { m[0].color.setHex(m[1]).multiplyScalar((.5 + gl * .95) * m[2] * lp); }); emis.forEach(function (e) { e[0].emissiveIntensity = e[2] ? e[1] * num("flood") : e[1] * (.8 + .5 * num("street")); }); glowArt.emissiveIntensity = 0; glowArt.color.setScalar(lerp(1, 2.6, ss(.2, 1, v)));
      flags.forEach(function (m) { m.color.setRGB(lerp(1.15, .62, Math.min(1, v)), lerp(1.02, .52, Math.min(1, v)), lerp(.9, .46, Math.min(1, v))); });
      FU.fWin.value = num("win"); FU.fRat.value = num("ratio"); mixC(FU.fGlass.value, A.glass, B.glass, t); mixC(FU.fSunC.value, A.sunG, B.sunG, t).multiplyScalar(ss(.9, .4, v)); FU.fSunD.value.copy(sunD).setY(Math.max(.05, sunD.y)).normalize(); FU.fStreet.value = num("street"); FU.fFlood.value = num("flood");
      mist.a.value = lerp(0, lerp(.42, .62, ss(1, 2, v)), ss(.3, 1, v)); mixC(mist.col.value, 0xc8d0f0, 0x6a7cc0, ss(1, 2, v)).multiplyScalar(lerp(.8, .62, ss(1, 2, v))); beamM.uniforms.a.value = .13 * ss(.6, 1.6, v); coneU.a.value = lerp(.10, .42, ss(.15, 1.3, v)) * (1 + .45 * soakV); promLight.value = ss(.2, 1.2, v); HP.forEach(function (h) { h[0].opacity = h[1] * lerp(.18, 1, Math.min(1, v)) * (1 + .35 * soakV); }); wareGlow.value = .42 * ss(.7, 1.7, v); if (lampGlow) lampGlow.color.setScalar(lerp(1.35, 2.1, ss(.2, 1.4, v))); burn = ss(.4, 1, v);
      hazeM.forEach(function (m) { m.uniforms.tint.value.setHex(0xffe8cc).multiplyScalar(ss(.2, .9, v) * .9); });
      if (link) { link.scene.fog.color.copy(S.fogC.value); link.scene.fog.near = num("near"); link.scene.fog.far = num("far"); mixC(link.sun.color, A.sunC, B.sunC, t); baseSun = num("sunI"); link.sun.intensity = baseSun * exposure; mixC(link.hemi.color, A.hemi[0], B.hemi[0], t); mixC(link.hemi.groundColor, A.hemi[1], B.hemi[1], t); link.hemi.intensity = lerp(A.hemi[2], B.hemi[2], t); link.U.ndDry.value = -num("dry"); link.scene.userData.look = look; link.coat.sky.value = c.sky.maps[near]; link.coat.sun = W.sun; if (link.K.env !== c.sky.envs[near]) { link.K.env = c.sky.envs[near]; link.scene.environment = c.sky.envs[near]; } }
      now = v; soakSet = soakV;
    }
    /* Fahrzeuge kennen die Schattenkarte nicht. Fährt der Spieler im Schatten eines Hauses, dimmt die Sonne für alle Wagen, die Kulisse gleicht es wieder aus. */
    var exposure = 1, baseSun = 1, ray = castDir(0), rl = Math.hypot(ray[0], ray[2]); taken.forEach(function (o) { if (o[2] > 6.5 && o[2] < 23) blockers.push([o[0], o[1], hgt(o[0], o[1]) + 16, o[2]]); });
    function shadeCars(cam, h) { var want = 1; if (now < .7) { var e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, x = cam.position.x - e[8] / l * 9, z = cam.position.z - e[10] / l * 9, y = cam.position.y - 1.6, ux = ray[0] / rl, uz = ray[2] / rl, tan = ray[1] / rl; for (var i = 0; i < blockers.length; i++) { var o = blockers[i], ax = o[0] - x, az = o[1] - z, u = ax * ux + az * uz; if (u < 1 || u > 90) continue; var side = Math.abs(ax * uz - az * ux), gap = o[2] - y - tan * Math.max(0, u - o[3]); if (gap > 0 && side < o[3] + 1.5) want = Math.min(want, 1 - .62 * ss(0, 3, gap) * ss(o[3] + 1.5, o[3] - 1, side)); } } exposure += (want - exposure) * Math.min(1, h * 7); link.sun.intensity = baseSun * exposure; if (sunlight) sunlight.U.ndExp.value.x = 1 / exposure; }
    c.ticks.push(function (t, camera) { var h = last == null ? 0 : clamp(t - last, 0, .1); last = t; if (sunlight) sunlight.U.ndSP.value.w = t; if (link && camera) shadeCars(camera, h); if (clock < 1) { clock = Math.min(1, clock + h / 6); apply(lerp(from, goal, ss(0, 1, clock))); }
      balloons.forEach(function (b) { b.g.position.set(b.x + Math.sin(t * .05 + b.a) * 14, b.y + Math.sin(t * .16 + b.a) * 4, b.z + Math.cos(t * .04 + b.a) * 14); b.g.rotation.y = t * .04 + b.a; var f = Math.max(0, Math.sin(t * .9 + b.a * 3)); b.m.emissiveIntensity = burn * (.34 + .95 * f * f * f * (.85 + .15 * Math.sin(t * 31 + b.a))); }); });
    var ctl = { bind: function (scene, sun, hemi, U, coat, K) { link = { scene: scene, sun: sun, hemi: hemi, U: U, coat: coat, K: K }; if (!sunlight && c.R) { sunlight = new C.kit.Sunlight(c.R, c.group, { dir: castDir, mid: [-250, 20, -150], lo: [-1420, -4, -780], hi: [1060, 118, 440], layer: 1 }); sunlight.U.ndCloud = U.ndRain; sunlight.cover(); } c.group.traverse(function (o) { if (o.isMesh && o.material && o.material.uniforms && o.material.uniforms.tint && hazeM.indexOf(o.material) < 0) hazeM.push(o.material); }); apply(now); },
      phase: function (n, cut) { goal = clamp(n, 0, 2); if (cut) { clock = 1; apply(goal); } else { from = now; clock = 0; } }, get value() { return now; }, names: LIGHT.map(function (l) { return l.name; }), free: function () { if (sunlight) sunlight.free(); if (link) link.U.ndDry.value = 0; } };
    /* Rennfortschritt 0…1 → Dämmerung, blaue Stunde, Nacht. Kleine Schritte, damit der Übergang nicht auffällt */
    ctl.flow = function (u) { var v = 2 * ss(.02, .86, u); if (Math.abs(v - now) > .004) apply(v); };
    ctl.phase = function (n) { clock = 1; wetGoal = n > 1 ? .62 : n > 0 ? .42 : 0; if (!n) { goal = 0; rainV = soakV = look.rain = look.soak = 0; if (link) link.K.rainy = false; apply(0); } };
    apply(0); return ctl;
  }

  return { TRACK: TRACK, path: path, guide: guide, WORLD: WORLD, sky: sky, rail: rail, island: island, railGlow: .20, walk: walk, surfaces: surfaces, verge: verge, settle: C.settle, seams: C.seams, aprons: C.aprons, lane: C.lane, tunnels: tunnels, zones: zones, fixtures: fixtures, ground: ground, scenery: scenery, prop: prop, extra: extra, propMat: propMat, parasols: parasols, CORNERS: CORNERS, COBBLE: COBBLE };
})();
