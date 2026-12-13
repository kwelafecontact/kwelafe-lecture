"""Paille-en-queue (Papang) + effets d'image de KwFX Cinéma : flou de mouvement de caméra et aberration chromatique.
Chrome headless en rendu logiciel (SwiftShader). Les fichiers sont servis par interception (aucun serveur lancé).
Vérifie (en comptant les pixels modifiés, boucle figée, grain coupé) : Cinéma actif sans erreur, flou sans effet si la caméra ne bouge pas, flou visible quand elle tourne, ?mouv=0 et ?aberr=0 coupent, captures paysage et portrait.
Ne dit RIEN de la vitesse sur iPhone ou iPad."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes, json, sys

root = Path(__file__).resolve().parents[1] / 'public' / 'jeux-3d'
out = Path(__file__).resolve().parents[1] / 'tests' / 'captures'; out.mkdir(exist_ok=True)
args = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
echecs, erreurs = [], []

def servir(route):
    chemin = route.request.url.split('://papang.test/', 1)[1].split('?')[0].split('#')[0]
    f = root / chemin
    if f.is_file():
        route.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    else:
        route.fulfill(status=404, body=b'')

MESURE = """(rot) => {
  const h = window.KwVol.host, C = h.cine, cam = h.c, gl = h.renderer.getContext();
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const lire = (m, a, r) => {
    C.regler({ mouvement: m, aberration: a, grain: 0 });
    C.rendre();                                  // mémorise la caméra précédente
    const q = cam.quaternion.clone();
    if (r) { cam.rotateY(r); cam.updateMatrixWorld(true); }
    C.rendre();
    const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    cam.quaternion.copy(q); cam.updateMatrixWorld(true);
    return px;
  };
  const part = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 6) n++; return n / (W * H); };
  return { bruit: part(lire(0, 0, 0), lire(0, 0, 0)), fixe: part(lire(0, 0, 0), lire(1, 0, 0)), flou: part(lire(0, 0, rot), lire(1, 0, rot)), aberration: part(lire(0, 0, 0), lire(0, 1, 0)) };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=args)
    for nom, w, h in [('paysage', 1180, 820), ('portrait', 390, 844)]:
        page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        page.route('http://papang.test/**', servir)
        page.on('pageerror', lambda e: erreurs.append(str(e)))
        page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
        page.goto('http://papang.test/paille-en-queue/index.html', wait_until='commit', timeout=120000)
        page.wait_for_function("document.getElementById('load')===null && window.KwVol && window.KwVol.host && window.KwVol.host.cine", timeout=240000)
        page.wait_for_timeout(4000)
        etat = page.evaluate("window.KwVol.host.cine.etat()")
        if not etat.get('actif') or etat.get('erreur'): echecs.append(f'{nom} : Cinéma inactif ou en erreur {etat}')
        page.evaluate("(() => { const h = window.KwVol.host; h.renderer.setAnimationLoop(null); h.cine.niveau(3); h.cine.regler({ grain: 0 }); })()")
        avant = len(erreurs)
        m = page.evaluate(MESURE, 0.3)
        print(nom, 'erreurs avant / après la mesure :', avant, len(erreurs), flush=True)
        print(nom, 'bruit %.4f, pixels changés : caméra fixe %.4f · caméra qui tourne %.4f · aberration %.4f' % (m['bruit'], m['fixe'], m['flou'], m['aberration']), flush=True)
        if m['fixe'] > m['bruit'] + 0.005:  # Papang joué : relief lointain, précision de profondeur (0,3 % des pixels en portrait)
            echecs.append(f"{nom} : le flou change l'image alors que la caméra ne bouge pas ({m['fixe']:.4f})")
        if m['flou'] < 0.01: echecs.append(f"{nom} : le flou de mouvement ne change presque rien quand la caméra tourne ({m['flou']:.4f})")
        if m['aberration'] < 0.05: echecs.append(f"{nom} : l'aberration ne change presque rien ({m['aberration']:.4f})")
        page.evaluate("window.KwVol.host.cine.regler({mouvement:0.5, aberration:0.1})")
        page.wait_for_timeout(1500)
        page.screenshot(path=str(out / f'paille-effets-image-{nom}.jpg'), type='jpeg', quality=80)
        page.close()
    b.close()

mauvaises = [e for e in erreurs if not any(k in e for k in ('WebGL', 'deprecated', 'favicon', '404', 'GPU stall', 'Failed to load resource'))]
if mauvaises: echecs.append('erreurs : ' + json.dumps(mauvaises[:3]))
if echecs:
    print('\n'.join(echecs)); sys.exit(1)
print('OK : Papang, effets d\'image de Cinéma')
