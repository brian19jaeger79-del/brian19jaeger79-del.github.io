from scene import *
sky=cv2.imread('/home/claude/brian19jaeger79-del.github.io/galaxie-v2/assets/galaxie-himmel.webp'); k=720/sky.shape[0]; sky=cv2.resize(sky,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).astype(np.float32); x=(sky.shape[1]-1280)//2; sky=(sky[:720,x:x+1280]*.85).clip(0,255)
AL=cv2.imread('pf/alpha.png',-1)[...,3].astype(np.float32)/255
TA,TT,TF=112,100,80; N=TA+TT+TF; J0=N-TF; OFF=16
PX,PY=640,348
def pm(k,i,flip=False):
    f,a=matte(k,i); o=np.dstack([f*a[...,None],a*255]); return o[:,::-1].copy() if flip else o
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); _m={}
yy,xx=np.mgrid[:736,:1280].astype(np.float32)
def morph(A,B,t):
    if (A,B) not in _m:
        a,b=pm(*A),pm(*B); ga,gb=[cv2.cvtColor((q[...,:3]+60*(1-q[...,3:]/255)).clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY) for q in(a,b)]
        _m[A,B]=(a,b,cv2.GaussianBlur(dis.calc(ga,gb,None),(0,0),3),cv2.GaussianBlur(dis.calc(gb,ga,None),(0,0),3))
    a,b,fAB,fBA=_m[A,B]
    x=cv2.remap(a,xx+t*fBA[...,0],yy+t*fBA[...,1],cv2.INTER_LINEAR); y=cv2.remap(b,xx+(1-t)*fAB[...,0],yy+(1-t)*fAB[...,1],cv2.INTER_LINEAR); q=t*t*(3-2*t); return x*(1-q)+y*q
def ramp(j,r0,r1,n): return r0*j+(r1-r0)*min(j,n)**2/(2*n)+(r1-r0)*max(0,j-n)   # Tempo r0 -> r1 innerhalb n Bilder
MJ=8
def layer(w,j):
    a,t=('w1','w2') if w else ('m3','m2')
    if j<TA: return pm(a,ramp(j,2.41,1.0,TA))
    j-=TA
    if j<MJ: return morph((a,191),(t,MJ),(j+.5)/MJ)
    if w:
        if j<TT: return pm('w2',min(191,MJ+ramp(j-MJ,1.0,2.145,25)))
        j-=TT; return morph(('w2',191),('w3',9),(j+.5)/6) if j<6 else pm('w3',9+(j-6)*1.7)
    if j<86: return pm('m2',MJ+(j-MJ)*1.0)
    if j<93: return morph(('m2',86),('m1',22,True),(j-85.5)/7)
    j-=93; return pm('m1',22+j*1.7 if j<11 else 40.7+(j-11)*1.5,True)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
if __name__=='__main__':
    ff=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 24 -i - -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart'.split()+[O+'Vorschau ganze Szene.mp4'],stdin=subprocess.PIPE); S=[]
    for j in range(N):
        u=np.clip((j-J0-9)/50,0,1); z=1+2.6*sm((j-J0-44)/36)**1.5
        zs=1+(z-1)*.12; o=cv2.warpAffine(sky,np.float32([[zs,0,PX*(1-zs)],[0,zs,PY*(1-zs)]]),(1280,720)) if z>1 else sky.copy()
        if j+OFF>=262 and j>J0: P=cv2.imread(f'pf/h{j+OFF}.jpg').astype(np.float32); al=AL; sc=z/3; P=np.dstack([P,al*255])
        else: P=cv2.imread(f'pg/{j}.png',-1).astype(np.float32); al=P[...,3]/255; P[...,:3]*=al[...,None]; sc=z
        h=P.shape[0]; M=np.float32([[sc,0,PX-h/2*sc],[0,sc,PY-(h/2-.035*h)*sc]]); Q=cv2.warpAffine(P,M,(1280,720),flags=cv2.INTER_AREA); o=o*(1-Q[...,3:]/255)+Q[...,:3]
        for w in (0,1):
            L=layer(w,j); base=(.40/.48 if w else .40/.42)*.98; e=1-(1-np.clip(j/58,0,1))**3; sg=-1 if w else 1
            cx=640+sg*380+sg*620*(1-e); cy=(318 if w else 335)+(1-e)*170+np.sin(j/24*1.6+w*1.3)*7*e*(1-u); s=base*(.35+.65*e); rot=0; fade=1
            if j>J0:
                v=u**1.35; cx+=(PX+sg*14-cx)*v; cy+=(PY-cy)*v+(58 if w else -34)*np.sin(np.pi*v); s*=(1-v)**1.05*.95+.05
                rot=(-34 if w else 6)*sm((j-J0-6)/22); fade=1-sm((u-.94)/.06)
                cx=PX+(cx-PX)*z; cy=PY+(cy-PY)*z; s*=z**.35
            if fade<=0: continue
            M=cv2.getRotationMatrix2D((640,320),rot,s); M[0,2]+=cx-640; M[1,2]+=cy-320
            Q=cv2.warpAffine(L,M,(1280,720),flags=cv2.INTER_AREA)*fade; o=o*(1-Q[...,3:]/255)+Q[...,:3]
            if u>.8: 
                g=np.exp(-((np.arange(1280)-cx)**2)/900)[None]*np.exp(-((np.arange(720)-cy)**2)/900)[:,None]; o+=(g*np.sin(np.pi*min(1,(u-.8)/.2))*170)[...,None]*np.array([1,.95,.75])
        fl=sm((j-(N-11))/10); o=o*(1-fl)+np.array([255,238,214])*fl
        o=o.clip(0,255).astype(np.uint8); ff.stdin.write(o[...,::-1].tobytes())
        if j>=100 and (j-100)%8==0: S.append(cv2.resize(o,(480,270)))
    ff.stdin.close();ff.wait()
    while len(S)%4:S.append(S[-1]*0)
    cv2.imwrite('v.jpg',np.vstack([np.hstack(S[i:i+4]) for i in range(0,len(S),4)])); print(N,N/24)
