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
  var GL = {}; E.glow = function (c, x, y, r, col, a) { var L = PX.light; if (!L || a <= 0) return; var g = GL[col]; if (!g) { g = GL[col] = mk(64, 64); var q = g.getContext("2d"), k = rgb(col).join(), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "rgba(" + k + ",1)"); d.addColorStop(.25, "rgba(" + k + ",.5)"); d.addColorStop(.6, "rgba(" + k + ",.12)"); d.addColorStop(1, "rgba(" + k + ",0)"); q.fillStyle = d; q.fillRect(0, 0, 64, 64); } L.globalAlpha = Math.min(1, a); L.imageSmoothingEnabled = true; L.drawImage(g, x + E.off - r, y - r, r * 2, r * 2); L.globalAlpha = 1; };

  /* ---------- Explosionen ---------- */
  var FR = 14, DIA = [9, 13, 19, 27, 39, 55, 77], FB = [], fire = [], bits = [], lights = E.lights = [], COL = ["#ffffff", "#fff3a0", "#ffcf2a", "#ff8c12", "#e8400e", "#a01c24", "#56203c"].map(rgb), SMO = ["#77708c", "#565072", "#3b365a"].map(rgb), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /* Bildfolge: Rauschen wandert nach außen, Hitze sinkt über sieben Farbstufen bis zum Rauch; Übergänge gerastert */
  function frames(S, v) { var c = mk(S * FR, S), x = c.getContext("2d"), im = x.createImageData(S * FR, S), q = im.data; for (var f = 0; f < FR; f++) { var t = f / (FR - 1), R = .42 + .54 * Math.pow(t, .4); for (var y = 0; y < S; y++) for (var i = 0; i < S; i++) { var X = (i - S / 2 + .5) / (S / 2), Y = (y - S / 2 + .5) / (S / 2), d = Math.sqrt(X * X + Y * Y); if (d > 1) continue; var k = 1 / (.55 + t * .75), a = X * k, b = Y * k, N = vn(a * 2.8 + v * 19 + t * X, b * 2.8 + v * 7 + t * Y) * .64 + vn(a * 6 + v * 31, b * 6 - t) * .36, D = (1 - d / R) + (N - .5) * 1.05, B = (BAY[(y & 3) * 4 + (i & 3)] + .5) / 16 - .5; if (D * 6 * cl((1 - t) * 2.4) < .5 + B * (t > .45 ? 1 : .3)) continue;
            var H = D * 1.2 * (1 - t * .72) + (1 - t * 2.1) * .66 + (N - .5) * (.3 + .5 * t), n = Math.floor((1.02 - H) * 7.4 + B * .8), p = n < 7 ? COL[Math.max(0, n)] : SMO[Math.max(0, Math.min(2, Math.floor(1.4 + (X + Y) * 1.1 + B * .8 - (N - .5) * 2)))], o = (y * S * FR + f * S + i) * 4; q[o] = p[0]; q[o + 1] = p[1]; q[o + 2] = p[2]; q[o + 3] = 255; } } x.putImageData(im, 0, 0); return c; }
  function build2() { if (!FB.length) FB = DIA.map(function (S) { return [0, 1, 2].map(function (v) { return frames(S, v); }); }); }
  if (window.requestIdleCallback) requestIdleCallback(build2, { timeout: 600 });
  function size(r) { var i = 0; while (i < DIA.length - 1 && DIA[i] < r * 2) i++; return i; }
  E.clear = function () { fire = []; bits = []; lights.length = 0; };
  E.boom = function (x, y, r, o) { o = o || {}; build2(); var i, a, d, n = fire.length > 70 ? 1 : 2 + Math.round(r / 5);
    for (i = 0; i < n; i++) { a = Math.random() * 6.28; d = i ? r * (.4 + Math.random() * .65) : 0; fire.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: size(r * (i ? .45 + Math.random() * .4 : 1.35)), t: i ? -Math.random() * (.06 + r * .006) : 0, l: (.40 + r * .015) * (.8 + Math.random() * .4), v: Math.floor(Math.random() * 3), vx: Math.cos(a) * d * .5, vy: Math.sin(a) * d * .5 + 9 }); }
    if (r > 11) fire.push({ x: x, y: y, r: r * (r > 22 ? 3 : 2.3), t: 0, l: .30 + r * .006, ring: 1 });
    for (i = 0; i < Math.min(9, r / 3.2) && bits.length < 90; i++) { a = Math.random() * 6.28; d = (32 + r * 3.4) * (.4 + Math.random()); bits.push({ x: x, y: y, vx: Math.cos(a) * d, vy: Math.sin(a) * d, s: r > 14 && Math.random() < .5 ? 3 : 2, t: .55 + Math.random() * .7, c: PX.pick(o.col || ["#5f6478", "#8a90ab", "#454b63"]), hot: Math.random() < .55 }); }
    PX.spark(x, y, Math.min(30, 7 + r * .8), ["#ffffff", "#fff2b0", "#ffc04a", "#ff7a1a", "#a8300c"], 70 + r * 6, { t: .55, g: 60, z: 1 });
    lights.push({ x: x, y: y, r: 14 + r * 1.5, i0: Math.min(2.6, .6 + r * .07), t: 0, l: .3 + r * .013, b: r }); if (lights.length > 24) lights.shift();
    PX.shake(Math.min(6, r / 5)); E.bang(x, r); if (r > 24) PX.freeze(.04); };
  E.tick = function (dt) { fire = fire.filter(function (f) { f.t += dt; if (f.vx != null && f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; } return f.t < f.l; }); bits = bits.filter(function (b) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * .8; b.vy += 34 * dt; if (b.hot && Math.random() < dt * 30) fire.push({ x: b.x, y: b.y, z: Math.random() < .6 ? 0 : 1, t: .12, l: .5, v: Math.floor(Math.random() * 3), vx: 0, vy: 6 }); return b.t > 0; }); for (var i = lights.length; i--;) { var l = lights[i]; l.t += dt; l.i = l.i0 * Math.pow(1 - l.t / l.l, 1.6); if (l.t >= l.l) lights.splice(i, 1); } };
  E.draw = function (c) { bits.forEach(function (b) { var x = Math.round(b.x), y = Math.round(b.y); c.fillStyle = "#0b0b1e"; c.fillRect(x - 1, y - 1, b.s + 1, b.s + 1); c.fillStyle = b.c; c.fillRect(x - 1, y - 1, b.s, b.s); });
    fire.forEach(function (f) { if (f.t < 0) return; var q = f.t / f.l; if (f.ring) { PX.circle(c, f.x, f.y, f.r * Math.sqrt(q), q < .3 ? "#fff1e8" : q < .55 ? "#ffcf2a" : q < .8 ? "#ff8c12" : "#7e2553"); return; } var S = DIA[f.z]; c.drawImage(FB[f.z][f.v], Math.min(FR - 1, Math.floor(q * FR)) * S, 0, S, S, Math.round(f.x - S / 2), Math.round(f.y - S / 2), S, S); if (S > 13 && q < .55) E.glow(c, f.x, f.y, S * .95, "#ff8a30", (.55 - q) * 1.1); });
    lights.forEach(function (l) { if (!l.b) return; var q = l.t / l.l; if (q < .35) E.glow(c, l.x, l.y, l.b * 3.6, "#fff0c8", (1 - q / .35) * .95); E.glow(c, l.x, l.y, 22 + l.b * 4.2, "#ff7a20", l.i * .30); }); };

  /* Warp: Bild zerfällt in Zeilen und zieht sich zum Lichtstrich zusammen; k = 0 ganz da … 1 weg */
  E.warp = function (c, s, x, y, k, T) { var w = s.width, h = s.height, y0 = Math.round(y - h / 2), n = 1 - k; for (var i = 0; i < h; i++) { if (hs(i, 7) < k * 1.25 - .5) continue; var j = Math.sin(i * .55 + T * 26) * k * 26 + (hs(i, Math.floor(T * 30)) - .5) * k * 30, W = Math.max(2, Math.round(w * (n * n * .96 + .04))); c.drawImage(s, 0, i, w, 1, Math.round(x - W / 2 + j * n), y0 + i, W, 1); }
    var H = Math.round(h * (.5 + k * .7)), a = Math.sin(Math.min(1, k) * 3.14); if (k > .25) { [["#1c5cff", 3], ["#7ad8ff", 2], ["#ffffff", 1]].forEach(function (q) { c.fillStyle = q[0]; var b = Math.max(1, Math.round(q[1] * a)); c.fillRect(Math.round(x) - b, Math.round(y - H / 2), b * 2, H); }); } E.glow(c, x, y, 30 + 46 * a, "#3a9aff", .25 + a * .75); E.glow(c, x, y, 16 + 20 * a, "#ffffff", a * .7); };

  /* ---------- Klang: Explosionen werden einmal errechnet, mehrere Varianten je Größe ---------- */
  var RATE = 32000, KIT = {}, buf = null, out = null, last = {}, load = 0, seen = 0;
  /* len Dauer, cut Höhenanteil am Anfang, tail Nachgrollen, sub Tiefton, echo = Nachhall aus der Ferne */
  function synth(o) { var n = Math.floor(o.len * RATE), d = new Float32Array(n), a = 0, b = 0, e = 0, ph = 0, br = 0, i, t, cr = 0, crf = 0, p1 = 0, mx = 0; for (i = 0; i < n; i++) { t = i / RATE; var w = Math.random() * 2 - 1, fc = o.cut * Math.exp(-t * o.fall) + 620 * Math.exp(-t * 2.6 / o.len) + 60, k = 1 - Math.exp(-6.283 * fc / RATE); a += (w - a) * k; b += (a - b) * k; e += (b - e) * Math.min(1, k * 1.6); br += (w * .09 - br * .006); br *= .997;
      var body = e * (2.4 + 1100 / (fc + 250)) * (Math.exp(-t * o.dec) + o.tail * Math.exp(-t * 2.4 / o.len) * (.7 + .3 * Math.sin(t * 23 + o.s))), f = o.sub * (.42 + .9 * Math.exp(-t * 9)); ph += f / RATE; var thump = Math.sin(ph * 6.283) * Math.exp(-t * o.sd) * o.sv, crack = t < .03 ? (w - p1) * .55 * Math.exp(-t * 170) * o.crack : 0; p1 = w;
      if (t > .1 && Math.random() < o.deb / RATE * Math.exp(-t * 2.2)) cr = (.3 + Math.random() * .7) * (Math.random() < .5 ? -1 : 1); cr *= .9965; crf += (cr * w - crf) * .32; d[i] = body + thump + crack + br * o.tail * .5 * Math.exp(-t * 1.8 / o.len) + crf * .3; }
    if (o.echo) { var c = 0, E1 = Math.floor(.083 * RATE), E2 = Math.floor(.149 * RATE), E3 = Math.floor(.257 * RATE), src = d.slice(); for (i = E1; i < n; i++) { var v = src[i - E1] * .5 + (i >= E2 ? src[i - E2] * .36 : 0) + (i >= E3 ? src[i - E3] * .3 : 0); c += (v - c) * .13; d[i] += c * o.echo; } }
    for (i = 0; i < n; i++) { d[i] = Math.tanh(d[i] * 1.5); t = i / n; d[i] *= Math.min(1, i / 40) * (t > .7 ? Math.pow((1 - t) / .3, 1.5) : 1); if (Math.abs(d[i]) > mx) mx = Math.abs(d[i]); } for (i = 0; i < n; i++) d[i] *= .9 / mx; return d; }
  function build() { var i; KIT.s = []; KIT.m = []; KIT.l = []; for (i = 0; i < 4; i++) KIT.s.push(synth({ len: .62, cut: 3400 + i * 500, fall: 21, dec: 8.5, tail: .16, sub: 150 + i * 12, sd: 15, sv: .7, crack: .5, deb: 26, s: i })); for (i = 0; i < 3; i++) KIT.m.push(synth({ len: 1.15, cut: 4200 + i * 500, fall: 13, dec: 5, tail: .3, sub: 112 + i * 9, sd: 8, sv: .9, crack: .7, deb: 34, echo: .5, s: i })); for (i = 0; i < 2; i++) KIT.l.push(synth({ len: 2.7, cut: 5200, fall: 8, dec: 2.7, tail: .5, sub: 88 + i * 8, sd: 3.6, sv: 1.05, crack: .8, deb: 46, echo: .9, s: i }));
    KIT.d = [synth({ len: 2.4, cut: 1500, fall: 5, dec: 2.2, tail: .8, sub: 74, sd: 4, sv: .5, crack: .9, deb: 60, echo: 1.2, s: 2 })]; KIT.k = [0, 1, 2].map(function (j) { return synth({ len: .09, cut: 5200 + j * 900, fall: 60, dec: 60, tail: 0, sub: 420 + j * 60, sd: 70, sv: .5, crack: .8, deb: 0, s: j }); }); KIT.g = [0, 1, 2].map(function (j) { return synth({ len: .13, cut: 3000 + j * 300, fall: 38, dec: 34, tail: 0, sub: 300 + j * 25, sd: 42, sv: .8, crack: .35, deb: 0, s: j }); }); }
  if (window.requestIdleCallback) requestIdleCallback(function () { if (!KIT.s) build(); }, { timeout: 900 }); else setTimeout(function () { if (!KIT.s) build(); }, 300);
  function play(ac, bus, kind, vol, pan, rate, dull) { if (!KIT.s) build(); if (!buf) { buf = {}; Object.keys(KIT).forEach(function (k) { buf[k] = KIT[k].map(function (d) { var b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); return b; }); }); /* Begrenzer: viele Treffer zugleich werden dichter, nicht lauter */ out = ac.createDynamicsCompressor(); out.threshold.value = -20; out.knee.value = 12; out.ratio.value = 7; out.attack.value = .004; out.release.value = .22; var g0 = ac.createGain(); g0.gain.value = .56; out.connect(g0); g0.connect(bus); }
    var l = buf[kind], i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[kind]) i = (i + 1) % l.length; last[kind] = i; var s = ac.createBufferSource(), g = ac.createGain(), n = g; s.buffer = l[i]; s.playbackRate.value = rate; g.gain.value = vol; if (dull) { var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = dull; s.connect(f); f.connect(g); } else s.connect(g); if (pan && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = pan; g.connect(n); } n.connect(out); s.start(); }
  var req = null; E.bang = function (x, r) { req = { pan: Math.max(-.6, Math.min(.6, (x / PX.V.w * 2 - 1) * .8)), r: r }; PX.fx(r > 20 ? "big" : "boom"); req = null; };
  /* Je dichter die Einschläge, desto leiser und dumpfer jeder einzelne */
  function crowd(ac, w) { var t = ac.currentTime; load *= Math.exp(-(t - seen) * 4.5); seen = t; var k = 1 / (1 + load * .8); load += w; return k; }
  E.fx = {
    boom: function (t, o, n, ac, bus) { var q = req || { pan: 0, r: 9 }, k = crowd(ac, 1); if (k < .24) return; var m = q.r >= 15 && k > .55; play(ac, bus, m ? "m" : "s", (m ? .38 : .27 + q.r * .005) * k, q.pan, (1.2 - Math.min(.3, q.r * .014)) * (.9 + Math.random() * .2), 1200 + 5200 * k); },
    big: function (t, o, n, ac, bus) { var q = req || { pan: 0, r: 26 }, k = crowd(ac, 1.8); if (k < .2) return; play(ac, bus, k > .5 ? "l" : "m", .62 * k, q.pan * .6, .88 + Math.random() * .2, 1600 + 6000 * k); },
    donner: function (t, o, n, ac, bus) { play(ac, bus, "d", .5, 0, .9 + Math.random() * .25); },
    hit: function (t, o, n, ac, bus) { if (t - (last.ht || 0) < .055) return; last.ht = t; play(ac, bus, "k", .10, 0, .85 + Math.random() * .5); },
    shoot: function (t, o, n, ac, bus) { if (t - (last.st || 0) < .1) return; last.st = t; play(ac, bus, "g", .11, 0, 1.1 + Math.random() * .16, 2600); },
    laser: function (t, o, n, ac, bus) { if (t - (last.lt || 0) < .12) return; last.lt = t; o(1050 + Math.random() * 120, t, .15, .022, "triangle", 210); o(520, t, .11, .012, "sawtooth", 130); },
    warp: function (t, o, n) { o(180, t, .42, .05, "sawtooth", 1500); o(90, t, .42, .06, "triangle", 760); n(t, .4, .05, 900, 6000); o(1500, t + .5, .34, .045, "sawtooth", 160); n(t + .5, .3, .07, 5200, 300); },
    hurt: function (t, o, n, ac, bus) { play(ac, bus, "m", .5, 0, .8, 3000); o(300, t, .3, .035, "triangle", 70); }
  };
  E.synth = synth; E.kit = KIT; E.build = build;
  return E;
})();
