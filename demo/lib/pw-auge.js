/* Mr. Jaeger's Lerngalaxie – Passwort anzeigen (Auge im Passwortfeld)
   Einbinden:  <script src="/lib/pw-auge.js?v=1" defer></script>      (lw-gate.js lädt es selbst nach)
   Findet jedes <input type="password"> der Seite, auch später eingeblendete, und setzt rechts ins Feld einen
   Auge-Knopf: antippen = Passwort sichtbar, noch einmal antippen = wieder verdeckt. Anfangs ist es immer verdeckt.
   Ein Feld ohne Auge lassen: data-no-auge am <input>. */
(function () {
  if (window.LWAuge) return; window.LWAuge = true;
  var D = document;
  var AUF = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  var ZU = AUF + '<path d="M4 20 20 4"/>';
  function bild(p) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }

  var css = D.createElement("style");
  css.textContent =
    ".pwa-w{position:relative!important;display:block;min-width:0;box-sizing:border-box}" +
    ".pwa-w>input{width:100%!important;margin:0!important;box-sizing:border-box!important;padding-right:50px!important}" +
    ".pwa-w>input.pwa-mitte{padding-left:50px!important}" +
    ".pwa-w>input::-ms-reveal{display:none}" +
    ".pwa-w>button.pwa-b{all:unset!important;position:absolute!important;right:3px!important;top:50%!important;transform:translateY(-50%)!important;width:44px!important;height:44px!important;max-height:100%!important;" +
    "display:flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;cursor:pointer!important;border-radius:10px!important;opacity:.72!important;z-index:1!important;-webkit-tap-highlight-color:transparent!important;touch-action:manipulation!important}" +
    ".pwa-w>button.pwa-b:hover,.pwa-w>button.pwa-b[aria-pressed=true]{opacity:1!important}" +
    ".pwa-w>button.pwa-b:focus-visible{outline:3px solid currentColor!important;outline-offset:-5px!important;opacity:1!important}" +
    ".pwa-w>button.pwa-b svg{display:block!important;width:22px!important;height:22px!important;pointer-events:none!important}";
  (D.head || D.documentElement).appendChild(css);

  function auge(inp) {
    if (inp.__auge || inp.hasAttribute("data-no-auge") || !inp.parentNode) return;
    inp.__auge = true;
    var aktiv = D.activeElement === inp, cs = getComputedStyle(inp), farbe = cs.color;
    var en = /teacher code|^password$/i.test(inp.placeholder || "");
    var w = D.createElement("span"); w.className = "pwa-w";
    /* Platz des Feldes übernehmen (Abstände, Anteil in Flex-Zeilen) */
    w.style.margin = cs.marginTop + " " + cs.marginRight + " " + cs.marginBottom + " " + cs.marginLeft;
    w.style.flex = cs.flexGrow + " " + cs.flexShrink + " " + cs.flexBasis;
    if (/flex/.test(getComputedStyle(inp.parentNode).display) && cs.flexBasis === "auto") w.style.width = "100%";
    if (cs.maxWidth !== "none") w.style.maxWidth = cs.maxWidth;
    if (cs.textAlign === "center") inp.classList.add("pwa-mitte");
    /* sichtbar ist es ein Textfeld: Tablets sollen dann nichts großschreiben oder „verbessern“ */
    inp.setAttribute("autocapitalize", "off"); inp.setAttribute("autocorrect", "off"); inp.setAttribute("spellcheck", "false");
    var b = D.createElement("button"); b.type = "button"; b.className = "pwa-b";
    b.style.setProperty("color", farbe, "important");
    function zeig(an) {
      b.innerHTML = bild(an ? ZU : AUF); b.setAttribute("aria-pressed", an ? "true" : "false");
      b.setAttribute("aria-label", en ? "Show password" : "Passwort anzeigen");
      b.title = an ? (en ? "Hide password" : "Passwort verbergen") : (en ? "Show password" : "Passwort anzeigen");
    }
    /* Feld behält beim Antippen den Fokus, die Tablet-Tastatur bleibt offen */
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var an = inp.type === "password", fokus = D.activeElement === inp, a = inp.selectionStart, z = inp.selectionEnd;
      inp.type = an ? "text" : "password"; zeig(an);
      if (fokus) { try { inp.setSelectionRange(a, z); } catch (err) {} }
    });
    zeig(false);
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp); w.appendChild(b);
    if (aktiv) { try { inp.focus({ preventScroll: true }); } catch (err) {} }
  }
  function alle(n) {
    if (n.nodeType !== 1) return;
    if (n.matches('input[type="password"]')) auge(n);
    else if (n.firstElementChild) Array.prototype.forEach.call(n.querySelectorAll('input[type="password"]'), auge);
  }
  function start() {
    alle(D.documentElement);
    new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.isConnected) alle(n); }); }); })
      .observe(D.documentElement, { childList: true, subtree: true });
  }
  start();
})();
