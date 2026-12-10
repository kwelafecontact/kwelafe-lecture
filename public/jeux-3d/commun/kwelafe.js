// =====================================================================
// Kwélafé Production - socle commun des jeux web 3D
// Rendu PBR, ciel tropical, ombres douces, bloom, vignette, qualité auto,
// particules, petites animations, sons de synthèse (aucune voix),
// interface (écrans, scores, lien enflammé) et sauvegarde locale.
// =====================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { brouillardHauteur, rayonsLumiere } from './kwelafe-fx-monde3d.js';
import { GestionnairePerf, dprCible, appareil, journal, reveillerAudio, endormirAudio, afficherSecours, libererCanvas } from './performances.js';

export { THREE };

// Niveaux de détail automatiques : les objets de decor.js (champs de canne, flamboyants...) s'y inscrivent (référence faible),
// le socle appelle leur userData.majLOD(camera) toutes les 8 images. Aucun jeu n'a rien à brancher.
export const lodAuto = new Set();

// ---------------------------------------------------------------------
// 1. Détection de la puissance de l'appareil : 0 = bas, 1 = moyen, 2 = haut
// ---------------------------------------------------------------------
function detecterQualite() {
  try {
    const forcee = new URLSearchParams(location.search).get('qualite');
    if (forcee !== null) return Math.max(0, Math.min(2, +forcee));
  } catch (e) { /* rien */ }
  let note = 1;
  const coeurs = navigator.hardwareConcurrency || 4;
  const memoire = navigator.deviceMemory || 4;
  if (coeurs >= 8 && memoire >= 4) note = 2;
  if (coeurs <= 2 || memoire <= 2) note = 0;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/Apple GPU|Apple M|RTX|Radeon RX|Arc/i.test(gpu)) note = Math.max(note, 2);
    if (/Mali-4|Adreno \(TM\) [3-5]|PowerVR SGX|SwiftShader|llvmpipe/i.test(gpu)) note = 0;
    // Le contexte de test est rendu tout de suite : iOS limite le nombre de contextes WebGL actifs
    const perte = gl && gl.getExtension('WEBGL_lose_context');
    if (perte) perte.loseContext();
    c.width = c.height = 0;
  } catch (e) { /* rien */ }
  // iPhone : on démarre en qualité moyenne (mémoire limitée), elle ne remonte pas toute seule
  if (appareil.iphone) note = Math.min(note, 1);
  return note;
}
export const qualite = detecterQualite();

// ---------------------------------------------------------------------
// 2. Petites animations (tweens) et minuteries synchronisées sur le rendu
// ---------------------------------------------------------------------
const animations = new Set();
export const ease = {
  lin: k => k,
  sortie: k => 1 - Math.pow(1 - k, 3),
  entree: k => k * k * k,
  douce: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  rebond: k => { const c = 1.70158 + 1; return 1 + c * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2); },
  elastique: k => k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * (2 * Math.PI) / 3) + 1,
};
/** anime(durée en secondes, fonction(k de 0 à 1), courbe) -> promesse */
export function anime(duree, maj, courbe = ease.sortie) {
  return new Promise(ok => {
    animations.add({ t: 0, duree: Math.max(duree, 0.0001), maj, courbe, ok });
  });
}
export function attendre(secondes) { return anime(secondes, () => {}); }
function majAnimations(dt) {
  for (const a of animations) {
    a.t += dt;
    const k = Math.min(1, a.t / a.duree);
    a.maj(a.courbe(k), k);
    if (k >= 1) { animations.delete(a); a.ok(); }
  }
}

// ---------------------------------------------------------------------
// 3. Création du monde 3D
// ---------------------------------------------------------------------
/**
 * creerMonde({
 *   soleil: { elevation, azimut, intensite },   // position du soleil en degrés
 *   ciel: true | false, fond: 0x...,            // ciel physique ou couleur unie
 *   brouillard: { couleur, pres, loin },
 *   ombre: { taille, centre }, exposition, bloom: { force, seuil },
 *   cadrer(camera, ratio)                        // adapte la caméra au portrait / paysage
 * })
 */
export function creerMonde(opts = {}) {
  const conteneur = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ antialias: qualite > 0, powerPreference: 'high-performance' });
  const ratioMax = [1.25, 1.75, 2][qualite];
  // DPR : plafonné par le gestionnaire commun (1,5 sur iPhone)
  // ratioNet : un jeu léger peut demander une image plus nette que le plafond commun (Zoizodoku). Le palier de qualité auto la réduit si l'appareil peine.
  let ratioPixels = opts.ratioNet ? Math.max(1, Math.min(window.devicePixelRatio || 1, opts.ratioNet)) : dprCible(ratioMax);
  renderer.setPixelRatio(ratioPixels);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposition ?? 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  conteneur.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 45, 1, 0.1, 6000);

  // Ciel tropical physique + éclairage d'environnement (remplace un fichier HDRI)
  const s = opts.soleil || {};
  const elevation = s.elevation ?? 32, azimut = s.azimut ?? 200;
  const dirSoleil = new THREE.Vector3().setFromSphericalCoords(1,
    THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimut));
  const ciel = new Sky();
  ciel.scale.setScalar(4500);
  const u = ciel.material.uniforms;
  u.turbidity.value = opts.turbidite ?? 3.2;
  u.rayleigh.value = opts.rayleigh ?? 1.4;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.82;
  u.sunPosition.value.copy(dirSoleil);
  // Environnement d'éclairage maîtrisé : dôme dégradé (zénith bleu, horizon clair,
  // sol chaud) + tache douce de soleil, puis PMREM (évite la surexposition du disque solaire)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sceneCiel = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { soleil: { value: dirSoleil.clone() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 soleil; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 zenith = vec3(0.18, 0.42, 0.85), horizon = vec3(0.78, 0.88, 0.95), sol = vec3(0.32, 0.28, 0.2);
        vec3 c = h > 0. ? mix(horizon, zenith, pow(h, 0.6)) : mix(horizon * 0.8, sol, pow(-h, 0.5));
        float s = max(dot(normalize(vDir), normalize(soleil)), 0.);
        c += vec3(1.0, 0.85, 0.6) * (pow(s, 64.) * 6. + pow(s, 6.) * 0.35);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sceneCiel.add(dome);
  // L'environnement vit seulement dans la carte graphique : on sait le recréer après une perte de contexte
  function construireEnvironnement() {
    const gen = new THREE.PMREMGenerator(renderer);
    const ancien = scene.environment;
    scene.environment = gen.fromScene(sceneCiel, 0.03).texture;
    if (ancien) ancien.dispose();
    gen.dispose();
  }
  pmrem.dispose();
  construireEnvironnement();
  scene.environmentIntensity = opts.intensiteEnv ?? 0.6;
  if (opts.ciel === false) scene.background = new THREE.Color(opts.fond ?? 0x87c6ec);
  else scene.add(ciel);
  if (opts.brouillard) {
    const b = opts.brouillard;
    // brouillard exponentiel (et de hauteur) si { densite, base, decroissance } ; sinon brouillard linéaire { pres, loin }
    if (b.densite != null) brouillardHauteur(THREE, scene, b);
    else scene.fog = new THREE.Fog(b.couleur ?? 0xbfe3f5, b.pres ?? 60, b.loin ?? 400);
  }

  // Soleil chaud de fin d'après-midi + lumière de contour + ciel
  const soleil = new THREE.DirectionalLight(0xffe0b0, s.intensite ?? 2.4);
  soleil.position.copy(dirSoleil).multiplyScalar(60);
  soleil.castShadow = true;
  const tailleOmbre = appareil.iphone ? 1024 : [1024, 2048, 2048][qualite];
  soleil.shadow.mapSize.set(tailleOmbre, tailleOmbre);
  const o = opts.ombre || {};
  const t = o.taille ?? 14;
  Object.assign(soleil.shadow.camera, { left: -t, right: t, top: t, bottom: -t, near: 1, far: 200 });
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.02;
  soleil.shadow.radius = 4;
  const cibleSoleil = new THREE.Object3D();
  if (o.centre) cibleSoleil.position.copy(o.centre);
  soleil.target = cibleSoleil;
  soleil.position.add(cibleSoleil.position);
  scene.add(soleil, cibleSoleil);
  const contour = new THREE.DirectionalLight(0xa8dcff, 0.9);
  contour.position.set(-dirSoleil.x * 40, 25, -dirSoleil.z * 40);
  scene.add(contour);
  scene.add(new THREE.HemisphereLight(0xcfeaff, 0x5a4a30, 0.35));

  // Post-traitement : bloom léger, vignette douce, sortie ACES + sRGB
  // Anticrénelage : le rendu passe par des cibles hors écran, donc l'option antialias du canvas ne sert plus.
  // On demande du multi-échantillonnage (MSAA) sur la cible du compositeur (WebGL2, peu coûteux sur puces mobiles) ;
  // qualité basse : sans. Le palier de qualité adaptative « ratioPixels » reste le filet de sécurité.
  const echantillons = qualite > 0 ? (appareil.iphone ? 2 : 4) : 0;
  const cibleRendu = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Math.min(echantillons, renderer.capabilities.maxSamples || 0) });
  const composer = new EffectComposer(renderer, cibleRendu);
  composer.addPass(new RenderPass(scene, camera));
  // Rayons de lumière (option rayons: { force }) : qualité moyenne et haute seulement, coupés au palier « sans halo »
  let rayons = null;
  if (opts.rayons && qualite > 0) { rayons = rayonsLumiere(THREE, ShaderPass, { echantillons: [0, 16, 24][qualite], ...opts.rayons }); composer.addPass(rayons.pass); }
  const bl = opts.bloom || {};
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), bl.force ?? 0.22, 0.5, bl.seuil ?? 0.96);
  bloom.enabled = qualite > 0;
  composer.addPass(bloom);
  const vignette = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, force: { value: 0.32 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float force; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - .5;
      float v = smoothstep(.85, .25, length(d) * 1.15);
      gl_FragColor = vec4(c.rgb * mix(1. - force, 1., v), c.a); }`,
  });
  composer.addPass(vignette);
  composer.addPass(new OutputPass());

  // Redimensionnement
  function redimensionner() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    composer.setPixelRatio(ratioPixels);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    if (opts.cadrer) opts.cadrer(camera, w / h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', redimensionner);
  // iOS met parfois à jour les dimensions bien après la rotation : deux mesures décalées
  window.addEventListener('orientationchange', () => { setTimeout(redimensionner, 250); setTimeout(redimensionner, 700); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', redimensionner);
  redimensionner();

  // Boucle de rendu, pilotée par le gestionnaire de performances commun :
  // qualité qui baisse par paliers, puis mode 30 i/s ; arrêt complet en arrière-plan.
  const fonctions = new Set();
  const horloge = new THREE.Timer();
  let tempsTotal = 0, contextePerdu = false, niveauAuto = 0, imageLOD = 0;
  const dirSolCourante = new THREE.Vector3();
  const nomJeu = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop() || 'jeu-3d';
  const perf = new GestionnairePerf({
    nom: '3d-' + nomJeu,
    niveauInitial: 3,
    surPause: () => {
      renderer.setAnimationLoop(null);   // plus aucun calcul ni rendu en arrière-plan
      endormirAudio(actx);
    },
    surReprise: () => {
      horloge.reset && horloge.reset();
      horloge.update(); horloge.getDelta(); // le temps passé en arrière-plan ne compte pas
      redimensionner();
      if (!contextePerdu) renderer.setAnimationLoop(rendu);
    },
    surQualite: (niveau, mode30) => {
      // Paliers : résolution réduite, puis sans halo et résolution 1, puis sans ombres, puis 30 i/s
      const palier = 3 - niveau;
      if (palier > niveauAuto) {
        niveauAuto = palier;
        if (niveauAuto === 1) ratioPixels = Math.max(1, ratioPixels * 0.8);
        if (niveauAuto === 2) { bloom.enabled = false; ratioPixels = 1; if (rayons) rayons.pass.enabled = false; }
        if (niveauAuto === 3) { renderer.shadowMap.enabled = false; scene.traverse(m => { if (m.material) m.material.needsUpdate = true; }); }
        renderer.setPixelRatio(ratioPixels);
        redimensionner();
      }
      if (mode30) journal('qualite', nomJeu + ' en 30 i/s');
    },
  });
  function rendu(now) {
    if (!perf.doitDessiner(now)) return;
    horloge.update(now); const dt = Math.min(horloge.getDelta(), 1 / 20);
    tempsTotal += dt;
    for (const f of fonctions) f(dt, tempsTotal);
    majAnimations(dt);
    if (rayons && rayons.pass.enabled) rayons.maj(camera, dirSolCourante.subVectors(soleil.position, soleil.target.position).normalize());
    if ((++imageLOD & 7) === 0) for (const r of lodAuto) { const g = r.deref(); if (!g) lodAuto.delete(r); else if (g.parent && g.userData.majLOD) g.userData.majLOD(camera); }
    composer.render(dt);
  }
  renderer.setAnimationLoop(rendu);

  // Perte / restauration du contexte WebGL (iOS : arrière-plan, mémoire saturée)
  perf.surveillerContexte(renderer.domElement, {
    perdu: () => { contextePerdu = true; renderer.setAnimationLoop(null); },
    restaure: () => {
      contextePerdu = false;
      construireEnvironnement();
      scene.traverse(o => { const m = o.material; if (m && m.map) m.map.needsUpdate = true; });
      redimensionner();
      if (perf.actif) renderer.setAnimationLoop(rendu);
    },
    secours: () => afficherSecours({
      texte: "L'iPhone a libéré la mémoire graphique pendant que le jeu était en pause. Ton niveau est enregistré : le jeu reprend là où tu en étais.",
      action: () => location.reload(), // seul le jeu est relancé, à la demande du joueur
    }),
  });

  // Libération complète, appelée par le site avant de fermer le jeu (et à la fermeture de la page)
  let libere = false;
  function liberer() {
    if (libere) return; libere = true;
    perf.detruire();
    renderer.setAnimationLoop(null);
    const textures = new Set();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { for (const v of Object.values(m)) if (v && v.isTexture) textures.add(v); m.dispose(); }
    });
    textures.forEach(t => { t.dispose(); if (t.userData && t.userData.canvas) libererCanvas(t.userData.canvas); });
    if (scene.environment) scene.environment.dispose();
    composer.dispose && composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    if (actx) { try { actx.close(); } catch (e) { /* rien */ } }
    journal('liberation', nomJeu);
  }
  window.kwelafeLiberer = liberer;
  // Diagnostic (console Safari) : mémoire graphique utilisée par le jeu
  window.kwelafeInfo = () => ({ ...renderer.info.memory, programmes: renderer.info.programs ? renderer.info.programs.length : 0, qualite: perf.niveau, mode30: perf.mode30, dpr: renderer.getPixelRatio() });
  window.addEventListener('pagehide', e => { if (!e.persisted) liberer(); });
  activerRamasseMiettes(scene, renderer);

  // Outils de pointage : rayon depuis le doigt ou la souris
  const rayon = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function versNdc(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(ndc, camera);
    return rayon;
  }
  const plan = new THREE.Plane();
  const monde = {
    THREE, scene, camera, renderer, composer, soleil, contour, bloom, ciel,
    temps: () => tempsTotal,
    chaque(f) { fonctions.add(f); return () => fonctions.delete(f); },
    redimensionner,
    /** premier objet touché parmi la liste (récursif) */
    toucher(e, objets) { const i = versNdc(e).intersectObjects(objets, true); return i[0] || null; },
    /** point du plan horizontal y = hauteur sous le doigt */
    versPlan(e, hauteur = 0) {
      plan.set(new THREE.Vector3(0, 1, 0), -hauteur);
      const p = new THREE.Vector3();
      return versNdc(e).ray.intersectPlane(plan, p) ? p : null;
    },
    versEcran(v) {
      const p = v.clone().project(camera);
      return { x: (p.x + 1) / 2 * window.innerWidth, y: (1 - p.y) / 2 * window.innerHeight };
    },
  };
  monde.particules = creerParticules(monde);
  if (new URLSearchParams(location.search).has('debug')) window.kwelafeMonde = monde; // tests uniquement
  return monde;
}

// ---------------------------------------------------------------------
// 3 bis. Ramasse-miettes graphique
// Les jeux retirent des objets de la scène à chaque niveau (voitures, jetons, plateaux…)
// sans libérer leur géométrie, leurs matières ni leurs textures : la mémoire de la carte
// graphique grossissait sans fin pendant une longue partie. Ici, tout objet retiré et resté
// détaché quelques secondes voit ses ressources libérées, sauf celles encore utilisées
// par la scène. S'il est rajouté plus tard, Three.js renvoie simplement ses données.
// ---------------------------------------------------------------------
function activerRamasseMiettes(scene, renderer) {
  const retires = new Map(); // objet -> instant du retrait
  const removeOrigine = THREE.Object3D.prototype.remove;
  THREE.Object3D.prototype.remove = function (...objets) {
    for (const o of objets) if (o && o !== this) retires.set(o, performance.now());
    return removeOrigine.apply(this, objets);
  };
  const dansScene = o => { let p = o; while (p) { if (p === scene) return true; p = p.parent; } return false; };
  function ressources(racine, geos, mats, texs) {
    racine.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      const l = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of l) { mats.add(m); for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v); }
    });
  }
  setInterval(() => {
    if (!retires.size || document.visibilityState === 'hidden') return;
    const maintenant = performance.now();
    const aLiberer = [];
    for (const [o, t] of retires) {
      if (dansScene(o)) { retires.delete(o); continue; }       // rajouté entre-temps
      if (maintenant - t > 3000) { aLiberer.push(o); retires.delete(o); }
    }
    if (!aLiberer.length) return;
    const gU = new Set(), mU = new Set(), tU = new Set();
    ressources(scene, gU, mU, tU);                              // ce que la scène utilise encore
    const g = new Set(), m = new Set(), t = new Set();
    aLiberer.forEach(o => ressources(o, g, m, t));
    let n = 0;
    // userData.garder : ressource réutilisée en permanence par le jeu, jamais libérée ici
    g.forEach(x => { if (!gU.has(x) && !x.userData.garder) { x.dispose(); n++; } });
    m.forEach(x => { if (!mU.has(x) && !x.userData.garder) { x.dispose(); n++; } });
    t.forEach(x => { if (!tU.has(x) && !x.userData.garder && x !== scene.environment) { x.dispose(); n++; } });
    if (n && window.KW_DEBUG) console.info('[kwélafé] ramasse-miettes', n, renderer.info.memory);
  }, 2000);
}

// ---------------------------------------------------------------------
// 4. Particules instanciées (jus, étincelles, poussière, confettis)
// ---------------------------------------------------------------------
function creerParticules(monde) {
  const max = [260, 600, 1100][qualite];
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const mat = new THREE.MeshBasicMaterial({ toneMapped: true });
  const maillage = new THREE.InstancedMesh(geo, mat, max);
  maillage.frustumCulled = false;
  maillage.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < max; i++) { maillage.setMatrixAt(i, zero); maillage.setColorAt(i, new THREE.Color(1, 1, 1)); }
  monde.scene.add(maillage);
  const parts = [];
  let curseur = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  const c = new THREE.Color();
  monde.chaque(dt => {
    for (const p of parts) {
      if (p.vie <= 0) continue;
      p.vie -= dt;
      p.v.y -= p.g * dt;
      p.v.multiplyScalar(1 - p.frein * dt);
      p.pos.addScaledVector(p.v, dt);
      if (p.sol !== null && p.pos.y < p.sol) { p.pos.y = p.sol; p.v.y *= -0.3; p.v.x *= 0.6; p.v.z *= 0.6; }
      p.rot += p.vr * dt;
      const k = Math.max(0, p.vie / p.vieMax);
      const t = p.taille * (p.retrecit ? Math.sqrt(k) : 1);
      e.set(p.rot, p.rot * 0.7, 0); q.setFromEuler(e); sc.set(t, t, t * p.plat);
      m4.compose(p.pos, q, p.vie > 0 ? sc : sc.set(0, 0, 0));
      maillage.setMatrixAt(p.i, m4);
    }
    maillage.instanceMatrix.needsUpdate = true;
  });
  return {
    /** jet(position, couleur, options) */
    jet(pos, couleur, o = {}) {
      const n = Math.round((o.n ?? 20) * [0.5, 0.8, 1][qualite]);
      c.set(couleur);
      if (o.eclat) c.multiplyScalar(o.eclat); // > 1 : la particule brille avec le bloom
      for (let k = 0; k < n; k++) {
        const i = curseur; curseur = (curseur + 1) % max;
        const dir = new THREE.Vector3(Math.random() - .5, Math.random() * (o.haut ?? 0.8) + (o.haut ? 0 : 0.1), Math.random() - .5).normalize();
        if (o.direction) dir.add(o.direction).normalize();
        const vit = (o.vitesse ?? 4) * (0.4 + Math.random() * 0.8);
        const p = parts[i] || (parts[i] = { i, pos: new THREE.Vector3(), v: new THREE.Vector3() });
        p.pos.copy(pos).add(new THREE.Vector3((Math.random() - .5) * (o.dispersion ?? 0.2), (Math.random() - .5) * (o.dispersion ?? 0.2), (Math.random() - .5) * (o.dispersion ?? 0.2)));
        p.v.copy(dir).multiplyScalar(vit);
        p.g = o.gravite ?? 9; p.frein = o.frein ?? 0.6;
        p.vie = p.vieMax = (o.vie ?? 0.9) * (0.6 + Math.random() * 0.6);
        p.taille = (o.taille ?? 0.08) * (0.5 + Math.random());
        p.plat = o.plat ?? 1; p.rot = Math.random() * 6; p.vr = (Math.random() - .5) * 10;
        p.retrecit = o.retrecit ?? true; p.sol = o.sol ?? null;
        const variation = o.variation ?? 0.12;
        maillage.setColorAt(i, new THREE.Color(c.r * (1 - variation / 2 + Math.random() * variation), c.g * (1 - variation / 2 + Math.random() * variation), c.b * (1 - variation / 2 + Math.random() * variation)));
      }
      maillage.instanceColor.needsUpdate = true;
    },
    confettis(pos, n = 60) {
      for (const col of [0x1f6fd1, 0xffc928, 0xe8402a, 0x2fa84f, 0xffffff])
        this.jet(pos, col, { n: n / 5, vitesse: 7, haut: 1, gravite: 5, vie: 1.8, taille: 0.09, plat: 0.15, frein: 1.2, eclat: 1.3 });
    },
  };
}

// ---------------------------------------------------------------------
// 5. Textures dessinées en code (canvas)
// ---------------------------------------------------------------------
export function toile(largeur, hauteur, dessin, opts = {}) {
  const c = document.createElement('canvas');
  c.width = largeur; c.height = hauteur;
  const ctx = c.getContext('2d');
  dessin(ctx, largeur, hauteur);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = opts.donnees ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (opts.repeter) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...opts.repeter); }
  tex.userData.canvas = c;
  return tex;
}
/** bruit aléatoire léger sur une texture (grain naturel) */
export function grain(ctx, w, h, force = 18, taille = 2) {
  for (let i = 0; i < (w * h) / (taille * taille * 3); i++) {
    const v = (Math.random() - .5) * force;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, taille, taille);
  }
}
/** Charge une image fournie (dossier /images/) ; sinon garde le visuel de repli */
export function textureOuRepli(url, repli) {
  const loader = new THREE.TextureLoader();
  loader.load(url, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    repli.image = tex.image; repli.needsUpdate = true;
  }, undefined, () => { /* pas d'image fournie : le repli dessiné reste affiché */ });
  return repli;
}

// ---------------------------------------------------------------------
// 6. Sons de synthèse : bruitages et ambiances (aucune voix)
// ---------------------------------------------------------------------
let actx = null, maitre = null, sonActif = true;
try { sonActif = localStorage.getItem('kwelafe-son') !== 'non'; } catch (e) { /* rien */ }
function audio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    maitre = actx.createGain();
    maitre.gain.value = sonActif ? 0.8 : 0;
    maitre.connect(actx.destination);
  }
  reveillerAudio(actx); // iOS : « suspended » ou « interrupted » après un appel ou un verrouillage
  return actx;
}
window.addEventListener('pointerdown', () => audio(), { capture: true });
window.addEventListener('pointerdown', () => { for (const x of ['pop', 'juste', 'faux', 'grandevent', 'cristal']) enreg(x, 0); }, { once: true, capture: true }); // précharge les bruitages enregistrés
function bip(freq, duree = 0.12, type = 'sine', vol = 0.25, vers = null, retard = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + retard;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(maitre); o.start(t); o.stop(t + duree + 0.05);
}
let tamponBruit = null;
function bruit(duree = 0.2, filtre = 1200, vol = 0.3, type = 'lowpass', retard = 0) {
  const a = audio(); if (!a) return;
  if (!tamponBruit) {
    tamponBruit = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = tamponBruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime + retard;
  const s = a.createBufferSource(); s.buffer = tamponBruit;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = filtre;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(f).connect(g).connect(maitre);
  s.start(t, Math.random()); s.stop(t + duree + 0.05);
}
/** Sons enregistrés de la sonothèque KwFX (ElevenLabs). Rend vrai si le son a été joué ; sinon (pas encore décodé) le bip synthétisé prend le relais. */
const tampons = new Map();
function enreg(nom, vol = 0.9, vit = 1) {
  const a = audio(); if (!a || !sonActif) return false;
  const url = '/jeux-3d/commun/kwfx-sons/pei/' + nom + '.mp3';
  const b = tampons.get(url);
  if (!b) {
    if (b === undefined) { tampons.set(url, null); fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(x => a.decodeAudioData(x)).then(d => tampons.set(url, d)).catch(() => tampons.set(url, false)); }
    return false;
  }
  const src = a.createBufferSource(), g = a.createGain(); src.buffer = b; src.playbackRate.value = vit; g.gain.value = vol; src.connect(g).connect(maitre); src.start();
  return true;
}
export const son = {
  /** joue un bruitage enregistré par son nom (dossier kwfx-sons/pei) */
  enreg,
  clic: () => bip(880, 0.06, 'triangle', 0.18, 660),
  pop: () => { if (enreg('pop', 0.8)) return; bip(520, 0.09, 'sine', 0.3, 980); },
  pose: () => { bip(220, 0.08, 'triangle', 0.25, 160); bruit(0.05, 2400, 0.12); },
  succes: () => enreg('juste') || [523, 659, 784, 1046].forEach((f, i) => bip(f, 0.22, 'triangle', 0.2, null, i * 0.08)),
  victoire: () => enreg('grandevent') || [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => bip(f, 0.3, 'triangle', 0.22, null, i * 0.11)),
  erreur: () => { if (enreg('faux', 0.7)) return; bip(200, 0.22, 'sawtooth', 0.12, 120); },
  combo: n => [0, 1, 2].forEach(i => bip(660 * Math.pow(1.26, i + Math.min(n, 6) * 0.5), 0.15, 'square', 0.08, null, i * 0.05)),
  klaxon: () => { bip(415, 0.25, 'square', 0.1); bip(523, 0.25, 'square', 0.08); },
  moteur: () => { bip(70, 0.5, 'sawtooth', 0.12, 140); bruit(0.4, 500, 0.1); },
  marteau: () => { bruit(0.07, 3000, 0.4, 'bandpass'); bip(160, 0.08, 'square', 0.15, 90); },
  frotte: () => bruit(0.09, 1800 + Math.random() * 1200, 0.07, 'bandpass'),
  saut: () => bip(300, 0.18, 'sine', 0.22, 700),
  piece: () => { bip(988, 0.07, 'square', 0.1); bip(1318, 0.16, 'square', 0.1, null, 0.06); },
  /** note de gamme pentatonique montante (0 à 6) : une suite de bonnes réponses devient une petite mélodie */
  note: i => bip(440 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14][Math.max(0, Math.min(6, i | 0))] / 12), 0.22, 'triangle', 0.2),
  tir: () => bip(1200, 0.06, 'triangle', 0.08, 500),
  zoizo() { const f = 2200 + Math.random() * 1500; bip(f, 0.07, 'sine', 0.06, f * 1.4); bip(f * 1.1, 0.06, 'sine', 0.05, f * 0.8, 0.09); },
  /** parapluie qui s'ouvre : souffle de toile puis claquement des baleines */
  parapluie: () => { bruit(0.13, 1500, 0.16, 'bandpass'); bip(260, 0.07, 'triangle', 0.18, 540); bruit(0.05, 3400, 0.22, 'highpass', 0.1); },
  parapluieFerme: () => { bruit(0.1, 900, 0.1, 'bandpass'); bip(430, 0.08, 'triangle', 0.1, 210); },
  /** rafale de vent */
  souffle: () => { bruit(1.6, 520, 0.14, 'bandpass'); bruit(1.1, 900, 0.07, 'bandpass', 0.35); },
  /** croquer une bouchée croustillante */
  croc: () => { bruit(0.05, 3800, 0.25, 'highpass'); bruit(0.05, 3000, 0.2, 'highpass', 0.09); },
  actif: () => sonActif,
  basculer() {
    sonActif = !sonActif;
    try { localStorage.setItem('kwelafe-son', sonActif ? 'oui' : 'non'); } catch (e) { /* rien */ }
    if (maitre) maitre.gain.value = sonActif ? 0.8 : 0;
    return sonActif;
  },
  /** ambiance de fond : 'mer', 'foret', 'pluie', 'ville' */
  ambiance(type) {
    const demarrer = () => {
      const a = audio(); if (!a || son._amb) return;
      son._amb = true;
      if (!tamponBruit) bruit(0.01, 100, 0.0001);
      const s = a.createBufferSource(); s.buffer = tamponBruit; s.loop = true;
      const f = a.createBiquadFilter();
      const g = a.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(maitre); s.start();
      if (type === 'pluie') { f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = 0.05; }
      else if (type === 'ville') { f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0.05; }
      else {
        // vagues : un souffle qui monte et descend lentement
        f.type = 'lowpass'; f.frequency.value = type === 'foret' ? 900 : 520;
        const lfo = a.createOscillator(), lg = a.createGain();
        lfo.frequency.value = type === 'foret' ? 0.05 : 0.11; lg.gain.value = type === 'foret' ? 0.012 : 0.045;
        g.gain.value = type === 'foret' ? 0.02 : 0.05;
        lfo.connect(lg).connect(g.gain); lfo.start();
      }
      if (type === 'foret' || type === 'mer') {
        const chants = () => { if (Math.random() < (type === 'foret' ? 0.7 : 0.25)) { son.zoizo(); if (Math.random() < .5) setTimeout(son.zoizo, 180); } setTimeout(chants, 1500 + Math.random() * 3500); };
        setTimeout(chants, 1200);
      }
    };
    window.addEventListener('pointerdown', demarrer, { once: true });
  },
};

// ---------------------------------------------------------------------
// 7. Sauvegarde locale (meilleur score, niveau atteint)
// ---------------------------------------------------------------------
export const stock = {
  lire(cle, defaut) { try { const v = localStorage.getItem('kwelafe-' + cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } },
  ecrire(cle, valeur) { try { localStorage.setItem('kwelafe-' + cle, JSON.stringify(valeur)); } catch (e) { /* rien */ } },
};

// ---------------------------------------------------------------------
// 8. Interface : barre du haut, scores, écrans, bulle, lien enflammé
// ---------------------------------------------------------------------
/** Règle Kwélafé : bloque la propagation des touchers sur les zones interactives */
export function protegerZones() {
  document.querySelectorAll('.zone-interactive').forEach(element => { element.addEventListener('touchend', function(event) { event.preventDefault(); event.stopPropagation(); }, { passive: false }); });
}
/** Les boutons réagissent au relâchement du doigt (le « click » est bloqué par la règle ci-dessus) */
export function surAppui(el, f) {
  let dedans = false;
  el.addEventListener('pointerdown', e => { dedans = true; e.stopPropagation(); });
  el.addEventListener('pointerleave', () => { dedans = false; });
  el.addEventListener('pointerup', e => { if (dedans) { dedans = false; e.stopPropagation(); f(e); } });
}
function el(tag, classe, html) { const e = document.createElement(tag); if (classe) e.className = classe; if (html !== undefined) e.innerHTML = html; return e; }

export const ui = {
  init({ titre }) {
    const haut = el('div', 'k-haut');
    const retour = el('button', 'k-retour zone-interactive', '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M10 2 4 8l6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>Jeux');
    surAppui(retour, () => {
      // Dans Kwélafé Lecture (cadre du même site) : retour à la page Jeux du site ; sinon : page des jeux 3D
      try { if (window.top !== window && window.top.location.origin === location.origin) { window.top.location.href = '/jeux'; return; } } catch (e) { /* cadre d'un autre site */ }
      location.href = '../index.html';
    });
    const t = el('div', 'k-titre', titre);
    const bSon = el('button', 'k-btn-rond zone-interactive');
    const dessinSon = () => { bSon.innerHTML = son.actif()
      ? '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; };
    dessinSon();
    surAppui(bSon, () => { son.basculer(); dessinSon(); });
    haut.append(retour, t, bSon);
    this.stats = el('div', 'k-stats');
    this.voile = el('div', 'k-voile');
    // Lien simple (pas de blocage du toucher, pour qu'il s'ouvre partout)
    const lien = el('a', 'k-lien', 'kwelafeproduction.com');
    lien.href = 'https://kwelafeproduction.com'; lien.target = '_blank'; lien.rel = 'noopener';
    document.body.append(haut, this.stats, this.voile, lien);
    this.valeurs = {};
    protegerZones();
  },
  stat(cle, nom, valeur) {
    const b = el('div', 'k-stat', `<small>${nom}</small><b>${valeur}</b>`);
    this.stats.appendChild(b); this.valeurs[cle] = b.querySelector('b');
  },
  maj(cle, valeur) { if (this.valeurs[cle]) this.valeurs[cle].textContent = valeur; },
  /** Écran modal ; renvoie une promesse avec l'identifiant du bouton choisi */
  ecran({ titre, sousTitre = '', texte = '', info = '', etoiles = null, boutons = [{ id: 'ok', texte: 'Jouer' }], letchis = null }) {
    return new Promise(ok => {
      const c = el('div', 'k-carte');
      c.innerHTML = `<h1>${titre}</h1>${sousTitre ? `<h2>${sousTitre}</h2>` : ''}`
        + (etoiles !== null ? `<div class="k-etoiles">${[0, 1, 2].map(() => '<span>★</span>').join('')}</div>` : '')
        + (texte ? `<p>${texte}</p>` : '') + (info ? `<div class="k-info">${info}</div>` : '');
      const zone = el('div', 'k-boutons');
      boutons.forEach((b, i) => {
        const btn = el('button', 'k-bouton zone-interactive' + (i > 0 ? ' second' : ''), b.texte);
        surAppui(btn, () => { son.clic(); if (letchis && window.KwLetchisFin) { try { window.KwLetchisFin.cacher(); } catch (e) { /* rien */ } } this.voile.classList.remove('ouvert'); ok(b.id); });
        zone.appendChild(btn);
      });
      c.appendChild(zone);
      // letchis précieux : { etoiles, mode } envoie la partie au portefeuille et range les gains avant les boutons
      if (letchis && window.KwLetchisFin) { try { window.KwLetchisFin.envoyer(letchis.etoiles, letchis.mode, c, zone); } catch (e) { /* le jeu continue */ } }
      this.voile.innerHTML = ''; this.voile.appendChild(c);
      this.voile.classList.add('ouvert');
      protegerZones();
      if (etoiles !== null) c.querySelectorAll('.k-etoiles span').forEach((s, i) => setTimeout(() => { if (i < etoiles) { s.classList.add('on'); son.pop(); } }, 300 + i * 300));
    });
  },
  bulle(texte, couleur) {
    const b = el('div', 'k-bulle', texte);
    if (couleur) b.style.color = couleur;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1150);
  },
  chargementFini() {
    const c = document.querySelector('.k-chargement');
    if (c) { c.style.opacity = 0; setTimeout(() => c.remove(), 520); }
  },
  el,
};

/** Calcule 0 à 3 étoiles selon un score et deux seuils */
export function etoilesPour(valeur, seuil2, seuil3, inverse = false) {
  if (inverse) return valeur <= seuil3 ? 3 : valeur <= seuil2 ? 2 : 1;
  return valeur >= seuil3 ? 3 : valeur >= seuil2 ? 2 : 1;
}
export const hasard = (a, b) => a + Math.random() * (b - a);
export const choisir = t => t[Math.floor(Math.random() * t.length)];
export function melanger(t) { for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }

// ---------------------------------------------------------------------
// 9. Pont KwFX pour les jeux qui n'ont pas leur propre moteur d'effets
// Si la page n'a pas chargé KwFX elle-même, on le charge ici (un seul fichier commun) et les sons
// de la bibliothèque (succès, victoire, erreur, combo, pièce) et les écrans de fin déclenchent
// les effets KwFX. Les sons restent ceux du jeu : KwFX ne rejoue aucun son (sons: false).
// ---------------------------------------------------------------------
(function pontFx() {
  if (window.KwFX || new URLSearchParams(location.search).has('nofx')) return;
  let directeur = null, essaye = false;
  const file = [];
  function charger() {
    if (essaye) return; essaye = true;
    const s = document.createElement('script');
    s.src = new URL('./kwelafe-fx.js?v=46', import.meta.url).href; s.async = true;
    s.onload = () => {
      try {
        directeur = window.KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', sons: false, complement: false, messages: true, dprMax: 1.5 });
        file.splice(0).forEach(([t, d]) => ev(t, d));
      } catch (e) { directeur = null; }
    };
    document.head.appendChild(s);
  }
  function ev(type, d) {
    if (!directeur) { if (file.length < 5) file.push([type, d]); return; }
    try { directeur.evenement(type, d || {}); } catch (e) { /* un effet raté ne bloque jamais le jeu */ }
  }
  window.addEventListener('pointerdown', charger, { once: true, capture: true });
  setTimeout(charger, 1500);
  const lier = (objet, nom, type, donnees) => {
    const f = objet[nom]; if (typeof f !== 'function') return;
    objet[nom] = function (...a) { const r = f.apply(this, a); ev(type, donnees ? donnees(...a) : undefined); return r; };
  };
  lier(son, 'succes', 'bonne');
  lier(son, 'victoire', 'victoire');
  lier(son, 'erreur', 'erreur');
  lier(son, 'combo', 'combo', n => ({ n: Math.max(2, Math.min(6, n | 0)) }));
  lier(son, 'piece', 'bonus');
  const ecran = ui.ecran;
  ui.ecran = function (o) {
    if (o && o.etoiles === 0) setTimeout(() => ev('defaite'), 500);   // la victoire est déjà fêtée par son.victoire()
    return ecran.call(this, o);
  };
})();

// ---------------------------------------------------------------------
// 10. Letchis précieux et étoiles pour les jeux à écrans d'étoiles (Kar péi, Pixel péi, Tang i kour…)
// Même système que Koup Koup et Kaskad péi : compteur en haut, gains en fin de partie, étoiles du tour de l'île.
// Ces jeux envoient leurs étoiles (1 à 3) ; le serveur calcule les letchis et garde les plafonds par jour.
// ---------------------------------------------------------------------
const JEUX_LETCHIS_ETOILES = new Set(['kar-pei', 'mot-pei', 'pixel-pei', 'kaz-gramoun', 'route-littoral', 'tang-i-kour', 'apres-cyclone', 'blocs-de-kaz']);
(function brancherLetchisEtoiles() {
  if (!JEUX_LETCHIS_ETOILES.has(nomJeuCommun())) return;
  let lt = null;
  import('./letchis-jeu.js').then(m => {
    if (window.__ltBranche) return;           // le jeu a déjà son propre branchement
    document.body.classList.add('kw-lt-auto');
    lt = m.brancherLetchis({ jeu: nomJeuCommun(), THREE: null, camera: null, taille: () => ({ W: window.innerWidth, H: window.innerHeight }), boiteFin: null, mode: 'probleme' });
  }).catch(() => { /* hors connexion : le jeu marche sans les letchis */ });
  const ecran = ui.ecran;
  ui.ecran = function (o) {
    const r = ecran.call(this, o);
    if (o && o.etoiles > 0 && lt) {
      const e = o.etoiles | 0;
      lt.pret.then(() => {
        const carte = document.querySelector('.k-voile .k-carte'), boite = lt.boite;
        if (carte && boite) carte.insertBefore(boite, carte.querySelector('.k-boutons'));
        return lt.envoyerPartie({ score: e * 60, coupes: e, precieux: 0, multi: 0 });
      }).catch(() => { /* rien */ });
    }
    return r;
  };
})();
function nomJeuCommun() { return location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop() || ''; }
