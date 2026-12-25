/* Sternenhagel – Pixel-Untergrund mit echter Tiefe (WebGL): Höhenkarte in Stufen je Welt, einmal berechnet (Licht, Schlagschatten, Glut),
   danach je Bild perspektivisch abgetastet, ein Bildpunkt = ein Spielpixel, gerasterte Farbstufen: Felsstufen und Hochhäuser kippen beim Vorbeiflug zur Seite, Explosionen beleuchten den Boden.
   BODEN.draw(welt, breite, höhe, feinheit, weg, zeit, lichter) → Leinwand oder null (dann malt game.js den einfachen Himmel). */
window.BODEN = (function () {
  "use strict";
  var cv = document.createElement("canvas"), gl = null, dead = false, quad, now = -1, tex = [], run = {}, TW = 512, TH = 1024;
  try { gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); } catch (e) {}
  if (gl) { var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || hp.precision < 20 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) gl = null; }
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); dead = true; });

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
vec3 H(vec2 p){float h,m=0.,e=0.;
#if W==0
 float c=abs(fb(p+vec2(40.,0.),256.,3)-.5),k=smoothstep(.02,.13,c),n=fb(p,128.,3);
 h=st(k*(.18+1.05*n)-.08,6.);float cr=crater(p,128.,0.);if(cr<-.03)h=max(0.,h-.2);else if(cr>.045&&c>.05)h=min(1.,h+.1);float c2=crater(p,64.,31.);if(c2<-.05&&h>.1)h-=.08;
 e=step(c,.012);m=n;
#elif W==1
 float n=fb(p,256.,4);vec3 t=cell(p,16.);
 if(n<.5){h=0.;m=n<.42?0.:n<.465?.12:.25;}else{h=.1+st((n-.5)*3.4,5.)*.62;m=n<.525?.4:.7+.25*st((n-.5)*3.4,5.);if(n>.55&&t.y>.42){float d=t.z/7.5;if(d<1.){h+=(d<.45?.2:d<.8?.15:.08);m=.6;}}}
#elif W==2
 float v=fb(p,128.,4),x=abs(v-.5),n=fb(p+11.,64.,3),c=cell(p,32.).x;
 h=x<.036?0.:x<.052?.08:st(.12+smoothstep(.05,.2,x)*.45+n*.62-.2,7.)+.1;e=x<.036?1.:0.;if(x>.052&&x<.085&&c<1.1){h-=.08;e=.55;}m=n;
#elif W==3
 vec2 w=p+10.*(vec2(vn(p/32.,32.),vn(p/32.+5.,32.))-.5);vec3 a=cell(w,64.),b=cell(w+31.,32.);float d=a.x,n=fb(p+50.,64.,3);
 if(d>5.){h=.14+floor(a.y*4.)*.13;m=.6+a.y*.3;if(a.y>.5&&d>14.&&n>.42)h+=.13;if(a.y>.62&&d>20.&&n>.52)h+=.14;if(b.x<1.1&&a.y>.3)h-=.05;}else{h=0.;m=0.;if(b.y<.3&&b.x>3.){h=.07;m=.75;}}
#else
 vec2 g=p/64.,b=floor(g),q=fract(g)*64.;b.y=mod(b.y,16.);float id=hs(b+2.);vec2 s=vec2(32.);if(id>.72)s=vec2(64.);else if(id>.5)s=vec2(64.,32.);else if(id>.3)s=vec2(32.,64.);
 vec2 u=floor(q/s),z=mod(q,s),o=vec2(7.);vec2 lo=vec2(u.x<.5?7.:3.,u.y<.5?7.:3.),hi=s-vec2((u.x+1.)*s.x>63.?7.:3.,(u.y+1.)*s.y>63.?7.:3.);vec2 i=min(z-lo,hi-z);float e2=min(i.x,i.y),n=hs(b*7.+u+1.);
 float in1=step(0.,e2);h=in1*(.2+.8*n*n);float set=step(5.,e2)*step(.35,n);h+=in1*set*.1;vec2 c=(lo+hi)*.5-z;if(n>.62)h+=step(length(c),4.)*.13;if(n<.35){h+=in1*step(4.,e2)*step(.5,hs(floor(z/6.)+b))*.05;}
 m=in1<.5?0.:.3+.7*hs(b*3.+u); e=in1*(1.-step(1.6,abs(e2-1.6)))*step(.45,hs(b+u*5.+8.));if(n>.62&&length(c)<2.)e=1.; if(in1<.5)e=0.;
#endif
 return clamp(vec3(h,m,e),0.,1.);}
uniform vec2 S;void main(){vec3 a=H(gl_FragCoord.xy/S*vec2(512.,1024.));float v=a.x*255.;gl_FragColor=vec4(floor(v+.001)/255.,0.,a.y,a.z);}`;
  /* Einfärben und beleuchten: Licht von links oben, Schlagschatten, Umgebungsverdeckung */
  var LIT = `precision highp float;uniform sampler2D T;uniform vec2 S;uniform float HM,PART;
float h(vec2 p){vec4 a=texture2D(T,p/vec2(512.,1024.));return (a.r+a.g/255.)*HM;}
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
 if(PART<.5)gl_FragColor=vec4(sqrt(clamp(o*.62,0.,1.)),q);else gl_FragColor=vec4(n.xy*.5+.5,e,gloss*(.4+.6*sh));}`;
  /* Bild je Einzelbild: Strahl von der Kamera durch die Höhenkarte */
  var VIEW = NOISE + `uniform sampler2D A,B;uniform vec2 R;uniform float HM,sc,t,K;uniform vec4 L[8];uniform vec3 LC[8];
vec2 uv(vec2 q){return vec2(q.x/512.+.0625,(q.y-sc)/1024.);}
float hh(vec2 q){return texture2D(A,uv(q)).a*HM;}
float fog(vec2 p){float s=0.;s=vn(p/64.,16.)*.55+vn(p/32.+7.,32.)*.3+vn(p/16.+3.,64.)*.15;return s;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float bay(vec2 a){return b2(a*.5)*.25+b2(a);}
/* gerasterte Helligkeitsstufen, Farbton bleibt; danach die 4096 Farben der alten Heimcomputer */
vec3 pix(vec3 c,vec2 p,float n){float l=max(max(c.r,c.g),c.b),b=bay(mod(p,4.))-.47;float k=floor(l*n+.5+b*.5)/n;c*=k/max(l,.001);return floor(clamp(c,0.,1.)*15.+.5)/15.;}
void main(){vec2 P=floor(gl_FragCoord.xy/R.x)+.5;P.y=R.y-P.y;
 vec2 C=vec2(FW*.5,R.y*1.02);float Z=330.;vec2 D=C-P;float z=HM;
 for(int i=0;i<62;i++){z=HM*(1.-float(i)/61.);vec2 q=P+D*z/Z;if(hh(q)>=z)break;}
 float lo=z,hi=min(HM,z+HM/61.);for(int i=0;i<5;i++){float m=(lo+hi)*.5;if(hh(P+D*m/Z)>=m)lo=m;else hi=m;}z=lo;
 vec2 q=P+D*z/Z,u=uv(q);vec4 a=texture2D(A,u),g=texture2D(B,u);vec3 c=a.rgb*a.rgb/.62;vec3 n=vec3(g.xy*2.-1.,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));vec2 w=vec2(q.x,q.y-sc);float e=g.b;
 vec3 add=vec3(0.);
 if(K<3.5){float tx=0.;vec2 to=q;for(int i=0;i<4;i++){vec2 o=i==0?vec2(0.,-1.6):i==1?vec2(1.6,0.):i==2?vec2(-1.6,0.):vec2(0.,1.6);float v=hh(q+o);if(v>tx){tx=v;to=q+o;}}
  if(tx-z>1.6){vec3 tc=texture2D(A,uv(to)).rgb;tc=tc*tc/.62;vec2 cw=floor(to-vec2(0.,sc));bool sx=abs(to.x-q.x)>abs(to.y-q.y);float al=sx?cw.y:cw.x;float k=hs(vec2(floor(al/2.),7.)),dz=tx-z;c=tc*(sx?.42:.56)*(k>.6?.72:1.)*(dz<2.2?1.7:1.)*(mod(floor(z/3.)+floor(k*3.),3.)<1.?.8:1.);e=0.;n=vec3(0.,.7,.7);g=vec4(.5,.8,0.,0.);}}
 if(K>3.5){float hx=hh(q+vec2(1.2,0.))-hh(q-vec2(1.2,0.)),hy=hh(q+vec2(0.,1.2))-hh(q-vec2(0.,1.2)),top=max(max(hh(q+vec2(1.2,0.)),hh(q-vec2(1.2,0.))),max(hh(q+vec2(0.,1.2)),hh(q-vec2(0.,1.2))));
  if(top-z>2.2){bool sx=abs(hx)>abs(hy);float al=sx?w.y:w.x;e=0.;vec2 cell=vec2(floor(al/4.),floor(z/5.));vec2 f=vec2(fract(al/4.),fract(z/5.));vec2 bl=floor(w/32.);float k=hs(cell+bl*13.);float on=step(.52,k)*step(.3,f.x)*step(f.x,.85)*step(.3,f.y)*step(f.y,.85);
   c=(sx?vec3(.055,.05,.11):vec3(.08,.07,.15))*(.5+z/HM);add+=on*mix(vec3(1.,.70,.32),vec3(.35,.75,1.),step(.86,k))*(sx?.34:.5);float nb=hs(bl+4.);if(nb>.6&&abs(z-floor(hs(bl)*6.+3.)*4.)<.9)add+=mix(vec3(1.,.12,.55),vec3(.1,.9,.95),step(.8,nb))*.9;}
  else if(z<1.){vec2 st=mod(w+7.,64.)-7.;float ln,al;if(abs(st.x)<7.){ln=st.x;al=w.y;}else{ln=st.y;al=w.x;}float dr=ln>0.?1.:-1.,la=floor((abs(st.x)<7.?w.x:w.y)/64.+.2);float ph=fract(al/26.+dr*t*(.55+.4*hs(vec2(la,dr)))+hs(vec2(la,dr*3.)));float on=step(abs(abs(ln)-3.2),1.)*step(ph,.13);add+=on*(dr>0.?vec3(1.,.15,.12):vec3(1.,.85,.55))*.9;add+=vec3(.16,.05,.20)*(1.-smoothstep(0.,7.,abs(ln)));}
  vec3 nc=hs(floor(w/32.)+6.)>.5?vec3(1.,.12,.6):vec3(.08,.85,.95);add+=e*nc*.36;c=mix(c,vec3(.10,.05,.18),(1.-z/HM)*.45);}
 else if(K>1.5&&K<2.5){float pu=.72+.28*sin(t*1.3+vn(w/24.,1024./24.)*9.);float fl=vn(w/7.+vec2(t*.5,t*.9),1e4)*.6+vn(w/3.-vec2(t*.4,-t),1e4)*.4;add+=e*pu*mix(vec3(.42,.035,.005),vec3(.95,.36,.05),fl*fl*e)*.62;float gl2=texture2D(B,uv(q+vec2(5.,0.))).b+texture2D(B,uv(q-vec2(5.,0.))).b+texture2D(B,uv(q+vec2(0.,5.))).b+texture2D(B,uv(q-vec2(0.,5.))).b+texture2D(B,uv(q+vec2(9.))).b+texture2D(B,uv(q-vec2(9.))).b;add+=gl2*vec3(.085,.014,.004)*pu*(1.-e);}
 else if(K<.5){add+=e*vec3(.85,.16,.62)*(.5+.25*sin(t*1.7+w.y*.05));float f=fog(w+vec2(t*5.,t*2.));c=mix(c,vec3(.34,.20,.52),clamp((1.-z/HM*2.1),0.,1.)*floor(smoothstep(.35,.75,f)*3.+.5)/3.*.5);}
 if(g.a>.5&&K<3.5&&K>.5){float r1=vn(floor(w)/vec2(7.,2.2)+vec2(t*.7,t*.4),1e4),r2=vn(floor(w)/vec2(5.,1.7)-vec2(t*.5,-t*.6),1e4),r3=vn(w/46.,1e4);float sp=step(.70,r1*.55+r2*.55);add+=sp*vec3(.30,.55,.60)*(.08+.7*r3*r3);c*=.85+.3*r1;}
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
 c=sqrt(clamp(c*.62,0.,1.));gl_FragColor=vec4(pix(c,P,11.),1.);}`;
  var HMAX = [62, 46, 50, 44, 92], DIM = [.45, .60, .74, .46, .66];

  function prog(fs) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); p.u = {}; return p; }
  function U(p, n) { return n in p.u ? p.u[n] : p.u[n] = gl.getUniformLocation(p, n); }
  function mkTex(lin) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, lin], [gl.TEXTURE_MAG_FILTER, lin], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); return t; }
  function into(t, p, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, tex.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, TW, TH); gl.useProgram(p); gl.uniform2f(U(p, "S"), TW, TH); if (set) set(); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  function init() { quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND); tex = [mkTex(gl.NEAREST), mkTex(gl.NEAREST), mkTex(gl.NEAREST)]; tex.fb = gl.createFramebuffer(); }
  /* Karte einer Welt berechnen (einmal beim Betreten) */
  function bake(k) { var a = prog("#define W " + k + "\n" + HIGH), b = prog("#define W " + k + "\n" + LIT); into(tex[0], a); [0, 1].forEach(function (i) { into(tex[1 + i], b, function () { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.uniform1i(U(b, "T"), 0); gl.uniform1f(U(b, "HM"), HMAX[k]); gl.uniform1f(U(b, "PART"), i); }); }); gl.deleteProgram(a); gl.deleteProgram(b); now = k; }
  var la = new Float32Array(32), lc = new Float32Array(24);
  function draw(k, w, h, q, sc, t, lights) { if (!gl || dead) return null; try { if (!quad) init(); var W = Math.round(w * q), Hh = Math.round(h * q); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
      if (k < 5 && now !== k) bake(k); var id = (k === 5 ? "h" : "v") + w, p = run[id] || (run[id] = prog("#define FW " + w.toFixed(1) + "\n#define DIM dimm\nprecision highp float;uniform float dimm;\n" + (k === 5 ? HOLE : VIEW)));
      gl.viewport(0, 0, W, Hh); gl.useProgram(p); gl.uniform2f(U(p, "R"), q, h); gl.uniform1f(U(p, "sc"), k === 5 ? Math.floor(sc) : Math.floor(sc) % 1024); gl.uniform1f(U(p, "t"), t % 600); gl.uniform1f(U(p, "dimm"), DIM[k] || 1);
      la.fill(0); lights.slice(0, 8).forEach(function (l, i) { la.set([l.x, l.y, l.r, l.i], i * 4); lc.set(l.c || [1, .55, .2], i * 3); }); gl.uniform4fv(U(p, "L[0]"), la);
      if (k < 5) { gl.uniform3fv(U(p, "LC[0]"), lc); gl.uniform1f(U(p, "HM"), HMAX[k]); gl.uniform1f(U(p, "K"), k); [["A", 1], ["B", 2]].forEach(function (z, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[z[1]]); gl.uniform1i(U(p, z[0]), i); }); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); return cv; } catch (e) { dead = true; console.warn("Boden:", e.message); return null; } }
  return { draw: draw, get ok() { return !!gl && !dead; } };
})();
