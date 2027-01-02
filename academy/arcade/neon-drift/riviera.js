/* Neon Drift · Riviera del Sole · Ligurische Küste, Bosco dei Lecci, Viale dei Cipressi, Galleria del Sole.
   Geschlossener Fantasiekurs. Alle Stationen sind Bogenlängen der horizontalen Mittellinie.
   Keine externen Modelle, Bilder oder Texturen. */
window.ND_RIVIERA=(()=>{
"use strict";
const T=window.THREE, V=T.Vector3, pi=Math.PI, tau=2*pi;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,u)=>a+(b-a)*u;
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const band=(x,a,b,d)=>smooth(a-d,a,x)*smooth(b+d,b,x);
function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const mobile=!!window.ndIsIPad||!!window.matchMedia?.('(pointer:coarse)').matches;
const TRACK={n:'Riviera del Sole',info:'Fünf Kehren, Rallyewald und Sprung in die Galleria',laps:3,bank:.115,weather:'none',
  riviera:true,skyline:true,mid:[-12,7],zoom:.086,cuts:[],crests:[],catchers:[],narrows:[],splits:[]};
const WORLD={riviera:true,skyline:true,night:false,snow:false,dayMix:1,
  sun:[-.938,.307,.163],sunC:0xffe6ab,sunI:3.85,hemi:[0xd4e8ff,0xe2b585,1.28],fog:[0xc5e4f7,102,810],
  road:['#676670','#faf4e5','#fed475'],curb:['#c0ad93','#d4c8b4'],rail:'riviera',lamp:[10,0xffd69a,0xffc283]};
const tune={raised:-1,wet:.025,headroom:9,glass:[],kerb:WORLD.curb,under:0xa78364,surf:[],
  propCol:[0xff603a,0xff7127,0xea9b53,0x569b54,0xe98b49],propMat:['sign','cone','wood','wood','wood']};
// x,z,Höhe. Lange Sichtachsen zwischen den Kaps. Die Gerade unter der Kuppel bleibt eben.
const nodes=[
[465,532,56],[221,532,45],[55,601,37],[-79,612,48],[-229,496,65],[-354,521,46],
[-531,565,59],[-685,551,46],[-843,403,58],[-883,252,76],[-785,121,92],
[-600,91,124],[-508,12,129],[-517,-124,126],[-625,-187,122],
[-790,-184,119],[-883,-268,111],[-916,-444,98],[-817,-564,82],
[-576,-575,64],[-330,-496,50],[-130,-496,40],[50,-496,34],
[245,-496,34],[605,-496,34],[685,-496,34],[827,-445,37],[876,-302,52],
[808,-170,63],[682,-113,75],[685,16,85],[742,171,94],[873,324,88],
[802,478,68],[680,532,59]
];
// Die Glaspassage folgt zwei flachen Gegenbögen. Gleiche Funktion für Geometrie, Kollision und Boden.
function bend(x){
 const f=clamp((x-180)/396);return 8.25*Math.sin(tau*2*f)*Math.sin(pi*f)**2
}
function path(d=TRACK){
 // Fünf abwechselnde Kreisbögen mit tangentialen Zwischengeraden.
 // Die Knoten 6 bis 10 bleiben Bezugspunkte für die benachbarten Abschnitte.
 const origin=[-483,556],dest=[-817,192],dx=dest[0]-origin[0],dz=dest[1]-origin[1];
 const angle=Math.atan2(dz,dx),turn=62*pi/180,rad=36.8;
 const chord=2*rad*Math.sin(turn),straight=(Math.hypot(dx,dz)-5*chord)/(4*Math.cos(turn));
 const length=10*turn*rad+4*straight;
 const ctrl=nodes.slice(0,6),ids=[];
 let x=origin[0],z=origin[1],run=0;
 function mark(){
   ctrl.push([x,z,44+78*run/length]);
 }
 mark();
 for(let n=0;n<5;n++){
    const sense=n%2?-1:1,head=angle-sense*turn;
    ids.push(ctrl.length-1);
    for(let m=0;m<10;m++){
      const hd=head+sense*turn*(2*m+1)/10,ds=2*rad*Math.sin(turn/10);
      x+=ds*Math.cos(hd);z+=ds*Math.sin(hd);run+=2*turn*rad/10;mark();
    }
    if(n===4)break;
    for(let m=0;m<5;m++){
      x+=straight/5*Math.cos(angle+sense*turn);
      z+=straight/5*Math.sin(angle+sense*turn);run+=straight/5;mark();
    }
 }
 ctrl.push([-790,117,124],...nodes.slice(11));
 const curve=new T.CatmullRomCurve3(ctrl.map(([x,z])=>new V(x,0,z)),true,'centripetal');
 curve.arcLengthDivisions=18000;
 const M=Math.round(curve.getLength()), base=curve.getSpacedPoints(M);base.pop();
 const anchors=ctrl.map(([x,z])=>{let m=1e15,ix;for(let i=0;i<M;i++){const a=base[i],dd=(a.x-x)**2+(a.z-z)**2;if(dd<m){m=dd;ix=i}}return ix});
 const indices=anchors.slice(0,6).concat([6,23,41,58].map(j=>anchors[j]),anchors.slice(77));
 const raw=[];let j=0;
 for(let i=0;i<M;i++){
   if(j+1<ctrl.length&&i>=anchors[j+1])j++;
   const fr=(i-anchors[j])/((anchors[j+1]||M)-anchors[j]), a=ctrl[j][2],b=ctrl[(j+1)%ctrl.length][2];
   const p=base[i].clone(),t=base[(i+2)%M].clone().sub(base[(M+i-2)%M]).normalize();
   const s=i-indices[10], f=band(i,indices[10]+68,indices[16]-40,87);
   const v=24*smooth(-66,43,s)*(1-smooth(175,337,s))+f*(6.75*Math.sin(.038*s+.24)+1.72*Math.sin(.056*s+.6));
   p.x-=t.z*v;p.z+=t.x*v;
   p.y=mix(a,b,fr)+f*(.84*Math.sin(.054*s)+.32*Math.sin(.081*s+.9));
   raw.push(p);
 }
 // Runden der Tangenten und sanfte Kuppen. Kein künstlicher Absprung.
 let pts=raw;
 for(let pass=0;pass<3;pass++)pts=pts.map((p,i)=>{
   const q=new V(),tight=new V(),f=band(i,indices[6]-14,indices[10]-56,48);
   for(let l=-13;l<=13;l++){
     const a=pts[(i+l+M)%M];q.add(a);if(Math.abs(l)<=5)tight.add(a)
   }
   return q.multiplyScalar(1/27).lerp(tight.multiplyScalar(1/11),f);
 });
 for(const p of pts)if(p.z< -486)p.z+=bend(p.x);
 const L=[0];for(let i=0;i<M;i++){const a=pts[i],b=pts[(i+1)%M];L.push(L[i]+Math.hypot(a.x-b.x,a.z-b.z))}
 const len=L[M],N=Math.round(len/3), dl=len/N, P=[];
 const U=v=>{const a=Math.floor(v);return mix(L[indices[a]],L[indices[a+1]]||len,v-a)/len},at=v=>Math.round(U(v)*N)%N;
 const forest=[at(10.23),at(16.35)], avenue=[at(18.5),at(20.3)], town=[at(20.6),at(27.5)];
 const bridge=[at(29)+16,at(29)+196],hall=[0,0]; j=0;
 for(let i=0;i<N;i++){
   const m=i*dl;while(L[j+1]<m)j++;
   const p=pts[j].clone().lerp(pts[(j+1)%M],(m-L[j])/(L[j+1]-L[j]));
   if(p.z< -490&&p.x>=180&&!hall[0])hall[0]=i;
   if(p.z< -490&&p.x>=576&&!hall[1])hall[1]=i;
   P.push({p});
 }
 const tornanti=ids.map(j=>[j,j+10].map(v=>Math.round(L[anchors[v]]/dl)));
 const islands=[.191,.401,.617,.824].map((t,j)=>({i:Math.round(mix(...hall,t)),half:j%2?7.2:10.1,width:j%2?2.54:2.24}));
 const capo=[202,243],fonte=62,ford=[fonte,265,1691];
 const lip=(hall[0]-5)*dl;
 const get=i=>P[(i+N)%N];
 for(let i=0;i<N;i++){
   const q=P[i],t=q.t=get(i+1).p.clone().sub(get(i-1).p).normalize();
   q.r=new V(-t.z,0,t.x).normalize();q.h=Math.atan2(t.x,t.z);
 }
 for(let i=0;i<N;i++){
   const h=get(i+1).h-get(i-1).h;
   P[i].k0=-Math.atan2(Math.sin(h),Math.cos(h))/(2*dl);
 }
 for(let i=0;i<N;i++){
   const q=P[i],woods=band(i,...forest,17),aven=band(i,...avenue,48),city=band(i,...town,38),g=band(i,...hall,25);
   let k=0;for(let l=-3;l<=3;l++)k+=get(i+l).k0/7;q.k=k;
   q.bank=clamp(k*24,-1,1)*d.bank*(1-woods*.7)*(1-g);
   q.b=q.r.clone();q.b.y=-Math.tan(q.bank);q.b.normalize();q.n=new V().crossVectors(q.b,q.t).normalize();
   const u=(i-avenue[0])/(avenue[1]-avenue[0]),divide=band(u,.22,.78,.18);
   q.isl=2.95*band(u,.31,.69,.095);q.hwy=aven;
   q.pass=band(i,tornanti[0][0],tornanti[4][1],18);
   q.junctionRoad=Math.abs(i-hall[0]+6)<13||Math.abs(i-hall[1]-6)<11;
   for(const a of islands){
     const dist=Math.abs(i-a.i)*dl;
     if(dist<a.half+6)q.isl=a.width*(1-smooth(a.half-1,a.half+6,dist));
   }
   q.hw=mix(8.15+1.6*smooth(.004,.012,Math.abs(k))+aven*3.1+divide*4+city*.9,4.35,woods);
   q.hw=mix(q.hw,9.25,g);q.wall=q.hw+mix(2.4,.74,woods)-g*1.14;
   const under=band(i,...capo,17);
   q.capo=under;q.guado=ford.some(f=>i>=f-4&&i<=f+10);
   q.wash=ford.some(f=>i>=f-3&&i<=f+6);
   q.hw=mix(q.hw,6.42,under);q.wall=mix(q.wall,7.36,under);
   q.forest=woods;q.city=city;q.galleria=g;q.town=city>.35;q.tun=false;q.via=0;q.pit=false;
   q.slim=Math.max(woods,g,under);q.plaza=(i>=forest[0]&&i<forest[1])||(i>=hall[0]&&i<hall[1]);
   q.ponte=i>=bridge[0]&&i<bridge[1];
   q.plaza=q.plaza||q.ponte||q.junctionRoad;
   if(q.junctionRoad)q.slim=1;
   if(q.pass>.1)q.slim=Math.max(q.slim,.95*q.pass);
   q.roadworks=i>=forest[0]-37&&i<=forest[0]+5||i>=forest[1]-3&&i<=forest[1]+24;
   q.rl=q.roadworks||q.junctionRoad?.048:i>=bridge[0]&&i<=bridge[1]?.06:1-.93*Math.max(woods,g,city*.48);
   q.v=Math.min(64-woods*11,Math.sqrt((30-woods*3.9)/Math.max(.0001,Math.abs(k))));
 }
 for(let i=N*2-1;i>=0;i--)get(i).v=Math.min(get(i).v,Math.sqrt(get(i+1).v**2+38*dl));
 for(let i=0;i<N*2;i++)get(i).v=Math.min(get(i).v,Math.sqrt(get(i-1).v**2+22*dl));
 const layout={...d,ramps:[{u:(lip-24)/len,len:24,h:2.42,d0:-10.7,d1:10.7,name:'Galleria'}],narrows:[{u0:forest[0]/N,u1:forest[1]/N,kind:'trees',name:'BOSCO DEI LECCI'}],
    splits:[{u0:avenue[0]/N,u1:avenue[1]/N,extra:7,isl:2.95,kind:'viale',name:'VIALE DEI CIPRESSI'}]};
 return {P,N,basis:N,len,dl,U,at,layout,capo,fonte,ford,forest,avenue,hall,town,bridge,tornanti,islands,lip,junction:null,village:null,spiral:null};
}
// Texturen, Material und Tageslicht
function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c;
}
function rect(x,c,a,b,w,h){x.fillStyle=c;x.fillRect(a,b,w,h)}
function disc(x,c,a,b,r){x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,tau);x.fill()}
function gradient(x,stops,w,h){
 const g=x.createLinearGradient(0,0,w,h);for(const [v,c] of stops)g.addColorStop(v,c);return g;
}
function grit(x,w,h,seed,n=11000,s=2){
 const r=rng(seed);
 for(let i=0;i<n;i++)rect(x,r()<.52?'#1e191423':'#fff4c921',r()*w,r()*h,s*r()+.5,s*r()+.3);
}
function sky(R){
 const t=new T.CanvasTexture(scaledCanvas(3072,1536,(x,w,h)=>{
   const r=rng(881);
   rect(x,gradient(x,[[0,'#0e4cab'],[.27,'#207cd9'],[.396,'#57b5f9'],[.48,'#b3e4ff'],[.505,'#eff7ff'],[.59,'#5aaabb'],[1,'#47667a']],0,h),0,0,w,h);
   for(let j=0;j<42;j++){
     let cx=r()*w,cy=546+r()*171,sz=(.3+.7*r())*(1-(cy-580)/247);
     for(let i=0;i<175;i++){
       const u=(r()+r()-1),v=r()*(1-Math.abs(u)),a=cx+u*182*sz,b=cy-31*v*sz,rr=(7+r()*40)*sz;
       // Am Übergang der Himmelskugel auch den Farbverlauf verschieben.
       for(let off=-w;off<=w;off+=w){
         const u=a+off;if(u+rr<0||u-rr>w)continue;
         const g=x.createRadialGradient(u,b,0,u,b,rr);
         g.addColorStop(0,'#ffffff24');g.addColorStop(.58,'#ffffff15');g.addColorStop(1,'#ffffff00');
         rect(x,g,u-rr,b-rr,2*rr,rr*2);
       }
     }
   }
   for(let row=0;row<3;row++){
     for(let i=0;i<w;i++){
       const a=tau*i/w;
       const hg=(.5+.5*Math.cos(3*a+1+row*.36))*(35+13*Math.cos(11*a)+8*Math.cos(27*a)+4*Math.cos(67*a)+2*Math.cos(117*a));
       const y=768-hg*(1.15-row*.29)+row*1.6;
       rect(x,['#b1d3e8','#93bdd4','#75a9c2'][row],i,y,1,62);
     }
   }
   const sun=new V(...WORLD.sun).normalize(),u=(1+Math.atan2(sun.z,-sun.x)/tau)%1;
   const a=w*u,b=h*Math.acos(sun.y)/pi;
   for(const off of [-w,0,w]){
     const g=x.createRadialGradient(a+off,b,0,a+off,b,320);
     [[0,'#ffffff'],[.045,'#fffffc'],[.057,'#fffae0'],[.07,'#ffeda7ee'],[.17,'#ffe998dc'],[.46,'#ffdc9461'],[1,'#ffde9800']].forEach(([q,c])=>g.addColorStop(q,c));
     rect(x,g,a+off-320,b-320,640,640);
   }
 }));
 t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;
 const mesh=new T.Mesh(new T.SphereGeometry(1500,64,32),new T.MeshBasicMaterial({map:t,side:T.BackSide,depthWrite:false,fog:false}));
 mesh.frustumCulled=false;mesh.renderOrder=-10;
 // Derselbe Himmel, mit nach unten verschobener Sonnenscheibe und warmem Horizont.
 const dusk=mesh.userData.dusk={value:0};
 mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.rvDusk=dusk;
   shader.fragmentShader='uniform float rvDusk;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=vMapUv;
    float meridian=min(p.x,1.-p.x);
    float band=1.-smoothstep(.055,.185,meridian);
    p.y+=rvDusk*.048*band*smoothstep(.495,.548,p.y)*(1.-smoothstep(.61,.76,p.y));
    vec3 rgb=texture2D(map,p).rgb;
    float cloud=smoothstep(.21,.98,rgb.r);
    float horizon=1.-smoothstep(.012,.205,abs(vMapUv.y-.504));
    vec3 sunset=mix(vec3(.085,.124,.30),vec3(1.,.254,.075),horizon);
    sunset=mix(sunset,vec3(1.,.72,.44),cloud*.83)+rgb*.17;
    diffuseColor.rgb*=mix(rgb,sunset,rvDusk*.9);
   `);
 };
 const s=new T.Scene(),copy=mesh.clone();copy.scale.setScalar(.02);s.add(copy);
 const pm=new T.PMREMGenerator(R),target=pm.fromScene(s,0,.1,100);pm.dispose();
 return {mesh,env:target.texture,target,stop(){}};
}
function rail(x,w,h){
 const r=rng(99);rect(x,'#776c5d',0,0,w,h);
 for(let j=0;j<4;j++)for(let i=-1;i<8;i++){
   const a=64*i+(j%2)*32,b=j*32;
   rect(x,['#c0ab92','#d1bda2','#b5a188','#ccb59e','#9b8e7e'][r()*5|0],a+1,b+1,62,30);rect(x,'#fff8d876',a+1,b+2,61,2);
 }
 rect(x,'#faf0ce',0,15,w,9);rect(x,'#736557',0,25,w,4);grit(x,w,h,66,3000)
}
function walk(x,w,h){
 rect(x,'#ac9b86',0,0,w,h);
 for(let i=0;i<4;i++){rect(x,'#645a53',i*64,0,1,h);rect(x,'#e1d3ba',i*64+1,0,1,h);rect(x,'#6e685a',0,i*64,w,1)}
 grit(x,w,h,7,6200)
}
function verge(q,s){return [[s*(q.hw-.05),-.015,0],[s*q.wall,-.022,.76],[s*(q.wall+.75),-.08,1.06],[s*(q.wall+.8),-2,1.6]]}
function prop(n,bx,tint,merge){
 if(n===3)return merge([bx(.11,1.36,.1,0,.68,0,0x44392c),bx(1.03,.68,.08,0,1.36,0,0x10726a),bx(.73,.09,.13,0,1.36,0,0xfffcdd)]);
 if(n===1)return merge([tint(new T.CylinderGeometry(.42,.31,.68,9).translate(0,.35,0),0xb05934),tint(new T.IcosahedronGeometry(.51,0).translate(0,.98,0),0x6a9c3d)]);
 const a=[bx(.89,.5,.75,0,.27,0,0xb47c49)];
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)a.push(tint(new T.IcosahedronGeometry(.155,0).translate(i*.27-.27,.54,j*.26-.13),n===2?0xf9bd29:0xf37f15));
 return merge(a)
}
// Feuchte Erde, Fahrspuren, Laub und gefiltertes Licht in der Textur des Waldwegs.
function mud(x,w,h){
 const r=rng(195);
 rect(x,'#56371f',0,0,w,h);
 for(let i=0;i<4600;i++){
   const a=r()*w,b=r()*h,f=r()*14+1;
   x.fillStyle=['#382c2428','#b5916121','#72513250','#ac835027'][i%4];
   x.beginPath();x.ellipse(a,b,f,f*2.7,.1,0,tau);x.fill();
 }
 for(const u of [.15,.34,.65,.84]){
   for(let j=0;j<25;j++){
     x.beginPath();x.strokeStyle=j<12?'#38231622':'#ccaa8626';x.lineWidth=r()*9+2;
     const a=(u+(r()-.5)*.084)*w;
     for(let b=0;b<=h;b+=8)x.lineTo(a+Math.sin(b*tau/h*2)*4+(r()-.5)*3,b);x.stroke();
   }
   for(let i=0;i<800;i++){
     const a=u*w+(r()-.5)*31,b=r()*h;
     rect(x,i%2?'#3626168a':'#d7c8a651',a,b,2+r()*3,r()*23)
   }
 }
 grit(x,w,h,113,90000,2.4);
 for(let j=0;j<280;j++){
   const u=r(),a=w*(r()<.5?u*u*.29:1-u*u*.29),b=r()*h;
   rect(x,['#c18a32','#947939','#988738','#d6ae5e'][j%4],a,b,r()*6+2,r()*4+2)
 }
 for(let n=0;n<93;n++){
   const a=[.15,.34,.65,.84][n%4]*w+(r()-.5)*53,b=r()*h,L=13+r()*74;
   for(const y of [b-h,b,b+h]){
     x.fillStyle=n%3?'#1e181666':'#70665781';
     x.beginPath();x.ellipse(a,y,3+r()*8,L,.019,0,tau);x.fill()
   }
 }
 rect(x,'#15232232',0,0,w,h);
 x.globalCompositeOperation='screen';
 for(let i=0;i<56;i++){
   const cx=r()*w,cy=r()*h,R=26+r()*79;
   for(let j=0;j<42;j++){
     const a=cx+(r()+r()-1)*R,b=cy+(r()+r()-1)*R*1.8;
     const rr=2+r()*17;
     for(const z of [b-h,b,b+h]){
       const g=x.createRadialGradient(a,z,0,a,z,rr);g.addColorStop(0,'#ffde8a60');g.addColorStop(.56,'#ffcb7049');g.addColorStop(1,'#ffb95500');
       rect(x,g,a-rr,z-rr,2*rr,2*rr)
     }
   }
 }
}
// Travertin. Stufen und Farbton entstehen aus demselben nahtlos wiederholten
// Höhenfeld. Mörtel bleibt matt, abgelaufene Kanten reflektieren den Himmel.
function travertine(pack,road){
 const n=mobile?256:512,mask=n-1,N=n*n,r=rng(road?1913:6014);
 const a=new Uint8ClampedArray(N*4),d=new Uint8ClampedArray(N*4),u=new Uint8ClampedArray(N*4),H=new Float32Array(N);
 const block=Float32Array.from({length:256},()=>r()-.5),f=(x,y)=>(x&mask)+n*(y&mask);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=f(x,y),X=x/n,Y=y/n,step=road?10:8,v=Y*step,j=v|0,b=X*(road?7:4)+.5*(j%2),k=b|0;
   const shade=block[j*10+k],m=r()-.5;
   const edge=Math.min(v-j,1-v+j,(b-k)*1.48,(1-b+k)*1.48)+m*.012;
   const joint=smooth(.001,.036,edge),bevel=smooth(.003,.084,edge);
   const vein=Math.sin(tau*(5*Y+X)+1.9*Math.sin(19*X+Math.cos(25*Y)))+.51*Math.cos(tau*(16*Y-X)+2*Math.sin(25*X));
   const pock=r()<.027?r():0;
   const value=(road?200:225)+shade*22+vein*4.4-37*pock+m*22-(1-joint)*65;
   H[i]=.32*shade+.09*m-.48*pock+.046*vein+bevel*.35+joint*.67;
   a.set([value+6,value-3,value-18+shade*11,255],i*4);
   const rough=255*(.58+.14*shade+.08*vein+.17*m+.22*(1-bevel)+.18*pock);
   u.set([rough,rough,rough,255],i*4)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=H[f(x-1,y)]-H[f(x+1,y)],b=H[f(x,y+1)]-H[f(x,y-1)],inv=127/Math.sqrt(1+a*a+b*b);
   d.set([128+a*inv,128+b*inv,128+inv,255],4*f(x,y))
 }
 function image(buf,color){
   const t=pack(canvas(n,n,x=>x.putImageData(new ImageData(buf,n,n),0,0)),road?2:1,1);
   if(!color)t.colorSpace='';
   t.anisotropy=Math.min(t.anisotropy,mobile?2:8);return t
 }
 return {map:image(a,true),normalMap:image(d,false),roughnessMap:image(u,false),normalScale:new T.Vector2(.64,.64)}
}
function surfaces(S,pack,cv,mk){
 const tiles=travertine(pack,true);
 S.cobble=Object.assign(mk(tiles.map,.96,0,0),tiles,{envMapIntensity:.35});
 const mudmap=pack(scaledCanvas(512,2048,mud),1,.31);
 // Spurrillen und unregelmäßige feuchte Erdkrumen, ohne Plattenfugen.
 const n=mobile?128:256,H=new Float32Array(n*n*2),rand=rng(843);
 for(let y=0;y<2*n;y++)for(let x=0;x<n;x++){
   const u=x/n+Math.sin(y*Math.PI*4/n)*.004,r=Math.min(...[.15,.34,.65,.84].map(a=>Math.abs(u-a)));
   H[x+n*y]=.11*rand()+.39*smooth(.016,.052,r)+.082*Math.cos(x*2.7+y*.8);
 }
 const height=(x,y)=>H[(x&(n-1))+n*(y&(2*n-1))];
 function soilMap(norm){
   const t=pack(canvas(n,n*2,x=>{
     const im=x.createImageData(n,n*2);
     for(let v=0;v<n*2;v++)for(let u=0;u<n;u++){
       const i=(u+v*n)*4,g=im.data;
       g[i]=norm?128+212*(height(u-1,v)-height(u+1,v)):0;
       g[i+1]=norm?128+183*(height(u,v+1)-height(u,v-1)):99+220*height(u,v);
       g[i+2]=norm?248:0;g[i+3]=255;
     }
     x.putImageData(im,0,0)
   }),1,.61);
   t.colorSpace='';return t;
 }
 const earth={normalMap:soilMap(true),roughnessMap:soilMap(false)};
 const soil=mk(mudmap,.53,.025,.81);
 soil.defines.ND_FANGO=1;
 Object.assign(soil,{normalMap:earth.normalMap,normalScale:new T.Vector2(.29,.29),roughnessMap:earth.roughnessMap,emissiveMap:mudmap,emissive:new T.Color(0x956335)});
 S.gravel=soil;
}
function scaledCanvas(w,h,draw){
 if(!mobile||w*h<512*1024)return canvas(w,h,draw);
 // Große Bilder gleich in halber Kantenlänge zeichnen, kein zweiter Vollformatpuffer.
 return canvas(w/2,h/2,x=>{x.scale(.5,.5);draw(x,w,h)});
}
function zones(k){return [[k.U(10),k.U(16.6),k.U(21),k.U(26)],[0xffecba,0xbfe89f,0xfff7cc,0xffcc75,0xffecba]]}
function scenery(c){
 const {k,add,inst,group,ticks,tex,cv,at}=c,{P,N,dl,hall,forest}=k;
 const r=rng(20193),pick=a=>a[Math.floor(r()*a.length)],C=x=>new T.Color(x);
 const point=(i,d=0,h=0)=>new V(...at(k,(i+N)%N,d,h));
 const basic=cfg=>new T.MeshBasicMaterial(cfg),lit=cfg=>new T.MeshLambertMaterial(cfg);
 const texture=(w,h,draw)=>{
   const t=tex(scaledCanvas(w,h,draw),1,1);
   if(mobile)t.anisotropy=Math.min(2,t.anisotropy);return t
 };
 const KIT=window.ND_SKYLINE.kit;
 const clock={value:0};ticks.push(t=>clock.value=t);
 const batches=new Map();
 function put(name,p,w,h,l,col,ry=0,rz=0,rx=0){
   if(!batches.has(name))batches.set(name,[]);
   batches.get(name).push({x:p.x,y:p.y,z:p.z,sx:w,sy:h,sz:l,c:col,ry,rz,rx,localPitch:!!rx});
 }
 const cube=new T.BoxGeometry(),icos=new T.IcosahedronGeometry(1,0),column=new T.CylinderGeometry(.5,.5,1,10);
 const materials={box:[cube,lit({})],glow:[cube,basic({})],rock:[icos,lit({flatShading:true})],post:[column,lit({})]};
 const box=(...a)=>put('box',...a), stone=(...a)=>put('rock',...a);
 function label(i,text,width,h,colour,bg,y=6.9,d=0){
   const map=texture(1024,160,(x,w,h)=>{
     rect(x,bg,0,0,w,h);x.strokeStyle=colour;x.lineWidth=4;x.strokeRect(7,7,w-14,h-14);
     x.fillStyle=colour;x.textAlign='center';x.textBaseline='middle';x.font='bold 86px Georgia,serif';x.fillText(text,w/2,h*.54,w-58)
   });
   const q=P[i],b=add(new T.BoxGeometry(width,h,.25),basic({map}));b.position.copy(point(i,d,y));b.rotation.y=q.h;
   for(const s of [-1,1])box(point(i,d+s*(width*.5-.16),y*.5),.19,y+.45,.19,0x465854,q.h);
 }
 function flush(){
   for(const [name,list] of batches){
     const [geom,mat]=materials[name],m=inst(geom,mat,list);if(m)m.name='Riviera · '+name;if(m){
        const reach={boulder:mobile?295:430,grass:mobile?88:132,leaves:mobile?272:415,needles:mobile?248:375,cypress:mobile?335:475,palm:mobile?325:465,agave:mobile?125:210,bark:mobile?268:405,post:mobile?315:400,pine:380,spindle:mobile?155:245,iron:mobile?220:325};
       if(reach[name])m.userData.to=reach[name]
     }
   }
 }
 // Meer mit bewegtem Glanzband, kurzen Windwellen und Tiefenverlauf.
 const water=new T.ShaderMaterial({uniforms:{tm:clock},vertexShader:`
   varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`
 varying vec3 wp;uniform float tm;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 void main(){
   vec3 v=cameraPosition-wp;float D=length(v);v/=D;
   vec2 q=wp.xz*vec2(.78,2.1);
   float w=n(q+tm*.62)*.58+n(q*2.7-tm*.8)*.27+n(q*.185+tm*.3)*.15;
   float facing=dot(normalize(v.xz),normalize(vec2(.938,-.163)));
   float lane=pow(max(0.,facing),18.);
   float glint=smoothstep(.77-lane*.15,.92-lane*.105,w);
   vec3 sea=mix(vec3(.006,.148,.36),vec3(.008,.53,.55),smoothstep(.06,.68,v.y)+.08*n(q*.03));
   sea*=.78+.49*w;
   sea+=vec3(1.,.96,.81)*(glint*(.24+lane*1.76)+.12*lane);
   sea=mix(sea,vec3(.54,.79,.96),.93*smoothstep(210.,1360.,D));
   gl_FragColor=vec4(sea,1.);
   #include <colorspace_fragment>
 }`});
 const sceneWater=add(new T.PlaneGeometry(5100,5100).rotateX(-pi/2),water);sceneWater.name='Mar Ligure';
  // Mehrschichtige Kalkstein-Textur (Albedo, Normalen, Rauheit) aus demselben Höhenfeld
  // für plastische Felsbänder, Klüfte und realistische Bergflanken ohne Kacheleffekt.
  const rockTexSet=(()=>{
    const n=mobile?256:512,mask=n-1,N2=n*n,a=rng(3171);
    const H=new Float32Array(N2),alb=new Uint8ClampedArray(N2*4),nrm=new Uint8ClampedArray(N2*4),rgh=new Uint8ClampedArray(N2*4);
    const grid=Float32Array.from({length:64*64},a);
    const sampleG=(u,v,sc)=>{
      const X=((u*sc)%64+64)%64,Y=((v*sc)%64+64)%64,x0=X|0,y0=Y|0,x1=(x0+1)&63,y1=(y0+1)&63;
      const fx=X-x0,fy=Y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
      return mix(mix(grid[y0*64+x0],grid[y0*64+x1],sx),mix(grid[y1*64+x0],grid[y1*64+x1],sx),sy);
    };
    const f=(x,y)=>(x&mask)+n*(y&mask);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x/n,v=y/n,i=f(x,y);
      const warp=sampleG(u,v,4)*.14+sampleG(u+.37,v+.19,9)*.05;
      const strata=Math.sin(tau*(v*5+warp*2.1))*.5+.32*Math.sin(tau*(v*13-warp*3.2+u))+.18*Math.cos(tau*(v*27+warp*4.5));
      const crackY=Math.pow(clamp(1-Math.abs(Math.sin(tau*(v*7+warp*1.8)))*4.4),2);
      const blockX=Math.floor((v*7+warp*1.8)*2);
      const crackX=Math.pow(clamp(1-Math.abs(Math.sin(tau*(u*4+blockX*.37+sampleG(u,v,6)*.22)))*5.5),2);
      const fissure=Math.max(crackY*.85,crackX*.65);
      const fbm=sampleG(u,v,8)*.5+sampleG(u,v,19)*.3+sampleG(u,v,37)*.2;
      const grain=(a()-.5)*.08;
      const h=.52+.24*strata+.28*(fbm-.5)-.34*fissure+grain;
      H[i]=h;
      const cool=smooth(.36,.68,sampleG(u+.51,v+.23,5));
      const ochre=smooth(.55,.85,sampleG(u+.17,v+.63,7));
      const shade=.68+.46*clamp(h)+.11*strata-.34*fissure;
      let R=mix(204,162,cool)+ochre*16,G=mix(190,159,cool)+ochre*4,B=mix(166,154,cool)-ochre*14;
      R=clamp(R*shade+grain*42,35,244);G=clamp(G*shade+grain*38,33,238);B=clamp(B*shade+grain*34,30,226);
      alb.set([R,G,B,255],i*4);
      const rv=clamp(255*(.78+.18*fissure-.14*(fbm-.5)+grain*.5),145,252);
      rgh.set([rv,rv,rv,255],i*4);
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const gx=(H[f(x-1,y)]-H[f(x+1,y)])*2.6,gy=(H[f(x,y+1)]-H[f(x,y-1)])*2.6;
      const inv=127/Math.sqrt(1+gx*gx+gy*gy);
      nrm.set([128+gx*inv,128+gy*inv,128+inv,255],4*f(x,y));
    }
    function mkMap(buf,color){
      const t=tex(canvas(n,n,ctx=>ctx.putImageData(new ImageData(buf,n,n),0,0)),1,1);
      if(!color)t.colorSpace='';
      t.anisotropy=Math.min(t.anisotropy,mobile?2:6);
      return t;
    }
    return {map:mkMap(alb,true),normalMap:mkMap(nrm,false),roughnessMap:mkMap(rgh,false)};
  })();
  const rockmap=rockTexSet.map;
  const cliff=new T.MeshStandardMaterial({map:rockTexSet.map,normalMap:rockTexSet.normalMap,roughnessMap:rockTexSet.roughnessMap,normalScale:new T.Vector2(.88,.88),roughness:.92,metalness:0,side:T.DoubleSide,vertexColors:true,envMapIntensity:.22});
  // Realistisches Bergmaterial für das Wasserfall-Massiv: Weltkoordinaten-Schichtung,
  // Verwitterungsstreifen, hangabhängige Macchia und nasser Glanz in der Gischtzone.
  const mountainMat=new T.MeshStandardMaterial({map:rockTexSet.map,normalMap:rockTexSet.normalMap,roughnessMap:rockTexSet.roughnessMap,normalScale:new T.Vector2(1.18,1.18),roughness:.94,metalness:0,side:T.DoubleSide,vertexColors:true,envMapIntensity:.24});
  mountainMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vMtnWPos;varying vec3 vMtnWNorm;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvMtnWPos=(modelMatrix*vec4(transformed,1.)).xyz;\nvMtnWNorm=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader='varying vec3 vMtnWPos;varying vec3 vMtnWNorm;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'vec3 wp=vMtnWPos,wn=normalize(vMtnWNorm);',
        'float sw=sin(wp.x*.026+wp.z*.022)*5.4+sin(wp.x*.072-wp.z*.058)*2.1+cos(wp.z*.13+wp.x*.09)*.85;',
        'float sy=wp.y+sw;',
        'float s1=sin(sy*.32),s2=sin(sy*1.12+sin(wp.x*.11)*.9),s3=cos(sy*2.65+wp.z*.08);',
        'float bedSeam=smoothstep(.76,.99,abs(s2))*.22+smoothstep(.82,.99,abs(s3))*.11;',
        'float crackV=smoothstep(.84,.99,abs(sin(wp.x*.19-wp.z*.17+sin(wp.y*.08)*1.8)))*(1.-abs(wn.y))*.16;',
        'float streak=.5+.5*sin(wp.x*.23+wp.z*.18+sin(wp.y*.055)*2.1);',
        'vec3 warmStone=vec3(.88,.81,.70),coolStone=vec3(.58,.60,.62),ironVein=vec3(.69,.56,.44);',
        'vec3 geoTint=mix(coolStone,warmStone,.5+.36*s1+.14*s2);',
        'geoTint=mix(geoTint,ironVein,smoothstep(.55,.92,sin(sy*.19+1.4))*.38);',
        'geoTint*=(1.-bedSeam-crackV)*(.92+.13*streak);',
        'float slopeUp=smoothstep(.50,.82,wn.y);',
        'float patchN=.5+.5*sin(wp.x*.052+wp.z*.044)*cos(wp.x*.091-wp.z*.076);',
        'float altMask=smoothstep(14.,38.,wp.y);',
        'float scrub=slopeUp*altMask*smoothstep(.24,.74,patchN+.22*wn.y);',
        'vec3 macchia=mix(vec3(.28,.39,.20),vec3(.45,.51,.27),patchN);',
        'vec3 dryGrass=vec3(.57,.53,.35);',
        'vec3 veg=mix(dryGrass,macchia,smoothstep(.15,.72,patchN));',
        'vec3 rockFinal=mix(geoTint,veg,scrub*.78);',
        'float fallD=length((wp.xz-vec2(756.,367.))*vec2(.012,.015));',
        'float wetMask=(1.-smoothstep(.45,1.08,fallD))*smoothstep(225.,190.,wp.y);',
        'rockFinal=mix(rockFinal,rockFinal*vec3(.52,.58,.60),wetMask*.58);',
        'diffuseColor.rgb*=rockFinal*1.28;'
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>',[
        '#include <roughnessmap_fragment>',
        'float fallDr=length((vMtnWPos.xz-vec2(756.,367.))*vec2(.012,.015));',
        'float wetR=(1.-smoothstep(.42,1.02,fallDr))*smoothstep(225.,185.,vMtnWPos.y);',
        'roughnessFactor=mix(roughnessFactor,.30,wetR*.75);'
      ].join('\n'));
  };
 // Dieselbe verwitterte Kalksteinform pro Instanz. Gemeinsame Normalen
 // vermeiden die dreieckigen Lichtkanten des früheren Ikosaeders.
 const rockBody=new T.SphereGeometry(1,mobile?11:16,mobile?7:10);
 const rp=rockBody.attributes.position;
 for(let j=0;j<rp.count;j++){
   const x=rp.getX(j),y=rp.getY(j),z=rp.getZ(j);
   const v=1+.096*Math.sin(3.1*x+1.83*y+1.7*z)+.054*Math.sin(4.23*z-3.1*y+2.3*x)+.028*Math.cos(8*y-2*x);
   rp.setXYZ(j,x*v+.128*y,.94*y*v+.058*z,z*v-.123*y)
 }
 rockBody.computeVertexNormals();
 const rockTex=rockmap.clone();rockTex.repeat.set(2.4,1.18);rockTex.needsUpdate=true;
 materials.boulder=[rockBody,new T.MeshStandardMaterial({map:rockTex,roughness:.89,envMapIntensity:.22})];
 const boulder=(...args)=>put('boulder',...args);
 const seaSide=i=>1-band(i,k.at(6)-18,k.at(27.5),44);
 const hillSide=i=>(1-P[i].city)*(1-P[i].forest);
 const boroughs=[1.82,5.24,28.92,33.3].map(k.at);
 const village=i=>Math.max(...boroughs.map(j=>band(Math.abs(i-j),0,17,18)));
 function relief(i,s,row){
   const q=P[i],b=q.wall,drop=seaSide(i),v=village(i),hill=hillSide(i),a=i*tau/N;
   const wave=(Math.sin(38*a+1.6*row)*.55+.28*Math.sin(91*a)+.17*Math.sin(a*143+row));
   const width=[.23,1.35,5,12,22,35,45,51][row]+wave*[0,.18,1,1.6,2.5,3.8,5.3,6.1][row];
   const country=[-.68,-.08,.38,1.5,4,8,12,18][row]*(.6+.4*Math.sin(a*15));
   const wood=[-.47,.04,.74,1.7,3.2,6,9,13][row];
   const low=mix(country,wood,q.forest)*(1-q.city)+(-.25*q.city);
   let h;
   if(q.pass>.001){
     const d=mix(width,[.23,1.35,4,8,12,16,19,21][row],q.pass);
     const inward=(s===1?q.k:-q.k)>.004;
     const terrace=[-.61,-.1,.28,1.1,3.8,5.3,5.56,4.1][row]*(inward?.4:1.55);
     return [s*(b+d),mix(low,terrace+wave*row*.29,q.pass)];
   }
   if(q.roadworks){
     const n=forest[0],cut=s<0&&i<n||s>0&&i>forest[1]-5;
     const lift=cut?0:1.75*smooth(11,51,width);
     return [s*(b+width),-.43+.003*width+lift];
   }
   if(s===-1){
     const y=[-.26,-.52,-3,-9,-18,-32,-53,-q.p.y-4][row];
     h=mix(low,Math.max(-q.p.y-5,y+(row<7?wave*row*.54:0)),drop);
   }else{
     const z=[-.36,1,5,11,19,29,39,47][row];
     h=mix(low,z*(.88+.23*Math.sin(13*a)+.14*Math.sin(26*a))*(1-.33*v)+wave*row*.77,drop*hill);
   }
   return [s*(b+width),h];
 }
 for(const s of [-1,1]){
   const A=[],U=[],I=[],colors=[];
   for(let i=0;i<=N;i++){
     const m=i%N,q=P[m],a=seaSide(m);
     for(let j=0;j<8;j++){
       const [d,h]=relief(m,s,j),p=point(m,d,h);
       A.push(p.x,p.y,p.z);U.push(i*dl/12,j*j/6+.08*Math.sin(i*.65));
       const g=C(s===1?0x618535:0x68853b).lerp(C(0x5b6536),q.forest);
       const exposed=(s===1?hillSide(m):1)*a*clamp((j<4||s===-1?.97:.25)+.29*Math.sin(m*.36+j*.4));
       g.lerp(C(0xede1d0),exposed).multiplyScalar((.73+.43*r())*(j===0?.55:1)*(q.forest>.6?.66+.27*Math.sin(m*.89+j*1.16):1));colors.push(g.r,g.g,g.b);
       if(i&&j&&!(i>k.bridge[0]&&i<=k.bridge[1])){const t=i*8+j;I.push(t-9,t-8,t,t-9,t,t-1)}
     }
   }
   const mesh=add(c.geo(A,U,I,colors),cliff);mesh.userData.rvStrip=true;mesh.name='Falesie';
 }
 // Inseln und Luftperspektive am Horizont.
 for(let i=0;i<92;i++){
   const a=tau*i/92,rad=1730+72*Math.sin(7*a);
   stone(new V(Math.cos(a)*rad,-15,Math.sin(a)*rad),94+r()*135,24+r()*54,98+r()*111,0x598573,a,.2);
 }
 // Kleine Segelboote vor den Kaps.
 const sails=[];
 for(let i=0;i<39;i++){
    const idx=pick([k.at(.15+r()*8.9),k.at(28.6+r()*5.28)]),p=point(idx,-135-r()*268);p.y=.62;
    stone(p,4.2,.96,1.47,0xfffcdd,.35);
    box(p.clone().add(new V(0,5,0)),.095,10,.095,0x60534b);
    const X=p.x,Z=p.z;
    sails.push(X-.14,1.9,Z,X-.14,10.6,Z,X-3.75,1.9,Z+1,X+.16,2,Z,X+.16,9,Z,X+2.7,2,Z-.6);
 }
 add(c.geo(sails),basic({color:0xfff6df,side:T.DoubleSide}));
 // Vegetation. Kleine Kronen in der Nähe, zusammengefasste Kronen für den Hang.
 const bark=texture(128,256,(x,w,h)=>{
   const a=rng(311);rect(x,'#bc9774',0,0,w,h);
   for(let j=0;j<3000;j++){
     const u=a()*w,v=a()*h; x.beginPath();x.moveTo(u,v);x.quadraticCurveTo(u+3,v+8,u-1.6,v+7+26*a());
     x.lineWidth=.2+a()*2;x.strokeStyle=j%3?'#30190f52':'#f9dda247';x.stroke()
   }
 });
 materials.bark=[new T.CylinderGeometry(.19,.51,1,mobile?6:8,1,true),lit({map:bark})];
 const tuft=texture(mobile?256:512,128,(x,w,h)=>{
   const a=rng(427);
   x.scale(w/256,1);
   // Schmale Horste, nach außen niedrigere Halme, dunkle Wurzelzone.
   for(let n=0;n<350;n++){
     const stem=n%17,origin=14+stem*13.8,u=origin+(a()-.5)*8;
     const v=124-(16+91*a())*(.63+.26*Math.cos(stem*2.7)+.09*Math.sin(stem*.7));
     const lean=(a()-.5)*28;
     x.beginPath();x.moveTo(u-.92,h);x.quadraticCurveTo(u+lean*.28,v+11,u+lean,v);x.quadraticCurveTo(u+lean*.22,v+20,u+1,h);
     x.fillStyle=pick(['#8b995c','#b2b777','#697443','#98a461','#4f5c2c']);x.fill();
     if(n%14===0)disc(x,n%3?'#fbdfa7':'#dfa253',u+lean,v,1.67)
   }
   x.globalCompositeOperation='source-atop';
   rect(x,gradient(x,[[0,'#ffd26720'],[.46,'#58592722'],[1,'#312914cb']],0,h),0,0,256,h);
 });
 function crossed(map,n,colour=0xffffff){
   const geoms=[];
   for(let j=0;j<n;j++)geoms.push(new T.PlaneGeometry(1,1).rotateX(j?.21:-.16).rotateY(j*pi/n));
   return [T.mergeGeometries(geoms),basic({map,alphaTest:.49,side:T.DoubleSide,color:colour})]
 }
  materials.leaves=c.foliageKit(c.R,'broad',false,WORLD.sun,clock);
  materials.needles=c.foliageKit(c.R,'fir',false,WORLD.sun,clock);
  materials.cypress=c.foliageKit(c.R,'cypress',false,WORLD.sun,clock);
  materials.grass=crossed(tuft,2);
  // Küstenpalmen (Phönix-Palmen): ein einzelner instanziierter Wedelkranz mit Fieder-Textur.
  const palmTex=texture(mobile?128:256,mobile?256:512,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    const mid=w*.5;
    x.strokeStyle='#5b7c34';x.lineWidth=Math.max(3,w*.035);x.beginPath();x.moveTo(mid,h);x.lineTo(mid,h*.05);x.stroke();
    const pairs=26;
    for(let i=0;i<pairs;i++){
      const f=i/pairs,y=h*(.94-f*.88),span=w*(.47*Math.sin(Math.pow(f,.78)*pi*.94)+.04);
      for(const sd of [-1,1]){
        x.fillStyle=i%3===0?'#6e943c':i%2?'#4f7b30':'#7ea245';
        x.beginPath();x.moveTo(mid,y);x.quadraticCurveTo(mid+sd*span*.55,y-h*.026,mid+sd*span,y+h*.024);
        x.quadraticCurveTo(mid+sd*span*.48,y+h*.008,mid,y+h*.018);x.closePath();x.fill();
      }
    }
  });
  const palmCrownGeo=(()=>{
    const pos=[],uv=[],idx=[];
    const fronds=mobile?7:10,segs=4;
    for(let f=0;f<fronds;f++){
      const ang=tau*f/fronds+(f%2?.22:0),ca=Math.cos(ang),sa=Math.sin(ang);
      const tier=f%2?1:.76,len=1.05*tier,arch=.42+.24*(f%3===0?1:.45),droop=.56-.18*(f%2);
      const base=pos.length/3;
      for(let s=0;s<=segs;s++){
        const t=s/segs,r0=t*len,y=Math.sin(t*pi*.85)*arch-t*t*droop;
        const halfW=(.26*Math.sin(t*pi*.9)+.04)*tier;
        const rx=-sa*halfW,rz=ca*halfW;
        pos.push(ca*r0-rx,y-.05*t,sa*r0-rz,ca*r0+rx,y-.05*t,sa*r0+rz);
        uv.push(0,1-t,1,1-t);
        if(s){const k0=base+s*2;idx.push(k0-2,k0-1,k0,k0-1,k0+1,k0);}
      }
    }
    return c.geo(pos,uv,idx);
  })();
  materials.palm=[palmCrownGeo,lit({map:palmTex,alphaTest:.38,side:T.DoubleSide})];
  // Agaven- & Farn-Rosette (für Küstenfelsen in Blaugrau, im Wald als sattgrüne Farne).
  const agaveGeo=(()=>{
    const pos=[],idx=[],col=[];
    const blades=mobile?6:9;
    for(let b=0;b<blades;b++){
      const ang=tau*b/blades+(b%2?.19:0),ca=Math.cos(ang),sa=Math.sin(ang);
      const tilt=.55+(b%3)*.18,len=.85+(b%2)*.24,base=pos.length/3;
      const rx=-sa*.15,rz=ca*.15;
      pos.push(-rx,0,-rz,rx,0,rz,ca*len*.52-rx*.6,tilt*.68,sa*len*.52-rz*.6,ca*len*.52+rx*.6,tilt*.68,sa*len*.52+rz*.6,ca*len,tilt*.78-.12,sa*len);
      col.push(.55,.58,.55,.55,.58,.55,.88,.92,.88,.88,.92,.88,1,1,.96);
      idx.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4);
    }
    return c.geo(pos,null,idx,col);
  })();
  materials.agave=[agaveGeo,lit({side:T.DoubleSide,vertexColors:true})];
  materials.cup=[new T.SphereGeometry(1,mobile?6:8,mobile?5:7),lit({flatShading:true})];
  materials.pine=[new T.ConeGeometry(1,1,8),lit({flatShading:true})];
  const greens=[0x8c9847,0x758644,0x536e3c,0x95a44f,0x608141,0x53704d,0x839243];
  const oliveGreens=[0x8ea378,0x9cb083,0x7e9469,0xa5b68c];
  const blooms=[0xdc3c7a,0xee6d52,0xf5c842,0x9a7ad4,0xf4ebd6,0x649042,0x528044];
  const sprig=rng(39160);
  function palmTree(p,h){
    const rot=r()*tau,lean=.08+sprig()*.12,dx=-Math.sin(lean)*Math.cos(rot),dz=Math.sin(lean)*Math.sin(rot);
    put('bark',p.clone().add(new V(dx*h*.45,h*.48,dz*h*.45)),h*.042,h*.98,h*.042,0xa28365,rot,lean);
    const crown=p.clone().add(new V(dx*h*.94,h*.94,dz*h*.94));
    const spread=h*(.42+sprig()*.12);
    put('palm',crown,spread,spread*.76,spread,pick([0xa8c96c,0x92ba5b,0xbad47b]),rot);
  }
  function umbrellaPine(p,h){
    const rot=r()*tau,tilt=(sprig()-.5)*.11,dx=-Math.sin(tilt)*Math.cos(rot),dz=Math.sin(tilt)*Math.sin(rot);
    put('bark',p.clone().add(new V(dx*h*.4,h*.42,dz*h*.4)),h*.034,h*.88,h*.034,0x8f664b,rot,tilt);
    const top=p.clone().add(new V(dx*h*.86,h*.86,dz*h*.86));
    const W=h*(.92+sprig()*.24),H=h*(.31+sprig()*.08);
    put('leaves',top,W,H,W,pick([0x66843c,0x557536,0x769244]),rot);
    if(!mobile||sprig()<.65){
      put('leaves',top.clone().add(new V(Math.cos(rot)*W*.2,H*.36,Math.sin(rot)*W*.2)),W*.66,H*.72,W*.66,pick([0x839e4b,0x708f42]),rot+1.1);
    }
  }
  function oliveTree(p,h){
    const rot=r()*tau;
    put('bark',p.clone().add(new V(0,h*.28,0)),h*.055,h*.58,h*.055,0x897c6d,rot,(sprig()-.5)*.14);
    const W=h*(.95+sprig()*.22),H=h*(.64+sprig()*.15),col=pick(oliveGreens);
    put('leaves',p.clone().add(new V(0,h*.65,0)),W,H,W,col,rot);
    if(!mobile)put('leaves',p.clone().add(new V(Math.cos(rot)*W*.22,h*.72,Math.sin(rot)*W*.22)),W*.6,H*.75,W*.6,col,rot+1.4);
  }
 function cypress(p,h){
   const w=h*(.20+sprig()*.083);
   put('bark',p.clone().add(new V(0,h*.19,0)),h*.029,h*.44,h*.029,0x866a50);
   put('cypress',p.clone().add(new V(0,h*.57,0)),w,h*.97,w,pick([0x426e4c,0x5e733a,0x386342]),r()*tau,(r()-.5)*.064);
 }
 function tree(p,h,type,near){
    const col=C(pick(greens)).multiplyScalar(1.29+sprig()*.62);
    const y=p.y,rot=r()*pi,tilt=(r()-.5)*.127;
    const dx0=-Math.sin(tilt)*Math.cos(rot),dz0=Math.sin(tilt)*Math.sin(rot);
    const trunk=h*.76,thick=h*(.027+sprig()*.019);
    put('bark',p.clone().add(new V(dx0*trunk*.41,h*.31,dz0*trunk*.41)),thick,h*.89,thick,0x998e81,rot,tilt);
    if(type===2){
      put('needles',p.clone().add(new V(0,h*.73,0)),h*.50,h*.98,h*.50,C(sprig()<.5?0x537044:0x4f7050).multiplyScalar(1.5+sprig()*.43),r()*pi);
      return;
    }
    const crown=type===1?.79:.69;
    const W=h*(type===1?.96:.92)*(.92+.22*sprig()),H=h*(type===1?.50:.81)*(.83+.35*sprig());
    put('leaves',p.clone().add(new V(dx0*h*crown,h*crown,dz0*h*crown)),W,H,W,col,r()*pi,(sprig()-.5)*.38,(sprig()-.5)*.4);
    if(!near){
      // Breite, mehrstämmige Pinien auf der Allee.
      if(type===1&&h>11&&sprig()>.24){
        const width=W*(.39+.32*sprig()),a=rot*2;
        put('leaves',p.clone().add(new V(Math.cos(a)*W*.18,h*crown+.14*H,Math.sin(a)*W*.18)),
          width,H*.89,width,col.clone().multiplyScalar(1.11),a,-.27);
      }
      return;
    }
    for(let n=0;n<(mobile?4:6);n++){
      const a=n*2.39+r()*.51,rad=W*(.185+.116*r()),dx=rad*Math.cos(a),dz=rad*Math.sin(a);
      const q=p.clone().add(new V(dx,h*crown+H*(r()-.53)*.63,dz));
      const z=W*(.36+r()*.32);
      const sunward=(dx*WORLD.sun[0]+dz*WORLD.sun[2])/rad;
      const tint=col.clone().multiplyScalar((.81+.57*r())*(1+.34*sunward));
      put('leaves',q,z,z*(type===1?.69:1.02),z,tint,a,(sprig()-.5)*.77,(sprig()-.5)*.81);
      if(n<3){
        const root=h*(.32+.17*r()),branchBase=y+root,dy=q.y-branchBase;
        // Auch am geneigten Stamm ohne Lücken ansetzen.
        const ox=dx0*root,oz=dz0*root,dr=Math.hypot(dx-ox,dz-oz);
        put('bark',new V(p.x+(dx+ox)*.5,branchBase+dy*.5,p.z+(dz+oz)*.5),h*.015,Math.hypot(dr,dy),h*.015,0x96816d,-Math.atan2(dz-oz,dx-ox),-Math.atan2(dr,dy))
      }
    }
 }
  for(let i=0;i<N;i++){
    const q=P[i],m=seaSide(i),v=village(i);if(q.roadworks||q.guado||q.capo>.56)continue;
    if(i>=k.bridge[0]-2&&i<=k.bridge[1]+2)continue;
    if(m>.12){
      // Küstenmauer-Pfeiler & Reflektoren entlang der Meerseite.
      if(v<.58&&i%(mobile?5:4)===0&&q.pass<.2){
        put('plinth',point(i,-(q.wall+.24),.42),.58,.96,.58,0xe5d5ba,q.h);
        put('plinth',point(i,-(q.wall+.24),.94),.72,.14,.72,0xf7ebd2,q.h);
        if(i%12===0)put('glow',point(i,-(q.wall+.05),.72),.16,.14,.16,0xffd078,q.h);
      }
      // Kurven-Leitpfosten an engeren Küstenbögen.
      if(Math.abs(q.k)>.0085&&i%3===0&&q.pass<.15){
        const out=q.k>0?-1:1;
        put('post',point(i,out*(q.wall+.18),.55),.14,1.1,.14,0xefe7d6,q.h);
        put('glow',point(i,out*(q.wall+.16),.92),.17,.2,.17,out<0?0xff8c2a:0xfff6cf,q.h);
      }
      // Trockenstein-Terrassenmauern am sonnigen Hang mit Olivenbäumen und Agaven.
      if(v<.40&&q.pass<.32&&i%6===0){
        const [d2,y2]=relief(i,1,2);
        put('plinth',point(i,d2-.6,y2+.45),.85,1.85,12.5,pick([0xcab79b,0xbfa98c,0xd5c4ab]),q.h);
        if(i%12===0)oliveTree(point(i,d2+1.2,y2+.95),5.2+r()*3.4);
        if(i%18===0){
          const [d3,y3]=relief(i,1,3);
          put('plinth',point(i,d3-.8,y3+.35),.95,2.2,14.5,0xc2ae92,q.h);
        }
      }
      // Küstenpalmen an Promenade, Dorfeinfahrten und sonnigen Aussichtspunkten.
      if(q.pass<.15&&i%(mobile?15:11)===0){
        const sd=(v>.25||i%22===0)?-1:1;
        const pY=sd<0?-1.1:.12;
        palmTree(point(i,sd*(q.wall+(sd<0?1.85:2.4)),pY),7.5+r()*4.5);
      }
      // Küstenlaternen nahe den Ortschaften und am Start-/Zielbereich.
      if(i%10===0&&q.pass<.2&&(v>.12||i<95||i>N-85)){
        put('iron',point(i,q.wall+.62,3.15),.16,6.3,.16,0x2c3c39,q.h);
        put('glow',point(i,q.wall+.42,6.28),.44,.64,.44,0xffe49e,q.h);
      }
      // Felsen & blaugraue Küsten-Agaven am Straßenrand.
      if(i%7===0&&v<.42){
        const w=2+r()*3.2,ht=m*(2.2+r()*4.2);
        boulder(point(i,q.wall+w+1.55,ht*.24),w*.96,ht*.88,4.6+r()*4.2,pick([0xd4c4a8,0xe3d5bf,0xc0ad98,0xd4cbb8]),q.h,.12);
        put('agave',point(i,q.wall+1.45,.32),1.55+r()*.7,1.45+r()*.5,1.55+r()*.7,pick([0x5a8c79,0x6d9c86,0x4c7c6d]),r()*tau);
      }
      if(i%3===0){
        const a=point(i,-q.wall-38-r()*39);a.y=-2;
        boulder(a,4+r()*12,4+r()*14,8+r()*13,pick([0x898375,0x807e6b,0x8c816f]),q.h,.2);
      }
      // Abwechslungsreiche Hangvegetation: Schirm-Pinien, Zypressen, Olivenhaine & Laubkronen.
      for(const row of [2,3,4,5]){
        const chance=row>3?(mobile?.36:.46):(mobile?.30:.38);
        if(r()>chance||v>.32&&row<5)continue;
        const [d,y]=relief(i,1,row),p=point(i,d,y-1.5),h=5.5+r()*9.5,kind=r();
        if(kind<.26)cypress(p,h);
        else if(kind<.54)umbrellaPine(p,h*1.12);
        else if(kind<.76&&row<4)oliveTree(p,h*.78);
        else tree(p,h,1,row<3);
      }
      // Üppiger blühender Oleander-, Bougainvillea-, Mimosen- & Kräutersaum am Straßenrand.
      if(i%2===1&&v<.82){
        const sd=i%4===3?-1:1;
        if(sd===1||r()<.52){
          const p=point(i,sd*(q.wall+1.25),sd===1?.18:-1.35);
          put('leaves',p,3.5+r()*1.9,2.2+r()*1.4,4.1+r()*1.8,pick(blooms),q.h+(r()-.5)*.4);
          if(!mobile||i%4===1)put('grass',point(i,sd*(q.wall+.68),.35),3.7,1.22,3.7,0xffffff,q.h);
          if(sd===1&&i%6===3)put('agave',point(i,q.wall+1.05,.24),1.25+r()*.5,1.2+r()*.4,1.25+r()*.5,0x649680,r()*tau);
        }
      }
      // Terrakotta-Pflanzkübel mit Bougainvillea an Dorfeinfahrten & Aussichtspunkten.
      if(i%8===2&&v>.18&&v<.88){
        const p=point(i,q.wall+.78,.42);
        put('post',p,.62,.76,.62,0xb35d3b,q.h);
        put('leaves',p.clone().add(new V(0,.78,0)),1.5,1.18,1.5,pick([0xdc3c7a,0x55843c,0xf0704a,0xf5c842]),q.h);
      }
    }else if(q.forest<.05&&q.city<.15){
      // Viale dei Cipressi & Hinterland: Zypressenallee, Schirm-Pinien, Oleander, Steinmäuerchen & Laternen.
      for(const sd of [-1,1]){
        if(i%3===1)cypress(point(i,sd*(q.wall+2.25+sprig()*1.3),-.35),8.5+r()*6.5);
        if(i%4===0)umbrellaPine(point(i,sd*(q.wall+10.5+r()*12),.12),11+r()*9);
        else if(i%5===2)oliveTree(point(i,sd*(q.wall+8.5+r()*9),.1),6.5+r()*3.5);
        if(i%2===0)put('leaves',point(i,sd*(q.wall+3.4),.26),5.6+r()*2.4,3.1+r()*1.5,8.2+r()*3.2,pick(i%4===0?blooms:greens),q.h);
        if(i%4===0)put('plinth',point(i,sd*(q.wall+.65),.42),.55,.92,10.5,0xd8c8ae,q.h);
        if(i%8===0){
          const d=sd*(q.wall+.95);
          put('iron',point(i,d,3.25),.17,6.5,.17,0x2a3934,q.h);
          put('glow',point(i,d,6.6),.5,.72,.5,0xffe296,q.h);
        }
      }
      if(q.isl>1.6&&i%3===0){
        if(i%6===0)cypress(point(i,0,.38),7.5+r()*2.5);
        else put('leaves',point(i,0,.48),2.6,1.5,5.2,pick(blooms),q.h);
      }
    }
  }
 // Dichte Baumreihen, versetzte Stämme und bodennaher Bewuchs.
 for(let i=forest[0]-19;i<forest[1]+18;i++){
   const q=P[i],dens=band(i,...forest,19);
   for(const s of [-1,1]){
     for(let j=0;j<4;j++){
       if(q.roadworks)continue;
       if(r()>(j===0?.73:j===1?.92:.74)*dens)continue;
       const d=q.wall+1.52+j*5+r()*(3.25+j*1.7),h=10+r()*9+j*2;
       // Der Waldboden steigt beidseitig an. Eine versetzte zweite Schicht
       // aus Farnen und Jungwuchs schließt die Lücke unter den hohen Kronen.
       if(j>0&&sprig()<.57){
          const w=4.2+sprig()*6.1;
          put('leaves',point(i,s*d,.83+j*.91+sprig()*1.4),
           w,2.1+w*.57,w,greens[(i*3+j)%7],sprig()*tau,sprig()*.69-.31);
       }
       const type=r()<.19?2:r()<.25?1:0,p=point(i,s*(d+(type===2?2.16:0)),-.62+j*.7);tree(p,h,type,j<2);
       if(j===1&&i%3!==0){
         put('leaves',point(i,s*(d-.8),4.3+Math.sin(i)*1.8),7.7,7,7.7,greens[i%greens.length],q.h+1.2);
       }
       if(!j){
         c.shade.push([p.x,p.z,p.y+h*.68,2.7]);
         const b=point(i,s*(d-1),h*.63);
         put('leaves',b,10.4,6.8,10.4,pick([0x5f7935,0x859447,0x466235]),q.h+.25);
         put('leaves',point(i,s*(d-.8),h*.52),7.4,6,7.4,0x486136,q.h)
       }
     }
     if(dens>.23){
       for(let j=0;j<2;j++){
         const d=q.hw+.74+r()*.79+j*.45,h=.53+r()*.49;
         put('grass',point(i,s*d,h*.26+.045),3.95,h,1.46,0xb6bd82,q.h+pi/2+(r()-.5)*.8);
       }
       const d=q.wall+1.27+r()*2.9;
       if(!q.roadworks&&i%2===0)put('leaves',point(i,s*(q.wall+1.03),.36),4.15,2.18,5.84,0x698035,q.h+.17);
       put('leaves',point(i,s*d,.23+sprig()*.53),5,1.6+r()*3.43,5,0x577441,q.h-.8,sprig()*.83-.4);
       put('leaves',point(i,s*(d-.41),.38+sprig()*.44),3.7,2.13,3.7,pick(greens),q.h+.57,.33-sprig()*.72);
        if(!q.roadworks&&i%(mobile?4:3)===0){
          put('agave',point(i,s*(q.hw+.95+r()*.8),.14),1.45+r()*.65,1.15+r()*.45,1.45+r()*.65,pick([0x3c6f2a,0x518332,0x47772d]),r()*tau);
        }
        if(!q.roadworks&&i%14===0){
          boulder(point(i,s*(q.wall+1.85),.35),1.5+r()*1.2,1.1+r()*.9,2.2+r()*1.4,0x5d6748,q.h,.18);
        }
        if(i%11===1){
          box(point(i,s*(q.wall+.25),.42),.14,1.1,.14,0xbfb999,q.h);
          put('glow',point(i,s*(q.wall+.25),.78),.17,.23,.17,s===1?0xf76f14:0xfff4bc,q.h)
        }
     }
   }
 }
  // Volumetrisch wirkende Lichtfächer aus dem Kronendach. Beginnen über dem Boden
  // (nie aus der Fahrbahn) und setzen in Runde 1 erst nach dem ersten Walddrittel ein.
  const beamsGeo=[],beamsUV=[],beamsI=[],beamsCol=[];
  const sun=new V(...WORLD.sun).normalize();
  const forestSpan=Math.max(1,forest[1]-forest[0]);
  for(let i=forest[0]+8;i<forest[1]-4;i+=4+Math.floor(r()*5)){
    const prog=(i-forest[0])/forestSpan;
    const base=point(i,(r()-.5)*7.5,1.55+r()*1.1),axis=sun.clone().cross(P[i].t).normalize();
    for(let j=0;j<6;j++){
      const a=base.clone().addScaledVector(axis,r()*6.5-3.25);
      const b=a.clone().addScaledVector(sun,24+r()*8),W=j===0?3.9:r()*.75+.16;
      const n=beamsGeo.length/3;
      for(const p of [a,b])for(const side of [-1,1]){
        const z=p.clone().addScaledVector(axis,side*W*(p===a?1.08:.52));
        beamsGeo.push(z.x,z.y,z.z);beamsUV.push(side,p===a?0:1);
        beamsCol.push(prog,0,0);
      }
      beamsI.push(n,n+1,n+2,n+1,n+3,n+2)
    }
  }
  const shaftHour={value:0};
  const shaftMat=new T.ShaderMaterial({uniforms:{uHour:shaftHour},vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:[
    'varying vec2 v;varying float dist;varying float vProg;',
    'void main(){v=uv;vProg=color.r;vec4 p=modelViewMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}'
  ].join('\n'),
  fragmentShader:[
    'uniform float uHour;varying vec2 v;varying float dist;varying float vProg;',
    'void main(){',
    'float thirdMask=mix(smoothstep(.34,.46,vProg),smoothstep(.06,.16,vProg),uHour);',
    'float a=(1.-smoothstep(.0,1.,abs(v.x)))*smoothstep(0.,.38,v.y)*(1.-smoothstep(.76,1.,v.y));',
    'a*=smoothstep(4.,14.,dist)*(1.-smoothstep(54.,148.,dist))*thirdMask;',
    'vec3 col=mix(vec3(1.,.86,.56),vec3(1.,.68,.30),uHour);',
    'gl_FragColor=vec4(col,a*(.11+.035*sin(v.x*19.)));',
    '}'
  ].join('\n')});
  const shafts=add(c.geo(beamsGeo,beamsUV,beamsI,beamsCol),shaftMat);shafts.renderOrder=4;shaftMat.forceSinglePass=true;shafts.userData.rvStrip=true;
 const moss=texture(128,256,(x,w,h)=>{rect(x,gradient(x,[[0,'#503c25'],[.5,'#605434'],[1,'#626738']],0,h),0,0,w,h);grit(x,w,h,4,2600,4)});
 const mo=lit({map:moss,side:T.DoubleSide});
 for(const s of [-1,1]){
   const A=[],U=[],I=[];
   for(let i=forest[0];i<=forest[1];i++){
     const q=P[i],p=point(i,s*(q.hw-.13+.12*Math.sin(2.4*i)),.036),b=point(i,s*(q.wall+.98),.17);
     A.push(p.x,p.y,p.z,b.x,b.y,b.z);U.push(i*.7,0,i*.7,.988);
     const n=A.length/3;if(n>2)I.push(n-4,n-3,n-2,n-2,n-3,n-1)
   }
   add(c.geo(A,U,I),mo);
 }
 // Fassaden, Fensterläden, Terrakotta und Markisen
 function facade(x,w,h,city){
   rect(x,'#fff6df',0,0,w,h);
   for(let j=0;j<5;j++){
     const y=j*128;
     rect(x,'#c9bba1',0,y,w,4);rect(x,'#fffdeb',0,y+4,w,3);
     for(let l=0;l<3;l++){
       const a=l*128+41;
       rect(x,'#6f655054',a-5,y+29,61,83);
       rect(x,'#fffdf2',a-4,y+24,56,81);rect(x,'#253642',a,y+28,48,74);
       for(const s of [-1,1]){
         let b=a+24+s*37-11;
         rect(x,city?'#544f44':'#274741',b,y+28,23,74);
         for(let t=0;t<16;t++)rect(x,'#9baba34e',b+2,y+31+t*4,18,1.6)
       }
       rect(x,'#637785',a+3,y+32,42,23);
       rect(x,'#f8eaca',a+23,y+27,2,75);rect(x,'#decdae',a,y+53,48,3);
       rect(x,'#f2e7d0',a-8,y+101,64,5);
       if((j+l)%3===1){
         rect(x,'#443a32',a-18,y+85,84,3);
         for(let b=0;b<=10;b++)rect(x,'#504032',a-18+b*8,y+85,2,20);
         rect(x,'#464930',a-7,y+93,61,8);
       }
       if(city&&j===4){
         rect(x,'#352f2d',a-31,y+9,112,117);
         rect(x,gradient(x,[[0,'#1c3440'],[1,'#da9a5d']],0,h),a-27,y+17,104,96);
         rect(x,'#2d2926',a+20,y+12,5,106);
         rect(x,'#5e3a23',a-25,y+46,100,6);
         for(let j=0;j<5;j++){rect(x,'#e7d5a5',a-22+18*j,y+62,11,24);rect(x,'#5e3c2c',a-23+18*j,y+87,13,6)}
         rect(x,'#bcddfb47',a-23,y+23,43,78)
       }
     }
   }
   grit(x,w,h,227,7800,2);
 }
 const stucco=[0xf9a141,0xffda73,0xfc8d78,0xe65439,0xffefa9,0x71c8b7,0xfac246,0xff9a96,0xfbe4c1,0xf48649,0xf3b599,0xe58749,0xe29d68,0x95c6d9];
 const paint=texture(384,640,(x,w,h)=>facade(x,w,h,false)),cityMap=texture(384,640,(x,w,h)=>facade(x,w,h,true));
 const plaster=KIT.pbr('beton',{map:paint,envMapIntensity:.3,emissiveMap:paint,emissive:0x25231e},1.2,2,.19);
 materials.casa=[cube,plaster];
 materials.palazzo=[cube,new T.MeshStandardMaterial({map:cityMap,emissiveMap:cityMap,emissive:0x534a3b,normalMap:plaster.normalMap,normalScale:plaster.normalScale,roughnessMap:plaster.roughnessMap,envMapIntensity:.33})];
 const roofGeo=c.geo([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.33,1,0,.33,1,0],null,[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);
 materials.roof=[roofGeo,lit({side:T.DoubleSide,flatShading:true})];
 // Gerundete Eckhäuser. Eine gemeinsame Hülle mit fortlaufenden Fensterachsen pro Seite.
 const shellX=[],shellU=[],shellI=[],ring=[];
 for(let a=0;a<4;a++)for(let n=0;n<4;n++){
   const t=pi*.5*(a+n/3);
   ring.push([(a===0||a===3?.345:-.345)+.155*Math.cos(t),(a<2?.345:-.345)+.155*Math.sin(t)])
 }
 for(let n=0;n<16;n++){
   const j=shellX.length/3,uv=[0,.075,.15,.225],u=uv[(n+1)%4],v=n%4===2?1:uv[(n+2)%4];
   for(let a of [0,1])for(const y of [-.5,.5]){
     const [x,z]=ring[(n+a)%16];shellX.push(x,y,z);shellU.push(a?v:u,y+.5)
   }
   shellI.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 const roundWall=c.geo(shellX,shellU,shellI);
 materials.roundTown=[roundWall,materials.palazzo[1]];
 materials.roundHill=[roundWall,plaster];
 materials.loggia=[new T.CylinderGeometry(.5,.5,1,16),lit({})];
 materials.cupola=[new T.SphereGeometry(.5,14,7,0,tau,0,pi*.5),lit({side:T.DoubleSide})];
 materials.hip=[new T.CylinderGeometry(.083,.703,1,4).rotateY(pi/4),lit({flatShading:true})];
 const ridgeGeo=c.geo([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.5,1,0,.5,1,0],null,[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);
 materials.ridge=[ridgeGeo,materials.roof[1]];
 function home(i,sd,dist,y,w,h,depth,tone,city){
   const rnd=rng(98231+i*51911+Math.round(dist*5313)+sd*71),rounded=rnd()<.33;
   const q=P[i],ang=q.h+sd*pi/2+(rnd()-.5)*(city?.09:.26);
   const shift=(rnd()-.5)*(city?2.45:1.55);
   dist+=rnd()*(city?5.8:3.4);depth*=.78+rnd()*.29;
   w*=.71+.34*rnd();h*=.77+.59*rnd();
   const origin=point(i,sd*dist,y).addScaledVector(q.t,shift);
   const place=(u,v,z=0)=>origin.clone().add(new V(Math.cos(ang)*u+Math.sin(ang)*z,v,-Math.sin(ang)*u+Math.cos(ang)*z));
   put(rounded?(city?'roundTown':'roundHill'):(city?'palazzo':'casa'),place(0,h*.5),w,h,depth,tone,ang);
   box(place(0,h),w+.18,.4,depth+.2,0xffe6be,ang);
   const shape=rnd(),tint=pick([0xc75430,0x964926,0xcb6343,0xba5734,0x84584a,0xa13f1d]),rise=1.6+r()*2.2;
   if(shape<.74){
     put(shape<.24?'hip':shape<.47?'ridge':'roof',place(0,h+.16+(shape<.24?rise*.5:0)),w+.66,rise,depth+.66,tint,ang)
   }else{
     for(let s of [-1,1]){
       box(place(0,h+.53,s*depth*.49),w,.83,.3,0xd19b6d,ang);
       box(place(s*w*.49,h+.53),.3,.83,depth,0xd19b6d,ang)
     }
     box(place(0,h+.83),w*.58,1.55,depth*.53,tone,ang);
     put('roof',place(0,h+1.6),w*.68,1.39,depth*.61,tint,ang)
   }
   if(rounded&&rnd()<.72){
     const u=w*(rnd()>.5?.34:-.34),z=depth*.35,rad=Math.min(w,depth)*.31;
     put('loggia',place(u,h*.5+.84,z),rad,h+1.67,rad,tone,ang);
     for(const g of [.37,.66,.98])put('loggia',place(u,h*g+1.9,z),rad+.4,.32,rad+.4,0xffe4bc,ang);
     put('cupola',place(u,h+1.72,z),rad+.69,rad*.92,rad+.69,rnd()<.4?0x4a897d:tint,ang)
   }
   if(r()<.6)box(place(-w*.26,h+1.51),.83,2.38,.8,0xf2bd85,ang);
   const front=depth/2;
   if(city||dist<23){
     const ans=pick([0x9b2e2f,0xd97532,0x217062,0x35526c]),H=city?5.8:h*.18;
     box(place(0,H,front+.7),w*.84,.22,1.55,ans,ang);
     for(let j=0;j<9;j++)box(place((j-4)*w*.09,H+.125,front+.71),w*.04,.045,1.57,0xfff3ce,ang);
     box(place(0,H-.16,front+1.4),w*.84,.38,.16,ans,ang);
     // Schmiedeeiserne Balkone mit Terrakottakästen.
     const bh=h*(city?.42:.58);
     box(place(0,bh,front+.55),w*.73,.24,1.34,0xffe6c0,ang);
     box(place(0,bh+.85,front+1.15),w*.73,.068,.07,0x2d3127,ang);
     for(let j=0;j<=8;j++)box(place((j/8-.5)*w*.73,bh+.42,front+1.15),.065,.81,.07,0x35312d,ang);
     box(place(-1.32,bh+.84,front+1.24),1.68,.37,.38,0xa33b24,ang);
     put('leaves',place(-1.33,bh+1.09,front+1.23),2.7,.95,.7,0x419a46,ang);
     put('leaves',place(-1.04,bh+1.22,front+1.35),1.62,.75,.49,0xff2475,ang);
     if(city){
       for(const s of [-1,1])box(place(s*(w*(rounded?.335:.5)-.4),h*.5,front+.19),.77,h,.61,0xe1ccaa,ang);
       for(const y of [.23,.61,.92])box(place(0,h*y,front+.3),w+.23,.38,.87,0xffe4bf,ang);
     }
     c.shade.push([place(0,0).x,place(0,0).z,q.p.y+y+h,w*.6])
   }
 }
 function tower(i,d,h){
   const q=P[i],b=h+3;
   box(point(i,d,h*.5),5.8,h+4,5.8,0xffda92,q.h);
   for(const a of [-1,1]){
     box(point(i,d+a*2.91,h-1.6),.2,4.35,2.28,0x382e2a,q.h);
     box(point(i,d,h-1.6).addScaledVector(q.t,2.9*a),2.28,4.32,.2,0x382e2a,q.h)
   }
   for(const a of [h-4.2,h+.9,h+1.5])box(point(i,d,a),6.43,.56,6.43,0xfff6d8,q.h);
   put('pine',point(i,d,b+2.6),4.13,8,4.13,0x388579,q.h);
   box(point(i,d,b+7.3),.15,3,.15,0xffe390,q.h);
   box(point(i,d,b+7.6),.17,.19,1.78,0xffe390,q.h)
 }
 for(const id of boroughs){
   for(let row=0;row<4;row++){
     for(let i=id-24+row*2;i<=id+23-row;i+=3+Math.floor(2*r())){
       const q=P[i],depth=8+r()*4,dist=q.wall+7.4+row*12+r()*1.23,h=14+r()*7;
       home(i,1,dist,row*10.4-3.25,9+r()*2.2,h+row*1.52,depth,pick(stucco),false)
     }
   }
   tower(id+2,37,44);
   for(let i=id-9;i<id+9;i+=3){
     const d=P[i].wall+10+r()*3;home(i,-1,d,-18,8+r()*4,12+r()*9,9,pick(stucco),false)
   }
    for(let i=id-20;i<id+22;i+=4)cypress(point(i,P[i].wall+1.6,-.3),6+r()*7);
    for(let i=id-16;i<=id+16;i+=8)palmTree(point(i,-(P[i].wall+2.2),-1.1),8.5+r()*3.5);
  }
  // Ligurische Hangvillen und Zypressen-Gehöfte in den offenen Küstenabschnitten.
  for(const uPos of [.65,3.45,4.35,17.9,19.4,31.2,32.15]){
    const vi=k.at(uPos),q=P[vi];
    if(q.ponte||q.roadworks)continue;
    const sd=uPos>17&&uPos<20?-1:1;
    home(vi,sd,q.wall+12.5,sd>0?2.5:-1.2,10.5,11.5,9.2,pick(stucco),false);
    cypress(point(vi-2,sd*(q.wall+6.5),sd>0?1.2:-.4),9.5);
    cypress(point(vi+2,sd*(q.wall+6.5),sd>0?1.2:-.4),8.5);
    palmTree(point(vi,sd*(q.wall+5.2),sd>0?.8:-.6),8.2);
  }
 for(let i=k.town[0];i<=k.town[1];i+=5){
   if(i>=hall[0]-9&&i<=hall[1]+12)continue;
   for(const s of [-1,1]){
     const q=P[i],w=14.75+r()*1.9,dist=q.wall+9.7+r()*2.6;
     home(i,s,dist,-1.7,w,17+r()*11,14,pick([0xfed69a,0xffdfc1,0xe3b98d,0xe1b096,0xffe5b3]),true);
     if(i%10<5){
       const d=s*(q.wall+1.09);
       put('post',point(i,d,3.3),.19,7,.19,0x2d372f);
       put('post',point(i,d,.78),.39,1.81,.39,0x283731);
       put('glow',point(i,d,6.86),.62,.92,.62,0xffde95,q.h);
       put('pine',point(i,d,7.56),.62,.61,.62,0x233d34);
        if(i%20<5)palmTree(point(i+2,d,-.15),8.2+r()*2.5);else cypress(point(i+2,d,-.2),6.5+r()*2)
     }
   }
 }
 tower(hall[0]-69,-37,37);tower(hall[1]+50,31,42);
 // Galleria del Sole. Die Arkade liegt auf dem ebenen Abschnitt zwischen zwei Plätzen.
 const x0=P[hall[0]].p.x,x1=P[hall[1]].p.x,xc=(x0+x1)/2,y0=34,z0=-496,L=x1-x0,W=11.6,bays=36,bay=L/bays;
 c.addRoof(hall[0],hall[1]);
 const here=(u,y,v)=>new V(x0+u,y0+y,z0+v+bend(x0+u));
 const cross=(n,s)=>n===17||n===18||s===1&&(n===7||n===8)||s===-1&&(n===26||n===27);
 const gold=0xcf8d32,ivory=0xffe6bd,bronze=0x59412e,glass=0xc3eeff;
 const shops=texture(2048,768,(x,w,h)=>{
   const a=rng(4041);
   for(let j=0;j<4;j++){
     x.save();x.translate(j*512,0);
     rect(x,'#f8deb4',0,0,512,768);
     for(let l=0;l<50;l++){
       rect(x,'#7c5e3b45',0,l*18,512,1);rect(x,'#80613e65',(l%2)*49,l*18,1,18);
     }
     const win=gradient(x,[[0,'#2d4252'],[.46,'#96643c'],[1,'#fed89b']],0,h);
     for(let k=0;k<3;k++){
       const u=96+k*160;
       disc(x,'#9b682f',u,130,62);disc(x,'#fae7bc',u,130,56);
       disc(x,'#3b3730',u,130,47);
       rect(x,'#4e3827',u-47,130,94,152);rect(x,win,u-40,132,80,146);
       for(let ll=-1;ll<=1;ll++)rect(x,'#ccb181',u+ll*23-2,115,4,162);
       rect(x,'#c69648',u-45,174,90,7);
       for(let t=0;t<14;t++)rect(x,'#453a2e',u-59+t*9,242,3,44);
       rect(x,'#493928',u-62,241,129,4);rect(x,'#fdf5db',u-65,284,130,11);
       disc(x,'#7b5427',u,46,16);disc(x,'#ffec93',u,46,11);
     }
     for(const [yy,hh,cc] of [[0,16,'#a87533'],[16,6,'#ffeeb1'],[301,24,'#ae753a'],[306,9,'#fed680'],[324,9,'#624226']])rect(x,cc,0,yy,512,hh);
     rect(x,'#422a1b',0,350,512,418);
     rect(x,['#481e1d','#112b28','#192936','#261d29'][j],5,354,502,76);
     rect(x,'#efc173',0,355,512,3);rect(x,'#e6b461',0,424,512,4);
     x.font='bold 34px Georgia,serif';x.fillStyle='#ffdf95';x.textAlign='center';
     x.fillText(['A U R E L I A','C A F F È   O R O','F I O R E','V E L A'][j],256,403);
     const interior=gradient(x,[[0,'#251f1a'],[.49,'#433126'],[.64,'#b57637'],[.78,'#5d3525'],[1,'#ebbb7c']],0,768);
     for(let k=0;k<3;k++){
       const u=17+k*162;
       rect(x,'#ba8b43',u,436,153,314);rect(x,interior,u+5,442,143,300);
       const g=x.createRadialGradient(u+78,468,6,u+78,468,141);
       g.addColorStop(0,'#fffadaec');g.addColorStop(1,'#ffba3a00');rect(x,g,u+6,442,141,269);
       disc(x,'#fffad7',u+76,455,8);
       if(k!==1){
         if(j%2){
           for(let row=0;row<3;row++){
             for(let n=0;n<6;n++){
               rect(x,pick(['#342726','#573526','#fff0b0','#1b3526']),u+16+n*21,524+row*61-a()*12,13,35);
               rect(x,'#e5bf74',u+18+n*21,538+row*61,10,9)
             }
             rect(x,'#ffe999',u+7,550+row*61,140,5);
           }
         }else{
           rect(x,'#452e20',u+19,665,117,43);rect(x,'#fff4c4',u+15,660,125,7);
           disc(x,'#fee3b4',u+72,547,19);rect(x,'#dfba91',u+64,560,16,24);
           x.fillStyle=j?'#742b30':'#1f333b';x.beginPath();
           for(const [m,n] of [[32,581],[64,570],[72,593],[83,570],[114,581],[103,622],[88,611],[106,662],[36,662],[56,611],[42,622]])x.lineTo(u+m,n);
           x.fill();
         }
       }else{
         rect(x,'#3b3028',u+72,443,8,296);rect(x,'#ffdb83',u+64,576,5,62);rect(x,'#ffdb83',u+84,576,5,62)
       }
       x.fillStyle='#b9defa31';x.beginPath();x.moveTo(u+5,442);x.lineTo(u+123,442);x.lineTo(u+5,683);x.fill();
     }
     rect(x,'#201e1b',0,750,512,18);
     x.restore();
   }
   grit(x,w,h,7,50000)
 });
 const vault=texture(512,1024,(x,w,h)=>{
   rect(x,gradient(x,[[0,'#ffeebb'],[.25,'#98ccef'],[.5,'#c9eeff'],[.75,'#9bd4ef'],[1,'#ffefc3']],0,h),0,0,w,h);
   for(let i=0;i<8;i++)for(let j=0;j<16;j++){
     rect(x,pick(['#f8fcff53','#ffffff20','#629bbc0c']),64*i,64*j,64,64);
     rect(x,'#705534',64*i,64*j,3,64);rect(x,'#705534',64*i,64*j,64,3);
     rect(x,'#ffecad',64*i+3,64*j,1.3,64)
   }
   for(const a of [0,256,504]){
     rect(x,'#563c21',a,0,9,h);rect(x,'#ffdd8f',a+2,0,3,h)
   }
   for(const a of [0,128,500,896,1009]){
     rect(x,'#533723',0,a,w,15);rect(x,'#e6b467',0,a+3,w,7)
   }
 });
 const sideMat=basic({map:shops,side:T.DoubleSide});
 let A=[],U=[],I=[];
 function quad(a,b,d,e,u0,u1,v0,v1){
   const f=A.length/3;for(const p of [a,b,d,e])A.push(p.x,p.y,p.z);
   U.push(u0,v0,u1,v0,u1,v1,u0,v1);I.push(f,f+1,f+2,f,f+2,f+3);
 }
 function endMesh(mat,name){const o=add(c.geo(A,U,I),mat);o.name=name;A=[];U=[];I=[];return o}
 function arch(u,v,y,R,H,wide,col,axial=false,steps=16){
   for(let i=0;i<steps;i++){
     const a=pi*(i+.5)/steps,d=Math.cos(a)*R,h=Math.sin(a)*H;
     const w=Math.hypot(H*Math.cos(a),R*Math.sin(a))*pi/steps*1.12,theta=Math.atan2(-H*Math.cos(a),R*Math.sin(a));
     if(axial)put('glow',here(u,y+h,v+d),wide*1.2,wide,w,col,0,0,-theta);
     else put('glow',here(u+d,y+h,v),w,wide,wide*1.3,col,0,theta)
   }
 }
 for(const s of [-1,1]){
   const z=s*W;
   for(let n=0;n<bays;n++){
     const a=bay*n,b=bay*(n+1),H=cross(n,s)?10:0;
     quad(here(a,H,z),here(b,H,z),here(b,14,z),here(a,14,z),-s*n/4,-s*(n+1)/4,H/14,1);
   }
   for(const [y,h,d,t] of [[.28,.45,.6,bronze],[6.22,.19,.77,gold],[7.67,.16,1.11,ivory],[7.87,.25,.64,bronze],[13.2,.6,1.1,ivory],[13.65,.18,1.18,gold],[14,.56,.91,bronze]])
     for(let n=0;n<bays;n++){
       if(cross(n,s)&&y<10)continue;
       const dz=bend(x0+(n+1)*bay)-bend(x0+n*bay);
       put('glow',here((n+.5)*bay,y,z),Math.hypot(bay,dz)+.17,h,d,t,-Math.atan2(dz,bay));
     }
   for(let i=0;i<=bays;i++){
     const u=i*bay;if(cross(i,s)&&cross(i-1,s))continue;
     put('post',here(u,6.65,z-s*.43),1.01,13.3,1.01,0xffddb0);
     for(const [y,h,d,t] of [[.52,1,1.37,bronze],[1.12,.24,1.4,gold],[5.98,.24,1.23,gold],[6.34,.33,1.44,ivory],[7.48,.61,1.19,gold],[12.52,.42,1.33,gold],[12.9,.26,1.72,ivory]]){
       put('glow',here(u,y,z-s*.43),d,h,d,t)
     }
     if(i<bays&&!cross(i,s))arch(u+bay/2,z-s*.28,9.23,bay*.49,3.54,.31,0xc88937,false,12);
     if(i%2===0&&i!==0&&i!==bays){
       put('glow',here(u,5.25,z-s*.89),.23,.27,1.36,bronze);
       for(const y of [5.36,5.92])put('glow',here(u,y,z-s*1.46),.52,.075,.52,bronze);
       put('glow',here(u,5.62,z-s*1.46),.39,.55,.39,C(0xffdf8f).multiplyScalar(3))
     }
   }
 }
 endMesh(sideMat,'Schaufenster und Loggien');
 // Gläsernes Tonnengewölbe mit höherer Kuppel in der Mitte.
 const crest=u=>Math.sqrt(clamp(1-((u-L*.5)/23)**2))*9;
 function upper(u,n){
   const a=n*pi/24;
   return here(u,14+Math.sin(a)*(8.4+crest(u)),W*Math.cos(a))
 }
 const vaultMat=basic({map:vault,side:T.DoubleSide});
 for(let j=0;j<72;j++){
   const u=L*j/72,v=L*(j+1)/72;
   for(let n=0;n<24;n++)quad(upper(u,n),upper(v,n),upper(v,n+1),upper(u,n+1),j/2,(j+1)/2,n/24,(n+1)/24);
   if(j%2===0)arch(u,0,14,W-.17,8.31+crest(u),.36,0x58422e,true,24)
 }
 endMesh(vaultMat,'Glasgewölbe');
 for(const u of [0,L]){
   for(const s of [-1,1]){
     box(here(u,11,s*19.68),16.7,22.4,6.2,ivory);
     for(let j=0;j<3;j++){
       put('post',here(u,9.2,s*(12.42+3.1*j)),1.28,18.3,1.28,0xffe0b0);
       for(const y of [1,17.92])box(here(u,y,s*(12.42+3.1*j)),1.98,1.13,1.98,gold)
     }
   }
   box(here(u,19.65,0),5.12,5.43,54,ivory);
   for(const y of [17.33,21.94,22.77])box(here(u,y,0),6.77,.5,57,gold);
   for(const o of [-3.23,3.23]){
     arch(u+o,0,6.8,11.31,9.72,.84,0xc58731,true,26);
     arch(u+o,0,6.8,11.93,10.3,.32,0xffedbb,true,26)
   }
 }
 for(const i of hall)label(i+(i===hall[0]?-1:1),'G A L L E R I A    D E L    S O L E',26,2.4,'#ffdc84','#352821',19.66);
 // Marmorintarsien und Windrose. Analytische Spiegelung der Fassaden und des
 // Glasdachs aus der Blickrichtung, auch rückwärts. Kein weiterer Renderdurchlauf.
 const marble=texture(1024,1024,(x,w,h)=>{
   const a=rng(113);
   rect(x,'#f1e4ce',0,0,w,h);
   for(let j=0;j<90;j++){
     let X=a()*w,Y=a()*h;
     x.beginPath();x.moveTo(X,Y);
     for(let i=0;i<42;i++){X+=a()*14-3;Y+=a()*12-4;x.lineTo(X,Y)}
     x.strokeStyle=j%3?'#96785928':'#ffffff81';x.lineWidth=a()*4;x.stroke()
   }
   for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
     x.strokeStyle='#56402c66';x.lineWidth=1;x.strokeRect(i*64,j*64,64,64);
     x.save();x.translate(i*64,j*64);x.rotate(pi/4);rect(x,'#59422b',-5,-5,10,10);x.restore()
   }
   for(const s of [-1,1])for(const [d,sz,t] of [[420,134,'#382e28'],[420,112,'#c59850'],[420,101,'#1c4544'],[420,85,'#e3ce9e'],[420,79,'#85452e'],[236,31,'#412f21'],[236,19,'#ebc073']]){
     rect(x,t,512+s*d-sz*.5,0,sz,h)
   }
   for(const s of [-1,1])for(let i=0;i<16;i++){
     x.save();x.translate(512+s*420,32+i*64);x.rotate(pi/4);rect(x,'#ffd891',-20,-20,40,40);rect(x,'#243630',-13,-13,26,26);x.restore()
   }
   for(const [R,t] of [[218,'#4c321d'],[209,'#d7a64e'],[188,'#214747'],[177,'#f2dfb6'],[142,'#994d32'],[136,'#ecd399']])disc(x,t,512,512,R);
   x.save();x.translate(512,512);
   for(let i=0;i<16;i++){
     x.rotate(pi/8);
     for(const s of [-1,1]){
       x.fillStyle=s<0?'#c98638':'#493028';x.beginPath();x.moveTo(0,0);x.lineTo(s*24,-52);x.lineTo(0,i%2?-129:-174);x.fill()
     }
   }
   x.restore();disc(x,'#8e4a28',512,512,35);disc(x,'#f6c95d',512,512,29);grit(x,w,h,152,27000)
 });
 const polished=new T.ShaderMaterial({uniforms:{floorMap:{value:marble},boutique:{value:shops},skyMap:{value:vault},lengthHall:{value:L},start:{value:x0}},
 side:T.DoubleSide,vertexShader:`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`
 uniform sampler2D floorMap,boutique,skyMap;
 uniform float lengthHall,start;
 varying vec3 world;
 void main(){
   vec3 origin=world-vec3(start,34.,-496.);
   float f=clamp((world.x-180.)/396.,0.,1.);float sn=sin(f*3.14159265);
   origin.z-=8.25*sin(f*12.5663706)*sn*sn;
   vec3 dir=normalize(world-cameraPosition);dir.y=abs(dir.y);
   dir.z-=.06545*dir.x*(4.*cos(f*12.56637)*sn*sn+sin(12.56637*f)*sin(6.2831853*f));
   float b=lengthHall/36.;
   vec3 marble=texture2D(floorMap,vec2(.5+origin.z/23.2,origin.x/(2.*b)+.5)).rgb;
   float t1=(11.6-sign(dir.z)*origin.z)/max(.001,abs(dir.z));
   vec3 p=origin+t1*dir;
   vec2 wall=vec2((dir.z<0.?p.x:-p.x)/(b*4.),p.y/14.);
   vec3 refl=texture2D(boutique,wall,.55).rgb;
   float cut=abs(p.x/b-18.);
   cut=min(cut,abs(p.x/b-(dir.z>0.?8.:27.)));
   if(cut<1.&&p.y<10.)refl*=.53+.25*abs(sin(p.x*.8));
   float off=abs(fract(wall.x*4.+.5)-.5);
   refl=mix(vec3(.94,.69,.34),refl,smoothstep(.04,.06,off));
   if(p.y>14.){
     float t=19./max(dir.y,.001);
     p=origin+dir*t;
     refl=texture2D(skyMap,vec2(p.x/b,.5-p.z/23.2),.6).rgb*1.17;
   }
   float mixIn=smoothstep(0.,6.,p.x)*(1.-smoothstep(lengthHall-6.,lengthHall,p.x));
   refl=mix(vec3(.68,.84,.99),refl,mixIn);
   float tile=.65+.35*smoothstep(.015,.05,abs(fract((origin.x+origin.z*.46)/b*2.+.5)-.5));
   float fres=.32+.39*pow(1.-dir.y,3.);
   float beam=fract((origin.x+origin.z*.46)/b*2.);
   float stripes=smoothstep(.02,.12,beam)*(1.-smoothstep(.88,.98,beam));
   marble*=.78+.38*stripes;
   vec3 color=mix(marble*tile*.83,refl,fres);
   float shadow=1.-.52*smoothstep(8.7,11.55,abs(origin.z));
   gl_FragColor=vec4(color*shadow,1.);
   #include <colorspace_fragment>
 }`});
 for(let j=0;j<144;j++){
   const a=j*L/144,b=(j+1)*L/144;
   quad(here(a,.073,-11.79),here(a,.073,11.79),here(b,.073,11.79),here(b,.073,-11.79),0,1,0,1);
 }
 const floor=endMesh(polished,'Galleria');floor.userData.rvStrip=true;floor.name='Mosaico · riflessi';
 const dark=0x5e3a18;
 for(const n of [4,10,16,20,26,32]){
   const u=n*bay;
   put('post',here(u,17.1,0),.09,10.6,.09,dark);
   for(let j=0;j<10;j++){
     const a=tau*j/10;
     put('glow',here(u,11.92,0),3.7,.09,.08,gold,a);
     put('glow',here(u+Math.cos(a)*1.78,12.16,Math.sin(a)*1.78),.2,.59,.21,C(0xffda73).multiplyScalar(3.2))
   }
   put('glow',here(u,11.7,0),.56,.86,.54,0xffdb83)
 }
 // Fels und Strauchsaum schließen die Straßenböschung auch zur gesperrten Seite.
 for(const [a,b] of [[forest[0]-41,forest[0]+4],[forest[1]-3,forest[1]+28]]){
    for(let i=a;i<=b;i+=2){
       const workSide=i<forest[1]-6?-1:1;
       for(const s of [-1,1]){
         const d=P[i].wall+(s===workSide?31+r()*9:7+r()*5),p=point(i,s*d,-1.7);
         tree(p,12+r()*16,i%3===0?2:0,false);
         put('leaves',p.clone().add(new V(0,2.84,0)),11.7,9,10.7,0x609032,P[i].h);
         if(i%4===0)stone(point(i,s*(P[i].wall+50),-15),18,26,17,0x748158,P[i].h);
       }
    }
 }
 // Lavori in corso. Gesperrte Gerade, Baukolonne und Ausweichroute.
 const signs=new Map();
 const white=0xfff9df,paintRed=0xe13919,orange=0xff8e18,iron=0x323838;
 function panel(text,w,h,p,ry,mode='warning'){
   const key=mode+'-'+text;
   if(!signs.has(key)){
     const map=texture(512,144,(x,W,H)=>{
       const dark=mode==='road'?'#fffdde':mode==='shop'?'#ffdfa1':'#121616';
       rect(x,mode==='road'?'#18536f':mode==='shop'?'#302921':'#ffc224',0,0,W,H);
       x.strokeStyle=dark;x.lineWidth=7;x.strokeRect(7,7,498,130);
       x.fillStyle=dark;x.font='900 72px sans-serif';x.textAlign='center';x.textBaseline='middle';
       if(text==='>>>'){
         for(let j=0;j<4;j++){
           const a=j*118+30;x.beginPath();x.moveTo(a,17);x.lineTo(a+44,17);x.lineTo(a+105,72);x.lineTo(a+44,127);x.lineTo(a,127);x.lineTo(a+61,72);x.fill()
         }
       }else x.fillText(text,256,77,462);
     });
     signs.set(key,basic({map}))
   }
   const v=add(new T.BoxGeometry(w,h,.115),signs.get(key));v.position.copy(p);v.rotation.y=ry;v.name=text
 }
 function board(i,d,y,w,text,mode,tilt=0){
   const h=w*.26;
   panel(text,w,h,point(i,d,y),P[i].h+tilt,mode);
   for(const a of [-1,1])put('post',point(i,d+w*.31*a,y*.45),.12,y,.12,iron);
 }
 function barrier(i,d,rot=0){
   const q=P[i],ang=q.h+rot,at=(a,y)=>point(i,d,y).addScaledVector(q.r,Math.cos(rot)*a).addScaledVector(q.t,Math.sin(rot)*a);
   for(const a of [-1.12,1.12]){
     box(at(a,.61),.15,1.26,.21,iron,ang);box(at(a,.13),.44,.22,.85,0x353a38,ang);
     put('glow',at(a,1.49),.22,.28,.22,C(orange).multiplyScalar(3))
   }
   for(let j=0;j<9;j++)put('glow',at(.36*(j-4),1.04),.365,.56,.14,j%2?white:paintRed,ang);
 }
 function lorry(i,d,tilt,excavator=false){
   const q=P[i],angle=q.h+tilt,pt=(x,y,z)=>point(i,d,y).add(new V(Math.cos(angle)*x+Math.sin(angle)*z,0,-Math.sin(angle)*x+Math.cos(angle)*z));
   const b=(x,y,z,w,h,l,col,rx=0)=>put('box',pt(x,y,z),w,h,l,col,angle,0,rx);
   b(0,1.03,0,2.52,.62,6.6,0x202830);
   for(const s of [-1,1]){
     for(const z of [-2.27,-.67,2.32]){
       put('post',pt(s*1.3,.65,z),1.24,.6,1.24,0x191c20,angle,pi/2);
       put('post',pt(s*1.61,.65,z),.61,.09,.61,0x8c938f,angle,pi/2)
     }
   }
   if(excavator){
      b(-.61,2.2,-.25,1.68,2.25,2.54,orange);b(-.61,2.61,-.25,1.72,1.1,2.6,0x213a3f);
      b(.47,1.89,0,1.16,1.31,4.55,0xd78b18);
      b(.75,3.8,1.5,.57,.65,5.32,orange,-.92);b(.75,4.43,4.47,.52,.67,4.86,orange,.67);
      b(.75,2.66,6.37,2.28,1.41,1.1,iron,.25);b(.75,2.12,6.88,2.28,.25,1.89,iron);return
   }
   b(0,2.07,2.67,2.84,2.84,2.5,orange);b(0,2.88,2.71,2.88,.97,2.51,0x264452);
   b(0,1.85,-.91,2.96,1.31,4.75,0xeba431);b(0,2.58,-.91,3,.16,4.79,white);
   b(0,1.3,3.95,1.54,.9,.13,iron);b(0,1.12,-3.37,3,.41,.19,iron);
   for(const a of [-1,1]){
      b(a*1.04,3.63,2.7,.32,.26,.4,orange);b(a*1.06,1.41,-3.41,.63,.24,.14,paintRed);
      b(a*1.09,1.29,3.96,.52,.28,.18,white);b(a*1.56,2.85,3.32,.27,.54,.24,iron);
      for(let j=0;j<4;j++)b(a*1.5,1.95,j*1.19-2.8,.08,1.22,.11,0xd17618)
   }
 }
 const roadMat=new T.MeshStandardMaterial({color:0x626164,roughness:.86,envMapIntensity:.22,side:T.DoubleSide});
  for(const [n,[a,b]] of k.tornanti.entries()){
    const side=n%2===0?-1:1;
    board(a-9,side*(P[a-9].wall+1.1),3.19,5.6,'TORNANTE  '+(n+1));
    for(let i=a;i<=b;i+=2){
      const x=side*(P[i].wall+.35);
      box(point(i,x,.44),.73,.8,6.24,0xbca590,P[i].h);
      put('glow',point(i,x,.93),.87,.17,6.32,(i-a)%4?0xfef1de:0xd43b2a,P[i].h);
      const inn=-side*(P[i].wall+1.65);
      if((i-a)%4===0){
        put('plinth',point(i,inn,.95),.9,2.1,7.5,0xc7b398,P[i].h);
        put('leaves',point(i,inn-side*1.2,2.1),4.2,2.5,5.0,pick(blooms),P[i].h);
        if((i-a)%8===0)put('agave',point(i,inn-side*.6,2.05),1.5,1.3,1.5,0x5c8d7a,P[i].h);
      }
    }
  }
 const f0=forest[0],f1=forest[1];
 const gate=f0-36;
 panel('ROAD CLOSED AHEAD',16.32,2.7,point(gate,0,7.99),P[gate].h);
 for(const side of [-1,1]){
   put('post',point(gate,side*10.99,4.67),.39,9.34,.39,iron);
   box(point(gate,0,9.41),22.43,.39,.45,iron,P[gate].h);
 }
 const guides=[];
 for(let j=0;j<16;j++){
   const n=f0-27+j,d=-(P[n].wall+.39+(15-j)*.19);
   barrier(n,d,1.39);
   guides.push(point(n,d,1.97));
 }
 for(let j=0;j<6;j++){
   const n=f0-14,d=-(P[n].wall+1.91+j*3.13);
   barrier(n,d,.04);guides.push(point(n,d,2));
 }
 const lampTint=basic({}),laneBulbs=inst(new T.SphereGeometry(.287,7,5),lampTint,guides.map(p=>({x:p.x,y:p.y,z:p.z,c:0xff9b0a})),true);
 const pale=C(0xff6606),flash=C(0xffd828).multiplyScalar(5);
 let lastBlink=-1;
 ticks.push((t,cam)=>{
    laneBulbs.visible=cam.position.distanceToSquared(P[gate].p)<198*198;
    if(!laneBulbs.visible||Math.floor(t*8)===lastBlink)return;
    lastBlink=Math.floor(t*8);
    for(let i=0;i<guides.length;i++)laneBulbs.setColorAt(i,(lastBlink-i+80)%6<2?flash:pale);
    laneBulbs.instanceColor.needsUpdate=true
 });
 function branch(index,dir,side){
   const X=[],Y=[],I=[];
   for(let j=0;j<=32;j++){
      const n=index+dir*j,h=P[n].hw;
      const d=side*(2+.024*j*j+j*.56);
      for(const a of [-1,1]){
        const v=point(n,d+8.2*a,-.048);X.push(v.x,v.y,v.z);Y.push(a,j*.2)
      }
      if(j){const b=j*2;I.push(b-2,b-1,b,b,b-1,b+1)}
      if(j>=16&&j%3===0)box(point(n,d,.025),.2,.044,4.5,white,P[n].h-side*dir*.47)
   }
   add(c.geo(X,Y,I),roadMat).name='Cantiere';
   for(let j=0;j<5;j++)barrier(index+dir*(18+j),side*(10+j*3.1),-.26*side*dir);
   for(let j=0;j<6;j++)barrier(index+dir*(13+j),side*(P[index+dir*(13+j)].wall+1.5),-side*dir*.78);
   lorry(index+dir*23,side*21,-.51*dir*side);lorry(index+dir*27,side*29,-.45*dir*side,true);
 }
 branch(f0-31,1,-1);branch(f1+24,-1,1);
 board(f0-23,-13.7,3.9,8,'ROAD CLOSED');
 board(f0-13,-14.5,4.2,8.5,'DEVIAZIONE  ➜');board(f0-12,-13.7,2.08,5.7,'>>>');
 lorry(f0-8,-22.3,.51,true);lorry(f0-9,-10.65,.21);
 board(f1+6,15,3.55,7.65,'DEVIAZIONE  ➜');
 board(f1+11,-12.1,3.2,6,'CENTRO  ↑','road');
 // Galleria: gesperrte T-Einmündung, freier Flug über den Viale und zweite Querung am Ausgang.
 const incoming=hall[0]-3,outgoing=hall[1]+6;
 for(const i of [incoming,outgoing]){
   const entry=i===incoming,q=P[i],ang=q.h,wide=entry?12.4:15.3;
   const atStop=(d,h,u)=>point(i,d,h).addScaledVector(q.t,u);
   box(atStop(0,.026,0),122,.166,wide,0x474b51,ang);
   for(const s of [-1,1]){
     for(let j=0;j<10;j++)box(atStop(s*(j*5.2+12.6),.126,0),2.88,.025,.17,white,ang);
     box(atStop(s*37,.134,wide*.43),50,.02,.22,white,ang);
     box(atStop(s*37,.134,-wide*.43),50,.02,.22,white,ang);
     for(const side of [-1,1]){
       box(atStop(s*36,.14,side*(wide*.5+1.33)),48,.3,2.7,0xb7af9e,ang);
       for(let j=0;j<3;j++)home(i+side*6,s,23+15*j,-1,14.9,17+6*((j+side+2)%3),15,stucco[2+j],true);
     }
     for(let n=-4;n<=4;n++)box(atStop(s*14,.145,n*1.17),3.29,.033,.58,white,ang);
     const d=s*11.74,u=-wide*.5-.8;
     put('post',atStop(d,3.55,u),.22,7.1,.22,iron);
     box(atStop(d-s*2.83,6.98,u),6.1,.19,.19,iron,ang);
     for(const D of [d,d-s*5.49]){
       const ht=D===d?4.18:6.14;
       box(atStop(D,ht,u),.89,2.18,.52,0x242726,ang);
       for(let j=-1;j<=1;j++){
         const glow=j===-1?C(0xff2409).multiplyScalar(5):j===0?0x714414:0x09392b;
         put('cup',atStop(D,ht-j*.68,u-.29),.295,.295,.144,glow,ang)
       }
     }
     if(entry){
       for(let n=-1;n<=1;n++)barrier(i+n,12*s,pi/2);
       lorry(i,21*s,1.57*s,s<0);lorry(i-7,14*s,.31*s);
       board(i-19,s*11.65,3.6,6.35,'VIA CHIUSA');
       board(i-12,s*11.6,3.1,5.4,'SALTO  ↑');
       for(let j=0;j<8;j++)barrier(i-11-j,s*(9.6+.32*j),pi/2-.16*s);
     }else{
       for(let j=0;j<9;j++)barrier(i+4+j,s*(11.2-.15*j),pi/2+.11*s);
       board(i+4,s*11.66,3.46,5.85,'MARE  ↑','road');
       for(let j=-6;j<=6;j++)box(atStop(j*1.38,.132,9.3),.75,.026,2.42,white,ang)
     }
   }
 }
 // Zwölf Segmente bilden dieselbe Wölbung wie rampH, auch an den Rändern.
 const ramp=k.layout.ramps[0],endLip=hall[0]-5;
 const atLip=(s,y,d)=>point(endLip,d,y).addScaledVector(P[endLip].t,s);
 const concrete=texture(256,256,(x,w,h)=>{
   rect(x,'#b4ae9e',0,0,w,h);grit(x,w,h,888,9600,2.1);
   for(let j=0;j<4;j++){rect(x,'#696356',j*64,0,1.4,h);rect(x,'#dedac8',j*64+2,0,1,h)}
 });
 materials.slab=[cube,new T.MeshStandardMaterial({map:concrete,roughness:.72,envMapIntensity:.35})];
 const height=u=>ramp.h*u*u*(1.85-.85*u)+.086;
 for(let j=0;j<12;j++){
   const h0=height(j/12),h1=height((j+1)/12),pitch=-Math.atan2(h1-h0,2);
   const m=(h0+h1)*.5,z=-23+2*j;
   put('slab',atLip(z,m-.21,0),21.25,.42,2/Math.cos(pitch)+.021,0xffffff,pi/2,0,pitch);
   if(m>.42)box(atLip(z,(m-.29)*.5,0),21,m-.29,2.02,0x655f57,pi/2);
   for(const side of [-1,1]){
     put('glow',atLip(z,m+.046,side*9.39),.8,.082,2.04,j%2?0x211c14:0xffb019,pi/2,0,pitch);
     if(j%3===0)for(let k0=0;k0<6;k0++){
       put('glow',atLip(z+.4-k0*.206,m+.13-k0*.206*Math.tan(-pitch),side*(.35+k0*.56)),.68,.041,.44,0xffcb37,pi/2+side*.31,0,pitch);
     }
   }
 }
 // Bewegte optische Kulisse. Die Fahrzeuge verlassen den Fahrkorridor vor der Ankunft.
 // Der Querverkehr wird ausschließlich auf dem kurzen sichtbaren Stück aktiviert.
 const taxiParts=[];
 function body(x,y,z,w,h,d,color,angle=0){
   taxiParts.push(c.tint(new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z),color))
 }
 body(0,.65,0,4.52,.68,1.86,0xf5f2e7);
 body(-.18,1.22,0,2.46,.65,1.65,0x243547);
 body(-.17,1.58,0,2.47,.12,1.77,0xeaece7);
 body(1.13,1.23,0,.76,.14,1.67,0x293f52,-1.03);
 body(-1.51,1.23,0,.76,.14,1.64,0x293f52,1.14);
 body(0,.33,0,4.63,.18,1.89,0x242933);
 for(const sd of [-1,1]){
   body(-.23,1.23,sd*.84,.098,.61,.073,0x151d27);
   body(2.26,.77,sd*.62,.09,.19,.49,0xffffff);
   body(-2.27,.77,sd*.66,.09,.21,.45,0xf83525);
   for(const xx of [-1.4,1.39]){
     for(const rim of [false,true])taxiParts.push(c.tint(new T.CylinderGeometry(rim?.22:.386,rim?.22:.386,rim?.243:.21,10).rotateX(pi/2).translate(xx,.41,sd*.889),rim?0x969da4:0x141519));
   }
 }
 const passing=c.inst(c.merge(taxiParts),lit({vertexColors:true}),[0xf9aa2c,0x7dbad7,0xd95139,0xc9d2cc].map(c=>({x:0,y:0,z:0,c})),true);
 passing.name='Viale · Querverkehr';passing.frustumCulled=false;
 const proxy=new T.Group(),junction=P[outgoing].p;
 const offsets=[-42,17,-16,48];
 let crossingTime=0;
 ticks.push((t,cam)=>{
   const d=junction.x-cam.position.x;
   passing.visible=c.streetTraffic>0&&d> -8&&d<213&&Math.abs(cam.position.z-junction.z)<65;
   if(!passing.visible){crossingTime=0;return}
   const dt=crossingTime?clamp(t-crossingTime,0,.12):0;crossingTime=t;
   for(let j=0;j<4;j++){
     const side=j<2?1:-1;
     let z=offsets[j]+dt*(j<2?14.5:17.2);
     if(z>60)z-=120;
     if(d<48&&d> -8){
       if(z< -14)z=Math.min(z,-14.1);
       else if(z<15)z=Math.max(z,15-29*smooth(0,1,(d-12)/36));
     }
     offsets[j]=z;
     proxy.position.set(junction.x+side*3.1,junction.y+.126,junction.z+side*z);
     proxy.rotation.y=-side*pi/2;proxy.updateMatrix();passing.setMatrixAt(j,proxy.matrix)
   }
   passing.instanceMatrix.needsUpdate=true;
 });
 // Vier getrennte, massive Mittelinseln. Die Kollisionsbreite ist Teil der Streckendaten.
 for(const [j,obj] of k.islands.entries()){
   const {i,width,half}=obj,angle=P[i].h;
   const at=(z,y,d=0)=>point(i,d,y).addScaledVector(P[i].t,z);
   const block=(z,y,d,w,h,l,col,lit=false,pitch=0)=>put(lit?'glow':'box',at(z,y,d),w,h,l,col,angle,0,pitch);
   block(0,.177,0,width*2,.21,2*half,0x43312b);
   block(0,.319,0,width*2-.08,.09,2*half-.07,gold,true);
   const escalator=j%2===0;
   if(escalator){
     // Doppellauf mit geriffelten Stufen, Glaswangen, Handläufen und Galeriebrücke.
     const slope=6.9/16,theta=-Math.atan(slope);
     for(let step=0;step<32;step++){
       const z=-8+(step+.5)*.5,y=.39+(step+1)*6.9/32;
       block(z,(y+.26)/2,0,3.68,y-.26,.51,step%2?0x4d565d:0x69757a);
       block(z-.20,y+.02,0,3.68,.04,.074,0xfed675,true)
     }
     for(const side of [-1,0,1]){
       block(0,4.34,side*1.86,.19,1.27,17.42,0x69a7af,false,theta);
       block(0,5.03,side*1.86,.22,.175,17.56,0x171b21,false,theta);
       block(0,4.86,side*1.86,.23,.087,17.54,0xffbd36,true,theta);
     }
     block(8.7,7.08,0,23.7,.48,3.3,bronze);
     block(8.7,6.8,0,23.75,.12,3.39,0xffd185,true);
     for(const sd of [-1,1]){
       block(8.7+sd*1.57,8.35,0,23.5,.11,.14,gold,true);
       for(let n=-9;n<=9;n++)block(8.7+sd*1.57,7.86,n,.075,1,.07,gold)
     }
   }else{
     // Freistehende Vitrineninsel mit umlaufendem Tresen und leuchtender Krone.
     block(0,1.03,0,4.93,1.37,12.7,0x263e42);block(0,1.72,0,5.07,.15,12.79,gold,true);
     block(0,2.78,0,4.65,2.02,12.09,0x436174);
     for(const d of [-2.37,2.37])for(let n=-5;n<=5;n+=2){
       block(n,2.79,d,.14,2.3,.14,gold,true);
       block(n,3.52,d,.16,.07,2,0xffe6af,true);
     }
     block(0,4.06,0,5.02,.66,12.7,bronze);block(0,4.47,0,5.05,.16,12.9,gold,true);
     panel(j===1?'CAFFÈ  ROMA':'GIOIELLI',4.72,1.15,at(-6.43,3.78),angle,'shop');
     for(let m=-1;m<=1;m++)put('post',at(-6.17,2.25,m*1.41),.74,.94,.74,ivory)
   }
   const tip=at(-half-.02,1.07);
   panel('↙    ↘',3.71,1.16,tip,angle,'warning');
   for(const s of [-1,1]){
     block(-half+.16,.85,s*1.89,.19,1.3,.22,gold);
     block(-half+.16,1.59,s*1.89,.29,.26,.28,0xff7512,true);
     for(let n=0;n<3;n++){
       const idx=i-Math.round(half/dl)-3-n;
       put('glow',point(idx,s*(2.53-n*.78),.106),.19,.015,2.12,0xffad27,P[idx].h-s*.27);
     }
   }
 }
 // Echte Querflügel mit Geschossbrüstung. Die Seitengänge enden hinter
 // Absperrungen. Eine Rolltreppe verbindet die Ladenzeilen mit der Loggia.
 for(const [j,s,lift] of [[8,1,false],[18,1,true],[18,-1,false],[27,-1,true]]){
    const u=j*bay,pos=(a,y,d)=>here(u+a,y,s*d);
    const sin=(a,y,d,w,h,b,col)=>put('glow',pos(a,y,d),w,h,b,col);
    for(let tile=-5;tile<=5;tile++){
      sin(tile*2,-.12,22,2.1,.32,21.2,0xf6e2bf);sin(tile*2,10.48,22,2.08,1.18,21.3,bronze);
    }
    for(const sign of [-1,1]){
      sin(sign*11,5,22,.58,10,20,0xba7b52);
      const ff=pos(sign*10.83,5.08,11.86);
      put('post',ff,1.41,10.28,1.41,ivory);
      for(const h of [.46,1.15,6.3,9.96])sin(sign*10.83,h,11.86,1.61,.38,1.61,gold);
      const wings=add(new T.PlaneGeometry(20.24,9.95),sideMat);wings.position.copy(pos(sign*10.6,5,21.97));wings.rotation.y=pi/2;
      for(let a=0;a<3;a++)put('post',pos(sign*9.85,4.94,12+8*a),1.31,10,1.31,ivory)
    }
    const back=add(new T.PlaneGeometry(23,10.5),sideMat);back.rotation.y=s>0?pi:0;back.position.copy(pos(0,5.14,31));
    for(let n=-2;n<=2;n++){
      const v=here(u+n*4.22,0,s*11.37);
      put('post',v.clone().add(new V(0,.63,0)),.19,1.22,.19,gold);
      put('cup',v.clone().add(new V(0,1.28,0)),.19,.19,.19,ivory);
      if(n<2)put('glow',here(u+n*4.22+2.11,.82,s*11.37),4.31,.13,.11,0x812532,-Math.atan2(bend(x0+u+n*4.22+4.22)-bend(x0+u+n*4.22),4.22));
    }
    arch(u,s*11.1,6.76,10.84,3.91,.54,gold);
    panel(lift?'▲   PIANO  1':'PIAZZA  DEL  DUOMO',8.4,1.24,here(u,8.1,s*10.93),s>0?pi:0,'shop');
    if(lift){
       for(const a of [-1,1]){
         for(let n=0;n<34;n++){
           const x=7.6-n*.45,h=n*.186;
           sin(x,h+.16,15.77+a*1.49,.476,.32,2.76,0x5c6466);
           sin(x+.18,h+.32,15.77+a*1.49,.059,.044,2.74,0xffdb72)
         }
       }
       for(const d of [12.73,15.77,18.79]){
          put('box',pos(.2,3.05,d),16.81,1.39,.23,0x49859b,0,-.393);
          put('glow',pos(.2,3.82,d),16.84,.12,.19,0xfaba3a,0,-.393);
          for(let n=-3;n<=3;n++)sin(.2+n*2,3.2-.83*n,d,.14,1.33,.27,0xdbe3df);
          put('glow',pos(.2,4.11,d),16.84,.19,.31,0x191c26,0,-.393)
       }
       sin(-9,6.1,19,4.35,.61,16,ivory);
    }else{
       for(let n=-2;n<=2;n++)sin(n*3.67,9.9,18,1.64,.21,1.62,C(0xffce65).multiplyScalar(2.1))
    }
 }
 // Ponte dell'Iride. Die gleichen Querschnitte wie bei der Kollisionsfläche
 // bilden auch die Stirnwände und das echte Tonnengewölbe unter der Fahrbahn.
 // Geschlossene Vorgebirge an beiden Brückenköpfen. Die äußerste Kante
 // verwendet exakt die acht Profilpunkte des angrenzenden Hanges.
 const cliffEnd=buffer();
 for(const [id,dir] of [[k.bridge[0],1],[k.bridge[1],-1]]){
   const q=P[id];
   for(const side of [-1,1]){
     function capEdge(row,n){
       const [d,h]=relief(id,side,row),v=n/8,bank=Math.abs(d)-q.wall;
       const p=point(id,d,h),bed=-6;
       // Eine unregelmäßige, abgerundete Stirnseite zwischen Widerlager und Meer.
       const len=(3+Math.min(26,bank*.52))*(side>0?1:.56);
       p.addScaledVector(q.t,dir*(Math.sin(v*pi*.5)*len+.8*Math.sin(v*pi)*Math.sin(row*1.6+n*.52)));
       p.addScaledVector(q.r,side*(3.3*v+Math.sin(row)*v));
       p.y=mix(p.y,bed,Math.pow(v,1.43));return p
     }
     for(let j=0;j<7;j++)for(let n=0;n<8;n++){
       const col=n===0&&j>3?0x718147:n===7?0x685e52:0xb6ab93;
       cliffEnd.quad(capEdge(j,n),capEdge(j+1,n),capEdge(j+1,n+1),capEdge(j,n+1),col,1.03,1.19,j*.93,n*1.19);
     }
     const foot=p=>new V(p.x,-7,p.z);
     for(const edge of [0,7])for(let n=0;n<8;n++){
       const p=capEdge(edge,n),b=capEdge(edge,n+1);
       cliffEnd.quad(p,b,foot(b),foot(p),0x897960,1,7)
     }
     // Rückseite hinter dem Dorf und Anschluss an das Widerlager.
     for(let j=0;j<95;j++){
       const a=(id-dir*j+N)%N,b=(a-dir+N)%N;
       const outer=l=>point(l,...relief(l,side,7));
       const p=outer(a),z=outer(b);
       cliffEnd.quad(p,z,foot(z),foot(p),0x877860,.41,9);
     }
     const inner=point(id,side*(q.wall-.6),-.49),edge0=capEdge(0,0);
     cliffEnd.quad(inner,edge0,foot(edge0),foot(inner),0x94846f,1,7);
   }
   const a=point(id,-q.wall-.5,-.35),b=point(id,q.wall+.5,-.35);
   cliffEnd.quad(a,b,new V(b.x,-6,b.z),new V(a.x,-6,a.z),0xa7947a,3.8,8);
 }
 cliffEnd.finish('Promontori · Widerlager und Küstenfels',cliff);
 const [begin,end]=k.bridge;
 const lime=new T.MeshStandardMaterial({...travertine(tex,false),envMapIntensity:.35,vertexColors:true,side:T.DoubleSide});
 const trimMat=new T.MeshStandardMaterial({roughness:.72,envMapIntensity:.27,side:T.DoubleSide,vertexColors:true});
 const pillar=0xfff9e9,cream=0xffefcf,accent=0xcda875,metal=0x344442;
 const track=(i,d=0,h=0)=>{
    const a=i|0,b=a+1;
    return point(a,d,h).lerp(point(b,d,h),i-a)
 };
 const edge=(i,s=1,h=0,out=.42)=>{
    const a=i|0,b=a+1;
    return point(a,s*(P[a].wall+out),h).lerp(point(b,s*(P[b].wall+out),h),i-a);
 };
 function buffer(){
   const A=[],U=[],I=[],D=[];
   return {quad(a,b,c,d,shade=0xffffff,dx=1,dy=1,u=0,v=0){
      const offset=A.length/3,colour=C(shade);
      for(const p of [a,b,c,d]){A.push(p.x,p.y,p.z);D.push(colour.r,colour.g,colour.b)}
      U.push(u,v,u+dx,v,u+dx,v+dy,u,v+dy);
      I.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
   },finish(name,mat){
      const obj=add(c.geo(A,U,I,D),mat);obj.name=name;obj.userData.rvStrip=true;return obj
   }}
 }
 const wall=buffer(),carving=buffer(),inlay=buffer();
 const antique=0xb19a76,stoneS=mobile?12:20;
 const bridgeParts=[];
 // 15 Öffnungen. Die Zwickel stützen das Deck, die Bögen bestehen aus einzelnen Keilsteinen.
 for(let i=begin;i<end;i+=12){
   const f=t=>i+6+5.1*Math.sin(t);
   for(let j=0;j<stoneS;j++){
     const a=pi*(j/stoneS-.5),b=a+pi/stoneS,lo=f(a),hi=f(b);
     const y=-18+13.8*Math.cos(a),z=-18+13.8*Math.cos(b);
     for(const s of [-1,1]){
       wall.quad(edge(lo,s,y),edge(hi,s,z),edge(hi,s,-.4),edge(lo,s,-.4),0xfff7dc,(hi-lo)*.62,1.9,lo*.62,0);
       const outer=(t,h)=>edge(i+6+5.68*Math.sin(t),s,h+1.63*Math.cos(t),.67);
       carving.quad(edge(lo,s,y,.68),edge(hi,s,z,.68),outer(b,z),outer(a,y),j%2?pillar:0xe6d4bb);
     }
     wall.quad(edge(lo,-1,y),edge(hi,-1,z),edge(hi,1,z),edge(lo,1,y),0x897a68,.7,3.8,lo*.25);
   }
   for(const j of [i,i+12]){
     if(j!==i&&j!==end)continue;
     const a=j-.91,b=j+.91;
     for(const s of [-1,1]){
       wall.quad(edge(a,s,-107),edge(b,s,-107),edge(b,s,-.3),edge(a,s,-.3),0xeedbc5,1.3,18);
       const t=j+s*.91;
       wall.quad(edge(t,-1,-107),edge(t,1,-107),edge(t,1,-18),edge(t,-1,-18),0xcebea7,4,16);
       for(const y of [-18,-21,-68]){
         box(edge(j,s,y,.79),1.48,.8,6.35,pillar,P[j].h)
       }
     }
   }
 }
 bridgeParts.push(wall.finish('Ponte · Bogenmauerwerk',lime));
 materials.spindle=[new T.LatheGeometry([[.095,0],[.095,.09],[.068,.15],[.114,.35],[.096,.47],[.053,.64],[.062,.83],[.108,.88],[.108,1]].map(p=>new T.Vector2(...p)),mobile?5:7),lit({})];
 materials.iron=[new T.CylinderGeometry(.42,.54,1,7),new T.MeshStandardMaterial({roughness:.41,metalness:.63,envMapIntensity:.6})];
 materials.plinth=[cube,new T.MeshStandardMaterial({roughness:.68,envMapIntensity:.44})];
 const plinth=(p,w,h,d,col,ang)=>put('plinth',p,w,h,d,col,ang);
 const detailSeed=rng(731);
 for(let i=begin;i<end;i++){
   for(const s of [-1,1]){
     const band=(d1,h1,d2,h2,col)=>carving.quad(edge(i,s,h1,d1),edge(i+1,s,h1,d1),edge(i+1,s,h2,d2),edge(i,s,h2,d2),col);
     band(1.02,-.52,1.06,-.17,0xe5cfaf);band(1.06,-.17,-.09,.025,pillar);
     band(-.1,.022,-.1,.27,0xd1bb93);band(-.1,.27,.68,.27,pillar);
     band(-.054,.94,-.054,1.12,0xffe6c6);band(-.054,1.12,.62,1.12,0xfffcee);
     band(.62,1.12,.62,.94,cream);band(.62,.94,-.054,.94,0x897963);
     const kerb=(a,b,h,l,col)=>inlay.quad(point(i,s*(P[i].hw-a),h),point(i+1,s*(P[i+1].hw-a),h),point(i+1,s*(P[i+1].hw-b),l),point(i,s*(P[i].hw-b),l),col);
     kerb(-2.41,.03,.046,.039,0xf5e4c9);kerb(.04,.25,.04,.043,0x9b6244);
     kerb(.26,.65,.043,.045,0xfff3bd);kerb(.66,.78,.045,.046,0x7d5236);
     for(let j=0;j<4;j++)put('spindle',edge(i+(j+.5)/4,s,.26,.25),1,.71,1,j%2?cream:pillar,P[i].h);
     if((i-begin)%3===0){
       const g=(i-begin)/3;
       plinth(edge(i,s,.62,.29),.72,1.33,.81,pillar,P[i].h);
       plinth(edge(i,s,1.3,.29),.93,.19,1,cream,P[i].h);
       plinth(edge(i,s,.25,.29),.86,.42,.98,0xe7d6bc,P[i].h);
       if(g%4===0&&i!==begin){
         // Bronzene Laternen auf den Kämpfersteinen.
         const post=(y,d,H)=>put('iron',edge(i,s,y,.29),d,H,d,metal,P[i].h);
         post(1.61,.39,.45);post(2.99,.12,2.55);post(4.21,.34,.23);post(4.38,.67,.12);
         put('glow',edge(i,s,4.76,.29),.43,.68,.43,0xffedb2,P[i].h);
         for(const d of [-.22,.22])for(const a of [-.22,.22]){
           const p=edge(i,s,4.76,.29+d).addScaledVector(P[i].t,a);
           put('iron',p,.043,.77,.043,metal)
         }
         put('pine',edge(i,s,5.25,.29),.52,.38,.52,metal,P[i].h);post(5.47,.1,.18);
         c.shade.push([edge(i,s).x,edge(i,s).z,P[i].p.y+5,.67]);
       }else if(g%4===2){
         const p=edge(i,s,1.57,.29);
         put('post',p,.68,.47,.68,0xac5941);
         put('post',edge(i,s,1.77,.29),.82,.12,.82,0xd68363);
         stone(edge(i,s,1.91,.29),.59,.32,.61,0x4d772c);
         for(let l=0;l<8;l++){
           const p=edge(i,s,1.93+detailSeed()*.28,.29+Math.sin(l*2.4)*.43).addScaledVector(P[i].t,.42*Math.cos(l*2.4));
           stone(p,.16,.13,.14,l%3?0xff4273:0xfff0c7)
         }
       }
     }
   }
 }
 bridgeParts.push(inlay.finish('Ponte · Randintarsien',new T.MeshStandardMaterial({roughness:.68,envMapIntensity:.35,side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2.3,polygonOffsetUnits:-144})));
 // Zwei Portalbögen mit Schlussstein und zurückgesetzter Inschrift.
 const nameplate=texture(1024,128,(x,w,h)=>{
   rect(x,'#334e4a',0,0,w,h);x.strokeStyle='#e7c583';x.lineWidth=4;x.strokeRect(7,7,w-14,h-14);
   x.font='bold 72px Georgia,serif';x.fillStyle='#ffecb3';x.textAlign='center';x.fillText('P O N T E   D E L L’ I R I D E',w*.5,89,w-72);grit(x,w,h,4,2700);
 });
 const titleMat=basic({map:nameplate});
 for(const i of [begin,end]){
   const q=P[i],ang=q.h,W=q.wall+.19;
   function loc(x,y,z){return q.p.clone().addScaledVector(q.r,x).addScaledVector(new V(q.t.x,0,q.t.z).normalize(),z).add(new V(0,y,0))}
   for(const s of [-1,1]){
     const d=W+1.35;
     for(const [y,x,h,l,col] of [[1,3.9,2.5,4.5,0xe2cbae],[6,2.94,10,3.6,0xf8e3c2],[12.9,3.55,3.83,4.16,pillar],[15.18,4.17,.71,4.47,cream],[15.7,3.94,.39,4.19,pillar]]){
       plinth(loc(s*d,y,0),x,h,l,col,ang)
     }
     for(const side of [-1,1]){
        for(const x of [-.86,.86]){
          put('post',loc(s*d+x,6.36,side*1.89),.78,8.35,.78,pillar,ang);
          for(const y of [2.41,10.48])plinth(loc(s*d+x,y,side*1.9),.98,.52,.99,0xfffbe6,ang)
        }
        plinth(loc(s*d,6.18,side*1.79),1.04,6.58,.1,0x9f805d,ang)
     }
     for(const y of [2.36,4.75,10.91,11.38])plinth(loc(s*d,y,0),3.7,.35,4.7,y===10.91?accent:pillar,ang);
     put('cup',loc(s*d,16.76,0),.9,.94,.9,cream);plinth(loc(s*d,15.95,0),1.62,.35,1.62,accent,ang);
     c.shade.push([loc(s*d,0,0).x,loc(s*d,0,0).z,q.p.y+16,2.4]);
   }
   for(let n=0;n<27;n++){
     const A=n*pi/27,B=(n+1)*pi/27;
     const arch=(a,t,z)=>loc((W+t)*Math.cos(a),4.8+(6.75+t)*Math.sin(a),z);
     carving.quad(arch(A,0,-1.34),arch(B,0,-1.34),arch(B,0,1.34),arch(A,0,1.34),0xb49b77);
     for(const s of [-1,1]){
       const z=1.33*s;
       carving.quad(arch(A,0,z),arch(B,0,z),loc(W*Math.cos(B),13,z),loc(W*Math.cos(A),13,z),0xe0c7a0);
       carving.quad(arch(A,0,z*1.039),arch(B,0,z*1.039),arch(B,1.46,z*1.039),arch(A,1.46,z*1.039),n%2?0xeedab8:pillar);
       carving.quad(arch(A,1.47,z*1.05),arch(B,1.47,z*1.05),arch(B,1.63,z*1.05),arch(A,1.63,z*1.05),antique);
     }
   }
   for(const [y,h,dep,col] of [[13.84,1.92,2.9,cream],[12.94,.32,3.31,pillar],[14.93,.34,3.3,accent],[15.29,.43,3.73,pillar]])plinth(loc(0,y,0),2*W+1,h,dep,col,ang);
   for(const s of [-1,1]){
     const sign=add(new T.PlaneGeometry(12.1,1.49),titleMat);sign.position.copy(loc(0,13.89,s*1.48));sign.rotation.y=ang+(s<0?pi:0);bridgeParts.push(sign);
     plinth(loc(0,12.21,1.47*s),1.1,1.64,.52,0xe1b572,ang);
   }
 }
 bridgeParts.push(carving.finish('Ponte · Gesimse und Gewölbesteine',trimMat));
 // Cascate dell'Iride. Koordinaten quer zum Kamm, Höhe, Abstand zur Wand.
 // Stufenbecken und die Flugbahn der drei Wasservorhänge liegen im selben Raum.
 const drops=[],mist=[],fallR=rng(30712),wet=C(0x203e43),dry=C(0x795b43);
 const sideV=new V(.948683,0,.316228),frontV=new V(.316228,0,-.948683);
 const fallPos=(u,y,v)=>new V(756,y,367).addScaledVector(sideV,u).addScaledVector(frontV,v);
 const ledges=[[214,151,0,-8,69],[151,84,22,3,83],[84,-.7,46,-4,92]];
 const sprayMap=texture(256,256,(x,w,h)=>{
   const ar=rng(641),field=new Float32Array(w*h),im=x.createImageData(w,h);
   for(let j=2;j<=8;j++){
     const n=1<<j,A=Float32Array.from({length:n*n},ar);
     const z=(a,b)=>A[(b%n)*n+a%n];
     for(let v=0;v<h;v++)for(let u=0;u<w;u++){
       let a=u*n/w,b=v*n/h,i=a|0,l=b|0;
       const Y=smooth(0,1,b-l),X=smooth(0,1,a-i);
       field[v*w+u]+=mix(mix(z(i,l),z(i+1,l),X),mix(z(i,l+1),z(i+1,l+1),X),Y)*Math.pow(.68,j-2)*.34
     }
   }
   for(let i=0;i<w*h;i++){
     const m=clamp(.5+(field[i]-.49)*2);
     im.data.set([m*255,ar()*255,field[i]*255,255],i*4)
   }
   x.putImageData(im,0,0)
 });
 sprayMap.colorSpace='';sprayMap.anisotropy=1;
 const waterTime={value:0},fadeFall={value:1},sprayUniforms={field:{value:sprayMap},tm:waterTime,fade:fadeFall};
 const fallVertex=`varying vec2 v;varying float shade;
 void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);shade=smoothstep(115.,545.,-p.z);gl_Position=projectionMatrix*p;}`;
 const fallFragment=`uniform sampler2D field;uniform float tm;uniform float fade;varying vec2 v;varying float shade;
 float noiseAt(vec2 p){return texture2D(field,p).r;}`;
 const stream=new T.ShaderMaterial({uniforms:sprayUniforms,side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:fallVertex,
 fragmentShader:fallFragment+`
 void main(){
  float x=v.x, y=v.y, t=tm;
  float travel=sqrt(y+.038);
  float whoosh=noiseAt(vec2(x*1.7,y*.23-.09*t));
  float skew=x+.019*(whoosh-.5)*y;
  float a=noiseAt(vec2(skew*3.1,travel*.69-t*.158));
  float b=noiseAt(vec2(skew*11.5,travel*1.83-t*.428));
  float f=noiseAt(vec2(x*4.77,travel*8.15-t*1.72));
  float ridge=noiseAt(vec2(x*2.15+.14,.12));
  float side=smoothstep(.0,.105,min(x,1.-x)+.065*(b-.55));
  float froth=smoothstep(.67,1.,y+.31*(f-.5));
  float density=.45*a+.24*b+.16*f+.15*ridge;
  float foam=clamp(.13+smoothstep(.19,.73,density)*.98+froth*.46,.0,1.);
  vec3 c=mix(vec3(.029,.31,.43),vec3(.93,1.07,1.13),foam);
  c*=.81+.24*b+.13*f; c=mix(c,vec3(.63,.82,.95),shade*.5);
  float cover=side*mix(.68,1.,foam)*smoothstep(.13,.41,ridge+.14*b+.17*froth);
  gl_FragColor=vec4(c,fade*cover);
  #include <colorspace_fragment>
 }`});stream.forceSinglePass=true;
  // Geschlossene, realistisch geschichtete Felswände ohne aufploppende Bäume.
  // Statt einzelner flacher Kacheln bilden durchgehende Gitter weiche Übergänge und scharfe Felskanten.
  const rockMass=[],bands=buffer(),pool=buffer();
  function ridgeNoise(a,b){return 1-Math.abs(Math.sin(a)+.55*Math.cos(b))}
  for(let level=0;level<3;level++){
    const [y0,y1,d,u,w]=ledges[level],ext=level===0?69:77;
    const colsF=mobile?48:72,rowsF=mobile?10:14;
    const ledge=(j,h)=>{
      const x=-ext+2*ext*j/colsF;
      const flank=Math.abs((x-u)/w),lip=smooth(.38,.88,flank);
      const buttress=lip*(7.5+4.2*Math.sin(x*.085+level)+2.6*ridgeNoise(x*.17+level,h*3.8));
      const crag=1.9*Math.sin(x*.24+level)+1.5*Math.cos(x*.53-h*2.1)+1.1*ridgeNoise(x*.37,h*6.5);
      const stepShelf=Math.sin(h*pi*4)*.95+Math.sin(h*pi*8)*.38;
      const y=mix(y0,y1,h)+(1-h)*lip*(5.5+crag*1.4+7.5*Math.sin(x*.105)+3.5*Math.cos(x*.22));
      const carve=(1-lip)*Math.sin(h*pi)*4.6;
      const depth=d-3.2+3.6*h-carve+buttress+crag*.75+stepShelf*(.6+lip*.9);
      return fallPos(x,y,depth)
    };
    const pos=[],uv=[],idx=[],col=[];
    const step=rowsF+1;
    for(let j=0;j<=colsF;j++){
      const x=-ext+2*ext*j/colsF,flank=Math.abs((x-u)/w);
      for(let row=0;row<=rowsF;row++){
        const h=row/rowsF,p=ledge(j,h),id=pos.length/3;
        pos.push(p.x,p.y,p.z);
        uv.push(x*.045+.06*Math.sin(p.y*.18),-p.y*.045+.04*Math.cos(x*.14));
        const wetMix=1-smooth(.24,.66,flank);
        const ao=.72+.22*smooth(0,.3,flank)+.14*Math.sin(h*pi*4+x*.16)-.12*(1-h)*wetMix;
        const tone=C(0xc5b8a3).lerp(C(0x46585c),wetMix*.68).multiplyScalar(clamp(ao,.48,1.14));
        col.push(tone.r,tone.g,tone.b);
        if(j&&row)idx.push(id-step-1,id-1,id,id-step-1,id,id-step);
      }
    }
    const capBase=pos.length/3;
    for(let j=0;j<=colsF;j++){
      const x=-ext+2*ext*j/colsF,A=ledge(j,0),R=fallPos(x,y0+1.5,d-32);
      pos.push(A.x,A.y,A.z,R.x,R.y,R.z);
      uv.push(x*.04,0,x*.04,1.5);
      const t=C(0x9a937e);col.push(t.r,t.g,t.b,t.r*.88,t.g*.9,t.b*.85);
      if(j){const k0=capBase+j*2;idx.push(k0-2,k0,k0+1,k0-2,k0+1,k0-1);}
    }
    for(const sideEdge of [0,colsF]){
      const sign=sideEdge===0?-1:1,wSteps=6,lSteps=10;
      const wallPt=(l,o)=>{
        const t=l/lSteps,ww=o/wSteps,p=ledge(sideEdge,t).lerp(fallPos(sign*ext,mix(y0+1,y1-1,t),d-32),ww);
        const swell=Math.sin(pi*ww)*Math.sin(pi*t)*(9+2.4*Math.cos(l*.85)+1.8*Math.sin(l*.62+o*1.2));
        return p.addScaledVector(sideV,sign*swell);
      };
      for(let l=0;l<=lSteps;l++)for(let o=0;o<=wSteps;o++){
        const p=wallPt(l,o),id=pos.length/3;
        pos.push(p.x,p.y,p.z);uv.push(l*.32,o*.34);
        const c0=C(0xb2a590).multiplyScalar(.82+.16*Math.sin(l*.7+o));
        col.push(c0.r,c0.g,c0.b);
        if(l&&o)idx.push(id-wSteps-2,id-1,id,id-wSteps-2,id,id-wSteps-1);
      }
    }
    const mCliff=add(c.geo(pos,uv,idx,col),mountainMat);mCliff.name='Cascata · Felswand '+(level+1);rockMass.push(mCliff);
    const A=[],U=[],I=[],rows=14,cols=mobile?34:52;
    for(let a=0;a<=cols;a++){
      const side=a/cols-.5;
      for(let b=0;b<=rows;b++){
        const f=b/rows,spread=side*w*(.94+.14*f*f),x=u+spread+.8*Math.sin(f*3+side*7);
        const y=y0+.36-(y0-y1+.56)*f*f;
        const p=fallPos(x,y,d+1.1+f*(10+2*Math.cos(side*14))+1.2*Math.sin(side*37));
        A.push(p.x,p.y,p.z);U.push(side+.5,f*f);
        if(a&&b){const i=A.length/3-1;I.push(i-rows-2,i-rows-1,i,i-rows-2,i,i-1)}
      }
    }
    const obj=add(c.geo(A,U,I),stream);obj.name='Cascata '+(level+1);obj.renderOrder=2;drops.push(obj);
    const v=level===2?76:d+22;
    pool.quad(fallPos(-54,y1+.84,d-2),fallPos(45,y1+.84,d-2),fallPos(45,y1+.84,v+1),fallPos(-54,y1+.84,v+1),0xffffff,1,1);
  }
  // Zusammenhängendes Gebirgsmassiv & Hochtal mit geschärften Felsgraten, Schichtstufen
  // und Höhen-Umgebungsverdeckung. Keine aufploppenden Bäume und kein Chunk-Culling (rvStrip=false).
  function slope(cols,rows,sample,dx,dy){
    const pos=[],uv=[],faces=[],color=[];
    for(let j=0;j<=cols;j++)for(let n=0;n<=rows;n++){
      const a=sample(j,n),id=pos.length/3,step=rows+1;
      pos.push(a.x,a.y,a.z);
      uv.push(j*dx+.04*Math.sin(.16*a.y),n*dy+.06*Math.sin(.15*a.z));
      if(j&&n)faces.push(id-step-1,id-1,id,id-step-1,id,id-step);
    }
    const geo=c.geo(pos,uv,faces),normal=geo.attributes.normal;
    const shade=C(0x000000),stone=C(0xc8bba7),deep=C(0x6e6a64),sunPeak=C(0xdcd1be);
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2],ny=Math.abs(normal.getY(i/3));
      const strata=.5+.5*Math.sin(.14*y+.04*x+.035*z);
      const crag=.5+.5*Math.cos(.085*x-.07*z+.19*y);
      const alt=smooth(15,245,y);
      shade.copy(deep).lerp(stone,.45+.4*strata).lerp(sunPeak,alt*.32*crag);
      const ao=clamp(.66+.26*ny+.12*alt+.08*Math.sin(y*.28),.52,1.12);
      shade.multiplyScalar(ao);
      color.push(shade.r,shade.g,shade.b)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    const obj=add(geo,mountainMat);obj.name='Valle · Höhenzug und Schlucht';rockMass.push(obj)
  }
  const river=buffer();
  const bell=(a,b)=>Math.exp(-a*a/(b*b));
  const midline=t=>-8-132*t*t+12*Math.sin(5.2*t)*t;
  const halfBed=t=>34.5-18*t+3.2*Math.sin(10*t);
  const waterY=t=>214.39+9.7*t*t+3.3*t;
  const ridgeCount=mobile?66:90,rowsInland=mobile?24:36,wallRows=mobile?18:24;
  function land(j,l){
    const u=-355+j*427/ridgeCount,t=l/rowsInland;
    const bed=Math.abs(u-midline(t))-halfBed(t);
    const side=smooth(-4,34,bed),rim=smooth(-355,-253,u)*(1-smooth(52,72,u));
    const rise=82*bell(u+37,72)*bell(t-.78,.34)+106*bell(u+166,102)*bell(t-.90,.52)+62*bell(u-39,40)*bell(t-.62,.28);
    const crags=14*ridgeNoise(.034*u+t*3.1,.078*u-t*4.6)+7.5*Math.sin(.062*u+t*4.5)+4.2*Math.cos(.15*u-t*6.2)+2.1*Math.sin(.31*u+14*t);
    const flank=1-(.34+.16*(1-t))*smooth(79+115*t,265+55*t,-u);
    const y=waterY(t)-2.5+smooth(-4,7,bed)*4+side*(rise+crags+20*Math.sin(t*2.7)+7);
    const z=-2.8-(105+12*Math.sin(.022*u)-77*smooth(-31,73,u))*t;
    return fallPos(u,-7+rim*(y+7)*flank,z);
  }
  function lower(k,h){
    const u=-355+427*k/ridgeCount,p=land(k,rowsInland);
    const v=h/17,w=2.1*ridgeNoise(.11*u+h*.6,.06*u-h*.4)+4.2*Math.sin(u*.08-h*.6);
    const span=69-45*smooth(-64,52,u);
    p.addScaledVector(frontV,-span*v-w*Math.sin(pi*v));
    p.y=mix(p.y,-7,v)+2.4*w*Math.sin(pi*v);
    return p
  }
  const wallPoint=(k,n)=>{
    const h=n/wallRows,u=-355+427*k/ridgeCount,peak=land(k,0);
    const max=smooth(-355,-242,u);
    const pillar=11.5*Math.sin(.043*u+3.8*h)+6.2*ridgeNoise(.088*u+h*2.4,.13*u-h*5.1);
    const terrace=2.8*Math.sin(h*pi*7+.04*u)+1.4*Math.cos(h*pi*13-.09*u);
    const shelf=pillar+terrace;
    const z=-2.8+max*h*(38+35*smooth(-67,-193,u)+shelf);
    return fallPos(u,mix(peak.y,-6,h)+shelf*max*h*(1-h)*1.85,z)
  };
  slope(ridgeCount,rowsInland,land,.46,.35);
  slope(ridgeCount,17,lower,.52,1.15);
  slope(ridgeCount,wallRows,wallPoint,.46,.85);
  for(let l=0;l<40;l++){
    function streamBank(step,s){
      const t=step/40,u=midline(t)+s*halfBed(t);
      return fallPos(u,waterY(t),1.24-(109+12*Math.sin(.022*u)-77*smooth(-31,73,u))*t)
    }
    river.quad(streamBank(l,-1),streamBank(l,1),streamBank(l+1,1),streamBank(l+1,-1),0xffffff,1,.025,0,l/40)
  }
  const sourceMat=new T.ShaderMaterial({uniforms:sprayUniforms,side:T.DoubleSide,vertexShader:fallVertex,fragmentShader:fallFragment+[
    'void main(){',
    '  float a=noiseAt(vec2(v.x*2.7,v.y*3.1+.44*tm));',
    '  float foam=smoothstep(.57,.84,a+.21*(1.-smoothstep(0.,.26,v.y)));',
    '  gl_FragColor=vec4(mix(vec3(.015,.245,.31),vec3(.75,.93,.97),foam),1.);',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n')});
  drops.push(river.finish('Fiume · Zulauf',sourceMat));
 const surface=new T.ShaderMaterial({uniforms:sprayUniforms,side:T.DoubleSide,vertexShader:fallVertex,fragmentShader:fallFragment+`
 void main(){
   float a=noiseAt(vec2(v.x*4.,v.y*2.-tm*.45));
   float r=abs(v.y-.51)+.38*(a-.5);
   vec3 col=mix(vec3(.025,.39,.39),vec3(.91,.97,.99),1.-smoothstep(.04,.31,r));
   gl_FragColor=vec4(col*(.8+.31*a),1.);
   #include <colorspace_fragment>
 }`});
 drops.push(pool.finish('Cascata · Wasserbecken',surface));
 // Animierte Gischt in einem einzigen Netz.
 const vapour=new T.ShaderMaterial({uniforms:sprayUniforms,side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:fallVertex,fragmentShader:fallFragment+`
 void main(){
   vec2 st=v*2.-1.;
   float n=noiseAt(v*.7+vec2(tm*.026,-tm*.072))*.65+noiseAt(v*2.75+vec2(-.07*tm,-.12*tm))*.35;
   float m=1.-smoothstep(.20,1.,length(st)+.47*(.5-n));
   gl_FragColor=vec4(.85,.96,1.,m*fade*(.085+.54*n));
   #include <colorspace_fragment>
 }`});vapour.forceSinglePass=true;
 for(let l=0;l<3;l++){
   const [,y,d,u,w]=ledges[l];
   for(let i=0;i<(mobile?7:13);i++){
     const x=u+(fallR()-.5)*w*1.24,h=y+1+fallR()*6,v=d+14+fallR()*5,rx=9+fallR()*14,ry=7+fallR()*12;
     bands.quad(fallPos(x-rx,h-ry,v),fallPos(x+rx,h-ry,v),fallPos(x+rx,h+ry,v),fallPos(x-rx,h+ry,v),0xffffff)
   }
 }
 const plumes=bands.finish('Gischt',vapour);plumes.renderOrder=3;mist.push(plumes);
 // Capo del Faro. Ein Felsrücken läuft über die Fahrbahn bis in die Brandung.
 const [ta,tb]=k.capo;
 c.addRoof(ta,tb);
 const cap=buffer(),capoArch=buffer(),capoStones=buffer(),capoLamps=buffer();
 function throat(i,j,a=0){
   const angle=pi*j/16;
   return point(i,(7.47+a)*Math.cos(angle),3.35+(4.91+a)*Math.sin(angle))
 }
 for(let i=ta;i<tb;i++){
   for(let j=0;j<16;j++){
     const tint=j<2||j>13?0x65554a:j%3===0?0x393744:0x43414a;
     capoArch.quad(throat(i,j),throat(i+1,j),throat(i+1,j+1),throat(i,j+1),tint,1,.28)
   }
   for(const side of [-1,1]){
     const at=(n,y,d=7.47)=>point(n,side*d,y);
     capoArch.quad(at(i,-.8),at(i+1,-.8),at(i+1,3.35),at(i,3.35),0x897768);
     for(const y of [.5,2.77])capoLamps.quad(at(i,y,7.36),at(i+1,y,7.36),at(i+1,y+.14,7.36),at(i,y+.14,7.36),y>1?0x6ab4bc:0xf8a038);
     if((i-ta)%2===0){
       const x=side*5.7;
       box(point(i,x,6.16),.68,.22,2.85,0x302625,P[i].h);
       put('glow',point(i,x,6.01),.5,.15,2.54,C(0xffdf96).multiplyScalar(5),P[i].h);
       put('glow',point(i,side*7.28,1.31),.15,1.18,.27,C(0xffbd5a).multiplyScalar(2.1),P[i].h)
     }
   }
 }
 // Geschlossene, facettierte Bergkappe mit einem steinernen Bogen an beiden Enden.
 function ridge(i,j){
   const v=(i-ta)/(tb-ta),d=(j-8)*4.65;
   return point(i,d,13.4+Math.sin(pi*v)*(21+3.1*Math.sin(j*1.6))+3.5*Math.sin(i*.48+j*.97)+d*.11+1.6*Math.cos(j*2.7+i))
 }
 for(let i=ta;i<tb;i++){
   for(let j=0;j<16;j++)cap.quad(ridge(i,j),ridge(i+1,j),ridge(i+1,j+1),ridge(i,j+1),j<4?0x84786c:0x73865a);
   for(const j of [0,16]){
     const base=n=>point(n,j?47:-45,j?-8:-P[n].p.y-6);
     cap.quad(base(i),ridge(i,j),ridge(i+1,j),base(i+1),0xbcafa2,3,7)
   }
   if(i%3===0)for(let j=1;j<=15;j+=3){
     const u=ridge(i,j);
     boulder(u,6,3.7,6,0x747b48,P[i].h);cypress(u,7+(i+j)%8);
   }
 }
 for(const i of [ta,tb]){
   const f=i===ta?-1:1,forward=p=>p.addScaledVector(P[i].t,.42*f);
   for(let j=0;j<16;j++){
     const edge=a=>forward(throat(i,a,1.35));
     const v=j=>point(i,8.82*Math.cos(j*pi/16),10.12);
     cap.quad(edge(j),edge(j+1),v(j+1),v(j),0xaf9881);
     capoStones.quad(forward(throat(i,j)),edge(j),edge(j+1),forward(throat(i,j+1)),j%2?0xf9dfb9:0xcfbb99);
     const low=m=>point(i,4.65*(m-8),10.12);
     cap.quad(low(j),low(j+1),ridge(i,j+1),ridge(i,j),0xc0ad92);
     if(j<6||j>=10){
       const z=m=>point(i,4.65*(m-8),m<6?-P[i].p.y-5:-3);
       cap.quad(z(j),z(j+1),low(j+1),low(j),0xb2a28f,2,4)
     }
   }
   for(const s of [-1,1]){
     box(forward(point(i,8.47*s,1.46)),1.98,4.06,1.21,0xd3c0a3,P[i].h);
     box(forward(point(i,9.24*s,5.04)),.96,10.94,1.14,0xa5937a,P[i].h);
     for(let j=0;j<8;j++){
       const d=s*(14.7+j*3.9);
       boulder(point(i,d,5.53),4.8,7.59+(j%3)*1.48,4.43,0x9f907c,P[i].h);
       put('leaves',point(i,d,11.8+j%3),7,4.3,7.1,0x637e37,P[i].h);
     }
   }
 }
 panel('CAPO DEL FARO',7.9,1.4,point(ta,0,9.28).addScaledVector(P[ta].t,-.82),P[ta].h,'road');
 const tunnelParts=[cap.finish('Capo · Scogliera',cliff),capoArch.finish('Capo · Volta',cliff),capoStones.finish('Capo · Conci',trimMat),capoLamps.finish('Capo · Luci',basic({vertexColors:true,side:T.DoubleSide}))];
 // Gemeinsames Material für drei voneinander entfernte Furten. Nur die nächste
 // benötigt eine Bugwelle. Die rechte Ufermauer endet an der jeweiligen Quelle.
 const wheel={value:new V(0,-500,0)},heading={value:new V(0,0,0)};
 const waterUniforms={tm:clock,field:{value:sprayMap},bow:wheel,vec:heading};
 const rivulet=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:waterUniforms,
 vertexShader:fallVertex,fragmentShader:fallFragment+`
 void main(){
   vec2 st=vec2(v.x,1.-v.y);
   float thread=noiseAt(st*vec2(4.53,.28)-vec2(.01,.56)*tm);
   float s=noiseAt(st*vec2(2.1,1.5)-vec2(.02,.93)*tm);
   float edge=smoothstep(.03,.24,min(st.x,1.-st.x)+.11*(s-.48));
   vec3 col=mix(vec3(.15,.43,.45),vec3(.97,1.,1.),smoothstep(.2,.8,s*.35+thread*.75));
   gl_FragColor=vec4(col,edge*smoothstep(.36,.6,thread+.145*s));
   #include <colorspace_fragment>
 }`});
 const sheet=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:waterUniforms,
 vertexShader:`uniform vec3 bow,vec;varying vec2 v;varying vec3 wp;varying float wake;
 void main(){
   wp=position;v=uv;
   vec2 d=wp.xz-bow.xz;
   float x=abs(dot(d,vec2(-vec.y,vec.x))),z=dot(d,vec.xy);
   float delta=z-1.8+.28*x*x;
   wake=vec.z*exp(-delta*delta*1.52-x*x*.21)*(1.-smoothstep(.34,.66,v.x));
   wp.y+=wake*.47;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:`uniform sampler2D field;uniform float tm;varying vec2 v;varying vec3 wp;varying float wake;
 void main(){
   float a=texture2D(field,vec2(v.x*8.6,v.y*.86-.81*tm)).r;
   float b=texture2D(field,vec2(v.x*1.7,v.y*3.1-.94*tm)).r;
   float n=texture2D(field,wp.xz*.052).r;
   float edge=smoothstep(.0,.082,v.x+.046*(a-.6))*(1.-smoothstep(.66,1.,v.x));
   float flow=1.-smoothstep(.28,.44,v.x+.072*(b-.48));
   float sheen=smoothstep(.23,.61,n+.18*(a-.51));
   float grazing=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),3.);
   float white=smoothstep(.62,.85,a*.58+b*.42+.52*wake)*flow;
   vec3 col=mix(vec3(.039,.099,.098),vec3(.37,.62,.81),.17+.59*grazing+.22*b);
   col=mix(col,vec3(.94,1.,1.),white);
   gl_FragColor=vec4(col,edge*min(.92,flow*(.24+.24*a+.44*white)+(.12+.26*grazing)*sheen+.38*wake));
   #include <colorspace_fragment>
 }`});
 sheet.forceSinglePass=rivulet.forceSinglePass=true;
 const brookParts=[];
 for(const [which,inlet] of k.ford.entries()){
   const brook=buffer(),runoff=buffer(),height=[17,22,14][which],span=[.88,.59,.78][which];
   const toe=(j,m)=>P[inlet+j].wall+.42+m;
   const bed=(j,a)=>point(inlet+j,toe(j,2.7*a+.74*Math.cos(j*.81)*a),.16+height*a);
   for(let j=-4;j<4;j++){
     for(let l=0;l<7;l++){
       const v=l/7,w=(l+1)/7;
       brook.quad(bed(j,v),bed(j+1,v),bed(j+1,w),bed(j,w),0xffffff,.125,1/7,(j+4)*.125,v)
     }
   }
   for(let j=-6;j<=6;j+=2){
     const x=toe(j,7.44);
     boulder(point(inlet+j,x,height*.43),5.87,height*.67+1.4*Math.cos(j),5.48,0xb6b0a1,P[inlet].h);
     put('leaves',point(inlet+j,x+.6,height+Math.cos(j)),8.7,4.2,8.35,0x537734)
   }
   const n=mobile?18:26,m=mobile?28:40;
   function wetPoint(a,b){
     const f=a/m,u=b/n,s=inlet+(f*23-4)*span+u*(4.4+which*.53)+.27*Math.sin(7*u+f*3.5);
     const i=Math.floor(s);
     const v=j=>{
       const d=(1-2*u)*(P[j].wall+.51);
       return point(j,d,.139-.061*(1-2*u)**2)
     };
     return v(i).lerp(v(i+1),s-i);
   }
   for(let j=0;j<m;j++)for(let a=0;a<n;a++){
     runoff.quad(wetPoint(j,a),wetPoint(j+1,a),wetPoint(j+1,a+1),wetPoint(j,a+1),0xffffff,1/m,1/n,j/m,a/n);
   }
   const pair=[brook.finish('Fonte · Caduta',rivulet),runoff.finish('Fonte · Guado',sheet)];
   for(const o of pair){o.renderOrder=2;o.visible=false}
   brookParts.push({inlet,pair})
 }
  const center=fallPos(0,111,12);
  function fallsView(pos,idx){
    const d2=pos.distanceToSquared(center),stage=group.userData.msLoad||0;
    const rockRange=mobile?980:1150,waterRange=mobile?780:900;
    const inside=idx>=begin-215&&idx<end+95;
    const showMass=(inside||idx<165||idx>end+60)&&d2<rockRange*rockRange;
    const active=showMass&&d2<waterRange*waterRange;
    for(const m of bridgeParts)m.visible=idx<65||idx>begin-215;
    for(const m of rockMass)m.visible=showMass;
    for(const m of drops)m.visible=active;
    for(const m of mist)m.visible=active&&d2<(stage>=4?280:480)**2;
    if(active){
       waterTime.value=clock.value%1024;
       fadeFall.value=1-smooth(waterRange-220,waterRange,Math.sqrt(d2));
    }
  }
 label(0,'R I V I E R A    D E L    S O L E',22.4,1.9,'#ffecb6','#135562');
 label(k.at(17.5),'CENTRO    •    GALLERIA',23.5,2.1,'#ffffff','#19765b');
 flush();
 const look={dusk:0,solar:1,sun:WORLD.sun.slice(),mist:.13,vol:1.55,bloom:.095,deep:C(0x546374),high:C(0xfff9eb),shadow:new V(.95,1.01,1.075),rain:0,soak:0};
 let scene,light,hemi,lastSeen=0,hour=0,skyMesh;
 const evening=C(0xffa254),noon=C(WORLD.sunC),rosy=C(0xffb387),lavender=C(0xffb9a2),cool=C(WORLD.hemi[0]);
 const day=C(0xfff9eb),golden=C(0xffd69a),blue=C(0x546374),indigo=C(0x67485a);
  function setHour(w){
     hour=w;shaftHour.value=w;look.sun[1]=.307-.147*w;
    if(skyMesh)skyMesh.userData.dusk.value=w;
    look.high.copy(day).lerp(golden,w);look.deep.copy(blue).lerp(indigo,w);
    look.shadow.set(.95+.122*w,1.01-.063*w,1.075-.12*w)
 }
 const nearMeshes=[];
 // Bereits beim Aufbau räumlich erfassen. Nur lokale Details erhalten eine
 // Entfernungsschwelle. Kurven, Straßen und Schattengeber bleiben unabhängig.
 function register(o,dist){
   const b=o.geometry;if(!b?.attributes.position)return;
   if(!b.boundingSphere)b.computeBoundingSphere();
   const s=b.boundingSphere;
   o.userData.rvRange={x:s.center.x+o.position.x,z:s.center.z+o.position.z,w:dist+s.radius};
   nearMeshes.push(o)
 }
 group.children.forEach(o=>{
    if(!o.isMesh||o.isInstancedMesh||o===floor||o===sceneWater||o===shafts||bridgeParts.includes(o)||rockMass.includes(o)||drops.includes(o)||mist.includes(o))return;
   if(o.material===sideMat||o.material===vaultMat)register(o,315);
   if([...signs.values()].includes(o.material))register(o,188)
 });
 const haze=C(0x9cae79),air=C(WORLD.fog[0]),inside=C(0xffe6bf);
 ticks.push((t,cam)=>{
    if(!scene)return;
    const pos=cam.position;
    let dist=1e12,idx=lastSeen;
    for(let i=-15;i<=15;i+=3){const j=(lastSeen+i+N)%N,d=P[j].p.distanceToSquared(pos);if(d<dist){dist=d;idx=j}}
    if(dist>23*23)for(let i=0;i<N;i+=3){const d=P[i].p.distanceToSquared(pos);if(d<dist){dist=d;idx=i}}
    lastSeen=idx;
    const q=P[idx],f=q.forest,g=q.galleria;
    const load=group.userData.msLoad||0;
    for(const o of nearMeshes){
      const p=o.userData.rvRange;
      const limit=p.w*(load>=4?.8:1);
      o.visible=(p.x-pos.x)**2+(p.z-pos.z)**2<limit*limit;
    }
    const shade=band(idx,ta+3,tb-3,6),vista=band(idx,begin-12,begin+85,38);
    for(const o of tunnelParts)o.visible=idx>ta-195&&idx<tb+59;
    for(const a of brookParts){
       const gap=(a.inlet-idx+N+50)%N-50;
       for(const o of a.pair)o.visible=gap> -43&&gap<110;
    }
    light.color.copy(noon).lerp(evening,hour);
    hemi.color.copy(cool).lerp(lavender,hour*.64);
    scene.fog.color.copy(air).lerp(rosy,hour*.84).lerp(haze,f*.75).lerp(inside,g*.8);
    scene.fog.near=102-f*91-g*46;scene.fog.far=810-f*593-g*285+vista*560;
    light.intensity=WORLD.sunI*(1-.42*f-.79*g);hemi.intensity=WORLD.hemi[2]*(1-.36*f+g*.44);
    light.intensity*=(1-.17*hour)*(1-.96*shade);hemi.intensity*=(1-.14*hour)*(1-.62*shade);
    materials.leaves[1].color.setRGB(1-.27*f,1-.26*f,1-.13*f);
    materials.needles[1].color.setRGB(1-.28*f,1-.28*f,1-.15*f);
    const forestThird=forest[0]+Math.round(forestSpan/3);
    const earlyForestLap1=(1-hour)*f*smooth(forestThird+16,forestThird-14,idx);
    look.solar=(1-g)*(1-q.city*.83)*(1-shade)*(1.23+.07*hour)*(1-earlyForestLap1*.92);
    look.vol=1.35+1.1*f*(1-earlyForestLap1*.88);
    look.bloom=.061+.075*f-.026*g+.18*shade;

    look.mist=.085+.042*f-.059*band(idx,begin,end,30)-.019*vista;
    group.userData.rvFog=Math.min(scene.fog.far, g>.9?337:q.city>.72?460:mobile?648:810);
    shafts.visible=f>.01||pos.distanceToSquared(P[forest[0]].p)<200**2||pos.distanceToSquared(P[forest[1]].p)<200**2;
    floor.visible=g>.001||pos.distanceToSquared(P[hall[0]].p)<295**2||pos.distanceToSquared(P[hall[1]].p)<295**2;
    sceneWater.visible=!(f>.95||g>.99);
    fallsView(pos,idx);
 });
  return {free(){marble.dispose();sprayMap.dispose();palmTex.dispose();rockTexSet.map.dispose();rockTexSet.normalMap.dispose();rockTexSet.roughnessMap.dispose();mountainMat.dispose()},bind(s,a,b,r,coat,track){scene=s;light=a;hemi=b;skyMesh=track.sky;s.userData.look=look;coat.sun=look.sun;setHour(0)},phase(){setHour(0)},fordWake(car){
   wheel.value.set(car.x,car.y,car.z);heading.value.set(Math.sin(car.phi),Math.cos(car.phi),clamp(car.v/53));
 },timeOfDay(lap){setHour(smooth(.96,1.026,lap))},value:0,names:['Riviera del Sole']};
}
// Der Bestand aus Münster liefert Cafégruppen, Holzbänke, Obstwagen und Blumen.
// Zwei neue Typen ergänzen das vorhandene System für Scherben, Punkte und Boost.
function extra(bx,tint,merge){
 const goods=window.ND_MUENSTER.extra(bx,tint,merge);
 const barrier=[bx(3.2,.51,.19,0,1.08,0,0xfffcf4)];
 for(const s of [-1,1]){
   barrier.push(bx(.15,1.14,.14,s*1.14,.58,0,0xe9e9d8),bx(.41,.19,.71,s*1.14,.15,0,0x35312e),bx(.19,.28,.18,s*1.14,1.47,0,0xff870e))
 }
 for(let i=0;i<5;i++)barrier.push(bx(.31,.52,.205,(i-2)*.63,1.08,0,0xd63121));
 return goods.concat([new T.PlaneGeometry(21.3,6.45).translate(0,3.25,0),merge(barrier)]);
}
function propMat(i){
 if(i!==21)return null;
 const map=new T.CanvasTexture(canvas(1024,320,(x,w,h)=>{
   rect(x,gradient(x,[[0,'#366783c2'],[.46,'#b1ebfa7a'],[.78,'#5ca8bb6e'],[1,'#153e56c0']],0,h),0,0,w,h);
   for(let j=0;j<=8;j++){
     const a=j*128;
     rect(x,'#143444e6',a-2,0,5,h);rect(x,'#ffecabee',a,0,1.9,h);
     rect(x,'#f9ffffcd',a-3,201,6,45);
     x.beginPath();x.moveTo(a+37,0);x.lineTo(a+73,0);x.lineTo(a-98,h);x.lineTo(a-132,h);x.fillStyle='#ddffff48';x.fill()
   }
   for(const y of [187,259]){rect(x,'#faffffbd',0,y,w,4);rect(x,'#f3d577e8',0,y+6,w,2)}
   rect(x,'#1f3934e2',333,62,358,57);x.strokeStyle='#ffdc87';x.lineWidth=2;x.strokeRect(338,67,348,47);
   x.font='bold 31px Georgia,serif';x.fillStyle='#ffe9ad';x.textAlign='center';x.fillText('G A L L E R I A',512,102)
 }));
 map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false});m.forceSinglePass=true;return m
}
function parasols(k,street,open,split,o){
 const [a,b]=k.hall,P=k.P;
 function place(i,d,kind,r,color,mat,rot=0){
   const q=P[i],v=o.at(k,i,d,q.galleria>.9?.082:.045);
   o.add(kind,...v,q.h+rot,r,color,mat)
 }
 // Durchbruch durch beide Portale.
 for(const i of [a+1,b-1])place(i,0,21,1.1,0xc3eeff,'glass',pi/2-P[i].h);
 for(let j=1;j<36;j++){
   const i=Math.round(mix(a,b,j/36));
   for(const s of [-1,1]){
     const n=(j+(s>0?3:0))%7;
     const id=[15,8,17,14,9,16,15][n];
     const d=(n===5?5.55:n===4?4.6:n===2?6.2:7.6)*s;
     place(i,d,id,id===16?1.12:.84,id===17?0xff468a:0xbf7836,id===14?'glass':'wood',n===0||n===6||id===16?pi/2:0);
     if(n===4||n===1)place(i+1,8.65*s,19,.57,0xffcb71,'glass')
   }
   if(j===4||j===12||j===26)place(i,2.4*(j===16?-1:1),20,.67,0xd68445,'wood');
 }
 for(const i of [a-20,b+20,k.forest[0]-13,k.forest[1]+13]){
   for(const s of [-1,1]){
     for(let j=0;j<3;j++){
       const t=i+(s>0?j:-j);
       place(t,s*(P[t].hw-.52-j*.52),22,1.04,0xff5037,'sign',s*.47)
     }
   }
 }
}
return {TRACK,WORLD,path,sky,rail,walk,verge,tune,ground:()=>()=>-20,surfaces,prop,parasols,extra,propMat,zones,
  tunnels:k=>[k.capo],zonesSurf:k=>[[...k.forest,'gravel'],[...k.bridge,'cobble']],aprons(){},scenery};
})();
