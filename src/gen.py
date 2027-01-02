# 用瀏覽器把四台車和匾額算一次，精簡、壓縮後寫成 geom.json
import json,sys,gzip,subprocess
from playwright.sync_api import sync_playwright
d='/home/claude/b3d/';er=[float(v) for v in sys.argv[1:7]] if len(sys.argv)>6 else [.0006,.3,16,11,.00015,.03]
open(d+'geom.json','w').write('{}');subprocess.run('python3 qk.py && npx esbuild v3q.js --bundle --minify --format=iife --target=safari15 --outfile=rec.js && npx esbuild bkgen.js --bundle --format=iife --outfile=gen_.js',shell=True,cwd=d,capture_output=True,check=True)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']);g=b.new_page(viewport={'width':393,'height':424});g.set_default_timeout(200000);g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda e:print(e.text[:200]))
  open(d+'tg.html','w').write(open(d+'t3.html').read().replace('<script src=out.js>','<script>__rec={}</script><script src=gen_.js></script><script src=rec.js>'));g.goto('file://'+d+'tg.html')
  J,L=g.evaluate("async a=>{v.all();v.plq(1);await new Promise(r=>setTimeout(r,500));return __gen(__rec,...a)}",er)
open(d+'geom.json','w').write(J)
for k,v in L.items():print(k,v['tri'],v['vert'],v['kb'],v['top'][:5])
print('geom.json',len(J)>>10,'KB  gz',len(gzip.compress(J.encode(),9))>>10,'KB')
