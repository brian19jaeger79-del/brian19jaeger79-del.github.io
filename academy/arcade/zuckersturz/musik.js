/* Zuckersturz – Musik (ZMUS): drei Stücke, jedes als zwei taktgleiche Schleifen (musik/<f>-ruhig.mp3 und -wild.mp3, 32 Takte, Quelle: musik/noten.js).
   Je hektischer es wird (heat), desto mehr wird zu „wild“ übergeblendet und desto schneller läuft beides.
   Auswahl: Knopf 🎵 oben im Spiel, Taste M oder in der Pause; gemerkt in localStorage „zs-musik“ (0 bis 2, fehlt = automatisch: wechselt mit der Etappe, AUTO).
   In den Dateien liegen vor und nach der Schleife 0,2 Sekunden Überlappung, damit sie trotz mp3-Vorlauf nahtlos läuft (loopStart/loopEnd). */
window.ZMUS = (function () {
  "use strict";
  var ORT = "/academy/arcade/zuckersturz/musik/", D = document, LAUT = .42, AUTO = [0, 0, 1, 1, 2, 2];
  var T = [{ n: "Bubblegum-Pop", s: "fröhlicher Synthie-Pop", f: "pop", b: 126 }, { n: "Bonbon-Karneval", s: "Karibik mit Steeldrum", f: "karneval", b: 120 }, { n: "Candy Club", s: "House mit Drop", f: "club", b: 126 }];
  T.forEach(function (q) { q.l = 128 * 60 / q.b; q.pos = 0; });
  var M = {}, roh = {}, ac = null, bus = null, buf = null, holt = -1, sp = null, w = 0, stage = 0, wave = 0, wahl = -1, zuletzt = 0, sperr = 0;
  try { var g = localStorage.getItem("zs-musik"); if (g !== null && T[+g]) wahl = +g; } catch (e) {}
  function auto(s, v) { return s < 6 ? AUTO[s] : v % 3; }
  function ziel() { return wahl < 0 ? auto(stage, wave) : wahl; }
  /* Dateien holen (roh) und erst bei Bedarf entpacken; entpackt bleibt nur das laufende Stück, das spart Speicher */
  function hol(i) { return roh[i] = roh[i] || Promise.all(["ruhig", "wild"].map(function (s) { return fetch(ORT + T[i].f + "-" + s + ".mp3?v=1").then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); })).catch(function (e) { roh[i] = null; throw e; }); }
  function lade(i) { if (holt === i || Date.now() < sperr) return; holt = i; hol(i).then(function (a) { return Promise.all(a.map(function (b) { return new Promise(function (ja, nein) { ac.decodeAudioData(b.slice(0), ja, nein); }); })); }).then(function (b) { if (holt === i) { buf = { i: i, b: b }; holt = -1; } }).catch(function () { if (holt === i) holt = -1; sperr = Date.now() + 5000; }); }
  function aus(d) { if (!sp) return; var t = ac.currentTime; sp.q.forEach(function (q, k) { try { sp.g[k].gain.cancelScheduledValues(t); sp.g[k].gain.setTargetAtTime(0, t, d / 4); q.stop(t + d + .1); } catch (e) {} }); sp = null; }
  function an(i) { var t = ac.currentTime + .03, l = T[i].l, off = .2 + T[i].pos; if (off >= .1 + l) off -= l; sp = { i: i, q: [], g: [], r: 1 }; buf.b.forEach(function (b, k) { var q = ac.createBufferSource(), v = ac.createGain(); q.buffer = b; q.loop = true; q.loopStart = .1; q.loopEnd = .1 + l; v.gain.value = 0; q.connect(v); v.connect(bus); q.start(t, off); sp.q.push(q); sp.g.push(v); }); zuletzt = ac.currentTime; }
  /* Der Rahmen (shell.js) reicht Tonausgabe und Summe über beat() herein */
  M.ton = function (a, b) { ac = a; bus = b; };
  M.vor = function () { hol(ziel()).catch(function () {}); };
  M.neu = function () { T.forEach(function (q) { q.pos = 0; }); if (sp) aus(.2); };
  /* jedes Bild aufrufen; laeuft = Musik soll gerade zu hören sein */
  M.tick = function (laeuft, s, v, heat) { stage = s || 0; wave = v || 0; if (!ac || !bus) return; if (!laeuft || D.hidden || ac.state !== "running") { if (sp) aus(.25); return; }
    var i = ziel(); if (!sp || sp.i !== i) { if (buf && buf.i === i) { if (sp) aus(.5); an(i); } else lade(i); } if (!sp) return;
    var t = ac.currentTime, d = Math.max(0, Math.min(.5, t - zuletzt)), z = Math.max(0, Math.min(1, (heat - .1) / .65)); zuletzt = t; w += (z - w) * Math.min(1, d * 1.5); T[sp.i].pos = (T[sp.i].pos + d * sp.r) % T[sp.i].l; sp.r = 1 + .13 * w;
    sp.q.forEach(function (q, k) { q.playbackRate.value = sp.r; sp.g[k].gain.setTargetAtTime(LAUT * (k ? w : 1 - w), t, .08); }); };
  /* 1 genau auf dem Schlag, danach abklingend; null = es läuft keine Musik */
  M.puls = function () { return sp ? Math.exp(-((T[sp.i].pos * T[sp.i].b / 60) % 1) * 3.4) : null; };
  M.name = function () { return T[ziel()].n; };
  M.laeuft = function () { return sp ? sp.i : -1; };

  /* ---------- Auswahl ---------- */
  var knopf, tip, tipT = 0;
  function stumm() { try { return localStorage.getItem("lw-sfx") === "0"; } catch (e) { return false; } }
  function setz(i) { wahl = i; try { if (i < 0) localStorage.removeItem("zs-musik"); else localStorage.setItem("zs-musik", i); } catch (e) {} sperr = 0; M.vor(); label(); D.querySelectorAll("[data-mus]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.mus === wahl); }); }
  function label() { if (knopf) knopf.setAttribute("aria-label", "Musik wechseln, gerade: " + (wahl < 0 ? "Automatisch" : T[wahl].n)); }
  /* Durchschalten: immer zum nächsten Stück; kommt wieder das der Etappe an die Reihe, gilt „Automatisch“ */
  M.weiter = function () { var n = (ziel() + 1) % 3; setz(n === auto(stage, wave) ? -1 : n); M.zeig(); };
  M.zeig = function () { tip.innerHTML = "🎵 <b>" + T[ziel()].n + "</b>" + (stumm() ? " · Ton ist aus" : wahl < 0 ? " · automatisch" : ""); tip.classList.add("da"); clearTimeout(tipT); tipT = setTimeout(function () { tip.classList.remove("da"); }, 2200); };
  M.html = function () { return '<div class="etp zs" style="margin-top:18px" role="group" aria-label="Musik"><b>🎵 Musik</b>' + [[-1, "Automatisch", "wechselt mit der Etappe"]].concat(T.map(function (q, i) { return [i, q.n, q.s]; })).map(function (q) { return '<button type="button" data-mus="' + q[0] + '" aria-pressed="' + (q[0] === wahl) + '"><span>' + q[1] + "</span><small>" + q[2] + "</small></button>"; }).join("") + "</div>"; };
  M.knopf = function (spielt) { D.head.insertAdjacentHTML("beforeend", "<style>.hud>button{min-width:44px;padding:0;justify-content:center}.mus-t{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translate(-50%,-8px);z-index:7;background:#fffaf6;color:#7a2360;border:2.5px solid #ff8fc0;border-radius:99px;padding:8px 16px;font-size:15px;white-space:nowrap;box-shadow:0 6px 20px #5a1c4a44;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}.mus-t.da{opacity:1;transform:translate(-50%,0)}@media(max-width:400px){.hud{gap:5px}.hud>a{padding:0 9px;font-size:13px}.hud .sc{padding:0 9px;font-size:20px}}</style>");
    D.getElementById("snd").insertAdjacentHTML("beforebegin", '<button id="mus" type="button" title="Musik wechseln">🎵</button>'); D.body.insertAdjacentHTML("beforeend", '<div class="mus-t" role="status"></div>'); knopf = D.getElementById("mus"); tip = D.querySelector(".mus-t"); label();
    knopf.onclick = function () { M.weiter(); knopf.blur(); };
    addEventListener("keydown", function (e) { if ((e.key === "m" || e.key === "M") && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && spielt()) M.weiter(); });
    D.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-mus]"); if (b) setz(+b.dataset.mus); }); };
  M.vor();
  return M;
})();
