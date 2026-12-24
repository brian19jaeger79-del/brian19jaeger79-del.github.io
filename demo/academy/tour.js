/* Lerngalaxie Academy – kurzer Rundgang über die Übersichtsseite
   Erscheint von selbst beim ersten Besuch und einmalig bei allen, die die Academy schon kennen.
   Danach jederzeit über „Galaxie bereist“ → „Rundgang noch einmal ansehen“ oder mit …/academy/#rundgang.
   GROSSE NEUERUNGEN: VERSION um 1 erhöhen, dann sehen ihn alle noch einmal.
   Gemerkt in „aca-tour“ (gehört zur Person, siehe OWN in track.js: auf Schul-iPads wird es mit gelöscht). */
(function () {
  "use strict";
  var VERSION = 1, D = document, ART = "/academy/design/art/", dlg = null;
  var still = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function seen() { try { return +localStorage.getItem("aca-tour") >= VERSION; } catch (e) { return true; } }
  function mark() { try { localStorage.setItem("aca-tour", VERSION); } catch (e) {} }
  function pics(list, cls) { return '<div class="tp ' + (cls || "") + '" aria-hidden="true">' + list.map(function (s) { return '<img src="' + ART + s + '.webp" alt="">'; }).join("") + "</div>"; }

  /* o: returning (kennt die Academy schon), klasse, tasks (Reiter „Aufgaben“ da), files (Reiter „Arbeitsblätter“ da), station(cat) = Lumina Station zeigen, end() = Seite wie vorher */
  function steps(o) {
    var r = ARC.GAMES.map(function (g) { return g.rent; }), lo = Math.min.apply(0, r), hi = Math.max.apply(0, r), d = ARC.teacher ? 0 : ARC.dust(), lim = ARC.playLeft() !== Infinity;
    return [
      { h: o.returning ? "Hier hat sich einiges getan!" : "Willkommen in der Academy!", img: pics(["motion/astronaut"], "hero"),
        t: o.returning ? "Seit deinem letzten Besuch ist viel Neues dazugekommen. Sollen wir es dir kurz zeigen? Es dauert nur eine Minute." : "Sollen wir dir kurz zeigen, was du hier alles machen kannst? Es dauert nur eine Minute.", first: 1 },
      { at: "#tabs", h: "Deine Missionen", t: (o.tasks ? "Unter <b>Aufgaben</b> steht, was deine Lehrkraft euch aufgegeben hat. Die Zahl zeigt, wie viel noch offen ist. In den anderen Reitern" : "In diesen Reitern") + " findest du alles zum Üben. Tipp auf einen Reiter und such dir eine Mission aus." },
      o.files && { at: "#tab-files", h: "Deine Arbeitsblätter", t: "Hier findest du alle <b>Arbeitsblätter</b>, die deine Lehrkraft für euch hochlädt, sortiert in Ordnern. Was früher bei <b>Microsoft Teams</b> lag, kommt jetzt hierher. Öffne einen Ordner und tipp auf „Herunterladen“. Was frisch dazugekommen ist, erkennst du an „Neu“." },
      { at: "#dustBtn", h: "Neu: Lumina ✨", t: "Fürs Lernen bekommst du <b>Lumina</b>. Hier oben siehst du, wie viele du hast." + (d > 0 ? " Du hast schon <b>" + d + "</b> gesammelt!" : ""),
        x: '<ul class="tl"><li><span>Escape Room geschafft</span><b>100 ✨</b></li><li><span>Schreibauftrag abgegeben</span><b>60 ✨</b></li><li><span>Vokabeltest bestanden</span><b>10–20 ✨</b></li><li><span>10 Grammatiksätze richtig</span><b>5–10 ✨</b></li></ul>' },
      { go: "o", at: ".scs", h: "Die Lumina Station", img: pics(["shop/o-gaming-s", "shop/o-doener-s", "shop/o-dino-s", "shop/o-ritter-s"]), t: "Hier tauschst du deine Lumina ein: <b>Outfits</b> für den Astronauten, neue <b>Welten</b> für den Hintergrund und <b>Titel</b> für deinen Namen. Du kannst alles vorher anprobieren. Was du holst, gehört dir für immer." },
      { go: "g", at: ".sc.play", h: "Spiele für zwischendurch", img: pics(ARC.GAMES.slice(0, 5).map(function (g) { return "arcade-" + g.id; })),
        t: ARC.locked() ? "Hier gibt es auch Spiele. Gerade machen sie Pause, deine Lehrkraft öffnet sie wieder." : "Jedes Spiel ist am <b>ersten Tag gratis</b>. Danach leihst du es dir für " + lo + " bis " + hi + " ✨ einen ganzen Tag lang." + (lim ? " Deine Spielzeit pro Tag ist begrenzt." : "") + " Zu fast jedem Spiel gibt es eigene Figuren oder Fahrzeuge. Auf dem <b>Sternenhof</b> bleibt dein Bauernhof dauerhaft gespeichert." },
      { go: "o", at: ".arcc", h: "Zwei Codes, die du kennen solltest", t: "<b>Dein Code:</b> " + (ARC.state().code ? "Du hast schon einen. Schreib ihn dir auf, falls du es noch nicht getan hast." : "Tipp auf „Code erstellen“ und schreib ihn dir auf.") + " Damit nimmst du deine Lumina auf jedes Gerät mit. Auf einem Schul-iPad ist das wichtig, sonst sind sie nach der Stunde weg.<br><br><b>Team-Code:</b> Den bekommt ihr am Ende eines Escape Rooms. Gib ihn hier ein, dann bekommen alle im Team ihre Lumina." },
      { at: "#prog", h: "Deine Reise durch die Galaxie", t: "Hier siehst du, wie viele Missionen du schon bereist hast. Dort kannst du dir auch diesen Rundgang noch einmal ansehen. Über den Lautsprecher daneben stellst du Musik und Töne aus." }
    ];
  }
  function el(s) { var e = s && D.querySelector(s); return e && e.getClientRects().length ? e : null; }

  function start(o) {
    if (dlg) return;
    var list = steps(o).filter(Boolean).filter(function (s) { return !s.go && !s.at || s.at !== ".arcc" || !ARC.teacher; }), i = 0, raf = 0, last = "";
    var sfx = function (n) { try { LW.sfx[n](); } catch (e) {} };
    dlg = D.createElement("dialog"); dlg.id = "tour"; dlg.setAttribute("aria-labelledby", "tourH");
    dlg.innerHTML = '<div class="spot"></div><div class="tc"><div class="tb" aria-live="polite"></div><div class="tf"></div></div>'; D.body.appendChild(dlg);
    var spot = dlg.querySelector(".spot"), card = dlg.querySelector(".tc");
    function paint() {
      var s = list[i], end = i === list.length - 1; last = "";
      if (s.go) o.station(s.go);
      card.querySelector(".tb").innerHTML = (s.img || "") + '<h2 id="tourH">' + s.h + "</h2><p>" + s.t + "</p>" + (s.x || "");
      card.querySelector(".tf").innerHTML = s.first ? '<button type="button" class="sb" data-t="x">Kenne ich schon</button><button type="button" class="sb pri" data-t="1">Ja, zeig mal</button>'
        : '<span class="tn">' + i + " von " + (list.length - 1) + '</span><button type="button" class="sb" data-t="-1">Zurück</button><button type="button" class="sb pri" data-t="' + (end ? "x" : "1") + '">' + (end ? "Los geht’s" : "Weiter") + "</button>";
      card.classList.toggle("mid", !s.at); if (!s.first && !end) card.querySelector(".tf").insertAdjacentHTML("beforeend", '<button type="button" class="tx" data-t="x" aria-label="Rundgang beenden">✕</button>');
      card.scrollTop = 0; card.querySelector(".pri").focus({ preventScroll: true });
      var e = el(s.at); if (e) { var r = e.getBoundingClientRect(), y = s.at === "#dustBtn" || s.at === "#prog" ? 0 : Math.max(0, scrollY + r.top - 90); scrollTo({ top: y, behavior: still() ? "auto" : "smooth" }); } else if (!s.at) scrollTo({ top: 0 });
    }
    /* Lichtkegel und Karte folgen dem Ziel, auch wenn die Seite scrollt oder neu gezeichnet wird */
    function place() {
      raf = requestAnimationFrame(place);
      var e = el(list[i].at), W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, r = e && e.getBoundingClientRect();
      var k = [i, W, H, w, h, r && [r.left, r.top, r.width, r.height].map(Math.round)].join(); if (k === last) return; last = k;
      spot.classList.toggle("off", !r);
      if (!r) { card.style.left = (W - w) / 2 + "px"; card.style.top = Math.max(10, (H - h) / 2) + "px"; return; }
      var p = 7, below = r.bottom + p + 14, above = r.top - p - 14 - h;
      spot.style.cssText = "left:" + (r.left - p) + "px;top:" + (r.top - p) + "px;width:" + (r.width + 2 * p) + "px;height:" + (r.height + 2 * p) + "px";
      card.style.left = Math.max(12, Math.min(W - w - 12, r.left + r.width / 2 - w / 2)) + "px";
      card.style.top = (below + h <= H - 10 ? below : above >= 10 ? above : Math.max(10, H - h - 10)) + "px"; }
    dlg.addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (!b) return;
      if (b.dataset.t === "x") { sfx(i === list.length - 1 ? "jingle" : "tap"); return dlg.close(); }
      i = Math.max(0, Math.min(list.length - 1, i + +b.dataset.t)); sfx("pop"); paint(); });
    dlg.addEventListener("keydown", function (e) { var b = e.key === "ArrowRight" ? card.querySelector('[data-t="1"]') : e.key === "ArrowLeft" ? card.querySelector('[data-t="-1"]') : null; if (b) { e.preventDefault(); b.click(); } });
    dlg.addEventListener("close", function () { cancelAnimationFrame(raf); mark(); dlg.remove(); dlg = null; o.end(); scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); });
    dlg.showModal(); paint(); place();
  }
  window.ACA_TOUR = { seen: seen, start: start };
})();
