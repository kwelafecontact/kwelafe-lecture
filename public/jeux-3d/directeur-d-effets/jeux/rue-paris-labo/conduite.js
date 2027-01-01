/* Mode « Conduire » du labo Rue de Paris : vue derrière la voiture, guidage, mini-carte, passants et motos.
   La rue, ses bâtiments et sa pente sont ceux du labo (données réelles). Passants, motos et circulation sont imaginés.
   Commandes : glisser le doigt (haut : accélérer, bas : freiner, côtés : tourner) ou flèches du clavier. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const DEPART = -245, FIN = 112, PENTE = .0092, borne = (n, a, b) => Math.max(a, Math.min(b, n));
const BUTS = [[50, 'Musée Léon-Dierx'], [70, 'Rue Sainte-Marie'], [FIN, 'Rue de Paris, vers la montagne']];

export function conduite({ scene, cam, R, parc, autres, cacher, matiere, vetir }) {
  const S = { actif: false, x: DEPART, z: 2.1, v: 0, gaz: 7, volant: 0 }, gens = [], touches = new Set();
  let auto = null, carte = null, pose = null, suite = null;

  /* la suite de la rue vers le Barachois : les pièces modelées pour Papang, remises dans le repère du labo (outils/rue-paris/prolonger.py) */
  function sol(x0, x1, z0, z1, h, nom) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 5), 1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, PENTE * p.getX(i) + h);
    const m = new THREE.Mesh(g, matiere(nom)); m.receiveShadow = true; scene.add(m);
  }
  async function prolonger() {
    sol(-330, -95, -5.15, 4.15, -.04, 'SO_ENR');
    for (const [z0, z1] of [[-7.4, -5.15], [4.15, 7.4]]) sol(-330, -95, z0, z1, .09, 'SO_TRO');
    for (const z of [-5.15, 4.15]) sol(-330, -95, z - .16, z + .16, .11, 'PI_BOR');
    for (let x = -328; x < -98; x += 7) sol(x, x + 3, -.56, -.44, -.03, 'SO_BLA');
    sol(-345, 150, -70, 70, -.45, 'SO_HER');                       /* le sol sous tout le reste : plus de vide aux carrefours */
    const L = new GLTFLoader(), noms = await (await fetch('modeles/suite/liste.json')).json();
    for (const g of await Promise.all(noms.map(n => L.loadAsync('modeles/suite/' + n + '.glb')))) { vetir(g.scene); scene.add(g.scene); }
  }

  const css = document.createElement('style');
  css.textContent = `.cd{position:fixed;z-index:2;pointer-events:none;background:#fbf6ecf0;border-radius:14px;box-sizing:border-box}
#cdGuide{left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top));padding:8px 14px;text-align:center;white-space:nowrap;font-size:14px}#cdGuide b{font-size:19px;margin-right:8px}
#cdCarte{left:calc(12px + env(safe-area-inset-left));bottom:calc(80px + env(safe-area-inset-bottom));width:118px;height:118px;overflow:hidden;border:3px solid #fbf6ec}
#cdVit{right:calc(12px + env(safe-area-inset-right));bottom:calc(80px + env(safe-area-inset-bottom));padding:8px 14px;text-align:center;font-size:12px}#cdVit b{display:block;font-size:34px;line-height:1}
.cd[hidden],body.conduit #fiche,body.conduit #marcher,body.conduit #rouler,body.conduit #compare,body.conduit #lieu{display:none}`;
  document.head.append(css);
  const el = (balise, id) => { const e = document.createElement(balise); e.id = id; e.className = 'cd'; e.hidden = true; document.body.append(e); return e; };
  const guide = el('div', 'cdGuide'), mini = el('canvas', 'cdCarte'), vit = el('div', 'cdVit');
  mini.width = mini.height = 236;

  /* flèches bleues posées sur la chaussée, devant la voiture */
  const forme = new THREE.Shape([[0, .5], [.8, -.1], [.8, -.45], [0, .12], [-.8, -.45], [-.8, -.1]].map(p => new THREE.Vector2(...p)));
  const geo = new THREE.ShapeGeometry(forme); geo.scale(1.3, 1.5, 1); geo.rotateX(-Math.PI / 2); geo.rotateY(-Math.PI / 2);
  const bleu = new THREE.MeshBasicMaterial({ color: 0x1467ff, transparent: true, opacity: .95, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const fleches = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(geo, bleu); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });

  /* la mini-carte : la vraie scène vue du dessus, dessinée une seule fois */
  function fondDeCarte() {
    const W = 1200, H = 260, x0 = -300, x1 = 132, z0 = -48, z1 = 47, rt = new THREE.WebGLRenderTarget(W, H), c = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 1, 800);
    c.position.set((x0 + x1) / 2, 300, (z0 + z1) / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z);
    const brume = scene.fog, ciel = new THREE.AmbientLight(0xffffff, 2); scene.fog = null; scene.add(ciel);
    R.setRenderTarget(rt); R.clear(); R.render(scene, c); const p = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, p); R.setRenderTarget(null);
    scene.remove(ciel); scene.fog = brume; rt.dispose();
    const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'), im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4; for (let n = 0; n < 3; n++) im.data[i + n] = 60 + 195 * Math.pow(Math.min(1, p[j + n] / 255), .45); im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return { k, x0, z0, e: W / (x1 - x0) };
  }
  function dessinerCarte() {
    const g = mini.getContext('2d'), e = 2.6; g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, 236, 236); g.save();
    g.translate(118, 160); g.rotate(-Math.PI / 2); g.scale(e / carte.e, e / carte.e); g.translate(-(S.x - carte.x0) * carte.e, -(S.z - carte.z0) * carte.e); g.drawImage(carte.k, 0, 0);
    g.strokeStyle = '#2f7dff'; g.lineWidth = 9; g.beginPath(); g.moveTo((S.x - carte.x0) * carte.e, (S.z - carte.z0) * carte.e); g.lineTo((but()[0] - carte.x0) * carte.e, (2.1 - carte.z0) * carte.e); g.stroke(); g.restore();
    g.fillStyle = '#1d1a16'; g.beginPath(); g.moveTo(118, 145); g.lineTo(129, 172); g.lineTo(118, 165); g.lineTo(107, 172); g.fill();
  }
  const but = () => BUTS.find(b => b[0] > S.x + 2) || BUTS[BUTS.length - 1];

  function motos() {
    const P = parc(); if (!P) return;
    for (const [id, x, z, couleur] of [['moto-roadster', -40, 4.15, 'letchi'], ['moto-trail', -38.4, 4.15, 'kurkuma'], ['moto-roadster', -4, -5.05, 'large'], ['moto-trail', 27, 4.15, 'vetiver'], ['moto-roadster', 78, -5.05, 'zoizo']]) {
      const m = P.ajouter(id, { x, z, cap: Math.PI * .8, couleur }); m.y = PENTE * x - .06; m.bequille = 1;
    }
  }
  async function passants() {
    const K = window.KwFX_PERSONNAGES; if (!K) return;
    const API = K.installer({ THREE, GLTFLoader, MeshoptDecoder, scene, base: '../papang-aujourdhui/heroine/', peau: '../commun/peau/', sol: x => PENTE * x + .08 });
    const petit = Math.min(screen.width, screen.height) < 600, plan = [['jeune', -66, -6.6], ['gramoun', -38, 5.7], ['heroine', -14, -6.6], ['marchande', 8, 5.7], ['jeune', 22, 5.7], ['gramoun', 44, -6.6], ['heroine', 66, 5.7], ['marchande', 88, -6.6]];
    for (const [i, [qui, x, z]] of plan.slice(0, petit ? 4 : 8).entries()) {
      try { const p = API.creer({ qui, leger: true, position: [x, PENTE * x + .08, z], cap: Math.PI / 2 }); await p.pret; gens.push({ p, z, a: x - 7, b: x + 7, sens: i % 2 ? 1 : -1 }); } catch (e) { console.warn('passant', qui, e); }
    }
  }

  async function activer(oui) {
    if (oui === S.actif) return; S.actif = oui; document.body.classList.toggle('conduit', oui);
    for (const e of [guide, mini, vit]) e.hidden = !oui; for (const f of fleches) f.visible = oui;
    const P = parc();
    if (oui) {
      Object.assign(S, { x: DEPART, z: 2.1, v: 0, gaz: 7, volant: 0 }); pose = null;
      if (!suite) await (suite = prolonger());
      if (!auto && P) { auto = P.ajouter('compacte', { x: S.x, z: S.z, cap: Math.PI / 2, couleur: 'kurkuma' }); motos(); passants(); }
      if (!carte) { cacher(true); carte = fondDeCarte(); cacher(false); }
    }
    if (auto) auto.visible = oui;
  }

  function maj(dt) {
    for (const g of gens) { const p = g.p; if (!p.enMarche || !p.enMarche()) { g.sens = -g.sens; p.aller(g.sens > 0 ? g.b : g.a, g.z); } p.maj(dt); }
    if (!S.actif) return;
    const h = (touches.has('ArrowUp') ? 1 : 0) - (touches.has('ArrowDown') ? 1 : 0), d = (touches.has('ArrowRight') ? 1 : 0) - (touches.has('ArrowLeft') ? 1 : 0);
    S.gaz = borne(S.gaz + h * 8 * dt, 0, 14); const tourne = borne(S.volant + d, -1, 1);
    /* on freine derrière la voiture de devant plutôt que de la traverser */
    let max = S.gaz; for (const a of autres) { const ecart = a.x - S.x; if (ecart > 0 && ecart < 11 && Math.abs(a.z - S.z) < 1.9) max = Math.min(max, ecart < 5.5 ? 0 : a.s > 0 ? a.va || 0 : 0); }
    S.v += borne(max - S.v, -12 * dt, 3.5 * dt); S.x += S.v * dt; S.z = borne(S.z + tourne * Math.min(S.v, 7) * .42 * dt, -4.6, 3.8);
    if (S.x > FIN) { S.x = DEPART; pose = null; }
    if (auto) { Object.assign(auto, { x: S.x, z: S.z, y: PENTE * S.x - .06, cap: Math.PI / 2 - tourne * .16, braquage: -tourne * .35, frein: max < S.v - .1 ? 1 : 0 }); auto.tours += S.v * dt / .31; }
    const k = 1 - Math.exp(-dt * 5), haut = cam.aspect < 1 ? 2.9 : 2.35, recul = cam.aspect < 1 ? 7.4 : 6.2;
    pose = pose == null ? S.z : pose + (S.z - pose) * k;
    cam.position.set(S.x - recul, PENTE * (S.x - recul) + haut, pose); cam.lookAt(S.x + 5, PENTE * (S.x + 5) + .8, (pose + S.z) / 2);
    const [bx, nom] = but(), reste = Math.max(0, bx - S.x);
    fleches.forEach((f, i) => { const x = S.x + 4 + i * 3.2; f.visible = x < bx; f.position.set(x, PENTE * x + .03, 2.1 + (S.z - 2.1) * Math.max(0, 1 - i / 4)); });
    guide.innerHTML = '<b>↑ ' + Math.round(reste / 10) * 10 + ' m</b>' + nom; vit.innerHTML = '<b>' + Math.round(S.v * 3.6) + '</b>km/h';
    dessinerCarte();
  }

  addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && S.actif) { touches.add(e.key); e.preventDefault(); } });
  addEventListener('keyup', e => touches.delete(e.key));
  let depart = null; const zone = R.domElement;
  zone.addEventListener('pointerdown', e => { if (S.actif) depart = [e.clientX, e.clientY, S.gaz]; });
  zone.addEventListener('pointermove', e => { if (!depart || !S.actif) return; S.volant = borne((e.clientX - depart[0]) / 90, -1, 1); S.gaz = borne(depart[2] - (e.clientY - depart[1]) / 12, 0, 14); });
  for (const n of ['pointerup', 'pointercancel']) zone.addEventListener(n, () => { depart = null; S.volant = 0; });

  return { S, gens, activer, maj, get voiture() { return auto; } };
}
