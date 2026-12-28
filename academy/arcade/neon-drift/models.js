/* Neon Drift · coachwork for the eight companions of the Rhein.
 * All surfaces use the same metre coordinate system. Positive Z faces the
 * road ahead. Along either end, u=0 is the centre, u=1 the side panel.
 * Detail meshes go into the shared material batches in rhein.js. */
window.ND_MODELS = function (ctx) {
  "use strict";
  const {spec,id,hero,curve,f,axles,rear,front,R,K,lerp,mix,add,unit,smooth,steps,q,color,
    C,ink,rubber,steel,silver,white,lit,shade,paint,metal,trim,glass,glassTint,light,
    tail,clear,sheet,wrap,sideColor,topColor,topUV,blob,line,seam,circle,ribbon,graphic}=ctx;
  const {sin,cos,abs,min,max,sqrt,PI,pow,exp}=Math,tau=2*PI;
  const bmw=id==="m46",rally=id==="sti",cat=id==="p206",sky=id==="raijin",
    gt=id==="tora",fd=id==="rotor",duck=id==="quak",proto=id==="apex";
  const hatch=cat||duck,fastback=gt||fd||proto;
  const amber=0xff9229,red=0xe80d17,carbon=0x171d26,shadow=0x05080d;
  // Each end runs from bumper centre to shoulder, then from lower
  // windscreen corner to the roof. The last three values are the face
  // height, the shoulder height and the rake of the glass.
  const configs={
    m46:{
      nose:[2.277,1.906,.873,.238,.731,.808,.165], boot:[2.255,1.927,1.526,.811,.906,.941,.137],
      width:.872,flare:.052,base:.118,waist:[.954,.863],cab:[.797,.626,1.389],pillar:-.478,
      edge:.064,track:.786,arch:.032,caliper:0xc12216,plate:[.476,.68],pipes:[.216,.336],ex:.224},
    sti:{
      nose:[2.244,1.849,.811,.223,.807,.843,.161], boot:[2.226,1.867,1.564,.915,.946,.993,.147],
      width:.868,flare:.056,base:.135,waist:[.987,.915],cab:[.790,.623,1.457],pillar:-.241,
      edge:.062,track:.785,arch:.039,caliper:0xe8931a,plate:[.507,.667],pipes:[.562],ex:.242,single:true},
    p206:{
      nose:[1.972,1.62,.978,.021,.636,.734,.153], boot:[1.87,1.644,1.593,1.228,.932,1.016,.134],
      width:.818,flare:.047,base:.137,waist:[1.008,.851],cab:[.746,.567,1.436],pillar:-.393,
      edge:.082,track:.739,arch:.033,caliper:0xc71b0e,plate:[.389,.453],pipes:[.503],ex:.235,single:true},
    raijin:{
      nose:[2.268,1.907,.911,.256,.795,.846,.138], boot:[2.251,1.918,1.457,.845,.943,.984,.15],
      width:.89,flare:.078,base:.117,waist:[.967,.91],cab:[.806,.622,1.373],pillar:-.513,
      edge:.047,track:.816,arch:.037,caliper:0xe84515,plate:[.482,.50],pipes:[.565],ex:.243,single:true},
    tora:{
      nose:[2.217,1.77,.748,.064,.677,.776,.196], boot:[2.215,1.862,1.648,.669,.929,.979,.149],
      width:.883,flare:.076,base:.126,waist:[.969,.858],cab:[.783,.57,1.303],pillar:-.54,
      edge:.096,track:.803,arch:.031,caliper:0xd8110f,plate:[0,.494],pipes:[.576],ex:.243,single:true},
    rotor:{
      nose:[2.139,1.717,.696,.079,.601,.738,.203], boot:[2.14,1.768,1.532,.555,.868,.927,.17],
      width:.847,flare:.072,base:.117,waist:[.931,.826],cab:[.73,.529,1.239],pillar:-.465,
      edge:.092,track:.778,arch:.032,caliper:0xde4a14,plate:[0,.444],pipes:[.481,.614],ex:.223,single:true},
    quak:{
      nose:[2.032,1.74,.81,.355,.874,.914,.127], boot:[1.947,1.722,1.667,1.413,.968,.992,.147],
      width:.839,flare:.072,base:.14,waist:[.988,.933],cab:[.79,.663,1.483],pillar:-.417,
      edge:.069,track:.772,arch:.04,caliper:0xff6a00,plate:[.4,.614],pipes:[.082],ex:.237},
    apex:{
      nose:[2.431,1.909,1.178,.153,.477,.686,.326], boot:[2.393,2.025,1.823,.514,.764,.839,.218],
      width:.817,flare:.189,base:.093,waist:[.778,.69],cab:[.583,.354,1.145],pillar:0,
      edge:.105,track:.855,arch:.038,caliper:0x00f4c1,plate:[0,0],pipes:[.142],ex:.616}
  };
  const cfg=configs[id],{nose:N,boot:B,base,width,flare,waist,cab,track,pillar,caliper}=cfg;
  const arch=R+cfg.arch,span=B[2]+N[2],ends=d=>d>0?N:B;
  const [cw,rw,roofH]=cab;
  const belt=z=>lerp(waist[0],waist[1],unit((z+B[2])/span));
  const bow=x=>1-x*x;
  const hump=(x,w)=>exp(-(x*x)/(w*w));
  const axis=z=>z>0?front:rear;
  const archRadius=(z,y)=>Math.hypot(z-axis(z),max(0,y-R));
  const sill=z=>abs(z-axis(z))>=arch?base:R+sqrt(max(0,arch*arch-(z-axis(z))**2));
  // Continuous quarter-panel crests, including the raised wheel pods
  // of the prototype. The central valley of its bonnet sits below them.
  const rise=proto?.21:fastback?.068:cat?.049:sky?.046:.029;
  const crest=curve([[-B[1],B[5]],[rear,waist[0]-cfg.edge+rise],[-.518,belt(-.518)-cfg.edge],
    [.469,belt(.469)-cfg.edge],[front,waist[1]-cfg.edge+rise],[N[1],N[5]]]);
  const cross=curve([[0,-.045],[.027,-.008],[.071,.002],[.125,-.02],[.185,-.021],
    [.32,-.009],[.57,.004],[.765,.008],[.827,.005],[.867,.009],[.942,.004],[1,-.013]]);
  function outer(z,y){
    const t=unit((y-base)/(crest(z)-base));
    const a=archRadius(z,y),haunch=1-smooth((a-arch-.049)/(proto?.625:fastback?.429:.303));
    const bevel=(.012*(1-smooth((a-arch)/.038))+.004*hump(a-arch-.018,.012))*(1-smooth((t-.895)*10));
    const swell=flare*(proto?.74*hump(z-axis(z),.69)+.26*haunch:
      haunch*.77+.23*hump(z-axis(z),fastback?.547:.416));
    const corner=smooth((abs(z)-abs(axis(z))-.18)/(ends(z)[1]-abs(axis(z))-.18));
    return width-(fastback?.051:.029)*corner*bow(t)*bow(t)+cross(t)*(sky||bmw?1.12:.87)+swell+bevel-(proto?.008:.034)*corner
      -(fastback?.046:.015)*bow(t)*hump(z+.374,.682);
  }
  // The face projection is also used for all lenses, seals and mesh
  // intakes. Offsets turn with the bumper instead of floating above it.
  const noseCurve=curve([[0,-.017],[.038,.004],[.083,-.021],[.205,-.025],[.314,-.003],
    [.378,0],[.407,-.009],[.447,-.04],[.52,-.052],[.693,-.081],[.84,-.128]]);
  const rearCurve=curve([[0,-.079],[.064,-.037],[.22,-.004],[.318,0],[.359,-.006],
    [.401,-.042],[.448,-.061],[.588,-.066],[.781,-.092],[.923,-.154]]);
  function face(d,u,y,o=0){
    const e=ends(d),a=abs(u),w=outer(d*e[1],y);
    const round=proto&&d>0?.77:fastback||cat?.52:duck?.42:.243;
    const bend=round*a*a+(1-round)*a**7;
    const crown=fastback||cat?.086:duck?.068:.046;
    const reach=e[0]+(d===1?noseCurve:rearCurve)(y-base)
      -crown*smooth((y-endY(d,u)+.117)/.191)
      -(d===1?.021:.055)*(1-smooth((y-base)/.218));
    return [w*(1.19*u-.19*u**7)+o*u**5,y,d*(lerp(reach,e[1],bend)+o*(1-.64*a**5))];
  }
  const endY=(d,u)=>lerp(ends(d)[4],ends(d)[5],abs(u)**(proto?2:3));
  const flank=(k,z,y,o=0)=>[k*(outer(z,y)+o),y,z];
  const beltWidth=z=>{
    const d=z>0?1:-1,e=ends(d),t=unit((abs(z)-e[2])/(e[1]-e[2]));
    return lerp(cw,outer(d*e[1],e[5]),smooth(t))+(proto?.078:.019)*sin(t*PI);
  };
  function rolled(k,z,v){
    const d=z>0?1:-1,e=ends(d),t=unit((abs(z)-e[2])/(e[1]-e[2]));
    const b=crest(z),top=lerp(belt(z),b,smooth(t));
    return [k*lerp(outer(z,b),beltWidth(z),v*v),lerp(b,top,sin(v*PI*.5)),z];
  }
  // The A/C pillars, roof edge, cowl and windscreen all evaluate their
  // boundary from these four functions, including the fastback glass.
  const post=(d,v)=>d*lerp(ends(d)[2],ends(d)[3],v*(.897+.103*v));
  const cabinW=v=>lerp(cw,rw,v*(.66+.34*v));
  const header=z=>roofH-.049-(fastback?.117:.057)*(z+(B[3]-N[3])*.49)**2;
  const cabinH=(z,v)=>lerp(belt(z),header(z),v);
  function wind(d,u,v,o=0){
    const z=post(d,v),arch=bow(u),offset=ends(d)[6]*lerp(1,fastback?.68:.548,v);
    return [u*cabinW(v),cabinH(z,v)+arch*lerp(.016,.049,v)+o*.73,z+d*(arch*offset+o)];
  }
  function roof(u,v){
    const z=lerp(-B[3],N[3],v);
    const a=mix(wind(-1,u,1),wind(1,u,1),v);
    a[1]=header(z)+.049*bow(u)-(gt?.013:0)*sin(PI*v)*hump(u,.189);
    return a;
  }
  // Cubic crowns. The outboard edge runs exactly along the rolled shoulder.
  function deck(d,u,v){
    const k=Math.sign(u)||1,t=abs(u),e=ends(d),z=d*lerp(e[1],e[2],v);
    const a=face(d,u,endY(d,u)),b=wind(d,u,0),p=mix(a,b,v);
    const edge=rolled(k,z,1),linear=mix(face(d,k,e[5]),wind(d,k,0),v);
    p[0]+=(edge[0]-linear[0])*t**4;
    p[1]+=(edge[1]-linear[1])*t**5;
    const crown=sin(v*PI);
    if(d>0){
      const fender=hump(t-.816+.085*v,.153);
      const rib=smooth((t-.496+.169*v)/.051)*(1-smooth((t-.734+.061*v)/.162));
      const bulge=bmw?.049*hump(t,.294)*smooth(v*3):0;
      p[1]+=crown*bow(u)*((proto?-.029:fastback?.012:.031)+
        (proto?.424:fastback?.157:.044)*fender+bulge+(sky||rally?.032:.019)*rib);
    }else p[1]+=crown*bow(u)*(hatch?.013:proto?-.04:gt?.056:.023);
    return p;
  }
  // Panels are sampled at the wheel mouths. Normals are evaluated from
  // the smooth width function so that triangle fans never dent the doors.
  const arcs=q(30,14),endSteps=q(26,12);
  for(const k of K){
    for(const d of K){
      const heights=hero?[0,.018,.036,.051,.081,.166,.277,.317,.36,.38,.404,.436,.466,.555,.639,.706,.793,.875]:
        [0,.038,.086,.221,.324,.398,.448,.602,.729];
      const rows=heights.filter(t=>t<min(ends(d)[4],ends(d)[5])-base-.018);
      rows.push(1);
      paint.patch(endSteps,rows,(u,h)=>face(d,k*u,h===1?endY(d,u):base+h),
        (u,h,p)=>shade(C,.54+.46*smooth((p[1]-.12)/.452)));
      const junction=rows.map(h=>face(d,k,h===1?ends(d)[5]:base+h));
      ribbon(paint,junction,-k*.004,0,-d*.035,shade(C,.86));
      paint.patch(endSteps,q(d>0?21:12,d>0?9:5),(u,v)=>deck(d,k*u,v),topColor,topUV);
      if(hero){
        const edge=d===1?(proto?.424:cat?.668:.725):hatch?.594:.652;
        seam(steps(20).map(v=>deck(d,k*lerp(edge,.939,v),v)),.0036);
      }
    }
    const cut=a=>[a-arch-.023,a-arch-.002,...steps(arcs,PI-.022,.022).map(t=>a+arch*cos(t)),a+arch+.002,a+arch+.023];
    const zs=[-B[1],...cut(rear),...steps(q(23,9),rear+arch+.058,front-arch-.058),...cut(front),N[1]];
    const bands=hero?[0,.015,.029,.054,.074,.128,.194,.296,.414,.595,.713,.779,.823,.864,.925,.962,1]:[0,.043,.12,.258,.49,.729,.897,1];
    function normal(z,v,p){
      const y=p[1],e=.001,dy=outer(z,y-e)-outer(z,y+e),dz=outer(z-e,y)-outer(z+e,y);
      const n=-1/Math.hypot(2*e,dy,dz);
      return [2*e*n,k*dy*n,k*dz*n];
    }
    paint.patch(zs,bands,(z,v)=>flank(k,z,lerp(sill(z),crest(z),v)),sideColor,wrap,hero?normal:null);
    paint.patch(steps(q(62,23),-B[1],N[1]),q(7,3),(z,v)=>rolled(k,z,v),C);
    for(const a of axles){
      const lip=[flank(k,a-arch-.002,base),flank(k,a-arch,R),
        ...steps(arcs-2,PI-.058,.058).map(t=>flank(k,a+arch*cos(t),R+arch*sin(t))),flank(k,a+arch,R),flank(k,a+arch+.002,base)];
      ribbon(duck||proto?trim:paint,lip,-k*.019,0,0,duck||proto?ink:shade(C,.46));
      ribbon(trim,lip.map(p=>add(p,-k*.019,0,0)),-k*.282,0,0,ink);
      trim.patch(arcs,1,(u,v)=>[k*(track-.175),lerp(base,R+arch*sin(PI*u)+.009,v),a+arch*cos(PI*u)],shadow);
      if(duck||proto)line(trim,lip,.022,carbon);
      else if(hero)line(paint,lip,.006,shade(C,.72),4);
    }
    const left=rear+arch+.012,right=front-arch-.012;
    function skirt(t,v){
      const z=lerp(left,right,t),y=base+.007+.041*v+.026*abs(2*t-1)**5;
      return flank(k,z,y,.017+.009*sin(PI*v));
    }
    (proto||sky?trim:paint).patch(q(22,9),3,skirt,proto||sky?carbon:shade(C,.764));
    ribbon(trim,steps(q(20,9)).map(t=>skirt(t,0)),-k*.193,-.014,0,ink);
    for(const d of K){
      const lip=steps(endSteps).map(u=>face(d,k*u,base+.017,.023));
      ribbon(trim,lip,0,-.029,0,carbon);
      ribbon(trim,lip,0,-.003,-d*.074,ink);
      if(hero&&!proto)seam(steps(endSteps).map(u=>face(d,k*u,base+.401,.003)),.0043);
    }
  }
  trim.patch(1,1,(u,v)=>[(2*u-1)*track,base+.006,lerp(-B[1]-.109,N[1]+.104,v)],shadow);

  // One-piece smoked glass with separate rubber channels, posts and
  // black frit around the edges. No cabin geometry hidden underneath.
  const windowRows=hero?[0,.035,.067,.098,.144,.224,.348,.51,.652,.788,.875,.916,.953,.978,1]:
    [0,.064,.148,.331,.627,.857,.943,1];
  for(const d of K){
    const w=v=>proto?.978:.952-.03*smooth((v-.824)/.151)-.022*(1-smooth(v/.13));
    const lo=windowRows[1],hi=windowRows[windowRows.length-3];
    const pane=(u,v)=>wind(d,u*w(v),v),us=q(30,14);
    for(const k of K){
      const color=proto||fd&&d<0?carbon:C;
      (color===carbon?trim:paint).patch(q(4,2),windowRows,(u,v)=>wind(d,k*lerp(w(v),1,u),v),color);
      line(trim,windowRows.map(v=>pane(k,v)),.012,ink,q(5,3));
    }
    const border=proto?trim:paint;
    for(const [a,b] of [[0,lo],[hi,1]])border.patch(us,[a,b],(u,v)=>pane(2*u-1,v),proto?carbon:C);
    glass.patch(us,windowRows.slice(1,-2),(u,v)=>pane(2*u-1,v),glassTint);
    for(const v of [hi,lo])seam(steps(us,-1,1).map(u=>pane(u,v)),.012,ink);
    if(hero&&!proto){
      if(d<0){
        for(let l=0;l<8;l++)ribbon(trim,steps(14,-.91,.91).map(u=>wind(-1,u,.183+l*.083,.003)),0,.0017,0,0x483a35);
        if(hatch||fd||gt||sky){
          const wipe=steps(14).map(t=>wind(d,.143-.78*t,.14+.05*t,.013));
          seam(wipe,.008);seam([wind(d,.031,.072,.022),wipe[5]],.012);
          blob(trim,wind(d,.031,.072,.022),[.023,.022,.021],rubber);
        }
      }else for(const k of K){
        const wipe=steps(12).map(u=>wind(1,k*.413-.379+.748*u,.089+.044*u,.013));
        seam(wipe,.008);seam([wind(1,k*.413+.295,.043,.018),wipe[6]],.012);
      }
    }
  }
  (proto?glass:paint).patch(q(32,14),q(15,6),(u,v)=>roof(2*u-1,v),proto?glassTint:duck?carbon:topColor,duck||proto?null:topUV);
  for(const k of K){
    const frame=v=>proto?.019:fastback?.142+.136*v:bmw?.164:rally?.127:cat?.253:.191;
    const corner=v=>smooth((v-.74)/.26);
    const left=v=>post(-1,v)+frame(v)+(bmw?.187*(1-smooth(v/.26)):0)+
      (cat?.165:sky?.138:gt?.098:.055)*(1-smooth(v/.19))+.091*corner(v);
    const right=v=>post(1,v)-(proto?.029:.061)-.059*corner(v)-.044*(1-smooth(v/.12));
    const mid=v=>max(left(v)+.051,pillar-.091*v-.028*v*v);
    const sillH=v=>(proto?.025:.063)+v*(proto?.934:.841);
    function sidePane(z,v,o=0){
      return [k*(cabinW(v)+o),cabinH(z,v),z];
    }
    const shape=(a,b)=>(t,v)=>sidePane(lerp(a(v),b(v),t),v);
    const cols=q(14,7),vMin=sillH(0),vMax=sillH(1);
    const inRows=windowRows.map(sillH),rows=[0,...inRows,1];
    const darkpillar=proto||duck||fd;
    const pillars=darkpillar?trim:paint,h=darkpillar?carbon:C;
    pillars.patch(q(5,2),rows,shape(v=>post(-1,v),left),h);
    pillars.patch(q(4,2),rows,shape(right,v=>post(1,v)),h);
    for(const pair of [[0,vMin],[vMax,1]])pillars.patch(cols,pair,shape(left,right),h);
    glass.patch(cols,inRows,shape(left,right),glassTint);
    if(!proto){
      trim.patch(2,inRows,(u,v)=>sidePane(mid(v)+(u-.5)*(rally?.106:fastback?.064:.093),v,.005),ink);
      if(hero||rally)seam(inRows.map(v=>sidePane(mid(v)+.012,v,.012)),.0045,0x323845);
    }
    const outline=inRows.map(v=>sidePane(left(v),v));
    outline.push(...steps(cols,1/cols,1).map(u=>shape(left,right)(u,vMax)),...inRows.slice(0,-1).reverse().map(v=>sidePane(right(v),v)),
      ...steps(cols,1-1/cols,0).map(u=>shape(left,right)(u,vMin)));
    line(trim,outline,proto?.018:.013,ink,q(5,3));
    if(hero){
      if(duck||bmw)line(metal,outline.map(p=>add(p,k*.01,0,0)),.005,duck?silver:steel,4);
      if(rally)seam(inRows.map(v=>sidePane(lerp(left(v),mid(v),.229-.16*v),v,.009)),.01);
      seam(steps(15).map(v=>roof(k*.938,v)),.0044);
      // Door leading/trailing edges follow the shell, ending at the lip
      // before reaching a rear wheel opening on the four-door saloon.
      const zs=proto?[-.71,.815]:rally?[-1.077,pillar,.778]:[pillar-(fd?.127:.103),N[2]-.083];
      const lower=[];
      for(let j=0;j<zs.length;j++){
        const z=zs[j],end=(rally&&!j?-.854:z+(j===0?.093:j===zs.length-1?-.056:0));
        const cut=steps(6,1,.04).map(t=>rolled(k,z,t));
        cut.unshift(sidePane(z,vMin));
        for(const t of steps(22)){
          const zz=lerp(z,end,t**(rally&&!j?.71:5));
          cut.push(flank(k,zz,max(sill(zz)+.008,lerp(crest(z),base+.118,t)),.002));
        }
        seam(cut,.0045);
        lower.push(cut[cut.length-1][2]);
        if(j<zs.length-1&&!proto){
          const hz=z+.145,hy=crest(hz)-.072;
          blob(trim,flank(k,hz,hy,.002),[.012,.029,.099],shade(C,.234),.794,0,0,14,5);
          blob(duck?metal:paint,flank(k,hz,hy+.007,.018),[.018,.016,.088],duck?silver:C,.5);
          if(!j)blob(metal,flank(k,hz-.062,hy+.007,.034),[.003,.009,.009],steel);
        }
      }
      seam(steps(24,lower[0],lower[lower.length-1]).map(z=>flank(k,z,base+.118,.002)));
      if(k===1&&!proto){
        const z=rear-.09,h=R*2+cfg.arch+.102;
        seam(steps(32,0,tau).map(t=>flank(k,z+.073*sin(t),h+.073*cos(t),.002)),.0037);
      }
      if(bmw||cat||duck){
        const z0=rear+arch+.012,z1=front-arch-.012;
        trim.patch(20,3,(u,v)=>flank(k,lerp(z0,z1,u),.463+.029*v,.005+.004*sin(v*PI)),bmw?shade(C,.44):carbon);
      }
      if(!proto)blob(light,flank(k,front-arch-.12,.609,.008),[.007,.014,.041],cat||sky?amber:0xe9f2ee,.54);
    }
    // Mirror stalk, lower gasket, painted cap and a separate silver insert.
    const z=N[2]-(proto?.432:duck?.148:.21),y=belt(z)+(proto?.151:.061),x=width+(proto?.058:.079);
    line(trim,[[k*(cw-.047),y-.047,z+.046],[k*(x-.077),y-.014,z],[k*x,y,z]],proto?.017:.031,ink,q(8,4));
    blob(trim,[k*x,y,z],[.111,.05,.069],ink,.6,0,k*.207,q(14,8),q(7,4));
    blob(paint,[k*x,y+.019,z+.009],[.114,.044,.072],proto?carbon:duck?0xff6505:C,.568,0,k*.207);
    if(hero)blob(metal,[k*(x-.011),y+.008,z-.054],[.096,.04,.011],0x8192a3,.67,0,k*.207);
  }

  // A rounded patch in local two-dimensional coordinates, projected onto
  // a swept surface. Functions for the upper/lower edges allow individual
  // lens cut-lines, intake throats and creases even around a corner.
  const value=(fn,u)=>typeof fn==="function"?fn(u):fn;
  function rect(map,a,b,low,high,r=.095,sweep=0){
    return (u,v,o=0)=>{
      const t=r>0?unit(1-min(u,1-u)/r):0;
      const fillet=.5*(1-sqrt(1-t*t));
      return map(lerp(a,b,u)+sweep*(v-.5)*bow(t),lerp(value(low,u),value(high,u),lerp(fillet,1-fillet,v)),o);
    };
  }
  const across=hero?[0,.009,.023,.047,.085,.131,.193,.25,.32,.396,.47,.54,.61,.68,.75,.812,.873,.923,.957,.981,.993,1]:
    [0,.054,.148,.27,.39,.5,.61,.73,.852,.946,1];
  function edgePath(p,o){
    return [...across.map(t=>p(t,0,o)),...across.slice(0,-1).reverse().map(t=>p(t,1,o))];
  }
  const rim=(bin,p,o,r,h)=>line(bin,edgePath(p,o),r,h,q(5,3));
  const fill=(bin,p,o,col,n=q(5,2))=>bin.patch(across,n,(u,v)=>p(u,v,o),col);
  function grille(p,finish=C,slats=0){
    fill(trim,p,.008,shadow);
    if(hero){
      sheet.patch(across,4,(u,v)=>p(u,v,.013),0x8e99a7,(u,v)=>[.03+.865*u,.025+.366*v]);
      rim(trim,p,.019,.012,ink);
      rim(finish===silver?metal:paint,p,.023,.007,finish);
      if(slats>0)for(let i=1;i<=slats;i++){
        const v=i/(slats+1);
        ribbon(metal,across.map(u=>p(u,v,.025)),0,.009,.002,0x444c57);
      }
    }else rim(trim,p,.014,.009,ink);
  }
  const project=(d,k)=>(u,y,o)=>face(d,k*u,y,o);
  const nose=project(1,1),back=project(-1,1);
  function alongHood(k){
    return (u,y,o)=>{
      const seamY=endY(1,u);
      if(y<=seamY)return face(1,k*u,y,o);
      const t=(y-seamY)/(cat?.56:.71);
      const p=deck(1,k*u,t);
      return add(p,o*k*u**5*(1-t),o*.76*smooth(t*12),o*(1-.64*u**5)*(1-t));
    };
  }
  function bezel(p){
    fill(trim,p,.014,0x10151e);
    if(hero){
      rim(trim,p,.019,.015,ink);
      rim(metal,p,.026,.0048,0x9ca9b9);
      fill(clear,p,.055,0x9dcae9,8);
      for(let j=1;j<10;j++)ribbon(metal,across.map(u=>p(u,j/10,.017)),0,.0016,0,0x485466);
    }
  }
  // Focused light source, satin annulus, dark baffle, polished parabolic
  // reflector and separate clear lens. Indicators don't use the lamp tint.
  function eye(map,x,y,r,style="low",scale=1){
    const fog=style==="fog",halo=style==="halo",signal=style==="amber";
    const n=q(26,11);
    const ring=(bin,a,b,h,s,t=s)=>circle(bin,(u,v,z)=>map(u,v,lerp(s,t,z)),x,y,r*scale,r,a,b,h,n);
    ring(trim,.002,1.08,ink,.021,.024);
    if(hero){
      ring(metal,.194,.786,(u,v)=>shade(silver,.5+.48*sin(u*tau+.4)**2),.023,.039);
      ring(metal,.805,1,steel,.039,.028);
      ring(metal,.969,1.031,silver,.033,.031);
      ring(trim,.45,.585,carbon,.041);
      if(signal)ring(metal,.44,.83,0xde5b08,.044);
    }
    const hue=signal?amber:fog?0xf9eac2:lit;
    ring(light,0,halo?.492:.535,shade(hue,signal?.92:1.75),.049,.045);
    if(halo||signal)ring(light,halo?.717:.61,halo?.872:.729,shade(hue,signal?.75:2.16),.044,.045);
    else if(hero){
      // A broken reflector arc and subtle lens facets distinguish
      // projector housings from the M46's full corona rings.
      metal.patch(n,2,(u,v)=>{
        const t=.14+u*(PI-.28),a=r*(.674+.172*v);
        return map(x+scale*a*cos(t),y-a*sin(t),.042);
      },(u,v)=>shade(silver,.5+.673*abs(sin(u*PI*9))));
      ring(metal,.507,.564,0x617182,.044,.043);
    }
    if(hero){
      ring(light,.202,.299,white,.05);
      circle(light,(a,b)=>map(a,b,.051),x-.12*r,y+.123*r,r*.18,r*.081,0,1,white,10);
    }
  }
  function redPanel(p,black=false){
    fill(trim,p,.013,black?0x100d17:0x651020);
    rim(trim,p,.016,.009,ink);
    if(hero){
      for(let j=1;j<13;j++)ribbon(metal,across.map(u=>p(u,j/13,.017)),0,.002,0,black?0x251e27:0x8e1214);
      fill(clear,p,.055,black?0x412133:0xd71821);
    }
  }
  function segment(p,v0,v1,whiteBand=false){
    (whiteBand?metal:tail).patch(across,2,(u,v)=>p(.032+.936*u,lerp(v0,v1,v),.028),whiteBand?0xd4e5e6:0xdb0916);
    if(hero){
      for(let j=1;j<4;j++)ribbon(whiteBand?trim:tail,across.map(u=>p(.035+.93*u,lerp(v0,v1,j/4),.033)),0,.0021,0,whiteBand?steel:0xff6161);
    }
  }
  function jewel(map,x,y,r,narrow=1,reverse=false){
    const n=q(28,12);
    const ring=(bin,a,b,tint,o,t=o)=>circle(bin,(u,v,z)=>map(u,v,lerp(o,t,z)),x,y,r*narrow,r,a,b,tint,n);
    ring(trim,0,1.1,shadow,.017);
    ring(metal,.84,1.006,0x88222e,.029,.02);
    ring(tail,.415,.865,red,.038,.033);
    ring(reverse?metal:tail,0,.327,reverse?0xc0ccdc:0x9e0411,.043,.039);
    if(hero){
      ring(tail,.742,.805,0xff4846,.04);
      ring(metal,.28,.435,reverse?silver:0x771720,.042);
      ring(clear,.001,1,0xb80e19,.054,.047);
      for(let i=0;i<18;i++){
        const a=i*tau/18;
        circle(tail,(a,b)=>map(a,b,.044),x+.584*r*cos(a)*narrow,y+.584*r*sin(a),.0042,.0042,0,1,0xff8476,5);
      }
    }
  }
  function duct(k,z0,z1,lo,hi,slope,bars=0){
    const project=(z,y,o)=>flank(k,z,y,o);
    const p=rect(project,z0,z1,lo,hi,.123,slope);
    fill(trim,p,.009,ink);
    if(hero){
      rim(trim,p,.013,.008,0x242936);
      for(let i=1;i<=bars;i++){
        const v=i/(bars+1);
        line(metal,across.map(u=>p(u,v,.019)),.0052,steel,4);
      }
    }
  }
  function badge(d,y,r,w=1){
    const z=face(d,0,y)[2]+d*.034;
    blob(metal,[0,y,z-.014*d],[r*w*1.08,r*1.09,.025],silver,1,0,0,q(22,10));
    circle(sheet,(x,t)=>[x,y+t,z+d*.016],0,0,r*w,r,0,1,white,q(28,12),
      (u,v)=>[(899+d*122*v*cos(u*tau))/1024,1-(125-122*v*sin(u*tau))/512]);
  }
  // Different front clips, grilles and reflectors for each chassis.
  if(bmw){
    grille(rect(nose,-.469,.469,.191,u=>.381-.038*abs(2*u-1)**5,.067),carbon,4);
    badge(1,.763,.034);
  }else if(rally){
    grille(rect(nose,-.329,.329,.595,u=>.75+.026*bow(2*u-1),.115),ink,2);
    grille(rect(nose,-.486,.486,.219,u=>.428-.019*bow(2*u-1),.098),C,4);
    badge(1,.678,.041,1.69);
  }else if(cat){
    grille(rect(nose,-.56,.56,u=>.196+.016*bow(2*u-1),u=>.431+.032*(2*u-1)**2,.155),carbon,3);
    grille(rect(nose,-.337,.337,.511,u=>.583-.032*bow(2*u-1),.091),C,1);
    badge(1,.586,.058,.864);
  }else if(sky){
    grille(rect(nose,-.337,.337,.599,.753,.09),carbon);
    grille(rect(nose,-.441,.441,.177,.405,.064),C,6);
    graphic(1,.11,.057,.679,face(1,0,.679,.035)[2],[0,169,244,117]);
  }else if(gt){
    grille(rect(nose,-.51,.51,u=>.197+.015*bow(2*u-1),u=>.401+.023*bow(2*u-1),.186),carbon,4);
    badge(1,.589,.034,1.294);
  }else if(fd){
    grille(rect(nose,-.438,.438,u=>.179+.045*(2*u-1)**2,u=>.406-.025*(2*u-1)**2,.141),carbon,2);
    badge(1,.519,.03,1.36);
  }else if(duck){
    grille(rect(nose,-.434,.434,u=>.499+.049*(2*u-1)**2,u=>.765-.034*(2*u-1)**2,.172),silver,5);
    grille(rect(nose,-.456,.456,u=>.204+.066*(2*u-1)**2,.339,.178),carbon);
    badge(1,.806,.035,1.46);
  }else{
    grille(rect(nose,-.295,.295,.141,.327,.105),carbon);
    grille(rect(back,-.88,.88,.289,.675,.075),ink);
  }
  for(const k of K){
    const F=project(1,k),H=alongHood(k),D=project(-1,k);
    if(bmw){
      // Twin kidneys, nine separate vanes and four corona rings.
      const kidney=rect(F,.021,.285,u=>.558+.019*u,u=>.720-.01*u,.184,.023);
      grille(kidney,silver);
      if(hero){
        rim(metal,kidney,.032,.011,silver);
        for(let i=1;i<10;i++){
          const u=i/10;
          line(metal,steps(5).map(v=>kidney(u,v,.034)),.0062,0x78818e,4);
        }
      }
      const p=rect(F,.327,.932,u=>.574+.041*u-.017*sin(u*PI*3)**2,u=>.729+.042*u,.099,.009);
      bezel(p);eye(F,.419,.647,.063,"halo");eye(F,.594,.659,.071,"halo");
      const corner=rect(F,.72,.904,u=>.622+.019*u,u=>.738+.016*u,.152,.016);
      fill(metal,corner,.038,0xb7c3d1);
      eye(F,.798,.688,.031,"amber",1.31);
      if(hero)for(let i=1;i<13;i++)ribbon(metal,steps(4).map(t=>corner(i/13,t,.049)),.0023,0,0,steel);
      if(hero)line(metal,across.map(u=>p(u,.95,.046)),.0071,silver);
      grille(rect(F,.546,.862,.206,u=>.321+.047*u,.214,.052),carbon);
      eye(F,.698,.277,.052,"fog",1.29);
      duct(k,.843,1.114,.683,.767,.025,3);
      if(hero)for(let j=0;j<3;j++)
        paint.patch(1,1,(u,v)=>flank(k,.88+j*.023+.018*u+.014*v,.703+.039*v,.023),[0x2197ec,0x093bc6,red][j]);
      const lamp=rect(D,.295,.93,u=>.632+.039*u,u=>.82+.057*u,.088,.011);
      redPanel(lamp);segment(lamp,.045,.434);segment(lamp,.52,.728,true);segment(lamp,.767,.99);
      if(hero)seam(steps(10).map(v=>lamp(.334,v,.041)),.0051);
    }else if(rally){
      const p=rect(F,.347,.926,u=>.545+.091*u+.058*abs(2*u-1)**3,u=>.769+.046*u+.044*sin(PI*u),.176,.021);
      bezel(p);eye(F,.447,.678,.064);eye(F,.603,.698,.09);eye(F,.785,.738,.035,"amber",1.36);
      if(hero){
        line(light,across.map(u=>p(u,.055,.044)),.005,lit);
        line(metal,across.map(u=>p(u,.105,.044)),.006,steel);
      }
      grille(rect(F,.528,.894,.198,.481,.21,-.062),C);
      eye(F,.688,.339,.104,"fog",1.13);
      if(hero)for(const y of [.464,.507])ribbon(trim,steps(12,.619,.826).map(u=>F(u,y,.015)),0,.013,0,ink);
      const p2=rect(D,.46,.963,u=>.591+.065*u,u=>.816+.11*u-.087*u*u,.123,.082);
      redPanel(p2);segment(p2,.045,.316);segment(p2,.372,.573,true);segment(p2,.63,.94);
      jewel(D,.6,.77,.073);jewel(D,.781,.757,.067,1.25);
    }else if(cat){
      // Cat-eye cover continues over the outer bonnet crease.
      const p=rect(H,.303,.95,u=>.506+.042*u+.181*u*u,u=>.601+.255*u+.056*sin(PI*u),.165,.019);
      bezel(p);eye(H,.407,.582,.051);eye(H,.591,.637,.067,"low",1.175);eye(H,.785,.729,.036,"amber",1.493);
      if(hero){
        line(metal,across.map(u=>p(u,.95,.049)),.008,silver);
        line(light,across.map(u=>p(u,.08,.048)),.0038,lit,4);
      }
      grille(rect(F,.592,.866,.225,.383,.336,-.046),C);
      eye(F,.704,.304,.069,"fog",1.35);
      const p2=rect(D,.544,.988,u=>.604+.054*u+.113*u*u,u=>.808+.166*sin(u*PI*.72),.186,.097);
      redPanel(p2);segment(p2,.06,.32);segment(p2,.392,.584,true);segment(p2,.655,.96);
      jewel(D,.649,.727,.067);jewel(D,.805,.85,.063,1.47,true);
    }else if(sky){
      const p=rect(F,.374,.938,u=>.6+.046*u,u=>.757+.037*u,.062,.015);
      bezel(p);eye(F,.453,.677,.053);eye(F,.595,.69,.064);eye(F,.776,.71,.038,"amber",1.345);
      if(hero)line(metal,across.map(u=>p(u,.852,.046)),.007,silver);
      grille(rect(F,.51,.905,.191,u=>.47-.019*u,.117,.037),carbon,2);
      grille(rect(F,.458,.853,.482,.552,.081),ink);
      if(hero)ribbon(light,steps(10,.604,.783).map(u=>F(u,.531,.036)),0,.013,0,amber);
      duct(k,.748,.964,.263,u=>.44+.096*u,.086,2);
      // The large inner / small outer pairs are individually inset.
      for(const [x,y,r,s] of [[.433,.761,.114,1.01],[.707,.764,.094,1.24]]){
        circle(paint,(u,v,t)=>D(u,v,.014+.011*t),x,y,r*s,r,1.06,1.245,shade(C,.705),q(30,12));
        jewel(D,x,y,r,s);
      }
      grille(rect(D,.692,.891,.263,.481,.143),carbon,3);
    }else if(gt){
      const p=rect(H,.285,.947,u=>.483+.049*u+.118*u*u,u=>.625+.146*u+.048*sin(u*PI),.185,.044);
      bezel(p);
      eye(H,.397,.568,.053);eye(H,.546,.604,.072);eye(H,.703,.657,.05,"low",1.17);
      if(hero)line(metal,across.map(u=>p(u,.184,.043)),.0056,steel);
      grille(rect(F,.56,.882,.216,.375,.182,.04),carbon);
      fill(light,rect(F,.63,.867,.418,.464,.207),.013,amber);
      duct(k,-.91,-.542,u=>.194+.071*u,u=>.57-.233*u,-.095);
      const lens=rect(D,.204,.952,u=>.607+.039*u,u=>.833+.02*u,.143,.029);
      redPanel(lens,true);
      for(const [x,r,wide] of [[.306,.068,.938],[.469,.076,1],[.636,.067,1.118],[.792,.053,1.4]])
        jewel(D,x,.702+.054*x,r,wide,x<.35);
    }else if(fd){
      const p=rect(F,.335,.931,u=>.459+.077*u,u=>.569+.096*u,.146,.032);
      bezel(p);
      eye(F,.439,.522,.037,"fog");
      if(hero)ribbon(light,steps(14,.548,.845).map(u=>F(u,.501+.078*u,.04)),0,.026,0,amber);
      grille(rect(F,.507,.873,u=>.199+.036*u,u=>.39-.012*u,.213,.053),carbon);
      duct(k,.609,.879,.224,u=>.602-.064*u,.079,1);
      const lens=rect(D,0,.973,u=>.583+.023*u+.074*u**4,u=>.811+.03*u,.081);
      redPanel(lens,true);
      jewel(D,.381,.697,.079,1.06);jewel(D,.604,.712,.086,1.117);jewel(D,.796,.741,.043,1.33,true);
    }else if(duck){
      const lamp=rect(F,.491,.917,.518,.855,.465);
      bezel(lamp);rim(metal,lamp,.031,.023,silver);eye(F,.675,.687,.141,"halo",1.231);
      eye(F,.682,.435,.047,"amber",1.208);eye(F,.544,.298,.065,"fog");
      const lens=rect(D,.567,.929,.503,.915,.36);
      redPanel(lens);rim(metal,lens,.04,.012,silver);
      jewel(D,.71,.773,.111,1.08);jewel(D,.709,.602,.062,1.35,true);
    }else{
      grille(rect(F,.359,.913,u=>.135+.11*u,u=>.32+.174*u,.13,.042),carbon);
      for(let j=0;j<3;j++){
        const beam=rect(H,.381+.088*j,.942,u=>.347+.142*u+.042*j,u=>.371+.146*u+.042*j,.109);
        rim(trim,beam,.02,.026,carbon);fill(light,beam,.054,lit);
      }
      duct(k,-.965,-.084,u=>.166+.045*u,u=>.701-.402*u,-.095,3);
      const blade=rect(D,.001,.914,u=>.512+.107*u**3,u=>.563+.117*u**3,.034);
      rim(trim,blade,.027,.039,ink);fill(tail,blade,.074,red);
      for(let j=0;j<5;j++)fill(tail,rect(D,.554+j*.058,.577+j*.058,.422,.534,.029,.027),.05,red);
    }
  }


  // Extruded end plates and fins. The side profile is a convex contour
  // in Z/Y. A second pair of rails closes the edge without a new draw call.
  function fin(bin,x,thickness,points,h){
    const chain=points.concat([points[0]]);
    const index=chain.map((_,i)=>i);
    for(const k of K)bin.patch(index,1,(i,v)=>[x+k*thickness*.5,lerp(chain[i][1],chain[0][1],v),lerp(chain[i][0],chain[0][0],v)],h);
    bin.patch(index,1,(i,v)=>[x+thickness*(v-.5),chain[i][1],chain[i][0]],h);
  }
  if(rally){
    // Intercooler scoop. The trailing edge and both flanges sit on the
    // bonnet and the mouth is a deep, open shadow with four partitions.
    const scoop=(u,v)=>{
      const p=deck(1,u*(.334+.066*v),.234+.508*v+.039*u*u);
      p[1]+=.145*(1-v**1.641)*(1-.19*u*u);
      return p;
    };
    paint.patch(q(22,10),q(10,4),(u,v)=>scoop(2*u-1,v),C);
    const lip=(u,t)=>{
      const p=mix(deck(1,u*.334,.234+.039*u*u),scoop(u,0),t);p[2]-=.003;return p;
    };
    trim.patch(q(22,9),2,(u,v)=>lip(u*2-1,v),shadow);
    for(const k of K)paint.patch(q(12,6),4,(v,t)=>{
      const a=scoop(k,v),b=deck(1,k*(.386+.014*v),.273+.508*v);
      return mix(a,b,t);
    },C);
    line(paint,steps(18,-1,1).map(u=>lip(u,1)),.013,C);
    if(hero){
      for(const u of [-.6,-.2,.2,.6])line(metal,[lip(u,0),lip(u,1)],.005,0x434a56);
      line(metal,steps(20,-1,1).map(u=>lip(u,.18)),.005,steel);
    }
  }
  if(fd){
    // Raised headlamp pods with integrated hinge covers. The projecting
    // lenses sit inside the pod instead of on the low running-light strip.
    for(const k of K){
      const basePod=(u,v)=>deck(1,k*(.385+.346*u+.054*v),.164+.437*v);
      const cap=(u,v)=>{
        const p=basePod(u,v);return add(p,0,(.165+.008*sin(PI*u))*(1-v**1.22)+.007,.016*(1-v));
      };
      const part=(u,v,o)=>add(mix(basePod(u,0),cap(u,0),v),0,0,o);
      trim.patch(q(12,6),3,(u,v)=>part(u,v,.003),shadow);
      for(const u of [0,1])trim.patch(q(10,4),2,(v,w)=>mix(basePod(u,v),cap(u,v),w),carbon);
      paint.patch(q(12,6),q(10,4),cap,topColor,topUV);
      line(paint,steps(12).map(u=>cap(u,0)),.01,C);
      const lamp=(u,v,o)=>part(u,v,.007+o);
      metal.patch(q(10,4),3,(u,v)=>lamp(.095+.81*u,.116+.724*v,.006),steel);
      light.patch(q(10,4),3,(u,v)=>lamp(.138+.724*u,.207+.527*v,.014),shade(lit,1.27));
      if(hero){
        for(let i=1;i<12;i++){
          const u=.143+.706*i/12;
          line(metal,[lamp(u,.207,.016),lamp(u,.735,.016)],.002,silver,4);
        }
        seam([basePod(0,0),cap(0,0),cap(0,1),cap(1,1),cap(1,0),basePod(1,0)],.005);
      }
    }
  }
  // Rear recesses with a stepped inset, plate surround, seams, crest
  // and a third brake light fitted to the actual rear glass.
  if(!proto){
    for(const d of K){
      const y=cfg.plate[d===1?0:1];
      if(!y)continue;
      const front=d===1;
      const width=front?(rally||cat?.404:.463):.487,h=front?.091:.109;
      const z=face(d,0,y,.024)[2];
      if(!front){
        const edge=bmw?.303:gt?.321:duck?.439:.381;
        const p=rect(back,-edge,edge,y-.099,u=>y+.112-.029*(2*u-1)**2,.139);
        fill(trim,p,.006,shade(C,.333));
        rim(paint,p,.014,.011,shade(C,.872));
        line(trim,across.map(t=>p(t,.935,.017)),.011,ink,4);
        if(hero)for(const k of K)blob(light,add(p(.5+k*.25,.937,.021),0,-.007,0),[.034,.006,.007],0xd0ddeb,1,0,0,8,4);
      }
      blob(trim,[0,y,z],[width*.529,h*.652,.023],ink,.215,0,0,q(22,12),q(6,4));
      graphic(d,width,h,y,z+d*.027,[0,0,768,166]);
    }
    const crestY=duck?.811:cat?.791:bmw?.849:rally?.847:sky?.776:gt?.748:.71;
    badge(-1,crestY,bmw?.043:rally?.033:.039,rally?1.637:gt||fd?1.253:1);
    if(hero){
      const u=sky?.205:fastback?.401:duck?.413:bmw?.457:.36;
      const y=sky?.713:fastback?.499:bmw?.877:.583;
      const at=back(u,y,.024);
      if(!gt)graphic(-1,.103,.038,y,at[2]-.011,[0,169,244,117],at[0]);
      for(const k of K){
        const x=bmw?.471:sky?.597:rally?.479:cat?.531:duck?.524:.617;
        const y0=base+.408,y1=endY(-1,x);
        const seamZ=steps(14).map(t=>back(k*x,lerp(y1,y0+.061,t),.006));
        seamZ.push(...steps(6,0,PI*.5).map(t=>back(k*(x-.059+.059*cos(t)),y0+.061-.061*sin(t),.007)));
        seamZ.push(...steps(13,x-.059,0).map(t=>back(k*t,y0,.006)));
        if(!fastback)seam(seamZ,.0046);
        if(hatch||bmw||rally||sky)seam(steps(10).map(t=>deck(-1,k*lerp(x,.93,t),t)),.0045);
        const u=sky?.512:.644;
        if(!duck)fill(tail,rect(project(-1,k),u,u+.146,.344,.369,.134),.014,0x9d101d,1);
      }
    }
    const v=hatch?.836:.088;
    tail.patch(q(14,6),1,(u,t)=>wind(-1,(u-.5)*.443,v+.034*t,.009),0xcd0e22);
  }
  // A cut-in diffuser. The inner fins extend under the bumper. The
  // concentric metal sleeves are open to an unlit throat.
  const partWidth=proto?.978:bmw?.623:rally?.742:cat?.673:duck?.432:gt?.772:fd?.762:.828;
  const apron=u=>{
    const a=abs(2*u-1);
    if(proto)return .249+.139*bow(a);
    if(bmw)return .143+.069*hump(a-.44,.276);
    if(duck)return .061+.127*hump(a,.51);
    if(cat||gt)return .064+.117*hump(u-.879,.176)+.032*bow(a);
    if(rally)return .069+.126*hump(u-.895,.172);
    if(fd)return .128+.062*hump(u-.855,.205);
    return .181-.051*a**4;
  };
  const skirt=rect(back,-partWidth,partWidth,base+.009,u=>base+apron(u),cat||rally?.106:.067);
  fill(trim,skirt,.015,carbon);
  rim(trim,skirt,.019,.009,ink);
  const vanes=proto?[.126,.285,.519,.714,.788]:bmw?[.123,.43]:cat||duck||rally?[]:fd?[.165,.343]:gt?[.23]:[.121,.261,.362];
  for(const k of K){
    if(hero||proto){
      for(const x of vanes){
        const z=back(x,base+.108,.036)[2],depth=proto?.21:gt?.055:fd||bmw?.086:.123;
        fin(trim,k*x,.019,[[z+.18,base],[z-.013,base],[z,base+depth],[z+.165,base+depth]],ink);
      }
      if(cat||rally){
        const inset=rect(project(-1,k),.585,.948,u=>.415+.031*u,u=>.459+.048*u,.15);
        fill(trim,inset,.007,rally?shade(C,.58):carbon);
        if(cat)rim(trim,inset,.01,.004,0x28242a);
      }
      if(gt||fd)line(trim,steps(18).map(t=>back(k*t*.62,.321+.056*t*t,.007)),.0052,shade(C,.371),4);
    }
    if(cfg.single&&k<0)continue;
    for(const x of cfg.pipes){
      const y=cfg.ex,r=bmw?.049:proto?.081:fd?.058:duck?.06:cat?.064:rally?.08:sky?.089:.079;
      const z=-B[0]-(proto?.021:.033),wide=proto?1.28:1;
      const sleeve=(bin,a,b,h,z0,z1)=>circle(bin,(i,j,v)=>[i,j,z+lerp(z0,z1,v)],k*x,y,r*wide,r,a,b,h,q(26,12));
      sleeve(trim,1.226,1,shadow,.071,.019);
      sleeve(metal,1,1,steel,.196,.007);
      sleeve(metal,1.019,.823,proto?0x9ad4e5:silver,.006,0);
      sleeve(trim,.839,.673,0x080a0f,0,.039);
      sleeve(trim,.702,0,0x040608,.039,.045);
      if(hero)sleeve(metal,.983,.912,fastback?0x5173a9:0x929eae,0,-.002);
    }
  }
  // Closed airfoil with a rounded leading edge and sharp trailing edge.
  // Mounts follow each deck or hatch. 1 = bare, 2 = lip, 3 = club, 4 = GT.
  const wing=spec.wing||((f.lip||f.dl)?2:1);
  function foil(bin,at,chord,thick,h){
    const section=[[0,0],[.18,.19],[.62,.49],[.916,.4],[1,0],[.875,-.46],[.561,-.48],[.237,-.34],[0,0]];
    const path=(t,i)=>{
      const a=at(t),[z,y]=section[i];
      return add(a,0,y*thick-chord*z*.132,z*chord);
    };
    bin.patch(steps(q(34,16),-1,1),section.map((_,i)=>i),path,h);
    for(const k of K)bin.patch([0,1,2,3,4],1,(i,v)=>mix(path(k,i),path(k,8-i),v),h);
  }
  if(wing===2){
    if(hatch){
      const top=t=>add(roof(.989*t,.022),0,.05-.014*t*t,-.185-.024*bow(t));
      foil(paint,top,.251,.066,C);
      for(const k of K)line(paint,[wind(-1,k*.948,.918),top(k)],.031,C);
      ribbon(tail,steps(12,-.32,.32).map(t=>add(top(t),0,-.009,-.007)),0,.017,0,red);
    }else{
      const top=t=>add(deck(-1,t*.88,.028),0,(fd?.097:.043)*bow(t)+.018,-.015);
      foil(paint,top,fd?.162:.085,.042,C);
      paint.patch(q(28,12),2,(u,v)=>mix(deck(-1,(u*2-1)*.88,.113),top(u*2-1),v),C);
    }
  }else if(wing>2){
    const race=wing===4,bin=race?trim:paint,h=race?carbon:C;
    const mount=t=>hatch?roof(t,.033):deck(-1,t,.336);
    const z=hatch?-B[3]-.292:-B[0]+(gt?.036:.015);
    const y=hatch?roofH+.106:rally?1.26:gt?1.27:proto?1.045:B[4]+(race?.314:.216);
    const w=hatch?.718:race?.886:gt?.731:.763;
    if(gt&&!race){
      // A single curved aero bridge, rolling continuously into the feet.
      const rail=t=>[w*t*(1-.054*t**10),y-.282*t**8-.032*t*t,z+.135*t*t];
      foil(paint,rail,.213,.077,C);
      for(const k of K){
        const foot=mount(k*.789);
        blob(paint,foot,[.064,.035,.164],C,.646);
        line(paint,[foot,add(rail(k),0,-.009,.105)],.047,C,8);
      }
    }else{
      const top=t=>[w*t,y+(race?.043:.014)*t*t,z+.071*t*t];
      foil(bin,top,race?.235:.193,.048,h);
      for(const k of K){
        const foot=mount(k*(rally&&!race?.823:race?.501:.716));
        const cap=top(foot[0]/w);
        const support=(t,u,v)=>{
          const a=mix(foot,cap,t);
          return add(a,(u-.5)*(race?.028:rally?.086:.059),-.027+.023*t,
            (v-.5)*(race?.116:.193)+t*.116-.041*sin(PI*t));
        };
        for(const v of [0,1]){
          bin.patch(5,1,(t,u)=>support(t,u,v),h);
          bin.patch(5,1,(t,u)=>support(t,v,u),h);
        }
        blob(bin,foot,[.067,.037,.139],h,.421);
        if(race){
          const a=top(k);
          fin(trim,k*w,.021,[[a[2]-.036,a[1]-.082],[a[2]-.03,a[1]+.063],[a[2]+.16,a[1]+.054],[a[2]+.217,a[1]-.04],[a[2]+.172,a[1]-.1]],carbon);
          if(hero)line(paint,[add(a,k*.011,.014,0),add(a,k*.011,.013,.141)],.006,C,4);
        }
      }
      if(rally&&!race)foil(paint,t=>[.712*t,.999,-2.156+.049*t*t],.154,.039,C);
      if(!race)ribbon(tail,steps(14,-.28,.28).map(t=>add(top(t),0,-.008,-.009)),0,.014,0,red);
    }
  }

  if(duck){
    // Helmet strap, piloting goggles, swept feathers and a two-piece bill.
    const y=roof(0,.485)[1],orange=0xff7006,yellow=0xffc709;
    blob(trim,[0,y-.012,-.366],[.352,.068,.454],carbon,.659);
    blob(paint,[0,y+.171,-.377],[.427,.277,.532],yellow,.934,0,0,q(30,14),q(16,8));
    blob(paint,[0,y+.468,-.097],[.33,.342,.321],yellow,1,0,0,q(34,14),q(18,9));
    blob(paint,[0,y+.311,-.784],[.181,.119,.296],yellow,.82,.435);
    blob(trim,[0,y+.569,-.097],[.328,.064,.321],carbon,.61);
    blob(paint,[0,y+.372,.216],[.185,.043,.144],0xff900a,.722);
    blob(trim,[0,y+.408,.251],[.213,.013,.149],0x711913,.701);
    blob(paint,[0,y+.437,.226],[.228,.052,.191],orange,.697,.103);
    for(const k of K){
      blob(trim,[k*.141,y+.567,.168],[.148,.125,.061],ink,.705,0,k*.32);
      blob(metal,[k*.142,y+.567,.192],[.129,.105,.061],silver,.737,0,k*.32);
      blob(paint,[k*.143,y+.567,.205],[.111,.089,.059],0x00a9de,.735,0,k*.32);
      blob(light,[k*.143-.034,y+.606,.251],[.037,.012,.008],0xbeffff,.831,0,k*.32,10,4);
      blob(paint,[k*.386,y+.186,-.406],[.108,.152,.33],0xff9700,.875,.289);
      if(hero){
        blob(trim,[k*.063,y+.478,.322],[.018,.006,.02],0x9b4406);
        for(let i=0;i<3;i++)blob(paint,[k*(.414+.014*i),y+.146+.053*i,-.572],[.056,.058,.222],i===0?orange:0xffb611,.871,.224+.14*i);
      }
    }
  }
  if(proto){
    // Dorsal intake, full-depth stabiliser, twin turning vanes and
    // exposed carbon aero tunnels around the fender pods.
    const aqua=0x13f8d2;
    fin(trim,0,.05,[[-2.318,.703],[-2.172,1.196],[-1.794,1.199],[-.232,1.144],[-.708,.775]],carbon);
    fin(light,0,.053,[[-2.189,1.153],[-2.17,1.194],[-1.792,1.198],[-.452,1.146]],aqua);
    blob(paint,[0,1.117,-.461],[.208,.091,.459],C,.854);
    blob(trim,[0,1.144,-.055],[.166,.053,.092],shadow,.613);
    for(const k of K){
      fin(trim,k*.875,.046,[[-2.302,.587],[-2.311,.984],[-2.158,1.021],[-1.312,.78],[-1.795,.576]],carbon);
      line(light,[[k*.875,1.015,-2.16],[k*.875,.83,-1.481]],.008,aqua);
      fin(trim,k*.833,.079,[[-.923,.158],[-.734,.573],[.714,.146]],carbon);
      fin(paint,k*.885,.046,[[-.91,.158],[-.689,.332],[.703,.156]],C);
      line(light,[[k*.915,.164,-.877],[k*.909,.161,.651]],.008,aqua);
      for(const d of K){
        const splitter=steps(q(23,9)).map(u=>face(d,k*u,base+.009,.071));
        ribbon(trim,splitter,0,.013,-d*.219,carbon);
        if(d>0)trim.patch(steps(q(18,9),.48,.926),3,(u,v)=>face(1,k*u,base+.041+.042*v,.064-.031*v),carbon);
        line(light,splitter,.0065,lit);
        const run=steps(24).map(v=>add(deck(d,k*(.492+.222*v),v),0,.009,0));
        line(trim,run,.026,carbon);
        if(hero)line(light,run.map(p=>add(p,0,.026,0)),.0052,aqua,4);
      }
      for(let j=0;j<5;j++){
        const vent=steps(12).map(u=>add(deck(1,k*(.69+.206*u),.454+.061*j+.038*u),0,.008,0));
        line(trim,vent,.012,ink,q(6,3));
      }
    }
  }


  // Exhaust, lights and camera points are derived from the same fittings
  // as the visible parts. This also covers single-sided and quad pipes.
  const [tx,ty]={m46:[.599,.755],sti:[.608,.762],p206:[.704,.788],
    raijin:[.596,.759],tora:[.573,.738],rotor:[.51,.709],quak:[.706,.77],apex:[.684,.574]}[id];
  const anchor=back(tx,ty,.043);
  return {track,caliper,len:N[0]+B[0],w:2*width,back:-B[0],pipeX:cfg.pipes.reduce((a,b)=>a+b)/cfg.pipes.length,
    exY:cfg.ex,single:!!cfg.single,tailX:anchor[0],tailZ:anchor[2],lampY:ty,
    hoodZ:N[2]+N[6]+.048,hoodY:waist[1]+(rally?.375:.31)};
};
