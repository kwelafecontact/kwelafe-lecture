# Test navigateur : le filao de Plante 3D dans Papang (Paille-en-queue) : présence, source Plante 3D, repli ?filao3d=0, aucune erreur, captures.
from playwright.sync_api import sync_playwright
import subprocess,sys,time,os,json
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
here=os.path.dirname(os.path.abspath(__file__))
root=os.path.join(here,'..','public','jeux-3d','paille-en-queue')
srv=subprocess.Popen([sys.executable,'-m','http.server','8973','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
LIEU="""()=>{const K=KwVol,m=K.mondeXZ(%s,%s);K.E.x=m.x;K.E.z=m.z;K.decor.suivre(m.x,m.z);return {x:m.x,z:m.z,sol:K.solKm(m.x,m.z)};}"""
ok=True
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=args)
  for q,attend in [('?foret=0',True),('?foret=0&filao3d=0',False)]:
   page=b.new_page(viewport={'width':1000,'height':600});err=[]
   page.on('pageerror',lambda e:err.append(str(e)))
   page.on('response',lambda r:(r.status>=400 and '/api/' not in r.url and 'favicon' not in r.url and not r.url.endswith('.mp3') and 'letchi-precieux-flottant' not in r.url and err.append('HTTP %d %s'%(r.status,r.url))))
   page.goto('http://127.0.0.1:8973/index.html'+q);page.wait_for_function("document.getElementById('load')===null && window.KwVol && KwVol.decor",timeout=240000)
   best=None
   for (la,lo) in [(-21.2667,55.3333),(-21.2700,55.3300),(-21.0097,55.2708),(-21.0100,55.2800),(-21.3393,55.4781),(-20.8789,55.4481)]:
    r=page.evaluate(LIEU%(la,lo));page.wait_for_timeout(800)
    st=page.evaluate("()=>KwVol.decor.stats().arbres")
    print(q,(la,lo),st)
    if best is None or st['filao']>best[0]:best=(st['filao'],la,lo)
   n,la,lo=best;page.evaluate(LIEU%(la,lo));page.wait_for_timeout(800)
   src=page.evaluate("()=>KwVol.decor.filaoPlante3d()")
   print(q,'filao',n,'source Plante 3D',src,'erreurs',err)
   if n<=0:ok=False;print('KO : aucun filao')
   if src!=attend:ok=False;print('KO : source attendue',attend)
   if err:ok=False
   # vue au ras des arbres
   cam=page.evaluate(("""()=>{const K=KwVol,n=K.decor.stats().arbres.filao;let pos=null;
    K.scene.traverse(o=>{if(!pos&&o.isInstancedMesh&&o.count===n&&n>0&&(%s)){const a=o.instanceMatrix.array;pos=[a[12],a[13],a[14]];}});
    if(!pos)return null;const y=pos[1]+.0075;K.cam.position.set(pos[0]+.045,y+.018,pos[2]+.045);K.cam.lookAt(pos[0],y,pos[2]);window.KwVol.camTest={x:pos[0]+.05,y:y+.02,z:pos[2]+.05,lx:pos[0],ly:y,lz:pos[2]};return pos;}""")%('o.geometry.getAttribute(\'aVent\')' if attend else 'true'))
   print('vue au ras du filao',cam)
   page.close()
  b.close()
finally:
 srv.terminate()
print('OK' if ok else 'ECHEC');sys.exit(0 if ok else 1)
