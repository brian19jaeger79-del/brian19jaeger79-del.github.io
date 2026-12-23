import cv2,numpy as np,subprocess
src=open('film.py').read().split("turn=frames")[0]; exec(src)
O='/home/claude/out/'
C={k:frames(k+'.mp4') for k in('w1','w2','w3','m1','m2','m3')}
EXT=16
def matte(k,i):
    i=int(np.clip(i,0,191)); hz=(k=='w2' and 98<i<186); f,a=key(C[k][i],.10 if hz else .08,.34 if hz else .85)
    if (a[-3]>.5).sum()>3:   # Stiefel am unteren Rand weich verlaengern
        f=cv2.copyMakeBorder(f[:-3],0,EXT+3,0,0,cv2.BORDER_REPLICATE); r=a[-4]; e=[]
        for n in range(EXT+3):
            t=n/(EXT+3); er=int(1+t*t*14); e.append(cv2.erode(r[None],np.ones((1,2*er+1)))[0]*(1 if t<.8 else (1-t)/.2))
        a=np.vstack([a[:-3],cv2.GaussianBlur(np.array(e),(0,0),.8)])
    else: f=cv2.copyMakeBorder(f,0,EXT,0,0,cv2.BORDER_CONSTANT); a=cv2.copyMakeBorder(a,0,EXT,0,0,cv2.BORDER_CONSTANT)
    return f,a
if __name__=='__main__':
    sky=cv2.imread('/home/claude/brian19jaeger79-del.github.io/galaxie-v2/assets/galaxie-himmel.webp'); k=720/sky.shape[0]; sky=cv2.resize(sky,None,fx=k,fy=k).astype(np.float32); x=(sky.shape[1]-1280)//2; sky=sky[:720,x:x+1280]*.85
    ff=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 24 -i - -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart'.split()+[O+'Vorschau ganze Szene.mp4'],stdin=subprocess.PIPE)
    sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1)); S=[]
    TA,TH,TT,TF=104,24,100,66; N=TA+TH+TT+TF
    def pose(w,j):
        A,T,F=('w1','w2','w3') if w else ('m3','m2','m1')
        if j<TA: return A,j*191/TA
        if j<TA+TH: return T,(j-TA)*.35
        j-=TA+TH
        if j<TT: return T,TH*.35+(j/TT)*(191-TH*.35)
        j-=TT
        if w: return F,1+j*1.7
        return F,(j*3.6 if j<10 else 36+(j-10)*1.5)
    for j in range(N):
        o=sky.copy(); P=cv2.imread(f'pf/{min(j,299)}.png',-1).astype(np.float32); u=max(0,(j-(N-TF)-14)/(TF-14)); pa=P[...,3:]/255; X,Y=330,60
        o[Y:Y+620,X:X+620]=o[Y:Y+620,X:X+620]*(1-pa)+P[...,:3]*pa
        for w in (0,1):
            c,i=pose(w,j); f,a=matte(c,i); base=(.40/.48 if w else .40/.42)*.98
            e=1-(1-np.clip(j/58,0,1))**3; sg=-1 if w else 1
            cx=640+sg*380+sg*620*(1-e); cy=(318 if w else 335)+(1-e)*170+np.sin(j/24*1.6+w*1.3)*7*e; s=base*(.35+.65*e)
            if u>0: s*=1-.9*u**.75; cx+=(330 if w else 150)*u**1.5; cy-=250*u**1.4
            M=np.float32([[s,0,cx-640*s],[0,s,cy-320*s]])
            Fm=cv2.warpAffine(f*a[...,None],M,(1280,720),flags=cv2.INTER_AREA); Am=cv2.warpAffine(a,M,(1280,720),flags=cv2.INTER_AREA)[...,None]; o=o*(1-Am)+Fm
        o=o.clip(0,255).astype(np.uint8); ff.stdin.write(o[...,::-1].tobytes())
        if j%15==0: S.append(cv2.resize(o,(480,270)))
    ff.stdin.close();ff.wait()
    while len(S)%4:S.append(S[-1]*0)
    cv2.imwrite('v.jpg',np.vstack([np.hstack(S[i:i+4]) for i in range(0,len(S),4)])); print(N/24,'s')
