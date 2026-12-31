/* Herrn Jaegers Lernwelt – Warp-Reise zwischen den Seiten (Abflug + Ankunft in einem).
   Wird auf jeder Seite direkt nach <body> eingebunden:  <script src="/warp-in.js"></script>
   - Abflug: Klick auf einen Link zu einer anderen Seite der Lerngalaxie (keine Downloads, keine
     neuen Tabs, keine fremden Seiten) → Sternentunnel öffnet sich, „Reise zu … <Ziel>“.
     Eigener Zieltext: data-warp-title="…", eigenes Symbol: data-warp-ico="…", ausnehmen: data-no-warp.
     Andere Skripte können LWWarp.go(url, {ico, ttl, x, y}) aufrufen.
   - Ankunft: Die Zielseite zeigt sofort denselben Tunnel mit genau demselben Text (gleiche Schrift,
     gleiche Stelle), bremst sanft ab und blendet dann die Seite ein – ohne Zwischenbild. */
/* Lerngalaxie Academy – abgeschlossenes System für Lernende:
   Auf jedem Gerät, das NICHT als Lehrkraft entsperrt ist, führen alle Links zur Startseite der Lerngalaxie
   („← Mr. Jaeger's Lerngalaxie“, „/#escape“ …) in die Lerngalaxie Academy. Lernende landen so nie auf der
   Lehrkraft-Startseite – egal, ob sie über die Academy oder direkt per QR-Code/Link in einen Raum gekommen sind.
   Entsperrte Lehrkraft-Geräte (Passwort, siehe /lib/lw-gate.js) bleiben unverändert. */
(function () {
  try { if (localStorage.getItem("lw-teacher")) return; } catch (e) { return; }
  var ABI = /^\/(operatoren-dojo|short-story-lab|whats-yours-is-mine|the-vanishing-pattern|doom-loop|slay-the-dragon)(\/|$)/;
  var MAP = { grammatik: "grammatik", escape: "escape", englisch: ABI.test(location.pathname) ? "abi" : "skills" };
  var HOME = /^(https?:\/\/brian19jaeger79-del\.github\.io)?\/(index\.html)?(#[\w-]*)?$/i;
  function swap(t) { return t.replace(/Mr. Jaeger's Lerngalaxie|Mr. Jaeger's Lerngalaxie|Lerngalaxie/g, "Lerngalaxie Academy"); }
  function fix(a) {
    var h = a && a.getAttribute && a.getAttribute("href");
    if (h == null || !HOME.test(h)) return;
    var tab = /^\/schreibwerkstatt(\/|$)/.test(location.pathname) ? "write" : /^\/ideen-board(\/|$)/.test(location.pathname) ? "boards" : MAP[(h.split("#")[1] || "")];
    a.setAttribute("href", "/academy/" + (tab ? "#" + tab : ""));
    a.setAttribute("data-warp-title", "Lerngalaxie Academy"); a.setAttribute("data-warp-ico", "🚀");
    if (a.title) a.title = swap(a.title);
    var w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (/Lerngalaxie/.test(n.nodeValue)) n.nodeValue = swap(n.nodeValue);
  }
  addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a[href]"); if (a) fix(a); }, true);
  function all() { var l = document.querySelectorAll("a[href]"); for (var i = 0; i < l.length; i++) fix(l[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all); else all();
  /* später per Script eingefügte Zurück-Links ebenfalls umbiegen */
  var busy = false;
  try { new MutationObserver(function () { if (busy) return; busy = true; setTimeout(function () { busy = false; all(); }, 300); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
(function () {
  if (window.LWWarp) return;
  var D = document, H = D.documentElement;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "lw-trip", BG = "radial-gradient(circle at 50% 50%,#1a2f4f,#060d18 70%)";
  var FONT_T = "600 clamp(28px,5vw,46px)/1.15 Georgia,'Times New Roman',serif";
  var FONT_L = "600 15px/1.2 system-ui,'Segoe UI',Roboto,Arial,sans-serif";
  var DEMO = /^\/demo(\/|$)/;
  /* Warp-Klang (MP3): bei JEDEM Sprung genau EIN Klang – „abflug“ (ca. 2 s) läuft zur Abflug-Animation.
     Bewusst kein zweiter Klang beim Ankommen: den blockieren iPads/Safari, und er käme oft verspätet.
     Fehlt etwas, bleibt es still – die Navigation läuft immer. */
  var sfxOn = function () { try { return localStorage.getItem("lw-sfx") !== "0"; } catch (e) { return true; } };
  if (!window.LerngalaxieWarpAudio && !calm) {
    var ps = D.createElement("script"); ps.src = "/assets/warp/warp-audio.js?v=3";
    ps.onload = function () { if (sfxOn() && !window.__lwOwnSound) window.LerngalaxieWarpAudio.preload(); };
    (D.head || H).appendChild(ps);
  }
  var warpAc = null;
  function sample(key, late) {
    var P = window.LerngalaxieWarpAudio; if (!P) return false;
    try {
      if (!sfxOn()) return true;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return true;
      warpAc = warpAc || new AC();
      P.play(key, warpAc, true, undefined, late || 0);
    } catch (e) {}
    return true;
  }

  /* ---------- gemeinsames Aussehen ----------
     Alle Bewegungen laufen als CSS-Animationen (transform/opacity) – die erledigt die Grafikkarte,
     deshalb ruckelt nichts, auch wenn die neue Seite im Hintergrund gerade viel lädt. */
  var CSS = "@keyframes lwwIn{0%{transform:scale(.25);opacity:0}25%{opacity:.95}100%{transform:scale(2.6);opacity:0}}" +
    "@keyframes lwwOut{0%{transform:scale(.7);opacity:.95}100%{transform:scale(2.2);opacity:0}}" +
    "@keyframes lwwSpin{to{transform:rotate(8deg)}}" +
    ".lww{position:fixed;inset:0;z-index:2147483647;pointer-events:auto;overflow:hidden;contain:strict}" +
    ".lww .bgc{position:absolute;border-radius:50%;background:" + BG + ";will-change:transform}" +
    ".lww .rot{position:absolute;inset:0;animation:lwwSpin 6s linear both}" +
    ".lww canvas{position:absolute;left:50%;top:50%;will-change:transform,opacity;opacity:0}" +
    ".lww .lab{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;color:#fff;padding:20px;will-change:opacity,transform}" +
    ".lww .ico{width:120px;height:120px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:60px;line-height:1;background:radial-gradient(circle at 35% 30%,#fff7e6,#e7c08d 60%,#c8955a);box-shadow:0 0 60px 10px rgba(216,173,116,.45)}" +
    ".lww .l{font:" + FONT_L + ";color:#f1d9b0;letter-spacing:.02em}" +
    ".lww .t{font:" + FONT_T + ";max-width:16em;text-shadow:0 2px 18px rgba(0,0,0,.4)}" +
    /* Hyperraumsprung – nur für Reisen von/zur Lerngalaxie (Startseite der Lehrkräfte) */
    "@keyframes lwwFl{0%{opacity:0}60%{opacity:.85}100%{opacity:0}}@keyframes lwwFo{from{opacity:.9}to{opacity:0}}" +
    ".lww.hy .ico{display:none}" +
    ".lww.hy .l{font:600 13px/1.2 Rajdhani,'Segoe UI',system-ui,sans-serif;letter-spacing:.45em;text-transform:uppercase;color:#8fe3f0}" +
    ".lww.hy .t{font:800 clamp(24px,4.4vw,46px)/1.12 Orbitron,Rajdhani,'Segoe UI',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-shadow:0 0 26px rgba(143,227,240,.45)}" +
    ".lww.hy .ln{width:min(280px,60vw);height:1px;background:linear-gradient(90deg,transparent,#8fe3f0,transparent)}" +
    ".lww .fl{position:absolute;inset:0;background:#e6f8ff;opacity:0;pointer-events:none}";
  function addCss() {
    if (D.getElementById("lww-css")) return;
    var st = D.createElement("style"); st.id = "lww-css"; st.textContent = CSS;
    (D.head || H).appendChild(st);
  }
  function hyFont() {
    if (D.getElementById("lww-font")) return;
    var l = D.createElement("link"); l.id = "lww-font"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Orbitron:wght@800&family=Rajdhani:wght@600&display=swap"; (D.head || H).appendChild(l);
  }
  /* ein Bild voller Sternenstreifen (einmal gezeichnet, danach nur noch skaliert) */
  function streakCanvas(hy) {
    var dpr = 1, w = innerWidth, h = innerHeight, R = Math.hypot(w, h) / 2;
    var c = D.createElement("canvas"); c.width = Math.round(2 * R * dpr); c.height = Math.round(2 * R * dpr);
    c.style.width = 2 * R + "px"; c.style.height = 2 * R + "px"; c.style.marginLeft = -R + "px"; c.style.marginTop = -R + "px";
    var x = c.getContext("2d"), m = R * dpr; x.lineCap = "round";
    for (var i = 0; i < (hy ? 260 : 150); i++) {
      var a = Math.random() * Math.PI * 2, d0 = (Math.random() * .8 + .06) * m, len = (Math.random() * (hy ? .6 : .45) + (hy ? .3 : .18)) * m * (d0 / m + .25);
      x.strokeStyle = hy ? (Math.random() < .12 ? "rgba(255,224,180," + (Math.random() * .4 + .5) + ")" : "rgba(" + (Math.random() < .5 ? "205,235,255," : "150,215,255,") + (Math.random() * .45 + .5) + ")")
        : Math.random() < .25 ? "rgba(241,217,176," + (Math.random() * .5 + .45) + ")" : "rgba(220,232,255," + (Math.random() * .5 + .45) + ")";
      x.lineWidth = (Math.random() * (hy ? 1.3 : 2) + (hy ? .5 : .8)) * dpr * (d0 / m + .45);
      x.beginPath(); x.moveTo(m + Math.cos(a) * d0, m + Math.sin(a) * d0); x.lineTo(m + Math.cos(a) * (d0 + len), m + Math.sin(a) * (d0 + len)); x.stroke();
    }
    return c;
  }
  function build(t, arriving) {
    addCss(); if (t.hy) hyFont();
    var o = D.createElement("div"); o.className = t.hy ? "lww hy" : "lww"; o.setAttribute("aria-hidden", "true");
    var bg = D.createElement("div"); bg.className = "bgc";
    var rot = D.createElement("div"); rot.className = "rot";
    var cs = [streakCanvas(t.hy), streakCanvas(t.hy), streakCanvas(t.hy), streakCanvas(t.hy)];
    cs.forEach(function (c) { rot.appendChild(c); });
    var lab = D.createElement("div"); lab.className = "lab";
    var ico = D.createElement("div"); ico.className = "ico";
    if (t.img) { var im = D.createElement("img"); im.src = t.img; im.alt = ""; im.style.cssText = "width:84%;height:84%;object-fit:contain;border-radius:24%;display:block"; ico.appendChild(im); } else ico.textContent = t.ico || "🪐";
    var l = D.createElement("div"); l.className = "l"; l.textContent = "Reise zu …";
    var h = D.createElement("div"); h.className = "t"; h.textContent = t.ttl || "nächste Station";
    if (t.hy) l.textContent = arriving ? "Austritt aus dem Hyperraum" : "Sprung in den Hyperraum";
    var ln = D.createElement("div"); ln.className = "ln";
    lab.appendChild(ico); lab.appendChild(l); lab.appendChild(h); if (t.hy) lab.appendChild(ln);
    var fl = D.createElement("div"); fl.className = "fl";
    o.appendChild(bg); o.appendChild(rot); o.appendChild(lab); if (t.hy) o.appendChild(fl);
    return { o: o, bg: bg, cs: cs, lab: lab, fl: fl };
  }
  function sizeBg(bg, cx, cy, hy) {
    var R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 4;
    bg.style.width = bg.style.height = 2 * R + "px"; bg.style.left = cx - R + "px"; bg.style.top = cy - R + "px";
    bg.style.background = "radial-gradient(circle at 50% 50%," + (hy ? "#0b1a36 0,#01030a " : "#1a2f4f 0,#060d18 ") + Math.round(Math.min(innerWidth, innerHeight) * .7) + "px)";
  }

  /* ---------- Reisen in den Welten „Natur“ und „Steampunk“ (Umschalter der Lerngalaxie, siehe /welten/) ----------
     Statt des Hyperraumsprungs: wirbelnde Blätter im Sonnenlicht bzw. Zahnräder und Dampf. 
     EIN durchgehender, sanfter Ladebildschirm: kein Lichtblitz, kein Textwechsel. Beide Seiten zeichnen dasselbe Bild
     (gleicher Startwert „seed“) und rechnen die Bewegung ab demselben Zeitpunkt „t0“ – die neue Seite macht genau da weiter,
     wo die alte war. Ausgeblendet wird erst, wenn die Seite dahinter fertig geladen ist. */
  var REISE = {
    natur: { k: "na", f: "Welt Natur", d: "/welten/fraunces-700.woff2", bg: "#17503f", los: "Mit dem Wind unterwegs" },
    steampunk: { k: "dp", f: "Welt Dampf", d: "/welten/playfair-800.woff2", bg: "#2a180e", los: "Volldampf voraus" }
  };
  function weltNow() {
    var p = D.getElementById("portal"), w = p && p.dataset ? p.dataset.welt : null;
    if (!w && !p) { try { w = localStorage.getItem("lw-welt"); } catch (e) {} }
    /* Zauberwald, Sonnenküste, Wolkenwelt und Verborgenes Tal reisen mit dem Wind, der Raumhafen durch den Hyperraum */
    w = { "enchanted-forest": "natur", "solarpunk-coast": "natur", "cloud-classroom": "natur", "hidden-valley": "natur" }[w] || w;
    return REISE.hasOwnProperty(w) ? w : "";
  }
  var CSS_W = "@font-face{font-family:'Welt Natur';src:url(/welten/fraunces-700.woff2);font-weight:600 800;font-display:swap}@font-face{font-family:'Welt Dampf';src:url(/welten/playfair-800.woff2);font-weight:600 900;font-display:swap}" +
    "@keyframes lwBl{0%{transform:scale(.24) rotate(-62deg);opacity:0}20%{opacity:1}72%{opacity:1}100%{transform:scale(2.35) rotate(48deg);opacity:0}}" +
    "@keyframes lwDa{0%{transform:scale(.3) rotate(-10deg);opacity:0}28%{opacity:.9}66%{opacity:.8}100%{transform:scale(2.4) rotate(10deg);opacity:0}}" +
    "@keyframes lwRad{to{transform:rotate(var(--g))}}@keyframes lwStrahl{to{transform:rotate(360deg)}}" +
    /* Fenster der Zielseite (z. B. Profil anlegen) warten, bis der Ladebildschirm weicht */
    "html.lww-an dialog{opacity:0!important}html.lww-an dialog::backdrop{opacity:0!important}html.lww-ab dialog,html.lww-ab dialog::backdrop{transition:opacity .9s ease}" +
    "@keyframes lwAuf{from{clip-path:circle(0 at var(--cx) var(--cy))}to{clip-path:circle(var(--r) at var(--cx) var(--cy))}}" +
    ".lww.wt{contain:none}.lww.wt.auf{animation:lwAuf 1s cubic-bezier(.55,0,.35,1) both}.lww.wt .ico{display:none}.lww.wt .bgc{inset:0;border-radius:0}" +
    ".lww.na .bgc{background:radial-gradient(circle at 50% 50%,#fffdea 0,#f3f7cf 17vmin,#b9dfa0 38vmin,#5fae83 62vmin,#2a7a61 88vmin,#17503f 120vmin)}" +
    ".lww.dp .bgc{background:radial-gradient(circle at 50% 50%,#fff6df 0,#fae3b3 19vmin,#dca662 37vmin,#9a5e2e 58vmin,#57331c 84vmin,#2a180e 118vmin)}" +
    ".lww .strahl{position:absolute;left:50%;top:50%;width:200vmax;height:200vmax;margin:-100vmax;background:repeating-conic-gradient(#fff8c900 0 7deg,#fff8c966 11deg,#fff8c900 16deg 24deg);-webkit-mask-image:radial-gradient(circle,#000 8%,transparent 46%);mask-image:radial-gradient(circle,#000 8%,transparent 46%);animation:lwStrahl 80s linear infinite}" +
    ".lww .rad{position:absolute;transform:translate(-50%,-50%)}.lww .rad canvas{position:static;display:block;width:100%;height:100%;opacity:1}" +
    ".lww.wt .l{font:600 clamp(13px,1.5vw,17px)/1.3 Inter,system-ui,'Segoe UI',sans-serif;letter-spacing:.09em}" +
    ".lww.wt .t{font-size:clamp(30px,5vw,58px);line-height:1.1;font-weight:700;letter-spacing:0}.lww.wt .ln{width:min(240px,50vw);height:3px;border-radius:3px}" +
    ".lww.na .l{color:#1d5a43}.lww.na .t{font-family:'Welt Natur',Georgia,serif;color:#123b2d}.lww.na .lab{text-shadow:0 0 12px #fffde8,0 0 26px #fffde8,0 0 44px #fffde8}.lww.na .t{text-shadow:inherit}.lww.na .ln{background:linear-gradient(90deg,transparent,#2f8a5f,transparent)}" +
    ".lww.dp .l{color:#6d350d}.lww.dp .t{font-family:'Welt Dampf',Georgia,serif;color:#331c0d}.lww.dp .lab{text-shadow:0 0 12px #fff4d9,0 0 26px #fff4d9,0 0 44px #fff4d9}.lww.dp .t{text-shadow:inherit}.lww.dp .ln{background:linear-gradient(90deg,transparent,#a7692f 20%,#e8bb72 50%,#a7692f 80%,transparent)}";
  /* Die Titelschrift reist mit (sessionStorage), sonst spränge der Titel auf der neuen Seite kurz in eine Ersatzschrift. */
  function schriftMit(w) {
    var K = "lw-font-" + w;
    try {
      if (!window.fetch || sessionStorage.getItem(K)) return;
      fetch(REISE[w].d).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (b) {
        if (!b) return; var u = new Uint8Array(b), s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
        try { sessionStorage.setItem(K, btoa(s)); } catch (e) {}
      }).catch(function () {});
    } catch (e) {}
  }
  function schriftDa(w) {
    try {
      var s = sessionStorage.getItem("lw-font-" + w); if (!s || !window.FontFace) return;
      s = atob(s); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      var F = new FontFace(REISE[w].f, u.buffer, { weight: "600 900" }); D.fonts.add(F); F.load().catch(function () {});
    } catch (e) {}
  }
  var saat = 1, zuf = function () { saat = saat * 16807 % 2147483647; return saat / 2147483647; };
  function flaeche(fein) { /* quadratische Zeichenfläche über den ganzen Schirm */
    var R = Math.hypot(innerWidth, innerHeight) / 2, f = Math.min(1, fein / R), c = D.createElement("canvas");
    c.width = c.height = Math.round(2 * R * f); c.style.width = c.style.height = 2 * R + "px"; c.style.marginLeft = c.style.marginTop = -R + "px"; return c;
  }
  function blaetter(n) {
    var c = flaeche(900), x = c.getContext("2d"), m = c.width / 2, F = ["#2f8a4e", "#4fae5a", "#86c65a", "#1f6d4a", "#b9d65e", "#f0c04c", "#e08a3a"];
    for (var i = 0; i < n; i++) {
      var a = zuf() * 6.283, d = (Math.pow(zuf(), .7) * .77 + .13) * m, s = (.022 + zuf() * .034) * m * (.5 + d / m), dreh = a + 1.2 + (zuf() - .5) * 1.6;
      x.save(); x.translate(m + Math.cos(a) * d, m + Math.sin(a) * d); x.rotate(dreh); x.scale(1, .55 + zuf() * .45);
      var fa = F[Math.floor(zuf() * F.length * (zuf() < .75 ? .72 : 1))], g = x.createLinearGradient(-s, -s * .5, s, s * .5);
      g.addColorStop(0, "#fdf6b8"); g.addColorStop(.32, fa); g.addColorStop(1, fa); x.fillStyle = g; x.globalAlpha = .82 + zuf() * .18;
      x.beginPath(); x.moveTo(-s, 0); x.bezierCurveTo(-s * .45, -s * .72, s * .5, -s * .6, s, 0); x.bezierCurveTo(s * .5, s * .6, -s * .45, s * .72, -s, 0); x.fill();
      x.strokeStyle = "#ffffff80"; x.lineWidth = Math.max(1, s * .05); x.beginPath(); x.moveTo(-s * 1.28, s * .06); x.quadraticCurveTo(0, -s * .1, s * .86, 0); x.stroke(); x.restore();
    }
    return c;
  }
  function dampf(n) {
    var c = flaeche(420), x = c.getContext("2d"), m = c.width / 2;
    for (var i = 0; i < n; i++) {
      var a = zuf() * 6.283, d = (zuf() * .48 + .24) * m;
      for (var k = 0; k < 7; k++) {
        var r = (.05 + zuf() * .11) * m * (.5 + d / m), px = m + Math.cos(a) * d + (zuf() - .5) * r * 2.4, py = m + Math.sin(a) * d + (zuf() - .5) * r * 2.4, g = x.createRadialGradient(px, py - r * .25, 0, px, py, r);
        g.addColorStop(0, "rgba(255,252,243,.42)"); g.addColorStop(.55, "rgba(252,238,214,.2)"); g.addColorStop(1, "rgba(245,222,186,0)"); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r);
      }
    }
    /* weich auslaufen lassen, damit nie eine gerade Bildkante zu sehen ist */
    var ma = x.createRadialGradient(m, m, m * .72, m, m, m); ma.addColorStop(0, "#000"); ma.addColorStop(1, "#0000"); x.globalCompositeOperation = "destination-in"; x.fillStyle = ma; x.fillRect(0, 0, 2 * m, 2 * m);
    return c;
  }
  function zahnrad(px, z, ton) {
    var c = D.createElement("canvas"), S = c.width = c.height = Math.round(Math.min(760, px * Math.min(devicePixelRatio || 1, 1.5))), x = c.getContext("2d"), R = S / 2, i, a, r;
    function pfad(q) { x.beginPath(); for (i = 0; i < z * 4; i++) { a = (i + (i % 4 === 1 ? -.14 : i % 4 === 2 ? .14 : 0)) / (z * 4) * 6.2832; r = (i % 4 === 1 || i % 4 === 2 ? .985 : .865) * R * q; x[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }
    x.translate(R, R);
    var g = x.createLinearGradient(-R, -R, R, R); ton.forEach(function (f, k) { g.addColorStop(k / (ton.length - 1), f); });
    x.fillStyle = "#3a200f"; pfad(1); x.fill(); x.fillStyle = g; pfad(.982); x.fill();
    function ring(q, w, f) { x.strokeStyle = f; x.lineWidth = w * R; x.beginPath(); x.arc(0, 0, q * R, 0, 7); x.stroke(); }
    ring(.8, .012, "#4a2a1599"); ring(.785, .01, "#fff0c680"); ring(.6, .012, "#fff0c666");
    x.globalCompositeOperation = "destination-out"; var sp = z > 18 ? 6 : 5;
    for (i = 0; i < sp; i++) { a = i / sp * 6.2832; x.beginPath(); x.arc(0, 0, .57 * R, a + .17, a + 6.2832 / sp - .17); x.arc(0, 0, .27 * R, a + 6.2832 / sp - .34, a + .34, true); x.closePath(); x.fill(); }
    x.beginPath(); x.arc(0, 0, .075 * R, 0, 7); x.fill(); x.globalCompositeOperation = "source-over";
    ring(.2, .014, "#4a2a15aa"); ring(.085, .02, "#4a2a15cc");
    for (i = 0; i < sp * 2; i++) { a = (i + .5) / (sp * 2) * 6.2832; var nx = Math.cos(a) * .695 * R, ny = Math.sin(a) * .695 * R; x.fillStyle = "#4a2a15cc"; x.beginPath(); x.arc(nx, ny, .028 * R, 0, 7); x.fill(); x.fillStyle = "#ffe9b4"; x.beginPath(); x.arc(nx - .005 * R, ny - .006 * R, .018 * R, 0, 7); x.fill(); }
    return c;
  }
  function buildW(t, arriving) {
    var W = REISE[t.w]; addCss(); saat = t.seed || 1;
    var jetzt = Date.now(); /* Ankunft: Das alte Bild blieb stehen, als die Antwort der neuen Seite kam – genau dort weitermachen */
    if (arriving) try { var nv = performance.getEntriesByType("navigation")[0], an = performance.timeOrigin + nv.responseStart; if (nv.responseStart > 0 && an > t.t0 && an < jetzt) jetzt = an; } catch (e) {}
    var weg = Math.max(0, jetzt - (t.t0 || jetzt)) / 1000; /* so lange läuft die Reise schon */
    if (!D.getElementById("lww-css-w")) { var st = D.createElement("style"); st.id = "lww-css-w"; st.textContent = CSS_W; (D.head || H).appendChild(st); }
    var o = D.createElement("div"); o.className = "lww wt " + W.k; o.setAttribute("aria-hidden", "true");
    function teil(k, p) { var e = D.createElement("div"); e.className = k; (p || o).appendChild(e); return e; }
    var bg = teil("bgc"), cs = [], i;
    if (t.w === "natur") { teil("strahl").style.animationDelay = -weg + "s"; for (i = 0; i < 4; i++) cs.push(blaetter(innerWidth < 700 ? 30 : 44)); }
    else {
      var v = Math.min(innerWidth, innerHeight), b = Math.max(innerWidth, innerHeight), hoch = innerHeight > innerWidth, M = ["#fff0c4", "#e7b768", "#b0722f", "#6f411b"], K = ["#ffe0bd", "#d08a55", "#96502a", "#5b2c17"], P = ["#d8f0e6", "#6fa9a0", "#33706c", "#18423f"];
      [[-.42, -.4, .66, 24, 1, M], [.43, -.42, .56, 20, -1, K], [-.45, .42, .54, 20, -1, K], [.42, .4, .7, 26, 1, M], [-.13, -.55, .32, 13, -1, P], [.12, .56, .34, 13, 1, P]].forEach(function (q) {
        var d = q[2] * v * (hoch ? 1.05 : 1), e = teil("rad"), l = hoch ? q[1] * .95 * Math.sign(q[0] * q[1]) : q[0], y = hoch ? Math.abs(q[0]) * Math.sign(q[1]) : q[1];
        e.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (50 + l * 100) + "%;top:" + (50 + y * 100) + "%";
        var c = zahnrad(d, q[3], q[5]); c.style.setProperty("--g", q[4] * 360 + "deg");
        c.style.animation = "lwRad " + (9 * q[3] / 20).toFixed(2) + "s linear " + -weg + "s infinite"; e.appendChild(c);
      });
      for (i = 0; i < 4; i++) cs.push(dampf(11));
    }
    var rot = teil("rot"), dauer = t.w === "natur" ? 4.6 : 5.4; rot.style.animation = "none";
    cs.forEach(function (c, k) { c.style.animation = (t.w === "natur" ? "lwBl " : "lwDa ") + dauer + "s cubic-bezier(.4,.12,.75,.68) " + -(weg + k * dauer / 4) + "s infinite"; rot.appendChild(c); });
    var lab = teil("lab"), l = teil("l", lab), h = teil("t", lab); teil("ln", lab);
    l.textContent = W.los; h.textContent = t.ttl || "nächste Station";
    return { o: o, bg: bg, cs: cs, lab: lab };
  }

  /* ---------- Speicher (Demo-Seiten haben einen eigenen Bereich "demo:") ---------- */
  function putTrip(url, t) {
    var key = (DEMO.test(url.pathname) ? "demo:" : "") + KEY, v = JSON.stringify({ ico: t.ico, img: t.img || "", ttl: t.ttl, hy: !!t.hy, w: t.w || "", seed: t.seed || 0, t0: t.t0 || 0, at: Date.now() });
    try { if (window.__demoRawSS) window.__demoRawSS.set(key, v); else sessionStorage.setItem(key, v); } catch (e) {}
  }
  function takeTrip() {
    try { var v = sessionStorage.getItem(KEY); if (!v) return null; sessionStorage.removeItem(KEY); var t = JSON.parse(v); return Date.now() - t.at < 20000 ? t : null; } catch (e) { return null; }
  }

  /* ---------- Abflug (ca. 2 s): Kreis öffnet sich, Streifen werden immer schneller ---------- */
  var leaving = false;
  function go(href, t) {
    var u; try { u = new URL(href, location.href); } catch (e) { location.href = href; return; }
    t = t || {};
    if (t.hy == null) t.hy = isGalaxy(location) || isGalaxy(u);
    if (t.hy && t.w == null) t.w = weltNow();
    if (t.w) { t.seed = 1 + Math.floor(Math.random() * 2e9); t.t0 = Date.now(); schriftMit(t.w); }
    putTrip(u, t);
    if (calm || leaving) { location.href = u.href; return; }
    leaving = true;
    var cx = t.x == null ? innerWidth / 2 : t.x, cy = t.y == null ? innerHeight / 2 : t.y;
    var v = t.w ? buildW(t, false) : build(t, false), o = v.o;
    if (t.w) { o.style.setProperty("--cx", cx + "px"); o.style.setProperty("--cy", cy + "px"); o.style.setProperty("--r", Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 4 + "px"); o.className += " auf"; }
    else sizeBg(v.bg, cx, cy, t.hy);
    if (t.w) { /* Zielseite schon holen, damit der Wechsel ohne Lücke gelingt */ var pf = D.createElement("link"); pf.rel = "prefetch"; pf.href = u.href; (D.head || H).appendChild(pf); }
    if (t.hy && v.fl) v.fl.style.animation = "lwwFl .55s ease-in 1.5s both";
    if (!t.w) v.bg.style.transform = "scale(0)"; v.bg.style.transition = "transform 1s cubic-bezier(.55,0,.35,1)";
    v.lab.style.opacity = "0"; v.lab.style.transform = "scale(.92)";
    v.lab.style.transition = "opacity .7s ease-out .55s,transform 1.3s cubic-bezier(.2,.8,.3,1) .55s";
    /* Streifen: nacheinander, jedes Mal schneller → Beschleunigung */
    var plan = [[.35, 1.5], [.75, 1.25], [1.1, 1.0], [1.4, .85]];
    if (!t.w) v.cs.forEach(function (c, i) { c.style.animation = "lwwIn " + plan[i][1] + "s cubic-bezier(.5,0,.9,.6) " + plan[i][0] + "s both"; });
    (D.body || H).appendChild(o);
    void o.offsetWidth;
    v.bg.style.transform = "scale(1)";
    v.lab.style.opacity = "1"; v.lab.style.transform = "scale(1)";
    if (!window.__lwOwnSound) { if (!sample(t.w || "abflug")) whoosh(); }
    /* sobald alles bedeckt ist, die alte Seite nicht mehr zeichnen lassen (spart Rechenzeit) */
    setTimeout(function () { if (D.body) Array.prototype.forEach.call(D.body.children, function (el) { if (el !== o) el.style.visibility = "hidden"; }); }, 1050);
    setTimeout(function () { location.href = u.href; }, t.w ? 2150 : 2000);
    addEventListener("pageshow", function (e) {
      if (!e.persisted) return; leaving = false; if (window.LerngalaxieWarpAudio) window.LerngalaxieWarpAudio.stop(); if (o.parentNode) o.parentNode.removeChild(o);
      if (D.body) Array.prototype.forEach.call(D.body.children, function (el) { el.style.visibility = ""; });
    });
  }
  function whoosh() {
    try {
      if (localStorage.getItem("lw-sfx") === "0") return;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var ac = new AC(), t = ac.currentTime, n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3200, t + 1.9);
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
      src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + 2);
    } catch (e) {}
  }

  /* ---------- Ankunft (ca. 2,8 s): gleiches Bild, Streifen werden langsamer, Seite blendet weich ein ---------- */
  var trip = takeTrip();
  if (trip && !calm) {
    if (!REISE.hasOwnProperty(trip.w)) trip.w = "";
    if (trip.w) schriftDa(trip.w);
    H.style.background = trip.w ? REISE[trip.w].bg : "#060d18";
    var v = trip.w ? buildW(trip, true) : build(trip, true), o = v.o;
    if (!trip.w) sizeBg(v.bg, innerWidth / 2, innerHeight / 2, trip.hy);
    if (trip.hy && v.fl) v.fl.style.animation = "lwwFo .6s ease-out both";
    /* schon in voller Fahrt (negative Verzögerung), jede Welle langsamer als die vorige */
    var plan = [[-.45, .9], [-.1, 1.25], [.3, 1.7], [.8, 2.2]];
    if (!trip.w) v.cs.forEach(function (c, i) { c.style.animation = "lwwOut " + plan[i][1] + "s cubic-bezier(.15,.6,.35,1) " + plan[i][0] + "s both"; });
    H.appendChild(o);
    if (trip.w) {
      /* Sanft ausblenden, sobald die Seite dahinter steht (mindestens 0,9 s, höchstens 5 s) */
      H.classList.add("lww-an");
      var da = Date.now(), weich = false, fertig = function () {
        if (weich) return; weich = true;
        setTimeout(function () {
          H.classList.remove("lww-an"); H.classList.add("lww-ab");
          v.lab.style.transition = "opacity .6s ease-in-out"; v.lab.style.opacity = "0";
          o.style.transition = "opacity 1.3s ease-in-out .15s"; o.style.pointerEvents = "none"; o.style.opacity = "0";
          if (H.style.background === grund) H.style.background = "";
          setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); H.classList.remove("lww-ab"); }, 1550);
        }, Math.max(0, 900 - (Date.now() - da)));
      };
      var grund = H.style.background;
      if (D.readyState === "complete") fertig(); else addEventListener("load", function () { setTimeout(fertig, 120); });
      setTimeout(fertig, 5000);
    } else {
    setTimeout(function () {
      v.lab.style.transition = "opacity .9s ease-in-out,transform 1.2s ease-in-out";
      v.lab.style.opacity = "0"; v.lab.style.transform = "scale(1.05)";
    }, 1000);
    setTimeout(function () {
      H.style.background = "";
      o.style.transition = "opacity 1.2s ease-in-out"; o.style.pointerEvents = "none";
      o.style.opacity = "0";
    }, 1500);
    setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 2900);
    }
  }

  /* ---------- Links abfangen ---------- */
  var FILE = /\.(pdf|zip|pptx?|docx?|xlsx?|mp3|mp4|png|jpe?g|gif|svg|txt|gs)(\?|#|$)/i;
  function isGalaxy(u) { return /^\/(demo\/)?(index\.html)?$/.test(u.pathname); }
  function clean(s) { return (s || "").replace(/[←→↗⬇]/g, "").replace(/^[\s\u{1F000}-\u{1FFFF}☀-➿️‍]+/u, "").replace(/^(Zurück )?(zur|zum|zu)\s+/i, "").replace(/\s+/g, " ").trim(); }
  D.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.hasAttribute("download") || a.hasAttribute("data-no-warp") || (a.target && a.target !== "_self")) return;
    var h = a.getAttribute("href") || ""; if (!h || h.charAt(0) === "#" || /^(mailto|tel|javascript|blob|data):/i.test(h)) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || FILE.test(u.pathname) || u.pathname === location.pathname) return;
    var ttl = a.getAttribute("data-warp-title"), ico = a.getAttribute("data-warp-ico"), img = a.getAttribute("data-warp-img");
    var h3 = a.querySelector("h3"), ic = a.querySelector(".ico");
    if (!ttl && h3) ttl = h3.textContent.trim(); if (!ico && ic) ico = ic.textContent.trim();
    if (isGalaxy(u)) { ttl = "Mr. Jaeger's Lerngalaxie" + (DEMO.test(u.pathname) ? " (Demo)" : ""); ico = ico || "🪐"; img = ""; }
    var r = a.getBoundingClientRect();
    e.preventDefault();
    go(u.href, { ttl: ttl || clean(a.textContent) || "nächste Station", ico: ico || "🚀", img: img || "", x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });

  window.LWWarp = { go: go };
})();

/* Lerngalaxie Academy – Reisetagebuch: Wer mindestens 5 Minuten auf einer Seite unterwegs war (Tab sichtbar),
   bekommt sie als „bereist“ eingetragen (localStorage „aca-progress“, nur auf diesem Gerät).
   Die Academy-Startseite zeigt daraus oben rechts „Galaxie bereist: … %“. */
(function () {
  try {
    var p = location.pathname.replace(/index\.html$/, ""); if (p.slice(-1) !== "/") p += "/";
    if (/^\/(demo\/)?(academy\/)?$/.test(p)) return;
    var K = "aca-progress", read = function () { try { return JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { return {}; } };
    if (read()[p]) return;
    var t = 0, iv = setInterval(function () {
      if (document.hidden) return; t += 5; if (t < 300) return;
      clearInterval(iv); var o = read(); if (!o[p]) { o[p] = Date.now(); try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
    }, 5000);
  } catch (e) {}
})();

/* Klassen-Academy: Lernzeit & Fortschritt an die Lehrkraft melden (nur angemeldete Lernende, nie auf Lehrkraft-Geräten).
   Die eigentliche Arbeit macht /academy/track.js – hier wird es nur nachgeladen. */
(function () {
  try {
    if (window.ACATrack || localStorage.getItem("lw-teacher") || !localStorage.getItem("aca-klasse") || !localStorage.getItem("aca-me")) return;
    if (/^\/academy\/(index\.html)?$/.test(location.pathname)) return; /* die Academy bindet es selbst ein */
    var s = document.createElement("script"); s.src = "/academy/track.js?v=11"; s.defer = true;
    (document.head || document.documentElement).appendChild(s);
    if (!window.ARC) { var c = document.createElement("script"); c.src = "/academy/arcade/core.js?v=39"; c.defer = true; (document.head || document.documentElement).appendChild(c); }
  } catch (e) {}
})();

/* Lumina für Trainer: Seiten melden eine erledigte Aufgabe mit LWTask("a:ta", "full/…") (a = groß, b = klein, Werte in arcade/core.js).
   Gemerkt in „aca-tasks“, jede Kennung zählt nur einmal. Nur für angemeldete Lernende. LWTask.id(text) macht aus einem Text eine kurze Kennung. */
window.LWTask = function (kind, id) {
  try {
    if (!localStorage.getItem("aca-me") || localStorage.getItem("lw-teacher")) return;
    var K = "aca-tasks", all = JSON.parse(localStorage.getItem(K) || "{}") || {}, k = kind + "|" + id;
    if (!all[k]) { all[k] = Date.now(); localStorage.setItem(K, JSON.stringify(all)); if (window.ARC && window.ARC.collect) setTimeout(function () { window.ARC.collect(); }, 900); }
  } catch (e) {}
};
window.LWTask.id = function (t) { var h = 5381; t = String(t || ""); for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + "-" + t.length; };

/* Arcade: Escape Room geschafft? Die Räume melden ihr Ende mit „finishedAt“ an die Rangliste. Hier wird nur mitgelesen und
   auf dem Gerät gemerkt („aca-rooms“: Raum → Anzahl). Zählt ab 15 Minuten Spielzeit, Testläufe und Doppelmeldungen nie.
   Für die anderen im Team erscheint ein Team-Code (Einlösen in der Academy, Reiter „Lumina Station“; Gegenstück: redeem in arcade/core.js). */
(function () {
  try {
    var m = location.pathname.match(/^\/(?:demo\/)?(grand-theft-[a-z0-9-]+|christmas-carol|slay-the-dragon|circle-protocol|doom-loop|whats-yours-is-mine|the-vanishing-pattern|lab-lockdown|romeo-and-juliet)\//);
    if (!m || !window.fetch || localStorage.getItem("lw-teacher")) return;
    var F = window.fetch;
    /* freie Plätze: Zahl der Teammitglieder (falls eingetragen, sonst 4), minus die Person, die hier angemeldet ist */
    function seats(t, me) { var n = String(t.members || "").split(/[,;&\n]|\s(?:und|and)\s/).filter(function (x) { return x.trim(); }).length; return Math.min(6, n ? n - (me ? 1 : 0) : 4); }
    function teamCode(room, n) {
      if (n < 1 || room === "grand-theft-gluehwein") return;
      var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", c = "", i, r = new Uint32Array(5); crypto.getRandomValues(r); for (i = 0; i < 5; i++) c += A[r[i] % A.length];
      var h = 5381, s = "arc:team:" + c; for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
      var api = window.ER_API || "https://script.google.com/macros/s/AKfycbyW2AUqQaOUYNukqbZRJ2twrAwBbTyzFmUTBi3DvuWqcy3OeU6_U5TIUXd42b-YMJq4/exec";
      F.call(window, api + "?room=arcade-team", { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "save", team: { teamId: "a" + h.toString(36) + "-" + s.length, team: "Team-Code", message: JSON.stringify({ r: room, n: n, at: Date.now() }), updatedAt: Date.now() } }) })
        .then(function (q) { return q.json(); }).then(function (j) { if (j && j.ok) card(c, n); }).catch(function () {});
    }
    function card(c, n) {
      var d = document.createElement("div"); d.id = "lw-teamcode"; d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:2147480000;width:min(330px,calc(100vw - 28px));box-sizing:border-box;background:#193257;color:#fff;border:2px solid #f1d9b0;border-radius:20px;padding:16px 18px;font:400 15px/1.4 system-ui,sans-serif;text-align:left;box-shadow:0 14px 40px #0007";
      d.innerHTML = '<button type="button" aria-label="Schließen" style="position:absolute;right:8px;top:8px;width:40px;height:40px;border:0;border-radius:50%;background:#ffffff22;color:#fff;font:700 17px system-ui;cursor:pointer">✕</button><b style="display:block;padding-right:40px">✨ Lumina fürs Team</b><span style="display:block;font:700 27px/1.3 ui-monospace,Consolas,monospace;letter-spacing:.04em;color:#ffe3b3;margin:6px 0;user-select:text;-webkit-user-select:text">TEAM-' + c + "</span>Schreibt den Code auf. In der Lerngalaxie Academy löst ihn " + (n === 1 ? "das andere Teammitglied" : "jedes andere Teammitglied") + " in der „Lumina Station“ ein. Er gilt 14 Tage.";
      d.querySelector("button").onclick = function () { d.remove(); }; document.body.appendChild(d);
    }
    window.fetch = function (u, o) {
      try {
        if (o && typeof o.body === "string" && o.body.indexOf("finishedAt") > 0) {
          var b = JSON.parse(o.body), t = b.team && typeof b.team === "object" ? b.team : b, id = String(t.teamId || t.id || "");
          if (id && +t.finishedAt > 0 && !t.test && +t.finishedAt - +t.startedAt >= 15 * 60000 && +(t.solved || t.done || 0) > 0) {
            var K = "aca-rooms", L = "aca-rooms-last", all = JSON.parse(localStorage.getItem(K) || "{}"), last = JSON.parse(sessionStorage.getItem(L) || "{}"), me = !!localStorage.getItem("aca-me");
            if (last[m[1]] !== id) { last[m[1]] = id; sessionStorage.setItem(L, JSON.stringify(last)); if (me) { all[m[1]] = (all[m[1]] || 0) + 1; localStorage.setItem(K, JSON.stringify(all)); } teamCode(m[1], seats(t, me)); }
          }
        }
      } catch (e) {}
      return F.apply(this, arguments);
    };
  } catch (e) {}
})();
