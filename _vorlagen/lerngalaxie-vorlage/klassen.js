/* ======================================================================
   KLASSEN-ACADEMIES – welche Klasse welche Missionen sieht
   Link für die Klasse:  https://eure-adresse.github.io/academy/?k=CODE
   (QR-Codes und Links stehen in der Lehrkraft-Übersicht „Meine Academies“: /academy-klassen/)

   Unten stehen zwei BEISPIEL-Klassen. Claude ersetzt sie durch eure eigenen, zum Beispiel:
     „Leg in meiner Lerngalaxie die Klassen HBT24 und KFZ25 an.“

   - Der CODE bekommt einen schwer zu erratenden Zusatz (z. B. hbt24-7c1e, vier zufällige Zeichen),
     damit Lernende nicht einfach die Academy einer anderen Klasse aufrufen.
   - Wer einmal über den Klassen-Link kam, landet auf diesem Gerät immer wieder in seiner Klassen-Academy
     (auch über die Zurück-Knöpfe der Escape Rooms).
   - Missionen werden über ihre Adresse (href aus missionen.js) freigegeben. Mit eurem Google-Script ändert ihr sie
     auch selbst in „Meine Academies“ (Auswahlmenü und ✕).
   - Eigenes Kachelbild (freiwillig):  bild: "GI-4"  (GI-1 … GI-5 technisch, GG-1 … GG-5 kreativ).
   - Code nachträglich ändern = alter Link geht nicht mehr. Keine Namen von Lernenden hier eintragen.
   ====================================================================== */
window.ACA_KLASSEN = {
  "10a-beispiel": {
    name: "10a", stufe: "Klasse 10 · Beispiel",
    missionen: [
      "/grand-theft-doener-3/", "/grand-theft-doener-4/", "/grand-theft-doener-5/", "/grand-theft-doener-6/", "/christmas-carol/",
      "/simple-past-quest/", "/tense-quest/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
  "12b-beispiel": {
    name: "12b", stufe: "Klasse 12 · Beispiel",
    missionen: [
      "/circle-protocol/", "/doom-loop/", "/whats-yours-is-mine/", "/slay-the-dragon/", "/short-story-lab/",
      "/engineering-lab/", "/abitur-lab/",
      "/academy/textanalyse/", "/academy/comment/", "/academy/cartoon/", "/academy/mediation/", "/academy/summary/", "/academy/charts/",
      "/academy/werbung/", "/academy/gemaelde/", "/academy/abi-simulator/", "/operatoren-dojo/",
      "/academy/vokabeln/", "/vokabel-duell/",
    ],
  },
};

/* Kennzeichen, das „Meine Academies“ beim Speichern an die Liste hängt. Nicht ändern. */
window.ACA_NEU = "n:2026-12-23";
/* Missionen einer Klasse: gespeicherte Liste aus „Meine Academies“, sonst die Liste oben. */
window.ACA_MISSIONEN = function (code, list) {
  var K = window.ACA_KLASSEN[code] || {};
  return (Array.isArray(list) ? list : K.missionen || []).filter(function (h) { return h !== window.ACA_NEU; });
};
