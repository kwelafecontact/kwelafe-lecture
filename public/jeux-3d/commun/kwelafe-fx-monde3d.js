// =====================================================================
// KwFX Monde 3D v1.0 : brouillard exponentiel et de hauteur, niveaux de détail (LOD)
// Kwélafé Production · kwelafeproduction.com · module commun, 7 déc. 2026
//
//   import { brouillardHauteur, instancesParDistance, creerLOD } from '../commun/kwelafe-fx-monde3d.js';
//
//   brouillardHauteur(THREE, scene, { couleur: 0xcfe6f3, densite: 0.006, base: 0, decroissance: 0.05 });
//        // brouillard exponentiel (plus réaliste que le brouillard linéaire) qui s'épaissit dans les creux :
//        // densité effective = densite × exp(−decroissance × (hauteur − base)), hauteur en unités du monde.
//        // decroissance 0 : brouillard exponentiel simple. Se règle une fois par page, avant le premier rendu.
//   const arbres = instancesParDistance(THREE, { detail, simple, positions, rayon: 40, echelle: 1 });
//        // detail et simple : THREE.InstancedMesh de même capacité (simple peut être omis : les instances lointaines ne sont alors plus dessinées) ; positions : tableau de THREE.Matrix4
//        // chaque appel à arbres.maj(camera) (toutes les 10 images suffit) répartit les instances selon la distance
//   const lod = creerLOD(THREE, [[maillageDetail, 0], [maillageSimple, 40], [imposteur, 120]]);   // THREE.LOD standard
//
// Savoir rangé pour iakwfx : KwFX.iakwfx.savoirs (sujet « monde3d »)
// =====================================================================

const origines = new WeakMap();

/** Brouillard exponentiel avec décroissance en hauteur. Ne touche qu'aux matériaux qui utilisent le brouillard de la scène. */
export function brouillardHauteur(THREE, scene, o = {}) {
  const densite = o.densite ?? 0.006, base = o.base ?? 0, k = o.decroissance ?? 0;
  scene.fog = new THREE.FogExp2(o.couleur ?? 0xcfe6f3, densite);
  const C = THREE.ShaderChunk;
  if (!origines.has(C)) origines.set(C, { pv: C.fog_pars_vertex, v: C.fog_vertex, pf: C.fog_pars_fragment, f: C.fog_fragment });
  const src = origines.get(C);
  if (!k) { Object.assign(C, { fog_pars_vertex: src.pv, fog_vertex: src.v, fog_pars_fragment: src.pf, fog_fragment: src.f }); return scene.fog; }
  const f1 = n => Number(n).toFixed(6);
  C.fog_pars_vertex = src.pv.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogWY;');
  // hauteur monde = hauteur de la caméra + composante verticale monde du vecteur vue (colonne 1 de la matrice de vue)
  C.fog_vertex = src.v.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogWY = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );');
  C.fog_pars_fragment = src.pf.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogWY;');
  C.fog_fragment = src.f.replace('float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth * exp( - ' + f1(k) + ' * max( vFogWY - ' + f1(base) + ', 0.0 ) ) );');
  return scene.fog;
}

/** Deux jeux d'instances (détaillé / simple) ; chaque instance va dans l'un ou l'autre selon sa distance à la caméra. */
export function instancesParDistance(THREE, { detail, simple, positions, rayon = 40, hysteresis = 0.15 }) {
  const n = positions.length, etat = new Uint8Array(n);   // 0 = détaillé, 1 = simple
  const p = new THREE.Vector3(), r2 = rayon * rayon, haut = r2 * (1 + hysteresis) ** 2, bas = r2 * (1 - hysteresis) ** 2;
  let compte = { detail: 0, simple: 0 };
  function maj(camera) {
    const cp = camera.position; let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      p.setFromMatrixPosition(positions[i]);
      const d2 = p.distanceToSquared(cp);
      // hystérésis : une instance ne change de niveau que si elle dépasse nettement le seuil (évite le clignotement)
      if (etat[i] === 0 && d2 > haut) etat[i] = 1; else if (etat[i] === 1 && d2 < bas) etat[i] = 0;
      if (etat[i] === 0) detail.setMatrixAt(a++, positions[i]); else if (simple) simple.setMatrixAt(b++, positions[i]); else b++;   // sans « simple » : l'instance lointaine n'est pas dessinée
    }
    detail.count = a; detail.instanceMatrix.needsUpdate = true;
    if (simple) { simple.count = b; simple.instanceMatrix.needsUpdate = true; }
    compte = { detail: a, simple: b };
    return compte;
  }
  return { maj, get compte() { return compte; } };
}

/** THREE.LOD standard : niveaux = [[objet, distanceMin], ...] triés par distance croissante. */
export function creerLOD(THREE, niveaux) {
  const lod = new THREE.LOD();
  niveaux.slice().sort((x, y) => x[1] - y[1]).forEach(([objet, d]) => lod.addLevel(objet, d));
  return lod;
}

export const savoir = {
  sujet: 'monde3d', version: '1.0', date: '2026-12-07',
  resume: 'Brouillard exponentiel et de hauteur, instances à deux niveaux de détail, LOD standard.',
  regles: [
    'Le brouillard linéaire donne une coupure nette ; l\'exponentiel s\'épaissit en douceur, et la hauteur épaissit les creux (vallées, cirques).',
    'Régler le brouillard une fois, avant le premier rendu : les shaders se compilent avec la valeur.',
    'LOD : toujours une hystérésis, sinon les objets clignotent à la limite.',
    'Les niveaux de détail se mesurent : comparer images/s et nombre de triangles avant/après.',
  ],
  sources: [{ titre: 'GPU Gems, Fog Polygon Volumes / Unity, Exponential Height Fog (idée)', url: 'https://docs.unrealengine.com/5.0/en-US/exponential-height-fog-in-unreal-engine/' }],
};

// s'inscrit au registre de savoirs d'iakwfx (chargé avant ou après ce module)
if (typeof globalThis !== 'undefined') {
  savoir.moduleNom = 'kwelafe-fx-monde3d.js';
  globalThis.KwFX_MONDE3D = { savoir, brouillardHauteur, instancesParDistance, creerLOD };
  if (globalThis.KwFX_SAVOIRS) globalThis.KwFX_SAVOIRS.ajouter(savoir, globalThis.KwFX_MONDE3D);
}
