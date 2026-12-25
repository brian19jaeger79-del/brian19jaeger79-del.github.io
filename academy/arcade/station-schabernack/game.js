/* Station Schabernack – ein kleiner Putzroboter will raus, der Bordcomputer hat andere Pläne. 24 Räume mit Fallen in drei Etappen, 10 Ersatzroboter.
   Etappen (STG): Räume 1–12 Station, 13–18 Maschinendeck, 19–24 Kommandobrücke. Wer Raum 12 oder 18 schafft, darf danach dort einsteigen (ARC.stage).
   Raum = 24 × 13 Felder zu 10 Pixeln (höhere Räume scrollen mit). # fest · a–m bewegliche Gruppen · n–q Laufbänder · 1–5 Stacheln unten · 6–9 Stacheln oben
   S Start · D Tür · F falsche Tür · C Kiste · T Geschütz. „go“ läuft in jedem Schritt und löst die Gemeinheiten aus.
   „x“ liefert die Extras eines Raums (Variable X), Einheiten in Pixeln: belts {n: Tempo} · beams Lichtschranken {x, y0, y1, per, on, ph} oder von Hand {m: 0 aus, 1 Warnung, 2 an}
   springs Trampoline {x, y, p} · ports Teleporter {x, y, tx, ty, c} · lava {y, v, wait} · shad Schatten [{del}] · btn Schalter {x, y} · beat {h, a, b} Taktblöcke · gates Türen {x, y, n, ok}
   ice: glatter Boden · vvv: Springen kippt die Schwerkraft · boss2: großes Finale. */
(function () {
  "use strict";
  var V = PX.V, rnd = PX.rnd, S = PX.spr, on = PX.on, RW = 240, RH = 130, U = 10;
  var BP = { pal: { w: "#fff1e8", s: "#8a90ab", y: "#29adff" } };
  var MO = (window.ACA_MODELS && window.ARC && ACA_MODELS.b[ARC.worn().b]) || null; /* gewählter Avatar, siehe modelle.js */
  function bot(l) { if (MO) { var m = ACA_MODELS.bot(MO, l); return S(m.txt, { pal: m.pal }); } return S("\n....a....\n....s....\n.wwwwwww.\nwwsssssws\nwsyy7yy7s\nwsyyyyyys\nwwsssssss\n.99aaa99.\n.9w9aa9s.\n" + l, BP); }
  var B0 = bot(".999999..\n.qq..qq..\n.rr..rr..\n"), B1 = bot(".999999..\nqq....qq.\nr......rr\n"), B2 = bot(".999999..\n..qqqq...\n..rrr....\n"), BJ = bot(".999999..\nqqq..qqq.\n.........\n");
  var DOOR = S(`
.kkkkkkkkkk.
kqrrrrrrrrqk
kr66666666rk
kr6qqqqqq6rk
kr6qccccq6rk
kr6qcp7cq6rk
kr6qccccq6rk
kr6qqqqqq6rk
kr66655666rk
kr66655666rk
kr66655666rk
kr66b55b66rk
kr66b55b66rk
kr66655666rk
kr69955996rk
kr99a55a99rk
kr66655666rk
kqrrrrrrrrqk
`), DFAKE = S(`
.kkkkkkkkkk.
kqrrrrrrrrqk
kr66666666rk
kr6qqqqqq6rk
kr6q8cc8q6rk
kr6qcp7cq6rk
kr6qc88cq6rk
kr6qqqqqq6rk
kr66655666rk
kr66655666rk
kr66655666rk
kr66b55b66rk
kr66b55b66rk
kr66655666rk
kr69955996rk
kr99a55a99rk
kr66655666rk
kqrrrrrrrrqk
`), TUR = S(`
.....rrrr..
....r6666r.
qqqqr6886q.
66668a88q6.
qqqqr6886q.
....rqqqqr.
...kkrrrkk.
..kqqrrrqqk
..kqqqqqqqk
`), CRATE = S(`
4444444444
4ffffffff4
4f944449f4
4f49449454
4f44994454
4f44994454
4f49449454
4f94444954
4555555554
4444444444
`, { ol: null }), CORE = S(`
......kkkk
...kkkqqqq
..kqqrrrrr
.kqrr66666
.kqr66jjjj
kqrr6j8888
kqr6j88eee
kqr6j8e777
kqr6j8e700
kqr6j8e700
kqr6j8e777
kqr6j88eee
kqrr6j8888
.kqr66jjjj
.kqrr66666
..kqqrrrrr
...kkkqqqq
......kkkk
`, { mir: 1 }), ROLL = PX.planet(26, ["#1d2b53", "#0f6a8a", "#12a8b0", "#5fe0c8", "#d8fff0"], { seed: 3 });
  function TALL(n, spec) { var o = []; for (var y = 0; y < n; y++) { var l = (y === 0 || y === n - 1 ? "########################" : "#......................#").split(""); (spec[y] || []).forEach(function (q) { for (var x = q[0]; x <= q[1]; x++) l[x] = q[2]; }); o.push(l.join("")); } return o; }
  function M(r) { var o = []; for (var y = 0; y < 13; y++) o.push(r[y] || (y === 0 || y > 9 ? "########################" : "#......................#")); return o; }
  var FL = 100;
  var LV = [
    { say: "Willkommen! Die Tür ist rechts. Alles ist sicher.", map: M({ 9: "#.S..................D.#", 10: "##########aaaa##########", 11: "##########aaaa##########", 12: "##########aaaa##########" }), go: function (L) { once("a", P.x > 91, function () { mv("a", 0, 90, 240); talk("Hoppla. Der Boden war nur geliehen."); }); } },
    { say: "Bitte einfach geradeaus gehen.", map: M({ 9: "#.S....11....22....33D.#" }), go: function () { once("1", P.x > 48, function () { sp(1, 1); }); once("2", P.x > 107, function () { sp(2, 1); }); once("3", P.x > 163, function () { sp(3, 1); talk("Frisch geschliffen!"); }); } },
    { say: "Diese Tür mag dich nicht besonders.", map: M({ 9: "#...........S........D.#", 10: "########aaa#############", 11: "########aaa#############", 12: "########aaa#############" }), go: function (L) {
      once("1", P.x > 172, function () { door(20, 380); talk("Huch! Sie ist schüchtern."); }); once("2", L.f["1"] && P.x < 128, function () { mv("a", 0, 90, 260); }); once("3", L.f["1"] && P.x < 56, function () { door(210, 380); talk("Fast! Noch einmal quer durch den Raum."); }); } },
    { say: "Vorsicht, die Decke ist müde.", map: M({ 1: "#....aaa...bbb...ccc...#", 2: "#....aaa...bbb...ccc...#", 3: "#....aaa...bbb...ccc...#", 9: "#.S..................D.#" }), go: function () { crush("a", P.x > 34, 0); crush("b", P.x > 94, 0); crush("c", P.x > 150, .22); if (P.x > 60) talkOnce("Die war aber auch schwer."); } },
    { say: "Die Plattformen sind geprüft. Von mir.", map: M({ 7: "#..........bbb.........#", 9: "#S...aaa.......ccc...D.#", 10: "####................####", 11: "####................####", 12: "####................####" }), go: function (L) {
      stand("a", .3, function () { mv("a", 0, 80, 110); }); once("b", P.x > 78 && !P.gr, function () { mv("b", 12, 0, 60); }); stand("b", .5, function () { mv("b", 0, 90, 90); }); once("c", P.x > 128 && !P.gr, function () { mv("c", -6, 6, 60); }); stand("c", .28, function () { mv("c", 0, 80, 170); talk("Prüfung nicht bestanden."); }); } },
    { say: "Neu: dein Putz-Laser! Bitte nur für Schmutz.", map: M({ 6: "#.............C........#", 7: "#.............C........#", 8: "#........C....C........#", 9: "#.S......C....C....T.D.#", 1: "#.............#........#", 2: "#.............#........#", 3: "#.............#........#", 4: "#.............#........#", 5: "#.............#........#" }), go: function (L) { once("t", turrets.length === 1 && turrets[0].hp <= 0, function () { turrets.push({ x: 20, y: 20, ty: FL - 9, d: 1, hp: 3, cd: 1.1, vy: 0 }); talk("Überraschung! Hinter dir!"); }); } },
    { say: "Wartung: Links und rechts sind vertauscht.", inv: 1, map: M({ 9: "#.S................11D.#", 10: "########..####...#######", 11: "########..####...#######", 12: "########..####...#######" }), go: function () { once("1", P.x > 163, function () { sp(1, 1); }); } },
    { say: "Tür 1: Ausgang. Tür 2: Müllpresse. Oder umgekehrt?", map: M({ 9: "#.S.........F........D.#", 10: "################aaa#####", 11: "################aaa#####", 12: "################aaa#####" }), go: function () { once("f", P.x > 78 && P.x < 125, function () { fake.tx = fake.x - 22; }); once("a", P.x > 151, function () { mv("a", 0, 90, 240); talk("Der Weg gehört auch zur Müllpresse."); }); } },
    { say: "Die Schwerkraft macht gerade Pause.", map: M({ 1: "#............66........#", 9: "#.S.......11111111...D.#" }), vis: [1, 6], go: function (L) { once("g", P.x > 70, function () { flip(-1); PX.fx("power"); talk("Hui! Bitte nicht aus dem Fenster fallen."); }); once("h", P.x > 183, function () { flip(1); PX.fx("power"); }); } },
    { say: "Putzzeit! Die Walze kommt gleich.", roll: 1, map: M({ 8: "#...........C..........#", 9: "#..S........C...11...D.#", 10: "#######..###############", 11: "#######..###############", 12: "#######..###############" }), go: function (L) { once("1", P.x > 132, function () { sp(1, 1); }); if (L.t > .5 && roll) { roll.x += 80 * step1; roll.on = true; } } },
    { say: "Stromsparmodus. Nichts ist gefährlich. Ehrlich.", dark: 1, map: M({ 9: "#.S........11........D.#", 10: "######..#######..#######", 11: "######..#######..#######", 12: "######..#######..#######" }), vis: [1], go: function (L) { once("d", P.x > 188, function () { door(20, 900); L.lit = 1.4; talk("BUH! Die Tür war gar nicht da."); PX.fx("warn"); }); if (L.lit > 0) L.lit -= step1; } },
    { say: "GENUG! Jetzt räumt der Chef persönlich auf.", boss: 1, map: M({ 7: "#........aaa...........#", 9: "#.S..1111.....2222.....#" }), go: function (L) { if (!core || core.hp <= 0) { sp(1, 0); sp(2, 0); return; } var c = L.t % 4.4; sp(1, c > 1.4 && c < 2.5, c > .8 && c < 1.4); sp(2, c > 3.4, c > 2.8 && c < 3.4); } },
    /* ---------- Etappe 2: Maschinendeck ---------- */
    { say: "Willkommen im Maschinendeck! Die Laufbänder helfen dir.", map: M({ 9: "#.S.................1D.#", 10: "####nnnn..oooo..pppp####", 11: "########..####..########", 12: "########..####..########" }), x: function () { return { belts: { n: 40, o: 0, p: 0 } }; }, go: function () {
      once("n", P.x > 58, function () { belt("n", -130); talk("Ups. Rückwärtsgang."); }); once("o", P.x > 104, function () { belt("o", 90); }); once("p", P.x > 158, function () { belt("p", 90); }); once("1", P.x > 174, function () { sp(1, 1); talk("Und jetzt: Express-Zustellung!"); }); } },
    { say: "Lichtschranken. Immer schön im Takt bleiben.", map: M({ 9: "#.S..................D.#" }), x: function () { return { beams: [{ x: 60, per: 1.7, on: .95, ph: 0 }, { x: 95, per: 1.7, on: .95, ph: .55 }, { x: 130, per: 1.7, on: .95, ph: 1.1 }, { x: 170, m: 0, dead: 1 }] }; }, go: function () { var b = X.beams[3];
      once("b", P.x > 146, function () { b.m = 2; b.dead = 0; b.y0 = 82; b.tx = 72; b.v = 62; talk("Die kaputte? Die ist gar nicht kaputt."); PX.fx("warn"); }); once("c", b.x < 74, function () { b.tx = 200; b.v = 105; }); } },
    { say: "Trampoline! Alle gleich stark. Glaube ich.", vis: [6], map: M({ 1: "#.........66666666.....#", 6: "#......#.......##......#", 7: "#......#.......##......#", 8: "#......#.......##......#", 9: "#.S....#.......##.11.D.#" }), x: function () { return { springs: [{ x: 50, y: FL, p: 250 }, { x: 90, y: FL, p: 250 }, { x: 130, y: FL, p: 330 }] }; }, go: function () {
      if (X.springs[2].a > 0) talkOnce("Das hier ist für Elefanten."); once("1", P.x > 163, function () { sp(1, 1); }); } },
    { say: "Teleporter! Einsteigen, bitte. Wohin? Tja.", map: M({ 1: "#.......#.......#......#", 2: "#.......#.......#......#", 3: "#.......#.......#......#", 4: "#.......#.......#......#", 5: "#.......#.......#......#", 6: "#.......#.......#......#", 7: "#.......#.......#......#", 8: "#.......#.......#......#", 9: "#..2S...#....1..#..D...#" }),
      x: function () { return { ports: [{ x: 65, y: FL, tx: 97, ty: FL, c: "#29adff" }, { x: 115, y: FL, tx: 50, ty: FL, c: "#ffa300" }, { x: 146, y: FL, tx: 213, ty: FL, c: "#00e436" }, { x: 177, y: FL, tx: 52, ty: FL, c: "#ff77a8" }] }; }, go: function () {
        once("1", P.x > 119 && P.x < 160, function () { sp(1, 1); }); if (L.pn === 1) talkOnce("Zurück auf Anfang! Klassiker."); once("d", P.x > 200, function () { door(20, 300); talk("Ach, die Tür? Die steht jetzt am Anfang."); }); once("2", L.f.d && P.x < 47, function () { sp(2, 1); }); } },
    { say: "Frisch gewischt! Es könnte ein wenig glatt sein.", ice: 1, vis: [1], map: M({ 9: "#.S..........1....D....#", 10: "#######..##########aa###", 11: "#######..##########aa###", 12: "#######..##########aa###" }), go: function () {
      once("1", P.x > 160, function () { door(210, 300); talk("Oh, sie ist auch ausgerutscht."); }); once("2", P.x > 168, function () { mv("a", 0, 90, 260); }); once("3", P.x > 206, function () { door(150, 260); talk("Und wieder zurück. Huiii!"); }); } },
    { say: "Fahrstuhl defekt. Bitte klettern. Unten wird es warm.", map: TALL(26, { 24: [[3, 3, "S"]], 23: [[7, 10, "#"]], 21: [[13, 16, "a"]], 19: [[19, 22, "#"]], 17: [[13, 16, "b"]], 15: [[7, 10, "#"]], 13: [[1, 4, "c"]], 11: [[7, 10, "#"]], 9: [[13, 16, "d"]], 7: [[19, 22, "#"]], 5: [[13, 16, "#"]], 3: [[6, 10, "#"]], 2: [[7, 7, "D"]] }), x: function () { return { lava: { y: 262, v: 8, wait: 1.8 } }; }, go: function () {
      stand("a", .5, function () { mv("a", 0, 90, 120); }); stand("b", .4, function () { mv("b", 0, 120, 120); talk("Der Aufzug fährt nur abwärts."); }); stand("c", .5, function () { mv("c", 0, 160, 120); }); once("d", P.y < 112 && P.x > 98 && !P.gr, function () { mv("d", 12, 0, 60); }); stand("d", .5, function () { mv("d", 0, 200, 120); });
      once("t", P.x < 122 && P.y < 48, function () { door(200, 420, 70); talk("Falsches Stockwerk! Eins tiefer, bitte."); }); } },
    /* ---------- Etappe 3: Kommandobrücke ---------- */
    { say: "Die Kommandobrücke. Hier bist du nie allein.", vis: [1, 2], map: M({ 9: "#.D.S....1.....2.......#" }), x: function () { return { shad: [{ del: 1.15 }], btn: { x: 212, y: FL } }; }, go: function () { once("i", true, function () { dr.lock = 1; }); if (L.t > 1.2) talkOnce("Dein Schatten jagt dich. Drück schnell den Schalter!");
      once("b", X.btn.on, function () { dr.lock = 0; X.shad.push({ del: 2.6 }); talk("Tür offen! Und noch ein Schatten, gratis."); }); once("d", L.f.b && P.x < 62, function () { door(196, 340); talk("Sie wollte nur mal die Aussicht sehen."); }); } },
    { say: "Die Blöcke arbeiten im Takt. Meistens.", map: M({ 8: "#.............bb.......#", 9: "#.S.......cc......dd1D.#", 10: "####..aa............####", 11: "####................####", 12: "####................####" }), x: function () { return { beat: { h: 1.05, a: "ab", b: "cd" } }; }, go: function () {
      once("s", P.x > 128, function () { X.beat.h = .8; talk("Überstunden! Alle etwas schneller."); }); once("1", P.x > 176, function () { sp(1, 1); }); } },
    { say: "Springen ist abgeschafft. Ab jetzt wird gekippt.", vvv: 1, vis: [1, 6], map: M({ 1: "#.........66666.....77.#", 9: "#.S...111......2222..D.#" }), go: function () {
      once("2", P.x > 122 && grav > 0, function () { sp(2, 1); talk("Boden, Decke, Boden. Mir wird schlecht."); }); once("7", P.x > 176, function () { sp(7, 1); }); once("d", L.f["7"] && grav > 0 && P.x > 196, function () { sp(7, 0); PX.spark(215, 92, 14, ["#fff", "#7dffb0"], 70); dr = { x: 210, y: 10, tx: 210, v: 0, inv: 1 }; PX.spark(215, 18, 14, ["#fff", "#7dffb0"], 70); talk("Hoppla, jetzt hängt sie oben."); }); } },
    { say: "", quiz: 1, map: M({ 6: "#.........####.........#", 8: "#.....##........##.....#", 9: "#..........S...........#" }), x: function () { return { beams: [{ x: -20, m: 0, y0: 91 }], gates: [{ x: 20, y: FL, n: 1 }, { x: 115, y: 60, n: 2 }, { x: 210, y: FL, n: 3 }] }; }, go: function () { once("q", true, function () { ask(0); });
      if (L.rd) { L.rt += step1; var b = X.beams[0]; b.m = L.rt > 1.2 ? 2 : 1; b.x = 120 - 102 * Math.cos(Math.max(0, L.rt - 1.2) * .85); } } },
    { say: "Kennst du alles schon. Oder?", vis: [6], map: M({ 1: "#.....7...666..bbb.....#", 2: "#..............bbb.....#", 9: "#.S...1..............D.#", 10: "##########aaa###########", 11: "##########aaa###########", 12: "##########aaa###########" }), go: function () {
      once("1", P.x > 48, function () { sp(1, 1); }); once("a", P.x > 104, function () { mv("a", 0, -74, 120); PX.fx("hook"); talk("Boden weg? Nein. Boden HOCH!"); }); once("b", P.x > 141, function () { mv("b", 0, 70, 300); G.b.bang = 1; sp(1, 0); }); once("e", P.x > 150, function () { mv("a", 0, 74, 120); });
      once("g", P.x > 188, function () { flip(-1); PX.fx("power"); PX.spark(dr.x + 5, dr.y - 8, 16, ["#fff", "#7dffb0"], 70); dr = { x: 40, y: 10, tx: 40, v: 0, inv: 1 }; PX.spark(45, 18, 16, ["#fff", "#7dffb0"], 70); talk("Die Tür? Hängt an der Decke. Ganz links."); }); once("7", L.f.g && P.x < 92, function () { sp(7, 1); }); } },
    { say: "DU SCHON WIEDER? Diesmal mit neuem Netzteil!", boss2: 1, map: M({ 7: "#........###...........#", 9: "#.S..111....222........#", 10: "#nnnnnnnnnnnnnnnnnnnnnn#" }), x: function () { return { belts: { n: 0 }, beams: [30, 62, 94, 126, 158].map(function (x) { return { x: x, m: 0 }; }) }; }, go: finaleGo },
  ];
  var P, G, spk, crates, turrets, orbs, shots, dr, fake, core, roll, lv = 0, L, grav, lives, dead, won, cd, msg, msgT, bg, sky, stars = PX.stars(80), t, deaths, end, step1 = 1 / 120, X = {}, cam = 0, MH = RH, bossPh = 0;
  var GID = "station-schabernack", STG = [["Station", 0, "Raum 1 bis 12"], ["Maschinendeck", 12, "Raum 13 bis 18"], ["Kommandobrücke", 18, "Raum 19 bis 24"]], sel = 0;
  function stage(i) { return i < 12 ? 0 : i < 18 ? 1 : 2; }
  function open() { return ARC.teacher ? 2 : Math.min(2, ARC.stage(GID)); } /* höchste freie Etappe */
  if (!ARC.teacher) sel = open();
  function belt(k, v) { X.belts[k] = v; PX.fx("click"); }
  /* Raum 22: Der Bordcomputer lügt immer, die richtige Tür ist also genau die, die seine Aussage ausschließt */
  var LIES = [["Die Nummer der Tür ist größer als 1.", "Nimm Tür 2 oder 3. Vertrau mir!", "Tür 1? Niemals. Todsicher!"], ["Die Nummer der Tür ist ungerade.", "Links oder rechts. Oben ist nur Müll!", "Tür 2? Niemals. Todsicher!"], ["Die Nummer der Tür ist kleiner als 3.", "Nimm Tür 1 oder 2. Vertrau mir!", "Tür 3? Niemals. Todsicher!"]];
  function ask(r) { var n; do n = Math.floor(Math.random() * 3); while (r && X.gates[n].ok); X.gates.forEach(function (g, i) { g.ok = i === n; }); talk((r ? "Glück gehabt. " : "") + PX.pick(LIES[n])); }
  function gateHit(g) { if (!g.ok) return die(PX.pick(["Du glaubst mir noch? Süß.", "Falsche Tür! Dabei hatte ich dich gewarnt.", "Tipp: Das Gegenteil stimmt."])); if (L.rd) { dr = { x: g.x, y: g.y, tx: g.x, v: 0 }; return; } L.rd = 1; L.rt = 0; PX.fx("power"); PX.spark(P.x, P.y - 6, 20, ["#fff", "#7dffb0", "#29adff"], 90); P.x = 115; P.y = FL; P.vx = P.vy = 0; PX.spark(P.x, P.y - 6, 20, ["#fff", "#7dffb0", "#29adff"], 90); ask(1); }
  /* Raum 24: drei Phasen. 0 Stacheln und gezielte Schüsse, 1 Lichtschranken und Laufband, 2 kippende Schwerkraft */
  function finaleGo() { var c = core, k; if (!c || c.hp <= 0) { sp(1, 0); sp(2, 0); X.belts.n = 0; X.beams.forEach(function (b) { b.m = 0; }); once("end", true, function () { if (grav < 0) flip(1); }); return; }
    var ph = c.hp > 16 ? 0 : c.hp > 8 ? 1 : 2; if (ph !== L.ph) { if (L.ph != null) { c.inv = 1.3; orbs = []; PX.boom(c.x, c.y, 18, { col: ["#8a90ab", "#ff004d"] }); PX.fx("warn"); talk(["", "Aua! Dann eben mit Lichtschranken.", "Jetzt reicht’s! Oben ist unten!"][ph]); } else if (ph) talk(["", "Weiter geht’s mit Lichtschranken.", "Wo waren wir? Ach ja: oben ist unten!"][ph]); L.ph = ph; L.pt = 0; bossPh = ph; X.belts.n = 0; X.beams.forEach(function (b) { b.m = 0; }); sp(1, 0); sp(2, 0); }
    L.pt += step1; c.inv = Math.max(0, (c.inv || 0) - step1); c.cd -= step1; var t = L.pt; c.y += ((ph === 2 ? 55 + Math.sin(t * 1.1) * 38 : 60 + Math.sin(t * 1.35) * 32) - c.y) * Math.min(1, step1 * 5);
    if (ph === 0) { k = t % 4; sp(1, k > 1.2 && k < 2.2, k > .6 && k < 1.2); sp(2, k > 3.2, k > 2.6 && k < 3.2); }
    if (ph === 1) { k = t % 2.5; X.belts.n = t < 1 ? 0 : Math.sin(t * .9) > 0 ? -32 : 32; once("w" + Math.floor(t / 2.5), k > .5, function () { var fr = [0, 1, 2, 3, 4], a = fr.splice(Math.floor(Math.random() * 5), 1)[0], b = fr.splice(Math.floor(Math.random() * 4), 1)[0]; X.beams.forEach(function (q, i) { q.m = i === a || i === b ? 0 : 1; }); PX.fx("click"); }); once("x" + Math.floor(t / 2.5), k > 1.45, function () { X.beams.forEach(function (q) { if (q.m === 1) q.m = 2; }); PX.fx("laser"); }); if (k > 1.95 || k < .5) X.beams.forEach(function (q) { q.m = 0; }); }
    if (ph === 2) { k = Math.floor(t / 4.2); L.gw = t % 4.2 > 3.4; once("g" + k, k > 0, function () { flip(k % 2 ? -1 : 1); PX.fx("power"); PX.shake(3); }); }
    if (c.cd < 0 && !c.inv) { c.cd = [1.25, 1.7, 1.35][ph]; var a = Math.atan2(P.y - 6 * grav - c.y, P.x - c.x), n = ph === 2 ? [-.3, 0, .3] : [0]; n.forEach(function (d) { orbs.push({ x: c.x - 12, y: c.y, vx: Math.cos(a + d) * (ph === 2 ? 76 : 92), vy: Math.sin(a + d) * (ph === 2 ? 76 : 92) }); }); PX.fx("laser"); } }
  function talk(s) { if (s === msg) return; msg = s; msgT = 0; } function talkOnce(s) { once("say" + s, true, function () { talk(s); }); }
  function once(k, c, f) { if (c && !L.f[k]) { L.f[k] = 1; f(); } }
  function mv(k, x, y, v) { G[k].tx += x; G[k].ty += y; G[k].v = v; if (y > 50) PX.fx("hit"); } function sp(n, o, w) { var s = spk[n]; if (!s) return; if (o && !s.on) PX.fx("click"); s.on = !!o; s.warn = !!w; }
  function door(x, v, y) { dr.tx = x; dr.v = v; if (y != null) dr.ty = y; PX.fx("jump"); }
  function crush(k, c, wait) { var g = G[k]; once(k, c, function () { g.cr = wait + .001; }); if (g.cr == null) return; g.cr += step1; g.sh = g.cr < wait ? 1 : 0; if (g.cr > wait && g.st == null) { g.st = 1; g.ty = 60; g.v = 300; } if (g.st === 1 && g.y >= 60) { g.st = 2; g.w = .5; PX.shake(5); PX.fx("boom"); PX.spark(g.cx, FL, 14, ["#c2c3c7", "#5f574f"], 70, { a: -1.57, sp: 3, g: 150 }); } if (g.st === 2 && (g.w -= step1) < 0) { g.st = 3; g.ty = 0; g.v = 75; } }
  function stand(k, d, f) { var g = G[k]; if (P.on === g) g.sd = (g.sd || 0) + .0001; if (g.sd) { g.sd += step1; g.sh = 1; } if (g.sd > d) once("s" + k, true, function () { g.sh = 0; f(); }); }
  function load(i) { lv = i; L = { t: 0, f: {}, lit: 0 }; var D = LV[i]; G = {}; spk = {}; crates = []; turrets = []; orbs = []; shots = []; fake = null; core = null; roll = D.roll ? { x: -34, on: false } : null; grav = 1; dead = 0; won = 0; cd = 0; dr = null; t = 0; msg = ""; X = D.x ? D.x() : {}; X.hist = []; MH = D.map.length * U; if (D.say) talk(D.say);
    D.map.forEach(function (r, y) { for (var x = 0; x < 24; x++) { var q = r[x], X = x * U, Y = y * U; if (/[a-m]/.test(q)) { var g = G[q] = G[q] || { c: [], x: 0, y: 0, tx: 0, ty: 0, v: 100, cx: 0 }; g.c.push([X, Y]); g.cx = g.c.reduce(function (a, b) { return a + b[0] + 5; }, 0) / g.c.length; } else if (/[1-9]/.test(q)) { var s = spk[q] = spk[q] || { c: [], h: 0, on: (D.vis || []).indexOf(+q) >= 0, up: q < 6 }; s.c.push([X, Y]); if (s.on) s.h = 1; } else if (q === "S") P = { x: X + 5, y: Y + U, vx: 0, vy: 0, d: 1, gr: false, co: 0, jb: 0, on: null, a: 0 }; else if (q === "D") dr = { x: X, y: Y + U, tx: X, v: 100 }; else if (q === "F") fake = { x: X, y: Y + U, tx: X }; else if (q === "C") crates.push({ x: X, y: Y, hp: 2 }); else if (q === "T") turrets.push({ x: X, y: Y + 1, ty: Y + 1, d: -1, hp: 4, cd: 1.2 }); } });
    if (D.boss) core = { x: 192, y: 60, hp: 14, cd: 1.6, fl: 0, max: 14 }; if (D.boss2) core = { x: 192, y: 60, hp: [24, 16, 8][bossPh], cd: 2, fl: 0, max: 24, z: 1 }; cam = PX.clamp(P.y - 78, 0, MH - RH); bg = BG[i] || (BG[i] = room(D.map)); }
  var BG;
  function reset() { lives = 10; deaths = 0; end = ""; bossPh = 0; load(STG[sel][1]); }
  function solid(x0, y0, x1, y1, no) { var m = LV[lv].map; for (var y = Math.max(0, Math.floor(y0 / U)); y <= Math.min(m.length - 1, Math.floor((y1 - .01) / U)); y++) for (var x = Math.max(0, Math.floor(x0 / U)); x <= Math.min(23, Math.floor((x1 - .01) / U)); x++) { var z = m[y][x]; if (z === "#" || z >= "n" && z <= "q") return { x: x * U, y: y * U, w: U, h: U, b: z }; }
    for (var k in G) { var g = G[k]; if (g.off) continue; for (var i = 0; i < g.c.length; i++) { var a = g.c[i][0] + g.x, b = g.c[i][1] + g.y; if (x1 > a && x0 < a + U && y1 > b && y0 < b + U) return { x: a, y: b, w: U, h: U, g: g }; } }
    for (i = 0; i < crates.length; i++) { var c = crates[i]; if (x1 > c.x && x0 < c.x + U && y1 > c.y && y0 < c.y + U) return { x: c.x, y: c.y, w: U, h: U, c: c }; } return null; }
  var HW = 3.5, HH = 12;
  function box() { return grav > 0 ? [P.x - HW, P.y - HH, P.x + HW, P.y] : [P.x - HW, P.y, P.x + HW, P.y + HH]; }
  function die(m) { if (dead || won) return; dead = .85; lives--; deaths++; PX.boom(P.x, P.y - 6 * grav, 14, { col: ["#ffa300", "#fff1e8", "#8a90ab", "#29adff"], g: 220 }); PX.fx("hurt"); if (m) talk(m); else if (Math.random() < .5) talk(PX.pick(["Das kommt ins Protokoll.", "Ich habe nichts gemacht. Fast nichts.", "Und ich hatte gerade gewischt.", "Interessanter Versuch!", "Ersatzroboter kommt sofort.", "Tipp: Nicht explodieren."])); if (lives <= 0) { end = "Keine Roboter mehr!"; PX.over(); } }
  function step(dt) { step1 = dt; L.t += dt; msgT += dt; t += dt; cd -= dt; var D = LV[lv], k, i;
    if (dead) { dead -= dt; if (dead <= 0 && lives > 0) { var tm = L.t, n = (L.n || 0) + 1; load(lv); L.n = n; L.old = tm; } return; }
    if (won) { won += dt; if (won > .8) { if (lv === 11 || lv === 17) { sel = stage(lv + 1); if (!ARC.teacher) ARC.stage(GID, sel); } if (lv === LV.length - 1) { end = "Station geknackt!"; PX.add(lives * 50); PX.over(); won = .8; } else { var plus = lv % 3 === 2; if (plus) lives += 2; load(lv + 1); if (plus) PX.pop("+2 ROBOTER", P.x + 30, P.y - 24 - cam, "#7dffb0"); if (lv === 12 || lv === 18) PX.pop(STG[stage(lv)][0].toUpperCase() + "!", RW / 2, 44, "#ffec27"); } } return; }
    if (X.beat) takt(X.beat, dt);
    D.go(L); if (dead) return;
    for (k in G) { var g = G[k], ox = g.x, oy = g.y; g.x += PX.clamp(g.tx - g.x, -g.v * dt, g.v * dt); g.y += PX.clamp(g.ty - g.y, -g.v * dt, g.v * dt); if (P.on === g) { P.x += g.x - ox; P.y += g.y - oy; } else if (g.x !== ox || g.y !== oy) { var b = box(), h = solid(b[0] + 1, b[1] + 2, b[2] - 1, b[3] - 2); if (h && h.g === g) return die("Platt wie ein Putzlappen."); if (g.bang && g.y === g.ty) { g.bang = 0; PX.shake(5); PX.fx("boom"); PX.spark(g.cx, FL, 14, ["#c2c3c7", "#5f574f"], 70, { a: -1.57, sp: 3, g: 150 }); } } }
    for (k in spk) { var s = spk[k]; s.h += PX.clamp((s.on ? 1 : s.warn ? .25 : 0) - s.h, -8 * dt, 9 * dt); }
    var mx = ((on.right ? 1 : 0) - (on.left ? 1 : 0)) * (D.inv ? -1 : 1); if (mx) P.d = mx; var ac = !D.ice ? 900 : P.gr ? 135 : 400, bv = P.gr && X.belts && X.belts[P.bl] || 0; P.vx += PX.clamp(mx * 80 - P.vx, -ac * dt, ac * dt); P.vy += 540 * grav * dt; P.vy = PX.clamp(P.vy, -330, 330); P.jb -= dt; P.co -= dt;
    if (P.jb > 0 && P.co > 0 && D.vvv) { flip(-grav); P.jb = 0; PX.fx("hook"); } else if (P.jb > 0 && P.co > 0) { P.vy = -181 * grav; P.jb = P.co = 0; P.on = null; PX.fx("jump"); P.jh = true; } if (P.jh && !on.up && P.vy * grav < -70) { P.vy = -70 * grav; P.jh = false; } if (P.vy * grav > 0) P.jh = false;
    var vt = P.vx + bv; P.x += vt * dt; var q = box(), hit = solid(q[0], q[1], q[2], q[3] - (grav > 0 ? .2 : 0)); if (grav < 0) hit = solid(q[0], q[1] + .2, q[2], q[3]); if (hit) { P.x = vt > 0 ? hit.x - HW : vt < 0 ? hit.x + hit.w + HW : P.x; P.vx = 0; }
    P.y += P.vy * dt; q = box(); hit = solid(q[0], q[1], q[2], q[3]); P.gr = false; P.on = null; P.bl = ""; if (hit) { if (P.vy * grav >= 0) { P.y = grav > 0 ? hit.y : hit.y + hit.h; P.gr = true; P.on = hit.g || null; P.bl = hit.b || ""; P.co = .09; } else P.y = grav > 0 ? hit.y + hit.h + HH : hit.y - HH; P.vy = 0; }
    P.a += Math.abs(P.vx) * dt; q = box(); if (P.y > MH + 14 || P.y < -14) return die("Tschüss! Grüß den Keller."); cam += (PX.clamp(P.y - 78, 0, MH - RH) - cam) * Math.min(1, dt * 7); if (extras(dt, q)) return; q = box();
    for (k in spk) if (spk[k].h > .6) for (i = 0; i < spk[k].c.length; i++) { var c = spk[k].c[i], y0 = spk[k].up ? c[1] + 3 : c[1], y1 = spk[k].up ? c[1] + 10 : c[1] + 7; if (q[2] > c[0] + 1.5 && q[0] < c[0] + 8.5 && q[3] > y0 && q[1] < y1) return die(); }
    if (on.fire && cd <= 0 && lv >= 5) { cd = .2; shots.push({ x: P.x + P.d * 7, y: P.y - 6 * grav, v: P.d * 230 }); PX.fx("shoot"); PX.spark(P.x + P.d * 8, P.y - 6 * grav, 3, ["#fff", "#7dffb0"], 40, { a: P.d > 0 ? 0 : 3.14, t: .15 }); }
    shots = shots.filter(function (s) { s.x += s.v * dt; var h = solid(s.x - 2, s.y - 1, s.x + 2, s.y + 1); if (h) { PX.spark(s.x, s.y, 5, ["#fff", "#7dffb0", "#12c2b0"], 60); if (h.c && --h.c.hp <= 0) { crates.splice(crates.indexOf(h.c), 1); PX.add(5); PX.boom(h.x + 5, h.y + 5, 8, { col: ["#ab5236", "#ffccaa"] }); } else PX.fx("hit"); return false; }
      for (var i = 0; i < turrets.length; i++) { var u = turrets[i]; if (u.hp > 0 && Math.abs(s.x - u.x - 5) < 8 && Math.abs(s.y - u.y - 4) < 7) { u.hp--; u.fl = .07; PX.fx("hit"); if (u.hp <= 0) { PX.boom(u.x + 5, u.y + 4, 15, { col: ["#8a90ab", "#ff004d"] }); PX.add(30); PX.pop("+30", u.x + 5, u.y - 8); } return false; } }
      if (core && core.hp > 0 && Math.hypot(s.x - core.x, s.y - core.y) < 13) { if (core.inv > 0) { PX.fx("click"); return false; } core.hp--; core.fl = .06; PX.fx("hit"); PX.spark(s.x, s.y, 5, ["#fff", "#ff77a8"], 70); if (core.hp <= 0) { for (i = 0; i < 9; i++) PX.boom(core.x + rnd(-16, 16), core.y + rnd(-16, 16), rnd(8, 24), { col: ["#8a90ab", "#ff004d", "#454b63"] }); var pt = core.z ? 600 : 300; PX.add(pt); PX.pop("+" + pt, core.x, core.y - 18, "#7dffb0", 16); PX.fx("win"); orbs = []; dr = { x: 210, y: FL, tx: 210, v: 0 }; talk(core.z ? "Na schön ... du hast gewonnen ... ich putze ... selbst ..." : "Na gut ... geh doch ... bzzzt ..."); } return false; } return s.x > 0 && s.x < RW; });
    turrets.forEach(function (u) { u.fl = Math.max(0, (u.fl || 0) - dt); if (u.y < u.ty) { u.y = Math.min(u.ty, u.y + 170 * dt); if (u.y === u.ty) { PX.shake(3); PX.fx("boom"); } return; } if (u.hp <= 0) return; u.cd -= dt; if (u.cd < 0) { u.cd = 1.35; orbs.push({ x: u.x + (u.d > 0 ? 12 : -2), y: u.y + 4, vx: u.d * 98, vy: 0 }); PX.fx("laser"); } if (q[2] > u.x && q[0] < u.x + 10 && q[3] > u.y + 1) die(); }); if (dead) return;
    if (core && core.hp > 0) { core.fl -= dt; if (!core.z) { core.y = 58 + Math.sin(L.t * 1.25) * 30; core.cd -= dt; } if (core.cd < 0 && !core.z) { core.cd = core.hp < 7 ? .95 : 1.4; var a = Math.atan2(P.y - 6 - core.y, P.x - core.x); orbs.push({ x: core.x - 12, y: core.y, vx: Math.cos(a) * 88, vy: Math.sin(a) * 88 }); PX.fx("laser"); } if (Math.hypot(P.x - core.x, P.y - 6 * grav - core.y) < 17) return die(); }
    orbs = orbs.filter(function (o) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x > q[0] - 2 && o.x < q[2] + 2 && o.y > q[1] - 1 && o.y < q[3] + 1) { die(); return false; } if (solid(o.x - 1, o.y - 1, o.x + 1, o.y + 1)) { PX.spark(o.x, o.y, 6, ["#ff77a8", "#ff004d"], 50); return false; } return o.x > -5 && o.x < RW + 5; }); if (dead) return;
    if (roll && roll.on && P.x < roll.x + 24) return die("Jetzt glänzt du richtig!");
    if (fake) { fake.x += PX.clamp(fake.tx - fake.x, -190 * dt, 190 * dt); if (q[2] > fake.x + 1 && q[0] < fake.x + 9 && q[3] > fake.y - 16) return die("Falsche Tür! Das war die Müllpresse."); }
    if (dr) { dr.x += PX.clamp(dr.tx - dr.x, -dr.v * dt, dr.v * dt); if (dr.ty != null) dr.y += PX.clamp(dr.ty - dr.y, -dr.v * dt, dr.v * dt); if (!dr.lock && Math.abs(dr.x - dr.tx) < 1 && (dr.ty == null || dr.y === dr.ty) && q[2] > dr.x + 2 && q[0] < dr.x + 8 && (dr.inv ? q[1] < dr.y + 15 && q[3] > dr.y : q[3] > dr.y - 15 && q[1] < dr.y)) { won = .001; var sg = stage(lv), bonus = Math.max(0, Math.round((sg ? 80 : 50) - (L.t + (L.old || 0)) * 3)) + (L.n ? 0 : 50) + sg * 50; PX.add(100 + bonus); PX.pop("+" + (100 + bonus), P.x, P.y - 22 - cam, "#7dffb0"); PX.fx("win"); PX.spark(P.x, P.y - 6, 24, ["#fff", "#7dffb0", "#ffec27", "#29adff"], 90); } } }
  /* Taktblöcke: Gruppe a und b wechseln sich ab, h = Dauer in Sekunden */
  function takt(b, dt) { var was = Math.floor(L.bc || 0); L.bc = (L.bc || 0) + dt / b.h; var n = Math.floor(L.bc), f = L.bc - n; if (n !== was) PX.fx("click"); L.bw = f > .68; [b.a, b.b].forEach(function (s, i) { s.split("").forEach(function (k) { var g = G[k], off = n % 2 !== i && f > .08; if (g.off && !off) { g.off = false; var q = box(), h = solid(q[0] + 1, q[1] + 2, q[2] - 1, q[3] - 2); if (h && h.g === g) die("Falscher Moment, falscher Ort."); } g.off = off; }); }); }
  function beamOn(b) { return b.m != null ? b.m === 2 : (L.t + b.ph) % b.per < b.on; }
  function beamWarn(b) { return b.m != null ? b.m === 1 : (L.t + b.ph) % b.per > b.per - .3; }
  /* Extras des Raums; true = Roboter kaputt */
  function extras(dt, q) { var i, b;
    if (X.springs) for (i = 0; i < X.springs.length; i++) { b = X.springs[i]; b.a = Math.max(0, (b.a || 0) - dt); if (P.vy >= 0 && q[2] > b.x + 1 && q[0] < b.x + 9 && P.y > b.y - 4 && P.y <= b.y) { P.vy = -b.p; P.jh = false; P.gr = false; P.co = 0; b.a = .3; PX.fx("hook"); } }
    if (X.beams) for (i = 0; i < X.beams.length; i++) { b = X.beams[i]; if (b.tx != null) b.x += PX.clamp(b.tx - b.x, -b.v * dt, b.v * dt); if (beamOn(b) && q[2] > b.x - .5 && q[0] < b.x + 1.5 && q[3] > (b.y0 || 10) && q[1] < (b.y1 || FL)) { die("Bitte nicht in den Laser schauen. Oder laufen."); return true; } }
    if (X.ports) { L.pc = Math.max(0, (L.pc || 0) - dt); for (i = 0; i < X.ports.length; i++) { b = X.ports[i]; if (!L.pc && Math.abs(P.x - b.x) < 5 && P.y > b.y - 13 && P.y <= b.y) { L.pc = .3; L.pn = i; PX.spark(P.x, P.y - 6, 16, ["#fff", b.c], 80); P.x = b.tx; P.y = b.ty; P.vy = 0; PX.spark(P.x, P.y - 6, 16, ["#fff", b.c], 80); PX.fx("hook"); break; } } }
    if (X.lava) { if (L.t > X.lava.wait) X.lava.y -= (X.lava.v + Math.max(0, X.lava.y - P.y - 95) * .3) * dt; /* bleibt nie zu weit zurück */ if (P.y > X.lava.y + 3) { die("Heiß, heiß, heiß!"); return true; } }
    if (X.btn && !X.btn.on && Math.abs(P.x - X.btn.x) < 7 && P.y > X.btn.y - 10) { X.btn.on = 1; PX.fx("coin"); PX.spark(X.btn.x, X.btn.y - 6, 12, ["#fff", "#00e436"], 70); }
    if (X.shad) { X.hist.push(P.x, P.y, P.d, P.gr ? 1 : 0); for (i = 0; i < X.shad.length; i++) { b = shadow(X.shad[i]); if (b && Math.abs(b[0] - P.x) < 6 && Math.abs(b[1] - P.y) < 10) { die("Dein Schatten winkt. Oh. Zu nah."); return true; } } }
    if (X.gates && !dr) for (i = 0; i < 3; i++) { b = X.gates[i]; if (q[2] > b.x + 2 && q[0] < b.x + 8 && q[3] > b.y - 15 && q[1] < b.y) { gateHit(b); return !!dead; } }
    return false; }
  function shadow(s) { var i = Math.floor((L.t - s.del) * 120) * 4, h = X.hist; return i >= 0 && i < h.length ? [h[i], h[i + 1], h[i + 2], h[i + 3]] : null; }
  function flip(g) { grav = g; P.y += g * HH; P.vy = 0; P.co = 0; P.gr = false; }
  function key(n) { if (n === "up") P.jb = .12; }

  /* Farben je Etappe: Wände, dann Kacheln [Fläche, Licht, Schatten, Lüftung, Oberkante hell, Oberkante, Oberkante dunkel] */
  var HUE = [[["#141a3c", "#1b2350", "#242e66"], ["#1c1638", "#271e50", "#352a6a"], ["#0f2434", "#163348", "#1f4560"]], [["#2a1614", "#3a211b", "#4f2f24"], ["#1b2420", "#25332c", "#33463b"], ["#2a1a12", "#3a2618", "#523722"]], [["#0b0f30", "#121847", "#232c74"], ["#1b0b34", "#28124c", "#421f78"], ["#08222e", "#0d3140", "#165262"]]];
  var TPAL = [["#3d4468", "#565f8c", "#262b48", "#2e3454", "#c2cbe8", "#8a90ab", "#262b48"], ["#6a4636", "#94674a", "#39221b", "#4c2f25", "#ffdca6", "#c58d58", "#39221b"], ["#3b2a6a", "#6a4fb4", "#1d1339", "#2a1d50", "#e6d2ff", "#a57fe8", "#1d1339"]];
  function gear(x, X, Y, r, a, b) { for (var i = 0; i < 8; i++) PX.disc(x, X + Math.cos(i * .785) * r, Y + Math.sin(i * .785) * r, Math.max(1, r * .22), a); PX.disc(x, X, Y, r * .9, a); PX.disc(x, X, Y, r * .66, b); PX.disc(x, X, Y, r * .5, a); PX.disc(x, X, Y, r * .2, b); }
  function room(m) { var RH = m.length * U, sg = stage(lv), c = PX.mk(RW, RH), x = c.getContext("2d"), h = function (a, b) { var n = Math.sin(a * 91.3 + b * 47.7 + lv * 13) * 999; return n - Math.floor(n); }, hue = HUE[sg][lv % 3], i, j, f;
    x.fillStyle = hue[1]; x.fillRect(0, 0, RW, RH); for (j = 0; j < RH / 28; j++) for (i = 0; i < 9; i++) { x.fillStyle = h(i, j) < .5 ? hue[1] : hue[0]; x.fillRect(i * 30, j * 28, 29, 27); x.fillStyle = hue[2]; x.fillRect(i * 30, j * 28, 29, 1); x.fillRect(i * 30, j * 28, 1, 27); x.fillStyle = "#0b0b1e55"; x.fillRect(i * 30 + 28, j * 28, 1, 27); [[3, 3], [25, 3], [3, 23], [25, 23]].forEach(function (q) { x.fillStyle = hue[2]; x.fillRect(i * 30 + q[0], j * 28 + q[1], 1, 1); }); }
    if (sg === 1) for (f = 0; f < RH / 130; f++) for (i = 0; i < 4; i++) gear(x, 20 + i * 62 + h(i, f + 5) * 16, f * 125 + 74 + h(i, f + 3) * 12, 9 + h(i, f + 7) * 9, hue[2], hue[0]);
    if (sg === 2) for (i = 0; i < 4; i++) { f = 20 + i * 54; x.fillStyle = "#0b0b1e"; x.fillRect(f, 62, 36, 22); x.fillStyle = hue[2]; x.fillRect(f + 1, 63, 34, 20); x.fillStyle = "#07122c"; x.fillRect(f + 3, 65, 30, 14); for (j = 0; j < 28; j++) { x.fillStyle = ["#12c2b0", "#ff77a8", "#ffa300", "#29adff"][i]; x.fillRect(f + 4 + j, 72 + Math.round(Math.sin(j / (2 + i) + lv + i) * (2 + h(i, j) * 3)), 1, 1); } }
    for (f = 0; f < RH / 130; f++) for (i = 0; i < 3; i++) { var wx = 28 + i * 74 + Math.floor(h(i, 9 + f) * 14), wy = 28 + f * 125; x.fillStyle = "#0b0b1e"; x.fillRect(wx - 2, wy - 2, 38, 28); x.fillStyle = "#8a90ab"; x.fillRect(wx - 1, wy - 1, 36, 26); x.fillStyle = "#454b63"; x.fillRect(wx, wy, 35, 25); x.drawImage(WIN[(lv + i) % 3], wx + 1, wy + 1); x.fillStyle = "#ffffff18"; for (j = 0; j < 22; j++) x.fillRect(wx + 8 + 12 - Math.floor(j / 2), wy + 1 + j, 6, 1); }
    x.fillStyle = "#0b0b1e"; x.fillRect(10, 17, 220, 5); x.fillStyle = "#454b63"; x.fillRect(10, 18, 220, 3); x.fillStyle = "#8a90ab"; x.fillRect(10, 18, 220, 1); for (i = 0; i < 6; i++) { x.fillStyle = "#c96a2a"; x.fillRect(26 + i * 38, 16, 4, 7); x.fillStyle = "#ffa04a"; x.fillRect(26 + i * 38, 16, 1, 7); }
    for (j = 0; j < m.length; j++) for (i = 0; i < 24; i++) if (m[j][i] === "#") { tile(x, i * U, j * U, h(i, j), !(m[j - 1] && /[#n-q]/.test(m[j - 1][i])), !(m[j + 1] && m[j + 1][i] === "#") && j < m.length - 1, sg); if (LV[lv].ice && j === 10) { x.fillStyle = "#ffffff"; x.fillRect(i * U, 100, U, 1); x.fillStyle = "#a8ecff"; x.fillRect(i * U, 101, U, 2); x.fillStyle = "#5cc4ee"; x.fillRect(i * U, 103, U, 1); x.fillStyle = "#a8ecff"; x.fillRect(i * U + 2 + Math.floor(h(i, 2) * 5), 104, 1, 2 + Math.floor(h(i, 4) * 3)); } } return c; }
  function tile(x, X, Y, r, top, bot, sg) { var q = TPAL[sg || 0]; x.fillStyle = q[0]; x.fillRect(X, Y, U, U); x.fillStyle = q[1]; x.fillRect(X, Y, U, 1); x.fillRect(X, Y, 1, U); x.fillStyle = q[2]; x.fillRect(X, Y + 9, U, 1); x.fillRect(X + 9, Y, 1, U); if (r < .2) { x.fillStyle = q[3]; x.fillRect(X + 2, Y + 3, 6, 1); x.fillRect(X + 2, Y + 5, 6, 1); x.fillRect(X + 2, Y + 7, 6, 1); } else if (r < .3) { x.fillStyle = q[2]; x.fillRect(X + 2, Y + 2, 1, 1); x.fillRect(X + 7, Y + 2, 1, 1); x.fillRect(X + 2, Y + 7, 1, 1); x.fillRect(X + 7, Y + 7, 1, 1); }
    if (top) { x.fillStyle = q[4]; x.fillRect(X, Y, U, 1); x.fillStyle = q[5]; x.fillRect(X, Y + 1, U, 2); x.fillStyle = q[6]; x.fillRect(X, Y + 3, U, 1); } if (bot) { for (var i = 0; i < U; i++) { x.fillStyle = (X + i) % 8 < 4 ? "#ffa300" : "#1d1d2e"; x.fillRect(X + i, Y + 8, 1, 2); } } }
  var WIN = [0, 1, 2].map(function (n) { var w = PX.sky(33, 23, ["#050518", "#10124a", "#2a1a6e"], ["#46238a", "#c2307a"]), x = w.getContext("2d"); for (var i = 0; i < 12; i++) { x.fillStyle = "#fff"; x.fillRect(Math.random() * 33 | 0, Math.random() * 23 | 0, 1, 1); } x.drawImage(PX.planet(5 + n * 2, [["#3a1240", "#c2416a", "#ffb87a"], ["#0b2540", "#148a86", "#b8ffd0"], ["#1d2b53", "#7aa8d8", "#fff"]][n], { seed: n + 1 }), 6 + n * 4, 7 - n * 2); return w; });
  var TC = [0, 1, 2].map(function (g) { var c = PX.mk(U, U); tile(c.getContext("2d"), 0, 0, .5, true, false, g); return c; }), T2 = [0, 1, 2].map(function (g) { var c = PX.mk(U, U); tile(c.getContext("2d"), 0, 0, .25, false, false, g); return c; }), SHB = {}, hull;
  function shade(im, k, col) { if (SHB[k]) return SHB[k]; var c = PX.mk(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.globalAlpha = .72; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return SHB[k] = c; }
  function size(w, h) { sky = PX.sky(w, h, ["#050518", "#0c0e34", "#1a1450", "#331c66"], ["#2b1a6e", "#6a2f8f", "#c2307a"]); hull = PX.planet(Math.round(Math.min(70, h * .3)), ["#2a0f3a", "#5a1f5a", "#a03a74", "#e8705f", "#ffb36b", "#ffe8b0"], { band: 1, seed: 9 }); }
  function spike(c, x, y, h, up) { var n = Math.round(h * 9); if (n < 1) return; for (var k = 0; k < 2; k++) for (var i = 0; i < n; i++) { var w = Math.ceil(i * 5 / 9), X = x + k * 5 + 2, Y = up ? y + 10 - n + i : y + n - 1 - i; c.fillStyle = "#6a7199"; c.fillRect(X - (w >> 1), Y, w || 1, 1); c.fillStyle = i < 2 ? "#ff77a8" : "#fff1e8"; c.fillRect(X - (w >> 1), Y, 1, 1); } }
  function draw(c, w, h, mode) { if (!sky) size(w, h); var T = PX.time(), i, k; c.drawImage(sky, 0, 0); PX.drawStars(c, stars, T * 8, h, T); c.drawImage(hull, Math.round(w - hull.width * .7), Math.round(h - hull.height * .75));
    var port = h > w * 1.1, ox = Math.floor((w - RW) / 2), oy = port ? Math.floor(h * .3) : Math.max(V.top + 25, Math.floor((h - RH) / 2) + 4); if (!port) oy = Math.min(oy, Math.max(V.top + 25, h - RH - 2));
    [[-6, 12], [RW - 4, 12]].forEach(function (q) { c.fillStyle = "#262b48"; c.fillRect(ox + q[0], oy + 16, 10, RH - 32); }); c.fillStyle = "#0b0b1e"; c.fillRect(ox - 3, oy - 3, RW + 6, RH + 6); c.fillStyle = "#8a90ab"; c.fillRect(ox - 2, oy - 2, RW + 4, RH + 4); c.fillStyle = "#454b63"; c.fillRect(ox - 1, oy - 1, RW + 2, RH + 2);
    if (!port) { for (i = 0; i < 3; i++) { [-1, 1].forEach(function (s) { var x = s < 0 ? ox - 14 - i * 26 - 24 : ox + RW + 14 + i * 26; c.fillStyle = "#0b0b1e"; c.fillRect(x - 1, oy + 29, 26, 52); c.fillStyle = "#065ab5"; c.fillRect(x, oy + 30, 24, 50); c.fillStyle = "#29adff"; for (var z = 0; z < 5; z++) c.fillRect(x, oy + 30 + z * 10, 24, 1); c.fillRect(x + 11, oy + 30, 1, 50); c.fillStyle = "#8fd4ff"; c.fillRect(x + 2, oy + 32, 6, 1); c.fillStyle = "#8a90ab"; c.fillRect(s < 0 ? x + 24 : x - 3, oy + 53, 3, 4); }); } }
    c.save(); c.beginPath(); c.rect(ox, oy, RW, RH); c.clip(); var cy = Math.round(cam), sg = stage(lv); c.translate(ox, oy - cy); c.drawImage(bg, 0, 0);
    for (i = 0; i < 8; i++) { c.fillStyle = Math.sin(T * 3 + i * 2.1) > 0 ? ["#ff004d", "#00e436", "#ffec27"][i % 3] : "#1d2b53"; c.fillRect(20 + i * 28, 60, 2, 2); }
    if (MH === RH && LV[lv].map[12].indexOf("..") > 0) for (i = 0; i < 24; i++) if (LV[lv].map[12][i] === "." || G[LV[lv].map[12][i]]) { c.fillStyle = "#3a0a2a"; c.fillRect(i * U, 118, U, 12); for (k = 0; k < U; k++) { c.fillStyle = "#ff004d"; c.fillRect(i * U + k, 122 + Math.round(Math.sin((i * U + k) / 5 + T * 4) * 1.6), 1, 9); c.fillStyle = "#ffa300"; c.fillRect(i * U + k, 122 + Math.round(Math.sin((i * U + k) / 5 + T * 4) * 1.6), 1, 1); } }
    back(c, T);
    if (dr && dr.inv) { c.save(); c.translate(Math.round(dr.x) + 5, dr.y + 9); c.scale(1, -1); c.drawImage(DOOR, -DOOR.width / 2, -DOOR.height / 2); c.restore(); if (Math.floor(T * 3) % 2) { c.fillStyle = "#00e436"; c.fillRect(Math.round(dr.x) + 3, dr.y + 20, 4, 2); } }
    else if (dr) { PX.put(c, DOOR, dr.x + 5, dr.y - 9); if (dr.lock || Math.floor(T * 3) % 2) { c.fillStyle = dr.lock ? "#ff004d" : "#00e436"; c.fillRect(Math.round(dr.x) + 3, Math.round(dr.y) - 22, 4, 2); } if (dr.lock) for (i = 0; i < 3; i++) { c.fillStyle = "#ff004d"; c.fillRect(Math.round(dr.x), Math.round(dr.y) - 4 - i * 5, 10, 1); } } if (fake) { PX.put(c, dead && Math.abs(fake.x + 5 - P.x) < 14 ? DFAKE : Math.sin(T * 1.7) > .97 ? DFAKE : DOOR, fake.x + 5, fake.y - 9); PX.text(c, "1", fake.x + 6, fake.y - 29, { c: "#7dffb0" }); PX.text(c, "2", dr.x + 6, dr.y - 29, { c: "#ff77a8" }); }
    for (k in spk) spk[k].c.forEach(function (q) { spike(c, q[0], q[1], spk[k].h, spk[k].up); });
    crates.forEach(function (q) { c.drawImage(CRATE, q.x - 1, q.y - 1); }); for (k in G) { var g = G[k]; if (g.off) { ghost(c, g); continue; } var sx = g.sh || X.beat && L.bw ? Math.round(rnd(-1, 1)) : 0, tops = {}; g.c.forEach(function (q) { tops[q[0]] = Math.min(tops[q[0]] == null ? 999 : tops[q[0]], q[1]); }); g.c.forEach(function (q) { c.drawImage(q[1] === tops[q[0]] && q[1] > 40 ? TC[sg] : T2[sg], Math.round(q[0] + g.x) + sx, Math.round(q[1] + g.y)); if (sg === 0 && q[1] === 30 && g.c.length === 9) { for (var z = 0; z < U; z++) { c.fillStyle = (q[0] + z) % 6 < 3 ? "#ffec27" : "#0b0b1e"; c.fillRect(Math.round(q[0] + g.x) + sx + z, Math.round(q[1] + g.y) + 8, 1, 2); } } }); }
    turrets.forEach(function (u) { if (u.hp > 0) PX.put(c, TUR, u.x + 5, u.y + 4, { fx: u.d > 0, flash: u.fl > 0 }); });
    if (core && core.hp > 0) { PX.put(c, CORE, core.x, core.y, { flash: core.fl > 0 }); var ea = Math.atan2(P.y - core.y, P.x - core.x); PX.disc(c, core.x + Math.cos(ea) * 3, core.y + Math.sin(ea) * 3, 2, "#0b0b1e"); PX.line(c, core.x, core.y - 11, core.x, 10, "#454b63", 2); PX.bar(c, 70, 13, 100, core.hp / core.max, "#ff004d"); if (core.z) { c.fillStyle = "#0b0b1e"; c.fillRect(104, 13, 1, 7); c.fillRect(137, 13, 1, 7); } if (core.inv > 0) PX.circle(c, core.x, core.y, 16 + Math.sin(T * 20), "#8fd4ff"); if (L.gw && Math.floor(T * 8) % 2) PX.text(c, grav > 0 ? "^^^" : "vvv", 120, 60, { c: "#ffec27" }); }
    orbs.forEach(function (o) { PX.disc(c, o.x, o.y, 3, "#ff004d"); PX.disc(c, o.x, o.y, 1.5, "#ffec27"); }); shots.forEach(function (s) { c.fillStyle = "#12c2b0"; c.fillRect(Math.round(s.x) - 4, Math.round(s.y) - 1, 8, 3); c.fillStyle = "#fff"; c.fillRect(Math.round(s.x) - 3, Math.round(s.y), 6, 1); });
    if (!dead && lives > 0 && won < .25) { var f = !P.gr ? BJ : Math.abs(P.vx) < 8 ? B0 : [B1, B0, B2, B0][Math.floor(P.a / 6) % 4]; c.save(); c.translate(Math.round(P.x), Math.round(P.y - 6 * grav)); c.scale(P.d, grav); c.drawImage(f, -5, -8); c.restore(); }
    if (roll) { c.save(); c.translate(Math.round(roll.x), 74); c.rotate(roll.x / 26); c.drawImage(ROLL, -27, -27); c.restore(); for (i = 0; i < 12; i++) { var e = roll.x / 26 + i * .524; PX.line(c, roll.x + Math.cos(e) * 25, 74 + Math.sin(e) * 25, roll.x + Math.cos(e) * 29, 74 + Math.sin(e) * 29, "#d8fff0", 1); } if (roll.on && Math.random() < .7) PX.spark(roll.x + 18, 98, 1, ["#fff", "#8fd4ff"], 40, { a: -1.2, t: .6, z: 2 }); }
    front(c, T); PX.parts(c, 0, 0); c.translate(0, cy);
    if (LV[lv].dark && !(L.lit > 0) && !won) { for (var y = 0; y < RH; y += 2) for (var x = 0; x < RW; x += 2) { var d = Math.hypot(x - P.x - P.d * 6, y - P.y + 6), b = ((x >> 1) + (y >> 1)) % 2; if (d > 30 || d > 23 && b) { c.fillStyle = "#050510"; c.fillRect(x, y, 2, 2); } } if (dr && Math.floor(T * 3) % 2) { c.fillStyle = "#00e436"; c.fillRect(Math.round(dr.x) + 3, dr.y - 22, 4, 2); } }
    if (won > .25 || L.t < .3 && !dead) { var R = won ? Math.max(0, 1 - (won - .25) * 2.2) : Math.min(1, L.t / .3); c.fillStyle = "#050510"; for (y = 0; y < RH; y += 2) { var dy = y - P.y + cy + 6, rr = R * 240, hw = rr * rr > dy * dy ? Math.sqrt(rr * rr - dy * dy) : -1; if (hw < 0) c.fillRect(0, y, RW, 2); else { c.fillRect(0, y, Math.max(0, P.x - hw), 2); c.fillRect(P.x + hw, y, RW, 2); } } }
    c.restore();
    if (mode === "menu") return; var ty = V.top, s = msg.slice(0, Math.floor(msgT * 34)), max = Math.floor((RW - 4) / 8), ln = [], cur = ""; msg.split(" ").forEach(function (q) { if ((cur + " " + q).trim().length > max) { ln.push(cur); cur = q; } else cur = (cur + " " + q).trim(); }); ln.push(cur); var left = s.length;
    ln.forEach(function (q, i) { if (left > 0) PX.text(c, q.slice(0, left), w / 2 - q.length * 4, oy - 8 - ln.length * 10 + i * 10 + 3, { al: "l", c: "#7dffb0" }); left -= q.length + 1; });
    var iy = port ? oy + RH + 8 : ty - 12, ix = port ? ox : null; if (port) { c.drawImage(B0, ox, iy - 3); PX.text(c, "x" + lives, ox + 14, iy, { al: "l" }); PX.text(c, "RAUM " + (lv + 1) + "/" + LV.length, ox + RW, iy, { al: "r", c: "#ffec27" }); } else { iy = oy + 5; c.fillStyle = "#0b0b1ecc"; c.fillRect(ox + 12, oy + RH - 14, 44, 11); c.fillRect(ox + RW - 100, oy + RH - 14, 88, 11); c.drawImage(B0, 0, 0, 11, 11, ox + 14, oy + RH - 15, 11, 11); PX.text(c, "x" + lives, ox + 27, oy + RH - 12, { al: "l", ol: null }); PX.text(c, "RAUM " + (lv + 1) + "/" + LV.length, ox + RW - 14, oy + RH - 12, { al: "r", c: "#ffec27", ol: null }); } }
  /* Extras hinter und vor dem Roboter */
  function back(c, T) { var i, k, b;
    if (X.belts) for (var y = 0; y < 13; y++) for (var x = 0; x < 24; x++) { k = LV[lv].map[y][x]; if (k < "n" || k > "q") continue; var v = X.belts[k], X0 = x * U, Y = y * U; c.fillStyle = "#0b0b1e"; c.fillRect(X0, Y, U, U); c.fillStyle = "#5a6076"; c.fillRect(X0, Y, U, 1); c.fillStyle = "#2b2e3f"; c.fillRect(X0, Y + 1, U, 4); var s = ((Math.round(L.t * v) % U) + U) % U; for (i = 0; i < 5; i++) { var q = Math.abs(i - 2), z = X0 + (((v < 0 ? q : 4 - q) + s) % U); c.fillStyle = !v ? "#5a6076" : Math.abs(v) > 60 ? "#ff5a3c" : "#ffec27"; c.fillRect(z, Y + i, 2, 1); } c.fillStyle = "#454b63"; c.fillRect(X0, Y + 6, U, 1); PX.disc(c, X0 + 5, Y + 8, 1, "#8a90ab"); }
    if (X.ports) X.ports.forEach(function (p, i) { c.fillStyle = p.c; c.fillRect(p.tx - 5, p.ty - 1, 10, 1); for (var a = 0; a < 14; a++) { var w = a / 14 * 6.283 + T * 3; c.fillStyle = a % 3 ? p.c : "#fff"; c.fillRect(Math.round(p.x + Math.cos(w) * 5), Math.round(p.y - 9 + Math.sin(w) * 8), 2, 2); } c.globalAlpha = .35 + Math.sin(T * 6 + i) * .15; for (a = -6; a <= 6; a++) { w = Math.round(Math.sqrt(36 - a * a) * .62); c.fillStyle = p.c; c.fillRect(p.x - w, p.y - 9 + a, w * 2 + 1, 1); } c.globalAlpha = 1; });
    if (X.springs) X.springs.forEach(function (s) { var h = s.a > .15 ? 8 : 3; c.fillStyle = "#0b0b1e"; c.fillRect(s.x, s.y - h - 2, 10, h + 2); c.fillStyle = "#8a90ab"; for (var a = 0; a < h; a += 2) c.fillRect(s.x + 2, s.y - 1 - a, 6, 1); c.fillStyle = "#ff77a8"; c.fillRect(s.x, s.y - h - 1, 10, 2); c.fillStyle = "#fff1e8"; c.fillRect(s.x + 1, s.y - h - 1, 8, 1); });
    if (X.btn) { b = X.btn; c.fillStyle = "#0b0b1e"; c.fillRect(b.x - 6, b.y - 5, 12, 5); c.fillStyle = "#8a90ab"; c.fillRect(b.x - 5, b.y - 4, 10, 4); c.fillStyle = b.on ? "#00e436" : Math.floor(T * 4) % 2 ? "#ff004d" : "#ff77a8"; c.fillRect(b.x - 3, b.y - (b.on ? 5 : 7), 6, b.on ? 1 : 3); if (!b.on) PX.text(c, "!", b.x + 1, b.y - 24 + Math.round(Math.sin(T * 5)), { c: "#ffec27" }); }
    if (X.gates) X.gates.forEach(function (g) { PX.put(c, dead && !g.ok && Math.abs(g.x + 5 - P.x) < 12 && Math.abs(g.y - P.y) < 24 ? DFAKE : DOOR, g.x + 5, g.y - 9); PX.text(c, g.n, g.x + 6, g.y - 29, { c: "#ffec27" }); }); if (X.gates) PX.text(c, "ER LÜGT IMMER!", 121, 73, { c: "#ff77a8" });
    if (X.beat) for (i = 0; i < 2; i++) { var on = Math.floor(L.bc || 0) % 2 === i; PX.disc(c, 112 + i * 16, 28, 5, "#0b0b1e"); PX.disc(c, 112 + i * 16, 28, 4, on ? L.bw && Math.floor(T * 12) % 2 ? "#fff1e8" : ["#ffa300", "#29adff"][i] : "#2b2e3f"); } }
  function ghost(c, g) { c.fillStyle = X.beat && X.beat.a.indexOf(LV[lv].map[g.c[0][1] / U][g.c[0][0] / U]) >= 0 ? "#ffa300" : "#29adff"; c.globalAlpha = .55; g.c.forEach(function (q) { var x = q[0] + g.x, y = q[1] + g.y; for (var i = 0; i < U; i += 3) { c.fillRect(x + i, y, 1, 1); c.fillRect(x + i, y + 9, 1, 1); } c.fillRect(x, y + 4, 1, 1); c.fillRect(x + 9, y + 4, 1, 1); }); c.globalAlpha = 1; }
  function front(c, T) { var i, y;
    if (X.shad) X.shad.forEach(function (s, n) { var q = shadow(s); if (!q) return; c.save(); c.translate(Math.round(q[0]), Math.round(q[1] - 6)); c.scale(q[2], 1); c.globalAlpha = .85; c.drawImage(shade(q[3] ? [B1, B0, B2, B0][Math.floor(q[0] / 6) % 4] : BJ, (q[3] ? Math.floor(q[0] / 6) % 4 : 4) + "|" + n, n ? "#ff3d6e" : "#a066ff"), -5, -8); c.fillStyle = "#ff004d"; c.fillRect(0, -3, 1, 1); c.fillRect(3, -3, 1, 1); c.restore(); });
    if (X.beams) X.beams.forEach(function (b) { if (b.x < 0) return; var x = Math.round(b.x), y0 = b.y0 || 10, y1 = b.y1 || FL, a = beamOn(b), w = beamWarn(b); c.fillStyle = "#0b0b1e"; c.fillRect(x - 3, y0 - 1, 7, 4); c.fillRect(x - 3, y1 - 3, 7, 3); c.fillStyle = a ? "#ff004d" : w ? "#ffa300" : "#8a90ab"; c.fillRect(x - 2, y0, 5, 2); c.fillRect(x - 2, y1 - 2, 5, 2); if (a) { c.fillStyle = "#ff004d66"; c.fillRect(x - 1, y0 + 2, 3, y1 - y0 - 4); c.fillStyle = Math.floor(T * 30) % 2 ? "#ffd0dc" : "#ff77a8"; c.fillRect(x, y0 + 2, 1, y1 - y0 - 4); } else if (w && Math.floor(T * 16) % 2) { c.fillStyle = "#ffa300"; for (y = y0 + 4; y < y1 - 2; y += 5) c.fillRect(x, y, 1, 2); } if (b.dead && Math.random() < .06) PX.spark(x, 14, 3, ["#ffec27", "#fff"], 40, { g: 160 }); });
    if (X.lava) { y = Math.round(X.lava.y); for (i = 0; i < RW; i++) { var h = y + Math.round(Math.sin(i / 7 + T * 3) * 1.6 + Math.sin(i / 3 - T * 2)); c.fillStyle = "#ff004d"; c.fillRect(i, h, 1, MH - h + 4); c.fillStyle = "#ffa300"; c.fillRect(i, h, 1, 2); c.fillStyle = "#ffec27"; c.fillRect(i, h, 1, 1); } if (Math.random() < .25) PX.spark(rnd(10, 230), y, 1, ["#ffec27", "#ffa300", "#ff004d"], 30, { a: -1.57, sp: 1, t: 1 }); } }
  /* Etappe wählen: im Fenster „So steuerst du“ und nach dem Rundenende */
  function pick() { var o = open(); if (!o) return ""; return '<div class="etp" role="group" aria-label="Wo möchtest du starten?"><b>Wo möchtest du starten?</b>' + STG.map(function (g, i) { return i > o ? "" : '<button type="button" data-etp="' + i + '" aria-pressed="' + (i === sel) + '"><span>' + g[0] + "</span><small>" + g[2] + "</small></button>"; }).join("") + "<small>Es zählen nur die Punkte ab deinem Startraum. Ab Raum 1 kannst du am meisten holen.</small></div>"; }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-etp]"); if (!b) return; sel = +b.dataset.etp; document.querySelectorAll("[data-etp]").forEach(function (q) { q.setAttribute("aria-pressed", q === b); }); });
  BG = []; load(0);
  PX.game({ id: "station-schabernack", title: "Station Schabernack", how: "Bring den Putzroboter zur Tür. Klingt einfach, aber der Bordcomputer spielt dir in jedem Raum einen Streich. 24 Räume in drei Etappen warten, und sie werden immer kniffliger. Du startest mit 10 Ersatzrobotern.", chips: 190, tempo: 144, size: size, min: [244, 160], endTitle: function () { return end; }, endInfo: pick, startInfo: pick,
    buttons: [{ n: "left", side: "l", c: "#29adff" }, { n: "right", side: "l", c: "#29adff" }, { n: "up", side: "r", c: "#00e436" }, { n: "fire", side: "r", c: "#ffa300" }], key: key,
    tune: { lead: [60, 0, 63, 0, 66, 0, 65, 0, 63, 0, 60, 0, 58, 0, 60, 0, 0, 67, 0, 66, 0, 65, 0, 63, 65, 0, 63, 0, 60, 0, 0, 0, 60, 0, 63, 0, 66, 0, 65, 0, 68, 0, 67, 0, 63, 0, 60, 0, 58, 0, 59, 0, 60, 0, 63, 0, 60, 0, 0, 0, 72, 0, 0, 0], bass: [36, 0, 48, 0, 39, 0, 51, 0, 41, 0, 53, 0, 42, 0, 43, 0], arp: [[48, 51, 55], [53, 56, 60]], dr: "k.hhs.h.k.hhs.sh" },
    reset: reset, step: step, draw: draw });
  window.__game = { load: load, step: step, set lives(n) { lives = n; }, get s() { return { lv: lv, x: P.x | 0, y: P.y | 0, lives: lives, won: won, dead: dead, core: core && core.hp, dr: dr && dr.x, score: PX.inst.score | 0, mode: PX.inst.mode, tur: turrets.filter(function (u) { return u.hp > 0; }).length, crates: crates.length, f: Object.keys(L.f).length }; } };
})();
