/* Lerngalaxie Academy – Baukasten für Trainer (Werbung, Gemälde, Art & Design, Diagramme, Technik, Summary)
   Jede Seite ruft TRAINER({...}) mit ihren Daten auf (daten.js im jeweiligen Ordner):
     key      Kürzel für Speicher und Lumina („aca-tr-<key>-done“, Entwürfe „aca-draft-<key>-…“, a:<key> / b:<key>)
     items    Material [{id, cat, title, sub, …}], cats [{id, icon, name}], card(m) Vorschaubild (oder leer), frame(m) große Ansicht
     context  Text für die KI · own: {img|text|topic} = eigenes Material
     stations [{id, icon, t, s, tint, kind, when?, …}]  kind: tools · quiz · sort · match · gap · order · hot · mark · short · write · html
   Alle Übungen werden erst nach „Prüfen“ aufgelöst. Lumina gibt es ab 70 %, beim Schreiben für ernsthafte Versuche (ACA.weak). */
window.TRAINER = function (cfg) {
  "use strict";
  if (!document.getElementById("app")) return; /* daten.js wird auch vom Abi-Simulator geladen (nur Diagramme) */
  const $ = (id) => document.getElementById(id), esc = ACA.esc, K = cfg.key, sess = "aca-tr-" + K;
  const app = $("app"), lg = /[?&]lg\b/.test(location.search), base = window.__DEMO_MODE__ ? "/demo" : "";
  const backTo = lg ? base + "/#englisch" : base + "/academy/#" + (cfg.section || "abi"), backName = lg ? "Mr. Jaeger's Lerngalaxie" : "Lerngalaxie Academy";
  app.innerHTML = `<div class="top"><div class="topl"><button class="back" id="backPick" type="button" hidden>← ${esc(cfg.other)}</button><a class="back" id="backAca" href="${backTo}">← ${backName}</a></div><span class="pill" id="left"></span></div>
  <h1>${cfg.icon} ${esc(cfg.name)} <em>${esc(cfg.em || "Trainer")}</em></h1><p class="lede">${cfg.lede}</p>
  <section class="box" id="pickBox"><h2>1 · ${esc(cfg.pickTitle)}</h2><div class="chips" id="cats"></div><div id="picks"></div><input type="file" id="file" accept="image/*" hidden><div id="pickMsg" role="status"></div></section>
  <section id="main" hidden><div class="frame" id="frame"></div>
    <div class="row" style="margin:10px 0 0;justify-content:flex-end"><button class="btn ghost" id="pin" type="button" style="padding:8px 14px">📌 Beim Arbeiten anheften</button></div>
    <div class="box"><h2>2 · Training stations</h2><div class="grid2" id="stations"></div></div><section class="box" id="stage" hidden></section></section>`;
  const paintLeft = () => { $("left").textContent = "🤖 Heute noch " + ACA.left("feedback") + " Rückmeldungen"; }; paintLeft(); setInterval(paintLeft, 4000);

  /* ---------- Auswahl ---------- */
  let M = null, last = null, FILTER = "all"; const ss = { get: (k) => { try { return sessionStorage.getItem(sess + k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(sess + k) : sessionStorage.setItem(sess + k, v); } catch (e) {} } };
  const cats = cfg.cats || []; const kl = (() => { try { return localStorage.getItem("aca-klasse") || ""; } catch (e) { return ""; } })();
  FILTER = ss.get("-cat") || (cfg.catFor ? cfg.catFor(kl) : "") || "all"; if (FILTER !== "all" && !cats.some((c) => c.id === FILTER)) FILTER = "all";
  const card = (m) => { const im = cfg.card && cfg.card(m); return `<button class="pick${im ? "" : " t"}" type="button" data-id="${m.id}">${im ? `<span class="im" aria-hidden="true">${im}</span>` : ""}<b>${esc(m.title)}</b><span class="s">${esc(m.sub || "")}</span></button>`; };
  function drawPicks() {
    $("cats").hidden = cats.length < 2;
    $("cats").innerHTML = [["all", "Alle"]].concat(cats.map((c) => [c.id, c.icon + " " + c.name])).map(([id, n]) => `<button class="chip" type="button" data-cat="${id}" aria-pressed="${FILTER === id}">${esc(n)}</button>`).join("");
    $("picks").innerHTML = (cats.length ? cats : [{ id: "", name: "" }]).filter((c) => FILTER === "all" || c.id === FILTER).map((c) => `${c.name ? `<div class="cathead">${c.icon} ${esc(c.name)}</div>` : '<div style="height:8px"></div>'}<div class="picks">${cfg.items.filter((m) => !c.id || m.cat === c.id).map(card).join("")}</div>`).join("") + own(); }
  function own() { const o = cfg.own; if (!o) return "";
    if (o.img) return `<div class="cathead">📷 ${esc(o.head)}</div><div class="picks"><button class="pick upload" type="button" id="up"><span><big>📷</big><b>${esc(o.img)}</b><span class="s">Foto aus Buch oder Arbeitsblatt</span></span></button></div>`;
    if (o.text) return `<details class="help" style="margin-top:20px"><summary>📋 ${esc(o.head)}</summary><label class="lab" for="ownT">Titel und Quelle</label><input type="text" id="ownT" maxlength="200"><label class="lab" for="ownX">Text</label><textarea id="ownX" style="min-height:200px" placeholder="Text hier einfügen (Absätze mit Leerzeile trennen)"></textarea><div class="row" style="margin-top:12px"><button class="btn" id="useOwn" type="button">Übernehmen</button></div></details>`;
    return `<details class="help" style="margin-top:20px"><summary>✏️ ${esc(o.head)}</summary><label class="lab" for="ownT">${esc(o.topic)}</label><input type="text" id="ownT" maxlength="120" placeholder="${esc(o.ph || "")}"><div class="row" style="margin-top:12px"><button class="btn" id="useOwn" type="button">Übernehmen</button></div></details>`; }
  drawPicks();
  $("cats").onclick = (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; FILTER = b.dataset.cat; ss.set("-cat", FILTER); LW.sfx.tap(); drawPicks(); };
  $("picks").onclick = (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.id === "up") return $("file").click();
    if (b.id === "useOwn") { const t = $("ownT").value.trim(), x = $("ownX") ? $("ownX").value.replace(/\r/g, "").trim() : "";
      if (cfg.own.text ? ACA.words(x) < 60 : t.length < 3) { $("pickMsg").innerHTML = `<div class="warn">${cfg.own.text ? "Füge bitte einen Text mit mindestens 60 Wörtern ein." : "Trag bitte zuerst dein Thema ein."}</div>`; return; }
      $("pickMsg").innerHTML = ""; LW.sfx.pop(); return start({ id: "own-" + LWTask.id(t + x), title: t || "Your text", text: x ? x.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : null, own: true }); }
    const m = cfg.items.find((y) => y.id === b.dataset.id); if (m) { LW.sfx.pop(); start(m); } };
  $("file").onchange = async () => { const f = $("file").files[0]; if (!f) return;
    try { const img = await LW.shrink(f, 1500); $("pickMsg").innerHTML = ""; start({ id: "own-" + LWTask.id(img), title: cfg.own.name, img, own: true }); } catch (e) { $("pickMsg").innerHTML = '<div class="err">⚠️ ' + esc(e.message) + "</div>"; } $("file").value = ""; };
  const st8 = "aca_tr_" + K, inM = () => !!(history.state && history.state[st8]);
  function start(m) { M = last = m; ss.set("", m.own ? JSON.stringify(m) : m.id); if (!inM()) try { history.pushState({ [st8]: 1 }, ""); } catch (e) {}
    $("pickBox").hidden = true; $("main").hidden = false; $("stage").hidden = true; $("backPick").hidden = false; $("backAca").textContent = "🏠 " + backName;
    $("frame").innerHTML = m.own && m.img ? `<div class="im"><img src="${m.img}" alt="Dein Material"></div>` : m.own ? textFrame(m) : cfg.frame(m); drawStations(); scrollTo({ top: 0 }); }
  const textFrame = (m) => m.text ? TRAINER.paper(m) : `<div class="cap" style="font-size:20px;padding:10px"><b>${esc(m.title)}</b></div>`;
  function picker() { $("main").hidden = true; $("pickBox").hidden = false; $("stage").hidden = true; M = null; $("backPick").hidden = true; $("backAca").textContent = "← " + backName; ss.set("", null); scrollTo({ top: 0 }); }
  $("backPick").onclick = () => { LW.sfx.pop(); if (inM()) history.back(); else picker(); };
  addEventListener("popstate", () => { if (inM()) { if (!M && last) start(last); } else if (M) picker(); });
  $("pin").onclick = () => { const on = $("frame").classList.toggle("pin"); $("pin").textContent = on ? "📌 Lösen" : "📌 Beim Arbeiten anheften"; };

  /* ---------- Stationen ---------- */
  const DONE = LW.load(sess + "-done", {}), dk = (id) => M.id + ":" + id;
  const list = () => cfg.stations.filter((s) => M.own ? s.own : !s.when || s.when(M));
  function drawStations() { $("stations").innerHTML = list().map((s) => `<button class="station" type="button" data-id="${s.id}" style="--t:${s.tint}">${DONE[dk(s.id)] ? '<span class="done">✔ geschafft</span>' : ""}<big>${s.icon}</big><b>${s.t}</b><span>${s.s}</span></button>`).join(""); }
  $("stations").onclick = (e) => { const b = e.target.closest(".station"); if (b) { LW.sfx.pop(); open(list().find((x) => x.id === b.dataset.id)); } };
  function done(s) { DONE[dk(s.id)] = 1; LW.save(sess + "-done", DONE); drawStations(); if (window.LWTask && s.kind !== "tools" && !ACA.weak) LWTask((s.big ? "a:" : "b:") + K, s.id + "/" + M.id); }
  const val = (v) => typeof v === "function" ? v(M) : v;
  function open(s) { const st = $("stage"); st.hidden = false;
    st.innerHTML = `<div class="row" style="justify-content:space-between"><h2 style="margin:0">${s.icon} ${s.t}</h2><button class="btn ghost" id="closeSt" type="button" style="padding:8px 14px">✕ schließen</button></div><div id="stBody" style="margin-top:10px"></div>`;
    $("closeSt").onclick = () => { st.hidden = true; $("stations").scrollIntoView({ behavior: "smooth" }); };
    if (s.kind === "tools") tools($("stBody"), s); else if (s.kind === "write") write($("stBody"), s);
    else EX[s.kind]($("stBody"), { intro: val(s.intro), items: val(s.items), keys: val(s.keys), im: s.kind === "hot" ? val(s.im) : "", bank: val(s.bank), want: s.want, legend: s.legend, again: () => open(s),
      end: (ok, n) => { ACA.weak = ok / n < .7; if (!ACA.weak) done(s); ACA.weak = false; } });
    st.scrollIntoView({ behavior: "smooth", block: "start" }); }
  /* cfg.pick: Sätze merken statt kopieren (mündliche Trainer). Gemerkt unter „aca-tr-<key>-saetze“ */
  function tools(body, s) { const P = val(s.phrases) || {};
    if (cfg.pick) { const key = sess + "-saetze", sel = new Set(LW.load(key, []));
      body.innerHTML = val(s.html) + "<h3 style='margin-top:18px'>💬 Sätze für dein Gespräch</h3><p class='small muted' style='margin:0'>" + cfg.pick + "</p>" + Object.keys(P).map((k) => `<p class="small muted" style="margin:12px 0 0">${esc(k)}</p><div class="phrases" lang="en" data-pick>${P[k].map((p) => `<button type="button" aria-pressed="${sel.has(p)}">${esc(p)}</button>`).join("")}</div>`).join("");
      body.querySelectorAll(".phrases button").forEach((b) => b.onclick = () => { const t = b.textContent, on = !sel.has(t); on ? sel.add(t) : sel.delete(t); b.setAttribute("aria-pressed", on); LW.save(key, [...sel]); LW.sfx.tap(); });
      return done(s); }
    body.innerHTML = val(s.html) + (Object.keys(P).length ? "<h3 style='margin-top:18px'>💬 Formulierungen (antippen = kopieren)</h3>" : "") + Object.keys(P).map((k) => `<p class="small muted" style="margin:12px 0 0">${esc(k)}</p><div class="phrases" lang="en">${P[k].map((p) => `<button type="button">${esc(p)}</button>`).join("")}</div>`).join("");
    body.querySelectorAll(".phrases button").forEach((b) => b.onclick = async () => { const t = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = "✅ kopiert"; setTimeout(() => { b.textContent = t; }, 1200); } catch (e) {} }); done(s); }
  function write(body, s) { const w = val(s.w);
    ACA.writer(body, Object.assign({ key: K + "-" + M.id + "-" + s.id, context: () => M.own && M.img ? cfg.ownContext : M.own ? (M.text ? "TEXT: " + M.title + "\n" + M.text.join("\n\n").slice(0, 9000) : "TOPIC: " + M.title) : cfg.context(M), images: () => M.own && M.img ? [M.img] : [], onDone: () => { if (!ACA.weak) done(s); } }, w)); }
  if (cfg.words) window.ACA_WORDS = cfg.words;
  if (window.ACA_VOCAB && cfg.words) ACA_VOCAB("own");
  if (cfg.help) LW.help(cfg.name + " " + (cfg.em || "Trainer") + " – so geht’s", cfg.helpSub, LW.steps(cfg.help) + "<p class='small'>Pro Gerät gibt es täglich " + ACA.LIMITS.feedback + " KI-Rückmeldungen (für alle Trainer zusammen). Übungen ohne KI kannst du beliebig oft machen.</p>", true);
  const s0 = ss.get(""); if (s0) { let m = null; try { m = s0.charAt(0) === "{" ? JSON.parse(s0) : cfg.items.find((x) => x.id === s0); } catch (e) {} if (m) start(m); }
  const h = location.hash.slice(1), m0 = !M && h && cfg.items.find((x) => x.id === h); if (m0) start(m0);
};
TRAINER.paper = (m) => `<div class="paper" lang="en"><h3>${ACA.esc(m.title)}</h3>${m.by ? `<span class="by">${ACA.esc(m.by)}</span>` : ""}${m.text.map((p) => `<p>${ACA.esc(p)}</p>`).join("")}</div>`;

/* ---------- Übungen ohne KI (auch vom Abi-Simulator und der Hörprüfung nutzbar) ---------- */
window.EX = (function () {
  const esc = (t) => ACA.esc(t), foot = '<div class="row" style="margin-top:14px"><button class="btn gold go" type="button">Prüfen</button></div><div class="res" role="status"></div>';
  const intro = (o) => o.intro ? `<p style="margin-top:0">${o.intro}</p>` : "";
  const warn = (b, t) => { b.querySelector(".res").innerHTML = `<div class="warn">${t}</div>`; };
  function finish(b, o, ok, n) { const g = ok / n >= .7; b.querySelector(".res").innerHTML = `<div class="${g ? "ok" : "tip"}"><b>${ok} von ${n} richtig.</b> ${g ? "Stark!" : "Schau dir die Lösungen an und probiere es noch einmal."}</div>`;
    const go = b.querySelector(".go"); go.textContent = "Noch einmal"; go.onclick = o.again; g ? LW.sfx.fanfare() : LW.sfx.good(); o.end(ok, n); }
  const pressOne = (b, sel, box, pick, st) => { b.addEventListener("click", (e) => { const x = e.target.closest(sel); if (!x || st.done) return; const c = x.closest(box); pick[+c.dataset.i] = x.dataset.v; c.querySelectorAll(sel).forEach((y) => y.setAttribute("aria-pressed", y === x)); LW.sfx.tap(); }); };
  const mark = (c, r, y) => { c.classList.add(r ? "r" : "w"); c.insertAdjacentHTML("beforeend", `<p class="y">${y}</p>`); };
  const E = {};
  /* items: [Frage, [Antworten], Index richtig, Begründung?] */
  E.quiz = (body, o) => { const b = body.appendChild(document.createElement("div")), L = o.items.map((q) => ({ q: q[0], a: LW.shuffle(q[1].map((t, i) => [t, i === q[2]])), y: q[3] })), pick = [], st = {};
    b.innerHTML = intro(o) + L.map((q, i) => `<div class="ex" data-i="${i}"><p><b>${i + 1}. ${esc(q.q)}</b></p><div class="ans">${q.a.map(([t], k) => `<button type="button" data-v="${k}" aria-pressed="false">${esc(t)}</button>`).join("")}</div></div>`).join("") + foot;
    pressOne(b, ".ans button", ".ex", pick, st);
    b.querySelector(".go").onclick = () => { if (L.some((q, i) => pick[i] == null)) return warn(b, "Beantworte bitte erst alle Fragen."); st.done = 1; let ok = 0;
      b.querySelectorAll(".ex").forEach((c, i) => { const r = L[i].a[+pick[i]][1]; if (r) ok++; c.querySelectorAll("button").forEach((x, k) => { x.disabled = true; if (L[i].a[k][1]) x.classList.add("sol"); }); mark(c, r, `<b>${r ? "✔ Richtig." : "✘ Leider falsch."}</b> ${esc(L[i].y || "")}`); }); finish(b, o, ok, L.length); }; };
  /* items: [Text, Schlüssel, Begründung?], keys: [[Schlüssel, Beschriftung]] */
  E.sort = (body, o) => { const b = body.appendChild(document.createElement("div")), L = LW.shuffle(o.items), pick = [], st = {};
    b.innerHTML = intro(o) + L.map((x, i) => `<div class="ex" data-i="${i}"><p lang="en">${esc(x[0])}</p><div class="chips">${o.keys.map(([v, t]) => `<button class="chip" type="button" data-v="${v}" aria-pressed="false">${esc(t)}</button>`).join("")}</div></div>`).join("") + foot;
    pressOne(b, ".chip", ".ex", pick, st);
    b.querySelector(".go").onclick = () => { if (L.some((q, i) => pick[i] == null)) return warn(b, "Ordne bitte erst alles zu."); st.done = 1; let ok = 0;
      b.querySelectorAll(".ex").forEach((c, i) => { const r = pick[i] === L[i][1]; if (r) ok++; c.querySelectorAll("button").forEach((x) => { x.disabled = true; }); mark(c, r, `<b>${r ? "✔ Richtig." : "Richtig wäre: " + esc(o.keys.find((k) => k[0] === L[i][1])[1]) + "."}</b> ${esc(L[i][2] || "")}`); }); finish(b, o, ok, L.length); }; };
  /* items: [links, rechts] */
  E.match = (body, o) => { const b = body.appendChild(document.createElement("div")), L = LW.shuffle(o.items), R = LW.shuffle(o.items.map((x) => x[1]));
    b.innerHTML = intro(o) + L.map((x, i) => `<div class="ex" data-i="${i}"><p lang="en"><b>${esc(x[0])}</b></p><select aria-label="${esc(x[0])}"><option value="">Bitte wählen …</option>${R.map((r) => `<option>${esc(r)}</option>`).join("")}</select></div>`).join("") + foot;
    b.querySelector(".go").onclick = () => { const S = [...b.querySelectorAll("select")]; if (S.some((s) => !s.value)) return warn(b, "Ordne bitte erst alles zu."); let ok = 0;
      S.forEach((s, i) => { const r = s.value === L[i][1]; if (r) ok++; s.disabled = true; mark(s.closest(".ex"), r, r ? "<b>✔ Richtig.</b>" : `<b>Richtig wäre:</b> ${esc(L[i][1])}`); }); finish(b, o, ok, L.length); }; };
  /* items: ["Satz mit {Lösung} …"], bank: zusätzliche falsche Wörter */
  E.gap = (body, o) => { const b = body.appendChild(document.createElement("div")), A = [], T = o.items.map((t) => esc(t).replace(/\{([^}]+)\}/g, (m, w) => { A.push(w); return "\u0001"; }));
    const W = [...new Set(A.concat((o.bank || []).map(esc)))].sort((x, y) => x.localeCompare(y)); let n = 0;
    b.innerHTML = intro(o) + '<div class="gaptext" lang="en">' + T.map((t) => `<p>${t.replace(/\u0001/g, () => `<select aria-label="Lücke ${++n}"><option value="">${n} …</option>${W.map((w) => `<option>${w}</option>`).join("")}</select>`)}</p>`).join("") + "</div>" + foot;
    const dec = (h) => { const d = document.createElement("i"); d.innerHTML = h; return d.textContent; };
    b.querySelector(".go").onclick = () => { const S = [...b.querySelectorAll("select")]; if (S.some((s) => !s.value)) return warn(b, "Fülle bitte erst alle Lücken."); let ok = 0;
      S.forEach((s, i) => { const r = s.value === dec(A[i]); if (r) ok++; s.disabled = true; s.classList.add(r ? "r" : "w"); if (!r) s.insertAdjacentHTML("afterend", ` <span class="fix">→ ${A[i]}</span>`); }); finish(b, o, ok, S.length); }; };
  /* items in der richtigen Reihenfolge */
  E.order = (body, o) => { const b = body.appendChild(document.createElement("div")); let L; do { L = LW.shuffle(o.items.map((t, i) => [t, i])); } while (L.every((x, i) => x[1] === i));
    b.innerHTML = intro(o) + '<div class="lst"></div>' + foot; const l = b.querySelector(".lst"); let end = false;
    const draw = () => { l.innerHTML = L.map((x, i) => `<div class="ord${end ? x[1] === i ? " r" : " w" : ""}"><span class="n">${i + 1}</span><span lang="en">${esc(x[0])}${end && x[1] !== i ? ` <b class="small" style="color:#1a6b42">(Schritt ${x[1] + 1})</b>` : ""}</span>${end ? "<span></span>" : `<span class="mv"><button type="button" data-d="-1" data-i="${i}" aria-label="Nach oben"${i ? "" : " disabled"}>▲</button><button type="button" data-d="1" data-i="${i}" aria-label="Nach unten"${i < L.length - 1 ? "" : " disabled"}>▼</button></span>`}</div>`).join(""); };
    l.onclick = (e) => { const x = e.target.closest("[data-d]"); if (!x || end) return; const i = +x.dataset.i, j = i + +x.dataset.d; [L[i], L[j]] = [L[j], L[i]]; LW.sfx.tap(); draw(); const f = l.querySelector(`[data-i="${j}"][data-d="${x.dataset.d}"]:not(:disabled)`); if (f) f.focus(); };
    draw(); b.querySelector(".go").onclick = () => { end = true; const ok = L.filter((x, i) => x[1] === i).length; draw(); finish(b, o, ok, L.length); }; };
  /* Stellen im Bild antippen. items: [Auftrag, x, y, b, h (alles in %), Erklärung] */
  E.hot = (body, o) => { const b = body.appendChild(document.createElement("div")), P = []; let cur = 0, end = false;
    b.innerHTML = intro(o) + `<div class="hotq"></div><div class="hot">${o.im}</div>` + foot; const q = b.querySelector(".hotq"), h = b.querySelector(".hot");
    /* Fläche genau so groß wie das Bild, damit die Prozentangaben stimmen */
    const fit = () => { const v = h.querySelector("svg"), g = h.querySelector("img"), r = v ? v.viewBox.baseVal.width / v.viewBox.baseVal.height : g.naturalWidth / g.naturalHeight; if (r > 0) h.style.width = `min(100%, 680px, calc(68vh * ${r.toFixed(4)}))`; };
    const g0 = h.querySelector("img"); if (g0 && !g0.complete) g0.onload = fit; fit();
    const hit = (i) => { const [, x, y, w, z] = o.items[i], p = P[i]; return p && p[0] >= x - 1.5 && p[0] <= x + w + 1.5 && p[1] >= y - 1 && p[1] <= y + z + 1; };
    const draw = () => { q.innerHTML = o.items.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${!end && i === cur}" class="${end ? hit(i) ? "r" : "w" : ""}"><i>${i + 1}</i><span lang="en">${esc(t[0])}${end ? `<small>${esc(t[5] || "")}</small>` : ""}</span><em>${end ? hit(i) ? "✔" : "✘" : P[i] ? "gesetzt" : i === cur ? "ins Bild tippen" : ""}</em></button>`).join("");
      h.querySelectorAll(".pin,.zone").forEach((x) => x.remove());
      if (end) o.items.forEach((t, i) => h.insertAdjacentHTML("beforeend", `<span class="zone" style="left:${t[1]}%;top:${t[2]}%;width:${t[3]}%;height:${t[4]}%"><i>${i + 1}</i></span>`));
      P.forEach((p, i) => { if (p) h.insertAdjacentHTML("beforeend", `<span class="pin${end ? hit(i) ? " r" : " w" : ""}" style="left:${p[0]}%;top:${p[1]}%">${i + 1}</span>`); }); };
    q.onclick = (e) => { const x = e.target.closest("button"); if (x && !end) { cur = +x.dataset.i; draw(); } };
    h.onclick = (e) => { if (end) return; const r = h.getBoundingClientRect(); P[cur] = [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; LW.sfx.tap(); const f = o.items.findIndex((x, i) => !P[i]); if (f >= 0) cur = f; draw(); };
    draw(); b.querySelector(".go").onclick = () => { if (o.items.some((x, i) => !P[i])) return warn(b, "Setze bitte erst alle Punkte ins Bild."); end = true; draw(); finish(b, o, o.items.filter((x, i) => hit(i)).length, o.items.length); }; };
  /* Sätze im Text markieren. items: [[Satz, 1|0, Begründung?], …] je Absatz; want = Anzahl */
  E.mark = (body, o) => { const b = body.appendChild(document.createElement("div")), F = [].concat(...o.items), sel = new Set(), n = F.filter((x) => x[1]).length; let k = 0, end = false;
    b.innerHTML = intro(o) + `<p class="small muted">Tippe genau <b>${n}</b> Sätze an. <span class="cnt"></span></p><div class="paper" lang="en">${o.items.map((p) => "<p>" + p.map((s) => `<span class="sent" role="button" tabindex="0" aria-pressed="false" data-k="${k++}">${esc(s[0])}</span>`).join(" ") + "</p>").join("")}</div>` + foot;
    const cnt = () => { b.querySelector(".cnt").textContent = sel.size + " von " + n + " markiert."; }; cnt();
    const tog = (x) => { if (end) return; const i = +x.dataset.k; if (sel.has(i)) sel.delete(i); else { if (sel.size >= n) { warn(b, `Du hast schon ${n} Sätze markiert. Tippe einen davon noch einmal an, um ihn abzuwählen.`); return; } sel.add(i); } b.querySelector(".res").innerHTML = ""; x.setAttribute("aria-pressed", sel.has(i)); LW.sfx.tap(); cnt(); };
    b.addEventListener("click", (e) => { const x = e.target.closest(".sent"); if (x) tog(x); }); b.addEventListener("keydown", (e) => { const x = e.target.closest(".sent"); if (x && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tog(x); } });
    b.querySelector(".go").onclick = () => { if (sel.size < n) return warn(b, `Es fehlen noch ${n - sel.size}.`); end = true; let ok = 0; b.querySelectorAll(".sent").forEach((x, i) => { const s = sel.has(i), w = F[i][1]; x.setAttribute("aria-pressed", "false"); if (s && w) { ok++; x.classList.add("hit"); } else if (s) x.classList.add("wrong"); else if (w) x.classList.add("miss"); });
      finish(b, o, ok, n); b.querySelector(".res").insertAdjacentHTML("beforeend", '<div class="legend"><span><i style="background:#bfe9d0"></i>richtig</span><span><i style="background:#ffd3cd"></i>' + esc(o.legend || "Detail oder Beispiel") + '</span><span><i style="box-shadow:inset 0 -3px 0 #2fa56c"></i>übersehen</span></div>' + (F.some((x) => x[2]) ? "<ul>" + F.filter((x, i) => x[2] && (sel.has(i) !== !!x[1])).map((x) => `<li><i lang="en">${esc(x[0])}</i><br>${esc(x[2])}</li>`).join("") + "</ul>" : "")); }; };
  /* Kurze Antworten eintippen. items: [Auftrag, [richtige Lösungen], Hinweis?] */
  const nrm = (s) => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[.,!?;:"“”]/g, " ").replace(/\s+/g, " ").trim();
  E.short = (body, o) => { const b = body.appendChild(document.createElement("div"));
    b.innerHTML = intro(o) + o.items.map((x, i) => `<div class="ex" data-i="${i}"><p lang="en"><b>${i + 1}.</b> ${esc(x[0])}</p><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" aria-label="Antwort ${i + 1}">${x[2] ? `<p class="y small muted">${esc(x[2])}</p>` : ""}</div>`).join("") + foot;
    b.querySelector(".go").onclick = () => { const S = [...b.querySelectorAll("input")]; if (S.some((s) => !s.value.trim())) return warn(b, "Bearbeite bitte erst alle Sätze."); let ok = 0;
      S.forEach((s, i) => { const r = o.items[i][1].some((a) => nrm(a) === nrm(s.value)); if (r) ok++; s.disabled = true; mark(s.closest(".ex"), r, (r ? "<b>✔ Richtig.</b> " : "<b>Lösung:</b> ") + `<span lang="en">${esc(o.items[i][1][0])}</span>`); }); finish(b, o, ok, S.length); }; };
  return E;
})();
