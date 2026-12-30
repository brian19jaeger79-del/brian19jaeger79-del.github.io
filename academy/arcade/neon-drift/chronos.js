/* Neon Drift · Chronos 88. Maßstab 1 m, Front +Z.
   Gemeinsame Materialgruppen mit den übrigen Fahrzeugen. Die Türen sind im
   Fahrbetrieb Teil der normalen Karosserie. Nur in der Garage werden die
   zugehörigen Punkte um die beiden Längsachsen im Dach gedreht. */
window.ND_CHRONOS=function(ctx){
  "use strict";
  const {T,body,lamp,spec,hero,shape,front,rear,R,K,lerp,mix,add,unit,smooth,steps,q,color,
    C,ink,rubber,steel,silver,white,lit,shade,paint,metal,trim,glass,glassTint,light,
    tail,clear,sheet,wrap,sideColor,topColor,topUV,blob,line,seam,circle,ribbon,graphic}=ctx;
  const {sin,cos,abs,min,max,sqrt,PI}=Math,tau=2*PI;
  const coal=0x0b0e13,graphite=0x282e37,brass=0xc48a4a,edge=0x535f6f,
    aluminium=0xb3bac3,enamel=0x94251a,blue=0x4eaaff,wire=0x11151c;
  paint.material.metalness=.655;paint.material.roughness=.318;paint.material.envMapIntensity=.91;
  metal.material.roughness=.303;metal.material.envMapIntensity=.96;
  glass.material.roughness=.153;glass.material.envMapIntensity=.81;
  // Proportionen des ganzen Wagens. Alle Maße unten gelten für die Grundform,
  // jeder Punkt läuft beim Zeichnen durch diese Verformung: WIDE macht breiter,
  // FLAT staucht alles oberhalb der Radläufe. Die Radläufe bleiben rund.
  const WIDE=1.075,FLAT=.79,LOW=.012;
  const height=y=>{
    const t=max(0,y-.66),e=min(t,.12);
    return y-(1-FLAT)*(e*e/.24+max(0,t-.12))-LOW*unit(y/.15);
  };
  function reshape(bin){
    const patch=bin.patch;
    bin.patch=(nx,ny,position,...rest)=>patch(nx,ny,(u,v)=>{
      const [x,y,z]=position(u,v);return [x*WIDE,height(y),z];
    },...rest);
    return bin;
  }
  [paint,metal,trim,glass,light,tail,clear,sheet].forEach(reshape);
  const batch=material=>reshape(ctx.batch(material));
  const flux=hero?batch(lamp()):light;
  const quad=(bin,a,b,c,d,h,uv)=>bin.patch(1,1,(u,v)=>mix(mix(a,b,u),mix(d,c,u),v),h,uv);
  function box(bin,x,y,z,w,h,d,c){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,a=z-d*.5;
    const ring=[[l,b],[r,b],[r,t],[l,t]];
    for(let i=0;i<4;i++){
      const p=ring[i],q=ring[(i+1)%4];
      quad(bin,[...p,a],[...q,a],[...q,f],[...p,f],c);
    }
    for(const z of [a,f])quad(bin,[l,b,z],[r,b,z],[r,t,z],[l,t,z],c);
  }
  function can(bin,x,y,z,r,h,c,n=q(16,8)){
    bin.patch(n,1,(u,v)=>[x+r*cos(tau*u),y+h*(v-.5),z+r*sin(tau*u)],c);
    circle(bin,(a,b)=>[a,y+h*.5,b],x,z,r,r,0,1,c,n);
  }
  function rim(bin,points,thick,c){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      quad(bin,a,b,add(b,...thick),add(a,...thick),c);
    }
  }
  function pipe(bin,path,r,h,n=q(7,4)){line(bin,path,r,h,n);}
  function lip(bin,p,c){pipe(bin,p,.009,c,q(6,4));}
  const top=shape.deck,width=shape.plan,fl=.139,arch=R+.038;
  const dr=-.716,df=.813,hind=-2.098,nose=2.094;
  // Einfarbige Einsatzbereiche im gemeinsamen Texturatlas. Die Schilder
  // bleiben auch bei einem Dekorwechsel in der Werkstatt erhalten.
  const tex=sheet.material.map,dc=tex.image.getContext("2d");
  dc.fillStyle="#101319";dc.fillRect(0,0,1024,512);
  dc.fillStyle="#d3cbc0";dc.fillRect(10,9,630,278);
  dc.fillStyle="#f2eada";dc.fillRect(18,16,614,264);
  dc.fillStyle="#e1a343";dc.fillRect(19,31,611,54);
  dc.fillStyle="#db5923";dc.fillRect(19,61,611,28);
  dc.fillStyle="#f6dd8d";dc.beginPath();dc.arc(325,89,65,PI,2*PI);dc.fill();
  dc.fillStyle="#812619";dc.font="900 48px sans-serif";dc.fillText("N E O N   D R I F T",325,63,505);
  dc.fillStyle="#0e2450";dc.font="900 178px sans-serif";dc.fillText("ND  088",325,188,581);
  dc.fillStyle="#141821";dc.fillRect(0,310,1024,202);
  dc.fillStyle="#d3d9df";dc.font="bold 130px sans-serif";dc.fillText("C H R O N O S",500,410,952);
  dc.fillStyle="#d6e0e8";dc.font="italic 900 126px sans-serif";dc.fillText("C88",839,136,281);
  for(const x of [70,570])for(const y of [26,264]){
    dc.fillStyle="#383f4a";dc.beginPath();dc.arc(x,y,10,0,tau);dc.fill();
  }
  tex.needsUpdate=true;
  const d0=top(dr),d1=top(df),x0=.837,x1=.822,roofX=.625,roof0=-.651,roof1=.076;
  const base=(k,u)=>[k*lerp(x0,x1,u),lerp(d0,d1,u),lerp(dr,df,u)];
  const roof=(k,u)=>[k*roofX,1.235+.008*sin(u*PI),lerp(roof0,roof1,u)];
  const win=(k,u,v,ofs=0)=>{
    let a=mix(base(k,u),roof(k,u),v);
    a[0]+=k*(.012*sin(v*PI)+ofs);
    return a;
  };
  const lipY=z=>z>dr&&z<df?lerp(d0,d1,(z-dr)/(df-dr)):top(z);
  const W=z=>z>dr&&z<df?lerp(width(dr),width(df),(z-dr)/(df-dr)):width(z);
  const lowX=(z,y)=>W(z)-.056*(1-smooth((y-.132)/.29))-.029*smooth((y-lipY(z)+.171)/.171);
  const belt=(k,z,y,e=0)=>[k*(lowX(z,y)+e),y,z];
  const sillY=z=>.207+.009*z;
  const stripe=z=>.532-.029*z;
  // Wagenboden und hintere Stirnwand bilden die geschlossene Fahrgastzelle.
  box(trim,0,.172,.003,1.545,.112,3.966,coal);
  box(trim,0,.278,-1.23,1.286,.244,1.57,coal);
  box(trim,0,.278,1.194,1.271,.244,1.55,coal);
  for(const z of [dr-.015,df+.015])box(trim,0,.493,z,1.636,.566,.041,graphite);
  function lower(k,zs,bottom){
    const ys=[0,.17,.48,.75,.91,1];
    paint.patch(zs,ys,(z,v)=>belt(k,z,lerp(bottom(z),lipY(z),v)),sideColor,wrap);
    trim.patch(zs,1,(z,v)=>add(belt(k,z,bottom(z)),-k*.238*v,-.014*v,0),coal);
    for(let i=1;i<zs.length;i++){
      const a=zs[i-1],b=zs[i];
      if(max(bottom(a)-stripe(a),bottom(b)-stripe(b))>.026)continue;
      for(const [dy,h,ofs,col] of [[-.019,.038,.006,coal],[.012,.006,.009,edge]]){
        trim.patch([a,b],1,(z,v)=>belt(k,z,max(bottom(z),stripe(z)+dy+v*h),ofs),col);
      }
    }
  }
  for(const k of K){
    for(const [z,a,b] of [[rear,hind,dr],[front,df,nose]]){
      const samples=steps(q(22,12),0,PI),archLine=samples.map(t=>z-arch*cos(t));
      const btm=s=>R+sqrt(max(0,arch*arch-(s-z)**2));
      const trailing=[...steps(4,a,z-arch-.032),z-arch-.013,z-arch];
      const leading=[z+arch,z+arch+.013,...steps(4,z+arch+.032,b)];
      for(const arr of [trailing,leading]){
        const endY=s=>lerp(sillY(s),R,smooth((.034-(abs(s-z)-arch))/.034));
        lower(k,arr,endY);
        trim.patch(arr,1,(s,v)=>belt(k,s,lerp(sillY(s),fl+.022,v),-.016),graphite);
      }
      lower(k,archLine,btm);
      const arc=(t,r,d)=>belt(k,z-r*cos(t),R+r*sin(t),d);
      trim.patch(samples,1,(t,v)=>arc(t,arch-.006*v,.003-.221*v),coal);
      paint.patch(samples,2,(t,v)=>arc(t,arch+.022*v,.004+.012*(1-v)),sideColor,wrap);
      pipe(trim,samples.map(t=>arc(t,arch-.001,.012)),.007,ink,4);
      trim.patch(samples,1,(t,v)=>[k*.619,R+arch*sin(t)*v,z-arch*cos(t)*v],coal);
      if(hero)pipe(metal,samples.map(t=>arc(t,arch+.019,.006)),.0038,aluminium,4);
    }
    // Durchgehender Schweller und außen liegender Kabelkanal.
    const bottom=steps(6,dr-.085,df+.025);
    trim.patch(bottom,2,(z,v)=>[k*(.845+.035*v),lerp(.125,sillY(z),v),z],graphite);
    box(trim,k*.831,.168,.034,.116,.085,1.571,coal);
    pipe(metal,[[k*.888,.158,-.808],[k*.89,.158,.823]],.016,edge);
    pipe(trim,[[k*.89,.201,-.81],[k*.89,.201,.821]],.013,wire);
  }
  // Motorhaube mit scharf abgekanteten Flanken und Spalten zur Frontscheibe.
  const hood=(k,u,v)=>{
    const z=lerp(df,nose,u)+(.112-.112*v*v)*(1-u);
    return [k*(lerp(x1,.843,u)*v),lerp(d1,top(nose),u)+(.014+.005*u)*(1-v*v)+.031*sin(PI*u),z];
  };
  const roofCap=(k,u,v)=>add(roof(k,u),k*(v-1)*roofX,.019*(1-v*v),0);
  for(const k of K){
    const us=steps(q(13,7));
    paint.patch(us,5,(u,v)=>hood(k,u,v),topColor,topUV);
    paint.patch(us,1,(u,v)=>mix(hood(k,u,1),belt(k,lerp(df,nose,u),lipY(lerp(df,nose,u))),v),topColor,topUV);
    seam(us.map(u=>add(hood(k,u,.916),0,.002,0)),.004);
    seam(steps(10).map(v=>add(hood(k,.942,v),0,.002,0)),.004);
    const windshield=(u,v)=>{
      const p=mix(hood(k,0,u),roofCap(k,1,u),v);
      return add(p,k*.012*u*sin(v*PI),.012*(1-u*u)*sin(v*PI),.014*(1-u*u)*sin(v*PI));
    };
    glass.patch(8,5,windshield,glassTint);
    trim.patch(7,1,(u,v)=>add(windshield(u,.088*v),0,.003,.003),coal);
    trim.patch(7,1,(u,v)=>add(windshield(u,1-.056*v),0,.003,.003),coal);
    trim.patch(1,6,(u,v)=>add(windshield(1-u*.051,v),0,.004,.003),ink);
    pipe(metal,steps(9).map(v=>win(k,1,v)),.022,aluminium);
    pipe(trim,steps(8).map(v=>add(windshield(.959,v),0,.004,.004)),.01,ink);
    if(hero){
      pipe(trim,[[k*.52,.819,.833],[k*.44,.836,.834],[k*.04,.833,.882]],.008,rubber,4);
    }
    paint.patch(6,1,(u,v)=>roofCap(k,u,.221*v),topColor,topUV);
    seam(steps(6).map(u=>add(roofCap(k,u,.221),0,.003,0)),.006);
    // Feste B-Säule, eingelassenes Dreiecksfenster und C-Säule.
    const B=base(k,0),D=roof(k,0),A=[k*.835,top(-1.832),-1.832],E=[k*.676,1.103,-1.257];
    const panel=(u,v)=>mix(mix(B,A,u),mix(D,E,u),v);
    paint.patch(6,3,panel,sideColor,wrap);
    function pane(u,v,ofs=.005){
      const t=lerp(.124,.795,u),p=panel(t,lerp(.112,.91-.48*u,v));
      return add(p,k*ofs,.003,0);
    }
    trim.patch(5,3,pane,coal);
    glass.patch(4,3,(u,v)=>pane(.05+.9*u,.063+.88*v,.009),0x111a26);
    // Seitlicher Einbau vor der dunklen Scheibe, mit roten Wicklungen.
    if(hero){
      for(let j=0;j<3;j++){
        const z=-1.047-.132*j,cy=.989-.012*j;
        box(trim,k*.815,cy,z,.057,.121,.092,coal);
        can(metal,k*.842,cy,z,.033,.098,0xc93022,10);
        for(const s of K)can(metal,k*.842,cy+.045*s,z,.035,.01,steel,10);
        pipe(trim,[[k*.851,cy+.054,z],[k*.847,cy+.081,z-.02],[k*.823,cy+.086,z-.061],[k*.798,cy+.061,z-.092]],.008,wire,4);
      }
      pipe(metal,[[k*.859,.916,-.977],[k*.859,.894,-1.406]],.008,edge,5);
    }
    for(const t of [0,1])lip(metal,steps(7).map(u=>pane(u,t,.008)),steel);
    quad(paint,A,E,[k*.685,.907,-1.947],[k*.818,.872,-1.952],sideColor,wrap);
    const aft=steps(12,hind,dr);
    paint.patch(aft,2,(z,v)=>mix(belt(k,z,top(z)),[k*lerp(.818,x0,unit((z+1.95)/1.234)),top(z),z],v),topColor,topUV);
    pipe(metal,[D,E,[k*.729,.904,-1.919]],.031,aluminium);
    for(let i=0;i<q(6,3);i++){
      const z=-1.324-.048*i;
      pipe(trim,[[k*.819,.902,z],[k*.768,.98,z+.049]],.015,ink,4);
    }
    pipe(trim,[B,D],.022,rubber);
    pipe(metal,[B,D],.015,silver);
  }
  // Das Dach und die lackierten Türunterteile bilden jeweils einen starren Flügel.
  const ranges=[],bins=[trim,paint,metal,glass,light];
  for(const k of K){
    const mark=bins.map(b=>b.count);
    lower(k,steps(5,dr,df),sillY);
    const edgePt=(u,v,e=0)=>win(k,u,v,e);
    paint.patch(7,3,(u,v)=>roofCap(k,u,.229+.771*v),topColor,topUV);
    trim.patch(8,1,(u,v)=>add(roofCap(k,u,.229),0,-.038*v,0),graphite);
    trim.patch(8,3,(u,v)=>add(roofCap(k,u,.229+.771*v),0,-.038,0),rubber);
    for(const u of [0,1]){
      trim.patch(4,1,(v,t)=>add(roofCap(k,u,.229+.771*v),0,-.038*t,0),graphite);
      trim.patch(3,1,(v,t)=>add(edgePt(u,v),-k*.04*t,0,0),rubber);
      pipe(trim,steps(4).map(v=>edgePt(u,v,.001)),.012,ink);
    }
    const doorZ=steps(6,dr,df);
    paint.patch(doorZ,1,(z,v)=>mix(belt(k,z,lipY(z)),base(k,(z-dr)/(df-dr)),v),topColor,topUV);
    trim.patch(5,5,(u,v)=>edgePt(u,v),coal);
    const windowPt=(u,v,e=.005)=>edgePt(.061+.902*u,.082+.831*v,e);
    glass.patch(8,4,windowPt,glassTint);
    for(const v of [0,1]){
      lip(metal,steps(9).map(u=>windowPt(u,v,.008)),edge);
      pipe(metal,steps(7).map(u=>edgePt(u,v,.003)),v?.017:.01,aluminium);
    }
    // Kleines, separat absenkbares Seitenfenster in der großen Scheibe.
    const lift=[[.12,0],[.12,.555],[.154,.592],[.746,.592],[.812,0]];
    pipe(trim,lift.map(([u,v])=>windowPt(u,v,.012)),.01,ink,5);
    for(const z of [dr,df]){
      const path=steps(5).map(v=>belt(k,z,lerp(sillY(z),lipY(z),v),.004));
      seam(path,.006);rim(trim,path,[-k*.066,0,0],graphite);
    }
    seam(doorZ.map(z=>belt(k,z,sillY(z),.004)),.006);
    for(const [x,y,z,w,h,d,c] of [
      [.91,.623,-.485,.019,.048,.164,coal],[.923,.634,-.485,.01,.012,.143,edge],
      [.845,.456,.036,.048,.438,1.478,graphite],[.801,.474,.025,.048,.085,.679,rubber],
      [.806,.669,.014,.083,.086,1.451,rubber],[.797,.55,-.18,.024,.016,.224,steel]
    ])box(trim,k*x,y,z,w,h,d,c);
    if(hero)box(light,k*.84,.239,-.618,.061,.022,.07,0xff7840);
    // Rückspiegel mit abgesetzter Glasfläche.
    pipe(trim,[[k*.839,.806,.679],[k*.943,.853,.625]],.026,coal);
    blob(trim,[k*.983,.864,.61],[.093,.052,.059],graphite,.37,0,k*.19,10,4);
    blob(glass,[k*.987,.868,.565],[.08,.04,.013],0x52667c,.45,0,k*.19,10,4);
    for(const [i,b] of bins.entries())if(hero&&b.count>mark[i])ranges.push({material:b.material,k,first:mark[i]*3,last:b.count*3});
  }
  // Vordere Maske, vier Sealed-Beam-Leuchten, eingelassene Blinker.
  function fascia(bin,dir,profile,col){
    for(const k of K)for(let i=1;i<profile.length;i++){
      const side=(a,v)=>{
        const [y,z,w]=profile[a];
        return [k*w*v,y,dir*(z-.054*v**5)];
      };
      bin.patch(8,1,(u,v)=>mix(side(i-1,u),side(i,u),v),Array.isArray(col)?col[i-1]:col);
      quad(bin,side(i-1,1),side(i,1),add(side(i,1),0,0,-dir*.083),add(side(i-1,1),0,0,-dir*.083),
        Array.isArray(col)?col[i-1]:col);
    }
  }
  fascia(trim,1,[[.139,2.095,.804],[.177,2.136,.859],[.267,2.083,.873],[.309,2.136,.893],
    [.414,2.149,.899],[.462,2.121,.897],[.616,2.075,.881],[.641,2.06,.867]],
    [ink,graphite,coal,0x444b57,0x747b83,coal,edge]);
  box(trim,0,.534,2.072,1.763,.165,.062,coal);
  box(trim,0,.229,2.103,1.171,.091,.022,ink);
  for(const k of K){
    const w=steps(10);
    paint.patch(w,1,(u,v)=>mix(hood(k,1,u),[k*.87*u,.624,2.12-.04*u**5],v),topColor,topUV);
    paint.patch(w,1,(u,v)=>[k*.87*u,.626-.023*v,2.12-.04*u**5+.004*v],topColor,topUV);
    for(const j of [0,1]){
      const x=k*(.425+.235*j),z=2.121-j*.008;
      box(metal,x,.535,z-.016,.232,.149,.032,edge);
      box(trim,x,.534,z,.224,.141,.014,rubber);
      box(metal,x,.534,z+.007,.21,.128,.01,silver);
      light.patch(q(16,4),4,(u,v)=>[x+.199*(u-.5),.478+.111*v,z+.015+.007*sin(u*PI)*sin(v*PI)],
        (u,v)=>shade(lit,(j?1.77:.95)*(.52+.56*sin(v*PI)*sin(u*PI))*(.91+.09*cos(u*16*PI))));
      if(hero){
        for(let i=1;i<9;i++){
          const xp=x+.2*(i/9-.5);
          ribbon(metal,[[xp,.484,z+.024],[xp,.584,z+.024]],.002,0,0,0xc0ad8e);
        }
        clear.patch(4,2,(u,v)=>[x+.202*(u-.5),.476+.116*v,z+.024+.004*sin(u*PI)],0xffebcb);
      }
    }
    box(trim,k*.704,.36,2.134,.212,.074,.028,ink);
    box(light,k*.704,.36,2.151,.184,.049,.008,0xff790e);
    box(trim,k*.837,.495,2.073,.115,.267,.082,edge);
    box(metal,k*.84,.338,2.111,.087,.048,.045,aluminium);
    box(trim,k*.863,.253,2.008,.067,.111,.184,graphite);
    box(light,k*.91,.485,1.895,.012,.034,.093,0xea7108);
  }
  for(let i=0;i<8;i++)box(trim,0,.47+i*.018,2.127,.615,.007,.039,i===0?edge:graphite);
  graphic(1,.161,.064,.536,2.149,[677,64,331,146]);
  // Die Heckmaske ist vom Träger getrennt. Nur die roten Felder bremsen mit.
  fascia(trim,-1,[[.141,2.004,.694],[.202,2.097,.807],[.333,2.158,.883],[.365,2.189,.904],
    [.525,2.201,.922],[.572,2.168,.915],[.822,2.083,.885],[.85,2.032,.841]],
    [ink,graphite,coal,0x404550,0x88909b,ink,graphite]);
  box(trim,0,.692,-2.085,1.709,.259,.085,coal);
  box(trim,0,.699,-2.148,.408,.211,.047,ink);
  graphic(-1,.376,.174,.697,-2.175,[1,0,649,295]);
  graphic(-1,.373,.068,.445,-2.204,[0,313,1024,195],.547);
  for(const k of K){
    box(metal,k*.529,.699,-2.128,.598,.211,.028,edge);
    box(trim,k*.529,.699,-2.148,.588,.20,.019,coal);
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const w=.0711,x=k*(.281+i*w),y=.642+j*.056;
      const red=(j===1||j===2&&i<6),tint=red?0xed1627:j===2?0xf37918:i<2?0xb7b4a1:0x591221;
      const bin=red?tail:j===2?light:metal;
      bin.patch(2,2,(u,v)=>[x+(u-.5)*(w-.006),y+(v-.5)*.05,-2.159-.004*sin(v*PI)],
        (u,v)=>shade(tint,.44+.69*sin(PI*v)*(.64+.36*sin(u*PI))));
    }
    if(hero)clear.patch(6,2,(u,v)=>[k*(.242+u*.579),.606+v*.186,-2.166],0xf45139);
    box(trim,k*.865,.696,-2.073,.081,.235,.109,0x353c44);
    // Überlappung am oberen Stoßfänger, damit die Heckschürze dicht ist.
    quad(paint,[k*.815,.805,-2.094],[k*.884,.815,-2.041],
         [k*.9,.854,-1.954],[k*.815,.864,-1.944],topColor,topUV);
    box(light,k*.923,.602,-1.943,.012,.041,.087,0xa41a20);
    const x=k*.585,cy=.219;
    const exhaust=(s,t)=>circle(metal,(a,b,v)=>[a,b,lerp(s,t,v)],x,cy,.066,.059,.99,.99,steel);
    exhaust(-2.093,-2.222);
    circle(metal,(a,b)=>[a,b,-2.222],x,cy,.066,.059,.79,1,silver);
    circle(trim,(a,b,v)=>[a,b,-2.222+.056*v],x,cy,.052,.047,1,0,ink);
    box(trim,k*.766,.387,-2.164,.106,.043,.053,coal);
  }
  for(let i=-6;i<=6;i++)box(trim,i*.071,.322,-2.166,.052,.026,.008,ink);
  // Heckeinsatz und Aggregate. Die beiden Luftschächte sind hinten offen
  // und haben auf der Innenseite Lamellen sowie eine vertikale Trennwand.
  box(trim,0,.794,-1.409,1.646,.142,1.376,graphite);
  box(trim,0,.897,-.778,1.452,.43,.127,coal);
  box(trim,0,1.135,-.719,1.307,.188,.139,graphite);
  for(const k of K){
    box(metal,k*.488,.912,-1.352,.282,.112,.977,edge);
    box(trim,k*.562,1.005,-1.226,.141,.137,.58,rubber);
    box(metal,k*.569,1.068,-1.188,.161,.048,.496,steel);
    for(let j=0;j<q(9,4);j++)box(trim,k*.571,1.093,-.996-j*.047,.146,.014,.018,coal);
    for(let j=0;j<3;j++){
      const z=-.985-j*.132;
      can(trim,k*.712,.995,z,.051,.172,rubber);
      can(metal,k*.712,1.014,z,.046,.125,enamel);
      can(metal,k*.712,1.08,z,.049,.019,aluminium);
      pipe(trim,[[k*.716,1.095,z],[k*.713,1.155,z-.04],[k*.611,1.155,z-.13],[k*.56,1.089,z-.173]],.012,wire);
    }
    // Rechteckquerschnitte mit ausgeprägtem Versatz nach hinten.
    const DUCT=.326,duct=[[.843,-1.544,-1.974,.15],[.932,-1.587,-2.057,.182],
      [1.097,-1.693,-2.172,.2],[1.176,-1.822,-2.222,.201]];
    const ductAt=(i,s)=>[k*.464+s*duct[i][3],duct[i][0],duct[i][1]];
    const grille=(u,v,d=0)=>[k*.464+(u-.5)*.398,.85+DUCT*v,-1.996-.226*v+d];
    for(const side of K){
      for(let j=1;j<duct.length;j++){
        const a=ductAt(j-1,side),b=ductAt(j,side),c=grille((side+1)/2,(b[1]-.85)/DUCT),d=grille((side+1)/2,(a[1]-.85)/DUCT);
        quad(trim,a,b,c,d,0x202631);
        if(side===1)quad(trim,a,b,ductAt(j,-side),ductAt(j-1,-side),graphite);
        if(hero)pipe(metal,[a,d],.007,edge,4);
      }
      pipe(trim,[grille((side+1)/2,0),grille((side+1)/2,1)],.014,edge,4);
    }
    quad(trim,ductAt(3,-1),ductAt(3,1),grille(1,1),grille(0,1),graphite);
    quad(trim,grille(0,0,.19),grille(1,0,.19),grille(1,1,.19),grille(0,1,.19),0x020306);
    for(let j=0;j<=4;j++){
      const v=j*.25;
      quad(trim,grille(0,v),grille(1,v),grille(1,v,.197),grille(0,v,.197),0x11151c);
      pipe(metal,[grille(0,v),grille(1,v)],.007,edge,4);
    }
    quad(trim,grille(.5,0),grille(.5,1),grille(.5,1,.2),grille(.5,0,.2),rubber);
    pipe(metal,[grille(.5,0),grille(.5,1)],.006,edge,4);
    if(hero)for(let j=0;j<4;j++)pipe(flux,[grille(.068,.056+j*.25,.152),grille(.932,.056+j*.25,.152)],.006,0x286dab,4);
    if(hero){
      for(const s of K)pipe(trim,[grille((s+1)/2,.05),[k*.464+.174*s,.829,-2.089]],.019,coal,5);
      for(const s of K)box(metal,k*.464+s*.13,.861,-2.092,.014,.014,.012,aluminium);
    }
    box(metal,k*.464,.878,-2.042,.4,.061,.084,edge);
    box(trim,k*.464,.841,-2.081,.411,.043,.042,coal);
    // Kühlleitungen und Verteiler an beiden Seiten der zentralen Kammer.
    for(let i=0;i<q(4,2);i++){
      const x=k*(.232+i*.05);
      pipe(i%2?metal:trim,[[x,.902,-1.71],[x,1.05,-1.552],[x,1.107,-1.35],[x,1.081,-1.235],[x,.98,-1.193]],
        .019,i===1?brass:i===3?steel:wire);
    }
    box(metal,k*.317,1.006,-.971,.225,.224,.237,steel);
    box(trim,k*.317,1.122,-.971,.195,.026,.189,coal);
    for(let j=0;j<4;j++)box(metal,k*.317,1.14,-.919-j*.034,.175,.017,.014,aluminium);
    pipe(metal,[[k*.243,.929,-1.765],[k*.164,1.012,-1.893],[k*.151,1.046,-1.976],[k*.106,1.046,-2.012]],.019,brass);
  }
  for(const [y,r,h,c] of [[.923,.243,.129,coal],[.992,.207,.062,steel],[1.035,.184,.059,graphite],
    [1.076,.204,.031,silver],[1.102,.157,.046,coal],[1.139,.11,.056,edge],[1.175,.124,.022,aluminium],[1.201,.072,.036,rubber]]){
    can(metal,0,y,-1.425,r,h,c,q(24,12));
  }
  for(const [y,r] of [[1.008,.206],[1.11,.16],[1.153,.117]]){
    can(flux,0,y,-1.425,r,.014,blue);
  }
  if(hero)for(let i=0;i<12;i++){
    can(metal,.174*cos(i*PI/6),1.099,-1.425+.174*sin(i*PI/6),.012,.025,brass,6);
  }
  box(metal,0,.928,-1.914,.286,.107,.323,aluminium);
  box(trim,0,.987,-1.914,.249,.031,.298,graphite);
  for(let i=0;i<6;i++)box(metal,0,1.015,-1.8-i*.042,.223,.029,.017,steel);
  box(trim,0,1.137,-.962,.269,.085,.334,coal);
  box(metal,0,1.204,-.918,.167,.077,.153,aluminium);
  box(flux,0,1.218,-.998,.118,.023,.011,blue);
  // Kabelbündel außen, horizontale Lichtleiter und verschraubte Halter.
  for(const k of K){
    const nosePath=[[.01,.383,2.185],[.678,.383,2.185],[.855,.403,2.145],[.926,.438,2.076],[.929,.459,1.79]];
    const backPath=[[.006,.232,-2.17],[.43,.232,-2.17],[.749,.226,-2.132],[.889,.266,-2.072],
      [.952,.42,-1.89],[.966,.671,-1.777],[.964,.829,-1.679],[.901,.932,-1.592],
      [.817,1.003,-1.464],[.765,1.096,-1.249],[.713,1.17,-.996],[.649,1.23,-.815],[.54,1.244,-.739],[.004,1.244,-.739]];
    const pnt=(arr,x,y,z)=>arr.map(p=>[k*(p[0]+x),p[1]+y,p[2]+z]);
    for(const arr of [backPath,nosePath]){
      pipe(metal,pnt(arr,0,0,0),.035,steel);
      const path=arr.map(([x,y,z])=>[k*(x+(x>.8?.033:0)),y+(y>1?.033:0),z+(z<-2?-.035:z>2?.035:0)]);
      pipe(flux,path,.014,blue);
      if(hero)for(let i=1;i<arr.length-1;i++){
        const [x,y,z]=arr[i];
        box(trim,k*x,y,z,.081,.084,.085,graphite);
        box(metal,k*x,y,z,.091,.022,.092,aluminium);
      }
    }
    const cableF=[[.893,.173,.789],[.919,.364,.823],[.934,.518,.843],[.945,.632,.929],
      [.95,.708,1.089],[.949,.719,1.233],[.946,.68,1.432],[.941,.58,1.615],[.935,.514,1.77],[.922,.432,1.826]];
    const cableB=[[.892,.177,-.763],[.931,.32,-.79],[.94,.595,-.796],[.911,.809,-.808],
      [.844,.958,-.87],[.777,1.075,-.94],[.633,1.164,-1.014],[.423,1.112,-1.093]];
    for(const pts of [cableF,cableB]){
      pipe(trim,pnt(pts,0,0,0),.021,wire);
      pipe(metal,pnt(pts,.012,.021,0),.007,brass,4);
      if(hero){
        pipe(trim,pnt(pts,.021,-.006,.009),.006,0xab2815,4);
        pipe(metal,pnt(pts,.023,.005,-.011),.005,steel,4);
        for(let i=1;i<pts.length-1;i+=2){
          const [x,y,z]=pts[i];
          box(metal,k*(x+.006),y,z,.065,.055,.024,aluminium);
          box(trim,k*(x+.043),y,z,.013,.012,.011,coal);
        }
      }
    }
    if(hero){
      for(const [x,y,z] of [[.923,.401,1.932],[.949,.47,-1.903]]){
        box(metal,k*x,y,z,.065,.132,.209,steel);
        box(trim,k*(x+.036),y,z,.011,.094,.174,graphite);
        box(metal,k*(x+.043),y,z,.011,.069,.14,aluminium);
        for(const s of K)box(trim,k*(x+.052),y,z+s*.056,.015,.017,.017,ink);
      }
    }
    // Heckflügel sitzen hinter den Luftschächten, damit nichts kollidiert.
    if(spec.wing>=2){
      const large=spec.wing===4,small=spec.wing===2;
      const y=small?.901:large?1.427:1.168,z=small?-2.17:-2.32,w=large?.998:.89;
      if(small)box(trim,k*.772,.857,-2.061,.144,.123,.21,graphite);
      else {
        pipe(metal,[[k*.751,.853,-1.942],[k*.755,.907,-2.148],[k*.757,y,-2.313]],.026,edge);
        box(trim,k*w,y,z,.019,.156,.255,ink);
      }
      box(large?trim:paint,k*w*.5,y,z,w,.049,small?.082:.171,large?coal:topColor);
    }
  }
  // Innenraum nur in der Detailansicht zeichnen. Kein zusätzlicher
  // Zeichenaufruf und keine transparenten Scheiben im Rennen.
  let doors;
  if(hero){
    const cabin=batch(trim.material);
    const pad=(x,y,z,w,h,d,c,ax=0)=>blob(cabin,[x,y,z],[w,h,d],c,.44,ax,0,12,6);
    box(cabin,0,.238,0,1.658,.072,1.48,coal);
    box(cabin,0,.722,-.717,1.501,.87,.073,rubber);
    box(cabin,0,.677,.669,1.55,.222,.329,0x141920);
    box(cabin,0,.42,.04,.268,.319,1.325,graphite);
    box(cabin,0,.603,.365,.303,.163,.496,coal);
    for(const k of K){
      const x=k*.422;
      pad(x,.396,.014,.243,.082,.326,0x292f37);
      pad(x,.652,-.339,.233,.316,.076,0x30363c,-.229);
      pad(x,1.005,-.443,.151,.093,.076,0x282e34,-.215);
      for(const s of K){
        pad(x+s*.18,.635,-.292,.056,.305,.091,0x171b22,-.229);
        pad(x+s*.181,.446,.013,.059,.059,.255,0x171b22);
      }
      for(let j=0;j<5;j++)box(cabin,x,.474,.03-j*.053,.29,.012,.015,graphite);
      box(cabin,k*.784,.242,.053,.153,.045,1.49,edge);
      box(cabin,k*.775,.265,.042,.087,.009,.844,aluminium);
      for(const z of [-.657,.761])box(cabin,k*.744,.493,z,.153,.433,.064,rubber);
    }
    pad(.406,.786,.58,.218,.088,.154,rubber);
    const steering=(a,r)=>[.406+r*cos(a),.69+r*sin(a),.359+r*.33*sin(a)];
    pipe(cabin,steps(24,0,tau).map(a=>steering(a,.151)),.018,coal);
    for(const a of [0,PI,1.5*PI])pipe(cabin,[steering(a,0),steering(a,.15)],.016,edge,5);
    pad(.406,.686,.35,.066,.044,.023,rubber);
    pipe(cabin,[[.022,.524,.116],[.022,.661,.117]],.012,aluminium);
    pad(.022,.661,.117,.034,.029,.03,coal);
    for(let i=0;i<3;i++){
      const c=[0xff4b23,0x27ecb2,0xf6ad32][i];
      box(cabin,0,.767-i*.045,.475,.25,.041,.045,edge);
      for(let j=0;j<9;j++)box(cabin,.102-j*.025,.766-i*.045,.45,.016,.023,.009,c);
    }
    box(cabin,0,.932,-.662,.292,.36,.065,edge);
    box(cabin,0,.932,-.619,.247,.302,.027,coal);
    for(const [dx,dy] of [[-.088,.117],[.088,.117],[0,-.116]]){
      pipe(cabin,[[0,.927,-.598],[dx,.927+dy,-.598]],.011,0xffd797);
    }
    const inside=cabin.finish(body,"Cockpit");inside.visible=false;
    const lamps=batch(lamp());
    for(const k of K)box(lamps,k*.75,.267,.042,.012,.006,.764,0x54a9fc);
    for(const [dx,dy] of [[-.088,.117],[.088,.117],[0,-.116]])
      pipe(lamps,[[0,.927,-.586],[dx,.927+dy,-.586]],.006,0xffd985);
    for(let i=0;i<3;i++)for(let j=0;j<9;j++)
      box(lamps,.102-j*.025,.766-i*.045,.443,.011,.018,.004,[0xff5132,0x31ffae,0xffb032][i]);
    const instruments=lamps.finish(body,"Instrumente");instruments.visible=false;
    // Positions- und Normalenbereiche einmalig beim ersten Öffnen sichern.
    // Die Ausgangsdaten bleiben unverändert, auch nach vielen Wiederholungen.
    let fraction=0;
    const hingeX=.141*WIDE,hingeY=height(1.228);
    function setHinge(t){
      if(fraction===t)return;
      fraction=t;
      const a=smooth(t)*1.294,c=cos(a),s=sin(a);
      inside.visible=instruments.visible=t>0;
      for(const range of ranges){
        const {material,k,first,last}=range;
        if(!range.geo){
          const g=body.children.find(m=>m!==inside&&m.material===material).geometry;
          range.geo=g;
          range.p=g.attributes.position.array.slice(first,last);
          range.n=g.attributes.normal.array.slice(first,last);
        }
        const {geo,p,n}=range,att=geo.attributes;
        const pos=att.position.array,norm=att.normal.array;
        for(let i=0;i<p.length;i+=3){
          const j=i+first,x=p[i]-hingeX*k,y=p[i+1]-hingeY;
          pos[j]=hingeX*k+c*x-k*s*y;pos[j+1]=hingeY+k*s*x+c*y;
          norm[j]=c*n[i]-k*s*n[i+1];norm[j+1]=k*s*n[i]+c*n[i+1];
        }
        // Nur die Türpunkte neu zur Grafikkarte schicken, wichtig beim Sprung im Rennen.
        for(const a of [att.position,att.normal]){
          if(a.updateRanges.length>8)a.clearUpdateRanges();
          a.addUpdateRange(first,last-first);a.needsUpdate=true;
        }
        geo.boundingSphere=null;geo.boundingBox=null;
      }
    }
    doors={open:false,get amount(){return fraction;},
      step(h,calm){const goal=this.open?1:0;setHinge(calm?goal:unit(fraction+(this.open?1:-1)*min(.06,h)*1.24));},
      // Im Rennen: bei weiten Sprüngen auf, bei der Landung zügig wieder zu.
      flight(h,long){
        this.open=long;
        if(long||fraction>0)setHinge(unit(fraction+(long?3.1:-3.4)*min(.05,h)));
      },
      close(){this.open=false;setHinge(0);}};
    flux.finish(body,"Impulsleitungen");
  }
  return {track:.781*WIDE,len:4.48,w:1.942*WIDE,back:-2.211,pipeX:.585*WIDE,exY:height(.219),
    lampY:height(.709),tailZ:-2.17,tailX:.617*WIDE,hoodY:1.06,hoodZ:1.024,caliper:enamel,doors,
    chronoLight:hero?function(amount,calm){
      const t=calm?0:unit(amount);flux.material.color.setRGB(.86+8*t,1.06+3.4*t,1.22+2.56*t);
    }:null};
};
