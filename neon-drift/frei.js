/* Neon Drift, freie Seite: ersetzt academy/arcade/core.js. Kein Lumina, kein Zeitlimit, keine Anmeldung, keine Wege in Lerngalaxie oder Academy.
   Alle Strecken und Autos sind offen. Rekord, Tuning und Einstellungen bleiben nur auf diesem Gerät. */
window.ARC = (function () {
  "use strict";
  var nix = function () {}, ja = function (v) { return function () { return v; }; }, still = function () { return Promise.resolve(null); }, KEY = "neon-drift-frei-rekord";
  function best() { try { return Math.max(0, Math.floor(+localStorage.getItem(KEY)) || 0); } catch (e) { return 0; } }
  return { frei: true, alleStrecken: true, BASE: "", lg: false, lk: false, tuningProfile: ja("frei"),
    locked: ja(false), checkLock: function () { return Promise.resolve(false); }, playLeft: ja(Infinity), freeAt: ja(""), addPlay: nix,
    access: ja("today"), begin: ja(true), rent: ja(false), dust: ja(0), toast: nix, pull: still,
    game: ja({ id: "neon-drift", rent: 0, nohs: true }), state: function () { return { hs: { "neon-drift": best() }, hp: -1 }; },
    finish: function (id, n) { var alt = best(), rec = n > alt; if (rec) try { localStorage.setItem(KEY, String(n)); } catch (e) {} return { best: Math.max(alt, n), record: rec }; },
    hsOn: ja(false), hsAsk: ja(false), hsName: ja(""), hsSend: still, hsJoin: still, hsNo: nix };
})();
