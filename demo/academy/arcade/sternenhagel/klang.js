/* Sternenhagel – Musik (MUS): spielt klang/flug.mp3, klang/kampf.mp3 (beide nach „Amiga Intro“ von ragnar1105) und klang/meridian.mp3 (nach „The Iron Meridian“ von Dracain) und klang/tiefsee.mp3 (eigens für die Tiefsee erzeugt) taktgenau und passt sie dem Spiel an.
   Meridian ist von 110 auf 105 Schläge und von f-Moll nach es-Moll gebracht, damit man zwischen allen Dateien im Takt springen kann. Alle liegen auf einem festen Raster von 105 Schlägen je Minute, Takt n beginnt bei n * TAKT Sekunden. Das Tempo bleibt immer gleich, nur die Zeitlupe bremst es.
   flug.mp3  (0): 0 Intro · 8 Thema · 24 Brücke · 32 ruhiger Teil · 48 Aufbau · 56 Drop · 72 Ende
   kampf.mp3 (1): 0 Break · 2 großes Thema · 18 Antrieb mit Pulsbass und gebrochenem Beat · 34 Aufbau · 36 Finale · 52 Schluss · 60 Sieg · 64 Ende
   meridian.mp3 (2): 0 Auftakt · 1 Thema leise · 17 ruhiger Teil · 29 Thema groß mit Schlagzeug (drei Runden zu 8 Takten) · 53 Thema zart · 61 Ausklang · 65 Ende
   tiefsee.mp3 (3): 0 Eintauchen · 2 Glocken und Sonar · 10 Thema · 26 ruhig, Wale · 34 Jagd · 50 Thema groß · 66 Ausklang · 68 Ende
   Verteilung: Beide Stücke kommen in jeder Welt vor. Welten 1, 5, 7 beginnen mit ragnar1105, dann übernimmt Dracains großes Thema, und so weiter im Wechsel; ihre Bosse gehören Dracain. Welten 2, 4, 6, 8 beginnen gleich mit Dracains Thema (MER),
   ihre Bosse beginnen mit ragnar1105 und wechseln dann. Welt 3 (Tiefsee) hat eigene Musik (SEE), zur Fischjagd kommt Dracains Thema (spuren.js, JAGD), ihr Boss gehört Dracain. Fehlt eine Datei noch, läuft überall ragnar1105.
   Ändert sich die Lage, springt die Musik am nächsten passenden Schlag. Treffer, Bombe und Pause dämpfen sie kurz.
   Bass, Arpeggio, Fläche und Schläge je Welt und Boss kommen live aus spuren.js dazu (SPUR).
   MUS.quelle = Funktion, die die Lage liefert; MUS.an(ac, bus) = true, solange diese Musik spielt (sonst spielt pixel.js die einfache Melodie). */
window.MUS = (function () {
  "use strict";
  var TAKT = 240 / 105, LAENGE = [73, 65.5, 65, 68], MER = [0, 1, 1, 0, 0, 1, 0, 1] /* je Welt (Platz in WORLD): 1 = Flug zu Dracain */;
  /* Abschnitte [Datei, von Takt, bis Takt]: erst a, danach w im Kreis; q = auf wie viele Schläge genau gesprungen wird */
  var ART = {
    /* Vorspann und Startbildschirm: MUS.titel nennt das Stück (sonst false), MUS.pegel dämpft es. film = ruhig unter der Geschichte, warp = letzter Takt Aufbau, der Drop fällt auf den Titel */
    titel: { q: 4, a: [[0, 8, 24]], w: [[0, 32, 48], [0, 8, 24]] }, film: { q: 1, a: [[0, 0, 8]], w: [[0, 32, 48]] }, warp: { q: 1, a: [[0, 55, 72]], w: [[0, 32, 48], [0, 8, 24]] },
    /* Outro (outro.js): leise unter der Geschichte, im Abspann das große Thema */
    outro: { q: 1, a: [[2, 17, 29], [2, 1, 17]], w: [[2, 53, 61], [2, 1, 17]] }, abspann: { q: 1, a: [[2, 28, 53]], w: [[2, 53, 61], [2, 29, 53]] },
    flug: { q: 4, a: [[0, 0, 72]], w: [[0, 8, 72]] }, nach: { q: 4, a: [[0, 8, 72]], w: [[0, 8, 72]] },
    kurs: { q: 4, a: [[1, 2, 18]], w: [[1, 2, 18]] }, flucht: { q: 1, a: [[1, 34, 36], [0, 56, 72]], w: [[0, 56, 72]] },
    /* am Steuer des Donnerwals: immer Dracains großes Thema, lauter und mit schweren Schlägen (spuren.js, WAL) */ wal: { q: 1, a: [[2, 28, 53]], w: [[2, 33, 53], [2, 29, 53]] },
    boss: { q: 1, a: [[1, 0, 34]], w: [[1, 2, 34]] }, finale: { q: 4, a: [[1, 34, 52]], w: [[1, 36, 52]] }, schluss: { q: 8, a: [[1, 52, 60]], w: [[1, 52, 60]] },
    sieg: { q: 1, a: [[1, 60, 64]], w: [[0, 32, 72], [0, 8, 72]] } };
  /* dieselben Lagen zu Dracain */
  var ART2 = { flug: { a: [[2, 28, 53]], w: [[2, 9, 17], [2, 29, 53]] }, nach: { a: [[2, 29, 53]], w: [[2, 9, 17], [2, 29, 53]] }, kurs: { a: [[1, 18, 34]], w: [[2, 33, 53], [1, 2, 18]] }, flucht: { a: [[1, 34, 36], [2, 33, 53]], w: [[2, 29, 53]] }, sieg: { a: [[1, 60, 64]], w: [[2, 53, 61], [2, 29, 53]] } };
  /* Welten von ragnar1105: nach seinem ersten Bogen kommt Dracains Thema dazu */
  var ART1 = { flug: { a: [[0, 0, 24]], w: [[2, 29, 53], [0, 48, 72], [2, 37, 53], [0, 8, 32]] }, nach: { a: [[0, 8, 24]], w: [[2, 29, 53], [0, 48, 72], [2, 37, 53], [0, 8, 24]] }, kurs: { a: [[1, 2, 18]], w: [[2, 33, 53], [1, 2, 18]] }, sieg: { a: [[1, 60, 64]], w: [[0, 32, 72], [2, 29, 53]] } };
  /* Tiefsee; hin = die Fahrt dorthin */
  var SEE = { hin: { a: [[3, 0, 10]], w: [[3, 2, 10]] }, flug: { a: [[3, 2, 26]], w: [[3, 50, 66], [3, 10, 26]] }, nach: { a: [[3, 10, 26]], w: [[3, 50, 66], [3, 34, 50], [3, 10, 26]] }, kurs: { a: [[3, 50, 66]], w: [[3, 34, 50], [3, 50, 66]] }, /* Fischjagd: Dracains großes Thema */ flucht: { a: [[2, 28, 53]], w: [[2, 29, 53]] }, sieg: { a: [[1, 60, 64]], w: [[3, 50, 66]] } };
  /* letzte Bossphase: bei Dracains Bossen mit seinem Thema */
  var FINALE2 = { a: [[1, 34, 36], [2, 29, 53]], w: [[2, 33, 53]] };
  var BOSSE2 = { 0: { a: [[1, 0, 2], [2, 29, 53]], w: [[2, 29, 53], [1, 18, 34]] }, 6: { a: [[2, 25, 53]], w: [[1, 18, 34], [2, 29, 53]] }, 3: { a: [[1, 0, 2], [2, 37, 53]], w: [[1, 2, 18], [2, 29, 53]] }, 4: { a: [[1, 34, 36], [2, 29, 53]], w: [[1, 18, 34], [2, 37, 53]] }, /* Endboss, der Sauger */ 8: { a: [[1, 0, 2], [2, 29, 53]], w: [[1, 18, 34], [2, 33, 53]] } };
  /* Ablauf je Boss: jeder beginnt an einer anderen Stelle und ist anders gebaut */
  var BOSSE = [{ a: [[1, 0, 34]], w: [[1, 2, 34]] }, { a: [[1, 0, 2], [1, 18, 34]], w: [[1, 2, 18], [1, 18, 34]] }, { a: [[1, 0, 2], [1, 10, 34]], w: [[1, 2, 34]] }, { a: [[1, 0, 10], [1, 18, 34]], w: [[1, 2, 34]] }, { a: [[1, 34, 36], [0, 56, 72]], w: [[1, 18, 34], [0, 56, 72]] }, { a: [[1, 0, 2], [1, 18, 26]], w: [[1, 18, 34], [1, 2, 18]] }, { a: [[1, 0, 2], [1, 18, 34]], w: [[1, 2, 34]] }, { a: [[1, 34, 36], [1, 18, 34]], w: [[0, 56, 72], [1, 18, 34]] }];
  var LAUT = .31, M = { quelle: null, titel: false, kino: false /* Outro mitten in der Runde */, pegel: 1, laut: 1 /* Musiklautstärke aus den Einstellungen */ }, D = document, buf = [], vor = [0, 0], fehler = false, ac = null, bus = null, K = null, cur = null, art = "", list = [], rate = 1, treffer = 0, duck = 0, herz = 0, bomb = 0, zeit = 0, lage = null;
  function hol(u, i) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (d) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, 1, 32000); return new Promise(function (ok, no) { var p = o.decodeAudioData(d, ok, no); if (p && p.then) p.then(ok, no); }); })
    .then(function (b) { buf[i] = b; /* manche Browser lassen die Leerstelle am MP3-Anfang stehen */ vor[i] = b.duration - LAENGE[i] * TAKT > .03 ? .025 : 0; }); }
  M.laden = function (ort) { hol(ort + "flug.mp3?v=2", 0).then(function () { return hol(ort + "kampf.mp3?v=2", 1).catch(function () {}).then(function () { return hol(ort + "meridian.mp3?v=1", 2); }).then(function () { return hol(ort + "tiefsee.mp3?v=1", 3); }).catch(function () {}); }, function () { fehler = true; }); };
  M.an = function (a, b) { if (fehler) return false; if (!ac && a && b) { ac = a; bus = b; bau(); setInterval(takt, 50); } return true; };
  M.neu = function () { art = ""; herz = 0; bomb = 0; };
  function g(v) { var n = ac.createGain(); n.gain.value = v; return n; }
  function bau() { K = { tief: ac.createBiquadFilter(), aus: g(0) }; K.tief.type = "lowpass"; K.tief.frequency.value = 16000; K.tief.Q.value = .3; K.tief.connect(K.aus); K.aus.connect(bus); K.ein = window.SPUR ? SPUR.bau(ac, K.tief) : K.tief; }
  function zu(p, v, s) { if (p._z != null && Math.abs(p._z - v) < 1e-4 * Math.max(1, Math.abs(v))) return; p._z = v; p.setTargetAtTime(v, ac.currentTime, s); }
  /* Abschnitt ab Zeit at spielen, den alten dort ausblenden */
  function spiel(seg, at) { var o = cur, s = ac.createBufferSource(), v = g(0); s.buffer = buf[seg[0]]; s.playbackRate.value = rate; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + .008); s.connect(v); v.connect(K.ein); s.start(at, seg[1] * TAKT + vor[seg[0]]); cur = { d: seg[0], t: at, pos: seg[1] * TAKT, bis: seg[2] * TAKT, s: s, v: v }; if (o) halt(o, at); }
  function halt(o, at) { var d = o.d >= 2 ? .22 : .03; /* Orchester kurz ausklingen lassen */ o.v.gain.setValueAtTime(1, at); o.v.gain.linearRampToValueAtTime(0, at + d); try { o.s.stop(at + d + .02); } catch (e) {} }
  /* Ablauf für die Lage: je nach Welt und Boss von ragnar1105 oder Dracain */
  function plan(n) { var A = ART[n], k = lage ? lage.boss ? lage.boss.k : lage.welt : 0, b; if (!buf[2]) return n === "boss" ? BOSSE[k % BOSSE.length] : A; if (n === "boss") { if (BOSSE2[k]) return BOSSE2[k]; b = BOSSE[k % BOSSE.length]; return { a: b.a, w: [[2, 29, 53]].concat(b.w) }; } if (n === "finale") return BOSSE2[k] ? FINALE2 : A;
    if (lage && lage.welt === 6 && buf[3] && SEE[n]) return n === "flucht" && lage.fahrt ? SEE.hin : SEE[n]; return (MER[k] ? ART2 : ART1)[n] || A; }
  function start(neu, at) { art = neu; list = plan(neu).a.slice(); spiel(list.shift(), at); }
  function da(a) { return ART[a].a.concat(ART[a].w).every(function (s) { return buf[s[0]]; }); }
  /* Welche Musik passt zur Lage? */
  function wahl(L) { if (L.wal) return "wal"; if (L.sieg) return "sieg"; if (L.boss) return L.schluss && (art === "finale" || art === "schluss") ? cur.d === 1 && cur.pos >= 36 * TAKT || art === "schluss" ? "schluss" : "finale" : L.letzte ? "finale" : "boss"; if (L.flucht) return "flucht"; if (L.kurs) return "kurs"; return art === "flug" || art === "sieg" || art === "nach" ? art : art ? "nach" : "flug"; }
  function takt() { var m = PX.inst ? PX.inst.mode : "menu", L = M.quelle && M.quelle(), n = ac.currentTime; if (!buf[0] || !L) return; if (D.hidden) { zu(K.aus.gain, 0, .05); return; }
    var TI = (m === "menu" || M.kino) && M.titel, TN = TI && !da(TI) ? "film" : TI /* Datei noch nicht da: ruhiges Stück aus flug.mp3 */; if (m === "closed" || m === "menu" && !TI) { zu(K.aus.gain, 0, .3); if (cur && m === "closed") { halt(cur, n + .5); cur = null; } return; }
    var spielt = m === "play", dt = Math.min(.2, n - zeit), w, A, q; zeit = n; lage = L; if (n <= 0 || ac.state !== "running") return;
    if (spielt) { if (L.hearts < herz) treffer = 1; if (L.bombs < bomb) duck = 1; herz = L.hearts; bomb = L.bombs; } treffer = Math.max(0, treffer - dt * 1.1); duck = Math.max(0, duck - dt * 1.4);
    /* Tempo: nur die Zeitlupe bremst */
    var R = spielt && L.slow > 0 ? .8 : 1; if (cur) { if (n > cur.t) { cur.pos += (n - cur.t) * rate; cur.t = n; } if (rate !== R) { rate += (R - rate) * .16; if (Math.abs(R - rate) < .002) rate = R; cur.s.playbackRate.setValueAtTime(rate, n); } } else rate = R;
    if (!art || !cur) start(TI ? TN : "flug", n + .06);
    else if (n >= cur.t - .001) { A = TI ? TN : spielt ? wahl(L) : art; if (!da(A)) A = art;
      if (A !== art) { q = TAKT / 4 * ART[A].q; w = (Math.ceil((cur.pos + .03) / q) * q - cur.pos) / rate; if (w < .13) start(A, n + w); }
      if (A === art && (w = (cur.bis - cur.pos) / rate) < .13 && cur.t <= n) { if (!list.length) list = plan(art).w.slice(); spiel(list.shift(), n + Math.max(.01, w)); } }
    if (cur && !TI && K.ein !== K.tief) SPUR.plan(cur, L, TAKT, rate, n);
    zu(K.tief.frequency, TI ? (M.titel === "film" ? 5200 : M.titel === "outro" ? 6500 : 16000) : !spielt ? 520 : treffer > .35 ? 700 : L.slow > 0 ? 2400 : 16000, treffer > .9 ? .02 : .16); zu(K.aus.gain, LAUT * M.laut * (TI ? .85 * M.pegel : !spielt ? .5 : (1 - duck * .6) * (art === "wal" || L.jagd ? 1.35 : cur && cur.d === 3 ? 1.5 : 1)), duck > .9 ? .02 : .12); }
  M.info = function () { return { art: art, datei: cur && cur.d, takt: cur && +(cur.pos / TAKT).toFixed(2), rate: rate, buf: buf.length, vor: vor, fehler: fehler }; };
  /* Stelle der Musik in Schlägen (null = keine Musik), für Laserschranken im Takt */
  M.schlag = function () { return cur && ac && ac.state === "running" ? (cur.pos + Math.max(0, ac.currentTime - cur.t) * rate) / (TAKT / 4) : null; };
  M.laeuft = function () { return !!cur && !!buf[1]; };
  return M;
})();
