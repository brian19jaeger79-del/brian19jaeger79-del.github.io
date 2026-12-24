/* Neon Drift – Autos: aus wenigen Maßen gebaute 3D-Modelle (keine fremden Marken). Maße in Metern, vorne ist +z, Mitte unten ist 0.
   ND_AUTOS.L[<Kürzel>] = Modell (Kürzel wie im Shop, core.js „c.…“): c Lack, a zweite Farbe, form Bauform (F), dazu Extras.
   ND_AUTOS.build(modell) → { g Gruppe, wheels [vl, vr, hl, hr], brake Material der Rücklichter }
   Bilder für die Lumina Station (autos/<Kürzel>.webp) sind mit genau diesen Modellen gerendert. */
window.ND_AUTOS = (function () {
  "use strict";
  var T = window.THREE;
  /* Bauformen: Seitenlinie von hinten (z klein) nach vorn. top = Karosserie-Oberkante [z, y], glass = Fensterlinie [z, y], w Breite, r Radradius, ax Achsen */
  var F = {
    coupe: { w: 1.92, r: .34, ax: [-1.32, 1.36], floor: .2, top: [[-2.2, .78], [-2.16, .96], [-1.7, 1.0], [-.9, .95], [.5, .88], [1.2, .8], [1.9, .66], [2.2, .5]], glass: [[-1.62, .97], [-.75, 1.27], [-.1, 1.3], [.98, .84]], roof: [-.72, .02], gw: 1.5, gt: 1.12 },
    klein: { w: 1.74, r: .32, ax: [-1.12, 1.16], floor: .2, top: [[-1.72, .7], [-1.74, .98], [-1.6, 1.02], [-.6, 1.0], [.72, .96], [1.35, .86], [1.72, .72], [1.82, .52]], glass: [[-1.62, 1.0], [-1.28, 1.42], [-.2, 1.52], [.42, 1.42], [1.0, .94]], roof: [-1.22, .36], gw: 1.52, gt: 1.16 },
    bus: { w: 1.88, r: .35, ax: [-1.3, 1.4], floor: .24, top: [[-2.12, .7], [-2.14, 1.12], [-1.9, 1.16], [0, 1.16], [1.7, 1.14], [2.05, .98], [2.12, .56]], glass: [[-2.06, 1.14], [-1.92, 1.88], [-1.5, 1.96], [1.0, 1.96], [1.4, 1.84], [1.86, 1.12]], roof: [-1.86, 1.36], gw: 1.7, gt: 1.44 },
    wagen: { w: 1.96, r: .43, ax: [-1.3, 1.36], floor: .42, top: [[-2.04, .9], [-2.06, 1.16], [-1.9, 1.2], [-.4, 1.18], [.74, 1.16], [1.7, 1.08], [2.06, .98], [2.1, .7]], glass: [[-1.98, 1.18], [-1.82, 1.76], [-1.4, 1.82], [.1, 1.82], [.36, 1.76], [.86, 1.14]], roof: [-1.78, .3], gw: 1.68, gt: 1.4 },
    limo: { w: 1.88, r: .34, ax: [-1.38, 1.42], floor: .2, top: [[-2.3, .72], [-2.32, .98], [-2.1, 1.02], [-1.3, 1.0], [.9, .94], [1.7, .86], [2.2, .74], [2.32, .52]], glass: [[-1.66, .99], [-1.02, 1.38], [-.3, 1.44], [.32, 1.38], [1.12, .92]], roof: [-.98, .28], gw: 1.52, gt: 1.14 }
  };
  var L = {
    "": { c: 0xe01e3c, a: 0xf4f4f6, form: "coupe", wing: 1, strip: 1 },
    sonne: { c: 0xffb400, a: 0x16181d, form: "coupe", wing: 1, strip: 1 },
    kugel: { c: 0x4cc3a5, a: 0xf6f3e8, form: "klein", strip: 1, top: 1 },
    bus: { c: 0xf07832, a: 0xfaf0dc, form: "bus", top: 1, board: 1, low: 1 },
    wueste: { c: 0xb99a63, a: 0x2a2a2c, form: "wagen", lamps: 1, spare: 1, low: 1 },
    nacht: { c: 0x14151c, a: 0x37e0b0, form: "coupe", wing: 1, strip: 1, neon: 0x37ffc0 },
    blaulicht: { c: 0xf2f4f8, a: 0x1a4fb4, form: "limo", blue: 1, strip: 2 },
    schwebe: { c: 0xbcc8dc, a: 0x7a4cf0, form: "coupe", wing: 1, hover: 1, neon: 0x9a6cff }
  };
  /* Gegner */
  var RIV = [[0x1c57d8, 0xffffff, "coupe"], [0xf5d21c, 0x1a1a1a, "coupe"], [0x18a058, 0xf2e24a, "limo"], [0xf4f4f4, 0xd8203a, "coupe"], [0x7a2fd0, 0x3df0c0, "klein"], [0xff6a1a, 0x20222a, "limo"], [0x20232c, 0xff3a6a, "coupe"]].map(function (r, i) { return { c: r[0], a: r[1], form: r[2], strip: 1 + i % 2, wing: r[2] !== "klein" ? 1 : 0 }; });

  function lerpAt(p, z) { if (z <= p[0][0]) return p[0][1]; for (var i = 1; i < p.length; i++) if (z <= p[i][0]) { var d = p[i][0] - p[i - 1][0]; return d < 1e-6 ? p[i][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (z - p[i - 1][0]) / d; } return p[p.length - 1][1]; }
  function paintG(g, col) { var c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute("color", new T.BufferAttribute(a, 3)); return g; }
  function box(w, h, d, x, y, z, col, rx) { var g = new T.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(x, y, z); g.deleteAttribute("uv"); return paintG(g, col); }
  /* Haut aus Querschnitten: ring(z) liefert Punkte [x, y] von links unten über oben nach rechts unten */
  function loft(zs, ring, col, caps) { var P = [], R = zs.map(ring), m = R[0].length, q = function (i, j) { return [R[i][j][0], R[i][j][1], zs[i] + (R[i][j][2] || 0)]; }, tri = function (a, b, c) { P.push.apply(P, a); P.push.apply(P, b); P.push.apply(P, c); };
    for (var i = 0; i + 1 < zs.length; i++) for (var j = 0; j + 1 < m; j++) { var a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); tri(a, b, c); tri(a, c, d); }
    if (caps) [0, zs.length - 1].forEach(function (i) { for (var j = 0; j < Math.floor(m / 2); j++) { var a = q(i, j), b = q(i, j + 1), c = q(i, m - 2 - j), d = q(i, m - 1 - j); if (i) { tri(a, d, c); tri(a, c, b); } else { tri(a, c, d); tri(a, b, c); } } });
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g = T.toCreasedNormals(g, .62); return paintG(g, col); }
  function shade(f, m) { var hw = f.w / 2, z0 = f.top[0][0], z1 = f.top[f.top.length - 1][0], Z = (z1 - z0) / 2, mid = (z0 + z1) / 2, R = f.r + .075;
    /* Grundriss: vorn und hinten schmaler */
    function plan(z) { var u = Math.abs((z - mid) / Z); return hw * (1 - .11 * Math.pow(u, 3.2) - .05 * Math.pow(u, 12)); }
    function arch(z) { var y = f.floor; f.ax.forEach(function (a) { var d = Math.abs(z - a); if (d < R) y = Math.max(y, f.r + Math.sqrt(R * R - d * d)); }); return y; }
    function flare(z) { var b = 0; f.ax.forEach(function (a) { var d = Math.abs(z - a) / (R * 1.7); if (d < 1) b = Math.max(b, (1 - d * d) * .045); }); return b; }
    var zs = [], i; for (i = 0; i <= 14; i++) zs.push(z0 + (z1 - z0) * i / 14); f.top.forEach(function (p) { zs.push(p[0]); }); f.ax.forEach(function (a) { [-1, -.94, -.8, -.55, -.25, 0, .25, .55, .8, .94, 1].forEach(function (k) { zs.push(a + R * k); }); }); zs = zs.filter(function (z) { return z >= z0 && z <= z1; }).sort(function (a, b) { return a - b; }).filter(function (z, i, a) { return !i || z - a[i - 1] > .012; });
    return { plan: plan, arch: arch, flare: flare, zs: zs, z0: z0, z1: z1, hw: hw, R: R }; }

  function build(m) {
    var f = F[m.form], s = shade(f, m), g = new T.Group(), P = [], D = [], G = [], E = [], hov = m.hover ? .12 : 0, C = m.c, dk = 0x17181c, low = m.low ? dk : new T.Color(C).multiplyScalar(.55).getHex();
    /* Karosserie: zwei Lagen, unten Schweller (dunkler), oben Lack */
    function ring(z) { var w = s.plan(z) + s.flare(z), b = s.arch(z), t = Math.max(lerpAt(f.top, z), b + .1), sh = b + (t - b) * .52, u = t - .05; return [[-w * .97, b], [-w, Math.max(b, sh * .75 + b * .25)], [-w * 1.005, sh], [-w * .965, Math.max(sh, t - .13)], [-w * .9, u], [-w * .74, t], [-w * .3, t + .022], [w * .3, t + .022], [w * .74, t], [w * .9, u], [w * .965, Math.max(sh, t - .13)], [w * 1.005, sh], [w, Math.max(b, sh * .75 + b * .25)], [w * .97, b]]; }
    P.push(loft(s.zs, ring, C, true));
    /* Unterboden und Radkästen */
    D.push(box(f.w * .8, .3, s.z1 - s.z0 - .3, 0, f.floor + .16, (s.z0 + s.z1) / 2, 0x0c0d10));
    /* Kabine: Glas, Dach und Säulen */
    var gl = f.glass, gz = []; for (var i = 0; i <= 16; i++) gz.push(gl[0][0] + (gl[gl.length - 1][0] - gl[0][0]) * i / 16); gl.forEach(function (p) { gz.push(p[0]); }); gz = gz.sort(function (a, b) { return a - b; }).filter(function (z, i, a) { return !i || z - a[i - 1] > .01; });
    var gmax = Math.max.apply(0, gl.map(function (p) { return p[1]; })); function gw(z, y, base) { var k = Math.max(0, Math.min(1, (y - base) / (gmax - base))); return (f.gw + (f.gt - f.gw) * k) / 2; }
    function cab(o, y0) { return function (z) { var b = lerpAt(f.top, z) - .06, t = Math.max(b + .01, lerpAt(gl, z) + o), bw = Math.min(s.plan(z) * .9, gw(z, b, b)) + o, tw = gw(z, t, b) + o, ym = Math.max(b, t - .05); if (y0 != null) { var k = .74; return [[-(bw + (tw - bw) * k), b + (t - b) * k], [-tw - .01, ym], [-tw * .9, t], [-tw * .3, t + .03], [tw * .3, t + .03], [tw * .9, t], [tw + .01, ym], [bw + (tw - bw) * k, b + (t - b) * k]]; } return [[-bw, b], [-tw - .01, ym], [-tw * .9, t], [-tw * .3, t + .03], [tw * .3, t + .03], [tw * .9, t], [tw + .01, ym], [bw, b]]; }; }
    G.push(loft(gz, cab(0), 0x0b1018, true));
    var rz = [], a0 = f.roof[0], a1 = f.roof[1]; for (i = 0; i <= 6; i++) rz.push(a0 + (a1 - a0) * i / 6); var RC = m.top ? m.a : C; P.push(loft(rz, cab(.014, 1), RC, true));
    /* Säulen A, B und C als schmale Streifen auf dem Glas */
    function pillar(z0, z1, w) { [-1, 1].forEach(function (sd) { var n = 6, V = []; for (var k = 0; k < n; k++) { var za = z0 + (z1 - z0) * k / n, zb = z0 + (z1 - z0) * (k + 1) / n, pt = function (z, off) { var u = (z - z0) / (z1 - z0 || 1), b = lerpAt(f.top, z0) - .02, t = lerpAt(gl, z1) - .03, y = b + (t - b) * u, x = gw(z, y, lerpAt(f.top, z) - .06) + .018; return [sd * x, y, z + off]; }; var A = pt(za, -w), B = pt(za, w), c = pt(zb, w), d = pt(zb, -w); if (sd > 0) V.push(A, d, c, A, c, B); else V.push(A, c, d, A, B, c); } var q = []; V.forEach(function (v) { q.push(v[0], v[1], v[2]); }); var h = new T.BufferGeometry(); h.setAttribute("position", new T.Float32BufferAttribute(q, 3)); h.computeVertexNormals(); P.push(paintG(h, RC)); }); }
    var ge = gl[gl.length - 1][0]; pillar(ge - .1, a1 + .02, .045); pillar(gl[0][0] + .1, a0 + .02, m.form === "coupe" ? .2 : .07); var bm = (a0 + a1) / 2; pillar(bm - .03, bm + .03, .045); if (m.form === "bus") { pillar(-.9, -.88, .045); pillar(.78, .8, .045); }
    /* Heck: Blende, Rücklichter, Stoßfänger, Kennzeichen, Auspuff */
    var zr = s.z0, yr = f.top[1][1], wr = s.plan(zr), big = m.form === "bus" || m.form === "wagen", ly = big ? yr - .22 : yr - .16;
    D.push(box(wr * 1.72, .05, .05, 0, f.floor + .3, zr - .02, dk)); D.push(box(wr * 1.8, .2, .12, 0, f.floor + .1, zr + .02, dk));
    if (!big) { D.push(box(wr * 1.74, .17, .03, 0, ly, zr - .005, 0x101116)); [-1, 1].forEach(function (k) { E.push(box(wr * .52, .1, .03, k * wr * .56, ly, zr - .018, 0xffffff)); }); D.push(box(wr * .36, .035, .03, 0, ly, zr - .02, 0x8b8f98)); }
    else [-1, 1].forEach(function (k) { E.push(box(.15, .3, .03, k * wr * .84, ly - .02, zr - .012, 0xffffff)); });
    D.push(box(.5, .12, .02, 0, big ? f.floor + .42 : f.floor + .33, zr - .05, 0xf2f2ea)); D.push(box(.4, .05, .01, 0, big ? f.floor + .42 : f.floor + .33, zr - .062, 0x23252b));
    if (!m.hover) [-.52, .52].forEach(function (x) { var c = new T.CylinderGeometry(.05, .05, .16, 10).toNonIndexed(); c.rotateX(Math.PI / 2); c.translate(x, f.floor + .1, zr - .05); c.deleteAttribute("uv"); D.push(paintG(c, 0xb8bcc6)); });
    /* Front */
    var zf = s.z1, wf = s.plan(zf - .1), yf = lerpAt(f.top, zf - .22); D.push(box(wf * 1.5, .12, .08, 0, f.floor + .12, zf - .02, dk)); [-1, 1].forEach(function (k) { var c = box(.36, .09, .16, k * wf * .68, yf - .05, zf - .16, 0xffffff, .35); G.push(paintG(c, 0xf4f8ff)); });
    /* Spiegel, Schweller */
    [-1, 1].forEach(function (k) { P.push(box(.16, .1, .1, k * (s.hw * .93 + .04), lerpAt(f.top, ge - .35) + .1, ge - .38, C)); D.push(box(.05, .09, f.ax[1] - f.ax[0] - s.R * 2, k * (s.hw - .01), f.floor + .02, (f.ax[0] + f.ax[1]) / 2, dk)); });
    /* Streifen über die Haube und das Dach */
    if (m.strip === 1) [-.16, .16].forEach(function (x) { var q = []; for (i = 0; i < 24; i++) { var z = s.z0 + .06 + (s.z1 - s.z0 - .16) * i / 24, z2 = s.z0 + .06 + (s.z1 - s.z0 - .16) * (i + 1) / 24, yy = function (z) { return lerpAt(f.top, z) + .031; }; if (m.form === "klein" && z < a0) continue; if (z > gl[0][0] - .02 && z2 < ge + .02) { if (z < a0 || z2 > a1) continue; yy = function (z) { return lerpAt(gl, z) + .052; }; } q.push(x - .1, yy(z), z, x - .1, yy(z2), z2, x + .1, yy(z2), z2, x - .1, yy(z), z, x + .1, yy(z2), z2, x + .1, yy(z), z); } var h = new T.BufferGeometry(); h.setAttribute("position", new T.Float32BufferAttribute(q, 3)); h.computeVertexNormals(); P.push(paintG(h, m.a)); });
    if (m.strip === 2) [-1, 1].forEach(function (k) { var q = [], n = 20; for (i = 0; i < n; i++) { var za = s.z0 + .12 + (s.z1 - s.z0 - .95) * i / n, zb = s.z0 + .12 + (s.z1 - s.z0 - .95) * (i + 1) / n, px = function (z) { return k * ((s.plan(z) + s.flare(z)) * 1.005 + .006); }, A = [px(za), .74, za], B = [px(za) * .985, .86, za], c = [px(zb), .74, zb], d = [px(zb) * .985, .86, zb]; [A, B, d, A, d, c].forEach(function (v, j) { if (k < 0) q.push(v[0], v[1], v[2]); }); if (k > 0) [A, d, B, A, c, d].forEach(function (v) { q.push(v[0], v[1], v[2]); }); } var h = new T.BufferGeometry(); h.setAttribute("position", new T.Float32BufferAttribute(q, 3)); h.computeVertexNormals(); P.push(paintG(h, m.a)); });
    if (m.wing) { P.push(box(f.w * .92, .035, .3, 0, yr + .29, zr + .16, m.a, -.12)); [-1, 1].forEach(function (k) { P.push(box(.035, .16, .34, k * f.w * .46, yr + .29, zr + .16, C)); D.push(box(.04, .3, .16, k * f.w * .3, yr + .14, zr + .2, dk)); }); }
    if (m.board) { D.push(box(1.3, .04, .05, 0, gmax + .08, -1, dk)); D.push(box(1.3, .04, .05, 0, gmax + .08, .5, dk)); var b = new T.SphereGeometry(1, 14, 8).toNonIndexed(); b.scale(.3, .045, 1.35); b.translate(-.25, gmax + .15, -.25); b.deleteAttribute("uv"); P.push(paintG(b, 0x38c8a0)); b = b.clone(); b.translate(.58, 0, .05); P.push(paintG(b, 0xffd23c)); }
    if (m.lamps) { D.push(box(1.3, .05, .06, 0, gmax + .08, .1, dk)); [-.45, -.15, .15, .45].forEach(function (x) { var c = new T.CylinderGeometry(.1, .1, .1, 12).toNonIndexed(); c.rotateX(Math.PI / 2); c.translate(x, gmax + .18, .12); c.deleteAttribute("uv"); D.push(paintG(c, 0xffe9a0)); }); D.push(box(1.2, .06, 1.3, 0, gmax + .07, -.95, 0x3a3c40)); D.push(box(.5, .2, .8, .2, gmax + .19, -1, 0x5a6a48)); }
    if (m.spare) { var c = new T.CylinderGeometry(.36, .36, .2, 18).toNonIndexed(); c.rotateX(Math.PI / 2); c.translate(0, yr - .12, zr - .14); c.deleteAttribute("uv"); D.push(paintG(c, 0x1a1b1e)); c = new T.CylinderGeometry(.2, .2, .22, 14).toNonIndexed(); c.rotateX(Math.PI / 2); c.translate(0, yr - .12, zr - .145); c.deleteAttribute("uv"); D.push(paintG(c, 0xb0b2b8)); }
    var glow = []; if (m.blue) { D.push(box(1.0, .06, .22, 0, gmax + .06, -.3, dk)); [-1, 1].forEach(function (k) { var mt = new T.MeshBasicMaterial({ color: k < 0 ? 0x2a6cff : 0xff3048 }), h = new T.Mesh(new T.BoxGeometry(.42, .12, .2), mt); h.position.set(k * .26, gmax + .14 + hov, -.3); g.add(h); glow.push(mt); }); }
    if (m.neon) { var nm = new T.MeshBasicMaterial({ color: m.neon, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, map: soft() }), np = new T.Mesh(new T.PlaneGeometry(3.3, 5.6), nm); np.rotation.x = -Math.PI / 2; np.position.y = .06; g.add(np); }

    var paint = new T.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .3, envMapIntensity: .75, side: T.DoubleSide }), glass = new T.MeshStandardMaterial({ vertexColors: true, metalness: .9, roughness: .08, envMapIntensity: 1.25, side: T.DoubleSide }), dark = new T.MeshStandardMaterial({ vertexColors: true, metalness: .2, roughness: .7 }), brake = new T.MeshBasicMaterial({ color: 0xb01020 });
    [[P, paint], [D, dark], [G, glass], [E, brake]].forEach(function (q) { var h = new T.Mesh(T.mergeGeometries(q[0].map(function (x) { return x.index ? x.toNonIndexed() : x; })), q[1]); h.position.y = hov; h.castShadow = q[1] === paint || q[1] === glass; g.add(h); });
    /* Räder */
    var wheels = []; f.ax.slice().reverse().forEach(function (z) { [-1, 1].forEach(function (k) { var p = new T.Group(), w = new T.Mesh(wheel(f.r, m.hover), wheelMat()); if (m.hover) { w.rotation.z = Math.PI / 2; p.position.set(k * (s.hw - .24), .26, z); p.userData.hover = 1; } else p.position.set(k * (s.hw - .115), f.r, z); if (k < 0) w.scale.x = -1; w.castShadow = true; p.add(w); p.userData.w = w; g.add(p); wheels.push(p); }); });
    return { g: g, wheels: wheels, brake: brake, blue: glow, r: f.r, len: s.z1 - s.z0, w: f.w, back: zr, exY: f.floor + .1 };
  }
  var WG = {}, WM; function wheelMat() { return WM || (WM = new T.MeshStandardMaterial({ vertexColors: true, metalness: .5, roughness: .5 })); }
  function wheel(r, hov) { var k = r + (hov ? "h" : ""); if (WG[k]) return WG[k]; var A = [], cy = function (R, w, x, col, n) { var c = new T.CylinderGeometry(R, R, w, n || 20).toNonIndexed(); c.rotateZ(Math.PI / 2); c.translate(x, 0, 0); c.deleteAttribute("uv"); A.push(paintG(c, col)); };
    if (hov) { cy(r * .95, .1, 0, 0x2a2c34); cy(r * .7, .12, 0, 0xb8a0ff); return (WG[k] = T.mergeGeometries(A)); }
    cy(r, .23, 0, 0x141518, 22); cy(r * .7, .235, 0, 0x2b2d33); cy(r * .66, .02, .112, 0x3a3c44); for (var i = 0; i < 5; i++) { var b = new T.BoxGeometry(.03, r * .64, r * .17).toNonIndexed(); b.translate(.122, r * .33, 0); b.rotateX(i * Math.PI * .4); b.deleteAttribute("uv"); A.push(paintG(b, 0xd4d8e0)); } cy(r * .15, .05, .115, 0xd4d8e0, 10); var t = new T.TorusGeometry(r * .67, .022, 6, 22).toNonIndexed(); t.rotateY(Math.PI / 2); t.translate(.118, 0, 0); t.deleteAttribute("uv"); A.push(paintG(t, 0xe4e8f0)); return (WG[k] = T.mergeGeometries(A)); }
  var SF; function soft() { if (SF) return SF; var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d"), q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, "#fff"); q.addColorStop(.5, "#ffffff70"); q.addColorStop(1, "#fff0"); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return (SF = new T.CanvasTexture(c)); }
  return { L: L, RIV: RIV, build: build, soft: soft };
})();
