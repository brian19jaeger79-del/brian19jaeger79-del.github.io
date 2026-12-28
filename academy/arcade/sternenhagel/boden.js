/* Sternenhagel – Pixel-Untergrund mit echter Tiefe (WebGL): Höhenkarte in Stufen je Welt, einmal berechnet (Licht, Schlagschatten, Glut),
   danach je Bild perspektivisch abgetastet, ein Bildpunkt = ein Spielpixel, gerasterte Farbstufen: Felsstufen und Hochhäuser kippen beim Vorbeiflug zur Seite, Explosionen beleuchten den Boden.
   Alles bleibt auf der Grafikkarte: Auch das fertige Bild (Boden + Spielpixel + weiches Licht) setzt diese Datei zusammen, nichts wird zurückgelesen.
   BODEN.open(cv) legt die sichtbare Leinwand über #cv, draw(welt, breite, höhe, weg, zeit, lichter, x) malt den Boden (false: game.js malt den einfachen Himmel),
   show(buf, V, sx, sy, glows, rand) zeigt das Bild. dunkel/blitz (0..1) dämpfen und erhellen die Landschaft, wellen = Druckwellen aus effekte.js.
   Alle Welten werden schon im Startfenster vorbereitet, damit es beim Sektorwechsel nicht hakt. */
window.BODEN = (function () {
  "use strict";
  var cv = document.createElement("canvas"), gl = null, dead = false, quad, tex = null, run = {}, maps = [], land = null, par = null, hid = null, was = "", wt = 0, TW = 512, TH = 1024;
  try { gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }); } catch (e) {}
  if (gl) { var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || hp.precision < 20 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) gl = null; }
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); dead = true; });
  if (gl) { PX.soft = true; par = gl.getExtension("KHR_parallel_shader_compile"); }

  var NOISE = `precision highp float;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hs2(vec2 p){return vec2(hs(p),hs(p+57.3));}
float vn(vec2 p,float per){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float a=mod(i.y,per),b=mod(i.y+1.,per);return mix(mix(hs(vec2(i.x,a)),hs(vec2(i.x+1.,a)),f.x),mix(hs(vec2(i.x,b)),hs(vec2(i.x+1.,b)),f.x),f.y);}
`;
  /* Höhe jeder Welt: h = Höhe 0..1, m = Material 0..1, e = Glut 0..1; p in Spielpixeln, senkrecht nahtlos auf 1024 */
  var HIGH = NOISE + `#define fb(p,c,o) fbm((p)/c,1024./c,o)
float fbm(vec2 p,float per,int o){float s=0.,a=.5,n=0.;for(int i=0;i<7;i++){if(i>=o)break;s+=a*vn(p+float(i)*17.,per);n+=a;p*=2.;per*=2.;a*=.5;}return s/n;}
vec3 cell(vec2 p,float c){vec2 g=p/c,b=floor(g);float per=1024./c,d1=9.,d2=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=b+vec2(x,y),w=vec2(q.x,mod(q.y,per));vec2 o=q+.15+.7*hs2(w)-g;float d=dot(o,o);if(d<d1){d2=d1;d1=d;id=hs(w+3.7);}else if(d<d2)d2=d;}return vec3((sqrt(d2)-sqrt(d1))*c,id,sqrt(d1)*c);}
float crater(vec2 p,float c,float s){vec2 g=p/c,b=floor(g);float per=1024./c,h=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=b+vec2(x,y),w=vec2(q.x,mod(q.y,per))+s;float k=hs(w+9.);if(k<.45)continue;float r=.16+.26*hs(w+4.),d=length(q+.3+.4*hs2(w)-g)/r;if(d<1.7)h+=r*(d<1.?mix(-.75,.55,smoothstep(.35,1.,d)):.55*(1.-smoothstep(1.,1.7,d)));}return h;}
float st(float h,float n){return floor(clamp(h,0.,.999)*n)/(n-1.);}
/* Seitenbäche laufen über die Hochflächen, an jeder Stufe wird daraus ein Wasser- oder Lavafall; lq = 1 Hauptfluss, 2 Bach. FELD = Linie des Flusses, TAL = wohin es bergab geht */
float lq=0.;
#if W==1
#define BR .0125
#else
#define BR .0095
#endif
float SB(vec2 p){return fb(p+vec2(170.,90.),256.,3)-.5;}
bool bach(vec2 p){float w=smoothstep(.45,.54,fb(p+vec2(31.,400.),256.,2));return w>.3&&abs(SB(p))<BR*w;}
#if W==0
float FELD(vec2 p){return fb(p+vec2(40.,0.),256.,3);}float TAL(vec2 p){return abs(FELD(p)-.5);}
#elif W==1
float FELD(vec2 p){return fb(p,256.,4);}float TAL(vec2 p){return FELD(p);}
#elif W==2
float FELD(vec2 p){return fb(p,128.,4);}float TAL(vec2 p){return abs(FELD(p)-.5);}
#else
float FELD(vec2 p){return fb(p,128.,2);}float TAL(vec2 p){return 0.;}
#endif
vec3 H(vec2 p){float h,m=0.,e=0.;
#if W==0
 float c=abs(fb(p+vec2(40.,0.),256.,3)-.5),k=smoothstep(.02,.13,c),n=fb(p,128.,3);
 h=st(k*(.18+1.05*n)-.08,6.);float cr=crater(p,128.,0.);if(cr<-.03)h=max(0.,h-.2);else if(cr>.045&&c>.05)h=min(1.,h+.1);float c2=crater(p,64.,31.);if(c2<-.05&&h>.1)h-=.08;
 e=step(c,.012);m=n;lq=e;if(h>.12&&c>.03&&bach(p)){lq=2.;e=1.;h-=.035;}
#elif W==1
 float n=fb(p,256.,4);vec3 t=cell(p,16.);
 if(n<.5){h=0.;lq=1.;e=clamp((n-.36)/.14,0.,1.);m=n<.42?0.:n<.465?.12:.25;}else{h=.1+st((n-.5)*3.4,5.)*.62;m=n<.525?.4:.7+.25*st((n-.5)*3.4,5.);if(n>.55&&t.y>.42){float d=t.z/7.5;if(d<1.){h+=(d<.45?.2:d<.8?.15:.08);m=.6;}}if(bach(p)){lq=2.;m=.12;e=.45;h=.07+st((n-.5)*3.4,5.)*.62;}}
#elif W==2
 float v=fb(p,128.,4),x=abs(v-.5),n=fb(p+11.,64.,3),c=cell(p,32.).x;
 h=x<.036?0.:x<.052?.08:st(.12+smoothstep(.05,.2,x)*.45+n*.62-.2,7.)+.1;e=x<.036?1.:0.;if(x>.052&&x<.085&&c<1.1){h-=.08;e=.55;}m=n;lq=step(.9,e);if(x>.056&&bach(p+vec2(0.,512.))){lq=2.;e=1.;h-=.035;}
#elif W==3
 vec2 w=p+10.*(vec2(vn(p/32.,32.),vn(p/32.+5.,32.))-.5);vec3 a=cell(w,64.),b=cell(w+31.,32.);float d=a.x,n=fb(p+50.,64.,3);
 if(d>5.){h=.14+floor(a.y*4.)*.13;m=.6+a.y*.3;if(a.y>.5&&d>14.&&n>.42)h+=.13;if(a.y>.62&&d>20.&&n>.52)h+=.14;if(b.x<1.1&&a.y>.3)h-=.05;}else{h=0.;m=0.;lq=1.;if(b.y<.3&&b.x>3.){h=.07;m=.75;lq=0.;}}
#else
 vec2 g=p/64.,b=floor(g),q=fract(g)*64.;b.y=mod(b.y,16.);float id=hs(b+2.);vec2 s=vec2(32.);if(id>.72)s=vec2(64.);else if(id>.5)s=vec2(64.,32.);else if(id>.3)s=vec2(32.,64.);
 vec2 u=floor(q/s),z=mod(q,s),o=vec2(7.);vec2 lo=vec2(u.x<.5?7.:3.,u.y<.5?7.:3.),hi=s-vec2((u.x+1.)*s.x>63.?7.:3.,(u.y+1.)*s.y>63.?7.:3.);vec2 i=min(z-lo,hi-z);float e2=min(i.x,i.y),n=hs(b*7.+u+1.);
 float in1=step(0.,e2);h=in1*(.2+.8*n*n);float set=step(5.,e2)*step(.35,n);h+=in1*set*.1;vec2 c=(lo+hi)*.5-z;if(n>.62)h+=step(length(c),4.)*.13;if(n<.35){h+=in1*step(4.,e2)*step(.5,hs(floor(z/6.)+b))*.05;}
 m=in1<.5?0.:.3+.7*hs(b*3.+u); e=in1*(1.-step(1.6,abs(e2-1.6)))*step(.45,hs(b+u*5.+8.));if(n>.62&&length(c)<2.)e=1.; if(in1<.5)e=0.;
#endif
 return clamp(vec3(h,m,e),0.,1.);}
uniform vec2 S;void main(){vec2 p=gl_FragCoord.xy/S*vec2(512.,1024.);vec3 a=H(p);float v=a.x*255.,w=0.;
 if(lq>.5){vec2 X=vec2(3.,0.),g=lq>1.5?vec2(SB(p+X)-SB(p-X),SB(p+X.yx)-SB(p-X.yx)):vec2(FELD(p+X)-FELD(p-X),FELD(p+X.yx)-FELD(p-X.yx));g=vec2(-g.y,g.x);if(lq>1.5&&dot(g,vec2(TAL(p+X)-TAL(p-X),TAL(p+X.yx)-TAL(p-X.yx)))>0.)g=-g;w=atan(g.y,g.x+1e-6)/6.28318+.5;}
 /* Grünkanal = Fließrichtung */gl_FragColor=vec4(floor(v+.001)/255.,w,a.y,a.z);}`;
  /* Einfärben und beleuchten: Licht von links oben, Schlagschatten, Umgebungsverdeckung */
  var LIT = `precision highp float;uniform sampler2D T;uniform vec2 S;uniform float HM,PART;
float h(vec2 p){vec4 a=texture2D(T,p/vec2(512.,1024.));return a.r*HM;}
void main(){vec2 p=gl_FragCoord.xy/S*vec2(512.,1024.);vec4 a=texture2D(T,gl_FragCoord.xy/S);float z=h(p),m=a.b,e=a.a,q=z/HM;
 vec3 n=normalize(vec3(h(p-vec2(1.,0.))-h(p+vec2(1.,0.)),h(p-vec2(0.,1.))-h(p+vec2(0.,1.)),3.2));float sp=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453),s2=fract(sin(dot(floor(p/2.),vec2(39.34,11.135)))*24634.63);
 float gloss=0.;vec3 c;float st=1.-n.z;
#if W==0
 c=q<.1?vec3(.13,.07,.27):q<.3?vec3(.24,.12,.40):q<.5?vec3(.36,.18,.50):q<.7?vec3(.43,.22,.54):q<.9?vec3(.52,.29,.57):vec3(.62,.38,.60);c*=s2>.93?.8:sp>.965?1.3:1.;c=mix(c,vec3(.75,.14,.55),e);
#elif W==1
 if(m<.3){c=m<.05?vec3(.02,.12,.22):m<.2?vec3(.03,.22,.32):vec3(.07,.40,.44);gloss=1.;}else if(m<.5)c=vec3(.68,.58,.36)*(sp>.9?.85:1.);else if(m<.65)c=mix(vec3(.05,.24,.10),vec3(.24,.52,.16),clamp(n.x*-.9-n.y*.9+.45,0.,1.));else{c=q<.35?vec3(.13,.34,.15):q<.5?vec3(.20,.40,.17):q<.7?vec3(.33,.38,.24):vec3(.46,.42,.33);c*=s2>.86?.78:sp>.94?1.25:1.;}
#elif W==2
 c=q<.25?vec3(.10,.05,.08):q<.42?vec3(.15,.075,.10):q<.6?vec3(.20,.10,.12):q<.78?vec3(.26,.14,.14):vec3(.34,.20,.17);c*=s2>.9?.72:sp>.955?1.35:1.;c=mix(c,vec3(1.,.38,.05),step(.4,e));
#elif W==3
 if(m<.3){c=vec3(.02,.10,.24);gloss=1.;}else{c=q<.2?vec3(.16,.36,.58):q<.36?vec3(.26,.50,.70):q<.55?vec3(.42,.66,.82):q<.72?vec3(.60,.80,.92):vec3(.84,.94,1.);c*=s2>.93?.86:sp>.97?1.18:1.;gloss=.25;}
#else
 if(m<.1){c=vec3(.10,.09,.16);vec2 s=mod(p+7.,64.)-7.;float mid=min(abs(s.x),abs(s.y));if(mid<.5&&fract((abs(s.x)<abs(s.y)?p.y:p.x)/8.)<.5)c=vec3(.42,.38,.30);}else{c=mix(vec3(.17,.16,.30),vec3(.34,.26,.42),m);c=mix(c,vec3(.20,.30,.42),step(.72,m));}
#endif
 vec2 L=vec2(-.62,-.78);float sh=1.;for(int i=1;i<44;i++){float d=float(i)*1.6;sh=min(sh,1.-step(1.2,h(p+L*d)-z-d*.62));}
 float ao=0.;for(int i=0;i<12;i++){float t=float(i)*.5236,r=mod(float(i),2.)<.5?4.:11.;ao+=clamp((h(p+vec2(cos(t),sin(t))*r)-z)/r,0.,1.);}ao=1.-.75*ao/12.*1.6;
 float df=max(0.,dot(n,normalize(vec3(-.62,-.78,.80))));vec3 amb=vec3(.34,.36,.50),sun=vec3(1.18,1.06,.92);
#if W==4
 amb=vec3(.42,.40,.62);sun=vec3(.62,.62,.86);
#elif W==2
 amb=vec3(.40,.30,.32);sun=vec3(1.15,.92,.80);
#endif
 vec3 o=c*(amb*clamp(ao,.2,1.)+sun*df*sh*mix(1.,clamp(ao,.3,1.),.5));
 if(PART<.5)gl_FragColor=vec4(sqrt(clamp(o*.62,0.,1.)),q);else{
#if W==0 || W==2
 if(e>.9){float w=(a.g-.5)*6.28318;n.xy=vec2(cos(w),sin(w));}
#elif W==1 || W==3
 if(m<.3){float w=(a.g-.5)*6.28318;n.xy=vec2(cos(w),sin(w));}
#endif
 gl_FragColor=vec4(n.xy*.5+.5,e,gloss*(.4+.6*sh));}}`;
  /* Bild je Einzelbild: Strahl von der Kamera durch die Höhenkarte */
  var VIEW = NOISE + `uniform sampler2D A,B;uniform vec2 R;uniform float HM,sc,t,K;uniform vec4 L[8];uniform vec3 LC[8];
vec2 uv(vec2 q){return vec2(q.x/512.+.0625,(q.y-sc)/1024.);}
float hh(vec2 q){return texture2D(A,uv(q)).a*HM;}
float fog(vec2 p){float s=0.;s=vn(p/64.,16.)*.55+vn(p/32.+7.,32.)*.3+vn(p/16.+3.,64.)*.15;return s;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float bay(vec2 a){return b2(a*.5)*.25+b2(a);}
/* gerasterte Helligkeitsstufen, Farbton bleibt; danach die 4096 Farben der alten Heimcomputer */
vec3 pix(vec3 c,vec2 p,float n){float l=max(max(c.r,c.g),c.b),b=bay(mod(p,4.))-.47;float k=floor(l*n+.5+b*.5)/n;c*=k/max(l,.001);return floor(clamp(c,0.,1.)*15.+.5)/15.;}
/* Muster, das mit der Strömung d wandert: zwei versetzte Lagen, die sich beim Zurückspringen ablösen */
float strom(vec2 w,vec2 d,float v,float g){float a=fract(t*v),b=fract(t*v+.5);return mix(vn((w-d*a*16.)/g+3.,1e4),vn((w-d*b*16.)/g+61.,1e4),abs(a*2.-1.));}
/* Blasen: wachsen, platzen als Ring; x = Körper mit Licht, y = Ring */
vec2 blase(vec2 w,float g,float s){vec2 i=floor(w/g);float k=hs(i+s);if(k<.62)return vec2(0.);float ph=fract(t*(.22+.3*hs(i+s+5.))+k*7.),n=floor(t*(.22+.3*hs(i+s+5.))+k*7.);vec2 m=(i+.3+.4*hs2(i+s+n))*g;vec2 o=w-m;float r=length(o);if(ph<.7){float R0=ph/.7*g*.27;return vec2(r<R0?.45+.55*step(length(o+R0*.35),R0*.5):0.,r>=R0&&r<R0+1.?-.5:0.);}float R1=g*(.27+(ph-.7)*.6);return vec2(0.,(1.-ph)/.3*step(abs(r-R1),.6));}
void main(){vec2 P=floor(gl_FragCoord.xy/R.x)+.5;P.y=R.y-P.y;
 vec2 C=vec2(FW*.5,R.y*1.02);float Z=330.;vec2 D=C-P;float z=HM;
 for(int i=0;i<42;i++){z=HM*(1.-float(i)/41.);vec2 q=P+D*z/Z;if(hh(q)>=z)break;}
 float lo=z,hi=min(HM,z+HM/41.);for(int i=0;i<5;i++){float m=(lo+hi)*.5;if(hh(P+D*m/Z)>=m)lo=m;else hi=m;}z=lo;
 vec2 q=P+D*z/Z,u=uv(q);vec4 a=texture2D(A,u),g=texture2D(B,u);vec3 c=a.rgb*a.rgb/.62;vec3 n=vec3(g.xy*2.-1.,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));vec2 fd=n.xy;bool li=K<.5||K>1.5&&K<2.5?g.b>.9:K<3.5&&g.a>.3;if(li)n=vec3(0.,0.,1.);vec2 w=vec2(q.x,q.y-sc);float e=g.b;
 vec3 add=vec3(0.);
 if(K<3.5){float tx=0.;vec2 to=q;for(int i=0;i<4;i++){vec2 o=i==0?vec2(0.,-1.6):i==1?vec2(1.6,0.):i==2?vec2(-1.6,0.):vec2(0.,1.6);float v=hh(q+o);if(v>tx){tx=v;to=q+o;}}
  if(tx-z>1.6){vec3 tc=texture2D(A,uv(to)).rgb;tc=tc*tc/.62;vec2 cw=floor(to-vec2(0.,sc));bool sx=abs(to.x-q.x)>abs(to.y-q.y);float al=sx?cw.y:cw.x;float k=hs(vec2(floor(al/2.),7.)),dz=tx-z;c=tc*(sx?.42:.56)*(k>.6?.72:1.)*(dz<2.2?1.7:1.)*(mod(floor(z/3.)+floor(k*3.),3.)<1.?.8:1.);e=0.;n=vec3(0.,.7,.7);g=vec4(.5,.8,0.,0.);li=false;
   vec4 tb=texture2D(B,uv(to));if(K<.5||K>1.5&&K<2.5?tb.b>.9:K<1.5&&tb.a>.3){float f=vn(vec2(al/1.4,z/7.+t*5.)+vec2(0.,al*3.),1e4)*.65+vn(vec2(al/2.6,z/3.+t*8.),1e4)*.35;float s=step(.48,f)*.6+step(.64,f)*.4,fuss=step(z-hh(q-(to-q)*2.5),2.6)*step(.45,hs(floor(vec2(al,z))+floor(t*9.)));
    if(K<.5){c=vec3(.30,.05,.26);add+=mix(vec3(.45,.07,.34),vec3(1.,.42,.86),s)*.62+fuss*.3;}else if(K<1.5){c=mix(vec3(.10,.34,.42),vec3(.62,.86,.88),s);c=mix(c,vec3(.9,1.,1.),fuss*.8);}else{c=vec3(.2,.05,.02);add+=mix(vec3(.62,.13,.015),vec3(1.,.62,.14),s)*.8+fuss*vec3(.3,.2,.05);}}}}
 if(K>3.5){float hx=hh(q+vec2(1.2,0.))-hh(q-vec2(1.2,0.)),hy=hh(q+vec2(0.,1.2))-hh(q-vec2(0.,1.2)),top=max(max(hh(q+vec2(1.2,0.)),hh(q-vec2(1.2,0.))),max(hh(q+vec2(0.,1.2)),hh(q-vec2(0.,1.2))));
  if(top-z>2.2){bool sx=abs(hx)>abs(hy);float al=sx?w.y:w.x;e=0.;vec2 cell=vec2(floor(al/4.),floor(z/5.));vec2 f=vec2(fract(al/4.),fract(z/5.));vec2 bl=floor(w/32.);float k=hs(cell+bl*13.);float on=step(.52,k)*step(.3,f.x)*step(f.x,.85)*step(.3,f.y)*step(f.y,.85);
   c=(sx?vec3(.055,.05,.11):vec3(.08,.07,.15))*(.5+z/HM);add+=on*mix(vec3(1.,.70,.32),vec3(.35,.75,1.),step(.86,k))*(sx?.34:.5);float nb=hs(bl+4.);if(nb>.6&&abs(z-floor(hs(bl)*6.+3.)*4.)<.9)add+=mix(vec3(1.,.12,.55),vec3(.1,.9,.95),step(.8,nb))*.9;}
  else if(z<1.){vec2 st=mod(w+7.,64.)-7.;float ln,al;if(abs(st.x)<7.){ln=st.x;al=w.y;}else{ln=st.y;al=w.x;}float dr=ln>0.?1.:-1.,la=floor((abs(st.x)<7.?w.x:w.y)/64.+.2);float ph=fract(al/26.+dr*t*(.55+.4*hs(vec2(la,dr)))+hs(vec2(la,dr*3.)));float on=step(abs(abs(ln)-3.2),1.)*step(ph,.13);add+=on*(dr>0.?vec3(1.,.15,.12):vec3(1.,.85,.55))*.9;add+=vec3(.16,.05,.20)*(1.-smoothstep(0.,7.,abs(ln)));}
  vec3 nc=hs(floor(w/32.)+6.)>.5?vec3(1.,.12,.6):vec3(.08,.85,.95);add+=e*nc*.36;c=mix(c,vec3(.10,.05,.18),(1.-z/HM)*.45);}
 else if(K>1.5&&K<2.5){float pu=.72+.28*sin(t*1.3+vn(w/24.,1024./24.)*9.);vec2 fw=floor(w);if(li){float f=strom(fw,fd,.16,9.)*.62+strom(fw+40.,fd,.24,3.6)*.38,kr=smoothstep(.50,.60,f);vec2 bl=blase(fw,13.,2.);c=vec3(.16,.035,.02);add+=mix(mix(vec3(.74,.17,.015),vec3(1.,.50,.08),smoothstep(.50,.30,f)),vec3(.20,.035,.01),kr)*(.52+.14*pu);add+=vec3(.55,.34,.08)*bl.x+vec3(.7,.45,.12)*max(0.,bl.y);add*=1.+min(0.,bl.y);}else add+=e*pu*vec3(.42,.06,.008);float gl2=texture2D(B,uv(q+vec2(5.,0.))).b+texture2D(B,uv(q-vec2(5.,0.))).b+texture2D(B,uv(q+vec2(0.,5.))).b+texture2D(B,uv(q-vec2(0.,5.))).b+texture2D(B,uv(q+vec2(9.))).b+texture2D(B,uv(q-vec2(9.))).b;add+=gl2*vec3(.085,.014,.004)*pu*(1.-e);}
 else if(K<.5){if(li){vec2 fw=floor(w);float f=strom(fw,fd,.22,7.)*.6+strom(fw+40.,fd,.32,3.)*.4;vec2 bl=blase(fw,17.,4.);c*=.55;add+=mix(vec3(.24,.03,.20),vec3(.80,.17,.60),smoothstep(.62,.34,f))*.72+vec3(.55,.30,.5)*step(f,.27)+vec3(.45,.2,.4)*(bl.x+max(0.,bl.y));}float f=fog(w+vec2(t*5.,t*2.));c=mix(c,vec3(.34,.20,.52),clamp((1.-z/HM*2.1),0.,1.)*floor(smoothstep(.35,.75,f)*3.+.5)/3.*.5);}
 if(li&&K>.5&&K<1.5){vec2 fw=floor(w);bool ba=abs(e-.45)<.004;float f=strom(fw,fd,ba?.5:.13,5.)*.55+strom(fw+30.,fd,ba?.7:.19,2.4)*.45,r3=vn(w/46.,1e4),li2=step(.45,g.a);c*=.82+.42*f;add+=(step(.66,f)*(.10+.5*r3*r3)+step(.76,f)*.25)*vec3(.34,.58,.62)*(ba?1.5:1.)*(.4+.6*li2);
  if(!ba){float s0=vn(w/15.,1e4),b0=fract(e*2.6-t*.16+s0*.8);add+=vec3(.34,.50,.48)*(step(.90,b0)*smoothstep(.45,.9,e)*step(.36,vn(fw/4.+t*.4,1e4))+step(.955,e)*step(.3,vn(fw/3.-t*.7,1e4)))*(.35+.65*li2);vec2 rg=blase(fw,29.,9.);add+=vec3(.22,.34,.36)*max(0.,rg.y);}}
 else if(li&&K>2.5){float r1=vn(floor(w)/vec2(7.,2.2)+vec2(t*.7,t*.4),1e4),r2=vn(floor(w)/vec2(5.,1.7)-vec2(t*.5,-t*.6),1e4),r3=vn(w/46.,1e4);float sp=step(.70,r1*.55+r2*.55);add+=sp*vec3(.30,.55,.60)*(.08+.7*r3*r3);c*=.85+.3*r1;}
 else if(g.a>.05&&K>2.5&&K<3.5)add+=step(.985,hs(floor(w)))*vec3(.8,.95,1.)*max(0.,sin(t*3.+hs(floor(w)+4.)*40.))*.6;
 for(int i=0;i<8;i++){vec4 l=L[i];if(l.w<=0.)continue;vec3 d=vec3(l.xy-q,34.-z*.4);float r=length(d);float at=l.w/(1.+r*r/(l.z*l.z));add+=LC[i]*at*(c*2.6+.10)*(.35+.9*max(0.,dot(n,d/r)));}
 c+=add;
 if(K>.5&&K<1.5){vec2 q2=P+D*105./Z,w2=vec2(q2.x,q2.y-sc)+vec2(t*7.,0.);vec2 ws=w+vec2(t*7.,0.)-vec2(30.,38.);c*=1.-.42*step(.58,fog(ws));float f=fog(w2),k=floor(smoothstep(.55,.72,f)*3.+.5)/3.;float sd=clamp((f-fog(w2-vec2(5.,6.)))*3.+.62,.25,1.);c=mix(c,mix(vec3(.10,.22,.25),vec3(.52,.70,.68),sd),k*.62);}
 if(K>2.5&&K<3.5){vec2 q2=P+D*90./Z,w2=vec2(q2.x,q2.y-sc)*vec2(.6,1.4)+vec2(t*26.,t*9.);c=mix(c,vec3(.60,.76,.90),floor(smoothstep(.5,.85,fog(w2))*4.+.5)/4.*.32);}
 c*=mix(.62,1.,clamp(z/HM*1.6+.25,0.,1.));float y=P.y/R.y;c*=.80+.20*smoothstep(0.,.5,y);
 c=sqrt(clamp(c*DIM,0.,1.));gl_FragColor=vec4(pix(c,P-vec2(0.,sc),14.),1.);}`;
  /* Schwarzes Loch: gekippte Scheibe, Lichtring, verbogener Sternenhimmel */
  var HOLE = NOISE + `uniform vec2 R;uniform float sc,t;uniform vec4 L[8];
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float bay(vec2 a){return b2(a*.5)*.25+b2(a);}
/* gerasterte Helligkeitsstufen, Farbton bleibt; danach die 4096 Farben der alten Heimcomputer */
vec3 pix(vec3 c,vec2 p,float n){float l=max(max(c.r,c.g),c.b),b=bay(mod(p,4.))-.47;float k=floor(l*n+.5+b*.5)/n;c*=k/max(l,.001);return floor(clamp(c,0.,1.)*15.+.5)/15.;}
vec3 heat(float r,float d){float k=clamp(1.-(r-34.)/92.,0.,1.);return mix(vec3(.35,.05,.10),mix(vec3(1.,.36,.08),vec3(1.,.86,.62),k*k),k)*d;}
float disk(float r,float a){float w=a+130./r*1.6-t*46./pow(r,1.12);float T=w/6.28318;float v=vn(vec2(r/3.2,T*18.),18.)*.55+vn(vec2(r/7.,T*40.),40.)*.45;return smoothstep(33.,40.,r)*(1.-smoothstep(80.,128.,r))*(.25+1.1*v*v+.35*v);}
vec3 star(vec2 p,float c,float th){vec2 i=floor(p/c),f=p-(i+.2+.6*vec2(hs(i),hs(i+8.)))*c;float k=hs(i+3.);return k>th?mix(vec3(.6,.7,1.),vec3(1.,.8,.6),hs(i+5.))*smoothstep(1.1,.2,length(f))*(k-th)/(1.-th):vec3(0.);}
void main(){vec2 P=floor(gl_FragCoord.xy/R.x)+.5;P.y=R.y-P.y;vec2 o=P-vec2(FW*.5,R.y*.31);float ca=.966,sa=.259;vec2 p=vec2(o.x*ca+o.y*sa,-o.x*sa+o.y*ca)*1.;float r=length(p);
 vec2 b=o*(1.-900./max(r*r,300.));vec2 w=vec2(b.x,b.y-sc*.35);vec3 c=star(w,17.,.55)+star(w*1.+90.-vec2(0.,sc*.3),41.,.5)*1.3;float nb=vn(w/70.,1e4)*.6+vn(w/29.,1e4)*.3+vn(w/12.,1e4)*.1;c+=mix(vec3(.02,.01,.04),vec3(.24,.07,.13),smoothstep(.45,1.,nb)*.7);
 c*=smoothstep(26.,30.,r);
 float ar=30.+abs(r-31.)*3.4,aa=atan(p.y,p.x);if(r>30.)c+=heat(ar,disk(ar,aa))*.55*smoothstep(60.,34.,r);
 c+=vec3(1.,.72,.42)*(exp(-pow((r-30.),2.)*.35)*.9+exp(-max(0.,r-30.)*.09)*.13*step(28.,r));
 vec2 d=vec2(p.x,p.y/.27);float dr=length(d),dop=1.-.55*p.x/max(dr,1.);if(p.y>0.||r>29.){float k=disk(dr,atan(d.y,d.x));vec3 h=heat(dr,k)*dop;c=c*(1.-clamp(k*.8,0.,.85)*step(33.,dr))+h*.95;}
 for(int i=0;i<8;i++)if(L[i].w>0.)c+=vec3(1.,.45,.15)*L[i].w*.10/(1.+dot(L[i].xy-P,L[i].xy-P)/(L[i].z*L[i].z));
 c=sqrt(clamp(c*.62*min(dimm,1.5),0.,1.));gl_FragColor=vec4(pix(c,P,11.),1.);}`;
  var HMAX = [62, 46, 50, 44, 92], DIM = [.45, .60, .74, .46, .66];

  /* Zusammensetzen: gl = Glühen heller Pixel (Drittel-Auflösung), lx = Lichtflecke, dazu der letzte Durchgang in Bildschirmgröße */
  var MIX = `precision highp float;uniform sampler2D G,B;uniform vec2 S;uniform vec4 Q;
void main(){vec2 p=gl_FragCoord.xy;vec4 b=texture2D(B,p/S);vec3 g=p.x>Q.x&&p.x<Q.x+Q.y?texture2D(G,vec2((p.x-Q.x)/Q.y,1.-p.y/S.y)).rgb*Q.z:vec3(0.);gl_FragColor=vec4(g*(1.-b.a)+b.rgb,1.);}`,
    BLOOM = `precision highp float;uniform sampler2D N;uniform vec2 S;void main(){vec2 p=(gl_FragCoord.xy-.5)*3.+.5;vec3 c=vec3(0.);for(int y=0;y<3;y++)for(int x=0;x<3;x++)c+=texture2D(N,(p+vec2(x,y))/S).rgb;c/=9.;gl_FragColor=vec4(c*c*c,1.);}`,
    LAST = `precision highp float;uniform sampler2D N,L,M;uniform vec2 S;uniform vec3 Z;uniform vec2 O,MS;uniform vec4 W[4];uniform float E;void main(){vec2 f=vec2(gl_FragCoord.x,Z.y-gl_FragCoord.y)/Z.z;float li=0.;
/* Druckwellen verschieben ganze Spielpixel, das Raster bleibt also erhalten */
vec2 q=floor(f)+.5,o=vec2(0.);if(q.x>E&&q.x<S.x-E)for(int i=0;i<4;i++){if(W[i].w<=0.)continue;vec2 d=q-W[i].xy;float r=length(d),b=1.-abs(r-W[i].z)/(9.+W[i].z*.13);if(b>0.){o-=d/max(r,1.)*b*W[i].w;li+=b*b*W[i].w;}}
o=floor(o+.5);if(o.x!=0.||o.y!=0.){f+=o;f.x=clamp(f.x,E+.5,S.x-E-.5);}vec2 p=(f-O)/S;vec3 c=texture2D(N,p).rgb;gl_FragColor=vec4(c+(c*.09+vec3(.012,.018,.03))*li+texture2D(M,f/3./MS).rgb*.6+texture2D(L,vec2(p.x,1.-p.y)).rgb,1.);}`,
    SPOTV = `attribute vec2 a;attribute vec4 q,c;uniform vec2 S;varying vec2 u;varying vec4 k;void main(){u=a;k=c;vec2 p=q.xy+a*q.z;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);}`,
    SPOT = `precision mediump float;varying vec2 u;varying vec4 k;void main(){float d=length(u);float v=d<.25?mix(1.,.5,d*4.):d<.6?mix(.5,.12,(d-.25)/.35):max(0.,mix(.12,0.,(d-.6)/.4));gl_FragColor=vec4(k.rgb*v*k.a,1.);}`;

  /* Programm anlegen, ohne auf den Übersetzer zu warten; ready() fragt nach, done() prüft beim ersten Benutzen */
  function make(fs, vs) { var p = gl.createProgram(); p.s = [[gl.VERTEX_SHADER, vs || "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, fs]].map(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); p.u = {}; return p; }
  function ready(p) { return !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); }
  function use(p) { if (!p.ok) { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(p.s.map(function (s) { return gl.getShaderInfoLog(s); }).join() || gl.getProgramInfoLog(p)); p.ok = true; } gl.useProgram(p); return p; }
  function U(p, n) { return n in p.u ? p.u[n] : p.u[n] = gl.getUniformLocation(p, n); }
  function mkTex(w, h, f, wr) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, wr], [gl.TEXTURE_WRAP_T, wr]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); t.w = w; t.h = h; return t; }
  function target(t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? tex.fb : null); if (t) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, t.w, t.h); } else gl.viewport(0, 0, cv.width, cv.height); }
  function bind(p, n, i, t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U(p, n), i); }
  function tri() { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  var DEF = "precision highp float;uniform float dimm,FW;\n#define DIM dimm\n";
  function init() { quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.disable(gl.BLEND); tex = { h: mkTex(TW, TH, gl.NEAREST, gl.REPEAT), fb: gl.createFramebuffer(), spots: gl.createBuffer() };
    run = { v: make(DEF + VIEW), mix: make(MIX), bloom: make(BLOOM), last: make(LAST), spot: make(SPOT, SPOTV), h: make(DEF + HOLE) }; warm(); }
  /* Karten aller Welten nacheinander berechnen, je Schritt nur eine */
  function order(k) { return maps[k] || (maps[k] = { a: make("#define W " + k + "\n" + HIGH), b: make("#define W " + k + "\n" + LIT) }); }
  function warm() { var k = 0; if (par) for (; k < 5; k++) order(k); (function next() { if (dead) return; var i = 0; while (i < 5 && maps[i] && maps[i].A) i++; if (i > 4) return; try { var m = order(i); if (!m.w) m.w = 1; else if (ready(m.a) && ready(m.b)) bake(i); } catch (e) { fail(e); } setTimeout(next, 120); })(); }
  function bake(k) { var m = order(k), a = use(m.a); m.A = mkTex(TW, TH, gl.NEAREST, gl.REPEAT); m.B = mkTex(TW, TH, gl.NEAREST, gl.REPEAT); target(tex.h); gl.uniform2f(U(a, "S"), TW, TH); tri(); var b = use(m.b); [m.A, m.B].forEach(function (t, i) { target(t); bind(b, "T", 0, tex.h); gl.uniform2f(U(b, "S"), TW, TH); gl.uniform1f(U(b, "HM"), HMAX[k]); gl.uniform1f(U(b, "PART"), i); tri(); if (!i) { /* Höhen für die Bauwerke merken */ var R = new Uint8Array(TW * TH * 4), h = m.h = new Uint8Array(TW * TH); gl.readPixels(0, 0, TW, TH, gl.RGBA, gl.UNSIGNED_BYTE, R); for (var n = 0; n < h.length; n++) h[n] = R[n * 4 + 3]; } }); gl.deleteProgram(m.a); gl.deleteProgram(m.b); m.a = m.b = null; }
  function fail(e) { dead = true; console.warn("Boden:", e.message); }
  var wv = new Float32Array(16), la = new Float32Array(32), lc = new Float32Array(24), vb = new Float32Array(600 * 60), CO = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
  function draw(k, w, h, sc, t, lights, x) { land = null; if (!gl || dead) return false; try { if (k < 5 && !(maps[k] && maps[k].A)) bake(k); if (!tex.g || tex.g.w !== w || tex.g.h !== h) { if (tex.g) gl.deleteTexture(tex.g); tex.g = mkTex(w, h, gl.NEAREST, gl.CLAMP_TO_EDGE); was = ""; }
      /* Der Boden rückt nur rund 34-mal je Sekunde um einen Pixel weiter: dazwischen das letzte Bild behalten, höchstens 1/30 s lang (Wasser, Lava, Lichter) */
      var key = k + "|" + Math.floor(sc); if (key === was && t >= wt && t - wt < .033) { land = [x || 0, w]; return true; } was = key; wt = t;
      var p = use(k === 5 ? run.h : run.v), i; target(tex.g); gl.uniform2f(U(p, "R"), 1, h); gl.uniform1f(U(p, "FW"), w); gl.uniform1f(U(p, "sc"), k === 5 ? Math.floor(sc) : Math.floor(sc) % 1024); gl.uniform1f(U(p, "t"), t % 600); gl.uniform1f(U(p, "dimm"), (DIM[k] || 1) * (1 - B.dunkel) * (1 + B.blitz));
      la.fill(0); for (i = 0; i < Math.min(8, lights.length); i++) { var l = lights[i], c = l.c; la[i * 4] = l.x; la[i * 4 + 1] = l.y; la[i * 4 + 2] = l.r; la[i * 4 + 3] = l.i; lc[i * 3] = c ? c[0] : 1; lc[i * 3 + 1] = c ? c[1] : .55; lc[i * 3 + 2] = c ? c[2] : .2; } gl.uniform4fv(U(p, "L[0]"), la);
      if (k < 5) { gl.uniform3fv(U(p, "LC[0]"), lc); gl.uniform1f(U(p, "HM"), HMAX[k]); gl.uniform1f(U(p, "K"), k); bind(p, "A", 0, maps[k].A); bind(p, "B", 1, maps[k].B); }
      tri(); land = [x || 0, w]; return true; } catch (e) { fail(e); return false; } }
  function base(p, V) { bind(p, "G", 0, tex.g || tex.b); bind(p, "B", 1, tex.b); gl.uniform2f(U(p, "S"), V.w, V.h); gl.uniform4f(U(p, "Q"), land ? land[0] : 0, land ? land[1] : 1, land ? 1 : 0, 0); }
  /* Fertiges Bild: buf = Spielpixel, g = Lichtflecke {n, d: [x, y, r, rot, grün, blau, stärke …]}, edge = Breite der Seitentafeln (dort kein Licht) */
  function show(buf, V, sx, sy, g, edge) { if (!gl || dead) return false; try { /* halbe Bildschirmauflösung reicht: ein Spielpixel bleibt ein glattes Vielfaches, der Browser vergrößert */ var q2 = V.s > 3 && V.s % 2 === 0 ? 2 : 1, S = V.s / q2, W = V.w * S, H = V.h * S, i, j, p; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } /* auch bei gleicher Breite: Adressleiste weg, Vollbild … */ var cw = W * q2 / V.r + "px", ch = H * q2 / V.r + "px"; if (cv.cw !== cw || cv.ch !== ch) { cv.cw = cw; cv.ch = ch; cv.style.width = cw; cv.style.height = ch; }
      if (!tex.b || tex.b.w !== V.w || tex.b.h !== V.h) { ["b", "l", "m", "n"].forEach(function (n) { if (tex[n]) gl.deleteTexture(tex[n]); }); tex.b = mkTex(V.w, V.h, gl.NEAREST, gl.CLAMP_TO_EDGE); tex.n = mkTex(V.w, V.h, gl.NEAREST, gl.CLAMP_TO_EDGE); tex.l = mkTex(V.w, V.h, gl.LINEAR, gl.CLAMP_TO_EDGE); tex.m = mkTex(Math.ceil(V.w / 3), Math.ceil(V.h / 3), gl.LINEAR, gl.CLAMP_TO_EDGE); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.b); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      p = use(run.mix); target(tex.n); base(p, V); tri(); p = use(run.bloom); target(tex.m); bind(p, "N", 0, tex.n); gl.uniform2f(U(p, "S"), V.w, V.h); tri();
      target(tex.l); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (g.n) { var o = 0, d = g.d; for (i = 0; i < g.n; i++) for (j = 0; j < 6; j++) { vb[o++] = CO[j * 2]; vb[o++] = CO[j * 2 + 1]; for (var z = 0; z < 3; z++) vb[o++] = d[i * 7 + z]; vb[o++] = 0; for (z = 3; z < 7; z++) vb[o++] = d[i * 7 + z]; }
        p = use(run.spot); if (p.q == null) { p.q = gl.getAttribLocation(p, "q"); p.c = gl.getAttribLocation(p, "c"); } gl.uniform2f(U(p, "S"), V.w, V.h); gl.bindBuffer(gl.ARRAY_BUFFER, tex.spots); gl.bufferData(gl.ARRAY_BUFFER, vb.subarray(0, o), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(p.q); gl.enableVertexAttribArray(p.c); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(p.q, 4, gl.FLOAT, false, 40, 8); gl.vertexAttribPointer(p.c, 4, gl.FLOAT, false, 40, 24);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); if (edge) { gl.enable(gl.SCISSOR_TEST); gl.scissor(edge, 0, V.w - edge * 2, V.h); } gl.drawArrays(gl.TRIANGLES, 0, g.n * 6); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.disableVertexAttribArray(p.q); gl.disableVertexAttribArray(p.c); }
      p = use(run.last); target(null); bind(p, "N", 0, tex.n); gl.uniform2f(U(p, "S"), V.w, V.h); bind(p, "L", 2, tex.l); bind(p, "M", 3, tex.m); gl.uniform3f(U(p, "Z"), W, H, S); gl.uniform2f(U(p, "O"), sx, sy); gl.uniform2f(U(p, "MS"), tex.m.w, tex.m.h); wv.fill(0); (B.wellen || []).forEach(function (w, i) { if (i < 4) { wv[i * 4] = w.x; wv[i * 4 + 1] = w.y; wv[i * 4 + 2] = w.r; wv[i * 4 + 3] = w.a; } }); gl.uniform4fv(U(p, "W[0]"), wv); gl.uniform1f(U(p, "E"), edge || 0); tri(); land = null; return true; } catch (e) { fail(e); return false; } }
  function open(under) { if (!gl || dead) return false; try { init(); } catch (e) { fail(e); return false; } cv.style.cssText = "position:fixed;left:0;top:0;z-index:1;pointer-events:none"; under.style.opacity = 0; hid = under; /* leere Leinwand nicht mitmischen, sie nimmt nur noch Eingaben an */ cv.setAttribute("aria-hidden", "true"); under.parentNode.insertBefore(cv, under.nextSibling); return true; }
  var B = { dunkel: 0, blitz: 0, wellen: null, open: open, draw: draw, show: show, hide: function () { cv.remove(); if (hid) hid.style.opacity = ""; }, hoehe: function (k, x, y) { /* Höhe der Landschaft in Spielpixeln, null solange die Karte noch fehlt */ var m = maps[k]; if (!m || !m.h) return null; x = Math.max(0, Math.min(TW - 1, Math.floor(x) + 32)); y = ((Math.floor(y) % TH) + TH) % TH; return m.h[y * TW + x] / 255 * HMAX[k]; }, get ok() { return !!gl && !dead; }, get fertig() { return maps.filter(function (m) { return m && m.A; }).length; } };
  return B;
})();
