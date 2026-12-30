# Un jeu téléchargé sur l'appareil ne doit jamais cacher une mise à jour quand il y a du réseau, et doit marcher sans réseau.
# python3 tests/jeu-telecharge-a-jour-browser.py [chromium|webkit]
import hashlib,http.server,json,os,sys,threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
D='/jeux-3d/essai/';V=['ancien'];PANNE=[False];VUS=[]
def corps(u):
    if u=='/':return b'<p>accueil',"text/html"
    if u=='/sw.js':return open('public/sw.js','rb').read(),"text/javascript"
    if u=='/telecharger.js':return b'',"text/javascript"
    if u==D+'index.html':return f'<p id=v>{V[0]}</p><script src="jeu.js"></script><script src="fixe.js"></script>'.encode(),"text/html"
    if u==D+'jeu.js':return f'window.jeu="{V[0]}"'.encode(),"text/javascript"
    if u==D+'fixe.js':return b'window.fixe=1',"text/javascript"
    if u==D+'hors-ligne.json':
        f=[dict(u=D+n,h=hashlib.sha1(corps(D+n)[0]).hexdigest()[:16]) for n in('index.html','jeu.js','fixe.js')]
        return json.dumps(dict(version=V[0],fichiers=f)).encode(),"application/json"
class S(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        u=self.path.split('?')[0];VUS.append(u)
        if PANNE[0]:self.connection.close();return
        r=corps(u)
        self.send_response(200 if r else 404);self.send_header('content-type',r[1] if r else 'text/plain');self.send_header('cache-control','no-cache');self.end_headers();self.wfile.write(r[0] if r else b'')
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),S);threading.Thread(target=s.serve_forever,daemon=True).start();B=f'http://localhost:{s.server_address[1]}'
ok=True
def dit(t,v,i=''):
    global ok;ok&=bool(v);print('OK    ' if v else 'ÉCHEC ',t,i)
with sync_playwright() as p:
    m=sys.argv[1] if len(sys.argv)>1 else 'chromium'
    b=p.webkit.launch() if m=='webkit' else p.chromium.launch(executable_path="/usr/bin/google-chrome")
    g=b.new_context().new_page();g.goto(B+'/')
    g.evaluate("""async D=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
      const l=await(await fetch(D+'hors-ligne.json')).json(),c=await caches.open('kwelafe-jeu-essai--'+l.version);
      for(const f of l.fichiers)await c.put(f.u,await fetch(f.u));
      await c.put(D+'__installe.json',new Response(JSON.stringify({version:l.version,empreintes:Object.fromEntries(l.fichiers.map(f=>[f.u,f.h]))})))}""",D)
    lire=lambda:(g.goto(B+D+'index.html'),g.evaluate("[document.getElementById('v').textContent,window.jeu,window.fixe]"))[1]
    VUS.clear();r=lire();dit('même version : tout vient de l’appareil',r==['ancien','ancien',1] and D+'jeu.js' not in VUS,(r,VUS))
    V[0]='neuf';VUS.clear();r=lire();dit('mise à jour en ligne : la nouvelle version s’affiche',r==['neuf','neuf',1],r)
    dit('le fichier inchangé reste pris sur l’appareil',D+'fixe.js' not in VUS,VUS)
    PANNE[0]=True;r=lire();dit('sans réseau : la copie de l’appareil marche',r==['ancien','ancien',1],r)
    b.close()
sys.exit(0 if ok else 1)
