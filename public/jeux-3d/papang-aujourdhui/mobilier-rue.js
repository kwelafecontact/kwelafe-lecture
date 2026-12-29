// Le petit mobilier des rues de Saint-Denis (29 décembre 2026, demande de KWélafé : poser dans Papang les objets du labo « Rue péi »).
// Place : relevée sur des photos de rue Panoramax en Licence Ouverte 2.0, en croisant plusieurs vues du même objet, puis relue à l'œil une par une
// (outils/papang-aujourdhui/mobilier_rue.py, donnees/mobilier-rue.json). Rien n'est posé par règle : pas de photo, pas d'objet.
// Modèles : jeux/voirie-labo/objets/<id>/jeu.glb, faits dans Blender, rangés dans rue-pei/ par ranger_mobilier.cjs. Un modèle n'est lu que lorsqu'on approche.
// Bacs : place du jour de la photo, ils roulent. ?mobilier=0 les retire. Longueurs en km.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { donnees } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';

// Couleur de la cuve et du couvercle d'un bac, lue sur sa photo : le modèle est gris à couvercle jaune, chaque exemplaire porte ses deux teintes.
const TEINTES = { gris: '#4b4f52', noir: '#2b2d30', clair: '#a9b3a0', argent: '#83898c', brun: '#6d4630', jaune: '#f1c71d', vert: '#1d4a3a', bleu: '#27508c', bordeaux: '#6b2030' };
const MAX = 48; // exemplaires d'un même modèle dessinés à la fois : les plus proches
export async function creerMobilierRue({ sc, sol, libre, petit = false, tablette = false, base = 'donnees/' }) {
  if (new URLSearchParams(location.search).get('mobilier') === '0') return null;
  let D; try { D = await (await fetch(base + 'mobilier-rue.json')).json(); } catch (e) { console.warn('mobilier de rue', e); return null; }
  const R = petit ? .09 : tablette ? .14 : .22, MOD = {}, IMG = new Map(), CASES = new Map(), O = [], G = new T.Group(); sc.add(G);
  for (const [t, X, Z, r, cuve, couv] of D.objets) {
    const m = D.modeles[t]; if (!m) continue; const seul = (x, z) => { const i = Math.round(x / .02), j = Math.round(z / .02); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of CASES.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(x - o.x, z - o.z) < (o.l + m.l / 2000) * .75) return false; return true; }; // deux objets ne se traversent pas
    const place = (x, z) => libre(x, z) && seul(x, z); let x = X, z = Z, ok = place(x, z);
    // l'erreur du relevé (3 m environ) peut mettre un objet au bord de la chaussée ou dans un mur : on cherche la place libre la plus proche, 3 m au plus
    for (let d = .0002; !ok && d <= .003; d += .0002) for (let a = 0; a < 6.28 && !ok; a += .3927) if (place(X + Math.cos(a) * d, Z + Math.sin(a) * d)) { x = X + Math.cos(a) * d; z = Z + Math.sin(a) * d; ok = true; }
    if (!ok) continue;
    const o = { t, x, z, r: r * Math.PI / 180, y: null, l: m.l / 2000, p: m.p / 2000, h: m.h, c: cuve ? [new T.Color(TEINTES[cuve]), new T.Color(TEINTES[couv])] : null }; O.push(o); const k = Math.round(x / .02) + ',' + Math.round(z / .02); (CASES.get(k) || CASES.set(k, []).get(k)).push(o);
  }
  async function modele(t) {
    const d = defiltrer(await donnees('rue-pei/' + t + '.png')), scene = (await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), '')).scene, L = []; scene.updateWorldMatrix(true, true);
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material;
      if (petit) m.normalMap = m.roughnessMap = m.metalnessMap = null; // sur téléphone, la couleur suffit
      for (const c of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) { const i = m[c]; if (!i || !i.name) continue; if (IMG.has(i.name)) { if (IMG.get(i.name) !== i) { i.dispose(); m[c] = IMG.get(i.name); } } else IMG.set(i.name, i); } // un même grain sert à plusieurs objets
      const im = new T.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), m, MAX); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; if (D.modeles[t].teinte && /pe-(gris|jaune)$/.test(m.name)) { im.userData.teinte = m.name.endsWith('gris') ? 0 : 1; m.color.set('#ffffff'); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3); } G.add(im); L.push(im); });
    return L;
  }
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), AY = new T.Vector3(0, 1, 0), V = new T.Vector3(), S = new T.Vector3(.001, .001, .001); let px = 1e9, pz = 1e9, prets = 0;
  function proches(x, z, force) { // la liste ne change que tous les 6 m
    if (!force && Math.hypot(x - px, z - pz) < .006) return; px = x; pz = z; const P = {};
    for (const o of O) { const d = Math.hypot(o.x - x, o.z - z); if (d < R) (P[o.t] || (P[o.t] = [])).push([d, o]); }
    for (const t in D.modeles) { const L = MOD[t], q = P[t];
      if (!L) { if (q && L === undefined) { MOD[t] = null; modele(t).then(l => { MOD[t] = l; prets++; proches(px, pz, true); }).catch(e => console.warn('mobilier', t, e)); } continue; }
      const n = q ? Math.min(MAX, q.length) : 0; if (n) q.sort((a, b) => a[0] - b[0]);
      for (const im of L) { for (let i = 0; i < n; i++) { const o = q[i][1]; if (o.y === null) o.y = sol(o.x, o.z); Q.setFromAxisAngle(AY, o.r); im.setMatrixAt(i, M4.compose(V.set(o.x, o.y, o.z), Q, S)); if (im.instanceColor && o.c) im.setColorAt(i, o.c[im.userData.teinte]); } if (im.instanceColor) im.instanceColor.needsUpdate = true; im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; } }
  }
  const J = .00022; // la largeur du marcheur
  function bute(x, z) { const i = Math.round(x / .02), j = Math.round(z / .02);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of CASES.get((i + a) + ',' + (j + b)) || []) { const u = x - o.x, v = z - o.z, c = Math.cos(o.r), s = Math.sin(o.r); if (Math.abs(u * c - v * s) < o.l + J && Math.abs(u * s + v * c) < o.p + J) return true; }
    return false; }
  return { groupe: G, objets: O, compte: O.length, bute, proches, modeles: MOD, get prets() { return prets; } };
}
