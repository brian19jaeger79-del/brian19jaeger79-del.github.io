/* Mr. Jaeger's Lerngalaxie – Rückweg aus den Escape Rooms
   Setzt oben links einen kleinen Knopf in die Kopfzeile des Raums (.bar .in / .topbar .in). Verdeckt ein Titelbild oder Film
   die Kopfzeile, schwebt derselbe Knopf in der Ecke. Läuft schon ein Spiel, wird vor dem Verlassen nachgefragt.
   Ziel: Lernende → Lerngalaxie Academy (Reiter Escape Rooms), entsperrte Lehrkraft-Geräte → Lerngalaxie.
   Einbinden:  <script src="/lib/raum-zurueck.js?v=1" defer></script>   (Demo: /demo/lib/…) */
(function () {
  "use strict";
  if (window.__raumZurueck) return; window.__raumZurueck = 1;
  var D = document, DEMO = /^\/demo\//.test(location.pathname), BASE = DEMO ? "/demo" : "", aca = true;
  try {
    if (DEMO) { if (/\/demo\/academy\//.test(D.referrer)) sessionStorage.setItem("rz-aca", "1"); aca = sessionStorage.getItem("rz-aca") === "1"; }
    else aca = !localStorage.getItem("lw-teacher");
  } catch (e) {}
  var URL_ = BASE + (aca ? "/academy/#escape" : "/#escape"), NAME = aca ? "Lerngalaxie Academy" : "Mr. Jaeger's Lerngalaxie";
  var st = D.createElement("style");
  st.textContent =
    ".rz-b{appearance:none;flex:none;display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:6px 12px;border-radius:99px;border:1.5px solid rgba(255,255,255,.5);background:rgba(10,16,32,.55);color:#fff;font:700 13px/1 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}" +
    ".rz-b:hover{background:#fff;color:#16284a}.rz-b:focus-visible{outline:3px solid #ffd36e;outline-offset:2px}" +
    ".rz-f{position:fixed;left:calc(12px + env(safe-area-inset-left,0px));top:calc(10px + env(safe-area-inset-top,0px));z-index:2147482000}.rz-f[hidden]{display:none}" +
    ".rz-d{position:fixed;inset:0;z-index:2147482500;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(5,10,22,.62)}" +
    ".rz-d>div{background:#fff;color:#16233b;border-radius:22px;padding:24px;max-width:400px;width:100%;text-align:center;box-shadow:0 30px 70px rgba(0,0,0,.4);font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}" +
    ".rz-d h2{font:800 21px/1.25 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:0;text-transform:none;color:#16284a;margin:0 0 6px;text-shadow:none}.rz-d p{margin:0 0 18px;color:#4c586c}" +
    ".rz-d .r{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.rz-d button{min-height:44px;padding:10px 18px;border-radius:14px;border:1.5px solid #d9dfe8;background:#fff;color:#16284a;font:700 15px/1 system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer}.rz-d .stay{background:#16284a;border-color:#16284a;color:#fff}.rz-d button:focus-visible{outline:3px solid #e2b071;outline-offset:2px}";
  D.head.appendChild(st);

  var head = null, dlg = null;
  /* Läuft ein Spiel? Dann zeigt die Kopfzeile die Uhr (#clock) bzw. ist überhaupt erst sichtbar (Romeo and Juliet). */
  function playing() {
    if (D.getElementById("clock")) return true;
    var t = D.getElementById("topbar"); return !!(t && t.offsetHeight);
  }
  function leave() { if (window.LWWarp) LWWarp.go(URL_, { ttl: NAME, ico: aca ? "🚀" : "🪐" }); else location.href = URL_; }
  function close() { if (dlg) { dlg.remove(); dlg = null; } }
  function ask() {
    if (dlg) return;
    dlg = D.createElement("div"); dlg.className = "rz-d"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "Raum verlassen?");
    dlg.innerHTML = '<div><h2>Raum wirklich verlassen?</h2><p>Euer Spiel läuft noch.</p><div class="r"><button type="button" class="stay">Weiterspielen</button><button type="button" class="out">Raum verlassen</button></div></div>';
    ["pointerdown", "click", "keydown", "touchstart"].forEach(function (n) { dlg.addEventListener(n, function (e) { e.stopPropagation(); if (n === "keydown" && e.key === "Escape") close(); if (n === "click" && e.target === dlg) close(); }); });
    dlg.querySelector(".stay").onclick = close;
    dlg.querySelector(".out").onclick = function () { close(); leave(); };
    D.body.appendChild(dlg); dlg.querySelector(".stay").focus();
  }
  function make(cls) {
    var b = D.createElement("button"); b.type = "button"; b.className = "rz-b" + cls; b.title = "Zurück zu: " + NAME;
    b.textContent = aca ? "← Academy" : "← Lerngalaxie";
    ["pointerdown", "touchstart", "keydown"].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    b.addEventListener("click", function (e) { e.stopPropagation(); if (playing()) ask(); else leave(); });
    return b;
  }
  var fl = make(" rz-f"); fl.hidden = true;
  function tick() {
    if (!D.body) return;
    if (!fl.isConnected) D.body.appendChild(fl);
    var box = D.querySelector("header.bar .in, header.topbar .in");
    if (box && (!head || !box.contains(head))) { head = make(""); box.insertBefore(head, box.firstChild); }
    var show = false;
    if (!dlg) {
      var r = head && head.getBoundingClientRect();
      if (!r || !r.width) show = scrollY < 60;                         /* Kopfzeile noch ausgeblendet */
      else if (r.top >= 0 && r.bottom <= innerHeight) {
        var was = fl.hidden; fl.hidden = true;
        var top = D.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); fl.hidden = was;
        show = !!top && !box.contains(top) && !box.parentNode.contains(top) && !(top.closest && top.closest(".modal,.pausescreen,.card,#lwGate"));
      }
    }
    if (fl.hidden === show) fl.hidden = !show;
  }
  tick(); setInterval(tick, 500);
})();
