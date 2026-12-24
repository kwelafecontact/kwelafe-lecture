// Ma fèrm péi · Kwélafé Production : flore, kaz et fleurs issues des labos du Directeur d'effets.
// Arbres proches (manguier, letchi, vacoa) : ceux de la réserve commune, en 3D. Cocotiers, arbres des collines, massifs de fleurs, bords de la mare et herbes à défricher : photos des plantes du labo Plante 3D et du Potager (arbres-donnees.js).
// ?photos=0, ou une image absente : anciens arbres et fleurs allégés (arbres3d-data.js, fleurs3d-data.js, lus seulement dans ce cas).
// Kaz créole : Kaz-Creole-Photorealistic-V3.glb.
// Si un fichier .glb ne se charge pas, la kaz procédurale de modeles.js reste en place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Champ, actif } from './cultures.js';
import { PLANCHE, POINTS, HAUT, PHOTOS } from './arbres-donnees.js';

// une plante sans ancien dessin à son nom : celui qui la remplace si les photos manquent (rien pour les autres)
const ANCIENS = { hortensia: 'hibiscus', rose: 'laurierrose', montbretia: 'ixora', agapanthe: 'pervenche' };
const HERBES = ['eleusine', 'bidens', 'cyperus', 'ageratum'];

const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function geoDonnees(D) {
  const P = new Int16Array(b64(D.pos).buffer), N = new Int8Array(b64(D.nor).buffer), C = b64(D.col), I = new Uint16Array(b64(D.idx).buffer);
  const pos = new Float32Array(P.length), nor = new Float32Array(N.length), col = new Float32Array(C.length);
  for (let i = 0; i < P.length; i++) pos[i] = P[i] / 20000;
  for (let i = 0; i < N.length; i++) nor[i] = N[i] / 127;
  for (let i = 0; i < C.length; i++) col[i] = Math.pow(C[i] / 255, 2.2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.3);
  return g;
}

// positions : [x, z, hauteur voulue en unités du jeu, rotation]
export class Flore {
  constructor(monde, hauteur, alea) { this.m = monde; this.h = hauteur; this.alea = alea; this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }); this.groupes = []; this.vent = { value: 0 }; }

  instances(donnees, liste, cap) {
    const g = geoDonnees(donnees), im = new THREE.InstancedMesh(g, this.mat, Math.max(1, liste.length));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0);
    liste.forEach(([x, z, H, r], i) => { q.setFromAxisAngle(y, r || 0); s.set(H, H, H); p.set(x, this.h(x, z) - 0.02, z); m4.compose(p, q, s); im.setMatrixAt(i, m4); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; this.m.scene.add(im); this.groupes.push(im); return im;
  }

  // un groupe d'arbres : [espèce, liste, vrai] ; vrai = en 3D depuis la réserve, sinon en photo
  arbres(nom, liste, proche = false) { (this.bois = this.bois || []).push({ nom, liste, proche }); }
  async anciens(B) { const [{ ARBRES3D }, { FLEURS3D }] = await Promise.all([import('./arbres3d-data.js'), import('./fleurs3d-data.js')]); B.forEach(q => { const nom = ANCIENS[q.nom] || q.nom, D = ARBRES3D[nom] || FLEURS3D[nom]; if (D) this.instances(D, q.liste); }); }
  /** R : la réserve commune, ou null. Rend vrai si tous les arbres sont ceux du Directeur d'effets. */
  async vraisArbres(R) {
    const manque = []; this.reserve = R; const clair = new THREE.Color(1.32, 1.32, 1.2);          // le feuillage de la réserve est réglé pour une lumière de labo, plus forte que celle du jeu
    await Promise.all(this.bois.filter(q => q.proche).map(async q => { try {
      if (!R) throw new Error('réserve absente');
      const P = await R.plante(q.nom), im = P.rang(q.liste.map(([x, z, H, r]) => [x, this.h(x, z) - 0.02, z, H / P.info.haut, r]), 'b'); q.liste.forEach((l, i) => im.setColorAt(i, clair));
      im.frustumCulled = false; this.m.scene.add(im);
    } catch (e) { manque.push(q); } }));
    const loin = this.bois.filter(q => !q.proche), n = loin.reduce((a, q) => a + q.liste.length, 0);
    try {
      const F = this.photos = await new Champ(this.m.scene, { nom: 'arbres', taille: PLANCHE, max: n + 180 }).charger();
      loin.forEach(q => q.liste.forEach(([x, z, H, r], i) => F.planter(q.nom + i, PHOTOS[q.nom + '-' + i % 2], H / HAUT[q.nom] / POINTS, x, this.h(x, z) - 0.02, z, (r || 0) * 5 + i, q.nom === 'cocotier' ? 0.8 : 0.35)));
    } catch (e) { manque.push(...loin); }
    if (manque.length) { if (actif) console.warn('Arbres allégés (repli) : ' + manque.map(q => q.nom).join(', ')); await this.anciens(manque); }
    return !manque.length;
  }

  construire() {
    const R = this.alea(31);
    // arbres autour de la ferme (hauteurs en unités du jeu : une parcelle fait 2)
    this.arbres('cocotier', [[-4.5, 9.4, 4.6, 0.3], [3.5, 10.4, 4.2, 1.1], [8.8, 9.8, 4.8, 2.0], [-12, 5, 4.4, 0.7], [-16, 11, 5.0, 2.4], [15, -1, 4.6, 1.7]]);
    this.arbres('manguier', [[-17, -2, 3.8, 0.4], [-8, -13.5, 3.9, 1.6], [16.8, -5, 3.6, 2.2], [-13, 14, 3.7, 3.0], [-1, 16, 3.4, 0.9], [4.8, -11.5, 3.5, 2.6]], true);
    this.arbres('letchi', [[-16, -7, 3.4, 1.0], [8, -13, 3.3, 2.0], [17, 3, 3.5, 0.5], [18, -8, 3.2, 1.8], [-3.2, -12, 3.1, 0.2]], true);
    this.arbres('vacoa', [[-15.4, -9, 2.8, 0.4], [14, -9.5, 2.9, 1.3], [-9.5, 11.5, 2.6, 2.0], [9.5, 11.8, 2.5, 0.8], [2.4, -12.5, 2.4, 3.1]], true);
    // collines boisées au fond et sur les côtés : tamarins des Hauts, manguiers, vacoas
    const L = { tamarin: [], manguier: [], vacoa: [] }, Rb = this.alea(77), noms = ['tamarin', 'manguier', 'tamarin', 'vacoa'];
    for (let k = 0; k < 64; k++) {
      const u = 17 + Rb() * 24, v = (Rb() - 0.5) * 70, x = (-u + v) / Math.SQRT2, z = (-u - v) / Math.SQRT2;
      if (Math.abs(v) < 4 && u < 22) continue;
      const nom = noms[k % 4]; L[nom].push([x, z, nom === 'tamarin' ? 4.6 + Rb() * 1.6 : nom === 'manguier' ? 3.6 + Rb() * 1.0 : 2.8 + Rb() * 0.8, Rb() * 6.28]);
    }
    Object.keys(L).forEach(n => this.arbres(n, L[n]));
    // massifs de fleurs : jardin de la kaz, bords des chemins, enclos ; songes et arums au bord de la mare
    const F = {}, pose = (nom, x, z, h) => (F[nom] = F[nom] || []).push([x, z, h * (0.88 + R() * 0.24), R() * 6.28]);
    [[-5.2, 8.2], [5.2, 8.3], [-13.5, 7.4], [-10.4, 4.3]].forEach(([x, z]) => { pose('hortensia', x, z, 1.25); pose('hortensia', x + 0.95, z + 0.5, 1.0); });
    [[-2.2, 8.6], [8.9, -8.2], [13.6, 0.5]].forEach(([x, z]) => { pose('bougainvillier', x, z, 1.8); pose('bougainvillier', x - 0.9, z + 0.6, 1.2); });
    [[3.4, -6.4], [-4.6, -6.6], [-8.4, -9]].forEach(([x, z]) => { pose('montbretia', x, z, 0.95); pose('montbretia', x + 0.6, z - 0.3, 0.8); pose('montbretia', x - 0.5, z + 0.4, 0.85); });
    [[-3.6, -6.5], [1.9, -6.5], [-5.6, -7.6]].forEach(([x, z]) => pose('hortensia', x, z, 1.0));
    [[-2.7, -6.2], [0.7, -6.2], [8.9, 9.2]].forEach(([x, z]) => pose('rose', x, z, 1.05));
    [[-6.6, -6.3], [2.8, -6.0], [-14.8, 0.6]].forEach(([x, z]) => pose('oiseauparadis', x, z, 1.15));
    [[-6.2, 8.4], [6.6, 8.2], [-12.2, 6.2]].forEach(([x, z]) => pose('ambaville', x, z, 1.35));
    pose('flamboyant', 12.1, -8.3, 2.1); pose('flamboyant', -12.4, 11.2, 1.9); pose('flamboyant', 2.6, 13, 2.0);
    for (let k = 0; k < 15; k++) if (k !== 3 && k !== 4 && k !== 11 && k !== 12) pose('agapanthe', -5.6 + k * 0.9, 7.85, 0.75);
    [[8.2, 3.6, 1.2], [9.0, 2.6, 1.3], [10.4, 2.1, 1.25], [7.75, 4.9, 1.0]].forEach(l => pose('songe', ...l)); [[11.7, 2.25, 0.8], [13.3, 3.4, 0.75], [13.85, 5.0, 0.7], [9.7, 2.0, 0.8]].forEach(l => pose('arum', ...l));
    Object.keys(F).forEach(n => this.arbres(n, F[n]));
  }
  /** Les herbes d'une parcelle à défricher (eleusine, bidens, cyperus, ageratum) : neuf touffes, jamais deux parcelles pareilles. */
  herbes(F, i, o, la) {
    for (let k = 0; k < 9; k++) {
      const cle = 'herbe' + i + '-' + k; if (!la) { F.lits.delete(cle); continue; } const h = Math.sin((i * 9 + k + 1) * 12.9898) * 43758.5453, u = h - Math.floor(h), nom = HERBES[(i + k * 3 + (u > 0.5 ? 1 : 0)) % 4];
      F.planter(cle, PHOTOS[nom + '-' + (k + i) % 2], (0.8 + 0.4 * u) / POINTS, o.x + ((k % 3) - 1) * 0.66 + (u - 0.5) * 0.26, 0.09, o.z + (Math.floor(k / 3) - 1) * 0.66 + (u * 7 % 1 - 0.5) * 0.26, u * 6 + i, 0.9);
    }
  }

  // GLB de la kaz ; renvoie true si la kaz a pu être posée
  async charger(base, surKaz) {
    const gl = new GLTFLoader(), tout = b => new Promise((ok, ko) => gl.load(base + b, ok, undefined, ko));
    let kazOk = false;
    try {
      const k = await tout('modeles/Kaz-Creole-Photorealistic-V3.glb'), o = k.scene;
      const box = new THREE.Box3().setFromObject(o), taille = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const large = Math.max(taille.x, taille.z), s = 6.2 / large;
      o.scale.setScalar(s); o.position.set(-c.x * s - 1, -box.min.y * s, -c.z * s - 9.2);
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.side = THREE.DoubleSide; if (m.material.map) m.material.map.anisotropy = 4; } } });
      this.kaz = o; this.m.scene.add(o); kazOk = true; this.kazInfo = { taille: taille.toArray(), s };
    } catch (e) { console.warn('Kaz 3D indisponible, kaz simple gardée', e); }
    if (surKaz) surKaz(kazOk);
    return kazOk;
  }
}
