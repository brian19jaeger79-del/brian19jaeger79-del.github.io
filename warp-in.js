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
  var ABI = /^\/(operatoren-dojo|short-story-lab|whats-yours-is-mine|doom-loop|slay-the-dragon)(\/|$)/;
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
    var ps = D.createElement("script"); ps.src = "/assets/warp/warp-audio.js?v=2";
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

  /* ---------- Speicher (Demo-Seiten haben einen eigenen Bereich "demo:") ---------- */
  function putTrip(url, t) {
    var key = (DEMO.test(url.pathname) ? "demo:" : "") + KEY, v = JSON.stringify({ ico: t.ico, img: t.img || "", ttl: t.ttl, hy: !!t.hy, at: Date.now() });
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
    putTrip(u, t);
    if (calm || leaving) { location.href = u.href; return; }
    leaving = true;
    var cx = t.x == null ? innerWidth / 2 : t.x, cy = t.y == null ? innerHeight / 2 : t.y;
    var v = build(t, false), o = v.o;
    sizeBg(v.bg, cx, cy, t.hy);
    if (t.hy) v.fl.style.animation = "lwwFl .55s ease-in 1.5s both";
    v.bg.style.transform = "scale(0)"; v.bg.style.transition = "transform 1s cubic-bezier(.55,0,.35,1)";
    v.lab.style.opacity = "0"; v.lab.style.transform = "scale(.92)";
    v.lab.style.transition = "opacity .7s ease-out .55s,transform 1.3s cubic-bezier(.2,.8,.3,1) .55s";
    /* Streifen: nacheinander, jedes Mal schneller → Beschleunigung */
    var plan = [[.35, 1.5], [.75, 1.25], [1.1, 1.0], [1.4, .85]];
    v.cs.forEach(function (c, i) { c.style.animation = "lwwIn " + plan[i][1] + "s cubic-bezier(.5,0,.9,.6) " + plan[i][0] + "s both"; });
    (D.body || H).appendChild(o);
    void o.offsetWidth;
    v.bg.style.transform = "scale(1)";
    v.lab.style.opacity = "1"; v.lab.style.transform = "scale(1)";
    if (!window.__lwOwnSound) { if (!sample("abflug")) whoosh(); }
    /* sobald alles bedeckt ist, die alte Seite nicht mehr zeichnen lassen (spart Rechenzeit) */
    setTimeout(function () { if (D.body) Array.prototype.forEach.call(D.body.children, function (el) { if (el !== o) el.style.visibility = "hidden"; }); }, 1050);
    setTimeout(function () { location.href = u.href; }, 2000);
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
    H.style.background = "#060d18";
    var v = build(trip, true), o = v.o;
    sizeBg(v.bg, innerWidth / 2, innerHeight / 2, trip.hy);
    if (trip.hy) v.fl.style.animation = "lwwFo .6s ease-out both";
    /* schon in voller Fahrt (negative Verzögerung), jede Welle langsamer als die vorige */
    var plan = [[-.45, .9], [-.1, 1.25], [.3, 1.7], [.8, 2.2]];
    v.cs.forEach(function (c, i) { c.style.animation = "lwwOut " + plan[i][1] + "s cubic-bezier(.15,.6,.35,1) " + plan[i][0] + "s both"; });
    H.appendChild(o);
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
    var s = document.createElement("script"); s.src = "/academy/track.js?v=8"; s.defer = true;
    (document.head || document.documentElement).appendChild(s);
    if (!window.ARC) { var c = document.createElement("script"); c.src = "/academy/arcade/core.js?v=11"; c.defer = true; (document.head || document.documentElement).appendChild(c); }
  } catch (e) {}
})();

/* Sternenstaub für Trainer: Seiten melden eine erledigte Aufgabe mit LWTask("a:ta", "full/…") (a = groß, b = klein, Werte in arcade/core.js).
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
   Für die anderen im Team erscheint ein Team-Code (Einlösen in der Academy, Reiter „Stardust Station“; Gegenstück: redeem in arcade/core.js). */
(function () {
  try {
    var m = location.pathname.match(/^\/(?:demo\/)?(grand-theft-[a-z0-9-]+|christmas-carol|slay-the-dragon|circle-protocol|doom-loop|whats-yours-is-mine|lab-lockdown|romeo-and-juliet)\//);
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
      d.innerHTML = '<button type="button" aria-label="Schließen" style="position:absolute;right:8px;top:8px;width:40px;height:40px;border:0;border-radius:50%;background:#ffffff22;color:#fff;font:700 17px system-ui;cursor:pointer">✕</button><b style="display:block;padding-right:40px">✨ Sternenstaub fürs Team</b><span style="display:block;font:700 27px/1.3 ui-monospace,Consolas,monospace;letter-spacing:.04em;color:#ffe3b3;margin:6px 0;user-select:text;-webkit-user-select:text">TEAM-' + c + "</span>Schreibt den Code auf. In der Lerngalaxie Academy löst ihn " + (n === 1 ? "das andere Teammitglied" : "jedes andere Teammitglied") + " in der „Stardust Station“ ein. Er gilt 14 Tage.";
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
