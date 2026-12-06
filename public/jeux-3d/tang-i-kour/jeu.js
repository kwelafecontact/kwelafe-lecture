// =====================================================================
// TANG I KOUR - course sans fin façon « Subway Surfers » (refonte déc. 2026)
// Le tangue court sur le chemin entre les champs de cannes. Il change de voie,
// saute par-dessus les galets, se faufile sous les branches, évite les voitures
// et ramasse les letchis.
// Deux modes : « Mi vé zoué trankil » (3 vies, vitesse douce) et
// « Mi rode problèm » (2 vies, vitesse qui grimpe, voitures qui foncent, rafales, points × 1,5).
// Le paysage change avec la distance : plein soleil, fin d'après-midi, averse tropicale, nuit.
// Les effets, sons et séries passent par le moteur KwFX. Les letchis sont gérés par le module commun
// (étoiles de fin de partie envoyées au serveur).
// =====================================================================
import { THREE, creerMonde, anime, son, ui, stock, choisir, hasard, attendre, melanger, surAppui } from '../commun/kwelafe.js';
import { tangue, champCannes, cocotier, kaz, flamboyant, bananier, galet, voiture, letchi, vanille, montagnes, piton, texAsphalte, texHerbe, ombrer } from '../commun/decor.js';

const VOIE = 1.7, SEGMENT = 40, NB_SEGMENTS = 4;
const ECHELLE_HEROS = 1.15;

// ---------- Les deux modes ----------
const MODES = {
  trankil: { nom: 'Mi vé zoué trankil', v0: 10, vmax: 18, pente: 120, vies: 3, mult: 1, ecart: 1.25, hautDe: 300, rafale: false, vitesseVoitures: 0 },
  probleme: { nom: 'Mi rode problèm', v0: 12.5, vmax: 27, pente: 70, vies: 2, mult: 1.5, ecart: 0.95, hautDe: 150, rafale: true, vitesseVoitures: 6 },
};
let mode = stock.lire('tang-mode', 'trankil'); if (!MODES[mode]) mode = 'trankil';
const M = () => MODES[mode];
const cleRecord = m => 'tang-meilleur-' + m;
const record = m => stock.lire(cleRecord(m), m === 'trankil' ? stock.lire('tang-meilleur', 0) : 0);

// ---------- Les moments de la journée ----------
const BIOMES = [
  { nom: 'Plein soleil',       fog: 0xbcd9ea, sol: 0xffe0b0, solI: 2.5, elev: 35, expo: 0.95, env: 0.6,  pluie: 0 },
  { nom: 'Fin d’après-midi',   fog: 0xf0c394, sol: 0xffa862, solI: 2.2, elev: 11, expo: 0.95, env: 0.5,  pluie: 0 },
  { nom: 'Averse tropicale',   fog: 0x8fa0aa, sol: 0xb9c5cd, solI: 1.0, elev: 28, expo: 0.85, env: 0.45, pluie: 1 },
  { nom: 'Nuit sur les cannes', fog: 0x0d1b3a, sol: 0x86a6ea, solI: 0.6, elev: -3, expo: 0.62, env: 0.2,  pluie: 0 },
];
const LONGUEUR_BIOME = 500;

// ---------- Faits sur le tangue (écran de fin) ----------
const FAITS = [
  'Le tangue (Tenrec ecaudatus) est un petit mammifère originaire de Madagascar, installé à La Réunion.',
  'En créole réunionnais, on dit « tang » ou « tangue ».',
  'Les jeunes tangues ont des piquants sur le dos ; l’adulte en garde moins.',
  'Le tangue sort surtout à la tombée de la nuit, au bord des chemins et des champs.',
  'Dans la saison fraîche, le tangue peut rester engourdi dans son terrier pendant des mois.',
  'Le tangue a un museau pointu qui lui sert à fouiller le sol pour trouver des insectes et des vers.',
];

// ---------- Défi du jour (le même pour tout le monde, il change chaque jour) ----------
const DEFIS = [
  { txt: 'Ramasse 40 letchis dans une partie', ok: s => s.letchis >= 40 },
  { txt: 'Cours 800 m dans une partie', ok: s => s.distance >= 800 },
  { txt: 'Faufile-toi 4 fois sous les branches', ok: s => s.faufilages >= 4 },
  { txt: 'Atteins une série de 15 letchis', ok: s => s.serieMax >= 15 },
  { txt: 'Cours 400 m sans perdre une seule vie', ok: s => s.distance >= 400 && s.pertes === 0 },
  { txt: 'Ramasse 2 gousses de vanille', ok: s => s.vanilles >= 2 },
  { txt: 'Attrape un aimant et un bouclier dans la même partie', ok: s => s.aimants >= 1 && s.boucliers >= 1 },
];
const jourCourant = () => Math.floor(Date.now() / 86400000);
const defiDuJour = () => DEFIS[jourCourant() % DEFIS.length];

// ---------- Effets KwFX ----------
let fx = null;
function E(type, opts) { if (!fx) return null; try { fx.regler({ sons: son.actif() }); return fx.evenement(type, opts); } catch (e) { return null; } }
function demarrerFx() {
  if (!window.KwFX) return;
  if (fx) { try { fx.regler({ mode }); } catch (e) { /* rien */ } return; }
  try {
    fx = KwFX.init({
      theme: 'reunion', public: 'enfant', mode, support: 'web', manga: 1, jeu: 'tang-i-kour',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['pepite', 'niveau', 'record', 'presque', 'victoire', 'defaite'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '5';
  } catch (e) { fx = null; }
}

// ---------- Le monde ----------
let baseFov = 52;
const camBase = new THREE.Vector3();
const monde = creerMonde({
  soleil: { elevation: 35, azimut: 160, intensite: 2.5 },
  ombre: { taille: 14, centre: new THREE.Vector3(0, 0, -6) },
  brouillard: { couleur: 0xbcd9ea, pres: 70, loin: 170 },
  cadrer(cam, ratio) {
    const portrait = ratio < 1;
    baseFov = portrait ? 62 : 52;
    cam.fov = baseFov;
    cam.position.set(0, portrait ? 3.6 : 3.2, portrait ? 6.8 : 6.2);
    cam.lookAt(0, 1.0, -5);
    camBase.copy(cam.position);
  },
});
const { scene, camera } = monde;

// ---------- Décor qui défile ----------
const fond = new THREE.Group(); scene.add(fond);
const m1 = montagnes(400, 60, 5); m1.position.set(0, -1, -180); fond.add(m1);
const pt = piton(60, 22, true); pt.position.set(70, -2, -150); fond.add(pt);
const segments = [];
const matChemin = new THREE.MeshStandardMaterial({ map: texAsphalte([3, 12]), color: 0xe0c9a6, roughness: 0.95 });
const matHerbe = new THREE.MeshStandardMaterial({ map: texHerbe([6, 20]), roughness: 1 });
// Les décors de bord de route sont fabriqués une fois puis clonés (la géométrie est partagée : rien à libérer)
const decors = [];
function fabriquerDecors() {
  const kazs = [{ mur: '#f4c95d' }, { mur: '#8fd3e8', toit: '#2f6f5b' }, { mur: '#f28db2', toit: '#5b6770' }, { mur: '#f6efe0', toit: '#a8402a' }];
  for (const o of kazs) { const k = kaz(o); k.scale.setScalar(0.9); decors.push({ type: 'kaz', o: k }); }
  for (let i = 0; i < 2; i++) decors.push({ type: 'arbre', o: flamboyant(1) });
  decors.push({ type: 'arbre', o: bananier(3) });
}
function decorerSegment(g) {
  if (g.userData.extra) g.remove(g.userData.extra);
  const extra = new THREE.Group();
  const cote = Math.random() < 0.5 ? -1 : 1;
  const r = Math.random();
  if (r < 0.4) { const d = choisir(decors.filter(x => x.type === 'kaz')).o.clone(); d.position.set(cote * 9, 0, hasard(-12, 12)); d.rotation.y = -cote * Math.PI / 2; extra.add(d); }
  else if (r < 0.75) { const d = choisir(decors.filter(x => x.type === 'arbre')).o.clone(); d.position.set(cote * 6.5, 0, hasard(-15, 15)); extra.add(d); }
  for (let i = 0; i < 2; i++) { const c = cocotier(hasard(6, 8), 0.5); c.position.set((Math.random() < 0.5 ? -1 : 1) * hasard(4.6, 5.5), 0, hasard(-18, 18)); extra.add(c); }
  g.add(extra); g.userData.extra = extra;
}
function creerSegment(i) {
  const g = new THREE.Group();
  const chemin = new THREE.Mesh(new THREE.PlaneGeometry(VOIE * 3 + 0.8, SEGMENT), matChemin);
  chemin.rotation.x = -Math.PI / 2; chemin.receiveShadow = true; g.add(chemin);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(40, SEGMENT), matHerbe);
    h.rotation.x = -Math.PI / 2; h.position.set(s * 22.7, -0.01, 0); h.receiveShadow = true; g.add(h);
    const champ = champCannes(9, SEGMENT, 0.55); champ.position.set(s * 8.6, 0, 0); g.add(champ); (g.userData.champs ||= []).push(champ);
  }
  for (let z = -SEGMENT / 2; z < SEGMENT / 2; z += 1.3) for (const s of [-1, 1]) {
    const gl = galet(0.22 + Math.random() * 0.1); gl.position.set(s * (VOIE * 1.5 + 0.55), 0.05, z); g.add(gl);
  }
  g.position.z = -i * SEGMENT;
  decorerSegment(g);
  scene.add(g); segments.push(g);
}
fabriquerDecors();
for (let i = 0; i < NB_SEGMENTS; i++) creerSegment(i);

// ---------- Météo : averse ----------
const NB_GOUTTES = 260;
const posPluie = new Float32Array(NB_GOUTTES * 6);
const geoPluie = new THREE.BufferGeometry();
geoPluie.setAttribute('position', new THREE.BufferAttribute(posPluie, 3));
const matPluie = new THREE.LineBasicMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0, depthWrite: false, fog: false });
const pluie = new THREE.LineSegments(geoPluie, matPluie);
pluie.frustumCulled = false; pluie.visible = false; scene.add(pluie);
const gouttes = Array.from({ length: NB_GOUTTES }, () => ({ x: hasard(-9, 9), y: hasard(0, 9), z: hasard(-34, 6) }));
function majPluie(dt, intensite, vit) {
  pluie.visible = intensite > 0.03;
  if (!pluie.visible) return;
  matPluie.opacity = 0.6 * intensite;
  for (let i = 0; i < NB_GOUTTES; i++) {
    const g = gouttes[i];
    g.y -= 22 * dt; g.z += vit * dt * 0.9;
    if (g.y < 0 || g.z > 6) { g.y = hasard(8, 10); g.z = hasard(-34, -4); g.x = hasard(-9, 9); }
    const k = i * 6;
    posPluie[k] = g.x; posPluie[k + 1] = g.y; posPluie[k + 2] = g.z;
    posPluie[k + 3] = g.x + 0.02; posPluie[k + 4] = g.y + 0.55; posPluie[k + 5] = g.z - 0.25;
  }
  geoPluie.attributes.position.needsUpdate = true;
}

// ---------- Moment de la journée : transition douce ----------
const couleurFog = new THREE.Color(BIOMES[0].fog), couleurSol = new THREE.Color(BIOMES[0].sol), tmp = new THREE.Color();
const ciel = { solI: BIOMES[0].solI, elev: BIOMES[0].elev, expo: BIOMES[0].expo, env: BIOMES[0].env, pluie: 0 };
let biome = 0, dernierElev = 99;
function majBiome(dt, instant = false) {
  const b = BIOMES[biome], k = instant ? 1 : 1 - Math.exp(-dt * 0.9);
  couleurFog.lerp(tmp.set(b.fog), k); couleurSol.lerp(tmp.set(b.sol), k);
  ciel.solI += (b.solI - ciel.solI) * k; ciel.elev += (b.elev - ciel.elev) * k;
  ciel.expo += (b.expo - ciel.expo) * k; ciel.env += (b.env - ciel.env) * k; ciel.pluie += (b.pluie - ciel.pluie) * k;
  if (scene.fog) scene.fog.color.copy(couleurFog);
  monde.soleil.color.copy(couleurSol); monde.soleil.intensity = ciel.solI;
  monde.renderer.toneMappingExposure = ciel.expo;
  scene.environmentIntensity = ciel.env;
  if (monde.ciel && Math.abs(ciel.elev - dernierElev) > 0.15) {
    dernierElev = ciel.elev;
    monde.ciel.material.uniforms.sunPosition.value.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - ciel.elev), THREE.MathUtils.degToRad(160));
  }
}

// ---------- Le tangue ----------
const heros = tangue(); heros.rotation.y = Math.PI; heros.scale.setScalar(ECHELLE_HEROS); scene.add(heros);
const matBouclier = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.28, depthWrite: false });
const bouclierVisuel = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), matBouclier);
bouclierVisuel.position.y = 0.55; bouclierVisuel.visible = false; heros.add(bouclierVisuel);
const anneauAimant = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff5b5b, transparent: true, opacity: 0.7 }));
anneauAimant.rotation.x = Math.PI / 2; anneauAimant.position.y = 0.5; anneauAimant.visible = false; heros.add(anneauAimant);

// ---------- État de la partie ----------
const S = {
  enCours: false, pause: false, vitesse: 10, distance: 0, letchis: 0, points: 0,
  voie: 0, y: 0, vy: 0, auSol: true, faufile: 0, plongeon: false,
  vies: 3, invincible: 0, bouclier: false, aimant: 0, serie: 0, serieMax: 0, derniereCueillette: -9,
  faufilages: 0, pertes: 0, vanilles: 0, aimants: 0, boucliers: 0,
  prochain: -25, prochainBonus: 0, palier: 0, secousse: 0, tPoussiere: 0, temps: 0,
};
const objets = [];
if (new URLSearchParams(location.search).has('debug')) window.__tang = { S, objets };   // tests uniquement

// ---------- Fabrique d'obstacles (gabarits clonés) ----------
const gabarits = {};
function gabarit(type) {
  if (gabarits[type]) return gabarits[type];
  let o;
  if (type === 'galets') {
    o = new THREE.Group();
    for (let i = 0; i < 4; i++) { const g = galet(0.38); g.position.set(hasard(-0.4, 0.4), 0.2 + (i > 2 ? 0.25 : 0), hasard(-0.3, 0.3)); o.add(g); }
  } else if (type === 'bambou') {
    o = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: 0xc9b26a, roughness: 0.6 });
    for (const yy of [0.25, 0.6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), mat); b.rotation.z = Math.PI / 2; b.position.y = yy; o.add(b); }
    for (const x of [-0.65, 0.65]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), mat); p.position.set(x, 0.45, 0); o.add(p); }
  } else if (type === 'haut') {
    // branche de flamboyant tombée en travers du chemin : on se faufile dessous
    o = new THREE.Group();
    const bois = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.9 });
    const feuille = new THREE.MeshStandardMaterial({ color: 0x2f8f3a, roughness: 0.8 });
    const fleur = new THREE.MeshStandardMaterial({ color: 0xe8402a, roughness: 0.6, emissive: 0x7a1408, emissiveIntensity: 0.4 });
    const poutre = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 6.2, 10), bois);
    poutre.rotation.z = Math.PI / 2; poutre.position.y = 0.98; o.add(poutre);
    for (const x of [-3.0, 3.0]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 8), bois); p.position.set(x, 0.7, 0); o.add(p); }
    for (let i = 0; i < 14; i++) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + Math.random() * 0.12, 1), i % 3 === 0 ? fleur : feuille);
      f.position.set(-2.8 + i * 0.43 + hasard(-0.1, 0.1), 1.12 + hasard(-0.05, 0.22), hasard(-0.12, 0.12)); o.add(f);
    }
    // rubans rouge et blanc pour bien la repérer
    const ruban = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 });
    const rubanR = new THREE.MeshStandardMaterial({ color: 0xe8402a, emissive: 0xe8402a, emissiveIntensity: 0.35 });
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.05), i % 2 ? ruban : rubanR); r.position.set(-1.9 + i * 0.76, 0.62, 0.22); o.add(r); }
  } else {
    const couleurs = [0xd32f2f, 0x1f6fd1, 0xffffff, 0x2fa84f];
    const i = Number(type.split('-')[1]) % couleurs.length;
    o = voiture(couleurs[i]); o.rotation.y = Math.PI / 2; o.scale.setScalar(0.85);
    const c = new THREE.Group(); c.add(o); o = c;
  }
  ombrer(o);
  return gabarits[type] = o;
}
function obstacle(type, v, z, extra = {}) {
  const base = type === 'voiture' ? gabarit('voiture-' + Math.floor(Math.random() * 4)) : gabarit(type);
  const o = base.clone();
  if (type === 'galets') o.rotation.y = Math.random() * 6;
  o.position.set(type === 'haut' ? 0 : v * VOIE, 0, z); scene.add(o);
  const roule = type === 'voiture' && M().vitesseVoitures > 0 && Math.random() < 0.5;
  objets.push({ type: type === 'haut' ? 'haut' : 'obstacle', genre: type, o, v, h: type === 'voiture' ? 9 : 0.75, profondeur: type === 'voiture' ? 1.0 : type === 'haut' ? 0.3 : 0.45, vz: roule ? M().vitesseVoitures : 0, ...extra });
}

// ---------- Letchis, vanille, aimant, bouclier ----------
const geoLetchi = letchi(0.26);
function letchiAt(v, z, y = 0.8) {
  const o = geoLetchi.clone(); o.position.set(v * VOIE, y, z); scene.add(o);
  objets.push({ type: 'letchi', o, v, y, profondeur: 0.5 });
}
function ligne(v, z0, n = 5, y = 0.8) { for (let k = 0; k < n; k++) letchiAt(v, z0 - k * 1.4, y); }
function arc(v, zc) { [0.85, 1.4, 1.85, 1.4, 0.85].forEach((y, k) => letchiAt(v, zc + 2.4 - k * 1.2, y)); }
function serpent(v0, z0) { let v = v0; for (let k = 0; k < 8; k++) { letchiAt(v, z0 - k * 1.4); if (k % 3 === 2) v = Math.max(-1, Math.min(1, v + (v > 0 ? -1 : v < 0 ? 1 : (Math.random() < 0.5 ? -1 : 1)))); } }
let gabVanille = null, gabAimant = null, gabBouclier = null;
function special(type, v, z) {
  let o;
  if (type === 'vanille') { gabVanille ||= vanille(); o = gabVanille.clone(); o.scale.setScalar(0.5); }
  else if (type === 'aimant') {
    if (!gabAimant) {
      gabAimant = new THREE.Group();
      const rouge = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.4, metalness: 0.3, emissive: 0x500a0a, emissiveIntensity: 0.5 });
      const arcA = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 20, Math.PI), rouge); arcA.rotation.z = Math.PI; gabAimant.add(arcA);
      const blanc = new THREE.MeshStandardMaterial({ color: 0xf3f3f3, roughness: 0.3, metalness: 0.6 });
      for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12), blanc); b.position.set(x, 0.0, 0); gabAimant.add(b); }
    }
    o = gabAimant.clone(); o.scale.setScalar(1.15);
  } else {
    if (!gabBouclier) {
      gabBouclier = new THREE.Group();
      gabBouclier.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: 0x7fe6ff, emissive: 0x2f9bd4, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 })));
      gabBouclier.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    }
    o = gabBouclier.clone();
  }
  o.position.set(v * VOIE, 0.9, z); scene.add(o);
  objets.push({ type, o, v, y: 0.9, profondeur: 0.6 });
}

// ---------- Génération du parcours (toujours une voie libre) ----------
const bas = () => choisir(['galets', 'bambou']);
function generer(zLimite) {
  while (S.prochain > zLimite) {
    const z = S.prochain, d = S.distance, m = M();
    const voies = melanger([-1, 0, 1]);
    const r = Math.random();
    if (d < 60) { obstacle(bas(), voies[0], z); ligne(voies[2], z + 3); }
    else if (r < 0.26) { obstacle(bas(), voies[0], z); ligne(voies[2], z + 3); if (Math.random() < 0.6) arc(voies[0], z); }
    else if (r < 0.46) { obstacle('voiture', voies[0], z); obstacle(bas(), voies[1], z); ligne(voies[2], z + 3); }
    else if (r < 0.58) { obstacle('voiture', voies[0], z); obstacle('voiture', voies[1], z - 2); ligne(voies[2], z + 3); }
    else if (r < 0.70 && d > m.hautDe) { obstacle('haut', 0, z); ligne(voies[0], z + 5, 3); }
    else if (r < 0.80 && m.rafale && d > 200) {
      for (let k = 0; k < 3; k++) obstacle(bas(), voies[0], z - k * 3.6);
      ligne(voies[1], z + 3, 8);
    }
    else if (r < 0.90) serpent(choisir([-1, 0, 1]), z + 2);
    else ligne(choisir([-1, 0, 1]), z + 3, 6);
    // bonus rares : aimant, bouclier, vanille (jamais sur une voie bloquée)
    S.prochainBonus -= 1;
    if (S.prochainBonus <= 0 && d > 100) {
      S.prochainBonus = Math.round(hasard(9, 14));
      special(choisir(['aimant', 'bouclier', 'bouclier']), voies[2], z - 7);
    } else if (Math.random() < 0.07) special('vanille', voies[2], z - 7);
    S.prochain -= Math.max(8, hasard(11, 16) * m.ecart - Math.min(S.vitesse * 0.12, 3)) + (r > 0.46 && r < 0.58 ? 2 : 0) + (r >= 0.70 && r < 0.80 && m.rafale ? 8 : 0);
  }
}

// ---------- Contrôles : glisser, toucher les côtés, clavier ----------
function gauche() { if (!S.enCours || S.pause) return; if (S.voie > -1) { S.voie--; son.clic(); } }
function droite() { if (!S.enCours || S.pause) return; if (S.voie < 1) { S.voie++; son.clic(); } }
function sauter() { if (S.auSol && S.enCours && !S.pause && S.faufile <= 0) { S.vy = 9.2; S.auSol = false; son.saut(); monde.particules.jet(heros.position.clone(), 0xb8a58a, { n: 6, vitesse: 1.2, vie: 0.35, taille: 0.05 }); } }
function faufiler() {
  if (!S.enCours || S.pause) return;
  if (!S.auSol) { S.vy = -16; S.plongeon = true; return; }   // plongeon : on retombe vite, puis on se faufile
  if (S.faufile > 0) return;
  S.faufile = 0.8; son.pose();
}
let depart = null, utilise = false;
const canvas = monde.renderer.domElement;
canvas.addEventListener('pointerdown', e => { depart = { x: e.clientX, y: e.clientY }; utilise = false; });
canvas.addEventListener('pointermove', e => {
  // le glissé répond tout de suite, sans attendre que le doigt se lève
  if (!depart || utilise || !S.enCours || S.pause) return;
  const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
  if (Math.hypot(dx, dy) < 28) return;
  utilise = true;
  if (Math.abs(dx) > Math.abs(dy)) { dx < 0 ? gauche() : droite(); }
  else if (dy < 0) sauter(); else faufiler();
});
canvas.addEventListener('pointerup', e => {
  if (!depart) return;
  const simple = !utilise && Math.abs(e.clientX - depart.x) < 25 && Math.abs(e.clientY - depart.y) < 25;
  depart = null;
  if (!simple || !S.enCours || S.pause) return;
  if (e.clientY < window.innerHeight * 0.45) sauter();
  else if (e.clientX < window.innerWidth / 2) gauche(); else droite();
});
canvas.addEventListener('pointercancel', () => { depart = null; });
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'q') gauche();
  if (e.key === 'ArrowRight' || e.key === 'd') droite();
  if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'z') sauter();
  if (e.key === 'ArrowDown' || e.key === 's') faufiler();
  if (e.key === 'Escape' || e.key === 'p') mettrePause();
});

// ---------- Bouton pause (dans la barre du haut, loin des bords) ----------
const bPause = ui.el('button', 'k-btn-rond zone-interactive', '<svg width="20" height="20" viewBox="0 0 24 24"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>');
bPause.setAttribute('aria-label', 'Pause');
bPause.style.cssText = 'display:none;position:fixed;z-index:12;left:calc(var(--marge) + 8px);bottom:max(18px, env(safe-area-inset-bottom))';
function mettrePause() {
  if (!S.enCours || S.pause) return;
  S.pause = true;
  ui.ecran({ titre: 'Pause', sousTitre: `${Math.floor(S.distance)} m · ${S.letchis} letchis`, boutons: [{ id: 'ok', texte: 'Reprendre' }] }).then(() => { S.pause = false; });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mettrePause(); });

// ---------- Interface ----------
const coeurs = () => '♥'.repeat(Math.max(0, S.vies)) + '<span style="opacity:.28">' + '♥'.repeat(Math.max(0, M().vies - S.vies)) + '</span>';
function majVies() { if (ui.valeurs.vies) ui.valeurs.vies.innerHTML = coeurs(); }
function palierSerie(n) {
  if (n === 10 || n === 25 || n === 50 || n === 100) { ui.bulle('Série ×' + n + ' !'); E('combo', { n: Math.min(6, Math.floor(n / 10) + 1) }); }
}

// ---------- Déroulement ----------
function multSerie() { return 1 + Math.min(2, Math.floor(S.serie / 10) * 0.5); }
function cueillir(o) {
  if (o.type === 'vanille') { S.letchis += 10; S.vanilles++; S.points += Math.round(100 * M().mult); son.victoire(); ui.bulle('Vanille ! +10'); E('pepite'); }
  else if (o.type === 'aimant') { S.aimant = 8; S.aimants++; son.succes(); ui.bulle('Aimant !'); E('bonus'); }
  else if (o.type === 'bouclier') { S.bouclier = true; S.boucliers++; son.succes(); ui.bulle('Bouclier !'); E('bonus'); }
  else {
    S.letchis++;
    S.serie = (S.temps - S.derniereCueillette < 1.3) ? S.serie + 1 : 1;
    S.derniereCueillette = S.temps; S.serieMax = Math.max(S.serieMax, S.serie);
    S.points += Math.round(10 * multSerie() * M().mult);
    son.piece(); palierSerie(S.serie);
    if (S.letchis % 10 === 0) E('bonus');
  }
  const couleur = o.type === 'vanille' ? 0xffe9a8 : o.type === 'aimant' ? 0xff6b6b : o.type === 'bouclier' ? 0x7fe6ff : 0xd02040;
  monde.particules.jet(o.o.position.clone(), couleur, { n: o.type === 'letchi' ? 10 : 22, vitesse: o.type === 'letchi' ? 2.5 : 3.6, vie: 0.55, eclat: 1.7 });
  ui.maj('letchis', S.letchis);
}
function toucher(obj) {
  if (S.invincible > 0) return false;
  if (S.bouclier) {
    S.bouclier = false; S.invincible = 1.2; son.erreur();
    monde.particules.jet(heros.position.clone().setY(0.6), 0x7fe6ff, { n: 26, vitesse: 4, vie: 0.6, eclat: 2 });
    ui.bulle('Bouclier brisé !'); E('presque'); S.secousse = 0.3;
    return false;
  }
  S.vies--; S.pertes++; S.serie = 0; S.invincible = 1.8; S.vitesse *= 0.78; S.secousse = 0.55;
  son.erreur(); E('erreur'); majVies();
  monde.particules.jet(heros.position.clone().setY(0.6), 0xffc928, { n: 24, vitesse: 4, vie: 0.6, eclat: 2 });
  if (S.vies <= 0) { perdu(); return true; }
  return false;
}

let imageLOD = 0;
monde.chaque((dt0, t) => {
  const dt = Math.min(dt0, 0.05);
  if (++imageLOD % 8 === 0) for (const seg of segments) for (const ch of seg.userData.champs || []) ch.userData.majLOD(camera);   // niveau de détail : feuilles de canne seulement de près
  heros.maj(t, S.enCours ? S.vitesse / 11 : 0.3);
  fond.position.z = camera.position.z - 6;
  for (const o of objets) if (o.type === 'letchi' || o.type === 'aimant' || o.type === 'bouclier' || o.type === 'vanille') o.o.rotation.y += dt * 3;
  majBiome(dt);
  majPluie(dt, ciel.pluie, S.enCours ? S.vitesse : 6);
  bouclierVisuel.visible = S.bouclier; anneauAimant.visible = S.aimant > 0;
  if (S.aimant > 0) anneauAimant.rotation.z += dt * 4;
  if (!S.enCours || S.pause) return;

  S.temps += dt;
  const m = M();
  const cibleV = Math.min(m.v0 + S.distance / m.pente, m.vmax);   // vitesse voulue ; reprise douce après un choc
  S.vitesse += Math.sign(cibleV - S.vitesse) * Math.min(Math.abs(cibleV - S.vitesse), dt * 3);
  const dz = S.vitesse * dt;
  S.distance += dz;

  // le monde avance vers le joueur
  for (const s of segments) { s.position.z += dz; if (s.position.z > SEGMENT) { s.position.z -= SEGMENT * NB_SEGMENTS; decorerSegment(s); } }
  for (const o of objets) o.o.position.z += dz + (o.vz || 0) * dt;
  S.prochain += dz;
  generer(-110);

  // paliers : tous les 250 m une bulle, tous les 500 m un nouveau moment de la journée
  const palier = Math.floor(S.distance / 250);
  if (palier > S.palier) {
    S.palier = palier;
    const nb = Math.floor(S.distance / LONGUEUR_BIOME) % BIOMES.length;
    if (nb !== biome) { biome = nb; ui.bulle(BIOMES[biome].nom); if (BIOMES[biome].pluie) son.souffle(); }
    else ui.bulle(palier * 250 + ' m !');
    E('niveau');
  }
  // indice la première fois qu'une branche arrive
  if (!S.indiceVu && objets.some(o => o.type === 'haut' && o.o.position.z > -32 && o.o.position.z < -20) && !stock.lire('tang-faufile-vu', false)) {
    S.indiceVu = true; stock.ecrire('tang-faufile-vu', true); ui.bulle('Glisse vers le bas !');
  }

  // déplacements du tangue
  const xCible = S.voie * VOIE;
  heros.position.x += (xCible - heros.position.x) * Math.min(1, dt * 14);
  heros.rotation.z = (heros.position.x - xCible) * 0.25;
  if (!S.auSol) {
    S.vy -= 26 * dt; S.y += S.vy * dt;
    heros.rotation.x = Math.max(-0.5, Math.min(0.4, -S.vy * 0.03));
    if (S.y <= 0) {
      S.y = 0; S.auSol = true; heros.rotation.x = 0;
      monde.particules.jet(heros.position.clone(), 0xb8a58a, { n: 10, vitesse: 1.8, vie: 0.45, taille: 0.06 });
      if (S.plongeon) { S.plongeon = false; S.faufile = 0.8; son.pose(); }
    }
  }
  heros.position.y = S.y;
  if (S.faufile > 0) {
    S.faufile -= dt;
    const k = Math.min(1, S.faufile / 0.12, (0.8 - S.faufile) / 0.1);   // écrasement progressif au début et à la fin
    heros.scale.set(ECHELLE_HEROS * (1 + 0.1 * k), ECHELLE_HEROS * (1 - 0.45 * k), ECHELLE_HEROS * (1 + 0.2 * k));
  } else heros.scale.setScalar(ECHELLE_HEROS);
  // petite poussière sous les pattes
  S.tPoussiere -= dt;
  if (S.auSol && S.tPoussiere <= 0) { S.tPoussiere = 0.11; monde.particules.jet(heros.position.clone().setY(0.05), 0xb8a58a, { n: 2, vitesse: 0.9, vie: 0.35, taille: 0.045, haut: 0.4 }); }
  // clignotement après un choc
  if (S.invincible > 0) { S.invincible -= dt; heros.visible = S.invincible <= 0 || Math.floor(S.temps * 16) % 2 === 0; } else heros.visible = true;
  if (S.aimant > 0) S.aimant -= dt;

  // caméra : champ de vision qui s'ouvre avec la vitesse, secousse après un choc
  const fovCible = baseFov + (S.vitesse - m.v0) * 0.28;
  if (Math.abs(camera.fov - fovCible) > 0.05) { camera.fov += (fovCible - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  if (S.secousse > 0) { S.secousse = Math.max(0, S.secousse - dt); camera.position.x = (Math.random() - .5) * S.secousse * 0.5; camera.position.y = camBase.y + (Math.random() - .5) * S.secousse * 0.4; }
  else { camera.position.x += (0 - camera.position.x) * Math.min(1, dt * 8); camera.position.y += (camBase.y - camera.position.y) * Math.min(1, dt * 8); }

  // collisions et cueillette
  for (let i = objets.length - 1; i >= 0; i--) {
    const o = objets[i], z = o.o.position.z;
    if (z > 8) { scene.remove(o.o); objets.splice(i, 1); continue; }
    if (o.type === 'letchi' && S.aimant > 0 && z > -9 && z < 3 && Math.abs(o.o.position.x - heros.position.x) < 5) {
      // l'aimant attire les letchis proches
      o.o.position.x += (heros.position.x - o.o.position.x) * Math.min(1, dt * 7);
      o.o.position.y += (0.7 - o.o.position.y) * Math.min(1, dt * 5);
      o.o.position.z += dt * 5;
      if (Math.hypot(o.o.position.x - heros.position.x, o.o.position.z) < 1.0) { scene.remove(o.o); objets.splice(i, 1); cueillir(o); }
      continue;
    }
    const memeVoie = o.type === 'haut' ? true : Math.abs(o.o.position.x - heros.position.x) < 0.8;
    if (!memeVoie || Math.abs(z) > (o.profondeur ?? 0.5) + 0.35) continue;
    if (o.type === 'obstacle') {
      if (S.y < o.h) {
        if (toucher(o)) return;
      }
    } else if (o.type === 'haut') {
      if (!(S.faufile > 0 && S.y < 0.3)) { const fin = toucher(o); if (fin) return; }
      else if (!o.passe) { o.passe = true; S.faufilages++; S.points += Math.round(25 * M().mult); ui.bulle('Bien faufilé !'); E('bonne'); }
    } else {
      // les letchis en l'air demandent un vrai saut
      if (o.y !== undefined && Math.abs(o.y - (S.y + 0.6)) > 1.0) continue;
      scene.remove(o.o); objets.splice(i, 1); cueillir(o);
    }
  }
  ui.maj('distance', Math.floor(S.distance) + ' m');
});

async function perdu() {
  S.enCours = false; bPause.style.display = 'none';
  son.erreur();
  monde.particules.jet(heros.position.clone().setY(0.6), 0xffc928, { n: 30, vitesse: 4, vie: 0.6, eclat: 2 });
  anime(0.5, t => { heros.rotation.z = t * Math.PI * 2; heros.position.y = Math.sin(t * Math.PI) * 1.2; });
  heros.visible = true; heros.scale.setScalar(ECHELLE_HEROS);
  const score = Math.round(Math.floor(S.distance) * M().mult + S.points);
  const ancien = record(mode), nouveau = score > ancien;
  if (nouveau) { stock.ecrire(cleRecord(mode), score); ui.maj('record', score); }
  // défi du jour
  const defi = defiDuJour(), jour = jourCourant();
  const etatDefi = stock.lire('tang-defi', { jour: -1, fait: false, serie: 0, dernier: -9 });
  const reussi = defi.ok({ letchis: S.letchis, distance: Math.floor(S.distance), faufilages: S.faufilages, serieMax: S.serieMax, pertes: S.pertes, vanilles: S.vanilles, aimants: S.aimants, boucliers: S.boucliers });
  let ligneDefi = `Défi du jour : ${defi.txt}`;
  if (etatDefi.jour === jour && etatDefi.fait) ligneDefi += ' ✓ déjà réussi aujourd’hui';
  else if (reussi) {
    const serie = etatDefi.dernier === jour - 1 ? etatDefi.serie + 1 : 1;
    stock.ecrire('tang-defi', { jour, fait: true, serie, dernier: jour });
    ligneDefi += ` ✓ réussi ! ${serie} jour${serie > 1 ? 's' : ''} de suite`;
    setTimeout(() => E('pepite'), 400);
  } else ligneDefi += ' (pas encore)';
  if (nouveau && ancien > 0) setTimeout(() => E('record'), 300);
  await attendre(1);
  const seuils = mode === 'probleme' ? [1200, 3000] : [800, 2000];
  const etoiles = score >= seuils[1] ? 3 : score >= seuils[0] ? 2 : 1;
  const choix = await ui.ecran({
    titre: 'Bam !', sousTitre: `Score : ${score}`, etoiles,
    texte: `${Math.floor(S.distance)} m, ${S.letchis} letchis, série max ${S.serieMax}. ${nouveau && ancien > 0 ? 'Nouveau record !' : 'Record : ' + Math.max(score, ancien) + '.'}<br><small>${ligneDefi}</small>`,
    info: innerHeight > 600 ? choisir(FAITS) : '',   // en paysage la carte est trop basse pour un texte de plus
    boutons: [{ id: 'ok', texte: 'Rejouer' }, { id: 'mode', texte: mode === 'trankil' ? 'Essayer « Mi rode problèm »' : 'Passer à « Mi vé zoué trankil »' }],
  });
  if (choix === 'mode') changerMode(mode === 'trankil' ? 'probleme' : 'trankil');
  demarrer();
}
function changerMode(m) {
  mode = m; stock.ecrire('tang-mode', m);
  if (fx) { try { fx.regler({ mode: m }); } catch (e) { /* rien */ } }
  ui.maj('record', record(mode));
}
function demarrer() {
  objets.forEach(o => scene.remove(o.o)); objets.length = 0;
  Object.assign(S, {
    vitesse: M().v0, distance: 0, letchis: 0, points: 0, voie: 0, y: 0, vy: 0, auSol: true, faufile: 0, plongeon: false,
    vies: M().vies, invincible: 0, bouclier: false, aimant: 0, serie: 0, serieMax: 0, derniereCueillette: -9,
    faufilages: 0, pertes: 0, vanilles: 0, aimants: 0, boucliers: 0, prochain: -25, prochainBonus: 8, palier: 0, secousse: 0, temps: 0, indiceVu: false,
  });
  biome = 0; majBiome(0, true);
  heros.position.set(0, 0, 0); heros.rotation.set(0, Math.PI, 0); heros.scale.setScalar(ECHELLE_HEROS); heros.visible = true;
  ui.maj('letchis', 0); ui.maj('distance', '0 m'); ui.maj('record', record(mode)); majVies();
  generer(-110);
  S.enCours = true; bPause.style.display = '';
  demarrerFx();
}

ui.init({ titre: 'Tang i kour' });
document.body.append(bPause);
if (innerWidth < 520) document.querySelector('.k-titre').style.visibility = 'hidden';   // en portrait la pastille des letchis recouvrirait le titre
surAppui(bPause, mettrePause);
ui.stat('distance', 'Distance', '0 m');
ui.stat('letchis', 'Letchis', 0);
ui.stat('vies', 'Vies', '');
S.vies = M().vies; majVies();
son.ambiance('foret');
generer(-110);
ui.chargementFini();
(async function ecranAffiche() {
  const choix = await ui.ecran({
    titre: 'Tang i kour', sousTitre: 'Cours, petit tangue, cours !',
    texte: 'Glisse : côtés pour changer de voie, haut pour sauter, bas pour te faufiler.',
    info: 'Défi du jour : ' + defiDuJour().txt + (record(mode) ? ' · Record : ' + record(mode) : ''),
    boutons: [{ id: 'trankil', texte: 'Mi vé zoué trankil' }, { id: 'probleme', texte: 'Mi rode problèm' }],
  });
  changerMode(choix === 'probleme' ? 'probleme' : 'trankil');
  demarrer();
})();
