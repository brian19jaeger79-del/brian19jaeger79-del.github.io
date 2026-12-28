/* Sternenhagel, freie Seite: Hangar. Jede Runde bringt ihre Punkte zusätzlich aufs Konto; damit kauft man Schiffe (nur Optik, Trefferfläche und Tempo bleiben gleich).
   Rekord und Bestenliste ändern sich durch Käufe nicht. Stand auf dem Gerät: localStorage „sternenhagel-hangar-<Stand>“ = { g Guthaben, k gekauft, a ausgewählt }.
   Schiffe: ships.js (ACA_SHIPS und ACA_SHIPS_FREI), gezeichnet mit SCHIFFE aus game.js. Neues Schiff: dort zeichnen, hier Kürzel, Namen und Preis eintragen. */
window.HANGAR = (function () {
  "use strict";
  var KEY = "sternenhagel-hangar-" + (window.SH_STAND || 1), D = document, H = {}, box = null, lauf = 0, mem = null;
  var L = [["", "Standard", 0], ["pfeil", "Roter Pfeil", 20000], ["biene", "Brummer", 25000], ["ufo", "Untertasse", 30000], ["hai", "Sternenhai", 40000], ["rakete", "Retro-Rakete", 50000], ["pizza", "Pizzablitz", 60000], ["sturm", "Sturmschwalbe", 80000], ["schwinge", "Schwingengleiter", 100000], ["sichel", "Mondsichel", 125000], ["drache", "Feuerdrache", 175000], ["gold", "Goldener Falke", 300000]];
  function st() { var o = mem; try { o = JSON.parse(localStorage.getItem(KEY)) || o; } catch (e) {} if (!o) { o = { g: window.BL ? BL.best() : 0, k: [], a: "" }; put(o); } return o; }
  function put(o) { mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function num(n) { return Math.floor(n).toLocaleString("de-DE"); }
  function hat(o, k) { return !k || o.k.indexOf(k) >= 0; }
  H.schiff = function () { var o = st(); return hat(o, o.a) ? o.a : ""; };
  H.plus = function (n) { var o = st(); o.g += Math.max(0, Math.floor(n)); put(o); };
  H.html = function () { return '<button type="button" class="lnk ha-auf">🚀 Hangar: Schiffe tauschen</button>'; };
  function zu() { box.hidden = true; lauf++; var g = D.querySelector("#bx .go"); if (window.TITEL && TITEL.an) TITEL.fokus(); else if (g) g.focus({ preventScroll: true }); }
  function auf() { if (!box) { box = D.createElement("div"); box.className = "over bl ha"; box.innerHTML = '<div class="box" role="dialog" aria-modal="true"></div>'; D.body.appendChild(box); } box.hidden = false; box.scrollTop = 0; malen(); }
  function malen(meld) { var o = st(), b = box.firstChild, mein = ++lauf, roll = b.querySelector(".ha-l"), top = roll ? roll.scrollTop : 0;
    b.innerHTML = '<h1>🚀 Hangar</h1><p>Dein Guthaben: <b>' + num(o.g) + ' Punkte</b><br><small>Jede Runde bringt dir ihre Punkte aufs Konto. Alle Schiffe fliegen gleich gut.</small></p><p class="bl-f" role="status">' + (meld || "") + '</p><div class="ha-l">' + L.map(function (s) { var h = hat(o, s[0]), an = H.schiff() === s[0]; return '<div class="ha-k' + (an ? " an" : "") + '"><canvas width="72" height="56" data-k="' + s[0] + '" aria-hidden="true"></canvas><b>' + s[1] + "</b>" + (an ? "<span>✓ Dein Schiff</span>" : '<button type="button" data-s="' + s[0] + '"' + (h || o.g >= s[2] ? "" : " disabled") + ">" + (h ? "Auswählen" : num(s[2])) + "</button>") + "</div>"; }).join("") + '</div><button class="go" type="button">Zurück</button>';
    b.querySelector(".go").onclick = zu; b.querySelector(".ha-l").scrollTop = top;
    b.querySelector(".ha-l").onclick = function (e) { var B = e.target.closest("button"); if (!B) return; var s = L.filter(function (q) { return q[0] === B.dataset.s; })[0], z = st(); if (!hat(z, s[0])) { if (z.g < s[2] || !confirm("„" + s[1] + "“ für " + num(s[2]) + " Punkte kaufen? Danach hast du noch " + num(z.g - s[2]) + " Punkte.")) return; z.g -= s[2]; z.k.push(s[0]); } z.a = s[0]; put(z); malen("Du fliegst jetzt: " + s[1]); };
    /* kleine 3D-Vorschau, dreht sich langsam */ var C = b.querySelectorAll("canvas"); (function bild() { if (mein !== lauf || box.hidden) return; var t = performance.now() / 1000; C.forEach(function (c, i) { var g = c.getContext("2d"), F = SCHIFFE.bilder(c.dataset.k), n = F.length, q = Math.floor(t * 9) % (n > 1 ? n * 2 - 2 : 1); g.clearRect(0, 0, 72, 56); SCHIFFE.zeig(g, F[q < n ? q : n * 2 - 2 - q], 36, 28, 2, Math.sin(t * .9 + i) * .9, 1.05, Math.sin(t * .7 + i) * .3, true); }); setTimeout(function () { requestAnimationFrame(bild); }, 40); })(); }
  D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".ha-auf")) auf(); });
  return H;
})();
