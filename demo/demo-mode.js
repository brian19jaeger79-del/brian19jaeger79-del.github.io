/* ===================================================================================
   DEMO-MODUS der Lerngalaxie
   - Alle Anfragen an Google Apps Script werden HIER IM BROWSER beantwortet:
     Die echten Script-Quelltexte laufen in einer nachgebauten Mini-Umgebung,
     die Daten liegen nur im Browser des Besuchers (localStorage, Präfix "demo:").
   - Nichts erreicht die echten Ranglisten, Tabellen oder den KI-Schlüssel.
   - KI-Rückmeldungen sind Beispielantworten.
   =================================================================================== */
(function () {
  "use strict";
  if (window.__DEMO_MODE__) return;
  window.__DEMO_MODE__ = true;
  var BASE = "/demo";

  /* ---------- 1. localStorage abschotten (eigener Bereich "demo:") ---------- */
  try {
    var S = Storage.prototype, P = "demo:";
    var oGet = S.getItem, oSet = S.setItem, oRem = S.removeItem, oKey = S.key, oClr = S.clear;
    var own = function (st) { var a = []; for (var i = 0; i < st.length; i++) { var k = oKey.call(st, i); if (k && k.indexOf(P) === 0) a.push(k); } return a; };
    S.getItem = function (k) { return oGet.call(this, P + k); };
    S.setItem = function (k, v) { return oSet.call(this, P + k, v); };
    S.removeItem = function (k) { return oRem.call(this, P + k); };
    S.clear = function () { var st = this; own(st).forEach(function (k) { oRem.call(st, k); }); };
    S.key = function (i) { var k = own(this)[i]; return k == null ? null : k.slice(P.length); };
    window.__demoRaw = { get: function (k) { return oGet.call(localStorage, k); }, set: function (k, v) { oSet.call(localStorage, k, v); } };
  } catch (e) {}

  /* ---------- 2. Links, die aus dem Demo-Bereich herausführen würden, umbiegen ---------- */
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null; if (!a) return;
    var h = a.getAttribute("href") || "";
    if (/Lerngalaxie-Vorlage\.zip$/.test(h)) return;
    if (h.charAt(0) === "/" && h.charAt(1) !== "/" && h.indexOf(BASE + "/") !== 0 && h !== BASE) a.setAttribute("href", BASE + h);
    else if (/^https?:\/\/brian19jaeger79-del\.github\.io(\/|$)/.test(h) && h.indexOf("github.io" + BASE) < 0) a.setAttribute("href", h.replace("github.io", "github.io" + BASE));
  }, true);

  /* ---------- 3. Demo-Hinweis ---------- */
  function banner() {
    if (document.getElementById("demo-mode-badge")) return;
    var b = document.createElement("div"); b.id = "demo-mode-badge";
    b.innerHTML = "🧪 <b>Demo-Modus</b> · zum Ausprobieren – hier kann nichts kaputtgehen";
    b.title = "Alles, was du hier machst, bleibt nur in deinem Browser. Lehrer-Passwörter siehe Startseite.";
    b.style.cssText = "position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483647;background:#1d1b2fee;color:#fff;font:600 13px/1.3 system-ui,Segoe UI,Arial,sans-serif;padding:7px 14px;border-radius:99px;box-shadow:0 6px 20px #0005;pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis";
    (document.body || document.documentElement).appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banner); else banner();

  /* ---------- 4. SHA-256 (synchron, für Utilities.computeDigest) ---------- */
  function sha256Bytes(str) {
    var bytes = Array.from(new TextEncoder().encode(str));
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var l = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (var s = 56; s >= 0; s -= 8) bytes.push(s >= 32 ? Math.floor(l / Math.pow(2, s)) & 255 : (l >>> s) & 255);
    var w = new Array(64), r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var o = 0; o < bytes.length; o += 64) {
      for (var i = 0; i < 16; i++) w[i] = (bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3];
      for (i = 16; i < 64; i++) { var s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [H[0] + a | 0, H[1] + b | 0, H[2] + c | 0, H[3] + d | 0, H[4] + e | 0, H[5] + f | 0, H[6] + g | 0, H[7] + h | 0];
    }
    var out = []; H.forEach(function (x) { out.push(x >> 24, (x << 8) >> 24, (x << 16) >> 24, (x << 24) >> 24); });
    return out; // vorzeichenbehaftete Bytes wie in Apps Script
  }

  /* ---------- 5. Nachgebaute Apps-Script-Umgebung ---------- */
  function makeEnv(name) {
    var KEY = "demo-gs:" + name, st;
    try { st = JSON.parse(window.__demoRaw.get(KEY) || "null"); } catch (e) {}
    st = st || { props: {}, books: {}, n: 0 };
    st.props.ANTHROPIC_API_KEY = st.props.ANTHROPIC_API_KEY || "demo";
    var save = function () { try { window.__demoRaw.set(KEY, JSON.stringify(st)); } catch (e) {} };
    var clean = function (v) { return v instanceof Date ? v.toISOString() : (v === undefined || v === null ? "" : v); };

    function Sheet(book, nm) { this.b = book; this.n = nm; }
    Sheet.prototype = {
      rows: function () { return this.b.sheets[this.n]; },
      getName: function () { return this.n; },
      getLastRow: function () { var R = this.rows(), i = R.length; while (i > 0 && R[i - 1].every(function (c) { return c === "" || c == null; })) i--; return i; },
      getLastColumn: function () { return this.rows().reduce(function (m, r) { var j = r.length; while (j > 0 && (r[j - 1] === "" || r[j - 1] == null)) j--; return Math.max(m, j); }, 0); },
      getMaxRows: function () { return Math.max(1000, this.rows().length); },
      getRange: function (r, c, nr, nc) {
        if (typeof r === "string") { var m = r.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/); var col = function (s) { return s.split("").reduce(function (a, ch) { return a * 26 + ch.charCodeAt(0) - 64; }, 0); };
          r = +m[2]; c = col(m[1]); nr = m[4] ? +m[4] - r + 1 : 1; nc = m[3] ? col(m[3]) - c + 1 : 1; }
        return new Range(this, r, c, nr || 1, nc || 1);
      },
      getDataRange: function () { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); },
      appendRow: function (a) { this.rows().splice(this.getLastRow(), 0, a.map(clean)); return this; },
      deleteRow: function (i) { this.rows().splice(i - 1, 1); },
      deleteRows: function (i, n) { this.rows().splice(i - 1, n); },
      insertRowAfter: function (i) { this.rows().splice(i, 0, []); },
      clear: function () { this.b.sheets[this.n] = []; return this; }, clearContents: function () { return this.clear(); },
      setFrozenRows: function () { return this; }, setFrozenColumns: function () { return this; }, autoResizeColumns: function () { return this; },
      setColumnWidth: function () { return this; }, hideSheet: function () { return this; }, setName: function (x) { this.b.sheets[x] = this.rows(); delete this.b.sheets[this.n]; this.n = x; return this; }
    };
    function Range(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
    Range.prototype = {
      getValues: function () { var R = this.sh.rows(), out = []; for (var i = 0; i < this.nr; i++) { var row = R[this.r - 1 + i] || [], o = []; for (var j = 0; j < this.nc; j++) { var v = row[this.c - 1 + j]; o.push(v === undefined || v === null ? "" : v); } out.push(o); } return out; },
      getValue: function () { return this.getValues()[0][0]; },
      getDisplayValues: function () { return this.getValues().map(function (r) { return r.map(String); }); },
      setValues: function (vals) { var R = this.sh.rows(); for (var i = 0; i < vals.length; i++) { var ri = this.r - 1 + i; while (R.length <= ri) R.push([]); for (var j = 0; j < vals[i].length; j++) { var row = R[ri]; while (row.length < this.c - 1 + j) row.push(""); row[this.c - 1 + j] = clean(vals[i][j]); } } return this; },
      setValue: function (v) { return this.setValues([[v]]); },
      clearContent: function () { var e = []; for (var i = 0; i < this.nr; i++) { var o = []; for (var j = 0; j < this.nc; j++) o.push(""); e.push(o); } return this.setValues(e); },
      clear: function () { return this.clearContent(); },
      getRow: function () { return this.r; }, getColumn: function () { return this.c; }, getNumRows: function () { return this.nr; }, getNumColumns: function () { return this.nc; },
      setFontWeight: function () { return this; }, setNumberFormat: function () { return this; }, setBackground: function () { return this; }, setWrap: function () { return this; },
      sort: function () { return this; }
    };
    function Book(id) { this.id = id; this.d = st.books[id]; }
    Book.prototype = {
      getId: function () { return this.id; }, getName: function () { return this.d.name; }, getUrl: function () { return "#demo"; },
      getSheetByName: function (n) { return this.d.sheets[n] ? new Sheet(this.d, n) : null; },
      insertSheet: function (n) { n = n || ("Tabelle" + (Object.keys(this.d.sheets).length + 1)); this.d.sheets[n] = this.d.sheets[n] || []; return new Sheet(this.d, n); },
      getSheets: function () { var d = this.d; return Object.keys(d.sheets).map(function (n) { return new Sheet(d, n); }); },
      getActiveSheet: function () { return this.getSheets()[0] || this.insertSheet("Tabelle1"); },
      getSheetName: function () { return this.getActiveSheet().getName(); },
      deleteSheet: function (s) { delete this.d.sheets[s.n]; }
    };
    var newBook = function (nm) { var id = "demo-" + (++st.n); st.books[id] = { name: nm || "Tabelle", sheets: { Tabelle1: [] } }; return new Book(id); };
    var props = { getProperty: function (k) { return st.props[k] == null ? null : String(st.props[k]); }, setProperty: function (k, v) { st.props[k] = String(v); return props; },
      deleteProperty: function (k) { delete st.props[k]; return props; }, getProperties: function () { return Object.assign({}, st.props); },
      setProperties: function (o) { Object.keys(o).forEach(function (k) { st.props[k] = String(o[k]); }); return props; }, getKeys: function () { return Object.keys(st.props); } };
    var lock = { waitLock: function () {}, tryLock: function () { return true; }, releaseLock: function () {}, hasLock: function () { return true; } };
    var TextOut = function (s) { this.s = String(s == null ? "" : s); this.t = "text/plain"; };
    TextOut.prototype = { setMimeType: function (t) { this.t = t; return this; }, getContent: function () { return this.s; }, setContent: function (s) { this.s = s; return this; }, append: function (s) { this.s += s; return this; } };
    var env = {
      SpreadsheetApp: { create: newBook, openById: function (id) { if (!st.books[id]) throw new Error("not found"); return new Book(id); },
        getActiveSpreadsheet: function () { if (!st.active) st.active = newBook("Aktive Tabelle").id; return new Book(st.active); },
        openByUrl: function () { throw new Error("not found"); } },
      PropertiesService: { getScriptProperties: function () { return props; }, getUserProperties: function () { return props; }, getDocumentProperties: function () { return props; } },
      LockService: { getScriptLock: function () { return lock; }, getDocumentLock: function () { return lock; }, getUserLock: function () { return lock; } },
      ContentService: { createTextOutput: function (s) { return new TextOut(s); }, MimeType: { JSON: "application/json", TEXT: "text/plain", JAVASCRIPT: "application/javascript" } },
      HtmlService: { createHtmlOutputFromFile: function () { throw new Error("no html in demo"); }, createHtmlOutput: function (s) { return new TextOut(s); }, XFrameOptionsMode: { ALLOWALL: 1, DEFAULT: 0 } },
      Utilities: { computeDigest: function (alg, s) { return sha256Bytes(String(s)); }, DigestAlgorithm: { SHA_256: "SHA_256" }, Charset: { UTF_8: "UTF_8" },
        getUuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); },
        sleep: function () {}, newBlob: function (bytes, mime, name) { return { bytes: bytes, mime: mime, name: name }; },
        base64Encode: function (s) { if (Array.isArray(s)) { var o = ""; for (var i = 0; i < s.length; i++) o += String.fromCharCode(s[i] & 255); return btoa(o); } return btoa(unescape(encodeURIComponent(String(s)))); }, base64Decode: function (s) { return Array.from(atob(s)).map(function (c) { return c.charCodeAt(0); }); },
        formatDate: function (d) { return new Date(d).toISOString(); } },
      UrlFetchApp: { fetch: function (url, opt) { return fakeAI(url, opt); } },
      CacheService: (function () { var c = {}; var api = { get: function (k) { return c[k] == null ? null : c[k]; }, put: function (k, v) { c[k] = String(v); }, remove: function (k) { delete c[k]; }, getAll: function (ks) { var o = {}; ks.forEach(function (k) { if (c[k] != null) o[k] = c[k]; }); return o; }, putAll: function (o) { Object.assign(c, o); }, removeAll: function (ks) { ks.forEach(function (k) { delete c[k]; }); } }; return { getScriptCache: function () { return api; }, getUserCache: function () { return api; } }; })(),
      Logger: { log: function () {} }, Session: { getScriptTimeZone: function () { return "Europe/Berlin"; }, getActiveUser: function () { return { getEmail: function () { return "demo@example.org"; } }; } },
      MailApp: { sendEmail: function () {} }, DriveApp: demoDrive(name, st)
    };
    return { env: env, save: save };
  }

  /* ---------- 5b. Nachgebautes Google Drive, nur für die Arbeitsblätter der Klassen-Academies ----------
     Kleine Dateien liegen im Browser (localStorage), die Beispiele unter /demo/demo-gs/blaetter/. Alle anderen Drive-Wünsche werden wie bisher abgelehnt. */
  function demoDrive(name, st) {
    var api = { getRootFolder: function () { return {}; } }; if (name !== "werkzeuge") return api;
    var MAX = 2000000, D = st.drive, put = function (o) { var id = "demo-datei-" + (++st.n); D[id] = o; return id; };
    if (!D) {
      D = st.drive = {}; var top = put({ n: "Lerngalaxie – Arbeitsblätter", p: "" }), t = Date.now() - 864e5; st.props.WS_ROOT = top;
      var DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ex = function (n, p, src, m, s, desc) { put({ n: n, p: p, f: 1, src: src, m: m, s: s, t: t, desc: desc || "" }); };
      [["11a-demo", "11a"], ["13b-demo", "13b"]].forEach(function (k) {
        var c = put({ n: k[1], p: top }), a = put({ n: "Text Analysis", p: c }), v = put({ n: "Vocabulary", p: c }); st.props["WS_DIR_" + k[0]] = c;
        ex("PEEL Checklist.pdf", a, "peel-checklist.pdf", "application/pdf", 2659); ex("Useful Phrases.docx", a, "useful-phrases.docx", DOCX, 36908);
        ex("PEEL Solutions.pdf", a, "peel-solutions.pdf", "application/pdf", 2156, "Lerngalaxie: versteckt"); ex("Climate and Environment.docx", v, "climate-vocabulary.docx", DOCX, 36876);
      });
    }
    var it = function (a) { var i = 0; return { hasNext: function () { return i < a.length; }, next: function () { return a[i++]; } }; };
    var gone = function (id) { for (var i = 0; id && i < 20; i++) { if (!D[id] || D[id].tr) return true; id = D[id].p; } return false; };
    function Item(id) { this.id = id; this.o = D[id]; }
    Item.prototype = {
      getId: function () { return this.id; }, getName: function () { return this.o.n; }, setName: function (n) { this.o.n = n; return this; }, getDescription: function () { return this.o.desc || ""; }, setDescription: function (x) { this.o.desc = x; return this; },
      isTrashed: function () { return gone(this.id); }, setTrashed: function () { this.o.tr = 1; delete this.o.data; return this; }, getParents: function () { return it(this.o.p ? [new Item(this.o.p)] : []); }, getUrl: function () { return ""; },
      kids: function (f, n) { var me = this.id; return it(Object.keys(D).filter(function (i) { var o = D[i]; return o.p === me && !o.tr && !!o.f === f && (n == null || o.n === n); }).map(function (i) { return new Item(i); })); },
      getFolders: function () { return this.kids(false); }, getFiles: function () { return this.kids(true); }, getFoldersByName: function (n) { return this.kids(false, n); }, getFilesByName: function (n) { return this.kids(true, n); },
      createFolder: function (n) { return new Item(put({ n: n, p: this.id })); },
      createFile: function (b) { var bin = "", used = 0; for (var i = 0; i < b.bytes.length; i++) bin += String.fromCharCode(b.bytes[i] & 255); bin = btoa(bin); Object.keys(D).forEach(function (k) { used += (D[k].data || "").length; });
        if (used + bin.length > MAX) throw new Error("In der Demo ist nur Platz für kleine Dateien (zusammen etwa 1,5 MB). In der echten Lerngalaxie sind es 20 MB pro Datei.");
        return new Item(put({ n: b.name, p: this.id, f: 1, m: b.mime, s: b.bytes.length, t: Date.now(), data: bin })); },
      getMimeType: function () { return this.o.m; }, getSize: function () { return this.o.s; }, getDateCreated: function () { return new Date(this.o.t); },
      getBlob: function () { var o = this.o, s = ""; if (o.src) { var x = new XMLHttpRequest(); x.open("GET", BASE + "/demo-gs/blaetter/" + o.src, false); x.overrideMimeType("text/plain; charset=x-user-defined"); x.send(); if (x.status !== 200) throw new Error("Beispieldatei fehlt"); s = x.responseText; } else s = atob(o.data || "");
        return { getBytes: function () { var a = new Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; } }; },
      moveTo: function (f) { this.o.p = f.id; return this; }, makeCopy: function (n, f) { return new Item(put(Object.assign({}, this.o, { n: n, p: f.id, t: Date.now(), desc: "" }))); }
    };
    var get = function (id, f) { if (!D[id] || !!D[id].f !== f) throw new Error("not found"); return new Item(id); };
    api.getFolderById = function (id) { return get(id, false); }; api.getFileById = function (id) { return get(id, true); };
    api.createFolder = function (n) { if (!/Arbeitsblätter/.test(n)) throw new Error("DriveApp.createFolder is not a function"); return new Item(put({ n: n, p: "" })); };
    return api;
  }

  /* ---------- 6. KI-Beispielantworten (statt echter Anthropic-Anfrage) ---------- */
  var DEMO_NOTE = "(Demo-Modus) ";
  function fromSchema(sc, key) {
    if (!sc) return null;
    if (sc.enum) return sc.enum[0];
    if (sc.type === "string") return DEMO_NOTE + (key === "strengths" ? "Your text has a clear structure and good ideas." : key === "next_step" ? "Add one more example from the text to support your point." : "Here you would see a real AI comment.");
    if (sc.type === "integer" || sc.type === "number") return 0;
    if (sc.type === "boolean") return true;
    if (sc.type === "array") {
      var it = sc.items || {}, idEnum = it.properties && it.properties.id && it.properties.id.enum;
      if (idEnum) return idEnum.map(function (id, i) { var o = fromSchema(it, key); o.id = id; if (it.properties.status && it.properties.status.enum) o.status = it.properties.status.enum[i % 3 === 2 ? 1 : 0]; return o; });
      return [];
    }
    if (sc.type === "object") { var o = {}; Object.keys(sc.properties || {}).forEach(function (k) { o[k] = fromSchema(sc.properties[k], k); }); return o; }
    return null;
  }
  var DEMO_LISTEN = {
    script: { title: "(Demo) A Tricky Customer at the Garage", situation: "Tom works at a car repair shop. A customer, Mrs Clarke, calls about her car.", intro_de: "Demo-Beispiel: Telefonat in einer Kfz-Werkstatt (B1). Im echten Studio schreibt die KI einen neuen Hörtext zu deinem Thema.",
      speakers: [{ name: "Tom", gender: "male", role: "mechanic" }, { name: "Mrs Clarke", gender: "female", role: "customer" }],
      script: [{ speaker: "Tom", text: "Good morning, Miller's Garage, Tom speaking. How can I help you?" },
        { speaker: "Mrs Clarke", text: "Hello, this is Sarah Clarke. I brought my Ford Focus in on Monday for its service. I wanted to know if it's ready." },
        { speaker: "Tom", text: "Let me check. Ah yes, the blue Focus. We found a problem with the brakes, I'm afraid. The front brake pads are almost gone." },
        { speaker: "Mrs Clarke", text: "Oh no. How much will that cost? I really need the car by Thursday, I'm driving to Leeds for my sister's wedding." },
        { speaker: "Tom", text: "The brake pads are a hundred and twenty pounds, plus one hour of work, that's another sixty-five. So a hundred and eighty-five pounds in total. We can finish it by Wednesday afternoon, around four." },
        { speaker: "Mrs Clarke", text: "Wednesday at four is fine. Can I pay by card when I pick it up?" },
        { speaker: "Tom", text: "Of course. And we'll wash the car for free because you had to wait." }] },
    tasks: { pre: "What can go wrong with a car? Collect ideas with a partner.", vocab: [{ en: "brake pads", de: "Bremsbeläge" }, { en: "service", de: "Inspektion" }, { en: "to pick up", de: "abholen" }],
      tasks: [{ type: "mc", title: "Multiple choice", instructions: "Tick the correct answer.", points: 3, items: [{ q: "What car does Mrs Clarke have?", options: ["A Ford Fiesta", "A Ford Focus", "A VW Golf", "A Toyota"], answer: 1 }, { q: "Why does she need the car?", options: ["for work", "for a holiday", "for a wedding", "for a test"], answer: 2 }, { q: "When will the car be ready?", options: ["Monday", "Tuesday", "Wednesday", "Thursday"], answer: 2 }] },
        { type: "tfng", title: "True, false or not given?", instructions: "Tick T, F or NG.", points: 4, items: [{ s: "The back brakes are broken.", answer: "F", why: "front brake pads" }, { s: "Mrs Clarke lives in Leeds.", answer: "NG", why: "not mentioned" }, { s: "She wants to pay by card.", answer: "T", why: "Can I pay by card" }, { s: "The garage washes the car for free.", answer: "T", why: "wash the car for free" }] },
        { type: "gap", title: "Complete the notes", instructions: "Write 1–3 words.", points: 3, items: [{ text: "The brake pads cost ___ pounds.", answer: "120" }, { text: "One hour of work costs ___ pounds.", answer: "65" }, { text: "The car is ready at ___ on Wednesday.", answer: "four (o'clock)" }] },
        { type: "short", title: "Answer the questions", instructions: "Answer in a few words.", points: 4, items: [{ q: "What is the total price?", answer: "185 pounds", points: 2 }, { q: "What is the name of the garage?", answer: "Miller's Garage", points: 2 }] },
        { type: "notes", title: "Take notes", instructions: "Complete the job card.", points: 6, items: [{ label: "Customer", answer: "Sarah Clarke" }, { label: "Car", answer: "blue Ford Focus" }, { label: "Problem", answer: "front brake pads" }, { label: "Ready", answer: "Wednesday, 4 pm" }, { label: "Price", answer: "185 pounds" }, { label: "Payment", answer: "card" }] }],
      post: "Role play: phone the garage and ask about your car.", total: 20 },
    find: { results: [{ title: "(Demo) 6 Minute English – Beispiel", source: "BBC Learning English", url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english", mp3: "", minutes: 6, level: "B2", transcript: true, summary_de: "Demo-Beispiel: Im echten Studio sucht die KI passende Aufnahmen zu deinem Thema.", license_de: "Kostenlos für Lernende, Transkript auf der Seite." },
      { title: "(Demo) VOA Learning English – Beispiel", source: "VOA Learning English", url: "https://learningenglish.voanews.com/", mp3: "", minutes: 4, level: "B1", transcript: true, summary_de: "Demo-Beispiel für eine gemeinfreie Aufnahme.", license_de: "VOA Learning English ist gemeinfrei (public domain)." }] }
  };
  function fakeAI(url, opt) {
    var resp = function (code, obj) { var txt = JSON.stringify(obj); return { getResponseCode: function () { return code; }, getContentText: function () { return txt; }, getHeaders: function () { return {}; } }; };
    if (!/anthropic\.com/.test(String(url))) return resp(404, { error: { message: "Im Demo-Modus nicht verfügbar" } });
    if (/\/models/.test(url)) return resp(200, { data: [{ id: "demo" }] });
    var body = {}; try { body = JSON.parse(opt && opt.payload || "{}"); } catch (e) {}
    var sys0 = String(body.system || ""), txt = function (o) { return resp(200, { content: [{ type: "text", text: JSON.stringify(o) }] }); };
    var user0 = ""; try { user0 = String(((body.messages || [])[0].content || []).map(function (c) { return c.text || ""; }).join(" ")); } catch (e) {}
    if (/^LISTEN_SCRIPT/.test(sys0)) return txt(DEMO_LISTEN.script);
    if (/^LISTEN_EXAM/.test(sys0)) return txt({ title: "(Demo) A Phone Call to the Garage", before: "You will hear a phone call between a mechanic and a customer about a car that is being serviced. In the real tool, the AI writes the test for your own recording here.\n\nListen carefully and read each instruction before answering. Some questions ask you to interpret what the speakers say. For gap-fill items, use the words or figures stated in the recording.",
      items: [{ type: "mc", heading: "Tick the best answer.", instruction: "Choose the answer best supported by the recording", points: 1, q: "Why does Mrs Clarke call the garage?", options: ["She wants to book a service.", "She wants to know if her car is ready.", "She wants to complain about the bill.", "She wants to buy new brake pads."], answer: 1, key: "B. She asks whether her car is ready after the service.", tp: "Opening of the call." },
        { type: "gap", heading: "Fill in the missing words or figures.", instruction: "Use the exact words or figures from the recording", points: 2, text: "The mechanic found a problem with the ___ . The front brake pads are almost ___ .", answers: ["brakes", "gone"], key: "brakes; gone", tp: "Problem found during the service." },
        { type: "notes", heading: "Complete the notes.", instruction: "Give one detail per line about the costs.", points: 3, rows: [{ label: "Price of the brake pads", answer: "120 pounds" }, { label: "Cost of the work", answer: "65 pounds" }, { label: "Total price", answer: "185 pounds" }], key: "120 pounds; 65 pounds (one hour of work); 185 pounds", tp: "Tom explains the costs." },
        { type: "mc", heading: "Tick the best answer.", instruction: "Choose the answer best supported by the recording", points: 1, q: "What makes the deadline important for Mrs Clarke?", options: ["She has to go to work on Thursday.", "She is driving to a family wedding.", "She is moving to Leeds.", "Her sister needs the car."], answer: 1, key: "B. She needs the car to drive to her sister's wedding in Leeds.", tp: "Mrs Clarke explains why she needs the car." },
        { type: "gap", heading: "Fill in the missing words.", instruction: "Use the exact words or figures from the recording", points: 2, text: "The car will be ready on ___ at about ___ .", answers: ["Wednesday", "four"], key: "Wednesday; four (o'clock)", tp: "Pick-up time." },
        { type: "notes", heading: "Complete the notes.", instruction: "Note two details about payment and service.", points: 2, rows: [{ label: "Way of paying", answer: "by card" }, { label: "Free extra", answer: "car wash" }], key: "by card; the car is washed for free", tp: "End of the call." }],
      marking: "Award one point for each correct choice, gap or requested detail. Accept equivalent wording for notes. (Demo-Beispiel)", total: 11 });
    if (/^LISTEN_TASKS/.test(sys0)) return txt(DEMO_LISTEN.tasks);
    if (/^COMMENT_(GEN|ARGS)/.test(sys0)) return txt({ title: "(Demo) Leave the Phones Alone", by: "Marla Finch", text: ["In the real trainer, the AI writes a new text about your topic here. This short example only shows what the result looks like.", "Many schools lock phones away in the morning. Teachers say that it is quieter now. But young people have to learn how to use a phone sensibly, and they cannot practise with an empty pocket.", "Schools should teach responsibility instead of collecting devices. Banning phones at school does not solve any problem."], claim: "Banning phones at school does not solve any problem.",
      args: [{ t: "(Demo) Pupils have to learn how to use their phones responsibly.", k: "p", y: "Stützt die Aussage." }, { t: "(Demo) A ban only moves the problem to the afternoon.", k: "p", y: "Stützt die Aussage." }, { t: "(Demo) Phones can be useful tools in lessons.", k: "p", y: "Stützt die Aussage." }, { t: "(Demo) Without phones, many pupils can concentrate better.", k: "c", y: "Widerspricht der Aussage." }, { t: "(Demo) Pupils talk to each other more during breaks.", k: "c", y: "Widerspricht der Aussage." }, { t: "(Demo) There are fewer conflicts about secret photos.", k: "c", y: "Widerspricht der Aussage." }, { t: "(Demo) My phone is blue.", k: "w", y: "Hat nichts mit der Frage zu tun." }, { t: "(Demo) Everybody loves phones.", k: "w", y: "Eine Verallgemeinerung." }] });
    var cr = sys0.match(/Criteria to rate \([^)]*\): ([\s\S]*?) (?:Also estimate|Write ALL)/);
    if (cr) return txt({ summary: "(Demo-Modus) Hier stünde die echte KI-Rückmeldung zu deinem Text – mit Lob, Kritik und Zitaten.",
      criteria: cr[1].split(/\s*\d+\. /).filter(Boolean).map(function (c, i) { return { name: c.split(":")[0], rating: ["green", "amber", "green"][i % 3], comment: "(Demo) Beispielkommentar zu diesem Kriterium." }; }),
      strengths: ["(Demo) Klare Gliederung", "(Demo) Gute Beispiele"], next: ["(Demo) Ein Beispiel genauer erklären", "(Demo) Satzanfänge variieren"], fix: [{ before: "he go", after: "he goes", why: "(Demo) he/she/it → -s" }], np: 10, model: "(Demo) This is where a model sentence would appear." });
    if (/^AUDIO_FIND/.test(sys0)) return txt(DEMO_LISTEN.find);
    if (/^LANGCHECK/.test(sys0)) return txt({ errors: [{ wrong: "he go", right: "he goes", rule: "he/she/it → -s" }], tip: "(Demo-Modus) Hier stünde ein Tipp der KI zu deinem Text." });
    if (/^PINBOARD_GEN/.test(sys0)) {
      var n = Math.max(3, Math.min(12, +((user0.match(/Number of cards:\s*(\d+)/) || [])[1] || 6))), geo = /latitude/.test(sys0);
      var places = [["London", 51.5, -0.13], ["New York", 40.7, -74], ["Sydney", -33.9, 151.2], ["Cape Town", -33.9, 18.4], ["Toronto", 43.7, -79.4], ["Dublin", 53.3, -6.3], ["Mumbai", 19.1, 72.9], ["Wellington", -41.3, 174.8], ["Edinburgh", 55.95, -3.19], ["Singapore", 1.35, 103.8], ["Nairobi", -1.29, 36.8], ["Kingston", 18, -76.8]];
      var cards = []; for (var i = 0; i < n; i++) { var c = { group: i % 2 ? "(Demo) Gruppe B" : "(Demo) Gruppe A", title: geo ? places[i % places.length][0] : "(Demo) Idee " + (i + 1), text: "(Demo-Modus) Hier stünde ein KI-Vorschlag passend zu deinem Thema." }; if (geo) { c.lat = places[i % places.length][1]; c.lon = places[i % places.length][2]; } cards.push(c); }
      return txt({ groups: ["(Demo) Gruppe A", "(Demo) Gruppe B"], cards: cards });
    }
    if (/^TEXT_GEN/.test(sys0)) { var de0 = /realistic German/.test(sys0); return txt(de0 ? { title: "(Demo) Wenn die Maschine mitschreibt", source: "Von Lena Hartmann, Westfälische Rundschau (fiktiv), 3. Dezember", text: "Im echten Werkzeug schreibt die KI hier einen neuen, passenden Text zu deinem Thema – in der gewählten Länge, Textsorte und Sprache.\n\nDieser kurze Demo-Text zeigt nur, wie das Ergebnis aussieht: Überschrift, Autor und Quelle, dann der Text in Absätzen. Die Lernenden sehen ihn später direkt unter ihrer Aufgabe.\n\nDu kannst ihn vor dem Freigeben frei bearbeiten oder einfach neu erstellen lassen.", note_de: "Demo-Modus – im echten Werkzeug steht hier, worauf es im Text ankommt.", tasks: [{ task: "(Demo) Analysiere, wie die Autorin ihre Meinung zur KI in der Arbeitswelt darstellt. Gehe dabei auf Sprache und Aufbau ein.", focus_de: "Meinung & Sprache" }, { task: "(Demo) Fasse die wichtigsten Aussagen des Textes zusammen.", focus_de: "Inhalt" }, { task: "(Demo) Nimm Stellung zur These der Autorin.", focus_de: "Stellungnahme" }] } : { title: "(Demo) Who Is Really Doing the Work?", source: "By Sarah Collins, The Northern Courier (fictional), 3 December", text: "In the real tool, the AI writes a brand-new text on your topic here – in the length, text type and language you chose.\n\nThis short demo text only shows what the result looks like: a headline, an author and source line, and the text in paragraphs. Students will see it right below their task.\n\nYou can edit it freely before sharing, or simply generate a new one.", note_de: "Demo-Modus – im echten Werkzeug steht hier, worauf es im Text ankommt (Intention, Stilmittel, Kernaussagen).", tasks: [{ task: "(Demo) Analyse how the author presents her view of artificial intelligence at work. Refer to both content and language.", focus_de: "Meinung & Sprache" }, { task: "(Demo) Outline the author's main arguments.", focus_de: "Inhalt" }, { task: "(Demo) Comment on the author's claim that AI will make work more human.", focus_de: "Kommentar" }] }); }
    if (body.tools && body.tools.length) {
      var t = body.tools[0], input = fromSchema(t.input_schema);
      if (t.name === "transcription") input = { text: "(Demo-Modus) Hier stünde der abgetippte Text deines Fotos. Im echten Raum liest die KI die Handschrift Wort für Wort ab.", unreadable: 0 };
      return resp(200, { content: [{ type: "tool_use", name: t.name, input: input }] });
    }
    var sys = String(body.system || "");
    if (/"unreadable"/.test(sys)) return resp(200, { content: [{ type: "text", text: JSON.stringify({ text: "(Demo-Modus) Hier stünde der abgetippte Text deines Fotos.", unreadable: 0 }) }] });
    var crit = []; var m = sys.match(/CRITERIA[^\n]*\n([\s\S]*?)(\n\n|\n[A-Z][A-Z' ]+:)/);
    if (m) crit = m[1].split("\n").map(function (l) { return l.replace(/^\s*\d+\.\s*/, "").trim(); }).filter(Boolean);
    if (!crit.length) crit = ["Task fulfilment", "Structure", "Language"];
    var fb = { summary: "(Demo-Modus) Hier stünde die echte KI-Rückmeldung zu deinem Text – mit Lob, Kritik und Zitaten.",
      criteria: crit.map(function (c, i) { return { label: c, status: ["green", "yellow", "green"][i % 3], comment: "(Demo) Beispielkommentar zu diesem Kriterium." }; }),
      strengths: ["(Demo) Klare Gliederung", "(Demo) Gute Beispiele"], next_steps: ["(Demo) Einleitung schärfen", "(Demo) Ein Zitat ergänzen", "(Demo) Satzanfänge variieren"],
      errors: [{ wrong: "he go", right: "he goes", rule: "he/she/it → -s" }], model_sentence: "(Demo) This is where an improved model sentence would appear.",
      language_level: "B1+", grade: { scale: "Note", value: "2-", reason: "(Demo) Beispielnote zur Orientierung." } };
    return resp(200, { content: [{ type: "text", text: JSON.stringify(fb) }] });
  }

  /* ---------- 7. Welcher Script-Quelltext beantwortet welche Adresse? ---------- */
  function patchPw(src){if(src.indexOf('internal reset key')<0)src=src.replace(/(TEACHER_PIN\s*=\s*)(['"])[^'"]*\2/,'$1"demo"');src=src.replace(/(SKIP_CODE\s*=\s*)(['"])[^'"]*\2/,'$1"DEMO"');src=src.replace(/(STANDARD_LEHRERPASSWORT\s*=\s*)(['"])[^'"]*\2/,'$1"demo"');src=src.replace(/(Hash_?\()(['"])shodan\2\)/g,'$1"demo")');src=src.split("JSON.stringify({ name: '', pwHash: '' })").join("JSON.stringify({ name: '', pwHash: pwHash_('demo') })");return src;}
  var SRC_CACHE = {};
  function loadSrc(file) {
    if (file !== "werkzeuge.gs" && file !== "main.gs") return "";   /* nur die beiden Demo-Dateien */
    if (SRC_CACHE[file] != null) return SRC_CACHE[file];
    var x = new XMLHttpRequest(); x.open("GET", BASE + "/demo-gs/" + file, false); x.send();
    return (SRC_CACHE[file] = x.status === 200 ? x.responseText : "");
  }
  function backendFor(url) {
    var u = String(url);
    if (/script\.google\.com\/macros\/s\//.test(u) || /^\/api(\/|$)/.test(u.replace(location.origin, ""))) {
      var noQ = u.split("?")[0];
      if (window.LW_TOOLS_API && noQ === String(window.LW_TOOLS_API).split("?")[0]) return { name: "werkzeuge", src: function () { return loadSrc("werkzeuge.gs"); } };
      if (window.__DEMO_GS__) return { name: "page:" + location.pathname, src: function () { return patchPw(window.__DEMO_GS__); } };
      if (window.__GS__ && !(window.ER_API && noQ === String(window.ER_API).split("?")[0])) return { name: "page:" + location.pathname, src: function () { return patchPw(window.__GS__); } };
      return { name: "main", src: function () { return loadSrc("main.gs"); } };
    }
    return null;
  }
  var GS_NAMES = ["SpreadsheetApp", "PropertiesService", "LockService", "ContentService", "HtmlService", "Utilities", "UrlFetchApp", "CacheService", "Logger", "Session", "MailApp", "DriveApp"];
  function runGs(be, method, url, bodyText) {
    var E = makeEnv(be.name), src = be.src();
    if (!src) throw new Error("Demo: Script-Quelltext fehlt");
    /* Warum new Function? Die Demo hat keinen Server: Sie führt den eigenen Script-Quelltext im Browser aus, mit nachgebauten Google-Diensten.
       Der Quelltext kommt nur aus /demo/demo-gs/ (feste Dateinamen in backendFor) oder aus der Seite selbst – nie aus Adresse, Eingaben oder fremden Quellen. */
    var fn = new Function(GS_NAMES.join(","), src + "\n;return {doGet: typeof doGet==='function'?doGet:null, doPost: typeof doPost==='function'?doPost:null};");
    var api = fn.apply(null, GS_NAMES.map(function (n) { return E.env[n]; }));
    var q = {}, qs = String(url).split("?")[1] || "";
    qs.split("&").forEach(function (kv) { if (!kv) return; var i = kv.indexOf("="); var k = decodeURIComponent((i < 0 ? kv : kv.slice(0, i)).replace(/\+/g, " ")); q[k] = i < 0 ? "" : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });
    var e = { parameter: q, parameters: {}, queryString: qs, postData: bodyText != null ? { contents: bodyText, type: "text/plain", length: bodyText.length } : undefined };
    Object.keys(q).forEach(function (k) { e.parameters[k] = [q[k]]; });
    var out = method === "POST" ? api.doPost(e) : api.doGet(e);
    E.save();
    return out && out.getContent ? out.getContent() : JSON.stringify(out || {});
  }

  /* ---------- 8. fetch abfangen ---------- */
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || String(input);
    var be = backendFor(url);
    if (!be) return realFetch(input, init);
    init = init || {};
    var method = String(init.method || (input && input.method) || "GET").toUpperCase();
    var bodyP = init.body == null ? Promise.resolve(null) : (typeof init.body === "string" ? Promise.resolve(init.body) : new Response(init.body).text());
    return bodyP.then(function (body) {
      return new Promise(function (res) { setTimeout(res, 120 + Math.random() * 180); }).then(function () {
        var txt;
        try { txt = runGs(be, method, url, method === "POST" ? (body || "") : null); }
        catch (err) { txt = JSON.stringify({ ok: false, error: "Demo: " + (err && err.message || err) }); }
        return new Response(txt, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      });
    });
  };
})();
