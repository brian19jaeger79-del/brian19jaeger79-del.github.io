/* Lerngalaxie Academy – gekauftes Aussehen der Übersichtsseite (Chip-Shop): Welt und Outfit.
   Hier stehen die Farben jeder Welt; bewegt werden sie in worlds.js, eingebunden von motion.js.
   Muss im <head> stehen: So ist die richtige Welt schon beim ersten Bild da.
   NEUE WELT: Bilder w-<kürzel>-himmel.webp und w-<kürzel>-land.webp (3:1) plus kleine Fassungen mit „-s“ nach art/shop legen,
   unten eintragen und in arcade/core.js (SHOP) mit Preis ergänzen. (Die Welt „schlacht“ hat ihre Szene in schlacht.js.) Ohne Szene in worlds.js bleibt die Welt ein Standbild.
     sky/page/land = Farben: Himmel oben, hinter den Karten, Übergang zur Landschaft · hero/text = Schrift im Himmel / hinter den Karten
     glow = Farbe direkt unter dem Himmel (fehlt sie, gilt page) · up: 1 = es gibt w-<kürzel>-oben.webp (Landschaft wächst nach oben weiter)
     Jede Welt braucht außerdem w-<kürzel>-unten.webp (Himmel läuft hinter den Reitern weiter); beide erzeugen die Skripte in _vorlagen/welten-uebergaenge.
     mid: 1 = es gibt w-<kürzel>-mitte.webp (ruhiges Bild hinter den Karten, senkrecht kachelbar)
     em = Verlauf „Academy“ · veil = ruhige Fläche hinter der Überschrift · cloud = Deckkraft der ziehenden Wolken */
(function () {
  "use strict";
  var ART = "/academy/design/art/", NIGHT = ["#ffe9b8", "#ffc566", "#ffab5e"], D = document.documentElement;
  var WORLDS = {
    elben: { sky: "#9fcbea", glow: "#f3ecdc", page: "#f4eddd", land: "#f4eddd", up: 1, mid: 1, hero: "#123f3a", text: "#2b4a3d", em: ["#9a4a12", "#b8661a", "#87400f"], veil: "240,249,255", cloud: .4 },
    mondnacht: { sky: "#263756", page: "#3d5e82", land: "#173357", hero: "#fff", text: "#fff", em: NIGHT, veil: "20,36,70", cloud: .16 },
    neonstadt: { sky: "#5f5089", page: "#c693a7", land: "#ada4cb", up: 1, hero: "#fff", text: "#26193f", em: ["#fff0b8", "#ffd27a", "#ffc0a0"], veil: "66,42,104", cloud: .3 },
    eisringe: { sky: "#1b3150", page: "#76aabb", land: "#8fc0d4", up: 1, hero: "#fff", text: "#0c2238", em: ["#e6fffb", "#9df0e4", "#7fd6ff"], veil: "18,44,72", cloud: .2 },
    glut: { sky: "#3f1822", page: "#8a4537", land: "#774841", up: 1, hero: "#fff", text: "#fff", em: ["#ffe39a", "#ffb04a", "#ff8a3c"], veil: "58,16,26", cloud: 0 },
    unterwasser: { sky: "#6fc9d7", page: "#5aa4b3", land: "#4eafc1", up: 1, hero: "#fff", text: "#052a35", em: ["#fff6c9", "#ffe58a", "#ffd9a8"], veil: "8,78,100", cloud: 0 },
    loch: { sky: "#15161f", page: "#2a2c3e", land: "#131725", hero: "#fff", text: "#fff", em: NIGHT, veil: "14,16,28", cloud: 0 },
    schlacht: { sky: "#0a111b", page: "#1d2940", land: "#0b121d", hero: "#fff", text: "#fff", em: NIGHT, veil: "8,13,22", cloud: 0 },
    riss: { sky: "#191c3c", page: "#2c3260", land: "#21284a", hero: "#fff", text: "#fff", em: NIGHT, veil: "16,20,52", cloud: .1 },
    kirsch: { sky: "#e3c2d1", page: "#f7d3c6", land: "#efc8c8", up: 1, hero: "#3b1c3d", text: "#4a2a45", em: ["#a8315f", "#c9447a", "#93284f"], veil: "255,236,238", cloud: .6 },
    zucker: { sky: "#b1bde5", page: "#e8d1d9", land: "#f7d3db", up: 1, hero: "#32235c", text: "#43305f", em: ["#a72b78", "#c93f8c", "#7c3aa8"], veil: "255,244,252", cloud: .7 },
    dschungel: { sky: "#355a4a", glow: "#cdcf9d", page: "#b2c99e", land: "#9dbb8d", up: 1, hero: "#fff", text: "#1f2a16", em: ["#fff2b0", "#ffd970", "#ffe29a"], veil: "22,56,44", cloud: .12 },
    strand: { sky: "#4ba4d6", page: "#e1e9e4", land: "#68b1da", up: 1, hero: "#08284e", text: "#1d3f5c", em: ["#0b2f6b", "#123f86", "#0a2858"], veil: "225,248,255", cloud: .75 },
    winter: { sky: "#4a4c78", page: "#d3a8a6", land: "#99a9c8", up: 1, hero: "#fff", text: "#33203f", em: NIGHT, veil: "52,42,92", cloud: .25 },
    herbst: { sky: "#dc9072", glow: "#efbd8c", page: "#f1c79b", land: "#eab988", up: 1, hero: "#3d1710", text: "#4a2415", em: ["#7a1f12", "#98301a", "#6a1a10"], veil: "255,214,160", cloud: .45 }
  };
  function read() { /* noch vor core.js: nur lesen, die Prüfung macht ARC.worn() */
    try { var demo = !!window.__DEMO_MODE__, t = demo ? (sessionStorage.getItem("arc-test") === "1" || /[?&]arctest=1/.test(location.search)) : !!localStorage.getItem("lw-teacher");
      if (t) return JSON.parse(sessionStorage.getItem("arc-try") || "{}") || {};
      return (JSON.parse(localStorage.getItem("aca-arc") || "{}") || {}).on || {}; } catch (e) { return {}; } }
  var now = { w: "", o: "" }, trying = null, VARS = ["sky", "glow", "page", "land", "hero", "text", "em", "veil", "cloud"];
  function set(l) {
    var w = WORLDS[l.w] ? l.w : "", o = /^[a-z]+$/.test(l.o || "") ? l.o : "", X = WORLDS[w];
    if (w === now.w && o === now.o) return; now = { w: w, o: o };
    D.classList.toggle("look", !!w); VARS.forEach(function (v) { if (!X) D.style.removeProperty("--l-" + v); else D.style.setProperty("--l-" + v, v === "em" ? "linear-gradient(110deg," + X.em.join(",") + ")" : X[v] == null ? X.page : X[v]); });
    /* Bild hinter der Zeichenfläche: sichtbar, bis die Ebenen geladen sind */
    D.style.setProperty("--skyimg", "url(" + ART + (w ? "shop/w-" + w + "-himmel" : o ? "motion/sky-bg" : "sky") + ".webp)");
    D.style.setProperty("--landimg", "url(" + ART + (w ? "shop/w-" + w + "-land" : "surface") + ".webp)");
    /* Fortsetzung der Landschaft nach oben (w-<kürzel>-oben.webp) und des Himmels nach unten (-unten.webp), damit Bäume und Himmel nicht an der Bildkante abreißen */
    D.classList.toggle("lookup", !!(X && X.up)); if (X && X.up) D.style.setProperty("--upimg", "url(" + ART + "shop/w-" + w + "-oben.webp)"); else D.style.removeProperty("--upimg");
    D.classList.toggle("lookmid", !!(X && X.mid)); if (X && X.mid) D.style.setProperty("--midimg", "url(" + ART + "shop/w-" + w + "-mitte.webp)"); else D.style.removeProperty("--midimg");
    if (w) D.style.setProperty("--downimg", "url(" + ART + "shop/w-" + w + "-unten.webp)"); else D.style.removeProperty("--downimg");
    window.dispatchEvent(new Event("acalook"));
  }
  window.ACA_LOOK = { WORLDS: WORLDS, get now() { return now; }, get trying() { return trying; },
    /* sync: Angezogenes zeigen (oder die laufende Anprobe) */
    sync: function () { var l = window.ARC ? ARC.worn() : read(); if (trying) { l = Object.assign({}, l); l[trying.kind] = trying.key; } set(l); return l; },
    preview: function (kind, key) { trying = kind ? { kind: kind, key: key } : null; this.sync(); } };
  ACA_LOOK.sync();
})();
