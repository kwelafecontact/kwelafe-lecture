/* KwInsectesVie : la vie des insectes du labo. Kwélafé Production · kwelafeproduction.com
 *
 *   import { Monde, Vie, DECORS } from './insectes-vie.js';
 *   const M = new Monde(scene); await M.charger(); M.decor('lantana');
 *   const v = new Vie(creer('lampide'), M);        // l'insecte se pose, marche, vole et choisit seul ce qu'il fait
 *   v.demander('butiner');                          // un geste précis
 *
 * Monde : les plantes et les supports modelés dans Blender (modeles/supports.glb), leurs points où se poser, l'heure, la pluie, le vent, la personne.
 * Vie : le déplacement (vol, atterrissage pattes en avant, marche sans glisser, tige, mur, dessous) et l'arbre de comportement
 *       (KwFX_UNREAL s'il est chargé), avec faim, fatigue, peur et curiosité. Les gestes sont des générateurs : lire GESTES.
 * Unité : le centimètre. Les vitesses viennent des fiches ; les durées sont des repères réglés à l'œil sur des vidéos (voir la documentation).
 */
import * as THREE from '../commun/three.module.js';
import { supports } from './kwelafe-insectes.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, TAU = Math.PI * 2, HAUT = new V3(0, 1, 0);
const borne = (x, a, b) => Math.max(a, Math.min(b, x)), mel = (a, b, t) => a + (b - a) * t, doux = t => (t = borne(t, 0, 1), t * t * (3 - 2 * t)), vers = (a, b, k) => a + (b - a) * borne(k, 0, 1), ecartAngle = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _m = new THREE.Matrix4(), _r = new THREE.Raycaster();

/* ---- les décors : [support, x, y, z, tour, taille] ; la hauteur pose la plante sur le sol ---- */
export const DECORS = {
  'liane': [['liane-patte-poule', 0, 13, 0, 0], ['lantana', 17, 12, -9, .6], ['sol', -22, 1.7, 9, 1]],
  'ortie': [['bois-ortie', 0, 14.5, 0, 0], ['lantana', 19, 12, -10, 1.2], ['sol', -24, 1.7, 10, 0]],
  'fleurs': [['lantana', 0, 12, 0, 0], ['lantana', 15, 11, -11, 1.9, .92], ['lantana', -15, 11.4, -7, 4.1, .95], ['sol', 4, 1.7, 18, 0]],
  'eau': [['jonc', 0, 14.6, 0, 0], ['jonc', 20, 14.6, -13, 1.7], ['jonc', -22, 14.6, -9, 3.6]],
  'nid': [['mur', 0, 11, -6, 0], ['nid', 2.5, 22.05, -3.4, 0], ['tronc', -25, 13, 6, -.7], ['lantana', 22, 12, 9, .5]],
  'maison': [['soucoupe', 0, 0, 0, 0], ['mur', 0, 11, -20, 0], ['lantana', 22, 12, 2, .8]],
  'fruit': [['mangue', 0, 3.7, 0, 0], ['lantana', 17, 12, -11, .4], ['mur', -6, 11, -24, .2]],
  'canne': [['canne', 0, 14, 0, 0], ['canne', -20, 14, -16, 2.2], ['terre', 13, 1.6, 8, 0]],
  'citronnier': [['citronnier', 0, 13, 0, 0], ['lantana', 17, 12, -10, .7], ['sol', -22, 1.7, 9, 1]],
  'letchi': [['letchi', 0, 9.5, 0, 0], ['lantana', 18, 12, -11, .4], ['sol', -20, 1.7, 8, .5]],
  'palmiste': [['palmiste', 0, 13, 0, 0], ['palmiste', -6, 9, -19, 2.4]],
  'vigne': [['vigne-marronne', 0, 13, 0, 0], ['lantana', 19, 12, -11, .8], ['sol', -23, 1.7, 9, 0]],
  'bois': [['tronc', 0, 13, 0, 0], ['sol', 15, 1.7, 9, .4], ['bois-ortie', -24, 14.5, -14, 1.1]],
  'boismort': [['tronc', 0, 13, 0, 0], ['lantana', 17, 12, 6, .8], ['lantana', -19, 11.5, -9, 3]],
  'nuit': [['tronc', 0, 13, 0, 0], ['lantana', 20, 12, -8, .6], ['terre', -16, 1.6, 12, 0]],
  'rapide': [['jonc', 0, 14.6, 0, 0], ['sol', 17, 2.6, 7, .4], ['sol', -20, 2.4, -6, 2.1], ['jonc', -23, 14.6, -16, 2]],
  'chenilleterre': [['terre', 0, 1.6, 0, 0], ['lantana', -17, 12, -10, .3]],
  'terre': [['terre', 0, 1.6, 0, 0]], 'pierre': [['sol', 0, 1.7, 0, 0], ['mur', 4, 11, -21, .1]], 'soucoupe': [['soucoupe', 0, 0, 0, 0]], 'tige': [['jonc', 0, 14.6, 0, 0], ['lantana', 14, 12, -9, 0]]
};
const EAU = new THREE.MeshPhysicalMaterial({ color: 0x4d7f7c, roughness: .08, metalness: 0, transparent: true, opacity: .62, ior: 1.33, reflectivity: .6 }), EAU2 = new THREE.MeshPhysicalMaterial({ color: 0x6f6a4c, roughness: .06, transparent: true, opacity: .42, depthWrite: false });

/* de tout près, la pierre, le bois et la terre gardent un grain : deux bruits fins calculés dans la matière, en plus de la texture */
function grain(mat, nom) { const f = { mur: .42, sol: .42, tronc: .34, terre: .38, mangue: .08, soucoupe: .16 }[nom]; if (!f || mat.userData.grain) return mat; mat.userData.grain = f; mat.shadowSide = THREE.BackSide; const avant = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { if (avant) avant.call(mat, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;\nfloat gh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\nfloat gb(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1, 0, 0)), f.x), mix(gh(i + vec3(0, 1, 0)), gh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gh(i + vec3(0, 0, 1)), gh(i + vec3(1, 0, 1)), f.x), mix(gh(i + vec3(0, 1, 1)), gh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }').replace('#include <map_fragment>', '#include <map_fragment>\n{ float lg = 1. - smoothstep(.02, .10, length(fwidth(vGrain))); float b = gb(vGrain * 9.) * .5 + gb(vGrain * 23.) * .3 + gb(vGrain * 61.) * .2; diffuseColor.rgb *= 1. + ' + f.toFixed(2) + ' * lg * (b - .5) * 2.; }'); }; mat.customProgramCacheKey = () => 'grain' + f; return mat; }

export class Monde {
  constructor(scene) { this.scene = scene; this.G = new THREE.Group(); scene.add(this.G); this.perches = []; this.meshes = []; this.insectes = []; this.heure = 10; this.pluie = 0; this.vent = .15; this.temp = 26; this.visiteur = { p: null, v: 0, ombre: 0 }; this.proies = []; this.traces = []; this.rayon = 60; this.eau = null; this.t = 0; this.plat = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); this.plat.updateMatrixWorld(); }
  async charger() { this.src = this.src || await supports(); return this; }
  vider() { this.G.clear(); this.perches = []; this.meshes = []; this.eau = null; this.traces.length = 0; this.proies.length = 0; this.nom = null; }
  decor(nom) { this.vider(); this.nom = nom; for (const [s, x, y, z, a, e] of DECORS[nom] || DECORS.fleurs) this.poser(s, x, y, z, a, e); return this; }
  poser(nom, x, y, z, tour, e) {
    const S = this.src && this.src[nom]; if (!S) return null; const g = new THREE.Group(), m = S.source.clone(); g.add(m); g.position.set(x, y, z); g.rotation.y = tour || 0; g.scale.setScalar(e || 1); this.G.add(g); g.updateMatrixWorld(true); const M = []; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.partage = true; grain(o.material, nom); o.userData.plein = /^(mur|mangue|tronc|sol|terre)$/.test(nom); M.push(o); } }); this.meshes.push(...M);
    for (const p of S.infos.perches || []) { const terre = p.sorte === 'sol' || p.sorte === 'terre', v = (q, dir) => { const w = new V3(q[0], q[2], -q[1]); return dir ? w.transformDirection(g.matrixWorld) : w.applyMatrix4(g.matrixWorld); }; const P = { sorte: p.sorte, p: v(p.p), n: v(p.n, 1), axe: v(p.axe, 1), r: (p.r || 0) * (e || 1), nom, meshes: terre ? M.concat(this.plat) : M, terre, pris: null, zone: { 'sous-rebord': 1.5, mur: 6.5, bois: 5, nid: 1.5, bord: 6 }[p.sorte] }; if (!P.r && P.sorte !== 'nid') { const h = this.toucher(P.p, P.n, 1.6, M); if (h) { P.p.copy(h.p); P.n.lerp(h.n, .6).normalize(); } } this.perches.push(P); }
    if (S.infos.eau != null) { const h = new V3(0, S.infos.eau, 0).applyMatrix4(g.matrixWorld).y; if (nom === 'jonc') { if (this.eau == null) { this.eau = h; const w = new THREE.Mesh(new THREE.CircleGeometry(70, 48).rotateX(-Math.PI / 2), EAU); w.position.set(0, h, 0); w.receiveShadow = true; this.G.add(w); this.surface = w; } } else { this.eau = h; const w = new THREE.Mesh(new THREE.CircleGeometry(7.72 * (e || 1), 40).rotateX(-Math.PI / 2), EAU2); w.position.set(x, h, z); this.G.add(w); this.surface = w; } }
    return g;
  }
  /** Le point du support le plus proche de p en regardant le long de n. */
  toucher(p, n, portee, meshes, dessus) {
    _r.ray.origin.copy(p).addScaledVector(n, portee); _r.ray.direction.copy(n).negate(); _r.near = 0; _r.far = portee * 2; const L = _r.intersectObjects(meshes || this.meshes, false).filter(x => !x.object.userData.plein || _d.copy(x.face.normal).transformDirection(x.object.matrixWorld).dot(n) > 0); if (!L.length) return null; let h = null, d = 1e9;
    if (dessus) h = L[0]; else for (const x of L) { const e = Math.abs(x.distance - portee); if (e < d) { d = e; h = x; } } const N = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (N.dot(n) < 0) N.negate(); return { p: h.point.clone(), n: N };
  }
  sorte(...s) { for (const k of s) { const l = this.perches.filter(p => p.sorte === k || p.nom === k); if (l.length) return l; } return this.perches; }
  nuit() { return this.heure < 5.6 || this.heure > 18.9; }
  trace(p, r, c, n) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshStandardMaterial({ color: c, roughness: .35 })); m.position.copy(p).addScaledVector(n || HAUT, r * .6); this.G.add(m); this.traces.push(m); while (this.traces.length > 12) { const v = this.traces.shift(); this.G.remove(v); v.geometry.dispose(); v.material.dispose(); } return m; }
  moucherons(n, c, r) { while (this.proies.length < n) { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 6, 5), new THREE.MeshStandardMaterial({ color: 0x2a241c, roughness: .6 })); this.G.add(m); this.proies.push({ m, p: m.position, c: c.clone(), r, a: Math.random() * TAU, b: Math.random() * 9 }); } }
  maj(dt) { this.t += dt; for (const x of this.proies) { if (x.pose) { continue; } x.a += dt * 1.7; x.b += dt; x.p.set(x.c.x + Math.cos(x.a) * x.r * .7 + Math.sin(x.b * 3.1) * 2, x.c.y + Math.sin(x.b * 1.9) * 4, x.c.z + Math.sin(x.a * .8) * x.r * .7 + Math.cos(x.b * 2.7) * 2); } if (this.surface && this.nom !== 'maison' && this.nom !== 'soucoupe') this.surface.material.roughness = .08 + .12 * this.pluie; const V = this.visiteur; V.v *= Math.exp(-dt * 2.5); V.ombre *= Math.exp(-dt * 1.2); }
}

/* ---- la façon de se déplacer par famille : accélération, virage, tangage à l'arrêt et lancé, hésitation, temps avant l'envol ---- */
const ALLURES = {
  papillon: { a: 5, tour: 3.2, t0: .30, t1: .08, bruit: 1, roulis: .30, prep: .25 }, libellule: { a: 9, tour: 9, t0: .10, t1: .02, bruit: .08, roulis: .5, prep: .30 }, demoiselle: { a: 5, tour: 6, t0: .22, t1: .10, bruit: .25, roulis: .15, prep: .12 },
  abeille: { a: 8, tour: 7, t0: .62, t1: .22, bruit: .28, roulis: .35, prep: .10 }, guepe: { a: 5, tour: 4.5, t0: .50, t1: .25, bruit: .5, roulis: .25, prep: .15 }, mouche: { a: 13, tour: 16, t0: .45, t1: .18, bruit: .2, roulis: .7, prep: .02, saccade: 1 }, 'mouche-fruits': { a: 10, tour: 14, t0: .5, t1: .25, bruit: .25, roulis: .5, prep: .03, saccade: 1 },
  moustique: { a: 3.2, tour: 4, t0: .35, t1: .25, bruit: .9, roulis: .12, prep: .06 }, coccinelle: { a: 5, tour: 4, t0: .75, t1: .55, bruit: .3, roulis: .25, prep: 1.0 }, scarabee: { a: 3.2, tour: 2.6, t0: .62, t1: .45, bruit: .55, roulis: .3, prep: 1.4 }, larve: { a: 1, tour: 1, t0: 0, t1: 0, bruit: 0, roulis: 0, prep: 0 }
};
ALLURES.sphinx = { a: 7, tour: 5, t0: .40, t1: .10, bruit: .3, roulis: .4, prep: 1.6 }; ALLURES.tenthrede = { a: 4.5, tour: 4, t0: .50, t1: .28, bruit: .45, roulis: .25, prep: .15 };
ALLURES.cetoine = { a: 7, tour: 4.2, t0: .45, t1: .22, bruit: .32, roulis: .35, prep: .5 }; ALLURES.mante = { a: 3, tour: 2.4, t0: .38, t1: .25, bruit: .25, roulis: .2, prep: .8 };
ALLURES.cafard = ALLURES.fourmi = ALLURES.phasme = ALLURES.larve;

/* ------------------------------------------------------------------ la vie d'un insecte */
export class Vie {
  constructor(b, M, o) {
    o = o || {}; this.b = b; this.M = M; b.vie = this; this.sp = b.spec; this.r = b.r; this.L = (o.longueur || b.spec.L.v); this.stade = o.stade || null; this.famille = b.modele ? b.modele.infos.famille : 'papillon'; this.al = ALLURES[this.famille] || ALLURES.larve; this.c = new V3(0, 10, 0); this.vit = new V3(); this.n = new V3(0, 1, 0); this.av = new V3(1, 0, 0); this.mode = 'vol'; this.perche = null; this.t = 0; this.cap = 0; this.rou = 0;
    this.pieges = []; this.besoins = { faim: .35 + .3 * this.r(), fatigue: .2 * this.r(), peur: 0, curiosite: .3 }; this.courant = null; this.it = null; this.impose = null; this.auto = o.auto !== false; this.histoire = []; this.gestes = this.liste(); b.contact = (p, n) => this.contact(p, n); M.insectes.push(this); this.arbre = this.planter(); this.h = b.modele ? b.modele.hauteur : .3 * this.L; b.vMarche = this.vMarche();
  }
  liste() { const s = this.stade && this.sp.gestesStade && this.sp.gestesStade[this.stade]; return (s || this.sp.gestes || []).filter(g => GESTES[g.id]); }
  vMarche() { const m = { cafard: 45, fourmi: 2.2, coccinelle: 1.6, mouche: 5, 'mouche-fruits': 2, scarabee: 3, guepe: 3.5, abeille: 3, papillon: 1.4, libellule: .6, demoiselle: .5, moustique: 1.2, chenille: .5, sphinx: 1.4, tenthrede: 2.2, cetoine: 2.4, mante: 2.2, phasme: 1.1, 'larve-terre': .25 }; return m[this.famille] || .8; }
  liberer() { const i = this.M.insectes.indexOf(this); if (i >= 0) this.M.insectes.splice(i, 1); if (this.perche && this.perche.pris === this) this.perche.pris = null; if (this.charge) this.porter(0); this.b.vie = null; this.b.contact = null; if (this.patteAuSol) { this.M.G.remove(this.patteAuSol); this.patteAuSol = null; } }

  /* ---- supports ---- */
  contact(p, n) {           // où se pose un pied : tige serrée entre les pattes, ou surface la plus proche
    const P = this.perche; if (!P) return false;
    if (P.r > 0) { const q = _a.copy(p).sub(P.p).addScaledVector(P.n, P.r); const s = q.dot(P.axe); _b.copy(P.p).addScaledVector(P.n, -P.r).addScaledVector(P.axe, s); _c.crossVectors(P.axe, this.n).normalize(); const d = _d.copy(p).sub(_b).dot(_c), k = Math.sign(d) || 1; n.copy(this.n).multiplyScalar(.30).addScaledVector(_c, k * .95).normalize(); p.copy(_b).addScaledVector(n, P.r); return true; }
    const po = Math.max(this.h * 1.1, .25 * this.L), h = this.M.toucher(p, this.n, po, P.meshes, P.terre); if (h) { p.copy(h.p); n.copy(h.n); return true; }
    _a.copy(p).sub(this.b.objet.position); for (const k of [.72, .45]) { const q = _b.copy(this.b.objet.position).addScaledVector(_a, k).clone(), g = this.M.toucher(q, this.n, po, P.meshes, P.terre); if (g) { p.copy(g.p); n.copy(g.n); return true; } } return false;
  }
  /** Pose l'insecte tout de suite (au chargement, pour les tests). */
  installer(P, sens) { this.perche = P; if (P) P.pris = this; this.mode = 'sol'; this.n.copy(P.n); this.av.copy(P.axe).multiplyScalar(sens || 1); this.av.addScaledVector(this.n, -this.av.dot(this.n)).normalize(); this.s = P.p.clone(); this.c.copy(this.s).addScaledVector(this.n, this.h); this.vit.set(0, 0, 0); const b = this.b; b.fVol = 0; b.auSol = true; b.etat = 'pose'; b.v = 0; this.placer(); return this; }
  choisirPerche(sortes, o) { o = o || {}; const l = this.M.sorte(...sortes).filter(p => !p.pris || p.pris === this); if (!l.length) return this.M.perches[0]; const x = l.filter(p => p !== this.perche); const m = x.length ? x : l; if (o.proche) return m.slice().sort((a, b) => a.p.distanceTo(this.c) - b.p.distanceTo(this.c))[0]; return m[Math.floor(this.r() * m.length)]; }

  /* ---- déplacements : à appeler avec yield* ---- */
  *attendre(s, f) { let t = 0; while (t < s) { t += this.dt; if (f) f(t, this.dt); yield; } }
  *decoller(o) {
    if (this.mode === 'vol') return; o = o || {}; const b = this.b, vite = o.vite ? .25 : 1, fam = this.famille; b.trompe = 0; b.gestes = null; b.abdo = 0; b.ouverture = 0; b.pose = 0; b.osmeterium = 0; const p = this.al.prep * vite;
    if (fam === 'coccinelle' || fam === 'scarabee' || fam === 'cetoine' || fam === 'mante') { b.ely = 0; b.deplieVoulu = 0; yield* this.attendre(p * .2, () => { b.accroupi = .4; }); b.ely = 1; yield* this.attendre(p * .45); b.deplieVoulu = 1; yield* this.attendre(p * .5, () => { b.accroupi = .2; }); }
    else if (fam === 'sphinx') yield* this.attendre(p, t => { b.frisson = Math.sin(t * 150) * .3; b.accroupi = doux(t / p) * .6; });
    else if (fam === 'papillon') yield* this.attendre(p, t => { b.ouverture = doux(t / p * 2) * .8; b.accroupi = doux(t / p); });
    else if (fam === 'libellule') yield* this.attendre(p, t => { b.frisson = Math.sin(t * 90) * .25; b.accroupi = doux(t / p); }); else yield* this.attendre(p, t => { b.accroupi = doux(t / p); });
    b.frisson = 0; b.accroupi = 0; b.ouverture = 0; b.ely = b.deplieVoulu = null; if (this.perche && this.perche.pris === this) this.perche.pris = null; this.mode = 'vol'; b.auSol = false; b.etat = 'vol'; b.dephaseVol = fam === 'libellule' ? 0 : null; const e = o.elan || (fam === 'mouche' ? 90 : fam === 'libellule' ? 70 : 32) * Math.sqrt(borne(this.L, .4, 4)); this.vit.copy(this.n).multiplyScalar(e).addScaledVector(this.av, fam === 'mouche' && o.vite ? -e * .5 : e * .35); if (this.n.y < -.3) this.vit.y = -Math.abs(this.vit.y) * .4; this.cap = Math.atan2(this.av.z, this.av.x); this.quitte = this.t;
    yield* this.attendre(.16, () => { b.fVol = 1; this.voler(_a.copy(this.c).addScaledVector(this.n, 20), this.croisiere(), .4); });
  }
  croisiere() { const v = this.sp.mv.vol || this.sp.mv.v || [40, 90]; return mel(v[0], v[1], .55); }
  /* un pas de vol vers un point : chaque famille a son accélération, ses virages et ses hésitations */
  voler(cible, v, poids) {
    const dt = this.dt, b = this.b, A = this.al, t = this.t, d = _b.copy(cible).sub(this.c), D = d.length(); poids = poids == null ? 1 : poids; const fin = borne(D / Math.max(4, v * .22), 0, 1); d.multiplyScalar(1 / Math.max(D, 1e-4)); let w = v * Math.max(.12, fin) * poids;
    if (A.bruit) { const k = A.bruit * borne(D / 12, 0, 1) * (1 - .6 * (b.ia.plane || 0)), g = this.b.graine; d.x += k * .55 * (Math.sin(t * 2.3 + g) + .6 * Math.sin(t * 5.1 + g * 2)); d.z += k * .55 * (Math.cos(t * 1.9 + g * 3) + .6 * Math.sin(t * 4.3 + g)); d.y += k * .38 * Math.sin(t * 3.3 + g * 4); d.normalize(); }
    if (A.saccade) { if (!this.sacT || t > this.sacT) { this.sacT = t + .25 + this.r() * .45; this.sac = (this.r() - .5) * 1.5 * borne(D / 14, 0, 1); } const c = Math.cos(this.sac), s = Math.sin(this.sac), x = d.x; d.x = x * c - d.z * s; d.z = x * s + d.z * c; }
    d.multiplyScalar(w); d.x += this.M.vent * 14 * Math.sin(t * .7) * A.bruit; const pl = this.M.pluie * 10; d.y -= pl; this.vit.lerp(d, borne(A.a * dt, 0, 1)); this.c.addScaledVector(this.vit, dt); const bas = (this.M.eau != null && this.M.nom === 'eau' ? this.M.eau : 0) + this.h * 1.4 + .2; if (this.c.y < bas) { this.c.y = bas; this.vit.y = Math.max(0, this.vit.y); }
    const R = Math.hypot(this.c.x, this.c.z), lim = this.M.rayon * 1.25; if (R > lim) { this.c.x *= lim / R; this.c.z *= lim / R; }
    const hv = Math.hypot(this.vit.x, this.vit.z); if (hv > 3) this.virer(Math.atan2(this.vit.z, this.vit.x), dt); else this.virer(this.regard != null ? this.regard : this.cap, dt); this.capVol(dt); b.v = this.vit.length(); return D;
  }
  virer(c, dt) { const e = ecartAngle(this.cap, c), p = borne(e, -this.al.tour * dt, this.al.tour * dt); this.cap += p; this.rou = vers(this.rou, borne(e, -1, 1) * this.al.roulis, dt * 7); }
  capVol(dt) { const f = this.cible_n || HAUT; this.n.lerp(f, borne(dt * (this.cible_n ? 14 : 8), 0, 1)).normalize(); this.av.set(Math.cos(this.cap), 0, Math.sin(this.cap)); if (this.cible_av) this.av.lerp(this.cible_av, this.kav || 0); this.av.addScaledVector(this.n, -this.av.dot(this.n)); if (this.av.lengthSq() < 1e-5) this.av.set(0, 1, 0).addScaledVector(this.n, -this.n.y); this.av.normalize(); const b = this.b, v = this.vit.length(), vm = this.croisiere(); b.pitch = vers(b.pitch, mel(this.al.t0, this.al.t1, borne(v / vm, 0, 1)) * (this.cible_n ? .4 : 1) + borne(this.vit.y / 200, -.25, .3), dt * 6); b.roll = this.rou; b.ampleur = 1 + .12 * borne(this.vit.y / 60, -1, 1); if (b.dephaseVol != null) b.dephaseVol = vers(b.dephaseVol, 1.9, dt * 3); }
  *allerVers(p, o) { o = o || {}; if (this.mode !== 'vol') yield* this.decoller(o); const q = p.clone ? p.clone() : p, f = typeof p === 'function' ? p : () => q; let t = 0; const m = o.marge || Math.max(1.2, this.L * .9), tmax = o.max || 9; while (t < tmax) { t += this.dt; if (o.plane) this.b.ia.plane = vers(this.b.ia.plane, o.plane(t), this.dt * 5); if (this.voler(f(t), (o.v || this.croisiere())) < m) break; yield; } this.b.ia.plane = 0; }
  *surPlace(s, o) { o = o || {}; const p = this.c.clone(); if (o.regard != null) this.regard = o.regard; yield* this.attendre(s, t => { _c.copy(p); _c.x += Math.sin(t * 2.1) * .12 * this.L; _c.y += Math.sin(t * 2.7) * .15 * this.L; this.voler(_c, this.croisiere() * .4); }); this.regard = null; }
  *planer(s, r, y) { const a0 = Math.atan2(this.c.z, this.c.x); yield* this.attendre(s, t => { const a = a0 + t * this.croisiere() / r; this.b.ia.plane = vers(this.b.ia.plane, (t % 2.6) < .5 ? 0 : 1, this.dt * 5); this.voler(_c.set(Math.cos(a + .35) * r, y + 3 * Math.sin(t * .5), Math.sin(a + .35) * r), this.croisiere()); }); this.b.ia.plane = 0; }
  /* se poser : approche, alignement sur le support, pattes tendues, contact ; les ailes se referment ensuite */
  *seposer(P, o) {
    o = o || {}; const b = this.b, L = this.L; if (!P || this.famille === 'phasme') return; if (this.mode === 'sol') { if (this.perche === P) return; yield* this.decoller(o); } if (P.pris && P.pris !== this) P = this.choisirPerche([P.sorte]); P.pris = this; const but = P.p.clone().addScaledVector(P.n, this.h), app = but.clone().addScaledVector(P.n, 3 + L * 1.3), sens = o.sens || (P.axe.dot(_a.copy(this.c).sub(P.p)) > 0 ? -1 : 1); app.y += P.n.y > -.2 ? 2 : -1; const ax = P.axe.clone().multiplyScalar(sens);
    yield* this.allerVers(app, { v: o.v, marge: 1.6 + L * .35, max: 7 }); const p0 = this.c.clone(), v0 = this.vit.clone(), D = p0.distanceTo(but), T = borne(D / Math.max(16, this.croisiere() * .32), .22, .95); this.cible_n = P.n; this.cible_av = ax; let t = 0; const capF = Math.atan2(ax.z, ax.x), plat = Math.hypot(ax.x, ax.z) > .3;
    while (t < T) { t += this.dt; const u = borne(t / T, 0, 1), k = doux(u); _c.copy(p0).addScaledVector(v0, t * (1 - u) * .35); this.c.lerpVectors(_c, but, k); this.vit.copy(but).sub(p0).multiplyScalar((1 - u) / T); if (plat) this.virer(capF, this.dt); this.kav = k; b.train = doux(u * 1.7); this.capVol(this.dt); b.v = 0; yield; }
    this.cible_n = this.cible_av = null; this.kav = 0; this.perche = P; this.mode = 'sol'; this.n.copy(P.n); this.av.copy(ax).addScaledVector(P.n, -ax.dot(P.n)).normalize(); this.s = P.p.clone(); this.c.copy(but); this.vit.set(0, 0, 0); b.auSol = true; b.etat = 'pose'; b.v = 0; b.train = 0; b.pitch *= .3; b.roll = 0; this.rou = 0; yield* this.attendre(.28, () => { b.accroupi = .5 * (1 - b.fVol); }); b.accroupi = 0;
  }
  /* un pas de marche ; rend faux au bord du support */
  marcher(v, om) {
    const dt = this.dt, b = this.b, P = this.perche; if (om) this.av.applyAxisAngle(this.n, -om * dt); b.omega = om || 0; if (!P) { this.s = this.s || this.c.clone(); this.s.y = 0; this.s.addScaledVector(this.av, v * dt); b.v = Math.abs(v); b.etat = Math.abs(v) > 0 ? 'marche' : 'pose'; return Math.hypot(this.s.x, this.s.z) < this.M.rayon; }
    if (P.r > 0) { this.av.copy(P.axe).multiplyScalar(this.av.dot(P.axe) < 0 ? -1 : 1); const s0 = this.s.clone().sub(P.p).dot(P.axe), s1 = s0 + v * dt * (this.av.dot(P.axe) < 0 ? -1 : 1); if (Math.abs(s1) > (P.lim || 3.2)) { b.v = 0; return false; } this.s.copy(P.p).addScaledVector(P.axe, s1); this.n.copy(P.n); b.v = Math.abs(v); b.etat = 'marche'; return true; }
    const q = _a.copy(this.s).addScaledVector(this.av, v * dt + Math.sign(v || 1) * this.L * .28), po = this.h * 1.6 + .12 * this.L; if (v && !this.M.toucher(q, this.n, po, P.meshes, P.terre)) { b.v = 0; b.etat = 'pose'; return false; }
    _b.copy(this.s).addScaledVector(this.av, v * dt); const h = this.M.toucher(_b.clone(), this.n, po, P.meshes, P.terre); if (!h || (P.sorte !== 'nid' && h.n.dot(this.n) < .45) || (P.zone && h.p.distanceTo(P.p) > P.zone && h.p.distanceTo(P.p) > this.s.distanceTo(P.p)) || (P.terre && Math.hypot(h.p.x, h.p.z) > this.M.rayon * .7)) { b.v = 0; return false; } if (P.sorte === 'nid') this.s.copy(_b); /* sur le nid il marche d'un bord de cellule à l'autre, sans tomber dedans */ else { this.s.copy(h.p); this.n.lerp(h.n, borne(dt * 6, 0, 1)).normalize(); } this.av.addScaledVector(this.n, -this.av.dot(this.n)).normalize(); b.v = Math.abs(v); b.etat = Math.abs(v) > .01 ? 'marche' : 'pose'; return true;
  }
  *errer(s, o) { o = o || {}; const V = this.vMarche() * (o.k || 1); let om = 0, v = V, tc = 0, bord = 0; yield* this.attendre(s, t => { if (bord > 0) { bord -= this.dt; this.marcher(0, om); return; } if (t > tc) { tc = t + .5 + this.r() * 1.2; om = (this.r() - .5) * 1.6; v = this.r() < (o.arrets == null ? .28 : o.arrets) ? 0 : V * (.6 + .5 * this.r()); if (!v) om = 0; } if (!this.marcher(v, om)) { bord = .45 + .3 * this.r(); om = (this.r() < .5 ? -1 : 1) * 4.2; } }); this.arreter(); }
  arreter() { this.b.v = 0; this.b.omega = 0; if (this.mode === 'sol') this.b.etat = 'pose'; }
  *auSol(sortes, o) { if (this.famille === 'phasme' && this.mode === 'sol') return; if (this.mode !== 'sol' || (sortes && this.perche && !sortes.includes(this.perche.sorte) && !sortes.includes(this.perche.nom))) yield* this.seposer(this.choisirPerche(sortes || ['feuille'], o), o); }
  /* pieds dans le repère du modèle : gauche = +X, avant = +Z */
  pied(k, f, dir, raideur) { const b = this.b, M = b.modele; if (!M || !M.pieds[k]) return; b.gestes = b.gestes || { pieds: {} }; const p = M.pieds[k]; b.gestes.pieds[k] = { p: f(p), d: dir, k: raideur }; }
  lacher() { this.b.gestes = null; }
  porter(r, coul) { const b = this.b; if (this.charge) { this.charge.parent && this.charge.parent.remove(this.charge); this.charge.geometry.dispose(); this.charge.material.dispose(); this.charge = null; } if (!r || !b.modele) return; const T = b.modele.os.tete, m = this.charge = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), new THREE.MeshStandardMaterial({ color: coul, roughness: .95 })); const p = new V3(0, -.10 * this.L - r * .3, .16 * this.L + r).applyQuaternion(T.Q.clone().invert()); m.position.copy(p); T.o.add(m); }

  /* ---- l'arbre : imposé, peur, pluie, nuit, puis l'envie la plus forte ---- */
  percevoir(dt) {
    const B = this.besoins, V = this.M.visiteur, b = this.b; let d = 0; if (V.p) { const D = V.p.distanceTo(this.c), a = 7 + this.L * 5; d = borne(1 - D / (a * (1 + borne(V.v / 60, 0, 1.6))), 0, 1) * (.35 + borne(V.v / 40, 0, 1)); } d = Math.max(d, V.ombre * .9); B.peur = Math.max(B.peur - dt * .28, d); const vol = this.mode === 'vol'; B.fatigue = borne(B.fatigue + dt * (vol ? .045 : -.05), 0, 1); B.faim = borne(B.faim + dt * .018, 0, 1); B.curiosite = borne(B.curiosite + dt * .05, 0, 1);
    b.tete = b.tete || {}; if (V.p && !vol && this.famille !== 'papillon') { _a.copy(V.p).sub(this.c); const x = _a.dot(this.av), y = _a.dot(_b.crossVectors(this.n, this.av)); const k = V.p.distanceTo(this.c) < 30 ? 1 : 0; b.tete.y = borne(Math.atan2(y, x), -.5, .5) * k; } else b.tete.y = 0;
  }
  planter() {
    const U = globalThis.KwFX_UNREAL, self = this, G = this.gestes, tick = g => { if (self.courant !== g.id) self.commencer(g.id); self.avancerGeste(); return self.it ? 'en cours' : true; }, peur = G.find(g => g.quand === 'peur'), pluie = G.find(g => g.quand === 'pluie'), nuit = G.filter(g => g.quand === 'nuit'), jour = G.filter(g => !['peur', 'pluie', 'nuit', 'demande'].includes(g.quand)); this.jour = jour; this.regles = [];
    const regle = (nom, test, choix) => this.regles.push({ nom, test, choix }); regle('demande', () => this.impose, () => G.find(g => g.id === this.impose) || { id: this.impose });
    if (peur) regle('peur', () => this.auto && (this.besoins.peur > .55 || (this.courant === peur.id && this.it)), () => peur); if (pluie) regle('pluie', () => this.auto && this.M.pluie > .45, () => pluie); if (nuit.length) regle('nuit', () => this.auto && this.M.nuit() !== !!this.sp.nocturne, () => this.courant && nuit.find(g => g.id === this.courant) && this.it ? nuit.find(g => g.id === this.courant) : nuit[Math.floor(this.r() * nuit.length)]);
    regle('envie', () => this.auto && jour.length, () => { if (this.it && jour.find(g => g.id === this.courant)) return jour.find(g => g.id === this.courant); return this.choisirEnvie(); });
    if (U && U.bt && U.bt.selecteurPrioritaire) { const bt = U.bt; return bt.arbre(bt.selecteurPrioritaire(...this.regles.map(r => bt.condition(r.nom, r.test, bt.tache(r.nom, () => { const g = r.choix(); if (!g) return false; const x = tick(g); return x === true ? true : bt.EN_COURS; }))))); }
    return { tick() { for (const r of self.regles) if (r.test()) { const g = r.choix(); if (g) { tick(g); return; } } } };
  }
  choisirEnvie() { const B = this.besoins, w = this.jour.map(g => { let k = g.poids || 1; if (g.besoin === 'faim') k *= .2 + 2.6 * B.faim * B.faim; if (g.besoin === 'fatigue') k *= .1 + 3 * B.fatigue * B.fatigue; if (g.besoin === 'curiosite') k *= .3 + 1.4 * B.curiosite; if (g.heures && !(this.M.heure >= g.heures[0] && this.M.heure <= g.heures[1])) k *= .05; const i = this.histoire.lastIndexOf(g.id); if (i >= 0) k *= borne((this.histoire.length - i) / 5, .06, 1); return k; }), s = w.reduce((a, x) => a + x, 0); let x = this.r() * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return this.jour[i]; } return this.jour[0]; }
  commencer(id) { this.finir(); this.courant = id; this.histoire.push(id); if (this.histoire.length > 12) this.histoire.shift(); const g = GESTES[id]; this.it = g ? g(this) : null; const f = this.gestes.find(x => x.id === id); if (f && f.besoin) this.apaise = f.besoin; else this.apaise = null; }
  avancerGeste() { if (!this.it) return; const r = this.it.next(); if (r.done) { if (this.apaise) this.besoins[this.apaise] *= .25; if (this.courant === this.impose) this.impose = null; this.finir(); } }
  finir() { this.it = null; const b = this.b; b.trompe = 0; b.mache = 0; b.abdo = 0; b.abdoCote = 0; b.gestes = null; b.train = 0; b.accroupi = 0; b.antenneG = b.antenneD = b.antenneHaut = 0; b.ia.plane = 0; b.frisson = 0; b.fausseTete = 0; b.parade = 0; b.ouverture = 0; b.pose = 0; b.osmeterium = 0; b.gigote = 0; b.redresse = 0; b.queue = 0; b.frappe = 0; b.etale = 0; b.ely = b.deplieVoulu = null; this.cible_n = this.cible_av = null; this.regard = null; this.enfoui = 0; if (this.mode === 'sol') this.arreter(); b.tete = b.tete || {}; b.tete.x = b.tete.z = 0; this.courant = null; }
  demander(id) { if (!GESTES[id]) return false; this.impose = id; if (this.courant !== id) this.finir(); else { this.finir(); } return true; }
  libre() { this.impose = null; this.auto = true; this.finir(); }
  /** Rester posé (bouton « Au repos ») : se poser, puis ne plus bouger. */
  repos() { this.auto = false; this.demander('repos'); }
  placer() { const b = this.b, o = b.objet, k = doux(b.fVol); if (this.mode === 'sol') this.c.copy(this.s).addScaledVector(this.n, this.h); o.position.copy(this.c).addScaledVector(this.n, -this.h * (1 - k)); if (this.enfoui) o.position.addScaledVector(this.n, -this.enfoui); _a.crossVectors(this.av, this.n).normalize(); _m.makeBasis(this.av, this.n, _a); o.quaternion.setFromRotationMatrix(_m); b.cap = Math.atan2(this.av.z, this.av.x); }
  maj(dt) {
    this.dt = dt; const b = this.b; this.t += dt; if (dt <= 0) return; this.percevoir(dt); this.arbre.tick(dt);
    if (this.mode === 'vol') { b.fVol = vers(b.fVol, 1, dt * 14); if (!this.it) this.voler(_c.copy(this.c).setY(Math.max(this.c.y, 14)), this.croisiere() * .3); if (this.famille === 'papillon') { const M = b.modele, a = b.ia.plane || 0; b.bob = M ? -Math.cos(M.phase) * .14 * this.L * (1 - a) : 0; b.pitch += M ? .05 * Math.sin(M.phase) * (1 - a) * dt * 20 : 0; } else b.bob = Math.sin(this.t * 11) * .012 * this.L; }
    else { b.fVol = Math.max(0, b.fVol - dt * (this.famille === 'papillon' ? 5 : 8)); if (b.fVol < .01) b.fVol = 0; b.bob = 0; b.pitch = vers(b.pitch, b.pitchVoulu || 0, dt * 9); b.roll = vers(b.roll, b.roulisVoulu || 0, dt * 9); if (!this.it) this.arreter(); }
    this.placer();
  }
  /** Distance du pied posé le plus éloigné de son support (cm). */
  ecartPieds() { const M = this.b.modele; if (!M || this.mode !== 'sol') return null; let e = 0, n = 0; for (const f of M.bouts()) { if (!f.sol) continue; const q = f.p.clone(), N = new V3(); if (this.contact(q, N)) { e = Math.max(e, q.distanceTo(f.p)); n++; } } return { max: e, pieds: n, taille: this.L }; }
}

/* ------------------------------------------------------------------ les gestes (v = la vie de l'insecte) */
const v3 = (x, y, z) => new V3(x, y, z), S = Math.sin;
const FLEUR = ['fleur', 'feuille'];
/* frotter les pattes de devant, puis la tête ; frotter les pattes de derrière, puis lisser les ailes (vidéo d'un syrphe, BluCox, CC BY 4.0) */
function* frotter(v, s, quoi) {
  const L = v.L, M = v.b.modele; if (!M) return; const T = M.os.tete ? M.os.tete.P : v3(0, 0, .3 * L); yield* v.attendre(s, t => {
    if (quoi === 'avant') { for (const k of [0, 1]) { const g = k ? -1 : 1; v.pied(k, () => v3(g * .035 * L * (1 + .4 * S(t * 23)), T.y - .20 * L + g * .035 * L * S(t * 17), T.z + .16 * L + g * .06 * L * S(t * 17)), v3(-g * .25, -.1, 1).normalize(), 24); } v.b.tete.x = .10; }
    if (quoi === 'tete') { for (const k of [0, 1]) { const g = k ? -1 : 1, u = (t * 2.4 + k * .1) % 1; v.pied(k, () => v3(g * (.13 - .07 * u) * L, T.y + (.12 - .26 * u) * L, T.z + (.05 + .14 * u) * L), v3(-g * .5, -.5, .7).normalize(), 24); } v.b.tete.x = .32; v.b.tete.z = .12 * S(t * 5); }
    if (quoi === 'arriere') { for (const k of [4, 5]) { const g = k === 5 ? -1 : 1; v.pied(k, p => v3(g * .03 * L * (1 + .5 * S(t * 21)), p.T.y * .35 + g * .04 * L * S(t * 16), p.T.z * 1.05 - .08 * L + g * .05 * L * S(t * 16)), v3(-g * .3, -.1, -1).normalize(), 24); } }
    if (quoi === 'ailes') { const u = (t * 1.6) % 1; for (const k of [4, 5]) { const g = k === 5 ? -1 : 1; v.pied(k, () => v3(g * (.16 + .06 * u) * L, (.16 + .05 * S(u * 3.1)) * L, (-.05 - .55 * u) * L), v3(g * .1, .3, -1).normalize(), 24); } }
    if (quoi === 'antenne') { const g = Math.floor(t / 1.6) % 2 ? -1 : 1, k = g > 0 ? 0 : 1, u = (t % 1.6) / 1.6; v.b.antenneG = g > 0 ? S(u * 3.14) : 0; v.b.antenneD = g < 0 ? S(u * 3.14) : 0; v.lacher(); v.pied(k, () => v3(g * (.12 + .04 * u) * L, T.y + (.04 - .10 * u) * L, T.z + (.10 + .30 * u) * L), v3(g * .2, -.2, 1).normalize(), 20); v.b.tete.z = g * .18; v.b.mache = .5; }
  }); v.lacher(); v.b.tete.x = v.b.tete.z = 0; v.b.mache = 0; v.b.antenneG = v.b.antenneD = 0;
}
function* boire(v, s) { const b = v.b; b.trompe = 1; yield* v.attendre(s, t => { b.tete.x = .12 + .05 * S(t * 2.2); b.ouverture = v.famille === 'papillon' ? .10 + .10 * S(t * 1.4) : 0; }); b.trompe = 0; b.tete.x = 0; }
const loin = (v, k) => { const V = v.M.visiteur.p, d = V ? v.c.clone().sub(V).setY(0) : v3(v.r() - .5, 0, v.r() - .5); d.normalize().multiplyScalar(v.M.rayon * (k || .7)); return v3(d.x, Math.min(34, v.c.y + 10 + 12 * v.r()), d.z); };
const point = (v, k, y0, y1) => { const a = v.r() * TAU, d = v.M.rayon * k * Math.sqrt(.25 + .75 * v.r()); return v3(Math.cos(a) * d, mel(y0, y1, v.r()), Math.sin(a) * d); };

export const GESTES = {
  *repos(v) { yield* v.auSol(v.sp.perches || FLEUR); v.arreter(); const p = v.famille === 'libellule'; yield* v.attendre(v.auto ? 5 + 5 * v.r() : 1e6, t => { if (p) v.b.pose = doux((t - 1.2) / 3); if (v.famille === 'papillon') v.b.frisson = 0; }); },
  *decoller(v) { yield* v.decoller(); yield* v.allerVers(point(v, .5, 18, 30), { max: 3 }); yield* v.surPlace(1.2); },
  *atterrir(v) { yield* v.seposer(v.choisirPerche(v.sp.perches || FLEUR)); v.arreter(); yield* v.attendre(3); },
  *vol(v) { for (let i = 0; i < 3; i++) yield* v.allerVers(point(v, .8, 14, 32), { max: 5 }); },
  *marche(v) { yield* v.auSol(v.sp.perchesMarche || v.sp.perches || ['feuille', 'sol']); yield* v.errer(5 + 3 * v.r()); },
  *fuir(v) { if (v.famille === 'phasme') { yield* GESTES.immobile(v); return; } if (v.famille === 'cafard') { yield* GESTES.courir(v); return; } yield* v.allerVers(loin(v), { vite: 1, v: v.croisiere() * 1.5, max: 3 }); yield* v.allerVers(point(v, .7, 18, 32), { max: 2.5 }); },
  *toilette(v) { yield* v.auSol(v.sp.perches || ['feuille', 'sol']); v.arreter(); for (const q of v.sp.toilette || ['avant', 'tete', 'arriere', 'ailes']) yield* frotter(v, q === 'antenne' ? 4.8 : 2.2, q); },
  *butiner(v) { for (let i = 0; i < 3; i++) { yield* v.seposer(v.choisirPerche(['fleur'])); yield* boire(v, 2.6 + 1.6 * v.r()); let t = 0; const om = (v.r() - .5) * 3; yield* v.attendre(.7, () => v.marcher(v.vMarche() * .4, om)); v.arreter(); yield* boire(v, 1.6); } v.besoins.faim *= .2; },
  *dormir(v) { yield* v.auSol(v.sp.dortoir || v.sp.perches || ['feuille']); v.arreter(); yield* v.attendre(14, () => { v.b.antenneHaut = -.4; v.b.accroupi = .5; }); },
  *abri(v) { yield* v.auSol(v.sp.dortoir || ['feuille']); v.arreter(); yield* v.attendre(8, t => { v.b.accroupi = .7; }); },
  /* papillons */
  *chauffer(v) { yield* v.auSol(['feuille', 'sol']); v.arreter(); yield* v.attendre(7, t => { v.b.ouverture = doux(t / 1.6) * (.92 + .08 * S(t * 1.1)) * (t > 6 ? doux(7 - t) : 1); }); },
  *patrouillePature(v) { const h = v.M.rayon; const P = [v3(-h * .8, 26, h * .3), v3(-h * .1, 17, -h * .6), v3(h * .8, 30, -h * .1), v3(h * .2, 20, h * .7)]; for (let i = 0; i < 5; i++) yield* v.allerVers(P[i % 4], { v: v.sp.mv.v[1], max: 5, plane: t => (t % 1.7) > 1.0 ? 1 : 0 }); },
  *basse(v) { for (let i = 0; i < 3; i++) yield* v.allerVers(point(v, .45, 6, 13), { v: v.sp.mv.v[0], max: 4 }); yield* v.auSol(['feuille']); yield* v.attendre(3); },
  *pondre(v) { for (let i = 0; i < 2; i++) { yield* v.seposer(v.choisirPerche([v.sp.plante || 'feuille', 'feuille'])); v.arreter(); yield* v.attendre(1.6, t => { v.b.abdo = 1.15 * doux(t / .7); v.b.ouverture = .25; v.b.antenneHaut = -.3; }); const q = v.s.clone().addScaledVector(v.av, -.42 * v.L), h = v.M.toucher(q, v.n, 1.5, v.perche.meshes); v.M.trace(h ? h.p : q, .055 * Math.sqrt(borne(v.L, .5, 3)), v.sp.oeuf || 0xf0ecc8, v.n); yield* v.attendre(.7, t => { v.b.abdo = 1.15 * (1 - doux(t / .6)); }); } },
  *altitude(v) { const chaud = v.M.temp > 24, y = chaud ? 40 : 9; for (let i = 0; i < 4; i++) yield* v.allerVers(point(v, .55, y - 3, y + 3), { max: 4, v: v.sp.mv.v[1] }); yield* v.surPlace(.8); },
  *territoire(v) { const P = v.choisirPerche(['feuille']); yield* v.seposer(P); yield* v.attendre(2.4, t => { v.b.ouverture = .35 + .35 * S(t * 3); }); for (let i = 0; i < 2; i++) yield* v.allerVers(point(v, .4, 18, 30), { v: v.sp.mv.v[1], vite: 1, max: 2.2 }); yield* v.seposer(P); yield* v.attendre(2, t => { v.b.ouverture = .3 + .3 * S(t * 3); }); },
  *feuilleMorte(v) { yield* v.auSol(['feuille'], { proche: 1 }); v.arreter(); yield* v.attendre(8, t => { v.b.ouverture = 0; v.b.roulisVoulu = .10 * S(t * 1.5) * (.4 + v.M.vent * 2); v.b.antenneHaut = -.5; }); v.b.roulisVoulu = 0; },
  *lent(v) { for (let i = 0; i < 4; i++) yield* v.allerVers(point(v, .7, 16, 27), { v: v.sp.mv.v[0], max: 6, plane: t => (t % 2.4) > 1.3 ? 1 : 0 }); },
  *fausseTete(v) { yield* v.auSol(['fleur', 'feuille']); v.arreter(); yield* v.attendre(1.2, () => v.marcher(0, 2.6)); v.arreter(); yield* v.attendre(6, t => { v.b.fausseTete = S(t * 4.2); v.b.ouverture = 0; }); },
  *zigzag(v) { for (let i = 0; i < 7; i++) yield* v.allerVers(point(v, .5, 5, 13), { v: v.sp.mv.v[1], max: 1.2 }); },
  /* chenille */
  *ramper(v) { const V = v.vMarche(); let om = 0; yield* v.attendre(7, t => { if (!v.marcher(V, om)) om = 1.2; else om *= .97; }); v.arreter(); },
  *grignoter(v) { v.arreter(); v.b.mache = 1; yield* v.attendre(6); v.b.mache = 0; },
  *cornes(v) { v.arreter(); yield* v.attendre(4.5, t => { v.b.redresse = doux(t * 3) * (t > 3.8 ? doux((4.5 - t) / .7) : 1); v.b.osmeterium = t > .3 && t < 3.6 ? 1 : 0; }); },
  /* libellules et demoiselles */
  *patrouille(v) { const h = v.M.rayon, y = v.sp.mv.haut || 17, P = [v3(-h * .75, y, h * .35), v3(h * .75, y + 3, h * .3), v3(h * .7, y, -h * .3), v3(-h * .7, y + 2, -h * .35)]; for (let i = 0; i < 6; i++) { yield* v.allerVers(P[i % 4], { v: v.sp.mv.v[1], max: 3 }); if (i % 2) yield* v.surPlace(.7 + .5 * v.r()); } },
  *chasseVol(v) { v.M.moucherons(5, v3(0, 24, 0), v.M.rayon * .5); for (let k = 0; k < 2; k++) { const x = v.M.proies[Math.floor(v.r() * v.M.proies.length)]; if (!x) return; yield* v.allerVers(() => x.p, { v: v.sp.mv.v[1] * 1.15, marge: 1.2 + v.L * .25, max: 4, vite: 1 }); const i = v.M.proies.indexOf(x); if (i >= 0 && x.p.distanceTo(v.c) < 4 + v.L) { v.M.proies.splice(i, 1); v.M.G.remove(x.m); v.b.mache = 1; } yield* v.surPlace(.4); } yield* v.auSol(v.sp.perches || ['brindille', 'tige']); yield* v.attendre(2.5, () => { v.b.tete.x = .1; }); v.besoins.faim *= .3; },
  *combat(v) { const R = v.M.insectes.find(x => x !== v && x.sp.id === v.sp.id && x.stade === v.stade); const c = v3(0, 26, 0); if (R && !R.impose) R.demander('combat'); const g = R && v.M.insectes.indexOf(v) > v.M.insectes.indexOf(R) ? Math.PI : 0; yield* v.allerVers(c.clone().add(v3(Math.cos(g) * 9, 0, Math.sin(g) * 9)), { vite: 1, max: 3 }); yield* v.attendre(4.5, t => { const a = g + t * 5, r = 7 + v.L * .5; v.voler(_c.set(c.x + Math.cos(a + .3) * r, c.y + t * 2.4 + 1.5 * S(t * 9 + g), c.z + Math.sin(a + .3) * r), v.sp.mv.v[1] * 1.2); }); yield* v.allerVers(g ? loin(v, 1.1) : v3(0, 18, 0), { v: v.sp.mv.v[1] * 1.2, max: 2.5 }); },
  *suspendu(v) { yield* v.auSol(v.sp.perches || ['brindille', 'tige']); v.arreter(); yield* v.attendre(6, t => { v.b.pose = doux((t - .8) / 2.4); v.b.tete.z = .35 * (S(t * 1.7) > .6 ? 1 : S(t * 1.1) < -.7 ? -1 : 0); }); },
  *pondreEau(v) { const P = v.choisirPerche(['tige']); yield* v.seposer(P, { sens: P.axe.y > 0 ? 1 : -1 }); v.arreter(); yield* v.attendre(6, t => { v.b.abdo = .55 + .25 * S(t * 3); }); },
  *toucherEau(v) { const y = (v.M.eau || 0) + v.L * .3; yield* v.allerVers(v3(-22, y + 6, 14), { max: 4 }); for (let i = 0; i < 4; i++) { yield* v.allerVers(v3(-14 + i * 10, y + 4, 14 - i * 2), { max: 1.5, marge: 1.5 }); yield* v.attendre(.28, t => { v.b.abdo = .8; v.voler(_c.set(v.c.x + 3, y, v.c.z), 60); }); v.b.abdo = 0; } },
  *grandPlane(v) { if (v.mode !== 'vol') yield* v.decoller(); yield* v.planer(9, v.M.rayon * .75, 30); },
  *stationnaire(v) { yield* v.allerVers(v3(10 * (v.r() - .5), (v.M.eau || 0) + 6, 13), { max: 3 }); yield* v.surPlace(3.5, { regard: v.r() * TAU }); yield* v.auSol(v.sp.perches || ['tige', 'brindille']); yield* v.attendre(2); },
  *tigeEnTige(v) { for (let i = 0; i < 3; i++) { yield* v.seposer(v.choisirPerche(['tige', 'brindille'])); v.arreter(); yield* v.attendre(1.8 + v.r(), t => { v.b.ouverture = t < .5 ? .6 * S(t * 12) : 0; }); } },
  *ouvrirAiles(v) { yield* v.auSol(['brindille', 'tige']); v.arreter(); yield* v.attendre(5, t => { const u = t % 1.7; v.b.ouverture = u < .45 ? S(u / .45 * 3.14) : 0; v.b.abdo = -.25 * (u < .45 ? S(u / .45 * 3.14) : 0); }); },
  *sousNuage(v) { const y = v.M.pluie > .2 || v.M.nuages ? 26 : 12; for (let i = 0; i < 4; i++) { yield* v.allerVers(point(v, .6, y - 3, y + 3), { v: v.sp.mv.v[0], max: 4 }); yield* v.surPlace(.5); } },
  /* guêpe */
  *gratter(v) { const P = v.choisirPerche(['bois']); yield* v.seposer(P, { sens: P.axe.y > 0 ? 1 : -1 }); yield* v.attendre(6, t => { v.b.mache = 1; v.b.tete.x = .30 + .10 * S(t * 7); v.marcher(-.55, 0); if (t > 3.5 && !v.charge) v.porter(.10, 0x9a8c74); }); v.arreter(); },
  *retourNid(v) { if (!v.charge) v.porter(.10, 0x9a8c74); const P = v.choisirPerche(['nid']); yield* v.decoller(); const y = v.al; v.al = Object.assign({}, y, { bruit: .05, t1: .42 }); yield* v.allerVers(P.p.clone().add(v3(0, -9, 9)), { v: v.sp.mv.v[1], max: 5 }); v.al = y; yield* v.seposer(P); },
  *batir(v) { if (!v.perche || v.perche.sorte !== 'nid') yield* GESTES.retourNid(v); if (!v.charge) v.porter(.10, 0x9a8c74); yield* v.attendre(6.5, t => { v.b.mache = 1; v.b.tete.x = .25; v.b.antenneHaut = -.3 + .3 * S(t * 6); v.marcher(-.35, .25 * S(t * .8)); if (v.charge) v.charge.scale.setScalar(Math.max(.05, 1 - t / 6)); }); v.porter(0); v.arreter(); },
  *veillerNid(v) { yield* v.auSol(['nid']); v.arreter(); yield* v.attendre(16, () => { v.b.accroupi = .3; v.b.antenneHaut = -.25; }); },
  *ventiler(v) { yield* v.auSol(['nid']); v.arreter(); const b = v.b; yield* v.attendre(5, () => { b.fVol = vers(b.fVol, .75, .4); b.ampleur = .55; }); b.ampleur = 1; },
  *chercherChenille(v) { for (let i = 0; i < 3; i++) yield* v.allerVers(point(v, .5, 9, 18), { v: v.sp.mv.v[0], max: 3 }); yield* v.seposer(v.choisirPerche(['feuille'])); yield* v.errer(4, { k: 1.2 }); yield* v.attendre(2, () => { v.b.mache = 1; v.b.tete.x = .3; }); },
  /* abeille */
  *pollen(v) { for (let i = 0; i < 4; i++) { yield* v.seposer(v.choisirPerche(['fleur'])); yield* v.attendre(2.2, t => { v.marcher(v.vMarche() * .35, 2.2 * S(t * 2)); v.b.pollen = Math.min(1, (v.b.pollen || 0) + v.dt * .10); }); v.arreter(); yield* boire(v, 1.2); yield* v.decoller(); yield* v.surPlace(.7); if (v.b.modele) yield* v.attendre(.5, t => { for (const k of [4, 5]) { const g = k === 5 ? -1 : 1; v.pied(k, () => v3(g * .05 * v.L, -.30 * v.L, -.25 * v.L + g * .05 * v.L * S(t * 30)), v3(-g * .2, -.4, -1).normalize(), 24); } v.voler(v.c.clone(), 20); }); v.lacher(); } },
  *antennesPropres(v) { yield* v.auSol(['feuille', 'fleur']); v.arreter(); yield* frotter(v, 5, 'antenne'); },
  *vider(v) { yield* v.allerVers(v3(v.M.rayon * .9, 26, -10), { v: v.sp.mv.v[1], max: 5 }); v.b.pollen = 0; yield* v.allerVers(v3(4, 18, 6), { max: 5 }); },
  /* moustiques */
  *approcher(v) { const V = v.M.visiteur, f = () => V.p ? _d.copy(V.p) : _d.set(6 * S(v.t * .4), 16, 14); yield* v.allerVers(f, { max: 5, marge: 4 }); yield* v.attendre(5, t => { _c.copy(f()); _c.x += 5 * S(t * 2.1); _c.y += 2 + 3 * S(t * 1.7); _c.z += 4 * S(t * 2.6 + 1); v.voler(_c, v.sp.mv.v[1]); }); },
  *pattesLevees(v) { yield* v.auSol(['mur', 'feuille']); v.arreter(); yield* v.attendre(7, t => { for (const k of [4, 5]) { const g = k === 5 ? -1 : 1; v.pied(k, () => v3(g * .30 * v.L, (.34 + .05 * S(t * 2 + k)) * v.L, -.78 * v.L), v3(g * .1, .25, -1).normalize(), 8); } }); v.lacher(); },
  *pondreSoucoupe(v) { const P = v.choisirPerche(['bord']); yield* v.seposer(P); v.arreter(); yield* v.attendre(1, () => v.marcher(0, 1.5)); v.arreter(); for (let i = 0; i < 4; i++) { yield* v.attendre(1.1, t => { v.b.abdo = .9 * S(t / 1.1 * 3.14); }); } },
  *sucre(v) { yield* v.seposer(v.choisirPerche(['fleur'])); v.b.trompe = 1; yield* v.attendre(5); v.b.trompe = 0; },
  *gigoter(v) { yield* v.attendre(2.4, () => { v.b.gigote = 1; v.s.y = Math.max(v.eauBas, v.s.y - v.dt * .45); v.av.applyAxisAngle(v.n, v.dt * 1.2 * S(v.t)); }); v.b.gigote = 0; },
  *respirer(v) { yield* v.attendre(5, t => { v.s.y = vers(v.s.y, v.eauHaut, v.dt * 2.2); v.b.gigote = Math.abs(v.s.y - v.eauHaut) > .1 ? .8 : .04; }); },
  /* mouches */
  *gouter(v) { yield* v.auSol(['fruit', 'feuille']); for (let i = 0; i < 4; i++) { yield* v.attendre(.7, () => { if (!v.marcher(v.vMarche(), (i - 1.5) * .8)) v.marcher(0, 3); }); v.arreter(); yield* v.attendre(1.1, t => { v.b.trompe = .5 + .5 * S(t * 6 - 1.5); v.b.tete.x = .22; }); v.b.trompe = 0; } v.besoins.faim *= .3; },
  *teteEnBas(v) { const P = v.M.perches.find(p => p.sorte === 'sous-rebord') || v.choisirPerche(['mur']); yield* v.seposer(P); yield* v.errer(4, { k: .7 }); yield* frotter(v, 2, 'avant'); },
  *murs(v) { yield* v.seposer(v.choisirPerche(['mur'])); yield* v.errer(5); },
  *zigzagMaison(v) { for (let i = 0; i < 6; i++) yield* v.allerVers(point(v, .55, 16, 27), { v: v.sp.mv.v[1], max: 1.6 }); },
  *paradeAiles(v) { yield* v.auSol(['feuille', 'fruit']); v.arreter(); yield* v.attendre(6, t => { const u = t % 2; v.b.parade = u < 1.2 ? .55 + .45 * S(t * 60) : .15; v.b.abdo = -.35; v.b.tete.z = u > 1.2 ? .3 * S(t * 16) : 0; }); },
  *piquerFruit(v) { yield* v.auSol(['fruit']); yield* v.errer(2.5, { k: .8 }); v.arreter(); yield* v.attendre(3.2, t => { v.b.abdo = 1.2 * doux(t / .8); v.b.accroupi = .6; v.b.parade = .12; }); },
  /* coléoptères */
  *grimper(v) { const P = v.M.perches.filter(p => p.sorte === 'tige' && p.axe.y > .7)[0] || v.choisirPerche(['tige']); yield* v.seposer(P, { sens: P.axe.y > 0 ? 1 : -1 }); yield* v.attendre(6, () => { if (!v.marcher(v.vMarche(), 0)) v.arreter(); }); v.arreter(); yield* v.attendre(.6); yield* v.decoller(); yield* v.allerVers(v3(v.c.x + 8, 36, v.c.z + 4), { max: 3 }); },
  *mort(v) { if (v.mode === 'vol') yield* v.auSol(['feuille', 'sol']); v.arreter(); yield* v.attendre(5, t => { const L = v.L; for (let k = 0; k < 6; k++) { const g = k % 2 ? -1 : 1, i = k >> 1; v.pied(k, p => v3(g * .10 * L, -v.h * .55, (.16 - .15 * i) * L), v3(-g * .6, -.2, .1).normalize(), 12); } v.b.accroupi = 3.2; v.b.antenneHaut = -.8; }); v.lacher(); v.b.accroupi = 0; },
  *pucerons(v) { yield* v.auSol(['feuille', 'tige']); yield* v.errer(4); for (let i = 0; i < 2; i++) { yield* v.attendre(1.8, t => { v.b.tete.x = .25 + .08 * S(t * 9); }); yield* v.errer(1.2); } v.besoins.faim *= .3; },
  *sortirTerre(v) { const P = v.choisirPerche(['terre']); if (v.mode === 'vol') yield* v.seposer(P); else if (v.perche !== P) yield* v.seposer(P); v.arreter(); const H = v.h * 2.4; yield* v.attendre(.4, () => { v.enfoui = H; }); yield* v.attendre(4, t => { v.enfoui = H * (1 - doux(t / 4)); for (const k of [0, 1]) { const g = k ? -1 : 1; v.pied(k, () => v3(g * .22 * v.L, .05 * v.L * S(t * 9 + k * 3), .52 * v.L + .08 * v.L * S(t * 9 + k * 3 + 1.5)), v3(g * .2, .2, 1).normalize(), 18); } v.b.roulisVoulu = .10 * S(t * 7); }); v.lacher(); v.b.roulisVoulu = 0; v.enfoui = 0; yield* v.attendre(1); },
  *senfouir(v) { const P = v.choisirPerche(['terre']); yield* v.seposer(P); v.arreter(); const H = v.h * 2.4; yield* v.attendre(5, t => { v.enfoui = H * doux(t / 5); v.b.roulisVoulu = .12 * S(t * 8); for (const k of [0, 1]) { const g = k ? -1 : 1; v.pied(k, () => v3(g * .24 * v.L, -.10 * v.L, (.42 + .10 * S(t * 9 + k * 3)) * v.L), v3(g * .3, -.3, 1).normalize(), 18); } }); yield* v.attendre(6, () => { v.enfoui = H; }); yield* v.attendre(2, t => { v.enfoui = H * (1 - doux(t / 2)); }); v.enfoui = 0; v.lacher(); v.b.roulisVoulu = 0; },
  *volLourd(v) { for (let i = 0; i < 4; i++) yield* v.allerVers(point(v, .8, 20, 34), { v: v.sp.mv.v[0], max: 4 }); },
  *mangerFeuille(v) { yield* v.auSol(['feuille']); yield* v.errer(2); v.b.mache = 1; yield* v.attendre(5, t => { v.b.tete.x = .15 + .12 * S(t * 3); }); v.b.mache = 0; v.besoins.faim *= .3; },
  *eventail(v) { yield* v.auSol(['feuille', 'tige']); v.arreter(); yield* v.attendre(4, t => { v.b.antenneHaut = .5 + .25 * S(t * 3); v.b.tete.z = .12 * S(t * 1.4); }); },
  *racines(v) { v.b.mache = 1; yield* v.attendre(6, t => { v.b.gigote = .5; }); },
  *recourber(v) { yield* v.attendre(4, t => { v.b.gigote = 1.6 * S(t / 4 * 3.14); }); },
  *avancerTerre(v) { yield* v.attendre(6, () => { v.b.gigote = 1; v.marcher(v.vMarche(), .15); }); v.arreter(); },
  /* mantes : attendre, viser, frapper ; la proie est un moucheron du décor */
  *affut(v) { yield* v.auSol(v.sp.perches || ['feuille', 'tige']); v.arreter(); yield* v.attendre(4.5, t => { v.b.roulisVoulu = .05 * S(t * 2.4); v.b.tete.y = .45 * S(t * .8); v.b.accroupi = .2; }); v.b.roulisVoulu = 0;
    const M = v.b.modele, z = v3(0, 0, 0), L = v.L; v.M.moucherons(1, v.c.clone(), 1); const x = v.M.proies[0], but = () => z.copy(v.c).addScaledVector(v.av, L * .86).addScaledVector(v.n, L * .30); let pris = false;
    yield* v.attendre(2.2, t => { x.pose = 1; x.p.copy(but()).addScaledVector(v.n, (1 - doux(t / 1.6)) * L); v.b.tete.y = 0; v.b.tete.x = -.12; });
    yield* v.attendre(.10, t => { v.b.frappe = 1; x.p.copy(but()); }); yield* v.attendre(.16, () => { v.b.frappe = 1; }); pris = true;
    yield* v.attendre(4.5, t => { v.b.frappe = Math.max(0, .55 * (1 - t / .5)); if (M && x) { const k = M.pieds[0].bout, q = M.pieds[1].bout; if (k && q) x.p.copy(k).add(q).multiplyScalar(.5).applyMatrix4(M.repereMonde()); x.m.scale.setScalar(Math.max(.1, 1 - t / 5)); } v.b.mache = 1; v.b.tete.x = .42 + .08 * S(t * 7); });
    if (pris) { const i = v.M.proies.indexOf(x); if (i >= 0) { v.M.proies.splice(i, 1); v.M.G.remove(x.m); } } v.besoins.faim *= .2; },
  *antenneMante(v) { yield* v.auSol(v.sp.perches || ['feuille', 'tige']); v.arreter(); const T = v.b.modele.os.tete.P, L = v.L; yield* v.attendre(5, t => { const g = Math.floor(t / 2.5) % 2 ? -1 : 1, u = (t % 2.5) / 2.5; v.lacher(); v.pied(g > 0 ? 0 : 1, () => v3(g * (.05 + .03 * u) * L, T.y + (.09 - .05 * u) * L, T.z + (.05 + .14 * u) * L), v3(g * .1, .5, .7).normalize(), 14); v.b.antenneG = g > 0 ? S(u * 3.14) : 0; v.b.antenneD = g < 0 ? S(u * 3.14) : 0; v.b.tete.z = g * .28; v.b.tete.x = .22; v.b.mache = .6; }); v.lacher(); },
  *balancer(v) { v.arreter(); yield* v.attendre(6, t => { v.b.roulisVoulu = .13 * S(t * 3.1) * doux(t) * doux((6 - t) / 1.2); }); v.b.roulisVoulu = 0; },
  *marcheMante(v) { yield* v.auSol(v.sp.perches || ['feuille', 'tige']); let om = 0; yield* v.attendre(7, t => { const u = S(t * 5.2); v.b.roulisVoulu = .05 * u; if (!v.marcher(v.vMarche() * (.55 + .45 * u), om)) om = 1.6; else om *= .97; }); v.b.roulisVoulu = 0; v.arreter(); },
  *intimider(v) { yield* v.auSol(['feuille', 'tige']); v.arreter(); const b = v.b; yield* v.attendre(4.5, t => { const k = doux(t * 2.5) * doux((4.5 - t) / .6); b.ely = k; b.deplieVoulu = k > .5 ? 1 : 0; b.pitchVoulu = .28 * k; b.tete.x = -.2 * k; for (const n of [0, 1]) { const g = n ? -1 : 1, H = b.modele.pieds[n].H, L = v.L; v.pied(n, () => v3(H.x + g * .20 * L * k, H.y + .20 * L, H.z + .10 * L), v3(g * .5, .6, .4).normalize(), 12); } }); b.pitchVoulu = 0; v.lacher(); },
  *ootheque(v) { yield* v.auSol(['tige', 'bois', 'feuille']); v.arreter(); const p = v.s.clone().addScaledVector(v.av, -.47 * v.L); yield* v.attendre(6, t => { v.b.abdoCote = .35 * S(t * 2.6); v.b.abdo = .22; if (Math.floor(t * 1.5) !== v.oo) { v.oo = Math.floor(t * 1.5); v.M.trace(p.clone().addScaledVector(v.av, .10 * v.oo - .4), .26, 0xb79a6c, v.n); } }); },
  *immobileMante(v) { v.arreter(); yield* v.attendre(6, t => { v.b.accroupi = .8; v.b.antenneHaut = -.3; v.b.tete.y = 0; }); },
  /* phasmes */
  *immobile(v) { v.arreter(); yield* v.attendre(7, t => { const k = doux(t / 1.2) * doux((7 - t) / .8); for (const n of [0, 1]) { const g = n ? -1 : 1, L = v.L; v.pied(n, p => p.T.clone().lerp(v3(g * .035 * L, .02 * L, p.H.z + .40 * L), k), v3(0, 0, 1), 7); } v.b.accroupi = 1.4 * k; v.b.antenneHaut = -.2 * k; }); v.lacher(); },
  *promenadeNuit(v) { yield* v.attendre(9, t => { const u = S(t * 3.4); v.b.roulisVoulu = .09 * u; if (!v.marcher(v.vMarche() * Math.max(0, .5 + .6 * u), 0)) v.av.negate(); }); v.b.roulisVoulu = 0; v.arreter(); },
  *mangerPalme(v) { v.arreter(); yield* v.attendre(7, t => { const u = (t % 1.6) / 1.6; v.b.mache = 1; v.b.tete.x = .30 - .45 * u; v.b.antenneHaut = .15; }); v.besoins.faim *= .3; },
  *pondrePalme(v) { v.arreter(); for (let i = 0; i < 3; i++) { yield* v.attendre(1.7, t => { v.b.abdo = .55 * S(t / 1.7 * 3.14); }); v.M.trace(v.s.clone().addScaledVector(v.av, -.5 * v.L), .12, 0x7a5a3a, v.n); } },
  *perdrePatte(v) { const M = v.b.modele; if (!M) return; v.arreter(); M.pattePerdue = null; if (v.patteAuSol) { v.M.G.remove(v.patteAuSol); v.patteAuSol = null; } const k = v.r() < .5 ? 2 : 3, p = M.pieds[k]; yield* v.attendre(.8, t => { v.b.roulisVoulu = (p.s > 0 ? 1 : -1) * .10 * S(t * 24) * t; });
    const W = M.repereMonde().clone(), os = [p.f, p.t, p.r].map(o => new V3().setFromMatrixPosition(o.o.matrixWorld)); os.push(p.bout.clone().applyMatrix4(W)); M.pattePerdue = k; const G = v.patteAuSol = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: v.sp.corps.patte || v.sp.corps.couleur, roughness: .6 }), L = v.L, o0 = os[0].clone(); for (let i = 0; i < 3; i++) { const a = os[i].clone().sub(o0), b = os[i + 1].clone().sub(o0), d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(L * [.007, .005, .003][i], L * [.009, .007, .004][i], d.length(), 7), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(HAUT, d.normalize()); m.castShadow = true; G.add(m); } G.position.copy(o0); v.M.G.add(G); v.b.roulisVoulu = 0;
    let vy = 0; const h0 = v.M.toucher(o0, HAUT, 4, v.perche && v.perche.meshes), bas = h0 && h0.p.y < o0.y + .2 ? h0.p.y + .06 : .25; yield* v.attendre(6, t => { if (G.position.y > bas) { vy -= 420 * v.dt; G.position.y = Math.max(bas, G.position.y + vy * v.dt); G.rotation.x += v.dt * 3; G.rotation.z += v.dt * 2; } else G.rotation.y += .5 * S(t * 26) * Math.max(0, 1 - t / 5) * .2; if (t < 3.4) { if (!v.marcher(v.vMarche() * 2.2, 0)) v.av.negate(); } else v.arreter(); }); },
  /* sphinx tête de mort */
  *chauffeMoteur(v) { yield* v.auSol(['bois', 'tige', 'feuille']); v.arreter(); yield* v.attendre(3.5, t => { v.b.frisson = S(t * 150) * (.15 + .25 * doux(t / 3)); v.b.accroupi = .3; }); yield* v.decoller(); yield* v.allerVers(point(v, .7, 20, 32), { v: v.sp.mv.v[1], max: 4 }); },
  *ruche(v) { const P = v.choisirPerche(['bois', 'tige']); yield* v.seposer(P); yield* v.attendre(2.4, () => { v.marcher(v.vMarche(), 0); }); v.arreter(); v.b.trompe = 1; yield* v.attendre(5, t => { v.b.tete.x = .22 + .06 * S(t * 3); v.b.frisson = .10 * S(t * 60); }); v.b.trompe = 0; v.b.frisson = 0; },
  *crier(v) { yield* v.auSol(['bois', 'tige', 'feuille']); v.arreter(); yield* v.attendre(4, t => { const u = t % .9; v.b.frisson = u < .22 ? .25 * S(t * 170) : 0; v.b.abdo = u < .22 ? -.35 : -.1; v.b.accroupi = -.35; v.b.trompe = u < .22 ? .3 : 0; }); },
  *chenilleTerre(v) { const H = v.h * 3.2; yield* v.attendre(2, () => { v.marcher(v.vMarche(), .5); }); v.arreter(); yield* v.attendre(6, t => { v.enfoui = H * doux(t / 6); v.b.roulisVoulu = .10 * S(t * 5); v.b.redresse = .5 * S(t * 3); }); yield* v.attendre(3, () => { v.enfoui = H; }); yield* v.attendre(2, t => { v.enfoui = H * (1 - doux(t / 2)); }); v.enfoui = 0; v.b.roulisVoulu = 0; },
  *poseSphinx(v) { v.arreter(); yield* v.attendre(6, t => { v.b.redresse = 1.25 * doux(t * 1.5) * doux((6 - t) / .8); }); },
  /* cétoine : elle décolle sans ouvrir ses élytres */
  *volFerme(v) { yield* v.auSol(['fruit', 'feuille', 'fleur']); v.arreter(); yield* v.attendre(.7, t => { v.b.accroupi = .3 * S(t * 12); }); yield* v.decoller(); for (let i = 0; i < 3; i++) yield* v.allerVers(point(v, .6, 16, 26), { v: v.sp.mv.v[1], max: 3 }); yield* v.surPlace(.8); },
  *fruitMur(v) { yield* v.auSol(['fruit', 'fleur']); yield* v.errer(1.6, { k: .6 }); v.arreter(); yield* v.attendre(6, t => { v.b.tete.x = .30 + .10 * S(t * 4.2); v.b.mache = 1; v.b.accroupi = .5; }); v.besoins.faim *= .2; },
  *surMoi(v) { const V = v.M.visiteur, f = () => V.p ? _d.copy(V.p) : _d.set(9, 17, 12); yield* v.allerVers(() => f(), { max: 5, marge: 3 }); yield* v.attendre(3, t => { _c.copy(f()); _c.x += 5 * Math.cos(t * 3); _c.z += 5 * S(t * 3); _c.y += 1.5 * S(t * 2); v.voler(_c, v.sp.mv.v[0] * 1.2); }); yield* v.auSol(['fruit', 'feuille', 'fleur']); },
  /* rhinocéros */
  *pousser(v) { yield* v.auSol(['bois', 'tige', 'sol']); const R = v.M.insectes.find(x => x !== v && x.sp.id === v.sp.id); for (let i = 0; i < 3; i++) { yield* v.attendre(1.3, t => { v.b.pitchVoulu = -.22 * S(t / 1.3 * 3.14); v.b.tete.x = .25 - .7 * doux((t - .5) / .5); v.marcher(t < .6 ? v.vMarche() * .8 : 0, 0); }); if (R && R.mode === 'sol') R.demander('fuir'); } v.b.pitchVoulu = 0; v.arreter(); },
  /* mouche charbon */
  *percer(v) { const P = v.choisirPerche(['bois', 'tige']); yield* v.seposer(P); v.arreter(); yield* v.attendre(6.5, t => { v.b.mache = 1; v.b.tete.x = .35 + .05 * S(t * 40); v.marcher(0, .55 * S(t * .9)); if (Math.floor(t * 1.4) !== v.sci) { v.sci = Math.floor(t * 1.4); v.M.trace(v.s.clone().addScaledVector(v.av, .52 * v.L).add(v3((v.r() - .5) * .5, (v.r() - .5) * .5, 0)), .045, 0xd9b98a, v.n); } }); },
  *memeFleur(v) { const P = v.choisirPerche(['fleur']); for (let i = 0; i < 3; i++) { yield* v.seposer(P); yield* v.attendre(1.5, t => { v.b.accroupi = .4 * Math.abs(S(t * 20)); v.b.tete.x = .25; }); yield* boire(v, 1); yield* v.decoller(); const c = P.p.clone().addScaledVector(P.n, 7); yield* v.attendre(1.5, t => { v.voler(_c.set(c.x + 5 * Math.cos(t * 4), c.y + S(t * 5), c.z + 5 * S(t * 4)), v.sp.mv.v[0]); }); } },
  *stationFleur(v) { yield* v.allerVers(point(v, .35, 17, 24), { max: 3 }); yield* v.surPlace(3.5, { regard: v.r() * TAU }); },
  *ombreBuisson(v) { for (let i = 0; i < 3; i++) { const P = v.choisirPerche(['tige']); yield* v.allerVers(P.p.clone().add(v3(4 * (v.r() - .5), 2, 4)), { v: v.sp.mv.v[0], max: 3 }); yield* v.seposer(P); v.arreter(); yield* v.attendre(2.2, t => { v.b.tete.z = .3 * S(t * 1.6); }); } },
  /* mouche bleue (tenthrède) et ses larves */
  *pondreNervure(v) { yield* v.seposer(v.choisirPerche(['vigne-marronne', 'feuille'])); v.arreter(); yield* v.attendre(7, t => { v.b.abdo = .7 + .25 * S(t * 5); v.b.accroupi = .5; v.b.antenneHaut = -.2; if (t % 1.4 < v.dt) v.marcher(v.vMarche() * 2, 0); }); },
  *rosee(v) { yield* v.auSol(['feuille']); if (!v.goutte) v.goutte = 1; yield* v.errer(1.2, { k: .5 }); v.arreter(); v.M.trace(v.s.clone().addScaledVector(v.av, .62 * v.L), .10, 0xdff2ff, v.n); yield* v.attendre(4, t => { v.b.tete.x = .30 + .04 * S(t * 6); v.b.mache = .5; v.b.antenneHaut = -.15; }); },
  *rassemblement(v) { const c = v3(0, 24, 0); yield* v.allerVers(c, { max: 3 }); yield* v.attendre(6, t => { v.voler(_c.set(c.x + 11 * Math.cos(t * 1.7), c.y + 3 * S(t * 2.3), c.z + 11 * S(t * 1.7)), v.sp.mv.v[1]); }); yield* v.auSol(['fleur', 'feuille']); },
  *formeS(v) { v.arreter(); yield* v.attendre(6, t => { v.b.queue = doux(t * 1.8) * doux((6 - t) / .7) * (1 + .12 * S(t * 9)); v.b.mache = t > 1 ? 1 : 0; }); },
  *devorer(v) { v.b.mache = 1; yield* v.attendre(7, t => { v.b.queue = .45; if (t % 2 > 1.4) v.marcher(v.vMarche() * .4, 0); else v.arreter(); }); v.b.mache = 0; },
  /* papillons de la partie 2 */
  *planerNeptis(v) { for (let i = 0; i < 5; i++) yield* v.allerVers(point(v, .55, 9, 18), { v: v.sp.mv.v[0], max: 4, plane: t => (t % 1.5) > .55 ? 1 : 0 }); },
  *tremblerFleur(v) { for (let i = 0; i < 3; i++) { const P = v.choisirPerche(['fleur']); yield* v.seposer(P); v.arreter(); v.b.trompe = 1; yield* v.attendre(3.2, t => { v.b.ouverture = .55 + .30 * S(t * 17); v.b.tete.x = .12; }); v.b.trompe = 0; } v.besoins.faim *= .2; },
  /* libellules de la partie 2 */
  *obelisque(v) { yield* v.auSol(['brindille', 'tige']); v.arreter(); yield* v.attendre(6, t => { const k = doux(t / 1.5) * doux((6 - t) / 1); v.b.pitchVoulu = -.95 * k; v.b.abdo = -.35 * k; v.b.pose = .6 * k; }); v.b.pitchVoulu = 0; },
  *rasEau(v) { const y = (v.M.eau || 0) + 5; for (let i = 0; i < 5; i++) { yield* v.allerVers(v3((i % 2 ? 1 : -1) * v.M.rayon * .55, y + 2 * v.r(), 12 * (v.r() - .3)), { v: v.sp.mv.v[1], max: 2 }); } yield* v.auSol(['tige', 'brindille']); yield* v.attendre(1.5); },
  *courantEau(v) { const h = v.M.rayon, y = (v.M.eau || 0) + 9; for (let i = 0; i < 6; i++) { yield* v.allerVers(v3((i % 2 ? .8 : -.8) * h, y + 3 * S(i), 12 + 5 * S(i * 2)), { v: v.sp.mv.v[1], max: 2.6 }); } },
  /* marcheurs */
  *courir(v) { let om = 0; const V = v.vMarche() * 1.6; yield* v.attendre(1.6, t => { v.b.pitchVoulu = .16; if (!v.marcher(V, om)) om = 7; else om = 1.5 * S(t * 7); }); v.b.pitchVoulu = 0; v.arreter(); yield* v.attendre(1.5, () => { v.b.accroupi = .8; }); },
  *explorer(v) { yield* v.auSol(['sol', 'mur']); yield* v.errer(6, { k: v.famille === 'cafard' ? .35 : 1 }); },
  *cacher(v) { yield* v.errer(1.5, { k: .8, arrets: 0 }); v.arreter(); yield* v.attendre(7, t => { v.b.accroupi = .9; v.b.antenneHaut = .15 * S(t * 1.3); }); },
  *grimperMur(v) { const P = v.choisirPerche(['mur']); if (v.perche !== P) { v.installer(P, P.axe.y > 0 ? 1 : -1); } yield* v.errer(5, { k: .3 }); },
  *piste(v) { const R = 5.5; let a = Math.atan2(v.s.z, v.s.x); yield* v.attendre(9, t => { const x = _c.set(Math.cos(a + .25) * R * .7, 0, Math.sin(a + .25) * R).sub(v.s); x.y = 0; a = Math.atan2(v.s.z, v.s.x / .7); const e = ecartAngle(Math.atan2(v.av.z, v.av.x), Math.atan2(x.z, x.x)); v.marcher(v.vMarche(), borne(e * 5, -5, 5) + 1.1 * S(t * 6)); v.b.antenneHaut = -.35 + .2 * S(t * 9); }); v.arreter(); },
  *saluer(v) { v.arreter(); yield* v.attendre(3, t => { v.b.antenneHaut = .2 + .35 * S(t * 14); v.b.tete.x = -.15; v.b.antenneG = .3 * S(t * 17); v.b.antenneD = .3 * S(t * 19); }); },
  *porterMiette(v) { v.porter(.06, 0xf1e3bf); yield* GESTES.piste(v); v.porter(0); },
  *sonder(v) { yield* v.errer(6, { arrets: .45 }); }
};
