import re,sys,base64,time
from playwright.sync_api import sync_playwright
s=open('/home/claude/brian19jaeger79-del.github.io/lernwelten-fortbildung-test/intro.js',encoding='utf8').read()
FS=re.search(r'var FSP = `(.*?)`;',s,re.S).group(1)
which=sys.argv[1]; part=int(sys.argv[2])
b64=base64.b64encode(open('/home/claude/brian19jaeger79-del.github.io/lernwelten-fortbildung-test/bilder/planet-karte.webp','rb').read()).decode()
sm=lambda t:(lambda x:x*x*(3-2*x))(min(1,max(0,t)))
html='''<canvas id=c></canvas><script>const F=`%s`;const gl=c.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true});
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,F));gl.linkProgram(p);gl.useProgram(p);
const im=new Image();window.ok=new Promise(r=>im.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,8);r(1)});im.src='data:image/webp;base64,%s';
const U=n=>gl.getUniformLocation(p,n);window.fr=(w,h,x,y,S,T,B)=>{if(c.width!=w||c.height!=h){c.width=w;c.height=h}gl.viewport(0,0,w,h);gl.uniform2f(U('C'),x,h-y);gl.uniform1f(U('T'),T);gl.uniform1f(U('B'),B);gl.uniform1f(U('S'),S);gl.drawArrays(gl.TRIANGLES,0,3);return c.toDataURL('image/jpeg',.96).split(',')[1]}</script>'''%(FS,b64)
def z(j): return 1+2.6*sm((j-212-44)/36)**1.5
if which=='q': W,H,k,cx,cy,s0,s1=2112,1008,1.4,1056,487,0,730
else: W,H,k,cx,cy,s0,s1=900,1800,900/880,450,792,638,730
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']); q=b.new_page(); q.set_content(html); q.evaluate('ok'); t=time.time()
    for n in range(s0+part,s1,2):
        j=n/2.5; Z=z(j); B=sm((j-88)/56); r=210*k*Z
        if Z==1: w=h=2*round(r*1.95); x=y=w/2
        else: w,h,x,y=W,H,cx,cy
        open(f'pf/{which}{n:03d}.jpg','wb').write(base64.b64decode(q.evaluate('a=>fr(...a)',[w,h,x,y,r,2+n/60,B])))
    print(which,part,time.time()-t); b.close()
