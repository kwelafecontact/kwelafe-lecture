/* KwInsectes : les insectes modelés dans Blender (modeles/<famille>.glb), leurs os et leurs gestes.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Chargé par kwelafe-bestiaire.js : creer() répond tout de suite avec l'ancien modèle, celui de Blender le remplace dès qu'il est prêt.
 * ?blender=0 garde l'ancien modèle. Il faut une « importmap » qui donne 'three' (sinon l'ancien modèle reste, sans erreur).
 *
 * Repère d'un modèle : le centimètre, haut = +Y, avant = +Z, gauche = +X. Pose de repos : ailes étalées, pattes au sol.
 * Aile : lever (φ), avancer (ψ), vriller (τ). Patte : hanche fixe, cuisse et tibia résolus pour que le pied reste où il est posé.
 */
import * as THREE from '../commun/three.module.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, TAU = Math.PI * 2;
const borne = (x, a, b) => Math.max(a, Math.min(b, x)), mel = (a, b, t) => a + (b - a) * t, doux = t => (t = borne(t, 0, 1), t * t * (3 - 2 * t)), vers = (a, b, k) => a + (b - a) * borne(k, 0, 1);
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

/* ---- quel fichier pour quel insecte ; variantes : femelle ou mâle, stades ---- */
export const MODELES = {
  'papillon-pature-m': { f: 'papillons', sexes: { m: 'papillon-pature-m', f: 'papillon-pature-f' }, stades: { chenille: 'papillon-pature-chenille' } },
  'papillon-pature-f': { f: 'papillons', sexes: { m: 'papillon-pature-m', f: 'papillon-pature-f' }, stades: { chenille: 'papillon-pature-chenille' } },
  'vanesse-bourbon': { f: 'papillons' }, 'salamide': { f: 'papillons' }, 'danaide-goudot': { f: 'papillons' }, 'monarque-africain': { f: 'papillons' }, 'eurema': { f: 'papillons' }, 'lampide': { f: 'papillons' },
  'anax-imperator': { f: 'libellules', sexes: { m: 'anax-imperator', f: 'anax-imperator-f' } }, 'pantale': { f: 'libellules' }, 'hemicordulie': { f: 'libellules' },
  'pseudagrion': { f: 'libellules', sexes: { m: 'pseudagrion', f: 'pseudagrion-f' } }, 'coenagriocnemis': { f: 'libellules' },
  'guepe-jaune': { f: 'hymenopteres' }, 'abeille': { f: 'hymenopteres' }, 'fourmi': { f: 'hymenopteres' },
  'moustique-tigre': { f: 'mouches-moustiques', sexes: { f: 'moustique-tigre', m: 'moustique-tigre-m' }, stades: { larve: 'moustique-tigre-larve', nymphe: 'moustique-tigre-nymphe' } },
  'moustique-culex': { f: 'mouches-moustiques' }, 'mouche-domestique': { f: 'mouches-moustiques' }, 'mouche-fruits': { f: 'mouches-moustiques' },
  'hanneton': { f: 'coleopteres', stades: { larve: 'hanneton-ver-blanc' } }, 'coccinelle': { f: 'coleopteres' }, 'cafard': { f: 'marcheurs' },
  'papilio-demodocus': { f: 'papillons-2', stades: { chenille: 'papilio-demodocus-chenille' } }, 'neptis': { f: 'papillons-2' }, 'sphinx-tete-de-mort': { f: 'papillons-2', stades: { chenille: 'sphinx-tete-de-mort-chenille' } },
  'trithemis': { f: 'libellules', sexes: { m: 'trithemis', f: 'trithemis-f' } }, 'diplacodes': { f: 'libellules', sexes: { m: 'diplacodes', f: 'diplacodes-f' } }, 'zygonyx': { f: 'libellules' }, 'ceriagrion': { f: 'libellules', sexes: { m: 'ceriagrion', f: 'ceriagrion-f' } },
  'mouche-charbon': { f: 'hymenopteres' }, 'guepe-maconne': { f: 'hymenopteres' }, 'mouche-bleue': { f: 'hymenopteres', stades: { larve: 'cibdela-larve' } },
  'bebete-largent': { f: 'coleopteres' }, 'rhinoceros-bourbon': { f: 'coleopteres', sexes: { m: 'rhinoceros-bourbon', f: 'rhinoceros-bourbon-f' } },
  'mante-brune': { f: 'marcheurs' }, 'mante-verte': { f: 'marcheurs' }, 'phasme-palmiste': { f: 'marcheurs', stades: { jeune: 'phasme-palmiste-jeune' } }, 'phasme-epineux': { f: 'marcheurs', sexes: { f: 'phasme-epineux', m: 'phasme-epineux-m' } },
  'grillon': { f: 'sauteurs', sexes: { m: 'grillon', f: 'grillon-f' } }, 'sauterelle': { f: 'sauteurs', sexes: { verte: 'sauterelle', brune: 'sauterelle-brune' }, formes: { verte: 'Verte', brune: 'Brune' } }, 'criquet': { f: 'sauteurs', sexes: { brun: 'criquet', vert: 'criquet-vert' }, formes: { brun: 'Brun', vert: 'Vert' } },
  'cigale': { f: 'sauteurs' }, 'punaise-verte': { f: 'sauteurs', sexes: { verte: 'punaise-verte', collier: 'punaise-verte-collier' }, formes: { verte: 'Toute verte', collier: 'À collier jaune' }, stades: { petits: 'punaise-verte-petit', jeune: 'punaise-verte-jeune' } },
  'cetoine-fleurs': { f: 'coleopteres', sexes: { rouge: 'cetoine-fleurs', noire: 'cetoine-fleurs-noire' }, formes: { rouge: 'Rouge et noire', noire: 'Noire' } },
  'bebete-coco': { f: 'coleopteres', sexes: { m: 'bebete-coco', f: 'bebete-coco-f' }, stades: { larve: 'bebete-coco-larve' } }, 'ton-jacques': { f: 'coleopteres' }, 'bebete-tortue': { f: 'coleopteres' }, 'cratopus': { f: 'coleopteres', sexes: { vert: 'cratopus', cuivre: 'cratopus-cuivre' }, formes: { vert: 'Vert', cuivre: 'Cuivré' } },
  'henotesia': { f: 'papillons-2' }, 'rhadama': { f: 'papillons-2', sexes: { m: 'rhadama', f: 'rhadama-f' } }, 'sphinx-liseron': { f: 'papillons-2', stades: { chenille: 'sphinx-liseron-chenille' } },
  'criquet-arboricole': { f: 'sauteurs' }, 'punaise-rouge': { f: 'sauteurs', stades: { jeune: 'punaise-rouge-jeune' } }, 'guepe-verte': { f: 'hymenopteres' }, 'mouche-fleurs': { f: 'mouches-moustiques' }, 'ischnure': { f: 'libellules', sexes: { m: 'ischnure', f: 'ischnure-f' } }
};
/* une famille proche prête ses mouvements : le longicorne et le charançon marchent et volent comme les scarabées, la guêpe coucou comme la tenthrède, le syrphe comme la mouche */
const PROCHE = { longicorne: 'scarabee', charancon: 'scarabee', 'guepe-verte': 'tenthrede', syrphe: 'mouche' };
export function voulu() { try { return !/[?&]blender=0/.test(location.search); } catch (e) { return true; } }

/* ---- lecture des fichiers : .glb, ou le même fichier en texte (.glb.json) là où les .glb ne sont pas servis ---- */
let outils = null, compte = 0; const familles = {};
const bibliotheques = () => outils = outils || Promise.all([import('../commun/addons/loaders/GLTFLoader.js'), import('../commun/addons/utils/SkeletonUtils.js')]);
async function lireGlb(nom) {
  const [G] = await bibliotheques(), url = new URL('modeles/' + nom + '.glb', import.meta.url).href, L = new G.GLTFLoader();
  try { return await L.loadAsync(url); } catch (e) {
    const r = await fetch(url + '.json'); if (!r.ok) throw e;
    const b = atob((await r.json()).glb), t = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) t[i] = b.charCodeAt(i);
    return new Promise((ok, ko) => L.parse(t.buffer, '', ok, ko));
  }
}
function preparer(m, vu) {
  if (vu.has(m)) return vu.get(m); let r = m;
  if (/_ailes$/.test(m.name) && m.transparent) {   // aile claire : reflets d'huile qui changent avec l'angle, une seule matière pour les deux faces
    r = new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale.clone(), roughness: .26, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false, iridescence: .75, iridescenceIOR: 1.45, iridescenceThicknessRange: [140, 360], envMapIntensity: 1.2 });
  } else if (/_ailes$/.test(m.name)) { m.side = THREE.FrontSide; if (/lampide|rhadama_/.test(m.name)) { r = new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, roughness: .7, side: THREE.FrontSide, iridescence: .35, iridescenceIOR: 1.3, iridescenceThicknessRange: [260, 320] }); } }
  vu.set(m, r); return r;
}
/** Une famille prête à l'emploi : { id: { source, infos } }. */
export function famille(nom) {
  return familles[nom] = familles[nom] || lireGlb(nom).then(g => {
    const F = {}, vu = new Map();
    for (const c of g.scene.children.slice()) {
      const e = c.userData || {}, infos = typeof e.kwfx === 'string' ? JSON.parse(e.kwfx) : e.kwfx || {}; c.updateMatrixWorld(true);
      c.traverse(o => { if (o.isMesh) { o.material = preparer(o.material, vu); o.frustumCulled = false; } });
      F[infos.nom || c.name] = { source: c, infos };
    }
    return F;
  }).catch(e => { delete familles[nom]; throw e; });
}
export const supports = () => famille('supports');
export function modeleDe(id, o) { const m = MODELES[id]; if (!m) return null; o = o || {}; return { f: m.f, nom: (o.stade && m.stades && m.stades[o.stade]) || (o.sexe && m.sexes && m.sexes[o.sexe]) || id }; }

/* ---- la façon de voler et de se tenir de chaque famille
   amp : demi-amplitude du battement en radians ; plan : part du battement qui va d'avant en arrière ; vrille ; dephase : retard de l'aile arrière.
   Les valeurs marquées S viennent d'une mesure publiée (voir les fiches), les autres sont des repères réglés à l'œil sur des vidéos. ---- */
const D = a => a * Math.PI / 180;
export const VOLS = {
  papillon: { amp: D(62), off: D(14), plan: .20, vrille: .22, dephase: .28, plie: .20, sec: .10, pattes: [[.45, .35, .10], [.45, .40, -.02], [.5, .45, -.16]] },
  libellule: { amp: D(37), amp2: D(33), off: D(5), plan: -.42, vrille: .55, dephase: 1.75, plie: .06, sec: 0, pattes: [[.30, .12, .06], [.32, .16, .06], [.34, .20, .05]] },          // S : Li et al. 2018, 73 et 66 degrés de battement
  demoiselle: { amp: D(56), amp2: D(54), off: D(10), plan: -.35, vrille: .55, dephase: Math.PI, plie: .10, sec: 0, pattes: [[.32, .15, .05], [.34, .2, .05], [.36, .25, .03]] },
  abeille: { amp: D(45), off: D(8), plan: .75, vrille: .75, dephase: .1, plie: 0, sec: 0, pattes: [[.4, .3, .05], [.55, .55, -.05], [.6, .85, -.30]] },                                     // S : 90 degrés, Altshuler et al. 2005
  guepe: { amp: D(52), off: D(10), plan: .6, vrille: .7, dephase: .1, plie: .04, sec: 0, pattes: [[.45, .4, .05], [.6, .75, -.10], [.45, 1.05, -.42]] },
  mouche: { amp: D(65), off: D(10), plan: .8, vrille: .75, dephase: 0, plie: 0, sec: 0, pattes: [[.4, .25, .10], [.55, .4, -.05], [.55, .5, -.35]] },
  'mouche-fruits': { amp: D(62), off: D(10), plan: .8, vrille: .75, dephase: 0, plie: 0, sec: 0, pattes: [[.4, .25, .10], [.55, .4, -.05], [.55, .5, -.35]] },
  moustique: { amp: D(21), off: D(12), plan: .9, vrille: .8, dephase: 0, plie: 0, sec: 0, pattes: [[.55, .55, .25], [.75, .7, -.1], [.65, .15, -.95]] },                                // S : environ 40 degrés en tout, Bomphrey et al. 2017
  coccinelle: { amp: D(88), off: D(6), plan: .45, vrille: .7, dephase: 0, plie: .08, sec: 0, ely: [1.85, .62], pattes: [[.8, .55, .12], [1.0, .6, 0], [.95, .65, -.12]] },              // S : 190 degrés, biomimetics 9050282
  scarabee: { amp: D(68), off: D(10), plan: .5, vrille: .7, dephase: 0, plie: .10, sec: 0, ely: [1.05, .60], pattes: [[.85, .5, .15], [1.0, .55, 0], [.9, .7, -.25]] },
  sphinx: { amp: D(55), off: D(6), plan: .45, vrille: .5, dephase: .12, plie: .10, sec: 0, pattes: [[.35, .3, .10], [.35, .35, -.02], [.4, .4, -.16]] },
  maconne: { amp: D(54), off: D(10), plan: .6, vrille: .7, dephase: .1, plie: .04, sec: 0, pattes: [[.45, .4, .06], [.55, .7, -.12], [.35, .95, -.50]] },          // en vol, les longues pattes de derrière pendent
  tenthrede: { amp: D(58), off: D(10), plan: .55, vrille: .6, dephase: .12, plie: .05, sec: 0, pattes: [[.5, .45, .06], [.6, .7, -.08], [.55, .8, -.28]] },
  cetoine: { amp: D(66), off: D(6), plan: .55, vrille: .7, dephase: 0, plie: .10, sec: 0, ely: [.03, .07, .05], pattes: [[.8, .45, .12], [.95, .5, 0], [.85, .6, -.22]] },                              // élytres presque fermés en vol : voir la fiche de la bébête l'argent
  mante: { amp: D(52), off: D(12), plan: .35, vrille: .5, dephase: 0, plie: .12, sec: 0, ely: [1.15, .30], pattes: [[.6, .5, .15], [.7, .5, -.05], [.6, .55, -.30]] },
  grillon: { amp: D(55), off: D(8), plan: .35, vrille: .5, dephase: 0, plie: .12, sec: 0, ely: [1.30, .40, .20], bat: D(24), pattes: [[.6, .45, .12], [.75, .45, -.04], [.55, .55, -.40]] },
  sauterelle: { amp: D(55), off: D(8), plan: .35, vrille: .5, dephase: 0, plie: .12, sec: 0, ely: [1.38, .30, .10], bat: D(40), pattes: [[.55, .45, .10], [.6, .45, -.02], [.35, .30, -.22]] },
  criquet: { amp: D(48), off: D(10), plan: .30, vrille: .5, dephase: 0, plie: .10, sec: 0, ely: [1.45, .28, .06], bat: D(52), pattes: [[.5, .4, .10], [.55, .4, -.02], [.7, .6, -.12]] },                                          // S : 105 degrés pour l'aile de devant, 96 pour l'aile arrière, Snelling et al. 2012
  cigale: { amp: D(56), off: D(8), plan: .55, vrille: .7, dephase: .1, plie: .04, sec: 0, pattes: [[.55, .5, .06], [.65, .6, -.04], [.6, .7, -.22]] },
  punaise: { amp: D(62), off: D(8), plan: .5, vrille: .7, dephase: 0, plie: .08, sec: 0, ely: [1.15, .50], pattes: [[.7, .5, .12], [.85, .5, 0], [.8, .6, -.2]] },
  'punaise-jeune': { amp: 0, off: 0, plan: 0, vrille: 0, dephase: 0, plie: 0, sec: 0, pattes: [[1, 1, 0], [1, 1, 0], [1, 1, 0]] },
  phasme: { amp: 0, off: 0, plan: 0, vrille: 0, dephase: 0, plie: 0, sec: 0, pattes: [[1, 1, 0], [1, 1, 0], [1, 1, 0]] },
  cafard: { amp: 0, off: 0, plan: 0, vrille: 0, dephase: 0, plie: 0, sec: 0, pattes: [[1, 1, 0], [1, 1, 0], [1, 1, 0]] }, fourmi: { amp: 0, off: 0, plan: 0, vrille: 0, dephase: 0, plie: 0, sec: 0, pattes: [[1, 1, 0], [1, 1, 0], [1, 1, 0]] }
};
const _pa = new V3(), _pb = new V3(), _pc = new V3(), _pd = new V3(), _pq = new V3(), _pt = new V3(), _pk = [new V3(), new V3(), new V3()], POSES = [[.6, 0, 0], [0, .8, 0], [.8, .8, 0], [1.5, .8, 0], [.6, .6, .8], [.6, .6, -.8], [2.5, 1.6, 0], [3, 2.5, .8], [3, 2.5, -.8]];
const APPUIS = [[1, 0], [.82, 0], [.64, 0], [1.12, 0], [.46, 0], [.9, 1], [.9, -1], [.7, 1], [.7, -1], [1, 2], [1, -2]], BAS = [[0, -1, 0], [.5, -.86, 0], [-.5, -.86, 0], [0, -.86, .5], [0, -.86, -.5], [.8, -.6, 0], [-.8, -.6, 0], [0, 0, 1], [0, 0, -1]];
const _nt = new V3(), _ra = new V3(), _rb = new V3(), _rr = {}, _nm = new V3();
const _q = new Q4(), _q2 = new Q4(), _q3 = new Q4(), _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _h = new V3(), _m = new M4(), _m2 = new M4(), W = new M4(), IW = new M4();
/** Rotation d'aile dans le repère du modèle : recule (γ), lève (φ), avance (ψ), vrille (τ). s = 1 à gauche, -1 à droite. */
function tourAile(q, s, phi, psi, tau, gam) { q.setFromAxisAngle(Z, s * phi); _q2.setFromAxisAngle(Y, -s * psi); q.multiply(_q2); _q2.setFromAxisAngle(X, tau); q.multiply(_q2); if (gam) { _q2.setFromAxisAngle(X, -gam); q.premultiply(_q2); } return q; }
function repos(q, type, k, s, b) {
  const o = b.ouverture || 0;
  switch (type) {
    case 'papillon': return tourAile(q, s, mel(1.50 - (k - 1) * .02, D(6), o) + (b.frisson || 0) * .5, (k === 1 ? mel(-.42, .02, o) : (b.fausseTete || 0) * s * .16), 0, 0);
    case 'libellule': return tourAile(q, s, -.06 - .22 * (b.pose || 0), (k === 1 ? .10 : .02) + .22 * (b.pose || 0), 0, 0);
    case 'demoiselle': return tourAile(q, s, mel(1.52, .9, o), 0, 0, 1.22 + (k - 1) * .02);
    case 'abeille': return tourAile(q, s, .12 - (k - 1) * .05, k === 1 ? -1.12 : -.98, .06, 0);
    case 'guepe': return tourAile(q, s, .10 - (k - 1) * .06, k === 1 ? -1.22 : -1.12, .55, 0);
    case 'mouche': return tourAile(q, s, .13, -.92, .05, 0);
    case 'mouche-fruits': return tourAile(q, s, -.05 + (b.parade || 0) * .9, -.60 + (b.parade || 0) * .55, .32 - (b.parade || 0) * 1.2, 0);
    case 'moustique': return tourAile(q, s, .14, -1.38, .05, 0);
    case 'sphinx': return tourAile(q, s, k === 1 ? -.22 + (b.frisson || 0) * .3 : -.20, k === 1 ? -.86 : -1.12, k === 1 ? .10 : 0, 0);
    case 'cigale': return tourAile(q, s, k === 1 ? .10 : .02, k === 1 ? -1.44 : -1.36, k === 1 ? 1.02 : .80, 0);   // en toit : bord d'attaque vers le bas, bords arrière réunis au-dessus de l'abdomen
    case 'maconne': return tourAile(q, s, .16 - (k - 1) * .07, k === 1 ? -1.34 : -1.20, .10, 0);          // au repos, couchées sur le dos sans se plier en long
    case 'tenthrede': return tourAile(q, s, .10 - (k - 1) * .06, k === 1 ? -1.24 : -1.10, .08, 0);
    default: return tourAile(q, s, .02, -1.35, 0, 0);
  }
}

/* ------------------------------------------------------------------ un insecte à l'écran */
export class Modele {
  constructor(b, SU, src, nom) {
    this.b = b; this.nom = nom; this.infos = src.infos; if (PROCHE[src.infos.famille]) { src.infos.sorte = src.infos.famille; src.infos.famille = PROCHE[src.infos.famille]; } this.type = VOLS[src.infos.famille] ? src.infos.famille : 'larve'; this.vol = VOLS[this.type] || null; this.larve = !this.vol;
    const R = this.racine = SU.clone(src.source); R.position.set(0, 0, 0); R.updateMatrixWorld(true);
    this.os = {}; R.traverse(o => { if (o.isBone) { const n = (o.userData && o.userData.name) || o.name, Q = new Q4(), P = new V3(); o.matrixWorld.decompose(P, Q, _a); const par = o.parent && o.parent.isBone ? o.parent.getWorldQuaternion(new Q4()) : new Q4(); this.os[n] = { o, n, q0: o.quaternion.clone(), p0: o.position.clone(), Q, P, Qp: par, Qpi: par.clone().invert(), M0: o.matrixWorld.clone() }; } });
    this.niveaux = {}; R.traverse(o => { if (o.isMesh) { const t = (o.name + ' ' + (o.parent ? o.parent.name : '')).match(/-(haut|moyen|loin)/); (this.niveaux[t ? t[1] : 'haut'] = this.niveaux[t ? t[1] : 'haut'] || []).push(o); o.userData.partage = true; } });
    this.pivot = new THREE.Group(); this.pivot.rotation.y = Math.PI / 2; this.pivot.updateMatrix(); this.pivot.add(R); this.hauteur = -(src.infos.sol || 0); this.phase = b.r() * TAU; this.cycle = 0; this.t = b.r() * 30;
    this.pieds = []; for (let i = 1; i <= 3; i++) for (const c of ['G', 'D']) this.patte(i, c); if (this.pieds.length && globalThis.KwFX_CONTACTS) { let y = 1e9; for (const p of this.pieds) y = Math.min(y, p.H.y); this.hauteur = Math.max(this.hauteur, -y + .025 * (src.infos.longueur || 0)); }   /* la hanche la plus basse reste au-dessus de ce qui la porte (cafard) */ this.etalement(); this.chaine = ['abdo1', 'abdo2', 'abdo3', 'abdo4', 'abdo5', 'abdo6'].map(n => this.os[n]).filter(Boolean); this.anneaux = []; for (let i = 1; this.os['seg' + i]; i++) this.anneaux.push(this.os['seg' + i]);
    this.ailes = []; for (const k of [1, 2]) for (const c of ['G', 'D']) { const a = this.os['aile' + k + '_' + c]; if (a) this.ailes.push({ k, g: c === 'G', s: a.P.x >= 0 ? 1 : -1 /* le côté où l'aile est vraiment : chez le monarque africain les noms sont croisés, il repliait ses ailes sous lui */, a, b: this.os['aile' + k + 'b_' + c], q: new Q4(), qr: new Q4() }); }
    if (this.type === 'guepe') for (const w of this.ailes) { const x = Math.abs(_a.set(1, 0, 0).applyQuaternion(w.a.Q).y), z = Math.abs(_b.set(0, 0, 1).applyQuaternion(w.a.Q).y); w.corde = x < z ? 'x' : 'z'; }   // au repos, l'aile de la guêpe à papier se plie en deux dans sa longueur
    this.niveau(b.niveauVoulu || 'moyen'); this.flou = 0; this.deplie = 0; this.poserTout();
  }
  patte(i, c) {
    const o = n => this.os[`p${i}_${n}_${c}`], h = o('hanche'); if (!h) return; const f = o('femur'), t = o('tibia'), r = o('tarse'), L = (this.infos.L || {})[`p${i}_tarse`] || .1 * this.infos.longueur;
    const H = f.P, K = t.P, A = r.P, T = A.clone().add(_a.set(0, 1, 0).applyQuaternion(r.Q).multiplyScalar(L)), dHA = A.clone().sub(H).normalize(), pole = K.clone().sub(H); pole.addScaledVector(dHA, -pole.dot(dHA)).normalize();
    const base = (d, m) => { const x = d.clone().normalize(), y = m.clone().addScaledVector(x, -m.dot(x)).normalize(), z = new V3().crossVectors(x, y); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, z)).invert(); };
    const D1 = K.clone().sub(H), D2 = A.clone().sub(K), D3 = T.clone().sub(A);
    this.pieds.push({ i: i - 1, s: c === 'G' ? 1 : -1, h, f, t, r, H: H.clone(), T, D3, l1: D1.length(), l2: D2.length(), l3: L, pole, B1: base(D1, pole).multiply(f.Q), B2: base(D2, pole).multiply(t.Q), B3: base(D3, pole).multiply(r.Q), groupe: (i + (c === 'G' ? 0 : 1)) % 2, sol: false, pos: new V3(), nor: new V3(0, 1, 0), dep: new V3(), cib: new V3(), u: 1, cour: T.clone(), dir: D3.clone().normalize(), dc: D3.clone().normalize() });
  }
  etalement() { let a = 0; for (const p of this.pieds) a = Math.max(a, Math.hypot(p.T.x, p.T.z)); this.rayon = a; const m = this.pieds[2]; this.pasMax = m ? (m.l1 + m.l2) * .75 : .3 * (this.infos.longueur || 1); }
  niveau(n) { if (!this.niveaux[n]) n = 'haut'; if (this.niv === n) return; this.niv = n; for (const k in this.niveaux) for (const o of this.niveaux[k]) o.visible = k === n; }
  /** Tourne un os d'une rotation donnée dans le repère du modèle (l'os suit toujours son parent). */
  tourner(os, R) { os.o.quaternion.copy(os.Qpi).multiply(R).multiply(os.Qp).multiply(os.q0); }
  axe(os, x, y, z) { if (!os) return; _q3.setFromEuler(new THREE.Euler(x || 0, y || 0, z || 0, 'YXZ')); this.tourner(os, _q3); }

  /* ---- ailes ---- */
  majAiles(dt) {
    const b = this.b, V = this.vol, hz = (b.hzReel || 0) * b.facteurTemps(), aff = Math.min(hz, 14), f = doux(b.fVol), pl = b.ia.plane || 0; this.phase += dt * TAU * aff; if (this.phase > 1e5) this.phase -= TAU * 1e4;
    const flou = hz > 14 && f > .25 && V.amp > 0 && pl < .9; this.flou = flou ? 1 : 0; const co = b.dephaseVol != null ? b.dephaseVol : V.dephase;
    if (V.ely) this.elytres(dt, f);
    for (const w of this.ailes) {
      const A = (w.k === 2 && V.amp2 ? V.amp2 : V.amp) * (b.ampleur || 1) * (1 - pl) * (V.ely ? this.deplie : 1), th = this.phase - (w.k === 2 ? co : 0), c = Math.cos(th), s = Math.sin(th); w.A = A;
      this.battre(_q, w, A, c, s, pl); repos(w.qr, this.type, w.k, w.s, b); if (V.ely) tourAile(w.qr, w.s, .05, mel(-1.42, 0, this.deplie), 0, 0);
      w.q.copy(w.qr).slerp(_q, V.ely ? f * this.deplie : f); this.tourner(w.a, w.q); if (w.b) { _q3.setFromAxisAngle(Z, w.s * V.plie * s * f * (1 - pl) * (V.ely ? this.deplie : 1)); this.tourner(w.b, _q3); }
      if (w.corde) w.a.o.scale[w.corde] = mel(.46, 1, f);
      if (V.ely) w.a.o.scale.setScalar(mel(.03, 1, doux(this.deplie * 1.25)));
    }
    if (this.fantomes || flou) this.majFantomes(flou, f, pl);
    for (const c of ['G', 'D']) { const h = this.os['bal_' + c]; if (h) { _q3.setFromAxisAngle(Z, (c === 'G' ? 1 : -1) * -.55 * Math.cos(this.phase) * f); this.tourner(h, _q3); } }
    b.statsVol.battements += (b.hzReel || 0) * dt * b.facteurTemps() * f * (1 - pl);
  }
  battre(q, w, A, c, s, pl) { const V = this.vol, phi = V.off + A * (c + V.sec * Math.cos(2 * this.phase)) + pl * D(6) + (this.b.frisson || 0) * .12; return tourAile(q, w.s, phi, (this.type === 'papillon' ? .06 : 0) + V.plan * A * c * (this.type === 'libellule' || this.type === 'demoiselle' ? 1 : -1) + (this.type === 'papillon' ? V.plan * s : 0), V.vrille * -s * (A > 0 ? 1 : 0) * (1 - pl), 0); }
  /* coléoptères : les élytres s'ouvrent, puis l'aile cachée se déplie (vidéo de coccinelle au ralenti : environ une demi-seconde chacun) */
  elytres(dt, f) {
    const b = this.b, V = this.vol, ouvre = b.ely != null ? b.ely : f, d = b.deplieVoulu != null ? b.deplieVoulu : (f > .05 ? 1 : 0); this.eo = vers(this.eo || 0, ouvre, dt * 9 * Math.min(1, b.facteurTemps() * 4)); this.deplie = vers(this.deplie, d, dt * 8);
    if (Math.abs(this.deplie - d) < .004) this.deplie = d; const e = doux(this.eo), tr = V.bat ? V.bat * Math.cos(this.phase) * e * this.deplie * (1 - (b.ia.plane || 0)) : this.flou ? Math.sin(this.t * 60) * .02 : 0, ch = b.chant || 0, fr = b.frotte || 0;   // b.chant : ailes de devant levées ; b.frotte : elles glissent l'une sur l'autre
    for (const c of ['G', 'D']) { const s = c === 'G' ? 1 : -1, o = this.os['ely_' + c]; if (!o) continue; _q3.setFromAxisAngle(Z, s * (V.ely[1] * e + tr)); _q2.setFromAxisAngle(Y, -s * (V.ely[0] * e + ch * (.10 + .13 * fr))); _q3.multiply(_q2); _q2.setFromAxisAngle(X, (V.ely[2] == null ? .28 : V.ely[2]) * e + ch * (V.chant == null ? .62 : V.chant)); _q3.multiply(_q2); this.tourner(o, _q3); }
  }
  /* aile trop rapide pour l'œil : la même aile montrée à sept moments de son battement, plus dense là où elle ralentit (bouts de course) */
  creerFantomes() {
    this.fantomes = []; const src = (this.niveaux.moyen || this.niveaux.haut).find(o => /_ailes$/.test(o.material.name)); if (!src || !src.skeleton) return; const g = src.geometry, sk = src.skeleton, os0 = Object.values(this.os).find(o => o.o === sk.bones[0]), DQ = new M4().multiplyMatrices(os0.M0, sk.boneInverses[0]).multiply(src.bindMatrix);
    const P = g.attributes.position, J = g.attributes.skinIndex, G = g.attributes.skinWeight, pos = new Float32Array(P.count * 3), dom = new Int16Array(P.count);
    for (let i = 0; i < P.count; i++) { _a.fromBufferAttribute(P, i).applyMatrix4(DQ).toArray(pos, i * 3); let m = -1, q = 0; for (let k = 0; k < 4; k++) { const w = G.getComponent(i, k); if (w > m) { m = w; q = J.getComponent(i, k); } } const n = (sk.bones[q].userData.name || sk.bones[q].name).match(/aile(\d)b?_([GD])/); dom[i] = n ? (n[1] === '1' ? 0 : 2) + (n[2] === 'G' ? 0 : 1) : -1; }
    const attr = new THREE.BufferAttribute(pos, 3), I = g.index, mat = src.material.clone(); mat.transparent = true; mat.depthWrite = false; mat.side = THREE.DoubleSide; mat.opacity = src.material.transparent ? .34 : .20; if (mat.iridescence) mat.iridescence = .5; this.matFantome = mat;
    for (const w of this.ailes) { const k = (w.k - 1) * 2 + (w.g ? 0 : 1), t = []; for (let i = 0; i < I.count; i += 3) if (dom[I.getX(i)] === k) t.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); if (!t.length) continue; const h = new THREE.BufferGeometry(); h.setAttribute('position', attr); h.setAttribute('normal', g.attributes.normal); h.setAttribute('uv', g.attributes.uv); h.setIndex(t); const M = new THREE.InstancedMesh(h, mat, 7); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.castShadow = false; M.userData.partage = true; this.racine.add(M); this.fantomes.push({ M, w }); }
  }
  majFantomes(oui, f, pl) {
    if (!this.fantomes) this.creerFantomes(); const vis = oui && this.fantomes.length > 0; for (const o of this.niveaux[this.niv]) if (/_ailes$/.test(o.material.name)) o.visible = !vis;
    for (const F of this.fantomes) { F.M.visible = vis; if (!vis) continue; const w = F.w, H = w.a.P, dec = (this.phase * .13 + w.k * .3) % 1; for (let k = 0; k < 7; k++) { const u = (k + dec) / 7, th = Math.PI * 2 * u, c = Math.cos(th); this.battre(_q, w, w.A, c, Math.sin(th), pl); _q3.copy(w.qr).slerp(_q, f); _m.makeRotationFromQuaternion(_q3); _m2.makeTranslation(-H.x, -H.y, -H.z); _m.multiply(_m2); _m2.makeTranslation(H.x, H.y, H.z); F.M.setMatrixAt(k, _m.premultiply(_m2)); } F.M.instanceMatrix.needsUpdate = true; }
  }

  /* ---- pattes ---- */
  repereMonde() { const b = this.b, o = b.objet, c = b.corps; o.updateMatrix(); c.updateMatrix(); W.multiplyMatrices(o.matrix, c.matrix).multiply(this.pivot.matrix); return W; }
  /* mante : les pattes de devant restent pliées, prêtes ; b.frappe (0 à 1) les lance en avant, d'un coup */
  ravisseuse(p) {
    const b = this.b, u = p.i === 0 ? borne(b.frappe || 0, 0, 1) : 0, L = p.l1 + p.l2 + p.l3, A = _a.set(p.s * .05, .74, .67).normalize().multiplyScalar(p.l1 * .46).add(p.H), d = _c.set(-p.s * .05, -.35, .94).normalize(); A.y += Math.sin(this.t * 1.3) * .006 * this.infos.longueur; A.addScaledVector(d, p.l3);
    _d.set(p.H.x + p.s * .02 * L, p.H.y + .20 * L, p.H.z + .90 * L); return { p: A.clone().lerp(_d, u), d: d.clone().lerp(_e.set(0, -.15, 1), u).normalize(), k: u > 0 ? 60 : 12 };
  }
  neutre(p, out, etale) { out.copy(p.T); if (etale) { out.x *= 1 + etale; out.z *= 1 + etale; } return out.applyMatrix4(W); }
  contact(pt, nor) { const b = this.b; if (b.contact && b.contact(pt, nor)) return true; nor.set(0, 1, 0).applyQuaternion(b.objet.quaternion); pt.addScaledVector(nor, -_e.copy(pt).sub(b.objet.position).dot(nor)); }
  /** Où ce pied peut vraiment se poser : le support, à portée de la patte ; sinon plus près du corps. */
  appui(p, but, nor) {
    const n0 = nor.clone(), b0 = but.clone(), c = new V3(p.H.x * .7 + p.T.x * .3, p.T.y, p.H.z * .7 + p.T.z * .3).applyMatrix4(W), max = (p.l1 + p.l2) * .985, min = Math.abs(p.l1 - p.l2) * 1.05, t = new V3(), S = this.b.solide, b1 = this.b; let mieux = 1e9, q = null, qn = null;
    const cote = S ? new V3(0, 0, .11 * this.infos.longueur).transformDirection(W).multiplyScalar(.11 * this.infos.longueur * b1.objet.scale.x) : null; for (const [k, u] of S ? APPUIS : APPUIS.slice(0, 5)) { if (u && mieux < .05 * this.infos.longueur) break; but.lerpVectors(c, b0, k); if (u) but.addScaledVector(cote, u); nor.copy(n0); const tenu = this.contact(but, nor); const dd = _pd.copy(p.dir); if (S) { _nm.copy(nor).transformDirection(IW); const q = -dd.dot(_nm); if (q < .42) dd.addScaledVector(_nm, q - .42).normalize(); } t.copy(but).applyMatrix4(IW).addScaledVector(dd, -p.l3); const d = t.distanceTo(p.H); let x = Math.max(0, d - max, min - d); if (S) { _ra.copy(p.H).applyMatrix4(W); _rb.copy(but).addScaledVector(nor, .02 * this.infos.longueur).sub(_ra); const l = _rb.length(); if (l > 1e-6 && S.rayon(_ra, _rb.multiplyScalar(1 / l), l, _rr)) x += .04 * this.infos.longueur; if (!tenu && b1.contact) x += .3 * this.infos.longueur; }   /* pas à travers une feuille ou un bord */ if (x <= 1e-6) return; if (x < mieux) { mieux = x; q = but.clone(); qn = nor.clone(); } }
    but.copy(q); nor.copy(qn);
  }
  majPattes(dt) {
    if (!this.pieds.length) return; const b = this.b, e = b.objet.scale.x, sol = !!b.auSol; this.repereMonde(); IW.copy(W).invert(); const v = b.v || 0, om = Math.abs(b.omega || 0), pas = this.pasMax * e * borne(.45 + v / Math.max(.001, (b.vMarche || 10) * e) * .55, .45, 1.15), g = b.gestes;
    let bouge = v > .02 * e * this.infos.longueur || om > .15; const cadence = (v + om * this.rayon * e * .8) / Math.max(1e-6, pas * 2);
    if (sol && !bouge) for (const p of this.pieds) if (p.sol && !(g && g.pieds && g.pieds[this.pieds.indexOf(p)]) && p.pos.distanceTo(this.contactDe(p, _d)) > pas * .30) { bouge = true; break; }
    this.cycle = (this.cycle + dt * borne(Math.max(cadence, bouge && cadence < .6 ? 1.6 : 0), 0, 26)) % 1; const sw = .46;
    _h.set(1, 0, 0).applyQuaternion(b.objet.quaternion);
    this.pieds.forEach((p, k) => {
      const ge = (g && g.pieds && g.pieds[k]) || (this.type === 'mante' && p.i === 0 ? this.ravisseuse(p) : null), perdue = this.pattePerdue === k; p.f.o.scale.setScalar(perdue ? .001 : 1); p.perdue = perdue; if (perdue) { p.leve = true; return; }
      if (sol) {
        if (!p.sol) { p.sol = true; p.u = 0; p.dep.copy(p.cour).applyMatrix4(W); this.neutre(p, p.cib, b.etale); this.appui(p, p.cib, p.nor); p.pos.copy(p.dep); p.vit = 14; }
        const ph = (this.cycle + p.groupe * .5) % 1;
        if (p.u >= 1 && bouge && ph < sw && !p.fait && !ge) { p.u = 0; p.fait = true; p.dep.copy(p.pos); p.vit = 0; }
        if (ph >= sw) p.fait = false;
        if (p.u < 1) {
          p.u = Math.min(1, p.u + dt * (p.vit || Math.max(5, cadence / sw))); this.neutre(p, _c, b.etale); _c.addScaledVector(_h, borne(v * (1 - sw) / Math.max(.3, cadence) * .5, 0, pas * .55)); if (!p.vit || p.u >= 1) { _d.copy(p.nor); this.appui(p, _c, _d); p.nor.lerp(_d, .5).normalize(); p.cib.copy(_c); }
          const u = doux(p.u); p.pos.lerpVectors(p.dep, p.cib, u).addScaledVector(p.nor, Math.sin(Math.PI * p.u) * pas * (p.vit ? .05 : .22)); if (p.u >= 1) { p.pos.copy(p.cib); }
        }
        _a.copy(p.pos).applyMatrix4(IW); _c.copy(p.dir);
        if (!ge) { p.cour.copy(_a); if (b.solide) { _nm.copy(p.nor).transformDirection(IW); const k = -_c.dot(_nm); if (k < .42) _c.addScaledVector(_nm, k - .42).normalize(); } p.dc.lerp(_c, borne(dt * 14, 0, 1)).normalize(); }   // la cheville reste au-dessus de ce que le pied touche
      } else {
        p.sol = false; p.u = 1; p.fait = false; const T = this.vol.pattes[p.i], tr = b.train || 0, L = this.infos.longueur; _a.copy(p.T).sub(p.H); _a.set(_a.x * T[0], _a.y * T[1], _a.z * T[0] + T[2] * L).add(p.H); _a.x += Math.sin(this.t * 2.3 + k) * .008 * L; _a.y += Math.sin(this.t * 3.1 + k * 2) * .010 * L; _d.copy(p.T); _d.y -= .06 * L; _a.lerp(_d, doux(tr)); _c.set(p.dir.x * .4, -.45, -.9).normalize().lerp(p.dir, doux(tr)).normalize();
        if (!ge) { p.cour.lerp(_a, borne(dt * 11, 0, 1)); p.dc.lerp(_c, borne(dt * 11, 0, 1)).normalize(); }
      }
      if (ge) { p.cour.lerp(ge.p, borne(dt * (ge.k || 16), 0, 1)); if (ge.d) p.dc.lerp(ge.d, borne(dt * 12, 0, 1)).normalize(); p.leve = true; } else if (p.leve) { p.leve = false; if (sol) { p.u = 0; p.vit = 9; p.dep.copy(p.cour).applyMatrix4(W); } }
      this.plier(p, b.solide && (ge || !sol) ? this.retenir(p, _nt.copy(p.cour), p.dc) : p.cour, p.dc);
    });
  }
  contactDe(p, out) { this.neutre(p, out, this.b.etale); this.appui(p, out, p.nor.clone()); return out; }
  /** Deux segments jusqu'à la cheville, puis le tarse vers le pied. T : bout du pied, dt : direction du tarse, dans le repère du modèle. */
  plier(p, T, dir) {
    const S = this.b.solide; if (!S) return this.plierA(p, T, dir, p.pole); const Q = this.plierA(p, T, dir, p.pole, 1); let g = this.coupee(p, Q); if (g > 0) {   // la patte passerait à travers : la cheville se relève, le genou s'écarte ou monte, et on garde ce qui gêne le moins
      const N = _nm.copy(p.sol ? p.nor : Y); if (p.sol) N.transformDirection(IW); let m = null; for (const [u, k, l] of POSES) { const d = _pd.copy(dir).addScaledVector(N, -u).normalize(), q = _pq.copy(p.pole).addScaledVector(N, k); q.x += p.s * l; q.normalize(); const T1 = _pt.copy(T).addScaledVector(N, u * .008 * this.infos.longueur), x = this.coupee(p, this.plierA(p, T1, d, q, 1)); if (x < g - 1e-6) { g = x; m = [T1.clone(), d.clone(), q.clone()]; if (!x) break; } }
      if (m) return this.plierA(p, m[0], m[1], m[2]); } return this.plierA(p, T, dir, p.pole);
  }
  /** Combien les trois segments d'une patte passent à travers le décor (le bout du pied, qui touche, ne compte pas). */
  coupee(p, Q) { const S = this.b.solide; let g = 0; _pa.copy(p.H).applyMatrix4(W); for (let i = 0; i < 3; i++) { _pb.copy(Q[i]); if (i === 2) _pb.lerp(Q[1], .22); _pb.applyMatrix4(W); _pc.copy(_pb).sub(_pa); const l = _pc.length(); if (l > 1e-6) { _pc.multiplyScalar(1 / l); const h = S.rayon(_pa, _pc, l, _rr); if (h) g += .004 * this.infos.longueur + Math.abs((l - h.t) * (h.nx * _pc.x + h.ny * _pc.y + h.nz * _pc.z)); } _pa.copy(_pb); if (i === 1) _pa.copy(Q[1]).applyMatrix4(W); } return g; }
  plierA(p, T, dir, pole, essai) {
    const H = p.H, A = _d.copy(T).addScaledVector(dir, -p.l3), x = _a.copy(A).sub(H); let L = x.length(); const max = (p.l1 + p.l2) * .9995, min = Math.abs(p.l1 - p.l2) * 1.02 + 1e-5; x.multiplyScalar(1 / Math.max(L, 1e-6)); if (L > max) { L = max; A.copy(H).addScaledVector(x, L); } if (L < min) { L = min; A.copy(H).addScaledVector(x, L); }
    const y = _b.copy(pole).addScaledVector(x, -pole.dot(x)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(x, -x.y); y.normalize(); const c = borne((p.l1 * p.l1 + L * L - p.l2 * p.l2) / (2 * p.l1 * L), -1, 1), s = Math.sqrt(1 - c * c), K = _c.copy(H).addScaledVector(x, p.l1 * c).addScaledVector(y, p.l1 * s); if (essai) { _pk[0].copy(K); _pk[1].copy(A); _pk[2].copy(T).sub(A).normalize().multiplyScalar(p.l3).add(A); return _pk; }
    const orienter = (os, B, d, qp) => { const u = d.normalize(), v = _e.copy(y).addScaledVector(u, -y.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 1, 0).addScaledVector(u, -u.y); v.normalize(); _m.makeBasis(u, v, new V3().crossVectors(u, v)); const Q = new Q4().setFromRotationMatrix(_m).multiply(B); os.o.quaternion.copy(qp).invert().multiply(Q); return Q; };
    const Q1 = orienter(p.f, p.B1, new V3().subVectors(K, H), p.h.Q), Q2 = orienter(p.t, p.B2, new V3().subVectors(A, K), Q1); orienter(p.r, p.B3, new V3().subVectors(T, A), Q2); p.bout = p.bout || new V3(); p.bout.copy(A).addScaledVector(new V3().subVectors(T, A).normalize(), p.l3);
  }
  /** Bouts des pieds dans le repère du parent de l'objet (pour les tests : un pied posé touche son support). */
  bouts() { this.repereMonde(); return this.pieds.map(p => ({ p: p.bout.clone().applyMatrix4(W), sol: p.sol && p.u >= 1 && !p.leve, k: p.i * 2 + (p.s > 0 ? 0 : 1) })); }

  /* ---- contacts : ce que l'insecte occupe, pour ne rien traverser (KwFX_CONTACTS) ----
     Des lignes qui partent de chaque os et finissent aux points les plus avancés de sa peau, ailes au repos, sans les pattes : [ax, ay, az, bx, by, bz, ...] dans le repère de l'objet. */
  gabarit() {
    if (this._gab) return this._gab; const b = this.b, sv = [b.fVol, this.eo, this.deplie, b.ouverture, this.phase, b.statsVol.battements]; if (!this.larve) { b.fVol = 0; this.eo = 0; this.deplie = 0; b.ouverture = 0; this.majAiles(0); } b.objet.updateMatrixWorld(true);
    const I = new M4().copy(b.corps.matrixWorld).invert(), h = this.hauteur, par = new Map(), P = new V3(); for (const m of this.niveaux.haut || this.niveaux.moyen) { if (!m.isSkinnedMesh) continue; const g = m.geometry, J = g.attributes.skinIndex, G = g.attributes.skinWeight, n = g.attributes.position.count, pas = Math.max(1, Math.floor(n / 9000)); for (let i = 0; i < n; i += pas) { let w = -1, q = 0; for (let k = 0; k < 4; k++) { const x = G.getComponent(i, k); if (x > w) { w = x; q = J.getComponent(i, k); } } const o = m.skeleton.bones[q], nom = o.userData.name || o.name; if (/^p\d_|trompe|rostre|spirale|pollen|mand|osme|^bal/.test(nom)) continue; m.getVertexPosition(i, P); m.localToWorld(P).applyMatrix4(I); P.y += h; let l = par.get(o); if (!l) par.set(o, l = []); l.push(P.x, P.y, P.z); } }
    const S = [], D = []; for (let i = 0; i < 14; i++) { const y = 1 - 2 * (i + .5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    for (const [o, l] of par) { P.setFromMatrixPosition(o.matrixWorld).applyMatrix4(I); P.y += h; const vu = new Set(), aile = /^aile|^ely/.test(o.userData.name || o.name); for (const d of aile ? D : BAS.concat(D.filter((_, i) => i % 3 === 0))) { let m = -1e9, q = 0; for (let i = 0; i < l.length; i += 3) { const x = l[i] * d[0] + l[i + 1] * d[1] + l[i + 2] * d[2]; if (x > m) { m = x; q = i; } } if (vu.has(q)) continue; vu.add(q); S.push(P.x, P.y, P.z, l[q], l[q + 1], l[q + 2]); } }
    const T = this.os.thorax; if (T) { const c = new V3().setFromMatrixPosition(T.o.matrixWorld).applyMatrix4(I); for (const n in this.os) if (/^(tete|abdo\d|seg\d+)$/.test(n)) { P.setFromMatrixPosition(this.os[n].o.matrixWorld).applyMatrix4(I); S.push(c.x, c.y + h, c.z, P.x, P.y + h, P.z); }
      for (const p of this.pieds) { P.setFromMatrixPosition(p.f.o.matrixWorld).applyMatrix4(I); S.push(c.x, c.y + h, c.z, P.x, P.y + h - .015 * this.infos.longueur, P.z); } }   // les hanches aussi restent du bon côté
    [b.fVol, this.eo, this.deplie, b.ouverture, this.phase, b.statsVol.battements] = sv; return this._gab = new Float32Array(S);
  }
  /** L'antenne qui rencontre une feuille, une tige ou la terre se lève et reste dessus, puis redescend doucement en tâtant. Rend l'angle. */
  tater(c, a, a2, dt) {
    const F = this.antBout = this.antBout || {}; let q = F[c]; if (q === undefined) { q = null; const o = (a2 || a).o, v = new V3(), z = new V3(); o.updateWorldMatrix(true, false); a.o.updateWorldMatrix(true, false); z.setFromMatrixPosition(a.o.matrixWorld); let m = 0; for (const x of this.niveaux.haut || []) { if (!x.isSkinnedMesh) continue; const k = x.skeleton.bones.indexOf(o), g = x.geometry, J = g.attributes.skinIndex, G = g.attributes.skinWeight; if (k < 0) continue; x.updateWorldMatrix(true, false); for (let i = 0; i < J.count; i++) for (let j = 0; j < 4; j++) if (J.getComponent(i, j) === k && G.getComponent(i, j) > .5) { x.getVertexPosition(i, v); x.localToWorld(v); const d = v.distanceTo(z); if (d > m) { m = d; q = q || new V3(); q.copy(v); } } } if (q) { o.worldToLocal(q); } F[c] = q; }
    const L = this.leve = this.leve || { G: 0, D: 0 }; if (!q) return 0; (a2 || a).o.updateWorldMatrix(true, false); const S = this.b.solide; _pa.setFromMatrixPosition(a.o.matrixWorld); let pris = false; const voir = () => { _pc.copy(_pb).sub(_pa); const l = _pc.length(); if (l > 1e-6 && S.rayon(_pa, _pc.multiplyScalar(1 / l), l * 1.04, _rr)) pris = true; _pa.copy(_pb); }; if (a2) { _pb.setFromMatrixPosition(a2.o.matrixWorld); voir(); } _pb.copy(q).applyMatrix4((a2 || a).o.matrixWorld); voir(); L[c] = pris ? Math.min(1.5, L[c] + dt * 9) : Math.max(0, L[c] - dt * .5); return L[c];
  }
  /** Une patte qui passerait à travers une feuille, une tige ou la terre s'arrête dessus. T : le bout du pied, repère du modèle. */
  retenir(p, T, dir) { const S = this.b.solide; if (!S) return T; if (p.sol && this.b.auSol) { const y = -this.b.corps.position.y + .02 * this.infos.longueur; if (T.y < y) T.y = y; if (dir.y < -.12) dir.setComponent(1, -.12).normalize(); } const a = _ra.copy(p.H).applyMatrix4(W), d = _rb.copy(T).applyMatrix4(W).sub(a), l = d.length(); if (l < 1e-6) return T; d.multiplyScalar(1 / l); const h = S.rayon(a, d, l * .97, _rr); if (!h) return T; return T.copy(a).addScaledVector(d, Math.max(l * .25, h.t - .01 * l)).applyMatrix4(IW); }

  /* ---- corps, tête, antennes, trompe ---- */
  majCorps(dt) {
    const b = this.b, t = this.t, n = this.chaine.length, fv = doux(b.fVol), type = this.type;
    if (n) { const resp = type === 'abeille' || type === 'guepe' || type === 'maconne' ? .035 * Math.sin(t * 7) : .012 * Math.sin(t * 1.7), pl = (b.abdo || 0) + (type === 'papillon' ? .30 * Math.cos(this.phase) * fv * (1 - (b.ia.plane || 0)) : 0) + (type === 'guepe' ? .30 * fv : 0) + (type === 'mouche' ? .10 * fv : 0); this.chaine.forEach((o, i) => { const k = n > 1 ? (i ? 1.15 : .4) / n : 1; this.axe(o, -(pl * k * 1.2) + resp / n * (i + 1), (b.abdoCote || 0) * k, 0); if (type === 'abeille' || type === 'guepe') o.o.scale.set(1, 1 + .012 * Math.sin(t * 7), 1); }); }
    const T = b.tete || {}; b.teteLisse = b.teteLisse || { x: 0, y: 0, z: 0 }; for (const k of ['x', 'y', 'z']) b.teteLisse[k] = vers(b.teteLisse[k], T[k] || 0, dt * 9); this.axe(this.os.tete, b.teteLisse.x, b.teteLisse.y, b.teteLisse.z);
    const vif = type === 'fourmi' ? 5.5 : type === 'mante' || type === 'phasme' ? .7 : type === 'guepe' || type === 'maconne' || type === 'abeille' || type === 'tenthrede' ? 3.2 : type === 'cafard' || type === 'grillon' ? 2.2 : type === 'cigale' ? .5 : 1.1, am = type === 'fourmi' ? .30 : type === 'cafard' || type === 'grillon' ? .24 : type === 'sauterelle' ? .16 : .10;
    for (const c of ['G', 'D']) { const s = c === 'G' ? 1 : -1, a = this.os['ant_' + c], a2 = this.os['ant2_' + c], w = b['antenne' + c] || 0, lv = a && b.solide ? this.tater(c, a, a2, dt) : 0; if (a) this.axe(a, Math.sin(t * vif + s) * am - (b.antenneHaut || 0) * (1 - Math.min(1, lv)) - w * .5 - lv, s * (Math.sin(t * vif * .73 + s * 2) * am * .8 - w * .9 - Math.max(0, lv - .7) * .8), 0); if (a2) this.axe(a2, Math.sin(t * vif * 1.3 + s * 1.7) * am * .7 + w * .5, s * Math.sin(t * vif * .9 + s) * am * .5, 0); const m = this.os['mand_' + c]; if (m) this.axe(m, 0, s * -(b.mache || 0) * (.25 + .25 * Math.sin(t * 13)), 0); }
    const tr = this.os.trompe; if (tr) { const u = this.boit = vers(this.boit || 0, b.trompe || 0, dt * 3.2), sp = this.os.spirale; if (sp) { sp.o.scale.setScalar(Math.max(.001, 1 - doux(u * 2.2))); tr.o.scale.setScalar(Math.max(.001, doux(u * 1.3 - .15))); this.axe(tr, .12 * Math.sin(t * 2.6) * u, .10 * Math.sin(t * 1.9) * u, 0); } else if (type === 'abeille') { tr.o.scale.setScalar(mel(.35, 1, doux(u))); } else if (type === 'moustique') this.axe(tr, u * .55, 0, 0); else tr.o.scale.set(1, mel(.62, 1.05 + .06 * Math.sin(t * 9) * u, doux(u)), 1); }
    const ro = this.os.rostre; if (ro) { this.bec = vers(this.bec || 0, b.trompe || 0, dt * 3); this.axe(ro, -1.15 * doux(this.bec), 0, 0); }   // cigale, punaise : le bec replié descend dans la plante
    if (b.allonge != null && n) this.chaine.forEach(o => o.o.scale.set(1, 1 + b.allonge, 1));
    for (const c of ['G', 'D']) { const p = this.os['pollen_' + c]; if (p) p.o.scale.setScalar(Math.max(.001, b.pollen || 0)); const o = this.os['osme_' + c]; if (o) { const u = this['osm' + c] = vers(this['osm' + c] || 0, b.osmeterium || 0, dt * 7); o.o.scale.setScalar(Math.max(.001, u)); } }
  }
  /* ---- larves ---- */
  majLarve(dt) {
    const b = this.b, t = this.t, F = this.infos.famille;
    if (F === 'chenille') {     // l'onde part de la queue : chaque anneau se soulève et avance à son tour
      const m = borne((b.v || 0) / .6, 0, 1), n = this.anneaux.length; this.onde = (this.onde || 0) + dt * (b.v || 0) * 5.2; let prec = 0; this.anneaux.forEach((o, i) => { const h = Math.max(0, Math.sin(this.onde - (n - i) * .75)) * .10 * m, a = (h - prec) * 1.5; prec = h; const te = (b.redresse || 0) * .72, lev = i === 0 ? -te : i <= 3 ? te / 3 : i >= n - 4 ? (b.queue || 0) * .30 : 0, L1 = .094 * this.infos.longueur; this.axe(o, a + lev, 0, 0); o.o.position.copy(o.p0); if (i === 0) o.o.position.addScaledVector(_a.set(0, 1, 0).applyQuaternion(o.Qpi), h * .5 + L1 * (Math.sin(te) + Math.sin(te * .667) + Math.sin(te * .333))); });
      this.axe(this.os.tete, .15 * Math.sin(t * (b.mache ? 6 : 1.2)) + (b.mache ? .25 : 0), .18 * Math.sin(t * .8) + (b.mache ? .2 * Math.sin(t * 2.1) : 0), 0);
      for (const c of ['G', 'D']) { const o = this.os['osme_' + c]; if (o) { const u = this['osm' + c] = vers(this['osm' + c] || 0, b.osmeterium || 0, dt * 7); o.o.scale.setScalar(Math.max(.001, u)); } }
    } else {
      const eau = F === 'larve-eau', k = eau ? (b.gigote || 0) : (b.gigote || 0) * .35, w = eau ? 9 : 1.6; this.chaine.forEach((o, i) => { const a = Math.sin(t * w - i * .9) * (eau ? .55 : .10) * k + (eau ? 0 : .015 * Math.sin(t * .9 + i)); if (this.nom.includes('nymphe')) this.axe(o, -Math.abs(a) * 1.2, 0, 0); else this.axe(o, 0, a, 0); }); this.axe(this.os.tete, 0, Math.sin(t * w + .9) * .3 * k, eau ? .1 * Math.sin(t * 7) : .10 * Math.sin(t * 1.3)); }
  }
  maj(dt) {
    const b = this.b, dd = dt * b.facteurTemps(); this.t += dd; const h = this.larve ? this.hauteur : this.hauteur * (1 - .16 * (b.accroupi || 0)); if (this.larve) { b.corps.position.y = h + (b.bob || 0); b.corps.rotation.set(b.roll || 0, 0, b.pitch || 0); this.majLarve(dd); return; }
    b.corps.position.y = h * (1 - doux(b.fVol)) + (b.bob || 0); b.corps.rotation.set(b.roll || 0, 0, b.pitch || 0); this.majAiles(dt); this.majCorps(dd); this.majPattes(dd);
  }
  poserTout() { const b = this.b; if (!this.larve) { this.pieds.forEach(p => { p.cour.copy(p.T); p.dc.copy(p.dir); }); } this.maj(1e-4); }
  liberer() { if (this.pivot.parent) this.pivot.parent.remove(this.pivot); if (this.fantomes) { this.fantomes.forEach(F => { F.M.dispose(); F.M.geometry.dispose(); }); this.matFantome && this.matFantome.dispose(); } this.racine.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
}
/** Pose le modèle de Blender sur un insecte déjà créé. Rend le modèle, ou null si l'ancien doit rester. */
export async function habiller(b, o) {
  const m = modeleDe(b.spec.id, o); if (!m || !voulu()) return null; const [, SU] = await bibliotheques(), F = await famille(m.f), src = F[m.nom]; if (!src || b.fini) return null;
  if (b.modele) { b.modele.liberer(); b.modele = null; } const M = new Modele(b, SU, src, m.nom); b.corps.children.slice().forEach(c => { if (c !== M.pivot) { b.corps.remove(c); c.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); } }); b.corps.add(M.pivot); b.modele = M; if (!b.vie) { b.auSol = b.etat !== 'vol'; b.fVol = b.auSol ? 0 : 1; } M.poserTout(); compte++; return M;
}
export const etat = () => ({ familles: Object.keys(familles), poses: compte });

/* ------------------------------------------------------------------ beaucoup d'insectes : un corps et deux ou quatre ailes par instances */
export async function essaim(id, n, o) {
  o = o || {}; const { creer } = o.B, b = creer(id, { graine: 5, echelle: 1, blender: false }); const M = b.modele || await habiller(b, o); if (!M) return null; b.fVol = 1; b.auSol = false; b.v = 1; for (let i = 0; i < 20; i++) M.maj(.05); M.niveau(o.niveau || 'loin'); const G = new THREE.Group(), corps = []; b.objet.position.set(0, 0, 0); b.objet.rotation.set(0, 0, 0); b.objet.updateMatrixWorld(true);
  for (const s of M.niveaux[M.niv]) { if (/_ailes$/.test(s.material.name)) continue; const g = s.geometry.clone(), P = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) { s.getVertexPosition(i, _a); _a.applyMatrix4(s.matrixWorld).toArray(P, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.computeVertexNormals(); const I = new THREE.InstancedMesh(g, s.material, n); I.frustumCulled = false; I.castShadow = !!o.ombre; G.add(I); corps.push(I); }
  if (!M.fantomes) M.creerFantomes(); const ailes = M.fantomes.map(F => { const I = new THREE.InstancedMesh(F.M.geometry.clone(), M.matFantome.clone(), n); I.material.opacity = M.vol.amp && (b.hzReel || 0) > 14 ? .55 : 1; I.frustumCulled = false; G.add(I); return { I, w: F.w }; }), R = Math.PI / 2, pv = new M4().makeRotationY(R), T = new M4(), H = new M4();
  const E = { objet: G, n, places: Array.from({ length: n }, (_, i) => ({ p: new V3(), cap: 0, tangage: 0, roulis: 0, ph: i * 2.399, plane: 0, e: 1 })), maj(dt) { E.places.forEach((a, i) => { a.ph += dt * TAU * Math.min(b.hzReel || 0, 13) * (o.temps ? o.temps() : 1); _q3.setFromEuler(new THREE.Euler(a.roulis, -a.cap, a.tangage, 'YXZ')); T.compose(a.p, _q3, _a.setScalar(a.e)); for (const I of corps) I.setMatrixAt(i, T); M.phase = a.ph; for (const W2 of ailes) { const w = W2.w, h = w.a.P, th = a.ph - (w.k === 2 ? M.vol.dephase : 0); M.battre(_q, w, (w.k === 2 && M.vol.amp2 ? M.vol.amp2 : M.vol.amp) * (1 - a.plane), Math.cos(th), Math.sin(th), a.plane); H.makeTranslation(h.x, h.y, h.z).multiply(_m.makeRotationFromQuaternion(_q)).multiply(_m2.makeTranslation(-h.x, -h.y, -h.z)); W2.I.setMatrixAt(i, H.premultiply(pv).premultiply(T)); } }); corps.forEach(I => { I.instanceMatrix.needsUpdate = true; }); ailes.forEach(x => { x.I.instanceMatrix.needsUpdate = true; }); }, triangles: () => corps.reduce((s, I) => s + I.geometry.index.count / 3 * n, 0) + ailes.reduce((s, x) => s + x.I.geometry.index.count / 3 * n, 0), dessins: corps.length + ailes.length, liberer() { corps.forEach(I => { I.geometry.dispose(); I.dispose(); }); ailes.forEach(x => { x.I.geometry.dispose(); x.I.material.dispose(); x.I.dispose(); }); G.parent && G.parent.remove(G); b.dispose(); } };
  return E;
}
