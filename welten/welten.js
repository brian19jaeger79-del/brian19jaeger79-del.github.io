/* Mr. Jaeger's Lerngalaxie – acht Welten: Galaxie, Natur, Steampunk (hier) und fünf Bildwelten (bildwelten.js).
   Galaxie bleibt die Standardwelt und wird weiter von blue/blue-hour.js gezeichnet.
   Natur und Steampunk: Landschaft mit Tiefenkarte (WebGL), eigener 3D-Planet, Vögel bzw. Luftschiffe.
   Braucht in index.html die Haken window.LGPlanet (Planet fertig) und window.LGWelten.bild (vor jedem Planetenbild). */
(() => {
'use strict';
const portal=document.getElementById('portal');
if(!portal||window.LGWelten)return;
const ORT=new URL('.',document.currentScript.src).href, SPEICHER='lw-welt';
const ruhe=matchMedia('(prefers-reduced-motion: reduce)');
const WELTEN={
 galaxie:{name:'Galaxie',thema:'#070e20',boot:'Systeme online'},
 natur:{name:'Natur',thema:'#0e253c',boot:'Der Tag erwacht',hoehe:.5},
 steampunk:{name:'Steampunk',thema:'#172838',boot:'Kessel unter Dampf',hoehe:.535},
 // Bildwelten: Szene in bildwelten.js, Farben in bildwelten.css, Bilder in /assets/themes/<name>/
 'enchanted-forest':{name:'Zauberwald',thema:'#081421',boot:'Der Wald erwacht',bild:true},
 'orbital-dock':{name:'Raumhafen',thema:'#080d15',boot:'Andockfreigabe erteilt',bild:true},
 'solarpunk-coast':{name:'Sonnenküste',thema:'#0c1c28',boot:'Sonnensegel gesetzt',bild:true},
 'cloud-classroom':{name:'Wolkenwelt',thema:'#8fb4d4',boot:'Guten Morgen',bild:true},
 'hidden-valley':{name:'Verborgenes Tal',thema:'#7f9fb8',boot:'Das Tal erwacht',bild:true}
};
const TIEFE=w=>w==='natur'||w==='steampunk'; // Welten mit Tiefenkarte und 3D-Planet (WebGL)
let welt=WELTEN[portal.dataset.welt]?portal.dataset.welt:'galaxie';

/* ---------- Bilder laden ---------- */
const ablage={};
function bild(name){
 return ablage[name]||=new Promise((gut,schlecht)=>{const i=new Image();i.decoding='async';i.onload=()=>gut(i);i.onerror=()=>{delete ablage[name];schlecht(new Error(name))};i.src=ORT+name+'.webp'});
}
const figur=w=>w==='natur'?'kranich':'luftschiff';
const vorrat=w=>w==='galaxie'?Promise.resolve():WELTEN[w].bild?window.LGBildwelten?.vorrat(w):Promise.all([w+'-himmel',w+'-land',w+'-tiefe',w+'-schein',w+'-planet',figur(w)].map(bild));

/* ---------- Mausbewegung ---------- */
let mx=0,my=0,sx=0,sy=0;
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1},{passive:true});

/* ================= Landschaft ================= */
const stadt=portal.querySelector('.bh-city'),buehne=portal.querySelector('.bh-stage');
const leinwand=document.createElement('canvas');leinwand.className='we-land';leinwand.setAttribute('aria-hidden','true');
stadt?.append(leinwand);
if(buehne){const s=document.createElement('div');s.className='we-schein';s.innerHTML='<i></i><i></i>';buehne.prepend(s)}

const ZOOM=1.035,RAND=.012,OBEN=901/2048;
const KOPF=`precision highp float;
uniform sampler2D bild,tiefe,rausch,figur;uniform vec2 off;uniform float t,hr;uniform vec4 uhr;
varying vec2 P;
vec2 tc(vec2 i){return vec2(i.x,(i.y-${OBEN.toFixed(6)})/${(1-OBEN).toFixed(6)});}
vec2 ort(vec2 q){return vec2((q.x-.5)/${ZOOM}+.5,1.-${RAND}-q.y*hr/${ZOOM});}
float r(vec2 p){return texture2D(rausch,p).r;}
`;
const SZENE_V='attribute vec2 a;varying vec2 P;void main(){P=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const SZENE={
natur:KOPF+`
void main(){
 vec2 i=ort(P),p=i;vec4 d;
 for(int k=0;k<4;k++){d=texture2D(tiefe,tc(p));p=i-off*(d.r-.28);}
 d=texture2D(tiefe,tc(p));
 // Wind in Bäumen und Gras
 float laub=d.g*smoothstep(.32,.6,d.r)*smoothstep(.93,.66,p.y);
 float wiese=smoothstep(.865,.94,p.y);
 float boe=r(vec2(p.x*1.05-t*.03,p.y*2.2+t*.004));
 vec2 q=p;
 q.x+=laub*((r(vec2(p.x*1.7-t*.021,p.y*2.1))-.5)*.0052+sin(t*.9+p.x*21.+p.y*13.)*.0007);
 q.x+=wiese*(r(vec2(p.x*7.-t*.11,p.y*8.))-.5)*.0068*(.4+boe);
 vec3 c=texture2D(bild,tc(q)).rgb;
 c*=1.+wiese*(smoothstep(.46,.74,boe)*.34-.07)*vec3(1.05,1.,.72);
 // Wasser fließt: zwei gegeneinander versetzte Phasen
 if(d.b>.02){
  float fall=max(step(.418,p.x)*step(p.x,.472)*smoothstep(.784,.79,p.y)*smoothstep(.824,.814,p.y),step(.86,p.x)*smoothstep(.778,.792,p.y)*smoothstep(.874,.862,p.y));
  vec2 zug=mix(vec2(-.0085,.0028),vec2(-.0005,.021),fall);
  float ph=t*mix(.33,.95,fall),f1=fract(ph),f2=fract(ph+.5);
  vec3 w=mix(texture2D(bild,tc(p-zug*(f1-.5))).rgb,texture2D(bild,tc(p-zug*(f2-.5))).rgb,abs(f1*2.-1.));
  float glitzer=r(p*vec2(21.,150.)+t*vec2(.022,.06))*r(p*vec2(34.,210.)-t*vec2(.019,.047));
  w+=(1.-fall)*smoothstep(.3,.56,glitzer)*vec3(1.,.86,.6)*(.1+.42*dot(w,vec3(.333)));
  w+=fall*(r(vec2(p.x*24.,p.y*4.-t*.42))-.46)*.42;
  c=mix(c,w,d.b);
 }
 // Gischt an den Wasserfällen
 float g1=exp(-dot((p-vec2(.462,.818))*vec2(24.,58.),(p-vec2(.462,.818))*vec2(24.,58.)));
 float g2=exp(-dot((p-vec2(.898,.87))*vec2(26.,52.),(p-vec2(.898,.87))*vec2(26.,52.)));
 c=mix(c,vec3(.96,.95,.9),(g1*.55+g2*.5)*(.35+1.1*r(vec2(p.x*5.+t*.01,p.y*7.+t*.045))));
 // Nebelbänke ziehen zwischen den Hügeln, hinter den nahen Bäumen
 float bank=exp(-pow((p.y-.748)/.034,2.))+.62*exp(-pow((p.y-.806)/.022,2.));
 float n=r(vec2(i.x*1.15+t*.0062,i.y*3.1))*.62+r(vec2(i.x*2.3-t*.0085,i.y*5.3+.31))*.38;
 c=mix(c,vec3(.95,.9,.79),bank*smoothstep(.42,.72,n)*.8*(1.-smoothstep(.16,.5,d.r)));
 // Sonnenstrahlen
 vec2 s=p-vec2(.418,.71);float l=length(s*vec2(1.,1.15)),a=atan(s.y,s.x);
 float st=smoothstep(.38,.78,r(vec2(a*.42+t*.0021,.13+t*.0013)));
 c+=vec3(1.,.74,.36)*(st*exp(-l*3.8)*.25+exp(-l*9.)*(.1+.035*sin(t*.5)))*(1.-.45*smoothstep(.3,.8,d.r));
 float ein=smoothstep(1.,.66,P.y);
 float al=max(ein,d.g*smoothstep(1.,.93,P.y));
 gl_FragColor=vec4(c*al,al);
}`,
steampunk:KOPF+`
float strich(vec2 q,float w,float len,float b){vec2 u=vec2(sin(w),-cos(w));float h=clamp(dot(q,u),-.14,len);return 1.-smoothstep(b,b+.045,length(q-u*h));}
vec3 blatt(vec3 c,vec2 p,vec2 m,vec2 rad){
 vec2 q=(p*2048.-m)/rad;if(dot(q,q)>1.)return c;
 float z=max(strich(q,uhr.x,.46,.052),max(strich(q,uhr.y,.76,.034),1.-smoothstep(.075,.12,length(q))));
 c=mix(c*(1.05+.05*sin(t*.7)),vec3(.13,.085,.06),z*.94);
 return mix(c,vec3(.55,.2,.09),strich(q,uhr.z,.7,.006)*.75);
}
void main(){
 vec2 i=ort(P),p=i;vec4 d;
 for(int k=0;k<4;k++){d=texture2D(tiefe,tc(p));p=i-off*(d.r-.28);}
 d=texture2D(tiefe,tc(p));
 vec2 q=p;
 q+=d.b*vec2((r(vec2(p.x*5.,p.y*24.-t*.05))-.5)*.0085,(r(vec2(p.x*9.+t*.02,p.y*31.))-.5)*.003);
 vec3 c=texture2D(bild,tc(q)).rgb;
 if(d.b>.02){
  float gl=r(p*vec2(17.,130.)+t*vec2(.018,.05))*r(p*vec2(29.,190.)-t*vec2(.021,.041));
  c+=d.b*smoothstep(.3,.58,gl)*vec3(1.,.74,.4)*(.08+.62*dot(c,vec3(.333)));
 }
 c=blatt(c,p,vec2(139.,1485.),vec2(31.,37.5));
 c=blatt(c,p,vec2(243.,1485.),vec2(26.,37.5));
 // Lampen und Fenster flackern leicht, jedes für sich
 float warm=smoothstep(.6,.88,c.r)*smoothstep(.2,.46,c.r-c.b)*smoothstep(.8,.83,p.y)*(1.-d.b);
 vec2 zelle=floor(p*vec2(74.,58.));
 float fl=r(fract(sin(zelle*vec2(12.99,78.23))*43.7)+t*vec2(.021,.013));
 c*=1.+warm*(fl-.38)*1.15;
 // Wandernder Lichtreflex auf Glas
 float zone=smoothstep(.835,.88,p.x)*smoothstep(.62,.66,p.y)*smoothstep(.97,.9,p.y)+smoothstep(.13,.16,p.x)*smoothstep(.35,.32,p.x)*smoothstep(.7,.73,p.y)*smoothstep(.835,.8,p.y);
 float bahn=fract(p.x*.55+p.y*.8-t*.021);
 c+=c*zone*d.g*exp(-pow((bahn-.5)/.02,2.))*.55*smoothstep(.18,.5,dot(c,vec3(.333)));
 // Goldener Dunst über der Stadt
 float bank=exp(-pow((p.y-.768)/.038,2.));
 float n=r(vec2(i.x*1.1+t*.0052,i.y*2.7))*.62+r(vec2(i.x*2.2-t*.007,i.y*4.9+.31))*.38;
 c=mix(c,vec3(.98,.79,.56),bank*smoothstep(.4,.74,n)*.6*(1.-smoothstep(.2,.55,d.r)));
 vec2 s=p-vec2(.526,.742);float l=length(s*vec2(1.,1.15)),a=atan(s.y,s.x);
 float st=smoothstep(.38,.78,r(vec2(a*.42+t*.0021,.13+t*.0013)));
 c+=vec3(1.,.66,.3)*(st*exp(-l*3.8)*.26+exp(-l*9.)*(.1+.035*sin(t*.5)))*(1.-.5*smoothstep(.3,.8,d.r));
 float ein=smoothstep(1.,.66,P.y);
 float al=max(ein,d.g*smoothstep(1.,.985,P.y));
 gl_FragColor=vec4(c*al,al);
}`};
// Figuren: Vögel, Luftschiffe, Dampf, Lichtpunkte. Die Tiefenkarte verdeckt sie hinter allem, was näher ist.
const FIG_V='attribute vec4 a;attribute vec4 b;varying vec2 P;varying vec2 U;varying vec4 B;void main(){P=a.xy;U=a.zw;B=b;gl_Position=vec4(a.xy*2.-1.,0.,1.);}';
const FIG_F=KOPF+`varying vec2 U;varying vec4 B;uniform vec3 dunst;
void main(){
 vec2 i=ort(P),p=i;vec4 d;
 for(int k=0;k<3;k++){d=texture2D(tiefe,tc(p));p=i-off*(d.r-.28);}
 d=texture2D(tiefe,tc(p));
 float frei=1.-d.g*smoothstep(B.z-.012,B.z+.03,d.r);
 if(frei<.01)discard;
 vec4 c;
 if(B.x<1.5){
  vec2 u=U;
  if(B.x>.5){
   if(u.x<.0375){float k=.22+.78*abs(cos(t*7.+B.z*9.));u.y=.403+(u.y-.403)/k;if(abs(u.y-.403)>.15)discard;}
   else if(u.x>.247&&u.x<.264&&u.y>.79){float k=.22+.78*abs(cos(t*8.+B.z*5.));u.y=.877+(u.y-.877)/k;if(abs(u.y-.877)>.078)discard;}
  }
  c=texture2D(figur,u);c.rgb/=max(c.a,.004);
  if(B.x>.5&&u.y>.77&&u.x>.38&&u.x<.68)c.rgb+=vec3(1.,.62,.24)*smoothstep(.62,.85,c.r)*(.22+.1*sin(t*1.7));
  c.rgb=mix(c.rgb,dunst,B.w);
 }else if(B.x<2.5){
  vec2 q=U*2.-1.;float l=length(q);
  float n=r(U*.42+B.w)*.7+r(U*.95-B.w*1.7)*.5;
  c=vec4(mix(vec3(.93,.83,.72),vec3(1.,.95,.87),n),smoothstep(1.,.15,l+(n-.55)*.9));
 }else{
  float l=length(U*2.-1.);
  c=vec4(mix(dunst,vec3(1.,.97,.8),exp(-l*4.)),mix(exp(-l*l*7.),smoothstep(1.,.72,l)*.55,B.w));
 }
 float al=c.a*B.y*frei;gl_FragColor=vec4(c.rgb*al,al);
}`;
let gl=null,glAus=false,puffer,figPuffer,rauschTex;const fertig={};
function rauschBild(){
 const n=256,f=new Float32Array(n*n);let saat=7;const z=()=>(saat=saat*16807%2147483647)/2147483647;
 for(let o=4,amp=1;o<=64;o*=2,amp*=.56){
  const g=Array.from({length:o*o},z);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const fx=x/n*o,fy=y/n*o,x0=fx|0,y0=fy|0,u=fx-x0,v=fy-y0,su=u*u*(3-2*u),sv=v*v*(3-2*v),x1=(x0+1)%o,y1=(y0+1)%o;
   f[y*n+x]+=amp*((g[y0*o+x0]*(1-su)+g[y0*o+x1]*su)*(1-sv)+(g[y1*o+x0]*(1-su)+g[y1*o+x1]*su)*sv);
  }}
 let lo=9,hi=-9;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 const d=new Uint8Array(n*n*4);f.forEach((v,i)=>{const b=(v-lo)/(hi-lo)*255;d[i*4]=d[i*4+1]=d[i*4+2]=b;d[i*4+3]=255});return d;
}
function programm(v,f){
 const p=gl.createProgram();
 for(const [art,q] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  const s=gl.createShader(art);gl.shaderSource(s,q);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(s)||'Shader');
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p)||'Programm');
 const u={};for(const n of ['bild','tiefe','rausch','figur','off','t','hr','uhr','dunst'])u[n]=gl.getUniformLocation(p,n);
 return {p,u};
}
function textur(quelle,klein,vormult){
 const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!vormult);
 if(quelle instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,quelle);
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,quelle);
 const wdh=quelle instanceof Uint8Array,stufen=klein&&(wdh||gl instanceof (window.WebGL2RenderingContext||function(){}));
 for(const [k,v] of [[gl.TEXTURE_WRAP_S,wdh?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,wdh?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,stufen?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 if(stufen)gl.generateMipmap(gl.TEXTURE_2D);
 return x;
}
function grund(){
 if(gl||glAus)return !!gl;
 const o={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'};
 gl=leinwand.getContext('webgl2',o)||leinwand.getContext('webgl',o);
 if(!gl){glAus=true;return false}
 aufbau();
 leinwand.addEventListener('webglcontextlost',e=>{e.preventDefault();portal.classList.remove('land-da')});
 leinwand.addEventListener('webglcontextrestored',()=>{for(const k in fertig)delete fertig[k];aufbau();if(TIEFE(welt))landschaft(welt)});
 return true;
}
function aufbau(){
 puffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,puffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 figPuffer=gl.createBuffer();rauschTex=textur(rauschBild(),true);
}
async function landschaft(w){
 const [land,tiefe,fig]=await Promise.all([bild(w+'-land'),bild(w+'-tiefe'),bild(figur(w))]);
 if(!grund())return;
 try{
  fertig[w]||={szene:programm(SZENE_V,SZENE[w]),fig:programm(FIG_V,FIG_F),land:textur(land),tiefe:textur(tiefe),figur:textur(fig,true,true)};
  masse();zeit=performance.now();
 }catch(e){console.warn('Welten: Landschaft ohne Bewegung –',e.message);glAus=true;portal.classList.remove('land-da')}
}
let guete=1,zeit=0,uhrzeit=0,sicht=false,laeuft=0,mittel=30,proben=0;
function masse(){
 if(!gl||!leinwand.clientWidth)return;
 const f=Math.min(devicePixelRatio||1,1.5,2300/leinwand.clientWidth)*guete;
 const b=Math.round(leinwand.clientWidth*f),h=Math.round(leinwand.clientHeight*f);
 if(b!==leinwand.width||h!==leinwand.height){leinwand.width=b;leinwand.height=h}
}
/* Figuren in Bildkoordinaten (0–2048) */
const zufall=i=>{const a=Math.sin(i*127.1+3.7)*43758.5;return a-Math.floor(a)};
const daten=new Float32Array(260*6*8);let anzahl=0;
function setze(x,y,b,h,uv,typ,al,tief,extra,dreh,off,hr){
 if(anzahl>=260||al<=.004)return;
 const X=x+off[0]*2048*(tief-.28),Y=y+off[1]*2048*(tief-.28),co=Math.cos(dreh),si=Math.sin(dreh),e=[];
 for(const [ex,ey] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){
  const dx=ex*b*co-ey*h*si,dy=ex*b*si+ey*h*co;
  e.push([((X+dx)/2048-.5)*ZOOM+.5,(1-RAND-(Y+dy)/2048)*ZOOM/hr,ex<0?uv[0]:uv[2],ey<0?uv[1]:uv[3]]);
 }
 let k=anzahl*48;for(const j of [0,1,2,2,1,3]){daten[k++]=e[j][0];daten[k++]=e[j][1];daten[k++]=e[j][2];daten[k++]=e[j][3];daten[k++]=typ;daten[k++]=al;daten[k++]=tief;daten[k++]=extra}
 anzahl++;
}
// Schwärme: Dauer, Startphase, Richtung, Höhe, Steigung, Größe, Tiefe, Anzahl, Dunst
const SCHWAERME=[[58,.16,1,1392,-46,62,.13,7,.2],[83,.38,-1,1432,-22,27,.06,9,.42],[41,.72,-1,1352,38,128,.3,3,.05],[97,.12,1,1455,-14,18,.05,6,.5]];
const SCHIFFE=[[104,.27,1,1362,-24,340,.26,.06],[138,.52,-1,1424,-16,150,.13,.27],[176,.6,1,1478,-8,66,.06,.46],[158,.04,-1,1386,20,96,.09,.36]];
const SCHLOTE=[[352,1780,.56,1],[661,1756,.5,1.15],[781,1700,.45,1.05],[772,1662,.42,.8],[621,1534,.2,.62],[850,1546,.17,.6],[735,1592,.3,.55],[878,1690,.42,.7],[1466,1516,.16,.62],[1688,1606,.36,.8],[1678,1752,.62,1.1],[1748,1532,.17,.6],[1488,1604,.3,.55],[1400,1612,.3,.45]];
function figuren(w,t,off,hr){
 anzahl=0;
 if(w==='natur'){
  SCHWAERME.forEach(([dauer,ph,ri,y,st,gr,tief,n,du],s)=>{
   const p=(ph+t/dauer)%1,x0=ri>0?-420+2900*p:2468-2900*p;
   for(let i=0;i<n;i++){
    const reihe=Math.ceil(i/2),seite=i%2?1:-1,z=zufall(s*20+i);
    const x=x0-ri*reihe*gr*(1.02+.18*z)+Math.sin(t*.31+i*1.7)*gr*.1,yy=y+st*(p*2-1)+seite*reihe*gr*.36+Math.sin(t*.53+i*2.1+s)*gr*.14;
    // einige Flügelschläge, dann ein Stück gleiten
    const takt=t*(1.15+.12*z)*(gr<30?1.25:1)+z*1.1+reihe*.21,zy=takt%7.4;
    let lage=zy<5.4?.5-.5*Math.cos(zy*Math.PI*2/1.08):0;
    if(zy>=5.4)lage=.33*Math.min(1,(zy-5.4)*1.7)*Math.min(1,(7.4-zy)*1.7);
    const b=Math.round(lage*11),sp=b%4,ze=b>>2,u0=sp/4+.002,u1=(sp+1)/4-.002,v0=ze/3+.003,v1=(ze+1)/3-.003;
    setze(x,yy,gr,gr*.672,ri>0?[u0,v0,u1,v1]:[u1,v0,u0,v1],0,1,tief,du,-ri*.03+st*ri/2900,off,hr);
   }});
  for(let i=0;i<46;i++){// Pollen und Glühwürmchen, die nächsten groß und unscharf
   const a=zufall(i),b=zufall(i+90),c=zufall(i+200),nah=i%9===0;
   const x=((a*2300+t*(5+9*b)*(nah?1.7:1)+60*Math.sin(t*.13+i))%2300)-120,y=1600+430*b+26*Math.sin(t*(.21+.2*c)+i*2.3)-(nah?40:0);
   const g=nah?34+28*c:7+9*c;
   setze(x,y,g,g,[0,0,1,1],3,(nah?.17:.75)*(.35+.65*Math.pow(.5+.5*Math.sin(t*(.6+.7*c)+i*3.1),2)),nah?1.25:.55+.45*b,nah?1:0,0,off,hr);
  }
 }else{
  SCHLOTE.forEach(([x,y,tief,g],s)=>{for(let i=0;i<7;i++){
   const l=((t*(.105+.02*zufall(s))+i/7+zufall(s+9))%1),gr=(11+88*Math.pow(l,.8))*g;
   setze(x-(6+74*l*l+30*l)*g+Math.sin(t*.4+i+s)*7*l,y-(4+108*l)*g,gr*1.15,gr,[0,0,1,1],2,.62*Math.min(1,l*7)*Math.pow(1-l,1.35),tief+.12,zufall(s*7+i)+l*.12,l*.7,off,hr);
  }});
  SCHIFFE.forEach(([dauer,ph,ri,y,st,gr,tief,du],s)=>{
   const p=(ph+t/dauer)%1,b=2048+gr*2.4,x=ri>0?-gr*1.2+b*p:2048+gr*1.2-b*p;
   setze(x,y+st*(p*2-1)+Math.sin(t*.34+s*2)*gr*.022,gr,gr*.32,ri>0?[0,0,1,1]:[1,0,0,1],1,1,tief,du,Math.sin(t*.27+s)*.011,off,hr);
  });
  for(let i=0;i<20;i++){
   const a=zufall(i+40),b=zufall(i+130),c=zufall(i+260),nah=i%6===0,g=nah?30+26*c:5+7*c;
   setze(((a*2300+t*(4+7*b))%2300)-120,1640+390*((b+1-(t*.006*(1+c))%1)%1),g,g,[0,0,1,1],3,(nah?.15:.6)*(.4+.6*Math.sin(t*(.5+.5*c)+i)**2),nah?1.25:.6+.4*b,nah?1:0,0,off,hr);
  }
 }
}
function zeichne(){
 const f=fertig[welt];if(!f||!gl||gl.isContextLost()||!leinwand.width)return false;
 const hr=WELTEN[welt].hoehe,t=uhrzeit,h=leinwand.clientHeight||1;
 const rest=Math.max(0,Math.min(1,(stadt.getBoundingClientRect().bottom-innerHeight)/h));
 const st=ruhe.matches;
 const off=[st?0:-sx*.0125+Math.sin(t*.17)*.0036,st?0:-sy*.0045+rest*.03+Math.sin(t*.13)*.0012];
 gl.viewport(0,0,leinwand.width,leinwand.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const setzen=({p,u})=>{
  gl.useProgram(p);
  [[f.land,'bild'],[f.tiefe,'tiefe'],[rauschTex,'rausch'],[f.figur,'figur']].forEach(([x,n],i)=>{if(u[n]===null)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(u[n],i)});
  gl.uniform2f(u.off,off[0],off[1]);gl.uniform1f(u.t,t);gl.uniform1f(u.hr,hr);
  if(u.uhr){const j=new Date(),s=j.getSeconds(),m=j.getMinutes()+s/60,k=Math.PI*2;gl.uniform4f(u.uhr,k*(j.getHours()%12+m/60)/12,k*m/60,k*s/60,0)}
  if(u.dunst)gl.uniform3fv(u.dunst,welt==='natur'?[.93,.87,.72]:[.93,.75,.56]);
 };
 gl.disable(gl.BLEND);setzen(f.szene);gl.bindBuffer(gl.ARRAY_BUFFER,puffer);
 let a=gl.getAttribLocation(f.szene.p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(a);
 figuren(welt,t,off,hr);
 if(anzahl){
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);setzen(f.fig);
  gl.bindBuffer(gl.ARRAY_BUFFER,figPuffer);gl.bufferData(gl.ARRAY_BUFFER,daten.subarray(0,anzahl*48),gl.DYNAMIC_DRAW);
  a=gl.getAttribLocation(f.fig.p,'a');const b=gl.getAttribLocation(f.fig.p,'b');
  gl.enableVertexAttribArray(a);gl.enableVertexAttribArray(b);gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(b,4,gl.FLOAT,false,32,16);
  gl.drawArrays(gl.TRIANGLES,0,anzahl*6);gl.disableVertexAttribArray(a);gl.disableVertexAttribArray(b);
 }
 portal.classList.add('land-da');return true;
}
function takt(jetzt){
 laeuft=0;if(!TIEFE(welt)||document.hidden||!sicht||portal.hidden)return;
 const dt=jetzt-zeit;
 if(ruhe.matches){masse();zeichne();return}
 if(dt>=26){
  // Zu langsames Gerät: Auflösung in zwei Schritten senken
  if(dt<400){mittel=mittel*.95+dt*.05;if(++proben>70){if(mittel>46&&guete>.5){guete=guete>.8?.72:.5;masse()}proben=0}}
  uhrzeit+=Math.min(.07,dt/1000);zeit=jetzt;sx+=(mx-sx)*.07;sy+=(my-sy)*.07;zeichne();
 }
 laeuft=requestAnimationFrame(takt);
}
function los(){if(!laeuft){zeit=performance.now();laeuft=requestAnimationFrame(takt)}}
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{sicht=e.isIntersecting;if(sicht)los()},{rootMargin:'80px'}).observe(leinwand);else sicht=true;
const neuMessen=()=>{masse();los()};
if('ResizeObserver' in window)new ResizeObserver(neuMessen).observe(leinwand);else addEventListener('resize',neuMessen);
document.addEventListener('visibilitychange',los);ruhe.addEventListener?.('change',los);

/* ================= Planet ================= */
const V='varying vec3 N;varying vec3 W;varying vec2 U;varying vec3 O;uniform vec3 mitte;uniform float mass;void main(){U=uv;O=position;N=normalize(normalMatrix*normal);vec4 w=modelViewMatrix*vec4(position,1.);W=(w.xyz-mitte)/mass;gl_Position=projectionMatrix*w;}';
const LICHT='const vec3 L=vec3(.795,.587,.155);\n';
const GLOBUS=LICHT+`uniform sampler2D tex;uniform float phase,vs,vo,nacht;uniform vec3 rimA,rimB,ringN;uniform vec2 ringR;varying vec3 N;varying vec3 W;varying vec2 U;
float he(vec2 u){return dot(texture2D(tex,u).rgb,vec3(.34,.5,.16));}
void main(){
 vec3 n=normalize(N),g=n;vec2 uv=vec2(U.x+phase,(.5-U.y)*vs+.5);uv.y=1.-uv.y-vo;
 vec3 b=texture2D(tex,uv).rgb,weich=texture2D(tex,uv,4.).rgb;
 float e=.0011,h=he(uv);
 vec3 ta=normalize(cross(vec3(0.,1.,0.),n)),bi=cross(n,ta);
 n=normalize(n-ta*(he(uv+vec2(e,0.))-h)*.95-bi*(he(uv+vec2(0.,e*2.))-h)*.95);
 float d=dot(n,L),roh=dot(g,L),l=smoothstep(-.42,.88,d);
 // Schatten des Rings auf der Kugel
 float k=-dot(W,ringN)/dot(L,ringN);if(k>0.){float q=length(W+L*k);l*=1.-.62*smoothstep(ringR.x-.02,ringR.x+.03,q)*smoothstep(ringR.y+.03,ringR.y-.02,q);}
 float meer=smoothstep(.02,.2,b.b-b.r);
 vec3 c=pow(b,vec3(.88))*(.2+1.24*l);
 c+=vec3(1.,.93,.78)*pow(max(0.,dot(reflect(-L,normalize(mix(g,n,.35))),vec3(0.,0.,1.))),30.)*meer*.2;
 // Lichter der Städte auf der Nachtseite
 float fein=smoothstep(.03,.15,dot(b-weich,vec3(.5,.4,.1)))*smoothstep(.03,.14,b.r-b.b);
 c+=vec3(1.,.66,.3)*fein*nacht*smoothstep(.22,-.35,roh)*.8;
 float a=pow(1.-clamp(g.z,0.,1.),2.7),gold=smoothstep(.2,.9,g.x)*smoothstep(0.,.8,-g.y);
 c+=mix(rimA,rimB,gold)*(a*1.05+pow(a,.42)*.13)*(.2+.95*smoothstep(-.6,.55,roh));
 gl_FragColor=vec4(c,smoothstep(0.,.13,g.z));
}`;
const WOLKEN=LICHT+`uniform sampler2D tex;uniform float phase,vs;varying vec3 N;varying vec2 U;
void main(){vec3 n=normalize(N);vec2 u=vec2(U.x+phase*1.7+.31,(U.y-.5)*vs*1.12+.5);vec3 b=texture2D(tex,u).rgb;float w=min(b.r,min(b.g,b.b));
 float l=smoothstep(-.25,.9,dot(n,L));gl_FragColor=vec4(vec3(1.,.98,.94)*(.25+.85*l),smoothstep(.44,.86,w)*.62*(.25+.75*l)*smoothstep(.02,.25,n.z));}`;
const HOF=`varying vec2 U;uniform vec3 rimA,rimB;void main(){vec2 p=(U-.5)*2.6;float d=length(p)-1.;if(d<-.03)discard;d=max(d,0.);
 float l=clamp(.55+p.x*.46+p.y*.4,.05,1.),s=smoothstep(.3,.88,p.x)*smoothstep(0.,.8,-p.y);gl_FragColor=vec4(mix(rimA,rimB,s),(.7*exp(-d*70.)+.36*exp(-d*13.))*l);}`;
const SCHATTEN='float sch(vec3 w){float k=dot(w,L);return k<0.?smoothstep(.96,1.04,length(w-L*k)):1.;}\n';
const RINGE=LICHT+SCHATTEN+`varying vec3 W;varying vec3 O;uniform float phase;
float z(float x){return fract(sin(x*91.7)*4375.5);}
float zz(float x){float i=floor(x),f=fract(x);return mix(z(i),z(i+1.),f*f*(3.-2.*f));}
void main(){float r=length(O.xy),w=atan(O.y,O.x)+phase/(r*r);
 float n=(r-1.2)/.56,dichte=(.35+.65*zz(r*96.))*(.55+.45*zz(r*31.+4.))*smoothstep(0.,.07,n)*smoothstep(1.,.86,n)*(1.-.9*smoothstep(.52,.545,n)*smoothstep(.61,.585,n));
 float korn=step(.982,z(floor(w*330.)+floor(r*120.)*17.));
 vec3 c=mix(vec3(.80,.90,.80),vec3(1.,.88,.64),zz(r*19.));float s=sch(W);
 gl_FragColor=vec4(c*(.12+.95*s)+korn*s*.5,dichte*.78);}`;
const METALL=LICHT+SCHATTEN+`varying vec3 N;varying vec3 W;varying vec3 O;uniform float innen,teile;uniform vec3 ton;
void main(){vec3 n=normalize(N);float r=length(O.xy),w=atan(O.y,O.x)/6.28318;
 float flach=step(.7,abs(normalize(cross(dFdx(O),dFdy(O))).z));
 // eingravierte Skala
 float f=fract(w*teile),g=fract(w*teile/6.),k=min(f,1.-f)/teile,kg=min(g,1.-g)/teile*6.;
 float skala=(1.-smoothstep(.0005,.0011,k))*step(r,innen+.055)+(1.-smoothstep(.0009,.0018,kg))*step(r,innen+.1);
 float rille=1.-smoothstep(.002,.006,abs(r-innen-.115));
 float niete=1.-smoothstep(.011,.015,length(vec2((fract(w*24.)-.5)/24.*6.28318*r,r-innen-.158)));
 float s=sch(W),d=max(0.,dot(n,L));vec3 h=normalize(L+vec3(0.,0.,1.));
 float umg=.5+.5*sin(n.x*4.2+n.y*5.1+w*12.566+1.);
 vec3 c=ton*(.17+.78*d*s+.26*umg)+vec3(1.,.84,.55)*(pow(max(0.,dot(n,h)),34.)*.95*s+pow(umg,7.)*.16);
 c*=1.-flach*clamp(skala+rille,0.,1.)*.62;c+=flach*niete*vec3(.34,.25,.13)*(.35+s);
 gl_FragColor=vec4(c,1.);}`;
let P=null;const planeten={};
function zahnrad(T,innen,aussen,zaehne,dicke){
 const f=new T.Shape(),n=zaehne*4;
 for(let i=0;i<=n;i++){const a=(i+(i%4===1?-.12:i%4===2?.12:0))/n*Math.PI*2,r=(i%4===1||i%4===2)?aussen:aussen-.052;f[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
 const l=new T.Path();l.absarc(0,0,innen,0,Math.PI*2,true);f.holes.push(l);
 const g=new T.ExtrudeGeometry(f,{depth:dicke,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1,curveSegments:120});g.translate(0,0,-dicke/2);return g;
}
async function planet(w){
 if(!P||planeten[w])return;
 const quelle=await bild(w+'-planet');if(planeten[w])return;
 const {T,group,low}=P,g=new T.Group(),natur=w==='natur';
 const tex=new T.Texture(quelle);tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true;
 const u={tex:{value:tex},phase:{value:0},vs:{value:natur?1.72:1.14},nacht:{value:natur?0:1},vo:{value:natur?.02:.17},mitte:{value:new T.Vector3()},mass:{value:1},
  rimA:{value:new T.Vector3(...(natur?[.36,.86,.78]:[.98,.58,.27]))},rimB:{value:new T.Vector3(...(natur?[1,.78,.42]:[1,.74,.38]))},
  ringN:{value:new T.Vector3(0,1,0)},ringR:{value:new T.Vector2(natur?1.24:1.2,natur?1.74:1.47)}};
 const mat=(f,o)=>new T.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,...o});
 const kugel=new T.SphereGeometry(1,low?72:120,low?48:84);
 const globus=new T.Mesh(kugel,mat(GLOBUS,{transparent:true}));globus.renderOrder=0;globus.rotation.set(.18,.24,.13);g.add(globus);
 const wolken=new T.Mesh(kugel,mat(WOLKEN,{transparent:true,depthWrite:false}));wolken.scale.setScalar(1.014);wolken.rotation.set(.12,.31,.23);wolken.renderOrder=1;g.add(wolken);
 const hof=new T.Mesh(new T.PlaneGeometry(2.6,2.6),mat(HOF,{transparent:true,depthWrite:false}));hof.position.z=-2.1;hof.renderOrder=-1;g.add(hof);
 const arm=new T.Group();arm.rotation.order='ZXY';g.add(arm);const teile={u,g,globus,wolken,arm};
 if(natur){
  arm.rotation.set(-1.34,0,-.36);
  const r=new T.Mesh(new T.RingGeometry(1.2,1.76,low?160:260,1),mat(RINGE,{side:T.DoubleSide,transparent:true,depthWrite:false}));r.renderOrder=2;arm.add(r);
  // kleiner Mond, der einmal um den Planeten wandert
  const mt=new T.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:LICHT+SCHATTEN+`uniform sampler2D tex;varying vec3 N;varying vec2 U;varying vec3 W;void main(){vec3 n=normalize(N);float h=dot(texture2D(tex,U*vec2(.5,.8)+.1).rgb,vec3(.4)),h2=dot(texture2D(tex,U*vec2(.5,.8)+vec2(.103,.104)).rgb,vec3(.4));float l=smoothstep(-.1,1.,dot(n,L)+(h-h2)*2.2)*(.15+.85*sch(W));gl_FragColor=vec4(vec3(.93,.92,.84)*(.62+.5*h)*(.07+1.12*l)+vec3(.3,.7,.6)*pow(1.-n.z,3.)*.25,1.);}`});
  teile.mond=new T.Mesh(new T.SphereGeometry(.1,40,28),mt);g.add(teile.mond);
 }else{
  arm.rotation.set(-1.2,0,-.36);
  const metall=(innen,n,ton)=>new T.ShaderMaterial({uniforms:{innen:{value:innen},teile:{value:n},ton:{value:new T.Vector3(...ton)},mitte:u.mitte,mass:u.mass},vertexShader:V,fragmentShader:METALL,extensions:{derivatives:true}});
  teile.rad=new T.Mesh(zahnrad(T,1.2,1.46,low?60:84,.05),metall(1.2,120,[.80,.56,.27]));arm.add(teile.rad);
  teile.bahn=new T.Group();teile.bahn.rotation.order='ZXY';teile.bahn.rotation.set(-1.02,0,.5);g.add(teile.bahn);
  teile.reif=new T.Group();teile.bahn.add(teile.reif);
  teile.reif.add(new T.Mesh(new T.TorusGeometry(1.62,.0135,10,low?140:220),metall(9,1,[.78,.45,.25])));
  for(const [a,r] of [[0,.062],[2.5,.034],[4.1,.034]]){const k=new T.Mesh(new T.SphereGeometry(r,26,18),metall(9,1,r>.05?[.86,.62,.3]:[.3,.62,.6]));k.position.set(1.62*Math.cos(a),1.62*Math.sin(a),0);teile.reif.add(k)}
 }
 group.add(g);g.visible=false;planeten[w]=teile;
}
function original(an){if(P)for(const k of ['globe','clouds','rings','halo'])if(P[k])P[k].visible=an}
/* Wird von index.html unmittelbar vor jedem Planetenbild aufgerufen */
let normalV,mitteV;
function planetBild(clock,spin,pan,px,py,stufe){
 for(const k in planeten)planeten[k].g.visible=k===welt;
 const p=planeten[welt];
 if(welt==='galaxie'){original(true);P&&(P.clouds.visible=stufe<2);return}
 original(false);if(!p)return;
 const {T,group,camera}=P;normalV||=new T.Vector3();mitteV||=new T.Vector3();
 const k=innerWidth<=760&&welt==='steampunk'?.84:1;p.g.scale.setScalar(k);
 p.wolken.visible=stufe<2;
 p.u.phase.value=(welt==='natur'?.19:.13)+spin*1.15;
 p.arm.rotation.z=-.36+.03*px+.035*pan;p.arm.rotation.x=(welt==='natur'?-1.34:-1.2)+.035*py;
 p.globus.rotation.x=.18+.05*py;p.globus.rotation.y=.24+.07*px;
 p.arm.updateMatrixWorld(true);
 p.u.ringN.value.copy(normalV.set(0,0,1).applyQuaternion(p.arm.quaternion).normalize());
 group.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 p.u.mitte.value.copy(mitteV.setFromMatrixPosition(group.matrixWorld).applyMatrix4(camera.matrixWorldInverse));p.u.mass.value=group.scale.x*k;
 if(p.mond){const a=clock*.075+2.5;p.mond.position.set(Math.cos(a)*1.98,Math.cos(a)*-.52+Math.sin(a)*.34,Math.sin(a)*1.9);p.mond.rotation.y=-a}
 if(p.rad){p.rad.rotation.z=clock*.045;p.reif.rotation.z=-clock*.085+1.1;p.bahn.rotation.x=-1.02+.05*Math.sin(clock*.11)+.04*py;p.bahn.rotation.z=.5+.04*px}
 portal.classList.add('planet-da');
}
let ersatzBild=null;
const planetDa=()=>{P=window.LGPlanet;if(P&&TIEFE(welt))planet(welt).catch(()=>{})};
addEventListener('lgplanet',planetDa);planetDa();
window.LGWelten={bild:planetBild,
 // Bildwelten brauchen weder Planet noch Sternebenen: Schleife in index.html ruht
 ruht:()=>!!WELTEN[welt].bild,
 // Ersatzplanet ohne WebGL: null = Originalbild, false = noch warten
 flach(){if(welt==='galaxie')return null;if(!TIEFE(welt))return false;if(ersatzBild?.w===welt){portal.classList.add('planet-da');return ersatzBild.i}bild(welt+'-planet').then(i=>{ersatzBild={w:welt,i};dispatchEvent(new Event('lgflach'))}).catch(()=>{});return false}};

/* ================= Umschalter ================= */
const wahl=document.createElement('div');wahl.className='we-wahl';
const symbol=k=>WELTEN[k].bild?new URL('../assets/themes/'+k+'/knopf.webp',ORT).href:ORT+k+'-knopf.webp';
wahl.innerHTML='<button type="button" class="we-knopf" aria-haspopup="menu" aria-expanded="false" aria-controls="weMenue"><img alt="" width="36" height="36"><span></span><svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4l4 4 4-4"/></svg></button><div class="we-menue" id="weMenue" role="menu" aria-label="Welt wählen" hidden></div>';
const oeffner=wahl.firstChild,menue=wahl.lastChild;
// Auswahl immer alphabetisch nach Anzeigename, auch bei künftigen Welten
for(const [k,w] of Object.entries(WELTEN).sort((a,b)=>a[1].name.localeCompare(b[1].name,'de'))){
 const b=document.createElement('button');b.type='button';b.dataset.w=k;b.tabIndex=-1;b.setAttribute('role','menuitemradio');
 b.innerHTML='<img alt="" width="38" height="38" loading="lazy" src="'+symbol(k)+'"><span>'+w.name+'</span>';b.onclick=()=>{klappe(false,true);wechsel(k,oeffner)};menue.append(b);
}
wahl.querySelectorAll('img').forEach(i=>i.onerror=()=>{i.style.visibility='hidden'});
function klappe(auf,fokus){
 if(menue.hidden===!auf)return;menue.hidden=!auf;oeffner.setAttribute('aria-expanded',String(auf));
 if(auf&&fokus)(menue.querySelector('[aria-checked=true]')||menue.firstChild).focus();else if(!auf&&fokus)oeffner.focus();
}
oeffner.onclick=e=>klappe(menue.hidden,e.detail===0);
wahl.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menue.hidden){e.stopPropagation();klappe(false,true);return}
 if(menue.hidden){if(e.key==='ArrowDown'){e.preventDefault();klappe(true,true)}return}
 const l=[...menue.children],i=l.indexOf(document.activeElement),z={ArrowDown:i+1,ArrowUp:i<0?-1:i-1,Home:0,End:-1}[e.key];
 if(z!==undefined){e.preventDefault();l.at(z%l.length).focus()}
});
wahl.addEventListener('focusout',e=>{if(e.relatedTarget&&!wahl.contains(e.relatedTarget))klappe(false)});
addEventListener('pointerdown',e=>{if(!wahl.contains(e.target))klappe(false)});
portal.querySelector('.controls')?.before(wahl);
function anwenden(w){
 welt=w;portal.dataset.welt=w;portal.toggleAttribute('data-neu',w!=='galaxie');portal.toggleAttribute('data-bild',!!WELTEN[w].bild);portal.classList.remove('land-da','planet-da');
 document.documentElement.style.background=WELTEN[w].thema;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',WELTEN[w].thema);
 for(const b of menue.children)b.setAttribute('aria-checked',String(b.dataset.w===w));
 const zeichen=oeffner.querySelector('img');zeichen.style.visibility='';zeichen.src=symbol(w);oeffner.querySelector('span').textContent=WELTEN[w].name;
 oeffner.title='Welt wechseln';oeffner.setAttribute('aria-label','Welt wechseln, aktuell: '+WELTEN[w].name);
 if(WELTEN[w].bild)window.LGBildwelten?.zeige(w);else window.LGBildwelten?.aus();
 if(TIEFE(w)){landschaft(w).then(()=>{masse();zeichne();los()}).catch(()=>{});planet(w).catch(()=>{})}
 dispatchEvent(new Event('lgflach'));dispatchEvent(new Event('lgwelt'));dispatchEvent(new Event('resize'));
}
let auftrag=0;
async function wechsel(w,knopf){
 if(w===welt&&!auftrag)return;
 const nr=++auftrag;knopf.setAttribute('aria-busy','true');
 try{await Promise.race([vorrat(w),new Promise(r=>setTimeout(r,6000))]);if(TIEFE(w)){await landschaft(w);await planet(w)}}catch(e){}
 knopf.removeAttribute('aria-busy');if(nr!==auftrag)return;auftrag=0;
 try{localStorage.setItem(SPEICHER,w)}catch(e){}
 const r=knopf.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,weit=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 if(!document.startViewTransition||ruhe.matches){anwenden(w);return}
 document.documentElement.classList.add('we-wechsel');
 const v=document.startViewTransition(()=>anwenden(w));
 v.ready.then(()=>document.documentElement.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${weit}px at ${x}px ${y}px)`]},{duration:850,easing:'cubic-bezier(.5,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
 v.finished.finally(()=>document.documentElement.classList.remove('we-wechsel'));
}
const boot=document.getElementById('boot');if(boot)boot.textContent=WELTEN[welt].boot;
anwenden(welt);
})();
