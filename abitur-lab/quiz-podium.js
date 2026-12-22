/*royale*/(()=>{
 const $=id=>document.getElementById(id);let timers=[],done=null;
 function groups(players){const royale=players.some(p=>'lives' in p),sorted=royale?[...players]:[...players].sort((a,b)=>b.score-a.score),result=[];let previous=null,rank=0;
  sorted.forEach((p,i)=>{if(royale||p.score!==previous){rank=i+1;previous=p.score}if(rank<=3){let g=result.find(g=>g.rank===rank);if(!g){g={rank,players:[]};result.push(g)}g.players.push(p)}});return result.reverse();
 }
 function cancel(){window.quizVoice?.stop();timers.forEach(clearTimeout);timers=[];done=null;$('ceremony').hidden=true;window.quizMusic?.setPhase('setup')}
 function finish(){timers.forEach(clearTimeout);timers=[];$('podiumTitle').textContent='🎉 A round of applause!';$('podiumStatus').textContent='All results are now below the podium.';$('podiumSkip').hidden=true;$('podiumParticles').replaceChildren();window.quizMusic?.setPhase('finished');const cb=done;done=null;cb?.()}
 function reveal(group,speak=true){
  const card=$('podiumRank'+group.rank);card.classList.add('revealed');card.removeAttribute('aria-label');card.replaceChildren();
  const medal=document.createElement('div');medal.className='podium-medal';medal.textContent=['','🥇','🥈','🥉'][group.rank];card.append(medal);
  const title=document.createElement('h3');title.textContent='Place '+group.rank;card.append(title);
  group.players.forEach(p=>{const person=document.createElement('p');person.className='podium-person';const avatar=document.createElement('span');avatar.className='podium-avatar';avatar.textContent=p.avatar;const name=document.createElement('strong');name.textContent=p.name;person.append(avatar,name);card.append(person)});
  const score=document.createElement('p');score.textContent=group.players[0].score+' points'+(group.players.length>1?' · shared place':'');card.append(score);
  $('podiumTitle').textContent=group.rank===1?'🏆 Master Class!':group.rank===2?'🎊 Awesome!':'🎊 Great!';$('podiumStatus').textContent=group.players.map(p=>p.name).join(' & ');
  window.quizMusic?.celebrate(group.rank);if(speak)window.quizVoice?.announce(group.rank);
  for(let i=0;i<(group.rank===1?65:25);i++){const bit=document.createElement('i');bit.className='podium-confetti';bit.style.left=(i*37%100)+'%';bit.style.background=['#ffe38a','#ff9bd5','#9ff5ce','#a7c6ff'][i%4];bit.style.animationDelay=(i%8*.08)+'s';$('podiumParticles').append(bit);timers.push(setTimeout(()=>bit.remove(),4500))}
 }
 let lastGroups=[];
 function start(players,callback){cancel();done=callback;lastGroups=groups(players);$('ceremony').hidden=false;$('podiumSkip').hidden=false;$('podiumTitle').textContent='✨ The grand finale';$('podiumStatus').textContent='Who made it onto the podium?';$('podiumParticles').replaceChildren();$('podiumCards').replaceChildren();
  // Stable visual order: silver – gold – bronze; reveal in reverse rank order.
  for(const rank of [2,1,3]){if(!lastGroups.some(g=>g.rank===rank))continue;const card=document.createElement('div');card.id='podiumRank'+rank;card.className='podium-card podium-'+rank;card.textContent='?';card.setAttribute('aria-label','Podium place not revealed yet');$('podiumCards').append(card)}
  window.quizMusic?.setPhase('ceremony');
  lastGroups.forEach((g,i)=>{const at=1800+i*3600;timers.push(setTimeout(()=>{$('podiumTitle').textContent='And in place '+g.rank+' …';$('podiumStatus').textContent='🥁 Drum roll!';window.quizMusic?.drumroll()},at));timers.push(setTimeout(()=>reveal(g),at+1400))});
  timers.push(setTimeout(finish,1800+lastGroups.length*3600+1800));
  $('ceremony').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 }
 $('podiumSkip').onclick=()=>{timers.forEach(clearTimeout);timers=[];lastGroups.forEach(g=>reveal(g,false));finish()};
 window.quizPodium={start,cancel,groups};
})();
