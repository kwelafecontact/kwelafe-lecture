// =====================================================================
// BLOCS DE KAZ v2 - puzzle de blocs façon « Block Blast » + chantier de kaz réelles
// Glisse les pièces sur la varangue (grille 8 x 8). Chaque ligne ou colonne complète
// disparaît et envoie des PARTIES de la kaz vers le chantier : chaque niveau est une vraie
// kaz de La Réunion (photo réaliste) découpée en parties qui s'assemblent une à une.
// Plus on monte de niveau, plus la kaz compte de parties à reconstruire (12, 20, 30 … 110).
// Les effets sont gérés par le moteur KwFX (poussière, étincelles, confettis, transitions).
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, toile, grain, choisir, attendre } from '../commun/kwelafe.js';
import { cocotier, bananier, montagnes, solHerbe, flamboyant, texPlanches } from '../commun/decor.js';
import { construireKaz3D, STYLES } from './kaz3d.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { cadencePrecieux } from '../commun/letchi-precieux.js';
window.__ltBranche = true;   // ce jeu a son propre branchement des letchis : le pont commun de kwelafe.js ne doit pas le doubler

const N = 8, CASE = 1;
const TEINTES = ['#f4c95d', '#8fd3e8', '#f28db2', '#7bc96f', '#e8573f', '#b48be0', '#ffa24c'];
const FORMES = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
];

// ---------- Les kaz à reconstruire (du plus simple au plus riche) ----------
// Images : kaz/kazN.webp (photos réalistes générées avec ElevenLabs, fond détouré).
const KAZ = [
  { nom: 'La petite case lontan', parties: 12, info: "La case lontan (d'autrefois) est faite de planches de bois sous un toit de tôle, souvent une seule pièce. Avec le temps, on lui ajoutait une varangue, puis d'autres chambres." },
  { nom: 'La kaz de Cilaos', parties: 20, info: "Dans les Hauts, les kaz se peignent de couleurs vives et s'entourent d'un jardin vivrier : chouchous qui grimpent, légumes et fleurs. Cilaos est aussi connue pour sa broderie et ses lentilles." },
  { nom: 'La kaz à varangue', parties: 30, info: "La varangue est la véranda de la kaz : on y reçoit, on y mange, on y regarde tomber la pluie. Les lambrequins, ces frises de bois découpé, décorent le bord du toit." },
  { nom: 'La kaz sur pilotis', parties: 42, info: "Posée sur des piliers, la kaz reste aérée et au sec. Son pignon central et ses lambrequins font partie des signes qui font reconnaître une belle case créole." },
  { nom: 'La case de Hell-Bourg', parties: 56, info: "À Hell-Bourg, dans le cirque de Salazie, de belles cases créoles du XIXe siècle sont conservées, avec leurs lambrequins très travaillés et leurs toits de bardeaux." },
  { nom: 'La maison de ville à étage', parties: 72, info: "En ville, notamment à Saint-Denis, on trouve des maisons créoles à étage avec une longue galerie en bois. Le rez-de-chaussée est souvent en maçonnerie, l'étage en bois." },
  { nom: 'La maison de maître', parties: 90, info: "Sur les grands domaines, la maison de maître avait une varangue sur deux niveaux, pour garder la fraîcheur de l'air. Elle dominait les champs de canne, de café ou de vanille." },
  { nom: 'La grande demeure coloniale', parties: 110, info: "Les plus grandes demeures alignent colonnes, persiennes et dentelles de bois. Leurs toits à plusieurs pans, en tôle ou en bardeaux, devaient affronter les pluies et les cyclones." },
];
const defKaz = n => KAZ[(n - 1) % KAZ.length];
const imageKaz = n => `kaz/kaz${((n - 1) % KAZ.length) + 1}.webp`;
// Nombre de parties : 12 … 110 au premier tour (une kaz plus riche à chaque niveau), puis le chantier continue
// de grandir : les kaz reviennent avec toujours plus de parties (+15 par niveau, plafond 200).
const partiesVisees = n => n <= KAZ.length ? defKaz(n).parties : Math.min(200, defKaz(KAZ.length).parties + 15 * (n - KAZ.length));
// Lignes à compléter pour finir une kaz : « trankil » plus doux, « problèm » plus exigeant
const lignesNecessaires = (n, mode) => Math.max(4, Math.round((5 + 2.6 * n) * (mode === 'probleme' ? 1.25 : 0.85)));

let grille, pieces, score, meilleur = stock.lire('blocs-meilleur', 0), serie, lignesTotal, numeroKaz, fini, mode = 'trankil';
let chantier = null, bloque = false, fx = null, lt = null;
// Statistiques de la kaz en cours (étoiles, letchis) et défi du jour
let statKaz = { maxSerie: 0, maxCombo: 0 }, defiJour = false;
const jourReunion = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
const hier = () => new Date(Date.now() + 4 * 3600e3 - 86400e3).toISOString().slice(0, 10);
// La kaz du jour : la même pour tout le monde, une kaz de niveau 3 à 8 qui change chaque jour
const kazDuJour = () => 3 + (Math.floor(Date.parse(jourReunion() + 'T00:00:00Z') / 86400e3) % 6);
const progJour = () => stock.lire('blocs-jour', { date: null, etoiles: 0, serie: 0, dernier: null });
// Vue des kaz : '3d' (kaz construite en pièces 3D) ou 'photo' (photo découpée)
let vue = stock.lire('blocs-vue', '3d') === 'photo' ? 'photo' : '3d';
let portrait = true;
const monde = creerMonde({
  soleil: { elevation: 40, azimut: 215, intensite: 2.4 },
  ombre: { taille: 16 },
  brouillard: { couleur: 0xcfe6f3, pres: 60, loin: 240 },
  cadrer(cam, ratio) {
    portrait = ratio < 1.05;
    cam.near = 1; // meilleure précision de profondeur : pas de scintillement entre varangue et herbe
    if (portrait) {
      const dist = Math.max(16, 12.5 / ratio);
      cam.position.set(0, dist * 0.8, dist * 0.78 + 1.5);
      cam.lookAt(0, 0, -4.6);
    } else {
      const dist = Math.max(19, 29 / ratio);
      cam.position.set(-4.2, dist * 0.82, dist * 0.55 + 2.5);
      cam.lookAt(-4.2, 0, 1.4);
    }
    placerChantier();
  },
});
const { scene } = monde;

// ---------- Décor ----------
scene.add(solHerbe(240));
const varangue = new THREE.Mesh(new THREE.BoxGeometry(N * CASE + 0.8, 0.5, N * CASE + 0.8), new THREE.MeshStandardMaterial({ map: texPlanches('#a8743f', [4, 1]), roughness: 0.8 }));
varangue.position.y = -0.22; varangue.receiveShadow = true; varangue.castShadow = true; scene.add(varangue);
const texCase = toile(256, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.strokeStyle = 'rgba(60,30,10,.45)'; c.lineWidth = 3;
  for (let i = 0; i <= N; i++) { const p = i / N * w; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke(); c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
});
const quadrillage = new THREE.Mesh(new THREE.PlaneGeometry(N * CASE, N * CASE), new THREE.MeshBasicMaterial({ map: texCase, transparent: true, depthWrite: false }));
quadrillage.rotation.x = -Math.PI / 2; quadrillage.position.y = 0.036; scene.add(quadrillage);
const plateauTray = new THREE.Mesh(new THREE.BoxGeometry(N * CASE + 0.8, 0.3, 3.4), new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.8 }));
plateauTray.position.set(0, -0.35, N / 2 + 2.5); plateauTray.receiveShadow = true; scene.add(plateauTray);
for (const [x, z, h] of [[-19, -3, 7], [15, -5, 6.5], [-19, 8, 6], [15, 6, 7]]) { const c = cocotier(h, 0.6); c.position.set(x, 0, z); scene.add(c); }
for (const [x, z] of [[-14, -9], [14, -10]]) { const b = bananier(3); b.position.set(x, 0, z); scene.add(b); }
const f = flamboyant(0.9); f.position.set(16, 0, -17); scene.add(f);
const mont = montagnes(300, 50, 7); mont.position.set(0, -0.5, -90); scene.add(mont);

// ---------- Bloc arrondi (planche peinte) ----------
const geoBloc = (() => {
  const s = new THREE.Shape(), a = 0.44, r = 0.1;
  s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
  s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0.06, 0);
  return g;
})();
const texBloc = texPlanches('#ffffff', [1, 1]);
const materiaux = TEINTES.map(t => new THREE.MeshPhysicalMaterial({ map: texBloc, color: t, roughness: 0.7, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
function bloc(teinte) { const m = new THREE.Mesh(geoBloc, materiaux[teinte]); m.castShadow = m.receiveShadow = true; return m; }
const matFantome = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
matFantome.userData.garder = true; // réutilisée à chaque glissement : jamais libérée par le ramasse-miettes

// ---------- État ----------
const centreCase = (c, r) => new THREE.Vector3((c - (N - 1) / 2) * CASE, 0, (r - (N - 1) / 2) * CASE);
const slotTray = i => new THREE.Vector3((i - 1) * 3, 0.1, N / 2 + 2.5);

// ---------- Effets KwFX ----------
function E(type, opts) { if (!fx) return null; try { fx.regler({ sons: son.actif() }); return fx.evenement(type, opts); } catch (e) { return null; } }
function J(nom, opts) { if (fx) try { fx.joue(nom, opts); } catch (e) { /* rien */ } }
const ecran = v => monde.versEcran(v);
function pointsPlus(n) {
  score += Math.round(n);
  if (ui.valeurs.score && fx) { try { fx.compteur(ui.valeurs.score, score); return; } catch (e) { /* repli */ } }
  ui.maj('score', score);
}
// Vie sauvage 3D (KwFX Insectes) : quelques papillons de La Réunion (phorbanta) voltigent autour de la varangue, loin de la zone de jeu
let insectes = null;
function vieSauvage() {
  if (insectes || !fx || typeof fx.insectes3d !== 'function' || !window.KwFX_INSECTES3D) return;
  try {
    insectes = fx.insectes3d({ THREE, scene, qualite: innerWidth < 700 ? 1 : 'auto', echelle: 0.22, ombres: false, sol: () => -50 });
    [[-6.5, 3.2, -4], [6.5, 3.6, -4], [-6, 2.4, 3]].forEach(([x, y, z], i) => insectes.creer('papillon', { variante: i === 2 ? undefined : 'phorbanta', sexe: i % 2 ? 'm' : 'f', position: [x, y, z], zone: { centre: [x, y, z], rayon: 2.2 } }));
    monde.chaque(dt => { try { if (insectes) insectes.maj(dt); } catch (e) { insectes = null; } });
  } catch (e) { insectes = null; }
}
// KwFX Perf : résolution dynamique (?perf=0 pour couper, ?perf=0.8 pour la fixer)
const PQ = (() => {
  try {
    if (!window.KwFX_PERF || /[?&]perf=0(&|$)/.test(location.search)) return null;
    const m = location.search.match(/[?&]perf=([0-9.]+)/), base = monde.renderer.getPixelRatio();
    return KwFX_PERF.resolution({ min: 0.6, max: 1, cibleMs: 16.7, fixe: m && +m[1] > 0 && +m[1] < 1 ? +m[1] : undefined,
      appliquer: e => { const r = base * e; monde.renderer.setPixelRatio(r); monde.composer.setPixelRatio(r); monde.renderer.setSize(innerWidth, innerHeight, false); monde.composer.setSize(innerWidth, innerHeight); } });
  } catch (e) { return null; }
})();
if (PQ) monde.chaque(dt => { if (dt > 0 && dt < 0.5) PQ.image(dt * 1000); });
// KwFX Progression : 150 kaz par mode (étoiles gardées par mode)
const PROG = {};
function PG(m) { if (!PROG[m] && window.KwProgression) PROG[m] = KwProgression.creer({ jeu: 'blocs-de-kaz-' + m, niveaux: 150, saisons: 5 }); return PROG[m] || { terminer() {} }; }
// Mo kréol : graphie de l'Académie de La Réunion (à faire relire par KWélafé)
const MOTS = [['kaz', 'la maison'], ['lakour', 'la cour'], ['zardin', 'le jardin']];
function demarrerFx() {
  if (fx || !window.KwFX) return;
  try {
    fx = KwFX.init({
      theme: 'lontan', public: 'enfant', mode, support: 'web', manga: 1, jeu: 'blocs-de-kaz',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['pepite', 'niveau', 'record', 'presque', 'victoire'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      cibleScore: ui.valeurs.score, dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '5';
    // iakwfx « Maître de jeu » + KwFX Plaisir : écho doux à chaque toucher, jamais de voix, d'achat ni de minuteur culpabilisant
    try { if (fx && fx.iakwfx && window.KwFX.iakwfx.maitre) fx.iakwfx({ jeu: 'blocs-de-kaz' }).maitre({ auto: true, journal: false, sans: ['relanceCreux', 'etincelleSurprise', 'barreObjectif'] }); } catch (e) { /* jamais bloquant */ }
    if (window.KwFX_PLAISIR && fx) { try { KwFX_PLAISIR.echoToucher({ joue: (n, o) => fx && fx.joue && fx.joue(n, o), evenement: (t, o) => fx && fx.evenement && fx.evenement(t, o) }, { intensite: 0.3, actif: () => !fini }); } catch (e) { /* rien */ } }
    vieSauvage();
    if (!lt) {
      document.body.classList.add('kw-lt-auto');   // pastille letchis à droite de l'en-tête, comme les autres jeux
      try { lt = brancherLetchis({ jeu: 'blocs-de-kaz', THREE, camera: monde.camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: null, mode }); } catch (e) { lt = null; }
    }
  } catch (e) { fx = null; }
}

// ---------- Le chantier : une vraie kaz découpée en parties ----------
// Le chantier est un grand tableau penché vers la caméra, au fond de la varangue.
// Les parties non posées montrent la kaz en fantôme et le quadrillage du chantier.
const INCLINAISON = 0.72;
function chargerImage(url) {
  return new Promise((ok, ko) => new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, ko));
}
// Choisit le quadrillage dont le nombre de parties non vides est le plus proche de la cible
function decouper(tex, aspect, cible) {
  const mw = 192, mh = Math.max(24, Math.round(mw / aspect));
  const c = document.createElement('canvas'); c.width = mw; c.height = mh;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(tex.image, 0, 0, mw, mh);
  const d = g.getImageData(0, 0, mw, mh).data;
  let meilleur = null;
  for (let cols = 3; cols <= 40; cols++) {
    const rows = Math.max(2, Math.round(cols / aspect));
    const cases = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const x0 = Math.floor(q * mw / cols), x1 = Math.max(x0 + 1, Math.floor((q + 1) * mw / cols));
      const y0 = Math.floor(r * mh / rows), y1 = Math.max(y0 + 1, Math.floor((r + 1) * mh / rows));
      let somme = 0, nb = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { somme += d[(y * mw + x) * 4 + 3]; nb++; }
      if (somme / nb > 0.1 * 255) cases.push([q, r]);
    }
    if (!meilleur || Math.abs(cases.length - cible) < Math.abs(meilleur.cases.length - cible)) meilleur = { cols, rows, cases };
  }
  return meilleur;
}
async function construireChantier(n) {
  if (vue === '3d') return construireChantier3D(n);
  const tex = await chargerImage(imageKaz(n));
  const aspect = tex.image.width / tex.image.height;
  const cible = partiesVisees(n);
  const { cols, rows, cases } = decouper(tex, aspect, cible);
  const Lk = portrait ? 11.6 : 9, Hk = Lk / aspect, cw = Lk / cols, ch = Hk / rows;
  const cadre = new THREE.Group();          // pied du chantier, au sol
  const pente = new THREE.Group();          // tableau penché vers la caméra
  pente.rotation.x = -INCLINAISON;
  cadre.add(pente);
  // socle de pierre de lave
  const socle = new THREE.Mesh(new THREE.BoxGeometry(Lk + 0.8, 0.22, 1.1), new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.95 }));
  socle.position.set(0, 0.0, 0.2); socle.receiveShadow = true; cadre.add(socle);
  // fantôme de la kaz à reconstruire
  const fantome = new THREE.Mesh(new THREE.PlaneGeometry(Lk, Hk), new THREE.MeshBasicMaterial({ map: tex, color: 0x9db0c8, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
  fantome.position.set(0, Hk / 2, -0.03); pente.add(fantome);
  // quadrillage du chantier (une case par partie)
  const pos = [];
  for (const [q, r] of cases) {
    const x0 = -Lk / 2 + q * cw, x1 = x0 + cw, y1 = Hk - r * ch, y0 = y1 - ch;
    pos.push(x0, y0, 0, x1, y0, 0, x1, y0, 0, x1, y1, 0, x1, y1, 0, x0, y1, 0, x0, y1, 0, x0, y0, 0);
  }
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lignes = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, toneMapped: false }));
  lignes.position.z = -0.02; pente.add(lignes);
  // les parties : chacune montre sa portion de la photo
  const parts = cases.map(([q, r]) => {
    const geo = new THREE.PlaneGeometry(cw * 1.003, ch * 1.003);
    const u0 = q / cols, u1 = (q + 1) / cols, vh = 1 - r / rows, vb = 1 - (r + 1) / rows;
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([u0, vh, u1, vh, u0, vb, u1, vb], 2));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    const x = -Lk / 2 + (q + 0.5) * cw, y = Hk - (r + 0.5) * ch;
    mesh.position.set(x, y, 0); mesh.visible = false; pente.add(mesh);
    return { q, r, x, y, mesh, cle: -(r / rows) + Math.random() * 0.1 };
  });
  parts.sort((a, b) => a.cle - b.cle);   // fondations et jardin d'abord, toit en dernier
  chantier = { n, tex, cadre, pente, fantome, lignes, parts, posees: 0, total: parts.length, Lk, Hk, besoin: lignesNecessaires(n, mode), faites: 0, secousse: 0 };
  scene.add(cadre); placerChantier();
  majParties();
  return chantier;
}
// ---------- Chantier en 3D : la kaz est une vraie maquette posée au fond de la varangue ----------
function construireChantier3D(n) {
  const cible = partiesVisees(n);
  const k = construireKaz3D(n, STYLES[(n - 1) % STYLES.length], cible);
  const d = k.dims;
  const Lk = portrait ? 9.2 : 6.4;
  const echelle = Math.min(Lk / d.L, 1.7, (portrait ? 9.5 : 8) / d.haut);
  const cadre = new THREE.Group();
  const pente = k.kaz;                       // groupe de la kaz (même rôle que le tableau penché de la vue photo)
  pente.scale.setScalar(echelle);
  pente.position.z = 0.2 - d.zmax * echelle; // le bord de la varangue reste derrière la grille de jeu
  cadre.add(pente);
  const parts = k.parts.map(p => ({ q: 0, r: p.cle, x: p.x, y: p.y, z: p.z, mesh: p.w, ghost: p.ghost, groupe: p.groupe, dernier: p.dernier, cle: p.cle }));
  chantier = { n, est3d: true, k, cadre, pente, fantome: { visible: true }, lignes: { visible: true }, parts, posees: 0, total: parts.length, Lk, Hk: d.haut, besoin: lignesNecessaires(n, mode), faites: 0, secousse: 0, groupesFaits: new Set(), echelle };
  scene.add(cadre); placerChantier();
  majParties();
  return chantier;
}
function placerChantier() {
  if (!chantier) return;
  const c = chantier.cadre;
  if (portrait) { c.position.set(0, 0, -N / 2 - 1.5); c.rotation.y = 0; chantier.rotBase = 0; }
  else { c.position.set(-N / 2 - (chantier.est3d ? 4.4 : 4.6), 0, chantier.est3d ? 3.0 : -0.6); c.rotation.y = 0.3; chantier.rotBase = 0.3; }
}
function majParties() { ui.maj('parties', chantier ? `${chantier.posees}/${chantier.total}` : '0'); }
function retirerChantier() {
  if (!chantier) return;
  const c = chantier; chantier = null;
  scene.remove(c.cadre);
  if (c.est3d) {
    c.k.libs.forEach(g => g.dispose()); c.k.matsPart.forEach(m => m.dispose()); c.k.ghostMat.dispose();
    return;
  }
  c.parts.forEach(p => { p.mesh.geometry.dispose(); p.mesh.material.dispose(); });
  c.tex.dispose();
}
// Une partie quitte la ligne complétée, vole jusqu'à sa place et s'emboîte
// Éclat d'une pièce qui s'emboîte : photo = couleur surexposée, 3D = lueur chaude
function eclatPartie(p, v) {
  const m = p.mesh;
  if (m.material) { m.material.color.setScalar(v); return; }
  m.traverse(o => { if (o.isMesh && o.material && o.material.emissive && !o.userData.vitre) { o.material.emissive.setHex(0xffd27a); o.material.emissiveIntensity = Math.max(0, (v - 1) * 0.45); } });
}
// Une étape de la construction est finie (fondations, murs, toit...) : petite fête KwFX
const ETAPES = { 'Fondations': 'Fondations posées', 'Piliers': 'Piliers plantés', 'Plancher': 'Plancher posé', 'Murs': 'Murs montés', 'Étage': 'Étage monté', 'Portes et fenêtres': 'Portes et fenêtres en place', 'Varangue': 'Varangue terminée', 'Toit': 'Toit en tôle posé', 'Lambrequins': 'Lambrequins accrochés', 'Jardin': 'Jardin planté' };
function etapeTerminee(p, s) {
  const c = chantier; if (!c || c.groupesFaits.has(p.groupe + ':' + c.n)) return;
  c.groupesFaits.add(p.groupe + ':' + c.n);
  ui.bulle(ETAPES[p.groupe] || p.groupe);
  E('trouve', { x: s.x, y: s.y });
  J('etoiles', { x: s.x, y: s.y, intensite: 0.7 });
  if (p.groupe === 'Toit') J('poussiereOr', { x: s.x, y: s.y, intensite: 0.8 });
  if (p.groupe === 'Jardin') J('petales', { x: s.x, y: s.y, intensite: 0.8 });
}
function atterrir(p) {
  const m = p.mesh;
  if (p.ghost) p.ghost.visible = false;
  eclatPartie(p, 2.2);
  anime(0.4, k => { eclatPartie(p, 2.2 - 1.2 * k); m.scale.setScalar(1 + 0.16 * Math.sin(k * Math.PI)); }, ease.sortie);
  const w = new THREE.Vector3(); m.getWorldPosition(w);
  const s = ecran(w);
  J('poussiere', { x: s.x, y: s.y, intensite: 0.5 });
  J('etincelles', { x: s.x, y: s.y, intensite: 0.6 });
  if (chantier) chantier.secousse = 0.1;
  if (chantier && chantier.est3d) { J('anneau', { x: s.x, y: s.y, intensite: 0.45 }); if (p.dernier) etapeTerminee(p, s); }
  if (!atterrir.dernier || performance.now() - atterrir.dernier > 90) { son.pose(); atterrir.dernier = performance.now(); }
}
function volerPartie(p, depart, delai) {
  const c = chantier;
  return attendre(delai).then(() => {
    if (c !== chantier) return;
    const m = p.mesh, a = c.pente.worldToLocal(depart.clone()), b = new THREE.Vector3(p.x, p.y, p.z || 0);
    const mi = a.clone().lerp(b, 0.5); mi.y += 2.5 + Math.random() * 1.5; mi.z += 2.4;
    const spin = (Math.random() - 0.5) * 7;
    m.visible = true; m.position.copy(a); m.scale.setScalar(0.4);
    return anime(0.8, k => {
      const u = 1 - k;
      m.position.set(u * u * a.x + 2 * u * k * mi.x + k * k * b.x, u * u * a.y + 2 * u * k * mi.y + k * k * b.y, u * u * a.z + 2 * u * k * mi.z + k * k * b.z);
      m.rotation.z = u * spin; m.scale.setScalar(0.4 + 0.6 * k);
    }, ease.douce).then(() => {
      if (c !== chantier) return;
      m.position.copy(b); m.rotation.set(0, 0, 0); m.scale.setScalar(1);
      if (c.est3d) eclatPartie(p, 1);
      c.posees++; majParties(); atterrir(p);
    });
  });
}
// Les parties à gagner pour atteindre la progression voulue (réparties sur les lignes de la kaz)
async function envoyerParties(nbLignes, departs) {
  const c = chantier; if (!c) return;
  c.faites += nbLignes + (nbLignes > 1 ? nbLignes - 1 : 0); // combo : lignes bonus
  const visee = Math.min(c.total, Math.round(c.total * Math.min(1, c.faites / c.besoin)));
  const aPoser = c.parts.filter(p => !p.enVol).slice(0, Math.max(0, visee - c.parts.filter(p => p.enVol).length));
  const vols = aPoser.map((p, i) => { p.enVol = true; return volerPartie(p, departs[i % departs.length], i * 0.07); });
  await Promise.all(vols);
  pointsPlus(aPoser.length * 5);
}

// ---------- Pièces ----------
function peutPoser(forme, c0, r0) {
  return forme.every(([x, z]) => { const c = c0 + x, r = r0 + z; return c >= 0 && c < N && r >= 0 && r < N && !grille[r][c]; });
}
function poseQuelquePart(forme) {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (peutPoser(forme, c, r)) return true;
  return false;
}
function creerPiece(i, impose) {
  let forme;
  if (impose) forme = FORMES[impose.f];
  else if (mode === 'probleme') forme = Math.random() < 0.35 ? choisir(FORMES.slice(5)) : choisir(FORMES);   // « problèm » : pièces plus grosses, aucune aide
  else for (let k = 0; k < 25; k++) { forme = choisir(FORMES); if (poseQuelquePart(forme)) break; } // « trankil » : on évite les pièces sans place
  const teinte = impose ? impose.t : Math.floor(Math.random() * TEINTES.length);
  const g = new THREE.Group();
  const lx = Math.max(...forme.map(f => f[0])), lz = Math.max(...forme.map(f => f[1]));
  for (const [x, z] of forme) { const b = bloc(teinte); b.position.set((x - lx / 2) * CASE, 0, (z - lz / 2) * CASE); g.add(b); }
  g.position.copy(slotTray(i)); g.scale.setScalar(0.7);
  g.traverse(m => { m.userData.piece = i; });
  scene.add(g);
  anime(0.35, t => g.scale.setScalar(0.7 * t), ease.rebond);
  return { forme, teinte, g, lx, lz, utilisee: false };
}
function nouvellesPieces() { pieces = [0, 1, 2].map(i => creerPiece(i)); }

// ---------- Glisser-déposer ----------
let prise = null;
const fantome = new THREE.Group(); scene.add(fantome);
const canvas = monde.renderer.domElement;
canvas.addEventListener('pointerdown', e => {
  if (fini || bloque || !pieces) return;
  const hit = monde.toucher(e, pieces.filter(p => !p.utilisee).map(p => p.g));
  if (!hit) return;
  const p = pieces[hit.object.userData.piece];
  prise = p; son.clic();
  anime(0.12, t => p.g.scale.setScalar(0.7 + 0.3 * t));
  deplacer(e);
});
function caseSous(p) {
  const pos = p.g.position;
  const c0 = Math.round(pos.x / CASE + (N - 1) / 2 - p.lx / 2);
  const r0 = Math.round(pos.z / CASE + (N - 1) / 2 - p.lz / 2);
  return [c0, r0];
}
function deplacer(e) {
  if (!prise) return;
  const pt = monde.versPlan(e, 0.5);
  if (!pt) return;
  // la pièce flotte au-dessus du doigt pour rester visible
  prise.g.position.set(pt.x, 0.7, pt.z - 2.0);
  const [c0, r0] = caseSous(prise);
  fantome.clear();
  if (peutPoser(prise.forme, c0, r0)) {
    for (const [x, z] of prise.forme) { const m = new THREE.Mesh(geoBloc, matFantome); m.position.copy(centreCase(c0 + x, r0 + z)); fantome.add(m); }
  }
}
canvas.addEventListener('pointermove', deplacer);
canvas.addEventListener('pointerup', async () => {
  if (!prise) return;
  const p = prise; prise = null; fantome.clear();
  const [c0, r0] = caseSous(p);
  if (!peutPoser(p.forme, c0, r0)) {
    const dep = p.g.position.clone();
    anime(0.25, t => { p.g.position.lerpVectors(dep, slotTray(pieces.indexOf(p)), t); p.g.scale.setScalar(1 - 0.3 * t); });
    return;
  }
  await poserPiece(p, c0, r0);
});
const EFFETS_POSE = ['petales', 'feuilles', 'lucioles', 'gouttes', 'bulles'];
async function poserPiece(p, c0, r0) {
  bloque = true;
  p.utilisee = true; scene.remove(p.g);
  son.pose();
  const centre = centreCase(c0, r0);
  for (const [x, z] of p.forme) {
    const b = bloc(p.teinte); b.position.copy(centreCase(c0 + x, r0 + z)); b.position.y = 0.5;
    scene.add(b); grille[r0 + z][c0 + x] = b;
    anime(0.18, t => { b.position.y = 0.5 * (1 - t); }, ease.entree);
  }
  const sc = ecran(centre.clone().setY(0.4));
  J('poussiere', { x: sc.x, y: sc.y, intensite: 0.35 });
  E('trouve', { x: sc.x, y: sc.y }); J(EFFETS_POSE[p.teinte % EFFETS_POSE.length], { x: sc.x, y: sc.y - 10, intensite: 0.32 });   // chaque pièce posée est une vraie petite victoire
  pointsPlus(p.forme.length);
  await attendre(0.2);
  await verifierLignes();
  if (chantier && chantier.posees >= chantier.total) await finKaz();
  if (!fini) {
    if (pieces.every(q => q.utilisee)) nouvellesPieces();
    if (!pieces.some(q => !q.utilisee && poseQuelquePart(q.forme))) await (mode === 'trankil' && !defiJour ? coupDeBalai() : finPartie());
    else sauverPartie();
  }
  bloque = false;
}
// Mode « trankil » : jamais de fin de partie. Quand plus rien ne rentre, un coup de balai complète les deux lignes les plus remplies,
// qui partent aussitôt vers le chantier (récompense normale), puis de nouvelles pièces arrivent.
async function coupDeBalai() {
  ui.bulle('Petit coup de balai sur la varangue !');
  E('presque', { x: innerWidth / 2, y: innerHeight * 0.4 });
  const ordre = [...Array(N).keys()].sort((a, b) => grille[b].filter(Boolean).length - grille[a].filter(Boolean).length).slice(0, 2);
  for (const r of ordre) for (let c = 0; c < N; c++) if (!grille[r][c]) { const b = bloc(Math.floor(Math.random() * TEINTES.length)); b.position.copy(centreCase(c, r)); b.position.y = 0.5; scene.add(b); grille[r][c] = b; }
  await attendre(0.5);
  await verifierLignes();
  if (chantier && chantier.posees >= chantier.total) await finKaz();
  if (fini) return;
  pieces.forEach(q => { if (!q.utilisee) scene.remove(q.g); });
  nouvellesPieces(); sauverPartie();
}

// ---------- Sauvegarde de la partie en cours (reprise après une interruption) ----------
function sauverPartie() {
  if (fini || !chantier || defiJour) return;
  const cases = [];
  grille.forEach((l, r) => l.forEach((b, c) => { if (b) cases.push([r, c, materiaux.indexOf(b.material)]); }));
  stock.ecrire('blocs-partie', {
    v: 2, mode, vue, cases, score, serie, lignesTotal, numeroKaz, posees: chantier.posees, faites: chantier.faites,
    pieces: pieces.map(p => ({ f: FORMES.indexOf(p.forme), t: p.teinte, u: p.utilisee })), t: Date.now(),
  });
}
async function restaurerPartie(e) {
  try {
    mode = e.mode === 'probleme' ? 'probleme' : 'trankil';
    vue = e.vue === 'photo' ? 'photo' : '3d';
    score = e.score | 0; serie = e.serie | 0; lignesTotal = e.lignesTotal | 0; numeroKaz = Math.max(1, e.numeroKaz | 0);
    grille = Array.from({ length: N }, () => new Array(N).fill(null));
    for (const [r, c, t] of e.cases) { const b = bloc(Math.max(0, t)); b.position.copy(centreCase(c, r)); scene.add(b); grille[r][c] = b; }
    await construireChantier(numeroKaz);
    const k = Math.min(chantier.total, e.posees | 0);
    for (let i = 0; i < k; i++) { chantier.parts[i].mesh.visible = true; chantier.parts[i].enVol = true; if (chantier.parts[i].ghost) chantier.parts[i].ghost.visible = false; }
    chantier.posees = k; chantier.faites = e.faites | 0;
    pieces = e.pieces.map((q, i) => { const p = creerPiece(i, q); if (q.u) { p.utilisee = true; scene.remove(p.g); } return p; });
    if (pieces.every(q => q.utilisee)) nouvellesPieces();
    ui.maj('score', score); ui.maj('kaz', numeroKaz); majParties();
    return true;
  } catch (er) { console.warn('partie illisible', er); await nouvellePartie(1); return false; }
}

async function verifierLignes() {
  const lignes = [], colonnes = [];
  for (let r = 0; r < N; r++) if (grille[r].every(Boolean)) lignes.push(r);
  for (let c = 0; c < N; c++) if (grille.every(l => l[c])) colonnes.push(c);
  const nb = lignes.length + colonnes.length;
  if (!nb) { serie = 0; return; }
  serie++;
  statKaz.maxSerie = Math.max(statKaz.maxSerie, serie); statKaz.maxCombo = Math.max(statKaz.maxCombo, nb);
  const aVider = new Set();
  lignes.forEach(r => grille[r].forEach((b, c) => aVider.add(r + ',' + c)));
  colonnes.forEach(c => grille.forEach((l, r) => aVider.add(r + ',' + c)));
  son.combo(serie + nb);
  const gain = nb * 10 * nb * Math.max(1, serie);
  pointsPlus(gain);
  const departs = [];
  let i = 0;
  for (const cle of aVider) {
    const [r, c] = cle.split(',').map(Number);
    const b = grille[r][c]; grille[r][c] = null;
    const delai = i++ * 0.02;
    const w = b.position.clone().setY(0.5);
    if (i % 3 === 0) departs.push(w);
    setTimeout(() => {
      monde.particules.jet(b.position.clone().setY(0.4), b.material.color, { n: 8, vitesse: 4, vie: 0.7, taille: 0.1, eclat: 1.4 });
      anime(0.25, t => { b.scale.setScalar(1 + t * 0.4); b.position.y = t * 0.8; b.rotation.y = t * 2; }).then(() => scene.remove(b));
    }, delai * 1000);
  }
  if (!departs.length) departs.push(centreCase(3, 3));
  lignesTotal += nb;
  // effets KwFX : plus la combinaison est grosse, plus l'effet est fort
  const mid = ecran(new THREE.Vector3(0, 0.6, 0));
  E(nb > 1 || serie > 1 ? 'bonne' : 'coupe', { x: mid.x, y: mid.y, points: gain });
  if (nb > 1) { J('etoiles', { x: mid.x, y: mid.y, intensite: Math.min(1.5, 0.7 + nb * 0.25) }); ui.bulle(`Combo x${nb} !`); }
  else if (serie > 1) ui.bulle(`Série x${serie} !`);
  await envoyerParties(nb, departs);
}

// ---------- Fin d'une kaz : on passe à la suivante, plus grande ----------
async function finKaz() {
  const c = chantier, n = numeroKaz, def = defKaz(n);
  bloque = true;
  son.victoire();
  const centre = c.pente.localToWorld(new THREE.Vector3(0, c.Hk / 2, 0));
  const s = ecran(centre);
  E('victoire', { x: s.x, y: s.y });
  J('confettis', { x: s.x, y: s.y, intensite: 1 });
  J('etoiles', { x: s.x, y: s.y, intensite: 1.2 });
  monde.particules.confettis(centre.clone(), 90);
  // la kaz s'illumine
  c.parts.forEach((p, i) => setTimeout(() => { if (c === chantier) anime(0.5, k => eclatPartie(p, 1 + 0.9 * Math.sin(k * Math.PI)), ease.lin).then(() => { if (c === chantier) eclatPartie(p, 1); }); }, i * 8));
  c.fantome.visible = false; c.lignes.visible = false;
  if (c.est3d) allumerKaz(c, s);
  pointsPlus(100 * n);
  stock.ecrire('blocs-niveau-max', Math.max(stock.lire('blocs-niveau-max', 1), n + 1));
  await attendre(1.8);
  const suivante = partiesVisees(n + 1);
  const e = etoilesKaz();
  if (!defiJour) { try { PG(mode).terminer(n, { pct: Math.round(100 * e / 3), etoiles: e }); } catch (er) { /* rien */ } }
  lancerLetchi(s);                           // un letchi précieux par kaz terminée : il file vers la pastille
  let infoJour = '';
  if (defiJour) { const serieJ = noterDefi(e); infoJour = serieJ > 1 ? `<br><b>${serieJ}</b> jours de suite !` : '<br>Reviens demain pour une nouvelle kaz.'; try { if (fx) fx.finPartie(score); } catch (er) { /* rien */ } }
  const dialogue = ui.ecran({
    titre: defiJour ? 'Kaz du jour réussie !' : `Kaz n° ${n} terminée !`, sousTitre: def.nom, etoiles: e,
    info: defiJour ? `<b>${c.total} parties</b> posées · Score : ${score}${infoJour}` : `${def.info}<br><br><b>${c.total} parties</b> posées · Score : ${score}<br>Prochaine kaz : <b>${suivante} parties</b> à reconstruire.<br><br><i>Mo kréol : « ${MOTS[n % MOTS.length][0]} », ${MOTS[n % MOTS.length][1]}</i>`,
    boutons: defiJour ? [{ id: 'ok', texte: 'Continuer les kaz' }, { id: 'rejouer', texte: 'Rejouer la kaz du jour' }] : [{ id: 'ok', texte: 'Kaz suivante' }],
  });
  envoyerGains(e);
  const choix = await dialogue;
  if (defiJour && choix === 'rejouer') { await nouvellePartie(kazDuJour()); bloque = false; return; }
  defiJour = false;
  await new Promise(ok => {
    let fait = false;
    const aller = async () => { if (fait) return; fait = true; await niveauSuivant(); ok(); };
    if (fx) { try { fx.evenement('niveau', { niveau: n + 1, transition: 'pailleenqueue', onMilieu: aller }); setTimeout(aller, 4500); return; } catch (er) { /* repli */ } }
    aller();
  });
  bloque = false;
}
// ---------- Étoiles, letchis précieux et défi du jour ----------
// 1 étoile : kaz terminée ; 2 : avec une série de 3 lignes de suite ; 3 : série de 5 ou combo de 3 lignes d'un coup
function etoilesKaz() { return statKaz.maxSerie >= 5 || statKaz.maxCombo >= 3 ? 3 : statKaz.maxSerie >= 3 ? 2 : 1; }
function noterDefi(e) {
  const p = progJour(), j = jourReunion();
  const serie = p.dernier === j ? p.serie : p.dernier === hier() ? p.serie + 1 : 1;
  stock.ecrire('blocs-jour', { date: j, etoiles: Math.max(e, p.date === j ? p.etoiles : 0), serie, dernier: j });
  return serie;
}
// Les gains de letchis s'affichent dans la carte de fin de kaz ; le serveur calcule et plafonne par jour
function envoyerGains(e) {
  if (!lt) return;
  const carte = document.querySelector('.k-voile .k-carte');
  if (carte) carte.insertBefore(lt.boite, carte.querySelector('.k-boutons'));
  lt.pret.then(() => lt.envoyerPartie({ score, coupes: e, precieux: 1, multi: statKaz.maxSerie })).catch(() => { /* hors connexion */ });
}
// Le letchi précieux part de la kaz terminée et vole jusqu'à la pastille du haut
function lancerLetchi(depart) {
  if (!cadencePrecieux.demander()) return;
  const cible = (lt && lt.positionOnglet()) || { x: innerWidth - 90, y: 46 };
  const img = new Image(); img.src = '/visuels/letchi-precieux.webp'; img.alt = '';
  img.style.cssText = 'position:fixed;z-index:40;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;filter:drop-shadow(0 0 12px rgba(255,90,140,.95));will-change:transform,left,top';
  img.style.left = depart.x + 'px'; img.style.top = depart.y + 'px'; document.body.appendChild(img);
  anime(1.5, k => {
    const m = Math.min(1, k * 2.2), v = Math.max(0, (k - 0.35) / 0.65), t = v * v * (3 - 2 * v);
    img.style.left = (depart.x + (cible.x - depart.x) * t) + 'px';
    img.style.top = (depart.y + (cible.y - depart.y) * t - Math.sin(m * Math.PI) * 40 * (1 - t)) + 'px';
    img.style.transform = `scale(${0.4 + 0.8 * Math.min(1, k * 3) - 0.5 * t}) rotate(${k * 360}deg)`;
  }, ease.lin).then(() => {
    img.remove();
    const t = lt && lt.gagnerVisuel ? lt.gagnerVisuel(3) : null;
    if (t) E('letchi', { n: 3, x: t.x, y: t.y });
  });
}
// La kaz terminée s'illumine : fenêtres allumées, lampe chaude, lucioles et poussière d'or (KwFX)
function allumerKaz(c, s) {
  c.k.vitres.forEach(m => { m.emissiveIntensity = 0; });
  anime(1.6, t => {
    c.k.lampe.intensity = 14 * t;
    c.k.vitres.forEach(m => { m.emissiveIntensity = 1.6 * t; });
  }, ease.douce);
  J('poussiereOr', { x: s.x, y: s.y, intensite: 1.2 });
  J('halo', { x: s.x, y: s.y, intensite: 1 });
  try { if (fx) fx.megaLumieres({ nuit: 0.12 }).lucioles(10); } catch (e) { /* rien */ }
  c.tourne = true;
}
async function niveauSuivant() {
  numeroKaz++;
  // la varangue est nettoyée pour la nouvelle kaz
  grille.flat().forEach(b => b && scene.remove(b));
  grille = Array.from({ length: N }, () => new Array(N).fill(null));
  serie = 0; statKaz = { maxSerie: 0, maxCombo: 0 };
  retirerChantier();
  await construireChantier(numeroKaz);
  ui.maj('kaz', numeroKaz);
  ui.bulle(`Kaz ${numeroKaz}/150 · ${defKaz(numeroKaz).nom} : ${chantier.total} parties`);
  sauverPartie();
}

async function finPartie() {
  fini = true;
  stock.ecrire('blocs-partie', null);
  if (score > meilleur) { meilleur = score; stock.ecrire('blocs-meilleur', meilleur); ui.maj('record', meilleur); }
  son.erreur();
  E('defaite', { x: innerWidth / 2, y: innerHeight * 0.4 });
  let bilan = null; try { if (fx) bilan = fx.finPartie(score); } catch (e) { bilan = null; }
  let extra = `Score : ${score}. Meilleur score : ${meilleur}.`;
  if (bilan) {
    if (bilan.defi && bilan.defi.nouveau) extra += `<br>Défi du jour réussi : ${bilan.defi.texte}`;
    if (bilan.collection) extra += `<br>Collection d'objets rares péi : ${bilan.collection.obtenus}/${bilan.collection.total}`;
  }
  const c = chantier;
  const avance = c && c.total ? c.posees / c.total : 0;
  const etoilesPerdu = avance >= 0.66 ? 2 : avance >= 0.33 ? 1 : 0;
  const choix = await ui.ecran({
    etoiles: etoilesPerdu,
    titre: 'Plus de place sur la varangue !',
    sousTitre: c ? `${defKaz(numeroKaz).nom} : ${c.posees}/${c.total} parties` : '',
    texte: `${extra}<br>Ce n'est pas grave : chaque ligne fait avancer le chantier. On reprend ?`,
    boutons: [{ id: 'meme', texte: defiJour ? 'Réessayer la kaz du jour' : 'Reprendre cette kaz' }, ...(defiJour ? [] : [{ id: 'jour', texte: 'Kaz du jour' }]), { id: 'debut', texte: 'Recommencer au début' }, { id: 'vue', texte: vue === '3d' ? 'Voir les kaz en photo' : 'Voir les kaz en 3D' }],
  });
  if (choix === 'vue') { vue = vue === '3d' ? 'photo' : '3d'; stock.ecrire('blocs-vue', vue); }
  if (choix === 'jour') { defiJour = true; await nouvellePartie(kazDuJour()); return; }
  if (choix === 'debut') defiJour = false;
  await nouvellePartie(choix === 'debut' ? 1 : numeroKaz);
}

async function nouvellePartie(niveau = 1) {
  if (grille) grille.flat().forEach(b => b && scene.remove(b));
  if (pieces) pieces.forEach(p => scene.remove(p.g));
  retirerChantier();
  grille = Array.from({ length: N }, () => new Array(N).fill(null));
  score = 0; serie = 0; lignesTotal = 0; numeroKaz = niveau; fini = false; statKaz = { maxSerie: 0, maxCombo: 0 };
  ui.maj('score', 0); ui.maj('kaz', niveau); ui.maj('record', meilleur);
  await construireChantier(niveau);
  nouvellesPieces();
}

function kazJourTexte() { const p = progJour(), fait = p.date === jourReunion(); return 'Kaz du jour' + (fait ? ' · ' + '★'.repeat(p.etoiles) + '☆'.repeat(3 - p.etoiles) : '') + (p.serie > 1 && (p.dernier === jourReunion() || p.dernier === hier()) ? ' · ' + p.serie + ' jours' : ''); }
ui.init({ titre: 'Blocs de kaz' });
ui.stat('score', 'Score', 0);
ui.stat('parties', 'Parties', '0');
ui.stat('kaz', 'Kaz', 1);
ui.stat('record', 'Record', meilleur);
try { ui.valeurs.parties.parentElement.classList.add('objectif-kaz'); } catch (e) { /* le compteur Parties est l'objectif visible */ }
son.ambiance('foret');
const partieSauvee = stock.lire('blocs-partie', null);
const reprise = partieSauvee && partieSauvee.v === 2 && partieSauvee.cases && Date.now() - (partieSauvee.t || 0) < 7 * 24 * 3600e3;
if (reprise) {
  mode = partieSauvee.mode === 'probleme' ? 'probleme' : 'trankil';
  demarrerFx();
  await restaurerPartie(partieSauvee);
  ui.chargementFini();
  ui.bulle('Ta partie reprend où tu l’avais laissée');
} else {
  stock.ecrire('blocs-partie', null);
  await nouvellePartie(Math.max(1, Math.min(stock.lire('blocs-niveau-max', 1), 1)));
  ui.chargementFini();
  const choix = await ui.ecran({
    titre: 'Blocs de kaz', sousTitre: 'Reconstruis de vraies kaz de La Réunion',
    texte: 'Glisse les pièces sur la varangue. Chaque ligne pleine envoie des parties de la kaz vers le chantier.',
    info: 'Trankil : chantier plus court. Problèm : pièces plus grosses. Kaz du jour : la même pour tous, change chaque jour.',
    boutons: [{ id: 'trankil', texte: 'Mi vé zoué trankil' }, { id: 'probleme', texte: 'Mi rode problèm' }, { id: 'jour', texte: kazJourTexte() }],
  });
  mode = choix === 'probleme' ? 'probleme' : 'trankil';
  defiJour = choix === 'jour';
  if (stock.lire('blocs-vue', null) === null) {
    const v = await ui.ecran({
      titre: 'Comment veux-tu voir les kaz ?', sousTitre: 'Tu pourras changer à la fin de chaque partie',
      texte: 'En 3D, la kaz se construit pièce par pièce : fondations, murs, volets, varangue, toit en tôle, lambrequins et jardin. En photo, une vraie kaz de La Réunion se reconstitue morceau par morceau.',
      boutons: [{ id: '3d', texte: 'Kaz en 3D' }, { id: 'photo', texte: 'Kaz en photo' }],
    });
    stock.ecrire('blocs-vue', v === 'photo' ? 'photo' : '3d');
    if ((v === 'photo' ? 'photo' : '3d') !== vue) { vue = v === 'photo' ? 'photo' : '3d'; retirerChantier(); await construireChantier(numeroKaz); }
  }
  if (defiJour) { retirerChantier(); await nouvellePartie(kazDuJour()); }
  if (chantier) chantier.besoin = lignesNecessaires(numeroKaz, mode);
  demarrerFx();
  E('debut', { x: innerWidth / 2, y: innerHeight * 0.4 });
}
// petite secousse du chantier quand une partie s'emboîte
monde.chaque(dt => {
  if (!chantier) return;
  // la kaz 3D oscille doucement pour qu'on voie ses côtés ; plus vite quand elle est terminée
  if (chantier.est3d) { chantier.tpsVue = (chantier.tpsVue || 0) + dt * (chantier.tourne ? 0.9 : 0.35); chantier.cadre.rotation.y = (chantier.rotBase || 0) + (chantier.tourne ? 0.55 : 0.3) * Math.sin(chantier.tpsVue); }
  if (chantier.secousse > 0) { chantier.secousse = Math.max(0, chantier.secousse - dt * 0.6); chantier.pente.position.y = Math.sin(performance.now() / 18) * chantier.secousse * 0.25; }
  else chantier.pente.position.y = 0;
});

if (new URLSearchParams(location.search).has('debug')) window.__blocs = { get fx() { return fx; }, get fini() { return fini; }, get bloque() { return bloque; }, get mode() { return mode; }, get numeroKaz() { return numeroKaz; }, autoCoup: async () => { const p = pieces && pieces.find(q => !q.utilisee); if (!p || bloque || fini) return false; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (peutPoser(p.forme, c, r)) { canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 5, clientY: 5, bubbles: true })); await poserPiece(p, c, r); return true; } return false; }, get chantier() { return chantier; }, set vue(v) { vue = v; }, nouvellePartie, get monde() { return monde; }, envoyerParties, finKaz, niveauSuivant, departs: () => [centreCase(2, 3), centreCase(5, 3)], set bloque(v) { bloque = v; } };
