# Papang, l'île d'aujourd'hui, joué hors ligne : le jeu se charge et se joue avec les seuls fichiers de sa liste de téléchargement
# (public/jeux-3d/papang-aujourdhui/hors-ligne.json, fabriquée par scripts/hors-ligne-jeux.mjs comme à chaque construction du site).
# Toute autre adresse est refusée, comme sur un iPad sans réseau. En paysage et en portrait.
# python3 tests/papang-hors-ligne-browser.py   (depuis la racine du dépôt ; environ 3 minutes en rendu logiciel)
import functools,http.server,io,json,os,subprocess,sys,threading
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
RAC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');os.chdir(RAC)
subprocess.run(['node','scripts/hors-ligne-jeux.mjs'],check=True,capture_output=True)
L=json.load(open('public/jeux-3d/papang-aujourdhui/hors-ligne.json'));OKS={f['u'] for f in L['fichiers']}|{'/jeux-3d/papang-aujourdhui/hors-ligne.json'} # la liste elle-même, gardée par le bouton « Télécharger »
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(S,directory=os.path.join(RAC,'public')));threading.Thread(target=srv.serve_forever,daemon=True).start();P=srv.server_address[1]
ok=True
def dit(t,v,i=''):
    global ok;ok&=bool(v);print('OK    ' if v else 'ÉCHEC ',t,i)
dit(f"liste de téléchargement : {len(OKS)} fichiers, {L['taille']/1e6:.0f} Mo",len(OKS)>100 and '/jeux-3d/papang-aujourdhui/index.html' in OKS and '/jeux-3d/papang-aujourdhui/ville.js' in OKS)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for larg,haut in((1100,620),(430,860)):
        g=b.new_page(viewport=dict(width=larg,height=haut));er=[];refus=[]
        g.on("pageerror",lambda e:er.append(str(e)[:200]))
        def route(r):
            u=r.request.url.split('?')[0].split('#')[0];chemin=u.split(f':{P}',1)[-1] if f':{P}' in u else None
            if chemin is not None and chemin in OKS:return r.continue_()
            refus.append(chemin or u);r.abort()
        g.route("**/*",route)
        g.goto(f"http://127.0.0.1:{P}/jeux-3d/papang-aujourdhui/index.html?arret=1&perf=0");g.wait_for_function("window.__pret",timeout=600000)
        r=g.evaluate("""async()=>{const P=__pap;P.reprendre();const E=P.E,a={x:E.x,z:E.z};P.marcher(true);P.ent.y=-1;for(let i=0;i<40;i++)P.pasJeu(.05);P.ent.y=0;await P.dessiner(1);return{pas:+(Math.hypot(E.x-a.x,E.z-a.z)*1000).toFixed(1)}}""")
        im=Image.open(io.BytesIO(g.screenshot())).convert('L');r['contraste']=round(ImageStat.Stat(im).stddev[0],1)
        dit(f'{larg}×{haut} le jeu se charge et on y marche, sans réseau',r['pas']>1 and r['contraste']>12,r)
        dit(f'{larg}×{haut} aucun fichier demandé hors de la liste',not refus,refus[:6])
        dit(f'{larg}×{haut} aucune erreur',not er,er[:3]);g.close()
    b.close()
srv.shutdown();sys.exit(0 if ok else 1)
