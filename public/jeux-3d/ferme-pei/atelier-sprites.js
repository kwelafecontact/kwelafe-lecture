// =====================================================================
// Fèrm Péi · objets rendus par l'Atelier d'iakwfx (v4.0)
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

export async function brancherAtelier(IA) {
  if (!actif()) return false;
  try {
    const THREE = await import('three');
    for (let i = 0; i < 100 && !(window.KwFX && KwFX.atelier && IA && IA.atelier); i++) await new Promise(r => setTimeout(r, 100));   // le chargeur de KwFX apporte l'Atelier
    if (!(window.KwFX && KwFX.atelier && IA && IA.atelier)) return false;
    const at = IA.atelier({ THREE });
    const letchi = at.fabriquer('letchi', { graine: 7, qualite: 2 });
    const cv = await photographier(THREE, letchi);
    D.surchargerObjet('letchi', cv);
    window.kwFermeAtelier = { note: letchi.userData.kwRapport && letchi.userData.kwRapport.apres, objets: ['letchi'] };
    return true;
  } catch (e) { console.warn('Fèrm Péi : Atelier non branché', e); return false; }
}
