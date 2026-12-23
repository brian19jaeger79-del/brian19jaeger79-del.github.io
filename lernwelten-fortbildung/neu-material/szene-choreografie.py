from scene import *
sky=cv2.imread('/home/claude/brian19jaeger79-del.github.io/galaxie-v2/assets/galaxie-himmel.webp'); k=720/sky.shape[0]; sky=cv2.resize(sky,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).astype(np.float32); x=(sky.shape[1]-1280)//2; sky=(sky[:720,x:x+1280]*.85).clip(0,255)
AL=cv2.imread('pf/alpha.png',-1)[...,3].astype(np.float32)/255
TA,TH,TT,TF=104,24,100,80; N=TA+TH+TT+TF; J0=N-TF
PX,PY=640,348
def pm(k,i,flip=False):
    f,a=matte(k,i); o=np.dstack([f*a[...,None],a*255]); return o[:,::-1].copy() if flip else o
A0=pm('m2',88); B0=pm('m1',6,True)
gA,gB=[cv2.cvtColor((q[...,:3]+60*(1-q[...,3:]/255)).clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY) for q in(A0,B0)]
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); fAB=dis.calc(gA,gB,None); fBA=dis.calc(gB,gA,None)
yy,xx=np.mgrid[:A0.shape[0],:A0.shape[1]].astype(np.float32)
def morph(t):
    a=cv2.remap(A0,xx+t*fBA[...,0],yy+t*fBA[...,1],cv2.INTER_LINEAR); b=cv2.remap(B0,xx+(1-t)*fAB[...,0],yy+(1-t)*fAB[...,1],cv2.INTER_LINEAR); s=t*t*(3-2*t); return a*(1-s)+b*s
def layer(w,j):
    if j<TA: return pm('w1' if w else 'm3',j*191/TA)
    if j<TA+TH: return pm('w2' if w else 'm2',(j-TA)*.35)
    j-=TA+TH
    if w: return pm('w2',8.4+j/TT*182.6) if j<TT else pm('w3',1+(j-TT)*1.7)
    if j<68: return pm('m2',8.4+j/68*79.6)
    if j<77: return morph((j-67)/10)
    if j<TT: return pm('m1',6+(j-77)*.6,True)
    j-=TT; return pm('m1',20+j*3 if j<7 else 41+(j-7)*1.5,True)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
if __name__=='__main__':
    ff=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 24 -i - -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart'.split()+[O+'Vorschau ganze Szene.mp4'],stdin=subprocess.PIPE); S=[]
    for j in range(N):
        u=np.clip((j-J0-9)/50,0,1); z=1+2.6*sm((j-J0-44)/36)**1.5
        zs=1+(z-1)*.12; o=cv2.warpAffine(sky,np.float32([[zs,0,PX*(1-zs)],[0,zs,PY*(1-zs)]]),(1280,720)) if z>1 else sky.copy()
        if j>=262: P=cv2.imread(f'pf/h{j}.jpg').astype(np.float32); al=AL; sc=z/3; P=np.dstack([P,al*255])
        else: P=cv2.imread(f'pf/{j}.png',-1).astype(np.float32); al=P[...,3]/255; P[...,:3]*=al[...,None]; sc=z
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
        if j>=188 and (j-188)%6==0: S.append(cv2.resize(o,(480,270)))
    ff.stdin.close();ff.wait()
    while len(S)%4:S.append(S[-1]*0)
    cv2.imwrite('v.jpg',np.vstack([np.hstack(S[i:i+4]) for i in range(0,len(S),4)])); print(N,N/24)
