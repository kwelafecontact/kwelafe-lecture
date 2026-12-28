"""Bisik rush en 3D : les gestes joués en vrai (souris), une ancienne sauvegarde, une matinée entière.
Servir public/ sur le port 8123 (python3 -m http.server 8123 -d public), puis : python3 tests/bisik-rush-3d-browser.py. Captures mc-*.png dans le dossier courant."""
import json
from playwright.sync_api import sync_playwright
def ouvrir(b,w,h,d=1,init=None,q=''):
    c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); g.er=[]
    g.on('pageerror',lambda e:g.er.append(str(e)[:300])); g.on('console',lambda m:g.er.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text and '404' not in m.text else None)
    g.route('**/fonts.g*/**',lambda r:r.abort())
    if init: g.add_init_script(init)
    g.goto(f'http://127.0.0.1:8123/jeux-3d/bichik-rush-v2/index.html?test=1&detail={d}{q}'); g.wait_for_function('window.PRET===true',timeout=90000); g.evaluate('jeu.figer()'); g.wait_for_timeout(400); return g
R=[]
def ok(n,v): R.append((n,v)); print(('OK  ' if v else 'NON ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    # ancienne sauvegarde
    vieux=json.dumps({"galets":41,"amelio":{"vouve":1,"epuisette":0,"kaz":2,"lot":1},"faits":[0,3,7],"record":812,"recordZen":0,"prog":{"niv":12,"etoiles":{"1":3,"2":3,"3":2,"4":3,"5":3,"6":3,"7":3,"8":3,"9":2},"riviere":3,"waouh":{}}})
    g=ouvrir(b,1280,720,init="if(!localStorage.getItem('bk2_save'))localStorage.setItem('bk2_save',%s)"%json.dumps(vieux))
    ok('ancienne sauvegarde relue', g.evaluate("jeu.save.galets===41&&jeu.save.record===812&&jeu.save.prog.niv===12&&jeu.save.amelio.kaz===2"))
    g.wait_for_timeout(2500); g.evaluate("jeu.demarrer('zen')"); g.evaluate("jeu.avancer(4)"); 
    def ecran(e): return g.evaluate(f"(()=>{{const s=jeu.toScreen({e}.clone());return [s.x,s.y]}})()")
    def glisser(a,z,n=8):
        g.mouse.move(*a); g.mouse.down()
        for i in range(1,n+1): g.mouse.move(a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n); g.evaluate("jeu.avancer(.04)")
        g.mouse.up()
    # galets
    g.evaluate("jeu.casser(2)"); g.evaluate("jeu.avancer(1.2)"); n0=g.evaluate("jeu.slots.filter(s=>!s.ok).length")
    a=g.evaluate("(()=>{const s=jeu.slots.find(s=>!s.ok);const e=jeu.toScreen(s.pierre.position.clone());const z=jeu.toScreen(s.anneau.position.clone());return [[e.x,e.y],[z.x,z.y]]})()"); glisser(*a)
    ok(f'galet glissé à sa place ({n0} -> )', g.evaluate("jeu.slots.filter(s=>!s.ok).length")==n0-1)
    # bête
    g.evaluate("jeu.tenterBete(jeu.vouves[1],true)"); g.evaluate("jeu.avancer(1.5)"); a=ecran('jeu.bete.obj.position'); z=g.evaluate("(()=>{const v=jeu.vouves[1];const s=jeu.toScreen({clone(){return this},project(c){return jeu.slots[0].anneau.position.clone().set(v.x,4,0).project(c)}});return [s.x,s.y]})()")
    g.screenshot(path='mc-bete.png',timeout=90000); glisser(a,z); ok('chevrette remise à l\'eau, page du carnet', g.evaluate("jeu.save.betes&&jeu.save.betes.chevrette===1")); g.evaluate("jeu.avancer(4)")
    # branche
    g.evaluate("jeu.nouvelleBranche(1)"); g.evaluate("jeu.avancer(9)"); ok('branche coincée dans le canal libre', g.evaluate("jeu.branche&&jeu.branche.coince")); g.screenshot(path='mc-branche.png',timeout=90000)
    a=ecran('jeu.branche.obj.position'); glisser(a,[a[0]+190,a[1]+40]); ok('canal libre dégagé', g.evaluate("(jeu.stats.canaux||0)")==1)
    # balayage
    for essai in range(3):   # un banc s'échappe parfois : trois passages au plus
        g.evaluate("jeu.bancs.length=0;jeu.nouveauBanc('gros');jeu.nouveauBanc('gros')"); g.evaluate("jeu.avancer(2.4)"); s0=g.evaluate("jeu.stats.bichiques||0")
        q=g.evaluate("(()=>{const b=jeu.bancs[0];const v=jeu.slots[0].anneau.position.clone().set(b.x,b.y,0);const s=jeu.toScreen(v);return [s.x,s.y]})()"); g.mouse.move(q[0]-120,q[1]+6); g.mouse.down()
        for i in range(8): g.mouse.move(q[0]-120+i*36,q[1]+6-i*3); g.evaluate("jeu.avancer(.034)")
        g.mouse.up()
        if g.evaluate('jeu.stats.bichiques||0')>s0: break
    g.screenshot(path='mc-balaye.png',timeout=90000); g.mouse.up(); ok('glisser attrape des bichiques', g.evaluate("jeu.stats.bichiques||0")>s0)
    # héron
    g.evaluate("jeu.bancs.length=0;jeu.nouveauBanc('gros')"); g.evaluate("jeu.avancer(2)"); g.evaluate("jeu.lancerHeron()"); g.wait_for_timeout(2500)
    for _ in range(60):
        g.evaluate("jeu.avancer(.1)")
        if g.evaluate("jeu.herons[0]&&jeu.herons[0].etat==='peche'&&jeu.herons[0].t>.3"): break
    g.screenshot(path='mc-heron.png',timeout=90000); ok('le butor se pose et pêche', g.evaluate("!!jeu.herons[0]&&jeu.herons[0].etat==='peche'")); a=ecran('jeu.herons[0].obj.position'); g.mouse.click(a[0],a[1]-15); ok('le butor s\'envole au toucher', g.evaluate("jeu.herons[0].etat==='fuite'"))
    g.evaluate("jeu.avancer(.8)"); g.screenshot(path='mc-envol.png',timeout=90000)
    # vouve pleine
    g.evaluate("jeu.tst({v:30})"); a=g.evaluate("(()=>{const s=jeu.toScreen(jeu.vouves[0].obj.position.clone());return [s.x,s.y]})()"); g.mouse.click(*a); ok('vouve pleine relevée', g.evaluate("(jeu.stats.relevees||0)")>=1); g.evaluate("jeu.avancer(.3)"); g.screenshot(path='mc-releve.png',timeout=90000)
    # letchi, paille-en-queue
    g.evaluate("jeu.lancerPailleEnQueue()"); g.wait_for_timeout(1800); g.evaluate("jeu.avancer(2.7)"); g.screenshot(path='mc-paille.png',timeout=90000)
    # partie entière
    g.evaluate("jeu.demarrer('zen')"); 
    for _ in range(80):
        g.evaluate("jeu.avancer(3)"); g.wait_for_timeout(30)
        if g.evaluate("jeu.etat")=='fin': break
    ok('matinée tranquille jouée jusqu\'au bout', g.evaluate("jeu.etat")=='fin'); g.wait_for_timeout(1200); g.evaluate("jeu.avancer(1)"); g.screenshot(path='mc-fin.png',timeout=90000)
    ok('sauvegarde gardée', g.evaluate("JSON.parse(localStorage.bk2_save).record===812&&JSON.parse(localStorage.bk2_save).galets>=41")); print('erreurs',g.er[:6])
    print(sum(1 for r in R if r[1]),'/',len(R))
