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
// Ce qu'une photo prouve : entre elle et l'objet qu'elle montre, il n'y a ni mur ni plante. Les clôtures et les jardins du jeu sont imaginés : ils s'effacent dans ce couloir (29 déc. 2026, Saint-Benoît).
// Rend (x, z, marge en km) => vrai si le point est dans un couloir. Les données d'une ville qui n'a pas de `vues` ne changent rien.
export async function couloirsVus(base) {
  if (new URLSearchParams(location.search).get('mobilier') === '0') return () => false;
  const D = await fetch(base + 'mobilier-rue.json').then(r => r.json()).catch(() => null); if (!D || !D.vues) return () => false;
  const C = new Map(), P = .01; D.objets.forEach(([t, x, z], i) => { const [a, b] = D.vues[i], n = Math.hypot(x - a, z - b) || 1e-9, s = [a, b, x + (x - a) / n * .0006, z + (z - b) / n * .0006, D.modeles[t].l / 2000];
    for (let u = Math.floor((Math.min(s[0], s[2]) - .002) / P); u <= (Math.max(s[0], s[2]) + .002) / P; u++) for (let v = Math.floor((Math.min(s[1], s[3]) - .002) / P); v <= (Math.max(s[1], s[3]) + .002) / P; v++) { const k = u + ',' + v; (C.get(k) || C.set(k, []).get(k)).push(s); } });
  return (x, z, m) => { const L = C.get(Math.floor(x / P) + ',' + Math.floor(z / P)); if (L) for (const [a, b, c, d, l] of L) { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); if (Math.hypot(a + u * t - x, b + v * t - z) < l + m) return true; } return false; };
}
const MAX = 64; // exemplaires d'un même modèle dessinés à la fois : les plus proches
export async function creerMobilierRue({ sc, sol, libre, petit = false, tablette = false, base = 'donnees/' }) {
  if (new URLSearchParams(location.search).get('mobilier') === '0') return null;
  let D; try { D = await (await fetch(base + 'mobilier-rue.json')).json(); } catch (e) { console.warn('mobilier de rue', e); return null; }
  const R = petit ? .09 : tablette ? .14 : .22, MOD = {}, IMG = new Map(), CASES = new Map(), O = [], G = new T.Group(); sc.add(G);
  // Deux objets ne se traversent pas : rectangles tournés, 4 cm d'écart au moins (deux potelets d'une même rangée peuvent être proches, une barrière est longue et mince).
  const AXE = r => [Math.cos(r), -Math.sin(r), Math.sin(r), Math.cos(r)], loin2 = (a, b) => { const p = AXE(a.r), q = AXE(b.r), dx = b.x - a.x, dz = b.z - a.z; for (const [u, v] of [[p[0], p[1]], [p[2], p[3]], [q[0], q[1]], [q[2], q[3]]]) { const e = (o, k) => Math.abs(k[0] * u + k[1] * v) * o.l + Math.abs(k[2] * u + k[3] * v) * o.p; if (Math.abs(dx * u + dz * v) > e(a, p) + e(b, q) + .00004) return true; } return false; };
  const seul = o => { const i = Math.round(o.x / .02), j = Math.round(o.z / .02); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of CASES.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(q.x - o.x, q.z - o.z) < q.l + o.l + .0003 && !loin2(o, q)) return false; return true; };
  const place = o => { if (!libre(o.x, o.z)) return false; if (o.long) { const c = Math.cos(o.r) * o.l, s = Math.sin(o.r) * o.l; if (!libre(o.x + c, o.z - s) || !libre(o.x - c, o.z + s)) return false; } return seul(o); };
  // l'erreur du relevé (3 m environ) peut mettre un objet au bord de la chaussée ou dans un mur : on cherche la place libre la plus proche, 3 m au plus. Une rangée bouge d'un bloc, pour rester droite.
  const ECARTS = [[0, 0]]; for (let d = .0002; d <= .003; d += .0002) for (let a = 0; a < 6.28; a += .3927) ECARTS.push([Math.cos(a) * d, Math.sin(a) * d]);
  const poser = L => { let mieux = null, n = 0; for (const [u, v] of ECARTS) { let k = 0; for (const o of L) if (place({ ...o, x: o.x + u, z: o.z + v })) k++; if (k > n + (mieux ? L.length * .15 : 0) || (k === L.length && k > n)) { n = k; mieux = [u, v]; if (k === L.length) break; } }
    if (!mieux) return; for (const o of L) { const q = { ...o, x: o.x + mieux[0], z: o.z + mieux[1] }; if (!place(q)) continue; O.push(q); const k = Math.round(q.x / .02) + ',' + Math.round(q.z / .02); (CASES.get(k) || CASES.set(k, []).get(k)).push(q); } };
  // barrières du front de mer : les photos les montrent entre la promenade et la chaussée ; le GPS les met jusqu'à 8 m trop loin, on les recule vers la promenade (leur avant) jusqu'au bord de la rue
  const reculer = o => { const u = Math.sin(o.r), v = Math.cos(o.r); for (let d = 0; d <= .009; d += .0001) { const q = { ...o, x: o.x + u * d, z: o.z + v * d }; if (place(q)) return poser([q]); } };
  let rang = [], num = 0; const vider = () => { if (rang.length) poser(rang); rang = []; };
  for (const [t, X, Z, r, c, couv] of D.objets) { const m = D.modeles[t]; if (!m) continue; const o = { t, x: X, z: Z, r: r * Math.PI / 180, y: null, l: m.l / 2000, p: m.p / 2000, h: m.h, long: t.startsWith('barriere') || !!(D.bouts && m.l > 1.3), c: typeof c === 'string' ? [new T.Color(TEINTES[c]), new T.Color(TEINTES[couv])] : null }; // c : une teinte de cuve, ou le numéro d'une rangée, ou 0 : à reculer vers la promenade
    if (c === 0) { vider(); num = 0; reculer(o); } else if (typeof c === 'number') { if (c !== num) { vider(); num = c; } rang.push(o); } else { vider(); num = 0; poser([o]); } }
  vider();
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
    for (const o of O) { const d = Math.hypot(o.x - x, o.z - z); if (d < R && !(api.ote && api.ote(o.x, o.z))) (P[o.t] || (P[o.t] = [])).push([d, o]); }
    for (const t in D.modeles) { const L = MOD[t], q = P[t];
      if (!L) { if (q && L === undefined) { MOD[t] = null; modele(t).then(l => { MOD[t] = l; prets++; proches(px, pz, true); }).catch(e => console.warn('mobilier', t, e)); } continue; }
      const n = q ? Math.min(MAX, q.length) : 0; if (n) q.sort((a, b) => a[0] - b[0]);
      for (const im of L) { for (let i = 0; i < n; i++) { const o = q[i][1]; if (o.y === null) o.y = sol(o.x, o.z); Q.setFromAxisAngle(AY, o.r); im.setMatrixAt(i, M4.compose(V.set(o.x, o.y, o.z), Q, S)); if (im.instanceColor && o.c) im.setColorAt(i, o.c[im.userData.teinte]); } if (im.instanceColor) im.instanceColor.needsUpdate = true; im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; } }
  }
  const J = .00022; // la largeur du marcheur
  function bute(x, z) { const i = Math.round(x / .02), j = Math.round(z / .02);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of CASES.get((i + a) + ',' + (j + b)) || []) { if (api.ote && api.ote(o.x, o.z)) continue; const u = x - o.x, v = z - o.z, c = Math.cos(o.r), s = Math.sin(o.r); if (Math.abs(u * c - v * s) < o.l + J && Math.abs(u * s + v * c) < o.p + J) return true; }
    return false; }
  const api = { groupe: G, objets: O, compte: O.length, bute, proches, modeles: MOD, get prets() { return prets; } }; return api;
}
