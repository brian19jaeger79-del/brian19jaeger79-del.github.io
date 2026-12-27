/* Lerngalaxie Academy – bewegte Welten der Lumina Station (WebGL2, ohne Bibliotheken).
   Wird von motion.js erst geladen, wenn jemand eine gekaufte Welt trägt oder anprobiert.
   Gemalt wird auf das vorhandene Standbild (art/shop/w-<welt>-himmel/-land.webp); Masken, Planetenkarten und Figuren liegen in
   art/shop/bewegt: m- und p- = Bewegungsmasken, t- = Planetenkarte, s- = Figuren (Lage im Bild: ATLAS).
   Tempo: Planeten t/150. in SKY · Süßigkeitenwelt t*.09 · Schwarzes Loch T*.7 · Figuren dur in SPR (Sekunden je Durchgang).
   ACA_WORLDS.open(welt, "himmel"|"land", standbild) -> Promise { canvas, size(breite), draw(sekunden), close(), lost } */
window.ACA_WORLDS = (function () {
"use strict";
const HEAD=`#version 300 es
precision highp float;
uniform sampler2D I,M;uniform float T;uniform sampler2D P;uniform vec4 C;uniform vec4 G;uniform float LOD;uniform vec2 S;in vec2 uv;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 I3(vec2 u){return texture(I,u).rgb;}
// Kleine helle Punkte (Sterne) finden und funkeln lassen
vec3 twinkle(vec2 u){float t=T;vec3 c=I3(u);float d=max(0.,dot(c-textureLod(I,u,4.).rgb,vec3(.33))-.06);
 float k=n(u*S/22.+vec2(0,t*.9))-.45;return c*max(d*k*7.,-.45*smoothstep(0.,.1,d));}
// Schwebende Lichtpunkte: Rasterzellen mit je einem wandernden Punkt
float motes(vec2 p,float cell,float r){float t=T;float s=0.;p/=cell;vec2 g=floor(p);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=g+vec2(x,y);float a=h(c+3.1),b=h(c+7.7);if(a<.55)continue;
 vec2 q=c+.5+.42*vec2(sin(t*(.25+a*.3)+b*6.3),cos(t*(.2+b*.35)+a*6.3));
 float d=length(p-q)*cell/r;s+=(exp(-d*d*3.)+.25*exp(-d*d*.35))*(.5+.5*sin(t*(.8+b)+a*40.));}return s;}
`;
const SKY=`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb;
 // Wolken und Polarlicht: das Bild leicht verformen
 vec2 w=vec2(n(p/95.+vec2(t*.10,t*.05))-.5,n(p/95.+vec2(7.,3.)-vec2(t*.07,t*.09))-.5);
 vec2 d=w*vec2(16.,11.)*m.g+m.b*vec2(sin(t*.45+p.y*.012)*5.+(n(vec2(p.x/70.,t*.25))-.5)*18.,sin(t*.35+p.x*.013)*8.);
 vec2 u=uv+d/S;vec3 c=I3(u);
 c*=1.+m.b*smoothstep(.02,.25,c.g-c.r*.8)*1.1*(n(vec2(p.x/60.-t*.35,t*.3))-.4);
 if(NIGHT)c+=twinkle(uv)*(1.-m.g);
 // Planet als Kugel mit umlaufender Karte
 vec2 q=(p-C.xy)/C.zw;float r=length(q),px=1.5/C.z;
 if(r<1.02){float z=sqrt(max(0.,1.-r*r));vec3 k;
  if(FLAT){float a=-t*.09,ca=cos(a),sa=sin(a);vec2 e=mat2(ca,-sa,sa,ca)*q*.985;k=texture(P,e*.5+.5).rgb;k*=.93+.12*z;}
  else{float a=.29,ca=cos(a),sa=sin(a);vec2 e=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);
   float lon=atan(e.x,z)/6.28318-t/150.+.42,lat=asin(clamp(e.y,-1.,1.))/3.14159+.5;
   k=textureLod(P,vec2(lon,lat),LOD).rgb;
   if(LAVA){float g=smoothstep(.25,.7,k.r-k.b);k*=1.+g*(.35*sin(t*1.1+lon*30.)+.25);}
   float L=dot(vec3(q,z),normalize(vec3(-.45,-.55,.75)));
   k*=mix(G.w,1.1,smoothstep(-.25,.85,L));}
  k=mix(k,G.rgb,pow(1.-z,2.6)*.62);
  c=mix(c,k,smoothstep(1.+px,1.-px,r)*m.r);}
 c+=G.rgb*exp(-pow(max(r-1.,0.)/.11,2.))*step(1.,r)*.05*(1.+sin(t*.7))*(1.-m.g);
 EXTRA
 o=vec4(c,1);}`;
const petal=`float a_=0.;for(int L=0;L<2;L++){float cs=L==0?190.:120.;vec2 b=(p+vec2(-t*(26.-8.*float(L)),-t*(20.-5.*float(L)))+vec2(sin(t*.6+p.y*.01)*14.,0.))/cs;vec2 g=floor(b),f=(fract(b)-.5)*cs;
  float h1=h(g+float(L)*9.),h2=h(g+4.4);if(h1>.45){float an=t*(.5+h2)+h1*40.;f-=(vec2(h2,h(g+8.))-.5)*cs*.5;f=mat2(cos(an),-sin(an),sin(an),cos(an))*f;f.y/=.35+.3*abs(sin(t*.9+h1*30.));
  a_=max(a_,smoothstep(1.1,.8,length(f/vec2(9.,6.)*(L==0?1.:1.5)))*.85);}}c=mix(c,mix(vec3(1.,.80,.86),vec3(.95,.58,.69),uv.y*.6),a_);`;
const flakes=`{float v=0.;for(int L=0;L<3;L++){float cs=70.-15.*float(L);vec2 b=(p+vec2(sin(t*.4+float(L))*18.,-t*(26.-6.*float(L))))/cs,g=floor(b),f=(fract(b)-.5)*cs;float a=h(g+float(L)*5.);
  f-=(vec2(a,h(g+2.))-.5)*cs*.7;v+=step(.4,a)*exp(-dot(f,f)/(3.6-.9*float(L)));}c+=v*.7*vec3(.95,.97,1.)*smoothstep(.98,1.04,r);}`;
const world=(night,extra,flag)=>SKY.replace('NIGHT',night).replace('FLAT',flag==='flat').replace('LAVA',flag==='lava').replace('EXTRA',extra||'');

const bubbles=`for(int i=0;i<22;i++){float f=float(i),a=h(vec2(f,2.3)),b=h(vec2(f,7.1)),R=2.+a*4.5;float y=mod(b*700.-t*(16.+a*22.),660.)-40.;
  vec2 z=p-vec2(h(vec2(f,4.9))*1728.+sin(t*(.6+b)+f)*12.,y);float l=length(z)/R;
  c+=vec3(.75,1.,1.)*(smoothstep(.55,.95,l)*smoothstep(1.15,.95,l)*.45+smoothstep(.35,.1,length(z/R-vec2(-.35,-.4)))*.6);}`;
const rays=`{float ray=n(vec2((p.x-p.y*.25)/58.,t*.22))*n(vec2((p.x-p.y*.25)/150.+4.,t*.13+3.));c+=vec3(.5,.95,.95)*(ray-.22)*.38*(1.-smoothstep(60.,420.,p.y))*m.b;}`;
// Gemalte Dinge, die als Ganzes leicht schweben: x, y, Halbachsen
const floats=a=>`const vec4 Q[${a.length}]=vec4[${a.length}](${a.map(v=>`vec4(${v.join()})`).join()});for(int i=0;i<${a.length};i++){vec4 z=Q[i];float f=float(i),e=length((p-z.xy)/z.zw);
  d+=(1.-smoothstep(1.,1.35,e))*vec2(sin(t*.3+f*2.1)*3.5,sin(t*(.4+.06*f)+f*1.7)*4.5);}`;
const num=v=>Number(v).toFixed(3);
/* Masken: m.r Pflanzen, m.g Licht, m.b Wasser; k.r verdeckt Figuren, k.g Wasserfall, k.b Wolken/Rauch/Polarlicht */
const land=({sway=4,rip=1.4,glint=.6,gc='.8,.95,1.',flow=null,lava=0,aurora=0,swim=0,haze=[7,5,.08],glow=.3,gs=30,pre='',extra=''})=>`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb,k=texture(P,uv).rgb;
 float gust=.45+.9*n(vec2(p.x/260.-t*.45,p.y/300.));
 float s=(sin(t*1.35-p.x*.014+p.y*.012)+.45*sin(t*2.5-p.x*.04+p.y*.03))*gust;
 vec2 d=vec2(s*${num(sway)},abs(s)*${num(sway*.17)})*m.r;
 ${swim?`d+=vec2(n(p/85.+t*.13)-.5,n(p/85.+9.-t*.11)-.5)*8.*m.b;`:`d+=vec2(sin(p.y*.55+t*1.4+sin(p.x*.03+t*.5)*2.)*${num(rip)},sin(p.x*.05+t)*${num(rip*.3)})*m.b;`}
 ${aurora?`d+=k.b*vec2(sin(t*.4+p.y*.012)*4.+(n(vec2(p.x/70.,t*.25))-.5)*16.,sin(t*.33+p.x*.013)*7.);`
 :`d+=k.b*(vec2(n(p/62.+vec2(3.,t*${num(haze[2])}*5.)),n(p/62.+vec2(8.,t*${num(haze[2])}*5.)))-.5)*vec2(${num(haze[0]*2)},${num(haze[1]*2)});`}
 ${pre}
 vec3 c=I3(uv-d/S);float a=fract(t*.55),b=fract(t*.55+.5),x=abs(a*2.-1.);
 if(k.g>.01){vec2 f=vec2(0.,24.);vec3 w=mix(I3(uv-(d+f*(a-.5))/S),I3(uv-(d+f*(b-.5))/S),x);
  w*=1.+.34*(n(vec2(p.x/4.5,p.y/34.-t*1.9))-.45);c=mix(c,w,k.g);}
 ${flow?`{float a2=fract(t*.2),b2=fract(t*.2+.5),x2=abs(a2*2.-1.);vec2 f=vec2(${flow.map(num).join()});c=mix(c,mix(I3(uv-(d+f*(a2-.5))/S),I3(uv-(d+f*(b2-.5))/S),x2),m.b);}`:''}
 float L=dot(c,vec3(.33));
 ${lava?`c*=1.+m.b*.75*(n(vec2(p.x/46.+t*.12,p.y/20.-t*.5))-.42);c+=vec3(1.,.4,.08)*m.g*.10*(1.+sin(t*1.3+p.x*.01));`
 :`c+=vec3(${gc})*m.b*pow(n(vec2(p.x/9.+t*.3,p.y/2.4-t*.9)),5.)*(.06+smoothstep(.45,.85,L))*${num(glint)};`}
 ${aurora?`c*=1.+k.b*smoothstep(.0,.16,c.g-c.b*.93)*.5*(n(vec2(p.x/60.-t*.3,t*.3))-.4);`:''}
 c*=1.+m.g*${num(glow)}*(n(vec2(p.x/${num(gs)}+3.,p.y/${num(gs)}+t*.9))*2.-.95);
 ${extra}
 o=vec4(c,1);}`;
const FS={
mond:world(true),neon:world(false,'c*=1.+.10*(1.-m.r)*smoothstep(.02,.2,c.r-c.g)*step(1060.,p.x)*(n(vec2(p.x/9.,t*.9))-.5);'),
eis:world(true),glut:world(true,'c+=vec3(1.,.45,.12)*motes(p+vec2(-t*5.,t*16.),130.,4.)*.8;','lava'),kir:world(false,petal),lolli:world(false,'','flat'),
dsch:world(true,'c+=vec3(1.,.85,.4)*motes(p,170.,5.)*.55;'),str:world(false),
win:world(true,flakes+'{vec2 s=(p-vec2(1285,250));float b=.55+.45*sin(t*.9);c+=vec3(1.,.86,.5)*b*(exp(-length(s)/26.)*.8+exp(-abs(s.x)/2.-abs(s.y)/55.)*.6+exp(-abs(s.y)/2.-abs(s.x)/70.)*.6);}'),herb:world(false),
qual:`void main(){float t=T;vec2 p=uv*S;vec2 q=p-vec2(1215,150);
 float jx=smoothstep(960.,1040.,p.x),bell=exp(-pow(length((q-vec2(5.,-20.))/vec2(215.,150.)),6.));
 float beat=sin(t*1.25);vec2 d=q*vec2(.030,-.022)*beat*bell;
 float len=smoothstep(160.,480.,p.y)*jx;
 d+=len*vec2(sin(t*1.25-p.y*.021+p.x*.004)*13.,sin(t*.9-p.x*.014)*6.);
 d+=jx*vec2(0.,sin(t*.5)*5.);
 d+=(1.-jx)*vec2(n(p/80.+t*.12)-.5,n(p/80.+9.-t*.1)-.5)*7.;
 vec3 c=I3(uv-d/S);
 float ray=n(vec2((p.x+p.y*.42)/62.,t*.22))*n(vec2((p.x+p.y*.42)/150.+4.,t*.13+3.));
 c+=vec3(.55,.95,.95)*(ray-.22)*.42*(1.-smoothstep(0.,470.,p.y));
 for(int i=0;i<16;i++){float f=float(i),a=h(vec2(f,2.3)),b=h(vec2(f,7.1)),R=2.5+a*6.;float y=mod(b*700.-t*(16.+a*22.),660.)-40.;
  vec2 z=p-vec2(h(vec2(f,4.9))*1728.+sin(t*(.6+b)+f)*12.,y);float l=length(z)/R;
  c+=vec3(.75,1.,1.)*(smoothstep(.55,.95,l)*smoothstep(1.15,.95,l)*.5+smoothstep(.35,.1,length(z/R-vec2(-.35,-.4)))*.7);}
 o=vec4(c,1);}`,
bh:`void main(){float t=T*.7;vec2 p=uv*S-vec2(1278,272);float r=length(p);
 const float A=.393;vec2 q=vec2(p.x*cos(A)-p.y*sin(A),p.x*sin(A)+p.y*cos(A));
 float disk=max(smoothstep(170.,250.,abs(q.x)),exp(-pow((q.y-38.)/26.,2.)));
 float e=length(vec2(q.x/500.,q.y/85.));
 vec2 fc=vec2(-q.y,q.x)/max(r,1.),fd=vec2(-q.y*5.5,q.x/5.5);fd/=max(length(fd),30.);
 vec2 f=mix(fc,fd,disk);
 float halo=smoothstep(140.,158.,r)*(1.-smoothstep(215.,270.,r));
 float g=max(halo,(1.-smoothstep(.75,1.08,e))*disk);
 vec2 fl=vec2(f.x*cos(A)+f.y*sin(A),-f.x*sin(A)+f.y*cos(A))*g*52.;
 float a=fract(t*.16),b=fract(t*.16+.5),k=abs(a*2.-1.);
 vec3 c=mix(I3(uv-fl*(a-.5)/S),I3(uv-fl*(b-.5)/S),k);
 float an=atan(q.y,q.x);
 float w1=n(vec2(cos(an-t*.55),sin(an-t*.55))*4.+r/38.),w2=mix(n(vec2(q.x/70.-t*1.1,q.y/14.)),n(vec2(q.x/70.+t*1.1,q.y/14.+9.)),smoothstep(-22.,22.,q.y));
 float w=mix(w1,w2,disk)-.5,L=dot(c,vec3(.33));
 c*=1.+g*(w*.75+.07*sin(t*.8));
 c+=vec3(1.,.55,.22)*exp(-pow(max(r-150.,0.)/130.,2.))*smoothstep(135.,165.,r)*.07*(1.+sin(t*.8));
 c+=twinkle(uv)*(1.-g)*step(300.,r);
 o=vec4(c,1);}`,
bl:`const int N=14;const vec4 R[N]=vec4[N](vec4(442,420,195,140),vec4(232,268,42,44),vec4(867,285,58,42),vec4(205,427,34,34),vec4(588,545,42,38),vec4(1685,268,38,42),vec4(1425,440,170,78),vec4(1250,343,24,22),vec4(1168,515,36,26),vec4(1603,680,92,72),vec4(1788,705,32,28),vec4(1634,460,24,16),vec4(935,315,14,12),vec4(568,314,20,16));
 void main(){float t=T;vec2 p=uv*S,d=vec2(0);
 for(int i=0;i<N;i++){vec4 a=R[i];float e=length((p-a.xy)/a.zw),m=1.-smoothstep(1.,1.3,e),f=float(i);
  d+=m*vec2(sin(t*.31+f*2.1)*3.,sin(t*(.42+.05*mod(f,4.))+f*1.7)*min(7.,a.w*.16));}
 vec2 u=uv-d/S;vec3 c=I3(u);vec3 m=texture(M,uv).rgb;
 c+=c*m.g*(.38*sin(t*1.1+p.x*.006)+.12);
 c+=vec3(1.,.66,.2)*m.g*.10*(1.+sin(t*1.1+p.x*.006));
 c*=1.+m.r*.13*(n(vec2(p.x/60.,t*.8))-.5);
 float gold=smoothstep(.02,.22,c.r-c.b)*m.b;
 c*=1.+gold*1.1*(n(vec2((p.x+p.y*.6)/130.-t*.22,(p.y-p.x*.5)/70.+t*.07))-.42);
 c+=twinkle(u)*m.b;
 c+=vec3(1.,.78,.32)*motes(p+vec2(-t*7.,t*3.),165.,7.)*smoothstep(300.,560.,p.y)*.75;
 o=vec4(c,1);}`,
mondl:`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb;
 float gust=.45+.9*n(vec2(p.x/260.-t*.5,p.y/300.));
 float s=(sin(t*1.5-p.x*.014+p.y*.012)+.45*sin(t*2.7-p.x*.04+p.y*.03))*gust;
 vec2 d=vec2(s*4.6,abs(s)*.8)*m.r;
 float wv=sin(p.y*.55+t*1.6+sin(p.x*.03+t*.5)*2.);
 d+=vec2(wv*1.7,sin(p.x*.05+t)*.5)*m.b;
 vec2 u=uv-d/S;vec3 c=I3(u);float L=dot(c,vec3(.33));
 c+=vec3(.55,.8,1.)*m.b*pow(n(vec2(p.x/9.+t*.35,p.y/2.4-t*1.1)),5.)*(.05+smoothstep(.3,.7,L))*1.1;
 c*=1.+m.g*.16*(n(vec2(p.x/34.,t*.7))-.5);
 c+=twinkle(uv)*(1.-smoothstep(150.,185.,p.y));
 c+=vec3(1.,.86,.36)*motes(p,120.,6.)*smoothstep(330.,430.,p.y)*.8;
 o=vec4(c,1);}`};
Object.assign(FS,{
l_neon:land({sway:2.6,glow:.42,gs:16,haze:[7,3,.02],extra:'c+=vec3(1.,.7,.85)*m.g*.03*sin(t*.9+p.x*.02);'}),
l_eis:land({sway:1.5,rip:.15,glint:.14,aurora:1,glow:.16,extra:'float r=2.;'+flakes}),
l_glut:land({sway:2.4,rip:.6,flow:[-9,13],lava:1,glow:.35,gs:26,haze:[13,15,.09],extra:'c+=vec3(1.,.5,.14)*motes(p+vec2(-t*9.,t*24.),120.,4.5)*.9;'}),
l_qual:land({sway:7,swim:1,glint:0,glow:.12,pre:floats([[1092,189,42,24],[670,176,50,24],[760,231,28,14]]),extra:rays+bubbles}),
l_kir:land({sway:2.2,rip:1.2,glint:.45,gc:'1.,.93,.96',haze:[8,4,.02],glow:.12,extra:petal}),
l_lolli:land({sway:1.8,rip:1.1,flow:[5,11],glint:.32,gc:'1.,.82,.66',haze:[8,4,.02],glow:.14}),
l_dsch:land({sway:2.6,rip:1.1,glint:.6,glow:.75,gs:60,haze:[12,9,.05],extra:'c+=vec3(1.,.9,.45)*motes(p,135.,4.5)*smoothstep(250.,400.,p.y)*.7;'}),
l_str:land({sway:4.6,rip:1.7,glint:.7,gc:'1.,1.,1.',haze:[8,4,.02]}),
l_win:land({sway:1,rip:.6,glint:.3,glow:1.05,gs:6,haze:[11,14,.09],extra:'float r=2.;'+flakes}),
l_herb:land({sway:2.8,rip:1.2,glint:.7,gc:'1.,.94,.78',haze:[9,9,.05],glow:.12,pre:floats([[623,113,48,64],[530,163,21,27],[744,180,21,29],[1125,152,25,35],[1087,182,12,14]])})});
// Weltenriss: M.r = Felsen aus dem Bild nehmen (Hintergrund in P), M.g = Licht, M.b = Wolken bzw. Stadtlichter; die Felsen schweben als Figuren
const sparks=(n,out)=>`for(int i=0;i<${n};i++){float f=float(i),a=h(vec2(f,3.7)),b=h(vec2(f,8.3)),v=fract(t*(.07+.07*a)+b);${out}
  vec2 z=p-e;float R=1.2+a*1.5;c+=vec3(1.,.74,.34)*(exp(-dot(z,z)/(R*R))+.22*exp(-dot(z,z)/(R*R*12.)))*sin(3.1416*v);}`;
Object.assign(FS,{
riss:`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb;
 vec2 d=(vec2(n(p/95.+vec2(t*.10,t*.05)),n(p/95.+vec2(7.,3.)-vec2(t*.07,t*.09)))-.5)*vec2(18.,11.)*m.b*smoothstep(300.,440.,p.y);
 vec3 c=mix(I3(uv+d/S),texture(P,uv).rgb,m.r);
 float far=smoothstep(196.,212.,min(length(p-vec2(1091.,289.)),length(p-vec2(1454.,292.))));
 c+=twinkle(uv)*far*smoothstep(60.,140.,abs(p.x-1267.))*(1.-m.r);
 float beat=.5+.5*sin(t*1.2),near=exp(-pow((p.x-1267.)/60.,2.));
 c*=1.+m.g*(near*(.10+.22*beat)+(1.-near)*.30*(n(vec2(p.x/46.+t*.10,p.y/46.-t*.32))-.42));
 vec2 q=p-vec2(1267.,294.);
 c+=vec3(1.,.80,.48)*(exp(-abs(q.x)/16.-abs(q.y)/90.)*.34+exp(-length(q)/75.)*.30)*(.25+beat);
 ${sparks(26,'float an=(b-.5)*1.5+(a>.5?1.5708:-1.5708);vec2 e=vec2(1267.,294.)+vec2(cos(an),sin(an))*(20.+v*(130.+130.*a));')}
 o=vec4(c,1);}`,
l_riss:`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb;
 vec3 c=mix(I3(uv),texture(P,uv).rgb,m.r);
 c+=twinkle(uv)*(1.-smoothstep(120.,165.,p.y))*(1.-m.r);
 float beat=.5+.5*sin(t*1.2),cy=smoothstep(.08,.22,c.g-c.r);
 float zap=pow(n(vec2(p.x/75.+3.,t*1.5)),2.)*1.5;
 c*=1.+m.g*mix(.18*beat+.16*(n(vec2(p.x/22.,p.y/30.+t*.8))-.5),.65*zap-.10,cy);
 c+=vec3(1.,.72,.34)*(exp(-length((p-vec2(815.,440.))/vec2(1.,.8))/70.)*.26+exp(-length((p-vec2(868.,330.))/vec2(1.,1.3))/60.)*.16)*beat;
 c*=1.+m.b*.26*(n(vec2(p.x/26.-t*.35,p.y/40.+t*.12))*2.-.95);
 ${sparks(24,'vec2 e=vec2(mix(800.,905.,b)+sin(t*.7+f)*12.+(a-.5)*150.*v,mix(450.,290.,b)-v*(120.+150.*a));')}
 o=vec4(c,1);}`});
// Elbenwald: oben schwebende Inseln (M.r Wasserfall, M.g Wolken), unten Akademie im Wald mit Bach, Laternen und Glühwürmchen
const blossoms=petal.replace('h1>.45','h1>.7');
Object.assign(FS,{
elb:`void main(){float t=T;vec2 p=uv*S;vec3 m=texture(M,uv).rgb;
 vec2 d=(vec2(n(p/95.+vec2(t*.10,t*.05)),n(p/95.+vec2(7.,3.)-vec2(t*.07,t*.09)))-.5)*vec2(16.,9.)*m.g;
 ${floats([[882,228,52,78],[980,405,40,56],[1610,310,235,285]])}
 vec3 c=I3(uv-d/S);
 if(m.r>.01){float a=fract(t*.6),b=fract(t*.6+.5),x=abs(a*2.-1.);vec2 f=vec2(0.,20.);
  vec3 w=mix(I3(uv-(d+f*(a-.5))/S),I3(uv-(d+f*(b-.5))/S),x);w*=1.+.3*(n(vec2(p.x/3.,p.y/26.-t*2.2))-.42);c=mix(c,w,m.r);}
 {float ry=n(vec2((p.x+p.y*.5)/90.,t*.16))*n(vec2((p.x+p.y*.5)/210.+4.,t*.1+3.));c+=vec3(1.,.96,.82)*(ry-.24)*.16*(1.-smoothstep(120.,520.,p.y));}
 ${blossoms}
 o=vec4(c,1);}`,
l_elb:land({sway:2.3,rip:1.2,glint:.6,gc:'.9,1.,.92',haze:[9,5,.04],glow:.34,gs:60,pre:'float bt=length((p-vec2(1262.,436.))/vec2(82.,10.));',
 extra:`c*=1.-.3*exp(-bt*bt);c+=vec3(1.,.72,.34)*m.g*.16*(1.+sin(t*1.1+p.x*.02));
 {float ry=n(vec2((p.x-p.y*1.1)/46.,t*.2))*n(vec2((p.x-p.y*1.1)/130.+4.,t*.12+3.));c+=vec3(1.,.95,.62)*(ry-.2)*.4*exp(-pow((p.x-p.y*1.1-830.)/190.,2.))*(1.-smoothstep(120.,330.,p.y));}
 c+=vec3(1.,.95,.5)*motes(p,118.,4.6)*smoothstep(90.,230.,p.y)*(1.-smoothstep(500.,560.,p.y))*.85;
 ${blossoms.replace('*.85','*.7')}`})});
/* Weißer Hirsch: Filmstreifen 10 × 10 Bilder (0–23 steht, 24–41 senkt den Kopf, 42–61 äst, 62–85 geht). Ein Besuch dauert 62 s, danach 26 s Pause.
   Er tritt rechts vom Steinbogen aus dem Schatten, äst zweimal und geht wieder zurück. */
const HIRSCH=[['geht',0,4.2,1640,1512],['steht',4.2,8.4],['senkt',8.4,9.5],['aest',9.5,19],['hebt',19,20.1],['steht',20.1,24.6],['geht',24.6,27.4,1512,1426],['steht',27.4,30],['senkt',30,31.1],['aest',31.1,41],['hebt',41,42.1],['steht',42.1,48],['zurueck',48,55,1426,1640]];
function hirsch(t){
 const u=t%82;let x=1640,n=0,links=true;
 for(const [was,a,b,x0,x1] of HIRSCH){if(u<a)break;const v=u-a,p=Math.min(1,v/(b-a));if(x1)x=mix(x0,x1,p);if(u>=b){if(was==='zurueck')return null;continue}
  links=was!=='zurueck';n=was==='geht'||was==='zurueck'?62+Math.floor(v*22)%24:was==='steht'?Math.floor(v*10)%24:was==='senkt'?24+17.9*p:was==='aest'?42+Math.floor(v*11)%20:41.9-17.9*p;break}
 n=Math.floor(n);const g=.93+(1640-x)*.0002;
 return{n:'stag',b:[(n%10)*.1,Math.floor(n/10)*132/1430,.1,132/1430,132/137],w:137*g,x:x+(links?-1:1)*12,y:326-62*g,flip:links,alpha:Math.max(0,Math.min(1,(1632-x)/34)),ph:0};
}
// Fliegende und schwimmende Dinge: Lage als Funktion der Zeit
const ATLAS={"elben":{"boat":[0.00438,0.92587,0.13577,0.07203,0.55376],"fly":[0.16058,0.92587,0.07153,0.05455,0.79592]},"risshimmel":{"r0":[0.0,0.0,0.13086,1.0,1.13433],"r1":[0.13477,0.0,0.08984,0.68421,1.13043],"r2":[0.22852,0.0,0.10352,0.71053,1.01887],"r3":[0.33594,0.0,0.09375,0.76316,1.20833],"r4":[0.43359,0.0,0.0957,0.75,1.16327],"r5":[0.5332,0.0,0.10742,0.85526,1.18182],"r6":[0.64453,0.0,0.11719,0.82895,1.05],"r7":[0.76562,0.0,0.08789,0.65789,1.11111],"r8":[0.85742,0.0,0.08984,0.69737,1.15217]},"rissland":{"r0":[0.0,0.0,0.12109,0.38947,1.19355],"r1":[0.125,0.0,0.11328,0.31053,1.01724],"r2":[0.24219,0.0,0.14844,0.49474,1.23684],"r3":[0.39453,0.0,0.09766,0.30526,1.16],"r4":[0.49609,0.0,0.10156,0.34737,1.26923],"r5":[0.60156,0.0,0.10938,0.36316,1.23214],"r6":[0.71484,0.0,0.18359,0.63158,1.2766],"r7":[0.0,0.64211,0.11719,0.35789,1.13333],"r8":[0.12109,0.64211,0.11328,0.34737,1.13793],"r9":[0.23828,0.64211,0.10547,0.31579,1.11111],"r10":[0.34766,0.64211,0.10742,0.28421,0.98182],"r11":[0.45898,0.64211,0.09766,0.27368,1.04],"r12":[0.56055,0.64211,0.10547,0.25789,0.90741],"r13":[0.66992,0.64211,0.09375,0.24211,0.95833]},"meer":{"ray":[0.0,0.0,0.78125,0.45233,0.51],"f3":[0.0,0.4612,0.33203,0.30599,0.81176],"f1":[0.33984,0.4612,0.33203,0.2306,0.61176],"f0":[0.0,0.77605,0.33203,0.22395,0.59412],"f2":[0.33984,0.77605,0.33203,0.21951,0.58235]},"auto":{"c1":[0.0,0.0,0.54688,0.51887,0.39286],"c0":[0.0,0.53774,0.54688,0.46226,0.35]},"strand":{"boat":[0.0,0.0,0.37109,1.0,1.20526],"gull":[0.37891,0.0,0.50781,0.8559,0.75385]},"dschungel":{"parrot":[0.0,0.0,0.58594,1.0,0.90667],"fly":[0.59375,0.0,0.3125,0.43382,0.7375]},"kranich":{"crane":[0.0,0.0,0.58594,1.0,0.68667]},"herbst":{"ballon":[0.0,0.0,0.44922,0.76316,1.51304],"l0":[0.45703,0.0,0.19531,0.25,1.14],"l4":[0.66016,0.0,0.19531,0.24123,1.1],"l2":[0.0,0.77193,0.19531,0.22807,1.04],"l1":[0.20312,0.77193,0.19531,0.21272,0.97],"l3":[0.40625,0.77193,0.19531,0.19737,0.9]},"schlitten":{"sled":[0.0,0.0,0.82031,1.0,0.39048]},"luft":{"ship":[0.0,0.0,0.78125,1.0,0.68]}};
const lap=(t,dur,off=0)=>{const v=t/dur+off;return[v-Math.floor(v),Math.floor(v)]};
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)},mix=(a,b,u)=>a+(b-a)*u,{sin,cos,PI}=Math;
const cross=(t,o)=>{const[u,i]=lap(t,o.dur,o.off),v=u/(o.busy||1);if(v>1)return null;const w=o.dir<0?1-v:v;
 return{n:o.n,w:o.w,x:mix(o.x0??-220,o.x1??1950,w),y:o.y+(rnd(i,o.y)-.5)*(o.vary||0)+sin(t*(o.bf||.8)+o.y)*(o.bob||0),flip:o.dir<0,occ:1,mode:o.mode||0,fog:o.fog,ph:o.y,rot:o.rot||0,v}};
const leaves=(t,n,big)=>Array.from({length:n},(_,i)=>{const[u,c]=lap(t,17+rnd(i,1)*12,rnd(i,2)),q=rnd(i,c+5);
 return{n:'l'+i%5,w:(15+rnd(i,3)*17)*big,x:q*2000-20-u*170+sin(t*(.7+rnd(i,4)*.5)+i)*34,y:-40+u*660,rot:sin(t*.8+i)*1.1+i,sx:.45+.55*Math.abs(cos(t*(.8+rnd(i,6))+i)),ph:i}});
const teal=[.10,.48,.56];
const fishes=(t,list)=>list.map(([n,w,y,dur,off,dir,f])=>cross(t,{n,w,y,dur,off,dir,vary:36,bob:9,bf:.7,mode:1,fog:[...teal,f]}));
const flit=(t,x,y,w,i)=>({n:'fly',w,x:x+sin(t*.43+i)*70+sin(t*1.1+i*2)*22,y:y+cos(t*.57+i*3)*34+sin(t*1.9+i)*8,rot:sin(t*.6+i)*.45,sx:.22+.78*Math.abs(cos(t*5+i)),ph:i});
// Felsen: Mitte x, y und Breite im Bild; jeder schwebt in eigenem Takt um seine gemalte Stelle
const rocks=(t,list)=>list.map(([x,y,w],i)=>({n:'r'+i,w,x:x+sin(t*.31+i*2.1)*3,y:y+sin(t*(.5+.13*(i%4))+i*1.7)*(4+w*.07),rot:sin(t*(.3+.05*(i%3))+i*2.6)*.13}));
const SPR={
l_elb:['elben',t=>[hirsch(t),{n:'boat',w:168,x:1262+sin(t*.21)*5,y:393+sin(t*.8)*1.6,rot:sin(t*.62)*.018,ph:0},flit(t,1180,300,30,1),flit(t,520,330,34,4),flit(t,1610,390,38,7)]],
riss:['risshimmel',t=>rocks(t,[[1298.3,97.9,44.9],[1240.3,70.4,30.9],[1140.7,72.4,35.6],[1263.1,420.6,32.2],[1246.0,457.2,32.9],[1229.3,480.6,36.9],[1313.4,496.7,40.2],[1230.6,521.2,30.2],[1288.0,464.5,30.9]])],
l_riss:['rissland',t=>rocks(t,[[723.8,134.8,41.6],[706.4,188.8,38.9],[764.7,199.2,51.0],[798.9,227.4,33.5],[794.2,267.7,34.9],[805.0,351.2,37.6],[1000.2,157.0,63.1],[928.4,237.5,40.2],[910.3,265.0,38.9],[950.5,197.2,36.2],[950.2,254.2,36.9],[976.0,206.6,33.5],[1037.7,186.8,36.2],[665.4,207.3,32.2]])],
l_neon:['auto',t=>[cross(t,{n:'c0',w:52,y:206,dur:44,off:.5,bob:2,fog:[.72,.55,.75,.42]}),cross(t,{n:'c1',w:78,y:92,dur:33,off:.25,dir:-1,bob:3,fog:[.8,.62,.8,.2]}),cross(t,{n:'c0',w:106,y:158,dur:25,off:.35,bob:4,vary:30})]],
l_qual:['meer',t=>[cross(t,{n:'ray',w:215,y:140,dur:52,off:.3,bob:14,bf:.4,mode:2,vary:30,fog:[...teal,.34]}),...fishes(t,[['f0',44,205,38,.1,1,.3],['f1',38,250,45,.55,-1,.28],['f3',34,110,50,.8,1,.42],['f2',52,345,31,.4,1,.12],['f1',58,415,36,.75,1,.05],['f0',30,82,57,.35,-1,.5],['f3',56,300,41,.05,-1,.14]])]],
qual:['meer',t=>fishes(t,[['f0',46,250,55,.12,1,.36],['f1',36,330,62,.45,-1,.4],['f3',40,160,70,.75,1,.45],['f2',52,430,48,.3,1,.3]])],
l_kir:['kranich',t=>[cross(t,{n:'crane',w:86,y:165,x0:250,x1:1560,dur:46,off:.62,busy:.8,bob:7,mode:3,fog:[.97,.8,.86,.3]}),cross(t,{n:'crane',w:142,y:112,x0:180,x1:1600,dur:34,off:.35,busy:.8,bob:9,mode:3,vary:24})]],
l_lolli:['luft',t=>[cross(t,{n:'ship',w:196,y:104,dur:88,off:.38,bob:7,bf:.5,rot:sin(t*.4)*.025})]],
l_dsch:['dschungel',t=>[cross(t,{n:'parrot',w:118,y:125,x0:190,x1:1290,dur:21,off:.3,busy:.6,bob:9,mode:4,vary:50}),flit(t,350,420,42,1),flit(t,1545,350,46,4),flit(t,860,480,34,7)]],
l_str:['strand',t=>{const b=cross(t,{n:'boat',w:62,y:256,x0:770,x1:1215,dur:150,off:.3,rot:sin(t*.8)*.03,bob:1.2});b.alpha=Math.min(1,b.v*14);return[b,cross(t,{n:'gull',w:52,y:70,dur:41,off:.7,bob:10,mode:5,fog:[.75,.9,1,.2]}),cross(t,{n:'gull',w:92,y:118,dur:29,off:.4,bob:13,mode:5,vary:40})]}],
l_win:['schlitten',t=>{const s=cross(t,{n:'sled',w:176,y:0,dur:36,off:.3,busy:.75,bob:3,fog:[.72,.72,.9,.16]});if(s){s.y+=128-72*sin(PI*s.v);s.rot=-.26*cos(PI*s.v)}return[s]}],
l_herb:['herbst',t=>[{n:'ballon',w:64,x:878+sin(t*.05)*58,y:112+sin(t*.35)*9,rot:sin(t*.4)*.03,occ:1,ph:0},...leaves(t,16,1.15)]],
herb:['herbst',t=>leaves(t,11,.95)]};
const QV=`#version 300 es
in vec2 a;uniform vec4 B;uniform vec4 R;uniform vec2 S;out vec2 q;out vec2 uv;
void main(){q=a;vec2 v=(a-.5)*B.zw;v.x*=R.z*R.w;float c=cos(R.x),s=sin(R.x);v=vec2(v.x*c-v.y*s,v.x*s+v.y*c)+B.xy;uv=v/S;gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0,1);}`;
const QF=`#version 300 es
precision highp float;uniform sampler2D P,A;uniform vec4 U,F;uniform vec4 O;in vec2 q;in vec2 uv;out vec4 o;
void main(){vec2 v=q;float t=O.x,m=O.y;
 if(m==1.)v.y+=sin(t*6.5+O.z-v.x*3.5)*.075*pow(max(0.,1.-v.x),1.4);
 if(m==2.)v.y+=sin(t*1.25-abs(v.x-.55)*1.6)*.17*pow(abs(v.x-.55)*2.,1.7);
 if(m==5.)v.y+=sin(t*2.1+O.z)*.12*pow(abs(v.x-.55)*2.,1.6);
 if(m==3.||m==4.){float b=m==3.?.57:.49,s=mix(.42,1.,.5+.5*sin(t*(m==3.?3.4:6.)+O.z));if(v.y<b)v.y=b-(b-v.y)/s;}
 if(v.x<0.||v.y<0.||v.x>1.||v.y>1.)discard;
 vec4 c=texture(A,U.xy+v*U.zw);c.rgb=mix(c.rgb,F.rgb*c.a,F.a);
 o=c*O.w*(1.-HIDE);}`;
const VS=`#version 300 es
in vec2 a;out vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}`;
// Randfarbe des Planeten und Helligkeit der Schattenseite
const GLOW={mond:[.72,.86,1,.55],neon:[1,.62,.72,.66],eis:[.62,.93,1,.5],glut:[1,.36,.16,.5],kir:[1,.95,.9,.86],lolli:[1,.82,.88,1],dsch:[.55,.92,.78,.45],str:[.5,.85,1,.5],win:[1,.86,.52,.74],herb:[1,.68,.46,.55]};

/* Kürzel der Welten: look.js -> Szenen */
const KEY={mondnacht:'mond',neonstadt:'neon',eisringe:'eis',glut:'glut',unterwasser:'qual',loch:'bh',riss:'riss',kirsch:'kir',zucker:'lolli',dschungel:'dsch',strand:'str',winter:'win',herbst:'herb',elben:'elb'};
const LAND={bh:'bl',mond:'mondl'},SIZE={bl:[2576,859]},NOMASK=['bh','qual'],NOMAP=['elb'];
const DIR='/academy/design/art/shop/bewegt/';
const load=n=>new Promise((r,j)=>{const i=new Image();i.decoding='async';i.onload=()=>r(i);i.onerror=()=>j(Error('Bild fehlt: '+n));i.src=DIR+n.replace(/_/g,'-')+'.webp'});
async function open(world,part,img){
 const s=KEY[world];if(!s)throw Error('Unbekannte Welt');
 const k=part==='land'?LAND[s]||'l_'+s:s,isL=k.startsWith('l_'),map=part!=='land'&&!NOMASK.includes(k)&&!NOMAP.includes(k);
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL2 fehlt');
 const w={canvas:cv,lost:false,draw(){},size(){},close(){cv.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()}};
 try{
 const [mask,tex,atl]=await Promise.all([NOMASK.includes(k)?null:'m_'+k,map?'t_'+k:isL?'p_'+k:null,SPR[k]?'s_'+SPR[k][0]:null].map(n=>n&&load(n)));
 const build=(vs,fs)=>{const pr=gl.createProgram();
  for(const[ty,src]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(ty);gl.shaderSource(h,src);gl.compileShader(h);gl.attachShader(pr,h)}
  gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(k+': '+gl.getProgramInfoLog(pr)+gl.getAttachedShaders(pr).map(h=>gl.getShaderInfoLog(h)).join());return pr};
 const pr=build(VS,HEAD+FS[k]);gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3,-.15,-.15,1.15,-.15,-.15,1.15,1.15,1.15]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 [img,mask,tex,atl].forEach((im,i)=>{if(!im)return;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i===3);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i===2&&map?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)});
 const U=n=>gl.getUniformLocation(pr,n),ut=U('T'),ul=U('LOD'),[sw,sh]=SIZE[k]||[1728,576];
 ['I','M','P'].forEach((n,i)=>gl.uniform1i(U(n),i));gl.uniform2f(U('S'),sw,sh);
 gl.uniform4fv(U('C'),k==='kir'?[1278,263,220,220]:[1285,256,262,238]);gl.uniform4fv(U('G'),GLOW[k]||[0,0,0,1]);
 const scene=t=>{gl.uniform1f(ut,t);gl.drawArrays(gl.TRIANGLES,0,3)};let paint=scene;
 if(atl){const qp=build(QV,QF.replace('HIDE',isL?'texture(P,uv).r*step(.5,H)':'0.').replace('uniform vec4 O;','uniform vec4 O;uniform float H;')),V=n=>gl.getUniformLocation(qp,n),u={};
  for(const n of'BRUFOH')u[n]=V(n);const [an,list]=SPR[k],box=ATLAS[an];
  gl.useProgram(qp);gl.uniform1i(V('P'),2);gl.uniform1i(V('A'),3);gl.uniform2f(V('S'),sw,sh);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(pr);
  paint=t=>{gl.useProgram(pr);scene(t);gl.useProgram(qp);gl.enable(gl.BLEND);
   for(const q of list(t)){if(!q)continue;const b=q.b||box[q.n],f=q.fog||[0,0,0,0];
    gl.uniform4f(u.B,q.x,q.y,q.w,q.w*b[4]);gl.uniform4f(u.R,q.flip?-(q.rot||0):q.rot||0,0,q.sx??1,q.flip?-1:1);gl.uniform4f(u.U,b[0],b[1],b[2],b[3]);gl.uniform4f(u.F,...f);
    gl.uniform4f(u.O,t,q.mode||0,q.ph||0,q.alpha??1);gl.uniform1f(u.H,q.occ?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,3,4)}
   gl.disable(gl.BLEND)}}
 w.draw=t=>{if(!w.lost)paint(t)};
 w.size=x=>{x=Math.max(1,Math.min(1728,Math.round(x)));if(cv.width===x&&cv.height===Math.round(x/3))return;cv.width=x;cv.height=Math.round(x/3);gl.viewport(0,0,cv.width,cv.height);gl.useProgram(pr);gl.uniform1f(ul,Math.max(0,Math.log2(1728/x)))};
 cv.addEventListener('webglcontextlost',()=>{w.lost=true});
 return w;
 }catch(e){w.close();throw e}
}
return{open};
})();
