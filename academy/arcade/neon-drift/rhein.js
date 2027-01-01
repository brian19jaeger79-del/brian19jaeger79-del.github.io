/* Neon Drift · shared mesh builder and Rhein R32.
 * Coordinates in metres, nose +Z. One indexed batch per finish.
 * Player and opponents share panel outlines and opaque reflective glass.
 */
window.ND_GARAGE = function (T, spec, hero, api) {
  "use strict";
  const {sin,cos,abs,pow,sqrt,PI,max,min}=Math, tau=2*PI;
  const {curve}=api, root=new T.Group(), body=new T.Group();
  root.add(body);
  const K=[-1,1], lerp=(a,b,u)=>a+(b-a)*u, unit=x=>min(1,max(0,x));
  const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  const add=([x,y,z],i,j,k)=>[x+i,y+j,z+k];
  const smooth=x=>unit(x)**2*(3-2*unit(x));
  const steps=(n,lo=0,hi=1)=>Array.from({length:n+1},(_,i)=>lerp(lo,hi,i/n));
  const q=(n,low)=>hero?n:low;
  const swatches=new Map();
  function color(hex){
    if (!swatches.has(hex)) swatches.set(hex,new T.Color(hex));
    return swatches.get(hex);
  }
  const C=spec.c, ink=0x080c13, rubber=0x171b22, steel=0x8995a3, silver=0xd4e1ee, white=0xffffff;
  const mat=(metalness,roughness,envMapIntensity,more={})=>new T.MeshStandardMaterial({
    metalness,roughness,envMapIntensity,side:T.DoubleSide,vertexColors:true,...more
  });
  const lamp=()=>new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  // Consecutive patches may have distinct crease normals, but all four sides
  // of a smooth patch share their vertices. Colours are in linear light.
  function batch(material){
    const verts=[],colors=[],uv=[],indices=[];
    const normals=[];
    function patch(nx,ny,position,tint,texture,normal){
      const U=Array.isArray(nx)?nx:steps(nx),V=Array.isArray(ny)?ny:steps(ny);
      const n=U.length;
      for(let j=0;j<V.length;j++)for(let i=0;i<n;i++){
        const u=U[i],v=V[j],p=position(u,v),b=verts.length/3;
        const h=typeof tint==="function"?tint(u,v,p):tint, col=h&&h.isColor?h:color(h);
        verts.push(...p);colors.push(col.r,col.g,col.b);
        if(normal)normals.push([b,normal(u,v,p)]);
        if(material.map)uv.push(...(texture?texture(u,v,p):[.031,.938]));
        if(i&&j)indices.push(b-n-1,b-n,b,b-n-1,b,b-1);
      }
    }
    function finish(parent,name){
      if(!verts.length)return;
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(verts,3));
      g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
      if(uv.length)g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);g.computeVertexNormals();
      for(const [index,n] of normals)g.attributes.normal.setXYZ(index,...n);
      const mesh=new T.Mesh(g,material);mesh.name=name;parent.add(mesh);return mesh;
    }
    return {patch,finish,material,get count(){return verts.length/3;}};
  }
  const lacquer=mat(.57,.232,.83,spec.deco?{map:api.decals(spec)}:{});
  const paint=batch(lacquer), trim=batch(mat(.08,.61,.49)), metal=batch(mat(.72,.233,1.28));
  const glass=batch(mat(.944,.117,1.08));
  const glassTint=0x102032;
  const light=batch(lamp()), tail=batch(lamp()), clear=batch(mat(.12,.128,.85,{transparent:true,opacity:.131,depthWrite:false,forceSinglePass:true}));
  const lit=spec.lamp||0xe0f3ff;
  const shade=(h,f)=>color(h).clone().multiplyScalar(f);
  const wrap=(u,v,p)=>[.5+p[2]/4.4,p[1]/1.6];
  const sideColor=(u,v,p)=>shade(spec.deco?white:C,.51+.49*smooth((p[1]-.12)/.58));
  const topColor=spec.deco?white:C;
  const topUV=(u,v,p)=>[.5+p[0]*.5,.822];
  // Superellipsoids for filleted castings and recessed details.
  function blob(bin,c,r,tint,exp=1,rx=0,ry=0,n=q(12,8),m=q(6,4)){
    const sp=x=>Math.sign(x)*pow(abs(x)<1e-8?0:abs(x),exp);
    const ca=cos(rx),sa=sin(rx),cb=cos(ry),sb=sin(ry);
    bin.patch(n,m,(u,v)=>{
      const h=PI*(v-.5),a=tau*u,rad=sp(cos(h));
      const x=r[0]*rad*sp(cos(a)),y=r[1]*sp(sin(h)),z=r[2]*rad*sp(sin(a));
      const s=z*ca+y*sa;
      return add(c,x*cb+s*sb,y*ca-z*sa,s*cb-x*sb);
    },tint);
  }
  function line(bin,points,r,tint,n=5){
    if(!hero&&points.length>6) points=points.filter((p,i)=>i%2===0||i===points.length-1);
    const path=points.map(p=>new T.Vector3(...p));
    const basis=[];
    for(let i=0;i<points.length;i++){
      const d=new T.Vector3().subVectors(path[min(path.length-1,i+1)],path[max(0,i-1)]).normalize();
      const p=i?basis[i-1][0]:abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      const a=p.clone().addScaledVector(d,-p.dot(d)).normalize();
      const b=new T.Vector3().crossVectors(a,d);
      basis.push([a,b]);
    }
    bin.patch(n,points.map((_,i)=>i),(u,i)=>{
      const [a,b]=basis[i];
      return path[i].clone().addScaledVector(a,r*cos(u*tau)).addScaledVector(b,r*sin(u*tau)).toArray();
    },tint);
  }
  const seam=(pts,r=.0045,h=0x101320)=>line(trim,pts,r,h,hero?4:3);
  function circle(bin,project,x,y,rx,ry,r0,r1,h,n=q(24,12),uv){
    bin.patch(n,1,(u,v)=>{const a=tau*u,r=lerp(r0,r1,v);return project(x+r*rx*cos(a),y+r*ry*sin(a),v);},h,uv);
  }
  function ribbon(bin,pts,ax,ay,az,h){
    bin.patch(pts.map((_,i)=>i),1,(i,v)=>add(pts[i],v*ax,v*ay,v*az),h);
  }
  const id=spec.form,f=api.shape.f,axles=f.ax,[rear,front]=axles,R=f.r;
  const code={r32:"R 32",m46:"M 46",sti:"STI",p206:"206",raijin:"R 34",tora:"GT",rotor:"R 7",quak:"Q 1",apex:"X 01",vesper:"V 8",chronos:"C 88"}[id];
  // Trim sheet: a single sampler for number plates, lettering, badges,
  // radiator mesh and moulded lens ribs. Canvas Y runs from top to bottom.
  function trimSheet(){
    const a=document.createElement("canvas");a.width=1024;a.height=512;
    const c=a.getContext("2d");
    c.fillStyle="#10131b";c.fillRect(0,0,1024,512);
    c.textAlign="center";c.textBaseline="middle";
    c.fillStyle="#d8dfdf";c.fillRect(6,6,756,154);
    c.fillStyle="#0d1932";c.fillRect(12,12,744,142);
    c.fillStyle="#e1e6e5";c.fillRect(17,17,734,132);
    c.fillStyle="#003299";c.fillRect(18,18,63,131);
    c.fillStyle="#fcf1c2";c.font="bold 39px sans-serif";c.fillText("D",49,118);
    for(let i=0;i<12;i++){
      c.beginPath();c.arc(49+19*cos(i*PI/6),57+19*sin(i*PI/6),2.6,0,tau);c.fill();
    }
    c.fillStyle="#131923";c.font="700 138px sans-serif";c.fillText("ND",201,91,217);c.fillText(code,535,91,337);
    for(const [y,col] of [[56,"#f1ae42"],[111,"#72adcc"]]){
      c.fillStyle="#182131";c.beginPath();c.arc(325,y,22,0,tau);c.fill();
      c.fillStyle=col;c.beginPath();c.arc(325,y,19,0,tau);c.fill();
      c.fillStyle="#283341";c.fillRect(317,y-3,16,6);
    }
    c.fillStyle="#132238";c.fillRect(774,0,250,250);
    const metalGrad=c.createLinearGradient(0,18,0,212);
    for(const [t,h] of [[0,"#fff"],[.38,"#acb7bd"],[.5,"#f8fafc"],[.63,"#718694"],[1,"#e3f7ff"]])metalGrad.addColorStop(t,h);
    c.lineJoin="round";c.lineWidth=15;c.strokeStyle=metalGrad;c.beginPath();c.arc(899,125,108,0,tau);c.stroke();
    c.beginPath();c.moveTo(837,176);c.lineTo(863,67);c.lineTo(937,175);c.lineTo(962,66);c.lineWidth=24;c.stroke();
    c.font="italic 900 106px sans-serif";c.fillStyle="#e2ecfd";c.fillText(code.replace(" ",""),124,228,237);
    c.fillStyle="#080c13";c.fillRect(0,296,1024,216);
    c.lineWidth=2.3;
    for(let row=0;row<12;row++)for(let col=0;col<47;col++){
      const x=col*22+(row%2)*11,y=302+row*18;
      c.beginPath();
      for(let j=0;j<=6;j++)c.lineTo(x+12*sin(j*PI/3),y+12*cos(j*PI/3));
      c.lineWidth=3.5;c.strokeStyle="#495461";c.stroke();c.strokeStyle="#1a2433";c.lineWidth=1.35;c.stroke();
    }
    const tx=new T.CanvasTexture(a);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
  }
  const sheet=batch(mat(.21,.41,.6,(id==="vesper"||id==="ecto1")?{}:{map:trimSheet()}));
  function graphic(sign,w,h,y,z,area,x=0){
    sheet.patch(1,1,(u,v)=>[x+(u-.5)*w*sign,y+(v-.5)*h,z],white,
      (u,v)=>[(area[0]+u*area[2])/1024,1-(area[1]+(1-v)*area[3])/512]);
  }
  const coach=id==="chronos"?window.ND_CHRONOS:window.ND_MODELS;
  const mounts=id==="r32"?rhein():id==="vesper"?vesper():coach({
    T,body,batch,mat,lamp,insetLights,stitchFront,shape:api.shape,
    spec,id,hero,curve,f,axles,rear,front,R,K,lerp,mix,add,unit,smooth,steps,q,color,
    C,ink,rubber,steel,silver,white,lit,shade,paint,metal,trim,glass,glassTint,light,
    tail,clear,sheet,wrap,sideColor,topColor,topUV,blob,line,seam,circle,ribbon,graphic
  });
  // Vesper V8 · in Längsrichtung offene Heckwanne, separate schwingende Motoreinheit.
  function vesper(){
    lacquer.roughness=.346;lacquer.metalness=.5;
    glass.material.envMapIntensity=.67;glass.material.roughness=.151;
    metal.material.roughness=.32;metal.material.envMapIntensity=.85;
    const dark=0x141619,graphite=0x2d3036,edge=0x55585e,alloy=0x898782,black=0x050607;
    const bay=.606,arch=R+.057;
    const skin=api.shape.plan, top=api.shape.deck;
    const panel=(bin,a,b,c,d,h)=>bin.patch(1,1,(u,v)=>mix(mix(a,b,u),mix(d,c,u),v),h);
    function solid(bin,points,vec,h){
      const o=points.map(a=>add(a,...vec));
      panel(bin,...points,h);panel(bin,...o,h);
      points.forEach((a,i)=>{const j=(i+1)%4;panel(bin,a,points[j],o[j],o[i],h);});
    }
    const duct=(bin,x,y,profile,col,n=q(24,12))=>bin.patch(n,profile.map((_,i)=>i),(u,i)=>{
      const [z,r]=profile[i];return [x+r*cos(tau*u),y+r*sin(tau*u),z];
    },col);
    const rails=(p,r=.008,col=ink)=>line(metal,p,r,col,hero?6:4);
    // Outer panels retain true, open wheel arches at both detail levels.
    const bottom=z=>.212+.317*smooth((-z-1.58)/.54)+.053*smooth((z-1.85)/.5);
    function flank(k,z,y){
      const u=unit((y-.21)/(top(z)-.21));
      const x=skin(z)-.071*(1-u)**2+.013*sin(PI*u)-.007*smooth((u-.92)/.08);
      return [k*x,y,z+(.267*smooth((-z-1.97)/.49)-.127*smooth((z-2.03)/.32))*(1-u)];
    }
    const shoulder=(k,z)=>flank(k,z,top(z));
    function deck(k,z,u){
      const x=z<-1.045?bay:0;
      const a=shoulder(k,z),y=top(z);
      return [k*lerp(x,abs(a[0]),u),y+(1-u*u)*.027+.018*sin(u*PI),z];
    }
    // A vertical change at the ends of the wheel cuts must not kink the
    // reflections above them. Derive normals on the continuous body surface.
    function sideNormal(k,z,y){
      const a=flank(k,z+.002,y),b=flank(k,z-.002,y),c=flank(k,z,y+.002),d=flank(k,z,y-.002);
      const n=new T.Vector3(a[0]-b[0],0,a[2]-b[2]);
      return n.cross(new T.Vector3(c[0]-d[0],.004,c[2]-d[2])).normalize().toArray();
    }
    const sp=[-2.46,...steps(6,-2.39,rear-arch-.009)];
    for(const z of axles){
      sp.push(...steps(q(26,14),-PI/2,PI/2).map(a=>z+arch*sin(a)));
      sp.push(...(z===rear?steps(q(27,15),z+arch+.009,front-arch-.009):steps(8,z+arch+.009,2.35)));
    }
    function sill(z){
      const d=min(abs(z-front),abs(z-rear));
      return d>arch+1e-5?bottom(z):R+sqrt(max(0,arch*arch-d*d));
    }
    for(const k of K){
      paint.patch(sp,[0,.15,.38,.59,.78,.897,.926,.958,.984,1],(z,v)=>{
        // Keep the shoulder crease level despite the changing height of the cutout.
        const belt=.21+.897*(top(z)-.21);
        return flank(k,z,v<.897?lerp(sill(z),belt,v/.897):lerp(.21,top(z),v));
      },sideColor,wrap,(z,v,p)=>sideNormal(k,z,p[1]));
      const lip=sp.map(z=>flank(k,z,sill(z)));
      ribbon(trim,lip,-k*.163,0,0,dark);
      for(const z of axles){
        const arc=steps(q(32,16),-PI*.527,PI*.527);
        const ring=(a,r)=>flank(k,z+r*sin(a),R+r*cos(a));
        paint.patch(arc,3,(a,v)=>add(ring(a,arch+.024*v),k*(.005+.008*sin(PI*v)),0,0),sideColor,wrap);
        rails(arc.map(a=>add(ring(a,arch),k*.004,0,0)),.006,graphite);
        trim.patch(arc,1,(a,v)=>add(ring(a,arch),-k*v*.365,0,0),black);
        trim.patch(arc,1,(a,v)=>mix([k*.67,R,z],add(ring(a,arch),-k*.36,0,0),v),black);
      }
      // Split the deck into the two rear blades and the unbroken bonnet.
      const rearZ=steps(q(27,14),-2.46,-1.0451);
      const noseZ=steps(q(50,26),-1.045,2.35);
      for(const zs of [rearZ,noseZ]){
        paint.patch(zs,q(12,7),(z,u)=>deck(k,z,u),topColor,topUV);
        rails(zs.map(z=>shoulder(k,z)),.005,graphite);
      }
      ribbon(trim,rearZ.map(z=>deck(k,z,0)),0,-.415,.214,0x14161c);
      ribbon(trim,rearZ.map(z=>add(deck(k,z,0),0,-.414,.214)),.35*k,0,0,dark);
      // Recessed red blade lamps. The entire end face leans back at the top.
      const end=(u,v,d=0)=>add(mix([k*(bay+.359*u),.529+.017*u,-2.226],deck(k,-2.46,u),v),0,0,-d);
      paint.patch(q(12,7),3,(u,v)=>end(u,v),topColor,topUV);
      panel(trim,end(0,0),end(1,0),[k*.908,.486,-2.035],[k*bay,.485,-2.035],dark);
      panel(trim,end(0,0),end(0,1),[k*bay,.994,-1.827],[k*bay,.477,-1.801],dark);
      panel(paint,end(1,0),end(1,1),shoulder(k,-2.46),flank(k,-2.46,bottom(-2.46)),C);
      panel(trim,end(1,0),flank(k,-2.46,bottom(-2.46)),[k*.956,.475,-2.045],[k*.926,.526,-2.036],dark);
      const frame=(u,v,d)=>end(.078+.819*u+.054*(1-v),.089+.82*v,d);
      trim.patch(1,1,(u,v)=>frame(u,v,.009),black);
      rails([[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>frame(u,v,.012)),.012,edge);
      trim.patch(1,1,(u,v)=>frame(.15+.65*u+.1*(1-v),.12+.762*v,.019),0x310606);
      for(let j=0;j<5;j++)tail.patch(1,1,(u,v)=>frame(.267+.41*u+.012*j,.306+j*.099+.075*v,.025),j===4?0xff3d22:0xef160a);
      rails([end(.0,.44),[k*.432,.647,-2.133],[k*.186,.518,-2.063]],.031,graphite);
      rails([[k*.783,.582,-2.034],[k*.667,.381,-2.087],[k*.567,.324,-2.169],[k*.221,.305,-2.244]],.031,graphite);
      rails([[k*.605,.494,-2.091],[k*.489,.407,-2.12],[k*.235,.382,-2.258]],.021,edge);
      solid(trim,[[k*.762,.485,-2.119],[k*.538,.392,-2.119],[k*.284,.408,-2.223],[k*.642,.535,-2.233]],[0,.099,.098],dark);
      // Door, trailing bevel, latch, lower side pipes and tread plate.
      const door=(z,y)=>add(flank(k,z,y),k*.004,0,0);
      const corners=[[.677,.903],[.663,.405],[.632,.231],[-.468,.231],[-.823,.837],[-.75,.921]];
      const joint=corners.flatMap(([z,y],i)=>i?steps(8).slice(1).map(v=>door(lerp(corners[i-1][0],z,v),lerp(corners[i-1][1],y,v))):[door(z,y)]);
      seam(joint,.008,black);
      rails(steps(10).map(v=>add(door(lerp(-.505,-.854,v),lerp(.244,.865,v)),k*.012,0,0)),.011,graphite);
      blob(metal,door(-.604,.828),[.018,.016,.083],graphite,.35,0,0,8,4);
      blob(metal,door(.595,.725),[.01,.013,.013],alloy,.65,0,0,8,4);
      rails([[k*.814,.22,.883],[k*.945,.158,.753],[k*.984,.146,.657],[k*.984,.146,-.613],[k*.946,.171,-.735],[k*.838,.261,-.858]],.026,graphite);
      rails([[k*.86,.168,.782],[k*.903,.136,.627],[k*.903,.136,-.614],[k*.83,.252,-.843]],.019,edge);
      blob(metal,[k*.944,.159,-.146],[.045,.014,.446],edge,.24,0,0,8,4);
      if(hero)for(let i=0;i<18;i++)rails([[k*.914,.176,.246-.048*i],[k*.975,.176,.23-.048*i]],.005,graphite);
      for(const y of [.154,.202])rails([[k*.791,y,.79],[k*.956,y,.7],[k*1.004,y,.63],[k*1.004,y,.413]],.023,alloy);
    }
    blob(trim,[0,.312,.133],[.764,.145,1.963],black,.18);
    blob(trim,[0,.463,-1.513],[.677,.142,.593],dark,.23);
    solid(trim,[[-.229,.234,-2.249],[.229,.234,-2.249],[.33,.441,-2.217],[-.33,.441,-2.217]],[0,.058,.277],0x101215);
    rails([[-.327,.437,-2.223],[-.225,.237,-2.256],[.225,.237,-2.256],[.327,.437,-2.223]],.015,edge);
    for(let i=-3;i<=3;i++)rails([[i*.068,.273,-2.251],[i*.075,.397,-2.239]],.012,graphite);
    // Recessed fascia with slanted end caps, louvres and independent push bars.
    const nose=(k,u,v,d=0)=>add(mix([k*u*.907,.265,2.223],deck(k,2.35,u),v),0,0,d);
    for(const k of K){
      trim.patch(q(12,7),3,(u,v)=>nose(k,u,v),black);
      trim.patch(1,5,(u,v)=>mix(nose(k,1,v),flank(k,2.35,lerp(.265,.82,v)),u),dark);
      rails(steps(10).map(u=>nose(k,u,1,.005)),.013,graphite);
      rails(steps(5).map(v=>nose(k,1,v,.004)),.016,graphite);
      for(let i=0;i<9;i++){
        const x=.023+i*.05;
        rails([[x*k,.347,2.265],[x*k,.604,2.374],[x*k,.795,2.348]],.008,graphite);
      }
      const beam=(u,v,d)=>nose(k,.673+.302*u-.059*v,.711+.195*v-.052*u,d);
      metal.patch(3,2,(u,v)=>beam(u,v,.017),edge);
      light.patch(3,2,(u,v)=>beam(.061+.9*u,.12+.766*v,.022),shade(lit,1.52));
      light.patch(3,1,(u,v)=>beam(.12+.768*u,.59+.191*v,.023),shade(lit,5));
      for(const u of [.31,.59])rails([beam(u,.15,.025),beam(u-.016,.819,.025)],.003,dark);
      clear.patch(3,2,(u,v)=>beam(u,v,.031),white);
      const guard=[[.253,.292,2.415],[.379,.292,2.415],[.408,.616,2.514],[.284,.616,2.514]];
      solid(metal,guard.map(([x,y,z])=>[k*x,y,z]),[0,.104,-.252],graphite);
      solid(metal,[[k*.378,.267,2.348],[k*.864,.275,2.268],[k*.928,.635,2.353],[k*.411,.635,2.448]],[0,.041,-.159],0x22252a);
      rails([[k*.403,.641,2.451],[k*.78,.641,2.385],[k*.924,.64,2.354]],.009,edge);
      for(let i=0;i<7;i++)rails([nose(k,.95,.064+i*.079,.026),nose(k,1,.064+i*.079,.026)],.007,edge);
      rails(steps(25,.68,2.34).map(z=>add(deck(k,z,.81),0,.002,0)),.005,black);
      for(const z of [.805,2.255]){
        const p=deck(k,z,.771);
        blob(metal,add(p,0,.012,0),[.036,.013,.049],graphite,.38,0,0,8,4);
        rails([add(p,-k*.02,.028,0),add(p,k*.022,.028,0)],.006,alloy);
      }
    }
    solid(metal,[[-.279,.298,2.377],[.279,.298,2.377],[.298,.611,2.462],[-.298,.611,2.462]],[0,.052,-.197],0x1d2025);
    for(let i=-6;i<=6;i++)rails([[i*.042,.611,2.461],[i*.042,.65,2.343]],.006,edge);
    // Raised heat extractor. Slots sit above the actual bonnet crown.
    const scoop=z=>top(z)+.069+.055*smooth((2.109-z)/.344);
    for(const k of K){
      const zs=steps(24,.744,2.116);
      metal.patch(zs,4,(z,v)=>[k*(.342+.089*v),scoop(z)-.016*v*v,z],graphite);
      metal.patch(zs,1,(z,v)=>[k*(.431+.032*v),lerp(scoop(z)-.016,top(z)+.036,v),z],graphite);
      rails(zs.map(z=>[k*.344,scoop(z),z]),.006,edge);
      for(let i=0;i<5;i++){
        const z=.893+.206*i;
        blob(trim,[k*.451,scoop(z)-.053,z],[.011,.023,.078],black,.55,.033,0,10,4);
      }
    }
    trim.patch(1,22,(u,v)=>[.69*(u-.5),scoop(.746+1.366*v)-.02,.746+1.366*v],black);
    for(const z of [.744,2.116])trim.patch(4,1,(u,v)=>[(u-.5)*.884,lerp(top(z)+.029,scoop(z)-.016,v),z],dark);
    for(let j=0;j<10;j++){
      const z=.784+j*.131;
      metal.patch(6,2,(u,v)=>[.686*(u-.5),scoop(z+v*.086)-v*.017+.008*sin(PI*u),z+v*.086],j%3===0?edge:graphite);
      rails([[-.332,scoop(z),z],[0,scoop(z)+.009,z],[.332,scoop(z),z]],.004,edge);
    }
    // Low roof with one dark, reflective window per opening and thick pillars.
    const roof=(u,v)=>[u*(.667+.022*sin(PI*v)),1.294+.035*sin(PI*v)+.023*(1-u*u),.213-1.11*v-.033*u*u*(1-2*v)];
    paint.patch(steps(22,-1,1),16,roof,topColor,topUV);
    const screen=(u,v)=>add(mix([.814*u,.939+.027*(1-u*u),.694+.056*(1-u*u)],roof(u,0),v),0,0,.017*sin(PI*v));
    glass.patch(steps(20,-1,1),7,screen,0x0b1218);
    const back=(u,v)=>mix([.66*u,.902,-1.153],roof(u,1),v);
    glass.patch(steps(14,-1,1),4,back,0x0d131b);
    for(const fn of [screen,back])for(const v of [0,1]){
      const gasket=steps(24,-1,1).map(u=>fn(u,v));
      line(paint,gasket,v?.026:.019,C,7);
      rails(gasket.map(p=>add(p,0,-.013,fn===screen?.009:-.009)),.008,black);
    }
    const side=(k,u,v)=>mix([k*(.814+.035*sin(PI*u)),.939+.029*u,.694-1.927*u],roof(k,u),v);
    for(const k of K){
      glass.patch(15,6,(u,v)=>side(k,u,v),0x080c10);
      const windowBase=steps(18).map(u=>side(k,u,0));
      paint.patch(steps(24),5,(u,v)=>{
        const a=side(k,u,0),b=shoulder(k,a[2]);return add(mix(a,b,v),0,.009*sin(v*PI),0);
      },topColor,topUV);
      rails(windowBase,.015,dark);
      rails(windowBase.map(p=>add(p,k*.014,.003,0)),.005,edge);
      line(paint,steps(17).map(v=>roof(k,v)),.028,C,7);
      line(paint,steps(8).map(v=>screen(k,v)),.036,C,8);
      rails(steps(9).map(v=>add(screen(k,v),-k*.024,0,.016)),.009,black);
      for(const u of [.035,.59,.623,.985])rails(steps(6).map(v=>side(k,u,v)),.016,graphite);
      trim.patch(1,4,(u,v)=>add(side(k,.59+.033*u,v),k*.006,0,0),black);
      const pillar=(u,v)=>mix(side(k,1,v),mix([k*lerp(.637,.87,u),.974+.052*u,-1.624],roof(k,1),v),u);
      paint.patch(8,6,pillar,topColor,topUV);
      paint.patch(6,5,(u,v)=>mix(back(k,v),pillar(u,v),1-u),topColor,topUV);
      paint.patch(5,6,(u,v)=>mix(side(k,1,v),back(k,v),u),topColor,topUV);
      paint.patch(4,4,(u,v)=>mix(back(k,v),mix([k*.614,.999,-1.592],roof(k,1),v),u),topColor,topUV);
      rails([[k*.677,1.279,-.84],[k*.749,1.19,-1.191],[k*.816,1.094,-1.565],[k*.891,1.035,-1.93],[k*.897,1.012,-2.116]],.026,graphite);
      rails([[k*.55,1.231,-.942],[k*.308,.976,-1.276],[k*.153,.688,-1.503]],.03,graphite);
      rails([[k*.654,1.238,-.936],[k*.579,.958,-1.34],[k*.52,.625,-1.491]],.027,edge);
      rails([[k*.505,1.219,-.962],[k*.046,.949,-1.165],[-k*.343,.796,-1.264]],.022,graphite);
    }
    blob(trim,[0,1.218,-.969],[.179,.048,.045],black,.27);
    tail.patch(1,1,(u,v)=>[(u-.5)*.242,1.202+.03*v,-1.017],0x850d0a);

    // All moving castings, headers and bolts share one mesh and one cast metal finish.
    const v8=new T.Group(),machine=batch(mat(.65,.385,.74));
    v8.name="V8";body.add(v8);
    const tube=(p,r,h=alloy,n=q(9,5))=>line(machine,p,r,h,n);
    const block=(p,r,h,e=.28,rx=0,ry=0,n=q(12,8),m=q(6,4))=>blob(machine,p,r,h,e,rx,ry,n,m);
    const endcap=(x,y,z,r,h)=>duct(machine,x,y,[[z+.024,r],[z,r],[z-.004,r*.82],[z-.004,.001]],h,q(14,8));
    block([0,.733,-1.759],[.405,.184,.491],0x2d3034,.32);
    block([0,.97,-1.68],[.14,.136,.493],0x555453,.52,-.092);
    for(const k of K){
      // Cylinder heads, camshaft covers and four individual primary pipes per bank.
      block([k*.306,.852,-1.762],[.147,.117,.436],0x4c4946,.29,-.072);
      block([k*.312,.944,-1.761],[.136,.081,.423],0x646260,.42,-.086);
      for(const x of [.224,.391]){
        tube([[k*x,.988,-1.374],[k*x,.934,-2.196]],.039,edge);
        endcap(k*x,.93,-2.209,.057,0x373737);
        endcap(k*x,.93,-2.222,.039,0x87827c);
      }
      for(let j=0;j<4;j++){
        const z=-1.426-j*.204,y=1.049-j*.018;
        block([k*.313,y-.046,z],[.147,.048,.084],j%2?0x605e5c:0x545451,.29,-.08);
        tube([[k*.186,y-.016,z],[k*.228,y+.014,z],[k*.388,y+.014,z],[k*.433,y-.018,z]],.012,0x9e9a98,6);
        for(const x of [.195,.43]){
          tube([[k*x,y-.016,z],[k*x,y+.023,z]],.014,silver,6);
          if(hero)block([k*x,y+.022,z],[.014,.005,.014],0x56514b,.6,0,0,6,2);
        }
        const drop=.653+.03*j;
        tube([[k*.422,y-.168,z],[k*.495,y-.168,z-.018],[k*.522,y-.203,z-.048],[k*.537,drop+.028,z-.079],[k*.508,drop,z-.111],[k*.457,drop,z-.18]],.027,0x857663,7);
        if(hero)tube([[k*.29,y+.004,z-.046],[k*.33,y+.026,z-.053],[k*.459,y-.014,z-.068],[k*.467,y-.109,z-.082]],.009,dark,5);
      }
      if(hero)for(const z of [-1.69,-1.815,-1.94]){
        tube([[k*.484,.686,z],[k*.493,.685,z-.026]],.048,graphite);
      }
      tube([[k*.288,.741,-1.466],[k*.49,.735,-1.428],[k*.53,.887,-1.389],[k*.533,1.022,-1.376],[k*.568,1.133,-1.353]],.054,edge);
      tube([[k*.563,1.117,-1.356],[k*.575,1.152,-1.348]],.06,0xb9b5b1);
      block([k*.576,1.152,-1.348],[.051,.004,.051],dark,.9,.20);
      tube([[k*.462,.689,-1.541],[k*.484,.67,-1.873],[k*.509,.696,-2.091],[k*.499,.691,-2.19],[k*.429,.66,-2.257],[k*.336,.638,-2.288],[k*.141,.637,-2.316]],.041,0x766f64);
      tube([[k*.282,.637,-2.3],[k*.213,.637,-2.306]],.053,edge);
      tube([[k*.259,.637,-2.303],[k*.244,.637,-2.303]],.055,0xcac2bb);
      tube([[k*.13,.588,-2.266],[k*.228,.51,-2.246],[k*.345,.491,-2.221],[k*.457,.501,-2.228],[k*.482,.514,-2.292]],.034,alloy);
      duct(machine,k*.482,.514,[[-2.25,.04],[-2.32,.042],[-2.323,.032],[-2.273,.031],[-2.271,0]],(u,i)=>i<3?steel:black,14);
      tube([[k*.404,.5,-1.78],[k*.416,.381,-2.027],[k*.187,.319,-2.129],[k*.141,.319,-2.172]],.022,graphite);
      tube([[k*.07,.844,-2.202],[k*.156,.783,-2.258],[k*.246,.797,-2.304],[k*.309,.862,-2.204]],.018,graphite,6);
    }
    for(let i=0;i<5;i++){
      const z=-2.271-i*.023;
      duct(machine,0,.642,[[z,.152],[z-.005,.161],[z-.013,.161],[z-.018,.153]],i%2?edge:0x454342,20);
    }
    block([0,.873,-2.151],[.117,.089,.133],0x736d67,.47);
    block([0,.688,-2.185],[.162,.184,.114],0x47433f,.54);
    for(let i=0;i<8;i++){
      const z=-1.419-.092*i,y=1.125-.0085*i;
      tube([[-.109,y-.066,z],[-.073,y-.025,z],[0,y-.012,z],[.073,y-.025,z],[.109,y-.066,z]],.009,0x777672,5);
    }
    // Deep, hollow turbine. A small amber ring stays visible between boosts.
    duct(machine,0,.642,[[-2.217,.126],[-2.291,.159],[-2.318,.16],[-2.345,.141],[-2.4,.142],[-2.414,.165],[-2.45,.166],[-2.467,.153],[-2.467,.125],[-2.458,.116],[-2.397,.103],[-2.354,.102],[-2.351,0]],
      (u,i)=>[edge,alloy,alloy,graphite,graphite,steel,edge,alloy,0xc2b7a7,0x61341f,0x431e0c,black,black][i],q(36,20));
    duct(light,0,.642,[[-2.401,.106],[-2.389,.106],[-2.379,.094]],0xe46319);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      if(hero)endcap(.138*cos(a),.642+.138*sin(a),-2.472,.008,graphite);
      machine.patch(2,1,(u,v)=>{const a=(j+u*.88+v*.45)*tau/12,r=.02+v*.074;return [r*cos(a),.642+r*sin(a),-2.366-.011*u];},0x552a1a);
    }
    machine.finish(v8,"V8 · Krümmer, Ansaugung und Turbine");
    // Tuning wings mount on the two blades, clear of the exposed engine.
    if(spec.wing===2)for(const k of K){
      solid(paint,[[k*.61,.99,-2.421],[k*1.04,.961,-2.421],[k*1.051,1.018,-2.48],[k*.612,1.047,-2.48]],[0,-.023,0],C);
    }
    if(spec.wing>2){
      const large=spec.wing===4,span=large?1.122:.992,h=large?1.338:1.209,bin=large?trim:paint,col=large?graphite:C;
      for(const k of K){
        solid(metal,[[k*.761,1.006,-2.045],[k*.761,1.008,-1.88],[k*.761,h,-2.056],[k*.761,h,-2.166]],[k*.031,0,0],graphite);
        if(large)solid(bin,[[k*span,h-.05,-2.266],[k*span,h-.057,-1.956],[k*span,h+.046,-1.992],[k*span,h+.087,-2.252]],[k*.018,0,0],col);
      }
      blob(bin,[0,h,-2.116],[span,.025,large?.147:.117],col,.19,.139);
    }
    return {track:.873,len:5.03,w:2.126,back:-2.467,pipeX:0,single:true,exY:.642,
      lampY:.807,tailZ:-2.405,tailX:.834,hoodY:1.246,hoodZ:1.091,caliper:0x99351c,v8,cast:machine.material};
  }
  // V64: Frontblech, Falz, Reflektorwanne und Glas teilen denselben Ausschnitt.
  // Werte pro Modell: Innenkante, Außenkante, Eckradius, Unter- und Oberkante.
  function insetLights(k,skin,base,rows,top,deckPoint,rearLamp=0){
    const shapes=rearLamp?{
      r32:[.502,.984,.065,t=>.648+.011*t,t=>.885+.009*t],
      m46:[.316,.936,.115,t=>.63+.04*t,t=>.819+.057*t],
      sti:[.484,.956,.139,t=>.595+.055*t,t=>.821+.092*t-.074*t*t],
      p206:[.544,.971,.225,t=>.614+.046*t+.092*t*t,t=>.807+.164*sin(t*PI*.72)],
      raijin:rearLamp===1?[.307,.568,.5,t=>.636,t=>.886]:[.62,.886,.5,t=>.651,t=>.871],
      tora:[.199,.949,.137,t=>.615+.024*t,t=>.829+.033*t]
    }:{
      r32:[.35,.876,.109,t=>.569+.013*t,t=>.754+.022*t],
      m46:[.318,.921,.105,t=>.565+.041*t-.014*sin(PI*3*t)**2,t=>.723+.042*t],
      sti:[.344,.919,.18,t=>.558+.072*t+.043*abs(2*t-1)**3,t=>.764+.048*t+.024*sin(PI*t)],
      p206:[.32,.93,.21,t=>.507+.042*t+.118*t*t,t=>.593+.205*t+.034*sin(PI*t)],
      raijin:[.365,.926,.096,t=>.6+.041*t,t=>.758+.033*t],
      tora:[.291,.931,.225,t=>.482+.049*t+.096*t*t,t=>.624+.138*t+.029*sin(PI*t)]
    };
    const [a,b,r,lo,hi]=shapes[id],span=b-a;
    const us=hero?[0,.003,.012,.026,.047,.075,.11,.15,.2,.26,.32,.38,.44,.5,.56,.62,.68,.74,.8,.85,.89,.925,.953,.974,.988,.997,1]:
      [0,.013,.046,.1,.18,.28,.39,.5,.61,.72,.82,.9,.954,.987,1];
    const x=t=>lerp(a,b,t),all=[...steps(q(9,5),rearLamp===2?.596:0,a).slice(0,-1),...us.map(x),...(rearLamp?steps(q(5,3),rearLamp===1&&id==="raijin"?.596:1,b):steps(q(7,4),b,1)).slice(1)];
    const arc=t=>.5*(1-sqrt(max(0,1-unit(1-min(t,1-t)/r)**2)));
    function edge(u,v){
      const t=unit((u-a)/span),f=arc(t);
      return lerp(lo(t),hi(t),lerp(f,1-f,v));
    }
    const start=u=>max(0,(edge(u,1)-top(u))/.65);
    const tint=(u,h,p)=>shade(C,.54+.46*smooth((p[1]-.12)/.452));
    // Cut at the lower and upper edges, including the bonnet on swept lamps.
    const lower=rows.filter(h=>h<.83);lower.push(.91);
    paint.patch(all,lower,(u,h)=>skin(u,min(h,edge(u,0)),0),tint);
    paint.patch(all,q(5,3),(u,v)=>skin(u,lerp(min(top(u),edge(u,1)),top(u),v),0),tint);
    if(deckPoint)paint.patch(all,q(21,9),(u,v)=>deckPoint(u,lerp(start(u),1,v)),topColor,topUV);
    // The front strip must end at u=1. Share the exact outer edge with the
    // fender in both LODs, including its extra samples above the lamp.
    if(!rearLamp){
      const h=top(1),y=edge(1,0);
      start.rim=[...lower.filter(v=>v<y),...steps(q(5,3),y,h)].map(v=>unit((v-base)/(h-base)));
      start.columns=all;
    }
    function surface(t,v,d=0){
      const u=x(t),y=edge(u,v),h=top(u),s=u**5;
      const p=y<=h?skin(u,y,0):deckPoint(u,(y-h)/.65);
      return add(p,k*s*d,d*(.16+.77*smooth((y-h+.037)/.084)),(rearLamp?-1:1)*d*(1-.64*s));
    }
    const inset=(t,v,d)=>surface(.011+.978*t,.038+.924*v,d);
    for(const side of [0,1]){
      const lip=(t,j)=>mix(surface(t,side),inset(t,side,-.006),j);
      paint.patch(us,1,lip,shade(C,.76));
      trim.patch(us,1,(t,j)=>inset(t,side,-.006-.057*j),ink);
      seam(us.map(t=>inset(t,side,-.003)),.0032);
    }
    for(const side of [0,1]){
      trim.patch(7,1,(v,j)=>inset(side,v,-.006-.057*j),ink);
      paint.patch(7,1,(v,j)=>mix(surface(side,v),inset(side,v,-.006),j),shade(C,.72));
    }
    if(rearLamp){
      const cover=(t,v,d)=>inset(t,v,d+.003*sin(PI*t)*sin(PI*v));
      function band(bin,l,h,tint,s=.018,e=.982,d=-.012){
        bin.patch(us,q(4,2),(u,v)=>cover(lerp(s,e,u),lerp(l,h,v),d),
          (u,v)=>shade(tint,.52+.37*sin(PI*v)+.075*cos(28*PI*u)));
      }
      function ring(t,v,rx,ry,whiteCenter=false){
        const point=(u,w,d)=>id==="raijin"?skin(x(u),lerp(lo(u),hi(u),w),d):cover(u,w,d);
        const part=(bin,i,o,d,col)=>circle(bin,(u,w)=>point(u,w,d),t,v,rx,ry,i,o,col,q(32,14));
        part(trim,0,1.04,-.026,0x250810);
        part(metal,.83,1,-.022,0x711426);
        part(tail,.46,.88,-.017,(u,v)=>shade(0xe81324,.57+.31*sin(PI*v)+.09*cos(16*tau*u)));
        part(metal,.32,.46,-.019,0x591021);
        part(whiteCenter?metal:tail,0,.32,-.015,whiteCenter?0xd4e3ed:0x9e0713);
        if(hero){
          part(tail,.77,.799,-.014,0xff5249);
          part(metal,.91,.939,-.014,0x9b2b36);
        }
      }
      trim.patch(us,4,(t,v)=>cover(t,v,-.039),id==="tora"?0x160f17:0x430a16);
      if(id==="raijin"){
        // Round lamps sit in separate circular wells, divided by painted metal.
        ring(.5,.5,.437,.423,rearLamp===2);
      }else if(id==="tora"){
        for(const [x,w,h] of [[.135,.098,.335],[.365,.108,.381],[.614,.101,.348],[.839,.091,.296]])ring(x,.5,w,h,x<.2);
      }else if(id==="sti"||id==="p206"){
        band(tail,.04,.268,0xc30719,.018,.982,-.031);
        band(metal,.339,.515,0xb6b8bf,.018,.982,-.032);
        band(tail,.6,.946,0xb80919,.018,.982,-.031);
        const hatch=id==="p206";
        ring(.262,hatch?.407:.64,.186,.305);
        ring(.714,hatch?.6:.535,.18,.295,hatch);
      }else{
        const golf=id==="r32";
        band(tail,.036,golf?.316:.442,0xd8091d);
        band(metal,golf?.364:.493,golf?.559:.687,0xc8d1d6,.018,golf?.43:.982);
        if(golf){
          band(metal,.364,.56,0x731421,.43,.982);
          band(metal,.592,.754,0x9d391b);
        }
        band(tail,golf?.798:.746,.962,0xda1022);
        if(hero)for(const y of (golf?[.13,.22,.46,.66,.876]:[.16,.302,.581,.852])){
          line(trim,us.map(t=>cover(t,y,-.009)),.0013,0x530a14,3);
        }
      }
      if(hero)clear.patch(us,8,(t,v)=>cover(t,v,-.002),id==="tora"?0x544353:0xb73947);
      return;
    }
    const back=(t,v,d)=>mix(inset(t,0,d),inset(t,1,d),v);
    metal.patch(us,q(5,2),(t,v)=>back(t,v,-.062),(t,v)=>shade(0x364052,.34+.72*(1-v)));
    function projector(t,rad,halo=false){
      const u=x(t),height=hi(t)-lo(t),rx=rad/span,ry=rad/height;
      const ring=(bin,i,o,d,e,col)=>circle(bin,(s,v,j)=>back(s,v,lerp(d,e,j)),t,.49,rx,ry,i,o,col,q(28,12));
      ring(trim,0,1.08,-.059,-.036,0x080e17);
      ring(metal,.24,.93,-.052,-.026,(u,v)=>shade(silver,.23+.42*cos(12*tau*u)**2+.28*v));
      ring(metal,.93,1,-.026,-.031,0x8194ab);
      ring(trim,.16,.63,-.044,-.024,0x172233);
      ring(metal,.45,.57,-.021,-.024,steel);
      ring(light,0,.445,-.013,-.019,(u,v)=>shade(lit,2.1-1.42*v));
      if(halo)ring(light,.734,.846,-.023,-.023,shade(lit,1.35));
      if(hero)circle(light,(s,v)=>back(s,v,-.012),t-rx*.11,.49+ry*.19,rx*.19,ry*.074,0,1,white,10);
    }
    const halo=id==="m46";
    if(id==="r32"){projector(.19,.069);projector(.69,.078);}
    else if(id==="tora"){projector(.205,.054);projector(.461,.062);projector(.708,.048);}
    else{
      projector(.186,id==="sti"?.062:id==="p206"?.047:.054,halo);
      projector(.471,id==="sti"?.073:id==="p206"?.054:.061,halo);
    }
    if(id!=="tora"){
      const mid=id==="r32",l=mid?.358:.704,w=mid?.143:.208;
      const reflector=(u,v,d)=>back(l+w*u,.176+.642*v,d);
      metal.patch(q(16,6),3,(u,v)=>reflector(u,v,-.032),(u,v)=>shade(silver,.15+.46*sin(u*PI*8)**2+.17*v));
      light.patch(q(16,6),2,(u,v)=>reflector(.08+.84*u,.18+.21*v,-.024),0xf8942b);
      if(hero)for(let j=1;j<9;j++)line(metal,[reflector(j/10,.02,-.023),reflector(j/10,.98,-.023)],.0014,steel,4);
    }
    if(hero){
      const glassAt=(t,v)=>inset(t,v,-.002+.005*sin(PI*t)*sin(PI*v));
      clear.patch(us,10,glassAt,0xabc6db);
      line(metal,us.map(t=>inset(t,.07,-.009)),.0024,0xaabaca,4);
      line(trim,us.map(t=>inset(t,.95,-.008)),.0032,ink,4);
    }
    return start;
  }
  function stitchFront(zs,bands,rim,section,normal){
    paint.patch(zs.slice(0,-1),bands,section,sideColor,wrap,normal);
    const a=zs[zs.length-2],b=zs[zs.length-1];
    let i=0,j=0;
    while(i+1<bands.length||j+1<rim.length){
      const ni=bands[i+1]??Infinity,nj=rim[j+1]??Infinity;
      const left=bands[i],right=rim[j];
      if(ni<=nj)i++;
      if(nj<=ni)j++;
      const h=(z,t)=>z===a?(t?bands[i]:left):(t?rim[j]:right);
      paint.patch([a,b],1,(z,t)=>section(z,h(z,t)),(z,t,p)=>sideColor(z,h(z,t),p),
        (z,t,p)=>wrap(z,h(z,t),p),normal?(z,t,p)=>normal(z,h(z,t),p):null);
    }
  }
  function rhein(){
    // Body shell. Wheel openings are cut into the flank, not painted circles.
    const arch=.358,edge=1.708;
    const base=.14, belt=z=>.928-.026*z;
    const shoulder=curve([[-edge,.904],[-1.28,.884],[-.44,.853],[.82,.835],[1.23,.841],[edge,.785]]);
    const sideSection=curve([[0,.825],[.038,.851],[.076,.851],[.13,.834],[.345,.847],[.57,.861],[.798,.863],[.945,.854],[1,.84]]);
    function radius(z,y){
      return Math.hypot(abs(z-(z>0?front:rear)),max(0,y-R));
    }
    function sideWidth(z,y){
      const t=unit((y-base)/(shoulder(z)-base));
      const d=radius(z,y);
      return sideSection(t)+(.041*smooth((.595-d)/.22)+.008*smooth((.39-d)/.025))*(1-smooth((t-.895)/.12))
        -.019*smooth((abs(z)-1.51)/.22);
    }
    function sillY(z){
      const dist=abs(z-(z>0?front:rear));
      return dist<arch?R+sqrt(max(0,arch*arch-dist*dist)):base;
    }
    // Nose and hatch are wrapped continuously into the quarter panels.
    const bumper=curve([[0,2.053],[.035,2.094],[.087,2.083],[.218,2.108],[.285,2.102],[.345,2.087],[.392,2.049],[.432,2.048],[.602,2.002],[.63,1.968],[.645,1.91]]);
    const boot=curve([[0,1.955],[.066,1.999],[.236,2.041],[.308,2.047],[.343,2.039],[.381,2.001],[.395,1.959],[.52,1.944],[.74,1.915],[.80,1.897]]);
    function face(sign,u,y,off=0){
      const t=abs(u),w=sideWidth(sign*edge,y);
      const x=w*(1.2*u-.2*u**7),bend=.38*t*t+.62*t**7;
      const c=sign>0?bumper(y-base):boot(y-base);
      return [x+off*u**5,y,sign*(lerp(c,edge,bend)+off*(1-.64*t**5))];
    }
    const nose=(u,y,o)=>face(1,u,y,o),back=(u,y,o)=>face(-1,u,y,o);
    const panelSteps=q(24,14);let noseBorder;
    for(const k of K){
      for(const dir of K){
          const ys=(dir===1?[0,.016,.034,.054,.088,.155,.224,.28,.316,.346,.378,.394,.403,.433,.515,.597,.625,.637,.645]:
          [0,.026,.067,.135,.234,.304,.325,.345,.363,.38,.39,.395,.421,.53,.648,.74,.764]).map(t=>t+base);
        if(dir===1)noseBorder=insetLights(k,(u,y,o)=>nose(k*u,y,o),base,ys,()=>.785);
        else insetLights(k,(u,y,o)=>back(k*u,y,o),base,ys,()=>.904,null,1);
      }
      const arcs=q(34,20);
      const side=(z,y)=>[k*sideWidth(z,y),y,z];
      const zs=[-edge,rear-arch-.016,rear-arch-.003,
        ...steps(arcs,PI-.015,.015).map(a=>rear+arch*cos(a)),rear+arch+.003,rear+arch+.017,
        ...steps(q(23,13),rear+arch+.055,front-arch-.055),
        front-arch-.017,front-arch-.003,...steps(arcs,PI-.015,.015).map(a=>front+arch*cos(a)),front+arch+.003,front+arch+.016,edge];
      const bands=hero?[0,.014,.026,.04,.061,.084,.113,.154,.22,.33,.449,.58,.69,.79,.875,.94,.98,1]:
        [0,.037,.08,.159,.3,.56,.78,.915,1];
      // Normals from the continuous skin avoid waviness where the sampling
      // of the door surface follows the curved edges of the wheel arches.
      function sideNormal(z,v,p){
        const y=p[1],e=.001;
        const dy=sideWidth(z,y-e)-sideWidth(z,y+e);
        const dz=sideWidth(z-e,y)-sideWidth(z+e,y);
        const inv=1/Math.hypot(2*e,dy,dz);
        return [-2*e*inv,-dy*k*inv,-dz*k*inv];
      }
      const section=(z,v)=>side(z,lerp(sillY(z),shoulder(z),v));
      // Stitch the last side strip to the bumper without inserting a T-junction.
      stitchFront(zs,bands,noseBorder.rim,section,hero?sideNormal:null);
      for(const a of axles){
        const lip=[side(a-arch-.003,base),side(a-arch,R),
          ...steps(arcs-2,PI-.08,.08).map(t=>side(a+arch*cos(t),R+arch*sin(t))),side(a+arch,R),side(a+arch+.003,base)];
        ribbon(paint,lip,-k*.016,0,0,shade(C,.59));
        ribbon(trim,lip.map(p=>add(p,-k*.016,0,0)),-k*.286,0,0,ink);
        trim.patch(arcs,1,(u,v)=>[k*.571,lerp(.125,R+arch*sin(PI*u),v),a+arch*cos(PI*u)],ink);
      }
      // Rolled shoulder from door skin to window seals and to hood perimeter.
      const topW=z=>.797+.025*smooth((z-.865)/.843);
      function upper(z,v){
        const b=shoulder(z),top=lerp(belt(z),b,smooth((z-.865)/.843));
        const x=lerp(sideWidth(z,b),topW(z),v*v);
        return [k*x,lerp(b,top,sin(v*PI*.5)),z];
      }
      paint.patch(steps(q(47,25),-edge,edge),q(6,4),upper,C);
      if(hero){
        function linePoint(z,y){return add(side(z,y),k*.001,0,0);}
        const door=[];
        for(const z of [-.426,.841]){
          const end=z>0?-.045:.083;
          const run=steps(16).map(t=>linePoint(z+end*t**6,lerp(shoulder(z),.271,t)));
          run.unshift(...steps(5,1,.05).map(v=>upper(z,v)));
          const z0=z+end, dz=z>0?-.071:.083;
          for(const t of steps(5,.1,PI/2))run.push(linePoint(z0+dz*(1-cos(t)),.271-.038*sin(t)));
          if(z<0)door.push(...run);else door.push(...run.reverse());
        }
        seam(door,.0041);
        // Narrow rubbing strips, handle pocket, side marker and petrol door.
        for(const [a,b] of [[-.879,-.44],[-.414,.839]]){
          paint.patch(12,6,(u,v)=>{
            const z=lerp(a,b,u),y=.459+.029*v-.006*z;
            return add(side(z,y),k*(.006+.012*sin(PI*v)),0,0);
          },shade(C,.93));
          seam(steps(10,a,b).map(z=>linePoint(z,.455-.006*z)),.0033);
        }
        blob(trim,[k*.86,.786,-.261],[.006,.042,.071],shade(C,.27));
        blob(paint,[k*.874,.788,-.255],[.022,.017,.106],C,.6);
        blob(metal,[k*.889,.788,-.332],[.006,.008,.009],steel);
        blob(metal,[k*.88,.756,.966],[.009,.016,.042],silver,.59);
        if(k<0)seam(steps(28,0,tau).map(t=>linePoint(-1.463+.072*cos(t),.796+.072*sin(t))),.0036);
        
        seam(steps(12,-edge,-1.546).map(z=>linePoint(z,.656-.133*((z+edge)/.162)**1.37)),.0042);
      }
    }
    blob(trim,[0,.265,0],[.748,.129,1.828],ink,.14,0,0,16,6);
    // A-pillar, C-pillar and matching windscreen boundaries.
    const pillar=(dir,v)=>dir===1?.865-.723*(.884*v+.116*v*v):-edge+.356*(.77*v+.23*v*v);
    const cabinW=v=>.797-.102*v-.067*v*v;
    const header=z=>1.392-.034*(z+.61)**2;
    const height=(z,v)=>lerp(belt(z),header(z),v);
    function wind(dir,t,v,off=0){
      const z=pillar(dir,v),crown=1-t*t;
      const bow=dir===1?lerp(.154,.094,v):lerp(.165,.102,v);
      return [cabinW(v)*t,height(z,v)+crown*lerp(.012,.053,v)+off*.57,
         z+dir*(bow*crown+off)];
    }
    const beltFront=(u,v)=>nose(u,.785,v);
    // Hood and the upper tailgate lip share edges with the glazing.
    for(const k of K){
      function hood(u,v){
        const a=beltFront(k*u,0),b=wind(1,k*u,0);
        const p=mix(a,b,v),z=lerp(edge,.865,v),h=shoulder(z);
        const rise=lerp(belt(z),h,smooth((z-.865)/.843))-lerp(.785,belt(.865),v);
        p[0]+=k*u*(topWidthAt(z)-lerp(topWidthAt(edge),.797,v));
        p[1]+=rise*u**4+(.064*pow(v,.56)*(1-v)+.014*sin(v*PI))*(1-u**6)
          +(.014*smooth((u-.56+.12*v)/.085)-.014*smooth((u-.8)/.17))*sin(PI*v);
        return p;
      }
      function topWidthAt(z){return .797+.025*smooth((z-.865)/.843);}
      paint.patch(noseBorder.columns,q(18,10),hood,topColor,topUV);
      paint.patch(panelSteps,7,(t,v)=>{
        const a=back(k*t,.904,0),b=wind(-1,k*t,0),p=mix(a,b,v);
        p[0]+=k*(v*v-v)*(.797-sideWidth(-edge,.904))*t**6;
        p[1]+=.008*sin(PI*v)*(1-t**6)+(sin(PI*v*.5)-v)*(belt(-edge)-.904)*t**6;return p;
      },C);
      if(hero){
        seam(steps(22).map(v=>hood(.743+.16*v,v)),.0039);
        seam(steps(20).map(u=>hood(u*.743,.086+.038*(1-u*u))),.0043);
        seam(steps(15).map(u=>wind(1,u*k,0,.001)),.0058);
      }
    }
    // Genuine openings: body, rubber and glass terminate on the same perimeter.
    const windowRows=hero?[0,.029,.052,.08,.105,.15,.23,.35,.47,.59,.72,.81,.875,.912,.94,.963,.986,1]:
        [0,.052,.105,.23,.47,.72,.875,.94,1];
    for(const k of K){
      const cabin=(z,v,off=0)=>[k*(cabinW(v)+off),height(z,v),z];
      const left=v=>-1.383+.29*v+.062*(1-smooth((v-.052)/.122))+.045*smooth((v-.814)/.126);
      const right=v=>pillar(1,v)-.077-.04*smooth((v-.81)/.13);
      const post=v=>-.426-.083*v;
      const bands=[
        [v=>pillar(-1,v),left,paint,C,6],
        [left,v=>post(v)-.018,glass,glassTint,10],
        [v=>post(v)-.018,v=>post(v)+.028,paint,C,2],
        [v=>post(v)+.028,right,glass,glassTint,12],
        [right,v=>pillar(1,v),paint,C,3]
      ];
      for(const [a,b,bin,tint,n] of bands){
        const shape=(u,v)=>cabin(lerp(a(v),b(v),u),v);
        if(bin!==glass){bin.patch(n,windowRows,shape,tint);continue;}
        const rows=windowRows.filter(t=>t>=.052&&t<=.94);
        paint.patch(n,[0,.052],shape,C);
        paint.patch(n,[.94,1],shape,C);
        const cut=(u,v)=>cabin(lerp(a(v),b(v),u),v,-.007);
        glass.patch(n,rows,cut,glassTint);
        for(const u of [0,1]){
          const edge=rows.map(v=>shape(u,v));
          ribbon(trim,edge,k*-.012,0,0,rubber);
          seam(edge,hero?.011:.013,rubber);
        }
        for(const v of [.052,.94]){
          const edge=steps(n).map(u=>shape(u,v));
          ribbon(trim,edge,k*-.011,0,0,rubber);
          seam(edge,v<.1?.012:.009,rubber);
        }
        if(hero)seam(steps(n).map(u=>add(shape(u,.052),k*.003,-.012,0)),.0026,steel);
      }
      if(hero){
        seam(steps(12).map(v=>cabin(post(v)+.003,v,.001)),.0039);
        seam(steps(12).map(v=>cabin(pillar(1,v)-.03,v,.001)),.0038);
      }
      // Side mirror plinth, lower gasket, painted upper cap and mirrored insert.
      const z=.639;
      blob(trim,[k*.784,.974,z],[.021,.067,.111],ink,.52,-.17);
      blob(trim,[k*.851,.947,z],[.113,.026,.057],rubber,.59);
      blob(trim,[k*.935,.978,z],[.111,.051,.07],rubber,.54,0,k*.207);
      blob(paint,[k*.935,1.001,z+.008],[.112,.045,.069],C,.6,0,k*.207);
      blob(metal,[k*.922,.986,z-.057],[.094,.039,.009],0x8e9eaf,.65,0,k*.207);
    }
    for(const dir of K){
      const uMax=v=>.945-.036*smooth((v-.793)/.154)-.019*(1-smooth((v-.052)/.075));
      const lo=dir>0?.052:.08,hi=.94;
      const rows=windowRows.filter(t=>t>=lo&&t<=hi);
      if(!rows.includes(lo))rows.unshift(lo);
      const pane=(u,v)=>wind(dir,uMax(v)*u,v);
      for(const k of K){
        paint.patch(4,windowRows,(u,v)=>wind(dir,k*lerp(uMax(v),1,u),v),C);
        const edge=rows.map(v=>pane(k,v));
        seam(edge,.013,rubber);
      }
      paint.patch(20,[0,lo],(u,v)=>pane(2*u-1,v),C);
      paint.patch(20,[hi,1],(u,v)=>pane(2*u-1,v),C);
      glass.patch(q(24,14),rows,(u,v)=>pane(u*2-1,v),glassTint);
      for(const v of [lo,hi])seam(steps(24,-1,1).map(u=>pane(u,v)),.014,ink);
      if(hero){
        for(const v of [lo+.021,hi-.019])seam(steps(22,-1,1).map(u=>pane(u,v)),.007,ink);
        if(dir<0){
          for(let l=0;l<9;l++)ribbon(trim,steps(12,-.935,.935).map(u=>wind(-1,u,.211+l*.071,.004)),0,.0017,0,0x554237);
          const wiper=steps(12).map(u=>wind(-1,.03-.612*u,.181+.034*u,.016));
          seam(wiper,.009);seam([wind(-1,.035,.114,.021),wiper[4]],.013);
          blob(trim,wind(-1,.034,.116,.017),[.023,.022,.021],rubber);
        }else for(const k of K){
          const wiper=steps(12).map(u=>wind(1,k*.435-.382+.774*u,.101+.051*u,.009));
          seam(wiper,.008);seam([wind(1,k*.435+.294,.045,.014),wiper[6]],.012);
        }
      }
    }
    function roof(t,v){
      const z=lerp(pillar(-1,1),pillar(1,1),v);
      const a=wind(-1,t,1),b=wind(1,t,1),p=mix(a,b,v);
      p[1]=header(z)+.053*(1-t*t);return p;
    }
    paint.patch(q(32,16),q(15,9),(u,v)=>roof(2*u-1,v),topColor,topUV);
    for(const k of K)seam(steps(18).map(v=>roof(.931*k,v)),.006,rubber);
    if(hero){
      const mount=roof(0,.176);
      blob(trim,mount,[.032,.023,.059],ink);
      line(trim,[mount,add(mount,0,.151,-.194)],.0046,ink);
    }
    // Body-coloured lip, or the user's selected wing on the same mounting.
    if(spec.wing!==1){
      const style=spec.wing||2, high=style>2, carbon=style===4;
      const w=carbon?.767:.651,lift=high?(carbon?.196:.114):.019;
      function foil(t,v){
        return [t*w,1.412+lift-.042*t*t+.02*sin(PI*v)-.019*v,-1.401-.069*(1-t*t)-v*(high?.193:.18)];
      }
      if(!high){
        const third=(u,v)=>add(foil((u-.5)*.536,1),0,-.041+.026*v,-.004);
        trim.patch(16,1,third,ink);
        tail.patch(16,1,(u,v)=>add(third(.035+.93*u,.115+.77*v),0,0,-.002),0xaf0613);
      }
      const foilBatch=carbon?trim:paint, foilColor=carbon?0x111921:C;
      for(const i of [0,1])foilBatch.patch(24,5,(u,v)=>add(foil(2*u-1,v),0,-i*(high?.028:.049),0),i===0?foilColor:shade(foilColor,.6));
      for(const i of [0,1])ribbon(foilBatch,steps(24,-1,1).map(u=>foil(u,i)),0,high?-.028:-.049,0,foilColor);
      for(const k of K){
        ribbon(foilBatch,steps(7).map(v=>foil(k,v)),0,high?-.028:-.049,0,foilColor);
        if(high)blob(trim,[k*.417,1.369+lift*.5,-1.503],[.019,lift*.52+.035,.071],ink,.37,-.29);
        if(carbon)blob(trim,foil(k,.5),[.012,.079,.141],ink,.32,.115);
      }
    }
    for(const dir of K){
      const y=dir===1?.481:.418,z=face(dir,0,y)[2]+dir*.012;
      blob(trim,[0,y,z],[.276,.065,.028],ink,.215,0,0,20,6);
      graphic(dir,.525,.112,y,z+dir*.03,[0,0,768,166]);
      const Y=dir===1?.674:.824,Z=face(dir,0,Y)[2]+dir*.031,r=dir===1?.086:.072;
      blob(metal,[0,Y,Z-dir*.014],[r*1.045,r*1.045,.03],silver,1);
      circle(sheet,(x,y)=>[x,y+Y,Z+dir*.019],0,0,r,r,.001,1,white,32,(u,v)=>[(899+dir*122*v*cos(u*tau))/1024,1-(125-122*v*sin(u*tau))/512]);
    }
    // Variable radii and curved lips for all three lower grille openings.
    function intake(k,start,end,lo,hi){
      function surface(u,v,edge){
        const ext=.024*(1-sin(PI*v))**3;
        const t=lerp(start+ext,end-ext,u)+(u-.5)*.032*v;
        const y=lerp(lo,hi,v)+.008*(1-v)*(u-.5)**2;
        return nose(k*t,y,edge);
      }
      sheet.patch(q(16,10),7,(u,v)=>surface(u,v,.008),0xb7bfcc,(u,v)=>[(.021+u*(k===1&&start<0?.957:.34)),.014+v*.39]);
      for(const i of [0,1]){
        const side=steps(q(9,6)).map(v=>surface(i,v,.008));
        const end=steps(q(12,6)).map(u=>surface(u,i,.008));
        line(paint,side,.014,shade(C,.59),q(5,4));line(paint,end,.014,i?shade(C,.46):C,q(5,4));
        if(hero){seam(side,.008);seam(end,.006);}
      }
    }
    intake(1,-.372,.372,.211,.395);
    for(const k of K)intake(k,.456,.761,.225,.395);
    // Upper grille with separate painted slats.
    trim.patch(22,5,(u,v)=>nose((2*u-1)*(.329+.03*v),.58+.181*v,.006),ink);
    for(const y of [.603,.657,.715]){
      const path=steps(20,-.339,.339).map(u=>nose(u,y,.018));
      line(paint,path,.009,shade(C,.9),6);
      if(hero)ribbon(trim,path,0,-.013,-.012,0x101622);
    }
    // Reflector dish, concentric lens, main projector and warm indicators.
    for(const k of K){
      if(hero){
        const washer=steps(5,.581,.698).map(u=>nose(k*u,.536,.007));
        ribbon(paint,washer,0,.022,-.011,shade(C,.74));seam(washer,.0037);
        // Continuous paint underneath the recessed projector.
      }
      // Recessed rear apron with a dark opening and concentric polished tips.
      const tx=k*.493;
      const at=(x,y,v)=>[x,y,-2.066+.023*v];
      blob(trim,[tx,.227,-1.968],[.094,.088,.039],ink,.68);
      circle(metal,at,tx,.217,.071,.071,.795,1,silver);
      circle(metal,(x,y,v)=>[x,y,-2.046+.151*v],tx,.217,.071,.071,1,1,steel);
      circle(trim,(x,y,v)=>[x,y,-2.066+.064*v],tx,.217,.058,.058,1,.05,ink);
      trim.patch(8,3,(u,v)=>back(k*(.611+.165*u),.226+.046*v,.008),rubber);
      if(hero){
        const seamPts=steps(14).map(v=>back(k*(.493+.022*v),.904-.329*v,.005));
        seamPts.push(...steps(6,0,PI/2).map(t=>back(k*(.44+.075*cos(t)),.575-.038*sin(t),.007)));
        seamPts.push(...steps(12,.44,0).map(u=>back(k*u,.537,.005)));seam(seamPts,.0057);
        seam(steps(12,.534,1).map(u=>back(k*u,.653,.004)),.0052);
      }
    }
    const plateZ=back(.346,.823)[2];
    graphic(-1,.132,.048,.813,plateZ-.032,[0,169,244,117],.36);
    graphic(1,.107,.041,.681,2.041,[0,169,244,117],-.222);
    blob(trim,[0,.64,-1.946],[.092,.028,.021],ink,.33);
    blob(paint,[0,.659,-1.956],[.086,.008,.016],C,.47);
    trim.patch(18,2,(u,v)=>back(.722*u-.361,.182+v*.061,.01),0x080b12);
    if(spec.wing===1||spec.wing>2)tail.patch(12,1,(u,v)=>wind(-1,.436*u-.218,.852+v*.039,.012),0xbe111a);
    return {track:.746,len:4.155,w:1.73,back:-2.046,pipeX:.493,exY:.217,
      lampY:.746,tailZ:-1.926,tailX:.652,hoodY:1.221,hoodZ:1.055,caliper:0x1052b3};
  }
  const wheelNodes=[],axleInfo=[];
  const shiny=[lacquer,glass.material,null,metal.material,clear.material,sheet.material];
  if(mounts.cast)shiny.push(mounts.cast);
  for(const [bin,name] of [[paint,"Karosserie"],[trim,"Gitter und Dichtungen"],[metal,"Metall"],[glass,"Verglasung"],[sheet,"Plaketten"],[light,"Projektoren"],[tail,"Bremslichter"],[clear,"Streuscheiben"]]){
    const mesh=bin.finish(body,name);
    if(mesh&&bin===clear)mesh.renderOrder=2;
  }
  for(const z of [front,rear])for(const k of K){
    const mount=new T.Group(),hub=new T.Group();mount.position.set(mounts.track*k,R,z);
    const scale=hero?R/.329:1;hub.scale.set(k*scale*(id==="vesper"&&z===rear?1.28:1),scale,scale);mount.userData.w=hub;mount.userData.y0=R;
    mount.add(hub);root.add(mount);wheelNodes.push(mount);axleInfo.push({mount,hub,k});
  }
  // Positive UVs sample the existing tyre map. Negative U selects brushed
  // alloy (-1) or heated steel (-2). The four hubs share one indexed mesh.
  function rimGeometry(parts){
    const style=parts.spokes??11,rim=parts.rim||0xc8ccd4,tx=api.wheelTex(rim,style);
    const alloy=mat(.76,.255,.81,{map:tx.map});
    const heat=alloy.userData.discHeat={value:0};
    alloy.customProgramCacheKey=()=>"rhein-wheel-1";
    alloy.onBeforeCompile=shader=>{
      shader.uniforms.rimHeat=heat;
      shader.fragmentShader="uniform float rimHeat;\n"+shader.fragmentShader
        .replace("#include <map_fragment>","if(vMapUv.x>=0.) diffuseColor*=texture2D(map,vMapUv);")
        .replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;if(vMapUv.x>=0.)roughnessFactor=.86;else if(vMapUv.x< -1.5)roughnessFactor=.47;")
        .replace("#include <metalnessmap_fragment>","float metalnessFactor=metalness;if(vMapUv.x>=0.)metalnessFactor=.025;")
        .replace("#include <opaque_fragment>","if(vMapUv.x< -1.5) outgoingLight+=rimHeat*vec3(3.2,.26,.012);\n#include <opaque_fragment>");
    };
    const mesh=batch(alloy),raw=()=>[-1,0],disc=()=>[-2,0];
    const polar=(x,r,t)=>[x,r*cos(t),r*sin(t)];
    function lathe(profile,col,uv=raw,n=40){
      mesh.patch(n,profile.map((_,i)=>i),(u,i)=>polar(...profile[i],u*tau),col,uv);
    }
    // Keep the sidewall and the repeating tread on separate UV islands.
    lathe([[-.109,.222],[-.117,.282],[-.101,.317],[-.068,.328],[0,.329],[.072,.328],[.105,.317]],
      white,(u,i)=>[.525+.45*i/6,u*4]);
    lathe([[.105,.317],[.117,.303],[.119,.278],[.116,.245],[.113,.234]],
      white,(u,i,p)=>[.25+p[1]/.329*.237,.5+p[2]/.329*.475]);
    lathe([[-.113,.228],[-.088,.218],[.085,.218],[.115,.229]],0x262a30);
    if(id==="chronos"&&style===12){
      // Poliertes Tiefbett, 36 schmale Rippen und eine abgesetzte Nabe.
      lathe([[.108,.234],[.119,.235],[.124,.227],[.118,.218],[.098,.213],[.077,.21],[.068,.08]],
        (u,i)=>i===1||i===2?silver:i>=5?ink:rim,raw,48);
      for(let j=0;j<36;j++){
        const a=tau*j/36;
        mesh.patch([0,1,2,3],[0,.53,1],(i,t)=>{
          const r=.084+.133*t,face=i===1||i===2;
          const ang=a+(i<2?-1:1)*(face?.023:.048);
          return polar(.133-.023*t-(face?0:.036),r,ang);
        },(i,t)=>shade(rim,(i===1||i===2?1.21:.21)*(.78+.22*t)),raw);
      }
      lathe([[.08,.089],[.131,.092],[.138,.079],[.139,.058],[.135,.045],[.144,.034],[.139,.03],[.14,0]],
        (u,i)=>i===2||i===5?silver:i>5?rubber:rim,raw,32);
      for(let i=0;i<8;i++){
        const a=i*tau/8,y=.062*cos(a),z=.062*sin(a);
        circle(mesh,(y,z)=>[.14,y,z],y,z,.010,.010,.01,1,ink,8,raw);
        if(i%2===0)circle(mesh,(y,z)=>[.142,y,z],y,z,.006,.006,.01,1,steel,6,raw);
      }
      return mesh;
    }
    if(id==="ecto1"&&style===8)return mesh;
    if(id==="vesper"&&style===8){
      lathe([[.109,.232],[.119,.235],[.124,.23],[.124,.219],[.114,.213],[.105,.204],[.11,.195],[.124,.188],[.126,.15],[.131,.144],[.125,.139],[.125,.091],[.134,.083],[.137,.076],[.137,0]],
        (u,i)=>i===2||i===9||i===12?shade(rim,2.4):i===5||i===10?ink:rim);
      for(let i=0;i<24;i++){
        const a=tau*i/24,y=.17*cos(a),z=.17*sin(a);
        circle(mesh,(y,z,v)=>[.127+v*.002,y,z],y,z,.012,.012,.001,1,ink,8,raw);
        circle(mesh,(y,z,v)=>[.129-v*.002,y,z],y,z,.014,.014,.82,1,shade(rim,2.1),8,raw);
      }
      lathe([[.138,.075],[.14,.071],[.14,.066],[.138,.063]],shade(rim,.51),raw,28);
      return mesh;
    }
    lathe([[.106,.235],[.121,.239],[.126,.236],[.126,.227],[.114,.219],[.079,.217]],
      (u,i)=>i===1||i===2?color(rim).clone().lerp(color(white),.31):rim);
    lathe([[-.083,.217],[-.083,.001]],ink);
    lathe([[.037,.001],[.037,.184],[.04,.186],[.046,.184],[.046,.09],[.051,.083],[.051,.001]],
      (u,i)=>i<3?0x343b46:i<5?0x727882:0x393e47,disc,32);
    // Staggered rows of drilled holes and concentric wear bands.
    for(let i=0;i<30;i++){
      const a=i*tau/30,rr=.146+.018*(i%2);
      circle(mesh,(y,z)=>[.047,y,z],rr*cos(a),rr*sin(a),.004,.004,.001,1,ink,5,raw);
    }
    lathe([[.047,.182],[.047,.178]],steel,disc,32);
    lathe([[.048,.081],[.087,.077],[.112,.065],[.115,.05],[.107,.023],[.107,0]],rim,raw,28);
    lathe([[.114,.028],[.116,.024],[.116,.001]],0x151f2c,raw,18);
    lathe([[.117,.021],[.117,.024]],silver,raw,18);
    for(let i=0;i<5;i++){
      const theta=tau*i/5;
      const hub=(y,z,v)=>[.116+.003*v,y,z];
      circle(mesh,hub,.044*cos(theta),.044*sin(theta),.011,.011,.01,1,ink,9,raw);
      circle(mesh,(y,z)=>[.121,y,z],.044*cos(theta),.044*sin(theta),.006,.006,.001,1,silver,6,raw);
    }
    const [count,spread,turn,foot,tip]=api.spokeSpec[style]||api.spokeSpec[11];
    const section=[[-1,-.027],[-1,-.004],[-.76,0],[.76,0],[1,-.004],[1,-.027]];
    for(let j=0;j<count;j++)for(const branch of (spread?K:[1])){
      const a=tau*j/count;
      mesh.patch([0,1,2,3,4,5],[0,.32,.78,1],(i,t)=>{
        const [dx,dz]=section[i],r=.054+.173*t;
        const width=lerp(foot,tip,t)*.00235*(.77+.23*abs(2*t-1));
        const y=width*dx+(turn+branch*spread)*.00228*t*t;
        return [lerp(.108,.118,t)+.008*sin(t*PI)+dz,r*cos(a)-y*sin(a),r*sin(a)+y*cos(a)];
      },(i,v)=>shade(rim,(i===0||i===5?.44:1)*(.73+.28*v)),raw);
    }
    return mesh;
  }
  if(hero){
    const caliper=batch(mat(.29,.335,.86));
    blob(caliper,[.06,0,-.157],[.021,.067,.034],mounts.caliper,.42,0,0,10,6);
    blob(caliper,[.081,.002,-.16],[.001,.032,.006],0xcad3e2,.43,0,0,8,4);
    let clip;
    for(const {mount,k} of axleInfo){
      if(!clip)clip=caliper.finish(mount,"Bremssattel");
      else {clip=clip.clone();mount.add(clip);}
      clip.scale.set(k*R/.329,R/.329,R/.329);
    }
  }
  function dressWheels(parts){
    if(!hero){
      const w=api.wheelMat(false,parts.rim,parts.spokes,false);shiny[2]=w;
      for(const {hub} of axleInfo)hub.add(new T.Mesh(api.wheel(R,false,-1),w));
      return;
    }
    const old=axleInfo[0].hub.children[0];
    const next=rimGeometry(parts);
    let rimMesh;
    for(const {hub} of axleInfo){
      hub.clear();
      if(!rimMesh)rimMesh=next.finish(hub,"Leichtmetallrad");
      else hub.add(rimMesh.clone());
    }
    shiny[2]=next.material;
    if(old){
      old.geometry.dispose();old.material.dispose();
    }
  }
  dressWheels(spec);
  const fx=api.glowKit(spec,root,body,api.shape,0,mounts);
  const brake={color:{setRGB(r){
    const on=r>3;tail.material.color.setRGB(on?5.4:1.26,on?2.45:.95,1);
    fx.tail.color.setRGB(on?3.5:1.65,on?.24:.12,on?.18:.14);
    fx.tail.opacity=on?.37:.066;fx.halo.opacity=on?.53:.085;
  }}};
  brake.color.setRGB(1.9);
  return {g:root,body,shiny,glowPools:fx.pools,wheels:wheelNodes,
    brake,blue:[],r:R,...mounts,form:id,phys:api.phys,replaceWheels:dressWheels};
};
