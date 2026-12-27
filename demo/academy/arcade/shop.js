/* Lerngalaxie Academy – Reiter „Lumina Station“ (intern „arcade“): Outfits, Welten, Raumschiffe, Titel und Spiele gegen Lumina.
   Die Spielkarten kommen aus academy/index.html (gamesHtml), alles andere von hier und ist nur Optik.
   Artikel, Preise und Regeln: core.js (SHOP) · Welten: /academy/design/look.js · Raumschiffe: ships.js */
window.ACA_SHOP = (function () {
  "use strict";
  var D = document, ART = "/academy/design/art/shop/", cat = "o", trying = null, back = 0, raf = 0;
  var $ = function (i) { return D.getElementById(i); }, sfx = function (n) { try { LW.sfx[n](); } catch (e) {} };
  var CATS = [["o", "Outfits", "Neue Kleidung für den Astronauten oben im Himmel."], ["w", "Welten", "Tauscht den Himmel oben und die Landschaft unten auf der Seite aus."], ["t", "Titel", "Steht oben auf der Seite unter deinem Namen."], ["g", "Spiele", "Der erste Tag mit jedem Spiel ist gratis. Danach leihst du es dir für ein paar ✨ einen ganzen Tag lang."], ["h", "Bestenliste", "Wer hat die meisten Punkte in den Spielen der Lumina Station?"]];
  /* Modelle je Spiel: Art → Spiel, Name der Abteilung */
  var MOD = { k: ["kometenritt", "Kometen"], s: ["sternenhagel", "Raumschiffe"], z: ["zuckersturz", "Süßigkeiten"], b: ["station-schabernack", "Avatare"], i: ["imbiss", "Buden"], l: ["paper-garden", "Lichtspuren"], c: ["neon-drift", "Autos"] };
  var ORIG = { o: "Original-Anzug", w: "Original-Welt", s: "Original-Schiff", t: "Ohne Titel", k: "Juno", z: "Naschmischung", b: "Putzroboter", i: "Original-Bude", l: "Goldlicht", c: "Roter Blitz" };
  var PAL = { 0: "#0b0b1e", 1: "#1d2b53", 2: "#7e2553", 5: "#5f574f", b: "#00e436", d: "#83769c", e: "#ff77a8", f: "#ffccaa", g: "#2b2a6b", k: "#3d3f6e", n: "#c56cf0", o: "#6a2fb5", 3: "#008751", 4: "#ab5236", 6: "#c2c3c7", 7: "#fff1e8", 8: "#ff004d", 9: "#ffa300", a: "#ffec27", c: "#29adff", h: "#12c2b0", i: "#065ab5", j: "#99003a", l: "#7dffb0", m: "#742f29", p: "#8fd4ff", q: "#454b63", r: "#8a90ab" };
  var KA = "/academy/arcade/kometenritt/art/";
  var COIN = '<i class="coin" role="img" aria-label="Lumina">✨</i>';

  /* ---------- Raumschiff zeichnen (wie PX.spr) ---------- */
  function ship(key) { return px((ACA_SHIPS[key] || ACA_SHIPS[""]).trim().split("\n").map(function (l) { l = l.trim(); return l + l.split("").reverse().join("").slice(1); })); }
  function px(L, pal) {
    var P = Object.assign({}, PAL, pal), c = D.createElement("canvas"); c.width = L[0].length + 2; c.height = L.length + 2; var x = c.getContext("2d");
    [1, 0].forEach(function (o) { L.forEach(function (l, y) { for (var i = 0; i < l.length; i++) { var q = P[l[i]]; if (!q || l[i] === ".") continue; x.fillStyle = o ? PAL[0] : q; if (o) { x.fillRect(i, y + 1, 3, 1); x.fillRect(i + 1, y, 1, 3); } else x.fillRect(i + 1, y + 1, 1, 1); } }); });
    return c; }
  function rows(t) { return t.trim().split("\n").map(function (l) { return l.trim(); }); }
  /* Modell eines Spiels als kleines Pixelbild */
  function model(k, key) {
    if (k === "s") return ship(key); var m = ACA_MODELS[k][key] || ACA_MODELS[k][""];
    if (k === "b") { var b = ACA_MODELS.bot(m, 0); return px(rows(b.txt), b.pal); }
    var c = D.createElement("canvas"), x = c.getContext("2d"), i;
    c.width = 42; c.height = 30; x.fillStyle = PAL[0]; x.fillRect(0, 0, 42, 30); x.fillStyle = "#3b1d4f"; x.fillRect(1, 5, 40, 14); x.fillStyle = "#ffb36b"; x.fillRect(7, 14, 4, 4); x.fillRect(19, 13, 4, 5); x.fillRect(31, 14, 4, 4);
    for (i = 0; i < 40; i++) { var q = m.m[Math.floor(i / 5) % m.m.length]; x.fillStyle = q[0]; x.fillRect(i + 1, 1, 1, 7 + (i % 5 > 0 && i % 5 < 4 ? 1 : 0)); x.fillStyle = q[1]; x.fillRect(i + 1, 7, 1, 1 + (i % 5 > 0 && i % 5 < 4 ? 1 : 0)); x.fillStyle = m.t[Math.floor(i / 4) % 2]; x.fillRect(i + 1, 20, 1, 4); x.fillStyle = m.t[1 - Math.floor(i / 4) % 2]; x.fillRect(i + 1, 24, 1, 4); }
    x.fillStyle = "#8a90ab"; x.fillRect(1, 18, 40, 2); x.fillStyle = m.k; x.fillRect(1, 28, 40, 1); return c; }
  var urls = {}; function modelImg(k, key) { var n = k + "." + key, u = urls[n]; if (!u) { var c = model(k, key); u = urls[n] = [c.toDataURL(), c.width]; } return '<img src="' + u[0] + '" alt="" style="width:' + u[1] * (k === "i" ? 3.5 : k === "b" ? 7 : 5.5) + 'px">'; }

  /* Zuckersturz: Süßigkeiten aus steine.js */
  function candy(key) { var n = "z." + key; return urls[n] || (urls[n] = ZS_STEINE.piece(key).toDataURL()); }

  function pic(k, key, title) {
    if (k === "o") return '<span class="sp po"><img src="' + (key ? ART + "o-" + key + "-s.webp" : "/academy/design/art/motion/astronaut.webp") + '" alt="" loading="lazy" decoding="async"' + (key ? "" : ' class="or"') + "></span>";
    if (k === "w") return '<span class="sp pw"><img src="' + (key ? ART + "w-" + key + "-himmel-s.webp" : "/academy/design/art/sky.webp") + '" alt="" loading="lazy" decoding="async">' + '<img src="' + (key ? ART + "w-" + key + "-land-s.webp" : "/academy/design/art/surface.webp") + '" alt="" loading="lazy" decoding="async">' + "</span>";
    if (k === "k") return '<span class="sp pk"><img src="' + KA + "schweif" + (/^(rosen|amethyst|smaragd|nacht)$/.test(key) ? "-" + key : "") + '.webp" alt="" loading="lazy"><img src="' + KA + "juno" + (key ? "-" + key : "") + '.webp" alt="" loading="lazy"></span>';
    if (k === "l") { var q = ACA_MODELS.l[key] || ACA_MODELS.l[""], S = function (r, f) { return '<path d="M14 88 Q80 ' + (58 - r) + ' 186 22 Q92 ' + (70 + r) + ' 14 88Z" fill="' + f + '"/>'; }; return '<span class="sp pw pl" style="position:relative"><img src="/academy/arcade/paper-garden/art/quer.webp" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover"><svg viewBox="0 0 200 110" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">' + S(9, q[2]) + S(3, q[1]) + S(-3, q[0]) + "</svg></span>"; }
    if (k === "c") return '<span class="sp pc" style="background:linear-gradient(#a9cdec,#e6f0f8 52%,#7c8798 53%,#59627a)"><img src="/academy/arcade/neon-drift/autos/' + (key || "original") + '.webp?v=2" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain"></span>';
    if (k === "z") return '<span class="sp pz" style="display:grid;place-items:center"><img src="' + candy(key) + '" alt="" style="width:auto;height:auto;max-width:86%;max-height:92%"></span>';
    if (MOD[k]) return '<span class="sp ps">' + modelImg(k, key) + "</span>";
    return '<span class="sp pt"><span><b>' + ACA.esc(name()) + "</b><i>" + (key ? ACA.esc(title) : "&nbsp;") + "</i></span></span>"; }
  function name() { var m = window.ACATrack && ACATrack.me && ACATrack.me(); return m && m.n ? m.n : "Dein Name"; }

  /* Was steht auf dem Kaufknopf bzw. was fehlt noch? */
  function lack(x) { var w = ARC.why(x.id); return w === "gold" ? "Erst " + ARC.GOLD_DUST + " Lumina verdienen (" + ARC.earned() + "/" + ARC.GOLD_DUST + ")" : w === "dust" ? "Noch " + (x.cost - ARC.dust()) + " ✨" : ""; }
  function buttons(x, inBar) {
    if (x.soon) return '<span class="badge closed">Kommt bald</span>';
    if (ARC.owns(x.id)) return ARC.worn()[x.kind] === x.key ? '<span class="badge">Ausgewählt</span>' : '<button type="button" class="sb pri" data-wear="' + x.id + '">Auswählen</button>';
    var l = lack(x); return l ? '<span class="miss">' + l + "</span>" : '<button type="button" class="sb pri" data-buy="' + x.id + '">Holen' + (inBar ? " · " + x.cost + " " + COIN : "") + "</button>"; }
  function tile(x) { var on = ARC.worn()[x.kind] === x.key, own = ARC.owns(x.id);
    return '<article class="sitem' + (x.gold ? " gold" : "") + (on ? " on" : "") + (x.soon ? " soon" : "") + '" data-id="' + x.id + '">' + pic(x.kind, x.key, x.title) + "<h3>" + ACA.esc(x.title) + '</h3><p class="pr">' + (own && !ARC.teacher ? "Gehört dir" : x.cost + " " + COIN + (x.gold ? " · nur mit " + ARC.GOLD_DUST + " verdienten Lumina" : "")) + '</p><div class="sf">' + (x.soon || on ? "" : '<button type="button" class="sb" data-try="' + x.id + '">' + (MOD[x.kind] ? "Ansehen" : "Anprobieren") + "</button>") + buttons(x) + "</div></article>"; }
  function count(q) { var all = ARC.SHOP.filter(function (x) { return x.kind === q; }); return all.filter(function (x) { return ARC.owns(x.id); }).length + "/" + all.length; }
  function html(games) {
    var mo = MOD[cat], main = mo ? "g" : cat, c = CATS.find(function (q) { return q[0] === main; }), w = ARC.worn(), s = ARC.state();
    if (cat === "h" && !ARC.hsOn()) { cat = main = "g"; c = CATS[3]; mo = null; }
    var tabs = CATS.filter(function (q) { return q[0] !== "h" || ARC.hsOn(); }).map(function (q) { return '<button type="button" class="sc' + (q[0] === "g" ? " play" : q[0] === "h" ? " best" : "") + '" data-cat="' + q[0] + '" aria-pressed="' + (q[0] === main) + '">' + (q[0] === "g" ? '<img src="/academy/design/art/arcade-joystick.webp" alt="" width="34" height="34">' : q[0] === "h" ? '<span aria-hidden="true">🏆</span> ' : "") + q[1] + (ARC.teacher || q[0] === "g" || q[0] === "h" ? "" : " <small>" + count(q[0]) + "</small>") + "</button>"; }).join("");
    if (cat === "g") return '<section class="shop" aria-label="Lumina Station"><div class="shead"><div class="scs" role="group" aria-label="Abteilung">' + tabs + '</div><p style="margin-bottom:0">' + c[2] + "</p></div></section>" + games();
    if (cat === "h") return '<section class="shop" aria-label="Lumina Station"><div class="shead"><div class="scs" role="group" aria-label="Abteilung">' + tabs + "</div><p>" + c[2] + "</p></div>" + ACA_HS.html() + "</section>";
    var o0 = !w[cat], orig = '<article class="sitem' + (o0 ? " on" : "") + '" data-id="' + cat + '.">' + pic(cat, "", "") + "<h3>" + ORIG[cat] + '</h3><p class="pr">Immer kostenlos</p><div class="sf">' + (o0 ? '<span class="badge">Ausgewählt</span>' : '<button type="button" class="sb pri" data-wear="' + cat + '.">Auswählen</button>') + "</div></article>";
    return '<section class="shop" aria-label="Lumina Station"><div class="shead"><div class="scs" role="group" aria-label="Abteilung">' + tabs + "</div>" + (mo ? '<div class="mhead"><button type="button" class="sb" data-cat="g">← Alle Spiele</button><h2>' + mo[1] + " für " + ACA.esc(ARC.game(mo[0]).title) + "</h2></div>" : "") + "<p>" + (mo ? "Nur fürs Auge: Alle Modelle spielen sich genau gleich." : c[2]) + (ARC.teacher ? " Du kannst alles kostenlos ausprobieren. Es gilt nur in diesem Tab." : "") + "</p>" +
      (!ARC.teacher && !s.code && s.by.length ? '<p class="sn">Tipp: Erstelle oben einen Code. Damit hast du deine Sachen auch auf anderen Geräten.</p>' : "") + '</div><div class="sgrid' + (cat === "w" ? " wide" : "") + '">' + orig + ARC.SHOP.filter(function (x) { return x.kind === cat; }).map(tile).join("") + "</div></section>"; }

  /* Knopf auf der Spielkarte: zu den Modellen dieses Spiels */
  function modelBtn(id) { var k = Object.keys(MOD).find(function (q) { return MOD[q][0] === id; }); return k ? '<button type="button" class="sb mod" data-cat="' + k + '">' + MOD[k][1] + (ARC.teacher ? "" : " <small>" + count(k) + "</small>") + "</button>" : ""; }

  /* ---------- Titel unter dem Namen ---------- */
  function title() { var k = trying && trying.kind === "t" ? trying.key : ARC.worn().t, x = k && ARC.item("t." + k); return x ? x : null; }
  function paint() {
    var x = title(), chip = $("mechip"), nm = chip && !chip.hidden && chip.querySelector(".nm");
    [$("helloTxt"), nm].forEach(function (el) { if (!el) return; var t = el.querySelector(".ttl"); if (!x) { if (t) t.remove(); return; } if (!t) { t = D.createElement("i"); t.className = "ttl"; el.appendChild(t); } if (t.textContent !== x.title) t.textContent = x.title; t.classList.toggle("gold", x.gold); });
    var h = $("hello"); if (h) h.classList.toggle("hasme", !!nm); }

  /* ---------- Anprobe auf der echten Seite ---------- */
  function calm() { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }
  function bar() {
    var b = $("trybar"); if (!trying) { if (b) b.remove(); return; }
    if (!b) { b = D.createElement("div"); b.id = "trybar"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "Anprobe"); D.body.appendChild(b); b.addEventListener("click", click); }
    b.className = (ARC.DEMO ? "demo" : "") + (scrollY < 200 ? "" : " up"); b.innerHTML = "<span>Anprobe: <b>" + ACA.esc(trying.title) + "</b></span>" + (trying.kind === "w" ? '<button type="button" class="sb" data-look="1">' + (scrollY < 200 ? "Landschaft zeigen" : "Himmel zeigen") + "</button>" : "") + buttons(trying, true) + '<button type="button" class="sb" data-stop="1">Zurück zur Station</button>'; }
  function start(x) { if (x.kind === "s") return hangar(x); if (MOD[x.kind]) return look(x); if (!trying) back = scrollY; trying = x; ACA_LOOK.preview(x.kind, x.key); paint(); bar(); scrollTo({ top: 0, behavior: calm() }); setTimeout(function () { var f = D.querySelector("#trybar button"); if (f) f.focus({ preventScroll: true }); }, 60); }
  function stop(stay) { if (!trying) return; var id = trying.id; trying = null; ACA_LOOK.preview(null); paint(); bar(); if (!stay) { scrollTo({ top: back, behavior: calm() }); focus(id); } }
  addEventListener("scroll", function () { var l = trying && D.querySelector("#trybar [data-look]"); if (l) { var t = scrollY < 200 ? "Landschaft zeigen" : "Himmel zeigen"; if (l.textContent !== t) l.textContent = t; $("trybar").classList.toggle("up", scrollY >= 200); } }, { passive: true });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && trying && !D.querySelector("dialog[open]")) stop(); });
  function focus(id) { var b = D.querySelector('.sitem[data-id="' + id + '"] button'); if (b) b.focus({ preventScroll: true }); }

  /* ---------- Fenster: Eintauschen bestätigen, Raumschiff ansehen ---------- */
  function dlg(h) { var d = $("shopdlg"); if (!d) { d = D.createElement("dialog"); d.id = "shopdlg"; D.body.appendChild(d); d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-x]")) return d.close(); click(e); }); d.addEventListener("close", function () { cancelAnimationFrame(raf); }); }
    d.innerHTML = h; if (!d.open) d.showModal(); return d; }
  function ask(x) { cancelAnimationFrame(raf); sfx("pop");
    dlg('<div class="' + (x.gold ? "gold" : "") + '">' + pic(x.kind, x.key, x.title) + "<h2>„" + ACA.esc(x.title) + "“ holen?</h2><p>Das kostet <b>" + x.cost + " Lumina</b>. Danach hast du noch " + (ARC.dust() - x.cost) + '. „' + ACA.esc(x.title) + '“ gehört dir dann für immer.</p><div class="sf"><button type="button" class="sb" data-x="1">Abbrechen</button><button type="button" class="sb pri" data-yes="' + x.id + '">Ja, holen</button></div></div>'); }
  function look(x) { cancelAnimationFrame(raf); dlg('<div class="big">' + pic(x.kind, x.key, x.title) + "</div><h2>" + ACA.esc(x.title) + "</h2><p>So sieht es im Spiel " + ACA.esc(ARC.game(MOD[x.kind][0]).title) + ' aus.</p><div class="sf"><button type="button" class="sb" data-x="1">Schließen</button>' + buttons(x, true) + "</div>"); }
  function hangar(x) {
    var d = dlg('<canvas class="hangar" width="160" height="110" aria-label="' + ACA.esc(x.title) + ' im Flug"></canvas><h2>' + ACA.esc(x.title) + '</h2><p>So fliegt es im Spiel Sternenhagel.</p><div class="sf"><button type="button" class="sb" data-x="1">Schließen</button>' + buttons(x, true) + "</div>"), c = d.querySelector("canvas").getContext("2d"), im = ship(x.key), t0 = performance.now(), still = calm() === "auto";
    cancelAnimationFrame(raf);
    (function loop(n) { var t = still ? 1 : (n - t0) / 1000; c.fillStyle = "#0b0b1e"; c.fillRect(0, 0, 160, 110);
      for (var i = 0; i < 46; i++) { var v = 14 + i % 3 * 22; c.fillStyle = ["#4b4f8f", "#8f98d8", "#fff"][i % 3]; var h = Math.sin(i * 12.9898) * 43758.5453, g = Math.sin(i * 78.233) * 24634.6345; c.fillRect(Math.floor((h - Math.floor(h)) * 160), Math.floor(((g - Math.floor(g)) * 114 + t * v) % 114) - 2, 1, 1 + i % 3); }
      var X = Math.round(80 + Math.sin(t * 1.1) * 38), Y = Math.round(78 + Math.sin(t * 1.7) * 5);
      for (i = 0; i < 5; i++) { var y = Y - 12 - (t * 130 + i * 22) % 110; c.fillStyle = "#ffa300"; c.fillRect(X - 1, Math.round(y), 3, 6); c.fillStyle = "#fff1e8"; c.fillRect(X, Math.round(y) - 1, 1, 5); }
      c.fillStyle = Math.floor(t * 24) % 2 ? "#ffec27" : "#ffa300"; c.fillRect(X - 1, Y + 8, 3, 3 + Math.floor(t * 18) % 3); c.drawImage(im, X - 8, Y - 9);
      if (!still && d.open) raf = requestAnimationFrame(loop); })(t0); }

  /* ---------- Fenster „Lumina erklärt“ (Knopf oben in der Lumina Station). Werte kommen aus core.js, bleiben also immer aktuell ---------- */
  function explain() {
    var V = ARC.VALUES, L = ARC.LEVELS, r = ARC.GAMES.map(function (g) { return g.rent; }), lo = Math.min.apply(0, r), hi = Math.max.apply(0, r);
    var row = function (img, t, sub, n) { return '<li><img src="/academy/design/art/' + img + '.webp" alt="" width="52" height="52" loading="lazy"><span><b>' + t + "</b><small>" + sub + '</small></span><strong>' + n + " " + COIN + "</strong></li>"; };
    cancelAnimationFrame(raf); sfx("pop");
    var d = dlg('<div class="lx"><h2 tabindex="-1">Lumina erklärt</h2><p>Lumina ✨ bekommst du nur fürs Lernen. Sie werden automatisch gutgeschrieben, wenn du mit deinem Namen angemeldet bist.</p>' +
      "<h3>Große Aufgaben</h3><ul>" +
      row("chest", "Escape Room schaffen", "Ab 15 Minuten Spielzeit. Noch einmal gespielt: " + V.x[1] + " ✨", V.x[0]) +
      row("typewriter", "Schreibauftrag abgeben", "Einmal pro Auftrag", V.w[0]) +
      row("analysis", "Ganzen Text im Trainer schreiben", "Mit Rückmeldung, zum Beispiel im Text Analysis Trainer oder im Mediation Trainer", V.a[0]) +
      row("listening", "Hörverstehen lösen", "Im Abi Simulator bei den Technik-Prüfungen, ab 50 % richtig", V.a[0]) +
      "</ul><h3>Kleine Übungen</h3><ul>" +
      row("voyager", "Vokabeltest machen", "Ab 50 % richtig: " + V.t[0] + " ✨, ab 80 %: " + (V.t[0] + V.t[1]) + " ✨", V.t[0] + "–" + (V.t[0] + V.t[1])) +
      row("summary", "12 Wörter richtig können", "Im Vocab Voyager. Beim selben Thema danach je " + V.v[1] + " ✨", V.v[0]) +
      row("stardust", "Tagesziel im Vocab Voyager", "Einmal am Tag", V.d[0]) +
      row("grammar", "10 Grammatiksätze lösen", "Leicht " + L[0][0] + ", mittel " + L[1][0] + ", schwer " + L[2][0] + " ✨. Beim selben Thema und Level danach weniger", L[0][0] + "–" + L[2][0]) +
      row("dojo", "Trainer-Station oder Dojo-Gürtel", "Jede Aufgabe zählt einmal", V.b[0]) +
      row("fighters", "Word Fighters spielen", "Einmal am Tag", V.b[0]) +
      '</ul><p class="lh">Kleine Übungen bringen zusammen höchstens <b>' + ARC.SMALL_DAY + " ✨ am Tag</b>. Was darüber liegt, bekommst du am nächsten Tag.</p>" +
      "<h3>Gut zu wissen</h3><p><b>Team-Code:</b> Am Ende eines Escape Rooms erscheint ein Code. Löst ihn hier in der Station ein, dann bekommen alle im Team ihre Lumina.</p>" +
      "<p><b>Ausgeben:</b> Outfits, Welten, Titel und Spielfiguren gehören dir für immer. Ein Spiel leihst du für " + lo + " bis " + hi + " ✨ einen Tag lang, der erste Tag ist gratis.</p>" +
      "<p><b>Keine Lumina</b> gibt es fürs Spielen in der Station und für eigene Vokabelthemen.</p>" +
      (ARC.hsOn() ? "<p><b>Bestenliste:</b> Wenn du mitmachst, stehen deine Rekorde aus den Spielen in der Bestenliste. Du kannst jederzeit wieder aussteigen.</p>" : "") +
      '<div class="sf"><button type="button" class="sb pri" data-x="1">Alles klar</button></div></div>');
    d.scrollTop = 0; d.setAttribute("aria-label", "Lumina erklärt"); d.querySelector("h2").focus({ preventScroll: true });
  }

  function click(e) {
    if (ACA_HS.click(e)) return true;
    var b = e.target.closest("button"); if (!b) return false; var q = b.dataset, x = ARC.item(q.try || q.buy || q.wear || q.yes || "");
    if (q.cat) { cat = q.cat; sfx("tap"); redraw(); var n = D.querySelector('.sc[data-cat="' + cat + '"]'); if (n) n.focus({ preventScroll: true }); }
    else if (q.try) { sfx("pop"); start(x); }
    else if (q.buy) ask(x);
    else if (q.yes) { var dl = $("shopdlg"); dl.close(); if (!ARC.buy(q.yes)) { ARC.toast("Das hat nicht geklappt. Schau auf deine Lumina."); return true; } sfx("jingle"); ARC.toast("„" + x.title + "“ gehört jetzt dir! 🎉"); done(x.id); }
    else if (q.wear) { if ($("shopdlg") && $("shopdlg").open) $("shopdlg").close(); ARC.wear(q.wear.charAt(0), q.wear.slice(2)); sfx("good"); done(q.wear); }
    else if (q.look) scrollTo({ top: scrollY < 200 ? D.documentElement.scrollHeight : 0, behavior: calm() });
    else if (q.stop) stop();
    else return false;
    return true; }
  function done(id) { if (trying) stop(true); sync(); focus(id); }
  function sync() { ACA_LOOK.sync(); paint(); if (trying) bar(); }
  var redraw = function () {};
  return { html: html, cat: function () { return cat; }, show: function (c) { cat = c; }, playing: function () { return cat === "g" || !!MOD[cat]; }, modelBtn: modelBtn, explain: explain, click: click, sync: sync, paint: paint, stop: stop, onDraw: function (f) { redraw = f; ACA_HS.onDraw(function () { if (cat === "h") f(); }); } };
})();
