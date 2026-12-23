import cv2,numpy as np
from PIL import Image
W,H=2576,1449; d=np.array(Image.open('/mnt/user-data/uploads/e307ff1b-image.jpg').convert('RGB')).astype(np.float32); G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
yy,xx=np.mgrid[:H,:W].astype(np.float32); cx,cy=1291,486
# Ausschnitt mit Planet, Ring und Bahnen, weich auslaufend (Hintergrund ist dort nur unscharfer Nebel)
q=(np.abs((xx-cx)/735)**2.6+np.abs((yy-cy)/np.where(yy>cy,292,345))**2.6)**(1/2.6); sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1)); a=sm((1-q)/.13)
hole=sm((1.0-q)/.10)
w=(q>1.0).astype(np.float32); s=8; A=cv2.resize(d*w[...,None],None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA); B=cv2.resize(w,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA); r=None
for k in (45,24,12,6,3):
    e=G(A,k)/np.maximum(G(B,k),1e-6)[...,None]; c=np.clip(G(B,k)/.08,0,1)[...,None]; r=e if r is None else r*(1-c)+e*c
f=G(cv2.resize(r,(W,H),interpolation=cv2.INTER_CUBIC),16); base=d*(1-hole[...,None])+f*hole[...,None]
BW=1280; BH=round(BW*H/W); Image.fromarray(base.clip(0,255).astype(np.uint8)).resize((BW,BH),Image.LANCZOS).save('an/demo-grund.webp',quality=86,method=6)
x0,y0,x1,y1=546,130,2036,786; o=np.dstack([d,a*255])[y0:y1,x0:x1].clip(0,255).astype(np.uint8); Image.fromarray(o).resize((round((x1-x0)*BW/W*1.15),round((y1-y0)*BW/W*1.15)),Image.LANCZOS).save('an/demo-planet.webp',quality=88,method=6)
wp,hp=x1-x0,y1-y0; print('schwebe',x0/W*100,y0/H*100,wp/W*100,'canvas darin',(1288-251-x0)/wp*100,(483-251-y0)/hp*100,502/wp*100)
