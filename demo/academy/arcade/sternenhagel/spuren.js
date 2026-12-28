/* Sternenhagel – Zusatzspuren (SPUR): live erzeugter Synthie-Bass, Arpeggio, Fläche und Schläge über klang/flug.mp3, klang/kampf.mp3, klang/meridian.mp3 und klang/tiefsee.mp3.
   Jede Welt (WELT) und jeder Boss (BOSS) hat eigene Muster und Klangfarben; klang.js ruft SPUR.plan() auf und nennt Datei, Stelle und Lage.
   Tonart es-Moll. AKK = Grundton je Takt: E es-Moll, B H-Dur, G as-Moll, F Fis-Dur, C Cis-Dur, A B-Dur, D f-Moll.
   Bassmuster, 16 Zeichen je Takt: X/x Grundton betont/leise, O/o Oktave, f Quinte, - halten, . Pause. Arpeggio: 1 3 5 Akkordtöne, 8 Oktave, . Pause. */
window.SPUR = (function () {
  "use strict";
  var AKK = ["BBEEBBEEEEEEBBGGEEEEBBGGEEBBGGEEEEBBFFCCEEBBGGAABBCCEFAABBGGEEFFEEBBGGEA", "EEBBGGEEFFBBGGEEFFEEEEBBGGEEBBGGEAAAEEEEBBGGEEBBGGEAEEBBGGEAEEEE", "E" + "EEBBFFGAEEBBFFDA" + "EEEEECBBEAEA" + "EEBBFFGAEEBBFFGAEEBBFFDA" + "EEBBFFGA" + "EEEE", "EEEEBBFFGAEEBBFFGAEEBBFFGAGGEEBBAAEEEEBBBBGGEEFFAAEEBBFFGAEEBBFFGAEE"];
  var TON = { E: [39, 3], B: [35, 4], G: [32, 3], F: [30, 4], C: [37, 4], A: [34, 4], D: [29, 3] };
  /* Stärke der Zusatzspuren je Abschnitt: [ab Takt, Stärke am Anfang, Stärke am Ende] */
  var KRAFT = [[[0, 0, .2], [4, .3, .7], [8, .85, .85], [24, .7, .8], [32, 0, 0], [40, .15, .45], [48, .5, 1], [56, 1.1, 1.1], [72, 0, 0]], [[0, .5, .8], [2, .95, .95], [18, 1.05, 1.05], [34, .6, 1.1], [36, 1.15, 1.15], [52, 1.2, 1.2], [60, 0, 0], [64, 0, 0]], [[0, 0, .2], [1, .5, .8], [9, .8, .9], [17, 0, 0], [26, 0, .7], [29, .8, .85], [53, .35, .35], [61, 0, 0], [65, 0, 0]], /* tiefsee.mp3 hat Bass und Schläge schon selbst */ [[0, 0, 0], [10, .15, .25], [26, 0, 0], [34, .3, .6], [50, .3, .3], [66, 0, 0], [68, 0, 0]]];
  /* b Bassmuster, s Säge, q Rechteck, cut Filter, env Filterhub, det Verstimmung, zerr Verzerrung, v Lautstärke · a Arpeggio, ao Oktave, am [Säge, Dreieck, Sinus], af Filter, av Lautstärke, echo
     f Fläche · eq [Tiefen, Mitten, Höhen] in dB für die Musikdatei · wucht Tiefschlag alle n Takte, st Stampfer (Muster) */
  var WELT = [
    { b: "X.xxX.xxX.xxX.xo", s: 1, q: .2, cut: 230, env: 900, det: 9, zerr: .3, v: .8, a: "1.3.5.8.5.3.5.3.", ao: 24, am: [.15, 1, 0], af: 2600, av: .4, echo: .4, f: .3, eq: [-3, 0, -2] },
    { b: "X--xX.x.X--xx.f.", s: .6, q: .7, cut: 260, env: 700, det: 6, zerr: .2, v: .8, a: "1..5..8..5..3.5.", ao: 24, am: [.5, .6, 0], af: 1500, av: .5, echo: .55, f: .45, eq: [-3, 1, -3] },
    { b: "XxxxXxxxXxxxXxxx", s: 1.1, q: .4, cut: 180, env: 620, det: 14, zerr: .9, v: .64, a: "1.....3.1.....5.", ao: 12, am: [1, 0, 0], af: 900, av: .5, echo: .2, f: .2, eq: [-2, -1, -5] },
    { b: "X...x.x.X...x.o.", s: .8, q: .1, cut: 280, env: 1100, det: 5, zerr: .1, v: 1.15, a: "1358535813585358", ao: 36, am: [0, .3, 1], af: 6000, av: .34, echo: .5, f: .3, eq: [-3, -2, 1.5] },
    { b: "XoxoXoxoXoxoXoxO", s: 1, q: .5, cut: 260, env: 1300, det: 10, zerr: .45, v: .72, a: "1535853515358535", ao: 24, am: [1, .2, 0], af: 2300, av: .32, echo: .3, f: .15, eq: [-4, 0, -1] },
    { b: "X-------X---x-x-", s: 1.1, q: .3, cut: 150, env: 520, det: 24, zerr: .7, v: .5, a: "8.......5.....3.", ao: 24, am: [0, .5, 1], af: 1800, av: .5, echo: .7, f: .75, eq: [-2, -2, -6], wucht: 8 },
    /* Tiefsee */ { b: "X---..x-X---..o-", s: .7, q: .3, cut: 200, env: 520, det: 16, zerr: .2, v: .95, a: "1..5..8..3..5...", ao: 36, am: [0, .5, 1], af: 3200, av: .5, echo: .75, f: .85, eq: [-2, -2, -4] },
    /* Stahlfestung */ { b: "XxX.XxX.XxX.XxOx", s: 1, q: .9, cut: 210, env: 1000, det: 9, zerr: .85, v: .7, a: "1.1.5.1.1.8.5.3.", ao: 12, am: [1, .2, 0], af: 1600, av: .42, echo: .25, f: .15, eq: [-3, 0, -2], st: "....X.......X..." }];
  var BOSS = [
    /* Rammbock */ { b: "XxXxXxXxXxXxXxOx", s: 1, q: .4, cut: 230, env: 950, det: 10, zerr: .7, v: .72, a: "1...5...1...8...", ao: 24, am: [1, 0, 0], af: 1500, av: .3, echo: .3, f: .1, eq: [-3, 0, -2] },
    /* Festung, riesig */ { b: "X---X-xxX---X-X-", s: 1.2, q: .7, cut: 160, env: 700, det: 18, zerr: 1, v: .6, a: "", ao: 12, am: [1, 0, 0], af: 900, av: 0, echo: .2, f: .6, eq: [-3, -1, -5], wucht: 2, st: "X.......X......." },
    /* Nachtfalter */ { b: "X.xxX.xxX.xxXxOo", s: .9, q: .3, cut: 250, env: 1300, det: 8, zerr: .5, v: .8, a: "1.35.8.53.5.8.5.", ao: 24, am: [.5, .7, 0], af: 2400, av: .4, echo: .5, f: .2, eq: [-3, 1, -2] },
    /* Frostzahn */ { b: "X..X..x.X..X..o.", s: 1, q: .2, cut: 260, env: 1200, det: 7, zerr: .4, v: .9, a: "8.5.3.5.8.5.3.1.", ao: 36, am: [0, .3, 1], af: 6000, av: .4, echo: .5, f: .3, eq: [-3, -2, 1], st: "X..X..X........." },
    /* Neonwächter */ { b: "XxoxXxoxXxoxXoxO", s: .9, q: .8, cut: 240, env: 1900, det: 11, zerr: .8, v: .68, a: "1853185318531853", ao: 24, am: [1, 0, 0], af: 2000, av: .34, echo: .3, f: .1, eq: [-4, 0, -1] },
    /* Singularität, riesig */ { b: "X-----x-X-x-X-xx", s: 1.3, q: .5, cut: 140, env: 800, det: 28, zerr: 1, v: .58, a: "8.......5.......", ao: 24, am: [0, .4, 1], af: 1600, av: .5, echo: .7, f: .9, eq: [-2, -2, -7], wucht: 2, st: "X.......X..X...." },
    /* Leviathan */ { b: "X---X---X-x-X-x-", s: 1.2, q: .4, cut: 160, env: 780, det: 20, zerr: .8, v: .75, a: "8...5...3...5...", ao: 24, am: [0, .5, 1], af: 2400, av: .5, echo: .7, f: .7, eq: [-3, -1, -4], wucht: 2 },
    /* Hochofen */ { b: "XXx.XXx.XXx.XxXO", s: 1.1, q: 1, cut: 190, env: 1200, det: 13, zerr: 1, v: .72, a: "1.1.8.1.1.5.1.3.", ao: 12, am: [1, 0, 0], af: 1700, av: .4, echo: .2, f: .2, eq: [-3, 0, -3], wucht: 4, st: "X...X...X...X..." },
    /* Der große Sauger */ { b: "X-x-X-xXX-x-XxXO", s: 1.3, q: .8, cut: 170, env: 1050, det: 18, zerr: 1, v: .78, a: "8.5.3.5.8.5.3.1.", ao: 24, am: [.8, .4, 0], af: 2100, av: .42, echo: .4, f: .7, eq: [-1, 0, -1], wucht: 2, st: "X...X...X..X.X.." }];
  /* Donnerwal */ var WAL = { b: "X-xXX-xXX-xXXxXo", s: 1.3, q: .6, cut: 190, env: 1150, det: 16, zerr: 1, v: .95, a: "1.5.8.5.1.5.8.3.", ao: 24, am: [.8, .4, 0], af: 2300, av: .42, echo: .45, f: .9, eq: [1.5, 0, 1], wucht: 2, st: "X...X...X...X.X." };
  /* Fischjagd */ var JAGD = { b: "XxxXxxXxXxxXxxXO", s: 1.2, q: .5, cut: 210, env: 1300, det: 12, zerr: .85, v: .9, a: "1535853515358535", ao: 24, am: [.7, .5, .2], af: 2500, av: .4, echo: .4, f: .5, eq: [0, 0, 1], wucht: 4, st: "X...X...X...X..." };
  var S = {}, ac = null, N = null, P = null, wer = "", k = 0, seg = null;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function G(v, z) { var g = ac.createGain(); g.gain.value = v; if (z) g.connect(z); return g; }
  function F(t, f, q, z) { var b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(z); return b; }
  function O(t, z) { var o = ac.createOscillator(); o.type = t; o.connect(z); o.start(); return o; }
  /* kette: ein = Eingang für die Musikdatei, ziel = Ausgang */
  S.bau = function (a, ziel) { ac = a; N = {}; var i, c = new Float32Array(1025), w;
    N.pm = G(1, ziel); N.hi = F("highshelf", 3200, 0, N.pm); N.mi = F("peaking", 850, .7, N.hi); N.lo = F("lowshelf", 110, 0, N.mi); N.ein = N.lo;
    N.pump = G(1, ziel);
    N.bv = G(0, N.pump); N.bh = F("highpass", 38, .5, N.bv); N.bf = F("lowpass", 200, 5, N.bh); N.bs = ac.createWaveShaper(); for (i = 0; i < 1025; i++) { w = i / 512 - 1; c[i] = Math.tanh(w * 2.2); } N.bs.curve = c; N.bs.connect(N.bf); N.bz = G(.4, N.bs);
    N.g1 = G(1, N.bz); N.g2 = G(.3, N.bz); N.o1 = O("sawtooth", N.g1); N.o2 = O("sawtooth", N.g1); N.o3 = O("square", N.g2);
    N.dl = ac.createDelay(1); N.dl.delayTime.value = 240 / 105 / 16 * 3; N.dg = G(.3, N.dl); N.df = F("lowpass", 2200, 0, N.dg); N.dl.connect(N.df); N.du = G(.7, N.pump); N.df.connect(N.du);
    N.av = G(0, N.pump); N.ds = G(.4, N.dl); N.av.connect(N.ds); N.af = F("lowpass", 2000, 2, N.av); N.a = ["sawtooth", "triangle", "sine"].map(function (t) { var g = G(0, N.af); return { g: g, o: O(t, g) }; });
    N.fv = G(0, N.pump); N.ff = F("lowpass", 700, .8, N.fv); N.f = [0, 1, 2].map(function (n) { var o = O("sawtooth", N.ff); o.detune.value = n * 9 - 9; return o; });
    N.rb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); c = N.rb.getChannelData(0); for (i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
    return N.ein; };
  function alle() { var L = [N.pm.gain, N.pump.gain, N.bv.gain, N.bf.frequency, N.bz.gain, N.g1.gain, N.g2.gain, N.av.gain, N.af.frequency, N.fv.gain, N.ff.frequency]; [N.o1, N.o2, N.o3].concat(N.f, N.a.map(function (a) { return a.o; })).forEach(function (o) { L.push(o.frequency); }); return L; }
  function ziel(p, v, at, s) { p.setTargetAtTime(v, at, s); }
  function kraft(d, takt) { var L = KRAFT[d], i = 0; while (i < L.length - 2 && takt >= L[i + 1][0]) i++; return L[i][1] + (L[i][2] - L[i][1]) * Math.min(1, (takt - L[i][0]) / (L[i + 1][0] - L[i][0])); }
  /* Klangfarbe zum Taktanfang wechseln */
  function farbe(L, at) { var w = L.wal ? "wal" : L.jagd ? "jagd" : L.boss ? "b" + L.boss.k : "w" + L.welt; if (w === wer) return; wer = w; P = L.wal ? WAL : L.jagd ? JAGD : L.boss ? BOSS[L.boss.k % BOSS.length] : WELT[L.welt % WELT.length];
    ziel(N.lo.gain, P.eq[0], at, .25); ziel(N.mi.gain, P.eq[1], at, .25); ziel(N.hi.gain, P.eq[2], at, .25); ziel(N.g1.gain, P.s, at, .02); ziel(N.g2.gain, P.q * .6, at, .02); ziel(N.bz.gain, .25 + P.zerr * .6, at, .02);
    ziel(N.o1.detune, -P.det, at, .02); ziel(N.o2.detune, P.det, at, .02); N.a.forEach(function (a, i) { ziel(a.g.gain, P.am[i], at, .02); }); ziel(N.ds.gain, P.echo, at, .05); }
  /* Tiefschlag mit Nachhall: tief fallender Ton und dumpfes Rauschen */
  function schlag(at, v, lang) { var o = ac.createOscillator(), g = G(0, N.pump), s = ac.createBufferSource(), l, h = G(0, N.pump); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(39, at + .16); g.gain.setValueAtTime(v, at); ziel(g.gain, 0, at + .03, lang * .3); o.connect(g); o.start(at); o.stop(at + lang * 2);
    s.buffer = N.rb; l = F("lowpass", 900, .5, h); l.frequency.setValueAtTime(1400, at); ziel(l.frequency, 120, at, lang * .2); h.gain.setValueAtTime(v * .5, at); ziel(h.gain, 0, at + .01, lang * .22); s.connect(l); s.start(at); s.stop(at + Math.min(.95, lang * 1.5)); o.onended = function () { g.disconnect(); h.disconnect(); }; }
  function note(at, t, L0, rate, d) { var takt = Math.floor(k / 16), i = k % 16, L = L0, a = AKK[d][takt] || "E", T = TON[a], K = kraft(d, k / 16) * (L0.wal ? 1.3 : L0.jagd ? 1.25 : 1), st = t * .86, z, n, e, q, r, l;
    if (!i || !P) { farbe(L, at); if (P.wucht && takt % P.wucht === 0 && K > .6) schlag(at, .5, L.boss ? .9 : .7); }
    if (P.st && P.st[i] === "X" && K > .6) schlag(at, .34, .3);
    /* Pumpen auf jedem Viertel */
    if (i % 4 === 0) { q = Math.min(1, K); ziel(N.pump.gain, 1 - .62 * q, at, .005); ziel(N.pump.gain, 1, at + .06, .09); ziel(N.pm.gain, 1 - .2 * q, at, .006); ziel(N.pm.gain, 1, at + .06, .08); }
    /* Bass */
    z = P.b[i]; if (z !== "." && z !== "-") { for (l = 1; i + l < 16 && P.b[i + l] === "-"; l++); n = T[0] + (z === "O" || z === "o" ? 12 : z === "f" ? 7 : 0); e = z === "X" || z === "O"; r = hz(n) * rate;
      [N.o1, N.o2, N.o3].forEach(function (o) { o.frequency.setValueAtTime(r, at); });
      ziel(N.bv.gain, P.v * K * (e ? .46 : .33), at, .004); ziel(N.bv.gain, 0, at + st + (l - 1) * t, .022);
      q = (P.cut + P.env * (e ? 1 : .5)) * (.45 + .55 * K); ziel(N.bf.frequency, q, at, .006); ziel(N.bf.frequency, P.cut * (.7 + .5 * K), at + .02, l > 1 ? .22 : .06); }
    /* Arpeggio */
    z = P.a[i]; if (z && z !== "." && P.av) { n = T[0] + P.ao + (z === "3" ? T[1] : z === "5" ? 7 : z === "8" ? 12 : 0); while (n > 41 + P.ao + 12) n -= 12; N.a.forEach(function (x) { x.o.frequency.setValueAtTime(hz(n) * rate, at); });
      ziel(N.av.gain, P.av * .3 * Math.max(.25, K), at, .004); ziel(N.av.gain, 0, at + .05, .07); ziel(N.af.frequency, P.af * (.5 + .5 * K), at, .01); }
    /* Fläche: ein Akkord je Takt */
    if (!i) { N.f.forEach(function (o, j) { n = T[0] + 12 + [0, T[1], 7][j]; ziel(o.frequency, hz(n < 48 ? n + 12 : n) * rate, at, .03); }); ziel(N.fv.gain, P.f * .055 * (.6 + .5 * K), at, .4); ziel(N.ff.frequency, 350 + 700 * K, at, .5); } }
  /* c = laufender Abschnitt {d, t, pos}, L = Lage {welt, boss}; plant alles bis kurz nach jetzt */
  S.plan = function (c, L, takt, rate, n) { var st = takt / 16, at; if (!N) return; if (c !== seg) { seg = c; k = Math.ceil(c.pos / st - .001); alle().forEach(function (p) { p.cancelScheduledValues(c.t); }); ziel(N.bv.gain, 0, c.t, .02); ziel(N.av.gain, 0, c.t, .03); ziel(N.pump.gain, 1, c.t, .02); ziel(N.pm.gain, 1, c.t, .02); }
    while ((at = c.t + (k * st - c.pos) / rate) < n + .22 && k * st < c.bis - .001) { if (at >= n) note(at, st / rate, L, rate, c.d); k++; } };
  S.info = function () { return { farbe: wer, schritt: k }; };
  return S;
})();
