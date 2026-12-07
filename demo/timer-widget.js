/* =====================================================================
   Herrn Jaegers Lerngalaxie – Timer (Kern + schwebendes Mini-Fenster)
   Einbinden auf einer Seite:  <script src="/demo/timer-widget.js" defer></script>
   Der Timer-Zustand liegt im Browser (localStorage) und ist auf allen
   Seiten derselbe. Der Knopf erscheint auf Geräten, auf denen die
   Timer-Seite (/timer/) einmal geöffnet wurde.
   Auf der Timer-Seite selbst: data-mode="core" (nur Kern, kein Knopf).
   ===================================================================== */
(function () {
  if (window.LGTimer) return;
  const me = document.currentScript;
  const MODE = (me && me.dataset.mode) || "widget";
  const KEY = "lg-timer-v1", LKEY = "lg-timer-launcher", PKEY = "lg-timer-pos";
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const DEF = { mode: "down", running: false, total: 300000, endAt: 0, remaining: 300000, startAt: 0, elapsed: 0, label: "", seq: null, phase: 0, firedAt: 0, warnedAt: 0, doneAt: 0,
    opts: { warn: true, tick: true, sound: "gong", vol: 0.8 } };
  const clone = o => JSON.parse(JSON.stringify(o));
  let S = load();
  function load() {
    try { const s = JSON.parse(ls.get(KEY)); if (s && s.mode) return Object.assign(clone(DEF), s, { opts: Object.assign({}, DEF.opts, s.opts || {}) }); } catch (e) {}
    return clone(DEF);
  }
  const subs = new Set();
  function view() {
    const t = Date.now();
    const rem = S.mode === "down" ? (S.running ? Math.max(0, S.endAt - t) : S.remaining) : 0;
    const el = S.mode === "up" ? (S.running ? t - S.startAt + S.elapsed : S.elapsed) : 0;
    return { mode: S.mode, running: S.running, remaining: rem, elapsed: el, total: S.total, label: S.label, seq: S.seq, phase: S.phase,
      phaseName: S.seq && S.seq[S.phase] ? S.seq[S.phase].name : "", done: S.mode === "down" && !S.running && S.doneAt > 0, endAt: S.running ? S.endAt : 0, opts: S.opts };
  }
  function emit(ev) { const v = view(); subs.forEach(f => { try { f(v, ev); } catch (e) {} }); }
  function save(ev) { ls.set(KEY, JSON.stringify(S)); emit(ev); }
  window.addEventListener("storage", e => { if (e.key === KEY) { const wasDone = S.doneAt; S = load(); emit(S.doneAt && S.doneAt !== wasDone ? "end" : null); } });

  /* ---------- Klänge ---------- */
  let ac = null, out = null, amb = null;
  function audio() {
    try {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); out = ac.createGain(); out.connect(ac.destination); }
      if (ac.state === "suspended") ac.resume();
      out.gain.value = S.opts.vol;
      return ac;
    } catch (e) { return null; }
  }
  ["pointerdown", "keydown", "touchstart"].forEach(ev => window.addEventListener(ev, () => audio(), { capture: true, passive: true }));
  function tone(f, t0, dur, type, vol, f2) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const SOUNDS = {
    gong(t) { [[98, .5], [196, .3], [294, .16], [392, .1], [523, .06]].forEach(([f, v]) => tone(f, t, 4.5, "sine", v)); },
    glocke(t) { for (let i = 0; i < 3; i++) { const s = t + i * 0.55; [[880, .3], [1760, .12], [2640, .08], [1320, .1]].forEach(([f, v]) => tone(f, s, 1.6, "sine", v)); } },
    fanfare(t) { [[523.25, 0, .22], [659.25, .14, .22], [783.99, .28, .22], [1046.5, .46, 1.2]].forEach(([f, d, l]) => { tone(f, t + d, l, "triangle", .3); tone(f * 2, t + d, l * .8, "sine", .06); }); [523.25, 659.25, 783.99].forEach(f => tone(f, t + .46, 1.3, "triangle", .12)); },
    sanft(t) { [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => tone(f, t + i * 0.18, 1.8, "sine", .18)); },
    wecker(t) { for (let i = 0; i < 8; i++) tone(i % 2 ? 1250 : 1000, t + i * 0.16, 0.12, "square", .12); },
    stumm() {}
  };
  function play(name) {
    if (!audio()) return;
    const t = ac.currentTime + 0.03;
    if (name === "warn") { tone(784, t, .9, "sine", .22); tone(988, t + .35, 1.1, "sine", .2); return; }
    if (name === "tick") { tone(1800, t, .04, "square", .07, 900); return; }
    if (name === "phase") { tone(660, t, .8, "sine", .25); tone(880, t + .3, 1.2, "sine", .25); tone(1320, t + .3, 1, "sine", .06); return; }
    (SOUNDS[name] || SOUNDS.gong)(t);
  }
  function ambient(on) {
    if (!on) { if (amb) { const a = amb; amb = null; try { a.g.gain.cancelScheduledValues(ac.currentTime); a.g.gain.setValueAtTime(a.g.gain.value, ac.currentTime); a.g.gain.linearRampToValueAtTime(0, ac.currentTime + 1.5); } catch (e) {} setTimeout(() => a.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 1700); } return; }
    if (amb || !audio()) return;
    const g = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.16, ac.currentTime + 3);
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(g); g.connect(out);
    const nodes = [];
    [130.81, 196, 246.94, 329.63, 392].forEach((f, i) => {
      [-4, 4].forEach(dt => { const o = ac.createOscillator(); o.type = i < 2 ? "sine" : "triangle"; o.frequency.value = f; o.detune.value = dt;
        const og = ac.createGain(); og.gain.value = i < 2 ? .22 : .07; o.connect(og); og.connect(lp); o.start(); nodes.push(o);
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .05 + i * .03; lg.gain.value = og.gain.value * .6; lfo.connect(lg); lg.connect(og.gain); lfo.start(); nodes.push(lfo); });
    });
    amb = { g, nodes };
  }

  /* ---------- Steuerung ---------- */
  const T = {
    get state() { return view(); },
    subscribe(f) { subs.add(f); f(view()); return () => subs.delete(f); },
    start() {
      if (S.running) return; const t = Date.now(); S.doneAt = 0;
      if (S.mode === "down") { if (S.remaining <= 0) { S.remaining = S.total; if (S.seq) { S.phase = 0; S.total = S.remaining = S.seq[0].sec * 1000; } } S.endAt = t + S.remaining; }
      else S.startAt = t;
      S.running = true; save("start");
    },
    pause() {
      if (!S.running) return; const t = Date.now();
      if (S.mode === "down") S.remaining = Math.max(0, S.endAt - t); else S.elapsed += t - S.startAt;
      S.running = false; save("pause");
    },
    toggle() { S.running ? T.pause() : T.start(); },
    reset() {
      S.running = false; S.doneAt = 0; S.elapsed = 0;
      if (S.seq) { S.phase = 0; S.total = S.seq[0].sec * 1000; }
      S.remaining = S.total; save("reset");
    },
    set(ms) { S.mode = "down"; S.seq = null; S.phase = 0; S.doneAt = 0; S.total = S.remaining = Math.max(1000, ms); if (S.running) S.endAt = Date.now() + S.total; save("set"); },
    add(ms) {
      if (S.mode !== "down") return;
      if (S.doneAt && ms > 0) { S.doneAt = 0; S.total = S.remaining = ms; S.endAt = Date.now() + ms; S.running = true; save("start"); return; }
      if (S.running) { S.endAt = Math.max(Date.now() + 1000, S.endAt + ms); S.total = Math.max(1000, S.total + ms, S.endAt - Date.now()); }
      else { S.remaining = Math.max(0, S.remaining + ms); S.total = Math.max(1000, S.total + ms, S.remaining); }
      save("add");
    },
    setMode(m) { if (m === S.mode) return; T.pause(); S.mode = m; S.running = false; S.doneAt = 0; S.elapsed = 0; if (m === "down") S.remaining = S.total; save("mode"); },
    setLabel(l) { S.label = String(l || "").slice(0, 120); save("label"); },
    setSeq(list) {
      const seq = (list || []).filter(p => p && p.sec > 0).map(p => ({ name: String(p.name || "").slice(0, 60), sec: Math.round(p.sec) }));
      if (!seq.length) { S.seq = null; save("seq"); return; }
      S.mode = "down"; S.seq = seq; S.phase = 0; S.running = false; S.doneAt = 0; S.total = S.remaining = seq[0].sec * 1000; save("seq");
    },
    clearSeq() { S.seq = null; save("seq"); },
    setPhaseSec(i, sec) {
      if (!S.seq || !S.seq[i]) return;
      sec = Math.max(10, Math.min(10800, Math.round(sec)));
      const d = (sec - S.seq[i].sec) * 1000; S.seq[i].sec = sec;
      if (i === S.phase && !S.doneAt) {
        S.total = sec * 1000;
        if (S.running) S.endAt = Math.max(Date.now() + 1000, S.endAt + d);
        else S.remaining = Math.max(1000, Math.min(S.total, S.remaining + d));
      }
      save("seq");
    },
    setPhaseName(i, name) { if (S.seq && S.seq[i]) { S.seq[i].name = String(name || "").slice(0, 60); save("seq"); } },
    gotoPhase(i) {
      if (!S.seq || !S.seq[i]) return;
      S.phase = i; S.doneAt = 0; S.total = S.remaining = S.seq[i].sec * 1000;
      if (S.running) S.endAt = Date.now() + S.total;
      save("phase");
    },
    next() {
      if (!S.seq || S.phase >= S.seq.length - 1) { if (S.running) { S.running = false; S.remaining = 0; S.doneAt = Date.now(); S.firedAt = S.endAt; save("end"); } return; }
      S.phase++; S.total = S.remaining = S.seq[S.phase].sec * 1000; if (S.running) S.endAt = Date.now() + S.total; S.doneAt = 0; save("phase");
    },
    dismiss() { if (S.doneAt) { S.doneAt = 0; S.remaining = S.total = S.seq ? S.seq[0].sec * 1000 : S.total; if (S.seq) S.phase = 0; save("reset"); } },
    setOpt(k, v) { S.opts[k] = v; if (k === "vol" && out) out.gain.value = v; save("opt"); },
    play, ambient, get ambientOn() { return !!amb; },
    fmt(ms, up) {
      const s = up ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
      return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(x).padStart(2, "0");
    },
    launcher(on) { ls.set(LKEY, on ? "1" : "0"); },
    get launcherOn() { return ls.get(LKEY) === "1"; }
  };
  window.LGTimer = T;

  /* ---------- Takt: Warnung, Ticken, Ende, Phasenwechsel ---------- */
  let lastTick = -1;
  setInterval(() => {
    if (S.running && S.mode === "down") {
      const left = S.endAt - Date.now();
      if (S.opts.warn && S.total >= 120000 && left <= 60000 && left > 1000 && S.warnedAt !== S.endAt) { S.warnedAt = S.endAt; save("warn"); play("warn"); }
      const sec = Math.ceil(left / 1000);
      if (S.opts.tick && left > 0 && sec <= 10 && sec !== lastTick) { lastTick = sec; play("tick"); }
      if (left <= 0 && S.firedAt !== S.endAt) {
        S.firedAt = S.endAt; lastTick = -1;
        if (S.seq && S.phase < S.seq.length - 1) { S.phase++; S.total = S.remaining = S.seq[S.phase].sec * 1000; S.endAt = Date.now() + S.total; save("phase"); play("phase"); }
        else { S.running = false; S.remaining = 0; S.doneAt = Date.now(); save("end"); play(S.opts.sound); }
        return;
      }
    }
    emit();
  }, 200);

  if (MODE === "core") return;

  /* =================== Schwebendes Mini-Fenster =================== */
  function mount() {
    if (ls.get(LKEY) !== "1" && !(me && me.dataset.always === "1")) return;
    const SKEY = "lg-timer-size";
    const host = document.createElement("div");
    host.id = "lg-timer-widget";
    host.style.cssText = "position:fixed;z-index:2147483000;left:0;top:0;width:0;height:0";
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      :host{all:initial}
      *{box-sizing:border-box;font-family:"Nunito Sans",system-ui,-apple-system,"Segoe UI",sans-serif}
      [hidden]{display:none!important}
      .wrap{position:fixed;touch-action:none}
      .fab{display:flex;align-items:center;gap:8px;height:52px;min-width:52px;padding:0 14px;border-radius:26px;border:2px solid #d8ad74;background:#fff;color:#14223a;font-weight:800;font-size:17px;cursor:grab;box-shadow:0 10px 24px rgba(20,34,58,.22)}
      .fab svg{width:24px;height:24px;flex:none}
      .fab .t{font-variant-numeric:tabular-nums}
      .fab.idle{padding:0;justify-content:center;width:52px}
      .fab.idle .t{display:none}
      .fab.done{background:#e5484d;color:#fff;border-color:#fff;animation:pulse .8s infinite alternate}
      @keyframes pulse{to{transform:scale(1.08)}}
      .panel{position:relative;width:var(--w,260px);container-type:inline-size;background:linear-gradient(180deg,#fffaf1,#ffffff);color:#14223a;border-radius:24px;border:2px solid #d8ad74;box-shadow:0 22px 50px rgba(20,34,58,.28);padding:6px 12px 26px}
      .head{display:flex;align-items:center;gap:6px;cursor:grab;user-select:none;padding:2px 0 0 4px}
      .head b{flex:1;font-size:13px;font-weight:800;color:#8f6232}
      .ib{width:32px;height:32px;border:0;border-radius:10px;background:rgba(20,34,58,.06);color:#14223a;font-size:16px;font-weight:800;cursor:pointer;display:grid;place-items:center}
      .ib:hover{background:rgba(20,34,58,.14)}
      .lab{margin:2px 4px 0;text-align:center;font-weight:800;font-size:clamp(12px,5.5cqw,30px);line-height:1.2;color:#14223a}
      .ring{position:relative;display:block;width:100%;aspect-ratio:1;margin:4px 0 6px;padding:0;border:0;background:none;cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}
      .ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
      .ring .in{position:absolute;inset:14%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2%;transition:background .2s}
      .ring:hover .in{background:rgba(216,173,116,.12)}
      .n{font-size:17cqw;font-weight:800;font-variant-numeric:tabular-nums;line-height:1;color:#14223a}
      .p{font-size:4.6cqw;font-weight:700;color:#8f6232;max-width:90%;text-align:center;line-height:1.2;min-height:1.2em}
      .pp{display:grid;place-items:center;width:15cqw;height:15cqw;margin-top:3%;border-radius:50%;background:#3ddc97;color:#0b2a1c}
      .pp.pause{background:#ffc93c;color:#3a2600}
      .pp svg{position:static;width:46%;height:46%;transform:none}
      .done .ring svg circle#arc{stroke:#e5484d!important}
      .done .ring{animation:glow .7s ease-in-out infinite alternate}
      @keyframes glow{from{filter:drop-shadow(0 0 0 rgba(229,72,77,0))}to{filter:drop-shadow(0 0 4cqw rgba(229,72,77,.85))}}
      .done .n{font-size:9cqw;color:#c8282e;text-align:center;line-height:1.05}
      .done .pp{background:#e5484d;color:#fff}
      .foot{display:flex;flex-wrap:wrap;gap:clamp(5px,2.4cqw,10px);margin-top:2px}
      .foot a,.foot button{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:4px;min-height:clamp(30px,12cqw,44px);padding:0 clamp(5px,2.4cqw,12px);border-radius:clamp(8px,3.5cqw,12px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:800 clamp(11px,4.4cqw,15px) "Nunito Sans",system-ui,sans-serif;text-decoration:none;cursor:pointer}
      @container (max-width:255px){.foot{flex-direction:column}.foot a,.foot button{flex:none;width:100%}}
      .foot .more{background:#d8ad74;color:#14223a;border:0;box-shadow:0 3px 0 #b9874f}
      .foot .more:hover{background:#e2bd8a}
      .foot .hide{background:#fff;color:#14223a;border:1.5px solid #e3d9c8;box-shadow:0 3px 0 #e3d9c8}
      .foot .hide.sure{background:#e5484d;color:#fff;border-color:#e5484d;box-shadow:0 3px 0 #b32d31}
      .opts{margin:0 0 8px;padding:clamp(6px,2.6cqw,10px);border-radius:clamp(10px,4cqw,14px);background:rgba(216,173,116,.13);border:1px solid rgba(216,173,116,.35)}
      .orow{display:flex;flex-wrap:wrap;gap:clamp(4px,1.8cqw,8px);margin:clamp(3px,1.4cqw,6px) 0}
      .orow button{flex:1 1 0;min-width:0;min-height:clamp(30px,11cqw,42px);padding:0 4px;border-radius:clamp(8px,3cqw,11px);border:1px solid #e3d9c8;background:#fff;color:#14223a;font:800 clamp(11px,4.2cqw,15px) "Nunito Sans",system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:0 2px 0 #e3d9c8}
      .orow button:hover{border-color:#d8ad74}
      .orow button:active{transform:translateY(1px);box-shadow:none}
      .olab{font-size:clamp(10.5px,3.6cqw,13px);font-weight:800;color:#8f6232;margin-top:4px}
      .olink{display:block;text-align:center;margin-top:6px;font-size:clamp(11px,3.8cqw,13px);font-weight:700;color:#8f6232}
      .foot .more[aria-expanded=true]{background:#fff;border:1.5px solid #d8ad74;box-shadow:0 3px 0 #e3d9c8}
      .note{font-size:clamp(11px,4cqw,14px);color:#5c6676;text-align:center;margin:8px 0 0;line-height:1.35}
      .grip{position:absolute;right:3px;bottom:3px;width:22px;height:22px;cursor:nwse-resize;touch-action:none;border-radius:6px}
      .grip svg{width:100%;height:100%}
      .grip:hover{background:rgba(216,173,116,.2)}
      button:focus-visible,a:focus-visible{outline:3px solid #ffc93c;outline-offset:2px}
      @media(prefers-reduced-motion:reduce){.fab.done,.done .ring{animation:none}}
    </style>
    <div class="wrap" id="w">
      <button class="fab idle" id="fab" title="Timer" aria-label="Timer öffnen"><svg viewBox="0 0 24 24" fill="none" stroke="#b9874f" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/></svg><span class="t" id="ft"></span></button>
      <div class="panel" id="panel" hidden>
        <div class="head" id="head"><b>⏱ Timer</b><button class="ib" id="min" title="Einklappen" aria-label="Einklappen">—</button></div>
        <div class="lab" id="lab" hidden></div>
        <button class="ring" id="ring" aria-label="Start / Pause">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(20,34,58,.08)" stroke-width="9"/><circle id="arc" cx="60" cy="60" r="52" fill="none" stroke="#3ddc97" stroke-width="9" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="0"/></svg>
          <span class="in"><span class="n" id="num">05:00</span><span class="p" id="ph"></span><span class="pp" id="pp"></span></span>
        </button>
        <div class="opts" id="opts" hidden>
          <div class="orow"><button data-add="-60000">−1 min</button><button data-add="60000">+1 min</button><button data-add="300000">+5 min</button></div>
          <div class="olab">Neu starten mit</div>
          <div class="orow"><button data-set="1">1</button><button data-set="3">3</button><button data-set="5">5</button><button data-set="10">10</button><button data-set="15">15</button></div>
          <div class="orow"><button id="oReset">↺ Zurücksetzen</button><button id="oNext" hidden>Nächste Phase ›</button></div>
          <a class="olink" href="/demo/timer/">Große Timer-Seite öffnen ↗</a>
        </div>
        <div class="foot"><button class="more" id="more" aria-expanded="false">⚙ Mehr Optionen</button><button class="hide" id="hide">✕ Timer ausblenden</button></div>
        <p class="note" id="hideNote" hidden>Blendet den Timer auf diesem Gerät auf allen Seiten aus. Zurückholen kannst du ihn auf der Timer-Seite.</p>
        <div class="grip" id="grip" title="Größe ändern" aria-hidden="true"><svg viewBox="0 0 22 22" stroke="#b9874f" stroke-width="2" stroke-linecap="round"><path d="M19 9 9 19M19 13l-6 6M19 17l-2 2"/></svg></div>
      </div>
    </div>`;
    const $ = id => root.getElementById(id);
    const w = $("w"), fab = $("fab"), panel = $("panel");
    const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
    const ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11"/></svg>';
    let pos = null; try { pos = JSON.parse(ls.get(PKEY)); } catch (e) {}
    let width = +ls.get(SKEY) || 260;
    let open = false;
    try { const p = JSON.parse(sessionStorage.getItem("lg-timer-open")); if (p) open = !!p.open; } catch (e) {}
    const maxW = () => Math.max(200, Math.min(760, innerWidth - 16, (innerHeight - 110)));
    function applyW() { width = Math.max(200, Math.min(maxW(), width)); panel.style.setProperty("--w", width + "px"); }
    function place() {
      const r = w.getBoundingClientRect();
      let x = pos ? pos.x : 16, y = pos ? pos.y : innerHeight - r.height - 16;
      x = Math.min(Math.max(8, x), innerWidth - r.width - 8); y = Math.min(Math.max(8, y), innerHeight - r.height - 8);
      w.style.left = x + "px"; w.style.top = y + "px";
    }
    function setOpen(o) {
      open = o; panel.hidden = !o; fab.hidden = o; applyW();
      try { sessionStorage.setItem("lg-timer-open", JSON.stringify({ open })); } catch (e) {}
      requestAnimationFrame(place);
    }
    function drag(handle, onClick) {
      handle.addEventListener("pointerdown", e => {
        if (e.button !== 0 || e.target.closest(".ib")) return;
        const r = w.getBoundingClientRect(), sx = e.clientX, sy = e.clientY; let moved = false;
        handle.setPointerCapture(e.pointerId);
        const mv = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; pos = { x: r.left + dx, y: r.top + dy }; place(); };
        const up = () => { handle.removeEventListener("pointermove", mv); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up);
          if (moved) ls.set(PKEY, JSON.stringify(pos)); else if (onClick) onClick(); };
        handle.addEventListener("pointermove", mv); handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
      });
    }
    drag(fab, () => setOpen(true));
    drag($("head"));
    /* Größe ändern über den Griff unten rechts */
    $("grip").addEventListener("pointerdown", e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
      const g = $("grip"), sx = e.clientX, sy = e.clientY, w0 = width, r = w.getBoundingClientRect();
      pos = { x: r.left, y: r.top };
      g.setPointerCapture(e.pointerId);
      const mv = ev => { const d = Math.max(ev.clientX - sx, ev.clientY - sy); width = w0 + d; applyW(); place(); };
      const up = () => { g.removeEventListener("pointermove", mv); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); ls.set(SKEY, String(Math.round(width))); ls.set(PKEY, JSON.stringify(pos)); };
      g.addEventListener("pointermove", mv); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
    });
    $("min").onclick = () => setOpen(false);
    let optsOpen = false; try { optsOpen = sessionStorage.getItem("lg-timer-opts") === "1"; } catch (e) {}
    function setOpts(o) { optsOpen = o; $("opts").hidden = !o; $("more").setAttribute("aria-expanded", o); $("more").textContent = o ? "▴ Weniger" : "⚙ Mehr Optionen"; try { sessionStorage.setItem("lg-timer-opts", o ? "1" : "0"); } catch (e) {} requestAnimationFrame(place); }
    $("more").onclick = () => setOpts(!optsOpen);
    $("opts").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.add) { if (T.state.mode === "up") T.setMode("down"); T.add(+b.dataset.add); }
      else if (b.dataset.set) { T.set(+b.dataset.set * 60000); T.start(); }
      else if (b.id === "oReset") T.reset();
      else if (b.id === "oNext") T.next();
    });
    setOpts(optsOpen);
    $("ring").onclick = () => { if (T.state.done) T.dismiss(); else T.toggle(); };
    let sure = false, sureT = null;
    $("hide").onclick = () => {
      if (!sure) { sure = true; $("hide").textContent = "Ja, ausblenden"; $("hide").classList.add("sure"); $("hideNote").hidden = false;
        clearTimeout(sureT); sureT = setTimeout(() => { sure = false; $("hide").textContent = "✕ Timer ausblenden"; $("hide").classList.remove("sure"); $("hideNote").hidden = true; }, 5000); return; }
      T.launcher(false); host.remove();
    };
    const C = 326.7; let lastIcon = "";
    T.subscribe((v, ev) => {
      const up = v.mode === "up";
      const ms = up ? v.elapsed : v.remaining;
      const txt = T.fmt(ms, up);
      $("num").textContent = v.done ? "Zeit ist um!" : txt;
      $("ph").textContent = v.done ? "" : v.seq ? `${v.phase + 1}/${v.seq.length} · ${v.phaseName}` : (v.endAt ? "bis " + new Date(v.endAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr" : (up ? "Stoppuhr" : ""));
      const frac = v.done ? 1 : up ? (ms % 60000) / 60000 : (v.total ? ms / v.total : 0);
      const arc = $("arc"); arc.style.strokeDashoffset = String(C * (1 - frac));
      arc.style.stroke = up ? "#6fc3ff" : frac > .5 ? "#3ddc97" : frac > .2 ? "#ffc93c" : "#ff5a5a";
      const icon = v.done ? "ok" : v.running ? "pause" : "play";
      if (icon !== lastIcon) { lastIcon = icon; $("pp").innerHTML = icon === "ok" ? ICON_OK : icon === "pause" ? ICON_PAUSE : ICON_PLAY; $("pp").classList.toggle("pause", icon === "pause"); $("ring").setAttribute("aria-label", icon === "ok" ? "Bestätigen" : icon === "pause" ? "Pause" : "Start"); }
      $("lab").hidden = !v.label; $("lab").textContent = v.label || "";
      $("oNext").hidden = !(v.seq && v.phase < v.seq.length - 1);
      panel.classList.toggle("done", v.done);
      const active = v.running || v.done || (!up && v.remaining < v.total) || (up && v.elapsed > 0);
      fab.classList.toggle("idle", !active); fab.classList.toggle("done", v.done);
      $("ft").textContent = v.done ? "Zeit!" : txt;
      if (ev === "end" && !open) setOpen(true);
    });
    addEventListener("resize", () => { applyW(); place(); });
    setOpen(open);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
