import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
F='/home/claude/brian19jaeger79-del.github.io/galaxie-v2/assets/orbitron-bold.ttf'; W,H,K=1600,480,3
im=Image.new('L',(W*K,H*K)); d=ImageDraw.Draw(im)
def text(s,size,sp,y,tw):
    f=ImageFont.truetype(F,size*K); w=sum(f.getlength(c) for c in s)+sp*K*(len(s)-1); q=tw*K/w; f=ImageFont.truetype(F,round(size*K*q)); sp=sp*K*q; w=sum(f.getlength(c) for c in s)+sp*(len(s)-1); x=(W*K-w)/2
    for c in s: d.text((x,y*K),c,font=f,fill=255,anchor='ls'); x+=f.getlength(c)+sp
text('LERNWELTEN',190,6,216,1440); text('SELBST GESTALTEN',90,16,370,1180)
M=np.array(im); D=cv2.distanceTransform((M>127).astype(np.uint8),cv2.DIST_L2,cv2.DIST_MASK_PRECISE)/K
yy,xx=np.mgrid[:H*K,:W*K].astype(np.float32); up=yy/K<262; bw=np.where(up,11.,6.); depth=np.where(up,24,14)
h=np.clip(D/bw,0,1); h=(np.sin(h*np.pi/2)*bw*1.15).astype(np.float32); h=cv2.GaussianBlur(h,(0,0),1.3*K)
gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*K; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*K; l=np.sqrt(gx**2+gy**2+1); nx,ny=-gx/l,gy/l
S=cv2.GaussianBlur(M.astype(np.float32),(0,0),3*K); ox=-cv2.Sobel(S,cv2.CV_32F,1,0,ksize=5); oy=cv2.Sobel(S,cv2.CV_32F,0,1,ksize=5); l=np.hypot(ox,oy)+1e-3; ox/=l; oy/=l
face=M.astype(np.float32)/255; cov=face.copy(); dep=np.zeros_like(face); X=np.arange(W*K)-W*K/2
for i in range(1,24*K+1):
    t=i/K; s=1-t*.0011; mx=np.repeat((X[None]/s+W*K/2).astype(np.float32),H*K,0); my=yy-t*K
    m=cv2.remap(face,mx,my,cv2.INTER_LINEAR)*(t<=depth); w=np.clip(m-cov,0,1)>.02
    dep=np.where(w,t/depth,dep); nx=np.where(w,cv2.remap(ox,mx,my,cv2.INTER_LINEAR)*.9,nx); ny=np.where(w,cv2.remap(oy,mx,my,cv2.INTER_LINEAR)*.9,ny); cov=np.maximum(cov,m)
gl=np.clip(cv2.resize(cv2.GaussianBlur(cv2.resize(cov,(W,H),interpolation=cv2.INTER_AREA),(0,0),16),(W*K,H*K))*1.25,0,1); gl*=np.clip(np.minimum.reduce([yy,xx,H*K-1-yy,W*K-1-xx])/(36*K),0,1)
o=np.vstack([np.dstack([nx*.5+.5,ny*.5+.5,cov]),np.dstack([face,dep,gl])]); o=cv2.resize(o.astype(np.float32),(W,H*2),interpolation=cv2.INTER_AREA)
Image.fromarray((o*255).round().clip(0,255).astype(np.uint8)).save('an/titel.webp',lossless=True,method=6)
