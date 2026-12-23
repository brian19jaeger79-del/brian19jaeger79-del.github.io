/* Lerngalaxie Academy – gemeinsame Helfer für die Seiten der Lernenden
   Einbinden nach /lib/tools-config.js und /lib/lw-kit.js:
   <script src="/demo/academy/academy.js"></script>
   - merkt sich, dass dieses Gerät die Academy nutzt (Zurück-Knöpfe in Räumen führen dann hierher)
   - Tageslimit für KI-Anfragen pro Gerät (Kostenbremse; zusätzlich gilt das Tageslimit im Google-Script)
   - KI-Aufruf über die Aktion "ai" des Werkzeuge-Scripts */
(function () {
  "use strict";
  try { localStorage.setItem("lw-academy", "1"); } catch (e) {}
  const day = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const get = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && v.d === day() ? v.n : 0; } catch (e) { return 0; } };
  const set = (k, n) => { try { localStorage.setItem(k, JSON.stringify({ d: day(), n })); } catch (e) {} };

  const ACA = (window.ACA = {});
  /* Kontingente pro Gerät und Tag */
  ACA.LIMITS = { listen: 3, feedback: 12, vocab: 4 };
  ACA.left = (kind) => Math.max(0, (ACA.LIMITS[kind] || 0) - get("aca-q-" + kind));
  ACA.take = (kind) => {
    if (ACA.left(kind) <= 0 && kind === "vocab") throw new Error("Für heute sind alle " + ACA.LIMITS.vocab + " KI-Wortlisten auf diesem Gerät verbraucht. Morgen geht es weiter! (Daily limit reached.)");
    if (ACA.left(kind) <= 0) throw new Error(kind === "listen"
      ? "Für heute sind alle " + ACA.LIMITS.listen + " Hörtexte auf diesem Gerät verbraucht. Morgen geht es weiter! (Daily limit reached.)"
      : "Für heute sind alle " + ACA.LIMITS.feedback + " KI-Rückmeldungen auf diesem Gerät verbraucht. Morgen geht es weiter! (Daily limit reached.)");
    set("aca-q-" + kind, get("aca-q-" + kind) + 1);
  };
  ACA.give = (kind) => set("aca-q-" + kind, Math.max(0, get("aca-q-" + kind) - 1));

  /* KI mit JSON-Antwort – zählt gegen das Kontingent "feedback" (bei Fehlern wird zurückgegeben) */
  ACA.ai = async (system, content, maxTokens, kind) => {
    kind = kind || "feedback";
    if (!window.LW || !LW.toolsReady()) throw new Error("Die KI ist gerade nicht erreichbar.");
    ACA.take(kind);
    try {
      const j = await LW.toolsRaw("ai", {
        system, json: true, maxTokens: maxTokens || 2500,
        content: typeof content === "string" ? [{ type: "text", text: content }] : content,
      }, 150000);
      return j.json || {};
    } catch (e) { ACA.give(kind); throw e; }
  };

  ACA.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const esc = ACA.esc;

  /* Notenpunkte → Note mit + / − */
  ACA.grade = (np) => { np = Math.max(0, Math.min(15, Math.round(np))); if (np === 0) return "6"; const n = 5 - Math.floor((np - 1) / 3), r = (np - 1) % 3; return n + (r === 2 ? "+" : r === 0 ? "−" : ""); };

  /* „I / we / you“ außerhalb von Zitaten finden (Analysen werden ohne sie geschrieben) */
  ACA.pronouns = (t) => {
    const out = String(t || "").replace(/["“”„«»][^"“”„«»]*["“”„«»]/g, " ").replace(/(^|\s)'[^']{3,}'(?=[\s.,;:!?)]|$)/g, " ");
    return (out.match(/\b(I|me|my|we|us|our|ours|you|your|yours|I'm|we're|you're)\b/g) || []);
  };
  ACA.words = (t) => (String(t || "").trim().match(/\S+/g) || []).length;

  /* ---------- Schreibstation mit KI-Rückmeldung ----------
     ACA.writer(el, {
       key, task, hint, placeholder, minWords, phrases:[...], checklist:[...],
       role: "…was die KI prüfen soll…", criteria:["…", …], grade: true|false,
       context: () => "Text/Material für die KI", images: () => [dataURL], pronounCheck: true
     }) */
  ACA.FB_LANG = (() => { try { return localStorage.getItem("aca-fb-lang") || "en"; } catch (e) { return "en"; } })();
  ACA.writer = (el, c) => {
    const key = "aca-draft-" + c.key;
    el.innerHTML =
      (c.task ? '<div class="tip"><b>📋 Task:</b> ' + c.task + "</div>" : "") +
      (c.hint ? '<details class="help"><summary>💡 So gehst du vor</summary>' + c.hint + "</details>" : "") +
      (c.checklist ? '<details class="help"><summary>✅ Checkliste</summary><ul style="margin:6px 0 0">' + c.checklist.map((x) => "<li>" + x + "</li>").join("") + "</ul></details>" : "") +
      (c.phrases ? '<details class="help"><summary>🧰 Formulierungshilfen (antippen = einfügen)</summary><div class="phrases">' + c.phrases.map((p) => '<button type="button">' + esc(p) + "</button>").join("") + "</div></details>" : "") +
      '<textarea class="w-txt" spellcheck="true" lang="en" placeholder="' + esc(c.placeholder || "Write here …") + '" style="min-height:' + (c.minWords > 150 ? 320 : 170) + 'px"></textarea>' +
      '<div class="counter"><span class="w-pr"></span> <span class="w-wc"></span></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn gold w-go" type="button">🤖 Rückmeldung holen</button>' +
      '<label class="small muted" style="display:inline-flex;gap:6px;align-items:center">Feedback auf <select class="w-lang" style="width:auto;padding:6px 10px;font-size:15px"><option value="en">Englisch</option><option value="de">Deutsch</option></select></label>' +
      '<span class="small muted w-left"></span></div><div class="w-out"></div>';
    const ta = el.querySelector(".w-txt"), out = el.querySelector(".w-out"), go = el.querySelector(".w-go"), lang = el.querySelector(".w-lang");
    lang.value = ACA.FB_LANG;
    lang.onchange = () => { ACA.FB_LANG = lang.value; try { localStorage.setItem("aca-fb-lang", lang.value); } catch (e) {} };
    try { ta.value = localStorage.getItem(key) || ""; } catch (e) {}
    const paint = () => {
      const w = ACA.words(ta.value), p = c.pronounCheck === false ? [] : ACA.pronouns(ta.value);
      el.querySelector(".w-wc").textContent = w + " words" + (c.minWords ? " (aim: " + c.minWords + "+)" : "");
      el.querySelector(".w-pr").innerHTML = p.length ? '<span style="color:#b3261e;font-weight:800">⚠️ ' + p.length + "× " + esc([...new Set(p)].join(", ")) + " – in an analysis better: the author, the reader, people …</span> ·" : "";
      el.querySelector(".w-left").textContent = "Heute noch " + ACA.left("feedback") + " Rückmeldungen";
    };
    ta.oninput = () => { paint(); try { localStorage.setItem(key, ta.value); } catch (e) {} };
    paint();
    el.querySelectorAll(".phrases button").forEach((b) => b.onclick = () => {
      const s = ta.selectionStart || ta.value.length, txt = b.textContent.replace(/…/g, " ");
      ta.value = ta.value.slice(0, s) + (s && !/\s$/.test(ta.value.slice(0, s)) ? " " : "") + txt + ta.value.slice(s);
      ta.focus(); ta.selectionStart = ta.selectionEnd = s + txt.length + 1; ta.oninput(); if (window.LW) LW.sfx.tap();
    });
    go.onclick = async () => {
      const txt = ta.value.trim();
      if (ACA.words(txt) < Math.min(12, c.minWords || 12)) { out.innerHTML = '<div class="warn">✍️ Schreib erst ein bisschen mehr – dann lohnt sich die Rückmeldung.</div>'; return; }
      go.disabled = true;
      out.innerHTML = '<div class="loader"><div class="orb"></div><div><b>Mission Control liest deinen Text …</b><br><span class="muted small">ca. 15–40 Sekunden</span></div></div>';
      const en = ACA.FB_LANG !== "de";
      const sys = "You are a friendly, precise English teacher at a German Berufskolleg / gymnasiale Oberstufe (NRW Abitur standards) giving formative feedback to a student who practises on their own. " +
        c.role + " " +
        "House rules of this teacher (always apply): An analysis never starts with TATT (title, author, text type, date) – the introduction of an analysis starts directly with a thesis. A good thesis says WHAT the author thinks/wants (intention, view) AND HOW this becomes visible (main means of language and/or structure). " +
        "Analysis paragraphs follow PEEL (Point – Evidence – Explanation – Link). Quotations are short, integrated into the student's sentence and have line references, e.g. (l. 12) or (ll. 4–6). " +
        "In analyses students never use 'I', 'we/our/us' or 'you' (no including the reader); instead 'the reader', 'people', 'the author'. Use the present tense. Naming a device is not enough – its effect/function must be explained. " +
        "Judge ONLY what the student actually wrote; be encouraging but honest; never rewrite the whole text. " +
        "Criteria to rate (green = good, amber = partly, red = missing/wrong): " + c.criteria.map((x, i) => (i + 1) + ". " + x).join(" ") + " " +
        (c.grade ? "Also estimate the level as Notenpunkte 0–15 for German Oberstufe (be realistic; a short or incomplete text cannot get high points). " : "") +
        "Write ALL feedback text in " + (en ? "simple, clear English (B2)" : "German, du-Form, freundlich") + ". " +
        'Answer ONLY with JSON: {"summary":"1–2 sentences","criteria":[{"name":"short name","rating":"green|amber|red","comment":"1–2 sentences, concrete, quote the student where useful"}],' +
        '"strengths":["…"],"next":["2–3 concrete next steps"],"fix":[{"before":"exact short excerpt from the student text","after":"improved version","why":"short reason"}]' +
        (c.grade ? ',"np":9' : "") + (c.model ? ',"model":"' + c.model + '"' : "") + "} – give 1–3 items in fix (language or analysis), only real problems.";
      const content = [];
      (c.images ? c.images() : []).forEach((d) => content.push({ type: "image", data: d }));
      content.push({ type: "text", text: (c.context ? "MATERIAL:\n" + c.context() + "\n\n" : "") + "TASK: " + (c.taskPlain || String(c.task || "").replace(/<[^>]+>/g, "")) + "\n\nSTUDENT TEXT:\n" + txt.slice(0, 9000) });
      try {
        const j = await ACA.ai(sys, content, 2600);
        render(j);
        if (window.LW) LW.sfx.good();
      } catch (e) { out.innerHTML = '<div class="err">⚠️ ' + esc(e.message || e) + "</div>"; if (window.LW) LW.sfx.bad(); }
      finally { go.disabled = false; paint(); }
    };
    function render(j) {
      const dot = (r) => '<span class="dot ' + (r === "green" ? "g" : r === "red" ? "r" : "") + '"></span>';
      let h = '<div class="fb">';
      if (c.grade && j.np != null) h += '<div class="score"><big>' + Math.round(j.np) + ' NP</big><div><b>≈ Note ' + ACA.grade(j.np) + '</b><br><small>Grobe Einschätzung der KI – deine Lehrkraft bewertet genauer.</small></div></div>';
      if (j.summary) h += '<p style="margin:14px 0 0;font-weight:700">' + esc(j.summary) + "</p>";
      h += '<div class="crit">' + (j.criteria || []).map((x) => "<div>" + dot(x.rating) + "<span><b>" + esc(x.name) + "</b><br>" + esc(x.comment) + "</span></div>").join("") + "</div>";
      if ((j.strengths || []).length) h += '<div class="ok"><b>👍 Stark:</b> ' + j.strengths.map(esc).join(" · ") + "</div>";
      if ((j.fix || []).length) h += "<h3>🔧 Besser so</h3>" + j.fix.map((f) => '<div class="better"><s>' + esc(f.before) + "</s><br>→ <ins>" + esc(f.after) + '</ins><br><span class="small muted">' + esc(f.why || "") + "</span></div>").join("");
      if ((j.next || []).length) h += '<div class="tip"><b>🚀 Next steps:</b><ul style="margin:6px 0 0">' + j.next.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></div>";
      if (j.model) h += '<details class="help"><summary>⭐ Beispiel (erst selbst verbessern, dann aufklappen)</summary><p style="margin:8px 0 0">' + esc(j.model) + "</p></details>";
      out.innerHTML = h + "</div>";
      out.scrollIntoView({ behavior: "smooth", block: "start" });
      /* Sternenstaub nur für ernsthafte Versuche: Mindestlänge fast erreicht und nicht alles „rot“ */
      const cr = j.criteria || [];
      ACA.weak = (c.minWords && ACA.words(ta.value) < c.minWords * .6) || (j.np != null && +j.np < 3) || (cr.length > 0 && cr.every((x) => x.rating === "red"));
      if (c.onDone) c.onDone(j);
      ACA.weak = false;
    }
    return { get value() { return ta.value; }, set value(v) { ta.value = v; ta.oninput(); } };
  };
})();
