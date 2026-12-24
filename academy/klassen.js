/* ======================================================================
   KLASSEN-ACADEMIES – welche Klasse welche Missionen sieht
   Link für die Klasse:  https://brian19jaeger79-del.github.io/academy/?k=CODE
   (QR-Codes und Links stehen in der Lehrkraft-Übersicht „Meine Academies“: /academy-klassen/)

   - Der CODE hat absichtlich einen schwer zu erratenden Zusatz (z. B. gg26-285e),
     damit Lernende nicht einfach die Academy einer anderen Klasse aufrufen.
   - Wer einmal über den Klassen-Link kam, landet auf diesem Gerät immer wieder in seiner Klassen-Academy
     (auch über die Zurück-Knöpfe der Escape Rooms).
   - Missionen werden über ihre Adresse (href aus missionen.js) freigegeben.
   - Reiter „Arbeitsblätter“ (arbeitsblaetter.js) hat jede Klasse von selbst, auch jede neue. Abschalten nur mit  arbeitsblaetter: false
   - Neue Klasse: einfach einen weiteren Eintrag anlegen. Code nachträglich ändern = alter Link geht nicht mehr.
   ====================================================================== */
window.ACA_KLASSEN = {
  "gg26-285e": {
    name: "GG26", stufe: "Klasse 11 · Gestaltungstechnik",
    missionen: [
      "/christmas-carol/", "/slay-the-dragon/", "/short-story-lab/", "/circle-protocol/",
      "/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gi26-025e": {
    name: "GI26", stufe: "Klasse 11 · Ingenieurwissenschaften",
    missionen: [
      "/christmas-carol/", "/slay-the-dragon/", "/short-story-lab/", "/circle-protocol/",
      "/engineering-lab/", "/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gg24-9be0": {
    name: "GG24", stufe: "Klasse 13 · Gestaltungstechnik",
    missionen: [
      "/christmas-carol/", "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/romeo-and-juliet/",
      "/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gi24a-519c": {
    name: "GI24a", stufe: "Klasse 13 · Ingenieurwissenschaften",
    missionen: [
      "/christmas-carol/", "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/lab-lockdown/", "/romeo-and-juliet/",
      "/engineering-lab/", "/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
};

/* Neue Missionen vom 23.12.2026: Bis eine Klasse in „Meine Academies“ das nächste Mal gespeichert wird, kommen sie automatisch zu ihrer Liste dazu
   (GG-Klassen: Werbung und Gemälde statt Cartoons). Beim Speichern merkt sich die Liste das Kennzeichen ACA_NEU, danach gilt genau, was dort steht. */
window.ACA_NEU = "n:2026-12-23";
/* Seit 23.12.2026 nicht mehr in der Academy: Listening Studio, Listening Exam, Tech Explainer, Art & Design Topics (deren Texte stecken jetzt im Comment und Mediation Trainer). Auch aus schon gespeicherten Klassenlisten herausnehmen. */
var ACA_WEG = /\/academy\/(listening|hoerpruefung|technik|artdesign)\//;
/* Zusatz-Missionen für einzelne Klassen (Reihe zum Arts and Crafts Movement, 24.12.2026): kommen auch zu schon gespeicherten Listen dazu,
   bis die Klasse in „Meine Academies“ das nächste Mal gespeichert wird. Danach gilt genau, was dort steht (Kennzeichen ACA_PLUS_ID in der Liste). */
window.ACA_PLUS_ID = "p:2026-12-24";
window.ACA_PLUS = { "gg24-9be0": ["/the-vanishing-pattern/", "/academy/mediation/", "/academy/comment/", "/academy/gemaelde/", "/academy/factcheck/"] };
window.ACA_MISSIONEN = function (code, list) {
  var has = Array.isArray(list) && list.indexOf(ACA_PLUS_ID) >= 0, l = acaGrund((list || null) && list.filter(function (h) { return h !== ACA_PLUS_ID; }), code);
  if (!has) (ACA_PLUS[code] || []).forEach(function (h) { if (l.indexOf(h) < 0) l.push(h); });
  return l; };
function acaGrund(list, code) {
  var K = window.ACA_KLASSEN[code] || {}, own = Array.isArray(list), l = (own ? list : K.missionen || []).filter(function (h) { return !ACA_WEG.test(h); });
  if (l.indexOf(window.ACA_NEU) >= 0) return l.filter(function (h) { return h !== window.ACA_NEU; });
  var gg = /^GG/i.test(K.name), gi = /^GI/i.test(K.name); if (!gg && !gi) return l;
  if (gg) l = l.filter(function (h) { return h.indexOf("/academy/cartoon/") < 0; });
  ["summary"].concat(gg ? ["werbung", "gemaelde"] : ["charts"], /13/.test(K.stufe) ? ["abi-simulator"] : []).forEach(function (n) { var h = "/academy/" + n + "/"; if (l.indexOf(h) < 0) l.push(h); });
  return l; }
