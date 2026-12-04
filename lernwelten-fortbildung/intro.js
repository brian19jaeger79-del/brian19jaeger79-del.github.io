/* Startbildschirm der Fortbildungsseite: Planet mit kreisenden Lernwelten, Polarlicht, Sphärenklang.
   Klick auf den Planeten -> Warp „Auf zu neuen Lernwelten …“ -> Überblendung zur Fortbildungsseite.
   Kommt bei jedem Aufruf – außer man kehrt von einer Unterseite (Einrichtung) zurück.
   Überspringen: Link mit #start oder ?direkt, Taste Esc (Esc). */
(function () {
  "use strict";
  var KEY = "lwf-intro-seen";
  var skip = /[?&]direkt\b/.test(location.search) || location.hash.length > 1;
  /* von den eigenen Unterseiten (z. B. der Einrichtung) zurück: kein erneutes Intro – sonst immer */
  try { if (/\/lernwelten-fortbildung\/./.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  try { if (history.state && history.state.lwiDone) skip = true; } catch (e) {}
  /* aus der Demo zurück: direkt zur Seite (mit Warp), kein Planeten-Start */
  try { if (/^\/demo(\/|$)/.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  if (skip) return;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Aussehen ---------- */
  var css = "" +
    "#lwi{position:fixed;inset:0;z-index:99999;overflow:hidden;color:#fff;font-family:'Nunito Sans',system-ui,'Segoe UI',Arial,sans-serif;" +
    "background:radial-gradient(ellipse 120% 80% at 50% 110%,#3b2c8f 0,transparent 60%),radial-gradient(ellipse 90% 70% at 15% 0%,#1e4d8c 0,transparent 55%),linear-gradient(180deg,#141a48 0%,#25206a 55%,#3a2477 100%);transition:opacity 1.1s ease}" +
    "#lwi.gone{opacity:0;pointer-events:none}" +
    "#lwi canvas{position:absolute;inset:0;width:100%;height:100%}" +
    "#lwi .lw-aur{position:absolute;left:-20%;right:-20%;height:55%;top:-8%;filter:blur(38px);opacity:.75;mix-blend-mode:screen;pointer-events:none}" +
    "#lwi .lw-aur i{position:absolute;inset:0;border-radius:50%;animation:lwiAur 14s ease-in-out infinite alternate}" +
    "#lwi .lw-aur i:nth-child(1){background:radial-gradient(ellipse 45% 30% at 30% 55%,#3dffc2aa,transparent 70%)}" +
    "#lwi .lw-aur i:nth-child(2){background:radial-gradient(ellipse 40% 26% at 65% 45%,#47b8ffaa,transparent 70%);animation-duration:18s;animation-delay:-6s}" +
    "#lwi .lw-aur i:nth-child(3){background:radial-gradient(ellipse 35% 22% at 50% 65%,#c98bffaa,transparent 70%);animation-duration:22s;animation-delay:-11s}" +
    "@keyframes lwiAur{0%{transform:translateX(-8%) skewX(-12deg) scaleY(.9)}50%{transform:translateX(6%) skewX(8deg) scaleY(1.15)}100%{transform:translateX(-3%) skewX(-4deg) scaleY(1)}}" +
    "#lwi .lw-top{position:absolute;top:5vh;left:0;right:0;text-align:center;z-index:5;padding:0 16px}" +
    "#lwi .lw-kick{font:800 clamp(11px,1.4vw,14px)/1 'Nunito Sans',system-ui,sans-serif;letter-spacing:.35em;color:#ffd77a}" +
    "#lwi h1{font:700 clamp(34px,6.2vw,74px)/1.02 Fraunces,Georgia,serif;margin:.25em 0 .2em;letter-spacing:-.01em;text-shadow:0 6px 30px #0006}" +
    "#lwi h1 em{font-style:italic;font-weight:600;background:linear-gradient(90deg,#ffd77a,#ff9fc0 55%,#c6b2ff);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    "#lwi .lw-date{display:inline-block;margin-top:.3em;background:linear-gradient(90deg,#ffd77a,#ffe7a8);color:#221a4d;border-radius:99px;padding:.45em 1.2em;font-weight:800;font-size:clamp(13px,1.6vw,17px);box-shadow:0 10px 30px #0005}" +
    "#lwi .lw-stage{position:absolute;left:50%;top:61%;width:0;height:0;z-index:3}" +
    "#lwi .lw-planet{position:absolute;left:0;top:0;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;border:0;padding:0;cursor:pointer;z-index:10;scale:1;overflow:hidden;background:#26a6c9;" +
    "box-shadow:0 0 0 2.5px rgba(190,252,240,.55),0 0 55px 14px rgba(72,232,208,.56),0 0 130px 34px rgba(64,168,255,.36);" +
    "transition:scale .35s cubic-bezier(.3,1.6,.5,1),box-shadow .35s;animation:lwiFloat 6.5s ease-in-out infinite}" +
    "#lwi .lw-planet svg{display:block;width:100%;height:100%;pointer-events:none}" +
    "#lwi .lw-planet .p-surf{animation:lwiSpin 42s linear infinite}" +
    "#lwi .lw-planet .p-clouds{animation:lwiSpin 28s linear infinite}" +
    "#lwi .lw-planet:hover,#lwi .lw-planet:focus-visible{scale:1.07;box-shadow:0 0 0 3.5px rgba(255,242,188,.85),0 0 80px 22px rgba(96,245,220,.78),0 0 175px 48px rgba(84,184,255,.5);outline:none}" +
    "@keyframes lwiFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px);box-shadow:0 0 0 3px rgba(205,255,244,.72),0 0 70px 18px rgba(82,242,218,.68),0 0 155px 42px rgba(74,178,255,.44)}}" +
    "@keyframes lwiSpin{from{transform:translateX(0)}to{transform:translateX(-200px)}}" +
    "#lwi .lw-ring{position:absolute;left:0;top:0;width:calc(var(--d)*1.9);height:calc(var(--d)*.42);margin:calc(var(--d)*-.21) 0 0 calc(var(--d)*-.95);border-radius:50%;border:3px solid #ffe69e88;transform:rotate(-12deg);pointer-events:none}" +
    "#lwi .lw-ring.back{z-index:5;clip-path:inset(0 0 50% 0)}#lwi .lw-ring.front{z-index:12;clip-path:inset(50% 0 0 0);border-color:#ffe69edd}" +
    "#lwi .lw-sat{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:auto;cursor:pointer;border:0;background:transparent;padding:4px 12px 4px 4px;border-radius:999px;font-family:inherit;font-weight:700;font-size:clamp(11px,1.3vw,14px);color:#fff;text-shadow:0 2px 8px #0008;transition:background .2s,box-shadow .2s}" +
    "#lwi .lw-sat b{display:grid;place-items:center;width:clamp(34px,4vw,46px);height:clamp(34px,4vw,46px);border-radius:50%;background:rgba(255,255,255,.18);border:1.5px solid rgba(255,255,255,.55);backdrop-filter:blur(4px);font-size:clamp(17px,2vw,23px);box-shadow:0 4px 18px #0005;transition:transform .2s,border-color .2s,background .2s,box-shadow .2s}" +
    "#lwi .lw-sat:hover,#lwi .lw-sat:focus-visible{background:rgba(255,255,255,.16);box-shadow:0 0 20px rgba(96,255,190,.35);outline:none}" +
    "#lwi .lw-sat:hover b,#lwi .lw-sat:focus-visible b{transform:scale(1.12);border-color:#ffe69e;background:rgba(76,240,175,.32);box-shadow:0 0 18px rgba(255,230,158,.55)}" +
    "#lwi .lw-hint{position:absolute;left:0;right:0;bottom:6vh;text-align:center;z-index:5;font-weight:700;font-size:clamp(12px,1.25vw,14px);letter-spacing:.02em;pointer-events:none;opacity:.92}" +
    "#lwi .lw-hint button{pointer-events:auto;cursor:pointer;display:inline-block;color:#fff;font:inherit;background:#ffffff24;border:1.5px solid rgba(255,236,168,.65);border-radius:99px;padding:.5em 1.15em;backdrop-filter:blur(6px);animation:lwiHint 2.2s ease-in-out infinite;transition:background .2s}" +
    "#lwi .lw-hint button:hover,#lwi .lw-hint button:focus-visible{background:rgba(76,240,175,.3);border-color:#fff;outline:none}" +
    "@keyframes lwiHint{50%{transform:translateY(-6px);background:#ffffff36}}" +
    "#lwi .lw-ctl{position:absolute;right:16px;bottom:16px;z-index:6;display:flex;gap:8px}" +
    "#lwi .lw-ctl button,#lwi .lw-ctl a{font:700 13px 'Nunito Sans',system-ui,sans-serif;color:#fff;background:#ffffff1a;border:1.5px solid #ffffff40;border-radius:99px;padding:8px 14px;cursor:pointer;text-decoration:none}" +
    "#lwi .lw-ctl button:hover,#lwi .lw-ctl a:hover{background:#ffffff33}" +
    "#lwi .lw-go{position:absolute;inset:0;display:grid;place-items:center;z-index:20;pointer-events:none;opacity:0;transition:opacity .6s}" +
    "#lwi .lw-go div{font:700 clamp(30px,5.5vw,64px)/1.1 Fraunces,Georgia,serif;font-style:italic;text-align:center;text-shadow:0 0 30px #a9e6ff,0 0 60px #b79bff;transform:scale(.7);transition:transform 2.2s cubic-bezier(.2,.8,.2,1)}" +
    "#lwi .lw-go small{display:block;font-size:.55em;font-style:italic;opacity:.9;margin-bottom:.15em}#lwi.warping .lw-go{opacity:1}#lwi.warping .lw-go div{transform:scale(1.08)}" +
    "#lwi.warping .lw-top,#lwi.warping .lw-hint,#lwi.warping .lw-ctl,#lwi.warping .lw-sat{opacity:0!important;transition:opacity .45s}" +
    "#lwi.warping .lw-stage{transition:transform 2s cubic-bezier(.6,0,.2,1),opacity 1.6s;transform:scale(5);opacity:0}" +
    "@media (max-width:640px){#lwi .lw-stage{top:57%}#lwi .lw-sat span{display:none}#lwi .lw-hint{bottom:12vh}}" +
    "@media (prefers-reduced-motion:reduce){#lwi *{animation:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var TILE =
    '<path d="M18 54 C30 38,56 36,68 48 C78 58,64 74,48 76 C32 78,10 68,18 54Z" fill="#46e3a8" opacity=".88"/>' +
    '<path d="M26 52 C36 44,52 44,60 52 C54 62,38 64,26 52Z" fill="#a8ffcf" opacity=".55"/>' +
    '<path d="M114 34 C132 22,164 26,174 44 C182 58,166 72,148 68 C130 64,104 46,114 34Z" fill="#35cf9c" opacity=".86"/>' +
    '<path d="M132 38 C144 33,158 36,162 46 C152 52,138 49,132 38Z" fill="#ffe89e" opacity=".62"/>' +
    '<path d="M74 108 C92 92,132 94,144 112 C154 128,136 150,112 152 C88 154,60 124,74 108Z" fill="#4be6ab" opacity=".86"/>' +
    '<path d="M90 112 C104 104,124 108,130 120 C118 134,98 132,90 112Z" fill="#9effcf" opacity=".52"/>' +
    '<path d="M12 138 C24 126,46 130,52 144 C56 156,40 170,24 166 C10 162,4 148,12 138Z" fill="#2cc294" opacity=".84"/>' +
    '<path d="M164 134 C176 124,194 128,198 140 C200 150,186 160,172 156 C160 152,156 142,164 134Z" fill="#52e8b0" opacity=".8"/>' +
    '<ellipse cx="92" cy="70" rx="14" ry="8" fill="#1778a8" opacity=".4" transform="rotate(-14 92 70)"/>' +
    '<circle cx="156" cy="96" r="9" fill="none" stroke="#b8fff0" stroke-width="1.5" opacity=".32"/>' +
    '<circle cx="44" cy="108" r="6" fill="none" stroke="#ffe89e" stroke-width="1.3" opacity=".35"/>' +
    '<circle cx="48" cy="54" r="2.2" fill="#fff3b8" opacity=".95"/><circle cx="152" cy="44" r="2" fill="#fff3b8" opacity=".9"/>' +
    '<circle cx="116" cy="122" r="2.4" fill="#fff3b8" opacity=".95"/><circle cx="32" cy="148" r="1.8" fill="#fff3b8" opacity=".85"/>';
  var CLOUDS =
    '<path d="M8 78 Q38 70 72 80 Q96 86 118 78" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".34"/>' +
    '<path d="M124 46 Q152 38 186 48" fill="none" stroke="#e8fffc" stroke-width="5.5" stroke-linecap="round" opacity=".3"/>' +
    '<path d="M26 128 Q62 118 98 130 Q124 138 154 126" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" opacity=".28"/>' +
    '<path d="M136 164 Q164 158 194 166" fill="none" stroke="#e8fffc" stroke-width="5" stroke-linecap="round" opacity=".25"/>';
  var PLANET_SVG =
    '<svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
    '<clipPath id="lwiClip"><circle cx="100" cy="100" r="100"/></clipPath>' +
    '<radialGradient id="lwiSea" cx="32%" cy="28%" r="78%"><stop offset="0%" stop-color="#9cf8f2"/><stop offset="34%" stop-color="#38c7d8"/><stop offset="72%" stop-color="#1f7fc0"/><stop offset="100%" stop-color="#123d7a"/></radialGradient>' +
    '<radialGradient id="lwiHi" cx="28%" cy="24%" r="55%"><stop offset="0%" stop-color="#ffffff" stop-opacity=".62"/><stop offset="38%" stop-color="#d4fff8" stop-opacity=".18"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="lwiSh" cx="76%" cy="78%" r="72%"><stop offset="0%" stop-color="#0b1548" stop-opacity=".72"/><stop offset="48%" stop-color="#0f2364" stop-opacity=".28"/><stop offset="100%" stop-color="#0b1548" stop-opacity="0"/></radialGradient>' +
    '</defs><g clip-path="url(#lwiClip)">' +
    '<circle cx="100" cy="100" r="100" fill="url(#lwiSea)"/>' +
    '<g class="p-surf"><g>' + TILE + '</g><g transform="translate(200 0)">' + TILE + '</g></g>' +
    '<g class="p-clouds"><g>' + CLOUDS + '</g><g transform="translate(200 0)">' + CLOUDS + '</g></g>' +
    '<circle cx="100" cy="100" r="100" fill="url(#lwiSh)"/>' +
    '<circle cx="100" cy="100" r="100" fill="url(#lwiHi)"/>' +
    '<circle cx="100" cy="100" r="98.5" fill="none" stroke="rgba(215,255,248,.55)" stroke-width="3"/>' +
    '</g></svg>';
  var SATS = [["🔐", "Escape Rooms"], ["📝", "Übungsseiten"], ["🎓", "Prüfungstrainer"], ["💬", "KI-Rückmeldung"], ["🏆", "Live-Quiz"], ["🔧", "Fachbegriffe"], ["🧠", "Brian-Board", "/ideen-board/brian-icon.png"]];
  var root = document.createElement("div"); root.id = "lwi"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Willkommen zur Fortbildung Lernwelten selbst gestalten");
  root.innerHTML =
    '<canvas></canvas><div class="lw-aur"><i></i><i></i><i></i></div>' +
    '<div class="lw-top"><div class="lw-kick">— FORTBILDUNG —</div><h1>Lernwelten <em>selbst gestalten</em></h1><span class="lw-date">15. &amp; 18. Dezember · 7./8. Stunde</span></div>' +
    '<div class="lw-stage"><div class="lw-ring back"></div><button class="lw-planet" type="button" aria-label="Planet anklicken: zur Fortbildung reisen">' + PLANET_SVG + '</button><div class="lw-ring front"></div>' +
    SATS.map(function (s) { var ic = s[2] ? '<img src="' + s[2] + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">' : s[0]; return '<button type="button" class="lw-sat" aria-label="' + s[1] + ': zur Fortbildung"><b>' + ic + '</b><span>' + s[1] + '</span></button>'; }).join("") + '</div>' +
    '<div class="lw-hint"><button type="button" class="lw-hint-btn">👆 Planet oder Symbol anklicken – los geht\'s!</button></div>' +
    '<div class="lw-ctl"><button type="button" class="lw-snd" aria-pressed="true">🔊 Klang an</button></div>' +
    '<div class="lw-go"><div><small>Auf, auf und davon …</small><br>zu neuen Lernwelten!</div></div>';
  document.body.appendChild(root);
  var prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";

  var stage = root.querySelector(".lw-stage"), planet = root.querySelector(".lw-planet"), sats = [].slice.call(root.querySelectorAll(".lw-sat"));
  var cv = root.querySelector("canvas"), cx = cv.getContext("2d"), W, H, dpr, D;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    D = Math.max(130, Math.min(innerWidth * .28, innerHeight * .32, 310)); stage.style.setProperty("--d", D + "px");
  }
  size(); addEventListener("resize", size);

  /* ---------- Sterne & Umlaufbahnen ---------- */
  var stars = []; for (var i = 0; i < 260; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + .3, p: Math.random() * 6.3, s: Math.random() * .8 + .3 });
  var shoot = null, warpT = 0, streaks = [];
  function drawSky(t) {
    cx.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) { var s = stars[i], a = .35 + .65 * Math.abs(Math.sin(t / 1000 * s.s + s.p));
      cx.fillStyle = "rgba(235,240,255," + a + ")"; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r * dpr, 0, 7); cx.fill(); }
    if (!shoot && Math.random() < .004) shoot = { x: Math.random() * W * .7, y: Math.random() * H * .35, l: 0 };
    if (shoot) { shoot.l += 1; var len = 120 * dpr, px = shoot.x + shoot.l * 9 * dpr, py = shoot.y + shoot.l * 4 * dpr;
      var g = cx.createLinearGradient(px, py, px - len, py - len * .45); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      cx.strokeStyle = g; cx.lineWidth = 2 * dpr; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px - len, py - len * .45); cx.stroke(); if (shoot.l > 50) shoot = null; }
    if (warpT) { var p = Math.min(1, (t - warpT) / 2200), sp = p * p, ccx = W / 2, ccy = H * .58, R = Math.hypot(W, H);
      if (!streaks.length) for (var k = 0; k < 240; k++) streaks.push({ a: Math.random() * 6.3, d: Math.random() * R * .4 + 10, v: Math.random() * .8 + .4, c: Math.random() < .3 ? "255,227,160" : "205,235,255" });
      cx.fillStyle = "rgba(20,26,72," + (.2 + sp * .5) + ")"; cx.fillRect(0, 0, W, H);
      streaks.forEach(function (s) { var d0 = s.d; s.d += (3 + sp * 95) * s.v * dpr; if (s.d > R) s.d = Math.random() * 40 + 5;
        cx.strokeStyle = "rgba(" + s.c + "," + (.3 + sp * .65) + ")"; cx.lineWidth = (1 + sp * 2.4) * dpr; cx.beginPath();
        cx.moveTo(ccx + Math.cos(s.a) * d0, ccy + Math.sin(s.a) * d0); cx.lineTo(ccx + Math.cos(s.a) * s.d, ccy + Math.sin(s.a) * s.d); cx.stroke(); }); }
  }
  function drawSats(t) {
    var n = sats.length;
    for (var i = 0; i < n; i++) {
      var inner = i % 2 === 0, rx = Math.min(D * (inner ? 1.05 : 1.55), innerWidth / 2 - (inner ? 40 : 26)), ry = D * (inner ? .36 : .52), sp = inner ? 1 / 16000 : 1 / 24000;
      var ang = t * sp * 6.283 * (inner ? 1 : -1) + i / n * 6.283, x = Math.cos(ang) * rx, y = Math.sin(ang) * ry - Math.cos(ang) * D * .12;
      var front = Math.sin(ang) > 0, sc = .82 + .25 * (Math.sin(ang) + 1) / 2;
      var el = sats[i]; el.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%) scale(" + sc + ")";
      el.style.zIndex = front ? 15 : 2; el.style.opacity = front ? 1 : .55;
    }
  }
  var raf = 0;
  function loop(t) { drawSky(t); drawSats(calm ? 0 : t); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);

  /* ---------- Sphärenklang (Web Audio, wie in der Lerngalaxie) ---------- */
  var ac = null, master, verb, bus, on = true, timers = [];
  try { on = localStorage.getItem("lwf-sound") !== "0"; } catch (e) {}
  var sndBtn = root.querySelector(".lw-snd");
  function label() { sndBtn.textContent = on ? "🔊 Klang an" : "🔇 Klang aus"; sndBtn.setAttribute("aria-pressed", on); }
  label();
  function audio() {
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
      verb = ac.createConvolver(); var len = ac.sampleRate * 3.5, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      verb.buffer = ir; var vg = ac.createGain(); vg.gain.value = .55; verb.connect(vg).connect(master);
      bus = ac.createGain(); bus.gain.value = 0; bus.connect(master); bus.connect(verb);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(f1, f2, t0, dur, type, vol, dest, atk) {
    var o = ac.createOscillator(), g = ac.createGain(); atk = atk || .008;
    o.type = type; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur * .8);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); if (dest) g.connect(dest); else { g.connect(master); g.connect(verb); } o.start(t0); o.stop(t0 + dur + .05);
  }
  var SW = [[523.25, 659.25, 783.99], [587.33, 739.99, 880], [523.25, 698.46, 880], [493.88, 587.33, 783.99]], SP = [1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093], playing = false;
  function swellNote(f, t0) { var o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.013, t0 + 2.2); g.gain.linearRampToValueAtTime(0, t0 + 6); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 6.1); }
  function startAmb() {
    if (playing || !on || !audio() || ac.state !== "running") return; playing = true;
    var t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(1, t + 1.2);
    var si = 0;
    (function swell() { if (!playing) return; var t = ac.currentTime; SW[si].forEach(function (f, k) { swellNote(f, t + k * .25); }); si = (si + 1) % SW.length; timers.push(setTimeout(swell, 5500 + Math.random() * 2500)); })();
    (function spark() { if (!playing) return; var t = ac.currentTime, i0 = Math.floor(Math.random() * SP.length), run = Math.random() < .5 ? 3 : 1;
      for (var k = 0; k < run; k++) tone(SP[Math.min(i0 + k, SP.length - 1)], 0, t + k * .14, 1.6, "sine", .022, bus);
      timers.push(setTimeout(spark, 1400 + Math.random() * 2600)); })();
  }
  function stopAmb(sec) { if (!ac || !playing) return; playing = false; timers.forEach(clearTimeout); timers = [];
    var t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + (sec || .6)); }
  function wake() { if (!on) return; var a = audio(); if (!a) return; if (a.state === "running") startAmb(); else a.resume().then(startAmb).catch(function () {}); }
  /* Browser erlauben Ton erst nach der ersten Berührung: dann sofort starten */
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { root.addEventListener(ev, wake, { capture: true, passive: true }); });
  wake();
  sndBtn.addEventListener("click", function (e) { e.stopPropagation(); on = !on; try { localStorage.setItem("lwf-sound", on ? "1" : "0"); } catch (x) {} label(); on ? wake() : stopAmb(.4); });
  function warpSnd() { if (!on || !audio()) return; var t = ac.currentTime;
    var len = ac.sampleRate * 2.2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 2.5;
    bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(3800, t + 2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 2.2);
    src.connect(bp).connect(g); g.connect(master); g.connect(verb); src.start(t);
    tone(220, 1100, t, 1.8, "sine", .05, null, .5); tone(1318.5, 0, t + 1, 1.2, "sine", .07, null, .06); tone(1975.5, 0, t + 1.2, 1.2, "sine", .06, null, .08); tone(2637, 0, t + 1.45, 1.4, "sine", .04, null, .1); }

  /* ---------- Abflug ---------- */
  var leaving = false;
  function finish(fast) {
    if (leaving) return; leaving = true;
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    try { history.replaceState(Object.assign({}, history.state || {}, { lwiDone: 1 }), ""); } catch (e) {}
    var done = function () {
      root.classList.add("gone"); document.documentElement.style.overflow = prevOverflow; window.scrollTo(0, 0);
      setTimeout(function () { cancelAnimationFrame(raf); stopAmb(1.5); if (root.parentNode) root.parentNode.removeChild(root); }, 1200);
      try { dispatchEvent(new Event("lwi-done")); } catch (e) {}
    };
    if (fast || calm) { done(); return; }
    root.classList.add("warping"); warpT = performance.now(); warpSnd(); stopAmb(2);
    setTimeout(done, 2500);
  }
  var launch = function () { wake(); finish(false); };
  planet.addEventListener("click", launch);
  sats.forEach(function (btn) { btn.addEventListener("click", launch); });
  var hintBtn = root.querySelector(".lw-hint-btn");
  if (hintBtn) hintBtn.addEventListener("click", launch);
  addEventListener("keydown", function (e) { if (e.key === "Escape") finish(true); });
  setTimeout(function () { try { planet.focus({ preventScroll: true }); } catch (e) {} }, 300);
})();
