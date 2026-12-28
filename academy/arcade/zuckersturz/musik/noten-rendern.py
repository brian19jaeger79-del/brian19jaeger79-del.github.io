# Erzeugt aus noten.js je Stück zwei Schleifen (ruhig, wild): python3 noten-rendern.py <0 bis 3>. Braucht playwright, Chrome, ffmpeg; Ausgabe 1- bis 4-ruhig/wild.mp3, danach umbenennen (pop, karneval, club).
import base64,sys,time,subprocess,re,numpy as np
from playwright.sync_api import sync_playwright
SR=44100;BPM=[126,118,120,126];v=int(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]);x=b.new_page();x.set_default_timeout(600000);x.on("pageerror",lambda e:print(e));x.add_script_tag(path="noten.js")
    if len(sys.argv)>2: x.evaluate("ZMUSIK.S.forEach(s=>s.m=s.m.map(()=>({})))")
    for h in (.12,.8):
        t0=time.time();st=60/BPM[v]/2
        d=x.evaluate("""async([v,h,st])=>{const T=st*8*33,o=new OfflineAudioContext(2,Math.ceil(44100*T),44100),m=ZMUSIK.neu(o,o.destination);const put=b=>{for(let n=b*8;n<b*8+8;n++)m.step(n,n*st+.03,st,h,v,0)};put(0);for(let b=1;b<32;b++)o.suspend(b*st*8-.2).then(()=>{put(b);o.resume()});const r=await o.startRendering(),out=[];for(let c=0;c<2;c++){const u=new Uint8Array(r.getChannelData(c).buffer);let s='';for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode.apply(null,u.subarray(k,k+32768));out.push(btoa(s))}return out}""",[v,h,st])
        a=np.stack([np.frombuffer(base64.b64decode(q),np.float32) for q in d],1).copy();L=round(st*8*32*SR)
        loop=a[:L].copy();t=a[L:];loop[:len(t)]+=t
        pre=int(.2*SR);full=np.concatenate([loop[-pre:],loop,loop[:pre]])
        n=f"{v+1}-{'ruhig' if h<.5 else 'wild'}"
        if len(sys.argv)>2:
            m=full.mean(1);F=np.abs(np.fft.rfft(m))**2;fr=np.fft.rfftfreq(len(m),1/SR);print('ohne Melodie',n,'500-5k %.1f'%(10*np.log10(F[(fr>500)&(fr<5000)].sum())),flush=True);continue
        m=full.mean(1);F=np.abs(np.fft.rfft(m))**2;fr=np.fft.rfftfreq(len(m),1/SR);print('mit Melodie',n,'500-5k %.1f'%(10*np.log10(F[(fr>500)&(fr<5000)].sum())),flush=True);full.tofile(n+".f32")
        I=float(re.findall(r"I:\s+(-[\d.]+)",subprocess.run(f"ffmpeg -hide_banner -f f32le -ar 44100 -ac 2 -i {n}.f32 -af ebur128 -f null -",shell=True,capture_output=True,text=True).stderr)[-1])
        g=10**((-16.5+(1.5 if h>.5 else 0)-I)/20);pk=np.abs(full*g).max();y=np.tanh(full*g/.95)*.95 if pk>.9 else full*g;y.astype(np.float32).tofile(n+".f32")
        subprocess.run(f"ffmpeg -y -loglevel error -f f32le -ar 44100 -ac 2 -i {n}.f32 -b:a 128k {n}.mp3",shell=True,check=True)
        m=y.mean(1);F=np.abs(np.fft.rfft(m))**2;fr=np.fft.rfftfreq(len(m),1/SR);B=[(20,120),(120,400),(400,1500),(1500,5000),(5000,16000)]
        print(n,"I %.1f pk %.2f L %.3fs render %.0fs"%(I,pk,L/SR,time.time()-t0),[float(round(10*np.log10(F[(fr>=l)&(fr<u)].sum()/F.sum()),1)) for l,u in B],"seam",float(np.abs(loop[0]-loop[-1]).max()),flush=True)
