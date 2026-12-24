/* ======================================================================
   MISSIONEN der Lerngalaxie Academy – nur Seiten für Lernende!
   Wird von der Academy UND von „Meine Academies“ (Lehrkraft-Übersicht) gelesen.
   Neue Seite: { icon, title, info, href, lv:["10","11","13"], tags:[...], isNew }
   lv: "10" = Klasse 9/10 · "11" = Klasse 11 · "13" = Klasse 12/13 & Abi · "all" = alle
   Welche Klasse welche Missionen sieht, steht in klassen.js.
   ====================================================================== */
window.ACA_SECTIONS = [
  { id: "escape", title: "🔐 Escape Rooms", intro: "Spielt im Team gegen die Zeit – Rätsel lösen, Codes knacken, Englisch nebenbei.", items: [
    { icon: "🥙", title: "Grand Theft Döner", info: "Wer hat den Döner geklaut? Löse den Fall mit dem Simple Past.", href: "/grand-theft-doener-1/", lv: ["10"], tags: ["Simple Past", "45 Minuten"] },
    { icon: "🎄", title: "The Christmas Carol Quest", info: "Rettet Weihnachten mit den drei Geistern – Weihnachten rund um die Welt.", href: "/christmas-carol/", lv: ["10", "11", "13", "all"], tags: ["Weihnachten", "B1", "ca. 60 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 2: Undercover", info: "Undercover im Imbiss – Simple Present & Present Progressive.", href: "/grand-theft-doener-2/", lv: ["10"], tags: ["Present Tenses", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 3: Tomorrow Never Döners", info: "Pläne durchkreuzen mit will & going to.", href: "/grand-theft-doener-3/", lv: ["10"], tags: ["Future", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 4: Been There, Döner That", info: "Spurensuche mit Simple Past & Present Perfect.", href: "/grand-theft-doener-4/", lv: ["10"], tags: ["Past vs. Present Perfect", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 5: Back to the Döner", info: "Das große Finale – alle Zeiten gemischt.", href: "/grand-theft-doener-5/", lv: ["10"], tags: ["alle Zeiten", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 6: Smooth Operators", info: "Adjektive oder Adverbien? Nur wer’s weiß, kommt raus.", href: "/grand-theft-doener-6/", lv: ["10"], tags: ["Adjektive & Adverbien", "45 Minuten"] },
    { icon: "🐉", title: "Slay the Dragon", info: "Kurzgeschichte „The Dragon“: zusammenfassen und charakterisieren.", href: "/slay-the-dragon/", lv: ["11"], tags: ["Short Story", "60 Minuten", "mit KI-Feedback"] },
    { icon: "🐉", title: "Slay the Dragon Part 2", info: "Teil 2: die Kurzgeschichte analysieren – startet mit dem Code deiner Lehrkraft.", href: "/short-story-lab/", lv: ["11"], tags: ["Short Story", "Code nötig", "mit KI-Feedback"] },
    { icon: "👁️", title: "The Circle Protocol", info: "Dystopie & Überwachung – Propaganda durchschauen, Passiv, Textanalyse.", href: "/circle-protocol/", lv: ["11", "13"], tags: ["B2", "ca. 90 Minuten"] },
    { icon: "🌱", title: "Doom Loop", info: "Sachtextanalyse: Wie kommt man raus aus dem Klima-Fatalismus?", href: "/doom-loop/", lv: ["13"], tags: ["Textanalyse", "60–90 Minuten", "mit KI-Feedback"] },
    { icon: "🖼", title: "What’s Yours Is Mine", info: "Kunst, Instagram und 100.000-Dollar-Selfies – Textanalyse im Kunstbetrieb.", href: "/whats-yours-is-mine/", lv: ["13"], tags: ["Textanalyse", "LK", "mit KI-Feedback"] },
    { icon: "🌿", title: "The Vanishing Pattern", info: "Nachts im Museum: Eine Maschine klaut alle Muster. William Morris, Kehinde Wiley und am Ende eure eigene Bildanalyse. Ihr braucht das Arbeitsblatt mit dem Gemälde.", href: "/the-vanishing-pattern/", lv: ["13"], tags: ["Arts and Crafts", "LK Gestaltung", "mit KI-Feedback"], isNew: true },
    { icon: "🤖", title: "TSST Lockdown", info: "KI & Robotik: Das Labor ist abgeriegelt – findet den Ausweg.", href: "/lab-lockdown/", lv: ["13"], tags: ["AI & Robotics", "ca. 90 Minuten"] },
    { icon: "💌", title: "The Letter Must Arrive", info: "Romeo + Juliet in Verona Beach: Der Brief muss ankommen!", href: "/romeo-and-juliet/", lv: ["13"], tags: ["Film", "LK"] },
  ]},
  { id: "grammatik", title: "📚 Grammatik", intro: "Erklärungen, Spickzettel und Übungen – in deinem Tempo, so oft du willst.", items: [
    { icon: "⚽", title: "Simple Past Quest", info: "Regelmäßig, unregelmäßig, Verneinung & Fragen.", href: "/simple-past-quest/", lv: ["10"], tags: ["Klasse 9/10", "Spickzettel"] },
    { icon: "⏳", title: "Tense Trainer", info: "Zeitformen Klasse 5–10 – einzeln, im Vergleich und gemischt, mit Spickzettel.", href: "/tense-quest/", lv: ["10"], tags: ["alle Zeiten", "Arcade"] },
    { icon: "⚙️", title: "Engineering Grammar Lab", info: "Alle Zeiten & Strukturen mit Technik-Themen.", href: "/engineering-lab/", lv: ["13", "all"], tags: ["Berufskolleg", "Spickzettel"] },
    { icon: "📚", title: "Abitur Grammar Lab", info: "Grammatik fürs Abi: Übungen und Spickzettel.", href: "/abitur-lab/", lv: ["11", "13"], tags: ["Oberstufe"] },
  ]},
  { id: "abi", title: "🎓 Abi-Training", intro: "Trainiere die Aufgaben, die im Abi drankommen – mit Tipps, Formulierungshilfen und KI-Rückmeldung.", items: [
    { icon: "📰", title: "Text Analysis Trainer", info: "These, Stilmittel, PEEL-Absätze und komplette Analysen üben – mit Rückmeldung.", href: "/academy/textanalyse/", lv: ["11", "13"], tags: ["Analysis", "mit KI-Feedback"], isNew: true },
    { icon: "💬", title: "Comment Trainer", info: "Kommentar schreiben üben: Argumente finden, PEEL-Absätze bauen, Gegenargumente entkräften – mit 22 fertigen Texten aus Technik und Gestaltung.", href: "/academy/comment/", lv: ["11", "13"], tags: ["Comment", "mit KI-Feedback"], isNew: true },
    { icon: "🖼️", title: "Cartoon Analysis Trainer", info: "Describe – analyse – evaluate: 12 Übungs-Cartoons in 4 Themen Schritt für Schritt knacken.", href: "/academy/cartoon/", lv: ["11", "13"], tags: ["Cartoon", "mit KI-Feedback"], isNew: true },
    { icon: "🌉", title: "Mediation Trainer", info: "Sprachmittlung üben: Wichtiges auswählen, umschreiben statt übersetzen, für die richtige Person schreiben – mit acht fertigen Texten.", href: "/academy/mediation/", lv: ["11", "13"], tags: ["Mediation", "mit KI-Feedback"], isNew: true },
    { icon: "📣", title: "Ad Analysis Trainer", info: "Werbung beschreiben, durchschauen und bewerten: Slogan, Bild, Zielgruppe, AIDA und Strategien – an erfundenen Anzeigen oder eigenen Fotos.", href: "/academy/werbung/", lv: ["11", "13"], tags: ["Advertising", "mit KI-Feedback"], isNew: true },
    { icon: "🖼️", title: "Painting Analysis Trainer", info: "Gemälde beschreiben, analysieren und kommentieren – mit zehn bekannten Werken von Caravaggio bis Cassatt oder einem eigenen Bild.", href: "/academy/gemaelde/", lv: ["11", "13"], tags: ["Painting", "mit KI-Feedback"], isNew: true },
    { icon: "🔎", title: "Fact Check", info: "Klingt gut, stimmt aber nicht: Fehler in Texten über Kunst und Design finden, mit Quellen belegen und der Redaktion schreiben.", href: "/academy/factcheck/", lv: ["11", "13"], tags: ["Quellen prüfen", "mit KI-Feedback"], isNew: true },
    { icon: "📊", title: "Chart & Graph Trainer", info: "Diagramme lesen und auf Englisch auswerten: Fakten prüfen, Trendwörter, Beschreibung und Erklärung.", href: "/academy/charts/", lv: ["11", "13"], tags: ["Charts", "mit KI-Feedback"], isNew: true },
    { icon: "✂️", title: "Summary Trainer", info: "Texte zusammenfassen: Hauptaussagen finden, mit TATT beginnen, in eigenen Worten kürzen.", href: "/academy/summary/", lv: ["11", "13"], tags: ["Summary", "mit KI-Feedback"], isNew: true },
    { icon: "🎓", title: "Abi Simulator", info: "Probeprüfung mit Uhr: Mediation, Schreiben und teilweise Hörverstehen, danach eine Gesamteinschätzung. Mit Prüfungen passend zu deinem Bildungsgang.", href: "/academy/abi-simulator/", lv: ["13"], tags: ["Probeprüfung", "mit KI-Feedback"], isNew: true },
    { icon: "🤝", title: "Job Interview Trainer", info: "Bewerbungsgespräch üben: Anzeige verstehen, sich vorstellen, Fragen spontan beantworten und zu zweit diskutieren – mit Uhr und Aufnahme.", href: "/academy/interview/", lv: ["11", "13"], tags: ["Speaking", "allein oder zu zweit"], isNew: true },
    { icon: "🥋", title: "Operator Dojo", info: "Abi-Operatoren trainieren: Lernkarten, Anforderungsbereiche, Fehler finden.", href: "/operatoren-dojo/", lv: ["11", "13"], tags: ["Gürtel-System"] },
  ]},
  { id: "skills", title: "🔤 Wortschatz", intro: "Vokabeln allein üben und im Duell festigen.", items: [
    { icon: "🛰️", title: "Vocab Voyager", info: "Vokabeln allein trainieren wie in einer Sprach-App: kurze Lektionen, schlaue Wiederholung und ein Vokabeltest mit Note – auch mit eigenen Themen.", href: "/academy/vokabeln/", lv: ["10", "11", "13", "all"], tags: ["allein üben", "Vokabeltest", "eigene Themen"], isNew: true },
    { icon: "🥊", title: "Word Fighters", info: "Vokabel-Duell zu zweit an einem iPad – wer zuerst richtig tippt, trifft.", href: "/vokabel-duell/", lv: ["10", "11", "13", "all"], tags: ["zu zweit", "mit Sound"] },
  ]},
];
