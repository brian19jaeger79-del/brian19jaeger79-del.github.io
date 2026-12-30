/* Lerngalaxie Academy – gemeinsamer Rahmen der Arcade-Spiele: Start, Pause, Ende, Ton, Punkte, Klassen-Sperre, Spielzeit pro Tag.
   ArcadeGame({ id, title, how, reset(), step(dt), draw(ctx,w,h), down(), up(), song: [Töne], tempo })
   Für die Pixel-Spiele (pixel.js) zusätzlich: FX {name: f(t,tone,noise,ac,bus)}, beat(n,zeit,schritt,tone,noise,ac) statt song (tempo darf sich im Spiel ändern),
   after(dt) läuft nach dem Rundenende weiter (Explosionen), endTitle() = eigene Überschrift, endDelay in ms,
   recName = Wort statt „Dein Rekord“ im Startfenster, endInfo() = zusätzlicher HTML-Text im Fenster am Rundenende,
   startInfo() = zusätzlicher HTML-Text über „Verstanden, los!“ (z. B. Etappenwahl in Station Schabernack).
   fit: true = Auflösung begrenzen und bei Ruckeln automatisch senken (für gemalte Spiele mit großen Bildern).
   pauseBox(P) = eigenes Pausenfenster (Sternenhof): P.show(html), P.go() spielt weiter, P.home und P.warp für den Rückweg, P.minutes().
   direkt() = true: „So steuerst du“ dieses Mal überspringen (Zuckersturz erklärt beim ersten Start im Spiel).
   probe() = true: Testlauf, zählt nicht für Rekord und Bestenliste.
   smooth: true = kleine Schwankungen zwischen den Bildern ausgleichen, ohne die Auflösung zu ändern.
   startMenu(S) = eigener Startbildschirm statt des ersten Fensters (Sternenhagel, titel.js), titelZu() schließt ihn, sobald ein anderes Fenster oder das Spiel kommt; verdeckt() = true: Spielbild gerade nicht malen;
   pauseInfo() = zusätzlicher HTML-Text im Pausenfenster. Lautstärke der Geräusche: localStorage „arc-laut“ { m Musik, s Geräusche }, 0 bis 1.
   Rückgabe: { over(), pop(t), fx(name), get playing } – Zeichenfläche ist immer 600 Einheiten hoch (hochkant: 600 breit). */
window.ArcadeGame = function (G) {
  "use strict";
  var D = document, A = window.ARC, HOME = A.BASE + (A.lg ? "/#arcade" : "/academy/#spiele"), WT = A.lg ? "Arcade" : "Lumina Station", WI = A.lg ? "🕹️" : "✨", $ = function (i) { return D.getElementById(i); };
  D.body.insertAdjacentHTML("beforeend", '<canvas id="cv" aria-label="' + G.title + '"></canvas><div class="hud"><a' + (A.frei ? ' style="visibility:hidden" aria-hidden="true"' : ' href="' + HOME + '"') + ' data-warp-title="' + WT + '" data-warp-ico="' + WI + '">← Spiele</a><span class="sc" id="sc">0</span><button id="snd" type="button"></button><button id="ps" type="button" aria-label="Pause">⏸</button></div><div class="over" id="ov"><div class="box" id="bx" role="dialog" aria-live="polite"></div></div>');
  var cv = $("cv"), x = cv.getContext("2d", G.fit ? { alpha: false } : undefined), qual = 1, W = 0, H = 0, k = 1, mode = "menu", score = 0, shown = -1, last = 0, startedAt = 0;
  /* Wirklich sichtbare Höhe: Safari auf dem iPhone meldet innerHeight manchmal zu groß (Leiste, zugeklappte Tastatur), dann läge der untere Rand außerhalb. Nur bei Spielen mit G.voll. */
  function tippt() { var a = D.activeElement; return !!a && /INPUT|TEXTAREA/.test(a.tagName); }
  function hoch() { var h = innerHeight, v = window.visualViewport; if (G.voll && v && Math.abs(v.scale - 1) < .02 && !tippt() && v.height > h * .6) h = Math.min(h, Math.round(v.height)); return h; }
  function size() { var r = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = hoch(); if (G.voll) cv.style.height = h + "px"; if (G.fit) r = Math.min(r, Math.sqrt(2.6e6 / (w * h))) * qual; cv.width = w * r; cv.height = h * r; k = Math.min(w, h) / 600 * r; if (w > h) { H = 600; W = 600 * w / h; } else { W = 600; H = 600 * h / w; } }
  if (G.fit) try { qual = +sessionStorage.getItem("arc-qual") || 1; } catch (e) {}
  addEventListener("resize", size); size();
  if (G.voll) { var gem = ""; var messen = function () { if (tippt()) return; if (window.scrollY || D.body.scrollTop) { scrollTo(0, 0); D.body.scrollTop = 0; } var n = innerWidth + "x" + hoch(); if (n !== gem) { gem = n; size(); } }; if (window.visualViewport) visualViewport.addEventListener("resize", messen); ["pageshow", "orientationchange", "focusout"].forEach(function (n) { addEventListener(n, function () { setTimeout(messen, 300); }); }); setInterval(messen, 700); }
  /* Läuft es auf diesem Gerät über 2 Sekunden lang zu langsam, wird das Bild etwas gröber gezeichnet (höchstens zweimal) */
  var slow = 0, avg = 1 / 60;
  function watch(dt) { if (mode !== "play" || Date.now() - startedAt < 1500) return; slow = avg > .0205 ? slow + dt : 0; if (slow > 2 && qual > .66) { slow = 0; qual *= .81; try { sessionStorage.setItem("arc-qual", qual); } catch (e) {} size(); } }

  /* ---------- Vollbild (G.voll liefert, ob gewünscht) und wacher Bildschirm ----------
     Vollbild geht nur direkt nach einem Tippen und nicht auf dem iPhone. Wer es während einer Runde verlässt (Esc, Zurück), landet in der Pause. */
  var ROOT = D.documentElement, warVoll = false, wl = null, wlAn = false;
  function istVoll() { return !!(D.fullscreenElement || D.webkitFullscreenElement); }
  function voll() { if (!G.voll || !G.voll() || istVoll()) return; var f = ROOT.requestFullscreen || ROOT.webkitRequestFullscreen; if (!f) return; try { var w = f.call(ROOT, { navigationUI: "hide" }); if (w && w.catch) w.catch(function () {}); } catch (e) {} }
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (n) { D.addEventListener(n, function () { var v = istVoll(); if (warVoll && !v && mode === "play") pause(); warVoll = v; size(); }); });
  function wach() { if (!G.voll || !navigator.wakeLock) return; var will = !D.hidden && (mode === "play" || !!(G.wach && G.wach())); if (will && !wl && !wlAn) { wlAn = true; navigator.wakeLock.request("screen").then(function (l) { wl = l; wlAn = false; l.addEventListener("release", function () { wl = null; }); }, function () { wlAn = false; }); } else if (!will && wl) { wl.release().catch(function () {}); wl = null; } }
  setInterval(wach, 1000);

  /* ---------- Ton ---------- */
  var vol = (function () { try { var v = JSON.parse(localStorage.getItem("arc-laut")); return v && v.s >= 0 ? v.s : 1; } catch (e) { return 1; } })();
  var ac = null, bus, fb, on = (function () { try { return localStorage.getItem("lw-sfx") !== "0"; } catch (e) { return true; } })(), nextT = 0, ni = 0;
  /* iPhone und iPad: Der Stummschalter schaltet sonst jeden Spielton stumm. „playback“ meldet den Ton als Medienton an (ab iOS 16.4 bzw. 17);
     ältere Geräte brauchen dafür eine lautlos laufende Tonspur. Mit ausgeschaltetem Ton wird beides wieder freigegeben. */
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), leise = null;
  function medien() { try { if (navigator.audioSession) { navigator.audioSession.type = on ? "playback" : "ambient"; return; } if (!IOS) return;
      if (!leise) { var n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = function (o, q) { for (var i = 0; i < q.length; i++) b[o + i] = q.charCodeAt(i); }; t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, n, true); b.fill(128, 44); leise = new Audio(URL.createObjectURL(new Blob([b], { type: "audio/wav" }))); leise.loop = true; leise.setAttribute("playsinline", ""); }
      if (on && !D.hidden) { var w = leise.play(); if (w && w.catch) w.catch(function () {}); } else leise.pause(); } catch (e) {} }
  function audio() { medien(); try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.connect(ac.destination); fb = ac.createGain(); fb.gain.value = (G.laut || 1) * vol; /* nur Geräusche, nicht die Musik */ fb.connect(bus); } bus.gain.value = on ? 1 : 0; if (ac.state !== "running" && ac.state !== "closed") { var w = ac.resume(); if (w && w.catch) w.catch(function () {}); } } catch (e) {} }
  /* iOS hält den Ton nach Anrufen, App-Wechsel oder Sperrbildschirm an: beim nächsten Tippen geht er weiter */
  ["touchend", "pointerup", "keydown"].forEach(function (n) { addEventListener(n, function () { if (ac && on && !D.hidden && (ac.state !== "running" || leise && leise.paused)) audio(); }, true); });
  D.addEventListener("visibilitychange", function () { if (D.hidden && leise) leise.pause(); });
  function tone(f, at, d, v, ty, to) { if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(); o.type = ty || "sine"; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g); g.connect(fb); o.start(at); o.stop(at + d + .03); }
  var nb = null; /* Rauschen für Explosionen und Schlagzeug */
  function noise(at, d, v, f, to) { if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var q = nb.getChannelData(0); for (var i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; l.type = "lowpass"; l.frequency.setValueAtTime(f || 4000, at); if (to) l.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + d); s.connect(l); l.connect(g); g.connect(fb); s.start(at, Math.random() * .5); s.stop(at + d + .02); }
  var FX = { star: function (t) { tone(988, t, .12, .07, "triangle"); tone(1480, t + .06, .18, .06, "triangle"); }, swap: function (t) { tone(420, t, .12, .06, "sine", 700); }, close: function (t) { tone(784, t, .1, .08, "triangle"); tone(1175, t + .07, .2, .08, "triangle"); },
    shield: function (t) { [523, 659, 988].forEach(function (f, i) { tone(f, t + i * .07, .3, .07); }); }, bump: function (t) { tone(300, t, .35, .14, "triangle", 90); }, over: function (t) { [523, 440, 349, 262].forEach(function (f, i) { tone(f, t + i * .13, .35, .09, "triangle"); }); } };
  function fx(n) { if (ac && on && ac.state === "running") ((G.FX || {})[n] || FX[n])(ac.currentTime, tone, noise, ac, fb); }
  function music() { if (!ac || mode !== "play") return; var st = 60 / G.tempo / 2; if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .25) { if (G.beat) { G.beat(ni, nextT, st, tone, noise, ac, bus); nextT += st; ni++; continue; } var n = G.song[ni % G.song.length]; if (n) tone(n, nextT, st * 1.9, .028, "triangle"); if (ni % 8 === 0) tone((G.bass || [131])[(ni / 8 | 0) % (G.bass || [131]).length], nextT, st * 6, .05); nextT += st; ni++; } }
  function sndLabel() { $("snd").textContent = on ? "🔊" : "🔇"; $("snd").setAttribute("aria-label", on ? "Ton ausschalten" : "Ton einschalten"); }
  $("snd").onclick = function () { on = !on; try { localStorage.setItem("lw-sfx", on ? "1" : "0"); } catch (e) {} audio(); sndLabel(); $("snd").blur(); }; sndLabel();

  /* ---------- Steuerung ----------
     Vor jedem Spiel erscheint nach „Los geht’s“ die Seite „So steuerst du“, die man bewusst wegklicken muss (auch in der Pause nachzulesen).
     Je Spiel: f = Finger, k = Maus und Tastatur, t = wichtigster Tipp. Zeile = [Tasten oder Geste (mehrere mit | getrennt), was passiert]. Neues Spiel: hier eintragen. */
  var STEU = {
    "sternenhagel": { f: [["Finger ziehen", "Schiff fliegen, egal wo auf dem Bildschirm"], ["💣 Knopf rechts", "Superbombe"], ["⇄ Knopf rechts", "Waffe wechseln"]], k: [["Maus|← ↑ ↓ →", "Schiff fliegen"], ["Klick|Leertaste", "Superbombe"], ["Rechtsklick|Q", "Waffe wechseln"]], t: "Dein Schiff schießt von allein. Du musst nur ausweichen und Kapseln einsammeln." },
    "kometenritt": { f: [["Finger halten", "Juno steigt"], ["Loslassen", "Juno sinkt"]], k: [["Maustaste halten|Leertaste|↑", "Juno steigt"], ["Loslassen", "Juno sinkt"]], t: "Kurzes Antippen ist besser als langes Halten: So bleibt Juno ruhig in der Mitte." },
    "paper-garden": { f: [["Finger ziehen", "Lichtstrich quer durch die Papierblüte"]], k: [["Maustaste halten + ziehen", "Lichtstrich quer durch die Papierblüte"]], t: "Oben steht, was du schneiden sollst. Dornen nicht berühren." },
    "zuckersturz": { f: [["Nach links und rechts ziehen", "Stein schieben"], ["Tippen", "Drehen"], ["Langsam nach unten ziehen", "Schneller fallen"], ["Schnell nach unten wischen", "Sofort fallen lassen"], ["Nach oben wischen", "Stein tauschen"]], k: [["←|→", "Stein schieben"], ["↑", "Drehen (Y dreht andersherum)"], ["↓", "Schneller fallen"], ["Leertaste", "Sofort fallen lassen"], ["C|Umschalt", "Stein tauschen"]], t: "Heb dir einen langen Stein zum Tauschen auf. Vier Reihen auf einmal bringen am meisten." },
    "station-schabernack": { f: [["◀ ▶ Knöpfe", "Laufen"], ["▲ Knopf", "Springen, länger drücken = höher"], ["✸ Knopf", "Laser, ab Raum 6"]], k: [["←|→", "Laufen"], ["↑", "Springen, länger drücken = höher"], ["Leertaste", "Laser, ab Raum 6"]], t: "Trau keinem Boden und keiner Tür. Du hast 10 Ersatzroboter, nach jedem dritten Raum kommen zwei dazu." },
    "imbiss": { f: [["Zutaten antippen", "Kommen in die Schüssel, wie in der Sprechblase"], ["Gast antippen", "Essen servieren"], ["Mülleimer antippen", "Schüssel leeren"], ["Himmel antippen", "Asteroiden und Drohnen abschießen"]], k: [["Klick auf Zutat|1 bis 6", "Kommt in die Schüssel, wie in der Sprechblase"], ["Klick auf Gast", "Essen servieren"], ["Klick auf Mülleimer|Rücktaste", "Schüssel leeren"], ["Klick in den Himmel", "Asteroiden und Drohnen abschießen"]], t: "Nach jeder Schicht kaufst du Verbesserungen für deinen Imbiss." },
    "neon-drift": { f: [["◀ ▶ Knöpfe", "Lenken, Gas gibt das Auto von allein"], ["DRIFT halten + lenken", "Durch die Kurve rutschen, füllt den Boost"], ["BOOST halten", "Vollgas auf der Geraden"], ["Kleiner Knopf", "Bremsen"]], k: [["↑", "Gas geben"], ["←|→", "Lenken"], ["↓", "Bremsen"], ["Leertaste halten + lenken", "Drift, füllt den Boost"], ["X halten|Umschalt", "Boost auf der Geraden"], ["C", "Kamera wechseln"]], t: "Gleich suchst du dir zuerst eine Strecke aus." },
    "sternenhof": { f: [["Feld antippen", "Säen, gießen und ernten"], ["Über Felder wischen", "Mehrere auf einmal erledigen"], ["Tier oder Gebäude antippen", "Füttern, sammeln, ausbauen"]], k: [["Klick auf ein Feld", "Säen, gießen und ernten"], ["Maustaste halten + ziehen", "Mehrere Felder auf einmal erledigen"], ["Klick auf Tier oder Gebäude", "Füttern, sammeln, ausbauen"]], t: "Lass dir Zeit. Auf deinem Hof geht nichts kaputt." }
  };
  function steuer() { var q = STEU[G.id]; if (!q) return "<p>" + G.how + "</p>"; var m = function (s) { try { return matchMedia(s).matches; } catch (e) { return false; } }, coarse = m("(pointer:coarse)"), both = m("(any-pointer:coarse)") && m("(any-pointer:fine)");
    function list(l) { return '<dl class="steu">' + l.map(function (z) { return "<dt>" + z[0].split("|").map(function (t) { return "<kbd>" + t + "</kbd>"; }).join(" <i>oder</i> ") + "</dt><dd>" + z[1] + "</dd>"; }).join("") + "</dl>"; }
    return (both ? (coarse ? "<h2>Mit dem Finger</h2>" + list(q.f) + "<h2>Mit Maus und Tastatur</h2>" + list(q.k) : "<h2>Mit Maus und Tastatur</h2>" + list(q.k) + "<h2>Mit dem Finger</h2>" + list(q.f)) : list(coarse ? q.f : q.k)) + "<p>💡 " + q.t + "</p>"; }
  /* Der Knopf wird erst nach einem Moment aktiv, damit ein Doppelklick die Seite nicht überspringt */
  function brief() { if (A.playLeft() <= 0) return spent(); if (G.direkt && G.direkt()) return start(); show("<h1>So steuerst du</h1>" + steuer() + (G.startInfo ? G.startInfo() : "") + '<button class="go" type="button" id="go">Verstanden, los!</button>' + back); $("ov").scrollTop = 0; var ab = Date.now() + 700; $("go").onclick = function () { if (Date.now() > ab) start(); }; }

  /* ---------- Fenster ---------- */
  function show(h) { if (G.titelZu) G.titelZu(); $("bx").innerHTML = h; $("ov").hidden = false; var b = $("bx").querySelector(".go"); if (b) b.focus({ preventScroll: true }); }
  /* ARC.frei = frei teilbare Einzelseite eines Spiels: ohne Rückwege in die Lerngalaxie; der Text in ARC.frei steht statt des Rücklinks im Fenster */
  var back = A.frei ? A.frei : '<a class="lnk" href="' + HOME + '" data-warp-title="' + WT + '" data-warp-ico="' + WI + '">Zurück zu den Spielen</a>';
  if (G.startMenu) back = '<button type="button" class="lnk ti-auf">Zum Startbildschirm</button>' + back;
  /* Zugriff für den eigenen Startbildschirm */
  var SM = { voll: voll, brief: function () { brief(); }, start: function () { start(); }, menu: function () { menu(); }, pause: function () { return mode === "pause"; }, steuer: steuer, how: G.how, home: HOME, warp: 'data-warp-title="' + WT + '" data-warp-ico="' + WI + '"', frei: !!A.frei, lg: !!A.lg,
    ton: function () { audio(); return [ac, bus]; }, laeuft: function () { return !!ac && ac.state === "running" && on; }, fx: fx, klick: function () { audio(); fx("click"); }, an: function () { return on; }, stumm: function () { $("snd").onclick(); }, laut: function (v) { vol = v; if (fb) fb.gain.value = (G.laut || 1) * v; },
    schiff: function () { return A.worn().s || ""; }, frage: A.frage || function (f) { f(); }, get liste() { return A.hsOn() && !A.game(G.id).nohs ? A.BASE + (A.lg ? "/academy/arcade/bestenliste/?lg#" + G.id : "/academy/#bestenliste") : ""; },
    info: function () { var b = A.state().hs[G.id], ac = A.access(G.id); return (b ? "<p>" + (G.recName || "Dein Rekord") + ": <b>" + b.toLocaleString("de-DE") + "</b></p>" : "") + (ac === "test" ? "<p>🎁 <b>Heute gratis zum Testen.</b> Ab morgen kostet ein Spieltag " + A.game(G.id).rent + " ✨.</p>" : "") + (A.lk && !A.game(G.id).nohs && A.state().hp === 1 ? "<p>Du spielst als <b>" + A.hsName() + "</b>.</p>" : "") + minutes(); } };
  function closed() { mode = "closed"; show("<h1>Die Spiele machen Pause</h1><p>Deine Lehrkraft hat sie gerade gesperrt. Dein Stand ist gespeichert.</p><a class=\"go\" href=\"" + HOME + '" data-warp-title="Lerngalaxie Academy">Zur Academy</a>'); }
  /* Spielzeit pro Tag: zählt nur, während wirklich gespielt wird */
  function rest() { var f = A.freeAt(); return (f ? "Ab " + f + " Uhr kannst du ohne Zeitlimit weiterspielen." : "Morgen kannst du weiterspielen.") + " Lernen geht immer, und Lumina sammelst du auch jetzt noch."; }
  var played = 0, warned = false;
  function keep() { if (played > 0) A.addPlay(played); played = 0; }
  function minutes() { var l = A.playLeft(); return l === Infinity ? "" : "<p>Spielzeit heute: noch <b>" + (l < 60 ? "unter 1 Minute" : Math.ceil(l / 60) + " Min.") + "</b>" + (A.freeAt() ? " (ab " + A.freeAt() + " Uhr ohne Limit)" : "") + "</p>"; }
  function spent() { mode = "closed"; show("<h1>⏰ Spielzeit vorbei</h1><p>" + rest() + '</p><a class="go" href="' + HOME + '" data-warp-title="Lumina Station">Zu den Spielen</a>'); }
  function clock(dt) { if (mode !== "play") return; played += dt; if (played < 2) return; keep(); var l = A.playLeft();
    if (l <= 0) return over(); if (l <= 60 && !warned) { warned = true; A.toast("Noch 1 Minute Spielzeit" + (A.freeAt() ? " bis " + A.freeAt() + " Uhr" : " für heute")); } }
  addEventListener("pagehide", keep);
  function menu() { mode = "menu";
    if (A.locked()) return closed();
    if (A.playLeft() <= 0) return spent();
    var ac = A.access(G.id), rt = A.game(G.id).rent, du = A.dust();
    if (ac === "rent") { show("<h1>" + G.title + "</h1><p>Deinen Gratis-Tag hattest du schon. Für <b>" + rt + " Lumina</b> leihst du dir das Spiel für den ganzen heutigen Tag.</p><p>Du hast gerade <b>" + du + " ✨</b></p>" + (du >= rt ? '<button class="go" type="button" id="go">Für heute leihen · ' + rt + " ✨</button>" : "<p><b>Dir fehlen noch " + (rt - du) + " ✨.</b> Eine kleine Übung reicht dafür meistens schon.</p><a class=\"go\" href=\"" + A.BASE + '/academy/#grammatik" data-warp-title="Lerngalaxie Academy">Zu den Übungen</a>') + back);
      if ($("go")) $("go").onclick = function () { if (A.rent(G.id) && !G.startMenu) brief(); else menu(); }; return; }
    if (G.startMenu) { $("ov").hidden = true; return G.startMenu(SM); }
    var b = A.state().hs[G.id]; show("<h1>" + G.title + "</h1><p>" + G.how + "</p>" + (b ? "<p><b>" + (G.recName || "Dein Rekord") + ": " + b + "</b></p>" : "") + (ac === "test" ? "<p>🎁 <b>Heute gratis zum Testen.</b> Ab morgen kostet ein Spieltag " + rt + " ✨.</p>" : "") + (A.lk && !A.game(G.id).nohs && A.state().hp === 1 ? "<p>Du spielst als <b>" + A.hsName() + "</b> und stehst mit deinen Punkten in der Bestenliste.</p>" : "") + minutes() + '<button class="go" type="button" id="go">Los geht’s</button>' + (window.LWApp ? LWApp.knopf() : "") + back); $("go").onclick = brief; }
  function start() { if (A.playLeft() <= 0) return spent(); if (!A.begin(G.id)) return menu(); audio(); voll(); score = 0; zwRek = false; ni = 0; if (G.titelZu) G.titelZu(); G.reset(W, H); $("ov").hidden = true; mode = "play"; startedAt = Date.now(); if (D.activeElement) D.activeElement.blur(); }
  function pause() { if (mode !== "play") return; mode = "pause"; keep(); G.up && G.up(); if (G.pauseBox) return G.pauseBox({ show: show, home: HOME, warp: 'data-warp-title="' + WT + '" data-warp-ico="' + WI + '"', minutes: minutes, go: function () { audio(); $("ov").hidden = true; mode = "play"; } }); show('<h1>Pause</h1><p>Durchatmen. Es geht genau hier weiter.</p>' + (STEU[G.id] ? '<details class="stp"><summary>Steuerung ansehen</summary>' + steuer() + "</details>" : "") + '<button class="go" type="button" id="go">Weiter</button>' + (G.pauseInfo ? G.pauseInfo() : "") + back); $("go").onclick = function () { audio(); voll(); $("ov").hidden = true; mode = "play"; }; }
  $("ps").onclick = pause;
  /* Halt mitten in der Runde mit eigenem Fenster (Sternenhagel: Outro nach Welt 8). Die Punkte werden sofort gesichert, die Uhr steht.
     h = Inhalt mit #go (weiter) und #aus (Runde beenden); false, wenn gerade keine Runde läuft. A.zwischen: eigene Zwischenspeicherung (freie Seite) */
  var zwRek = false;
  function halt(h, weiter) { if (mode !== "play") return false; mode = "pause"; keep(); G.up && G.up(); var n = Math.floor(score);
    if (!(G.probe && G.probe()) && n > 0) { zwRek = (A.zwischen || A.finish)(G.id, n).record || zwRek; if (!A.zwischen) A.hsSend(G.id, n).catch(function () {}); }
    show(h); $("go").onclick = function () { audio(); $("ov").hidden = true; mode = "play"; if (weiter) weiter(); }; $("aus").onclick = function () { audio(); $("ov").hidden = true; mode = "play"; over(); }; return true; }
  /* Kurze Erklärung mitten in der Runde: hält nur an, ohne Punkte zu sichern; h = Inhalt mit #go */
  function hinweis(h, weiter) { if (mode !== "play") return false; mode = "pause"; G.up && G.up(); show(h); $("go").onclick = function () { audio(); $("ov").hidden = true; mode = "play"; if (weiter) weiter(); }; return true; }
  /* Anhalten ohne Fenster (eigene Einblendung des Spiels); liefert die Funktion zum Weiterspielen, null wenn gerade keine Runde läuft */
  function halten() { if (mode !== "play") return null; mode = "pause"; G.up && G.up(); return function () { audio(); mode = "play"; }; }
  function over() { if (mode !== "play") return; mode = "end"; fx("over"); score = Math.floor(score);
    keep();
    var probe = !!(G.probe && G.probe()), r = probe ? { best: score, record: false } : A.finish(G.id, score), out = A.playLeft() <= 0, pts = score, sent = probe ? Promise.resolve(null) : A.hsSend(G.id, pts); sent.catch(function () {}); if (zwRek) r.record = true; zwRek = false;
    setTimeout(function () { if (mode !== "end") return;
      show("<p style=\"margin:0;font-weight:700\">" + (out ? "⏰ Spielzeit vorbei" : r.record && score ? "🏆 Neuer Rekord!" : (G.endTitle && G.endTitle()) || "Runde vorbei") + '</p><div class="big">' + score + '</div><div class="nums"><div><b>' + r.best + '</b>Rekord</div></div>' + (G.endInfo ? G.endInfo() : "") + (out ? "<p>" + rest() + "</p>" : "") + (out ? '<a class="go" href="' + HOME + '" data-warp-title="Lumina Station">Zu den Spielen</a>' : '<button class="go" type="button" id="go">Noch einmal</button>' + back)); if ($("go")) $("go").onclick = start; if (!probe) board(pts, sent); }, G.endDelay || 750); }
  /* Bestenliste: eigener Platz oder (einmal) die Frage, ob man mitmachen möchte */
  function place(el, p) { p.then(function (r) { if (!r || !(A.lk ? r.a : r.k)) { el.remove(); return; } el.innerHTML = "🏆 Diese Woche: " + (A.lk ? "<b>Platz " + r.a.r + "</b> von allen" : "<b>Platz " + r.k.r + "</b> in deiner Klasse" + (r.a ? ", <b>Platz " + r.a.r + "</b> in allen Klassen" : "")) + '<br><a href="' + A.BASE + (A.lg ? "/academy/arcade/bestenliste/?lg#" + G.id : "/academy/#bestenliste") + '" data-warp-title="Bestenliste" data-warp-ico="🏆">Zur Bestenliste</a>'; }).catch(function () { el.textContent = "Keine Verbindung zur Bestenliste. Deine Punkte werden später nachgetragen."; }); }
  function board(n, sent) {
    if (!A.hsOn() || !(n > 0) || A.game(G.id).nohs) return; var ask = A.hsAsk(); if (!ask && A.state().hp !== 1) return;
    var el = D.createElement("div"); el.className = "hsr"; el.setAttribute("role", "status"); $("bx").querySelector(".nums").insertAdjacentElement("afterend", el);
    if (!ask) { el.textContent = "Dein Platz in der Bestenliste …"; return place(el, sent); }
    el.innerHTML = "<b>Möchtest du in die Bestenliste?</b><br>Dann sehen alle Klassen deinen Vornamen, deine Klasse und deine Rekorde.<div><button type=\"button\" class=\"y\">Ja, mitmachen</button><button type=\"button\">Nein, danke</button></div>";
    var b = el.querySelectorAll("button"); b[0].onclick = function () { el.textContent = "Einen Moment …"; place(el, A.hsJoin(G.id, n)); }; b[1].onclick = function () { A.hsNo(); el.textContent = "Alles klar. In der Lumina Station kannst du jederzeit noch einsteigen."; }; }

  /* ---------- Steuerung: Finger, Maus oder Leertaste ---------- */
  cv.addEventListener("pointerdown", function (e) { e.preventDefault(); if (mode === "play") G.down(); });
  ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { if (G.up) G.up(); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "p") return pause(); if ((e.code === "Space" || e.key === "ArrowUp") && mode === "play") { e.preventDefault(); if (!e.repeat) G.down(); } });
  addEventListener("keyup", function (e) { if ((e.code === "Space" || e.key === "ArrowUp") && G.up) G.up(); });
  D.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  D.addEventListener("visibilitychange", function () { if (D.hidden) pause(); });

  var pops = [];
  function tick(dt) { if (mode === "play") G.step(dt); else if (mode === "end" && G.after) G.after(dt); pops = pops.filter(function (p) { p.t -= dt; p.y -= 40 * dt; return p.t > 0; }); }
  function paint() { x.setTransform(k, 0, 0, k, 0, 0); G.draw(x, W, H, mode);
    x.textAlign = "center"; x.font = "700 24px Space,sans-serif"; pops.forEach(function (p) { x.globalAlpha = Math.min(1, p.t * 2); x.fillStyle = p.c || "#b55824"; x.fillText(p.s, p.x, p.y); }); x.globalAlpha = 1;
    var s = Math.floor(score); if (s !== shown) $("sc").textContent = shown = s; }
  function loop(t) { var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock(dt); if (G.fit) { avg += (dt - avg) * .08; watch(dt); if (Math.abs(dt - avg) < .006) dt = avg; } if (G.smooth) { avg += (dt - avg) * .08; if (Math.abs(dt - avg) < .006) dt = avg; } for (var n = Math.ceil(dt / .017) || 1, i = 0; i < n; i++) tick(dt / n); music(); if (!(G.verdeckt && G.verdeckt())) paint(); requestAnimationFrame(loop); }
  G.reset(W, H); menu(); requestAnimationFrame(loop);
  setTimeout(function () { A.pull().catch(function () {}); }, 400);
  var guard = function () { A.checkLock().then(function (z) { if (z && mode !== "closed") closed(); }); }; guard(); setInterval(function () { if (!D.hidden) guard(); }, 45000);
  return { over: over, halt: halt, halten: halten, hinweis: hinweis, fx: fx, add: function (n) { score += n; }, pop: function (s, px, py, c) { pops.push({ s: s, x: px, y: py, t: .9, c: c }); }, get score() { return score; }, get mode() { return mode; } };
};
