/* Zuckersturz – Noten und Instrumente der Musikstücke (0 Pop, 1 Swing, 2 Karneval, 3 Club). Wird vom Spiel NICHT geladen: noten-rendern.py erzeugt daraus die mp3-Dateien in diesem Ordner. ZMUSIK.neu(ac, ziel) liefert step(n, at, st, heat, v, key): n zählt Achtel, st = Länge einer Achtel in Sekunden, heat 0 bis 1.
   Jedes Stück: 32 Takte (A A B A). Je höher heat, desto mehr Instrumente und desto schneller (ZMUSIK.tempo). */
window.ZMUSIK = (function () {
  "use strict";
  var N = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };
  function hz(s, key) { var m = /^([A-G][b#]?)(\d)$/.exec(s); return 440 * Math.pow(2, (N[m[1]] + (key || 0) + (m[2] - 4) * 12 - 9) / 12); }
  function mel(b) { return b.map(function (t) { var o = {}, p = 0; t.split(" ").forEach(function (q) { var a = q.split(":"); if (a[0] !== "-") o[p] = [a[0], +a[1]]; p += +a[1]; }); if (p !== 16) throw new Error("Takt " + t + " = " + p); return o; }); }
  /* Akkorde: Grundton Bass, Quinte Bass, Töne */
  var CH = { C: ["C2", "G2", "G4 C5 E5"], G: ["G1", "D2", "G4 B4 D5"], Am: ["A1", "E2", "A4 C5 E5"], F: ["F1", "C2", "A4 C5 F5"], Em: ["E2", "B1", "G4 B4 E5"], Dm: ["D2", "A1", "F4 A4 D5"], A7: ["A1", "E2", "G4 C#5 E5"], D7: ["D2", "A1", "F#4 C5 D5"], G7: ["G1", "D2", "F4 B4 D5"], Fo: ["F#1", "C2", "A4 C5 Eb5"] };
  var S = [
    { t: [124, 34], ch: "F G Em Am F G C C Am F C G Am F G G".split(" "), m: mel(["A5:3 C6:3 A5:2 G5:2 A5:2 C6:4", "B5:3 D6:3 B5:2 A5:2 B5:2 G5:4", "G5:3 B5:3 G5:2 E5:2 G5:2 B5:4", "C6:3 B5:3 A5:2 E5:4 -:4", "A5:3 C6:3 A5:2 G5:2 A5:2 C6:2 D6:2", "E6:3 D6:3 B5:2 G5:4 A5:2 B5:2", "C6:3 G5:3 E5:2 G5:2 C6:2 E6:4", "D6:2 C6:6 -:8",
      "E6:4 C6:2 A5:2 C6:4 E6:4", "F6:4 E6:2 C6:2 A5:4 C6:4", "G6:4 E6:2 C6:2 G5:2 C6:2 E6:4", "D6:6 B5:2 D6:4 G5:4", "E6:4 C6:2 A5:2 C6:2 D6:2 E6:4", "F6:3 E6:3 F6:2 A6:4 F6:4", "G6:3 F6:3 E6:2 D6:3 E6:3 F6:2", "G6:8 -:2 G5:2 A5:2 B5:2"]) },
    { t: [116, 32], sw: .16, ch: "C A7 Dm G7 C A7 D7 G7/C F Fo C A7 D7 D7 G7 G7".split(" "), m: mel(["G5:2 A5:1 G5:1 E5:2 C5:2 G5:2 A5:1 G5:1 E5:4", "A5:2 B5:1 A5:1 G5:2 E5:2 C#5:4 E5:2 G5:2", "F5:2 A5:1 F5:1 D5:2 F5:2 A5:3 C6:3 A5:2", "B5:2 A5:1 G5:1 F5:2 D5:2 B4:2 D5:2 G5:4", "G5:2 A5:1 G5:1 E5:2 C5:2 E5:2 G5:2 C6:4", "C#6:2 B5:1 A5:1 G5:2 E5:2 A5:4 G5:2 A5:2", "A5:3 F#5:3 D5:2 C6:3 A5:3 F#5:2", "G5:2 B5:2 D6:2 F6:2 E6:2 C6:2 -:4",
      "A5:4 C6:2 A5:2 F6:6 C6:2", "A5:4 C6:2 A5:2 Eb6:6 C6:2", "G5:4 C6:2 G5:2 E6:6 C6:2", "E6:2 C#6:2 A5:2 G5:2 E5:4 -:4", "F#5:2 A5:2 C6:2 A5:2 D6:4 C6:2 A5:2", "F#6:3 D6:3 C6:2 A5:4 F#5:4", "G5:1 A5:1 B5:1 C6:1 D6:2 B5:2 F6:4 D6:4", "G6:2 -:2 G6:2 -:2 G5:2 G5:2 A5:2 B5:2"]) },
    { t: [118, 34], ch: "C G Am F C G F G F G C Am F G C G".split(" "), m: mel(["E5:3 G5:3 C6:4 B5:2 C6:4", "D6:3 B5:3 G5:4 A5:2 B5:4", "C6:3 A5:3 E5:4 A5:2 C6:4", "A5:3 C6:3 F6:4 E6:2 C6:4", "E6:3 G5:3 C6:4 D6:2 E6:4", "D6:3 B5:3 G5:4 B5:2 D6:4", "C6:2 A5:2 F5:2 A5:2 C6:2 D6:2 F6:4", "E6:2 D6:2 B5:2 G5:2 D6:4 -:4",
      "F6:2 F6:2 -:2 E6:2 C6:4 A5:4", "G6:2 G6:2 -:2 F6:2 D6:4 B5:4", "E6:2 G6:2 E6:2 C6:2 G5:2 C6:2 E6:4", "C6:3 E6:3 A5:4 -:6", "A5:2 C6:2 F6:2 A6:2 G6:2 F6:2 C6:4", "B5:2 D6:2 G6:2 B6:2 A6:2 G6:2 D6:4", "G6:3 E6:3 C6:2 G6:3 E6:3 C6:2", "D6:2 B5:2 G5:2 B5:2 D6:2 F6:2 G6:4"]) },
    { t: [126, 18], ch: "Am F C G Am F C G Am F C G Am F C G".split(" "), m: mel(["A5:3 A5:3 C6:2 E6:3 D6:3 C6:2", "A5:3 A5:3 C6:2 D6:3 C6:3 A5:2", "G5:3 G5:3 C6:2 E6:3 D6:3 C6:2", "D6:3 B5:3 G5:2 B5:4 D6:4", "A5:3 A5:3 C6:2 E6:3 D6:3 C6:2", "A5:3 A5:3 C6:2 D6:3 C6:3 A5:2", "G6:3 E6:3 C6:2 E6:3 D6:3 C6:2", "D6:3 E6:3 D6:2 B5:2 G5:2 -:4",
      "E6:8 C6:4 D6:4", "C6:8 A5:4 C6:4", "E6:8 G6:4 E6:4", "D6:12 B5:4", "E6:8 C6:4 E6:4", "F6:8 E6:4 C6:4", "G6:8 E6:4 G6:4", "D6:4 D6:4 D6:2 D6:2 D6:2 D6:2"]) }];
  function neu(ac, ziel) {
    var out = ac.createDynamicsCompressor(), vor = ac.createGain(), duck = ac.createGain(), hall = ac.createConvolver(), hg = ac.createGain(), echo = ac.createDelay(1), eg = ac.createGain(), er = ac.createGain(), nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), q = nb.getChannelData(0), i, c;
    for (i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
    var ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (c = 0; c < 2; c++) { q = ir.getChannelData(c); for (i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } hall.buffer = ir;
    out.threshold.value = -14; out.ratio.value = 4; out.attack.value = .004; out.release.value = .14; vor.gain.value = .62; var tief = ac.createBiquadFilter(), hoch = ac.createBiquadFilter(); tief.type = "lowshelf"; tief.frequency.value = 130; tief.gain.value = -2.5; hoch.type = "highshelf"; hoch.frequency.value = 2400; hoch.gain.value = 4; vor.connect(tief); tief.connect(hoch); hoch.connect(out); out.connect(ziel); duck.connect(vor); hg.gain.value = .3; hall.connect(hg); hg.connect(vor); echo.delayTime.value = .3; er.gain.value = .3; eg.gain.value = .35; echo.connect(er); er.connect(echo); echo.connect(eg); eg.connect(vor);
    function seite(p, dest) { var s = ac.createStereoPanner(); s.pan.value = p; s.connect(dest); return s; }
    var L = seite(-.55, vor), R = seite(.55, vor), HR = seite(.3, vor), GL = seite(-.28, vor), GR = seite(.28, vor), DL = seite(-.75, duck), DR = seite(.75, duck), gz = 0;
    function env(at, d, v, a, dest, sus) { var g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + (a || .004)); if (sus) { g.gain.setValueAtTime(v * sus, Math.max(at + d * .8, at + (a || .004) + .01)); g.gain.linearRampToValueAtTime(.0001, at + d); } else g.gain.exponentialRampToValueAtTime(.0001, at + d); g.connect(dest); return g; }
    function osc(ty, f, at, d, dest, det, to, vib) { var o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to[0], at + to[1]); if (det) o.detune.value = det; if (vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.8; lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(vib, at + .22); l.connect(lg); lg.connect(o.detune); l.start(at); l.stop(at + d + .03); } o.connect(dest); o.start(at); o.stop(at + d + .03); }
    function lp(f, at, d, dest, to, Q) { var l = ac.createBiquadFilter(); l.type = "lowpass"; l.Q.value = Q || .7; l.frequency.setValueAtTime(f, at); if (to) l.frequency.exponentialRampToValueAtTime(to, at + d); l.connect(dest); return l; }
    function rausch(at, d, v, ty, f, Q, dest) { var s = ac.createBufferSource(), l = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; l.type = ty; l.frequency.value = f; l.Q.value = Q || .7; s.connect(l); l.connect(env(at, d, v, .001, dest || vor)); s.start(at, Math.random() * .7); s.stop(at + d + .02); }
    /* Schlagzeug */
    function kick(at, v) { osc("sine", 165, at, .26, env(at, .26, .34 * v, .002, vor), 0, [54, .09]); rausch(at, .014, .3 * v, "lowpass", 4500); duck.gain.setValueAtTime(.45, at); duck.gain.linearRampToValueAtTime(1, at + .17); }
    function clap(at, v) { [0, .011, .023].forEach(function (d, j) { rausch(at + d, j > 1 ? .15 : .02, .34 * v, "bandpass", 1700, .9); }); rausch(at, .1, .05 * v, "highpass", 5000, .7, hall); }
    function snare(at, v) { rausch(at, .11, .22 * v, "highpass", 1900); osc("triangle", 230, at, .08, env(at, .08, .2 * v, .001, vor), 0, [150, .06]); }
    function hat(at, v, d) { rausch(at, d || .035, .2 * v, "highpass", 7600, .7, HR); }
    function crash(at) { rausch(at, 1.1, .11, "highpass", 5200); }
    function tom(at, f, v) { osc("sine", f * 1.5, at, .16, env(at, .16, .26 * v, .002, vor), 0, [f, .07]); }
    /* Instrumente */
    function bass(f, at, d, v) { var g = env(at, d, .1 * v, .004, duck, .8), l = lp(2200, at, d, g, 420, 3); osc("sawtooth", f, at, d, l); osc("square", f, at, d, l, 6); osc("sine", f, at, d, env(at, d, .085 * v, .004, duck, .9)); }
    function saw(fs, at, d, v, hell) { [[DL, -12, -5], [DR, 12, 5]].forEach(function (z) { var g = env(at, d, .05 * v, .006, z[0], .75), l = lp(hell * 1.3, at, d, g, hell * .6); g.connect(hall); fs.forEach(function (f) { osc("sawtooth", f, at, d, l, z[1]); osc("sawtooth", f, at, d, l, z[2]); }); }); }
    function glocke(f, at, v) { var vor = gz++ % 2 ? GL : GR; osc("sine", f, at, .5, env(at, .5, .24 * v, .002, vor)); osc("sine", f * 2, at, .3, env(at, .3, .1 * v, .002, vor)); osc("sine", f * 4, at, .12, env(at, .12, .1 * v, .001, vor)); osc("triangle", f, at, .22, env(at, .22, .06 * v, .002, echo)); }
    function chip(f, at, d, v) { var g = env(at, d, .075 * v, .008, vor, .7), l = lp(4200, at, d, g, 2400); g.connect(echo); osc("square", f, at, d, l, -5, null, 14); osc("sawtooth", f, at, d, l, 6, null, 14); }
    function klavier(fs, at, d, v) { var j = 0; fs.forEach(function (f) { var l = lp(3400, at, d, env(at, d, .13 * v, .002, j++ % 2 ? L : R), 900); osc("triangle", f, at, d, l); osc("sawtooth", f, at, d, l, 4); }); }
    function klari(f, at, d, v) { var g = env(at, d, .066 * v, .018, vor, .85), l = lp(3000, at, d, g); g.connect(hall); osc("square", f, at, d, l, 0, null, 20); osc("sine", f, at, d, l); }
    function blech(fs, at, d, v) { var g = env(at, d, .075 * v, .012, vor, .8), l = lp(900, at, .06, g, 3600); g.connect(hall); fs.forEach(function (f) { osc("sawtooth", f, at, d, l, -7); osc("sawtooth", f, at, d, l, 7); }); }
    function pan(f, at, v) { osc("sine", f * 1.012, at, .55, env(at, .55, .21 * v, .003, vor), 0, [f, .035]); osc("sine", f * 2.003, at, .4, env(at, .4, .16 * v, .003, vor)); osc("sine", f * 3.01, at, .18, env(at, .18, .09 * v, .002, vor)); osc("triangle", f * 2, at, .25, env(at, .25, .035 * v, .003, hall)); }

    /* Club: Pluck (breit, mit Hall und Echo), rollender Bass, Acid, Stimmschnipsel */
    function pluck(f, at, d, v, hell) { [[L, -9], [R, 9]].forEach(function (z) { var g = env(at, d, .125 * v, .003, z[0]), l = lp(hell, at, d * .7, g, 700, 2); g.connect(hall); g.connect(echo); osc("sawtooth", f, at, d, l, z[1]); osc("sawtooth", f, at, d, l, z[1] * -.4); osc("square", f / 2, at, d, l); }); }
    function roll(f, at, d, v, hell) { var g = env(at, d, .15 * v, .004, duck, .7), l = lp(hell, at, d, g, 240, 5); osc("sawtooth", f * 2, at, d, l); osc("square", f, at, d, l); osc("sine", f, at, d, env(at, d, .13 * v, .004, duck, .85)); }
    function acid(f, at, d, v, cut) { osc("sawtooth", f, at, d, lp(cut, at, d, env(at, d, .05 * v, .003, GR), cut * .3, 13)); }
    function ah(f, at, d, v) { var g = env(at, d, .32 * v, .012, duck, .7); g.connect(echo); g.connect(hall); [[760, 6], [1180, 8], [2700, 9]].forEach(function (z, j) { var b = ac.createBiquadFilter(), a = ac.createGain(); b.type = "bandpass"; b.frequency.value = z[0]; b.Q.value = z[1]; a.gain.value = [1, .7, .35][j]; b.connect(a); a.connect(g); osc("sawtooth", f, at, d, b, -6, [f * 1.001, d], 10); osc("sawtooth", f, at, d, b, 6); }); }

    function s16(i, at, st, h, v, key) { /* i = Sechzehntel seit Beginn, st = Länge einer Sechzehntel */
      var p = S[v], e = i % 16, bar = Math.floor(i / 16) % 32, part = Math.floor(bar / 8), src = (part === 2 ? 8 : 0) + bar % 8, cn = p.ch[src].split("/"), C = CH[cn[e > 7 && cn[1] ? 1 : 0]], T = C[2].split(" ").map(function (x) { return hz(x, key); }), r = hz(C[0], key), q5 = hz(C[1], key), n = p.m[src][e], f = n && hz(n[0], key), d = n && n[1] * st, voll = part > 0, B = part === 2, last = bar % 8 === 7, end = last && e > 11;
      if (e === 0 && bar % 8 === 0 && h > .1) crash(at);
      if (v === 0) { /* Bubblegum-Pop */
        if (e % 4 === 0) kick(at, 1); if (e === 4 || e === 12) clap(at, 1); if (e % 4 === 2) hat(at, 1.2, .08); else if (h > .3 || voll && e % 2 === 0) hat(at, .55);
        if (e % 4 === 2 || (h > .5 && e % 4 === 3)) bass(r * (e > 11 ? 2 : 1), at, st * 1.7, 1); if (e % 4 === 0) bass(r, at, st * .9, .6);
        if ([0, 3, 6, 10, 12].indexOf(e) >= 0) saw(T, at, st * (e === 12 ? 3.4 : 2), .9 + h * .4, 2400 + h * 3600);
        if (f) { glocke(f, at, B ? .75 : 1); if (voll || h > .45) chip(f, at, d * .92, B ? 1.1 : .75); if (h > .65) glocke(f * 2, at, .4); }
        if (h > .4 || B) { if (e % 2 === 0) glocke(T[(e / 2) % 3] * 2, at, .22); }
        if (end) snare(at, .5 + (e - 12) * .18);
      } else if (v === 1) { /* Zucker-Swing */
        if (e % 4 === 0) kick(at, .95); if (e === 4 || e === 12) { clap(at, .8); snare(at, .6); } if (e % 4 === 2) hat(at, 1.2, .07); if (e % 4 === 3) hat(at, .8); if (h > .5 && e % 4 === 1) hat(at, .4);
        if (e % 8 === 0) bass(r, at, st * 3, 1); else if (e % 8 === 4) bass(q5, at, st * 3, .95); else if (e === 14) bass(r * 1.122, at, st * 1.6, .7); else if (h > .5 && e % 4 === 3) bass(r * 2, at, st * .9, .5);
        if (e % 4 === 2) klavier(T, at, .17, 1); if (h > .35 && e === 11) klavier(T, at, .12, .7);
        if (f) { klari(f, at, d * .9, B ? .8 : 1); if (voll && !B || h > .55) klavier([f, f * 2], at, .2, .55); if (B) blech([f / 2, f], at, d * .85, .8); }
        if (!B && (voll || h > .4) && (bar % 2 ? e === 6 || e === 7 || e === 10 : e === 14)) blech(T, at, st * 1.3, .9); if (h > .65 && e === 0) blech(T.map(function (x) { return x * 2; }), at, st * 1.6, .55);
        if (end) snare(at, .5 + (e - 12) * .15);
      } else if (v === 3) { /* Candy Club: House. Teil 3 = Aufbau, danach Drop */
        var auf = B && bar % 8 > 3, w = (bar % 4 * 16 + e) / 64, stumm = auf && h < .5, dr = part === 3;
        if (e % 4 === 0 && !(stumm && bar % 8 > 5)) { kick(at, dr ? 1.25 : 1.12); }
        if ((e === 4 || e === 12) && !stumm) clap(at, voll ? 1 : .8); if (e % 4 === 2) hat(at, stumm ? .7 : 1.4, .11); if (h > .3 || voll) hat(at, e % 2 ? .5 : .32, .025);
        if (dr && (e === 7 || e === 15)) clap(at, .35); if (h > .5 && (e === 3 || e === 6 || e === 11)) tom(at, 260, .45);
        if (e % 4 && !stumm) roll(e === 7 || e === 15 ? r * 2 : e === 14 && bar % 2 ? q5 : r, at, st * .95, e % 4 === 1 ? .55 : 1, 500 + h * 900 + (dr ? 500 : 0));
        if ([2, 5, 8, 11, 14].indexOf(e) >= 0 && (voll || h > .4)) klavier(T, at, .2, dr ? 1 : .75);
        if (B || dr) { if (e === 0) saw(T, at, st * 15.5, .8, B ? 900 + w * 4000 : 3200); } else if (e === 3 || e === 10) saw(T, at, st * 1.4, 1, 2600);
        if (f) { pluck(f, at, B ? Math.max(.3, d * .8) : .28, 1, 2600 + h * 2600 + (dr ? 1400 : 0)); if (dr || h > .6) pluck(f * 2, at, .2, .45, 6000); }
        if ((voll && !B || h > .4) && bar % 2 && (e === 6 || e === 9 || e === 12)) ah(T[e === 9 ? 2 : 1], at, st * 1.8, 1);
        if (h > .45) acid(r * [2, 4, 2, 2, 6, 4, 2, 4][(i * 3) % 8], at, st * .9, 1, 700 + 1900 * (.5 + .5 * Math.sin(i * .049)));
        if (auf) { rausch(at, st * 1.1, .03 + .13 * w, "bandpass", 1200 + 7000 * w, 1.2); if (w > .5 ? e % 2 === 0 || w > .75 : e % 4 === 0) snare(at, .3 + .6 * w); }
        if (end && !B) snare(at, .4 + (e - 12) * .15);
      } else { /* Bonbon-Karneval */
        if (e % 4 === 0) kick(at, 1); if (e === 3 || e === 6 || e === 11 || e === 14) snare(at, e === 6 || e === 14 ? .85 : .55); if (e === 4 || e === 12) clap(at, voll || h > .3 ? .7 : .4); hat(at, e % 4 === 2 ? 1 : e % 2 ? .4 : .55, e % 4 === 2 ? .06 : .025);
        if (h > .25 || voll) { if (e === 2 || e === 7 || e === 10) tom(at, 200, .7); if (e === 5 || e === 13 || e === 15) tom(at, 285, .6); }
        if ([0, 3, 6, 10, 12].indexOf(e) >= 0) bass(e === 6 || e === 12 ? q5 : e === 10 ? r * 2 : r, at, st * 1.9, 1);
        if (e % 4 === 2) saw(T, at, st * 1.3, .9 + h * .3, 3000 + h * 2500); if (h > .35 && e % 8 === 5) saw(T, at, st, .6, 3500);
        if (f) { pan(f, at, 1.05); if (n[1] > 3) { pan(f, at + st * 2, .4); if (n[1] > 4 || h > .3) pan(f, at + st, .25); } if (voll || h > .5) pan(f * .5, at, .5); if (h > .65) glocke(f * 2, at, .4); if (B) blech([f / 2, f], at, d * .8, .6); }
        if ((part === 1 || part === 3 || h > .5) && !B && (e === 0 || e === 3) && bar % 2 === 0) blech(T, at, st * 1.8, .8);
        if (end) { snare(at, .6 + (e - 12) * .1); tom(at, 330 - (e - 12) * 45, .9); } } }
    return { step: function (n, at, st, h, v, key) { s16(n * 2, at, st / 2, h, v, key || 0); s16(n * 2 + 1, at + st / 2 * (1 + (S[v].sw || 0) * 2), st / 2, h, v, key || 0); echo.delayTime.setTargetAtTime(st * 1.5, at, .05); } };
  }
  return { S: S, neu: neu, tempo: function (v, h) { return S[v].t[0] + S[v].t[1] * h; }, takte: 32 };
})();
