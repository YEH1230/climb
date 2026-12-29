import re,subprocess,base64,json
t=open('/root/climbup/src/오르기-2.src.html').read()
D=subprocess.check_output(['node','/root/climbup/src/routes.mjs']).decode().strip()
t=t.replace('/*ROUTES*/[]',D)
ch=''.join(sorted(set(t)|set('0123456789')));f=''
for w,n in ((400,'Regular'),(700,'Bold')):
    subprocess.run(['pyftsubset',f'/root/climbup/package/dist/web/static/woff2/Pretendard-{n}.woff2',f'--text={ch}','--flavor=woff2',f'--output-file=/tmp/{n}.woff2','--layout-features=kern'],check=True)
    b=base64.b64encode(open(f'/tmp/{n}.woff2','rb').read()).decode();f+=f'@font-face{{font-family:Pretendard;font-weight:{w};src:url(data:font/woff2;base64,{b}) format("woff2")}}\n'
open('/root/climbup/오르기-2.html','w').write(t.replace('/*FONT*/',f))
import os;print(os.path.getsize('/root/climbup/오르기-2.html'))
