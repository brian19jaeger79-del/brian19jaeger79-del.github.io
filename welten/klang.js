/* Klänge der Welten. Natur und Steampunk eigene Klänge; Zauberwald = Natur, Sonnenküste = Brandung und Möwen,
   Wolkenwelt = Wind und wenige Vögel, Verborgenes Tal = Wind, etwas Wasser, wenige Vögel und eine leise Harfe, Raumhafen = leises Maschinenbrummen. Alles wird im Browser erzeugt (keine Audiodateien).
   Galaxie behält den Sphärenklang aus index.html: dort liefern alle Funktionen hier null/false.
   Vor welten.js laden. Haken in index.html: bus(), start(), klick(), hover(), name(). */
(() => {
'use strict';
if(window.LGKlang)return;
const portal=document.getElementById('portal');
const welt=()=>{const w=portal?.dataset.welt;return {natur:'natur',steampunk:'steampunk','enchanted-forest':'natur','solarpunk-coast':'kueste','cloud-classroom':'wolken','hidden-valley':'tal','orbital-dock':'dock'}[w]||null};
const draussen=w=>w==='natur'||w==='kueste'||w==='wolken'||w==='tal';
const zz=(a,b)=>a+Math.random()*(b-a), hz=m=>440*Math.pow(2,(m-69)/12);
let quellen=[],uhr=0;

/* ---------- Bausteine ---------- */
function rauschen(ctx,sek,rosa){
 const sr=ctx.sampleRate,n=Math.floor(sr*sek),x=Math.floor(sr*.5),b=ctx.createBuffer(2,n,sr);
 for(let c=0;c<2;c++){
  const d=b.getChannelData(c),r=new Float32Array(n+x);let p0=0,p1=0,p2=0;
  for(let i=0;i<n+x;i++){const w=Math.random()*2-1;if(rosa){p0=.99765*p0+w*.099046;p1=.963*p1+w*.2965164;p2=.57*p2+w*1.0526913;r[i]=(p0+p1+p2+w*.1848)*.22}else r[i]=w*.6}
  for(let i=0;i<n;i++)d[i]=i<x?r[i]*Math.sqrt(i/x)+r[n+i]*Math.sqrt(1-i/x):r[i]; // nahtlose Schleife
 }
 return b;
}
function bach(ctx){ // Plätschern: viele kleine Blasen, deren Ton leicht ansteigt
 const sr=ctx.sampleRate,n=Math.floor(sr*9),b=ctx.createBuffer(2,n,sr),L=b.getChannelData(0),R=b.getChannelData(1);
 for(let k=0;k<1250;k++){
  const f0=380*Math.pow(6.2,Math.random()**1.5),dauer=zz(.018,.075)*Math.sqrt(900/f0+.35),len=Math.floor(sr*dauer),s=Math.floor(Math.random()*n),v=zz(.03,.2)*Math.pow(500/f0,.3),p=Math.random(),l=Math.cos(p*1.57),r=Math.sin(p*1.57),st=zz(.05,.42);
  let ph=0;for(let i=0;i<len;i++){const q=i/len;ph+=6.28318*f0*(1+st*q)/sr;const a=Math.sin(ph)*v*Math.min(1,q*14)*Math.exp(-q*4.2)*(1-q),j=(s+i)%n;L[j]+=a*l;R[j]+=a*r}
 }
 return b;
}
function dauerton(ctx,puffer,ziel,kette,vol){
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=puffer;s.loop=true;let k=s;
 for(const [art,f,q] of kette){const x=ctx.createBiquadFilter();x.type=art;x.frequency.value=f;x.Q.value=q;k.connect(x);k=x}
 g.gain.value=vol;k.connect(g).connect(ziel);s.start(0,Math.random()*puffer.duration);quellen.push(s);return {g,filter:k};
}
function schwanken(ctx,param,sek,hub){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=1/sek;g.gain.value=hub;o.connect(g).connect(param);o.start();quellen.push(o)}
function platz(ctx,b,pan,trocken,hall){ // fester Ort im Raum
 const e=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain(),t=ctx.createGain(),h=ctx.createGain();
 if(p.pan)p.pan.value=pan;t.gain.value=trocken;h.gain.value=hall;e.connect(p);p.connect(t).connect(b.input);p.connect(h).connect(b.raum);return e;
}
function pfiff(ctx,ziel,t,punkte,vol,ober=.05,zittern=0){ // Tonhöhenverlauf [[Zeit,Hz],…]
 const o=ctx.createOscillator(),g=ctx.createGain(),ende=punkte[punkte.length-1][0],o2=ctx.createOscillator(),g2=ctx.createGain();
 for(const [q,m] of [[o,1],[o2,2]]){q.frequency.setValueAtTime(punkte[0][1]*m,t);for(const [z,f] of punkte.slice(1))q.frequency.linearRampToValueAtTime(f*m,t+z)}
 if(zittern){const v=ctx.createOscillator(),vg=ctx.createGain();v.frequency.value=zz(24,34);vg.gain.value=zittern;v.connect(vg).connect(o.frequency);v.start(t);v.stop(t+ende+.05)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,ende*.3));g.gain.setValueAtTime(vol*.85,t+ende*.6);g.gain.linearRampToValueAtTime(0,t+ende);
 g2.gain.value=ober;o.connect(g);o2.connect(g2).connect(g);g.connect(ziel);for(const q of [o,o2]){q.start(t);q.stop(t+ende+.03)}
}
function zupf(ctx,ziel,t,f,vol,dauer,teile){
 for(const [m,v,d] of teile){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*v,t+.004);g.gain.exponentialRampToValueAtTime(.00001,t+dauer*d);o.connect(g).connect(ziel);o.start(t);o.stop(t+dauer*d+.02)}
}
function stoss(ctx,puffer,ziel,t,art,f,q,vol,an,ab,fEnde){
 const s=ctx.createBufferSource(),x=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=puffer;x.type=art;x.Q.value=q;x.frequency.setValueAtTime(f,t);if(fEnde)x.frequency.exponentialRampToValueAtTime(fEnde,t+an+ab);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+an);g.gain.exponentialRampToValueAtTime(.00001,t+an+ab);s.connect(x).connect(g).connect(ziel);s.start(t,Math.random()*(puffer.duration-an-ab-.1));s.stop(t+an+ab+.05);
}

/* ---------- Natur: Bach, Wind, Vögel, vereinzelt ein warmer Holzton ---------- */
function natur(ctx,b,t0){
 const rosa=rauschen(ctx,7,true),art=b.welt;
 if(art==='kueste')for(const [s,v] of [[9.7,.03],[13.3,.022]]){const w=dauerton(ctx,rosa,b.input,[['highpass',160,.4],['lowpass',1500,.3]],v);schwanken(ctx,w.g.gain,s,v*.8);schwanken(ctx,w.filter.frequency,s,620)} // zwei Wellenschläge, die sich überlagern
 if(art==='natur'||art==='tal'){const wasser=dauerton(ctx,bach(ctx),b.input,[['highpass',420,.4],['lowpass',3000,.3]],art==='tal'?.016:.026);schwanken(ctx,wasser.g.gain,29,.008)} // nur noch ein ferner Bach
 const w=dauerton(ctx,rosa,b.input,[['bandpass',1150,.45]],.003);schwanken(ctx,w.g.gain,7.3,.001);
 const wind=dauerton(ctx,rosa,b.input,[['highpass',220,.5],['bandpass',420,.7]],.013);schwanken(ctx,wind.g.gain,17,.007);schwanken(ctx,wind.g.gain,11.3,.004);schwanken(ctx,wind.filter.frequency,23,130);
 const amsel=platz(ctx,b,-.55,1.05,.8),meise=platz(ctx,b,.6,.85,.7),spatz=platz(ctx,b,.2,.8,.9),amsel2=platz(ctx,b,.8,.36,1.2),kuckuck=platz(ctx,b,-.8,.24,1.2),specht=platz(ctx,b,.45,.18,1.1),holz=platz(ctx,b,-.1,.9,1.1);
 function flöte(z,t,v,lage){let k=t;const n=4+Math.floor(Math.random()*4);
  for(let i=0;i<n;i++){const f=lage*[1,1.125,1.26,1.335,1.5,1.68][Math.floor(Math.random()*6)],d=zz(.09,.24);pfiff(ctx,z,k,[[0,f*zz(.93,1.03)],[d*.4,f*zz(1,1.09)],[d,f*zz(.88,1.02)]],v*zz(.7,1),.05,Math.random()<.25?70:0);k+=d+zz(.025,.11)}
  for(let i=0,m=Math.floor(zz(2,6));i<m;i++){const f=zz(3900,5200);pfiff(ctx,z,k,[[0,f],[.03,f*1.14],[.055,f*.86]],v*.33);k+=.075}
  return k-t}
 const stimmen=[
  [t0+1.6,()=>zz(6.5,12),t=>flöte(amsel,t,.03,1850)],
  [t0+5.2,()=>zz(11,21),t=>{const f=zz(3900,4300),n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++){pfiff(ctx,meise,t+i*.33,[[0,f],[.11,f*.985]],.014);pfiff(ctx,meise,t+i*.33+.15,[[0,f*.76],[.12,f*.75]],.015)}}],
  [t0+3.3,()=>zz(5,13),t=>{for(let i=0,k=t,n=2+Math.floor(Math.random()*4);i<n;i++){const f=zz(3300,4200);pfiff(ctx,spatz,k,[[0,f*1.05],[.02,f*1.3],[.06,f*.84]],.012*zz(.6,1));k+=zz(.14,.32)}}],
  [t0+9,()=>zz(9,17),t=>flöte(amsel2,t,.026,2150)],
  [t0+17,()=>zz(38,64),t=>{for(let i=0,n=3+Math.floor(Math.random()*3);i<n;i++){pfiff(ctx,kuckuck,t+i*1.28,[[0,668],[.05,690],[.19,672]],.032,.03);pfiff(ctx,kuckuck,t+i*1.28+.34,[[0,548],[.06,556],[.3,545]],.032,.03)}}],
  [t0+31,()=>zz(45,80),t=>{for(let i=0;i<13;i++)stoss(ctx,rosa,specht,t+i*(.047+i*.0009),'bandpass',980,5,.16*(1-i*.05),.001,.045)}],
  [t0+4.4,()=>zz(5.2,9.5),t=>{const l=[60,62,64,67,69,72,74],i=Math.floor(Math.random()*l.length);const ton=(m,z,v)=>zupf(ctx,holz,z,hz(m),v,2.6,[[1,1,1],[2,.12,.5],[4.2,.05,.1]]);ton(l[i],t,.016);if(Math.random()<.45)ton(l[(i+2)%l.length],t+zz(.28,.5),.011)}]
 ];
 if(art==='tal'){
  // wenige, ferne Vögel; dazu ab und zu ein paar Harfentöne (pentatonisch, zufällig auf- oder absteigend)
  const harfe=platz(ctx,b,.15,.7,1.5),noten=[50,57,62,64,66,69,71,74,76,78,81],klang=[[1,1,1],[2,.3,.6],[3,.12,.4],[4.01,.05,.25]];
  const lauf=t=>{const n=3+Math.floor(Math.random()*4),auf=Math.random()<.65;let i=Math.floor(Math.random()*4)+(auf?0:5),k=t;for(let j=0;j<n;j++){zupf(ctx,harfe,k,hz(noten[Math.max(0,Math.min(10,i))]),.017*zz(.75,1),3.6,klang);k+=zz(.26,.42);i+=(auf?1:-1)*(Math.random()<.3?2:1)}};
  return (s=>bis=>{for(const x of s)while(x[0]<bis){x[2](x[0]);x[0]+=x[1]()}})([[t0+2.2,()=>zz(13,24),lauf],[t0+7,()=>zz(12,24),t=>flöte(amsel2,t,.024,2150)],[t0+12,()=>zz(17,34),stimmen[1][2]],[t0+4.5,()=>zz(10,21),t=>flöte(amsel,t,.014,1850)]]);
 }
 if(art!=='natur'){
  const moewe=(z,v)=>t=>{for(let i=0,k=t,n=2+Math.floor(Math.random()*4);i<n;i++){const f=zz(1150,1450);pfiff(ctx,z,k,[[0,f*.8],[.07,f*1.16],[.2,f],[.34,f*.72]],v*(1-i*.12),.3,14);k+=zz(.36,.5)}};
  stimmen.splice(0,4,[t0+3,()=>zz(13,26),moewe(amsel2,.011)],[t0+10,()=>zz(19,38),moewe(kuckuck,.012)]);stimmen.splice(2,2);
  if(art==='wolken')stimmen.push([t0+6,()=>zz(9,18),t=>flöte(meise,t,.016,2050)]);
 }
 return bis=>{for(const s of stimmen)while(s[0]<bis){s[2](s[0]);s[0]+=s[1]()}};
}

/* ---------- Steampunk: vor allem Uhrwerk und Stadt; Harmonium nur als Hauch, die Spieluhr nur kurz alle gut zwei Minuten ---------- */
const TAKTE=[[55,59,62,67],[52,55,59,64],[57,60,64,69],[50,54,60,66],[55,59,62,67],[47,54,59,62],[48,55,60,64],[50,54,57,60],[52,55,59,64],[47,54,59,62],[48,55,60,64],[55,59,62,67],[57,60,64,69],[50,54,60,66],[55,59,62,67],[55,59,62,67]];
const WEISE=[[[74,0],[79,2]],[[83,0],[79,2]],[[84,0],[83,1.5],[81,2]],[[78,0],[81,2]],[[83,0],[86,2]],[[86,0],[83,1],[78,2]],[[88,0],[86,1.5],[84,2]],[[81,0]],[[79,0],[83,1],[88,2]],[[86,0],[83,2]],[[84,0],[88,1],[91,2]],[[86,0],[83,2]],[[84,0],[83,1.5],[81,2]],[[78,0],[81,1],[84,2]],[[79,0]],[[79,0],[83,1],[86,2]]];
function dampf(ctx,b,t0){
 const S=.74,rosa=rauschen(ctx,6,true),hell=rauschen(ctx,3,false);
 const stadt=dauerton(ctx,rosa,b.input,[['highpass',90,.5],['lowpass',320,.4]],.006);schwanken(ctx,stadt.g.gain,19,.0025);
 const dose=platz(ctx,b,.18,.85,.95),harm=platz(ctx,b,-.2,1.25,.7),bass=platz(ctx,b,-.1,1,.3),werk=platz(ctx,b,-.38,.65,.3),fern=platz(ctx,b,.72,.05,.34),schmied=platz(ctx,b,.5,.1,.55),gasse=platz(ctx,b,0,.3,.6),ventil=platz(ctx,b,-.75,.28,.5),turm=platz(ctx,b,-.6,.14,1);
 const luft=ctx.createBiquadFilter(),balg=ctx.createGain();luft.type='lowpass';luft.frequency.value=820;luft.Q.value=.5;balg.gain.value=1;schwanken(ctx,balg.gain,.21,.09);luft.connect(balg).connect(harm);
 const DOSE=[[1,1,1],[2.01,.16,.55],[3.03,.1,.3],[6.3,.07,.07]];
 let schlag=0;
 function takt(t){
  // 64 Takte je Runde: Takt 4–11 kurze Melodie, sonst nur Uhrwerk mit wenigen langen Akkorden und Einzeltönen
  const z=schlag%3,n=Math.floor(schlag/3)%64,lied=n>=4&&n<12,i=lied?n+4:[0,8,10,12][(n>>3)%4],akk=TAKTE[i];
  // Uhrwerk: tick, tack, tack
  stoss(ctx,hell,werk,t,'bandpass',z?1750:2350,6,.075,.0008,.022);zupf(ctx,werk,t,z?270:330,.006,.06,[[1,1,1]]);
  stoss(ctx,hell,werk,t+S/2,'bandpass',3300,7,.016,.0008,.013);
  if(z===0&&(lied||n%8===0)){
   const lang=lied?S*3.4:S*9,v=lied?.0021:.0024;
   akk.slice(1).forEach((m,k)=>{for(const d of [-5,5]){const o=ctx.createOscillator(),g=ctx.createGain(),h=v-k*.0004;o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=d;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(h,t+lang*.28);g.gain.setValueAtTime(h,t+lang*.55);g.gain.linearRampToValueAtTime(0,t+lang);o.connect(g).connect(luft);o.start(t);o.stop(t+lang+.05)}});
  }
  if(lied){for(const [m,p] of WEISE[i])if(p===z)zupf(ctx,dose,t+zz(0,.014),hz(m),.0125*zz(.82,1),2.3,DOSE)}
  else if(n>14&&n%8===5&&z===0)zupf(ctx,dose,t+zz(0,.015),hz(akk[1+(n>>3)%3]+24),.008,2.6,DOSE);
  if(z===0&&n===32)for(const k of [0,1])zupf(ctx,turm,t+k*S*3,196,.05,5.5,[[.5,.45,1],[1,.8,.8],[1.19,.3,.6],[1.5,.24,.5],[2,.5,.55],[2.74,.14,.3],[4.1,.06,.15]]);
  schlag++;
 }
 let zeit=t0+.6;
 const extras=[
  [t0+11,()=>zz(17,31),t=>stoss(ctx,hell,ventil,t,'bandpass',4600,.6,.045,.22,1.7,2300)],
  // ferne Schmiede: zwei bis vier Schläge
  [t0+19,()=>zz(24,46),t=>{for(let i=0,k=t,n=2+Math.floor(Math.random()*3);i<n;i++){stoss(ctx,hell,schmied,k,'bandpass',2900,4,.05,.0008,.03);zupf(ctx,schmied,k,1480,.016*zz(.7,1),.8,[[1,1,1],[1.51,.5,.6],[2.37,.35,.4]]);k+=zz(.62,.7)}}],
  // Pferdekutsche auf Pflaster: kommt näher und verschwindet wieder
  [t0+38,()=>zz(55,95),t=>{for(let i=0;i<26;i++){const v=Math.sin(Math.PI*(i+1)/27)**2,k=t+Math.floor(i/2)*.56+(i%2)*.21+zz(-.012,.012);stoss(ctx,rosa,gasse,k,'bandpass',i%2?760:940,4.5,.34*v*zz(.8,1),.001,.05)}}],
  [t0+26,()=>zz(52,78),t=>{let k=t,p=.46;for(let i=0;i<20;i++){const v=Math.sin(Math.PI*(i+1)/21);stoss(ctx,rosa,fern,k,'bandpass',i%4?620:480,.9,(i%4?.33:.48)*v,.02,.17);k+=p;p=Math.max(.25,p*.955)}}],
  [t0+58,()=>zz(80,120),t=>{for(const [a,d] of [[0,.5],[.72,1.25]])for(const f of [392,493.9,587.3])pfiff(ctx,fern,t+a,[[0,f*.94],[.12,f],[d*.8,f],[d,f*.95]],.03,.18)}]
 ];
 return bis=>{while(zeit<bis){takt(zeit);zeit+=S}for(const s of extras)while(s[0]<bis){s[2](s[0]);s[0]+=s[1]()}};
}

/* ---------- Raumhafen: tiefes, leises Brummen, ferne Druckluft, vereinzelt Metall und ein Funkton ---------- */
function dock(ctx,b,t0){
 const rosa=rauschen(ctx,7,true),hell=rauschen(ctx,3,false),tief=ctx.createGain();tief.gain.value=.006;tief.connect(b.input);schwanken(ctx,tief.gain,23,.002);
 for(const [f,v] of [[55,1],[82.6,.55],[110.4,.3]]){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g).connect(tief);o.start();quellen.push(o)}
 const luft=dauerton(ctx,rosa,b.input,[['highpass',70,.5],['lowpass',420,.4]],.009);schwanken(ctx,luft.g.gain,17,.003);
 const links=platz(ctx,b,-.6,.3,.9),rechts=platz(ctx,b,.65,.25,1),mitte=platz(ctx,b,.1,.35,1);
 const extras=[
  [t0+5,()=>zz(11,23),t=>stoss(ctx,hell,links,t,'bandpass',3600,.6,.05,.25,1.9,1500)],
  [t0+9,()=>zz(16,34),t=>{for(const k of [0,zz(.35,.6)])zupf(ctx,rechts,t+k,196,.03,2.4,[[1,1,1],[1.62,.6,.7],[2.73,.35,.5],[4.4,.15,.3]])}],
  [t0+14,()=>zz(21,40),t=>{for(const [k,f] of [[0,784],[.17,1047]])zupf(ctx,mitte,t+k,f,.012,.5,[[1,1,1],[2,.12,.5]])}],
  [t0+22,()=>zz(35,60),t=>stoss(ctx,rosa,rechts,t,'lowpass',240,.6,.2,2.6,3.4,520)]
 ];
 return bis=>{for(const s of extras)while(s[0]<bis){s[2](s[0]);s[0]+=s[1]()}};
}

/* ---------- Anschluss an die Startseite ---------- */
function bus(ctx,ziel){
 const w=welt();if(!w)return null;
 const aus=ctx.createGain(),input=ctx.createGain(),raum=ctx.createConvolver(),nass=ctx.createGain(),n=Math.floor(ctx.sampleRate*(draussen(w)?1.9:2.8)),ir=ctx.createBuffer(2,n,ctx.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const q=i/n;l+=(Math.random()*2-1-l)*(.75-.55*q);d[i]=l*Math.pow(1-q,3.2)}}
 raum.buffer=ir;nass.gain.value=draussen(w)?.75:.85;const pegel=ctx.createGain();pegel.gain.value=draussen(w)?.95:1.35;input.connect(pegel);raum.connect(nass).connect(pegel);pegel.connect(aus).connect(ziel);
 return {bus:aus,input,raum,welt:w};
}
function stop(){clearInterval(uhr);uhr=0;const alt=quellen;quellen=[];setTimeout(()=>alt.forEach(q=>{try{q.stop()}catch(e){}}),1900)}
const bauen=(ctx,b,t)=>(draussen(b.welt)?natur:b.welt==='dock'?dock:dampf)(ctx,b,t);
function start(ctx,b,wach){
 if(!b.welt)return false;
 const plan=bauen(ctx,b,ctx.currentTime);plan(ctx.currentTime+1.6);
 uhr=setInterval(()=>{if(wach())plan(ctx.currentTime+1.6)},450);return true;
}
let kratz=null;
function knacks(ctx,ziel,f,q,v,ab){kratz||=rauschen(ctx,1.2,false);stoss(ctx,kratz,ziel,ctx.currentTime,'bandpass',f,q,v,.001,ab)}
const kurz=(ctx,a,b,d,v,z=0)=>{const t=ctx.currentTime+z,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.02)};
function klick(ctx,an){
 const w=welt();if(!w||w==='dock')return false;if(!an||!ctx)return true;
 if(draussen(w)){zupf(ctx,ctx.destination,ctx.currentTime,392,.06,.3,[[1,1,1],[3.9,.2,.2]]);kurz(ctx,620,1350,.075,.035,.07)}
 else{knacks(ctx,ctx.destination,2100,3,.16,.03);zupf(ctx,ctx.destination,ctx.currentTime+.035,1245,.026,.5,[[1,1,1],[2.76,.45,.5],[5.4,.2,.2]])}
 return true;
}
function hover(ctx,an){
 const w=welt();if(!w||w==='dock')return false;if(!an)return true;
 if(draussen(w))kurz(ctx,780,1180,.05,.016);else knacks(ctx,ctx.destination,3000,8,.07,.018);
 return true;
}
window.LGKlang={art:welt,bus,start,stop,klick,hover,name:()=>({natur:'Naturklänge',steampunk:'Klang der Dampfstadt',kueste:'Meeresrauschen',wolken:'Wind und Vögel',tal:'Wind und Harfe',dock:'Klang des Raumhafens'})[welt()]||null,
 _probe:(ctx,sek)=>{const b=bus(ctx,ctx.destination);b.bus.gain.value=.9;bauen(ctx,b,0)(sek)}};
})();
