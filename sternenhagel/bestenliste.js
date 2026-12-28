/* Sternenhagel, freie Seite: eigene Bestenliste, völlig getrennt von Lerngalaxie und Academy.
   Gespeichert wird im Escape-Room-Script im eigenen Raum RAUM (eigenes Tabellenblatt), je Gerät eine Zeile: team = Name, points = Rekord, message = { r: Stand, w: Woche, s: Rekord der Woche, k: Sektor }.
   Gesendet wird nur, wenn sich ein Rekord verbessert; ohne Verbindung wird es beim nächsten Besuch nachgeholt. Austragen = Zeile mit leerem Namen überschreiben.
   Aufräumen: /sternenhagel/#verwalten zeigt ✕ hinter jedem Eintrag; gelöscht wird mit dem Lehrkraft-Passwort des Scripts, das Gerät kann sich danach nicht mehr eintragen.
   Stand auf dem Gerät: localStorage „sternenhagel-frei-<Stand>“ = { id, n Name, b Rekord, w Woche, s Wochenrekord, k Sektor, o noch nicht gesendet }.
   Alles zurücksetzen (Rekorde, Namen, Schiffe, Token, gesehener Vorspann, Bestenliste): in index.html SH_STAND um 1 erhöhen. Einträge mit anderem Stand zählen nicht mehr. */
window.BL = (function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbyW2AUqQaOUYNukqbZRJ2twrAwBbTyzFmUTBi3DvuWqcy3OeU6_U5TIUXd42b-YMJq4/exec?room=sternenhagel-frei", STAND = window.SH_STAND || 1, KEY = "sternenhagel-frei-" + STAND, MAX = 5000000, D = document, B = {}, box = null, span = "w", rows = null, zeit = 0, letzte = 0, mem = null;
  var ADMIN = location.hash === "#verwalten", pin = "";
  function me() { var o = mem; try { o = JSON.parse(localStorage.getItem(KEY)) || o; } catch (e) {} o = o || {}; if (!o.id) { o.id = "s-" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); o.b = 0; put(o); } if (o.w !== woche()) { o.w = woche(); o.s = 0; } return o; }
  function put(o) { mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function woche() { var d = new Date(); return Math.floor((Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5) + 3) / 7); } /* wechselt montags */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function num(n) { return Number(n).toLocaleString("de-DE"); }
  function sauber(s) { return String(s || "").replace(/[<>"&\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim().slice(0, 14); }
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/0/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/4|@/g, "a").replace(/5|\$/g, "s").replace(/[^a-zß]/g, ""); }
  /* Grobe Schimpfwörter werden bei der Eingabe abgelehnt und in der Liste nicht angezeigt */
  var PFUI = /fick|fuck|fotze|hure|nutte|wichs|arschl|schlampe|missgeburt|hitler|nazi|heilh|nigg|neger|kanak|schwuchtel|bitch|cunt|penis|vagina|porn|vergewalt|spasti|mongo/;
  function pfui(n) { return PFUI.test(norm(n)); }
  function call(opt) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000); return fetch(API + (opt ? "" : "&action=teams"), Object.assign({ signal: c.signal }, opt)).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "Fehler"); return j; }).finally(function () { clearTimeout(t); }); }
  function post(o) { return call({ method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: true, body: JSON.stringify(o) }); }
  function laden(neu) { if (rows && !neu && Date.now() - zeit < 30000) return Promise.resolve(rows); return call().then(function (j) { zeit = Date.now(); return rows = (j.teams || []).map(function (t) { var m = {}; try { m = JSON.parse(t.message) || {}; } catch (e) {} return { r: +m.r || 1, id: String(t.teamId), n: sauber(t.team), a: Math.floor(+t.points) || 0, w: m.w === woche() ? Math.floor(+m.s) || 0 : 0, k: Math.floor(+m.k) || 0 }; }).filter(function (r) { return r.r === STAND && r.n && !pfui(r.n) && r.a >= 0 && r.a <= MAX && r.w <= MAX; }); }); }
  function senden() { var o = me(); if (!o.n) return Promise.resolve(); o.o = 1; put(o); return post({ action: "save", team: { teamId: o.id, team: o.n, points: o.b || 0, message: JSON.stringify({ r: STAND, w: o.w, s: o.s || 0, k: o.k || 0 }), updatedAt: Date.now() } }).then(function (j) { rows = null; var z = me(); if (z.b === o.b && z.s === o.s && z.n === o.n) { delete z.o; put(z); } if (j.kicked) throw new Error("gesperrt"); }); }
  function liste(sp) { var f = sp === "w" ? "w" : "a", l = rows.filter(function (r) { return r[f] > 0; }).sort(function (x, y) { return y[f] - x[f]; }); l.forEach(function (r, i) { r.r = i && l[i - 1][f] === r[f] ? l[i - 1].r : i + 1; r.p = r[f]; }); return l; }

  /* ---------- Anbindung ans Spiel ---------- */
  B.best = function () { return me().b || 0; };
  B.ende = function (n, sektor) { var o = me(), rec = n > (o.b || 0), neu = rec || n > (o.s || 0); letzte = n; if (rec) { o.b = n; o.k = sektor; } if (n > (o.s || 0)) o.s = n; put(o);
    platz("Dein Platz wird gesucht …"); (o.n && (neu || o.o) && n > 0 ? senden() : Promise.resolve()).then(function () { return laden(true); }).then(function () { if (!o.n) return platz("Mit einem Namen kommst du in die Bestenliste."); var f = function (s) { var q = liste(s).filter(function (r) { return r.id === o.id; })[0]; return q && { r: q.r }; }, w = f("w"), a = f("a"); platz((w ? "Diese Woche: <b>Platz " + w.r + "</b>" : "") + (a ? (w ? " · " : "") + "Insgesamt: <b>Platz " + a.r + "</b>" : "")); }).catch(function (e) { platz(/gesperrt/.test(e.message) ? "" : "Keine Verbindung zur Bestenliste. Deine Punkte werden später nachgetragen."); });
    return { best: Math.max(o.b || 0, n), record: rec }; };
  /* Die Zeile steht in jedem Fenster des Spiels (ARC.frei); gefüllt wird sie erst am Rundenende */
  var text = ""; function platz(t) { text = t; malen(); }
  function malen() { var e = D.getElementById("bl-platz"); if (e && e._t !== text) { e._t = text; e.innerHTML = text; } }
  B.html = '<p id="bl-platz" role="status" style="min-height:1em"></p><button type="button" class="lnk bl-auf">🏆 Bestenliste</button>';

  /* ---------- Fenster ---------- */
  function auf(h) { if (!box) { box = D.createElement("div"); box.className = "over bl"; box.innerHTML = '<div class="box" role="dialog" aria-modal="true"></div>'; D.body.appendChild(box); } box.hidden = false; box.firstChild.innerHTML = h; box.scrollTop = 0; return box.firstChild; }
  function zu() { if (box) box.hidden = true; var g = D.querySelector("#bx .go"); if (window.TITEL && TITEL.an) TITEL.fokus(); else if (g) g.focus({ preventScroll: true }); }
  function name(danach) { var o = me(), b = auf("<h1>" + (o.n ? "Name ändern" : "Wie heißt du?") + '</h1><p>Dieser Name steht in der Bestenliste, für alle sichtbar. Nimm am besten einen Spitznamen.</p><form><input id="bl-n" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Dein Name" value="' + esc(o.n || "") + '"><p class="bl-f" role="alert"></p><button class="go" type="submit">Speichern</button></form><button type="button" class="lnk bl-ohne">' + (o.n ? "Zurück" : "Ohne Bestenliste spielen") + "</button>"), i = b.querySelector("input"), f = b.querySelector(".bl-f"), k = b.querySelector(".go"); i.focus(); if (o.n) i.select();
    b.querySelector(".bl-ohne").onclick = function () { if (!o.n) { o = me(); o.x = 1; put(o); } danach ? danach() : zu(); };
    b.querySelector("form").onsubmit = function (e) { e.preventDefault(); var n = sauber(i.value); if (n.length < 2) return f.textContent = "Bitte mindestens zwei Zeichen."; if (pfui(n)) return f.textContent = "Bitte nimm einen anderen Namen."; k.disabled = true; f.textContent = "Einen Moment …";
      laden(true).catch(function () { return []; }).then(function (R) { k.disabled = false; o = me(); if (R.some(function (r) { return r.id !== o.id && r.n.toLowerCase() === n.toLowerCase(); })) return f.textContent = "Diesen Namen gibt es schon. Nimm einen anderen."; o.n = n; delete o.x; put(o); if (o.b > 0 || o.s > 0) senden().catch(function () {}); danach ? danach() : zu(); }); }; }
  function tafel() { var o = me(), b = auf('<h1>🏆 Bestenliste</h1><div class="bl-t"><button type="button" data-s="w">Diese Woche</button><button type="button" data-s="a">Insgesamt</button></div><div class="bl-l" aria-live="polite"><p>Lädt …</p></div><button class="go" type="button">Zurück</button><button type="button" class="lnk bl-nam">' + (o.n ? "Du spielst als " + esc(o.n) + " · ändern" : "Namen eintragen und mitmachen") + "</button>" + (o.n ? '<button type="button" class="lnk bl-weg">Mich aus der Liste löschen</button>' : "") + (ADMIN ? '<p><small>Verwaltung: ✕ löscht einen Eintrag.</small></p>' : ""));
    b.querySelector(".go").onclick = zu; b.querySelector(".bl-nam").onclick = function () { name(tafel); };
    var w = b.querySelector(".bl-weg"); if (w) w.onclick = function () { if (!confirm("Deinen Namen und deine Punkte wirklich aus der Bestenliste löschen?")) return; w.disabled = true; post({ action: "save", team: { teamId: o.id, team: "", points: 0, message: "", updatedAt: Date.now() } }).then(function () { put({ id: o.id, x: 1, w: woche(), s: 0, b: 0 }); rows = null; tafel(); }).catch(function () { w.disabled = false; alert("Keine Verbindung. Versuch es gleich noch einmal."); }); };
    var L = b.querySelector(".bl-l"), T = b.querySelectorAll(".bl-t button"); function zeig() { T.forEach(function (t) { t.setAttribute("aria-pressed", t.dataset.s === span); }); if (!rows) return; var l = liste(span), i = -1; l.forEach(function (r, n) { if (r.id === o.id) i = n; }); var top = l.slice(0, ADMIN ? 500 : 20); if (i >= top.length) top.push(l[i]);
      L.innerHTML = l.length ? "<ol>" + top.map(function (r) { return "<li" + (r.id === o.id ? ' class="ich"' : "") + '><b>' + (r.r < 4 ? ["🥇", "🥈", "🥉"][r.r - 1] : r.r + ".") + "</b><span>" + esc(r.n) + "</span><em>" + num(r.p) + "</em>" + (ADMIN ? '<button type="button" data-x="' + esc(r.id) + '" aria-label="' + esc(r.n) + ' löschen">✕</button>' : "") + "</li>"; }).join("") + "</ol>" : "<p>" + (span === "w" ? "Diese Woche hat noch niemand gespielt. Hol dir den ersten Platz!" : "Noch keine Einträge. Hol dir den ersten Platz!") + "</p>"; var m = L.querySelector(".ich"); if (m) m.parentNode.scrollTop = m.offsetTop - m.parentNode.offsetTop - 80; }
    T.forEach(function (t) { t.onclick = function () { span = t.dataset.s; zeig(); }; });
    L.onclick = function (e) { var id = e.target.dataset.x, r = id && rows.filter(function (q) { return q.id === id; })[0]; if (!r || !confirm("„" + r.n + "“ wirklich aus der Bestenliste löschen?")) return; pin = pin || prompt("Lehrkraft-Passwort:") || ""; if (!pin) return; post({ action: "delete", teamId: id, pin: pin }).then(function () { return laden(true); }).then(zeig).catch(function (e) { alert(e.message === "pin" ? "Das Passwort stimmt nicht." : "Keine Verbindung."); if (e.message === "pin") pin = ""; }); };
    zeig(); laden(true).then(zeig).catch(function () { L.innerHTML = "<p>Die Bestenliste lädt gerade nicht. Versuch es gleich noch einmal.</p>"; }); }
  D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".bl-auf")) tafel(); });
  /* Vor der ersten Runde (Knopf Start) wird einmal nach dem Namen gefragt, danach geht es mit f weiter */
  B.frage = function (f) { var o = me(); if (o.n || o.x) return f(); name(function () { zu(); f(); }); };
  /* Nach dem Aufbau des Spiels */
  B.start = function () { new MutationObserver(function () { var h = D.querySelector("#bx .big"); if (!h) text = ""; malen(); }).observe(D.getElementById("bx"), { childList: true }); var o = me(); if (ADMIN) tafel(); else if (o.n && o.o) senden().catch(function () {}); };
  B.sektor = function () { try { return window.__game.s.sector + 1; } catch (e) { return 0; } };
  return B;
})();
