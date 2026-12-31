/* Lerngalaxie Academy – Bestenliste in der Lumina Station (Abteilung „Bestenliste“ in shop.js).
   Daten und Regeln: core.js (ARC.hs…), gespeichert im Lerngalaxie-Apps-Script (Aktionen hsSave, hsTop, hsOut).
   „Meine Klasse“ zeigt den Vornamen, „Alle Klassen“ Vorname und Klasse. Zu sehen sind immer nur die besten 10 und der eigene Platz.
   Die Lehrkraft steht in jeder Liste (siehe hsMix in core.js) und kann hier jede Klasse ansehen.
   Mitmachen ist freiwillig. Abschalten pro Klasse: „Meine Academies“ → Spiele. */
window.ACA_HS = (function () {
  "use strict";
  var data = null, at = 0, busy = false, err = "", msg = "", cls = "", cache = {}, scope = ARC.lk ? "a" : "k", span = "w", game = ARC.lg && ARC.game(location.hash.slice(1)) ? location.hash.slice(1) : "", redraw = function () {}, strecke = 7, td = false;
  /* Neon Drift: Bestzeiten je Strecke, ohne oder mit Takedowns (RENNEN in core.js) */
  var Z = ARC.RENNEN;
  function key(g) { return g.zeit ? Z.id(strecke, td) : g.id; }
  function count(L, g) { return g.zeit ? Math.max.apply(null, Z.folge.map(function (n) { return Math.max((L[Z.id(n)] || {}).n || 0, (L[Z.id(n, 1)] || {}).n || 0); })) : (L[g.id] || {}).n || 0; }
  var esc = function (s) { return ACA.esc(s); }, num = function (n) { return Number(n).toLocaleString("de-DE"); };
  function klasse(k) { var K = window.ACA_KLASSEN || {}, c = Object.keys(K).find(function (x) { return x === k || x.replace(/-[a-z0-9]+$/, "") === k; }); return c ? K[c].name : k === "lehrkraft" ? "Lehrkraft" : k.toUpperCase(); }
  function load(force) {
    if (busy || (!force && Date.now() - at < 45000)) return; busy = true; at = Date.now();
    var c = cls; ARC.hsTop(c).then(function (j) { cache[c] = { d: j, at: at }; if (c === cls) { data = j; err = ""; } }).catch(function () { err = "Die Bestenliste lädt gerade nicht. Versuch es gleich noch einmal."; }).then(function () { busy = false; if (c !== cls) return load(true); redraw(); }); }
  function list() { return (data && data[(scope === "k" ? "k" : "a") + (span === "w" ? "w" : "e")]) || {}; }
  function seg(name, now, opts) { return '<div class="hseg" role="group" aria-label="' + name + '">' + opts.map(function (o) { return '<button type="button" data-hs="' + o[0] + '" aria-pressed="' + (o[0] === now) + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  var rennen = false;
  function row(x) { return '<li class="' + (x.me ? "me" : "") + (x.r && x.r < 4 ? " r" + x.r : "") + '"><b class="hr">' + (!x.r ? "–" : x.r < 4 ? '<span aria-hidden="true">' + ["🥇", "🥈", "🥉"][x.r - 1] + '</span><span class="vh">' + x.r + ".</span>" : x.r + ".") + '</b><span class="hn">' + esc(x.n) + (x.me ? " <small>(du)</small>" : "") + (rennen ? '<small class="hcar">' + esc(Z.auto(x.s)) + "</small>" : "") + "</span>" + ((scope === "a" || x.k === "lehrkraft") && x.k && klasse(x.k) !== x.n ? '<span class="hk">' + esc(klasse(x.k)) + "</span>" : "") + '<b class="hp">' + (rennen ? Z.text(x.s) : num(x.s)) + "</b></li>"; }
  function html() {
    load();
    var L = list(), G = ARC.GAMES.filter(function (x) { return !x.nohs; }), hp = ARC.state().hp;
    if (!game && data) { var best = G.slice().sort(function (a, b) { return count(L, b) - count(L, a); })[0]; game = best.id; }
    var g = ARC.game(game) || G[0], q = L[key(g)], own = q && q.me && !q.top.some(function (x) { return x.me; }) ? q.me : null, name = ARC.hsName();
    rennen = !!g.zeit;
    var join = ARC.teacher && !ARC.lk ? "" : hp === 1 ? '<div class="hjoin on"><span>Du machst mit als <b>' + esc(name) + '</b>.</span><button type="button" class="sb" data-hs="out">Nicht mehr mitmachen</button></div>'
      : '<div class="hjoin"><span><b>Möchtest du mitmachen?</b> ' + (ARC.lk ? "Dann sehen alle Klassen deinen Namen und deine Rekorde." : "Dann sehen alle Klassen deinen Vornamen, deine Klasse und deine Rekorde.") + '</span><button type="button" class="sb pri" data-hs="in"' + (name ? "" : " disabled") + ">Ja, mitmachen</button></div>";
    var body = !data ? '<p class="hempty">' + (err ? esc(err) : "Einen Moment, die Bestenliste lädt …") + "</p>"
      : data.off && scope === "k" ? '<p class="hempty">Für diese Klasse ist die Bestenliste ausgeschaltet.</p>'
      : !q ? '<p class="hempty">' + (span === "w" ? "Diese Woche steht hier noch niemand. Wer holt sich Platz 1?" : "Hier steht noch niemand. Wer holt sich Platz 1?") + "</p>"
      : '<ol class="hlist">' + q.top.map(row).join("") + (own ? '<li class="gap" aria-hidden="true">···</li>' + row({ r: own.r, s: own.s, n: name, me: 1, k: ARC.lk ? "lehrkraft" : scope === "a" ? ARC.klasse().replace(/-[a-z0-9]+$/, "") : "" }) : "") + (q.lk && !ARC.lk ? (own ? "" : '<li class="gap" aria-hidden="true">···</li>') + row(q.lk) : "") + "</ol>";
    return '<div class="hs">' + join + (msg ? '<p class="hmsg" role="status">' + esc(msg) + "</p>" : "") +
      '<div class="hsegs">' + (ARC.lk ? seg("Wer", scope === "a" ? "a" : "c:" + cls, [["a", "Alle Klassen"]].concat(Object.keys(window.ACA_KLASSEN || {}).map(function (c) { return ["c:" + c, esc(ACA_KLASSEN[c].name)]; }))) : seg("Wer", scope, [["k", "Meine Klasse"], ["a", "Alle Klassen"]])) + seg("Zeitraum", span, [["w", "Diese Woche"], ["e", "Ewige Bestenliste"]]) + "</div>" +
      '<div class="hgames" role="group" aria-label="Spiel">' + G.map(function (x) { return '<button type="button" data-hsg="' + x.id + '" aria-pressed="' + (x.id === g.id) + '"><img src="/academy/design/art/arcade-' + x.id + '.webp" alt="" width="46" height="46" loading="lazy" decoding="async"><span>' + esc(x.title) + "</span></button>"; }).join("") + "</div>" +
      '<div class="hboard"><h2>' + esc(g.title) + '</h2>' + (g.zeit ? '<div class="hrace"><label for="hstr">Strecke</label><select id="hstr" data-hstr>' + Z.folge.map(function (n) { return '<option value="' + n + '"' + (n === strecke ? " selected" : "") + ">" + esc(Z.namen[n]) + "</option>"; }).join("") + "</select>" + seg("Rennart", td ? "td1" : "td0", [["td0", "Ohne Takedowns"], ["td1", "Mit Takedowns"]]) + "</div>" : "") + body + '<p class="hfoot">' + (span === "w" ? "Die Wochenliste beginnt jeden Montag neu." : "Hier zählt der beste Rekord aller Zeiten.") + (g.zeit ? " Gewertet werden Rennen vorwärts mit der normalen Rundenzahl, sieben Gegnern (Mittel oder Schwer) und normalem Verkehr." : "") + "</p></div></div>"; }
  function click(e) {
    var b = e.target.closest("[data-hs],[data-hsg]"); if (!b) return false; var q = b.dataset, sel = "";
    if (q.hsg) { game = q.hsg; sel = '[data-hsg="' + q.hsg + '"]'; }
    else if (q.hs === "k" || q.hs === "a") { scope = q.hs; sel = '[data-hs="' + q.hs + '"]'; }
    else if (/^c:/.test(q.hs || "")) { scope = "k"; cls = q.hs.slice(2); sel = '[data-hs="' + q.hs + '"]'; var z = cache[cls]; data = z ? z.d : null; err = ""; load(!z); }
    else if (q.hs === "td0" || q.hs === "td1") { td = q.hs === "td1"; sel = '[data-hs="' + q.hs + '"]'; }
    else if (q.hs === "w" || q.hs === "e") { span = q.hs; sel = '[data-hs="' + q.hs + '"]'; }
    else if (q.hs === "in") { b.disabled = true; b.textContent = "Moment …"; ARC.hsJoin().then(function (j) { if (j && !j.off) { data = j; at = Date.now(); } msg = "Du bist dabei! Viel Spaß beim Rekordejagen."; redraw(); }).catch(function () { msg = "⚠️ Keine Verbindung. Versuch es gleich noch einmal."; redraw(); }); return true; }
    else if (q.hs === "out") { if (!confirm("Wirklich nicht mehr mitmachen? Dein Name und deine Rekorde verschwinden aus der Bestenliste. Deine eigenen Rekorde bleiben gespeichert.")) return true;
      b.disabled = true; b.textContent = "Moment …"; ARC.hsOut().then(function () { msg = "Du stehst nicht mehr in der Bestenliste."; load(true); redraw(); }).catch(function () { msg = "⚠️ Keine Verbindung. Versuch es gleich noch einmal."; redraw(); }); return true; }
    msg = ""; try { LW.sfx.tap(); } catch (x) {} redraw(); var f = document.querySelector(sel); if (f) f.focus({ preventScroll: true }); return true; }
  /* Streckenauswahl: funktioniert auf beiden Seiten (Lumina Station und Startseite der Lehrkraft) ohne eigene Anbindung */
  document.addEventListener("change", function (e) { if (!e.target.matches || !e.target.matches("[data-hstr]")) return; strecke = +e.target.value; redraw(); var f = document.querySelector("[data-hstr]"); if (f) f.focus({ preventScroll: true }); });
  return { html: html, click: click, onDraw: function (f) { redraw = f; } };
})();
