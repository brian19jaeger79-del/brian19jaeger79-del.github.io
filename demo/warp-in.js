/* Herr Jaegers Lernwelt – Warp-Reise zwischen den Seiten (Abflug + Ankunft in einem).
   Wird auf jeder Seite direkt nach <body> eingebunden:  <script src="/warp-in.js"></script>
   - Abflug: Klick auf einen Link zu einer anderen Seite der Lerngalaxie (keine Downloads, keine
     neuen Tabs, keine fremden Seiten) → Sternentunnel öffnet sich, „Reise zu … <Ziel>“.
     Eigener Zieltext: data-warp-title="…", eigenes Symbol: data-warp-ico="…", ausnehmen: data-no-warp.
     Andere Skripte können LWWarp.go(url, {ico, ttl, x, y}) aufrufen.
   - Ankunft: Die Zielseite zeigt sofort denselben Tunnel mit genau demselben Text (gleiche Schrift,
     gleiche Stelle), bremst sanft ab und blendet dann die Seite ein – ohne Zwischenbild. */
(function () {
  if (window.LWWarp) return;
  var D = document, H = D.documentElement;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "lw-trip", BG = "radial-gradient(circle at 50% 50%,#1a2f4f,#060d18 70%)";
  var FONT_T = "600 clamp(28px,5vw,46px)/1.15 Georgia,'Times New Roman',serif";
  var FONT_L = "600 15px/1.2 system-ui,'Segoe UI',Roboto,Arial,sans-serif";
  var DEMO = /^\/demo(\/|$)/;

  /* ---------- gemeinsames Aussehen ---------- */
  function overlay(t, cx, cy) {
    var o = D.createElement("div");
    o.setAttribute("aria-hidden", "true");
    o.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:auto;background:" + BG + ";will-change:clip-path,opacity";
    var c = D.createElement("canvas");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    var lab = D.createElement("div");
    lab.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;color:#fff;padding:20px;will-change:opacity,transform";
    var ico = D.createElement("div");
    ico.style.cssText = "width:120px;height:120px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:60px;line-height:1;background:radial-gradient(circle at 35% 30%,#fff7e6,#e7c08d 60%,#c8955a);box-shadow:0 0 60px 10px rgba(216,173,116,.45)";
    ico.textContent = t.ico || "🪐";
    var l = D.createElement("div"); l.style.cssText = "font:" + FONT_L + ";color:#f1d9b0;letter-spacing:.02em"; l.textContent = "Reise zu …";
    var h = D.createElement("div"); h.style.cssText = "font:" + FONT_T + ";max-width:16em;text-shadow:0 2px 18px rgba(0,0,0,.4)"; h.textContent = t.ttl || "nächste Station";
    lab.appendChild(ico); lab.appendChild(l); lab.appendChild(h);
    o.appendChild(c); o.appendChild(lab);
    return { o: o, c: c, lab: lab };
  }
  /* Sternentunnel: speed(p) liefert 0..1, center(p) den Mittelpunkt */
  function tunnel(c, dur, speed, center, prefill) {
    var x = c.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = c.width = Math.max(1, innerWidth * dpr), Hh = c.height = Math.max(1, innerHeight * dpr), R = Math.hypot(W, Hh);
    var st = [];
    for (var i = 0; i < 240; i++) st.push({ a: Math.random() * Math.PI * 2, d: Math.random() * R * .55 + 10, v: Math.random() * .8 + .4, c: Math.random() < .25 ? "241,217,176" : "220,232,255" });
    function step(sp, cx, cy) {
      x.fillStyle = "rgba(6,13,24,.35)"; x.fillRect(0, 0, W, Hh);
      for (var k = 0; k < st.length; k++) {
        var s = st[k], d0 = s.d; s.d += (3 + sp * 90) * s.v * dpr; if (s.d > R) s.d = Math.random() * 40 + 5;
        x.strokeStyle = "rgba(" + s.c + "," + (.3 + sp * .6) + ")"; x.lineWidth = (1 + sp * 2.2) * dpr;
        x.beginPath(); x.moveTo(cx + Math.cos(s.a) * d0, cy + Math.sin(s.a) * d0); x.lineTo(cx + Math.cos(s.a) * s.d, cy + Math.sin(s.a) * s.d); x.stroke();
      }
    }
    if (prefill) for (var k = 0; k < 16; k++) step(1, W / 2, Hh / 2);
    var t0 = performance.now(), stop = false;
    (function frame(now) {
      if (stop) return;
      var p = Math.min(1, (now - t0) / dur), m = center(p);
      step(speed(p), m[0] * dpr, m[1] * dpr);
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
    return function () { stop = true; };
  }
  var easeIO = function (p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };

  /* ---------- Speicher (Demo-Seiten haben einen eigenen Bereich "demo:") ---------- */
  function putTrip(url, t) {
    var key = (DEMO.test(url.pathname) ? "demo:" : "") + KEY, v = JSON.stringify({ ico: t.ico, ttl: t.ttl, at: Date.now() });
    try { if (window.__demoRawSS) window.__demoRawSS.set(key, v); else sessionStorage.setItem(key, v); } catch (e) {}
  }
  function takeTrip() {
    try { var v = sessionStorage.getItem(KEY); if (!v) return null; sessionStorage.removeItem(KEY); var t = JSON.parse(v); return Date.now() - t.at < 20000 ? t : null; } catch (e) { return null; }
  }

  /* ---------- Abflug ---------- */
  var leaving = false;
  function go(href, t) {
    var u; try { u = new URL(href, location.href); } catch (e) { location.href = href; return; }
    t = t || {};
    putTrip(u, t);
    if (calm || leaving) { location.href = u.href; return; }
    leaving = true;
    var cx = t.x == null ? innerWidth / 2 : t.x, cy = t.y == null ? innerHeight / 2 : t.y;
    var v = overlay(t, cx, cy), o = v.o;
    o.style.clipPath = "circle(0px at " + cx + "px " + cy + "px)";
    o.style.transition = "clip-path 1.1s cubic-bezier(.6,0,.4,1)";
    v.lab.style.opacity = "0"; v.lab.style.transform = "scale(.92)";
    v.lab.style.transition = "opacity .7s ease-out .5s,transform 1.2s cubic-bezier(.2,.8,.3,1) .5s";
    H.appendChild(o);
    var DUR = 2100;
    tunnel(v.c, DUR, function (p) { return Math.min(1, p * 1.15) * Math.min(1, p * 1.15); },
      function (p) { var e = easeIO(Math.min(1, p * 1.25)); return [cx + (innerWidth / 2 - cx) * e, cy + (innerHeight / 2 - cy) * e]; }, false);
    void o.offsetWidth;
    o.style.clipPath = "circle(150% at " + cx + "px " + cy + "px)";
    v.lab.style.opacity = "1"; v.lab.style.transform = "scale(1)";
    if (!window.__lwOwnSound) whoosh();
    setTimeout(function () { location.href = u.href; }, DUR - 100);
    addEventListener("pageshow", function (e) { if (e.persisted) { leaving = false; if (o.parentNode) o.parentNode.removeChild(o); } });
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

  /* ---------- Ankunft (läuft sofort, noch bevor die Seite sichtbar wird) ---------- */
  var trip = takeTrip();
  if (trip && !calm) {
    H.style.background = "#060d18";
    var v = overlay(trip), o = v.o;
    H.appendChild(o);
    var DUR = 2600;
    tunnel(v.c, DUR, function (p) { return p < .2 ? 1 : Math.pow(1 - (p - .2) / .8, 2); }, function () { return [innerWidth / 2, innerHeight / 2]; }, true);
    setTimeout(function () {
      v.lab.style.transition = "opacity .8s ease-in,transform .9s ease-in";
      v.lab.style.opacity = "0"; v.lab.style.transform = "scale(1.06)";
    }, 900);
    setTimeout(function () {
      H.style.background = "";
      o.style.transition = "clip-path 1.2s cubic-bezier(.65,0,.35,1),opacity 1.2s ease";
      o.style.clipPath = "circle(150% at 50% 50%)"; void o.offsetWidth;
      o.style.clipPath = "circle(0px at 50% 50%)"; o.style.opacity = ".6"; o.style.pointerEvents = "none";
    }, 1450);
    setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 2750);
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
    var ttl = a.getAttribute("data-warp-title"), ico = a.getAttribute("data-warp-ico");
    var h3 = a.querySelector("h3"), ic = a.querySelector(".ico");
    if (!ttl && h3) ttl = h3.textContent.trim(); if (!ico && ic) ico = ic.textContent.trim();
    if (isGalaxy(u)) { ttl = "Herr Jaegers Lerngalaxie" + (DEMO.test(u.pathname) ? " (Demo)" : ""); ico = ico || "🪐"; }
    var r = a.getBoundingClientRect();
    e.preventDefault();
    go(u.href, { ttl: ttl || clean(a.textContent) || "nächste Station", ico: ico || "🚀", x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });

  window.LWWarp = { go: go };
})();
