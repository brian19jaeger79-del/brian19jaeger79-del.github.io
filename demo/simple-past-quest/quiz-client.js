const QUIZ_API="https://jaegers-escaperooms.netlify.app/api/quiz/",QUIZ_LAB="simple-past-quest";
/*royale*/const $=id=>document.getElementById(id);
let session=null,current=null,pending=false,lastKey='',offset=0;
try{session=JSON.parse(sessionStorage.getItem('grammarQuizSession.'+QUIZ_LAB));}catch{}
let profile={name:'',avatar:'🦄'};
try{profile={...profile,...JSON.parse(localStorage.getItem('grammarLabProfile.v1'))};}catch{}
const avatars=['🦄','🐉','🐷','🐹🪽','🐱','🐶','🦊','🐼','🦉','🐸','⚽','🏀','🏐','🏆','🏎️','🚀','🤖','🛸','🎮','👾','🎧','🎸','🎤','🎬','👻','👽','🧙','🧝','🔮','🪄','🏔️','🌊'];
if(!avatars.includes(profile.avatar))avatars.unshift(profile.avatar);
for(const avatar of avatars){const option=document.createElement('option');option.value=avatar;option.textContent=avatar;$('avatar').append(option)}
$('name').value=profile.name;$('avatar').value=profile.avatar;
$('joinCode').value=new URLSearchParams(location.search).get('room')??'';
if($('joinCode').value&&session&&session.code!==$('joinCode').value.toUpperCase()){session=null;try{sessionStorage.removeItem('grammarQuizSession.'+QUIZ_LAB)}catch{}}
function error(message){$('error').textContent=message}
function readProfile(){const name=$('name').value.trim();if(!name)throw new Error('Enter your name first.');return {name,avatar:$('avatar').value}}
async function call(route,body){
 const response=await fetch(QUIZ_API+route+(body?'':'?code='+session.code+'&lab='+QUIZ_LAB),{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.token}:{})},body:body?JSON.stringify({...body,lab:QUIZ_LAB}):undefined});
 const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'The game server cannot be reached.'),{code:data.code});return data;
}
function remember(){try{sessionStorage.setItem('grammarQuizSession.'+QUIZ_LAB,JSON.stringify(session));}catch{}}
async function enter(route){
 if(pending)return;pending=true;error('');$('create').disabled=$('join').disabled=true;
 try{
  const person=readProfile();
  session=await call(route,{...person,count:Number($('questionCount').value),topic:$('topic').value,kind:$('kind').value,level:Number($('level').value),duration:Number($('duration').value),code:$('joinCode').value.toUpperCase().trim()});
  remember();lastKey='';await refresh();
 }catch(e){error(e.message)}finally{pending=false;$('create').disabled=$('join').disabled=false}
}
$('create').onclick=()=>enter('create');$('join').onclick=()=>enter('join');
$('start').onclick=async()=>{if(pending)return;pending=true;$('start').disabled=true;try{await call('start',{code:session.code,host:session.host});await refresh()}catch(e){error(e.message)}finally{pending=false;$('start').disabled=false}};
function leave(){window.quizPodium?.cancel();window.quizMusic?.setPhase('setup');session=null;current=null;lastKey='';try{sessionStorage.removeItem('grammarQuizSession.'+QUIZ_LAB)}catch{}$('room').hidden=true;$('setup').hidden=false;error('')}
$('leave').onclick=()=>{if(confirm('Leave the room? Your score so far stays in this round.'))leave()};
$('again').onclick=leave;
$('copy').onclick=async()=>{const link=window.quizInviteLink(session.code);try{await navigator.clipboard.writeText(link);$('copy').textContent='Link copied ✓'}catch{error('Invite link: '+link)}};
async function kickPlayer(person){
 if(pending||!session?.host)return;
 if(!confirm('Remove “'+person.name+'” from this room?'))return;
 pending=true;error('');
 try{await call('kick',{code:session.code,host:session.host,player:person.id});await refresh()}
 catch(e){error(e.message)}finally{pending=false;document.querySelectorAll('.remove-player').forEach(b=>b.disabled=false)}
}
async function answer(choice){
 if(pending||current.phase!=='question'||current.answered)return;
 pending=true;const index=current.index;
 document.querySelectorAll('#choices button').forEach(b=>b.disabled=true);
 try{
  await call('answer',{code:session.code,index,choice});
  if(current.index===index){current.answered=true;$('answerStatus').textContent='Answer saved. The solution comes when the time is up.';document.querySelectorAll('#choices button')[choice]?.classList.add('selected')}
 }catch(e){error(e.message);await refresh()}finally{pending=false}
}
function paint(data){
 window.quizMusic?.setPhase(data.phase);
 current=data;offset=data.now-Date.now();$('room').hidden=false;$('setup').hidden=true;$('code').textContent=data.code;window.paintRoomQR(data.code,data.phase);
 $('lobbyHeader').hidden=data.phase!=='lobby';$('leave').hidden=data.phase!=='lobby';
 $('start').hidden=data.phase!=='lobby'||!session.host;
 $('start').disabled=data.players.length<2;
 const labels={lobby:'Waiting for the others. The host starts the round.',countdown:'Get ready!',question:'Choose exactly one answer.',feedback:'Solution · The next question is coming.',finished:'Round complete!'};
 $('status').textContent=labels[data.phase];
 $('answeredCount').textContent=data.answerCount+' / '+(data.kind==='royale'?data.alive:data.players.length)+' answers · When everyone has answered, the solution comes straight away.'+(data.kind==='royale'&&data.phase!=='lobby'?' · ❤️ '+data.alive+' still in the game':'');
 const me=data.players.find(p=>p.id===session.player);$('identity').textContent=me?me.avatar+' '+me.name:'';
 if(data.phase==='finished')$('finalScore').textContent=data.kind==='royale'?(me.out?'You were knocked out – but you scored '+me.score+' points. Rematch?':'🏆 You survived with '+me.lives+' '+(me.lives===1?'life':'lives')+' and '+me.score+' points!'):'Your result: '+me.score+' points · '+me.correct+' of '+data.total+' correct. Great that you played!';let rn=$('royaleNote');if(!rn){rn=document.createElement('p');rn.id='royaleNote';rn.className='royaleNote';$('answerStatus').after(rn)}rn.hidden=!(data.kind==='royale'&&me?.out&&data.phase!=='finished'&&data.phase!=='lobby');rn.textContent='💀 You are out of lives. Stay and watch who wins the Battle Royale!';
 const suspense=data.phase!=='lobby'&&data.phase!=='countdown'&&data.index>=data.total-2;
 if(data.phase!=='finished'){$('rankTitle').hidden=$('ranking').hidden=suspense;}
 $('rankingSuspense').hidden=!suspense||data.phase==='finished';
 $('rankTitle').textContent=data.phase==='lobby'?'Players':'Ranking';
 $('ranking').replaceChildren();
 let rank=0,previous=null;
 data.players.forEach((p,i)=>{if(data.kind==='royale'||p.score!==previous)rank=i+1;previous=p.score;const row=document.createElement('div');row.className='rank';const name=document.createElement('span');name.textContent=(data.phase==='lobby'?'':rank+'. ')+p.avatar+' '+p.name+(p.id===session.player?' (you)':'');const score=document.createElement('strong');score.textContent=data.phase==='lobby'?'ready':data.kind==='royale'?(p.out?'💀 out':'❤️'.repeat(p.lives)+'🖤'.repeat(3-p.lives))+' · '+p.score+' pts':p.score+' pts · '+p.correct+'/'+data.total;if(data.kind==='royale'&&p.out)row.classList.add('out');const actions=document.createElement('div');actions.className='rank-actions';actions.append(score);
 if(session.host&&data.phase!=='finished'&&p.id!==session.player){const remove=document.createElement('button');remove.className='remove-player';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+p.name+' from the room');remove.disabled=pending;remove.onclick=()=>kickPlayer(p);actions.append(remove)}
 row.append(name,actions);$('ranking').append(row)});
 $('finished').hidden=data.phase!=='finished';$('play').hidden=!['question','feedback','countdown'].includes(data.phase);
 const key=data.phase+':'+data.index;
 if(key!==lastKey){
  lastKey=key;$('reaction').hidden=true;$('choices').replaceChildren();$('answerStatus').textContent='';
  $('number').textContent=data.phase==='countdown'?'Starting in …':'Question '+(data.index+1)+' of '+data.total;
  $('question').hidden=!data.question;
  if(data.question){$('question').textContent=data.question.prompt;data.question.choices.forEach((choice,i)=>{const b=document.createElement('button');b.textContent=choice;b.onclick=()=>answer(i);$('choices').append(b)})}
  if(data.feedback)reaction(data.feedback);
  if(data.phase==='finished'){
   $('rankTitle').hidden=$('ranking').hidden=$('finished').hidden=true;
   window.quizPodium.start(data.players,()=>{$('rankTitle').hidden=$('ranking').hidden=$('finished').hidden=false});
  }
  if(data.review){const div=$('review').querySelector('div');div.replaceChildren();data.review.forEach((q,i)=>{const p=document.createElement('p');p.textContent=(i+1)+'. '+(()=>{let i=0;return q.prompt.replace(/___/g,()=>q.parts?.[i++]??q.answer)})();div.append(p)})}
 }
 document.querySelectorAll('#choices button').forEach(b=>b.disabled=data.phase!=='question'||data.answered||pending||(data.kind==='royale'&&!!data.players.find(p=>p.id===session.player)?.out));
 if(data.answered&&data.phase==='question')$('answerStatus').textContent='Answer saved. The solution is coming.';
 tick();
}
function tick(){
 if(!current)return;
 const end=current.phase==='countdown'?current.starts:current.phase==='feedback'?current.next:current.deadline;
 $('timeBar').style.width=current.phase==='question'?Math.max(0,Math.min(100,(end-Date.now()-offset)/(current.duration*1000)*100))+'%':'0%';
 const seconds=Math.max(0,Math.ceil((end-Date.now()-offset)/1000));
 $('timer').textContent=seconds+' s';$('timer').classList.toggle('urgent',seconds<=5&&current.phase==='question');
 if(current.phase==='question'&&!seconds)document.querySelectorAll('#choices button').forEach(b=>b.disabled=true);
}
let refreshing=false;
async function refresh(){
 if(!session||refreshing)return;refreshing=true;
 try{const activeSession=session;const data=await call('state');if(session!==activeSession)return;error('');paint(data)}catch(e){if(e.code==='REMOVED'){leave();$('joinCode').value='';}error(e.message)}finally{refreshing=false}
}
function pollDelay(){const c=current,now=Date.now()+offset,clamp=v=>Math.max(400,Math.min(6000,v));if(!c)return 2000;if(c.phase==='lobby')return 3000;if(c.phase==='countdown')return clamp(c.starts-now+250);if(c.phase==='question')return clamp(Math.min(3000,c.deadline-now+250));if(c.phase==='feedback')return clamp(c.next-now+250);return 3000}(function poll(){const phase=current?.phase;if(session&&phase!=='finished'&&!document.hidden)refresh();setTimeout(poll,pollDelay())})();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session)refresh()});
setInterval(tick,250);
refresh();

function reaction(feedback){
 const win=feedback.correct===1;
 const good=[['🚀','Grammar in orbit!'],['🏆','Bullseye!'],['🐉','Dragon-strong!'],['⚽','What a goal!'],['🦄','Magically solved!']];
 const bad=[['🛞','Grammar got a flat tyre.'],['🫠','That verb needs a holiday.'],['🚧','Sentence under construction.'],['🛸','That answer is still in space.'],['🐹','The hamster is still checking.']];
 const [icon,title]=(win?good:bad)[Math.floor(Math.random()*5)];
 const box=$('reaction');box.hidden=false;box.className=win?'win':'fail';
 box.querySelectorAll('.confetti').forEach(e=>e.remove());
 $('reactionIcon').textContent=icon;$('reactionTitle').textContent=feedback.correct===null?'Time’s up – next chance!':title;
 $('reactionPoints').textContent=win?'+'+feedback.points+' points ⚡':'0 points · Next question, new luck!';
 if(win)for(let i=0;i<24;i++){const piece=document.createElement('i');piece.className='confetti';piece.style.setProperty('--x',(i*4.2)+'%');piece.style.setProperty('--delay',(i%6*.13)+'s');piece.style.setProperty('--color',['#14855a','#d4f36b','#4b3fd9'][i%3]);box.append(piece)}
}

fetch('quiz-topics.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(topics=>{for(const t of topics){const option=document.createElement('option');option.value=t.id;option.textContent=t.label;$('topic').append(option)}}).catch(()=>error('The topic list could not be loaded. Please reload the page.'));
