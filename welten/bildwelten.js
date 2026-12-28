/* Mr. Jaeger's Lerngalaxie – Bildwelten: Zauberwald, Raumhafen, Sonnenküste, Wolkenwelt, Verborgenes Tal.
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
/* Filmstreifen: viele kleine Einzelbilder in einem Bild; gezeigt wird eins davon durch Verschieben (nur transform) */
function film(eltern,datei,spalten,b,h){
 const d=kasten(eltern,'nw-film',0,0,b,h),i=bild(d,datei),z={d,i,nr:-1,zeige(n){n=n|0;if(n!==z.nr){z.nr=n;i.style.transform=`translate3d(${-(n%spalten)*b}px,${-Math.floor(n/spalten)*h}px,0)`}}};
 z.zeige(0);return z;
}
/* Gemeinsamer Taktgeber aller Figuren (höchstens 30 Bilder je Sekunde, ruht außerhalb des Bildschirms).
   Jede Figur ist ein kleiner Zustandsautomat: schritt(dt) in Sekunden. */
function figur(eltern,schritt){S.figuren.push({ort:eltern.closest('.nw-orbit')?'oben':'unten',schritt});schritt(0);wecken()}
let uhr=0,zuletzt=0;
function wecken(){if(!uhr&&S?.figuren.length&&!ruhe.matches){zuletzt=performance.now();uhr=requestAnimationFrame(takt)}}
function takt(t){
 uhr=0;if(!S||document.hidden||!S.figuren.some(f=>sichtbar[f.ort]))return;
 const dt=t-zuletzt;if(dt>=31){zuletzt=t;for(const f of S.figuren)if(sichtbar[f.ort])f.schritt(Math.min(.1,dt/1000))}
 uhr=requestAnimationFrame(takt);
}
const weich=p=>p*p*(3-2*p);
/* Weg aus Stützpunkten [x,y,Größe]: liefert den Punkt nach s Bildpunkten */
function weg(p){
 const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 return {lang:l.at(-1),bei(s){s=Math.max(0,Math.min(l.at(-1),s));let i=1;while(i<l.length-1&&l[i]<s)i++;const f=(s-l[i-1])/(l[i]-l[i-1]||1);return p[i].map((v,k)=>lin(p[i-1][k],v,f))},bisX(x){for(let s=0;s<l.at(-1);s+=2)if(this.bei(s)[0]>=x)return s;return l.at(-1)}};
}
/* Möwe – Bilder 0–17 Flügelschlag, 18–26 in die Kurvenlage rollen, 27–47 Gleiten.
   Beim Schlagen gewinnt sie Höhe und Tempo, beim Gleiten sinkt sie sacht. */
function moewe(eltern,quelle,{gross:[g0,g1],y:[y0,y1],start,ri=1,tempo=1}){
 const w=kasten(eltern,'nw-flug',0,0,171,166);w.style.transformOrigin='89px 88px';const f=film(w,quelle+'gull-anim.webp',8,171,166);f.i.addEventListener('error',()=>w.remove());
 let x,y,g,v,vy,zustand,t,rest,pause=0,phase=Math.random()*6;
 const neu=p=>{g=zz(g0,g1);x=lin(-150,B+150,ri>0?p:1-p);y=zz(y0,y1);v=1;vy=0;zustand='gleit';t=0;rest=zz(1.5,4)};neu(start);
 figur(eltern,dt=>{
  if(pause>0){pause-=dt;if(pause<=0){ri=Math.random()<.5?1:-1;neu(0)}return}
  t+=dt;phase+=dt;let n;
  if(zustand==='schlag'){n=(t*25)%18;if(t>=rest){zustand='rolle';t=0}}
  else if(zustand==='rolle'){n=18+Math.min(8.9,t*20);if(t>=.45){zustand='gleit';t=0;rest=zz(2.2,6)}}
  else if(zustand==='gleit'){n=27+(t*9)%21;if(t>=rest&&n-27>19.5){zustand='zurueck';t=0}}
  else{n=26.9-Math.min(8.9,t*20);if(t>=.45){zustand='schlag';t=0;rest=Math.round(zz(3,8))*.72}}
  const kraft=zustand==='schlag'?1:0,hoch=(y-(y0+y1)/2)/((y1-y0)/2+1);
  v+=((kraft?1.12:.92)-v)*dt*.8;vy+=((kraft?-13:7)-hoch*9+Math.sin(phase*.5)*5-vy)*dt*.9;
  x+=ri*v*tempo*(48+95*g)*dt;y+=vy*g*2.2*dt;f.zeige(n);
  w.style.transform=`translate3d(${(x-89).toFixed(1)}px,${(y-88).toFixed(1)}px,0) rotate(${(ri*vy*.35).toFixed(2)}deg) scale(${(ri*g).toFixed(3)},${g.toFixed(3)})`;
  if(x<-190||x>B+190)pause=zz(2,14);
 });
}
/* Hase – Bilder 0–31 sitzen (Ohren, Schnuppern), 32–34 ducken, 35–50 ein Hoppelsprung */
function hase(eltern,quelle,punkte){
 const p=weg(punkte),w=kasten(eltern,'nw-tier',0,0,215,195);w.style.transformOrigin='107px 184px';kasten(w,'nw-schatten',38,172,140,22);
 const f=film(w,quelle+'hare-anim.webp',8,215,195);f.i.addEventListener('error',()=>w.remove());
 let s=p.lang*.3,ri=1,zustand='sitzt',t=0,rest=zz(1.5,4),spruenge=0,vorher=0;
 figur(eltern,dt=>{
  t+=dt;let n;
  if(zustand==='sitzt'){n=(t*11)%32;if(t>=rest){zustand='duckt';t=0;const platz=ri>0?p.lang-s:s;if(platz<130||Math.random()<.22)ri=-ri;spruenge=Math.min(Math.floor(zz(1,5)),Math.max(1,Math.floor((ri>0?p.lang-s:s)/75)))}}
  else if(zustand==='duckt'){n=32+Math.min(2.9,t*14);if(t>=.24){zustand='hopp';t=vorher=0}}
  else if(zustand==='hopp'){
   const q=t/.5,jetzt=Math.min(q,spruenge-.2),g=p.bei(s)[2];n=35+Math.floor((jetzt%1)*16);s+=ri*(jetzt-vorher)*150*g;vorher=jetzt;if(q>=spruenge-.2){zustand='landet';t=0}}
  else{n=34.9-Math.min(2.9,t*14);if(t>=.24){zustand='sitzt';t=0;rest=zz(2.5,8)}}
  f.zeige(n);const [x,y,g]=p.bei(s);
  w.style.transform=`translate3d(${(x-107).toFixed(1)}px,${(y-184).toFixed(1)}px,0) scale(${(ri*g).toFixed(3)},${g.toFixed(3)})`;
 });
}
/* Hirsch – 0–23 steht, 24–41 senkt den Kopf, 42–61 äst, 62–85 geht, 86–91 hält an.
   Er kommt aus dem Dunst, äst am Wegrand, geht über die Brücke und verschwindet hinter dem großen Baum. */
function hirsch(eltern,quelle){
 const p=weg([[672,548,.5],[742,584,.57],[850,628,.68],[960,646,.76],[1050,640,.78],[1130,610,.76],[1230,592,.74],[1340,562,.73],[1450,544,.72],[1560,538,.72],[1670,546,.72],[1790,572,.74],[1900,594,.76],[2010,604,.78],[2120,618,.8],[2310,622,.8]]);
 const halte=[[905,'aest'],[1545,'steht'],[2085,'aest']].map(([x,was])=>[p.bisX(x),was]);
 const w=kasten(eltern,'nw-tier',0,0,274,263);w.style.transformOrigin='112px 257px';kasten(w,'nw-schatten',4,240,250,30);const f=film(w,quelle+'stag-anim.webp',10,274,263);f.i.addEventListener('error',()=>w.remove());
 let s=halte[0][0],ziel=1,zustand='steht',danach='aest',t=0,rest=2.2,gang=0;
 const nach=(z,r=0)=>{zustand=z;t=0;rest=r};
 figur(eltern,dt=>{
  t+=dt;let n=0;const g=p.bei(s)[2];
  if(zustand==='geht'){
   gang+=dt*.92;s+=dt*.92*68*g;n=62+(gang*24)%24;const h=halte[ziel];
   if(h&&s>=h[0]-34*g&&gang%1<dt*1.9){danach=h[1];ziel++;nach('haelt')}
   if(s>=p.lang-1)nach('weg',zz(9,20));
  }
  else if(zustand==='haelt'){n=86+Math.min(5.9,t*15);if(t>=.4)nach('steht',danach==='aest'?zz(1.4,3):zz(4,8))}
  else if(zustand==='steht'){n=(t*10)%24;if(t>=rest&&(n<1||n>23)){if(danach==='aest')nach('senkt');else nach('los')}}
  else if(zustand==='senkt'){n=24+17.9*weich(Math.min(1,t/1.1));if(t>=1.1)nach('aest',zz(5,11))}
  else if(zustand==='aest'){n=42+(t*11)%20;if(t>=rest&&n<43)nach('hebt')}
  else if(zustand==='hebt'){n=41.9-17.9*weich(Math.min(1,t/1.0));if(t>=1){const noch=ziel===1&&Math.random()<.45;danach=noch?'aest':'geht';nach('steht',zz(2,4.5))}}
  else if(zustand==='los'){n=91.9-Math.min(5.9,t*15);if(t>=.4){gang=0;nach('geht')}}
  else if(zustand==='weg'){n=0;if(t>=rest){s=0;ziel=0;gang=0;nach('geht')}}
  f.zeige(n);const [x,y]=p.bei(s),da=zustand==='weg'?0:Math.min(1,s/60,(p.lang-s)/14);
  w.style.opacity=da.toFixed(2);w.style.transform=`translate3d(${(x-112).toFixed(1)}px,${(y-257).toFixed(1)}px,0) scale(${g.toFixed(3)})`;
 });
}
/* Vorberechneter Wasserlauf: 20 Bilder, nahtlose Schleife; Ufer und Steine stehen still */
function wasserfilm(eltern,datei,x,y,b,h,zb,zh,spalten,bilder,fps){
 const w=kasten(eltern,'nw-ganz');w.style.transformOrigin='0 0';w.style.transform=`translate(${x}px,${y}px) scale(${b/zb},${h/zh})`;const f=film(w,datei,spalten,zb,zh);let t=0;
 figur(eltern,dt=>{t+=dt;f.zeige((t*fps)%bilder)});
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
/* Sonnenstrahlen aus einem Punkt nach rechts unten. Je Ebene: [[Winkel (90 = rechts, 180 = unten), halbe Breite, Deckkraft]…], Dauer, Schwenk in Grad */
function sonnenstrahlen(eltern,x,y,r,ebenen){
 ebenen.forEach(([strahl,dauer,schwenk],n)=>{
  const d=kasten(eltern,'nw-sonne',x,y,r,r),f=o=>`rgb(255 246 196/${o.toFixed(3)})`;
  d.style.backgroundImage=strahl.map(([w,h,o])=>`conic-gradient(from 0deg at 0 0,transparent ${w-h}deg,${f(o*.3)} ${w-h*.55}deg,${f(o)} ${w}deg,${f(o*.3)} ${w+h*.55}deg,transparent ${w+h}deg)`).join(',');
  bewege(d,[{opacity:.12,transform:`rotate(${-schwenk}deg)`},{opacity:1,transform:'rotate(0deg)'},{opacity:.22,transform:`rotate(${schwenk}deg)`}],dauer,{hin:true,kurve:'ease-in-out',start:n*.37%1});
 });
}

/* Adler – Bilder 0–23 ein voller Flügelschlag (0 = Flügel oben, 11 = Flügel unten); geglitten wird mit gespreizten Flügeln zwischen Bild 4 und 5.
   Meist segelt er in weiten Bögen, dazwischen zwei bis vier ruhige Schläge. */
function adler(eltern,quelle,{gross:[g0,g1],y:[y0,y1],start,ri=1,pausen=[8,24]}){
 const w=kasten(eltern,'nw-flug',0,0,252,273);w.style.transformOrigin='128px 150px';const f=film(w,quelle+'eagle-anim.webp',6,252,273);f.i.addEventListener('error',()=>w.remove());
 let x,y,g,gz,v,vy,zustand,t,rest,pause=0,phase=Math.random()*6;
 const neu=p=>{g=zz(g0,g1);gz=zz(g0,g1);x=lin(-170,B+170,ri>0?p:1-p);y=zz(y0,y1);v=1;vy=0;zustand='gleit';t=0;rest=zz(3,6)};neu(start);
 figur(eltern,dt=>{
  if(pause>0){pause-=dt;if(pause<=0){ri=-ri;neu(0)}return}
  t+=dt;phase+=dt;let n;
  if(zustand==='schlag'){n=(4+t*21)%24;if(t>=rest){zustand='gleit';t=0;rest=zz(4,9)}}
  else{n=t<.1?4:4+Math.min(1.9,.75+1.2*(.5-.5*Math.cos((t-.1)*1.1)));if(t>=rest&&n<5){zustand='schlag';t=0;rest=Math.round(zz(2,4))*24/21}}
  const kraft=zustand==='schlag'?1:0,hoch=(y-(y0+y1)/2)/((y1-y0)/2+1);
  v+=((kraft?1.1:.94)-v)*dt*.6;vy+=((kraft?-12:6)-hoch*9+Math.sin(phase*.42)*6-vy)*dt*.7;g+=(gz-g)*dt*.05;
  x+=ri*v*(40+62*g)*dt;y+=vy*g*2*dt;f.zeige(n);
  w.style.transform=`translate3d(${(x-128).toFixed(1)}px,${(y-150).toFixed(1)}px,0) rotate(${(ri*(vy*.4+Math.sin(phase*.42)*2)).toFixed(2)}deg) scale(${(ri*g).toFixed(3)},${g.toFixed(3)})`;
  if(x<-190||x>B+190)pause=zz(...pausen);
 });
}
/* Boot: gleitet mit der Strömung unter der Brücke hindurch, Laterne und Spiegelung fahren mit. weg: [x,Wasserlinie,Größe] */
function boot(eltern,datei,punkte,dauer,start){
 const w=kasten(eltern,'nw-flug',0,0,345,190);w.style.transformOrigin='172px 178px';
 const s=bild(w,datei,0,0,345,190,'nw-spiegel');s.style.transformOrigin='50% 181px';const i=bild(w,datei,0,0,345,190);i.addEventListener('error',()=>w.remove());
 bewege(s,[T(0,0,'1,-.55',0,.3),T(3,0,'1.02,-.6',0,.2),T(-2,0,'1,-.52',0,.3)],3.7);
 licht(w,322,72,46,'#ffc56e',2.6,{von:.45,bis:.95});
 const p=weg(punkte);
 bewege(w,pfad(q=>{const [x,y,g]=p.bei(q*p.lang);return T(x-172,y-178+Math.sin(q*60)*1.2,g,Math.sin(q*47)*1.1,Math.min(1,q*12,(1-q)*8))},70),dauer,{start,still:.6});
}
/* Echte gemalte Blätter aus Bildern, trudeln im Wind */
function laub(eltern,quelle,n,[x0,x1,y0,y1],{gross=[.5,1]}={}){
 for(let i=0;i<n;i++){const d=bild(eltern,quelle+'blatt-'+(i%4+1)+'.webp',0,0,null,null,'nw-laub'),x=zz(x0,x1),w=zz(120,420),g=zz(...gross),dr=zz(160,420);
  bewege(d,pfad(p=>{const k=Math.cos(p*17+i*2);return T(x+w*p+Math.sin(p*9+i)*46,lin(y0,y1,p),`${g.toFixed(3)},${(g*(.35+.65*Math.abs(k))).toFixed(3)}`,dr*p+Math.sin(p*11+i)*50,Math.min(1,p*8,(1-p)*6))},34),zz(17,29),{start:Math.random()})}
}
/* Schmetterling: besucht Blüten [x,y], flattert dazwischen in kleinen Bögen */
function falter(eltern,datei,orte,g){
 const w=kasten(eltern,'nw-flug',0,0,160,126),i=bild(w,datei,0,0,160,126);w.style.transformOrigin='80px 63px';i.style.transformOrigin='50% 50%';i.addEventListener('error',()=>w.remove());
 let k=0,[x,y]=orte[0],von=orte[0],nach=orte[0],t=0,dauer=1,sitzt=zz(1,3),fl=0;
 figur(eltern,dt=>{
  fl+=dt;let f;
  if(sitzt>0){sitzt-=dt;f=.72+.28*Math.sin(fl*2.3);if(sitzt<=0){von=[x,y];let j;do j=Math.floor(Math.random()*orte.length);while(j===k);k=j;nach=orte[k];t=0;dauer=Math.max(1.6,Math.hypot(nach[0]-x,nach[1]-y)/70)}}
  else{t+=dt/dauer;const p=weich(Math.min(1,t)),h=Math.sin(Math.PI*p);x=lin(von[0],nach[0],p)+Math.sin(fl*3.1)*16*h;y=lin(von[1],nach[1],p)-h*55+Math.sin(fl*7.3)*9*h;f=.16+.84*Math.abs(Math.cos(fl*13));if(t>=1)sitzt=zz(2.5,7)}
  const r=sitzt>0?28:(nach[0]>von[0]?52:-52)+Math.sin(fl*2.2)*12;
  w.style.transform=`translate3d(${(x-80).toFixed(1)}px,${(y-63).toFixed(1)}px,0) rotate(${r.toFixed(1)}deg) scale(${(g*f).toFixed(3)},${g})`;
 });
}

/* ================= Die fünf Welten ================= */
const WELTEN={
'enchanted-forest':{fokus:[1882,.7],hoch:-230,ueber:600,dateien:['sprites/stag-anim.webp','sprites/hare-anim.webp','ebenen/wasser.webp'],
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
  // Sonne bricht bei (641,112) durchs Laub: Lichtfächer aus einzeln atmenden, leicht schwenkenden Strahlen
  licht(e,641,112,250,'#ffe9a0',7,{von:.35,bis:.95});
  sonnenstrahlen(e,641,112,1150,[[[[153,3.2,.62],[121,2.4,.5]],7.5,2.2],[[[143,2.2,.7],[109,2.6,.42]],9.5,-2.6],[[[133,3.6,.66]],6.2,1.8],[[[148,1.3,.8],[127,1.4,.75]],5.1,-1.6],[[[138,1.2,.8],[115,1.5,.6],[160,1.8,.5]],8.3,2.4]]);
  for(const [x,y,r,t] of [[905,560,120,7.5],[1010,655,95,9.5],[790,470,90,6.2]]){const l=licht(e,x,y,r,'#fff0a8',t,{von:.05,bis:.42});l.style.scale='1.7 .5'}
  nebel(e,150,430,1500,250,130,37,.34);nebel(e,1150,360,1500,230,-110,43,.3);
  wasserfilm(e,q+'ebenen/wasser.webp',1120,636,748,468,568,356,5,20,20);
  hirsch(e,q+'sprites/');
  bild(e,q+'ebenen/vorn.webp',1069,358,1354,345);
  hase(e,q+'sprites/',[[452,902,.66],[600,868,.61],[700,838,.56],[790,806,.51],[838,752,.45],[846,700,.4]]);
  blaetter(e,8,['#b9cf5a','#86b04a','#e2c65c','#6f9a45'],[200,2400,-160,980]);
  pollen(e,16,'#f6ffb8',[250,2350,420,980]);pollen(e,14,'#fff3b0',[700,1250,230,640]);
 }},

'orbital-dock':{fokus:[1560,.62],dateien:['sprites/shuttle-dock.png'],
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
  // Dampf aus den Schächten
  for(const [dx,dy,g,t] of [[560,985,1.3,7],[300,960,1,9],[1080,960,1.2,8],[1540,1000,1.4,10],[905,560,.7,6.5],[1760,690,.7,8.5],[2300,600,.8,7.6]])for(const k of [0,.5]){
   const d=bild(e,'gemeinsam/dampf.webp',dx-128,dy-128,256,256);bewege(d,[T(0,40,.3*g,0,0),T(-8,-20,.75*g,12,.42),T(-46,-130,1.45*g,34,0)],t,{start:k+dx%7/20,still:k?.5:.3})}
  nebel(e,-300,830,2000,330,190,33,.6);nebel(e,900,860,1900,300,-150,39,.5);
 }},

'solarpunk-coast':{fokus:[1752,.92],hoch:-70,ueber:480,dateien:['sprites/turbine-rotor.png','sprites/gull-anim.webp'],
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
  moewe(e,m,{gross:[.3,.4],y:[60,230],start:.45});moewe(e,m,{gross:[.22,.3],y:[150,300],start:.62,ri:-1});
  moewe(e,m,{gross:[.55,.72],y:[260,430],start:.5});moewe(e,m,{gross:[.36,.5],y:[30,200],start:.72,ri:-1});moewe(e,m,{gross:[.2,.26],y:[240,340],start:.35});
  blaetter(e,5,['#c8b45a','#8fa650','#d99a4e'],[100,2500,150,1040]);pollen(e,10,'#fff0b8',[200,2400,600,1040]);
 }},

'cloud-classroom':{fokus:[1050,.5],hoehe:1010,ueber:480,dateien:['sprites/gull-anim.webp','sprites/hare-anim.webp'],
 oben(e,nah,q){
  strahlen(e,2250,590,900,.5,110);
  for(const [n,k,w,d] of [[1,[0,389,1605,501],34,46],[2,[0,573,2576,734],-46,58]]){const i=bild(e,q+'ebenen/bank-'+n+'.webp',...k);bewege(i,[T(-w,3,1.01),T(w,-4,1.025)],d,{hin:true,kurve:'ease-in-out'})}
  nebel(nah,-300,560,1900,300,260,52,.75);nebel(nah,1200,500,1800,260,-240,61,.6);
  licht(e,2330,570,520,'#fff0b8',12,{von:.15,bis:.6});
  const m=q+'sprites/';moewe(nah,m,{gross:[.42,.58],y:[150,330],start:.6});moewe(nah,m,{gross:[.28,.38],y:[90,260],start:.72,ri:-1});moewe(nah,m,{gross:[.2,.28],y:[260,400],start:.55});
 },
 unten(e,q){
  strahlen(e,1050,405,640,.42,100);licht(e,1050,405,240,'#fff2bc',9,{von:.15,bis:.6});
  nebel(e,1300,120,1500,240,190,48,.5);nebel(e,900,440,1300,150,120,39,.5);
  wasser(e,q+'ebenen/fall-1.webp',[1138,607,98,95],0,12,1.3);wasser(e,q+'ebenen/fall-2.webp',[2338,627,121,228],-3,23,1.35);
  funkeln(e,q+'ebenen/fluss-%.webp',[1283,721,1124,221],1.8,{dx:5});
  licht(e,150,705,75,'#ffd27a',6,{von:.2,bis:.7});
  const m=q+'sprites/';moewe(e,m,{gross:[.4,.55],y:[60,280],start:.55});moewe(e,m,{gross:[.26,.34],y:[120,300],start:.7,ri:-1});moewe(e,m,{gross:[.2,.27],y:[220,380],start:.62});moewe(e,m,{gross:[.32,.42],y:[-60,140],start:.4});
  hase(e,m,[[1660,958,.6],[1800,938,.56],[1930,925,.53],[2080,912,.5]]);
  blaetter(e,7,['#a9c452','#7fa544','#e0c860'],[100,2450,60,900]);pollen(e,14,'#fff6b4',[1300,2500,640,930]);
 }},

'hidden-valley':{fokus:[2090,.72],ueber:520,dateien:['sprites/eagle-anim.webp','ebenen/bruecke.webp'],
 oben(e,nah,q){
  funkeln(e,q+'ebenen/sterne-%.webp',[0,0,2576,500],3.6);
  // Mond zwischen Überschrift und Turm, mit weichem Hof
  licht(e,1640,268,190,'#fff6dc',11,{von:.12,bis:.34});bild(e,q+'ebenen/mond.webp',1561,189,157,157);
  licht(e,2098,640,150,'#ffcf85',5.5,{von:.12,bis:.42});licht(e,676,760,80,'#ffd79a',6.3,{von:.08,bis:.4});
  for(const [n,k,w,d] of [[1,[850,850,1110,480],30,44],[2,[0,1150,2576,299],-44,57]]){const i=bild(e,q+'ebenen/bank-'+n+'.webp',...k);bewege(i,[T(-w,2,1.01),T(w,-5,1.03)],d,{hin:true,kurve:'ease-in-out'})}
  nebel(nah,-300,980,1900,280,240,52,.7);nebel(nah,1200,1010,1800,260,-220,61,.65);
  const m=q+'sprites/';adler(nah,m,{gross:[.55,.72],y:[230,480],start:.46});adler(nah,m,{gross:[.26,.34],y:[430,600],start:.66,ri:-1,pausen:[14,40]});
 },
 unten(e,q){
  licht(e,1625,335,330,'#ffedb4',10,{von:.15,bis:.55});strahlen(e,1625,335,620,.26,120);
  funkeln(e,q+'ebenen/glanz-%.webp',[1220,480,620,560],1.9,{dx:4});
  wasserfilm(e,q+'ebenen/fall-1.webp',1984,236,112,410,112,410,12,24,20);wasserfilm(e,q+'ebenen/fall-2.webp',2222,180,114,332,114,332,12,24,20);wasserfilm(e,q+'ebenen/fall-3.webp',1818,686,138,246,138,246,12,24,20);
  // Gischt am Fuß der Wasserfälle
  for(const [x,y,g,t] of [[2030,628,1,7],[1872,905,1.05,6],[2262,440,.6,8]])for(const k of [0,.5]){const d=bild(e,'gemeinsam/dampf.webp',x-128,y-128,256,256);bewege(d,[T(0,16,.35*g,0,0),T(4,-6,.72*g,10,.42),T(12,-44,1.15*g,24,0)],t,{start:k,still:k?.5:.3})}
  // Rauch aus den Schornsteinen
  for(const [x,y,g,t] of [[1861,470,.32,10],[2399,466,.46,12]])for(const k of [0,.33,.66]){const d=bild(e,'gemeinsam/dampf.webp',x-128,y-128,256,256);bewege(d,[T(0,4,.16*g,0,0),T(8,-34*g,.45*g,14,.3),T(38,-150*g,1.15*g,40,0)],t,{start:k,still:k||.2})}
  const m=q+'sprites/';adler(e,m,{gross:[.4,.55],y:[210,330],start:.45,ri:-1});
  nebel(e,1050,330,1500,150,150,49,.4);nebel(e,-200,330,1500,190,-130,55,.3);
  boot(e,m+'boot.webp',[[1450,768,.19],[1487,815,.24],[1545,868,.29],[1630,922,.35],[1720,956,.39],[1800,968,.41]],46,.3);
  bild(e,q+'ebenen/bruecke.webp',1220,680,520,200);
  // Laternen im Studiersaal, Lichtschein auf den Büchern
  for(const [x,y,r,t] of [[194,524,64,4.3],[470,531,78,5.1],[667,532,48,3.7],[767,528,70,4.7]]){licht(e,x,y,r,'#ffc56e',t,{von:.35,bis:.85});licht(e,x,y,r*2.4,'#ffb14e',t*1.7,{von:.06,bis:.2})}
  falter(e,m+'falter.webp',[[1085,868],[1190,900],[1010,845],[1255,880],[470,985]],.3);
  laub(e,m,11,[-100,2300,-60,980]);pollen(e,15,'#fff0b0',[250,2400,560,980]);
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
function pausen(){if(!S)return;wecken();for(const o of ['oben','unten'])for(const a of S.anims[o]){if(sichtbar[o]&&!document.hidden){if(a.playState==='paused')a.play()}else if(a.playState==='running')a.pause()}}
function masse(){
 if(!S)return;const w=WELTEN[S.welt],W=portal.clientWidth,b=Math.max(W,1040),k=b/B;if(!W)return;
 const x=W>1040?0:W>760?W-b:Math.max(W-b,Math.min(0,W*w.fokus[1]-w.fokus[0]*k));
 const oben=`translate(${x.toFixed(1)}px,${((w.hoch||0)*k).toFixed(1)}px) scale(${k.toFixed(5)})`,kl=land.clientWidth/B,unten=`translate(0,${((w.ueber||0)*kl).toFixed(1)}px) scale(${kl.toFixed(5)})`;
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
 const q=welt+'/';S={welt,anims:{oben:new Set(),unten:new Set()},uhren:new Set(),figuren:[]};
 S.oben=kasten(orbit,'nw-szene');S.unten=kasten(land,'nw-szene');
 S.fern=kasten(S.oben,'nw-ebene');const drift=kasten(S.fern,'nw-ebene nw-drift');S.nah=kasten(S.oben,'nw-ebene');
 // Ohne Hintergrundbild ergäben Figuren und Wasser keinen Sinn: dann bleibt nur der Farbverlauf stehen
 const {oben,unten}=S;
 bild(drift,q+'orbit.webp',0,0,B,1449).addEventListener('error',()=>oben.hidden=true);bild(S.unten,q+'surface.webp?v=3',0,-(w.ueber||0),B,(w.hoehe||1104)+(w.ueber||0)).addEventListener('error',()=>unten.hidden=true);
 bewege(drift,[T(-7,-12,1.016),T(7,-4,1.024)],38,{hin:true,kurve:'ease-in-out'});
 w.oben(drift,S.nah,q);w.unten(S.unten,q);
 kasten(orbit,'nw-schleier');kasten(land,'nw-vignette');masse();
}
ruhe.addEventListener?.('change',()=>{const w=S?.welt;if(w){raeumen();zeige(w)}});
const geladen={};
window.LGBildwelten={zeige,aus:raeumen,hat:w=>Object.hasOwn(WELTEN,w),
 // große Bilder vor dem Umschalten holen; fehlende Dateien halten den Wechsel nicht auf
 vorrat:w=>geladen[w]||=Promise.all(['orbit.webp','surface.webp?v=3',...WELTEN[w].dateien].map(d=>new Promise(r=>{const i=new Image();i.onload=()=>i.decode?i.decode().then(r,r):r();i.onerror=()=>{delete geladen[w];console.warn('Lerngalaxie: Bild fehlt –',w+'/'+d);r()};i.src=ORT+w+'/'+d})))};
})();
