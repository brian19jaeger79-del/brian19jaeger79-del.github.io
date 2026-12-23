# Fortsetzung des Himmels nach unten (w-<welt>-unten.webp): unterste 16 % des Bildes + gespiegelte, immer weichere Wolken
import cv2,numpy as np,glob,os
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../academy/design/art/shop/')
W,H=1440,480; S=int(.16*H); D=int(.5*H)
for f in sorted(glob.glob(A+'w-*-himmel.webp')):
    k=os.path.basename(f)[2:-12]; im=cv2.resize(cv2.imread(f),(W,H),interpolation=cv2.INTER_AREA)
    d=np.arange(D); full=np.vstack([im[-S:],im[::-1][(d*.5).astype(int)]]); N=S+D; dist=np.concatenate([np.zeros(S),d])
    lv=[full.astype(np.float32)]+[cv2.GaussianBlur(full,(0,0),sigmaX=s*1.8,sigmaY=s).astype(np.float32) for s in(3,8,18,36,60)]
    p=np.interp(dist,[0,10,34,80,140,220],range(6)); out=np.empty((N,W,3),np.float32)
    for y in range(N):
        i=min(int(p[y]),4);a=p[y]-i;out[y]=lv[i][y]*(1-a)+lv[i+1][y]*a
    cv2.imwrite(A+f'w-{k}-unten.webp',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,72]); print(k,os.path.getsize(A+f'w-{k}-unten.webp')//1024,end=' KB, ')
