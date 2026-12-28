/* Labo « Le chemin du sucre, vers 1882 » : la gare de bois, la marine et le Barachois sur une seule carte, pour « L'île lontan ». On suit un sac du wagon au navire. Outil, pas un jeu : ni score, ni minuteur, ni voix.
   Rien n'est refait : gare1882.glb et loco1882.glb (gare1882.py), marine.glb (marine.py), barachois.glb, rade.glb et equipage.glb (barachois-blender), la ville relevée sur la photo de l'IGN (voyage.js), les bœufs du labo Véhicules. Seule la charrette est neuve : charrette1882.glb (outils/gare-blender/charrette1882.py).
   Le terrain commun vient de outils/gare-blender/chemin.py ; le trajet du sac, de trajet-sucre.js (calcul pur).
   window.KW_JEU, posé avant ce fichier par jeux/ile-lontan, laisse un jeu prendre la main : { base, pas(dt), avantRendu(dt), pret(K) } ; sans lui, rien ne change.
   Repère de la carte : celui de voyage.js, mètres, mer à -8,6. ?pause=1 et KwChemin.dessiner() pour les essais, ?scene=, ?t=secondes dans la scène, ?chaine=0. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { creerEquipage } from './equipage.js';
import { creerVille, creerHorizon } from './voyage.js';
import { creerMatieres } from './matieres-1882.js';
import { creerMer } from './mer-1882.js';
import { creerSonsTrain } from './sons-train.js';
import { creerSonsSucre } from './sons-sucre.js';
const JEU = window.KW_JEU || null, BASE = JEU ? JEU.base : '', $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', OR = 2.399963, S = window.KwSucre, KM = window.KwMarine, KC = window.KwChaloupes, MER = -8.6, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lisse = KM.lisse;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .3, 20000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.53; C.minDistance = 2.5; C.maxDistance = 3200; C.enablePan = false; C.enableDamping = false;
const SOLEIL = [-.70, .66, .28], S_ = V3(...SOLEIL).normalize();   /* l'après-midi, vers l'ouest : le même soleil que dans la marine */
const chaine = window.KwFX_CHAINE && Q.get('chaine') !== '0' ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 14.5, exposition: .335, adaptatif: !PAUSE, soleilForce: 10.5, vouteForce: .25, environnementForce: .10, sol: false, nuages: 0, biaisNormal: .08, rayon: 45, brume: [500, 9000], image: { bloom: .05, rayons: 0, ouverture: 0, flou: 0, mouvement: 0, reflets: 0, taa: false } }) : null, SOL_ = V3(), L_ = V3();
if (chaine) { chaine.regler({ heure: 14.5, soleil: { direction: SOLEIL } }); scene.add(new THREE.HemisphereLight(0xfff0dc, 0xc09a6c, 2.1)); }
else { scene.background = new THREE.Color(0xcfdbe0); SOL_.copy(S_).multiplyScalar(160); L_.d = new THREE.DirectionalLight(0xfff2dc, 3); const s = L_.d; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 400 }); s.shadow.normalBias = .06; scene.add(new THREE.HemisphereLight(0xe4eef6, 0x8a7a5c, 1.4), s, s.target); }

/* ---- les trois décors, chacun dans son repère ---- */
const G = { gare: new THREE.Group(), marine: new THREE.Group(), port: new THREE.Group() }, XG = 25, YG = .22, YM = -2.41;
G.marine.position.set(-586.45, YM, 564.30); G.marine.rotation.y = 69.990 * Math.PI / 180;
G.gare.position.set(XG, YG, -14.79); G.gare.rotation.y = Math.PI;   /* la gare de bois est posée côté ville, au bord de la vraie voie : place supposée */
{ const p = new THREE.Group(); G.marine.add(p); p.position.set(221.9, 0, -234); p.rotation.y = 76.64 * Math.PI / 180; G.marine.updateMatrixWorld(true); p.matrixWorld.decompose(G.port.position, G.port.quaternion, G.port.scale); G.port.position.y = MER; G.marine.remove(p); }
for (const g of Object.values(G)) { scene.add(g); g.updateMatrixWorld(true); }
const de = (g, x, y, h = 0) => V3(x, h, -y).applyMatrix4(G[g].matrixWorld);   /* un point du plan d'un décor, sur la carte */
const MA = {}, EQ = {}, FO = [], FLOT = [], US = { onde: { value: -1 }, t: { value: 0 }, coupe: { value: 0 } };
let ville = null, mer = null, W = null, P = null, vap = null, train = null, char = null, sar = null, solPort = null, trace = null;

/* ---- le train : la petite machine et trois wagons couverts sur la vraie voie ---- */
const WA = [6.2, 5.72, 5.72], o1 = {}, o2 = {};
function creerTrain(loco, wagon) {
  const g = [new THREE.Group()]; g[0].add(loco); loco.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); { const b = new THREE.Group(); b.position.x = -2.7; b.add(...loco.children); g[0].add(b); } for (const _ of WA) { const w = new THREE.Group(), m = wagon.clone(); m.position.add(V3(-1.8, 0, 11.25)); const q = new THREE.Group(); q.rotation.y = Math.PI / 2; q.add(m); w.add(q); g.push(w); } for (const x of g) { x.rotation.order = 'YXZ'; scene.add(x); }
  const L = { g, s: 0, v: 0, bou: 0, poser(s, v = 0) { L.s = s; L.v = v; let d = 0; g.forEach((x, i) => { if (i) d += WA[i - 1]; W.a(s - d + 1.4, o1); W.a(s - d - 1.4, o2); x.position.set((o1.x + o2.x) / 2, (o1.y + o2.y) / 2, (o1.z + o2.z) / 2); x.rotation.y = Math.atan2(-(o2.z - o1.z), o2.x - o1.x); }); }, wagon: () => g[1].position };
  return L;
}
function fumee(dt) { const x = train.g[0]; train.bou += dt * (.7 + train.v * .9); if (train.bou > 1) { train.bou -= 1; const p = V3(-1.75, 3.45, 0).applyMatrix4(x.matrixWorld), d = V3(-1, 0, 0).transformDirection(x.matrixWorld), f = Math.min(1, train.v / 4); vap.souffler(p.x, p.y, p.z, d.x * train.v * .5, 1.3 + 2 * f, d.z * train.v * .5, { taille: .36 + .2 * f, blanc: .72, force: .20 + .25 * f, duree: 2.6 + f, grossit: 6 }); } vap.maj(dt); }

/* ---- la charrette d'une sucrerie (charrette1882.py) derrière les deux bœufs du labo Véhicules ---- */
/* le parc de véhicules demande la caisse et les roues de sa charrette (10 Mo) : on lui rend un triangle vide, seuls ses bœufs sont lus */
class SansCaisse extends GLTFLoader { load(u, ok, p, non) { const m = /(lontan|roues)\.glb$/.exec(u); if (!m) return super.load(u, ok, p, non); const g = new THREE.BufferGeometry(), f = (n, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k)); f('position', 3); f('normal', 3); f('uv', 2); f('color', 4); g.setIndex([0, 0, 0]); const s = new THREE.Group(); for (const n of m[1] === 'roues' ? ['roue-lontan_pres', 'roue-lontan_moyen'] : ['charrette_pres', 'charrette_moyen', 'charrette_loin']) { const q = new THREE.Mesh(g); q.name = n; s.add(q); } ok({ scene: s }); } }
const ROULE = [];   /* ce qui roule : sa matière se lit dans son propre repère, sinon le dessin du bois glisserait */
function roulant(o, zone = 'marine') { const m = creerMatieres({ THREE, zone, groupe: new THREE.Group() }); o.traverse(q => { if (q.isMesh) { if (q.geometry.attributes._teinte) m.habiller(q); else q.material = m.mat; q.frustumCulled = false; } }); ROULE.push([o, m]); return o; }
function creerCharrette(noeuds) {
  const g = new THREE.Group(), N = Object.fromEntries(noeuds.map(o => [o.name, o])), roues = []; g.rotation.order = 'YXZ'; N.roue.castShadow = true; for (const s of [1, -1]) { const r = new THREE.Group(), q = s > 0 ? N.roue : N.roue.clone(); r.add(q); r.position.set(.885 * s, .70, -1.663); if (s < 0) q.rotation.y += Math.PI; g.add(r); roues.push(r); } g.add(N.caisse); scene.add(g); for (const o of roues) roulant(o); roulant(N.caisse);
  return { g, maj() { const v = char.v; g.position.set(v.x, v.y, v.z); g.rotation.set(-v.pente || 0, v.cap, 0); for (const r of roues) r.rotation.x = char.s / .70; g.updateMatrixWorld(true); } };
}
const hSol = (x, z) => Math.max(ville ? ville.haut(1, x, z) : -99, solPort ? solPort(x, z) : -99);
const surRoute = s => { const [x, y] = S.route.a(s), p = de('marine', x, y); p.y = hSol(p.x, p.z); return p; };

/* ---- les scènes ---- */
const F = V3(), CAP = V3();   /* la place du sac suivi et le sens de sa marche */
let W1 = 0, W2 = 0, TR = null;   /* le wagon du sac : à la gare, à la marine */
const FICHES = {
  carte: { t: 'Le chemin du sucre, vers 1882', r: 'Relevé : la voie, longue de 965 m entre la gare et la marine, le relief et les toits de la ville, lus sur les données et une photo aérienne de l’IGN (1950). L’entrepôt vient de la fouille de 2019, la gare de bois et le port de photos d’Adrien Blondel.', s: 'Supposé : la ville de 1882 elle-même. Ses maisons sont posées là où la photo de 1950 les montre, avec des façades imaginées. La place exacte de la gare de bois n’est pas connue. Les bruits sont fabriqués, ils n’ont pas été enregistrés sur place.' },
  gare: { t: 'La gare : le sac monte dans le train', r: 'Relevé : le hangar de planches, le wagon couvert et la petite machine, mesurés sur une photo de Blondel, entre 1877 et 1886. Les sacs de vacoa pesaient 75 kg (Maillard, 1862).', s: 'Supposé : la place de la gare de bois au bord de la voie, les porteurs et le tas de sacs. La gare de pierre, bâtie en 1882, n’est pas montrée.' },
  train: { t: 'Le train longe la ville', r: 'Relevé : la courbe de la voie, sur une photo aérienne de 1950, à 1,4 m près de la rue de Nice d’aujourd’hui. En 1889, les trains de marchandises allaient à 25 km/h : c’est la vitesse montrée.', s: 'Supposé : trois wagons, les maisons le long de la voie et leurs couleurs.' },
  marine: { t: 'La marine : du wagon à l’entrepôt', r: 'Relevé : l’entrepôt, la rue pavée et le ballast de la voie, sur les plans de la fouille de 2019 (Inrap). La voie passait bien devant l’entrée.', s: 'Supposé : l’arrêt du train ici et le travail des porteurs. On ne sait pas si l’entrepôt gardait encore du sucre en 1882.' },
  charrette: { t: 'La charrette descend au port', r: 'Mesuré : environ 170 m entre l’entrepôt et le quai. Vu sur une photo de charrettes à bœufs de sucreries réunionnaises (BnF et Cirad) : deux grandes roues de bois cerclées de fer, un plateau étroit, de hauts piquets et un timon.', s: 'Supposé : ce trajet et sa route. Aucune source lue ne dit comment les sacs allaient de la marine au quai. La photo est datée de 1911 ; les tailles, le joug et la race des bœufs sont imaginés. Dix-huit sacs font 1 350 kg. Le milieu du chemin est coupé.' },
  quai: { t: 'Le quai : le sac passe dans la chaloupe', r: 'Attesté : le sucre allait de la terre au navire en chaloupe (Maillard, 1862). Le quai et le bassin sont lus sur deux photos de Blondel.', s: 'Supposé : ce bout de quai, sept porteurs et 60 sacs par chaloupe.' },
  chaloupe: { t: 'La chaloupe rejoint le large', r: 'Relevé : la passe du bassin, sa jetée de pierre et la jetée sur pieux. Les navires restaient au large, faute de fond.', s: 'Supposé : six rameurs et un patron, à 5 km/h environ. On ne montre que quatre moments de la traversée.' },
  navire: { t: 'Le navire : le sac est à bord', r: 'Relevé : une goélette à deux mâts, à cette place sur la photo.', s: 'Supposé : le mât de charge et la corde qui serre cinq sacs. La suite du voyage du sac n’est pas montrée.' }
};
const ORDRE = S.SCENES.map(s => s.k), DUREE = Object.fromEntries(S.SCENES.map(s => [s.k, s.d]));
/* chaque scène rend l'heure de la marine et du port, et la place idéale de l'œil */
let tMar = 97, tPor = 1372, sac = null;
const av = (d, o, c, fov = 48) => ({ o, c, fov }), dir = (a, l) => V3(Math.sin(a) * l, 0, Math.cos(a) * l);
const SC = {
  gare(t) { const p = S.porteurGare(Math.min(t, 3.4 + S.TG + 3.6)); train.poser(W1); const q = de('gare', p.x, p.y, p.ph === 'prend' ? .6 + 1.25 * lisse(1.5, 3.3, p.w) : 1.85); F.copy(q); return { o: de('gare', -4.6, 9.6, 2.35), c: de('gare', 4.6, 4.2, 1.3), fov: 54 }; },
  train(t) { const [s, v] = TR.a(t - 1.5); train.poser(W1 + s, v); const w = train.wagon(); W.a(W1 + s, o1); const cap = o1.cap; F.set(w.x, w.y + 1.75, w.z); const T = TR.T + 3, A = (a, l, h) => dir(cap + a, l).add(w).add(V3(0, h, 0)), M = (x, y) => x.lerp(y.o, y.k);
    const E = [[0, A(-1.15, 11, 2.4), 50], [T * .20, A(-2.35, 15, 5.2), 50], [T * .42, A(1.95, 20, 9), 50], [T * .66, A(Math.PI - .16, 17, 6.4), 52], [T * .86, A(-.55, 15, 3.0), 50]]; let i = E.length - 1; while (i && t < E[i][0]) i--; const k = i ? lisse(E[i][0], E[i][0] + 7, t) : 1, o = i ? E[i - 1][1].lerp(E[i][1], k) : E[0][1]; const c = dir(cap, 2.4).add(w).add(V3(0, 1.4, 0)); return { o, c, fov: 50, sol: 1.7 }; },
  marine(t) { tMar = S.T0M + t; train.poser(W2); const p = KM.porteur(S.JM, tMar), e = KM.envol(tMar), c = Math.cos(p.cap), s = Math.sin(p.cap); if (e && e.porteur === S.JM) { const L = KM.PLACES[e.n]; F.copy(de('marine', KM.mix(p.x, L[0], e.k), KM.mix(p.y, L[1], e.k), KM.mix(1.75, L[2] + .2, e.k))); } else if (t > 3.4 + KM.TV + 2.7) { const L = KM.PLACES[S.nM]; F.copy(de('marine', L[0], L[1], L[2] + .2)); } else { const m = p.ph === 'prend' ? lisse(1.5, 3.3, p.w) : 1; F.copy(de('marine', p.x + .5 * (1 - m), p.y, .7 + 1.15 * m)); }
    /* l'œil suit le même chemin que le porteur, trois pas derrière : il passe donc lui aussi par le portail et la porte */
    const r = p.ph === 'porte' || p.ph === 'donne' ? KM.sur((p.s - 3.0 + KM.LON) % KM.LON) : null, d = V3(p.x - 3 * c, p.y - 3 * s, 0), k = r ? lisse(0, 3.2, p.s) : 0, q = r ? d.lerp(V3(r[0], r[1], 0), k) : d; return { o: de('marine', q.x, q.y, 2.35), c: de('marine', p.x + 1.1 * c, p.y + 1.1 * s, 1.35), fov: 56 }; },
  charrette(t) { const s = S.charrette(t), p = surRoute(s + .8), q = surRoute(s - .8), c = Math.atan2(p.x - q.x, p.z - q.z); Object.assign(char.v, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2, cap: c, pente: Math.atan2(p.y - q.y, 1.6), v: t > 2 && t < S.D1 + S.D2 - 4 ? S.VC : 0 }); char.s = s; const b = V3(char.v.x, char.v.y, char.v.z); F.copy(b).addScaledVector(dir(c, 1), -1.3).add(V3(0, 1.75, 0)); const fin = t >= S.D1; return { o: dir(c + (fin ? 2.55 : .85), fin ? 9.5 : 8.2).add(b).add(V3(0, fin ? 4.1 : 2.3, 0)), c: dir(c, .4).add(b).add(V3(0, 1.0, 0)), fov: 50, sol: 1.5, net: fin !== (t - .05 >= S.D1) }; },
  quai(t) { tPor = S.T0P + t; port(); const p = KC.porteur(S.JP, tPor), e = EQ.port.etat, vol = KC.envol(tPor); if (e.sac && vol && vol.porteur === S.JP && tPor > S.finP - .5) F.copy(e.sac).applyMatrix4(G.port.matrixWorld); else if (tPor > S.finP + 2) F.copy(aBord()); else F.copy(de('port', p.x, p.y, hSolP(p.x, p.y) + (p.ph === 'prend' ? .7 + 1.15 * lisse(1.5, 3.3, p.w) : 1.85))); return { o: de('port', -70.5, 139.5, 6.0), c: de('port', -84.0, 152.2, 1.7), fov: 48 }; },
  chaloupe(t) { tPor = S.merA(t); port(); F.copy(aBord()); const e = EQ.port.etat.bateaux[S.KB], a = e.cap, i = S.MER.findIndex((m, k) => t < S.MER.slice(0, k + 1).reduce((x, y) => x + y[1], 0)), O = [[-10, 5, 7.5], [9, 5.2, -9], [-11, 6.5, -8], [-13, 6, 6]][Math.max(0, i)], c = Math.cos(a), s = Math.sin(a); return { o: de('port', e.x + O[0] * c + O[2] * s, e.y + O[0] * s - O[2] * c, O[1]), c: de('port', e.x, e.y, .9), fov: 48, net: t > .1 && S.MER.some((m, k) => { const x = S.MER.slice(0, k + 1).reduce((q, y) => q + y[1], 0); return t >= x && t - .06 < x; }) }; },
  navire(t) { tPor = S.TE + t; port(); const w = t, e = EQ.port.etat; F.copy(aBord()); if (w > 2.6 && e.croc) F.lerp(e.croc.clone().add(V3(0, -1.0, 0)).applyMatrix4(G.port.matrixWorld), lisse(2.6, 5.4, w)); if (w > 20) F.copy(G.surPont); else if (w > 19) G.surPont = F.clone(); G.surPont = G.surPont || de('port', 26, 567, 1.6); return { o: de('port', 40.5, 548, 6.2), c: de('port', 25.8, 565, 2.4), fov: 50 }; }
};
function port() { EQ.port.maj(tPor).bateaux.forEach((e, i) => { mer.U.uCh.value[i].set(e.x, -e.y, Math.cos(e.cap), Math.sin(e.cap)); mer.U.uCv.value[i].set(e.v, e.enf); }); }   /* les chaloupes et leurs hommes, à l'heure du port */
const M4 = new THREE.Matrix4(), aBord = () => { const L = KC.PLACES[S.nP]; return V3(L[0], L[1] + .3, L[2]).applyMatrix4(EQ.port.Bt[S.KB]).applyMatrix4(G.port.matrixWorld); };
let hSolP = () => 1.2, vue = 'carte', t = 0, seul = false, libre = false, pause = false, glisse = null; const dF = V3(), pF = V3();
/* toute la carte : en largeur, vue du large ; en hauteur, dans l'axe du trajet, et l'œil recule jusqu'à voir les quatre lieux */
const CARTE = () => {
  if (cam.aspect >= 1) return { o: V3(130, 560, -420), c: V3(-300, -30, 190), fov: 50 };
  const A = de('gare', 8, 14), B = de('port', 27, 568), c = A.clone().lerp(B, .47).setY(0), d = B.clone().sub(A).setY(0), l = d.length(), q = new THREE.PerspectiveCamera(50, cam.aspect, 1, 9000), P = [A, B, de('marine', -4, 18), de('port', -86, 150), W.a((W1 + W2) / 2, {})]; d.normalize(); let o;
  for (let k = .5; k < 3; k += .05) { o = c.clone().addScaledVector(d, -l * k * .75).setY(l * k * .95); q.position.copy(o); q.lookAt(c); q.updateMatrixWorld(); if (P.every(p => { const v = V3(p.x, p.y, p.z).project(q); return Math.abs(v.x) < .74 && v.y > -.70 && v.y < .60; })) break; } return { o, c, fov: 50 };
};
function pose() { if (vue === 'carte') return CARTE(); const p = SC[vue](t); if (cam.aspect < 1 && vue !== 'train') { const serre = vue === 'charrette' && t < S.D1; p.o.sub(p.c).multiplyScalar(serre ? .95 : vue === 'gare' || vue === 'marine' ? 1.08 : 1.22).add(p.c); p.fov += serre ? 16 : 10; } if (p.sol) p.o.y = Math.max(p.o.y, hSol(p.o.x, p.o.z) + p.sol); return p; }
function poser(p) { cam.position.copy(p.o); C.target.copy(p.c); cam.fov = p.fov; cam.updateProjectionMatrix(); }
function fiche() { const f = FICHES[vue]; $('t').textContent = f.t; $('r').textContent = f.r; $('s').textContent = f.s; $('suivi').textContent = vue === 'carte' ? 'Suivre le sac' : pause ? 'Reprendre' : 'Pause'; document.querySelectorAll('#bas button').forEach(b => { const s = b.dataset.v === vue; b.setAttribute('aria-pressed', s); if (s) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); }
function heures() { tMar = vue === 'marine' ? S.T0M : 97; tPor = vue === 'quai' ? S.T0P : vue === 'chaloupe' ? S.merA(0) : vue === 'navire' ? S.TE : 1372; EQ.port.maj(tPor); }
function voir(k, t0 = 0, net = PAUSE) { const f = () => { vue = k; t = t0; libre = pause = false; glisse = null; SS.oublier(); train.poser(k === 'gare' || k === 'carte' ? W1 : W2); char.s = k === 'quai' || k === 'chaloupe' || k === 'navire' ? S.route.lon : 3.4; heures(); fiche(); poser(pose()); C.update(); pF.copy(F); for (const e of LIEUX) e.e.hidden = k !== 'carte'; if (trace) trace.visible = k === 'carte'; }; if (net) { f(); return; } voile(f); }
let vo = null; function voile(f) { if (vo) { clearTimeout(vo); } const e = $('voile'); e.style.transition = 'opacity .35s'; e.style.opacity = 1; vo = setTimeout(() => { vo = null; f(); e.style.opacity = 0; }, 370); }
C.addEventListener('start', () => { libre = true; });
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); if (ville) { poser(pose()); C.update(); } }
addEventListener('resize', taille);

/* ---- les hommes et les sacs ---- */
const O_ = new THREE.Matrix4(), W_ = new THREE.Matrix4(), v1 = V3(), CINV = new THREE.Matrix4(); const FOND = []; for (const [x0, y0, a, b, h] of [[6.0, 13.6, 3, 10, 5], [6.0, 24.6, 3, 9, 4], [2.1, 28.6, 2, 7, 5]]) for (let z = 0; z < h; z++) for (let i = 0; i < a; i++) for (let j = 0; j < b - (z > 2 ? 1 : 0); j++) FOND.push([x0 + .86 * i + .02 * ((j * 3 + z) % 3), y0 + .5 * j + (z > 2 ? .25 : 0), .04 + .255 * z, ((i * 5 + j * 3 + z) % 5 - 2) * .02]);
function hommesMarine() {
  const E = EQ.marine, X = E.SAC; let n = 0; const pose = M => X.setMatrixAt(n++, M), met = ([x, y, h, r]) => pose(O_.makeRotationY(r).setPosition(x, h, -y)); FOND.forEach(met); const pris = KM.pris(tMar), rg = KM.ranges(tMar), e = KM.envol(tMar); KM.TAS.slice(0, KM.C.sacs - pris).forEach(met); KM.PLACES.slice(0, rg).forEach(met);
  for (let j = 0; j < KM.C.porteurs; j++) { const p = KM.porteur(j, tMar), s = E.porteur(j, p, j); if (s) { O_.makeTranslation(s.x, s.y, s.z); pose(W_.multiplyMatrices(E.HM, O_)); } if (e && e.porteur === j && !s) { const a = v1.set(.01, 1.711, 0).applyMatrix4(E.HM), L = KM.PLACES[e.n], q = lisse(0, 1, e.k); O_.makeRotationY(p.cap * (1 - q) + L[3] * q).setPosition(KM.mix(a.x, L[0], q), KM.mix(a.y, L[2], q * q) + .10 * Math.sin(Math.PI * q), KM.mix(a.z, -L[1], q)); pose(O_); } }
  /* les sacs de la charrette, et le charretier qui marche à côté de ses bœufs */
  { const c = char.v; M4.compose(V3(c.x, c.y, c.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-c.pente || 0, c.cap, 0, 'YXZ')), V3(1, 1, 1)); CINV.copy(G.marine.matrixWorld).invert().multiply(M4); for (const [x, y, z] of S.CHARGE) pose(W_.multiplyMatrices(CINV, O_.makeRotationY(Math.PI / 2 + .03 * Math.sin(x * 9 + z * 5)).setPosition(x, y, z)));
    const q = V3(1.45, 0, 1.9).applyMatrix4(CINV), g = q.clone().applyMatrix4(G.marine.matrixWorld), a = V3(0, 0, 1).transformDirection(CINV); q.y = hSol(g.x, g.z) - YM; const sm = E.sol0; E.haut = q.y; E.porteur(KM.C.porteurs, { ph: 'revient', x: q.x, y: -q.z, cap: Math.atan2(-a.z, a.x), s: char.s, v: c.v || 0, va: 1, w: 1 }, 1); E.haut = 0; }
  X.count = n; E.maj();
}
function hommesGare() {
  const E = EQ.gare, X = E.SAC, u = vue === 'gare' ? t : 0; let n = 0; const met = ([x, y, h, r]) => X.setMatrixAt(n++, O_.makeRotationY(r).setPosition(x, h, -y));
  for (let h = 0; h < 4; h++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (!(h === 3 && i === 2 && k === 0) || u < .7) met([7.1 + .86 * i + .03 * h, 8.75 + .5 * k, -.10 + .255 * h, ((i * 5 + k * 3 + h) % 5 - 2) * .025]);
  if (!JEU) for (let h = 0; h < 3; h++) for (let i = 0; i < 2; i++) met([3.1 + .86 * i, 1.42, -.10 + .255 * h, .03 * (h - i)]);
  const p = S.porteurGare(u), s = E.porteur(0, p, 0); if (s) { O_.makeTranslation(s.x, s.y, s.z); X.setMatrixAt(n++, W_.multiplyMatrices(E.HM, O_)); } else if (p.ph === 'donne') { const q = lisse(.8, 2.4, p.w), a = v1.set(.01, 1.711, 0).applyMatrix4(E.HM); O_.makeRotationY((1 - q) * p.cap).setPosition(KM.mix(a.x, 3.55, q), KM.mix(a.y, .665, q * q), KM.mix(a.z, -1.42, q)); X.setMatrixAt(n++, O_); }
  [[1.1, 2.3, .9, .6], [9.9, 8.0, 2.6, 2.1]].forEach(([x, y, cap, d], i) => { const b = .5 + .5 * Math.sin(US.t.value * .5 + d); E.HM.makeRotationY(cap).setPosition(x, -.12, -y); E.homme(1 + i, E.HM, { H: V3(0, .885, 0), pen: .02 + .02 * b, lac: .08 * Math.sin(US.t.value * .23 + d), tl: .5 * Math.sin(US.t.value * .31 + d), tete: .04 * b, mains: i ? [V3(-.12, .92, -.20), V3(-.12, .92, .16)] : [V3(.27, 1.12, -.08), V3(.25, 1.18, .12)], pieds: [V3(-.03, .05, -.12), V3(.10, .05, .13)], coiffe: false }); });
  X.count = n; E.maj();
}

/* ---- le repère du sac et le tracé sur la carte ---- */
const FL = new THREE.Mesh(new THREE.ConeGeometry(.16, .34, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffcf2e, depthTest: false, transparent: true, toneMapped: false })); FL.renderOrder = 9; scene.add(FL);
const AU_PORT = ['quai', 'chaloupe', 'navire'];
const LIEUX = [['La gare de bois', () => de('gare', 8, 14, 8)], ['La marine', () => de('marine', -4, 18, 10)], ['Le quai', () => de('port', -86, 150, 8)], ['La goélette', () => de('port', 27, 568, 22)]].map(([n, p]) => { const e = document.createElement('div'); e.className = 'lieu'; e.textContent = n; document.body.insertBefore(e, $('voile')); return { e, p }; });
function etiquettes() { const w = innerWidth, h = innerHeight, F_ = $('fiche').getBoundingClientRect(), mis = []; for (const L of LIEUX) { const p = L.p().project(cam), a = L.e.offsetWidth, b = L.e.offsetHeight, x = Math.max(8, Math.min(w - a - 8, (p.x + 1) / 2 * w - a / 2)); let y = (1 - p.y) / 2 * h - 30; if (x < F_.right + 8 && y < F_.bottom + 8) y = F_.bottom + 10; for (const [u, v, q] of mis) if (x < u + q + 6 && u < x + a + 6 && Math.abs(y - v) < b + 4) y = v + b + 5; mis.push([x, y, a]); L.e.style.transform = `translate(${x}px,${y}px)`; } }
function tracer() {
  const L = [], add = p => L.push(V3(p.x, Math.max(p.y, MER) + 9, p.z)); for (let s = W1; s <= W2; s += 8) { W.a(s, o1); add(V3(o1.x, o1.y, o1.z)); } for (const [x, y] of [[-2.3, .4], [-4, 8], [-1, 16.6], [6, 17]]) add(de('marine', x, y, 2)); for (let s = 0; s <= S.route.lon; s += 6) add(surRoute(s)); for (const e of [S.depart + 1]) for (let q = e; q < S.arrive; q += 6) { const c = KC.chaloupe(S.KB, q); add(de('port', c.x, c.y, 0)); }
  const n = L.length, A = new Float32Array(n * 6), I = [], d = V3(); for (let i = 0; i < n; i++) { d.copy(L[Math.min(n - 1, i + 1)]).sub(L[Math.max(0, i - 1)]).setY(0).normalize(); const x = -d.z * 3.4, z = d.x * 3.4; A.set([L[i].x - x, L[i].y, L[i].z - z, L[i].x + x, L[i].y, L[i].z + z], i * 6); if (i < n - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setIndex(I); trace = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffb400, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: .95, fog: false, toneMapped: false })); trace.renderOrder = 8; trace.frustumCulled = false; scene.add(trace);
}

function dessiner(dt = .016) {
  if (JEU) dt = JEU.pas(dt); US.t.value += dt; const bouge = !pause; let p = null;
  if (vue !== 'carte' && bouge) { t += dt; if (t >= DUREE[vue] && !vo && !PAUSE) { const i = ORDRE.indexOf(vue) + 1; t = DUREE[vue]; voir(ORDRE[i] || 'carte'); } t = Math.min(t, DUREE[vue]); }
  if (vue !== 'marine' && bouge) tMar += dt; if (!AU_PORT.includes(vue) && bouge) tPor += dt;
  if (vue !== 'carte') { p = pose(); dF.copy(F).sub(pF); pF.copy(F); if (libre) { if (dF.length() < 30) { cam.position.add(dF); C.target.add(dF); } } else { const k = PAUSE || p.net ? 1 : 1 - Math.exp(-dt * 4); if (dF.length() > 30) dF.set(0, 0, 0); cam.position.add(dF); C.target.add(dF); cam.position.lerp(p.o, k); C.target.lerp(p.c, k); cam.fov += (p.fov - cam.fov) * k; cam.updateProjectionMatrix(); } if (p.net && !libre) poser(p); }
  if (vue !== 'charrette') { const a = surRoute(char.s + .8), b = surRoute(char.s - .8); Object.assign(char.v, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, cap: Math.atan2(a.x - b.x, a.z - b.z), pente: Math.atan2(a.y - b.y, 1.6), v: 0 }); }
  sar.maj(); C.update(); if (vue === 'carte') { cam.position.y = Math.max(cam.position.y, 40); } else cam.position.y = Math.max(cam.position.y, hSol(cam.position.x, cam.position.z) + .5, MER + .8);
  const pres = q => vue !== 'carte' && cam.position.distanceTo(G[q].position) < 700; if (pres('marine') || vue === 'charrette' || vue === 'quai' || vue === 'carte') hommesMarine(); if (vue === 'gare' || vue === 'train') hommesGare(); if (vue === 'carte' || pres('port') && !AU_PORT.includes(vue)) port();
  for (const f of FLOT) { const u = f.userData, k = u.gros ? .25 : 1; f.position.y = .035 * k * Math.sin(US.t.value * .9 + u.ph); f.rotation.x = .022 * k * Math.sin(US.t.value * .8 + u.ph * 1.3); f.rotation.z = .012 * k * Math.sin(US.t.value * .63 + u.ph); }
  FL.visible = vue !== 'carte' && !JEU; { const k = Math.max(.6, cam.position.distanceTo(F) / 9); FL.scale.setScalar(k); FL.position.copy(F).add(V3(0, (.62 + .05 * Math.sin(US.t.value * 3)) * (.5 + .5 * k) + .1, 0)); FL.rotation.y = US.t.value * 1.4; }
  mer.U.uT.value = US.t.value % 3600; mer.oeil(cam.position); for (const m of Object.values(MA)) m.oeil(cam.position); for (const [o, m] of ROULE) { o.updateWorldMatrix(true, false); m.suivre(o.matrixWorld); m.oeil(cam.position); } fumee(bouge ? dt : 0); P.maj(bouge ? dt : 0, cam); ville.maj(dt, vue === 'carte' ? (W1 + W2) / 2 : W.proche(cam.position.x, cam.position.z).s, cam, S_); for (const f of FO) f.maj(dt, cam, { soleil: S_, vent: 2 }); if (vue === 'carte') { cam.updateMatrixWorld(); etiquettes(); }
  if (JEU) { cam.updateMatrixWorld(); JEU.avantRendu(dt); } entendre(dt); if (JEU && JEU.aveugle) return; const ray = vue === 'carte' ? 520 : vue === 'train' ? 60 : 32; if (chaine) { chaine.cadrer(C.target, ray); chaine.maj(dt); chaine.rendre(); } else { L_.d.position.copy(SOL_).add(C.target); L_.d.target.position.copy(C.target); R.render(scene, cam); }
}

/* ---- les sons : chaque bruit part d'un vrai geste du calcul ---- */
let muet = false; const actif = () => !muet && !document.hidden && !(JEU && JEU.silence), ST = creerSonsTrain({ actif, adresse: BASE + 'sons/train.mp3' }), SS = creerSonsSucre({ actif, adresse: BASE + 'sons/sucre.mp3' }), ouvrir = () => { if (!muet) { ST.ouvrir(); SS.ouvrir(); } };
const DR = V3(), q_ = V3(), croc0 = V3(), RL = .44, pseudo = { vf: 0, s: 0, tours: 0, sens: 1, commande: { gaz: 0 }, fiches: [{ D: 2 * RL, L: WA[0] - 2.86, nez: 0, E: 1.94 }, ...[1, 2, 3].map(() => ({ L: 5.72, nez: 2.86, E: 2.6 }))] };   /* la petite machine : roues de 88 cm */
const ou = p => { q_.copy(p).sub(cam.position); const d = q_.length(); return { d, cote: DR.dot(q_) / Math.max(1, d) }; }, fort = (d, r = 4) => r / Math.max(r, d);
function pas(id, p, m, sol) { if (p.v > .15 && SS.compte('pas' + id, Math.floor(p.s / .45))) { const o = ou(m); SS.coup('pas', .62 * fort(o.d, 3.2) * (sol || 1), { cote: o.cote }); } }
function entendre(dt) {
  if (!SS.pret || pause || dt <= 0) return; DR.set(1, 0, 0).applyQuaternion(cam.quaternion); const N = { mer: { carte: .34, gare: .10, train: .16, marine: .05, charrette: .08 + .10 * lisse(S.D1 - .5, S.D1 + 1, t), quai: .13, chaloupe: .17, navire: .20 }[vue] };
  if (vue === 'gare' || vue === 'train' || vue === 'marine') {   /* le train */
    const a = ou(train.g[0].position), b = Math.min(...train.g.slice(1).map(g => g.position.distanceTo(cam.position))), dv = train.v - pseudo.vf; if (vue === 'train') { if (t < 1 && SS.compte('sifflet', t >= .2 ? 1 : 0)) ST.coup('sifflet-court', .34); if (SS.compte('freins', dv < 0 && train.v < 2.3 ? 1 : 0)) ST.coup('freins2', .26); pseudo.commande.gaz = dv > 1e-4 ? .8 : dv < -1e-4 ? 0 : .3; }
    pseudo.vf = vue === 'train' ? train.v : 0; pseudo.s = train.s; pseudo.tours = train.s / RL; ST.maj(dt, { tn: pseudo, dist: vue === 'train' ? a.d : a.d * 2.2, voiture: b, cote: a.cote });
  } else { ST.silence(); pseudo.vf = 0; }
  if (vue === 'gare') { const p = S.porteurGare(t), m = de('gare', p.x, p.y); pas('g', p, m); if (SS.compte('g+', t >= .8 ? 1 : 0)) SS.coup('tresse', .95, ou(m)); if (SS.compte('g-', p.ph === 'donne' && p.w > 2.2 ? 1 : 0)) { SS.coup('sac', .9, ou(m)); SS.coup('planche', .45, ou(m)); } }
  if (vue === 'marine' || vue === 'charrette') {   /* les porteurs de la marine */
    for (let j = 0; j < KM.C.porteurs; j++) { const p = KM.porteur(j, tMar); pas('m' + j, p, de('marine', p.x, p.y), vue === 'charrette' ? .2 : j === S.JM ? .8 : .28); if (SS.compte('m+' + j, p.ph === 'prend' && p.w > .8 ? 1 : 0)) { const o = ou(de('marine', p.x, p.y, .6)); SS.coup('tresse', .8 * fort(o.d), o); } }
    if (SS.compte('m-', Math.floor((tMar - 2.7) / KM.C.pas))) { const L = KM.PLACES[Math.max(0, Math.min(KM.PLACES.length - 1, KM.ranges(tMar) - 1))], o = ou(de('marine', L[0], L[1], L[2])); SS.coup('sac', 1.25 * fort(o.d, 5), { ...o, grave: o.d > 9 ? 1800 : 0 }); }
  }
  if (vue === 'charrette') {   /* deux bœufs, quatre sabots chacun ; un grincement par tour de roue */
    const o = ou(V3(char.v.x, char.v.y + .6, char.v.z)), v = Math.min(1, (char.v.v || 0) / S.VC), f = fort(o.d, 7); N.roues = [.50 * v * f, .92 + .08 * v]; if (v) for (let r = 0; r < 2; r++) if (SS.compte('b' + r, Math.floor((char.s / 1.1752 + r * .382) * 4))) SS.coup('sabot', .42 * f, o);
    if (SS.compte('es', Math.floor(char.s / 4.4 + .35))) SS.coup('essieu', .36 * f, o); if (SS.compte('bef', t > .7 && t < S.D1 ? 1 : 0)) SS.coup('bef', .75, o); pas('c', { s: char.s, v: char.v.v || 0 }, V3(char.v.x, char.v.y, char.v.z), .7);
  }
  if (AU_PORT.includes(vue)) {
    const E = EQ.port.etat; let pres = 99;
    if (vue === 'quai') for (let j = 0; j < KC.C.porteurs; j++) { const p = KC.porteur(j, tPor), m = de('port', p.x, p.y, 1.1); pas('q' + j, p, m, j === S.JP ? 1 : .6); if (SS.compte('q+' + j, p.ph === 'prend' && p.w > .8 ? 1 : 0)) { const o = ou(m); SS.coup('tresse', .5 * fort(o.d, 8), o); } }
    E.bateaux.forEach((e, k) => { const o = ou(de('port', e.x, e.y, .3)); pres = Math.min(pres, o.d); if (e.ph === 'quai' && SS.compte('s' + k, e.sacs)) { SS.coup(e.sacs < 9 ? 'planche' : 'sac', 1.0 * fort(o.d, 10), o); if (e.sacs >= 9) SS.coup('planche', .35 * fort(o.d, 10), o); }
      if (e.rame > .1) { const c = e.coup + .04, f = e.rame * fort(o.d, 9); if (SS.compte('r' + k, Math.floor(c))) { SS.coup('rame', 1.15 * f, o); SS.coup('rame', .5 * f, { ...o, dans: .05, vit: .92 }); SS.coup('tolet', .32 * f, o); } if (SS.compte('t' + k, Math.floor(c - .46))) SS.coup('tolet', .15 * f, { ...o, vit: 1.1 }); } });
    N.clapot = (vue === 'quai' ? .30 : .24) * fort(pres, 8);
    const g = ou(de('port', 27, 568, 2)); N.coque = .55 * fort(g.d, 16); if (E.croc) { const vc = E.croc.distanceTo(croc0) / dt; N.poulie = vc < 9 ? .62 * Math.min(1, vc / .8) * fort(g.d, 16) : 0; croc0.copy(E.croc); const w = KC.elingue(E.bateaux.find(e => e.ph === 'navire').w).t; if (SS.compte('e+', w < 2.6 ? 0 : 1 + Math.floor((w - 2.6) / 1.15 > 4 ? 4 : (w - 2.6) / 1.15))) SS.coup('tresse', .34 * fort(g.d, 16), g); if (SS.compte('e-', w > 19.6 ? 1 : 0)) { SS.coup('planche', .75 * fort(g.d, 16), g); SS.coup('sac', .5 * fort(g.d, 16), { ...g, dans: .06 }); } }
  }
  SS.nappes(N);
}

/* ---- le montage ---- */
const BAT = [['grande', -23, 76, 12], ['chaloupe', -10, 84, 38], ['allege', -.6, 72.6, 6], ['blanche', 4.4, 95, 22], ['longue', -22.6, 113.8, 7], ['longue', -18.2, 121.4, -4], ['allege', -13.6, 104.4, -9], ['chaloupe', -40.2, 111.8, 184], ['chaloupe', -52.6, 129.5, 168], ['blanche', -34.5, 118.8, 88], ['longue', -45, 105.6, 12], ['canot', -25.7, 100.1, 172], ['canot', 7, 75.2, 164], ['canot', 12, 75.4, 170], ['chaloupe', 16.6, 77, 175], ['longue', -64.5, 121, 24], ['longue', -62.4, 125.2, 30], ['canot', -71.5, 141.9, 52], ['canot', -82.2, 170, 104], ['longue', 0, 262, 178], ['chaloupe', -8, 196, 176]];
const RADE = [['vapeur', 212, 600, 178], ['trois-mats', 77, 760, 4], ['goelette', 27, 568, 176], ['goelette', 40, 1010, 8], ['trois-mats', 186, 1810, 184], ['trois-mats', 345, 1240, 170], ['trois-mats', 455, 1420, 12], ['trois-mats', 520, 1560, 174]];
const L = new GLTFLoader(), noeuds = g => [...g.scene.children].filter(o => !/-table$/.test(o.name)), K = window.KwFX_VEHICULES;
Promise.all([...['gare1882', 'loco1882', 'marine', 'barachois', 'rade', 'equipage', 'equipage', 'equipage', 'charrette1882'].map((f, i) => L.loadAsync(BASE + 'modeles/' + f + '.glb' + (i === 6 || i === 7 ? '?' + i : ''))), fetch(BASE + 'chemin/ligne.json').then(r => r.json()), fetch(BASE + 'chemin/sol.json').then(r => r.json()), K.charger({ THREE, GLTFLoader: SansCaisse, base: BASE + '../vehicules-labo/modeles/', ids: ['charrette'] })]).then(async ([GA, LO, MR, BA, RA, E1, E2, E3, CH, J, SO, MV]) => {
  /* la voie : la même courbe, trois centimètres au-dessus du sol préparé */
  W = window.KwFX_CONDUITE.voieFerree(J.voie.map(p => [p[0], p[1] + .10, p[2]]), { boucle: false }); P = K.creer({ THREE, scene, modeles: MV, qualite: 1 }); vap = P.vapeur({ n: 150 }); scene.add(vap.points); char = { s: 3.4, v: P.ajouter('charrette', {}) };
  const sG = x => W.proche(XG - x, -14.79).s, pM = x => { const V = [[10.8, -1.8], [-45.8, -16.2]], q = de('marine', x, V[0][1] + (V[1][1] - V[0][1]) * (V[0][0] - x) / (V[0][0] - V[1][0])); return W.proche(q.x, q.z).s; }; W1 = sG(3.55) + WA[0]; W2 = pM(-9.35) + WA[0]; TR = S.train(W2 - W1); DUREE.train = TR.T + 4; for (const [a, b] of [[0, sG(-34)], [sG(64), pM(71)], [pM(-71), W.proche(...J.pont[0]).s]]) if (b > a) P.rails({ longueur: b - a, ecart: W.ecart, a: (s, o) => W.a(s + a, o) }, { ballast: true, traverses: true });
  const VM = [[103, 12.2], [10.8, -1.8], [-45.8, -16.2], [-96.6, -32.9]], voieM = []; for (let s = pM(75); s < pM(-90); s += 7) { W.a(s, o1); const q = V3(o1.x, 0, o1.z).applyMatrix4(M4.copy(G.marine.matrixWorld).invert()); voieM.push([q.x, -q.z]); }
  MA.gare = creerMatieres({ THREE, zone: 'gare', groupe: G.gare }); MA.marine = creerMatieres({ THREE, zone: 'marine', groupe: G.marine, voie: voieM }); MA.port = creerMatieres({ THREE, zone: 'port', groupe: G.port });
  let wag = null; for (const o of noeuds(GA)) { if (o.name === 'galets') continue; MA.gare.habiller(o); if (o.name === 'wagon') { wag = o.clone(); } G.gare.add(o); }
  /* la machine et les wagons roulent : leur matière se lit dans leur propre repère */
  const tr = creerMatieres({ THREE, zone: 'gare', groupe: new THREE.Group() }), loco = new THREE.Group(); for (const o of noeuds(LO)) loco.add(tr.habiller(o)); train = creerTrain(loco, wag); for (const g of train.g) roulant(g, 'gare'); sar = creerCharrette(noeuds(CH));
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(116, 44).rotateX(-Math.PI / 2), MA.gare.sol('min(smoothstep(-45.,-34.,w_.x)*smoothstep(68.,58.,w_.x),smoothstep(-33.,-25.,w_.z)*smoothstep(10.,4.,w_.z))')); s.position.set(12, -.125, -11); s.receiveShadow = true; s.renderOrder = 1; G.gare.add(s); }
  for (const o of noeuds(MR)) { if (o.name === 'wagon') continue; G.marine.add(MA.marine.habiller(o)); }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(76, 56).rotateX(-Math.PI / 2), MA.marine.sol('min(smoothstep(-52.,-46.,w_.x)*smoothstep(21.,18.,w_.x),smoothstep(-39.5,-36.,w_.z)*(1.-smoothstep(5.6,7.,dv_(w_.xz))*step(0.,w_.z-.2588*w_.x-2.)))')); s.position.set(-16, .0, -12); s.receiveShadow = true; s.renderOrder = 1; G.marine.add(s); }
  for (const [x, y] of [[4, 9], [4.5, 18], [4.5, 30]]) { const l = new THREE.PointLight(0xffe2bc, 9, 13, 1.6); l.position.set(x, 1.9, -y); G.marine.add(l); }
  let TE = null; for (const o of noeuds(BA)) { if (/^(touffe|arche|bigues|bigues-ouest)$/.test(o.name)) continue; const te = o.name === 'terrain'; MA.port.habiller(o, te ? MA.port.sol() : MA.port.mat); G.port.add(o); if (te) { TE = o; o.castShadow = false; } }
  mer = creerMer({ THREE, scene, groupe: G.port, terrain: TE, y: MER });
  { const H = new Map(), A = TE.geometry.attributes.position, v = V3(), inv = new THREE.Matrix4().copy(G.port.matrixWorld).invert(); TE.updateMatrix(); for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(TE.matrix); H.set(Math.round(v.x / 2) + ',' + Math.round(v.z / 2), v.y); }
    const h = (i, j) => H.get(i + ',' + j) ?? -99, lire = (x, z) => { const a = Math.floor(x / 2), b = Math.floor(z / 2), u = x / 2 - a, w = z / 2 - b, q = [h(a, b), h(a + 1, b), h(a, b + 1), h(a + 1, b + 1)]; return Math.min(...q) < -50 ? Math.max(...q) : (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w; }; solPort = (x, z) => { v.set(x, 0, z).applyMatrix4(inv); return lire(v.x, v.z) + MER; };
    hSolP = (x, y) => { const q = (x - KC.BORD[0]) * KC.T[0] + (y - KC.BORD[1]) * KC.T[1]; return Math.max(lire(x, -y), KC.mix(1.20, 1.0, KC.lisse(.45, .9, q))); }; }
  { const B = {}; for (const o of noeuds(RA)) B[o.name] = MA.port.habiller(o); for (const [n, x, y, a, g] of [...BAT, ...RADE.map(r => [...r, 1])]) { const p = new THREE.Group(); p.add(B[n].clone()); p.position.set(x, 0, -y); p.rotation.y = a * Math.PI / 180; p.userData = { ph: x * 1.7 + y, gros: !!g }; G.port.add(p); FLOT.push(p); } }
  EQ.port = creerEquipage({ THREE, scene: G.port, gltf: E1, matiere: MA.port.mat, SORTE: MA.port.SORTE, sol: hSolP }); EQ.port.maj(tPor);
  EQ.marine = creerEquipage({ THREE, scene: G.marine, gltf: E2, matiere: MA.marine.mat, SORTE: MA.marine.SORTE, sol: () => EQ.marine.haut || 0, seul: { hommes: KM.C.porteurs + (JEU ? 3 : 1), sacs: FOND.length + 90 + S.CHARGE.length } });
  EQ.gare = creerEquipage({ THREE, scene: G.gare, gltf: E3, matiere: MA.port.mat, SORTE: MA.port.SORTE, sol: () => EQ.gare.haut ?? -.12, seul: { hommes: JEU ? 5 : 3, sacs: 40 } });
  const sol16 = Uint8Array.from(atob(SO.i16), c => c.charCodeAt(0)).buffer; ville = await creerVille({ THREE, scene, GLTFLoader, renderer: R, US, V: { W }, qualite: 1, jour: false, adresse: BASE + 'chemin/', voyage: JEU ? await L.loadAsync(BASE + 'modeles/voyage.glb') : null, solsBase: BASE + '../voirie-labo/textures/', arbresBase: BASE + '../commun/arbres-loin/', sol16 }); ville.epoque_(1);
  { const h = new THREE.Group(); await creerHorizon({ THREE, scene: h, US, adresse: BASE + 'relief.json' }).catch(e => console.warn('relief', e)); const m = h.children.filter(o => o.geometry.type !== 'CircleGeometry'); scene.add(...m); }
  await arbres().catch(e => console.warn('arbres', e)); tracer(); voir(FICHES[Q.get('scene')] ? Q.get('scene') : 'carte', +Q.get('t') || 0, true); taille(); fiche();
  document.querySelectorAll('#bas button').forEach(b => b.onclick = () => voir(b.dataset.v)); $('suivi').onclick = () => { if (vue === 'carte') { voir('gare'); return; } pause = !pause; if (!pause) libre = false; fiche(); }; $('plus').onclick = () => { const o = $('d').hidden; $('d').hidden = !o; $('plus').setAttribute('aria-expanded', o); $('plus').textContent = o ? 'Fermer' : 'Relevé ou supposé ?'; }; $('att').hidden = true;
  document.querySelectorAll('button').forEach(b => b.addEventListener('click', ouvrir)); $('son').onclick = () => { muet = !muet; $('son').textContent = muet ? 'Son : non' : 'Son : oui'; $('son').setAttribute('aria-pressed', !muet); ouvrir(); };
  window.KwChemin = { heure(m, p) { if (m != null) tMar = m; if (p != null) { tPor = p; port(); } }, get tPor() { return tPor; }, MA, MER, SC, S, KM, KC, WA, THREE, GLTFLoader, SOLEIL, sar, mer, P, TR, W_, surRoute, roulant, taille, ouvrir, muet: v => { if (v !== undefined) { muet = v; ouvrir(); } return muet; }, noeuds, hSolP, voir, ST, SS, entendre, dessiner, cam, C, scene, chaine, R, G, F, train, char, ville, hSol, de, EQ, W, DUREE, get vue() { return vue; }, get t() { return t; }, get W1() { return W1; }, get W2() { return W2; }, pret: true }; if (JEU) JEU.pret(window.KwChemin); if (PAUSE) { dessiner(0); return; } let t0 = performance.now(); R.setAnimationLoop(q => { const d = Math.min(.1, (q - t0) / 1000); t0 = q; dessiner(d); });
}).catch(e => { $('att').textContent = 'Le chargement a échoué : ' + (e.message || e); console.error(e); });
/* ---- les arbres du port : ceux de la butte et du quai, comme dans le labo du Barachois ---- */
async function arbres() {
  const PL = window.KwFX_PLANTES_LOIN; if (!PL) return; const V_ = (x, y) => [-160 + x * .866 - y * .5, 198 + x * .5 + y * .866];
  const T = { manguier: [[-126, 150, 9], [-134, 158, 10], [-121, 142, 7.5], [-142, 150, 10.5], [-150, 162, 9], [-160, 172, 10], [-118, 134, 6.5], [-132, 140, 9], [-112.5, 153, 5]], letchi: [[-109, 160.5, 4.4], [-106.8, 148.5, 4.2]], filao: [[...V_(-10, 55), 9.5], [...V_(-14, 58), 11], [...V_(-40, 140), 13]], cocotier: [[...V_(-30, 5), 13], [...V_(-28, 45), 14]] };
  for (const [id, l] of Object.entries(T)) { const c = await PL.charger({ THREE, renderer: R, url: BASE + '../commun/arbres-loin/' + id }), pl = []; l.forEach(([x, y, h], i) => { const q = de('port', x, y), r = S.route; let m = 99; for (let s = 0; s < r.lon; s += 3) { const p = surRoute(s); m = Math.min(m, Math.hypot(p.x - q.x, p.z - q.z)); } if (m > 6) pl.push([q.x, hSol(q.x, q.z) - .1, q.z, h * .56 / c.rayon, i * OR]); }); if (pl.length) FO.push(PL.foret({ THREE, scene, cliche: c, places: pl })); }
}
