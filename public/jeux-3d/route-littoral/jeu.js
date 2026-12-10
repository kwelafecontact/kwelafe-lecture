// =====================================================================
// ROUTE DU LITTORAL - jeu de déblocage façon « Arrows Puzzle »
// La route entre Saint-Denis et La Possession est bouchée, coincée entre
// la falaise et l'océan. Chaque voiture ne peut avancer que dans le sens
// de sa flèche : touche-les dans le bon ordre pour libérer la route.
//
// Refonte avec KwFX (directeur d'effets Kwélafé) :
//  - chaque geste a sa réaction : départ, série, klaxon, presque, niveau, record ;
//  - un jour qui passe (matin, midi, après-midi, coucher, nuit étoilée) avec phares ;
//  - météo (alizé, avalasse), houle qui éclabousse l'enrochement, chutes de pierres
//    sur les filets, indice doux quand le joueur hésite ;
//  - deux pistes : « Mi vé zoué trankil » et « Mi rode problèm » ;
//  - un duel contre Ti Zan : course pour libérer la route, en 3 manches (la première à 2 gagne).
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, toile, etoilesPour, choisir, hasard } from '../commun/kwelafe.js';
import { voiture, falaise, ocean, payanke, galet, cocotier, texAsphalte } from '../commun/decor.js';

const CASE = 1.3;
const COULEURS = [0xd32f2f, 0xffffff, 0x1f6fd1, 0x2c2c2c, 0xbfc5cc, 0xffc928, 0x2fa84f, 0xff7a1a, 0x7b4bd6, 0x18a5a0];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // (dx, dz) : +x, -x, +z, -z
const PETIT = innerWidth < 700;

let grille = { C: 5, R: 5 };
let monde, plateau, voitures = [], coeurs = 3, niveau = stock.lire('route-niveau', 1), occupe = false;
let mode = stock.lire('route-mode', 'trankil'); // 'trankil' | 'probleme'
const KLAXONS = () => (mode === 'trankil' ? 5 : 3);
let score = 0, serie = 0, meilleureSerie = 0, sansKlaxon = true, record = stock.lire('route-record', 0);

monde = creerMonde({
  soleil: { elevation: 38, azimut: 235, intensite: 2.5 },
  ombre: { taille: 12 },
  brouillard: { couleur: 0xbfe0f2, pres: 70, loin: 260 },
  cadrer(cam, ratio) {
    const w = grille.C * CASE + 3, d = grille.R * CASE + 3;
    if (ratio < 1) {
      const dist = Math.max(d * 1.15, (w / ratio) * 1.22) + 3;
      cam.position.set(0, dist * 0.74, dist * 0.74);
      cam.lookAt(0, 0, 0.3);
    } else {
      // paysage : on recule et on baisse la caméra pour voir la falaise et la mer
      const dist = d * 1.55 + 5;
      cam.position.set(0, dist * 0.6, dist * 0.88);
      cam.lookAt(0, 0.5, -1.2);
    }
  },
});
const { scene } = monde;

// ---------- Décor : falaise derrière, enrochement et océan devant ----------
const mer = ocean(500); mer.position.set(0, -1.4, 255); scene.add(mer);
monde.chaque((dt, t) => mer.maj(t));
const roc = falaise(200, 38); roc.position.set(0, -1, -15); scene.add(roc);
const accotement = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 5), new THREE.MeshStandardMaterial({ color: 0x6a655d, roughness: 1 }));
accotement.position.set(0, -0.5, -12.5); accotement.receiveShadow = true; scene.add(accotement);
const route = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 20), new THREE.MeshStandardMaterial({ map: texAsphalte([40, 5]), roughness: 0.92 }));
route.position.set(0, -0.52, 0); route.receiveShadow = true; scene.add(route);
// filets de protection contre les chutes de pierres
const matPoteau = new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.4 });
const filet = new THREE.Mesh(new THREE.PlaneGeometry(200, 5), new THREE.MeshStandardMaterial({ color: 0x9aa3a8, transparent: true, opacity: 0.25, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }));
filet.position.set(0, 2, -13.6);
for (let x = -90; x < 90; x += 3.5) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5, 6), matPoteau);
  p.position.set(x, 2, -13.5); p.castShadow = true; scene.add(p);
}
// séparateur béton et enrochement côté mer
const glissiere = new THREE.Mesh(new THREE.BoxGeometry(200, 0.7, 0.5), new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.9 }));
glissiere.position.set(0, 0.3, 10.3); glissiere.castShadow = glissiere.receiveShadow = true; scene.add(glissiere);
for (let x = -60; x < 60; x += 1.5) { const g = galet(0.9 + Math.random() * 0.6); g.position.set(x, -0.9 + Math.random() * 0.5, 12 + Math.random() * 2.5); g.rotation.y = Math.random() * 6; scene.add(g); }
for (const x of [-26, -15, 17, 29]) { const c = cocotier(6 + Math.random() * 2, 0.5); c.position.set(x, 0, -11.5); scene.add(c); }
const oiseaux = [payanke(), payanke()];
oiseaux.forEach(o => { scene.add(o); o.scale.setScalar(0.9); });
monde.chaque((dt, t) => oiseaux.forEach((o, i) => {
  const a = t * 0.25 + i * Math.PI;
  o.position.set(Math.cos(a) * 12, 7 + i * 2 + Math.sin(t) * 0.5, -6 + Math.sin(a) * 5);
  o.rotation.y = -a; o.rotation.z = 0.25; o.maj(t + i);
}));

// ---------- KwFX : le moteur d'effets de Kwélafé ----------
let fx = null, IA = null;
const ecranDe = (cible, dy = 1.2) => {
  try {
    const v = new THREE.Vector3();
    if (cible && cible.isObject3D) cible.getWorldPosition(v); else if (cible) v.copy(cible);
    v.y += dy; return monde.versEcran(v);
  } catch (e) { return null; }
};
/** un événement KwFX placé à l'écran sur un objet 3D ; un effet raté ne bloque jamais le jeu */
function E(type, cible, opts) {
  if (!fx) return null;
  try { const pt = cible ? ecranDe(cible) : null; fx.regler({ sons: son.actif() }); return fx.evenement(type, Object.assign(pt ? { x: pt.x, y: pt.y } : {}, opts || {})); } catch (e) { return null; }
}
function J(nom, cible, opts) {
  if (!fx) return;
  try { const pt = cible ? ecranDe(cible, 1.0) : null; fx.joue(nom, Object.assign(pt ? { x: pt.x, y: pt.y } : {}, opts || {})); } catch (e) { /* rien */ }
}
function SON(nom) { try { if (fx && son.actif()) fx.son(nom); } catch (e) { /* rien */ } }
function demarrerFx() {
  if (fx || !window.KwFX) return;
  try {
    fx = KwFX.init({
      theme: 'reunion', public: 'enfant', mode, support: 'web', manga: 1, jeu: 'route-littoral',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['combo', 'pepite', 'niveau', 'record', 'presque', 'letchi', 'bonus', 'impact', 'vent', 'oiseau', 'victoire'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      dprMax: Math.min(2, PETIT ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '15';
  } catch (e) { fx = null; }
  try { // iakwfx : l'IA spécialiste du jeu vidéo veille sur la qualité (boutons, fluidité)
    if (fx && fx.iakwfx) {
      IA = fx.iakwfx({ jeu: 'route-littoral', renderer: monde.renderer });
      if (window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) IA.maitre({ auto: true, journal: false, score: () => score, sans: ['relanceCreux', 'etincelleSurprise'] });
    }
  } catch (e) { IA = null; }
}

// ---------- Un jour sur la route : matin, midi, après-midi, coucher de soleil, nuit étoilée ----------
const PHASES = [
  { nom: 'Plein soleil', elev: 52, azi: 200, lum: 0xfff0d0, inten: 2.7, fog: 0xbfe0f2, expo: 0.95, env: 0.6, nuit: 0, ciel: [52, 200] },
  { nom: 'Après-midi', elev: 30, azi: 235, lum: 0xffe0b0, inten: 2.5, fog: 0xc8e3f2, expo: 0.95, env: 0.6, nuit: 0, ciel: [30, 235] },
  { nom: 'Coucher de soleil', elev: 5, azi: 262, lum: 0xff8a4a, inten: 2.0, fog: 0xf0a070, expo: 1.0, env: 0.45, nuit: 0.2, ciel: [3, 262] },
  { nom: 'La nuit tombe sur l\'océan', elev: 35, azi: 130, lum: 0x9db4ff, inten: 0.8, fog: 0x16233f, expo: 1.1, env: 0.22, nuit: 1, ciel: [-6, 262] },
  { nom: 'Matin sur le Littoral', elev: 20, azi: 95, lum: 0xffd2a8, inten: 2.4, fog: 0xf4d9c8, expo: 0.95, env: 0.5, nuit: 0, ciel: [20, 95] },
];
let phaseActuelle = null;
const etat = { elev: 38, azi: 235, inten: 2.5, expo: 0.95, env: 0.6, nuit: 0, cielElev: 38, cielAzi: 235 };
const couleurLum = new THREE.Color(0xffe0b0), couleurFog = new THREE.Color(0xbfe0f2);
const dirTmp = new THREE.Vector3();
function poserSoleil() {
  dirTmp.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - etat.elev), THREE.MathUtils.degToRad(etat.azi));
  monde.soleil.position.copy(dirTmp).multiplyScalar(60); monde.soleil.intensity = etat.inten; monde.soleil.color.copy(couleurLum);
  monde.contour.intensity = 0.9 - 0.5 * etat.nuit;
  dirTmp.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - etat.cielElev), THREE.MathUtils.degToRad(etat.cielAzi));
  if (monde.ciel && monde.ciel.material.uniforms.sunPosition) monde.ciel.material.uniforms.sunPosition.value.copy(dirTmp);
  if (scene.fog) scene.fog.color.copy(couleurFog);
  monde.renderer.toneMappingExposure = etat.expo; scene.environmentIntensity = etat.env;
  etoilesCiel.material.opacity = Math.max(0, (etat.nuit - 0.35) / 0.65); etoilesCiel.visible = etoilesCiel.material.opacity > 0.01;
  lune.material.opacity = etoilesCiel.material.opacity; lune.visible = etoilesCiel.visible;
  phares.forEach(p => { p.visible = etat.nuit > 0.12; p.userData.k = etat.nuit; });
  lueur.opacity = 0.5 * Math.min(1, etat.nuit * 1.4);
}
// étoiles et lune (au-dessus de l'océan) : visibles seulement la nuit
const etoilesCiel = (() => {
  const n = 360, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, h = 0.08 + Math.random() * 0.92, r = 3200;
    pos[i * 3] = Math.cos(a) * Math.sqrt(1 - h * h) * r; pos[i * 3 + 1] = h * r; pos[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - h * h) * r;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 11, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  p.visible = false; p.renderOrder = -1; scene.add(p); return p;
})();
const lune = (() => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, fog: false, toneMapped: false }));
  m.position.setFromSphericalCoords(3000, THREE.MathUtils.degToRad(90 - 24), THREE.MathUtils.degToRad(215)); m.visible = false; scene.add(m); return m;
})();
// phares des voitures (visibles au coucher et la nuit) : deux lampes et une lueur sur la chaussée
const geoLampe = new THREE.SphereGeometry(0.07, 8, 6); geoLampe.userData.garder = true;
const matLampe = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.1), toneMapped: false }); matLampe.userData.garder = true;
const texLueur = toile(128, 64, (c, w, h) => {
  // lueur douce en cône : forte près du phare, nulle sur les bords (aucun bord dur)
  const im = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / (w - 1), v = Math.abs(y / (h - 1) - 0.5) * 2;
    const large = 0.12 + 0.88 * u, a = Math.max(0, 1 - v / large) * Math.pow(1 - u, 1.6);
    const i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 240; im.data[i + 2] = 190; im.data[i + 3] = Math.round(255 * a * a);
  }
  c.putImageData(im, 0, 0);
});
const matLueur = new THREE.MeshBasicMaterial({ map: texLueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, fog: false });
matLueur.userData.garder = true; texLueur.userData.garder = true;
const geoLueur = new THREE.PlaneGeometry(2.4, 1.3); geoLueur.userData.garder = true;
const lueur = matLueur;
const phares = [];
function ajouterPhares(obj) {
  const g = new THREE.Group();
  for (const z of [-0.3, 0.3]) { const l = new THREE.Mesh(geoLampe, matLampe); l.position.set(1.03, 0.5, z); g.add(l); }
  const sol = new THREE.Mesh(geoLueur, matLueur); sol.rotation.x = -Math.PI / 2; sol.position.set(2.2, 0.04, 0); g.add(sol);
  g.visible = etat.nuit > 0.12; obj.add(g); phares.push(g);
  obj.userData.phares = g;
}
function appliquerPhase(ph, instant) {
  const de = Object.assign({}, etat), cLum = couleurLum.clone(), cFog = couleurFog.clone();
  const versLum = new THREE.Color(ph.lum), versFog = new THREE.Color(ph.fog);
  const poser = k => {
    for (const c of ['elev', 'azi', 'inten', 'expo', 'env', 'nuit']) etat[c] = de[c] + (ph[c] - de[c]) * k;
    etat.cielElev = de.cielElev + (ph.ciel[0] - de.cielElev) * k; etat.cielAzi = de.cielAzi + (ph.ciel[1] - de.cielAzi) * k;
    couleurLum.copy(cLum).lerp(versLum, k); couleurFog.copy(cFog).lerp(versFog, k);
    poserSoleil();
  };
  if (instant) poser(1); else anime(2.2, poser, ease.douce);
}
function meteoDuNiveau(n) { return n % 4 === 3 ? 'pluie' : n % 6 === 0 ? 'ventFort' : 'alize'; }
function lancerAmbiance(n) {
  const ph = PHASES[(n - 1) % PHASES.length];
  if (ph !== phaseActuelle) { phaseActuelle = ph; appliquerPhase(ph, n === niveau && !voitures.length); }
  if (fx && fx.meteo) {
    const m = meteoDuNiveau(n);
    try { fx.meteo(m, { force: m === 'pluie' ? 0.55 : m === 'ventFort' ? 0.4 : PETIT ? 0.18 : 0.28, vitre: false }); } catch (e) { /* rien */ }
    if (m === 'pluie') ui.bulle('Avalasse sur la route !', '#bfe3ff'); else if (m === 'ventFort') ui.bulle('Coup de vent !', '#e8f4ff');
  }
}

// ---------- La houle éclabousse l'enrochement ; des pierres tombent sur les filets ----------
let houleT = 3, caillouT = hasard(8, 14);
function eclaboussure() {
  const demi = Math.max(grille.C * CASE * 0.5 + 5, 11);
  const x = hasard(-demi, demi);
  monde.particules.jet(new THREE.Vector3(x, 0.2, 11.6), 0xffffff, { n: 22, vitesse: 4.2, haut: 1.8, gravite: 8, vie: 1.1, taille: 0.1, dispersion: 0.8, eclat: 1.2 });
  monde.particules.jet(new THREE.Vector3(x, 0.4, 11.4), 0xcfeaff, { n: 12, vitesse: 2.4, haut: 2.2, gravite: 5, vie: 1.4, taille: 0.06, dispersion: 0.5, eclat: 1.4 });
}
function chutePierre() {
  const demi = Math.max(grille.C * CASE * 0.5 + 4, 9);
  const x = hasard(-demi, demi);
  const g = galet(0.35 + Math.random() * 0.3); g.position.set(x, 15, -18); scene.add(g);
  const impact = new THREE.Vector3(x, 1.4, -13.2);
  anime(0.85, k => { g.position.set(x, 15 + (impact.y - 15) * k, -18 + (impact.z + 18) * k); g.rotation.x += 0.35; g.rotation.z += 0.2; }, ease.entree).then(() => {
    monde.particules.jet(impact, 0x9a9388, { n: 20, vitesse: 2.6, gravite: 3, vie: 1.1, taille: 0.14, dispersion: 0.4, frein: 1.4 });
    J('poussiere', impact, { intensite: 0.4 }); SON('impact');
    anime(0.5, k => { g.position.set(x + 0.4 * k, impact.y - 1.9 * ease.entree(k), impact.z + 1.1 * k); g.rotation.x += 0.2; }).then(() => scene.remove(g));
  });
}
monde.chaque(dt => {
  if (occupe && !voitures.length) return;
  houleT -= dt; if (houleT <= 0) { houleT = hasard(3.5, 7.5); eclaboussure(); }
  caillouT -= dt; if (caillouT <= 0) { caillouT = mode === 'probleme' ? hasard(5, 10) : hasard(11, 20); chutePierre(); }
  // phares : une petite scintillation naturelle
  for (const g of phares) if (g.visible) g.children.forEach((c, i) => { if (i < 2) c.scale.setScalar(1 + Math.sin(monde.temps() * 9 + i) * 0.04); });
});

// ---------- Flèche peinte sur le toit ----------
const texFleche = toile(128, 128, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#10204a'; c.lineWidth = 8; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(118, 64); c.lineTo(70, 18); c.lineTo(70, 44); c.lineTo(12, 44); c.lineTo(12, 84); c.lineTo(70, 84); c.lineTo(70, 110); c.closePath();
  c.stroke(); c.fill();
});
const matFleche = new THREE.MeshBasicMaterial({ map: texFleche, transparent: true, depthWrite: false });

// ---------- Plateau ----------
function versMonde(c, r) { return new THREE.Vector3((c - (grille.C - 1) / 2) * CASE, 0, (r - (grille.R - 1) / 2) * CASE); }

function construirePlateau() {
  if (plateau) scene.remove(plateau);
  plateau = new THREE.Group();
  const w = grille.C * CASE, d = grille.R * CASE;
  const tex = toile(512, 512, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.setLineDash([22, 18]);
    for (let i = 1; i < grille.C; i++) { const x = (i / grille.C) * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let i = 1; i < grille.R; i++) { const y = (i / grille.R) * H; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.setLineDash([]); c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
  });
  const marquage = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  marquage.rotation.x = -Math.PI / 2; marquage.position.y = 0.005; plateau.add(marquage);
  scene.add(plateau);
}

function cellules(v) { const [dx, dz] = DIRS[v.dir]; return [[v.c, v.r], [v.c - dx, v.r - dz]]; }
function grilleOccupation(liste) {
  const g = new Map();
  for (const v of liste) if (!v.parti) for (const [c, r] of cellules(v)) g.set(c + ',' + r, v);
  return g;
}
/** distance libre devant une voiture (Infinity si elle peut sortir) */
function cheminLibre(v, liste) {
  const g = grilleOccupation(liste);
  const [dx, dz] = DIRS[v.dir];
  let c = v.c + dx, r = v.r + dz, pas = 0;
  while (c >= 0 && c < grille.C && r >= 0 && r < grille.R) {
    const o = g.get(c + ',' + r);
    if (o && o !== v) return pas;
    c += dx; r += dz; pas++;
  }
  return Infinity;
}

function generer(n) {
  for (let essai = 0; essai < 400; essai++) {
    const liste = [];
    let tentatives = 0;
    while (liste.length < n && tentatives++ < 600) {
      const dir = Math.floor(Math.random() * 4), [dx, dz] = DIRS[dir];
      const c = Math.floor(Math.random() * grille.C), r = Math.floor(Math.random() * grille.R);
      const tc = c - dx, tr = r - dz;
      if (tc < 0 || tc >= grille.C || tr < 0 || tr >= grille.R) continue;
      const g = grilleOccupation(liste);
      if (g.has(c + ',' + r) || g.has(tc + ',' + tr)) continue;
      liste.push({ c, r, dir });
    }
    if (liste.length < n) continue;
    // vérifie qu'une solution existe (on retire tant qu'une voiture peut sortir)
    const copie = liste.map(v => ({ ...v })); let progres = true;
    while (progres) { progres = false; for (const v of copie) if (!v.parti && cheminLibre(v, copie) === Infinity) { v.parti = true; progres = true; } }
    const libresDebut = liste.filter(v => cheminLibre(v, liste) === Infinity).length;
    if (copie.every(v => v.parti) && libresDebut <= Math.max(2, n * 0.35)) return liste;
  }
  return null;
}

function parametresNiveau(n) {
  const C = Math.min(4 + Math.ceil(n / 2), 8), R = Math.min(5 + Math.ceil(n / 2), 9);
  const nb = Math.min(Math.round(C * R * (0.22 + Math.min(n, 12) * 0.022)), 26);
  return { C, R, nb };
}

const majKlaxons = () => ui.maj('coeurs', coeurs > 0 ? '♥'.repeat(coeurs) : '0');
const majScore = () => ui.maj('score', score);
function lancerNiveau() {
  voitures.forEach(v => scene.remove(v.obj)); voitures = [];
  phares.length = 0;
  const p = parametresNiveau(niveau);
  grille = { C: p.C, R: p.R };
  monde.redimensionner();
  construirePlateau();
  const liste = generer(p.nb) || generer(p.nb - 3);
  coeurs = KLAXONS(); occupe = false; sansKlaxon = true; idle = 0; indiceT = 0;
  lancerAmbiance(niveau);
  liste.forEach((v, i) => {
    const col = choisir(COULEURS), obj = voiture(col);
    obj.scale.setScalar(1.13);
    const fleche = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), matFleche);
    fleche.rotation.x = -Math.PI / 2; fleche.position.set(-0.15, 1.06, 0); obj.add(fleche);
    ajouterPhares(obj);
    const [dx, dz] = DIRS[v.dir];
    obj.rotation.y = Math.atan2(-dz, dx);
    const centre = versMonde(v.c - dx / 2, v.r - dz / 2);
    obj.position.copy(centre).add(new THREE.Vector3(0, 6, 0));
    obj.traverse(m => { m.userData.voiture = v; });
    scene.add(obj);
    v.obj = obj; v.centre = centre; v.couleur = col;
    voitures.push(v);
    // arrivée en cascade : une petite poussière à chaque pose
    setTimeout(() => anime(0.45, k => { obj.position.y = 6 * (1 - k); }, ease.rebond).then(() => {
      monde.particules.jet(centre.clone().setY(0.1), 0xd8d4cc, { n: 4, vitesse: 1, gravite: 0.5, vie: 0.5, taille: 0.1, dispersion: 0.6 });
    }), i * 45);
  });
  setTimeout(() => E('debut'), 80);
  ui.maj('niveau', duel ? `${niveau} · manche ${manches.n + 1}` : niveau); majKlaxons(); majScore();
  ui.maj('reste', voitures.length);
  afficherRival(duel); if (duel) lancerRival(); else rival = null;
}

// ---------- Indice doux : si le joueur hésite, une voiture libre respire et brille ----------
let idle = 0, indiceT = 0;
function voituresLibres() { return voitures.filter(v => !v.parti && !v.bouge && cheminLibre(v, voitures) === Infinity); }
function indice() {
  const l = voituresLibres(); if (!l.length) return;
  const v = choisir(l), o = v.obj;
  anime(0.7, k => { const s = 1.13 + 0.14 * Math.sin(k * Math.PI); o.scale.setScalar(s); }, ease.lin);
  J('anneau', o, { couleur: '#ffe9a8', intensite: 0.6 });
  J('etincelles', o, { intensite: 0.35 });
}
monde.chaque(dt => {
  if (occupe || !voitures.length) return;
  idle += dt;
  const seuil = mode === 'trankil' ? 6 : 13;
  if (idle > seuil) { indiceT -= dt; if (indiceT <= 0) { indiceT = 4.5; indice(); } }
});
addEventListener('pointerdown', () => { idle = 0; indiceT = 0; }, true);

// ---------- Toucher une voiture ----------
const coulHex = v => '#' + new THREE.Color(v.couleur != null ? v.couleur : 0xffc928).getHexString();
monde.renderer.domElement.addEventListener('pointerdown', async e => {
  if (occupe) return;
  const hit = monde.toucher(e, voitures.filter(v => !v.parti).map(v => v.obj));
  if (!hit) return;
  const v = hit.object.userData.voiture;
  if (!v || v.parti || v.bouge) return;
  const libre = cheminLibre(v, voitures);
  const [dx, dz] = DIRS[v.dir];
  const dirV = new THREE.Vector3(dx, 0, dz);
  v.bouge = true;
  if (libre === Infinity) {
    son.moteur();
    v.parti = true;
    serie++; meilleureSerie = Math.max(meilleureSerie, serie);
    const mult = Math.min(5, 1 + Math.floor(serie / 3));
    const gain = 10 * mult; score += gain; majScore();
    ui.maj('reste', voitures.filter(x => !x.parti).length);
    const depart = v.obj.position.clone();
    const distance = (Math.max(grille.C, grille.R) + 6) * CASE;
    E('bonne', v.obj, { points: gain, couleur: coulHex(v) });
    if (serie >= 3 && serie % 3 === 0) { E('combo', v.obj, { n: Math.min(6, serie / 3 + 1 | 0) }); }
    if (serie >= 2 && Math.random() < 0.6) J('onomatopee', v.obj, { texte: choisir(['VROUM !', 'VRRR !', 'FIOUu !!!']) });
    // le pot d'échappement fume au démarrage
    monde.particules.jet(depart.clone().add(dirV.clone().multiplyScalar(-1.2)).setY(0.3), 0xd8d8d8, { n: 10, vitesse: 1.2, gravite: -1, vie: 0.8, taille: 0.12 });
    let derniere = 0;
    await anime(0.75, k => {
      v.obj.position.copy(depart).addScaledVector(dirV, distance * k);
      if (k - derniere > 0.07 && k < 0.8) { derniere = k; monde.particules.jet(v.obj.position.clone().addScaledVector(dirV, -1.1).setY(0.25), 0xeeeeee, { n: 2, vitesse: 0.8, gravite: -0.6, vie: 0.6, taille: 0.1 }); }
    }, ease.entree);
    scene.remove(v.obj);
    if (voitures.every(x => x.parti)) { if (duel) finManche(true); else victoire(); }
  } else {
    son.klaxon();
    serie = 0; sansKlaxon = false;
    const depart = v.obj.position.clone();
    const avance = libre * CASE + 0.25;
    await anime(0.16 + libre * 0.05, k => { v.obj.position.copy(depart).addScaledVector(dirV, avance * k); }, ease.entree);
    const choc = v.obj.position.clone().addScaledVector(dirV, 1.1).setY(0.8);
    monde.particules.jet(choc, 0xffc928, { n: 14, vitesse: 3, vie: 0.4, eclat: 2 });
    J('onomatopee', v.obj, { texte: 'TUUUT !' });
    await anime(0.3, k => { v.obj.position.copy(depart).addScaledVector(dirV, avance * (1 - k)); }, ease.sortie);
    coeurs--; majKlaxons();
    son.erreur();
    if (coeurs === 1) E('presque', v.obj); // dernier klaxon : on garde la tête froide
    else E('erreur', v.obj);
    if (coeurs <= 0) { E('erreur', v.obj, { grave: true }); if (duel) finManche(false, 'klaxon'); else defaite(); }
  }
  v.bouge = false;
});

// ---------- Duel contre Ti Zan : une course pour libérer la route (3 manches, la première à 2 gagne) ----------
// Ti Zan débloque sa propre route en même temps que toi, une voiture à la fois. Si tu finis avant lui, la manche est à toi ;
// s'il finit avant toi, ou si tu fais trop de klaxons, elle est à Ti Zan.
let duel = false, manches = { toi: 0, rival: 0, n: 0 }, niveauSolo = niveau, rival = null;
function afficherRival(v) { const b = ui.valeurs.tizan && ui.valeurs.tizan.parentElement; if (b) b.style.display = v ? '' : 'none'; }
function lancerRival() {
  const base = Math.max(1.8, 3.2 - niveau * 0.08);
  rival = { reste: voitures.length, base, delai: base * hasard(0.9, 1.25) };
  ui.maj('tizan', rival.reste);
}
monde.chaque(dt => {
  if (!duel || !rival || occupe || !voitures.length) return;
  rival.delai -= dt;
  if (rival.delai > 0) return;
  rival.reste--; rival.delai = rival.base * hasard(0.8, 1.25); ui.maj('tizan', rival.reste);
  if (rival.reste <= 0) finManche(false, 'course');
});
function demarrerDuel() {
  if (!duel) niveauSolo = niveau;
  duel = true; mode = 'probleme';
  niveau = Math.min(12, Math.max(3, niveauSolo));
  manches = { toi: 0, rival: 0, n: 0 };
  try { if (fx) fx.regler({ mode }); } catch (e) { /* rien */ }
  score = 0; serie = 0; lancerNiveau();
}
function quitterDuel() { duel = false; rival = null; niveau = niveauSolo; afficherRival(false); }
async function finManche(gagne, cause) {
  if (occupe) return;
  occupe = true; rival = null;
  manches.n++; if (gagne) manches.toi++; else manches.rival++;
  if (gagne) {
    son.victoire(); monde.particules.confettis(new THREE.Vector3(0, 2, 0), 70);
    const bonus = 30 + niveau * 3 + (sansKlaxon ? 20 : 0); score += bonus; majScore(); E('niveau', null, { niveau, transition: true });
  } else E('defaite');
  const bilan = `Toi ${manches.toi} · Ti Zan ${manches.rival}`;
  const decide = manches.toi >= 2 || manches.rival >= 2;
  if (!decide) {
    await ui.ecran({
      titre: gagne ? 'Manche pour toi !' : 'Manche pour Ti Zan', sousTitre: bilan,
      texte: gagne ? 'Tu as libéré la route avant Ti Zan. Encore une manche !' : (cause === 'klaxon' ? 'Trop de coups de klaxon : Ti Zan en profite. Regarde bien les flèches !' : 'Ti Zan a libéré sa route avant toi. À toi de jouer plus vite !'),
      boutons: [{ id: 'ok', texte: 'Manche suivante' }],
    });
    lancerNiveau(); return;
  }
  const vainqueur = manches.toi >= 2;
  let nouveau = false;
  if (score > record) { record = score; stock.ecrire('route-record', record); nouveau = true; }
  if (vainqueur) stock.ecrire('route-duels', stock.lire('route-duels', 0) + 1);
  try { if (fx) fx.finPartie(score); } catch (e) { /* rien */ }
  if (vainqueur) { E('record'); }
  const gagnes = stock.lire('route-duels', 0);
  const choix = await ui.ecran({
    titre: vainqueur ? 'Duel gagné !' : 'Duel perdu…', sousTitre: bilan,
    etoiles: vainqueur ? (manches.rival === 0 ? 3 : 2) : null,
    texte: `${vainqueur ? 'Bravo, tu as battu Ti Zan sur la route du Littoral !' : 'Ti Zan est plus rapide cette fois. Revanche ?'} Score : ${score}${nouveau ? ' (nouveau record !)' : ''}.${gagnes ? ` Duels gagnés : ${gagnes}.` : ''}`,
    boutons: [{ id: 'revanche', texte: 'Revanche' }, { id: 'menu', texte: 'Menu' }],
  });
  if (choix === 'revanche') { demarrerDuel(); return; }
  quitterDuel(); score = 0; serie = 0; await menuPrincipal();
}

async function victoire() {
  occupe = true; son.victoire();
  const bonus = sansKlaxon ? 50 + niveau * 5 : 0;
  if (bonus) { score += bonus; majScore(); }
  monde.particules.confettis(new THREE.Vector3(0, 2, 0), 90);
  if (bonus) { E('pepite'); ui.bulle(`Route libre sans klaxon ! +${bonus}`, '#ffe9a8'); }
  E('niveau', null, { niveau, transition: true });
  const etoiles = etoilesPour(coeurs, Math.ceil(KLAXONS() * 0.6), KLAXONS(), false);
  niveau++; stock.ecrire('route-niveau', niveau);
  if (score > record) { record = score; stock.ecrire('route-record', record); E('record'); }
  await ui.ecran({ titre: 'Route libre !', sousTitre: `Niveau ${niveau - 1} réussi`, etoiles, texte: `Tout le monde roule enfin vers La Possession. Score : ${score}. Meilleure série : ${meilleureSerie}.`, boutons: [{ id: 'ok', texte: 'Niveau suivant' }], letchis: { etoiles, mode: mode === 'trankil' ? 'trankil' : 'probleme' } });
  lancerNiveau();
}
async function defaite() {
  occupe = true; E('defaite');
  let nouveau = false;
  if (score > record) { record = score; stock.ecrire('route-record', record); nouveau = true; }
  try { if (fx) fx.finPartie(score); } catch (e) { /* rien */ }
  await ui.ecran({
    titre: 'Gros bouchon…',
    texte: `${mode === 'trankil' ? 'Cinq' : 'Trois'} coups de klaxon, ça fait beaucoup ! Regarde bien les flèches avant de toucher une voiture. Score : ${score}${nouveau ? ' (nouveau record !)' : ` · record : ${record}`}.`,
    boutons: [{ id: 'ok', texte: 'Réessayer' }],
  });
  score = 0; serie = 0; lancerNiveau();
}

// ---------- Démarrage ----------
ui.init({ titre: 'Route du Littoral' });
ui.stat('niveau', 'Niveau', niveau);
ui.stat('reste', 'Voitures', 0);
ui.stat('coeurs', 'Klaxons', '♥♥♥');
ui.stat('score', 'Score', 0);
ui.stat('tizan', 'Ti Zan', 0);
afficherRival(false);
son.ambiance('mer');
demarrerFx();
lancerNiveau();
ui.chargementFini();
async function menuPrincipal() {
  const gagnes = stock.lire('route-duels', 0);
  const choix = await ui.ecran({
    titre: 'Route du Littoral', sousTitre: 'Libère la route entre Saint-Denis et La Possession',
    texte: 'Touche une voiture : si la voie est libre, elle part. Sinon elle klaxonne et tu perds un cœur. Enchaîne les départs sans klaxon !',
    info: 'Duel : libère ta route avant Ti Zan, en 3 manches' + (gagnes ? ` · ${gagnes} duel${gagnes > 1 ? 's' : ''} gagné${gagnes > 1 ? 's' : ''}` : ''),
    boutons: [{ id: 'trankil', texte: 'Mi vé zoué trankil' }, { id: 'probleme', texte: 'Mi rode problèm' }, { id: 'duel', texte: '🥊 Duel contre Ti Zan' }],
  });
  if (choix === 'duel') { demarrerDuel(); return; }
  duel = false; afficherRival(false);
  mode = choix === 'probleme' ? 'probleme' : 'trankil'; stock.ecrire('route-mode', mode);
  try { if (fx) fx.regler({ mode }); } catch (e) { /* rien */ }
  score = 0; serie = 0; lancerNiveau();
}
menuPrincipal();
if (new URLSearchParams(location.search).has('debug')) window.__route = { monde, fx: () => fx, voitures: () => voitures, lancerNiveau, appliquerPhase, PHASES, set: (n) => { niveau = n; lancerNiveau(); }, eclaboussure, chutePierre, indice, cheminLibre, etat };
