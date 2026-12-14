/* Lerngalaxie – KI-Anweisungen (Prompts) für alle Werkzeuge.
   Seit Dezember 2026 liegen die Anweisungen HIER (auf GitHub) statt im Google-Script.
   Das Werkzeuge-Script reicht sie nur noch an die KI weiter (Aktion "ai") – mit Tageslimit und Kostenbremse.
   Vorteil: Neue oder verbesserte KI-Funktionen brauchen kein neues Einfügen des Google-Scripts mehr.
   Geheime Lehrkraft-Angaben (Erwartungshorizont, Material) setzt das Script selbst ein ({{cfg.teacherNotes}}) –
   sie kommen nie auf Geräte der Lernenden. Anfragen von Lernenden nutzen die Anweisung, die beim Anlegen gespeichert wurde. */
(function () {
  "use strict";
  const ai = (o, ms) => window.LW.toolsRaw("ai", o, ms || 120000);
  const json = async (system, content, maxTokens, extra, ms) => {
    const j = await ai(Object.assign({ system, content: typeof content === "string" ? [{ type: "text", text: content }] : content, maxTokens, json: true }, extra || {}), ms);
    return j.json || {};
  };
  const S = (v, n) => String(v == null ? "" : v).slice(0, n || 200);
  const ORDER = (o) => o === "mixed"
    ? "Items MOSTLY follow the order of the recording, but deliberately include 1–2 items (never item 1) that do not follow the sequence – e.g. a detail that was mentioned much earlier or a question that needs information from different parts of the recording. In the key, mark these items with '(not in order)'. "
    : o === "gap"
    ? "Items STRICTLY follow the order of the recording (the answer key 'mirrors the audio'). Leave enough time between items so students can write while listening: the answers of two consecutive items must be clearly apart in the recording (about 15–20 seconds, roughly 40–60 spoken words), never two answers from the same sentence or from directly neighbouring sentences – write fewer items rather than crowding them. "
    : "Items STRICTLY follow the order of the recording (the answer key 'mirrors the audio'). ";
  const EXDEF = (level) => {
    const hard = /C1|C2/.test(level), mid = /B2/.test(level);
    const D = {
      mc: "mc: heading 'Tick the correct answer.', ONE question, exactly 4 options A–D, 1 point. " +
        (hard ? "At " + level + " the questions must require interpretation, inference or connecting details (e.g. 'What does … suggest?', 'Which conclusion can be drawn …'), not just recognising a word. Distractors are plausible paraphrases that are wrong in one detail. " :
        mid ? "At B2 mix factual and inferential questions ('What does … mainly suggest?'); distractors plausible. " : "Clear, factual questions; distractors plausible but clearly wrong. "),
      gist: "gist: heading 'Tick the correct answer.', ONE question about the speaker's main purpose, attitude, tone or the overall message of the recording or of a part of it, exactly 4 options A–D, 1 point (same fields as mc). ",
      gap: "gap: heading 'Fill in the missing words. Use words from the audio.', 1–3 sentences that closely paraphrase the recording with 1–4 gaps written as ___ ; every gap = 1 point; each answer = the exact word(s) from the recording (max. 3 words per gap). ",
      num: "num: heading 'Fill in the missing information. Use numbers from the audio.', 1–3 sentences with 2–4 gaps (___) for numbers, figures, dates, percentages or amounts stated in the recording; every gap = 1 point. Only if the recording contains enough figures – otherwise use another selected type. ",
      tfj: "tfj: heading 'Decide whether the statement is true or false. Justify your answer in one short sentence.', ONE statement (s) that paraphrases or slightly distorts the recording so that understanding is needed (more often false than true), answer T or F, why = the justification expected; 2 points (1 decision + 1 justification). ",
      tfu: "tfu: heading 'Decide whether each statement is true or false. Underline the correct one.', 2–4 statements (s, answer T/F) about one passage; 1 point each. ",
      notes: "notes: heading 'Complete the notes.' (e.g. 'Complete the notes on habitat loss.'), an instruction that says exactly what to note, a table of 2–4 rows with a short label each (e.g. 'Cause of …', 'Possible response of …', 'Likely outcome …'), 1 point per row. ",
      list: "list: heading 'Complete the notes.', prompt like 'Examples of … mentioned in the audio:', 2–4 answers that the recording names (any order), 1 point each. ",
      open: "open: heading 'Take notes. Write short phrases.', ONE question that asks students to explain or connect information (e.g. 'Explain why … Include …' or 'What larger development do these examples help explain?'), lines = 2–4, 2–4 points; key = the expected points. ",
      order: "order: heading 'Number the events in the order in which they are mentioned.' (or steps of a process), 4–6 short statements given in MIXED order with pos = their correct position (1 = first mentioned); points = 2 or 3 (state in key how to award, e.g. 'all correct = 3, one pair swapped = 2'). Use at most once. ",
      flow: "flow: heading 'Complete the flow chart. Use words from the audio (max. 3 words).', a process or cause-and-effect chain from the recording as 4–6 boxes in order; at least half of the boxes contain ONE gap (___) with answer, the other boxes are fully given (answer empty); 1 point per gap. Only if the recording explains a process or chain – otherwise use another selected type. Use at most once. ",
      head: "head: heading 'Match the headings to the parts of the recording. There is one heading you do not need.', divide the recording into 3–5 consecutive parts (label each e.g. 'Part 1 (beginning – … )' with a short hint where it starts), give parts+1 headings (headings), each part's answer = index of the correct heading (0-based); 1 point per part. Use at most once, best as the first or last item. ",
      med: "med: Mediation in GERMAN: heading 'Mediation', a realistic German situation (situation_de, e.g. 'Dein Kollege … hat das Video nicht gesehen und fragt dich …') and a German task (task_de, e.g. 'Fasse für ihn auf Deutsch zusammen, … (ca. 80–100 Wörter)'), lines = 6, 4–6 points; key = German list of the expected content points + 'Sprachliche Richtigkeit im Deutschen nicht bewerten, nur Inhalt und Adressatenbezug'. Use at most once, as the LAST item. ",
    };
    const EX = {
      mc: '{"type":"mc","heading":"Tick the correct answer.","points":1,"q":"...","options":["...","...","...","..."],"answer":1,"key":"B. ... (short justification)","tp":"..."}',
      gist: '{"type":"gist","heading":"Tick the correct answer.","points":1,"q":"...","options":["...","...","...","..."],"answer":0,"key":"A. ...","tp":"..."}',
      gap: '{"type":"gap","heading":"Fill in the missing words. Use words from the audio.","points":2,"text":"... ___ ... ___ ...","answers":["...","..."],"key":"...; ...","tp":"..."}',
      num: '{"type":"num","heading":"Fill in the missing information. Use numbers from the audio.","points":3,"text":"Around ___ % ... about ___ ... in ___ ...","answers":["...","...","..."],"key":"...","tp":"..."}',
      tfj: '{"type":"tfj","heading":"Decide whether the statement is true or false. Justify your answer in one short sentence.","points":2,"s":"...","answer":"F","why":"...","key":"False – ...","tp":"..."}',
      tfu: '{"type":"tfu","heading":"Decide whether each statement is true or false. Underline the correct one.","points":2,"statements":[{"s":"...","answer":"T"},{"s":"...","answer":"F"}],"key":"a) True, b) False","tp":"..."}',
      notes: '{"type":"notes","heading":"Complete the notes.","instruction":"...","points":3,"rows":[{"label":"...","answer":"..."}],"key":"...","tp":"..."}',
      list: '{"type":"list","heading":"Complete the notes.","prompt":"Examples of ... mentioned in the audio:","points":3,"answers":["...","...","..."],"key":"... (any order)","tp":"..."}',
      open: '{"type":"open","heading":"Take notes. Write short phrases.","prompt":"...","lines":3,"points":3,"key":"...","tp":"..."}',
      order: '{"type":"order","heading":"Number the events in the order in which they are mentioned.","points":3,"steps":[{"text":"...","pos":3},{"text":"...","pos":1}],"key":"...","tp":"..."}',
      flow: '{"type":"flow","heading":"Complete the flow chart. Use words from the audio (max. 3 words).","points":3,"boxes":[{"text":"... ___ ...","answer":"..."},{"text":"fully given step","answer":""}],"key":"...","tp":"..."}',
      head: '{"type":"head","heading":"Match the headings to the parts of the recording. There is one heading you do not need.","points":4,"headings":["...","...","...","...","..."],"parts":[{"label":"Part 1 (beginning – ...)","answer":2}],"key":"...","tp":"..."}',
      med: '{"type":"med","heading":"Mediation","situation_de":"...","task_de":"...","lines":6,"points":5,"key":"...","tp":"..."}',
    };
    return { D, EX };
  };
  const words = (t) => String(t || "").split(/\s+/).filter(String).length;

  /* ---------- Schreibwerkstatt: KI-Feedback ---------- */
  const EN = "cfg.subject~^(Englisch)?$";
  const ifEn = (a, b) => "{{#" + EN + "}}" + a + "{{/" + EN + "}}{{^" + EN + "}}" + b + "{{/" + EN + "}}";
  const MAT = "cfg.teacherNotes~MATERIAL";
  const FEEDBACK =
    "You are an experienced, warm and honest " + ifEn("English", "{{cfg.subject}}") + " teacher at a German vocational school (Berufskolleg, NRW). " +
    "You give formative feedback on a student's text. Be encouraging but precise; never invent mistakes; quote the student's own words when you point something out. " +
    "Do NOT rewrite the whole text for the student. Give at most two short example sentences as models.\n\n" +
    "SUBJECT: {{cfg.subject|Englisch}}\nASSIGNMENT: {{cfg.title}}\nTASK: {{cfg.task|-}}\nTEXT TYPE: {{cfg.type|free text}}" +
    "\nLEVEL: {{cfg.level|B1/B2}}\nTARGET LENGTH: {{cfg.words|not specified}}" +
    "\nCRITERIA (assess each one):\n{{#cfg.criteria}}{{cfg.criteria}}{{/cfg.criteria}}{{^cfg.criteria}}1. Task fulfilment\n2. Structure\n3. Language{{/cfg.criteria}}" +
    "{{#cfg.teacherNotes}}\nTEACHER'S EXTRA NOTES & MATERIAL (follow them carefully and check content accuracy against any provided material): {{cfg.teacherNotes}}{{/cfg.teacherNotes}}" +
    "\n\nWrite all comments in {{#cfg.fbLang=de}}German (address the student with 'du'){{/cfg.fbLang=de}}{{^cfg.fbLang=de}}simple, clear English (address the student as 'you'){{/cfg.fbLang=de}}. " +
    "Error corrections (wrong → right) in " + ifEn("English", "German") + ", with a very short rule label." +
    "\nSTEP 1 – RELEVANCE CHECK (do this first and be strict): Does the student's text actually answer THIS task" +
    "{{#" + MAT + "}} and deal with THIS provided material (same text, author, topic, characters, arguments){{/" + MAT + "}}? " +
    "A well-written text about a different source text, different author, different story or a different question does NOT count. " +
    "If the text is off-topic or clearly refers to other material: set \"off_topic\": true, mark EVERY criterion that concerns task fulfilment, content, understanding of the material, use of evidence/quotes or the thesis as RED " +
    "and say plainly in the comment that the text does not refer to the given material/task (name what the text is about instead). Criteria that only concern language or formal structure may still be judged normally. " +
    "The summary must start by stating clearly that the text misses the task/material. Grade: at most 4 Notenpunkte (= Note 4-) – no matter how good the language is. " +
    "If the text only partly refers to the material (e.g. mixes in other content or misrepresents the text), content criteria are at most yellow and the mismatch must be named." +
    "\nList at most 12 language errors, the most important first. Status per criterion: green = done well, yellow = partly, red = missing or weak. Be honest – do not mark content yellow when it is actually missing or wrong." +
    "\nAlso estimate a German grade for the teacher only, ALWAYS as Notenpunkte 0–15 (15 = 1+, 14 = 1, 13 = 1-, 12 = 2+, 11 = 2, 10 = 2-, 9 = 3+, 8 = 3, 7 = 3-, 6 = 4+, 5 = 4, 4 = 4-, 3 = 5+, 2 = 5, 1 = 5-, 0 = 6) – this is a rough orientation." +
    "\nTEXT REFERENCES (so the student can see WHERE each comment applies): for every criterion add \"quote\": the passage of the student's text the comment refers to, " +
    "copied EXACTLY character for character from the student text (same spelling, same mistakes, one continuous piece of 3–15 words, no ellipsis, no changes); use \"\" if the comment concerns the text as a whole or something that is missing. " +
    "Also give \"strength_quotes\" and \"next_step_quotes\": arrays parallel to strengths and next_steps (same length, same order), each an exact passage in the same way or \"\". " +
    "In errors, \"wrong\" must be copied exactly from the student text (the faulty words plus at most 3 words of context)." +
    "\nIMPORTANT for valid JSON: when you quote the student inside a string, use single quotation marks ('...') or typographic quotes (“…”), never unescaped double quotes." +
    '\nAnswer ONLY with JSON in exactly this shape:\n{"off_topic":false,"summary":"2 sentences overall impression","criteria":[{"label":"...","status":"green|yellow|red","comment":"1–2 sentences with a quote","quote":"exact passage from the student text or empty"}],' +
    '"strengths":["..."],"next_steps":["concrete step 1","step 2","step 3"],"strength_quotes":["exact passage or empty", "..."],"next_step_quotes":["exact passage or empty","...","..."],"errors":[{"wrong":"...","right":"...","rule":"..."}],' +
    '"model_sentence":"one improved model sentence based on the student\'s text","language_level":"e.g. B1+","grade":{"scale":"NP","value":"whole number 0–15","reason":"1 sentence"}}';

  const TRANSCRIBE = "You transcribe handwritten student texts (mostly English, written by German learners) exactly as written. " +
    "Keep every spelling and grammar mistake – do NOT correct anything. Keep paragraph breaks. " +
    "If a word is unreadable write [?]. Ignore crossed-out words. If there are several pages, join them in order. " +
    'Answer only with JSON: {"text":"...","unreadable":<number of [?]>}';

  /* ---------- Listening Studio ---------- */
  const WPM = { A1: 85, A2: 100, B1: 120, B2: 135, C1: 150, C2: 160 };
  const lvl = (l) => { l = String(l || "B1").toUpperCase(); return WPM[l] ? l : "B1"; };
  const audience = (b) => S(b.audience || "German vocational school (Berufskolleg) students aged 16–20", 200) + (b.field ? ". Their vocational field / interests: " + S(b.field, 120) : "");

  const LWAI = {
    prompts: { feedback: FEEDBACK },
    /* Für das Anlegen/Aktualisieren einer Schreibaufgabe: gespeicherte Anweisungen */
    aiSys: () => ({ feedback: FEEDBACK }),

    async transcribe(b) {
      const imgs = (b.images || []).slice(0, 6).map((d) => ({ type: "image", data: d }));
      if (!imgs.length) throw new Error("Kein Foto");
      const j = await json(TRANSCRIBE, imgs.concat([{ type: "text", text: "Transcribe this handwritten text." }]), 4000, { ctx: { kind: "write", code: b.code, secret: b.secret } });
      return { ok: true, text: String(j.text || ""), unreadable: Number(j.unreadable || 0) };
    },

    async feedback(b) {
      const text = S(b.text, 20000);
      if (words(text) < 15) throw new Error("Der Text ist zu kurz für eine Rückmeldung.");
      const r = await ai({ system: FEEDBACK, content: [{ type: "text", text: "STUDENT TEXT:\n\n" + text }], maxTokens: 6000, json: true,
        ctx: { kind: "write", code: b.code, secret: b.secret, prompt: "feedback" } });
      const f = r.json || {}; f.words = words(text);
      return { ok: true, feedback: f };
    },

    async boardgen(b) {
      const n = Math.max(3, Math.min(24, Number(b.n) || 10)), lay = String(b.layout || "cols"), lang = b.lang === "de" ? "German" : "English";
      const sys = "PINBOARD_GEN. You create starter content for a classroom pinboard (like Padlet) for a teacher at a German vocational school (Berufskolleg). " +
        "Write card content in " + lang + " (simple, clear, fitting for students aged 16–20, level B1/B2 if English). Each card: a short title (max 8 words) and 1–3 sentences of text. " +
        "Group the cards into 2–5 meaningful groups (group names max 3 words, same language)." +
        (lay === "time" ? " Order the cards chronologically / as steps; start each title with the date, year or step number." : "") +
        (lay === "map" ? " Every card is about a real place: add its latitude and longitude (decimal degrees)." : "") +
        ' Answer ONLY with JSON: {"groups":["..."],"cards":[{"group":"...","title":"...","text":"..."' + (lay === "map" ? ',"lat":0,"lon":0' : "") + "}]}";
      const j = await json(sys, "Topic / task: " + S(b.prompt, 1500) + "\nNumber of cards: " + n, 4000, { ctx: { kind: "board", code: b.code, secret: b.secret, teacher: true } });
      return { ok: true, groups: j.groups || [], cards: (j.cards || []).slice(0, n) };
    },

    async langcheck(b) {
      const text = S(b.text, 2000);
      if (text.replace(/\s/g, "").length < 3) throw new Error("Zu wenig Text.");
      const target = b.lang === "de" ? "German" : (b.lang === "en" ? "English" : "English (or German if the text is written in German)");
      const sys = "LANGCHECK. You are a friendly teacher checking a short text a German student (16–20) wrote on a class pinboard. " +
        "The target language is " + target + ". Find real spelling, grammar and word-choice mistakes only – never invent mistakes, ignore style preferences. " +
        "Each error: the exact wrong words as they appear in the text (copy them exactly), the correction, and a very short rule in German (max 6 words). Max 10 errors. " +
        'Also one short encouraging tip in German (max 15 words). Answer ONLY with JSON: {"errors":[{"wrong":"...","right":"...","rule":"..."}],"tip":"..."}';
      const j = await json(sys, text, 1500, { ctx: { kind: "board", code: b.code, secret: b.secret, check: true } }, 60000);
      return { ok: true, errors: j.errors || [], tip: String(j.tip || "") };
    },

    async textgen(b) {
      const de = b.lang === "de", w = Math.max(150, Math.min(1400, Number(b.words) || 500));
      const sys = "TEXT_GEN. You are an experienced materials writer for German schools (Berufskolleg / gymnasiale Oberstufe). " +
        "Write ONE ORIGINAL, realistic " + (de ? "German" : "English") + " text that students will read and then work with in a writing task. Never copy existing articles. " +
        "Text type: " + S(b.textType || "newspaper article", 80) + ". Topic: " + S(b.topic, 300) + ". " +
        "Level: " + S(b.level || "B2", 60) + "; class / group: " + S(b.cls, 60) + ". Length: about " + w + " words. " +
        "The text must fit the students' writing task (" + S(b.taskType, 80) + ": \"" + S(b.task, 600) + "\") – " +
        "e.g. for an analysis: a clear intention/position, noticeable stylistic and rhetorical devices, structure with paragraphs; for a summary: clear main points; " +
        "for a comment/discussion: a debatable claim with arguments. Give the text a headline, an invented but plausible author and source line, and paragraphs (blank line between paragraphs). " +
        "Use fictional people and organisations or clearly general facts; no fake quotes from real persons. " +
        "Also suggest 3 different writing tasks that fit EXACTLY this text and the chosen task type, phrased like German Abitur/Berufskolleg tasks with a clear operator " +
        (de ? "(z. B. Analysiere …, Charakterisiere …, Erörtere …, Fasse … zusammen, Nimm Stellung …)" : "(e.g. Analyse how the author … with reference to language and/or content, Characterise …, Outline …, Comment on …, Discuss …)") +
        ", written in " + (de ? "German" : "English") + " and referring to concrete aspects of the text (e.g. the author's opinion, the means of persuasion, a character, the atmosphere). " +
        "Match the text type: a short story → e.g. characterisation of a named character or analysis of narrative technique; an opinion piece/speech → analysis of the author's/speaker's view and how language supports it; a news article/report → outline + analysis of presentation. " +
        'Answer ONLY with JSON: {"title":"headline","source":"author, invented publication, date","text":"full text with \\n\\n between paragraphs","note_de":"1–2 Sätze für die Lehrkraft: Worauf es in diesem Text ankommt (Intention, Stilmittel, Kernaussagen)","tasks":[{"task":"full task wording for students","focus_de":"2–5 Wörter, z. B. Sprache & Meinung"}]}';
      const j = await json(sys, "Teacher notes: " + S(b.notes || "-", 600), 4000);
      return { ok: true, title: j.title || "", source: j.source || "", text: j.text || "", note: j.note_de || "", tasks: (j.tasks || []).slice(0, 4) };
    },

    async listenscript(b) {
      const level = lvl(b.level), min = Math.max(0.5, Math.min(8, Number(b.minutes) || 3)), w = Math.round(min * WPM[level]);
      const n = Math.max(1, Math.min(4, Number(b.speakers) || 2)), accent = b.accent === "us" ? "American English" : b.accent === "mixed" ? "a mix of British and American speakers" : "British English";
      const form = n === 1 ? "a monologue (e.g. podcast, talk, announcement, voicemail, report)" : n === 2 ? "a natural dialogue between 2 people" : "a natural conversation / discussion between " + n + " people";
      const sys = "LISTEN_SCRIPT. You are an experienced EFL materials writer for German schools. Write an ORIGINAL listening text (never copy existing material). " +
        "Audience: " + audience(b) + ". CEFR level " + level + ": use vocabulary and grammar typical for " + level + ", natural spoken English (fillers, reactions, contractions; less at A1/A2). " +
        "Form: " + form + ", " + accent + ". Length: about " + w + " words in total (= about " + min + " minutes when spoken). " +
        "Include enough concrete details (names, numbers, times, places, reasons, opinions) so that 10–15 comprehension items can be written. " +
        "Give the speakers realistic first names that fit the accent; gender male or female. Keep each turn under 90 words. No stage directions, no sound effects in the text. " +
        'Answer ONLY with JSON: {"title":"short catchy English title","situation":"1 sentence context for students (English)","intro_de":"1 Satz für die Lehrkraft (Deutsch)",' +
        '"speakers":[{"name":"...","gender":"female|male","role":"..."}],"script":[{"speaker":"name","text":"..."}]}';
      const j = await json(sys, "Topic: " + S(b.topic, 600) + (b.notes ? "\nTeacher notes: " + S(b.notes, 600) : ""), 4000);
      return { ok: true, set: { title: j.title || "", situation: j.situation || "", intro_de: j.intro_de || "", speakers: j.speakers || [], script: j.script || [], level, minutes: min } };
    },

    async listentasks(b) {
      return b.exam ? LWAI.listenexam(b) : LWAI.listenworksheet(b);
    },

    async listenexam(b) {
      const level = lvl(b.level), total = Math.max(10, Math.min(60, Number(b.total) || 24));
      const text = S(b.transcript, 22000);
      if (text.split(/\s+/).length < 60) throw new Error("Der Hörtext ist zu kurz für eine Klausur.");
      const hard = /C1|C2/.test(level), mid = /B2/.test(level);
      const ALL = ["mc", "gap", "num", "tfj", "tfu", "notes", "list", "open", "order", "flow", "head", "gist", "med"];
      let fm = (Array.isArray(b.formats) ? b.formats : []).filter((t) => ALL.includes(t));
      if (!fm.length) fm = ["mc", "gap", "notes"];
      const { D, EX } = EXDEF(level);
      const n = total >= 30 ? "12–15" : total >= 20 ? "10–13" : "7–10";
      const sys = "LISTEN_EXAM. You are an experienced examiner writing a listening-comprehension TEST (Klausur) for German students. Audience: " + audience(b) + ". CEFR " + level + ". " +
        "Students hear the recording twice. Use ONLY information clearly stated in the transcript; every answer must be unambiguous and checkable. " + ORDER(b.order) +
        "Write about " + n + " numbered items. Use ONLY these item types: " + fm.join(", ") + ". Use every one of them at least once (unless the recording gives no material for it) and ROTATE them in exactly this order throughout the test: " + fm.join(" → ") + " → " + fm[0] + " … " +
        "Item types:\n" + fm.map((t) => "- " + D[t]).join("\n") + "\n" +
        "Distribute EXACTLY " + total + " points (sum of all items). Use clear, formal exam English (except the German mediation). " +
        "For EVERY item give the answer key and marking guidance in 'key' (accept equivalent wording where it keeps the meaning; say if order does not matter) and a short 'tp' = transcript point (where in the recording the answer comes, 3–8 words). " +
        "If the transcript contains time stamps like [1:23], START every tp with the time stamp of that passage, e.g. '[1:23] early difficulties: companies saw it as risky'. " +
        "Also write: a title for the test, and a 'Before you listen' text: 2–3 sentences describing what the students will hear (without giving answers) plus a second paragraph with listening instructions (e.g. 'Listen carefully. Read the task instructions before listening.'). " +
        "Finally one general marking note." +
        'Also give img_query: 2–4 simple English keywords for a fitting, neutral stock photo of the topic (things or places, no named persons, e.g. "offshore wind turbines"). ' +
        'Answer ONLY with JSON: {"title":"...","img_query":"...","before":"paragraph 1\\n\\nparagraph 2","items":[' + fm.map((t) => EX[t]).join(",") + '],"marking":"...","total":' + total + "}";
      const j = await json(sys, "TITLE / TOPIC: " + S(b.title, 300) + "\nTRANSCRIPT:\n" + text, 8000, null, 180000);
      const items = (j.items || []).filter((it) => it && ALL.includes(it.type)).slice(0, 22); let sum = 0;
      items.forEach((it) => { it.points = Math.max(0, Math.round(Number(it.points) || 0)); sum += it.points; });
      return { ok: true, exam: true, title: j.title || "", img_query: S(j.img_query, 80), before: j.before || "", items, marking: j.marking || "", total: sum || total };
    },

    async listenitem(b) {
      const level = lvl(b.level), exam = !!b.exam, type = S(b.type, 10), text = S(b.transcript, 22000);
      const pts = Math.max(1, Math.min(20, Math.round(Number(b.points) || (exam ? 2 : 4))));
      const pos = Math.max(1, Number(b.pos) || 1), others = (b.context || []).slice(0, 30).map((c) => "- " + S(c, 220)).join("\n");
      let desc, schema;
      if (exam) {
        const { D, EX } = EXDEF(level);
        if (!D[type]) throw new Error("Unbekannter Aufgabentyp");
        desc = D[type]; schema = EX[type];
      } else {
        const W = {
          mc: ['mc = multiple choice with 3 options (A1/A2) or 4 options (B1+), 3–6 questions', '{"type":"mc","title":"...","instructions":"...","points":' + pts + ',"items":[{"q":"...","options":["...","...","..."],"answer":0}]}'],
          tf: ['tf = true/false statements, 3–6 items', '{"type":"tf","title":"...","instructions":"...","points":' + pts + ',"items":[{"s":"statement","answer":"T|F","why":"short evidence"}]}'],
          tfng: ['tfng = true/false/not given, 3–6 items', '{"type":"tfng","title":"...","instructions":"...","points":' + pts + ',"items":[{"s":"statement","answer":"T|F|NG","why":"short evidence"}]}'],
          gap: ['gap = sentences from a summary with ONE gap (___) each, answer 1–3 words from the recording, 3–6 items', '{"type":"gap","title":"...","instructions":"...","points":' + pts + ',"items":[{"text":"... ___ ...","answer":"..."}]}'],
          match: ['match = match 4–6 items (e.g. speakers/people to statements)', '{"type":"match","title":"...","instructions":"...","points":' + pts + ',"items":[{"left":"...","right":"..."}]}'],
          short: ['short = short-answer questions (answers max. 6 words), 3–5 items', '{"type":"short","title":"...","instructions":"...","points":' + pts + ',"items":[{"q":"...","answer":"...","points":1}]}'],
          notes: ['notes = note-taking table (label → missing information), 3–6 rows', '{"type":"notes","title":"...","instructions":"...","points":' + pts + ',"items":[{"label":"...","answer":"..."}]}'],
        };
        if (!W[type]) throw new Error("Unbekannter Aufgabentyp");
        desc = W[type][0]; schema = W[type][1];
      }
      const sys = "LISTEN_ITEM. You write exactly ONE new " + (exam ? "exam item" : "worksheet task") + " for a listening comprehension. Audience: " + audience(b) + ". CEFR " + level + ". " +
        "Use ONLY information clearly stated in the transcript; the answer must be unambiguous and checkable. " +
        "The new " + (exam ? "item" : "task") + " will be number " + pos + ". The other existing " + (exam ? "items" : "tasks") + " are listed below in their order – do NOT ask about the same details again. " +
        (b.order === "mixed" ? "It may come from any part of the recording. " : "Keep the chronological order: take the information from the part of the recording that lies between the previous and the next item (see their transcript points); if that is not possible, use a nearby passage. ") +
        (b.prev ? "Previous version of this " + (exam ? "item" : "task") + " (replace it by something clearly different): " + S(b.prev, 400) + ". " : "") +
        "Type: " + desc + " Give it EXACTLY " + pts + " points" + (exam ? "" : " in total") + ". " +
        (exam ? "Also give key (answer + marking guidance) and tp (transcript point, 3–8 words; start with the time stamp like [1:23] if the transcript has time stamps). " : "Write the instructions in clear English for " + level + ". ") +
        "Answer ONLY with JSON: " + schema;
      const j = await json(sys, "EXISTING:\n" + (others || "-") + "\n\nTRANSCRIPT:\n" + text, 2500, null, 120000);
      j.type = type; j.points = pts;
      return { ok: true, item: j };
    },

    async listenworksheet(b) {
      const level = lvl(b.level), total = Math.max(5, Math.min(100, Number(b.total) || 20));
      const types = (b.types && b.types.length ? b.types : ["mc", "tfng", "gap", "short"]).filter((t) => /^(mc|tf|tfng|gap|match|short|notes)$/.test(t)).slice(0, 6);
      const text = S(b.transcript, 16000);
      if (text.split(/\s+/).length < 40) throw new Error("Der Hörtext ist zu kurz.");
      const sys = "LISTEN_TASKS. You create a complete listening-comprehension worksheet (English) for German students. Audience: " + audience(b) + ". CEFR " + level + ". " +
        "Students hear the recording twice. Use ONLY information that is clearly stated in the transcript; every answer must be checkable. " +
        ORDER(b.order) + "Distractors must be plausible (mentioned or close to the text) but clearly wrong. " +
        "Task types to use (in this order, one task per type): " + types.join(", ") + ". " +
        "Types: mc = multiple choice with 3 options (A1/A2) or 4 options (B1+); tf = true/false; tfng = true/false/not given (only B1+; otherwise use tf); gap = sentences from a summary with ONE gap (___), answer 1–3 words from the recording; " +
        "match = match 4–6 items (e.g. speakers/people to statements); short = short-answer questions (max. 6 words answers); notes = note-taking table (label → missing information). " +
        "Use 3–7 items per task. Distribute EXACTLY " + total + " points over all tasks (integer points per task; usually 1 point per item, 2 for short answers that need 2 details). " +
        "Write task instructions in clear English suitable for " + level + (level === "A1" || level === "A2" ? " (very simple; add a short German hint in brackets)" : "") + ". " +
        "Also: a pre-listening task (activate topic/vocabulary), 6–10 key words with German translation, and a post-listening speaking or writing task." +
        'Also give img_query: 2–4 simple English keywords for a fitting, neutral stock photo of the topic (things or places, no named persons). ' +
        'Answer ONLY with JSON: {"img_query":"...","pre":"...","vocab":[{"en":"...","de":"..."}],"tasks":[{"type":"mc","title":"...","instructions":"...","points":5,"items":[' +
        '{"q":"...","options":["...","...","..."],"answer":0}]},{"type":"tf|tfng","items":[{"s":"statement","answer":"T|F|NG","why":"short evidence"}]},' +
        '{"type":"gap","items":[{"text":"... ___ ...","answer":"..."}]},{"type":"match","items":[{"left":"...","right":"..."}]},' +
        '{"type":"short","items":[{"q":"...","answer":"...","points":1}]},{"type":"notes","items":[{"label":"...","answer":"..."}]}],"post":"...","total":' + total + "}";
      const j = await json(sys, "TITLE: " + S(b.title, 300) + "\nTRANSCRIPT:\n" + text, 5000, null, 180000);
      return { ok: true, img_query: S(j.img_query, 80), pre: j.pre || "", vocab: j.vocab || [], tasks: j.tasks || [], post: j.post || "", total };
    },

    async audiofind(b) {
      const level = lvl(b.level), min = Math.max(0.5, Math.min(30, Number(b.minutes) || 3));
      const sys = "AUDIO_FIND. You help an English teacher in Germany find REAL, freely and legally available English listening recordings for class. " +
        "Search the web. Only use official sources that offer the audio for learners/teachers to stream or download themselves (e.g. BBC Learning English incl. 6 Minute English, " +
        "VOA Learning English (public domain), British Council LearnEnglish / LearnEnglish Teens, Randall's ESL Cyber Listening Lab, ELLLO, official podcast pages). " +
        "NEVER suggest YouTube downloaders, converters or pirated copies. Prefer recordings that come with a transcript. " +
        "Match topic, CEFR level (" + level + ") and length (about " + min + " minutes, roughly 50–200 % is fine). Give 3–6 results; only real pages you found, with the exact page URL. " +
        (b.youtube ? "ALSO search YouTube (site:youtube.com) and include 2–4 suitable YouTube videos among the results – prefer learner and quality channels (BBC Learning English, VOA Learning English, British Council, TED-Ed, TED, BBC News, CNN 10, official channels of companies, universities or institutions). " +
          "For YouTube results: url = the normal watch URL (https://www.youtube.com/watch?v=ID) exactly as found, source = \"YouTube\", channel = channel name, mp3 = empty (never link downloaders or converters). " +
          "If the video is clearly longer than needed and a suitable self-contained part is identifiable (e.g. from chapters or the description), give start and end as \"m:ss\" for an excerpt of about " + min + " minutes and set minutes to the excerpt length; otherwise leave start/end empty. " +
          "transcript = true if YouTube captions/transcript are likely available. " : "") +
        'Answer ONLY with JSON: {"results":[{"title":"...","source":"e.g. BBC Learning English","channel":"","url":"page url","mp3":"direct mp3 url if visible, else empty","start":"","end":"","minutes":4,"level":"B1","transcript":true,"summary_de":"1 Satz Inhalt","license_de":"kurz: Nutzung im Unterricht laut Anbieter"}]}';
      const j = await json(sys, "Topic: " + S(b.topic, 400) + (b.audience ? "\nClass: " + S(b.audience, 200) : ""), b.youtube ? 4500 : 3500, { web: 6 }, 180000);
      return { ok: true, results: (j.results || []).slice(0, 8) };
    },
  };
  window.LWAI = LWAI;
})();
