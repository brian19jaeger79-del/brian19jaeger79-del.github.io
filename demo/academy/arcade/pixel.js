/* Lerngalaxie Academy – Pixel-Technik der Arcade-Spiele (80er/90er-Look), sitzt auf shell.js.
   PX.game({ id, title, how, chips, tempo, tune, min:[b,h], buttons:[…], reset(), step(dt), draw(c,w,h,mode), tap(x,y), key(name) })
   Gezeichnet wird auf eine kleine Leinwand (kurze Seite rund 240 Pixel), die ganzzahlig vergrößert wird.
   step läuft immer mit 1/120 s. PX.on.<taste> = gedrückt (left, right, up, fire – Tastatur und Touch-Tasten gleich).
   stack: true = kleine Tasten übereinander am rechten Rand; nur die sichtbare Taste reagiert, jeder andere Finger steuert über steer(dx,dy) (siehe Sternenhagel).
     Je Taste dazu: d = Farbe der Unterkante, ok() = gerade benutzbar (sonst grau), zahl() = Anzahl in einem Kreis oben links.
   Optional je Spiel: glow: true = weiche Lichtebene über den Pixeln (P.light = Zeichenfläche dafür, dazu überstrahlen helle Pixel),
   gpu: Objekt mit open/show/hide/ok (siehe sternenhagel/boden.js) setzt das Bild auf der Grafikkarte zusammen, Lichtflecke kommen dann als Liste in P.glows,
   keys {Tastencode: name}, icons {name: Pixelbild} und fx {name: f(t,tone,noise)} ergänzen die eingebauten. */
window.PX = (function () {
  "use strict";
  var P = {}, V = P.V = { w: 400, h: 240, s: 4, r: 1, top: 16 }, D = document, T = 0;
  var PAL = P.PAL = { 0: "#0b0b1e", 1: "#1d2b53", 2: "#7e2553", 3: "#008751", 4: "#ab5236", 5: "#5f574f", 6: "#c2c3c7", 7: "#fff1e8", 8: "#ff004d", 9: "#ffa300", a: "#ffec27", b: "#00e436", c: "#29adff", d: "#83769c", e: "#ff77a8", f: "#ffccaa",
    g: "#2b2a6b", h: "#12c2b0", i: "#065ab5", j: "#99003a", k: "#3d3f6e", l: "#7dffb0", m: "#742f29", n: "#c56cf0", o: "#6a2fb5", p: "#8fd4ff", q: "#454b63", r: "#8a90ab" };
  P.rnd = function (a, b) { return a + Math.random() * (b - a); };
  P.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  P.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function mk(w, h) { var c = D.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); if (P.soft) c.getContext("2d", { willReadFrequently: true }); /* Bilder im Hauptspeicher halten, wenn gpu das Endbild macht */ return c; } P.mk = mk;
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bay(x, y) { return (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16; }
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

  /* Sprite aus Textzeilen; mir = nach rechts spiegeln, ol = dunkle Kontur */
  P.spr = function (txt, o) { o = o || {}; var L = txt.replace(/^\n|\n\s*$/g, "").split("\n").map(function (l) { return l.trim(); }), n = Math.max.apply(null, L.map(function (l) { return l.length; }));
    if (o.mir) L = L.map(function (l) { l = (l + "................................").slice(0, n); return l + l.split("").reverse().join("").slice(o.mir === 2 ? 1 : 0); }), n = L[0].length;
    var c = mk(n + 2, L.length + 2), x = c.getContext("2d"), pal = Object.assign({}, PAL, o.pal);
    [1, 0].forEach(function (ol) { if (ol && o.ol === null) return; L.forEach(function (l, y) { for (var i = 0; i < l.length; i++) { var q = pal[l[i]]; if (!q || l[i] === ".") continue; if (ol) { x.fillStyle = o.ol || "#0b0b1e"; x.fillRect(i, y + 1, 3, 1); x.fillRect(i + 1, y, 1, 3); } else { x.fillStyle = q; x.fillRect(i + 1, y + 1, 1, 1); } } }); });
    return c; };
  P.white = function (s) { if (s._w) return s._w; var c = mk(s.width, s.height), x = c.getContext("2d"); x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); return s._w = c; };
  /* mittig zeichnen: Winkel, Spiegeln, Aufblitzen, Maßstab */
  P.put = function (c, s, x, y, o) { o = o || 0; var i = o.flash ? P.white(s) : s; if (!o.a && !o.fx && !o.z) return c.drawImage(i, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
    c.save(); c.translate(Math.round(x), Math.round(y)); if (o.a) c.rotate(o.a); c.scale((o.fx ? -1 : 1) * (o.z || 1), o.z || 1); c.drawImage(i, -s.width / 2, -s.height / 2); c.restore(); };

  /* Himmel: gerasterter Verlauf, Nebel, Sterne */
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vn(x, y, per) { var xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var m = function (q) { return per ? ((q % per) + per) % per : q; };
    var a = hash(m(xi), yi), b = hash(m(xi + 1), yi), c = hash(m(xi), yi + 1), d = hash(m(xi + 1), yi + 1); return a + (b - a) * f + (c - a) * g * (1 - f) + (d - b) * f * g; }
  P.sky = function (w, h, cols, neb) { var c = mk(w, h), x = c.getContext("2d"), im = x.createImageData(c.width, c.height), q = im.data, C = cols.map(rgb), N = (neb || []).map(rgb), n = C.length - 1; w = c.width; h = c.height;
    for (var y = 0; y < h; y++) for (var i = 0; i < w; i++) { var b = bay(i, y), v = Math.min(n, Math.floor(y / h * n + b)), k = C[v];
      if (N.length) { var z = vn(i / 48 + 7, y / 34 + 3) * .6 + vn(i / 19, y / 15) * .3 + vn(i / 8, y / 7) * .1, l = (z - .5) * 7 * (1 - y / h * .5); if (l > b * 1.0) k = N[Math.min(N.length - 1, Math.floor(l + b * .9 - .5) < 0 ? 0 : Math.floor(l + b - .5))]; }
      var p = (y * w + i) * 4; q[p] = k[0]; q[p + 1] = k[1]; q[p + 2] = k[2]; q[p + 3] = 255; }
    x.putImageData(im, 0, 0); return c; };
  P.stars = function (n) { var a = []; while (n--) a.push([Math.random(), Math.random(), P.pick([.12, .12, .25, .5]), Math.random() * 6]); return a; };
  P.drawStars = function (c, st, cam, h, t) { st.forEach(function (s) { var x = ((s[0] * (V.w + 40) - cam * s[2]) % (V.w + 40) + V.w + 40) % (V.w + 40) - 20, y = Math.floor(s[1] * h); c.fillStyle = Math.sin(t * 2 + s[3]) > .85 ? "#fff" : s[2] > .4 ? "#c2d8ff" : s[2] > .2 ? "#8088c8" : "#4b4f8f"; c.fillRect(Math.floor(x), y, 1, 1); if (s[2] > .4 && Math.sin(t * 1.3 + s[3]) > .6) { c.fillStyle = "#8088c8"; c.fillRect(Math.floor(x) - 1, y, 3, 1); c.fillRect(Math.floor(x), y - 1, 1, 3); c.fillStyle = "#fff"; c.fillRect(Math.floor(x), y, 1, 1); } }); };
  /* Kugelplanet mit Bänderung und Schatten; cols dunkel → hell */
  P.planet = function (r, cols, o) { o = o || {}; var c = mk(r * 2 + 2, r * 2 + 2), x = c.getContext("2d"), n = cols.length, s = o.seed || 1;
    for (var y = -r; y <= r; y++) for (var i = -r; i <= r; i++) { var d = i * i + y * y; if (d > r * r) continue; var z = Math.sqrt(r * r - d) / r, l = (-i * .55 - y * .6) / r * .8 + z * .55, tx = o.band ? vn(y / r * 5 + s, i / r * .7 + s) * .5 - .25 : vn(i / r * 4 + s * 9, y / r * 4 + s) * .55 - .28;
        var v = P.clamp(Math.floor((l + tx) * n * .8 + bay(i + 99, y + 99)), 0, n - 1); x.fillStyle = cols[v]; x.fillRect(i + r, y + r, 1, 1); } return c; };
  P.rock = function (r, cols, seed) { cols = cols || ["#2b2340", "#54406b", "#83769c", "#b7a8c9", "#e8dcf0"]; seed = seed == null ? Math.random() * 99 : seed; var R = Math.ceil(r * 1.25), c = mk(R * 2 + 1, R * 2 + 1), x = c.getContext("2d"), cr = [], k;
    for (k = 0; k < Math.max(2, r / 4); k++) cr.push([Math.cos(k * 2.4 + seed) * r * .5, Math.sin(k * 2.4 + seed) * r * .55, r * (.16 + hash(k, seed) * .16)]);
    for (var y = -R; y <= R; y++) for (var i = -R; i <= R; i++) { var a = Math.atan2(y, i), q = r * (.86 + vn(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + seed) * .34), d = Math.hypot(i, y); if (d > q) continue;
      var l = .55 + (-i * .5 - y * .62) / r * .55; cr.forEach(function (e) { var u = Math.hypot(i - e[0], y - e[1]); if (u < e[2]) l -= .28; else if (u < e[2] + 1.2 && i + y > e[0] + e[1]) l += .22; }); if (d > q - 1.1) l -= .3;
      x.fillStyle = cols[P.clamp(Math.floor(l * cols.length + bay(i + 64, y + 64) * .9 - .4), 0, cols.length - 1)]; x.fillRect(i + R, y + R, 1, 1); } return c; };
  /* Gebirgsstreifen, nahtlos kachelbar */
  P.ridge = function (w, h, base, amp, cols, o) { o = o || {}; var c = mk(w, h), x = c.getContext("2d"), s = o.seed || 1, S = Math.PI * 2 / w;
    function f(i) { var v = Math.sin(i * S * 2 + s) * .4 + Math.sin(i * S * 5 + s * 2) * .3 + Math.abs(Math.sin(i * S * 7 + s * 3)) * .5 + (vn(i / 8, s, w / 8) - .5) * .35; return base - v * amp; }
    for (var i = 0; i < w; i++) { var y0 = Math.round(f(i)), sl = f(i + 3) - f(i - 3); for (var y = Math.max(0, y0); y < h; y++) { var d = (y - y0) / (h - y0 || 1), l = (sl < 0 ? .8 : .35) * (1 - d * 1.3) + (y - y0 < 2 ? .5 : 0); x.fillStyle = cols[P.clamp(Math.floor(l * cols.length + bay(i, y) - .3), 0, cols.length - 1)]; x.fillRect(i, y, 1, 1); } } return c; };
  P.tile = function (c, im, cam, y) { var x = -(((cam % im.width) + im.width) % im.width); for (x = Math.floor(x); x < V.w; x += im.width) c.drawImage(im, x, Math.round(y)); };

  /* Schrift */
  /* fertige Texte werden gemerkt: ein Bild statt sechsmal Schrift je Durchgang */
  var TXT = {}, txn = 0, fontOk = false;
  /* Gedrehtes Feld (Sternenhagel, Welten in Seitenansicht): P.quer = { H, oy, top, an }. Solange an = true ist, liegt die Zeichenfläche um 90° gedreht (Bild-X = H − y, Bild-Y = x + oy);
     steh() zeichnet darin aufrecht um den Punkt x, y. Schrift macht das von selbst. */
  P.quer = null; P.steh = function (c, x, y, f) { if (!P.quer || !P.quer.an) { c.save(); c.translate(Math.round(x), Math.round(y)); f(c); c.restore(); return; } c.save(); c.transform(0, -1, 1, 0, Math.round(x), Math.round(y)); P.quer.an = false; f(c); P.quer.an = true; c.restore(); };
  P.text = function (c, s, x, y, o) { o = o || {}; if (P.quer && P.quer.an) { P.steh(c, x, y, function (c) { P.text(c, s, 0, 0, o); }); return 0; } if (!fontOk) { try { fontOk = D.fonts.check("8px PS2P"); } catch (e) {} if (!fontOk) return write(c, s, x, y, o); }
    var z = o.size || 8, k = s + "|" + z + (o.c || "") + "|" + o.ol, e = TXT[k]; if (!e) { if (txn++ > 300) { TXT = {}; txn = 1; } c.font = z + "px PS2P,monospace"; var w = c.measureText(String(s)).width; e = TXT[k] = mk(w + 3, z + 5); e.w = w; write(e.getContext("2d"), s, 1, 1, { al: "l", size: z, c: o.c, ol: o.ol }); }
    c.drawImage(e, Math.round(o.al === "l" ? x : o.al === "r" ? x - e.w : x - e.w / 2) - 1, Math.round(y) - 1); return e.w; };
  function write(c, s, x, y, o) { c.font = (o.size || 8) + "px PS2P,monospace"; c.textAlign = "left"; c.textBaseline = "top"; s = String(s); var w = c.measureText(s).width; x = Math.round(o.al === "l" ? x : o.al === "r" ? x - w : x - w / 2); y = Math.round(y); if (o.ol !== null) { c.fillStyle = o.ol || "#0b0b1e"; [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]].forEach(function (d) { c.fillText(s, x + d[0], y + d[1]); }); } c.fillStyle = o.c || "#fff1e8"; c.fillText(s, x, y); return w; }

  /* Funken, Explosionen, Einblendtexte (Weltkoordinaten) */
  var bits, booms, pops, shake, freeze; P.clear = function () { bits = []; booms = []; pops = []; shake = 0; freeze = 0; }; P.clear();
  P.spark = function (x, y, n, cols, sp, o) { o = o || {}; while (n-- && bits.length < 420) { var a = o.a == null ? Math.random() * 6.283 : o.a + (Math.random() - .5) * (o.sp || .8), v = sp * (.25 + Math.random()), l = (o.t || .5) * (.5 + Math.random()); bits.push({ x: x, y: y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), t: l, l: l, c: cols, g: o.g || 0, z: o.z || (Math.random() < .3 ? 2 : 1) }); } };
  P.boom = function (x, y, r, o) { o = o || {}; for (var i = 0; i < 3 + r / 5; i++) { var a = Math.random() * 6.28, d = i ? Math.random() * r * .7 : 0; booms.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: r * (i ? .35 + Math.random() * .4 : 1), t: -i * .035, l: .32 + r * .006 }); }
    booms.push({ x: x, y: y, r: r * 2, t: 0, l: .35, ring: 1 }); P.spark(x, y, Math.min(46, 8 + r * 1.2), ["#fff1e8", "#ffec27", "#ffa300", "#ff004d", "#7e2553"], 60 + r * 5, { t: .6, g: o.g == null ? 90 : o.g }); if (o.col) P.spark(x, y, 6 + r / 2, o.col, 50 + r * 3, { t: .9, z: 2, g: o.g == null ? 140 : o.g });
    P.shake(Math.min(7, r / 4)); P.fx(r > 20 ? "big" : "boom"); if (r > 24) freeze = .05; };
  P.shake = function (n) { if (P.ruhig) return; /* Einstellung: kein Wackeln */ shake = Math.max(shake, n); }; P.freeze = function (s) { freeze = s; };
  P.pop = function (s, x, y, c, z) { pops.push({ s: s, x: x, y: y, t: 1.1, c: c || "#ffec27", z: z || 8 }); };
  function parts(dt) { shake = Math.max(0, shake - dt * 16); bits = bits.filter(function (b) { b.t -= dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; }); booms = booms.filter(function (b) { return (b.t += dt) < b.l; }); pops = pops.filter(function (p) { p.t -= dt; if (P.quer) p.x -= 22 * dt * p.t; else p.y -= 22 * dt * p.t; return p.t > 0; }); }
  function disc(c, x, y, r) { for (var i = -Math.floor(r); i <= r; i++) { var w = Math.floor(Math.sqrt(r * r - i * i)); c.fillRect(x - w, y + i, w * 2 + 1, 1); } } P.disc = function (c, x, y, r, f) { if (f) c.fillStyle = f; disc(c, Math.round(x), Math.round(y), r); };
  P.circle = function (c, x, y, r, f) { if (f) c.fillStyle = f; var n = Math.max(8, Math.ceil(r * 5)); for (var i = 0; i < n; i++) c.fillRect(Math.round(x + Math.cos(i / n * 6.283) * r), Math.round(y + Math.sin(i / n * 6.283) * r), 1, 1); };
  P.line = function (c, x0, y0, x1, y1, f, z) { c.fillStyle = f; var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (var i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), z || 1, z || 1); };
  P.parts = function (c, cx, cy, teil) { /* teil 1 = nur Funken, 2 = nur Einblendtexte */ var BC = ["#ffffff", "#ffec27", "#ffa300", "#ff004d", "#7e2553", "#2b2340"];
    if (teil !== 2) { booms.forEach(function (b) { if (b.t < 0) return; var q = b.t / b.l, x = Math.round(b.x - cx), y = Math.round(b.y - cy); if (b.ring) return P.circle(c, x, y, b.r * Math.sqrt(q), q < .4 ? "#fff1e8" : q < .7 ? "#ffa300" : "#7e2553"); var r = b.r * (.45 + .55 * Math.sqrt(q)); c.fillStyle = BC[Math.min(5, Math.floor(q * 6))]; if (q < .7) { disc(c, x, y, r); if (q > .15) { c.fillStyle = BC[Math.max(0, Math.floor(q * 6) - 1)]; disc(c, x - 1, y - 1, r * .6); } } else for (var i = 0; i < 5; i++) disc(c, Math.round(x + Math.cos(i * 1.26 + b.r) * r * .7), Math.round(y + Math.sin(i * 1.26 + b.r) * r * .7), r * (1 - q) * .8); });
    bits.forEach(function (b) { c.fillStyle = b.c[Math.min(b.c.length - 1, Math.floor((1 - b.t / b.l) * b.c.length))]; c.fillRect(Math.round(b.x - cx), Math.round(b.y - cy), b.z, b.z); }); }
    if (teil !== 1)    pops.forEach(function (p) { if (p.t < .3 && Math.floor(p.t * 24) % 2) return; var K = P.quer, X = K ? K.H - p.y : p.x - cx, Y = K ? p.x + K.oy : p.y - cy; P.text(c, p.s, P.clamp(X, p.s.length * p.z / 2 + 2, V.w - p.s.length * p.z / 2 - 2), Math.max((K ? K.top : V.top) + 16, Y), { c: p.c, size: p.z }); }); };

  var HEART = P.spr("\n.88.88.\n8e88888\n8888888\n.88888.\n..888..\n...8...\n"), HOFF = P.spr("\n.kk.kk.\nkkkkkkk\nkkkkkkk\n.kkkkk.\n..kkk..\n...k...\n"); P.HEART = HEART;
  P.hearts = function (c, n, max, x, y) { for (var i = 0; i < max; i++) c.drawImage(i < n ? HEART : HOFF, x + i * 10, y); };
  P.bar = function (c, x, y, w, v, col, ic) { c.fillStyle = "#0b0b1e"; c.fillRect(x, y, w + 2, 7); c.fillStyle = "#2b2a6b"; c.fillRect(x + 1, y + 1, w, 5); c.fillStyle = col; var q = Math.round(w * P.clamp(v, 0, 1)); c.fillRect(x + 1, y + 1, q, 5); c.fillStyle = "#ffffff88"; c.fillRect(x + 1, y + 2, q, 1); if (ic) c.drawImage(ic, x - ic.width - 1, Math.round(y + 3 - ic.height / 2)); };

  /* Töne */
  var FX = { shoot: function (t, o) { o(900, t, .09, .035, "square", 190); }, laser: function (t, o) { o(1500, t, .13, .035, "sawtooth", 160); }, boom: function (t, o, n) { n(t, .32, .22, 2600, 120); o(170, t, .22, .1, "square", 40); }, big: function (t, o, n) { n(t, .8, .32, 3200, 60); o(120, t, .6, .16, "square", 28); n(t + .12, .5, .16, 900, 60); },
    coin: function (t, o) { o(988, t, .06, .04, "square"); o(1319, t + .06, .2, .04, "square"); }, jump: function (t, o) { o(210, t, .16, .045, "square", 560); }, hurt: function (t, o, n) { o(420, t, .3, .07, "sawtooth", 70); n(t, .2, .12, 1800, 200); }, power: function (t, o) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { o(f, t + i * .055, .12, .04, "square"); }); },
    hit: function (t, o) { o(240, t, .05, .05, "square", 120); }, hook: function (t, o) { o(330, t, .14, .045, "square", 990); }, click: function (t, o) { o(660, t, .05, .035, "square"); }, bad: function (t, o) { o(196, t, .12, .06, "square"); o(139, t + .12, .22, .06, "square"); }, warn: function (t, o) { [0, .25, .5].forEach(function (d) { o(740, t + d, .12, .05, "square"); o(554, t + d + .12, .12, .05, "square"); }); },
    win: function (t, o) { [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, i) { o(f, t + i * .1, .16, .045, "square"); }); }, over: function (t, o) { [392, 370, 349, 330, 196].forEach(function (f, i) { o(f, t + i * .14, i === 4 ? .6 : .16, .05, "square"); }); } };
  var inst = null; P.fx = function (n) { if (inst) inst.fx(n); };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  /* Musik: lead/bass = MIDI-Noten je Achtel (0 = Pause), arp = Akkord-Grundtöne je Takt, dr = Schlagzeug k s h . */
  function beat(M) { return function (n, at, st, o, noise) { var l = M.lead[n % M.lead.length], b = M.bass[n % M.bass.length], d = M.dr[n % M.dr.length], q = M.arp && M.arp[Math.floor(n / 8) % M.arp.length];
    if (l) { o(hz(l), at, st * 1.5, .024, "square"); o(hz(l) * 1.006, at + .02, st * 1.3, .01, "square"); } if (b) o(hz(b), at, st * .95, .075, "triangle"); if (q) for (var i = 0; i < 2; i++) o(hz(q[(n * 2 + i) % q.length] + 12), at + i * st / 2, st * .4, .009, "square");
    if (d === "k") { o(150, at, .1, .1, "sine", 42); } else if (d === "s") noise(at, .11, .05, 5200, 900); else if (d === "h") noise(at, .03, .022, 9000); }; }

  /* ---------- Eingabe ---------- */
  var on = P.on = {}, touch = false, ptr = {}, pos = {}, btn = [], G; try { touch = matchMedia("(pointer:coarse)").matches; } catch (e) {} P.isTouch = function () { return touch; };
  var KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "fire", KeyX: "fire", KeyF: "fire", ShiftLeft: "fire" };
  var ICON = { left: "\n...7\n..77\n.777\n7777\n.777\n..77\n...7\n", right: "\n7...\n77..\n777.\n7777\n777.\n77..\n7...\n", up: "\n...7...\n..777..\n.77777.\n7777777\n..777..\n..777..\n", fire: "\n...a...\na..a..a\n.a.7.a.\n..777..\naa777aa\n..777..\n.a.7.a.\na..a..a\n...a...\n", swap: "\n.....7...\n.....77..\n77777777.\n.....77..\n.....7...\n...a.....\n..aa.....\n.aaaaaaaa\n..aa.....\n...a.....\n" }; Object.keys(ICON).forEach(function (k) { ICON[k] = P.spr(ICON[k]); });
  function press(n) { if (on[n]) return; on[n] = true; if (inst && inst.mode === "play" && G.key) G.key(n); }
  /* Tasten übereinander am rechten Rand (stack); quer etwas tiefer, neben Kamera-Aussparungen bleibt Platz */
  function inset() { var e = D.createElement("div"), v; e.style.cssText = "position:fixed;visibility:hidden;padding-right:env(safe-area-inset-right,0px)"; D.body.appendChild(e); v = parseFloat(getComputedStyle(e).paddingRight) || 0; e.remove(); return v; }
  /* P.fuss = Platz in Spielpixeln, der unten frei bleiben muss: Strich zum Wischen und auf dem iPhone etwas Luft für die Safari-Leiste */
  P.fuss = function () { var e = D.createElement("div"), v; e.style.cssText = "position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom,0px)"; D.body.appendChild(e); v = parseFloat(getComputedStyle(e).paddingBottom) || 0; e.remove(); if (/iP(hone|od)/.test(navigator.userAgent)) v = Math.max(v, 24); return Math.round(v * V.r / V.s); };
  function column(u) { var L = G.buttons || [], R = Math.round(P.clamp((Math.min(innerWidth, innerHeight) >= 600 ? 28 : 23) * u, 9, 28)), st = R * 2 + 1 + Math.round(16 * u), x = V.w - R - 1 - Math.round((inset() + 8) * u), y = Math.round(V.h * (V.w > V.h ? .76 : .5) + st * (L.length - 1) / 2);
    return L.map(function (b, i) { return { n: b.n, ic: ICON[b.ic || b.n], r: R, x: x, y: y - i * st, c: b.c || "#29adff", d: b.d || "#065ab5", ok: b.ok, zahl: b.zahl }; }); }
  /* P.unten = Höhe der Tastenmitte: Tasten groß nebeneinander in der Leiste am unteren Rand (Seitenansicht im Hochformat), erste Taste rechts */
  P.unten = 0; P.tasten = function (y) { if (P.unten === y) return; P.unten = y; layout(); };
  P.tastenR = function () { var u = V.r / V.s; return Math.round(P.clamp(36 * u, 12, 34)); };
  /* Für Einblendungen: Lage der Tasten in Spielpixeln und ihre Symbole */
  P.tastenOrte = function () { return btn.map(function (b) { return { x: b.x, y: b.y, r: b.r }; }); }; P.symbol = function (n) { return ICON[n]; };
  function reihe() { var L = G.buttons || [], R = P.tastenR(); return L.map(function (b, i) { return { n: b.n, ic: ICON[b.ic || b.n], r: R, x: Math.round(V.w * (i ? .2 : .8)), y: P.unten, c: b.c || "#29adff", d: b.d || "#065ab5", ok: b.ok, zahl: b.zahl }; }); }
  function on1(p, tol) { tol *= V.r / V.s; return btn.filter(function (b) { return Math.abs(b.x - p[0]) <= b.r + tol && Math.abs(b.y - p[1]) <= b.r + tol; })[0]; }
  function free(n) { if (n && !Object.keys(ptr).some(function (k) { return ptr[k] === n; })) { on[n] = false; if (G.keyUp && inst.mode === "play") G.keyUp(n); } }
  /* Finger auf einer Taste drückt nur sie; rutscht er herunter, steuert er sofort. Alle anderen Finger steuern immer, auch wenn ihr Aufsetzen verpasst wurde (z. B. in der Pause). */
  function down1(e) { var p = where(e), b = on1(p, 9); if (b) { ptr[e.pointerId] = b.n; delete pos[e.pointerId]; on[b.n] = false; press(b.n); return null; } ptr[e.pointerId] = ""; pos[e.pointerId] = p; return p; }
  function move1(e, cv) { if (e.pointerType === "mouse" || inst.mode !== "play") return; var i = e.pointerId, p = where(e), w = ptr[i], q = pos[i];
    if (w == null) { if (e.target !== cv || !e.buttons) return; ptr[i] = ""; } else if (w) { if (on1(p, 16)) return; ptr[i] = ""; free(w); q = null; }
    if (q && G.steer) G.steer(p[0] - q[0], p[1] - q[1]); pos[i] = p; }
  function layout() { var u = V.r / V.s; if (G.stack) { btn = !touch ? [] : P.unten ? reihe() : column(u); return; } var R = Math.round(P.clamp(37 * u, 9, 34)), m = Math.round(20 * u) + R, y = V.h - m - Math.round(6 * u); btn = !touch ? [] : (G.buttons || []).map(function (b, i, a) { var l = b.side === "l", k = a.slice(0, i).filter(function (z) { return z.side === b.side; }).length; return { n: b.n, ic: ICON[b.ic || b.n], r: R, x: l ? m + k * (R * 2 + Math.round(12 * u)) : V.w - m - k * (R * 2 + Math.round(12 * u)), y: y - (l ? 0 : k * Math.round(R * .7)), c: b.c || "#29adff" }; }); }
  function where(e) { return [e.clientX * V.r / V.s, e.clientY * V.r / V.s]; }
  function hold(e, first) { var p = where(e), was = ptr[e.pointerId], hit = null, bd = 1e9; btn.forEach(function (b) { var d = Math.hypot(b.x - p[0], b.y - p[1]); if (d < b.r * 1.55 && d < bd) { bd = d; hit = b; } }); var n = hit ? hit.n : "";
    ptr[e.pointerId] = n; if (was && was !== n) { if (!Object.keys(ptr).some(function (k) { return ptr[k] === was; })) on[was] = false; } if (n && (first || was !== n)) { if (first) on[n] = false; press(n); } return first && !hit ? p : null; }
  function bind(cv) {
    cv.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" && !touch) { touch = true; layout(); } if (inst.mode !== "play") return; var p = G.stack ? down1(e) : hold(e, true); if (p) { if (G.tapKey) { ptr[e.pointerId] = G.tapKey; press(G.tapKey); } if (G.tap) G.tap(p[0], p[1], e.pointerId, e.pointerType, e.button); } });
    addEventListener("pointermove", function (e) { if (G.stack) move1(e, cv); else if (e.pointerId in ptr && !G.tapKey) hold(e, false); if (G.hover) { var p = where(e); G.hover(p[0], p[1], e.pointerId, e.pointerType); } });
    ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function (e) { var w = ptr[e.pointerId]; delete ptr[e.pointerId]; delete pos[e.pointerId]; if (w && !Object.keys(ptr).some(function (k) { return ptr[k] === w; })) { on[w] = false; if (G.keyUp && inst.mode === "play") G.keyUp(w); } }); });
    addEventListener("keydown", function (e) { var k = (G.keys || KEYS)[e.code] || KEYS[e.code]; if (inst.mode !== "play") return; if (k) { e.preventDefault(); if (!e.repeat) press(G.allKeys || k); } else if (G.char && !e.repeat) G.char(e.key); });
    addEventListener("keyup", function (e) { var k = (G.keys || KEYS)[e.code] || KEYS[e.code]; if (k) { k = G.allKeys || k; on[k] = false; if (G.keyUp && inst.mode === "play") G.keyUp(k); } });
    addEventListener("blur", drop);
  }
  function drop() { Object.keys(on).forEach(function (k) { on[k] = false; }); ptr = {}; pos = {}; }

  /* ---------- Spiel starten ---------- */
  P.game = function (cfg) { G = cfg; Object.keys(cfg.icons || {}).forEach(function (n) { ICON[n] = P.spr(cfg.icons[n]); }); var li = mk(8, 8), bl = mk(8, 8), lx = P.light = cfg.glow ? li.getContext("2d") : null, bx = bl.getContext("2d"), buf = mk(8, 8), b = buf.getContext("2d"), acc = 0, gpu = null, key = "", min = cfg.min || [220, 220], css = D.createElement("div"); css.className = "crt"; D.body.appendChild(css);
    function fit(x) { var w = x.canvas.width, h = x.canvas.height, k = w + "x" + h + touch + innerWidth; /* innerWidth: Browser-Zoom ändert nur das Verhältnis, nicht die Punktzahl */ if (k === key) return; key = k; V.r = w / innerWidth; var m = touch && cfg.minHandy && Math.min(innerWidth, innerHeight) < 500 ? cfg.minHandy : min; V.s = Math.max(1, Math.floor(Math.min(w / m[0], h / m[1]))); V.w = Math.ceil(w / V.s); V.h = Math.ceil(h / V.s); V.top = Math.ceil(66 * V.r / V.s); buf.width = V.w; buf.height = V.h; if (cfg.glow) { li.width = V.w; li.height = V.h; bl.width = Math.ceil(V.w / 3); bl.height = Math.ceil(V.h / 3); } b.imageSmoothingEnabled = false; css.style.setProperty("--px", V.s / V.r + "px"); layout(); if (cfg.size) cfg.size(V.w, V.h); }
    function run(dt, f) { /* 60- und 120-Hertz-Bildschirme: glatte Schrittzahl je Bild, sonst zittert die Bewegung */ var st = Math.round(dt * 120); if (st && Math.abs(dt - st / 120) < .0013) dt = st / 120; T += dt; if (freeze > 0) { freeze -= dt; return; } acc += dt; while (acc >= .00833) { acc -= 1 / 120; if (f) f(1 / 120); parts(1 / 120); } }
    var pre = D.createElement("canvas"); pre.width = innerWidth * Math.min(2, devicePixelRatio || 1); pre.height = innerHeight * Math.min(2, devicePixelRatio || 1); fit({ canvas: pre });
    inst = window.ArcadeGame({ id: cfg.id, title: cfg.title, how: cfg.how, chips: cfg.chips, tempo: cfg.tempo, FX: Object.assign({}, FX, cfg.fx), beat: cfg.beat ? cfg.beat(beat(cfg.tune)) : beat(cfg.tune), endDelay: cfg.endDelay || 1300, endTitle: cfg.endTitle, endInfo: cfg.endInfo, startInfo: cfg.startInfo, startMenu: cfg.startMenu, titelZu: cfg.titelZu, verdeckt: cfg.verdeckt, pauseInfo: cfg.pauseInfo, recName: cfg.recName, smooth: cfg.smooth, voll: cfg.voll, wach: cfg.wach, laut: cfg.laut,
      reset: function () { P.clear(); drop(); acc = 0; cfg.reset(); }, step: function (dt) { run(dt, function (h) { if (!inst || inst.mode === "play") cfg.step(h); }); }, after: function (dt) { run(dt, cfg.after); }, down: function () {}, up: function () {},
      draw: function (x, w, h, mode) { fit(x); if (mode !== "play") drop0(mode); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; if (gpu && !gpu.ok) { gpu.hide(); gpu = P.glows = null; } if (gpu) { b.clearRect(0, 0, V.w, V.h); P.glows.n = 0; } else if (lx) { lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = "source-over"; lx.clearRect(0, 0, V.w, V.h); lx.globalCompositeOperation = "lighter"; } cfg.draw(b, V.w, V.h, mode); if (mode === "play" || P.zeigTasten) btns(b);
        var sx = shake > .3 ? Math.round((Math.random() - .5) * shake * 1.6) : 0, sy = shake > .3 ? Math.round((Math.random() - .5) * shake * 1.6) : 0; if (gpu) { gpu.show(buf, V, sx, sy, P.glows, P.glows.edge); return; }
        x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; if (sx || sy) x.drawImage(buf, 0, 0, V.w * V.s, V.h * V.s); x.drawImage(buf, sx * V.s, sy * V.s, V.w * V.s, V.h * V.s);
        if (lx) { /* helle Stellen herauslösen (mit sich selbst malnehmen), weich vergrößern und aufaddieren */ bx.globalCompositeOperation = "copy"; bx.globalAlpha = 1; bx.imageSmoothingEnabled = true; bx.drawImage(buf, 0, 0, bl.width, bl.height); bx.globalCompositeOperation = "multiply"; bx.drawImage(bl, 0, 0); bx.drawImage(bl, 0, 0); x.globalCompositeOperation = "lighter"; x.imageSmoothingEnabled = true; x.globalAlpha = .5; x.drawImage(bl, 0, 0, V.w * V.s, V.h * V.s); x.globalAlpha = 1; x.drawImage(li, sx * V.s, sy * V.s, V.w * V.s, V.h * V.s); x.globalCompositeOperation = "source-over"; } } });
    function drop0(m) { if (Object.keys(ptr).length || Object.keys(on).some(function (k) { return on[k]; })) drop(); }
    function box(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(x + 2, y, w - 4, h); c.fillRect(x + 1, y + 1, w - 2, h - 2); c.fillRect(x, y + 2, w, h - 4); }
    /* Tastenkappe mit Unterkante; gedrückt sinkt sie ein, grau = gerade nichts da */
    function caps(c) { btn.forEach(function (q) { var d = on[q.n], g = q.ok && !q.ok(), S = q.r * 2 + 1, l = Math.max(2, Math.round(q.r / 5)), x = q.x - q.r, y = q.y - q.r, h = S - 2 - l, fy = y + 1 + (d ? l : 0); c.globalAlpha = g ? .6 : .94; box(c, x, y, S, S, "#0b0b1e"); box(c, x + 1, y + 3, S - 2, S - 4, g ? "#2b2a6b" : q.d); box(c, x + 1, fy, S - 2, h, g ? "#5a5f86" : q.c); c.fillStyle = g ? "#8a90ab" : "#ffffffb0"; c.fillRect(x + 4, fy + 1, S - 8, 1); P.put(c, q.ic, q.x, fy + h / 2, { z: q.r >= 13 ? 2 : 1 }); c.globalAlpha = 1; if (q.zahl) { var Z = q.r >= 13 ? 16 : 8, R = Z === 16 ? 9 : 6, X = q.x - q.r + 3, Y = y + 2; disc0(c, X, Y, R + 1, "#0b0b1e"); disc0(c, X, Y, R, "#ffec27"); P.text(c, q.zahl(), X + 1, Y - Z / 2 + 1, { size: Z, c: "#0b0b1e", ol: null }); } }); }
    function disc0(c, x, y, r, f) { P.disc(c, x, y, r, f); }
    function btns(c) { if (G.stack) return caps(c); btn.forEach(function (q) { var d = on[q.n]; c.globalAlpha = d ? .85 : .5; P.disc(c, q.x, q.y + 1, q.r, "#0b0b1e"); P.disc(c, q.x, q.y + (d ? 1 : 0), q.r - 1, q.c); P.disc(c, q.x, q.y + (d ? 1 : 0), q.r - 3, d ? q.c : "#1d2b53"); c.globalAlpha = 1; P.put(c, q.ic, q.x, q.y + (d ? 1 : 0), { z: q.r > 15 ? 2 : 1 }); }); }
    if (cfg.gpu && cfg.gpu.open(D.getElementById("cv"))) { gpu = cfg.gpu; P.glows = { n: 0, d: new Float32Array(600 * 7), edge: 0 }; }
    bind(D.getElementById("cv")); P.inst = inst; if (D.fonts) D.fonts.load("8px PS2P"); return inst; };
  P.add = function (n) { inst.add(n); }; P.over = function () { inst.over(); }; P.time = function () { return T; };
  return P;
})();
