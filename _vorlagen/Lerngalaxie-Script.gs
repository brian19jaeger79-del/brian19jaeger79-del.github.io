/**
 * MEINE LERNGALAXIE – EIN Google-Script für alles
 * (Escape Rooms mit Ranking & Lehrkraft-Ansicht, Exit Ticket, Peer-Feedback, Schreibwerkstatt, Word Fighters,
 *  Short Story Lab, Listening Studio, Ideen-Board, Klassen-Academies mit Fortschritt, Arbeitsblättern und Bestenliste)
 * Stand: 25. Dezember 2026 (Version 5: mit Bestenliste und Arbeitsblättern)
 *
 * EINRICHTUNG (einmalig, ca. 10 Minuten):
 * 1. script.google.com → „Neues Projekt“ → diesen ganzen Code einfügen (alles ersetzen) → speichern (💾).
 * 2. Oben in der Funktionsauswahl „setup“ wählen → „Ausführen“ → „Berechtigungen prüfen“ → dein Konto
 *    → „Erweitert“ → „Zu … wechseln (unsicher)“ → „Zulassen“.  (Das ist DEIN eigenes Script – die Warnung ist normal.)
 *    Danach stehen im Protokoll drei grüne Häkchen.
 * 3. Bereitstellen → „Neue Bereitstellung“ → Zahnrad → „Web-App“ → Ausführen als: Ich · Zugriff: Jeder → Bereitstellen.
 * 4. Die Web-App-URL (endet auf /exec) an Claude geben. Claude trägt sie in er-config.js UND lib/tools-config.js ein
 *    (es ist dieselbe Adresse für beides).
 * KI (freiwillig, kostet ein paar Cent pro Klasse): Zahnrad „Projekteinstellungen“ → „Script-Eigenschaften“
 *    → ANTHROPIC_API_KEY = dein Schlüssel aus console.anthropic.com. Den Schlüssel NIE in einen Chat kopieren.
 *    Kostenbremse: AI_DAILY_LIMIT = höchstens so viele KI-Anfragen pro Tag (Standard 150).
 *    Kontingente pro Aufgabe (z. B. „max. 30 Rückmeldungen“ in der Schreibwerkstatt) stellen die Webseiten selbst ein.
 * MP3-Stimmen fürs Listening Studio (freiwillig): GOOGLE_TTS_KEY (siehe Anleitung, Anhang).
 *
 * WICHTIG: Die KI-Anweisungen stehen in deinen Webseiten (lib/lw-ai.js). Darum musst du dieses Script nur
 * sehr selten neu einfügen – Claude sagt dir ausdrücklich, wenn es doch einmal nötig ist. Dann:
 * Code ersetzen → speichern → Bereitstellen → Bereitstellungen verwalten → ✏️ → Version „Neue Version“ → Bereitstellen.
 * (Die Adresse bleibt dabei gleich.)
 */

function setup() {
  book_();                Logger.log("✅ Tabelle für die Werkzeuge ist da.");
  ER.setup();             Logger.log("✅ Tabelle für die Escape Rooms ist da.");
  driveEinrichten();      Logger.log("✅ Ideen-Board darf Dateien speichern.");
  Logger.log("Fertig! Jetzt: Bereitstellen → Neue Bereitstellung → Web-App.");
}
function testKI() { ER.testKI(); }

/* Weiche: Anfragen der Escape Rooms tragen ?room= oder ?api= in der Adresse, alle anderen gehen an die Werkzeuge. */
function doGet(e) { var p = (e && e.parameter) || {}; return (p.room || p.api || p.action) ? ER.doGet(e) : toolsGet_(e); }
function doPost(e) { var p = (e && e.parameter) || {}; return (p.room || p.api) ? ER.doPost(e) : toolsPost_(e); }

/* =========================================================================================
   TEIL 1: WERKZEUGE (Exit Ticket, Peer-Feedback, Schreibwerkstatt, Ideen-Board, Listening Studio …)
   ========================================================================================= */
var MODEL = "claude-sonnet-5-5";       // gutes Feedback + gute Handschrift-Erkennung
var MAX_IMAGES = 4;
var MAX_IMAGE_CHARS = 7000000;         // pro Bild, entspricht ca. 5 MB
var KEEP_DAYS = 120;                   // ältere Sitzungen werden automatisch gelöscht

function toolsGet_() { return out_({ ok: true, service: "lernwelt-werkzeuge" }); }

function toolsPost_(e) {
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
    if (a === "hsSave") return out_(hsSave_(b));
    if (a === "hsTop") return out_(hsTop_(b));
    if (a === "hsOut") return out_(hsOut_(b));
    if (a === "hsAll") return out_(hsAll_(b));
    if (a === "hsDel") return out_(hsDel_(b));
    if (/^ws[A-Z]/.test(a || "")) return out_(wsRun_(a, b));
    if (a === "ping") return out_({ ok: true, ai: true, v: 5, aca: true, ws: true, hs: true });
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
function toolsSetup_() { book_(); driveEinrichten(); Logger.log("Fertig! Jetzt: Bereitstellen → Neue Bereitstellung → Web-App."); }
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

/* ---------------- Lerngalaxie Academy: Klassen-Fortschritt ----------------
   Lernende melden sich in ihrer Klassen-Academy nur mit dem Vornamen an. Pro Gerät + Person gibt es eine Zeile
   im Tabellenblatt „academy“ (Klasse, ID, Name, Daten, Zeit), die bei jeder Meldung überschrieben wird.
   Lesen, Löschen und Einstellen darf nur ein Lehrkraft-Gerät: Es schickt seinen Freischalt-Schlüssel aus /lib/lw-gate.js mit,
   das Script prüft ihn gegen die Prüfsumme CHECK auf DEINER Webseite. Passwort ändern → funktioniert automatisch weiter.
   Deine Webseite merkt sich das Script beim ersten Zugriff eines entsperrten Lehrkraft-Geräts (Script-Eigenschaft LW_SITE).
   Danach gilt nur noch diese eine. Adresse gewechselt? Script-Eigenschaft LW_SITE löschen. */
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
/* Prüfsumme von der eigenen Webseite lesen (30 Minuten gemerkt; frisch = neu holen, z. B. nach einer Passwort-Änderung) */
function acaCheck_(site, fresh) {
  var cache = CacheService.getScriptCache(), key = "lw_gate_" + site.replace(/[^a-z0-9]/gi, "_"), hit = fresh ? null : cache.get(key);
  if (hit) return hit;
  var t = UrlFetchApp.fetch(site + "/lib/lw-gate.js?t=" + Date.now(), { muteHttpExceptions: true }).getContentText();
  var m = String(t).match(/var CHECK = "([0-9a-f]{64})"/);
  if (!m) return "";
  cache.put(key, m[1], 1800);
  return m[1];
}
function acaTeacher_(tok, site) {
  tok = String(tok || "");
  if (!/^[0-9a-f]{64}$/.test(tok)) return false;
  var mine = acaHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "lw-gate-check:" + tok, Utilities.Charset.UTF_8));
  var props = PropertiesService.getScriptProperties(), fix = props.getProperty("LW_GATE_CHECK");
  if (fix) return mine === String(fix).trim();
  var known = String(props.getProperty("LW_SITE") || "").trim().toLowerCase().replace(/\/+$/, ""), s = known;
  if (!s) { s = String(site || "").toLowerCase(); if (!/^https:\/\/[a-z0-9-]+\.github\.io$/.test(s)) return false; }
  var ok = acaCheck_(s, false) === mine;
  if (!ok) {   /* Passwort gerade geändert? Höchstens einmal pro Minute frisch nachsehen */
    var cache = CacheService.getScriptCache();
    if (cache.get("lw_gate_miss")) return false;
    cache.put("lw_gate_miss", "1", 60);
    ok = acaCheck_(s, true) === mine;
  }
  if (ok && !known) props.setProperty("LW_SITE", s);
  return ok;
}
function acaList_(b) {
  if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
  var only = b.k ? acaKey_(b.k) : "", v = acaSheet_().getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    if (only && String(v[i][0]) !== only) continue;
    var d = {}; try { d = JSON.parse(v[i][3] || "{}"); } catch (e) {}
    list.push({ k: String(v[i][0]), id: String(v[i][1]), name: String(v[i][2]), data: d, time: new Date(v[i][4]).getTime() });
  }
  return { ok: true, entries: list };
}
function acaDel_(b) {
  if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff" };
  var k = acaKey_(b.k), ids = {}; (b.ids || []).forEach(function (x) { ids[String(x)] = 1; });
  if (!k) return { ok: false, error: "Klasse fehlt" };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = acaSheet_(), v = s.getDataRange().getValues(), n = 0;
    for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === k && (b.all || ids[String(v[i][1])])) { s.deleteRow(i + 1); n++; }
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}
/* Einstellungen pro Klasse (Missionen, Aufgaben, Spielzeit) und geänderte Kacheln der Startseite: Script-Eigenschaften ACA_CFG_<schlüssel>.
   Ohne Eintrag gilt die Liste aus /academy/klassen.js. Lesen darf jeder (die Academy braucht es), ändern nur Lehrkräfte. */
/* ACA_CFG_* ist absichtlich OHNE Passwort lesbar (die Academy der Lernenden braucht es).
   Hier dürfen deshalb nie Namen, Passwörter oder andere vertrauliche Angaben stehen. Ausgeliefert werden nur Schlüssel mit ACA_CFG_ am Anfang. */
function acaCfgGet_() {
  var cache = CacheService.getScriptCache(), hit = cache.get("aca_cfg");
  if (hit) return { ok: true, cfg: JSON.parse(hit) };
  var all = PropertiesService.getScriptProperties().getProperties(), cfg = {};
  Object.keys(all).forEach(function (k) { if (k.indexOf("ACA_CFG_") === 0) { try { cfg[k.slice(8)] = JSON.parse(all[k]); } catch (e) {} } });
  try { cache.put("aca_cfg", JSON.stringify(cfg), 300); } catch (e) {}
  return { ok: true, cfg: cfg };
}
function acaCfgSet_(b) {
  if (!acaTeacher_(b.token, b.site)) return { ok: false, error: "Kein Zugriff (Gerät als Lehrkraft entsperren)" };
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


/* =========================================================================================
   TEIL 2: ESCAPE ROOMS (Teams, Punkte, Live-Ranking, Lehreransicht, KI-Rückmeldung in Räumen)
   // LERNWELTEN – ein Google Apps Script für ALLE Räume (Teams, Punkte, Live-Ranking, Lehreransicht,
   // KI-Rückmeldung auf Schülertexte und Handschrift-Erkennung).
   // Gleiches Protokoll wie netlify/functions/api.mjs:
   //   GET  <web-app-url>?room=<kürzel>&action=teams|config|skip|status|photo
   //   POST <web-app-url>?room=<kürzel>   {action:"save"|"photo"|"reset"|"delete"|"pause"|"shot"|"brk"|"settings", …}
   // Daten liegen in einer Google-Tabelle in deinem Drive („Escape Rooms – Daten“), ein Tabellenblatt pro Raum.
   //
   
   ========================================================================================= */
var ER = (function () {
const TEACHER_PIN = "lehrer";   // Start-Passwort der Lehreransicht – bitte gleich in der Lehreransicht unter „Einstellungen“ ändern
const SKIP_CODE = "SKIP";       // Start-Lehrercode (Raum überspringen)
// Räume mit eigenem Start-Passwort / Lehrercode (alle anderen nutzen die beiden Werte oben)
const DEFAULTS = {};   // optional: eigene Start-Passwörter pro Raum, z. B. { raum1: { pin: "geheim", skip: "WEITER" } }
const HEAD = ["teamId","team","members","room","roomTitle","stage","points","hints","wrongs","solved","bonus",
              "startedAt","finishedAt","onTime","message","updatedAt","round","pausedAt","photo"];
const CHUNK = 45000, COLS = 6;  // eine Zeile = Schlüssel + bis zu 5 Zellen à 45 000 Zeichen

// ---------- Hilfsfunktionen ----------
function setup_() { sheet_("default");  }

function book_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty("ER_SHEET_ID");
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create("Escape Rooms – Daten (nicht löschen)");
  p.setProperty("ER_SHEET_ID", ss.getId());
  return ss;
}
let BOOK = null;
function sheet_(room) {
  BOOK = BOOK || book_();
  const name = "r_" + room;
  let sh = BOOK.getSheetByName(name);
  if (!sh) {
    sh = BOOK.insertSheet(name);
    sh.getRange(1, 1, 1, 2).setValues([["key", "data"]]);
  }
  return sh;
}
const roomOf_ = r => String(r || "default").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "default";
const norm_ = s => String(s || "").trim().toLowerCase().replace(/ö/g, "oe").replace(/ä/g, "ae").replace(/ü/g, "ue").replace(/ß/g, "ss");
const safeId_ = id => String(id || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "gtd:" + s, Utilities.Charset.UTF_8)
    .map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Ein kleiner Schlüssel-Wert-Speicher auf einem Tabellenblatt. Jede Zelle beginnt mit "~",
// damit Google nichts als Zahl oder Formel deutet.
function Store_(room) {
  this.sh = sheet_(room);
  const last = this.sh.getLastRow();
  this.rows = last > 1 ? this.sh.getRange(2, 1, last - 1, COLS).getValues() : [];
  this.idx = {};
  this.rows.forEach((r, i) => { if (r[0]) this.idx[String(r[0])] = i; });
}
Store_.prototype.get = function (key) {
  const i = this.idx[key]; if (i === undefined) return null;
  return this.rows[i].slice(1).map(c => String(c || "").replace(/^~/, "")).join("");
};
Store_.prototype.getJSON = function (key) { const s = this.get(key); if (!s) return null; try { return JSON.parse(s); } catch (e) { return null; } };
Store_.prototype.set = function (key, str) {
  str = String(str);
  const cells = [];
  for (let k = 0; k < COLS - 1; k++) { const part = str.slice(k * CHUNK, (k + 1) * CHUNK); cells.push(part ? "~" + part : ""); }
  const row = [key].concat(cells);
  let i = this.idx[key];
  if (i === undefined) { i = this.rows.length; this.rows.push(row); this.idx[key] = i; }
  else this.rows[i] = row;
  this.sh.getRange(i + 2, 1, 1, COLS).setValues([row]);
};
Store_.prototype.setJSON = function (key, o) { this.set(key, JSON.stringify(o)); };
Store_.prototype.keys = function (prefix) { return Object.keys(this.idx).filter(k => k.indexOf(prefix) === 0); };
// mehrere Schlüssel löschen: Blatt neu schreiben (Zeilen bleiben lückenlos)
Store_.prototype.remove = function (keys) {
  const drop = {}; keys.forEach(k => drop[k] = 1);
  const keep = this.rows.filter(r => r[0] && !drop[String(r[0])]);
  const last = this.sh.getLastRow();
  if (last > 1) this.sh.getRange(2, 1, last - 1, COLS).clearContent();
  if (keep.length) this.sh.getRange(2, 1, keep.length, COLS).setValues(keep);
  this.rows = keep; this.idx = {}; keep.forEach((r, i) => this.idx[String(r[0])] = i);
};

function meta_(st) {
  let m = st.getJSON("meta");
  if (!m) { m = { round: String(Date.now()), paused: [], kicked: [] }; st.setJSON("meta", m); }
  m.paused = m.paused || []; m.kicked = m.kicked || [];
  return m;
}
const pinOf_ = (m, room) => m.pin || norm_((DEFAULTS[room] || {}).pin || TEACHER_PIN);
const skipOf_ = (m, room) => m.skip || (DEFAULTS[room] || {}).skip || SKIP_CODE;
const pinOk_ = (m, room, pin) => norm_(pin) === pinOf_(m, room);

// ---------- Lesen ----------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api === "tsst") { try { return tsstGet_(p); } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); } }
  const room = roomOf_(p.room), a = p.action;
  if (!a) return ContentService.createTextOutput("Escape room ranking API is running.");
  try {
    const st = new Store_(room), m = meta_(st);
    if (a === "teams") return out_({ ok: true, round: m.round, teams: st.keys("team/").map(k => st.getJSON(k)).filter(Boolean),
                                     paused: m.paused, brk: m.brk || null, shot: m.shot || null, now: Date.now() });
    if (a === "config") return out_({ ok: true, title: m.title || "", pinHash: hash_(pinOf_(m, room)), skipHash: hash_("skip:" + norm_(skipOf_(m, room))) });
    if (a === "skip") return out_(pinOk_(m, room, p.pin) ? { ok: true, skip: skipOf_(m, room) } : { ok: false });
    if (a === "photo") { const img = st.get("photo/" + safeId_(p.id)); return out_(img && img.indexOf("data:image/jpeg;base64,") === 0 ? { ok: true, img: img } : { ok: false }); }
    if (a === "status") { const id = String(p.id || ""); return out_({ ok: true, round: m.round, kicked: m.kicked.indexOf(id) >= 0, paused: m.paused.indexOf(id) >= 0, brk: m.brk || null, shot: m.shot || null, now: Date.now() }); }
    return out_({ ok: false, error: "unknown action" });
  } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
}

// ---------- Schreiben ----------
function doPost(e) {
  const room = roomOf_(e && e.parameter && e.parameter.room);
  let d; try { d = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false }); }
  const api = e && e.parameter && e.parameter.api;
  if (api === "feedback" || api === "transcribe") {   // KI: ohne Sperre, damit mehrere Teams gleichzeitig Rückmeldung bekommen
    try { return out_(api === "feedback" ? feedback_(d) : transcribe_(d)); }
    catch (err) { return out_({ ok: false, error: String(err && err.message || err).slice(0, 200) }); }
  }
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (x) { return out_({ ok: false, error: "busy" }); }
  try {
    if (api === "tsst") return out_(tsstPost_(e.parameter, d));
    const st = new Store_(room), m = meta_(st);
    if (d.action === "save" && d.team) {
      const t = d.team, id = safeId_(t.teamId);
      if (!id) return out_({ ok: false });
      if (t.round && String(t.round) !== m.round) return out_({ ok: true, old: true });
      if (m.kicked.indexOf(t.teamId) >= 0) return out_({ ok: true, kicked: true });
      const row = {};
      HEAD.forEach(k => { let v = t[k]; if (v === undefined || v === null) v = ""; if (typeof v === "string") v = v.slice(0, k === "message" ? 9000 : 80); row[k] = v; });
      st.setJSON("team/" + id, row);
      return out_({ ok: true });
    }
    if (d.action === "photo") {
      const id = safeId_(d.teamId), img = String(d.img || "");
      if (!id || m.kicked.indexOf(String(d.teamId)) >= 0 || img.indexOf("data:image/jpeg;base64,") !== 0 || img.length > 120000) return out_({ ok: false });
      st.set("photo/" + id, img);
      return out_({ ok: true });
    }
    if (!pinOk_(m, room, d.pin)) return out_({ ok: false, error: "pin" });
    if (d.action === "reset") {
      st.remove(st.keys("team/").concat(st.keys("photo/")));
      m.round = String(Date.now()); m.kicked = []; m.paused = []; m.brk = null; m.shot = null;
    }
    if (d.action === "delete") {
      st.remove(["team/" + safeId_(d.teamId), "photo/" + safeId_(d.teamId)]);
      if (m.kicked.indexOf(d.teamId) < 0) m.kicked.push(String(d.teamId));
      m.kicked = m.kicked.slice(-300);
    }
    if (d.action === "pause") {
      const ids = (d.ids || []).map(String);
      m.paused = d.on ? m.paused.concat(ids.filter(i => m.paused.indexOf(i) < 0)) : m.paused.filter(i => ids.indexOf(i) < 0);
      m.paused = m.paused.slice(-300);
    }
    if (d.action === "shot") m.shot = { id: String(Date.now()), at: Date.now() };
    if (d.action === "brk") {
      const min = Math.min(30, Math.max(1, +d.min || 10));
      m.brk = d.on ? { until: Date.now() + min * 60000, min: min } : null;
    }
    if (d.action === "settings") {
      if (d.newPin && String(d.newPin).trim().length >= 4) m.pin = norm_(d.newPin);
      if (d.newSkip && norm_(d.newSkip).length >= 3) m.skip = String(d.newSkip).trim().toUpperCase().slice(0, 30);
      if (typeof d.title === "string" && d.title.trim()) m.title = d.title.trim().slice(0, 60);
    }
    st.setJSON("meta", m);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}

// Einmal ausführen, um der KI-Verbindung zuzustimmen und den Schlüssel zu prüfen (200 = alles ok).
function testKI() {
  const key = PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY");
  const r = UrlFetchApp.fetch("https://api.anthropic.com/v1/models", { muteHttpExceptions: true, headers: { "x-api-key": String(key || "").trim(), "anthropic-version": "2023-06-01" } });
  Logger.log("KI-Verbindung: " + r.getResponseCode() + (r.getResponseCode() === 200 ? " – alles ok" : " – " + r.getContentText().slice(0, 200)));
}

// =====================================================================================
// KI-RÜCKMELDUNG + HANDSCHRIFT (Slay the Dragon, Doom Loop, What's Yours Is Mine)
// Braucht die Script-Eigenschaft ANTHROPIC_API_KEY (Projekteinstellungen → Script-Eigenschaften).
// POST <web-app-url>?api=feedback    {room, task, text}
// POST <web-app-url>?api=transcribe  {room, images:[base64 jpeg …]}
// =====================================================================================
const AI_MODEL = "claude-haiku-5-5";
const GRADE = ["", "sehr gut", "gut", "befriedigend", "ausreichend", "mangelhaft"];
const BONUS = [0, 30, 20, 10, 5, 0];
const CONTENT_BONUS = [0, 60, 40, 25, 10, 0];
const contentGrade_ = q => q >= 0.85 ? 1 : q >= 0.7 ? 2 : q >= 0.55 ? 3 : q >= 0.4 ? 4 : 5;
const spellGrade_ = r => r <= 0.5 ? 1 : r <= 1.5 ? 2 : r <= 3 ? 3 : r <= 5 ? 4 : 5;
const gramGrade_ = r => r <= 0.5 ? 1 : r <= 2 ? 2 : r <= 4 ? 3 : r <= 6 ? 4 : 5;

function claude_(body) {
  aiBudget_();   // gemeinsames Tageslimit für alle KI-Anfragen (Kostenbremse)
  const key = PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY fehlt in den Script-Eigenschaften");
  const r = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { "x-api-key": key.trim(), "anthropic-version": "2023-06-01" },
    payload: JSON.stringify(body) });
  const code = r.getResponseCode(); let j = null; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (code !== 200) throw new Error("KI-Fehler " + code + ": " + (j && j.error && j.error.message || r.getContentText()).slice(0, 160));
  const tu = (j.content || []).filter(c => c.type === "tool_use")[0];
  if (!tu) throw new Error("keine Antwort der KI");
  return tu.input;
}

function fbTool_(task) {
  return { name: "give_feedback", description: "Return structured feedback on the student text.",
    input_schema: { type: "object", properties: {
      criteria: { type: "array", description: "One entry for EVERY criterion, in the given order.", items: { type: "object", properties: {
        id: { type: "string", enum: task.criteria.map(c => c.id) }, status: { type: "string", enum: ["green", "yellow", "red"] },
        comment: { type: "string", description: "1–2 short sentences in simple English, addressed to the team ('you'). Concrete: say what is good or what exactly to change." } },
        required: ["id", "status", "comment"] } },
      spelling_errors: { type: "array", description: "ALL real spelling mistakes (incl. capitalisation such as 'i', 'english', 'kay'). Not grammar. Not British vs. American spelling. Max 20.",
        items: { type: "object", properties: { wrong: { type: "string" }, right: { type: "string" } }, required: ["wrong", "right"] } },
      grammar_errors: { type: "array", description: "ALL real grammar mistakes (tense form, he/she/it -s, word order, articles, prepositions, plural, pronouns, reported speech, wrong word form …). Quote only the few words around the mistake. Max 20.",
        items: { type: "object", properties: { wrong: { type: "string" }, right: { type: "string" }, rule: { type: "string", description: "very short rule, e.g. 'he/she/it → -s', 'simple present', 'reported speech'" } }, required: ["wrong", "right", "rule"] } },
      strengths: { type: "string", description: "One sentence: what is really good about the text." },
      next_step: { type: "string", description: "One sentence: the single most important thing to improve next." } },
      required: ["criteria", "spelling_errors", "grammar_errors", "strengths", "next_step"] } };
}
function fbSystem_(room, task) {
  return "You are an experienced, friendly English teacher at a German Gymnasium. You give written feedback to a team of students (" + (room.LEVEL || "Year 11, CEFR B2") + ") in an educational escape room.\n\n" +
    room.CONTEXT + "\n\n" + (room.TEXT_LABEL || "THE STORY") + " (numbered lines – students quote like this: \"…\" (l. 19)):\n" + room.STORY + "\n\nTASK: " + task.instructions +
    "\n\nCRITERIA (judge each one: green = fulfilled, yellow = partly, red = not fulfilled):\n" + task.criteria.map(c => "- " + c.id + " – " + c.label + ": " + c.check).join("\n") +
    "\n\nRULES FOR YOUR FEEDBACK\n- Be fair and encouraging, but honest. Judge like a teacher would for a B2 class – not like a native-speaker editor.\n- Quotes from the text are never spelling or grammar mistakes.\n- Write all comments in simple, clear English (B2). Address the team as \"you\".\n- Never write a complete model text and never rewrite the whole text. Give hints and one or two short examples at most.\n- List every real spelling and grammar mistake exactly once (do not count the same mistake twice in two lists). Small punctuation or style issues are not mistakes. Quotes from the story are never mistakes.\n- If the text is off-topic, nonsense or not English: all criteria red.\nUse the tool give_feedback.";
}

// Raster aus der eigenen Website laden (Datei ki-raster.json im Raumordner). Sicherheit: Es gilt nur die Website,
// von der das allererste Raster kam (wird in ER_SITE gemerkt) – fremde Seiten werden abgelehnt.
function roomDef_(d) {
  const name = String(d.room || "");
  if (AI_ROOMS[name]) return AI_ROOMS[name];
  const src = String(d.src || ""), m = src.match(/^https:\/\/([a-z0-9-]+\.github\.io)\/[a-z0-9_\/.-]*ki-raster\.json$/i);
  if (!m) return null;
  const props = PropertiesService.getScriptProperties(), site = props.getProperty("ER_SITE");
  if (site && site.toLowerCase() !== m[1].toLowerCase()) throw new Error("Raster von fremder Website abgelehnt");
  const cache = CacheService.getScriptCache(), ck = "raster:" + src.slice(-200);
  let txt = cache.get(ck);
  if (!txt) {
    const r = UrlFetchApp.fetch(src, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error("Raster nicht gefunden (" + r.getResponseCode() + ")");
    txt = r.getContentText(); if (txt.length < 90000) cache.put(ck, txt, 600);
  }
  const def = JSON.parse(txt);
  if (!def || !def.TASKS) throw new Error("Raster ohne TASKS");
  if (!site) props.setProperty("ER_SITE", m[1].toLowerCase());
  return def;
}
function feedback_(d) {
  const room = roomDef_(d), task = room && room.TASKS[String(d.task || "")];
  const text = String(d.text || "").trim().slice(0, (room && room.MAX_CHARS) || 4000);
  if (!task) return { ok: false, error: "unknown task" };
  const words = (text.match(/[A-Za-zÄÖÜäöüß'’-]+/g) || []).length;
  if (words < 10) return { ok: false, error: "text too short" };
  const out = claude_({ model: AI_MODEL, max_tokens: room.MAX_TOKENS || 2500, system: fbSystem_(room, task),
    tools: [fbTool_(task)], tool_choice: { type: "tool", name: "give_feedback" },
    messages: [{ role: "user", content: "Here is the team's text:\n\n<<<\n" + text + "\n>>>" }] });
  if (!out || !Array.isArray(out.criteria)) throw new Error("no feedback");
  const crit = task.criteria.map(c => {
    const f = out.criteria.filter(x => x.id === c.id)[0] || { status: "yellow", comment: "" };
    return { id: c.id, label: c.label, status: ["green", "yellow", "red"].indexOf(f.status) >= 0 ? f.status : "yellow", comment: String(f.comment || "").slice(0, 400) };
  });
  const pack = (errs, gradeFn) => {
    errs = (Array.isArray(errs) ? errs : []).filter(e => e && e.wrong && e.right && String(e.wrong).trim() !== String(e.right).trim()).slice(0, 20);
    const g = gradeFn(errs.length / Math.max(words, 40) * 100);
    return { grade: g, label: GRADE[g], points: BONUS[g], count: errs.length,
      errors: errs.map(e => ({ wrong: String(e.wrong).slice(0, 80), right: String(e.right).slice(0, 80), rule: String(e.rule || "").slice(0, 60) })) };
  };
  let content = null;
  if (task.grading) {
    const tot = task.criteria.reduce((a, c) => a + 2 * (c.weight || 1), 0);
    const got = crit.reduce((a, c, i) => a + (c.status === "green" ? 2 : c.status === "yellow" ? 1 : 0) * (task.criteria[i].weight || 1), 0);
    const g = contentGrade_(got / tot);
    content = { grade: g, label: GRADE[g], points: CONTENT_BONUS[g], score: Math.round(got / tot * 100) };
  }
  return { ok: true, words: words, passed: !crit.some(c => c.status === "red"), criteria: crit, content: content,
    spelling: pack(out.spelling_errors, spellGrade_), grammar: pack(out.grammar_errors, gramGrade_),
    strengths: String(out.strengths || "").slice(0, 400), next_step: String(out.next_step || "").slice(0, 400) };
}

const TR_SYSTEM = "You transcribe photos of handwritten English school texts (a German Gymnasium, students aged 17–19) into typed text.\nRULES\n- Copy the text exactly as the student wrote it, word for word. Do NOT correct spelling, grammar, punctuation or style – the mistakes will be marked by the teacher later.\n- Keep the paragraphs: put a blank line between paragraphs (a new paragraph = the student starts a new line with an indent or leaves space).\n- Keep quotation marks and line references exactly, e.g. “the quality is awful” (l. 132).\n- Crossed-out words are left out. Words added with an insertion mark are put in the right place.\n- If you really cannot read a word, write [?] – do not guess whole sentences.\n- If there are several photos, they are the pages of ONE text in the given order: join them.\n- Ignore anything that is not part of the student text (printed worksheets, page numbers, doodles, the date).\n- If there is no handwritten text at all, return an empty string.\nUse the tool transcription.";
function transcribe_(d) {
  const imgs = (Array.isArray(d.images) ? d.images : []).slice(0, 3).map(s => String(s || "").replace(/^data:image\/\w+;base64,/, ""));
  if (!imgs.length || imgs.some(s => s.length < 1000 || s.length > 3000000 || !/^[A-Za-z0-9+/=]+$/.test(s))) return { ok: false, error: "bad image" };
  const content = [];
  imgs.forEach((data, i) => { if (imgs.length > 1) content.push({ type: "text", text: "Page " + (i + 1) + ":" });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: data } }); });
  content.push({ type: "text", text: "Transcribe the handwritten text." });
  const out = claude_({ model: AI_MODEL, max_tokens: 2500, system: TR_SYSTEM,
    tools: [{ name: "transcription", description: "Return the exact transcription of the handwritten student text.",
      input_schema: { type: "object", properties: {
        text: { type: "string", description: "The handwritten text, word for word. Blank line between paragraphs. Empty string if there is no handwritten text." },
        unreadable: { type: "integer", description: "How many words you could not read (marked as [?])." } }, required: ["text", "unreadable"] } }],
    tool_choice: { type: "tool", name: "transcription" }, messages: [{ role: "user", content: content }] }) || {};
  const text = String(out.text || "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 12000);
  return { ok: true, text: text, unreadable: Math.max(0, Number(out.unreadable) || 0) };
}

// =====================================================================================
// RANKING FÜR DOOM LOOP + WHAT'S YOURS IS MINE (TSST-Engine)
// GET  <web-app-url>?api=tsst&room=<name>&action=teams|paused|settings
// POST <web-app-url>?api=tsst&room=<name>  {action:"save"|"reset"|"pause"|"settings", …}
// Lehrer-Passwort (Start: "lehrer") und Kontrollraum-Name werden in der Seite geändert.
// =====================================================================================
const TSST_LONG = { analysis: 9000, aiSummary: 600, members: 120, roomTitle: 120 };
function tsstHash_(pw) {
  const str = "lablockdown|" + String(pw || "").trim().toLowerCase();
  let h1 = 0xdeadbeef ^ 7, h2 = 0x41c6ce57 ^ 7;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
function tsstClean_(t) {
  const o = {};
  Object.keys(t || {}).slice(0, 40).forEach(k => {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(k)) return;
    let v = t[k];
    if (typeof v === "string") v = v.slice(0, TSST_LONG[k] || 80);
    else if (typeof v !== "number" && typeof v !== "boolean") return;
    o[k] = v;
  });
  return o;
}
function tsstGet_(p) {
  const st = new Store_("t-" + roomOf_(p.room)), a = p.action;
  if (a === "settings") { /* nur eine öffentliche Prüfsumme herausgeben – nie die gespeicherte */
    const s = st.getJSON("settings");
    return out_(s && s.pwHash ? { name: s.name || "", pwHash: tsstHash_("pub|" + s.pwHash), skip: s.skip || "", v: 2 } : { name: "", pwHash: "", v: 2 });
  }
  if (a === "paused") return out_(st.getJSON("paused") || {});
  if (a === "teams") {
    const paused = st.getJSON("paused") || {};
    const teams = st.keys("team/").map(k => st.getJSON(k)).filter(Boolean);
    teams.forEach(t => { t.pausedAt = paused[String(t.teamId)] || 0; });
    return out_(teams);
  }
  return ContentService.createTextOutput("Escape room ranking API (TSST engine) is running.");
}
function tsstPost_(p, d) {
  const st = new Store_("t-" + roomOf_(p.room));
  if (d.action === "save" && d.team) {
    const t = tsstClean_(d.team), id = safeId_(t.teamId);
    if (!id) return { ok: false };
    st.setJSON("team/" + id, t); return { ok: true };
  }
  const curHash_ = () => { const c = st.getJSON("settings"); return c && c.pwHash ? c.pwHash : tsstHash_("lehrer"); };
  if (d.action === "reset") {   /* nur mit dem Schlüssel der angemeldeten Lehrkraft */
    if (String(d.pin || "") !== curHash_()) return { ok: false };
    st.remove(st.keys("team/")); st.setJSON("paused", {}); return { ok: true };
  }
  if (d.action === "pause") {
    if (String(d.key || "") !== curHash_()) return { ok: false };
    const m = st.getJSON("paused") || {};
    if (d.on) m[String(d.teamId)] = Date.now(); else delete m[String(d.teamId)];
    st.setJSON("paused", m); return { ok: true };
  }
  if (d.action === "settings") {
    const cur = st.getJSON("settings");
    const curHash = cur && cur.pwHash ? cur.pwHash : tsstHash_("lehrer");
    if (d.oldHash !== curHash) return { ok: false, error: "password" };
    if (!/^[0-9a-f]{16}$/.test(String(d.pwHash))) return { ok: false, error: "hash" };
    st.setJSON("settings", { name: String(d.name || "").slice(0, 60), pwHash: d.pwHash, skip: String(d.skip || "").slice(0, 80) });
    return { ok: true };
  }
  return { ok: false };
}

// ---------- Texte und Bewertungsraster der KI-Räume der Lerngalaxie-Vorlage (Slay the Dragon, Doom Loop, What's Yours Is Mine) ----------
// Eigene neue KI-Schreibaufgaben brauchen hier KEINEN Eintrag: Claude legt dafür eine Datei ki-raster.json in den Raumordner.
const AI_ROOMS = {
 "dragon": {
  "CONTEXT": "The students (Year 11, German Gymnasium, CEFR level B2) read the short story \"The Dragon\" by Cynthia Forder two weeks ago.\nIMPORTANT: Kay's gender is never mentioned in the story. In your feedback always write \"Kay\" (or singular \"they/their\"), never \"she\" or \"he\" for Kay.\nStudents may refer to Kay as \"Kay\", \"they\", \"she\" or \"he\" – never mark the choice of pronoun as a mistake or as wrong content.\n(Only mark real grammar mistakes such as \"they is\" or \"Kay think\".) Bob is male.\nKay, the first-person narrator, is a teenager. Bob visits Kay every evening on the porch swing because their mothers are friends.\nKay finds him boring and stupid, turns down his invitation with an excuse (\"some important poetry to write\"), and gives him empty comfort about college.\nBob says he knows Kay does not like him and that he only comes because his mother makes him. When Kay finally says he is boring and dull,\nBob's eyes flash – he says it is the first time Kay has told him the truth, calls Kay a phony and leaves calmly (\"I'm going to miss the swing\").\nKay cries, lies to Mother (\"He had some poetry to write\") and goes upstairs. The refinery flame that looked like a dragon blurs and melts.\nKey ideas: Kay is an unreliable narrator; Kay is arrogant/proud, dishonest, insecure, wants to seem kind, has a conscience, is hurt and shaken at the end\nbut still hides behind lies. Bob is perceptive, honest, open about his fears, proud, calm.",
  "STORY": " 1 | It was a porch-sitting night, so Bob and I moved out to the swing. Bob\n 2 | liked the swing, and sometimes he rocked it so hard that I felt seasick.\n 3 | We could see the city from the porch. At night, the lights made it look\n 4 | beautiful. The oil refineries looked like castles from a children's\n 5 | book. Some even breathed fire, as if dragons were inside.\n 6 | Bob wasn't looking at the view. Things like that didn't interest him. He\n 7 | was talking about his relatives. He could be so boring. I didn't really\n 8 | hate him. He couldn't help it if he was boring and stupid.\n 9 | My mother and Bob's mother were friends. That gave Bob a reason to come\n10 | to see me every night. My mother liked Bob a lot. So I had to sit on the\n11 | swing getting seasick. I watched the dragon in the refinery breathing\n12 | fire. Bob was talking about his cousin Jimmy, who played bridge. Bob had\n13 | a habit of repeating himself. I was glad when he came to the end. \"Do\n14 | you play bridge, Kay?\"\n15 | \"No,\" I said. I tried to make sure we had very little in common.\n16 | \"How about going to the movies Saturday night?\" he asked.\n17 | \"I'm going to be busy then. Sorry.\"\n18 | \"What are you doing?\"\n19 | \"I have some important poetry to write.\"\n20 | \"You've been busy a lot lately, Kay.\"\n21 | I almost said, \"Did you ever wonder why?\" But I didn't.\n22 | Bob sighed. \"I'm worried. It's April, and I haven't heard from a single\n23 | college.\"\n24 | \"Everything will work out,\" I said.\n25 | \"You can say that because you're smart. College will be a breeze for\n26 | you. But I want to be a lawyer, and it will be tough.\"\n27 | \"You worry too much.\" I felt strange saying this. I felt law school\n28 | would be tough for Bob. But I didn't want to be cruel.\n29 | He touched my shoulder. \"You really don't like me, do you, Kay?\"\n30 | \"Bob, that's not a nice thing to say!\" Suddenly, I felt guilty.\n31 | \"But it's true. I'm not as stupid as you think.\"\n32 | \"Have I ever said I didn't like you?\" It bothered me that Bob might see\n33 | through me.\n34 | \"You didn't have to say. I know.\"\n35 | \"Bob, you know I think you're a great guy.\"\n36 | \"I'm not a great guy. We both know I'm not. You think I'm stupid because\n37 | you're smart. You think you're too good for me. I used to be happy here.\n38 | Now I come because my mother makes me. You think I come here because I\n39 | love you or something. Well, it isn't that. Not at all.\"\n40 | I felt wounded. I never thought Bob would see the truth.\n41 | \"Kay, I'm going and I'm not coming back.\"\n42 | Suddenly, I was speaking. \"Well, leave then! You are boring and dull. I\n43 | only sit here because our mothers are friends.\"\n44 | I expected his eyes to look hurt. But they flashed with excitement.\n45 | \"I think that is the first time you've told me the truth. You're a\n46 | phony, Kay. And that's worse than being stupid.\" He touched my shoulder\n47 | again, gently. \"I could like you, Kay. I really could. But the truth\n48 | isn't important to you.\"\n49 | He smiled. To my horror, my eyes were filling with tears. The orange\n50 | flame of the refinery blurred.\n51 | \"Well, I'd better be going,\" Bob said. \"I'm going to miss the swing.\"\n52 | I heard his car drive away. I got up and wiped my eyes on my sleeve. I\n53 | went inside. My parents were watching TV.\n54 | \"Where did Bob go?\" my mother asked.\n55 | \"He... he had some poetry to write.\"\n56 | I stumbled into my room. From the bed, I watched the dragon's orange-\n57 | and-red flame - until the colors melted and were washed away.",
  "TASKS": {
   "summary": {
    "title": "Summary of the short story",
    "instructions": "Write a summary of the short story \"The Dragon\" by Cynthia Forder (about 80–150 words).",
    "criteria": [
     {
      "id": "intro",
      "label": "Introductory sentence",
      "check": "One introductory sentence with text type (short story), title, author and the topic/main idea. Green: all four parts. Yellow: one part missing or vague topic. Red: no real introductory sentence."
     },
     {
      "id": "content",
      "label": "Main points",
      "check": "The main events are there and correct: Bob's evening visits (mothers are friends), Kay's excuse/turning down his invitation, Bob says he knows Kay doesn't like him, Kay calls him boring/dull, Bob calls Kay a phony and leaves, Kay lies to Mother and cries. Green: all main events, no wrong facts. Yellow: one or two main events missing or slightly inaccurate. Red: several main events missing or a clearly wrong fact."
     },
     {
      "id": "own_words",
      "label": "Own words – no quotes",
      "check": "No quotations and no direct speech; reported speech is used instead (e.g. 'Bob tells Kay that …'). Green: none. Yellow: one short quote or one piece of direct speech. Red: several quotes / direct speech."
     },
     {
      "id": "objective",
      "label": "No opinion",
      "check": "Objective, neutral style – no personal opinion, no evaluation ('I think', 'sad', 'mean', 'great story'). Green: none. Yellow: one evaluative word. Red: clear personal opinion."
     },
     {
      "id": "tense",
      "label": "Simple present",
      "check": "Written in the simple present (present perfect for earlier events is fine). Green: consistently. Yellow: a few past tense forms. Red: mainly past tense."
     },
     {
      "id": "structure",
      "label": "Short & well linked",
      "check": "Concise (no unnecessary details like cousin Jimmy or bridge), logical order, linking words (then, when, while, finally, in the end). Green: concise and well linked. Yellow: some unnecessary details or few linking words. Red: retells the story in detail or is confusing."
     }
    ]
   },
   "character": {
    "title": "Characterization of Kay",
    "instructions": "Write a characterization of Kay (at least 90 words): traits + evidence (quotes with line numbers) + explanation, in the simple present.",
    "criteria": [
     {
      "id": "intro",
      "label": "Introduction",
      "check": "Introduces Kay: the story (title/author) and Kay's role (first-person narrator, main character, teenager). Green: clear. Yellow: very short or one part missing. Red: no introduction."
     },
     {
      "id": "traits",
      "label": "Character traits",
      "check": "Names several fitting character traits of Kay (e.g. arrogant, proud, dishonest, insecure, has a conscience, hurt). Green: at least three fitting traits. Yellow: two traits or one doesn't fit the text. Red: traits are missing or wrong."
     },
     {
      "id": "evidence",
      "label": "Evidence with line numbers",
      "check": "Traits are supported with evidence: quotes in quotation marks or close references, each with a line number like (l. 19). Check the quotes and line numbers against the numbered story: small line slips (±1) are fine. Green: at least two correct pieces of evidence. Yellow: evidence without line numbers, wrong line numbers or misquoted. Red: no evidence."
     },
     {
      "id": "explanation",
      "label": "Explanation",
      "check": "Explains what the evidence shows ('This shows that …', 'This suggests …') instead of just listing quotes. Green: evidence is explained. Yellow: explanation is very short or missing for some evidence. Red: no explanation at all."
     },
     {
      "id": "development",
      "label": "Development",
      "check": "Mentions how Kay changes or reacts at the end (Kay is hurt, cries, feels guilty – but still lies to Mother). Green: development is described. Yellow: only hinted. Red: not mentioned."
     },
     {
      "id": "style",
      "label": "Style & structure",
      "check": "Objective analysis in the simple present, logical structure, a short conclusion ('All in all, …'), no 'I think'. Green: all of it. Yellow: one problem (e.g. no conclusion, some past tense). Red: retells the plot, mainly past tense or personal opinion."
     }
    ]
   }
  }
 },
 "doomloop": {
  "CONTEXT": "The students analyse the opinion column \"How to break out of the climate doom loop\" by Camilla Cavendish (subheading: \"Small changes — and understanding the anger at elites — will help\").\nThe exam task is: \"Examine the author's position as well as her linguistic means and argumentative strategies she uses to convey her message.\"\nIMPORTANT – this is task 2 of a German Abitur-style exam: the students already wrote a summary in task 1. So the introduction does NOT have to name title, author, text type or date again. It only needs a short lead-in to the topic and a clear thesis. A conclusion is NOT required – never criticise a missing conclusion.\n\nKEY POINTS OF THE TEXT (use them to judge the content; students do not need all of them):\n- Position: The anger at hypocritical elites and failing governments is understandable, but fatalism/despair is wrong (\"Despair is not the answer\", l. 38; \"we must fight the new fatalism\", l. 65–66). Especially the better-off middle class in rich countries should change its behaviour (small, concrete steps such as \"The Jump\") and set an example, because people copy others.\n- Structure: problem–solution structure. Lines 1–37: problem (holiday hook, climate paradox, fatalism \"Look Up, then Give Up\", anger at elites/governments, rhetorical question \"why should ordinary people bother…\"). Turning point l. 38 \"Despair is not the answer.\" Lines 38–62: solutions (experts, role models, study, \"The Jump\"). Lines 63–66: personal conclusion and appeal. Concession and refutation: she voices the readers' frustration and then rejects fatalism.\n- Argumentative strategies: anecdote (second home in Spain), examples and role models (Taylor Swift, royal fans, Tesla, Eric Adams \"no hippie\" → authentic, social norm \"it would soon become normal\"), appeal to authority (experts at a climate-grief seminar – unnamed –, American study on doubters and cynics, C40/Arup analysis), logos/facts and figures (six changes, a quarter, three items of clothing, seven years), ethos (personal admission \"I was wrong\", inclusive \"we\"), pathos (Maldives/Venice sinking, \"the worst thing\").\n- Linguistic means: direct question / direct address in the hook (\"Where are you going this summer?\"), hyperbole, comparison with the bankers of 2008, metaphor \"keep dancing until the music stops\", paradox, allusion to the film \"Don't Look Up\" and wordplay \"Look Up, then Give Up\", colloquial language (\"let us off the hook\", \"last hurrah\"), loaded words with negative connotation (hypocrisy, incompetence, woefully, dirtiest, grandstand), irony (\"somehow got themselves labelled as 'renewable'\"), enumeration of failures, rhetorical question, short sentence for emphasis, inclusive \"we\", modal verbs (can → must), superlative \"the worst thing\", call to action.\nLine references may be slightly off (±1 line is fine). Students may quote with (l. 38) or (ll. 38–39).",
  "LEVEL": "Year 12/13 (Oberstufe, Grundkurs), German Gymnasium, CEFR level B2",
  "MAX_CHARS": 9000,
  "MAX_TOKENS": 4000,
  "STORY": " 1 | Where are you going this summer? Maybe you’re off to see the Maldives or\n 2 | Venice before they sink under the waves. Or perhaps you’re on a private\n 3 | jet, like Taylor Swift, whose carbon-heavy mileage is starting to worry\n 4 | both protesters and fans.\n 5 | This is the climate change paradox. The more obvious it becomes that the\n 6 | weather is changing, the more we seem determined to enjoy the last hurrah.\n 7 | This week I met someone who has bought a second home in Spain — a decision\n 8 | they admitted is irrational, since it will increase their carbon footprint\n 9 | and probably become uninhabitable for parts of the year. But humans are\n10 | short-termist, status-conscious pleasure seekers. Like the bankers who\n11 | brought the financial system to the brink in 2008, we want to keep dancing\n12 | until the music stops.\n13 | This is not denial: it’s more a kind of fatalistic acceptance. It’s not\n14 | Don’t Look Up — the brilliant film satire on our ability to ignore global\n15 | warming. It’s Look Up, then Give Up. As individuals, we feel powerless. In\n16 | the UK, we know our country is small and our contribution even smaller.\n17 | Plus, we have been told that technology would find a fix or governments\n18 | would solve it, which has let us off the hook.\n19 | Anger at the hypocrisy of elites — and the incompetence of governments —\n20 | is bubbling up.\n21 | In Europe, rightwing populists are harnessing a backlash against leaders\n22 | imposing green policies on poorer people while appearing to make no\n23 | sacrifices themselves. Farmers in Belgium, France, the Netherlands, and\n24 | Poland demonstrate against fuel taxes and attempts to ban chemical\n25 | fertilisers, which threaten their livelihoods. […]\n26 | A majority of European voters want action on climate change. But they are\n27 | not stupid. Their taxes are being used to fund fossil fuel subsidies in\n28 | record amounts, despite pledges to phase them out. The EU is cutting down\n29 | ancient forests to burn wood pellets, some of them shipped from America,\n30 | in biomass plants that have somehow got themselves labelled as\n31 | “renewable”. Germany is burning brown coal, the dirtiest fossil fuel,\n32 | having left itself woefully dependent on Russian oil after closing all its\n33 | nuclear power plants. Meanwhile politicians urge people to buy expensive\n34 | electric vehicles, despite growing concerns about the wholelife carbon\n35 | emissions of cars powered by lithium batteries. Celebrities grandstand,\n36 | while failing to practise what they preach. In such circumstances, why\n37 | should ordinary people bother to make sacrifices? […]\n38 | Despair is not the answer. At a seminar on climate grief recently, experts\n39 | advised that one way to ward it off is to take action, however small, to\n40 | regain some sense of control. Give up meat, they suggested, plant a tree,\n41 | or join a local group.\n42 | And we are not all equally powerless. The middle class in rich countries\n43 | would have an outsize impact if we changed our own behaviour. Not only\n44 | because we burn the most carbon, but also because the better-off can set a\n45 | tone. Industrialising countries emulate American diets and skyscrapers.\n46 | Royal fans buy Princess Catherine’s wardrobe. Tesla is a status symbol.\n47 | A recent American study divides free-riders into two groups. “Doubters”\n48 | (likely to be younger, less educated, and male) and “cynics”, who believe\n49 | the science but do nothing about it.\n50 | Doubters, the research suggest, would respond well to financial incentives\n51 | — compensating farmers, for example, for their losses. Cynics are more\n52 | likely to be influenced by their social circle. This is more difficult.\n53 | But vegetarianism and vintage clothing are now fashionable. And role\n54 | models are appearing. New York’s mayor [until 2025], Eric Adams, the\n55 | former police officer and no hippie, is vegan. That makes him much more\n56 | authentic as he takes meat off school menus.\n57 | There are things we can do. We can make “The Jump”: six changes in our\n58 | lives that could cut our carbon emissions by a quarter, according to\n59 | analysis by the C40 group of cities and Arup. These include eating a\n60 | largely vegetarian diet, buying only three new items of clothing a year,\n61 | flying a lot less, and keeping electronic gadgets for seven years, not\n62 | constantly upgrading. If we all did that, it would soon become normal.\n63 | I used to think that if nothing else worked, if the science didn’t cut\n64 | through and the oil companies kept lobbying, change would come at the\n65 | eleventh hour from the visible reality of climate change. I was wrong. But\n66 | we must fight the new fatalism: It is the worst thing we could fall into.",
  "TASKS": {
   "intro": {
    "title": "Introduction (lead-in + thesis)",
    "instructions": "Practice step: students write ONLY the introduction of their analysis (2–3 sentences): a short lead-in to the topic and a clear thesis stating Cavendish's position. Title, author and text type are NOT required. Judge only the introduction – do not ask for main-part paragraphs, quotes or devices.",
    "criteria": [
     {
      "id": "leadin",
      "label": "Lead-in",
      "check": "One or two sentences that lead into the topic (e.g. many people feel powerless / that climate action is pointless). Green: short and fitting. Yellow: missing, too long or already retells details of the text. Red: no lead-in AND no thesis."
     },
     {
      "id": "thesis",
      "label": "Clear thesis",
      "check": "One precise sentence that states Cavendish's position (despair/fatalism is not the answer; the anger is understandable, but people – especially the better-off – should take small, concrete action / set an example). Green: precise and correct. Yellow: vague (only the topic) or only partly correct. Red: missing or wrong (e.g. 'it is too late', 'people should not bother')."
     },
     {
      "id": "register",
      "label": "Analytical style",
      "check": "Formal register in the simple present, no personal opinion ('I think'), no contractions. Green: formal and objective. Yellow: small slips. Red: personal comment or very informal."
     }
    ]
   },
   "paragraph": {
    "title": "One main-part paragraph (PEEL)",
    "instructions": "Practice step: students write ONE main-part paragraph (about 4–6 sentences) about ONE argumentative strategy or linguistic means in Cavendish's column, using PEEL: Point (name the strategy/device), Evidence (short quote with line number), Explanation (effect on the reader), Link (connection to her message). Judge only this one paragraph – do not ask for an introduction, a thesis or more paragraphs.",
    "criteria": [
     {
      "id": "point",
      "label": "P – Point",
      "check": "The paragraph starts by naming a strategy or device correctly (e.g. role model, appeal to authority, rhetorical question, metaphor). Green: clear and correct term. Yellow: vague or slightly wrong term. Red: no point / only retelling."
     },
     {
      "id": "evidence",
      "label": "E – Evidence",
      "check": "A short quote in quotation marks with a line number like (l. 38) or (ll. 54–55); check against the numbered text, ±1 line is fine. Green: correct quote with line number. Yellow: quote without or with wrong line number, or very long quote. Red: no quote."
     },
     {
      "id": "explanation",
      "label": "E – Explanation (effect)",
      "check": "Explains the effect on the reader ('This makes the readers…', 'so readers can identify…'). Green: clear, plausible effect. Yellow: effect only hinted or very general ('this is important'). Red: no effect explained."
     },
     {
      "id": "link",
      "label": "L – Link to her message",
      "check": "Connects the device to Cavendish's message (act instead of despair; small changes, set an example). Green: clear link. Yellow: weak link. Red: no link."
     },
     {
      "id": "register",
      "label": "Analytical style",
      "check": "Formal register in the simple present, analysis vocabulary, no personal opinion, no contractions. Green: formal and objective. Yellow: small slips. Red: personal comment or very informal."
     }
    ]
   },
   "analysis": {
    "title": "Analysis of the opinion column",
    "instructions": "Examine the author's position as well as her linguistic means and argumentative strategies she uses to convey her message. (Students write an analysis of about 250–400 words: short lead-in + thesis, then main-part paragraphs with PEEL – Point, Evidence with line numbers, Explanation of the effect, Link to the message. No conclusion required.)",
    "grading": true,
    "criteria": [
     {
      "id": "leadin",
      "weight": 1,
      "label": "Lead-in",
      "check": "A short lead-in (one or two sentences) that introduces the topic. Title, author and text type are NOT required. Green: a short, fitting lead-in. Yellow: missing, very long or retells the text. Red: the text starts directly with details without any introduction AND has no thesis."
     },
     {
      "id": "thesis",
      "weight": 2,
      "label": "Clear thesis",
      "check": "A clear thesis early in the text that states Cavendish's position precisely (despair/fatalism is not the answer; the anger is understandable, but people – especially the better-off – should take small, concrete action / set an example). Green: precise and correct. Yellow: vague (only the topic, e.g. 'she writes about climate change') or only partly correct. Red: missing or wrong (e.g. 'she thinks it is too late', 'she agrees that people should not bother')."
     },
     {
      "id": "structure",
      "weight": 1,
      "label": "Structure of the text",
      "check": "Analyses the structure/line of argument: problem–solution, turning point ('Despair is not the answer', l. 38), concession and refutation. Green: structure analysed with its function. Yellow: only mentioned briefly or partly wrong. Red: not mentioned at all."
     },
     {
      "id": "strategies",
      "weight": 1,
      "label": "Argumentative strategies",
      "check": "Names and correctly identifies argumentative strategies (e.g. anecdote, examples/role models, appeal to authority/experts, facts and figures/logos, ethos, pathos, concession–refutation). Green: at least three correct. Yellow: one or two, or some are wrong. Red: none."
     },
     {
      "id": "language",
      "weight": 1,
      "label": "Linguistic means",
      "check": "Names and correctly identifies linguistic means (e.g. direct question/address, rhetorical question, metaphor, comparison, allusion, wordplay, loaded words/connotation, irony, enumeration, inclusive 'we', modal verbs, superlative). Green: at least four correct. Yellow: two or three, or some are wrong. Red: one or none."
     },
     {
      "id": "function",
      "weight": 2,
      "label": "Effect & function",
      "check": "Explains the effect of each device/strategy on the reader and links it to the author's message ('This makes the reader…', 'In this way she…'), instead of only listing devices. Green: consistently explained and linked. Yellow: sometimes explained, sometimes only listed. Red: only a list of devices / a summary of the content."
     },
     {
      "id": "evidence",
      "weight": 1,
      "label": "Quotes with line numbers",
      "check": "Evidence: short quotes in quotation marks, correctly integrated, with line numbers like (l. 38) or (ll. 57–58). Check against the numbered text; ±1 line is fine. Green: at least three correct quotes with line numbers. Yellow: quotes without line numbers, wrong line numbers or very long quotes. Red: no quotes."
     },
     {
      "id": "analysis",
      "weight": 1,
      "label": "Analysis, not summary",
      "check": "Objective analysis in the simple present; no retelling of the content and no personal opinion/evaluation of climate change ('I think', 'I agree'). Green: clearly analytical. Yellow: some retelling or one personal comment. Red: mainly a summary or a personal comment."
     },
     {
      "id": "paragraphs",
      "weight": 1,
      "label": "Paragraphs & linking",
      "check": "Clear paragraphs (introduction and several main-part paragraphs, one aspect each) and linking words between ideas (furthermore, in addition, in contrast, as a result …). Green: clear paragraphs and good linking. Yellow: paragraphs unclear or few linking words. Red: one block of text without structure."
     },
     {
      "id": "register",
      "weight": 1,
      "label": "Style & analysis vocabulary",
      "check": "Formal register (no contractions like don't/it's, no slang) and analysis vocabulary (the author employs/uses …, this serves to …, emphasises, the reader …). Green: formal and precise. Yellow: some contractions or informal words, little analysis vocabulary. Red: very informal."
     }
    ]
   }
  },
  "TEXT_LABEL": "THE OPINION COLUMN"
 },
 "mine": {
  "CONTEXT": "The students analyse the Guardian article \"Instagram, an artist and the $100,000 selfies – appropriation in the digital age\" by Hannah Jane Parkinson (2015, abridged) about the artist Richard Prince, whose exhibition \"New Portraits\" consists of other people's Instagram photos with his own comments, sold for up to $100,000.\nThe exam task is: \"Explain the way in which the author's opinion becomes perceptible to the reader. Refer to the language and structure used in the text.\"\nIMPORTANT – this is task 2 of a German Abitur-style exam: the students already wrote a summary in task 1. So the introduction does NOT have to name title, author, text type or date again. It only needs a short lead-in to the topic and a clear thesis. A conclusion is NOT required – never criticise a missing conclusion.\nThe students should NOT give their own opinion on Prince; they explain HOW the author's opinion can be noticed.\n\nKEY POINTS OF THE TEXT (use them to judge the content; students do not need all of them):\n- The author's opinion: critical, sceptical, even dismissive/mocking of Prince's New Portraits – she sees it as unoriginal copying of strangers' photos without permission, for huge profit, artistically disappointing (\"I've never, ever been to a show and been so unmoved\", l. 147; \"the quality is awful\", l. 132). She concedes only that it adds to the debate (l. 154). She rarely says \"I think\" – her opinion becomes perceptible indirectly.\n- Structure: circular structure/frame – begins with \"Yeah, but is it art?\" (l. 1) and \"my kid could have done that\" (l. 6), ends with the one-line paragraph \"My kid could have done that.\" (l. 163) = punchline, answers the question with a mocking \"no\". The text moves from a seemingly balanced debate/report (appropriation, Prince's career, the people in the photos, Instagram, copyright law) to the author's personal visit to the gallery (ll. 125–153, first person, present tense) and her verdict. At the end: concession (\"We can't deny…\", \"easily answered: of course\", ll. 154–159) followed by refutation (\"And then you remember: yeah, but he's literally just taken screen shots\", l. 160). Very short paragraphs stand out (\"Hmm.\", \"¯\\_(ツ)_/¯\", \"Were these people not angry?…\", \"I got nothing.\").\n- Tone / language: irony and sarcasm (\"So it's fine, right?\" l. 80; \"an appropriation dream team\" l. 47 – ironic comparison with Jay-Z & Beyoncé, Scorsese/Nicholson/DiCaprio; \"Home to people who can afford to spend $100,000 on art, I guess\"; the Paris trouser-law argument ll. 92–93), understatement (\"quite a bit of commercial gain\", l. 124), colloquial language and parody of legal language (\"ain't nobody gonna steal this. We got your back.\", ll. 112–113; \"it's, like, fair\"; \"wait, what?\"; \"what, this crap?\"; \"Sure, sure, I say.\" l. 146; \"I got nothing.\" l. 150), rhetorical questions (\"Were these people not angry? Like, really angry?\" l. 66; \"You just took people's photographs without their permission…?\" ll. 58–59; \"It's not illegal (is it?)\" l. 92), direct address (\"I don't know about you, but…\", l. 123; \"your top\").\n- Word choice & images: loaded words with negative connotation (\"bizarre, esoteric, lewd\" ll. 35–36 – enumeration; \"awful\", \"blurry\", \"unremarkable\", \"banal\", \"irritating\", \"rubbish jokes\"), contrast between posh setting/high price (\"moneyed Mayfair\", l. 128) and poor quality; small concession \"Some, however, are witty, playful\" (ll. 136–137) makes her look fair; similes (\"like the guy on the train who refuses to stop making rubbish jokes, while simultaneously looking down your top\", ll. 151–152; \"like I'm looking through contact lenses clouded…\", l. 133); idiom \"better than a poke in the eye with a sharp stick\" (ll. 42–43); enumeration of doubted artworks (shark, unmade bed); emoticon ¯\\_(ツ)_/¯ (l. 98); \"Hmm.\" (l. 16); brackets as asides; anaphora/tricolon/fragments \"So unmoved. So underwhelmed. So what's-the-point?\" (ll. 147–148) – climax of disappointment; \"literally just\" belittles.\nLine references may be slightly off (±1 line is fine). Students may quote with (l. 47) or (ll. 147–148).\nIf a student uses a slightly different but defensible term for a device (e.g. \"sarcasm\" instead of \"irony\", \"comparison\" instead of \"simile\"), accept it.",
  "LEVEL": "Year 12/13 (Oberstufe, Leistungskurs – but a rather weak group with little experience in text analysis), German Gymnasium, CEFR level B2",
  "MAX_CHARS": 9000,
  "MAX_TOKENS": 4000,
  "STORY": "  1 | It’s a question as old as art itself: “Yeah, but is it art?” Type it into\n  2 | Google and get 1.26 billion results. It lends itself to book titles,\n  3 | television series and conversations between white walls, whetted by\n  4 | prosecco. It’s a question asked of a shark in formaldehyde; an unmade bed;\n  5 | a sleeping footballer; two humans meeting in silence across a table […].\n  6 | This question, the distant cousin of “my kid could have done that”, has\n  7 | quietly endured. The decibel levels rise, however, when it comes to\n  8 | appropriation. Appropriation is the practice of artists taking already\n  9 | existing objects and using them, with little alteration, in their own\n 10 | works. The objects could be functional, everyday objects, or elements of\n 11 | other art pieces; commercial advertising material, newspaper cuttings or\n 12 | street debris. Anything, really.\n 13 | It’s interesting, though, that some appropriation in art is seen as\n 14 | acceptable in the public consciousness, some not. Warhol: of course.\n 15 | Sampling at the birth of hip-hop – well, sure. Found object art like\n 16 | Duchamp’s Fountain? Hmm.\n 17 | Richard Prince is a New York-based artist famous for appropriation. His\n 18 | work relies heavily on the work of others. Not all of his pieces or\n 19 | projects are appropriated, but his most famous pieces owe their existence\n 20 | to the technique. Take, for instance, Prince’s “rephotographing” of\n 21 | Marlboro cigarette advertisements, specifically those featuring the\n 22 | Marlboro Man (originally shot by Sam Abell). The series, entitled – and\n 23 | some might say, appropriately – Cowboys, began in the 1980s. A more recent\n 24 | piece from the series (2000) sold for more than $3m (£1.9m) at a 2014\n 25 | Sotheby’s auction.\n 26 | There’s a rather brilliant PDN interview, in 2008, with Abell, who speaks\n 27 | about Prince’s appropriation of his photographs. At the beginning of the\n 28 | interview, Abell states: “I’m not angry, of course”. He then speaks for\n 29 | three minutes, getting angrier and angrier. […]\n 30 | Now, Prince is back in the spotlight. His current exhibition – New\n 31 | Portraits – opened in June at the Gagosian gallery in London, having\n 32 | debuted in New York in 2014. The portraits, however, are not new to\n 33 | everyone – and certainly not new to their subjects. This is because\n 34 | Prince’s New Portraits series comprises entirely of the Instagram photos\n 35 | of others. The only element of alteration comes in the form of bizarre,\n 36 | esoteric, lewd, emoji-annotated comments made beneath the pictures by\n 37 | Prince.\n 38 | Prince’s pieces sold for up to $100,000 (£63,700) at New York’s Frieze art\n 39 | fair, according to CNN. This might not sound a lot, given the prices\n 40 | fetched for other artists’ works at the Sotheby’s and Christie’s auctions\n 41 | in London this month – including $32.1m (£20.9m) for a Warhol painting of\n 42 | a $1 bill – but it is what mothers around the world would call “better\n 43 | than a poke in the eye with a sharp stick”.\n 44 | As collaborations go, if Jay-Z and Beyonce duetting represents a bringing\n 45 | together of the best of hip-hop and R&B, and Scorsese, Nicholson and\n 46 | DiCaprio a filmmaking supergroup, then Richard Prince and the internet are\n 47 | an appropriation dream team. So it is that one of the oldest questions\n 48 | (“but is it art?”) collides with one of the most pressing, current global\n 49 | debates: that of online privacy and ownership in the digital age.\n 50 | ‘Did you need permission?’\n 51 | […] [T]he subjects of New Portraits are not members of Prince’s family,\n 52 | nor are they his friends. For the most part, the people whose images he\n 53 | has appropriated are strangers: cool, creative 20-somethings, artfully or\n 54 | sexually posed (the majority of them women), with the odd celebrity\n 55 | addition (again, most of them women – Kate Moss, Sky Ferreira, Pamela\n 56 | Anderson, Taylor Swift, Lara Stone).\n 57 | Thus, quite apart from the debate around authenticity and process (yeah,\n 58 | but is it art?), is the query: wait, what? You just took people’s\n 59 | photographs without their permission, blew them up, exhibited them and\n 60 | then made a lot of money? Almost all of the people I spoke to whose\n 61 | pictures Prince had used had not been contacted by the artist – either to\n 62 | notify them of his intentions, or to ask them for permission. The first\n 63 | they heard about it was when friends got in touch having seen the\n 64 | pictures, or when other Instagram users began to tag them in photos they\n 65 | had taken at his exhibition. […]\n 66 | Were these people not angry? Like, really angry?\n 67 | Jan Gatewood is honest about the fact he sees Prince using his picture as\n 68 | a positive because it means more exposure for him – the California-based\n 69 | 21-year-old works in the 424 apparel store, but he also paints, skates and\n 70 | makes music. But he does add that a small part of him thinks the whole\n 71 | thing is “ridiculous”.\n 72 | Sita Abellan, who is 22 and from the south of Spain, has just moved to\n 73 | Tokyo to further a modelling and DJ-ing career. Abellan had heard of\n 74 | Prince before, and was familiar with his work. “He’s a really cool artist,\n 75 | I like him very much”, she writes. “I feel special that an artist like him\n 76 | used my picture to make his project. But I can understand that people feel\n 77 | upset if he did not ask for permission”. It’s a view echoed by Karley\n 78 | Sciortino, a sex columnist for Vogue, who has previously called her\n 79 | inclusion in the exhibition “an honour”.\n 80 | So it’s fine, right? As Prince would have it – his apparent artistic\n 81 | raison d’etre – “what’s yours is mine.”\n 82 | That could also work as the motto of the internet. When we talk about the\n 83 | internet, we talk about sharing. Sharing our photographs, our thoughts,\n 84 | links to articles we find interesting, games we enjoy playing. And the\n 85 | internet is as much about sharing others’ content as it is our own. Much\n 86 | of what we mean by the internet is about appropriation, recontextualising\n 87 | and simply copying. Round and round we go. Retweeting, regramming,\n 88 | reblogging, re-everything. In particular, Tumblr and Pinterest are sites\n 89 | specifically geared towards the sharing and collating of found content.\n 90 | […]\n 91 | Why shouldn’t Prince be allowed to do what all of us do, all day, every\n 92 | day? It’s not illegal (is it?), and anyway, women have been wearing\n 93 | trousers in Paris for decades, which was against the law until 2013,\n 94 | right? There might as well not be a law. This is the way things are.\n 95 | What’s yours is mine. There’s only one real answer at the moment to the\n 96 | question of whether Prince’s New Portraits violates copyright law or\n 97 | rights of publicity, and it’s this:\n 98 | ¯\\_(ツ)_/¯\n 99 | Until an action is brought against the artist, all we can do is speculate.\n100 | I contacted Instagram, which is owned by Facebook, to make sure its users\n101 | retained ownership of the photographs they upload. The answer:\n102 | “People on Instagram own their photos. On Instagram, if someone feels that\n103 | their copyright has been violated, they can report it to us and we will\n104 | take appropriate action. Off Instagram, content owners can enforce their\n105 | legal rights.” […]\n106 | And, of course, that’s a whole other issue. Different countries have\n107 | different copyright laws, and internet traffic passes through many servers\n108 | in different countries. In the case of US copyright law, Prince would\n109 | probably be fighting to defend his work using something called the fair\n110 | use doctrine under Section 107 of the 1976 Copyright Act […].\n111 | Section 107 seems to allow for appropriation. In layman’s terms, while\n112 | Section 106 of the Copyright Act is all: this is your work, ain’t nobody\n113 | gonna steal this. We got your back. Section 107 is a bit like: no, wait,\n114 | this guy maybe can, if he can prove that it’s, like, fair for him to do\n115 | so.\n116 | Prince could argue under fair use that his work is not derivative because\n117 | it is “transformative”. […] He might also say that he has changed the very\n118 | nature of the original photographs by re-contextualising them and framing\n119 | them in an artistic, analogue setting and fuelling debate. Of course,\n120 | copyright law was basically invented so that people could protect their\n121 | ability to make money from their original creations. So it follows that\n122 | one of the most important four tenets of US copyright law is the element\n123 | of commercial gain. I don’t know about you, but I would regard $100,000\n124 | per image (£64,000) as quite a bit of commercial gain. […]\n125 | The London offering is smaller than Prince’s 2014 New York showing, which\n126 | featured 37 portraits. This is just as well, as the room is tiny. The New\n127 | Portraits exhibition is held in the Davies Street space, around the corner\n128 | from Claridge’s hotel, in moneyed Mayfair. Home to people who can afford\n129 | to spend $100,000 on art, I guess.\n130 | The portraits are ink-jet printed and reproduced on six-foot canvases. I\n131 | suppose I should have expected this – iPhone screenshots blown up to such\n132 | a size – but the quality is awful. The text of the comments in particular\n133 | is so blurry it feels like I’m looking through contact lenses clouded by\n134 | having slept in them.\n135 | Most of the subjects’ portraits are unremarkable, but then, why wouldn’t\n136 | they be? They were never intended for a high-end gallery show. Some,\n137 | however, are witty, playful. Others banal […].\n138 | I ask the security guard whether he likes the exhibition. He gives me a\n139 | look which manages to combine: a) what, this crap? b) utter indifference\n140 | c) concern for his job. At this point, given that I’m the only person in\n141 | the gallery, a young man wearing Buddy Holly glasses, a member of staff,\n142 | asks if he can help. He’s more enthusiastic about New Portraits. He may be\n143 | professionally obliged to be – Larry Gagosian has a longstanding\n144 | relationship with Prince and represents him – but he also seems genuine.\n145 | He talks about what it all means: appropriation, age of internet etc.\n146 | Sure, sure, I say.\n147 | But I can’t help thinking that I’ve never, ever been to a show and been so\n148 | unmoved. So underwhelmed. So what’s-the-point? And this is coming from […]\n149 | someone who actually thinks Koons can be quite beautiful.\n150 | I got nothing. The pictures themselves are not particularly interesting\n151 | and Prince’s commentary is just irritating, like the guy on the train who\n152 | refuses to stop making rubbish jokes, while simultaneously looking down\n153 | your top. […]\n154 | And to the question: yeah, but is it art? We can’t deny that Prince has\n155 | added to the debate around online privacy, appropriation and internet\n156 | freedom. He’s asking us to explore ourselves, and our choices and the way\n157 | we present to society. That’s part of what art should do, right? One wants\n158 | to say the question of whether Prince’s New Portraits is art is easily\n159 | answered: of course.\n160 | And then you remember: yeah, but he’s literally just taken screen shots of\n161 | photos of 20-year-olds in pools and added random comments alongside the\n162 | wink emoji.\n163 | My kid could have done that.",
  "TASKS": {
   "intro": {
    "title": "Introduction (lead-in + thesis)",
    "instructions": "Practice step: students write ONLY the introduction of their analysis (2–3 sentences): a short lead-in to the topic and a clear thesis that states the author's opinion AND how it becomes perceptible (language and structure). Title, author and text type are NOT required. Judge only the introduction – do not ask for main-part paragraphs, quotes or devices.",
    "criteria": [
     {
      "id": "leadin",
      "label": "Lead-in",
      "check": "One or two sentences that lead into the topic (e.g. sharing photos online, artists using other people's pictures, the question what art is). Green: short and fitting. Yellow: missing, too long or already retells details of the text. Red: no lead-in AND no thesis."
     },
     {
      "id": "thesis",
      "label": "Clear thesis",
      "check": "One precise sentence that states (1) the author's opinion (critical / sceptical / dismissive / mocking towards Prince's New Portraits) and (2) how it becomes perceptible (e.g. irony, colloquial language, structure leading to her verdict). Green: both parts, correct. Yellow: only the opinion OR only the means, or vague. Red: missing or wrong (e.g. 'she likes Prince', or only the topic)."
     },
     {
      "id": "register",
      "label": "Analytical style",
      "check": "Formal register in the simple present, no personal opinion about Prince ('I think'), no contractions. Green: formal and objective. Yellow: small slips. Red: personal comment or very informal."
     }
    ]
   },
   "paragraph": {
    "title": "One main-part paragraph (PEEL)",
    "instructions": "Practice step: students write ONE main-part paragraph (about 4–6 sentences) about ONE linguistic or structural feature that makes the author's opinion perceptible, using PEEL: Point (name the device/feature), Evidence (short quote with line number), Explanation (effect on the reader), Link (connection to her opinion). Judge only this one paragraph – do not ask for an introduction, a thesis or more paragraphs.",
    "criteria": [
     {
      "id": "point",
      "label": "P – Point",
      "check": "The paragraph starts by naming a device or structural feature correctly (e.g. irony, rhetorical question, colloquial language, simile, circular structure). Green: clear and correct term. Yellow: vague or slightly wrong term. Red: no point / only retelling."
     },
     {
      "id": "evidence",
      "label": "E – Evidence",
      "check": "A short quote in quotation marks with a line number like (l. 47) or (ll. 147–148); check against the numbered text, ±1 line is fine. Green: correct quote with line number. Yellow: quote without or with wrong line number, or very long quote. Red: no quote."
     },
     {
      "id": "explanation",
      "label": "E – Explanation (effect)",
      "check": "Explains the effect on the reader ('This makes the reader…', 'Prince looks ridiculous…'). Green: clear, plausible effect. Yellow: effect only hinted or very general ('this is important'). Red: no effect explained."
     },
     {
      "id": "link",
      "label": "L – Link to her opinion",
      "check": "Connects the device to the author's (critical/dismissive) opinion and how it becomes perceptible. Green: clear link. Yellow: weak link. Red: no link."
     },
     {
      "id": "register",
      "label": "Analytical style",
      "check": "Formal register in the simple present, analysis vocabulary, no personal opinion about Prince, no contractions. Green: formal and objective. Yellow: small slips. Red: personal comment or very informal."
     }
    ]
   },
   "analysis": {
    "title": "Analysis: how the author's opinion becomes perceptible",
    "instructions": "Explain the way in which the author's opinion becomes perceptible to the reader. Refer to the language and structure used in the text. (Students write an analysis of about 250–400 words: short lead-in + thesis, then main-part paragraphs with PEEL – Point, Evidence with line numbers, Explanation of the effect, Link to her opinion. No conclusion required.)",
    "grading": true,
    "criteria": [
     {
      "id": "leadin",
      "weight": 1,
      "label": "Lead-in",
      "check": "A short lead-in (one or two sentences) that introduces the topic. Title, author and text type are NOT required. Green: a short, fitting lead-in. Yellow: missing, very long or retells the text. Red: the text starts directly with details without any introduction AND has no thesis."
     },
     {
      "id": "thesis",
      "weight": 2,
      "label": "Clear thesis",
      "check": "A clear thesis early in the text that states the author's opinion (critical / sceptical / dismissive / mocking) AND how it becomes perceptible (language and structure). Green: both, precise and correct. Yellow: vague or only one part. Red: missing or wrong (e.g. 'she admires Prince', or only the topic)."
     },
     {
      "id": "structure",
      "weight": 2,
      "label": "Structure",
      "check": "Explains how the STRUCTURE makes her opinion perceptible: circular structure ('is it art?' … 'My kid could have done that.'), from seemingly balanced debate to personal gallery visit and verdict, concession and refutation at the end, punchline, short paragraphs. Green: at least one structural feature analysed with its effect. Yellow: only mentioned briefly or partly wrong. Red: structure not mentioned at all."
     },
     {
      "id": "language",
      "weight": 2,
      "label": "Language",
      "check": "Names and correctly identifies linguistic means (e.g. irony/sarcasm, understatement, colloquial language/parody, rhetorical questions, direct address, loaded words/connotation, contrast, similes, idiom, enumeration, emoticon/brackets, anaphora/short sentences). Green: at least four correct. Yellow: two or three, or some are wrong. Red: one or none."
     },
     {
      "id": "function",
      "weight": 2,
      "label": "Effect & link to her opinion",
      "check": "Explains the effect of each device on the reader and links it to how her opinion becomes perceptible ('This makes Prince look ridiculous…', 'In this way, her dismissive view…'), instead of only listing devices. Green: consistently explained and linked. Yellow: sometimes explained, sometimes only listed. Red: only a list of devices / a summary of the content."
     },
     {
      "id": "evidence",
      "weight": 1,
      "label": "Quotes with line numbers",
      "check": "Evidence: short quotes in quotation marks, correctly integrated, with line numbers like (l. 47) or (ll. 147–148). Check against the numbered text; ±1 line is fine. Green: at least three correct quotes with line numbers. Yellow: quotes without line numbers, wrong line numbers or very long quotes. Red: no quotes."
     },
     {
      "id": "analysis",
      "weight": 1,
      "label": "Analysis, not summary",
      "check": "Objective analysis in the simple present; no retelling of the content and no personal opinion about Prince or appropriation ('I think he is a thief'). Green: clearly analytical. Yellow: some retelling or one personal comment. Red: mainly a summary or a personal comment."
     },
     {
      "id": "paragraphs",
      "weight": 1,
      "label": "Paragraphs & linking",
      "check": "Clear paragraphs (introduction and several main-part paragraphs, one aspect each) and linking words (first of all, furthermore, in addition, apart from that, as a result …). Green: clear paragraphs and good linking. Yellow: paragraphs unclear or few linking words. Red: one block of text without structure."
     },
     {
      "id": "register",
      "weight": 1,
      "label": "Style & analysis vocabulary",
      "check": "Formal register (no contractions like don't/it's outside quotes, no slang) and analysis vocabulary (the author uses/employs …, this creates an ironic tone, mocks, belittles, the reader …). Quotes from the text may of course be colloquial. Green: formal and precise. Yellow: some contractions or informal words, little analysis vocabulary. Red: very informal."
     }
    ]
   }
  },
  "TEXT_LABEL": "THE ARTICLE"
 }
};

return { doGet: doGet, doPost: doPost, setup: setup_, testKI: testKI };
})();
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
