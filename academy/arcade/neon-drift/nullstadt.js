/* Neon Drift – Strecke „Nullstadt“: Lichtermeer, Turmschlucht, Rasterhalle, Datenturm, Leiterbahn, Systembruch, Kaskade, Chromnetz, Station Null.
   Drei Stimmungen: grüne Dämmerung, Regennacht, der Code liegt frei.
   Eigene Datei nach dem Muster von skyline.js und muenster.js, damit alle bisherigen Strecken unverändert bleiben.
   Alle Namen, Schilder, Marken und Schriftzeichen sind erfunden.
   ND_NULLSTADT.path(d)      → Verlauf im selben Format wie ND_TRACK.path
   ND_NULLSTADT.sky(R, w)    → drei gemalte Himmel mit weicher Überblendung
   ND_NULLSTADT.ground(x)    → Stadtboden mit Straßenlichtern, Abgrund, Rampen
   ND_NULLSTADT.scenery(x)   → Stadt und Bauwerke; liefert die Steuerung für den Lichtwechsel pro Runde
   ND_NULLSTADT.tune         → Farben und Kennwerte, die der Streckenmotor sonst je Streckennummer nachschlägt */
window.ND_NULLSTADT = (function () {
  "use strict";
  var T = window.THREE, SKY = window.ND_SKYLINE, C = window.ND_COAST, KIT = SKY.kit, CITY = 5 /* Höhe der Stadtebene */, DEEP = -92 /* Grund des Abgrunds */, HW = 8.5, WALL = 12.6, STEP = 3;
  var ss = KIT.ss, lerp = KIT.lerp, clamp = KIT.clamp, rng = KIT.rng, canvas = KIT.canvas, frame = KIT.frame, rgb = KIT.rgb, PI2 = 6.2831853;
  function small() { try { return matchMedia("(pointer:coarse)").matches; } catch (e) { return false; } }
  var MOB = small();

  /* ================= Verlauf =================
     Eckpunkte [x, z, Kurvenradius]. x nach Osten, z nach Süden. Gefahren wird im Uhrzeigersinn: am Südrand nach Westen, durch die Schlucht nach Norden,
     um den Datenturm hinauf, oben nach Osten, die Kaskade hinab und unterirdisch zurück unter dem Turm hindurch.
     Alle übrigen Angaben stehen in Eckpunkt-Nummern: 3.5 liegt auf halbem Weg zwischen Ecke 3 und 4. */
  var CORNERS = [
    [640, 430, 72],      /* 0  rechts auf den Boulevard */
    [330, 436, 600],     /* 1  Lichtermeer, sanfte Bögen */
    [-60, 424, 700],     /* 2 */
    [-450, 432, 64],     /* 3  rechts in die Turmschlucht */
    [-454, 262, 60],     /* 4  Knick */
    [-420, 182, 60],     /* 5 */
    [-424, -130, 82],    /* 6  rechts in die Rasterhalle */
    [-20, -130, 60],     /* 7  Datenturm: dreimal rechts */
    [-20, -10, 60],      /* 8 */
    [-140, -10, 60],     /* 9 */
    [-140, -490, 120],   /* 10 Leiterbahn, rechts */
    [120, -506, 500],    /* 11 Systembruch */
    [300, -466, 400],    /* 12 */
    [570, -474, 72],     /* 13 rechts auf die Kaskade */
    [578, -250, 300],    /* 14 */
    [562, -52, 68],      /* 15 rechts ins Auffangbecken */
    [320, -70, 110],     /* 16 Chromnetz */
    [180, -24, 110],     /* 17 */
    [-70, -66, 130],     /* 18 Kern unter dem Datenturm */
    [-236, -56, 60],     /* 19 Kehre links */
    [-236, 104, 60],     /* 20 */
    [200, 108, 600],     /* 21 Station Null */
    [640, 108, 72]       /* 22 rechts, Rampe hinauf */
  ];
  /* Höhen in Metern, Stadtebene = 5 */
  var HEIGHTS = [
    [0, 6], [.5, 6.2], [1, 6.6], [2, 7.2], [2.6, 6.6], [3, 6], [4, 5.9], [5, 5.9], [6, 5.9], [6.6, 6], [6.86, 6.9], [7, 8.6], [8, 17], [9, 26], [9.35, 31.5], [10, 40.5], [11, 48],
    [11.55, 51], [11.76, 50.8], [12.06, 44], [12.6, 42], [13, 40], [13.273, 38.5], [13.416, 37.4], [13.57, 29.6], [13.732, 28.4], [13.895, 20.2], [14.2, 10.6], [14.42, 2.6], [14.603, -4], [14.805, -9.6], [15, -12], [15.4, -13.6],
    [16, -14.4], [17, -14.9], [17.6, -15.4], [18.4, -15.4], [19, -14.6], [20, -14], [21.3, -13.8], [21.6, -8.8], [21.86, -3.2], [22, .9], [22.16, 4], [22.4, 5.5]
  ];
  /* Sprungkuppe: Beginn, Höhe, Länge in Metern (Absprung nach 38 %) */
  var CRESTS = [{ v: 11.5, h: 5, len: 124 }];
  /* Bauart: Hochbrücken · Untergrund · Hallen · Abschnitte, in denen die Fahrbahn aus Kacheln entsteht · fehlendes Brückenstück */
  var VIA = [6.8, 14.55], TUNNEL = [14.6, 21.72], BASIN = [14.6, 15.72], WEB = [15.72, 19.62], STATION = [19.62, 21.72], HALL = [5.93, 6.66], HOLO = [[9.1, 9.5], [10.98, 11.52]], GAP = [11.775, 12.0];
  /* schmale Abschnitte: [von, bis, halbe Fahrbahn, Wandabstand, Name] */
  var SLIM = [[3.62, 5.3, 4.9, 6.0, "TURMSCHLUCHT"], [20.12, 21.34, 5.3, 6.6, "STATION NULL"]];
  /* Hier fährt normaler Verkehr, überall sonst bleibt die Strecke frei */
  var TRAFFIC = [[22.86, 3.18], [9.56, 11.0]];
  function rim(x) { return lerp(-166, -141, ss(250, 460, x)); } /* Abbruchkante der Stadt, nördlich davon der Abgrund */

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
    /* Startlinie auf dem Boulevard */
    var s0 = 0, best = 1e9; for (i = 0; i < M; i++) if (fine[i][1] > 400) { var e = Math.abs(fine[i][0] - d.startX); if (e < best) { best = e; s0 = sum2[i] / len; } }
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
    for (pass = 0; pass < 2; pass++) ys = ys.map(function (y, i) { var s = 0; for (var j = -2; j <= 2; j++) s += ys[(i + j + N) % N]; return s / 5; });
    return { plan: plan, ys: ys, N: N, len: len, U: U };
  }

  function path(d) {
    var r = build(d), N = r.N, len = r.len, dl = len / N, U = r.U, P = [], i, j, q, s;
    function at(v) { return Math.round(U(v) * N) % N; }
    function zone(z) { var a = at(z[0]), b = at(z[1]); return function (i) { return a <= b ? i >= a && i <= b : i >= a || i <= b; }; }
    var layout = Object.assign({}, d);
    ["cuts", "splits"].forEach(function (name) { layout[name] = d[name].map(function (z) { return Object.assign({}, z, { u0: U(z.v0), u1: U(z.v1) }); }); });
    layout.crests = CRESTS.map(function (c) { return { v: c.v, h: c.h, len: c.len, u: U(c.v) }; });
    layout.narrows = SLIM.map(function (z) { return { u0: U(z[0]), u1: U(z[1]), kind: "city", name: z[4] }; });
    var pts = r.plan.map(function (p, i) { return new T.Vector3(p[0], r.ys[i], p[1]); });
    /* Sprungkuppe: erst steil, dann weich auslaufend */
    layout.crests.forEach(function (c) { var i0 = Math.round(c.u * N), span = Math.round(c.len / dl); for (var i = 0; i <= span; i++) { var t = i / span, s = t < .38 ? t / .38 : (1 - t) / .62; pts[(i0 + i) % N].y += c.h * s * s * (3 - 2 * s); } });
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], t = b.clone().sub(a).normalize(); P.push({ p: pts[i], t: t, r: new T.Vector3(-t.z, 0, t.x).normalize(), h: Math.atan2(t.x, t.z), hw: HW, wall: WALL, isl: 0 }); }
    for (i = 0; i < N; i++) { var dh = P[(i + 1) % N].h - P[(i + N - 1) % N].h; while (dh > Math.PI) dh -= PI2; while (dh < -Math.PI) dh += PI2; P[i].k0 = -dh / (2 * dl); }
    for (i = 0; i < N; i++) { s = 0; for (j = -2; j <= 2; j++) s += P[(i + j + N) % N].k0; P[i].k = s / 5; }
    for (i = 0; i < N; i++) { s = 0; for (j = -12; j <= 12; j++) s += P[(i + j + N) % N].k; P[i].bank = clamp(s / 25 * 26, -1, 1) * d.bank; }
    function ramp(v0, v1, m) { /* 0…1-Fenster zwischen zwei Eckpunkt-Angaben, m Meter weich */
      var s0 = U(v0) * len, w = ((U(v1) - U(v0) + 1) % 1) * len;
      return function (i) { var x = ((i * dl - s0) % len + len) % len; if (x > w + m) x -= len; return ss(-m, m * .2, x) * ss(w + m, w - m * .2, x); };
    }
    /* Breiten: vier Spuren auf dem Boulevard, breite Driftkurven, sehr schmale Röhren */
    var hwy = ramp(22.95, 2.98, 70), web = ramp(15.9, 19.4, 50), curveWide = [];
    for (i = 0; i < N; i++) curveWide.push(ss(.0055, .021, Math.abs(P[i].k)));
    var smooth = []; for (i = 0; i < N; i++) { s = 0; for (j = -9; j <= 9; j++) s += curveWide[(i + j + N) % N]; smooth.push(s / 19); }
    for (i = 0; i < N; i++) { var h = hwy(i); q = P[i]; s = smooth[i]; q.hw = HW + 4.3 * h + 2.7 * s * (1 - h) - .6 * web(i); q.wall = q.hw + 4 - .7 * h - 1.1 * web(i); q.hwy = h; q.slim = 0; }
    layout.splits.forEach(function (sp) {
      var i0 = Math.round(sp.u0 * N), i1 = Math.round(sp.u1 * N), span = i1 - i0;
      for (var i = i0; i <= i1; i++) { var q = P[i % N], u = (i - i0) / span, wOut = ss(0, .2, u) * ss(1, .8, u), wIn = ss(.18, .3, u) * ss(.82, .7, u); q.hw = Math.max(q.hw, HW + sp.extra * wOut); q.wall = Math.max(q.wall, q.hw + 3.4); q.isl = Math.max(q.isl, sp.isl * wIn); }
    });
    layout.cuts.forEach(function (c) { var idx = Math.round(c.u1 * N) + 12; for (var j = -28; j <= 44; j++) { var q = P[(idx + j + N) % N], e = (c.wide == null ? 4.4 : c.wide) * ss(-28, -7, j) * ss(44, 20, j); q.hw += e; q.wall += e; } });
    SLIM.forEach(function (z) { var w = ramp(z[0], z[1], 26); for (var i = 0; i < N; i++) { var a = w(i), q = P[i]; if (!a) continue; q.hw = lerp(q.hw, z[2], a); q.wall = lerp(q.wall, z[3], a); q.slim = Math.max(q.slim, a); } });
    var via = zone(VIA), tun = zone(TUNNEL), hall = zone(HALL), basin = zone(BASIN), net = zone(WEB), stat = zone(STATION), holo = HOLO.map(zone), gap = zone(GAP), ride = TRAFFIC.map(zone);
    for (i = 0; i < N; i++) {
      q = P[i]; q.via = via(i) ? 1 : 0; q.tun = tun(i); q.town = !q.via; q.hall = hall(i); q.zone = basin(i) ? "becken" : net(i) ? "netz" : stat(i) ? "station" : q.hall ? "halle" : "";
      q.pit = !q.tun && !q.via && q.p.y < CITY - .45; q.gap = gap(i) ? 1 : holo.some(function (f) { return f(i); }) ? 2 : 0; q.skirt = -2.4;
      /* Verkehr nur auf Boulevard und Hochbrücken: ein Hauch „schmal“ genügt dem Streckenmotor als Sperre */
      if (!ride.some(function (f) { return f(i); })) q.slim = Math.max(q.slim, .03);
    }
    var V = P.map(function (q) { return Math.min(64, Math.sqrt(30 / Math.max(.0001, Math.abs(q.k)))); }), u, v;
    for (j = 0; j < 2; j++) for (i = N * 2 - 1; i >= 0; i--) { u = i % N; v = (i + 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 19 * dl)); }
    for (i = 0; i < N * 2; i++) { u = i % N; v = (i + N - 1) % N; V[u] = Math.min(V[u], Math.sqrt(V[v] * V[v] + 2 * 11 * dl)); }
    P.forEach(function (q, i) { q.v = V[i]; q.n = new T.Vector3(); q.b = q.r.clone(); q.b.y = -Math.tan(q.bank); q.b.normalize(); q.n.crossVectors(q.b, q.t).normalize(); if (q.n.y < 0) q.n.negate(); });
    /* Zeitlupe: Bereich um den großen Sprung in Streckenmetern */
    var hang = [U(11.62) * len, U(12.75) * len];
    return { junction: null, village: null, layout: layout, basis: N, spiral: null, P: P, N: N, len: len, dl: dl, U: U, at: at, hang: hang };
  }

  var TRACK = { n: "Nullstadt", info: "Lichtermeer, Datenturm, Kaskade, Chromnetz & Station Null", laps: 3, bank: .065, weather: "none", skyline: true, nullstadt: true, hang: true, startX: 330, mid: [93, -38], zoom: .098,
    cuts: [
      { v0: 5.5, v1: 6.34, side: 1, name: "LICHTHOF", wide: 3.4, via: [[-402, -40, 6], [-364, -90, 6]], out: [[40, 14], [18, 7]] },
      { v0: 9.6, v1: 10.62, side: 1, name: "DACHKANTE", wide: 4, via: [[-106, -404, 40.6], [-46, -462, 43.6]], out: [[56, 14.5], [26, 7]] },
      { v0: 14.3, v1: 15.4, side: 1, name: "WARTUNGSRÖHRE", wide: 3.4, via: [[545, -128, -2.6], [508, -88, -9]], out: [[44, 14.5], [20, 7]] },
      { v0: 22.36, v1: 23.5, side: 1, name: "AUFGANG B", wide: 4, via: [[616, 322, 6.4], [566, 388, 6.6]], out: [[44, 15], [20, 7]] }
    ],
    splits: [{ v0: 1.42, v1: 2.12, extra: 9.2, isl: 3.2, kind: "palms", name: "LICHTINSEL" }],
    crests: CRESTS, catchers: [], narrows: [] };
  function guide(cd, k, q0, p1, merge, q4) { return [q0, p1].concat(cd.via.map(function (v) { return new T.Vector3(v[0], v[2], v[1]); }), cd.out.map(function (m) { return merge(m[0], m[1]); }), [q4]); }

  /* ================= Bausteine für den Streckenmotor ================= */
  var tune = { raised: 1, wet: .93, headroom: 7, glass: [0xb8ff70, 0x7dffc0, 0x58ffe0, 0xffc070], kerb: ["#16241f", "#cfe8da"], under: 0x1c2622, surf: ["tiles", "metal", "concrete", "tiles"],
    propCol: [0xffb030, 0xffa820, 0x3fe08a, 0x8aa89c, 0x5c7a6c], propMat: ["sign", "cone", "glass", "metal", "metal"] };
  function tunnels(k) { return [[k.at(TUNNEL[0]), k.at(TUNNEL[1])]]; }
  /* Lichtfarben entlang der Strecke: Boulevard warm, alles andere grün bis petrol */
  function zones(k) { return [[3.1, 5.86, 6.75, 9.2, 11.4, 13.1, 14.7, 15.8, 17.2, 18.3, 19.7, 21.9, 22.8].map(k.U),
    [0xffb85c, 0x7dffb0, 0xd4ff8a, 0x62ffc0, 0x8affd0, 0x5cffb0, 0x48ff90, 0x3fffc8, 0x58f0ff, 0x5cff90, 0x5cf0d8, 0x9dffa0, 0xc8ffa8, 0xffb85c]]; }
  /* Lichtflecken auf der Fahrbahn */
  function fixtures(k, list, col) {
    function run(a, b, step, off, w, len, pal, p) { a = k.at(a); b = k.at(b); for (var i = a, n = 0; i < b; i += step, n++) list.push([i, n % 2 ? off : -off, w, len, col(pal[n % pal.length]), p]); }
    run(3.7, 5.3, 5, 2.4, 6, 10, [0x3dff9a, 0x9dffc8, 0x30e8b0, 0xffb060], .085); run(5.98, 6.64, 4, 5.4, 9, 12, [0xd0ff80, 0xb8ff70], .07); run(6.8, 9.3, 8, 6, 9, 14, [0x40ffa0, 0x70ffd0], .06);
    run(13.2, 14.5, 6, 6.5, 8, 14, [0x38ff78, 0x90ffb0], .075); run(14.65, 15.7, 6, 5, 10, 14, [0x38ff90, 0x40e8d0], .05); run(15.75, 19.6, 7, 4.6, 8, 14, [0x2dff80, 0x40f0ff, 0x60ff60], .075); run(19.66, 21.7, 4, 3.6, 6, 9, [0xa8ff9a, 0x80ff98], .085);
  }

  /* ================= Licht: drei Stimmungen, eine pro Runde =================
     Erst steht die Sonne als milchige Scheibe im Dunst über dem Ende des Boulevards. Danach leuchten nur noch Stadt, Wolken und Code. */
  function dir(ax, az, deg) { var a = deg * Math.PI / 180, l = Math.hypot(ax, az), c = Math.cos(a) / l; return [ax * c, Math.sin(a), az * c]; }
  function sunAt(deg) { return dir(-.955, .295, deg); }
  /* Richtung der Schlagschatten: etwas steiler als das sichtbare Licht, sonst läge die ganze Schlucht im Dunkeln */
  function castDir(p) { return p === 0 ? dir(-.80, .60, 34) : p === 1 ? dir(-.5, .86, 62) : dir(.4, .9, 66); }
  var LIGHT = [
    { name: "Grüne Dämmerung", sunC: 0xe6f2b0, sunI: 2.3, hemi: [0xa6cdb6, 0x4c6254, 1.3], fog: 0x6c9080, near: 70, far: 1180, cloud: .16, bounce: .5, bloom: .05, shaft: .95, amb: 0xb8d8c8,
      dusk: .34, mist: .34, deep: 0x7fa890, high: 0xf4ffe8, shadow: [.90, 1.05, .98], glow: 1.35, win: .62, ratio: .42, glass: 0x7fa898, sunG: 0xd8f0a0, street: .5, lamp: .85, dry: .3, code: 0, rain: 0, digits: 0, sig: 1, hall: .92, fall: .8 },
    { name: "Regennacht", sunC: 0x7fd8c8, sunI: .42, hemi: [0x2f7f74, 0x12302a, 1.35], fog: 0x12403d, near: 36, far: 960, cloud: 0, bounce: .2, bloom: .07, shaft: 0, amb: 0xffffff,
      dusk: 0, mist: .44, deep: 0x1a5c56, high: 0xeefff6, shadow: [.80, 1.05, 1.04], glow: 2.5, win: 1.35, ratio: .56, glass: 0x1c5a54, sunG: 0x000000, street: 1, lamp: 1.1, dry: 0, code: .10, rain: 1, digits: 0, sig: 1, hall: 1.05, fall: .85 },
    { name: "Der Code liegt frei", sunC: 0x5cffa0, sunI: .40, hemi: [0x1f8a54, 0x062414, 1.15], fog: 0x03200f, near: 40, far: 980, cloud: 0, bounce: .2, bloom: .10, shaft: 0, amb: 0xffffff,
      dusk: 0, mist: .36, deep: 0x05401c, high: 0xe8fff0, shadow: [.72, 1.10, .84], glow: 2.9, win: 1.5, ratio: .56, glass: 0x06401c, sunG: 0x000000, street: 1.1, lamp: 1, dry: 0, code: 1, rain: .55, digits: 1, sig: 0, hall: 1.0, fall: 1.15 }
  ];
  var WORLD = { skyline: true, nullstadt: true, night: false, dayMix: 1, snow: false, sun: sunAt(11), sunC: LIGHT[0].sunC, sunI: LIGHT[0].sunI, hemi: LIGHT[0].hemi.slice(), fog: [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far],
    road: ["#171c1b", "#dff2e6", "#ffb84a"], curb: ["#16241f", "#cfe8da"], rail: "nullstadt", lamp: [13, 0xffc070, 0xffa850], sky: [[0, "#2f4a48"], [1, "#b9cfa6"]] };

  /* ---------- Schriftzeichen: Ziffern und 48 erfundene Zeichen aus wenigen Strichen ---------- */
  function glyphs() {
    return canvas(512, 512, function (x, W, H) {
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = "#fff"; x.lineCap = "round"; x.lineJoin = "round"; x.textAlign = "center"; x.textBaseline = "middle"; var r = rng(2049);
      for (var n = 0; n < 64; n++) { var a = (n % 8) * 64, b = (n >> 3) * 64; x.save(); x.beginPath(); x.rect(a, b, 64, 64); x.clip();
        if (n < 16) { x.font = "700 56px 'DejaVu Sans Mono', Menlo, Consolas, monospace"; x.fillText("0110234567891010".charAt(n), a + 32, b + 35); }
        else { /* Raster aus 3 × 4 Punkten, drei bis fünf Striche, teils mit Bogen oder Punkt */
          x.lineWidth = 6.5; var P = function () { return [a + 15 + Math.floor(r() * 3) * 17, b + 10 + Math.floor(r() * 4) * 14.6]; }, m = 3 + Math.floor(r() * 3), q = P();
          for (var e = 0; e < m; e++) { var p = P(), k = r(); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 12) { e -= .5; continue; } x.beginPath(); if (k < .5) { x.moveTo(q[0], q[1]); x.lineTo(p[0], q[1]); x.lineTo(p[0], p[1]); } else if (k < .72) { x.moveTo(q[0], q[1]); x.quadraticCurveTo(p[0], q[1], p[0], p[1]); } else { x.moveTo(q[0], q[1]); x.lineTo(p[0], p[1]); } x.stroke(); q = r() < .6 ? p : P(); }
          if (r() < .3) { x.beginPath(); x.arc(a + 50, b + 52, 4.5, 0, 7); x.fill(); } }
        x.restore(); }
    });
  }
  function glyphTex() { var t = new T.CanvasTexture(glyphs()); t.colorSpace = ""; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }
  /* Zeichenregen im Shader. m = Meter auf der Fläche (y nach oben), sz = Zeichenhöhe. Ergebnis: x = Leuchten der Spur, y = heller Kopf */
  var GLSL_RAIN = [
    "float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
    "vec2 codeRain(sampler2D gl,vec2 m,float sz,float sd,float t,float dens){vec2 g=m/vec2(sz*.74,sz),px=max(fwidth(g),vec2(1e-4));vec2 id=floor(g),f=fract(g);",
    " float a=gh(vec2(id.x,sd*71.+3.)),b=gh(vec2(id.x*1.7+3.,sd*37.)),len=16.+30.*b,ph=fract(id.y/len+t*(.10+.26*a)+b*7.);",
    " float v=exp(-ph*(2.2+2.6*a))*step(a,dens),hd=smoothstep(1.6/len,0.,ph)*step(a,dens);float k=floor(gh(id*.37+floor(t*(.4+1.7*b)+a*9.)*.13+sd)*63.99);",
    " vec2 uv=(vec2(mod(k,8.),floor(k*.125))+.06+.88*f)*.125;uv.y=1.-(floor(k*.125)+.06+.88*(1.-f.y))*.125;",
    " float ink=textureLod(gl,uv,clamp(log2(max(px.x,px.y)*56.),0.,4.)).r;ink=mix(ink,.36,smoothstep(.22,.55,max(px.x,px.y)));return vec2(ink*v,ink*hd);}"].join("\n");

  /* ---------- Himmel ---------- */
  var fbm = C.kit.fbm;
  function hx(h) { return [h >> 16 & 255, h >> 8 & 255, h & 255]; }
  function mixA(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function hex(h) { return "#" + h.toString(16).padStart(6, "0"); }
  function paintSky(mode, W, H) {
    /* Verlauf je Höhe, zur Sonne hin heller. Darüber eine perspektivisch richtige Wolkendecke: im Dunst angestrahlt, nachts von unten durch die Stadt */
    var L = sunAt(9), lh = Math.hypot(L[0], L[2]), lx = L[0] / lh, lz = L[2] / lh;
    var ramp = [
      [[0, 0xb4c8a0], [.05, 0xa4bf9c], [.14, 0x88ab94], [.28, 0x648a7e], [.5, 0x456a66], [.75, 0x2c4a4a], [1, 0x1c3236]],
      [[0, 0x1f6a60], [.05, 0x1a5a54], [.13, 0x124642], [.28, 0x0b302f], [.5, 0x061f20], [.75, 0x041416], [1, 0x020b0d]],
      [[0, 0x0a5a2c], [.05, 0x084a24], [.14, 0x05341a], [.3, 0x032010], [.55, 0x02140a], [1, 0x010a05]]][mode].map(function (q) { return [q[0], hx(q[1])]; });
    var near = [hx(0xf0f2be), hx(0x2f8f7a), hx(0x14803c)][mode], far = [hx(0x5d8480), hx(0x0c3a3c), hx(0x042a14)][mode], lit = [hx(0xdfe8b8), hx(0x2f8a76), hx(0x0f6a30)][mode], dark = [hx(0x3c5c58), hx(0x06201f), hx(0x02170b)][mode], cover = [.44, .40, .47][mode];
    function grad(e) { for (var a = 0; a < ramp.length - 2 && e > ramp[a + 1][0]; a++); return mixA(ramp[a][1], ramp[a + 1][1], clamp((e - ramp[a][0]) / (ramp[a + 1][0] - ramp[a][0]), 0, 1)); }
    var w = W >> 1, h = H >> 2, low = canvas(w, h, function (x) {
      var im = x.createImageData(w, h); if (!im.data || im.data.length !== w * h * 4) return;
      for (var j = 0; j < h; j++) { var el = (1 - (j + .5) / h) * Math.PI / 2, sy = Math.sin(el), cy = Math.cos(el), base = grad(Math.pow(sy, .8));
        for (var i = 0; i < w; i++) {
          var az = (i + .5) / w * PI2, dx = -Math.cos(az) * cy, dz = Math.sin(az) * cy, facing = (dx * lx + dz * lz) / Math.max(.05, cy), g = Math.pow(Math.max(0, facing * .5 + .5), 5) * Math.pow(1 - sy, 4), b = Math.pow(Math.max(0, -facing * .5 + .5), 2) * Math.pow(1 - sy, 3);
          var c = mixA(mixA(base, far, b * .5), near, g * [.62, .3, .25][mode]);
          if (sy > .012) { var s = 1 / (sy + .11), u = dx * s * 1.7 + 11.3 + mode * 3.7, v = dz * s * 1.7 + 5.2, q = fbm(u, v), r = fbm(u * 3.1 + q * 2.6, v * 3.1 - q * 1.9), n = q * .62 + r * .38, a = ss(cover, cover + .2, n) * ss(.012, .12, sy);
            if (a > .003) { var e = fbm(u + lx * .22, v + lz * .22) * .62 + r * .38, rim = mode ? clamp(.75 - (n - cover) * 2.2, 0, 1) * Math.pow(1 - sy, 1.6) : clamp((n - e) * 3.2 + .5 + facing * .28, 0, 1); c = mixA(c, mixA(dark, lit, rim), a * [.80, .86, .8][mode]); } }
          var o = (j * w + i) * 4, nz = ((i * 7 + j * 13) % 5 - 2) * .6; im.data[o] = c[0] + nz; im.data[o + 1] = c[1] + nz; im.data[o + 2] = c[2] + nz; im.data[o + 3] = 255;
        } }
      x.putImageData(im, 0, 0);
    });
    return canvas(W, H, function (x) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(low, 0, 0, w, h, 0, 0, W, H / 2); x.fillStyle = hex(LIGHT[mode].fog); x.fillRect(0, H / 2, W, H / 2); });
  }
  /* ferne Stadt rund um den Horizont: R = Silhouette, G = Fenster, B = nahe Reihe */
  function paintBand() {
    return canvas(4096, 512, function (x, W, H) {
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H); var r = rng(1999), i;
      function tower(px, w, h, near) {
        var y = H - h, a, b, dy = near ? 6 : 5, dx = near ? 4 : 3; x.fillStyle = near ? "#ff00ff" : "#ff0000"; x.fillRect(px, y, w, h);
        if (r() < .34) { x.fillRect(px + w * .2, y - h * .06, w * .6, h * .07); x.fillRect(px + w * .47, y - h * .2, Math.max(1.5, w * .06), h * .16); }
        var bandy = 34 + r() * 40, dens = .34 + r() * .34; for (b = y + 4; b < H - 3; b += dy) { if ((b - y) % bandy < 6) continue; for (a = px + 2; a < px + w - 2; a += dx) if (r() < dens) { var v = Math.round(96 + r() * 159); x.fillStyle = near ? "rgb(255," + v + ",255)" : "rgb(255," + v + ",0)"; x.fillRect(a, b, dx * .55, dy * .5); } }
      }
      for (var layer = 0; layer < 2; layer++) for (i = -30; i < W;) { var w = (layer ? 26 : 20) + r() * (layer ? 40 : 30), hh = (layer ? 60 : 120) + r() * r() * (layer ? 190 : 350); tower(i, w, hh, layer); i += w + (r() < .4 ? r() * 40 : 1); }
    });
  }
  function sky(R) {
    WORLD.sun = sunAt(11); WORLD.fog = [LIGHT[0].fog, LIGHT[0].near, LIGHT[0].far]; WORLD.night = false; WORLD.dayMix = 1;
    var maps = [0, 1, 2].map(function (m) { var t = new T.CanvasTexture(paintSky(m, 2048, 1024)); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 2; return t; });
    var gly = glyphTex(), junk = [gly], U = { a: { value: maps[0] }, b: { value: maps[1] }, m: { value: 0 }, S: { value: new T.Vector3() }, sunOn: { value: 1 }, code: { value: 0 }, storm: { value: 0 }, t: { value: 0 }, gl: { value: gly } };
    var mat = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){v=uv;d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: ["uniform sampler2D a,b,gl;uniform float m,sunOn,code,storm,t;uniform vec3 S;varying vec2 v;varying vec3 d;", GLSL_RAIN,
        "void main(){vec3 k=normalize(d);vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m);float up=smoothstep(-.004,.0,k.y);",
        // Sonne: matte Scheibe hinter Smog, weiter Hof
        " if(sunOn>.01){float g=distance(k,S);c+=vec3(.92,1.,.62)*sunOn*(.34*exp(-g*7.)+.16*exp(-g*2.2))*up;c=mix(c,vec3(2.5,2.6,1.75),smoothstep(.072,.060,g)*up*sunOn*.92);}",
        // Wetterleuchten: selten, weich, ohne Flackern
        " if(storm>.01){float u=fract(t*.071),l=smoothstep(0.,.02,u)*smoothstep(.09,.02,u),w=.5+.5*sin(atan(k.z,k.x)+floor(t*.071)*2.4);c+=vec3(.12,.34,.30)*l*w*w*storm*smoothstep(.5,.02,k.y)*up;}",
        // Im letzten Licht rieseln Zeichen über den ganzen Himmel
        " if(code>.01&&k.y>.0){float az=atan(k.z,k.x);vec2 m0=vec2(az*150.,k.y*170.);vec2 q=codeRain(gl,m0,5.4,3.,t,.42)*.55+codeRain(gl,m0*1.0+40.,11.,8.,t*.7,.30)*.45;float fd=smoothstep(.0,.10,k.y)*smoothstep(.95,.5,k.y);c+=(vec3(.05,.9,.32)*q.x+vec3(.6,1.,.75)*q.y)*code*fd*.55;}",
        " gl_FragColor=vec4(c,1.);}"].join("\n") });
    mat.map = maps[0]; /* der Wagenlack liest den Himmel über material.map */
    var geo = new T.SphereGeometry(1500, 72, 36), mesh = new T.Mesh(geo, mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
    var bandT = new T.CanvasTexture(paintBand()); bandT.wrapS = T.RepeatWrapping; bandT.anisotropy = 4; bandT.colorSpace = ""; junk.push(bandT);
    var B = { t: { value: bandT }, far: { value: new T.Color() }, near: { value: new T.Color() }, fogC: { value: new T.Color() }, win: { value: 1 }, code: U.code, time: U.t };
    var bg = new T.CylinderGeometry(1420, 1420, 460, 96, 1, true), band = new T.Mesh(bg, new T.ShaderMaterial({ uniforms: B, side: T.BackSide, transparent: true, depthWrite: false, fog: false,
      vertexShader: "varying vec2 v;varying vec3 d;void main(){d=position;v=vec2(0.,(position.y+230.)/460.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D t;uniform vec3 far,near,fogC;uniform float win,code,time;varying vec2 v;varying vec3 d;void main(){vec2 u=vec2(atan(d.z,-d.x)/3.14159265,v.y);vec4 q=texture2D(t,u,-.5);float on=smoothstep(.4,.6,q.r);if(on<.01)discard;vec3 c=mix(far,near,q.b);float hue=fract(floor(u.x*420.)*.379);vec3 w=hue<.62?vec3(.42,1.,.66):hue<.84?vec3(.75,1.,.9):vec3(1.,.74,.36);w=mix(w,vec3(.12,1.,.4)*(.4+1.3*fract(u.y*5.+time*.16+hue*9.)),code);c+=w*q.g*step(.34,q.g)*win*(.34+.5*q.b);c=mix(fogC,c,smoothstep(.0,.42,v.y)*.86);gl_FragColor=vec4(c,on);}" }));
    band.position.y = 196; band.renderOrder = -9; band.frustumCulled = false; mesh.add(band);
    /* Umgebungslicht je Stimmung aus verkleinerten Himmeln, einmal beim Laden */
    var pm = new T.PMREMGenerator(R), targets = maps.map(function (t) {
      var sm = new T.CanvasTexture(canvas(128, 64, function (x, W, H) { x.drawImage(t.image, 0, 0, W, H); })); sm.colorSpace = T.SRGBColorSpace; sm.wrapS = T.RepeatWrapping;
      var s = new T.Scene(), e = new T.Mesh(geo, new T.MeshBasicMaterial({ map: sm, side: T.BackSide, fog: false, depthWrite: false })); e.scale.setScalar(.02); s.add(e);
      var out = pm.fromScene(s, 0, .1, 100); sm.dispose(); e.material.dispose(); return out; }); pm.dispose();
    return { mesh: mesh, env: targets[0].texture, junk: junk, gly: gly, target: { dispose: function () { junk.forEach(function (t) { t.dispose(); }); targets.forEach(function (t) { t.dispose(); }); maps.forEach(function (t) { t.dispose(); }); bg.dispose(); band.material.dispose(); } }, stop: function () {}, maps: maps, envs: targets.map(function (t) { return t.texture; }), U: U, B: B };
  }

  /* ---------- Oberflächen ---------- */
  function rail(x, W, H) { /* gebürstetes Metall mit schmalem Lichtband, grün und bernstein */
    x.fillStyle = "#1a2522"; x.fillRect(0, 0, W, H); var r = rng(5), i; for (i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? "#00000030" : "#a8e0c812"; x.fillRect(r() * W, r() * H, 1 + r() * 3, 6 + r() * 22); }
    x.fillStyle = "#0a100e"; x.fillRect(0, 0, 40, H); x.fillStyle = "#38ff94"; x.fillRect(150, 0, 8, H); x.fillStyle = "#0c1412"; x.fillRect(166, 0, 5, H); x.fillStyle = "#0a100e"; x.fillRect(0, 0, W, 3); x.fillRect(0, 64, W, 3);
    x.fillStyle = "#ffb84a"; x.fillRect(176, 0, 6, 26);
  }
  function walk(x, W, H) { /* dunkle Gehwegplatten, jede vierte mit feiner Leiterbahn */
    x.fillStyle = "#26302c"; x.fillRect(0, 0, W, H); var r = rng(9), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { var v = 40 + r() * 14; x.fillStyle = "rgb(" + (v * .84 | 0) + "," + (v * 1.08 | 0) + "," + (v | 0) + ")"; x.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); if ((i * 3 + j) % 5 === 0) { x.strokeStyle = "#2f7a56"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(i * 64 + 6, j * 64 + 12); x.lineTo(i * 64 + 30, j * 64 + 12); x.lineTo(i * 64 + 44, j * 64 + 30); x.lineTo(i * 64 + 44, j * 64 + 56); x.stroke(); x.fillStyle = "#3a9a6a"; x.fillRect(i * 64 + 41, j * 64 + 53, 6, 6); } }
    for (i = 0; i < 1900; i++) { x.fillStyle = r() < .5 ? "#00080640" : "#b0e8cc12"; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2); }
  }
  /* Mittelinsel des Boulevards: Metallgitter mit Lichtkanten */
  function island(x, W, H) { x.fillStyle = "#141c1a"; x.fillRect(0, 0, W, H); x.fillStyle = "#24322d"; for (var i = 0; i < 16; i++) x.fillRect(W * .2, i * H / 16 + 1, W * .6, H / 16 - 3); x.fillStyle = "#c8f4d8"; x.fillRect(0, 0, W * .06, H); x.fillRect(W * .94, 0, W * .06, H); x.fillStyle = "#38ff94"; x.fillRect(W * .485, 0, W * .03, H); }

  /* Leuchtraster aus Bild 5: helle Platten zwischen dunklen Stegen, Rückgabe Farbe */
  var GLSL_PANEL = [
    "float ph1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
    "vec3 lightPanel(vec2 p,vec2 ce,float ln){vec2 g=p/ce,w=max(fwidth(g),vec2(1e-4));vec2 f=abs(fract(g)-.5);vec2 l=vec2(ln)/ce;vec2 m=clamp((.5-l*.5-f)/w+.5,0.,1.);vec2 av=1.-l;m=mix(m,av,smoothstep(.45,1.1,w));",
    " float k=m.x*m.y,id=ph1(floor(g)),big=ph1(floor(p/vec2(7.,3.6)));float c=.50+.62*(1.-dot(f,f)*2.6);",
    " return mix(vec3(.004,.050,.034),mix(vec3(.17,.62,.05),vec3(.50,.93,.12),.25+.75*big)*c*(.80+.30*id),k);}"].join("\n");
  var HALLU = { hall: { value: 1 } }, HALLY = 14.9 /* Deckenhöhe der Rasterhalle */;
  function extend(m, decl, code, uniforms, key) { /* eigener Zusatz hinter der Nässe-Rechnung des Asphalts */
    var old = m.onBeforeCompile, ok = m.customProgramCacheKey ? m.customProgramCacheKey.call(m) : "";
    m.onBeforeCompile = function (s, r) { if (old) old.call(m, s, r); Object.keys(uniforms).forEach(function (k) { s.uniforms[k] = uniforms[k]; }); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + decl).replace("rf=mix(sky,bounced,visible);", "rf=mix(sky,min(bounced,vec3(.13)),visible);").replace("#include <opaque_fragment>", "{" + code + "}\n#include <opaque_fragment>"); };
    m.customProgramCacheKey = function () { return key + ok; }; return m;
  }
  var ROADM = {};
  /* Tablet und schwache Geräte rechnen keine Bildschirmspiegelung. Dafür wirft die Straße hier berechnete Lichtreflexe:
     Schaufenster, Schriftzeichen und Fenster in der Stadt, Codezeilen auf den Brücken, Chromstreifen im Untergrund */
  function asphalt(m) {
    return extend(m, GLSL_PANEL, ["if(uRays==0){vec2 uu=vMapUv;vec3 px=dFdx(vWP),py=dFdy(vWP);vec3 Tn=px*dFdy(uu.x)-py*dFdx(uu.x);Tn/=max(length(Tn),1e-12);{vec3 rv=normalize(vWP-cameraPosition);if(dot(Tn,rv)<0.)Tn=-Tn;",
      "vec3 Rn=normalize(vec3(-Tn.z,0.,Tn.x));float sg=dot(Rn,px*dFdx(uu.x)+py*dFdy(uu.x))<0.?-1.:1.;vec2 nz=texture2D(ndRain,vWP.xz*.21).gb-.5;float a=dot(rv,Tn),b=dot(rv,Rn)+nz.x*.05,cy=abs(rv.y)+.002+abs(nz.y)*.012;",
      "float deep=step(vWP.y,-9.),high=smoothstep(12.,20.,vWP.y),W=mix(12.5,64.,high),x0=(uu.x-.5)*17.*sg;float q=(sign(b)*W-x0)/(abs(b)<.004?sign(b)*.004:b);float far=clamp(q/150.,0.,1.),al=(dot(Tn,px)*dFdx(uu.y)+dot(Tn,py)*dFdy(uu.y)<0.?-15.:15.)*uu.y+a*q,h=cy*q;",
      "float cell=floor(al/7.),id=ph1(vec2(cell,sign(b)*7.+31.)),id2=ph1(vec2(cell,sign(b)*3.+77.));vec3 tone=id<.45?vec3(.16,1.,.50):id<.7?vec3(.62,1.,.66):id<.86?vec3(.55,1.,.20):vec3(1.,.60,.18);",
      "float gx=abs(fract(al/7.)-.5),shop=smoothstep(.2,1.4,h)*smoothstep(4.6,2.6,h)*(.25+.75*id2)*smoothstep(.5,.30,gx)*(.55+.45*smoothstep(.08,.16,abs(fract(al/1.75)-.5))),neon=step(.52,id2)*smoothstep(.17,.09,gx)*smoothstep(5.,6.,h)*smoothstep(15.,12.,h)*1.5;",
      "vec2 wc=vec2(al/2.4,h/3.3);float lit=mix(step(.62,ph1(floor(wc)+sign(b)*9.))*step(.2,fract(wc.x))*step(.35,fract(wc.y)),.24,smoothstep(.35,1.4,fwidth(wc.x)+fwidth(wc.y)))*smoothstep(4.8,6.,h)*smoothstep(75.,30.,h);",
      "vec3 town=tone*(shop*.34+neon*.8)+vec3(.42,.82,.60)*lit*.34;",
      "float col=ph1(vec2(floor(al/5.),sign(b)*5.));vec3 code=vec3(.10,.85,.38)*step(.45,col)*smoothstep(95.,30.,h)*(.35+.5*texture2D(ndRain,vec2(al*.013,h*.02-ndWeather.x*.05)).r);",
      "float ch=texture2D(ndRain,vec2(al*.058,h*.022+sign(b)*.3)).r;vec3 chrome=vec3(.05,.42,.36)*smoothstep(.40,.62,ch)*.8+vec3(.55,.95,.84)*smoothstep(.60,.70,ch)*.55;chrome*=smoothstep(16.,6.,h)*step(vWP.x,391.);",
      "vec3 rf=mix(mix(town,code,high),chrome,deep)*smoothstep(1.,.45,far);float puddle=smoothstep(.36,.64,texture2D(ndRain,vWP.xz/49.).r),fre=pow(1.-clamp(-rv.y,0.,1.),4.),grit2=texture2D(ndRain,vWP.xz*.41).b;",
      "outgoingLight+=rf*(.05+.75*fre)*smoothstep(5.,24.,q)*mix(.30,1.,puddle)*(.62+.76*grit2)*(1.-.62*ndDry);}}"].join("\n"), {}, "nullAsphalt|");
  }
  function surfaces(S, tex, cv, mk) {
    /* Hallenboden: heller, polierter Terrazzo. Er spiegelt Decke und Lichtwand rechnerisch genau, auch ohne Bildschirmspiegelung */
    var floor = cv(512, 512, function (x) { x.fillStyle = "#43594a"; x.fillRect(0, 0, 512, 512); var r = rng(8), i; for (i = 0; i < 15000; i++) { x.fillStyle = ["#0a120e26", "#e8ffe81c", "#2c3c3440", "#a8c8b024"][i % 4]; x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } x.fillStyle = "#26322c"; for (i = 0; i < 512; i += 128) { x.fillRect(0, i, 512, 2.4); x.fillRect(i, 0, 2.4, 512); } x.fillStyle = "#ffc05a"; x.fillRect(12, 0, 6, 512); x.fillRect(494, 0, 6, 512); });
    var deck = cv(256, 512, function (x) { x.fillStyle = "#2a3632"; x.fillRect(0, 0, 256, 512); var r = rng(18), i, j; for (i = 0; i < 3000; i++) { x.fillStyle = r() < .5 ? "#00080626" : "#d0ffe814"; x.fillRect(r() * 256, r() * 512, 1 + r() * 2, 5 + r() * 22); } x.fillStyle = "#121a17"; for (i = 0; i < 512; i += 128) x.fillRect(0, i, 256, 4); x.fillStyle = "#4a5c54"; for (i = 10; i < 512; i += 128) for (j = 12; j < 256; j += 24) x.fillRect(j, i, 4, 4); x.fillStyle = "#ffb84a"; x.fillRect(5, 0, 8, 512); x.fillRect(243, 0, 8, 512); });
    var pipe = cv(256, 512, function (x) { x.fillStyle = "#33403b"; x.fillRect(0, 0, 256, 512); var r = rng(28), i; for (i = 0; i < 3600; i++) { x.fillStyle = r() < .5 ? "#00080626" : "#e0fff014"; x.fillRect(r() * 256, r() * 512, 2 + r() * 4, 1 + r() * 3); } x.fillStyle = "#18211d"; for (i = 0; i < 512; i += 64) x.fillRect(0, i, 256, 3); x.fillStyle = "#e8fff2"; x.fillRect(6, 0, 6, 512); x.fillRect(244, 0, 6, 512); x.fillStyle = "#ffb84a"; [96, 352].forEach(function (y) { x.beginPath(); x.moveTo(98, y + 40); x.lineTo(128, y); x.lineTo(158, y + 40); x.lineTo(146, y + 40); x.lineTo(128, y + 16); x.lineTo(110, y + 40); x.fill(); }); });
    var stat = cv(512, 512, function (x) { x.fillStyle = "#4c5a50"; x.fillRect(0, 0, 512, 512); var r = rng(38), i, j; for (j = 0; j < 8; j++) for (i = 0; i < 6; i++) { var v = 72 + r() * 22; x.fillStyle = "rgb(" + (v * .86 | 0) + "," + (v * 1.08 | 0) + "," + (v * .9 | 0) + ")"; x.fillRect(i * 85.3 + 1.5, j * 64 + 1.5, 82.4, 61); } for (i = 0; i < 6000; i++) { x.fillStyle = r() < .5 ? "#00080622" : "#e0ffe014"; x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2); } x.fillStyle = "#e8ffe8"; x.fillRect(14, 0, 8, 512); x.fillRect(490, 0, 8, 512); });
    S.tiles = mk(tex(floor, 1, 1), .5, 0, .72); S.metal = mk(tex(deck, 1, 1), .5, .35, .6); S.concrete = mk(tex(pipe, 1, 1), .7, 0, .6); S.bahn = mk(tex(stat, 1, 1), .5, 0, .72);
    extend(S.tiles, GLSL_PANEL + "\nuniform float hall;", [
      "vec3 rv=normalize(vWP-cameraPosition),rr=vec3(rv.x,abs(rv.y)+.0005,rv.z);vec2 wob=(texture2D(ndRain,vWP.xz*.23).gb-.5)*.011;rr.xz+=wob;",
      "float inHall=step(vWP.z,-60.)*step(vWP.x,-140.),top=mix(vWP.y+5.9," + HALLY.toFixed(1) + ",smoothstep(-96.,-112.,vWP.z));float q=(top-vWP.y)/rr.y;vec3 hp=vWP+rr*q;float hit=smoothstep(-158.,-164.,hp.x)*step(-460.,hp.x)*step(-147.,hp.z);",
      "float fre=.10+.90*pow(1.-clamp(-rv.y,0.,1.),4.);vec3 pc=lightPanel(hp.xz,vec2(1.55,1.55),.22)*hit*smoothstep(170.,60.,q);",
      /* Ableitungen stets außerhalb von Verzweigungen, sonst flimmern Tablet-Grafikchips */ "float qw=(-147.2-vWP.z)/min(rr.z,-.001);vec3 wp=vWP+rr*qw;vec3 pw=lightPanel(wp.xy,vec2(1.55,.62),.15)*smoothstep(-158.,-164.,wp.x)*step(-352.,wp.x)*smoothstep(190.,60.,qw);if(rr.z<-.001&&qw>0.&&wp.y<top)pc=pw;",
      "vec2 co=vWP.xz-vec2(-340.21,-47.25);float ca=dot(rr.xz,rr.xz),cb=dot(co,rr.xz),cq=(-cb+sqrt(max(cb*cb-ca*(dot(co,co)-10000.),0.)))/ca;vec3 cp=vWP+rr*cq;vec3 pr=lightPanel(vec2(atan(cp.x+340.21,-cp.z-47.25)*84.,cp.y),vec2(1.55,.62),.15)*smoothstep(190.,60.,cq);if(cp.x<-345.&&cp.z<-88.&&cp.y<top)pc=pr;",
      "outgoingLight+=pc*fre*.86*hall*inHall;"].join("\n"), HALLU, "nullHalle|");
    /* Station: die ovalen Leuchten ziehen als lange Lichtstreifen über den Steinboden */
    extend(S.bahn, "uniform float hall;", [
      "vec3 rv=normalize(vWP-cameraPosition),rr=vec3(rv.x,abs(rv.y)+.0005,rv.z);rr.xz+=(texture2D(ndRain,vWP.xz*.21).gb-.5)*.014;float fre=.09+.91*pow(1.-clamp(-rv.y,0.,1.),4.);vec3 sum=vec3(0.);",
      "for(int i=0;i<2;i++){float sgn=i==0?-1.:1.,zw=108.+sgn*9.1;float q=(zw-vWP.z)/(abs(rr.z)<.0005?.0005:rr.z);if(q>0.&&q<220.){vec3 h=vWP+rr*q;float y=h.y-vWP.y-5.3,u=(fract(h.x/6.+.5)-.5)*6.;float e=length(vec2(u/1.75,y/2.4));float w=clamp(q*.012,.02,.6);sum+=vec3(.80,1.,.68)*smoothstep(1.+w,1.-w,e)*smoothstep(220.,40.,q);}}",
      "float yc=(vWP.y+9.6-vWP.y)/rr.y;vec3 c=vWP+rr*yc;float rib=smoothstep(.35,.5,abs(fract(c.x/2.)-.5));sum+=vec3(.10,.30,.12)*(.6+.8*rib)*smoothstep(12.,5.,abs(c.z-108.))*smoothstep(160.,20.,yc);",
      "outgoingLight+=sum*fre*.95*hall*step(-250.,vWP.x)*smoothstep(8.9,6.8,abs(vWP.z-108.));"].join("\n"), HALLU, "nullStation|");
    ROADM.plate = mk(tex(deck, 1, 1), .45, .5, .6); ROADM.mk = mk;
  }
  /* Randstreifen: Gehweg neben der Brüstung, danach Kante bis zum Gelände */
  function verge(q, s) {
    var h = q.gap ? 0 : q.hw, w = q.gap ? .01 : q.wall, wide = q.gap ? .01 : q.hall ? .5 : q.tun || q.pit ? .4 : q.via ? .7 : q.slim > .1 ? lerp(5.4, 1.1, q.slim) : q.hwy > .1 ? 6.2 : 5.2;
    if (s > 0 && !q.gap && q.room < w + wide + .2) wide = Math.max(.35, q.room - w - .15);
    return [[s * (h - .05), -.015, 0], [s * w, -.03, 1], [s * (w + wide), -.03, 1 + wide * .32], [s * (w + wide + .1), q.gap ? -.04 : q.via ? -1.3 : q.pit || q.tun || q.hall ? -.6 : -2.4, 2 + wide * .32]];
  }

  /* ================= Stadtboden, Straßenlichter, Abbruchkante ================= */
  var GRID = 84; /* Abstand der Querstraßen */
  function ground(c) {
    var k = c.k, N = k.N, i, j, q, pos = [], idx = [], nor = [];
    var pits = []; for (i = 0; i < N; i++) { q = k.P[i]; if (q.pit || q.tun && q.p.y > CITY - 9.4 && q.p.x > 450 && q.p.z > 60) pits.push([q.p.x, q.p.z, q.wall + 7.4]); }
    function pit(x, z) { for (var n = 0; n < pits.length; n++) { var o = pits[n], dx = o[0] - x, dz = o[1] - z; if (dx * dx + dz * dz < o[2] * o[2]) return true; } return false; }
    function cell(x0, z0, x1, z1, y) { var o = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1); idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    /* grob 60 m, an den Rampen 6 m */
    var fx0 = 450, fx1 = 690, fz0 = 60, fz1 = 300;
    for (var x = -1650; x < 1650; x += 60) for (var z = -180; z < 1500; z += 60) {
      if (x + 60 > fx0 && x < fx1 && z + 60 > fz0 && z < fz1) { for (var a = x; a < x + 60; a += 6) for (var b = z; b < z + 60; b += 6) if (!pit(a + 3, b + 3)) cell(a, b, a + 6, b + 6, CITY); continue; }
      if (z < -100) { /* an der Abbruchkante entlang schneiden */ for (a = x; a < x + 60; a += 15) { var o = pos.length / 3, za = rim(a), zb = rim(a + 15); pos.push(a, CITY, za, a + 15, CITY, zb, a, CITY, -120, a + 15, CITY, -120); if (z === -180) idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); if (z === -120) cell(a, -120, a + 15, -60, CITY); } continue; }
      cell(x, z, x + 60, z + 60, CITY);
    }
    for (x = -1650; x < 1650; x += 150) for (z = -1650; z < -100; z += 150) cell(x, z, x + 150, z + 150, DEEP);
    for (i = 0; i < pos.length; i += 3) nor.push(0, 1, 0);
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    var GU = { gT: { value: 0 }, gK: { value: 1 }, gCode: { value: 0 }, gl: { value: c.sky.gly } }, m = new T.MeshStandardMaterial({ color: 0x1b2421, roughness: .42, metalness: .1, envMapIntensity: .5 });
    m.onBeforeCompile = function (s) {
      Object.keys(GU).forEach(function (k) { s.uniforms[k] = GU[k]; }); s.vertexShader = "varying vec3 gW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ngW=position;");
      s.fragmentShader = "varying vec3 gW;uniform float gT,gK,gCode;uniform sampler2D gl;\n" + GLSL_RAIN + "\n" + s.fragmentShader.replace("#include <color_fragment>", ["#include <color_fragment>", "vec3 gE=vec3(0.);{",
        " vec2 p=gW.xz;float P=" + GRID.toFixed(1) + ";vec2 c=(fract(p/P+.5)-.5)*P,w=max(fwidth(p),vec2(.01));float wd=max(w.x,w.y);",
        // Straßen in beide Richtungen: Belag, Laternenpunkte, ziehende Lichter
        " for(int i=0;i<2;i++){float d=i==0?c.x:c.y,l=i==0?p.y:p.x,id=floor((i==0?p.x:p.y)/P+.5);float amb=gh(vec2(id*3.1,float(i)*7.+2.));float road=smoothstep(8.6+wd,8.-wd,abs(d));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.030,.028),road);",
        "  vec3 hue=amb<.34?vec3(1.,.60,.20):amb<.8?vec3(.34,1.,.62):vec3(.62,1.,.9);hue=mix(hue,vec3(.10,1.,.36),gCode);",
        "  float cl=1.+.9*step(id,.5)*step(-.5,id);float sp=14.,f=(fract(l/sp)-.5)*sp,r=length(vec2(max(abs(abs(d)-8.4),0.),f));float far=smoothstep(1.2,7.,wd);",
        "  gE+=hue*cl*(mix(smoothstep(1.1+wd*1.4,.0,r)*2.6,.30*smoothstep(10.+wd*2.,3.,abs(d)),far)+.16*exp(-r*r*.03)+.06*road);",
        "  for(int s=0;s<2;s++){float sg=s==0?-1.:1.,u=l*sg+gT*(17.+5.*amb),ln=20.,ci=floor(u/ln),on=step(.45,gh(vec2(ci,id*5.+float(s)*3.+float(i)*11.))),e=length(vec2((d-sg*3.4)*1.1,(fract(u/ln)-.5)*ln*.36));gE+=mix(s==0?vec3(1.,.93,.78):vec3(1.,.16,.07),vec3(.3,1.,.5),gCode)*on*mix(smoothstep(1.+wd,.1,e)*2.2,.10*road,far);}}",
        " if(gCode>.01&&wd<2.){vec2 q=codeRain(gl,vec2(p.x,p.y),2.6,5.,gT*1.3,.5);gE+=vec3(.05,.9,.32)*q.x*.34*gCode;}",
        " gE*=gK;}"].join("\n")).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;"); };
    m.customProgramCacheKey = function () { return "nullBoden"; };
    var mesh = c.add(g, m); mesh.name = "Stadtboden";
    c.ticks.push(function (t) { GU.gT.value = t; c.sky.U.t.value = t; });
    function hgt(x, z) { return z < rim(x) ? DEEP : CITY; }
    hgt.U = GU; hgt.pit = pit; return hgt;
  }

  /* ================= Fassaden: Fenster, Zeichen und Leuchtplatten entstehen im Shader =================
     Jede Wand ist eine einzige Fläche. fuv = Meter an der Fassade, kind = [Bauart, Zufallswert, Leuchtfarbe, –].
     1 Zellenturm mit Tausenden kleinen Fenstern · 2 Lichtbänder · 3 Codeturm · 4 dunkles Glas · 5 Betonriegel · 6 Metallrippen · 7 Leuchtraster · 8 Betonplatten · 0 glatt */
  var CELL = [1, 1.6, 4.8, 3.2, 1.8, 3.4, 2.4, 1.55, 3];
  var HUE = [0x38ff94, 0x7dffd0, 0xd8ffe4, 0xffb04a, 0x40f0ff, 0xb8ff60];
  function facadeMaterial(gly) {
    var U = { fWin: { value: 1 }, fRat: { value: .4 }, fGlass: { value: new T.Color() }, fSunC: { value: new T.Color() }, fSunD: { value: new T.Vector3(0, 1, 0) }, fStreet: { value: 1 }, fCode: { value: 0 }, fSig: { value: 1 }, fT: { value: 0 }, hall: HALLU.hall, gl: { value: gly }, fA: { value: KIT.relief("beton").packed() } };
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .9 });
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = "attribute vec4 kind;attribute vec2 fuv;varying vec4 vK;varying vec2 vM;varying vec3 vNo,vPW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vK=kind;vM=fuv;vNo=normal;vPW=position;");
      s.fragmentShader = ["uniform sampler2D fA,gl;uniform float fWin,fRat,fStreet,fCode,fSig,fT,hall;uniform vec3 fGlass,fSunC,fSunD;varying vec4 vK;varying vec2 vM;varying vec3 vNo,vPW;", GLSL_RAIN, GLSL_PANEL,
        "vec3 fHue(float h){return h<.5?vec3(.05,1.,.32):h<1.5?vec3(.20,1.,.68):h<2.5?vec3(.68,1.,.82):h<3.5?vec3(1.,.50,.10):h<4.5?vec3(.06,.90,1.):vec3(.50,1.,.14);}",
        "float fLit(vec2 c,float s,float r,float b){float f=gh(vec2(c.y*1.7+s*91.,s*37.));r=mix(r,clamp(r*2.*step(.34,f)*(.6+f),0.,.97),b);return step(1.-r,gh(c+s*vec2(311.,173.)))*(.30+.70*gh(c.yx+s*77.));}"].join("\n") + "\n" + s.fragmentShader.replace("#include <color_fragment>", [
        "#include <color_fragment>",
        "vec3 fEm=vec3(0.);float fR=.7,fM=0.;vec2 fN=vec2(0.);{",
        " float ty=floor(vK.x+.5),sd=floor(vK.y*10000.+.5)*.0001;vec2 dM=max(fwidth(vM),vec2(1e-4));vec3 hue=fHue(vK.z);bool ft=abs(vNo.y)>.7;",
        " vec3 re=texture2D(fA,(ft?vPW.xz:vM)*.2).rgb;fR=re.b*.9;fN=(re.rg*2.-1.)*(1.-smoothstep(.05,.30,max(dM.x,dM.y)));",
        " if(ty>.5&&ty<5.5){",
        "  vec2 ce=vec2(1.6,2.7),wi=vec2(.56,.46);float ra=1.35,ba=.25;",
        "  if(ty>4.5){ce=vec2(3.4,3.4);wi=vec2(.38,.34);ra=.75;}else if(ty>3.5){ce=vec2(1.8,3.5);wi=vec2(.92,.88);ra=.42;ba=.7;}else if(ty>1.5&&ty<2.5){ce=vec2(4.8,3.4);wi=vec2(.97,.36);ra=1.5;ba=.8;}",
        "  float cf=ty>2.5&&ty<3.5?1.:smoothstep(0.,.22,fCode*1.25-gh(vec2(sd*41.,7.))*.92-.08);",
        "  vec3 win=vec3(0.);float mk=0.,li=0.;",
        "  if(cf<.995||ty>3.5){",
        "   vec2 g=vM/ce,fw=dM/ce;vec2 L=max(log2(fw*1.35),0.),l0=floor(L),lf=smoothstep(.2,.9,L-l0),s0=exp2(l0);vec2 ca=floor(g/s0),cb=floor(g/(s0*2.));float r=fRat*ra;",
        // Technikgeschosse und senkrechte Fugen gliedern die Türme in Blöcke
        "   float fl=floor(g.y),per=11.+floor(gh(vec2(sd*17.,2.))*9.),gap=1.;if(ty<1.5){gap=smoothstep(1.4,1.9,mod(g.y+.5,per))*(1.-.85*step(fract(g.x/(7.+floor(sd*5.))),.13));gap=mix(gap,.82,smoothstep(.6,2.,fw.y));}",
        "   li=mix(mix(fLit(ca,sd,r,ba),fLit(vec2(cb.x,ca.y),sd,r,ba),lf.x),mix(fLit(vec2(ca.x,cb.y),sd,r,ba),fLit(cb,sd,r,ba),lf.x),lf.y)*gap;",
        "   vec2 f=abs(fract(g)-.5),m2=clamp((wi*.5-f)/fw+.5,0.,1.);m2=mix(m2,wi,smoothstep(.35,.9,fw));mk=m2.x*m2.y;",
        "   float w=gh(floor(g/max(s0,vec2(1.)))*.7+sd*53.);vec3 warm=mix(vec3(.45,1.,.62),vec3(1.,.62,.24),fSig);vec3 wc=w<.60?vec3(.34,1.,.60):w<.80?vec3(.74,1.,.86):w<.90?warm:hue;",
        "   float near=1.-smoothstep(.03,.14,fw.y);vec2 wu=clamp((fract(g)-.5)/wi+.5,0.,1.);float id=gh(floor(g)+sd*17.);float blind=step(1.-id*.75,wu.y)*step(.5,id);float bar=ty>3.5||ty>1.5&&ty<2.5?smoothstep(.02+fw.x,.0,abs(fract(wu.x*3.+.5)-.5)*.33):0.;",
        "   float inside=mix(1.,(.5+.6*wu.y)*(1.-.45*blind)*(.8+.36*gh(floor(vec2(wu.x*6.,wu.y*4.))+floor(g)*3.))*(1.-.9*bar),near);",
        "   diffuseColor.rgb*=.84+.22*step(.5,fract(g.y*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.085,.075),mk*(1.-li*.8));",
        "   fR=mix(fR,.08+.10*id,mk);fM=mk*.86;fN*=1.-mk;fN+=(vec2(gh(floor(g)+3.),gh(floor(g)+8.))-.5)*.05*mk;vec2 ed=(wi*.5-f)*ce;fN-=sign(fract(g)-.5)*smoothstep(.16,.02,abs(ed-.05))*step(-.12,min(ed.x,ed.y))*near*.8;",
        "   win=wc*li*mk*inside*fWin*1.12;",
        "   vec3 vw=normalize(vPW-cameraPosition);float fr=pow(1.-abs(dot(vw,vNo)),2.);vec3 rf=reflect(vw,vNo);win+=mk*(1.-li)*fGlass*(.03+.30*fr)*(1.-.55*smoothstep(-.1,.5,rf.y));",
        "   float sg=max(dot(normalize(rf*vec3(1.,.4,1.)),fSunD),0.);win+=fSunC*mk*(pow(sg,7.)*.8+pow(max(dot(vNo,fSunD),0.),3.)*.12);",
        "  }",
        "  vec3 cod=vec3(0.);",
        "  if(cf>.005){float big=1.5+1.5*gh(vec2(sd*13.,4.));vec2 a=codeRain(gl,vM,big,sd,fT,.80),b=codeRain(gl,vM+17.,big*.46,sd+.31,fT*1.4,.62);cod=vec3(.05,.95,.30)*(a.x*1.15+b.x*.42)+vec3(.55,1.,.70)*(a.y*1.7+b.y*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.028,.020),cf);fR=mix(fR,.35,cf);}",
        "  fEm+=mix(win,cod*(ty>2.5&&ty<3.5?.55+.45*fWin:fWin),cf);",
        "  fEm+=(hue*.10+vec3(.02,.05,.03))*exp(-max(vM.y,0.)*.085)*fStreet;",
        " }else if(ty>5.5&&ty<6.5){float rb=fract(vM.x/.6),e=smoothstep(.0,.12,rb)*smoothstep(1.,.88,rb),nr=1.-smoothstep(.12,.4,dM.x);fM=.72;fR=.34+.2*re.b;fN+=vec2((smoothstep(.12,.0,rb)-smoothstep(.88,1.,rb))*1.1,0.)*nr;diffuseColor.rgb*=.75+.3*e;float pl=step(.93,fract(vM.y/3.2));diffuseColor.rgb*=1.-.45*pl;vec2 lc=floor(vM/vec2(.6,.8));fEm+=hue*step(.982,gh(lc+sd*31.))*smoothstep(.32,.1,length((fract(vM/vec2(.6,.8))-.5)*vec2(.6,.8)))*1.6*fStreet*nr;}",
        " else if(ty>6.5&&ty<7.5){vec3 p=ft?lightPanel(vPW.xz,vec2(1.55,1.55),.22):lightPanel(vM,vec2(1.55,.62),.15);fEm+=p*hall*.98;diffuseColor.rgb=vec3(.02);fR=.4;}",
        " else if(ty>7.5){vec2 j=abs(fract(vM/vec2(3.,2.4))-.5);float e=max(smoothstep(.485,.5,j.x),smoothstep(.48,.5,j.y));diffuseColor.rgb*=(.7+.5*gh(floor(vM/vec2(3.,2.4))+sd*9.))*(1.-.6*e);fEm+=hue*.05*exp(-max(vM.y,0.)*.25)*fStreet;}",
        "}"].join("\n")).replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(fR,.05,1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=fM;").replace("#include <normal_fragment_maps>", "{vec3 nw=normalize(vNo);vec3 tb=abs(nw.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);vec3 tt=normalize(cross(tb,nw));vec3 bb=cross(nw,tt);normal=normalize(normal+mat3(viewMatrix)*(tt*fN.x+bb*fN.y));}").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=fEm;");
    };
    m.customProgramCacheKey = function () { return "nullFassade"; }; m.userData.U = U; return m;
  }

  /* ---------- Sammler für Bauten ---------- */
  function Town() { this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.f = []; }
  Town.prototype.quad = function (A, B, C, D, color, b, kind, uv) {
    var ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, q = rgb(color), i = this.p.length / 3, k = kind || [0, 0, 0], w = uv || [0, 0, 1, 1]; b = b == null ? 1 : b;
    this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]);
    for (var e = 0; e < 4; e++) { this.n.push(nx / l, ny / l, nz / l); this.c.push(q.r * b, q.g * b, q.b * b); this.k.push(k[0], k[1], k[2], 0); }
    this.u.push(w[0], w[1], w[2], w[1], w[2], w[3], w[0], w[3]); this.f.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  /* Quader im Hauskoordinatensystem: x längs der Fassade, z zur Straße. base = Höhe des Fußes über Straßenniveau */
  Town.prototype.box = function (F, x, y, z, w, h, d, color, kind, b, opt) {
    var l = x - w / 2, r = x + w / 2, k = z - d, self = this, t = kind ? kind[0] : 0, c = CELL[t], v0 = (opt && opt.base || 0) + y; b = b == null ? 1 : b;
    function wall(f, len, s) { var n = t ? Math.max(1, Math.round(len / c)) * c : len, o = t ? Math.floor((kind[1] * 97 + s * 13) % 61) * c : 0; self.quad(f(0, y), f(len, y), f(len, y + h), f(0, y + h), color, b, kind, [o, v0, o + n, v0 + h]); }
    wall(function (a, y) { return F(l + a, y, z); }, w, 0); wall(function (a, y) { return F(r, y, z - a); }, d, 1); wall(function (a, y) { return F(l, y, k + a); }, d, 2); if (!(opt && opt.open)) wall(function (a, y) { return F(r - a, y, k); }, w, 3);
    this.quad(F(l, y + h, z), F(r, y + h, z), F(r, y + h, k), F(l, y + h, k), opt && opt.roof || color, b * .8); if (opt && opt.floor) this.quad(F(l, y, k), F(r, y, k), F(r, y, z), F(l, y, z), color, b * .7);
  };
  Town.prototype.drum = function (F, x, y, z, r0, r1, h, n, color, kind, b, base) { for (var i = 0; i < n; i++) { var p = PI2 * i / n, q = PI2 * (i + 1) / n, c = PI2 * r0 / n; this.quad(F(x + r0 * Math.sin(p), y, z + r0 * Math.cos(p)), F(x + r0 * Math.sin(q), y, z + r0 * Math.cos(q)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), color, b, kind, [i * c, (base || 0) + y, (i + 1) * c, (base || 0) + y + h]); if (r1 > .05) this.quad(F(x, y + h, z), F(x + r1 * Math.sin(p), y + h, z + r1 * Math.cos(p)), F(x + r1 * Math.sin(q), y + h, z + r1 * Math.cos(q)), F(x, y + h, z), color, b); } };
  Town.prototype.mesh = function (mat) { if (!this.f.length) return null; var g = new T.BufferGeometry(), a = this; [["position", a.p, 3], ["normal", a.n, 3], ["color", a.c, 3], ["kind", a.k, 4], ["fuv", a.u, 2]].forEach(function (q) { g.setAttribute(q[0], new T.Float32BufferAttribute(q[1], q[2])); }); g.setIndex(a.f); g.computeBoundingSphere(); return new T.Mesh(g, mat); };

  /* ---------- Bilderbogen: 12 Läden, 8 senkrechte Schilder, 12 Werbetafeln (alles erfundene Namen) ---------- */
  var SHOPS = [["BYTE BAR", "#38ff94", "OFFEN BIS NEUSTART"], ["NUDELWERK 0", "#ffb04a", "SUPPE · DAMPF · STROM"], ["KLINIK 9", "#7dffd0", "AUGEN · OHREN · LINSEN"], ["ERSATZTEILE", "#b8ff60", "MENSCH UND MASCHINE"], ["NACHTSCHICHT", "#ffb04a", "KAFFEE IN LITERN"], ["LESESAAL", "#d8ffe4", "PAPIER, ECHT"], ["SYNTHWAREN", "#38ff94", "FAST WIE FRÜHER"], ["PFANDLEIHE", "#7dffd0", "ZEIT GEGEN GELD"], ["TELEFONIE", "#b8ff60", "LEITUNG 1 BIS 64"], ["SCHLAFKAPSEL", "#40f0ff", "STUNDENWEISE"], ["REGENMÄNTEL", "#38ff94", "HEUTE AUSVERKAUFT"], ["ARCHIV", "#d8ffe4", "BITTE NICHT FRAGEN"]];
  var ADS = [["WACH.", "Der Kaffee, der bleibt", 0], ["ECHT?", "Nichts ist sicher", 1], ["LINIE NULL", "Fährt immer. Hält nie.", 2], ["GRÜNSTROM", "Du leuchtest mit", 3], ["SYNTHA", "Essen ohne Essen", 4], ["OPTIK 64", "Sieh genauer hin", 5], ["NULLSTADT", "Alles ist verbunden", 6], ["KALTLICHT", "Seit gestern", 7], ["TRAUMWERK", "Schlaf nach Maß", 8], ["RADIO GRÜN", "Rauschen auf 88.0", 9], ["MODUL 7", "Passt. Meistens.", 10], ["REGEN AG", "Wir liefern", 11]];
  var T_SHOP = [], T_UP = [], T_AD = [], ti;
  for (ti = 0; ti < 12; ti++) T_SHOP.push([ti % 4 * 512, (ti >> 2) * 256, 512, 256]); for (ti = 0; ti < 8; ti++) T_UP.push([ti * 256, 768, 256, 512]); for (ti = 0; ti < 12; ti++) T_AD.push([ti % 4 * 512, 1280 + (ti >> 2) * 256, 512, 256]);
  function signSheet(cv, gly) {
    return cv(2048, 2048, function (x) {
      var r = rng(77), i, j; x.fillStyle = "#000"; x.fillRect(0, 0, 2048, 2048); x.textAlign = "center"; x.textBaseline = "middle"; var src = gly.image;
      function neon(s, px, py, size, col, max, font) { x.font = (font || "900 ") + size + "px Hud, 'Arial Black', sans-serif"; x.shadowColor = col; x.shadowBlur = size * .42; x.fillStyle = col; x.fillText(s, px, py, max); x.fillText(s, px, py, max); x.shadowBlur = 0; x.fillStyle = "#ffffff"; x.globalAlpha = .5; x.fillText(s, px, py, max); x.globalAlpha = 1; }
      function tinted(col) { var t = canvas(512, 512, function (y) { y.drawImage(src, 0, 0); y.globalCompositeOperation = "multiply"; y.fillStyle = col; y.fillRect(0, 0, 512, 512); }); return t; }
      var inks = ["#38ff94", "#b8ffd0", "#7dffd0"].map(tinted);
      function sign(n, px, py, s, k) { x.globalCompositeOperation = "lighter"; x.drawImage(inks[k || 0], (n % 8) * 64, (n >> 3) * 64, 64, 64, px, py, s, s); x.globalCompositeOperation = "source-over"; }
      SHOPS.forEach(function (q, n) { var a = T_SHOP[n][0], b = T_SHOP[n][1]; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip();
        x.fillStyle = "#07100d"; x.fillRect(a, b, 512, 256); var warm = q[1] === "#ffb04a", g = x.createLinearGradient(0, b + 86, 0, b + 250); g.addColorStop(0, warm ? "#ffd89a" : "#c8ffd8"); g.addColorStop(.55, warm ? "#8a6a34" : "#3a9a6a"); g.addColorStop(1, "#06140f"); x.fillStyle = g; x.fillRect(a + 14, b + 92, 330, 152); x.fillRect(a + 376, b + 92, 120, 164);
        for (i = 0; i < 40; i++) { x.fillStyle = [q[1], "#eaffea", "#123a2a", "#0a1c16", "#7dffd0", "#0c1612"][i % 6]; x.globalAlpha = .72; var w = 6 + r() * 26, h = 8 + r() * 46; x.fillRect(a + 18 + r() * 300, b + 242 - h - (i % 3) * 38, w, h); } x.globalAlpha = 1;
        x.fillStyle = "#04100b"; for (i = 0; i < 3; i++) { var px = a + 60 + i * 96 + r() * 30; x.beginPath(); x.arc(px, b + 166, 11, 0, 7); x.fill(); x.fillRect(px - 14, b + 176, 28, 72); }
        x.fillStyle = "#050b09"; [10, 92, 176, 260, 342, 372, 434, 494].forEach(function (p) { x.fillRect(a + p, b + 88, 6, 168); }); x.fillRect(a, b + 84, 512, 8); for (i = 0; i < 9; i++) sign(16 + Math.floor(r() * 48), a + 20 + i * 14, b + 12, 14, i % 3);
        x.strokeStyle = q[1]; x.lineWidth = 4; x.strokeRect(a + 10, b + 8, 492, 70); neon(q[0], a + 256, b + 36, 46, q[1], 440); x.fillStyle = "#e8fff0"; x.font = "700 16px Hud, Arial, sans-serif"; x.fillText(q[2], a + 256, b + 66, 420); x.restore(); });
      /* senkrechte Schilder nur aus erfundenen Zeichen, wie auf der Vorlage */
      T_UP.forEach(function (t, n) { var a = t[0], b = t[1], col = ["#38ff94", "#7dffd0", "#38ff94", "#d8ffe4", "#ffb04a", "#38ff94", "#40f0ff", "#b8ff60"][n]; x.fillStyle = "#050d0a"; x.fillRect(a, b, 256, 512); x.shadowColor = col; x.shadowBlur = 24; x.strokeStyle = col; x.lineWidth = 7; x.strokeRect(a + 18, b + 18, 220, 476); x.shadowBlur = 0; var im = tinted(col); x.globalCompositeOperation = "lighter"; for (i = 0; i < 3; i++) { var g = 16 + (n * 11 + i * 17) % 48; for (j = 0; j < 2; j++) { x.filter = j ? "none" : "blur(9px)"; x.drawImage(im, (g % 8) * 64, (g >> 3) * 64, 64, 64, a + 54, b + 34 + i * 150, 148, 148); } } x.filter = "none"; x.globalCompositeOperation = "source-over"; });
      ADS.forEach(function (q, n) { var a = T_AD[n][0], b = T_AD[n][1], k = q[2]; x.save(); x.beginPath(); x.rect(a, b, 512, 256); x.clip(); var pal = [["#2a1c08", "#c88a34"], ["#02140c", "#0c7a48"], ["#04201c", "#1a8a78"], ["#0a2408", "#5aa82a"], ["#08201a", "#48b890"], ["#021410", "#0e6a58"], ["#010c06", "#0a5a2c"], ["#10201c", "#a8d8c0"], ["#061a1c", "#2a8a94"], ["#041808", "#2a9a3c"], ["#1c1406", "#a87424"], ["#04161c", "#2a6a80"]][k], g = x.createLinearGradient(a, b, a + 200, b + 256); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(a, b, 512, 256);
        if (k % 3 === 0) { for (i = 0; i < 6; i++) { x.strokeStyle = "#eaffe8"; x.globalAlpha = .16 + i * .1; x.lineWidth = 5; x.beginPath(); x.arc(a + 410, b + 128, 18 + i * 17, 0, 7); x.stroke(); } x.globalAlpha = 1; }
        if (k % 3 === 1) for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) sign(16 + Math.floor(r() * 48), a + 300 + i * 23, b + 14 + j * 26, 22, (i + j) % 3);
        if (k % 3 === 2) { x.strokeStyle = "#d8ffe4"; x.lineWidth = 4; x.globalAlpha = .7; for (j = 0; j < 7; j++) { x.beginPath(); x.moveTo(a + 290, b + 36 + j * 30); x.lineTo(a + 330 + j * 14, b + 36 + j * 30); x.lineTo(a + 360 + j * 14, b + 60 + j * 22); x.lineTo(a + 512, b + 60 + j * 22); x.stroke(); } x.globalAlpha = 1; }
        x.fillStyle = "#00080450"; x.fillRect(a, b + 62, 380, 130); x.textAlign = "left"; x.font = "900 68px Hud, 'Arial Black', sans-serif"; x.fillStyle = "#f4fff4"; x.fillText(q[0], a + 22, b + 112, 400); x.font = "700 30px Hud, Arial, sans-serif"; x.fillStyle = "#ffd890"; x.fillText(q[1], a + 24, b + 166, 380); x.textAlign = "center"; x.strokeStyle = "#d8ffe4b0"; x.lineWidth = 5; x.strokeRect(a + 5, b + 5, 502, 246); x.restore(); });
      x.fillStyle = "#fff"; x.fillRect(2039, 2039, 9, 9);
    });
  }

  /* ---------- Chrom: Spiegelbänder aus der Blickrichtung, dazu ein Geflecht mit runden Löchern ---------- */
  var GLSL_CHROME = [
    "vec3 chrome(vec3 n,vec3 v,vec3 w,float t){vec3 r=reflect(v,n);float a=r.y+.13*sin(r.x*4.+w.x*.06+t*.3)+.10*sin(r.z*5.+w.z*.07);",
    " float hi=smoothstep(.10,.34,a)*smoothstep(.98,.55,a),lo=smoothstep(-.78,-.56,a)*smoothstep(-.18,-.40,a),fr=pow(1.-abs(dot(n,v)),3.);",
    " vec3 c=vec3(.0,.010,.013)+vec3(.02,.36,.41)*hi+vec3(.80,1.,1.)*pow(hi,5.)*1.35+vec3(.01,.20,.23)*lo+vec3(.06,.52,.54)*fr*.55;",
    " c+=vec3(.02,.85,.24)*pow(max(-r.y,0.),5.)*.30;return c;}"].join("\n");
  function webTexture() {
    var S = MOB ? 256 : 512, M = S - 1, n = S * S, CN = 7, r = rng(61), P = [], i, H = new Float32Array(n), E = new Float32Array(n); for (i = 0; i < CN * CN; i++) P.push([.5 + (r() - .5) * .92, .5 + (r() - .5) * .92, .75 + r() * .5]);
    for (i = 0; i < n; i++) { var x = (i % S) / S * CN, y = Math.floor(i / S) / S * CN; x += .22 * Math.sin(y / CN * PI2 * 2 + 1) + .1 * Math.sin(y / CN * PI2 * 5); y += .2 * Math.sin(x / CN * PI2 * 2); var ix = Math.floor(x), iy = Math.floor(y), a = 1e9, bx = 0, by = 0, ci = 0, cj = 0, u, v, q, dx, dy, d;
      for (v = -1; v <= 1; v++) for (u = -1; u <= 1; u++) { q = P[((ix + u) % CN + CN) % CN + (((iy + v) % CN + CN) % CN) * CN]; dx = ix + u + q[0] - x; dy = iy + v + q[1] - y; d = dx * dx + dy * dy; if (d < a) { a = d; bx = dx; by = dy; ci = u; cj = v; } }
      var sum = 0; for (v = -2; v <= 2; v++) for (u = -2; u <= 2; u++) { if (!u && !v) continue; q = P[((ix + ci + u) % CN + CN) % CN + (((iy + cj + v) % CN + CN) % CN) * CN]; dx = ix + ci + u + q[0] - x; dy = iy + cj + v + q[1] - y; var ex = dx - bx, ey = dy - by, l = Math.hypot(ex, ey) || 1; d = ((dx + bx) * ex + (dy + by) * ey) * .5 / l; sum += Math.exp(-d * 11); }
      E[i] = -Math.log(sum) / 11; }
    for (i = 0; i < n; i++) { var w = .235, e = clamp((E[i] + .06) / w, 0, 1.6); H[i] = e < 1 ? Math.sqrt(1 - e * e) : 0; }
    var t = new T.CanvasTexture(canvas(S, S, function (c) { var im = c.createImageData(S, S); if (!im.data || im.data.length !== n * 4) return; var k = S / CN * .235; for (i = 0; i < n; i++) { var x = i % S, y = Math.floor(i / S), dx = (H[y * S + (x - 1 & M)] - H[y * S + (x + 1 & M)]) * k * .5, dy = (H[(y - 1 & M) * S + x] - H[(y + 1 & M) * S + x]) * k * .5, l = Math.sqrt(1 + dx * dx + dy * dy); im.data[i * 4] = 128 + dx / l * 127; im.data[i * 4 + 1] = 128 + dy / l * 127; im.data[i * 4 + 2] = clamp((E[i] + .06) / .47, 0, 1) * 255; im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); }));
    t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = ""; t.flipY = false; t.anisotropy = 4; return t;
  }

  /* ================= Aufbau der Kulisse ================= */
  function scenery(c) {
    var k = c.k, P = k.P, N = k.N, hgt = c.hgt, R = rng(4711), i, j, s, q, n, cv = c.cv, cuts = c.cuts, G0 = CITY;
    function V(v) { return k.at(v); }
    function span(a, b) { return ((V(b) - V(a)) % N + N) % N; }
    function P_(i) { return P[((i % N) + N) % N]; }
    var gly = c.sky.gly, cityM = facadeMaterial(gly), FU = cityM.userData.U, plainM = new T.MeshLambertMaterial({ vertexColors: true });
    var sheet = c.tex(signSheet(cv, gly), 1, 1), glowM = new T.MeshBasicMaterial({ map: sheet, vertexColors: true, side: T.DoubleSide }), dim = []; sheet.anisotropy = 8;
    var TU = { t: { value: 0 }, k: { value: 1 }, code: { value: 0 }, gl: { value: gly } }; /* gemeinsame Uhr und Helligkeit der Zeichenfälle */
    var BX = new T.BoxGeometry(1, 1, 1), BK = !!c.back, DR = BK ? 1 : -1; /* Rückwärts zeigen Schilder zur anderen Seite */
    /* freier Platz: kein Fahrbahnrand, keine Abkürzung näher als r. Über dem Untergrund darf gebaut werden */
    function clear(x, z, r, own) {
      for (var i = 0; i < N; i += 2) { var q = P[i]; if (q.tun) continue; var dx = q.p.x - x, dz = q.p.z - z, w = q.wall + r; if (dx * dx + dz * dz < w * w) return false; }
      for (var a = 0; a < cuts.length; a++) for (i = 0; i <= cuts[a].N; i += 2) { q = cuts[a].P[i].p; if (q.y < -2) continue; dx = q.x - x; dz = q.z - z; w = 7.8 + (own === a ? Math.min(r, .6) : r); if (dx * dx + dz * dz < w * w) return false; }
      return true;
    }
    function rib(i0, i1, fn, mat, vs) { /* Band entlang der Strecke: fn → [[Abstand, absolute Höhe, u], …] */
      var pos = [], uv = [], idx = [], m = 0; for (var i = i0; i <= i1; i++) { var q = P_(i), a = fn(q, i); m = a.length; a.forEach(function (e) { pos.push(q.p.x + q.r.x * e[0], e[1], q.p.z + q.r.z * e[0]); uv.push(e[2], e.length > 3 ? e[3] : i * k.dl / (vs || 8)); }); }
      for (i = 0; i < i1 - i0; i++) for (var j = 0; j + 1 < m; j++) { var o = i * m + j; idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); } return c.add(c.geo(pos, uv, idx), mat);
    }
    function own() { return { b: new Town(), g: new KIT.Glow() }; }
    function done(o, name, cast) { var a = o.b.mesh(cityM), b = o.g.mesh(glowM); if (a) { a.name = name; a.userData.cast = cast !== false; c.group.add(a); } if (b) { b.name = name + " Licht"; c.group.add(b); } }
    var chunks = Object.create(null), taken = [];
    function chunk(x, z) { var id = Math.floor(x / 340) + ":" + Math.floor(z / 340); return chunks[id] || (chunks[id] = own()); }
    function place(x, z, r, gap) { for (var i = 0; i < taken.length; i++) { var o = taken[i], e = o[2] + r + (gap || 0), dx = o[0] - x, dz = o[1] - z; if (dx * dx + dz * dz < e * e) return false; } taken.push([x, z, r]); return true; }
    var beacons = [], halos = { green: [], warm: [], white: [], big: [] };
    function along(i, d, y) { q = P_(i); return frame(q.p.x + q.r.x * (d || 0), y == null ? q.p.y : y, q.p.z + q.r.z * (d || 0), DR * q.t.x, DR * q.t.z); } /* z zum Fahrer hin */
    function fwd(i, d, y) { q = P_(i); return frame(q.p.x + q.r.x * (d || 0), y == null ? q.p.y : y, q.p.z + q.r.z * (d || 0), -q.t.x, -q.t.z); } /* z immer gegen die Fahrtrichtung, x nach rechts */
    function label(txt, p, ry, w, h, col, bg) { var t = c.tex(cv(1024, Math.round(1024 * h / w), function (x, W, H) { x.fillStyle = bg || "#07100d"; x.fillRect(0, 0, W, H); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 " + Math.round(H * .66) + "px Hud, 'Arial Black', sans-serif"; x.shadowColor = col; x.shadowBlur = H * .2; x.fillStyle = col; x.fillText(txt, W / 2, H * .53, W * .94); x.shadowBlur = 0; x.fillStyle = "#ffffffa0"; x.fillText(txt, W / 2, H * .53, W * .94); }), 1, 1), mm = new T.MeshBasicMaterial({ map: t }), m = c.add(new T.PlaneGeometry(w, h), mm); m.position.set(p[0], p[1], p[2]); m.rotation.y = ry; dim.push(mm); return m; }
    /* Lichtstrahl zwischen zwei Punkten als schmaler Kasten in G */
    var struts = [], pipes = [], vents = [], mist = [], sparksAt = [], lanes = [], circM = [], deckM = null, circuitT = null, circuitM = null, emis = [], eggM = [], beams = [], ships = [], dotsM = null; function strut(a, b, w, list) { (list || struts).push([a, b, w, w]); }

    /* ================= Hochhäuser ================= */
    var WALLC = [0x24322e, 0x1c2a28, 0x2c3a34, 0x202c30, 0x18221f, 0x2a3834];
    function crown(F, w, d, H, ch, seed, col) { /* Dachaufbau, Technik, Mast, manchmal ein Lichtstrahl nach oben */
      ch.b.box(F, 0, H, -d * .28, w * .5, 3.6, d * .42, 0x17201d, [6, seed, 0]); if (seed * 17 % 1 < .4) { [-1, 1].forEach(function (s) { ch.b.box(F, s * w * .36, H, -d * .1, 2.4, 1.8, 2.8, 0x2a3632); }); }
      if (H > 70 && seed * 31 % 1 < .55) { var t = 10 + seed * 57 % 1 * 26; ch.b.box(F, w * .12, H + 3.6, -d * .45, .6, t, .6, 0x3a4844); ch.b.box(F, w * .12, H + 3.6 + t * .5, -d * .45 + .5, 2.2, .3, 1.6, 0x3a4844); beacons.push(F(w * .12, H + 3.8 + t, -d * .47)); }
      if (seed * 43 % 1 < .3) { ch.g.box(F, 0, H - .16, .08, w + .3, .3, .14, HUE[col], .8); ch.g.box(F, 0, H - .16, -d + .06, w + .3, .3, .14, HUE[col], .8); }
    }
    function tower(F, w, d, H, ty, seed, ch, low) {
      var hue = [0, 1, 0, 2, 4, 0, 5, 3][Math.floor(seed * 997) % 8], col = WALLC[Math.floor(seed * 7919) % 6], kd = [ty, seed, hue], b0 = low || 0, o = { base: 0 };
      ch.b.box(F, 0, b0 - 4, 0, w, 4 - b0, d, 0x141c1a);
      if (ty === 3) { /* Codeturm: zwei verzahnte Scheiben, dunkler Rahmen */ ch.b.box(F, 0, 0, 0, w * .72, H, d, 0x0c1512, kd); ch.b.box(F, 0, 0, -d * .16, w, H * .86, d * .68, 0x0c1512, [3, (seed + .37) % 1, hue]); [-1, 1].forEach(function (s) { ch.b.box(F, s * w * .36, 0, .5, .8, H + 2, .9, 0x101a17); ch.b.box(F, s * w * .5, 0, -d * .16 + .3, .7, H * .86 + 1.4, .7, 0x101a17); }); crown(F, w * .72, d, H, ch, seed, hue); return; }
      if (H > 60 && seed * 13 % 1 < .5) { /* gestufter Turm mit Technikgeschoss */ var h1 = H * (.55 + .2 * (seed * 7 % 1)); ch.b.box(F, 0, 0, 0, w, h1, d, col, kd); ch.b.box(F, 0, h1, -.8, w * .9, 5, d - 1.6, 0x121a18, [6, seed, hue]); ch.b.box(F, 0, h1 + 5, -d * .06, w * .84, H - h1 - 5, d * .88, col, kd); [-1, 1].forEach(function (s) { ch.b.box(F, s * w * .47, 0, .6, 1.2, h1 + 2, 1.4, 0x141d1a); }); crown(function (a, b, z) { return F(a, b, z - d * .06); }, w * .84, d * .88, H, ch, seed, hue); return; }
      ch.b.box(F, 0, 0, 0, w, H, d, ty === 4 ? 0x14211f : col, kd); if (seed * 23 % 1 < .5) [-.5, -.17, .17, .5].forEach(function (e) { ch.b.box(F, e * (w - .6), 0, .45, .7, H + .8, .6, 0x141d1a); });
      crown(F, w, d, H, ch, seed, hue);
    }
    /* Straßenseite: Ladenzeile, Vordach, senkrechte Zeichenschilder, Werbetafel */
    function street(F, w, H, seed, ch, big) {
      var units = Math.max(1, Math.round(w / 9.6)), hue = Math.floor(seed * 997) % 3, m, t; for (m = 0; m < units; m++) ch.g.quad(F(-w / 2 + w * m / units, 0, .06), F(-w / 2 + w * (m + 1) / units, 0, .06), F(-w / 2 + w * (m + 1) / units, 4.8, .06), F(-w / 2 + w * m / units, 4.8, .06), 0xffffff, .9, T_SHOP[Math.floor(seed * 7717 + m * 5) % 12]);
      ch.b.box(F, 0, 4.8, 1.5, w * .98, .34, 1.5, 0x17201d, null, 1, { floor: true }); ch.g.box(F, 0, 4.88, 1.58, w * .98, .12, .08, HUE[hue]);
      if (seed * 19 % 1 < (big ? .85 : .6) && H > 14) { t = T_UP[Math.floor(seed * 5309) % 8]; var x = (seed * 23 % 1 - .5) * (w - 4), dd = big ? 2.6 : 3.9, h = dd * 2, y = 6 + (seed * 5 % 1) * (big ? 12 : 3); ch.b.box(F, x, y - .15, dd + .1, .36, h + .3, dd, 0x0c1310, null, 1, { floor: true }); [1, -1].forEach(function (s) { ch.g.quad(F(x + s * .2, y, s > 0 ? dd - .02 : .16), F(x + s * .2, y, s > 0 ? .16 : dd - .02), F(x + s * .2, y + h, s > 0 ? .16 : dd - .02), F(x + s * .2, y + h, s > 0 ? dd - .02 : .16), 0xffffff, 1.35, t); }); }
      if (seed * 29 % 1 < .42 && H > 30) { /* riesige Leuchtzeichen hoch an der Fassade */ t = seed * 3 % 1 < .5 ? T_AD[Math.floor(seed * 6151) % 12] : T_UP[Math.floor(seed * 4111) % 8]; var up = t[3] > 300, bw = up ? Math.min(w * .5, 7) : Math.min(w - 2, 14), bh = up ? bw * 2 : bw / 2, by = 15 + (seed * 11 % 1) * Math.min(40, H * .4); ch.b.box(F, 0, by - .3, .5, bw + .6, bh + .6, .5, 0x0a100e, null, 1, { floor: true }); ch.g.quad(F(-bw / 2, by, .54), F(bw / 2, by, .54), F(bw / 2, by + bh, .54), F(-bw / 2, by + bh, .54), 0xffffff, 1.15, t); }
      for (m = 0; m < 3; m++) if ((seed * (37 + m)) % 1 < .6) { var X = ((seed * (71 + m * 9)) % 1 - .5) * (w - 2), Y = 9 + ((seed * (53 + m)) % 1) * Math.min(30, H * .5); ch.b.box(F, X, Y, .9, 1.6, 1.1, .9, 0x2c3a35); }
    }
    /* Häuserzeile entlang einer Fahrbahn. off(q) = Abstand der Fassade zur Mitte */
    function row(path, count, i0, len, sides, off, make, own) {
      sides.forEach(function (s) {
        for (var e = 0; e < len; e++) {
          var i = i0 + e, q = path.P[((i % count) + count) % count], b = make(i, s, q); if (!b) continue; var w = b.w, d = b.d, o = off(q, i, s), fx = q.p.x + q.r.x * s * o, fz = q.p.z + q.r.z * s * o, ox = -q.r.x * s, oz = -q.r.z * s, cx = fx - ox * d / 2, cz = fz - oz * d / 2, ok = true;
          [[-.5, 0], [0, 0], [.5, 0], [-.5, -1], [.5, -1], [0, -.5], [0, -1], [-.5, -.5], [.5, -.5]].forEach(function (e) { if (!ok) return; var x = fx + e[0] * w * oz + e[1] * d * ox, z = fz - e[0] * w * ox + e[1] * d * oz; if (!clear(x, z, b.gap, own) || !b.deep && z < rim(x) + 3) ok = false; });
          if (!ok || !place(cx, cz, Math.min(w, d) * .5 + Math.abs(w - d) * .22, .2)) continue;
          b.fn(frame(fx, b.y == null ? G0 : b.y, fz, ox, oz), chunk(cx, cz), R(), w, d); e += Math.max(1, Math.round(w * .92 / path.dl) - 1);
        }
      });
    }
    function pickType(H) { var r = R(); return H < 26 ? (r < .5 ? 5 : r < .8 ? 2 : 1) : r < .50 ? 1 : r < .63 ? 2 : r < .77 ? 3 : r < .89 ? 4 : 5; }
    function block(hMin, hMax, gap, shops, w0) { return function () { var H = hMin + Math.pow(R(), 1.4) * (hMax - hMin), w = (w0 || 15) + R() * 11, d = 15 + R() * 9, ty = pickType(H); return { w: w, d: d, gap: gap, fn: function (F, ch, seed, w, d) { tower(F, w, d, H, ty, seed, ch); if (shops) street(F, w, H, seed, ch, shops === 2); } }; }; }

    /* ================= 1 Lichtermeer: breiter Boulevard, Türme mit Läden, Stege quer über der Straße ================= */
    row(k, N, V(22.55), span(22.55, 3.35), [-1, 1], function (q) { return q.wall + 8.6; }, block(54, 168, 5, 1, 18));
    (function overpasses() {
      var o = own(); [[.98, 27, 9], [1.3, 44, 6], [2.36, 30, 8], [2.78, 52, 10]].forEach(function (e, n) { i = V(e[0]); var F = fwd(i), w = P[i].wall + 26, y = e[1], t = e[2]; o.b.box(F, 0, y, t / 2, w * 2, 4.4, t, 0x1a2421, [n % 2 ? 2 : 6, .213 + n * .17, 0], 1, { floor: true }); [t / 2 + .06, -t / 2 - .06].forEach(function (z) { o.g.quad(F(-w, y - .02, z), F(w, y - .02, z), F(w, y + .28, z), F(-w, y + .28, z), HUE[n % 2 ? 1 : 0], .9); }); o.b.box(F, 0, y + 4.4, t / 2 - .4, w * 2, .9, .3, 0x26332f); [-1, 1].forEach(function (s) { o.b.box(F, s * (w - 3), -2, 1.4, 2.4, y + 2, 2.8, 0x1c2723, [6, .4, 0]); }); });
      done(o, "Stege");
    })();
    /* Lichtinsel: Pylone mit laufendem Lichtstab */
    c.splits.forEach(function (sp) { var o = own(), m = 0; for (var i = sp.nose + 6; i < sp.end - 4; i += 6, m++) { var F = fwd(i % N); o.b.box(F, 0, .3, .45, .9, .9, .9, 0x1a2421); o.b.box(F, 0, 1.2, .14, .28, 9.6, .28, 0x2c3a35); [-1, 1].forEach(function (s) { o.g.box(F, s * .2, 1.6, .1, .08, 8.8, .2, m % 2 ? 0xffb04a : 0x9dffc8, 1.1); }); o.b.box(F, 0, 10.6, 1.6, .24, .24, 3.2, 0x2c3a35); o.g.box(F, 0, 10.5, 1.5, .5, .1, 3, 0xffc88a, 1.2); var p = F(0, 10.4, 0); halos.warm.push(p); c.lights.push([p[0], p[1] - .2, p[2], new T.Color(0xffb870)]); } done(o, "Lichtinsel", false); });

    /* ================= 2 Turmschlucht: sehr eng, Türme bis 210 m, Rohre, Kabel, Zeichenschilder ================= */
    row(k, N, V(3.38), span(3.38, 5.5), [-1, 1], function (q) { return q.wall + 1.5 + 4.4 * (1 - Math.min(1, q.slim)); }, block(96, 214, .9, 2, 17));
    (function canyon() {
      var o = own(), m = 0, L = span(3.7, 5.3), a = V(3.7);
      for (var e = 0; e < L; e += 4, m++) { i = a + e; q = P_(i); var F = fwd(i), w = q.wall + 1.2, y = 9 + (m * 7 % 5) * 2.1, hu = HUE[[0, 1, 0, 2, 3][m % 5]];
        if (m % 3 === 0) { /* Steg mit Lichtkante */ o.b.box(F, 0, y + 6, 1.1, w * 2 + 2, .8, 2.2, 0x1a2421, [6, .31, 0], 1, { floor: true }); o.g.box(F, 0, y + 5.95, 1.16, w * 2 + 2, .12, .1, hu); o.g.box(F, 0, y + 5.95, -1.08, w * 2 + 2, .12, .1, hu); for (j = -3; j <= 3; j++) o.b.box(F, j * w / 3, y + 6.8, 1.08, .08, 1, .08, 0x30403a); o.b.box(F, 0, y + 7.8, 1.1, w * 2 + 2, .1, .1, 0x3c4e47); }
        else if (m % 3 === 1) { /* Lichtrahmen dicht über der Fahrbahn: macht das Tempo spürbar */ [-1, 1].forEach(function (s) { o.b.box(F, s * w, -.4, .3, .5, 7.6, .6, 0x1a2421); o.g.box(F, s * (w - .3), .9, .16, .1, 5.8, .3, hu, 1.1); }); o.b.box(F, 0, 7, .3, w * 2 + .5, .5, .6, 0x1a2421, null, 1, { floor: true }); o.g.box(F, 0, 6.93, .16, w * 2 - .4, .1, .3, hu, 1.1); halos.green.push(F(0, 6.8, 0)); c.lights.push(F(0, 6.8, 0).concat(new T.Color(hu).multiplyScalar(.8))); }
        for (j = 0; j < 3; j++) { var A = F(-w - 1, 12 + j * 1.7 + (m * 3 % 4) * 2, 0), B = fwd(i + 3 + j)(w + 1, 13 + j * 2.1 + (m * 5 % 4) * 2, 0); strut(A, B, j ? .07 : .2, pipes); } }
      done(o, "Schlucht", false);
      /* Dampf aus Schächten */ for (e = 6; e < L; e += 11) { q = P_(a + e); var d = (e % 2 ? 1 : -1) * (q.wall + 1.1); vents.push([q.p.x + q.r.x * d, q.p.y - .2, q.p.z + q.r.z * d]); }
    })();

    /* ================= 3 Rasterhalle: Lichtwand und Lichtdecke, polierter Boden, Stahlschränke ================= */
    var OUT = 17.2, roofsAt = [];
    (function hall() {
      var a = V(HALL[0]), b = V(HALL[1]), o = own(), PL = [7, .2, 0], kerb = 0x0c1512, i;
      function WR(q) { return q.wall + 3.2; }
      function inCut(i) { var l = cuts[0]; return i > l.outInner.main - 4 && i < l.outOuter.main + 3; }
      c.addRoof(a, b); c.zone(a, b, "tiles");
      for (i = a; i < b; i++) { q = P_(i); var e = P_(i + 1), Lw = [[q, -OUT], [e, -OUT]].map(function (z) { return [z[0].p.x + z[0].r.x * z[1], z[0].p.z + z[0].r.z * z[1]]; }), Rw = [[q, WR(q)], [e, WR(e)]].map(function (z) { return [z[0].p.x + z[0].r.x * z[1], z[0].p.z + z[0].r.z * z[1]]; }), y = q.p.y - .1, u0 = i * k.dl, u1 = u0 + k.dl;
        /* Wand links als Leuchtfläche, Decke ebenso (Muster liegt in Weltkoordinaten) */
        if (Math.abs(e.p.z + 130) < 1.5) { u0 = Lw[0][0]; u1 = Lw[1][0]; }
        o.b.quad([Lw[0][0], y, Lw[0][1]], [Lw[1][0], y, Lw[1][1]], [Lw[1][0], HALLY, Lw[1][1]], [Lw[0][0], HALLY, Lw[0][1]], 0xffffff, 1, PL, [u0, y, u1, HALLY]);
        o.b.quad([Lw[0][0], HALLY, Lw[0][1]], [Lw[1][0], HALLY, Lw[1][1]], [Rw[1][0], HALLY, Rw[1][1]], [Rw[0][0], HALLY, Rw[0][1]], 0xffffff, 1, PL);
        /* Boden zwischen Leitplanke und Wand */
        [[-OUT, -q.wall - .3, -OUT, -e.wall - .3], [q.wall + .3, WR(q), e.wall + .3, WR(e)]].forEach(function (z, n) { if (n && inCut(i)) return; function p(q, d) { return [q.p.x + q.r.x * d, q.p.y - .06, q.p.z + q.r.z * d]; } o.b.quad(p(q, z[0]), p(q, z[1]), p(e, z[3]), p(e, z[2]), 0x4c5a50, 1, [4, .11, 0], [0, -200, .4, -199.6]); }); }
      /* Pfeilervorlagen links, in Stufen wie auf der Vorlage; rechts weiße Pfeiler mit dunklen Fenstern, davor Stahlschränke */
      for (i = a + 2, n = 0; i < b - 1; i += 4, n++) { var F = fwd(i); o.b.box(F, -OUT + .75, 0, 1.6, 1.5, HALLY - F(0, 0, 0)[1], 3.2, 0xffffff, PL); o.b.box(F, -OUT + .8, -.1, 1.9, 1.7, .5, 3.8, kerb);
        if (!inCut(i) && !inCut(i + 3)) { q = P_(i); var x = WR(q) - .5; o.b.box(F, x + .3, 0, .7, 1.2, HALLY - q.p.y, 1.4, 0xc8d8cc); if (n % 2) { [0, 1.5, 3, 4.5].forEach(function (z, m) { o.b.box(F, x + .1, 0, -1.4 - z, 1.1, 2.3, 1.44, 0x5c6c64, [0, 0, 0]); o.b.box(F, x - .5, 1.1, -2.7 - z, .06, .36, .08, 0x18201d); if ((n + m) % 3 === 0) o.g.box(F, x - .48, 1.9, -2.6 - z, .04, .08, .16, 0x38ff94, 1.4); }); } else o.b.box(F, x + .5, 1.2, -1.4, .3, 6.4, 7.4, 0x0a100e, [4, .6, 1]); }
        if (n % 2 === 0) { /* schwarze Liegebänke am Fuß der Lichtwand */ o.b.box(F, -OUT + 3.1, .34, 2.2, 1.5, .28, 4.4, 0x0a0f0d); o.b.box(F, -OUT + 3.1, 0, 1.4, .9, .34, 2.6, 0x1a2421); } }
      /* Stirnseiten: Vordach mit Schriftzeichen, Glas daneben */
      [[a, 1], [b, -1]].forEach(function (z) { var F0 = fwd(z[0]), F = z[1] > 0 ? F0 : function (x, y, u) { return F0(-x, y, -u); }, q = P_(z[0]), y0 = q.p.y, sd = z[1], L = OUT, Rr = WR(q), lo = sd > 0 ? -L : -Rr, hi = sd > 0 ? Rr : L, H = HALLY - y0;
        o.b.box(F, (lo + hi) / 2, 8.2, .8, hi - lo + 3, H - 8.2 + 3.2, 1.6, 0x17201d, [6, .77, 0], 1, { floor: true }); o.g.box(F, (lo + hi) / 2, 8.05, .84, hi - lo + 1, .16, .12, 0xd0ff80, 1.2);
        for (j = 0; j < 7; j++) o.g.quad(F(lo + 3 + j * 4.6, 9.6, .84), F(lo + 6.4 + j * 4.6, 9.6, .84), F(lo + 6.4 + j * 4.6, 16.4, .84), F(lo + 3 + j * 4.6, 16.4, .84), 0xffffff, 1.2, T_UP[(j * 3 + (sd > 0 ? 0 : 1)) % 8]);
        [[lo - 1.5, -q.wall - .8], [q.wall + .8, hi + 1.5]].forEach(function (e) { var w = e[1] - e[0]; if (w < .5) return; o.b.box(F, (e[0] + e[1]) / 2, -.5, .5, w, 8.8, .5, 0x101816, [4, .42, 1]); o.b.box(F, e[0] + (e[0] < 0 ? w - .3 : .3), -.5, .9, .7, 8.8, 1.3, 0x2c3a35); }); });
      /* Leuchtendes Rückgrat im Boden */ for (i = a; i < b; i += 2) { var F1 = fwd(i); o.g.box(F1, -OUT + 5.2, .02, 0, .1, .03, 5.6, 0xd0ff80, .9); }
      done(o, "Rasterhalle");
      /* Hochhausblock auf dem Hallendach */
      var top = own(); [[-338, -124, 34, 28, 118, 1, .377], [-292, -128, 30, 26, 164, 3, .611], [-248, -126, 32, 28, 96, 2, .143], [-204, -128, 26, 26, 138, 1, .871]].forEach(function (e) { tower(frame(e[0], HALLY + 3, e[1] + e[3] / 2, 0, 1), e[2], e[3], e[4], e[5], e[6], top, .1); place(e[0], e[1], 15); }); top.b.box(frame(-272, HALLY, -112, 0, 1), 0, .1, 0, 170, 3, 34, 0x141c1a, [6, .2, 0]); done(top, "Hallenblock");
    })();

    /* ================= 4 Datenturm: Wahrzeichen in der Mitte, außen windet sich die Straße hinauf ================= */
    var DT = [-80, -70], rings = [];
    (function datatower() {
      var o = own(), F = frame(DT[0], 0, DT[1], 0, 1), RA = 30, H = 262, e;
      o.b.drum(F, 0, CITY - 1, 0, RA, RA, 66, 30, 0x0c1512, [3, .4133, 0]); o.b.drum(F, 0, 70, 0, RA - 2, RA - 5, 92, 30, 0x0c1512, [3, .7311, 0]); o.b.drum(F, 0, 166, 0, RA - 8, RA - 12, 64, 26, 0x0c1512, [3, .2177, 1]); o.b.drum(F, 0, 234, 0, RA - 16, 5, 22, 20, 0x17201d, [6, .3, 0]); o.b.drum(F, 0, 256, 0, 1.4, .2, 64, 8, 0x2c3a35); beacons.push(F(0, 321, 0));
      [[CITY - 1, RA + 3, 3], [65, RA + 3.4, 5], [162, RA - 3, 4], [230, RA - 10, 4]].forEach(function (r) { o.b.drum(F, 0, r[0], 0, r[1], r[1], r[2], 30, 0x1a2421, [6, .5, 0]); o.b.drum(F, 0, r[0] - 1.4, 0, r[1] - 3, r[1], 1.4, 30, 0x101816); ring(o.g, F, r[0] + r[2] * .5, r[1] + .08, .5, 0x9dffc8, 1.2, 40); });
      for (e = 0; e < 12; e++) { var a = PI2 * e / 12, u = Math.sin(a), v = Math.cos(a), K = frame(DT[0] + u * (RA + .2), 0, DT[1] + v * (RA + .2), u, v); o.b.box(K, 0, CITY, .9, 1.1, 60, 1.1, 0x17201d); if (e % 3 === 0) o.g.box(K, 0, CITY + 3, .98, .16, 56, .1, 0x7dffd0, 1.1); }
      function ring(G, F, y, r, h, col, b, n) { for (var e = 0; e < n; e++) { var a = PI2 * e / n, d = PI2 * (e + 1) / n; G.quad(F(r * Math.sin(a), y, r * Math.cos(a)), F(r * Math.sin(d), y, r * Math.cos(d)), F(r * Math.sin(d), y + h, r * Math.cos(d)), F(r * Math.sin(a), y + h, r * Math.cos(a)), col, b); } }
      /* Fahrbahn: Unterseite, Streben zum Turm, Lichtbögen */
      var i0 = V(6.82), L = span(6.82, 9.1); deckRib(i0, L);
      for (e = 2; e < L; e += 5) { i = i0 + e; q = P_(i); var dx = q.p.x - DT[0], dz = q.p.z - DT[1], dl = Math.hypot(dx, dz); if (dl > 66 || q.p.y < 9) continue; var ux = dx / dl, uz = dz / dl, rin = dl - q.wall - .6, A = [DT[0] + ux * RA, q.p.y - 7, DT[1] + uz * RA], B = [DT[0] + ux * rin, q.p.y - 1.3, DT[1] + uz * rin]; strut(A, B, .7); strut([A[0], q.p.y + 9, A[2]], B, .22); strut([A[0], q.p.y - 1.4, A[2]], [q.p.x, q.p.y - 1.8, q.p.z], .9);
        if (e % 10 === 2) { var F2 = fwd(i), w = q.wall + 1; [-1, 1].forEach(function (s) { o.b.box(F2, s * w, -1.2, .4, .6, 8.2, .8, 0x17201d); o.g.box(F2, s * (w - .34), .8, .2, .1, 5.6, .36, 0x38ff94, 1.1); }); o.b.box(F2, 0, 6.6, .4, 2 * w + .6, .6, .8, 0x17201d, null, 1, { floor: true }); o.g.box(F2, 0, 6.5, .2, 2 * w - .6, .1, .36, 0x9dffc8, 1.2); halos.green.push(F2(0, 6.4, 0)); c.lights.push(F2(0, 6.4, 0).concat(new T.Color(0x7dffc0))); } }
      done(o, "Datenturm"); place(DT[0], DT[1], 74);
      /* schwebende Ringe, langsam kreisend */
      [[84, 47, 1.5, .09, .10], [128, 43, 1.1, -.13, -.16], [186, 34, 1.3, .17, .12]].forEach(function (r, n) { var g = own(), Fr = function (x, y, z) { return [x, y, z]; }, M = 48, e; for (e = 0; e < M; e++) { if (e % 12 > 9) continue; var a = PI2 * e / M, b = PI2 * (e + 1) / M, p = function (ra, an, y) { return [Math.sin(an) * ra, y, Math.cos(an) * ra]; }, r0 = r[1], t = r[2]; g.b.quad(p(r0 + 2, a, -t), p(r0 + 2, b, -t), p(r0 + 2, b, t), p(r0 + 2, a, t), 0x1c2824, 1, [6, .3, 0], [r0 * a, 0, r0 * b, 2 * t]); g.b.quad(p(r0, b, -t), p(r0, a, -t), p(r0, a, t), p(r0, b, t), 0x1c2824, 1); g.b.quad(p(r0, a, -t), p(r0, b, -t), p(r0 + 2, b, -t), p(r0 + 2, a, -t), 0x1c2824); g.b.quad(p(r0, a, t), p(r0 + 2, a, t), p(r0 + 2, b, t), p(r0, b, t), 0x1c2824); if (e % 12 > 1 && e % 12 < 8) g.g.quad(p(r0 + 2.06, a, -.3), p(r0 + 2.06, b, -.3), p(r0 + 2.06, b, .3), p(r0 + 2.06, a, .3), 0x9dffc8, 1.3); }
        var grp = new T.Group(); [[g.b, cityM], [g.g, glowM]].forEach(function (e) { var m = e[0].mesh(e[1]); if (m) grp.add(m); }); grp.position.set(DT[0], r[0], DT[1]); c.group.add(grp); rings.push([grp, r[3], r[4], n]); });
      c.ticks.push(function (t) { rings.forEach(function (r) { r[0].rotation.set(Math.sin(t * .11 + r[3]) * r[2], t * r[1], Math.cos(t * .09 + r[3]) * r[2]); }); });
    })();

    /* ---------- Hochbrücken: Kastenträger, Leiterbahn-Blenden, Pfeiler aus dem Abgrund ---------- */
    function circuit() { if (circuitM) return circuitM; circuitT = c.tex(cv(2048, 128, function (x, W, H) { x.fillStyle = "#020806"; x.fillRect(0, 0, W, H); var r = rng(404), i, l; x.lineCap = "round"; for (l = 0; l < 9; l++) { var y = 9 + l * 13.6, X = 0; x.strokeStyle = ["#38ff94", "#9dffc8", "#1fb868"][l % 3]; x.lineWidth = l % 3 === 1 ? 2 : 3.4; x.beginPath(); x.moveTo(0, y); while (X < W - 120) { X += 40 + r() * 170; x.lineTo(X, y); if (r() < .5) { var d = (r() < .5 ? -1 : 1) * 13.6; if (y + d > 6 && y + d < H - 6) { x.lineTo(X + 14, y + d); y += d; X += 14; } } if (r() < .3) { x.stroke(); x.fillStyle = "#d8ffe8"; x.beginPath(); x.arc(X, y, 5, 0, 7); x.fill(); x.beginPath(); x.moveTo(X + 16 + r() * 30, y); X += 40; } } x.lineTo(W, 9 + l * 13.6); x.stroke(); } x.globalCompositeOperation = "lighter"; for (i = 0; i < 44; i++) { x.globalAlpha = .75; x.drawImage(gly.image, Math.floor(r() * 8) * 64, 128 + Math.floor(r() * 6) * 64, 64, 64, r() * W, r() * (H - 26), 24, 24); } }), 1, 1); circuitM = new T.MeshBasicMaterial({ map: circuitT, color: 0xffffff, side: T.DoubleSide }); circM.push(circuitM); return circuitM; }
    function deckRib(i0, L) {
      deckM = deckM || KIT.pbr("paneel", { color: 0x2a3834, metalness: .55, side: T.DoubleSide, envMapIntensity: .8 }, 3, 1.2, 1);
      var run = null; for (var e = 0; e <= L; e++) { var g = e === L || P_(i0 + e).gap; if (!g && run == null) run = e; if (g && run != null) { part(i0 + run, i0 + e); run = null; } }
      function part(a, b) { rib(a, b, function (q) { var w = q.wall + .66, y = q.p.y; return [[-w, y - .1, 0], [-w, y - 1.5, .12], [-w + 3.4, y - 2.9, .3], [w - 3.4, y - 2.9, .7], [w, y - 1.5, .88], [w, y - .1, 1]]; }, deckM); [-1, 1].forEach(function (s) { var m = rib(a, b, function (q, i) { var d = s * (q.wall + .72); return [[d, q.p.y - 1.42, i * k.dl / 48, 0], [d, q.p.y - .04, i * k.dl / 48, 1]]; }, circuit()); m.name = "Leiterbahn"; }); }
    }
    (function bridges() {
      deckRib(V(9.1), span(9.1, 13.05)); deckRib(V(13.05), span(13.05, 14.56));
      var o = own(), i0 = V(9.5), L = span(9.5, 14.3);
      function under(x, z, r, me) { for (var n = 0; n < N; n += 2) { var q = P[n]; if (Math.abs(n - me) < 14) continue; if (Math.hypot(q.p.x - x, q.p.z - z) < q.wall + r) return true; } for (var a = 0; a < cuts.length; a++) for (n = 0; n <= cuts[a].N; n += 2) { q = cuts[a].P[n].p; if (Math.hypot(q.x - x, q.z - z) < 8 + r) return true; } return false; }
      for (var e = 0, m = 0; e < L; e += 21, m++) { i = i0 + e; q = P_(i); if (q.gap === 1 || q.p.z > rim(q.p.x) - 4) continue; var F = fwd(i, 0, 0), w = q.wall, y = q.p.y - 2.9;
        o.b.box(F, 0, y - 2.4, 2.4, w * 1.9, 2.4, 4.8, 0x202c28, [6, .4, 0], 1, { floor: true }); [-1, 1].forEach(function (s) { var g = F(s * w * .7, 0, 0); if (under(g[0], g[2], 2.4, i)) return; o.b.box(F, s * w * .7, DEEP, 1.5, 2.6, y - 2.4 - DEEP, 3, 0x1a2421, [6, .6 + s * .1, 0]); for (j = 0; j < 3; j++) o.g.box(F, s * w * .7, y - 9 - j * 14, 1.58, 2.76, .4, 3.16, HUE[(m + j) % 2], 1.1); }); o.b.box(F, 0, y - 30, 1, w * 1.3, 1.6, 2, 0x1a2421); }
      /* Lichttore über der Brücke */
      for (e = 8, m = 0; e < L; e += 24, m++) { i = i0 + e; q = P_(i); if (q.gap || q.p.z > rim(q.p.x) - 30 || Math.abs(((i - V(11.76)) % N)) < 26) continue; F = fwd(i); w = q.wall + 1.1; [-1, 1].forEach(function (s) { o.b.box(F, s * w, -1.4, .5, .8, 9.6, 1, 0x1c2723, [6, .2, 0]); o.g.box(F, s * (w - .44), 1, .2, .1, 6.6, .4, 0x7dffd0, 1.1); }); o.b.box(F, 0, 8, .5, 2 * w + .8, .8, 1, 0x1c2723, [6, .2, 0], 1, { floor: true }); o.g.box(F, 0, 7.92, .2, 2 * w - 1, .1, .4, 0x7dffd0, 1.1); halos.green.push(F(0, 7.8, 0)); c.lights.push(F(0, 7.8, 0).concat(new T.Color(0x8affd0))); }
      done(o, "Brückenpfeiler", false);
      /* kreuzende Stege und Leiterbahnen in anderen Höhen, wie auf der Vorlage */
      var x = own(); [[-520, -350, -200, -372, 16], [-90, -350, 380, -390, 22], [-420, -610, 660, -590, 28], [330, -760, 380, -540, 6], [-60, -300, 520, -250, -8], [660, -420, 1000, -520, 34], [-700, -240, -160, -262, 10]].forEach(function (b, n) { var dx = b[2] - b[0], dz = b[3] - b[1], l = Math.hypot(dx, dz), F = frame(b[0], b[4], b[1], -dx / l, -dz / l); x.b.box(F, 0, -2.4, 0, 9, 2.4, l, 0x1a2421, [6, .3, 0], 1, { floor: true }); [-1, 1].forEach(function (s) { x.g.box(F, s * 4.56, -1.4, 0, .1, .5, l, HUE[n % 2], 1); }); lanes.push([F, l]); for (var a = 40; a < l; a += 90) x.b.box(F, 0, DEEP - b[4], -a, 4, -DEEP + b[4] - 2.4, 4, 0x141c1a, [6, .5, 0]); });
      done(x, "Querstege", false);
    })();

    /* leuchtende Leiterbahnen auf den Schultern, vom Datenturm bis zur Kaskade */
    (function traces() { var run = null, i0 = V(6.86), L = span(6.86, 13.15), sm = circuit().clone(); sm.polygonOffset = true; sm.polygonOffsetFactor = -3; sm.polygonOffsetUnits = -200; sm.transparent = true; sm.blending = T.AdditiveBlending; sm.depthWrite = false; circM.push(sm); [-1, 1].forEach(function (s) { run = null; for (var e = 0; e <= L; e++) { var i = i0 + e, no = e === L || P_(i).gap || c.inCutOpen(i % N, s) || c.inCutOpen((i + 1) % N, s); if (!no && run == null) run = i; if (no && run != null) { if (i - run > 2) rib(run, i - 1, function (q, n) { return [[s * (q.hw + 1.08), q.p.y - Math.tan(q.bank) * s * (q.hw + 1.08) + .05, n * k.dl / 40, .1], [s * (q.wall - .16), q.p.y - Math.tan(q.bank) * s * (q.wall - .16) + .05, n * k.dl / 40, .62]]; }, sm).name = "Schulterlicht"; run = null; } } }); })();

    /* ---------- Fahrbahn aus Kacheln: Weit vorn schweben die Platten noch, vor dem Wagen setzen sie sich ein ---------- */
    var CARU = { uCar: { value: new T.Vector4() }, uT: TU.t }, holoM = null;
    (function assemble() {
      var pos = [], uv = [], nor = [], cen = [], st = [], idx = [], fly = [], COL = 8;
      for (i = 0; i < N; i++) { q = P[i]; var e = P_(i + 1), lip = (q.gap === 1) !== (e.gap === 1), jag = []; if (!lip && q.gap !== 2 && e.gap !== 2) continue; for (j = 0; j <= COL; j++) jag.push(lip ? .35 + .55 * R() : 1); for (j = 0; j < COL; j++) {
        var d0 = lerp(-q.wall, q.wall, j / COL), d1 = lerp(-q.wall, q.wall, (j + 1) / COL), f0 = lerp(-e.wall, e.wall, j / COL), f1 = lerp(-e.wall, e.wall, (j + 1) / COL), pt = function (n, d, h) { return c.at(k, n % N, d, Math.abs(d) < h ? .05 * (1 - d * d / h / h) : -.03); }, A = pt(i, d0, q.hw), B = pt(i, d1, q.hw), D = pt(i + 1, f0, e.hw), E = pt(i + 1, f1, e.hw), m = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2, (A[2] + E[2]) / 2], th = lip ? 1e6 : 13 + 40 * R() + (3.5 - Math.abs(j - 3.5)) * 4.5, o = pos.length / 3; if (lip) { var to = q.gap === 1; [[A, D, jag[j]], [B, E, jag[j + 1]]].forEach(function (z) { var u = to ? z[0] : z[1], v = to ? z[1] : z[0]; for (var n = 0; n < 3; n++) u[n] = lerp(v[n], u[n], z[2]); }); }
        [A, B, D, E].forEach(function (p) { pos.push(p[0], p[1], p[2]); nor.push(q.n.x, q.n.y, q.n.z); cen.push(m[0], m[1], m[2], th); st.push(.004, .03, .017, 0); }); uv.push(j / COL * 2, i * .25, (j + 1) / COL * 2, i * .25, j / COL * 2, (i + 1) * .25, (j + 1) / COL * 2, (i + 1) * .25); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
        if (!lip) fly.push({ x: m[0], y: m[1] - .1, z: m[2], ry: q.h, sx: (d1 - d0) * .97, sy: .16, sz: 2.9, th: th }); } }
      var g = c.geo(pos, uv, idx); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aC", new T.Float32BufferAttribute(cen, 4)); g.setAttribute("ndStreet", new T.Float32BufferAttribute(st, 4));
      var m2 = extend(ROADM.plate, "varying vec4 vC;uniform vec4 uCar;", "float dc=distance(vC.xz,uCar.xz);if(dc>vC.w)discard;outgoingLight+=vec3(.12,1.,.48)*smoothstep(vC.w-13.,vC.w,dc)*1.5;", CARU, "nullKachel|"), old = m2.onBeforeCompile; m2.polygonOffset = true; m2.polygonOffsetFactor = -1; m2.polygonOffsetUnits = -2; m2.onBeforeCompile = function (s, r) { old.call(m2, s, r); s.vertexShader = "attribute vec4 aC;varying vec4 vC;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=aC;"); }; c.add(g, m2).name = "Kachelfahrbahn";
      var pt = c.tex(cv(256, 256, function (x) { x.fillStyle = "#26322e"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#121a17"; x.fillRect(0, 0, 256, 7); x.fillRect(0, 249, 256, 7); x.fillRect(0, 0, 7, 256); x.fillRect(249, 0, 7, 256); x.strokeStyle = "#38ff94"; x.lineWidth = 5; x.beginPath(); x.moveTo(30, 40); x.lineTo(120, 40); x.lineTo(170, 90); x.lineTo(170, 220); x.moveTo(60, 230); x.lineTo(60, 140); x.lineTo(96, 104); x.stroke(); x.fillStyle = "#c8ffd8"; x.fillRect(160, 210, 20, 20); x.fillRect(50, 222, 20, 20); x.fillRect(22, 32, 16, 16); }), 1, 1), fm = new T.MeshStandardMaterial({ color: 0xffffff, map: pt, metalness: .55, roughness: .42, emissive: 0x8affb8, emissiveMap: pt, emissiveIntensity: .30 }), im = c.inst(BX, fm, fly, true); if (!im) return; im.name = "Schwebende Platten"; im.frustumCulled = false; im.geometry = BX.clone(); im.geometry.setAttribute("aT", new im.instanceMatrix.constructor(new Float32Array(fly.map(function (f) { return f.th; })), 1));
      fm.onBeforeCompile = function (s) { s.uniforms.uCar = CARU.uCar; s.uniforms.uT = TU.t; s.vertexShader = "attribute float aT;uniform vec4 uCar;uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", ["vec3 cc=instanceMatrix[3].xyz;float dc=distance(cc.xz,uCar.xz),h1=fract(aT*13.71),h2=fract(aT*5.37),f=smoothstep(aT,aT+46.,dc);", "vec3 transformed=position*step(aT-.5,dc)*smoothstep(aT+175.,aT+120.,dc);float an=f*(2.2+3.*h1)*(h2<.5?-1.:1.),ca=cos(an),sa=sin(an);transformed.yz=mat2(ca,sa,-sa,ca)*(transformed.yz*vec2(.16,2.9))/vec2(.16,2.9);", "float hi=step(.86,h1);transformed.y+=f*(mix(-(3.+15.*h2),9.+9.*h2,hi)+sin(uT*.7+aT)*.6)/.16;transformed.x+=f*(h2-.5)*(6.+16.*hi);"].join("\n")); }; fm.customProgramCacheKey = function () { return "nullPlatten"; };
    })();
    function hologram(a, b, up, bright) { /* leuchtendes Gitter unter den Kacheln und im fehlenden Brückenstück */
      holoM = holoM || new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: TU.t, kk: { value: 1 }, gl: TU.gl }, vertexShader: "attribute float br;varying vec2 v;varying vec3 w;varying float b;void main(){v=uv;w=position;b=br;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: ["uniform float t,kk;uniform sampler2D gl;varying vec2 v;varying vec3 w;varying float b;", GLSL_RAIN, "void main(){vec2 fw=max(fwidth(v),vec2(1e-4));vec2 f=abs(fract(v/1.5+.5)-.5)*1.5;vec2 l=smoothstep(fw*1.3+.035,fw*.3+.01,f);float g=max(l.x,l.y)*mix(1.,.35,smoothstep(.4,2.,max(fw.x,fw.y)));float edge=smoothstep(.0,1.,abs(v.x)-7.4)*0.;vec2 q=codeRain(gl,vec2(v.x,v.y),1.5,2.,t*3.,.7);float pulse=.5+.5*sin(v.y*.16-t*5.);vec3 c=vec3(.06,1.,.42)*(g*(.55+.65*pulse)+q.x*.5)+vec3(.5,1.,.75)*q.y*.6;float ds=distance(w,cameraPosition);gl_FragColor=vec4(c*b*kk,clamp(.16+.5*g+.3*q.x,0.,.92)*b*smoothstep(900.,300.,ds));}"].join("\n") });
      var pos = [], uv = [], br = [], idx = [], m = 0; for (var i = a; i <= b; i++, m++) { q = P_(i); [-1, -.5, 0, .5, 1].forEach(function (e) { var d = e * q.wall, p = c.at(k, i % N, d, up); pos.push(p[0], p[1], p[2]); uv.push(d, i * k.dl); br.push(bright); }); if (i < b) for (var j = 0; j < 4; j++) { var o = m * 5 + j; idx.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } }
      var g = c.geo(pos, uv, idx); g.setAttribute("br", new T.Float32BufferAttribute(br, 1)); var h = c.add(g, holoM); h.renderOrder = 1; h.name = "Hologramm"; return h;
    }
    HOLO.forEach(function (z) { hologram(V(z[0]), V(z[1]) + 1, -.14, .8); });

    /* ================= 5 Systembruch: zerrissene Brücke, der große Sprung ================= */
    var chunksFly = [];
    (function rupture() {
      var a = 0, b = 0; for (i = 0; i < N; i++) if (P[i].gap === 1) { if (!a) a = i; b = i; } a -= 1; b += 2; var o = own(), r = rng(808); hologram(a, b, -.02, 1.25);
      [[a, 1], [b, -1]].forEach(function (z) { var F0 = fwd(z[0]), F = z[1] > 0 ? F0 : function (x, y, u) { return F0(-x, y, -u); }, w = P_(z[0]).wall;
        /* zerfetzte Kante: gekippte Schollen, Bewehrung, hängende Kabel */
        for (j = 0; j < 13; j++) { var x = lerp(-w, w, j / 12), l = 1 + r() * 4.4, th = .5 + r() * .9; var A = F(x - 1.1, -.12, .4), B = F(x + 1.1, -.12, .4), D = F(x + .4 + r() * .6, -.5 - r() * 1.6, -l), E = F(x - .7, -.6 - r() * 1.6, -l * .8); o.b.quad(A, B, D, E, 0x2c3834, 1); o.b.quad([A[0], A[1] - th * 2, A[2]], [E[0], E[1] - th, E[2]], [D[0], D[1] - th, D[2]], [B[0], B[1] - th * 2, B[2]], 0x141c1a, 1); o.b.quad(E, D, [D[0], D[1] - th, D[2]], [E[0], E[1] - th, E[2]], 0x39ff90, .22);
          for (var e = 0; e < 3; e++) { var p0 = F(x + r() * 1.4 - .7, -.7 - r() * 1.4, 0), p1 = F(x + r() * 2 - 1, -1 - r() * 2.6, -l - 1 - r() * 2.4); strut(p0, p1, .07); } if (j % 3 === 0) { var s0 = F(x, -2.4, .5), prev = s0; for (e = 1; e < 6; e++) { var nx = [s0[0] + (r() - .5) * 1.6, s0[1] - e * 3.4, s0[2] + (r() - .5) * 1.6]; strut(prev, nx, .16, pipes); prev = nx; } halos.warm.push(prev); } }
        /* Warnbaken in Bernstein */ [-1, 1].forEach(function (s) { for (e = 0; e < 4; e++) { var K = function (x, y, u) { return F(x, y, u + 9 + e * 9); }; o.b.box(K, s * (w + .7), -.8, .2, .5, 4.6, .5, 0x1a2421); o.g.box(K, s * (w + .4), 1.2, .24, .12, 2.3, .56, 0xffb030, 1.5); } }); o.g.box(F, 0, .02, 1.3, w * 2 - 1, .04, .5, 0xffb030, 1.2); });
      /* Lichtkanten statt Leitplanke über der Lücke */ for (i = a; i < b; i++) [-1, 1].forEach(function (s) { var q = P_(i), e = P_(i + 1), A = [q.p.x + q.r.x * s * q.wall, q.p.y + .5, q.p.z + q.r.z * s * q.wall], B = [e.p.x + e.r.x * s * e.wall, e.p.y + .5, e.p.z + e.r.z * s * e.wall]; o.g.quad(A, B, [B[0], B[1] + .12, B[2]], [A[0], A[1] + .12, A[2]], 0x9dffc8, 1.4); });
      done(o, "Systembruch", false);
      /* schwebende Trümmer neben und unter der Lücke */
      for (j = 0; j < (MOB ? 40 : 90); j++) { i = a - 6 + Math.floor(r() * (b - a + 14)); q = P_(i); var s = r() < .5 ? -1 : 1, d = s * (q.wall + 2.5 + r() * 15), low = r() < .3; if (low) d = (r() - .5) * q.wall * 2; chunksFly.push({ x: q.p.x + q.r.x * d, y: q.p.y + (low ? -7 - r() * 20 : -8 + r() * 20), z: q.p.z + q.r.z * d, ry: r() * 6, rx: r() * 6, sx: .6 + r() * 3.4, sy: .3 + r() * 1.2, sz: .6 + r() * 2.8, v: .2 + r() * .5 }); }
      var cm = new T.MeshStandardMaterial({ color: 0x31403b, metalness: .4, roughness: .6, emissive: 0x06281a }), im = c.inst(BX, cm, chunksFly, true); im.name = "Schwebende Trümmer"; var ob = new T.Group(); im.instanceMatrix.setUsage(35048);
      c.ticks.push(function (t, cam) { var c0 = chunksFly[0]; if (Math.hypot(cam.position.x - c0.x, cam.position.z - c0.z) > 420) return; chunksFly.forEach(function (f, n) { ob.position.set(f.x, f.y + Math.sin(t * f.v + n) * .8, f.z); ob.rotation.set(f.rx + t * f.v * .35, f.ry + t * f.v * .22, 0); ob.scale.set(f.sx, f.sy, f.sz); ob.updateMatrix(); im.setMatrixAt(n, ob.matrix); }); im.instanceMatrix.needsUpdate = true; });
      for (j = 0; j < 7; j++) sparksAt.push(P_(a - 1 + (j % 2 ? b - a + 2 : 0)).p.clone().add(new T.Vector3((r() - .5) * 14, -1.4, (r() - .5) * 14)));
    })();

    /* ================= 6 Kaskade: Straße in Stufen zwischen Wasserfällen aus Zeichen ================= */
    var fallM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: TU.t, kk: TU.k, gl: TU.gl, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(40, 900) } }, vertexShader: "attribute float br;varying vec2 v;varying vec3 w;varying float b;void main(){v=uv;w=position;b=br;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: ["uniform float t,kk;uniform sampler2D gl;uniform vec3 fogC;uniform vec2 fogR;varying vec2 v;varying vec3 w;varying float b;", GLSL_RAIN,
        "void main(){vec2 a=codeRain(gl,v,2.5,1.,t*2.2,.42),c=codeRain(gl,v+vec2(7.3,3.),1.15,2.,t*2.8,.62),e=codeRain(gl,v+vec2(1.7,9.),.55,3.,t*3.4,.72);float str=.5+.5*sin(v.x*1.9+sin(v.x*.7)*2.),wash=pow(.5+.5*sin(v.x*3.7+1.3*sin(v.y*.11+t*2.4)),6.)*.12;",
        " vec3 k=vec3(.004,.020,.012)+vec3(.04,.92,.26)*(a.x*1.25+c.x*.62*(.6+.6*str)+e.x*.26+wash)+vec3(.52,1.,.62)*(a.y*2.4+c.y*1.1+e.y*.4);k*=kk*b;float ds=distance(w,cameraPosition);k=mix(k,fogC,smoothstep(fogR.x,fogR.y,ds)*.9);gl_FragColor=vec4(k,1.);}"].join("\n") });
    function fallQuad(P0, F0, A, B, y0, y1, u0, u1, b) { var o = P0.p.length / 3; P0.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); P0.u.push(u0, y0, u1, y0, u1, y1, u0, y1); for (var e = 0; e < 4; e++) P0.b.push(b); P0.f.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    function fallMesh(P0, name) { var g = c.geo(P0.p, P0.u, P0.f); g.setAttribute("br", new T.Float32BufferAttribute(P0.b, 1)); var m = c.add(g, fallM); m.name = name; return m; }
    function pack() { return { p: [], u: [], b: [], f: [] }; }
    var veilM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: TU.t, kk: TU.k, gl: TU.gl }, vertexShader: "varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
      fragmentShader: ["uniform float t,kk;uniform sampler2D gl;varying vec2 v;varying vec3 w;", GLSL_RAIN, "void main(){vec2 a=codeRain(gl,v,.9,1.,t*3.,.34),c=codeRain(gl,v+vec2(3.3,1.),.42,2.,t*3.6,.4);float ds=distance(w,cameraPosition);gl_FragColor=vec4((vec3(.05,.9,.28)*(a.x+c.x*.5)+vec3(.5,1.,.65)*(a.y*1.6+c.y))*kk*.62*smoothstep(4.,16.,ds)*smoothstep(260.,120.,ds),1.);}"].join("\n") });
    (function cascade() {
      var o = own(), W = pack(), i0 = V(13.26), L = span(13.26, 14.56), r = rng(31), e;
      [-1, 1].forEach(function (s) { for (e = 0; e < L; ) { var n = 3 + Math.floor(r() * 3), q0 = P_(i0 + e), q1 = P_(i0 + Math.min(L, e + n)), inC = s > 0 && e + n > L - 24, off = 5.5 + r() * 7 + (inC ? 26 : 0), top = lerp(66, 40, e / L) + r() * 16, A = [q0.p.x + q0.r.x * s * (q0.wall + off), q0.p.z + q0.r.z * s * (q0.wall + off)], B = [q1.p.x + q1.r.x * s * (q1.wall + off), q1.p.z + q1.r.z * s * (q1.wall + off)], w = Math.hypot(B[0] - A[0], B[1] - A[1]);
          fallQuad(W, 0, A, B, DEEP * .7, top, e * 3 + s * 40, e * 3 + s * 40 + w, 1); /* Turm dahinter, oben die Kante, über die alles stürzt */
          var mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, F = frame(mx, 0, mz, -q0.r.x * s, -q0.r.z * s); o.b.box(F, 0, DEEP, -.4, w + .4, top - DEEP, 13, 0x101816, [r() < .5 ? 1 : 3, r(), 0]); o.b.box(F, 0, top - .6, .5, w + 1.2, 2.2, 14, 0x1c2723, [6, .3, 0]); o.g.box(F, 0, top - .8, .7, w + .4, .5, .3, 0xb8ffd0, 1.5); if (r() < .5) o.b.box(F, w * .5, DEEP, 1.2, 1.6, top - DEEP + 6, 2.4, 0x17201d, [6, .8, 0]); place(mx - (-q0.r.x * s) * 6, mz - (-q0.r.z * s) * 6, 7); mist.push([mx - q0.r.x * s * 2, q0.p.y - 9 - r() * 8, mz - q0.r.z * s * 2, 26 + r() * 16]);
          e += n; } });
      fallMesh(W, "Zeichenfall");
      /* helle Kante an jeder Stufe, Tore mit dünnem Schleier darüber */
      [13.41, 13.73].forEach(function (v, n) { i = V(v); q = P_(i); var F = fwd(i), w = q.wall + 1.2; for (var u = -3; u <= 3; u++) o.g.box(F, u * q.hw / 3.6, .06, .5, q.hw / 4.6, .05, .7, u % 2 ? 0xffb030 : 0xf4fff4, 1.2); [-1, 1].forEach(function (s) { o.b.box(F, s * w, -2, .8, 1.2, 14, 1.6, 0x1c2723, [6, .5, 0]); o.g.box(F, s * (w - .65), .8, .3, .1, 9.4, .6, 0xffb030, 1); }); o.b.box(F, 0, 11.4, .8, 2 * w + 1.2, 1.5, 1.6, 0x1c2723, [6, .5, 0], 1, { floor: true }); o.g.box(F, 0, 11.2, .3, 2 * w - 1.2, .14, .6, 0xd8ffe4, 1.4);
        var A = F(-w, 0, -.6), B = F(w, 0, -.6), y0 = q.p.y, pl = c.add(c.geo([A[0], y0, A[2], B[0], y0, B[2], B[0], y0 + 11.3, B[2], A[0], y0 + 11.3, A[2]], [0, 0, 2 * w, 0, 2 * w, 11.3, 0, 11.3], [0, 1, 2, 0, 2, 3]), veilM); pl.renderOrder = 3; pl.name = "Schleier"; });
      done(o, "Kaskade");
    })();

    /* ================= Abbruchkante: Schnitt durch die unteren Stadtebenen, mit den beiden Portalen ================= */
    var PORT = (function () { var a = V(TUNNEL[0]), q = P[a], sc = cuts[2], b = null; for (i = a - 6; i < a + 8; i++) if (P[i].p.z > rim(P[i].p.x)) { q = P[i]; break; } for (j = 0; j <= sc.N; j++) if (sc.P[j].p.z > rim(sc.P[j].p.x)) { b = sc.P[j]; break; } return [[q.p.x, q.p.y, q.wall + .6], [b.p.x, b.p.y, sc.WALL + 1.2]]; })();
    (function cliff() {
      var o = own(), W = pack(), r = rng(91), seg = [];
      for (var x = -1500; x < 1500;) { var fine = x > 500 && x < 620, w = fine ? 2 : 12 + Math.floor(r() * 14); if (!fine && x < 500 && x + w > 500) w = 500 - x; if (x < -250 && x + w > -250) w = -250 - x; seg.push([x, w, fine]); x += w; }
      seg.forEach(function (e, n) { var x = e[0], w = e[1], dz = e[2] ? 0 : (n * 7 % 4) * 1.6, z0 = rim(x) - .3 - dz, z1 = rim(x + w) - .3 - dz, kd = [n % 5 === 0 ? 6 : n % 5 === 3 ? 3 : 1, e[2] ? .4141 : r(), [0, 1, 0, 5][n % 4]], lo = null, hi = null, m = x + w / 2;
        if (P.some(function (q) { return q.via && Math.abs(q.p.z - rim(q.p.x)) < 6 && Math.abs(q.p.x - m) < q.wall + w / 2 && q.p.y < CITY + 3; }) && !e[2]) kd = [6, .3, 0];
        PORT.forEach(function (p) { if (Math.abs(m - p[0]) < p[2]) { lo = lo == null ? p[1] - 1.4 : Math.min(lo, p[1] - 1.4); hi = CITY - .1; } });
        function wall(y0, y1) { o.b.quad([x + w, y0, z1], [x, y0, z0], [x, y1, z0], [x + w, y1, z1], 0x1c2724, 1, kd, [x, y0 - DEEP, x + w, y1 - DEEP]); if (dz) { o.b.quad([x, y0, z0], [x, y0, rim(x) + .2], [x, y1, rim(x) + .2], [x, y1, z0], 0x141c1a, 1); o.b.quad([x + w, y0, rim(x + w) + .2], [x + w, y0, z1], [x + w, y1, z1], [x + w, y1, rim(x + w) + .2], 0x141c1a, 1); o.b.quad([x, y1, z0], [x, y1, rim(x)], [x + w, y1, rim(x + w)], [x + w, y1, z1], 0x141c1a, 1); } }
        if (lo == null) wall(DEEP, CITY); else { wall(DEEP, lo); if (hi < CITY - .3) wall(hi, CITY); }
        if (!e[2]) { for (var y = 0; y < 5; y++) if (r() < .55) { var F = frame(m, DEEP + 14 + y * 17 + r() * 6, z0, 0, -1); o.b.box(F, 0, 0, 1.4, w + 1, .9, 2.4, 0x17201d, null, 1, { floor: true }); o.g.box(F, 0, -.06, 1.46, w, .12, .08, HUE[n % 3], .9); } if (r() < .22) { fallQuad(W, 0, [x + w * .2, z0 - 1], [x + w * .8, z1 - 1], DEEP, CITY - 1, x, x + w * .6, .9); } if (r() < .3) { F = frame(m, DEEP, z0, 0, -1); o.b.drum(F, 0, 0, 1.4, 1, 1, CITY - DEEP - 3, 8, 0x26332f, [6, .4, 0]); } }
        F = frame(m, CITY, (z0 + z1) / 2, 0, -1); if (lo == null || hi < CITY + 1) { o.b.box(F, 0, -.4, .3, w + .02, 1.5, .5, 0x26332f); if (!e[2] || n % 2) o.g.box(F, 0, .8, .34, w * .9, .14, .08, 0x38ff94, .9); } });
      fallMesh(W, "Zeichenfall Kante");
      /* Portale: schwerer Rahmen, Bernsteinkante, Schrift */
      PORT.forEach(function (p, n) { var z = rim(p[0]) - .6, F = frame(p[0], p[1], z, 0, -1), w = p[2], h = CITY - p[1]; [-1, 1].forEach(function (s) { o.b.box(F, s * (w + .7), -3, 1.8, 1.9, h + 6, 3, 0x26332f, [6, .5, 0]); o.g.box(F, s * (w - .3), -.2, 1.84, .16, h + .2, .1, 0xffb030, 1.5); }); o.b.box(F, 0, h - .3, 1.8, 2 * w + 3.4, 3.4, 3, 0x26332f, [6, .5, 0], 1, { floor: true }); o.g.box(F, 0, h - .5, 1.84, 2 * w, .18, .1, 0xffb030, 1.5); if (!BK) label(n ? "WARTUNG" : "UNTERGRUND", F(0, h + 1.4, 1.95), Math.PI, n ? 9 : 13, 1.9, n ? "#ffb84a" : "#7dffc0"); });
      done(o, "Abbruchkante");
    })();

    /* ================= Auffangbecken: Pfeilerhalle über schwarzem Wasser, darin Hauptstrecke und Wartungsröhre ================= */
    var tubeAt = [];
    (function basin() {
      var a = V(BASIN[0]), b = V(BASIN[1]), sc = cuts[2], CS = 6, X0 = 340, Z0 = -148, nx = 50, nz = 26, cov = [], o = own(), YT = CITY - .5, YB = -19, r = rng(66);
      function dMain(x, z) { var d = 1e9, y = 0; for (var i = a - 2; i <= b; i++) { var q = P[i].p, e = Math.hypot(q.x - x, q.z - z) - P[i].wall; if (e < d) { d = e; y = q.y; } } return [d, y]; }
      function dCut(x, z) { var d = 1e9; for (var j = 0; j <= sc.N; j++) { var q = sc.P[j].p; d = Math.min(d, Math.hypot(q.x - x, q.z - z) - sc.WALL); } return d; }
      for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var x = X0 + (i + .5) * CS, z = Z0 + (j + .5) * CS; cov.push(z > rim(x) + 1 && x > P[b].p.x - 2 && Math.min(dMain(x, z)[0] - 8, dCut(x, z) - 6) < 0 ? 1 : 0); }
      function C_(i, j) { return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cov[j * nx + i]; }
      var wp = [], wi = [];
      for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) if (C_(i, j)) { var x0 = X0 + i * CS, z0 = Z0 + j * CS, x1 = x0 + CS, z1 = z0 + CS, bay = (i + j * 3) % 7 === 0; if (!bay) o.b.quad([x0, YT, z0], [x1, YT, z0], [x1, YT, z1], [x0, YT, z1], 0x1c2723, 1, [8, .2, 0], [x0, z0, x1, z1]); else { o.b.quad([x0, YT, z0], [x1, YT, z0], [x1, YT, z1], [x0, YT, z1], 0x050a08); o.g.quad([x0 + 1, YT - .05, z0 + 1], [x1 - 1, YT - .05, z0 + 1], [x1 - 1, YT - .05, z1 - 1], [x0 + 1, YT - .05, z1 - 1], 0x7dffb8, .55); }
        var u = wp.length / 3; wp.push(x0, YB + 2.4, z0, x1, YB + 2.4, z0, x1, YB + 2.4, z1, x0, YB + 2.4, z1); wi.push(u, u + 2, u + 1, u, u + 3, u + 2);
        [[0, -1, [x1, z0], [x0, z0]], [0, 1, [x0, z1], [x1, z1]], [-1, 0, [x0, z0], [x0, z1]], [1, 0, [x1, z1], [x1, z0]]].forEach(function (e) { if (C_(i + e[0], j + e[1])) return; var A = e[2], B = e[3]; if (z0 < rim(x0) + CS && e[1] < 0) return; var kd = (i * 5 + j * 3) % 4 === 0 ? [3, .1 + ((i * 7 + j) % 9) / 10, 0] : [8, .3, 0]; var mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if (dMain(mx, mz)[0] < 1.5) return; o.b.quad([B[0], YB, B[1]], [A[0], YB, A[1]], [A[0], YT, A[1]], [B[0], YT, B[1]], 0x232f2b, 1, kd, [A[0] + A[1], 0, B[0] + B[1], YT - YB]); });
        /* Rundpfeiler mit Lichtring */ var cx = x0 + 3, cz = z0 + 3; if (i % 3 === 1 && j % 3 === 1 && dMain(cx, cz)[0] > 2.4 && dCut(cx, cz) > 2.4) { var F = frame(cx, YB, cz, 0, 1); o.b.drum(F, 0, 0, 0, 1.2, 1.2, YT - YB, 12, 0x2c3a35, [8, .7, 0]); o.b.drum(F, 0, YT - YB - 2, 0, 1.2, 2.8, 2, 12, 0x2c3a35); for (var e = 0; e < 12; e++) { var p = PI2 * e / 12, s = PI2 * (e + 1) / 12; o.g.quad(F(1.26 * Math.sin(p), 7.4, 1.26 * Math.cos(p)), F(1.26 * Math.sin(s), 7.4, 1.26 * Math.cos(s)), F(1.26 * Math.sin(s), 7.9, 1.26 * Math.cos(s)), F(1.26 * Math.sin(p), 7.9, 1.26 * Math.cos(p)), 0x9dffc8, 1.3); } halos.green.push(F(0, 7.6, 0)); } }
      /* Wasser: spiegelt die Zeichenfälle als langgezogene Spuren */
      c.add(c.geo(wp, null, wi), new T.ShaderMaterial({ uniforms: { t: TU.t, kk: TU.k, gl: TU.gl }, vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: ["uniform float t,kk;uniform sampler2D gl;varying vec3 w;", GLSL_RAIN, "void main(){vec3 v=normalize(w-cameraPosition);vec2 rp=vec2(sin(w.x*.9+t*1.1)+sin(w.z*1.3-t*.8+w.x*.4),sin(w.z*.8+t*.9)+sin(w.x*1.5+t*1.2))*.5;float fr=pow(1.-abs(v.y),3.);vec2 a=codeRain(gl,vec2(w.x*.8+rp.x*.6,w.z+w.x*.3+rp.y*.8),2.2,4.,t*1.2,.4);vec3 k=vec3(.002,.012,.009)+vec3(.05,.7,.28)*(a.x*.30+a.y*.35)+vec3(.03,.34,.20)*fr*(.6+.4*rp.x);gl_FragColor=vec4(k*kk,1.);}"].join("\n") })).name = "Beckenwasser";
      /* Zeichenstrahlen aus der Decke, Gischt am Wasser */
      var W = pack(); [[536, -34], [470, -30], [430, -96], [500, -112], [588, -96], [420, -36]].forEach(function (e, n) { if (dMain(e[0], e[1])[0] < 3 || dCut(e[0], e[1]) < 3) return; for (var u = 0; u < 8; u++) { var p = PI2 * u / 8, s = PI2 * (u + 1) / 8, R0 = 1.7; fallQuad(W, 0, [e[0] + R0 * Math.sin(p), e[1] + R0 * Math.cos(p)], [e[0] + R0 * Math.sin(s), e[1] + R0 * Math.cos(s)], YB, YT, u * 1.34 + n * 20, u * 1.34 + 1.34 + n * 20, 1.2); } mist.push([e[0], YB + 4, e[1], 13]); }); if (W.f.length) fallMesh(W, "Zeichenstrahlen");
      deckRib(a, b - a + 1);
      /* Wartungsröhre: offene Rohrringe um die Nebenstrecke */
      for (j = 14; j < sc.N - 14; j += 3) { q = sc.P[j]; if (q.p.z < rim(q.p.x) - 2 || j > sc.outInner.cut - 3) continue; var F3 = frame(q.p.x, q.p.y, q.p.z, -q.t.x, -q.t.z), RR = 8.9; for (var u = 0; u < 12; u++) { var a0 = -.34 + (Math.PI + .68) * u / 12, a1 = -.34 + (Math.PI + .68) * (u + 1) / 12, p0 = F3(Math.cos(a0) * RR, .6 + Math.sin(a0) * 6.6, 0), p1 = F3(Math.cos(a1) * RR, .6 + Math.sin(a1) * 6.6, 0); if (p0[1] < YT + .6 || p1[1] < YT + .6) strut(p0, p1, j % 6 === 2 ? .62 : .3); } if (j % 6 === 2) { [-1, 1].forEach(function (s) { o.g.box(F3, s * 7.7, 1.2, .1, .12, 3.2, .4, 0xffb84a, 1.2); }); tubeAt.push(F3(0, 6, 0)); c.lights.push(F3(0, 5.8, 0).concat(new T.Color(0x7dffb8))); } }
      done(o, "Auffangbecken", false); c.addRoof(a, V(TUNNEL[1]));
    })();

    /* ================= 7 Chromnetz: gewachsener Tunnel aus flüssigem Metall, in der Mitte der Kern des Datenturms ================= */
    var coreG = null;
    (function web() {
      var a = V(WEB[0]) - 1, b = V(WEB[1]) + 1, M = MOB ? 18 : 26, wt = webTexture(), r = rng(17); c.sky.junk.push(wt);
      function hall(i) { return ss(V(17.02), V(17.4), i) * ss(V(18.42), V(18.1), i); }
      function prof(q, i, grow, lift) { var h = hall(i), W = q.wall + 1.1 + 9 * h + grow, H = 8.4 + 9.4 * h + grow * .9, out = [], w0 = .55 * Math.sin(i * .13) + .4 * Math.sin(i * .31 + 1); for (var j = 0; j <= M; j++) { var th = -.30 + (Math.PI + .60) * j / M, n = 1 + .06 * Math.sin(th * 5 + i * .17) + .05 * Math.sin(th * 3 - i * .11); out.push([-Math.cos(th) * W * (Math.sin(th) < .1 ? 1 : n) + w0 * Math.max(0, Math.sin(th)), lid(q.p.y - .2 + lift + Math.max(-1.6, Math.sin(th) * H * n)), j / M]); } return out; function lid(y) { var top = -.2 + grow / 6; return y > top - 3 ? top - 3 * Math.exp((top - 3 - y) / 3) : y; } /* bleibt unter dem Stadtboden */ }
      var U = { web: { value: wt }, t: TU.t, kk: TU.k, fogC: fallM.uniforms.fogC };
      var VS = "varying vec2 v;varying vec3 w,vn;void main(){v=uv;w=position;vn=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
      function shell(grow, lift, rep, thr, dim, name) { var m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({ rep: { value: new T.Vector3(rep[0], rep[1], rep[2]) }, thr: { value: thr }, dimK: { value: dim } }, U), vertexShader: VS,
        fragmentShader: ["uniform sampler2D web;uniform float t,kk,thr,dimK;uniform vec3 rep,fogC;varying vec2 v;varying vec3 w,vn;", GLSL_CHROME, "void main(){vec2 u=v*rep.xy+vec2(rep.z,0.);vec4 q=texture2D(web,u);float fw=fwidth(q.b);float a=smoothstep(thr+fw,thr-fw,q.b);if(a<.5)discard;vec3 V=normalize(w-cameraPosition);",
          " vec3 dx=dFdx(w),dy=dFdy(w);vec2 ux=dFdx(u),uy=dFdy(u);vec3 N=normalize(cross(dx,dy));if(dot(N,V)>0.)N=-N;float det=ux.x*uy.y-ux.y*uy.x;vec3 Tn=normalize((dx*uy.y-dy*ux.y)*sign(det)),B=normalize((dy*ux.x-dx*uy.x)*sign(det));vec2 nn=(q.rg*2.-1.)*1.25;vec3 n=normalize(N*max(.12,sqrt(max(0.,1.-dot(nn,nn))))+Tn*nn.x+B*nn.y);",
          " vec3 c=chrome(n,V,w,t)*dimK;float ds=distance(w,cameraPosition);c=mix(c,vec3(.0,.035,.03),smoothstep(26.,150.,ds)*.93);gl_FragColor=vec4(c*(.55+.45*kk),1.);}"].join("\n") }); var h = rib(a, b, function (q, i) { return prof(q, i, grow, lift); }, m); h.name = name; return h; }
      shell(0, 0, [2, .115, 0], .30, 1, "Chromnetz"); if (!MOB) shell(3.4, -.2, [2, .08, .37], .42, .5, "Chromnetz außen");
      /* dahinter Dunkel mit weichen grünen Kugeln */
      var glowU = { t: TU.t, kk: TU.k }, back = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: glowU, vertexShader: VS, fragmentShader: "uniform float t,kk;varying vec2 v;varying vec3 w,vn;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){vec2 p=vec2(v.x*7.,v.y*1.15);vec3 c=vec3(.0,.010,.009);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 i=floor(p)+vec2(float(x),float(y));float a=h(i),b=h(i+7.);if(a>.40)continue;vec2 o=i+.5+.34*vec2(sin(t*.23+a*20.),cos(t*.19+b*20.));vec2 d=(p-o)*vec2(1.,1.);float r=.30+.34*b,e=length(d)/r;c+=mix(vec3(.02,1.,.25),vec3(.10,1.,.70),b)*(smoothstep(1.,.55,e)*.62+exp(-e*e*1.3)*.34)*(.75+.25*sin(t*.8+a*30.));}float g=h(gl_FragCoord.xy*.7)*.07;gl_FragColor=vec4(c*(1.-g)*kk,1.);}" });
      rib(a, b, function (q, i) { return prof(q, i, MOB ? 3.2 : 6.6, -.4); }, back).name = "Grüne Tiefe";
      /* Boden neben der Straße: dunkles, glattes Metall */
      [-1, 1].forEach(function (s) { rib(a, b, function (q, i) { var h = hall(i); return [[s * (q.wall + .2), q.p.y - .1, 0], [s * (q.wall + 7 + 9 * h), q.p.y - .5, 1]]; }, back); });
      /* echte Rippen und Stränge: verdickte Bögen, die ineinander wachsen */
      var pos = [], nor = [], idx = [];
      function sweep(pts, rad, sides) { var o = pos.length / 3, n = pts.length; for (var e = 0; e < n; e++) { var A = pts[Math.max(0, e - 1)], B = pts[Math.min(n - 1, e + 1)], tx = B[0] - A[0], ty = B[1] - A[1], tz = B[2] - A[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; var ux = Math.abs(ty) > .9 ? 1 : 0, uy = ux ? 0 : 1, sx = uy * tz, sy = -ux * tz, sz = ux * ty - uy * tx; l = Math.hypot(sx, sy, sz); sx /= l; sy /= l; sz /= l; var vx = ty * sz - tz * sy, vy = tz * sx - tx * sz, vz = tx * sy - ty * sx; for (var g = 0; g < sides; g++) { var p = PI2 * g / sides, cs = Math.cos(p), sn = Math.sin(p), nx = sx * cs + vx * sn, ny = sy * cs + vy * sn, nz = sz * cs + vz * sn; pos.push(pts[e][0] + nx * rad[e], pts[e][1] + ny * rad[e], pts[e][2] + nz * rad[e]); nor.push(nx, ny, nz); if (e < n - 1) { var g1 = (g + 1) % sides; idx.push(o + e * sides + g, o + (e + 1) * sides + g, o + e * sides + g1, o + e * sides + g1, o + (e + 1) * sides + g, o + (e + 1) * sides + g1); } } } }
      var SD = MOB ? 6 : 9, ST = MOB ? 16 : 26; function onShell(i, u, inn) { var f = Math.floor(i), q = P_(f), h = hall(f), W = q.wall + .9 + 9 * h - inn, H = 8.3 + 9.4 * h - inn, th = -.25 + (Math.PI + .5) * u, d = -Math.cos(th) * W, y = q.p.y - .4 + Math.max(-1.2, Math.sin(th) * H), fr = (i - f) * k.dl; return [q.p.x + q.r.x * d + q.t.x * fr, y + q.t.y * fr, q.p.z + q.r.z * d + q.t.z * fr]; }
      for (i = a + 3, n = 0; i < b - 4; i += 4 + Math.floor(r() * 3), n++) { var pts = [], rad = [], tw = (r() - .5) * 9, ph = r() * 6, big = .30 + r() * .34; for (var e = 0; e <= ST; e++) { var u = e / ST; pts.push(onShell(clamp(i + tw * (u - .5) + 1.1 * Math.sin(u * 7 + ph), a, b - 1), u, .2 + .25 * Math.sin(u * 9 + ph))); rad.push(big * (.42 + 1.5 * Math.pow(Math.abs(u - .5) * 2, 2.6)) * (.85 + .25 * Math.sin(u * 13 + ph))); } sweep(pts, rad, SD);
        for (var m = 0; m < 2; m++) { var u0 = .14 + r() * .72, u1 = clamp(u0 + (r() - .5) * .4, .08, .92), ln = 5 + r() * 8; pts = []; rad = []; for (e = 0; e <= 12; e++) { var f = e / 12; pts.push(onShell(clamp(i + ln * f, a, b - 1), lerp(u0, u1, f) + .03 * Math.sin(f * 6), .15 + .5 * Math.sin(f * Math.PI))); rad.push(.13 + .34 * Math.pow(Math.abs(f - .5) * 2, 2)); } sweep(pts, rad, 6); } }
      /* Kern: grüne Kugeln im Käfig aus Chrom, darüber die Wurzel des Turms */
      var i1 = V(17.72), cp = P[i1].p, core = [cp.x, cp.y + 13.4, cp.z]; for (e = 0; e < 14; e++) { var an = PI2 * e / 14 + r() * .3, el = (r() - .5) * 1.2, end = onShell(i1 + (r() - .5) * 20, .16 + .68 * ((Math.sin(an) + 1) / 2), .1), mid = [core[0] + Math.cos(an) * 6.2, core[1] + el * 3.4, core[2] + Math.sin(an) * 6.2], st = [core[0] + Math.cos(an) * 1.2, core[1] + (e % 2 ? 4.8 : -4.6), core[2] + Math.sin(an) * 1.2]; pts = []; rad = []; for (m = 0; m <= 18; m++) { f = m / 18; pts.push([0, 1, 2].map(function (z) { return (1 - f) * (1 - f) * st[z] + 2 * f * (1 - f) * (mid[z] * 1.35 - (st[z] + end[z]) * .175) + f * f * end[z]; })); rad.push(.22 + .6 * f * f); } sweep(pts, rad, SD); }
      var gm = c.geo(pos, null, idx); gm.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); var cm = new T.ShaderMaterial({ uniforms: { t: TU.t, kk: TU.k }, vertexShader: VS.replace("v=uv;", "v=vec2(0.);"), fragmentShader: "uniform float t,kk;varying vec2 v;varying vec3 w,vn;\n" + GLSL_CHROME + "\nvoid main(){vec3 V=normalize(w-cameraPosition),n=normalize(vn);vec3 c=chrome(n,V,w,t);float ds=distance(w,cameraPosition);c=mix(c,vec3(.0,.035,.03),smoothstep(30.,170.,ds)*.92);gl_FragColor=vec4(c*(.6+.4*kk),1.);}" }), mesh = c.add(gm, cm); mesh.name = "Chromstränge";
      coreG = new T.Group(); var cg = new T.ShaderMaterial({ uniforms: { t: TU.t, kk: TU.k, s: { value: 0 } }, vertexShader: "uniform float t;varying vec3 vn,w;void main(){vn=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: "uniform float t,kk;varying vec3 vn,w;void main(){float f=abs(dot(normalize(w-cameraPosition),normalize(vn)));vec3 c=mix(vec3(.01,.35,.10),vec3(.25,1.6,.55),pow(f,1.6))*(1.1+.25*sin(t*1.7+w.x));gl_FragColor=vec4(c*(.5+.5*kk),1.);}" });
      [[0, 0, 0, 3.1], [2.6, 1.4, .8, 1.9], [-2.4, -.9, 1.5, 2], [.6, 2.7, -1.9, 1.6], [-1, -2.6, -1.6, 1.5]].forEach(function (s) { var m = new T.Mesh(new T.SphereGeometry(s[3], 22, 16), cg); m.position.set(s[0], s[1], s[2]); coreG.add(m); }); coreG.position.set(core[0], core[1], core[2]); c.group.add(coreG); halos.big.push(core); c.lights.push([core[0], core[1] - 3, core[2], new T.Color(0x40ff90)]);
      c.ticks.push(function (t) { coreG.rotation.y = t * .3; coreG.position.y = core[1] + Math.sin(t * .8) * .5; });
    })();

    /* ================= 8 Station Null: grüne Röhre mit ovalen Leuchten, Bahnsteig links, Zug rechts ================= */
    var train = null;
    (function station() {
      var a = V(STATION[0]), b = V(STATION[1]), o = own(), OW = 11.2, PH = .95; c.zone(a, b, "bahn");
      function wide(q) { return Math.max(OW, q.wall + 2.6); }
      var tt = c.tex(cv(1024, 1024, function (x, w, h) { /* x quer über das Gewölbe, y längs 12 m */
        var g = x.createLinearGradient(0, 0, w, 0); [[0, "#0a2414"], [.1, "#1c5a30"], [.24, "#48a85c"], [.36, "#3c9a54"], [.5, "#58c070"], [.64, "#3c9a54"], [.76, "#48a85c"], [.9, "#1c5a30"], [1, "#0a2414"]].forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, w, h); var r = rng(12), i;
        for (i = 0; i < 6; i++) { var y = i * h / 6; x.fillStyle = "#06180ccc"; x.fillRect(w * .30, y - 5, w * .40, 10); x.fillStyle = "#a8ffb430"; x.fillRect(w * .30, y + 5, w * .40, 4); }
        [.30, .40, .5, .60, .70].forEach(function (u) { x.fillStyle = "#06180cc0"; x.fillRect(w * u - 4, 0, 8, h); });
        for (i = 0; i < 2; i++) { [.20, .80].forEach(function (u) { var y = (i + .5) * h / 2, q = x.createRadialGradient(w * u, y, 20, w * u, y, 240); q.addColorStop(0, "#e8ffd8d0"); q.addColorStop(.35, "#90f09870"); q.addColorStop(1, "#40a05000"); x.fillStyle = q; x.fillRect(w * u - 240, y - 240, 480, 480); }); }
        for (i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? "#00080426" : "#e0ffe010"; x.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); }
      }), 1, 1); tt.anisotropy = 8;
      var tm = new T.MeshStandardMaterial({ map: tt, emissive: 0xffffff, emissiveMap: tt, roughness: .55, side: T.DoubleSide, envMapIntensity: .2 }); emis.push([tm, .82]);
      rib(a, b, function (q, i) { var W = wide(q), y = q.p.y; return [[-W, y - .6, 0], [-W - .3, y + 2.6, .10], [-W + 1, y + 5.4, .20], [-W + 3.8, y + 7.9, .30], [-W * .36, y + 9.3, .40], [0, y + 9.7, .5], [W * .36, y + 9.3, .60], [W - 3.8, y + 7.9, .70], [W - 1, y + 5.4, .80], [W + .3, y + 2.6, .90], [W, y - .6, 1]]; }, tm, 12).name = "Stationsgewölbe";
      /* ovale Leuchten auf beiden Schultern */
      var eA = new T.Vector3(), eB = new T.Vector3(), eC = new T.Vector3(), eM4 = new T.Matrix4(), eE = new T.Euler(), egg = new T.SphereGeometry(1, 20, 14), ec = [], ep = egg.attributes.position; for (i = 0; i < ep.count; i++) { var e = Math.hypot(ep.getX(i) * .9, ep.getY(i)), f = Math.pow(clamp(1 - e * .62, 0, 1), .8); ec.push(.50 + .75 * f, .78 + .62 * f, .42 + .60 * f); } egg.setAttribute("color", new T.Float32BufferAttribute(ec, 3)); var eggs = [], ringsL = [], len = (b - a) * k.dl, st = Math.floor(len / 6);
      for (n = 0; n < st; n++) { var fi = a + (n * 6 + 3) / k.dl, fl = Math.floor(fi); q = P_(fl); var W = wide(q), ax = (fi - fl) * k.dl; [-1, 1].forEach(function (s) { var d = s * (W - 1.15), x = q.p.x + q.r.x * d + q.t.x * ax, z = q.p.z + q.r.z * d + q.t.z * ax, y = q.p.y + 5.35 + q.t.y * ax; eA.set(q.t.x * -s, 0, q.t.z * -s).normalize(); eC.set(-q.r.x * s * .90, -.43, -q.r.z * s * .90).normalize(); eB.crossVectors(eC, eA).normalize(); eE.setFromRotationMatrix(eM4.makeBasis(eA, eB, eC)); var base = { x: x, y: y, z: z, rx: eE.x, ry: eE.y, rz: eE.z }; eggs.push(Object.assign({ sx: 1.72, sy: 2.36, sz: .7 }, base)); ringsL.push(Object.assign({ sx: 1.98, sy: 2.62, sz: .42 }, base)); halos.white.push([x - q.r.x * s * 1.4, y, z - q.r.z * s * 1.4]); if (n % 2 === (s > 0 ? 1 : 0)) c.lights.push([x - q.r.x * s * 4, y + .4, z - q.r.z * s * 4, new T.Color(0xa8ff9a).multiplyScalar(.7)]); }); }
      var em = new T.MeshBasicMaterial({ vertexColors: true }); eggM.push(em); c.inst(egg, em, eggs); c.inst(new T.SphereGeometry(1, 20, 10), new T.MeshStandardMaterial({ color: 0x173424, roughness: .5 }), ringsL);
      /* Bahnsteig links, Gleistrog rechts, nur im schmalen Teil */
      var p0 = V(19.98), p1 = V(21.42), L = p1 - p0, pav = KIT.pbr("platten", { color: 0x5c7a64, side: T.DoubleSide, emissive: 0x0c2a14 }, 4, 2.4, .8);
      rib(p0, p1, function (q) { var w = q.wall + .42, y = q.p.y; return [[-OW - .2, y + PH, 0], [-w - .3, y + PH, .9], [-w - .24, y + PH - .1, .92], [-w - .2, y - .4, 1]]; }, pav, 5);
      rib(p0, p1, function (q) { var w = q.wall + .42, y = q.p.y; return [[w, y - .2, 0], [w + .1, y - 1.3, .2], [OW + .4, y - 1.3, 1]]; }, pav, 5);
      for (i = p0 + 2, n = 0; i < p1; i += 2, n++) { var F = fwd(i), w2 = P_(i).wall + .5; o.g.box(F, -w2 - .5, PH + .01, 0, .3, .03, 5.6, 0xf4ffe0, .8); if (n % 5 === 0) { /* Glasschutzwand, dahinter Schattenrisse Wartender */ o.b.box(F, -w2 - .8, PH, .1, .12, 2.7, .12, 0x24352c); o.b.box(F, -w2 - .8, PH + 2.6, 2.4, .1, .12, 5, 0x24352c); } if (n % 7 === 3 && P_(i).wall < 7.6) { o.b.box(F, -OW + 1.2, PH, .6, .5, 1.8, 1.4, 0x0c1a12); [[-.2, .3], [.1, -.8], [-.5, -1.9]].forEach(function (m, u) { if ((n + u) % 3 === 0) return; o.b.drum(F, -OW + 2.6 + m[0], PH, m[1], .24, .17, 1.35, 7, 0x050c08); o.b.drum(F, -OW + 2.6 + m[0], PH + 1.38, m[1], .12, .12, .28, 7, 0x050c08); }); }
        if (n % 9 === 5) { /* Anzeigetafel */ o.b.box(F, 0, 6.6, .2, 7.4, 1.3, .3, 0x0a100c, null, 1, { floor: true }); [-1, 1].forEach(function (s) { o.b.box(F, s * 3, 7.8, .1, .08, 1.6, .08, 0x1a2a20); o.g.quad(F(s * 1.8 - 1.6, 6.8, .22), F(s * 1.8 + 1.6, 6.8, .22), F(s * 1.8 + 1.6, 7.7, .22), F(s * 1.8 - 1.6, 7.7, .22), 0xffb868, 1.1, T_AD[2]); }); }
        o.g.box(F, P_(i).wall + 1.6, -1.2, 0, .12, .12, 6.1, 0x3a8a5a, .5); o.b.box(F, P_(i).wall + 3.4, -1.25, 0, .14, .16, 6.1, 0x8aa898); }
      label("STATION NULL", fwd(V(19.86))(0, 7.4, 0), P_(V(19.86)).h + Math.PI + (BK ? Math.PI : 0), 12, 1.7, "#d8ffc8"); 
      done(o, "Station", false);
      /* Übergang vom Chrom zur Station */ var cr = own(), Fc = fwd(a), Wc = wide(P_(a)); [-1, 1].forEach(function (s) { cr.b.box(Fc, s * (Wc + 2.6), -2, 1, 5.4, 14, 2, 0x17241d, [8, .4, 0]); cr.g.box(Fc, s * (Wc - .1), 0, 1.04, .16, 8, .1, 0xa8ff9a, 1); }); cr.b.box(Fc, 0, 9, 1, 2 * Wc + 10, 5, 2, 0x17241d, [8, .4, 0], 1, { floor: true }); done(cr, "Stationstor", false);
      /* Zug: fährt neben der Straße her */
      var wp = [], wu = [], tb = own(), Ft = function (x, y, z) { return [x, y, z]; }, CAR = 21; for (n = 0; n < 4; n++) { var z = n * (CAR + .8); tb.b.box(Ft, 0, .1, z, 2.9, 3.2, CAR, 0x24332d, [6, .4 + n * .1, 0], 1, { floor: true }); [-1, 1].forEach(function (s) { var y0 = 1.02, y1 = 2.9, za = z - .4, zb = z - CAR + .4; wp.push(s * 1.475, y0, za, s * 1.475, y0, zb, s * 1.475, y1, zb, s * 1.475, y0, za, s * 1.475, y1, zb, s * 1.475, y1, za); wu.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); tb.g.box(Ft, s * 1.47, .6, z, .04, .12, CAR, 0x38ff94, 1); }); } tb.g.box(Ft, 0, .7, 3 * (CAR + .8) + .06, 2.2, .3, .08, 0xf4fff0, 2);
      train = new T.Group(); [[tb.b, cityM], [tb.g, glowM]].forEach(function (e) { var m = e[0].mesh(e[1]); if (m) { m.frustumCulled = false; train.add(m); } });
      /* Fensterband mit beleuchtetem Innenraum: Haltestangen, Sitze, Umrisse der Fahrgäste, zwei Doppeltüren je Wagen */
      var wt = c.tex(cv(2048, 192, function (x, w, h) { x.fillStyle = "#101c17"; x.fillRect(0, 0, w, h); var r = rng(77), i, j; function pane(a, b, y0, y1) { x.save(); x.beginPath(); x.rect(a, y0, b, y1 - y0); x.clip(); var g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#f4ffe4"); g.addColorStop(.14, "#d2f8bc"); g.addColorStop(.5, "#7fc48a"); g.addColorStop(1, "#2f6a48"); x.fillStyle = g; x.fillRect(a, y0, b, y1 - y0); x.fillStyle = "#fbfff2"; x.fillRect(a, y0 + 8, b, 9); x.fillStyle = "#1b3a2a"; for (j = 0; j < 3; j++) x.fillRect(a + 14 + j * 74 + r() * 12, y0, 5, y1 - y0); for (j = 0; j < 4; j++) { if (r() < .38) continue; var px = a + 18 + j * b / 4 + r() * 14, hh = 58 + r() * 40, ph = y1 - hh; x.fillStyle = r() < .5 ? "#0b1c14" : "#12291d"; x.beginPath(); x.ellipse(px, ph, 10.5, 13, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect(px - 21, ph + 14, 42, hh, 13); x.fill(); } x.restore(); }
        for (i = 0; i < 8; i++) { var a = 16 + i * 254, door = i === 2 || i === 5; if (door) { x.fillStyle = "#22382e"; x.fillRect(a - 4, 4, 240, h - 8); pane(a + 10, 100, 24, h - 16); pane(a + 122, 100, 24, h - 16); x.fillStyle = "#ffb85a"; x.fillRect(a + 60, 8, 112, 7); } else pane(a, 232, 20, h - 34); }
        x.fillStyle = "#38ff94"; x.fillRect(0, h - 9, w, 4); }), 1, 1), wg = new T.BufferGeometry(); wt.anisotropy = 8; wg.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); wg.setAttribute("uv", new T.Float32BufferAttribute(wu, 2)); var wm = new T.Mesh(wg, new T.MeshBasicMaterial({ map: wt, side: T.DoubleSide })); wm.frustumCulled = false; train.add(wm); c.group.add(train); var p2 = V(20.25), A = P[p2].p, B = P[V(21.3)].p, dx = B.x - A.x, dz = B.z - A.z, D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D, TL = 4 * CAR + 3; train.rotation.y = Math.atan2(ux, uz); train.name = "Zug"; train.children.forEach(function (m) { m.name = "Zug"; });
      /* Der Zug hält auf der Röhre mit: seine Position hängt an der Kamera, fällt langsam zurück oder zieht davon */
      c.ticks.push(function (t, cam) { var s = (cam.position.x - A.x) * ux + (cam.position.z - A.z) * uz, near = cam.position.y < -4 && Math.abs(cam.position.z - 108) < 26, u; u = clamp(BK ? s - 60 + 46 * Math.sin(t * .33) : s + 8 + 46 * Math.sin(t * .33), CAR + 1, D - TL + CAR); if (!near) u = BK ? D - TL + CAR : CAR + 1; var yy = P_(p2).p.y - 1.1; train.position.set(A.x + ux * u - uz * -9.35 * -1, yy, A.z + uz * u + ux * 9.35); });
      /* Röhre endet in zwei dunklen Mündungen */ [[p0, 1], [p1, -1]].forEach(function (z) { var F = fwd(z[0]), w = P_(z[0]).wall; });
    })();

    /* ================= Rampe hinauf in die Stadt ================= */
    (function rampUp() {
      var a = V(STATION[1]), b = a; while (P_(b).pit || P_(b).tun) b++; var o = own();
      var wt = c.tex(cv(512, 256, function (x, w, h) { x.fillStyle = "#1a2622"; x.fillRect(0, 0, w, h); x.fillStyle = "#0e1613"; for (var i = 0; i < 512; i += 64) x.fillRect(i, 0, 3, h); x.fillStyle = "#38ff94"; x.fillRect(0, 60, w, 6); x.strokeStyle = "#ffb84a"; x.lineWidth = 11; for (i = 0; i < 4; i++) { x.beginPath(); x.moveTo(40 + i * 128, 206); x.lineTo(76 + i * 128, 166); x.lineTo(40 + i * 128, 126); x.stroke(); } x.fillStyle = "#7dffd0"; x.fillRect(0, 0, w, 8); }), 1, 1), wm = KIT.pbr("beton", { map: wt, emissive: 0xffffff, emissiveMap: wt, side: T.DoubleSide, envMapIntensity: .4 }, 4, 1, .8); emis.push([wm, .8]);
      var pav = KIT.pbr("platten", { color: 0x2c3a35, side: T.DoubleSide }, 6, 3, .8);
      [-1, 1].forEach(function (s) { var m = rib(a, b, function (q) { var d = s * (q.wall + .5); return [[d, q.p.y - .6, 0], [d, CITY + .9, 1]]; }, wm, 1), uv = m.geometry.attributes.uv; for (var e = 0; e < uv.count; e++) { var hh = CITY + 1.5 - P_(a + (e >> 1)).p.y; uv.setXY(e, (BK ? -1 : 1) * (a + (e >> 1)) * k.dl / 24, e % 2 ? 1 : 1 - Math.min(1, hh / 9)); }
        rib(a - 1, b + 1, function (q) { var d = q.wall + .5; return s > 0 ? [[d, CITY + .9, 0], [d + .5, CITY + .9, .1], [d + .55, CITY + .05, .2], [d + 15, CITY + .04, 1]] : [[-d - 15, CITY + .04, 1], [-d - .55, CITY + .05, .2], [-d - .5, CITY + .9, .1], [-d, CITY + .9, 0]]; }, pav); });
      var F = function (x, h, u) { return fwd(a)(-x, h, -u); }, W = Math.max(11.2, P_(a).wall + 2.6) + .4, y = P_(a).p.y, t = CITY + 3.4 - y, H = 9.2; o.b.box(F, 0, H, 1, 2 * W + 12, Math.max(1, t - H), 2, 0x26332f, [6, .4, 0], 1, { floor: true }); [-1, 1].forEach(function (s) { o.b.box(F, s * (W + 2), -.6, 1, 4.4, H + .6, 2, 0x26332f, [8, .4, 0]); o.b.box(F, s * (W - .8), -.6, .9, 2.4, H + .6, 1, 0x26332f, [8, .3, 0]); o.g.box(F, s * (W - 2.1), 0, .94, .16, H, .1, 0xa8ff9a, 1.2); }); o.g.box(F, 0, H - .1, 1.04, 2 * W - 4, .18, .1, 0xa8ff9a, 1.2); if (BK) label("STATION NULL ↓", F(0, H + 1.6, 1.1), P_(a).h, 13, 1.7, "#d8ffc8");
      rib(a - 3, a + 1, function (q) { var d = q.wall + 15; return [[-d, CITY + .05, 0], [d, CITY + .05, 1]]; }, pav); done(o, "Rampe");
    })();

    /* ================= Abkürzungen: Lichthof, Dachkante, Aufgang B ================= */
    function fits(F, x, L, id, r) { for (var e = 0; e < 3; e++) { var p = F(x, 0, -L * e / 2); if (!clear(p[0], p[2], r == null ? 1 : r, id)) return false; } return true; }
    (function lichthof() { /* mitten durch ein Großraumbüro: Deckenraster, Schreibtische, flimmernde Bildschirme */
      var sc = cuts[0], a = sc.inInner.cut + 3, b = sc.outInner.cut - 7, o = own(), W = sc.WALL + 1.2, H = 5.9, stp = 3;
      for (j = a, n = 0; j < b; j += stp, n++) { var p = sc.P[j], e = sc.P[Math.min(sc.N, j + stp)], L = Math.hypot(e.p.x - p.p.x, e.p.z - p.p.z), F = frame(p.p.x, p.p.y, p.p.z, -p.t.x, -p.t.z), F2 = frame(e.p.x, e.p.y, e.p.z, -e.t.x, -e.t.z), WL = [-1, 1].map(function (s) { return fits(F, s * (W + 8), L, 0, 1.2) ? 13 : 1.4; });
        o.b.quad(F(-W - WL[0], H, 0), F2(-W - WL[0], H, 0), F2(W + WL[1], H, 0), F(W + WL[1], H, 0), 0xffffff, 1, [7, .3, 0]); o.b.quad(F(-W - WL[0], H + .5, 0), F(W + WL[1], H + .5, 0), F2(W + WL[1], H + .5, 0), F2(-W - WL[0], H + .5, 0), 0x17201d);
        [-1, 1].forEach(function (s, m) { var w = WL[m], x = s * (W + w); if (n % 2 === 0) o.b.box(F, s * (W + .2), -.3, .3, .6, H + .3, .6, 0xb8c8bc); if (w < 5) { o.b.box(F, s * (W + 1.1), -.4, 0, .3, H + 1, L + .1, 0x101816, [4, .6, 1]); return; }
          o.b.quad(F(s * (W - .9), -.05, 0), F(x, -.05, 0), F2(x, -.05, 0), F2(s * (W - .9), -.05, 0), 0x33423b); o.b.quad(F(x, -.1, 0), F2(x, -.1, 0), F2(x, H, 0), F(x, H, 0), 0x1c2824, 1, [6, .3 + n * .01, 0], [n * L, 0, n * L + L, H]); place(F(x - s * 6, 0, -L / 2)[0], F(x - s * 6, 0, -L / 2)[2], 5);
          /* Schreibtische mit Röhrenbildschirmen */ [2.6, 6.2, 9.8].forEach(function (d, u) { var X = s * (W + d); o.b.box(F, X, .72, -2, 1.5, .07, 3.4, 0x5a6a60); o.b.box(F, X, 0, -2, 1.3, .72, .1, 0x2c3a34); o.b.box(F, X, .79, -3.1, .66, .56, .6, 0x222c28); o.g.quad(F(X - s * .34, .86, -3.56), F(X - s * .34, .86, -3.24), F(X - s * .34, 1.26, -3.24), F(X - s * .34, 1.26, -3.56), 0x58ffa0, 1.4); o.b.box(F, X - s * 1, 0, -3.2, .5, 1, .5, 0x141c19); if ((n + u) % 2) { o.b.box(F, X, 0, -5.4, 3, 1.5, .08, 0x44544b); } }); }); }
      /* Aufbau darüber und Stirnseiten */
      [[a, 1], [Math.min(b, sc.N), -1]].forEach(function (z) { var p = sc.P[z[0]], F0 = frame(p.p.x, p.p.y, p.p.z, -p.t.x, -p.t.z), F = z[1] > 0 ? F0 : function (x, y, u) { return F0(-x, y, -u); }; o.b.box(F, 0, H - .1, .5, 2 * W + 2, 2.4, 1, 0x1c2723, [6, .4, 0], 1, { floor: true }); o.g.box(F, 0, H - .2, .56, 2 * W, .14, .1, 0xd0ff80, 1.2); [-1, 1].forEach(function (s) { o.b.box(F, s * (W + .3), -.4, .5, .8, H + .6, 1, 0x2c3a35); }); if (z[1] > 0 !== BK) label("LICHTHOF", F(0, H + 1.1, .56), p.h + Math.PI, 8, 1.4, "#d8ffb0"); });
      var mid = sc.P[Math.round((a + b) / 2)], Fm = frame(mid.p.x, 0, mid.p.z, -mid.t.x, -mid.t.z), hh = 58; if (true) { o.b.box(Fm, 0, mid.p.y + H + .6, 22, 25, hh, 46, 0x24322e, [2, .5311, 0], 1, { floor: true }); crown(function (x, y, z) { return Fm(x, y, z + 22); }, 25, 46, mid.p.y + H + .6 + hh, o, .31, 0); }
      done(o, "Lichthof");
    })();
    (function rooftops() { /* Dachkante: Türme aus dem Abgrund, die Straße läuft über ihre Dächer */
      var sc = cuts[1], a = sc.inInner.cut + 3, b = sc.outInner.cut - 3, o = own(), m = 0; for (j = a; j < b; j += 6, m++) {
        var p = sc.P[j], e = sc.P[Math.min(sc.N, j + 6)], L = Math.hypot(e.p.x - p.p.x, e.p.z - p.p.z) + .3, dx = (e.p.x - p.p.x) / L, dz = (e.p.z - p.p.z) / L, F = frame(p.p.x, 0, p.p.z, -dx, -dz), lo = 1e9; for (var u = j; u <= j + 6; u++) { var k0 = sc.P[Math.min(sc.N, u)], x = (u - sc.lip) * sc.dl * 1; lo = Math.min(lo, k0.p.y - (sc.lip ? 3.65 * ss(-41, 0, x) * ss(68, 0, x) : 0)); } lo -= 1.7;
        var wL = 6 + (m * 7 % 5) * 1.8, wR = 6 + (m * 11 % 5) * 1.8, seed = R(), okL = fits(F, -(sc.WALL + wL), L, 1), okR = fits(F, sc.WALL + wR, L, 1); if (!okL) wL = .6; if (!okR) wR = .6;
        o.b.box(F, (wR - wL) / 2, DEEP, 0, sc.WALL * 2 + wL + wR, lo - DEEP, L, 0x22302b, [[1, 3, 1, 2][m % 4], seed, m % 3], 1, { roof: 0x26332e });
        [[-1, wL, okL], [1, wR, okR]].forEach(function (z) { if (!z[2]) return; var s = z[0], x = s * (sc.WALL + z[1] / 2 + .4); o.b.box(F, s * (sc.WALL + z[1] - .2), lo, 0, .3, .9, L, 0x33423c); o.g.box(F, s * (sc.WALL + z[1] - .02), lo + .74, 0, .1, .12, L, HUE[m % 3]);
          if (m % 3 === 0) { o.b.box(F, x, lo, -3, 3, 2.4, 4, 0x3c4e47, [6, .2, 0]); o.b.box(F, x, lo + 2.4, -4, 1.4, .5, 1.6, 0x18211d); vents.push(F(x, lo + 2.8, -5)); } else if (m % 3 === 1) { [0, 1, 2].forEach(function (u) { o.b.box(F, x + (u - 1) * 1.5, lo, -4 - u * 3, .14, 5 + u * 2.4, .14, 0x4a5c54); o.b.box(F, x + (u - 1) * 1.5, lo + 4 + u * 2, -3.9 - u * 3, 1.6, .1, 1.1, 0x4a5c54); }); } else { o.b.box(F, x, lo + 1.4, -7, 5, 2.9, .3, 0x0a100e); o.g.quad(F(x - 2.4, lo + 1.6, -6.95), F(x + 2.4, lo + 1.6, -6.95), F(x + 2.4, lo + 4, -6.95), F(x - 2.4, lo + 4, -6.95), 0xffffff, 1.1, T_AD[m % 12]); } });
        var g = F(0, 0, -L / 2); place(g[0], g[2], 13); }
      var g1 = sc.P[sc.lip + 7], F2 = frame(g1.p.x, g1.p.y + 1.6, g1.p.z, -g1.t.x, -g1.t.z); [-1, 1].forEach(function (s) { o.b.box(F2, s * 6.7, -6, .2, .4, 9.4, .4, 0x4a5c54); }); o.g.box(F2, 0, 3, .2, 13.8, .34, .4, 0xffb030, 1.4); done(o, "Dachkante", false);
      for (j = a; j < b; j += 9) sc.lanterns.push(c.scAt(sc, j, j % 2 ? 5 : -5, 5));
    })();
    (function aufgang() { /* Eingangshalle der Station: Rolltreppen seitlich, Glasfront zum Boulevard */
      var sc = cuts[3], a = sc.inInner.cut + 4, b = sc.outInner.cut - 3, o = own(), W = sc.WALL + 1.2, H = 6.2, stp = 3, y0 = 0; for (j = a, n = 0; j < b; j += stp, n++) { var p = sc.P[j], e = sc.P[Math.min(sc.N, j + stp)], L = Math.hypot(e.p.x - p.p.x, e.p.z - p.p.z), F = frame(p.p.x, p.p.y, p.p.z, -p.t.x, -p.t.z), F2 = frame(e.p.x, e.p.y, e.p.z, -e.t.x, -e.t.z), WL = [-1, 1].map(function (s) { return fits(F, s * (W + 6), L, 3, 1.2) ? 9.5 : 1.2; });
        var arch = function (Q, u) { return [Q(-W - WL[0], H - .6, 0), Q(-W * .55, H + 1.7, 0), Q(W * .55, H + 1.7, 0), Q(W + WL[1], H - .6, 0)][u]; }; for (var u = 0; u < 3; u++) { o.b.quad(arch(F, u), arch(F2, u), arch(F2, u + 1), arch(F, u + 1), u === 1 ? 0xffffff : 0x3a5a46, 1, u === 1 ? [7, .3, 0] : [8, .3, 0], [0, n * L, 8, n * L + L]); }
        [-1, 1].forEach(function (s, m) { var w = WL[m], x = s * (W + w); if (n % 2 === 0) { o.b.box(F, s * (W + .2), -.4, .3, .8, H + .6, .8, 0x3c5a48); o.g.box(F, s * (W - .22), .8, .1, .06, H - 2, .3, 0xa8ff9a, 1); } o.b.quad(F(x, -1, 0), F2(x, -1, 0), F2(x, H, 0), F(x, H, 0), 0x2c4436, 1, [8, .2, 0], [n * L, 0, n * L + L, H]);
          if (w > 5) { place(F(x - s * 5, 0, -L / 2)[0], F(x - s * 5, 0, -L / 2)[2], 4.6); /* Rolltreppe: Rampe mit Stufen und leuchtendem Handlauf */ [3.2, 6.6].forEach(function (d, m) { var X = s * (W + d); for (var g = 0; g < 6; g++) o.b.box(F, X, -1 + ((g + n * 6 + m * 3) % 18) * .16, -g * L / 6, 1.6, .3, L / 6 + .02, g % 2 ? 0x24302b : 0x384a42); [-1, 1].forEach(function (t) { o.g.box(F, X + t * .95, 1.1 + ((n * 6 + m * 3) % 18) * .16, 0, .08, .08, L, 0x7dffb8, .9); }); }); } }); }
      [[a, 1], [b, -1]].forEach(function (z) { var p = sc.P[z[0]], F0 = frame(p.p.x, p.p.y, p.p.z, -p.t.x, -p.t.z), F = z[1] > 0 ? F0 : function (x, y, u) { return F0(-x, y, -u); }; o.b.box(F, 0, H - .2, .6, 2 * W + 6, 4, 1.2, 0x26332f, [6, .4, 0], 1, { floor: true }); o.g.box(F, 0, H - .3, .66, 2 * W, .16, .1, 0xa8ff9a, 1.4); [-1, 1].forEach(function (s) { o.b.box(F, s * (W + .6), -.6, .6, 1.4, H + 1, 1.2, 0x26332f, [6, .4, 0]); }); label((z[1] > 0) !== BK ? "AUFGANG B" : "STATION NULL", F(0, H + 1.9, .66), p.h + (z[1] > 0 ? Math.PI : 0), 10, 1.7, "#d8ffb0"); });
      done(o, "Aufgang B");
    })();

    /* ================= Stadt im Süden und Türme aus dem Abgrund ================= */
    function lots(x0, x1, z0, z1, hf, dens) { for (var bx = Math.floor(x0 / GRID); bx <= x1 / GRID; bx++) for (var bz = Math.floor(z0 / GRID); bz <= z1 / GRID; bz++) [[-17.5, -17.5], [17.5, -17.5], [-17.5, 17.5], [17.5, 17.5]].forEach(function (e) { var X = (bx + .5) * GRID + e[0], Z = (bz + .5) * GRID + e[1]; if (X < x0 || X > x1 || Z < z0 || Z > z1 || R() > dens || Z < rim(X) + 20) return; var H = hf(X, Z) * (.45 + R() * .95), w = 21 + R() * 9, d = 21 + R() * 9, r = Math.max(w, d) * .56; if (H < 9 || !clear(X, Z, r + 1) || !place(X, Z, r * .92, .3)) return; tower(frame(X, G0, Z + d / 2, 0, 1), w, d, H, pickType(H), R(), chunk(X, Z)); }); }
    function hump(x, z) { return 46 + 96 * Math.exp(-((x + 80) * (x + 80) / 120000 + (z - 120) * (z - 120) / 60000)); }
    lots(-420, 620, -130, 400, hump, .94); lots(-900, 1000, -130, 860, function (x, z) { return 30 + 60 * Math.exp(-((x) * x / 400000 + (z - 200) * (z - 200) / 200000)); }, MOB ? .6 : .82);
    (function abyss() { var B = MOB ? 78 : 62; for (var x = -980; x < 1240; x += B) for (var z = -1180; z < -190; z += B) { if (R() > (z > -760 ? .60 : .42)) continue; var X = x + (R() - .5) * 22, Z = z + (R() - .5) * 22, w = 24 + R() * 20, d = 22 + R() * 16, r = Math.max(w, d) * .6; if (Z > rim(X) - 26 || !clear(X, Z, r + 6) || !place(X, Z, r, 2)) continue; var tall = R(), top = tall < .34 ? -40 + R() * 60 : 30 + R() * R() * 210; tower(frame(X, DEEP, Z + d / 2, 0, 1), w, d, top - DEEP, tall < .34 ? 1 : R() < .62 ? 3 : pickType(120), R(), chunk(X, Z)); } })();
    /* prägende Riesen am Horizont des Boulevards und hinter der Leiterbahn */
    (function giants() { var o = own(); [[-760, 330, 64, 40, 330, 3, .4211], [-700, 520, 46, 46, 260, 1, .377], [820, -640, 70, 44, 330, 3, .8713], [40, -860, 60, 40, 300, 3, .2219], [-420, -640, 54, 38, 290, 3, .6613], [900, 120, 50, 40, 250, 1, .1431]].forEach(function (e) { if (!clear(e[0], e[1], 40)) return; place(e[0], e[1], 40); var y = e[1] < rim(e[0]) ? DEEP : G0; tower(frame(e[0], y, e[1] + e[3] / 2, 0, 1), e[2], e[3], e[4] - y, e[5], e[6], o); beams.push([e[0], e[4] + 6, e[1]]); }); done(o, "Riesen", false); })();

    /* ================= Straßenlampen ================= */
    (function lamps() { var mast = [], arm = [], heads = []; lampM = new T.MeshBasicMaterial({ color: 0xffffff }); var skip0 = V(13.1), skip1 = V(14.6), sp0 = V(6.7), sp1 = V(9.15);
      c.posts.forEach(function (e) { var i = e[0], s = e[1], q = P[i]; if (q.isl > .1 || q.slim > .1 || q.gap || q.hall || q.tun || q.pit || i > skip0 && i < skip1 || i > sp0 && i < sp1) return; [-1, 1].forEach(function (s2) { if (s2 !== s && !(q.hwy > .6)) return; if (c.inCutOpen(i, s2)) return; var d = s2 * (q.wall + .8), x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, y = q.p.y - .6, e2 = s2 * (q.wall - 3), T2 = [q.p.x + q.r.x * e2, q.p.y + 9.2, q.p.z + q.r.z * e2], col = c.tints[i]; mast.push({ x: x, y: y + 4.9, z: z, sx: .22, sy: 9.9, sz: .3, ry: q.h }); arm.push([[x, y + 9.8, z], T2, .16, .12]); heads.push({ x: T2[0], y: T2[1] - .12, z: T2[2], ry: q.h, sx: 1.5, sy: .1, sz: .5, c: col }); if (s2 === s) c.lights.push([T2[0], T2[1] - .2, T2[2], col.clone().multiplyScalar(.9)]); halos.warm.push([T2[0], T2[1] - .3, T2[2]]); }); });
      var poleM = new T.MeshLambertMaterial({ color: 0x33433d }); c.inst(BX, poleM, mast); c.struts(arm, poleM, BX); c.inst(BX, lampM, heads); })();
    var lampM = lampM || new T.MeshBasicMaterial({ color: 0xffffff });

    /* ================= Schilder: Start, Zwischenzeit, Wegweiser, Werbetafeln ================= */
    (function signs() {
      var st = own(), B = st.b, G = st.g;
      (function start() { q = P[0]; var w = q.wall + 1.4, F = along(0); [-1, 1].forEach(function (s) { B.box(F, s * w, -2, .8, 1.7, 14.4, 1.6, 0x1c2723, [6, .22, 0]); [0, 1, 2].forEach(function (n) { G.box(F, s * (w - .36 + n * .36), .8, .86, .14, 9.4, .08, [0x38ff94, 0xd8ffe4, 0xffb04a][n], 1.1); }); }); B.box(F, 0, 8.6, .6, 2 * w + 1.5, 4, 1.2, 0x0c1411, null, 1, { floor: true }); G.box(F, 0, 8.46, .68, 2 * w + 1.5, .16, .1, 0x38ff94, 1.2); G.box(F, 0, 12.6, .68, 2 * w + 1.5, .16, .1, 0xffb04a, 1.2);
        var t = c.tex(cv(2048, 256, function (x) { x.fillStyle = "#020806"; x.fillRect(0, 0, 2048, 256); var r = rng(3), i, j; x.globalCompositeOperation = "lighter"; for (i = 0; i < 64; i++) { var m = 2 + Math.floor(r() * 6); for (j = 0; j < m; j++) { x.globalAlpha = .10 + .5 * j / m; x.drawImage(gly.image, Math.floor(r() * 8) * 64, Math.floor(r() * 8) * 64, 64, 64, i * 32, j * 32 + r() * 10 - 20, 30, 30); } } x.globalAlpha = 1; x.globalCompositeOperation = "multiply"; x.fillStyle = "#38ff94"; x.fillRect(0, 0, 2048, 256); x.globalCompositeOperation = "source-over"; x.fillStyle = "#fff"; for (i = 0; i < 32; i++) for (j = 0; j < 8; j++) if ((i + j) % 2 && (i < 4 || i > 27)) x.fillRect(i * 64, j * 32, 64, 32); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 178px Hud, 'Arial Black', sans-serif"; x.lineWidth = 26; x.strokeStyle = "#020806"; x.lineJoin = "round"; x.strokeText("NULLSTADT", 1024, 134, 1420); x.shadowColor = "#38ff94"; x.shadowBlur = 44; x.fillStyle = "#eafff0"; x.fillText("NULLSTADT", 1024, 134, 1420); }), 1, 1); t.anisotropy = 8; var mm = new T.MeshBasicMaterial({ map: t }); dim.push(mm); [1, -1].forEach(function (f) { var h = c.add(new T.PlaneGeometry(2 * w - 1, 3.6), mm), p = F(0, 10.6, f > 0 ? .66 : -.66); h.position.set(p[0], p[1], p[2]); h.rotation.y = q.h + (BK ? 0 : Math.PI) + (f > 0 ? 0 : Math.PI); }); })();
      i = Math.round(N / 2); (function check() { q = P[i]; var F = along(i), w = q.wall + .9; [-1, 1].forEach(function (s) { B.box(F, s * w, -2, .3, .6, 10.2, .6, 0x26332f); }); B.box(F, 0, 7, .3, 2 * w + .6, 1.7, .5, 0x0a100e, null, 1, { floor: true }); G.box(F, 0, 6.9, .34, 2 * w, .1, .08, 0xffb030); label("CHECKPOINT", F(0, 7.9, .36), q.h + (BK ? 0 : Math.PI), Math.min(13, 2 * w - 1), 1.4, "#ffb030", "#0a100e"); })();
      function board(v, s, off, id, size) { i = V(v); q = P[i]; var x = q.p.x + q.r.x * s * (q.wall + off), z = q.p.z + q.r.z * s * (q.wall + off); if (!clear(x, z, 5) || !place(x, z, 6)) return; var a = BK ? q.h - s * .3 : q.h + Math.PI + s * .3, y = Math.max(hgt(x, z), q.p.y - 5), F = frame(x, y, z, Math.sin(a), Math.cos(a)), w = size, h = w / 2, b = Math.max(6.4, q.p.y - y + 4); [-.3, .3].forEach(function (e) { B.box(F, e * w, hgt(x, z) < 0 ? -40 : -6, -.3, .5, b + (hgt(x, z) < 0 ? 40 : 6.4), .5, 0x33423c); }); B.box(F, 0, b - .3, 0, w + .8, h + .6, .6, 0x0a100e); G.quad(F(-w / 2, b, .05), F(w / 2, b, .05), F(w / 2, b + h, .05), F(-w / 2, b + h, .05), 0xffffff, 1.1, T_AD[id % 12]); G.box(F, 0, b + h + .34, .1, w + .8, .14, .1, HUE[id % 2]); }
      [[3.36, 1, 3], [5.72, -1, 1], [9.9, -1, 6], [10.6, -1, 2], [11.4, 1, 5], [12.5, -1, 8], [13.1, -1, 0], [22.5, -1, 9], [.4, -1, 10]].forEach(function (e) { board(e[0], e[1], 6, e[2], 14); });
      function gantry(v, lines) { i = V(v); q = P[i]; var w = q.wall, F = along(i); [-1, 1].forEach(function (s) { B.box(F, s * (w + 1), -3, .4, .7, 12.2, .7, 0x33423c); }); B.box(F, 0, 8.5, .3, 2 * w + 2.7, .7, .6, 0x33423c, null, 1, { floor: true });
        lines.forEach(function (l, n) { var W = Math.min(10.4, 2 * w / lines.length - .8), X = (n - (lines.length - 1) / 2) * (W + .8), t = c.tex(cv(512, 192, function (x) { x.fillStyle = l[2] ? "#2a1c04" : "#04180e"; x.fillRect(0, 0, 512, 192); x.strokeStyle = l[2] ? "#ffb84a" : "#7dffb8"; x.lineWidth = 8; x.strokeRect(9, 9, 494, 174); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 64px Hud, 'Arial Black', sans-serif"; x.fillText(l[0], 256, 70, 450); x.font = "700 36px Hud, Arial, sans-serif"; x.fillStyle = l[2] ? "#ffd890" : "#a8ffcc"; x.fillText(l[1], 256, 138, 440); }), 1, 1), mm = new T.MeshBasicMaterial({ map: t }), m = c.add(new T.PlaneGeometry(W, W * .375), mm), p = F(X, 9 + W * .19, .66); dim.push(mm); m.position.set(p[0], p[1], p[2]); m.rotation.y = q.h + (BK ? 0 : Math.PI); B.box(F, X, 8.9, .62, W + .3, W * .375 + .3, .24, 0x17201d); }); }
      if (BK) { gantry(.62, [["AUFGANG B", "links · Rolltreppe", 1], ["STATION NULL", "geradeaus", 0]]); gantry(13.3, [["LEITERBAHN", "geradeaus", 0]]); gantry(10.74, [["DACHKANTE", "links · Sprung", 1], ["DATENTURM", "geradeaus", 0]]); gantry(5.36, [["TURMSCHLUCHT", "geradeaus · eng", 0]]); }
      else { gantry(2.96, [["TURMSCHLUCHT", "rechts halten · eng", 0]]); gantry(5.42, [["RASTERHALLE", "geradeaus", 0], ["LICHTHOF", "rechts", 1]]); gantry(11.3, [["SYSTEMBRUCH", "Anlauf nehmen!", 1]]); gantry(12.92, [["KASKADE", "steil hinab", 0]]); gantry(22.22, [["LICHTERMEER", "geradeaus", 0], ["AUFGANG B", "rechts", 1]]); }
      done(st, "Schilder", false);
    })();

    /* ================= Bewegung: Luftschiffe, Lichter auf den Stegen, Suchscheinwerfer ================= */
    (function airships() {
      var hull = own(), F = function (x, y, z) { return [x, y, z]; }; /* flacher, dunkler Rumpf mit Rippen und Turm */
      [[0, 9, 1.6, 34, 0], [0, 6, 1.4, 40, -1.5], [0, 4.4, 1.2, 26, 1.6], [0, 2, 1.6, 9, 2.8]].forEach(function (b, n) { hull.b.box(F, 0, b[4], b[3] / 2, b[1], b[2], b[3], 0x141c1a, [6, .3 + n * .1, 0], 1, { floor: true }); }); [-1, 1].forEach(function (s) { hull.b.box(F, s * 5.4, -.4, 6, 2.6, .8, 15, 0x1a2421, [6, .5, 0], 1, { floor: true }); hull.g.box(F, s * 4.56, .5, 16, .06, .2, 30, 0x38ff94, .8); hull.g.box(F, s * 5.4, -.2, -9.02, 1.6, .5, .1, 0x7dffe0, 1.6); hull.g.box(F, s * 2, -.6, 20.1, .8, .5, .1, 0xf4fff4, 2.4); }); for (j = 0; j < 9; j++) hull.g.box(F, 0, -1.62, 16 - j * 4, 1.2, .1, 1, 0xffb04a, .9);
      var a = hull.b.mesh(cityM), b = hull.g.mesh(glowM); [[-900, -300, 900, -430, 86, 17, .1], [900, -560, -900, -360, 64, 22, .55], [-700, -470, 1000, -640, 118, 14, .3], [-600, 330, 900, 300, 104, 19, .7], [260, 900, 60, -900, 132, 16, .45], [900, -230, -800, -190, 30, 26, .85], [-300, 700, -330, -900, 92, 21, .2]].slice(0, MOB ? 5 : 7).forEach(function (r) { var g = new T.Group(); [a, b].forEach(function (m) { if (m) g.add(new T.Mesh(m.geometry, m.material)); }); var L = Math.hypot(r[2] - r[0], r[3] - r[1]); g.rotation.y = Math.atan2(r[2] - r[0], r[3] - r[1]); g.scale.setScalar(1.1); g.name = "Luftschiff"; c.group.add(g); ships.push([g, r, L]); });
      c.ticks.push(function (t) { ships.forEach(function (s, n) { var r = s[1], u = (r[6] + t * r[5] / s[2]) % 1; s[0].position.set(lerp(r[0], r[2], u), r[4] + Math.sin(t * .2 + n) * 2.4, lerp(r[1], r[3], u)); }); });
      /* Lichtpunkte auf den Querstegen */ var pts = []; lanes.forEach(function (l, n) { for (var e = 0; e < l[1] / 26; e++) pts.push({ x: 0, y: -900, z: 0, sx: .9, sy: .3, sz: 2.4, c: [0xf4fff0, 0xff5030, 0x7dffb0][e % 3], l: n, u: e * 26 + R() * 14, v: (e % 2 ? 1 : -1) * (16 + R() * 9) }); }); var im = c.inst(BX, dotsM = new T.MeshBasicMaterial({ color: 0xffffff }), pts, true), ob = new T.Group(); if (im) { im.frustumCulled = false; im.name = "Stegverkehr"; c.ticks.push(function (t) { pts.forEach(function (p, n) { var l = lanes[p.l], u = ((p.u + p.v * t) % l[1] + l[1]) % l[1], a = l[0](p.v > 0 ? 2 : -2, .5, -u), b = l[0](0, 0, 0), e = l[0](0, 0, -1); ob.position.set(a[0], a[1], a[2]); ob.rotation.y = Math.atan2(e[0] - b[0], e[2] - b[2]); ob.scale.set(p.sx, p.sy, p.sz); ob.updateMatrix(); im.setMatrixAt(n, ob.matrix); }); im.instanceMatrix.needsUpdate = true; }); }
    })();
    var beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float a;varying vec2 v;void main(){float s=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(vec3(.42,1.,.80)*a*s*s*(1.-v.y)*(1.-v.y),1.);}" }), sweepB = [];
    [[-80, 262, -70, 0]].concat(beams.map(function (b) { return [b[0], b[1], b[2], 0]; }), [[-338, 132, -124, 1], [300, 40, -330, 1], [700, 60, -480, 1], [-60, 6, 250, 1]]).forEach(function (b, n) { [0, 1].forEach(function (u) { var w = b[3] ? 24 : 5, l = b[3] ? 480 : 420, g = c.geo([-1.6, 0, 0, 1.6, 0, 0, -w, l, 0, w, l, 0], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), m = c.add(g, beamM); m.position.set(b[0], b[1], b[2]); m.renderOrder = 2; m.rotation.order = "YXZ"; m.rotation.y = u * Math.PI / 2; m.name = "Lichtstrahl"; if (b[3]) sweepB.push([m, n, u]); }); });
    c.ticks.push(function (t) { sweepB.forEach(function (b) { var s = .5 * Math.sin(t * .21 + b[1] * 2.1), e = .42 * Math.cos(t * .17 + b[1]); if (b[2]) { b[0].rotation.z = e; b[0].rotation.x = s; } else { b[0].rotation.z = s; b[0].rotation.x = -e; } }); });

    /* ================= Regen, Ziffernregen, Dampf, Dunstbänke, Funken ================= */
    var rainU = { t: TU.t, amt: { value: 0 }, dig: { value: 0 }, cov: { value: 1 }, vel: { value: new T.Vector3() }, eye: { value: new T.Vector3() }, gl: TU.gl, kk: TU.k };
    (function rain() {
      var M = MOB ? 420 : 1100, g = c.geo([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], null, [0, 1, 2, 0, 2, 3]), r = rng(77);
      var m = new T.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
        vertexShader: "uniform float t,amt,dig,cov;uniform vec3 vel,eye;varying vec2 v;varying float a,sd;void main(){vec4 off=instanceMatrix[0];vec3 B=vec3(58.,34.,58.);float dg=step(off.w,dig*.62);vec3 q=off.xyz*B;q.y-=t*mix(27.,11.,dg)*(.8+.4*off.w);q.x+=t*2.2;vec3 w=eye+mod(q-eye+B*.5,B)-B*.5;w.y+=6.;vec3 d=w-eye;float ds=length(d);vec3 fall=normalize(vec3(2.2,-27.,0.)-vel*.42*(1.-dg));vec3 side=normalize(cross(fall,normalize(d)));float ln=mix(.75+length(vel)*.012,2.5,dg),wd=mix(.018+.0009*ds,.34,dg);vec3 p=w+side*position.x*wd-fall*position.y*ln;v=vec2(position.x+.5,position.y);sd=off.w*71.+off.x*13.;a=smoothstep(3.,9.,ds)*smoothstep(30.,20.,ds)*step(off.z,amt)*cov*mix(.24,.95,dg);v.x+=dg*10.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
        fragmentShader: "uniform sampler2D gl;uniform float t;varying vec2 v;varying float a,sd;void main(){if(a<.004)discard;if(v.x>5.){vec2 u=vec2(v.x-10.,v.y);float n=6.,r=floor(u.y*n);float k=floor(fract(sin(r*12.9+floor(t*3.+sd)*3.1+sd)*43758.5)*63.99);vec2 f=vec2(u.x,fract(u.y*n));vec2 q=vec2((mod(k,8.)+.06+.88*f.x)*.125,1.-(floor(k*.125)+.06+.88*(1.-f.y))*.125);float i=texture2D(gl,q).r,h=step(r,.5);gl_FragColor=vec4(mix(vec3(.05,.95,.32)*exp(-r*.42),vec3(.7,1.,.8)*1.5,h)*i*a,1.);}else{float s=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(vec3(.52,.86,.78)*s*(1.-v.y)*v.y*4.*a,1.);}}" });
      var h = new T.InstancedMesh(g, m, M); for (i = 0; i < M; i++) for (j = 0; j < 4; j++) h.instanceMatrix.array[i * 16 + j] = r(); h.frustumCulled = false; h.renderOrder = 5; h.name = "Regen"; c.group.add(h); var last = new T.Vector3(), lt = null, cov = 1;
      c.ticks.push(function (t, cam) { var e = cam.position, dt = lt == null ? 0 : t - lt; lt = t; rainU.eye.value.copy(e); if (dt > .0005) { var vx = (e.x - last.x) / dt, vy = (e.y - last.y) / dt, vz = (e.z - last.z) / dt; if (Math.hypot(vx, vy, vz) < 140) { rainU.vel.value.x += (vx - rainU.vel.value.x) * .2; rainU.vel.value.y += (vy - rainU.vel.value.y) * .2; rainU.vel.value.z += (vz - rainU.vel.value.z) * .2; } last.copy(e); }
        var want = e.y < CITY - 1.5 && e.z > rim(e.x) || inside(e) ? 0 : 1; cov += (want - cov) * Math.min(1, Math.max(dt, .001) * 9); if (Math.abs(want - cov) > .9 && dt > .2) cov = want; rainU.cov.value = cov; h.visible = rainU.amt.value > .01 && cov > .02; });
      function inside(e) { if (e.y < 15 && e.z > -152 && e.z < -84 && e.x > -446 && e.x < -160 && hallNear(e)) return true; for (var n = 0; n < 4; n += 3) { var sc = cuts[n], a = sc.inInner.cut + 3, b = sc.outInner.cut - 2; for (var j = a; j < b; j += 2) { var p = sc.P[j].p; if (Math.abs(p.x - e.x) < 9 && Math.abs(p.z - e.z) < 9 && e.y < p.y + 6.5) return true; } } return false; }
      function hallNear(e) { for (var i = V(HALL[0]); i < V(HALL[1]); i += 2) { var p = P[i].p; if ((p.x - e.x) * (p.x - e.x) + (p.z - e.z) * (p.z - e.z) < 200) return true; } return false; }
    })();
    /* Dunst und Dampf: weiche, langsam ziehende Schwaden */
    var fogU = { t: TU.t, col: { value: new T.Color() }, a: { value: 1 } };
    (function haze() {
      var L = []; mist.forEach(function (m) { L.push([m[0], m[1], m[2], m[3], .5, 0]); }); vents.forEach(function (v) { for (var e = 0; e < 3; e++) L.push([v[0], v[1], v[2], 5, .34, 1 + e / 3]); });
      for (i = 0; i < N; i += 16) { q = P[i]; if (q.tun || q.hall || q.slim > .2) continue; var s = R() < .5 ? -1 : 1, d = s * (q.wall + 12 + R() * 30), y = q.via ? q.p.y - 14 - R() * 26 : q.p.y + 2; L.push([q.p.x + q.r.x * d, y, q.p.z + q.r.z * d, 34 + R() * 34, q.via ? .34 : .16, 0]); }
      for (i = 0; i < (MOB ? 16 : 40); i++) L.push([-500 + R() * 1200, DEEP + 20 + R() * 60, -220 - R() * 520, 90 + R() * 80, .36, 0]);
      var g = c.geo([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], null, [0, 1, 2, 0, 2, 3]);
      var m = new T.ShaderMaterial({ uniforms: fogU, transparent: true, depthWrite: false, vertexShader: "uniform float t;varying vec2 v;varying float a,s;void main(){vec4 aP=instanceMatrix[0];vec2 aQ=instanceMatrix[1].xy;v=position.xy;s=aP.x*.013+aP.z*.017;vec3 c=aP.xyz;float r=aP.w,u=1.;if(aQ.y>.5){float f=fract(t*.22+aQ.y*3.+s);c.y+=f*9.;c.x+=f*f*3.;r*=.25+f*.9;u=smoothstep(0.,.15,f)*(1.-f);}vec4 e=viewMatrix*vec4(c,1.);a=aQ.x*u*smoothstep(r*.5,r*1.3+6.,-e.z)*smoothstep(900.,500.,-e.z);e.xy+=position.xy*r*vec2(1.,aQ.y>.5?1.:.55);gl_Position=projectionMatrix*e;}",
        fragmentShader: "uniform float t,a;uniform vec3 col;varying vec2 v;varying float s;varying float a0;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}void main(){float r=length(v);if(r>1.)discard;float q=n(v*2.1+s+vec2(t*.05,t*.03))*.6+n(v*4.7-s+t*.06)*.4;float k=smoothstep(1.,.15,r)*smoothstep(.18,.75,q);gl_FragColor=vec4(col,k*VA*a);}".replace("varying float a0;", "").replace("varying float s;", "varying float s,av;").replace("VA", "av") });
      m.vertexShader = m.vertexShader.replace("varying float a,s;", "varying float av,s;").replace("a=aQ.x", "av=aQ.x"); var h = new T.InstancedMesh(g, m, L.length); L.forEach(function (l, n) { h.instanceMatrix.array.set([l[0], l[1], l[2], l[3], l[4], l[5]], n * 16); }); h.frustumCulled = false; h.renderOrder = 4; h.name = "Dunst"; c.group.add(h);
    })();
    (function sparks() { /* Funken an der Bruchkante */ var r = rng(5), M = MOB ? 40 : 90, pos = new Float32Array(M * 3), D = []; if (!sparksAt.length) return; for (i = 0; i < M; i++) D.push([sparksAt[i % sparksAt.length], r(), r() * 6.28, r()]); var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); var m = new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, color: 0xffc060, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), p = new T.Points(g, m); p.frustumCulled = false; p.name = "Funken"; c.group.add(p);
      c.ticks.push(function (t, cam) { var a = sparksAt[0]; p.visible = Math.hypot(cam.position.x - a.x, cam.position.z - a.z) < 260; if (!p.visible) return; D.forEach(function (d, n) { var u = (t * (.5 + d[3] * .5) + d[1]) % 1, on = Math.sin(t * 1.3 + (n % sparksAt.length) * 2.1) > .1 ? 1 : 0; pos[n * 3] = d[0].x + Math.cos(d[2]) * u * 5; pos[n * 3 + 1] = on ? d[0].y + 2.4 * u - 13 * u * u : -900; pos[n * 3 + 2] = d[0].z + Math.sin(d[2]) * u * 5; }); g.attributes.position.needsUpdate = true; }); })();

    /* ---- Lichtlinien an den Leitwänden der Abkürzungen ---- */
    (function edges() { var G = new KIT.Glow(); cuts.forEach(function (sc, n) { [-1, 1].forEach(function (s) { var a = (s > 0 ? sc.inOuter : sc.inInner).cut + 1, b = (s > 0 ? sc.outOuter : sc.outInner).cut - 1; for (var j = a; j < b; j++) { var A = c.scAt(sc, j, s * (sc.WALL - .03), .66), B = c.scAt(sc, j + 1, s * (sc.WALL - .03), .66); G.quad(B, A, [A[0], A[1] + .13, A[2]], [B[0], B[1] + .13, B[2]], [0xb8ff60, 0xffb04a, 0xffb04a, 0x9dffc8][n], .8); } }); }); var m = G.mesh(glowM); if (m) { m.name = "Lichtlinien"; c.group.add(m); } })();
    var metalM = new T.MeshStandardMaterial({ color: 0x2c3a35, metalness: .7, roughness: .42 }), pipeM = new T.MeshLambertMaterial({ color: 0x161f1c }); c.struts(struts, metalM, BX); c.struts(pipes, pipeM, BX);

    /* ---- Lichthöfe und Blinklichter ---- */
    var HP = []; [["white", 5.2, 0xc8ffb8, .30], ["warm", 6.6, 0xffb868, .36], ["green", 5, 0x5cffa8, .34], ["big", 46, 0x30ff80, .55]].forEach(function (h) { var m = c.glows(halos[h[0]], h[1], h[2], h[3]); if (m) HP.push([m.material, h[3]]); });
    var redP = c.glows(beacons, 8, 0xff3a2a, .9); if (redP) c.ticks.push(function (t) { redP.material.opacity = .22 + .78 * Math.pow(Math.max(0, Math.sin(t * 2.1)), 3); });
    Object.keys(chunks).forEach(function (id) { done(chunks[id], "Häuser " + id); });

    /* ================= Lichtsteuerung ================= */
    var sunlight = null, link = null, now = 0, from = 0, goal = 0, clock = 1, CB = new T.Color(), fogC = new T.Color(), FOGU = new T.Color(0x0a3a2a), look = { dusk: 0, mist: 0, lamps: true, vol: 1, bloom: 0, rain: 0, shaftTint: new T.Color(0xd8f0a0), shaftC: new T.Color(), sun: [0, 1, 0], deep: new T.Color(), high: new T.Color(), shadow: new T.Vector3() }, last = null, sunD = new T.Vector3(), hazeM = [], under = 0, S0 = { day: 1, near: 0, far: 0, sun: 0, hemi: 0, mist: 0, shaft: null };
    function mixC(out, a, b, t) { return out.setHex(a).lerp(CB.setHex(b), t); }
    function apply(v) {
      var a = Math.min(1, Math.floor(v)), t = v - a, A = LIGHT[a], B = LIGHT[a + 1], W = WORLD, near = v < .5 ? 0 : v < 1.5 ? 1 : 2, num = function (k) { return lerp(A[k], B[k], t); }, i;
      sunD.fromArray(sunAt(lerp(9, -12, Math.min(1, v)))); var lead = v < 1 ? sunD : null, cd = castDir(near); for (i = 0; i < 3; i++) look.sun[i] = W.sun[i] = lead ? lead.getComponent(i) : cd[i]; if (W.sun[1] < .05) W.sun[1] = .05;
      /* Tag und Nacht der übrigen Technik (Autolack, Fahrbahn, Scheinwerfer) weich umschalten */
      W.dayMix = S0.day = ss(.8, .2, v); W.night = v >= .5;
      var SU = c.sky.U, SB = c.sky.B; SU.a.value = c.sky.maps[a]; SU.b.value = c.sky.maps[a + 1]; SU.m.value = t; SU.S.value.copy(sunD); SU.sunOn.value = ss(.9, .4, v); SU.code.value = num("digits"); SU.storm.value = ss(.5, 1, v) * ss(1.6, 1.1, v); c.sky.mesh.material.map = c.sky.maps[near];
      mixC(fogC, A.fog, B.fog, t); SB.fogC.value.copy(fogC); SB.far.value.copy(fogC).multiplyScalar(lerp(.74, .55, v / 2)); SB.near.value.copy(fogC).multiplyScalar(lerp(.45, .3, v / 2)); SB.win.value = num("win") * .85;
      if (sunlight) { sunlight.mix(a, t); var Z = sunlight.U; Z.ndSun.value.copy(sunD); Z.ndSkA.value = c.sky.maps[a]; Z.ndSkB.value = c.sky.maps[a + 1]; Z.ndExp.value.w = t; Z.ndSP.value.z = num("cloud"); Z.ndExp.value.z = num("bounce"); mixC(Z.ndAmb.value, A.amb, B.amb, t); S0.shaft = v < .72 ? { U: Z, color: mixC(look.shaftC, A.sunC, B.sunC, t), power: num("shaft") } : null; }
      look.dusk = num("dusk") * ss(.8, .4, v); look.vol = lerp(1.1, 1.9, Math.min(1, v)); look.bloom = num("bloom"); look.rain = num("rain"); mixC(look.deep, A.deep, B.deep, t); mixC(look.high, A.high, B.high, t); look.shadow.set(lerp(A.shadow[0], B.shadow[0], t), lerp(A.shadow[1], B.shadow[1], t), lerp(A.shadow[2], B.shadow[2], t));
      W.fog[2] = num("far"); S0.near = num("near"); S0.far = num("far"); S0.mist = num("mist"); S0.sun = num("sunI"); S0.hemi = lerp(A.hemi[2], B.hemi[2], t);
      var gl = num("glow"), code = num("code"); glowM.color.setScalar(gl); dim.forEach(function (m) { m.color.setScalar(.8 + .2 * gl); }); lampM.color.setScalar((.9 + gl * .9) * num("lamp")); emis.forEach(function (e) { e[0].emissiveIntensity = e[1] * (.8 + .22 * num("street")); }); circM.forEach(function (m) { m.color.setScalar(.55 + .62 * gl); }); eggM.forEach(function (m) { m.color.setScalar(1.05 + .28 * gl); }); if (dotsM) dotsM.color.setScalar(.8 + .7 * gl); if (holoM) holoM.uniforms.kk.value = .75 + .22 * gl; if (PM.neon) PM.neon.color.setScalar(.7 + .5 * gl);
      TU.k.value = num("fall"); TU.code.value = code; HALLU.hall.value = num("hall"); fallM.uniforms.fogC.value.copy(fogC).multiplyScalar(.55); fallM.uniforms.fogR.value.set(S0.near + 60, S0.far * .85);
      FU.fWin.value = num("win"); FU.fRat.value = num("ratio"); mixC(FU.fGlass.value, A.glass, B.glass, t); mixC(FU.fSunC.value, A.sunG, B.sunG, t).multiplyScalar(ss(.9, .4, v)); FU.fSunD.value.copy(sunD).setY(Math.max(.05, sunD.y)).normalize(); FU.fStreet.value = num("street"); FU.fCode.value = code; FU.fSig.value = num("sig");
      hgt.U.gK.value = lerp(.55, 1.05, Math.min(1, v)); hgt.U.gCode.value = ss(1.1, 1.9, v);
      rainU.amt.value = num("rain"); rainU.dig.value = ss(1.15, 1.8, v); fogU.col.value.copy(fogC).lerp(CB.setHex([0xd8ecd0, 0x4aa090, 0x1f9a50][near]), .42); fogU.a.value = lerp(.62, .85, Math.min(1, v)); beamM.uniforms.a.value = lerp(.05, .2, Math.min(1, v)); HP.forEach(function (h) { h[0].opacity = h[1] * lerp(.45, 1, Math.min(1, v)); });
      hazeM.forEach(function (m) { m.uniforms.tint.value.setHex(0xe8ffe8).multiplyScalar(ss(.1, .9, v) * .9 + .1); });
      if (link) { mixC(link.sun.color, A.sunC, B.sunC, t); mixC(link.hemi.color, A.hemi[0], B.hemi[0], t); mixC(link.hemi.groundColor, A.hemi[1], B.hemi[1], t); link.U.ndDry.value = -num("dry") || -.001; link.scene.userData.look = look; link.coat.sky.value = c.sky.maps[near]; link.coat.sun = W.sun; link.K.rainy = v > .55; if (link.K.env !== c.sky.envs[near]) { link.K.env = c.sky.envs[near]; link.scene.environment = c.sky.envs[near]; } mood(); }
      now = v;
    }
    /* Unter der Stadt gilt anderes Licht: keine Sonne, weniger Himmel, dunkler grüner Dunst */
    function mood() { WORLD.dayMix = S0.day * (1 - under); look.mist = lerp(S0.mist, .34, under); look.shaft = under < .5 ? S0.shaft : null; if (!link) return; var F = link.scene.fog; F.color.copy(fogC).lerp(FOGU, under); F.near = lerp(S0.near, 24, under); F.far = lerp(S0.far, 420, under); link.sun.intensity = S0.sun * exposure * (1 - under); link.hemi.intensity = lerp(S0.hemi, S0.hemi * .52, under); if (sunlight) sunlight.U.ndExp.value.x = 1 / exposure; }
    /* Fahrzeuge kennen die Schattenkarte nicht. Fährt der Spieler im Schatten eines Hauses, dimmt die Sonne für alle Wagen, die Kulisse gleicht es wieder aus. */
    var exposure = 1, blockers = [], ray = castDir(0), rl = Math.hypot(ray[0], ray[2]); taken.forEach(function (o) { if (o[2] > 6.5 && o[2] < 50) blockers.push([o[0], o[1], hgt(o[0], o[1]) + 70, o[2]]); });
    function shadeCars(cam, h) { var want = 1; if (now < .7) { var e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, x = cam.position.x - e[8] / l * 9, z = cam.position.z - e[10] / l * 9, y = cam.position.y - 1.6, ux = ray[0] / rl, uz = ray[2] / rl, tan = ray[1] / rl; for (var i = 0; i < blockers.length; i++) { var o = blockers[i], ax = o[0] - x, az = o[1] - z, u = ax * ux + az * uz; if (u < 1 || u > 120) continue; var side = Math.abs(ax * uz - az * ux), gap = o[2] - y - tan * Math.max(0, u - o[3]); if (gap > 0 && side < o[3] + 1.5) want = Math.min(want, 1 - .6 * ss(0, 6, gap) * ss(o[3] + 1.5, o[3] - 1, side)); } } exposure += (want - exposure) * Math.min(1, h * 7); }
    c.ticks.push(function (t, camera) {
      var h = last == null ? 0 : clamp(t - last, 0, .1); last = t; TU.t.value = t; FU.fT.value = t; if (sunlight) sunlight.U.ndSP.value.w = t;
      if (clock < 1) { clock = Math.min(1, clock + h / 6); apply(lerp(from, goal, ss(0, 1, clock))); }
      if (link && camera) { var p = camera.position, w = p.z > rim(p.x) && p.y < CITY + 1 ? ss(CITY + 1, CITY - 4, p.y) : 0; under += (w - under) * Math.min(1, h * 5 || 1); shadeCars(camera, h); mood(); var e = camera.matrixWorld.elements; CARU.uCar.value.set(p.x - e[8] * 7, p.y, p.z - e[10] * 7, 0); }
    });
    var ctl = { bind: function (scene, sun, hemi, U, coat, K) { link = { scene: scene, sun: sun, hemi: hemi, U: U, coat: coat, K: K }; if (!sunlight && c.R) { sunlight = new C.kit.Sunlight(c.R, c.group, { dir: castDir, mid: [80, 30, -20], lo: [-560, -60, -560], hi: [760, 170, 520], layer: 1 }); sunlight.U.ndCloud = U.ndRain; sunlight.cover(); } c.group.traverse(function (o) { if (o.isMesh && o.material && o.material.uniforms && o.material.uniforms.tint && hazeM.indexOf(o.material) < 0) hazeM.push(o.material); }); apply(now); },
      phase: function (n, cut) { goal = clamp(n, 0, 2); if (cut) { clock = 1; apply(goal); } else { from = now; clock = 0; } }, get value() { return now; }, names: LIGHT.map(function (l) { return l.name; }), free: function () { if (sunlight) sunlight.free(); if (link) link.U.ndDry.value = 0; } };
    apply(0); return ctl;
  }

  /* ---------- Zerstörbare Kleinteile ---------- */
  function prop(i, bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    /* 2 Infosäule · 3 Stahlspind · 4 Datenkisten · 5 Lichtpoller */
    if (i === 0) return merge([bx(.9, .2, .6, 0, .1, 0, 0x1a2421), bx(.78, 1.9, .3, 0, 1.15, 0, 0x26332f), bx(.62, 1.2, .34, 0, 1.36, 0, 0x7dffb8), bx(.62, .06, .36, 0, 1.6, 0, 0x0c1512), bx(.62, .06, .36, 0, 1.3, 0, 0x0c1512), bx(.84, .12, .4, 0, 2.14, 0, 0xffb04a)]);
    if (i === 1) return merge([bx(.78, 1.9, .6, 0, .98, 0, 0x8aa89c), bx(.03, 1.8, .62, 0, .98, .01, 0x2c3a35), bx(.5, .05, .62, 0, 1.62, .012, 0x2c3a35), bx(.5, .05, .62, 0, 1.5, .012, 0x2c3a35), bx(.05, .22, .05, .14, 1, .32, 0x18211d), bx(.82, .06, .64, 0, .03, 0, 0x2c3a35)]);
    if (i === 2) return merge([bx(.82, .56, .7, -.3, .28, 0, 0x33463f), bx(.84, .05, .72, -.3, .42, 0, 0x38ff94), bx(.7, .52, .64, .44, .26, .1, 0x4a5c54), bx(.62, .48, .6, -.12, .82, .04, 0x3a4c45), bx(.64, .05, .62, -.12, .92, .04, 0xffb04a)]);
    return merge([cyl(.2, .26, .24, 8, 0x17201d, 0, .12, 0), cyl(.075, .075, 1.7, 8, 0x9dffc8, 0, 1.05, 0), cyl(.13, .13, .12, 8, 0x17201d, 0, 1.94, 0)]);
  }
  /* 8 Glasscheibe im Rahmen, 9 Leuchtröhren-Ständer, 10 schwarze Bank, 11 Drehkreuz, 12 Serverschrank */
  function extra(bx, tint, merge) {
    var cyl = function (a, b, h, n, c, x, y, z) { return tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c); };
    return [
      merge([bx(3.9, 2.5, .05, 0, 1.35, 0, 0x7dffc8), bx(4.1, .14, .14, 0, 2.66, 0, 0xffffff), bx(4.1, .14, .14, 0, .07, 0, 0xffffff), bx(.14, 2.7, .14, -2.02, 1.35, 0, 0xffffff), bx(.14, 2.7, .14, 2.02, 1.35, 0, 0xffffff), bx(.5, 3, .03, -.8, 1.35, .03, 0xd8ffe8), bx(.2, 2.6, .03, .2, 1.35, .03, 0xd8ffe8)]),
      merge([bx(1.1, .14, .5, 0, .07, 0, 0x17201d), bx(.09, 2.3, .09, -.34, 1.25, 0, 0x9dffc8), bx(.09, 2.3, .09, 0, 1.25, 0, 0xffffff), bx(.09, 2.3, .09, .34, 1.25, 0, 0x9dffc8), bx(.96, .1, .2, 0, 2.44, 0, 0x26332f)]),
      merge([bx(2.1, .16, .8, 0, .46, 0, 0x0c1210), bx(2, .05, .7, 0, .56, 0, 0x26332f), bx(.12, .4, .6, -.8, .2, 0, 0x4a5c54), bx(.12, .4, .6, .8, .2, 0, 0x4a5c54)]),
      merge([bx(.34, 1, 1.1, -.5, .5, 0, 0x6a7c74), bx(.36, .06, 1.12, -.5, 1.02, 0, 0x26332f), bx(.8, .07, .07, .06, .86, 0, 0xd8e8e0), bx(.07, .5, .07, .1, .62, 0, 0xd8e8e0), bx(.2, .1, .04, -.5, 1.06, .4, 0xffb04a)]),
      merge([bx(.9, 2.1, .9, 0, 1.06, 0, 0x141c1a), bx(.76, .06, .92, 0, .5, .01, 0x38ff94), bx(.76, .06, .92, 0, .86, .01, 0x26332f), bx(.76, .06, .92, 0, 1.22, .01, 0x38ff94), bx(.76, .06, .92, 0, 1.58, .01, 0x7dffd0), bx(.3, .05, .93, .2, 1.8, .01, 0xffb04a)])
    ];
  }
  var PM = {};
  function propMat(kind) { if (kind === 8) { var g = PM.glass = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }); g.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGl;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGl=vec2(color.r,position.y);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGl;").replace("#include <color_fragment>", "float fr=step(.9,vGl.x),sk=step(.5,vGl.x)*(1.-fr);diffuseColor=vec4(mix(mix(vec3(.05,.24,.17),vec3(.42,.80,.62),sk),vec3(.30,.62,.50),fr),mix(mix(.22+.16*smoothstep(1.2,2.7,vGl.y),.20,sk),.92,fr));"); }; g.customProgramCacheKey = function () { return "nullGlas"; }; return g; } if (kind === 9) return PM.neon = new T.MeshBasicMaterial({ vertexColors: true }); return null; }
  var PC = { 1: [0xffa820, "cone"], 2: [0x7dffb8, "glass"], 3: [0x8aa89c, "metal"], 4: [0x4a5c54, "cardboard"], 9: [0xb8ffd8, "glass"], 10: [0x26332f, "wood"], 11: [0xa8b8b0, "metal"], 12: [0x38ff94, "glass"] };

  function parasols(k, put, open, split, o) {
    var i, j, n = 0, R = rng(909), N = k.N;
    function road(kind, i, d, r, turn) { i = (i + N) % N; if (split(i) || k.P[i].gap || open(i, d > 0 ? 1 : -1) || open((i + 4) % N, d > 0 ? 1 : -1)) return; var p = o.at(k, i, d, .02); o.add(kind, p[0], p[1], p[2], k.P[i].h + (turn || 0), r, PC[kind][0], PC[kind][1]); }
    function lane(sc, kind, j, d, r, turn, up) { if (j < 0 || j > sc.N) return; var p = o.scAt(sc, j, d, .04 + (up || 0)); o.add(kind, p[0], p[1], p[2], sc.P[j].h + (turn || 0), r, kind === 8 ? 0x9fffd8 : PC[kind][0], kind === 8 ? "glass" : PC[kind][1]); }
    function strip(v0, v1, step, off, kinds) { var a = k.at(v0), L = ((k.at(v1) - a) % N + N) % N; for (var e = 0, m = 0; e < L; e += step, m++) { var i = (a + e) % N, s = m % 2 ? 1 : -1; road(kinds[m % kinds.length], i, s * (k.P[i].hw + off), 1, R() * .5); } }
    function wall(v) { var i = k.at(v), h = k.P[i].hw; for (var d = -Math.floor(h / 4.1) * 4.1; d <= h; d += 4.1) { var p = o.at(k, i, d, .02); o.add(8, p[0], p[1], p[2], k.P[i].h, 2, 0x9fffd8, "glass"); } }
    strip(22.95, 3.3, 7, 1.3, [9, 2, 4, 9, 10, 4, 2, 3]); strip(3.75, 5.2, 4, -.35, [3, 4, 9, 12, 4, 2, 3]); wall(5.95); strip(5.99, 6.6, 3, 1.4, [10, 9, 3, 10, 2, 3, 9]); wall(6.64);
    strip(6.95, 8.9, 9, 1.2, [9, 1, 12, 1]); strip(9.55, 10.9, 9, 1.2, [12, 9, 4]); strip(12.2, 13.2, 7, 1.2, [9, 4, 12, 1]); strip(14.65, 15.6, 6, 1, [4, 9, 3, 12]); strip(15.8, 19.5, 11, .9, [9, 12]); strip(20.2, 21.3, 5, -.4, [10, 11, 2, 3, 11, 9]); strip(21.4, 22.3, 6, 1, [11, 2, 4]);
    /* Kurvenränder: Stapel, die beim Driften fliegen */
    [3.02, 3.2, 5.7, 5.86, 6.72, 7.4, 8.4, 10.05, 10.2, 13.02, 13.14, 15.02, 15.2, 18.9, 19.3, 20.0, 22.02, 22.8, 23.05].forEach(function (v, e) { i = k.at(v % 23); for (j = 0; j < 5; j++) { var q = k.P[(i + j * 2) % N], s = q.k > 0 ? -1 : 1; road([4, 12, 4, 9, 3][(j + e) % 5], i + j * 2, s * (q.hw + 1.1), 1, R()); } });
    function front(sc, j, up) { [-4.1, 0, 4.1].forEach(function (d) { lane(sc, 8, j, d, 2.0, 0, up); }); }
    o.cuts.forEach(function (sc, c) {
      var a = Math.max(23, sc.inInner.cut + 5), b = Math.min(sc.N - 20, sc.outInner.cut - 5);
      if (c === 0) { front(sc, a); for (j = a + 4; j < b; j += 4) { lane(sc, [12, 4, 10, 2][(j >> 2) % 4], j, j % 8 ? 4.4 : -4.4, 1, R()); } front(sc, Math.round((a + b) / 2)); front(sc, b); }
      if (c === 1) { front(sc, a); front(sc, sc.lip + 7, 1.6); for (j = sc.lip + 18; j < b; j += 5) { lane(sc, 9, j, 4.4, 1); lane(sc, 12, j + 2, -4.4, 1, R()); } }
      if (c === 2) { for (j = a; j < b; j += 4) lane(sc, [4, 9, 12][(j >> 2) % 3], j, j % 8 ? 4.4 : -4.4, 1, R()); }
      if (c === 3) { [-4.6, 4.6].forEach(function (d) { lane(sc, 11, a + 2, d, .9); lane(sc, 11, a + 3, d, .9); }); for (j = a + 7; j < b; j += 5) lane(sc, [10, 2, 4, 9][(j / 5 | 0) % 4], j, (j / 5 | 0) % 2 ? 4.6 : -4.6, .95, R()); front(sc, Math.round((a + b) / 2)); front(sc, b); }
    });
  }

  return { TRACK: TRACK, path: path, guide: guide, WORLD: WORLD, tune: tune, sky: sky, rail: rail, island: island, railGlow: .8, walk: walk, surfaces: surfaces, asphalt: asphalt, verge: verge, settle: C.settle, seams: C.seams, aprons: C.aprons, lane: C.lane, tunnels: tunnels, zones: zones, fixtures: fixtures, ground: ground, scenery: scenery, prop: prop, extra: extra, propMat: propMat, parasols: parasols, CORNERS: CORNERS };
})();
