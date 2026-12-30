/* Arcade-Spiele als App installieren (Android, iPhone, iPad). Eingebunden im <head> jeder Spielseite, auch der drei freien Seiten (/sternenhagel/, /zuckersturz/, /neon-drift/).
   Je Spiel gibt es bis zu drei Manifeste in academy/arcade/app/:
     <id>.webmanifest       Lernende (Start: /academy/arcade/<id>/)
     <id>-lk.webmanifest    Lehrkraft (Start mit ?lg); wird auf entsperrten Geräten genommen
     <id>-frei.webmanifest  freier Link (Start: /<id>/)
   Manifeste und Symbole erzeugt academy/arcade/app/bauen.py. Neues Spiel: dort eintragen, laufen lassen, diese Datei im <head> einbinden.
   LWApp.knopf() liefert den Knopf „Als App installieren“ fürs Startfenster (shell.js, sternenhagel/titel.js, neon-drift/index.html).
   IPHONE: Jede App hat dort einen eigenen, von Safari getrennten Speicher. Deshalb fragt die App beim ersten Start nach dem Lehrkraft-Passwort (lw-gate.js)
   oder bei Lernenden nach Klasse, Vorname und persönlichem Code. Auf Android ist man schon angemeldet. */
(function () {
  "use strict";
  if (window.LWApp) return;
  var D = document, H = D.documentElement, m = /^\/(academy\/arcade\/)?([a-z-]+)\//.exec(location.pathname); if (!m) return;
  var FREI = !m[1], ID = m[2], ORT = "/academy/arcade/app/";
  function raw(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function json(k) { try { return JSON.parse(raw(k)); } catch (e) { return null; } }
  function mm(q) { try { return matchMedia(q).matches; } catch (e) { return false; } }
  var LK = !FREI && !!raw("lw-teacher"), LG = !FREI && /[?&]lg\b/.test(location.search);
  /* nur beim Laden prüfen: „fullscreen“ gilt sonst auch für das Vollbild im Browser */
  var APP = !!navigator.standalone || mm("(display-mode: standalone)") || mm("(display-mode: fullscreen)");
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(navigator.userAgent);
  var TITEL = { kometenritt: "Kometenritt", "paper-garden": "Paper Garden", sternenhagel: "Sternenhagel", zuckersturz: "Zuckersturz", "station-schabernack": "Schabernack", imbiss: "Imbiss", "neon-drift": "Neon Drift", sternenhof: "Sternenhof" }[ID] || D.title;

  function kopf(t, a) { var e = D.createElement(t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); (D.head || H).appendChild(e); }
  kopf("link", { rel: "manifest", href: ORT + ID + (FREI ? "-frei" : LK ? "-lk" : "") + ".webmanifest?v=1" });
  kopf("link", { rel: "apple-touch-icon", href: ORT + ID + "-180.png?v=1" });
  if (!D.querySelector('meta[name="apple-mobile-web-app-title"]')) { kopf("meta", { name: "apple-mobile-web-app-title", content: TITEL }); kopf("meta", { name: "apple-mobile-web-app-capable", content: "yes" }); kopf("meta", { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" }); }

  var css = D.createElement("style"); css.textContent =
    ".lw-app{display:block;width:fit-content;min-height:44px;margin:12px auto 0;padding:0 18px;border:2px solid currentColor;border-radius:99px;background:none;color:inherit;font:700 15px/1.2 DM,system-ui,sans-serif;cursor:pointer}.lw-app[hidden],.lw-ap[hidden]{display:none!important}" +
    ".ti-u .lw-app{min-height:40px;margin:4px auto;font-size:13px;border-width:1px;color:#9fd8ff}" +
    ".nd-title .lw-app{position:absolute;z-index:2;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);margin:0;background:#061425d9;color:#c9f8ff}" +
    /* In der App führen Rückwege zur Übersicht nur hinaus in den Browser */
    "html.lw-in-app .hud>a[data-warp-title]{visibility:hidden}html.lw-in-app .lnk[data-warp-title],html.lw-in-app .ti-u a[data-warp-title]{display:none!important}" +
    ".lw-ap{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:auto;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));background:linear-gradient(175deg,#bfe0ff,#e7f1ff 55%,#fff1df);font:16px/1.5 DM,system-ui,sans-serif;color:#172e50;touch-action:pan-y}" +
    ".lw-ap.hin{background:#0b1d3ab3}.lw-ap .b{background:#fff;border-radius:26px;padding:24px;width:min(430px,100%);text-align:center;box-shadow:0 24px 70px #0b1d3a55}.lw-ap img{width:84px;height:84px;border-radius:20px;display:block;margin:0 auto 12px}.lw-ap h1{font:700 26px/1.2 Space,DM,system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 8px;color:#172e50}.lw-ap p{margin:0 0 14px;color:#465a76}" +
    ".lw-ap ol{text-align:left;margin:0 0 16px;padding-left:24px}.lw-ap li{margin-bottom:8px}.lw-ap label{display:block;text-align:left;font-weight:700;margin:0 0 12px}.lw-ap input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:12px 14px;font:inherit;font-weight:400;font-size:17px;border:2px solid #c5d3e6;border-radius:14px;background:#fff;color:#172e50;-webkit-user-select:text;user-select:text}.lw-ap input:focus{outline:3px solid #9975ff}" +
    ".lw-ap .j{display:block;width:100%;min-height:52px;border:0;border-radius:99px;background:#193257;color:#fff;font:700 17px DM,system-ui,sans-serif;cursor:pointer}.lw-ap .j:disabled{opacity:.6}.lw-ap .n{background:none;border:0;margin-top:8px;min-height:44px;padding:0 10px;font:700 15px DM,system-ui,sans-serif;color:#20436d;text-decoration:underline;cursor:pointer}.lw-ap .f{min-height:24px;margin:0 0 8px;color:#b3261e;font-weight:700}";
  (D.head || H).appendChild(css);
  if (APP) H.classList.add("lw-in-app");

  function fenster(h, hin) { var e = D.createElement("div"); e.className = "lw-ap" + (hin ? " hin" : ""); e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.innerHTML = '<div class="b"><img src="' + ORT + ID + '-192.png?v=1" alt="">' + h + "</div>"; D.body.appendChild(e);
    /* Tasten und Tippen nicht an das Spiel dahinter weitergeben */
    ["keydown", "keyup", "pointerdown", "pointerup", "click", "touchstart", "touchend"].forEach(function (n) { e.addEventListener(n, function (v) { v.stopPropagation(); }); }); return e; }

  /* ---------- Installieren ---------- */
  var frage = null;
  function zeigen() { var u = json("aca-me"), schul = !FREI && !LK && (u && u.s || raw("aca-dev") === "school"); /* Schul-iPads: nichts installieren */
    return !APP && !schul && !!(frage || IOS || ANDROID); }
  function auffrischen() { [].forEach.call(D.querySelectorAll(".lw-app"), function (b) { b.hidden = !zeigen(); }); }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); frage = e; auffrischen(); });
  addEventListener("appinstalled", function () { frage = null; APP = true; auffrischen(); });
  function anleitung() {
    var neu = LG || LK ? "<p>Beim ersten Start fragt die App einmal nach deinem Lehrkraft-Passwort.</p>" : FREI ? "<p>Die App hat einen eigenen Speicher. Rekorde aus dem Browser kommen nicht mit.</p>" : "<p>Beim ersten Start brauchst du deinen persönlichen Code" + (((json("aca-arc") || {}).code) ? ": <b>" + String(json("aca-arc").code).replace(/[^A-Z0-9-]/g, "") + "</b>" : " aus der Lumina Station") + ".</p>";
    var e = fenster("<h1>" + TITEL + " als App</h1>" + (IOS
      ? "<ol><li>Tippe im Browser auf <b>Teilen</b> (Quadrat mit Pfeil nach oben). Falls du es nicht siehst, liegt es hinter den <b>drei Punkten</b>.</li><li>Wähle <b>Zum Home-Bildschirm</b>.</li><li>Lass <b>Als Web-App öffnen</b> an, falls es angezeigt wird, und tippe auf <b>Hinzufügen</b>.</li></ol>" + neu
      : "<ol><li>Öffne das Menü deines Browsers (in Chrome die <b>drei Punkte</b> oben rechts).</li><li>Wähle <b>Zum Startbildschirm hinzufügen</b>.</li><li>Tippe auf <b>Installieren</b>.</li></ol><p>Schon installiert? Dann findest du das Spiel bei deinen Apps.</p>") + '<button type="button" class="j">Verstanden</button>', true);
    var j = e.querySelector(".j"); j.onclick = function () { e.remove(); }; j.focus({ preventScroll: true });
  }
  D.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".lw-app"); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (!frage) return anleitung(); var f = frage; frage = null; f.prompt(); f.userChoice.then(auffrischen, auffrischen); }, true);
  window.LWApp = { an: APP, knopf: function () { return '<button type="button" class="lw-app"' + (zeigen() ? "" : " hidden") + ">📲 Als App installieren</button>"; } };

  /* ---------- Erster Start der App ohne Anmeldung (iPhone, iPad) ---------- */
  if (!APP || FREI || LK) return;
  function laden(src, attr) { return new Promise(function (ok, no) { var s = D.createElement("script"); s.src = src; if (attr) s.setAttribute("data-mode", attr); s.onload = ok; s.onerror = no; (D.head || H).appendChild(s); }); }
  function lehrkraft() { var c = D.createElement("style"); c.textContent = "#lwGate .lwg-go,#lwGate .lwg-sep,#lwGate .lwg-b>p{display:none!important}"; D.head.appendChild(c); laden("/lib/lw-gate.js?v=2", "all"); var t = setInterval(function () { if (!raw("lw-teacher")) return; clearInterval(t); location.replace(location.pathname + "?lg"); }, 300); }
  function lernende() {
    var e = fenster("<h1>Willkommen bei " + TITEL + "</h1><p>Melde dich einmal an, dann ist dein Stand aus der Academy da.</p><form><label>Klasse<input name=\"k\" autocomplete=\"off\" autocapitalize=\"characters\" placeholder=\"z. B. GG26\" required></label><label>Vorname<input name=\"n\" autocomplete=\"given-name\" maxlength=\"24\" required></label><label>Persönlicher Code<input name=\"c\" autocomplete=\"off\" autocapitalize=\"characters\" placeholder=\"z. B. KOMET-47\" required></label><p>Deinen Code findest oder erstellst du in der Academy in der Lumina Station.</p><p class=\"f\" role=\"status\"></p><button class=\"j\">Anmelden</button></form><button type=\"button\" class=\"n\">Ich bin die Lehrkraft</button>");
    var f = e.querySelector("form"), t = e.querySelector(".f"), j = e.querySelector(".j"); e.querySelector(".n").onclick = function () { e.remove(); lehrkraft(); };
    f.onsubmit = function (v) { v.preventDefault(); j.disabled = true; t.textContent = "Einen Moment …";
      Promise.all([laden("/academy/klassen.js?v=8"), laden("/academy/track.js?v=12")]).then(function () {
        var T = window.ACATrack, K = window.ACA_KLASSEN || {}, q = T.norm(f.k.value), n = T.cleanName(f.n.value), k = Object.keys(K).filter(function (c) { return T.norm(K[c].name) === q; })[0];
        if (!k) throw new Error("Diese Klasse kenne ich nicht."); if (n.length < 2) throw new Error("Bitte gib deinen Vornamen ein.");
        put("aca-klasse", k); return window.ARC.useCode(f.c.value).then(function () { T.register(n, k, false); return window.ARC.checkLock(); }).then(function () { location.reload(); });
      }).catch(function (x) { if (!json("aca-me")) put("aca-klasse", null); j.disabled = false; t.textContent = !x || !x.message || x instanceof TypeError || x.name === "AbortError" ? "Keine Verbindung. Versuch es gleich noch einmal." : x.message; }); };
  }
  function los() { if (LG) return lehrkraft(); if (!raw("aca-klasse") || !json("aca-me")) lernende(); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", los); else los();
})();
