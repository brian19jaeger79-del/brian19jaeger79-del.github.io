// HERR JAEGERS ESCAPE ROOMS – ein Google Apps Script für ALLE Räume (Teams, Punkte, Live-Ranking, Lehreransicht,
// KI-Rückmeldung auf Schülertexte und Handschrift-Erkennung).
// Gleiches Protokoll wie netlify/functions/api.mjs:
//   GET  <web-app-url>?room=<kürzel>&action=teams|config|skip|status|photo
//   POST <web-app-url>?room=<kürzel>   {action:"save"|"photo"|"reset"|"delete"|"pause"|"shot"|"brk"|"settings", …}
// Daten liegen in einer Google-Tabelle in deinem Drive („Escape Rooms – Daten“), ein Tabellenblatt pro Raum.
//
// EINRICHTEN (einmalig):
//   1. script.google.com → Neues Projekt → diesen Code einfügen → speichern
//   2. Oben die Funktion „setup“ auswählen → Ausführen → Zugriff erlauben
//   3. Bereitstellen → Neue Bereitstellung → Typ „Web-App“ → Ausführen als: Ich · Zugriff: Jeder → Bereitstellen
//   4. Die Web-App-URL (endet auf /exec) an Claude schicken.
//   Für die KI-Rückmeldung: Projekteinstellungen → Script-Eigenschaften → ANTHROPIC_API_KEY = dein Schlüssel.
//   Nach jeder Code-Änderung: Bereitstellen → Bereitstellungen verwalten → ✏️ → Version: Neue Version → Bereitstellen.

const TEACHER_PIN = "demo";   // Start-Passwort der Lehreransicht (in der Lehreransicht unter „Einstellungen“ änderbar)
const SKIP_CODE = "DEMO";      // Start-Lehrercode (Raum überspringen)
// Räume mit eigenem Start-Passwort / Lehrercode (alle anderen nutzen die beiden Werte oben)
const DEFAULTS = { dragon: { pin: "demo", skip: "DEMO" }, gtg: { pin: "demo", skip: "DEMO" } };
const HEAD = ["teamId","team","members","room","roomTitle","stage","points","hints","wrongs","solved","bonus",
              "startedAt","finishedAt","onTime","message","updatedAt","round","pausedAt","photo"];
const CHUNK = 45000, COLS = 6;  // eine Zeile = Schlüssel + bis zu 5 Zellen à 45 000 Zeichen

// ---------- Hilfsfunktionen ----------
function setup() { sheet_("default"); Logger.log("Fertig. Jetzt: Bereitstellen → Neue Bereitstellung → Web-App."); }

function book_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty("SHEET_ID");
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create("Escape Rooms – Daten (nicht löschen)");
  p.setProperty("SHEET_ID", ss.getId());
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

function feedback_(d) {
  const room = AI_ROOMS[String(d.room || "")], task = room && room.TASKS[String(d.task || "")];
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
// Lehrer-Passwort (Start: "shodan") und Kontrollraum-Name werden in der Seite geändert.
// =====================================================================================
const TSST_KEY = "kestrel";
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
  if (a === "settings") return out_(st.getJSON("settings") || { name: "", pwHash: tsstHash_("demo") });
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
  if (d.action === "reset") {
    if (String(d.pin || "").toLowerCase() !== TSST_KEY) return { ok: false };
    st.remove(st.keys("team/")); st.setJSON("paused", {}); return { ok: true };
  }
  if (d.action === "pause") {
    if (String(d.key || "").toLowerCase() !== TSST_KEY) return { ok: false };
    const m = st.getJSON("paused") || {};
    if (d.on) m[String(d.teamId)] = Date.now(); else delete m[String(d.teamId)];
    st.setJSON("paused", m); return { ok: true };
  }
  if (d.action === "settings") {
    const cur = st.getJSON("settings");
    const curHash = cur && cur.pwHash ? cur.pwHash : tsstHash_("demo");
    if (d.oldHash !== curHash) return { ok: false, error: "password" };
    if (!/^[0-9a-f]{16}$/.test(String(d.pwHash))) return { ok: false, error: "hash" };
    st.setJSON("settings", { name: String(d.name || "").slice(0, 60), pwHash: d.pwHash, skip: String(d.skip || "").slice(0, 80) });
    return { ok: true };
  }
  return { ok: false };
}

// ---------- Texte und Bewertungsraster der KI-Räume (automatisch erzeugt aus netlify/lib/*-feedback.mjs) ----------
const AI_ROOMS = {
 "pattern": {"CONTEXT": "The students write a picture analysis. The task is: \"Analyse Kehinde Wiley's painting 'Three Girls in a Wood' (2018) with reference to William Morris.\"\nThey have the painting in front of them on a printed worksheet. The museum guide (numbered text below) gives the background about William Morris and Kehinde Wiley.\n\nTHE PAINTING (use this description to check visual details; students do not need all of them):\n- Kehinde Wiley, \"Three Girls in a Wood\", 2018, oil on linen, about 2.7 x 3.7 metres (larger than life). He took title and arrangement from a painting by the German Expressionist Otto Mueller (around 1920).\n- Three young Black women in everyday clothes sit close together on a red cloth.\n- Left: black top, patterned leggings, arms resting on her knees, faces and looks at the viewer.\n- Middle: short peach-coloured top, purple trousers, seen from behind, her head turned in profile to the right.\n- Right: light T-shirt, blue trousers.\n- Their faces are serious, calm and self-confident; they do not smile. They look in different directions.\n- Background: a flat, decorative floral pattern in pink and green, reminiscent of William Morris' wallpapers. There is no real wood and no perspective. Some flowers and stems grow in front of the women and wind around their bodies.\nSmall differences in naming colours (pink/salmon/peach, purple/violet, red/dark red blanket) are never mistakes. Details that are clearly not in the picture (a man, trees, a house, animals, smiling faces) are wrong facts.\n\nKEY IDEAS (accept every plausible interpretation that is based on details; students do not need all of them):\n- Ordinary Black women are shown with the dignity, size and presence that used to be reserved for nobles and heroes in Western museums; Wiley questions who deserves a place in the museum.\n- The pattern refers to Morris: beauty and art for everybody, unity of head and hand, equality, nature; and to the contradiction that only the rich could afford his goods, and that \"good taste\" was said to belong to white Europeans.\n- Flowers in front of the figures connect people and background, past and present, different cultures; they can also be read as something that threatens to cover or hold the women. Both readings are fine.\n- The women keep their own clothes: they are not disguised, their identity counts.\n- Turned back / different directions of looking: independence, they do not pose for the viewer.\n\nRULES FOR THIS TASK\n- Evidence in a picture analysis means concrete VISUAL DETAILS. Quotes from the museum guide are welcome, but not necessary. Never criticise missing line numbers for visual details.\n- Title, artist, year and technique are NOT required in the introduction. The text starts directly with the thesis. Never ask for them.\n- Students must not use \"I\", \"we\", \"our\" or \"you\"; good alternatives are \"the viewer\", \"people\".\n- \"Black\" with a capital B is correct. \"Three Girls in a Wood\" and names are never mistakes.", "TEXT_LABEL": "THE MUSEUM GUIDE", "LEVEL": "Year 13 (Oberstufe, Leistungskurs Gestaltungstechnik), German Gymnasium, CEFR level B2–C1", "MAX_CHARS": 9000, "MAX_TOKENS": 4000, "STORY": " 1 | In the middle of the nineteenth century, British factories were able\n 2 | to produce more goods than ever before. Machines printed wallpaper by\n 3 | the mile and pressed ornaments onto cheap furniture. For many\n 4 | customers, this was progress. William Morris, who was born in 1834,\n 5 | was appalled. To him, shoddy goods were not only ugly. They also\n 6 | showed that the people who had made them were treated like parts of a\n 7 | machine.\n 8 | Morris and his friends looked back to the Middle Ages, when the\n 9 | members of a guild designed an object and then made it with their own\n10 | hands. If head and hand worked together again, he argued, the quality\n11 | of the design would improve. Better work would make better and happier\n12 | people, and happier people would build a better society. A wallpaper\n13 | was therefore never just a wallpaper.\n14 | When Morris moved into the Red House, which his friend Philip Webb had\n15 | designed for him, he decided to furnish it himself. The result was a\n16 | company, founded in 1861, that sold furniture, stained glass, textiles\n17 | and wallpaper. From 1875, he ran it alone as Morris & Co. The first\n18 | wallpaper he designed was Trellis (1862): roses climb up a wooden\n19 | frame, and birds, which were added by Webb, sit between the branches.\n20 | There was a catch, however. The wallpapers were printed by hand with\n21 | carved wooden blocks, one colour after the other, and a single set\n22 | could take weeks. Such goods were expensive. In the end, the man who\n23 | wanted beautiful things for everyone sold most of them to the rich.\n24 | In his novel News from Nowhere (1890), Morris imagined a society in\n25 | which he had won. The narrator, William Guest, wakes up in the London\n26 | of the future. The smoking factories have gone, the water of the\n27 | Thames is clear, and a splendid stone bridge crosses the river. When\n28 | he wants to pay the waterman for a trip, the young man only looks\n29 | puzzled. Nobody uses money here. People work because they enjoy it and\n30 | because their neighbours need it.\n31 | More than a hundred years later, plants in the style of Morris grow\n32 | through the portraits of the American painter Kehinde Wiley, who was\n33 | born in Los Angeles in 1977. Wiley invites people he meets in the\n34 | street, many of them Black, to pose like the kings, nobles and heroes\n35 | in famous museums. They keep their own clothes: T-shirts, trainers,\n36 | jeans.\n37 | For Three Girls in a Wood (2018), three women from St Louis sat down\n38 | in the pose of a picture by the German painter Otto Mueller. Mueller\n39 | had painted nameless nudes among trees. Wiley shows three individuals\n40 | who look relaxed and self-confident. Behind them there is no real wood\n41 | but a wall of pink and green flowers. Some of these flowers leave the\n42 | background and wind around the women.\n43 | There are several ways to explain these patterns. They remind viewers\n44 | of a time when good taste was said to belong to white Europeans. They\n45 | connect people who used to be kept apart. And they ask the same\n46 | question that Morris asked: Who has the right to live with beauty?\n47 | Today, a computer can design a new pattern in two seconds. LOOM, the\n48 | machine in the basement of this museum, has produced four million of\n49 | them. Not one has ever been signed.", "TASKS": {"intro": {"title": "Thesis", "instructions": "Practice step: the students write ONLY a thesis (one or two sentences) for their analysis: WHAT is the message of the painting and HOW is it created? Judge only the thesis. Do not ask for title, year or technique, for paragraphs, for quotes or for more details.", "criteria": [{"id": "what", "label": "Message (what?)", "check": "States what the painting says about people, art or society, e.g. ordinary Black women deserve a place in the museum, cultures and eras are connected, the idea of good taste is questioned. Green: a clear, plausible message. Yellow: vague (only the topic, e.g. \"it is about women and flowers\"). Red: missing, wrong or only a description."}, {"id": "how", "label": "Means (how?)", "check": "Names at least one concrete means which creates the message, e.g. the floral pattern in the style of William Morris, everyday clothes, pose, direction of looking, size, the arrangement taken from an older painting. Green: one or two concrete means linked to the message. Yellow: only general words such as \"colours and composition\". Red: no means at all."}, {"id": "register", "label": "Style", "check": "Simple present, formal and objective, no \"I / we / our / you\", no empty praise (\"masterpiece\", \"beautiful\"), no contractions. Green: all of it. Yellow: one slip. Red: personal opinion or very informal."}]}, "analysis": {"title": "Picture analysis", "grading": true, "instructions": "Analyse Kehinde Wiley's painting 'Three Girls in a Wood' (2018) with reference to William Morris. (Students write about 180–250 words: a thesis, two or three paragraphs that move from visual detail to connection to meaning, and one closing sentence.)", "criteria": [{"id": "thesis", "label": "Clear thesis", "check": "A thesis at the beginning that says what the message is and how it is created. Title, year and technique are not required. Green: precise. Yellow: vague, or only what or only how. Red: missing or wrong.", "weight": 2}, {"id": "details", "label": "Visual details", "check": "The points are supported by concrete visual details (position, clothes, look, colours, pattern, size) which are correct according to the description of the painting. Green: at least three concrete, correct details. Yellow: one or two details, or one wrong detail. Red: hardly any details or several wrong ones.", "weight": 2}, {"id": "morris", "label": "Reference to William Morris", "check": "Connects the painting with William Morris: his wallpapers and his ideas (e.g. beauty for everybody, equality, unity, nature, the problem that only the rich could buy his goods). Green: style AND idea, explained and correct according to the museum guide. Yellow: only \"the background looks like Morris\", or partly wrong. Red: no reference or clearly wrong facts.", "weight": 2}, {"id": "meaning", "label": "From detail to meaning", "check": "Details are interpreted (\"This suggests that …\", \"In this way, …\") and the effect on the viewer is explained. Green: every main detail is interpreted. Yellow: some details are only described. Red: pure description.", "weight": 2}, {"id": "structure", "label": "Paragraphs & closing sentence", "check": "Each paragraph has one main point, linking words are used, and the last sentence rounds off the text (e.g. how far the patterns bring cultures together). Green: all of it. Yellow: one part is missing. Red: one block without order.", "weight": 1}, {"id": "register", "label": "Analytical style", "check": "Simple present, formal and objective, varied verbs (suggests, underlines, echoes), no \"I / we / our / you\", no contractions, no empty praise. Green: consistent. Yellow: a few slips. Red: personal comment or very informal.", "weight": 1}]}}},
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
