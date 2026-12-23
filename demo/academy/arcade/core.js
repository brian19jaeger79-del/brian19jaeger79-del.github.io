/* Lerngalaxie Academy – Arcade: Sternenstaub, Arcade-Chips, Freischaltungen und persönlicher Code
   Eingebunden in der Academy, in den Arcade-Spielen und (über /warp-in.js) auf allen Lernseiten angemeldeter Lernender.

   STERNENSTAUB (fürs Lernen) – Werte in VALUES. Jede Aufgabe zählt über einen Schlüssel, Wiederholungen bringen weniger:
     x:<raum>          Escape Room beendet (Meldung mit finishedAt, mind. 15 Minuten gespielt)
     g:<seite/thema>   je 10 richtig gelöste Sätze
     v:<vokabelthema>  je 12 neu kennengelernte Wörter (= eine Etappe)
     t:<vokabelthema>  Vokabeltest mit mindestens 50 %
     w:<code>          Schreibauftrag abgegeben
     m:<seite>         andere Trainingsseite 5 Minuten genutzt
   ARCADE-CHIPS (fürs Spielen) – Tageslimit CHIP_DAY; ausgegeben werden sie im Chip-Shop (Liste SHOP, Oberfläche: shop.js).
     Gespeichert: ch = insgesamt verdiente Chips, by = Gekauftes, on = was gerade angezogen ist, ot = wann zuletzt gewechselt.
     Kontostand = verdient minus Preise des Gekauften (so bleibt das Zusammenführen zweier Geräte einfach). Preise deshalb nur mit Bedacht ändern.
     Alles im Shop ist nur Optik. gold: 1 = braucht zusätzlich GOLD_DUST insgesamt verdienten Sternenstaub.

   SPEICHER: „aca-arc“ = Stand der Person, „aca-arc-seen“ = was auf diesem Gerät schon gezählt wurde.
   Mit dem persönlichen Code (z. B. KOMET-47) liegt der Stand zusätzlich im Escape-Room-Script, Raum „arcade-<Klasse>“,
   ohne Namen. Stände werden zusammengeführt (immer der höhere Wert), es geht also nichts verloren.
   KLASSE SPERREN: Academy-Einstellung „ar-<Klasse>“ = ["zu"] (Schalter in „Meine Academies“). */
(function () {
  "use strict";
  if (window.ARC) return;
  var DEMO = !!window.__DEMO_MODE__, BASE = DEMO ? "/demo" : "";
  var API = window.ER_API || "https://script.google.com/macros/s/AKfycbyW2AUqQaOUYNukqbZRJ2twrAwBbTyzFmUTBi3DvuWqcy3OeU6_U5TIUXd42b-YMJq4/exec";
  var TOOLS = window.LW_TOOLS_API || "https://script.google.com/macros/s/AKfycbzQBfwrQ2E-7wpzvCrNYM_j0jGOEIhP2y-BaULryU-rTfek6Pl3SYUnadO587SkIx6UwA/exec";
  var VALUES = { x: [100, 25], g: [10, 5], v: [10, 5], t: [20], w: [40], m: [10] };  /* erstes Mal, danach (fehlt = nur einmal) */
  var CHIP_DAY = 60;
  var GAMES = [
    { id: "kometenritt", icon: "☄️", title: "Kometenritt", info: "Halte gedrückt und steig auf, lass los und sink. Bring den kleinen Kometen Juno durch die Kristallschlucht.", cost: 20, ready: true },
    { id: "sternenhagel", icon: "🚀", title: "Sternenhagel", info: "Weltraum-Shooter wie am Spielautomaten: Weich dem Kugelhagel aus, sammle Extrawaffen und zerlege die Bosse.", cost: 80, ready: true },
    { id: "rover-rumpel", icon: "🛻", title: "Rover Rumpel", info: "Gib Gas über die Mondhügel und schieß Asteroiden, Drohnen und das Mutterschiff aus dem Weg. Salto bringt Extrapunkte.", cost: 150, ready: true },
    { id: "traktorstrahl", icon: "🧲", title: "Traktorstrahl", info: "Schwing dich am Strahl von Asteroid zu Asteroid. Beim Loslassen feuern deine Raketen auf Minen und Drohnen.", cost: 250, ready: true },
    { id: "station-schabernack", icon: "🛸", title: "Station Schabernack", info: "Zwölf Räume, zwölf Gemeinheiten: Böden verschwinden, Türen laufen weg. Schaffst du es bis zum Bordcomputer?", cost: 400, ready: true },
    { id: "imbiss", icon: "🍜", title: "Imbiss am Ende der Milchstraße", info: "Koche für hungrige Aliens, verteidige das Dach gegen Asteroiden und baue deinen Imbiss aus.", cost: 600, ready: true },
  ];
  /* Chip-Shop: Kürzel vor dem Punkt = Art (o Outfit, w Welt, s Raumschiff, t Titel). Kürzel nie ändern, sie stehen in den Spielständen. */
  var GOLD_DUST = 300;
  var SHOP = [
    ["o.streifen", "Hotdog-Matrose", 100], ["o.tarn", "Expedition", 100], ["o.silber", "Silber", 100], ["o.hase", "Hase", 110], ["o.leopard", "Leopard", 110], ["o.fussball", "Anpfiff", 110],
    ["o.regenbogen", "Regenbogen", 120], ["o.strand", "Strandurlaub", 120], ["o.doener", "Döner-Pause", 120], ["o.weihnachten", "Weihnachten", 120], ["o.gaming", "Gaming", 130], ["o.nacht", "Nachtmission", 140],
    ["o.ritter", "Ritter", 140], ["o.dino", "Dino", 150], ["o.galaxie", "Galaxie", 150], ["o.gold", "Pures Gold", 500, 1],
    ["w.herbst", "Herbstwelt", 200], ["w.strand", "Strandplanet", 200], ["w.mondnacht", "Mondnacht", 220], ["w.kirsch", "Kirschblüten", 220], ["w.winter", "Winterdorf", 240], ["w.zucker", "Süßigkeitenwelt", 240],
    ["w.eisringe", "Eisringe", 260], ["w.dschungel", "Dschungelplanet", 260], ["w.neonstadt", "Neonstadt", 280], ["w.glut", "Glutwelt", 280], ["w.unterwasser", "Unterwasserwelt", 300], ["w.loch", "Schwarzes Loch", 300, 0, 1 /* 1 = kommt bald (Landschaft fehlt noch) */],
    ["s.pfeil", "Roter Pfeil", 60], ["s.biene", "Brummer", 70], ["s.ufo", "Untertasse", 80], ["s.hai", "Sternenhai", 90], ["s.rakete", "Retro-Rakete", 100], ["s.pizza", "Pizzablitz", 120], ["s.gold", "Goldener Falke", 500, 1],
    ["t.mond", "Mondsüchtig", 30], ["t.komet", "Komet auf Kurs", 30], ["t.atmo", "Außer Atmosphäre", 30], ["t.schwerelos", "Team Schwerelos", 30], ["t.snack", "Snack-Kommando", 30], ["t.wlan", "Sucht WLAN im All", 30],
    ["t.montag", "Montags im Schwarzen Loch", 30], ["t.vulkan", "Vokabel-Vulkan", 30], ["t.grammatik", "Grammatik-Rakete", 30], ["t.profi", "Past-Perfect-Profi", 30], ["t.turbo", "Turbo mit Schlafmodus", 30], ["t.galaktisch", "Galaktisch gut", 30], ["t.legende", "Legende der Galaxie", 500, 1]
  ].map(function (a) { return { id: a[0], kind: a[0].charAt(0), key: a[0].slice(2), title: a[1], cost: a[2], gold: !!a[3], soon: !!a[4] }; });
  var WORDS = ["KOMET", "MOND", "MARS", "VENUS", "SATURN", "ORBIT", "NOVA", "STERN", "ROVER", "RAKETE", "NEBEL", "KRATER", "SONNE", "PLUTO", "TITAN", "ATLAS", "LUNA", "ASTRO", "GALAXIE", "METEOR", "PULSAR", "QUASAR", "APOLLO", "POLAR", "ZENIT", "KOSMOS", "SONDE", "MODUL", "FUNKE", "AURORA"];

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function jget(k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* Lehrkraft-Testmodus: alle fertigen Spiele offen, nichts wird gezählt. Echt: nur entsperrte Geräte. Demo: über „Alle Spiele testen“ (nur dieser Tab). */
  var teacher = !DEMO && !!raw("lw-teacher");
  if (DEMO) try { if (/[?&]arctest=1/.test(location.search)) sessionStorage.setItem("arc-test", "1"); teacher = sessionStorage.getItem("arc-test") === "1"; } catch (e) {}
  function klasse() { try { return (teacher ? sessionStorage : localStorage).getItem("aca-klasse") || ""; } catch (e) { return ""; } }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function blank() { return { e: {}, un: [], ch: 0, d: 0, dn: 0, hs: {}, code: "", by: [], on: {}, ot: 0 }; }
  function state() { var s = Object.assign(blank(), jget("aca-arc", {})); if (!Array.isArray(s.un)) s.un = []; if (!Array.isArray(s.by)) s.by = []; if (!s.on || typeof s.on !== "object") s.on = {};
    if (s.un.indexOf("ringdrift") >= 0) s.un = s.un.filter(function (x) { return x !== "ringdrift" && x !== "sternenhagel"; }).concat("sternenhagel"); /* Ringdrift wurde am 22.12.2026 durch Sternenhagel ersetzt */
    return s; }
  function worth(k, n) { var v = VALUES[k.charAt(0)]; return !v || n < 1 ? 0 : v[0] + (n - 1) * (v[1] || 0); }
  function earned(s) { return Object.keys(s.e).reduce(function (a, k) { return a + worth(k, s.e[k]); }, 0) + (s.bonus || 0); }
  function cost(s) { return GAMES.reduce(function (a, g) { return a + (s.un.indexOf(g.id) >= 0 ? g.cost : 0); }, 0); }
  function dust(s) { s = s || state(); return Math.max(0, earned(s) - cost(s)); }

  function item(id) { return SHOP.find(function (x) { return x.id === id; }); }
  function chips(s) { s = s || state(); return Math.max(0, (s.ch || 0) - SHOP.reduce(function (a, x) { return a + (s.by.indexOf(x.id) >= 0 ? x.cost : 0); }, 0)); }

  /* ---------- Was wurde auf diesem Gerät gelernt? → Anzahl pro Schlüssel ---------- */
  var GRAM = { "tense-quest": "jaegerTenseQuest.v1", "engineering-lab": "jaegerEngineeringLab.v2", "abitur-lab": "jaegerAbiturLab", "simple-past-quest": "jaegerPastQuest.v2" };
  var ROOMS = /^\/(grand-theft-|christmas-carol|slay-the-dragon|circle-protocol|doom-loop|whats-yours-is-mine|lab-lockdown|romeo-and-juliet)/;
  var MIS = /^\/(academy\/(textanalyse|cartoon|mediation|comment|listening)|operatoren-dojo|vokabel-duell|short-story-lab)\/$/;
  function counts() {
    var c = {}, add = function (k, n) { if (n > 0) c[k] = n; };
    var R = jget("aca-rooms", {}); Object.keys(R).forEach(function (r) { add("x:" + r, R[r]); });
    Object.keys(GRAM).forEach(function (pg) { var s = (jget(GRAM[pg], null) || {}).solved || {}, t = {};
      Object.keys(s).forEach(function (k) { if (s[k]) { var id = pg + "/" + k.split("-")[0]; t[id] = (t[id] || 0) + 1; } });
      Object.keys(t).forEach(function (id) { add("g:" + id, /\/story$/.test(id) ? t[id] : Math.floor(t[id] / 10)); }); });
    var V = jget("aca-voc", null) || {}, w = {};
    Object.keys(V.w || {}).forEach(function (k) { var p = k.split("|")[0]; w[p] = (w[p] || 0) + 1; });
    Object.keys(w).forEach(function (p) { add("v:" + p, Math.floor(w[p] / 12)); });
    Object.keys(V.best || {}).forEach(function (p) { if (+V.best[p] >= 50) add("t:" + p, 1); });
    Object.keys(jget("sw-done", {}) || {}).forEach(function (k) { add("w:" + k, 1); });
    Object.keys(jget("aca-progress", {}) || {}).forEach(function (p) { p = p.replace(/^\/demo(?=\/)/, ""); if (MIS.test(p)) add("m:" + p, 1); });
    return c;
  }
  /* Neues gutschreiben. Gibt den Zuwachs an Sternenstaub zurück. */
  function collect() {
    if (teacher) return 0;
    var c = counts(), seen = jget("aca-arc-seen", {}), s = state(), before = earned(s), ch = false;
    Object.keys(c).forEach(function (k) { var d = c[k] - (seen[k] || 0); if (d <= 0) return; ch = true; seen[k] = c[k];
      s.e[k] = VALUES[k.charAt(0)].length > 1 ? (s.e[k] || 0) + d : 1; });
    if (!ch) return 0;
    jset("aca-arc-seen", seen); put(s);
    var plus = earned(s) - before; if (plus > 0) toast("+" + plus + " Sternenstaub ✨"); return plus;
  }

  /* ---------- Speichern und zusammenführen ---------- */
  var subs = [];
  function put(s, quiet) { jset("aca-arc", s); if (!quiet) pushSoon(); subs.forEach(function (f) { try { f(s); } catch (e) {} }); }
  function merge(a, b) { /* höherer Wert gewinnt */
    var o = Object.assign(blank(), a), k; o.e = Object.assign({}, a.e); o.hs = Object.assign({}, a.hs);
    for (k in b.e || {}) o.e[k] = Math.max(o.e[k] || 0, +b.e[k] || 0);
    for (k in b.hs || {}) o.hs[k] = Math.max(o.hs[k] || 0, +b.hs[k] || 0);
    o.un = a.un.concat((b.un || []).filter(function (x) { return a.un.indexOf(x) < 0; }));
    var bb = Array.isArray(b.by) ? b.by : []; o.by = (a.by || []).concat(bb.filter(function (x) { return (a.by || []).indexOf(x) < 0; }));
    if ((+b.ot || 0) > (a.ot || 0)) { o.on = b.on || {}; o.ot = +b.ot; }
    o.ch = Math.max(a.ch || 0, +b.ch || 0); o.bonus = Math.max(a.bonus || 0, +b.bonus || 0) || undefined;
    if ((b.d || 0) > (a.d || 0)) { o.d = b.d; o.dn = b.dn; } else if (b.d === a.d) o.dn = Math.max(a.dn || 0, b.dn || 0);
    return o; }
  function room() { return "arcade-" + (klasse() || "alle"); }
  function keyOf(code) { var h = 5381, t = "arc:" + code; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return "a" + h.toString(36) + "-" + t.length; }
  function norm(code) { var m = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^([A-Z]+)(\d{2})$/); return m && WORDS.indexOf(m[1]) >= 0 ? m[1] + "-" + m[2] : ""; }
  function call(url, opt, ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms || 20000);
    return fetch(url, Object.assign({ signal: ctl.signal }, opt)).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function teams() { return call(API + "?room=" + room() + "&action=teams", { cache: "no-store" }).then(function (j) { if (!j || !j.ok) throw new Error("Keine Verbindung"); return j.teams || []; }); }
  function read(t) { try { return JSON.parse(t.message); } catch (e) { return null; } }
  var timer = 0, dirty = false;
  function push(last) {
    clearTimeout(timer); var s = state(); if (teacher || !s.code) return Promise.resolve();
    var o = Object.assign({}, s); delete o.code; var msg = JSON.stringify(o); if (msg.length > 8900) { delete o.hs; msg = JSON.stringify(o); }
    dirty = false;
    return call(API + "?room=" + room(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: !!last && !DEMO,
      body: JSON.stringify({ action: "save", team: { teamId: keyOf(s.code), team: "Arcade", message: msg, points: earned(s), updatedAt: Date.now() } }) })
      .then(function (j) { if (!j || !j.ok) dirty = true; }).catch(function () { dirty = true; });
  }
  function pushSoon() { dirty = true; clearTimeout(timer); timer = setTimeout(push, 2500); }
  /* Stand vom Script holen (z. B. auf dem Handy weitergespielt) */
  function pull() { var s0 = state(); if (teacher || !s0.code) return Promise.resolve();
    return teams().then(function (l) { var t = l.find(function (x) { return x.teamId === keyOf(s0.code); }), r = t && read(t), s = state(); if (r && s.code === s0.code) put(merge(s, r), true); }); }
  /* neuer Code: freies Wort + Zahl suchen und sofort sichern */
  function newCode() {
    if (state().code) return Promise.resolve(state().code);
    return teams().then(function (l) { var used = {}, c, i = 0; l.forEach(function (x) { used[x.teamId] = 1; });
      do { c = WORDS[Math.floor(Math.random() * WORDS.length)] + "-" + (10 + Math.floor(Math.random() * 90)); } while (used[keyOf(c)] && ++i < 400);
      var s = state(); if (s.code) return s.code; s.code = c; put(s, true);
      return push().then(function () { if (dirty) { var z = state(); z.code = ""; put(z, true); throw new Error("Keine Verbindung"); } return c; }); });
  }
  /* vorhandenen Code eingeben: gespeicherten Stand laden; ohne eigenen Code hier Gesammeltes kommt dazu */
  function useCode(input) {
    var c = norm(input); if (!c) return Promise.reject(new Error("Der Code sieht zum Beispiel so aus: KOMET-47"));
    return teams().then(function (l) { var t = l.find(function (x) { return x.teamId === keyOf(c); }), r = t && read(t);
      if (!r) throw new Error("Diesen Code gibt es in deiner Klasse nicht. Schau noch einmal genau hin.");
      var s = state(), o = Object.assign(blank(), r); if (!Array.isArray(o.by)) o.by = [];
      if (!s.code) { Object.keys(s.e).forEach(function (k) { o.e[k] = VALUES[k.charAt(0)] && VALUES[k.charAt(0)].length > 1 ? (o.e[k] || 0) + s.e[k] : 1; });
        s.un.forEach(function (x) { if (o.un.indexOf(x) < 0) o.un.push(x); }); o.ch = (o.ch || 0) + (s.ch || 0);
        s.by.forEach(function (x) { if (o.by.indexOf(x) < 0) o.by.push(x); }); if ((s.ot || 0) > (o.ot || 0)) { o.on = s.on; o.ot = s.ot; } }
      o.code = c; put(o); return c; });
  }

  /* ---------- Spiele ---------- */
  function game(id) { return GAMES.find(function (g) { return g.id === id; }); }
  function open(id) { return teacher || state().un.indexOf(id) >= 0; }
  function unlock(id) { var g = game(id), s = state(); if (!g || !g.ready || s.un.indexOf(id) >= 0 || dust(s) < g.cost) return false; s.un.push(id); put(s); return true; }
  /* ---------- Chip-Shop ---------- */
  function owns(id) { return teacher || state().by.indexOf(id) >= 0; }
  /* Was fehlt zum Kauf? "" = kaufbar, "own", "soon", "dust" (goldene Stücke), "chips" */
  function why(id) { var x = item(id), s = state(); return !x || x.soon ? "soon" : owns(id) ? "own" : x.gold && earned(s) < GOLD_DUST ? "dust" : chips(s) < x.cost ? "chips" : ""; }
  function buy(id) { if (teacher || locked() || why(id)) return false; var s = state(); s.by.push(id); s.on = Object.assign({}, s.on); s.on[id.charAt(0)] = id.slice(2); s.ot = Date.now(); put(s); return true; }
  /* anziehen; key "" = Original. Lehrkräfte probieren nur in diesem Tab. */
  function wear(kind, key) { if (key && (!owns(kind + "." + key) || (item(kind + "." + key) || { soon: 1 }).soon)) return false;
    if (teacher) { var w = worn(); w[kind] = key; try { sessionStorage.setItem("arc-try", JSON.stringify(w)); } catch (e) {} subs.forEach(function (f) { try { f(state()); } catch (e) {} }); return true; }
    var s = state(); s.on = Object.assign({}, s.on); if (key) s.on[kind] = key; else delete s.on[kind]; s.ot = Date.now(); put(s); return true; }
  function worn() { if (teacher) { try { return JSON.parse(sessionStorage.getItem("arc-try") || "{}") || {}; } catch (e) { return {}; } }
    var s = state(), o = {}; Object.keys(s.on).forEach(function (k) { var id = k + "." + s.on[k], x = item(id); if (x && !x.soon && s.by.indexOf(id) >= 0) o[k] = s.on[k]; }); return o; }
  function chipsLeft() { var s = state(); return Math.max(0, CHIP_DAY - (s.d === today() ? s.dn : 0)); }
  /* Runde beendet: Chips gutschreiben und Bestwert merken */
  function finish(id, score, chips) {
    if (teacher) return { chips: 0, best: score, record: false, left: CHIP_DAY };
    var s = state(), t = today(); if (s.d !== t) { s.d = t; s.dn = 0; }
    var n = Math.max(0, Math.min(chips, CHIP_DAY - s.dn)), rec = score > (s.hs[id] || 0);
    s.dn += n; s.ch = (s.ch || 0) + n; if (rec) s.hs[id] = score; put(s);
    return { chips: n, best: s.hs[id] || score, record: rec, left: CHIP_DAY - s.dn };
  }
  function locked(cfg) { var k = klasse(); if (!k || teacher) return false; var c = (cfg || jget("aca-cfg", {}) || {})["ar-" + k]; return Array.isArray(c) && c[0] === "zu"; }
  function checkLock() { return call(TOOLS, { method: "POST", body: JSON.stringify({ action: "acaCfgGet" }) }).then(function (j) { if (j && j.ok && j.cfg) jset("aca-cfg", j.cfg); return locked(); }).catch(function () { return locked(); }); }

  function toast(t) {
    if (!document.body) return; var d = document.createElement("div"); d.textContent = t; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;top:18px;transform:translate(-50%,-80px);z-index:2147480000;background:#193257;color:#ffe3b3;font:700 17px/1.2 system-ui,sans-serif;padding:13px 22px;border-radius:99px;box-shadow:0 10px 30px #0005;pointer-events:none;transition:transform .5s cubic-bezier(.2,1.3,.4,1)";
    document.body.appendChild(d); setTimeout(function () { d.style.transform = "translate(-50%,0)"; }, 30);
    setTimeout(function () { d.style.transform = "translate(-50%,-80px)"; setTimeout(function () { d.remove(); }, 600); }, 3600);
  }

  window.ARC = { GAMES: GAMES, VALUES: VALUES, CHIP_DAY: CHIP_DAY, BASE: BASE, DEMO: DEMO, teacher: teacher, state: state, dust: dust, collect: collect, open: open, unlock: unlock, finish: finish, chipsLeft: chipsLeft,
    locked: locked, checkLock: checkLock, newCode: newCode, useCode: useCode, pull: pull, push: push, klasse: klasse, toast: toast, onChange: function (f) { subs.push(f); },
    SHOP: SHOP, GOLD_DUST: GOLD_DUST, item: item, chips: chips, earned: function () { return earned(state()); }, owns: owns, why: why, buy: buy, wear: wear, worn: worn,
    demoChips: function (n) { if (!DEMO) return; var s = state(); s.ch = (s.ch || 0) + n; put(s); },
    demoBonus: function (n) { if (!DEMO) return; var s = state(); s.bonus = (s.bonus || 0) + n; put(s); } };

  if (!teacher) {
    setTimeout(collect, 1500); setInterval(function () { if (!document.hidden) collect(); if (dirty && state().code && !document.hidden) push(); }, 15000);
    addEventListener("pagehide", function () { collect(); if (dirty) push(true); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { collect(); if (dirty) push(true); } });
  }
})();
