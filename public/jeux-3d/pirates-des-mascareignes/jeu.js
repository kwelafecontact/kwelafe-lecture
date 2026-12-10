/*! Pirates des Mascareignes : le jeu (9 décembre 2026). Navigation au glisser, pêche, trésors, rivaux, escales et questions.
 * Le monde vient de monde.js, le rendu de rendu.js, les données de donnees.js. Statut et limites : documentation/PIRATES-DES-MASCAREIGNES.md. */
import { creerRendu } from './rendu.js';
import { creerMeca } from './meca.js';
import { creerQuetes } from './quetes.js';
import { creerSons } from './sons.js';
const SONS = creerSons('sons/', () => son);

const $ = s => document.querySelector(s), $$ = s => [].slice.call(document.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = window.PIRATES_DONNEES, PF = window.KwFX_PERF, PL = window.KwFX_PLAISIR;
const URLQ = new URLSearchParams(location.search), TEST = URLQ.has('test');
const JEU = 'pirates-des-mascareignes';
const P = window.KwProgression ? KwProgression.creer({ jeu: JEU, niveaux: 150, saisons: 5 }) : null;
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function letchis() { try { return Math.max(0, parseInt(localStorage.getItem('kw_letchis') || '0', 10) || 0); } catch (e) { return 0; } }
function addLetchis(n) { if (!n) return; try { localStorage.setItem('kw_letchis', String(letchis() + n)); } catch (e) {} majHud(); }
function mulberry(a) { a = a >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const fmtKm = k => k < 1 ? Math.round(k * 1000) + ' m' : (k < 10 ? k.toFixed(1) : Math.round(k)).toString().replace('.', ',') + ' km';

/* ───────────── KwFX ───────────── */
let fx = null;
try { fx = KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', jeu: JEU, manga: 0, conteneur: $('#fx'), sonotheque: 'kwfx-sons/biblio/' }); } catch (e) { fx = null; }
let son = lsGet('kw:pirates:son', true);
function ev(t, x, y) { if (!fx || !son) return; try { fx.evenement(t, { x: x == null ? innerWidth / 2 : x, y: y == null ? innerHeight / 2 : y }); } catch (e) {} }
const JAL = ['bonne','trouve','niveau','pepite','coupe','victoire'];
function jalon(k) { ev(JAL[k % JAL.length], innerWidth / 2, innerHeight * 0.45); if (k % 3 === 0) snd("bonne", .25); const v = R.vue.largeur, sh = S.ship; if (sh) for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; R.emet(sh.x, 0.003, sh.z, Math.cos(a) * .3, .5 + Math.random(), Math.sin(a) * .3, .9, v * .016, 0xfff2b0, 1.4, .9); } }
function snd(n, v) { if (!son) return; if (SONS.jouer(n, v == null ? .6 : v)) return; if (!fx) return; try { fx.sonBiblio(n, { vol: v == null ? .5 : v, varier: true }); } catch (e) {} }
function celeb(m, x, y) { if (!fx) return; try { PL && PL.celebrer ? PL.celebrer(fx, m, x, y) : ev('bonne', x, y); } catch (e) {} }
try { if (PL && fx) PL.echoToucher(fx, { intensite: .25, actif: () => true }); } catch (e) {}
try { if (fx && fx.iakwfx && window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) fx.iakwfx({ jeu: 'pirates-des-mascareignes' }).maitre({ auto: true, journal: false }); } catch (e) { /* jamais bloquant */ }

/* ───────────── monde et rendu ───────────── */
const M = KW_MONDE.creer({ perf: PF, cotes: KW_COTES });
const canvas = $('#c');
let qualite = lsGet('kw:pirates:qualite', 'auto');
const QV = { haute: 2, moyenne: 1, basse: 0 };
const R = creerRendu({ canvas, M, perf: PF, qualite: QV[qualite] == null ? (Math.min(innerWidth, innerHeight) < 500 ? 1 : 2) : QV[qualite] });
const THREE = R.THREE;
let SC = 1;
function tailleCanvas() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2) * SC * (R.qualite === 0 ? 0.8 : R.qualite === 1 ? 0.9 : 1);
  R.renderer.setPixelRatio(d); R.taille(w, h);
}
let resDyn = null;
try { resDyn = PF && PF.resolution ? PF.resolution({ min: .55, max: 1, cibleMs: 28, appliquer: e => { const n = Math.round(e * 20) / 20; if (Math.abs(n - SC) > .04) { SC = n; tailleCanvas(); } } }) : null; } catch (e) {}

/* échelles : positions et mouillages */
const E = D.ECHELLES.map(e => Object.assign({}, e, { p: M.xz(e.c[0], e.c[1]) }));
const EBY = {}; E.forEach(e => EBY[e.id] = e);
const LI = D.LIEUX.map((l, i) => Object.assign({}, l, { i: i, p: M.xz(l.c[0], l.c[1]) }));
const mouillageCache = {};
function mouillage(p, cle) {
  if (cle && mouillageCache[cle]) return mouillageCache[cle];
  let out = null;
  for (let r = 0.3; r < 30 && !out; r += 0.5) for (let a = 0; a < 360; a += 20) {
    const x = p[0] + Math.cos(a * Math.PI / 180) * r, z = p[1] + Math.sin(a * Math.PI / 180) * r;
    if (M.alt(x, z) < -3.5 && M.alt(x + 0.3, z) < -2.5 && M.alt(x - 0.3, z) < -2.5 && M.alt(x, z + 0.3) < -2.5 && M.alt(x, z - 0.3) < -2.5) { out = [x, z]; break; }
  }
  out = out || p.slice(); if (cle) mouillageCache[cle] = out; return out;
}
const solide = (x, z) => M.alt(x, z) > -0.7;

/* ───────────── état ───────────── */
const S = {
  jeu: false, pause: true, n: 1, libre: false, spec: null, t: 0, heure: 9, boost: false, hist: { bonnes: 0, questions: 0, touches: 0 }, fini: false,
  ship: { x: 0, z: 0, cap: 0, v: 0, thr: 0.45, capVoulu: 0, ancre: false, toucheT: 0 }, input: { actif: false, cap: 0, thr: 0, ox: 0, oy: 0 }, pilote: null,
  peches: 0, vent: 16, squall: 0, nextSquall: 60, vus: lsGet('kw:pirates:vus', []), visites: lsGet('kw:pirates:visites', {}), lieuxVus: lsGet('kw:pirates:lieux', {}), prises: lsGet('kw:pirates:prises', {})
};

/* ───────────── bateaux ───────────── */
function texDrapeau() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#0b0b10'; x.fillRect(0, 0, 96, 64); x.fillStyle = '#f4f1e6'; x.beginPath(); x.arc(48, 26, 14, 0, 7); x.fill(); x.fillRect(40, 34, 16, 9);
  x.fillStyle = '#0b0b10'; x.beginPath(); x.arc(43, 25, 3.6, 0, 7); x.arc(53, 25, 3.6, 0, 7); x.fill(); x.fillRect(46.5, 31, 3, 4);
  x.strokeStyle = '#f4f1e6'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(24, 46); x.lineTo(72, 58); x.moveTo(72, 46); x.lineTo(24, 58); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX_DRAPEAU = texDrapeau();
function faireBateau(o) {
  const g = new THREE.Group(), L = 1;
  const sh = new THREE.Shape(); sh.moveTo(0, 0.5); sh.quadraticCurveTo(0.2, 0.28, 0.18, -0.1); sh.lineTo(0.17, -0.38); sh.quadraticCurveTo(0.12, -0.5, 0, -0.5); sh.quadraticCurveTo(-0.12, -0.5, -0.17, -0.38); sh.lineTo(-0.18, -0.1); sh.quadraticCurveTo(-0.2, 0.28, 0, 0.5);
  const hullG = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); hullG.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullG, new THREE.MeshLambertMaterial({ color: o.coque || 0x5a3a22 })); hull.position.y = 0.0; g.add(hull);
  const dk = new THREE.Shape(); dk.moveTo(0, 0.4); dk.quadraticCurveTo(0.14, 0.22, 0.13, -0.1); dk.lineTo(0.12, -0.36); dk.lineTo(-0.12, -0.36); dk.lineTo(-0.13, -0.1); dk.quadraticCurveTo(-0.14, 0.22, 0, 0.4);
  const dkG = new THREE.ShapeGeometry(dk); dkG.rotateX(-Math.PI / 2); const deck = new THREE.Mesh(dkG, new THREE.MeshLambertMaterial({ color: 0xc89a62 })); deck.position.y = 0.112; g.add(deck);
  const mat = new THREE.MeshLambertMaterial({ color: o.voile || 0xf3ead2, side: THREE.DoubleSide });
  [[0.2, 0.34, 0.5], [-0.04, 0.4, 0.58], [-0.28, 0.28, 0.4]].forEach(m => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, m[2] + 0.1, 6), new THREE.MeshLambertMaterial({ color: 0x3d2817 })); mast.position.set(0, (m[2] + 0.1) / 2 + 0.1, m[0]); g.add(mast);
    const sg = new THREE.BoxGeometry(m[1], m[2] * 0.7, 0.085, 8, 1, 1); const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, pa.getZ(i) + Math.cos(pa.getX(i) / m[1] * Math.PI) * 0.03);
    sg.computeVertexNormals(); const sail = new THREE.Mesh(sg, mat); sail.position.set(0, m[2] * 0.52 + 0.1, m[0] - 0.01); sail.rotation.y = 0.06; g.add(sail);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(m[1] + 0.04, 0.012, 0.012), new THREE.MeshLambertMaterial({ color: 0x3d2817 })); bar.position.set(0, m[2] * 0.87 + 0.1, m[0] - 0.01); g.add(bar);
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ map: o.blanc ? null : TEX_DRAPEAU, color: o.blanc ? 0xffffff : 0xffffff, side: THREE.DoubleSide })); fl.position.set(0.09, 0.72, -0.04); fl.rotation.y = Math.PI / 2; g.add(fl);
  const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.26, 5), new THREE.MeshLambertMaterial({ color: 0x3d2817 })); prow.rotation.x = Math.PI / 2 - 0.35; prow.position.set(0, 0.17, 0.57); g.add(prow);
  g.userData.flag = fl; g.userData.L = L; return g;
}
const joueur = faireBateau({}), rival = faireBateau({ coque: 0x222018, voile: 0x8a2a2a }); rival.visible = false;
R.scene.add(joueur); R.scene.add(rival);
R.scene.add(new THREE.AmbientLight(0xffffff, 0.0));
const lumiere = new THREE.DirectionalLight(0xffffff, 2.2); lumiere.position.set(2, 3, 1); R.scene.add(lumiere); const amb = new THREE.HemisphereLight(0xcfe8ff, 0x445566, 1.1); R.scene.add(amb);

/* bancs de poissons */
const fishShape = new THREE.Shape(); [[0, 0.5], [0.16, 0.2], [0.18, -0.1], [0.07, -0.28], [0.22, -0.5], [0, -0.42], [-0.22, -0.5], [-0.07, -0.28], [-0.18, -0.1], [-0.16, 0.2]].forEach((p, i) => i ? fishShape.lineTo(p[0], p[1]) : fishShape.moveTo(p[0], p[1]));
const fishGeo = new THREE.ShapeGeometry(fishShape); fishGeo.rotateX(-Math.PI / 2);
const fishMat = new THREE.MeshBasicMaterial({ color: 0xcfe9f5, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide });
const NFISH = 24, MAXSHOALS = 6; const fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, NFISH * MAXSHOALS); fishMesh.frustumCulled = false; fishMesh.count = 0; fishMesh.renderOrder = 3; R.scene.add(fishMesh);
const dummy = new THREE.Object3D();
function bancs(dt) {
  const sp = S.spec; let idx = 0; const view = R.vue.largeur, fl = Math.max(0.06, view * 0.016);
  if (!sp || !sp.shoals) { fishMesh.count = 0; return; }
  sp.shoals.forEach((b, bi) => {
    if (b.pris) return;
    const d = Math.hypot(S.ship.x - b.x, S.ship.z - b.z), fuite = clamp(1.6 - d / 1.1, 0, 1) * (S.ship.v > 0.45 ? 1 : 0.3);
    if (P && P.mode() === 'probleme' && fuite > 0.4) { b.x += Math.cos(b.dir) * 0.05 * dt; b.z += Math.sin(b.dir) * 0.05 * dt; if (solide(b.x, b.z) || M.alt(b.x, b.z) > -2) b.dir += Math.PI; }
    for (let i = 0; i < NFISH; i++) {
      const f = b.f[i], a = f.a0 + R.temps * f.w, rad = b.r * (0.55 + 0.35 * Math.sin(R.temps * 0.7 + f.ph)) * (1 + fuite * 0.9);
      const x = b.x + Math.cos(a) * rad, z = b.z + Math.sin(a) * rad, sg = f.w < 0 ? -1 : 1, hx = -Math.sin(a) * sg, hz = Math.cos(a) * sg;
      dummy.position.set(x, 0.0012, z); dummy.rotation.set(0, -Math.atan2(hx, -hz), 0);
      const s = fl * b.taille * (0.8 + 0.4 * f.s); dummy.scale.set(s * 0.6, s, s); dummy.updateMatrix(); fishMesh.setMatrixAt(idx++, dummy.matrix);
    }
    if (R.temps - (b.bul || 0) > 0.045) { b.bul = R.temps; const a = Math.random() * TAU; R.emet(b.x + Math.cos(a) * b.r * 1.0, 0.0008, b.z + Math.sin(a) * b.r * 1.0, 0, 0, 0, 1.2, view * 0.016, 0xffffff, 0, 0.65); }
  });
  fishMesh.count = idx; fishMesh.instanceMatrix.needsUpdate = true;
}

/* balises (trésor, lieux, port visé) : une colonne de petites lumières */
function balise(x, z, couleur, dt) {
  const view = R.vue.largeur; if (Math.random() < 0.6) R.emet(x + (Math.random() - 0.5) * view * 0.01, 0.002, z + (Math.random() - 0.5) * view * 0.01, 0, 0.35 + Math.random() * 0.3, 0, 1.4, view * 0.03, couleur, 0, 0.85);
  const a = Math.random() * TAU, r = view * 0.03; if (Math.random() < 0.4) R.emet(x + Math.cos(a) * r, 0.0007, z + Math.sin(a) * r, 0, 0, 0, 1.0, view * 0.012, 0xffffff, 0, 0.55);
}

/* ───────────── missions ───────────── */
const POOLS = {
  1: ['saint-denis', 'le-port', 'saint-paul', 'saint-gilles', 'saint-pierre', 'port-louis', 'grand-baie', 'mahebourg', 'port-mathurin'],
  2: ['toamasina', 'sainte-marie', 'antsiranana', 'nosy-be', 'mahajanga', 'fort-dauphin', 'toliara'],
  3: ['mamoudzou', 'dzaoudzi', 'moroni', 'mutsamudu', 'fomboni', 'nosy-be', 'mahajanga'],
  4: ['victoria', 'praslin'],
  5: ['saint-pierre', 'port-louis', 'port-mathurin', 'saint-denis']
};
const GRAND = [{ nom: 'Tromelin', l: 5 }, { nom: 'Cargados Carajos', l: 13 }, { nom: 'Saya de Malha', l: 12 }, { nom: 'Europa', l: 14 }, { nom: 'Juan de Nova', l: 15 }, { nom: 'Aldabra', l: 8 }];
const SAISONS = ['Les Mascareignes', 'Madagascar', 'Mayotte et les Comores', 'Les Seychelles', 'Le grand large'];
function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function placerMer(rng, c, rmin, rmax, lo, hi, essais) {
  for (let i = 0; i < (essais || 160); i++) {
    const a = rng() * TAU, r = rmin + (rmax - rmin) * Math.sqrt(rng()), x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r, h = M.alt(x, z);
    if (h < hi && h > lo) return [x, z];
  }
  return null;
}
const PROT = { baleine: 1, dauphin: 1, tortue: 1, raie: 1 };
function especesPour(classe, prot) { return D.POISSONS.filter(p => prot ? PROT[p.id] : (!PROT[p.id] && p.prof === (classe === 'lagon' ? 'recif' : classe))); }
function tirerPoisson(rng, classe, prot) { const l = especesPour(classe, prot); return l[Math.floor(rng() * l.length)]; }
function faireBanc(rng, c, rmin, rmax, classe, diff, prot) {
  const cond = { large: [-4000, -60], recif: [-30, -3.5], cote: [-20, -3.5], lagon: [-6, -2.2] }[classe];
  let p = placerMer(rng, c, rmin, rmax, cond[0], cond[1], 220);
  if (!p) { classe = 'cote'; p = placerMer(rng, c, 1.5, rmax + 6, -22, -3.5, 260); }
  if (!p) p = [c[0] + 1.5, c[1] + 1.5];
  const e = tirerPoisson(rng, classe, prot) || D.POISSONS[0], f = [];
  for (let i = 0; i < NFISH; i++) f.push({ a0: rng() * TAU, w: (0.5 + rng() * 0.7) * (rng() < 0.5 ? -1 : 1), ph: rng() * TAU, s: rng() });
  return { x: p[0], z: p[1], r: 0.42 + rng() * 0.12, esp: e, f: f, prot: !!prot, pris: false, gauge: 0, dir: rng() * TAU, taille: classe === 'large' ? 1.3 : classe === 'lagon' ? 1.5 : 1 };
}
function specNiveau(n) {
  const sa = Math.ceil(n / 30), k = (n - 1) % 30 + 1, diff = (n - 1) / 149, rng = mulberry(n * 7919 + 101);
  const pool = POOLS[sa].map(id => EBY[id]);
  const types = ['livrer', 'pecher', 'explorer', 'tresor', 'rival', 'livrer'];
  const type = k === 30 ? 'boss' : (k <= 2 ? ['livrer', 'pecher'][k - 1] : types[(k + sa) % 6]);
  let dep;
  if (sa === 5) { const g = GRAND[(k + n) % GRAND.length]; const L = LI[g.l]; dep = { nom: g.nom, p: mouillage([L.p[0] + 4, L.p[1] + 3], 'g' + g.l), grand: g, lieu: L }; }
  else { const e = pool[(k * 3 + sa) % pool.length]; dep = { nom: e.nom, p: mouillage(e.p, e.id), e: e }; }
  const sp = { n: n, saison: sa, k: k, type: type, diff: diff, dep: dep, seed: n * 7919 + 101, questions: 1 + (diff > 0.4 ? 1 : 0) + (type === 'boss' ? 1 : 0), rng: rng };
  const pecheN = Math.min(5, 2 + Math.floor(k / 10));
  const aut = pool.filter(e => e !== dep.e).map(e => ({ e: e, d: dist(e.p, dep.p) })).sort((a, b) => a.d - b.d);
  if (type === 'livrer' || type === 'boss') {
    if (sa === 5) { const a = rng() * TAU, r = 14 + diff * 20 + (type === 'boss' ? 20 : 0), p = placerMer(rng, dep.p, r * 0.8, r * 1.2, -4000, -8) || [dep.p[0] + r, dep.p[1]]; sp.cible = { nom: 'Balise de ' + dep.nom.split(' ')[0], p: p, balise: true }; }
    else {
      let c; if (type === 'boss') { const far = aut.slice().sort((a, b) => b.d - a.d); c = (sa === 1 && dep.e && dep.e.ile === 'La Réunion') ? EBY['port-louis'] : far[0].e; } else c = aut[Math.min(aut.length - 1, Math.floor(rng() * (2 + Math.floor(k / 8))))].e;
      sp.cible = { nom: c.nom, p: mouillage(c.p, c.id), e: c };
    }
    sp.titre = type === 'boss' ? 'Grande traversée' : 'Livraison à ' + sp.cible.nom;
    sp.consigne = type === 'boss' ? 'Traverse jusqu\'à ' + sp.cible.nom + '. Active la voile pleine au large.' : 'Mène ta cargaison à ' + sp.cible.nom + '.';
  } else if (type === 'pecher') {
    sp.objectif = pecheN; sp.shoals = []; const cl = ['cote', 'recif', 'lagon', 'large'];
    for (let i = 0; i < pecheN; i++) sp.shoals.push(faireBanc(rng, dep.p, 1.2 + i * 0.8, 3 + diff * 9 + i * 1.5, cl[(i + sa + k) % 4], diff, false));
    sp.shoals.push(faireBanc(rng, dep.p, 2, 7 + diff * 8, ['lagon', 'large'][k % 2], diff, true));
    sp.titre = 'Pêche durable'; sp.consigne = 'Pêche ' + pecheN + ' bancs : ralentis sur le rond d\'écume. Les grands animaux, on les observe sans les toucher.';
  } else if (type === 'tresor') {
    const p = placerMer(rng, dep.p, 2 + diff * 3, 5 + diff * 12, -9, -2.2, 260) || [dep.p[0] + 3, dep.p[1] + 2];
    sp.tresor = { x: p[0], z: p[1], pris: false }; sp.titre = 'Le trésor de la Buse'; sp.consigne = 'Suis la lumière dorée. Va jusqu\'au coffre englouti.';
  } else if (type === 'rival') {
    sp.rival = { n: 3 + (diff > 0.5 ? 1 : 0), coups: 0, v: 0.6 + 0.3 * diff, wp: [], rendu: false, ang: 0 };
    sp.titre = 'Le forban joueur'; sp.consigne = 'Rattrape le navire rival et touche-le avec ' + sp.rival.n + ' boulets (sans le couler).';
  } else if (type === 'explorer') {
    const arr = LI.map(l => ({ l: l, d: dist(l.p, dep.p) })).sort((a, b) => a.d - b.d);
    const N = 2 + Math.floor(diff * 2); sp.lieux = arr.slice(0, N).map(o => ({ l: o.l, p: mouillage(o.l.p, 'l' + o.l.i), vu: false }));
    sp.titre = 'Cartographe'; sp.consigne = 'Découvre ' + N + ' lieux : Suis les lumières bleues.';
  }
  return sp;
}

/* ───────────── démarrer ───────────── */
function chargerSynchro(x, z) { let n = 100; while (n-- > 0 && R.chargerAutour(x, z, 8) > 0); }
function ecranCharge(txt) { montrer('<div class="card" id="load" data-kw-menu><h2>' + esc(txt || 'Cap sur l\'aventure…') + '</h2><p class="sub">Les vagues se lèvent.</p></div>'); }
function demarrer(n, libre) {
  S.titreMode = false; S.libre = !!libre; S.n = n || 1; S.fini = false; ecranCharge();
  setTimeout(() => {
    S.spec = libre ? { n: 0, saison: 1, k: 0, type: 'libre', titre: 'Mer libre', consigne: 'Navigue où tu veux : touche la carte pour voir les escales.', dep: { nom: 'Saint-Pierre', p: mouillage(EBY['saint-pierre'].p, 'saint-pierre'), e: EBY['saint-pierre'] }, questions: 0, diff: 0.3, rng: mulberry(7) } : specNiveau(S.n);
    const sp = S.spec, s = S.ship; s.x = sp.dep.p[0]; s.z = sp.dep.p[1]; s.cap = s.capVoulu = -0.6; s.v = 0; s.thr = 0.45; s.ancre = false; S.boost = false; S.pilote = null;
    chargerSynchro(s.x, s.z); S.t = 0; S.heure = libre ? 9.5 : 7 + (S.n * 1.9) % 9; S.hist = { bonnes: 0, questions: 0, touches: 0 }; S.peches = 0; S.squall = 0; S.nextSquall = 50 + (sp.rng ? sp.rng() * 40 : 0); S.pause = false; S.jeu = true; SONS.precharger(); SONS.ambiance(true);
    if (sp.rival) { rival.visible = true; sp.rival.x = s.x + 3.2; sp.rival.z = s.z - 2.5; sp.rival.cap = 0.5; sp.rival.wp = []; } else rival.visible = false;
    if (sp.type === 'tresor' || sp.type === 'rival' || sp.type === 'pecher' || sp.type === 'explorer' || sp.cible) { /* ok */ }
    masquer(); meca.debut(); majHud(); majObjectif(); msg(sp.consigne, 6000); ev('bonne'); sillageJ && sillageJ.maj(s.x, s.z, 0, s.cap, 0.01, 0.01, true);
  }, 60);
}

/* ───────────── interface ───────────── */
function majHud() { const c = $('#lt'); if (c) c.textContent = letchis(); }
function msg(t, ms) { const b = $('#banner'); b.textContent = t || ''; b.classList.toggle('on', !!t); clearTimeout(msg.h); if (t && ms) msg.h = setTimeout(() => b.classList.remove('on'), ms); }
function majObjectif() {
  const sp = S.spec; if (!sp) return; let t = sp.titre;
  if (sp.type === 'pecher') t += ' · ' + S.peches + '/' + sp.objectif; else if (sp.type === 'explorer') t += ' · ' + sp.lieux.filter(l => l.vu).length + '/' + sp.lieux.length; else if (sp.type === 'rival' && sp.rival) t += ' · ' + sp.rival.coups + '/' + sp.rival.n;
  $('#obj b').textContent = sp.n ? 'Niveau ' + sp.n + ' · ' + SAISONS[sp.saison - 1] : 'Mer libre'; $('#obj small').textContent = t;
}
function hud(on) { ['#top', '#bot', '#meca'].forEach(q => { $(q).style.visibility = on ? 'visible' : 'hidden'; }); if (!on) $('#cible').style.display = 'none'; }
function montrer(h) { const s = $('#screen'); $('#banner').classList.remove('on'); s.innerHTML = h; s.classList.add('on'); hud(!S.titreMode || !!S.jeu); try { window.KwFX_DRAPEAU && KwFX_DRAPEAU.placer(); } catch (e) {} return s; }
function masquer() { const s = $('#screen'); s.classList.remove('on'); s.innerHTML = ''; hud(true); }
function drap() { return window.KwFX_DRAPEAU ? KwFX_DRAPEAU.svg(56) : ''; }

function titre() { SONS.ambiance(false);
  S.jeu = false; S.pause = true; rival.visible = false; S.spec = null; S.titreMode = true;
  const n = P ? P.dernier() : 1, tr = P ? P.album.nombre() : 0;
  chargerSynchro(EBY['saint-gilles'].p[0], EBY['saint-gilles'].p[1]);
  montrer('<div id="title" data-kw-menu><h1>Pirates des Mascareignes</h1><p class="sub">Glisse pour barrer. Pêche, explore, trouve le trésor.</p>'
    + '<button class="big" id="bJ">Jouer · niveau ' + n + '</button>'
    + '<div class="row"><button class="alt" id="bN">Niveaux</button><button class="alt" id="bL">Mer libre</button></div>'
    + '<div class="row"><button class="alt" id="bC">Carnet ' + tr + '</button><button class="alt" id="bR">Réglages</button></div><p class="small">kwelafeproduction.com</p></div>');
  $('#bJ').onclick = () => { S.titreMode = false; demarrer(n); }; $('#bL').onclick = () => { S.titreMode = false; demarrer(0, true); }; $('#bN').onclick = niveaux; $('#bC').onclick = carnet; $('#bR').onclick = reglages;
}
function niveaux() {
  montrer('<div id="menu" data-kw-menu><h2>Les 150 niveaux</h2><div class="sub">5 régions de 30 niveaux. Une étoile ouvre le suivant.</div><div class="kwp-grid" id="grille"></div><button class="alt" id="bT">Retour</button></div>');
  if (P) P.grille($('#grille'), { onChoix: n => { S.titreMode = false; demarrer(n); } }); $('#bT').onclick = titre;
}
function carnet() {
  const pr = D.POISSONS.map(p => ({ p: p, v: !!S.prises[p.id] })), li = LI.map(l => ({ l: l, v: !!S.lieuxVus[l.i] })), po = E.map(e => ({ e: e, v: !!S.visites[e.id] }));
  montrer('<div id="menu" data-kw-menu><h2>Carnet de bord</h2><div class="sub">Touche une ligne pour lire.</div><div class="liste" id="liste">'
    + '<h3>Prises et rencontres (' + pr.filter(x => x.v).length + '/' + pr.length + ')</h3>' + pr.map(x => '<button class="it ' + (x.v ? '' : 'off') + '" data-t="p:' + x.p.id + '">' + (x.v ? esc(x.p.nom) : '?') + '</button>').join('')
    + '<h3>Lieux (' + li.filter(x => x.v).length + '/' + li.length + ')</h3>' + li.map(x => '<button class="it ' + (x.v ? '' : 'off') + '" data-t="l:' + x.l.i + '">' + (x.v ? esc(x.l.nom) : '?') + '</button>').join('')
    + '<h3>Escales (' + po.filter(x => x.v).length + '/' + po.length + ')</h3>' + po.map(x => '<button class="it ' + (x.v ? '' : 'off') + '" data-t="e:' + x.e.id + '">' + (x.v ? esc(x.e.nom) : '?') + '</button>').join('')
    + '</div><div id="fi" class="fiche"></div><button class="alt" id="bT">Retour</button></div>');
  $('#liste').onclick = e => {
    const b = e.target.closest('button[data-t]'); if (!b) return; const [t, id] = b.dataset.t.split(':'); let h = '';
    if (b.classList.contains('off')) h = 'À découvrir en navigant.'; else if (t === 'p') { const p = D.POISSONS.find(x => x.id === id); h = '<b>' + esc(p.nom) + '</b> · en créole : ' + esc(p.cr) + '<br>' + esc(p.fait); } else if (t === 'l') { const l = LI[+id]; h = '<b>' + esc(l.nom) + '</b><br>' + esc(l.fait); } else { const x = EBY[id]; h = '<b>' + esc(x.nom) + '</b> · ' + esc(x.ile) + '<br>' + esc(x.fait); }
    $('#fi').innerHTML = h;
  };
  $('#bT').onclick = S.jeu ? pauseMenu : titre;
}
function reglages() {
  const m = P ? P.mode() : 'trankil';
  montrer('<div id="menu" data-kw-menu><h2>Réglages</h2><div class="sub">Mode de jeu</div><div class="row seg" id="mm"><button data-m="trankil" class="' + (m === 'trankil' ? 'on' : '') + '">Mi vé zoué trankil</button><button data-m="probleme" class="' + (m === 'probleme' ? 'on' : '') + '">Mi rode problèm</button></div>'
    + '<div class="sub">Son</div><div class="row seg" id="ss"><button data-s="1" class="' + (son ? 'on' : '') + '">Avec son</button><button data-s="0" class="' + (son ? '' : 'on') + '">Sans son</button></div>'
    + '<div class="sub">Qualité de l\'eau</div><div class="row seg" id="qq"><button data-q="auto" class="' + (qualite === 'auto' ? 'on' : '') + '">Auto</button><button data-q="haute" class="' + (qualite === 'haute' ? 'on' : '') + '">Haute</button><button data-q="moyenne" class="' + (qualite === 'moyenne' ? 'on' : '') + '">Moyenne</button><button data-q="basse" class="' + (qualite === 'basse' ? 'on' : '') + '">Basse</button></div>'
    + '<button class="alt" id="bT">Retour</button></div>');
  $('#mm').onclick = e => { const b = e.target.closest('button[data-m]'); if (!b) return; P && P.regler(b.dataset.m); reglages(); };
  $('#ss').onclick = e => { const b = e.target.closest('button[data-s]'); if (!b) return; son = b.dataset.s === '1'; lsSet('kw:pirates:son', son); reglages(); };
  $('#qq').onclick = e => { const b = e.target.closest('button[data-q]'); if (!b) return; qualite = b.dataset.q; lsSet('kw:pirates:qualite', qualite); R.qualiteRegler(QV[qualite] == null ? (Math.min(innerWidth, innerHeight) < 500 ? 1 : 2) : QV[qualite]); tailleCanvas(); reglages(); };
  $('#bT').onclick = S.jeu ? pauseMenu : titre;
}
function pauseMenu() {
  if (!S.jeu || S.fini) { titre(); return; } S.pause = true;
  montrer('<div id="menu" data-kw-menu><h2>Pause</h2><button class="big" id="bC">Continuer</button><div class="row"><button class="alt" id="bR">Recommencer</button><button class="alt" id="bN">Niveaux</button></div><div class="row"><button class="alt" id="bK">Carnet</button><button class="alt" id="bD">Défis</button><button class="alt" id="bG">Réglages</button></div><button class="alt" id="bT">Écran titre</button></div>');
  $('#bC').onclick = () => { S.pause = false; masquer(); }; $('#bR').onclick = () => demarrer(S.libre ? 0 : S.n, S.libre); $('#bN').onclick = niveaux; $('#bK').onclick = carnet; $('#bD').onclick = () => quetes.ecran(pauseMenu); $('#bG').onclick = reglages; $('#bT').onclick = titre;
}
$('#bMenu').addEventListener('click', pauseMenu);
$('#bCarte').addEventListener('click', () => { if (S.jeu && !S.fini) grandeCarte(); });

/* ───────────── questions ───────────── */
function tirerQuestion(rng, theme) {
  const Q = D.QUESTIONS, vus = S.vus; let cand = [];
  for (let i = 0; i < Q.length; i++) if (vus.indexOf(i) < 0 && (!theme || Q[i][0] === theme)) cand.push(i);
  if (!cand.length) { S.vus = []; vus.length = 0; cand = Q.map((_, i) => i).filter(i => !theme || Q[i][0] === theme); }
  const i = cand[Math.floor(rng() * cand.length)]; S.vus.push(i); lsSet('kw:pirates:vus', S.vus.slice(-180)); return i;
}
function poserQuestions(n, titreTxt, intro, fin) {
  S.pause = true; const rng = mulberry(Date.now() & 0xffff);
  const suite = i => {
    if (i >= n) { fin(); return; }
    const qi = tirerQuestion(rng, null), q = D.QUESTIONS[qi], ord = [0, 1, 2, 3].sort(() => rng() - .5);
    S.hist.questions++;
    montrer('<div id="quiz" data-kw-menu><h2>' + esc(titreTxt) + '</h2>' + (i === 0 && intro ? '<p class="sub">' + esc(intro) + '</p>' : '') + '<p class="theme">' + esc(D.THEMES[q[0]]) + '</p><p class="q">' + esc(q[1]) + '</p>'
      + '<div class="opts" id="opts">' + ord.map(o => '<button class="opt" data-o="' + o + '">' + esc(q[2][o]) + '</button>').join('') + '</div><div id="fb"></div></div>');
    let fait = false;
    $$('.opt').forEach(b => b.onclick = () => {
      if (fait) return; fait = true; const ok = +b.dataset.o === q[3];
      $$('.opt').forEach(x => { if (+x.dataset.o === q[3]) x.classList.add('good'); }); if (!ok) b.classList.add('bad');
      if (ok) { S.hist.bonnes++; quetes.compte('bonne'); addLetchis(1); ev('bonne'); snd('bonne', .5); celeb('Bravo !', innerWidth / 2, innerHeight / 2); }
      $('#fb').innerHTML = '<div class="fb"><b>' + (ok ? 'Bravo ! +1 letchi' : 'Presque, voici la réponse') + '</b>' + esc(q[4]) + '</div><button class="big" id="bOk">Continuer</button>';
      $('#bOk').onclick = () => suite(i + 1);
    });
  };
  suite(0);
}

/* ───────────── fin de niveau ───────────── */
function reussir() {
  if (S.fini) return; S.fini = true; quetes.compte('niveau'); snd('fanfare', .7); S.pause = true; const sp = S.spec;
  const et = S.hist.questions ? (S.hist.bonnes >= S.hist.questions ? 3 : S.hist.bonnes * 2 >= S.hist.questions ? 2 : 1) : (S.hist.touches === 0 ? 3 : 2);
  let l = 0; if (P && sp.n) { const t = P.terminer(sp.n, { pct: 100, etoiles: et }); l = t.letchis || 0; } else l = 1 + et; if (!(P && sp.n)) addLetchis(l);
  const or = meca.mission(et); celeb('Mission réussie ! +' + or + ' pièces', innerWidth / 2, innerHeight / 2); ev('bonne'); snd('bonne', .6);
  const suivant = Math.min(150, S.n + 1);
  montrer('<div id="bilan" data-kw-menu><h2>' + (sp.n ? 'Niveau ' + sp.n + ' réussi' : 'Bien navigué') + '</h2><div class="stars">' + '★'.repeat(et) + '<span>' + '★'.repeat(3 - et) + '</span></div><p class="sub">' + (S.hist.questions ? S.hist.bonnes + ' bonne(s) réponse(s) sur ' + S.hist.questions + '. ' : '') + '+' + l + ' letchi' + (l > 1 ? 's' : '') + '</p>'
    + (sp.n ? '<button class="big" id="bS">Niveau ' + suivant + '</button>' : '<button class="big" id="bS">Continuer à naviguer</button>') + '<div class="row"><button class="alt" id="bR">Rejouer</button><button class="alt" id="bN">Niveaux</button></div></div>');
  $('#bS').onclick = () => { if (sp.n) demarrer(suivant); else { S.fini = false; S.pause = false; masquer(); } }; $('#bR').onclick = () => demarrer(S.libre ? 0 : S.n, S.libre); $('#bN').onclick = niveaux;
}
function album(id) { try { P && P.album.ajouter(id); } catch (e) {} }
function arriveePort(c) {
  const e = c.e; S.pause = true;
  if (e) { S.visites[e.id] = 1; lsSet('kw:pirates:visites', S.visites); album('e:' + e.id); quetes.compte('escale'); }
  const sp = S.spec, n = sp.questions || 1;
  const apres = () => { if (S.libre) { S.pause = false; masquer(); } else reussir(); };
  if (!e) { poserQuestions(n, 'Escale', 'Bien joué, tu es arrivé à la balise.', apres); return; }
  montrer('<div id="escale" data-kw-menu><h2>Escale à ' + esc(e.nom) + '</h2><p class="sub">' + esc(e.ile) + '</p><p class="fait">' + esc(e.fait) + '</p><button class="big" id="bQ">Le défi de l\'équipage</button><button class="alt" id="bMk">Marché et chantier</button></div>');
  ev('bonne'); $('#bQ').onclick = () => poserQuestions(n, 'Défi de l\'escale', '', apres); $('#bMk').onclick = () => meca.port(e, () => arriveePort(c));
}

/* ───────────── contrôle ───────────── */
function posToCap(dx, dy) { return Math.atan2(dx, -dy); }
let capteur = null;
const cible = $('#app');
cible.addEventListener('pointerdown', e => { try { if (fx && son && !e.target.closest('button,#screen,#top,#bot')) fx.joue(['goutte','bulle','vague','etincelle','pop'][(S.nt = (S.nt || 0) + 1) % 5], { x: e.clientX, y: e.clientY }); } catch (_) {}
  if (!S.jeu || S.pause || e.target.closest('button,#screen,#top,#bot,#fx a')) return; capteur = e.pointerId; S.input.actif = true; S.input.ox = e.clientX; S.input.oy = e.clientY; S.input.thr = 0; S.pilote = null; S.ship.ancre = false; majBoutons(); try { cible.setPointerCapture(e.pointerId); } catch (x) {}
});
cible.addEventListener('pointermove', e => {
  if (capteur !== e.pointerId || !S.input.actif) return; const dx = e.clientX - S.input.ox, dy = e.clientY - S.input.oy, len = Math.hypot(dx, dy);
  if (len > 8) { S.input.cap = posToCap(dx, dy); S.input.thr = clamp(len / 90, 0.15, 1); }
});
const fin = e => { if (capteur !== e.pointerId) return; capteur = null; S.input.actif = false; S.ship.thr = Math.max(0.3, S.input.thr * 0.7); };
cible.addEventListener('pointerup', fin); cible.addEventListener('pointercancel', fin);
const keys = {}; addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
$('#bAncre').addEventListener('click', () => { S.ship.ancre = !S.ship.ancre; S.pilote = null; majBoutons(); ev('bonne'); snd('ancre', .55); });
$('#bVoile').addEventListener('click', () => { S.boost = !S.boost; majBoutons(); ev('bonne'); snd('voile', .6); });
$('#bAct').addEventListener('click', () => { tirer(); });
function majBoutons() { $('#bAncre').classList.toggle('on', S.ship.ancre); $('#bVoile').classList.toggle('on', S.boost); const sp = S.spec; $('#bAct').style.display = sp && sp.rival ? '' : 'none'; }

/* ───────────── canons ───────────── */
const boulets = [];
function tirer() { meca.bordee(); }
function majBoulets(dt) {
  const sp = S.spec, v = R.vue.largeur;
  for (let i = boulets.length - 1; i >= 0; i--) {
    const b = boulets[i]; b.t += dt; const k = clamp(b.t / b.T, 0, 1), x = b.x + (b.tx - b.x) * k, z = b.z + (b.tz - b.z) * k, h = Math.sin(k * Math.PI) * v * 0.05;
    R.emet(x, 0.004 + h, z, 0, 0, 0, 0.5, v * 0.018, 0x222222, 0, 0.9);
    if (k >= 1) {
      boulets.splice(i, 1); snd(b.hit ? 'recif' : 'plouf', b.hit ? .55 : .5);
      for (let j = 0; j < 18; j++) { const a = Math.random() * TAU, f = Math.random() * 0.5; R.emet(b.tx, 0.002, b.tz, Math.cos(a) * f, 0.4 + Math.random() * 0.7, Math.sin(a) * f, 0.9, v * 0.022, b.hit ? 0xffcf66 : 0xffffff, 1.4, 0.9); }
      if (b.hit && sp && sp.rival && !sp.rival.rendu) { sp.rival.coups++; quetes.compte('touche'); majObjectif(); ev('bonne'); celeb(sp.rival.coups >= sp.rival.n ? 'Touché !' : 'Dans le mille !', innerWidth / 2, innerHeight * 0.4); if (sp.rival.coups >= sp.rival.n) { sp.rival.rendu = true; msg('Le forban hisse le drapeau blanc !', 3000); setTimeout(() => poserQuestions(sp.questions || 1, 'Le forban parle', 'Il livre un indice contre un défi.', reussir), 1400); } }
      else if (!b.hit) msg('Trop loin, approche-toi.', 1500);
    }
  }
}

/* ───────────── carte ───────────── */
function dessineCarte(cv, cx, cz, demi, opts) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
  const gx = demi * 2 * (W / Math.max(W, H)), gz = demi * 2 * (H / Math.max(W, H)), sx = W / gx, sz = H / gz;
  const px = X => (X - (cx - gx / 2)) * sx, pz = Z => (Z - (cz - gz / 2)) * sz;
  x.fillStyle = '#0a3b6a'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#c9b57a'; x.strokeStyle = '#f2e7bd'; x.lineWidth = Math.max(1, W / 160);
  M.contours.forEach(c => {
    if (c.pts.length < 3) return; x.beginPath(); c.pts.forEach((p, i) => i ? x.lineTo(px(p[0]), pz(p[1])) : x.moveTo(px(p[0]), pz(p[1]))); x.closePath(); x.fill(); x.stroke();
  });
  if (opts && opts.ports) E.forEach(e => { x.fillStyle = S.visites[e.id] ? '#ffd24a' : '#ffffff'; x.beginPath(); x.arc(px(e.p[0]), pz(e.p[1]), Math.max(3, W / 90), 0, 7); x.fill(); x.strokeStyle = '#102030'; x.lineWidth = 1; x.stroke(); });
  const sp = S.spec; if (sp) {
    const marqueurs = []; if (sp.cible) marqueurs.push(sp.cible.p); if (sp.tresor && !sp.tresor.pris) marqueurs.push([sp.tresor.x, sp.tresor.z]); if (sp.shoals) sp.shoals.forEach(b => { if (!b.pris) marqueurs.push([b.x, b.z]); }); if (sp.lieux) sp.lieux.forEach(l => { if (!l.vu) marqueurs.push(l.p); }); if (sp.rival && !sp.rival.rendu) marqueurs.push([sp.rival.x, sp.rival.z]);
    x.fillStyle = '#ff5a4a'; marqueurs.forEach(p => { x.beginPath(); x.arc(px(p[0]), pz(p[1]), Math.max(3, W / 80), 0, 7); x.fill(); });
  }
  x.save(); x.translate(px(S.ship.x), pz(S.ship.z)); x.rotate(S.ship.cap); x.fillStyle = '#ffffff'; x.strokeStyle = '#000'; x.lineWidth = 1; const t = Math.max(5, W / 40); x.beginPath(); x.moveTo(0, -t); x.lineTo(t * 0.7, t); x.lineTo(-t * 0.7, t); x.closePath(); x.fill(); x.stroke(); x.restore();
  return { px: px, pz: pz, sx: sx, sz: sz, gx: gx, gz: gz, ox: cx - gx / 2, oz: cz - gz / 2 };
}
let miniT = 0; function miniCarte(dt) { miniT -= dt; if (miniT > 0) return; miniT = 0.2; dessineCarte($('#mini'), S.ship.x, S.ship.z, 35, {}); }
function grandeCarte() {
  S.pause = true;
  montrer('<div id="carte" data-kw-menu><h2>Carte des échelles</h2><p class="sub">Touche un port pour mettre le cap.</p><canvas id="cv" width="640" height="440"></canvas><div id="infoCarte" class="small"></div><div class="row"><button class="alt" id="bV">Voyager</button><button class="big" id="bOk">Reprendre</button></div></div>');
  const cv = $('#cv'), b = M.bornes, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, demi = Math.max(b.x1 - b.x0, (b.z1 - b.z0) * (640 / 440)) / 2;
  let sel = null; const dr = () => { const r = dessineCarte(cv, cx, cz, demi, { ports: true }); cv._r = r; if (sel) { const x = cv.getContext('2d'); x.strokeStyle = '#ff5a4a'; x.lineWidth = 3; x.beginPath(); x.arc(r.px(sel.p[0]), r.pz(sel.p[1]), 10, 0, 7); x.stroke(); } };
  dr();
  cv.onclick = e => {
    const rc = cv.getBoundingClientRect(), mx = (e.clientX - rc.left) * 640 / rc.width, my = (e.clientY - rc.top) * 440 / rc.height; let best = null, bd = 28;
    E.forEach(p => { const d = Math.hypot(cv._r.px(p.p[0]) - mx, cv._r.pz(p.p[1]) - my); if (d < bd) { bd = d; best = p; } });
    if (best) { sel = best; const d = dist(best.p, [S.ship.x, S.ship.z]); $('#infoCarte').textContent = best.nom + ' (' + best.ile + ') · ' + fmtKm(d) + (S.visites[best.id] ? ' · déjà visité' : ''); dr(); }
  };
  $('#bOk').onclick = () => { if (sel) { S.pilote = { x: mouillage(sel.p, sel.id)[0], z: mouillage(sel.p, sel.id)[1], nom: sel.nom }; S.ship.ancre = false; majBoutons(); } S.pause = false; masquer(); };
  $('#bV').onclick = () => {
    if (!sel) { $('#infoCarte').textContent = 'Choisis d\'abord un port.'; return; } if (!S.visites[sel.id]) { $('#infoCarte').textContent = 'Il faut y être déjà allé : navigue d\'abord jusque-là.'; return; }
    const m = mouillage(sel.p, sel.id); S.ship.x = m[0]; S.ship.z = m[1]; S.ship.v = 0; chargerSynchro(m[0], m[1]); S.pilote = null; S.pause = false; masquer(); msg('Tu arrives à ' + sel.nom + '.', 2500);
  };
}

/* ───────────── simulation ───────────── */
const sillageJ = R.sillage(0.05), sillageR = R.sillage(0.05);
const VMAX = 1.15;
function vitesseMax(cap) { const f = meca.vent(cap); return VMAX * f * (S.boost ? 2.4 : 1) * (S.squall > 0 ? 0.85 : 1); }
function pasBateau(dt) {
  const s = S.ship; let voulu = s.capVoulu, thr = s.thr;
  if (S.input.actif) { voulu = S.input.cap; thr = S.input.thr; s.thr = thr; }
  else if (S.pilote) { const dx = S.pilote.x - s.x, dz = S.pilote.z - s.z; voulu = Math.atan2(dx, -dz); thr = Math.hypot(dx, dz) < 1.5 ? 0.35 : 0.9; if (Math.hypot(dx, dz) < 0.35) { S.pilote = null; msg('Cap atteint.', 1500); } }
  else { const kx = (keys['arrowright'] || keys['d'] ? 1 : 0) - (keys['arrowleft'] || keys['q'] || keys['a'] ? 1 : 0), ky = (keys['arrowdown'] || keys['s'] ? 1 : 0) - (keys['arrowup'] || keys['z'] || keys['w'] ? 1 : 0); if (kx || ky) { voulu = posToCap(kx, ky); thr = 0.8; s.thr = thr; s.ancre = false; majBoutons(); } }
  if (s.ancre) thr = 0; s.capVoulu = voulu;
  const dc = angDiff(s.cap, voulu), tr = (1.3 + 1.2 * (1 - clamp(s.v / VMAX, 0, 1))) * dt; s.cap += clamp(dc, -tr, tr); const cible = thr * vitesseMax(s.cap);
  s.v += (cible - s.v) * Math.min(1, dt * (cible > s.v ? 0.9 : 1.8));
  const dx = Math.sin(s.cap) * s.v * dt, dz = -Math.cos(s.cap) * s.v * dt, nx = s.x + dx, nz = s.z + dz;
  if (!solide(nx, nz)) { s.x = nx; s.z = nz; if (M.alt(nx, nz) > -2.2) s.v *= 1 - 0.7 * dt; }
  else if (!solide(nx, s.z)) { s.x = nx; s.v *= 1 - 1.5 * dt; } else if (!solide(s.x, nz)) { s.z = nz; s.v *= 1 - 1.5 * dt; }
  else { s.v *= 0.2; s.toucheT -= dt; if (s.toucheT <= 0) { s.toucheT = 2.4; S.hist.touches++; meca.choc(); snd('recif', .6); msg('Attention aux récifs ! Prends plus de large.', 2200); S.boost = false; majBoutons(); const v = R.vue.largeur; for (let i = 0; i < 14; i++) R.emet(s.x, 0.003, s.z, (Math.random() - .5) * 0.4, 0.5, (Math.random() - .5) * 0.4, 0.8, v * 0.02, 0xffffff, 1.5, 0.9); } }
  if (S.boost && M.alt(s.x, s.z) > -25) { S.boost = false; majBoutons(); }
}
function pasRival(dt) {
  const sp = S.spec; if (!sp || !sp.rival) return; const r = sp.rival;
  if (r.rendu) { r.v = Math.max(0, r.v - dt * 0.4); } else {
    if (!r.wp.length || dist([r.x, r.z], r.wp[0]) < 0.6) { const p = placerMer(sp.rng, [r.x, r.z], 3, 9, -4000, -9, 80); r.wp = [p || [r.x + 3, r.z - 3]]; }
    const near = Math.hypot(S.ship.x - r.x, S.ship.z - r.z), cap = Math.atan2(r.wp[0][0] - r.x, -(r.wp[0][1] - r.z)); r.cap += clamp(angDiff(r.cap, cap), -dt, dt);
    r.vv = (r.vv || 0) + ((near < 6 ? 0.9 : 0.65) * (0.6 + 0.3 * sp.diff) * VMAX - (r.vv || 0)) * dt;
    const nx = r.x + Math.sin(r.cap) * r.vv * dt, nz = r.z - Math.cos(r.cap) * r.vv * dt; if (!solide(nx, nz) && M.alt(nx, nz) < -3) { r.x = nx; r.z = nz; } else { r.cap += 1.5 * dt; r.wp = []; }
  }
}
function pasMission(dt) {
  const sp = S.spec, s = S.ship; if (!sp || S.fini) return;
  { const now = performance.now(); if (s.v > 0.02 && now - (S.tj || 0) > (S.tg || 1700)) { S.tj = now; S.tg = 1100 + Math.random() * 1500; S.nj = (S.nj || 0) + 1; jalon(S.nj + 2); } }
  if (sp.cible) { const d = Math.hypot(s.x - sp.cible.p[0], s.z - sp.cible.p[1]); if (sp.d0 == null) { sp.d0 = d; sp.jn = 0 } else { const q = Math.floor(clamp(1 - d / sp.d0, 0, 1) * 6); if (q > sp.jn) { sp.jn = q; jalon(q) } } if (d < (sp.cible.balise ? 1.0 : 1.1)) { s.v *= 0.3; arriveePort(sp.cible); } else balise(sp.cible.p[0], sp.cible.p[1], 0xffe08a, dt); }
  if (sp.shoals) {
    let pres = null; sp.shoals.forEach(b => { if (b.pris) return; const d = Math.hypot(s.x - b.x, s.z - b.z); if (d < b.r * 1.05) pres = b; });
    sp.shoals.forEach(b => { if (!b.pris && b !== pres) b.gauge = Math.max(0, b.gauge - dt * 0.5); });
    if (pres) {
      const calme = s.v < 0.5; if (calme) pres.gauge += dt / (2.6 + 1.4 * sp.diff) * meca.filet(); else if (R.temps - (pres.avert || -9) > 4) { pres.avert = R.temps; msg('Ralentis pour ne pas effrayer les poissons.', 2200); }
      { const q = Math.floor(clamp(pres.gauge, 0, 1) * 4); if (q > (pres.qj || 0)) { pres.qj = q; jalon(q) } }
      $('#jauge').style.display = 'block'; $('#jauge i').style.width = Math.round(clamp(pres.gauge, 0, 1) * 100) + '%'; $('#jauge span').textContent = (pres.prot ? 'On observe : ' : 'Pêche : ') + pres.esp.nom;
      if (pres.gauge >= 1) {
        pres.pris = true; S.prises[pres.esp.id] = 1; lsSet('kw:pirates:prises', S.prises); album('p:' + pres.esp.id); quetes.compte('peche'); addLetchis(1); $('#jauge').style.display = 'none';
        if (!pres.prot) { S.peches++; majObjectif(); }
        const v = R.vue.largeur; for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, f = 0.2 + Math.random() * 0.6; R.emet(pres.x, 0.002, pres.z, Math.cos(a) * f, 0.6 + Math.random(), Math.sin(a) * f, 1.0, v * 0.02, pres.prot ? 0xffe9a8 : 0xcfeeff, 1.6, 0.9); }
        celeb(pres.esp.nom + ' !', innerWidth / 2, innerHeight * 0.4); ev('bonne'); snd('bonne', .5); msg((pres.prot ? 'On regarde sans toucher. ' : '') + pres.esp.nom + ' (' + pres.esp.cr + ') · ' + pres.esp.fait, 5600);
        if (S.peches >= sp.objectif && !sp.fini) { sp.fini = true; setTimeout(() => poserQuestions(sp.questions, 'Au retour du filet', 'Ton équipage te pose un défi.', reussir), 2400); }
      }
    } else $('#jauge').style.display = 'none';
  }
  if (sp.tresor && !sp.tresor.pris) {
    const t = sp.tresor, d = Math.hypot(s.x - t.x, s.z - t.z); balise(t.x, t.z, 0xffcc33, dt);
    if (d < 0.45 && s.v < 0.7) {
      t.pris = true; const v = R.vue.largeur; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, f = 0.2 + Math.random() * 0.7; R.emet(t.x, 0.004, t.z, Math.cos(a) * f, 0.8 + Math.random() * 1.2, Math.sin(a) * f, 1.4, v * 0.02, 0xffd24a, 1.2, 1); }
      celeb('Un coffre !', innerWidth / 2, innerHeight * 0.4); ev('bonne'); setTimeout(() => poserQuestions(sp.questions, 'Le coffre de la Buse', 'Pour l\'ouvrir, réponds à l\'énigme.', reussir), 1200);
    } else if (R.temps - (sp.chaud || -9) > 3.5) { sp.chaud = R.temps; msg(d < 1.2 ? 'Tu brûles !' : d < 4 ? 'Il fait chaud.' : 'Il fait froid, cherche la lumière dorée.', 1800); }
  }
  if (sp.lieux) sp.lieux.forEach(l => {
    if (l.vu) return; const d = Math.hypot(s.x - l.p[0], s.z - l.p[1]); balise(l.p[0], l.p[1], 0x66ccff, dt);
    if (d < 1.0) { l.vu = true; S.lieuxVus[l.l.i] = 1; lsSet('kw:pirates:lieux', S.lieuxVus); album('l:' + l.l.i); quetes.compte('lieu'); addLetchis(1); majObjectif(); celeb(l.l.nom, innerWidth / 2, innerHeight * 0.4); ev('bonne'); msg(l.l.nom + ' : ' + l.l.fait, 6000); if (sp.lieux.every(x => x.vu)) setTimeout(() => poserQuestions(sp.questions, 'Le journal de bord', 'Note ce que tu as appris.', reussir), 2600); }
  });
}
function meteoJour(dt) {
  S.t += dt; S.heure = (S.heure + dt / 90) % 24; S.vent = 14 + 5 * Math.sin(S.t * 0.02);
  if (P && P.mode() === 'probleme') { S.nextSquall -= dt; if (S.nextSquall <= 0 && S.squall <= 0) { S.squall = 22; S.nextSquall = 70 + Math.random() * 50; msg('Un grain approche ! Les vagues grossissent.', 3000); } }
  if (S.squall > 0) S.squall -= dt;
}
let ciT = 0;
function maj(dt) {
  if (S.pause || !S.jeu) return; meteoJour(dt); pasBateau(dt); pasRival(dt); pasMission(dt); majBoulets(dt); meca.maj(dt);
  const s = S.ship, rough = clamp(0.35 + (S.vent - 12) * 0.03 + (S.squall > 0 ? 0.55 * Math.min(1, S.squall / 4, (22 - S.squall + 1) / 3) : 0), 0.15, 1);
  R.maj(dt, { meteo: { rough: rough, wind: S.vent + (S.squall > 0 ? 18 : 0), rain: 0, cloud: S.squall > 0 ? 0.9 : 0.3 }, exag: 3.2 });
  ciT -= dt; if (ciT <= 0) { ciT = 0.5; R.ciel(S.heure, S.squall > 0 ? 0.9 : 0.25, S.squall > 0 ? 0.5 : 0); }
  R.chargerAutour(s.x, s.z, 1);
  miniCarte(dt);
}

/* ───────────── dessin ───────────── */
let camX = 0, camZ = 0, camW = 4.5;
function dessiner(dt) {
  const s = S.ship, sp = S.spec;
  if (S.titreMode || !S.jeu) {                                // écran titre : le bateau mouille au large de Saint-Gilles, la caméra tourne doucement
    const a = R.temps * 0.04, e = EBY['saint-gilles'], m = mouillage(e.p, e.id); s.x = m[0] + Math.sin(a) * 0.3; s.z = m[1] + Math.cos(a) * 0.3; s.cap = -a + 2.4; s.v = 0.2; R.maj(dt, { meteo: { rough: 0.4, wind: 16, rain: 0, cloud: 0.3 }, exag: 3.2 }); R.ciel(10.2, 0.2, 0); camW = 3.4; camX = s.x + 0.6; camZ = s.z + 0.1;
  } else { camW += ((4.6 + clamp(s.v / VMAX, 0, 2.6) * 3.4) - camW) * Math.min(1, dt * 1.2); const look = clamp(s.v, 0, 3) * 0.45; camX += (s.x + Math.sin(s.cap) * look - camX) * Math.min(1, dt * 3.5); camZ += (s.z - Math.cos(s.cap) * look - camZ) * Math.min(1, dt * 3.5); }
  const asp = innerWidth / innerHeight; R.cameraSur(camX, camZ, asp < 1 ? camW * 0.62 : camW, asp < 1 ? 0.36 : 0.3, 0);
  const view = R.vue.largeur, L = clamp(view * 0.1, 0.05, 1.4);
  joueur.position.set(s.x, 0.003, s.z); joueur.rotation.y = -s.cap; joueur.scale.setScalar(L); joueur.rotation.z = Math.sin(R.temps * 1.7) * 0.02; joueur.userData.flag.rotation.z = Math.sin(R.temps * 5) * 0.12;
  sillageJ.maj(s.x, s.z, s.v, s.cap, dt, L * 0.17, true);
  if (s.v > 0.15) { const a = Math.random() < clamp(s.v, 0, 1.5) * 0.9 ? 1 : 0; if (a) { const bx = s.x + Math.sin(s.cap) * L * 0.5, bz = s.z - Math.cos(s.cap) * L * 0.5, px = Math.cos(s.cap), pz = Math.sin(s.cap), side = Math.random() < .5 ? -1 : 1; R.emet(bx + px * side * L * 0.1, 0.002, bz + pz * side * L * 0.1, px * side * 0.1 + Math.sin(s.cap) * s.v * 0.2, 0.25, pz * side * 0.1 - Math.cos(s.cap) * s.v * 0.2, 0.6, view * 0.014, 0xffffff, 0.9, 0.8); } }
  if (sp && sp.rival) { const r = sp.rival; rival.visible = true; rival.position.set(r.x, 0.003, r.z); rival.rotation.y = -r.cap; rival.scale.setScalar(L); const fl = rival.userData.flag; if (r.rendu && fl) { fl.material.map = null; fl.material.color.set(0xffffff); fl.material.needsUpdate = true; } sillageR.maj(r.x, r.z, r.vv || 0, r.cap, dt, L * 0.17, true); } else sillageR.mesh.visible = false;
  bancs(dt); meca.dessiner(dt, view);
  /* flèche vers l'objectif */
  let tx = null, tz = null; if (sp && !S.fini) { if (sp.cible) { tx = sp.cible.p[0]; tz = sp.cible.p[1]; } else if (sp.tresor && !sp.tresor.pris) { tx = sp.tresor.x; tz = sp.tresor.z; } else if (sp.rival && !sp.rival.rendu) { tx = sp.rival.x; tz = sp.rival.z; } else if (sp.shoals) { let bd = 1e9; sp.shoals.forEach(b => { if (b.pris) return; const d = Math.hypot(b.x - s.x, b.z - s.z); if (d < bd) { bd = d; tx = b.x; tz = b.z; } }); } else if (sp.lieux) { let bd = 1e9; sp.lieux.forEach(l => { if (l.vu) return; const d = Math.hypot(l.p[0] - s.x, l.p[1] - s.z); if (d < bd) { bd = d; tx = l.p[0]; tz = l.p[1]; } }); } }
  const ar = $('#cible'); if (tx != null && S.jeu) { const d = Math.hypot(tx - s.x, tz - s.z); ar.style.display = 'flex'; $('#cible i').style.transform = 'rotate(' + Math.atan2(tx - s.x, -(tz - s.z)) + 'rad)'; $('#cible b').textContent = fmtKm(d); } else ar.style.display = 'none';
}
let last = 0;
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(0.06, (t - last) / 1000 || 0); last = t;
  try { resDyn && resDyn.image(dt * 1000); } catch (e) {}
  if (S.jeu && !S.pause) maj(dt); else if (S.titreMode) R.chargerAutour(S.ship.x, S.ship.z, 1);
  if (!S.jeu || S.pause) { if (!S.pause || S.titreMode) R.maj(dt, {}); }
  dessiner(dt); R.rendre();
}

addEventListener('resize', tailleCanvas); addEventListener('orientationchange', () => setTimeout(tailleCanvas, 250));
const quetes = creerQuetes({ montrer, masquer, msg, celeb, ev, snd, esc, lsGet, lsSet, addLetchis, donnerOr: n => { meca.G.or += n; meca.hud(); quetes.majHud(); } });
const meca = creerMeca({ quetes, S, E, R, M, esc, montrer, masquer, msg, celeb, ev, snd, clamp, angDiff, TAU, lsGet, lsSet, fmtKm, boulets, balise, majBoutons, mouillage, solide, poserQuestions });
$('#bPort').addEventListener('click', () => { const e = meca.portProche(); if (!e || !S.jeu || S.pause) return; meca.port(e, () => { S.pause = false; masquer(); }); });
function boot() { tailleCanvas(); majHud(); meca.hud(); quetes.majHud(); majBoutons(); S.titreMode = true; titre(); requestAnimationFrame(boucle); window.PRET = true; }
window.__pir = { maj: maj, S: S, M: M, R: R, P: P, spec: specNiveau, demarrer: demarrer, titre: titre, E: E, LI: LI, mouillage: mouillage, poser: poserQuestions, reussir: reussir, grandeCarte: grandeCarte, carnet: carnet, reglages: reglages, niveaux: niveaux, tirer: tirer, meca: meca, quetes: quetes, quetes: quetes, fx: () => fx };
boot();
