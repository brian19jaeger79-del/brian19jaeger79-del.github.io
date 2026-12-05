/* Startbildschirm der Fortbildungsseite: Planet mit kreisenden Lernwelten, Polarlicht, Sphärenklang.
   Klick auf den Planeten -> 16-Bit-Super-Lehrerin & Super-Lehrer (Kaffeetasse & Rotstift, L-Wappen):
   Echtzeit-60-FPS-WebGL-Wellenphysik für wehendes Haar, Capes & Kaffeedampf, sanfter Einflug,
   glitzernde 3D-Drehung ohne Geisterbilder, Schallwellen-Start & geschwungener Abflug mit Leuchtspuren.
   Kommt bei jedem Aufruf – außer man kehrt von einer Unterseite (Einrichtung) zurück.
   Überspringen: Link mit #start oder ?direkt, Taste Esc. */
(function () {
  "use strict";
  var KEY = "lwf-intro-seen";
  var skip = /[?&]direkt\b/.test(location.search) || location.hash.length > 1;
  try { if (/\/lernwelten-fortbildung\/./.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  try { if (history.state && history.state.lwiDone) skip = true; } catch (e) {}
  try { if (/^\/demo(\/|$)/.test(new URL(document.referrer).pathname)) skip = true; } catch (e) {}
  if (skip) return;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Basis-Pfad für lokale Sprite-Grafiken */
  var BASE = "";
  try {
    var cs = document.currentScript && document.currentScript.src;
    if (cs) BASE = cs.replace(/[^/]+(\?.*)?$/, "");
  } catch (e) {}
  var HERO_F_URL = BASE + "hero-f.png?v=3";
  var HERO_M_URL = BASE + "hero-m.png?v=3";

  /* ---------- Aussehen ---------- */
  var css = "" +
    "#lwi{position:fixed;inset:0;z-index:99999;overflow:hidden;color:#fff;font-family:'Nunito Sans',system-ui,'Segoe UI',Arial,sans-serif;" +
    "background:radial-gradient(ellipse 120% 80% at 50% 110%,#3b2c8f 0,transparent 60%),radial-gradient(ellipse 90% 70% at 15% 0%,#1e4d8c 0,transparent 55%),linear-gradient(180deg,#141a48 0%,#25206a 55%,#3a2477 100%);transition:opacity 1.25s ease}" +
    "#lwi.gone{opacity:0;pointer-events:none}" +
    "#lwi canvas.lw-bg{position:absolute;inset:0;width:100%;height:100%}" +
    "#lwi canvas.lw-fx{position:absolute;inset:0;width:100%;height:100%;z-index:20;pointer-events:none}" +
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
    /* Schrift beim Abflug */
    "#lwi .lw-go{position:absolute;inset:0;display:grid;place-items:center;z-index:24;pointer-events:none;opacity:0;transition:opacity 1.05s ease}" +
    "#lwi .lw-go div{font:700 clamp(30px,5.5vw,66px)/1.12 Fraunces,Georgia,serif;font-style:italic;text-align:center;padding:0 20px;text-shadow:0 0 28px #a9e6ff,0 0 65px #b79bff,0 6px 26px rgba(10,12,42,.85);transform:scale(.76);transition:transform 2.4s cubic-bezier(.16,.84,.22,1)}" +
    "#lwi .lw-go small{display:block;font-size:.54em;font-style:italic;color:#ffe69e;opacity:.96;margin-bottom:.12em}#lwi.warping .lw-go{opacity:1}#lwi.warping .lw-go div{transform:scale(1.06)}" +
    /* Ausblenden von Text, Planet & Symbolen beim Start der Helden-Szene */
    "#lwi.heroes .lw-top,#lwi.heroes .lw-hint,#lwi.heroes .lw-ctl,#lwi.heroes .lw-sat,#lwi.warping .lw-top,#lwi.warping .lw-hint,#lwi.warping .lw-ctl,#lwi.warping .lw-sat{opacity:0!important;pointer-events:none;transition:opacity .7s ease}" +
    "#lwi.heroes .lw-stage{transition:transform .9s cubic-bezier(.25,.6,.35,1),opacity .75s ease;transform:scale(.52);opacity:0;pointer-events:none}" +
    /* 16-Bit-Superhelden im großen Vordergrund mit 60-FPS-WebGL-Stoff/Haar-Wellenphysik */
    "#lwi .lw-heroes{position:fixed;inset:0;z-index:18;pointer-events:none;overflow:hidden;perspective:1350px}" +
    "#lwi .lw-hero{--hs:clamp(320px,min(47vw,69vh),570px);position:absolute;left:50%;top:54%;width:var(--hs);height:var(--hs);margin-left:calc(var(--hs)*-.5);margin-top:calc(var(--hs)*-.5);opacity:0;will-change:transform,opacity;transform-style:preserve-3d}" +
    "#lwi .h-aura{position:absolute;inset:9%;border-radius:50%;pointer-events:none;opacity:0;transition:opacity 1s ease;" +
    "background:radial-gradient(circle,rgba(122,226,255,.36) 0%,rgba(255,216,118,.22) 42%,rgba(122,226,255,0) 72%);filter:blur(18px);mix-blend-mode:screen}" +
    "#lwi.heroes .h-aura{opacity:.95}#lwi.fly .h-aura{opacity:.42}" +
    "#lwi .h-stage{position:relative;width:100%;height:100%;will-change:transform;filter:drop-shadow(0 24px 38px rgba(6,8,34,.78)) drop-shadow(0 0 24px rgba(130,225,255,.28))}" +
    "#lwi .h-gl{display:block;width:100%;height:100%;background:transparent}" +
    "@media (max-width:680px){#lwi .lw-stage{top:57%}#lwi .lw-sat span{display:none}#lwi .lw-hint{bottom:12vh}#lwi .lw-hero{--hs:clamp(180px,50vw,285px);top:52%}}" +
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
    '<canvas class="lw-bg"></canvas><div class="lw-aur"><i></i><i></i><i></i></div>' +
    '<div class="lw-top"><div class="lw-kick">— FORTBILDUNG —</div><h1>Lernwelten <em>selbst gestalten</em></h1><span class="lw-date">15. &amp; 18. Dezember · 7./8. Stunde</span></div>' +
    '<div class="lw-stage"><div class="lw-ring back"></div><button class="lw-planet" type="button" aria-label="Planet anklicken: zur Fortbildung reisen">' + PLANET_SVG + '</button><div class="lw-ring front"></div>' +
    SATS.map(function (s) { var ic = s[2] ? '<img src="' + s[2] + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">' : s[0]; return '<button type="button" class="lw-sat" aria-label="' + s[1] + ': zur Fortbildung"><b>' + ic + '</b><span>' + s[1] + '</span></button>'; }).join("") + '</div>' +
    '<div class="lw-heroes" aria-hidden="true">' +
      '<div class="lw-hero left"><div class="h-aura"></div><div class="h-stage"><canvas class="h-gl" width="512" height="512"></canvas></div></div>' +
      '<div class="lw-hero right"><div class="h-aura"></div><div class="h-stage"><canvas class="h-gl" width="512" height="512"></canvas></div></div>' +
    '</div>' +
    '<canvas class="lw-fx"></canvas>' +
    '<div class="lw-hint"><button type="button" class="lw-hint-btn">👆 Planet oder Symbol anklicken – los geht\'s!</button></div>' +
    '<div class="lw-ctl"><button type="button" class="lw-snd" aria-pressed="true">🔊 Klang an</button></div>' +
    '<div class="lw-go"><div><small>Auf, auf und davon …</small>zu neuen Lernwelten!</div></div>';
  document.body.appendChild(root);
  var prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";

  var stage = root.querySelector(".lw-stage"), planet = root.querySelector(".lw-planet"), sats = [].slice.call(root.querySelectorAll(".lw-sat"));
  var heroL = root.querySelector(".lw-hero.left"), heroR = root.querySelector(".lw-hero.right");
  var stgL = heroL.querySelector(".h-stage"), stgR = heroR.querySelector(".h-stage");
  var cvL = heroL.querySelector(".h-gl"), cvR = heroR.querySelector(".h-gl");
  var cv = root.querySelector("canvas.lw-bg"), cx = cv.getContext("2d");
  var cvFx = root.querySelector("canvas.lw-fx"), fx = cvFx.getContext("2d");
  var W, H, dpr, D;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.width = cvFx.width = innerWidth * dpr;
    H = cv.height = cvFx.height = innerHeight * dpr;
    D = Math.max(130, Math.min(innerWidth * .28, innerHeight * .32, 310));
    stage.style.setProperty("--d", D + "px");
  }
  size(); addEventListener("resize", size);

  /* ---------- 60-FPS-WebGL-Stoff-, Haar- & Kaffeedampf-Wellenphysik (mit 2D-Fallback) ---------- */
  var VS = "attribute vec2 aP; varying vec2 vU; void main(){ vU = vec2(aP.x*.5+.5, .5-aP.y*.5); gl_Position = vec4(aP, 0., 1.); }";
  var FS = [
    "precision mediump float;",
    "uniform sampler2D uTex;",
    "uniform float uTime, uFrame, uHero, uWind, uSpeed, uFlash;",
    "varying vec2 vU;",
    "float box(vec2 p, vec2 a, vec2 b, float fe){",
    "  return smoothstep(a.x-fe,a.x+fe,p.x)*smoothstep(b.x+fe,b.x-fe,p.x)*smoothstep(a.y-fe,a.y+fe,p.y)*smoothstep(b.y+fe,b.y-fe,p.y);",
    "}",
    "void main(){",
    "  vec2 uv = vU;",
    "  float wCloth = 0.0, wHair = 0.0, wSteam = 0.0, dir = 1.0;",
    "  if (uHero < 0.5) {",
    "    if (uFrame < 1.5) {",
    "      float mug = 1.0 - smoothstep(0.055, 0.095, length(uv - vec2(0.555, 0.178)));",
    "      float rHair = smoothstep(0.39, 0.52, uv.x) * box(uv, vec2(0.38, 0.07), vec2(0.74, 0.29), 0.03) * (1.0 - mug);",
    "      float lHair = box(uv, vec2(0.14, 0.13), vec2(0.26, 0.28), 0.025) * 0.42;",
    "      wHair = clamp(rHair + lHair, 0.0, 1.0);",
    "      wCloth = smoothstep(0.42, 0.86, uv.x) * box(uv, vec2(0.41, 0.23), vec2(0.99, 0.74), 0.035) * (1.0 - mug);",
    "      wSteam = box(uv, vec2(0.50, 0.01), vec2(0.62, 0.125), 0.02);",
    "      dir = 1.0;",
    "    } else if (uFrame < 2.5) {",
    "      wHair = smoothstep(0.36, 0.52, uv.x) * box(uv, vec2(0.35, 0.08), vec2(0.65, 0.35), 0.03);",
    "      wCloth = smoothstep(0.41, 0.85, uv.x) * box(uv, vec2(0.40, 0.23), vec2(0.95, 0.70), 0.035);",
    "      wSteam = box(uv, vec2(0.09, 0.10), vec2(0.20, 0.21), 0.02);",
    "      dir = 1.0;",
    "    } else {",
    "      wCloth = smoothstep(0.55, 0.12, uv.x) * box(uv, vec2(0.03, 0.25), vec2(0.58, 0.57), 0.035);",
    "      wHair = smoothstep(0.64, 0.44, uv.x) * box(uv, vec2(0.42, 0.10), vec2(0.67, 0.35), 0.03);",
    "      wSteam = box(uv, vec2(0.34, 0.06), vec2(0.44, 0.17), 0.02);",
    "      dir = -1.0;",
    "    }",
    "  } else {",
    "    if (uFrame < 1.5) {",
    "      float pen = box(uv, vec2(0.47, 0.04), vec2(0.75, 0.295), 0.025);",
    "      wHair = box(uv, vec2(0.32, 0.02), vec2(0.47, 0.115), 0.02) * 0.48;",
    "      wCloth = smoothstep(0.44, 0.88, uv.x) * box(uv, vec2(0.43, 0.23), vec2(0.99, 0.78), 0.035) * (1.0 - pen);",
    "      dir = 1.0;",
    "    } else if (uFrame < 2.5) {",
    "      wCloth = smoothstep(0.52, 0.08, uv.x) * box(uv, vec2(0.01, 0.20), vec2(0.54, 0.73), 0.035);",
    "      dir = -1.0;",
    "    } else {",
    "      wCloth = smoothstep(0.45, 0.88, uv.x) * box(uv, vec2(0.44, 0.22), vec2(0.99, 0.57), 0.035);",
    "      dir = 1.0;",
    "    }",
    "  }",
    "  float t = uTime * uSpeed;",
    "  float phC = dir * uv.x * 15.5 - t * 1.0 + uv.y * 3.8;",
    "  float phH = dir * uv.x * 21.0 - t * 1.18 + uv.y * 5.2;",
    "  float wvC = sin(phC) * 0.68 + sin(phC * 1.85 + 1.1) * 0.32;",
    "  float wvH = sin(phH) * 0.65 + sin(phH * 1.7 + 0.7) * 0.35;",
    "  vec2 disp = vec2(cos(phC * 0.9) * 0.0075, wvC * 0.0165) * wCloth * uWind;",
    "  disp += vec2(cos(phH) * 0.006, wvH * 0.0135) * wHair * uWind;",
    "  disp += vec2(sin(uv.y * 32.0 - uTime * 5.5) * 0.0085, 0.0) * wSteam;",
    "  vec2 s = clamp(uv + disp, 0.003, 0.997);",
    "  vec4 col = texture2D(uTex, vec2((uFrame + s.x) * 0.25, s.y));",
    "  float sheen = max(0.0, cos(phC)) * wCloth * 0.105 + max(0.0, cos(phH)) * wHair * 0.085;",
    "  float diag = fract(uTime * 0.36 + uHero * 0.45) * 2.6 - 0.8;",
    "  float glint = exp(-pow((uv.x + uv.y * 0.7 - diag) * 9.5, 2.0)) * 0.14;",
    "  col.rgb += (vec3(1.0, 0.94, 0.82) * (sheen + glint) + vec3(1.0, 0.95, 0.78) * uFlash) * col.a;",
    "  gl_FragColor = col;",
    "}"
  ].join("\n");

  function createHeroRenderer(canvas, imgUrl, heroId) {
    var r = { ready: false, gl: null, ctx2d: null, img: new Image(), frame: 1, wind: 1, speed: 5.2, flash: 0 };
    var gl = null;
    try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true }); } catch (e) {}
    if (gl) {
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
      var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
      if (vs && fs) {
        var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
          var loc = gl.getAttribLocation(prog, "aP"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          r.gl = gl; r.prog = prog;
          r.uTime = gl.getUniformLocation(prog, "uTime");
          r.uFrame = gl.getUniformLocation(prog, "uFrame");
          r.uHero = gl.getUniformLocation(prog, "uHero");
          r.uWind = gl.getUniformLocation(prog, "uWind");
          r.uSpeed = gl.getUniformLocation(prog, "uSpeed");
          r.uFlash = gl.getUniformLocation(prog, "uFlash");
          gl.uniform1f(r.uHero, heroId);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
        }
      }
    }
    if (!r.gl) r.ctx2d = canvas.getContext("2d");

    r.img.decoding = "async";
    r.img.onload = function () {
      if (r.gl) {
        try {
          var g = r.gl, tex = g.createTexture();
          g.bindTexture(g.TEXTURE_2D, tex);
          g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, r.img);
          r.ready = true;
        } catch (e) { r.gl = null; r.ctx2d = canvas.getContext("2d"); r.ready = true; }
      } else { r.ready = true; }
    };
    r.img.src = imgUrl;

    r.draw = function (sec) {
      if (!r.ready) return;
      if (r.gl) {
        var g = r.gl;
        g.clear(g.COLOR_BUFFER_BIT);
        g.uniform1f(r.uTime, sec);
        g.uniform1f(r.uFrame, r.frame);
        g.uniform1f(r.uWind, r.wind);
        g.uniform1f(r.uSpeed, r.speed);
        g.uniform1f(r.uFlash, r.flash);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      } else if (r.ctx2d) {
        var c = r.ctx2d, fw = r.img.width / 4, fh = r.img.height;
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.drawImage(r.img, r.frame * fw, 0, fw, fh, 0, 0, canvas.width, canvas.height);
      }
    };
    return r;
  }

  var renL = createHeroRenderer(cvL, HERO_F_URL, 0);
  var renR = createHeroRenderer(cvR, HERO_M_URL, 1);

  /* ---------- Sanfte Easing- & Kurven-Helfer ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smoothstep(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
  function easeOutCubic(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); }
  function easeOutQuint(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 5); }
  function easeInQuad(x) { x = clamp01(x); return x * x; }
  function easeInOutSine(x) { x = clamp01(x); return -(Math.cos(Math.PI * x) - 1) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function quadBezier(p0, p1, p2, t) { var u = 1 - t; return u * u * p0 + 2 * u * t * p1 + t * t * p2; }

  /* ---------- Effekte: Sternenstaub, kosmischer Wind, Dreh-Spiralen, Schallwellen & Flugspuren ---------- */
  var dust = [], trailL = [], trailR = [], windLines = [], rings = [], swirls = [];
  function spawnDust(nx, ny, count, boost) {
    for (var k = 0; k < count; k++) {
      var ang = Math.random() * 6.283;
      var spd = (boost ? 1.5 : .35) + Math.random() * (boost ? 2.8 : .95);
      dust.push({
        x: nx * W + (Math.random() - .5) * (boost ? 44 : 95) * dpr,
        y: ny * H + (Math.random() - .5) * (boost ? 44 : 115) * dpr,
        vx: Math.cos(ang) * spd * dpr,
        vy: Math.sin(ang) * spd * dpr + (boost ? 1.0 * dpr : -.5 * dpr),
        sz: (boost ? 3.2 + Math.random() * 4.2 : 2.2 + Math.random() * 3.0) * dpr,
        life: 0,
        max: boost ? 28 + Math.random() * 22 : 40 + Math.random() * 28,
        c: Math.random() < .48 ? "255,230,145" : (Math.random() < .5 ? "125,238,255" : "255,255,255")
      });
    }
  }
  function spawnWind() {
    windLines.push({
      x: -140 * dpr,
      y: (.16 + Math.random() * .68) * H,
      len: (90 + Math.random() * 140) * dpr,
      vx: (11 + Math.random() * 8) * dpr,
      amp: (6 + Math.random() * 10) * dpr,
      ph: Math.random() * 6.28,
      a: .12 + Math.random() * .16
    });
  }
  function spawnRing(nx, ny) {
    rings.push({ x: nx * W, y: ny * H, r: 22 * dpr, maxR: 230 * dpr, life: 0, max: 32 });
  }
  function spawnSwirl(nx, ny, dir) {
    swirls.push({ x: nx * W, y: ny * H, dir: dir, life: 0, max: 34 });
  }
  function drawRibbon(pts) {
    if (pts.length < 2) return;
    cx.save(); cx.lineCap = "round"; cx.lineJoin = "round";
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], frac = i / pts.length, alpha = frac * frac * b.a;
      if (alpha <= .01) continue;
      cx.strokeStyle = "rgba(115,230,255," + (alpha * .45).toFixed(3) + ")";
      cx.lineWidth = Math.max(1.5, b.w * frac * 1.95) * dpr;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
      cx.strokeStyle = "rgba(255,244,195," + (alpha * .8).toFixed(3) + ")";
      cx.lineWidth = Math.max(1, b.w * frac * .72) * dpr;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    }
    cx.restore();
  }

  /* ---------- Helden-Choreografie (100 % flüssig, ZERO Geisterbilder!) ---------- */
  var heroStart = 0, lastDustT = 0, lastWindT = 0, didSwirl = false, didBoom = false;
  function updateHeroes(now) {
    if (!heroStart) return;
    var el = now - heroStart;
    var sec = el / 1000;
    var mob = innerWidth <= 680;
    var spread = Math.min(innerWidth * (mob ? .25 : .225), mob ? 125 : 295);
    var baseY = innerHeight * (mob ? .02 : .01);

    /* Zeitachse (~8,5 s – ultra-ruhig, flüssig, kinoreif):
       0 – 1750 ms    : Federweicher bogenförmiger Einflug (easeOutQuint), Haare & Capes wehen live im Fahrtwind
       1750 – 3750 ms : Großer Vordergrund-Moment (~2,0 s) – echte 60-FPS-Wellen in Haar, Cape & Kaffeedampf + sanftes Schweben
       3750 – 4500 ms : Knackig-sanfte 3D-Drehung mit goldener Wind-Spirale (Front -> 3/4-Rückansicht, KEIN Doppelbild!)
       4500 – 5400 ms : Souveräner Blick über die Schulter (~0,90 s) mit 60-FPS-wehendem Haar & Cape
       5400 – 5850 ms : Kurzer Anlauf-Schwung + goldener Schallwellen-Ring -> Abflugpose (Frame 3)
       5850 – 8150 ms : Geschwungener Bézier-Abflug mit realistischer 3D-Tiefen-Perspektive & glühenden Lichtspuren */

    var hoverWeight = smoothstep(el / 1500) * (1 - smoothstep((el - 5450) / 550));
    var hoverYL = (Math.sin(el * .0022) * 10 + Math.sin(el * .0039 + .8) * 2.5) * hoverWeight;
    var hoverYR = (Math.sin(el * .0022 + 1.05) * 10 + Math.sin(el * .0039 + 1.9) * 2.5) * hoverWeight;
    var breezeSway = Math.sin(el * .0020) * 1.4 * hoverWeight;

    var lx, ly, lsc, lrot, lry, lOp;
    var rx, ry, rsc, rrot, rry, rOp;
    var frame = 1, windAmp = 1.0, windSpd = 5.4, flash = 0;

    if (el < 1750) {
      /* Phase 1: Federweicher bogenförmiger Einflug */
      var p1 = clamp01(el / 1750);
      var e1 = easeOutQuint(p1);
      var e1y = easeOutCubic(p1);
      var arcIn = Math.sin(p1 * Math.PI) * (mob ? 24 : 46);
      var offX = innerWidth * .74;
      var offY = innerHeight * .20;
      lx = lerp(-offX, -spread, e1);
      rx = lerp(offX, spread, e1);
      ly = lerp(offY, baseY, e1y) - arcIn + hoverYL;
      ry = lerp(offY, baseY, e1y) - arcIn + hoverYR;
      lsc = rsc = lerp(.65, 1.0, e1);
      lrot = lerp(-10, 0, e1) + breezeSway;
      rrot = lerp(10, 0, e1) - breezeSway;
      lry = lerp(-18, 0, e1);
      rry = lerp(18, 0, e1);
      lOp = rOp = easeInOutSine(clamp01(el / 520));
      frame = 1;
      windAmp = lerp(1.45, 1.05, e1);
      windSpd = lerp(8.2, 5.4, e1);
    } else if (el < 3750) {
      /* Phase 2: Vordergrund-Heldenmoment – sanftes Schweben, lebendiger Wind */
      var t2 = (el - 1750) / 1000;
      lx = -spread + Math.sin(t2 * 1.2) * 5.5;
      rx = spread - Math.sin(t2 * 1.2 + .65) * 5.5;
      ly = baseY + hoverYL;
      ry = baseY + hoverYR;
      lsc = 1.0 + Math.sin(t2 * 2.0) * .014;
      rsc = 1.0 + Math.sin(t2 * 2.0 + .9) * .014;
      lrot = breezeSway;
      rrot = -breezeSway;
      lry = Math.sin(t2 * 1.3) * 4.5;
      rry = -Math.sin(t2 * 1.3 + .5) * 4.5;
      lOp = rOp = 1;
      frame = 1;
      /* Natürliche sanfte Windböen über die 60-FPS-Wellenamplitude */
      windAmp = .95 + .38 * Math.sin(t2 * 2.4);
      windSpd = 5.4 + 1.1 * Math.sin(t2 * 1.9);
      if (now - lastDustT > 165) {
        lastDustT = now;
        spawnDust(.5 + lx / innerWidth, .53 + ly / innerHeight, 1, false);
        spawnDust(.5 + rx / innerWidth, .53 + ry / innerHeight, 1, false);
      }
      if (now - lastWindT > 420) { lastWindT = now; spawnWind(); }
    } else if (el < 4500) {
      /* Phase 3a: Saubere 3D-Drehung mit goldener Wind-Spirale (Front -> 3/4-Rückansicht, 0 % Geisterbilder!) */
      var p3 = clamp01((el - 3750) / 750);
      var drift3 = easeInOutSine(p3);
      lx = lerp(-spread, -spread * .89, drift3);
      rx = lerp(spread, spread * .89, drift3);
      ly = lerp(baseY, baseY - 14, drift3) + hoverYL;
      ry = lerp(baseY, baseY - 14, drift3) + hoverYR;
      lOp = rOp = 1;
      if (!didSwirl && p3 > .18) {
        didSwirl = true;
        spawnSwirl(.5 + lx / innerWidth, .53 + ly / innerHeight, 1);
        spawnSwirl(.5 + rx / innerWidth, .53 + ry / innerHeight, -1);
      }
      if (p3 < .47) {
        /* Sanft auf 85° Kante eindrehen (noch reines Frame 1!) */
        var u = easeInQuad(p3 / .47);
        frame = 1;
        lry = lerp(0, 85, u);
        rry = lerp(0, -85, u);
        lsc = rsc = lerp(1.0, 1.03, u);
        lrot = lerp(breezeSway, 4, u);
        rrot = lerp(-breezeSway, -4, u);
        flash = Math.pow(u, 3) * .55;
      } else {
        /* Exakt auf der Kante sauber auf Frame 2 wechseln & weich aufdrehen! */
        var v = easeOutCubic((p3 - .47) / .53);
        frame = 2;
        lry = lerp(-85, 0, v);
        rry = lerp(85, 0, v);
        lsc = rsc = lerp(1.03, 1.02, v);
        lrot = lerp(4, 2.5, v);
        rrot = lerp(-4, -2.5, v);
        flash = Math.pow(1 - v, 2.5) * .55;
      }
      windAmp = 1.35; windSpd = 7.4;
    } else if (el < 5400) {
      /* Phase 3b: Ruhiger Blick über die Schulter (~0,90 s) mit 60-FPS-wehendem Haar & Cape */
      var w = easeInOutSine((el - 4500) / 900);
      lx = lerp(-spread * .89, -spread * .83, w);
      rx = lerp(spread * .89, spread * .83, w);
      ly = lerp(baseY - 14, baseY - 22, w) + hoverYL;
      ry = lerp(baseY - 14, baseY - 22, w) + hoverYR;
      lsc = rsc = 1.02 + Math.sin(w * Math.PI) * .018;
      lrot = lerp(2.5, 4.8, w);
      rrot = lerp(-2.5, -4.8, w);
      lry = lerp(0, -6, w);
      rry = lerp(0, 6, w);
      lOp = rOp = 1;
      frame = 2;
      windAmp = 1.1 + .25 * Math.sin(w * 6.28);
      windSpd = 6.2;
      if (now - lastDustT > 130) {
        lastDustT = now;
        spawnDust(.5 + lx / innerWidth, .55 + ly / innerHeight, 1, false);
        spawnDust(.5 + rx / innerWidth, .55 + ry / innerHeight, 1, false);
      }
    } else if (el < 5850) {
      /* Phase 3c: Kurzer Anlauf-Schwung (Anticipation) -> goldener Schallwellen-Ring + Frame 3 (Flugpose)! */
      var pL = clamp01((el - 5400) / 450);
      lx = -spread * .83;
      rx = spread * .83;
      lOp = rOp = 1;
      if (pL < .52) {
        /* Sanftes Absenken zum Abstoß */
        var a = easeInOutSine(pL / .52);
        frame = 2;
        ly = lerp(baseY - 22, baseY - 4, a) + hoverYL;
        ry = lerp(baseY - 22, baseY - 4, a) + hoverYR;
        lsc = rsc = lerp(1.02, .96, a);
        lrot = lerp(4.8, 1.5, a);
        rrot = lerp(-4.8, -1.5, a);
        lry = lerp(-6, 18, a);
        rry = lerp(6, -18, a);
        windAmp = 1.25; windSpd = 7.0;
        flash = Math.pow(a, 3) * .32;
      } else {
        /* Dynamischer Abstoß in Frame 3 + Schallwellen-Ring! */
        var b = easeOutCubic((pL - .52) / .48);
        if (!didBoom) {
          didBoom = true;
          spawnRing(.5 + lx / innerWidth, .54 + (baseY - 10) / innerHeight);
          spawnRing(.5 + rx / innerWidth, .54 + (baseY - 10) / innerHeight);
          spawnDust(.5 + lx / innerWidth, .56 + (baseY - 10) / innerHeight, 14, true);
          spawnDust(.5 + rx / innerWidth, .56 + (baseY - 10) / innerHeight, 14, true);
        }
        frame = 3;
        ly = lerp(baseY - 4, baseY - 30, b);
        ry = lerp(baseY - 4, baseY - 30, b);
        lsc = rsc = lerp(.98, 1.08, b);
        lrot = lerp(5, 10, b);
        rrot = lerp(-5, -10, b);
        lry = lerp(22, 0, b);
        rry = lerp(-22, 0, b);
        windAmp = 1.65; windSpd = 10.5;
        flash = Math.pow(1 - b, 2) * .45;
      }
    } else {
      /* Phase 4 (5850 – 8150 ms): Geschwungener Bézier-Abflug mit optischer Tiefen-Perspektive & Lichtspuren */
      var p4 = clamp01((el - 5850) / 2300);
      var prog = p4 * p4 * (1.38 - .38 * p4);
      var startX = spread * .83;
      var startY = baseY - 30;
      var ctrlX = spread * .64;
      var ctrlY = -innerHeight * (mob ? .21 : .27);
      var endX = innerWidth * .008;
      var endY = -innerHeight * .05;

      lx = quadBezier(-startX, -ctrlX, -endX, prog);
      rx = quadBezier(startX, ctrlX, endX, prog);
      ly = quadBezier(startY, ctrlY, endY, prog);
      ry = ly;

      var zDepth = Math.pow(p4, 1.55) * 26;
      lsc = rsc = 1.08 / (1 + zDepth);
      lrot = lerp(10, 22, easeInOutSine(p4));
      rrot = lerp(-10, -22, easeInOutSine(p4));
      lry = Math.sin(p4 * Math.PI) * 14;
      rry = -Math.sin(p4 * Math.PI) * 14;
      lOp = rOp = p4 < .76 ? 1 : clamp01(1 - smoothstep((p4 - .76) / .24));
      frame = 3;
      windAmp = 1.7; windSpd = 11.5;

      if (p4 < .92) {
        var bootDx = 54 * lsc, bootDy = 66 * lsc;
        trailL.push({ x: (.5 * innerWidth + lx - bootDx) * dpr, y: (.54 * innerHeight + ly + bootDy) * dpr, w: 18 * lsc, a: lOp });
        trailR.push({ x: (.5 * innerWidth + rx + bootDx) * dpr, y: (.54 * innerHeight + ry + bootDy) * dpr, w: 18 * lsc, a: rOp });
        if (trailL.length > 22) trailL.shift();
        if (trailR.length > 22) trailR.shift();
        if (now - lastDustT > 36) {
          lastDustT = now;
          spawnDust(.5 + (lx - bootDx) / innerWidth, .54 + (ly + bootDy) / innerHeight, 2, true);
          spawnDust(.5 + (rx + bootDx) / innerWidth, .54 + (ry + bootDy) / innerHeight, 2, true);
        }
      } else {
        if (trailL.length) trailL.shift();
        if (trailR.length) trailR.shift();
      }
    }

    renL.frame = renR.frame = frame;
    renL.wind = windAmp; renR.wind = windAmp;
    renL.speed = windSpd; renR.speed = windSpd;
    renL.flash = renR.flash = flash;
    renL.draw(sec);
    renR.draw(sec + .35);

    heroL.style.opacity = lOp.toFixed(3);
    heroR.style.opacity = rOp.toFixed(3);
    heroL.style.transform = "translate3d(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px,0) scale(" + lsc.toFixed(4) + ") rotate(" + lrot.toFixed(2) + "deg)";
    heroR.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0) scale(" + rsc.toFixed(4) + ") rotate(" + rrot.toFixed(2) + "deg)";
    stgL.style.transform = "rotateY(" + lry.toFixed(2) + "deg)";
    stgR.style.transform = "rotateY(" + rry.toFixed(2) + "deg)";
  }

  /* ---------- Sterne, Warp, Vordergrund-FX (Wind, Dreh-Spiralen, Schallwellen) ---------- */
  var stars = []; for (var i = 0; i < 260; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + .3, p: Math.random() * 6.3, s: Math.random() * .8 + .3 });
  var shoot = null, warpT = 0, streaks = [];
  function drawSky(t) {
    cx.clearRect(0, 0, W, H);
    fx.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) { var s = stars[i], a = .35 + .65 * Math.abs(Math.sin(t / 1000 * s.s + s.p));
      cx.fillStyle = "rgba(235,240,255," + a + ")"; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r * dpr, 0, 7); cx.fill(); }
    if (!shoot && !heroStart && Math.random() < .004) shoot = { x: Math.random() * W * .7, y: Math.random() * H * .35, l: 0 };
    if (shoot) { shoot.l += 1; var len = 120 * dpr, px = shoot.x + shoot.l * 9 * dpr, py = shoot.y + shoot.l * 4 * dpr;
      var g = cx.createLinearGradient(px, py, px - len, py - len * .45); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      cx.strokeStyle = g; cx.lineWidth = 2 * dpr; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px - len, py - len * .45); cx.stroke(); if (shoot.l > 50) shoot = null; }
    if (warpT) { var p = Math.min(1, (t - warpT) / 2600), sp = p * p, ccx = W / 2, ccy = H * .48, R = Math.hypot(W, H);
      if (!streaks.length) for (var k = 0; k < 260; k++) streaks.push({ a: Math.random() * 6.3, d: Math.random() * R * .4 + 10, v: Math.random() * .85 + .4, c: Math.random() < .35 ? "255,227,160" : "205,235,255" });
      cx.fillStyle = "rgba(18,22,66," + (.14 + sp * .44) + ")"; cx.fillRect(0, 0, W, H);
      streaks.forEach(function (s) { var d0 = s.d; s.d += (2.5 + sp * 102) * s.v * dpr; if (s.d > R) s.d = Math.random() * 40 + 5;
        cx.strokeStyle = "rgba(" + s.c + "," + (.25 + sp * .68) + ")"; cx.lineWidth = (1.0 + sp * 2.4) * dpr; cx.beginPath();
        cx.moveTo(ccx + Math.cos(s.a) * d0, ccy + Math.sin(s.a) * d0); cx.lineTo(ccx + Math.cos(s.a) * s.d, ccy + Math.sin(s.a) * s.d); cx.stroke(); }); }

    /* Sanfte kosmische Wind-Schlieren hinter den Helden */
    for (var wi = windLines.length - 1; wi >= 0; wi--) {
      var wl = windLines[wi]; wl.x += wl.vx;
      if (wl.x - wl.len > W) { windLines.splice(wi, 1); continue; }
      var wg = cx.createLinearGradient(wl.x - wl.len, wl.y, wl.x, wl.y);
      wg.addColorStop(0, "rgba(180,238,255,0)");
      wg.addColorStop(.55, "rgba(180,238,255," + wl.a + ")");
      wg.addColorStop(1, "rgba(255,244,200,0)");
      cx.strokeStyle = wg; cx.lineWidth = 2 * dpr; cx.lineCap = "round";
      cx.beginPath();
      for (var s = 0; s <= 12; s++) {
        var fx0 = wl.x - wl.len + (wl.len * s / 12);
        var fy0 = wl.y + Math.sin(s * .6 + wl.ph + t * .005) * wl.amp;
        if (s === 0) cx.moveTo(fx0, fy0); else cx.lineTo(fx0, fy0);
      }
      cx.stroke();
    }

    /* Glühende Flug-Leuchtspuren */
    if (trailL.length > 1) drawRibbon(trailL);
    if (trailR.length > 1) drawRibbon(trailR);

    /* 16-Bit-Pixel-Glitzer */
    for (var j = dust.length - 1; j >= 0; j--) {
      var q = dust[j]; q.life++; q.x += q.vx; q.y += q.vy; q.vx *= .97; q.vy *= .97;
      if (q.life >= q.max) { dust.splice(j, 1); continue; }
      var al = Math.sin((q.life / q.max) * Math.PI);
      cx.fillStyle = "rgba(" + q.c + "," + (al * .92).toFixed(3) + ")";
      var sz = q.sz * (1 - q.life / q.max * .35);
      cx.fillRect(Math.round(q.x - sz / 2), Math.round(q.y - sz / 2), Math.ceil(sz), Math.ceil(sz));
    }

    /* Goldene Wind-Spiralen beim Umdrehen (auf Vordergrund-Canvas lw-fx) */
    for (var si = swirls.length - 1; si >= 0; si--) {
      var sw = swirls[si]; sw.life++;
      if (sw.life >= sw.max) { swirls.splice(si, 1); continue; }
      var sp0 = sw.life / sw.max, sa = Math.sin(sp0 * Math.PI);
      fx.save(); fx.translate(sw.x, sw.y); fx.lineCap = "round";
      for (var k = 0; k < 3; k++) {
        var rX = (78 + k * 28) * dpr * (.7 + sp0 * .5);
        var rY = (24 + k * 10) * dpr;
        var yOff = (-65 + k * 65) * dpr;
        var a0 = sw.dir * (sp0 * 5.2 + k * 1.4);
        fx.strokeStyle = k === 1 ? "rgba(255,232,152," + (sa * .72).toFixed(3) + ")" : "rgba(130,232,255," + (sa * .55).toFixed(3) + ")";
        fx.lineWidth = (4.5 - k * .8) * dpr;
        fx.beginPath();
        fx.ellipse(0, yOff, rX, rY, sw.dir * -.16, a0, a0 + 2.3);
        fx.stroke();
      }
      fx.restore();
    }

    /* Gold-Cyan-Schallwellen-Ringe beim Abstoß (auf Vordergrund-Canvas lw-fx) */
    for (var ri = rings.length - 1; ri >= 0; ri--) {
      var rg = rings[ri]; rg.life++;
      if (rg.life >= rg.max) { rings.splice(ri, 1); continue; }
      var rp = rg.life / rg.max, re = easeOutCubic(rp), rad = lerp(rg.r, rg.maxR, re), ra = (1 - rp) * (1 - rp);
      fx.save();
      fx.strokeStyle = "rgba(130,236,255," + (ra * .75).toFixed(3) + ")";
      fx.lineWidth = (6 * (1 - rp) + 1.5) * dpr;
      fx.beginPath(); fx.ellipse(rg.x, rg.y, rad, rad * .62, 0, 0, 6.283); fx.stroke();
      fx.strokeStyle = "rgba(255,235,160," + (ra * .85).toFixed(3) + ")";
      fx.lineWidth = (3 * (1 - rp) + 1) * dpr;
      fx.beginPath(); fx.ellipse(rg.x, rg.y, rad * .82, rad * .5, 0, 0, 6.283); fx.stroke();
      fx.restore();
    }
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
  function loop(t) { drawSky(t); if (!heroStart) drawSats(calm ? 0 : t); else updateHeroes(t); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);

  /* ---------- Sphärenklang & 16-Bit-Heldenfanfare (Web Audio) ---------- */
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
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { root.addEventListener(ev, wake, { capture: true, passive: true }); });
  wake();
  sndBtn.addEventListener("click", function (e) { e.stopPropagation(); on = !on; try { localStorage.setItem("lwf-sound", on ? "1" : "0"); } catch (x) {} label(); on ? wake() : stopAmb(.4); });
  function heroFanfare() { if (!on || !audio()) return; var t = ac.currentTime;
    [[392, .12, .38, .052], [523.25, .36, .42, .065], [659.25, .62, .44, .065], [783.99, .90, .70, .07], [1046.5, 1.22, 1.3, .06]].forEach(function (n) {
      tone(n[0], 0, t + n[1], n[2], "triangle", n[3], null, .045);
      tone(n[0] * .5, 0, t + n[1], n[2], "sine", n[3] * .55, null, .045);
    });
  }
  function turnWhoosh() { if (!on || !audio()) return; var t = ac.currentTime;
    tone(523.25, 880, t, .48, "triangle", .038, null, .06);
    tone(783.99, 1174.66, t + .12, .56, "sine", .034, null, .06);
  }
  function warpSnd() { if (!on || !audio()) return; var t = ac.currentTime;
    var len = ac.sampleRate * 2.8, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; bp.type = "bandpass"; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(4000, t + 2.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 2.75);
    src.connect(bp).connect(g); g.connect(master); g.connect(verb); src.start(t);
    tone(196, 1180, t, 2.3, "sine", .048, null, .55); tone(1318.5, 0, t + 1.2, 1.4, "sine", .06, null, .08); tone(1975.5, 0, t + 1.45, 1.4, "sine", .05, null, .1); tone(2637, 0, t + 1.72, 1.6, "sine", .038, null, .12); }

  /* ---------- Abflug ---------- */
  var leaving = false, seqTimers = [];
  function finish(fast) {
    if (leaving && !fast) return;
    leaving = true;
    seqTimers.forEach(clearTimeout); seqTimers = [];
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    try { history.replaceState(Object.assign({}, history.state || {}, { lwiDone: 1 }), ""); } catch (e) {}
    var done = function () {
      root.classList.add("gone"); document.documentElement.style.overflow = prevOverflow; window.scrollTo(0, 0);
      setTimeout(function () { cancelAnimationFrame(raf); stopAmb(1.5); if (root.parentNode) root.parentNode.removeChild(root); }, 1350);
      try { dispatchEvent(new Event("lwi-done")); } catch (e) {}
    };
    if (fast || calm) { done(); return; }
    stopAmb(1.4);
    root.classList.add("heroes");
    heroStart = performance.now();
    heroFanfare();
    seqTimers.push(setTimeout(function () { turnWhoosh(); }, 3780));
    seqTimers.push(setTimeout(function () { root.classList.add("fly"); warpT = performance.now(); warpSnd(); }, 5620));
    seqTimers.push(setTimeout(function () { root.classList.add("warping"); }, 6400));
    seqTimers.push(setTimeout(done, 8650));
  }
  var launch = function () { wake(); finish(false); };
  planet.addEventListener("click", launch);
  sats.forEach(function (btn) { btn.addEventListener("click", launch); });
  var hintBtn = root.querySelector(".lw-hint-btn");
  if (hintBtn) hintBtn.addEventListener("click", launch);
  addEventListener("keydown", function (e) { if (e.key === "Escape") finish(true); });
  setTimeout(function () { try { planet.focus({ preventScroll: true }); } catch (e) {} }, 300);
})();
