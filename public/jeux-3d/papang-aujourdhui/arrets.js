// Arrêts de bus de Saint-Denis (26 décembre 2026, demande de KWélafé : « l'ingénieur routier s'occupe aussi des arrêts de bus, sans rien inventer »).
// Place : le GTFS du réseau Citalis (CINOR, transport.data.gouv.fr, Licence Ouverte 2.0), lu par outils/papang-aujourdhui/arrets_bus.py
// (donnees/arrets-bus.json). Poteau : le modèle « arret » de Voirie péi, fait dans Blender d'après les photos du Barachois (outils/voirie-blender/mobilier.py).
// Le GTFS dit où est l'arrêt, pas s'il a un abri : l'abri n'est posé que là où un relevé le montre (les zones de Voirie péi), jamais ailleurs.
// ?arrets=0 retire les poteaux. Longueurs en km.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { donnees } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';

export async function creerArrets({ sc, sol, chaussee, toitEn, cache = null, base = 'donnees/' }) {
  if (new URLSearchParams(location.search).get('arrets') === '0') return null;
  let D; try { D = await (await fetch(base + 'arrets-bus.json')).json(); } catch (e) { console.warn('arrets', e); return null; }
  const d = defiltrer(await donnees('routes/modeles/mobilier.png'));
  const scene = (await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), '')).scene;
  const nd = scene.getObjectByName('arret'); if (!nd) return null; nd.updateWorldMatrix(true, true);
  const parts = []; nd.traverse(o => { if (o.isMesh) parts.push({ g: o.geometry.clone().applyMatrix4(new T.Matrix4().copy(nd.matrixWorld).invert().multiply(o.matrixWorld)), m: o.material }); });
  // la place de chaque poteau : le point du GTFS, sorti de la chaussée vers le trottoir (jusqu'à 6 m), jamais sous un toit
  const P = [], CASES = new Map();
  for (const a of D.arrets) {
    if (cache && cache(a.x, a.z)) continue; // une zone de Voirie péi a ses propres arrêts relevés
    const nx = -a.dz * a.cote, nz = a.dx * a.cote; let x = a.x, z = a.z, ok = false;
    for (let g = 0; g <= .006; g += .0003) { const X = a.x + nx * g, Z = a.z + nz * g; if (!chaussee(X, Z, -.25) && !(toitEn(X, Z) > 0)) { x = X; z = Z; ok = true; break; } }
    if (!ok) continue;
    const tx = a.cote > 0 ? a.dx : -a.dx, tz = a.cote > 0 ? a.dz : -a.dz; // le bus roule à droite : il arrive dans ce sens, la plaque lui fait face
    P.push({ x, z, y: sol(x, z), r: Math.atan2(-tx, -tz), nom: a.nom });
    const k = Math.round(x / .02) + ',' + Math.round(z / .02); (CASES.get(k) || CASES.set(k, []).get(k)).push([x, z]);
  }
  const G = new T.Group(), M4 = new T.Matrix4(), Q = new T.Quaternion(), AY = new T.Vector3(0, 1, 0), V = new T.Vector3(), S = new T.Vector3(.001, .001, .001);
  for (const p of parts) {
    const im = new T.InstancedMesh(p.g, p.m, P.length); im.castShadow = true;
    P.forEach((q, i) => { Q.setFromAxisAngle(AY, q.r); M4.compose(V.set(q.x, q.y, q.z), Q, S); im.setMatrixAt(i, M4); });
    im.computeBoundingSphere(); G.add(im);
  }
  sc.add(G);
  return {
    groupe: G, compte: P.length, arrets: P,
    bute: (x, z) => { for (const [a, b] of CASES.get(Math.round(x / .02) + ',' + Math.round(z / .02)) || []) if (Math.hypot(x - a, z - b) < .00025) return true; return false; } // le poteau (7 cm) avec la marge du marcheur
  };
}
