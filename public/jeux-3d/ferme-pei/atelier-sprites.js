// =====================================================================
// Fèrm Péi · objets rendus par l'Atelier d'iakwfx (v4.0 : letchi ; v4.1 : toute la végétation)
// Actif seulement avec ?atelier=1 (ou localStorage kwfx-atelier = 1) : le jeu publié ne change pas sans cela.
// L'Atelier fabrique le letchi en 3D (peau à plaques, occlusion cuite), on le photographie une fois en vue de trois quarts
// de dessus, avec un contour brun comme les dessins du jeu, puis le dessin du fruit (icône et fruits des arbres) est remplacé.
// Si quelque chose manque (WebGL, three, Atelier), rien ne change : le dessin d'origine reste.
// =====================================================================
import * as D from './dessin.js';

const actif = () => /[?&]atelier=1/.test(location.search) || (() => { try { return localStorage.getItem('kwfx-atelier') === '1'; } catch (e) { return false; } })();

async function photographier(THREE, objet, taille = 256) {
  const rendu = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  rendu.setPixelRatio(1); rendu.setSize(taille, taille, false); rendu.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x7a5a48, 1.9));
  const soleil = new THREE.DirectionalLight(0xffffff, 2.2); soleil.position.set(-2.5, 4, 3); scene.add(soleil);
  scene.add(objet);
  // contour : coque inversée brune (même teinte que le trait des dessins du jeu)
  const contours = [];
  objet.traverse(m => { if (m.isMesh && m.geometry) { const o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0x594535, side: THREE.BackSide })); o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.copy(m.scale).multiplyScalar(1.05); contours.push([m, o]); } });
  contours.forEach(([m, o]) => m.parent.add(o));
  const boite = new THREE.Box3().setFromObject(objet), centre = boite.getCenter(new THREE.Vector3()), dim = boite.getSize(new THREE.Vector3());
  const r = Math.max(dim.x, dim.y, dim.z) * 0.62;
  const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.01, 100);
  const el = 35 * Math.PI / 180, dist = 10; cam.position.set(centre.x, centre.y + Math.sin(el) * dist, centre.z + Math.cos(el) * dist); cam.lookAt(centre);
  rendu.render(scene, cam);
  const cv = document.createElement('canvas'); cv.width = cv.height = taille; cv.getContext('2d').drawImage(rendu.domElement, 0, 0);
  contours.forEach(([, o]) => { o.parent.remove(o); o.material.dispose(); });
  rendu.dispose(); if (rendu.forceContextLoss) rendu.forceContextLoss();
  return cv;
}

// ---------------------------------------------------------------- la végétation (recettes 'plante', 'arbre', 'herbe' de la flore)
const CLASSES = { plante: { taille: 160, R: 0.95, cy: 0.42, ep: 2.4 }, arbre: { taille: 352, R: 2.0, cy: 0.8, ep: 3.8 }, herbe: { taille: 128, R: 0.5, cy: 0.12, ep: 1.8 }, zerbaz: { taille: 256, R: 0.75, cy: 0.12, ep: 2.4 } };
const ELEV = 35 * Math.PI / 180;

function contourer(cv, ep) {
  const w = cv.width, h = cv.height, sil = document.createElement('canvas'); sil.width = w; sil.height = h;
  const s = sil.getContext('2d'); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#594535'; s.fillRect(0, 0, w, h);
  const out = document.createElement('canvas'); out.width = w; out.height = h; const c = out.getContext('2d');
  for (let a = 0; a < 12; a++) c.drawImage(sil, Math.cos(a / 12 * Math.PI * 2) * ep, Math.sin(a / 12 * Math.PI * 2) * ep);
  c.drawImage(cv, 0, 0); return out;
}

// on ne garde que le rectangle utile : moins de pixels à dessiner à chaque image, moins de mémoire
function rogner(sp) {
  const cv = sp.cv, w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return sp; x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(cv, -x0, -y0);
  return { cv: out, ax: sp.ax - x0, ay: sp.ay - y0, ppu: sp.ppu };
}

function Studio(THREE) {
  const rendu = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); rendu.setPixelRatio(1); rendu.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a7a5a, 1.7));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.9); soleil.position.set(-1.5, 3, 2); scene.add(soleil);
  return {
    photo(objet, cl) {
      rendu.setSize(cl.taille, cl.taille, false); scene.add(objet);
      const cam = new THREE.OrthographicCamera(-cl.R, cl.R, cl.R, -cl.R, 0.01, 100), cible = new THREE.Vector3(0, cl.cy, 0);
      cam.position.set(0, cl.cy + Math.sin(ELEV) * 10, Math.cos(ELEV) * 10); cam.lookAt(cible); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      rendu.render(scene, cam);
      const o = new THREE.Vector3(0, 0, 0).project(cam), cv = document.createElement('canvas'); cv.width = cv.height = cl.taille; cv.getContext('2d').drawImage(rendu.domElement, 0, 0);
      scene.remove(objet); objet.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
      return rogner({ cv: contourer(cv, cl.ep), ax: (o.x + 1) / 2 * cl.taille, ay: (1 - o.y) / 2 * cl.taille, ppu: cl.taille / (2 * cl.R) });
    },
    fin() { rendu.dispose(); if (rendu.forceContextLoss) rendu.forceContextLoss(); }
  };
}

function travaux(flore) {
  const L = [], p = (cle, recette, graine, reglages, cl) => L.push({ cle, recette, graine, reglages, cl });
  for (let v = 0; v < 2; v++) p('p:pousse:-1:' + v, 'arbre', 3 + v, { type: 'pousse' }, 'plante');
  for (let b = 0; b <= 4; b++) p('h:' + b, 'herbe', 5, { g: b / 4 }, 'herbe');
  p('z', 'herbe', 9, { zerbaz: true }, 'zerbaz');
  const deux = ['cocotier', 'manguier', 'filao', 'buisson', 'bananier'];
  for (const t of Object.keys(flore.arbres)) for (let v = 0; v < (deux.includes(t) ? 2 : 1); v++) p('a:' + t + ':' + v, 'arbre', 11 + v * 7, { type: t }, 'arbre');
  for (const st of [3, 2, 1, 0]) for (const id of Object.keys(flore.especes)) for (let v = 0; v < (st >= 2 ? 2 : 1); v++) p('p:' + id + ':' + st + ':' + v, 'plante', 2 + v * 5 + st, flore.reglagesPlante(id, st), 'plante');
  return L;
}

export async function brancherVegetation(IA, THREE) {
  const t0 = performance.now(), at = IA.atelier({ THREE }), flore = KwFX.atelier.flore;
  if (!flore) return 0;
  const studio = Studio(THREE); let n = 0, rate = 0;
  try {
    for (const j of travaux(flore)) {
      try { const obj = at.fabriquer(j.recette, { graine: j.graine, qualite: 1, reglages: j.reglages }); D.poserVegetation(j.cle, studio.photo(obj, CLASSES[j.cl])); n++; } catch (e) { rate++; }
      if (n % 4 === 0) await new Promise(r => setTimeout(r, 0));   // le jeu continue de tourner pendant la fabrication
    }
  } finally { studio.fin(); }
  window.kwFermeVegetation = { sprites: n, ratees: rate, ms: Math.round(performance.now() - t0) };
  return n;
}

export async function brancherAtelier(IA) {
  if (!actif()) return false;
  try {
    const THREE = await import('three');
    for (let i = 0; i < 100 && !(window.KwFX && KwFX.atelier && KwFX.atelier.flore && IA && IA.atelier); i++) await new Promise(r => setTimeout(r, 100));   // le chargeur de KwFX apporte l'Atelier et la flore
    if (!(window.KwFX && KwFX.atelier && IA && IA.atelier)) return false;
    const at = IA.atelier({ THREE });
    const letchi = at.fabriquer('letchi', { graine: 7, qualite: 2 });
    const cv = await photographier(THREE, letchi);
    D.surchargerObjet('letchi', cv);
    window.kwFermeAtelier = { note: letchi.userData.kwRapport && letchi.userData.kwRapport.apres, objets: ['letchi'] };
    if (KwFX.atelier.flore) await brancherVegetation(IA, THREE);
    return true;
  } catch (e) { console.warn('Fèrm Péi : Atelier non branché', e); return false; }
}
