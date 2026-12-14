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
      const text = S(b.transcript, 20000);
      if (text.split(/\s+/).length < 60) throw new Error("Der Hörtext ist zu kurz für eine Klausur.");
      const hard = /C1|C2/.test(level), mid = /B2/.test(level);
      const sys = "LISTEN_EXAM. You are an experienced examiner writing a listening-comprehension TEST (Klausur) for German students. Audience: " + audience(b) + ". CEFR " + level + ". " +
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
      const j = await json(sys, "TITLE / TOPIC: " + S(b.title, 300) + "\nTRANSCRIPT:\n" + text, 7000, null, 180000);
      const items = (j.items || []).slice(0, 20); let sum = 0;
      items.forEach((it) => { it.points = Math.max(0, Math.round(Number(it.points) || 0)); sum += it.points; });
      return { ok: true, exam: true, title: j.title || "", before: j.before || "", items, marking: j.marking || "", total: sum || total };
    },

    async listenworksheet(b) {
      const level = lvl(b.level), total = Math.max(5, Math.min(100, Number(b.total) || 20));
      const types = (b.types && b.types.length ? b.types : ["mc", "tfng", "gap", "short"]).filter((t) => /^(mc|tf|tfng|gap|match|short|notes)$/.test(t)).slice(0, 6);
      const text = S(b.transcript, 16000);
      if (text.split(/\s+/).length < 40) throw new Error("Der Hörtext ist zu kurz.");
      const sys = "LISTEN_TASKS. You create a complete listening-comprehension worksheet (English) for German students. Audience: " + audience(b) + ". CEFR " + level + ". " +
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
      const j = await json(sys, "TITLE: " + S(b.title, 300) + "\nTRANSCRIPT:\n" + text, 5000, null, 180000);
      return { ok: true, pre: j.pre || "", vocab: j.vocab || [], tasks: j.tasks || [], post: j.post || "", total };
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
