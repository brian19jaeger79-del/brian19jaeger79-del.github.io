/* Lebendiger Banner „Lernwelten selbst gestalten“:
   Buchstaben schweben, „selbst gestalten“ wird von einem Stift geschrieben, Bausteine und Funken steigen auf,
   die Lernwelten fliegen herein, der Termin glänzt, ein Pfeil zeigt zum ersten Schritt.
   Startet nach dem Intro (Event „lwi-done“) bzw. sofort, wenn kein Intro läuft. */
(function () {
  "use strict";
  var banner = document.querySelector(".banner"); if (!banner) return;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = "" +
    ".banner{position:relative;overflow:hidden;isolation:isolate}" +
    ".banner .ba-fx{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    ".banner .ba-glow{position:absolute;width:60%;height:140%;left:20%;top:-20%;background:radial-gradient(closest-side,#ffd77a2e,transparent 70%);animation:baGlow 7s ease-in-out infinite alternate}" +
    "@keyframes baGlow{0%{transform:translateX(-18%) scale(.9)}100%{transform:translateX(18%) scale(1.1)}}" +
    ".banner .ba-p{position:absolute;bottom:-30px;display:block;border-radius:6px;opacity:0;animation:baRise linear infinite}" +
    "@keyframes baRise{0%{transform:translateY(0) rotate(0);opacity:0}12%{opacity:.75}85%{opacity:.5}100%{transform:translateY(-320px) rotate(220deg);opacity:0}}" +
    ".banner h1 .ba-l{display:inline-block;animation:baWave 3.6s ease-in-out infinite;animation-delay:calc(var(--i)*.09s)}" +
    "@keyframes baWave{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}" +
    ".banner h1 em{position:relative;background-size:220% 100%!important;animation:baShine 6s linear infinite}" +
    "@keyframes baShine{0%{background-position:0% 50%}100%{background-position:220% 50%}}" +
    ".banner h1 em .ba-w{opacity:0;transition:opacity .12s}.banner h1 em .ba-w.on{opacity:1}" +
    ".banner .ba-pen{position:absolute;z-index:5;transform:translate(-30%,-75%) rotate(-10deg);transition:left .09s linear,opacity .4s;pointer-events:none;-webkit-text-fill-color:initial;filter:drop-shadow(0 4px 6px #0006)}" +
    ".banner .feat .f{opacity:0;transform:translateX(var(--dx,-40px)) scale(.9)}" +
    ".banner .feat.r .f{--dx:40px}" +
    ".banner.ba-go .feat .f{animation:baIn .7s cubic-bezier(.2,1.4,.4,1) forwards,baBob 4.5s ease-in-out infinite;animation-delay:calc(var(--k)*.15s + .2s),calc(var(--k)*.4s + 1.2s)}" +
    "@keyframes baIn{to{opacity:1;transform:none}}" +
    "@keyframes baBob{0%,100%{translate:0 0}50%{translate:0 -4px}}" +
    ".banner .feat .f i{display:inline-grid;transition:transform .3s}" +
    ".banner .feat .f.wig i{animation:baWig .7s ease-in-out}" +
    "@keyframes baWig{0%,100%{transform:rotate(0)}25%{transform:rotate(-14deg) scale(1.12)}50%{transform:rotate(10deg) scale(1.12)}75%{transform:rotate(-6deg)}}" +
    ".banner .when span{position:relative;overflow:hidden}" +
    ".banner .when span::after{content:'';position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,#ffffffaa,transparent);animation:baSweep 5s ease-in-out infinite}" +
    ".banner .when span+span::after{animation-delay:.25s}" +
    "@keyframes baSweep{0%,70%{left:-60%}100%{left:130%}}" +
    ".banner .claim .ba-c{transition:color .5s,text-shadow .5s}.banner .claim .ba-c.lit{color:#fff;text-shadow:0 0 14px #ffd77a}" +
    ".ba-arrow{display:flex;justify-content:center;margin:22px 0 4px;opacity:0;transform:translateY(8px);transition:opacity .8s,transform .8s}" +
    ".ba-arrow.on{opacity:1;transform:none}" +
    ".ba-arrow a{display:inline-flex;align-items:center;gap:12px;font-weight:800;font-size:clamp(17px,2.2vw,21px);color:#221a4d;text-decoration:none;padding:14px 28px;border-radius:99px;background:linear-gradient(90deg,#ffd77a,#ffc26b);box-shadow:0 10px 30px -8px #ffd77a99;animation:baPulse 2.4s ease-in-out infinite;transition:transform .2s}" +
    ".ba-arrow a:hover{transform:translateY(-2px) scale(1.03)}" +
    "@keyframes baPulse{0%,100%{box-shadow:0 10px 30px -8px #ffd77a99,0 0 0 0 #ffd77a66}50%{box-shadow:0 10px 30px -8px #ffd77a99,0 0 0 12px #ffd77a00}}" +
    ".ba-arrow a b{display:inline-block;animation:baDown 1.4s ease-in-out infinite}" +
    "@keyframes baDown{50%{transform:translateY(5px)}}" +
    ".ba-burst{position:absolute;pointer-events:none;font-size:16px;animation:baBurst 1s ease-out forwards}" +
    "@keyframes baBurst{to{transform:translate(var(--x),var(--y)) scale(.4);opacity:0}}" +
    "@media (max-width:520px){.banner .feat .f b{font-size:14px;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:anywhere}.banner .feat .f small{font-size:11.5px}}" +
    "@media (prefers-reduced-motion:reduce){.banner *,.ba-arrow *{animation:none!important}.banner .feat .f{opacity:1;transform:none}.banner h1 em .ba-w{opacity:1}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var h1 = banner.querySelector("h1"), em = h1 && h1.querySelector("em");
  /* „Lernwelten“: Buchstaben einzeln schweben lassen */
  if (h1) {
    var first = h1.firstChild;
    if (first && first.nodeType === 3) {
      var span = document.createElement("span");
      span.innerHTML = first.textContent.split("").map(function (c, i) { return '<span class="ba-l" style="--i:' + i + '">' + c + "</span>"; }).join("");
      h1.replaceChild(span, first);
    }
  }
  /* „selbst gestalten“: Buchstaben für die Stift-Animation vorbereiten */
  var letters = [];
  if (em) {
    var txt = em.textContent; em.textContent = "";
    txt.split("").forEach(function (c) { var s = document.createElement("span"); s.className = "ba-w"; s.textContent = c; em.appendChild(s); letters.push(s); });
  }
  /* Bausteine & Funken im Hintergrund */
  var fx = document.createElement("div"); fx.className = "ba-fx"; fx.innerHTML = '<div class="ba-glow"></div>';
  var cols = ["#ffd77a", "#ff9fc0", "#9fd8ff", "#b8a2ff", "#7ef0c8"];
  for (var i = 0; i < 26; i++) {
    var p = document.createElement("span"); p.className = "ba-p"; var sz = 5 + Math.random() * 11, round = Math.random() < .4;
    p.style.cssText = "left:" + (Math.random() * 100) + "%;width:" + sz + "px;height:" + sz + "px;background:" + cols[i % cols.length] + ";border-radius:" + (round ? "50%" : "3px") + ";animation-duration:" + (7 + Math.random() * 8) + "s;animation-delay:" + (-Math.random() * 12) + "s;box-shadow:0 0 10px " + cols[i % cols.length];
    fx.appendChild(p);
  }
  banner.insertBefore(fx, banner.firstChild);
  [].forEach.call(banner.querySelectorAll(".feat"), function (col) { [].forEach.call(col.querySelectorAll(".f"), function (f, k) { f.style.setProperty("--k", k + (col.classList.contains("r") ? 3 : 0)); }); });
  /* Leuchtende Stichworte unten */
  var claim = banner.querySelector(".claim");
  if (claim) claim.innerHTML = claim.textContent.split("·").map(function (w) { return '<span class="ba-c">' + w.trim() + "</span>"; }).join(" · ");
  /* Pfeil zum ersten Schritt */
  var target = document.querySelector(".files") || null, h2s = document.querySelectorAll("h2");
  var arrow = document.createElement("div"); arrow.className = "ba-arrow";
  arrow.innerHTML = '<a href="#vorab"><b>↓</b> Hier geht\'s los: erst zu Hause einrichten <b>↓</b></a>';
  if (h2s[0]) { h2s[0].id = h2s[0].id || "vorab"; arrow.querySelector("a").setAttribute("href", "#" + h2s[0].id); }
  banner.parentNode.insertBefore(arrow, banner.nextSibling);
  arrow.querySelector("a").addEventListener("click", function (e) { var t = document.getElementById(this.getAttribute("href").slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "start" }); } });

  function burst(x, y) {
    var syms = ["✨", "⭐", "🧩", "💫", "🔧", "✏️"];
    for (var i = 0; i < 12; i++) { var b = document.createElement("span"); b.className = "ba-burst"; b.textContent = syms[i % syms.length];
      var a = i / 12 * 6.283, r = 60 + Math.random() * 50; b.style.cssText = "left:" + x + "px;top:" + y + "px;--x:" + Math.cos(a) * r + "px;--y:" + Math.sin(a) * r + "px";
      banner.appendChild(b); setTimeout(function (el) { return function () { el.remove(); }; }(b), 1100); }
  }
  function write(done) {
    if (!em || calm) { letters.forEach(function (l) { l.classList.add("on"); }); done(); return; }
    var pen = document.createElement("span"); pen.className = "ba-pen"; pen.textContent = "✏️"; pen.style.fontSize = (parseFloat(getComputedStyle(em).fontSize) * .5) + "px"; banner.appendChild(pen);
    var i = 0;
    (function next() {
      if (i >= letters.length) { pen.style.opacity = "0"; setTimeout(function () { pen.remove(); }, 450); done(); return; }
      var l = letters[i++]; l.classList.add("on"); var lr = l.getBoundingClientRect(), br = banner.getBoundingClientRect(); pen.style.left = (lr.right - br.left) + "px"; pen.style.top = (lr.top - br.top + lr.height * .55) + "px";
      setTimeout(next, l.textContent === " " ? 120 : 75 + Math.random() * 40);
    })();
  }
  var started = false;
  function start() {
    if (started) return; started = true;
    banner.classList.add("ba-go");
    setTimeout(function () {
      write(function () {
        var r = em ? em.getBoundingClientRect() : null, br = banner.getBoundingClientRect();
        if (r && !calm) burst(r.left - br.left + r.width / 2, r.top - br.top + r.height / 2);
        setTimeout(function () { arrow.classList.add("on"); }, 500);
      });
    }, calm ? 0 : 500);
    if (calm) return;
    var cs = claim ? claim.querySelectorAll(".ba-c") : [], ci = 0;
    setInterval(function () { [].forEach.call(cs, function (c) { c.classList.remove("lit"); }); if (cs.length) cs[ci++ % cs.length].classList.add("lit"); }, 1400);
    var fs = banner.querySelectorAll(".feat .f");
    setInterval(function () { var f = fs[Math.floor(Math.random() * fs.length)]; if (!f) return; f.classList.remove("wig"); void f.offsetWidth; f.classList.add("wig"); }, 2200);
  }
  if (document.getElementById("lwi")) { addEventListener("lwi-done", start); setTimeout(function () { if (!document.getElementById("lwi")) start(); }, 60000); }
  else start();
})();
