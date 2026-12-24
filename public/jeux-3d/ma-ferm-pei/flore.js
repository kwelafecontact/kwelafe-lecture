// Ma fèrm péi · Kwélafé Production : flore, kaz et fleurs issues des labos du Directeur d'effets.
// Arbres (manguier, letchi, vacoa, cocotier, tamarin) et fleurs (hibiscus, bougainvillier, ixora…) : modèles Blender allégés des labos (positions int16, normales int8, couleurs uint8, base64).
// Kaz créole : Kaz-Creole-Photorealistic-V3.glb. Fleurs de jardin : hortensia, rose Édouard, oiseau de paradis (flore3d-labo).
// Si un fichier .glb ne se charge pas, la kaz procédurale de modeles.js reste en place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ARBRES3D } from './arbres3d-data.js';
import { FLEURS3D } from './fleurs3d-data.js';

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

  // les arbres proches : le modèle allégé tout de suite, puis celui de la réserve commune (labo Plante 3D) dès qu'il est lu
  pres(nom, liste) { (this.proches = this.proches || []).push({ nom, liste, ancien: this.instances(ARBRES3D[nom], liste) }); }
  async vraisArbres(R) {
    this.reserve = R; const clair = new THREE.Color(1.32, 1.32, 1.2);          // le feuillage de la réserve est réglé pour une lumière de labo, plus forte que celle du jeu
    await Promise.all(this.proches.map(async q => {
      const P = await R.plante(q.nom), im = P.rang(q.liste.map(([x, z, H, r]) => [x, this.h(x, z) - 0.02, z, H / P.info.haut, r]), 'b'); q.liste.forEach((l, i) => im.setColorAt(i, clair));
      im.frustumCulled = false; this.m.scene.add(im); this.m.scene.remove(q.ancien); this.groupes = this.groupes.filter(g => g !== q.ancien); q.ancien.geometry.dispose();
    }));
  }

  construire() {
    const R = this.alea(31);
    // arbres autour de la ferme (hauteurs en unités du jeu : une parcelle fait 2)
    this.instances(ARBRES3D.cocotier, [[-4.5, 9.4, 4.6, 0.3], [3.5, 10.4, 4.2, 1.1], [8.8, 9.8, 4.8, 2.0], [-12, 5, 4.4, 0.7], [-16, 11, 5.0, 2.4], [15, -1, 4.6, 1.7], [14.5, 12, 4.3, 0.2]]);
    this.pres('manguier', [[-17, -2, 3.8, 0.4], [-8, -13.5, 3.9, 1.6], [15.5, -5, 3.6, 2.2], [-13, 14, 3.7, 3.0], [-1, 16, 3.4, 0.9], [4.8, -11.5, 3.5, 2.6]]);
    this.pres('letchi', [[-16, -7, 3.4, 1.0], [8, -13, 3.3, 2.0], [17, 3, 3.5, 0.5], [12, 15, 3.2, 1.8], [-3.2, -12, 3.1, 0.2]]);
    this.pres('vacoa', [[-15.4, -9, 2.8, 0.4], [14, -9.5, 2.9, 1.3], [-9.5, 11.5, 2.6, 2.0], [9.5, 11.8, 2.5, 0.8], [2.4, -12.5, 2.4, 3.1]]);
    // collines boisées au fond et sur les côtés : tamarins des Hauts, manguiers, vacoas
    const L = { tamarin: [], manguier: [], vacoa: [] }, Rb = this.alea(77), noms = ['tamarin', 'manguier', 'tamarin', 'vacoa'];
    for (let k = 0; k < 64; k++) {
      const u = 17 + Rb() * 24, v = (Rb() - 0.5) * 70, x = (-u + v) / Math.SQRT2, z = (-u - v) / Math.SQRT2;
      if (Math.abs(v) < 4 && u < 22) continue;
      const nom = noms[k % 4]; L[nom].push([x, z, nom === 'tamarin' ? 4.6 + Rb() * 1.6 : nom === 'manguier' ? 3.6 + Rb() * 1.0 : 2.8 + Rb() * 0.8, Rb() * 6.28]);
    }
    Object.keys(L).forEach(n => this.instances(ARBRES3D[n], L[n]));
    // massifs de fleurs : jardin de la kaz, bords des chemins, enclos
    const F = { hibiscus: [], bougainvillier: [], ixora: [], laurierrose: [], flamboyant: [], ambaville: [], pervenche: [] };
    const pose = (nom, x, z, h) => F[nom].push([x, z, h * (0.85 + R() * 0.3), R() * 6.28]);
    [[-5.2, 8.2], [5.2, 8.3], [-13.5, 8], [-10, 4.3]].forEach(([x, z]) => { pose('hibiscus', x, z, 1.5); pose('hibiscus', x + 0.8, z + 0.4, 1.1); });
    [[-2.2, 8.4], [8.8, -7.8], [13, 0.5]].forEach(([x, z]) => { pose('bougainvillier', x, z, 1.8); pose('bougainvillier', x - 0.9, z + 0.6, 1.2); });
    [[3.5, -6.9], [-4.5, -6.8], [-8, -9]].forEach(([x, z]) => { pose('ixora', x, z, 1.1); pose('ixora', x + 0.7, z - 0.3, 0.9); pose('ixora', x - 0.6, z + 0.5, 1.0); });
    [[-3.5, -6.8], [2.4, -6.7], [9.6, 8.6]].forEach(([x, z]) => pose('laurierrose', x, z, 1.7));
    [[-6.2, 7.2], [6.4, 7.1], [-11.4, 6.5]].forEach(([x, z]) => { pose('ambaville', x, z, 1.5); });
    pose('flamboyant', 12.4, -3.4, 3.4); pose('flamboyant', -11, 10, 3.0); pose('flamboyant', 3.2, 12.4, 3.2);
    for (let k = 0; k < 18; k++) pose('pervenche', -5.4 + k * 0.72, 7.55, 0.5);
    Object.keys(F).forEach(n => { if (F[n].length) this.instances(FLEURS3D[n], F[n]); });
  }

  // GLB de la kaz et des fleurs de jardin ; renvoie true si la kaz a pu être posée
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
    // fleurs de jardin : hortensia, rose Édouard, oiseau de paradis (flore3d-labo)
    const jardin = [['hortensia', [[-3.6, -6.4, 1.1], [1.9, -6.5, 1.0], [-5.6, -7.6, 0.9]]], ['rose-edouard-jeu', [[-2.6, -6.2, 0.9], [0.6, -6.3, 0.9], [4.2, -7.0, 0.8]]], ['oiseau-de-paradis', [[-6.4, -6.2, 1.3], [3.0, -6.0, 1.2]]]];
    for (const [nom, pts] of jardin) {
      try {
        const g = await tout('modeles/' + nom + '.glb'), box = new THREE.Box3().setFromObject(g.scene), hh = box.getSize(new THREE.Vector3()).y || 1;
        pts.forEach(([x, z, h], i) => {
          const o = i === 0 ? g.scene : g.scene.clone(true), s = h / hh; o.scale.setScalar(s); o.position.set(x - (box.min.x + box.max.x) / 2 * s, this.h(x, z) - box.min.y * s, z - (box.min.z + box.max.z) / 2 * s); o.rotation.y = i * 1.9;
          o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material.side = THREE.DoubleSide; } }); this.m.scene.add(o);
        });
      } catch (e) { console.warn('Fleur 3D indisponible : ' + nom, e); }
    }
    return kazOk;
  }
}
