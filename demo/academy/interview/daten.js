/* Job Interview Trainer – Vorbereitung auf die mündliche Prüfung „Job Interview“ (Baukasten: /academy/trainer/trainer.js)
   Stellenanzeigen (alle Firmen erfunden): tasks = Aufgaben · want = Anforderungen · match: [Anforderung, passender Beleg] · ask = Fragen zur Anzeige
   Eigene Stationen: talk = Gesprächssimulator (allein oder zu zweit, Aufnahme bleibt auf dem Gerät) · duo = Partnerdiskussion mit Redemitteln */
{
const esc = ACA.esc, mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const J = [
  { id: "graphic", cat: "design", title: "Junior Graphic Designer", sub: "Paper Fox Studio, Bristol", place: "Bristol, UK", firm: "Paper Fox Studio",
    about: "We are a small design studio with eight people and one very lazy office dog. We create logos, posters and menus for local cafés, theatres and sports clubs.",
    tasks: ["turn customers' ideas into first sketches", "design posters, menus and social media posts", "prepare files for the printer"],
    want: ["a creative mind and a good eye for type and colour", "experience with Illustrator or InDesign", "the ability to accept criticism", "careful, reliable work"], offer: "a friendly team, flexible hours and your own project after three months",
    match: [["a good eye for type and colour", "I designed the poster for our school's summer festival."], ["experience with design software", "I have used Illustrator in class for two years."], ["the ability to accept criticism", "In group projects, I ask others what they would change in my drafts."], ["reliable work", "I have delivered newspapers every Saturday for three years and never missed a day."]],
    ask: ["Which logo do you admire, and what makes it work?", "A customer wants a design that you find ugly. What do you do?", "How do you begin when you have no ideas at all?"] },
  { id: "game", cat: "design", title: "Trainee Game Artist", sub: "Lantern Lane Games, Dublin", place: "Dublin, Ireland", firm: "Lantern Lane Games",
    about: "We make story-based games for phones and consoles. Our last game was set in a lighthouse and has been translated into eleven languages.",
    tasks: ["draw characters, objects and backgrounds", "work closely with programmers and writers", "test the game and improve the graphics"],
    want: ["strong drawing skills", "teamwork across different departments", "patience and attention to detail", "good English, as our team comes from nine countries"], offer: "a two-year training programme and one day a week for your own ideas",
    match: [["strong drawing skills", "I have filled twelve sketchbooks since I was fourteen."], ["teamwork across departments", "For our school musical, I worked with the stage, light and costume groups."], ["attention to detail", "I once redrew a single hand nine times until it looked natural."], ["good English", "I chat with players from Canada and Norway almost every evening."]],
    ask: ["Which game has impressed you visually, and why?", "The programmers say your design is too complicated. How do you react?", "How would you design a character that players trust at once?"] },
  { id: "interior", cat: "design", title: "Interior Design Assistant", sub: "Harbour & Pine Interiors, Edinburgh", place: "Edinburgh, UK", firm: "Harbour & Pine Interiors",
    about: "We redesign flats, offices and small hotels. We prefer old furniture with a story to new furniture without one.",
    tasks: ["measure rooms and draw floor plans", "choose materials, colours and lamps", "present ideas to our customers"],
    want: ["spatial thinking", "confidence when speaking to customers", "an interest in sustainable materials", "good organisation"], offer: "a small expert team, a travel card and paid training courses",
    match: [["spatial thinking", "I built a scale model of our classroom and planned a better layout."], ["confidence when speaking to customers", "I work in a bakery at weekends and enjoy advising people."], ["an interest in sustainable materials", "I turned old wooden pallets into a garden bench."], ["good organisation", "I planned our class trip, including tickets, times and costs."]],
    ask: ["What would you change in this room, and why?", "A customer has only half the money the project needs. What do you suggest?", "What does good design do for people?"] },
  { id: "robot", cat: "tech", title: "Robotics Apprenticeship", sub: "Kestrel Robotics, Sheffield", place: "Sheffield, UK", firm: "Kestrel Robotics",
    about: "Our robots pack medicine, sort parcels and pick strawberries. We are 60 people who like to know how things work.",
    tasks: ["assemble robot arms and sensors", "write and test simple programs", "find faults and document repairs"],
    want: ["technical understanding", "basic programming skills", "a logical way of solving problems", "teamwork"], offer: "three and a half years of training, good pay and a job afterwards for successful apprentices",
    match: [["technical understanding", "I repair bicycles and small engines in our garage."], ["basic programming skills", "I programmed a weather station with a microcontroller."], ["a logical way of solving problems", "When a machine fails, I check one possible cause after another and take notes."], ["teamwork", "I play handball and know that nobody wins alone."]],
    ask: ["Tell us about something technical you have built or repaired.", "The robot stops and nobody knows why. What are your first steps?", "Some people are afraid that robots take away jobs. What would you tell them?"] },
  { id: "wind", cat: "tech", title: "Wind Turbine Technician (Trainee)", sub: "Saltwind Energy, Aberdeen", place: "Aberdeen, UK", firm: "Saltwind Energy",
    about: "We look after 240 wind turbines on land and at sea. The view from our workplace is the best in Scotland, at least when there is no fog.",
    tasks: ["check and maintain turbines", "replace worn parts", "write short safety reports"],
    want: ["no fear of heights", "physical fitness", "a strong sense of safety", "willingness to work away from home for several days"], offer: "excellent pay, all safety courses and two weeks off after two weeks at sea",
    match: [["no fear of heights", "I have been climbing for five years, indoors and outdoors."], ["physical fitness", "I train three times a week and passed a lifeguard test."], ["a strong sense of safety", "In the school workshop, I am the one who reminds others to wear goggles."], ["willingness to work away from home", "I spent six weeks abroad with a youth programme and enjoyed it."]],
    ask: ["Why is safety more important than speed in this job?", "You are at sea, you are tired and your colleague gets on your nerves. How do you deal with it?", "Why do you want to work in renewable energy?"] },
  { id: "app", cat: "tech", title: "Junior Software Tester", sub: "Brightloop Systems, Cork", place: "Cork, Ireland", firm: "Brightloop Systems",
    about: "We develop apps for hospitals and doctors. If our software makes a mistake, a real person has a problem. That is why we need testers who look twice.",
    tasks: ["test new functions step by step", "describe errors clearly", "talk to nurses and doctors about their wishes"],
    want: ["accuracy", "clear written and spoken English", "curiosity", "the courage to report problems"], offer: "a modern office near the river, home office on two days and a mentor",
    match: [["accuracy", "I check the figures for our school shop every Friday."], ["clear English", "I write the English page of our school's website."], ["curiosity", "When I get a new device, I first look for the functions nobody uses."], ["the courage to report problems", "I told our teacher that the online test showed the answers in the page code."]],
    ask: ["What makes an app easy to use?", "Your test shows a serious error one hour before the launch. What do you do?", "How would you explain a software problem to a doctor who has no time?"] },
  { id: "hotel", cat: "any", title: "Summer Job at the Reception", sub: "Cliffside Hotel, Cornwall", place: "Cornwall, UK", firm: "Cliffside Hotel",
    about: "Our hotel has 45 rooms, a view of the sea and guests who sometimes arrive with three dogs. We are looking for help from June to September.",
    tasks: ["welcome guests and answer questions", "answer phone calls and emails in English", "recommend trips and restaurants"],
    want: ["a friendly manner, even on busy days", "good English and one other language", "flexibility", "good manners and a neat appearance"], offer: "a room in the staff house, free meals and surfing lessons",
    match: [["a friendly manner on busy days", "I sold drinks at a football stadium and stayed calm in long queues."], ["good English and another language", "I speak German at home and have learned English for nine years."], ["flexibility", "In my last job, I often changed shifts when someone was ill."], ["good manners and a neat appearance", "I served guests at my uncle's wedding in a shirt and tie."]],
    ask: ["A guest is angry because the room is too loud. What do you say?", "Why do you want to spend your summer working abroad?", "What would you show a tourist in your home region?"] },
  { id: "event", cat: "any", title: "Event Assistant", sub: "Big Field Events, Manchester", place: "Manchester, UK", firm: "Big Field Events",
    about: "We organise street food markets, open-air cinemas and charity runs. No two days are the same, and it rains on most of them.",
    tasks: ["help to plan events", "look after artists and volunteers", "post news and pictures online"],
    want: ["good planning skills", "energy and a positive attitude", "calm reactions under pressure", "experience with social media"], offer: "a young team, free entry to all events and good chances of promotion",
    match: [["good planning skills", "I organised a charity run with 120 people at my school."], ["a positive attitude", "When it rained at our barbecue, I moved everything into the garage and started a quiz."], ["calm reactions under pressure", "When the microphone broke during our show, I spoke without it."], ["experience with social media", "I look after my sports club's account with 900 followers."]],
    ask: ["Tell us about an event you helped to organise.", "The band cancels two hours before the concert. What now?", "How do you motivate volunteers who are tired and wet?"] },
];

const COMMON = ["Why should we hire you?", "What is your biggest strength, and when did it help you?", "What is one of your weaknesses, and what do you do about it?", "Where do you see yourself in five years?", "What do you consider to be your biggest achievement?", "Tell us about a time you disagreed with a decision. What did you do?", "How would other people describe you?", "What kind of work environment do you like best?", "What do you like to do outside of work?", "Are you willing to move to another city or country for this job?", "What do you know about our company?", "Do you have any questions for us?"];
const TIPS = { first: "Who I am → what I can do → why this company → why me. Nenne mindestens einen Punkt aus der Anzeige.", why: "Verbinde eine Anforderung aus der Anzeige mit einem echten Beispiel.", star: "STAR: Situation, Task, Action, Result. Erzähle ein konkretes Erlebnis.", weak: "Echte, aber nicht entscheidende Schwäche nennen und sagen, was du dagegen tust.", q: "Immer eine Frage parat haben: What would my first week look like?", gen: "Antwort in einem Satz, dann ein Beispiel, dann zurück zur Stelle." };
const tipFor = (q) => /weakness/.test(q) ? TIPS.weak : /questions for us/.test(q) ? TIPS.q : /Tell us|achievement|when did/.test(q) ? TIPS.star : /hire you/.test(q) ? TIPS.why : TIPS.gen;
const FOLLOW = ["Can you give us an example?", "What did you learn from that?", "How would that help you in this job?", "What was the most difficult part?"];
const SELF = ["Ich habe mich auf die Anzeige bezogen.", "Ich habe jede Stärke mit einem Beispiel belegt.", "Ich habe in ganzen Sätzen und frei gesprochen.", "Ich habe nach Pausen wieder in die Antwort gefunden.", "Mein Ton war höflich und meine Haltung aufrecht.", "Ich habe passende Vokabeln aus der Reihe benutzt."];

/* Eigenes Aussehen der drei Sprechstationen */
document.head.insertAdjacentHTML("beforeend", `<style>
.adhead{display:flex;justify-content:space-between;gap:10px 18px;flex-wrap:wrap;align-items:flex-start}.adhead .co{font:800 15px var(--f);color:var(--bronze)}
.ad2{display:grid;grid-template-columns:1fr 1fr;gap:4px 26px;margin-top:10px}.ad2 b{font:900 15px var(--f);color:var(--navy)}.ad2 ul{margin:4px 0 0;padding-left:20px;line-height:1.5}
.tk{border-radius:22px;background:var(--navy);color:#fff;padding:20px 22px;margin-top:10px}.tk .who{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:800;color:#f2c58a}
.tk .q{font:700 clamp(23px,3.4vw,33px)/1.3 var(--serif);margin:14px 0 16px;text-wrap:balance}
.tk .bar{height:10px;border-radius:9px;background:#ffffff2b;overflow:hidden}.tk .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e2b071,#ffd9a0)}
.tk .clk{font:900 30px var(--f);font-variant-numeric:tabular-nums}.tk .tip2{background:#ffffff1c;border-radius:14px;padding:10px 14px;margin-top:12px}
.tk .rec{display:inline-flex;align-items:center;gap:7px}.tk .rec::before{content:"";width:11px;height:11px;border-radius:50%;background:#ff6b5a}
.tk .btn.ghost{background:#ffffff24;color:#fff}.tk .btn.ghost:hover{background:#ffffff3a}
.obs{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.rv{display:grid;grid-template-columns:1fr auto;gap:6px 14px;align-items:center;border-bottom:1px solid var(--line);padding:10px 0}.rv audio{grid-column:1/-1;width:100%;height:40px}.rv span{font-weight:800;color:var(--mut);font-variant-numeric:tabular-nums}
.chk{display:flex;gap:10px;align-items:flex-start;padding:7px 0;cursor:pointer}.chk input{width:22px;height:22px;flex:none;margin:2px 0 0;accent-color:#21915b}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}.duo>div{border:2px solid var(--line);border-radius:18px;padding:14px;background:#fff}
.duo button{display:block;width:100%;text-align:left;margin-top:8px;border:2px solid var(--line);border-radius:12px;background:#fff;padding:10px 12px;font:700 15.5px/1.35 var(--f);color:var(--ink);cursor:pointer}
.duo button small{display:block;color:var(--mut);font-weight:700}.duo button[aria-pressed=true]{border-color:#2fa56c;background:#e7f6ee}
@media(max-width:640px){.ad2,.duo{grid-template-columns:1fr}}
</style>`);
const vis = (b) => b.isConnected && !document.getElementById("stage").hidden;

/* ---------- Gesprächssimulator ---------- */
EX.talk = (body, o) => {
  const b = body.appendChild(document.createElement("div")), M = o.items;
  const canRec = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const S = Object.assign({ mode: "solo", prep: "0", rec: "off" }, LW.load("aca-tr-ji-set", {})); if (!canRec) S.rec = "off";
  let stream = null, tick = 0;
  const off = () => { clearInterval(tick); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; LW.mic = false; };
  const every = (fn) => { clearInterval(tick); tick = setInterval(() => { if (!vis(b)) return off(); fn(); }, 250); };
  const G = { mode: [["solo", "🙋 Allein"], ["pair", "👥 Zu zweit"]], prep: [["0", "Sofort los"], ["5", "5 Minuten"], ["15", "15 Minuten"]], rec: [["off", "Ohne Aufnahme"], ["on", "🎙️ Mit Aufnahme"]] };
  function setup(msg) {
    const g = (k, t) => `<label class="lab">${t}</label><div class="chips" data-k="${k}">${G[k].map(([v, n]) => `<button class="chip" type="button" data-v="${v}" aria-pressed="${S[k] === v}">${n}</button>`).join("")}</div>`;
    b.innerHTML = `<p style="margin-top:0">Wie in der Prüfung: Du stellst dich vor und beantwortest danach fünf Fragen der Firma. Sprich laut und in ganzen Sätzen.</p>${g("mode", "Wie übst du?")}${g("prep", "Vorbereitungszeit")}${canRec ? g("rec", "Aufnahme") + '<p class="small muted" style="margin:6px 0 0">Die Aufnahme bleibt auf diesem Gerät und verschwindet, sobald du die Seite verlässt.</p>' : ""}${msg ? `<div class="warn">${msg}</div>` : ""}<div class="row" style="margin-top:16px"><button class="btn gold" type="button" id="tkGo">Gespräch starten</button></div>`;
    b.querySelectorAll("[data-k]").forEach((r) => { r.onclick = (e) => { const c = e.target.closest(".chip"); if (!c) return; S[r.dataset.k] = c.dataset.v; LW.save("aca-tr-ji-set", S); LW.sfx.tap(); r.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === c)); }; });
    b.querySelector("#tkGo").onclick = async () => {
      if (S.rec === "on") try { LW.mic = true; try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch (e) {} stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (e) { off(); S.rec = "off"; return setup("Das Mikrofon ist auf diesem Gerät nicht freigegeben. Du kannst ohne Aufnahme üben."); }
      +S.prep ? prep(+S.prep * 60) : run(); };
  }
  let notes = "";
  const mine = () => { const L = LW.load("aca-tr-ji-saetze", []); return L.length ? `<details class="help" open><summary>Deine Sätze aus der Toolbox</summary><ul lang="en" style="margin:8px 0 0">${L.map((x) => "<li>" + esc(x) + "</li>").join("")}</ul></details>` : ""; };
  function prep(sec) { const t0 = Date.now();
    b.innerHTML = `<div class="tk"><div class="who"><span>Vorbereitung</span><span class="clk">${mmss(sec)}</span></div><div class="bar"><i></i></div></div><label class="lab" for="tkN">Deine Stichworte (keine ganzen Sätze)</label><textarea id="tkN" lang="en" placeholder="who I am – what I can do – why this company – why me"></textarea>${mine()}<div class="row" style="margin-top:12px"><button class="btn gold" type="button" id="tkR">Ich bin bereit</button></div>`;
    const go = () => { notes = b.querySelector("#tkN").value.trim(); run(); };
    every(() => { const s = (Date.now() - t0) / 1000; b.querySelector(".clk").textContent = mmss(Math.max(0, sec - s)); b.querySelector(".bar i").style.width = Math.min(100, s / sec * 100) + "%"; if (s >= sec) { LW.sfx.bell(); go(); } });
    b.querySelector("#tkR").onclick = go; }
  function run() {
    const firm = M.firm || "the company", ask = LW.shuffle(M.ask || []).slice(0, 2), c = LW.shuffle(COMMON.slice(0, -1)).slice(0, 4 - ask.length);
    const Q = [["Welcome! Please introduce yourself and tell us why you are applying for this job.", 120, TIPS.first]].concat(LW.shuffle(ask.concat(c)).map((q) => [q, 60, tipFor(q)]), [["Do you have any questions for us?", 30, TIPS.q]]);
    const A = []; let n = 0; const pair = S.mode === "pair";
    (function next() {
      if (n >= Q.length) return review(Q, A);
      const [q, sec, tip] = Q[n], t0 = Date.now(), a = { s: 0, obs: {} }; let mr = null, parts = [];
      b.innerHTML = `<div class="tk"><div class="who"><span>🧑‍💼 ${esc(firm)} · ${n + 1} / ${Q.length}</span><span class="row">${stream ? '<span class="rec">Aufnahme</span>' : ""}<span class="clk">0:00</span></span></div>
        ${pair ? '<p style="margin:12px 0 -4px;opacity:.85">Lies die Frage vor. Die andere Person sieht den Bildschirm nicht.</p>' : ""}<p class="q" lang="en">${esc(q)}</p><div class="bar"><i></i></div><p class="small" style="margin:6px 0 0;opacity:.85">Ziel: etwa ${sec === 30 ? "30 Sekunden" : sec / 60 + (sec === 60 ? " Minute" : " Minuten")}</p>
        ${pair ? `<p class="small" style="margin:10px 0 0">Rückfrage, wenn die Antwort zu kurz ist: <b lang="en">${esc(LW.pick(FOLLOW))}</b></p><div class="obs">${["Frage beantwortet", "Beispiel genannt", "Blickkontakt"].map((x, i) => `<button class="chip" type="button" data-o="${i}" aria-pressed="false">${x}</button>`).join("")}</div>` : '<div class="tip2" hidden></div>'}
        <div class="row" style="margin-top:16px"><button class="btn gold" type="button" id="tkN2">${n + 1 < Q.length ? "Nächste Frage" : "Gespräch beenden"}</button>${pair ? "" : '<button class="btn ghost" type="button" id="tkT">💡 Tipp</button>'}<button class="btn ghost" type="button" id="tkS">Überspringen</button></div></div>${notes ? `<details class="help"><summary>Deine Stichworte</summary><p style="white-space:pre-line" lang="en">${esc(notes)}</p></details>` : ""}${pair ? "" : mine()}`;
      if (stream) try { mr = new MediaRecorder(stream); mr.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; mr.start(); } catch (e) { mr = null; }
      every(() => { a.s = (Date.now() - t0) / 1000; b.querySelector(".clk").textContent = mmss(a.s); b.querySelector(".bar i").style.width = Math.min(100, a.s / sec * 100) + "%"; });
      const leave = async (skip) => { clearInterval(tick); a.s = (Date.now() - t0) / 1000; a.skip = skip || a.s < 10; a.kurz = !skip && a.s < 10;
        if (mr && mr.state !== "inactive") { await new Promise((r) => { mr.onstop = r; mr.stop(); setTimeout(r, 1500); }); if (!skip && parts.length) a.url = URL.createObjectURL(new Blob(parts, { type: mr.mimeType || parts[0].type })); }
        A.push(a); n++; if (!stream) LW.sfx.pop(); next(); };
      b.querySelector("#tkN2").onclick = (e) => { e.target.disabled = true; leave(false); }; b.querySelector("#tkS").onclick = (e) => { e.target.disabled = true; leave(true); };
      const T = b.querySelector("#tkT"); if (T) T.onclick = () => { const x = b.querySelector(".tip2"); x.textContent = tip; x.hidden = !x.hidden; };
      const O = b.querySelector(".obs"); if (O) O.onclick = (e) => { const x = e.target.closest(".chip"); if (!x) return; const on = x.getAttribute("aria-pressed") !== "true"; x.setAttribute("aria-pressed", on); a.obs[x.dataset.o] = on; };
    })();
  }
  function review(Q, A) { const pair = S.mode === "pair"; off(); const ok = A.filter((a) => !a.skip).length, tot = A.reduce((s, a) => s + (a.skip ? 0 : a.s), 0), O = [0, 1, 2].map((i) => A.filter((a) => a.obs[i]).length);
    b.innerHTML = `<div class="${ok / Q.length >= .7 ? "ok" : "tip"}"><b>${ok} von ${Q.length} Fragen beantwortet, ${mmss(tot)} Minuten gesprochen.</b> ${tot >= 300 ? "Das reicht für die Prüfung (5–7 Minuten)." : "In der Prüfung sollst du 5–7 Minuten sprechen. Baue mehr Beispiele ein."}</div>
      ${pair ? `<p><b>Beobachtung:</b> ${O[0]}× Frage beantwortet, ${O[1]}× Beispiel genannt, ${O[2]}× Blickkontakt.</p>` : ""}
      <h3>Deine Antworten</h3>${Q.map((q, i) => `<div class="rv"><b lang="en">${esc(q[0])}</b><span>${A[i].kurz ? "zu kurz" : A[i].skip ? "übersprungen" : mmss(A[i].s)}</span>${A[i].url ? `<audio controls src="${A[i].url}"></audio>` : ""}</div>`).join("")}
      <h3 style="margin-top:18px">Selbstcheck</h3><p class="muted" style="margin:0">Hake ehrlich ab. Was offen bleibt, ist dein Ziel für die nächste Runde.</p>${SELF.map((x) => `<label class="chk"><input type="checkbox"><span>${x}</span></label>`).join("")}
      <div class="row" style="margin-top:14px"><button class="btn gold" type="button" id="tkA">Noch einmal</button></div>`;
    b.querySelector("#tkA").onclick = o.again; LW.sfx.good(); o.end(ok, Q.length); }
  setup();
};

/* ---------- Partnerdiskussion (Prüfungsteil II) ---------- */
const SAY = ["Money is the most important thing when you choose a job.", "You should turn your hobby into your job.", "A good boss is more important than a good salary.", "Everyone should work abroad for at least one year.", "A four-day week would make people work better.", "Hard work is more important than talent.", "University is a better start than an apprenticeship.", "Artificial intelligence will create more jobs than it destroys.", "You should never stay in the same company for your whole life.", "People who love their job never have to work a day in their life.", "Tattoos and unusual clothes should not matter in a job interview.", "Failure is the best teacher."];
const RM = { "Meinung sagen": ["As far as I'm concerned, …", "To my mind, …", "I am of the opinion that …"], "Nachfragen": ["What is your view on this?", "What would you say?", "Could you give me an example, please?", "Do you mean that …?"], "Zustimmen": ["You have a point there.", "That's a very good point.", "You're absolutely right."], "Widersprechen": ["That's an interesting point, but …", "I'm sorry, but I disagree.", "That's not the point."], "Gespräch lenken": ["I'd like to bring up another point.", "Getting back to what we said earlier, …", "There is something else I'd like to say."] };
EX.duo = (body, o) => {
  const b = body.appendChild(document.createElement("div")); let L = LW.shuffle(SAY), k = 0, tick = 0;
  const deal = () => { const P = [[], []]; Object.keys(RM).forEach((c) => { const s = LW.shuffle(RM[c]); P[0].push([c, s[0]]); P[1].push([c, s[1]]); }); return P; };
  function draw() { clearInterval(tick); const P = deal(), used = new Set(); let t0 = 0, s = 0;
    b.innerHTML = `<p style="margin-top:0">Erklärt zuerst, was die Aussage bedeutet. Sagt dann eure Meinung und geht aufeinander ein. Tippt ein Redemittel an, sobald ihr es benutzt habt.</p><div class="tk"><div class="who"><span>Partner discussion</span><span class="clk">0:00</span></div><p class="q" lang="en">“${esc(L[k % L.length])}”</p><div class="bar"><i></i></div><p class="small" style="margin:6px 0 0;opacity:.85">Ziel: etwa 5 Minuten</p><div class="row" style="margin-top:14px"><button class="btn gold" type="button" id="duS">Diskussion starten</button><button class="btn ghost" type="button" id="duN">Andere Aussage</button></div></div>
      <div class="duo">${P.map((x, i) => `<div><h3>Person ${"AB"[i]}</h3>${x.map(([c, t], j) => `<button type="button" data-i="${i}${j}" aria-pressed="false"><small>${c}</small><span lang="en">${esc(t)}</span></button>`).join("")}</div>`).join("")}</div><div class="res" role="status"></div>`;
    const all = P[0].length + P[1].length, S = b.querySelector("#duS"), N = b.querySelector("#duN"), R = b.querySelector(".res");
    b.querySelector(".duo").onclick = (e) => { const x = e.target.closest("button"); if (!x) return; if (!t0) { R.innerHTML = '<div class="tip">Startet zuerst die Diskussion.</div>'; return; } const i = x.dataset.i; used.has(i) ? used.delete(i) : used.add(i); x.setAttribute("aria-pressed", used.has(i)); LW.sfx.tap(); };
    N.onclick = () => { k++; LW.sfx.pop(); draw(); };
    S.onclick = () => { if (!t0) { t0 = Date.now(); R.innerHTML = ""; S.textContent = "Diskussion beenden"; N.hidden = true; LW.sfx.pop(); let rung = 0;
        tick = setInterval(() => { if (!vis(b)) return clearInterval(tick); s = (Date.now() - t0) / 1000; b.querySelector(".clk").textContent = mmss(s); b.querySelector(".bar i").style.width = Math.min(100, s / 3) + "%"; if (s >= 300 && !rung) { rung = 1; LW.sfx.bell(); } }, 250); return; }
      clearInterval(tick); S.textContent = "Neue Runde"; S.onclick = () => { k++; draw(); }; const long = s >= 180, n = used.size, good = long && n / all >= .7;
      R.innerHTML = `<div class="${good ? "ok" : "tip"}"><b>${mmss(s)} Minuten, ${n} von ${all} Redemitteln benutzt.</b> ${good ? "Stark, so kann die Prüfung kommen." : long ? "Versucht beim nächsten Mal, mehr Redemittel unterzubringen." : "Redet beim nächsten Mal länger: Fragt nach und gebt Beispiele."}</div>`; LW.sfx.good(); o.end(good ? n : 0, all); }; }
  draw();
};

const PH = { "Sich vorstellen": ["Thank you for inviting me.", "I am in my final year at a technical college.", "I am applying for this job because …"], "Stärken belegen": ["My greatest strength is …", "This strength has helped me in many situations, for example …", "I have always been good at …", "During my internship, I learned how to …"], "Schwächen": ["I am sometimes a little impatient.", "I am working on it, though.", "I have learned to …"], "Zukunft": ["In three years, I see myself as …", "I would like to develop my skills in …", "I am always ready to take on new challenges."], "Was dich besonders macht": ["What I can offer you is …", "I am able to work under pressure.", "This is exactly what your advertisement asks for."], "Zeit gewinnen": ["That's a good question. Let me think about it for a moment.", "Could you repeat the question, please?", "Do you mean …?"] };
const TOOL = `<h3>🧭 Dein Weg durch das Gespräch</h3><ol><li><b>Begrüßung:</b> Blickkontakt, lächeln, bedanken.</li><li><b>Selbstvorstellung:</b> <i lang="en">Who I am – what I can do – why this company – why me.</i></li><li><b>Fragen:</b> Erst die Antwort in einem Satz, dann ein Beispiel.</li><li><b>Schluss:</b> Eine eigene Frage stellen und sich verabschieden.</li></ol>
<h3>⭐ STAR: So wird aus einer Behauptung ein Beleg</h3><div class="gl"><div><b>Situation</b><br><i lang="en">Last year, our school organised a charity run.</i></div><div><b>Task</b><br><i lang="en">I had to find twenty volunteers.</i></div><div><b>Action</b><br><i lang="en">I spoke to every class and made a clear plan.</i></div><div><b>Result</b><br><i lang="en">We had 34 helpers and raised 1,800 euros.</i></div></div>
<h3 style="margin-top:16px">🪑 Körpersprache</h3><p>Aufrecht und zugewandt sitzen, ruhig atmen, Hände sichtbar auf dem Tisch, beim Sprechen und Zuhören die Person ansehen.</p>`;
const RULE = "This is NOT a text analysis. Ignore the house rules about analyses. First person is required. The company and job are invented. Never criticise the student's real life or career wishes. ";
const own = (m) => m.own, adTxt = (m) => `JOB ADVERTISEMENT: ${m.title} at ${m.firm}, ${m.place}\nAbout us: ${m.about}\nTasks: ${m.tasks.join("; ")}\nWe are looking for: ${m.want.join("; ")}\nWe offer: ${m.offer}`;
const li = (a) => "<ul>" + a.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
TRAINER({ key: "ji", icon: "🤝", name: "Job Interview", em: "Trainer", section: "abi", lede: "Such dir eine Stelle aus und bereite dich auf das Gespräch vor: Anzeige verstehen, sich vorstellen, Fragen spontan beantworten. Zum Schluss diskutiert ihr zu zweit.",
  pick: "Tippe die Sätze an, die du benutzen möchtest. Im Interview simulator siehst du sie dann wieder.",
  pickTitle: "Choose a job", other: "Andere Stelle", items: J, cats: [{ id: "design", icon: "🎨", name: "Gestaltung" }, { id: "tech", icon: "⚙️", name: "Technik" }, { id: "any", icon: "🌍", name: "Für alle" }],
  catFor: (k) => /^gg/i.test(k) ? "design" : /^gi/i.test(k) ? "tech" : "",
  own: { head: "Eigene Stellenanzeige einfügen", text: true, name: "Your job" },
  frame: (m) => `<div class="paper" lang="en"><div class="adhead"><div><h3>${esc(m.title)}</h3><span class="co">${esc(m.firm)} · ${esc(m.place)}</span></div></div><p>${esc(m.about)}</p><div class="ad2"><div><b>Your tasks</b>${li(m.tasks)}</div><div><b>What we are looking for</b>${li(m.want)}</div></div><p><b>We offer</b> ${esc(m.offer)}.</p></div><div class="cap">Firma und Stelle sind erfunden.</div>`,
  context: adTxt,
  stations: [
    { id: "tools", own: true, icon: "🧰", t: "Toolbox", s: "Ablauf, STAR und Sätze fürs Gespräch", tint: "#e6efff", kind: "tools", html: TOOL, phrases: PH },
    { id: "crack", icon: "🔍", t: "Crack the ad", s: "Welches Beispiel belegt welche Anforderung?", tint: "#fff2c9", kind: "match", intro: "Die Firma sucht jemanden mit diesen Eigenschaften. Welcher Satz beweist welche Eigenschaft?", items: (m) => m.match },
    { id: "skip", own: true, icon: "🚦", t: "Say it or skip it?", s: "Gute und riskante Antworten erkennen", tint: "#ffe3e0", kind: "sort", intro: "Würdest du das im Gespräch sagen?", keys: [["s", "👍 say it"], ["w", "🚫 skip it"]], items: [
      ["My greatest strength is reliability. In two years of my weekend job, I have never been late.", "s", "Stärke plus Beleg."], ["I'm a perfectionist. That's my only weakness.", "w", "Klingt auswendig gelernt und weicht der Frage aus."], ["I used to be nervous when I had to speak in public, so I joined the drama club.", "s", "Echte Schwäche, und du tust etwas dagegen."], ["Honestly, I just need the money.", "w", "Vielleicht ehrlich, sagt der Firma aber nichts über dich."],
      ["I read that you want to stop using plastic packaging. I'd love to be part of that.", "s", "Zeigt, dass du dich über die Firma informiert hast."], ["My last boss had no idea what he was doing.", "w", "Schlecht über andere zu reden, fällt auf dich zurück."], ["I haven't worked with this program yet, but I learned a similar one within a month.", "s", "Ehrlich, und du zeigst, dass du schnell lernst."], ["In five years, I'd like to have your job.", "w", "Soll witzig sein, wirkt aber leicht überheblich."],
      ["Could you tell me what a typical first week looks like?", "s", "Eigene Fragen zeigen Interesse."], ["No, I don't have any questions.", "w", "Verpasste Chance. Bereite mindestens eine Frage vor."]] },
    { id: "intro", own: true, icon: "🧱", t: "Your introduction", s: "Selbstvorstellung in die richtige Reihenfolge bringen", tint: "#e0f4f7", kind: "order", intro: "Baue eine gelungene Selbstvorstellung: begrüßen, Person, Interesse, Erfahrung, Bezug zur Firma, Abschluss.", items: ["Good morning, and thank you very much for inviting me.", "My name is Robin Winter. I am 18 years old and in my final year at a technical college.", "I have always enjoyed making things, so I chose a course with a lot of practical work.", "During a three-week internship last spring, I was allowed to work on a real project from start to finish.", "That is why your advertisement caught my eye: you give trainees their own projects, too.", "I would be happy to tell you more, so please feel free to ask."] },
    { id: "words", own: true, icon: "🔗", t: "Little words", s: "Die richtige Präposition", tint: "#dff5e8", kind: "gap", intro: "Kleine Wörter, große Wirkung. Wähle die richtige Präposition. Einige bleiben übrig.", items: ["I would like to apply {for} the position of a trainee.", "I am very interested {in} renewable energy.", "I am good {at} explaining difficult things.", "I am familiar {with} the most important programs.", "In my internship, I was responsible {for} the weekly report.", "I have learned to work {under} pressure.", "I am still working {on} my time management.", "I am looking forward {to} hearing from you."], bank: ["by", "from", "over"] },
    { id: "talk", own: true, big: 1, icon: "🎤", t: "Interview simulator", s: "Sechs Fragen, Uhr und Selbstcheck", tint: "#ffe9d1", kind: "talk", items: (m) => m },
    { id: "duo", own: true, big: 1, icon: "👥", t: "Partner discussion", s: "Zu zweit über eine Aussage sprechen", tint: "#ece4ff", kind: "duo", items: [] },
    { id: "answer", own: true, icon: "🤖", t: "Answer check", s: "Eine Antwort mit KI-Rückmeldung verbessern", tint: "#e6efff", kind: "write", w: () => ({ minWords: 60, pronounCheck: false, task: "“<b>Why should we hire you?</b>” Schreib deine Antwort so auf, wie du sie sagen würdest.", checklist: ["Bezug auf eine Anforderung aus der Anzeige", "Ein konkretes Beispiel", "Klingt gesprochen, nicht vorgelesen"], phrases: PH["Stärken belegen"].concat(PH["Was dich besonders macht"]), placeholder: "I think I would be a good choice because …", role: RULE + "The student prepares a SPOKEN answer to the interview question 'Why should we hire you?'. Judge it as spoken English: contractions are fine, short sentences are good. Suggest wording that is easy to say.", criteria: ["Refers to a requirement in the advertisement", "Strength supported by a concrete example", "Convincing and polite tone, neither boastful nor too modest", "Easy to say out loud", "Language: vocabulary and accuracy"] }) },
    { id: "letter", own: true, big: 1, icon: "✉️", t: "Cover letter (extra)", s: "Bewerbungsschreiben mit Notenpunkten", tint: "#fff2c9", kind: "write", w: () => ({ minWords: 160, grade: true, pronounCheck: false, task: "Write a <b>letter of application</b> for this job.", hint: "<ol><li>Anrede und Grund des Schreibens.</li><li>Warum diese Firma?</li><li>Was bringst du mit? Zwei Anforderungen, zwei Belege.</li><li>Höflicher Schluss mit Wunsch nach einem Gespräch.</li></ol>", checklist: ["Dear Ms/Mr … oder Dear Sir or Madam", "Stelle genannt", "Bezug auf Firma und Anzeige", "Stärken mit Belegen", "Formeller Stil ohne Kurzformen", "Yours sincerely / Yours faithfully"], phrases: ["Dear Sir or Madam,", "I am writing to apply for the position of …", "I was particularly interested to read that …", "As you can see from my CV, …", "I would welcome the opportunity to discuss my application in person.", "Yours faithfully,"], placeholder: "Dear Sir or Madam,", role: RULE + "You assess a formal LETTER OF APPLICATION in British English. Addresses and date are not required.", criteria: ["Purpose and position are clear", "Interest in this particular company", "Requirements matched with evidence", "Formal structure, salutation and closing", "Formal register without contractions", "Language: vocabulary and accuracy"] }) },
  ],
  words: [
    { id: "app", icon: "📄", name: "Bewerbung", items: [["application", "Bewerbung"], ["to apply for", "sich bewerben um"], ["applicant", "Bewerber/in"], ["CV / resume", "Lebenslauf"], ["cover letter", "Anschreiben"], ["reference", "Arbeitszeugnis, Referenz"], ["job description", "Stellenbeschreibung"], ["apprenticeship", "Ausbildung"], ["internship", "Praktikum"], ["work experience", "Berufserfahrung"]] },
    { id: "me", icon: "💪", name: "Das bin ich", items: [["reliable", "verlässlich"], ["determined", "entschlossen"], ["diligent", "fleißig"], ["resilient", "belastbar"], ["committed", "engagiert"], ["ambitious", "ehrgeizig"], ["patient", "geduldig"], ["attention to detail", "Genauigkeit"], ["interpersonal skills", "soziale Kompetenz"], ["leadership qualities", "Führungsqualitäten"]] },
    { id: "work", icon: "🏢", name: "Arbeitswelt", items: [["company", "Unternehmen"], ["department", "Abteilung"], ["industry / sector", "Branche"], ["employer / employee", "Arbeitgeber/in / Arbeitnehmer/in"], ["salary", "Gehalt"], ["working conditions", "Arbeitsbedingungen"], ["job security", "sicherer Arbeitsplatz"], ["to hire", "einstellen"], ["to relocate", "für den Beruf umziehen"], ["responsibility", "Verantwortung"]] },
  ],
  helpSub: "Üben für die mündliche Prüfung", help: [["Stelle wählen", "Acht Anzeigen aus Gestaltung und Technik oder eine eigene."], ["Vorbereiten", "Anzeige knacken, Vorstellung bauen, Antworten prüfen."], ["Sprechen", "Im Simulator allein oder zu zweit, auf Wunsch mit Aufnahme."], ["Diskutieren", "Zu zweit über eine Aussage zur Arbeitswelt sprechen."]],
});
}
