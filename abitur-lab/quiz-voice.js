(()=>{
 const button=document.getElementById('voiceToggle');
 const clips={3:'great',2:'awesome',1:'master-class'},files=new Map(),buffers=new Map();
 let enabled=true,context,gain,source,serial=0;
 function load(rank){
  if(!files.has(rank))files.set(rank,fetch('quiz-audio/voice-'+clips[rank]+'.mp3').then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).catch(()=>{files.delete(rank);return null}));
  return files.get(rank);
 }
 function volume(){if(gain)gain.gain.value=.45+.55*Number(document.getElementById('musicVolume').value)/100}
 function unlock(){
  if(!enabled)return Promise.resolve();
  try{
   if(!context){context=new(window.AudioContext||window.webkitAudioContext)();gain=context.createGain();gain.connect(context.destination);volume();}
   const ready=context.resume();
   for(const rank of [3,2,1])load(rank);
   return ready.catch(()=>{});
  }catch{return Promise.resolve()}
 }
 function stop(){serial++;if(source){try{source.stop()}catch{}source=null}}
 async function announce(rank){
  stop();const ticket=serial;
  if(!enabled||document.hidden||!clips[rank])return;
  await unlock();if(!context)return;
  try{
   if(!buffers.has(rank)){const bytes=await load(rank);if(!bytes)return;buffers.set(rank,await context.decodeAudioData(bytes.slice(0)));}
   if(ticket!==serial||!enabled||document.hidden||context.state!=='running')return;
   source=context.createBufferSource();source.buffer=buffers.get(rank);source.connect(gain);source.start();
  }catch{/* A blocked or unavailable audio clip must not interrupt the ceremony. */}
 }
 button.onclick=()=>{enabled=!enabled;button.textContent=enabled?'🔊 Announcer on':'🔇 Announcer off';button.setAttribute('aria-pressed',String(enabled));if(enabled)unlock();else stop()};
 // Resume within the actual gesture, before the asynchronous room request.
 document.addEventListener('click',event=>{if(event.isTrusted)unlock()},true);
 document.getElementById('musicVolume').addEventListener('input',volume);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',()=>{stop();context?.close()});
 window.quizVoice={announce,stop,unlock};
 for(const rank of [3,2,1])load(rank);
})();
