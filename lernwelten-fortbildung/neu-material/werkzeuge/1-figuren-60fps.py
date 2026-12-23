import cv2,numpy as np,sys,subprocess,json
cv2.setNumThreads(1); who=sys.argv[1]; W=who=='w'; X0=270 if W else 260; Y0=24; CW,CH=700,712
F='/home/claude/brian19jaeger79-del.github.io/lernwelten-fortbildung/neu-material/'+('frau' if W else 'mann')+'-komplett.mp4'
x=np.arange(256)/255.; t=np.clip((x-.45)/.5,0,1); LUT=(t*t*(3-2*t)*255).round().astype(np.uint8)
c=cv2.VideoCapture(F); L=[]; bb=[9999,9999,0,0]
while 1:
    ok,f=c.read()
    if not ok: break
    a=f[736:,:,1]; ys=np.where((a>60).sum(1)>2)[0]; xs=np.where((a>60).sum(0)>2)[0]
    if len(xs): bb=[min(bb[0],xs[0]),min(bb[1],ys[0]),max(bb[2],xs[-1]),max(bb[3],ys[-1])]
    rgb=f[:736][Y0:Y0+CH,X0:X0+CW]; a=LUT[cv2.GaussianBlur(a[Y0:Y0+CH,X0:X0+CW],(0,0),1.1)]; L.append(np.dstack([cv2.multiply(rgb,cv2.merge([a,a,a]),scale=1/255),a]))
print(who,len(L),[int(v) for v in bb],'Ausschnitt',X0,Y0,X0+CW,Y0+CH)
if not W:
    pen=[]
    for j in range(80,142):
        a=L[j][...,3]>128; y=np.where(a.sum(1)>1)[0][0]; pen.append([j,float(np.where(a[y+2])[0].mean()),float(y)])
    json.dump(pen,open('pen2.json','w')); print(pen[::8])
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); yy,xx=np.mgrid[:CH,:CW].astype(np.float32)
g=lambda q:cv2.cvtColor(cv2.add(q[...,:3],cv2.merge([((255-q[...,3])*.24).astype(np.uint8)]*3)),cv2.COLOR_BGR2GRAY)
key=None
def pm(i):
    global key,fab,fba
    i=min(max(i,0),len(L)-1); n=int(i); f=i-n
    if f<.04 or n+1>=len(L): return L[n]
    A,B=L[n],L[n+1]
    if key!=n: key=n; fab=dis.calc(g(A),g(B),None); fba=dis.calc(g(B),g(A),None)
    return cv2.addWeighted(cv2.remap(A,xx+f*fba[...,0],yy+f*fba[...,1],cv2.INTER_LINEAR),1-f,cv2.remap(B,xx+(1-f)*fab[...,0],yy+(1-f)*fab[...,1],cv2.INTER_LINEAR),f,0)
ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {CW}x{CH*2} -r 60 -i - -c:v libx264 -preset ultrafast -qp 6 -pix_fmt yuv444p r/{who}60.mkv'.split(),stdin=subprocess.PIPE)
for n in range(730): q=pm(n/2.5); ff.stdin.write(np.vstack([q[...,:3],cv2.merge([q[...,3]]*3)]).tobytes())
ff.stdin.close(); ff.wait()
