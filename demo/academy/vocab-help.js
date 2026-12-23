/* Lerngalaxie Academy – Vokabelhilfe (Word Bank) für Text Analysis & Cartoon Analysis Trainer
   Einbinden: <script src="/academy/vocab-help.js"></script> und dann ACA_VOCAB("text") bzw. ACA_VOCAB("cartoon") oder ACA_VOCAB("comment").
   Schwebender Button unten links → Seitenleiste mit Suche, Themen, Aussprache und „Einfügen“ ins zuletzt benutzte Textfeld. */
(function () {
  const SETS = {
    text: [
      { id: "intent", icon: "🎯", name: "Absicht des Autors", items: [
        ["to criticise sth", "etw. kritisieren", "The author criticises the government's plans."],
        ["to argue that …", "argumentieren, dass …"],
        ["to claim that …", "behaupten, dass …"],
        ["to point out", "hervorheben, darauf hinweisen"],
        ["to emphasise / to stress", "betonen"],
        ["to convince / to persuade sb", "jdn. überzeugen"],
        ["to appeal to sb", "an jdn. appellieren"],
        ["to call for sth", "etw. fordern"],
        ["to warn against sth", "vor etw. warnen"],
        ["to advocate sth", "sich für etw. aussprechen"],
        ["to question sth", "etw. in Frage stellen"],
        ["to ridicule / to mock", "lächerlich machen / verspotten"],
        ["to condemn sth", "etw. verurteilen"],
        ["to raise awareness of sth", "auf etw. aufmerksam machen"],
        ["to imply / to suggest", "andeuten, nahelegen"],
        ["the author's intention", "die Absicht des Autors"],
        ["the author's view / attitude", "die Ansicht / Haltung des Autors"],
      ]},
      { id: "effect", icon: "✨", name: "Wirkung beschreiben", items: [
        ["to underline / to highlight", "unterstreichen / hervorheben", "This metaphor underlines the danger."],
        ["to evoke emotions", "Gefühle hervorrufen"],
        ["to arouse the reader's interest", "das Interesse des Lesers wecken"],
        ["to draw attention to sth", "die Aufmerksamkeit auf etw. lenken"],
        ["to make the reader reflect on sth", "den Leser zum Nachdenken über etw. bringen"],
        ["to convey the impression that …", "den Eindruck vermitteln, dass …"],
        ["to create an atmosphere of …", "eine Atmosphäre von … erzeugen"],
        ["to intensify sth", "etw. verstärken"],
        ["to add credibility to sth", "etw. glaubwürdiger machen"],
        ["to involve the reader", "den Leser einbeziehen"],
        ["to provoke the reader", "den Leser provozieren"],
        ["to make sth seem …", "etw. … erscheinen lassen"],
        ["to present sth as …", "etw. als … darstellen"],
        ["to illustrate sth", "etw. veranschaulichen"],
        ["the effect on the reader", "die Wirkung auf den Leser"],
      ]},
      { id: "tone", icon: "🎭", name: "Ton & Haltung", items: [
        ["critical", "kritisch"], ["ironic", "ironisch"], ["sarcastic", "sarkastisch"], ["mocking", "spöttisch"],
        ["humorous", "humorvoll"], ["emotional", "emotional, gefühlsbetont"], ["objective / neutral", "sachlich, neutral"],
        ["matter-of-fact", "nüchtern, sachlich"], ["subjective", "subjektiv"], ["persuasive", "überzeugend, überredend"],
        ["provocative", "provokant"], ["urgent", "eindringlich, dringlich"], ["pessimistic / optimistic", "pessimistisch / optimistisch"],
        ["aggressive", "aggressiv"], ["appealing", "ansprechend, appellierend"], ["one-sided", "einseitig"],
        ["the tone of the text", "der Ton des Textes", "The tone of the text is mainly ironic."],
      ]},
      { id: "structure", icon: "🧱", name: "Aufbau & Argumentation", items: [
        ["structure", "Aufbau"], ["line of argument", "Argumentationsgang"], ["thesis", "These"],
        ["argument / counter-argument", "Argument / Gegenargument"], ["evidence", "Beleg(e)"], ["example", "Beispiel"],
        ["to refute an argument", "ein Argument widerlegen"], ["hook", "Einstieg, „Aufhänger“"],
        ["introduction / main part / conclusion", "Einleitung / Hauptteil / Schluss"], ["paragraph", "Absatz"],
        ["headline / subheading", "Schlagzeile / Zwischenüberschrift"], ["to be divided into … parts", "in … Teile gegliedert sein"],
        ["to move from … to …", "von … zu … übergehen"], ["climax", "Höhepunkt"], ["final appeal", "abschließender Appell"],
        ["to contrast A with B", "A und B gegenüberstellen"], ["to sum up", "zusammenfassen"],
      ]},
      { id: "language", icon: "🗣️", name: "Sprache & Stil", items: [
        ["word choice / diction", "Wortwahl"], ["register", "Sprachebene"], ["formal / informal", "förmlich / umgangssprachlich"],
        ["colloquial language", "Umgangssprache"], ["sentence structure / syntax", "Satzbau"], ["imagery", "Bildsprache"],
        ["connotation", "Bedeutungsnebenton", "The word “invasion” has negative connotations."],
        ["positive / negative connotations", "positive / negative Nebenbedeutung"], ["technical terms", "Fachbegriffe"],
        ["emotive language", "gefühlsbetonte Sprache"], ["loaded words", "wertende Wörter"], ["short, simple sentences", "kurze, einfache Sätze"],
        ["long, complex sentences", "lange, verschachtelte Sätze"],
      ]},
      { id: "devices", icon: "🛠️", name: "Stilmittel", items: [
        ["stylistic / rhetorical device", "Stilmittel"], ["rhetorical question", "rhetorische Frage"], ["metaphor", "Metapher"],
        ["simile", "Vergleich (mit like/as)"], ["anaphora", "Anapher"], ["enumeration", "Aufzählung"], ["tricolon", "Dreierfigur"],
        ["hyperbole / exaggeration", "Übertreibung"], ["antithesis / contrast", "Gegensatz"], ["irony", "Ironie"],
        ["personification", "Personifikation"], ["alliteration", "Alliteration"], ["repetition", "Wiederholung"],
        ["parallelism", "Parallelismus"], ["euphemism", "Euphemismus, Beschönigung"], ["direct address", "direkte Ansprache"],
        ["imperative", "Imperativ, Aufforderung"], ["reference to experts", "Verweis auf Experten"], ["statistics", "Statistiken"],
      ]},
      { id: "linking", icon: "🔗", name: "Verknüpfungswörter", items: [
        ["Furthermore, / Moreover,", "Außerdem, darüber hinaus"], ["In addition,", "Zusätzlich"], ["However,", "Jedoch"],
        ["Nevertheless,", "Dennoch"], ["whereas / while", "wohingegen / während"], ["In contrast,", "Im Gegensatz dazu"],
        ["Similarly,", "Ebenso"], ["Consequently, / As a result,", "Folglich"], ["Therefore, / Thus, / Hence,", "Deshalb, somit"],
        ["in order to", "um … zu"], ["To begin with,", "Zunächst"], ["Finally,", "Schließlich"], ["All in all, / To sum up,", "Alles in allem"],
      ]},
      { id: "quote", icon: "❝", name: "Zitieren & Verweisen", items: [
        ["(l. 12)", "Zeile 12"], ["(ll. 4–6)", "Zeilen 4–6"], ["[…]", "Auslassung im Zitat"],
        ["as stated in line …", "wie in Zeile … gesagt"], ["to refer to sth", "sich auf etw. beziehen"],
        ["quotation", "Zitat"], ["to quote", "zitieren"], ["This becomes evident in line …", "Das wird in Zeile … deutlich"],
      ]},
    ],
    cartoon: [
      { id: "terms", icon: "🖼️", name: "Cartoon-Begriffe", items: [
        ["cartoon / political cartoon", "Karikatur / politische Karikatur"], ["cartoonist", "Karikaturist/in"],
        ["caption", "Bildunterschrift"], ["speech bubble", "Sprechblase"], ["thought bubble", "Denkblase"],
        ["label", "Beschriftung"], ["panel", "Bildfeld (bei mehreren Bildern)"], ["drawing", "Zeichnung"],
        ["caricature", "Zerrbild, Karikatur einer Person"], ["symbol", "Symbol"], ["signature", "Signatur"],
        ["black-and-white / coloured", "schwarz-weiß / farbig"], ["to be published in …", "in … veröffentlicht sein"],
      ]},
      { id: "place", icon: "📍", name: "Bildaufbau & Ortsangaben", items: [
        ["in the foreground", "im Vordergrund"], ["in the background", "im Hintergrund"], ["in the middle / centre", "in der Mitte"],
        ["on the left-hand side", "auf der linken Seite"], ["on the right-hand side", "auf der rechten Seite"],
        ["in the top left corner", "in der oberen linken Ecke"], ["in the bottom right corner", "in der unteren rechten Ecke"],
        ["at the top / at the bottom", "oben / unten"], ["next to", "neben"], ["behind / in front of", "hinter / vor"],
        ["opposite", "gegenüber"], ["above / below", "über / unter"], ["between", "zwischen"], ["surrounded by", "umgeben von"],
        ["in the distance", "in der Ferne"],
      ]},
      { id: "people", icon: "🧍", name: "Personen beschreiben", items: [
        ["facial expression", "Gesichtsausdruck"], ["gesture", "Geste"], ["posture", "Körperhaltung"],
        ["to frown", "die Stirn runzeln"], ["to grin", "grinsen"], ["to look worried / angry / desperate", "besorgt / wütend / verzweifelt aussehen"],
        ["to stare at sb/sth", "jdn./etw. anstarren"], ["to point at sth", "auf etw. zeigen"], ["to shrug one's shoulders", "mit den Schultern zucken"],
        ["to raise one's eyebrows", "die Augenbrauen hochziehen"], ["wide-eyed", "mit großen Augen"], ["sweating", "schwitzend"],
        ["bent over", "gebeugt"], ["to wear a suit and tie", "Anzug und Krawatte tragen"], ["a crowd of people", "eine Menschenmenge"],
        ["to be dressed as …", "als … verkleidet sein"],
      ]},
      { id: "actions", icon: "🏃", name: "Handlungen (is …ing)", items: [
        ["is holding", "hält", "A man is holding a huge bag of money."], ["is carrying", "trägt"], ["is pulling / pushing", "zieht / schiebt"],
        ["is sitting on", "sitzt auf"], ["is standing next to", "steht neben"], ["is leaning against", "lehnt an"],
        ["is handing sth over to sb", "überreicht jdm. etw."], ["is running away from", "rennt weg vor"], ["is looking at", "schaut … an"],
        ["is sinking / drowning", "sinkt / ertrinkt"], ["is climbing", "klettert"], ["is sweeping sth under the carpet", "kehrt etw. unter den Teppich"],
        ["is ignoring", "ignoriert"], ["is shouting at", "schreit … an"],
      ]},
      { id: "tech", icon: "🎨", name: "Techniken & Wirkung", items: [
        ["exaggeration / to exaggerate", "Übertreibung / übertreiben"], ["distortion", "Verzerrung"], ["contrast", "Kontrast, Gegensatz"],
        ["irony", "Ironie"], ["symbolism", "Symbolik"], ["stereotype", "Stereotyp, Klischee"], ["allusion to sth", "Anspielung auf etw."],
        ["pun", "Wortspiel"], ["to depict / to portray", "darstellen"], ["to represent / to stand for", "stehen für"],
        ["to symbolise", "symbolisieren"], ["to ridicule / to mock", "lächerlich machen / verspotten"], ["to satirise", "satirisch darstellen"],
        ["to make fun of sb/sth", "sich über jdn./etw. lustig machen"], ["to visualise", "veranschaulichen"],
        ["to highlight / to emphasise", "hervorheben / betonen"],
      ]},
      { id: "symbols", icon: "🕊️", name: "Häufige Symbole", items: [
        ["dove", "Taube → Frieden"], ["scales", "Waage → Gerechtigkeit"], ["globe / planet Earth", "Erdkugel → die Welt, die Menschheit"],
        ["melting ice floe", "schmelzende Eisscholle → Klimawandel"], ["chains", "Ketten → Unterdrückung, Abhängigkeit"],
        ["puppet on strings", "Marionette → Manipulation"], ["ticking time bomb / clock", "tickende Bombe / Uhr → die Zeit läuft ab"],
        ["sinking ship", "sinkendes Schiff → Krise, Untergang"], ["head in the sand", "Kopf im Sand → Probleme ignorieren"],
        ["the elephant in the room", "der Elefant im Raum → offensichtliches Problem, über das keiner spricht"],
        ["money bag", "Geldsack → Reichtum, Gier"], ["crown / throne", "Krone / Thron → Macht"], ["skull", "Totenkopf → Tod, Gefahr"],
        ["factory chimney", "Fabrikschornstein → Umweltverschmutzung"], ["ballot box", "Wahlurne → Demokratie"],
        ["smartphone", "Smartphone → digitale Abhängigkeit"], ["light bulb", "Glühbirne → Idee"],
      ]},
      { id: "message", icon: "💡", name: "Botschaft & Kritik", items: [
        ["message", "Botschaft", "The cartoonist's message is that …"], ["to criticise sth", "etw. kritisieren"], ["to comment on sth", "etw. kommentieren"],
        ["to point out", "darauf hinweisen"], ["to warn against sth", "vor etw. warnen"], ["to raise awareness of sth", "auf etw. aufmerksam machen"],
        ["issue", "Thema, Problem"], ["society", "Gesellschaft"], ["hypocrisy", "Heuchelei"], ["injustice / inequality", "Ungerechtigkeit / Ungleichheit"],
        ["greed", "Gier"], ["ignorance", "Ignoranz, Unwissenheit"], ["consumerism", "Konsumdenken"], ["those in power", "die Mächtigen"],
      ]},
      { id: "evaluate", icon: "💭", name: "Bewerten (Evaluate)", items: [
        ["effective", "wirkungsvoll"], ["convincing", "überzeugend"], ["thought-provoking", "zum Nachdenken anregend"],
        ["striking", "auffällig, eindrucksvoll"], ["exaggerated", "übertrieben"], ["one-sided", "einseitig"],
        ["(over)simplified", "(zu) stark vereinfacht"], ["to get the message across", "die Botschaft rüberbringen"],
        ["target audience", "Zielgruppe"], ["to appeal to sb", "jdn. ansprechen"], ["to be justified", "gerechtfertigt sein"],
        ["to agree / to disagree with sth", "etw. zustimmen / nicht zustimmen"], ["to a certain extent", "bis zu einem gewissen Grad"],
        ["On the one hand, … On the other hand, …", "Einerseits … andererseits …"],
      ]},
    ],
    comment: [
      { id: "op", icon: "💭", name: "Meinung äußern", items: [
        ["in my opinion / in my view", "meiner Meinung nach"], ["to be convinced that …", "überzeugt sein, dass …", "I am convinced that robots can help."],
        ["to agree with sb", "jdm. zustimmen"], ["to disagree with sth", "etw. ablehnen, nicht zustimmen"],
        ["to share an opinion", "eine Meinung teilen"], ["to a certain extent", "bis zu einem gewissen Grad"],
        ["from my point of view", "aus meiner Sicht"], ["to be in favour of sth", "für etw. sein"],
      ]},
      { id: "arg", icon: "🧱", name: "Argumentieren", items: [
        ["a convincing argument", "ein überzeugendes Argument"], ["a decisive advantage", "ein entscheidender Vorteil"],
        ["a major disadvantage", "ein großer Nachteil"], ["to benefit from sth", "von etw. profitieren"],
        ["to lead to sth", "zu etw. führen"], ["to have an impact on sth", "sich auf etw. auswirken", "Technology has an impact on our lives."],
        ["to take responsibility for sth", "Verantwortung für etw. übernehmen"], ["to solve a problem", "ein Problem lösen"],
        ["it is essential that …", "es ist unerlässlich, dass …"],
      ]},
      { id: "counter", icon: "🛡️", name: "Gegenargumente & Entkräften", items: [
        ["admittedly", "zugegeben"], ["critics argue that …", "kritische Stimmen argumentieren, dass …"],
        ["to refute an argument", "ein Argument widerlegen"], ["to neglect / to ignore the fact that …", "die Tatsache außer Acht lassen, dass …"],
        ["nevertheless", "trotzdem, dennoch"], ["an exaggeration", "eine Übertreibung"],
        ["one-sided", "einseitig"], ["to outweigh sth", "etw. überwiegen", "The advantages outweigh the disadvantages."],
      ]},
      { id: "link", icon: "🔗", name: "Verknüpfungswörter", items: [
        ["furthermore / moreover", "außerdem, darüber hinaus"], ["in addition", "zusätzlich"],
        ["however", "jedoch"], ["on the one hand … on the other hand", "einerseits … andererseits"],
        ["whereas", "während, wohingegen"], ["although", "obwohl"],
        ["therefore / consequently", "deshalb, folglich"], ["as a result", "infolgedessen"],
        ["for instance", "zum Beispiel"], ["to sum up", "zusammenfassend"],
        ["all in all", "alles in allem"],
      ]},
      { id: "climate", icon: "🌍", name: "Klima & Nachhaltigkeit", items: [
        ["global warming", "Erderwärmung"], ["greenhouse gas emissions", "Treibhausgasemissionen"],
        ["renewable energy", "erneuerbare Energie"], ["carbon footprint", "CO₂-Fußabdruck"],
        ["sustainable / sustainability", "nachhaltig / Nachhaltigkeit"], ["raw materials", "Rohstoffe"],
        ["electronic waste", "Elektroschrott"], ["to recycle", "wiederverwerten"],
        ["spare part", "Ersatzteil"], ["throwaway society", "Wegwerfgesellschaft"],
      ]},
      { id: "tech", icon: "🤖", name: "KI & Robotik", items: [
        ["artificial intelligence (AI)", "künstliche Intelligenz (KI)"], ["to replace sb/sth", "jdn./etw. ersetzen"],
        ["to program a machine", "eine Maschine programmieren"], ["automation", "Automatisierung"],
        ["prejudice", "Vorurteil"], ["data protection", "Datenschutz"],
        ["skilled worker", "Fachkraft"], ["workplace safety", "Arbeitssicherheit"],
        ["reliable", "zuverlässig"], ["to monitor sb/sth", "jdn./etw. überwachen"],
      ]},
      { id: "art", icon: "🎨", name: "Kunst & Architektur", items: [
        ["work of art", "Kunstwerk"], ["masterpiece", "Meisterwerk"],
        ["auction", "Versteigerung"], ["to express emotions", "Gefühle ausdrücken"],
        ["creativity / originality", "Kreativität / Originalität"], ["exhibition", "Ausstellung"],
        ["in the eye of the beholder", "im Auge des Betrachters"], ["affordable housing", "bezahlbarer Wohnraum"],
        ["landmark", "Wahrzeichen"], ["urban planning", "Stadtplanung"],
      ]},
      { id: "ads", icon: "📣", name: "Marketing & Design", items: [
        ["advertising / advert", "Werbung / Anzeige"], ["target group", "Zielgruppe"],
        ["brand", "Marke"], ["consumer", "Verbraucherin, Verbraucher"],
        ["to manipulate sb", "jdn. manipulieren"], ["to persuade sb to do sth", "jdn. überreden, etw. zu tun"],
        ["packaging", "Verpackung"], ["to create needs", "Bedürfnisse wecken"],
        ["misleading", "irreführend"], ["eye-catching", "auffällig, ins Auge springend"],
      ]},
    ],
  };

  const CSS = `
.vh-btn{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:8990;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 18px;border-radius:999px;border:1px solid rgba(22,40,74,.12);background:#fff;color:#16284a;font:900 16px "Nunito Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 28px rgba(22,40,74,.18)}
.vh-btn:hover{background:#fff7ea}
.vh-shade{position:fixed;inset:0;z-index:9500;background:rgba(14,24,44,.35);opacity:0;pointer-events:none;transition:opacity .25s}
.vh-shade.on{opacity:1;pointer-events:auto}
.vh{position:fixed;top:0;right:0;bottom:0;z-index:9501;width:min(440px,100vw);background:#fbf8f2;box-shadow:-20px 0 50px rgba(14,24,44,.2);transform:translateX(105%);transition:transform .28s ease;display:flex;flex-direction:column;font:16px/1.45 "Nunito Sans",system-ui,sans-serif;color:#16233b}
.vh.on{transform:none}
.vh-hd{padding:16px 16px 10px;border-bottom:1px solid #e7e0d3;background:#fff}
.vh-hd .r{display:flex;justify-content:space-between;align-items:center;gap:10px}
.vh-hd h2{margin:0;font:700 24px/1.15 Fraunces,Georgia,serif;color:#16284a}
.vh-hd p{margin:4px 0 10px;color:#5b6679;font-size:14px}
.vh-x{border:0;background:#f4efe6;color:#16284a;width:38px;height:38px;border-radius:50%;font:900 17px system-ui;cursor:pointer}
.vh-q{width:100%;font:16px "Nunito Sans",system-ui,sans-serif;border:2px solid #e7e0d3;border-radius:99px;padding:9px 14px;background:#fff;color:#16233b}
.vh-q:focus{outline:none;border-color:#d8ad74}
.vh-cats{display:flex;gap:6px;overflow-x:auto;padding:10px 0 2px;scrollbar-width:thin}
.vh-cats button{flex:0 0 auto;border:2px solid #e7e0d3;background:#fff;border-radius:99px;padding:5px 11px;font:800 13.5px "Nunito Sans",system-ui,sans-serif;color:#3a4863;cursor:pointer;white-space:nowrap}
.vh-cats button.on{background:#16284a;border-color:#16284a;color:#fff}
.vh-list{flex:1;overflow-y:auto;padding:8px 14px 30px}
.vh-sec{margin:14px 2px 6px;font:900 15px "Nunito Sans",system-ui,sans-serif;color:#16284a}
.vh-it{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;background:#fff;border:1px solid #efe8db;border-radius:14px;padding:9px 10px 9px 13px;margin:6px 0}
.vh-it b{color:#16284a;font-weight:800}
.vh-it span{color:#5b6679;font-size:14.5px}
.vh-it i{display:block;grid-column:1/-1;color:#7a5a30;font-size:13.5px}
.vh-act{display:flex;gap:4px;grid-row:span 2}
.vh-act button{border:0;background:#f4efe6;border-radius:10px;width:36px;height:34px;font-size:15px;cursor:pointer;color:#16284a}
.vh-act button:hover{background:#fff1d9}
.vh-empty{text-align:center;color:#5b6679;padding:30px 10px}
.vh-toast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#16284a;color:#fff;padding:10px 16px;border-radius:12px;font:800 14.5px "Nunito Sans",system-ui,sans-serif;z-index:9999;pointer-events:none}
@media(max-width:600px){.vh-btn{height:44px;padding:0 14px;font-size:15px}}
@media print{.vh-btn,.vh,.vh-shade{display:none!important}}`;

  window.ACA_VOCAB = function (setId) {
    const cats = SETS[setId] || (setId === "own" ? window.ACA_WORDS : null); if (!cats || document.querySelector(".vh")) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    let lastField = null, cat = "all";
    document.addEventListener("focusin", (e) => { const t = e.target; if (t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && t.type === "text")) && !t.classList.contains("vh-q")) lastField = t; });

    const btn = document.createElement("button"); btn.className = "vh-btn"; btn.type = "button"; btn.innerHTML = "📖 Vokabelhilfe";
    const shade = document.createElement("div"); shade.className = "vh-shade";
    const pan = document.createElement("aside"); pan.className = "vh"; pan.setAttribute("aria-label", "Vokabelhilfe"); pan.setAttribute("aria-hidden", "true");
    pan.innerHTML = `<div class="vh-hd"><div class="r"><h2>📖 Word Bank</h2><button class="vh-x" type="button" aria-label="Schließen">✕</button></div>
      <p>${{ text: "Wichtige Wörter für die Textanalyse", cartoon: "Wichtige Wörter für die Cartoon-Analyse", comment: "Wichtige Wörter für deinen Kommentar" }[setId] || "Wichtige Wörter für dieses Training"} · ➕ fügt das Wort in dein Textfeld ein, 🔊 spricht es vor.</p>
      <input class="vh-q" type="search" placeholder="Suchen (Englisch oder Deutsch) …" autocomplete="off">
      <div class="vh-cats"></div></div><div class="vh-list"></div>`;
    document.body.append(btn, shade, pan);
    const list = pan.querySelector(".vh-list"), q = pan.querySelector(".vh-q"), catsEl = pan.querySelector(".vh-cats");

    catsEl.innerHTML = [["all", "✨ Alle"]].concat(cats.map((c) => [c.id, c.icon + " " + c.name])).map(([id, n]) => `<button type="button" data-c="${id}" class="${id === cat ? "on" : ""}">${esc(n)}</button>`).join("");
    catsEl.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; cat = b.dataset.c; catsEl.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); draw(); list.scrollTop = 0; tap(); };

    function draw() {
      const t = q.value.trim().toLowerCase();
      let html = "";
      cats.forEach((c) => {
        if (!t && cat !== "all" && c.id !== cat) return;
        const its = c.items.filter((i) => !t || (i[0] + " " + i[1]).toLowerCase().includes(t));
        if (!its.length) return;
        html += `<div class="vh-sec">${c.icon} ${esc(c.name)}</div>` + its.map((i) => `<div class="vh-it" data-en="${esc(i[0])}"><b>${esc(i[0])}</b><div class="vh-act"><button type="button" data-a="say" title="Vorlesen" aria-label="Vorlesen">🔊</button><button type="button" data-a="add" title="In mein Textfeld einfügen" aria-label="Einfügen">➕</button></div><span>${esc(i[1])}</span>${i[2] ? `<i>z. B. ${esc(i[2])}</i>` : ""}</div>`).join("");
      });
      list.innerHTML = html || '<p class="vh-empty">🛰️ Nichts gefunden – anderes Wort probieren?</p>';
    }
    q.oninput = draw;

    const toast = (m) => { const d = document.createElement("div"); d.className = "vh-toast"; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 1600); };
    const tap = () => { try { window.LW && LW.sfx && LW.sfx.tap(); } catch (e) {} };
    function say(txt) {
      try { const u = new SpeechSynthesisUtterance(txt.replace(/\(.*?\)|\[.*?\]|…|\//g, " ")); u.lang = "en-GB"; u.rate = .9;
        const v = speechSynthesis.getVoices().find((x) => /^en[-_]GB/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang)); if (v) u.voice = v;
        speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
    }
    async function add(txt) {
      const w = txt.replace(/^to\s+/, "").replace(/\s+(sb|sth)(\/sth)?\b/g, " ").replace(/\s+/g, " ").trim();
      const f = lastField && document.body.contains(lastField) && lastField.offsetParent !== null ? lastField : null;
      if (f) {
        const s = f.selectionStart != null ? f.selectionStart : f.value.length, before = f.value.slice(0, s);
        const ins = (before && !/\s$/.test(before) ? " " : "") + w + " ";
        f.value = before + ins + f.value.slice(f.selectionEnd != null ? f.selectionEnd : s);
        f.selectionStart = f.selectionEnd = s + ins.length;
        f.dispatchEvent(new Event("input", { bubbles: true }));
        toast("✅ „" + w + "“ eingefügt"); tap();
      } else {
        try { await navigator.clipboard.writeText(w); toast("📋 „" + w + "“ kopiert – zum Einfügen ein Textfeld antippen"); } catch (e) { toast("Tippe zuerst in ein Textfeld, dann ➕"); }
      }
    }
    list.onclick = (e) => { const b = e.target.closest("button[data-a]"); if (!b) return; const en = b.closest(".vh-it").dataset.en; b.dataset.a === "say" ? say(en) : add(en); };

    const open = () => { draw(); pan.classList.add("on"); shade.classList.add("on"); pan.setAttribute("aria-hidden", "false"); tap(); if (matchMedia("(hover:hover)").matches) setTimeout(() => q.focus(), 250); };
    const close = () => { pan.classList.remove("on"); shade.classList.remove("on"); pan.setAttribute("aria-hidden", "true"); };
    btn.onclick = open; shade.onclick = close; pan.querySelector(".vh-x").onclick = close;
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pan.classList.contains("on")) close(); });
    window.ACA_VOCAB.open = open;
  };
})();
