// =====================================================================
// TANG I KOUR - course sans fin façon « Subway Surfers » (refonte déc. 2026, puis lot de 200 améliorations)
// Le tangue court sur le chemin entre les champs de cannes. Il change de voie,
// saute par-dessus les galets, se faufile sous les branches, évite les voitures
// et ramasse les letchis.
// Deux modes : « Mi vé zoué trankil » (3 vies, vitesse douce) et
// « Mi rode problèm » (2 vies, vitesse qui grimpe, voitures qui foncent, rafales, points × 1,5).
// Le paysage change avec la distance : plein soleil, fin d'après-midi, averse tropicale, nuit.
// Les effets, sons et séries passent par le moteur KwFX. Les letchis sont gérés par le module commun
// (étoiles de fin de partie envoyées au serveur).
// Chaque amélioration du lot de décembre est repérée dans le code par une étiquette [A] ;
// la liste lisible se trouve dans docs/TANG-I-KOUR-200.md (générée à partir de ces étiquettes).
// =====================================================================
import { THREE, creerMonde, anime, son, ui, stock, choisir, hasard, attendre, melanger, surAppui, toile } from '../commun/kwelafe.js';
import { tangue, champCannes, cocotier, kaz, flamboyant, bananier, galet, voiture, letchi, vanille, montagnes, piton, texAsphalte, texHerbe, ombrer } from '../commun/decor.js';

const VOIE = 1.7, SEGMENT = 40, NB_SEGMENTS = 4;
const ECHELLE_HEROS = 1.15;
// [A] Appareil tactile ou petit écran : moins de gouttes, de papillons et de décors pour rester fluide
const MOBILE = innerWidth < 700 || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
const AIDE_DEBUG = new URLSearchParams(location.search).has('debug');   // [A] outils de test seulement avec ?debug
// [A] Mouvement réduit : pas d'éclairs ni de roulis de caméra si l'appareil le demande
const CALME = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const HIT = 0.72;   // [A] zone de choc plus indulgente (0,72 au lieu de 0,8)

// ---------- Les deux modes ----------
// [A] Départ du mode tranquille adouci (9,5 au lieu de 10)
// [A] Distance de réaction minimale entre deux motifs, exprimée en secondes de course (avant : 8 m même à 27 m/s, soit 0,3 s)
const MODES = {
  trankil: { nom: 'Mi vé zoué trankil', v0: 9.5, vmax: 18, pente: 120, vies: 3, mult: 1, ecart: 1.25, hautDe: 300, rafale: false, vitesseVoitures: 0, reaction: 1.15 },
  probleme: { nom: 'Mi rode problèm', v0: 12.5, vmax: 27, pente: 70, vies: 2, mult: 1.5, ecart: 0.95, hautDe: 150, rafale: true, vitesseVoitures: 6, reaction: 0.8 },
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
// [A] : 10 nouveaux faits, vérifiés sur Animal Diversity Web, Wikipédia, le Natural History Museum et l'Assemblée nationale
const FAITS = [
  'Le tangue (Tenrec ecaudatus) est un petit mammifère originaire de Madagascar, installé à La Réunion.',
  'En créole réunionnais, on dit « tang » ou « tangue ».',
  'Les jeunes tangues ont des piquants sur le dos ; l’adulte en garde moins.',
  'Le tangue sort surtout à la tombée de la nuit, au bord des chemins et des champs.',
  'Dans la saison fraîche, le tangue peut rester engourdi dans son terrier pendant des mois.',
  'Le tangue a un museau pointu qui lui sert à fouiller le sol pour trouver des insectes et des vers.',
  'Une femelle tangue peut avoir jusqu’à 32 petits en une seule portée : c’est le record chez les mammifères.',
  'Les bébés tangues sont rayés de noir et de blanc.',
  'Le tangue ressemble au hérisson, mais il est en réalité plus proche parent des éléphants.',
  'Le tangue a été introduit à La Réunion, comme à Maurice, aux Comores et aux Seychelles.',
  'Le tangue mesure jusqu’à 39 cm de long : c’est le plus grand de la famille des tenrecs.',
  'Menacé, le tangue dresse la crête de longs poils de son dos et siffle.',
  'Le tangue vit seul, sauf la maman avec ses petits.',
  'Le tangue mange surtout des insectes, mais aussi des plantes.',
  'Dans son terrier d’hibernation, le tangue bouche l’entrée avec de la terre.',
  'À La Réunion, la chasse au tangue est réglementée : le tangue figure sur la liste du gibier.',
];

// ---------- Défi du jour (le même pour tout le monde, il change chaque jour) ----------
// [A] : 7 nouveaux défis (14 au total)
const DEFIS = [
  { txt: 'Ramasse 40 letchis dans une partie', ok: s => s.letchis >= 40 },
  { txt: 'Cours 800 m dans une partie', ok: s => s.distance >= 800 },
  { txt: 'Faufile-toi 4 fois sous les branches', ok: s => s.faufilages >= 4 },
  { txt: 'Atteins une série de 15 letchis', ok: s => s.serieMax >= 15 },
  { txt: 'Cours 400 m sans perdre une seule vie', ok: s => s.distance >= 400 && s.pertes === 0 },
  { txt: 'Ramasse 2 gousses de vanille', ok: s => s.vanilles >= 2 },
  { txt: 'Attrape un aimant et un bouclier dans la même partie', ok: s => s.aimants >= 1 && s.boucliers >= 1 },
  { txt: 'Frôle 5 obstacles sans les toucher', ok: s => s.froles >= 5 },
  { txt: 'Saute par-dessus 10 obstacles', ok: s => s.sautsPurs >= 10 },
  { txt: 'Ramasse un letchi doré', ok: s => s.dores >= 1 },
  { txt: 'Cours 1200 m dans une partie', ok: s => s.distance >= 1200 },
  { txt: 'Attrape un ressort et fais un super saut', ok: s => s.ressorts >= 1 },
  { txt: 'Atteins la nuit sur les cannes (1500 m)', ok: s => s.distance >= 1500 },
  { txt: 'Fais 1500 points dans une partie', ok: s => s.score >= 1500 },
  { txt: 'Ramasse 80 letchis dans une partie', ok: s => s.letchis >= 80 },
  { txt: 'Cours 2000 m dans une partie', ok: s => s.distance >= 2000 },
  { txt: 'Atteins une série de 30 letchis', ok: s => s.serieMax >= 30 },
  { txt: 'Frôle 10 obstacles sans les toucher', ok: s => s.froles >= 10 },
  { txt: 'Saute par-dessus 20 obstacles', ok: s => s.sautsPurs >= 20 },
  { txt: 'Récupère un cœur après un choc', ok: s => s.coeurs >= 1 },
  { txt: 'Attrape une étoile dorée (points ×2)', ok: s => s.doubles >= 1 },
  { txt: 'Fais 3000 points dans une partie', ok: s => s.score >= 3000 },
];
const jourCourant = () => Math.floor(Date.now() / 86400000);
const defiDuJour = () => DEFIS[jourCourant() % DEFIS.length];

// ---------- Rangs du tangue et succès ----------
// [A] Rang du tangue selon la distance cumulée (6 rangs)
const RANGS = [
  { nom: 'Ti tangue', de: 0 }, { nom: 'Tangue curieux', de: 1500 }, { nom: 'Tangue malin', de: 5000 },
  { nom: 'Tangue rapide', de: 12000 }, { nom: 'Grand tangue', de: 30000 }, { nom: 'Roi des cannes', de: 70000 },
];
const rangDe = total => { let r = 0; RANGS.forEach((x, i) => { if (total >= x.de) r = i; }); return r; };
// [A] : 12 succès
const SUCCES = [
  { id: 'pas', nom: 'Premier pas', txt: '100 m', ok: s => s.distance >= 100 },
  { id: 'trot', nom: 'Petit trot', txt: '500 m', ok: s => s.distance >= 500 },
  { id: 'course', nom: 'Grande course', txt: '1000 m', ok: s => s.distance >= 1000 },
  { id: 'marathon', nom: 'Marathon des cannes', txt: '2500 m', ok: s => s.distance >= 2500 },
  { id: 'panier', nom: 'Panier garni', txt: '50 letchis', ok: s => s.letchis >= 50 },
  { id: 'recolte', nom: 'Grande récolte', txt: '150 letchis', ok: s => s.letchis >= 150 },
  { id: 'serie25', nom: 'Série de feu', txt: 'série de 25', ok: s => s.serieMax >= 25 },
  { id: 'faufileur', nom: 'Faufileur', txt: '10 branches', ok: s => s.faufilages >= 10 },
  { id: 'froleur', nom: 'Frôleur', txt: '5 frôlements', ok: s => s.froles >= 5 },
  { id: 'vanille', nom: 'Gousse de vanille', txt: '5 gousses en tout', ok: (s, t) => t.vanilles + s.vanilles >= 5 },
  { id: 'defi', nom: 'Défi relevé', txt: 'un défi du jour', ok: s => s.defiReussi },
  { id: 'nuit', nom: 'Nuit blanche', txt: 'la nuit à 1500 m', ok: s => s.distance >= 1500 },
  { id: 'saut', nom: 'Beau sauteur', txt: '10 beaux sauts', ok: s => s.sautsPurs >= 10 },
  { id: 'coeur', nom: 'Cœur vaillant', txt: 'un cœur récupéré', ok: s => s.coeurs >= 1 },
  { id: 'dore', nom: 'Pépite', txt: 'un letchi doré', ok: s => s.dores >= 1 },
  { id: 'ressort', nom: 'Ressort fou', txt: '3 super sauts', ok: s => s.ressorts >= 3 },
  { id: 'double', nom: 'Étoile dorée', txt: 'points ×2', ok: s => s.doubles >= 1 },
  { id: 'serie50', nom: 'Série légendaire', txt: 'série de 50', ok: s => s.serieMax >= 50 },
  { id: 'score5000', nom: 'Grand score', txt: '5000 points', ok: s => s.score >= 5000 },
  { id: 'sansfaute', nom: 'Sans faute', txt: '1000 m sans choc', ok: s => s.distance >= 1000 && s.pertes === 0 },
  { id: 'tout', nom: 'Collectionneur', txt: 'aimant, bouclier et étoile', ok: s => s.aimants >= 1 && s.boucliers >= 1 && s.doubles >= 1 },
  { id: 'funambule', nom: 'Funambule', txt: '15 frôlements', ok: s => s.froles >= 15 },
];
// [A] Statistiques cumulées (parties, distance, letchis, faufilages, vanilles, défis, succès)
const STATS_VIDES = { parties: 0, meilleureDistance: 0, distance: 0, letchis: 0, faufilages: 0, vanilles: 0, defis: 0, succes: {}, jour: -1, meilleurJour: 0 };
// [A] Lecture des statistiques tolérante aux données abîmées
function lireStats() { let s = null; try { s = stock.lire('tang-stats', null); } catch (e) { s = null; } if (!s || typeof s !== 'object') s = {}; return { ...STATS_VIDES, ...s, succes: { ...((s.succes && typeof s.succes === 'object') ? s.succes : {}) } }; }
function ecrireStats(s) { stock.ecrire('tang-stats', s); }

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
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['pepite', 'niveau', 'record', 'presque', 'victoire', 'defaite', 'bonus'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '5';
  } catch (e) { fx = null; }
}
// [A] Vibration courte (si l'appareil la permet et si le son est actif) à la cueillette d'un bonus et au choc
function vib(ms) { try { if (son.actif() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* rien */ } }

// ---------- Textures et petits décors partagés ----------
// [A] Halo lumineux (sprite additif) derrière les letchis, les bonus et les lampadaires
const texHalo = toile(64, 64, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
});
const matsHalo = {};
function halo(o, couleur, echelle = 1.4, y = 0) {
  const m = matsHalo[couleur] ||= new THREE.SpriteMaterial({ map: texHalo, color: couleur, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75, fog: false });
  const s = new THREE.Sprite(m); s.scale.set(echelle, echelle, 1); s.position.y = y; o.add(s); return s;
}
// [A] Marquage des trois voies : tirets clairs entre les voies, pour mieux voir où on court
const texLigne = toile(8, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h * 0.5); }, { repeter: [1, SEGMENT / 3] });
const matLigne = new THREE.MeshBasicMaterial({ map: texLigne, transparent: true, opacity: 0.42, depthWrite: false });
// [A] Lampadaires dont l'ampoule et le halo s'allument la nuit
const matLampe = new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd070, emissiveIntensity: 0.2, roughness: 0.4 });
const matHaloLampe = new THREE.SpriteMaterial({ map: texHalo, color: 0xffd070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false });

// ---------- Le monde ----------
let baseFov = 52;
const camBase = new THREE.Vector3();
const monde = creerMonde({
  soleil: { elevation: 35, azimut: 160, intensite: 2.5 },
  ombre: { taille: 14, centre: new THREE.Vector3(0, 0, -6) },
  brouillard: { couleur: 0xbcd9ea, pres: 70, loin: 170 },
  rayons: { force: 0.3 },   // rayons de lumière vers le soleil (surtout visibles en fin d'après-midi)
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
try { monde.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2)); } catch (e) { /* rien */ }   // [A] résolution plafonnée sur mobile

// ---------- Décor qui défile ----------
const fond = new THREE.Group(); scene.add(fond);
const m1 = montagnes(400, 60, 5); m1.position.set(0, -1, -180); fond.add(m1);
const pt = piton(60, 22, true); pt.position.set(70, -2, -150); fond.add(pt);
// [A] Étoiles dans le ciel la nuit (150 points, invisibles le jour)
const NB_ETOILES = 150, posEtoiles = new Float32Array(NB_ETOILES * 3);
for (let i = 0; i < NB_ETOILES; i++) {
  const a = hasard(0, Math.PI * 2), h = hasard(0.18, 1.2), r = 900;
  posEtoiles[i * 3] = Math.cos(a) * r * Math.cos(h * 0.7); posEtoiles[i * 3 + 1] = Math.sin(h) * r * 0.8 + 60; posEtoiles[i * 3 + 2] = -Math.abs(Math.sin(a)) * r * Math.cos(h * 0.7) - 200;
}
const geoEtoiles = new THREE.BufferGeometry(); geoEtoiles.setAttribute('position', new THREE.BufferAttribute(posEtoiles, 3));
const matEtoiles = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
const etoiles = new THREE.Points(geoEtoiles, matEtoiles); etoiles.frustumCulled = false; fond.add(etoiles);
// [A] Lune dans le ciel la nuit, avec son halo
const matLune = new THREE.MeshBasicMaterial({ color: 0xf5f1d8, transparent: true, opacity: 0, fog: false, depthWrite: false });
const lune = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), matLune); lune.position.set(-190, 170, -700); fond.add(lune);
const haloLune = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: 0xdfe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }));
haloLune.scale.set(120, 120, 1); lune.add(haloLune);
// [A] Nuages blancs qui dérivent lentement dans le ciel (6 nuages, teintés par le moment de la journée)
const matNuage = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
const nuages = [];
for (let i = 0; i < (MOBILE ? 4 : 6); i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(hasard(7, 12), 10, 8), matNuage); b.position.set((k - 1.5) * 9, hasard(-1, 2), hasard(-2, 2)); b.scale.y = 0.55; g.add(b); }
  g.position.set(hasard(-260, 260), hasard(55, 95), hasard(-420, -300)); fond.add(g); nuages.push(g);
}
// [A] Un paille-en-queue traverse le ciel de temps en temps (ailes qui battent)
const oiseau = new THREE.Group();
{
  const blanc = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), blanc); corps.scale.set(0.8, 0.7, 2); oiseau.add(corps);
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.2, 4), new THREE.MeshBasicMaterial({ color: 0xf8f8f8, fog: false })); queue.rotation.x = Math.PI / 2; queue.position.z = 2.4; oiseau.add(queue);
  const bec = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 6), new THREE.MeshBasicMaterial({ color: 0xe8402a, fog: false })); bec.rotation.x = -Math.PI / 2; bec.position.z = -0.85; oiseau.add(bec);
  const aileG = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false })); aileG.position.set(-0.9, 0.05, 0); aileG.name = 'aileG';
  const aileD = aileG.clone(); aileD.position.x = 0.9; aileD.name = 'aileD';
  const pivG = new THREE.Group(); pivG.add(aileG); aileG.position.x = -0.85; pivG.name = 'pivG';
  const pivD = new THREE.Group(); pivD.add(aileD); aileD.position.x = 0.85; pivD.name = 'pivD';
  oiseau.add(pivG, pivD);
  oiseau.visible = false; oiseau.userData.t = 0; oiseau.userData.attente = hasard(8, 16); fond.add(oiseau);
}
// [A] Papillons autour du chemin, de jour seulement
const papillons = [];
if (true) {
  const couleurs = [0xff9a2e, 0xffe14a, 0xffffff, 0xff6f91];
  for (let i = 0; i < (MOBILE ? 3 : 7); i++) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: choisir(couleurs), side: THREE.DoubleSide, transparent: true, opacity: 0 });
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), m); a.position.x = s * 0.11; const piv = new THREE.Group(); piv.add(a); piv.userData.s = s; g.add(piv); }
    g.userData = { x: hasard(-6, 6), z: hasard(-34, -4), y: hasard(0.8, 2.4), ph: hasard(0, 6), m };
    scene.add(g); papillons.push(g);
  }
}

// [A] Cerfs-volants colorés dans le ciel de jour (3 losanges qui oscillent)
const cerfs = [];
for (const c of [0xe8402a, 0xf2c200, 0x1f9fd1]) {
  const k = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  k.rotation.z = Math.PI / 4; k.position.set(hasard(-200, 200), hasard(70, 110), hasard(-420, -330)); k.userData.ph = hasard(0, 6); fond.add(k); cerfs.push(k);
}
// [A] Halo du soleil dans le ciel de jour, qui s'efface la nuit et sous la pluie
const matSoleil = new THREE.SpriteMaterial({ map: texHalo, color: 0xfff2c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5, fog: false });
const soleilHalo = new THREE.Sprite(matSoleil); soleilHalo.scale.set(260, 260, 1); soleilHalo.position.set(120, 150, -820); fond.add(soleilHalo);
// ---- Les décors de bord de route sont fabriqués une fois puis clonés (géométrie et matériaux partagés : rien à libérer)
const segments = [];
const matChemin = new THREE.MeshStandardMaterial({ map: texAsphalte([3, 12]), color: 0xe0c9a6, roughness: 0.95 });
const matHerbe = new THREE.MeshStandardMaterial({ map: texHerbe([6, 20]), roughness: 1 });
const BOIS = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.9 });
const decors = [];
// [A] Poteau électrique en bois avec sa traverse
function poteau() { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 8), BOIS); p.position.y = 2.6; const t = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.09), BOIS); t.position.y = 4.8; g.add(p, t); return g; }
// [A] Clôture de bois entre le chemin et les champs
function cloture() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 6), BOIS); p.position.set(0, 0.55, -3 + i * 1.5); g.add(p); } for (const y of [0.45, 0.85]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 6), BOIS); r.position.set(0, y, 0); g.add(r); } return g; }
// [A] Panneau triangulaire « attention tangue » au bord du chemin
function panneau() {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.5, roughness: 0.5 })); p.position.y = 1.1; g.add(p);
  const tex = toile(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#d32f2f'; c.beginPath(); c.moveTo(w / 2, 6); c.lineTo(w - 6, h - 14); c.lineTo(6, h - 14); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, 24); c.lineTo(w - 24, h - 26); c.lineTo(24, h - 26); c.closePath(); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.ellipse(w / 2, h * 0.64, 22, 14, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(w / 2 - 24, h * 0.66, 6, 0, Math.PI * 2); c.fill();
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(w / 2 + i * 6, h * 0.58); c.lineTo(w / 2 + i * 8, h * 0.44); c.lineTo(w / 2 + i * 6 + 4, h * 0.58); c.fill(); }
  });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })); f.position.set(0, 2.35, 0.05); g.add(f);
  return g;
}
// [A] Filao (arbre des bords de route) en couches de cônes vert olive
function filao() { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 5, 6), BOIS); t.position.y = 2.5; g.add(t); const v = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.9 }); [[1.3, 3.3], [1.0, 4.4], [0.7, 5.4]].forEach(([r, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, 1.5, 8), v); c.position.y = y; g.add(c); }); return g; }
// [A] Buisson de bougainvillées fleuri de magenta
function fleurs() { const g = new THREE.Group(); const v = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.9 }), r = new THREE.MeshStandardMaterial({ color: 0xd8329a, roughness: 0.6, emissive: 0x4a0a30, emissiveIntensity: 0.3 }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), i % 2 ? r : v); b.position.set(hasard(-0.5, 0.5), 0.4 + hasard(0, 0.4), hasard(-0.4, 0.4)); g.add(b); } return g; }

// [A] Borne kilométrique blanche et rouge avec son numéro
function borne() { const g = new THREE.Group(); const tex = toile(64, 64, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; c.fillRect(0, 0, w, 16); c.fillStyle = '#222'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText(String(5 + Math.floor(Math.random() * 40)), w / 2, 50); }); const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.28), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); m.position.y = 0.4; g.add(m); return g; }
// [A] Tas de cannes coupées au bord du chemin
function tasCannes() { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x9aa84a, roughness: 0.8 }); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), m); c.rotation.z = Math.PI / 2; c.rotation.y = hasard(-0.25, 0.25); c.position.set(0, 0.08 + Math.floor(i / 3) * 0.1, (i % 3 - 1) * 0.14); g.add(c); } return g; }
// [A] Panneau de direction bleu « Saint-Denis »
function panneauDirection() { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), BOIS); p.position.y = 1.2; g.add(p); const tex = toile(256, 80, (c, w, h) => { c.fillStyle = '#1f5fa8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('Saint-Denis →', w / 2, 52); }); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); f.position.set(0, 2.3, 0.06); g.add(f); return g; }
// [A] Abribus avec son toit et son banc
function abribus() { const g = new THREE.Group(); const metal = new THREE.MeshStandardMaterial({ color: 0x4a6a7a, roughness: 0.6 }); for (const x of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08), metal); p.position.set(x, 1.1, 0); g.add(p); } const t = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.2), metal); t.position.set(0, 2.25, 0.2); g.add(t); const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.35), BOIS); b.position.set(0, 0.5, -0.1); g.add(b); return g; }
// [A] Boîte aux lettres jaune sur son poteau
function boiteLettres() { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), BOIS); p.position.y = 0.55; g.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.2), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5 })); b.position.y = 1.2; g.add(b); return g; }
// [A] Fanions colorés tendus entre deux poteaux
function fanions() { const g = new THREE.Group(); const p1 = poteau(); p1.position.z = -3; const p2 = poteau(); p2.position.z = 3; g.add(p1, p2); const cs = [0xe8402a, 0xf2c200, 0x2fa84f, 0x1f6fd1]; for (let i = 0; i < 10; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), new THREE.MeshBasicMaterial({ color: cs[i % 4] })); t.rotation.x = Math.PI; t.position.set(0, 4.55 - Math.sin((i + 0.5) / 10 * Math.PI) * -0.0 - 0.1 * Math.sin((i + 0.5) / 10 * Math.PI), -2.7 + i * 0.6); g.add(t); } return g; }
function lampadaire() {
  const g = new THREE.Group(); const metal = new THREE.MeshStandardMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.5 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), metal); p.position.y = 2.2; g.add(p);
  const bras = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), metal); bras.position.set(-0.4, 4.35, 0); g.add(bras);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), matLampe); lamp.position.set(-0.85, 4.25, 0); g.add(lamp);
  const s = new THREE.Sprite(matHaloLampe); s.scale.set(2.6, 2.6, 1); s.position.set(-0.85, 4.25, 0); g.add(s);
  return g;
}
function fabriquerDecors() {
  const kazs = [{ mur: '#f4c95d' }, { mur: '#8fd3e8', toit: '#2f6f5b' }, { mur: '#f28db2', toit: '#5b6770' }, { mur: '#f6efe0', toit: '#a8402a' }];
  for (const o of kazs) { const k = kaz(o); k.scale.setScalar(0.9); decors.push({ type: 'kaz', o: k }); }
  for (let i = 0; i < 2; i++) decors.push({ type: 'arbre', o: flamboyant(1) });
  decors.push({ type: 'arbre', o: bananier(3) });
  decors.push({ type: 'borne', o: borne() }, { type: 'tas', o: tasCannes() }, { type: 'direction', o: panneauDirection() }, { type: 'abribus', o: abribus() }, { type: 'boite', o: boiteLettres() }, { type: 'fanions', o: fanions() }, { type: 'poteau', o: poteau() }, { type: 'cloture', o: cloture() }, { type: 'panneau', o: panneau() }, { type: 'filao', o: filao() }, { type: 'fleurs', o: fleurs() }, { type: 'lampe', o: lampadaire() });
}
const pris = t => decors.filter(x => x.type === t);
function decorerSegment(g) {
  if (g.userData.extra) g.remove(g.userData.extra);
  const extra = new THREE.Group();
  const cote = Math.random() < 0.5 ? -1 : 1;
  const r = Math.random();
  if (r < 0.4) { const d = choisir(pris('kaz')).o.clone(); d.position.set(cote * 9, 0, hasard(-12, 12)); d.rotation.y = -cote * Math.PI / 2; extra.add(d); }
  else if (r < 0.75) { const d = choisir(pris('arbre')).o.clone(); d.position.set(cote * 6.5, 0, hasard(-15, 15)); extra.add(d); }
  for (let i = 0; i < 2; i++) { const c = cocotier(hasard(6, 8), 0.5); c.position.set((Math.random() < 0.5 ? -1 : 1) * hasard(4.6, 5.5), 0, hasard(-18, 18)); extra.add(c); }
  // bord de route : poteaux, clôtures, panneaux, filaos, fleurs et lampadaires, côté opposé aux kaz
  const autre = -cote;
  if (Math.random() < 0.45) { const d = pris('poteau')[0].o.clone(); d.position.set(autre * 3.6, 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.4) { const d = pris('cloture')[0].o.clone(); d.position.set(autre * 4.5, 0, hasard(-10, 10)); extra.add(d); }
  if (Math.random() < 0.22) { const d = pris('panneau')[0].o.clone(); d.position.set(autre * 3.3, 0, hasard(-16, 16)); d.rotation.y = -autre * Math.PI / 2 * 0.9; extra.add(d); }
  if (Math.random() < 0.35) { const d = pris('filao')[0].o.clone(); d.position.set(autre * hasard(5.5, 7), 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.5) { const d = pris('fleurs')[0].o.clone(); d.position.set(cote * hasard(3.4, 4.2), 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.4) { const d = pris('lampe')[0].o.clone(); const c2 = Math.random() < 0.5 ? -1 : 1; d.position.set(c2 * 3.3, 0, hasard(-16, 16)); d.rotation.y = c2 > 0 ? 0 : Math.PI; extra.add(d); }
  if (Math.random() < 0.25) { const d = pris('borne')[0].o.clone(); d.position.set(autre * 3.2, 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.2) { const d = pris('tas')[0].o.clone(); d.position.set(autre * 4.1, 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.08) { const d = pris('direction')[0].o.clone(); d.position.set(autre * 3.3, 0, hasard(-14, 14)); d.rotation.y = -autre * Math.PI / 2 * 0.9; extra.add(d); }
  if (Math.random() < 0.08) { const d = pris('abribus')[0].o.clone(); d.position.set(autre * 4.0, 0, hasard(-12, 12)); d.rotation.y = autre * Math.PI / 2; extra.add(d); }
  if (Math.random() < 0.12) { const d = pris('boite')[0].o.clone(); d.position.set(cote * 3.5, 0, hasard(-16, 16)); extra.add(d); }
  if (Math.random() < 0.07) { const d = pris('fanions')[0].o.clone(); d.position.set(cote * 3.7, 0, hasard(-10, 10)); extra.add(d); }
  g.add(extra); g.userData.extra = extra;
}
function creerSegment(i) {
  const g = new THREE.Group();
  const chemin = new THREE.Mesh(new THREE.PlaneGeometry(VOIE * 3 + 0.8, SEGMENT), matChemin);
  chemin.rotation.x = -Math.PI / 2; chemin.receiveShadow = true; g.add(chemin);
  for (const x of [-VOIE / 2, VOIE / 2]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.07, SEGMENT), matLigne); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.012, 0); g.add(l); }
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(40, SEGMENT), matHerbe);
    h.rotation.x = -Math.PI / 2; h.position.set(s * 22.7, -0.01, 0); h.receiveShadow = true; g.add(h);
    const champ = champCannes(9, SEGMENT, 0.55); champ.position.set(s * 8.6, 0, 0); g.add(champ);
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
const NB_GOUTTES = MOBILE ? 150 : 260;   // [A] moins de gouttes sur mobile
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
const couleurNuage = new THREE.Color(), blanc = new THREE.Color(0xffffff), couleurChemin = new THREE.Color(0xe0c9a6), cheminMouille = new THREE.Color(0x8a7b66);
const ciel = { solI: BIOMES[0].solI, elev: BIOMES[0].elev, expo: BIOMES[0].expo, env: BIOMES[0].env, pluie: 0, nuit: 0 };
let biome = 0, dernierElev = 99;
function majBiome(dt, instant = false) {
  const b = BIOMES[biome], k = instant ? 1 : 1 - Math.exp(-dt * 0.9);
  couleurFog.lerp(tmp.set(b.fog), k); couleurSol.lerp(tmp.set(b.sol), k);
  ciel.solI += (b.solI - ciel.solI) * k; ciel.elev += (b.elev - ciel.elev) * k;
  ciel.expo += (b.expo - ciel.expo) * k; ciel.env += (b.env - ciel.env) * k; ciel.pluie += (b.pluie - ciel.pluie) * k;
  ciel.nuit = Math.max(0, Math.min(1, (0.5 - ciel.env) / 0.3));
  if (scene.fog) scene.fog.color.copy(couleurFog);
  monde.soleil.color.copy(couleurSol); monde.soleil.intensity = ciel.solI;
  monde.renderer.toneMappingExposure = ciel.expo;
  scene.environmentIntensity = ciel.env;
  if (monde.ciel && Math.abs(ciel.elev - dernierElev) > 0.15) {
    dernierElev = ciel.elev;
    monde.ciel.material.uniforms.sunPosition.value.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - ciel.elev), THREE.MathUtils.degToRad(160));
  }
  // la nuit : étoiles, lune, lampadaires allumés ; sous la pluie : chemin mouillé et nuages gris
  matEtoiles.opacity = ciel.nuit * 0.95; matLune.opacity = ciel.nuit; haloLune.material.opacity = ciel.nuit * 0.55;
  matLampe.emissiveIntensity = 0.2 + 2.4 * ciel.nuit; matHaloLampe.opacity = 0.85 * ciel.nuit;
  matChemin.roughness = 0.95 - 0.5 * ciel.pluie; matChemin.color.lerpColors(couleurChemin, cheminMouille, ciel.pluie * 0.6);
  if (lune) lune.position.y = 120 + 60 * ciel.nuit;   // [A] la lune monte dans le ciel pendant la nuit
  const dense = Math.max(ciel.nuit, ciel.pluie);
  if (scene.fog && scene.fog.isFog) { scene.fog.near = 70 - 25 * dense; scene.fog.far = 170 - 60 * dense; }   // [A] brouillard plus serré la nuit et sous la pluie
  matSoleil.opacity = 0.5 * (1 - ciel.nuit) * (1 - ciel.pluie);
  lampeFrontale.intensity = 5 * ciel.nuit;
  for (const k in matsHalo) matsHalo[k].opacity = 0.75 + 0.2 * ciel.nuit;   // [A] les halos des letchis brillent plus la nuit
  for (const c of cerfs) c.material.opacity = 0.9 * (1 - ciel.nuit) * (1 - ciel.pluie);
  couleurNuage.copy(blanc).lerp(couleurFog, 0.35 + 0.4 * ciel.pluie + 0.5 * ciel.nuit); matNuage.color.copy(couleurNuage); matNuage.opacity = 0.85 - 0.45 * ciel.nuit;
}

// ---------- Le tangue ----------
const heros = tangue(); heros.rotation.y = Math.PI; heros.scale.setScalar(ECHELLE_HEROS); scene.add(heros);
const matBouclier = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.28, depthWrite: false });
const bouclierVisuel = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), matBouclier);
bouclierVisuel.position.y = 0.55; bouclierVisuel.visible = false; heros.add(bouclierVisuel);
const anneauAimant = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff5b5b, transparent: true, opacity: 0.7 }));
anneauAimant.rotation.x = Math.PI / 2; anneauAimant.position.y = 0.5; anneauAimant.visible = false; heros.add(anneauAimant);
// [A] Anneau doré autour du tangue quand les points sont doublés
const anneauDouble = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.8 }));
anneauDouble.rotation.x = Math.PI / 2; anneauDouble.position.y = 0.9; anneauDouble.visible = false; heros.add(anneauDouble);
// [A] Anneau vert aux pattes quand le ressort est actif
const anneauRessort = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0x6ee05a, transparent: true, opacity: 0.8 }));
anneauRessort.rotation.x = Math.PI / 2; anneauRessort.position.y = 0.08; anneauRessort.visible = false; heros.add(anneauRessort);
// [A] Ombre sous le tangue : elle reste au sol et rétrécit pendant le saut, pour juger la hauteur
const ombreHeros = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
ombreHeros.rotation.x = -Math.PI / 2; ombreHeros.position.y = 0.02; scene.add(ombreHeros);


// [A] Bande lumineuse sous la voie du tangue pour mieux voir où il court
const voieLum = new THREE.Mesh(new THREE.PlaneGeometry(VOIE * 0.9, 34), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending }));
voieLum.rotation.x = -Math.PI / 2; voieLum.position.set(0, 0.015, -14); scene.add(voieLum);
// [A] Lampe frontale du tangue : elle éclaire le chemin la nuit (pas sur mobile)
const lampeFrontale = new THREE.PointLight(0xffe9b0, 0, 11, 1.6);
lampeFrontale.position.set(0, 1.4, -0.8); if (!MOBILE) heros.add(lampeFrontale);
// [A] Bandes de vitesse : plaque jaune à chevrons sur le chemin, elle accélère le tangue un instant
const texBoost = toile(64, 64, (c, w, h) => { c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd34a'; c.lineWidth = 9; for (let i = 0; i < 3; i++) { const y = 14 + i * 18; c.beginPath(); c.moveTo(10, y + 12); c.lineTo(w / 2, y); c.lineTo(w - 10, y + 12); c.stroke(); } });
const gabBoost = new THREE.Mesh(new THREE.PlaneGeometry(VOIE * 0.85, 2.2), new THREE.MeshBasicMaterial({ map: texBoost, transparent: true, opacity: 0.95 }));
gabBoost.rotation.x = -Math.PI / 2;

// ---------- État de la partie ----------
const S = {
  enCours: false, pause: false, vitesse: 10, distance: 0, letchis: 0, points: 0,
  voie: 0, y: 0, vy: 0, auSol: true, faufile: 0, plongeon: false,
  vies: 3, invincible: 0, bouclier: false, aimant: 0, serie: 0, serieMax: 0, derniereCueillette: -9,
  faufilages: 0, pertes: 0, vanilles: 0, aimants: 0, boucliers: 0,
  froles: 0, sautsPurs: 0, dores: 0, ressorts: 0, coeurs: 0, doubles: 0, ressort: 0, double: 0,
  fileVoie: 0, tampon: 0, ignore: 0, dur: 0, rafaleT: 0, rafaleProchaine: 30, eclairProchain: 8, sauve: false, defiReussi: false,
  pardon: false, lucioles: false, fovKick: 0, atterri: 0, prochainPop: 500, tChoc: 0, tPetales: 0, boost: 0, prochain: -25, prochainBonus: 0, prochainCoeur: 0, palier: 0, secousse: 0, tPoussiere: 0, temps: 0,
};
const objets = [];
if (AIDE_DEBUG) window.__tang = { S, objets, heros, camera, monde, perdu: () => perdu() };   // tests uniquement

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
    const c = new THREE.Group(); c.add(o);
    // [A] Phares jaunes à l'avant des voitures : ils brillent plus la nuit
    const phare = new THREE.MeshBasicMaterial({ color: 0xfff1b0 });
    for (const x of [-0.42, 0.42]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), phare); p.position.set(x, 0.45, 1.0); c.add(p); }
    o = c;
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

// ---------- Letchis, vanille, aimant, bouclier, cœur, ressort, double ----------
const geoLetchi = letchi(0.26);
let gabDore = null;
function letchiDore() {
  if (gabDore) return gabDore;
  gabDore = geoLetchi.clone();
  gabDore.traverse(m => { if (m.material) { m.material = m.material.clone(); if (m.material.color) m.material.color.set(0xffc93a); if ('emissive' in m.material) { m.material.emissive.set(0xb07a00); m.material.emissiveIntensity = 0.8; } } });
  gabDore.scale.setScalar(1.35); return gabDore;
}
function letchiAt(v, z, y = 0.8, dore = false) {
  const o = (dore ? letchiDore() : geoLetchi).clone(); o.position.set(v * VOIE, y, z); halo(o, dore ? 0xffd34a : 0xff3355, dore ? 2.1 : 1.35);
  scene.add(o);
  objets.push({ type: 'letchi', dore, o, v, y, profondeur: 0.5, ph: Math.random() * 6 });
}
// [A] Letchi doré (rare, vaut 5 letchis) : un letchi sur 25 en moyenne dans les lignes, après 200 m
const peutEtreDore = () => S.distance > 200 && Math.random() < (mode === 'probleme' ? 0.06 : 0.04);   // [A] un peu plus de letchis dorés en mode problème
function ligne(v, z0, n = 5, y = 0.8) { for (let k = 0; k < n; k++) letchiAt(v, z0 - k * 1.4, y, peutEtreDore()); }
function arc(v, zc) { [0.85, 1.4, 1.85, 1.4, 0.85].forEach((y, k) => letchiAt(v, zc + 2.4 - k * 1.2, y)); }
function serpent(v0, z0) { let v = v0; for (let k = 0; k < 8; k++) { letchiAt(v, z0 - k * 1.4); if (k % 3 === 2) v = Math.max(-1, Math.min(1, v + (v > 0 ? -1 : v < 0 ? 1 : (Math.random() < 0.5 ? -1 : 1)))); } }
// [A] Escalier de letchis : ils montent et descendent en marches, il faut sauter pour tous les prendre
function escalier(v, z0) { for (let k = 0; k < 7; k++) letchiAt(v, z0 - k * 1.3, 0.8 + [0, 0.5, 1.0, 1.5, 1.0, 0.5, 0][k]); }
let gabVanille = null, gabAimant = null, gabBouclier = null, gabCoeur = null, gabRessort = null, gabDouble = null;
function special(type, v, z) {
  let o, couleurHalo = 0xffffff;
  if (type === 'vanille') { gabVanille ||= vanille(); o = gabVanille.clone(); o.scale.setScalar(0.5); couleurHalo = 0xffe9a8; }
  else if (type === 'aimant') {
    if (!gabAimant) {
      gabAimant = new THREE.Group();
      const rouge = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.4, metalness: 0.3, emissive: 0x500a0a, emissiveIntensity: 0.5 });
      const arcA = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 20, Math.PI), rouge); arcA.rotation.z = Math.PI; gabAimant.add(arcA);
      const blanc = new THREE.MeshStandardMaterial({ color: 0xf3f3f3, roughness: 0.3, metalness: 0.6 });
      for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12), blanc); b.position.set(x, 0.0, 0); gabAimant.add(b); }
    }
    o = gabAimant.clone(); o.scale.setScalar(1.15); couleurHalo = 0xff5b5b;
  } else if (type === 'bouclier') {
    if (!gabBouclier) {
      gabBouclier = new THREE.Group();
      gabBouclier.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: 0x7fe6ff, emissive: 0x2f9bd4, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 })));
      gabBouclier.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    }
    o = gabBouclier.clone(); couleurHalo = 0x7fe6ff;
  } else if (type === 'coeur') {
    // [A] Cœur : rend une vie perdue
    if (!gabCoeur) {
      const f = new THREE.Shape(); f.moveTo(0, -0.34); f.bezierCurveTo(-0.62, 0.04, -0.4, 0.52, 0, 0.2); f.bezierCurveTo(0.4, 0.52, 0.62, 0.04, 0, -0.34);
      gabCoeur = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xe8284a, emissive: 0x7a0a1e, emissiveIntensity: 0.6, roughness: 0.35 }));
      gabCoeur.geometry.translate(0, 0, -0.08);
    }
    o = gabCoeur.clone(); o.scale.setScalar(1.05); couleurHalo = 0xff4a6a;
  } else if (type === 'ressort') {
    // [A] Ressort : super saut pendant 8 secondes
    if (!gabRessort) {
      gabRessort = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x6ee05a, emissive: 0x1f6a18, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.4 });
      for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.26 - i * 0.02, 0.05, 8, 18), m); t.rotation.x = Math.PI / 2; t.position.y = -0.2 + i * 0.13; gabRessort.add(t); }
    }
    o = gabRessort.clone(); o.scale.setScalar(1.15); couleurHalo = 0x6ee05a;
  } else {
    // [A] Étoile dorée : les points comptent double pendant 10 secondes
    if (!gabDouble) {
      const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.38, a = Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? f.lineTo(x, y) : f.moveTo(x, y); } f.closePath();
      gabDouble = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xb07a00, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.5 }));
      gabDouble.geometry.translate(0, 0, -0.05);
    }
    o = gabDouble.clone(); couleurHalo = 0xffd34a;
  }
  halo(o, couleurHalo, 1.9);
  o.position.set(v * VOIE, 0.9, z); scene.add(o);
  objets.push({ type, o, v, y: 0.9, profondeur: 0.6, ph: Math.random() * 6 });
}

// [A] Plaque de vitesse posée sur une voie libre
function padBoost(v, z) {
  const o = gabBoost.clone(); o.position.set(v * VOIE, 0.03, z); scene.add(o);
  objets.push({ type: 'boost', o, v, profondeur: 1.0 });
}

// ---------- Génération du parcours (toujours une voie libre) ----------
const bas = () => choisir(['galets', 'bambou']);
// [A] Les rangées d'un même motif sont espacées d'au moins 0,7 s de course, pour avoir le temps de changer de voie
const ecartRang = () => Math.max(7, S.vitesse * 0.7);
// Chaque motif renvoie { dur: difficulté 0 à 2, long: longueur en plus à laisser derrière, libre: voie sûre pour un bonus }
function motif(z, d, m) {
  const voies = melanger([-1, 0, 1]);
  const r = Math.random();
  if (d < 60) { obstacle(bas(), voies[0], z); ligne(voies[2], z + 3); return { dur: 0, long: 0, libre: voies[2] }; }
  // [A] Après trois motifs difficiles de suite, un motif de repos : une longue ligne de letchis (et parfois un escalier)
  if (S.dur >= 3) { S.dur = 0; ligne(voies[2], z + 3, 7); if (Math.random() < 0.5) escalier(voies[0], z - 2); return { dur: 0, long: 0, libre: voies[2] }; }
  if (r < 0.20) { obstacle(bas(), voies[0], z); ligne(voies[2], z + 3); if (Math.random() < 0.6) arc(voies[0], z); return { dur: 1, long: 0, libre: voies[2] }; }
  if (r < 0.36) { obstacle('voiture', voies[0], z); obstacle(bas(), voies[1], z); ligne(voies[2], z + 3); return { dur: 1, long: 0, libre: voies[2] }; }
  if (r < 0.45) { obstacle('voiture', voies[0], z); obstacle('voiture', voies[1], z - 2); ligne(voies[2], z + 3); return { dur: 2, long: 2, libre: voies[2] }; }
  if (r < 0.54 && d > m.hautDe) {
    obstacle('haut', 0, z); ligne(voies[0], z + 5, 3);
    // [A] Tunnel de branches : deux branches à la suite (après 300 m de plus), assez loin l'une de l'autre pour se relever
    if (d > m.hautDe + 300 && Math.random() < 0.4) { const dz = Math.max(16, S.vitesse * 1.4); obstacle('haut', 0, z - dz); return { dur: 2, long: dz, libre: voies[0] }; }
    return { dur: 1, long: 0, libre: voies[0] };
  }
  if (r < 0.62 && d > 250) {
    // [A] Slalom : à chaque rangée deux voies sont bloquées et la voie libre se décale d'un cran
    let libre = voies[0], pas = ecartRang();
    for (let k = 0; k < 4; k++) {
      for (const v of [-1, 0, 1]) if (v !== libre) obstacle(bas(), v, z - k * pas);
      ligne(libre, z - k * pas + pas * 0.55, 3);
      const voisines = [libre - 1, libre + 1].filter(v => v >= -1 && v <= 1); libre = choisir(voisines);
    }
    return { dur: 2, long: 3 * pas, libre };
  }
  if (r < 0.70 && d > 200) {
    // [A] Couloir : trois rangées de deux obstacles, la même voie reste libre, longue ligne de letchis dedans
    const pas = Math.max(5, ecartRang() * 0.6);
    for (let k = 0; k < 3; k++) for (const v of [-1, 0, 1]) if (v !== voies[0]) obstacle(bas(), v, z - k * pas);
    ligne(voies[0], z + 3, 8);
    return { dur: 2, long: 2 * pas + 3, libre: voies[0] };
  }
  if (r < 0.76 && d > 400) {
    // [A] Pont : une rangée de galets sur les trois voies à sauter, avec un arc de letchis au-dessus de chacune
    for (const v of [-1, 0, 1]) { obstacle('galets', v, z); arc(v, z); }
    return { dur: 2, long: 3, libre: voies[0] };
  }
  if (r < 0.80 && m.vitesseVoitures > 0 && d > 350) {
    // [A] Voiture qui fonce : plus rapide que les autres, mode « Mi rode problèm » seulement
    obstacle('voiture', voies[0], z - 8, { vz: m.vitesseVoitures * 1.7 }); obstacle(bas(), voies[1], z); ligne(voies[2], z + 3);
    return { dur: 2, long: 4, libre: voies[2] };
  }
  if (r < 0.88) { serpent(choisir([-1, 0, 1]), z + 2); return { dur: 0, long: 0, libre: voies[2] }; }
  if (r < 0.94) { escalier(choisir([-1, 0, 1]), z + 2); return { dur: 0, long: 0, libre: voies[2] }; }
  ligne(choisir([-1, 0, 1]), z + 3, 6); return { dur: 0, long: 0, libre: voies[2] };
}
function generer(zLimite) {
  while (S.prochain > zLimite) {
    const z = S.prochain, d = S.distance, m = M();
    const res = motif(z, d, m);
    S.dur = res.dur > 0 ? S.dur + 1 : S.dur;
    // bonus rares : aimant, bouclier, ressort, étoile, cœur, vanille (toujours sur une voie sûre)
    S.prochainBonus -= 1; S.prochainCoeur -= 1;
    const zb = z - res.long - 6;
    if (S.prochainBonus <= 0 && d > 100) {
      S.prochainBonus = Math.round(hasard(9, 14));
      special(choisir(['aimant', 'bouclier', 'bouclier', 'ressort', 'double']), res.libre, zb);
    } else if (d > 250 && S.vies < m.vies && S.prochainCoeur <= 0) { S.prochainCoeur = 35; special('coeur', res.libre, zb); }
    else if (Math.random() < 0.07) special('vanille', res.libre, zb);
    else if (d > 150 && Math.random() < 0.08) padBoost(res.libre, zb + 2);
    // [A] Mode tranquille : quand il ne reste qu'une vie, les motifs s'espacent de 20 % pour laisser souffler
    const aide = mode === 'trankil' && S.vies <= 1 ? 1.2 : 1;
    S.prochain -= Math.max(m.reaction * S.vitesse, hasard(11, 16) * m.ecart - Math.min(S.vitesse * 0.12, 3)) * aide + res.long;
  }
}

// ---------- Interface supplémentaire (DOM) ----------
const css = document.createElement('style');
css.textContent = `
.tk-score{position:fixed;z-index:11;left:50%;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));padding:4px 16px;border-radius:999px;background:rgba(20,30,40,.55);color:#fff;font:800 20px/1.2 system-ui,sans-serif;letter-spacing:.5px;pointer-events:none;display:none;backdrop-filter:blur(4px)}
.tk-score small{display:block;font:600 10px/1 system-ui,sans-serif;opacity:.75;text-align:center;letter-spacing:1px}
.tk-puces{position:fixed;z-index:11;left:50%;transform:translateX(-50%);top:134px;display:flex;gap:8px;pointer-events:none}
@media (orientation:landscape){.tk-puces{left:auto;right:calc(var(--marge,16px) + 8px);transform:none;top:66px;flex-direction:column;align-items:flex-end;gap:6px}}
.tk-puce{white-space:nowrap;padding:3px 10px;border-radius:999px;color:#fff;font:700 13px/1.3 system-ui,sans-serif;background:rgba(20,30,40,.6);border:2px solid var(--c,#fff)}
.tk-barre{position:fixed;z-index:11;left:50%;transform:translateX(-50%);top:calc(max(10px,env(safe-area-inset-top)) + 40px);width:min(160px,36vw);height:5px;border-radius:6px;background:rgba(255,255,255,.28);pointer-events:none;display:none;overflow:hidden}
.tk-barre i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd34a,#ff7a3a);border-radius:6px}
.tk-vignette{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(255,255,255,.35) 100%)}
.tk-eclair{position:fixed;inset:0;z-index:6;pointer-events:none;background:#fff;opacity:0}
@keyframes tkBat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
.tk-bat{display:inline-block;animation:tkBat .7s ease-in-out infinite}
@keyframes tkFlash{0%{filter:brightness(2.2)}100%{filter:brightness(1)}}
.tk-flash{animation:tkFlash .6s ease-out}
@keyframes tkClig{0%,100%{opacity:1}50%{opacity:.25}}
.tk-clig{animation:tkClig .5s linear infinite}
.tk-choc{position:fixed;inset:0;z-index:6;pointer-events:none;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 45%,rgba(255,30,30,.55) 100%);opacity:0}
.tk-compte{position:fixed;z-index:12;left:50%;top:60%;transform:translate(-50%,-50%);font:900 min(20vw,96px)/1 system-ui,sans-serif;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.45);pointer-events:none;display:none}
`;
document.head.append(css);
// [A] Score en direct, avec le nombre de mètres, au centre en haut
const hudScore = ui.el('div', 'tk-score', '0<small>POINTS</small>');
hudScore.lastChild.textContent = 'POINTS' + (M().mult > 1 ? ' ×' + String(M().mult).replace('.', ',') : '');   // [A] le multiplicateur du mode s'affiche sous le score
// [A] Pastilles des bonus actifs avec le temps restant (aimant, bouclier, ressort, double)
const hudPuces = ui.el('div', 'tk-puces', '');
// [A] Barre de progression vers le prochain moment de la journée
const hudBarre = ui.el('div', 'tk-barre', '<i></i>');
// [A] Bords du champ qui blanchissent quand on va vite
const hudVignette = ui.el('div', 'tk-vignette', '');
// [A] Éclairs pendant l'averse
const hudEclair = ui.el('div', 'tk-eclair', '');
// [A] Compte à rebours 3, 2, 1 avant de partir
const hudCompte = ui.el('div', 'tk-compte', '');
// [A] Bords de l'écran qui rougissent quand le tangue est touché
const hudChoc = ui.el('div', 'tk-choc', '');
hudScore.setAttribute('aria-label', 'Score');   // [A] le score a un nom pour les lecteurs d'écran
document.body.append(hudScore, hudPuces, hudBarre, hudVignette, hudEclair, hudChoc, hudCompte);
const COULEURS_BARRE = ['#ffd34a,#ff7a3a', '#ff9a4a,#e0507a', '#8ac3e0,#4f86c6', '#b9a6ff,#5b6bd6'];   // [A] la barre change de couleur selon le moment de la journée
let chipsTexte = '';
function majPuces() {
  const l = [];
  if (S.bouclier) l.push(['#7fe6ff', 'Bouclier', 9]);
  if (S.aimant > 0) l.push(['#ff5b5b', 'Aimant ' + Math.ceil(S.aimant), S.aimant]);
  if (S.ressort > 0) l.push(['#6ee05a', 'Ressort ' + Math.ceil(S.ressort), S.ressort]);
  if (S.double > 0) l.push(['#ffd34a', '×2 ' + Math.ceil(S.double), S.double]);
  if (multSerie() > 1) l.push(['#ffa84a', 'Série ×' + multSerie(), 9]);   // [A] multiplicateur de série affiché
  const t = l.map(x => x[1] + (x[2] <= 2 ? '!' : '')).join(';');
  if (t === chipsTexte) return;
  // [A] la pastille clignote pendant ses deux dernières secondes
  chipsTexte = t; hudPuces.innerHTML = l.map(([c, n, r]) => `<span class="tk-puce${r <= 2 ? ' tk-clig' : ''}" style="--c:${c}">${n}</span>`).join('');
}
const scoreCourant = () => Math.round(Math.floor(S.distance) * M().mult + S.points);
const gagner = n => {
  S.points += Math.round(n * M().mult * (S.double > 0 ? 2 : 1));
  // [A] le score gonfle un instant à chaque gain
  if (!CALME && hudScore.animate) hudScore.animate([{ transform: 'translateX(-50%) scale(1.14)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 160 });
};
const flashEcran = (el, o, ms) => { el.style.transition = 'none'; el.style.opacity = String(o); requestAnimationFrame(() => { el.style.transition = `opacity ${ms}ms ease-out`; el.style.opacity = '0'; }); };

// ---------- Contrôles ----------
function gauche() { if (!S.enCours || S.pause) return; if (S.voie > -1) { S.voie--; S.dernierChangement = S.temps; son.clic(); } }
function droite() { if (!S.enCours || S.pause) return; if (S.voie < 1) { S.voie++; S.dernierChangement = S.temps; son.clic(); } }
function sauter() {
  if (!S.enCours || S.pause) return;
  // [A] Saut gardé 0,15 s en mémoire : si on glisse juste avant d'atterrir, le saut part à l'atterrissage
  if (!S.auSol || S.faufile > 0) { S.tampon = 0.15; return; }
  S.vy = S.ressort > 0 ? 13 : 9.2; S.auSol = false; son.saut();
  monde.particules.jet(heros.position.clone(), 0xb8a58a, { n: 6, vitesse: 1.2, vie: 0.35, taille: 0.05 });
  if (S.ressort > 0) { S.ressorts++; monde.particules.jet(heros.position.clone(), 0x6ee05a, { n: 14, vitesse: 2.4, vie: 0.5, eclat: 1.6 }); }
}
function faufiler() {
  if (!S.enCours || S.pause) return;
  if (!S.auSol) { S.vy = -16; S.plongeon = true; return; }
  if (S.faufile > 0) return;
  S.faufile = 0.8; son.pose();
}
let depart = null, utilise = false;
const canvas = monde.renderer.domElement;
canvas.style.touchAction = 'none';   // [A] Le navigateur ne fait plus défiler ni zoomer pendant les glissés
const SEUIL = MOBILE ? 22 : 28;       // [A] Seuil de glissé plus court sur écran tactile
canvas.addEventListener('pointerdown', e => { depart = { x: e.clientX, y: e.clientY }; utilise = false; });
canvas.addEventListener('pointermove', e => {
  if (!depart || !S.enCours || S.pause) return;
  const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
  if (Math.hypot(dx, dy) < SEUIL) return;
  utilise = true;
  if (Math.abs(dx) > Math.abs(dy)) { dx < 0 ? gauche() : droite(); }
  else if (dy < 0) sauter(); else faufiler();
  depart = { x: e.clientX, y: e.clientY };   // [A] Glissés enchaînés : on peut continuer sans lever le doigt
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
  if (e.repeat) return;   // [A] Une touche maintenue ne répète plus l'action
  if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'a') gauche();
  if (e.key === 'ArrowRight' || e.key === 'd') droite();
  if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'z' || e.key === 'w') sauter();
  if (e.key === 'ArrowDown' || e.key === 's') faufiler();
  if (e.key === 'Escape' || e.key === 'p') mettrePause();
});
// [A] Manette de jeu : croix ou stick pour les directions, A pour sauter, B pour se faufiler, Start pour la pause
let manette = { g: false, d: false, h: false, b: false, a: false, bb: false, st: false };
function lireManette() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && [...pads].find(x => x);
  if (!p) return;
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = i => !!(p.buttons[i] && p.buttons[i].pressed);
  const e = { g: ax < -0.5 || b(14), d: ax > 0.5 || b(15), h: ay < -0.6 || b(12), b: ay > 0.6 || b(13), a: b(0), bb: b(1), st: b(9) };
  if (e.g && !manette.g) gauche(); if (e.d && !manette.d) droite();
  if ((e.h && !manette.h) || (e.a && !manette.a)) sauter();
  if ((e.b && !manette.b) || (e.bb && !manette.bb)) faufiler();
  if (e.st && !manette.st) mettrePause();
  manette = e;
}

// ---------- Bouton pause ----------
const bPause = ui.el('button', 'k-btn-rond zone-interactive', '<svg width="20" height="20" viewBox="0 0 24 24"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>');
bPause.setAttribute('aria-label', 'Pause');
bPause.style.cssText = 'display:none;position:fixed;z-index:12;left:calc(var(--marge) + 8px);bottom:max(18px, env(safe-area-inset-bottom))';
function mettrePause() {
  if (!S.enCours || S.pause) return;
  S.pause = true;
  // [A] Écran de pause avec le score, le rang et le record du mode ; elle rappelle aussi le moment de la journée et le défi du jour
  ui.ecran({ titre: 'Pause', sousTitre: `${Math.floor(S.distance)} m · ${S.letchis} letchis`, texte: `${BIOMES[biome].nom} · ${RANGS[rangDe(lireStats().distance)].nom}<br>Score : ${scoreCourant()} · Record : ${record(mode)}<br><small>Défi du jour : ${defiDuJour().txt}</small>`, boutons: [{ id: 'ok', texte: 'Reprendre' }] }).then(() => { S.pause = false; });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mettrePause(); });
window.addEventListener('blur', () => mettrePause());   // [A] Pause aussi quand la fenêtre perd le focus

// ---------- Interface ----------
const coeurs = () => '♥'.repeat(Math.max(0, S.vies)) + '<span style="opacity:.28">' + '♥'.repeat(Math.max(0, M().vies - S.vies)) + '</span>';
function majVies() { if (ui.valeurs.vies) ui.valeurs.vies.innerHTML = (S.vies === 1 && M().vies > 1) ? '<span class="tk-bat">' + coeurs() + '</span>' : coeurs(); }   // [A] les cœurs battent à la dernière vie
// [A] Paliers de série plus rapprochés : 5, 10, 25, 50, 100 (au lieu de 10, 25, 50, 100)
function palierSerie(n) {
  if (n === 5 || n === 10 || n === 25 || n === 50 || n === 100) { ui.bulle('Série ×' + n + ' !'); E('combo', { n: Math.min(6, Math.floor(n / 10) + 1) }); }
}

// ---------- Déroulement ----------
function multSerie() { return 1 + Math.min(2, Math.floor(S.serie / 10) * 0.5); }
function cueillir(o) {
  const pos = o.o.position.clone();
  if (o.type === 'vanille') { S.letchis += 10; S.vanilles++; gagner(100); son.victoire(); ui.bulle('Vanille ! +10'); E('pepite'); vib(30); }
  else if (o.type === 'aimant') { S.aimant = 9; S.aimants++; son.succes(); ui.bulle('Aimant !'); E('bonus'); vib(25); }
  else if (o.type === 'bouclier') { S.bouclier = true; S.boucliers++; son.succes(); ui.bulle('Bouclier !'); E('bonus'); vib(25); }
  else if (o.type === 'boost') { S.boost = 1.6; gagner(20); ui.bulle('Turbo !'); E('bonus'); son.souffle(); S.fovKick = 9; vib(20); }
  else if (o.type === 'coeur') {
    // [A] Le cœur rend une vie, ou donne 50 points si on les a toutes
    if (S.vies < M().vies) { S.vies++; S.coeurs++; majVies(); ui.bulle('Une vie en plus !'); } else { gagner(50); ui.bulle('Cœur ! +50'); }
    son.succes(); E('bonus'); vib(25);
  }
  else if (o.type === 'ressort') { S.ressort = 8; son.succes(); ui.bulle('Super saut ! Glisse en haut'); E('bonus'); vib(25); }
  else if (o.type === 'double') { S.double = 10; S.doubles++; son.succes(); ui.bulle('Points ×2 !'); E('bonus'); vib(25); }
  else {
    const n = o.dore ? 5 : 1;
    S.letchis += n; if (o.dore) { S.dores++; ui.bulle('Letchi doré ! +5'); E('pepite'); son.victoire(); }
    S.serie = (S.temps - S.derniereCueillette < (mode === 'trankil' ? 1.5 : 1.3)) ? S.serie + 1 : 1;   // [A] série plus longue à tenir en mode tranquille (1,5 s)
    S.derniereCueillette = S.temps; S.serieMax = Math.max(S.serieMax, S.serie);
    gagner(10 * n * multSerie());
    if (!o.dore) son.piece();
    palierSerie(S.serie);
    if (S.letchis % 10 === 0) E('bonus');
  }
  if (o.type !== 'letchi' || o.dore) S.fovKick = 6;   // [A] le champ de vision s'élargit un instant à chaque bonus
  const couleur = { boost: 0xffd34a, vanille: 0xffe9a8, aimant: 0xff6b6b, bouclier: 0x7fe6ff, coeur: 0xff4a6a, ressort: 0x6ee05a, double: 0xffd34a }[o.type] || (o.dore ? 0xffc93a : 0xd02040);
  const gros = o.type !== 'letchi';
  monde.particules.jet(pos, couleur, { n: gros || o.dore ? 22 : 10, vitesse: gros ? 3.6 : 2.5, vie: 0.55, eclat: 1.7 });
  ui.maj('letchis', S.letchis);
}
function toucher(obj) {
  if (S.invincible > 0) return false;
  if (S.bouclier) {
    S.bouclier = false; S.invincible = 1.5; son.erreur(); vib(40);
    monde.particules.jet(heros.position.clone().setY(0.6), 0x7fe6ff, { n: 26, vitesse: 4, vie: 0.6, eclat: 2 });
    ui.bulle('Bouclier brisé !'); E('presque'); S.secousse = 0.3;
    return false;
  }
  // [A] Mode tranquille : le premier choc sur les 80 premiers mètres est pardonné
  if (mode === 'trankil' && !S.pardon && S.distance < 80) { S.pardon = true; S.invincible = 1.5; ui.bulle('Premier choc pardonné'); son.erreur(); return false; }
  if (S.serie >= 10) ui.bulle('Série perdue : ' + S.serie);   // [A] on dit quelle série on vient de perdre
  S.vies--; S.pertes++; S.serie = 0; S.invincible = 2.0; S.vitesse *= 0.82; S.secousse = 0.55;   // [A] choc plus doux : 2 s d'invincibilité, ralentissement de 18 %
  son.erreur(); E('erreur'); majVies(); vib(90); if (S.vies > 0) ui.bulle(choisir(['Aïe !', 'Ouille !', 'Bam !']));   // [A] cris variés
  if (!CALME) flashEcran(hudChoc, 0.9, 500);
  monde.particules.jet(heros.position.clone().setY(0.6), 0xffc928, { n: 24, vitesse: 4, vie: 0.6, eclat: 2 });
  if (S.vies <= 0) { perdu(); return true; }
  // [A] Message d'encouragement à la dernière vie
  if (S.vies === 1 && M().vies > 1) ui.bulle('Dernière vie, courage !');
  return false;
}
// [A] Aide affichée une seule fois dans la vie du joueur, la première fois qu'un obstacle arrive
const AIDES = { obstacle: 'Glisse vers le haut pour sauter !', haut: 'Glisse vers le bas !', voiture: 'Glisse sur le côté !' };

const roulis = { v: 0 };
monde.chaque((dt0, t) => {
  const dt = Math.min(dt0, 0.05);
  heros.maj(t, S.enCours ? S.vitesse / 11 : 0.3);
  fond.position.z = camera.position.z - 6;
  lireManette();
  for (const o of objets) {
    if (o.type === 'obstacle' || o.type === 'haut' || o.type === 'boost') continue;
    o.o.rotation.y += dt * (o.dore ? 6 : 3);   // [A] le letchi doré tourne deux fois plus vite
    // [A] Les letchis et les bonus flottent doucement
    if (o.y !== undefined) o.o.position.y = o.y + Math.sin(t * 3 + o.ph) * 0.08;
  }
  majBiome(dt);
  // [A] Les gouttes tombent plus fort pendant une rafale
  majPluie(dt, Math.min(1, ciel.pluie + (S.rafaleT > 0 ? 0.25 : 0)), S.enCours ? S.vitesse : 6);
  bouclierVisuel.visible = S.bouclier; anneauAimant.visible = S.aimant > 0; anneauDouble.visible = S.double > 0; anneauRessort.visible = S.ressort > 0;
  if (S.aimant > 0) anneauAimant.rotation.z += dt * 4;
  if (S.double > 0) anneauDouble.rotation.z -= dt * 3;
  // nuages qui dérivent, paille-en-queue, papillons (le jour seulement)
  matEtoiles.size = 2.2 + Math.sin(t * 3) * 0.6;   // [A] les étoiles scintillent
  for (const c of cerfs) { c.rotation.z = Math.PI / 4 + Math.sin(t * 1.3 + c.userData.ph) * 0.25; c.position.y += Math.sin(t * 0.8 + c.userData.ph) * dt * 2; }
  for (const n of nuages) { n.position.x += dt * 1.2; if (n.position.x > 300) n.position.x = -300; }
  {
    const d = oiseau.userData; d.attente -= dt;
    if (d.attente <= 0 && !oiseau.visible && ciel.nuit < 0.3) { oiseau.visible = true; d.t = 0; oiseau.position.set(-120, hasard(30, 55), -220); }
    if (oiseau.visible) {
      d.t += dt; oiseau.position.x += dt * 22; oiseau.position.y += Math.sin(d.t * 1.2) * dt * 1.5;
      const bat = Math.sin(d.t * 7) * 0.5;
      const g = oiseau.getObjectByName('pivG'), dd = oiseau.getObjectByName('pivD'); if (g) g.rotation.z = bat; if (dd) dd.rotation.z = -bat;
      oiseau.rotation.y = -Math.PI / 2;
      if (oiseau.position.x > 130) { oiseau.visible = false; d.attente = hasard(10, 22); }
    }
  }
  for (const p of papillons) {
    const u = p.userData; u.m.opacity += ((ciel.nuit < 0.3 && ciel.pluie < 0.3 ? 0.95 : 0) - u.m.opacity) * Math.min(1, dt * 2);
    p.visible = u.m.opacity > 0.02;
    if (!p.visible) continue;   // [A] les papillons invisibles ne sont plus animés
    p.position.set(u.x + Math.sin(t * 0.9 + u.ph) * 0.8, u.y + Math.sin(t * 1.7 + u.ph) * 0.3, u.z + (S.enCours ? 0 : 0));
    const b = Math.sin(t * 14 + u.ph) * 0.9; p.children.forEach(c => { c.rotation.z = c.userData.s * b; });
    if (S.enCours) { u.z += S.vitesse * dt; if (u.z > 6) { u.z = hasard(-40, -20); u.x = hasard(-6, 6); } }
  }
  voieLum.position.x += (S.voie * VOIE - voieLum.position.x) * Math.min(1, dt * 12);
  // l'ombre reste au sol
  ombreHeros.position.x = heros.position.x; ombreHeros.position.z = heros.position.z;
  { const k = 1 / (1 + S.y * 0.7); ombreHeros.scale.set(k, k, 1); ombreHeros.material.opacity = 0.35 * k; ombreHeros.visible = heros.visible; }
  if (!S.enCours || S.pause) return;

  // [A] Compte à rebours : le monde attend 3, 2, 1
  if (S.compte > 0) {
    S.compte -= dt;
    const n = Math.ceil(S.compte);
    hudCompte.style.display = n > 0 ? 'block' : 'none'; if (hudCompte.textContent !== String(n)) { hudCompte.textContent = n; if (n > 0) son.clic(); }
    if (S.compte <= 0) { hudCompte.style.display = 'none'; ui.bulle(mode === 'probleme' ? 'Attention, ça va vite !' : 'Cours !'); E('debut'); }   // [A] message d'avertissement en mode problème
    return;
  }

  S.temps += dt;
  const m = M();
  const cibleV = Math.min(m.v0 + S.distance / m.pente, m.vmax);
  S.vitesse += Math.sign(cibleV - S.vitesse) * Math.min(Math.abs(cibleV - S.vitesse), dt * 4);   // [A] la vitesse revient plus vite après un choc
  if (S.boost > 0) { S.boost -= dt; S.vitesse = Math.min(m.vmax * 1.15, S.vitesse + dt * 14); }   // [A] plaque de vitesse : le tangue accélère 1,6 s
  const dz = S.vitesse * dt;
  S.distance += dz;
  if (S.aimant > 0) S.aimant -= dt;
  if (S.ressort > 0) S.ressort -= dt;
  if (S.double > 0) S.double -= dt;
  if (S.tampon > 0) S.tampon -= dt;

  for (const s of segments) { s.position.z += dz; if (s.position.z > SEGMENT) { s.position.z -= SEGMENT * NB_SEGMENTS; decorerSegment(s); } }
  for (const o of objets) o.o.position.z += dz + (o.vz || 0) * dt;
  S.prochain += dz;
  generer(-110);

  const palier = Math.floor(S.distance / 250);
  if (palier > S.palier) {
    S.palier = palier;
    const nb = Math.floor(S.distance / LONGUEUR_BIOME) % BIOMES.length;
    if (nb !== biome) { biome = nb; ui.bulle(BIOMES[biome].nom); if (BIOMES[biome].pluie) son.souffle(); }
    else ui.bulle(palier * 250 + ' m ! ' + choisir(['Bravo !', 'Quel tangue !', 'Ça roule !', 'Continue !']));   // [A] encouragements variés tous les 250 m
    E('niveau'); vib(20);   // [A] petite vibration à chaque palier
    S.points += palier * 10;   // [A] prime de distance : 10 points × le numéro du palier
    if (ui.valeurs.distance) { ui.valeurs.distance.classList.remove('tk-flash'); void ui.valeurs.distance.offsetWidth; ui.valeurs.distance.classList.add('tk-flash'); }   // [A] le compteur de distance s'illumine à chaque palier
    hudBarre.firstChild.style.background = 'linear-gradient(90deg,' + COULEURS_BARRE[biome % COULEURS_BARRE.length] + ')';
  }
  // [A] Rafales de vent en mode « Mi rode problèm » : bulle, souffle, pluie et caméra qui penche
  if (m.rafale && S.temps > S.rafaleProchaine) { S.rafaleT = 3.5; S.rafaleProchaine = S.temps + hasard(25, 40); ui.bulle('Rafale de vent !'); son.souffle(); }
  if (S.rafaleT > 0) {
    S.rafaleT -= dt; S.tPetales -= dt;
    // [A] les rafales emportent des pétales de fleurs
    if (S.tPetales <= 0) { S.tPetales = 0.12; monde.particules.jet(new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 7, hasard(0.8, 3), hasard(-14, -4)), 0xff9ab8, { n: 2, vitesse: 3, vie: 1.2, taille: 0.07 }); }
  }
  // [A] Lucioles la nuit grâce à KwFX (une seule fois par partie)
  if (!S.lucioles && ciel.nuit > 0.6 && fx) { S.lucioles = true; try { S.ml = fx.megaLumieres({ nuit: 0, z: 3 }); S.ml.lucioles(MOBILE ? 6 : 14); } catch (e) { /* rien */ } }
  else if (S.lucioles && ciel.nuit < 0.15 && S.ml) { try { S.ml.lucioles(0); } catch (e) { /* rien */ } S.ml = null; S.lucioles = false; }   // elles repartent au lever du jour
  // [A] Éclairs sous l'averse
  if (!CALME && ciel.pluie > 0.5 && S.temps > S.eclairProchain) {
    S.eclairProchain = S.temps + hasard(7, 15); hudEclair.style.transition = 'none'; hudEclair.style.opacity = '0.55';
    requestAnimationFrame(() => { hudEclair.style.transition = 'opacity .5s ease-out'; hudEclair.style.opacity = '0'; });
  }
  // aides, une seule fois
  for (const o of objets) {
    if (o.aide || o.o.position.z < -32 || o.o.position.z > -20) continue;
    const cle = o.type === 'haut' ? 'haut' : o.type === 'obstacle' ? (o.genre === 'voiture' ? 'voiture' : 'obstacle') : null;
    if (!cle) continue;
    o.aide = true;
    if (!S.aideVue && !stock.lire('tang-aide-' + cle, false)) { S.aideVue = true; stock.ecrire('tang-aide-' + cle, true); ui.bulle(AIDES[cle]); }
  }
  // [A] Klaxon quand une voiture arrive dans notre voie
  for (const o of objets) if (o.genre === 'voiture' && !o.klaxonne && o.v === S.voie && o.o.position.z > -24 && o.o.position.z < -16) { o.klaxonne = true; son.klaxon(); }

  // déplacements du tangue
  const xCible = S.voie * VOIE;
  heros.position.x += (xCible - heros.position.x) * Math.min(1, dt * 14);
  heros.rotation.z = (heros.position.x - xCible) * 0.25;
  if (!S.auSol) {
    S.vy -= 26 * dt; S.y += S.vy * dt;
    heros.rotation.x = Math.max(-0.5, Math.min(0.4, -S.vy * 0.03));
    if (S.y <= 0) {
      S.y = 0; S.auSol = true; heros.rotation.x = 0; S.atterri = 0.14; camera.position.y -= 0.1;   // [A] petit plongeon de la caméra à l'atterrissage
      monde.particules.jet(heros.position.clone(), 0xb8a58a, { n: 10, vitesse: 1.8, vie: 0.45, taille: 0.06 });
      if (S.plongeon) { S.plongeon = false; S.faufile = 0.8; son.pose(); }
      else if (S.tampon > 0) { S.tampon = 0; sauter(); }
    }
  }
  heros.position.y = S.y;
  if (S.faufile > 0) {
    S.faufile -= dt;
    const k = Math.min(1, S.faufile / 0.12, (0.8 - S.faufile) / 0.1);
    heros.scale.set(ECHELLE_HEROS * (1 + 0.1 * k), ECHELLE_HEROS * (1 - 0.45 * k), ECHELLE_HEROS * (1 + 0.2 * k));
    if (S.faufile <= 0 && S.tampon > 0) { S.tampon = 0; sauter(); }
  } else if (S.atterri > 0) {   // [A] le tangue s'écrase un peu en retombant
    S.atterri -= dt; const k = Math.max(0, S.atterri / 0.14);
    heros.scale.set(ECHELLE_HEROS * (1 + 0.14 * k), ECHELLE_HEROS * (1 - 0.2 * k), ECHELLE_HEROS * (1 + 0.14 * k));
  } else if (!S.auSol && S.vy > 2) heros.scale.set(ECHELLE_HEROS * 0.94, ECHELLE_HEROS * 1.1, ECHELLE_HEROS * 0.94);   // [A] il s'étire en montant
  else heros.scale.setScalar(ECHELLE_HEROS);
  S.tPoussiere -= dt;
  if (S.auSol && S.tPoussiere <= 0) { S.tPoussiere = 0.11; monde.particules.jet(heros.position.clone().setY(0.05), ciel.pluie > 0.4 ? 0x9cc8ea : 0xb8a58a, { n: ciel.pluie > 0.4 ? 3 : 2, vitesse: 0.9, vie: 0.35, taille: 0.045, haut: ciel.pluie > 0.4 ? 0.7 : 0.4 }); }   // [A] éclaboussures d'eau sous la pluie
  if (S.invincible > 0) { S.invincible -= dt; heros.visible = S.invincible <= 0 || Math.floor(S.temps * 16) % 2 === 0; } else heros.visible = true;

  // caméra : champ de vision, secousse, roulis dans les virages et les rafales
  S.fovKick *= Math.max(0, 1 - dt * 3);
  const fovCible = baseFov + (S.vitesse - m.v0) * 0.28 + S.fovKick;
  if (Math.abs(camera.fov - fovCible) > 0.05) { camera.fov += (fovCible - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  if (S.secousse > 0) { S.secousse = Math.max(0, S.secousse - dt); camera.position.x = (Math.random() - .5) * S.secousse * 0.5; camera.position.y = camBase.y + (Math.random() - .5) * S.secousse * 0.4; }
  else { camera.position.x += (heros.position.x * 0.25 - camera.position.x) * Math.min(1, dt * 4); camera.position.y += (camBase.y - camera.position.y) * Math.min(1, dt * 8); }   // [A] la caméra suit un peu le tangue sur les côtés
  roulis.v += ((xCible - heros.position.x) * 0.02 + (S.rafaleT > 0 ? Math.sin(S.temps * 6) * 0.015 : 0) - roulis.v) * Math.min(1, dt * 6);   // [A] roulis de la caméra
  camera.up.set(CALME ? 0 : roulis.v, 1, 0).normalize(); camera.lookAt(camera.position.x * 0.4, 1.0, -5);
  hudVignette.style.opacity = String(Math.max(0, Math.min(0.9, (S.vitesse - m.v0) / (m.vmax - m.v0) - 0.35)));

  // collisions et cueillette
  for (let i = objets.length - 1; i >= 0; i--) {
    const o = objets[i], z = o.o.position.z;
    if (z > 8) { scene.remove(o.o); objets.splice(i, 1); continue; }
    if (o.type === 'letchi' && S.aimant > 0 && z > -9 && z < 3 && Math.abs(o.o.position.x - heros.position.x) < 6) {   // [A] l'aimant porte plus loin (6 au lieu de 5)
      o.o.position.x += (heros.position.x - o.o.position.x) * Math.min(1, dt * 7);
      o.o.position.y += (0.7 - o.o.position.y) * Math.min(1, dt * 5); o.y = o.o.position.y;
      o.o.position.z += dt * 5;
      if (Math.hypot(o.o.position.x - heros.position.x, o.o.position.z) < 1.0) { scene.remove(o.o); objets.splice(i, 1); cueillir(o); }
      continue;
    }
    // [A] Frôlement : un obstacle voisin passe juste après un changement de voie (+15 points) ; saut réussi par-dessus un obstacle (+10)
    if ((o.type === 'obstacle') && !o.fini && z > 0.1) {
      o.fini = true;
      const dx = Math.abs(o.o.position.x - heros.position.x);
      if (dx < HIT && S.y >= o.h) { S.sautsPurs++; gagner(10); ui.bulle('Beau saut !'); }
      else if (dx >= HIT && dx < VOIE * 1.3 && S.temps - S.dernierChangement < 0.55) { S.froles++; gagner(15); ui.bulle('Frôlé !'); E('presque'); monde.particules.jet(heros.position.clone().setY(0.7), 0xffffff, { n: 10, vitesse: 2.4, vie: 0.4, eclat: 1.5 }); }   // [A] étincelles au frôlement
    }
    const memeVoie = o.type === 'haut' ? true : Math.abs(o.o.position.x - heros.position.x) < (o.type === 'obstacle' ? HIT : 0.95);   // [A] rayon de cueillette élargi (0,95)
    if (!memeVoie || Math.abs(z) > (o.profondeur ?? 0.5) + 0.35) continue;
    if (o.type === 'obstacle') {
      if (S.y < o.h) { if (toucher(o)) return; }
    } else if (o.type === 'haut') {
      if (!(S.faufile > 0 && S.y < 0.3)) { const fin = toucher(o); if (fin) return; }
      else if (!o.passe) { o.passe = true; S.faufilages++; gagner(25); ui.bulle('Bien faufilé !'); E('bonne'); }
    } else {
      if (o.type === 'letchi' && o.y !== undefined && Math.abs(o.y - (S.y + 0.6)) > 1.0) continue;
      scene.remove(o.o); objets.splice(i, 1); cueillir(o);
    }
  }
  // interface
  S.tHud -= dt;
  if (S.tHud <= 0) {
    S.tHud = 0.1;
    const sc = scoreCourant();
    hudScore.firstChild.nodeValue = String(sc);
    hudScore.style.color = S.double > 0 ? '#ffd34a' : '#fff';   // [A] le score devient doré quand les points sont doublés
    if (sc >= S.prochainPop) { S.prochainPop = (Math.floor(sc / 500) + 1) * 500; son.pop(); }   // [A] petit son tous les 500 points
    hudBarre.firstChild.style.width = ((S.distance % LONGUEUR_BIOME) / LONGUEUR_BIOME * 100).toFixed(1) + '%';   // [A]
    majPuces();
    ui.maj('distance', Math.floor(S.distance) + ' m');
  }
});

// ---------- Fin de partie : statistiques, rang, succès, partage ----------
async function perdu() {
  S.enCours = false; bPause.style.display = 'none';
  hudScore.style.display = 'none'; hudBarre.style.display = 'none'; hudPuces.innerHTML = ''; chipsTexte = ''; hudVignette.style.opacity = '0';
  son.erreur();
  monde.particules.jet(heros.position.clone().setY(0.6), 0xffc928, { n: 30, vitesse: 4, vie: 0.6, eclat: 2 });
  anime(0.5, t => { heros.rotation.z = t * Math.PI * 2; heros.position.y = Math.sin(t * Math.PI) * 1.2; });
  heros.visible = true; heros.scale.setScalar(ECHELLE_HEROS);
  const bonusSerie = S.serieMax * 5; S.points += bonusSerie;   // [A] bonus de fin : 5 points par letchi de la plus longue série
  const score = scoreCourant(); S.score = score;
  const ancien = record(mode), nouveau = score > ancien;
  if (nouveau) { stock.ecrire(cleRecord(mode), score); ui.maj('record', score); }
  // défi du jour
  const defi = defiDuJour(), jour = jourCourant();
  const etatDefi = stock.lire('tang-defi', { jour: -1, fait: false, serie: 0, dernier: -9 });
  const bilan = { letchis: S.letchis, distance: Math.floor(S.distance), faufilages: S.faufilages, serieMax: S.serieMax, pertes: S.pertes, vanilles: S.vanilles, aimants: S.aimants, boucliers: S.boucliers, froles: S.froles, sautsPurs: S.sautsPurs, dores: S.dores, ressorts: S.ressorts, coeurs: S.coeurs, doubles: S.doubles, score };
  const reussi = defi.ok(bilan);
  let ligneDefi = `Défi du jour : ${defi.txt}`, defiNouveau = false;
  if (etatDefi.jour === jour && etatDefi.fait) ligneDefi += ' ✓ déjà réussi aujourd’hui';
  else if (reussi) {
    const serie = etatDefi.dernier === jour - 1 ? etatDefi.serie + 1 : 1;
    stock.ecrire('tang-defi', { jour, fait: true, serie, dernier: jour }); defiNouveau = true;
    ligneDefi += ` ✓ réussi ! ${serie} jour${serie > 1 ? 's' : ''} de suite`;
    setTimeout(() => E('pepite'), 400);
  } else ligneDefi += ' (pas encore)';
  bilan.defiReussi = defiNouveau || (etatDefi.jour === jour && etatDefi.fait);
  // statistiques cumulées, rang et succès
  const st = lireStats(); const avantRang = rangDe(st.distance);
  const nouvelleDistance = bilan.distance > st.meilleureDistance && st.meilleureDistance > 0; st.meilleureDistance = Math.max(st.meilleureDistance, bilan.distance);   // [A] on retient la plus longue course
  st.parties++; st.distance += bilan.distance; st.letchis += S.letchis; st.faufilages += S.faufilages; st.vanilles += S.vanilles; if (defiNouveau) st.defis++;
  if (st.jour !== jour) { st.jour = jour; st.meilleurJour = 0; } st.meilleurJour = Math.max(st.meilleurJour, score);
  const nouveaux = SUCCES.filter(s => !st.succes[s.id] && s.ok(bilan, { vanilles: st.vanilles - S.vanilles }));
  nouveaux.forEach(s => { st.succes[s.id] = jour; });
  ecrireStats(st);
  const rang = rangDe(st.distance), suivant = RANGS[rang + 1];
  if (nouveau && ancien > 0) setTimeout(() => E('record'), 300);
  await attendre(1);
  if (nouveaux.length || rang > avantRang) { son.victoire(); setTimeout(() => E('pepite'), 200); }   // [A] fanfare quand on gagne un succès ou un rang
  const seuils = mode === 'probleme' ? [1200, 3000] : [800, 2000];
  const etoiles = score >= seuils[1] ? 3 : score >= seuils[0] ? 2 : 1;
  const grand = innerHeight > 600;
  const titreFin = score >= seuils[1] ? 'Bravo !' : score >= seuils[0] ? 'Bien joué !' : 'Bam !';   // [A] titre de fin qui dépend du score
  const lignes = [`${bilan.distance} m, ${S.letchis} letchis, série max ${S.serieMax}. ${nouveau && ancien > 0 ? 'Nouveau record !' : 'Record : ' + Math.max(score, ancien) + '.'}`];
  const plus = [];
  if (rang > avantRang) plus.push('Nouveau rang : ' + RANGS[rang].nom + ' !');
  if (nouveaux.length) plus.push(grand ? 'Succès : ' + nouveaux.slice(0, 3).map(s => s.nom).join(', ') + (nouveaux.length > 3 ? ` et ${nouveaux.length - 3} autre${nouveaux.length > 4 ? 's' : ''}` : '') + ' !' : `Succès : ${nouveaux.length} nouveau${nouveaux.length > 1 ? 'x' : ''} !`);
  if (nouvelleDistance) plus.push('Ta plus longue course !');
  if (bonusSerie > 0) plus.push(`Bonus de série : +${bonusSerie}`);
  if (etoiles < 3) plus.push(`Encore ${seuils[etoiles - 1] - score} points pour ${etoiles + 1} étoiles.`);   // [A] on dit combien de points manquent pour l'étoile suivante
  lignes.push(...plus.slice(0, grand ? 4 : 1));   // en paysage, une seule ligne en plus pour ne rien cacher
  const detail = grand ? `<br><small>${ligneDefi}</small>` : '';
  const info = grand ? (suivant ? `${RANGS[rang].nom} · encore ${suivant.de - st.distance} m pour devenir ${suivant.nom}.<br>` : `${RANGS[rang].nom} : le plus haut rang !<br>`) + choisir(FAITS) : '';
  const peutPartager = grand && (navigator.share || (navigator.clipboard && navigator.clipboard.writeText));
  const boutons = [{ id: 'ok', texte: 'Rejouer' }, { id: 'mode', texte: mode === 'trankil' ? 'Essayer « Mi rode problèm »' : 'Passer à « Mi vé zoué trankil »' }];
  if (peutPartager) boutons.push({ id: 'partager', texte: 'Partager mon score' });
  for (;;) {
    const choix = await ui.ecran({ titre: titreFin, sousTitre: `Score : ${score}`, etoiles, texte: lignes.join('<br>') + detail, info, boutons });
    if (choix === 'partager') {
      const msg = `J’ai fait ${score} points (${bilan.distance} m) sur Tang i kour, le jeu du tangue de Kwélafé !`;
      try { if (navigator.share) await navigator.share({ text: msg }); else await navigator.clipboard.writeText(msg); } catch (e) { /* annulé */ }
      continue;
    }
    if (choix === 'mode') changerMode(mode === 'trankil' ? 'probleme' : 'trankil');
    break;
  }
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
    faufilages: 0, pertes: 0, vanilles: 0, aimants: 0, boucliers: 0,
    froles: 0, sautsPurs: 0, dores: 0, ressorts: 0, coeurs: 0, doubles: 0, ressort: 0, double: 0, tampon: 0, dur: 0, rafaleT: 0, rafaleProchaine: 30, eclairProchain: 8,
    defiReussi: false, score: 0, aideVue: false, pardon: false, lucioles: false, fovKick: 0, atterri: 0, prochainPop: 500, tChoc: 0, tPetales: 0, boost: 0, dernierChangement: -9, tHud: 0, compte: 3.2,
    prochain: -45, prochainBonus: 8,   // [A] les 45 premiers mètres sont sans obstacle
    prochainCoeur: 0, palier: 0, secousse: 0, temps: 0,
  });
  biome = 0; majBiome(0, true);
  heros.position.set(0, 0, 0); heros.rotation.set(0, Math.PI, 0); heros.scale.setScalar(ECHELLE_HEROS); heros.visible = true;
  camera.up.set(0, 1, 0); roulis.v = 0;
  ui.maj('letchis', 0); ui.maj('distance', '0 m'); ui.maj('record', record(mode)); majVies();
  hudScore.style.display = 'block'; hudBarre.style.display = 'block';
  const titre = document.querySelector('.k-titre'); if (titre) titre.style.visibility = 'hidden';   // [A] le titre ne cache plus le score pendant la course
  generer(-110);
  S.enCours = true; bPause.style.display = '';
  demarrerFx();
}

ui.init({ titre: 'Tang i kour' });
document.body.append(bPause);
if (innerWidth < 520) document.querySelector('.k-titre').style.visibility = 'hidden';
surAppui(bPause, mettrePause);
ui.stat('distance', 'Distance', '0 m');
ui.stat('letchis', 'Letchis', 0);
ui.stat('vies', 'Vies', '');
S.vies = M().vies; majVies();
son.ambiance('foret');
generer(-110);
ui.chargementFini();
// [A] Écran d'affiche : consigne courte, rang du joueur et défi du jour
(async function ecranAffiche() {
  const st = lireStats(), etatD = stock.lire('tang-defi', { jour: -1, serie: 0, dernier: -9 });
  const meilleurJour = st.jour === jourCourant() && st.meilleurJour ? ` · Meilleur du jour : ${st.meilleurJour}` : '';   // [A] meilleur score du jour
  const serieJours = etatD.serie > 0 && etatD.dernier >= jourCourant() - 1 ? ` · ${etatD.serie} jour${etatD.serie > 1 ? 's' : ''} de défi de suite` : '';   // [A] série de jours de défi
  const choix = await ui.ecran({
    titre: 'Tang i kour', sousTitre: 'Cours, petit tangue, cours !',
    texte: 'Glisse : côtés, haut, bas.',
    info: `${RANGS[rangDe(st.distance)].nom} · partie n° ${st.parties + 1}${record(mode) ? ' · Record : ' + record(mode) : ''}${meilleurJour}<br>Défi du jour : ${defiDuJour().txt}${serieJours}`,   // [A] numéro de la partie
    boutons: [{ id: 'trankil', texte: 'Mi vé zoué trankil' }, { id: 'probleme', texte: 'Mi rode problèm' }],
  });
  changerMode(choix === 'probleme' ? 'probleme' : 'trankil');
  demarrer();
})();
