/* Klassisches Script. Mit dem AudioContext der Seite verwenden. */
(() => {
  'use strict';
  if (window.LerngalaxieWarpAudio) return;
  const root = new URL('.', document.currentScript.src);
  const files = {abflug: 'warp-abflug.mp3', rueckkehr: 'warp-rueckkehr.mp3', natur: 'reise-natur.mp3', steampunk: 'reise-steampunk.mp3'};
  const raw = new Map(), decoded = new WeakMap();
  let active, token = 0;
  function load(key) {
    if (!raw.has(key)) {
      raw.set(key, fetch(new URL(files[key], root)).then(r => {
        if (!r.ok) throw Error('HTTP ' + r.status);
        return r.arrayBuffer();
      }).catch(e => { raw.delete(key); throw e; }));
    }
    return raw.get(key);
  }
  function buffer(ctx, key) {
    let cache = decoded.get(ctx);
    if (!cache) { cache = new Map(); decoded.set(ctx, cache); }
    if (!cache.has(key)) cache.set(key, load(key)
      .then(data => ctx.decodeAudioData(data.slice(0)))
      .catch(e => { cache.delete(key); throw e; }));
    return cache.get(key);
  }
  function preload(ctx) {
    let w = null; try { w = localStorage.getItem('lw-welt'); } catch {} // nur den Klang der gewählten Welt laden
    w = {'enchanted-forest':'natur','solarpunk-coast':'natur','cloud-classroom':'natur','hidden-valley':'natur'}[w] || w;
    return Promise.allSettled((w === 'natur' || w === 'steampunk' ? [w] : ['abflug','rueckkehr']).map(k => ctx ? buffer(ctx,k) : load(k)));
  }
  function stop() {
    token++;
    if (active) {
      const prev = active;
      active = null;
      try {prev.stop();} catch {}
      prev.disconnect();
    }
  }
  /* late: wie viel Verspätung (s) beim Start erlaubt ist. Standard 0.18 s (Klick-Ton, sonst übersprungen).
     Für den Ankunftsklang größer, weil die neue Seite die Datei erst laden muss – er startet dann trotzdem von vorn. */
  async function play(key, ctx, enabled = true, destination = ctx?.destination, late = 0) {
    stop();
    if (!enabled || !ctx || !Object.hasOwn(files,key) || ctx.state === 'closed') return false;
    const id = token, started = performance.now();
    try {
      const resume = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      const [clip] = await Promise.all([buffer(ctx,key), resume]);
      const offset = (performance.now() - started)/1000;
      if (id !== token || ctx.state !== 'running' || offset > Math.max(0.18, late) || offset >= clip.duration) return false;
      const src = ctx.createBufferSource();
      src.buffer = clip;
      src.connect(destination);
      src.onended = () => { if (active === src) active = null; src.disconnect(); };
      active = src;
      src.start(0, late ? 0 : Math.max(offset,0));
      return true;
    } catch { if (id === token) stop(); return false; }
  }
  window.addEventListener('pagehide',stop);
  window.LerngalaxieWarpAudio = Object.freeze({preload, play, stop});
})();
