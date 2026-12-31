/* Neon Drift V49 | Nur der Ecto-1 | Eigene Synthese eines heulenden Einsatzsignals.
   Keine Audiodateien oder Netzaufrufe. Das Signal liegt am gemeinsamen Effektbus. */
(function(host){
  "use strict";
  const SR=24000, PERIOD=1.336, LEVEL=.392, RUNOUT=.47;
  const {sin,cos,exp,tanh,PI,min,max}=Math,turn=2*PI;
  function smooth(a,b,t){const x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
  function synth(ac){
    const count=Math.round(SR*PERIOD),buf=ac.createBuffer(2,count,SR);
    const mid=new Float32Array(count),left=buf.getChannelData(0),right=buf.getChannelData(1);
    // Ein schmalbandiges Geräusch unter dem ersten Anschwellen.
    let seed=501971;
    function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
    const decay=exp(-PI*355/SR),b1=2*decay*cos(turn*1580/SR),b2=-decay*decay;
    let ph=0,rough=1.9,rasp=0,r1=0,r2=0,flutter=0;
    for(let i=0;i<count;i++){
      const t=i/SR;
      const burst=smooth(.09,.291,t),crest=smooth(.205,.343,t),drop=smooth(.347,.516,t);
      const sustain=smooth(.425,.648,t),tone=smooth(.554,.722,t),fade=smooth(1.217,PERIOD,t);
      const air=noise(),jitter=noise();
      const n=air*.125+b1*r1+b2*r2;r2=r1;r1=n;
      flutter=.904*flutter+.096*jitter;
      const throat=(1-sustain)*(.021*sin(turn*49*t+.72*sin(62*t))+.031*flutter);
      // Erst rau und nasal, dann wechseln die dominanten Teiltöne beim Abfallen.
      const hz=383-31*smooth(0,.14,t)+14*crest-41*drop-15*sustain+1.1*sin(103*t)+.47*sin(190*t+.6);
      ph+=turn*hz*(1+throat+.004*flutter)/SR;
      rough+=turn*(346+28*cos(t*18)+8*sin(158*t)+74*flutter)/SR;
      rasp+=turn*(139+52*sustain+9*sin(22*t)+8*flutter)/SR;
      const g=ph+.083*sin(rasp)+.034*sin(.605*rasp)+.025*n;
      const low=.079*sin(ph)+.044*sin(2*g+1.3)+.044*sin(3*g+.48);
      const upper=(.85-.72*sustain)*sin(4*g+.6)+(.54+.29*drop-.27*tone)*sin(5*g+1.6)
          +(.12+.98*burst+.11*crest-.35*drop+.12*tone)*sin(6*g+.42)
          +(.08+.87*drop-.49*tone)*sin(7*g+2.48)+(.096+.21*drop-.17*tone)*sin(8*g-.3);
      const sides=.23*sin(6*ph+rasp+.7)+.09*sin(6*ph-rasp)+.038*sin(12*ph);
      const snarl=(.97*n+.49*sin(4*rough+.7)+.25*sin(5*rough)+.13*sin(rough*.977))*(1-sustain);
      const intensity=(.333+.54*burst+.14*tone)*smooth(0,.024,t)*(1-fade);
      const mod=.94+.043*sin(73*t+.4)+.034*sin(42*t)+.08*flutter;
      mid[i]=intensity*mod*tanh(.644*(upper+low+snarl+sides)+.018*air);
    }
    // Frühe Reflexionen laufen über die Periodengrenze. Auch die Stereosumme ist monokompatibel.
    let peak=.001;
    for(let i=0;i<count;i++){
      const c=mid[i],p=i+count;
      left[i]=c+.105*mid[(p-681)%count]+.072*mid[(p-1848)%count]-.047*mid[(p-2727)%count];
      right[i]=c+.11*mid[(p-793)%count]+.058*mid[(p-1539)%count]-.043*mid[(p-2573)%count];
      peak=max(peak,Math.abs(left[i]),Math.abs(right[i]));
    }
    const gain=.924/peak;
    for(let i=0;i<count;i++){left[i]*=gain;right[i]*=gain}
    return buf;
  }
  let ctx=null,buffer=null,current=null,down=false,failed=null;
  function prepare(ac){
    if(ctx!==ac){stop();ctx=ac;buffer=null}
    if(!buffer)buffer=synth(ac);
    return buffer;
  }
  function stop(){
    down=false;
    const old=current;current=null;
    if(!old)return;
    const t=old.src.context.currentTime;
    old.fader.gain.setTargetAtTime(0,t,.0035);
    try{old.src.stop(t+.019)}catch(_){}
    if(old.tail)try{old.tail.stop(t+.019)}catch(_){}
  }
  function start(ac,bus){
    const at=ac.currentTime;
    // Wiederholtes Antippen während des Anlaufs hält denselben Ruf.
    if(current&&current.bus===bus&&at<current.release&&current.release!==Infinity){
      current.amp.gain.cancelScheduledValues(Math.max(at+.001,current.at+.014));
      current.src.playbackRate.cancelScheduledValues(at);
      current.fader.gain.cancelScheduledValues(at);
      current.src.stop(at+12);
      current.release=Infinity;return;
    }
    stop();
    const src=ac.createBufferSource(),amp=ac.createGain(),fader=ac.createGain();
    src.buffer=prepare(ac);src.loop=true;
    src.connect(amp);amp.connect(fader);fader.connect(bus);
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(LEVEL,at+.013);
    amp.gain.setTargetAtTime(LEVEL*.81,at+1.15,.42);
    const voice={src,amp,fader,bus,at,release:Infinity};
    src.onended=()=>{
      src.disconnect();amp.disconnect();fader.disconnect();
      if(current===voice){current=null;down=false}
    };
    current=voice;src.start(at);src.stop(at+12);
  }
  function release(){
    if(!current)return;
    const {src,amp,at}=current;
    const t=max(at+.308,src.context.currentTime);
    current.release=t;
    const cycle=(t-at)%PERIOD;
    const runout=node=>{
      node.playbackRate.setValueAtTime(1,t);
      node.playbackRate.exponentialRampToValueAtTime(.924,t+.093);
      node.playbackRate.exponentialRampToValueAtTime(.475,t+RUNOUT);
    };
    amp.gain.cancelScheduledValues(t);
    // Beim Loslassen nahe der Schleifengrenze darf kein neuer Anlauf hörbar werden.
    if(t<=src.context.currentTime+.001 && (cycle>.846 || cycle<.155)){
      const tail=src.context.createBufferSource(),mix=src.context.createGain();
      const depth=cycle>1.222||cycle<.155?.44:.75;
      tail.buffer=src.buffer;tail.connect(mix);mix.connect(current.fader);
      current.tail=tail;runout(tail);
      amp.gain.setTargetAtTime(0,t,.022);
      mix.gain.setValueAtTime(0,t);
      mix.gain.linearRampToValueAtTime(LEVEL*depth,t+.046);
      mix.gain.exponentialRampToValueAtTime(LEVEL*.28,t+.31);
      mix.gain.linearRampToValueAtTime(0,t+RUNOUT);
      tail.start(t,.754);tail.stop(t+RUNOUT+.002);
      tail.onended=()=>{tail.disconnect();mix.disconnect()};
    }else{
      runout(src);
      amp.gain.setTargetAtTime(0,t+.077,.156);
    }
    current.fader.gain.setTargetAtTime(0,t+.383,.018);
    src.stop(t+RUNOUT+.019);
  }
  function tick(ac,bus,enabled,boost){
    if(!enabled||!ac||!bus||ac.state!=="running"||host.document.hidden||failed===ac){if(current)stop();return}
    try{
      prepare(ac);
      if(!!boost===down)return;
      if(boost)start(ac,bus);else release();
      down=!!boost;
    }catch(error){failed=ac;stop();console.warn("Ecto-1 · Sirene deaktiviert",error)}
  }
  host.document.addEventListener("visibilitychange",()=>{if(host.document.hidden)stop()});
  host.addEventListener("pagehide",stop);
  host.ND_ECTO_SIREN={tick,stop};
})(window);
