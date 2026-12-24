/* NUR IN DER DEMO: kurzer Rundgang über die Startseite (Welten, Ton, Reiter, Meine Academies).
   Startet beim ersten Mal von selbst, wenn man über die Fortbildungsseite kommt (Link /demo/?rundgang=1).
   Danach jederzeit über den Knopf „Rundgang starten“ im Demo-Kasten. Gemerkt in „demo-rundgang“ (nur im Browser).
   Beim Aktualisieren der Demo behalten: diese Datei, ihre Einbindung in index.html und den Knopf #rundgangBtn. */
(() => {
'use strict';
const portal=document.getElementById('portal'),$=s=>portal.querySelector(s);
if(!portal||!window.HTMLDialogElement)return;
const MERK='demo-rundgang',ruhig=matchMedia('(prefers-reduced-motion: reduce)');
const css=document.createElement('style');
css.textContent=`
#rg{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:hidden;color:#fff}
#rg::backdrop{background:none}
#rg .rg-licht{position:absolute;border-radius:16px;box-shadow:0 0 0 200vmax #030a1cbd;outline:3px solid var(--gold);outline-offset:0;pointer-events:none;transition:left .4s,top .4s,width .4s,height .4s}
#rg .rg-licht.aus{left:50%!important;top:50%!important;width:0!important;height:0!important;outline:0}
#rg .rg-karte{position:absolute;box-sizing:border-box;width:min(430px,calc(100vw - 24px));max-height:calc(100% - 20px);overflow:auto;padding:20px 22px 16px;border-radius:18px;background:var(--w-feld,linear-gradient(135deg,#1d2f6b,#123a6b));border:1px solid var(--w-linie,#9fdcff80);box-shadow:0 18px 50px #000a;font:400 1rem/1.5 Inter,Arial,sans-serif;text-align:left}
#rg h2{margin:0 0 6px;font:700 1.35rem/1.25 var(--w-schrift,Inter),Arial,sans-serif;letter-spacing:0;color:#fff}
#rg p{margin:0 0 10px;color:#fff}
#rg b{color:var(--gold)}
#rg ul{list-style:none;margin:0 0 10px;padding:0}
#rg li{padding:5px 0;border-top:1px solid #ffffff26;line-height:1.35;font-size:.95rem}
#rg li:first-child{border:0}
#rg .rg-welten{display:flex;gap:10px;margin:0 0 12px}
#rg .rg-welten button{flex:1;display:grid;justify-items:center;gap:5px;padding:9px 4px;border-radius:12px;border:2px solid #ffffff40;background:#ffffff14;color:#fff;font:600 .9rem/1.2 Inter,Arial,sans-serif;cursor:pointer}
#rg .rg-welten img{width:46px;height:46px;border-radius:50%}
#rg .rg-welten [aria-pressed=true]{border-color:var(--gold);background:#ffffff26}
#rg .rg-ton{display:flex;align-items:center;gap:12px}
#rg .rg-ton .icon{flex:none;width:30px;height:30px;color:var(--cyan)}
#rg .rg-fuss{display:flex;align-items:center;gap:8px;margin-top:14px}
#rg .rg-fuss span{margin-right:auto;font-size:.88rem;color:#e3ecff}
#rg .rg-fuss button{min-height:42px;padding:8px 16px;border-radius:99px;border:1px solid #ffffff73;background:none;color:#fff;font:600 .95rem/1.2 Inter,Arial,sans-serif;cursor:pointer}
#rg .rg-fuss .vor{background:var(--gold);border-color:transparent;color:#2b1c00}
#rg .rg-x{position:absolute;top:8px;right:8px;width:38px;height:38px;border:0;border-radius:50%;background:none;color:#fff;font:400 1.1rem/1 Arial,sans-serif;cursor:pointer}
#rg h2{padding-right:30px}
#rg button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#rg button:hover{filter:brightness(1.12)}
#rundgangBtn{margin-top:10px;padding:9px 16px;border-radius:99px;background:#ffd27a;color:#2b1c00;font:700 .95rem/1.2 Inter,Arial,sans-serif;cursor:pointer}
@media(max-width:480px){#rg .rg-karte{padding:16px 16px 13px;font-size:.95rem}#rg li{padding:4px 0;font-size:.9rem}#rg .rg-fuss button{padding:8px 13px}}`;
document.head.append(css);

const reiter=n=>[...$('#tabs').children].find(b=>b.textContent.startsWith(n));
const symbol=id=>$('#'+id+' .icon')?.outerHTML||'';
const SCHRITTE=[
 {h:'Willkommen in der Demo!',t:()=>'<p>Sollen wir euch kurz zeigen, wo ihr was findet? Es dauert nur eine Minute.</p>'},
 {ziel:()=>$('.we-wahl'),h:'Drei Welten zur Auswahl',t:()=>'<p>Hier oben wechselt ihr das Aussehen der ganzen Seite. Probiert es gleich aus:</p><div class="rg-welten">'+
   [...$('.we-wahl').children].map(b=>'<button type="button" data-welt="'+b.dataset.w+'" aria-pressed="'+b.getAttribute('aria-pressed')+'"><img alt="" src="'+b.querySelector('img').src+'">'+b.textContent+'</button>').join('')+'</div>'},
 {ziel:()=>$('.controls'),h:'Ton an oder aus',t:()=>'<ul><li class="rg-ton">'+symbol('fx')+'<span><b>Soundeffekte:</b> die kurzen Töne beim Klicken</span></li><li class="rg-ton">'+symbol('pad')+'<span><b>Musik:</b> der Klang im Hintergrund, passend zur Welt</span></li></ul><p>Ein Klick auf das Symbol schaltet aus, ein weiterer wieder ein.</p>'},
 {ziel:()=>$('#tabs'),h:'Die Reiter',t:()=>'<p>Hier klickt ihr euch durch alle Bereiche. Die Zahl zeigt, wie viele Angebote drin sind.</p><ul>'+
   '<li><b>Nützliches:</b> Timer, Ideen-Board, QR-Codes und mehr</li><li><b>Meine Academies:</b> eigene Seiten für Klassen</li><li><b>Escape Rooms:</b> Rätselräume zum Unterrichtsstoff</li><li><b>Grammatikübungen:</b> Zeitformen und Strukturen</li><li><b>Englisch-Werkzeuge:</b> Sprechen, Wortschatz, Analyse</li><li><b>Fürs Kollegium:</b> Fortbildung und Weihnachtsspiel</li></ul>'},
 {reiter:'Meine Academies',ziel:()=>reiter('Meine Academies'),h:'Das Besondere: Meine Academies',t:()=>'<p>Eine Academy ist <b>eine eigene Lerngalaxie, speziell angepasst für eine Klasse</b>.</p><p>Ihr sucht aus, was hineinkommt. Die Lernenden sehen nur das, nicht eure Lehrkraft-Seite.</p>'},
 {reiter:'Meine Academies',ziel:()=>$('#list .item [href*="#11a-demo"]')?.closest('.item')||$('#list .item'),h:'So sieht das für eine Klasse aus',t:()=>'<p>Jede Klasse hat ihre eigene Kachel, hier zum Beispiel die <b>11a</b>. Dahinter findet ihr:</p><ul><li>eigener <b>Link und QR-Code</b> für die Klasse</li><li><b>Missionen</b> auswählen oder herausnehmen</li><li><b>Fortschritt</b> der Lernenden ansehen</li></ul><p>Klickt nach dem Rundgang gern einmal hinein.</p>'}
];
let fenster=null;
const gesehen=()=>{try{return localStorage.getItem(MERK)==='1'}catch(e){return false}};
const merken=()=>{try{localStorage.setItem(MERK,'1')}catch(e){}};
const rolle=y=>scrollTo({top:Math.max(0,y),behavior:ruhig.matches?'auto':'smooth'});

function start(){
 if(fenster)return;
 const vorher=$('#tabs .active'),d=document.createElement('dialog');let i=0,bild=0,stand='';
 d.id='rg';d.setAttribute('aria-labelledby','rgH');
 d.innerHTML='<div class="rg-licht aus"></div><div class="rg-karte"><div class="rg-text" aria-live="polite"></div><div class="rg-fuss"></div><button type="button" class="rg-x" data-r="x" aria-label="Rundgang beenden">✕</button></div>';
 portal.append(d);fenster=d;
 const licht=d.querySelector('.rg-licht'),karte=d.querySelector('.rg-karte');
 function zeigen(){
  const s=SCHRITTE[i],ende=i===SCHRITTE.length-1;stand='';
  if(s.reiter){const b=reiter(s.reiter);if(b&&!b.classList.contains('active'))b.click()}
  karte.querySelector('.rg-text').innerHTML='<h2 id="rgH">'+s.h+'</h2>'+s.t();
  karte.querySelector('.rg-fuss').innerHTML=i?'<span>'+i+' von '+(SCHRITTE.length-1)+'</span><button type="button" data-r="-1">Zurück</button><button type="button" class="vor" data-r="'+(ende?'x':'1')+'">'+(ende?'Los geht’s':'Weiter')+'</button>'
   :'<span></span><button type="button" data-r="x">Nein, danke</button><button type="button" class="vor" data-r="1">Ja, zeig mal</button>';
  karte.scrollTop=0;karte.querySelector('.vor').focus({preventScroll:true});
  const z=s.ziel?.();if(!z){rolle(0);return}
  // Ziel oben, Karte darunter; passt beides nicht, bleibt das Ziel trotzdem oben sichtbar
  const r=z.getBoundingClientRect(),oben=scrollY+r.top;rolle(oben+r.height+karte.offsetHeight+40<innerHeight?0:oben-24);
 }
 // Lichtkegel und Karte folgen dem Ziel auch beim Scrollen und nach einem Weltenwechsel
 function legen(){
  bild=requestAnimationFrame(legen);
  const z=SCHRITTE[i].ziel?.(),r=z?.getBoundingClientRect(),W=d.clientWidth,H=d.clientHeight,w=karte.offsetWidth,h=karte.offsetHeight;
  const neu=[i,W,H,w,h,r&&[r.left,r.top,r.width,r.height].map(Math.round)].join();if(neu===stand)return;stand=neu;
  licht.classList.toggle('aus',!r);
  if(!r){karte.style.left=(W-w)/2+'px';karte.style.top=Math.max(10,(H-h)/2)+'px';return}
  const p=6,unten=r.bottom+p+14,ueber=r.top-p-14-h,rechts=r.right+p+14,links=r.left-p-14-w;
  licht.style.cssText='left:'+(r.left-p)+'px;top:'+(r.top-p)+'px;width:'+(r.width+2*p)+'px;height:'+(r.height+2*p)+'px';
  let x=Math.max(12,Math.min(W-w-12,r.left+r.width/2-w/2)),y;
  if(unten+h<=H-10)y=unten;else if(ueber>=10)y=ueber;
  else{y=Math.max(10,Math.min(H-h-10,r.top));if(rechts+w<=W-10)x=rechts;else if(links>=10)x=links;else y=Math.max(10,H-h-10)}
  karte.style.left=x+'px';karte.style.top=y+'px';
 }
 d.addEventListener('click',e=>{
  const w=e.target.closest('.rg-welten button');
  if(w){$('.we-wahl [data-w="'+w.dataset.welt+'"]')?.click();return}
  const b=e.target.closest('[data-r]');if(!b)return;
  if(b.dataset.r==='x'){d.close();return}
  i=Math.max(0,Math.min(SCHRITTE.length-1,i+ +b.dataset.r));zeigen();
 });
 d.addEventListener('keydown',e=>{const b=e.key==='ArrowRight'?karte.querySelector('[data-r="1"]'):e.key==='ArrowLeft'?karte.querySelector('[data-r="-1"]'):null;if(b){e.preventDefault();b.click()}});
 const weltNeu=()=>d.querySelectorAll('[data-welt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.welt===(portal.dataset.welt||'galaxie'))));
 addEventListener('lgwelt',weltNeu);
 d.addEventListener('close',()=>{
  cancelAnimationFrame(bild);removeEventListener('lgwelt',weltNeu);merken();d.remove();fenster=null;
  if(vorher&&!vorher.classList.contains('active'))vorher.click();
  rolle(0);
 });
 d.showModal();zeigen();legen();
}
$('#rundgangBtn')?.addEventListener('click',start);

let wunsch=new URLSearchParams(location.search).has('rundgang');
if(wunsch)history.replaceState(history.state,'',location.pathname+location.hash);
else try{wunsch=/\/lernwelten-fortbildung\//.test(new URL(document.referrer).pathname)}catch(e){}
if(wunsch&&!gesehen()){
 // erst anfangen, wenn der Ankunfts-Übergang ganz weg ist
 const ab=Date.now(),warte=setInterval(()=>{
  if(portal.hidden||!$('.we-wahl')||(document.querySelector('.lww')&&Date.now()-ab<12000))return;
  clearInterval(warte);setTimeout(start,350);
 },150);
}
})();
