/* Dynamische Kulisse für #portal.blue-hour. Ohne externe Bibliotheken. */
(() => {
  const script = document.currentScript;
  const src = script.dataset.car || new URL('gleiter.webp', script.src).href;
  const portal = document.getElementById('portal');
  if (!portal || portal.querySelector('.bh-stage')) return;
  const stage = document.createElement('div');
  stage.className = 'bh-stage';
  stage.setAttribute('aria-hidden','true');
  stage.innerHTML = '<div class="bh-city"><canvas></canvas></div>';
  portal.prepend(stage);
  const c = stage.querySelector('canvas'), ctx = c.getContext('2d');
  if (!ctx) return;
  const car = new Image();
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = !('IntersectionObserver' in window), running = false, id=0, last=0, elapsed=0;
  let seed = 113;
  const rnd = () => (seed = seed * 16807 % 2147483647)/2147483647;
  // Einmalig zwei transparente, unregelmäßige Wolkenbänke aufbauen.
  function cirrus(warm) {
    const layer = document.createElement('canvas');
    layer.width=580; layer.height=144;
    const g=layer.getContext('2d');
    for(let i=0;i<78;i++){
      const u=rnd()-.5, x=290+396*u, y=69+u*19+Math.sin(11*u)*12+(rnd()-.5)*36;
      const r=18+rnd()*67;
      g.save();g.translate(x,y);g.scale(1,.24+rnd()*.2);
      const fog=g.createRadialGradient(0,0,0,0,0,r);
      fog.addColorStop(0,warm?'#ffdcc1a3':'#d6ccff91');
      fog.addColorStop(.58,warm?'#ffaaa05a':'#d6b1f44a');
      fog.addColorStop(1,'#d7aeec00');
      g.fillStyle=fog;g.fillRect(-r,-r,r*2,r*2);g.restore();
    }
    return layer;
  }
  const banks=[cirrus(true),cirrus(false)];
  // Koordinaten im Originalmotiv (1311 × 1200). Aussparungen für die Türme.
  const skyline = new Path2D('M0 530 H1311 V879 L1280 868 V836 H1252 L1250 809 H1240 V842 H1229 V817 H1207 V850 H1191 V802 L1169 828 V868 H1158 V924 H1090 V882 H1072 V849 H1062 V887 H1042 V924 H1010 V910 H981 V945 H950 V876 H941 V859 H933 V879 H922 V940 H886 V919 H871 V947 H744 V904 H733 V883 H729 V911 H715 V876 H709 L703 827 L698 877 H690 V898 H682 V925 H668 V949 H516 V917 H499 V901 H477 V933 H414 V948 H327 V923 H320 V895 H311 V922 H245 V892 H232 V858 H219 V884 H211 V823 H204 V886 H182 V826 H167 V883 H149 V855 H132 V833 H88 V853 H62 V811 H42 V859 L0 846 Z');
  // Dauer, Anfangsphase, Richtung, Breite, Höhe, Steigung, Tiefe
  const routes = [
    [38,.32,1,18,914,-13,0],[34,.73,-1,22,893,26,0],
    [31,.56,-1,16,934,-18,0],[42,.86,1,13,925,23,0],
    [26,.72,1,36,859,44,1],[23,.68,-1,43,884,-49,1],
    [20,.29,-1,31,837,30,1],[17,.26,1,68,853,104,2],
    [15,.05,-1,79,942,-123,2]
  ];
  function vehicle([period,phase,dir,size,y0,slope,depth],t,i){
    const p=(phase+t/period)%1;
    const u=dir===1?p:1-p;
    const x=-185+1681*u, k=u-.5;
    const bend=(i%2?1:-1)*60;
    const y=y0+slope*k+bend*k*k+1.4*Math.sin(6*u+i);
    const scale=size*(1+.42*k*dir+1.4*k*k);
    ctx.save();
    if(depth<2) ctx.clip(skyline);
    ctx.translate(x,y);ctx.rotate(Math.atan((slope+2*bend*k+8.4*Math.cos(6*u+i))/1681));
    ctx.scale(dir*scale/100,scale/100);
    ctx.globalAlpha=[.57,.82,.98][depth];
    const glow=i%3===0?'#ffa587':'#7ae6ff';
    const streak=ctx.createLinearGradient(-136,0,-38,0);
    streak.addColorStop(0,'#83deff00');streak.addColorStop(1,glow);
    ctx.fillStyle=streak;ctx.beginPath();ctx.moveTo(-136,8);ctx.lineTo(-38,6);ctx.lineTo(-38,10);ctx.fill();
    ctx.drawImage(car,-50,-16.67,100,33.34);
    for(const [x,y,tint] of [[-42,7,glow],[-47,0,'#ff4967'],[46,2,'#eeffff']]){
      const aura=ctx.createRadialGradient(x,y,0,x,y,10);
      aura.addColorStop(0,'#fff');aura.addColorStop(.23,tint);aura.addColorStop(1,tint+'00');
      ctx.fillStyle=aura;ctx.fillRect(x-10,y-10,20,20);
    }
    ctx.restore();
  }
  function draw(){
    const t=elapsed;
    ctx.resetTransform();ctx.clearRect(0,0,c.width,c.height);
    const scale=c.width/1311;
    ctx.setTransform(scale,0,0,scale,0,c.height-1200*scale);
    ctx.save();ctx.clip(skyline);
    ctx.globalAlpha=.43;ctx.drawImage(banks[0],185+157*Math.sin(t*.026),694,666,118);
    ctx.globalAlpha=.32;ctx.drawImage(banks[1],642+235*Math.cos(t*.018+1.4),649,790,146);
    ctx.globalAlpha=.27;ctx.drawImage(banks[1],-225+170*Math.sin(t*.021),712,710,134);
    ctx.restore();
    if(car.naturalWidth) routes.forEach((lane,i)=>vehicle(lane,t,i));
  }
  function frame(now){
    if(!running)return;
    const dt=now-last;
    if(dt>=1000/32){elapsed+=Math.min(.08,dt/1000);last=now;draw()}
    id=requestAnimationFrame(frame);
  }
  function update(){
    cancelAnimationFrame(id);running=false;
    stage.hidden=!portal.classList.contains('blue-hour');
    if(stage.hidden||document.hidden||!visible||!c.clientWidth)return;
    const dpr=Math.min(devicePixelRatio||1,1.7,2400/c.clientWidth);
    const w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
    if(w!==c.width||h!==c.height){c.width=w;c.height=h}
    draw();
    if(!mq.matches){running=true;last=performance.now();id=requestAnimationFrame(frame)}
  }
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(c);
  if('ResizeObserver' in window)new ResizeObserver(update).observe(c);
  else addEventListener('resize',update);
  new MutationObserver(update).observe(portal,{attributes:true,attributeFilter:['class','hidden']});
  if(mq.addEventListener)mq.addEventListener('change',update);else mq.addListener(update);
  document.addEventListener('visibilitychange',update);
  addEventListener('pageshow',update);car.onload=update;car.src=src;update();
})();
