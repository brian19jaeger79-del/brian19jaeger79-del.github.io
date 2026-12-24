/* Lerngalaxie Academy – Anmeldung mit Vornamen + Lernfortschritt für die Lehrkraft
   Wird in der Academy direkt eingebunden und von /warp-in.js auf allen anderen Seiten nachgeladen,
   sobald ein Gerät zu einer Klassen-Academy gehört (localStorage „aca-klasse“) und jemand angemeldet ist.

   Zwei Arten von Geräten (fragt die Academy bei der Anmeldung):
   - 📱 eigenes Gerät: Name und Fortschritt bleiben gespeichert.
   - 🏫 Schul-iPad: Name gilt nur für diese Sitzung. Nach 20 Minuten ohne Aktivität (oder bei „Name wechseln“)
     wird alles Persönliche vom Gerät gelöscht (Name, Vocab Voyager, Reisetagebuch, Lernzeit).
     Nach einer kürzeren Pause fragt die Academy „Bist du noch …?“.

   Was gemeldet wird (an das Lerngalaxie-Apps-Script, Aktion „acaSave“, eine Zeile pro Person und Sitzung/Gerät):
   - Vorname, Klasse, Geräteart, zuletzt aktiv
   - Lernzeit pro Seite in Sekunden (nur, solange die Seite sichtbar ist)
   - „bereiste“ Missionen (wie oben rechts in der Academy)
   - Vocab Voyager: richtige Antworten gesamt / letzte 7 Tage, Serie, kennengelernte und sichere Wörter, bester Test pro Thema
   - insgesamt verdiente Lumina (sd)
   - Grammatikseiten: richtig gelöste Sätze pro Thema
   Lehrkraft-Geräte (entsperrt) melden nie etwas. */
(function () {
  "use strict";
  if (window.ACATrack) return;
  var FALLBACK = "https://script.google.com/macros/s/AKfycbzQBfwrQ2E-7wpzvCrNYM_j0jGOEIhP2y-BaULryU-rTfek6Pl3SYUnadO587SkIx6UwA/exec";
  if (!window.LW_TOOLS_API) window.LW_TOOLS_API = FALLBACK;
  var DEMO = !!window.__DEMO_MODE__;
  var SCHOOL_RESET = 20 * 60000, SCHOOL_ASK = 4 * 60000;
  /* Diese Speicherstände gehören einer Person */
  var OWN = ["aca-progress", "aca-tour", "aca-voc", "aca-voc-own", "aca-track", "aca-voc-tour", "aca-voc-fliptip", "aca-arc", "aca-arc-seen", "aca-hof", "aca-rooms", "sw-done", "sw-draft", "aca-seen", "aca-tasks", "od-best",
    "aca-ta-text", "aca-ta-done", "aca-ta-peel", "aca-ta-quiz", "aca-draft-ta-thesis", "aca-draft-ta-peel", "aca-draft-ta-full", "aca-ct-done",
    "aca-md-text", "aca-md-done", "aca-md-quiz", "aca-draft-md-full", "aca-draft-md-culture", "pw-name",
    "aca-cm-text", "aca-cm-done", "aca-cm-plan", "aca-cm-peel", "aca-draft-cm-intro", "aca-draft-cm-peel", "aca-draft-cm-counter", "aca-draft-cm-end", "aca-draft-cm-full",
    "jaegerTenseQuest.v1", "jaegerEngineeringLab.v2", "jaegerAbiturLab", "jaegerPastQuest.v2"];
  /* Speicherstände der Grammatikseiten (wie in grammatik.js) */
  var GRAM = { "tense-quest": "jaegerTenseQuest.v1", "engineering-lab": "jaegerEngineeringLab.v2", "abitur-lab": "jaegerAbiturLab", "simple-past-quest": "jaegerPastQuest.v2" };

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function jget(k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { put(k, JSON.stringify(v)); }
  var teacher = !!raw("lw-teacher");
  var norm = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, ""); };
  var uuid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };

  function klasse() { return raw("aca-klasse") || ""; }
  function me() { var m = jget("aca-me", null); return m && m.id && m.n ? m : null; }
  function cleanName(s) { return String(s || "").replace(/\s+/g, " ").replace(/[<>"]/g, "").trim().slice(0, 24); }
  /* dazu alles aus den Trainern: Stände „aca-tr-…“ und Entwürfe „aca-draft-…“ (auch künftige Seiten) */
  function keys(pre) { var a = [], i, k; try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf(pre) === 0) a.push(k); } } catch (e) {} return a; }
  function ownKeys() { return OWN.concat(keys("aca-tr-"), keys("aca-draft-")).filter(function (k, i, a) { return a.indexOf(k) === i; }); }
  function wipeOwn() { ownKeys().forEach(function (k) { put(k, null); }); }

  /* Schul-iPad, neue Anmeldung: auch Namen aus anderen Werkzeugen und alte Escape-Room-Spielstände (mit Teamnamen) entfernen.
     Bewusst nur hier und nicht in expire(): Ein laufendes Spiel (Start vor weniger als 3 Stunden, nicht beendet) bleibt nach einer Pause erhalten. */
  var ROOMS = ["doenerHeist.v1", "doenerHeist2.v1", "doenerHeist3.v1", "doenerHeist4.v1", "doenerHeist5.v1", "doenerHeist6.v1", "slayDragon.v1", "xmasCarol.v1",
    "circleProtocol.v1", "doomLoop.v1", "labLockdown.v1", "wyim.v1", "verona-escape-v3"];
  function wipeTraces() {
    var now = Date.now();
    ROOMS.forEach(function (k) {
      var s = jget(k, null); if (!s) return;
      var start = +s.startedAt || 0, end = +s.finishedAt || 0;
      if (end ? now - end > 30 * 60000 : now - start > 3 * 3600000) put(k, null);
    });
    put("ssl-name", null); put("ssl-last", null); /* Short Story Lab: Name und Code; die Arbeit selbst kommt mit Code + Name zurück */
    var v = jget("vd-st", null); if (v && (v.n1 || v.n2)) { v.n1 = ""; v.n2 = ""; jset("vd-st", v); } /* Word Fighters: nur die Namen */
    if (!jget("vd-tour-join2", null)) put("vd-tour-names", null); /* laufendes Turnier nicht stören */
  }

  /* Schul-iPad: nach langer Pause alles Persönliche löschen (gibt true zurück, wenn gelöscht wurde) */
  function expire() {
    var m = me(); if (!m || !m.s) return false;
    if (Date.now() - (m.a || 0) < SCHOOL_RESET) return false;
    wipeOwn(); put("aca-me", null); T = { t: {}, f: Date.now() };
    return true;
  }
  /* Schul-iPad: kurze Pause → „Bist du noch …?“ */
  function idle() { var m = me(); return !!(m && m.s && Date.now() - (m.a || 0) > SCHOOL_ASK); }
  function touch() { var m = me(); if (m && m.s) { m.a = Date.now(); jset("aca-me", m); } }

  /* ---------- Anmelden / Name wechseln ----------
     school = true: Schul-iPad (nur diese Sitzung) · false: eigenes Gerät (bleibt gespeichert) */
  function stash(id) { var p = "aca-p:" + id + ":"; keys(p).forEach(function (k) { put(k, null); }); ownKeys().forEach(function (k) { put(p + k, raw(k)); }); }
  function restore(id) { var p = "aca-p:" + id + ":"; wipeOwn(); keys(p).forEach(function (k) { put(k.slice(p.length), raw(k)); }); }
  function register(name, k, school) {
    name = cleanName(name); k = k || klasse();
    if (name.length < 2 || !k) return null;
    var old = me(), m;
    if (old && !old.s === !school && old.k === k && norm(old.n) === norm(name)) { touch(); return old; } /* derselbe Mensch */
    if (old) { if (window.ARC) { ARC.collect(); ARC.push(true); } send(); if (old.s) wipeOwn(); else stash(old.id); }
    if (school) {
      /* Schul-iPad: immer frisch starten, keine Spuren der vorherigen Person */
      wipeOwn(); wipeTraces(); m = { id: "s-" + uuid(), n: name, k: k, s: 1, a: Date.now() };
    } else {
      var people = jget("aca-people", {}), known = people[k + "|" + norm(name)];
      m = { id: known || uuid(), n: name, k: k };
      if (!known) { people[k + "|" + norm(name)] = m.id; jset("aca-people", people); }
      /* Wechsel: neue Person startet leer, bekannte bekommt ihren Stand zurück.
         Allererste Anmeldung auf dem eigenen Gerät: der bisherige Stand bleibt und gehört ab jetzt dieser Person. */
      if (old) restore(m.id);
    }
    jset("aca-me", m); put("aca-dev", school ? "school" : "own");
    T = jget("aca-track", { t: {}, f: Date.now() }); if (!T.t) T.t = {};
    send();
    return m;
  }

  /* ---------- Lernzeit messen ---------- */
  var path = location.pathname.replace(/index\.html$/, ""); if (path.slice(-1) !== "/") path += "/";
  var T = jget("aca-track", { t: {}, f: Date.now() });
  if (!T.t) T.t = {};
  var dirty = false, lastSent = 0;
  var onAcademyHome = /^\/(demo\/)?academy\/$/.test(path);
  function tick() {
    if (document.hidden || teacher || !me() || !klasse()) return;
    if (expire()) return;
    touch();
    if (!onAcademyHome) { T.t[path] = (T.t[path] || 0) + 5; dirty = true; }
    T.l = Date.now(); jset("aca-track", T);
    if (dirty && Date.now() - lastSent > 120000) send();
  }

  /* ---------- Vocab Voyager zusammenfassen ---------- */
  function vocab() {
    var V = jget("aca-voc", null); if (!V) return null;
    var d = new Date(), today = Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
    var xp = V.xp || {}, w = V.w || {}, xp7 = 0, days = 0;
    Object.keys(xp).forEach(function (k) { if (+k > today - 7) { xp7 += +xp[k] || 0; if (+xp[k] > 0) days++; } });
    var seen = 0, sure = 0; Object.keys(w).forEach(function (k) { seen++; if ((w[k] || {}).b >= 3) sure++; });
    return { u: V.u || 1, tot: V.total || 0, xp7: xp7, d7: days, today: xp[today] || 0, str: (V.last >= today - 1 ? V.streak || 0 : 0),
      seen: seen, sure: sure, best: V.best || {}, own: (jget("aca-voc-own", []) || []).length, goal: V.goal || 10 };
  }

  /* ---------- Grammatik: richtig gelöste Sätze pro Thema, z. B. {"engineering-lab/passive": 12} ---------- */
  function grammar() {
    var out = {};
    Object.keys(GRAM).forEach(function (pg) { var s = (jget(GRAM[pg], null) || {}).solved || {};
      Object.keys(s).forEach(function (k) { if (!s[k]) return; var id = pg + "/" + k.split("-")[0]; out[id] = (out[id] || 0) + 1; }); });
    return out;
  }

  /* ---------- an die Lehrkraft melden ---------- */
  function send() {
    var m = me(), k = klasse();
    if (teacher || !m || !k || m.k !== k) return;
    lastSent = Date.now(); dirty = false;
    var data = { n: m.n, s: m.s ? 1 : 0, t: T.t, f: T.f || Date.now(), l: Date.now(), p: jget("aca-progress", {}), vv: vocab(), gr: grammar(), sd: window.ARC ? ARC.earned() : 0 };
    var body = JSON.stringify({ action: "acaSave", k: k, id: m.id, name: m.n, data: data });
    try { fetch(window.LW_TOOLS_API, { method: "POST", body: body, keepalive: !DEMO && body.length < 60000 }).catch(function () {}); } catch (e) {}
  }

  /* Seite geöffnet: abgelaufene Schul-iPad-Sitzung zuerst aufräumen */
  if (!teacher) expire();
  setInterval(tick, 5000);
  document.addEventListener("visibilitychange", function () { if (document.hidden && dirty) send(); });
  addEventListener("pagehide", function () { if (dirty) send(); });
  /* beim Öffnen einer Seite einmal melden (zeigt „zuletzt aktiv“) */
  setTimeout(function () { if (!teacher && me() && klasse()) send(); }, 3000);

  window.ACATrack = { expire: function () { return !teacher && expire(); }, me: me, klasse: klasse, register: register, send: send, touch: touch, idle: idle,
    cleanName: cleanName, teacher: teacher, norm: norm, device: function () { return raw("aca-dev") || ""; } };
})();
