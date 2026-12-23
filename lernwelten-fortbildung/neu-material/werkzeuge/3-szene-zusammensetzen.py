import cv2,numpy as np,sys,subprocess
from PIL import Image
cv2.setNumThreads(1)
which=sys.argv[1]; test=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
if which=='q': W,H,k,CX,CY,SP,DY=2112,1008,1.4,1056,487,380,0
else: W,H,k,CX,CY,SP,DY=900,1800,900/880,450,792,262,150
PX,PY=640,348; J0=212; JN=292; B0,B1=88,144; R0=210*k
cl=lambda t:min(1.,max(0.,t)); sm=lambda t:cl(t)**2*(3-2*cl(t))
im=Image.open('/mnt/user-data/uploads/d3727cb3-image.jpg').convert('RGB'); s=max(W/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); x=(im.width-W)//2; y=(im.height-H)//2; bg=np.array(im.crop((x,y,x+W,y+H))).astype(np.float32)*1.2
l=(bg@np.float32([.213,.715,.072]))[...,None]; bg=(l+(bg-l)*1.09).clip(0,255).astype(np.uint8)[...,::-1].copy(); cv2.imwrite(f'bg_{which}.png',bg)
yy,xx=np.mgrid[:H,:W].astype(np.float32)
def alpha(x0,y0,w,h,r,cx,cy):
    X=np.arange(x0,x0+w)[None]+.5-cx; Y=np.arange(y0,y0+h)[:,None]+.5-cy; q=np.sqrt(X*X+Y*Y)/r; d=np.maximum(0,q-1); e=np.clip((1.95-q)/.5,0,1); e=e*e*(3-2*e)
    A=(np.exp(-d*7)*.55+np.exp(-d*38)*.45)*e; return np.where(q<1,1,A).astype(np.float32)
def add(o,x,y,r,c,a):   # weicher Lichtpunkt, additiv
    if a<=0: return
    x0,x1,y0,y1=max(0,int(x-r)),min(W,int(x+r)+1),max(0,int(y-r)),min(H,int(y+r)+1)
    if x1<=x0 or y1<=y0: return
    d=np.sqrt((np.arange(x0,x1)[None]-x)**2+(np.arange(y0,y1)[:,None]-y)**2)/r; g=np.clip(1-d,0,1)[...,None]; core=np.clip(1-d/.25,0,1)[...,None]
    v=(np.float32(c[::-1])*g*.7+(255-np.float32(c[::-1]))*core)*a; o[y0:y1,x0:x1]=cv2.add(o[y0:y1,x0:x1],v.clip(0,255).astype(np.uint8))
import json; PEN=json.load(open('pen2.json'))
pen=lambda j:(np.interp(j,[p[0] for p in PEN],[p[1] for p in PEN]),np.interp(j,[p[0] for p in PEN],[p[2] for p in PEN]))
def hero(w,j):
    u=cl((j-J0-9)/50); z=1+2.6*sm((j-J0-44)/36)**1.5; base=(.40/.48 if w else .40/.42)*.98; e=1-(1-cl(j/58))**3; sg=-1 if w else 1
    cx=640+sg*SP+sg*620*(1-e); cy=(318 if w else 335)+DY+(1-e)*170+np.sin(j/24*1.6+(1.3 if w else 0))*7*e*(1-u); s=base*(.35+.65*e); rot=0; fade=1
    if j>J0:
        v=u**1.35; cx+=(PX+sg*14-cx)*v; cy+=(PY-cy)*v+(58 if w else -34)*np.sin(np.pi*v); s*=(1-v)**1.05*.95+.05
        rot=(34 if w else -6)*sm((j-J0-6)/22); fade=1-sm((u-.94)/.06); cx=PX+(cx-PX)*z; cy=PY+(cy-PY)*z; s*=z**.35
    return CX+(cx-PX)*k,CY+(cy-PY)*k,s*k,np.deg2rad(rot),fade,u
class Vid:
    def __init__(s,f): s.c=cv2.VideoCapture(f); s.n=-1
    def get(s,n):
        while s.n<n: ok,f=s.c.read(); s.n+=1; s.f=f if ok else s.f
        return s.f
V={1:Vid('r/w60.mkv'),0:Vid('r/m60.mkv')}
rng=np.random.default_rng(3); sparks=[]
def bez(a,m,b): t=np.linspace(0,1,40)[:,None]; return ((1-t)**2*np.float32(a)+2*t*(1-t)*np.float32(m)+t*t*np.float32(b))
if not test: ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r 60 -i - -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset medium -crf 22 -profile:v high -aq-mode 3 -g 60 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an szene-{which}.mp4'.split(),stdin=subprocess.PIPE)
AC=None
for n in (test or range(730)):
    j=n/2.5; z=1+2.6*sm((j-J0-44)/36)**1.5; b=sm((j-B0)/(B1-B0))
    if z>1: zs=1+(z-1)*.12; o=cv2.warpAffine(bg,np.float32([[zs,0,CX*(1-zs)],[0,zs,CY*(1-zs)]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    else: o=bg.copy()
    if which=='q' or z==1:
        P=cv2.imread(f'pf/q{n:03d}.jpg')
        if z==1 and which=='h': S=2*round(R0*1.95); P=cv2.resize(P,(S,S),interpolation=cv2.INTER_AREA)
    else: P=cv2.imread(f'pf/h{n:03d}.jpg')
    if z==1:
        S=P.shape[0]; x0,y0=round(CX-S/2),round(CY-S/2); r=R0
    else: x0=y0=0; r=R0*z
    ph,pw=P.shape[:2]
    if z>1 or AC is None: A=alpha(x0,y0,pw,ph,r,CX if z>1 else x0+pw/2,CY if z>1 else y0+ph/2); AC=(A if z==1 else None)
    else: A=AC
    a0,b0=max(0,x0),max(0,y0); a1,b1=min(W,x0+pw),min(H,y0+ph); sl=(slice(b0-y0,b1-y0),slice(a0-x0,a1-x0)); ro=o[b0:b1,a0:a1]; Ai=((1-A[sl])*255).astype(np.uint8)
    o[b0:b1,a0:a1]=cv2.add(cv2.multiply(ro,cv2.merge([Ai]*3),scale=1/255),P[sl])
    hs=[hero(1,j),hero(0,j)]
    for w,(hx,hy,s_,rot,fade,u) in zip((1,0),hs):
        f=V[w].get(n)
        if fade<=0: continue
        c,s2=np.cos(rot)*s_,np.sin(rot)*s_; ox,oy=(270 if w else 260)-640,24-320
        M=np.float32([[c,-s2,hx+c*ox-s2*oy],[s2,c,hy+s2*ox+c*oy]])
        # Ausschnitt
        cr=M@np.float32([[0,700,0,700],[0,0,712,712],[1,1,1,1]]); X0,Y0=np.floor(cr.min(1)).astype(int)-2; X1,Y1=np.ceil(cr.max(1)).astype(int)+2; X0,Y0=max(0,X0),max(0,Y0); X1,Y1=min(W,X1),min(H,Y1)
        if X1<=X0 or Y1<=Y0: continue
        M[0,2]-=X0; M[1,2]-=Y0; fl=cv2.INTER_AREA if s_>.7 else cv2.INTER_AREA
        src=f
        if s_<.5: g=cv2.GaussianBlur(f,(0,0),.42/s_); src=g
        L=cv2.warpAffine(src[:712],M,(X1-X0,Y1-Y0),flags=cv2.INTER_LINEAR if s_<.8 else cv2.INTER_CUBIC); Aa=cv2.warpAffine(src[712:],M,(X1-X0,Y1-Y0),flags=cv2.INTER_LINEAR)
        L=cv2.min(cv2.convertScaleAbs(L,alpha=1.06),Aa)
        if fade<1: L=cv2.convertScaleAbs(L,alpha=fade); Aa=cv2.convertScaleAbs(Aa,alpha=fade)
        o[Y0:Y1,X0:X1]=cv2.add(cv2.multiply(o[Y0:Y1,X0:X1],255-Aa,scale=1/255),L)
    a=sm((j-B0+5)/6)*(1-sm((j-130)/7))
    if a>0:
        hx,hy,s_=hs[1][:3]; p=pen(j); x=hx+(260-640+p[0])*s_; y=hy+(24-320+p[1])*s_; e=min(.93,.02+1.33*b); t=.22; lay=np.zeros_like(o); pts=[]
        for i in (-1,0,1):
            py=.12+i*.34; ex=min(e,np.sqrt(1-py*py)*.97); X=CX+(ex*np.cos(t)-py*np.sin(t))*R0; Y=CY-(ex*np.sin(t)+py*np.cos(t))*R0
            c=bez((x,y),((x+X)/2,min(y,Y)-(46+16*i)*k-np.sin(j*.5+i*2)*7*k),(X,Y)); ci=np.int32(c*16); f=a*(1 if i==0 else .55)
            for wd,col,q in ((7,(255,120,70),.18),(2.8,(255,196,120),.5),(1.2,(255,250,235),.85)): t2=np.zeros_like(o); cv2.polylines(t2,[ci],False,tuple(v*q*f for v in col[::-1]),max(1,round(wd*k)),cv2.LINE_AA,4); lay=cv2.add(lay,t2)
            pts.append((X,Y))
            if n%2==0 and rng.random()<.62*2: sparks.append([X,Y,(rng.random()-.5)*150*k,(rng.random()-.7)*150*k,0,.5+rng.random()*.5,(255,214,150) if rng.random()<.5 else (150,235,255)])
        o=cv2.add(o,lay); o=cv2.add(o,cv2.convertScaleAbs(cv2.GaussianBlur(cv2.resize(lay,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),4*k).repeat(4,0).repeat(4,1)[:H,:W] if W%4==0 and H%4==0 else lay*0,alpha=1.1))
        for X,Y in pts: add(o,X,Y,26*k,(120,225,255),.55*a)
        add(o,x,y,(34+5*np.sin(j))*k,(255,130,80),.9*a)
    for q in sparks[:]:
        q[4]+=1/60
        if q[4]>q[5]: sparks.remove(q); continue
        q[0]+=q[2]/60; q[1]+=q[3]/60; q[3]+=1; f=q[4]/q[5]; add(o,q[0],q[1],7*k*(1.3-f),q[6],1-f)
    for h in hs:
        if h[5]>.8 and j<J0+72: add(o,h[0],h[1],60*k,(191,242,255),np.sin(np.pi*min(1,(h[5]-.8)/.2*.5+max(0,j-J0-59)/26))*.8)
    if b>=1 and j<B1+26:
        f=(j-B1)/26; ov=np.zeros_like(o); cv2.circle(ov,(round(CX*16),round(CY*16)),round(R0*(1+sm(f)*.75)*16),(255,235,160),max(1,round((5*(1-f)+1)*k)),cv2.LINE_AA,4); o=cv2.addWeighted(o,1,ov,(1-f)**2*.8,0)
    fl=sm((j-(JN-13))/11)
    if fl>0: o=cv2.addWeighted(o,1-fl,np.full_like(o,(255,238,214)),fl,0)
    if test: cv2.imwrite(f'cp_{which}{n}.jpg',o)
    else: ff.stdin.write(o[...,::-1].tobytes())
if not test: ff.stdin.close(); ff.wait()
