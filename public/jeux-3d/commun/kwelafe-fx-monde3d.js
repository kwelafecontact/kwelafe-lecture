// =====================================================================
// KwFX Monde 3D v1.0 : brouillard exponentiel et de hauteur, niveaux de détail (LOD)
// Kwélafé Production · kwelafeproduction.com · module commun, 7 déc. 2026
//
//   import { brouillardHauteur, instancesParDistance, creerLOD, rayonsLumiere } from '../commun/kwelafe-fx-monde3d.js';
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
  // chaque morceau doit être reconnu : sur une version de three dont le texte du brouillard diffère, on ne touche à rien (sinon le shader ne compile plus)
  const pv = src.pv.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogWY;');
  // hauteur monde = hauteur de la caméra + composante verticale monde du vecteur vue (colonne 1 de la matrice de vue)
  const v = src.v.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogWY = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );');
  const pf = src.pf.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogWY;');
  const f = src.f.replace('float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth * exp( - ' + f1(k) + ' * max( vFogWY - ' + f1(base) + ', 0.0 ) ) );');
  if (pv === src.pv || v === src.v || pf === src.pf || f === src.f) { scene.fog.userData = { hauteur: false }; return scene.fog; }
  C.fog_pars_vertex = pv; C.fog_vertex = v; C.fog_pars_fragment = pf; C.fog_fragment = f;
  scene.fog.userData = { hauteur: true };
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

/**
 * Rayons de lumière (« god rays ») en espace écran : flou radial vers le soleil, appliqué aux pixels très lumineux (le ciel, le disque
 * solaire), donc sans passe d'occlusion : peu coûteux, adapté au mobile. À poser AVANT le bloom et la sortie (tonemapping) du compositeur :
 *     const r = rayonsLumiere(THREE, ShaderPass, { force: 0.35, echantillons: 24 });  composer.addPass(r.pass);
 *     chaque image : r.maj(camera, directionVersLeSoleil);      r.pass.enabled = false  pour couper (palier de qualité).
 * Les rayons ne sont visibles que si le soleil est devant la caméra (ils s'éteignent en douceur quand il en sort).
 */
export function rayonsLumiere(THREE, ShaderPass, o = {}) {
  const N = Math.max(8, Math.min(48, Math.round(o.echantillons ?? 24)));
  const pass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, soleil: { value: new THREE.Vector2(0.5, 0.5) }, force: { value: o.force ?? 0.35 },
      seuil: { value: o.seuil ?? 1.6 }, densite: { value: o.densite ?? 0.9 }, decroissance: { value: o.decroissance ?? 0.95 }, teinte: { value: new THREE.Color(o.teinte ?? 0xffe2b0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 soleil; uniform float force, seuil, densite, decroissance; uniform vec3 teinte; varying vec2 vUv;
      void main(){
        vec4 base = texture2D(tDiffuse, vUv);
        if (force <= 0.001) { gl_FragColor = base; return; }
        vec2 d = (vUv - soleil) * (densite / float(${N}));
        vec2 uv = vUv; float poids = 1.0; vec3 acc = vec3(0.0);
        for (int i = 0; i < ${N}; i++) {
          uv -= d;
          vec3 c = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
          float l = max(max(c.r, c.g), c.b);
          acc += c * smoothstep(seuil, seuil + 1.2, l) * poids;
          poids *= decroissance;
        }
        gl_FragColor = vec4(base.rgb + acc * (force / float(${N})) * 0.9 * teinte, base.a);
      }`,
  });
  const v = new THREE.Vector3();
  function maj(camera, dirSoleil) {
    // position écran du soleil : point très lointain dans sa direction
    v.copy(camera.position).addScaledVector(dirSoleil, 1000).project(camera);
    const devant = v.z < 1;                                   // devant la caméra
    const bord = Math.max(Math.abs(v.x), Math.abs(v.y));      // 1 = au bord de l'écran
    const fondu = devant ? Math.max(0, Math.min(1, (2.2 - bord) / 1.2)) : 0;   // s'éteint quand le soleil sort du champ
    pass.uniforms.soleil.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    pass.uniforms.force.value = (o.force ?? 0.35) * fondu;
  }
  return { pass, maj };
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
    'Rayons de lumière : à poser avant le bloom et la sortie ACES (ils lisent la lumière brute) ; coupés dès le palier de qualité « sans halo ».',
    'Les niveaux de détail se mesurent : comparer images/s et nombre de triangles avant/après.',
  ],
  sources: [{ titre: 'GPU Gems, Fog Polygon Volumes / Unity, Exponential Height Fog (idée)', url: 'https://docs.unrealengine.com/5.0/en-US/exponential-height-fog-in-unreal-engine/' }],
};

// s'inscrit au registre de savoirs d'iakwfx (chargé avant ou après ce module)
if (typeof globalThis !== 'undefined') {
  savoir.moduleNom = 'kwelafe-fx-monde3d.js';
  globalThis.KwFX_MONDE3D = { savoir, brouillardHauteur, instancesParDistance, creerLOD, rayonsLumiere };
  if (globalThis.KwFX_SAVOIRS && typeof globalThis.KwFX_SAVOIRS.ajouter === 'function') globalThis.KwFX_SAVOIRS.ajouter(savoir, globalThis.KwFX_MONDE3D);
}
