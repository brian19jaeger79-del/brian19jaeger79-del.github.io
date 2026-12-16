/* Herrn Jaegers Lernwelt – iPad-Schutz für die Escape Rooms
   Einbinden direkt nach <body>:  <script src="/demo/lib/ipad-guard.js"></script>
   1. Zurück-Taste / Wischgeste vom Rand verlässt den Raum nicht mehr (kurzer Hinweis statt dessen).
      Navigation innerhalb des Raums (z. B. #lehrer) funktioniert weiter.
   2. Kein Neuladen durch Herunterziehen, kein Zoomen mit zwei Fingern / Doppeltipp,
      kein versehentliches Markieren oder Lupen-Menü bei langem Drücken (Eingabefelder bleiben normal). */
(function () {
  if (window.__lwGuard) return; window.__lwGuard = true;

  /* ---------- Gesten ---------- */
  var css = document.createElement("style");
  css.textContent =
    "html,body{overscroll-behavior:none}" +
    "html{touch-action:manipulation}" +
    "body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}" +
    "input,textarea,select,[contenteditable],[contenteditable] *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}";
  (document.head || document.documentElement).appendChild(css);
  ["gesturestart", "gesturechange"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });

  /* ---------- Zurück-Taste ---------- */
  var H = window.history, origPush = H.pushState, origReplace = H.replaceState, cur = location.href;
  var marked = function () { return H.state && H.state.lwGuard; };
  // Räume rufen selbst history.replaceState(null, …) auf – dabei die Markierung erhalten
  H.replaceState = function (s, t, u) {
    var r = origReplace.call(H, s == null && marked() ? { lwGuard: 1 } : s, t, u); cur = location.href; return r;
  };
  H.pushState = function (s, t, u) { var r = origPush.apply(H, arguments); cur = location.href; return r; };
  function arm() { if (!marked()) { try { origPush.call(H, { lwGuard: 1 }, "", location.href); cur = location.href; } catch (e) {} } }
  arm();
  // Safari/Chrome werten Einträge ohne Antippen teils nicht – beim ersten Tippen sicherheitshalber nochmal
  var once = function () { arm(); document.removeEventListener("pointerdown", once, true); };
  document.addEventListener("pointerdown", once, true);
  addEventListener("hashchange", function () { cur = location.href; });
  addEventListener("popstate", function (e) {
    if (e.state && e.state.lwGuard) { cur = location.href; return; }      // zurück auf den eigenen Eintrag – alles gut
    if (location.href !== cur) {                                            // Wechsel innerhalb des Raums (#lehrer ↔ Spiel)
      try { origReplace.call(H, { lwGuard: 1 }, "", location.href); } catch (err) {}
      cur = location.href; return;
    }
    try { origPush.call(H, { lwGuard: 1 }, "", location.href); } catch (err) {} // Raum würde verlassen → abfangen
    hint();
  });
  var tip = null, tm = 0;
  function hint() {
    if (!tip) {
      tip = document.createElement("div");
      tip.setAttribute("role", "status");
      tip.style.cssText = "position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483646;" +
        "background:rgba(20,20,28,.94);color:#fff;font:700 16px/1.35 system-ui,-apple-system,sans-serif;padding:12px 20px;border-radius:999px;" +
        "box-shadow:0 8px 30px rgba(0,0,0,.35);text-align:center;max-width:90vw;transition:opacity .3s;pointer-events:none";
      tip.textContent = "↩︎ Zurück ist im Spiel gesperrt – bitte die Knöpfe im Raum benutzen.";
      document.body.appendChild(tip);
    }
    tip.style.opacity = "1"; clearTimeout(tm); tm = setTimeout(function () { tip.style.opacity = "0"; }, 2600);
  }
})();
