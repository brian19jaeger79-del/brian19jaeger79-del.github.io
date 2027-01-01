/* Neon Drift · Ecto-1 / Einsatzwagen von 1984
 * Zusatzmodell für den V49-Karosseriebauer, in Metern mit Front nach +Z.
 * Zeichnet alle Oberflächen lokal, auch die Plaketten und die Innenreflektoren.
 * Nach ND_AUTOS und vor dem ersten Aufruf von catalogue() laden. */
(function(host){
  "use strict";
  const T=host.THREE,A=host.ND_AUTOS;
  if(!A||!T||!host.ND_MODELS) throw Error("Ecto-1 benötigt die V49-Garage.");
  if(A.GARAGE.some(g=>g.key==="ecto1"))return;
  const {PI,cos,sin,abs,pow,sqrt,min,max}=Math,TAU=PI*2;
  const form="ecto1",bodyColor=0xf3f4f0;
  const shape=A.F[form]={r:.379,ax:[-1.855,1.98],fl:.223,style:"kombi",lamp:1.04,
    deck:[[-3.04,.91],[-2.65,1.04],[.7,1.06],[1.44,1.06],[2.65,.982],[3.046,.882]],
    cab:[[-2.87,1.02],[-2.72,1.67],[-2.46,1.797],[-.55,1.81],[.81,1.785],[1.33,1.065]],
    plan:[[-3.08,.88],[-2.76,.995],[-1.88,1.015],[0,1.004],[2.03,1.028],[2.85,1.016],[3.086,.81]]};
  A.L[form]={form,cls:"kombi",c:bodyColor,spokes:8,rim:0xe4e7ed,neon:0,lamp:0xfff8ef};
  const phys=Object.assign({},A.PHYS.kombi,{cls:"Einsatzwagen",mass:1.225,brake:1.094,bite:1.038,yaw:1.014,
    drift:1.185,driftHold:1.16,roll:1.015,pitch:1.062,susp:1.01});
  function meters(p){
    const r=A.response,steer=1/(r.steer(0)*p.bite)+1/(r.turn(0)*p.yaw),returning=1/(r.counter*p.bite)+1/(r.correctYaw*p.yaw);
    return [r.limit,r.inertia(p.mass),1/steer,p.brake,1/(returning+1.79*(1/r.catchRear+1/r.recover)/p.driftHold)];
  }
  const stats=A.GARAGE.map(g=>meters(g.phys));
  const bars=meters(phys).map((v,i)=>{
    const seq=stats.map(a=>a[i]),a=min(...seq,v),b=max(...seq,v);
    return b===a?1:.5+.5*(v-a)/(b-a);
  });
  A.GARAGE.push({key:form,name:"Ecto-1",info:"Einsatzwagen · V8, langer Drift",phys,bars});
  const baseModel=host.ND_MODELS,baseBuild=A.build;
  host.ND_MODELS=function(ctx){return ctx.id===form?coach(ctx):baseModel.apply(this,arguments);};
  A.build=function(m,hero){
    const lean=m.form===form&&hero!==false&&(host.ndIsIPad||host.matchMedia?.("(pointer:coarse)").matches);
    const car=lean?baseBuild.call(this,m,false):baseBuild.apply(this,arguments);
    if(m.form!==form||m.rolling)return car;
    car.phys=phys;
    for(const hub of car.wheels.slice(2))hub.position.x*=.910;
    // Der Dachrahmen ist flacher als der Serienaufbau der Kombis.
    for(const part of car.body.children)if(part.geometry&&!part.userData.glow)part.scale.y*=.966;
    wheels(car,m,hero!==false&&!lean);
    beacons(car,hero!==false);
    // V74 · Die Vorschaukamera skaliert das Wurzelobjekt separat.
    const width=1.10,height=.90;
    car.body.scale.set(width,height,1);
    for(const hub of car.wheels){
      hub.position.x*=width;hub.position.y*=height;hub.userData.y0*=height;
      // Gleicher Radius in Y und Z lässt das Weißwandrad rund abrollen.
      hub.scale.set(width,height,height);
    }
    for(const pool of car.glowPools)pool.scale.x*=width;
    for(const key of ["w","track","tailX","pipeX"])car[key]*=width;
    for(const key of ["exY","lampY","hoodY","r"])car[key]*=height;
    return car;
  };
  // Eine gemeinsame Textur für Frontgitter, Kennzeichen, Tür- und Heckembleme.
  function atlas(){
    const a=document.createElement("canvas");a.width=1024;a.height=1024;
    const c=a.getContext("2d");
    c.lineJoin="round";c.lineCap="round";
    function stroke(p,h,w){c.strokeStyle=h;c.lineWidth=w;c.stroke(new Path2D(p));}
    function paint(p,h){c.fillStyle=h;c.fill(new Path2D(p));}
    function disk(x,y,r,h){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=h;c.fill();}
    const black="#11141a",red="#ed1523",milk="#fffefa";
    c.save();c.scale(2,2);
    c.beginPath();c.arc(128,127,99,0,TAU);c.lineWidth=28;c.strokeStyle=red;c.stroke();
    const ghost="M88 96 C79 84 78 68 84 59 Q74 44 86 33 Q91 30 93 23 Q105 31 112 27 Q125 14 140 21 Q152 23 162 44 Q160 49 170 58 C177 71 177 89 170 97 Q199 97 209 110 Q221 108 224 91 C214 83 216 75 225 75 L231 80 Q236 58 242 68 L242 81 Q255 68 252 83 L248 94 Q254 89 254 98 Q250 113 235 116 Q228 132 206 138 Q188 140 172 126 Q167 134 172 150 Q191 183 165 205 Q145 227 91 215 Q60 208 48 185 Q78 198 88 171 Q69 164 83 132 Q51 151 32 119 Q20 123 12 115 Q-1 116 5 107 Q12 104 17 106 Q-1 95 8 90 L20 96 Q9 82 20 82 L31 93 Q30 81 37 83 Q49 87 46 106 Q60 115 68 100 Q75 92 88 96 Z";
    paint(ghost,milk);stroke(ghost,black,4.2);
    for(const [x,y,r] of [[121,63,.14],[151,60,-.15]]){
      c.save();c.translate(x,y);c.rotate(r);c.beginPath();c.ellipse(0,0,6.1,12,0,0,TAU);c.fillStyle=black;c.fill();c.restore();
    }
    paint("M119 88 Q129 77 147 82 Q157 89 148 105 Q140 118 128 111 Q118 104 119 88Z",black);
    stroke("M79 100 Q91 101 93 93 M168 97 L160 103 M86 131 Q89 121 97 117 M208 110 Q199 116 201 123 M33 97 Q43 102 37 106 M232 94 Q226 97 227 104 M93 168 Q106 161 110 154",black,2.4);
    stroke("M55 203 L203 54",red,27);
    c.restore();
    // Orangefarbenes Nummernschild mit dunkler Prägung.
    c.fillStyle="#ffad15";c.fillRect(526,12,486,246);
    c.lineWidth=5;c.strokeStyle="#202020";c.strokeRect(533,19,472,232);
    c.fillStyle=black;c.textBaseline="middle";c.textAlign="center";
    c.font="bold 175px Arial,sans-serif";c.fillText("ECTO-1",769,124,444);
    c.font="bold 34px Arial,sans-serif";c.fillText("NEW YORK",769,222);
    for(const x of [604,934])for(const y of [29,237])disk(x,y,6,black);
    c.fillStyle="#0d131b";c.fillRect(0,532,1024,490);
    // Doppelter Kühlergrill mit einzeln gefassten, rechteckigen Chromstegen.
    const glint=(x,y,w,h,vertical)=>{
      const q=vertical?c.createLinearGradient(x,0,x+w,0):c.createLinearGradient(0,y,0,y+h);
      for(const [t,h] of [[0,"#151d22"],[.22,"#effaff"],[.44,"#a4b4bf"],[.60,"#15212e"],[.87,"#c5ccd3"],[1,"#303537"]])q.addColorStop(t,h);
      c.fillStyle=q;c.fillRect(x,y,w,h);
    };
    for(let i=0;i<4;i++)glint(0,536+i*157,1024,23,false);
    for(let j=0;j<19;j++)glint(j*56,532,10,490,true);
    for(let j=0;j<19;j++)for(let i=1;i<3;i++){
      const x=j*56+4,y=544+157*i;
      glint(x-10,y-15,20,28,false);
      c.fillStyle="#ffffec";c.fillRect(x-8,y-10,15,4);
    }
    const tx=new T.CanvasTexture(a);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
  }
  function coach(ctx){
    const {spec,hero,curve,f,axles,rear,front,R,K,lerp,mix,add,unit,smooth,steps,q,color,
      C,ink,rubber,steel,silver,white,lit,shade,paint,metal,trim,glass,glassTint,light,
      tail,clear,sheet,blob,line,seam,circle,ribbon,graphic}=ctx;
    const red=0xda1520,deep=0xc40911,black=0x101419,ice=0x91bdde,dark=0x2a333f,mid=0x637787,
      chrome=0xe1e7eb,blue=0x1047aa,milk=0xfff9e8,amber=0xff8616,steelBlue=0x283543,navy=0x13346c;
    const skin=spec.deco?0xffffff:C,sideUV=(u,v,p)=>[.5+p[2]/6.46,p[1]/1.73],
      topUV=(u,v,p)=>[.5+p[0]*.47,.87],picUV=([x,y,w,h])=>(u,v)=>[(x+u*w)/1024,1-(y+h*(1-v))/1024];
    sheet.material.map?.dispose();sheet.material.map=atlas();sheet.material.alphaTest=.43;
    sheet.material.roughness=.36;sheet.material.metalness=.09;
    paint.material.metalness=.22;paint.material.roughness=.244;paint.material.envMapIntensity=.71;
    metal.material.metalness=.87;metal.material.roughness=.185;metal.material.envMapIntensity=1.36;
    glass.material.metalness=.83;glass.material.roughness=.135;glass.material.envMapIntensity=1.26;
    const casting=(bin,p,size,c,e=.24,n=q(12,8),m=q(6,4))=>blob(bin,p,size,c,e,0,0,n,m);
    const pipe=(pts,r=.01,c=chrome,bin=metal,n=q(7,4))=>line(bin,pts,r,c,n);
    const beam=(a,b,r,c,bin=metal,n=q(8,5))=>line(bin,[a,b],r,c,n);
    // Drehteile mit frei wählbarem Querschnitt.
    function spin(bin,p,axis,profile,c,n=q(24,12)){
      bin.patch(n,profile.map((_,i)=>i),(u,i)=>{
        const [dist,r]=profile[i],a=TAU*u,h=r*cos(a),v=r*sin(a);
        return axis===0?add(p,dist,h,v):axis===1?add(p,v,dist,h):add(p,h,v,dist);
      },c);
    }
    function drum(bin,p,axis,l,r,c,n=q(16,8)){
      spin(bin,p,axis,[[-l*.5,.0001],[-l*.5,r*.88],[-.44*l,r],[.44*l,r],[.5*l,r*.9],[.5*l,.0001]],c,n);
    }
    const each=(n,lo,hi,fn)=>steps(n,lo,hi).map(fn);
    const band=(bin,pts,c)=>bin.patch(pts.map((_,i)=>i),1,(i,v)=>mix(pts[i][0],pts[i][1],v),c);
    const cover=(bin,pts,c)=>{for(let i=1;i<pts.length-1;i++)bin.patch(1,1,(u,v)=>mix(pts[0],mix(pts[i],pts[i+1],u),v),c);};
    // Karosserie. Die hinteren Radläufe verschwinden zum Teil unter den Schürzen.
    const waist=curve([[-2.965,.977],[-2.50,1.027],[-1.45,1.035],[-.35,1.024],[.84,1.04],[1.30,1.05],[1.85,1.021],[2.65,.984],[2.99,.926]]);
    const width=curve([[-2.965,.937],[-2.78,1.004],[-1.86,1.018],[-.25,1.002],[1.1,1.013],[1.96,1.036],[2.86,1.031],[2.99,.981]]);
    const sill=z=>.221+.089*pow(abs(z/3),5);
    function lower(z){
      let d=abs(z-front),r=.453;
      if(d<r)return .446+.389*sqrt(1-pow(d/r,2.95));
      if(d<r+.027)return lerp(.446,sill(z),(d-r)/.027);
      d=abs(z-rear);
      if(d<.486)return .279+.057*sqrt(1-pow(d/.486,5));
      if(d<.51)return lerp(.279,sill(z),(d-.486)/.024);
      return sill(z);
    }
    function skinWidth(z,y){
      const t=unit((y-sill(z))/(waist(z)-sill(z)));
      return width(z)-.072*pow(1-t,5)-.056*pow(t,9)+.012*sin(t*PI)
        +.005*Math.exp(-((y-.702)**2)/.0029);
    }
    const flank=(k,z,y,e=0)=>[k*(skinWidth(z,y)+e),y,z];
    const zs=steps(q(56,26),-2.965,2.99);
    for(const z of axles){
      const r=z===front?.453:.486;
      for(let d of K)zs.push(z+d*r,z+d*(r+(z===front?.027:.024)));
      for(let i of steps(q(28,16),-PI/2,PI/2))zs.push(z+r*sin(i));
    }
    const Z=Array.from(new Set(zs.map(v=>+v.toFixed(5)))).sort((a,b)=>a-b);
    const edges=hero?[0,.015,.04,.08,.14,.23,.35,.47,.55,.59,.63,.66,.68,.71,.76,.82,.89,.94,.975,1]:[0,.05,.22,.46,.61,.72,.88,.97,1];
    const W=(z,t)=>width(z)-.056- (.136+.032*smooth((-z-2.4)*2))*t*t+.008*sin(PI*t);
    const zWind=(u,v)=>lerp(1.405-.318*pow(abs(u),3.7),.931-.114*abs(u)**3,v)+.042*sin(PI*v)*(1-.2*u*u);
    const zRear=(u,v)=>lerp(-2.885+.135*abs(u)**4,-2.712+.11*abs(u)**4,v)-.028*sin(PI*v);
    const windowP=(u,v,rear=false)=>{
      let z=(rear?zRear:zWind)(u,v);
      return [u*W(z,v),lerp(waist(z),1.69,v)+.025*v*(1-u*u),z];
    };
    const xc=(k,z,t,offset=0)=>[k*(W(z,t)+offset),lerp(waist(z),1.69,t),z];
    const belly=(u,v,p)=>shade(skin,.43+.57*smooth((p[1]-.17)/.57));
    for(let k of K){
      paint.patch(Z,edges,(z,t)=>flank(k,z,lerp(lower(z),waist(z),t)),belly,sideUV);
      trim.patch(Z,1,(z,v)=>[k*lerp(skinWidth(z,lower(z)),.627,v),lower(z)-.016*v,z],0x13181c);
      paint.patch(Z,[0,.33,.62,.86,1],(z,t)=>[k*(width(z)-.056-.179*t),waist(z)+.014*sin(t*PI)-.015*t,z],skin,sideUV);
      const points=(a,b,h,off=.006,n=q(40,18))=>each(n,a,b,z=>flank(k,z,typeof h==="function"?h(z):h,off));
      for(const [a,b] of [[-2.91,-2.363],[-1.344,1.5],[2.458,2.91]]){
        pipe(points(a,b,z=>sill(z)+.022,.003,6),.009,silver);

      }
      for(const [z,r] of [[front,.453],[rear,.486]]){
        const p=Z.filter(v=>abs(v-z)<r+.028).map(v=>flank(k,v,lower(v)+.012,.003));
        pipe(p,.013,chrome);
        trim.patch(1,1,(u,v)=>[k*.607,.163+.703*v,z+(2*u-1)*.471],0x090c12);
        const shadeArc=each(24,0,PI+PI*.18,t=>[k*.727,.346+.483*sin(t),z+.462*cos(t)]);
        ribbon(trim,shadeArc,-k*.36,0,0,black);
      }
      // Knickkante über den Vorderrädern, chromgefasste Schweller und Türen.
      pipe(points(-2.94,1.135,z=>waist(z)-.025),.012,chrome);
      pipe(points(1.09,2.959,z=>waist(z)-.048,.002,24),.012,chrome);
      for(const z of [-1.174,-.097,1.089]){
        seam(each(16,sill(z)+.035,waist(z)-.02,y=>flank(k,z+(1.089===z?-.06*smooth((.51-y)*4):.007*sin(y*5)),y,.003)),.0043,0x535054);
      }
      for(const z of [-1.012,.003]){
        casting(trim,flank(k,z,.926,.008),[.014,.024,.094],steelBlue,.54);
        casting(metal,flank(k,z,.937,.021),[.022,.016,.085],chrome,.39);
        drum(metal,flank(k,z-.12,.897,.009),0,.017,.017,chrome,10);
      }
      if(hero){
        pipe(points(-1.28,-.056,.486,.003,12),.003,0xabb7bd);
        for(let i=0;i<5;i++){
          let z=1.315-i*.036;beam(flank(k,z,.551,.006),flank(k,z-.016,.639,.004),.006,chrome);
        }
      }
      // Gewölbte Seitenfenster, jedes Feld sitzt zwischen eigenen Karosseriesäulen.
      function cab(u,v,e=0){
        let z=lerp(zRear(1,v),zWind(1,v),u);return xc(k,z,v,e);
      }
      paint.patch(32,10,(u,v)=>cab(u,v,-.009),skin,sideUV);
      const glassFields=[[.023,.346],[.380,.704],[.727,.943],[.951,.992]];
      for(let j=0;j<glassFields.length;j++){
        const [a,b]=glassFields[j];
        const surface=(u,v)=>{let r=(.011*(1-sqrt(1-pow(abs(2*v-1),6))));
          let z=lerp(zRear(1,v),zWind(1,v),lerp(a+r,b-r,u));
          if(j!==0)z+=v*.142*(1-u);if(j!==3)z+=v*.142*u;
          return xc(k,z,v,.006+.007*sin(u*PI)*sin(v*PI));
        };
        function panel(u,v){return surface(u,.056+.867*v);}
        glass.patch(q(11,6),[0,.038,.12,.33,.68,.89,.957,1],panel,(u,v)=>shade(0x243341,.56+.74*v));
        const outline=[...each(10,0,1,u=>panel(u,0)),...each(10,.1,1,v=>panel(1,v)),...each(10,.9,0,u=>panel(u,1)),...each(10,.9,0,v=>panel(0,v))];
        pipe(outline,.020,dark,trim);pipe(outline.map(p=>add(p,k*.014,0,0)),.011,chrome);
        if(hero)pipe(each(10,0,1,u=>add(panel(u,.945),k*.008,0,0)),.004,mid);
      }
      for(let j of [.3625,.715]){
        const edge=each(10,0,1,v=>{let p=cab(j,v,.001);p[2]+=.14*v;return p;});
        seam(edge,.005,0x5d6571);
      }
      pipe(each(30,0,1,u=>cab(u,.021,.012)),.019,chrome);
      pipe(each(30,0,1,u=>cab(u,.994,.023)),.021,chrome);
      if(spec.deco===undefined||spec.deco===null){
        const size=.487;
        sheet.patch(20,22,(u,v)=>flank(k,.495-k*size*(u-.5),.639+size*(v-.5),.006),white,picUV([0,0,512,512]));
      }
    }
    for(const k of K){
      const zp=rear;
      pipe([flank(k,zp-.509,.304,.005),flank(k,zp-.495,.470,.005),flank(k,zp-.46,.49,.006),flank(k,zp+.458,.49,.006),flank(k,zp+.49,.466,.005),flank(k,zp+.501,.307,.005)],.004,steelBlue,trim,4);
      if(k<0)continue;
      const d=flank(k,zp-.602,.761,.009);
      drum(metal,d,0,.077,.045,chrome,12);
      if(hero)pipe([d,add(d,.063,.096,.042),add(d,.063,.47,.38),add(d,-.06,.883,.78),[.64,2.223,.16]],.004,black,trim,4);
      casting(metal,add(d,0,.08,0),[.023,.069,.025],silver,.52,8,4);
    }
    casting(trim,[0,.235,.025],[.739,.103,2.91],black,.18);
    // Motorhaube und Spanten vor der gewölbten Panorama-Scheibe.
    function bonnet(u,v){
      const z=lerp(zWind(u,0),2.994-.062*abs(u)**5,v);
      const accent=.061*Math.exp(-(((abs(u)-.785)/.137)**2))+.014*Math.exp(-((u/.075)**2));
      return [u*(width(z)-.056+.043*v),waist(z)+(.05*(1-u*u)+accent)*smooth(v*6)-.065*v**9,z];
    }
    paint.patch(q(52,26),q(19,10),bonnet,skin,topUV);
    // Die Haube ist symmetrisch. Auch die linke Hälfte bis zum Kotflügel schließen.
    paint.patch(q(52,26),q(19,10),(u,v)=>bonnet(-u,v),skin,topUV);
    for(const k of K){
      let edge=each(30,0,1,v=>bonnet(k,v));ribbon(paint,edge,k*.034,-.087,0,C);
      seam(each(28,0,1,v=>add(bonnet(.708*k,v),0,.002,0)),.0047,0x384554);
      pipe(each(19,.03,.976,v=>bonnet(.834*k,v)),.008,chrome);
      beam(add(bonnet(.82*k,.78),0,.01,0),add(bonnet(.82*k,.93),0,.027,0),.014,chrome);
      const base=bonnet(.875*k,.135);
      if(k<0)beam(base,add(base,0,.115,0),.012,chrome);
      if(k<0){
        drum(metal,add(base,0,.124,0),2,.072,.073,chrome);
        drum(glass,add(base,0,.124,-.04),2,.01,.061,ice);
      }
      const mirror=flank(k,.958,1.046,.01);
      beam(mirror,add(mirror,k*.114,.077,-.026),.019,chrome);
      drum(metal,add(mirror,k*.119,.112,-.029),2,.055,.065,chrome);
      drum(glass,add(mirror,k*.119,.112,-.058),2,.006,.056,ice);
      if(hero&&k<0)beam(add(base,0,.087,0),add(base,k*.048,.76,-.07),.003,chrome);
    }
    for(let end of [false,true]){
      const surf=(u,v)=>windowP(u*2-1,end?.085+v*.824:v,end);
      if(end)for(let k of [0,1]){
        paint.patch(28,4,(u,v)=>add(windowP(u*2-1,k?1-.092*v:v*.085,true),0,0,-.013),skin,sideUV);
      }
      glass.patch(q(42,22),q(15,9),surf,(u,v)=>shade(0x283641,.57+.8*v));
      for(let v of [0,1]){
        const pts=each(42,0,1,u=>surf(u,v));
        pipe(pts,.026,dark,trim);pipe(pts.map(p=>add(p,0,.004,end?-.017:.017)),.017,chrome);
      }
      for(let k of K){
        const path=each(16,0,1,v=>windowP(k,v,end));
        pipe(path,end?.067:.041,C,paint,9);
        pipe(path.map(p=>add(p,.025*k,0,end?-.032:.026)),.016,chrome);
      }
    }
    // Innenkante und Spiegel auf der gewölbten Panorama-Scheibe.
    if(hero){
      beam([0,1.707,.98],[0,1.623,1.044],.009,black,trim);
      casting(trim,[0,1.603,1.063],[.139,.036,.022],0x172231,.29);
      pipe(each(16,-.952,.952,u=>add(windowP(u,.943),0,.003,.007)),.014,0x1f2c37,trim);
    }
    // Dach mit umlaufender Regenrinne und geprägten Längssicken.
    function roof(u,v){
      const z=lerp(zRear(u,1)-.014,zWind(u,1)+.022,v);
      const edge=abs(u),h=.118*sqrt(max(0,1-pow(edge,7)))*sqrt(max(0,1-pow(abs(v*2-1),12)));
      return [u*(W(z,1)+.021),1.69+.026*(1-u*u)+h,z];
    }
    paint.patch(steps(q(46,20),-1,1),q(44,23),roof,skin,topUV);
    for(const k of K){
      pipe(each(28,0,1,v=>roof(k,v)),.022,C,paint);
      pipe(each(24,0,1,v=>add(roof(k,v),.018*k,-.004,0)),.012,chrome);
      if(hero)for(let y of [.37,.64])pipe(each(24,.07,.92,v=>roof(y*k,v)),.007,C,paint);
      if(hero){
        let a=windowP(k*.28,.033),b=windowP(k*.79,.09);
        beam(add(a,0,0,.021),add(b,0,0,.034),.009,dark,trim);
        pipe(each(20,.055,.887,x=>add(windowP(x*k,.105-.051*x),0,.015,.027)),.008,black,trim);
      }
    }
    // Frontmaske, Doppelscheinwerfer und verchromte Stoßstangen.
    const fp=x=>3.035-.098*abs(x)**2;
    paint.patch(steps(34,-1,1),8,(u,v)=>mix([u*.954,.326,fp(u)-.092],bonnet(u,1),v),skin,sideUV);
    const grill=(u,v)=>{
      let x=(u-.5)*1.36;return [x,.629+.184*v-.028*(1-abs(x))*(1-v)+.014*x*x,fp(x)+.013];
    };
    sheet.patch(24,6,grill,white,picUV([0,532,1024,490]));
    for(let i=0;i<2;i++){
      const path=each(30,0,1,u=>grill(u,i));
      pipe(path,.025);pipe(path.map(p=>add(p,0,i?.041:-.039,-.005)),.009,chrome);
    }
    const valance=each(32,-1,1,x=>[x,.552+.030*abs(x)**3,fp(x)+.042]);
    pipe(valance,.035,chrome,metal,12);
    for(let k of K){
      let z=fp(.464)+.055;
      casting(metal,[k*.464,.695,z],[.031,.102,.056],chrome,.51,10,6);
      if(hero)casting(light,[k*.464,.667,z+.052],[.023,.026,.008],0xe8c176,.4,8,4);
    }
    sheet.patch(24,5,(u,v)=>{let x=(u-.5)*1.568;return [x,.348+.181*v,fp(x)+.021];},white,picUV([0,532,1024,490]));
    pipe(valance.map(p=>add(p,0,-.243,-.011)),.076,chrome,metal,12);
    pipe(valance.map(p=>add(p,0,-.188,0)),.025,silver);
    const vshape=[[-.206,.944,3.012],[0,.895,3.029],[.206,.944,3.012]];
    pipe(vshape,.009,chrome);
    casting(metal,[0,.949,3.003],[.045,.019,.016],chrome,.39);
    for(const k of K){
      let z0=fp(.825);
      casting(paint,[k*.86,.892,2.911],[.172,.067,.145],C,.42,16,6);
      casting(trim,[k*.827,.479,2.856],[.192,.076,.184],ink,.37,12,4);
      casting(metal,[k*.809,.735,z0],[.225,.154,.095],chrome,.57);
      casting(trim,[k*.809,.735,z0+.026],[.215,.137,.089],black,.69);
      for(const x of [.708,.917]){
        const p=[k*x,.745,fp(x)+.101];
        spin(metal,p,2,[[-.081,.105],[-.012,.114],[.008,.111],[.019,.098],[.019,.089],[-.004,.084]],chrome,28);
        spin(trim,p,2,[[.016,.093],[.021,.088],[.023,.081]],black,24);
        spin(light,p,2,[[.017,.084],[.034,.061],[.04,.001]],shade(lit,.91),24);
        spin(clear,p,2,[[.023,.089],[.038,.066],[.045,.001]],ice);
        if(hero)for(let i=-4;i<=4;i++){
          const x=i*.016,h=sqrt(.00674-x*x);
          pipe([add(p,x,-h,.025),add(p,x,0,.043-x*x*2.7),add(p,x,h,.025)],.0026,silver,metal,4);
        }
        let b=add(p,0,-.39,.024);
        spin(metal,b,2,[[-.162,.11],[-.06,.124],[.016,.119],[.051,.095],[.042,.086],[.011,.068]],chrome);
        drum(trim,add(b,0,0,.018),2,.046,.078,ink);
        drum(metal,add(b,0,0,.039),2,.021,.055,mid);
        drum(light,add(b,0,0,.053),2,.009,.046,x>.8?0x837f73:0x534e49);
      }
      const corner=[[k*.91,.517,3.008],[k*1.009,.522,2.978],[k*1.038,.522,2.87],[k*1.036,.505,2.65],[k*1.019,.493,2.49]];
      if(hero)for(let j=0;j<8;j++){
        const z=2.557+.051*j;
        beam([k*1.039,.376,z],[k*1.049,.493,z+.002],.005,steel,metal,4);
      }
      pipe(corner,.039,chrome);pipe(corner.map(p=>add(p,0,-.152,-.036)),.032,chrome);
      band(metal,corner.map(p=>[p,add(p,0,-.17,-.036)]),steel);
      casting(metal,[k*.214,.346,3.084],[.031,.126,.056],chrome,.44);
      pipe([[.67*k,.851,3.012],[.52*k,.847,3.044],[.21*k,.845,3.067],[0,.857,3.073]],.012);
    }
    // Heckklappe und die ausladenden Flossen des 59er Modells.
    function hatch(x,y,d=0){return [x,y,-2.899+.13*abs(x)**4-d-.027*sin(y*PI)];}
    paint.patch(steps(28,-.85,.85),10,(x,v)=>hatch(x,lerp(.323,1.041,v)),skin,sideUV);
    const plate=[527,13,483,243];
    for(const k of K){
      const path=each(16,.348,1.019,h=>hatch(.61*k,h,.008));
      pipe(path,.008,0x444648,trim);pipe(path.map(p=>add(p,.013*k,0,-.002)),.01);
      pipe([hatch(k*.612,.364,.01),hatch(.41*k,.34,.01),hatch(0,.34,.01)],.007,dark,trim);
      const rib=each(18,0,1,v=>windowP(k*.724,v,true));
      pipe(rib,.03,C,paint);
      paint.patch(8,10,(a,v)=>add(windowP(k*(.72+a*.28),v,true),0,0,-.023),C);
      // Die Flosse schwingt nach hinten außen. Die waagerechte Rippe läuft bis in die Türleiste.
      const finTop=[[-3.19,1.201,1.277],[-3.00,1.154,1.273],[-2.81,1.094,1.258],[-2.346,1.016,1.192],[-1.88,.991,1.088],[-1.365,.961,1.056],[-.103,.968,1.047],[.981,.977,1.059]];
      const finFoot=[[-2.978,1.004,.674],[-2.863,1.033,.748],[-2.686,1.051,.788],[-2.34,1.055,.867],[-1.87,1.051,.929],[-1.362,1.044,.956],[-.103,1.004,.974],[.981,.999,1.021]];
      const shoulder=[[-3.016,1.072,1.012],[-2.90,1.088,1.026],[-2.755,1.075,1.023],[-2.34,1.061,1.005],[-1.867,1.049,.994],[-1.367,1.039,1.004],[-.103,.999,1.018],[.981,1.006,1.042]];
      const xyz=([z,x,y])=>[k*x,y,z],T=finTop.map(xyz),B=finFoot.map(xyz),M=shoulder.map(xyz);
      const inner=T.map((p,i)=>add(p,-k*(i<4?.053:.015),-.017,.003));
      const root=T.map((p,i)=>i<3?[.703*k,.999,-2.899+.018*i]:[.899*k,1.013,p[2]]);
      band(trim,T.map((p,i)=>[p,M[i]]),red);
      band(trim,M.map((p,i)=>[p,B[i]]),red);
      band(trim,inner.slice(0,5).map((p,i)=>[p,root[i]]),deep);
      band(metal,inner.map((p,i)=>[p,T[i]]),silver);
      band(trim,B.map((p,i)=>[p,add(p,-.142*k,-.004,.025)]),red);
      pipe(T,.012,chrome);pipe(B,.008,chrome);
      cover(trim,[T[0],root[0],M[0]],deep);
      cover(trim,[root[0],M[0],add(M[0],-.082*k,0,-.013),[.748*k,.989,-2.904]],red);
      cover(trim,[M[0],root[0],[k*.755,.557,-2.968],B[0]],red);
      pipe([T[0],M[0],B[0]],.02,chrome);
      const blade=[[1.079,1.032,-3.012],[1.104,1.029,-2.95],[1.093,1.026,-2.824],[1.080,1.022,-2.62],[1.065,1.015,-2.33]];
      const spear=blade.map(([x,y,z])=>[x*k,y,z]);
      spin(metal,spear[0],2,[[-.032,.071],[.063,.079],[.201,.064],[.414,.038],[.687,.002]],chrome,14);
      // Hintere Doppelraketen und der große verchromte Leuchtentopf darunter.
      for(let i=0;i<2;i++){
        const p=[k*(.948+.129*i),1.032,-3.016+.007*i];
        spin(metal,p,2,[[-.042,.062],[-.028,.063],[.057,.064],[.16,.052],[.309,.008]],chrome);
        spin(tail,p,2,[[.004,.057],[-.041,.061],[-.119,.046],[-.189,.022],[-.204,.004]],(u,v)=>shade(0xef0b1c,.43+.37*(v===2)+.16*sin(TAU*u*6)**2),q(28,12));
        spin(clear,p,2,[[.001,.062],[-.052,.063],[-.13,.043],[-.207,.002]],red);
        pipe(each(24,0,TAU,a=>add(p,.06*sin(a),.06*cos(a),-.029)),.006);
      }
      const b=[.876*k,.485,-2.986];
      casting(metal,[.874*k,.49,-2.853],[.189,.217,.146],chrome,.7);
      spin(metal,b,2,[[.172,.191],[.069,.204],[-.02,.191],[-.072,.166],[-.081,.133],[-.072,.124],[.014,.109]],chrome,32);
      spin(trim,b,2,[[.01,.115],[-.042,.119],[-.052,.101],[-.052,.004]],ink,26);
      spin(metal,b,2,[[-.044,.092],[-.073,.089],[-.078,.075],[-.054,.068]],silver,22);
      casting(metal,add(b,0,0,-.058),[.092,.074,.016],silver,.56,16,6);
      casting(trim,add(b,0,0,-.074),[.081,.059,.009],0x38414c,.52);
      casting(light,add(b,0,0,-.082),[.071,.053,.012],0xb0a491,.62);
      if(hero)for(let i=-4;i<=4;i++)beam(add(b,i*.012,-.041,-.095),add(b,i*.012,.041,-.095),.0025,steel,metal,4);
      beam([k*.937,.319,-2.971],[k*1.004,.201,-3.034],.034,silver);
      beam([k*.795,.329,-2.967],[k*.988,.242,-3.022],.055,silver);
      if(k>0)drum(metal,[.729,.706,-2.939],2,.063,.045,silver,16);
      drum(metal,[k*.676,.296,-3.01],2,.162,.062,chrome);
      drum(trim,[k*.676,.296,-3.098],2,.022,.05,black);
      // Abgerundete Ecken, geschwungener Übergang von der Flosse zur Klappe.
      paint.patch(12,9,(u,v)=>{
        const y=.354+.645*v,x=.728+.292*sin(u*PI*.5);
        return mix(hatch(k*.728,y),flank(k,-2.61,y),u).map((a,i)=>i===0?k*x:i===2?a-.163*sin(u*PI):a);
      },skin,sideUV);
      pipe([[k*.645,.384,-2.946],[k*.813,.335,-2.988],[k*.977,.338,-2.958],[k*1.023,.336,-2.65],[k*.998,.313,-2.432]],.037,chrome);
    }
    casting(metal,[0,.36,-2.983],[.821,.115,.115],chrome,.34,24,8);
    const rearB=each(26,-.77,.77,x=>hatch(x,.333+.025*x*x,.079));
    pipe(rearB,.096,chrome,metal,12);pipe(rearB.map(p=>add(p,0,.09,-.019)),.014,chrome);
    pipe(rearB.map(p=>add(p,0,-.067,-.061)),.012,steel);
    for(const k of K){
      let z=k>0?3.13:-3.105,y=k>0?.344:.351;
      casting(metal,[0,y,z],[.201,.113,.025],chrome,.225);
      graphic(k,.347,.176,y,z+k*.028,plate);
    }
    if(spec.deco==null)sheet.patch(17,19,(u,v)=>hatch((.5-u)*.532,.751+.522*(v-.5),.008),white,picUV([0,0,512,512]));
    casting(metal,[.459,.956,-2.92],[.092,.014,.028],chrome,.28);
    if(hero)for(let j=0;j<12;j++){
      const y=.6+.029*j;
      pipe([hatch(-.522,y,.006),hatch(-.392,y,.009)],.006,0x7d838a,trim,4);
    }
    if(spec.wing>=2){
      const z=-2.865,y=spec.wing===2?1.77:spec.wing===3?1.87:1.955;
      for(let k of K)beam([k*.53,1.73,z+.24],[k*.53,y,z],.02,dark);
      casting(metal,[0,y,z],[spec.wing===4?1.003:.876,.024,.131],spec.wing===4?ink:silver,.33);
    }
    // Träger, Blaulichtbalken, Signalhörner, verkabelte Geräte.
    const rack=0x1c2226,dull=0x424a51,green=0xc0d4ae;
    for(const k of K){
      let x=k*.63;
      pipe([[x,1.825,-2.36],[x,1.992,-2.32],[x,1.994,-2.265],[x,1.994,.655],[x,1.825,.762]],.038,rack,trim);
      for(const z of [-2.235,-1.29,-.29,.523]){
        pipe([[.726*k,1.705,z],[.687*k,1.905,z],[x,1.985,z],[k*.413,1.986,z]],.022,rack,trim);
        casting(metal,[x,1.948,z],[.049,.037,.103],silver,.3,8,4);
      }
      pipe([[x,1.99,-1.96],[x,2.185,-1.96],[x,2.21,-1.93],[x,2.21,.186],[x,2.18,.23],[x,1.99,.23]],.021,rack,trim);
      for(let z of [-1.805,-.975,.071]){
        beam([x,1.986,z],[x,2.227,z],.017,black,trim);
      }
      // Links zwei kurze gelbe Speicher. Rechts ein langer, hellgrüner Tank.
      if(k<0){
        const y=2.103,x=-.542;
        spin(trim,[x,y,-.929],2,[[-.912,.006],[-.899,.097],[-.844,.134],[-.804,.149],[.784,.149],[.824,.128],[.866,.056],[.872,.017]],green,q(20,12));
        for(const z of [-1.631,-.935,-.17]){
          drum(trim,[x,y,z],2,.039,.155,rack,12);
          if(hero)casting(metal,[x-.15,y,z],[.012,.013,.028],silver,.3,6,3);
        }
        drum(metal,[x,y,-.036],2,.109,.04,steel);
        pipe([[x,y,-.036],[x,2.251,.09],[x+.233,2.334,.11],[x+.261,2.279,-.013]],.02,rack,trim);
      }else{
        for(let z of [-1.284,-.498]){
          const x=.604,y=2.127;
          spin(trim,[x,y,z],2,[[-.248,.004],[-.226,.064],[-.18,.098],[.174,.098],[.201,.086],[.225,.056],[.228,.007]],0xeec449,q(16,10));
          for(let d of K){
            drum(trim,[x,y,z+.145*d],2,.031,.102,black,14);
            drum(metal,[x,y,z+.226*d],2,.024,.024,steel,10);
            if(hero)for(let y0 of [-.041,.006,.054])
              beam([.699,2.119+y0,z+.049*d],[.706,2.121+y0,z+.08*d],.005,black,trim,4);
          }
          beam([x-.02,2.01,z-.25],[x+.03,2.225,z+.24],.014,rack,trim);
        }
        for(const z of [-1.49,-.746,.038])
          beam([.642,1.975,z],[.658,2.219,z-.36],.016,black,trim);
      }
      for(const z of [-2.147,.617]){
        drum(metal,[k*.51,2.002,z],2,.256,.108,chrome,16);
        drum(trim,[k*.51,2.002,z+(z>0?.134:-.134)],2,.025,.089,blue,16);
        drum(light,[k*.51,2.002,z+(z>0?.15:-.15)],2,.012,.071,0x2376d5,16);
      }
    }
    for(const z of [-2.15,-1.893,-1.522,-.758,-.254,.306,.57]){
      beam([-.644,1.978,z],[.644,1.978,z],.025,rack,trim);
    }
    casting(metal,[0,2.013,-.837],[.46,.061,1.039],steel,.21);
    for(const z of [-2.276,.61]){
      casting(metal,[0,2.147,z],[.749,.036,.145],silver,.26);
      casting(trim,[0,2.221,z],[.747,.079,.151],0x143986,.335,20,8);
      casting(glass,[0,2.253,z],[.721,.048,.144],0x1b50a9,.33);
      casting(metal,[0,2.232,z],[.232,.08,.157],silver,.19);
      for(let k of K){
        const x=k*.51;
        for(let i=0;i<2;i++)drum(light,[x+.18*(i-.5),2.235,z],1,.106,.067,0x1260a9,10);
        if(hero){
          beam([.258*k,2.273,z+Math.sign(z)*.127],[.69*k,2.273,z+Math.sign(z)*.127],.005,0x94bbfb,trim,4);
          beam([.235*k,2.172,z+Math.sign(z)*.152],[.725*k,2.172,z+Math.sign(z)*.152],.006,black,trim,4);
        }
      }
      if(hero)for(let i=0;i<12;i++){
        const x=-.205+i*.037;
        beam([x,2.181,z+Math.sign(z)*.158],[x,2.292,z+Math.sign(z)*.158],.007,dull,trim,4);
      }
    }
    for(let k of K){
      let p=[.226*k,2.332,.079];
      spin(metal,p,2,[[-.356,.009],[-.306,.058],[.033,.046],[.127,.074],[.23,.135],[.253,.134],[.24,.104],[.16,.06]],chrome);
      drum(trim,add(p,0,0,.203),2,.008,.088,k>0?0x8e111b:black);
      drum(metal,add(p,0,0,.224),2,.054,.039,steel,10);
      beam(add(p,0,-.309,-.12),add(p,0,-.023,-.117),.022,silver);
    }
    // Kastenaufbau, Kühlrippen und Kabelbaum.
    casting(trim,[.062,2.151,-.746],[.369,.166,.576],0xd4d8ca,.209);
    casting(metal,[.062,2.325,-.746],[.374,.029,.589],silver,.28);
    casting(trim,[.072,2.19,-1.501],[.287,.186,.157],steelBlue,.33);
    if(hero)for(let i=0;i<10;i++){
      let z=-.43-i*.078;
      for(let k of K)beam([.062+.37*k,2.109,z],[.062+.37*k,2.234,z],.012,black,trim,4);
    }
    for(let i=0;i<5;i++){
      const n=-.19+i*.09;
      pipe([[n,2.218,-1.662],[n,2.278,-1.829],[n,2.363,-1.83],[n,2.425,-1.618],[n,2.393,-1.478],[n,2.365,-1.237]],.014,i===4?0xbb683c:rack,trim);
      if(hero)drum(metal,[n,2.218,-1.675],2,.068,.025,silver,8);
    }
    // Weißer Sockel, langer Peilarm und halbrunde Empfangskuppel.
    const mast=[.03,2.411,-.466];
    spin(trim,mast,1,[[-.082,.139],[.029,.138],[.046,.102],[.159,.078],[.198,.054]],milk,18);
    drum(metal,add(mast,0,.111,0),1,.023,.088,silver);
    const hinge=[.03,2.632,-.466];
    casting(trim,hinge,[.103,.069,.069],red,.27);
    beam(hinge,add(hinge,-.05,-.008,-.791),.034,red,trim,10);
    drum(metal,add(hinge,-.025,-.004,-.354),2,.058,.039,0xf6d8ad,10);
    if(hero)beam(add(hinge,-.022,.025,-.02),add(hinge,-.058,.011,-.772),.005,0xff8673,trim,4);
    drum(trim,[-.021,2.389,-.992],1,.075,.212,0xa12723);
    casting(trim,[-.021,2.428,-.992],[.19,.162,.188],milk,1,18,8);
    casting(trim,[.24,2.346,-1.498],[.182,.135,.239],rack,.33);
    if(hero)for(let i=0;i<6;i++)beam([.43,2.264+i*.026,-1.616],[.43,2.264+i*.026,-1.396],.006,steel,metal,4);
    // Auf dem Heckträger sitzt der nach hinten ragende, gestreifte Messkopf.
    const stem=[-.344,2.274,-1.674];
    pipe([add(stem,0,-.254,0),stem,add(stem,0,.331,-.031),add(stem,0,.335,-.259)],.027,rack,trim);
    for(let d of [-1,1])beam(add(stem,d*.19,-.072,-.021),add(stem,0,.258,-.029),.014,black,trim);
    const receiver=add(stem,0,.336,-.286);
    beam(add(receiver,0,0,.116),receiver,.022,silver);
    for(let j=0;j<5;j++)drum(trim,add(receiver,0,j*.044,0),1,.045,.089,j%2?0xb52532:milk,16);
    casting(trim,add(receiver,0,.197,0),[.089,.065,.089],milk,.89,16,6);
    // Zwei gewellte Schläuche folgen dem Fensterholm und biegen in den Kotflügel.
    const route=[[.488,2.05,-1.212],[.745,2.014,-1.222],[.895,1.951,-1.261],[.965,1.826,-1.291],[.998,1.511,-1.329],[1.046,1.192,-1.353],[1.091,1.044,-1.401],[1.112,.87,-1.509],[1.106,.788,-1.541],[1.083,.734,-1.527],[.993,.724,-1.478]];
    for(let side of K){
      let curve=new T.CatmullRomCurve3(route.map(([x,y,z],i)=>new T.Vector3(x,y,z+side*(i<9?.061:.052))));
      let segments=steps(q(66,22)).map(v=>curve.getPoint(v).toArray());
      pipe(segments,.056,side>0?0x14469a:0x15458c,trim,q(10,6));
      if(hero)for(let i=3;i<segments.length-3;i++){
        const a=segments[i],b=mix(a,segments[i+1],.22);
        beam(a,b,.0585,0x183f7f,trim,6);
      }
      drum(metal,[1.026,.722,-1.478+side*.052],0,.055,.062,steel);
      for(const u of [.292,.681]){
        const a=curve.getPoint(u-.01),b=curve.getPoint(u+.009);
        beam(a.toArray(),b.toArray(),.063,0xe6e1d5,trim,10);
      }
    }
    // Leiter, sechs Sprossen und separates graues Kabel auf der Beifahrerseite.
    const rails=[[-1.056,.501],[-1.121,.525],[-1.122,.931],[-1.113,1.476],[-1.034,1.846],[-.941,2.076],[-.813,2.244],[-.646,2.282],[-.446,2.245]];
    const lean=y=>-.162*(y-.525)-.076*max(0,y-1.6);
    for(let z of [-1.633,-1.237]){
      const pts=rails.map(([x,y])=>[x,y,z+lean(y)]);
      pipe(pts,.021,black,trim,8);
      beam([-1.119,1.208,z+lean(1.208)],[-.956,1.203,z+lean(1.208)],.018,dark);
    }
    for(let [x0,y0] of [[-1.121,.526],[-1.123,.849],[-1.118,1.161],[-1.112,1.474],[-1.045,1.798],[-.939,2.077],[-.797,2.246]]){
      const z=lean(y0);
      beam([x0,y0,-1.633+z],[x0,y0,-1.237+z],.018,black,trim);
      if(hero)beam([x0-.003,y0+.016,-1.619+z],[x0-.003,y0+.016,-1.246+z],.004,steel);
    }
    const wire=[[-.409,2.27,-1.929],[-.752,2.309,-2.059],[-.889,2.121,-2.124],[-.936,1.869,-2.146],[-1.007,1.478,-2.171],[-1.048,1.196,-2.181],[-1.088,.856,-2.073],[-1.004,.851,-2.07]];
    pipe(wire,.018,steel,trim,8);drum(metal,[-1.058,.852,-2.06],0,.148,.033,silver,10);
    // Stroboskop vorne links.
    beam([.784,1.055,1.306],[.85,1.182,1.265],.022,chrome);
    drum(metal,[.85,1.221,1.27],2,.121,.092,silver);
    drum(trim,[.85,1.221,1.343],2,.036,.082,blue);
    casting(light,[.85,1.221,1.367],[.072,.072,.022],0x1247a0,1);
    return {track:.853,len:6.34,w:2.182,back:-3.104,pipeX:.676,exY:.296,
      lampY:.998,tailZ:-3.191,tailX:.992,hoodY:1.375,hoodZ:1.378,caliper:0x973623};
  }
  // Weißwand und verchromte Radkappe drehen zusammen mit den V49-Radnaben.
  function wheels(car,initial,hero){
    const original=car.replaceWheels,slots=[],baseRadius=car.r;
    function mount(spec){
      if((spec.spokes??8)!==8)return;
      const p=[],col=[],ix=[],n=hero?48:24,s=hero?1:baseRadius/.329;
      const rim=spec.rim??0xc8d3dd;
      function section(contour,h){
        for(let i=0;i<contour.length;i++){
          const [x,r]=contour[i],c=new T.Color(typeof h==="function"?h(i):h);
          for(let j=0;j<=n;j++){
            let a=TAU*j/n,k=p.length/3;
            p.push(x*s,r*cos(a)*s,r*sin(a)*s);
            col.push(c.r,c.g,c.b);
            if(i&&j)ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
          }
        }
      }
      section([[.117,.287],[.122,.281],[.124,.260],[.123,.238],[.121,.226]],0xf4f3e7);
      section([[.118,.224],[.13,.221],[.134,.208],[.128,.195],[.133,.182],[.141,.163],[.136,.141],
        [.131,.138],[.15,.09],[.151,.079],[.143,.07],[.15,.058],[.159,.038],[.161,.0001]],
        i=>i===3||i===7||i===10?0x445661:i===12?0x9babb0:rim);
      for(let j=0;j<n;j++){
        const a=j*TAU/n,k=p.length/3;
        for(let [r,da] of [[.157,-.023],[.194,-.017],[.194,.012],[.157,.016]]){
          p.push(.1415*s,r*cos(a+da)*s,r*sin(a+da)*s);col.push(.05,.074,.098);
        }
        ix.push(k,k+1,k+2,k,k+2,k+3);
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
      const alloy=new T.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.245,side:T.DoubleSide});
      alloy.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace("#include <metalnessmap_fragment>",
        "float metalnessFactor = vColor.r>vColor.b+.04?.03:.76;");};
      car.shiny.push(alloy);
      for(const wheel of car.wheels){
        const m=new T.Mesh(g,alloy);m.name="Weißwand";wheel.userData.w.add(m);slots.push(m);
      }
    }
    car.replaceWheels=function(spec){
      if(slots.length){
        const m=slots[0];for(const s of slots)s.removeFromParent();
        const i=car.shiny.indexOf(m.material);if(i!==-1)car.shiny.splice(i,1);
        m.material.dispose();m.geometry.dispose();slots.length=0;
      }
      if(!hero)for(const w of car.wheels)w.userData.w.clear();
      original(spec);mount(spec);
    };
    mount(initial);
  }
  function beacons(car,hero){
    const a=host.ND_AUTOS.soft(),layers=[],reduce=host.matchMedia?.("(prefers-reduced-motion: reduce)");
    const quad=new T.PlaneGeometry(1,1);
    for(let k of [-1,1]){
      const m=new T.MeshBasicMaterial({map:a,color:new T.Color(.085,.61,2.1),transparent:true,
        blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
      const flares=[];
      for(let z of [-2.276,.61]){
        const mesh=new T.Mesh(quad,m);mesh.position.set(k*.52,2.172,z+(z>0?.159:-.159));
        mesh.scale.set(.746,.37,1);mesh.renderOrder=3;mesh.userData.glow=true;mesh.name="Blaulicht";
        car.body.add(mesh);flares.push(mesh);
      }
      layers.push({m,flares,k});
    }
    car.ectoTick=(t,calm=false,active=true)=>{
      calm=calm||!!reduce?.matches;
      for(let {m,flares,k} of layers){
        const angle=calm?0:t*5.2+k*1.57;
        const f=active?(calm?.35:.10+.85*pow(.5+.5*cos(angle),3)):.013;
        m.opacity=f;
        for(const lamp of flares){
          lamp.visible=active;lamp.position.x=.511*k+.127*sin(angle);
        }
      }
    };
    car.ectoTick(0);
  }
})(window);
