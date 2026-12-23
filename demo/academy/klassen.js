/* DEMO – Klassen-Academies (Beispiel-Klassen)
   Link für die Klasse:  /demo/academy/?k=CODE   ·   Übersicht für die Lehrkraft: /demo/academy-klassen/
   In der echten Lerngalaxie stehen hier die eigenen Klassen (siehe /academy/klassen.js). */
window.ACA_KLASSEN = {
  "11a-demo": {
    name: "11a", stufe: "Beispiel · Klasse 11",
    missionen: [
      "/christmas-carol/", "/slay-the-dragon/", "/short-story-lab/", "/circle-protocol/",
      "/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "13b-demo": {
    name: "13b", stufe: "Beispiel · Klasse 13",
    missionen: [
      "/christmas-carol/", "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/lab-lockdown/",
      "/engineering-lab/", "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
};

/* Neue Missionen vom 23.12.2026: Bis eine Klasse in „Meine Academies“ das nächste Mal gespeichert wird, kommen sie automatisch zu ihrer Liste dazu
   (GG-Klassen: Werbung und Gemälde statt Cartoons). Beim Speichern merkt sich die Liste das Kennzeichen ACA_NEU, danach gilt genau, was dort steht. */
window.ACA_NEU = "n:2026-12-23";
/* Seit 23.12.2026 nicht mehr in der Academy: Listening Exam, Tech Explainer, Art & Design Topics (deren Texte stecken jetzt im Comment und Mediation Trainer). Auch aus schon gespeicherten Klassenlisten herausnehmen. */
var ACA_WEG = /\/academy\/(hoerpruefung|technik|artdesign)\//;
window.ACA_MISSIONEN = function (code, list) {
  var K = window.ACA_KLASSEN[code] || {}, own = Array.isArray(list), l = (own ? list : K.missionen || []).filter(function (h) { return !ACA_WEG.test(h); });
  if (l.indexOf(window.ACA_NEU) >= 0) return l.filter(function (h) { return h !== window.ACA_NEU; });
  /* Demo: alle neuen Seiten für beide Beispielklassen */
  ["summary", "werbung", "gemaelde", "charts"].concat(/13/.test(K.stufe) ? ["abi-simulator"] : []).forEach(function (n) { var h = "/academy/" + n + "/"; if (l.indexOf(h) < 0) l.push(h); });
  return l; };
