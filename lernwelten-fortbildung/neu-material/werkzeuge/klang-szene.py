"""Filmton für das Startbild der Fortbildungsseite: alles selbst erzeugt (keine fremden Aufnahmen).
Zeit 0 = Klick auf den Planeten. Der Film beginnt bei F=1.25 s. Ausgabe: klang-szene.wav, klang-weltraum.wav"""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100; F=1.25; L=15.2; N=int(L*SR); rng=np.random.default_rng(7); t=np.arange(N)/SR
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
def chor(freqs,dur,at,g,a=1.1,r=1.4,hell=(.35,1.),w=.6):
    # weiche Stimmen auf „u“, die sich nach „a“ oeffnen; keine Anschlaege
    n=int((dur+r)*SR); T=np.arange(n)/SR; o=np.zeros((2,n)); m=env(n,[(0,hell[0]),(dur,hell[1]),(dur+r,hell[0])])
    U=((320,90,1.),(800,110,.30),(2500,300,.03)); A_=((720,130,1.),(1150,150,.6),(2800,260,.16))
    for j,f in enumerate(freqs):
        for v in range(5):
            d=1+rng.normal(0,.0028); ph=2*np.pi*np.cumsum(f*d*(1+.0045*np.sin(2*np.pi*rng.uniform(4.4,5.6)*T+rng.random()*6)*np.minimum(1,T/1.2)))/SR; p0=rng.random()*6.28; y=np.zeros(n)
            for k in range(1,int(min(22,4200/f))+1):
                fk=f*k; u=sum(c*np.exp(-.5*((fk-F0)/B)**2) for F0,B,c in U)+.05/k; q=sum(c*np.exp(-.5*((fk-F0)/B)**2) for F0,B,c in A_)+.05/k
                y+=np.sin(ph*k+p0*k)*(u*(1-m)+q*m)/k**.35
            o+=pan(y,np.clip((j/(len(freqs)-1 or 1)-.5)*.8+rng.normal(0,.25),-.9,.9))
    put(o*np.sin(np.clip(env(n,[(0,0),(a,1),(dur,1),(dur+r,0)]),0,1)*np.pi/2)**2/len(freqs)/5,at,g,w)
def schimmer(akkorde,at,dur,g,p0,p1,n=46):
    # viele leise, langsam auf- und abblendende Obertoene wie Licht auf Glas: Schweben statt Kling-Klang
    for i in range(n):
        x=(i+rng.random())/n; f=rng.choice(akkorde(x))*rng.choice([2,4,4,8]); d=rng.uniform(.7,1.5); m=int(d*SR); T=np.arange(m)/SR
        if f>4200: f/=2
        y=np.sin(2*np.pi*f*T+rng.random()*6)+.7*np.sin(2*np.pi*f*1.0035*T); put(pan(y*np.sin(np.pi*T/d)**2,np.clip(p0+(p1-p0)*x+rng.normal(0,.35),-.95,.95)),at+x*dur-d*.4,g*(.45+.55*x)*(900/f)**.35,.9)
def rueckwaerts(freqs,bis,dur,g):
    # Akkord, der wie rueckwaerts gespielt anschwillt und im Einsatz aufgeht
    n=int(dur*SR); T=np.arange(n)/SR; o=np.zeros((2,n))
    for j,f in enumerate(freqs):
        for k in range(1,5): o+=pan(np.sin(2*np.pi*f*k*T+j*k)/k**1.8,(j/(len(freqs)-1)-.5)*.9)
    put(o*np.exp((T-dur)*2.6)*np.minimum(1,(dur-T)*40)/len(freqs),bis-dur,g,.5)
D1,A1,D2,F2,G2,A2,Bb2,C3,D3,E3,F3,Fs3,G3,A3,Bb3,B3,C4,Cs4,D4,E4,F4,Fs4,G4,A4,B4,D5,E5,Fs5,A5=[440*2**((m-69)/12) for m in(26,33,38,41,43,45,46,48,50,52,53,54,55,57,58,59,60,61,62,64,65,66,67,69,71,74,76,78,81)]
# Grundton: tiefes, langsam atmendes Dröhnen
dr=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in((D1,.5,0),(D2,.42,1),(D2*1.003,.3,2),(A2,.14,3)))*(1+.18*np.sin(2*np.pi*.23*t))*env(N,[(0,0),(1.2,.75),(F+9,1),(F+12.1,1.),(F+13.2,0),(L,0)])
dry+=pan(dr+.35*np.tanh(dr*3),0)*.055; ru=filt(rng.standard_normal(N),130,'low')*env(N,[(0,0),(2,.5),(F+3.4,.6),(F+5.7,1),(F+7,.4),(F+9,.7),(F+12,.7),(F+12.5,0),(L,0)]); dry+=pan(ru,0)*.06
# Klick: der Planet setzt sich in Bewegung
boom(0,.26,70,34,2.,.15); whoosh(1.6,.02,.10,160,900,0,0,.55)
# Streicher: Moll beim Ankommen, öffnet sich beim Vollenden nach Dur, trägt den Abflug
strings([D3,A3,D4,F4],3.5,F-.6,.34); strings([Bb2,F3,Bb3,D4],1.35,F+3.0,.36,.5,.9); strings([C3,G3,C4,E4],1.2,F+4.3,.42,.4,.8,(1200,3200))
strings([D2,A2,D3,Fs3,A3,D4,Fs4],3.0,F+5.65,.62,.12,1.6,(1600,3000)); strings([G2,D3,G3,B3,D4,G4],1.7,F+8.5,.46,.6,.9,(1000,2600)); strings([A2,E3,A3,Cs4,E4,A4],1.7,F+10.2,.56,.5,.5,(1500,4200)); strings([D2,A2,D3,Fs3,A3,D4,Fs4],.35,F+12.02,.46,.06,1.2,(1700,900),.2)
# Zwei fliegen herein (links/rechts), bremsen ab
whoosh(1.9,F-.35,.17,350,1500,-1,-.35,.55); whoosh(1.9,F-.15,.16,300,1250,1,.35,.6); boom(F+1.45,.30,62,36,1.6,.12)
# Puls: kurze tiefe Streicherschläge, werden dichter
for k in range(28):
    at=F+1.9+k*.27
    if at>F+5.5: break
    n=int(.3*SR); T=np.arange(n)/SR; f=[D2,D2,A2,D2][k%4] if at<F+3.2 else ([Bb2/2*2,F2] if at<F+4.3 else [C3,G2])[k%2]
    put(pan(filt(saw(f,n)+saw(f*1.004,n),900+k*70,'low')*np.exp(-T*13)*np.minimum(1,T*250),(-1)**k*.25),at,.16+.012*k,.3)
# Der Planet wird gebaut: Stimmen oeffnen sich, Licht schimmert vom Stift hinueber, kein Rauschen und keine Melodie
chor([D3,A3,D4,F4],1.5,F+1.9,.30,1.1,1.2,(.05,.35)); chor([Bb2,F3,D4,F4,Bb3*2],1.3,F+3.1,.46,.8,1.1,(.15,.6)); chor([C3,G3,E4,G4,C4*2],1.3,F+4.35,.58,.7,.6,(.4,.95))
schimmer(lambda x:(D4,F4,A4) if x<.3 else ((Bb3,D4,F4) if x<.62 else (C4,E4,G4)),F+2.3,3.4,.060,.6,0.)
rueckwaerts([D3,A3,D4,Fs4,A4],F+5.7,1.5,.34)
# Planet vollendet: Schlag, Dur-Akkord mit Hörnern, Welle läuft nach außen
boom(F+5.7,.62,92,36,2.6,.10); horn([D3,A3,D4,Fs4],F+5.72,1.9,.34); chor([D3,A3,D4,Fs4,A4,D5],1.9,F+5.62,.70,.18,1.7,(1.,.45)); schimmer(lambda x:(D4,Fs4,A4),F+5.8,2.0,.05,0,0,22)
# Umdrehen: schwere Umhänge
whoosh(.95,F+6.7,.08,260,900,-.55,-.45,.45,.25,.9); whoosh(.95,F+7.15,.08,230,800,.55,.45,.45,.25,.9)
# Abflug: jede Figur genau ein Windzug. Danach nur noch Musik, ein weicher Schlussakkord und Ruhe
whoosh(1.7,F+8.75,.24,250,1900,-.8,-.05,.42); whoosh(1.7,F+8.9,.22,220,1700,.8,.05,.45); boom(F+9.05,.32,80,36,1.6,.08); horn([G3,D4,G4],F+9.0,.9,.30); horn([A3,E4,A4],F+10.25,1.2,.32)
chor([A3,Cs4,E4,A4],1.3,F+10.4,.42,.9,.4,(.3,.9)); boom(F+12.05,.34,78,38,1.3,.05)
# ---------- Der magische Stift: Strahlen von F+3.46 bis F+5.55 (Filmbild 83 bis 137) ----------
# Variante A „Lichtstrom“: singender, glaeserner Luftstrom · Variante B „Sternenstaub“: dichter, feiner Lichtstaub
import sys
VAR=(sys.argv[1:] or ['B'])[0]
du=env(N,[(0,1),(F+3.2,1),(F+3.5,.6),(F+5.2,.6),(F+5.6,1),(L,1)]); dry*=du; wet*=du
rng=np.random.default_rng(23); vor=dry.copy(),wet.copy()
def hauch(freqs,at,dur,g,p0,p1,guete=70,a=.12,r=.45):
    # Rauschen durch sehr schmale Filter: klingt wie gestrichenes Glas im Wind, nicht wie Rauschen
    n=int((dur+r)*SR); T=np.arange(n)/SR; o=np.zeros((2,n)); x=np.clip(T/dur,0,1)
    for f in freqs:
        for k in range(3):
            c=f*(1+rng.normal(0,.0015)); y=filt(rng.standard_normal(n+SR//2),[c*(1-.5/guete),c*(1+.5/guete)],'band',2)[SR//2:]; y/=np.sqrt((y**2).mean())
            z=.62+.38*np.sin(2*np.pi*rng.uniform(1.3,3.1)*T+rng.random()*6); o+=pan(y*z,np.clip(p0+(p1-p0)*x+rng.normal(0,.22),-.95,.95))*(700/f)**.55
    put(o*np.sin(np.clip(env(n,[(0,0),(a,1),(dur,1),(dur+r,0)]),0,1)*np.pi/2)**2/len(freqs)/2,at,g,.65)
def wumm(f,at,dur,g,p=0.):
    n=int(dur*SR); T=np.arange(n)/SR; h=f*(.72+.28*np.minimum(1,T/.16)); q=2*np.pi*np.cumsum(h)/SR
    put(pan((np.sin(q)+.45*np.sin(2*q)+.16*np.sin(3*q))*np.sin(np.pi*np.clip(T/dur,0,1)**.55)**2,p),at,g,.35)
def staub(at,dur,g,akk,dichte,p0,p1,lo=1700,hi=5600):
    m=int(dichte*dur)
    for i in range(m):
        x=((i+rng.random())/m)**.85; f=rng.choice(akk(x))*2.**rng.integers(1,5)
        while f>hi: f/=2
        while f<lo: f*=2
        d=rng.uniform(.09,.32); n=int(d*SR); T=np.arange(n)/SR; y=np.sin(2*np.pi*f*T+rng.random()*6)*np.minimum(1,T/.014)*np.exp(-T*5/d)*np.minimum(1,(d-T)*80)
        put(pan(y,np.clip(p0+(p1-p0)*x+rng.normal(0,.3),-.95,.95)),at+x*dur,g*rng.uniform(.35,1)*(2600/f)**.5,.75)
BB=(Bb3,D4,F4,A4); CC=(C4,E4,G4,D5)
# Zuenden: der Stift leuchtet auf
wumm(118,F+3.40,.75,.17,.45); hauch([D4*2,F4*2,A4*2],F+3.38,.30,.20,.6,.5,55,.10,.7)
if VAR=='A':
    hauch([Bb3*2,D4*2,F4*2,A4*2,D5*2],F+3.5,.95,.34,.55,.25); hauch([C4*2,E4*2,G4*2,D5*2,E4*4],F+4.4,1.0,.38,.35,.05,70,.25,.35)
    hauch([Bb3,F4],F+3.5,.95,.12,.45,.2,45); hauch([C4,G4],F+4.4,1.0,.13,.25,0,45,.25,.35)
    hauch([D4*4,F4*4,A4*4],F+3.5,.95,.42,.6,.2,90); hauch([C4*4,E4*4,G4*4],F+4.4,1.0,.50,.4,0.,90,.25,.35)
    staub(F+3.55,1.95,.045,lambda x:BB if x<.48 else CC,30,.5,0.)
else:
    staub(F+3.46,2.05,.15,lambda x:BB if x<.48 else CC,72,.6,0.); staub(F+3.5,2.0,.15,lambda x:BB if x<.48 else CC,16,.5,0.,850,1900)
    hauch([Bb3*2,F4*2,D5*2],F+3.5,.95,.15,.5,.25); hauch([C4*2,G4*2,E4*4],F+4.4,1.0,.17,.3,.05,70,.25,.35)
# Land waechst: weiche, tiefe Wellen im Planeten
for f,a,g in((Bb2,3.78,.10),(F3,4.28,.10),(C3,4.72,.12),(G3,5.12,.11)): wumm(f,F+a,.78,g,.12)
PEN=(dry-vor[0],wet-vor[1])
def hall(sec,k,seed):
    r=np.random.default_rng(seed); n=int(sec*SR); T=np.arange(n)/SR; h=r.standard_normal((2,n))*np.exp(-T*k)*np.minimum(1,T*60); return filt(filt(h,5200,'low'),160,'high')/np.sqrt(n)*2.6
h=hall(2.8,2.3,3); mix=dry+np.stack([fftconvolve(wet[i],h[i])[:N] for i in(0,1)])
stift=PEN[0]+np.stack([fftconvolve(PEN[1][i],h[i])[:N] for i in(0,1)])
for q0,q1 in((80,300),(300,1200),(1200,5000)):
    j0,j1=int((F+3.6)*SR),int((F+5.4)*SR); u,v=(np.sqrt((filt(y,[q0,q1],'band')[:,j0:j1]**2).mean()) for y in(stift,mix-stift)); print(VAR,q0,q1,'Stift gegen Rest dB',round(20*np.log10(u/v),1))
mix=filt(mix,24,'high'); mix*=env(N,[(0,1),(F+12.3,1),(F+12.9,.45),(F+13.7,0),(L,0)]); mix/=np.percentile(np.abs(mix),99.9)*1.12; mix=np.tanh(mix*1.05); mix*=.72/np.abs(mix).max()
wavfile.write(f'/home/claude/w/klang-szene-{VAR}.wav',SR,(mix.T*32767).astype(np.int16))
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
