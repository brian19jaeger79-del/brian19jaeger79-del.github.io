/* Herrn Jaegers Lernwelt – gemeinsamer Werkzeugkasten für die Unterrichts-Werkzeuge
   (Englisch- und Sport-Seiten). Einbinden mit:
   <script src="/demo/er-config.js"></script><script src="/demo/lib/lw-kit.js"></script>
   Enthält: iPad-Schutz, Klänge (ohne Dateien), Vorlesen, Speicher, Klassen aus dem
   Freiwilligen-Automaten, QR-Codes, Datenaustausch über das gemeinsame Apps Script. */
(function () {
  const LW = (window.LW = {});

  /* ---------- iPad-Schutz: kein Neuladen durch Herunterziehen, kein Zoomen, kein Markieren ---------- */
  const css = document.createElement("style");
  css.textContent =
    "html,body{overscroll-behavior:none;touch-action:manipulation}" +
    "button,a,.tap{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}" +
    "body{-webkit-text-size-adjust:100%}";
  document.head.appendChild(css);
  ["gesturestart", "gesturechange"].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));

  /* ---------- Speicher ---------- */
  LW.load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  LW.save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- Klassen aus dem Freiwilligen-Automaten ---------- */
  LW.classes = () => {
    const s = LW.load("randomizer-v3", null);
    return s && Array.isArray(s.groups) ? s.groups.filter((g) => g && g.name && Array.isArray(g.names)).map((g) => ({ name: g.name, names: g.names.slice() })) : [];
  };

  LW.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  LW.pick = (a) => a[Math.floor(Math.random() * a.length)];
  LW.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  LW.code = (n = 4) => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; for (let i = 0; i < n; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };

  /* ---------- Klänge (Web Audio) ---------- */
  const SKEY = "lw-tools-sound";
  let ac = null, out = null, noiseBuf = null;
  LW.soundOn = LW.load(SKEY, true);
  LW.setSound = (on) => { LW.soundOn = !!on; LW.save(SKEY, LW.soundOn); };
  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { ac = new AC(); } catch (e) { return null; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
      out = ac.createGain(); out.gain.value = 0.9; out.connect(comp).connect(ac.destination);
      const n = ac.sampleRate; noiseBuf = ac.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== "running") { try { ac.resume().catch(() => {}); } catch (e) {} }
    return ac;
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) => document.addEventListener(ev, () => { ctx(); try { if (navigator.audioSession && !LW.mic) navigator.audioSession.type = "playback"; } catch (e) {} }, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ac && ac.state !== "running") ac.resume().catch(() => {}); });

  function tone(f, dur, o) {
    o = o || {}; if (!LW.soundOn && !o.force) return; const c = ctx(); if (!c || c.state !== "running") return;
    const t = c.currentTime + (o.at || 0), os = c.createOscillator(), g = c.createGain();
    os.type = o.type || "sine"; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t + (o.atk || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.connect(g).connect(out); os.start(t); os.stop(t + dur + 0.05);
  }
  function noise(dur, o) {
    o = o || {}; if (!LW.soundOn && !o.force) return; const c = ctx(); if (!c || c.state !== "running") return;
    const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = o.ft || "bandpass"; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t + (o.atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur + 0.05);
  }
  LW.tone = tone; LW.noise = noise;
  const seq = (notes, step, o) => notes.forEach((f, i) => f && tone(f, (o && o.len) || step * 1.6, Object.assign({}, o, { at: i * step })));
  LW.sfx = {
    tap: () => tone(1400, 0.05, { vol: 0.05 }),
    tick: () => tone(1800, 0.04, { type: "square", vol: 0.04 }),
    tock: () => tone(1100, 0.05, { type: "square", vol: 0.04 }),
    good: () => seq([784, 1047, 1319], 0.07, { type: "triangle", vol: 0.12 }),
    bad: () => { tone(220, 0.28, { type: "sawtooth", vol: 0.07, to: 150 }); },
    beep: (f) => tone(f || 880, 0.16, { type: "square", vol: 0.08 }),
    go: () => tone(1320, 0.45, { type: "square", vol: 0.09 }),
    horn: () => { [196, 247, 294].forEach((f) => tone(f, 0.9, { type: "sawtooth", vol: 0.06, atk: 0.03 })); },
    whistle: () => { const c = ctx(); if (!c || !LW.soundOn) return; for (let i = 0; i < 2; i++) { tone(2800, 0.22, { at: i * 0.28, vol: 0.08, to: 2650 }); noise(0.22, { at: i * 0.28, f: 2800, q: 8, vol: 0.05 }); } },
    fanfare: () => seq([523, 659, 784, 1047, 0, 784, 1047], 0.11, { type: "triangle", vol: 0.13 }),
    whoosh: () => noise(0.4, { f: 400, f2: 3000, vol: 0.12 }),
    pop: () => tone(600, 0.09, { to: 1200, vol: 0.1 }),
    dice: () => { for (let i = 0; i < 9; i++) noise(0.05, { at: i * 0.07 + Math.random() * 0.03, f: 1800 + Math.random() * 1500, q: 3, vol: 0.12 }); },
    applause: () => { for (let i = 0; i < 26; i++) noise(0.06, { at: Math.random() * 1.6, f: 1500 + Math.random() * 2500, q: 2, vol: 0.06 }); },
    bell: () => { tone(1568, 1.2, { vol: 0.1 }); tone(2349, 0.9, { vol: 0.05 }); },
    punch: () => { tone(120, 0.18, { to: 50, vol: 0.25 }); noise(0.08, { f: 900, vol: 0.12 }); },
    buzz: () => tone(110, 0.5, { type: "square", vol: 0.08 }),
    jingle: () => seq([659, 784, 988, 1319], 0.09, { type: "triangle", vol: 0.12 }),
  };

  /* ---------- Vorlesen (Geräte-Stimme, nichts nachladen) ---------- */
  LW.say = (text, lang) => {
    if (!LW.soundOn || !("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang || "en-GB"; u.rate = 0.95;
      const vs = speechSynthesis.getVoices(), base = u.lang.slice(0, 2);
      const v = vs.find((x) => x.lang === u.lang) || vs.find((x) => x.lang && x.lang.startsWith(base)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  };
  try { if ("speechSynthesis" in window) speechSynthesis.getVoices(); } catch (e) {}

  /* ---------- Bildschirm wach halten (z. B. Timer in der Halle) ---------- */
  let lock = null;
  LW.wake = async (on) => {
    try {
      if (on && "wakeLock" in navigator) { if (!lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); } }
      else if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) {}
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && LW._wantWake) LW.wake(true); });

  /* ---------- QR-Code als SVG (braucht /lib/qr.js) ---------- */
  LW.qr = (text) => {
    if (!window.RoomQRCode) return "";
    const q = new window.RoomQRCode(-1, 1); q.addData(text); q.make();
    const n = q.getModuleCount(), size = n + 8; let p = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += "M" + (x + 4) + "," + (y + 4) + "h1v1h-1z";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + size + "v" + size + 'H0z"/><path fill="#000" d="' + p + '"/></svg>';
  };

  /* ---------- Datenaustausch über das gemeinsame Apps Script (wie bei den Escape Rooms) ---------- */
  LW.api = {
    ok: () => !!window.ER_API,
    url: (room, q) => window.ER_API + "?room=" + encodeURIComponent(room) + "&" + q + "&t=" + Date.now(),
    async send(room, entry) {
      if (!window.ER_API) throw new Error("offline");
      await fetch(window.ER_API + "?room=" + encodeURIComponent(room), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "save", team: entry }) });
    },
    async list(room) {
      if (!window.ER_API) throw new Error("offline");
      const r = await fetch(LW.api.url(room, "action=teams"), { cache: "no-store" });
      const j = JSON.parse(await r.text());
      return Array.isArray(j) ? j : (j && Array.isArray(j.teams) ? j.teams : []);
    },
  };

  /* ---------- Eigenes Apps Script der Werkzeuge (KI-Feedback, Exit Ticket, Peer-Feedback) ---------- */
  /* KI-Aktionen laufen über lib/lw-ai.js (Anweisungen auf GitHub) + Aktion "ai" im Script.
     Ältere Scripts ohne "ai" werden automatisch erkannt – dann gilt der bisherige Weg. */
  const AI_ACTIONS = { transcribe: 1, feedback: 1, boardgen: 1, langcheck: 1, textgen: 1, listenscript: 1, listentasks: 1, listenitem: 1, audiofind: 1 };
  const kitDir = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return s.replace(/[^/]*(\?.*)?$/, ""); } catch (e) {} return "/lib/"; })();
  let aiLoad = null;
  const loadAI = () => aiLoad || (aiLoad = window.LWAI ? Promise.resolve() : new Promise((res, rej) => {
    const sc = document.createElement("script"); sc.src = kitDir + "lw-ai.js?v=20261214e"; sc.onload = res; sc.onerror = () => { aiLoad = null; rej(new Error("KI-Baustein konnte nicht geladen werden.")); };
    document.head.appendChild(sc);
  }));
  LW.aiSys = async () => { await loadAI(); return window.LWAI.aiSys(); };
  const NORELAY = "lw-ai-norelay";
  LW.tools = async (action, payload, ms) => {
    if (AI_ACTIONS[action] && window.LW_TOOLS_API) {
      let norelay = null; try { norelay = sessionStorage.getItem(NORELAY); } catch (e) {}
      if (norelay !== window.LW_TOOLS_API) {
        try { await loadAI(); } catch (e) { return LW.toolsRaw(action, payload, ms); }
        try { return await window.LWAI[action](payload || {}, ms); }
        catch (e) {
          const m = String(e && e.message || "");
          if (/unknown action/i.test(m)) { try { sessionStorage.setItem(NORELAY, window.LW_TOOLS_API); } catch (x) {} return LW.toolsRaw(action, payload, ms); }
          if (m === "noprompt") return LW.toolsRaw(action, payload, ms);
          throw e;
        }
      }
    }
    return LW.toolsRaw(action, payload, ms);
  };
  LW.toolsRaw = async (action, payload, ms) => {
    if (!window.LW_TOOLS_API) throw new Error("setup");
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms || 30000);
    try {
      const r = await fetch(window.LW_TOOLS_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action }, payload)), signal: ctl.signal });
      const j = JSON.parse(await r.text());
      if (!j.ok) throw new Error(j.error || "Fehler");
      return j;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Zeitüberschreitung – bitte noch einmal versuchen.");
      if (e instanceof TypeError) throw new Error("Keine Verbindung zum Server. Internet prüfen und erneut versuchen.");
      throw e;
    } finally { clearTimeout(tm); }
  };
  LW.toolsReady = () => !!window.LW_TOOLS_API;

  /* Foto verkleinern (Handschrift): max. 1600 px, JPEG */
  LW.shrink = (file, max) => new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const m = max || 1600, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.82)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Foto konnte nicht gelesen werden.")); };
    img.src = url;
  });

  /* ---------- Hilfe: „So geht's“-Knopf + Fenster (für alle Werkzeuge) ---------- */
  const hcss = document.createElement("style");
  hcss.textContent =
    ".lw-help-btn{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:9000;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 18px;border-radius:999px;border:0;background:#fff;color:#14223a;font:800 16px system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3);cursor:pointer}" +
    ".lw-help-btn b{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#14223a;color:#fff;font-size:15px}" +
    ".lw-help{position:fixed;inset:0;z-index:9001;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(8,14,28,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}" +
    ".lw-help.on{display:flex}" +
    ".lw-help .box{display:flex;flex-direction:column;width:min(680px,100%);max-height:85vh;overflow:hidden;background:#fffdf8;color:#1b2638;border-radius:22px;padding:0;box-shadow:0 30px 80px rgba(0,0,0,.45);font:16px/1.55 system-ui,-apple-system,sans-serif;text-align:left}" +
    ".lw-help .hhead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:20px 24px 12px;border-bottom:1px solid #ece4d4;flex:0 0 auto}" +
    ".lw-help .hbody{flex:1 1 auto;min-height:0;overflow:auto;padding:14px 24px 16px}" +
    ".lw-help .hfoot{flex:0 0 auto;padding:12px 24px 16px;border-top:1px solid #ece4d4;background:#fffdf8;display:flex;justify-content:flex-end}" +
    ".lw-help h2{margin:0 0 4px;font:800 24px/1.2 system-ui,-apple-system,sans-serif;color:#1b2638}" +
    ".lw-help .sub{color:#667085;margin:0}" +
    ".lw-help ol{counter-reset:s;list-style:none;padding:0;margin:0 0 14px}" +
    ".lw-help ol li{counter-increment:s;position:relative;padding:10px 12px 10px 52px;margin:8px 0;background:#f4efe4;border-radius:14px}" +
    ".lw-help ol li::before{content:counter(s);position:absolute;left:12px;top:10px;width:28px;height:28px;border-radius:50%;background:#1b2638;color:#fff;display:grid;place-items:center;font-weight:800}" +
    ".lw-help h3{font:800 17px system-ui,-apple-system,sans-serif;margin:16px 0 6px;color:#1b2638}" +
    ".lw-help ul{margin:0;padding-left:20px}.lw-help li{margin:3px 0}" +
    ".lw-help .x{flex:0 0 auto;border:0;background:#eee6d6;border-radius:999px;width:38px;height:38px;font-size:18px;cursor:pointer;color:#1b2638}" +
    ".lw-help .ok{display:inline-flex;align-items:center;justify-content:center;margin:0;border:0;border-radius:14px;background:#1b2638;color:#fff;font:800 16px system-ui,-apple-system,sans-serif;padding:11px 22px;cursor:pointer}" +
    ".lw-choose{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}" +
    ".lw-choose button{display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;padding:20px;border-radius:20px;border:0;background:#fff;color:#1b2638;font:600 15px/1.45 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.18);transition:transform .12s}" +
    ".lw-choose button:active{transform:scale(.98)}" +
    ".lw-choose button big{font-size:40px;line-height:1}.lw-choose button b{font:800 20px system-ui,-apple-system,sans-serif}.lw-choose button span{color:#667085}" +
    ".lw-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:10px 0 6px}" +
    ".lw-steps.lw-steps-4{grid-template-columns:repeat(2,minmax(0,1fr))}" +
    ".lw-steps div{background:rgba(255,255,255,.92);color:#1b2638;border-radius:16px;padding:12px 14px;font:14.5px/1.45 system-ui,-apple-system,sans-serif}" +
    ".lw-steps div b{display:block;font:800 15px system-ui,-apple-system,sans-serif;margin-bottom:2px}" +
    ".lw-setup{background:#fff4d6;color:#3d2e00;border:2px dashed #e0a106;border-radius:16px;padding:14px 18px;margin:16px 0;font:15px/1.5 system-ui,-apple-system,sans-serif;text-align:left}" +
    ".lw-setup b{color:#3d2e00}.lw-setup ol{margin:8px 0 0;padding-left:22px}.lw-setup a{color:#1d5fd0}" +
    "@media(max-width:620px){.lw-choose{grid-template-columns:1fr}.lw-steps.lw-steps-4{grid-template-columns:1fr}.lw-help .hhead,.lw-help .hbody,.lw-help .hfoot{padding-left:18px;padding-right:18px}.lw-help-btn span{display:none}}";
  document.head.appendChild(hcss);
  LW.help = (title, sub, html, auto) => {
    const b = document.createElement("button"); b.className = "lw-help-btn"; b.type = "button"; b.innerHTML = "<b>?</b><span>So geht's</span>";
    const o = document.createElement("div"); o.className = "lw-help"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = '<div class="box"><div class="hhead"><div><h2>' + title + '</h2><p class="sub">' + sub + '</p></div><button type="button" class="x" aria-label="Schließen">✕</button></div><div class="hbody">' + html + '</div><div class="hfoot"><button type="button" class="ok">Alles klar!</button></div></div>';
    const close = () => o.classList.remove("on");
    const open = () => { o.classList.add("on"); const ok = o.querySelector(".ok"); if (ok) ok.focus(); };
    b.onclick = open;
    o.addEventListener("click", (e) => { if (e.target === o || e.target.closest(".x,.ok")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && o.classList.contains("on")) close(); });
    document.body.append(b, o);
    LW.openHelp = open;
    const k = "lw-help-seen" + location.pathname;
    if (auto && !LW.load(k, false)) { LW.save(k, true); setTimeout(open, 500); }
  };
  LW.setupHint = '<div class="lw-setup"><b>⚙️ Diese Seite ist noch nicht freigeschaltet.</b> Sie braucht einmalig dein Google-Script (ca. 10 Minuten, kostenlos), damit die Antworten der Lernenden bei dir ankommen. Am einfachsten sagst du Claude: <i>„Hilf mir, mein Lerngalaxie-Script einzurichten.“</i>' +
    '<ol><li>Den Code aus <a href="/demo/lib/apps-script-werkzeuge.gs" target="_blank">apps-script-werkzeuge.gs</a> auf <b>script.google.com</b> in ein neues Projekt einfügen → speichern → Funktion <b>setup</b> ausführen → Zulassen.</li>' +
    '<li>„Bereitstellen“ → Web-App (Ausführen als: Ich · Zugriff: Jeder) → die Adresse (endet auf /exec) an Claude schicken.</li>' +
    '<li>Nur für KI-Funktionen (freiwillig): Projekteinstellungen → Script-Eigenschaft <b>ANTHROPIC_API_KEY</b> selbst eintragen – nie in einen Chat.</li></ol></div>';

  /* Startauswahl Lehrkraft / Lernende + Ablauf in Schritten */
  LW.steps = (steps) => '<div class="lw-steps' + (steps.length === 4 ? " lw-steps-4" : "") + '">' + steps.map((x, i) => "<div><b>" + (i + 1) + ". " + x[0] + "</b>" + x[1] + "</div>").join("") + "</div>";
  LW.chooser = (o) => '<div class="lw-choose"><button id="lwT"><big>👩‍🏫</big><b>' + o.t + "</b><span>" + o.ts + '</span></button><button id="lwS"><big>🎒</big><b>' + o.s + "</b><span>" + o.ss + "</span></button></div>";

  /* Rechtschreibprüfung: Sprache wählbar (Deutsch / Englisch).
     LW.spell.mount({def:"en"})  → kleiner Umschalter unten rechts (unter „So geht’s“), gilt für alle Textfelder der Seite
     LW.spell.set("de")          → Sprache setzen (z. B. aus der Einstellung der Lehrkraft)
     LW.spell.select(id, val)    → <select> für Formulare der Lehrkraft
     Hinweis: Der Browser prüft nur Sprachen, deren Wörterbuch auf dem Gerät installiert ist. */
  LW.spell = (() => {
    const key = "lw-spell:" + location.pathname;
    let lang = null, btn = null, obs = null;
    const NAMES = { de: "🇩🇪 Deutsch", en: "🇬🇧 Englisch" };
    const fields = (root) => (root.querySelectorAll ? root.querySelectorAll('textarea,input[type=text],input:not([type]),[contenteditable="true"],[contenteditable=""]') : []);
    const apply = (root) => { if (!lang) return; fields(root || document).forEach((el) => { if (el.dataset.nospell != null) return; el.setAttribute("lang", lang === "de" ? "de-DE" : "en-GB"); el.spellcheck = true; }); };
    const paint = () => { if (btn) { btn.innerHTML = "<b>✓ Rechtschreibung:</b> " + NAMES[lang]; btn.title = "Rechtschreibprüfung auf " + (lang === "de" ? "Englisch" : "Deutsch") + " umstellen"; } };
    const set = (l, remember) => {
      if (l !== "de" && l !== "en") return; lang = l; if (remember) LW.save(key, l);
      apply(document);
      /* geänderte Sprache wirkt im Browser oft erst nach erneutem Fokus – aktives Feld kurz neu fokussieren */
      const a = document.activeElement; if (a && a.matches && a.matches("textarea,input,[contenteditable]")) { a.blur(); setTimeout(() => a.focus(), 0); }
      paint();
      if (!obs && window.MutationObserver) { obs = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { apply(n); if (n.matches && n.matches("textarea,input,[contenteditable]")) apply(n.parentNode || n); } }))); obs.observe(document.documentElement, { childList: true, subtree: true }); }
    };
    const mount = (o) => {
      o = o || {};
      const css = document.createElement("style");
      css.textContent = ".lw-spell{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:9990;border:0;border-radius:999px;padding:8px 14px;background:rgba(27,38,56,.86);color:#fff;font:600 13.5px system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25);transition:transform .15s}.lw-spell:hover{transform:translateY(-2px)}.lw-spell b{font-weight:800}body:has(.lw-spell) .lw-help-btn{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 48px)}@media print{.lw-spell{display:none}}";
      document.head.appendChild(css);
      btn = document.createElement("button"); btn.type = "button"; btn.className = "lw-spell";
      btn.onclick = () => set(lang === "de" ? "en" : "de", true);
      const add = () => { document.body.appendChild(btn); paint(); };
      if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
      set(LW.load(key, null) || o.def || "en");
      return btn;
    };
    const select = (id, val) => '<select id="' + id + '"><option value="en"' + (val !== "de" ? " selected" : "") + '>🇬🇧 Englisch</option><option value="de"' + (val === "de" ? " selected" : "") + ">🇩🇪 Deutsch</option></select>";
    return { mount, set: (l) => set(l, false), cfg: (l) => { if (!LW.load(key, null)) set(l, false); }, select, get: () => lang, apply };
  })();
})();
