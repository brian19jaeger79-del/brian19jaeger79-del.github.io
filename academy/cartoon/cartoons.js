/* Lerngalaxie Academy – eigene Übungs-Cartoons (selbst gezeichnet, frei verwendbar)
   Jeder Cartoon: id, title, topic, svg, desc (für die KI), quiz (Fragen ohne KI) */
(function () {
  const S = 'stroke="#1d2433" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const T = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-family="Nunito Sans,Arial,sans-serif" font-weight="800" font-size="${size || 18}" ${/fill=/.test(extra || "") ? "" : 'fill="#1d2433"'} text-anchor="middle" ${extra || ""}>${s}</text>`;

  /* Person am Handy: Kopf oben bei (cx,hy) */
  function phoneUser(cx, hy, shirt, hair, kind) {
    const glow = `<ellipse cx="${cx}" cy="${hy + 30}" rx="46" ry="40" fill="#bfe6ff" opacity=".55"/>`;
    const body = `<path d="M${cx - 48} ${hy + 150} Q${cx - 50} ${hy + 40} ${cx} ${hy + 38} Q${cx + 50} ${hy + 40} ${cx + 48} ${hy + 150}Z" fill="${shirt}" ${S}/>`;
    const arms = `<path d="M${cx - 38} ${hy + 70} Q${cx - 30} ${hy + 100} ${cx - 8} ${hy + 84}" fill="none" ${S}/><path d="M${cx + 38} ${hy + 70} Q${cx + 30} ${hy + 100} ${cx + 8} ${hy + 84}" fill="none" ${S}/>`;
    const phone = `<rect x="${cx - 13}" y="${hy + 56}" width="26" height="40" rx="5" fill="#2b3550" ${S}/><rect x="${cx - 9}" y="${hy + 61}" width="18" height="28" rx="2" fill="#8fd3ff"/>`;
    const head = `<circle cx="${cx}" cy="${hy}" r="32" fill="#f6d2b0" ${S}/>`;
    const face = `<path d="M${cx - 14} ${hy + 6} q5 4 10 0 M${cx + 4} ${hy + 6} q5 4 10 0" fill="none" ${S}/><path d="M${cx - 8} ${hy + 20} h16" ${S}/>`;
    const hairs = {
      short: `<path d="M${cx - 32} ${hy - 4} Q${cx - 30} ${hy - 38} ${cx} ${hy - 34} Q${cx + 30} ${hy - 38} ${cx + 32} ${hy - 4} Q${cx + 14} ${hy - 20} ${cx - 32} ${hy - 4}Z" fill="${hair}" ${S}/>`,
      long: `<path d="M${cx - 34} ${hy + 30} Q${cx - 44} ${hy - 40} ${cx} ${hy - 34} Q${cx + 44} ${hy - 40} ${cx + 34} ${hy + 30} Q${cx + 30} ${hy - 6} ${cx + 18} ${hy - 14} Q${cx} ${hy - 4} ${cx - 18} ${hy - 14} Q${cx - 30} ${hy - 6} ${cx - 34} ${hy + 30}Z" fill="${hair}" ${S}/>`,
      cap: `<path d="M${cx - 32} ${hy - 6} Q${cx - 28} ${hy - 40} ${cx} ${hy - 38} Q${cx + 28} ${hy - 40} ${cx + 32} ${hy - 6}Z" fill="${hair}" ${S}/><path d="M${cx + 20} ${hy - 10} h30" ${S} stroke-width="5"/>`,
      bun: `<circle cx="${cx}" cy="${hy - 40}" r="13" fill="${hair}" ${S}/><path d="M${cx - 32} ${hy - 2} Q${cx - 30} ${hy - 36} ${cx} ${hy - 32} Q${cx + 30} ${hy - 36} ${cx + 32} ${hy - 2} Q${cx} ${hy - 22} ${cx - 32} ${hy - 2}Z" fill="${hair}" ${S}/>`,
    };
    return `<g>${glow}${body}${arms}${phone}${head}${hairs[kind] || ""}${face}</g>`;
  }

  const C1 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: family at the dinner table, everyone looks at a phone">
  <rect width="800" height="520" fill="#fdf1dc"/>
  <rect y="400" width="800" height="120" fill="#e8cfa6"/>
  <path d="M0 400 H800" ${S}/>
  <rect x="90" y="50" width="130" height="96" fill="#fff" ${S}/><path d="M100 136 L140 92 L170 120 L190 100 L212 136Z" fill="#9fd59b" ${S}/><circle cx="190" cy="76" r="10" fill="#ffd36b" ${S}/>
  <circle cx="620" cy="90" r="42" fill="#fff" ${S}/><path d="M620 90 V62 M620 90 L640 100" ${S}/>
  ${T(620, 160, "7 pm – DINNER", 15, 'fill="#8a6a3d"')}
  ${phoneUser(300, 170, "#7aa7e8", "#5b3b22", "short")}
  ${phoneUser(500, 170, "#e98a8a", "#c46a2b", "long")}
  ${phoneUser(130, 230, "#8ccf9d", "#2d2d2d", "cap")}
  ${phoneUser(670, 250, "#f2c14e", "#d9a441", "bun")}
  <path d="M170 330 H630 L650 350 H150Z" fill="#c98b52" ${S}/>
  <path d="M190 350 V420 M610 350 V420" ${S} stroke-width="8"/>
  <ellipse cx="400" cy="322" rx="70" ry="14" fill="#fff" ${S}/>
  <path d="M352 318 Q360 280 400 282 Q440 280 448 318Z" fill="#e8a25a" ${S}/><path d="M440 300 l22 -14 l6 6 M360 300 l-22 -14 l-6 6" ${S}/>
  <path d="M385 270 q4 -12 0 -22 M405 268 q4 -12 0 -22" fill="none" stroke="#b9a68c" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="260" cy="326" rx="26" ry="6" fill="#fff" ${S}/><ellipse cx="540" cy="326" rx="26" ry="6" fill="#fff" ${S}/>
  <g><ellipse cx="420" cy="470" rx="62" ry="26" fill="#c49a6c" ${S}/><circle cx="360" cy="452" r="24" fill="#c49a6c" ${S}/><path d="M346 436 q-12 -6 -10 14 M372 434 q12 -6 10 14" fill="#8e6a44" ${S}/>
  <rect x="368" y="460" width="16" height="24" rx="3" fill="#2b3550" ${S}/><rect x="371" y="464" width="10" height="16" fill="#8fd3ff"/><circle cx="352" cy="452" r="3" fill="#1d2433"/><circle cx="366" cy="452" r="3" fill="#1d2433"/></g>
  </svg>`;

  const C2 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: politicians at a climate summit standing in rising water">
  <defs><linearGradient id="sk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8f"/><stop offset="1" stop-color="#ffe9c9"/></linearGradient></defs>
  <rect width="800" height="520" fill="url(#sk2)"/>
  <circle cx="110" cy="80" r="44" fill="#ff9f43" ${S}/>
  <g transform="translate(715 222) scale(.85)"><path d="M-60 40 L-40 20 H60 L80 40Z" fill="#fff" ${S}/><ellipse cx="10" cy="8" rx="34" ry="18" fill="#fff" ${S}/><circle cx="40" cy="-6" r="13" fill="#fff" ${S}/><circle cx="44" cy="-8" r="2.5" fill="#1d2433"/><path d="M-6 24 v10 M22 24 v10" ${S}/></g>
  <rect x="300" y="170" width="200" height="120" fill="#5f6f8f" ${S}/>
  <rect x="312" y="182" width="176" height="56" fill="#fff" ${S}/>
  ${T(400, 205, "WORLD CLIMATE", 18)}${T(400, 228, "SUMMIT 2050", 18)}
  <path d="M400 130 Q382 132 380 170 H420 Q418 132 400 130Z" fill="#2f3a52" ${S}/>
  <circle cx="400" cy="104" r="28" fill="#f6d2b0" ${S}/><path d="M374 96 Q380 70 400 72 Q422 70 426 96 Q410 84 374 96Z" fill="#9a9a9a" ${S}/>
  <path d="M390 112 q10 8 20 0" fill="none" ${S}/><circle cx="391" cy="100" r="3" fill="#1d2433"/><circle cx="410" cy="100" r="3" fill="#1d2433"/>
  <path d="M398 132 l4 24 l-6 8" fill="#d63b3b" stroke="#d63b3b" stroke-width="5"/>
  <g>
   <circle cx="180" cy="228" r="24" fill="#f6d2b0" ${S}/><path d="M156 222 q24 -30 48 0" fill="#3b2a1e" ${S}/><path d="M150 262 q30 -24 60 0" fill="#2f3a52" ${S}/>
   <path d="M164 262 l-6 -40 M196 262 l6 -40" ${S}/><circle cx="158" cy="218" r="7" fill="#f6d2b0" ${S}/><circle cx="202" cy="218" r="7" fill="#f6d2b0" ${S}/>
   <circle cx="173" cy="228" r="2.5" fill="#1d2433"/><circle cx="187" cy="228" r="2.5" fill="#1d2433"/><path d="M172 238 q8 6 16 0" fill="none" ${S}/>
   <circle cx="560" cy="232" r="24" fill="#e8b98f" ${S}/><path d="M536 226 q24 -30 48 0" fill="#8a8a8a" ${S}/><path d="M530 266 q30 -24 60 0" fill="#3d4d6e" ${S}/>
   <path d="M544 266 l-6 -40 M576 266 l6 -40" ${S}/><circle cx="538" cy="222" r="7" fill="#e8b98f" ${S}/><circle cx="582" cy="222" r="7" fill="#e8b98f" ${S}/>
   <circle cx="553" cy="232" r="2.5" fill="#1d2433"/><circle cx="567" cy="232" r="2.5" fill="#1d2433"/><path d="M552 242 q8 6 16 0" fill="none" ${S}/>
   ${T(150, 200, "clap", 14, 'fill="#8a6a3d"')}${T(590, 204, "clap", 14, 'fill="#8a6a3d"')}
  </g>
  <path d="M0 262 Q40 250 80 262 T160 262 T240 262 T320 262 T400 262 T480 262 T560 262 T640 262 T720 262 T800 262 V520 H0Z" fill="#4aa3df" ${S}/>
  <path d="M60 330 q20 -10 40 0 M520 380 q20 -10 40 0 M260 440 q20 -10 40 0 M700 320 q20 -10 40 0" fill="none" stroke="#bfe6ff" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(150 430)"><path d="M0 0 q30 -22 60 0 q-30 22 -60 0Z" fill="#ff922b" ${S}/><path d="M60 0 l18 -12 v24Z" fill="#ff922b" ${S}/><circle cx="16" cy="-3" r="3" fill="#1d2433"/></g>
  <g transform="translate(560 470)"><path d="M0 0 q24 -18 48 0 q-24 18 -48 0Z" fill="#f06595" ${S}/><path d="M48 0 l14 -10 v20Z" fill="#f06595" ${S}/><circle cx="13" cy="-2" r="3" fill="#1d2433"/></g>
  <path d="M466 24 H776 Q790 24 790 38 V110 Q790 124 776 124 H500 L436 100 L476 124 H466 Q452 124 452 110 V38 Q452 24 466 24Z" fill="#fff" ${S}/>
  ${T(621, 56, "No need to panic, folks!", 18)}${T(621, 82, "We propose a binding target …", 18)}${T(621, 108, "for 2080!", 18)}
  </svg>`;

  const C3 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a robot from HR interviews a nervous young applicant">
  <rect width="800" height="520" fill="#e9eef6"/><rect y="410" width="800" height="110" fill="#c9d3e3"/><path d="M0 410 H800" ${S}/>
  ${T(400, 40, "EMPLOYEE OF THE MONTH", 18, 'fill="#5b6679"')}
  ${[250, 400, 550].map((x) => `<rect x="${x - 50}" y="54" width="100" height="84" fill="#fff" ${S}/><rect x="${x - 26}" y="70" width="52" height="44" rx="8" fill="#b7c2d6" ${S}/><circle cx="${x - 11}" cy="90" r="5" fill="#2f6fdb"/><circle cx="${x + 11}" cy="90" r="5" fill="#2f6fdb"/><path d="M${x} 70 v-8" ${S}/><path d="M${x - 10} 104 h20" ${S}/>`).join("")}
  ${T(400, 156, "Jan · Feb · Mar", 13, 'fill="#5b6679"')}
  <g>
   <rect x="560" y="196" width="110" height="86" rx="16" fill="#b7c2d6" ${S}/><rect x="578" y="212" width="74" height="50" rx="8" fill="#1d2b45" ${S}/>
   <circle cx="600" cy="236" r="8" fill="#5ee0ff"/><circle cx="630" cy="236" r="8" fill="#5ee0ff"/><path d="M604 252 h22" stroke="#5ee0ff" stroke-width="4" stroke-linecap="round"/>
   <path d="M615 196 v-22" ${S}/><circle cx="615" cy="168" r="8" fill="#ff6b6b" ${S}/>
   <rect x="550" y="284" width="130" height="80" rx="18" fill="#b7c2d6" ${S}/><circle cx="615" cy="316" r="10" fill="#ffd36b" ${S}/>
   <path d="M552 300 Q510 320 520 340 M678 300 Q720 320 712 336" fill="none" ${S} stroke-width="10"/><path d="M552 300 Q510 320 520 340 M678 300 Q720 320 712 336" fill="none" stroke="#b7c2d6" stroke-width="4" stroke-linecap="round"/>
  </g>
  <rect x="440" y="330" width="330" height="26" fill="#9a6b43" ${S}/><path d="M460 356 V410 M750 356 V410" ${S} stroke-width="8"/>
  <path d="M470 330 l10 -40 h50 l10 40Z" fill="#fff" ${S}/>${T(505, 322, "HR", 18)}
  <rect x="690" y="308" width="54" height="22" rx="3" fill="#2b3550" ${S}/>
  <g>
   <path d="M150 410 V330 H250 V410 M150 330 V260" ${S} stroke-width="6" fill="none"/>
   <path d="M170 330 Q168 250 210 246 Q252 250 250 330Z" fill="#7aa7e8" ${S}/>
   <path d="M180 330 v60 M230 330 v60" ${S} stroke-width="10"/><path d="M180 330 v60 M230 330 v60" stroke="#3d4d6e" stroke-width="5" stroke-linecap="round"/>
   <circle cx="210" cy="212" r="30" fill="#f6d2b0" ${S}/><path d="M182 204 Q186 176 212 180 Q238 178 240 206 Q226 192 182 204Z" fill="#5b3b22" ${S}/>
   <circle cx="203" cy="214" r="3" fill="#1d2433"/><circle cx="220" cy="214" r="3" fill="#1d2433"/><path d="M204 230 q8 -5 14 0" fill="none" ${S}/>
   <path d="M244 200 q6 10 0 16 q-6 -6 0 -16Z M178 214 q6 10 0 16 q-6 -6 0 -16Z" fill="#8fd3ff" stroke="#3a86c8" stroke-width="2"/>
   <path d="M246 280 l40 -10 l8 40 l-40 10Z" fill="#fff" ${S}/>${T(268, 300, "CV", 16, 'transform="rotate(-14 268 296)"')}
   <path d="M236 276 Q250 280 254 290" fill="none" ${S}/>
  </g>
  <path d="M272 176 H534 Q548 176 548 190 V230 Q548 244 534 244 H526 L566 266 L496 244 H272 Q258 244 258 230 V190 Q258 176 272 176Z" fill="#fff" ${S}/>
  ${T(403, 204, "Impressive CV! But can you work 24/7,", 14.5)}${T(403, 230, "no breaks, no holidays, no salary?", 14.5)}
  </svg>`;

  const C4 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: fish swim towards a smartphone on a fishing hook labelled FREE APP">
  <defs><linearGradient id="sea4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc3f0"/><stop offset="1" stop-color="#1f6fa8"/></linearGradient></defs>
  <rect width="800" height="100" fill="#d9f0ff"/>
  <rect y="100" width="800" height="420" fill="url(#sea4)"/>
  <path d="M0 100 Q40 90 80 100 T160 100 T240 100 T320 100 T400 100 T480 100 T560 100 T640 100 T720 100 T800 100" fill="none" ${S}/>
  <path d="M500 64 H760 L730 104 H530Z" fill="#2b3550" ${S}/>${T(630, 92, "BIG TECH INC.", 17, 'fill="#fff"')}
  <path d="M560 64 V24 M560 24 L460 10" ${S} stroke-width="5"/>
  <path d="M460 10 L400 300" stroke="#1d2433" stroke-width="2"/>
  <path d="M400 300 v14 q0 14 -12 14 q-10 0 -10 -10" fill="none" ${S}/>
  <g transform="rotate(-6 400 352)"><rect x="370" y="316" width="60" height="100" rx="10" fill="#1d2433" ${S}/><rect x="376" y="326" width="48" height="78" rx="4" fill="#fff"/>
  <path d="M400 352 c-12 -14 -26 0 0 18 c26 -18 12 -32 0 -18Z" fill="#ff5c7a"/>${T(400, 392, "FREE", 13)}${T(400, 404, "APP", 11)}</g>
  
  ${[[150, 230, "#ffd43b", 1], [190, 380, "#ff922b", 1.1], [620, 300, "#63e6be", -1], [640, 430, "#b197fc", -1.1], [90, 450, "#74c0fc", .9]].map(([x, y, c, s]) => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})"><path d="M0 0 q40 -30 80 0 q-40 30 -80 0Z" fill="${c}" ${S}/><path d="M0 0 l-22 -16 v32Z" fill="${c}" ${S}/><circle cx="58" cy="-5" r="5" fill="#fff" ${S} stroke-width="2"/><circle cx="60" cy="-5" r="2.4" fill="#1d2433"/><path d="M66 8 q6 4 10 -2" fill="none" ${S} stroke-width="2.5"/><path d="M30 -18 q6 18 0 36" fill="none" ${S} stroke-width="2"/></g>`).join("")}
  <path d="M120 150 H330 Q346 150 346 166 V194 Q346 210 330 210 H250 L236 228 L226 210 H120 Q104 210 104 194 V166 Q104 150 120 150Z" fill="#fff" ${S}/>${T(225, 188, "Look, it's FREE!", 20)}
  <g transform="translate(70 40)"><path d="M700 64 q30 30 10 70 q-40 10 -60 -20 q10 -40 50 -50Z" fill="#d1c4a6" ${S} opacity=".95"/><path d="M660 84 l40 24 M672 72 l30 46 M690 66 l12 56" stroke="#8a7a5a" stroke-width="2"/>${T(684, 146, "your data", 14, 'fill="#fff"')}</g>
  <path d="M0 500 Q100 480 200 500 T400 500 T600 500 T800 500 V520 H0Z" fill="#e9d8a6" ${S}/>
  <path d="M60 500 q-10 -40 6 -70 M70 500 q14 -30 0 -60 M740 500 q-12 -36 4 -64" fill="none" stroke="#2f9e44" stroke-width="5" stroke-linecap="round"/>
  <circle cx="300" cy="260" r="6" fill="none" stroke="#e7f5ff" stroke-width="2"/><circle cx="310" cy="236" r="4" fill="none" stroke="#e7f5ff" stroke-width="2"/><circle cx="520" cy="200" r="5" fill="none" stroke="#e7f5ff" stroke-width="2"/>
  </svg>`;

  /* ---------- Bausteine für die weiteren Cartoons ---------- */
  const SK = "#f6d2b0";
  const arm = (x1, y1, qx, qy, x2, y2, sh, sk) => `<path d="M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}" fill="none" stroke="#1d2433" stroke-width="14" stroke-linecap="round"/><path d="M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}" fill="none" stroke="${sh}" stroke-width="8" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="8" fill="${sk || SK}" ${S} stroke-width="2.5"/>`;
  function hairP(cx, hy, kind, col) {
    const h = {
      short: `<path d="M${cx - 31} ${hy - 4} Q${cx - 30} ${hy - 37} ${cx} ${hy - 33} Q${cx + 30} ${hy - 37} ${cx + 31} ${hy - 4} Q${cx + 14} ${hy - 20} ${cx - 31} ${hy - 4}Z" fill="${col}" ${S}/>`,
      long: `<path d="M${cx - 33} ${hy + 34} Q${cx - 44} ${hy - 40} ${cx} ${hy - 33} Q${cx + 44} ${hy - 40} ${cx + 33} ${hy + 34} Q${cx + 29} ${hy - 6} ${cx + 17} ${hy - 13} Q${cx} ${hy - 4} ${cx - 17} ${hy - 13} Q${cx - 29} ${hy - 6} ${cx - 33} ${hy + 34}Z" fill="${col}" ${S}/>`,
      cap: `<path d="M${cx - 31} ${hy - 6} Q${cx - 28} ${hy - 39} ${cx} ${hy - 37} Q${cx + 28} ${hy - 39} ${cx + 31} ${hy - 6}Z" fill="${col}" ${S}/><path d="M${cx + 18} ${hy - 9} h28" ${S} stroke-width="5"/>`,
      bun: `<circle cx="${cx}" cy="${hy - 39}" r="13" fill="${col}" ${S}/><path d="M${cx - 31} ${hy - 2} Q${cx - 30} ${hy - 35} ${cx} ${hy - 31} Q${cx + 30} ${hy - 35} ${cx + 31} ${hy - 2} Q${cx} ${hy - 21} ${cx - 31} ${hy - 2}Z" fill="${col}" ${S}/>`,
      bald: `<path d="M${cx - 30} ${hy + 4} q-4 -14 4 -20 M${cx + 30} ${hy + 4} q4 -14 -4 -20" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"/>`,
    };
    return h[kind] || "";
  }
  function faceP(cx, hy, m, look, closed) {
    const l = look || 0;
    const eyes = closed ? `<path d="M${cx - 15} ${hy} q5 4 10 0 M${cx + 5} ${hy} q5 4 10 0" fill="none" ${S}/>` : `<circle cx="${cx - 9 + l}" cy="${hy}" r="3.2" fill="#1d2433"/><circle cx="${cx + 9 + l}" cy="${hy}" r="3.2" fill="#1d2433"/>`;
    const mo = {
      smile: `<path d="M${cx - 9} ${hy + 12} q9 8 18 0" fill="none" ${S}/>`,
      sad: `<path d="M${cx - 8} ${hy + 18} q8 -7 16 0" fill="none" ${S}/>`,
      flat: `<path d="M${cx - 7} ${hy + 15} h14" ${S}/>`,
      open: `<ellipse cx="${cx}" cy="${hy + 15}" rx="7" ry="6" fill="#7a2e2e" ${S} stroke-width="2"/>`,
      grin: `<path d="M${cx - 11} ${hy + 10} q11 13 22 0Z" fill="#fff" ${S} stroke-width="2.5"/>`,
    };
    return eyes + (mo[m] || mo.flat);
  }
  /* stehende Person, Kopfmitte (cx,hy); Füße bei hy+222 */
  function person(cx, hy, o) {
    const sh = o.shirt || "#7aa7e8", pa = o.pants || "#3d4d6e", sk = o.skin || SK;
    const legs = `<path d="M${cx - 14} ${hy + 140} V${hy + 214} M${cx + 14} ${hy + 140} V${hy + 214}" stroke="#1d2433" stroke-width="16" stroke-linecap="round"/><path d="M${cx - 14} ${hy + 140} V${hy + 212} M${cx + 14} ${hy + 140} V${hy + 212}" stroke="${pa}" stroke-width="9" stroke-linecap="round"/><path d="M${cx - 28} ${hy + 222} h20 M${cx + 8} ${hy + 222} h20" stroke="#1d2433" stroke-width="10" stroke-linecap="round"/>`;
    const body = `<path d="M${cx - 34} ${hy + 146} Q${cx - 38} ${hy + 40} ${cx} ${hy + 36} Q${cx + 38} ${hy + 40} ${cx + 34} ${hy + 146}Z" fill="${sh}" ${S}/>`;
    const A = { down: [[cx - 50, hy + 95, cx - 40, hy + 132], [cx + 50, hy + 95, cx + 40, hy + 132]], up: [[cx - 52, hy + 10, cx - 22, hy - 46], [cx + 52, hy + 10, cx + 22, hy - 46]] };
    const al = o.armL || (o.arms === "up" ? A.up[0] : A.down[0]), ar = o.armR || (o.arms === "up" ? A.up[1] : A.down[1]);
    const arms = arm(cx - 28, hy + 52, al[0], al[1], al[2], al[3], sh, sk) + arm(cx + 28, hy + 52, ar[0], ar[1], ar[2], ar[3], sh, sk);
    const head = `<circle cx="${cx}" cy="${hy}" r="30" fill="${sk}" ${S}/>`;
    return `<g>${o.behind || ""}${legs}${body}${o.prop || ""}${arms}${head}${hairP(cx, hy, o.kind, o.hair || "#5b3b22")}${faceP(cx, hy, o.mouth, o.look, o.closed)}${o.top || ""}</g>`;
  }
  /* Roboter, Kopfmitte (x,y), Körperunterkante bei y+96*s */
  const robot = (x, y, s, extra) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -40 v-18" ${S}/><circle cx="0" cy="-62" r="7" fill="#ff6b6b" ${S}/><rect x="-46" y="-40" width="92" height="72" rx="14" fill="#b7c2d6" ${S}/><rect x="-32" y="-28" width="64" height="44" rx="7" fill="#1d2b45" ${S}/><circle cx="-13" cy="-8" r="7" fill="#5ee0ff"/><circle cx="13" cy="-8" r="7" fill="#5ee0ff"/><path d="M-10 6 q10 7 20 0" fill="none" stroke="#5ee0ff" stroke-width="3.5" stroke-linecap="round"/><rect x="-40" y="34" width="80" height="62" rx="14" fill="#b7c2d6" ${S}/><circle cx="0" cy="62" r="9" fill="#ffd36b" ${S}/>${extra || ""}</g>`;
  /* Sprechblase mit Spitze zu (tx,ty) */
  function bubble(x, y, w, h, tx, ty, lines, size, fill) {
    const f = fill || "#fff", z = size || 17;
    let tail, cover;
    if (ty > y + h || ty < y) {
      const e = ty > y + h ? y + h : y, bx = Math.max(x + 26, Math.min(x + w - 26, tx));
      tail = `M${bx - 12} ${e} L${tx} ${ty} L${bx + 12} ${e}Z`; cover = `M${bx - 10} ${e} H${bx + 10}`;
    } else {
      const e = tx < x ? x : x + w, by = Math.max(y + 16, Math.min(y + h - 16, ty));
      tail = `M${e} ${by - 10} L${tx} ${ty} L${e} ${by + 10}Z`; cover = `M${e} ${by - 8} V${by + 8}`;
    }
    const lh = z * 1.3, t0 = y + (h - lines.length * lh) / 2 + z * 0.95;
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${f}" ${S}/><path d="${tail}" fill="${f}" ${S}/><path d="${cover}" stroke="${f}" stroke-width="6"/>${lines.map((s, i) => T(x + w / 2, t0 + i * lh, s, z)).join("")}</g>`;
  }
  const legsSeat = (cx, y) => `<path d="M${cx - 16} ${y} V${y + 60} M${cx + 16} ${y} V${y + 60}" stroke="#1d2433" stroke-width="17" stroke-linecap="round"/><path d="M${cx - 16} ${y} V${y + 58} M${cx + 16} ${y} V${y + 58}" stroke="#3d4d6e" stroke-width="10" stroke-linecap="round"/><path d="M${cx - 30} ${y + 66} h18 M${cx + 12} ${y + 66} h18" stroke="#1d2433" stroke-width="10" stroke-linecap="round"/>`;

  /* ===== Communication: Parkbank ===== */
  const C5 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a couple on a park bench texting each other">
  <rect width="800" height="520" fill="#dff1ff"/><circle cx="720" cy="80" r="38" fill="#ffd36b" ${S}/>
  <rect y="390" width="800" height="130" fill="#bfe3a5"/><path d="M0 390 H800" ${S}/>
  <rect x="62" y="200" width="34" height="195" fill="#9a6b43" ${S}/><circle cx="40" cy="214" r="46" fill="#7cc47f" ${S}/><circle cx="128" cy="206" r="50" fill="#7cc47f" ${S}/><circle cx="80" cy="160" r="66" fill="#7cc47f" ${S}/>
  <rect x="180" y="236" width="440" height="22" rx="4" fill="#c98b52" ${S}/><rect x="180" y="268" width="440" height="22" rx="4" fill="#c98b52" ${S}/>
  <path d="M200 258 V320 M600 258 V320" ${S} stroke-width="10"/>
  ${phoneUser(280, 172, "#f08fb1", "#6b3e26", "long")}${phoneUser(520, 172, "#7aa7e8", "#2d2d2d", "short")}
  <rect x="168" y="316" width="464" height="20" rx="4" fill="#b57a45" ${S}/><path d="M192 336 V396 M608 336 V396" ${S} stroke-width="10"/>
  ${legsSeat(280, 336)}${legsSeat(520, 336)}
  <g transform="translate(410 432)"><ellipse cx="0" cy="0" rx="26" ry="16" fill="#adb5bd" ${S}/><circle cx="24" cy="-16" r="11" fill="#adb5bd" ${S}/><path d="M34 -16 l9 3 l-9 3Z" fill="#f59f00" ${S} stroke-width="2"/><circle cx="27" cy="-18" r="2.5" fill="#1d2433"/><path d="M-4 16 v8 M8 16 v8" ${S} stroke-width="2.5"/></g>
  ${bubble(150, 36, 250, 62, 268, 132, ["We should talk more."], 18)}
  ${bubble(420, 36, 230, 62, 520, 132, ["Sure! Text me ;)"], 18, "#dcf8c6")}
  ${T(632, 92, "seen ✓✓", 12, 'fill="#5b6679" text-anchor="end"')}
  </svg>`;

  /* ===== Climate: Windrad-Protest ===== */
  const C6 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: residents protest against a wind turbine in front of a coal power plant">
  <defs><linearGradient id="sk6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3f5"/><stop offset="1" stop-color="#f3f8fc"/></linearGradient></defs>
  <rect width="800" height="520" fill="url(#sk6)"/>
  <g transform="translate(36 0)"><g fill="#4a4a4a" opacity=".92"><circle cx="728" cy="128" r="24"/><circle cx="748" cy="96" r="32"/><circle cx="770" cy="58" r="38"/><circle cx="722" cy="44" r="30"/><circle cx="690" cy="76" r="26"/><circle cx="790" cy="20" r="34"/></g>
  <g fill="#7b7b7b" opacity=".9"><circle cx="645" cy="184" r="22"/><circle cx="628" cy="154" r="28"/><circle cx="660" cy="130" r="26"/><circle cx="636" cy="112" r="22"/></g>
  <path d="M600 330 Q622 262 606 206 H684 Q668 262 690 330Z" fill="#c8c8c8" ${S}/>
  <rect x="712" y="148" width="26" height="190" fill="#b65a4a" ${S}/><path d="M712 170 h26 M712 196 h26" stroke="#fff" stroke-width="6"/>
  <rect x="556" y="280" width="214" height="62" fill="#8a8f99" ${S}/>${T(683, 317, "COAL PLANT", 14, 'fill="#fff"')}</g>
  <path d="M0 356 Q200 300 400 346 T800 338 V520 H0Z" fill="#9fd59b" ${S}/>
  <path d="M153 340 L157 124 H163 L167 340Z" fill="#fff" ${S}/>
  <g transform="translate(160 120)">${[15, 135, 255].map((a) => `<path d="M0 0 Q10 -42 0 -96 Q-10 -42 0 0Z" fill="#fff" ${S} transform="rotate(${a})"/>`).join("")}<circle r="10" fill="#fff" ${S}/></g>
  ${person(300, 278, { shirt: "#e98a8a", hair: "#9a9a9a", kind: "short", mouth: "open", arms: "up", pants: "#5b6679",
    prop: `<path d="M300 236 V206" stroke="#8a6a3d" stroke-width="7" stroke-linecap="round"/>`, top: `<rect x="228" y="150" width="144" height="58" rx="6" fill="#fff" ${S}/>${T(300, 175, "NO WIND", 17, 'fill="#d63b3b"')}${T(300, 198, "TURBINES!", 17, 'fill="#d63b3b"')}` })}
  ${person(460, 288, { shirt: "#8ccf9d", hair: "#c46a2b", kind: "long", mouth: "smile", arms: "up",
    prop: `<path d="M460 246 V216" stroke="#8a6a3d" stroke-width="7" stroke-linecap="round"/>`, top: `<rect x="388" y="160" width="144" height="58" rx="6" fill="#fff" ${S}/>${T(460, 185, "PROTECT", 17)}${T(460, 208, "OUR VIEW!", 17)}` })}
  ${person(616, 282, { shirt: "#f2c14e", hair: "#3b2a1e", kind: "cap", mouth: "smile", arms: "up",
    prop: `<path d="M616 240 V210" stroke="#8a6a3d" stroke-width="7" stroke-linecap="round"/>`, top: `<rect x="544" y="154" width="144" height="58" rx="6" fill="#fff" ${S}/>${T(616, 179, "SAVE THE", 17, 'fill="#21915b"')}${T(616, 202, "CLIMATE!", 17, 'fill="#21915b"')}` })}
  ${bubble(250, 20, 340, 74, 450, 160, ["We all want clean energy …", "just not in OUR backyard!"], 18)}
  </svg>`;

  /* ===== Climate: Bambus-Strohhalm & Flugzeug ===== */
  const C7 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: an eco influencer with a bamboo straw boards a plane for a weekend trip">
  <defs><linearGradient id="sky7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#e3f5ff"/></linearGradient><clipPath id="cl7"><rect x="360" y="40" width="410" height="300"/></clipPath></defs>
  <rect width="800" height="520" fill="#eef1f6"/><rect y="420" width="800" height="100" fill="#cfd6e2"/><path d="M0 420 H800" ${S}/>
  <rect x="360" y="40" width="410" height="300" fill="url(#sky7)" ${S}/>
  <g clip-path="url(#cl7)"><rect x="360" y="300" width="410" height="40" fill="#9aa3b0"/>
   <path d="M420 250 Q428 212 482 212 H742 L792 160 H830 L800 262 H482 Q430 264 420 250Z" fill="#fff" ${S}/>
   ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<circle cx="${500 + i * 26}" cy="230" r="5.5" fill="#8fd3ff" stroke="#1d2433" stroke-width="2"/>`).join("")}
   <path d="M560 252 L648 318 H690 L640 252Z" fill="#e3e8f0" ${S}/>${T(655, 250, "FLY AWAY AIR", 13, 'fill="#2f6fdb"')}</g>
  <path d="M565 40 V340" ${S}/>
  <rect x="34" y="28" width="280" height="88" rx="8" fill="#1d2433" ${S}/>${T(174, 66, "GATE B12 → BALI", 20, 'fill="#ffd43b"')}${T(174, 96, "WEEKEND TRIP · BOARDING", 13, 'fill="#8fd3ff"')}
  <g><path d="M44 360 H122 L114 420 H52Z" fill="#f4e3c1" ${S}/><path d="M62 360 q20 -34 40 0" fill="none" ${S}/>${T(83, 384, "SAVE THE", 11)}${T(83, 400, "PLANET", 11, 'fill="#21915b"')}</g>
  <g><rect x="262" y="330" width="78" height="92" rx="10" fill="#e98a8a" ${S}/><path d="M286 330 v-16 h30 v16" fill="none" ${S}/>
   <rect x="270" y="344" width="34" height="16" rx="3" fill="#fff" stroke="#1d2433" stroke-width="2"/>${T(287, 356, "NYC", 10)}
   <rect x="300" y="370" width="36" height="16" rx="3" fill="#ffd43b" stroke="#1d2433" stroke-width="2"/>${T(318, 382, "PARIS", 10)}
   <rect x="270" y="394" width="40" height="16" rx="3" fill="#d0ebff" stroke="#1d2433" stroke-width="2"/>${T(290, 406, "DUBAI", 10)}</g>
  ${person(180, 198, { shirt: "#63e6be", hair: "#c46a2b", kind: "long", mouth: "grin", pants: "#5b6679", look: 3,
    armL: [130, 300, 138, 316], armR: [250, 230, 246, 186],
    prop: `<path d="M138 296 l8 -32" stroke="#c9a26a" stroke-width="6" stroke-linecap="round"/><rect x="124" y="294" width="30" height="40" rx="5" fill="#8ccf9d" ${S}/>${T(139, 320, "ECO", 10)}`,
    top: `<rect x="234" y="150" width="26" height="42" rx="5" fill="#2b3550" ${S}/>` })}
  ${bubble(288, 128, 330, 66, 262, 168, ["Doing my part for the planet!", "#zerowaste #bamboostraw"], 16)}
  </svg>`;

  /* ===== AI: Schule 2030 ===== */
  const C8 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a robot writes a student's essay, another robot grades it, while student and teacher relax">
  <rect width="400" height="520" fill="#fff1e6"/><rect x="400" width="400" height="520" fill="#e9f3ff"/>
  <rect y="430" width="800" height="90" fill="#e3d3bd"/><path d="M0 430 H800" ${S}/><path d="M400 0 V520" ${S} stroke-width="5"/>
  ${T(200, 140, "STUDENT'S ROOM", 15, 'fill="#8a6a3d"')}${T(600, 140, "TEACHER'S OFFICE", 15, 'fill="#5b6679"')}
  ${robot(98, 196, .8)}
  <rect x="50" y="262" width="280" height="18" fill="#c98b52" ${S}/><path d="M70 280 V430 M310 280 V430" ${S} stroke-width="8"/>
  <rect x="160" y="194" width="100" height="64" rx="4" fill="#2b3550" ${S}/><rect x="168" y="201" width="84" height="50" fill="#fff"/>${T(210, 218, "ESSAY", 12)}<path d="M176 230 h68 M176 240 h56" stroke="#adb5bd" stroke-width="3"/><rect x="148" y="256" width="124" height="8" rx="3" fill="#b7c2d6" ${S} stroke-width="2"/>
  <path d="M128 236 Q150 250 168 254" fill="none" ${S} stroke-width="6"/>
  <ellipse cx="200" cy="420" rx="100" ry="42" fill="#f08fb1" ${S}/>
  <path d="M140 420 Q150 368 196 368 Q246 370 262 412Z" fill="#8ccf9d" ${S}/>
  <path d="M250 412 L330 420" stroke="#1d2433" stroke-width="18" stroke-linecap="round"/><path d="M250 412 L330 420" stroke="#3d4d6e" stroke-width="11" stroke-linecap="round"/><path d="M332 412 v18" stroke="#1d2433" stroke-width="10" stroke-linecap="round"/>
  <circle cx="188" cy="338" r="29" fill="${SK}" ${S}/>${hairP(188, 338, "cap", "#e03131")}${faceP(188, 338, "smile", 0, true)}
  ${T(240, 310, "Z", 18, 'fill="#5b6679"')}${T(258, 292, "z", 15, 'fill="#5b6679"')}${T(272, 278, "z", 12, 'fill="#5b6679"')}
  <g transform="translate(300 470) rotate(-10)"><rect x="-26" y="-12" width="52" height="24" rx="12" fill="#495057" ${S}/><circle cx="-12" cy="0" r="4" fill="#fff"/><circle cx="12" cy="0" r="4" fill="#ff6b6b"/></g>
  ${robot(660, 196, .8, `<path d="M-50 60 L-78 82" ${S} stroke-width="7"/>`)}
  <rect x="470" y="262" width="290" height="18" fill="#9a6b43" ${S}/><path d="M490 280 V430 M740 280 V430" ${S} stroke-width="8"/>
  <path d="M480 262 h70 v-8 h-70Z M484 254 h66 v-8 h-66Z M478 246 h70 v-8 h-70Z" fill="#fff" ${S} stroke-width="2"/>
  <g transform="rotate(-6 600 232)"><rect x="568" y="206" width="64" height="54" fill="#fff" ${S}/>${T(600, 242, "A+", 24, 'fill="#d63b3b"')}</g>
  <path d="M598 260 l20 -24" stroke="#d63b3b" stroke-width="5" stroke-linecap="round"/>
  <rect x="610" y="350" width="140" height="80" rx="14" fill="#7c8db0" ${S}/>
  <path d="M640 430 Q636 372 680 370 Q724 372 720 430Z" fill="#f2c14e" ${S}/>
  <circle cx="680" cy="338" r="29" fill="#e8b98f" ${S}/>${hairP(680, 338, "bald", "#9a9a9a")}${faceP(680, 338, "smile", 0, true)}
  <rect x="712" y="384" width="24" height="28" rx="4" fill="#fff" ${S}/><path d="M736 390 q10 6 0 14" fill="none" ${S}/>
  <path d="M718 380 q4 -10 0 -18" fill="none" stroke="#b9a68c" stroke-width="3" stroke-linecap="round"/>
  ${bubble(30, 24, 330, 66, 112, 130, ["Done! Took me 0.3 seconds.", "Your opinion is very original."], 15)}
  ${bubble(440, 24, 330, 66, 646, 130, ["Brilliant essay – A+!", "Took me 0.1 seconds to grade."], 15)}
  </svg>`;

  /* ===== AI: Karriereleiter ===== */
  const C9 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: robots sit at the top of a career ladder whose lower rungs are missing">
  <rect width="800" height="520" fill="#fff4e0"/><rect y="450" width="800" height="70" fill="#e8cfa6"/><path d="M0 450 H800" ${S}/>
  <path d="M400 56 V452 M500 56 V452" stroke="#1d2433" stroke-width="18" stroke-linecap="round"/><path d="M400 56 V452 M500 56 V452" stroke="#c98b52" stroke-width="10" stroke-linecap="round"/>
  ${[92, 152, 212, 272].map((y) => `<path d="M400 ${y} H500" stroke="#1d2433" stroke-width="16" stroke-linecap="round"/><path d="M400 ${y} H500" stroke="#c98b52" stroke-width="8"/>`).join("")}
  ${[332, 392].map((y) => `<path d="M400 ${y} h12 l-3 -5 l5 -3 M500 ${y} h-12 l3 5 l-5 2" fill="none" stroke="#1d2433" stroke-width="4" stroke-linecap="round"/>`).join("")}
  ${robot(450, 50, .44)}${robot(446, 110, .44)}${robot(454, 170, .44)}${robot(448, 230, .44)}
  ${T(372, 300, "CAREER LADDER", 15, 'fill="#8a6a3d" transform="rotate(-90 372 300)"')}
  <g>${[[560, 446, -8], [580, 438, 6], [600, 448, -3], [640, 440, 10], [628, 430, -14]].map(([x, y, r]) => `<g transform="rotate(${r} ${x + 50} ${y})"><rect x="${x}" y="${y - 6}" width="100" height="12" rx="5" fill="#c98b52" ${S} stroke-width="2.5"/></g>`).join("")}
   <path d="M690 426 V376" ${S} stroke-width="6"/><rect x="610" y="330" width="160" height="50" rx="6" fill="#fff" ${S}/>${T(690, 352, "ENTRY-LEVEL", 15)}${T(690, 372, "JOBS", 15)}</g>
  ${person(220, 228, { shirt: "#2f3a52", hair: "#5b3b22", kind: "short", mouth: "sad", look: 3, pants: "#2f3a52",
    armR: [262, 300, 266, 340], prop: `<g transform="rotate(-30 270 350)"><rect x="244" y="342" width="56" height="16" rx="8" fill="#fff" ${S}/><path d="M270 342 v16" stroke="#d63b3b" stroke-width="5"/></g>`,
    top: `<path d="M184 196 L220 182 L258 196 L220 210Z" fill="#1d2433" ${S}/><rect x="204" y="196" width="32" height="10" fill="#1d2433"/><path d="M252 196 v22" stroke="#ffd43b" stroke-width="4" stroke-linecap="round"/><path d="M252 206 q6 8 0 16 q-6 -8 0 -16Z" fill="#8fd3ff" stroke="#3a86c8" stroke-width="2" transform="translate(-60 0)"/>` })}
  ${bubble(536, 36, 246, 74, 486, 62, ["Sorry, we only hire", "people with experience!"], 16)}
  ${bubble(24, 70, 260, 70, 212, 176, ["So … where do I get", "experience?"], 16)}
  </svg>`;

  /* ===== Teens: Spiegel mit Filter ===== */
  const C10 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a teenager looks into a mirror that shows a filtered perfect version of her">
  <defs><radialGradient id="mg10" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffd6ec"/></radialGradient></defs>
  <rect width="800" height="520" fill="#efe7fb"/><rect y="446" width="800" height="74" fill="#d9ccef"/><path d="M0 446 H800" ${S}/>
  <g transform="rotate(-4 105 95)"><rect x="40" y="48" width="130" height="94" fill="#fff" ${S}/>${T(105, 88, "BE", 20, 'fill="#d6336c"')}${T(105, 114, "YOURSELF!", 18, 'fill="#d6336c"')}<path d="M98 126 c-6 -8 -14 0 0 8 c14 -8 6 -16 0 -8Z" fill="#ff8fab"/></g>
  <ellipse cx="590" cy="240" rx="146" ry="196" fill="#f2c94c" ${S}/><ellipse cx="590" cy="240" rx="122" ry="172" fill="url(#mg10)" ${S}/>
  <path d="M522 300 Q500 140 590 132 Q680 140 658 300 Q640 228 630 196 Q590 214 550 196 Q540 228 522 300Z" fill="#8b4a2b" ${S}/>
  <circle cx="590" cy="214" r="58" fill="#ffe0c7" ${S}/>
  <path d="M532 200 Q540 150 590 150 Q640 150 648 200 Q620 172 590 176 Q560 172 532 200Z" fill="#8b4a2b" ${S}/>
  <ellipse cx="568" cy="214" rx="11" ry="13" fill="#fff" ${S} stroke-width="2.5"/><ellipse cx="612" cy="214" rx="11" ry="13" fill="#fff" ${S} stroke-width="2.5"/>
  <circle cx="569" cy="216" r="6.5" fill="#1d2433"/><circle cx="613" cy="216" r="6.5" fill="#1d2433"/><circle cx="571" cy="213" r="2" fill="#fff"/><circle cx="615" cy="213" r="2" fill="#fff"/>
  <path d="M556 202 l-6 -6 M562 199 l-3 -7 M624 199 l3 -7 M630 202 l6 -6" ${S} stroke-width="2.5"/>
  <circle cx="552" cy="238" r="9" fill="#ffa8c5" opacity=".7"/><circle cx="628" cy="238" r="9" fill="#ffa8c5" opacity=".7"/>
  <path d="M572 240 q18 18 36 0Z" fill="#fff" ${S} stroke-width="2.5"/>
  ${[[506, 150, 22], [672, 168, 18], [520, 300, 16], [664, 290, 22], [600, 110, 14]].map(([x, y, s]) => T(x, y, "✦", s, 'fill="#f7b500"')).join("")}
  <rect x="520" y="76" width="140" height="28" rx="14" fill="#d6336c" ${S} stroke-width="2.5"/>${T(590, 95, "FILTER: PERFECT", 12, 'fill="#fff"')}
  <rect x="510" y="330" width="160" height="34" rx="17" fill="#fff" ${S} stroke-width="2.5"/>${T(590, 353, "♥ 10.4K likes", 16, 'fill="#e03131"')}
  ${person(300, 214, { shirt: "#b197fc", hair: "#5b3b22", kind: "long", mouth: "sad", look: 4, pants: "#5b6679",
    armR: [372, 300, 372, 266], top: `<rect x="360" y="240" width="24" height="40" rx="5" fill="#2b3550" ${S}/><circle cx="286" cy="226" r="2.5" fill="#e8590c"/><circle cx="316" cy="230" r="2.5" fill="#e8590c"/><circle cx="292" cy="234" r="2" fill="#e8590c"/>` })}
  ${bubble(24, 176, 210, 66, 262, 200, ["Why don't I", "look like that?"], 16)}
  </svg>`;

  /* ===== Teens: schwerer Rucksack ===== */
  const boxes = [["BE PERFECT!", 168, 18, 168, 40, "#ffd8e4", -4], ["FUTURE?", 156, 60, 190, 42, "#d0ebff", 3], ["CLIMATE CRISIS", 146, 104, 210, 42, "#d3f9d8", -2], ["SOCIAL MEDIA", 150, 148, 204, 42, "#e5dbff", 2], ["PART-TIME JOB", 138, 192, 224, 44, "#fff3bf", -3], ["EXAMS", 124, 238, 250, 62, "#ffe3e3", 1]];
  const C11 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a teenager carries a huge pile of problems while his father reads a newspaper calling teens lazy">
  <rect width="800" height="520" fill="#fdf1dc"/><rect y="452" width="800" height="68" fill="#e8cfa6"/><path d="M0 452 H800" ${S}/>
  <path d="M770 120 V300 M740 300 h60" ${S} stroke-width="5"/><path d="M736 120 h68 l-14 -50 h-40Z" fill="#ffd36b" ${S}/>
  ${person(250, 280, { shirt: "#e98a8a", hair: "#2d2d2d", kind: "short", mouth: "open", pants: "#3d4d6e",
    behind: boxes.map(([l, x, y, w, h, c, r]) => `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}" ${S}/>${l === "EXAMS" ? T(x + 46, y + 38, l, 16) : T(x + w / 2, y + h / 2 + 6, l, 16)}</g>`).join(""),
    armL: [210, 360, 222, 322], armR: [290, 360, 278, 322],
    prop: `<path d="M224 306 Q218 336 222 322 M276 306 Q282 336 278 322" stroke="#5b3b22" stroke-width="8" fill="none"/>`,
    top: `<path d="M286 258 q6 10 0 16 q-6 -6 0 -16Z M214 264 q6 10 0 16 q-6 -6 0 -16Z" fill="#8fd3ff" stroke="#3a86c8" stroke-width="2"/>` })}
  <rect x="540" y="232" width="200" height="190" rx="34" fill="#b57a45" ${S}/>
  <circle cx="640" cy="272" r="30" fill="#e8b98f" ${S}/>${hairP(640, 272, "bald", "#9a9a9a")}${faceP(640, 272, "flat")}
  <circle cx="631" cy="272" r="8" fill="none" ${S} stroke-width="2.5"/><circle cx="649" cy="272" r="8" fill="none" ${S} stroke-width="2.5"/>
  <path d="M600 310 Q640 300 680 310 V350 H600Z" fill="#f2c14e" ${S}/>
  <rect x="528" y="370" width="224" height="60" rx="16" fill="#a86d3c" ${S}/><rect x="514" y="320" width="38" height="110" rx="14" fill="#b57a45" ${S}/><rect x="728" y="320" width="38" height="110" rx="14" fill="#b57a45" ${S}/>
  <rect x="566" y="302" width="148" height="102" fill="#f8f9fa" ${S}/>${T(640, 330, "TEENS TODAY:", 15)}${T(640, 352, "LAZY?", 20, 'fill="#d63b3b"')}<path d="M580 368 h56 M580 380 h56 M580 392 h48 M648 368 h54 M648 380 h54 M648 392 h40" stroke="#adb5bd" stroke-width="3"/>
  <circle cx="566" cy="340" r="9" fill="#e8b98f" ${S} stroke-width="2.5"/><circle cx="714" cy="340" r="9" fill="#e8b98f" ${S} stroke-width="2.5"/>
  <path d="M606 430 V448 M674 430 V448" stroke="#1d2433" stroke-width="14" stroke-linecap="round"/><path d="M590 452 h26 M664 452 h26" stroke="#5b3b22" stroke-width="10" stroke-linecap="round"/>
  ${bubble(420, 34, 350, 74, 616, 236, ["When I was your age,", "we had REAL problems!"], 18)}
  </svg>`;

  /* ===== Teens: Digital-Detox-Wanderung ===== */
  const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="0" width="16" height="30" fill="#8a5a32" ${S}/><path d="M-46 4 L0 -60 L46 4Z M-38 -34 L0 -92 L38 -34Z M-28 -66 L0 -118 L28 -66Z" fill="#2f9e44" ${S}/></g>`;
  const C12 = `<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cartoon: a teenager on a family hike searches for phone signal in a beautiful landscape">
  <defs><linearGradient id="sk12" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5d8ff"/><stop offset="1" stop-color="#eefaff"/></linearGradient></defs>
  <rect width="800" height="520" fill="url(#sk12)"/><circle cx="720" cy="70" r="36" fill="#ffd36b" ${S}/>
  <path d="M0 300 L140 150 L250 262 L380 118 L520 280 L640 168 L800 300 V520 H0Z" fill="#a9c4dd" ${S}/>
  <path d="M118 174 L140 150 L162 172 L150 166 L140 176 L130 168Z M356 144 L380 118 L404 146 L392 138 L380 150 L368 140Z M618 192 L640 168 L662 190 L650 184 L640 194 L630 186Z" fill="#fff" ${S} stroke-width="2"/>
  <path d="M0 322 Q200 292 400 322 T800 312 V520 H0Z" fill="#9fd59b" ${S}/>
  <ellipse cx="560" cy="372" rx="150" ry="22" fill="#74c0fc" ${S}/>
  ${pine(40, 330, .9)}${pine(760, 330, 1)}${pine(720, 360, .7)}
  <g transform="translate(450 352)"><ellipse cx="0" cy="0" rx="26" ry="13" fill="#c08552" ${S}/><path d="M-16 10 v20 M16 10 v20 M-8 10 v20 M8 10 v20" ${S} stroke-width="3"/><path d="M20 -6 l12 -22" ${S} stroke-width="8"/><ellipse cx="36" cy="-30" rx="12" ry="8" fill="#c08552" ${S}/><path d="M32 -38 l-6 -14 l-6 4 M32 -38 l2 -16 l6 2 M40 -36 l8 -12" fill="none" ${S} stroke-width="2.5"/><circle cx="40" cy="-31" r="2" fill="#1d2433"/></g>
  <path d="M120 60 q8 -8 16 0 q8 -8 16 0 M180 86 q6 -6 12 0 q6 -6 12 0" fill="none" ${S} stroke-width="2.5"/>
  <path d="M352 310 V440" ${S} stroke-width="8"/><rect x="278" y="296" width="148" height="48" rx="6" fill="#c98b52" ${S}/>${T(352, 316, "DIGITAL DETOX", 13, 'fill="#fff"')}${T(352, 334, "TRAIL", 13, 'fill="#fff"')}
  <ellipse cx="150" cy="462" rx="90" ry="34" fill="#adb5bd" ${S}/>
  ${person(150, 224, { shirt: "#343a40", hair: "#2d2d2d", kind: "cap", mouth: "open", look: 3, pants: "#495057",
    armR: [204, 220, 196, 168], top: `<rect x="184" y="132" width="26" height="42" rx="5" fill="#2b3550" ${S}/><path d="M196 104 v10 M204 98 v16 M212 92 v22" stroke="#adb5bd" stroke-width="4" stroke-linecap="round"/><path d="M192 90 l26 26 M218 90 l-26 26" stroke="#e03131" stroke-width="4" stroke-linecap="round"/>${T(268, 110, "NO SIGNAL", 12, 'fill="#e03131"')}` })}
  ${person(560, 240, { shirt: "#e98a8a", hair: "#c46a2b", kind: "bun", mouth: "grin", pants: "#5b6679",
    behind: `<rect x="530" y="282" width="60" height="70" rx="12" fill="#2f9e44" ${S}/>` })}
  ${person(670, 230, { shirt: "#7aa7e8", hair: "#5b3b22", kind: "short", mouth: "grin", pants: "#3d4d6e", armR: [720, 250, 730, 222],
    behind: `<rect x="640" y="272" width="60" height="74" rx="12" fill="#f08c00" ${S}/>` })}
  ${bubble(420, 112, 230, 56, 556, 206, ["Isn't this beautiful?"], 17)}
  ${bubble(14, 20, 250, 56, 150, 190, ["Worst. Holiday. EVER."], 18)}
  </svg>`;

  window.CARTOON_CATS = [
    { id: "communication", icon: "💬", name: "Communication & Digital Media" },
    { id: "climate", icon: "🌍", name: "Climate Change & Renewable Energy" },
    { id: "ai", icon: "🤖", name: "Artificial Intelligence & Jobs" },
    { id: "teens", icon: "🧑‍🎓", name: "Teenagers Today" },
  ];

  window.CARTOONS = [
    { id: "dinner", cat: "communication", title: "Quality Time", topic: "Smartphones & family life", caption: "Caption: “Quality time.”", svg: C1,
      desc: "Original cartoon (colour) titled/captioned 'Quality time.' Setting: a family dining room, a clock on the wall says '7 pm – DINNER', a framed landscape picture on the left wall. Four family members sit at the dinner table (a father with short brown hair, a mother with long red hair, a teenager with a cap on the left, a girl with a hair bun on the right). ALL of them are bent over their smartphones; their faces are lit by the bluish glow of the screens, eyes looking down, mouths flat/expressionless. In the middle of the table there is a steaming roast chicken that nobody touches; empty plates. Even the family dog under the table is holding a smartphone with its paws. Nobody talks or looks at each other. Means: irony (caption 'Quality time' vs. what is shown), exaggeration (even the dog uses a phone), contrast between the steaming meal/dinner time and the absent family communication, the phone glow as symbol of isolation. Message: smartphone addiction destroys real family communication / time together has become meaningless.",
      quiz: [["Why is the caption “Quality time.” ironic?", ["The family is together, but nobody is really spending time with each other.", "The family is eating very healthy food.", "The clock shows exactly the right time for dinner."], 0],
        ["What does the dog with the smartphone show?", ["Exaggeration – the addiction has spread to everyone, even the pet.", "Dogs are better at technology than people.", "The family has bought a new toy for the dog."], 0],
        ["What does the untouched, steaming chicken stand for?", ["The real, shared family moment that is being ignored.", "The mother is a bad cook.", "The family is on a diet."], 0]] },
    { id: "summit", cat: "climate", title: "No Need to Panic", topic: "Climate change & politics", caption: "", svg: C2,
      desc: "Original cartoon (colour). Setting: the sea, an orange evening sky with a low sun. A podium with the sign 'WORLD CLIMATE SUMMIT 2050' sticks out of the water; behind it a grey-haired politician in a dark suit and red tie smiles and says in a speech bubble: 'No need to panic, folks! We propose a binding target … for 2080!' Two other politicians stand in the water, which already reaches up to their shoulders; they are smiling and clapping ('clap'). Fish swim around them. In the background on the right, a polar bear sits on a tiny melting ice floe. Means: irony/sarcasm (calm 'no need to panic' while they are almost drowning), exaggeration (rising sea level already up to their necks), contrast between the urgent situation and the slow, far-away target date 2080, the year 2050 (future when it is too late), polar bear on melting ice floe as classic symbol of climate change, clapping as self-congratulation. Message: politicians react far too slowly to climate change, postpone action, and celebrate empty promises while the catastrophe is already happening.",
      quiz: [["What is the most important technique in the speech bubble?", ["Irony – he says there is no need to panic while they are standing in rising water.", "A rhetorical question.", "A neutral, factual statement."], 0],
        ["What does the polar bear on the tiny ice floe symbolise?", ["The melting polar ice and the threatened nature.", "A zoo near the summit.", "The politician's favourite animal."], 0],
        ["What does the cartoonist criticise most?", ["That politicians keep postponing climate action while the crisis is already here.", "That climate summits take place near the sea.", "That politicians cannot swim."], 0]] },
    { id: "hr", cat: "ai", title: "Employee of the Month", topic: "Robots & the job market", caption: "", svg: C3,
      desc: "Original cartoon (colour). Setting: an office. On the wall: 'EMPLOYEE OF THE MONTH' with three framed pictures (Jan, Feb, Mar) – all of them show robots. Behind a desk with the sign 'HR' sits a friendly robot with screen eyes and an antenna; it holds a laptop. On the left, a young human applicant sits on a chair, sweating (sweat drops), looking nervous, holding a sheet of paper labelled 'CV'. The robot says in a speech bubble: 'Impressive CV! But can you work 24/7, no breaks, no holidays, no salary?' Means: role reversal (a robot decides about a human's job), irony/sarcasm (the 'requirements' are impossible for humans and show exploitation), exaggeration, the employee-of-the-month pictures as symbol that machines have already taken over, contrast between the nervous human and the calm machine. Message: automation/AI threatens jobs; companies value efficiency and profit over human workers and workers' rights; humans cannot compete with machines on these terms.",
      quiz: [["What is unusual about the situation?", ["Role reversal – a machine decides whether a human gets a job.", "The applicant forgot his CV.", "The office has no windows."], 0],
        ["What do the three “Employee of the Month” pictures suggest?", ["Robots have already replaced the human workers in this company.", "The company likes taking photos.", "The applicant will win the next award."], 0],
        ["Why is the robot's question sarcastic?", ["It lists conditions no human can or should accept – it exposes exploitation.", "Because robots are always polite.", "It is a normal question in job interviews."], 0]] },
    { id: "app", cat: "communication", title: "It's Free!", topic: "Data, privacy & big tech", caption: "", svg: C4,
      desc: "Original cartoon (colour). Setting: under water. At the surface there is a big dark boat labelled 'BIG TECH INC.' with a fishing rod. The fishing line goes down to a hook with a smartphone as bait; on its screen a red heart and the words 'FREE APP'. Several colourful, happy, smiling fish swim towards the phone; one fish says in a speech bubble: 'Look, it's FREE!' A fishing net hanging at the boat is labelled 'your data'. Seaweed and sand at the bottom. Means: visual metaphor/analogy (users = fish, app = bait, tech company = fisherman, data = catch), irony (the fish are happy about something 'free' that will catch them), labels ('BIG TECH INC.', 'FREE APP', 'your data'), contrast between the naive fish and the powerful boat above. Message: 'free' apps are a trap – users pay with their personal data and are naive about it; tech companies profit from users' data.",
      quiz: [["Which technique is the basis of the whole cartoon?", ["A visual metaphor: users are fish, the free app is the bait.", "A statistic about app downloads.", "A real photo of a fishing trip."], 0],
        ["What do the labels “your data” and “BIG TECH INC.” do?", ["They make clear who profits and what is really being caught.", "They decorate the boat.", "They show the brand of the fishing rod."], 0],
        ["Why are the happy fish ironic?", ["They are excited about something “free” that is actually a trap.", "Fish are always happy.", "They have found real food."], 0]] },
    { id: "bench", cat: "communication", title: "Communication 2.0", topic: "Talking vs. texting", caption: "Caption: “Communication 2.0”", svg: C5,
      desc: "Original cartoon (colour) captioned 'Communication 2.0'. Setting: a sunny park with a tree on the left and a pigeon on the ground. A young couple sits on a long park bench, but at the two opposite ends, with a big empty space between them. Both are bent over their smartphones; their faces are lit by the screens and look expressionless. Above them there are two chat-message bubbles like in a messenger app: the young woman on the left writes 'We should talk more.', the young man on the right answers (green messenger bubble) 'Sure! Text me ;)'. Under the message it says 'seen ✓✓'. Means: irony (they want to 'talk more' but only text each other although they sit next to each other; the answer 'Text me' contradicts the wish to talk), contrast between physical closeness and emotional distance (empty space on the bench), messenger-style speech bubbles as a symbol of digital communication replacing face-to-face talk, ironic caption 'Communication 2.0' (progress vs. actual loss). Message: digital communication replaces real conversations even in close relationships; people are physically together but emotionally apart.",
      quiz: [["Why is the answer “Sure! Text me ;)” ironic?", ["She wants to talk more, but he suggests texting – although they sit on the same bench.", "Because he does not like her.", "Because texting is forbidden in parks."], 0],
        ["What does the big empty space between them on the bench show?", ["The emotional distance between them, although they are close to each other.", "The bench is broken in the middle.", "They are waiting for a friend."], 0],
        ["What does the caption “Communication 2.0” suggest?", ["It ironically presents a loss of real communication as an ‘upgrade’.", "It is the name of a new app.", "It shows that the cartoon is the second part of a series."], 0]] },
    { id: "nimby", cat: "climate", title: "Not in My Backyard", topic: "Renewable energy", caption: "", svg: C6,
      desc: "Original cartoon (colour). Setting: a green hill under a sky that is getting dark with smoke. On the left there is a single white wind turbine. In the background on the right a big coal power plant (cooling tower and red-and-white chimney, building labelled 'COAL POWER PLANT') blows thick black and grey smoke into the sky. In the foreground three residents (an older man, a woman, a man with a cap) protest against the wind turbine. They hold signs: 'NO WIND TURBINES!', 'PROTECT OUR VIEW!' and – absurdly – 'SAVE THE CLIMATE!'. The woman says in a speech bubble: 'We all want clean energy … just not in OUR backyard!' Means: irony/contradiction (they demand climate protection but protest against renewable energy), contrast between the clean wind turbine and the dirty coal plant in the background, which spoils the view far more, the NIMBY attitude ('not in my backyard') as allusion to a well-known phrase, the smiling protesters as stereotypes of comfortable, self-centred citizens, exaggeration (black smoke). Message: many people support the energy transition only in theory; when it affects them personally (view, noise) they block it – and the old, dirty energy continues.",
      quiz: [["Which sign shows the contradiction most clearly?", ["“SAVE THE CLIMATE!” – they protest against clean energy at the same time.", "“PROTECT OUR VIEW!” – they like nature.", "“NO WIND TURBINES!” – turbines are too loud."], 0],
        ["What is the function of the coal power plant in the background?", ["Contrast: the dirty plant harms climate and view much more than the wind turbine.", "It shows where the protesters work.", "It is just decoration."], 0],
        ["What does the speech bubble (“not in OUR backyard”) criticise?", ["Selfish people who want clean energy but not near their own homes.", "Farmers who build wind turbines.", "Politicians who are against coal."], 0]] },
    { id: "straw", cat: "climate", title: "One Straw at a Time", topic: "Climate change & lifestyle", caption: "Caption: “Saving the planet – one straw at a time.”", svg: C7,
      desc: "Original cartoon (colour) captioned 'Saving the planet – one straw at a time.' Setting: an airport gate. A departure board says 'GATE B12 → BALI' and 'WEEKEND TRIP · BOARDING'. Through the big window you can see a passenger plane ('FLY AWAY AIR'). In the foreground a smiling young woman (influencer type) takes a selfie with her smartphone. In her other hand she holds a reusable cup labelled 'ECO' with a bamboo straw. She posts: 'Doing my part for the planet! #zerowaste #bamboostraw'. On the floor there is a tote bag 'SAVE THE PLANET' and a suitcase covered with stickers 'NYC', 'PARIS', 'DUBAI' (she flies a lot). Means: irony/hypocrisy (small eco gestures vs. a long-distance flight for a weekend, which causes far more CO2), ironic caption, contrast between the tiny bamboo straw and the huge plane, symbols (tote bag, ECO cup, travel stickers), hashtags as allusion to social media self-presentation. Message: symbolic 'green' lifestyle choices and showing them off on social media do not make up for a high-carbon lifestyle; individual climate protection is often more about image than impact.",
      quiz: [["What makes the woman's post ironic?", ["She praises her bamboo straw while taking a long-distance flight for a weekend.", "She forgot her passport.", "Bamboo straws are bad for the environment."], 0],
        ["What do the stickers on the suitcase (NYC, PARIS, DUBAI) suggest?", ["She flies a lot – the weekend in Bali is not an exception.", "She collects stickers as a hobby.", "She works for an airline."], 0],
        ["What does the cartoonist criticise?", ["Symbolic ‘green’ gestures and self-presentation instead of real climate-friendly behaviour.", "That airports are too crowded.", "That people use reusable cups."], 0]] },
    { id: "school", cat: "ai", title: "School in 2030", topic: "AI in education", caption: "Caption: “School in 2030”", svg: C8,
      desc: "Original cartoon (colour) captioned 'School in 2030'. The picture is split into two halves by a wall: on the left 'STUDENT'S ROOM', on the right 'TEACHER'S OFFICE'. Left: a robot sits at the desk and types on a laptop that shows 'ESSAY'; the student (cap) sleeps in a pink beanbag in front of the desk ('Zzz'), a game controller lies on the floor. The robot says: 'Done! Took me 0.3 seconds. Your opinion is very original.' Right: another robot sits at the teacher's desk next to a pile of papers and marks a paper with a big red 'A+'; it says: 'Brilliant essay – A+! Took me 0.1 seconds to grade.' The teacher sits relaxed in an armchair with a coffee mug, eyes closed. Means: parallel structure/symmetry (both sides look the same – the machines talk to each other, the humans are passive), irony ('Your opinion is very original' – the opinion is not the student's; 'A+' for work nobody did), exaggeration (0.3/0.1 seconds), contrast between busy robots and sleeping humans, the futuristic year 2030 as a warning. Message: if both students and teachers hand over thinking to AI, school becomes an empty system in which nobody learns anything; AI should support learning, not replace it.",
      quiz: [["Why is the picture divided into two similar halves?", ["To show that on both sides – student and teacher – machines do the work while humans do nothing.", "Because the cartoonist ran out of space.", "To compare a modern and an old school."], 0],
        ["Why is “Your opinion is very original” ironic?", ["The opinion was produced by the robot, not by the student.", "Robots cannot write essays.", "The student really had an original idea."], 0],
        ["What is the message of the cartoon?", ["If everyone leaves thinking to AI, nobody learns anything at school anymore.", "Robots are better teachers than humans.", "Students should sleep more."], 0]] },
    { id: "ladder", cat: "ai", title: "The Career Ladder", topic: "AI & entry-level jobs", caption: "", svg: C9,
      desc: "Original cartoon (colour). In the middle a tall wooden ladder, labelled 'CAREER' on the side. The upper rungs are all occupied by four friendly-looking robots sitting on top of each other. The lower rungs are missing – only broken-off stumps are left; the sawn-off rungs lie on the ground on the right next to a sign 'ENTRY-LEVEL JOBS'. On the left a young graduate in a dark suit with a mortarboard (graduation cap) and a diploma scroll in his hand looks up at the ladder, unhappy and helpless. He says/thinks: 'So … where do I get experience?' The robot at the top says: 'Sorry, we only hire people with experience!' Means: visual metaphor (career ladder, missing lower rungs = vanished entry-level jobs), symbols (mortarboard and diploma = good education that does not help), irony/catch-22 (you need experience to get a job, but there are no jobs to get experience), role reversal (machines decide about humans' careers), contrast between the crowded top and the empty bottom. Message: AI and automation replace especially simple entry-level jobs; young people with good qualifications lose the first step into working life and cannot gain experience.",
      quiz: [["What do the missing lower rungs stand for?", ["Entry-level jobs that have been replaced by AI.", "A badly built ladder.", "Jobs that nobody wants to do."], 0],
        ["Why is the robot's answer a trap (a ‘catch-22’)?", ["You need experience to get a job – but without entry-level jobs you cannot get experience.", "Robots never hire humans.", "The graduate already has a lot of experience."], 0],
        ["Which technique is the basis of the cartoon?", ["A visual metaphor: the career ladder.", "A statistic about unemployment.", "An allusion to a famous film."], 0]] },
    { id: "mirror", cat: "teens", title: "Mirror, Mirror", topic: "Social media & self-image", caption: "Caption: “Mirror, mirror, on the screen …”", svg: C10,
      desc: "Original cartoon (colour) captioned 'Mirror, mirror, on the screen …'. Setting: a teenager's bedroom. On the wall a poster says 'BE YOURSELF!'. A teenage girl with long brown hair and a few spots on her face stands in front of a big golden mirror, holding her smartphone; she looks sad. In the mirror she does not see herself but a 'perfect', filtered version: big sparkly eyes with long lashes, rosy cheeks, perfect smile and hair, sparkles around her. At the top of the mirror there is a label like an app button: 'FILTER: PERFECT'; at the bottom '♥ 10.4K likes'. The girl thinks: 'Why don't I look like that?' Means: allusion to the fairy tale Snow White ('Mirror, mirror, on the wall' → 'on the screen'), the mirror as a symbol of social media and beauty filters, contrast between the real girl and the idealised image, irony (poster 'BE YOURSELF!' vs. the pressure to look perfect), likes as a symbol of social approval. Message: filters and social media create unrealistic beauty ideals; teenagers compare themselves with fake images, which damages their self-esteem.",
      quiz: [["Which famous story does the caption allude to?", ["Snow White – “Mirror, mirror, on the wall …”", "Romeo and Juliet.", "Harry Potter."], 0],
        ["Why is the poster “BE YOURSELF!” ironic?", ["The girl feels pressure to look like a filtered, fake version of herself.", "Because posters are old-fashioned.", "Because the poster is hanging crookedly."], 0],
        ["What do the “♥ 10.4K likes” in the mirror stand for?", ["Social approval that seems to depend on looking perfect.", "The number of followers of the cartoonist.", "The price of the mirror."], 0]] },
    { id: "load", cat: "teens", title: "Heavy Load", topic: "Pressure on young people", caption: "", svg: C11,
      desc: "Original cartoon (colour). Setting: a living room. On the left a teenage boy carries an enormous, wobbly tower of boxes on his back like a backpack. The boxes are labelled (from bottom to top): 'EXAMS', 'PART-TIME JOB', 'SOCIAL MEDIA', 'CLIMATE CRISIS', 'FUTURE?', 'BE PERFECT!'. He is sweating and looks exhausted, his mouth is open. On the right his father sits comfortably in an armchair in his slippers and reads a newspaper with the headline 'TEENS TODAY: LAZY?'. Without really looking, he says: 'When I was your age, we had REAL problems!' Means: visual metaphor (the pile of boxes = the burden/pressure on young people), labels that name the different sources of stress, exaggeration (the huge tower), contrast between the overloaded teenager and the relaxed father, irony (headline calls teens 'lazy' while the boy is collapsing; father claims his generation had 'real' problems), stereotype of the older generation that does not take young people seriously. Message: young people today are under a lot of pressure from many sides, but older generations often underestimate or dismiss their problems.",
      quiz: [["What does the tower of boxes on the boy's back stand for?", ["The many different pressures teenagers have to carry today.", "He is moving house.", "He has bought too many presents."], 0],
        ["Why is the newspaper headline “TEENS TODAY: LAZY?” ironic?", ["The boy is clearly overloaded, not lazy.", "The father cannot read.", "Newspapers are always right."], 0],
        ["What does the father's remark show?", ["The older generation does not take young people's problems seriously.", "The father had a very hard youth and wants to help.", "The father is interested in his son's exams."], 0]] },
    { id: "detox", cat: "teens", title: "Digital Detox", topic: "Teens, phones & free time", caption: "", svg: C12,
      desc: "Original cartoon (colour). Setting: a beautiful mountain landscape with snowy peaks, a lake, pine trees, a deer, birds and the sun. A wooden signpost says 'DIGITAL DETOX TRAIL'. On the right the parents, with hiking backpacks, smile happily; the mother says: 'Isn't this beautiful?' and the father points at the view. On the left their teenage son with a cap stands on a rock and holds his smartphone up into the air as high as he can; next to the phone: crossed-out signal bars and 'NO SIGNAL'. With his mouth open he complains: 'Worst. Holiday. EVER.' He does not look at the landscape at all. Means: contrast between the idyllic nature and the frustrated teenager, contrast between the enthusiastic parents and the son, exaggeration ('Worst. Holiday. EVER.', raising the phone like a trophy), symbol of the phone/network signal as his connection to his world, irony of the 'Digital Detox Trail', stereotypes of 'nature-loving parents' and 'phone-addicted teen'. Message: many teenagers are so dependent on their phones that they cannot enjoy real experiences without being online – but the cartoon may also make fun of parents' idea of a 'perfect' family holiday.",
      quiz: [["What is the main contrast in the cartoon?", ["The beautiful landscape vs. the teenager who only cares about his phone signal.", "Summer vs. winter.", "Rich vs. poor people."], 0],
        ["Why does the boy hold his phone up so high?", ["He desperately tries to get a signal – he cannot be offline.", "He wants to take a photo of the deer.", "He is waving to his parents."], 0],
        ["Which technique is used in “Worst. Holiday. EVER.”?", ["Exaggeration – a holiday is the ‘worst ever’ just because there is no signal.", "A rhetorical question.", "A symbol for nature."], 0]] },
  ];
})();
