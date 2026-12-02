/* Herr Jaegers Lernwelt – Abflug in den Hyperraum beim Seitenwechsel.
   Einbinden mit <script src="/warp-out.js" defer></script>.
   Gilt für normale Links auf Seiten der Lerngalaxie (nicht für Downloads, PDFs, neue Tabs
   oder fremde Seiten). Ein Link kann mit data-warp-title="…" einen eigenen Zieltext bekommen,
   mit data-no-warp wird er ausgenommen. Die Ankunft zeigt warp-in.js bzw. die Startseite. */
(function () {
  if (window.__lwWarpOut) return; window.__lwWarpOut = true;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FILE = /\.(pdf|zip|pptx?|docx?|xlsx?|mp3|mp4|png|jpe?g|gif|svg|txt)(\?|#|$)/i;

  function eligible(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return false;
    if (a.hasAttribute("download") || a.hasAttribute("data-no-warp")) return false;
    if (a.target && a.target !== "_self") return false;
    if (a.matches && a.matches("a.card") && document.getElementById("warp")) return false; /* Startseite hat eigenen Sprung */
    var h = a.getAttribute("href") || "";
    if (!h || h.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(h)) return false;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return false; }
    if (u.origin !== location.origin || FILE.test(u.pathname)) return false;
    if (u.pathname === location.pathname && u.search === location.search) return false; /* nur Sprungmarke */
    return u;
  }
  function isGalaxy(u) { return u.pathname === "/" || u.pathname === "/index.html" || u.pathname === "/demo/" || u.pathname === "/demo/index.html"; }
  function titleOf(a, u) {
    var t = a.getAttribute("data-warp-title");
    if (!t) t = (a.textContent || "").replace(/[←→↗⬇]/g, "").replace(/^[\s\u{1F000}-\u{1FFFF}☀-➿️]+/u, "").replace(/^(Zurück )?zur?\s+/i, "").trim();
    if (isGalaxy(u)) t = /^\/demo\//.test(u.pathname) ? "Herr Jaegers Lerngalaxie (Demo)" : "Herr Jaegers Lerngalaxie";
    return t || "nächste Station";
  }
  function whoosh() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (localStorage.getItem("lw-sfx") === "0") return;
      var ac = new AC(), t = ac.currentTime, n = ac.sampleRate * 1.6, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + 1.4);
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
      src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + 1.6);
    } catch (x) {}
  }

  function go(a, u, e) {
    e.preventDefault();
    /* Demo-Seiten haben einen eigenen Speicherbereich ("demo:") – Schlüssel im Bereich der Zielseite ablegen */
    var toDemo = /^\/demo(\/|$)/.test(u.pathname);
    function put(k, v) {
      try { var key = (toDemo ? "demo:" : "") + k; if (window.__demoRawSS) window.__demoRawSS.set(key, v); else sessionStorage.setItem(key, v); } catch (x) {}
    }
    put("lw-enter", "1");
    if (isGalaxy(u)) { put("lw-warp", "1"); put("lw-warp-lab", toDemo && !/^\/demo(\/|$)/.test(location.pathname) ? "Willkommen in" : "Willkommen zurück in"); }
    if (calm) { location.href = u.href; return; }
    var r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var o = document.createElement("div");
    o.setAttribute("aria-hidden", "true");
    o.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:auto;background:radial-gradient(circle at " + cx + "px " + cy + "px,#1a2f4f,#060d18 70%);" +
      "clip-path:circle(0px at " + cx + "px " + cy + "px);transition:clip-path .9s cubic-bezier(.6,0,.4,1)";
    var c = document.createElement("canvas"); c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    var lab = document.createElement("div");
    lab.style.cssText = "position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;text-align:center;color:#fff;padding:20px;opacity:0;transform:scale(.9);transition:opacity .6s ease-out .45s,transform .9s cubic-bezier(.2,.8,.3,1) .45s";
    lab.innerHTML = '<div style="width:96px;height:96px;border-radius:50%;display:grid;place-items:center;font-size:48px;background:radial-gradient(circle at 35% 30%,#fff7e6,#e7c08d 60%,#c8955a);box-shadow:0 0 60px 10px rgba(216,173,116,.45)">🪐</div>' +
      '<div style="font:600 15px \'Nunito Sans\',system-ui,sans-serif;color:#f1d9b0;letter-spacing:.02em">Reise zu …</div>' +
      '<div style="font:600 clamp(26px,4.6vw,42px)/1.1 Fraunces,Georgia,serif;max-width:16em"></div>';
    lab.lastChild.textContent = titleOf(a, u);
    o.appendChild(c); o.appendChild(lab); document.body.appendChild(o);
    var x = c.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr, R = Math.hypot(W, H);
    var X0 = cx * dpr, Y0 = cy * dpr, st = [];
    for (var i = 0; i < 220; i++) st.push({ a: Math.random() * Math.PI * 2, d: Math.random() * R * .5 + 10, v: Math.random() * .8 + .4, c: Math.random() < .25 ? "241,217,176" : "220,232,255" });
    var t0 = performance.now(), DUR = 1700;
    function frame(now) {
      var p = Math.min(1, (now - t0) / DUR), sp = p * p, e2 = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var mx = X0 + (W / 2 - X0) * e2, my = Y0 + (H / 2 - Y0) * e2;
      x.fillStyle = "rgba(6,13,24,.35)"; x.fillRect(0, 0, W, H);
      for (var k = 0; k < st.length; k++) {
        var s = st[k], d0 = s.d; s.d += (4 + sp * 90) * s.v * dpr; if (s.d > R) s.d = Math.random() * 40 + 5;
        x.strokeStyle = "rgba(" + s.c + "," + (.35 + sp * .6) + ")"; x.lineWidth = (1 + sp * 2.2) * dpr;
        x.beginPath(); x.moveTo(mx + Math.cos(s.a) * d0, my + Math.sin(s.a) * d0); x.lineTo(mx + Math.cos(s.a) * s.d, my + Math.sin(s.a) * s.d); x.stroke();
      }
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    void o.offsetWidth;
    o.style.clipPath = "circle(150% at " + cx + "px " + cy + "px)";
    lab.style.opacity = "1"; lab.style.transform = "scale(1)";
    whoosh();
    setTimeout(function () { location.href = u.href; }, 1650);
    /* Falls der Browser die Seite später aus dem Zwischenspeicher zeigt („Zurück“): Overlay entfernen */
    addEventListener("pageshow", function (ev) { if (ev.persisted && o.parentNode) o.parentNode.removeChild(o); }, { once: true });
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    var u = eligible(a, e); if (u) go(a, u, e);
  });
})();
