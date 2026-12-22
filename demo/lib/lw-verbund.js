/* Mr. Jaeger's Lerngalaxie – Verbund der Werkzeuge
   Verbindet Werkzeuge mit den Klassen-Academies und hält die Klassenliste auf allen Lehrkraft-Geräten gleich.
   Einbinden nach /lib/tools-config.js (und, falls vorhanden, /academy/klassen.js):  <script src="/lib/lw-verbund.js?v=1"></script>

   1. AUFGABEN PRO KLASSE – gespeichert als Academy-Einstellung (Aktionen acaCfgGet / acaCfgSet):
        sw-<klasse>  Schreibaufträge   (schreibt die Schreibwerkstatt selbst)
        vt-<klasse>  Vokabelaufträge   {p: Themen-ID} oder {c: Code der eigenen Liste}, t Titel, d Testdatum, at
        gr-<klasse>  Grammatikaufgaben {p: "seite/thema" (siehe /academy/grammatik.js), t Titel, d Datum, at}
        ib-<klasse>  Ideen-Boards      {c: Board-Code, t Titel, at}
      Lesen darf jeder (die Academy braucht es), darum stehen hier NIE Namen. Ändern dürfen nur entsperrte Geräte.
   2. KLASSENLISTE (nur Vornamen) – liegt im geschützten Tabellenblatt „academy“ unter „lw-namen“.
      Lesen geht nur mit dem Freischalt-Schlüssel eines entsperrten Lehrkraft-Geräts. Alle Werkzeuge lesen die Namen
      weiter aus dem Speicher des Freiwilligen-Automaten („randomizer-v3“); der Abgleich füllt genau diesen Speicher.
      Der Abgleich startet erst, wenn die Lehrkraft ihn im Freiwilligen-Automaten eingeschaltet hat. */
(function () {
  "use strict";
  if (window.LWV) return;
  var DEMO = !!window.__DEMO_MODE__, BASE = DEMO ? "/demo" : "";
  var raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var load = function (k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } };
  var save = function (k, v) { put(k, JSON.stringify(v)); };
  var token = function () { return raw("lw-teacher") || ""; };
  var V = (window.LWV = { DEMO: DEMO, BASE: BASE });
  V.load = load; V.save = save;
  V.teacher = function () { return DEMO || !!token(); };
  V.norm = function (s) { return String(s || "").toUpperCase().replace(/[\s\-_.]+/g, ""); };

  V.api = async function (action, payload, ms) {
    if (!window.LW_TOOLS_API) throw new Error("Das Lerngalaxie-Script ist nicht eingerichtet.");
    var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, ms || 30000);
    try {
      var r = await fetch(window.LW_TOOLS_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: action }, payload)), signal: ctl.signal });
      var j = JSON.parse(await r.text());
      if (!j.ok) throw new Error(j.error || "Fehler");
      return j;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Zeitüberschreitung – bitte noch einmal versuchen.");
      if (e instanceof TypeError) throw new Error("Keine Verbindung. Internet prüfen und erneut versuchen.");
      throw e;
    } finally { clearTimeout(tm); }
  };

  /* ---------- Klassen ---------- */
  V.classes = function () { var K = window.ACA_KLASSEN || {}; return Object.keys(K).map(function (c) { return { code: c, name: K[c].name, stufe: K[c].stufe || "" }; }); };
  /* Ordner- oder Klassenname („GG26“, „gg 26 Englisch“) → Klassen-Academy */
  V.classOf = function (name) { var n = V.norm(name); if (!n) return null; var L = V.classes();
    return L.find(function (k) { return V.norm(k.name) === n; }) || L.find(function (k) { return n.indexOf(V.norm(k.name)) === 0; }) || null; };

  /* ---------- 1. Aufgaben pro Klasse ---------- */
  V.cfg = function () { return load("aca-cfg", {}) || {}; };
  var cfgAt = 0;
  V.refresh = async function () { var j = await V.api("acaCfgGet", {}, 25000); save("aca-cfg", j.cfg || {}); cfgAt = Date.now(); return j.cfg || {}; };
  V.items = function (kind, code, cfg) { var a = (cfg || V.cfg())[kind + "-" + code];
    return Array.isArray(a) ? a.map(function (s) { try { return JSON.parse(s); } catch (e) { return null; } }).filter(function (x) { return x && (x.c || x.p); }) : []; };
  /* höchstens 200 Zeichen pro Eintrag (Grenze im Script): Titel notfalls kürzen */
  V.pack = function (o) { var x = Object.assign({}, o), s = JSON.stringify(x); while (s.length > 195 && String(x.t || "").length > 8) { x.t = String(x.t).slice(0, -6).trim() + "…"; s = JSON.stringify(x); } return s; };
  var same = function (a, b) { return a.c ? a.c === b.c : a.p === b.p && !b.c; };
  var change = async function (kind, code, fn) {
    var cfg = Date.now() - cfgAt < 20000 ? V.cfg() : await V.refresh(), key = kind + "-" + code, next = fn(V.items(kind, code, cfg)).slice(0, 80).map(V.pack);
    await V.api("acaCfgSet", { token: token(), k: key, missionen: next }, 30000);
    cfg[key] = next; save("aca-cfg", cfg); return cfg;
  };
  V.assign = function (kind, code, item) { return change(kind, code, function (l) { return [item].concat(l.filter(function (x) { return !same(x, item); })); }); };
  V.unassign = function (kind, code, item) { return change(kind, code, function (l) { return l.filter(function (x) { return !same(x, item); }); }); };
  V.date = function (d) { if (!d) return ""; var x = new Date(/^\d{4}-\d\d-\d\d$/.test(d) ? d + "T12:00:00" : d); return isNaN(x) ? "" : x.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }); };

  /* ---------- 2. Klassenliste (nur Vornamen) ---------- */
  var RND = "randomizer-v3", META = "lw-namen-meta", KEY = "lw-namen";
  /* Mustername-Klasse des Automaten nie übertragen */
  var SAMPLE = ["Einstein", "Oppenheimer", "Mozart", "Curie", "Newton", "Picasso", "Darwin", "Tesla", "Beethoven", "Frida Kahlo", "Galilei", "Shakespeare", "Kleopatra", "Da Vinci"].sort().join("|");
  V.isSample = function (names) { return (names || []).slice().sort().join("|") === SAMPLE; };
  var abc = function (a) { return a.sort(function (x, y) { return x.localeCompare(y, "de", { sensitivity: "base" }); }); };
  var sigOf = function (g) { return JSON.stringify(abc(g.names.slice())); };
  /* „Lukas Müller“ → „Lukas“; gibt es den Vornamen zweimal → „Lukas M.“ (wie bei der Anmeldung in der Academy) */
  V.firstNames = function (names) {
    var P = names.map(function (n) { n = String(n).replace(/\s+/g, " ").trim(); var w = n.split(" "); return { n: n, f: w[0], r: w.length > 1 ? w[w.length - 1].replace(/\.$/, "") : "" }; });
    var cnt = {}; P.forEach(function (p) { var k = p.f.toLowerCase(); cnt[k] = (cnt[k] || 0) + 1; });
    var used = {}, map = {}, fertig = /^\S+ (\S{1,3}\.|\d+)$/;
    P.forEach(function (p) { if (fertig.test(p.n)) { map[p.n] = p.n; used[p.n.toLowerCase()] = 1; } });
    P.forEach(function (p) {
      if (map[p.n]) return;
      var out = p.f, k = 1;
      if (cnt[p.f.toLowerCase()] > 1 && p.r) out = p.f + " " + p.r.slice(0, k).toUpperCase() + ".";
      while (used[out.toLowerCase()] && p.r && k < p.r.length) { k++; out = p.f + " " + p.r.charAt(0).toUpperCase() + p.r.slice(1, k) + "."; }
      var i = 2, b = out; while (used[out.toLowerCase()]) out = b + " " + i++;
      used[out.toLowerCase()] = 1; map[p.n] = out;
    });
    return map;
  };
  /* Namen in einer Klasse des Automaten ersetzen – auch in Verlauf, Gruppen, Jokern … */
  V.rename = function (g, map) {
    var f = function (n) { return map[n] || n; };
    g.names = abc(Array.from(new Set(g.names.map(f))));
    ["off", "out", "jokers"].forEach(function (k) { if (Array.isArray(g[k])) g[k] = g[k].map(f); });
    if (Array.isArray(g.hist)) g.hist.forEach(function (h) { if (h && h.n) h.n = f(h.n); });
    if (Array.isArray(g.teams)) g.teams.forEach(function (t) { ((t && t.members) || []).forEach(function (m) { if (m && m.n) m.n = f(m.n); }); });
    return g;
  };
  V.namesOn = function () { return !!load(META, {}).on; };
  var rowId = async function () {
    if (DEMO) return "demo";
    var b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("lw-klassenliste:" + token()));
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("").slice(0, 32);
  };
  /* zentrale Liste lesen: [{n: Klasse, l: [Vornamen], at, x: 1 = gelöscht}] – nur die Zeile mit unserem Schlüssel zählt */
  V.namesPull = async function () {
    var id = await rowId(), j = await V.api("acaList", { token: token(), k: KEY }, 30000);
    var e = (j.entries || []).find(function (x) { return x.id === id; });
    return e && e.data && Array.isArray(e.data.g) ? e.data.g : [];
  };
  var pushNames = async function (g) { await V.api("acaSave", { k: KEY, id: await rowId(), name: "Klassenliste", data: { v: 1, at: Date.now(), g: g } }, 30000); };
  var newGroup = function (name, names) { return { id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, names: abc(names.slice()), off: [], out: [], hist: [], teams: null, jokers: [] }; };

  /* Abgleich. st = Zustand des Automaten (oder null: aus dem Speicher). Neueste Änderung pro Klasse gewinnt.
     Gibt {changed, remote} zurück; changed = lokale Liste wurde ergänzt oder geändert. */
  V.namesSync = async function (st) {
    if (!V.teacher()) return { changed: false, remote: [] };
    var own = !st; st = st || load(RND, null) || {}; if (!Array.isArray(st.groups)) st.groups = [];
    var meta = Object.assign({ sig: {}, at: {} }, load(META, {})), now = Date.now(), changed = false, dirty = false;
    var remote = await V.namesPull(), R = {}; remote.forEach(function (r) { R[V.norm(r.n)] = r; });
    var L = {}; st.groups.forEach(function (g) { if (g && g.name && Array.isArray(g.names) && !V.isSample(g.names)) L[V.norm(g.name)] = g; });
    /* neues Gerät ohne eigene, abweichende Klassen: Abgleich schaltet sich von selbst ein */
    if (!meta.on && remote.some(function (r) { return !r.x; }) && Object.keys(L).every(function (k) { return R[k] && !R[k].x && JSON.stringify(abc((R[k].l || []).slice())) === sigOf(L[k]); })) { meta.on = 1; Object.keys(L).forEach(function (k) { meta.sig[k] = sigOf(L[k]); }); }
    if (meta.on) {
      Object.keys(L).forEach(function (k) { var m = V.firstNames(L[k].names); if (L[k].names.some(function (n) { return m[n] !== n; })) { V.rename(L[k], m); changed = true; } });
      Object.keys(L).forEach(function (k) { if (meta.sig[k] !== sigOf(L[k])) { meta.at[k] = now; } });
      Object.keys(meta.sig).forEach(function (k) { if (!L[k] && meta.sig[k] !== "x") { meta.at[k] = now; meta.sig[k] = "x"; } });
      Object.keys(meta.at).forEach(function (k) {
        var r = R[k], g = L[k]; if (r && (r.at || 0) >= meta.at[k]) return;
        if (g) { R[k] = { n: g.name, l: g.names.slice(), at: meta.at[k] }; dirty = true; }
        else if (r && !r.x) { R[k] = { n: r.n, l: [], at: meta.at[k], x: 1 }; dirty = true; }
      });
    }
    Object.keys(R).forEach(function (k) {
      var r = R[k], g = L[k];
      if (r.x) { if (meta.on && g && (meta.at[k] || 0) < r.at && st.groups.length > 1) { st.groups = st.groups.filter(function (x) { return x !== g; }); delete L[k]; changed = true; } return; }
      if (!g) { g = newGroup(r.n, r.l || []); var smp = st.groups.find(function (x) { return V.norm(x.name) === k && V.isSample(x.names); });
        if (smp) { smp.names = g.names; smp.off = []; smp.out = []; smp.jokers = []; smp.hist = []; smp.teams = null; g = smp; } else st.groups.push(g);
        L[k] = g; changed = true; }
      else if (meta.on && JSON.stringify(abc((r.l || []).slice())) !== sigOf(g)) { g.names = abc((r.l || []).slice()); ["off", "out", "jokers"].forEach(function (f) { g[f] = (g[f] || []).filter(function (n) { return g.names.indexOf(n) >= 0; }); }); changed = true; }
      if (meta.on) meta.at[k] = r.at || now;
    });
    if (dirty) await pushNames(Object.keys(R).map(function (k) { return R[k]; }));
    if (meta.on) { var s = {}; Object.keys(L).forEach(function (k) { s[k] = sigOf(L[k]); }); Object.keys(R).forEach(function (k) { if (R[k].x) s[k] = "x"; }); meta.sig = s; meta.last = now; save(META, meta); }
    if (!st.cur || !st.groups.some(function (g) { return g.id === st.cur; })) st.cur = st.groups[0] && st.groups[0].id;
    if (own && changed && st.groups.length) save(RND, st);
    return { changed: changed, remote: Object.keys(R).map(function (k) { return R[k]; }).filter(function (r) { return !r.x; }) };
  };
  V.namesEnable = function () { save(META, Object.assign({ sig: {}, at: {} }, load(META, {}), { on: 1 })); };
  /* Vornamen, mit denen sich Lernende in der Klassen-Academy angemeldet haben */
  V.academyNames = async function (code) {
    var j = await V.api("acaList", { token: token(), k: code }, 30000), m = {};
    (j.entries || []).forEach(function (e) { var n = String(e.name || "").trim(); if (n) m[n.toLowerCase()] = m[n.toLowerCase()] || n; });
    return abc(Object.keys(m).map(function (k) { return m[k]; }));
  };
})();
