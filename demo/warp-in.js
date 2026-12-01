/* Herr Jaegers Lernwelt – sanfte Ankunft aus dem Hyperraum.
   Wird in jedem Raum direkt nach <body> eingebunden:
   <script src="/demo/warp-in.js"></script>
   Läuft nur, wenn man über eine Kachel der Lernwelt kommt. */
(function () {
  try { if (sessionStorage.getItem("lw-enter") !== "1") return; sessionStorage.removeItem("lw-enter"); } catch (e) { return; }
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var body = document.body; if (!body) return;
  var d = document.createElement("div");
  d.setAttribute("aria-hidden", "true");
  d.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:radial-gradient(circle at 50% 50%,#1a2f4f,#060d18 70%);opacity:1;transition:opacity 1.7s cubic-bezier(.45,0,.25,1)";
  var c = document.createElement("canvas");
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  d.appendChild(c); body.appendChild(d);
  var x = c.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
  var W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr, cx = W / 2, cy = H / 2, R = Math.hypot(W, H);
  var st = [];
  for (var i = 0; i < 220; i++) st.push({ a: Math.random() * Math.PI * 2, d: Math.random() * R * .6 + 10, v: Math.random() * .8 + .4, c: Math.random() < .25 ? "241,217,176" : "220,232,255" });
  function step(sp) {
    x.fillStyle = "rgba(6,13,24,.35)"; x.fillRect(0, 0, W, H);
    for (var i = 0; i < st.length; i++) {
      var s = st[i], d0 = s.d; s.d += (2 + sp * 90) * s.v * dpr; if (s.d > R) s.d = Math.random() * 40 + 5;
      x.strokeStyle = "rgba(" + s.c + "," + (.3 + sp * .6) + ")"; x.lineWidth = (1 + sp * 2.2) * dpr;
      x.beginPath(); x.moveTo(cx + Math.cos(s.a) * d0, cy + Math.sin(s.a) * d0); x.lineTo(cx + Math.cos(s.a) * s.d, cy + Math.sin(s.a) * s.d); x.stroke();
    }
  }
  /* Tunnel läuft schon mit voller Fahrt, wenn der Raum erscheint – nahtlos zum Abflug */
  for (var k = 0; k < 14; k++) step(1);
  var t0 = performance.now(), DUR = 2600;
  function frame(now) {
    var p = Math.min(1, (now - t0) / DUR);
    step((1 - p) * (1 - p));
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(function () { d.style.opacity = "0"; }, 650);
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2500);
})();
