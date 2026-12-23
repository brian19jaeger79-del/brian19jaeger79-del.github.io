/* Hörverstehen wie in der Prüfung: Abspielen mit Gerätestimmen oder, wenn set.audio gesetzt ist, einer echten Aufnahme (höchstens zweimal), Aufgaben, Auswertung, Transkript.
   HOER.mount(el, set, { minutes, onEnd(score, max) }) – genutzt von /academy/hoerpruefung/ und /academy/abi-simulator/
   set wie im Listening Studio: { title, situation, accent, speakers:[{name, gender}], script:[{speaker, text}], tasks:[{type: mc|tfng|tf|gap|match|short|notes, title, instructions, items}] } */
window.HOER = (function () {
  "use strict";
  const esc = (t) => ACA.esc(t), synth = window.speechSynthesis; let VOX = [], stopNow = null;
  const load = () => { VOX = synth ? synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang)) : []; }; if (synth) { load(); synth.onvoiceschanged = load; }
  const FEM = /female|woman|samantha|karen|serena|kate|moira|tessa|fiona|victoria|susan|zira|hazel|libby|sonia|aria|jenny|emma|amy|joanna|salli|kimberly|ava|allison|martha|shelley|sandy|flo|catherine|nicky|maisie/i;
  function voice(set, name) { const names = [...new Set(set.script.map((t) => t.speaker))], sx = (n) => (((set.speakers || []).find((s) => s.name === n) || {}).gender === "male" ? "male" : "female"), i = names.indexOf(name), acc = set.accent === "us" ? "en-US" : "en-GB", ok = (v) => v.lang.replace("_", "-").startsWith(acc);
    const pool = VOX.filter(ok).concat(VOX.filter((v) => !ok(v))), same = pool.filter((v) => (FEM.test(v.name) ? "female" : "male") === sx(name)), k = names.slice(0, i).filter((n) => sx(n) === sx(name)).length; return { v: same[k % Math.max(1, same.length)] || pool[i % Math.max(1, pool.length)], lang: acc }; }
  const N = (s) => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\b(the|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
  const lev = (x, y) => { const d = Array.from({ length: y.length + 1 }, (_, i) => i); for (let i = 1; i <= x.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= y.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (x[i - 1] === y[j - 1] ? 0 : 1)); p = t; } } return d[y.length]; };
  function same(given, want) { const a = N(given); if (!a) return false; return String(want).split(/\s*(?:\/|;)\s*/).map(N).filter(Boolean).some((w) => a === w || (!/\d/.test(w) && lev(a, w) <= Math.floor(w.length / 6))); }
  const TF = { T: "True", F: "False", NG: "Not given" };

  function mount(el, set, o) {
    if (stopNow) stopNow(); let plays = 0, on = false, idx = 0, only = -1, end = false, score = 0, max = 0, pend = 0, run = 0, tim = 0;
    const R = set.tasks.map((t) => t.type === "match" ? LW.shuffle(t.items.map((x) => x.right)) : null);
    const item = (t, it, id, n, ti) => { const q = (h) => `<div class="ex" data-id="${id}">${h}</div>`;
      if (t.type === "mc") return q(`<p><b>${n}. ${esc(it.q)}</b></p><div class="ans">${it.options.map((x, k) => `<button type="button" data-v="${k}" aria-pressed="false">${esc(x)}</button>`).join("")}</div>`);
      if (t.type === "tf" || t.type === "tfng") return q(`<p><b>${n}. ${esc(it.s)}</b></p><div class="chips">${(t.type === "tf" ? ["T", "F"] : ["T", "F", "NG"]).map((v) => `<button class="chip" type="button" data-v="${v}" aria-pressed="false">${TF[v]}</button>`).join("")}</div>`);
      if (t.type === "match") return q(`<p><b>${n}. ${esc(it.left)}</b></p><select aria-label="${esc(it.left)}"><option value="">Choose …</option>${R[ti].map((x) => `<option>${esc(x)}</option>`).join("")}</select>`);
      if (t.type === "gap") { const p = String(it.text).split(/_{2,}/); return q(`<p>${n}. ${esc(p[0])}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Lücke ${n}" style="display:inline-block;width:190px;padding:5px 10px;margin:0 5px">${esc(p.slice(1).join(" "))}</p>`); }
      return q(`<p><b>${n}. ${esc(it.q || it.label)}</b></p><input type="text" autocomplete="off" spellcheck="false" placeholder="max. 6 words">`); };
    let n = 0;
    el.innerHTML = `<div class="box"><h2 lang="en">${esc(set.title)}</h2><p class="muted" lang="en" style="margin:0 0 12px">${esc(set.situation || "")}</p>
      <div class="hplay"><button class="btn gold pl" type="button">▶ Hörtext abspielen</button><span class="pc"></span><div class="hbar"><i></i></div></div>
      <p class="small muted" style="margin:10px 0 0">Lies zuerst die Aufgaben. Du kannst den Text zweimal hören. ${set.audio ? "Das ist eine echte Aufnahme, am besten mit Kopfhörern." : "Die Stimmen kommen von deinem Gerät, am besten mit Kopfhörern."}</p>${set.words ? `<p class="small" lang="en" style="margin:8px 0 0"><b>Words:</b> ${esc(set.words)}</p>` : ""}${set.source ? `<p class="small muted" style="margin:8px 0 0">Quelle: <span lang="en">${esc(set.source)}</span></p>` : ""}</div>
      <div class="box" lang="en">${set.tasks.map((t, ti) => `<div class="htask"><h3>${"ABCDEFG"[ti]} · ${esc(t.title)}</h3><p class="muted small" style="margin:0">${esc(t.instructions || "")}</p>${t.items.map((it, k) => item(t, it, ti + "-" + k, ++n, ti)).join("")}</div>`).join("")}
      <div class="row" style="margin-top:16px"><button class="btn gold sub" type="button">Abgeben und auswerten</button></div></div><div class="hres" role="status"></div>`;
    const q = (s) => el.querySelector(s), pl = q(".pl"), words = set.script.map((t) => ACA.words(t.text)), sum = words.reduce((a, b) => a + b, 0);
    const au = set.audio ? new Audio() : null, fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); if (au) { au.preload = "auto"; au.src = set.audio; }
    const paint = () => { pl.textContent = on ? "⏹ Stopp" : end ? "▶ Noch einmal hören" : plays ? "▶ Zum zweiten Mal abspielen" : "▶ Hörtext abspielen"; pl.disabled = !on && !end && plays >= 2; q(".pc").textContent = end ? "" : `Gehört: ${plays} von 2`; if (au && on && au.duration) q(".pc").textContent += (end ? "" : " · ") + fmt(au.currentTime) + " / " + fmt(au.duration); q(".hbar i").style.width = (au ? (on && only < 0 && au.duration ? au.currentTime / au.duration * 100 : 0) : on && only < 0 ? words.slice(0, idx).reduce((a, b) => a + b, 0) / sum * 100 : 0) + "%"; el.querySelectorAll(".ln").forEach((x, i) => x.classList.toggle("now", on && i === idx)); };
    const stop = () => { on = false; only = -1; run++; clearTimeout(tim); if (synth) synth.cancel(); if (au) au.pause(); paint(); }; stopNow = stop;
    /* echte Aufnahme: Zeile (für das Transkript) aus der Spielzeit ableiten */
    if (au) { au.ontimeupdate = () => { if (!on) return; const S = set.script; let i = 0; while (i + 1 < S.length && S[i + 1].t <= au.currentTime + .05) i++; if (only >= 0 && i > only) return stop(); idx = only >= 0 ? only : i; paint(); }; au.onended = () => { if (on) stop(); }; }
    function sound(one) { const r = ++run; on = true; only = one == null ? -1 : one; idx = one || 0; const lost = () => { if (r !== run) return; stop(); if (!end && one == null) plays--; paint(); q(".pc").textContent = "Die Aufnahme lädt gerade nicht. Prüfe deine Internetverbindung und versuch es noch einmal."; au.load(); };
      try { au.currentTime = one == null ? 0 : set.script[one].t; } catch (e) {} au.onerror = lost; const p = au.play(); if (p && p.catch) p.catch((e) => { if (e.name !== "AbortError") lost(); }); paint(); }
    /* lange Beiträge satzweise sprechen: Manche Browser brechen lange Ansagen sonst nach etwa 15 Sekunden ab */
    function speak(r) { if (!on || r !== run) return; if (idx >= set.script.length || (only >= 0 && idx !== only)) return stop(); paint(); const t = set.script[idx], vv = voice(set, t.speaker), S = t.text.match(/[^.!?]+[.!?]+["”’]?\s*|[^.!?]+$/g) || [t.text]; let k = 0;
      (function next() { if (!on || r !== run) return; if (k >= S.length) { idx++; tim = setTimeout(() => speak(r), 420); return; } const u = new SpeechSynthesisUtterance(S[k++]); if (vv.v) { u.voice = vv.v; u.lang = vv.v.lang; } else u.lang = vv.lang; u.rate = .97; u.onend = next; u.onerror = () => { tim = setTimeout(next, 150); }; synth.speak(u); })(); }
    const play = (one) => { if (au) return sound(one); if (!synth || !window.SpeechSynthesisUtterance) { q(".pc").textContent = "Dieser Browser kann leider nicht vorlesen."; return; } if (synth) synth.cancel(); on = true; only = one == null ? -1 : one; idx = one || 0; speak(++run); };
    pl.onclick = () => { if (on) return stop(); if (!end) { if (plays >= 2) return; plays++; } play(); };
    el.onclick = (e) => { const b = e.target.closest(".ans button,.chips .chip"); if (b && !end) { b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); LW.sfx.tap(); }
      const l = e.target.closest(".ln"); if (l) { stop(); play(+l.dataset.i); }
      const s = e.target.closest("[data-ok]"); if (s) { const c = s.closest(".ex"), r = s.dataset.ok === "1"; c.classList.add(r ? "r" : "w"); s.parentNode.remove(); if (r) score++; pend--; result(); } };
    function submit(auto) { if (end) return; const ex = [...el.querySelectorAll(".ex")], empty = ex.filter((c) => !(c.querySelector("[aria-pressed=true]") || [...c.querySelectorAll("input,select")].some((x) => x.value.trim()))).length;
      if (!auto && empty && !confirm(empty === 1 ? "Eine Aufgabe ist noch offen. Trotzdem abgeben?" : empty + " Aufgaben sind noch offen. Trotzdem abgeben?")) return; end = true; stop();
      set.tasks.forEach((t, ti) => t.items.forEach((it, k) => { const c = el.querySelector(`[data-id="${ti}-${k}"]`), p = c.querySelector("[aria-pressed=true]"), f = c.querySelector("input,select"); let ok, sol; max++;
        if (t.type === "mc") { ok = !!p && +p.dataset.v === +it.answer; sol = it.options[+it.answer]; } else if (t.type === "tf" || t.type === "tfng") { const a = String(it.answer).toUpperCase(); ok = !!p && p.dataset.v === a; sol = TF[a] + (it.why ? " – " + it.why : ""); }
        else if (t.type === "match") { ok = f.value === it.right; sol = it.right; } else { sol = String(it.answer).split(/\s*[\/;]\s*/)[0]; ok = same(f.value, it.answer) ? true : t.type === "gap" || !f.value.trim() ? false : null; }
        c.querySelectorAll("button,input,select").forEach((x) => { x.disabled = true; });
        if (ok === null) { pend++; c.insertAdjacentHTML("beforeend", `<p class="y"><b>Musterlösung:</b> ${esc(sol)}<br><span lang="de">Stimmt deine Antwort inhaltlich?</span> <button class="chip" type="button" data-ok="1">Ja</button> <button class="chip" type="button" data-ok="0">Nein</button></p>`); }
        else { if (ok) score++; c.classList.add(ok ? "r" : "w"); c.insertAdjacentHTML("beforeend", `<p class="y"><b>${ok ? "✔" : "Solution:"}</b> ${esc(sol)}</p>`); } }));
      q(".sub").hidden = true; result(); LW.sfx.good(); q(".hres").scrollIntoView({ behavior: "smooth", block: "start" }); paint(); }
    function result() { const p = Math.round(score / max * 100);
      q(".hres").innerHTML = `<div class="box"><div class="hscore"><big>${score} / ${max}</big><span>${p} %${pend ? ` · noch ${pend} Antwort${pend > 1 ? "en" : ""} oben selbst prüfen` : ""}</span></div><details class="help"><summary>📝 Transkript (Zeile antippen = noch einmal hören)</summary><div lang="en">${set.script.map((t, i) => `<div class="ln" data-i="${i}"><b>${esc(t.speaker)}:</b> ${esc(t.text)}</div>`).join("")}</div></details></div>`; if (!pend && o.onEnd) o.onEnd(score, max); }
    q(".sub").onclick = () => submit(); paint(); return { submit, stop, get ended() { return end; } };
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && stopNow) stopNow(); }); addEventListener("pagehide", () => { if (stopNow) stopNow(); });
  /* Countdown über die Uhrzeit (läuft auch nach Neuladen richtig weiter) */
  function clock(el, until, onEnd) { let t; const p = () => { const s = Math.max(0, Math.round((until - Date.now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; el.textContent = "⏱ " + (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); el.classList.toggle("low", s < 300); if (!s) { clearInterval(t); onEnd(); } }; t = setInterval(p, 1000); p(); return () => clearInterval(t); }
  return { mount, clock, stop: () => { if (stopNow) stopNow(); } };
})();
