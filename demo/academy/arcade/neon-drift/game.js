/* Neon Drift – Straßenrennen bei Nacht: fünf Strecken in 3D, sieben Gegner, Drift und Boost, grobes Pixelraster.
   Aufbau: shell.js (Fenster, Punkte, Spielzeit) + three.js (3D) + autos.js (Autos) + strecken.js (Kurse) + nacht.js (Bildaufbau, Spiegelungen, Effekte) + diese Datei (Fahren, Gegner, Kamera, Anzeigen, Ton).
   #gl zeigt die 3D-Welt, darüber liegt die Zeichenfläche des Rahmens (#cv) mit den Anzeigen.
   FAHRPHYSIK: v Tempo (m/s), phi Fahrtrichtung, beta Schwimmwinkel. Das Auto zeigt nach phi + beta. Normal bleibt beta klein; im Drift folgt es der Lenkung, die Fahrtrichtung dreht langsamer nach.
   Positionen werden zusätzlich als Streckenmeter s und Abstand zur Mitte d geführt (rechts = plus). Eigene Autos sind nur Optik. */
(function () {
  "use strict";
  var T = window.THREE, D = document, TR = ND_TRACK.TR, PI = Math.PI, LAPS = 3, VMAX = 65, VT = 86, $ = function (i) { return D.getElementById(i); };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; } function lerp(a, b, t) { return a + (b - a) * t; } function damp(a, b, k, h) { return a + (b - a) * (1 - Math.exp(-k * h)); } function wrap(a) { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; }
  var gl = D.createElement("canvas"); gl.id = "gl"; D.body.insertBefore(gl, D.body.firstChild); var R;
  try { R = new T.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: "high-performance" }); } catch (e) { D.body.insertAdjacentHTML("beforeend", '<div class="over"><div class="box"><h1>Neon Drift</h1><p>Dieses Gerät kann leider keine 3D-Grafik anzeigen. Probier es mit einem anderen Browser oder Gerät.</p><a class="go" href="' + ARC.BASE + '/academy/#spiele">Zu den Spielen</a></div></div>'); return; }
  R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = false; R.autoClear = false;
  var PO = ND_POST(R), glow = 0, pulse = 0, burn = 0, dark = 0; ND_TRACK.wet = PO.wet; try { var pl0 = localStorage.getItem("nd-pixel"); if (pl0 != null) PO.level(+pl0); } catch (e) {}
  var cam = new T.PerspectiveCamera(62, 1, .4, 1700), S = null, K = null, sunL, me, riv = [], bodies = {}, V3 = T.Vector3;
  function size() { PO.size(); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener("resize", size); size();

  /* ---------- Welt laden ---------- */
  var smoke, sparks, skid, debris, traf, blob, beams, trails, fire, env2;
  var _dm = new T.Matrix4(), _dq = new T.Quaternion(), _de = new T.Euler(), _dp = new V3(), _ds = new V3(), _dc = new T.Color();
  function mkFx() { var g = new T.Group();
    smoke = pool(96, 0xffffff, T.NormalBlending); sparks = pool(96, 0xffc860, T.AdditiveBlending); g.add(smoke.m, sparks.m);
    var DN = 96, dm = new T.InstancedMesh(new T.BoxGeometry(.44, .22, .56), new T.MeshStandardMaterial({ roughness: .55, metalness: .25 }), DN);
    dm.frustumCulled = false; dm.renderOrder = 3; dm.instanceMatrix.setUsage(T.DynamicDrawUsage);
    var da = []; for (var di = 0; di < DN; di++) { da.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, gy: 0, sc: 1 }); dm.setColorAt(di, _dc.setHex(0xff8030)); dm.setMatrixAt(di, _dm.makeScale(0, 0, 0)); }
    debris = { m: dm, a: da, i: 0 }; g.add(dm);
    var N = 700, pos = new Float32Array(N * 12), al = new Float32Array(N * 16), idx = []; for (var i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); var q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); q.setAttribute("color", new T.BufferAttribute(al, 4).setUsage(T.DynamicDrawUsage)); q.setIndex(idx); var m = new T.Mesh(q, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; m.renderOrder = 1; skid = { m: m, i: 0, n: N, last: {} }; g.add(m); return g; }
  function burstDebris(x, y, z, vx, vy, vz, colHex, count, gy) { if (!debris) return; _dc.setHex(colHex || 0xff7a28); for (var j = 0; j < count; j++) { var i = debris.i = (debris.i + 1) % debris.a.length, q = debris.a[i]; q.x = x + (Math.random() - .5) * .8; q.y = y + Math.random() * .5; q.z = z + (Math.random() - .5) * .8; q.vx = vx + (Math.random() - .5) * 14; q.vy = vy + 3 + Math.random() * 8; q.vz = vz + (Math.random() - .5) * 14; q.rx = Math.random() * 6; q.ry = Math.random() * 6; q.rz = Math.random() * 6; q.vrx = (Math.random() - .5) * 14; q.vry = (Math.random() - .5) * 14; q.vrz = (Math.random() - .5) * 14; q.t = q.l = .9 + Math.random() * .6; q.gy = gy != null ? gy : y - .5; q.sc = .65 + Math.random() * .75; debris.m.setColorAt(i, _dc); } debris.m.instanceColor.needsUpdate = true; }
  function stepDebris(h) { if (!debris) return; var dirty = false; for (var i = 0; i < debris.a.length; i++) { var q = debris.a[i]; if (q.t <= 0) continue; dirty = true; q.t -= h; if (q.t <= 0) { debris.m.setMatrixAt(i, _dm.makeScale(0, 0, 0)); continue; } q.vy -= 22 * h; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; if (q.y < q.gy + .12) { q.y = q.gy + .12; q.vy = Math.abs(q.vy) * .38; q.vx *= .78; q.vz *= .78; } q.rx += q.vrx * h; q.ry += q.vry * h; q.rz += q.vrz * h; var s = q.sc * Math.min(1, q.t * 3); _de.set(q.rx, q.ry, q.rz); _dq.setFromEuler(_de); debris.m.setMatrixAt(i, _dm.compose(_dp.set(q.x, q.y, q.z), _dq, _ds.set(s, s, s))); } if (dirty) debris.m.instanceMatrix.needsUpdate = true; }

  /* Normaler Ausweichverkehr (rechts Mitverkehr, links Gegenverkehr; auf der Autobahn nur Mitverkehr) */
  var TR_MODELS = [{ c: 0x8a929e, form: "limo" }, { c: 0x264462, form: "klein" }, { c: 0xd0d4da, form: "bus" }, { c: 0x6a7866, form: "wagen" }];
  function mkTraffic() {
    var n = 16, per = n / TR_MODELS.length, meshes = TR_MODELS.map(function (m) {
      return ND_AUTOS.parked(m).map(function (q) { var h = new T.InstancedMesh(q[0], q[1], per); h.frustumCulled = false; S.add(h); return h; });
    });
    var hl = new T.InstancedMesh(new T.BoxGeometry(1.65, .26, .12), new T.MeshBasicMaterial({ color: new T.Color(6, 6.4, 7.2) }), n);
    var tl = new T.InstancedMesh(new T.BoxGeometry(1.55, .18, .12), new T.MeshBasicMaterial({ color: new T.Color(5.5, .4, .35) }), n);
    var bm = new T.InstancedMesh(new T.PlaneGeometry(7.2, 22).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: ND_AUTOS.soft(), color: 0xe6f0ff, transparent: true, opacity: .24, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -200 }), n);
    [hl, tl, bm].forEach(function (h) { h.frustumCulled = false; S.add(h); });
    var cars = [], hwy = K.nr === 2;
    for (var i = 0; i < n; i++) {
      var onc = !hwy && (i % 2 === 1);
      var dd = hwy ? (i % 2 ? -2.8 : 4.2) : (onc ? -3.8 : 3.8);
      var vv = hwy ? (i % 2 ? 32 : 25) : (onc ? 22 + (i % 3) * 2 : 23 + (i % 3) * 2);
      var ss = 210 + (i / n) * (K.len - 280);
      cars.push({ s: ss, d: dd, baseD: dd, dir: onc ? -1 : 1, v: vv, baseV: vv, kind: i % TR_MODELS.length, slot: Math.floor(i / TR_MODELS.length), nm: 0, hit: 0, spin: 0, sr: 0, vs: 0, side: 0, pen: 0, wreck: false, x: 0, y: 0, z: 0, h: 0 });
    }
    return { cars: cars, meshes: meshes, hl: hl, tl: tl, bm: bm };
  }
  function stepTraffic(h) {
    if (!traf) return;
    var cars = traf.cars, L = K.len;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.nm > 0) c.nm -= h; if (c.pen > 0) c.pen -= h;
      if (c.hit > 0) {
        /* gerammt: kreiselt weg. Kaputt gefahren (wreck): rutscht an den Rand, qualmt und verschwindet erst, wenn man weit weg ist */
        c.hit -= h; c.spin += h * c.sr; c.s = ((c.s + c.vs * h) % L + L) % L;
        if (c.wreck) { c.sr *= Math.exp(-1.5 * h); c.vs *= Math.exp(-1.3 * h); c.d = damp(c.d, c.side, 1.5, h); if (smoke && Math.random() < h * 9) puff(smoke, c.x, c.y + .9, c.z, (Math.random() - .5) * .8, 1.7, (Math.random() - .5) * .8, .7, 3.4, 1.5, gray); if (c.hit <= 0 && Math.hypot(c.x - me.x, c.z - me.z) < 90) c.hit = .3; }
        if (c.hit <= 0) { c.wreck = false; c.spin = 0; c.d = c.baseD; c.v = c.baseV; }
      } else {
        c.s = ((c.s + c.dir * c.v * h) % L + L) % L;
        c.d = damp(c.d, c.baseD, 2, h);
      }
      var q = pos(c.s, c.d); c.x = q.x; c.y = q.y; c.z = q.z; c.h = q.h + (c.dir < 0 ? PI : 0) + c.spin;
      var fx = Math.sin(c.h), fz = Math.cos(c.h);
      _de.set(0, c.h, c.hit > 0 && Math.abs(c.sr) > .4 ? Math.sin(c.spin * 2) * .22 * Math.min(1, Math.abs(c.sr) / 4) : 0); _dq.setFromEuler(_de);
      _dm.compose(_dp.set(c.x, c.y, c.z), _dq, _ds.set(1, 1, 1));
      var gm = traf.meshes[c.kind]; for (var j = 0; j < gm.length; j++) gm[j].setMatrixAt(c.slot, _dm);
      _dm.compose(_dp.set(c.x + fx * 2.25, c.y + .62, c.z + fz * 2.25), _dq, c.wreck ? _ds.set(0, 0, 0) : _ds.set(1, 1, 1)); traf.hl.setMatrixAt(i, _dm);
      _dm.compose(_dp.set(c.x - fx * 2.25, c.y + .76, c.z - fz * 2.25), _dq, _ds.set(1, 1, 1)); traf.tl.setMatrixAt(i, _dm);
      _dm.compose(_dp.set(c.x + fx * 11.5, c.y + .1, c.z + fz * 11.5), _dq, c.wreck ? _ds.set(0, 0, 0) : _ds.set(c.dir < 0 ? 1.25 : .9, 1, c.dir < 0 ? 1.35 : .85)); traf.bm.setMatrixAt(i, _dm);
    }
    for (var k = 0; k < traf.meshes.length; k++) for (var m = 0; m < traf.meshes[k].length; m++) traf.meshes[k][m].instanceMatrix.needsUpdate = true;
    traf.hl.instanceMatrix.needsUpdate = traf.tl.instanceMatrix.needsUpdate = traf.bm.instanceMatrix.needsUpdate = true;
  }
  /* Teilchen: weiche Scheiben, die zur Kamera zeigen */
  function pool(n, c, bl) { var g = new T.PlaneGeometry(1, 1), m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: ND_AUTOS.soft(), color: 0xffffff, transparent: true, depthWrite: false, blending: bl }), n); m.frustumCulled = false; m.renderOrder = 3; m.instanceMatrix.setUsage(T.DynamicDrawUsage); var a = [], col = new T.Color(c); for (var i = 0; i < n; i++) { a.push({ t: 0 }); m.setColorAt(i, col); m.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); } return { m: m, a: a, i: 0 }; }
  function puff(P, x, y, z, vx, vy, vz, s0, s1, l, c) { var i = P.i = (P.i + 1) % P.a.length, q = P.a[i]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.s0 = s0; q.s1 = s1; q.t = q.l = l; q.c = c; if (c) P.m.setColorAt(i, c), P.m.instanceColor.needsUpdate = true; }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new V3(), _s = new V3();
  function pools(h) { [smoke, sparks].forEach(function (P, k) { P.a.forEach(function (q, i) { if (q.t <= 0) return; q.t -= h; if (q.t <= 0) { P.m.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; } q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; if (k) q.vy -= 14 * h; else { q.vx *= 1 - 1.5 * h; q.vz *= 1 - 1.5 * h; } var u = 1 - q.t / q.l, s = lerp(q.s0, q.s1, Math.sqrt(u)) * (k ? 1 - u : u > .6 ? (1 - u) / .4 * .6 + .4 : 1); P.m.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), cam.quaternion, _s.set(s, s, s))); }); P.m.instanceMatrix.needsUpdate = true; }); smoke.m.material.opacity = K && K.w.night ? .16 : .3; }
  function skidMark(id, x, y, z, rx, rz, a) { var l = skid.last[id], w = .13, A = [x - rx * w, y, z - rz * w, x + rx * w, y, z + rz * w]; if (l && a > .05 && Math.hypot(l[0] - A[0], l[2] - A[2]) < 4) { var i = skid.i = (skid.i + 1) % skid.n, p = skid.m.geometry.attributes.position, c = skid.m.geometry.attributes.color, b = K.w.space ? .55 : 0; p.array.set(l.slice(0, 6), i * 12); p.array.set(A, i * 12 + 6); for (var j = 0; j < 4; j++) c.array.set([b, b * .7, b * 1.4, (j < 2 ? l[6] : a) * .55], i * 16 + j * 4); p.needsUpdate = c.needsUpdate = true; } skid.last[id] = a > .05 ? A.concat(a) : null; }

  /* Umgebung für den Lack: Lichtleisten rundum. Beim Fahren dreht sie sich mit, so laufen die Laternen über das Blech */
  function lightEnv() { var s = new T.Scene(), add = function (w, h, d, x, y, z, c, f) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) })); m.position.set(x, y, z); s.add(m); return m; }; s.add(new T.Mesh(new T.SphereGeometry(20, 12, 8), new T.MeshBasicMaterial({ color: 0x0a0f16, side: T.BackSide }))); for (var i = 0; i < 6; i++) { var a = i * PI / 3, m = add(5, .5, 1.2, (i % 2 ? 3 : -3), Math.cos(a) * 9, Math.sin(a) * 9, 0xffa050, 16); m.lookAt(0, 0, 0); m = add(1, 3, 3, i % 2 ? 11 : -11, Math.cos(a + .5) * 5, Math.sin(a + .5) * 5, [0xff3a78, 0x28d8ff, 0xffd080][i % 3], 5); } var p = new T.PMREMGenerator(R), e = p.fromScene(s, .02, .1, 60).texture; p.dispose(); return e; }
  var _e = new T.Quaternion(), _f = new T.Quaternion(), YY = new V3(0, 1, 0), XX = new V3(1, 0, 0);
  function shine(c) { _e.setFromAxisAngle(YY, -c.phi - c.beta); _f.setFromAxisAngle(XX, (c.s * .045) % (PI * 2)); _f.multiply(_e); c.b.shiny.forEach(function (m) { if (m.envMap !== env2) { m.envMap = env2; m.needsUpdate = true; } m.envMapRotation.setFromQuaternion(_f); }); }

  /* Leuchtspuren der Rücklichter: je Auto zwei Bänder */
  var TN = 22; function mkTrails() { var n = 16 * TN, g = new T.BufferGeometry(), idx = []; g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage)); for (var r = 0; r < 16; r++) for (var i = 0; i + 1 < TN; i++) { var a = (r * TN + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); var m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 4; return { m: m, h: [] }; }
  function trail(h) { var P = trails.m.geometry.attributes.position, C = trails.m.geometry.attributes.color, pa = P.array, ca = C.array; all.forEach(function (c, k) { [-1, 1].forEach(function (sd, q) { var r = k * 2 + q, H = trails.h[r] || (trails.h[r] = []), A = c.phi + c.beta, z = c.b.back - .06, ox = sd * c.b.w * .38, x = c.x + Math.sin(A) * z - Math.cos(A) * ox, y = c.y + c.b.lampY, zz = c.z + Math.cos(A) * z + Math.sin(A) * ox, l = H[0]; if (!l || Math.hypot(l[0] - x, l[2] - zz) > 60) { H.length = 0; H.push([x, y, zz]); } else if (Math.hypot(l[0] - x, l[2] - zz) > (c.me && glow > .3 ? 1.5 : 1)) { H.unshift([x, y, zz]); if (H.length > TN - 1) H.pop(); }
      var a = c.me ? clamp(glow * 1.1 + (drift ? .55 : 0) + (on.down && c.v > 10 ? .4 : 0), 0, 1.3) : clamp(c.v / 60, 0, 1) * .7, w = c.me ? .022 + glow * .02 : .05; c.ta = damp(c.ta || 0, a, 6, h || .016); a = c.ta; var cr = 1.95 * a, cg = c.me ? (.18 + glow * .25) * a : .16 * a, cb = .14 * a; for (var i = 0; i < TN; i++) { var e = i ? H[Math.min(i - 1, H.length - 1)] : [x, y, zz], n = H[Math.min(i, H.length - 1)] || e, dx = n[0] - e[0], dz = n[2] - e[2], u = i / (TN - 1), f = Math.pow(1 - u, 1.6), o = ((r * TN + i) * 6), vx = e[0] - cam.position.x, vz = e[2] - cam.position.z, L = Math.hypot(vx, vz) || 1, W = w * (1 + u * .5); f *= clamp((Math.hypot(L, e[1] - cam.position.y) - 1.8) / 4, 0, 1); pa[o] = e[0] - vz / L * W; pa[o + 1] = e[1] - W * .5; pa[o + 2] = e[2] + vx / L * W; pa[o + 3] = e[0] + vz / L * W; pa[o + 4] = e[1] + W * .5; pa[o + 5] = e[2] - vx / L * W; if (i >= H.length) f = 0; for (var j = 0; j < 2; j++) { ca[o + j * 3] = cr * f; ca[o + j * 3 + 1] = cg * f; ca[o + j * 3 + 2] = cb * f; } } }); }); P.needsUpdate = C.needsUpdate = true; }

  /* Dezente, realistische Auspuffflammen ohne blauen Ring */
  function mkFire() { var g = new T.Group(), ms = [], u = { t: { value: 0 }, k: { value: 0 } }, geo = new T.ConeGeometry(1, 1, 10, 10, true); geo.translate(0, .5, 0); geo.rotateX(-PI / 2);
    [-.52, .52].forEach(function (x, i) { [[.13, .72, 0], [.07, .48, 1]].forEach(function (q) { var m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { t: u.t, k: u.k, c: { value: q[2] }, o: { value: i * 3.1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: "uniform float t,k,o;varying float z;void main(){vec3 p=position;z=-p.z;float w=sin(z*16.-t*65.+o)*.1+sin(z*7.-t*40.+o)*.12;p.xy*=1.+w*z*1.4;p.z*=.75+.25*k+.12*sin(t*82.+o);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}", fragmentShader: "uniform float t,k,c;varying float z;void main(){float f=pow(1.-clamp(z,0.,1.),1.4);vec3 a=mix(vec3(1.8,.62,.15),vec3(1.2,.85,.45),smoothstep(1.,.4,z));a=mix(a,vec3(2.4,2.5,2.9),c*(1.-z));gl_FragColor=vec4(a*f*k,1.);}" })); m.scale.set(q[0], q[0], q[1]); m.userData = { x: x, l: q[1], r: q[0] }; m.frustumCulled = false; m.renderOrder = 5; g.add(m); ms.push(m); }); });
    var hl = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: ND_AUTOS.soft(), color: 0xff8c38, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); hl.renderOrder = 2; g.add(hl); return { g: g, ms: ms, u: u, hl: hl }; }
  function burnFx(h) { var c = me, k = glow; fire.u.t.value = t; fire.u.k.value = Math.min(1.05, k * 1.15); fire.g.visible = phase !== "pick" && view !== 2; fire.g.position.copy(c.b.g.position); fire.g.quaternion.copy(c.b.g.quaternion); fire.ms.forEach(function (m) { m.visible = k > .04; m.position.set(m.userData.x, c.b.exY, c.b.back - .08); m.scale.set(m.userData.r * (1 + pulse * .35), m.userData.r * (1 + pulse * .35), m.userData.l * (1.25 * k + pulse * .7)); }); fire.hl.visible = k > .04; fire.hl.position.set(0, .07, c.b.back - 1.1); fire.hl.scale.set(3.8, 1, 5.2); fire.hl.material.opacity = k * (.24 + .06 * Math.sin(t * 50)); }
  function ignite(small) { glow = Math.max(glow, .35); pulse = small ? .25 : .55; shake = Math.max(shake, small ? .08 : .2); boom(small); var A = me.phi + me.beta; for (var i = 0; i < 8; i++) puff(sparks, me.x + Math.sin(A) * me.b.back, me.y + .36, me.z + Math.cos(A) * me.b.back, Math.sin(me.phi) * me.v * .65 + (Math.random() - .5) * 6, .8 + Math.random() * 2.4, Math.cos(me.phi) * me.v * .65 + (Math.random() - .5) * 6, .22, .05, .24 + Math.random() * .2, CO); }
  var CB = new T.Color(.85, .92, 1), CO = new T.Color(2.6, 1.25, .42), sprayCol = new T.Color(.74, .82, .9);

  function carBody(key, m) { var b = bodies[key] || (bodies[key] = ND_AUTOS.build(m)); return b; }
  function load(nr) { if (K && K.nr === nr) return; if (S) { me && S.remove(me.b.g); riv.forEach(function (r) { S.remove(r.b.g); }); K.free(); if (sunL.shadow.map) sunL.shadow.map.dispose(); }
    S = new T.Scene(); K = ND_TRACK(nr, R); LAPS = TR[nr].laps; S.add(K.group); S.environment = K.env; var w = K.w; S.fog = new T.Fog(w.fog[0], w.fog[1], w.fog[2]); S.add(new T.HemisphereLight(w.hemi[0], w.hemi[1], w.hemi[2])); sunL = new T.DirectionalLight(w.sunC, w.sunI); sunL.castShadow = false; sunL.shadow.mapSize.set(1024, 1024); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .05; var s = sunL.shadow.camera; s.left = s.bottom = -46; s.right = s.top = 46; s.near = 10; s.far = 320; S.add(sunL, sunL.target); S.add(mkFx());
    /* Scheinwerfer und Schatten unter den Autos */
    var pl = new T.PlaneGeometry(1, 1).rotateX(-PI / 2); blob = new T.InstancedMesh(pl, new T.MeshBasicMaterial({ map: ND_AUTOS.soft(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -300, color: 0, transparent: true, opacity: .62, depthWrite: false }), 8); blob.frustumCulled = false; blob.renderOrder = 2; S.add(blob); beams = null; if (w.night) { beams = new T.InstancedMesh(pl, new T.MeshBasicMaterial({ map: ND_AUTOS.soft(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -300, color: 0xdce8ff, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false }), 8); beams.frustumCulled = false; beams.renderOrder = 2; S.add(beams); }
    env2 = env2 || lightEnv(); trails = mkTrails(); S.add(trails.m); fire = mkFire(); S.add(fire.g); traf = mkTraffic();
    var par = 0; K.P.forEach(function (q) { par += K.dl / q.v; }); K.par = par; mapPts = null; }
  function resetProps() { if (!K || !K.props) return; K.props.forEach(function (p) { if (p.hit) { p.hit = false; p.resp = 0; K.showProp(p); } }); }
  function resetTraffic() { if (!traf) return; var n = traf.cars.length; traf.cars.forEach(function (c, i) { c.s = 210 + (i / n) * (K.len - 280); c.d = c.baseD; c.v = c.baseV; c.hit = 0; c.spin = 0; c.nm = 0; c.pen = 0; c.wreck = false; }); stepTraffic(0); }
  /* Garage: Welche Autos man hat, bestimmt allein die Lumina Station (core.js: ARC.owns, ARC.worn, ARC.wear, Artikel „c.…“).
     Im Spiel wird nichts freigeschaltet. Ohne Lerngalaxie (ohne-academy.js) sind zum Testen alle Autos offen. */
  var SHOP = typeof ARC.owns === "function" && typeof ARC.item === "function", carIdx = 0, flipped = false;
  var GAR = ND_AUTOS.GARAGE.filter(function (g) { return !g.key || !SHOP || ARC.item("c." + g.key); }).map(function (g) { var x = SHOP && g.key && ARC.item("c." + g.key); return { key: g.key, name: x ? x.title : g.name, info: g.info, cost: x ? x.cost : 0 }; });
  function worn() { if (SHOP) return ARC.worn().c || ""; try { return localStorage.getItem("nd-car") || ""; } catch (e) { return ""; } }
  function carOf(key) { for (var i = 0; i < GAR.length; i++) if (GAR[i].key === key) return i; return 0; }
  function isUnlocked(g) { return !g.key || !SHOP || ARC.owns("c." + g.key); }
  function chosenKey() { var g = GAR[carIdx]; return isUnlocked(g) ? g.key : GAR[carOf(worn())].key; }
  function chooseCar(d) { carIdx = (carIdx + d + GAR.length) % GAR.length; flipped = true; fx("click"); swapPreviewCar(); }
  /* gewähltes Auto merken: in der Lerngalaxie dort, wo auch die Lumina Station es sich merkt */
  function keepCar() { var k = GAR[carIdx].key; if (k === worn()) return; if (SHOP) ARC.wear("c", k); else try { localStorage.setItem("nd-car", k); } catch (e) {} }
  carIdx = carOf(worn());
  function swapPreviewCar() { if (!S || !me) return; var g = GAR[carIdx], old = me.b.g; S.remove(old); me.b = carBody("me" + g.key, ND_AUTOS.L[g.key] || ND_AUTOS.L[""]); S.add(me.b.g); clearSkid(); }

  function grid() { var key = phase === "pick" ? GAR[carIdx].key : chosenKey(); me = car(carBody("me" + key, ND_AUTOS.L[key] || ND_AUTOS.L[""]), 0); me.me = true; riv = ND_AUTOS.RIV.map(function (m, i) { return car(carBody("r" + i, m), i + 1); }); all = riv.concat(me);
    var ord = riv.slice(); ord.forEach(function (c, i) { put(c, -8 - i * 8, i % 2 ? 3.4 : -3.4); c.sk = [.98, .965, .95, .93, .91, .89, .87][i] + race * .006; }); put(me, -8 - 7 * 8, 3.4); all.forEach(function (c) { S.add(c.b.g); }); }
  function car(b, id) { return { b: b, id: id, s: 0, d: 0, v: 0, phi: 0, beta: 0, y: 0, vy: 0, st: 0, yaw: 0, latG: 0, brakeLoad: 0, gripKick: 0, x: 0, z: 0, i: 0, roll: 0, pit: 0, rv: 0, pv: 0, lane: 0, sp: 0, fin: 0, t: 0, bz: 0, sc: null, sci: 0, scs: 0, scd: 0, scLap: 0 }; }
  function put(c, s, d) { c.s = s; c.d = d; c.lane = d; c.sc = null; c.yaw = 0; c.latG = 0; c.brakeLoad = 0; c.gripKick = 0; var q = pos(s, d); c.x = q.x; c.z = q.z; c.y = q.y; c.phi = q.h; c.i = q.i; c.beta = 0; c.v = 0; c.vy = 0; c.fin = 0; c.roll = c.pit = c.rv = c.pv = 0; }
  /* Streckenmeter + Abstand → Weltpunkt */
  function pos(s, d) { var u = s / K.dl, i = Math.floor(u), f = u - i, a = K.P[((i % K.N) + K.N) % K.N], b = K.P[(((i + 1) % K.N) + K.N) % K.N], rx = lerp(a.r.x, b.r.x, f), rz = lerp(a.r.z, b.r.z, f), bk = lerp(a.bank, b.bank, f); return { x: lerp(a.p.x, b.p.x, f) + rx * d, y: lerp(a.p.y, b.p.y, f) - Math.tan(bk) * d + .05 * (1 - Math.min(1, Math.abs(d) / 7.6)), z: lerp(a.p.z, b.p.z, f) + rz * d, h: a.h + wrap(b.h - a.h) * f, i: ((i % K.N) + K.N) % K.N, k: lerp(a.k, b.k, f), bank: bk, rx: rx, rz: rz, sl: lerp(a.t.y, b.t.y, f), vp: a.v }; }
  function scPos(sc, s, d) { var u = clamp(s / sc.dl, 0, sc.N - .001), i = Math.floor(u), f = u - i, a = sc.P[i], b = sc.P[Math.min(sc.N, i + 1)], rx = lerp(a.r.x, b.r.x, f), rz = lerp(a.r.z, b.r.z, f); return { x: lerp(a.p.x, b.p.x, f) + rx * d, y: lerp(a.p.y, b.p.y, f) + .05, z: lerp(a.p.z, b.p.z, f) + rz * d, h: a.h + wrap(b.h - a.h) * f, i: i, k: 0, bank: 0, rx: rx, rz: rz, sl: lerp(a.t.y, b.t.y, f), n: a.n }; }
  /* Weltpunkt → Streckenmeter und Abstand (Suche in der Nähe des letzten Stützpunkts) */
  function track(c) { var N = K.N, b = 1e9, bi = c.i; for (var j = -8; j <= 10; j++) { var i = (c.i + j + N) % N, p = K.P[i].p, e = (p.x - c.x) * (p.x - c.x) + (p.z - c.z) * (p.z - c.z); if (e < b) { b = e; bi = i; } } var q = K.P[bi], dx = c.x - q.p.x, dz = c.z - q.p.z, tl = Math.hypot(q.t.x, q.t.z), al = (dx * q.t.x + dz * q.t.z) / tl, s = bi * K.dl + al, L = K.len, old = c.s; c.i = bi; c.d = dx * q.r.x + dz * q.r.z; var lap = Math.round((old - s) / L); c.s = s + lap * L; return c; }
  function trackSc(c) { var sc = c.sc, b = 1e9, bi = c.sci; for (var j = -6; j <= 8; j++) { var i = clamp(c.sci + j, 0, sc.N), p = sc.P[i].p, e = (p.x - c.x) * (p.x - c.x) + (p.z - c.z) * (p.z - c.z); if (e < b) { b = e; bi = i; } } var q = sc.P[bi], dx = c.x - q.p.x, dz = c.z - q.p.z, tl = Math.hypot(q.t.x, q.t.z) || 1, al = (dx * q.t.x + dz * q.t.z) / tl; c.sci = bi; c.scs = bi * sc.dl + al; c.scd = dx * q.r.x + dz * q.r.z; c.d = c.scd; c.s = c.scLap + lerp(sc.s0, sc.s1, clamp(c.scs / sc.len, 0, 1)); }

  /* ---------- Rennen ---------- */
  var phase = "pick", race = 0, pick = 0, time = 0, cnt = 0, t = 0, cpN = 0, tank = 0, boost = 0, charge = 0, drift = 0, all = [], say = "", sub = "", sayT = 0, place = 8, total = 0, passed = 0, wins = 0, res = null, shake = 0, mapPts = null, bestDrift = 0, loadT = 0, camP = new V3(), pkO = new V3(5, 2, 6), camL = new V3(), camH = 0, fov = 62, view = 0, won = 0, tick = 0, driftP = 0, wrong = 0, air = 0, lastRank = 8, kmh = 0, lastLap = 0, lapT = 0, bestLap = 0, stopT = 0;
  var shortcuts = 0, smashed = 0, propChain = 0, comboPts = 0, comboMult = 1, comboT = 0, bestCombo = 0, oncT = 0, draft = 0, draftT = 0, rev = .2, launchDone = false, kerb = false, debt = 0, mishaps = 0, minus = 0;
  function add(n) {
    if (debt > 0) { var p = Math.min(debt, n); debt -= p; n -= p; }
    total += n; I.add(n);
  }
  /* Minuspunkte für Unfälle mit dem normalen Verkehr. Reicht das Konto nicht, wird der Rest von den nächsten Punkten abgezogen; unter 0 geht es nie */
  function penalty(n, label) { if (phase !== "race") return; var p = Math.min(n, total); total -= p; I.add(-p); debt += n - p; mishaps++; minus += n; talk(label, "\u2212" + n + " Punkte", 1.7); }
  function talk(s, q, d) { say = s; sub = q || ""; sayT = d || 1.8; }
  function comboAdd(pts, multInc, label) { if (phase !== "race") return; comboPts += pts; comboMult = Math.min(8, comboMult + (multInc || 0)); comboT = 4.4; if (label) talk(label, "+" + pts + (comboMult > 1 ? "  ×" + comboMult : ""), 1.3); }
  function dropCombo() { if (comboPts > 0) { comboPts = 0; comboMult = 1; comboT = 0; } }
  function bankCombo(silent) { if (comboPts <= 0) return; var g = Math.round(comboPts * comboMult); add(g); bestCombo = Math.max(bestCombo, g); if (!silent && g > 0) { fx("combo"); talk("SERIE GESICHERT!", "+" + g, 1.35); } comboPts = 0; comboMult = 1; comboT = 0; }
  function reset() { phase = "pick"; race = 0; won = 0; total = 0; passed = 0; wins = 0; bestDrift = 0; shortcuts = 0; smashed = 0; bestCombo = 0; debt = 0; attract(); }
  function attract() { load(pick); if (me) all.forEach(function (c) { S.remove(c.b.g); }); grid(); all.forEach(function (c) { c.v = 40; c.s += 160; }); resetProps(); resetTraffic(); camH = 0; res = null; clearSkid(); }
  function clearSkid() { skid.last = {}; if (trails) trails.h = []; }
  function begin() {
    if (!isUnlocked(GAR[carIdx])) { fx("no"); talk("DIESES AUTO HAST DU NOCH NICHT", "Du kannst es in der Lumina Station holen.", 2.4); return; }
    keepCar();
    load(pick); all.forEach(function (c) { S.remove(c.b.g); }); phase = "race"; grid(); resetProps(); resetTraffic(); cnt = 3.4; time = 0; burn = glow = pulse = 0; dark = 1; cpN = 0; tank = .65; boost = 0; charge = 0; drift = 0; place = lastRank = 8; res = null; tick = 9; lapT = 0; bestLap = 0; sayT = 0; shake = 0; comboPts = 0; comboMult = 1; comboT = 0; propChain = 0; mishaps = minus = 0; oncT = 0; draft = 0; draftT = 0; rev = .2; launchDone = false; clearSkid(); snapCam(); fx("click"); }
  function choose(d) { pick = (pick + d + 5) % 5; fx("click"); loadT = .22; }
  function ex() { return K.par / 2 * Math.max(1.0, 1.2 - race * .035) + 1.6; }
  function rank() { var a = all.slice().sort(function (a, b) { return (b.fin || 0) - (a.fin || 0) || b.s - a.s; }); a.forEach(function (c, i) { c.pl = i + 1; }); return me.pl; }
  function finish() { bankCombo(true); me.fin = 1e6 - riv.filter(function (r) { return r.fin; }).length; var pl = 1 + riv.filter(function (r) { return r.fin; }).length; place = pl; bestLap = bestLap ? Math.min(bestLap, lapT) : lapT; var a = [3000, 2200, 1700, 1300, 1000, 700, 500, 300][pl - 1], b = Math.max(0, Math.round((K.par * LAPS * 1.45 - time) * 4) * 10); add(a + b); won++; if (pl === 1) wins++; phase = "done"; res = { pl: pl, a: a, b: b, t: 0, last: race >= 4, time: time, passed: passed, bestCombo: bestCombo, shortcuts: shortcuts, mishaps: mishaps, minus: minus }; endDrift(true); burn = 0; fx(pl <= 3 ? "win" : "check"); }
  function next() { if (!res || res.t < 1.2) return; if (res.last) return quit(); race++; pick = (pick + 1) % 5; begin(); }
  function quit() { if (!res || res.t < 1.2) return; phase = "end"; I.over(); }

  function step(h) {
    t += h; sayT -= h; dark = Math.max(0, dark - h * 1.6); pulse = Math.max(0, pulse - h * 2.1);
    glow = damp(glow, boost > 0 ? 1 : 0, boost > 0 ? 9 : 4.5, h);
    if (loadT > 0 && (loadT -= h) <= 0) attract(); if (loadT > 0) return;
    if (phase === "pick") { all.forEach(function (c) { ai(c, h, true); }); stepTraffic(h); collide(h); stepDebris(h); return camera(h); }
    if (phase === "race" && cnt > 0) {
      var o = Math.ceil(cnt - .4); cnt -= h; var n = Math.ceil(cnt - .4);
      if (n !== o && n >= 0 && n < 3) fx(n ? "count" : "go");
      /* Drehzahl beim Countdown für den Perfekten Start */
      var revving = touch ? (on.turbo || on.drift) : on.up;
      rev = damp(rev, revving ? 1.02 : .18, revving ? 2.8 : 2.3, h);
      stepTraffic(h * .4);
      if (cnt > .4) { place3d(h); return camera(h); }
      if (!launchDone) {
        launchDone = true;
        if (rev >= .60 && rev <= .90) { me.v = 8; boost = .9; tank = Math.min(1, tank + .16); comboAdd(200, 1, "PERFEKTER START!"); ignite(true); fx("launch"); }
        else if (rev >= .44 && rev <= .96) { me.v = 5; boost = .5; comboAdd(100, 0, "GUTER START!"); }
        else if (rev > .96) { talk("REIFEN DURCHGEDREHT!", "", 1.0); spinT = .9; }
      }
      if (cnt <= 0) cnt = 0;
    }
    if (phase === "race") {
      time += h; lapT += h;
      if (comboPts > 0) { comboT -= h; if (comboT <= 0) bankCombo(false); }
    }
    drive(h); stepTraffic(h); riv.forEach(function (c) { ai(c, h); }); collide(h); stepProps(h); stepDebris(h); if (res) { res.t += h; }
    if (phase === "race") { place = rank(); if (place < lastRank) { var g = lastRank - place; passed += g; tank = Math.min(1, tank + .1 * g); comboAdd(150 * g, 0, "PLATZ " + place); fx("near"); } lastRank = place; }
    camera(h); }

  function stepProps(h) {
    if (!K || !K.props) return;
    var props = K.props;
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      if (p.hit) {
        p.resp -= h;
        if (p.resp <= 0 && Math.hypot(me.x - p.x, me.z - p.z) > 42) { p.hit = false; K.showProp(p); }
        continue;
      }
      var dx = me.x - p.x, dz = me.z - p.z, rr = p.r + 1.55;
      if (dx * dx + dz * dz < rr * rr && Math.abs(me.y - p.y) < 3.2) {
        p.hit = true; p.resp = 22; K.hideProp(p); smashed++; propChain++;
        var vx = Math.sin(me.phi) * me.v * .75, vz = Math.cos(me.phi) * me.v * .75;
        burstDebris(p.x, p.y + .55, p.z, vx, 3.2, vz, p.c, 6, p.y);
        for (var j = 0; j < 5; j++) puff(sparks, p.x, p.y + .5, p.z, vx + (Math.random() - .5) * 8, 2 + Math.random() * 3.5, vz + (Math.random() - .5) * 8, .25, .07, .3, CO);
        fx("smash"); shake = Math.max(shake, .08);
        if (phase === "race") {
          tank = Math.min(1, tank + .055);
          comboAdd(80, propChain % 3 === 0 ? 1 : 0, propChain % 3 === 0 ? "ZERTRÜMMERT!" : "");
        }
      }
    }
  }

  function ctl() { if (phase === "race" && cnt <= .4) return on; if (phase === "done" || phase === "out" || phase === "end") return {}; return {}; }
  /* eigenes Auto – griffige, nachvollziehbare Steuerung im Stil von NFS Underground */
  function drive(h) { var c = me, u = ctl(), auto = touch, st = clamp((u.right ? 1 : 0) - (u.left ? 1 : 0) + (u.sx || 0), -1, 1), gas = phase === "race" && cnt <= .4 && (auto ? !u.down : u.up), br = u.down, hb = u.drift, v = c.v, q = c.sc ? scPos(c.sc, c.scs, c.scd) : pos(c.s, c.d), off = c.sc ? Math.abs(c.scd) > c.sc.HW + .5 : Math.abs(c.d) > 8.7; kerb = !c.sc && Math.abs(c.d) > 7 && air < .05;
    if (u.turbo && phase === "race" && cnt <= .4 && tank > (burn ? 0 : .08)) { if (!burn) ignite(); burn = 1; tank = Math.max(0, tank - h * .28); boost = Math.max(boost, .1); } else burn = 0;
    if (phase === "done") { gas = v < 34; var e = wrap(c.phi - pos(c.s + 14, 0).h); st = clamp(e * 3 + (-c.d) * .05, -1, 1); }
    /* Windschatten hinter einem Gegner prüfen */
    var inDraft = false;
    if (phase === "race" && !c.sc && v > 24) {
      for (var ri = 0; ri < riv.length; ri++) {
        var r = riv[ri], ds = r.s - c.s;
        if (ds > 4.5 && ds < 34 && Math.abs(r.d - c.d) < 2.3) { inDraft = true; break; }
      }
    }
    draft = damp(draft, inDraft ? 1 : 0, inDraft ? 3.5 : 5, h);
    if (inDraft) { tank = Math.min(1, tank + h * .085); draftT += h; if (draftT > 1.2) { draftT = 0; comboAdd(100, 0); } } else draftT = Math.max(0, draftT - h);

    /* Gewichtiges, griffiges Einlenken & spürbare Gewichtsverlagerung */
    c.st = damp(c.st, st, (st === 0 ? 13 : st * c.st < 0 ? 15 : 9.8) * (1 - .25 * Math.min(1, v / VT)), h); /* bei hohem Tempo lenkt es ruhiger ein */
    c.brakeLoad = damp(c.brakeLoad || 0, br && v > 12 ? 1 : 0, 8, h);
    if (c.gripKick > 0) c.gripKick = Math.max(0, c.gripKick - h * 2.5);
    var pull = trans(h, gas || boost > 0), top = ((boost > 0 ? VT : VMAX) + draft * 7.5) * (off ? .64 : 1), acc = 0; if (boost > 0) boost -= h;
    if (gas || boost > 0) acc = ((boost > 0 ? 34 : 19.2) * pull + draft * 5.5) * Math.max(0, 1 - Math.pow(v / top, 2.2)); if (v > top) acc = -(v - top) * 1.15 - 3; else if (!gas && boost <= 0) acc = -2.4 - v * v * .0009 - eng / 7600 * 2.2; /* Luftwiderstand und Motorbremse */ if (br) acc = -(17 + 14 * c.brakeLoad + v * .02); acc -= q.sl * 12.5; if (air > .05) acc = 0;
    /* Drift einleiten: Drift-Taste + Lenken ODER spürbares Anbremsen beim Einlenken */
    if (!drift && v > 16 && air < .05 && Math.abs(c.st) > .24 && (hb || (br || c.brakeLoad > .35) && v > 21 && Math.abs(c.st) > .52)) { drift = Math.sign(c.st); charge = 0; driftP = 0; }
    if (drift) {
      /* Gewichtiger Drift: Heck schwingt progressiv aus, trägt Schwung durch den Scheitelpunkt */
      var into = c.st * drift, tgt = drift * clamp(.36 + .34 * into, .06, .72);
      var lat = 31.5 * (.58 + .46 * into) * (off ? .72 : 1) * (1 + c.brakeLoad * .12);
      c.beta = damp(c.beta, -tgt, 3.6, h);
      var tgtYaw = drift * lat / Math.max(v, 14.5);
      c.yaw = damp(c.yaw || 0, tgtYaw, 5.2, h);
      c.phi -= c.yaw * h;
      acc -= 2.1 + Math.abs(c.beta) * 7.2; if (boost > 0) acc += 6.5;
      charge += h * Math.abs(c.beta) * 1.9; driftP += v * Math.abs(c.beta) * h * 2.4; tank = Math.min(1, tank + h * .14);
      if (v < 13 || (!hb && !br && Math.abs(c.st) < .2) || (into < -.55 && Math.abs(c.beta) < .24) || (!hb && !br && charge > .22 && into < .06)) endDrift(true);
    } else {
      /* Reifen können nicht alles zugleich: Beim Bremsen und unter Boost schiebt das Auto etwas nach außen, ohne Gas zieht es enger in die Kurve */
      var gr = (off ? 18 : 30.8) * (1 - .17 * c.brakeLoad) * (boost > 0 ? .95 : gas ? 1 : 1.05), spStab = 1 - clamp((v - 54) / 78, 0, .2), tgtYaw2 = c.st * Math.min(v / 7.4, gr / Math.max(v, 6)) * spStab * (air > .05 ? .22 : 1);
      c.yaw = damp(c.yaw || 0, tgtYaw2, 9.2, h);
      c.phi -= c.yaw * h;
      /* Beim Auslauf eines Drifts schwingt das Heck weich und spürbar wieder ein */
      c.beta = damp(c.beta, -c.st * Math.min(.06, v * .0013), c.gripKick > 0 ? 5.2 : 8.5, h);
      if (v > 30) acc -= Math.abs(c.yaw) * 3.8;
    }
    c.latG = damp(c.latG || 0, clamp(c.yaw * Math.min(v, 52) * .045 + (drift ? drift * .45 : 0), -1.35, 1.35), 6.2, h);
    c.v = Math.max(0, v + acc * h); c.acc = acc; move(c, h); if (off && v > 12 && Math.random() < h * 40 && air < .05) dust(c, false);
    /* Rutschspuren, Rauch und feine Gischt auf nasser Straße */
    var sl = drift ? 1 : br && v > 14 && phase === "race" ? .8 : phase === "race" && cnt > 0 && gas ? .9 : 0; wheelsFx(c, air > .05 ? 0 : sl, h);
    if (air < .05 && c.v > 22) sprayFx(c, h, 1);
    /* Gegenverkehr-Bonus auf der linken Spur (außer Autobahn) */
    if (phase === "race" && !c.sc && K.nr !== 2 && c.d < -1.4 && c.v > 28) {
      tank = Math.min(1, tank + h * .08); oncT += h;
      if (oncT > 1.2) { oncT = 0; comboAdd(70, 0, "GEGENVERKEHR"); }
    } else oncT = Math.max(0, oncT - h);

    /* Runden und Checkpoints */
    if (phase === "race") { var half = K.len / 2, k = Math.floor(c.s / half); if (k > cpN) { cpN = k; if (k >= LAPS * 2) return finish(); fx("check"); if (k % 2 === 0) { var l = lapT; bestLap = bestLap ? Math.min(bestLap, l) : l; lastLap = l; lapT = 0; talk(k / 2 === LAPS - 1 ? "LETZTE RUNDE" : "RUNDE " + (k / 2 + 1), clock(l), 2.2); } add(250); }
      var fw = Math.cos(wrap(c.phi - q.h)); wrong = fw < -.2 && c.v > 5 ? wrong + h : 0; if (c.v < 3 && gas) stopT += h; else stopT = 0; if (wrong > 2.5 || stopT > 2.5) rescue(); } }
  function rescue() { me.sc = null; var q = pos(me.s, 0); me.x = q.x; me.z = q.z; me.phi = q.h; me.beta = 0; me.yaw = 0; me.v = 18; me.d = 0; drift = 0; wrong = stopT = 0; snapCam(); }
  function endDrift(ok) { if (!drift) return; drift = 0; me.gripKick = 1; if (ok && charge > .42 && phase === "race") { var p = Math.round(driftP / 10) * 10, b = clamp(charge * .44, .32, 1.35); bestDrift = Math.max(bestDrift, p); boost = Math.max(boost, b); tank = Math.min(1, tank + .07 + charge * .055); comboAdd(p, charge > 1.1 ? 1 : 0, charge > 2 ? "MEGA-DRIFT" : charge > 1.1 ? "STARKER DRIFT" : "DRIFT"); ignite(charge < 1.5); } charge = 0; }
  /* bewegen, Abkürzungen, Boden, Leitplanke (kein Kaputtgehen) */
  function move(c, h) {
    c.x += Math.sin(c.phi) * c.v * h; c.z += Math.cos(c.phi) * c.v * h;
    if (c.sc) {
      var sc = c.sc; trackSc(c);
      var limSc = sc.WALL - 1.05 - Math.abs(Math.sin(c.beta)) * .6;
      if (Math.abs(c.scd) > limSc) {
        var qs0 = scPos(sc, c.scs, 0), s = Math.sign(c.scd), a = wrap(c.phi - qs0.h), out = -Math.sin(a) * s, over = Math.abs(c.scd) - limSc;
        c.x -= qs0.rx * over * s; c.z -= qs0.rz * over * s; c.scd = limSc * s; c.d = c.scd;
        if (out > 0) { var hit = out * c.v; c.v *= Math.max(.42, 1 - out * out * .7 - out * .08); c.phi = qs0.h + (Math.cos(a) < 0 ? PI : 0) + s * .035; if (hit > 5) { shake = Math.min(.55, hit * .025); clash(hit); drift = 0; charge = 0; c.beta *= .3; } else scrape(c.v / 60); for (var j = 0; j < Math.min(7, 1 + hit * .45); j++) puff(sparks, c.x + qs0.rx * s, c.y + .5, c.z + qs0.rz * s, Math.sin(c.phi) * c.v * .6 + (Math.random() - .5) * 7, 2 + Math.random() * 3.5, Math.cos(c.phi) * c.v * .6 + (Math.random() - .5) * 7, .26, .08, .32); }
      }
      if (c.scs >= sc.len - 2.5) {
        c.sc = null; c.i = sc.i1; track(c); shortcuts++;
        if (phase === "race") { tank = Math.min(1, tank + .2); comboAdd(350, 1, "ABKÜRZUNG! " + sc.name); fx("check"); }
      } else if (c.scs < -2) {
        c.sc = null; c.i = sc.i0; track(c);
      }
    } else {
      track(c);
      /* Abkürzungs-Eingang prüfen */
      var openCut = null;
      if (c.me && phase === "race" && K.cuts) {
        var sMod = ((c.s % K.len) + K.len) % K.len;
        for (var ci = 0; ci < K.cuts.length; ci++) {
          var cc = K.cuts[ci];
          if (sMod >= cc.s0 - 6 && sMod <= cc.s0 + 26 && Math.sign(c.d) === cc.side) { openCut = cc; break; }
        }
      }
      if (openCut && c.d * openCut.side > K.HW + 1.1) {
        c.sc = openCut; c.sci = 2; c.scs = 6; c.scLap = Math.floor(c.s / K.len) * K.len; trackSc(c);
        talk(openCut.name, "ABKÜRZUNG!", 1.1); fx("near");
      } else {
        var lim = (openCut ? K.WALL + 6 : K.WALL - 1.05 - Math.abs(Math.sin(c.beta)) * .7);
        if (Math.abs(c.d) > lim) {
          var q0 = pos(c.s, 0), s = Math.sign(c.d), a = wrap(c.phi - q0.h), out = -Math.sin(a) * s, over = Math.abs(c.d) - lim;
          c.x -= q0.rx * over * s; c.z -= q0.rz * over * s; c.d = lim * s;
          if (out > 0) {
            var hit = out * c.v;
            c.v *= Math.max(.38, 1 - out * out * .72 - out * .09); c.phi = q0.h + (Math.cos(a) < 0 ? PI : 0) + s * .035;
            if (c.me) {
              if (hit > 16) dropCombo();
              if (hit > 5) { shake = Math.min(.65, hit * .03); clash(hit); drift = 0; charge = 0; c.beta *= .3; }
              else scrape(c.v / 60);
              for (var j = 0; j < Math.min(8, 1 + hit * .5); j++) puff(sparks, c.x + q0.rx * s, c.y + .5 + Math.random() * .4, c.z + q0.rz * s, Math.sin(c.phi) * c.v * .6 + (Math.random() - .5) * 8, 2 + Math.random() * 4, Math.cos(c.phi) * c.v * .6 + (Math.random() - .5) * 8, .28, .09, .3 + Math.random() * .3);
            }
          }
        }
      }
    }
    var q = c.sc ? scPos(c.sc, c.scs, c.scd) : pos(c.s, c.d), g = q.y;
    if (c.me) { var ny = c.y + c.vy * h; c.vy -= 24 * h; if (ny <= g + .005) { if (air > .28) { shake = Math.min(.48, air * .68); fx("land"); c.pv += Math.min(.5, air * .7); dust(c, true); if (phase === "race" && air > .34) { tank = Math.min(1, tank + .12); comboAdd(180, 1, "SPRUNG!"); } } c.vy = clamp((g - c.y) / h, -16, 16); c.y = g; air = 0; } else { c.y = ny; if (ny - g > .08) air += h; else air = 0; } } else c.y = g;
    c.q = q;
  }
  function dust(c, big) { var W = K.w, col = new T.Color(W.snow ? 0xffffff : W.space ? 0x9a8aff : W.night ? 0x8888a0 : K.nr === 2 ? 0xd8a070 : 0xc8bc98); for (var j = 0; j < (big ? 8 : 1); j++) puff(smoke, c.x - Math.sin(c.phi) * 1.4 + (Math.random() - .5) * 1.8, c.y + .25, c.z - Math.cos(c.phi) * 1.4 + (Math.random() - .5) * 1.8, Math.sin(c.phi) * c.v * .25, 1.3, Math.cos(c.phi) * c.v * .25, .7, 3, .7, col); }
  /* Feine Gischt / Sprühwasser hinter den Hinterrädern auf nasser Straße */
  function sprayFx(c, h, rate) { var sp = clamp((c.v - 20) / 50, 0, 1); if (Math.random() > h * 26 * sp * rate) return; var A = c.phi + c.beta, sx = Math.sin(A), cz = Math.cos(A), rx = -cz, rz = sx, sd = Math.random() < .5 ? -1 : 1; var x = c.x - sx * 1.9 + rx * .76 * sd, z = c.z - cz * 1.9 + rz * .76 * sd; puff(smoke, x, c.y + .22, z, sx * c.v * .22 + (Math.random() - .5) * 1.2, .7 + sp * 1.1, cz * c.v * .22 + (Math.random() - .5) * 1.2, .35 + sp * .3, 1.4 + sp * 1.2, .36 + sp * .18, sprayCol); }
  var white = new T.Color(1, 1, 1), gray = new T.Color(.34, .36, .4);
  function wheelsFx(c, a, h) { var A = c.phi + c.beta, sx = Math.sin(A), cz = Math.cos(A), rx = -cz, rz = sx; [-1, 1].forEach(function (k) { var x = c.x - sx * 1.32 + rx * .84 * k, z = c.z - cz * 1.32 + rz * .84 * k, y = c.y + .045 - (c.q ? Math.tan(c.q.bank) * .84 * k * Math.cos(c.beta) - c.q.sl * -1.32 : 0); skidMark(c.id + "_" + k, x, y, z, rx, rz, a); if (a > .3 && Math.random() < h * (c.me ? 42 : 14)) puff(smoke, x, y + .2, z, Math.sin(c.phi) * c.v * .18 + (Math.random() - .5), 1 + Math.random(), Math.cos(c.phi) * c.v * .18 + (Math.random() - .5), .6, 2.8 + Math.random() * 1.4, .75, gray); }); }

  /* Gegner folgen der Ideallinie und weichen dem Verkehr aus */
  function ai(c, h, demo) {
    var q = pos(c.s + 4, 0), a = pos(c.s + 26 + c.v * .5, 0), gap = demo ? 0 : c.s - me.s, rb = demo ? 1 : gap > 25 ? clamp(1 - (gap - 25) * .0012, .85, 1) : clamp(1 - gap * .0006, 1, 1.06), vt = q.vp * (c.sk || .9) * rb; if (phase === "race" && cnt > .4) vt = 0; if (c.fin) vt = Math.min(vt, 36); var acc = c.v < vt ? 15.2 * Math.max(.12, 1 - Math.pow(c.v / 68, 2)) : -24; c.v = Math.max(0, c.v + clamp((vt - c.v) * 4, -24, acc > 0 ? acc : 0) * h); c.acc = c.v > vt + 1 ? -20 : 5;
    var line = clamp(a.k * 420, -4.6, 4.6), tgt = clamp(line + c.lane * .45, -5.8, 5.8);
    all.forEach(function (o) { if (o === c || o.sc) return; var e = o.s - c.s; if (e > 0 && e < 9 + Math.max(0, c.v - o.v) * 1.1 && Math.abs(o.d - c.d) < 2.5) tgt = o.d + (o.d > 0 && c.d < o.d + 1 || o.d > 3 ? -3.1 : 3.1); });
    if (traf) { var L = K.len, cs = ((c.s % L) + L) % L; for (var ti = 0; ti < traf.cars.length; ti++) { var tr = traf.cars[ti]; var ds = tr.s - cs; if (ds < -L * .5) ds += L; else if (ds > L * .5) ds -= L; if (ds > 2 && ds < 34 && Math.abs(tr.d - c.d) < 2.9) tgt = tr.d > 0 ? tr.d - 3.6 : tr.d + 3.6; } }
    tgt = clamp(tgt, -6.2, 6.2);
    var dv = clamp((tgt - c.d) * 1.6, -5.8, 5.8) * Math.min(1, c.v / 14); c.lv = damp(c.lv || 0, dv, 3.6, h); c.d = clamp(c.d + c.lv * h, -K.WALL + 1.2, K.WALL - 1.2);
    c.s += c.v * h / Math.max(.6, 1 - q.k * c.d * -1 * -1); var p = pos(c.s, c.d); c.x = p.x; c.z = p.z; c.y = p.y; c.i = p.i; c.q = p; c.st = clamp(p.k * 40, -1, 1); c.phi = p.h - Math.atan2(c.lv, Math.max(8, c.v)); var sh = Math.abs(p.k) > .012 && c.v > 24 ? -Math.sign(p.k) * Math.min(.34, (Math.abs(p.k) - .008) * 17) : 0; c.beta = damp(c.beta, sh, 3, h);
    if (Math.abs(c.beta) > .13 && Math.abs(gap) < 70) wheelsFx(c, .7, h); else skid.last[c.id + "_1"] = skid.last[c.id + "_-1"] = null;
    if (c.v > 24 && Math.abs(gap) < 60) sprayFx(c, h, .45);
    if (!demo && !c.fin && c.s > K.len * LAPS) c.fin = 1e6 - riv.filter(function (r) { return r.fin; }).length - (me.fin ? 1 : 0);
  }
  function collide(h) {
    /* Kollisionen zwischen Rennautos (faires Abprallen ohne Takedowns) */
    for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
      var a = all[i], b = all[j]; if (a.sc || b.sc) continue;
      var ds = a.s - b.s, dd = a.d - b.d; if (Math.abs(ds) > 4.2 || Math.abs(dd) > 1.98) continue;
      var ol = 1.98 - Math.abs(dd), os = 4.2 - Math.abs(ds), meIn = a.me || b.me;
      if (os < ol * 1.4) {
        var f = ds > 0 ? a : b, r = ds > 0 ? b : a, dvv = r.v - f.v;
        if (dvv > 0) {
          var m = (r.v + f.v) / 2; r.v = m - dvv * .16; f.v = m + dvv * .24;
          if (meIn && dvv > 3) { shake = Math.max(shake, Math.min(.42, dvv * .03)); clash(dvv * 1.4); }
        }
        shove(f, os * .5, 0); shove(r, -os * .5, 0);
      } else {
        var s = Math.sign(dd) || 1;
        shove(a, 0, s * ol * (a.me ? .4 : .6)); shove(b, 0, -s * ol * (b.me ? .4 : .6));
        if (a.lv != null) a.lv = s * 2.4; if (b.lv != null) b.lv = -s * 2.4;
        if (meIn) { if (ol > .12) clash(6); scrape(.7); } if (meIn && Math.random() < .32) { var q = pos((a.s + b.s) / 2, (a.d + b.d) / 2); for (var n = 0; n < 4; n++) puff(sparks, q.x, q.y + .5, q.z, (Math.random() - .5) * 8 + Math.sin(me.phi) * me.v * .6, 2.5 * Math.random(), (Math.random() - .5) * 8 + Math.cos(me.phi) * me.v * .6, .24, .07, .3); }
      }
    }
    /* Verkehr: Knapp vorbei + realistisches Abprallen (kein Kaputtgehen) */
    if (!traf) return;
    var cars = traf.cars, L = K.len;
    if (!me.sc && phase === "race") {
      var ms = ((me.s % L) + L) % L;
      for (var ti = 0; ti < cars.length; ti++) {
        var tr = cars[ti]; if (tr.hit > 0) continue;
        var ds = tr.s - ms; if (ds < -L * .5) ds += L; else if (ds > L * .5) ds -= L;
        var ad = Math.abs(me.d - tr.d), as = Math.abs(ds);
        if (as < 4.3 && ad < 1.92) {
          var olT = 1.92 - ad, osT = 4.3 - as, sT = Math.sign(me.d - tr.d) || (me.d >= 0 ? -1 : 1);
          if (osT < olT * 1.45) {
            /* Frontal- oder Auffahrrampler: kräftig bremsen & vorbeischieben, Spielfluss bleibt! */
            var rel = Math.abs(me.v - tr.dir * tr.v), heavy = rel > 36, mine = ds > 0 || me.v > tr.v;
            me.v = Math.max(12, me.v * .54); shove(me, -Math.sign(ds || 1) * osT * .6, sT * 1.8);
            tr.hit = heavy ? 7 : 1.2; tr.wreck = heavy; tr.sr = -sT * (heavy ? 5.5 : 5); tr.spin = sT * .35; tr.vs = heavy ? clamp(me.v * .8, 8, 30) : tr.v * .4 * tr.dir; tr.side = -sT * 6.9;
            shake = Math.max(shake, heavy ? .8 : .55); clash(rel, heavy ? "wreck" : "crash"); dropCombo(); if (mine) penalty(heavy ? 500 : 250, heavy ? "AUTO KAPUTT GEFAHREN" : "VERKEHR GERAMMT");
            burstDebris(me.x, me.y + .6, me.z, Math.sin(me.phi) * me.v * .4, 3, Math.cos(me.phi) * me.v * .4, 0xd0d4da, 5, me.y);
            for (var n = 0; n < 10; n++) puff(sparks, me.x, me.y + .5, me.z, (Math.random() - .5) * 11, 2 + Math.random() * 4, (Math.random() - .5) * 11, .3, .08, .35, CO);
          } else {
            shove(me, 0, sT * olT * 1.15); me.v *= .86;
            shake = Math.max(shake, .28); clash(9); scrape(.8); tr.nm = Math.max(tr.nm, 2);
            if (!(tr.pen > 0)) { tr.pen = 2; penalty(100, "VERKEHR GESTREIFT"); }
            for (var n = 0; n < 5; n++) puff(sparks, me.x, me.y + .5, me.z, (Math.random() - .5) * 9, 2 + Math.random() * 3, (Math.random() - .5) * 9, .26, .07, .3);
          }
        } else if (tr.nm <= 0 && as < 5.6 && ad < 3.65 && me.v > 22) {
          tr.nm = 2.0; tank = Math.min(1, tank + .13);
          comboAdd(150, 1, "KNAPP VORBEI!");
          fx("near");
        }
      }
    }
    /* Gegner weichen Verkehr beim Streifen sauber aus */
    for (var ri = 0; ri < riv.length; ri++) {
      var r = riv[ri];
      var rs = ((r.s % L) + L) % L;
      for (var ti = 0; ti < cars.length; ti++) {
        var tr = cars[ti]; if (tr.hit > 0) continue;
        var ds = tr.s - rs; if (ds < -L * .5) ds += L; else if (ds > L * .5) ds -= L;
        if (Math.abs(ds) < 4.1 && Math.abs(r.d - tr.d) < 1.85) {
          r.v *= .65; r.d = clamp(r.d + (r.d > tr.d ? 2.2 : -2.2), -K.WALL + 1.3, K.WALL - 1.3);
        }
      }
    }
  }
  function shove(c, s, d) { if (c.me) { var q = pos(c.s, 0); c.x += Math.sin(q.h) * s + q.rx * d; c.z += Math.cos(q.h) * s + q.rz * d; track(c); } else { c.s += s; c.d = clamp(c.d + d, -K.WALL + 1.2, K.WALL - 1.2); } }

  /* ---------- Autos aufstellen ---------- */
  var F = new V3(), U = new V3(), X = new V3(), _r = new T.Matrix4();
  function place3d(h) { all.forEach(function (c, i) { var q = c.q || pos(c.s, c.d), A = c.phi + c.beta, P = c.sc ? c.sc.P[q.i] : K.P[q.i], g = c.b.g; U.copy(P.n); if (c.me && air > .05) U.lerp(_p.set(0, 1, 0), .5).normalize(); F.set(Math.sin(A), 0, Math.cos(A)); F.addScaledVector(U, -F.dot(U)).normalize(); X.crossVectors(U, F).normalize(); _r.makeBasis(X, U, F); g.quaternion.setFromRotationMatrix(_r);
      /* Spürbare Karosserieneigung (Seitenneigung & Brems-Einnicken) */
      var lat = c.me ? (c.latG || 0) : c.st * .8; var hh = Math.min(h, .03); c.rv += ((lat * .082 - c.roll) * 92 - c.rv * 11.5) * hh; if (c.me && kerb && c.v > 8) c.rv += (Math.random() - .5) * Math.min(c.v, 50) * .011; c.roll += c.rv * hh; /* Federung: schwingt kurz nach */
      var dive = c.me ? clamp(-(c.acc || 0) * .0028, -.045, .068) : clamp(-(c.acc || 0) * .0022, -.035, .055);
      c.pv += ((dive - c.pit) * 105 - c.pv * 12) * hh; if (c.me && kerb && c.v > 8) c.pv += (Math.random() - .5) * Math.min(c.v, 50) * .006; c.pit += c.pv * hh; _q.setFromAxisAngle(_p.set(0, 0, 1), c.roll); g.quaternion.multiply(_q); _q.setFromAxisAngle(_p.set(1, 0, 0), c.pit); g.quaternion.multiply(_q); g.position.set(c.x, c.y + (c.b.wheels[0].userData.hover ? .08 + Math.sin(t * 3 + i) * .03 : 0), c.z);
      c.bz += c.v * h / c.b.r; c.b.wheels.forEach(function (w, j) { if (w.userData.hover) return; w.userData.w.rotation.x = c.bz % (PI * 2); if (j < 2) w.rotation.y = damp(w.rotation.y, c.me && drift ? c.beta * -.8 * -1 - c.st * .2 : -c.st * .34, 12, h); });
      var bk = c.me ? (on.down || on.drift && drift) : (c.acc || 0) < -8; c.b.brake.color.setRGB(bk ? 6 : 1.9, bk ? .5 : .06, bk ? .4 : .09); shine(c); if (c.b.blue.length) c.b.blue.forEach(function (m, k) { m.color.setHex((Math.floor(t * 6) + k) % 2 ? (k ? 0xff3048 : 0x2a6cff) : 0x20243a); });
      _q.copy(g.quaternion); blob.setMatrixAt(i, _m.compose(_p.set(c.x, q.y + .06, c.z).addScaledVector(U, .01), _q, _s.set(3, 1, 6.1))); if (beams) beams.setMatrixAt(i, _m.compose(_p.set(c.x, q.y + .1, c.z).addScaledVector(F, 10.5), _q, _s.set(8.5, 1, 20))); });
    blob.instanceMatrix.needsUpdate = true; if (beams) beams.instanceMatrix.needsUpdate = true; burnFx(h > .5 ? .016 : h); trail(h > .5 ? .016 : h);
    var s = K.w.sun; sunL.target.position.set(me.x + Math.sin(me.phi) * 18, me.y, me.z + Math.cos(me.phi) * 18); if (phase === "pick") sunL.target.position.copy(camL); sunL.position.copy(sunL.target.position).add(_p.set(s[0], s[1], s[2]).multiplyScalar(150)); }

  /* ---------- Kamera ---------- */
  function snapCam() { camH = me.phi; camera(1); camP.copy(cam.position); }
  function camera(h) { place3d(h); var port = innerHeight > innerWidth;
    if (phase === "pick") { var c = me || riv[0], q = pos(c.s + (port ? 6.6 : 7.8) + 2.4 * Math.sin(t * .26), clamp(c.d + (Math.sin(t * .33) > 0 ? 1 : -1) * (4.6 + 1.6 * Math.abs(Math.sin(t * .33))), -10, 10)), kk = h > .5 ? 99 : 2.6;
      /* Abstand zum Auto weich nachführen, damit es immer ganz im Bild bleibt */
      pkO.set(damp(pkO.x, q.x - c.x, kk, h), damp(pkO.y, Math.max(q.y, c.y) - c.y + 2 + Math.sin(t * .4) * .35, kk, h), damp(pkO.z, q.z - c.z, kk, h)); cam.position.set(c.x + pkO.x, c.y + pkO.y, c.z + pkO.z); camL.set(c.x, c.y + .75, c.z); cam.up.set(0, 1, 0); cam.lookAt(camL); cam.fov = port ? 60 : 43; riv.forEach(function (o) { o.b.g.visible = Math.abs(o.s - c.s) > 17; }); if (port || !I || I.mode !== "play") plain(); else { var pw = 600 * innerWidth / innerHeight, pq = pickPos(pw, 600), fx0 = (pq.x - pq.bw / 2 - 60) / 2 / pw; cam.setViewOffset(innerWidth, innerHeight, (.5 - fx0) * innerWidth, -innerHeight * .03, innerWidth, innerHeight); } cam.updateProjectionMatrix(); }
    else { plain(); c = me; for (var ri = 0; ri < riv.length; ri++) riv[ri].b.g.visible = true; var tgt = c.phi + c.beta * .34; if (res) tgt += Math.min(2.6, res.t * .7); camH += wrap(tgt - camH) * (1 - Math.exp(-(drift ? 4.8 : 7.6) * h)); var k = c.v / VMAX, dist = (view === 1 ? 4.3 : 5.5) + k * .65 + glow * 1.1 + (port ? 1.6 : 0), hg = (view === 1 ? 1.5 : 1.95) - glow * .2 + (port ? .9 : 0), sx = Math.sin(camH), cz = Math.cos(camH), b = c.q || pos(c.s, c.d), sl = b.sl * 1;
      camP.x = c.x - sx * dist; camP.z = c.z - cz * dist; var gy = c.sc ? c.y : track2(camP.x, camP.z, c.i); camP.y = h > .5 ? c.y + hg : damp(camP.y, Math.max(c.y + hg - sl * dist * .55, gy + 1.1), 11, h); if (view === 2) { var A = c.phi + c.beta * .85; camP.set(c.x + Math.sin(A) * .75, c.y + 1.12, c.z + Math.cos(A) * .75); }
      shake = Math.max(0, shake - h * 1.6); var j = shake * .48 + (Math.abs(c.d) > 8.7 && !c.sc ? .03 : 0) * k + glow * .025; cam.position.set(camP.x + (Math.random() - .5) * j, camP.y + (Math.random() - .5) * j, camP.z + (Math.random() - .5) * j); var la = view === 2 ? 20 : 7 + k * 4.2, A2 = view === 2 ? c.phi + c.beta * .85 : camH; camL.set(c.x + Math.sin(A2) * la, c.y + (port ? .2 : .9) + sl * la, c.z + Math.cos(A2) * la); if (res) camL.set(c.x, c.y + .7, c.z); var rl = clamp(b.bank * .5 * Math.cos(wrap(camH - b.h)) + (c.latG || 0) * .045, -.22, .22); cam.up.set(-Math.cos(camH) * Math.sin(rl), Math.cos(rl), Math.sin(camH) * Math.sin(rl)); cam.lookAt(camL); fov = damp(fov, (port ? 76 : 58) + k * 11 + glow * 13 + draft * 3.5, 6.5, h); cam.fov = fov; cam.updateProjectionMatrix(); c.b.g.visible = view !== 2; }
    pools(h); if (K.w.snow) snow(h); K.tick(t, cam); engine(h); }
  function plain() { if (cam.view && cam.view.enabled) cam.clearViewOffset(); }
  function track2(x, z, i) { var b = 1e9, y = 0; for (var j = -8; j <= 4; j++) { var q = K.P[(i + j + K.N) % K.N], e = (q.p.x - x) * (q.p.x - x) + (q.p.z - z) * (q.p.z - z); if (e < b) { b = e; y = q.p.y - Math.tan(q.bank) * ((x - q.p.x) * q.r.x + (z - q.p.z) * q.r.z); } } return y; }
  /* Schneefall rund um die Kamera */
  function snow(h) { var s = K.snowP; if (!s) { var P = new Float32Array(700 * 3); for (var i = 0; i < P.length; i++) P[i] = Math.random() * 50; var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); s = K.snowP = new T.Points(g, new T.PointsMaterial({ map: ND_AUTOS.soft(), size: .28, color: 0xffffff, transparent: true, opacity: .9, depthWrite: false })); s.frustumCulled = false; K.group.add(s); } var a = s.geometry.attributes.position, c = cam.position; for (i = 0; i < 700; i++) { var x = a.array[i * 3], y = a.array[i * 3 + 1] - 5 * h, z = a.array[i * 3 + 2]; a.array[i * 3] = c.x - 25 + (((x + Math.sin(t + i) * h * 1.5 - c.x + 25) % 50) + 50) % 50; a.array[i * 3 + 1] = c.y - 10 + (((y - c.y + 10) % 26) + 26) % 26; a.array[i * 3 + 2] = c.z - 25 + (((z - c.z + 25) % 50) + 50) % 50; } a.needsUpdate = true; }

  /* ---------- 100 % Browser-Sound: Motor aus nachgebildeten Zündschlägen, Auspuff, Turbo, Reifen, Wind, Gegner ----------
     Beim ersten Tastendruck werden kurze Endlosschleifen berechnet (engBuf): sechs Drehzahlen, je einmal mit und ohne Gas.
     Beim Fahren blendet engine() zwischen den benachbarten Drehzahlen über. So klingt der Motor lebendig statt wie eine Orgel. */
  var ac, en, musOn = true, motOn = true, prevGas = false, bovCd = 0, burbleCd = 0, thr = 0, spool = 0;
  try { musOn = localStorage.getItem("nd-music") !== "0"; motOn = localStorage.getItem("nd-motor") !== "0"; } catch (e) {}
  var LAY = [1000, 1700, 2700, 3900, 5400, 7200];
  function engBuf(rpm, load) {
    var SR = 22050, cyc = 120 / rpm, n = Math.max(12, Math.round(1.25 / cyc)), N = Math.round(n * cyc * SR), spc = N / n, e = new Float32Array(N), y = new Float32Array(N), i, k, j;
    /* sechs Zylinder, jeder etwas anders kräftig, dazu kleine Schwankungen von Schlag zu Schlag */
    var AMP = [1, .84, .97, .78, 1.05, .9], OFF = [0, .02, -.012, .016, -.02, .01], var1 = load ? .1 : .32, tau = SR * (.00075 + cyc * .012), len = Math.floor(Math.min(spc * .9, tau * 9));
    for (k = 0; k < n * 6; k++) {
      var at = (k / 6 + OFF[k % 6] * .5) * spc + (Math.random() - .5) * spc * .006, a = AMP[k % 6] * (1 + (Math.random() - .5) * 2 * var1), s0 = Math.floor(at), fr = at - s0, air = load ? .42 : .2;
      for (j = 0; j < len; j++) { var q = j + 1 - fr, u = q / tau, v = (1 - Math.exp(-q / (SR * .00022))) * (Math.exp(-u) - .3 * Math.exp(-u / 3)); e[(((s0 + j) % N) + N) % N] += a * (v + (Math.random() - .5) * air * Math.exp(-u * .55)); }
    }
    /* Auspuff und Karosserie: feste Resonanzen. Zwei Durchgänge, damit Anfang und Ende nahtlos passen */
    var RS = [[88, 2.6, 1.15], [176, 3, .95], [395, 3.6, .6], [760, 4.2, load ? .42 : .24], [1480, 3.6, load ? .3 : .12], [2850, 2.8, load ? .2 : .05]].map(function (r) { var w = 2 * PI * r[0] / SR, al = Math.sin(w) / (2 * r[1]), a0 = 1 + al; return { b: al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, g: r[2] * 3.2, x1: 0, x2: 0, y1: 0, y2: 0 }; });
    var lpA = 1 - Math.exp(-2 * PI * (load ? 5200 : 2100) / SR), l1 = 0, hp = 0, sum = 0, drv = load ? 1.7 : 1.1;
    for (k = 0; k < 2; k++) for (i = 0; i < N; i++) { var x = e[i], o = x * .35; for (j = 0; j < 6; j++) { var r = RS[j], z = r.b * (x - r.x2) - r.a1 * r.y1 - r.a2 * r.y2; r.x2 = r.x1; r.x1 = x; r.y2 = r.y1; r.y1 = z; o += z * r.g; } l1 += (o - l1) * lpA; hp += (l1 - hp) * .004; y[i] = Math.tanh((l1 - hp) * drv); }
    for (i = 0; i < N; i++) sum += y[i] * y[i]; sum = .24 / Math.sqrt(sum / N || 1);
    var b = ac.createBuffer(1, N, SR), d = b.getChannelData(0); for (i = 0; i < N; i++) d[i] = y[i] * sum; return b; }
  function loopSrc(buf, to, at) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(to); s.start(0, at || 0); return [g.gain, s.playbackRate, 0]; }
  function audio() { try { if (ac) { if (ac.state === "suspended") ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)();
      var out = ac.createGain(), nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0), i, b0 = 0, b1 = 0, b2 = 0;
      for (i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .03; b1 = .985 * b1 + w * .045; b2 = .95 * b2 + w * .06; d[i] = clamp((b0 + b1 + b2 + w * .18) * 1.4, -1, 1); }
      out.gain.value = 0; var fb = ac.createGain(), lim = ac.createDynamicsCompressor(); fb.gain.value = 0; lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16; out.connect(lim); fb.connect(lim); var mk = ac.createGain(); mk.gain.value = .6; /* gleicht die automatische Anhebung des Begrenzers aus */ lim.connect(mk); mk.connect(ac.destination);
      var bus = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain(); lp.type = "lowpass"; lp.Q.value = .7; lp.frequency.value = 900; eg.gain.value = 0; bus.connect(lp); lp.connect(eg); eg.connect(out);
      var hi = LAY.map(function (r) { return loopSrc(engBuf(r, 1), bus); }), lo = LAY.map(function (r) { return loopSrc(engBuf(r, 0), bus); });
      /* kurzer Widerhall zwischen Häusern und Leitplanken */
      var ir = ac.createBuffer(2, Math.floor(ac.sampleRate * .42), ac.sampleRate); for (var ch = 0; ch < 2; ch++) { var q = ir.getChannelData(ch), l = 0; for (i = 0; i < q.length; i++) { l += (Math.random() * 2 - 1 - l) * .35; q[i] = i < 500 ? 0 : l * Math.exp(-i / (ac.sampleRate * .085)); } }
      var cv2 = ac.createConvolver(), wet = ac.createGain(); cv2.buffer = ir; wet.gain.value = .3; cv2.connect(wet); wet.connect(out); eg.connect(cv2); fb.connect(cv2);
      /* nächstes gegnerisches Auto: eigener Motor mit Richtung, Abstand und Tonhöhe beim Vorbeifahren */
      var rb = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null, rl = ac.createBiquadFilter(); rl.type = "lowpass"; rl.frequency.value = 1800; rb.connect(rl); if (pan) { rl.connect(pan); pan.connect(out); pan.connect(cv2); } else rl.connect(out);
      var rv = loopSrc(engBuf(4300, 1), rb, .2);
      function nz(f, q, ty, to) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = ty; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(to || out); s.start(0, Math.random()); return [g, b]; }
      en = { out: out, fb: fb, lp: lp, eg: eg, hi: hi, lo: lo, rv: rv, pan: pan, nb: nb,
        hs: nz(1700, .7, "bandpass", fb), wd: nz(340, .5, "lowpass"), sp: nz(1300, .6, "bandpass"), rb: nz(95, 1.1, "lowpass"), ps: nz(620, .7, "bandpass"), one: {} };
      /* Effekt-Klänge nacheinander berechnen, damit nichts stockt */
      [function () { en.sq = loopSrc(squealBuf(0), fb); en.sq2 = loopSrc(squealBuf(1), fb, .4); }, function () { en.roar = loopSrc(roarBuf(), fb); }, function () { en.scr = loopSrc(metalBuf(3), fb); }, function () { en.one.bump = metalBuf(0); }, function () { en.one.crash = metalBuf(1); }, function () { en.one.wreck = metalBuf(2); }].forEach(function (f, i) { setTimeout(function () { try { f(); } catch (e) {} }, 60 + i * 60); }); } catch (e) { ac = null; en = null; } }
  function mkBuf(y, SR, lvl) { var N = y.length, p = 0, i; for (i = 0; i < N; i++) p += y[i] * y[i]; p = lvl / Math.sqrt(p / N || 1); var b = ac.createBuffer(1, N, SR), d = b.getChannelData(0); for (i = 0; i < N; i++) d[i] = y[i] * p; return b; }
  function reso(f, t60, SR) { var R = Math.pow(.001, 1 / (t60 * SR)), w = 2 * PI * f / SR; return { a: 2 * R * Math.cos(w), b: -R * R, g: Math.sin(w), y1: 0, y2: 0 }; }
  /* Reifenquietschen als Endlosschleife: Gummi haftet und rutscht im Wechsel, die Tonhöhe zittert dabei */
  function squealBuf(k) { var SR = 22050, N = Math.round(SR * 1.9), y = new Float32Array(N), ph = 0, nl = 0, i, j, W = []; for (j = 0; j < 14; j++) W.push([1 + Math.floor(Math.random() * (j < 6 ? 14 : 70)), Math.random() * 6.28, j < 6 ? .035 : .014]);
    var f0 = k ? 742 : 618, F = new Float32Array(N), sum = 0; for (i = 0; i < N; i++) { var m = 0; for (j = 0; j < 14; j++) m += Math.sin(2 * PI * W[j][0] * i / N + W[j][1]) * W[j][2]; F[i] = f0 * (1 + m); sum += F[i] / SR; }
    var fix = Math.round(sum) / sum; for (i = 0; i < N; i++) { ph += F[i] * fix / SR; var a = 2 * PI * ph, am = .72 + .28 * Math.sin(2 * PI * 23 * i / N + 1) * Math.sin(2 * PI * 61 * i / N); nl += (Math.random() * 2 - 1 - nl) * .3;
      y[i] = (Math.sin(a) + .55 * Math.sin(2 * a + .6) + .3 * Math.sin(3 * a + 1.1) + .12 * Math.sin(4 * a)) * am + nl * 1.15; }
    return mkBuf(y, SR, .22); }
  /* Boost: tiefes, sattes Fauchen als Endlosschleife (weiche Naht durch Überblenden) */
  function roarBuf() { var SR = 22050, N = SR * 2, X = 4000, M = N + X, y = new Float32Array(M), a = 0, b = 0, c = 0, r1 = reso(150, .022, SR), r2 = reso(330, .016, SR), r3 = reso(640, .008, SR), i;
    for (i = 0; i < M; i++) { var w = Math.random() * 2 - 1; if (Math.random() < .0035) w += (Math.random() - .5) * 9; a += (w - a) * .05; b += (a - b) * .05; var o = 0; [r1, r2, r3].forEach(function (r, q) { var z = r.a * r.y1 + r.b * r.y2 + w * r.g; r.y2 = r.y1; r.y1 = z; o += z * [.9, 1.25, .6][q]; }); c = .8 + .2 * Math.sin(2 * PI * 31 * i / SR) + .12 * Math.sin(2 * PI * 47.5 * i / SR); y[i] = Math.tanh((b * 1.6 + o * 1.9) * c * .8); }
    for (i = 0; i < X; i++) { var u = i / X; y[i] = y[i] * Math.sqrt(u) + y[N + i] * Math.sqrt(1 - u); } return mkBuf(y.slice(0, N), SR, .26); }
  /* Metall auf Metall: Schlag, verbeultes Blech mit eigenen Resonanzen, Nachklappern. k: 0 Rempler, 1 Aufprall, 2 schwerer Unfall, 3 Schrammen (Schleife) */
  function metalBuf(k) { var SR = 32000, N = Math.round(SR * [.55, 1, 1.7, 1.5][k]), X = k === 3 ? 6000 : 0, M = N + X, e = new Float32Array(M), y = new Float32Array(M), i, j, n, c = 0, l = 0;
    function hit(t, a, tau) { var s0 = Math.floor(t * SR), L = Math.floor(tau * SR * 6); for (var q = 0; q < L && s0 + q < M; q++) e[s0 + q] += a * (Math.random() * 2 - 1) * Math.exp(-q / (tau * SR)); }
    if (k === 3) for (i = 0; i < M; i++) { l += ((Math.random() < .02 ? 1 : .25) - l) * .02; e[i] = (Math.random() * 2 - 1) * l * .5; }
    else { hit(0, 1, [.006, .011, .016][k]); for (n = [4, 13, 30][k], j = 0; j < n; j++) { var tt = .012 + Math.pow(Math.random(), 1.6) * [.1, .34, .95][k]; hit(tt, (.62 - .4 * tt / [.12, .36, 1][k]) * (.4 + Math.random() * .6), .0025 + Math.random() * .006); } }
    var MO = [131, 197, 288, 413, 571, 793, 1046, 1391, 1822, 2417, 3180, 4250, 5600].map(function (f, q) { var o = reso(f * (.94 + Math.random() * .12), (k === 3 ? .09 : [.16, .34, .5][k]) * Math.pow(.86, q), SR); o.v = [1.5, 1.5, 1.3, 1.2, 1.1, 1, .9, .75, .6, .45, .32, .2, .12][q]; return o; });
    for (i = 0; i < M; i++) { var x = e[i], o = 0; for (j = 0; j < 13; j++) { var q = MO[j], z = q.a * q.y1 + q.b * q.y2 + x * q.g; q.y2 = q.y1; q.y1 = z; o += z * q.v; } c += (x - c) * .45; y[i] = o * .32 + c * 1.1; }
    if (k < 3) { var ph = 0; for (i = 0; i < N; i++) { var u = i / SR; ph += (40 + 62 * Math.exp(-u * 16)) / SR; y[i] += Math.sin(2 * PI * ph) * Math.exp(-u * [15, 10, 7][k]) * [1.1, 1.7, 2.2][k]; } }
    if (k === 2) for (j = 0; j < 34; j++) { var g = reso(3300 + Math.random() * 4200, .05 + Math.random() * .08, SR), s0 = Math.floor((.05 + Math.pow(Math.random(), 1.4) * .95) * SR), v = .12 + Math.random() * .2; for (i = 0; i < 3500 && s0 + i < N; i++) { var zz = g.a * g.y1 + g.b * g.y2 + (i ? 0 : v); g.y2 = g.y1; g.y1 = zz; y[s0 + i] += zz * .8; } }
    for (i = 0; i < M; i++) y[i] = Math.tanh(y[i] * (k === 3 ? 1.5 : 1.15 * (.3 + .9 * Math.exp(-i / SR * [11, 6, 3.6][k]))));
    if (X) for (i = 0; i < X; i++) { var w = i / X; y[i] = y[i] * Math.sqrt(w) + y[N + i] * Math.sqrt(1 - w); } else for (i = N - 1500; i < N; i++) y[i] *= (N - i) / 1500;
    if (k === 3) return mkBuf(y.slice(0, N), SR, .2); var b = ac.createBuffer(1, N, SR), d = b.getChannelData(0); for (i = 0; i < N; i++) d[i] = y[i] * .9; return b; }
  /* einmaliger Klang aus dem Vorrat; false = noch nicht berechnet, dann springt der einfache Klang aus FX ein */
  var hitT = 0, scrT = 0, spinT = 0, scrV = 0;
  function shot(name, vol, rate) { if (!en || !en.one[name] || !snd) return false; var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = en.one[name]; s.playbackRate.value = rate * (.93 + Math.random() * .14); g.gain.value = vol; s.connect(g); g.connect(en.fb); s.start(); return true; }
  /* Zusammenstoß: p = Wucht in m/s */
  function clash(p, kind) { if (hitT > 0 && kind !== "wreck") return; var k = kind || (p > 15 ? "crash" : "bump"); hitT = .2; if (!shot(k, k === "wreck" ? .95 : k === "crash" ? clamp(.5 + p * .012, .5, .9) : clamp(.3 + p * .03, .34, .75), k === "bump" ? 1.05 : 1)) fx(k === "bump" ? "bump" : "crash"); }
  /* Schrammen: solange Blech aneinander reibt */
  function scrape(v) { scrT = .11; scrV = clamp(v, .25, 1); if (!en || !en.scr) fx("scrape"); }
  /* Boost zündet: Knall, tiefer Schlag und aufreißendes Fauchen */
  function boom(small) { if (!en || !snd) return fx(small ? "boost" : "turbo"); var n = ac.currentTime, k = small ? .55 : 1;
    function whoosh(f0, f1, f2, q, v, d) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = en.nb; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + d * .3); b.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v * k, n + d * .12); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(b); b.connect(g); g.connect(en.fb); s.start(n, Math.random()); s.stop(n + d + .02); }
    function sub(f0, f1, v, d, ty) { var o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d * .7); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v * k, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(en.fb); o.start(n); o.stop(n + d + .02); }
    sub(150, 38, .75, .5, "sine"); sub(260, 70, .2, .28, "triangle"); whoosh(260, 1250, 380, .8, 1.5, small ? .5 : .95); whoosh(900, 420, 160, .6, 1.1, .3); }

  /* Auspuff-Blubbern beim Gaswegnehmen und Zischen des Turbo-Ventils */
  function popBov(vent, soft) { if (!ac || !en || !snd || !motOn) return; var n = ac.currentTime + Math.random() * .01, k = soft ? .6 + Math.random() * .5 : 1;
    if (soft) { var p = ac.createBufferSource(), pf = ac.createBiquadFilter(), pg = ac.createGain(); p.buffer = en.nb; p.loop = true; pf.type = "bandpass"; pf.frequency.value = 170 + Math.random() * 190; pf.Q.value = 1.3;
      pg.gain.setValueAtTime(.0001, n); pg.gain.linearRampToValueAtTime(.3 * k, n + .004); pg.gain.exponentialRampToValueAtTime(.0001, n + .055 + Math.random() * .04); p.connect(pf); pf.connect(pg); pg.connect(en.eg); pg.connect(en.out); p.start(n, Math.random()); p.stop(n + .12); }
    if (vent > .15) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(), ng = ac.createGain(); s.buffer = en.nb; s.loop = true;
      b.type = "bandpass"; b.Q.value = 1.7; b.frequency.setValueAtTime(1900, n); b.frequency.exponentialRampToValueAtTime(700, n + .26);
      ng.gain.setValueAtTime(.0001, n); ng.gain.linearRampToValueAtTime(.07 * vent, n + .03); ng.gain.exponentialRampToValueAtTime(.0001, n + .32);
      s.connect(b); b.connect(ng); ng.connect(en.out); s.start(n, Math.random()); s.stop(n + .34); } }

  /* ---------- Getriebe: sechs Gänge, Drehzahl folgt dem Tempo, beim Schalten kurz weniger Schub ----------
     GT = Tempo (m/s) am Ende jedes Gangs, GP = Zugkraft je Gang. Rückgabe von trans(): wie kräftig der Motor gerade zieht (um 1) */
  var gear = 1, eng = 1000, shiftT = 0, shiftUp = false, GT = [0, 15, 26, 38, 51, 66, 92], GP = [0, .94, 1.06, 1.07, 1.06, 1, 1];
  function trans(h, gas) { var v = me.v;
    if (shiftT > 0) shiftT -= h;
    else if (gear < 6 && v > GT[gear] * .97) { gear++; shiftT = .16; shiftUp = true; }
    else if (gear > 1 && v < GT[gear - 1] * (gas ? .86 : .74)) { gear--; shiftT = .1; shiftUp = false; }
    var want = v / GT[gear] * 7600; if (gear === 1 && gas) want = Math.max(want, 3300); if (drift) want += Math.abs(me.beta) * 1300; if (!shiftUp && shiftT > 0) want += 500;
    eng = damp(eng, clamp(want, 950, 7900), shiftT > 0 ? 18 : 24, h);
    return (.84 + .24 * Math.sin(PI * clamp((eng / 7600 - .12) / 1.02, 0, 1))) * GP[gear] * (shiftT > 0 && shiftUp ? .35 : 1); }

  function layer(q, g, rate, n) { if (g > .001 || q[2]) { q[0].setTargetAtTime(g, n, .025); q[1].setTargetAtTime(clamp(rate, .5, 2), n, .02); q[2] = g > .001 ? 1 : 0; } }
  var sndT = 0, snd = true;
  function engine(h) { if ((sndT -= h) < 0) { sndT = .25; try { snd = localStorage.getItem("lw-sfx") !== "0"; } catch (e) {} }
    if (bovCd > 0) bovCd -= h; if (burbleCd > 0) burbleCd -= h;
    var live = I && I.mode === "play" && phase !== "pick", v = me.v, rolling = phase === "race" && cnt <= .4, gs = phase === "race" ? (cnt > .4 ? (touch ? on.turbo || on.drift : on.up) : (touch ? !on.down : on.up) || boost > 0) : v < 34;
    if (phase === "race" && cnt > .4) { gear = 1; shiftT = 0; eng = 900 + rev * 7100; } me.rpm = phase === "race" && cnt > .4 ? rev : eng / 8000; h = Math.min(h, .05);
    thr = damp(thr, gs && !(shiftT > 0 && shiftUp) ? 1 : 0, gs ? 22 : 13, h); spool = damp(spool, gs ? clamp((eng - 2300) / 3600, 0, 1) : 0, gs ? 2.1 : 5, h);
    if (live && rolling) { if (prevGas && !gs && bovCd <= 0) { popBov(spool, true); bovCd = .4; } else if (!gs && eng > 3000 && burbleCd <= 0 && Math.random() < h * 9) { popBov(0, true); burbleCd = .05 + Math.random() * .14; } }
    prevGas = gs; if (!en) return;
    var n = ac.currentTime, R = eng * (1 + Math.sin(t * 7.3) * .003 + (eng < 1500 ? Math.sin(t * 11) * .02 : 0)), i, k = 0, L = LAY.length; while (k < L - 2 && R > LAY[k + 1]) k++;
    var u = clamp((R - LAY[k]) / (LAY[k + 1] - LAY[k]), 0, 1), a = Math.cos(u * PI / 2), b = Math.sin(u * PI / 2), gOn = Math.sin(thr * PI / 2), gOff = Math.cos(thr * PI / 2);
    for (i = 0; i < L; i++) { var w = i === k ? a : i === k + 1 ? b : 0; layer(en.hi[i], w * gOn, R / LAY[i], n); layer(en.lo[i], w * gOff * .62, R / LAY[i], n); }
    var f = eng / 7600; en.lp.frequency.setTargetAtTime(700 + f * 2300 + thr * (1500 + f * 2600) + glow * 1500, n, .04); en.eg.gain.setTargetAtTime(.34 + f * .16 + thr * .1 + glow * .06, n, .05);
    /* Reifen: auf nasser Straße mehr Zischen, Quietschen erst bei starkem Rutschen */
    if (spinT > 0) spinT -= h; var slip = air > .05 || !live ? 0 : spinT > 0 ? .8 : drift ? clamp(.32 + Math.abs(me.beta) * 1.35, 0, 1) * clamp(v / 24, .4, 1) : on.down && v > 14 ? .55 : clamp((Math.abs(me.latG) - .85) * .8, 0, .3) * clamp(v / 40, 0, 1);
    /* Quietschen: beim Driften immer deutlich, beim harten Bremsen und in sehr schnellen Kurven leiser */
    var sqv = slip > .14 ? .12 + slip * .42 : 0; if (en.sq2) { en.sq[0].setTargetAtTime(sqv, n, sqv ? .03 : .07); en.sq2[0].setTargetAtTime(sqv * .7 * slip, n, .06); en.sq[1].setTargetAtTime(.86 + slip * .2 + v * .0016, n, .06); en.sq2[1].setTargetAtTime(.84 + slip * .24 + v * .0014, n, .08); } en.hs[0].gain.setTargetAtTime(slip * .1, n, .05);
    /* Boost-Fauchen und Schrammen */
    var bg = live && glow > .03 ? Math.min(1, glow) : 0; if (en.roar) { en.roar[0].setTargetAtTime(bg * .95, n, .05); en.roar[1].setTargetAtTime(.78 + bg * .3 + clamp(v / 86, 0, 1) * .16, n, .08); }
    if (hitT > 0) hitT -= h; if (scrT > 0) scrT -= h; if (en.scr) { en.scr[0].setTargetAtTime(scrT > 0 && live ? .16 + scrV * .34 : 0, n, scrT > 0 ? .015 : .06); en.scr[1].setTargetAtTime(.8 + clamp(v / 70, 0, 1) * .4, n, .05); }
    var sp = clamp(v / 80, 0, 1); en.wd[0].gain.setTargetAtTime(sp * sp * .15 + draft * .03, n, .08); en.wd[1].frequency.setTargetAtTime(200 + sp * 620, n, .08); en.sp[0].gain.setTargetAtTime(air < .05 ? sp * sp * .022 : 0, n, .08);
    en.rb[0].gain.setTargetAtTime(air < .05 && v > 5 ? (kerb ? .2 : .06) * clamp(v / 45, 0, 1) : 0, n, .04);
    /* Gegner und Verkehr in der Nähe */
    var bd = 55, c = null, A = me.phi, pg = 0; for (i = 0; i < riv.length; i++) { var o = riv[i], dd = Math.hypot(o.x - me.x, o.z - me.z); if (dd < bd) { bd = dd; c = o; } }
    if (c) { var dx = c.x - me.x, dz = c.z - me.z, dl = Math.max(2, bd), side = (-Math.cos(A) * dx + Math.sin(A) * dz) / dl, rel = ((Math.sin(c.phi) * c.v - Math.sin(A) * v) * dx + (Math.cos(c.phi) * c.v - Math.cos(A) * v) * dz) / dl, gi = 1; while (gi < 6 && c.v > GT[gi] * .97) gi++;
      en.rv[1].setTargetAtTime(clamp((.42 + c.v / GT[gi] * .95) * (1 - rel / 340), .4, 2), n, .06); if (en.pan) en.pan.pan.setTargetAtTime(clamp(side, -1, 1) * .8, n, .06); }
    en.rv[0].setTargetAtTime(c && live ? .3 / (1 + bd * bd / 90) : 0, n, .08);
    if (traf) for (i = 0; i < traf.cars.length; i++) { var q = traf.cars[i], e = Math.hypot(q.x - me.x, q.z - me.z); if (e < 16) pg = Math.max(pg, (1 - e / 16) * clamp(Math.abs(v - q.dir * q.v) / 60, 0, 1.4)); } en.ps[0].gain.setTargetAtTime(pg * .16, n, .035);
    en.out.gain.setTargetAtTime(live && snd && motOn ? 1 : 0, n, .04); en.fb.gain.setTargetAtTime(live && snd ? 1 : 0, n, .04); }
  function hush() { if (en) { en.out.gain.setTargetAtTime(0, ac.currentTime, .02); en.fb.gain.setTargetAtTime(0, ac.currentTime, .02); } }

  /* ---------- Eingabe ---------- */
  var on = {}, touch = false, ptr = {}, BT = [], KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "drift", ShiftLeft: "turbo", ShiftRight: "turbo", KeyX: "turbo", Enter: "ok", KeyC: "view", KeyO: "pix", KeyM: "mus", KeyE: "quit" }; try { touch = matchMedia("(pointer:coarse)").matches; } catch (e) {}
  function press(n) { on[n] = true; if (n === "mus") return toggleMus(); if (phase === "pick") { if (n === "left") choose(-1); else if (n === "right") choose(1); else if (n === "up") chooseCar(-1); else if (n === "down") chooseCar(1); else if (n === "ok" || n === "drift" || n === "turbo") { if (loadT > 0) { loadT = 0; } begin(); } return; } if (phase === "done") { if (n === "quit") return quit(); if (n !== "left" && n !== "right" && n !== "up") next(); return; } if (n === "view") view = (view + 1) % 3; if (n === "pix") return pixel(); if (n === "turbo" && phase === "race" && cnt <= .4 && tank <= .1) fx("no"); }
  function pixel() { var n = PO.level(PO.lv + 1), b = $("px"); try { localStorage.setItem("nd-pixel", n); } catch (e) {} if (b) b.textContent = "Bild: " + ["retro", "klar", "fein"][n]; }
  function toggleMus() { musOn = !musOn; try { localStorage.setItem("nd-music", musOn ? "1" : "0"); } catch (e) {} var b = $("mus"); if (b) b.textContent = musOn ? "♪ an" : "♪ aus"; }
  function toggleMot() { motOn = !motOn; try { localStorage.setItem("nd-motor", motOn ? "1" : "0"); } catch (e) {} var b = $("mot"); if (b) b.textContent = motOn ? "Motor: an" : "Motor: aus"; }
  addEventListener("keydown", function (e) { var k = KEYS[e.code]; if (!k || !I || I.mode !== "play") return; e.preventDefault(); audio(); if (!e.repeat) press(k); }); addEventListener("keyup", function (e) { var k = KEYS[e.code]; if (k) on[k] = false; }); addEventListener("blur", drop); function drop() { on = {}; ptr = {}; }
  function layout(W, H) { var port = H > W, r = port ? 52 : 50, y = H - r - (ARC.DEMO ? 58 : 26), a = r + 20; BT = [{ n: "left", x: a, y: y, r: r }, { n: "right", x: a + r * 2 + 14, y: y, r: r }, { n: "drift", x: W - a, y: y, r: r }, { n: "turbo", x: W - a - (port ? 0 : r * 2 + 10), y: port ? y - r * 2 - 14 : y, r: r - 5 }, { n: "down", x: port ? a : W - a + 4, y: y - r * 2 - (port ? 4 : 2), r: 30 }]; }
  function where(e) { var k = innerWidth > innerHeight ? 600 / innerHeight : 600 / innerWidth; return [e.clientX * k, e.clientY * k]; }
  function hold(e, first) { var p = where(e), old = ptr[e.pointerId], n = "", bd = 1e9; BT.forEach(function (b) { var d = Math.hypot(b.x - p[0], b.y - p[1]) - b.r; if (d < 16 && d < bd) { bd = d; n = b.n; } }); ptr[e.pointerId] = n; if (old && old !== n && !Object.keys(ptr).some(function (q) { return ptr[q] === old; })) on[old] = false; if (n && (first || n !== old)) press(n); return n; }
  var cv; function bind() { cv = $("cv"); cv.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") touch = true; if (!I || I.mode !== "play") return; audio(); if (phase === "done") { var w = where(e), W2 = innerWidth > innerHeight ? 300 * innerWidth / innerHeight : 300, H2 = innerWidth > innerHeight ? 600 : 600 * innerHeight / innerWidth; if (Math.abs(w[1] - H2 * .3 - 252) < 60) return res && !res.last && w[0] < W2 ? quit() : next(); return; }
    if (phase === "pick") {
      var w = where(e), W2 = innerWidth > innerHeight ? 600 * innerWidth / innerHeight : 600, H2 = innerWidth > innerHeight ? 600 : 600 * innerHeight / innerWidth;
      var y0 = H2 - (ARC.DEMO ? 290 : 260), gy = y0 - 82;
      var pp = pickPos(W2, H2), rx = w[0] - pp.x; if (H2 < W2 && Math.abs(rx) > pp.bw / 2 + 74) return;
      if (w[1] >= gy - 12 && w[1] <= gy + 78) { chooseCar(rx < 0 ? -1 : 1); on = {}; return; }
      if (w[1] > gy + 78 && w[1] < H2 - (ARC.DEMO ? 128 : 98)) { if (rx < -pp.bw * .16) { choose(-1); on = {}; return; } if (rx > pp.bw * .16) { choose(1); on = {}; return; } }
      if (w[1] < gy - 12) return;
      press("ok"); on = {}; return;
    }
    if (touch && e.pointerType !== "mouse") hold(e, true); }); addEventListener("pointermove", function (e) { if (e.pointerId in ptr) hold(e, false); }); ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function (e) { var w = ptr[e.pointerId]; delete ptr[e.pointerId]; if (w && !Object.keys(ptr).some(function (q) { return ptr[q] === w; })) on[w] = false; }); }); }

  /* ---------- Anzeigen ---------- */
  function txt(c, s, x, y, z, col, al, o) { c.font = "700 " + z + "px Hud,Space,sans-serif"; c.textAlign = al || "center"; c.textBaseline = "alphabetic"; c.fillStyle = "rgba(0,0,0,.6)"; c.fillText(s, x + z * .05, y + z * .06); c.fillStyle = col || "#fff"; c.fillText(s, x, y); }
  function slab(c, x, y, w, h, a, f) { c.beginPath(); var k = h * .22; c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.closePath(); c.fillStyle = f || "rgba(10,12,24," + (a || .55) + ")"; c.fill(); }
  /* Text, der bei Platzmangel kleiner wird */
  function fit(c, s, x, y, z, max, col) { c.font = "700 " + z + "px Hud,Space,sans-serif"; var w = c.measureText(s).width; txt(c, s, x, y, w > max ? z * max / w : z, col); }
  function pickPos(W, H) { if (H > W) return { x: W / 2, bw: Math.min(W - 128, 480) }; var bw = Math.min(400, W * .42); return { x: W - bw / 2 - 74, bw: bw }; }
  function clock(s) { return Math.floor(s / 60) + ":" + ("0" + (s % 60).toFixed(1)).slice(-4); }
  function minimap(c, x, y, z) { if (!mapPts) { var a = 1e9, b = -1e9, e = 1e9, f = -1e9; K.P.forEach(function (q) { a = Math.min(a, q.p.x); b = Math.max(b, q.p.x); e = Math.min(e, q.p.z); f = Math.max(f, q.p.z); }); mapPts = { x: (a + b) / 2, z: (e + f) / 2, s: 1 / Math.max(b - a, f - e) }; } var M = mapPts, X = function (v) { return x - (v - M.x) * M.s * z; }, Y = function (v) { return y - (v - M.z) * M.s * z; }; c.lineJoin = "round"; [[9, "rgba(8,10,20,.6)"], [3.5, "#dfe8f0"]].forEach(function (q) { c.beginPath(); for (var i = 0; i < K.N; i += 5) { var p = K.P[i].p; i ? c.lineTo(X(p.x), Y(p.z)) : c.moveTo(X(p.x), Y(p.z)); } c.closePath(); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); });
    if (K.cuts) K.cuts.forEach(function (sc) { c.beginPath(); for (var j = 0; j <= sc.N; j += 2) { var p = sc.P[j].p; j ? c.lineTo(X(p.x), Y(p.z)) : c.moveTo(X(p.x), Y(p.z)); } c.lineWidth = 3; c.strokeStyle = "#f0b840"; c.stroke(); });
    if (traf) traf.cars.forEach(function (tr) { c.beginPath(); c.arc(X(tr.x), Y(tr.z), 2.1, 0, 7); c.fillStyle = tr.dir < 0 ? "#ff7070" : "#d8c498"; c.fill(); });
    all.forEach(function (q) { c.beginPath(); c.arc(X(q.x), Y(q.z), q.me ? 7 : 4, 0, 7); c.fillStyle = q.me ? "#ff7a20" : "#8ad8ff"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#101220"; c.stroke(); }); }
  /* Drehzahlmesser mit Boost-Bogen & grünem Zielbereich beim Start */
  function tacho(c, x, y, r) { var a0 = PI * .75, a1 = PI * 2.05, v = clamp(me.rpm || .1, 0, 1), k, a, hotc = "#ff4a28"; var g = c.createRadialGradient(x, y, r * .2, x, y, r * 1.25); g.addColorStop(0, "rgba(6,9,13,.82)"); g.addColorStop(.8, "rgba(6,9,13,.6)"); g.addColorStop(1, "rgba(6,9,13,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.25, 0, 7); c.fill(); c.lineCap = "butt";
    if (phase === "race" && cnt > .4) { c.beginPath(); c.arc(x, y, r - 6, a0 + (a1 - a0) * .60, a0 + (a1 - a0) * .90); c.lineWidth = 11; c.strokeStyle = v >= .60 && v <= .90 ? "rgba(72,235,130,.75)" : "rgba(72,235,130,.32)"; c.stroke(); }
    for (k = 0; k <= 32; k++) { var u = k / 32, big = k % 4 === 0; a = a0 + (a1 - a0) * u; c.beginPath(); c.moveTo(x + Math.cos(a) * (r - (big ? 13 : 7)), y + Math.sin(a) * (r - (big ? 13 : 7))); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineWidth = big ? 3 : 1.5; c.strokeStyle = u > .8 ? hotc : "#e6eef6"; c.stroke(); if (big) { c.font = "700 13px Hud,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = u > .8 ? hotc : "#c8d4e0"; c.fillText(k / 4, x + Math.cos(a) * (r - 25), y + Math.sin(a) * (r - 25)); } }
    a = a0 + (a1 - a0) * v; c.beginPath(); c.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); c.lineTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)); c.lineWidth = 4; c.strokeStyle = "#ff7a20"; c.stroke(); c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = "#14181e"; c.fill();
    /* Boost: zwölf Segmente */ for (k = 0; k < 12; k++) { var b0 = a0 + (a1 - a0) * (k + .1) / 12, b1 = a0 + (a1 - a0) * (k + .9) / 12, f = tank * 12 > k + .3; c.beginPath(); c.arc(x, y, r + 13, b0, b1); c.lineWidth = 11; c.strokeStyle = f ? (burn ? "#ffe0a0" : "#e88a28") : "rgba(20,32,46,.85)"; c.stroke(); }
    txt(c, Math.round(me.v * 3.6), x + r * .98, y + r * .66, r * .56, "#fff", "right"); txt(c, "km/h", x + r * .98, y + r * .88, 14, "#a8b8c8", "right"); txt(c, gear, x - r * .14, y + r * .66, 26, v > .86 ? hotc : "#ffb030"); txt(c, "BOOST", x - r * .72, y + r * 1.02, 14, burn ? "#fff" : "#f0a848"); }
  function paint3(o) { var k = me ? me.v / VMAX : 0, play = phase !== "pick"; PO.render(S, cam, o || { boost: play ? Math.min(1.05, glow) : 0, speed: play ? clamp(k, 0, 1.35) : .2, pulse: 0, time: t, dark: play ? dark : 0 }); }
  function draw(c, W, H, mode) { c.clearRect(0, 0, W, H); layout(W, H); if (mode === "menu" || mode === "closed") { phase = "pick"; t += 1 / 60; if (K) { all.forEach(function (q) { ai(q, 1 / 60, true); }); stepTraffic(1 / 60); camera(1 / 60); } } if (mode !== "play") hush(); if (S && loadT <= 0) paint3(); watch(mode); if (mode === "menu" || mode === "closed") return; var port = H > W, top = 74 * (innerWidth > innerHeight ? 600 / innerHeight : 600 / innerWidth) * (innerWidth < 561 ? .92 : 1);
    if (phase === "pick") {
      /* Querformat: Tafeln rechts, das Auto steht links frei (camera() schiebt das Bild). Hochformat: Tafeln unten */
      var q = TR[pick], gCar = GAR[carIdx], open = isUnlocked(gCar), y0 = H - (ARC.DEMO ? 290 : 260), gy = y0 - 82, pp = pickPos(W, H), bw = pp.bw, X0 = pp.x;
      slab(c, X0 - bw / 2, gy, bw, 70, .82);
      fit(c, "AUTO " + (carIdx + 1) + " VON " + GAR.length + "   ·   " + gCar.name.toUpperCase(), X0, gy + 30, port ? 18 : 21, bw - 34, open ? "#fff" : "#ffb030");
      fit(c, open ? gCar.info : "Lumina Station: " + gCar.cost + " Lumina", X0, gy + 54, port ? 15 : 16, bw - 34, open ? "#b8cad8" : "#f0b840");
      [-1, 1].forEach(function (s) {
        var gx = X0 + s * (bw / 2 + 32), cy2 = gy + 35;
        c.beginPath(); c.arc(gx, cy2, 23, 0, 7); c.fillStyle = "rgba(6,9,13,.8)"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#f0b84080"; c.stroke();
        c.beginPath(); c.moveTo(gx - s * 6, cy2 - 10); c.lineTo(gx + s * 9, cy2); c.lineTo(gx - s * 6, cy2 + 10); c.closePath(); c.fillStyle = "#f0b840"; c.fill();
      });
      /* Strecken-Karte */
      slab(c, X0 - bw / 2, y0, bw, 134, .8);
      txt(c, "Strecke " + (pick + 1) + " von 5", X0, y0 + 26, 18, "#ffb030");
      fit(c, q.n.toUpperCase(), X0, y0 + 72, 48, bw - 44, "#fff");
      fit(c, q.info, X0, y0 + 98, port ? 17 : 19, bw - 40, "#c8d8e4");
      fit(c, q.laps + " Runden · 7 Gegner · 2 Abkürzungen", X0, y0 + 121, 16, bw - 44, "#f0b840");
      var b = Math.sin(t * 5) * 3;
      [-1, 1].forEach(function (s) {
        var X = X0 + s * (bw / 2 + 32 + b), Y = y0 + 67;
        c.beginPath(); c.arc(X, Y, 28, 0, 7); c.fillStyle = "rgba(6,9,13,.78)"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#ffffff55"; c.stroke();
        c.beginPath(); c.moveTo(X - s * 7, Y - 13); c.lineTo(X + s * 11, Y); c.lineTo(X - s * 7, Y + 13); c.closePath(); c.fillStyle = "#fff"; c.fill();
      });
      if (loadT > 0) txt(c, "Lädt …", W / 2, H * .38, 30);
      if (sayT > 0) { var mw = port ? W : X0 - bw / 2 - 60; fit(c, say, mw / 2, top + 34, 26, mw - 40, "#ffb030"); if (sub) fit(c, sub, mw / 2, top + 60, 18, mw - 40, "#dfe8f0"); }
      minimapPick(c, W, H, port);
      /* Kurze Steuerungs-Erinnerung passend zum Gerät */
      fit(c, touch ? (port ? "Pfeile antippen: Auto & Strecke · Im Rennen: Gas automatisch, DRIFT & BOOST halten" : "Pfeile antippen: Auto und Strecke wählen") : port ? "↑ ↓ Auto · ← → Strecke · Fahren: Pfeile/WASD · Leertaste Drift · X Boost" : "↑ ↓ Auto wählen · ← → Strecke wählen", X0, H - (ARC.DEMO ? 136 : 106), port ? 13 : 15, port ? W - 20 : bw + 60, "#c8d8e4");
      slab(c, X0 - 145, H - (ARC.DEMO ? 122 : 92), 290, 50, 1, open ? "#e85a10" : "#3a424d");
      txt(c, open ? (touch ? "ANTIPPEN: START" : "ENTER: START") : "NOCH NICHT DEIN AUTO", X0, H - (ARC.DEMO ? 89 : 59), open ? 23 : 20);
      return;
    }
    if (phase === "end") return;
    if (!res) { txt(c, place, 30, top + 58, 72, place === 1 ? "#ffb030" : "#fff", "left"); c.font = "700 72px Hud,sans-serif"; var pw = c.measureText(String(place)).width; txt(c, "/8", 36 + pw, top + 58, 30, "#a8b8c8", "left"); txt(c, "Runde " + clamp(Math.floor(me.s / K.len) + 1, 1, LAPS) + "/" + LAPS, 30, top + 88, 21, "#dfe8f0", "left"); txt(c, clock(lapT) + (bestLap && !port ? "   Beste " + clock(bestLap) : ""), 30, top + 112, 18, "#a8b8c8", "left");
      minimap(c, W - (port ? 78 : 92), top + (port ? 72 : 80), port ? 104 : 128); if (touch) tacho(c, port ? 359 : W / 2, H - (ARC.DEMO ? 112 : 82), 54); else tacho(c, W - 124, H - (ARC.DEMO ? 140 : 108), 78); }
    /* Laufende Punkteserie (Kombo) & Windschatten-Hinweis */
    if (phase === "race" && comboPts > 0 && !res) { var cw = 216, cx = W / 2 - cw / 2, cy = top + 6; slab(c, cx, cy, cw, 38, .72); txt(c, "SERIE  " + comboPts + (comboMult > 1 ? " ×" + comboMult : ""), W / 2, cy + 25, 20, comboMult >= 4 ? "#ff8a30" : "#f4c848"); slab(c, cx + 6, cy + 31, (cw - 12) * clamp(comboT / 4.4, 0, 1), 4, 1, "#f4c848"); }
    if (phase === "race" && draft > .35 && !res && cnt <= 0) { txt(c, "WINDSCHATTEN", W / 2, top + (comboPts > 0 ? 66 : 38), 18, "#d8ecff"); }
    if (cnt > .4) { var n = Math.ceil(cnt - .4), u = 1 - (cnt - .4) % 1; if (n <= 3) txt(c, n, W / 2, H * .47, 160 - u * 50, "#ffb030"); var m = touch ? ["BOOST antippen: Nadel im grünen Feld = Perfekter Start!", "DRIFT halten + lenken · Abkürzungen suchen"] : ["Gas antippen: Nadel im grünen Feld = Perfekter Start!", "Leertaste = Drift · X = Boost · M = Musik"]; slab(c, W / 2 - 275, H * .47 + 24, 550, 68, .75); m.forEach(function (s, i) { txt(c, s, W / 2, H * .47 + 52 + i * 28, port ? 17 : 20, "#fff"); }); } else if (cnt > 0) txt(c, "LOS!", W / 2, H * .47, 130, "#58ff9a");
    else if (phase === "race" && wrong > .6) txt(c, "FALSCHE RICHTUNG", W / 2, H * .42, 40, "#ff4a28"); else if (sayT > 0 && !res) { var al = Math.min(1, sayT * 3); c.globalAlpha = al; var sy = comboPts > 0 ? top + 104 : top + 76; txt(c, say, W / 2, sy, say.length > 14 && port ? 28 : 36, "#fff"); if (sub) txt(c, sub, W / 2, sy + 30, 24, sub.charAt(0) === "\u2212" ? "#ff5a48" : "#ffb030"); c.globalAlpha = 1; }
    if (drift && charge > .15) { var w = 210, x = W / 2 - w / 2, y = top + 148; slab(c, x, y, w, 14, .6); slab(c, x + 2, y + 3, (w - 4) * Math.min(1, charge / 2.2), 8, 1, charge > 2 ? "#ff6830" : charge > 1.1 ? "#ffb030" : "#e8c458"); }
    if (phase === "race" && cpN < 2 && cnt <= 0 && sayT <= 0) { var a = pos(me.s + 30 + me.v * .7, 0).k, tip = tank > .3 && Math.abs(a) < .004 && t % 9 > 4 && !burn ? (touch ? "BOOST gedrückt halten!" : "X halten: Boost!") : Math.abs(a) > .011 && !drift ? (touch ? "DRIFT halten und einlenken" : "Leertaste halten und einlenken") : ""; if (tip) txt(c, tip, W / 2, top + (comboPts > 0 ? 96 : 78), 24, "#e6eef6"); }
    if (touch && (phase === "race")) BT.forEach(function (b) { var d = on[b.n], cc = b.n === "drift" ? "255,130,40" : b.n === "turbo" ? (tank > .1 || cnt > .4 ? "232,140,40" : "90,100,115") : b.n === "down" ? "230,50,50" : "230,240,250"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fillStyle = "rgba(" + cc + "," + (d ? .55 : .2) + ")"; c.fill(); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255," + (d ? 1 : .6) + ")"; c.stroke(); if (b.n === "left" || b.n === "right") { var s = b.n === "left" ? -1 : 1; c.beginPath(); c.moveTo(b.x - s * 10, b.y - 19); c.lineTo(b.x + s * 15, b.y); c.lineTo(b.x - s * 10, b.y + 19); c.closePath(); c.fillStyle = "#fff"; c.fill(); } else txt(c, b.n === "drift" ? "DRIFT" : b.n === "turbo" ? "BOOST" : "BREMSE", b.x, b.y + (b.n === "down" ? 4 : 7), b.n === "down" ? 12 : 20); });
    if (res) { c.fillStyle = "rgba(6,9,13," + Math.min(.66, res.t) + ")"; c.fillRect(0, 0, W, H); var Y = H * .25; txt(c, res.pl === 1 ? "SIEG!" : "PLATZ " + res.pl, W / 2, Y, 84, res.pl <= 3 ? "#ffb030" : "#fff"); [["Gesamtzeit", clock(res.time)], ["Schnellste Runde", clock(bestLap)], ["Überholt · Abkürzungen", res.passed + " · " + res.shortcuts], ["Beste Serie", String(res.bestCombo)], ["Punkte für Platz und Zeit", "+" + (res.a + res.b)]].concat(res.mishaps ? [["Unfälle im Verkehr: " + res.mishaps, "\u2212" + res.minus]] : []).forEach(function (r, i) { if (res.t < .35 + i * .2) return; txt(c, r[0], W / 2 - 200, Y + 52 + i * 33, 21, "#dfe8f0", "left"); txt(c, r[1], W / 2 + 200, Y + 52 + i * 33, 21, i === 5 ? "#ff5a48" : "#ffb030", "right"); }); if (res.t > 1.2) { txt(c, res.last ? "Alle fünf Rennen gefahren!" : "Nächste Strecke: " + TR[(pick + 1) % 5].n, W / 2, Y + 246, 22); if (res.last) { slab(c, W / 2 - 130, Y + 260, 260, 52, 1, "#e85a10"); txt(c, touch ? "WEITER" : "ENTER: WEITER", W / 2, Y + 294, 24); } else { slab(c, W / 2 - 232, Y + 260, 214, 52, 1, "#28323e"); txt(c, touch ? "BEENDEN" : "E: BEENDEN", W / 2 - 125, Y + 294, 23); slab(c, W / 2 + 14, Y + 260, 214, 52, 1, "#e85a10"); txt(c, touch ? "WEITER" : "ENTER: WEITER", W / 2 + 121, Y + 294, 23); } } } }
  var PK = {}; function minimapPick(c, W, H, port) { var k = PK[pick] || (PK[pick] = ND_TRACK.path(TR[pick]).P.filter(function (q, i) { return i % 6 === 0; }).map(function (q) { return [q.p.x, q.p.z]; })), z = port ? .15 : .15, x = port ? W / 2 : pickPos(W, H).x, y = port ? H * .21 : H - (ARC.DEMO ? 290 : 260) - 148; c.lineJoin = "round"; [[11, "rgba(6,9,13,.7)"], [4.5, "#e6eef6"]].forEach(function (q) { c.beginPath(); k.forEach(function (p, i) { i ? c.lineTo(x - p[0] * z, y - p[1] * z) : c.moveTo(x - p[0] * z, y - p[1] * z); }); c.closePath(); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); }); if (K && K.nr === pick && K.cuts) K.cuts.forEach(function (sc) { c.beginPath(); for (var j = 0; j <= sc.N; j += 2) { var p = sc.P[j].p; j ? c.lineTo(x - p.x * z, y - p.z * z) : c.moveTo(x - p.x * z, y - p.z * z); } c.lineWidth = 3.5; c.strokeStyle = "#f0b840"; c.stroke(); }); c.beginPath(); c.arc(x - k[0][0] * z, y - k[0][1] * z, 6.5, 0, 7); c.fillStyle = "#ff7a20"; c.fill(); }
  /* Ruckelt es länger, spart ND_POST schrittweise: Strahlen, Glättung, Pixelraster */
  var lt = 0, avg = 16, slow = 0; function watch(mode) { var n = performance.now(), d = Math.min(100, n - lt); lt = n; avg += (d - avg) * .05; if (window.__ndNoWatch || mode !== "play" || D.hidden) return; slow = avg > 20.5 ? slow + d : 0; if (slow > 1800) { slow = 0; avg = 16; PO.slower(); var b = $("px"); if (b) b.textContent = "Bild: " + ["retro", "klar", "fein"][PO.lv]; } }

  /* ---------- Musik: warmer 2000er-Breakbeat-Groove (ohne schrilles Piepsen) ---------- */
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var BA = [38, 0, 38, 0, 0, 38, 41, 0, 38, 0, 38, 43, 0, 41, 38, 0, 34, 0, 34, 0, 0, 34, 38, 0, 36, 0, 36, 41, 0, 39, 36, 0];
  var CH = [[50, 57, 62], [50, 57, 62], [46, 53, 58], [48, 55, 60]];
  function beat(n, at, st, o, noise) {
    if (!musOn) return;
    var b = BA[n % 32], bar = Math.floor(n / 8), c = CH[bar % 4], k = n % 8, sec = Math.floor(n / 32) % 4;
    if (b) { o(hz(b), at, st * 1.15, .085, "triangle"); o(hz(b - 12), at, st * 1.1, .065, "sine"); }
    if (k === 0 || (k === 3 && bar % 2 === 0) || (k === 6 && bar % 2 === 1)) o(132, at, .14, .21, "sine", 36);
    if (k === 4) { noise(at, .13, .085, 3600, 950); o(182, at, .07, .055, "triangle", 105); }
    noise(at, .025, k % 2 ? .012 : .02, 7800);
    if (k === 2 || k === 6) noise(at + st * .5, .045, .016, 6500);
    if (sec !== 0 && (k === 0 || k === 5)) c.forEach(function (m) { o(hz(m), at, st * 2.2, .014, "triangle"); });
  }
  /* Mehrschichtige, realistischere Effekt-Klänge (Blech, Stoßstange, Holz/Plastik, Wind) */
  var FX = {
    click: function (t, o) { o(460, t, .035, .045, "triangle", 240); },
    no: function (t, o) { o(165, t, .09, .055, "triangle", 110); },
    count: function (t, o) { o(330, t, .16, .09, "sine"); o(660, t, .12, .035, "triangle"); },
    go: function (t, o) { o(523, t, .35, .1, "sine"); o(784, t, .35, .055, "triangle"); },
    launch: function (t, o, n) { n(t, .45, .14, 1800, 420); o(140, t, .28, .12, "sine", 260); },
    tick: function (t, o) { o(740, t, .045, .04, "triangle"); },
    near: function (t, o, n) { n(t, .22, .11, 2100, 420); o(587, t + .04, .11, .035, "sine", 880); },
    smash: function (t, o, n) { n(t, .18, .24, 2400, 340); o(155, t, .09, .12, "sine", 52); o(310, t + .01, .06, .05, "triangle", 140); n(t + .055, .13, .13, 3400, 720); },
    combo: function (t, o) { [440, 554, 659].forEach(function (f, i) { o(f, t + i * .055, .16, .042, "triangle"); }); },
    check: function (t, o) { [440, 587, 659].forEach(function (f, i) { o(f, t + i * .06, .15, .045, "triangle"); }); },
    win: function (t, o) { [392, 494, 587, 784].forEach(function (f, i) { o(f, t + i * .1, .26, .06, "triangle"); o(f * .5, t + i * .1, .26, .045, "sine"); }); },
    /* Realistischer Blech- & Karosserie-Aufprall: tiefer Schlag + unharmonische Metall-Resonanzen + Knirschen */
    crash: function (t, o, n) { n(t, .36, .32, 1450, 150); o(86, t, .24, .22, "sine", 26); [268, 415, 648].forEach(function (f) { o(f, t, .09, .045, "triangle", f * .62); }); n(t + .04, .2, .14, 2600, 420); },
    bump: function (t, o, n) { n(t, .16, .18, 1150, 190); o(90, t, .14, .16, "sine", 34); o(285, t, .065, .045, "triangle", 160); o(460, t, .05, .03, "triangle", 250); },
    scrape: function (t, o, n) { n(t, .12, .075, 2900, 1300); o(520, t, .08, .02, "triangle", 380); },
    land: function (t, o, n) { n(t, .16, .16, 520, 90); o(78, t, .13, .14, "sine", 32); },
    skid: function (t, o, n) { n(t, .16, .06, 2200, 1200); },
    boost: function (t, o, n) { n(t, .38, .12, 720, 1900); o(125, t, .24, .07, "sine", 240); },
    turbo: function (t, o, n) { n(t, .75, .18, 520, 2200); o(98, t, .45, .1, "sine", 210); },
    over: function (t, o) { [330, 294, 262, 220].forEach(function (f, i) { o(f, t + i * .16, .28, .05, "triangle"); }); }
  };
  function fx(n) { if (I) I.fx(n); }

  /* In der Lerngalaxie erklärt shell.js die Steuerung auf einer eigenen Seite, deshalb hier nur ohne Lerngalaxie */
  var HOW_HTML = 'Nachtrennen auf fünf Strecken mit Verkehr, Abkürzungen, Windschatten und zwölf Autos.' + (SHOP ? ' Neue Autos holst du dir in der Lumina Station.' : '<div class="nd-ctl">' +
    '<div class="nd-col"><b>Tastatur (PC / Laptop)</b><div><span class="nd-k">↑</span><span class="nd-k">W</span> Gas &nbsp; <span class="nd-k">←</span><span class="nd-k">→</span> Lenken &nbsp; <span class="nd-k">↓</span><span class="nd-k">S</span> Bremse</div><div><span class="nd-k">Leertaste</span> Drift &nbsp; <span class="nd-k">X</span> / <span class="nd-k">⇧</span> Boost</div><div><span class="nd-k">C</span> Kamera &nbsp; <span class="nd-k">M</span> Musik &nbsp; <span class="nd-k">Esc</span> Pause</div></div>' +
    '<div class="nd-col"><b>Tablet &amp; Handy (Touch)</b><div>Gas gibt das Auto <b>automatisch</b></div><div><span class="nd-k">◀</span><span class="nd-k">▶</span> Lenken &nbsp; <span class="nd-k">DRIFT</span> halten</div><div><span class="nd-k">BOOST</span> halten &nbsp; <span class="nd-k">BREMSE</span> tippen</div></div>' +
    '</div><div class="nd-tip">Tipp: Beim 3-2-1-Start die Nadel im <b>grünen Feld</b> halten für einen Perfekten Start!</div>');

  var I = null; pick = 0; load(0); grid(); all.forEach(function (c) { c.v = 40; c.s += 160; }); lt = performance.now();
  if (SHOP && ARC.onChange) ARC.onChange(function () { if (phase === "pick" && !flipped && carOf(worn()) !== carIdx) { carIdx = carOf(worn()); swapPreviewCar(); } });
  I = window.ArcadeGame({ id: "neon-drift", title: "Neon Drift", smooth: true, tempo: 132, beat: beat, FX: FX, endDelay: 1600,
    how: HOW_HTML,
    endTitle: function () { return won >= 5 ? "Alle fünf Rennen gefahren!" : won === 1 ? "1 Rennen gefahren" : won + " Rennen gefahren"; }, endInfo: function () { return "<p>" + (wins ? wins + (wins === 1 ? " Sieg, " : " Siege, ") : "") + passed + " überholt, " + shortcuts + " Abkürzungen, beste Serie " + bestCombo + " Punkte</p>"; },
    reset: function () { drop(); if (I) reset(); }, step: step, after: function (h) { if (phase === "out" || phase === "end") { drive(h); stepTraffic(h); riv.forEach(function (c) { ai(c, h); }); collide(h); stepDebris(h); camera(h); } }, draw: draw, down: function () { audio(); }, up: function () {} });
  bind(); (function () {
    var st = D.createElement("style");
    st.textContent = ".nd-ctl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 8px;text-align:left;font-size:13px;line-height:1.75}.nd-col{background:#ffffff0d;border:1px solid #ffffff1c;border-radius:6px;padding:8px 10px}.nd-col b{display:block;color:#ffb030;margin-bottom:2px;font-size:13px}.nd-k{display:inline-block;background:#ffffff1c;border:1px solid #ffffff36;border-radius:4px;padding:0 5px;margin:0 2px 0 0;color:#fff;font:700 12px/1.45 Hud,sans-serif}.nd-tip{font-size:13px;color:#8ad8a8;margin-top:4px}@media(max-width:560px){.nd-ctl{grid-template-columns:1fr;gap:6px}.hud{gap:5px;padding-left:6px;padding-right:6px}.hud>*{padding:0 8px;font-size:13px}.hud .sc{margin:0 auto 0 0;font-size:20px}}@media(min-height:461px) and (max-height:600px) and (min-width:561px){.over{padding:58px 12px 8px}.box{padding:14px 22px;width:min(640px,100%)}.box h1{font-size:34px;margin-bottom:4px}.box p{margin-bottom:8px;font-size:15px}.go{min-height:46px;line-height:46px}.nd-ctl{margin:6px 0 4px}}";
    D.head.appendChild(st);
    var hud = D.querySelector(".hud"), sndBtn = $("snd");
    function mkBtn(id, label, aria, fn) { var b = D.createElement("button"); b.type = "button"; b.id = id; b.textContent = label; b.setAttribute("aria-label", aria); b.onclick = function () { fn(); b.blur(); }; hud.insertBefore(b, sndBtn); }
    mkBtn("px", "Bild: " + ["retro", "klar", "fein"][PO.lv], "Pixelgröße wechseln", pixel);
    mkBtn("mus", musOn ? "♪ an" : "♪ aus", "Musik ein- oder ausschalten", toggleMus);
    mkBtn("mot", motOn ? "Motor: an" : "Motor: aus", "Motorgeräusch ein- oder ausschalten", toggleMot);
  })();

  window.__game = { get s() { return { phase: phase, pick: pick, carIdx: carIdx, carKey: GAR[carIdx].key, race: race, s: Math.round(me.s), d: +me.d.toFixed(2), v: +me.v.toFixed(1), place: place, time: +time.toFixed(1), cp: cpN, tank: +tank.toFixed(2), drift: drift, draft: +draft.toFixed(2), beta: +me.beta.toFixed(2), charge: +charge.toFixed(2), boost: boost, total: Math.round(total), passed: passed, won: won, bestDrift: bestDrift, mishaps: mishaps, minus: minus, debt: debt, shortcuts: shortcuts, smashed: smashed, comboPts: comboPts, comboMult: comboMult, inShortcut: !!me.sc, musOn: musOn, motOn: motOn, lap: bestLap, mode: I.mode, glow: +glow.toFixed(2), px: PO.px, w: PO.w, h: PO.h, ss: PO.ss, calls: PO.calls, tri: PO.tri, len: K.len }; },
    set: function (o) { if (o.pick != null) pick = o.pick; if (o.carIdx != null) { carIdx = o.carIdx; swapPreviewCar(); } if (o.tank != null) tank = o.tank; if (o.view != null) view = o.view; if (o.touch != null) touch = o.touch; if (o.time) time = o.time; }, start: function () { loadT = 0; begin(); }, next: next, on: function (o) { on = o; }, post: PO, render: function (o) { paint3(o); }, three: function () { return [S, cam, R, K, me, riv]; },
    /* Testfahrer: art „gut“ driftet, weicht Verkehr aus und nutzt Turbo */
    bot: function (art) { if (phase !== "race") return; var c = me, a = pos(c.s + 10 + c.v * (art === "anfang" ? .3 : .42), 0), tx = clamp(a.k * 330, -4, 4); riv.forEach(function (r) { var e = r.s - c.s; if (art !== "anfang" && e > 0 && e < 16 && Math.abs(r.d - tx) < 2.4) tx = r.d + (r.d > 0 ? -3 : 3); }); if (traf) { var L = K.len, cs = ((c.s % L) + L) % L; traf.cars.forEach(function (tr) { var ds = tr.s - cs; if (ds < -L * .5) ds += L; else if (ds > L * .5) ds -= L; if (ds > 2 && ds < 40 && Math.abs(tr.d - tx) < 3.0) tx = tr.d > 0 ? tr.d - 3.6 : tr.d + 3.6; }); } tx = clamp(tx, -5.8, 5.8); var p = pos(c.s + 10 + c.v * .4, tx), ang = wrap(c.phi - Math.atan2(p.x - c.x, p.z - c.z)), kk = 0; for (var j = 0; j < 5; j++) { var q = pos(c.s + j * 12 + c.v * .3, 0).k; if (Math.abs(q) > Math.abs(kk)) kk = q; } var o = { up: true }, th = art === "anfang" ? .1 : .035; if (ang > th) o.right = true; if (ang < -th) o.left = true; var vm = Math.sqrt((art === "gut" ? 32 : 26) / Math.max(.0001, Math.abs(kk))); if (art === "gut" && Math.abs(kk) > .012 && c.v > 24 && (ang * kk > 0 || drift)) { o.drift = true; } if (c.v > vm * (art === "anfang" ? 1.5 : 1.12) && !o.drift) o.down = true, o.up = false; on = o; if (art === "gut" && tank > (burn ? 0 : .3) && Math.abs(kk) < .006) { on.turbo = true; } },
    tick: function (sec) { for (var i = 0; i < sec * 60; i++) step(1 / 60); return this.s; },
    run: function (sec, art) { for (var i = 0, n = sec * 60; i < n && phase === "race"; i++) { if (i % 3 === 0) this.bot(art); step(1 / 60); } return this.s; } };
})();
