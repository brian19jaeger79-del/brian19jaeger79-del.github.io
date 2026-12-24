/* Neigung (Dezember 2026): macht aus dem Lagesensor von iPad/Handy eine ruhige Verschiebung -0,5 … 0,5.
   LWNeig.x / .y   Blick von links/rechts bzw. oben/unten (gleiche Richtung wie die Maus: + = rechts / unten)
   LWNeig.an       Sensor läuft gerade und liefert Werte
   Apple gibt den Sensor nur nach einem Tippen frei, deshalb die Knöpfe .lwn („Bewegung einschalten“).
   Die Haltung beim Start gilt als „gerade“; wer das Gerät länger anders hält, bei dem wandert die Mitte langsam nach. */
(function () {
  "use strict";
  var N = window.LWNeig = { x: 0, y: 0, an: false, knopf: knopf }, D = window.DeviceOrientationEvent, knoepfe = [];
  var ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, KEY = "lwf-neigung";
  var frage = !!D && typeof D.requestPermission === "function" && navigator.maxTouchPoints > 1;      /* iPad, iPhone */
  var frei = !!D && !frage && !!window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches;   /* Android */
  var zeigen = frage && !ruhig, hoert = false, ref = null, letzte = 0, winkelAlt = null, text = "", uhr = 0;

  function mal(a, b) { return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]]; }
  function lage(e) { var r = Math.PI / 360, a = (e.alpha || 0) * r, b = e.beta * r, c = e.gamma * r; return mal(mal([Math.cos(a), 0, 0, Math.sin(a)], [Math.cos(b), Math.sin(b), 0, 0]), [Math.cos(c), 0, Math.sin(c), 0]); }
  function schirm() { return typeof window.orientation === "number" ? window.orientation : (window.screen && screen.orientation && screen.orientation.angle) || 0; }

  function wert(e) {
    if (e.beta === null || e.gamma === null || e.beta === undefined) return;
    if (!N.an) { N.an = true; zeigen = true; text = ""; malen(); }
    var q = lage(e), w = schirm(), t = e.timeStamp || performance.now(), dt = Math.min(.1, Math.max(0, (t - letzte) / 1000)); letzte = t;
    if (!ref || w !== winkelAlt) { ref = q; winkelAlt = w; }
    var d = mal([ref[0], -ref[1], -ref[2], -ref[3]], q), s = d[0] < 0 ? -2 : 2, vx = d[1] * s, vy = d[2] * s, o = w * Math.PI / 180;
    var kipp = vx * Math.cos(o) - vy * Math.sin(o), dreh = vx * Math.sin(o) + vy * Math.cos(o);      /* um die waagerechte / senkrechte Bildschirmachse */
    N.x = .5 * Math.tanh(dreh / .27); N.y = .5 * Math.tanh(kipp / .27);
    /* Mitte wandert nach: langsam bei kleinen, zügig bei großen Winkeln */
    var g = Math.sqrt(vx * vx + vy * vy + d[3] * d[3] * 4), k = 1 - Math.exp(-dt / (g > .6 ? .9 : 7)), v = d[0] < 0 ? -1 : 1, l = 0, i;
    for (i = 0; i < 4; i++) { ref[i] += (q[i] * v - ref[i]) * k; l += ref[i] * ref[i]; } l = Math.sqrt(l); for (i = 0; i < 4; i++) ref[i] /= l;
  }
  function ein() { if (hoert) return; hoert = true; ref = null; addEventListener("deviceorientation", wert); }
  function aus() { hoert = false; N.an = false; N.x = N.y = 0; removeEventListener("deviceorientation", wert); }
  function merken(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function gemerkt() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function warten() { clearTimeout(uhr); uhr = setTimeout(function () { if (hoert && !N.an) { aus(); text = "Kein Bewegungssensor gefunden"; malen(); } }, 2500); }

  function tippen() {
    text = "";
    if (hoert) { aus(); merken("0"); malen(); return; }
    if (!frage) { ein(); merken("1"); warten(); malen(); return; }
    D.requestPermission().then(function (r) {
      if (r === "granted") { ein(); merken("1"); warten(); } else text = "Nicht erlaubt – Safari schließen, neu öffnen, „Erlauben“ tippen";
      malen();
    }).catch(function () { text = "Bewegung ist hier nicht verfügbar"; malen(); });
  }
  function malen() { knoepfe.forEach(function (b) { b.hidden = !zeigen; b.textContent = "📱 " + (text || (hoert ? "Bewegung an" : "Bewegung einschalten")); b.setAttribute("aria-pressed", hoert); }); }
  function knopf(b) { knoepfe.push(b); b.addEventListener("click", function (e) { e.stopPropagation(); tippen(); }); malen(); }

  if (ruhig || !D) return;
  if (gemerkt() !== "0") {
    if (frei) ein();
    /* schon einmal erlaubt: Safari antwortet dann ohne neue Nachfrage; sonst bleibt es beim Knopf */
    else if (frage && gemerkt() === "1") try { D.requestPermission().then(function (r) { if (r === "granted") { ein(); warten(); malen(); } }).catch(function () {}); } catch (e) {}
  } else if (frei) zeigen = true;
  addEventListener("pageshow", function () { ref = null; });
  document.addEventListener("visibilitychange", function () { ref = null; });
  document.querySelectorAll("[data-neigung]").forEach(knopf);
})();
