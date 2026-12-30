/* Vocab Voyager · wachsende Fortschrittsbilder (Palme, Rakete, Gemälde, Baum, Blume, Leuchtturm, Hochhaus, Burg)
   Jede Etappe = ein Stück des Objekts. Etappe 1 unten, neue Stücke wachsen nach oben. Noch nicht freigeschaltete Etappen liegen im Nebel.
   Segment-Zeichnungen: viewBox 0 0 140 190 (y=190 unten). Spitze: viewBox 0 0 300 170, Mitte x=150. */
(function () {
  const W = 140, H = 190, MID = 70, ARMY = 70;
  const sin = Math.sin;
  const r = (a) => Math.round(a * 10) / 10;

  /* Welches Bild zu welchem Thema passt */
  const MAP = {
    travel: "palm",
    tech: "rocket", eng: "rocket", ai: "rocket",
    art: "paint", design: "paint", prince: "paint", crafts: "paint",
    basic: "tree", everyday: "tree", phrasal: "tree", irr: "tree",
    feel: "flower", env: "flower", doom: "flower",
    abi: "lighthouse", analysis: "lighthouse", toolkit: "lighthouse", false: "lighthouse",
    dystopia: "tower", graphs: "tower", opinion: "lighthouse", summary: "tree", mediation: "palm", cartoon: "paint", jobs: "tower", interview: "tower",
    dragon: "castle", ride: "castle", ssinfo: "castle", romeo: "castle",
  };

  /* ---------------- Palme ---------------- */
  const palmX = (i) => MID + 10 * sin(i * 0.8);
  const palm = {
    name: "Palme", my: "Deine Palme", emo: "🌴", grow: "🌴 Deine Palme ist gewachsen!",
    seg(i, st, side) {
      const a = palmX(i), b = palmX(i + 1); let s = "";
      for (let k = 0; k < 4; k++) {
        const t0 = k / 4, t1 = (k + 1) / 4, y0 = H - t0 * H, y1 = H - t1 * H, x0 = a + (b - a) * t0, x1 = a + (b - a) * t1, w0 = 13 - i * 0.25, w1 = 12 - i * 0.25;
        s += `<path d="M${r(x0 - w0)} ${r(y0)} L${r(x1 - w1 - 2)} ${r(y1)} L${r(x1 + w1 + 2)} ${r(y1)} L${r(x0 + w0)} ${r(y0)}Z" fill="${k % 2 ? "#c48a52" : "#b37b45"}" stroke="#8a5a2e" stroke-width="1.5"/>`;
        s += `<path d="M${r(x1 - w1 - 1)} ${r(y1 + 5)} q${r(w1 + 1)} 5 ${r(2 * w1 + 2)} 0" stroke="#8a5a2e" stroke-width="1.5" fill="none" opacity=".6"/>`;
      }
      const xa = a + (b - a) * (1 - ARMY / H), dir = side === "L" ? -1 : 1, ex = side === "L" ? 0 : W;
      s += `<path d="M${r(xa)} ${ARMY} C ${r(xa + dir * 30)} ${ARMY - 26}, ${r(ex - dir * 22)} ${ARMY - 18}, ${ex} ${ARMY + 6} C ${r(ex - dir * 26)} ${ARMY - 4}, ${r(xa + dir * 26)} ${ARMY - 8}, ${r(xa)} ${ARMY + 4}Z" fill="#4fb36a" stroke="#2f8a4b" stroke-width="1.5"/>`;
      for (let k = 1; k < 6; k++) { const xx = xa + dir * (k * (Math.abs(ex - xa) / 6)); s += `<path d="M${r(xx)} ${ARMY - 9 + k * 1.2} l${dir * 4} 10" stroke="#2f8a4b" stroke-width="1.4"/>`; }
      if (st >= 2) s += `<circle cx="${r(xa + dir * 10)}" cy="${ARMY + 12}" r="6" fill="#7a4a1f"/><circle cx="${r(xa + dir * 20)}" cy="${ARMY + 14}" r="6" fill="#8d5a2b"/>`;
      return s;
    },
    top(n, done) {
      const dx = palmX(n) - MID, cx = 150 + dx, cy = 150; let s = `<g>`;
      const L = [[-120, 40, "#3fa55c"], [-95, -20, "#56bd6f"], [-50, -60, "#4aae63"], [0, -75, "#5cc476"], [50, -60, "#4aae63"], [95, -20, "#56bd6f"], [120, 40, "#3fa55c"]];
      L.forEach(([x, y, c]) => { s += `<path d="M${cx} ${cy} Q ${cx + x * 0.45} ${cy + y * 0.9 - 30}, ${cx + x} ${cy + y} Q ${cx + x * 0.5} ${cy + y * 0.6 - 4}, ${cx} ${cy + 8}Z" fill="${c}" stroke="#2f8a4b" stroke-width="2"/>`; });
      s += `<circle cx="${cx - 9}" cy="${cy + 6}" r="9" fill="#7a4a1f"/><circle cx="${cx + 8}" cy="${cy + 8}" r="9" fill="#8d5a2b"/><circle cx="${cx}" cy="${cy + 15}" r="8" fill="#6b3f18"/>`;
      if (done) s += `<text x="${cx + 70}" y="${cy - 50}" font-size="34" class="bob">🦜</text>`;
      return s + "</g>";
    },
    base(dx) { const cx = 150 + dx; return `<ellipse cx="${cx}" cy="40" rx="70" ry="16" fill="#e9c98a"/><path d="M${cx - 13} 0 L${cx - 18} 34 L${cx + 18} 34 L${cx + 13} 0Z" fill="#b37b45" stroke="#8a5a2e" stroke-width="1.5"/><text x="${cx - 120}" y="78" font-size="26">🐚</text><text x="${cx + 80}" y="70" font-size="28" class="crab">🦀</text><text x="${cx + 40}" y="100" font-size="22">🐚</text>`; },
  };

  /* ---------------- Rakete ---------------- */
  const UC = ["#7c8cf0", "#4fb3a9", "#e58f5b", "#b57ad8", "#5aa0e0", "#d9a441", "#66b86a", "#e2768f"];
  const rocket = {
    name: "Rakete", my: "Deine Rakete", emo: "🚀", grow: "🚀 Ein neues Raketenteil ist montiert!",
    seg(i, st, side) {
      let s = "";
      /* Startturm (Gitter) links */
      s += `<rect x="4" y="0" width="16" height="${H}" fill="none" stroke="#e58f5b" stroke-width="3"/>`;
      for (let y = 0; y < H; y += 24) s += `<path d="M4 ${y} L20 ${y + 24} M20 ${y} L4 ${y + 24}" stroke="#e58f5b" stroke-width="2"/>`;
      s += `<rect x="38" y="0" width="64" height="${H}" fill="#f7f9ff" stroke="#b8c4dc" stroke-width="2.5"/>`;
      s += `<rect x="38" y="6" width="64" height="9" fill="#e2768f"/><line x1="70" y1="20" x2="70" y2="${H}" stroke="#dfe5f1" stroke-width="2"/>`;
      for (let y = 30; y < H; y += 34) s += `<circle cx="44" cy="${y}" r="1.8" fill="#b8c4dc"/><circle cx="96" cy="${y}" r="1.8" fill="#b8c4dc"/>`;
      const c = UC[i % UC.length];
      s += `<circle cx="70" cy="118" r="17" fill="#fff" stroke="#b8c4dc" stroke-width="2.5"/><circle cx="70" cy="118" r="12" fill="${st >= 2 ? "url(#glow)" : c}"/><circle cx="65" cy="113" r="3.5" fill="#fff" opacity=".7"/>`;
      if (st >= 2) s += `<text x="80" y="160" font-size="18">⭐</text>`;
      const x0 = side === "L" ? 20 : 102, x1 = side === "L" ? 0 : W;
      s += `<rect x="${Math.min(x0, x1)}" y="${ARMY - 4}" width="${Math.abs(x1 - x0) + (side === "L" ? 18 : 0)}" height="8" rx="3" fill="#9aa6bd"/><rect x="${side === "L" ? 34 : 100}" y="${ARMY - 8}" width="6" height="16" rx="2" fill="#7d8aa3"/>`;
      return s;
    },
    top(n, done) {
      let s = `<path d="M118 170 L118 130 Q118 60 150 18 Q182 60 182 130 L182 170Z" fill="#e2768f" stroke="#b9506b" stroke-width="2.5"/>`;
      s += `<circle cx="150" cy="112" r="12" fill="#fff" stroke="#b9506b" stroke-width="2"/><circle cx="150" cy="112" r="7" fill="#7fb6ff"/><line x1="150" y1="18" x2="150" y2="0" stroke="#7d8aa3" stroke-width="3"/><circle cx="150" cy="2" r="3" fill="#ffd36e" class="blinkr"/>`;
      if (done) s += `<text x="200" y="70" font-size="26" class="bob">✨</text><text x="70" y="90" font-size="22" class="bob">⭐</text>`;
      return s;
    },
    base(dx, done) {
      let s = `<path d="M118 0 L90 42 L118 34Z M182 0 L210 42 L182 34Z" fill="#e2768f" stroke="#b9506b" stroke-width="2"/><path d="M130 0 L124 28 L176 28 L170 0Z" fill="#9aa6bd" stroke="#7d8aa3" stroke-width="2"/>`;
      if (done) s += `<path d="M128 28 Q150 92 172 28Z" fill="#ffb347" class="flame"/><path d="M137 28 Q150 70 163 28Z" fill="#ffe27a" class="flame"/>`;
      s += `<rect x="40" y="66" width="220" height="18" rx="6" fill="#b9c1d1" stroke="#98a2b6" stroke-width="2"/><rect x="60" y="84" width="14" height="40" fill="#98a2b6"/><rect x="226" y="84" width="14" height="40" fill="#98a2b6"/>`;
      s += `<ellipse cx="78" cy="64" rx="26" ry="12" fill="#fff" opacity=".85"/><ellipse cx="226" cy="62" rx="30" ry="13" fill="#fff" opacity=".85"/>`;
      return s;
    },
  };

  /* ---------------- Gemälde ---------------- */
  const strip = (i) => {
    const k = i % 8; let s = "";
    const bgs = ["#9bd486", "#b4dc96", "#8ccbe8", "#a7d98b", "#c9c2e8", "#ffe1a1", "#bfe3fb", "#f8c9d6"];
    s += `<rect x="24" y="0" width="92" height="${H}" fill="${bgs[k]}"/>`;
    if (k === 0) for (let j = 0; j < 14; j++) s += `<circle cx="${30 + ((j * 37) % 82)}" cy="${20 + ((j * 53) % 160)}" r="4" fill="${["#ff8fab", "#ffd36e", "#fff", "#c7b6f5"][j % 4]}"/><line x1="${30 + ((j * 37) % 82)}" y1="${24 + ((j * 53) % 160)}" x2="${30 + ((j * 37) % 82)}" y2="${36 + ((j * 53) % 160)}" stroke="#4d9a45" stroke-width="2"/>`;
    if (k === 1) s += `<path d="M24 120 Q60 60 116 110 L116 190 L24 190Z" fill="#79bf6a"/><path d="M24 160 Q80 110 116 150 L116 190 L24 190Z" fill="#5faa55"/><rect x="74" y="70" width="22" height="18" fill="#fff" stroke="#c98a5a" stroke-width="2"/><path d="M71 72 L85 58 L99 72Z" fill="#e2768f"/>`;
    if (k === 2) { for (let y = 30; y < H; y += 28) s += `<path d="M30 ${y} q10 -6 20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".8"/>`; s += `<path d="M34 190 L36 140 M40 190 L44 150 M100 190 L98 135" stroke="#4d9a45" stroke-width="3"/><text x="60" y="110" font-size="22">🦆</text>`; }
    if (k === 3) for (let j = 0; j < 6; j++) { const x = 34 + (j % 3) * 30, y = 50 + Math.floor(j / 3) * 80; s += `<path d="M${x} ${y + 50} L${x + 12} ${y} L${x + 24} ${y + 50}Z" fill="${j % 2 ? "#3f9a52" : "#57b06a"}"/><rect x="${x + 10}" y="${y + 50}" width="4" height="10" fill="#8a5a2e"/>`; }
    if (k === 4) s += `<path d="M24 190 L24 120 L52 50 L74 110 L96 40 L116 100 L116 190Z" fill="#9a8fc4"/><path d="M45 68 L52 50 L59 68Z M89 58 L96 40 L103 58Z" fill="#fff"/>`;
    if (k === 5) s += `<circle cx="70" cy="95" r="30" fill="#ffc94d"/><circle cx="70" cy="95" r="42" fill="#ffc94d" opacity=".3"/>`;
    if (k === 6) s += `<ellipse cx="55" cy="60" rx="24" ry="11" fill="#fff"/><ellipse cx="90" cy="140" rx="22" ry="10" fill="#fff"/><path d="M50 110 q6 -6 12 0 q6 -6 12 0" stroke="#5a6b85" stroke-width="2.2" fill="none"/>`;
    if (k === 7) for (let j = 0; j < 9; j++) s += `<text x="${30 + ((j * 29) % 80)}" y="${20 + ((j * 47) % 170)}" font-size="12">✦</text>`;
    return s;
  };
  const paint = {
    name: "Gemälde", my: "Dein Gemälde", emo: "🎨", grow: "🎨 Dein Gemälde zeigt ein neues Stück!",
    seg(i, st, side) {
      let s = strip(i);
      s += `<rect x="14" y="0" width="10" height="${H}" fill="#d9a441" stroke="#a87a26" stroke-width="1.5"/><rect x="116" y="0" width="10" height="${H}" fill="#d9a441" stroke="#a87a26" stroke-width="1.5"/>`;
      const dir = side === "L" ? 1 : -1;
      s += `<g transform="translate(${side === "L" ? 0 : W} ${ARMY}) scale(${dir} 1)"><rect x="0" y="-3" width="10" height="6" fill="#e2768f"/><rect x="10" y="-4" width="20" height="8" rx="2" fill="#c0c7d3"/><path d="M30 -5 Q42 0 30 5Z" fill="${UC[i % UC.length]}"/></g>`;
      if (st >= 2) s += `<text x="${side === "L" ? 92 : 28}" y="24" font-size="16">⭐</text>`;
      return s;
    },
    top(n, done) {
      let s = `<path d="M94 170 L94 150 Q150 122 206 150 L206 170Z" fill="#d9a441" stroke="#a87a26" stroke-width="2.5"/><circle cx="150" cy="134" r="8" fill="#f2c55c" stroke="#a87a26" stroke-width="2"/>`;
      s += `<line x1="150" y1="60" x2="150" y2="90" stroke="#7d8aa3" stroke-width="3"/><path d="M128 90 L172 90 L162 108 L138 108Z" fill="#16284a"/><path d="M138 108 L162 108 L190 160 L110 160Z" fill="#fff3c4" opacity=".55"/>`;
      if (done) s += `<rect x="112" y="20" width="76" height="26" rx="6" fill="#16284a"/><text x="150" y="38" font-size="12" fill="#f2c58a" text-anchor="middle" font-weight="800">MASTERPIECE</text><text x="200" y="50" font-size="22" class="bob">✨</text>`;
      return s;
    },
    base() {
      let s = `<path d="M94 0 L206 0 L206 14 L94 14Z" fill="#d9a441" stroke="#a87a26" stroke-width="2"/>`;
      s += `<path d="M100 14 L70 120 M200 14 L230 120 M150 14 L150 110" stroke="#9c6b3a" stroke-width="9" stroke-linecap="round"/><rect x="80" y="40" width="140" height="8" rx="3" fill="#b37b45"/>`;
      s += `<text x="10" y="112" font-size="34">🎨</text><text x="250" y="114" font-size="30">🖌️</text>`;
      return s;
    },
  };

  /* ---------------- Baum ---------------- */
  const tree = {
    name: "Baum", my: "Dein Baum", emo: "🌳", grow: "🌳 Dein Baum ist gewachsen!",
    seg(i, st, side) {
      const wb = Math.max(12, 30 - i * 2), wt = Math.max(11, 28 - i * 2); let s = "";
      s += `<path d="M${MID - wb / 2} ${H} L${MID - wt / 2} 0 L${MID + wt / 2} 0 L${MID + wb / 2} ${H}Z" fill="#9c6b3a" stroke="#7a5028" stroke-width="1.5"/>`;
      s += `<path d="M${MID - 3} 150 q3 -14 0 -28 M${MID + 4} 60 q-3 -12 0 -24" stroke="#7a5028" stroke-width="2" fill="none"/>`;
      const ex = side === "L" ? 8 : W - 8, dir = side === "L" ? -1 : 1;
      s += `<path d="M${MID} ${ARMY + 22} Q ${MID + dir * 30} ${ARMY + 10}, ${ex} ${ARMY}" stroke="#9c6b3a" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      const g = st >= 1 ? ["#5fb85a", "#4ea64e", "#72c76a"] : ["#8fcf86", "#7fc57a", "#9ad690"];
      [[ex - dir * 4, ARMY - 6, 17], [ex - dir * 24, ARMY - 2, 14], [MID - dir * 26, 30, 16], [MID - dir * 14, 16, 12]].forEach(([x, y, rr], k) => { s += `<circle cx="${r(x)}" cy="${y}" r="${rr}" fill="${g[k % 3]}"/>`; });
      if (st >= 2) s += `<circle cx="${r(ex - dir * 8)}" cy="${ARMY + 6}" r="5" fill="#e0453a"/><circle cx="${r(MID - dir * 22)}" cy="40" r="5" fill="#e0453a"/><circle cx="${r(ex - dir * 26)}" cy="${ARMY - 10}" r="4" fill="#ff9fb4"/>`;
      return s;
    },
    top(n, done) {
      const wt = Math.max(11, 28 - (n - 1) * 2); let s = `<path d="M${150 - wt / 2} 170 L${150 - wt / 2 + 2} 120 L${150 + wt / 2 - 2} 120 L${150 + wt / 2} 170Z" fill="#9c6b3a"/>`;
      [[150, 70, 56, "#5fb85a"], [100, 95, 38, "#4ea64e"], [200, 95, 38, "#4ea64e"], [120, 50, 34, "#72c76a"], [182, 52, 32, "#72c76a"], [150, 110, 34, "#58b257"]].forEach(([x, y, rr, c]) => { s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${c}"/>`; });
      if (done) s += `<circle cx="120" cy="80" r="7" fill="#e0453a"/><circle cx="178" cy="98" r="7" fill="#e0453a"/><circle cx="150" cy="44" r="7" fill="#e0453a"/><text x="200" y="40" font-size="26" class="bob">🐦</text>`;
      else s += `<text x="186" y="34" font-size="22">🐦</text>`;
      return s;
    },
    base() { return `<path d="M136 0 L126 30 Q150 40 174 30 L164 0Z" fill="#9c6b3a"/><path d="M126 30 q-20 8 -30 4 M174 30 q20 8 30 4" stroke="#7a5028" stroke-width="6" fill="none" stroke-linecap="round"/><text x="20" y="60" font-size="24">🌼</text><text x="240" y="70" font-size="24">🍄</text><text x="70" y="96" font-size="22">🌷</text><text x="200" y="104" font-size="22">🌼</text>`; },
  };

  /* ---------------- Blume (Sonnenblume) ---------------- */
  const flX = (i) => MID + 6 * sin(i * 1.1);
  const flower = {
    name: "Blume", my: "Deine Blume", emo: "🌻", grow: "🌻 Deine Blume wächst!",
    seg(i, st, side) {
      const a = flX(i), b = flX(i + 1); let s = `<path d="M${r(a)} ${H} C ${r(a)} ${H - 70}, ${r(b)} 70, ${r(b)} 0" stroke="#4d9a45" stroke-width="10" fill="none"/>`;
      const dir = side === "L" ? -1 : 1, ex = side === "L" ? 4 : W - 4, xa = (a + b) / 2;
      s += `<path d="M${r(xa)} ${ARMY + 14} Q ${r(xa + dir * 20)} ${ARMY - 30}, ${ex} ${ARMY} Q ${r(xa + dir * 30)} ${ARMY + 30}, ${r(xa)} ${ARMY + 14}Z" fill="${st >= 1 ? "#5fb85a" : "#9ad690"}" stroke="#3f8a3c" stroke-width="1.5"/><path d="M${r(xa)} ${ARMY + 14} Q ${r(xa + dir * 30)} ${ARMY + 2}, ${ex} ${ARMY}" stroke="#3f8a3c" stroke-width="1.5" fill="none"/>`;
      s += `<path d="M${r(xa)} 150 Q ${r(xa - dir * 22)} 128, ${r(xa - dir * 34)} 140 Q ${r(xa - dir * 20)} 156, ${r(xa)} 150Z" fill="#6cc06a"/>`;
      if (st >= 2) s += `<text x="${r(ex - dir * 30 - 9)}" y="${ARMY + 4}" font-size="16">🐞</text>`;
      if (st >= 1) s += `<circle cx="${r(xa - dir * 26)}" cy="140" r="2.5" fill="#bfe8ff"/>`;
      return s;
    },
    top(n, done) {
      const cx = 150 + flX(n) - MID, cy = 92; let s = `<path d="M${cx} 170 L${cx} ${cy}" stroke="#4d9a45" stroke-width="10"/>`;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; s += `<ellipse cx="${r(cx + Math.cos(a) * 46)}" cy="${r(cy + sin(a) * 46)}" rx="20" ry="9" fill="${k % 2 ? "#ffd24d" : "#ffc21a"}" transform="rotate(${r((a * 180) / Math.PI)} ${r(cx + Math.cos(a) * 46)} ${r(cy + sin(a) * 46)})"/>`; }
      s += `<circle cx="${cx}" cy="${cy}" r="32" fill="#7a4a1f"/>`;
      for (let k = 0; k < 14; k++) s += `<circle cx="${r(cx + Math.cos(k * 2.4) * (k * 1.8))}" cy="${r(cy + sin(k * 2.4) * (k * 1.8))}" r="2.2" fill="#a26a32"/>`;
      if (done) s += `<text x="${cx + 60}" y="40" font-size="24" class="bee">🐝</text><text x="${cx - 90}" y="70" font-size="22" class="bee b2">🐝</text>`;
      return s;
    },
    base(dx) { const cx = 150 + dx; return `<path d="M${cx - 5} 0 L${cx - 5} 30 L${cx + 5} 30 L${cx + 5} 0Z" fill="#4d9a45"/><path d="M${cx - 48} 26 L${cx + 48} 26 L${cx + 38} 96 L${cx - 38} 96Z" fill="#e58f5b" stroke="#c4703f" stroke-width="3"/><rect x="${cx - 54}" y="20" width="108" height="14" rx="5" fill="#ef9f6c" stroke="#c4703f" stroke-width="3"/><text x="${cx - 140}" y="90" font-size="30">🪴</text><text x="${cx + 80}" y="94" font-size="28">💧</text>`; },
  };

  /* ---------------- Leuchtturm ---------------- */
  const lhW = (i) => Math.max(46, 88 - i * 5);
  const lighthouse = {
    name: "Leuchtturm", my: "Dein Leuchtturm", emo: "🗼", grow: "✨ Dein Leuchtturm hat ein neues Stockwerk!",
    seg(i, st, side) {
      const wb = lhW(i), wt = lhW(i + 1); let s = "";
      const xb = (w) => MID - w / 2, wm = (wb + wt) / 2;
      s += `<path d="M${xb(wb)} ${H} L${xb(wm)} 95 L${xb(wm) + wm} 95 L${xb(wb) + wb} ${H}Z" fill="#e2554f" stroke="#b83c37" stroke-width="2"/>`;
      s += `<path d="M${xb(wm)} 95 L${xb(wt)} 0 L${xb(wt) + wt} 0 L${xb(wm) + wm} 95Z" fill="#fdfdfd" stroke="#d6c9b5" stroke-width="2"/>`;
      s += `<rect x="${MID - 8}" y="36" width="16" height="22" rx="8" fill="${st >= 2 ? "#ffd36e" : "#2b4677"}"/>`;
      if (st >= 2) s += `<rect x="${MID - 14}" y="30" width="28" height="34" rx="12" fill="#ffd36e" opacity=".3"/>`;
      const dir = side === "L" ? -1 : 1, x0 = MID + dir * (wm / 2 - 2), ex = side === "L" ? 0 : W;
      s += `<path d="M${r(x0)} ${ARMY - 6} Q ${r((x0 + ex) / 2)} ${ARMY + 10}, ${ex} ${ARMY - 2}" stroke="#7d8aa3" stroke-width="2" fill="none"/>`;
      for (let k = 1; k <= 3; k++) { const t = k / 4, x = x0 + (ex - x0) * t, y = ARMY - 6 + (ARMY - 2 - (ARMY - 6)) * t + 7 * Math.sin(Math.PI * t); s += `<path d="M${r(x - 5)} ${r(y)} L${r(x + 5)} ${r(y)} L${r(x)} ${r(y + 11)}Z" fill="${UC[(i + k) % UC.length]}"/>`; }
      return s;
    },
    top(n, done) {
      const w = lhW(n), x = 150 - w / 2; let s = `<rect x="${x - 10}" y="150" width="${w + 20}" height="10" fill="#2b4677"/><rect x="${x - 10}" y="132" width="${w + 20}" height="3" fill="#2b4677"/>`;
      for (let k = 0; k <= 6; k++) s += `<rect x="${r(x - 10 + (k * (w + 18)) / 6)}" y="132" width="2.5" height="20" fill="#2b4677"/>`;
      s += `<rect x="${150 - 20}" y="96" width="40" height="40" fill="#fff3c4" stroke="#2b4677" stroke-width="3"/><circle cx="150" cy="116" r="10" fill="#ffd36e"/><path d="M126 96 Q150 60 174 96Z" fill="#e2554f" stroke="#b83c37" stroke-width="2"/><circle cx="150" cy="70" r="4" fill="#2b4677"/>`;
      s += `<g class="beam"><path d="M150 116 L300 86 L300 146Z" fill="#fff3a0" opacity="${done ? ".75" : ".4"}"/><path d="M150 116 L0 86 L0 146Z" fill="#fff3a0" opacity="${done ? ".75" : ".4"}"/></g>`;
      if (done) s += `<text x="40" y="40" font-size="22" class="bob">🕊️</text>`;
      return s;
    },
    base() { return `<path d="M106 0 L194 0 L204 40 L96 40Z" fill="#e2554f" stroke="#b83c37" stroke-width="2"/><rect x="140" y="12" width="20" height="28" rx="10" fill="#7a4a1f"/><ellipse cx="150" cy="52" rx="110" ry="22" fill="#9aa3ad"/><ellipse cx="90" cy="50" rx="34" ry="16" fill="#b2bac3"/><ellipse cx="214" cy="48" rx="30" ry="14" fill="#b2bac3"/><text x="232" y="110" font-size="30" class="bob">⛵</text>`; },
  };

  /* ---------------- Hochhaus (Dystopie) ---------------- */
  const tower = {
    name: "Turm", my: "Dein Hochhaus", emo: "🏙️", grow: "🏙️ Dein Hochhaus hat ein neues Stockwerk!",
    seg(i, st, side) {
      let s = `<rect x="30" y="0" width="80" height="${H}" fill="#a9bcdc" stroke="#7d8fb3" stroke-width="2"/>`;
      for (let y = 10; y < H - 6; y += 30) for (let x = 38; x < 104; x += 18) {
        const lit = st >= 2 || (st >= 1 && ((x * 7 + y * 3 + i * 11) % 5 < 2));
        s += `<rect x="${x}" y="${y}" width="12" height="18" rx="2" fill="${lit ? "#ffd36e" : "#e8eef8"}"/>`;
      }
      const dir = side === "L" ? -1 : 1, x0 = side === "L" ? 30 : 110, ex = side === "L" ? 6 : W - 6;
      s += `<line x1="${x0}" y1="${ARMY}" x2="${ex}" y2="${ARMY}" stroke="#5a6b85" stroke-width="4"/><g transform="translate(${ex} ${ARMY}) scale(${dir} 1)"><rect x="-12" y="-8" width="18" height="12" rx="3" fill="#5a6b85"/><circle cx="7" cy="-2" r="4" fill="#16284a"/><circle cx="-8" cy="-5" r="1.8" fill="#e0453a" class="blinkr"/></g>`;
      return s;
    },
    top(n, done) {
      let s = `<rect x="110" y="150" width="80" height="20" fill="#8fa3c8" stroke="#7d8fb3" stroke-width="2"/><rect x="126" y="128" width="48" height="22" fill="#7d8fb3"/><line x1="150" y1="128" x2="150" y2="40" stroke="#5a6b85" stroke-width="4"/><circle cx="150" cy="38" r="5" fill="#e0453a" class="blinkr"/>`;
      s += `<text x="190" y="80" font-size="28" class="bob">🛸</text>`;
      if (done) s += `<path d="M150 40 L60 0 L90 0Z M150 40 L240 0 L210 0Z" fill="#fff3a0" opacity=".6"/>`;
      return s;
    },
    /* Straße über die ganze Breite (-700 … 1000): Häuserzeile, Gehweg, zwei Fahrspuren, Grünstreifen. Fahrzeuge sind gezeichnet und schauen nach rechts; „back“ spiegelt sie für die Gegenspur. */
    base() {
      const X0 = -700, X1 = 1000, all = (step, fn, off) => { let s = ""; for (let x = X0 + (off || 0), k = 0; x < X1; x += step, k++) s += fn(x, k); return s; };
      const free = (x, w) => x + w < 84 || x > 216; /* Platz vor dem Hochhaus frei lassen */
      const HB = [74, 48, 92, 60, 82, 54], HC = ["#cfc6e2", "#c3cbe2", "#d8c8da"];
      let s = all(62, (x, k) => { if (!free(x, 58)) return ""; const h = HB[k % 6]; let w = "";
        for (let y = 38 - h + 10; y < 24; y += 15) for (let a = 9; a < 48; a += 14) w += `<rect x="${x + a}" y="${y}" width="7" height="8" rx="1" fill="${(a + y + k * 5) % 4 ? "#eeeaf7" : "#ffe3a1"}"/>`;
        return `<rect x="${x}" y="${38 - h}" width="58" height="${h}" fill="${HC[k % 3]}"/>${k % 2 ? `<path d="M${x} ${38 - h} l29 -14 l29 14Z" fill="#b5a9cf"/>` : `<rect x="${x - 2}" y="${35 - h}" width="62" height="5" fill="#b5a9cf"/>`}${w}`; });
      s += `<rect x="${X0}" y="36" width="1700" height="15" fill="#d9d6cf"/>` + all(28, (x) => `<path d="M${x} 36 v13" stroke="#c4c0b6" stroke-width="1"/>`) + `<rect x="${X0}" y="48" width="1700" height="4" fill="#aeb0b5"/>`;
      s += `<rect x="${X0}" y="52" width="1700" height="54" fill="#6b7387"/>` + all(40, (x) => x > 90 && x < 186 ? "" : `<rect x="${x}" y="77.5" width="22" height="3" rx="1.5" fill="#fff" opacity=".9"/>`, 5);
      for (let y = 55; y < 103; y += 10) s += `<rect x="128" y="${y}" width="44" height="6" rx="1" fill="#f4f4f0"/>`; /* Zebrastreifen */
      s += `<rect x="${X0}" y="106" width="1700" height="4" fill="#aeb0b5"/><rect x="${X0}" y="110" width="1700" height="22" fill="#8cc87c"/><rect x="124" y="110" width="52" height="22" fill="#d9d6cf"/>`;
      /* Erdgeschoss */
      s += `<rect x="110" y="0" width="80" height="40" fill="#8fa3c8" stroke="#7d8fb3" stroke-width="2"/><rect x="116" y="13" width="16" height="16" rx="2" fill="#ffe3a1"/><rect x="168" y="13" width="16" height="16" rx="2" fill="#ffe3a1"/><rect x="138" y="14" width="24" height="26" fill="#4a5a76"/><path d="M150 14 v26" stroke="#8fa3c8" stroke-width="1.5"/><circle cx="147" cy="28" r="1.3" fill="#ffd36e"/><circle cx="153" cy="28" r="1.3" fill="#ffd36e"/><path d="M132 14 L136 6 H164 L168 14Z" fill="#e0604f"/><rect x="134" y="38" width="32" height="4" fill="#bdb9b0"/>`;
      const tree = (x) => `<rect x="${x - 2.5}" y="18" width="5" height="25" fill="#8a6240"/><circle cx="${x}" cy="4" r="16" fill="#6fb56b"/><circle cx="${x - 9}" cy="11" r="10" fill="#7fc47a"/><circle cx="${x + 9}" cy="10" r="10" fill="#62a860"/>`;
      const lamp = (x) => `<path d="M${x} 45 V-8 q0 -8 9 -8" stroke="#4a5670" stroke-width="3" fill="none"/><circle cx="${x + 11}" cy="-12" r="9" fill="#ffe08a" opacity=".35"/><circle cx="${x + 11}" cy="-13" r="4.5" fill="#fff0b3"/>`;
      s += all(170, (x) => free(x - 16, 32) ? tree(x) : "", 60) + all(170, (x) => free(x, 20) ? lamp(x) : "", 130);
      s += `<g fill="#9a6a42"><rect x="222" y="30" width="30" height="4" rx="1"/><rect x="222" y="37" width="30" height="4" rx="1"/><path d="M225 41 h3 v5 h-3Z M246 41 h3 v5 h-3Z"/></g><path d="M91 45 v-11 q0 -4 4 -4 q4 0 4 4 v11Z M88 36 h14 v4 h-14Z" fill="#e0453a"/>`;
      s += all(46, (x, k) => x > 108 && x < 192 ? "" : `<ellipse cx="${x}" cy="124" rx="13" ry="8" fill="#6fb56b"/><circle cx="${x + 20}" cy="119" r="2.6" fill="${["#ff9fb4", "#fff", "#ffd36e"][k % 3]}"/>`, 12);
      /* Fahrzeuge: Nullpunkt = Mitte auf der Fahrbahn, Front rechts, rotes Rücklicht links */
      const wheel = (x) => `<circle cx="${x}" cy="-5" r="5.5" fill="#2b3242"/><circle cx="${x}" cy="-5" r="2.2" fill="#cfd5e0"/>`;
      const car = (c, taxi) => `<ellipse cx="0" cy="0" rx="28" ry="3" fill="#16284a" opacity=".22"/><path d="M-26 -5 V-13 Q-26 -16 -22 -16 L-17 -17 L-11 -26 Q-10 -28 -7 -28 H4 Q7 -28 9 -26 L16 -17 L23 -15 Q27 -14 27 -10 V-5Z" fill="${c}"/><path d="M-13 -17 L-8 -25 H-3 V-17Z M0 -25 H4 Q6 -25 7 -23.5 L12 -17 H0Z" fill="#d8efff"/>${taxi ? '<rect x="-6" y="-32" width="11" height="5" rx="1" fill="#fff"/>' : ""}<rect x="23" y="-13" width="4" height="4" rx="1.5" fill="#fff6b0"/><rect x="-26" y="-13" width="3" height="4" rx="1" fill="#a3161a"/>${wheel(-15)}${wheel(15)}`;
      const bus = `<ellipse cx="0" cy="0" rx="48" ry="3" fill="#16284a" opacity=".22"/><rect x="-46" y="-38" width="92" height="33" rx="5" fill="#2f8f9d"/><rect x="-46" y="-16" width="92" height="4" fill="#fff" opacity=".8"/>${[-41, -26, -11, 4].map((x) => `<rect x="${x}" y="-33" width="12" height="12" rx="1.5" fill="#d8efff"/>`).join("")}<rect x="21" y="-33" width="10" height="27" rx="1.5" fill="#bfe3ee"/><path d="M35 -33 H42 Q46 -33 46 -29 V-20 H35Z" fill="#d8efff"/><rect x="42" y="-12" width="4" height="4" rx="1.5" fill="#fff6b0"/><rect x="-46" y="-12" width="3" height="4" rx="1" fill="#a3161a"/>${wheel(-29)}${wheel(28)}`;
      const go = (x, y, cls, g) => `<g transform="translate(${x} ${y})"><g class="${cls}">${g}</g></g>`;
      const back = (g) => `<g transform="scale(-1 1)">${g}</g>`;
      return s + go(250, 74, "drvL", back(car("#f2b632", true))) + go(20, 74, "drvL v2", back(bus)) + go(50, 101, "drvR", car("#e0453a")) + go(270, 101, "drvR v2", car("#4f7fd6"));
    },
  };

  /* ---------------- Burg ---------------- */
  const castle = {
    name: "Burg", my: "Dein Burgturm", emo: "🏰", grow: "🏰 Dein Burgturm wächst!",
    seg(i, st, side) {
      let s = `<rect x="32" y="0" width="76" height="${H}" fill="#ddd5c8" stroke="#a89d8c" stroke-width="2"/>`;
      for (let y = 0, row = 0; y < H; y += 19, row++) { s += `<line x1="32" y1="${y}" x2="108" y2="${y}" stroke="#bfb4a3" stroke-width="1.5"/>`; for (let x = 32 + (row % 2 ? 19 : 0); x < 108; x += 38) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 19}" stroke="#bfb4a3" stroke-width="1.5"/>`; }
      s += `<rect x="64" y="104" width="12" height="34" rx="6" fill="${st >= 2 ? "#ffd36e" : "#4a4f63"}"/>`;
      const dir = side === "L" ? -1 : 1, x0 = side === "L" ? 32 : 108, ex = side === "L" ? 4 : W - 4;
      s += `<line x1="${x0}" y1="${ARMY + 18}" x2="${ex}" y2="${ARMY - 18}" stroke="#7a5028" stroke-width="3"/><path d="M${ex} ${ARMY - 18} L${ex - dir * 0} ${ARMY - 4} L${ex - dir * 26} ${ARMY - 10}Z" fill="${UC[i % UC.length]}" class="wave"/>`;
      if (st >= 2) s += `<text x="${side === "L" ? 84 : 36}" y="96" font-size="16">🔥</text>`;
      return s;
    },
    top(n, done) {
      let s = `<rect x="112" y="128" width="76" height="42" fill="#ddd5c8" stroke="#a89d8c" stroke-width="2"/>`;
      for (let k = 0; k < 4; k++) s += `<rect x="${106 + k * 24}" y="114" width="16" height="18" fill="#ddd5c8" stroke="#a89d8c" stroke-width="2"/>`;
      s += `<path d="M112 114 L150 30 L188 114Z" fill="#5a7bd8" stroke="#3f5db8" stroke-width="2"/><line x1="150" y1="30" x2="150" y2="4" stroke="#7a5028" stroke-width="3"/><path d="M150 4 L176 11 L150 18Z" fill="#e0453a" class="wave"/>`;
      if (done) s += `<text x="200" y="60" font-size="32" class="bob">🐉</text>`;
      return s;
    },
    base() { return `<rect x="112" y="0" width="76" height="40" fill="#ddd5c8" stroke="#a89d8c" stroke-width="2"/><path d="M134 40 L134 18 Q150 2 166 18 L166 40Z" fill="#7a5028"/><path d="M0 40 Q150 20 300 40 L300 70 L0 70Z" fill="#7cc46f"/><path d="M0 70 h300 v20 h-300Z" fill="#8cc8ea"/><text x="30" y="34" font-size="22">🌲</text><text x="246" y="34" font-size="22">🌲</text>`; },
  };

  const T = { palm, rocket, paint, tree, flower, lighthouse, tower, castle };
  const offs = { palm: (n) => palmX(n) - MID, flower: (n) => flX(n) - MID };
  const theme = (id) => MAP[id] || "tree";

  /* Hintergrund-Deko je Thema (alles hell und freundlich) */
  const DECO = {
    palm: '<i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i><span class="dk" style="left:12%;top:16%">〰</span><span class="dk" style="right:20%;top:30%">〰</span>',
    rocket: '<span class="dk" style="left:10%;top:10%">🪐</span><span class="dk tw" style="right:12%;top:20%">✦</span><span class="dk tw" style="left:20%;top:45%">✦</span><span class="dk tw" style="right:22%;top:62%">✧</span><span class="dk" style="right:8%;top:6%">🌙</span>',
    paint: '<i class="win"></i><span class="dk" style="left:8%;top:30%">🖼️</span><span class="dk" style="right:9%;top:52%">🪴</span>',
    tree: '<i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i><span class="dk" style="left:16%;top:22%">🦋</span>',
    flower: '<i class="sun"></i><i class="cloud c1"></i><i class="rainbow"></i><span class="dk" style="right:14%;top:40%">🦋</span>',
    lighthouse: '<i class="cloud c1"></i><i class="cloud c2"></i><span class="dk" style="left:14%;top:20%">🕊️</span><span class="dk" style="right:16%;top:44%">〰</span>',
    tower: '<i class="moon"></i>',
    castle: '<i class="cloud c1"></i><i class="cloud c2"></i><span class="dk" style="left:12%;top:26%">✨</span>',
  };

  const svg = (vb, w, h, inner, cls) => `<svg class="${cls || ""}" viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true"><defs><radialGradient id="glow"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#ffc94d"/></radialGradient></defs>${inner}</svg>`;

  /* rows: [{i, st, node(html)}] – unten beginnend. grownFrom: ab welcher Etappe neu wachsen */
  function render(o) {
    const key = theme(o.id), t = T[key], n = o.rows.length, dx = offs[key] ? offs[key](n) : 0, dx0 = offs[key] ? offs[key](0) : 0;
    const gf = o.grownFrom == null ? n : o.grownFrom;
    const rows = o.rows.map((x) => { const side = x.i % 2 ? "R" : "L", isNew = x.i >= gf;
      const cell = `<div class="scell ${side}">${x.node}</div>`;
      return `<div class="srow ${side}${isNew ? " isnew" : ""}" style="--d:${isNew ? (x.i - gf) * 0.35 : 0}s">${side === "L" ? cell : "<div></div>"}<div class="smid">${svg("0 0 140 190", 140, 190, t.seg(x.i, x.st, side), "seg" + (x.st ? "" : " sk"))}</div>${side === "R" ? cell : "<div></div>"}</div>`;
    }).reverse().join("");
    const topNew = gf < n;
    const head = o.fin ? `<div class="sfin">${o.fin}</div>` : `<div class="fog"><span>☁️</span><p>${o.fogText}</p></div>`;
    return `<div class="scene th-${key}${o.done ? " alldone" : ""}"><div class="deco">${DECO[key] || ""}</div>
      <div class="ssign">${t.emo} ${t.my} · Etappe ${o.cur + 1}</div>
      ${head}
      <div class="stop${topNew ? " isnew" : ""}" style="--d:${topNew ? (n - gf) * 0.35 : 0}s">${svg("0 0 300 170", 300, 170, t.top(n, o.done))}</div>
      <div class="srows">${rows}</div>
      <div class="sground">${svg("0 0 300 130", 300, 130, t.base(dx0, o.done))}</div></div>`;
  }

  window.VV_SCENE = { theme, render, info: (id) => T[theme(id)] };
})();
