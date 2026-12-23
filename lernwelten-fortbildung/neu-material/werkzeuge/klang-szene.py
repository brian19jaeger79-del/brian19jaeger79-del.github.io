"""Filmton für das Startbild der Fortbildungsseite: alles selbst erzeugt (keine fremden Aufnahmen).
Zeit 0 = Klick auf den Planeten. Der Film beginnt bei F=1.25 s. Ausgabe: klang-szene.wav, klang-weltraum.wav"""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100; F=1.25; L=20.0; N=int(L*SR); rng=np.random.default_rng(7); t=np.arange(N)/SR
def filt(x,f,kind,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=-1)
def env(n,pts): T,V=zip(*pts); return np.interp(np.arange(n)/SR,T,V)
def pan(x,p): p=np.asarray(p); a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])
dry=np.zeros((2,N)); wet=np.zeros((2,N))
def put(x,at,g=1,w=.35):
    i=int(at*SR); n=min(x.shape[1],N-i)
    if n>0: dry[:,i:i+n]+=x[:,:n]*g*(1-w*.4); wet[:,i:i+n]+=x[:,:n]*g*w
def saw(f,n,bright=1.): # bandbegrenzte, weiche Säge
    T=np.arange(n)/SR; o=np.zeros(n); ph=rng.random()*6.28
    for k in range(1,int(min(14,7000/f))+1): o+=np.sin(2*np.pi*f*k*T+ph*k)/k**(1.25/bright)
    return o
def strings(freqs,dur,at,g,a=1.2,r=1.6,cut=(900,2400),w=.5):
    n=int((dur+r)*SR); out=np.zeros((2,n))
    for j,f in enumerate(freqs):
        for d in(-.0045,-.0015,.002,.005):
            v=saw(f*(1+d),n)*(1+.12*np.sin(2*np.pi*(4.6+rng.random())*np.arange(n)/SR+rng.random()*6)); out+=pan(v,np.clip(d*150+(j/(len(freqs)-1 or 1)-.5)*.7,-.9,.9))
    lo=filt(out,cut[0],'low'); hi=filt(out,cut[1],'low'); m=env(n,[(0,0),(dur*.75,1),(dur+r,.2)])
    out=1.45*(lo*(1-m)+hi*m)*env(n,[(0,0),(a,1),(dur,1),(dur+r,0)])**1.4/len(freqs)/4
    put(out,at,g,w)
def whoosh(dur,at,g,f0,f1,p0,p1,peak=.6,w=.4,q=.45):
    n=int(dur*SR); x=rng.standard_normal(n); T=np.linspace(0,1,n); out=np.zeros(n); B=24; ov=n//B
    # gleitender Bandpass über Zustandsfilter
    f=f0*(f1/f0)**(T**1.3); lo=bp=0.; F_=2*np.sin(np.pi*np.minimum(f,9000)/SR)
    for i in range(n): lo+=F_[i]*bp; hp=x[i]-lo-q*bp; bp+=F_[i]*hp; out[i]=bp
    e=np.where(T<peak,(T/peak)**2.4,(np.clip((1-T)/(1-peak),0,1))**1.7); put(pan(out*e,p0+(p1-p0)*T),at,g*1.75,w)
def boom(at,g,f0=95,f1=31,dur=2.6,noise=.25):
    n=int(dur*SR); T=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-T*9); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-T*2.1)*np.minimum(1,T*300)
    x=filt(np.tanh(x*3.2)*.62,45,'high',1)+filt(np.sin(2*np.pi*np.cumsum(f*2.02)/SR)*np.exp(-T*3.2),1200,'low')*.35+filt(rng.standard_normal(n),420,'low')*np.exp(-T*7)*noise; put(pan(x,0),at,g,.3)
def glass(f,at,g,p=0.,dur=3.):
    n=int(dur*SR); T=np.arange(n)/SR; x=sum(a*np.sin(2*np.pi*f*m*T)*np.exp(-T*k) for m,a,k in((1,1,1.7),(2.01,.35,2.8),(2.99,.18,4.),(5.4,.06,7.)))*np.minimum(1,T*160); put(pan(x,p),at,g,.85)
def horn(freqs,at,dur,g):
    n=int((dur+1.2)*SR); T=np.arange(n)/SR; o=np.zeros((2,n))
    for j,f in enumerate(freqs):
        for d in(-.002,.0025):
            v=saw(f*(1+d),n,1.25); b=np.minimum(1,T/.35); o+=pan(filt(v,520,'low')*(1-b*.75)+filt(v,1700,'low')*b*.75,(j-len(freqs)/2)*.18+d*60)
    put(o*env(n,[(0,0),(.16,.8),(.6,1),(dur,.85),(dur+1.2,0)])/len(freqs)/2,at,g,.55)
D1,A1,D2,F2,G2,A2,Bb2,C3,D3,E3,F3,Fs3,G3,A3,Bb3,B3,C4,Cs4,D4,E4,F4,Fs4,G4,A4,B4,D5,E5,Fs5,A5=[440*2**((m-69)/12) for m in(26,33,38,41,43,45,46,48,50,52,53,54,55,57,58,59,60,61,62,64,65,66,67,69,71,74,76,78,81)]
# Grundton: tiefes, langsam atmendes Dröhnen
dr=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in((D1,.5,0),(D2,.42,1),(D2*1.003,.3,2),(A2,.14,3)))*(1+.18*np.sin(2*np.pi*.23*t))*env(N,[(0,0),(1.2,.75),(F+9,1),(F+12.1,1.1),(F+12.6,.35),(F+15.5,0),(L,0)])
dry+=pan(dr+.35*np.tanh(dr*3),0)*.055; ru=filt(rng.standard_normal(N),130,'low')*env(N,[(0,0),(2,.5),(F+3.4,.6),(F+5.7,1),(F+7,.4),(F+9,.7),(F+12,1.6),(F+12.7,0),(L,0)]); dry+=pan(ru,0)*.06
# Klick: der Planet setzt sich in Bewegung
boom(0,.42,70,34,2.,.15); whoosh(1.6,.02,.10,160,900,0,0,.55)
# Streicher: Moll beim Ankommen, öffnet sich beim Vollenden nach Dur, trägt den Abflug
strings([D3,A3,D4,F4],3.5,F-.6,.34); strings([Bb2,F3,Bb3,D4],1.35,F+3.0,.36,.5,.9); strings([C3,G3,C4,E4],1.2,F+4.3,.42,.4,.8,(1200,3200))
strings([D2,A2,D3,Fs3,A3,D4,Fs4],3.0,F+5.65,.62,.12,1.6,(1600,3000)); strings([G2,D3,G3,B3,D4,G4],1.7,F+8.5,.46,.6,.9,(1000,2600)); strings([A2,E3,A3,Cs4,E4,A4],1.7,F+10.2,.56,.5,.5,(1500,4200)); strings([D2,A2,D3,Fs3,A3,D4,Fs4,A4],1.4,F+12.05,.66,.05,3.6,(2600,1400),.8)
# Zwei fliegen herein (links/rechts), bremsen ab
whoosh(1.9,F-.35,.30,350,1500,-1,-.35,.55); whoosh(1.9,F-.15,.28,300,1250,1,.35,.6); boom(F+1.45,.30,62,36,1.6,.12)
# Puls: kurze tiefe Streicherschläge, werden dichter
for k in range(28):
    at=F+1.9+k*.27
    if at>F+5.5: break
    n=int(.3*SR); T=np.arange(n)/SR; f=[D2,D2,A2,D2][k%4] if at<F+3.2 else ([Bb2/2*2,F2] if at<F+4.3 else [C3,G2])[k%2]
    put(pan(filt(saw(f,n)+saw(f*1.004,n),900+k*70,'low')*np.exp(-T*13)*np.minimum(1,T*250),(-1)**k*.25),at,.16+.012*k,.3)
# Stift lädt sich auf, Energie fließt in den Planeten
n=int(3.6*SR); T=np.arange(n)/SR; f=110*(5.5)**((T/3.6)**1.6); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph+2.2*np.sin(ph*2.003)*(T/3.6))*env(n,[(0,0),(1.1,.35),(3.3,1),(3.6,0)]); put(pan(filt(x,3800,'low'),.55-.5*T/3.6),F+2.1,.10,.5)
n=int(2.4*SR); T=np.arange(n)/SR; kn=filt(rng.standard_normal(n)*(rng.random(n)<.012+.03*T/2.4)*6,[1400,7500],'band')*env(n,[(0,0),(.3,.6),(2.1,1),(2.4,0)]); put(pan(kn,.35-.3*T/2.4),F+3.2,.10,.55)
for k,(f,a) in enumerate(zip([D4,F4,A4,D5,F4*2,A5,D5*2],np.linspace(3.35,5.35,7))): glass(f,F+a,.045+.004*k,.5-.12*k)
whoosh(1.5,F+4.2,.13,300,3800,.2,0,.93)
# Planet vollendet: Schlag, Dur-Akkord mit Hörnern, Welle läuft nach außen
boom(F+5.7,.95,120,33,3.4,.5); horn([D3,A3,D4,Fs4],F+5.72,2.1,.50); whoosh(2.2,F+5.72,.13,3800,260,0,0,.05,.7)
for f,a,p in((D5,5.75,-.5),(Fs5,5.82,.5),(A5,5.9,0),(D5*2,6.0,.25)): glass(f,F+a,.055,p,4)
# Umdrehen: schwere Umhänge
whoosh(.95,F+6.7,.17,260,900,-.55,-.45,.45,.25,.9); whoosh(.95,F+7.15,.16,230,800,.55,.45,.45,.25,.9)
# Abflug, Überholen, Sturz auf den Planeten zu
whoosh(1.9,F+8.75,.34,250,2600,-.8,-.05,.42); whoosh(1.9,F+8.95,.32,220,2300,.8,.05,.45); boom(F+9.05,.5,85,34,2.,.35); horn([G3,D4,G4],F+9.0,1.0,.36); horn([A3,E4,A4],F+10.25,1.4,.42)
whoosh(2.7,F+9.6,.22,180,4200,0,0,.93,.45); boom(F+12.08,1.05,130,30,3.8,.6); whoosh(3.2,F+12.05,.10,3000,260,0,0,.03,.9)
for f,a,p in((D5,12.2,-.4),(A5,12.45,.4),(Fs5*2,12.75,0),(D5*2,13.2,-.2)): glass(f,F+a,.035,p,4.5)
# Knopf „Hier geht's los“ erscheint
whoosh(1.3,F+14.35,.07,500,3200,0,0,.6)
for f,a,p in((A4,14.6,-.3),(D5,14.78,.3),(Fs5,14.98,-.1),(A5,15.2,.15)): glass(f,F+a,.035,p,3)
def hall(sec,k,seed):
    r=np.random.default_rng(seed); n=int(sec*SR); T=np.arange(n)/SR; h=r.standard_normal((2,n))*np.exp(-T*k)*np.minimum(1,T*60); return filt(filt(h,5200,'low'),160,'high')/np.sqrt(n)*2.6
h=hall(4.5,1.35,3); mix=dry+np.stack([fftconvolve(wet[i],h[i])[:N] for i in(0,1)])
mix=filt(mix,24,'high'); mix*=env(N,[(0,1),(L-2,1),(L-.05,0),(L,0)]); mix/=np.percentile(np.abs(mix),99.9)*1.12; mix=np.tanh(mix*1.05); mix*=.86/np.abs(mix).max()
wavfile.write('/home/claude/w/klang-szene.wav',SR,(mix.T*32767).astype(np.int16))
# Weltraum vor dem Klick: ruhige, tiefe Fläche als nahtlose Schleife (24 s)
S=24; M=S*SR; T=np.arange(M)/SR; o=np.zeros((2,M)); q=lambda f:round(f*S)/S
for fs,c in(([D2,A2,D3,A3,E4],0),([Bb2/2,F2,Bb2,D3,A3],8),([G2,D3,G3,A3,D4],16)):
    e=np.clip(np.cos((np.mod(T-c-4+S/2,S)-S/2)/S*3*np.pi/2),0,1)**1.3*(np.abs(np.mod(T-c-4+S/2,S)-S/2)<8)
    for j,f in enumerate(fs):
        for d in(-.0035,.0035):
            for k in range(1,6): o+=pan(np.sin(2*np.pi*q(f*(1+d)*k)*T+j*k+d*900)*e/k**2.1,(j/4-.5)*.9*(1 if d>0 else -1))*.07
o+=pan(np.sin(2*np.pi*q(D1)*T)*.10+np.sin(2*np.pi*q(D2)*T)*.07,0)
nz=np.fft.irfft(np.fft.rfft(rng.standard_normal((2,M)))*(lambda f:1/(1+(f/260)**2)*(f>40))(np.fft.rfftfreq(M,1/SR)),M); o+=nz*(1+.6*np.sin(2*np.pi*T/12))*.10
g=np.zeros((2,M))
for at,f,p in((3.1,A4,-.6),(9.4,E5,.5),(14.7,D5,-.2),(20.2,A4,.6)):
    n=5*SR; a=np.arange(n)/SR; y=np.sin(2*np.pi*f*a)*np.exp(-a*1.1)*np.minimum(1,a*6)+.3*np.sin(2*np.pi*2.01*f*a)*np.exp(-a*2)*np.minimum(1,a*6); i=(int(at*SR)+np.arange(n))%M; np.add.at(g,(slice(None),i),pan(y,p)*.05)
H=np.fft.rfft(np.pad(hall(4.5,1.3,9),((0,0),(0,M-int(4.5*SR))))); o=o*.7+np.fft.irfft(np.fft.rfft(o*.35+g*1.4)*H,M); o*=.5/np.abs(o).max()
o=np.concatenate([o,o[:,:2*SR]],1)  # 2 s Überhang: die Seite wiederholt Sekunde 1 bis 25
wavfile.write('/home/claude/w/klang-weltraum.wav',SR,(o.T*32767).astype(np.int16))
