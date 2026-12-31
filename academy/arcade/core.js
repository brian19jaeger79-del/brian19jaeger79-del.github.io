/* Lerngalaxie Academy – Arcade: Lumina, Freischaltungen, Shop, Spielzeit und persönlicher Code
   Eingebunden in der Academy, in den Arcade-Spielen und (über /warp-in.js) auf allen Lernseiten angemeldeter Lernender.

   LUMINA sind die einzige Währung (bis 23.12.2026 „Sternen-Staub“). Es gibt sie NUR fürs Lernen; ausgegeben werden sie für Spiele (GAMES) oder im Shop (SHOP).
   Werte in VALUES. Jede Aufgabe zählt über einen Schlüssel, Wiederholungen bringen weniger:
     x:<raum>                Escape Room beendet (mind. 15 Minuten gespielt) – auch über einen Team-Code (siehe redeem)
     g:<seite/thema/level>   je 10 richtig gelöste Sätze, je schwerer das Level, desto mehr (LEVELS)
     v:<vokabelthema>        je 12 gekonnte Wörter (mindestens einmal richtig); eigene Themen („own-…“) zählen nicht
     t:<vokabelthema>        Vokabeltest: ab 50 % Stufe 1, ab 80 % Stufe 2
     w:<code>                Schreibauftrag abgegeben
     a:<trainer>             großer Trainer-Auftrag (ganzer Text mit Rückmeldung, Hörverstehen ab 50 %)
     b:<trainer>             kleiner Trainer-Auftrag (einzelne Station, Quiz, Gürtel)
     d:voc                   Tagesziel im Vocab Voyager erreicht (einmal pro Tag)
     m:<seite>               alt (5 Minuten auf einer Trainingsseite) – wird nicht mehr vergeben, Verdientes bleibt
   a und b meldet die Seite selbst mit LWTask("a:ta", "<eindeutig>") (warp-in.js); jede Kennung zählt nur einmal.
   GEGEN FARMEN: kleine Übungen (SMALL) bringen zusammen höchstens SMALL_DAY am Tag. Was darüber liegt, wird am nächsten Tag gutgeschrieben.
   Anzeige auf den Übungsseiten: here(), gramLine(), smallLeft().
   SPIELE: Der erste Tag mit jedem Spiel ist gratis (tr), danach leiht man es für einen Tag (rent in GAMES; rt = zuletzt geliehen am, rl = wie oft). Spiele bringen nur Rekorde. SPIELZEIT pro Tag: Einstellung „ar-<Klasse>“, Standard PLAY_MIN Minuten.
   SHOP: alles nur Optik. gold: 1 = braucht zusätzlich GOLD_DUST insgesamt verdienten Lumina.
     Gespeichert: by = Gekauftes, fr = davon noch mit den früheren Arcade-Chips bezahlt (kostet keinen Staub), on = angezogen, ot = wann zuletzt gewechselt.
     Kontostand = verdient minus Preise. Preise deshalb nur mit Bedacht ändern.

   STERNENHOF: Der Bauernhof hat einen eigenen, dauerhaften Stand („aca-hof“, bei Lehrkräften „aca-hof-lk“) mit eigenen Münzen, die nichts mit Lumina zu tun haben.
     Mit Code liegt er als eigene Zeile keyOf("hof:" + Code) im selben Raum; bei zwei Ständen gewinnt der mit mehr Hofpunkten (x), bei Gleichstand der neuere (at).

   SPEICHER: „aca-arc“ = Stand der Person, „aca-arc-seen“ = was auf diesem Gerät schon gezählt wurde.
   Mit dem persönlichen Code (z. B. KOMET-47) liegt der Stand zusätzlich im Escape-Room-Script, Raum „arcade-<Klasse>“,
   ohne Namen. Stände werden zusammengeführt (immer der höhere Wert), es geht also nichts verloren.
   KLASSE: Academy-Einstellung „ar-<Klasse>“ (in „Meine Academies“): "zu" = Spiele gesperrt (Outfits usw. gehen weiter), "zeit:30" = Spielzeit pro Tag in Minuten, "zeit:0" = ohne Limit,
   "uhr:480-885" = das Limit gilt nur von 8:00 bis 14:45 Uhr (Minuten seit Mitternacht; fehlt = PLAY_WIN), "uhr:0-1440" = den ganzen Tag. Außerhalb ist die Spielzeit frei und wird nicht gezählt.
   "best:0" = keine Bestenliste für diese Klasse (fehlt = an).
   Das Limit gilt nur an Schultagen: Wochenenden, Feiertage und Ferien in NRW sind immer frei (schoolDay, FERIEN). */
(function () {
  "use strict";
  if (window.ARC) return;
  var DEMO = !!window.__DEMO_MODE__, BASE = DEMO ? "/demo" : "";
  var API = window.ER_API || "https://script.google.com/macros/s/AKfycbyW2AUqQaOUYNukqbZRJ2twrAwBbTyzFmUTBi3DvuWqcy3OeU6_U5TIUXd42b-YMJq4/exec";
  var TOOLS = window.LW_TOOLS_API || "https://script.google.com/macros/s/AKfycbzQBfwrQ2E-7wpzvCrNYM_j0jGOEIhP2y-BaULryU-rTfek6Pl3SYUnadO587SkIx6UwA/exec";
  if (DEMO) window.LW_TOOLS_API = TOOLS;  /* damit demo-mode.js die Bestenliste auch auf den Spielseiten simuliert */
  var VALUES = { x: [100, 25], g: [10, 5], v: [10, 5], t: [10, 10], w: [60], a: [25, 25], b: [10, 10], d: [5, 5], m: [10] };  /* erstes Mal, danach (fehlt = nur einmal) */
  var LEVELS = [[5, 3], [8, 4], [10, 5]];  /* Grammatik: leicht, mittel, schwer */
  var SMALL = /^[gvtbd]:/, SMALL_DAY = 60;
  var PLAY_MIN = 20, PLAY_WIN = [480, 885];
  var GAMES = [
    { id: "kometenritt", icon: "☄️", title: "Kometenritt", info: "Halte gedrückt und steig auf, lass los und sink. Bring den kleinen Kometen Juno durch die Kristallschlucht.", rent: 5, ready: true },
    { id: "paper-garden", icon: "🌸", title: "Paper Garden", info: "Zerschneide englische Wörter auf Papierblüten mit einem Lichtstrich, genau an der richtigen Stelle. Jeder gute Schnitt lässt deinen Garten wachsen.", rent: 5, ready: true },
    { id: "sternenhagel", icon: "🚀", title: "Sternenhagel", info: "Weltraum-Shooter wie am Spielautomaten: Weich dem Kugelhagel aus, sammle Extrawaffen und zerlege die Bosse.", rent: 8, ready: true },
    { id: "zuckersturz", icon: "🍬", title: "Zuckersturz", info: "Süßigkeiten purzeln vom Himmel: Stapel sie zu vollen Reihen. Sechs Etappen mit Keksen, steigender Schokolade, frechen Lollis und einem Turm, der im Zuckernebel verschwindet.", rent: 6, ready: true },
    { id: "station-schabernack", icon: "🛸", title: "Station Schabernack", info: "24 Räume voller Gemeinheiten in drei Etappen: Böden verschwinden, Türen laufen weg, dein eigener Schatten jagt dich. Schaffst du es bis zum großen Finale?", rent: 8, ready: true },
    { id: "imbiss", icon: "🍜", title: "Imbiss am Ende der Milchstraße", info: "Koche für hungrige Aliens, verteidige das Dach gegen Asteroiden und baue deinen Imbiss aus.", rent: 10, ready: true },
    { id: "neon-drift", icon: "🏎️", title: "Neon Drift", info: "Straßenrennen mit Drift und Boost: Überhol sieben Gegner und bau dein Auto um. Elf Strecken von Münster bis zur Sternenflut, dazu Rennoptionen mit Takedowns.", rent: 8, ready: true, zeit: true },
    { id: "sternenhof", icon: "🐄", title: "Sternenhof", info: "Dein eigener Bauernhof auf einem kleinen Planeten: säen, ernten, Weltraumtiere füttern und den Hof ausbauen. Er bleibt gespeichert und wächst auch weiter, wenn du nicht da bist.", rent: 5, ready: true, nohs: true },
  ];
  /* Shop: Kürzel vor dem Punkt = Art (o Outfit, w Welt, s Raumschiff). Kürzel nie ändern, sie stehen in den Spielständen. r, m und t sind verbraucht (frühere Spiele und die früheren Titel, Käufe stehen noch in alten Ständen und kosten nichts mehr) und werden nicht neu vergeben. Ebenso c.quak (Enten-Auto, bis 30.12.2026): Wer es gekauft hatte, bekommt die Lumina dadurch zurück. */
  var GOLD_DUST = 300;
  var SHOP = [
    ["o.streifen", "Hotdog-Matrose", 35], ["o.tarn", "Expedition", 35], ["o.silber", "Silber", 35], ["o.hase", "Hase", 40], ["o.leopard", "Leopard", 40], ["o.fussball", "Anpfiff", 40],
    ["o.regenbogen", "Regenbogen", 40], ["o.strand", "Strandurlaub", 40], ["o.doener", "Döner-Pause", 40], ["o.weihnachten", "Weihnachten", 40], ["o.gaming", "Gaming", 45], ["o.nacht", "Nachtmission", 45],
    ["o.ritter", "Ritter", 45], ["o.dino", "Dino", 50], ["o.galaxie", "Galaxie", 50], ["o.gold", "Pures Gold", 150, 1],
    ["w.herbst", "Herbstwelt", 70], ["w.strand", "Strandplanet", 70], ["w.mondnacht", "Mondnacht", 75], ["w.kirsch", "Kirschblüten", 75], ["w.winter", "Winterdorf", 80], ["w.zucker", "Süßigkeitenwelt", 80],
    ["w.eisringe", "Eisringe", 85], ["w.dschungel", "Dschungelplanet", 85], ["w.neonstadt", "Neonstadt", 95], ["w.glut", "Glutwelt", 95], ["w.unterwasser", "Unterwasserwelt", 100], ["w.riss", "Weltenriss", 100], ["w.elben", "Elbenwald", 100], ["w.loch", "Schwarzes Loch", 100 /* , 0, 1 = kommt bald */], ["w.schlacht", "Sternenschlacht", 150],
    ["s.pfeil", "Roter Pfeil", 6], ["s.biene", "Brummer", 8], ["s.ufo", "Untertasse", 10], ["s.hai", "Sternenhai", 10], ["s.rakete", "Retro-Rakete", 12], ["s.pizza", "Pizzablitz", 15], ["s.gold", "Goldener Falke", 50, 1],
    /* Modelle für die Spiele: k Kometen, z Süßigkeiten (Zuckersturz, zuckersturz/steine.js), b Avatare, i Imbiss, l Lichtspuren (Paper Garden), c Autos (Neon Drift, neon-drift/models.js) – gezeichnet in modelle.js bzw. kometenritt/art */
    ["k.rubin", "Rubin", 6], ["k.rosen", "Rosenquarz", 6], ["k.amethyst", "Amethyst", 8], ["k.smaragd", "Smaragd", 8], ["k.nacht", "Nachtkomet", 10], ["k.gold", "Goldstück", 15],
    ["z.lakritz", "Lakritzkonfekt", 6], ["z.eis", "Wassereis", 6], ["z.macaron", "Macarons", 8], ["z.donut", "Donuts", 10], ["z.gold", "Goldpapier", 15],
    ["b.kuerbis", "Kürbiskopf", 6], ["b.pinguin", "Pinguin", 6], ["b.katze", "Bordkatze", 8], ["b.astro", "Astronaut", 8], ["b.ninja", "Ninja", 10], ["b.pirat", "Pirat", 10],
    ["i.ozean", "Ozeanbude", 5], ["i.minze", "Minzbude", 5], ["i.watte", "Zuckerwatte", 6], ["i.lava", "Lavagrill", 6], ["i.regenbogen", "Regenbogenbude", 10],
    ["l.rosen", "Rosenlicht", 5], ["l.mond", "Mondlicht", 5], ["l.farn", "Waldlicht", 6], ["l.glut", "Abendglut", 8], ["l.nacht", "Sternennacht", 10],
    /* seit 28.12.2026 neue Autos (Neon Drift Version 26). Die Kürzel sonne, kugel, bus, wueste, rallye, kombi, nacht, blaulicht, klassik, keil und schwebe sind verbraucht: Käufe stehen noch in alten Ständen, kosten nichts mehr und werden nicht neu vergeben. */
    ["c.p206", "Éclair 206", 6], ["c.sti", "Hayate STI", 8], ["c.m46", "Isar M46", 8], ["c.rotor", "Rotor Seven", 10], ["c.raijin", "Raijin R", 10], ["c.tora", "Tora GT", 10], ["c.apex", "Apex X-01", 15], ["c.vesper", "Vesper V8", 15], ["c.chronos", "Chronos 88", 15], ["c.ecto1", "Ecto-1", 15]
  ].map(function (a) { return { id: a[0], kind: a[0].charAt(0), key: a[0].slice(2), title: a[1], cost: a[2], gold: !!a[3], soon: !!a[4] }; });
  var WORDS = ["KOMET", "MOND", "MARS", "VENUS", "SATURN", "ORBIT", "NOVA", "STERN", "ROVER", "RAKETE", "NEBEL", "KRATER", "SONNE", "PLUTO", "TITAN", "ATLAS", "LUNA", "ASTRO", "GALAXIE", "METEOR", "PULSAR", "QUASAR", "APOLLO", "POLAR", "ZENIT", "KOSMOS", "SONDE", "MODUL", "FUNKE", "AURORA"];

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function jget(k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* Lehrkraft-Testmodus: alle fertigen Spiele offen, nichts wird gezählt. Echt: nur entsperrte Geräte. Demo: über „Alle Spiele testen“ (nur dieser Tab). */
  var teacher = !DEMO && !!raw("lw-teacher");
  if (DEMO) try { if (/[?&]arctest=1/.test(location.search)) sessionStorage.setItem("arc-test", "1"); teacher = sessionStorage.getItem("arc-test") === "1"; } catch (e) {}
  /* LEHRKRAFT SPIELT MIT (seit 25.12.2026): Auf jedem als Lehrkraft entsperrten Gerät ist alles offen und ohne Limit, und Rekorde zählen,
     egal ob das Spiel über den Reiter „Arcade“ der Startseite (?lg) oder über die Academy geöffnet wurde. In der Demo nur mit ?lg.
     LG_NAME = Anzeigename der Lehrkraft. Gespeichert wird einmal unter der eigenen „Klasse“ LG_KLASSE; hsMix setzt sie in JEDE Klassenliste ein,
     auch in künftige. LK = Rekorde zählen als Lehrkraft (eigener Stand „aca-arc-lk“), LG = kommt von der Startseite (Rücklinks dorthin). */
  var LG = /[?&]lg\b/.test(location.search) && (DEMO || teacher), LG_KLASSE = "lehrkraft", LG_NAME = DEMO ? "Demo-Lehrkraft" : "Mr. Jaeger", LK = LG || (teacher && !DEMO), STORE = LK ? "aca-arc-lk" : "aca-arc";
  if (LG) teacher = true;
  function klasse() { if (LG) return LG_KLASSE; try { return (teacher ? sessionStorage : localStorage).getItem("aca-klasse") || ""; } catch (e) { return ""; } }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function blank() { return { e: {}, un: [], tr: {}, rt: {}, rl: {}, hs: {}, code: "", by: [], fr: [], tc: [], pd: 0, ps: 0, sd: 0, sn: 0, on: {}, ot: 0, hp: 0 }; }
  /* Stände aus der Zeit mit Arcade-Chips (vor dem 23.12.2026): Gekauftes bleibt kostenlos erhalten, bestandene Tests zählen voll */
  function mig(s) {
    if (!(s.v >= 2)) { s.v = 2; s.fr = (Array.isArray(s.by) ? s.by : []).slice(); s.e = Object.assign({}, s.e);
      Object.keys(s.e).forEach(function (k) { if (k.charAt(0) === "t") s.e[k] = 2; }); delete s.ch; delete s.d; delete s.dn; }
    if (s.v < 3) { s.v = 3; s.un = []; s.tr = {}; s.rt = {}; s.rl = {}; } /* seit 23.12.2026 Leihen statt Freischalten: Ausgegebenes kommt zurück */
    return s; }
  function state() { var s = Object.assign(blank(), jget(STORE, {})); if (!Array.isArray(s.un)) s.un = []; if (!Array.isArray(s.by)) s.by = []; if (!Array.isArray(s.tc)) s.tc = []; mig(s); if (!s.on || typeof s.on !== "object") s.on = {}; if (LK && !s.hp) s.hp = 1;
    if (s.un.indexOf("ringdrift") >= 0) s.un = s.un.filter(function (x) { return x !== "ringdrift" && x !== "sternenhagel"; }).concat("sternenhagel"); /* Ringdrift wurde am 22.12.2026 durch Sternenhagel ersetzt */
    return s; }
  function worth(k, n) { var v = VALUES[k.charAt(0)], l = /^g:.*\/([0-2])$/.exec(k); if (l) v = LEVELS[+l[1]]; if (k.charAt(0) === "t") n = Math.min(n, 2); return !v || n < 1 ? 0 : v[0] + (n - 1) * (v[1] || 0); }
  function earned(s) { return Object.keys(s.e).reduce(function (a, k) { return a + worth(k, s.e[k]); }, 0) + (s.bonus || 0); }
  function cost(s) { return GAMES.reduce(function (a, g) { return a + ((s.rl || {})[g.id] || 0) * g.rent; }, 0) + SHOP.reduce(function (a, x) { return a + (s.by.indexOf(x.id) >= 0 && s.fr.indexOf(x.id) < 0 ? x.cost : 0); }, 0); }
  function dust(s) { s = s || state(); return Math.max(0, earned(s) - cost(s)); }

  function item(id) { return SHOP.find(function (x) { return x.id === id; }); }

  /* ---------- Was wurde auf diesem Gerät gelernt? → Anzahl pro Schlüssel ---------- */
  var GRAM = { "tense-quest": "jaegerTenseQuest.v1", "engineering-lab": "jaegerEngineeringLab.v2", "abitur-lab": "jaegerAbiturLab", "simple-past-quest": "jaegerPastQuest.v2" };
  var ROOMS = /^\/(grand-theft-|christmas-carol|slay-the-dragon|circle-protocol|doom-loop|whats-yours-is-mine|the-vanishing-pattern|lab-lockdown|romeo-and-juliet)/;
  function counts() {
    var c = {}, add = function (k, n) { if (n > 0) c[k] = n; };
    var R = jget("aca-rooms", {}); Object.keys(R).forEach(function (r) { add("x:" + r, R[r]); });
    Object.keys(GRAM).forEach(function (pg) { var s = (jget(GRAM[pg], null) || {}).solved || {}, t = {};
      Object.keys(s).forEach(function (k) { if (s[k]) { var q = k.split("-"), id = pg + "/" + q[0] + "/" + q[1]; t[id] = (t[id] || 0) + 1; } });
      Object.keys(t).forEach(function (id) { add("g:" + id, /\/story\//.test(id) ? t[id] : Math.floor(t[id] / 10)); }); });
    var V = jget("aca-voc", null) || {}, w = {};
    Object.keys(V.w || {}).forEach(function (k) { var p = k.split("|")[0]; if (/^own-/.test(p) || !V.w[k] || !(V.w[k].b >= 1)) return; w[p] = (w[p] || 0) + 1; });
    Object.keys(w).forEach(function (p) { add("v:" + p, Math.floor(w[p] / 12)); });
    Object.keys(V.best || {}).forEach(function (p) { if (!/^own-/.test(p)) add("t:" + p, +V.best[p] >= 80 ? 2 : +V.best[p] >= 50 ? 1 : 0); });
    Object.keys(jget("sw-done", {}) || {}).forEach(function (k) { add("w:" + k, 1); });
    var A = jget("aca-tasks", {}) || {}, z = {}; Object.keys(A).forEach(function (k) { var p = k.split("|")[0]; if (/^[abd]:/.test(p)) z[p] = (z[p] || 0) + 1; }); Object.keys(z).forEach(function (p) { add(p, z[p]); });
    return c;
  }
  /* Neues gutschreiben. Gibt den Zuwachs an Lumina zurück. */
  function collect() {
    if (teacher) return 0;
    var c = counts(), seen = jget("aca-arc-seen", {}), s = state(), before = earned(s), ch = false;
    if (!seen._2) { /* Umstellung: schon Gezähltes unter den neuen Schlüsseln merken, damit nichts doppelt zählt */
      if (Object.keys(seen).length) Object.keys(c).forEach(function (k) { if (k.charAt(0) === "g") { if (seen[k.replace(/\/\d+$/, "")]) seen[k] = c[k]; } else if (k.charAt(0) === "t" && seen[k]) seen[k] = 2; });
      seen._2 = 1; jset("aca-arc-seen", seen); }
    var t = today(); if (s.sd !== t) { s.sd = t; s.sn = 0; }
    Object.keys(c).forEach(function (k) { var d = c[k] - (seen[k] || 0), once = VALUES[k.charAt(0)].length < 2;
      while (d-- > 0) { var n = once ? 1 : (s.e[k] || 0) + 1, g = worth(k, n) - worth(k, s.e[k] || 0);
        if (SMALL.test(k)) { if (s.sn + g > SMALL_DAY) break; s.sn += g; }
        ch = true; seen[k] = (seen[k] || 0) + 1; s.e[k] = n; } });
    if (!ch) return 0;
    jset("aca-arc-seen", seen); put(s);
    var plus = earned(s) - before; if (plus > 0) toast("+" + plus + (document.documentElement.lang === "en" ? " Lumina ✨" : " Lumina ✨")); return plus;
  }

  /* ---------- Anzeige auf den Übungsseiten ----------
     here(/^g:tense-quest\//) → { n: Kontostand, sum: insgesamt verdient }. Auf Lehrkraft-Geräten: was es für die Aufgaben auf dieser Seite gäbe. */
  function here(re) { var s = state(); if (!teacher) return { n: dust(s), sum: earned(s) };
    var c = counts(), x = Object.keys(c).reduce(function (a, k) { return a + (re.test(k) ? worth(k, c[k]) : 0); }, 0); return { n: x, sum: x }; }
  function smallLeft() { var s = state(); return teacher ? SMALL_DAY : Math.max(0, SMALL_DAY - (s.sd === today() ? s.sn || 0 : 0)); }
  /* Grammatikseiten (englisch): Zeile nach einem richtig gelösten Satz; vor collect() aufrufen. fresh = Satz war noch nicht gelöst */
  function gramLine(pg, topic, level, fresh) {
    var id = "g:" + pg + "/" + topic + "/" + level, story = topic === "story", u = story ? 1 : 10, s = (jget(GRAM[pg], null) || {}).solved || {}, pre = topic + "-" + level;
    var n = Object.keys(s).filter(function (k) { return s[k] && (k === pre || k.indexOf(pre + "-") === 0); }).length, got = teacher ? 0 : jget("aca-arc-seen", {})[id] || 0, m = Math.floor(n / u);
    if (!fresh) return "You have already collected this one. New " + (story ? "stories" : "sentences") + " bring Lumina ✨";
    if (m < got || (m === got && n % u === 0)) return "You already have the Lumina for this ✨";
    if (n % u === 0) { var g = worth(id, m) - worth(id, m - 1); return smallLeft() < g ? "Daily limit reached: these Lumina arrive tomorrow ✨" : "+" + g + " Lumina ✨"; }
    var r = u - n % u; return r + " more " + (r === 1 ? "sentence" : "sentences") + " until +" + (worth(id, m + 1) - worth(id, m)) + " Lumina ✨"; }

  /* ---------- Speichern und zusammenführen ---------- */
  var subs = [];
  function put(s, quiet) { jset(STORE, s); if (!quiet) pushSoon(); subs.forEach(function (f) { try { f(s); } catch (e) {} }); }
  function merge(a, b) { /* höherer Wert gewinnt */
    b = mig(Object.assign({}, b)); var o = Object.assign(blank(), a), k; o.e = Object.assign({}, a.e); o.hs = Object.assign({}, a.hs);
    for (k in b.e || {}) o.e[k] = Math.max(o.e[k] || 0, +b.e[k] || 0);
    for (k in b.hs || {}) o.hs[k] = Math.max(o.hs[k] || 0, +b.hs[k] || 0);
    o.un = a.un.concat((b.un || []).filter(function (x) { return a.un.indexOf(x) < 0; }));
    var y, tr = Object.assign({}, a.tr), rt = Object.assign({}, a.rt), rl = Object.assign({}, a.rl); for (y in b.tr || {}) tr[y] = tr[y] ? Math.min(tr[y], b.tr[y]) : b.tr[y]; for (y in b.rt || {}) rt[y] = Math.max(rt[y] || 0, b.rt[y]); for (y in b.rl || {}) rl[y] = Math.max(rl[y] || 0, b.rl[y]); o.tr = tr; o.rt = rt; o.rl = rl;
    var bb = Array.isArray(b.by) ? b.by : []; o.by = (a.by || []).concat(bb.filter(function (x) { return (a.by || []).indexOf(x) < 0; }));
    var bf = b.fr || []; o.fr = o.by.filter(function (x) { return (a.fr || []).indexOf(x) >= 0 || bf.indexOf(x) >= 0; }); o.tc = join(a.tc, b.tc);
    if ((+b.ot || 0) > (a.ot || 0)) { o.on = b.on || {}; o.ot = +b.ot; }
    o.hp = a.hp || +b.hp || 0; o.sg = tops(a.sg, b.sg);
    o.bonus = Math.max(a.bonus || 0, +b.bonus || 0) || undefined;
    if ((b.pd || 0) > (a.pd || 0)) { o.pd = b.pd; o.ps = b.ps; } else if (b.pd === a.pd) o.ps = Math.max(a.ps || 0, b.ps || 0);
    if ((b.sd || 0) > (a.sd || 0)) { o.sd = b.sd; o.sn = b.sn; } else if (b.sd === a.sd) o.sn = Math.max(a.sn || 0, b.sn || 0);
    return o; }
  function tops(a, b) { var o = Object.assign({}, a), k; for (k in b || {}) o[k] = Math.max(o[k] || 0, +b[k] || 0); return o; }
  function join(a, b) { a = a || []; return a.concat((b || []).filter(function (x) { return a.indexOf(x) < 0; })); }
  function room() { return "arcade-" + (klasse() || "alle"); }
  function keyOf(code) { var h = 5381, t = "arc:" + code; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return "a" + h.toString(36) + "-" + t.length; }
  function norm(code) { var m = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^([A-Z]+)(\d{2})$/); return m && WORDS.indexOf(m[1]) >= 0 ? m[1] + "-" + m[2] : ""; }
  function call(url, opt, ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms || 20000);
    return fetch(url, Object.assign({ signal: ctl.signal }, opt)).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function teams(r) { return call(API + "?room=" + (r || room()) + "&action=teams", { cache: "no-store" }).then(function (j) { if (!j || !j.ok) throw new Error("Keine Verbindung"); return j.teams || []; }); }
  function read(t) { try { return JSON.parse(t.message); } catch (e) { return null; } }
  var timer = 0, dirty = false;
  function push(last) {
    clearTimeout(timer); var s = state(); if (teacher || !s.code) return Promise.resolve();
    var o = Object.assign({}, s); delete o.code; delete o.hq; var msg = JSON.stringify(o); if (msg.length > 8900) { delete o.hs; msg = JSON.stringify(o); }
    dirty = false;
    return call(API + "?room=" + room(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: !!last && !DEMO,
      body: JSON.stringify({ action: "save", team: { teamId: keyOf(s.code), team: "Arcade", message: msg, points: earned(s), updatedAt: Date.now() } }) })
      .then(function (j) { if (!j || !j.ok) dirty = true; }).catch(function () { dirty = true; });
  }
  function pushSoon() { dirty = true; clearTimeout(timer); timer = setTimeout(push, 2500); }
  /* Stand vom Script holen (z. B. auf dem Handy weitergespielt) */
  function pull() { var s0 = state(); if (teacher || !s0.code) return Promise.resolve();
    return teams().then(function (l) { var t = l.find(function (x) { return x.teamId === keyOf(s0.code); }), r = t && read(t), s = state(); if (r && s.code === s0.code) put(merge(s, r), true); if (s.code === s0.code) takeHof(l, s.code); }); }
  /* ---------- Sternenhof: eigener Spielstand ---------- */
  var HOF = teacher ? "aca-hof-lk" : "aca-hof", hofOk = false, hofDirty = false, hofAt = 0, hofSubs = [];
  function hof() { var h = jget(HOF, null); return h && h.v ? h : null; }
  function hofBetter(a, b) { if (!a || !b || !b.v) return a || (b && b.v ? b : null); return (b.x || 0) !== (a.x || 0) ? ((b.x || 0) > (a.x || 0) ? b : a) : (b.at || 0) > (a.at || 0) ? b : a; }
  function saveHof(h) { h.at = Date.now(); jset(HOF, h); hofDirty = true; }
  /* Stand aus dem Script übernehmen, wenn er weiter ist; own = der Hof auf diesem Gerät gehört zu einem anderen Code und zählt nicht */
  function takeHof(l, code, own) { var t = l.find(function (x) { return x.teamId === keyOf("hof:" + code); }), r = t && read(t), h = own ? null : hof(), b = hofBetter(h, r); hofOk = true;
    if (b !== h) { if (b) jset(HOF, b); hofSubs.forEach(function (f) { try { f(b); } catch (e) {} }); } else if (own) { try { localStorage.removeItem(HOF); } catch (e) {} } hofDirty = !!b && b === h && !(r && r.at === h.at); }
  function pushHof(last) { var s = state(), h = hof(); if (teacher || !s.code || !h || !hofDirty) return Promise.resolve(); if (!hofOk) { hofAt = Date.now(); return last ? Promise.resolve() : pull().catch(function () {}); }
    hofDirty = false; hofAt = Date.now(); return call(API + "?room=" + room(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: !!last && !DEMO, body: JSON.stringify({ action: "save", team: { teamId: keyOf("hof:" + s.code), team: "Sternenhof", message: JSON.stringify(h), updatedAt: Date.now() } }) })
      .then(function (j) { if (!j || !j.ok) hofDirty = true; }).catch(function () { hofDirty = true; }); }
  /* neuer Code: freies Wort + Zahl suchen und sofort sichern */
  function newCode() {
    if (state().code) return Promise.resolve(state().code);
    return teams().then(function (l) { var used = {}, c, i = 0; l.forEach(function (x) { used[x.teamId] = 1; });
      do { c = WORDS[Math.floor(Math.random() * WORDS.length)] + "-" + (10 + Math.floor(Math.random() * 90)); } while (used[keyOf(c)] && ++i < 400);
      var s = state(); if (s.code) return s.code; s.code = c; put(s, true);
      return push().then(function () { if (dirty) { var z = state(); z.code = ""; put(z, true); throw new Error("Keine Verbindung"); } hofOk = true; hofDirty = !!hof(); pushHof(); return c; }); });
  }
  /* vorhandenen Code eingeben: gespeicherten Stand laden; ohne eigenen Code hier Gesammeltes kommt dazu */
  function useCode(input) {
    var c = norm(input); if (!c) return Promise.reject(new Error("Der Code sieht zum Beispiel so aus: KOMET-47"));
    return teams().then(function (l) { var t = l.find(function (x) { return x.teamId === keyOf(c); }), r = t && read(t);
      if (!r) throw new Error("Diesen Code gibt es in deiner Klasse nicht. Schau noch einmal genau hin.");
      var s = state(), o = mig(Object.assign(blank(), r)); if (!Array.isArray(o.by)) o.by = [];
      if (!s.code) { Object.keys(s.e).forEach(function (k) { o.e[k] = VALUES[k.charAt(0)] && VALUES[k.charAt(0)].length > 1 ? (o.e[k] || 0) + s.e[k] : 1; });
        Object.keys(s.tr).forEach(function (x) { o.tr[x] = o.tr[x] ? Math.min(o.tr[x], s.tr[x]) : s.tr[x]; }); Object.keys(s.rt).forEach(function (x) { o.rt[x] = Math.max(o.rt[x] || 0, s.rt[x]); }); Object.keys(s.rl).forEach(function (x) { o.rl[x] = (o.rl[x] || 0) + s.rl[x]; }); o.tc = join(o.tc, s.tc); if (o.pd === s.pd) o.ps = Math.max(o.ps || 0, s.ps || 0); else if ((s.pd || 0) > (o.pd || 0)) { o.pd = s.pd; o.ps = s.ps; }
        if (o.sd === s.sd) o.sn = Math.min(SMALL_DAY, (o.sn || 0) + (s.sn || 0)); else if ((s.sd || 0) > (o.sd || 0)) { o.sd = s.sd; o.sn = s.sn; }
        s.by.forEach(function (x) { if (o.by.indexOf(x) < 0) { o.by.push(x); if (s.fr.indexOf(x) >= 0) o.fr.push(x); } }); if ((s.ot || 0) > (o.ot || 0)) { o.on = s.on; o.ot = s.ot; } }
      if (!s.code) o.sg = tops(o.sg, s.sg); takeHof(l, c, !!s.code && s.code !== c); o.hp = s.hp || o.hp || 0; if (s.hq) o.hq = s.hq;
      o.code = c; put(o); return c; });
  }

  /* ---------- Team-Code: Lumina für alle im Escape-Room-Team ----------
     warp-in.js legt am Ende eines Raums einen Code an (Raum „arcade-team“: r = Escape Room, n = freie Plätze, at = Zeitpunkt). */
  function redeem(input) {
    var m = String(input || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^(?:TEAM)?([A-Z0-9]{5})$/), c = m && m[1];
    if (teacher) return Promise.reject(new Error("Als Lehrkraft sammelst du keine Lumina."));
    if (!c) return Promise.reject(new Error("Ein Team-Code sieht zum Beispiel so aus: TEAM-K7M3P"));
    if (state().tc.indexOf(c) >= 0) return Promise.reject(new Error("Diesen Team-Code hast du schon eingelöst."));
    return teams("arcade-team").then(function (l) { var id = keyOf("team:" + c), t = l.find(function (x) { return x.teamId === id; }), r = t && read(t), s = state();
      if (!r || !r.r || Date.now() - r.at > 14 * 864e5) throw new Error("Diesen Team-Code gibt es nicht oder er ist abgelaufen.");
      if (!(r.n > 0)) throw new Error("Dieser Team-Code wurde schon von allen im Team eingelöst.");
      if (s.tc.indexOf(c) >= 0) throw new Error("Diesen Team-Code hast du schon eingelöst.");
      return call(API + "?room=arcade-team", { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "save", team: { teamId: id, team: "Team-Code", message: JSON.stringify({ r: r.r, n: r.n - 1, at: r.at }), updatedAt: Date.now() } }) })
        .then(function (j) { if (!j || !j.ok) throw new Error("Keine Verbindung. Versuch es gleich noch einmal.");
          var s = state(), before = earned(s), k = "x:" + r.r; s.e[k] = (s.e[k] || 0) + 1; s.tc = s.tc.concat(c).slice(-40); put(s); return earned(s) - before; }); });
  }

  /* ---------- Spielzeit pro Tag ---------- */
  function rules(cfg) { var c = ((cfg || jget("aca-cfg", {}) || {})["ar-" + klasse()]); return Array.isArray(c) ? c : []; }
  function limit() { if (teacher) return 0; var m = rules().map(function (x) { return /^zeit:(\d+)$/.exec(x); }).filter(Boolean)[0]; return m ? +m[1] : PLAY_MIN; }  /* Minuten, 0 = ohne Limit */
  function playWin() { var m = rules().map(function (x) { return /^uhr:(\d+)-(\d+)$/.exec(x); }).filter(Boolean)[0]; return m ? [+m[1], +m[2]] : PLAY_WIN; }
  /* Ferien in NRW, erster und letzter Tag (Quelle: Ferienordnung, BASS 14-12 / bass.schule.nrw/191.htm, Stand 24.12.2026). Ab August 2030 ergänzen. */
  var FERIEN = ["2026-12-23/2027-01-06", "2027-03-22/2027-04-03", "2027-05-18/2027-05-18", "2027-07-19/2027-08-31", "2027-10-23/2027-11-06", "2027-12-24/2028-01-08", "2028-04-10/2028-04-22", "2028-07-10/2028-08-22", "2028-10-23/2028-11-04", "2028-12-21/2029-01-05",
    "2029-03-26/2029-04-07", "2029-05-22/2029-05-22", "2029-07-02/2029-08-14", "2029-10-15/2029-10-27", "2029-12-20/2030-01-04", "2030-04-15/2030-04-27", "2030-06-24/2030-08-06"];
  var SCHULFREI = [];  /* bewegliche Ferientage der Schule, z. B. "2027-02-08" */
  function easter(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1); }
  function schoolDay(d) { if (d.getDay() % 6 === 0) return false; var two = function (n) { return ("0" + n).slice(-2); }, md = two(d.getMonth() + 1) + "-" + two(d.getDate()), iso = d.getFullYear() + "-" + md, e = easter(d.getFullYear());
    if (["01-01", "05-01", "10-03", "11-01", "12-25", "12-26"].indexOf(md) >= 0 || SCHULFREI.indexOf(iso) >= 0) return false;
    if ([-2, 1, 39, 50, 60].some(function (n) { return new Date(e.getFullYear(), e.getMonth(), e.getDate() + n).toDateString() === d.toDateString(); })) return false; /* Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag, Fronleichnam */
    return !FERIEN.some(function (f) { return iso >= f.slice(0, 10) && iso <= f.slice(11); }); }
  function inWin() { var d = new Date(); if (!schoolDay(d)) return false; var n = d.getHours() * 60 + d.getMinutes(), w = playWin(); return n >= w[0] && n < w[1]; }
  /* Uhrzeit, ab der heute ohne Limit gespielt werden kann, z. B. "14:45" ("" = gilt bis Mitternacht oder gerade kein Limit) */
  function freeAt() { var w = playWin(); return !limit() || !inWin() || w[1] >= 1440 ? "" : Math.floor(w[1] / 60) + ":" + ("0" + w[1] % 60).slice(-2); }
  function playLeft() { var l = limit(); if (!l || !inWin()) return Infinity; var s = state(); return Math.max(0, l * 60 - (s.pd === today() ? s.ps || 0 : 0)); }  /* Sekunden */
  function addPlay(sec) { if (teacher || !(sec > 0) || !inWin()) return; var s = state(), t = today(); if (s.pd !== t) { s.pd = t; s.ps = 0; } s.ps = Math.round(((s.ps || 0) + sec) * 10) / 10; jset(STORE, s); dirty = true; }

  /* ---------- Spiele ---------- */
  function game(id) { return GAMES.find(function (g) { return g.id === id; }); }
  /* Darf ich spielen? "test" = erster Tag gratis (noch nie gespielt), "today" = heute frei (Testtag oder geliehen), "rent" = erst leihen */
  function access(id) { if (teacher) return "today"; var s = state(), t = today(); return !s.tr[id] ? "test" : s.tr[id] === t || s.rt[id] === t ? "today" : "rent"; }
  /* Runde beginnt: startet beim ersten Mal den Gratis-Tag */
  function begin(id) { var a = access(id); if (a === "rent") return false; if (a === "test") { var s = state(); s.tr = Object.assign({}, s.tr); s.tr[id] = today(); put(s); } return true; }
  /* Etappen (Station Schabernack, Zuckersturz): höchste freigespielte Etappe, sg im Stand. Mit n wird sie gemerkt, sinkt aber nie */
  function stage(id, n) { var s = state(), v = (s.sg || {})[id] || 0; if (n > v) { s.sg = Object.assign({}, s.sg); s.sg[id] = v = n; put(s); } return v; }
  function rent(id) { var g = game(id), s = state(); if (!g || access(id) !== "rent" || dust(s) < g.rent) return false; s.rt = Object.assign({}, s.rt); s.rl = Object.assign({}, s.rl); s.rt[id] = today(); s.rl[id] = (s.rl[id] || 0) + 1; put(s); return true; }
  /* ---------- Shop ---------- */
  function owns(id) { return teacher || state().by.indexOf(id) >= 0; }
  /* Was fehlt zum Kauf? "" = kaufbar, "own", "soon", "gold" (goldene Stücke), "dust" (zu wenig Lumina) */
  function why(id) { var x = item(id), s = state(); return !x || x.soon ? "soon" : owns(id) ? "own" : x.gold && earned(s) < GOLD_DUST ? "gold" : dust(s) < x.cost ? "dust" : ""; }
  function buy(id) { if (teacher || why(id)) return false; var s = state(); s.by.push(id); s.on = Object.assign({}, s.on); s.on[id.charAt(0)] = id.slice(2); s.ot = Date.now(); put(s); return true; }
  /* anziehen; key "" = Original. Lehrkräfte probieren nur in diesem Tab. */
  function wear(kind, key) { if (key && (!owns(kind + "." + key) || (item(kind + "." + key) || { soon: 1 }).soon)) return false;
    if (teacher) { var w = worn(); w[kind] = key; try { sessionStorage.setItem("arc-try", JSON.stringify(w)); } catch (e) {} subs.forEach(function (f) { try { f(state()); } catch (e) {} }); return true; }
    var s = state(); s.on = Object.assign({}, s.on); if (key) s.on[kind] = key; else delete s.on[kind]; s.ot = Date.now(); put(s); return true; }
  function worn() { if (teacher) { try { return JSON.parse(sessionStorage.getItem("arc-try") || "{}") || {}; } catch (e) { return {}; } }
    var s = state(), o = {}; Object.keys(s.on).forEach(function (k) { var id = k + "." + s.on[k], x = item(id); if (x && !x.soon && s.by.indexOf(id) >= 0) o[k] = s.on[k]; }); return o; }
  /* Neon Drift: Bestenliste mit Bestzeit je Strecke, getrennt ohne und mit Takedowns (Spiel mit zeit: true in GAMES).
     Das Script kennt nur „mehr ist besser“. Deshalb steht jede Zeit als Zahl darin: (400000 − Hundertstelsekunden) × 10 + Nummer des Autos.
     Kennung je Liste: nd-<Streckennummer>, mit Takedowns nd-<Streckennummer>-td. Neue Strecken und Autos jeweils hinten anhängen.
     Für die Autonummer gibt es nur eine Ziffer (das Script speichert ganze Zahlen). Die 9 teilen sich deshalb Chronos 88 (gerade Hundertstel) und Ecto-1 (ungerade);
     passt es nicht, wird die Zeit um eine Hundertstel aufgerundet. */
  var RENNEN = { namen: ["Nachtstadt", "Hafen", "Autobahn", "Industriegebiet", "Bergstraße", "Küstenstraße", "Skyline-Bucht", "Lichter von Münster", "Burg Mondfall", "Nullstadt", "Sternenflut"],
    folge: [7, 4, 0, 1, 2, 3, 5, 6, 8, 9, 10], autos: ["r32", "m46", "sti", "p206", "raijin", "tora", "rotor", "apex", "vesper", "chronos", "ecto1"],
    id: function (nr, td) { return "nd-" + (nr + 1) + (td ? "-td" : ""); },
    punkte: function (sek, auto) { var z = Math.round(sek * 100), k = Math.max(0, RENNEN.autos.indexOf(auto)); if (k > 8) { if (z % 2 !== k - 9) z++; k = 9; } return z > 0 && z < 400000 ? (400000 - z) * 10 + k : 0; },
    zeit: function (p) { return p > 0 ? (400000 - Math.floor(p / 10)) / 100 : 0; },
    auto: function (p) { var d = p % 10, k = RENNEN.autos[d === 9 ? 9 + (400000 - Math.floor(p / 10)) % 2 : d], x = item("c." + k); return k === "r32" ? "Rhein R32" : x && x.title || ""; },
    text: function (p) { var z = 400000 - Math.floor(p / 10), h = z % 100, s = Math.floor(z / 100); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) + "," + ("0" + h).slice(-2); } };
  /* Runde beendet: nur der Bestwert zählt */
  function finish(id, score) {
    if (teacher && !LK) return { best: score, record: false };
    var s = state(), rec = score > (s.hs[id] || 0); if (rec) s.hs[id] = score; put(s);
    return { best: s.hs[id] || score, record: rec };
  }
  /* ---------- Bestenliste (Anzeige: bestenliste.js, Script-Aktionen hsSave/hsTop/hsOut) ----------
     hp im Stand: 0 = noch nicht gefragt, 1 = macht mit, -1 = nein. hq = noch nicht gesendete Punkte (keine Verbindung). Spiele mit nohs (Sternenhof) stehen nicht in der Liste. Lehrkraft-Geräte: siehe LK. */
  function hsMe() { if (LK) { var i = raw("aca-lk-id"); if (!i) { i = "lk-" + Math.random().toString(36).slice(2, 12); try { localStorage.setItem("aca-lk-id", i); } catch (e) {} } return { id: i, n: LG_NAME }; }
    var m = jget("aca-me", null); return !teacher && m && m.id && m.n ? m : null; }
  function hsOn() { return LK || !!klasse() && rules().indexOf("best:0") < 0; }
  function hsCall(a, o) { var m = hsMe() || {}; return call(TOOLS, { method: "POST", keepalive: a === "hsSave" && !DEMO, body: JSON.stringify(Object.assign({ action: a, k: LK ? LG_KLASSE : klasse(), id: m.id, name: m.n }, o)) }).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "Keine Verbindung"); return j; }); }
  function hsFlush(a) { var q = Object.assign({}, state().hq);
    return hsCall("hsSave", { g: q, a: a }).then(function (j) { var s = state(), n = Object.assign({}, s.hq); Object.keys(q).forEach(function (k) { if (n[k] === q[k]) delete n[k]; }); if (Object.keys(n).length) s.hq = n; else delete s.hq; jset(STORE, s); return LK ? lkKeep(j) : hsMix(j); }); }
  /* Zeilen der Lehrkraft (kommen vom Script wie eine eigene Klasse), eine Minute gemerkt */
  var lkAt = 0, lkP = null;
  function lkKeep(j) { lkP = Promise.resolve(j); lkAt = Date.now(); return j; }
  function lkRows() { if (!lkP || Date.now() - lkAt > 60000) { lkAt = Date.now(); lkP = hsCall("hsTop", LK ? {} : { k: LG_KLASSE, name: "", id: "" }).catch(function () { lkP = null; return null; }); } return lkP; }
  /* Lehrkraft in eine Klassenliste einsetzen und Plätze neu zählen */
  function hsMix(j) { if (!j || j.off) return Promise.resolve(j); return lkRows().then(function (t) { if (!t || t.off) return j;
    ["kw", "ke"].forEach(function (l) { var K = Object.assign({}, j[l]), T = t[l] || {}; Object.keys(T).forEach(function (g) {
      var a = K[g] || { top: [], n: 0, me: null }, add = T[g].top || [], me = a.me && { s: a.me.s, r: a.me.r + add.filter(function (x) { return x.s > a.me.s; }).length };
      var top = a.top.concat(add).map(function (x) { return Object.assign({}, x); }).sort(function (x, y) { return y.s - x.s; }).slice(0, 10);
      top.forEach(function (x, i) { x.r = i && top[i - 1].s === x.s ? top[i - 1].r : i + 1; });
      if (LK && T[g].me) { var in10 = top.filter(function (x) { return x.me; })[0]; me = { s: T[g].me.s, r: in10 ? in10.r : a.n <= 10 ? a.top.filter(function (x) { return x.s > T[g].me.s; }).length + 1 : 0 }; }  /* 0 = hinter den besten 10, genauer Platz unbekannt */
      K[g] = { top: top, n: a.n + add.length, me: me || null }; }); j[l] = K; });
    /* Lehrkraft nicht unter den besten 10: als eigene Zeile darunter (lk), damit sie immer zu sehen ist. r 0 = Platz unbekannt */
    ["kw", "ke", "aw", "ae"].forEach(function (l) { var T = t[l.replace("a", "k")] || {}; Object.keys(T).forEach(function (g) { var q = (j[l] || {})[g], z = T[g].top[0]; if (!q || !z || q.top.some(function (x) { return x.k === LG_KLASSE; })) return;
      q.lk = { n: z.n, k: z.k, s: z.s, r: q.n <= 11 ? q.n : 0 }; }); });
    return j; }); }
  /* Liste holen. Lernende: eigene Klasse. Lehrkraft: k = Klasse, die sie ansehen möchte (ohne k nur „Alle Klassen“) */
  function hsTop(k) {
    if (!LK) return state().hp === 1 && hsMe() && Object.keys(state().hq || {}).length ? hsFlush() : hsCall("hsTop").then(hsMix);
    return (state().hp === 1 && Object.keys(state().hq || {}).length ? hsFlush() : lkRows()).then(function (t) { if (!t) throw new Error("Keine Verbindung");
      var s = state(), ch = false; Object.keys(t.ke || {}).forEach(function (g) { var m = t.ke[g].me; if (m && m.s > (s.hs[g] || 0)) { s.hs[g] = m.s; ch = true; } }); if (ch) jset(STORE, s);  /* Rekorde von anderen Geräten übernehmen */
      return !k ? t : hsCall("hsTop", { k: k, name: "", id: "" }).then(hsMix).then(function (j) { return j.off ? { ok: true, off: true, aw: t.aw, ae: t.ae } : Object.assign({}, j, { aw: t.aw, ae: t.ae }); }); }); }
  function hsQueue(id, n) { var s = state(); s.hq = Object.assign({}, s.hq); s.hq[id] = Math.max(s.hq[id] || 0, n); jset(STORE, s); }
  /* Runde melden. Ergebnis: null (macht nicht mit) oder { k: Platz in der Klasse, a: Platz in allen Klassen } für diese Woche */
  function hsRank(j, id) { var f = function (l) { return ((l || {})[id] || {}).me || null; }; return j.off ? null : { k: f(j.kw), a: f(j.aw) }; }
  function hsSend(id, n) { if (!hsOn() || !hsMe() || state().hp !== 1 || !(n > 0) || (game(id) || {}).nohs) return Promise.resolve(null); hsQueue(id, n); return hsFlush().then(function (j) { return hsRank(j, id); }); }
  /* mitmachen: bisherige Rekorde zählen für die ewige Liste, die gerade gespielte Runde (id, n) auch für diese Woche */
  function hsOld() { var h = Object.assign({}, state().hs); GAMES.forEach(function (g) { if (g.nohs || g.zeit) delete h[g.id]; }); return h; }
  function hsJoin(id, n) { if (!hsMe()) return Promise.reject(new Error("Nicht angemeldet")); if (id && n > 0) hsQueue(id, n); return hsFlush(hsOld()).then(function (j) { var s = state(); s.hp = 1; put(s, true); pushSoon(); return id ? hsRank(j, id) : j; }); }
  function hsNo() { var s = state(); s.hp = -1; put(s); }
  function hsOut() { return hsCall("hsOut").then(function () { lkP = null; var s = state(); s.hp = -1; delete s.hq; put(s); }); }
  function locked(cfg) { return !!klasse() && !teacher && rules(cfg).indexOf("zu") >= 0; }
  function checkLock() { return call(TOOLS, { method: "POST", body: JSON.stringify({ action: "acaCfgGet" }) }).then(function (j) { if (j && j.ok && j.cfg) jset("aca-cfg", j.cfg); return locked(); }).catch(function () { return locked(); }); }

  function toast(t) {
    if (!document.body) return; var d = document.createElement("div"); d.textContent = t; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;top:18px;transform:translate(-50%,-80px);z-index:2147480000;background:#193257;color:#ffe3b3;font:700 17px/1.2 system-ui,sans-serif;padding:13px 22px;border-radius:99px;box-shadow:0 10px 30px #0005;pointer-events:none;transition:transform .5s cubic-bezier(.2,1.3,.4,1)";
    document.body.appendChild(d); setTimeout(function () { d.style.transform = "translate(-50%,0)"; }, 30);
    setTimeout(function () { d.style.transform = "translate(-50%,-80px)"; setTimeout(function () { d.remove(); }, 600); }, 3600);
  }

  window.ARC = { GAMES: GAMES, RENNEN: RENNEN, VALUES: VALUES, LEVELS: LEVELS, PLAY_MIN: PLAY_MIN, freeAt: freeAt, schoolDay: schoolDay, SMALL_DAY: SMALL_DAY, here: here, smallLeft: smallLeft, gramLine: gramLine, BASE: BASE, DEMO: DEMO, teacher: teacher, lg: LG, lk: LK, state: state, dust: dust, collect: collect, game: game, access: access, begin: begin, stage: stage, rent: rent, finish: finish, hsOn: hsOn, hsTop: hsTop, hsSend: hsSend, hsJoin: hsJoin, hsNo: hsNo, hsOut: hsOut, hsName: function () { var m = hsMe(); return m ? m.n : ""; }, hsAsk: function () { return hsOn() && !!hsMe() && !state().hp; }, limit: limit, playLeft: playLeft, addPlay: addPlay, redeem: redeem,
    locked: locked, checkLock: checkLock, newCode: newCode, useCode: useCode, pull: pull, push: function (last) { pushHof(last); return push(last); }, klasse: klasse, toast: toast, onChange: function (f) { subs.push(f); },
    SHOP: SHOP, GOLD_DUST: GOLD_DUST, item: item, earned: function () { return earned(state()); }, hof: hof, saveHof: saveHof, onHof: function (f) { hofSubs.push(f); }, owns: owns, why: why, buy: buy, wear: wear, worn: worn,
    demoBonus: function (n) { if (!DEMO) return; var s = state(); s.bonus = (s.bonus || 0) + n; put(s); } };

  if (!teacher) {
    setTimeout(collect, 1500); setInterval(function () { if (!document.hidden) collect(); if (dirty && state().code && !document.hidden) push(); if (hofDirty && !document.hidden && Date.now() - hofAt > 60000) pushHof(); }, 15000);
    addEventListener("pagehide", function () { collect(); if (dirty) push(true); pushHof(true); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { collect(); if (dirty) push(true); pushHof(true); } });
  }
})();
