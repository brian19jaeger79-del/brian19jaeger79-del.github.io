/* Mr. Jaeger's Lerngalaxie – Lehrkraft-Schutz
   Einbinden als ERSTES Script im <head>:
     <script src="/lib/lw-gate.js?v=2" data-mode="all"></script>
   data-mode:
     all    – die ganze Seite ist nur für Lehrkräfte (z. B. Startseite, Arbeitsblatt-Werkstatt)
     hash   – nur der Lehrkraft-Bereich (#lehrer …) ist geschützt, Lernende kommen weiter mit Code/QR rein
     nocode – Startseite + #lehrer geschützt; Links für Lernende (?code=…, #board/…, #ansehen/…) bleiben frei (Ideen-Board)
   Einmal pro Gerät das Passwort eingeben – danach bleibt das Gerät entsperrt (bis „Gerät sperren“).
   SICHERHEIT: Hier steht nur eine Prüfsumme der Prüfsumme. Daraus lässt sich weder das Passwort noch der
   Freischalt-Schlüssel des Geräts zurückrechnen – freischalten geht nur mit dem echten Passwort.
   PASSWORT ÄNDERN / VERGESSEN (macht Claude für die Lehrkraft):
     TOKEN = sha256hex("lw-gate:" + NEUES_PASSWORT)
     CHECK = sha256hex("lw-gate-check:" + TOKEN)      → unten bei CHECK eintragen, committen.
   Danach sind alle Geräte wieder gesperrt; das neue Passwort einmal pro Gerät eingeben.
   Hinweis: Schutz gegen neugierige Lernende, kein Banktresor – ein gutes Passwort hat mind. 8 Zeichen. */
(function () {
  if (window.LWGate) return;
  var CHECK = "a38e9c511692f7a4cfa428e8962c269d070898f7adae58fb9e3c31867a6d66f0";
  var KEY = "lw-teacher";
  var me = document.currentScript, mode = (me && me.getAttribute("data-mode")) || "all";
  var D = document, H = D.documentElement, ok = false, verified = false;
  function stored() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function unlocked() { return ok; }
  function needs() {
    if (mode === "hash") return /^#lehrer/i.test(location.hash);
    if (mode === "nocode") {
      // geschützt: Startseite und #lehrer… – frei: Links mit ?code= / ?ansehen= und die Board-Ansichten (#board/…, #ansehen/…)
      try { var q = new URLSearchParams(location.search); if (q.get("code") || q.get("ansehen")) return false; } catch (e) {}
      return /^(#?|#lehrer.*)$/i.test(location.hash);
    }
    return true;
  }
  window.LWGate = {
    unlocked: unlocked,
    lock: function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); },
  };

  var css = D.createElement("style");
  css.textContent =
    "html.lw-locked body>*:not(#lwGate){visibility:hidden!important}html.lw-locked,html.lw-locked body{overflow:hidden!important}" +
    "#lwGate{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:18px;visibility:visible;" +
    "background:radial-gradient(600px 340px at 85% 10%,rgba(255,214,153,.55),transparent 70%),linear-gradient(175deg,#bfe0ff,#e7f1ff 55%,#fff1df);font:16px/1.5 'Nunito Sans',system-ui,-apple-system,sans-serif;color:#16233b}" +
    "#lwGate .lwg-b{background:#fff;border-radius:26px;padding:28px;max-width:440px;width:100%;box-shadow:0 30px 70px rgba(22,40,74,.2);text-align:center}" +
    "#lwGate .lwg-ic{font-size:46px;line-height:1}#lwGate h2{font:700 28px/1.2 Fraunces,Georgia,serif;margin:8px 0 4px;color:#16284a}" +
    "#lwGate p{margin:0 0 16px;color:#5b6679}" +
    "#lwGate .lwg-go{display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,#e2b071,#b9874f);color:#2a1a07;text-decoration:none;border-radius:18px;padding:16px;font-weight:900;font-size:18px;margin:6px 0 18px}" +
    "#lwGate .lwg-sep{display:flex;align-items:center;gap:10px;color:#8a93a3;font-size:14px;margin:0 0 12px}#lwGate .lwg-sep::before,#lwGate .lwg-sep::after{content:'';flex:1;height:1px;background:#e7e0d3}" +
    "#lwGate form{display:flex;gap:8px}#lwGate input{flex:1;min-width:0;font-size:16px;font-family:inherit;padding:12px 14px;border:2px solid #e7e0d3;border-radius:14px}" +
    "#lwGate input:focus{outline:none;border-color:#d8ad74}#lwGate button{border:0;border-radius:14px;padding:0 16px;background:#16284a;color:#fff;font-size:15px;font-weight:800;font-family:inherit;cursor:pointer}" +
    "#lwGate .lwg-msg{min-height:22px;margin-top:8px;font-size:14px;color:#b3261e;font-weight:700}#lwGate .lwg-x{display:inline-block;margin-top:8px;color:#5b6679;font-size:14px;background:none;padding:0;text-decoration:underline}";
  css.textContent +=
    "#lwGate .lwg-fg{display:inline-block;margin-top:6px;background:none;color:#7a5a34;font-size:14px;font-weight:700;padding:4px 6px;text-decoration:underline;border-radius:8px}" +
    "#lwGate .lwg-help{margin-top:12px;text-align:left;background:#fbf6ee;border:1px solid #efe3cf;border-radius:16px;padding:14px 16px;font-size:14.5px;color:#3a4863}" +
    "#lwGate .lwg-help p{margin:0 0 8px;color:#3a4863}#lwGate .lwg-say{display:block;background:#fff;border:1px dashed #d8ad74;border-radius:12px;padding:10px 12px;font-weight:700;color:#16284a;margin:6px 0 10px}" +
    "#lwGate .lwg-copy{padding:8px 14px;font-size:14px;border-radius:99px}html.lw-checking body{visibility:hidden!important}";
  (D.head || H).appendChild(css);

  var box = null;
  function show() {
    if (box || unlocked()) return;
    H.classList.add("lw-locked");
    box = D.createElement("div"); box.id = "lwGate"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="lwg-b"><div class="lwg-ic">🔑</div><h2>Bereich für Lehrkräfte</h2>' +
      "<p>Hier geht es zu den Werkzeugen für Lehrkräfte. Alle Übungen und Spiele für Lernende findest du in der Lerngalaxie Academy.</p>" +
      '<a class="lwg-go" href="/academy/" data-no-warp>🚀 Zur Lerngalaxie Academy</a>' +
      '<div class="lwg-sep">Lehrkraft? Einmal pro Gerät entsperren</div>' +
      '<form><input type="password" autocomplete="current-password" placeholder="Passwort" aria-label="Passwort"><button type="submit">Entsperren</button></form><div class="lwg-msg"></div>' +
      '<button type="button" class="lwg-fg">Passwort vergessen?</button>' +
      '<div class="lwg-help" hidden><p><b>Kein Problem!</b> Öffne Claude – in deinem eigenen Konto, mit dem deine Lerngalaxie verbunden ist – und schreib:</p>' +
      '<span class="lwg-say">Ich habe das Passwort meiner Lerngalaxie vergessen. Setz es bitte neu.</span>' +
      '<p>Claude fragt nach dem neuen Passwort und ändert es für dich. Nach 1–2 Minuten gilt es auf allen Geräten.</p>' +
      '<button type="button" class="lwg-copy">📋 Satz kopieren</button></div>' +
      (mode === "all" ? "" : '<button type="button" class="lwg-x">← zurück</button>') + "</div>";
    (D.body || H).appendChild(box);
    if (!window.LWAuge && !D.querySelector('script[src*="pw-auge.js"]')) { var au = D.createElement("script"); au.src = "/lib/pw-auge.js?v=1"; (D.head || H).appendChild(au); } /* Auge: Passwort anzeigen */
    var f = box.querySelector("form"), inp = box.querySelector("input"), msg = box.querySelector(".lwg-msg"), x = box.querySelector(".lwg-x");
    f.onsubmit = function (e) {
      e.preventDefault();
      var token;
      hash("lw-gate:" + inp.value).then(function (t) { token = t; return hash("lw-gate-check:" + t); }).then(function (c) {
        if (c === CHECK) { try { localStorage.setItem(KEY, token); } catch (err) {} ok = true; hide(); }
        else { msg.textContent = "Das Passwort stimmt leider nicht."; inp.select(); }
      }).catch(function () { msg.textContent = "Dieser Browser kann das Passwort nicht prüfen."; });
    };
    var fg = box.querySelector(".lwg-fg"), help = box.querySelector(".lwg-help"), cp = box.querySelector(".lwg-copy");
    fg.onclick = function () { help.hidden = !help.hidden; };
    cp.onclick = function () { var t = box.querySelector(".lwg-say").textContent;
      try { navigator.clipboard.writeText(t).then(function () { cp.textContent = "✅ Kopiert"; }); } catch (err) {} };
    if (x) x.onclick = function () { hide(); location.hash = ""; };
    setTimeout(function () { if (mode === "all") return; try { inp.focus(); } catch (e) {} }, 50);
  }
  function hide() { if (box) { box.remove(); box = null; } H.classList.remove("lw-locked"); }
  function hash(s) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error("no crypto"));
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  function check() { if (!verified) return; if (ok) { hide(); return; } if (needs()) { if (D.body) show(); else D.addEventListener("DOMContentLoaded", show); } else hide(); }
  /* Beim Laden: gespeicherten Schlüssel prüfen (asynchron) – bis dahin bleibt geschützter Inhalt verborgen */
  if (needs()) H.classList.add("lw-locked");
  var tok = stored();
  (tok ? hash("lw-gate-check:" + tok).then(function (c) { ok = c === CHECK; }).catch(function () { ok = false; }) : Promise.resolve())
    .then(function () { verified = true; check(); });
  addEventListener("hashchange", check);
})();
