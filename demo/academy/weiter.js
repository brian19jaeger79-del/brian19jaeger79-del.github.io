/* Lerngalaxie Academy – direkt weiter von Aufgabe zu Aufgabe (für alle Trainer mit „Training stations“)
   Hängt unten an jede geöffnete Station eine Leiste: alle Aufgaben · Aufgabe 2 von 8 · Weiter: nächste Aufgabe.
   Braucht nur #stations mit .station[data-id] und #stage mit #stBody. Die Station „tools“ (Toolbox) ist der Spickzettel und zählt nicht als Aufgabe.
   Einbinden nach academy.js: <script src="/academy/weiter.js?v=2"></script> */
(function () {
  "use strict";
  document.head.insertAdjacentHTML("beforeend", `<style>
.station[data-id=tools]{grid-column:1/-1;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:0 16px;padding:12px 18px}
.station[data-id=tools] big{grid-row:1/3;margin:0}.station[data-id=tools] b{align-self:end}.station[data-id=tools]>span:not(.done){align-self:start;grid-column:2}
.station[data-id=tools] .done{display:none}.station[data-id=tools]::after{content:"zum Nachschlagen";grid-column:3;grid-row:1/3;font:800 14px var(--f);color:var(--mut);background:var(--soft);border-radius:99px;padding:6px 13px}
.wnav{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-top:22px;padding-top:16px;border-top:2px solid var(--line)}
.wnav .wc{color:var(--mut);font-weight:800;font-size:15px}.wnav .wn{margin-left:auto;text-align:left}.wnav.fertig .wc{color:var(--green)}
@media(max-width:600px){.station[data-id=tools]{grid-template-columns:auto 1fr}.station[data-id=tools]::after{display:none}.wnav .wn{margin-left:0;width:100%}}
</style>`);
  const start = () => {
    const S = document.getElementById("stations"), st = document.getElementById("stage"); if (!S || !st) return;
    let cur = "";
    const all = () => [...S.querySelectorAll(".station")], isDone = (b) => !!b.querySelector(".done");
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#stations .station"); if (b) cur = b.dataset.id; }, true);
    const name = (b) => b.querySelector("big").textContent + " " + b.querySelector("b").textContent;
    function next() { const L = all().filter((b) => b.dataset.id !== "tools"), i = L.findIndex((b) => b.dataset.id === cur);
      return { L, i, b: L[i + 1] || L.find((b) => b.dataset.id !== cur && !isDone(b)) || null }; }
    function paint() {
      const body = document.getElementById("stBody"); if (st.hidden || !body || !cur) return;
      let n = st.querySelector(".wnav");
      if (!n) { n = document.createElement("div"); n.className = "wnav"; n.setAttribute("role", "navigation"); n.setAttribute("aria-label", "Weiter im Training");
        n.innerHTML = '<button class="btn ghost wa" type="button">☰ Alle Aufgaben</button><span class="wc" role="status"></span><button class="btn wn" type="button"></button>'; body.after(n);
        n.querySelector(".wa").onclick = () => { const c = document.getElementById("closeSt"); if (c) c.click(); S.scrollIntoView({ behavior: "smooth" }); };
        n.querySelector(".wn").onclick = () => { const x = next(), p = document.getElementById("backPick"); if (x.b) x.b.click(); else if (p && !p.hidden) p.click(); else n.querySelector(".wa").click(); }; }
      const x = next(), tools = cur === "tools", me = all().find((b) => b.dataset.id === cur), ok = !tools && !!me && isDone(me), p = document.getElementById("backPick"), go = n.querySelector(".wn");
      const cnt = tools ? "" : (ok ? "✔ geschafft · " : "") + "Aufgabe " + (x.i + 1) + " von " + x.L.length;
      const lab = tools ? "Los geht’s: " + (x.b ? name(x.b) : "") + " →" : x.b ? (x.L[x.i + 1] ? "Weiter: " : "Noch offen: ") + name(x.b) + " →" : p && !p.hidden ? "🎉 Alles geschafft: neu auswählen →" : "🎉 Alles geschafft: zur Übersicht";
      n.classList.toggle("fertig", ok); go.classList.toggle("gold", ok || tools);
      const c = n.querySelector(".wc"); if (c.textContent !== cnt) c.textContent = cnt; if (go.textContent !== lab) go.textContent = lab;
      const old = body.querySelector(".go"); if (old && ok && old.textContent === "Noch einmal") { old.classList.remove("gold"); old.classList.add("ghost"); }
      if (tools && !body.querySelector(".wtip")) body.insertAdjacentHTML("afterbegin", '<div class="tip wtip" style="margin-top:0"><b>Das ist keine Aufgabe, sondern dein Spickzettel.</b> Lies ihn kurz durch und schlag hier nach, wenn du etwas brauchst.' + (body.querySelector("[data-pick]") ? " Unten kannst du dir Sätze für dein Gespräch merken." : " Tippst du eine Formulierung an, ist sie kopiert und du kannst sie in deinen Text einfügen.") + "</div>");
    }
    new MutationObserver(paint).observe(st, { childList: true, subtree: true });
    new MutationObserver(paint).observe(S, { childList: true });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();

/* ---------- Wortschatz üben: passendes Thema im Vocab Voyager ----------
   Leiste unter den Stationen (zählt bewusst nicht als Aufgabe). Neuer Trainer: Ordnername + Themen-Kürzel aus vokabeln/packs.js eintragen.
   „?von=<Ordner>“ sorgt im Vocab Voyager für den Zurück-Knopf zum Trainer. */
(function () {
  "use strict";
  const T = {
    interview: [["interview", "🎤 Interview Phrases"], ["jobs", "💼 Jobs & Applications"]],
    textanalyse: [["toolkit", "🧰 Analysis Toolkit"], ["analysis", "📐 Analyse-Begriffe"]],
    cartoon: [["cartoon", "🖼️ Cartoon Analysis"], ["analysis", "📐 Analyse-Begriffe"]],
    gemaelde: [["art", "🎨 The World of Art"]],
    werbung: [["design", "🖌️ Design & Media"], ["toolkit", "🧰 Analysis Toolkit"]],
    charts: [["graphs", "📊 Graphs & Statistics"]],
    comment: [["opinion", "💭 Opinion & Argument"]],
    summary: [["summary", "✂️ Summary Skills"]],
    mediation: [["mediation", "🔁 Mediation Skills"]],
  };
  const m = location.pathname.match(/^(.*\/academy\/)([a-z]+)\//), L = m && T[m[2]]; if (!L) return;
  const lg = /[?&]lg\b/.test(location.search) ? "&lg" : "";
  document.head.insertAdjacentHTML("beforeend", `<style>
.wsz{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin-top:16px;padding:16px 18px;border-radius:22px;background:#e0f4f7;color:var(--navy)}
.wsz>big{display:grid;place-items:center;flex:none;width:54px;height:54px;border-radius:50%;background:#fff;font-size:28px}
.wsz>div{flex:1 1 200px}.wsz b{display:block;font:900 18px var(--f)}.wsz span{font-size:15px}
.wsz nav{display:flex;flex-wrap:wrap;gap:10px}.wsz a.btn{text-decoration:none}
@media(max-width:600px){.wsz nav,.wsz a.btn{width:100%;box-sizing:border-box;text-align:center}}
</style>`);
  const start = () => { const S = document.getElementById("stations"); if (!S) return;
    S.insertAdjacentHTML("afterend", `<div class="wsz"><big aria-hidden="true">🚀</big><div><b>Wortschatz üben</b><span>Die passenden Wörter dazu im Vocab Voyager</span></div><nav aria-label="Wortschatz üben">${L.map(([k, n]) => `<a class="btn" href="${m[1]}vokabeln/?von=${m[2]}${lg}#${k}" data-warp-title="Vocab Voyager" data-warp-ico="🛰️">${n.replace("&", "&amp;")} →</a>`).join("")}</nav></div>`); };
  /* erst nach allen Seiten-Skripten: der Trainer-Baukasten legt #stations selbst an */
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
