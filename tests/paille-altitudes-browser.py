from playwright.sync_api import sync_playwright
import subprocess,sys,time,json
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
import os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','jeux-3d','paille-en-queue');srv=subprocess.Popen([sys.executable,'-m','http.server','8971','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
JS=r"""()=>{
const K=KwVol,out={};const EX=K.EX;
// A. repères réels (lat, lon, altitude réelle m)
const REF={neiges:[-21.0989,55.4789,3069],fournaise:[-21.2444,55.7083,2632],maido:[-21.0719,55.3844,2205],
 'saint-denis':[-20.8789,55.4481,10],'saint-pierre':[-21.3393,55.4781,10],'saint-paul':[-20.9946,55.2706,5],'saint-benoit':[-21.0339,55.7128,15],
 cilaos:[-21.1347,55.4719,1200],'hell-bourg':[-21.0644,55.5242,865],'plaine-palmistes':[-21.1306,55.6564,800],'le-tampon':[-21.2780,55.5169,550]};
out.A=Object.entries(REF).map(([id,[la,lo,al]])=>{const m=K.mondeXZ(la,lo);const g=K.land(m.px,m.py);const s=K.solKm(m.x,m.z)/EX*1000;return {id,reel:al,carte:Math.round(g),mesh:Math.round(s)};});
// B. sommets : maximum local autour des repères
const pic=(la,lo,r)=>{const m=K.mondeXZ(la,lo);let b=[-1e9,0,0];for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){const h=K.land(m.px+dx,m.py+dy);if(h>b[0])b=[h,dx,dy];}return {max:Math.round(b[0]),dxKm:+(b[1]*K.KM).toFixed(2),dzKm:+(b[2]*K.KM).toFixed(2)};};
out.B={neiges:pic(-21.0989,55.4789,40),fournaise:pic(-21.2444,55.7083,40),maido:pic(-21.0719,55.3844,25)};
// C. écart maillage / bilinéaire
let n=0,s2=0,mx=0,sum=0;const rows=[];let pire=null;
for(let k=0;k<6000;k++){const px=Math.random()*(K.W-2),py=Math.random()*(K.H-2);const g=Math.max(0,K.land(px,py));if(g<2)continue;const x=(px-K.W/2)*K.KM,z=(py-K.H/2)*K.KM;const m=K.solKm(x,z)/EX*1000;const d=m-g;n++;s2+=d*d;sum+=d;if(Math.abs(d)>mx){mx=Math.abs(d);pire={px:Math.round(px),py:Math.round(py),carte:Math.round(g),mesh:Math.round(m)};}rows.push(Math.abs(d));}
rows.sort((a,b)=>a-b);out.C={n,rms:+Math.sqrt(s2/n).toFixed(1),moy:+(sum/n).toFixed(2),p95:+rows[Math.floor(rows.length*.95)].toFixed(1),max:+mx.toFixed(1),pire};
// D. rivières : altitude déclarée m vs sol du jeu
const secs=K.REL.sectionsRivieres||[];let dn=0,d2=0,dmax=0,dsig=0;let pireR=null;
secs.forEach((S,ri)=>S.forEach(q=>{const g=K.solKm(q.x,q.z)/EX*1000;const d=g-q.m;dn++;d2+=d*d;dsig+=d;if(Math.abs(d)>dmax){dmax=Math.abs(d);pireR={riv:K.REL.reseau.rivieres[ri].nom,x:+q.x.toFixed(1),z:+q.z.toFixed(1),m:Math.round(q.m),sol:Math.round(g)};}}));
out.D={n:dn,rms:+Math.sqrt(d2/dn).toFixed(1),moy:+(dsig/dn).toFixed(2),max:+dmax.toFixed(1),pire:pireR};
// D2. rivières : le fond d'eau (bas) est-il sous le sol ? et monotonie
let mont=0,enHaut=0,tot=0;secs.forEach(S=>S.forEach((q,i)=>{tot++;if(i&&q.m>S[i-1].m+.5)mont++;const g=K.solKm(q.x,q.z);if(q.bas>g+.002)enHaut++;}));
out.D2={sections:tot,remontees:mont,fondAuDessusDuSol:enHaut};
// E. cascades
out.E=K.REL.cascades.map(c=>({id:c.d.id,haut:c.d.haut,hautM:Math.round(c.hy/EX*1000),basM:Math.round(c.by/EX*1000),dz:Math.round((c.hy-c.by)/EX*1000)}));
// F. bassins
out.F=K.REL.bassins.map(b=>({id:b.id,sol:Math.round(K.solKm(b.x,b.z)/EX*1000)}));
out.petit=location.search;return out;}"""
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=args)
  for q in ['?foret=0','?foret=0&petit=1']:
    page=b.new_page(viewport={'width':900,'height':500})
    page.goto('http://127.0.0.1:8971/index.html'+q);page.wait_for_function("document.getElementById('load')===null && window.KwVol",timeout=240000)
    r=page.evaluate(JS);print(q);print(json.dumps(r,ensure_ascii=False))
    A={a['id']:a for a in r['A']}
    assert abs(A['neiges']['carte']-3069)<80,'Piton des Neiges'
    assert abs(A['fournaise']['carte']-2632)<80,'Fournaise'
    assert abs(A['cilaos']['carte']-1200)<60,'Cilaos'
    assert r['B']['neiges']['max']>3000,'sommet saturé (rel-haut.png manquant ?)'
    E={c['id']:c for c in r['E']}
    assert 250<E['trou-noir']['hautM']<350,'Trou Noir : altitude réelle environ 295 à 321 m'
    assert E['niagara']['hautM']<80,'Niagara : près du niveau de la mer'
    assert r['C']['p95']<40,'maillage trop éloigné de la carte'
    page.close();break
  b.close()
finally: srv.terminate()
