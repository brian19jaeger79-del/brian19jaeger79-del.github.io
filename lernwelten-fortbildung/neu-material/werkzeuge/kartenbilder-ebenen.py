import cv2,numpy as np
from PIL import Image
U='/mnt/user-data/uploads/'; W,H=2576,1449; BW=1280; BH=round(BW*H/W)
L=lambda n:np.array(Image.open(U+n+'-image.jpg').convert('RGB')).astype(np.float32)
def sv(a,n,q=84,size=None):
    i=Image.fromarray(a.clip(0,255).astype(np.uint8)); 
    if size: i=i.resize(size,Image.LANCZOS)
    i.save('an/'+n,quality=q,method=6)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
yy,xx=np.mgrid[:H,:W].astype(np.float32)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def fill(im,m,scales=(160,80,40,20,10,5,2.5)):   # glatte Füllung aus der Umgebung
    out=im.copy(); w=(m<.02).astype(np.float32)
    s=8; a=cv2.resize(im*w[...,None],None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA); b=cv2.resize(w,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA)
    r=None
    for k in scales:
        A=G(a,k/s*2); B=G(b,k/s*2)[...,None]; e=A/np.maximum(B,1e-6); c=np.clip(B/.06,0,1); r=e if r is None else r*(1-c)+e*c
    f=cv2.resize(r,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC); return f
# ---------- Galaxie ----------
g=L('28dc9b7b'); C=np.float32([1282,465]); TH=np.deg2rad(-24); RA,RB=650,372
def disc(x,y):
    dx,dy=x-C[0],y-C[1]; return (dx*np.cos(TH)+dy*np.sin(TH))/RA,(-dx*np.sin(TH)+dy*np.cos(TH))/RB
u,v=disc(xx,yy); rho=np.hypot(u,v)
fg=np.zeros((H,W),np.uint8); P=lambda l:np.int32([(x+600,y+60) for x,y in l])
cv2.fillPoly(fg,[P([(220,717),(400,682),(620,643),(800,660),(890,672),(940,613),(1190,557),(1400,760),(1700,1000),(1700,1400),(200,1400)])],255); fgs=G(fg.astype(np.float32)/255,2.5)
near=sm((cv2.distanceTransform(255-fg,cv2.DIST_L2,5))/46)       # Galaxie läuft über dem Karton weich aus
hole=sm((1.10-rho)/.10)*(1-fgs)
m=np.maximum((rho<1.12).astype(np.float32),0); m=np.maximum(m,fgs)
bgf=fill(g,m); bgf=G(bgf,14)
stars=[(415,612,60),(920,570,58),(973,230,34),(1195,379,40)]           # große Sterne bleiben stehen
S=np.zeros((H,W),np.float32)
for x,y,r in stars: S=np.maximum(S,np.exp(-(((xx-x-600)**2+(yy-y-60)**2)/(2*(r/2.3)**2))))
base=g*(1-hole[...,None])+bgf*hole[...,None]
gi=cv2.inpaint(g.clip(0,255).astype(np.uint8),(S>.12).astype(np.uint8),9,cv2.INPAINT_TELEA).astype(np.float32)
base+= (g-gi).clip(0,255)*(sm(S*3)*hole)[...,None]
# Karton-Bereich unter der Scheibe für die Textur auffüllen (gespiegelt um die Mitte, damit die Scheibe rundum voll ist)
N=1000; t=(np.arange(N)+.5)/N*2-1; uu,vv=np.meshgrid(t,t); R=np.hypot(uu,vv)*1.0
def samp(im,a,b):
    X=C[0]+a*RA*np.cos(TH)-b*RB*np.sin(TH); Y=C[1]+a*RA*np.sin(TH)+b*RB*np.cos(TH); return cv2.remap(im,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
ex=(gi-bgf-4).clip(0,255)
T=samp(ex,uu,vv); F=samp(np.maximum((cv2.dilate(fg,np.ones((45,45)))>0).astype(np.float32),(S>.1).astype(np.float32)),uu,vv); F=np.clip(G(cv2.dilate(F,np.ones((15,15))),13)*1.5,0,1)[...,None]; T2=T[::-1,::-1]; T=T*(1-F)+T2*F
# Kern rund machen, damit er beim Drehen nicht eiert
pol=cv2.warpPolar(T,(N//2,720),(N/2,N/2),N/2,cv2.INTER_LINEAR); mean=pol.mean(0,keepdims=True); 
sym=np.dstack([np.interp(R*N/2,np.arange(N//2),mean[0,:,c]) for c in range(3)]).astype(np.float32)
k=sm((.30-R)/.24)[...,None]; T=T*(1-k)+(sym*.9)*k
T*=sm((1-R)/.16)[...,None]
a=np.clip(T.max(-1)/235,0,1)**.75; col=T/np.maximum(a,.004)[...,None]
rgba=np.dstack([col.clip(0,255),a*255]).astype(np.uint8); Image.fromarray(rgba).resize((840,840),Image.LANCZOS).save('an/galaxie-scheibe.webp',quality=80,method=6)
sv(base,'galaxie-grund.webp',84,(BW,BH))
fgc=np.dstack([g,np.clip(1-near,0,1)*255]); fgc[...,3]=np.where(fg>0,255,(1-near)*0+fgs*255)
# Vordergrund (Karton/Deckel) nur als Ausschnitt; innen im Karton halbdurchlässig weich
cut=fgc[560:1000,780:2280].clip(0,255).astype(np.uint8); Image.fromarray(cut).resize((round(1500*BW/W),round(440*BW/W)),Image.LANCZOS).save('an/galaxie-vorn.webp',quality=86,method=6)
print('galaxie vorn %: left',780/W*100,'top',560/H*100,'w',1500/W*100,'| scheibe',C/[W,H]*100,'w',2*RA/W*100,'ratio',RB/RA)
# ---------- Kompass ----------
c=L('f3b67ab9'); Z=lambda l:np.int32(np.round(np.float32([(1080+x/4,540+y/4) for x,y in l])*16))
def poly(l):
    M=np.zeros((H,W),np.uint8); cv2.fillPoly(M,[Z(l)],255,cv2.LINE_AA,4); return M.astype(np.float32)/255
needle=poly([(1505,93),(1524,106),(1330,303),(1200,424),(1040,592),(1006,612),(1004,668),(960,733),(900,762),(805,772),(640,884),(400,1044),(240,1160),(130,1219),(112,1222),(122,1200),(150,1178),(280,1056),(430,916),(560,786),(666,676),(660,626),(712,578),(760,560),(905,494),(1180,328),(1400,163)])
hub=poly([(718,545),(733,508),(778,488),(830,482),(890,489),(927,511),(942,545),(944,722),(925,746),(880,760),(830,765),(780,754),(735,733),(720,700)])
full=np.maximum(needle,hub); inp=cv2.inpaint(c.astype(np.uint8),(cv2.dilate(full,np.ones((7,7)))>.02).astype(np.uint8),7,cv2.INPAINT_NS).astype(np.float32)
rng=np.random.default_rng(1); inp+=G(rng.normal(0,1,(H,W)).astype(np.float32),1)[...,None]*8
mm=G(cv2.dilate(full,np.ones((5,5))),1.2)[...,None]; base=c*(1-mm)+inp*mm; sv(base,'kompass-grund.webp',84,(BW,BH))
nf=c.copy(); hm=cv2.dilate(hub,np.ones((5,5))); nf=nf*(1-hm[...,None])+np.float32([214,190,130])*hm[...,None]
PV=(1288,701.5); K=.655; NS=880; sc=NS/ (2*280)           # Nadel entzerrt (Kreisebene), Drehpunkt = Mitte
q=(np.arange(NS)+.5)/sc-280; qx,qy=np.meshgrid(q,q); X=(PV[0]+qx).astype(np.float32); Y=(PV[1]+qy*K).astype(np.float32)
A=cv2.remap(needle,X,Y,cv2.INTER_CUBIC).clip(0,1); Cc=cv2.remap(nf,X,Y,cv2.INTER_CUBIC); 
o=np.dstack([Cc.clip(0,255),A*255]).astype(np.uint8); Image.fromarray(o).resize((560,560),Image.LANCZOS).save('an/kompass-nadel.webp',quality=88,method=6)
hb=np.dstack([c,hub*255])[650:740,1250:1330].clip(0,255).astype(np.uint8); Image.fromarray(hb).save('an/kompass-knopf.webp',quality=90,method=6)
print('nadel',PV[0]/W*100,PV[1]/H*100,'w',560/W*100,'knopf',1250/W*100,650/H*100,80/W*100)
# ---------- Planet ----------
d=L('e307ff1b'); PC=(1288,483); PR=251; tz=np.deg2rad(-20); inc=np.deg2rad(14.5)
TW,THh=1270,512; lonr=np.deg2rad(62); lo=(np.arange(TW)+.5)/TW*2*lonr-lonr; la=np.pi/2-(np.arange(THh)+.5)/THh*np.pi; lo,la=np.meshgrid(lo,la)
def proj(lo,la):
    x=np.cos(la)*np.sin(lo); y=np.sin(la); z=np.cos(la)*np.cos(lo)
    y2=y*np.cos(inc)-z*np.sin(inc)*-1*-1; z2=y*np.sin(inc)+z*np.cos(inc)
    X=x*np.cos(tz)+y2*np.sin(tz)*1; Yup=-x*np.sin(tz)+y2*np.cos(tz); return X,-Yup,z2
# Bildkoordinaten: Achse um 20 Grad gegen den Uhrzeigersinn gekippt
X,Y,Zz=proj(lo,la); px=(PC[0]+X*PR*.985).astype(np.float32); py=(PC[1]+Y*PR*.985).astype(np.float32)
# Ring + Leuchtlinien
RC=(1289,498); ax,bx=560,136; tr=np.deg2rad(-18.6); dx,dy=xx-RC[0],yy-RC[1]; ru=(dx*np.cos(tr)+dy*np.sin(tr))/ax; rv=(-dx*np.sin(tr)+dy*np.cos(tr))/bx; rr=np.hypot(ru,rv)
print('ring check')
ring=((rr>.57)&(rr<1.09)&(rv>0)).astype(np.float32)
line=np.zeros((H,W),np.uint8); cv2.polylines(line,[np.int32([(x+720,y+200) for x,y in [(300,338),(400,372),(500,398),(600,418),(700,425),(800,424),(860,418)]])],False,255,9); cv2.polylines(line,[np.int32([(x+720,y+200) for x,y in [(300,345),(380,377),(470,408),(560,432),(650,450),(740,463),(840,467)]])],False,255,11)
extra=np.zeros((H,W),np.uint8); cv2.polylines(extra,[np.int32([(x+720,y+200) for x,y in [(430,545),(560,490),(690,405)]])],False,255,9)
cv2.polylines(extra,[np.int32([(x+720,y+200) for x,y in [(312,205),(332,240),(360,268),(430,320)]])],False,255,13)
for x,y in [(574,491),(584,478),(659,431)]: cv2.circle(extra,(x+720,y+200),11,255,-1)
cover=np.maximum(ring,(line>0).astype(np.float32)); cs=G(cover,2.2)
np.save('cover.npy',cs)
tex=cv2.remap(d,px,py,cv2.INTER_CUBIC); cm=cv2.remap(np.maximum(cv2.dilate(cover,np.ones((9,9))),(extra>0).astype(np.float32)),px,py,cv2.INTER_LINEAR)>.05; vis=Zz>.16
bad=(cm|~vis).astype(np.uint8)
# auffüllen: entlang der Breite interpolieren
w=(1-bad).astype(np.float32); f=None
for sg in (120,60,30,14,7,3.5):
    aa=cv2.GaussianBlur(tex*w[...,None],(0,0),sigmaX=sg*2.2,sigmaY=sg*.8); bb=cv2.GaussianBlur(w,(0,0),sigmaX=sg*2.2,sigmaY=sg*.8)[...,None]; e=aa/np.maximum(bb,1e-6); cc=np.clip(bb/.12,0,1); f=e if f is None else f*(1-cc)+e*cc
det=tex-cv2.GaussianBlur(tex,(0,0),9); src=np.roll(det[120:260],300,1); dd=np.zeros_like(tex)
for y0 in range(0,THh,140): dd[y0:y0+140]=src[:min(140,THh-y0)]
bs=G(bad.astype(np.float32),3)[...,None]; tf=tex*(1-bs)+(f+dd*.5)*bs
mir=np.concatenate([tf[:,::-1],tf,tf[:,::-1]],1); lowr=cv2.GaussianBlur(mir,(0,0),sigmaX=150,sigmaY=10)[:,TW:2*TW]
mean=lowr.mean(1,keepdims=True); flat=(tf*(mean+6)/(lowr+6)).clip(0,255)
ys,xs=np.mgrid[:512,:512]; nx=(xs+.5)/256-1; ny=(ys+.5)/256-1; r2=nx**2+ny**2; nz=np.sqrt(np.clip(1-r2,0,1))
# Umkehrung von proj
Xi=nx; Yu=-ny; x=Xi*np.cos(tz)-Yu*np.sin(tz); y2=Xi*np.sin(tz)+Yu*np.cos(tz); yb=y2*np.cos(inc)+nz*np.sin(inc); zb=-y2*np.sin(inc)+nz*np.cos(inc)
def fwd_test():
    X,Y,Z_=proj(np.arctan2(x,zb),np.arcsin(yb.clip(-1,1))); return np.nanmax(np.abs(X-nx)[r2<.9]),np.nanmax(np.abs(Y-ny)[r2<.9])
print('proj err',fwd_test())
lon=np.arctan2(x,zb); lat=np.arcsin(yb.clip(-1,1)); uu_=((lon+lonr)/(2*lonr)*TW-.5).clip(0,TW-1).astype(np.float32); vv_=((np.pi/2-lat)/np.pi*THh-.5).astype(np.float32)
FL=cv2.remap(flat.astype(np.float32),uu_,vv_,cv2.INTER_LINEAR); OR=cv2.remap(d,(PC[0]+nx*PR).astype(np.float32),(PC[1]+ny*PR).astype(np.float32),cv2.INTER_LINEAR); CV=cv2.remap(cs,(PC[0]+nx*PR).astype(np.float32),(PC[1]+ny*PR).astype(np.float32),cv2.INTER_LINEAR)
cvm=(CV<.02)&(r2<.98); wq=cvm.astype(np.float32); f=None
for sg in (60,30,16,9):
    e=G(OR*wq[...,None],sg)/np.maximum(G(FL*wq[...,None],sg),1); cc=np.clip(G(wq,sg)/.15,0,1)[...,None]; f=e if f is None else f*(1-cc)+e*cc
sh=(f/2*255).clip(0,255); sheet=np.zeros((1024,1024,3),np.float32); ov=TW-1024; wf=sm(np.arange(ov)/ov)[None,:,None]; fo=flat[:,:1024].copy(); fo[:,:ov]=flat[:,:ov]*wf+flat[:,1024:]*(1-wf); sheet[:512]=fo; sheet[512:,:512]=sh; al=(1-CV)*sm((1-np.sqrt(r2))/.035); sheet[512:,512:]=(al*255)[...,None]
sv(sheet,'planet-ebenen.webp',88)
pv=OR*(1-al[...,None])+FL*(f)*al[...,None]; Image.fromarray(np.hstack([OR,pv,FL,np.dstack([al*255]*3)]).clip(0,255).astype(np.uint8)).save('pl.jpg',quality=90)
Image.fromarray(flat.clip(0,255).astype(np.uint8)).save('flat.jpg'); sv(d,'demo.webp',84,(BW,BH))
print('planet',(PC[0]-PR)/W*100,(PC[1]-PR)/H*100,2*PR/W*100)
