/* Sternenhagel – Effekte: Explosionen als Pixel-Bildfolgen mit weicher Lichtebene darüber (boom, tick, draw, glow),
   harte Pixelschatten und Seitenwände (shadow, deep), Warp der Bosse (warp) und errechnete Explosionsklänge (fx).
   Alles auf der Spielleinwand bleibt im Pixelraster, nur das Licht (PX.light) ist weich. E.off = Versatz des Spielfelds. */
window.EF = (function () {
  "use strict";
  var E = { off: 0 }, mk = PX.mk;
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function hs(a, b) { var n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
  function vn(x, y) { var a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var p = hs(a, b), q = hs(a + 1, b), r = hs(a, b + 1), s = hs(a + 1, b + 1); return p + (q - p) * f + (r - p) * g * (1 - f) + (s - q) * f * g; }
  function tint(s, col) { var c = mk(s.width, s.height), x = c.getContext("2d"); x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }

  /* Seitenwand nach unten: gibt Bossen und Plattformen Tiefe (Bild wird unten d Pixel höher) */
  E.side = function (s, d) { if (s._sd) return s._sd; var t = tint(s, "#0b0b1e"), l = mk(s.width, s.height), x = l.getContext("2d"), c = mk(s.width, d), i; x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(6,6,24,.62)"; x.fillRect(0, 0, l.width, l.height); c = mk(s.width, s.height + d); x = c.getContext("2d"); x.drawImage(t, 0, d); for (i = d - 1; i > 0; i--) x.drawImage(l, 0, i); return s._sd = c; };
  /* harter Pixelschatten */
  E.shadow = function (c, s, x, y, a, al) { var q = s._sh || (s._sh = tint(s, "#05040f")); c.globalAlpha = al; PX.put(c, q, x, y, a ? { a: a } : 0); c.globalAlpha = 1; };

  /* Leuchtfleck auf der Lichtebene */
  var GL = {}, RG = {}; E.glow = function (c, x, y, r, col, a) { if (a <= 0) return; if (PX.quer && PX.quer.an) { var t = x; x = PX.quer.H - y - E.off; y = t + PX.quer.oy; } var Q = PX.glows; if (Q) { if (Q.n > 598) return; var k = RG[col] || (RG[col] = rgb(col).map(function (v) { return v / 255; })), i = Q.n++ * 7, d = Q.d; d[i] = x + E.off; d[i + 1] = y; d[i + 2] = r; d[i + 3] = k[0]; d[i + 4] = k[1]; d[i + 5] = k[2]; d[i + 6] = Math.min(1, a); return; } var L = PX.light; if (!L) return; var g = GL[col]; if (!g) { g = GL[col] = mk(64, 64); var q = g.getContext("2d"), k = rgb(col).join(), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "rgba(" + k + ",1)"); d.addColorStop(.25, "rgba(" + k + ",.5)"); d.addColorStop(.6, "rgba(" + k + ",.12)"); d.addColorStop(1, "rgba(" + k + ",0)"); q.fillStyle = d; q.fillRect(0, 0, 64, 64); } L.globalAlpha = Math.min(1, a); L.imageSmoothingEnabled = true; L.drawImage(g, x + E.off - r, y - r, r * 2, r * 2); L.globalAlpha = 1; };

  /* ---------- Explosionen ---------- */
  var FR = 14, DIA = [9, 13, 19, 27, 39, 55, 77], FB = [], fire = [], bits = [], lights = E.lights = [], COL = ["#fff0b0", "#ffdc58", "#ffb81e", "#ff8c12", "#e8400e", "#a01c24", "#56203c"].map(rgb), SMO = ["#77708c", "#565072", "#3b365a"].map(rgb), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /* Bildfolge: Rauschen wandert nach außen, Hitze sinkt über sieben Farbstufen bis zum Rauch; Übergänge gerastert */
  function frames(S, v) { var c = mk(S * FR, S), x = c.getContext("2d"), im = x.createImageData(S * FR, S), q = im.data; for (var f = 0; f < FR; f++) { var t = f / (FR - 1), R = .42 + .54 * Math.pow(t, .4); for (var y = 0; y < S; y++) for (var i = 0; i < S; i++) { var X = (i - S / 2 + .5) / (S / 2), Y = (y - S / 2 + .5) / (S / 2), d = Math.sqrt(X * X + Y * Y); if (d > 1) continue; var k = 1 / (.55 + t * .75), a = X * k, b = Y * k, N = vn(a * 2.8 + v * 19 + t * X, b * 2.8 + v * 7 + t * Y) * .64 + vn(a * 6 + v * 31, b * 6 - t) * .36, D = (1 - d / R) + (N - .5) * 1.05, B = (BAY[(y & 3) * 4 + (i & 3)] + .5) / 16 - .5; if (D * 6 * cl((1 - t) * 2.4) < .5 + B * (t > .45 ? 1 : .3)) continue;
            var H = D * 1.2 * (1 - t * .72) + (1 - t * 2.1) * .36 + (N - .5) * (.3 + .5 * t), n = Math.floor((1.02 - H) * 7.4 + B * .8), p = n < 7 ? COL[Math.max(0, n)] : SMO[Math.max(0, Math.min(2, Math.floor(1.4 + (X + Y) * 1.1 + B * .8 - (N - .5) * 2)))], o = (y * S * FR + f * S + i) * 4; q[o] = p[0]; q[o + 1] = p[1]; q[o + 2] = p[2]; q[o + 3] = 255; } } x.putImageData(im, 0, 0); return c; }
  function build2() { if (!FB.length) FB = DIA.map(function (S) { return [0, 1, 2].map(function (v) { return frames(S, v); }); }); }
  if (window.requestIdleCallback) requestIdleCallback(build2, { timeout: 600 });
  function size(r) { var i = 0; while (i < DIA.length - 1 && DIA[i] < r * 2) i++; return i; }
  /* Druckwelle: verbiegt das fertige Bild ringförmig (boden.js), a = Stärke in Pixeln, R = Reichweite */
  var waves = E.waves = []; E.wave = function (x, y, a, R, l) { if (waves.length > 3) waves.shift(); waves.push({ x: x, y: y, a0: a, a: a, R: R, r: 4, t: 0, l: l }); };
  E.flamme = function (x, y, z) { if (fire.length < 130) fire.push({ x: x, y: y, z: z, t: .06, l: .55 + Math.random() * .3, v: Math.floor(Math.random() * 3), vx: Math.random() * 10 - 5, vy: -14 }); };
  /* große Lichtringe (Superbombe, Untergang eines Bosses) */
  E.nova = function (x, y, r) { for (var i = 0; i < 3; i++) fire.push({ x: x, y: y, r: r * (1 - i * .22), t: -i * .09, l: .8, ring: 1 }); lights.push({ x: x, y: y, r: r * .5, i0: 1.8, i: 1.8, t: 0, l: .9, c: [.8, .9, 1] }); };
  E.clear = function () { fire = []; bits = []; lights.length = 0; waves.length = 0; };
  E.boom = function (x, y, r, o) { o = o || {}; build2(); var i, a, d, n = fire.length > 70 ? 1 : 2 + Math.round(r / 5);
    for (i = 0; i < n; i++) { a = Math.random() * 6.28; d = i ? r * (.4 + Math.random() * .65) : 0; fire.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: size(r * (i ? .45 + Math.random() * .4 : 1.35)), t: i ? -Math.random() * (.06 + r * .006) : 0, l: (.40 + r * .015) * (.8 + Math.random() * .4), v: Math.floor(Math.random() * 3), vx: Math.cos(a) * d * .5, vy: Math.sin(a) * d * .5 + 9 }); }
    if (r > 11) fire.push({ x: x, y: y, r: r * (r > 22 ? 3 : 2.3), t: 0, l: .30 + r * .006, ring: 1 });
    for (i = 0; i < Math.min(9, r / 3.2) && bits.length < 90; i++) { a = Math.random() * 6.28; d = (32 + r * 3.4) * (.4 + Math.random()); bits.push({ x: x, y: y, vx: Math.cos(a) * d, vy: Math.sin(a) * d, s: r > 14 && Math.random() < .5 ? 3 : 2, t: .55 + Math.random() * .7, c: PX.pick(o.col || ["#5f6478", "#8a90ab", "#454b63"]), hot: Math.random() < .55 }); }
    PX.spark(x, y, Math.min(30, 7 + r * .8), ["#ffffff", "#fff2b0", "#ffc04a", "#ff7a1a", "#a8300c"], 70 + r * 6, { t: .55, g: 60, z: 1 });
    lights.push({ x: x, y: y, r: 14 + r * 1.5, i0: Math.min(1.7, .6 + r * .05), t: 0, l: .3 + r * .013, b: r }); if (lights.length > 24) lights.shift();
    if (r > 21) E.wave(x, y, Math.min(5, r * .13), r * 4.6, .4 + r * .006); PX.shake(Math.min(6, r / 5)); E.bang(x, r); if (r > 24) PX.freeze(.04); };
  E.tick = function (dt) { for (var w = waves.length; w--;) { var W = waves[w], u; W.t += dt; u = W.t / W.l; if (u >= 1) { waves.splice(w, 1); continue; } W.r = 4 + W.R * (1 - Math.pow(1 - u, 2)); W.a = W.a0 * (1 - u); } fire = fire.filter(function (f) { f.t += dt; if (f.vx != null && f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; } return f.t < f.l; }); bits = bits.filter(function (b) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * .8; b.vy += 34 * dt; if (b.hot && Math.random() < dt * 30) fire.push({ x: b.x, y: b.y, z: Math.random() < .6 ? 0 : 1, t: .12, l: .5, v: Math.floor(Math.random() * 3), vx: 0, vy: 6 }); return b.t > 0; }); for (var i = lights.length; i--;) { var l = lights[i]; l.t += dt; l.i = l.i0 * Math.pow(1 - l.t / l.l, 1.6); if (l.t >= l.l) lights.splice(i, 1); } };
  E.draw = function (c) { /* Licht vieler Explosionen zugleich teilen, sonst addiert es sich zu einem weißen Kreis */ var hell = 0; lights.forEach(function (l) { if (l.b) hell += (1 - l.t / l.l) * Math.min(1, l.b / 18); }); hell = 1 / (1 + Math.max(0, hell - .6) * .55); bits.forEach(function (b) { var x = Math.round(b.x), y = Math.round(b.y); c.fillStyle = "#0b0b1e"; c.fillRect(x - 1, y - 1, b.s + 1, b.s + 1); c.fillStyle = b.c; c.fillRect(x - 1, y - 1, b.s, b.s); });
    fire.forEach(function (f) { if (f.t < 0) return; var q = f.t / f.l; if (f.ring) { PX.circle(c, f.x, f.y, f.r * Math.sqrt(q), q < .55 ? "#ffcf2a" : q < .8 ? "#ff8c12" : "#7e2553"); return; } var S = DIA[f.z]; c.drawImage(FB[f.z][f.v], Math.min(FR - 1, Math.floor(q * FR)) * S, 0, S, S, Math.round(f.x - S / 2), Math.round(f.y - S / 2), S, S); if (S > 13 && q < .55) E.glow(c, f.x, f.y, S * .95, "#ff6a18", (.55 - q) * .62 * hell); });
    lights.forEach(function (l) { if (!l.b) return; var q = l.t / l.l; if (q < .22) E.glow(c, l.x, l.y, 6 + l.b * 1.7, "#ffb458", (1 - q / .22) * .55 * hell); E.glow(c, l.x, l.y, 22 + l.b * 4.2, "#ff6414", l.i * .20 * hell); }); };

  /* Warp: Bild zerfällt in Zeilen und zieht sich zum Lichtstrich zusammen; k = 0 ganz da … 1 weg */
  E.warp = function (c, s, x, y, k, T) { var w = s.width, h = s.height, y0 = Math.round(y - h / 2), n = 1 - k; for (var i = 0; i < h; i++) { if (hs(i, 7) < k * 1.25 - .5) continue; var j = Math.sin(i * .55 + T * 26) * k * 26 + (hs(i, Math.floor(T * 30)) - .5) * k * 30, W = Math.max(2, Math.round(w * (n * n * .96 + .04))); c.drawImage(s, 0, i, w, 1, Math.round(x - W / 2 + j * n), y0 + i, W, 1); }
    var H = Math.round(h * (.5 + k * .7)), a = Math.sin(Math.min(1, k) * 3.14); if (k > .25) { [["#1c5cff", 3], ["#7ad8ff", 2], ["#ffffff", 1]].forEach(function (q) { c.fillStyle = q[0]; var b = Math.max(1, Math.round(q[1] * a)); c.fillRect(Math.round(x) - b, Math.round(y - H / 2), b * 2, H); }); } E.glow(c, x, y, 30 + 46 * a, "#3a9aff", .25 + a * .75); E.glow(c, x, y, 16 + 20 * a, "#ffffff", a * .7); };

  /* ---------- Klang: Explosionen werden einmal errechnet, mehrere Varianten je Größe ---------- */
  var RATE = 32000, KIT = {}, buf = null, out = null, wum = null, last = {}, load = 0, seen = 0;
  /* Weiche Explosion in Stereo: breites Rauschen, dessen Höhen zügig abklingen, darunter ein leises Grollen. Bewusst ohne tiefen Einzelton
     (viele davon hintereinander klingen wie Trommeln) und ohne harte Echos (klingen blechern).
     len Dauer, hi/lo Höhenanteil am Anfang/Ende, fall wie schnell er sinkt, at Anschlag in s, dec Abklingen, tail Nachhall-Anteil, rum Grollen, hp Bässe darunter weg, kn Knistern je s */
  function synth(o) { var n = Math.floor(o.len * RATE), D = [new Float32Array(n), new Float32Array(n)], mx = 0, i, c, b0 = 0, rum = new Float32Array(n); function f1(f) { return 1 - Math.exp(-6.283 * f / RATE); }
    for (i = 0, c = 0; i < n; i++) { b0 += ((Math.random() * 2 - 1) - b0) * f1(130); c += (b0 - c) * f1(160); rum[i] = c * 9 * (1 - Math.exp(-i / RATE / .03)) * Math.exp(-i / RATE * o.dec * .6); }
    D.forEach(function (d) { var p = [0, 0, 0], a = 0, b = 0, h = 0, g = 0, kz = 0, k1 = 0, k2 = 0; for (i = 0; i < n; i++) { var t = i / RATE, w = Math.random() * 2 - 1, k = f1(o.lo + (o.hi - o.lo) * Math.exp(-t * o.fall)), v;
        p[0] = .997 * p[0] + w * .099; p[1] = .963 * p[1] + w * .2965; p[2] = .57 * p[2] + w * 1.0527; v = (p[0] + p[1] + p[2] + w * .1848) * .3; a += (v - a) * k; b += (a - b) * k;
        if (t > .06 && Math.random() < o.kn / RATE * Math.exp(-t * 2.5 / o.len)) kz = .25 + Math.random() * .5; kz *= .9935; k1 += (w * kz - k1) * f1(2400); k2 += (k1 - k2) * f1(500);
        v = b * (1 - Math.exp(-t / o.at)) * ((1 - o.tail) * Math.exp(-t * o.dec) + o.tail * Math.exp(-t * o.dec * .32)) + (k1 - k2) * .16 + rum[i] * o.rum; h += (v - h) * f1(o.hp); v -= h; g = Math.tanh(v * 1.2); d[i] = g * (i > n * .6 ? Math.pow((n - i) / (n * .4), 1.6) : 1); mx = Math.max(mx, Math.abs(d[i])); } });
    D.forEach(function (d) { for (i = 0; i < n; i++) d[i] *= .9 / mx; }); return D; }
  function build() { var i; KIT.s = []; KIT.m = []; KIT.l = []; for (i = 0; i < 5; i++) KIT.s.push(synth({ len: .6, hi: 4200 + i * 450, lo: 420, fall: 9 + i, at: .005, dec: 8.5 - i * .4, tail: .16, rum: .10, hp: 150, kn: 16 })); for (i = 0; i < 4; i++) KIT.m.push(synth({ len: 1.2, hi: 4600 + i * 400, lo: 340, fall: 6.5, at: .006, dec: 5 - i * .3, tail: .24, rum: .28, hp: 90, kn: 24 })); for (i = 0; i < 2; i++) KIT.l.push(synth({ len: 2.8, hi: 5200, lo: 260, fall: 3.6, at: .009, dec: 2.7, tail: .34, rum: .5, hp: 45, kn: 30 }));
    KIT.d = [synth({ len: 2.6, hi: 2600, lo: 220, fall: 3, at: .02, dec: 2, tail: .5, rum: .7, hp: 40, kn: 14 })]; }
  /* ---------- Waffen: je Waffe ein eigener Klang in mehreren Varianten ----------
     fn(t, z) liefert den Rohklang zur Zeit t; z hält Rauschen (z.w), Phasen und Filter fest. top = Höhen über dieser Frequenz abschneiden (sonst klingt es blechern) */
  function gun(len, top, drive, fn, soft) { /* soft = Anschlagzeit in Abtastwerten, größer = weicher */ var n = Math.floor(len * RATE), d = new Float32Array(n), z = { p: 0, q: 0, a: 0, b: 0, c: 0, e: 0, g: 0, w: 0 }, l1 = 0, l2 = 0, hp = 0, k = 1 - Math.exp(-6.283 * top / RATE), mx = 0, i, v; for (i = 0; i < n; i++) { z.w = Math.random() * 2 - 1; v = Math.tanh(fn(i / RATE, z) * drive); l1 += (v - l1) * k; l2 += (l1 - l2) * k; hp += (l2 - hp) * .0055; d[i] = (l2 - hp) * Math.min(1, i / (soft || 24)) * Math.min(1, (n - i) / (n * .25)); mx = Math.max(mx, Math.abs(d[i])); } for (i = 0; i < n; i++) d[i] *= .9 / mx; return d; }
  function lp(z, k, x, f) { z[k] += (x - z[k]) * (1 - Math.exp(-6.283 * f / RATE)); return z[k]; }
  /* Bandfilter mit Resonanz; Zustand in z[k+"1"], z[k+"2"] */
  function bp(z, k, x, f, res) { var a = k + "1", b = k + "2", g = 2 * Math.sin(3.1416 * Math.min(f, 5200) / RATE); z[a] = z[a] || 0; z[b] = z[b] || 0; z[b] += g * z[a]; var h = x - z[b] - res * z[a]; z[a] += g * h; return z[a]; }
  function sin(p) { return Math.sin(p * 6.2832); } function saw(p) { return (p - Math.floor(p)) * 2 - 1; } function E1(t, k) { return Math.exp(-t * k); }
  var GUNS = {
    /* Maschinenkanone: tiefer Schlag, trockener Knall, Druck im Bauch, kurzer Nachklang */
    vul: [5, function (j) { return gun(.21, 2500, 1.35, function (t, z) { z.p += (84 + j * 4 + 230 * E1(t, 34)) / RATE; return sin(z.p) * E1(t, 22) * .74 + bp(z, "k", z.w, 820 + j * 80, .75) * E1(t, 40) * 1.15 + lp(z, "a", z.w, 950 + j * 50) * E1(t, 28) * 1.6 + lp(z, "b", z.w, 380) * E1(t, 14) * 1.2; }, 110); }],
    /* Laser: satter Strahl, der nach unten wegzieht, mit Anschlag und Unterton */
    las: [4, function (j) { return gun(.34, 5200, 1.7, function (t, z) { var f = 128 + j * 5 + 1180 * E1(t, 15) + 1500 * E1(t, 75); z.p += f / RATE; z.q += f * 1.011 / RATE; z.c += f * .5 / RATE; var v = saw(z.p) * .42 + saw(z.q) * .42 + sin(z.c) * .75; return lp(z, "a", v, f * 2.6 + 260) * E1(t, 9.5) + sin(z.g += (46 + 90 * E1(t, 30)) / RATE) * E1(t, 17) * .7 + bp(z, "k", z.w, 2100, .8) * E1(t, 120) * .8; }); }],
    /* Plasma: tiefer, wabernder Energieball */
    pla: [3, function (j) { return gun(.62, 3600, 1.8, function (t, z) { var f = 58 + j * 4 + 210 * E1(t, 8.5); z.p += f / RATE; z.q += f * 1.503 / RATE; var w = .62 + .38 * Math.sin(t * (165 - t * 90) + j); return sin(z.p + .55 * E1(t, 4) * sin(z.q)) * E1(t, 5.2) * w * 1.3 + bp(z, "k", z.w, 260 + 1500 * E1(t, 7), .35) * E1(t, 7.5) * .55 + lp(z, "a", z.w, 300) * E1(t, 12) * 1.5; }); }],
    /* Blitz: Entladung mit Schnalzer, unregelmäßigem Prasseln und tiefem Netzbrummen */
    bli: [6, function (j) { var next = 0, amp = 0; return gun(.36, 2700, 1.3, function (t, z) { if (t >= next) { next = t + .0016 + Math.random() * Math.random() * .017; amp = Math.random() < .4 ? 0 : .3 + Math.random() * 1.1; } z.e += (amp - z.e) * .035; z.p += (186 + j * 7) * (1 + .05 * Math.sin(t * 90)) / RATE; var hum = Math.tanh(saw(z.p) * 3) * .6 + sin(z.p * .5) * .3; return (bp(z, "k", z.w, 1250 + j * 120, .6) * 1.25 + lp(z, "a", z.w, 1100) * 1.1 + hum * .6) * z.e * E1(t, 6.5) * 1.5 + hum * E1(t, 9) * .5 + z.w * E1(t, 260) * .4 + sin(z.q += (88 + 210 * E1(t, 40)) / RATE) * E1(t, 26) * .6; }, 80); }],
    /* Sägen: Abwurf und schweres Sirren wie eine Kreissäge */
    /* Welle: breiter, tiefer Schub */
    wel: [3, function (j) { return gun(.48, 3800, 1.7, function (t, z) { var f = 66 + j * 4 + 190 * E1(t, 11); z.p += f / RATE; z.q += f * 2.01 / RATE; return (sin(z.p) * .75 + .55 * saw(z.q) * E1(t, 8)) * E1(t, 7) + bp(z, "k", z.w, 380 + 1700 * Math.sin(Math.min(1, t * 3.4) * 3.14), .32) * E1(t, 6) * .7; }); }],
    /* Rakete: Zündschlag, dann fauchender Schub */
    rak: [3, function (j) { return gun(.8, 4200, 1.9, function (t, z) { return sin(z.p += (48 + 130 * E1(t, 26)) / RATE) * E1(t, 13) * 1.1 + bp(z, "k", z.w, 420 + 1250 * Math.min(1, t * 3.2) + j * 70, .5) * Math.min(1, t * 22) * E1(t, 4.6) * 1.2 + lp(z, "a", z.w, 330) * E1(t, 4.4) * 1.7; }); }],
    /* Treffer: kurzes, weiches Tick, ohne Trommelton */
    k: [4, function (j) { return gun(.085, 2300, 1.8, function (t, z) { return sin(z.p += (105 + j * 9 + 130 * E1(t, 60)) / RATE) * E1(t, 60) * .3 + lp(z, "a", z.w, 1700) * E1(t, 80) * 1.3; }); }],
    /* Waffenwechsel: Klack-klack und hochlaufende Energie */
    wex: [1, function () { return gun(.42, 4600, 1.8, function (t, z) { var u = t > .085 ? t - .085 : 9; return (bp(z, "k", z.w, 1500, .5) * 1.1 + sin(z.q += 150 / RATE)) * (E1(t, 90) + 1.2 * E1(u, 70)) + sin(z.p += (80 + 520 * t) / RATE) * .55 * Math.min(1, t * 9) * E1(t, 5); }); }]
  };
  Object.keys(GUNS).forEach(function (n) { KIT[n] = []; });
  /* im Leerlauf bauen, immer nur ein Klang je Schritt; full() holt nach, was beim ersten Schuss noch fehlt */
  function one() { if (!KIT.s) { build(); return true; } return Object.keys(GUNS).some(function (n) { if (KIT[n].length >= GUNS[n][0]) return false; KIT[n].push(GUNS[n][1](KIT[n].length)); return true; }); }
  function full() { while (one()); }
  (function idle() { var f = function () { if (one()) idle(); }; if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 900 }); else setTimeout(f, 60); })();
  function play(ac, bus, kind, vol, pan, rate, dull) { if (!buf) { full(); buf = {}; Object.keys(KIT).forEach(function (k) { buf[k] = KIT[k].map(function (d) { var D = d.length === 2 ? d : [d], b = ac.createBuffer(D.length, D[0].length, RATE); D.forEach(function (q, i) { b.getChannelData(i).set(q); }); return b; }); }); /* Begrenzer: viele Treffer zugleich werden dichter, nicht lauter */ out = ac.createDynamicsCompressor(); out.threshold.value = -20; out.knee.value = 12; out.ratio.value = 7; out.attack.value = .004; out.release.value = .22; var g0 = ac.createGain(); g0.gain.value = .56; out.connect(g0); g0.connect(bus); /* Explosionen über einen eigenen, sanften Begrenzer, sonst pumpen sie die Schüsse weg */ wum = ac.createDynamicsCompressor(); wum.threshold.value = -26; wum.knee.value = 20; wum.ratio.value = 4; wum.attack.value = .012; wum.release.value = .35; g0 = ac.createGain(); g0.gain.value = .9; wum.connect(g0); g0.connect(bus); }
    var l = buf[kind], i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[kind]) i = (i + 1) % l.length; last[kind] = i; var s = ac.createBufferSource(), g = ac.createGain(), n = g; s.buffer = l[i]; s.playbackRate.value = rate; g.gain.value = vol; if (dull) { var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = dull; s.connect(f); f.connect(g); } else s.connect(g); if (pan && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = pan; g.connect(n); } n.connect(/^[smld]$/.test(kind) ? wum : out); s.start(); }
  var req = null; E.bang = function (x, r) { req = { pan: Math.max(-.6, Math.min(.6, (x / PX.V.w * 2 - 1) * .8)), r: r }; PX.fx(r > 20 ? "big" : "boom"); req = null; };
  /* Je dichter die Einschläge, desto leiser und dumpfer jeder einzelne */
  function crowd(ac, w) { var t = ac.currentTime; load *= Math.exp(-(t - seen) * 4.5); seen = t; var k = 1 / (1 + load * .8); load += w; return k; }
  /* Schuss des eigenen Schiffs: E.lvl = Ausbaustufe, E.pan = Seite; gap = kürzester Abstand */
  E.lvl = 1; E.pan = 0; function shotFx(ac, bus, t, kind, vol, rate, gap) { if (t - (last["t" + kind] || 0) < gap) return; last["t" + kind] = t; play(ac, bus, kind, vol * (.92 + Math.random() * .16), E.pan, rate * (.97 + Math.random() * .06)); }
  E.fx = {
    boom: function (t, o, n, ac, bus) { var q = req || { pan: 0, r: 9 }, k = crowd(ac, 1); if (k < .28 || t - (last.bt || 0) < .045) return; last.bt = t; var m = q.r >= 15 && k > .55; play(ac, bus, m ? "m" : "s", (m ? .36 : .25 + q.r * .006) * k, q.pan, (1.22 - Math.min(.3, q.r * .014)) * (.86 + Math.random() * .28), 1800 + 5200 * k); },
    big: function (t, o, n, ac, bus) { var q = req || { pan: 0, r: 26 }, k = crowd(ac, 1.8); if (k < .2) return; play(ac, bus, k > .5 ? "l" : "m", .55 * k, q.pan * .6, .88 + Math.random() * .2, 1600 + 6000 * k); },
    donner: function (t, o, n, ac, bus) { play(ac, bus, "d", .5, 0, .9 + Math.random() * .25); },
    hit: function (t, o, n, ac, bus) { if (t - (last.ht || 0) < .07) return; last.ht = t; play(ac, bus, "k", .07, E.pan, .85 + Math.random() * .4); },
    vulkan: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "vul", .135 + E.lvl * .008, 1.1 - E.lvl * .03, .05); },
    laser: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "las", .15 + E.lvl * .009, 1.08 - E.lvl * .03, .07); },
    plasma: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "pla", .30, 1.06 - E.lvl * .025, .1); },
    blitz: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "bli", .15, 1.03, .06); },
    welle: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "wel", .19, 1.05, .08); },
    rakete: function (t, o, n, ac, bus) { shotFx(ac, bus, t, "rak", .27, 1.02, .1); },
    waffe: function (t, o, n, ac, bus) { play(ac, bus, "wex", .34, 0, 1); },
    gegner: function (t, o, n, ac, bus) { if (t - (last.gt || 0) < .12) return; last.gt = t; play(ac, bus, "las", .10, 0, .66 + Math.random() * .08, 1500); },
    grollen: function (t, o, n, ac, bus) { play(ac, bus, "d", .2, 0, .55 + Math.random() * .1, 620); },
    warp: function (t, o, n) { o(180, t, .42, .05, "sawtooth", 1500); o(90, t, .42, .06, "triangle", 760); n(t, .4, .05, 900, 6000); o(1500, t + .5, .34, .045, "sawtooth", 160); n(t + .5, .3, .07, 5200, 300); },
    hurt: function (t, o, n, ac, bus) { play(ac, bus, "m", .5, 0, .8, 3000); o(300, t, .3, .035, "triangle", 70); }
  };
  E.synth = synth; E.kit = KIT; E.build = full;
  return E;
})();
