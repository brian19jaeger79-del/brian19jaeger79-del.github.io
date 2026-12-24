/* Arbeitsblätter der Klassen-Academies – gemeinsamer Teil + Ansicht der Lernenden (Reiter „Arbeitsblätter“ in /academy/)
   Jede Klasse aus klassen.js hat den Reiter von selbst, auch neue (abschalten:  arbeitsblaetter: false). Der Drive-Ordner entsteht beim ersten Öffnen in „Meine Academies“.
   Die Dateien liegen in Google Drive (Ordner „Lerngalaxie – Arbeitsblätter“),
   das Lerngalaxie-Apps-Script liefert Liste und Dateien aus (Aktionen ws…, siehe /lib/apps-script-werkzeuge.gs).
   Lernende bekommen nur, was sichtbar ist. Die Lehrkraft-Ansicht steht in /academy-klassen/arbeitsblaetter.js.
   Eintrag: {id, p: Ordner-ID ("" = ganz oben), n: Name, d: 1 = Ordner, m: Dateityp, s: Größe, t: eingestellt am, v: "x" versteckt / Datum} */
(function () {
  "use strict";
  var AB = (window.ACA_AB = {}), esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  AB.on = function (code) { var k = (window.ACA_KLASSEN || {})[code]; return !!k && k.arbeitsblaetter !== false; };
  AB.MAX = 20 * 1048576;

  var TYPES = [[/\.pdf$/i, "PDF", "#c0392b"], [/\.(docx?|odt|rtf|dotx?)$/i, "Word", "#2b579a"], [/\.(pptx?|ppsx|odp)$/i, "Folien", "#b7472a"], [/\.(xlsx?|ods|csv)$/i, "Tabelle", "#1d6f42"],
    [/\.(png|jpe?g|gif|webp|heic|svg)$/i, "Bild", "#7a5bb0"], [/\.(mp3|m4a|wav|ogg|aac)$/i, "Audio", "#a86008"], [/\.(mp4|mov|webm)$/i, "Video", "#166a78"], [/\.(txt|md)$/i, "Text", "#4b566b"], [/\.zip$/i, "ZIP", "#4b566b"]];
  AB.google = function (x) { return /^application\/vnd\.google-apps\./.test(x.m || ""); };
  AB.type = function (x) { if (AB.google(x)) return { t: "PDF", c: "#c0392b" }; var h = TYPES.find(function (y) { return y[0].test(x.n); }); return h ? { t: h[1], c: h[2] } : { t: "Datei", c: "#4b566b" }; };
  AB.title = function (x) { return x.d ? x.n : x.n.replace(/\.[a-z0-9]{1,5}$/i, ""); };
  AB.size = function (s) { return !s ? "" : s < 1024 * 1024 ? Math.max(1, Math.round(s / 1024)) + " KB" : (s / 1048576).toFixed(1).replace(".", ",") + " MB"; };
  AB.day = function (t) { return t ? new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long" }) : ""; };
  AB.sort = function (l) { return l.slice().sort(function (a, b) { return (b.d || 0) - (a.d || 0) || a.n.localeCompare(b.n, "de", { numeric: true, sensitivity: "base" }); }); };
  AB.kids = function (all, id) { return AB.sort(all.filter(function (x) { return x.p === (id || ""); })); };
  AB.path = function (all, id) { var out = [], by = {}; all.forEach(function (x) { by[x.id] = x; }); for (var i = 0, c = by[id]; c && i < 12; i++) { out.unshift(c); c = by[c.p]; } return out; };
  AB.under = function (all, id) { return all.filter(function (x) { return !x.d && AB.path(all, x.id).some(function (y) { return y.id === id; }); }); };
  AB.icon = function (x) { var t = AB.type(x); return '<span class="abi" style="--c:' + t.c + '" aria-hidden="true">' + t.t + "</span>"; };
  AB.folder = '<svg class="abf" width="44" height="36" viewBox="0 0 44 36" aria-hidden="true"><path d="M3 7a4 4 0 0 1 4-4h9l5 5h16a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#e2a24e"/><path d="M3 14h38v15a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#f6c680"/></svg>';

  /* ---------- Script ---------- */
  AB.api = async function (action, payload, ms) {
    try { return await window.LW.toolsRaw(action, payload, ms || 40000); }
    catch (e) { throw /unknown action/i.test(e.message) ? new Error("Das Google-Script kennt die Arbeitsblätter noch nicht.") : e; }
  };
  /* Datei holen → Adresse zum Sichern (bei vielen gleichzeitigen Klicks der Klasse bis zu zwei weitere Versuche) */
  AB.fetch = async function (k, id, token) {
    var j, err;
    for (var i = 0; i < 3 && !j; i++) {
      if (i) await new Promise(function (r) { setTimeout(r, 900 * i + Math.random() * 1500); });
      try { j = await AB.api("wsGet", token ? { k: k, id: id, token: token } : { k: k, id: id }, 90000); } catch (e) { err = e; if (/gibt es hier|zu groß|kennt die/.test(e.message)) break; }
    }
    if (!j) throw err;
    var s = atob(j.data), u = new Uint8Array(s.length); for (var n = 0; n < s.length; n++) u[n] = s.charCodeAt(n);
    return { name: j.name, url: URL.createObjectURL(new Blob([u], { type: j.mime || "application/octet-stream" })), view: /^(application\/pdf|image\/(png|jpeg|gif|webp)|audio\/|video\/)/.test(j.mime || "") };
  };
  AB.save = function (f) { var a = document.createElement("a"); a.href = f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); };

  /* ---------- Ansicht der Lernenden ---------- */
  var K = "", LIST = null, STATE = "", DIR = "", GOT = {}, redraw = function () {};
  var ck = function () { return "aca-ab-" + K; };
  AB.items = function (code) {
    if (code !== K) { K = code; DIR = ""; GOT = {}; try { LIST = JSON.parse(localStorage.getItem(ck()) || "null"); } catch (e) { LIST = null; } }
    return (LIST || []).filter(function (x) { return !x.d; }).map(function (x) { return { ab: x.id, at: x.t || 0, title: AB.title(x), info: AB.path(LIST, x.p).map(function (y) { return y.n; }).join(" "), href: "", lv: ["10", "11", "13", "all"], tags: [] }; });
  };
  AB.load = async function (code, draw) {
    redraw = draw; AB.items(code);
    try { var j = await AB.api("wsList", { k: code }); LIST = j.items || []; STATE = ""; try { localStorage.setItem(ck(), JSON.stringify(LIST)); } catch (e) {} }
    catch (e) { STATE = e.message; }
    if (DIR && !LIST.some(function (x) { return x.id === DIR; })) DIR = "";
    redraw(true);
  };
  /* „Neu“: in den letzten 14 Tagen eingestellt und auf diesem Gerät noch nicht geholt */
  AB.fresh = function (i, seen) { return !seen["ab:" + i.ab] && Date.now() - i.at < 14 * 864e5; };
  var row = function (x, seen, where) {
    var g = GOT[x.id], big = x.s > AB.MAX, neu = AB.fresh({ ab: x.id, at: x.t || 0 }, seen), meta = [where, "seit " + AB.day(x.t), AB.size(x.s)].filter(Boolean).join(" · ");
    var act = big ? '<span class="badge closed">Zu groß zum Laden</span>'
      : g && g.url ? (g.view ? '<a class="abb" href="' + g.url + '" target="_blank" rel="noopener">Ansehen</a>' : "") + '<a class="abb p" href="' + g.url + '" download="' + esc(g.name) + '">Noch einmal sichern</a>'
      : '<button class="abb p" type="button" data-ab="' + esc(x.id) + '"' + (g === 1 ? " disabled" : "") + ' aria-label="' + esc(AB.title(x)) + ' herunterladen">' + (g === 1 ? "Wird geladen …" : "Herunterladen") + "</button>";
    return '<li class="abr">' + AB.icon(x) + '<div class="abt"><b>' + esc(AB.title(x)) + (neu ? ' <span class="badge new">Neu</span>' : "") + "</b><span>" + esc(meta) + "</span>" + (g && g.err ? '<span class="abe" role="status">' + esc(g.err) + "</span>" : "") + '</div><div class="aba">' + act + "</div></li>";
  };
  AB.html = function (seen) {
    if (!LIST) return '<div class="empty"><h3>' + (STATE ? "Die Arbeitsblätter sind gerade nicht erreichbar" : "Arbeitsblätter werden geladen …") + "</h3>" + (STATE ? "<p>" + esc(STATE) + '</p><button class="primary" type="button" data-abre>Noch einmal versuchen</button>' : "") + "</div>";
    if (!LIST.length) return '<div class="empty"><h3>Noch keine Arbeitsblätter</h3><p>Sobald deine Lehrkraft etwas einstellt, findest du es hier.</p></div>';
    var p = AB.path(LIST, DIR), l = AB.kids(LIST, DIR), dirs = l.filter(function (x) { return x.d; }), files = l.filter(function (x) { return !x.d; });
    var nav = p.length ? '<nav class="abn" aria-label="Ordner"><button type="button" data-abd="">Alle Ordner</button>' + p.map(function (x, i) { return '<span aria-hidden="true">›</span>' + (i === p.length - 1 ? '<b aria-current="page">' + esc(x.n) + "</b>" : '<button type="button" data-abd="' + esc(x.id) + '">' + esc(x.n) + "</button>"); }).join("") + "</nav>" : "";
    var D = dirs.map(function (x) { var u = AB.under(LIST, x.id), n = u.filter(function (y) { return AB.fresh({ ab: y.id, at: y.t || 0 }, seen); }).length;
      return '<button class="abd" type="button" data-abd="' + esc(x.id) + '">' + AB.folder + "<span><b>" + esc(x.n) + "</b><small>" + (u.length ? u.length + (u.length === 1 ? " Datei" : " Dateien") : "leer") + "</small></span>" + (n ? '<span class="badge new">' + n + " neu</span>" : "") + "</button>"; }).join("");
    return '<div class="abp">' + nav + (D ? '<div class="abds">' + D + "</div>" : "") + (files.length ? '<ul class="abl">' + files.map(function (x) { return row(x, seen); }).join("") + "</ul>" : !D ? '<p class="abx">Dieser Ordner ist noch leer.</p>' : "") + "</div>";
  };
  /* Treffer der Suche */
  AB.found = function (items, seen) { return '<div class="abp"><ul class="abl">' + items.map(function (i) { var x = LIST.find(function (y) { return y.id === i.ab; }); return x ? row(x, seen, AB.path(LIST, x.p).map(function (y) { return y.n; }).join(" › ")) : ""; }).join("") + "</ul></div>"; };
  /* Klicks im Kartenbereich; mark(id) merkt „schon geholt“ */
  AB.click = function (e, mark) {
    var d = e.target.closest("[data-abd]"); if (d) { DIR = d.dataset.abd; redraw(); return true; }
    if (e.target.closest("[data-abre]")) { STATE = ""; redraw(); AB.load(K, redraw); return true; }
    var b = e.target.closest("[data-ab]"); if (!b) return false;
    var id = b.dataset.ab; GOT[id] = 1; redraw();
    AB.fetch(K, id).then(function (f) { GOT[id] = f; mark(id); AB.save(f); redraw(); }, function (x) { GOT[id] = { err: x.message }; redraw(); });
    return true;
  };
})();
