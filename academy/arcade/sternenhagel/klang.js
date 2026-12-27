/* Sternenhagel – Musik (MUS): spielt klang/musik.mp3 taktgenau und passt sie dem Spiel an.
   Die Aufnahme ist in Takte zerlegt (T = Beginn jedes Takts in Sekunden, das Tempo zieht leicht an). Je nach Lage springt die Musik am nächsten Schlag oder Takt
   in einen passenden Abschnitt: Flug = Intro und erstes Thema, Ausweichen und Flucht = zweites, größeres Thema, Boss = kurzer Break, dann das große Thema.
   klang/antrieb.mp3 läuft auf derselben Zeitachse mit: links treibendes Schlagwerk, rechts tiefe Trommeln; beide werden je nach Spannung eingeblendet.
   Zeitlupe bremst die Musik, auf der Flucht läuft sie schneller, Treffer und Pause dämpfen sie.
   MUS.quelle = Funktion, die die Lage liefert; MUS.an(ac, bus) = true, solange diese Musik spielt (sonst spielt pixel.js die einfache Melodie). */
window.MUS = (function () {
  "use strict";
  var T = [.164, 2.478, 4.793, 7.107, 9.422, 11.738, 14.053, 16.369, 18.684, 21, 23.316, 25.631, 27.946, 30.261, 32.575, 34.889, 37.203, 39.515, 41.827, 44.139, 46.449, 48.758, 51.067, 53.374, 55.681, 57.986, 60.29, 62.592, 64.893, 67.192, 69.49, 71.786, 74.081, 76.374, 78.664, 80.953, 83.24, 85.525, 87.807, 90.087, 92.365, 94.641, 96.914, 99.184, 101.452, 103.717, 105.979, 108.239];
  /* Abschnitte [von Takt, bis Takt]: erst a, danach w im Kreis */
  var ART = { flug: { a: [[0, 29]], w: [[15, 29], [7, 29]] }, weiter: { a: [[4, 29]], w: [[15, 29], [7, 29]] }, kurs: { a: [[34, 46]], w: [[38, 46], [34, 42]] }, boss: { a: [[32, 46]], w: [[16, 24], [34, 46]] } };
  var LAUT = .31, M = { quelle: null }, buf = [], fehler = false, ac = null, bus = null, K = null, cur = null, art = "", list = [], rate = 1, treffer = 0, duck = 0, herz = 0, bomb = 0, was = "", zeit = 0;
  function hol(u, sr, i) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (d) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, 1, sr); return new Promise(function (ok, no) { var p = o.decodeAudioData(d, ok, no); if (p && p.then) p.then(ok, no); }); }).then(function (b) { buf[i] = b; }); }
  M.laden = function (ort) { hol(ort + "musik.mp3?v=1", 44100, 0).catch(function () { fehler = true; }); hol(ort + "antrieb.mp3?v=1", 24000, 1).catch(function () {}); };
  M.an = function (a, b) { if (fehler) return false; if (!ac && a && b) { ac = a; bus = b; bau(); setInterval(takt, 50); } return true; };
  M.neu = function () { art = ""; herz = 0; bomb = 0; };
  function g(v) { var n = ac.createGain(); n.gain.value = v; return n; }
  function bau() { K = { rein: g(1), tief: ac.createBiquadFilter(), aus: g(0), spl: ac.createChannelSplitter(2), l: g(0), r: g(0) }; K.tief.type = "lowpass"; K.tief.frequency.value = 20000; K.tief.Q.value = .3; K.rein.connect(K.tief); K.tief.connect(K.aus); K.aus.connect(bus); K.spl.connect(K.l, 0); K.spl.connect(K.r, 1); K.l.connect(K.tief); K.r.connect(K.tief); }
  function zu(p, v, s) { if (p._z != null && Math.abs(p._z - v) < 1e-4 * Math.max(1, Math.abs(v))) return; p._z = v; p.setTargetAtTime(v, ac.currentTime, s); }
  /* Abschnitt ab Zeit at spielen, den alten dort ausblenden */
  function spiel(seg, at) { var o = cur, n = { bis: T[seg[1]], t: at, pos: T[seg[0]], q: [], g: [] }; buf.forEach(function (b, i) { if (!b) return; var s = ac.createBufferSource(), v = g(0); s.buffer = b; s.playbackRate.value = rate; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + .012); s.connect(v); v.connect(i ? K.spl : K.rein); s.start(at, n.pos); n.q.push(s); n.g.push(v); }); cur = n;
    if (o) halt(o, at); }
  function halt(o, at) { o.g.forEach(function (v) { v.gain.setValueAtTime(1, at); v.gain.linearRampToValueAtTime(0, at + .03); }); o.q.forEach(function (s) { try { s.stop(at + .05); } catch (e) {} }); }
  function lauf(jetzt) { if (jetzt > cur.t) { cur.pos += (jetzt - cur.t) * rate; cur.t = jetzt; } }
  /* Sekunden der Aufnahme bis zum nächsten Schlag (viertel) oder Takt */
  function rest(viertel) { var i = 0; while (i < T.length - 2 && T[i + 1] <= cur.pos + .06) i++; if (!viertel) return T[i + 1] - cur.pos; var b = (T[i + 1] - T[i]) / 4, k = Math.ceil((cur.pos + .06 - T[i]) / b); return T[i] + k * b - cur.pos; }
  function takt() { var m = PX.inst ? PX.inst.mode : "menu", L = M.quelle && M.quelle(), n = ac.currentTime; if (!buf[0] || !L) return; if (D.hidden) { zu(K.aus.gain, 0, .05); return; }
    if (m === "closed" || m === "menu") { zu(K.aus.gain, 0, .3); if (cur && m === "closed") { halt(cur, n + .5); cur = null; } return; }
    var spielt = m === "play", dt = Math.min(.2, n - zeit); zeit = n; if (n <= 0 || ac.state !== "running") return;
    if (spielt) { if (L.hearts < herz) { treffer = 1; } if (L.bombs < bomb) duck = 1; herz = L.hearts; bomb = L.bombs; } treffer = Math.max(0, treffer - dt * 1.1); duck = Math.max(0, duck - dt * 1.4);
    /* Tempo */
    var R = !spielt ? 1 : L.slow > 0 ? .8 : (1 + Math.min(.045, L.lap * .015)) * (L.flucht ? L.holtAuf ? 1.08 : 1.045 : L.boss && L.letzte ? 1.035 : 1);
    if (cur) { lauf(n); if (Math.abs(R - rate) > .0005) { rate += (R - rate) * .16; if (Math.abs(R - rate) < .001) rate = R; cur.q.forEach(function (s) { s.playbackRate.setValueAtTime(rate, n); }); } } else rate = R;
    /* Abschnitt */
    var A = !spielt ? art : L.boss ? "boss" : L.kurs ? "kurs" : art === "boss" ? "weiter" : art === "kurs" ? "weiter" : art || "flug";
    if (!art || !cur) { art = A || "flug"; list = ART[art].a.slice(); spiel(list.shift(), n + .06); }
    else if (A !== art && n >= cur.t - .001) { var w = rest(A === "boss" || A === "kurs") / rate; if (w < .16) { art = A; list = ART[A].a.slice(); spiel(list.shift(), n + w); } }
    else if (n >= cur.t - .001 && (w = (cur.bis - cur.pos) / rate) < .16) { if (!list.length) list = ART[art].w.slice(); spiel(list.shift(), n + Math.max(.01, w)); }
    /* Klangfarbe und Lautstärke */
    zu(K.tief.frequency, !spielt ? 520 : treffer > .35 ? 700 : L.slow > 0 ? 2400 : 20000, treffer > .9 ? .02 : .16); zu(K.aus.gain, LAUT * (!spielt ? .5 : 1 - duck * .6), duck > .9 ? .02 : .12);
    zu(K.l.gain, !spielt ? 0 : L.flucht ? .85 : L.kurs ? .7 : L.boss ? (L.da ? .6 : 0) : Math.min(.55, (L.mult - 1) * .09 + L.foes * .018), .5); zu(K.r.gain, !spielt ? 0 : L.boss ? (L.letzte ? 1 : L.da ? .8 : .3) : L.flucht ? .8 : L.hearts === 1 ? .55 : 0, .4); }
  var D = document;
  M.info = function () { return { art: art, pos: cur && cur.pos, rate: rate, buf: buf.length, fehler: fehler }; };
  return M;
})();
