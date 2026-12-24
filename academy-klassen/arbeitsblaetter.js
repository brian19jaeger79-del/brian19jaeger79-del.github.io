/* „Meine Academies“ – Karte „Arbeitsblätter“ (Lehrkraft-Ansicht). Gemeinsame Helfer: /academy/arbeitsblaetter.js, Speicher: Google Drive über das Apps Script.
   Einbinden:  const AB = ACA_AB_LEHRKRAFT({ klassen, aktuell: () => CUR, draw, ask });  AB.card(code) liefert die Karte. */
window.ACA_AB_LEHRKRAFT = function (o) {
  "use strict";
  const A = window.ACA_AB, KL = o.klassen, esc = LW.esc, $ = (id) => document.getElementById(id), B = {};   /* B[klasse] = {items, url, dir, err, busy} */
  const token = () => { try { return localStorage.getItem("lw-teacher") || (window.__DEMO_MODE__ ? "demo" : ""); } catch (e) { return ""; } };
  const box = (k) => B[k] || (B[k] = { items: null, url: "", dir: "", err: "", msg: "", up: "" });
  const api = (a, k, p, ms) => A.api(a, Object.assign({ token: token(), k, name0: KL[k].name }, p), ms || 60000);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const dayOf = (d) => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" });
  const redraw = (k) => { if (o.aktuell() === k) o.draw(); };

  async function load(k) {
    const b = box(k); if (b.loading) return; b.loading = true;
    try { const j = await api("wsList", k); b.items = j.items || []; b.url = j.url || ""; b.full = j.full; b.err = ""; if (b.dir && !b.items.some((x) => x.id === b.dir)) b.dir = ""; }
    catch (e) { b.err = e.message; }
    b.loading = false; redraw(k);
  }
  /* Änderung ausführen, danach Liste neu holen */
  async function run(k, work, ok) {
    const b = box(k); b.up = "⏳ Speichere …"; b.msg = ""; b.bad = false; redraw(k);
    try { const r = await work(); b.msg = typeof ok === "function" ? ok(r) : ok; } catch (e) { b.msg = "⚠️ " + e.message; b.bad = true; }
    b.up = ""; await load(k); redraw(k);
  }

  /* ---------- Karte ---------- */
  const state = (x) => x.v === "x" ? '<span class="pill low">🙈 versteckt</span>' : x.v && x.v > today() ? `<span class="pill mid">📅 ab ${esc(dayOf(x.v))}</span>` : '<span class="pill">sichtbar</span>';
  function card(k) {
    if (!A.on(k)) return "";
    const b = box(k), nm = esc(KL[k].name);
    if (!b.items && !b.err) { if (!b.loading) load(k); }
    let body;
    if (b.err && !b.items) body = `<div class="err">⚠️ ${esc(b.err)}</div><p><button class="btn" type="button" data-aa="reload">🔄 Noch einmal versuchen</button></p>`;
    else if (!b.items) body = '<p class="empty">⏳ Lade …</p>';
    else {
      const p = A.path(b.items, b.dir), l = A.kids(b.items, b.dir), hid = p.find((x) => x.v === "x" || x.v > today());
      const nav = `<nav class="abn" aria-label="Ordner">${p.length ? `<button type="button" data-ago="">🏠 ${nm}</button>` : `<b>🏠 ${nm}</b>`}${p.map((x, i) => `<span aria-hidden="true">›</span>` + (i === p.length - 1 ? `<b>${esc(x.n)}</b>` : `<button type="button" data-ago="${esc(x.id)}">${esc(x.n)}</button>`)).join("")}</nav>`;
      const rows = l.map((x) => { const n = x.d ? A.under(b.items, x.id).length : 0, big = x.s > A.MAX;
        return `<li class="abr">${x.d ? A.folder : A.icon(x)}<div class="abt">${x.d ? `<button class="abo" type="button" data-ago="${esc(x.id)}">${esc(x.n)}</button>` : `<b>${esc(x.n)}</b>`}<span class="dev">${x.d ? (n ? n + (n === 1 ? " Datei" : " Dateien") : "leer") : ["seit " + A.day(x.t), A.size(x.s), A.google(x) ? "Google-Dokument, kommt als PDF an" : ""].filter(Boolean).join(" · ")}${big ? " · <b>zu groß, wird nicht ausgeliefert (max. 20 MB)</b>" : ""}</span></div>
          <div class="row">${state(x)}${x.d ? "" : `<button class="btn sm" type="button" data-aa="open" data-id="${esc(x.id)}" aria-label="${esc(x.n)} herunterladen">⬇️</button>`}<button class="btn sm" type="button" data-aa="edit" data-id="${esc(x.id)}">✏️ Bearbeiten</button><button class="btn sm del" type="button" data-aa="del" data-id="${esc(x.id)}">Löschen</button></div></li>`; }).join("");
      body = `${nav}${hid ? `<p class="dev">🙈 Die Klasse sieht gerade nichts aus dem Ordner „${esc(hid.n)}“.</p>` : ""}
        <div class="abz" data-drop><b>Dateien hierher ziehen</b><span class="dev">Word, PDF, PowerPoint, Bilder … bis 20 MB. Auf den Schul-iPads öffnen sich PDFs am zuverlässigsten.</span>
          <div class="row" style="justify-content:center"><label class="btn p">📤 Dateien auswählen<input type="file" multiple id="abFile" class="abh"></label><button class="btn" type="button" data-aa="dir">📁 Neuer Ordner</button></div></div>
        ${rows ? `<ul class="abl">${rows}</ul>` : `<p class="empty" style="padding:14px 10px 4px">${b.dir ? "Dieser Ordner ist noch leer." : "Noch keine Arbeitsblätter. Leg einen Ordner an oder zieh die erste Datei hierher."}</p>`}
        ${b.full && b.items.length >= b.full ? `<p class="savest bad">⚠️ Es werden höchstens ${b.full} Dateien und Ordner angezeigt.</p>` : ""}`;
    }
    return `<div class="card full" id="abCard"><div class="head"><div><h2>📄 Arbeitsblätter der ${nm}</h2><span class="dev">Die Klasse findet sie in ihrer Academy im Reiter „Arbeitsblätter“ und lädt sie dort herunter. Neues ist nach höchstens zwei Minuten beim Öffnen der Academy da.</span></div>
      <div class="row"><button class="btn" type="button" data-aa="reload" data-f="abRe">🔄 Aktualisieren</button>${b.url ? `<a class="btn" href="${esc(b.url)}" target="_blank" rel="noopener" data-f="abDr">📂 In Google Drive öffnen</a>` : ""}</div></div>
      ${body}<p class="savest ${b.up ? "" : b.bad ? "bad" : "ok"}" role="status" style="margin:8px 0 0;white-space:pre-line">${esc(b.up || b.msg)}</p></div>`;
  }

  /* ---------- Hochladen ---------- */
  const MIME = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", odt: "application/vnd.oasis.opendocument.text" };
  const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => no(new Error("Datei konnte nicht gelesen werden.")); r.readAsDataURL(f); });
  const frage = (h, p, yes) => new Promise((res) => o.ask(h, p, () => res(true), yes, () => res(false)));
  async function upload(k, files) {
    const b = box(k), dir = b.dir, bad = []; let n = 0; if (b.up || !files.length) return;
    for (let i = 0; i < files.length; i++) {
      const f = files[i], old = (b.items || []).find((x) => !x.d && x.p === dir && x.n.toLowerCase() === f.name.toLowerCase());
      if (f.size > A.MAX) { bad.push(f.name + ": größer als 20 MB"); continue; }
      if (!f.size) { bad.push(f.name + ": leer oder ein Ordner (Ordner bitte oben anlegen)"); continue; }
      if (old && !(await frage("Datei ersetzen?", `„${f.name}“ gibt es in diesem Ordner schon. Die alte Fassung wandert in den Papierkorb von Google Drive.`, "Ersetzen"))) continue;
      b.msg = ""; b.up = `⏳ Lade hoch (${i + 1} von ${files.length}): ${f.name}`; redraw(k);
      try { await api("wsUp", k, { dir, name: f.name, mime: f.type || MIME[f.name.split(".").pop().toLowerCase()] || "", data: await b64(f), replace: old ? old.id : undefined }, 180000); n++; }
      catch (e) { bad.push(f.name + ": " + e.message); }
    }
    b.up = ""; b.bad = bad.length > 0;
    b.msg = [n ? `✅ ${n} ${n === 1 ? "Datei" : "Dateien"} hochgeladen.` : "", bad.length ? "⚠️ Nicht hochgeladen:\n" + bad.join("\n") : ""].filter(Boolean).join("\n");
    if (n) await load(k); redraw(k);
  }

  /* ---------- Fenster: Ordner anlegen / Bearbeiten ---------- */
  const dlg = document.createElement("div"); dlg.id = "abDlg"; dlg.hidden = true; document.body.appendChild(dlg);
  let back = null;
  const close = () => { dlg.hidden = true; dlg.innerHTML = ""; if (back) { const el = document.querySelector(back); if (el) el.focus(); back = null; } };
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-x]")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !dlg.hidden) close(); });
  function open(k, x) {
    const b = box(k), ext = x && !x.d ? (x.n.match(/\.[a-z0-9]{1,5}$/i) || [""])[0] : "", later = x && x.v && x.v !== "x", vis = x ? (x.v === "x" ? "x" : later ? "d" : "") : "";
    const dirs = b.items.filter((d) => d.d && (!x || !x.d || (d.id !== x.id && !A.path(b.items, d.id).some((y) => y.id === x.id)))).map((d) => [d.id, A.path(b.items, d.id).map((y) => y.n).join(" › ")]).sort((p, q) => p[1].localeCompare(q[1], "de", { numeric: true }));
    const others = x && !x.d ? Object.keys(KL).filter((c) => c !== k && A.on(c)) : [];
    dlg.innerHTML = `<form role="dialog" aria-modal="true" aria-labelledby="abH"><h2 id="abH">${x ? (x.d ? "📁 Ordner bearbeiten" : "📄 Arbeitsblatt bearbeiten") : "📁 Neuer Ordner"}</h2>
      <label for="abN">Name</label><input id="abN" maxlength="100" autocomplete="off" value="${esc(x ? (ext ? x.n.slice(0, -ext.length) : x.n) : "")}" placeholder="z. B. Textanalyse">
      ${x ? `<label for="abP">Liegt in</label><select id="abP"><option value="">🏠 ${esc(KL[k].name)} (ganz oben)</option>${dirs.map(([id, t]) => `<option value="${esc(id)}"${id === x.p ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
      <label for="abV">Für die Klasse</label><select id="abV"><option value="">sichtbar</option><option value="x"${vis === "x" ? " selected" : ""}>versteckt</option><option value="d"${vis === "d" ? " selected" : ""}>sichtbar ab …</option></select>
      <input type="date" id="abT" aria-label="Sichtbar ab" value="${later ? esc(x.v) : ""}"${vis === "d" ? "" : " hidden"}>` : ""}
      ${others.length ? `<div class="lb">Auch an andere Klassen geben</div><div class="row">${others.map((c) => `<button class="chip" type="button" data-c="${c}" aria-pressed="false">${esc(KL[c].name)}</button>`).join("")}</div><p class="dev" style="margin:6px 0 0">Die Klasse bekommt eine eigene Kopie im gleichen Ordner.</p>` : ""}
      <p class="savest bad" id="abM" role="status" style="margin:8px 0"></p><div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-x>Abbrechen</button><button class="btn p" type="submit">${x ? "Speichern" : "Anlegen"}</button></div></form>`;
    dlg.hidden = false; $("abN").focus();
    if (x) $("abV").onchange = () => { const d = $("abV").value === "d"; $("abT").hidden = !d; if (d && !$("abT").value) { const t = new Date(Date.now() + 864e5); $("abT").value = new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); } };
    dlg.querySelectorAll(".chip").forEach((c) => { c.onclick = () => c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true"); });
    dlg.querySelector("form").onsubmit = (e) => { e.preventDefault();
      const name = $("abN").value.trim(), dir = b.dir; if (!name) { $("abM").textContent = "Bitte einen Namen eingeben."; return; }
      if (!x) { close(); run(k, () => api("wsDir", k, { dir, name }), "✅ Ordner angelegt."); return; }
      const v = $("abV").value === "d" ? $("abT").value : $("abV").value; if ($("abV").value === "d" && !v) { $("abM").textContent = "Bitte ein Datum wählen."; return; }
      const ch = {}, full = name + ext, to = [...dlg.querySelectorAll(".chip[aria-pressed=true]")].map((c) => ({ k: c.dataset.c, n: KL[c.dataset.c].name }));
      if (full !== x.n) ch.name = full; if ($("abP").value !== x.p) ch.to = $("abP").value; if (v !== (x.v || "")) ch.v = v;
      close(); if (!Object.keys(ch).length && !to.length) return;
      run(k, async () => { if (Object.keys(ch).length) await api("wsSet", k, Object.assign({ id: x.id, d: x.d }, ch)); to.forEach((t) => { if (B[t.k]) B[t.k].items = null; }); return to.length ? api("wsCopy", k, { id: x.id, to }, 90000) : null; },
        (r) => "✅ Gespeichert." + (r && r.done ? ` An ${r.done} ${r.done === 1 ? "Klasse" : "Klassen"} weitergegeben.` : "") + (r && r.had ? ` ${r.had === 1 ? "Eine Klasse hat" : r.had + " Klassen haben"} in diesem Ordner schon eine Datei mit diesem Namen, dort blieb alles, wie es war.` : "")); };
  }

  /* ---------- Bedienung (Karte wird oft neu gezeichnet, darum alles über den Rahmen) ---------- */
  const V = $("view");
  V.addEventListener("click", (e) => {
    const k = o.aktuell(), b = B[k]; if (!b || !e.target.closest("#abCard")) return;
    const go = e.target.closest("[data-ago]"); if (go) { b.dir = go.dataset.ago; b.msg = b.up ? b.msg : ""; o.draw(); return; }
    const a = e.target.closest("[data-aa]"); if (!a) return;
    const what = a.dataset.aa, x = (b.items || []).find((y) => y.id === a.dataset.id);
    if (what === "reload") { b.msg = ""; a.textContent = "⏳ Lade …"; load(k); return; }
    if (b.up) return;
    if (what === "dir") { back = '[data-aa="dir"]'; open(k); }
    if (what === "edit" && x) { back = `[data-aa="edit"][data-id="${CSS.escape(x.id)}"]`; open(k, x); }
    if (what === "del" && x) { const n = x.d ? A.under(b.items, x.id).length : 0;
      o.ask(x.d ? "Ordner löschen?" : "Arbeitsblatt löschen?", `„${x.n}“${n ? ` mit ${n} ${n === 1 ? "Datei" : "Dateien"}` : ""} verschwindet aus der Academy der ${KL[k].name}. In Google Drive liegt es danach noch 30 Tage im Papierkorb.`, () => run(k, () => api("wsDel", k, { id: x.id, d: x.d }), "✅ Gelöscht.")); }
    if (what === "open" && x) { a.disabled = true; a.textContent = "⏳"; A.fetch(k, x.id, token()).then(A.save, (err) => { b.msg = "⚠️ " + err.message; b.bad = true; }).then(() => redraw(k)); }
  });
  V.addEventListener("change", (e) => { if (e.target.id === "abFile") upload(o.aktuell(), [...e.target.files]); });
  const zone = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files") && e.target.closest && e.target.closest("#abCard");
  /* Datei daneben fallen gelassen: nicht im Browser öffnen */
  addEventListener("dragover", (e) => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); const c = zone(e), z = document.querySelector("[data-drop]"); if (z) z.classList.toggle("over", !!c); e.dataTransfer.dropEffect = c ? "copy" : "none"; });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget) { const z = document.querySelector("[data-drop]"); if (z) z.classList.remove("over"); } });
  addEventListener("drop", (e) => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); const z = document.querySelector("[data-drop]"); if (z) z.classList.remove("over"); if (zone(e) && z) upload(o.aktuell(), [...e.dataTransfer.files]); });
  addEventListener("beforeunload", (e) => { if (Object.values(B).some((b) => /Lade hoch/.test(b.up))) e.preventDefault(); });
  return { card, busy: () => !dlg.hidden };
};
