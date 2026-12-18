/* ======================================================================
   KLASSEN-ACADEMIES – welche Klasse welche Missionen sieht
   Link für die Klasse:  https://brian19jaeger79-del.github.io/academy/?k=CODE
   (QR-Codes und Links stehen in der Lehrkraft-Übersicht „Meine Academies“: /academy-klassen/)

   - Der CODE hat absichtlich einen schwer zu erratenden Zusatz (z. B. gg26-285e),
     damit Lernende nicht einfach die Academy einer anderen Klasse aufrufen.
   - Wer einmal über den Klassen-Link kam, landet auf diesem Gerät immer wieder in seiner Klassen-Academy
     (auch über die Zurück-Knöpfe der Escape Rooms).
   - Missionen werden über ihre Adresse (href aus missionen.js) freigegeben.
   - Neue Klasse: einfach einen weiteren Eintrag anlegen. Code nachträglich ändern = alter Link geht nicht mehr.
   ====================================================================== */
window.ACA_KLASSEN = {
  "gg26-285e": {
    name: "GG26", stufe: "Klasse 11 · Gestaltungstechnik",
    missionen: [
      "/christmas-carol/", "/slay-the-dragon/", "/short-story-lab/", "/circle-protocol/",
      "https://jaegers-escaperooms.netlify.app/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gi26-025e": {
    name: "GI26", stufe: "Klasse 11 · Ingenieurwissenschaften",
    missionen: [
      "/christmas-carol/", "/slay-the-dragon/", "/short-story-lab/", "/circle-protocol/",
      "/engineering-lab/", "https://jaegers-escaperooms.netlify.app/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gg24-9be0": {
    name: "GG24", stufe: "Klasse 13 · Gestaltungstechnik",
    missionen: [
      "/christmas-carol/", "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/romeo-and-juliet/",
      "https://jaegers-escaperooms.netlify.app/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "gi24a-519c": {
    name: "GI24a", stufe: "Klasse 13 · Ingenieurwissenschaften",
    missionen: [
      "/christmas-carol/", "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/lab-lockdown/", "/romeo-and-juliet/",
      "/engineering-lab/", "https://jaegers-escaperooms.netlify.app/abitur-lab/",
      "/academy/textanalyse/", "/academy/cartoon/", "/operatoren-dojo/",
      "/academy/listening/", "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
};
