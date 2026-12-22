(()=>{
 const button=document.getElementById('musicToggle'),slider=document.getElementById('musicVolume');
 const tracks=['01-Quiz-Party','02-Arcade-Rush','03-Sunny-Funk','04-Stadium-Pop'];
 const player=new Audio();player.preload='auto';let enabled=false,phase='setup',queue=[],last='',ctx,master;const nodes=new Set();
 function refill(){queue=[...tracks];for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}if(queue[0]===last)[queue[0],queue[1]]=[queue[1],queue[0]]}
 function next(){if(!queue.length)refill();last=queue.shift();player.src='quiz-audio/'+last+'.mp3?v=60s';document.getElementById('musicTrack').textContent='♫ '+last.slice(3).replaceAll('-',' ')}
 function allowed(){return enabled&&!document.hidden&&!['ceremony','finished'].includes(phase)}
 function sync(){player.volume=Number(slider.value)/100*.65;if(allowed()){if(!player.getAttribute('src'))next();player.play().catch(()=>{button.textContent='♫ Start music';})}else player.pause()}
 player.onended=()=>{next();sync()};
 player.onerror=()=>{player.pause();enabled=false;button.textContent='♫ Try music again';button.setAttribute('aria-pressed','false');document.getElementById('musicTrack').textContent='The music could not be loaded.'};
 function silence(){for(const n of nodes){try{n.stop()}catch{}}nodes.clear()}
 function tone(note,time,length,volume=.13,type='triangle'){
  if(!enabled||document.hidden||!ctx||ctx.state!=='running')return;
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*2**((note-69)/12);g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(volume,time+.01);g.gain.exponentialRampToValueAtTime(.0001,time+length);o.connect(g);g.connect(master);nodes.add(o);o.onended=()=>{nodes.delete(o);o.disconnect();g.disconnect()};o.start(time);o.stop(time+length+.03);
 }
 button.onclick=async()=>{
  enabled=!enabled;
  if(enabled){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.connect(ctx.destination)}await ctx.resume();master.gain.value=Number(slider.value)/100*.5}catch{}sync()}
  else{player.pause();silence()}
  button.textContent=enabled?'♫ Music off':'♫ Music on';button.setAttribute('aria-pressed',String(enabled));
 };
 slider.oninput=()=>{player.volume=Number(slider.value)/100*.65;if(master)master.gain.value=Number(slider.value)/100*.5};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();sync()});
 window.addEventListener('pagehide',()=>{player.pause();silence();ctx?.close()});
 window.quizMusic={setPhase(value){if(phase===value)return;phase=value;sync()},drumroll(){if(!ctx)return;const t=ctx.currentTime;for(let i=0;i<18;i++)tone(45+i%3,t+i*.065,.06,.06+i*.003,'triangle')},celebrate(rank){if(!ctx)return;const t=ctx.currentTime;const notes=rank===1?[72,76,79,84,79,84]:[67,72,76,79];notes.forEach((n,i)=>tone(n,t+i*.14,.45));if(rank===1)[60,64,67,72].forEach(n=>tone(n,t+.85,1.5,.1))}};
})();
