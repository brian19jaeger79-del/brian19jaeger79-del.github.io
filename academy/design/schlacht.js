/* Lerngalaxie Academy – Welt „Sternenschlacht“ der Lumina Station (Canvas 2D, ohne Bibliotheken).
   Wird von motion.js erst geladen, wenn jemand diese Welt trägt oder anprobiert. Gleiche Schnittstelle wie worlds.js:
   ACA_SCHLACHT.open(welt, "himmel"|"land", standbild) -> Promise { canvas, size(breite), draw(sekunden), close(), lost }
   Standbilder: art/shop/w-schlacht-himmel/-land.webp · Schiffe: art/shop/bewegt/schlacht-<name>.webp
   Koordinaten: 1728 x 576. Schalter „Raumschlacht: Aktiv/Ruhig“ sitzt im Ton-Menü, solange die Welt zu sehen ist.
   NEUES SCHIFF: Bild nach bewegt/ legen, unten bei SCHIFFE und in JAEGER eintragen. */
window.ACA_SCHLACHT = (() => {
  'use strict';
  const W = 1728, H = 576, DIR = '/academy/design/art/shop/bewegt/schlacht-';

  const FARBEN = {
    rot:   { kern: '#ffe3dc', glanz: '255,62,40' },
    blau:  { kern: '#e6f4ff', glanz: '70,160,255' },
    gruen: { kern: '#e8ffe9', glanz: '80,255,130' },
    feuer: { kern: '#fff3d6', glanz: '255,165,70' },
  };

  /* blick: Richtung der Nase im Bild in Grad (0 = rechts, 90 = unten, 180 = links) · rohre = Mündungen, triebwerke = Düsen (Anteil der Bildbreite/-höhe) */
  const SCHIFFE = {
    'star-destroyer': { seite: 'imperial', gross: true, breite: 330, blick: 31, laser: 'rot',
      rohre: [[.23, .43], [.26, .46], [.52, .50], [.72, .62]], triebwerke: [] },
    'corvette': { seite: 'rebellen', gross: true, breite: 185, blick: 162, laser: 'blau',
      rohre: [[.30, .485], [.31, .67], [.54, .49]],
      triebwerke: [[.77, .30], [.83, .315], [.885, .33], [.95, .355], [.94, .465]] },
    'x-wing': { seite: 'rebellen', breite: 98, blick: 150, laser: 'blau',
      rohre: [[.06, .27], [.055, .487], [.80, .477], [.735, .747]],
      triebwerke: [[.59, .295], [.755, .33], [.74, .455]] },
    'a-wing': { seite: 'rebellen', breite: 76, blick: 146, laser: 'gruen',
      rohre: [[.20, .425], [.71, .67]], triebwerke: [[.65, .27], [.925, .365]] },
    'y-wing': { seite: 'rebellen', breite: 100, blick: 137, laser: 'blau',
      rohre: [[.03, .825], [.097, .857], [.265, .56]], triebwerke: [[.465, .27], [.86, .415]] },
    'tie-interceptor': { seite: 'imperial', breite: 86, blick: 165, laser: 'rot',
      rohre: [[.03, .405], [.035, .625], [.68, .55], [.655, .805]], triebwerke: [] },
  };
  const JAEGER = { rebellen: ['x-wing', 'y-wing', 'a-wing'], imperial: ['tie-interceptor'] };

  const SZENEN = {
    himmel: {
      station: { x: 1130, y: 270, r: 240 },        // verdeckt Schiffe, die dahinter fliegen
      band: [70, 480], staffeln: 4,
      gross: [
        { schiff: 'star-destroyer', von: [250, 70], bis: [1000, 330], dauer: 170, start: .45, tiefe: [.62, 1] },
        { schiff: 'corvette', von: [1720, 60], bis: [820, 470], dauer: 140, start: .12, tiefe: [.65, 1] },
      ],
      geschuetze: [[985, 330], [1100, 400], [1210, 350], [1270, 240], [1060, 95], [1170, 130]],
    },
    land: {
      band: [55, 235], staffeln: 3,
      gross: [
        { schiff: 'star-destroyer', von: [60, 60], bis: [1100, 165], dauer: 180, start: .35, tiefe: [.5, .7] },
        { schiff: 'corvette', von: [1760, 70], bis: [800, 190], dauer: 140, start: .25, tiefe: [.6, .85] },
      ],
      geschuetze: [[81, 398], [1036, 312], [1228, 370], [1368, 412], [1630, 470]],
    },
  };

  const MODI = {
    aktiv: { tempo: 1, staffeln: 1, feuer: .8, treffer: true },
    ruhig: { tempo: .55, staffeln: .5, feuer: .2, treffer: false },
  };
  const MAX_SCHUESSE = 30, EXPLOSIONS_PAUSE = 3, SPEICHER = 'aca-schlacht';
  let modus = 'aktiv';
  try { if (localStorage.getItem(SPEICHER) === 'ruhig') modus = 'ruhig'; } catch (e) {}

  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wahl = (a) => a[Math.random() * a.length | 0];
  const lerp = (a, b, t) => a + (b - a) * t;
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  const winkelDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const bogen = (g) => g * Math.PI / 180;
  const leinwand = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  // Leuchtpunkte werden einmal vorgerendert (schneller als shadowBlur, v. a. in Firefox)
  const glanzBilder = {};
  function glanz(farbe) {
    if (glanzBilder[farbe]) return glanzBilder[farbe];
    const c = leinwand(64, 64), g = c.getContext('2d'), rgb = FARBEN[farbe].glanz;
    const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(.18, `rgba(${rgb},.85)`);
    v.addColorStop(.5, `rgba(${rgb},.22)`);
    v.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    return glanzBilder[farbe] = c;
  }

  // Neutraler Pfeil, falls weder das Bild noch sein Ersatz vorhanden ist
  function notSprite(def) {
    const c = leinwand(256, 256), g = c.getContext('2d');
    g.translate(128, 128); g.rotate(bogen(def.blick));
    g.fillStyle = def.seite === 'imperial' ? '#7d8794' : '#cfd3d6';
    g.beginPath(); g.moveTo(105, 0); g.lineTo(-80, -48); g.lineTo(-50, 0); g.lineTo(-80, 48);
    g.closePath(); g.fill();
    return c;
  }

  // Verkleinerungsstufen: scharf in jeder Größe; je kleiner (= ferner), desto mehr Dunst
  function stufen(bild, gross) {
    const liste = [];
    let quelle = bild;
    for (let px = gross ? 512 : 256, n = 0; px >= 64; px /= 2, n++) {
      const c = leinwand(px, px), g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(quelle, 0, 0, px, px);
      quelle = c;
      const f = leinwand(px, px), h = f.getContext('2d');
      h.drawImage(c, 0, 0);
      h.globalCompositeOperation = 'source-atop';
      h.fillStyle = `rgba(12,20,36,${Math.min(.2 + n * .07, .5)})`;
      h.fillRect(0, 0, px, px);
      liste.push(f);
    }
    return liste;
  }

  /* Schiffe einmal laden, beide Flächen teilen sie sich; fehlt ein Bild, fliegt dort eine neutrale Form */
  let typen = null;
  const ladeSchiffe = () => typen || (typen = Promise.all(Object.keys(SCHIFFE).map((n) => new Promise((ok) => {
    const def = SCHIFFE[n], blick = bogen(def.blick), img = new Image();
    const fertig = (bild) => ok([n, Object.assign({}, def, { blick, nase: Math.cos(blick) < 0 ? -1 : 1,
      triebwerke: bild ? def.triebwerke : [], bilder: stufen(bild || notSprite(def), def.gross) })]);
    img.decoding = 'async'; img.onload = () => fertig(img); img.onerror = () => fertig(null);
    img.src = DIR + n + '.webp';
  }))).then(Object.fromEntries));

  /* ================================================================
   * SCHIFF – Lage, Zeichnung, Mündungen
   * ================================================================ */
  class Schiff {
    constructor(typ) {
      this.typ = typ;
      this.x = this.y = -9999; this.vx = this.vy = 0;
      this.skala = 1; this.alpha = 0; this.hinten = false;
      this.dreh = null; this.seite = null;          // seite: 1 = wie im PNG, -1 = gespiegelt
      this.warte = rnd(.4, 3); this.salve = 0;
    }
    get groesse() { return this.typ.breite * this.skala; }

    setze(x, y, skala, alpha, dt) {
      if (dt > 0 && this.dreh !== null) { this.vx = (x - this.x) / dt; this.vy = (y - this.y) / dt; }
      this.x = x; this.y = y; this.skala = skala; this.alpha = alpha;
    }
    // Die PNGs sind Schrägansichten: spiegeln und begrenzt neigen statt frei drehen
    richte(dt, maxNeigung) {
      const ziel = (this.vx < 0 ? -1 : 1) * this.typ.nase;
      if (this.seite === null) this.seite = ziel;
      this.seite = klemm(this.seite + Math.sign(ziel - this.seite) * dt * 3.2, -1, 1);
      const blick = ziel > 0 ? this.typ.blick : Math.PI - this.typ.blick;
      const soll = klemm(winkelDiff(Math.atan2(this.vy, this.vx), blick), -maxNeigung, maxNeigung);
      this.dreh = this.dreh === null ? soll : this.dreh + (soll - this.dreh) * Math.min(1, dt * 3);
    }
    punkt([fx, fy]) {
      const lx = (fx - .5) * this.groesse * this.seite, ly = (fy - .5) * this.groesse;
      const c = Math.cos(this.dreh), s = Math.sin(this.dreh);
      return [this.x + lx * c - ly * s, this.y + lx * s + ly * c];
    }
    zeichne(g, massstab, zeit) {
      if (this.alpha < .01) return;
      const b = this.groesse, liste = this.typ.bilder;
      let i = 0;
      while (i < liste.length - 1 && liste[i + 1].width >= b * massstab) i++;
      const sx = Math.abs(this.seite) < .14 ? .14 * (this.seite < 0 ? -1 : 1) : this.seite;
      g.save();
      g.globalAlpha = this.alpha;
      g.translate(this.x, this.y); g.rotate(this.dreh); g.scale(sx, 1);
      g.drawImage(liste[i], -b / 2, -b / 2, b, b);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = this.alpha * (.5 + .1 * Math.sin(zeit * 9 + this.typ.breite));
      const d = b * (this.typ.gross ? .07 : .15);
      for (const [fx, fy] of this.typ.triebwerke)
        g.drawImage(glanz('blau'), (fx - .5) * b - d / 2, (fy - .5) * b - d / 2, d, d);
      g.restore();
    }
  }

  /* ================================================================
   * FLUGBAHNEN – liefern zu t (0..1) Position und Tiefe
   * ================================================================ */
  function bahnDurchflug(szene, ausweichen) {
    const [l, r] = szene.sicht, [o, u] = szene.def.band, dir = Math.random() < .5 ? 1 : -1;
    const x0 = dir > 0 ? l - 160 : r + 160, x3 = dir > 0 ? r + 160 : l - 160;
    const y = [rnd(o, lerp(o, u, .7)), rnd(o, u), rnd(o, u), rnd(lerp(o, u, .3), u)];
    const z0 = rnd(.3, .75), z1 = rnd(.35, 1), welle = ausweichen ? rnd(14, 32) : rnd(3, 9);
    const takte = rnd(1.6, 2.8), phase = rnd(0, TAU);
    return {
      dauer: (Math.abs(x3 - x0) / rnd(95, 135)),
      ort(t) {
        const m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
        const ruhe = Math.sin(Math.PI * klemm(t, 0, 1));
        return { x: lerp(x0, x3, t),
          y: a * y[0] + b * y[1] + c * y[2] + d * y[3] + Math.sin(t * takte * TAU + phase) * welle * ruhe,
          z: lerp(z0, z1, t), hinten: false, alpha: 1 };
      },
    };
  }

  function bahnUmlauf(szene) {
    const s = szene.def.station, a = s.r * rnd(1.25, 1.5), b = s.r * rnd(.22, .42);
    const neig = rnd(-.32, .32), dir = Math.random() < .5 ? 1 : -1, start = rnd(0, TAU), runden = 1.6;
    return {
      dauer: rnd(26, 34),
      ort(t) {
        const w = start + dir * t * runden * TAU, ex = Math.cos(w) * a, ey = Math.sin(w) * b;
        const vorn = (Math.sin(w) + 1) / 2;          // 0 = hinter der Station, 1 = davor
        return { x: s.x + ex * Math.cos(neig) - ey * Math.sin(neig),
          y: s.y + ex * Math.sin(neig) + ey * Math.cos(neig),
          z: lerp(.08, .5, vorn), hinten: Math.sin(w) < 0,
          alpha: klemm(Math.min(t, 1 - t) * 14, 0, 1) };
      },
    };
  }

  /* ================================================================
   * SZENE – ein Hintergrund mit eigenem Canvas und eigener Schlacht
   * ================================================================ */
  class Szene {
    constructor(def, bild) {
      this.def = def; this.bild = bild; this.canvas = leinwand(W, H); this.g = this.canvas.getContext('2d', { alpha: false });
      this.m = 1; this.grund = leinwand(1, 1);
      this.sicht = [0, W]; this.zeit = 0;
      this.staffeln = []; this.gross = []; this.schuesse = []; this.effekte = [];
      this.pause = 0; this.explosionsPause = 1; this.geschuetzWarte = 2; this.typen = null;
    }

    starte(typen) {
      this.typen = typen;
      this.gross = this.def.gross.map((p) => ({ plan: p, t: p.start, schiff: new Schiff(typen[p.schiff]) }));
      const n = this.anzahl(1);
      for (let i = 0; i < n; i++) this.neueStaffel(rnd(.2, .65));
      this.schritt(1 / 60, MODI.ruhig); this.schritt(1 / 60, MODI.ruhig);
      this.schuesse.length = this.effekte.length = 0;
    }

    groesse(breite) {
      const b = Math.max(1, Math.min(W, Math.round(breite))), h = Math.round(b / 3);
      if (this.canvas.width === b && this.canvas.height === h && this.grund.width === b) return;
      this.canvas.width = this.grund.width = b; this.canvas.height = this.grund.height = h; this.m = b / W;
      const g = this.grund.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.bild, 0, 0, b, h);
    }

    anzahl(anteil) {
      const breite = klemm((this.sicht[1] - this.sicht[0]) / W, .4, 1);
      return Math.max(1, Math.round(this.def.staffeln * breite * anteil));
    }

    neueStaffel(t0 = 0) {
      const T = this.typen, rebell = () => T[wahl(JAEGER.rebellen)];
      const tie = T[wahl(JAEGER.imperial)], art = Math.random();
      const umlaeufe = this.staffeln.filter((s) => s.umlauf).length;
      const st = { t: t0, mitglieder: [], umlauf: false };
      const dazu = (typ, verzug, dx = 0, dy = 0) => {
        const schiff = new Schiff(typ); st.mitglieder.push({ schiff, verzug, dx, dy }); return schiff;
      };
      if (this.def.station && umlaeufe < 2 && art < .5) {
        st.umlauf = true; st.bahn = bahnUmlauf(this);
        const typ = Math.random() < .6 ? tie : rebell();
        for (let i = 0; i < 3; i++) dazu(typ, i * .75, 0, (i % 2) * 14);
      } else if (art < .78) {                       // Verfolgung mit Ausweichkurven
        st.bahn = bahnDurchflug(this, true);
        const flieht = Math.random() < .5;
        const beute = dazu(flieht ? rebell() : tie, 0);
        dazu(flieht ? tie : rebell(), 1.25, 0, 10).beute = beute;
        if (Math.random() < .4) dazu(flieht ? tie : rebell(), 1.9, 0, -26).beute = beute;
      } else {                                      // Keilformation
        st.bahn = bahnDurchflug(this, false);
        const typ = Math.random() < .5 ? tie : rebell();
        dazu(typ, 0); dazu(typ, .6, 0, -36); dazu(typ, .6, 0, 36);
      }
      this.staffeln.push(st);
    }

    alleSchiffe() {
      const l = this.gross.map((e) => e.schiff);
      for (const s of this.staffeln) for (const m of s.mitglieder) l.push(m.schiff);
      return l;
    }

    schritt(dtEcht, modus) {
      const dt = dtEcht * modus.tempo;
      this.zeit += dt;

      // Großkampfschiffe: langsame Drift, leichtes Rollen, an den Enden weiches Ein-/Ausblenden
      const [l, r] = this.sicht, schmal = klemm(Math.sqrt((r - l) / W), .5, 1);   // Hochformat: kleiner
      for (const e of this.gross) {
        const p = e.plan; e.t = (e.t + dt / p.dauer) % 1;
        const x = l + lerp(p.von[0], p.bis[0], e.t) / W * (r - l);
        const y = lerp(p.von[1], p.bis[1], e.t) + Math.sin(this.zeit * .21 + p.dauer) * 5;
        const s = e.schiff;
        s.setze(x, y, lerp(p.tiefe[0], p.tiefe[1], e.t) * schmal, .96 * klemm(Math.min(e.t, 1 - e.t) * 12, 0, 1), 0);
        s.vx = (p.bis[0] - p.von[0]) / W * (r - l) / p.dauer; s.vy = (p.bis[1] - p.von[1]) / p.dauer;
        s.richte(dt, .22);
        s.dreh += Math.sin(this.zeit * .13 + p.dauer) * .0004;
      }

      // Jäger
      for (const st of this.staffeln) {
        st.t += dt / st.bahn.dauer;
        for (const m of st.mitglieder) {
          const p = st.bahn.ort(st.t - m.verzug / st.bahn.dauer), s = m.schiff;
          const k = lerp(.3, 1, klemm(p.z, 0, 1));
          s.setze(p.x + m.dx * k, p.y + m.dy * k, k, p.alpha * lerp(.72, 1, p.z), dt);
          s.hinten = p.hinten;
          if (dt > 0) s.richte(dt, .55);
        }
      }
      this.staffeln = this.staffeln.filter((st) => st.t < 1 + 2 / st.bahn.dauer);
      this.pause -= dt;
      if (this.staffeln.length < this.anzahl(modus.staffeln) && this.pause <= 0) {
        this.neueStaffel(); this.pause = rnd(1, 3.5);
      }

      this.kampf(dt, modus);

      for (const s of this.schuesse) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.rest -= dt;
        if (s.rest <= 0 && s.ziel) this.treffer(s);
      }
      this.schuesse = this.schuesse.filter((s) => s.rest > 0);
      for (const e of this.effekte) {
        e.t += dt / e.dauer;
        if (e.teile) for (const p of e.teile) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; }
      }
      this.effekte = this.effekte.filter((e) => e.t < 1);
    }

    /* ---------- Gefecht ---------- */
    kampf(dt, modus) {
      this.explosionsPause -= dt;
      if (!modus.feuer || !dt) return;
      const [l, r] = this.sicht;
      const alle = this.alleSchiffe().filter((s) => !s.hinten && s.alpha > .5 && s.dreh !== null && s.x > l && s.x < r);
      for (const s of alle) {
        s.warte -= dt;
        if (s.warte > 0) continue;
        if (!s.salve) {
          s.ziel = this.findeZiel(s, alle);
          if (!s.ziel) { s.warte = rnd(.3, .9); continue; }
          s.salve = s.typ.gross ? wahl([2, 3, 4]) : wahl([2, 2, 3]);
        }
        const [x, y] = s.punkt(wahl(s.typ.rohre));
        this.schuss(x, y, s.ziel, s.typ.laser, s.typ.gross ? 1 : s.skala, modus);
        s.warte = --s.salve > 0 ? rnd(.13, .22) : rnd(1.6, 4.2) / modus.feuer;
      }
      // Geschütze der Station bzw. der Oberfläche
      this.geschuetzWarte -= dt;
      if (this.geschuetzWarte <= 0) {
        this.geschuetzWarte = rnd(.9, 2.6) / modus.feuer;
        const ziele = alle.filter((s) => s.typ.seite === 'rebellen');
        const von = this.def.geschuetze.filter(([x]) => x > l && x < r);
        if (ziele.length && von.length) { const [x, y] = wahl(von); this.schuss(x, y, wahl(ziele), 'rot', .8, modus); }
      }
    }

    findeZiel(s, alle) {
      if (s.beute && alle.includes(s.beute)) return s.beute;
      const kurs = Math.atan2(s.vy, s.vx);
      const moeglich = alle.filter((z) => {
        if (z.typ.seite === s.typ.seite) return false;
        const dx = z.x - s.x, dy = z.y - s.y, d = Math.hypot(dx, dy);
        if (d < 70 || d > 780) return false;
        return s.typ.gross || Math.abs(winkelDiff(Math.atan2(dy, dx), kurs)) < .6;   // Jäger feuern nach vorn
      });
      return moeglich.length ? wahl(moeglich) : null;
    }

    schuss(x, y, ziel, farbe, staerke, modus) {
      if (this.schuesse.length >= MAX_SCHUESSE) return;
      const tempo = 620, gb = ziel.typ.gross ? ziel.groesse * .16 : 0;
      const flug = Math.hypot(ziel.x - x, ziel.y - y) / tempo;
      const trifft = modus.treffer && this.explosionsPause <= 0 && Math.random() < (ziel.typ.gross ? .5 : .3);
      const zx = ziel.x + ziel.vx * flug + rnd(-gb, gb), zy = ziel.y + ziel.vy * flug + rnd(-gb, gb) * .5;
      const w = Math.atan2(zy - y, zx - x) + (trifft ? 0 : rnd(.03, .09) * (Math.random() < .5 ? -1 : 1));
      if (trifft) this.explosionsPause = EXPLOSIONS_PAUSE * rnd(.8, 1.8);
      const dauer = trifft ? Math.hypot(zx - x, zy - y) / tempo : flug * 1.25 + .15;
      this.schuesse.push({ x, y, vx: Math.cos(w) * tempo, vy: Math.sin(w) * tempo, w, farbe,
        lang: 15 + 17 * staerke, dick: .7 + staerke, rest: dauer, ziel: trifft ? ziel : null });
      this.effekte.push({ art: 'blitz', x, y, r: 7 + 10 * staerke, farbe, t: 0, dauer: .14 });
    }

    treffer(s) {
      const k = s.ziel.typ.gross ? .8 : .5 + s.ziel.skala * .5;
      this.effekte.push({ art: 'explosion', x: s.x, y: s.y, r: 23 * k, farbe: 'feuer', t: 0, dauer: .95,
        teile: Array.from({ length: 11 }, () => { const w = rnd(0, TAU), v = rnd(18, 75) * k;
          return { x: 0, y: 0, vx: Math.cos(w) * v, vy: Math.sin(w) * v, r: rnd(.8, 2) * k }; }) });
    }

    /* ---------- Zeichnen ---------- */
    zeichne() {
      const g = this.g;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(this.grund, 0, 0);
      g.setTransform(this.m, 0, 0, this.m, 0, 0);
      const jaeger = [];
      for (const st of this.staffeln) for (const m of st.mitglieder) if (m.schiff.dreh !== null) jaeger.push(m.schiff);
      jaeger.sort((a, b) => a.skala - b.skala);

      const st = this.def.station;
      if (st) {                                     // erst die Schiffe dahinter, dann die Station darüber
        for (const s of jaeger) if (s.hinten) s.zeichne(g, this.m, this.zeit);
        g.save(); g.beginPath(); g.arc(st.x, st.y, st.r, 0, TAU); g.clip();
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.grund, 0, 0); g.restore();
      }
      for (const s of jaeger) if (!s.hinten && s.skala < .55) s.zeichne(g, this.m, this.zeit);
      for (const e of this.gross) e.schiff.zeichne(g, this.m, this.zeit);
      for (const s of jaeger) if (!s.hinten && s.skala >= .55) s.zeichne(g, this.m, this.zeit);

      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      for (const s of this.schuesse) {
        const f = FARBEN[s.farbe], ex = Math.cos(s.w) * s.lang, ey = Math.sin(s.w) * s.lang;
        const a = s.ziel ? 1 : klemm(s.rest * 5, 0, 1);
        g.beginPath(); g.moveTo(s.x - ex, s.y - ey); g.lineTo(s.x, s.y);
        g.globalAlpha = a * .28; g.strokeStyle = `rgb(${f.glanz})`; g.lineWidth = s.dick * 4.5; g.stroke();
        g.globalAlpha = a * .9; g.lineWidth = s.dick * 1.7; g.stroke();
        g.strokeStyle = f.kern; g.lineWidth = s.dick * .7; g.stroke();
      }
      for (const e of this.effekte) {
        const aus = 1 - e.t;
        if (e.art === 'blitz') {
          g.globalAlpha = aus * .85; g.drawImage(glanz(e.farbe), e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
          continue;
        }
        const kern = e.r * (.7 + e.t * .9);
        g.globalAlpha = aus * aus * .85; g.drawImage(glanz('feuer'), e.x - kern, e.y - kern, kern * 2, kern * 2);
        g.globalAlpha = aus * .5; g.strokeStyle = `rgb(${FARBEN.feuer.glanz})`; g.lineWidth = 1.6 * aus + .2;
        g.beginPath(); g.arc(e.x, e.y, e.r * (.25 + 1.15 * Math.sqrt(e.t)), 0, TAU); g.stroke();
        g.fillStyle = FARBEN.feuer.kern; g.globalAlpha = aus;
        for (const p of e.teile) { g.beginPath(); g.arc(e.x + p.x, e.y + p.y, p.r * aus + .2, 0, TAU); g.fill(); }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- Schalter im Ton-Menü ---------- */
  const offen = new Set();
  function schalter() {
    let b = document.getElementById('schlachtBtn');
    if (!offen.size) { if (b) b.remove(); return; }
    if (!b) {
      const nach = document.getElementById('sfx'); if (!nach) return;
      b = document.createElement('button'); b.type = 'button'; b.id = 'schlachtBtn'; b.className = 'setting';
      b.innerHTML = 'Raumschlacht<span></span>';
      b.addEventListener('click', () => { modus = modus === 'aktiv' ? 'ruhig' : 'aktiv'; try { localStorage.setItem(SPEICHER, modus); } catch (e) {} schalter(); });
      nach.after(b);
    }
    b.setAttribute('aria-pressed', modus === 'aktiv'); b.lastChild.textContent = modus === 'aktiv' ? 'Aktiv' : 'Ruhig';
  }

  async function open(welt, teil, bild) {
    const s = new Szene(SZENEN[teil], bild); s.starte(await ladeSchiffe());
    let vorher = null;
    const w = { canvas: s.canvas, lost: false, size: (x) => s.groesse(x),
      draw(t) { const dt = vorher === null ? 0 : klemm(t - vorher, 0, .08); vorher = t; if (dt) s.schritt(dt, MODI[modus]); s.zeichne(); },
      close() { s.canvas.remove(); offen.delete(w); schalter(); } };
    offen.add(w); schalter();
    return w;
  }
  return { open };
})();
