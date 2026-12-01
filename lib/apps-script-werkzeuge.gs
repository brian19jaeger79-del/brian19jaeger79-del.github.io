/**
 * Herr Jaegers Lernwelt – Apps Script für die Unterrichts-Werkzeuge
 * (KI-Feedback-Werkstatt, Exit Ticket, Peer-Feedback, Word Fighters, Short Story Lab, Ideen-Board)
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
 * Ideen-Board: Dateien (PDF, Word, Videos, Sprachaufnahmen …) landen im Drive-Ordner „Lerngalaxie – Ideen-Board Uploads“.
 *   WICHTIG, EINMALIG: oben in der Funktionsauswahl „driveEinrichten“ wählen → „Ausführen“ → „Berechtigungen prüfen“
 *   → dein Konto → „Erweitert“ → „Zu … wechseln (unsicher)“ → „Zulassen“. Erst danach dürfen Dateien hochgeladen werden.
 */

var MODEL = "claude-sonnet-5-5";       // gutes Feedback + gute Handschrift-Erkennung
var MAX_IMAGES = 4;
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
    if (a === "ping") return out_({ ok: true });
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
  for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code) return { row: i + 1, kind: r.v[i][1], secret: String(r.v[i][2]), config: JSON.parse(r.v[i][3] || "{}") };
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
function publicConfig_(c) { var o = {}; for (var k in c) if (k !== "teacherNotes") o[k] = c[k]; return o; }

function submit_(b) {
  var code = clean_(b.code, 10).toUpperCase(), s = findSession_(code);
  if (!s) return { ok: false, error: "Code nicht gefunden" };
  if (s.config.closed) return { ok: false, error: "Diese Sitzung ist beendet." };
  var teacher = b.secret && b.secret === s.secret, board = s.kind === "board";
  if (board && !teacher && s.config.locked) return { ok: false, error: "Die Pinnwand ist gerade gesperrt." };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = rows_("entries"), id = clean_(b.id, 60) || Utilities.getUuid(), data = JSON.stringify(b.data || {});
    if (data.length > 49000) return { ok: false, error: "Zu groß (Bild bitte kleiner)." };
    for (var i = 1; i < r.v.length; i++) if (String(r.v[i][0]) === code && String(r.v[i][1]) === id) {
      if (board) { var old = {}; try { old = JSON.parse(r.v[i][3] || "{}"); } catch (e) {}
        if (!teacher && old.tok && old.tok !== (b.data || {}).tok) return { ok: false, error: "Nur eigene Karten bearbeiten." };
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
function claude_(system, content, maxTokens) {
  var key = PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY fehlt in den Script-Eigenschaften");
  var res = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
    payload: JSON.stringify({ model: MODEL, max_tokens: maxTokens || 3000, system: system, messages: [{ role: "user", content: content }] })
  });
  var j = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error((j.error && j.error.message) || ("KI-Fehler " + res.getResponseCode()));
  return j.content.map(function (c) { return c.text || ""; }).join("");
}
function json_(t) { var a = t.indexOf("{"), z = t.lastIndexOf("}"); return JSON.parse(t.slice(a, z + 1)); }
function images_(list) {
  return (list || []).slice(0, MAX_IMAGES).map(function (d) {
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

function transcribe_(b) {
  allowed_(b);
  var imgs = images_(b.images); if (!imgs.length) return { ok: false, error: "Kein Foto" };
  var sys = "You transcribe handwritten student texts (mostly English, written by German learners) exactly as written. " +
    "Keep every spelling and grammar mistake – do NOT correct anything. Keep paragraph breaks. " +
    "If a word is unreadable write [?]. Ignore crossed-out words. If there are several pages, join them in order. " +
    'Answer only with JSON: {"text":"...","unreadable":<number of [?]>}';
  var c = imgs.concat([{ type: "text", text: "Transcribe this handwritten text." }]);
  var j = json_(claude_(sys, c, 4000));
  return { ok: true, text: String(j.text || ""), unreadable: Number(j.unreadable || 0) };
}

function feedback_(b) {
  var s = allowed_(b), cfg = s.config, text = String(b.text || "").slice(0, 20000);
  if (text.split(/\s+/).filter(String).length < 15) return { ok: false, error: "Der Text ist zu kurz für eine Rückmeldung." };
  var crit = (cfg.criteria || []).map(function (c, i) { return (i + 1) + ". " + c; }).join("\n");
  var lang = cfg.fbLang === "de" ? "German (address the student with 'du')" : "simple, clear English (address the student as 'you')";
  var sys =
    "You are an experienced, warm and honest English teacher at a German vocational school (Berufskolleg, NRW). " +
    "You give formative feedback on a student's text. Be encouraging but precise; never invent mistakes; quote the student's own words when you point something out. " +
    "Do NOT rewrite the whole text for the student. Give at most two short example sentences as models.\n\n" +
    "ASSIGNMENT: " + (cfg.title || "") + "\nTASK: " + (cfg.task || "-") + "\nTEXT TYPE: " + (cfg.type || "free text") +
    "\nLEVEL: " + (cfg.level || "B1/B2") + "\nTARGET LENGTH: " + (cfg.words || "not specified") +
    "\nCRITERIA (assess each one):\n" + (crit || "1. Task fulfilment\n2. Structure\n3. Language") +
    (cfg.teacherNotes ? "\nTEACHER'S EXTRA NOTES (follow them): " + cfg.teacherNotes : "") +
    "\n\nWrite all comments in " + lang + ". Error corrections (wrong → right) always in English, with a very short rule label." +
    "\nList at most 12 language errors, the most important first. Status per criterion: green = done well, yellow = partly, red = missing or weak." +
    "\nAlso estimate a German grade for the teacher only (Oberstufe: Notenpunkte 0–15; otherwise Note 1–6) – this is a rough orientation." +
    '\nAnswer ONLY with JSON in exactly this shape:\n{"summary":"2 sentences overall impression","criteria":[{"label":"...","status":"green|yellow|red","comment":"1–2 sentences with a quote"}],' +
    '"strengths":["..."],"next_steps":["concrete step 1","step 2","step 3"],"errors":[{"wrong":"...","right":"...","rule":"..."}],' +
    '"model_sentence":"one improved model sentence based on the student\'s text","language_level":"e.g. B1+","grade":{"scale":"NP|Note","value":"...","reason":"1 sentence"}}';
  var j = json_(claude_(sys, [{ type: "text", text: "STUDENT TEXT:\n\n" + text }], 3500));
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
  boardTeacher_(b);
  var n = Math.max(3, Math.min(24, Number(b.n) || 10)), lay = String(b.layout || "cols"), lang = b.lang === "de" ? "German" : "English";
  var sys = "PINBOARD_GEN. You create starter content for a classroom pinboard (like Padlet) for a teacher at a German vocational school (Berufskolleg). " +
    "Write card content in " + lang + " (simple, clear, fitting for students aged 16–20, level B1/B2 if English). Each card: a short title (max 8 words) and 1–3 sentences of text. " +
    "Group the cards into 2–5 meaningful groups (group names max 3 words, same language)." +
    (lay === "time" ? " Order the cards chronologically / as steps; start each title with the date, year or step number." : "") +
    (lay === "map" ? " Every card is about a real place: add its latitude and longitude (decimal degrees)." : "") +
    ' Answer ONLY with JSON: {"groups":["..."],"cards":[{"group":"...","title":"...","text":"..."' + (lay === "map" ? ',"lat":0,"lon":0' : "") + '}]}';
  var j = json_(claude_(sys, [{ type: "text", text: "Topic / task: " + String(b.prompt || "").slice(0, 1500) + "\nNumber of cards: " + n }], 4000));
  return { ok: true, groups: j.groups || [], cards: (j.cards || []).slice(0, n) };
}
function langcheck_(b) {
  var s = findSession_(clean_(b.code, 10).toUpperCase());
  if (!s || s.kind !== "board") return { ok: false, error: "Kein Zugriff" };
  var teacher = b.secret && b.secret === s.secret;
  if (!teacher && s.config.check === false) return { ok: false, error: "Der Sprachcheck ist ausgeschaltet." };
  var text = String(b.text || "").slice(0, 2000);
  if (text.replace(/\s/g, "").length < 3) return { ok: false, error: "Zu wenig Text." };
  var sys = "LANGCHECK. You are a friendly English teacher checking a short text a German student (16–20) wrote on a class pinboard. " +
    "The text is usually English; if it is German, check German instead. Find real spelling, grammar and word-choice mistakes only – never invent mistakes, ignore style preferences. " +
    "Each error: the exact wrong words as they appear in the text (copy them exactly), the correction, and a very short rule in German (max 6 words). Max 10 errors. " +
    'Also one short encouraging tip in German (max 15 words). Answer ONLY with JSON: {"errors":[{"wrong":"...","right":"...","rule":"..."}],"tip":"..."}';
  var j = json_(claude_(sys, [{ type: "text", text: text }], 1500));
  return { ok: true, errors: j.errors || [], tip: String(j.tip || "") };
}
function bulk_(b) {
  boardTeacher_(b);
  var code = clean_(b.code, 10).toUpperCase(), list = (b.entries || []).slice(0, 80), rows = [], now = new Date();
  list.forEach(function (e) { var d = JSON.stringify(e.data || {}); if (d.length <= 49000) rows.push([code, clean_(e.id, 60) || Utilities.getUuid(), clean_(e.name, 80), d, now]); });
  if (!rows.length) return { ok: true, n: 0 };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var sh = sh_("entries"); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows); } finally { lock.releaseLock(); }
  bust_(code);
  return { ok: true, n: rows.length };
}
