# Fortsetzung der Landschaft nach oben (w-<welt>-oben.webp): Himmel weich weitergefuehrt,
# bei Baumwelten waechst das Blaetterdach aus echten Bildstuecken weiter und verliert sich im Dunst.
import cv2,numpy as np,os,sys
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../academy/design/art/shop/')
W,H=1728,576; SEAM=69; UP=432
hx=lambda s:np.array([int(s[i:i+2],16) for i in(5,3,1)],np.float32)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# Laubstuecke x0,y0,x1,y1 ; Dunstfarbe ; Schluessel
TREE={
'dschungel':dict(p=[(0,0,200,120),(170,0,420,95),(330,0,570,90),(955,0,1200,130),(1060,0,1330,95),(1480,0,1728,95)],haze='#9db68c',mid=.05,key='luma',n=150,s=(.75,1.35)),
'herbst':dict(p=[(0,0,230,130),(150,0,390,120),(1450,0,1728,120),(1500,20,1728,170),(1330,0,1520,75)],haze='#f0c193',key='sat',n=150,s=(.7,1.25)),
'kirsch':dict(p=[(0,0,260,140),(180,30,520,150),(1330,0,1600,120),(1480,0,1728,140)],haze='#f3d0cb',key='pink',n=130,s=(.7,1.2)),
}
def matte(p,key):
    f=p.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]; L=.114*b+.587*g+.299*r
    if key=='luma': a=1-ss(118,158,L)
    elif key=='sat': a=np.maximum(ss(55,105,r-b),1-ss(85,125,L))
    else: a=np.maximum(ss(28,55,r-g),1-ss(120,165,L))
    h,w=a.shape; y,x=np.mgrid[0:h,0:w]; e=np.sqrt(((x-w/2)/(w/2))**2+((y-h/2)/(h/2))**2)
    nz=cv2.GaussianBlur(np.random.default_rng(h*w).random((h,w)).astype(np.float32),(0,0),5); nz=(nz-nz.mean())/nz.std()
    return cv2.GaussianBlur(a.astype(np.float32),(0,0),.7)*(1-ss(.70,.82,e+nz*.13)).astype(np.float32)*(1-ss(.9,1.,e)).astype(np.float32)
def c0(im,key):
    f=im[:26].astype(np.float32); L=.114*f[...,0]+.587*f[...,1]+.299*f[...,2]
    if key=='luma': c=1-ss(118,158,L)
    elif key=='sat': c=np.maximum(ss(55,105,f[...,2]-f[...,0]),1-ss(85,125,L))
    else: c=np.maximum(ss(28,55,f[...,2]-f[...,1])*(1-ss(195,225,L)),1-ss(120,165,L))
    return cv2.GaussianBlur(c.mean(0)[None].astype(np.float32),(0,0),22)[0]
def make(k):
    im=cv2.resize(cv2.imread(A+f'w-{k}-land.webp'),(W,H),interpolation=cv2.INTER_AREA)
    N=UP+SEAM; d=np.arange(UP); up=im[np.minimum((d*.55).astype(int),H-1)]
    full=np.vstack([up[::-1],im[:SEAM]]).astype(np.uint8); dist=np.concatenate([d[::-1],np.zeros(SEAM)])
    small=cv2.resize(full,(W//4,N//4),interpolation=cv2.INTER_AREA)
    lv=[full]+[cv2.resize(cv2.GaussianBlur(small,(0,0),sigmaX=s*2.2/4,sigmaY=s/4,borderType=cv2.BORDER_REFLECT),(W,N),interpolation=cv2.INTER_CUBIC) if s>6 else cv2.GaussianBlur(full,(0,0),s) for s in(3,9,24,55,90)]
    pos=np.interp(dist,[0,8,26,60,120,240],range(6)); out=np.empty((N,W,3),np.float32)
    for y in range(N):
        i=min(int(pos[y]),4); a=pos[y]-i; out[y]=lv[i][y]*(1-a)+lv[i+1][y]*a
    T=TREE.get(k)
    if k in('strand','neonstadt'):   # nur Himmelspixel weiterfuehren, sonst haengt ein Schleier ueber Palme bzw. Balkon
        f=im[:80].astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]
        w=((ss(8,30,b-g)*ss(90,140,b)) if k=='strand' else ss(150,175,b)*ss(0,14,b-g)+1e-4).astype(np.float32)[...,None]+1e-4
        col=(cv2.GaussianBlur((f*w).sum(0)[None],(0,0),120)/cv2.GaussianBlur(w.sum(0)[None],(0,0),120).reshape(1,W,1))[0]
        v=ss(0,26,dist)[:,None,None]; out=out*(1-v)+col[None]*v
    if T:
        rng=np.random.default_rng(7); hz=hx(T['haze'])
        P=[(im[y0:y1,x0:x1],matte(im[y0:y1,x0:x1],T['key'])) for x0,y0,x1,y1 in T['p']]
        # Grund nur aus Himmelspixeln (sonst dunkle Schleier neben dem Laub)
        f=im[:90].astype(np.float32); L=.114*f[...,0]+.587*f[...,1]+.299*f[...,2]
        w=ss(150,185,L)*(1-ss(70,110,f[...,2]-f[...,0]) if T['key']!='pink' else 1-ss(25,45,f[...,2]-f[...,1]))+1e-4; w=w.astype(np.float32)[...,None]
        col=(cv2.GaussianBlur((f*w).sum(0)[None],(0,0),110)/cv2.GaussianBlur(w.sum(0)[None],(0,0),110).reshape(1,W,1))[0]
        v=ss(4,60,dist)[:,None,None]; out=out*(1-v)+col[None]*v
        near=ss(.3,.7,c0(im,T['key']))[None,:,None]; v2=(dist>0)[:,None,None]*near; out=out*(1-v2)+col[None]*v2
        up_h=ss(0,UP*.9,dist)[:,None,None]; out=out*(1-up_h*.8)+hz*up_h*.8
        cov=matte(im,T['key']); a0=im[:26]; f=a0.astype(np.float32); L=.114*f[...,0]+.587*f[...,1]+.299*f[...,2]
        if T['key']=='luma': c=1-ss(118,158,L)
        elif T['key']=='sat': c=np.maximum(ss(55,105,f[...,2]-f[...,0]),1-ss(85,125,L))
        else: c=np.maximum(ss(28,55,f[...,2]-f[...,1])*(1-ss(195,225,L)),1-ss(120,165,L))
        c=cv2.GaussianBlur(c.mean(0)[None].astype(np.float32),(0,0),22)[0]; c=ss(.35,.75,c)
        st=[]
        while len(st)<T['n']:
            h=rng.random()**1.25*UP*.93; x=rng.random()*W; side=abs(x/W-.5)*2
            reach=UP*c[int(x)]*(.17+.88*ss(.42,1.,side))*rng.uniform(.72,1.12)   # nur ueber Baeumen, aussen hoeher, Mitte offen
            if c[int(x)]>.5 and side>T.get('mid',.36) and h<reach: st.append((h,x))
        for h,x in sorted(st,reverse=True):
            q,a=P[rng.integers(len(P))]; s=rng.uniform(*T['s'])*(1-.25*h/UP); ang=rng.uniform(-28,28); fl=rng.random()<.5
            if fl:q=q[:,::-1];a=a[:,::-1]
            hh,ww=a.shape; R=int(np.hypot(hh,ww)*s)+2; M=cv2.getRotationMatrix2D((ww/2,hh/2),ang,s); M[:,2]+=R/2-np.array([ww/2,hh/2])
            q2=cv2.warpAffine(q,M,(R,R),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE).astype(np.float32); a2=cv2.warpAffine(a.copy(),M,(R,R))
            far=ss(0,UP*.95,h); q2=q2*(1-far*.72)+hz*far*.72; b=.4+far*4.5; q2=cv2.GaussianBlur(q2,(0,0),b);a2=cv2.GaussianBlur(a2,(0,0),b)
            cy=UP-h-0; x0=int(x-R/2);y0=int(cy-R/2); X0,Y0,X1,Y1=max(x0,0),max(y0,0),min(x0+R,W),min(y0+R,N)
            if X1<=X0 or Y1<=Y0:continue
            a3=a2[Y0-y0:Y1-y0,X0-x0:X1-x0,None]; q3=q2[Y0-y0:Y1-y0,X0-x0:X1-x0]
            # unterhalb der Naht nichts uebermalen, nur ganz weich hinein
            a3=a3*(1-ss(UP-6,UP+46,np.arange(Y0,Y1)))[:,None,None]
            out[Y0:Y1,X0:X1]=out[Y0:Y1,X0:X1]*(1-a3)+q3*a3
    out=np.clip(out,0,255).astype(np.uint8); o=cv2.resize(out,(1440,int(N*1440/W)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(A+f'w-{k}-oben.webp',o,[cv2.IMWRITE_WEBP_QUALITY,74]); print(k,o.shape,os.path.getsize(A+f'w-{k}-oben.webp')//1024,'KB'); return out,im
for k in sys.argv[1].split(','):
    out,im=make(k)
