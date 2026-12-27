/* Mr. Jaeger's Lerngalaxie – Bildwelten: Zauberwald, Raumhafen, Sonnenküste, Wolkenwelt.
   Aufbau jeder Welt: oben Orbit (Kopfbereich), Mitte ruhiger Verlauf für die Karten, unten Oberfläche (Fußzeile).
   Beide Szenen rechnen in Bildpunkten der Originalbilder (2576 breit) und werden als Ganzes skaliert – alle Orte unten sind also
   direkt am Bild ablesbar. Bewegt werden ausschließlich transform und opacity.
   Bilder: /assets/themes/<welt>/…   Eingeschaltet wird alles von welten.js über LGBildwelten.zeige(welt). */
(() => {
'use strict';
const portal=document.getElementById('portal');
if(!portal||window.LGBildwelten)return;
const ORT=new URL('../assets/themes/',document.currentScript.src).href,B=2576;
const ruhe=matchMedia('(prefers-reduced-motion: reduce)');
const zz=(a,b)=>a+Math.random()*(b-a),lin=(a,b,p)=>a+(b-a)*p;

/* ================= Bausteine ================= */
let S=null; // laufende Szene: {welt, teile:{oben,unten}, anims, uhren}
function kasten(eltern,klasse,x=0,y=0,b,h){
 const d=document.createElement('div');d.className=klasse;d.style.left=x+'px';d.style.top=y+'px';
 if(b!=null)d.style.width=b+'px';if(h!=null)d.style.height=h+'px';eltern.append(d);return d;
}
/* Fehlt eine Datei, verschwindet nur dieses Bild; darunter bleibt der CSS-Verlauf der Welt stehen. */
function bild(eltern,datei,x=0,y=0,b,h,klasse=''){
 const i=new Image();i.alt='';i.decoding='async';i.draggable=false;i.className=klasse;
 i.style.left=x+'px';i.style.top=y+'px';if(b!=null)i.style.width=b+'px';if(h!=null)i.style.height=h+'px';
 i.onerror=()=>{i.dataset.fehlt='1';i.remove()};i.src=ORT+datei;eltern.append(i);return i;
}
/* Bewegung über die Web Animations API. still = Stelle (0–1), die bei „Bewegung reduzieren“ stehen bleibt. */
function bewege(el,bilder,dauer,o={}){
 const ort=el.closest('.nw-orbit')?'oben':'unten';
 const a=el.animate(bilder,{duration:dauer*1000,iterations:o.mal||Infinity,delay:-(o.start||0)*dauer*1000,direction:o.hin?'alternate':'normal',easing:o.kurve||'linear',fill:'both'});
 if(ruhe.matches){a.pause();a.currentTime=(o.still??.5)*dauer*1000}
 else{S.anims[ort].add(a);if(!sichtbar[ort]||document.hidden)a.pause();a.onfinish=a.oncancel=()=>S?.anims[ort].delete(a)}
 return a;
}
const pfad=(f,n=40)=>Array.from({length:n+1},(_,i)=>f(i/n));
const T=(x,y,s=1,r=0,o)=>{const k={transform:`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${typeof s==='number'?s.toFixed(3):s})`};if(o!=null)k.opacity=o;return k};
/* Zeitschaltung der kleinen Zustandsautomaten; wartet, solange die Szene nicht zu sehen ist. */
function spaeter(fn,sek,ort='unten'){
 const meine=S;if(ruhe.matches)return;
 const id=setTimeout(()=>{meine.uhren.delete(id);if(S!==meine)return;if(!sichtbar[ort]||document.hidden)spaeter(fn,.8,ort);else fn()},sek*1000);meine.uhren.add(id);
}
/* Zwei Haltungen, die per kurzem Überblenden wechseln (220 ms). zeige(true) = zweite Haltung */
function haltungen(eltern,a,b,breite,hoehe){
 const d=kasten(eltern,'nw-paar',0,0,breite,hoehe),i=bild(d,a,0,0,breite,hoehe,'nw-a'),j=bild(d,b,0,0,breite,hoehe,'nw-b');
 i.addEventListener('error',()=>d.remove());
 return {d,i,j,zeige:an=>{if(!j.dataset.fehlt&&j.complete)d.classList.toggle('zwei',an)}};
}
/* Fließendes Wasser: derselbe Bildausschnitt zweimal, halb versetzt, wandert ein Stück in Fließrichtung und blendet weich um */
function wasser(eltern,datei,[x,y,b,h],dx,dy,dauer){
 for(const p of [0,.5]){const i=bild(eltern,datei,x,y,b,h);bewege(i,[T(-dx/2,-dy/2,1,0,0),T(0,0,1,0,1),T(dx/2,dy/2,1,0,0)],dauer,{start:p,still:p?0:.5})}
}
/* Feine Lichtpunkte des Bildes leuchten in zwei Gruppen abwechselnd auf */
function funkeln(eltern,muster,[x,y,b,h],dauer,{dx=0,von=.05,bis=1}={}){
 [1,2].forEach(n=>{const i=bild(eltern,muster.replace('%',n),x,y,b,h);bewege(i,[T(-dx,0,1,0,n===1?von:bis),T(dx,0,1,0,n===1?bis:von)],dauer*(n===1?1:1.23),{hin:true,kurve:'ease-in-out',start:n*.31,still:.4})});
}
function licht(eltern,x,y,r,farbe,dauer,{von=.15,bis=1,blinkt=false}={}){
 const d=kasten(eltern,'nw-licht',x-r,y-r,2*r,2*r);d.style.setProperty('--f',farbe);
 bewege(d,blinkt?[{opacity:von},{opacity:von,offset:.58},{opacity:bis,offset:.66},{opacity:bis,offset:.76},{opacity:von,offset:.86},{opacity:von}]:[{opacity:von},{opacity:bis,offset:.45},{opacity:lin(von,bis,.55),offset:.7},{opacity:von}],dauer,{start:Math.random(),still:blinkt?.7:.45});return d;
}
function nebel(eltern,x,y,b,h,weg,dauer,deck){
 const i=bild(eltern,'gemeinsam/nebel.webp',x,y,b,h);bewege(i,[T(-weg,0,1,0,deck*.55),T(0,-h*.03,1,0,deck),T(weg,0,1,0,deck*.5)],dauer,{hin:true,kurve:'ease-in-out',start:Math.random()});
}
/* Wolkendecke, die über die Planetenscheibe zieht: wirkt wie eine langsame Drehung */
function drehung(eltern,x,y,r,dauer,deck){
 const s=kasten(eltern,'nw-scheibe',x-r,y-r,2*r,2*r),b=4*r;s.style.opacity=deck;
 const z=kasten(s,'nw-zug',0,0,2*b,2*r);for(const k of [0,1])bild(z,'gemeinsam/wolkenband.webp',k*b,0,b+1,2*r);
 bewege(z,[T(-b,0),T(0,0)],dauer,{still:.3});
}
/* Möwe: gleitet, schlägt dann einige Male mit den Flügeln, gleitet weiter */
function moewe(eltern,quelle,{gross,dauer,start,ri=1,y,steig=0,bogen=26,xa=-260,xe=2840,deck=1}){
 const w=kasten(eltern,'nw-flug',0,0,310,270);w.style.transformOrigin='58% 48%';
 const h=haltungen(w,quelle+'gull-glide.png',quelle+'gull-flap.png',310,270);
 const a=ri>0?xa:xe,e=ri>0?xe:xa;
 bewege(w,pfad(p=>T(lin(a,e,p)-180,y+steig*(p-.5)+Math.sin(p*9+start*20)*bogen-130,`${(ri*gross).toFixed(3)},${gross}`,(ri*steig*.012)+Math.cos(p*9+start*20)*3*ri,deck),48),dauer,{start,still:start||.5});
 const schlag=n=>{if(n<=0){h.zeige(false);spaeter(()=>schlag(2*Math.round(zz(2,5))),zz(1.8,4.6),ort);return}h.zeige(n%2===0);spaeter(()=>schlag(n-1),.25,ort)};
 const ort=eltern.closest('.nw-orbit')?'oben':'unten';spaeter(()=>schlag(6),zz(.3,3),ort);
}
/* Hase: sitzt, schaut sich um und hoppelt dann ein Stück; an den Enden dreht er um */
function hase(eltern,quelle,{x0,x1,y,gross}){ // y(x) = Boden
 const w=kasten(eltern,'nw-tier',0,0,300,232);w.style.transformOrigin='50% 96%';
 kasten(w,'nw-schatten',62,206,176,26);
 const huepf=kasten(w,'nw-ganz'),dreh=kasten(huepf,'nw-ganz nw-dreh'),h=haltungen(dreh,quelle+'hare-idle.png',quelle+'hare-hop.png',300,232);h.i.style.transform='scaleX(-1)';
 let x=lin(x0,x1,.35),ri=1;const gr=()=>gross(x),setz=()=>T(x-150,y(x)-224,gr());w.style.transform=setz().transform;
 function sitzen(){
  h.zeige(false);if(Math.random()<.3)spaeter(()=>{ri=-ri;dreh.style.transform=`scaleX(${ri})`},zz(1,2));
  spaeter(()=>los(Math.floor(zz(2,5))),zz(3.2,7.5));
 }
 function los(n){
  const weit=62*gr()*2;if(x+ri*weit*n>x1)ri=-1;else if(x+ri*weit*n<x0)ri=1;dreh.style.transform=`scaleX(${ri})`;
  h.zeige(true);const sprung=k=>{if(!k){sitzen();return}
   const v=setz();x=Math.max(x0,Math.min(x1,x+ri*weit));const z=setz();w.style.transform=z.transform;
   bewege(w,[v,z],.46,{mal:1,kurve:'cubic-bezier(.35,.1,.6,.95)'});
   bewege(huepf,[T(0,0,1,ri*4),T(0,-40,1,ri*-3),T(0,0,1,ri*5)],.46,{mal:1,kurve:'ease-out'});spaeter(()=>sprung(k-1),.5)};
  spaeter(()=>sprung(n),.14);
 }
 spaeter(sitzen,.5);
}
function blaetter(eltern,n,farben,[x0,x1,y0,y1]){
 for(let i=0;i<n;i++){const d=kasten(eltern,'nw-blatt',0,0,15,10),x=zz(x0,x1),w=zz(-170,120),dr=zz(200,540);d.style.background=farben[i%farben.length];
  bewege(d,pfad(p=>T(x+w*p+Math.sin(p*11+i)*34,lin(y0,y1,p),1,dr*p+Math.sin(p*13)*40,Math.min(1,p*8,(1-p)*6)*.9),24),zz(13,22),{start:Math.random()})}
}
function pollen(eltern,n,farbe,[x0,x1,y0,y1]){
 for(let i=0;i<n;i++){const r=zz(4,9),d=kasten(eltern,'nw-licht',0,0,2*r,2*r),x=zz(x0,x1),y=zz(y0,y1),a=zz(30,90);d.style.setProperty('--f',farbe);
  bewege(d,pfad(p=>T(x+Math.sin(p*6.283)*a,y-Math.sin(p*12.566+i)*a*.35,1,0,.15+.85*Math.pow(.5+.5*Math.sin(p*18.85+i*2),2)),24),zz(12,24),{start:Math.random(),still:.2+i/n*.5})}
}
/* Strahlenbündel aus dem mitgelieferten Bild, dreht und atmet sehr langsam */
function strahlen(eltern,x,y,r,deck,dauer=90){
 const i=bild(eltern,'gemeinsam/strahlen.webp',x-r,y-r,2*r,2*r);bewege(i,pfad(p=>T(0,0,1,p*24-12,deck*(.55+.45*Math.sin(p*18.85))),18),dauer,{hin:true});
}

/* ================= Die vier Welten ================= */
const WELTEN={
'enchanted-forest':{fokus:[1882,.7],dateien:['sprites/stag-idle.png','sprites/hare-idle.png'],
 oben(e,nah,q){
  funkeln(e,q+'ebenen/sterne-%.webp',[0,0,2576,970],3.4);
  // zwei Monde auf eigenen Bahnen; hinter dem Planeten verdeckt sie dessen Scheibe
  const mond=(eltern,vorn,datei,r,a,b,neigung,dauer,start)=>{
   const d=bild(eltern,q+datei,0,0,2*r,2*r),n=neigung*Math.PI/180;
   bewege(d,pfad(p=>{const w=p*Math.PI*2,x=Math.cos(w)*a,y=Math.sin(w)*b,v=y>=0;return T(1882+x*Math.cos(n)-y*Math.sin(n)-r,585+x*Math.sin(n)+y*Math.cos(n)-r,1+.16*Math.sin(w),0,v===vorn?1:0)},96),dauer,{start,still:vorn?.1:.6});
  };
  const paar=[['ebenen/mond-1.webp',21,455,120,24,64,.08],['ebenen/mond-2.webp',27,560,205,-34,97,.55]];
  for(const m of paar)mond(e,false,...m);
  bild(e,q+'ebenen/planet.webp',1618,321,528,528);
  drehung(e,1882,585,259,150,.34);
  for(const m of paar)mond(e,true,...m);
 },
 unten(e,q){
  funkeln(e,q+'ebenen/laub-%.webp',[0,0,2576,480],3.1,{dx:2.5,bis:.95});
  for(const [x,y,b,l,w,t] of [[610,40,120,820,-49,9],[700,30,70,900,-43,13],[520,90,90,760,-56,11]]){const s=kasten(e,'nw-strahl',x,y,b,l);s.style.rotate=w+'deg';bewege(s,[{opacity:.08},{opacity:.5},{opacity:.14}],t,{hin:true,kurve:'ease-in-out'})}
  nebel(e,150,430,1500,250,130,37,.34);nebel(e,1150,360,1500,230,-110,43,.3);
  wasser(e,q+'ebenen/fall-1.webp',[1472,698,199,73],0,13,1.5);
  wasser(e,q+'ebenen/fall-2.webp',[1155,888,335,142],5,19,1.5);
  funkeln(e,q+'ebenen/fluss-%.webp',[890,631,965,473],1.7,{dx:5});
  // Hirsch: äst und hebt zwischendurch den Kopf
  const h=kasten(e,'nw-tier',618,190,440,480);h.style.transform='scale(.43)';h.style.transformOrigin='50% 98%';kasten(h,'nw-schatten',10,440,400,46);
  const p=haltungen(h,q+'sprites/stag-idle.png',q+'sprites/stag-graze.png',440,480);
  const heben=()=>{p.zeige(false);spaeter(aesen,zz(3.5,7))},aesen=()=>{p.zeige(true);spaeter(heben,zz(4.5,9))};spaeter(aesen,2.4);
  hase(e,q+'sprites/',{x0:420,x1:800,y:x=>lin(945,800,(x-420)/380),gross:x=>lin(.52,.4,(x-420)/380)});
  blaetter(e,8,['#b9cf5a','#86b04a','#e2c65c','#6f9a45'],[200,2400,120,980]);
  pollen(e,16,'#f6ffb8',[250,2350,420,980]);
 }},

'orbital-dock':{fokus:[1560,.62],dateien:['sprites/shuttle-dock.png','sprites/drone-copper.png'],
 oben(e,nah,q){
  funkeln(e,q+'ebenen/sterne-%.webp',[0,0,2576,1040],4.1);
  // ferne Frachter auf ihren Leitstrahlen
  const fern=(n,x,y,b,h,dx,dy,d,s)=>{const i=bild(e,q+'ebenen/schiff-'+n+'.webp',x,y,b,h);bewege(i,[T(-dx,-dy,.72,0,0),T(-dx*.7,-dy*.7,.8,0,1),T(dx*.7,dy*.7,1.1,0,1),T(dx,dy,1.16,0,0)],d,{start:s})};
  fern(1,533,542,284,87,330,-62,58,.42);fern(2,180,624,249,79,240,-58,71,.5);fern(3,76,454,191,77,260,92,83,.35);
  for(const [x,y,t] of [[1334,113,2.6],[1355,178,3.4],[1213,297,2.9],[2402,32,2.4],[256,735,3.1],[1644,120,3.7]])licht(e,x,y,15,'#ff5a3c',t,{blinkt:true,von:0});
  for(const [x,y,t] of [[1682,352,5],[1436,378,6.5],[2222,340,7],[1270,520,5.7],[2342,320,8]])licht(e,x,y,24,'#ffa450',t,{von:.1,bis:.7});
  for(const [x,y] of [[1533,602],[1536,641],[1660,632],[1660,674]])licht(e,x,y,38,'#ffd0a0',zz(1.3,2.2),{von:.35,bis:.85});
  // Shuttles: eines nah am Dock vorbei, eines weit draußen
  const flug=(gross0,gross1,von,bis,dauer,start,ri,anteil)=>{
   const w=kasten(nah,'nw-flug',0,0,620,290),i=bild(w,q+'sprites/shuttle-dock.png',0,0,620,290);
   licht(w,545,196,26,'#ff4a34',1.5,{blinkt:true,von:0});licht(w,60,120,64,'#ffa35a',.7,{von:.25,bis:.7});i.addEventListener('error',()=>w.remove());
   bewege(w,pfad(p=>{const t=Math.min(1,p/anteil),s=lin(gross0,gross1,t*t);return T(lin(von[0],bis[0],t)-310,lin(von[1],bis[1],t)+Math.sin(t*7)*8-145,`${(ri*s).toFixed(3)},${s.toFixed(3)}`,Math.sin(t*5)*1.6,t>=1?0:Math.min(1,t*9,(1-t)*12))},60),dauer,{start,still:.5*anteil});
  };
  flug(.3,.95,[640,-150],[2960,800],40,.22,1,.72);flug(.2,.12,[1330,40],[60,470],64,.5,-1,.85);
 },
 unten(e,q){
  for(const [x,y,t] of [[941,388,2.7],[997,406,3.3],[1703,260,2.5],[2019,393,3.6],[1822,447,2.9],[2106,458,3.2],[839,575,3.9],[1604,709,2.2]])licht(e,x,y,15,'#ff5238',t,{blinkt:true,von:0});
  for(const [x,y,r,t] of [[475,474,70,6],[622,488,60,7.5],[872,508,60,5.6],[1620,613,75,6.8],[1812,608,75,8],[2330,482,85,7.1],[120,555,90,9],[2140,574,60,6.2],[800,604,60,7.7]])licht(e,x,y,r,'#ffb566',t,{von:.12,bis:.5});
  nebel(e,-200,420,1700,300,150,41,.5);nebel(e,1150,500,1700,300,-170,47,.45);
  // Drohne: fliegt zwischen den Plattformen; bei jedem Kurswechsel Dampfstoß und zweite Drohnenansicht
  const w=kasten(e,'nw-flug',0,0,440,300);w.style.transformOrigin='50% 50%';
  const schweb=kasten(w,'nw-ganz'),dreh=kasten(schweb,'nw-ganz nw-dreh'),p=haltungen(dreh,q+'sprites/drone-copper.png',q+'sprites/drone-copper-turn.png',440,300);
  licht(dreh,120,215,30,'#ffb35c',1.8,{von:.2,bis:.8});
  bewege(schweb,[T(0,-9,1,-1.4),T(0,9,1,1.6)],2.3,{hin:true,kurve:'ease-in-out'});
  const stoss=(x,y)=>{for(let k=0;k<3;k++){const d=bild(e,"gemeinsam/dampf.webp",x-90+zz(-34,34),y-90+zz(-20,30),180,180);const a=bewege(d,[T(0,0,.35,0,0),T(zz(-14,14),-16,.8,zz(-20,20),.42),T(zz(-50,50),-70,1.5,zz(-50,50),0)],1.5+k*.16,{mal:1,kurve:'ease-out'});a.finished.then(()=>d.remove()).catch(()=>{})}};
  const orte=[[1960,570,.46],[1500,640,.54],[1120,590,.4],[1640,520,.32],[2080,640,.42]];let i=0,[x,y,s]=orte[0],ri=1,zwei=false;
  const lage=()=>T(x-220,y-150,s);w.style.transform=lage().transform;
  const weiter=()=>{
   i=(i+1)%orte.length;const v=lage(),neu=orte[i][0]>x?-1:1,weg=Math.hypot(orte[i][0]-x,orte[i][1]-y);
   if(neu!==ri){ri=neu;zwei=!zwei;stoss(x,y+30);spaeter(()=>{p.zeige(zwei);dreh.style.transform=`scaleX(${ri})`},.16)}
   spaeter(()=>{[x,y,s]=orte[i];const z=lage(),d=Math.max(4.5,weg/75);w.style.transform=z.transform;bewege(w,[v,z],d,{mal:1,kurve:'cubic-bezier(.45,.05,.4,1)'});spaeter(weiter,d+zz(1.6,3.6))},.55);
  };spaeter(weiter,2.2);
  // Dampf aus den Schächten
  for(const [dx,dy,g,t] of [[560,985,1.3,7],[300,960,1,9],[1080,960,1.2,8],[1540,1000,1.4,10],[905,560,.7,6.5],[1760,690,.7,8.5],[2300,600,.8,7.6]])for(const k of [0,.5]){
   const d=bild(e,'gemeinsam/dampf.webp',dx-128,dy-128,256,256);bewege(d,[T(0,40,.3*g,0,0),T(-8,-20,.75*g,12,.42),T(-46,-130,1.45*g,34,0)],t,{start:k+dx%7/20,still:k?.5:.3})}
  nebel(e,-300,830,2000,330,190,33,.6);nebel(e,900,860,1900,300,-150,39,.5);
 }},

'solarpunk-coast':{fokus:[1752,.92],hoch:-70,dateien:['sprites/turbine-rotor.png','sprites/gull-glide.png'],
 oben(e,nah,q){
  funkeln(e,q+'ebenen/sterne-%.webp',[0,0,2576,1026],3.8);
  licht(e,240,0,470,'#ffd98f',13,{von:.25,bis:.75});licht(e,608,315,230,'#ffc766',9,{von:.2,bis:.8});
  drehung(e,1752,730,604,240,.24);
  const hof=kasten(e,'nw-hof',1052,30,1400,1400);bewege(hof,[{opacity:.25,transform:'scale(1)'},{opacity:.95,transform:'scale(1.012)'}],8,{hin:true,kurve:'ease-in-out'});
 },
 unten(e,q){
  licht(e,1960,330,430,'#ffe9a8',11,{von:.12,bis:.5});strahlen(e,1960,250,620,.3);
  funkeln(e,q+'ebenen/glanz-%.webp',[757,385,1296,719],1.9,{dx:5});
  // Windräder: Nabe, Blattlänge, Umlaufzeit
  for(const [x,y,l,t,s] of [[565.5,216.5,64,11,.1],[705,192,92,14,.45],[841.5,252.5,61,9.6,.8]]){
   const g=l*460/224,n=kasten(e,'nw-nabe',x-g/2,y-g/2,g,g),r=bild(n,q+'sprites/turbine-rotor.png',0,0,g,g);n.style.transform='scaleX(.87)';
   bewege(r,[{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],t,{start:s,still:s});
  }
  wasser(e,q+'ebenen/fall-1.webp',[405,494,113,125],2,17,1.35);wasser(e,q+'ebenen/fall-2.webp',[667,619,114,180],3,22,1.45);wasser(e,q+'ebenen/fall-3.webp',[960,853,75,117],1,16,1.25);
  const m=q+'sprites/';
  moewe(e,m,{gross:.2,dauer:74,start:.45,y:215,steig:-50});moewe(e,m,{gross:.15,dauer:92,start:.62,ri:-1,y:270,steig:30,bogen:16});
  moewe(e,m,{gross:.36,dauer:46,start:.5,y:420,steig:-150,bogen:36});moewe(e,m,{gross:.24,dauer:61,start:.3,ri:-1,y:170,steig:60});
  blaetter(e,5,['#c8b45a','#8fa650','#d99a4e'],[100,2500,150,1040]);pollen(e,10,'#fff0b8',[200,2400,600,1040]);
 }},

'cloud-classroom':{fokus:[1050,.5],hoehe:1010,dateien:['sprites/gull-glide.png','sprites/hare-idle.png'],
 oben(e,nah,q){
  strahlen(e,2250,590,900,.5,110);
  for(const [n,k,w,d] of [[1,[0,389,1605,501],34,46],[2,[0,573,2576,734],-46,58]]){const i=bild(e,q+'ebenen/bank-'+n+'.webp',...k);bewege(i,[T(-w,3,1.01),T(w,-4,1.025)],d,{hin:true,kurve:'ease-in-out'})}
  nebel(nah,-300,560,1900,300,260,52,.75);nebel(nah,1200,500,1800,260,-240,61,.6);
  licht(e,2330,570,520,'#fff0b8',12,{von:.15,bis:.6});
  const m=q+'sprites/';moewe(nah,m,{gross:.3,dauer:58,start:.58,y:250,steig:-120,bogen:34});moewe(nah,m,{gross:.19,dauer:79,start:.7,ri:-1,y:180,steig:40});moewe(nah,m,{gross:.14,dauer:90,start:.6,y:330,steig:-60,bogen:18});
 },
 unten(e,q){
  strahlen(e,1050,405,640,.42,100);licht(e,1050,405,240,'#fff2bc',9,{von:.15,bis:.6});
  nebel(e,1300,120,1500,240,190,48,.5);nebel(e,900,440,1300,150,120,39,.5);
  wasser(e,q+'ebenen/fall-1.webp',[1138,607,98,95],0,12,1.3);wasser(e,q+'ebenen/fall-2.webp',[2338,627,121,228],-3,23,1.35);
  funkeln(e,q+'ebenen/fluss-%.webp',[1283,721,1124,221],1.8,{dx:5});
  licht(e,150,705,75,'#ffd27a',6,{von:.2,bis:.7});
  const m=q+'sprites/';moewe(e,m,{gross:.22,dauer:66,start:.56,y:240,steig:-70});moewe(e,m,{gross:.15,dauer:84,start:.3,ri:-1,y:190,steig:40,bogen:16});moewe(e,m,{gross:.17,dauer:71,start:.66,y:330,steig:-90,bogen:20});
  hase(e,m,{x0:1690,x1:2050,y:x=>950-(x-1690)*.06,gross:()=>.4});
  blaetter(e,7,['#a9c452','#7fa544','#e0c860'],[100,2450,60,900]);pollen(e,14,'#fff6b4',[1300,2500,640,930]);
 }}
};

/* ================= Aufbau, Größe, Mausbewegung ================= */
const sichtbar={oben:true,unten:true};
let orbit,land,wacht;
function geruest(){
 if(orbit)return true;
 const buehne=portal.querySelector('.bh-stage'),stadt=portal.querySelector('.bh-city');if(!buehne||!stadt)return false;
 orbit=document.createElement('div');orbit.className='nw-orbit';buehne.prepend(orbit);
 land=document.createElement('div');land.className='nw-land';stadt.append(land);
 if('IntersectionObserver' in window){wacht=new IntersectionObserver(l=>{for(const x of l)sichtbar[x.target===orbit?'oben':'unten']=x.isIntersecting;pausen()},{rootMargin:'60px'});wacht.observe(orbit);wacht.observe(land)}
 if('ResizeObserver' in window)new ResizeObserver(masse).observe(portal);else addEventListener('resize',masse);
 document.addEventListener('visibilitychange',pausen);
 return true;
}
function pausen(){if(!S)return;for(const o of ['oben','unten'])for(const a of S.anims[o]){if(sichtbar[o]&&!document.hidden){if(a.playState==='paused')a.play()}else if(a.playState==='running')a.pause()}}
function masse(){
 if(!S)return;const w=WELTEN[S.welt],W=portal.clientWidth,b=Math.max(W,1040),k=b/B;if(!W)return;
 const x=W>1040?0:W>760?W-b:Math.max(W-b,Math.min(0,W*w.fokus[1]-w.fokus[0]*k));
 const oben=`translate(${x.toFixed(1)}px,${((w.hoch||0)*k).toFixed(1)}px) scale(${k.toFixed(5)})`,unten=`scale(${(land.clientWidth/B).toFixed(5)})`;
 if(S.oben.style.transform!==oben)S.oben.style.transform=oben;if(S.unten.style.transform!==unten)S.unten.style.transform=unten;
}
let mx=0,my=0,sx=0,sy=0,lauf=0;
function folge(){
 lauf=0;if(!S||!sichtbar.oben)return;sx+=(mx-sx)*.07;sy+=(my-sy)*.07;
 S.fern.style.transform=`translate3d(${(-sx*9).toFixed(2)}px,${(-sy*6).toFixed(2)}px,0)`;S.nah.style.transform=`translate3d(${(-sx*30).toFixed(2)}px,${(-sy*17).toFixed(2)}px,0)`;
 if(Math.abs(mx-sx)+Math.abs(my-sy)>.004)lauf=requestAnimationFrame(folge);
}
addEventListener('pointermove',e=>{if(!S||ruhe.matches||e.pointerType!=='mouse')return;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;if(!lauf&&sichtbar.oben)lauf=requestAnimationFrame(folge)},{passive:true});
function raeumen(){
 if(!S)return;for(const t of S.uhren)clearTimeout(t);const alt=[...S.anims.oben,...S.anims.unten];S=null;for(const a of alt)a.cancel();
 orbit.replaceChildren();land.replaceChildren();
}
function zeige(welt){
 if(S?.welt===welt)return;raeumen();const w=WELTEN[welt];if(!w||!geruest())return;
 const q=welt+'/';S={welt,anims:{oben:new Set(),unten:new Set()},uhren:new Set()};
 S.oben=kasten(orbit,'nw-szene');S.unten=kasten(land,'nw-szene');
 S.fern=kasten(S.oben,'nw-ebene');const drift=kasten(S.fern,'nw-ebene nw-drift');S.nah=kasten(S.oben,'nw-ebene');
 // Ohne Hintergrundbild ergäben Figuren und Wasser keinen Sinn: dann bleibt nur der Farbverlauf stehen
 const {oben,unten}=S;
 bild(drift,q+'orbit.webp',0,0,B,1449).addEventListener('error',()=>oben.hidden=true);bild(S.unten,q+'surface.webp',0,0,B,w.hoehe||1104).addEventListener('error',()=>unten.hidden=true);
 bewege(drift,[T(-7,-12,1.016),T(7,-4,1.024)],38,{hin:true,kurve:'ease-in-out'});
 w.oben(drift,S.nah,q);w.unten(S.unten,q);
 kasten(orbit,'nw-schleier');kasten(land,'nw-vignette');masse();
}
ruhe.addEventListener?.('change',()=>{const w=S?.welt;if(w){raeumen();zeige(w)}});
const geladen={};
window.LGBildwelten={zeige,aus:raeumen,hat:w=>Object.hasOwn(WELTEN,w),
 // große Bilder vor dem Umschalten holen; fehlende Dateien halten den Wechsel nicht auf
 vorrat:w=>geladen[w]||=Promise.all(['orbit.webp','surface.webp',...WELTEN[w].dateien].map(d=>new Promise(r=>{const i=new Image();i.onload=()=>i.decode?i.decode().then(r,r):r();i.onerror=()=>{delete geladen[w];console.warn('Lerngalaxie: Bild fehlt –',w+'/'+d);r()};i.src=ORT+w+'/'+d})))};
})();
