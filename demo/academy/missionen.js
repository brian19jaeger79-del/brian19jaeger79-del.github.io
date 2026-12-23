/* ======================================================================
   MISSIONEN der Lerngalaxie Academy – nur Seiten für Lernende!
   Wird von der Academy UND von „Meine Academies“ (Lehrkraft-Übersicht) gelesen.
   Neue Seite: { icon, title, info, href, lv:["10","11","13"], tags:[...], isNew }
   lv: "10" = Klasse 9/10 · "11" = Klasse 11 · "13" = Klasse 12/13 & Abi · "all" = alle
   Welche Klasse welche Missionen sieht, steht in klassen.js.
   ====================================================================== */
window.ACA_SECTIONS = [
  { id: "escape", title: "🔐 Escape Rooms", intro: "Spielt im Team gegen die Zeit – Rätsel lösen, Codes knacken, Englisch nebenbei.", items: [
    { icon: "🥙", title: "Grand Theft Döner", info: "Wer hat den Döner geklaut? Löse den Fall mit dem Simple Past.", href: "/demo/grand-theft-doener-1/", lv: ["10"], tags: ["Simple Past", "45 Minuten"] },
    { icon: "🎄", title: "The Christmas Carol Quest", info: "Rettet Weihnachten mit den drei Geistern – Weihnachten rund um die Welt.", href: "/demo/christmas-carol/", lv: ["10", "11", "13", "all"], tags: ["Weihnachten", "B1", "ca. 60 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 2: Undercover", info: "Undercover im Imbiss – Simple Present & Present Progressive.", href: "/demo/grand-theft-doener-2/", lv: ["10"], tags: ["Present Tenses", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 3: Tomorrow Never Döners", info: "Pläne durchkreuzen mit will & going to.", href: "/demo/grand-theft-doener-3/", lv: ["10"], tags: ["Future", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 4: Been There, Döner That", info: "Spurensuche mit Simple Past & Present Perfect.", href: "/demo/grand-theft-doener-4/", lv: ["10"], tags: ["Past vs. Present Perfect", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 5: Back to the Döner", info: "Das große Finale – alle Zeiten gemischt.", href: "/demo/grand-theft-doener-5/", lv: ["10"], tags: ["alle Zeiten", "45 Minuten"] },
    { icon: "🥙", title: "Grand Theft Döner 6: Smooth Operators", info: "Adjektive oder Adverbien? Nur wer’s weiß, kommt raus.", href: "/demo/grand-theft-doener-6/", lv: ["10"], tags: ["Adjektive & Adverbien", "45 Minuten"] },
    { icon: "🐉", title: "Slay the Dragon", info: "Kurzgeschichte „The Dragon“: zusammenfassen und charakterisieren.", href: "/demo/slay-the-dragon/", lv: ["11"], tags: ["Short Story", "60 Minuten", "mit KI-Feedback"] },
    { icon: "🐉", title: "Slay the Dragon Part 2", info: "Teil 2: die Kurzgeschichte analysieren – startet mit dem Code deiner Lehrkraft.", href: "/demo/short-story-lab/", lv: ["11"], tags: ["Short Story", "Code nötig", "mit KI-Feedback"] },
    { icon: "👁️", title: "The Circle Protocol", info: "Dystopie & Überwachung – Propaganda durchschauen, Passiv, Textanalyse.", href: "/demo/circle-protocol/", lv: ["11", "13"], tags: ["B2", "ca. 90 Minuten"] },
    { icon: "🌱", title: "Doom Loop", info: "Sachtextanalyse: Wie kommt man raus aus dem Klima-Fatalismus?", href: "/demo/doom-loop/", lv: ["13"], tags: ["Textanalyse", "60–90 Minuten", "mit KI-Feedback"] },
    { icon: "🖼", title: "What’s Yours Is Mine", info: "Kunst, Instagram und 100.000-Dollar-Selfies – Textanalyse im Kunstbetrieb.", href: "/demo/whats-yours-is-mine/", lv: ["13"], tags: ["Textanalyse", "LK", "mit KI-Feedback"] },
    { icon: "🤖", title: "TSST Lockdown", info: "KI & Robotik: Das Labor ist abgeriegelt – findet den Ausweg.", href: "/demo/lab-lockdown/", lv: ["13"], tags: ["AI & Robotics", "ca. 90 Minuten"] },
    { icon: "💌", title: "The Letter Must Arrive", info: "Romeo + Juliet in Verona Beach: Der Brief muss ankommen!", href: "/demo/romeo-and-juliet/", lv: ["13"], tags: ["Film", "LK"] },
  ]},
  { id: "grammatik", title: "📚 Grammatik", intro: "Erklärungen, Spickzettel und Übungen – in deinem Tempo, so oft du willst.", items: [
    { icon: "⚽", title: "Simple Past Quest", info: "Regelmäßig, unregelmäßig, Verneinung & Fragen.", href: "/demo/simple-past-quest/", lv: ["10"], tags: ["Klasse 9/10", "Spickzettel"] },
    { icon: "⏳", title: "Tense Trainer", info: "Zeitformen Klasse 5–10 – einzeln, im Vergleich und gemischt, mit Spickzettel.", href: "/demo/tense-quest/", lv: ["10"], tags: ["alle Zeiten", "Arcade"] },
    { icon: "⚙️", title: "Engineering Grammar Lab", info: "Alle Zeiten & Strukturen mit Technik-Themen.", href: "/demo/engineering-lab/", lv: ["13", "all"], tags: ["Berufskolleg", "Spickzettel"] },
    { icon: "📚", title: "Abitur Grammar Lab", info: "Grammatik fürs Abi: Übungen und Spickzettel.", href: "/abitur-lab/", lv: ["11", "13"], tags: ["Oberstufe"] },
  ]},
  { id: "abi", title: "🎓 Abi-Training", intro: "Trainiere die Aufgaben, die im Abi drankommen – mit Tipps, Formulierungshilfen und KI-Rückmeldung.", items: [
    { icon: "📰", title: "Text Analysis Trainer", info: "These, Stilmittel, PEEL-Absätze und komplette Analysen üben – mit Rückmeldung.", href: "/demo/academy/textanalyse/", lv: ["11", "13"], tags: ["Analysis", "mit KI-Feedback"], isNew: true },
    { icon: "💬", title: "Comment Trainer", info: "Kommentar schreiben üben: Argumente finden, PEEL-Absätze bauen, Gegenargumente entkräften – mit Themen aus Technik und Gestaltung.", href: "/demo/academy/comment/", lv: ["11", "13"], tags: ["Comment", "mit KI-Feedback"], isNew: true },
    { icon: "🖼️", title: "Cartoon Analysis Trainer", info: "Describe – analyse – evaluate: 12 Übungs-Cartoons in 4 Themen Schritt für Schritt knacken.", href: "/demo/academy/cartoon/", lv: ["11", "13"], tags: ["Cartoon", "mit KI-Feedback"], isNew: true },
    { icon: "🌉", title: "Mediation Trainer", info: "Sprachmittlung üben: Wichtiges auswählen, umschreiben statt übersetzen, für die richtige Person schreiben.", href: "/demo/academy/mediation/", lv: ["11", "13"], tags: ["Mediation", "mit KI-Feedback"], isNew: true },
    { icon: "📣", title: "Ad Analysis Trainer", info: "Werbung beschreiben, durchschauen und bewerten: Slogan, Bild, Zielgruppe, AIDA und Strategien – an erfundenen Anzeigen oder eigenen Fotos.", href: "/demo/academy/werbung/", lv: ["11", "13"], tags: ["Advertising", "mit KI-Feedback"], isNew: true },
    { icon: "🖼️", title: "Painting Analysis Trainer", info: "Gemälde beschreiben, analysieren und kommentieren – mit acht bekannten Werken von van Gogh bis Cassatt oder einem eigenen Bild.", href: "/demo/academy/gemaelde/", lv: ["11", "13"], tags: ["Painting", "mit KI-Feedback"], isNew: true },
    { icon: "📊", title: "Chart & Graph Trainer", info: "Diagramme lesen und auf Englisch auswerten: Fakten prüfen, Trendwörter, Beschreibung und Erklärung.", href: "/demo/academy/charts/", lv: ["11", "13"], tags: ["Charts", "mit KI-Feedback"], isNew: true },
    { icon: "✂️", title: "Summary Trainer", info: "Texte zusammenfassen: Hauptaussagen finden, mit TATT beginnen, in eigenen Worten kürzen.", href: "/demo/academy/summary/", lv: ["11", "13"], tags: ["Summary", "mit KI-Feedback"], isNew: true },
    { icon: "🎧", title: "Listening Exam", info: "Hörverstehen im Prüfungsformat: 30 Minuten, höchstens zweimal hören, 20 Punkte. Mit fertigen Tests oder eigenem Thema.", href: "/demo/academy/hoerpruefung/", lv: ["11", "13"], tags: ["Listening", "30 Minuten"], isNew: true },
    { icon: "🎓", title: "Abi Simulator", info: "Komplette Probeprüfung mit Uhr: Hören, Mediation und Schreiben, danach eine Gesamteinschätzung.", href: "/demo/academy/abi-simulator/", lv: ["13"], tags: ["Probeprüfung", "mit KI-Feedback"], isNew: true },
    { icon: "🥋", title: "Operator Dojo", info: "Abi-Operatoren trainieren: Lernkarten, Anforderungsbereiche, Fehler finden.", href: "/demo/operatoren-dojo/", lv: ["11", "13"], tags: ["Gürtel-System"] },
  ]},
  { id: "fach", title: "🛠️ Fachenglisch", intro: "Englisch für deinen Schwerpunkt: Technik verständlich erklären und über Kunst und Design mitreden.", items: [
    { icon: "⚙️", title: "Tech Explainer", info: "Geräte und Abläufe auf Englisch erklären: Bauteile, Reihenfolge, Passiv – von der Wärmepumpe bis zum Sortierroboter.", href: "/demo/academy/technik/", lv: ["11", "13", "all"], tags: ["Technik", "mit KI-Feedback"], isNew: true },
    { icon: "🎨", title: "Art & Design Topics", info: "Kurze Texte zu Arts and Crafts, Bauhaus, Nachhaltigkeit, Vielfalt und Theater, mit Wortschatz, Fakten und Kommentar.", href: "/demo/academy/artdesign/", lv: ["11", "13", "all"], tags: ["Gestaltung", "mit KI-Feedback"], isNew: true },
  ]},
  { id: "skills", title: "🎧 Wortschatz", intro: "Hörverstehen trainieren, Vokabeln allein üben und im Duell festigen.", items: [
    { icon: "🎧", title: "Listening Studio", info: "Erstelle dir deinen eigenen Hörtext – Thema und Niveau wählst du selbst. Mit Aufgaben und Lösung.", href: "/demo/academy/listening/", lv: ["10", "11", "13", "all"], tags: ["A2–C1", "mit KI"], isNew: true },
    { icon: "🛰️", title: "Vocab Voyager", info: "Vokabeln allein trainieren wie in einer Sprach-App: kurze Lektionen, schlaue Wiederholung und ein Vokabeltest mit Note – auch mit eigenen Themen.", href: "/demo/academy/vokabeln/", lv: ["10", "11", "13", "all"], tags: ["allein üben", "Vokabeltest", "eigene Themen"], isNew: true },
    { icon: "🥊", title: "Word Fighters", info: "Vokabel-Duell zu zweit an einem iPad – wer zuerst richtig tippt, trifft.", href: "/demo/vokabel-duell/", lv: ["10", "11", "13", "all"], tags: ["zu zweit", "mit Sound"] },
  ]},
];
