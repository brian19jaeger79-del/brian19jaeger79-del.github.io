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

  window.CARTOONS = [
    { id: "dinner", title: "Quality Time", topic: "Digital media & family life", caption: "Caption: “Quality time.”", svg: C1,
      desc: "Original cartoon (colour) titled/captioned 'Quality time.' Setting: a family dining room, a clock on the wall says '7 pm – DINNER', a framed landscape picture on the left wall. Four family members sit at the dinner table (a father with short brown hair, a mother with long red hair, a teenager with a cap on the left, a girl with a hair bun on the right). ALL of them are bent over their smartphones; their faces are lit by the bluish glow of the screens, eyes looking down, mouths flat/expressionless. In the middle of the table there is a steaming roast chicken that nobody touches; empty plates. Even the family dog under the table is holding a smartphone with its paws. Nobody talks or looks at each other. Means: irony (caption 'Quality time' vs. what is shown), exaggeration (even the dog uses a phone), contrast between the steaming meal/dinner time and the absent family communication, the phone glow as symbol of isolation. Message: smartphone addiction destroys real family communication / time together has become meaningless.",
      quiz: [["Why is the caption “Quality time.” ironic?", ["The family is together, but nobody is really spending time with each other.", "The family is eating very healthy food.", "The clock shows exactly the right time for dinner."], 0],
        ["What does the dog with the smartphone show?", ["Exaggeration – the addiction has spread to everyone, even the pet.", "Dogs are better at technology than people.", "The family has bought a new toy for the dog."], 0],
        ["What does the untouched, steaming chicken stand for?", ["The real, shared family moment that is being ignored.", "The mother is a bad cook.", "The family is on a diet."], 0]] },
    { id: "summit", title: "No Need to Panic", topic: "Climate change & politics", caption: "", svg: C2,
      desc: "Original cartoon (colour). Setting: the sea, an orange evening sky with a low sun. A podium with the sign 'WORLD CLIMATE SUMMIT 2050' sticks out of the water; behind it a grey-haired politician in a dark suit and red tie smiles and says in a speech bubble: 'No need to panic, folks! We propose a binding target … for 2080!' Two other politicians stand in the water, which already reaches up to their shoulders; they are smiling and clapping ('clap'). Fish swim around them. In the background on the right, a polar bear sits on a tiny melting ice floe. Means: irony/sarcasm (calm 'no need to panic' while they are almost drowning), exaggeration (rising sea level already up to their necks), contrast between the urgent situation and the slow, far-away target date 2080, the year 2050 (future when it is too late), polar bear on melting ice floe as classic symbol of climate change, clapping as self-congratulation. Message: politicians react far too slowly to climate change, postpone action, and celebrate empty promises while the catastrophe is already happening.",
      quiz: [["What is the most important technique in the speech bubble?", ["Irony – he says there is no need to panic while they are standing in rising water.", "A rhetorical question.", "A neutral, factual statement."], 0],
        ["What does the polar bear on the tiny ice floe symbolise?", ["The melting polar ice and the threatened nature.", "A zoo near the summit.", "The politician's favourite animal."], 0],
        ["What does the cartoonist criticise most?", ["That politicians keep postponing climate action while the crisis is already here.", "That climate summits take place near the sea.", "That politicians cannot swim."], 0]] },
    { id: "hr", title: "Employee of the Month", topic: "AI, robots & the world of work", caption: "", svg: C3,
      desc: "Original cartoon (colour). Setting: an office. On the wall: 'EMPLOYEE OF THE MONTH' with three framed pictures (Jan, Feb, Mar) – all of them show robots. Behind a desk with the sign 'HR' sits a friendly robot with screen eyes and an antenna; it holds a laptop. On the left, a young human applicant sits on a chair, sweating (sweat drops), looking nervous, holding a sheet of paper labelled 'CV'. The robot says in a speech bubble: 'Impressive CV! But can you work 24/7, no breaks, no holidays, no salary?' Means: role reversal (a robot decides about a human's job), irony/sarcasm (the 'requirements' are impossible for humans and show exploitation), exaggeration, the employee-of-the-month pictures as symbol that machines have already taken over, contrast between the nervous human and the calm machine. Message: automation/AI threatens jobs; companies value efficiency and profit over human workers and workers' rights; humans cannot compete with machines on these terms.",
      quiz: [["What is unusual about the situation?", ["Role reversal – a machine decides whether a human gets a job.", "The applicant forgot his CV.", "The office has no windows."], 0],
        ["What do the three “Employee of the Month” pictures suggest?", ["Robots have already replaced the human workers in this company.", "The company likes taking photos.", "The applicant will win the next award."], 0],
        ["Why is the robot's question sarcastic?", ["It lists conditions no human can or should accept – it exposes exploitation.", "Because robots are always polite.", "It is a normal question in job interviews."], 0]] },
    { id: "app", title: "It's Free!", topic: "Data, privacy & big tech", caption: "", svg: C4,
      desc: "Original cartoon (colour). Setting: under water. At the surface there is a big dark boat labelled 'BIG TECH INC.' with a fishing rod. The fishing line goes down to a hook with a smartphone as bait; on its screen a red heart and the words 'FREE APP'. Several colourful, happy, smiling fish swim towards the phone; one fish says in a speech bubble: 'Look, it's FREE!' A fishing net hanging at the boat is labelled 'your data'. Seaweed and sand at the bottom. Means: visual metaphor/analogy (users = fish, app = bait, tech company = fisherman, data = catch), irony (the fish are happy about something 'free' that will catch them), labels ('BIG TECH INC.', 'FREE APP', 'your data'), contrast between the naive fish and the powerful boat above. Message: 'free' apps are a trap – users pay with their personal data and are naive about it; tech companies profit from users' data.",
      quiz: [["Which technique is the basis of the whole cartoon?", ["A visual metaphor: users are fish, the free app is the bait.", "A statistic about app downloads.", "A real photo of a fishing trip."], 0],
        ["What do the labels “your data” and “BIG TECH INC.” do?", ["They make clear who profits and what is really being caught.", "They decorate the boat.", "They show the brand of the fishing rod."], 0],
        ["Why are the happy fish ironic?", ["They are excited about something “free” that is actually a trap.", "Fish are always happy.", "They have found real food."], 0]] },
  ];
})();
