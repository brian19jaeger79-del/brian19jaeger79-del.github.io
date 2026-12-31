/* Neon Drift · Frontentladung des Chronos 88. Unabhängig vom Modellbauer.
   Koordinaten in Metern relativ zur gefederten Karosserie, +Z ist vorn.
   Pro Fahrzeug ein wiederverwendeter Puffer. Kein Eingriff in die Physik. */
window.ND_ChronosFunken = (function () {
  "use strict";
  // Bei geänderter Front nur diese drei Werte an die äußeren Leiter anpassen.
  const anschluss = { x: .882, y: .435, z: 2.175 };
  const BUDGET = 320, states = new WeakMap();
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)");
  const {min,max,sin,cos,abs,exp} = Math;
  const sat = x => min(1,max(0,x));
  // Bänder werden im Kameraraum aufgespannt. Nur eine transparente Fläche
  // pro Segment, mit weichem Rand und scharfem Kern im selben Durchgang.
  const vertexShader = `
    attribute vec3 driftDir;
    attribute vec3 tint;
    attribute vec4 band;
    varying vec3 vCol;
    varying vec3 vBand;
    void main() {
      vec4 p = modelViewMatrix * vec4(position,1.0);
      vec3 d = mat3(modelViewMatrix) * driftDir;
      vec2 dir = d.xy - p.xy * (d.z / min(-0.02,p.z));
      float size = length(dir);
      dir = size > 0.00001 ? dir / size : vec2(1.0,0.0);
      vec2 n = vec2(-dir.y,dir.x);
      float r = band.z;
      float u = band.y * 2.0 - 1.0;
      if (band.w < 0.5) {
        p.xy += r * vec2(u,band.x);
      } else {
        p.xy += r * (n * band.x + dir * u * 0.12);
      }
      gl_Position = projectionMatrix * p;
      vCol=tint;
      vBand=vec3(band.x,u,band.w);
    }
  `;
  const fragmentShader = `
    varying vec3 vCol;
    varying vec3 vBand;
    void main() {
      float x = vBand.x, u = vBand.y;
      float r2 = x*x;
      vec3 c;
      if (vBand.z < 0.5) {
        float d = r2+u*u;
        float fall = max(0.0,1.0-d);
        c = vCol * fall*fall / (1.0+15.0*d);
      } else {
        float endFade = max(0.0,1.0-u*u);
        float edge = 1.0-r2;
        float ray = edge*edge / (1.0+58.0*r2);
        float halo = edge*edge / (1.0+6.0*r2);
        if (vBand.z < 1.5) {
          c = (vCol*(ray+0.19*halo)+vec3(0.45,0.57,0.63)*vCol.g*ray*ray)
            * (0.50+0.50*endFade);
        } else {
          float head = 0.5+0.5*u;
          c = vCol * (ray+0.085*halo) * (0.09+head*head) * min(1.0,endFade*7.0);
        }
      }
      gl_FragColor = vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  function create(car) {
    const T=window.THREE;
    const geo=new T.BufferGeometry(), idx=[];
    function attrib(name,n) {
      const a=new T.BufferAttribute(new Float32Array(4*BUDGET*n),n);
      geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
      return a;
    }
    const position=attrib("position",3), dir=attrib("driftDir",3),
      tint=attrib("tint",3), band=attrib("band",4);
    for(let i=0;i<4*BUDGET;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3);
    geo.setIndex(idx);geo.setDrawRange(0,0);
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,
      transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,
      side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
    const mesh=new T.Mesh(geo,mat);
    mesh.name="Chronos · Frontfunken";mesh.renderOrder=5;mesh.visible=false;
    mesh.frustumCulled=false;mesh.userData.glow=1;
    (car.body||car.g).add(mesh);

    let count=0,time=0,power=0,kick=0,held=false,seed=4711;
    // Eigener Zufallsgenerator. Der Rennablauf bleibt reproduzierbar.
    function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    function segment(x,y,z,X,Y,Z,r,kind,R,G,B) {
      if(count>=BUDGET)return;
      const i=count++*4;
      for(let j=0;j<4;j++) {
        const end=j===1||j===2, side=j<2?-1:1;
        position.setXYZ(i+j,end?X:x,end?Y:y,end?Z:z);
        dir.setXYZ(i+j,X-x,Y-y,Z-z);
        tint.setXYZ(i+j,R,G,B);
        band.setXYZW(i+j,side,end?1:0,r,kind);
      }
    }
    function aura(x,y,z,r,p) {
      segment(x,y,z,x,y,z,r,0,.098*p,.56*p,2.4*p);
    }
    // Ein stabiler Verlauf mit beweglichen Knicken, keine zufälligen
    // Vollbildblitze. Die Endpunkte sitzen immer am selben Anschluss.
    function arc(x,y,z,X,Y,Z,n,offset,rough,r,p,branches) {
      const w=time*18+offset;
      let a=x,b=y,c=z;
      for(let j=1;j<=n;j++){
        const u=j/n, wave=sin(u*Math.PI), f=rough*wave;
        const nx=x+(X-x)*u+f*(.65*sin(j*4.44+w)+.36*cos(w*.5+j*8.83));
        const ny=y+(Y-y)*u+f*(sin(j*3.79+w*.81)+.62);
        const nz=z+(Z-z)*u+f*(.77*sin(j*5.15-w*.57)+.46);
        const l=p*(.87+.13*cos(w*.52+j))*(1-.28*u);
        segment(a,b,c,nx,ny,nz,r*(1-.24*u),1,.35*l,1.85*l,5.9*l);
        if(branches && j%4===2 && j<n-1){
          const dx=.13*sin(w*.54+j*14),dy=.10+.055*cos(w+j),dz=.11*cos(w*.55-j);
          segment(nx,ny,nz,nx+dx,ny+dy,nz+dz,r*.55,1,.22*l,.97*l,3.8*l);
          segment(nx+dx,ny+dy,nz+dz,nx+dx*.92,ny+dy*1.6,nz+dz*1.61,r*.31,1,.11*l,.51*l,2.5*l);
        }
        a=nx;b=ny;c=nz;
      }
    }

    // Kurze Partikelbahnen relativ zum Wagen. Beim Austritt fliegen die
    // Funken schräg nach vorn, anschließend zieht der Fahrtwind sie zurück.
    const pool=Array.from({length:112},()=>({age:1,life:0}));
    let cursor=0, debt=0, spray=0;
    function emit(side,speed,slip,burst,fine=false){
      const o=pool[cursor++%pool.length], outside=rnd();
      o.life=.135+.208*rnd();o.age=0;
      o.x=side*(anschluss.x-.035+.087*rnd());
      o.y=anschluss.y+.078*rnd();o.z=anschluss.z+.028;
      o.vx=side*(1.12+5.73*outside)*(burst?1.19:1);
      o.vy=1.48+6.93*rnd()*(1-.32*outside);
      o.vz=.89+4.9*rnd();
      o.drag=12+speed*(.44+.48*rnd());
      o.cross=slip*speed*.27;
      o.warm=rnd()<.42;o.radius=.016+.023*rnd();
      o.lum=(2.36+3.46*rnd())*(burst?1.24:1);
      // Feine Splitter bleiben dicht am Anschluss und fächern breiter auf.
      if(fine){
        o.life=.085+.10*rnd();
        o.vx=side*(-1.9+7.6*rnd());
        o.vy=-1.52+7.1*rnd();
        o.vz=1.5+4.9*rnd();
        o.drag*=.46;
        o.warm=rnd()<.64;
        o.radius=.011+.013*rnd();
        o.lum*=1.33;
      }
    }
    function reset(){
      if(held||power||mesh.visible){
        power=kick=debt=spray=0;held=false;mesh.visible=false;geo.setDrawRange(0,0);
        for(let i=0;i<pool.length;i++)pool[i].age=1;
      }
    }
    function update(h,on,speed,view,low,beta){
      if(!on&&!power)return;
      const dt=min(.065,max(0,h>.35?1/60:h));
      time+=dt;count=0;
      speed=min(95,abs(speed||0));beta=min(.85,max(-.85,beta||0));
      const hood=view===2, light=!!low||hood;
      const start=on&&!held;
      if(start){
        kick=1;power=max(.54,power);
        for(let i=0;i<(light?12:30);i++)emit(i%2?1:-1,speed,beta,true);
        if(!light)for(let i=0;i<22;i++)emit(i%2?1:-1,speed,beta,true,true);
      }
      held=on;
      kick*=exp(-dt*5.35);
      power=on?1-(1-power)*exp(-dt*16):power*exp(-dt*13.4);
      if(!on&&power<.014){reset();return;}
      const p=power*(.83+.14*speed/85+.68*kick)*(hood ? .37 : 1);
      const n=light?7:11;
      for(let side=-1;side<=1;side+=2){
        const x=anschluss.x*side,y=anschluss.y,z=anschluss.z;
        const phase=time*6.37+side*2.7;
        const X=x+side*(.29+.12*sin(phase)+.12*kick);
        const Y=y+(.75+.27*sin(phase*.66)+.39*kick)*(hood ? .48 : 1);
        const Z=z+.39+.245*cos(phase*.83);
        aura(x,y,z+.046,.50+.14*kick,p*1.08);
        aura(x,y,z+.057,.142,p*7.4);
        arc(x,y,z,X,Y,Z,n,side*3.2,.119,.067,p*1.38,!light);
        aura(X,Y,Z,.144,p*.82);
        // Zweiter Ast über den Kotflügel. Von hinten bleibt der Rand sichtbar.
        if(!hood){
          const bx=side*(1.49+.15*cos(phase*.77)+.31*kick);
          const by=1.28+.19*sin(phase*.82)+.24*kick;
          const bz=.68-.55*speed/84+.32*cos(phase*.69);
          arc(x,y,z,bx,by,bz,n+2,side*5.1,.132,.066,p,!light);
          if(!low)arc(bx,by,bz,side*.96,.712,1.18,7,side*2.3,.082,.041,p*.65,false);
          aura(bx,by,bz,.164,p*.57);
        }
        if(!light)arc(x,y,z,side*.325,.45+.042*sin(phase),z+.061,6,phase,.052,.04,p*.69,false);
      }
      if(!hood)arc(-anschluss.x,anschluss.y,anschluss.z,anschluss.x,anschluss.y,anschluss.z,
        light?11:21,11.3,.073,.053,p*.73,false);
      if(on){
        debt+=dt*(light?62:187)*(1+.39*kick);
        while(debt>=1){emit(cursor%2?1:-1,speed,beta,false);debt--;}
        if(!light){
          spray+=dt*175*(1+.52*kick);
          while(spray>=1){emit(cursor%2?1:-1,speed,beta,false,true);spray--;}
        }
      }
      for(let i=0;i<pool.length;i++){
        const o=pool[i];if(o.age>=o.life)continue;
        o.age+=dt;
        const t=o.age,u=t/o.life;
        if(u>=1)continue;
        const x=o.x+o.vx*t+o.cross*t*t,y=o.y+o.vy*t-8.6*t*t,z=o.z+o.vz*t-o.drag*t*t;
        const s=max(0,t-.013-.013*u);
        const a=o.x+o.vx*s+o.cross*s*s,b=o.y+o.vy*s-8.6*s*s,c=o.z+o.vz*s-o.drag*s*s;
        const l=o.lum*p*(1-u*u)*sat((z+2.55)*1.6);
        if(l<.008||y<.045)continue;
        segment(a,b,c,x,y,z,o.radius*(1-.29*u),2,
          o.warm?l:l*.5,o.warm?l*.477:l*1.16,o.warm?l*.082:l*2.74);
      }
      geo.setDrawRange(0,count*6);
      position.needsUpdate=dir.needsUpdate=tint.needsUpdate=band.needsUpdate=true;
      mesh.visible=count>0;
    }
    function dispose(){
      if(mesh.parent)mesh.parent.remove(mesh);
      geo.dispose();mat.dispose();
    }
    return {update,reset,dispose};
  }
  function tick(car,h,enabled,on,speed,view,low,beta){
    if(!car)return;
    let s=states.get(car);
    if(!enabled||view===3||(reduced&&reduced.matches)){
      if(s)s.reset();
      return;
    }
    if(!s){
      if(!on)return;
      s=create(car);states.set(car,s);
    }
    s.update(h,!!on,speed,view,low,beta);
  }
  function dispose(car){const s=states.get(car);if(s){s.dispose();states.delete(car);}}
  return {tick,dispose};
})();
