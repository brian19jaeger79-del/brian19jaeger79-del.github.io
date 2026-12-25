/**
 * Herrn Jaegers Lernwelt – Apps Script für die Unterrichts-Werkzeuge
 * (KI-Feedback-Werkstatt, Exit Ticket, Peer-Feedback, Word Fighters, Short Story Lab, Ideen-Board, Academy-Fortschritt)
 *
 * EINRICHTUNG (einmalig, ca. 5 Minuten):
 * 1. script.google.com → „Neues Projekt“ → diesen ganzen Code einfügen (alles ersetzen) → speichern.
 * 2. Zahnrad „Projekteinstellungen“ → ganz unten „Script-Eigenschaften“ → Eigenschaft hinzufügen:
 *      ANTHROPIC_API_KEY  =  dein Claude-Console-Schlüssel (derselbe wie im Escape-Room-Skript)
 * 3. Oben „Bereitstellen“ → „Neue Bereitstellung“ → Typ „Web-App“
 *      Ausführen als: Ich   ·   Zugriff: Jeder
 *    → Bereitstellen → Zugriff erlauben → die Web-App-URL (endet auf /exec) kopieren.
 * 4. Die URL an Claude geben (oder selbst in /lib/tools-config.js eintragen).
 * Die Daten landen automatisch in einer Tabelle „Lernwelt-Werkzeuge – Daten“ in deinem Google Drive.
 * Nach Code-Änderungen: „Bereitstellen“ → „Bereitstellungen verwalten“ → Stift → Version „Neu“.
 * SEIT DEZEMBER 2026: Die KI-Anweisungen stehen in den Webseiten (lib/lw-ai.js). Neue oder geänderte KI-Funktionen
 *   brauchen darum KEIN neues Einfügen dieses Scripts mehr – Claude erledigt das über GitHub.
 *   Kostenbremse: Script-Eigenschaft AI_DAILY_LIMIT (Standard 150 KI-Anfragen pro Tag).
 *   Kontingente pro Aufgabe (z. B. „max. 30 Rückmeldungen“) stellen die Webseiten selbst ein (config.quota) – auch dafür
 *   muss dieses Script nicht mehr geändert werden.
 * Listening Studio (Hörverstehen): funktioniert sofort mit dem ANTHROPIC_API_KEY.
 *   Optional für MP3-Dateien mit natürlichen Stimmen: Script-Eigenschaft GOOGLE_TTS_KEY = API-Schlüssel der
 *   Google „Cloud Text-to-Speech API“ (console.cloud.google.com → API aktivieren → Anmeldedaten → API-Schlüssel).
 *   Ohne diesen Schlüssel liest die Seite den Hörtext mit den Stimmen des Geräts vor.
 * Ideen-Board: Dateien (PDF, Word, Videos, Sprachaufnahmen …) landen im Drive-Ordner „Lerngalaxie – Ideen-Board Uploads“.
 *   WICHTIG, EINMALIG: oben in der Funktionsauswahl „driveEinrichten“ wählen → „Ausführen“ → „Berechtigungen prüfen“
 *   → dein Konto → „Erweitert“ → „Zu … wechseln (unsicher)“ → „Zulassen“. Erst danach dürfen Dateien hochgeladen werden.
 */

var MODEL = "claude-sonnet-5-5";       // gutes Feedback + gute Handschrift-Erkennung
var MAX_IMAGES = 4;
var MAX_IMAGE_CHARS = 7000000;         // pro Bild, entspricht ca. 5 MB
var KEEP_DAYS = 120;                   // ältere Sitzungen werden automatisch gelöscht

function doGet() { return out_({ ok: true, service: "lernwelt-werkzeuge" }); }

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents || "{}");
    var a = b.action;
    if (a === "create") return out_(create_(b));
    if (a === "session") return out_(session_(b));
    if (a === "submit") return out_(submit_(b));
    if (a === "list") return out_(list_(b));
    if (a === "get") return out_(get_(b));
    if (a === "upload") return out_(upload_(b));
    if (a === "linkinfo") return out_(linkinfo_(b));
    if (a === "remove") return out_(remove_(b));
    if (a === "update") return out_(update_(b));
    if (a === "transcribe") return out_(transcribe_(b));
    if (a === "feedback") return out_(feedback_(b));
    if (a === "boardgen") return out_(boardgen_(b));
    if (a === "langcheck") return out_(langcheck_(b));
    if (a === "bulk") return out_(bulk_(b));
    if (a === "textgen") return out_(textGen_(b));
    if (a === "listenscript") return out_(listenScript_(b));
    if (a === "listentasks") return out_(b.exam ? listenExam_(b) : listenTasks_(b));
    if (a === "audiofind") return out_(audioFind_(b));
    if (a === "tts") return out_(tts_(b));
    if (a === "listenupload") return out_(listenUpload_(b));
    if (a === "ai") return out_(aiRelay_(b));
    if (a === "acaSave") return out_(acaSave_(b));
    if (a === "acaList") return out_(acaList_(b));
    if (a === "acaDel") return out_(acaDel_(b));
    if (a === "acaCfgGet") return out_(acaCfgGet_());
    if (a === "acaCfgSet") return out_(acaCfgSet_(b));
    if (/^ws[A-Z]/.test(a || "")) return out_(wsRun_(a, b));
    if (a === "hsSave") return out_(hsSave_(b));
    if (a === "hsTop") return out_(hsTop_(b));
    if (a === "hsOut") return out_(hsOut_(b));
    if (a === "hsAll") return out_(hsAll_(b));
    if (a === "hsDel") return out_(hsDel_(b));
    if (a === "ping") return out_({ ok: true, ai: true, v: 4, aca: true, ws: true });
    return out_({ ok: false, error: "unknown action" });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------------- Speicher (Google-Tabelle) ---------------- */
function book_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty("SHEET_ID"), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create("Lernwelt-Werkzeuge – Daten");
    p.setProperty("SHEET_ID", ss.getId());
    var s1 = ss.getSheets()[0]; s1.setName("sessions"); s1.appendRow(["code", "kind", "secret", "config", "created"]);
    ss.insertSheet("entries").appendRow(["code", "id", "name", "data", "time"]);
  }
  return ss;
}
function sh_(n) { return book_().getSheetByName(n); }
function rows_(n) { var s = sh_(n), v = s.getDataRange().getValues(); return { s: s, v: v }; }
function findSession_(code) {
  var r = rows_("sessions");
  for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code) return { row: i + 1, code: code, kind: r.v[i][1], secret: String(r.v[i][2]), config: JSON.parse(r.v[i][3] || "{}") };
  return null;
}
function clean_(s, n) { return String(s == null ? "" : s).slice(0, n || 200); }
function newCode_() {
  var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", c;
  do { c = ""; for (var i = 0; i < 5; i++) c += A.charAt(Math.floor(Math.random() * A.length)); } while (findSession_(c));
  return c;
}

function create_(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    tidy_();
    var code = newCode_(), secret = Utilities.getUuid();
    sh_("sessions").appendRow([code, clean_(b.kind, 20), secret, JSON.stringify(b.config || {}).slice(0, 45000), new Date()]);
    return { ok: true, code: code, secret: secret };
  } finally { lock.releaseLock(); }
}

function session_(b) {
  var s = findSession_(clean_(b.code, 10).toUpperCase());
  if (!s) return { ok: false, error: "Code nicht gefunden" };
  if (s.config.closed) return { ok: false, error: "Diese Sitzung ist beendet." };
  return { ok: true, kind: s.kind, config: publicConfig_(s.config) };
}
function publicConfig_(c) { var o = {}; for (var k in c) if (k !== "teacherNotes" && k !== "ek" && k !== "aiSys") o[k] = c[k]; return o; }

/* Karten-Links: nur echte Webadressen speichern (kein javascript: o. Ä.) – gilt auch, wenn jemand die Seite umgeht */
function safeLinks_(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return {};
  var web = function (u) { return typeof u === "string" && /^https?:\/\/\S/i.test(u); };
  if (d.link && !web(d.link)) { delete d.link; delete d.lp; }
  if (d.lp && typeof d.lp === "object" && d.lp.img && !web(d.lp.img)) delete d.lp.img;
  return d;
}
function submit_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s) return { ok: false, error: "Code nicht gefunden" };
  if (s.config.closed) return { ok: false, error: "Diese Sitzung ist beendet." };
  var teacher = b.secret && b.secret === s.secret, board = s.kind === "board";
  if (board && !teacher && s.config.locked) return { ok: false, error: "Die Pinnwand ist gerade gesperrt." };
  if (board) b.data = safeLinks_(b.data);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = rows_("entries"), id = clean_(b.id, 60) || Utilities.getUuid(), data = JSON.stringify(b.data || {});
    if (data.length > 49000) return { ok: false, error: "Zu groß (Bild bitte kleiner)." };
    for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code && String(r.v[i][1]) === id) {
      if (board) { var old = {}; try { old = JSON.parse(r.v[i][3] || "{}"); } catch (e) {}
        var allEdit = !teacher && s.config.ek && b.ek && String(b.ek) === String(s.config.ek) && old.t === "card";
        if (!teacher && !allEdit && old.tok && old.tok !== (b.data || {}).tok) return { ok: false, error: "Nur eigene Karten bearbeiten." };
        if (allEdit && old.tok) { var ad = b.data || {}; ad.tok = old.tok; data = JSON.stringify(ad); }
        if (teacher && old.tok && !(b.data || {}).tok) { var nd = b.data || {}; nd.tok = old.tok; data = JSON.stringify(nd); } }
      r.s.getRange(i + 1, 3, 1, 3).setValues([[clean_(b.name, 80), data, new Date()]]); if (board) bust_(code); return { ok: true, id: id };
    }
    r.s.appendRow([code, id, clean_(b.name, 80), data, new Date()]);
    if (board) bust_(code);
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}

/* Lehrkraft (mit Geheimschlüssel) sieht alles; Schüler nur „public“-Sitzungen (z. B. Peer-Feedback: eigene Rückmeldungen abholen) */
function list_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s) return { ok: false, error: "Code nicht gefunden" };
  var teacher = b.secret && b.secret === s.secret;
  if (s.kind === "board") return boardList_(code, s, teacher);
  if (!teacher && !s.config.publicFor) return { ok: false, error: "Kein Zugriff" };
  var r = rows_("entries"), list = [];
  for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code) {
    var d = {}; try { d = JSON.parse(r.v[i][3] || "{}"); } catch (e) {}
    if (!teacher) { if (String(d[s.config.publicFor] || "").toLowerCase() !== String(b.who || "").toLowerCase()) continue; d = strip_(d); }
    list.push({ id: String(r.v[i][1]), name: String(r.v[i][2]), data: d, time: new Date(r.v[i][4]).getTime() });
  }
  return { ok: true, entries: list, config: teacher ? s.config : publicConfig_(s.config) };
}
/* Ideen-Board: alle sehen alle Karten (ohne Bilddaten und ohne Besitz-Schlüssel), 3 s zwischengespeichert */
function bust_(code) { try { CacheService.getScriptCache().remove("bl_" + code); } catch (e) {} }
function boardList_(code, s, teacher) {
  var cache = CacheService.getScriptCache(), key = "bl_" + code, hit = cache.get(key), entries;
  if (hit) entries = JSON.parse(hit);
  else {
    var r = rows_("entries"); entries = [];
    for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code) {
      var d = {}; try { d = JSON.parse(r.v[i][3] || "{}"); } catch (e) {}
      if (d.img) { d.img = 1; } delete d.tok;
      entries.push({ id: String(r.v[i][1]), name: String(r.v[i][2]), data: d, time: new Date(r.v[i][4]).getTime() });
    }
    var j = JSON.stringify(entries); if (j.length < 95000) { try { cache.put(key, j, 3); } catch (e) {} }
  }
  return { ok: true, entries: entries, config: teacher ? s.config : publicConfig_(s.config) };
}
/* einzelne Karte inkl. Bild (Ideen-Board) */
function get_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s || s.kind !== "board") return { ok: false, error: "Kein Zugriff" };
  var r = rows_("entries");
  for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code && String(r.v[i][1]) === String(b.id)) {
    var d = {}; try { d = JSON.parse(r.v[i][3] || "{}"); } catch (e) {} delete d.tok; return { ok: true, data: d };
  }
  return { ok: false, error: "nicht gefunden" };
}
/* Ideen-Board: Datei in Google Drive ablegen (für alle mit Link sichtbar) */
var MAX_UPLOAD_MB = 15;
function boardFolder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty("BOARD_FOLDER"), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder("Lerngalaxie – Ideen-Board Uploads"); p.setProperty("BOARD_FOLDER", f.getId()); }
  return f;
}
function upload_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s || s.kind !== "board") return { ok: false, error: "Kein Zugriff" };
  var teacher = b.secret && b.secret === s.secret;
  if (!teacher && (s.config.locked || s.config.allowPost === false)) return { ok: false, error: "Die Pinnwand ist gerade gesperrt." };
  var bytes = Utilities.base64Decode(String(b.data || ""));
  if (!bytes.length) return { ok: false, error: "Leere Datei" };
  if (bytes.length > MAX_UPLOAD_MB * 1048576) return { ok: false, error: "Datei zu groß (max. " + MAX_UPLOAD_MB + " MB)." };
  var name = clean_(b.name, 120) || "Datei", f;
  try { f = boardFolder_().createFile(Utilities.newBlob(bytes, clean_(b.mime, 120) || "application/octet-stream", name)); }
  catch (err) { if (/ermission|Berechtigung|authoriz|DriveApp/i.test(String(err))) return { ok: false, error: "Google Drive ist noch nicht freigegeben. Die Lehrkraft muss im Apps Script einmal die Funktion „driveEinrichten“ ausführen und „Zulassen“ klicken." }; throw err; }
  f.setDescription("Ideen-Board " + code);
  var shared = true; try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { shared = false; }
  return { ok: true, id: f.getId(), name: name, size: bytes.length, mime: f.getMimeType(), shared: shared };
}
/* EINMAL IM EDITOR AUSFÜHREN: erteilt die Google-Drive-Berechtigung für Datei-Uploads im Ideen-Board */
/* Einmal ausführen (Funktionsauswahl oben → „setup“ → Ausführen → Zulassen): legt Tabelle und Drive-Ordner an. */
function setup() { book_(); driveEinrichten(); Logger.log("Fertig! Jetzt: Bereitstellen → Neue Bereitstellung → Web-App."); }
function driveEinrichten() {
  var f = boardFolder_(), t = f.createFile("test.txt", "Ideen-Board Test");
  try { t.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { Logger.log("Hinweis: Freigabe per Link ist in deinem Konto gesperrt – Dateien werden trotzdem gespeichert."); }
  t.setTrashed(true);
  Logger.log("✅ Fertig! Uploads landen in: " + f.getName() + " (" + f.getUrl() + ")");
}
function trashFiles_(list) {
  /* Datei nur löschen, wenn keine andere Karte (z. B. in einer Board-Kopie) sie noch benutzt */
  var ids = list.filter(function (d) { return d && d.file && d.file.id; }).map(function (d) { return d.file.id; });
  if (!ids.length) return;
  var v = rows_("entries").v, used = {};
  ids.forEach(function (id) { var n = 0; for (var i = 1; i < v.length; i++) if (String(v[i][3]).indexOf(id) >= 0) n++; used[id] = n; });
  ids.forEach(function (id) { if (used[id] <= 1) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} } });
}
/* Link-Vorschau (Titel, Beschreibung, Bild einer Webseite) */
function linkinfo_(b) {
  var url = clean_(b.url, 1000); if (!/^https?:\/\//i.test(url)) return { ok: false, error: "Kein Link" };
  var cache = CacheService.getScriptCache(), key = "li_" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, url)), hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var o = { ok: true, t: "", d: "", img: "", site: "" };
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { "User-Agent": "Mozilla/5.0 (Lerngalaxie Link-Vorschau)" } });
    var h = r.getContentText().slice(0, 300000);
    var meta = function (k) { var m = h.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)', "i")) || h.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', "i")); return m ? m[1] : ""; };
    var dec = function (x) { return String(x || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim(); };
    var tt = h.match(/<title[^>]*>([^<]*)<\/title>/i);
    o.t = dec(meta("og:title") || (tt ? tt[1] : "")).slice(0, 200); o.d = dec(meta("og:description") || meta("description")).slice(0, 300);
    o.img = dec(meta("og:image") || meta("twitter:image")); if (o.img && o.img.indexOf("//") === 0) o.img = "https:" + o.img;
    if (o.img && !/^https?:/i.test(o.img)) { var base = url.match(/^https?:\/\/[^\/]+/i); o.img = base ? base[0] + (o.img.charAt(0) === "/" ? "" : "/") + o.img : ""; }
    o.site = dec(meta("og:site_name")).slice(0, 80);
  } catch (e) {}
  try { cache.put(key, JSON.stringify(o), 21600); } catch (e) {}
  return o;
}
function strip_(d) { var o = {}; for (var k in d) if (k !== "from") o[k] = d[k]; return o; }

function remove_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s) return { ok: false, error: "Kein Zugriff" };
  var teacher = b.secret && b.secret === s.secret;
  if (!teacher && !(s.kind === "board" && b.tok && b.id)) return { ok: false, error: "Kein Zugriff" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = rows_("entries");
    if (!teacher) {
      for (var k = r.v.length - 1; k >= 1; k--) if (String(r.v[k][0]) === code && String(r.v[k][1]) === b.id) {
        var od = {}; try { od = JSON.parse(r.v[k][3] || "{}"); } catch (e) {}
        if (od.tok !== b.tok) return { ok: false, error: "Nur eigene Karten löschen." };
        if (s.kind === "board") trashFiles_([od]);
        r.s.deleteRow(k + 1);
      }
      bust_(code); return { ok: true };
    }
    if (s.kind === "board") bust_(code);
    for (var i = r.v.length - 1; i >= 1; i--) if (String(r.v[i][0]) === code && (!b.id || String(r.v[i][1]) === b.id)) {
      if (s.kind === "board") { var dd = {}; try { dd = JSON.parse(r.v[i][3] || "{}"); } catch (e) {} trashFiles_([dd]); }
      r.s.deleteRow(i + 1);
    }
    if (!b.id && b.all) { sh_("sessions").deleteRow(s.row); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function update_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s || b.secret !== s.secret) return { ok: false, error: "Kein Zugriff" };
  var c = s.config; for (var k in (b.config || {})) c[k] = b.config[k];
  sh_("sessions").getRange(s.row, 4).setValue(JSON.stringify(c).slice(0, 45000));
  if (s.kind === "board") bust_(code);
  return { ok: true, config: c };
}

function tidy_() {
  try {
    var limit = Date.now() - KEEP_DAYS * 864e5, r = rows_("sessions"), old = {};
    for (var i = r.v.length - 1; i >= 1; i--) if (r.v[i][1] !== "board" && new Date(r.v[i][4]).getTime() < limit) { old[String(r.v[i][0])] = 1; r.s.deleteRow(i + 1); }
    if (!Object.keys(old).length) return;
    var e = rows_("entries");
    for (var j = e.v.length - 1; j >= 1; j--) if (old[String(e.v[j][0])]) e.s.deleteRow(j + 1);
  } catch (err) {}
}

/* ---------------- Lerngalaxie Academy: Klassen-Fortschritt ----------------
   Lernende melden sich in ihrer Klassen-Academy nur mit dem Vornamen an. Pro Gerät + Person gibt es eine Zeile
   im Tabellenblatt „academy“ (Klasse, ID, Name, Daten, Zeit), die bei jeder Meldung überschrieben wird.
   Lesen und Löschen darf nur ein Lehrkraft-Gerät: Es schickt seinen Freischalt-Schlüssel aus /lib/lw-gate.js mit,
   das Script prüft ihn gegen die Prüfsumme CHECK (wird automatisch von der Website gelesen; optional
   Script-Eigenschaft LW_GATE_CHECK). Passwort ändern → funktioniert automatisch weiter. */
var ACA_MAX_ROWS = 6000;
function acaSheet_() {
  var ss = book_(), s = ss.getSheetByName("academy");
  if (!s) { s = ss.insertSheet("academy"); s.appendRow(["klasse", "id", "name", "data", "time"]); }
  return s;
}
function acaKey_(k) { k = clean_(k, 40).toLowerCase(); return /^[a-z0-9][a-z0-9-]{1,39}$/.test(k) ? k : ""; }
function acaSave_(b) {
  var k = acaKey_(b.k), id = clean_(b.id, 60), name = clean_(b.name, 40).replace(/\s+/g, " ").trim();
  if (!k || !id || !name) return { ok: false, error: "Angaben fehlen" };
  var data = JSON.stringify(b.data || {});
  if (data.length > 30000) return { ok: false, error: "Zu viele Daten" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = acaSheet_(), v = s.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) if (String(v[i][0]) === k && String(v[i][1]) === id) {
      s.getRange(i + 1, 3, 1, 3).setValues([[name, data, new Date()]]); return { ok: true };
    }
    if (v.length > ACA_MAX_ROWS) return { ok: false, error: "Speicher voll" };
    s.appendRow([k, id, name, data, new Date()]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function acaHex_(bytes) { return bytes.map(function (x) { var h = ((x + 256) % 256).toString(16); return h.length < 2 ? "0" + h : h; }).join(""); }
function acaCheck_() {
  var p = PropertiesService.getScriptProperties().getProperty("LW_GATE_CHECK");
  if (p) return String(p).trim();
  var cache = CacheService.getScriptCache(), hit = cache.get("lw_gate_check");
  if (hit) return hit;
  var t = UrlFetchApp.fetch("https://brian19jaeger79-del.github.io/lib/lw-gate.js?t=" + Date.now(), { muteHttpExceptions: true }).getContentText();
  var m = String(t).match(/var CHECK = "([0-9a-f]{64})"/);
  if (!m) return "";
  cache.put("lw_gate_check", m[1], 1800);
  return m[1];
}
function acaTeacher_(tok) {
  tok = String(tok || "");
  if (!/^[0-9a-f]{64}$/.test(tok)) return false;
  var c = acaCheck_(); if (!c) return false;
  return acaHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "lw-gate-check:" + tok, Utilities.Charset.UTF_8)) === c;
}
function acaList_(b) {
  if (!acaTeacher_(b.token)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
  var only = b.k ? acaKey_(b.k) : "", v = acaSheet_().getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    if (only && String(v[i][0]) !== only) continue;
    var d = {}; try { d = JSON.parse(v[i][3] || "{}"); } catch (e) {}
    list.push({ k: String(v[i][0]), id: String(v[i][1]), name: String(v[i][2]), data: d, time: new Date(v[i][4]).getTime() });
  }
  return { ok: true, entries: list };
}
function acaDel_(b) {
  if (!acaTeacher_(b.token)) return { ok: false, error: "Kein Zugriff" };
  var k = acaKey_(b.k), ids = {}; (b.ids || []).forEach(function (x) { ids[String(x)] = 1; });
  if (!k) return { ok: false, error: "Klasse fehlt" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = acaSheet_(), v = s.getDataRange().getValues(), n = 0;
    for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === k && (b.all || ids[String(v[i][1])])) { s.deleteRow(i + 1); n++; }
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}

/* Missionen pro Klasse: In „Meine Academies“ per Dropdown/✕ geändert und hier als Script-Eigenschaft ACA_CFG_<klasse>
   gespeichert. Ohne Eintrag gilt die Liste aus /academy/klassen.js. Lesen darf jeder (die Academy braucht es), ändern nur Lehrkräfte. */
/* ACA_CFG_* ist absichtlich OHNE Passwort lesbar (die Academy der Lernenden braucht es).
   Hier dürfen deshalb nie Namen, Passwörter oder andere vertrauliche Angaben stehen. Ausgeliefert werden nur Schlüssel mit ACA_CFG_ am Anfang. */
function acaCfgGet_() {
  var cache = CacheService.getScriptCache(), hit = cache.get("aca_cfg");
  if (hit) return { ok: true, cfg: JSON.parse(hit) };
  var all = PropertiesService.getScriptProperties().getProperties(), cfg = {};
  Object.keys(all).forEach(function (k) { if (k.indexOf("ACA_CFG_") === 0) { try { cfg[k.slice(8)] = JSON.parse(all[k]); } catch (e) {} } });
  cache.put("aca_cfg", JSON.stringify(cfg), 300);
  return { ok: true, cfg: cfg };
}
function acaCfgSet_(b) {
  if (!acaTeacher_(b.token)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
  var k = acaKey_(b.k); if (!k) return { ok: false, error: "Klasse fehlt" };
  var list = (b.missionen || []).map(function (h) { return clean_(h, 200); }).filter(function (h) { return !!h; }).slice(0, 80);
  PropertiesService.getScriptProperties().setProperty("ACA_CFG_" + k, JSON.stringify(list));
  CacheService.getScriptCache().remove("aca_cfg");
  return { ok: true };
}

/* ---------- Bestenliste der Lumina Station (seit 24.12.2026) ----------
   Tabellenblatt „bestenliste“, eine Zeile pro Klasse + Vorname. data = { a: {spiel: Rekord}, w: Woche, s: {spiel: Rekord dieser Woche}, i: [Geräte-Kennungen] }.
   Mitmachen ist freiwillig (die Academy fragt vorher). Ausgeliefert werden nur die besten 10 und der eigene Platz.
   Aus für eine Klasse: Einstellung „ar-<Klasse>“ enthält "best:0". Dann wird nichts gespeichert und die Klasse erscheint auch nicht bei „Alle Klassen“.
   Die Lehrkraft spielt unter der Klasse „lehrkraft“ mit; die Webseite setzt sie in jede Klassenliste ein (hsMix in academy/arcade/core.js).
   Aktionen: hsSave, hsTop, hsOut (Lernende) · hsAll, hsDel (nur Lehrkraft-Geräte). */
var HS_TOP = 10, HS_MAX_ROWS = 2000, HS_CAP = 5000000;
var HS_CAPS = { "kometenritt": 100000, "station-schabernack": 50000, "traktorstrahl": 500000, "imbiss": 500000, "paper-garden": 1000000, "rover-rumpel": 1000000 };  /* höher geht im Spiel nicht: wird abgewiesen */
function hsSheet_() { var ss = book_(), s = ss.getSheetByName("bestenliste"); if (!s) { s = ss.insertSheet("bestenliste"); s.appendRow(["klasse", "person", "name", "data", "time"]); } return s; }
function hsWeek_() { var d = new Date(); return Math.floor((Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000) + 3) / 7); }  /* wechselt montags */
function hsNorm_(n) { n = clean_(n, 40).toLowerCase().trim(); return n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") || n; }
function hsOff_(k) { var c = acaCfgGet_().cfg["ar-" + k]; return Array.isArray(c) && c.indexOf("best:0") >= 0; }
function hsScores_(g) {
  var o = {}; Object.keys(g || {}).slice(0, 40).forEach(function (id) { var n = Math.floor(Number(g[id]));
    if (/^[a-z0-9-]{2,40}$/.test(id) && n > 0 && n <= (HS_CAPS[id] || HS_CAP)) o[id] = n; });
  return o;
}
function hsRows_() {
  var v = hsSheet_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) { var d = {}; try { d = JSON.parse(v[i][3] || "{}"); } catch (e) {}
    out.push({ row: i + 1, k: String(v[i][0]), p: String(v[i][1]), n: String(v[i][2]), d: d, t: new Date(v[i][4]).getTime() }); }
  return out;
}
/* g = Punkte dieser Runde, a = frühere Rekorde beim ersten Mitmachen (zählen nur für „ewig“) */
function hsSave_(b) {
  var k = acaKey_(b.k), name = clean_(b.name, 24).replace(/[<>"]/g, "").replace(/\s+/g, " ").trim(), p = hsNorm_(name), id = clean_(b.id, 60);
  if (!k || !p || !id) return { ok: false, error: "Angaben fehlen" };
  if (hsOff_(k)) return { ok: true, off: true };
  var g = hsScores_(b.g), a = hsScores_(b.a), wk = hsWeek_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var R = hsRows_(), r = R.filter(function (x) { return x.k === k && x.p === p; })[0], d = r ? r.d : {};
    if (!r && R.length >= HS_MAX_ROWS) return { ok: false, error: "Speicher voll" };
    d.a = d.a || {}; if (d.w !== wk || !d.s) { d.w = wk; d.s = {}; }
    Object.keys(a).forEach(function (x) { d.a[x] = Math.max(d.a[x] || 0, a[x]); });
    Object.keys(g).forEach(function (x) { d.a[x] = Math.max(d.a[x] || 0, g[x]); d.s[x] = Math.max(d.s[x] || 0, g[x]); });
    d.i = (d.i || []).filter(function (x) { return x !== id; }).concat(id).slice(-12);
    var s = hsSheet_(), val = [k, p, name, JSON.stringify(d), new Date()];
    if (r) s.getRange(r.row, 1, 1, 5).setValues([val]); else s.appendRow(val);
  } finally { lock.releaseLock(); }
  return hsTop_(b);
}
function hsTop_(b) {
  var k = acaKey_(b.k), p = hsNorm_(b.name), wk = hsWeek_(), off = {}, R = hsRows_().filter(function (r) { if (off[r.k] === undefined) off[r.k] = hsOff_(r.k); return !off[r.k]; });
  if (!k || hsOff_(k)) return { ok: true, off: true };
  var make = function (rows, week) {
    var by = {}, out = {};
    rows.forEach(function (r) { var s = (week ? (r.d.w === wk ? r.d.s : null) : r.d.a) || {}; Object.keys(s).forEach(function (g) { (by[g] = by[g] || []).push({ n: r.n, k: r.k.replace(/-[a-z0-9]+$/, ""), s: s[g], me: p && r.k === k && r.p === p ? 1 : undefined }); }); });
    Object.keys(by).forEach(function (g) {
      var l = by[g].sort(function (x, y) { return y.s - x.s; }), last = null, me = null;
      l.forEach(function (x, i) { x.r = last && last.s === x.s ? last.r : i + 1; last = x; if (x.me) me = { r: x.r, s: x.s }; });
      out[g] = { top: l.slice(0, HS_TOP), n: l.length, me: me };
    });
    return out;
  };
  var mine = R.filter(function (r) { return r.k === k; });
  return { ok: true, kw: make(mine, true), ke: make(mine, false), aw: make(R, true), ae: make(R, false), joined: mine.some(function (r) { return p && r.p === p; }) };
}
/* nicht mehr mitmachen: löscht nur die eigene Zeile (Geräte-Kennung muss passen) */
function hsOut_(b) {
  var k = acaKey_(b.k), p = hsNorm_(b.name), id = clean_(b.id, 60), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var r = hsRows_().filter(function (x) { return x.k === k && x.p === p && (x.d.i || []).indexOf(id) >= 0; })[0]; if (r) hsSheet_().deleteRow(r.row); return { ok: true, deleted: r ? 1 : 0 }; }
  finally { lock.releaseLock(); }
}
function hsAll_(b) {
  if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
  var wk = hsWeek_();
  return { ok: true, entries: hsRows_().map(function (r) { return { k: r.k, p: r.p, n: r.n, a: r.d.a || {}, s: r.d.w === wk ? r.d.s || {} : {}, t: r.t }; }) };
}
/* p = Person, g = nur dieses Spiel (fehlt = alle Rekorde der Person), all = ganze Klasse */
function hsDel_(b) {
  if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff" };
  var k = acaKey_(b.k), n = 0; if (!k || (!b.p && !b.all)) return { ok: false, error: "Angaben fehlen" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = hsSheet_(), R = hsRows_().filter(function (r) { return r.k === k && (b.all || r.p === String(b.p)); }).reverse();
    R.forEach(function (r) { n++;
      if (b.g && !b.all) { delete (r.d.a || {})[b.g]; delete (r.d.s || {})[b.g]; if (Object.keys(r.d.a || {}).length) { s.getRange(r.row, 4).setValue(JSON.stringify(r.d)); return; } }
      s.deleteRow(r.row); });
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}


/* ---------------- Arbeitsblätter der Klassen-Academies (Google Drive) ----------------
   Ordner in Drive: „Lerngalaxie – Arbeitsblätter“ → ein Ordner pro Klasse → beliebige Unterordner (bis 5 Ebenen).
   Dateien dürfen auch direkt in Drive abgelegt werden. Sie werden NICHT per Link freigegeben: Lernende bekommen sie nur über
   dieses Script und nur, wenn sie sichtbar sind. Die Sichtbarkeit steht in der Drive-Beschreibung der Datei bzw. des Ordners:
   „Lerngalaxie: versteckt“ oder „Lerngalaxie: ab 2026-12-31“ (leer = sichtbar).
   Aktionen: wsList, wsGet (Lernende: nur Sichtbares) · wsUp, wsDir, wsSet, wsDel, wsCopy (nur Lehrkraft-Geräte). */
var WS_MAX_MB = 20, WS_MAX_ITEMS = 600, WS_DEPTH = 5;
function wsFolderBy_(prop) {
  var id = PropertiesService.getScriptProperties().getProperty(prop); if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { if (/ermission|Berechtigung|authoriz/i.test(String(e))) throw e; return null; }
}
function wsRoot_(k, name) {   /* name angegeben = Ordner bei Bedarf anlegen (nur nach Lehrkraft-Prüfung aufrufen) */
  var f = wsFolderBy_("WS_DIR_" + k); if (f || !name) return f;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    f = wsFolderBy_("WS_DIR_" + k); if (f) return f;
    var p = PropertiesService.getScriptProperties(), top = wsFolderBy_("WS_ROOT");
    if (!top) { top = DriveApp.createFolder("Lerngalaxie – Arbeitsblätter"); p.setProperty("WS_ROOT", top.getId()); }
    f = top.createFolder(wsName_(name) || k); p.setProperty("WS_DIR_" + k, f.getId());
    return f;
  } finally { lock.releaseLock(); }
}
function wsName_(s) { return clean_(s, 120).replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim(); }
function wsVis_(desc) { var m = String(desc || "").match(/Lerngalaxie: (versteckt|ab (\d{4}-\d\d-\d\d))/); return m ? m[2] || "x" : ""; }
function wsDesc_(v) { return v === "x" ? "Lerngalaxie: versteckt" : /^\d{4}-\d\d-\d\d$/.test(v || "") ? "Lerngalaxie: ab " + v : ""; }
function wsScan_(root) {
  var out = [], walk = function (dir, pid, depth) {
    var it = dir.getFolders(), subs = [];
    while (it.hasNext() && out.length < WS_MAX_ITEMS) { var d = it.next(), o = { id: d.getId(), p: pid, n: d.getName(), d: 1 }, v = wsVis_(d.getDescription()); if (v) o.v = v; out.push(o); subs.push(d); }
    var fi = dir.getFiles();
    while (fi.hasNext() && out.length < WS_MAX_ITEMS) {
      var f = fi.next(), n = f.getName(), m = f.getMimeType();
      if (/^(~\$|\.|desktop\.ini$)/i.test(n) || (/^application\/vnd\.google-apps\./.test(m) && !/\.(document|spreadsheet|presentation|drawing)$/.test(m))) continue;
      var q = { id: f.getId(), p: pid, n: n, m: m, s: f.getSize(), t: f.getDateCreated().getTime() }, w = wsVis_(f.getDescription()); if (w) q.v = w; out.push(q);
    }
    if (depth < WS_DEPTH) subs.forEach(function (s) { walk(s, s.getId(), depth + 1); });
  };
  walk(root, "", 1);
  return out;
}
function wsBust_(k) { try { CacheService.getScriptCache().remove("ws_" + k); } catch (e) {} }
function wsAll_(k, fresh) {
  var cache = CacheService.getScriptCache(), hit = fresh ? null : cache.get("ws_" + k); if (hit) return JSON.parse(hit);
  var root = wsRoot_(k), list = root ? wsScan_(root) : [];
  try { cache.put("ws_" + k, JSON.stringify(list), 90); } catch (e) {}
  return list;
}
/* nur Sichtbares; ein versteckter Ordner versteckt alles darin */
function wsOpen_(list) {
  var today = Utilities.formatDate(new Date(), "Europe/Berlin", "yyyy-MM-dd"), by = {}; list.forEach(function (x) { by[x.id] = x; });
  var ok = function (x) { for (var i = 0; x && i < 10; i++) { if (x.v === "x" || (x.v && x.v > today)) return false; if (!x.p) return true; x = by[x.p]; } return false; };
  return list.filter(ok).map(function (x) { var o = {}; for (var a in x) if (a !== "v") o[a] = x[a]; if (x.v && !x.d) o.t = Math.max(o.t || 0, new Date(x.v + "T00:00:00+01:00").getTime()); return o; });
}
function wsErr_(e) { return /ermission|Berechtigung|authoriz/i.test(String(e)) ? { ok: false, error: "Google Drive ist noch nicht freigegeben (im Apps Script einmal „driveEinrichten“ ausführen und „Zulassen“ klicken)." } : { ok: false, error: String(e && e.message || e) }; }
/* Ordner oder Datei – aber nur, wenn sie wirklich im Ordner dieser Klasse liegt */
function wsItem_(root, id, isDir) {
  if (!/^[\w-]{10,100}$/.test(String(id || ""))) return null;
  var x; try { x = isDir ? DriveApp.getFolderById(id) : DriveApp.getFileById(id); } catch (e) { return null; }
  var cur = x, rid = root.getId();
  for (var i = 0; i < 10; i++) { var ps = cur.getParents(); if (!ps.hasNext()) return null; cur = ps.next(); if (cur.getId() === rid) return x; }
  return null;
}
function wsDirOf_(root, id) { return id ? wsItem_(root, id, true) : root; }
function wsHas_(it) { return it.hasNext() ? it.next() : null; }

function wsRun_(a, b) {
  try {
    var k = acaKey_(b.k); if (!k) return { ok: false, error: "Klasse fehlt" };
    if (a === "wsGet") return wsGet_(k, b);
    if (a === "wsList" && !b.token) return { ok: true, items: wsOpen_(wsAll_(k)) };
    if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
    var root = wsRoot_(k, b.name0 || k);
    if (a === "wsList") return { ok: true, items: wsAll_(k, true), url: root.getUrl(), max: WS_MAX_MB, full: WS_MAX_ITEMS };
    var r = a === "wsUp" ? wsUp_(root, b) : a === "wsDir" ? wsDir_(root, b) : a === "wsSet" ? wsSet_(root, b) : a === "wsDel" ? wsDel_(root, b) : a === "wsCopy" ? wsCopy_(root, k, b) : { ok: false, error: "unknown action" };
    wsBust_(k); return r;
  } catch (e) { return wsErr_(e); }
}
function wsGet_(k, b) {
  var id = String(b.id || ""), find = function (l) { return l.filter(function (x) { return x.id === id && !x.d; })[0]; };
  var teacher = b.token && acaTeacher_(b.token, b.site), x = teacher ? find(wsAll_(k)) || find(wsAll_(k, true)) : find(wsOpen_(wsAll_(k)));
  if (!x) return { ok: false, error: "Diese Datei gibt es hier nicht mehr." };
  if (x.s > WS_MAX_MB * 1048576) return { ok: false, error: "Die Datei ist zu groß (max. " + WS_MAX_MB + " MB)." };
  var f = DriveApp.getFileById(id); if (f.isTrashed()) { wsBust_(k); return { ok: false, error: "Diese Datei gibt es hier nicht mehr." }; }
  var g = /^application\/vnd\.google-apps\./.test(x.m), blob = g ? f.getAs("application/pdf") : f.getBlob();
  return { ok: true, name: g ? x.n + ".pdf" : x.n, mime: g ? "application/pdf" : x.m, data: Utilities.base64Encode(blob.getBytes()) };
}
function wsUp_(root, b) {
  var dir = wsDirOf_(root, b.dir); if (!dir) return { ok: false, error: "Der Ordner wurde nicht gefunden." };
  var bytes = Utilities.base64Decode(String(b.data || "")), name = wsName_(b.name) || "Datei";
  if (!bytes.length) return { ok: false, error: "Leere Datei" };
  if (bytes.length > WS_MAX_MB * 1048576) return { ok: false, error: "Datei zu groß (max. " + WS_MAX_MB + " MB)." };
  var old = b.replace ? wsItem_(root, b.replace, false) : null;
  var f = dir.createFile(Utilities.newBlob(bytes, clean_(b.mime, 120) || "application/octet-stream", name)), d = old ? old.getDescription() : wsDesc_(b.v);
  if (d) f.setDescription(d);
  if (old) old.setTrashed(true);
  return { ok: true, id: f.getId() };
}
function wsDir_(root, b) {
  var dir = wsDirOf_(root, b.dir), name = wsName_(b.name); if (!dir) return { ok: false, error: "Der Ordner wurde nicht gefunden." };
  if (!name) return { ok: false, error: "Bitte einen Namen eingeben." };
  if (wsHas_(dir.getFoldersByName(name))) return { ok: false, error: "Diesen Ordner gibt es hier schon." };
  for (var n = 1, c = dir; c.getId() !== root.getId(); n++) c = c.getParents().next();
  if (n >= WS_DEPTH) return { ok: false, error: "Tiefer geht es nicht: höchstens " + (WS_DEPTH - 1) + " Ordner ineinander." };
  return { ok: true, id: dir.createFolder(name).getId() };
}
/* Umbenennen, Verschieben, Sichtbarkeit */
function wsSet_(root, b) {
  var x = wsItem_(root, b.id, !!b.d); if (!x) return { ok: false, error: "Nicht gefunden." };
  if (b.to !== undefined) { var t = wsDirOf_(root, b.to); if (!t) return { ok: false, error: "Der Zielordner wurde nicht gefunden." };
    if (b.d) for (var c = t; c.getId() !== root.getId(); c = c.getParents().next()) if (c.getId() === x.getId()) return { ok: false, error: "Ein Ordner kann nicht in sich selbst liegen." };
    if (x.getParents().next().getId() !== t.getId()) x.moveTo(t); }
  var name = b.name !== undefined ? wsName_(b.name) : ""; if (name && name !== x.getName()) x.setName(name);
  if (b.v !== undefined) x.setDescription(wsDesc_(b.v));
  return { ok: true };
}
function wsDel_(root, b) { var x = wsItem_(root, b.id, !!b.d); if (x) x.setTrashed(true); return { ok: true }; }
/* Datei als eigene Kopie an andere Klassen geben – gleicher Unterordner, wird dort bei Bedarf angelegt */
function wsCopy_(root, k, b) {
  var x = wsItem_(root, b.id, false); if (!x) return { ok: false, error: "Nicht gefunden." };
  var path = []; for (var c = x.getParents().next(); c.getId() !== root.getId(); c = c.getParents().next()) path.unshift(c.getName());
  var done = 0, had = 0;
  (b.to || []).slice(0, 20).forEach(function (t) {
    var tk = acaKey_(t.k); if (!tk || tk === k) return;
    var dir = wsRoot_(tk, t.n || tk);
    path.forEach(function (n) { dir = wsHas_(dir.getFoldersByName(n)) || dir.createFolder(n); });
    if (wsHas_(dir.getFilesByName(x.getName()))) { had++; return; }
    x.makeCopy(x.getName(), dir).setDescription(x.getDescription() || ""); wsBust_(tk); done++;
  });
  return { ok: true, done: done, had: had };
}

/* ---------------- Claude ---------------- */
function claude_(system, content, maxTokens, tools) {
  aiBudget_();   // jede KI-Anfrage zählt fürs Tageslimit (Kostenbremse)
  var key = PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY fehlt in den Script-Eigenschaften");
  var body = { model: MODEL, max_tokens: maxTokens || 3000, system: system, messages: [{ role: "user", content: content }] };
  if (tools) body.tools = tools;
  var res = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
    payload: JSON.stringify(body)
  });
  var j = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error((j.error && j.error.message) || ("KI-Fehler " + res.getResponseCode()));
  return j.content.map(function (c) { return c.text || ""; }).join("");
}
function json_(t) {
  var a = t.indexOf("{"), z = t.lastIndexOf("}"), raw = t.slice(a, z + 1);
  try { return JSON.parse(raw); } catch (e) {}
  /* kleine Reparaturen: Steuerzeichen in Texten, Kommas vor ] oder } */
  var fixed = "", inStr = false, esc = false;
  for (var i = 0; i < raw.length; i++) {
    var ch = raw.charAt(i);
    if (inStr) {
      if (esc) { esc = false; fixed += ch; continue; }
      if (ch === "\\") { esc = true; fixed += ch; continue; }
      if (ch === '"') { inStr = false; fixed += ch; continue; }
      if (ch === "\n") { fixed += "\\n"; continue; }
      if (ch === "\r") { continue; }
      if (ch === "\t") { fixed += " "; continue; }
      fixed += ch;
    } else { if (ch === '"') inStr = true; fixed += ch; }
  }
  fixed = fixed.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(fixed);
}
/* KI-Antwort als JSON – ist sie kaputt (z. B. ein Anführungszeichen aus dem Schülertext), lässt die KI sie einmal reparieren */
function jsonAI_(system, content, maxTokens, tools) {
  var t = claude_(system, content, maxTokens, tools);
  try { return json_(t); } catch (e) {
    var fix = claude_("You repair broken JSON. Return the SAME content as strictly valid JSON (escape every double quote inside strings as \\\" , no trailing commas, no comments). " +
      "If the JSON was cut off at the end, close all open strings, arrays and objects sensibly. Answer ONLY with the JSON.",
      [{ type: "text", text: t.slice(0, 30000) }], Math.max(4000, maxTokens || 0));
    return json_(fix);
  }
}
/* ===== KI-Weiterleitung (seit Dezember 2026) =====
   Die KI-Anweisungen liegen jetzt in den Webseiten (lib/lw-ai.js auf GitHub). Dieses Script reicht sie nur noch
   an die KI weiter – darum muss es bei neuen KI-Funktionen NICHT mehr geändert werden.
   Schutz: Tageslimit (Script-Eigenschaft AI_DAILY_LIMIT, Standard 150 Anfragen pro Tag), max. 8000 Antwort-Tokens,
   begrenzte Textlänge, Websuche nur auf Wunsch und gedeckelt. Geheime Lehrer-Angaben (z. B. Erwartungshorizont)
   setzt das Script selbst ein – sie gehen nie an die Schülergeräte. */
var AI_MAX_TOKENS = 8000, AI_MAX_CHARS = 60000;
function aiBudget_() {
  var props = PropertiesService.getScriptProperties();
  var limit = Number(props.getProperty("AI_DAILY_LIMIT")) || 150;
  var day = Utilities.formatDate(new Date(), "Europe/Berlin", "yyyyMMdd"), key = "AI_COUNT_" + day;
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var n = Number(props.getProperty(key)) || 0;
    if (n >= limit) throw new Error("Tageslimit für KI-Anfragen erreicht (" + limit + "). Morgen geht es weiter – oder die Lehrkraft erhöht AI_DAILY_LIMIT in den Script-Eigenschaften.");
    props.setProperty(key, String(n + 1));
    if (n === 0) props.getKeys().forEach(function (k) { if (/^AI_COUNT_/.test(k) && k !== key) props.deleteProperty(k); });
  } finally { lock.releaseLock(); }
}
/* Mini-Vorlagen: {{cfg.x}} oder {{cfg.x|Ersatz}}, {{#cfg.x}}…{{/cfg.x}} (wenn vorhanden), {{^cfg.x}}…{{/cfg.x}} (wenn leer),
   {{#cfg.x=wert}}…{{/cfg.x=wert}}, {{#cfg.x~REGEX}}…{{/cfg.x~REGEX}} (passt zum Muster). Geheime Felder (teacherNotes, ek)
   werden nur in Anweisungen eingesetzt, die die Lehrkraft selbst gespeichert hat oder die die Lehrkraft selbst schickt. */
var AI_SECRET_KEYS = { teacherNotes: 1, ek: 1 };
function aiFill_(t, cfg, secrets) {
  var val = function (k) {
    if (AI_SECRET_KEYS[k] && !secrets) return "";
    var v = cfg[k]; if (Array.isArray(v)) return v.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n");
    return v == null ? "" : String(v);
  };
  var test = function (expr) {
    var m = expr.match(/^cfg\.(\w+)(?:([=~])([\s\S]*))?$/); if (!m) return false;
    var v = val(m[1]); if (!m[2]) return !!v.trim(); if (m[2] === "=") return v === m[3];
    try { return new RegExp(m[3], "i").test(v); } catch (e) { return false; }
  };
  for (var guard = 0; guard < 60; guard++) {
    var m = t.match(/\{\{([#^])(cfg\.[^}]+)\}\}([\s\S]*?)\{\{\/\2\}\}/); if (!m) break;
    var ok = test(m[2]); if (m[1] === "^") ok = !ok;
    t = t.replace(m[0], function () { return ok ? m[3] : ""; });
  }
  return t.replace(/\{\{cfg\.(\w+)(?:\|([^}]*))?\}\}/g, function (_, k, d) { var v = val(k); return v || d || ""; });
}
function aiRelay_(b) {
  var system = String(b.system || ""), content = Array.isArray(b.content) ? b.content : [{ type: "text", text: String(b.content || "") }];
  var ctx = b.ctx || null, qSess = null, taken = null;
  if (ctx) {
    if (ctx.kind === "write") {
      var s = allowed_(ctx), teacher = !!(ctx.secret && ctx.secret === s.secret), cfg = s.config || {}, stored = false;
      // Schülerinnen und Schüler: Es gilt die Anweisung, die die Lehrkraft beim Anlegen gespeichert hat (nicht veränderbar).
      if (!teacher && ctx.prompt) {
        var sv = cfg.aiSys && cfg.aiSys[ctx.prompt];
        if (!sv) return { ok: false, error: "noprompt" };
        system = String(sv); stored = true;
      }
      system = aiFill_(system, cfg, teacher || stored);
      if (!teacher) qSess = s;
    }
    else if (ctx.kind === "board") {
      var bs = findSession_(clean_(ctx.code, 10).toUpperCase());
      if (!bs || bs.kind !== "board") throw new Error("Kein Zugriff");
      var bt = !!(ctx.secret && ctx.secret === bs.secret);
      if (bs.config.noAI) throw new Error("KI-Funktionen sind auf diesem Board ausgeschaltet.");
      if (ctx.teacher && !bt) throw new Error("Kein Zugriff");
      if (ctx.check && !bt && bs.config.check === false) throw new Error("Der Sprachcheck ist ausgeschaltet.");
      if (!bt) qSess = bs;
    } else throw new Error("Unbekannter Zusammenhang");
  }
  var chars = system.length, imgs = [];
  var blocks = content.slice(0, 12).map(function (c) {
    if (c && c.type === "image") { imgs.push(c.data); return null; }
    var tx = String(c && c.text || ""); chars += tx.length; return { type: "text", text: tx };
  }).filter(Boolean);
  if (chars > AI_MAX_CHARS) throw new Error("Zu viel Text für eine KI-Anfrage.");
  if (imgs.length) blocks = images_(imgs).concat(blocks);
  var max = Math.max(200, Math.min(AI_MAX_TOKENS, Number(b.maxTokens) || 3000));
  var tools = b.web ? [{ type: "web_search_20250305", name: "web_search", max_uses: Math.max(1, Math.min(6, Number(b.web) || 4)) }] : null;
  if (qSess) taken = quotaTake_(qSess, String(ctx.quota || ctx.prompt || (ctx.check ? "check" : "ai")).slice(0, 40));
  try {
    if (b.json) return { ok: true, json: jsonAI_(system, blocks, max, tools) };
    return { ok: true, text: claude_(system, blocks, max, tools) };
  } catch (err) { quotaGive_(taken); throw err; }
}

function images_(list) {
  return (list || []).slice(0, MAX_IMAGES).map(function (d) {
    if (String(d).length > MAX_IMAGE_CHARS) throw new Error("Ein Bild ist zu groß (max. ca. 5 MB).");
    var m = String(d).match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!m) throw new Error("Bildformat nicht erkannt");
    return { type: "image", source: { type: "base64", media_type: m[1], data: m[2] } };
  });
}
function allowed_(b) {
  if (b.secret) { var s0 = findSession_(clean_(b.code, 10).toUpperCase()); if (s0 && s0.secret === b.secret) return s0; }
  var s = findSession_(clean_(b.code, 10).toUpperCase());
  if (!s || s.kind !== "write") throw new Error("Code nicht gefunden");
  if (s.config.closed) throw new Error("Diese Sitzung ist beendet.");
  return s;
}

/* Allgemeine Kontingente pro Sitzung/Aufgabe – von den Webseiten aus einstellbar, ohne dass dieses Script je wieder
   geändert werden muss: config.quota = { "<schlüssel>": max, "*": max (alle KI-Anfragen zusammen) },
   der Zählerstand steht in config.used. Zählt nur Anfragen ohne Lehrer-Schlüssel. Schlüssel = ctx.quota || ctx.prompt || "ai". */
function quotaKeys_(cfg, key) {
  var q = cfg && cfg.quota, ks = [];
  if (!q || typeof q !== "object") return ks;
  if (Number(q[key]) > 0) ks.push(key);
  if (key !== "*" && Number(q["*"]) > 0) ks.push("*");
  return ks;
}
function quotaTake_(s, key) {
  if (!s || !quotaKeys_(s.config, key).length) return null;
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var f = findSession_(s.code) || s, c = f.config, ks = quotaKeys_(c, key), u = c.used && typeof c.used === "object" ? c.used : {};
    ks.forEach(function (k) {
      if ((Number(u[k]) || 0) >= Number(c.quota[k]))
        throw new Error(key === "feedback" ? "All feedback for this task has been used up – please ask your teacher. (Alle Rückmeldungen für diese Aufgabe sind aufgebraucht.)"
          : "Das Kontingent für diese Aufgabe ist aufgebraucht – bitte die Lehrkraft fragen. (Limit reached – please ask your teacher.)");
    });
    ks.forEach(function (k) { u[k] = (Number(u[k]) || 0) + 1; });
    c.used = u; sh_("sessions").getRange(f.row, 4).setValue(JSON.stringify(c).slice(0, 45000));
    if (f.kind === "board") bust_(f.code);
    return { code: f.code, keys: ks };
  } finally { lock.releaseLock(); }
}
function quotaGive_(t) {
  if (!t) return;
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var f = findSession_(t.code); if (!f || !f.config.used) return;
    t.keys.forEach(function (k) { f.config.used[k] = Math.max(0, (Number(f.config.used[k]) || 0) - 1); });
    sh_("sessions").getRange(f.row, 4).setValue(JSON.stringify(f.config).slice(0, 45000));
  } finally { lock.releaseLock(); }
}

function transcribe_(b) {
  allowed_(b);
  var imgs = images_(b.images); if (!imgs.length) return { ok: false, error: "Kein Foto" };
  var sys = "You transcribe handwritten student texts (mostly English, written by German learners) exactly as written. " +
    "Keep every spelling and grammar mistake – do NOT correct anything. Keep paragraph breaks. " +
    "If a word is unreadable write [?]. Ignore crossed-out words. If there are several pages, join them in order. " +
    'Answer only with JSON: {"text":"...","unreadable":<number of [?]>}';
  var c = imgs.concat([{ type: "text", text: "Transcribe this handwritten text." }]);
  var j = jsonAI_(sys, c, 4000);
  return { ok: true, text: String(j.text || ""), unreadable: Number(j.unreadable || 0) };
}

function feedback_(b) {
  var s = allowed_(b), cfg = s.config, text = String(b.text || "").slice(0, 20000);
  if (text.split(/\s+/).filter(String).length < 15) return { ok: false, error: "Der Text ist zu kurz für eine Rückmeldung." };
  var crit = (cfg.criteria || []).map(function (c, i) { return (i + 1) + ". " + c; }).join("\n");
  var lang = cfg.fbLang === "de" ? "German (address the student with 'du')" : "simple, clear English (address the student as 'you')";
  var subj = cfg.subject || "Englisch";
  var isEn = subj === "Englisch";
  var sys =
    "You are an experienced, warm and honest " + (isEn ? "English" : subj) + " teacher at a German vocational school (Berufskolleg, NRW). " +
    "You give formative feedback on a student's text. Be encouraging but precise; never invent mistakes; quote the student's own words when you point something out. " +
    "Do NOT rewrite the whole text for the student. Give at most two short example sentences as models.\n\n" +
    "SUBJECT: " + subj + "\nASSIGNMENT: " + (cfg.title || "") + "\nTASK: " + (cfg.task || "-") + "\nTEXT TYPE: " + (cfg.type || "free text") +
    "\nLEVEL: " + (cfg.level || "B1/B2") + "\nTARGET LENGTH: " + (cfg.words || "not specified") +
    "\nCRITERIA (assess each one):\n" + (crit || "1. Task fulfilment\n2. Structure\n3. Language") +
    (cfg.teacherNotes ? "\nTEACHER'S EXTRA NOTES & MATERIAL (follow them carefully and check content accuracy against any provided material): " + cfg.teacherNotes : "") +
    "\n\nWrite all comments in " + lang + ". Error corrections (wrong → right) in " + (isEn ? "English" : "German") + ", with a very short rule label." +
    "\nSTEP 1 – RELEVANCE CHECK (do this first and be strict): Does the student's text actually answer THIS task" + (cfg.teacherNotes && /MATERIAL/.test(cfg.teacherNotes) ? " and deal with THIS provided material (same text, author, topic, characters, arguments)" : "") + "? " +
    "A well-written text about a different source text, different author, different story or a different question does NOT count. " +
    "If the text is off-topic or clearly refers to other material: set \"off_topic\": true, mark EVERY criterion that concerns task fulfilment, content, understanding of the material, use of evidence/quotes or the thesis as RED " +
    "and say plainly in the comment that the text does not refer to the given material/task (name what the text is about instead). Criteria that only concern language or formal structure may still be judged normally. " +
    "The summary must start by stating clearly that the text misses the task/material. Grade: at most 4 Notenpunkte (= Note 4-) – no matter how good the language is. " +
    "If the text only partly refers to the material (e.g. mixes in other content or misrepresents the text), content criteria are at most yellow and the mismatch must be named." +
    "\nList at most 12 language errors, the most important first. Status per criterion: green = done well, yellow = partly, red = missing or weak. Be honest – do not mark content yellow when it is actually missing or wrong." +
    "\nAlso estimate a German grade for the teacher only, ALWAYS as Notenpunkte 0–15 (15 = 1+, 14 = 1, 13 = 1-, 12 = 2+, 11 = 2, 10 = 2-, 9 = 3+, 8 = 3, 7 = 3-, 6 = 4+, 5 = 4, 4 = 4-, 3 = 5+, 2 = 5, 1 = 5-, 0 = 6) – this is a rough orientation." +
    '\nIMPORTANT for valid JSON: when you quote the student inside a string, use single quotation marks (\'...\') or typographic quotes (“…”), never unescaped double quotes.' +
    '\nAnswer ONLY with JSON in exactly this shape:\n{"off_topic":false,"summary":"2 sentences overall impression","criteria":[{"label":"...","status":"green|yellow|red","comment":"1–2 sentences with a quote"}],' +
    '"strengths":["..."],"next_steps":["concrete step 1","step 2","step 3"],"errors":[{"wrong":"...","right":"...","rule":"..."}],' +
    '"model_sentence":"one improved model sentence based on the student\'s text","language_level":"e.g. B1+","grade":{"scale":"NP","value":"whole number 0–15","reason":"1 sentence"}}';
  var taken = (b.secret && b.secret === s.secret) ? null : quotaTake_(s, "feedback"), j;
  try { j = jsonAI_(sys, [{ type: "text", text: "STUDENT TEXT:\n\n" + text }], 6000); }
  catch (err) { quotaGive_(taken); throw err; }
  j.words = text.split(/\s+/).filter(String).length;
  return { ok: true, feedback: j };
}

/* ===== Ideen-Board: KI-Karten, Sprachcheck, mehrere Karten auf einmal ===== */
function boardTeacher_(b) {
  var s = findSession_(clean_(b.code, 10).toUpperCase());
  if (!s || s.kind !== "board" || !b.secret || b.secret !== s.secret) throw new Error("Kein Zugriff");
  return s;
}
function boardgen_(b) {
  if (boardTeacher_(b).config.noAI) throw new Error("KI-Funktionen sind auf diesem Board ausgeschaltet.");
  var n = Math.max(3, Math.min(24, Number(b.n) || 10)), lay = String(b.layout || "cols"), lang = b.lang === "de" ? "German" : "English";
  var sys = "PINBOARD_GEN. You create starter content for a classroom pinboard (like Padlet) for a teacher at a German vocational school (Berufskolleg). " +
    "Write card content in " + lang + " (simple, clear, fitting for students aged 16–20, level B1/B2 if English). Each card: a short title (max 8 words) and 1–3 sentences of text. " +
    "Group the cards into 2–5 meaningful groups (group names max 3 words, same language)." +
    (lay === "time" ? " Order the cards chronologically / as steps; start each title with the date, year or step number." : "") +
    (lay === "map" ? " Every card is about a real place: add its latitude and longitude (decimal degrees)." : "") +
    ' Answer ONLY with JSON: {"groups":["..."],"cards":[{"group":"...","title":"...","text":"..."' + (lay === "map" ? ',"lat":0,"lon":0' : "") + '}]}';
  var j = jsonAI_(sys, [{ type: "text", text: "Topic / task: " + String(b.prompt || "").slice(0, 1500) + "\nNumber of cards: " + n }], 4000);
  return { ok: true, groups: j.groups || [], cards: (j.cards || []).slice(0, n) };
}
function langcheck_(b) {
  var s = findSession_(clean_(b.code, 10).toUpperCase());
  if (!s || s.kind !== "board") return { ok: false, error: "Kein Zugriff" };
  var teacher = b.secret && b.secret === s.secret;
  if (s.config.noAI) return { ok: false, error: "KI-Funktionen sind auf diesem Board ausgeschaltet." };
  if (!teacher && s.config.check === false) return { ok: false, error: "Der Sprachcheck ist ausgeschaltet." };
  var text = String(b.text || "").slice(0, 2000);
  if (text.replace(/\s/g, "").length < 3) return { ok: false, error: "Zu wenig Text." };
  var targetLang = b.lang === "de" ? "German" : (b.lang === "en" ? "English" : "English (or German if the text is written in German)");
  var sys = "LANGCHECK. You are a friendly teacher checking a short text a German student (16–20) wrote on a class pinboard. " +
    "The target language is " + targetLang + ". Find real spelling, grammar and word-choice mistakes only – never invent mistakes, ignore style preferences. " +
    "Each error: the exact wrong words as they appear in the text (copy them exactly), the correction, and a very short rule in German (max 6 words). Max 10 errors. " +
    'Also one short encouraging tip in German (max 15 words). Answer ONLY with JSON: {"errors":[{"wrong":"...","right":"...","rule":"..."}],"tip":"..."}';
  var j = jsonAI_(sys, [{ type: "text", text: text }], 1500);
  return { ok: true, errors: j.errors || [], tip: String(j.tip || "") };
}
function bulk_(b) {
  boardTeacher_(b);
  var code = clean_(b.code, 10).toUpperCase(), list = (b.entries || []).slice(0, 80), rows = [], now = new Date();
  list.forEach(function (e) { var d = JSON.stringify(safeLinks_(e.data || {})); if (d.length <= 49000) rows.push([code, clean_(e.id, 60) || Utilities.getUuid(), clean_(e.name, 80), d, now]); });
  if (!rows.length) return { ok: true, n: 0 };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var sh = sh_("entries"); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows); } finally { lock.releaseLock(); }
  bust_(code);
  return { ok: true, n: rows.length };
}


/* ===== Listening Studio: Hörtexte, Arbeitsblätter, Audiosuche, MP3 ===== */
var LS_WPM = { A1: 85, A2: 100, B1: 120, B2: 135, C1: 150, C2: 160 };
function lsLevel_(l) { l = String(l || "B1").toUpperCase(); return LS_WPM[l] ? l : "B1"; }
function lsAudience_(b) {
  return String(b.audience || "German vocational school (Berufskolleg) students aged 16–20").slice(0, 200) +
    (b.field ? ". Their vocational field / interests: " + String(b.field).slice(0, 120) : "");
}
/* Schreibwerkstatt: Bezugstext für eine Schreibaufgabe erzeugen (Textanalyse, Zusammenfassung, Kommentar …) */
function textGen_(b) {
  var de = b.lang === "de", words = Math.max(150, Math.min(1400, Number(b.words) || 500));
  var sys = "TEXT_GEN. You are an experienced materials writer for German schools (Berufskolleg / gymnasiale Oberstufe). " +
    "Write ONE ORIGINAL, realistic " + (de ? "German" : "English") + " text that students will read and then work with in a writing task. Never copy existing articles. " +
    "Text type: " + String(b.textType || "newspaper article").slice(0, 80) + ". Topic: " + String(b.topic || "").slice(0, 300) + ". " +
    "Level: " + String(b.level || "B2").slice(0, 60) + "; class / group: " + String(b.cls || "").slice(0, 60) + ". Length: about " + words + " words. " +
    "The text must fit the students' writing task (" + String(b.taskType || "").slice(0, 80) + ": \"" + String(b.task || "").slice(0, 600) + "\") – " +
    "e.g. for an analysis: a clear intention/position, noticeable stylistic and rhetorical devices, structure with paragraphs; for a summary: clear main points; " +
    "for a comment/discussion: a debatable claim with arguments. Give the text a headline, an invented but plausible author and source line, and paragraphs (blank line between paragraphs). " +
    "Use fictional people and organisations or clearly general facts; no fake quotes from real persons. " +
    "Also suggest 3 different writing tasks that fit EXACTLY this text and the chosen task type, phrased like German Abitur/Berufskolleg tasks with a clear operator " +
    (de ? "(z. B. Analysiere …, Charakterisiere …, Erörtere …, Fasse … zusammen, Nimm Stellung …)" : "(e.g. Analyse how the author … with reference to language and/or content, Characterise …, Outline …, Comment on …, Discuss …)") +
    ", written in " + (de ? "German" : "English") + " and referring to concrete aspects of the text (e.g. the author's opinion, the means of persuasion, a character, the atmosphere). " +
    "Match the text type: a short story → e.g. characterisation of a named character or analysis of narrative technique; an opinion piece/speech → analysis of the author's/speaker's view and how language supports it; a news article/report → outline + analysis of presentation. " +
    'Answer ONLY with JSON: {"title":"headline","source":"author, invented publication, date","text":"full text with \\n\\n between paragraphs","note_de":"1–2 Sätze für die Lehrkraft: Worauf es in diesem Text ankommt (Intention, Stilmittel, Kernaussagen)","tasks":[{"task":"full task wording for students","focus_de":"2–5 Wörter, z. B. Sprache & Meinung"}]}';
  var j = jsonAI_(sys, [{ type: "text", text: "Teacher notes: " + String(b.notes || "-").slice(0, 600) }], 4000);
  return { ok: true, title: j.title || "", source: j.source || "", text: j.text || "", note: j.note_de || "", tasks: (j.tasks || []).slice(0, 4) };
}

function listenScript_(b) {
  var level = lsLevel_(b.level), min = Math.max(0.5, Math.min(8, Number(b.minutes) || 3)), words = Math.round(min * LS_WPM[level]);
  var n = Math.max(1, Math.min(4, Number(b.speakers) || 2)), accent = b.accent === "us" ? "American English" : b.accent === "mixed" ? "a mix of British and American speakers" : "British English";
  var form = n === 1 ? "a monologue (e.g. podcast, talk, announcement, voicemail, report)" : n === 2 ? "a natural dialogue between 2 people" : "a natural conversation / discussion between " + n + " people";
  var sys = "LISTEN_SCRIPT. You are an experienced EFL materials writer for German schools. Write an ORIGINAL listening text (never copy existing material). " +
    "Audience: " + lsAudience_(b) + ". CEFR level " + level + ": use vocabulary and grammar typical for " + level + ", natural spoken English (fillers, reactions, contractions; less at A1/A2). " +
    "Form: " + form + ", " + accent + ". Length: about " + words + " words in total (= about " + min + " minutes when spoken). " +
    "Include enough concrete details (names, numbers, times, places, reasons, opinions) so that 10–15 comprehension items can be written. " +
    "Give the speakers realistic first names that fit the accent; gender male or female. Keep each turn under 90 words. No stage directions, no sound effects in the text. " +
    'Answer ONLY with JSON: {"title":"short catchy English title","situation":"1 sentence context for students (English)","intro_de":"1 Satz für die Lehrkraft (Deutsch)",' +
    '"speakers":[{"name":"...","gender":"female|male","role":"..."}],"script":[{"speaker":"name","text":"..."}]}';
  var j = jsonAI_(sys, [{ type: "text", text: "Topic: " + String(b.topic || "").slice(0, 600) + (b.notes ? "\nTeacher notes: " + String(b.notes).slice(0, 600) : "") }], 4000);
  return { ok: true, set: { title: j.title || "", situation: j.situation || "", intro_de: j.intro_de || "", speakers: j.speakers || [], script: j.script || [], level: level, minutes: min } };
}
/* Listening Studio – Klausur im Prüfungsformat (Items im Wechsel: Ankreuzen, Lückentext, Notizen; Erwartungshorizont mit Transkriptstelle) */
function listenExam_(b) {
  var level = lsLevel_(b.level), total = Math.max(10, Math.min(60, Number(b.total) || 24));
  var text = String(b.transcript || "").slice(0, 20000);
  if (text.split(/\s+/).length < 60) return { ok: false, error: "Der Hörtext ist zu kurz für eine Klausur." };
  var hard = /C1|C2/.test(level), mid = /B2/.test(level);
  var sys = "LISTEN_EXAM. You are an experienced examiner writing a listening-comprehension TEST (Klausur) for German students. Audience: " + lsAudience_(b) + ". CEFR " + level + ". " +
    "Students hear the recording twice. Use ONLY information clearly stated in the transcript; every answer must be unambiguous and checkable. Items follow the order of the recording exactly. " +
    "Write about " + (total >= 30 ? "12–15" : total >= 20 ? "10–13" : "7–10") + " numbered items and ROTATE the item types in this pattern: mc → gap → notes → mc → gap → notes … " +
    "Item types: " +
    "(1) mc: heading 'Tick the best answer.', instruction 'Choose the answer best supported by the recording', ONE question, exactly 4 options A–D, 1 point. " +
    (hard ? "At " + level + " the questions must require interpretation, inference or connecting details (e.g. what the speaker can or cannot establish, why something is mentioned), not just recognising a word. Distractors must be plausible paraphrases that are wrong in one detail. " :
      mid ? "At B2 mix factual and some inferential questions; distractors plausible. " : "Keep questions clear and factual; distractors plausible but clearly wrong. ") +
    "(2) gap: heading 'Fill in the missing words.' (or 'Fill in the missing words or figures.' if numbers are involved), instruction 'Use the exact words or figures from the recording', 1–3 sentences that closely paraphrase the recording with 1–3 gaps written as ___ ; " +
    "every gap = 1 point; each answer is the exact word(s)/figure(s) from the recording (max. 3 words per gap). " +
    "(3) notes: heading 'Complete the notes.', an instruction that states exactly what to note (e.g. 'Give one detail per line about …' or 'List the two … the speaker names under each …'), 1–4 rows with a short label each, every row = 1 point. " +
    "Distribute EXACTLY " + total + " points (sum of all items). Use clear, formal exam English. " +
    "For EVERY item give the answer key and marking guidance (state the correct letter plus a short justification for mc; for notes accept equivalent wording; say if order does not matter) and a short 'transcript point' (where in the recording the answer comes, 3–8 words). " +
    "Also write: a title for the test, and a 'Before you listen' text: 2–3 sentences describing what the students will hear (without giving answers) plus a second paragraph with listening instructions (read each instruction, some questions ask you to interpret or connect details, for gap-fill items use the words or figures stated in the recording). " +
    "Finally one general marking note (e.g. 'Award one point for each correct choice, gap or requested detail. Accept equivalent wording for notes. In item 6, accept either order …')." +
    'Answer ONLY with JSON: {"title":"...","before":"paragraph 1\\n\\nparagraph 2","items":[' +
    '{"type":"mc","heading":"Tick the best answer.","instruction":"Choose the answer best supported by the recording","points":1,"q":"...","options":["...","...","...","..."],"answer":2,"key":"C. ...","tp":"..."},' +
    '{"type":"gap","heading":"Fill in the missing words.","instruction":"Use the exact words or figures from the recording","points":2,"text":"... ___ ... ___ ...","answers":["...","..."],"key":"...; ...","tp":"..."},' +
    '{"type":"notes","heading":"Complete the notes.","instruction":"...","points":3,"rows":[{"label":"...","answer":"..."}],"key":"...","tp":"..."}],' +
    '"marking":"...","total":' + total + "}";
  var j = jsonAI_(sys, [{ type: "text", text: "TITLE / TOPIC: " + String(b.title || "").slice(0, 300) + "\nTRANSCRIPT:\n" + text }], 7000);
  var items = (j.items || []).slice(0, 20), sum = 0;
  items.forEach(function (it) { it.points = Math.max(0, Math.round(Number(it.points) || 0)); sum += it.points; });
  return { ok: true, exam: true, title: j.title || "", before: j.before || "", items: items, marking: j.marking || "", total: sum || total };
}

function listenTasks_(b) {
  var level = lsLevel_(b.level), total = Math.max(5, Math.min(100, Number(b.total) || 20));
  var types = (b.types && b.types.length ? b.types : ["mc", "tfng", "gap", "short"]).filter(function (t) { return /^(mc|tf|tfng|gap|match|short|notes)$/.test(t); }).slice(0, 6);
  var text = String(b.transcript || "").slice(0, 16000);
  if (text.split(/\s+/).length < 40) return { ok: false, error: "Der Hörtext ist zu kurz." };
  var sys = "LISTEN_TASKS. You create a complete listening-comprehension worksheet (English) for German students. Audience: " + lsAudience_(b) + ". CEFR " + level + ". " +
    "Students hear the recording twice. Use ONLY information that is clearly stated in the transcript; every answer must be checkable. " +
    "Items follow the order of the recording. Distractors must be plausible (mentioned or close to the text) but clearly wrong. " +
    "Task types to use (in this order, one task per type): " + types.join(", ") + ". " +
    "Types: mc = multiple choice with 3 options (A1/A2) or 4 options (B1+); tf = true/false; tfng = true/false/not given (only B1+; otherwise use tf); gap = sentences from a summary with ONE gap (___), answer 1–3 words from the recording; " +
    "match = match 4–6 items (e.g. speakers/people to statements); short = short-answer questions (max. 6 words answers); notes = note-taking table (label → missing information). " +
    "Use 3–7 items per task. Distribute EXACTLY " + total + " points over all tasks (integer points per task; usually 1 point per item, 2 for short answers that need 2 details). " +
    "Write task instructions in clear English suitable for " + level + (level === "A1" || level === "A2" ? " (very simple; add a short German hint in brackets)" : "") + ". " +
    "Also: a pre-listening task (activate topic/vocabulary), 6–10 key words with German translation, and a post-listening speaking or writing task." +
    'Answer ONLY with JSON: {"pre":"...","vocab":[{"en":"...","de":"..."}],"tasks":[{"type":"mc","title":"...","instructions":"...","points":5,"items":[' +
    '{"q":"...","options":["...","...","..."],"answer":0}]},{"type":"tf|tfng","items":[{"s":"statement","answer":"T|F|NG","why":"short evidence"}]},' +
    '{"type":"gap","items":[{"text":"... ___ ...","answer":"..."}]},{"type":"match","items":[{"left":"...","right":"..."}]},' +
    '{"type":"short","items":[{"q":"...","answer":"...","points":1}]},{"type":"notes","items":[{"label":"...","answer":"..."}]}],"post":"...","total":' + total + "}";
  var j = jsonAI_(sys, [{ type: "text", text: "TITLE: " + String(b.title || "").slice(0, 300) + "\nTRANSCRIPT:\n" + text }], 5000);
  return { ok: true, pre: j.pre || "", vocab: j.vocab || [], tasks: j.tasks || [], post: j.post || "", total: total };
}
function audioFind_(b) {
  var level = lsLevel_(b.level), min = Math.max(0.5, Math.min(30, Number(b.minutes) || 3));
  var sys = "AUDIO_FIND. You help an English teacher in Germany find REAL, freely and legally available English listening recordings for class. " +
    "Search the web. Only use official sources that offer the audio for learners/teachers to stream or download themselves (e.g. BBC Learning English incl. 6 Minute English, " +
    "VOA Learning English (public domain), British Council LearnEnglish / LearnEnglish Teens, Randall's ESL Cyber Listening Lab, ELLLO, official podcast pages). " +
    "NEVER suggest YouTube downloaders, converters or pirated copies. Prefer recordings that come with a transcript. " +
    "Match topic, CEFR level (" + level + ") and length (about " + min + " minutes, roughly 50–200 % is fine). Give 3–6 results; only real pages you found, with the exact page URL. " +
    'Answer ONLY with JSON: {"results":[{"title":"...","source":"e.g. BBC Learning English","url":"page url","mp3":"direct mp3 url if visible, else empty","minutes":4,"level":"B1","transcript":true,"summary_de":"1 Satz Inhalt","license_de":"kurz: Nutzung im Unterricht laut Anbieter"}]}';
  var txt = claude_(sys, [{ type: "text", text: "Topic: " + String(b.topic || "").slice(0, 400) + (b.audience ? "\nClass: " + String(b.audience).slice(0, 200) : "") }], 3500,
    [{ type: "web_search_20250305", name: "web_search", max_uses: 6 }]);
  var j = json_(txt);
  return { ok: true, results: (j.results || []).slice(0, 8) };
}
/* Tageslimit für MP3-Dateien: Script-Eigenschaft TTS_DAILY_LIMIT (Standard 60 pro Tag) */
function ttsBudget_() {
  var props = PropertiesService.getScriptProperties(), limit = Number(props.getProperty("TTS_DAILY_LIMIT")) || 60;
  var day = Utilities.formatDate(new Date(), "Europe/Berlin", "yyyyMMdd"), key = "TTS_COUNT_" + day;
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var n = Number(props.getProperty(key)) || 0;
    if (n >= limit) throw new Error("Tageslimit für MP3-Dateien erreicht (" + limit + "). Morgen geht es weiter.");
    props.setProperty(key, String(n + 1));
    if (n === 0) props.getKeys().forEach(function (k) { if (/^TTS_COUNT_/.test(k) && k !== key) props.deleteProperty(k); });
  } finally { lock.releaseLock(); }
}
function tts_(b) {
  var key = PropertiesService.getScriptProperties().getProperty("GOOGLE_TTS_KEY");
  if (!key) return { ok: false, error: "notts" };
  var script = (b.script || []).slice(0, 80), voices = b.voices || {}, rate = Math.max(0.6, Math.min(1.3, Number(b.rate) || 1));
  var chars = script.reduce(function (n, t) { return n + String(t.text || "").length; }, 0);
  if (chars > 15000) return { ok: false, error: "Der Hörtext ist zu lang für eine MP3 (max. ca. 15 000 Zeichen)." };
  ttsBudget_();   // eigenes Tageslimit für MP3-Dateien (Kostenbremse)
  var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  var reqs = script.map(function (t) {
    var v = String(voices[t.speaker] || "en-GB-Neural2-A"), lang = v.slice(0, 5);
    return { url: "https://texttospeech.googleapis.com/v1/text:synthesize?key=" + encodeURIComponent(key), method: "post", contentType: "application/json", muteHttpExceptions: true,
      payload: JSON.stringify({ input: { ssml: "<speak>" + esc(t.text) + '<break time="700ms"/></speak>' }, voice: { languageCode: lang, name: v }, audioConfig: { audioEncoding: "MP3", speakingRate: rate } }) };
  });
  var bytes = [], res = UrlFetchApp.fetchAll(reqs);
  for (var i = 0; i < res.length; i++) {
    var j = JSON.parse(res[i].getContentText());
    if (res[i].getResponseCode() !== 200) throw new Error((j.error && j.error.message) || "Sprachausgabe-Fehler");
    bytes = bytes.concat(Utilities.base64Decode(j.audioContent));
  }
  return { ok: true, mp3: Utilities.base64Encode(bytes) };
}
/* Listening Studio: eigene MP3 in Google Drive ablegen (für Link + QR-Code auf dem Arbeitsblatt) */
var LS_MAX_MB = 20, LS_DAY_LIMIT = 40;
function listenFolder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty("LS_FOLDER"), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder("Lerngalaxie – Listening Studio Audio"); p.setProperty("LS_FOLDER", f.getId()); }
  return f;
}
function listenUpload_(b) {
  var p = PropertiesService.getScriptProperties(), k = "LS_UP_" + Utilities.formatDate(new Date(), "Europe/Berlin", "yyyyMMdd"), n = Number(p.getProperty(k) || 0);
  if (n >= LS_DAY_LIMIT) return { ok: false, error: "Heute wurden schon " + LS_DAY_LIMIT + " Audiodateien hochgeladen – bitte morgen wieder." };
  var bytes = Utilities.base64Decode(String(b.data || ""));
  if (!bytes.length) return { ok: false, error: "Leere Datei" };
  if (bytes.length > LS_MAX_MB * 1048576) return { ok: false, error: "Datei zu groß (max. " + LS_MAX_MB + " MB)." };
  var mime = String(b.mime || "").slice(0, 60); if (!/^audio\//.test(mime)) mime = "audio/mpeg";
  var name = String(b.name || "hoertext.mp3").replace(/[\\\/:*?"<>|]+/g, "").slice(0, 120) || "hoertext.mp3", f;
  try { f = listenFolder_().createFile(Utilities.newBlob(bytes, mime, name)); }
  catch (err) { if (/ermission|Berechtigung|authoriz|DriveApp/i.test(String(err))) return { ok: false, error: "Google Drive ist noch nicht freigegeben (im Apps Script einmal „driveEinrichten“ ausführen)." }; throw err; }
  f.setDescription("Listening Studio");
  var shared = true; try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { shared = false; }
  p.setProperty(k, String(n + 1));
  return { ok: true, id: f.getId(), shared: shared };
}
