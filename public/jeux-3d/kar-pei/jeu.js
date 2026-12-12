// =====================================================================
// KAR PÉI - jeu de tri façon « Bus Jam / Bus Fever »
// À la gare routière, chaque voyageur a sa destination (Saint-Denis,
// Saint-Pierre, Saint-Paul…). Fais monter chacun dans le bon car jaune.
// Un voyageur ne peut sortir de la foule que si un passage est libre.
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, toile, grain, melanger, attendre, qualite } from '../commun/kwelafe.js';
import { kar, personnage, kaz, montagnes, cocotier, etiquette, ombrer } from '../commun/decor.js';
import { MOTS, ETAPES } from './mots.js?v=1';
import { voix } from './sons.js?v=2'; // vrais bruitages ElevenLabs (repli : sons de synthèse)

const VILLES = [
  { nom: 'Saint-Denis', couleur: '#1f6fd1' },
  { nom: 'Saint-Pierre', couleur: '#e8402a' },
  { nom: 'Saint-Paul', couleur: '#2fa84f' },
  { nom: 'Saint-Benoît', couleur: '#8e44ad' },
  { nom: 'Saint-André', couleur: '#ff8c1a' },
  { nom: 'Saint-Louis', couleur: '#13a6b8' },
];
const CASE = 1.3, PLACES_MAX = 5; // chaque car a de 1 à 5 places
let COLS = 6, ROWS = 6;
let niveau = stock.lire('kar-niveau', 1);
// Mode « trankil » (anti-stress) : pas de malaise, de voleur ni de retard qui presse ; le mode « animé » garde tous les événements.
let TRANKIL = stock.lire('kar-trankil', true) !== false;
const NIVEAU_FIN = 150; // un tour complet de l'île : 15 étapes de 10 niveaux, puis on repart en boucle
const detente = n => n % 5 === 0 && n % 25 !== 0;  // un niveau sur cinq : plus léger, pour respirer (sauf les grandes étapes, tous les 25)
const etapeDe = n => ETAPES[Math.floor(((n - 1) % NIVEAU_FIN) / 10)];
/** courbe de difficulté sur 150 niveaux : elle monte lentement, jamais d'un coup, et chaque cinquième niveau se détend */
function plan(n) {
  const m = ((n - 1) % NIVEAU_FIN) + 1, boucle = Math.floor((n - 1) / NIVEAU_FIN), d = detente(m);
  let villes = m < 5 ? 3 : m < 15 ? 4 : m < 40 ? 5 : 6;
  let lignes = 5 + Math.min(3, Math.floor(m / 12));
  let obstacles = Math.min(5, Math.floor(m / 10)) + (boucle ? 1 : 0);
  let sans = Math.min(0.3, 0.05 + m * 0.004);
  if (d) { villes = Math.max(3, villes - 1); lignes = Math.max(5, lignes - 1); obstacles = 0; sans = Math.min(sans, 0.08); }
  return { villes: Math.min(6, villes), lignes, obstacles: Math.min(6, obstacles), sans, detente: d, grande: m % 25 === 0, m };
}
let cellules = [], voyageurs = [], banc = [], fileKars = [], karActuel = null, fini = false, bancMax = 0;
let session = 0, prochainAgent = 0, agentOccupe = false;
let voitureQuai = null; // voiture garée sur la place du car : { obj, gare }
let etal = null, anneauEtal = null, etalEau = null, anneauEau = null, vendeurChoisi = null, balancants = [], parasVolants = [], tempsJeu = 0, dernierMot = 0, dernierSonPara = 0;
const faim = { reste: 8, explique: {} };

// ---------- Gestion de la gare : pièces, améliorations, objectifs du jour (sauvegardés sur l'appareil) ----------
const gare = Object.assign({ pieces: 0, total: 0, banc: 0, agent: 0, quai: 0, pourboire: 0, serie: 0, dernier: '', jour: null }, stock.lire('kar-gare', {}));
const sauver = () => stock.ecrire('kar-gare', gare);
const AMELIORATIONS = [
  { id: 'banc', icone: '🪑', nom: 'Place de banc en plus', texte: '1 voyageur de plus peut attendre assis', max: 2, prix: [60, 120] },
  { id: 'agent', icone: '🛡️', nom: 'Agent plus rapide', texte: 'Il revient plus vite : 8 s, puis 6 s, puis 4 s', max: 3, prix: [50, 90, 140] },
  { id: 'quai', icone: '⏱️', nom: 'Quai plus long', texte: '10 secondes de stationnement en plus par car', max: 2, prix: [60, 100] },
  { id: 'pourboire', icone: '💰', nom: 'Sourire de la gare', texte: '2 pièces de plus à chaque voyageur servi', max: 3, prix: [40, 80, 130] },
];
let PLACES_BANC = 5 + gare.banc, gainNiveau = 0;
const DELAI_AGENT = () => [10, 8, 6, 4][gare.agent] * 1000;
const jourCle = () => new Date().toLocaleDateString('sv-SE');
const numJour = d => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
const POOL = [
  { id: 'samoussa', icone: '🥟', texte: n => `Servir ${n} samoussas`, cibles: [3, 4, 5] },
  { id: 'eau', icone: '💧', texte: n => `Servir ${n} bouteilles d’eau`, cibles: [3, 4, 5] },
  { id: 'cars', icone: '🚌', texte: n => `Faire partir ${n} cars`, cibles: [6, 8, 10] },
  { id: 'pleins', icone: '✅', texte: n => `Faire partir ${n} cars pleins`, cibles: [4, 5, 6] },
  { id: 'pieces', icone: '🪙', texte: n => `Gagner ${n} pièces`, cibles: [40, 55, 70] },
  { id: 'niveaux', icone: '🏁', texte: n => `Réussir ${n} niveaux`, cibles: [2, 3] },
  { id: 'sauves', icone: '🚑', texte: n => n > 1 ? `Sauver ${n} voyageurs en malaise` : 'Sauver un voyageur en malaise', cibles: [1, 2] },
  { id: 'tickets', icone: '🎫', texte: n => `Faire acheter ${n} tickets`, cibles: [3, 4, 5] },
  { id: 'voleurs', icone: '👮', texte: () => 'Faire arrêter un voleur', cibles: [1] },
  { id: 'voitures', icone: '🚗', texte: n => n > 1 ? `Faire partir ${n} voitures du quai` : 'Faire partir une voiture du quai', cibles: [1, 2] },
  { id: 'trois', icone: '⭐', texte: () => 'Réussir un niveau avec 3 étoiles', cibles: [1] },
];
function aleaDepuis(texte) {
  let h = 2166136261; for (const c of texte) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  return () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
/** trois objectifs par jour, les mêmes toute la journée, tirés selon la date */
function nouveauJour() {
  const auj = jourCle();
  if (gare.jour && gare.jour.date === auj) return;
  const r = aleaDepuis(auj + 'kar'), ids = POOL.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  gare.jour = { date: auj, coffre: false, defis: ids.slice(0, 3).map(i => ({ id: POOL[i].id, cible: POOL[i].cibles[Math.floor(r() * POOL[i].cibles.length)], val: 0, fait: false })) };
  sauver();
}
nouveauJour();
function progres(id, n = 1) {
  nouveauJour();
  let change = false;
  for (const d of gare.jour.defis) if (d.id === id && !d.fait) {
    change = true; d.val = Math.min(d.cible, d.val + n);
    if (d.val >= d.cible) { d.fait = true; recompenseDefi(); }
  }
  if (change) { sauver(); majPop(); }
}
function recompenseDefi() {
  gare.pieces += 20; gare.total += 20; ui.maj('pieces', gare.pieces); son.succes();
  ui.bulle('Objectif du jour réussi ! +20 pièces', '#ffc928');
  if (gare.jour.defis.every(x => x.fait) && !gare.jour.coffre) {
    gare.jour.coffre = true;
    const ecart = gare.dernier ? numJour(gare.jour.date) - numJour(gare.dernier) : 99;
    gare.serie = ecart <= 3 ? gare.serie + 1 : 1; // jusqu'à 2 jours sans jouer : la série continue
    gare.dernier = gare.jour.date; gare.pieces += 50; gare.total += 50; ui.maj('pieces', gare.pieces);
    setTimeout(() => { son.victoire(); ui.bulle(`Coffre du jour : +50 pièces ! 🌋 ${gare.serie}`, '#7dff9a'); }, 1300);
  }
}
/** pièces gagnées : petit « +6 🪙 » qui monte au-dessus du voyageur */
function gagner(m, pos) {
  gare.pieces += m; gare.total += m; gainNiveau += m; ui.maj('pieces', gare.pieces); sauver();
  if (pos) { flotte(`+${m} 🪙`, pos); E('bonus', pos, { points: m }); }
  progres('pieces', m); majPop(); majGain();
}
function flotte(texte, pos) {
  const e = etiquette(texte, { fond: '#10204a', couleur: '#ffc928', largeur: 1.3, police: 58 });
  e.position.copy(pos).setY(2.0); e.rotation.x = -0.75; scene.add(e);
  anime(0.9, t => { e.position.y = 2.0 + t * 0.9; }, ease.lin).then(() => scene.remove(e));
}

const monde = creerMonde({
  soleil: { elevation: 42, azimut: 210, intensite: 2.4 },
  ombre: { taille: 14 },
  brouillard: { couleur: 0xcfe6f3, densite: 0.0058, base: 0, decroissance: 0.035 },   // exponentiel + de hauteur (équivalent de l'ancien linéaire 60→220 à mi-distance)
  cadrer(cam, ratio) {
    const w = COLS * CASE + 3.5, d = ROWS * CASE + 7;
    const large = ratio > 1.5; // paysage : on recule et on regarde plus loin pour voir le car, l'arrêt, le flamboyant et la kaz
    const dist = Math.max(d * 0.85, (w / ratio) * 1.0) + (large ? 4.5 : 2);
    cam.position.set(0, dist * 0.72, dist * 0.72);
    cam.lookAt(0, 0, large ? -3.6 : -1.6);
  },
});
const { scene } = monde;
const zBus = () => -(ROWS * CASE) / 2 - 3.4;
const zBanc = () => -(ROWS * CASE) / 2 - 1.3;

// ---------- KwFX : le moteur d'effets de Kwélafé (événements placés sur les voyageurs et les cars, séries, pétales) ----------
let fx = null, IA = null, serie = 0, meilleureSerie = 0;
const ecranDe = (cible, dy = 1.2) => {
  try {
    const v = new THREE.Vector3();
    if (cible && cible.isObject3D) { cible.getWorldPosition(v); } else if (cible) v.copy(cible);
    v.y += dy; return monde.versEcran(v);
  } catch (e) { return null; }
};
/** un événement KwFX, placé à l'écran sur un objet 3D ; un effet raté ne bloque jamais le jeu */
function E(type, cible, opts) {
  if (!fx) return null;
  try { const pt = cible ? ecranDe(cible) : null; fx.regler({ sons: son.actif() }); return fx.evenement(type, Object.assign(pt ? { x: pt.x, y: pt.y } : {}, opts || {})); } catch (e) { return null; }
}
function J(nom, cible, opts) {
  if (!fx) return;
  try { const pt = cible ? ecranDe(cible, 1.0) : null; fx.joue(nom, Object.assign(pt ? { x: pt.x, y: pt.y } : {}, opts || {})); } catch (e) { /* rien */ }
}
function demarrerFx() {
  if (fx || !window.KwFX) return;
  try {
    fx = KwFX.init({
      theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', manga: 0, jeu: 'kar-pei',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['combo', 'pepite', 'niveau', 'record', 'presque', 'letchi', 'bonus'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      cibleScore: ui.valeurs.pieces, dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '15';
    if (fx && fx.meteo) fx.meteo('alize', { force: innerWidth < 700 ? 0.18 : 0.28, vitre: false }); // un alizé léger : des pétales de flamboyant passent
  } catch (e) { fx = null; }
  try { // iakwfx : l'IA spécialiste du jeu vidéo veille sur la qualité (boutons, fluidité)
    if (fx && fx.iakwfx) {
      IA = fx.iakwfx({ jeu: 'kar-pei', renderer: monde.renderer });
      if (window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) IA.maitre({ auto: true, journal: false, score: () => gare.total, sans: ['relanceCreux', 'etincelleSurprise'] });
    }
  } catch (e) { IA = null; }
}
/** série de voyageurs montés sans erreur : combo visible et petite prime de pièces */
function monteSerie(p) {
  serie++; meilleureSerie = Math.max(meilleureSerie, serie);
  const couleur = VILLES[p.ville] ? VILLES[p.ville].couleur : '#ffc928';
  E('bonne', p.obj, { couleur });
  if (serie >= 3 && serie % 3 === 0) {
    E('combo', p.obj, { n: Math.min(6, serie / 3 + 1 | 0) });
    if (serie % 6 === 0) { gagner(2, p.obj.position); ui.bulle(`Série de ${serie} voyageurs ! +2 pièces`, '#ffc928'); }
  }
}


// ---------- Modèles 3D propres à Kar Péi ----------
const Std = o => new THREE.MeshStandardMaterial(o);
const boite = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

/** Car jaune du réseau interurbain : roues repérées pour tourner quand il roule */
function carJaune(v) {
  const obj = kar(v.nom, v.couleur);
  const noir = Std({ color: 0x1b1b1b, roughness: 0.7 }), blanc = Std({ color: 0xf4f4f0, roughness: 0.5 });
  obj.add(boite(0.1, 0.14, 1.2, noir, 2.36, 0.34, 0));                // pare-chocs avant
  obj.add(boite(0.1, 0.14, 1.2, noir, -2.36, 0.34, 0));               // pare-chocs arrière
  for (const z of [-0.4, 0.4]) {
    const ph = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), Std({ color: 0xfff3b0, emissive: 0xffe28a, emissiveIntensity: 1.2 }));
    ph.scale.set(0.5, 1, 1); ph.position.set(2.34, 0.62, z); obj.add(ph);
    const feu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), Std({ color: 0xd22020, emissive: 0x801010, emissiveIntensity: 0.8 }));
    feu.scale.set(0.5, 1, 1); feu.position.set(-2.34, 0.62, z); obj.add(feu);
  }
  obj.add(boite(0.9, 0.1, 0.6, blanc, -0.9, 1.9, 0)); obj.add(boite(0.7, 0.1, 0.5, blanc, 0.8, 1.9, 0)); // climatisation sur le toit
  for (const s of [-1, 1]) {
    const retro = boite(0.06, 0.32, 0.1, noir, 2.1, 1.1, s * 0.7); obj.add(retro);       // rétroviseurs
    const verreP = Std({ color: 0x0b1620, roughness: 0.1, metalness: 0.4 });
    if (s < 0) {
      const porte = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.15), verreP);
      porte.position.set(1.6, 0.85, -0.6); porte.rotation.y = Math.PI; obj.add(porte);
    } else { // porte d'accès côté trottoir : deux battants qui s'écartent
      const interieur = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.15), Std({ color: 0xffe6a8, emissive: 0xffd070, emissiveIntensity: 0.7 }));
      interieur.position.set(1.6, 0.85, 0.599); obj.add(interieur);
      const battants = [-1, 1].map(d => {
        const pivot = new THREE.Group(); pivot.position.set(1.6 + d * 0.375, 0.85, 0.606);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.375, 1.15), verreP); f.position.x = -d * 0.1875; pivot.add(f); obj.add(pivot); return pivot;
      });
      obj.userData.porte = k => battants.forEach(b => { b.scale.x = Math.max(0.001, 1 - k); });
    }
    const marque = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.2), Std({ map: toile(256, 40, (c, w, h) => { c.fillStyle = '#ffc400'; c.fillRect(0, 0, w, h); c.fillStyle = '#10204a'; c.font = '900 30px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CAR JAUNE', w / 2, h / 2 + 2); }) }));
    marque.position.set(-1.2, 0.36, s * 0.592); if (s < 0) marque.rotation.y = Math.PI; obj.add(marque);
  }
  // roues : repérées, avec des rayons visibles pour voir qu'elles tournent
  obj.userData.roues = [];
  obj.traverse(m => {
    const p = m.geometry && m.geometry.type === 'CylinderGeometry' ? m.geometry.parameters : null;
    if (!p) return;
    m.userData.rayon = p.radiusTop; obj.userData.roues.push(m);
    const largeur = p.height;
    if (p.radiusTop > 0.25) { // pneu : crampons
      for (let i = 0; i < 6; i++) { const c = boite(0.07, 0.09, largeur + 0.01, Std({ color: 0x2c2c2c }), 0, 0, 0); const a = i * Math.PI / 3; c.position.set(Math.cos(a) * p.radiusTop, Math.sin(a) * p.radiusTop, 0); c.rotation.z = a; m.add(c); }
    } else { // jante : 5 rayons
      for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) { const r = boite(p.radiusTop * 1.9, 0.035, 0.015, Std({ color: 0x555a60, metalness: 0.6 }), 0, 0, sz * (largeur / 2 + 0.006)); r.rotation.z = i * Math.PI / 5; m.add(r); }
    }
  });
  return obj;
}
/** déplace le car en x et fait tourner les roues de la bonne distance */
function rouler(obj, x) {
  const dx = x - obj.position.x; obj.position.x = x;
  for (const r of obj.userData.roues) r.rotation.z -= dx / r.userData.rayon;
}

/** Petite voiture (bleue, rouge ou verte) qui peut se garer sur la place du car */
function voiture3D() {
  const coul = [0x2f6fd0, 0xd33a2c, 0x2e9a57, 0xf2f2ee][Math.floor(Math.random() * 4)];
  const g = new THREE.Group();
  const carros = Std({ color: coul, roughness: 0.45, metalness: 0.2 }), vitre = Std({ color: 0x0b1620, roughness: 0.1, metalness: 0.4 }), noir = Std({ color: 0x1b1b1b, roughness: 0.7 });
  g.add(boite(2.3, 0.5, 1.05, carros, 0, 0.52, 0));
  g.add(boite(1.2, 0.42, 0.95, carros, -0.15, 0.98, 0));
  g.add(boite(1.0, 0.3, 0.97, vitre, -0.15, 1.0, 0));
  for (const sx of [-1, 1]) {
    const ph = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), Std({ color: sx > 0 ? 0xfff3b0 : 0xd22020, emissive: sx > 0 ? 0xffe28a : 0x801010, emissiveIntensity: 1 }));
    for (const z of [-0.35, 0.35]) { const c = ph.clone(); c.position.set(sx * 1.15, 0.58, z); g.add(c); }
  }
  g.userData.roues = [];
  for (const x of [-0.75, 0.75]) for (const z of [-0.5, 0.5]) {
    const geo = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14); geo.rotateX(Math.PI / 2);
    const r = new THREE.Mesh(geo, noir); r.position.set(x, 0.26, z); r.userData.rayon = 0.26; g.add(r); g.userData.roues.push(r);
  }
  return ombrer(g, true, false);
}

/** Voyageur 3D. Vert : chapeau de paille ; bleu : béret ; rouge : bertel (sac à bretelles en vacoa) ; violet : sac en jute.
 *  Chacun a un ticket en main (sauf les resquilleurs) et un parapluie de la couleur de sa tenue pour les jours de pluie. */
function voyageur3D(ville, ticket) {
  const couleur = VILLES[ville].couleur;
  const obj = personnage(new THREE.Color(couleur).getHex(), ville === 2); // chapeau de paille : uniquement les verts
  if (ville === 2) {
    const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 16), Std({ color: couleur, roughness: 0.6 }));
    ruban.position.y = 1.0; obj.add(ruban);
  } else if (ville === 0) { // béret
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8), Std({ color: 0x14325c, roughness: 0.9 }));
    beret.scale.set(1, 0.4, 1); beret.position.set(0.03, 1.03, 0); beret.rotation.z = 0.15; obj.add(beret);
    obj.add(boite(0.03, 0.04, 0.03, Std({ color: 0x0c2040 }), 0.03, 1.1, 0));
  } else if (ville === 1) { // bertel
    const vacoa = Std({ color: 0xb98a4a, roughness: 0.95 });
    obj.add(boite(0.3, 0.38, 0.14, vacoa, 0, 0.5, -0.24));
    obj.add(boite(0.3, 0.05, 0.15, Std({ color: 0x8a6a34, roughness: 0.95 }), 0, 0.64, -0.24));
    for (const x of [-0.11, 0.11]) obj.add(boite(0.04, 0.4, 0.04, vacoa, x, 0.55, -0.17));
  } else if (ville === 3) { // sac en jute
    const jute = Std({ color: 0xc8a96a, roughness: 1 });
    const sac = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.34, 10), jute); sac.position.set(0.27, 0.34, 0.04); sac.rotation.z = -0.1; obj.add(sac);
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), Std({ color: 0x7a5a30 })); col.rotation.x = Math.PI / 2; col.position.set(0.27, 0.52, 0.04); obj.add(col);
    obj.add(boite(0.03, 0.34, 0.03, jute, 0.2, 0.7, 0.03));
  }
  if (ticket) { // ticket tenu à la main
    const t = boite(0.06, 0.13, 0.015, Std({ color: 0xffffff, emissive: 0x444444 }), -0.26, 0.46, 0.1);
    t.add(boite(0.062, 0.03, 0.018, Std({ color: 0x2fa84f }), 0, 0.03, 0));
    obj.add(t); obj.userData.ticket = t;
  }
  const para = new THREE.Group(); para.position.y = 1.28; para.rotation.z = 0.12;
  const toile = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), Std({ color: couleur, roughness: 0.55, side: THREE.DoubleSide }));
  toile.scale.y = 0.55; para.add(toile);
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), Std({ color: 0x333333 })); manche.position.y = 0.0; para.add(manche);
  para.visible = false; para.scale.setScalar(0.001); obj.add(para); obj.userData.parapluie = para;
  return obj;
}

/** Arrêt de bus avec abribus, comme sur les routes de La Réunion (ouvert côté -z, vers le car) */
function arretBus() {
  const g = new THREE.Group();
  const metal = Std({ color: 0x4a5560, metalness: 0.5, roughness: 0.5 });
  g.add(boite(3.2, 0.1, 1.5, Std({ color: 0xb9b4a8, roughness: 0.9 }), 0, 0.05, 0));
  for (const [x, z] of [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.6], [1.4, 0.6]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), metal); p.position.set(x, 1.3, z); g.add(p); }
  const toit = boite(3.5, 0.1, 1.8, Std({ color: 0xffc400, roughness: 0.4 }), 0, 2.55, 0.02); toit.rotation.x = 0.05; g.add(toit);
  g.add(boite(3.5, 0.06, 0.1, Std({ color: 0x10204a }), 0, 2.46, -0.9));
  const verre = Std({ color: 0x9fd4e6, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide });
  g.add(boite(2.8, 1.5, 0.03, verre, 0, 1.4, 0.6));
  for (const x of [-1.4, 1.4]) g.add(boite(0.03, 1.5, 1.1, verre, x, 1.4, 0.03));
  g.add(boite(2.2, 0.07, 0.42, Std({ color: 0x8a5a30, roughness: 0.8 }), 0, 0.55, 0.32));
  for (const x of [-0.95, 0.95]) g.add(boite(0.06, 0.5, 0.36, metal, x, 0.3, 0.32));
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 8), metal); poteau.position.set(1.95, 1.55, -0.7); g.add(poteau);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), Std({ map: toile(256, 256, (c, w, h) => {
    c.fillStyle = '#ffc400'; c.fillRect(0, 0, w, h); c.strokeStyle = '#10204a'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#10204a'; c.font = '900 50px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('CAR', w / 2, 70); c.fillText('JAUNE', w / 2, 128);
    c.fillStyle = '#10204a'; c.fillRect(62, 160, 132, 50); c.fillStyle = '#ffc400'; c.fillRect(70, 168, 28, 20); c.fillRect(104, 168, 28, 20); c.fillRect(138, 168, 28, 20);
    c.fillStyle = '#10204a'; c.beginPath(); c.arc(86, 214, 9, 0, 7); c.arc(170, 214, 9, 0, 7); c.fill();
  }) }));
  plaque.position.set(1.95, 2.95, -0.7 - 0.05); plaque.rotation.y = Math.PI; g.add(plaque);
  const plaque2 = plaque.clone(); plaque2.position.z = -0.7 + 0.05; plaque2.rotation.y = 0; g.add(plaque2);
  return ombrer(g);
}

/** Étal de samoussas, derrière l'arrêt : table en bois, auvent rayé, plateau de samoussas dorés, vendeur au tablier blanc */
function etalSamoussas() {
  const g = new THREE.Group();
  const bois = Std({ color: 0x8a5a30, roughness: 0.85 }), metal = Std({ color: 0x4a5560, metalness: 0.5, roughness: 0.5 });
  g.add(boite(1.7, 0.09, 0.8, bois, 0, 0.8, 0.35));
  g.add(boite(1.6, 0.72, 0.7, Std({ color: 0xc0392b, roughness: 0.7 }), 0, 0.42, 0.35));
  for (const [x, z] of [[-0.9, -0.1], [0.9, -0.1], [-0.9, 0.8], [0.9, 0.8]]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), metal); po.position.set(x, 1.1, z); g.add(po); }
  const rayures = toile(256, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff4d6' : '#d8321c'; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } });
  const toit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 1.4), Std({ map: rayures, roughness: 0.7 })); toit.position.set(0, 2.25, 0.35); toit.rotation.x = 0.14; g.add(toit);
  g.add(boite(1.2, 0.04, 0.55, metal, 0, 0.86, 0.35)); // plateau
  const dore = Std({ color: 0xd9962b, roughness: 0.6 }), cuit = Std({ color: 0xb8691c, roughness: 0.7 });
  [[4, 0.895], [3, 0.945], [2, 0.995]].forEach(([n, y], rang) => {
    for (let i = 0; i < n; i++) {
      const sam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 3), (i + rang) % 3 ? dore : cuit);
      sam.position.set((i - (n - 1) / 2) * 0.24, y, 0.35 + (rang % 2 ? 0.03 : -0.03)); sam.rotation.y = Math.random() * 6.28; g.add(sam);
    }
  });
  const vendeur = personnage(0x2f8f5b, false);
  vendeur.position.set(0, 0, -0.25); vendeur.scale.setScalar(1.3); vendeur.rotation.y = 0;
  vendeur.add(boite(0.4, 0.4, 0.05, Std({ color: 0xffffff, roughness: 0.8 }), 0, 0.42, 0.19)); // tablier
  const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 14), Std({ color: 0xffffff, roughness: 0.8 })); toque.position.y = 1.02; vendeur.add(toque);
  g.add(vendeur); g.userData.vendeur3d = vendeur;
  ombrer(g, true, false);
  const enseigne = etiquette('SAMOUSSAS', { fond: '#ffc928', couleur: '#7a1f10', largeur: 2.0, police: 66 });
  enseigne.position.set(0, 1.85, 1.08); enseigne.rotation.x = -0.25; g.add(enseigne);
  const zone = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 1.9), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  zone.position.set(0, 1.3, 0.3); g.add(zone);
  g.traverse(m => { m.userData.vendeur = 'samoussa'; });
  return g;
}
/** pastille « j'ai faim » : un samoussa dans une bulle, visible au-dessus du parapluie */
const texFaim = toile(128, 128, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 62, 54, 0, 7); c.fill();
  c.strokeStyle = '#e8402a'; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#e0a03a'; c.beginPath(); c.moveTo(64, 28); c.lineTo(102, 92); c.lineTo(26, 92); c.closePath(); c.fill();
  c.strokeStyle = '#8a4e0e'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = '#b8691c'; c.lineWidth = 3; c.beginPath(); c.moveTo(64, 46); c.lineTo(86, 84); c.moveTo(64, 46); c.lineTo(42, 84); c.moveTo(46, 90); c.lineTo(82, 90); c.stroke();
  c.fillStyle = '#b8691c'; for (const [x, y] of [[56, 70], [72, 72], [64, 60]]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
});
/** pastille « j'ai soif » : une bouteille d'eau dans une bulle */
const texSoif = toile(128, 128, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 62, 54, 0, 7); c.fill();
  c.strokeStyle = '#1f6fd1'; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#8fd8ff'; c.strokeStyle = '#1b5fa8'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(56, 34); c.lineTo(72, 34); c.lineTo(72, 44); c.quadraticCurveTo(88, 52, 88, 66); c.lineTo(88, 94); c.lineTo(40, 94); c.lineTo(40, 66); c.quadraticCurveTo(40, 52, 56, 44); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#1f6fd1'; c.fillRect(54, 26, 20, 10);
  c.fillStyle = '#ffffff'; c.fillRect(42, 70, 44, 14);
  c.fillStyle = '#4aa8f0'; c.beginPath(); c.arc(64, 77, 4, 0, 7); c.fill();
});
function bulleBesoin(type) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: type === 'eau' ? texSoif : texFaim, transparent: true, depthTest: false }));
  sp.scale.set(0.95, 0.95, 1); sp.position.y = 2.1; sp.renderOrder = 5; return sp;
}
/** pastille verte : ce voyageur assis peut monter dans le car à quai */
const texMonte = toile(128, 128, (c, w, h) => {
  c.fillStyle = '#2fae55'; c.beginPath(); c.arc(64, 62, 50, 0, 7); c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(64, 30); c.lineTo(94, 66); c.lineTo(75, 66); c.lineTo(75, 94); c.lineTo(53, 94); c.lineTo(53, 66); c.lineTo(34, 66); c.closePath(); c.fill();
});
function bulleMonte() {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texMonte, transparent: true, depthTest: false }));
  sp.scale.set(0.7, 0.7, 1); sp.position.y = 1.55; sp.renderOrder = 5; return sp;
}
/** Buvette, à droite de la gare : glacière, bouteilles d'eau fraîche, vendeur au tablier bleu */
function etalBoissons() {
  const g = new THREE.Group();
  const bois = Std({ color: 0x8a5a30, roughness: 0.85 }), metal = Std({ color: 0x4a5560, metalness: 0.5, roughness: 0.5 });
  g.add(boite(1.7, 0.09, 0.8, bois, 0, 0.8, 0.35));
  g.add(boite(1.6, 0.72, 0.7, Std({ color: 0x1f6fd1, roughness: 0.7 }), 0, 0.42, 0.35));
  for (const [x, z] of [[-0.9, -0.1], [0.9, -0.1], [-0.9, 0.8], [0.9, 0.8]]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), metal); po.position.set(x, 1.1, z); g.add(po); }
  const rayures = toile(256, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#1f6fd1'; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } });
  const toit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 1.4), Std({ map: rayures, roughness: 0.7 })); toit.position.set(0, 2.25, 0.35); toit.rotation.x = 0.14; g.add(toit);
  const verre = Std({ color: 0x8fd8ff, transparent: true, opacity: 0.85, roughness: 0.15 }), bouchon = Std({ color: 0x1f6fd1, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const x = -0.62 + i * 0.2, z = 0.35 + (i % 2 ? 0.1 : -0.1);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 10), verre); b.position.set(x, 1.0, z); g.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 8), bouchon); c.position.set(x, 1.17, z); g.add(c);
  }
  const bonbonne = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16), verre); bonbonne.position.set(0.72, 1.06, 0.35); g.add(bonbonne);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.1, 12), verre); col.position.set(0.72, 1.32, 0.35); g.add(col);
  const vendeur = personnage(0x1f6fd1, false);
  vendeur.position.set(0, 0, -0.25); vendeur.scale.setScalar(1.3);
  vendeur.add(boite(0.4, 0.4, 0.05, Std({ color: 0xffffff, roughness: 0.8 }), 0, 0.42, 0.19));
  const casquette = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 14), Std({ color: 0xffffff, roughness: 0.8 })); casquette.position.y = 1.0; vendeur.add(casquette);
  vendeur.add(boite(0.2, 0.03, 0.12, Std({ color: 0xffffff, roughness: 0.8 }), 0, 0.98, 0.17));
  g.add(vendeur); g.userData.vendeur3d = vendeur;
  ombrer(g, true, false);
  const enseigne = etiquette('BOISSONS', { fond: '#1f6fd1', couleur: '#ffffff', largeur: 2.0, police: 66 });
  enseigne.position.set(0, 1.85, 1.08); enseigne.rotation.x = -0.25; g.add(enseigne);
  const zone = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 1.9), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  zone.position.set(0, 1.3, 0.3); g.add(zone);
  g.traverse(m => { m.userData.vendeur = 'eau'; });
  return g;
}

/** Flamboyant (Delonix regia) : tronc gris lisse, couronne en parasol de feuillage plumeux, fleurs rouge orangé à 5 pétales, gousses brunes */
function flamboyantFleuri(ech = 1) {
  const g = new THREE.Group();
  const bois = Std({ color: 0x7d6e5e, roughness: 0.95 });
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 2.3, 10), bois); tronc.position.y = 1.15; g.add(tronc);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 2.6, 7), bois);
    b.position.set(Math.cos(a) * 0.9, 3.0, Math.sin(a) * 0.9); b.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); g.add(b);
  }
  const R = 3.5, haut = r => 3.5 + (1 - r / R) * 0.7;
  const nF = [160, 300, 440][qualite], feuil = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), Std({ roughness: 0.8 }), nF);
  const M = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < nF; i++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R, s = 0.7 + Math.random() * 0.7;
    M.compose(new THREE.Vector3(Math.cos(a) * r, haut(r) + (Math.random() - 0.5) * 0.35, Math.sin(a) * r), Q.identity(), new THREE.Vector3(s, s * 0.5, s));
    feuil.setMatrixAt(i, M); feuil.setColorAt(i, C.setHSL(0.24 + Math.random() * 0.06, 0.55, 0.34 + Math.random() * 0.14));
  }
  g.add(feuil);
  // fleur : 5 pétales ondulés (contour polaire), lisse et plate, posée sur le feuillage
  const pts = []; for (let k = 0; k < 60; k++) { const t = (k / 60) * 6.283, rr = 0.1 + 0.12 * Math.abs(Math.cos(2.5 * t)); pts.push(new THREE.Vector2(Math.cos(t) * rr, Math.sin(t) * rr)); }
  const geoF = new THREE.ShapeGeometry(new THREE.Shape(pts)); geoF.rotateX(-Math.PI / 2);
  const pet = [new THREE.Vector2(0, 0)]; for (let k = 0; k <= 16; k++) { const t = (k / 16) * 6.283; pet.push(new THREE.Vector2(Math.cos(t) * 0.06, Math.sin(t) * 0.1)); }
  const geoS = new THREE.ShapeGeometry(new THREE.Shape(pet.slice(1))); geoS.rotateX(-Math.PI / 2);
  const nFl = [320, 560, 820][qualite];
  const fleurs = new THREE.InstancedMesh(geoF, Std({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x3a0800 }), nFl);
  const etendards = new THREE.InstancedMesh(geoS, Std({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6 }), nFl);
  for (let i = 0; i < nFl; i++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (R + 0.2), s = 0.8 + Math.random() * 0.8;
    const pos = new THREE.Vector3(Math.cos(a) * r, haut(r) + 0.3 + Math.random() * 0.15, Math.sin(a) * r);
    Q.setFromEuler(E.set((Math.random() - .5) * 0.5, Math.random() * 6.283, (Math.random() - .5) * 0.5));
    M.compose(pos, Q, new THREE.Vector3(s, s, s)); fleurs.setMatrixAt(i, M);
    fleurs.setColorAt(i, C.setHSL(0.005 + Math.random() * 0.04, 0.92, 0.42 + Math.random() * 0.1));
    M.compose(pos.clone().add(new THREE.Vector3(0, 0.012, 0)), Q, new THREE.Vector3(s, s, s)); etendards.setMatrixAt(i, M);
    etendards.setColorAt(i, C.set(Math.random() < 0.5 ? 0xfff0d0 : 0xffd9a0)); // pétale dressé strié de blanc et de jaune
  }
  g.add(fleurs); g.add(etendards);
  const gousse = Std({ color: 0x3a2a1c, roughness: 0.8 });
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, r = 1.2 + Math.random() * 2.1, p = boite(0.1, 0.8, 0.16, gousse, Math.cos(a) * r, haut(r) - 0.4, Math.sin(a) * r); p.rotation.set(0.1, a, 0.15); g.add(p); }
  const tombe = Std({ color: 0xd8321c, roughness: 0.8 });
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = 0.8 + Math.random() * 3.6, f = new THREE.Mesh(new THREE.CircleGeometry(0.09 + Math.random() * 0.05, 6), tombe); f.rotation.x = -Math.PI / 2; f.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r); g.add(f); } // pétales tombés
  g.scale.setScalar(ech);
  return ombrer(g, true, false);
}

// ---------- Décor de la gare routière ----------
const texPave = toile(256, 256, (c, w, h) => {
  c.fillStyle = '#a99f8e'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w + 32; x += 32) {
    const v = 150 + Math.random() * 25; c.fillStyle = `rgb(${v},${v - 8},${v - 20})`; c.fillRect(x - 15, y + 1, 30, 30);
  }
  grain(c, w, h, 16);
}, { repeter: [12, 12] });
/* Matières de La Réunion (KwFX Textures, ?tex=0 pour couper) : pavés de basalte pour la gare, bitume pour la voie. */
const TEX_OK = !!window.KwFX_TEXTURES && !/[?&]tex=0/.test(location.search), _texCache = {};
function matiereTex(nom, rx, ry, repli) {
  if (!TEX_OK) return repli;
  const T = window.KwFX_TEXTURES; let t = _texCache[nom];
  if (!t) t = _texCache[nom] = T.versTexture(THREE, T.generer(nom, { taille: 256, graine: 5 }), { anisotropie: 8 });
  t = t.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({ map: t, roughness: T.reglages(nom).rugosite });
}
const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), matiereTex('pave-basalte', 10, 10, new THREE.MeshStandardMaterial({ map: texPave, roughness: 0.9 })));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
const voie = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.4), matiereTex('bitume', 20, 1, new THREE.MeshStandardMaterial({ color: 0x41454a, roughness: 0.9 })));
voie.rotation.x = -Math.PI / 2; voie.position.y = 0.01; scene.add(voie);
const bordure = new THREE.Mesh(new THREE.BoxGeometry(80, 0.18, 0.3), new THREE.MeshStandardMaterial({ color: 0xeeeeee }));
bordure.receiveShadow = true; scene.add(bordure);
const decor = new THREE.Group(); scene.add(decor);
function placerDecor() {
  decor.clear(); balancants = [];
  voie.position.z = zBus(); bordure.position.set(0, 0.09, zBus() + 1.85);
  // panneau de la gare de l'autre côté de la voie (ne cache pas le car)
  const abri = new THREE.Group();
  const matP = new THREE.MeshStandardMaterial({ color: 0x2f6f5b, metalness: 0.4, roughness: 0.5 });
  for (const x of [-1.8, 1.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), matP); p.position.set(x, 1.6, zBus() - 2.3); abri.add(p); }
  decor.add(ombrer(abri));
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.7), new THREE.MeshStandardMaterial({
    map: toile(512, 96, (c, w, h) => { c.fillStyle = '#10204a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc928'; c.font = '800 52px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GARE ROUTIÈRE', w / 2, h / 2 + 3); }),
  }));
  panneau.position.set(0, 3.0, zBus() - 2.25); decor.add(panneau);
  // bancs d'attente : les voyageurs s'y assoient en attendant leur car
  {
    const bois = Std({ color: 0xa8743e, roughness: 0.8 }), metal = Std({ color: 0x3f4a55, metalness: 0.5, roughness: 0.5 });
    const n = PLACES_BANC, groupes = Math.ceil(n / 3); let debut = 0;
    for (let g = 0; g < groupes; g++) {
      const taille = Math.round((n - debut) / (groupes - g));
      const cx = (placeBanc(debut).x + placeBanc(debut + taille - 1).x) / 2, L = taille * 1.25 - 0.14;
      const b = new THREE.Group();
      b.add(boite(L, 0.07, 0.56, bois, 0, 0.3, 0));
      b.add(boite(L, 0.04, 0.5, Std({ color: 0x8a5e30, roughness: 0.85 }), 0, 0.25, 0));
      for (const sx of [-1, 1]) b.add(boite(0.08, 0.26, 0.5, metal, sx * (L / 2 - 0.16), 0.13, 0));
      b.position.set(cx, 0, zBanc()); decor.add(ombrer(b)); debut += taille;
    }
  }
  // fond : flamboyants, kaz, cocotiers, montagnes
  plantesKw.forEach(p => { try { p.liberer(); } catch (e) { /* rien */ } }); plantesKw = [];
  const arbres = [[-5.4, -8, 0.8, 0, 3], [8.5, -5, 0.7, 0, 11], [-10, -5.5, 0.75, 1.7, 5], [15, -9, 0.85, 3.1, 8]].map(([x, dz, e, r, g]) => flamboyantKw(x, zBus() + dz, e, r, g));
  placerInsectes(arbres);
  const arret = arretBus(); arret.position.set(-4.2, 0, zBus() + 2.9); arret.scale.setScalar(0.8); decor.add(arret);
  etal = etalSamoussas(); etal.position.set(-4.4, 0, zBus() - 3.1); etal.scale.setScalar(1.1); decor.add(etal); // derrière l'abribus, de l'autre côté de la route
  anneauEtal = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.45, 40), new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  anneauEtal.rotation.x = -Math.PI / 2; anneauEtal.position.set(etal.position.x, 0.03, etal.position.z + 0.4); anneauEtal.visible = false; decor.add(anneauEtal);
  etalEau = etalBoissons(); etalEau.position.set(4.4, 0, zBus() - 3.1); etalEau.scale.setScalar(1.1); decor.add(etalEau); // à droite de la gare
  anneauEau = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.45, 40), new THREE.MeshBasicMaterial({ color: 0x4aa8f0, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  anneauEau.rotation.x = -Math.PI / 2; anneauEau.position.set(etalEau.position.x, 0.03, etalEau.position.z + 0.4); anneauEau.visible = false; decor.add(anneauEau);
  vendeurChoisi = null;
  const k = kaz({ mur: '#f6d06a', toit: '#b8352a', volets: '#2f8f5b' }); k.position.set(1, 0, zBus() - 8); k.scale.setScalar(0.9); decor.add(k);
  const k2 = kaz({ mur: '#8fd3e8', toit: '#5b6770', volets: '#ffffff', varangue: false }); k2.position.set(-14, 0, zBus() - 9); k2.rotation.y = 0.4; decor.add(k2);
  for (const [x, z] of [[12, 2], [-12, 1], [13, -3]]) cocotierKw(x, z);
  placerNuit();
  // objets 3D ajoutés le 9 déc. 2026 (KwFX Paille 3D) : hibiscus rouges au bord de la gare, paille-en-queue qui plane dans le ciel
  try {
    const PA = window.KwFX_PAILLE3D;
    if (PA) {
      [[-8.4, 3.1, 1], [8.4, 3.1, 2]].forEach(([x, z, g]) => { const h = PA.hibiscus(THREE, { graine: g, echelle: 1.15 }); h.position.set(x, 0, zBus() + z); decor.add(h); });
      if (pailleOiseau) pailleOiseau.liberer();
      pailleOiseau = PA.pailleEnQueue(THREE, { scene, centre: [0, 7, zBus() + 3], rayon: 9, vitesse: 0.3, echelle: 1, graine: 4 });
    }
  } catch (e) { pailleOiseau = null; }
  const m = montagnes(260, 45, 3); m.position.set(0, -0.5, zBus() - 75); decor.add(m);
}
function placeBanc(i) { return new THREE.Vector3((i - (PLACES_BANC - 1) / 2) * 1.25, 0, zBanc()); }
const HAUTEUR_ASSIS = 0.2;
function versMonde(c, r) { return new THREE.Vector3((c - (COLS - 1) / 2) * CASE, 0, (r - (ROWS - 1) / 2) * CASE); }

// ---------- Rythme du niveau : étapes du tour de l'île, niveaux de détente, mot péi ----------
function annonceNiveau(PL) {
  const m = PL.m, etape = etapeDe(niveau), debut = (m - 1) % 10 === 0;
  if (PL.grande) ui.bulle(`Grande étape à ${etape} ! Niveau ${niveau}`, '#ffc928');
  else if (PL.detente) ui.bulle(TRANKIL ? 'Niveau détente : respire, on se fait plaisir' : 'Niveau détente : un peu plus de calme', '#7dff9a');
  else if (debut) ui.bulle(`Étape ${Math.floor((m - 1) / 10) + 1} sur 15 : ${etape}`, '#7ec8ff');
}

// ---------- Génération du niveau ----------
function lancerNiveau() {
  serie = 0; meilleureSerie = 0;
  session++; agentOccupe = false; prochainAgent = 0; faim.reste = 8; vendeurChoisi = null;
  PLACES_BANC = 5 + gare.banc; gainNiveau = 0; nouveauJour(); resetEvenements();
  parasVolants.forEach(o => scene.remove(o.u)); parasVolants = [];
  voyageurs.forEach(v => scene.remove(v.obj)); banc.forEach(v => v && scene.remove(v.obj));
  if (karActuel) scene.remove(karActuel.obj);
  if (voitureQuai) scene.remove(voitureQuai.obj); voitureQuai = null;
  fileKars.forEach(k => k.obj && scene.remove(k.obj));
  const PL = plan(niveau);
  const nbVilles = PL.villes;
  COLS = 6; ROWS = PL.lignes;
  monde.redimensionner(); placerDecor();
  const total = COLS * ROWS;
  const nbObstacles = PL.obstacles;
  let nbVoyageurs = Math.floor((total - nbObstacles) / 3) * 3;
  nbVoyageurs = Math.min(nbVoyageurs, nbVilles * 3 * Math.ceil(nbVoyageurs / (nbVilles * 3)));
  // répartition par ville en multiples de 3
  const parVille = new Array(nbVilles).fill(0);
  for (let i = 0; i < nbVoyageurs / 3; i++) parVille[i % nbVilles] += 3;
  const sacs = [];
  parVille.forEach((n, v) => { for (let i = 0; i < n; i++) sacs.push(v); });
  melanger(sacs);
  cellules = []; voyageurs = []; banc = new Array(PLACES_BANC).fill(null); fini = false; bancMax = 0;
  const positions = melanger([...Array(total).keys()]);
  const obstacles = new Set(positions.slice(0, nbObstacles).filter(i => Math.floor(i / COLS) > 0));
  let k = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    if (obstacles.has(i)) {
      const bac = new THREE.Group();
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.85), new THREE.MeshStandardMaterial({ color: 0xb06a3c, roughness: 0.8 }));
      pot.position.y = 0.25; bac.add(pot);
      const plante = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0x3f8a35, roughness: 0.8 }));
      plante.position.y = 0.75; bac.add(plante);
      bac.position.copy(versMonde(c, r)); scene.add(ombrer(bac)); voyageurs.push({ obstacle: true, obj: bac });
      cellules[i] = 'X';
    } else if (k < sacs.length) {
      const ville = sacs[k++];
      const ticketOk = Math.random() >= PL.sans; // quelques resquilleurs sans ticket
      const obj = voyageur3D(ville, ticketOk);
      const disque = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshStandardMaterial({ color: VILLES[ville].couleur, roughness: 0.6 }));
      disque.rotation.x = -Math.PI / 2; disque.position.y = 0.015; obj.add(disque); obj.userData.disque = disque;
      obj.position.copy(versMonde(c, r));
      obj.rotation.y = Math.PI + (Math.random() - .5) * 0.6;
      const v = { ville, c, r, obj, ticket: ticketOk, faim: false, sansPara: false };
      if (meteo.parapluies) { const u = obj.userData.parapluie; u.visible = true; u.scale.setScalar(1); }
      obj.traverse(m => { m.userData.voyageur = v; });
      scene.add(obj); voyageurs.push(v); cellules[i] = v;
      const y0 = Math.random() * 0.4;
      anime(0.5 + Math.random() * 0.3, t => { obj.scale.setScalar(t); }, ease.rebond);
      v.y0 = y0;
    }
  }
  if (!voyageurs.some(x => !x.obstacle && !x.ticket)) { const x = choisirUn(); if (x) { x.ticket = false; if (x.obj.userData.ticket) x.obj.userData.ticket.visible = false; } }
  // ordre des cars : villes dont les voyageurs sont les plus proches du quai d'abord (avec un peu de hasard)
  const moyenne = parVille.map((n, v) => { const l = voyageurs.filter(x => x.ville === v); return l.reduce((s, x) => s + x.r, 0) / l.length + Math.random() * 1.5; });
  const restants = parVille.slice(); // voyageurs restant à placer, ville par ville
  fileKars = [];
  while (restants.some(n => n > 0)) {
    const ordre = restants.map((n, v) => v).filter(v => restants[v] > 0).sort((a, b) => moyenne[a] - moyenne[b] + (Math.random() - .5) * 2.2);
    const v = ordre[0], capacite = Math.min(restants[v], 1 + Math.floor(Math.random() * PLACES_MAX));
    restants[v] -= capacite; moyenne[v] += 1.2;
    fileKars.push({ ville: v, capacite, duree: dureeStation(capacite) });
  }
  ui.maj('niveau', niveau); majCompteur(); majGain(); annonceNiveau(PL);
  HORLOGE.min = 7 * 60 + 30;
  karActuel = null;
  arriveeKar();
}
function choisirUn() { const l = voyageurs.filter(x => !x.obstacle); return l[Math.floor(Math.random() * l.length)]; }
function majCompteur() { ui.maj('kars', fileKars.length + (karActuel ? 1 : 0)); }

// ---------- Les cars ----------
const restantsVille = v => voyageurs.filter(x => !x.obstacle && x.ville === v && !x.monte && !x.expulse).length;
const peutEmbarquer = ville => karActuel && karActuel.pret && !karActuel.parti && karActuel.ville === ville && karActuel.reserves < karActuel.capacite;
/** le car suivant n'arrive qu'une fois le précédent parti (jamais de collision) */
async function suite() {
  while (fileKars.length && restantsVille(fileKars[0].ville) === 0) fileKars.shift();
  majCompteur();
  if (!fileKars.length) { victoire(); return; }
  if (Math.random() < 0.35) { arriveeVoiture(); return; } // parfois une voiture se gare à la place du car
  arriveeKar();
}
async function arriveeVoiture() {
  const sid = session;
  const obj = voiture3D(); obj.position.set(-30, 0, zBus()); scene.add(obj);
  const v = voitureQuai = { obj, gare: false };
  son.moteur();
  await anime(1.0, t => { rouler(obj, -30 * (1 - t)); }, ease.sortie);
  if (sid !== session || voitureQuai !== v) return;
  v.gare = true;
  demarrerMusique(v, sid);
  son.klaxon(); son.erreur();
  ui.bulle('Une voiture est garée à la place du car ! Appelle l’agent', '#ff8c1a');
  majBoutonAgent();
}
/** l'agent fait partir la voiture, puis le car peut arriver */
async function chasserVoiture(v, ag, zr, sid) {
  ui.bulle('Cette place est réservée aux cars', '#ffc928'); voix.dire('agent-voiture', 2);
  await attendre(0.5);
  if (sid !== session) return;
  son.moteur();
  const x0 = v.obj.position.x;
  await Promise.all([anime(1.1, t => { rouler(v.obj, x0 + t * 34); }, ease.entree), marcher(ag, [new THREE.Vector3(10.4, 0, zr)])]);
  scene.remove(v.obj); scene.remove(ag.obj);
  if (sid !== session) return;
  voitureQuai = null; majBoutonAgent(); progres('voitures'); gagner(3);
  await attendre(0.3);
  if (sid === session && !karActuel && fileKars.length) arriveeKar();
}
async function arriveeKar() {
  const sid = session;
  if (!fileKars.length) { karActuel = null; return; }
  const info = fileKars.shift();
  const v = VILLES[info.ville];
  const obj = carJaune(v);
  obj.position.set(-30, 0, zBus());
  // pastilles de places au-dessus du car
  const places = [];
  for (let i = 0; i < info.capacite; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 0.4 }));
    p.position.set((i - (info.capacite - 1) / 2) * 0.42, 2.35, 0); obj.add(p); places.push(p);
  }
  const nom = etiquette(v.nom, { fond: v.couleur, largeur: 2.6, police: 60 });
  nom.position.set(0, 2.95, 0); nom.rotation.x = -0.75; obj.add(nom);
  obj.userData.porte(0);
  const invite = etiquette('Touche pour partir', { fond: '#2fae55', largeur: 2.6, police: 54 });
  invite.position.set(0, 3.55, 0); invite.rotation.x = -0.75; invite.visible = false; obj.add(invite);
  scene.add(obj); ajouterPhares(obj);
  const k = karActuel = { ...info, obj, places, montes: 0, reserves: 0, pret: false, parti: false, file: [], chaine: Promise.resolve(), bloque: null, pretDepart: false, invite, reste: info.duree || dureeStation(info.capacite) };
  majCompteur(); majBoutonAgent();
  son.moteur();
  attendre(0.4).then(() => { if (sid === session) { son.klaxon(); setTimeout(() => { if (sid === session) son.klaxon(); }, 280); } }); // il klaxonne en arrivant
  await anime(1.1, t => { rouler(obj, -30 * (1 - t)); }, ease.sortie);
  if (sid !== session) return;
  son.porteCar && son.porteCar(); // sifflement de la porte pneumatique
  voix.dire('ann-car-' + info.ville, 1); // annonce de la gare
  await anime(0.5, t => obj.userData.porte(t), ease.douce); // la porte s'ouvre
  if (sid !== session) return;
  k.pret = true;
  descendre(k, sid);
  indiceBanc(k);
  verifierBlocage();
}
/** les voyageurs assis qui vont dans la ville du car à quai attendent qu'on les touche : on le rappelle une fois */
function indiceBanc(k) {
  if (!faim.explique.banc && banc.some(p => p && p.assis && p.ville === k.ville)) {
    faim.explique.banc = true; ui.bulle('Touche un voyageur assis pour le faire monter dans le car', '#7dff9a');
  }
}
/** Quai bloqué : les 5 places sont prises, le car à quai ne peut plus rien embarquer et aucun de ses voyageurs ne peut sortir de la foule */
function verifierBlocage() {
  if (fini || agentOccupe) return;
  if (banc.some(p => !p || !p.arrive)) return;
  const k = karActuel;
  if (!k || !k.pret || k.parti || k.file.length || k.reserves >= k.capacite) return;
  if (banc.some(p => p.ville === k.ville)) return;
  const accessible = voyageurs.some(v => !v.obstacle && !v.parti && !v.monte && !v.expulse && v.ville === k.ville && chemin(v));
  if (!accessible) defaite();
}
/** le car est plein (ou plus personne ne l'attend) : c'est au joueur de le faire partir en le touchant */
function verifierDepart(k) {
  if (k.parti || !karActuel || karActuel !== k || k.pretDepart) return;
  if (k.montes >= k.capacite || restantsVille(k.ville) === 0) signalerDepart(k, false);
}
function signalerDepart(k, enRetard) {
  k.pretDepart = true; k.invite.visible = true;
  if (enRetard) { son.klaxon(); voix.dire('ann-retard', 1); ui.bulle('Le car est en retard ! Touche-le pour le faire partir', '#ff8c1a'); }
  else { son.succes(); ui.bulle(k.montes >= k.capacite ? 'Car plein ! Touche-le pour le faire partir' : 'Tout le monde est monté ! Touche le car', '#7dff9a'); }
}
function departCar(k) {
  if (k.parti || karActuel !== k) return;
  if (k.bloque) { son.erreur(); ui.bulle('Un voyageur sans ticket bloque la porte : appelle l’agent', '#ff8c1a'); return; }
  if (k.file.length || k.reserves > k.montes) { son.erreur(); ui.bulle('Les voyageurs montent encore', '#ffc928'); return; }
  const reste = k.capacite - k.montes;
  if (reste > 0 && restantsVille(k.ville) > 0) fileKars.splice(Math.min(2, fileKars.length), 0, { ville: k.ville, capacite: reste, duree: dureeStation(reste) });
  son.klaxon(); voix.dire('ann-depart', 1);
  partir(k);
}
async function partir(k) {
  if (k.parti) return; k.parti = true;
  const sid = session;
  karActuel = null; majCompteur(); majBoutonAgent();
  await anime(0.4, t => k.obj.userData.porte(1 - t), ease.douce);
  if (sid !== session) return;
  if (k.montes >= k.capacite) { son.succes(); E('niveau', k.obj, { transition: false }); J('confettis', k.obj, { n: 40 }); }
  if (k.montes > 0) { progres('cars'); if (k.montes >= k.capacite) { progres('pleins'); gagner(4, k.obj.position); } }
  await attendre(0.15);
  son.moteur();
  const x0 = k.obj.position.x;
  await anime(1.0, t => { rouler(k.obj, x0 + t * 34); }, ease.entree);
  scene.remove(k.obj);
  if (sid !== session) return;
  await attendre(0.25);
  if (sid !== session) return;
  suite();
}
/** file devant la porte : un seul voyageur à la fois contrôle son ticket ; sans ticket, il bloque la file jusqu'à l'arrivée de l'agent */
async function monter(p, chemin) {
  const k = karActuel, sid = session;
  const porte = new THREE.Vector3(1.6, 0, zBus() + 0.95);
  const rang = k.file.length; k.file.push(p);
  const precedent = k.chaine; let fin; k.chaine = new Promise(r => { fin = r; });
  await marcher(p, [...chemin, new THREE.Vector3(1.6 - 0.85 * rang, 0, zBus() + 1.65)]);
  await precedent;
  if (sid !== session) return;
  await marcher(p, [porte]);
  if (!p.ticket) {
    son.erreur(); ui.bulle('Pas de ticket !', '#e8402a');
    const pan = etiquette('Sans ticket', { fond: '#e8402a', largeur: 1.5, police: 52 }); pan.position.set(0, 1.5, 0); pan.rotation.x = -0.75; p.obj.add(pan);
    p.bloque = true; k.bloque = p; majBoutonAgent();
    await new Promise(r => { p.liberer = r; }); // attend l'agent de sécurité
    if (sid !== session) return;
    k.file = k.file.filter(x => x !== p);
    fin();
    return;
  }
  son.ticket ? son.ticket() : son.clic(); // le ticket est validé
  monde.particules.jet(p.obj.position.clone().setY(1.1), 0x7dff9a, { n: 8, vitesse: 2, vie: 0.5, eclat: 2 });
  if (p.obj.userData.ticket) p.obj.userData.ticket.visible = false;
  await anime(0.2, t => { p.obj.scale.setScalar(1 - t); p.obj.position.z = porte.z - t * 0.6; });
  scene.remove(p.obj);
  p.monte = true; k.file = k.file.filter(x => x !== p); fin();
  k.places[k.montes].material = new THREE.MeshStandardMaterial({ color: VILLES[k.ville].couleur, emissive: VILLES[k.ville].couleur, emissiveIntensity: 1.6 });
  k.montes++;
  son.pop();
  monde.particules.jet(k.obj.position.clone().add(k.places[k.montes - 1].position), VILLES[k.ville].couleur, { n: 12, vitesse: 2.5, vie: 0.6, eclat: 2 });
  monteSerie(p); if (k.montes >= k.capacite) { J('etoiles', k.obj); }
  verifierDepart(k);
  verifierBlocage();
}
async function marcher(p, points) {
  for (const pt of points) {
    const depart = p.obj.position.clone();
    const d = depart.distanceTo(pt);
    if (d < 0.01) continue;
    p.obj.rotation.y = Math.atan2(pt.x - depart.x, pt.z - depart.z);
    await anime(d / 7, t => { p.obj.position.lerpVectors(depart, pt, t); p.obj.position.y = Math.abs(Math.sin(t * d * 3)) * 0.12; }, ease.lin);
  }
  p.obj.position.y = 0;
}

// ---------- Agent de sécurité (appel possible toutes les 10 secondes) ----------
function creerAgent() {
  const g = personnage(0x1b2a4a, false);
  g.add(boite(0.44, 0.3, 0.3, Std({ color: 0xd6ef18, roughness: 0.5, emissive: 0x3a4200 }), 0, 0.5, 0)); // gilet jaune fluo
  g.add(boite(0.46, 0.04, 0.31, Std({ color: 0xdddddd }), 0, 0.48, 0));                                    // bande réfléchissante
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.1, 16), Std({ color: 0x10204a })); cap.position.y = 1.0; g.add(cap);
  g.add(boite(0.2, 0.03, 0.12, Std({ color: 0x10204a }), 0, 0.97, 0.17));                                  // visière
  g.add(boite(0.06, 0.06, 0.02, Std({ color: 0xffc928 }), 0.12, 0.62, 0.16));                              // badge
  g.scale.setScalar(1.12);
  return ombrer(g, true, false);
}
async function appelerAgent() {
  if (agentOccupe || Date.now() < prochainAgent || fini) return;
  prochainAgent = Date.now() + DELAI_AGENT(); agentOccupe = true; majBoutonAgent();
  const sid = session;
  son.clic();
  const ag = { obj: creerAgent() }, zr = zBus() + 0.95;
  ag.obj.position.set(9, 0, zr); scene.add(ag.obj);
  const k = karActuel, p = k && k.bloque, voit = !p && voitureQuai && voitureQuai.gare ? voitureQuai : null;
  await marcher(ag, [new THREE.Vector3(voit ? 1.9 : 2.45, 0, zr)]);
  if (sid !== session) { scene.remove(ag.obj); agentOccupe = false; return; }
  if (p) {
    ui.bulle('Il faut un ticket pour monter', '#ffc928'); voix.dire('agent-ticket', 2);
    await attendre(0.5);
    p.expulse = true; k.bloque = null; k.reserves--;
    await Promise.all([marcher(ag, [new THREE.Vector3(10.4, 0, zr)]), marcher(p, [new THREE.Vector3(9, 0, zr)])]);
    scene.remove(ag.obj); scene.remove(p.obj);
    p.liberer();
    if (sid === session) { gagner(3, k.obj.position); verifierDepart(k); verifierBlocage(); }
  } else if (voit) {
    await chasserVoiture(voit, ag, zr, sid);
  } else {
    ui.bulle('Tous les voyageurs ont un ticket', '#7dff9a');
    await attendre(0.7);
    await marcher(ag, [new THREE.Vector3(10.4, 0, zr)]);
    scene.remove(ag.obj);
  }
  agentOccupe = false; majBoutonAgent();
}
const css = document.createElement('style');
css.textContent = `#kp-actions{position:fixed;left:calc(env(safe-area-inset-left,0px) + 20px);bottom:calc(env(safe-area-inset-bottom,0px) + 74px);z-index:15;display:flex;gap:8px;flex-wrap:wrap;max-width:calc(100vw - 40px);gap:6px}
.kp-agent{border:2px solid #ffc928;background:rgba(16,32,74,.92);color:#fff;font:800 14px Nunito,sans-serif;padding:9px 12px;min-height:44px;border-radius:999px;touch-action:manipulation;cursor:pointer}
.kp-agent[disabled]{opacity:.55;cursor:default}.kp-agent.alerte{border-color:#ff5a3c;animation:kp-puls .7s infinite alternate}
@keyframes kp-puls{from{box-shadow:0 0 0 0 rgba(255,90,60,.7)}to{box-shadow:0 0 18px 6px rgba(255,90,60,.85)}}`;
document.head.appendChild(css);
const barreActions = document.createElement('div'); barreActions.id = 'kp-actions'; document.body.appendChild(barreActions);
function creerBouton(fn) {
  const b = document.createElement('button'); b.className = 'kp-agent zone-interactive'; b.type = 'button';
  b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
  b.addEventListener('click', fn);
  b.addEventListener('pointerdown', e => e.stopPropagation());
  barreActions.appendChild(b); return b;
}
const boutonAgent = creerBouton(() => appelerAgent());
const boutonAmbu = creerBouton(() => appelerAmbulance());
const boutonControle = creerBouton(() => appelerControle());
const boutonPolice = creerBouton(() => appelerPolice());
function majBoutonAgent() {
  const reste = Math.ceil((prochainAgent - Date.now()) / 1000);
  const attente = reste > 0 || agentOccupe;
  boutonAgent.disabled = attente;
  boutonAgent.textContent = attente ? (reste > 0 ? `Agent ${reste} s` : 'L’agent arrive…') : '🛡️ Agent';
  boutonAgent.classList.toggle('alerte', !!((karActuel && karActuel.bloque) || (voitureQuai && voitureQuai.gare)) && !attente);
  majAutresBoutons();
}
setInterval(majBoutonAgent, 250);

// ---------- Météo dynamique : soleil, nuages, pluie ----------
const ENCHAINEMENT = [['soleil', 30, 55, 0, '☀️'], ['nuageux', 12, 20, 0.5, '⛅'], ['pluie', 25, 40, 1, '🌧️'], ['nuageux', 10, 16, 0.5, '⛅']];
const meteo = { i: 0, etat: 'soleil', niveau: 0, cible: 0, reste: 25, parapluies: false, icone: '☀️' };
const FOG_SOL = new THREE.Color(0xcfe6f3), FOG_PLUIE = new THREE.Color(0x8795a3);
const NB_GOUTTES = [350, 600, 900][qualite];
const gPos = new Float32Array(NB_GOUTTES * 6), gVit = new Float32Array(NB_GOUTTES);
function goutte(i, partout) {
  const x = (Math.random() - 0.5) * 32, z = -24 + Math.random() * 42, y = partout ? Math.random() * 14 : 14 + Math.random() * 2;
  gPos.set([x, y, z, x - 0.06, y + 0.55, z], i * 6); gVit[i] = 16 + Math.random() * 8;
}
for (let i = 0; i < NB_GOUTTES; i++) goutte(i, true);
const geoPluie = new THREE.BufferGeometry(); geoPluie.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
const pluie = new THREE.LineSegments(geoPluie, new THREE.LineBasicMaterial({ color: 0xbcd4ee, transparent: true, opacity: 0 }));
pluie.frustumCulled = false; pluie.visible = false; scene.add(pluie);
function animerParapluie(u, ouvert) {
  u.visible = true; const a = u.scale.x, b = ouvert ? 1 : 0.001, jeton = u.userData.jeton = (u.userData.jeton || 0) + 1;
  // un seul bruit à la fois : on espace les sons pour ne pas faire de vacarme quand beaucoup de parapluies bougent
  const now = performance.now();
  if (now - dernierSonPara > 70) { dernierSonPara = now; (ouvert ? son.parapluie : son.parapluieFerme)(); }
  anime(ouvert ? 0.4 : 0.3, t => { if (u.userData.jeton === jeton) u.scale.setScalar(Math.max(0.001, a + (b - a) * t)); }, ouvert ? ease.rebond : ease.douce)
    .then(() => { if (!ouvert && u.userData.jeton === jeton) u.visible = false; });
}
/** chaque voyageur ouvre (ou ferme) son parapluie à son tour, avec un petit délai différent */
function basculerParapluies(ouvert) {
  meteo.parapluies = ouvert;
  const sid = session;
  for (const v of voyageurs) {
    const u = v.obj && v.obj.userData.parapluie;
    if (v.obstacle || !u) continue;
    attendre(Math.random() * 1.6).then(() => {
      if (sid !== session || meteo.parapluies !== ouvert || v.monte || v.expulse || v.sansPara || u.parent !== v.obj) return;
      animerParapluie(u, ouvert);
    });
  }
}

// ---------- Vent : rafales, feuilles emportées, parapluies arrachés ----------
const vent = { v: 0.12, reste: 7, duree: 0, total: 1, force: 0, icone: '' };
const BASE_VENT = { soleil: 0.12, nuageux: 0.3, pluie: 0.5 };
const SEUIL_FORT = 0.82;
function lancerRafale() {
  const forte = meteo.etat === 'pluie';
  vent.force = forte ? 1 : 0.7; vent.total = vent.duree = 3.2 + Math.random() * 1.6; vent.reste = 8 + Math.random() * 7;
  son.souffle(); J('petales', null, { n: forte ? 40 : 24 });
  if (forte && meteo.parapluies) ui.bulle('Rafale ! Attention aux parapluies', '#bcd4ee');
}
function majVent(dt) {
  const base = BASE_VENT[meteo.etat] ?? 0.2;
  let cible = base;
  if (vent.duree > 0) {
    vent.duree = Math.max(0, vent.duree - dt);
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - vent.duree / vent.total)));
    cible = base + (vent.force - base) * env;
  } else {
    vent.reste -= dt;
    if (vent.reste <= 0) { if (meteo.etat === 'soleil') vent.reste = 5; else lancerRafale(); }
  }
  vent.v += (cible - vent.v) * Math.min(1, dt * (cible > vent.v ? 1.8 : 0.8));
  const ic = nuit.niveau > 0.5 ? '🌙' : vent.duree > 0 ? '💨' : meteo.icone;
  if (ic !== vent.icone) { vent.icone = ic; ui.maj('meteo', ic); }
}
// feuilles : vertes, jaunies, quelques pétales de flamboyant, emportées vers la droite
const NB_FEUILLES = [50, 90, 140][qualite];
const formeFeuille = new THREE.Shape();
formeFeuille.moveTo(0, -0.5); formeFeuille.quadraticCurveTo(0.36, -0.15, 0, 0.5); formeFeuille.quadraticCurveTo(-0.36, -0.15, 0, -0.5);
const feuilles = new THREE.InstancedMesh(new THREE.ShapeGeometry(formeFeuille), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), NB_FEUILLES);
feuilles.frustumCulled = false; scene.add(feuilles);
const fe = [], mF = new THREE.Matrix4(), qF = new THREE.Quaternion(), eF = new THREE.Euler(), pF = new THREE.Vector3(), sF = new THREE.Vector3(), cF = new THREE.Color();
for (let i = 0; i < NB_FEUILLES; i++) {
  const r = Math.random();
  feuilles.setColorAt(i, cF.setHSL(r < 0.55 ? 0.24 + Math.random() * 0.07 : r < 0.85 ? 0.1 + Math.random() * 0.05 : 0.01 + Math.random() * 0.03, 0.6, 0.3 + Math.random() * 0.14));
  fe.push({ vive: false, x: 0, y: 0, z: 0, k: 1, ph: Math.random() * 6.28, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, s: 0.4 + Math.random() * 0.3, sol: false });
  mF.makeScale(0, 0, 0); feuilles.setMatrixAt(i, mF);
}
function lancerFeuille(f, partout) {
  f.vive = true; f.sol = false; f.k = 0.7 + Math.random() * 0.6;
  f.x = partout ? -15 + Math.random() * 32 : -17 - Math.random() * 4; f.y = 0.4 + Math.random() * 5.5; f.z = -13 + Math.random() * 18;
  f.rx = Math.random() * 6.28; f.ry = Math.random() * 6.28; f.rz = Math.random() * 6.28;
  f.wx = (Math.random() - 0.5) * 9; f.wy = (Math.random() - 0.5) * 9; f.wz = (Math.random() - 0.5) * 9;
}
function majFeuilles(dt) {
  const quota = Math.round(NB_FEUILLES * Math.min(1, Math.max(0, (vent.v - 0.14) / 0.7)));
  for (let i = 0; i < NB_FEUILLES; i++) {
    const f = fe[i];
    if (!f.vive && i < quota && Math.random() < dt * 4) lancerFeuille(f, Math.random() < 0.5);
    if (f.vive) {
      const vit = (1.5 + 11 * vent.v) * f.k;
      f.z += Math.sin(tempsJeu * 1.3 + f.ph) * 0.8 * dt;
      if (!f.sol) {
        f.x += vit * dt;
        f.y += (Math.sin(tempsJeu * 2.2 + f.ph * 2) * 1.3 * vent.v - 0.55 + vent.v * 0.9) * dt;
        f.rx += f.wx * dt; f.ry += f.wy * dt; f.rz += f.wz * dt;
        if (f.y < 0.04) { f.y = 0.04; f.sol = true; }
      } else { // posée au sol : glisse doucement, repart si une rafale la reprend
        f.x += vit * 0.3 * dt; f.rx += (-Math.PI / 2 - f.rx) * Math.min(1, dt * 6); f.rz += f.wz * dt * 0.1;
        if (vent.v > 0.55 && Math.random() < dt * vent.v) { f.sol = false; f.y = 0.15; }
      }
      if (f.x > 19) f.vive = false;
    }
    if (f.vive) { eF.set(f.rx, f.ry, f.rz); qF.setFromEuler(eF); pF.set(f.x, f.y, f.z); sF.setScalar(f.s); mF.compose(pF, qF, sF); }
    else mF.makeScale(0, 0, 0);
    feuilles.setMatrixAt(i, mF);
  }
  feuilles.instanceMatrix.needsUpdate = true;
}
/** un coup de vent arrache le parapluie : il s'envole, rebondit sur le sol et disparaît au loin */
let dernierMotParapluie = 0;
function perdreParapluie(v) {
  const u = v.obj.userData.parapluie; if (!u || v.sansPara) return;
  v.sansPara = true;
  const pos = new THREE.Vector3(); u.getWorldPosition(pos);
  v.obj.remove(u); u.position.copy(pos); u.rotation.set(0, 0, 0.3); scene.add(u);
  parasVolants.push({ u, vx: 4 + Math.random() * 3, vy: 3.5 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 3, wx: (Math.random() - 0.5) * 7, wz: (Math.random() - 0.5) * 7, age: 0 });
  son.souffle();
  if (!v.parti && !v.monte) { const y0 = v.obj.position.y; anime(0.35, t => { if (!v.parti) v.obj.position.y = y0 + Math.sin(t * Math.PI) * 0.22; }, ease.lin); } // sursaut
  if (performance.now() - dernierMotParapluie > 2500) { dernierMotParapluie = performance.now(); ui.bulle('Mon parapluie !', '#ffc928'); }
}
function majParapluies(dt) {
  const forte = vent.v - SEUIL_FORT; // positif : le vent est trop fort
  for (let i = 0; i < voyageurs.length; i++) {
    const v = voyageurs[i], u = v.obj && v.obj.userData.parapluie;
    if (v.obstacle || !u || !u.visible || u.parent !== v.obj || u.scale.x < 0.5) continue;
    u.rotation.z = 0.12 + 0.75 * vent.v * vent.v + Math.sin(tempsJeu * 13 + i) * 0.07 * vent.v;
    u.rotation.x = Math.sin(tempsJeu * 9 + i * 2) * 0.1 * vent.v;
    if (forte > 0 && !v.monte && !v.expulse && meteo.etat === 'pluie' && Math.random() < dt * 0.35 * Math.min(1, forte / 0.18)) perdreParapluie(v);
  }
  for (let i = parasVolants.length - 1; i >= 0; i--) {
    const o = parasVolants[i]; o.age += dt;
    o.vx += (vent.v * 9 - o.vx * 0.5) * dt; o.vy -= 7 * dt; o.vz *= 1 - Math.min(1, dt);
    o.u.position.x += o.vx * dt; o.u.position.y += o.vy * dt; o.u.position.z += o.vz * dt;
    o.u.rotation.x += o.wx * dt; o.u.rotation.z += o.wz * dt;
    if (o.u.position.y < 0.3) { o.u.position.y = 0.3; o.vy = Math.abs(o.vy) * 0.45; o.wx *= 0.7; o.wz *= 0.7; }
    if (o.u.position.x > 24 || o.age > 12) { scene.remove(o.u); parasVolants.splice(i, 1); }
  }
}
function majArbres(dt) {
  balancants.forEach((g, i) => { g.rotation.z = -vent.v * 0.05 + Math.sin(tempsJeu * (1.4 + i * 0.2) + i) * 0.012 * (0.3 + vent.v * 2.2); });
}
function changerMeteo() {
  meteo.i = (meteo.i + 1) % ENCHAINEMENT.length;
  const [etat, mini, maxi, cible, icone] = ENCHAINEMENT[meteo.i];
  meteo.etat = etat; meteo.cible = cible; meteo.reste = mini + Math.random() * (maxi - mini); meteo.icone = icone;
  vent.icone = ''; // l'affichage se remet à jour au prochain tour
}
function forcerMeteo(etat) { // utilisé par les tests (?debug)
  const i = ENCHAINEMENT.findIndex(e => e[0] === etat); meteo.i = i; const e = ENCHAINEMENT[i];
  meteo.etat = etat; meteo.cible = meteo.niveau = e[3]; meteo.reste = 999; meteo.icone = e[4]; vent.icone = '';
}

// ---------- Horloge de la gare, tableau des horaires et durée de stationnement ----------
// 1 seconde réelle = 6 secondes dans le jeu. Chaque car reste à quai un temps limité (de 4 à 8 minutes de jeu,
// selon son nombre de places) : le temps écoulé, il repart avec ceux qui sont montés, et un car de la même ville
// revient un peu plus tard pour les places restantes. Le temps s'arrête pendant les écrans, quand le quai est bloqué
// et tant qu'un voyageur est en train de monter.
const HORLOGE = { min: 7 * 60 + 30 };
const MIN_PAR_S = 0.1, ECART_CARS = 1; // minutes de jeu par seconde réelle ; minutes entre deux cars
function dureeStation(capacite) { return 30 + 10 * capacite + 10 * gare.quai; } // secondes réelles
const hhmm = m => { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const panneauH = document.createElement('div'); panneauH.id = 'kar-horaires'; panneauH.className = 'zone-interactive';
panneauH.setAttribute('aria-label', 'Horaires des cars');
const styleH = document.createElement('style');
styleH.textContent = `#kar-horaires{color:#fff;font:700 12px/1.25 var(--titre, system-ui)}
#kar-horaires h4{margin:0 0 4px;display:flex;justify-content:space-between;font:800 12px/1.2 var(--titre, system-ui);color:#ffc928}
#kar-horaires .l{display:grid;grid-template-columns:40px 1fr auto;gap:5px;align-items:center;padding:2px 0;border-top:1px solid rgba(255,255,255,.1)}
#kar-horaires .l i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}
#kar-horaires .l span:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#kar-horaires .l em{font-style:normal;opacity:.8;font-weight:700}
#kar-horaires .quai{background:rgba(255,201,40,.16);border-radius:8px;padding:3px 5px;margin:0 -5px 3px;border-top:0}
#kar-horaires .barre{height:4px;border-radius:2px;background:rgba(255,255,255,.2);margin:2px 0 4px;overflow:hidden}
#kar-horaires .barre b{display:block;height:100%;background:#4ad66d;transition:width .4s linear}
#kar-horaires .barre b.vite{background:#ff8c1a}
`;
document.head.appendChild(styleH);
let derniereMajH = 0;
function majHoraires() {
  if (popActif !== 'horaires') return;
  const maintenant = HORLOGE.min, k = karActuel;
  let t = maintenant, html = `<h4><span>🕐 Horaires des cars</span><span>${hhmm(maintenant)}</span></h4>`;
  if (k && !k.parti) {
    const v = VILLES[k.ville], pct = Math.max(0, Math.min(100, 100 * k.reste / (k.duree || dureeStation(k.capacite))));
    html += `<div class="quai"><div class="l" style="border:0;padding:0"><span>À quai</span><span><i style="background:${v.couleur}"></i>${v.nom}</span><em>${k.montes}/${k.capacite}</em></div>` +
      `<div class="barre"><b class="${pct < 25 ? 'vite' : ''}" style="width:${pct}%"></b></div>` +
      (k.pretDepart ? `<div class="l" style="border:0;padding:0"><span></span><span style="color:#7dff9a">Touche le car : départ !</span><em></em></div></div>`
        : `<div class="l" style="border:0;padding:0"><span></span><span>Départ vers ${hhmm(t + Math.max(0, k.reste) * MIN_PAR_S)}</span><em>${Math.max(0, Math.ceil(k.reste * MIN_PAR_S))} min</em></div></div>`);
    t += k.pretDepart ? 0 : Math.max(0, k.reste) * MIN_PAR_S;
  } else if (voitureQuai) {
    html += `<div class="quai"><div class="l" style="border:0;padding:0"><span>Quai</span><span style="color:#ff8c1a">🚗 Voiture sur le quai</span><em></em></div><div class="l" style="border:0;padding:0"><span></span><span>Appelle l’agent</span><em></em></div></div>`;
    t += 2;
  }
  const suivants = fileKars.slice(0, (k && !k.parti ? 3 : 4) - (innerWidth < 480 ? 1 : 0));
  for (const c of suivants) {
    t += ECART_CARS; const v = VILLES[c.ville], d = (c.duree || dureeStation(c.capacite)) * MIN_PAR_S;
    html += `<div class="l"><span>${hhmm(t)}</span><span><i style="background:${v.couleur}"></i>${v.nom}</span><em>${Math.round(d)} min</em></div>`;
    t += d;
  }
  if (fileKars.length > suivants.length) html += `<div class="l"><span></span><span>+ ${fileKars.length - suivants.length} autres cars</span><em></em></div>`;
  panneauH.innerHTML = html;
}
monde.chaque(dt => {
  if (!(dt > 0) || fini || ui.voile.classList.contains('ouvert') || popActif === 'boutique') return;
  dt = Math.min(dt, 0.1);
  HORLOGE.min += dt * MIN_PAR_S;
  const k = karActuel;
  if (k && k.pret && !k.parti && !k.pretDepart && !k.bloque && k.reserves <= k.montes && !TRANKIL) { k.reste -= dt; if (k.reste <= 0) signalerDepart(k, true); }
  if (k && k.invite && k.invite.visible) k.invite.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 180));
  derniereMajH += dt; if (derniereMajH > 0.4) { derniereMajH = 0; majHoraires(); }
});

// ---------- Tableau de bord : horaires, objectifs du jour, boutique de la gare ----------
// Trois boutons ronds en haut à droite (sous le bouton du son). Une seule fenêtre à la fois s'ouvre à gauche des boutons,
// pour ne jamais cacher les vendeurs, le car ni les voyageurs.
const styleD = document.createElement('style');
styleD.textContent = `.k-stat{min-width:62px;padding:3px 9px 4px;border-radius:12px}.k-stat small{font-size:10.5px}.k-stat b{font-size:17px}
@media (min-width:560px){.k-stats{top:calc(max(18px, env(safe-area-inset-top)) + 4px)}}
#kar-dock{position:fixed;z-index:16;right:calc(max(20px, env(safe-area-inset-right)) + 2px);top:calc(max(18px, env(safe-area-inset-top)) + 58px);display:flex;flex-direction:column;gap:8px}
#kar-dock button{position:relative;width:44px;height:44px;border-radius:50%;border:1.5px solid rgba(255,255,255,.3);background:rgba(14,28,64,.82);color:#fff;font:800 20px/1 system-ui;display:grid;place-items:center;cursor:pointer;touch-action:manipulation;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#kar-dock button.on{border-color:#ffc928;box-shadow:0 0 12px rgba(255,201,40,.65)}
#kar-dock button i{position:absolute;top:-5px;right:-5px;min-width:19px;height:19px;border-radius:10px;background:#e8402a;border:1.5px solid #fff;font:800 11px/16px system-ui;font-style:normal;text-align:center;padding:0 4px}
#kar-pop{position:fixed;z-index:15;right:calc(max(10px, env(safe-area-inset-right)) + 56px);top:calc(max(18px, env(safe-area-inset-top)) + 58px);width:min(262px, calc(100vw - 80px));max-height:calc(100vh - 150px);overflow:auto;display:none;
 background:rgba(14,28,64,.8);border:1.5px solid rgba(255,255,255,.2);border-radius:14px;padding:8px 10px 9px;color:#fff;font:700 12.5px/1.3 var(--titre, system-ui);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#kar-pop h4{margin:0 0 5px;display:flex;justify-content:space-between;font:800 13px/1.2 var(--titre, system-ui);color:#ffc928}
#kar-pop .od{position:relative;display:grid;grid-template-columns:24px 1fr auto;gap:6px;align-items:center;padding:6px 0 9px;border-top:1px solid rgba(255,255,255,.12)}
#kar-pop .od i{position:absolute;left:0;bottom:3px;height:3px;border-radius:2px;background:#4ad66d;max-width:100%}
#kar-pop .od.ok{opacity:.75}#kar-pop .od.ok b{color:#7dff9a}
#kar-pop .note{margin:6px 0 0;font-weight:700;font-size:11.5px;opacity:.85}
#kar-pop .sh{display:grid;grid-template-columns:26px 1fr auto;gap:7px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.12)}
#kar-pop .sh b{display:block;font-size:13px}#kar-pop .sh small{display:block;opacity:.8;font-weight:700;font-size:11px}#kar-pop .sh em{font-style:normal;color:#ffc928;letter-spacing:2px;font-size:10px}
#kar-pop .sh button{border:0;border-radius:999px;background:#ffc928;color:#10204a;font:800 13px/1 var(--titre, system-ui);padding:9px 11px;min-height:36px;cursor:pointer;touch-action:manipulation}
#kar-pop .sh button.non{background:rgba(255,255,255,.22);color:#fff}
#kar-pop .sh u{text-decoration:none;color:#7dff9a;font-size:12px}
@media (max-width:559px){
#kar-dock{top:auto;bottom:calc(env(safe-area-inset-bottom, 0px) + 142px);right:20px;flex-direction:row}
#kar-pop{top:auto;bottom:calc(env(safe-area-inset-bottom, 0px) + 198px);right:10px;width:min(330px, calc(100vw - 20px));max-height:56vh}
#kp-actions{left:6px;right:6px;max-width:none;flex-wrap:nowrap;justify-content:center;bottom:calc(env(safe-area-inset-bottom, 0px) + 84px);gap:5px}.kp-agent{font-size:12px;padding:8px 8px;min-height:42px;white-space:nowrap}
.k-stats{gap:6px;padding:0 6px}.k-stat{min-width:0;padding:5px 9px 6px}.k-stat small{font-size:11px}.k-stat b{font-size:19px}}`;
document.head.appendChild(styleD);
const dock = document.createElement('div'); dock.id = 'kar-dock';
const pop = document.createElement('div'); pop.id = 'kar-pop';
const panneauO = document.createElement('div'), panneauB = document.createElement('div');
pop.append(panneauH, panneauO, panneauB);
const boutonsDock = {};
let popActif = innerWidth >= 900 && innerWidth > innerHeight ? 'horaires' : null; // grand écran en paysage : les horaires restent affichés
for (const [id, icone, titre] of [['horaires', '🕐', 'Horaires des cars'], ['objectifs', '🎯', 'Objectifs du jour'], ['boutique', '🏪', 'Boutique de la gare']]) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'zone-interactive'; b.setAttribute('aria-label', titre); b.innerHTML = icone + '<i></i>';
  const f = () => { son.clic(); popActif = popActif === id ? null : id; majPop(); };
  b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); f(); }, { passive: false });
  b.addEventListener('click', f);
  b.addEventListener('pointerdown', e => e.stopPropagation());
  dock.appendChild(b); boutonsDock[id] = b;
}
pop.addEventListener('pointerdown', e => e.stopPropagation());
const clicAchat = e => { const b = e.target.closest && e.target.closest('[data-achat]'); if (b) { e.preventDefault(); e.stopPropagation(); acheterAmelio(b.dataset.achat); } };
pop.addEventListener('click', clicAchat);
pop.addEventListener('touchend', clicAchat, { passive: false });
document.body.append(dock, pop);
function acheterAmelio(id) {
  const a = AMELIORATIONS.find(x => x.id === id), niv = gare[id];
  if (!a || niv >= a.max) return;
  const prix = a.prix[niv];
  if (gare.pieces < prix) { son.erreur(); ui.bulle(`Il manque ${prix - gare.pieces} pièces`, '#ffc928'); return; }
  gare.pieces -= prix; gare[id]++; sauver(); ui.maj('pieces', gare.pieces); son.succes();
  ui.bulle(id === 'banc' ? 'La place s’ajoutera au prochain niveau' : `${a.nom} : niveau ${gare[id]}`, '#7dff9a');
  majPop();
}
function majPop() {
  nouveauJour();
  panneauH.style.display = popActif === 'horaires' ? '' : 'none';
  panneauO.style.display = popActif === 'objectifs' ? '' : 'none';
  panneauB.style.display = popActif === 'boutique' ? '' : 'none';
  pop.style.display = popActif ? 'block' : 'none';
  for (const [id, b] of Object.entries(boutonsDock)) b.classList.toggle('on', popActif === id);
  const faits = gare.jour.defis.filter(d => d.fait).length;
  const ib = boutonsDock.objectifs.querySelector('i'); ib.textContent = faits + '/3'; ib.style.background = faits === 3 ? '#2fae55' : '#e8402a';
  const ab = AMELIORATIONS.filter(a => gare[a.id] < a.max && gare.pieces >= a.prix[gare[a.id]]).length;
  const ic = boutonsDock.boutique.querySelector('i'); ic.textContent = ab; ic.style.display = ab ? '' : 'none';
  boutonsDock.horaires.querySelector('i').style.display = 'none';
  if (popActif === 'horaires') majHoraires();
  if (popActif === 'objectifs') {
    const h = `<h4><span>🎯 Objectifs du jour</span><span>🌋 ${gare.serie}</span></h4>` + gare.jour.defis.map(d => {
      const P = POOL.find(x => x.id === d.id);
      return `<div class="od ${d.fait ? 'ok' : ''}"><span>${P.icone}</span><span>${P.texte(d.cible)}</span><b>${d.fait ? '✓' : d.val + '/' + d.cible}</b><i style="width:${Math.round(100 * d.val / d.cible)}%"></i></div>`;
    }).join('') + `<p class="note">${gare.jour.coffre ? 'Coffre du jour ouvert : +50 pièces !' : 'Chaque objectif donne 20 pièces. Les trois réussis ouvrent le coffre du jour : +50 pièces.'}</p><p class="note">🌋 Série : ${gare.serie} jour${gare.serie > 1 ? 's' : ''}. Si tu manques un ou deux jours, elle continue.</p>`;
    if (panneauO._h !== h) { panneauO.innerHTML = h; panneauO._h = h; }
  }
  if (popActif === 'boutique') {
    const h = `<h4><span>🏪 Boutique de la gare</span><span>🪙 ${gare.pieces}</span></h4>` + AMELIORATIONS.map(a => {
      const niv = gare[a.id], plein = niv >= a.max, prix = plein ? 0 : a.prix[niv];
      return `<div class="sh"><span>${a.icone}</span><span><b>${a.nom}</b><small>${a.texte}</small><em>${'●'.repeat(niv)}${'○'.repeat(a.max - niv)}</em></span>${plein ? '<u>Complet</u>' : `<button type="button" data-achat="${a.id}"${gare.pieces < prix ? ' class="non"' : ''}>${prix} 🪙</button>`}</div>`;
    }).join('') + '<p class="note">Gagne des pièces en servant les voyageurs, en faisant partir les cars et en réussissant les objectifs. Le temps du jeu s’arrête pendant que tu fais tes achats.</p>';
    if (panneauB._h !== h) { panneauB.innerHTML = h; panneauB._h = h; }
  }
}

// ---------- Insectes de KwFX (papillons, abeilles, guêpe jaune) autour des flamboyants ----------
let insectes = null, pailleOiseau = null;
function placerInsectes(arbres) {
  if (insectes) { try { insectes.liberer(); } catch (e) { /* rien */ } insectes = null; }
  const M = window.KwFX_INSECTES3D; if (!M) return;
  try {
    insectes = M.creer(null, { THREE, scene, qualite, echelle: 0.012 });
    const pos = a => [a.position.x, a.position.y, a.position.z];
    arbres.forEach((a, i) => {
      const [x, , z] = pos(a), h = a.userData.hf || 3.1 * (a.userData.sx || a.scale.x);
      insectes.creer('papillon', { taille: 3, variante: ['phorbanta', 'monarque', 'citron', 'azur'][i % 4], sexe: i % 2 ? 'f' : 'm', graine: 7 + i, position: [x + 1, h, z + 2], zone: { centre: [x, h - 0.3, z + 1.2], rayon: 3.4 } });
      insectes.creer('abeille', { taille: 3, graine: 21 + i, position: [x - 0.6, h, z + 0.8], fleurs: [[x + 0.9 * (a.userData.sx || a.scale.x), h, z + 0.6], [x - 0.8 * (a.userData.sx || a.scale.x), h + 0.1, z - 0.2], [x + 0.2, h + 0.2, z + 1.1 * (a.userData.sx || a.scale.x)]], zone: { centre: [x, h, z + 0.6], rayon: 2.4 } });
    });
    const a0 = arbres[0], [x0, , z0] = pos(a0);
    insectes.creer('guepe', { taille: 2.6, graine: 99, position: [x0 + 1.5, 2.2, z0 + 2.2], zone: { centre: [x0, 2.2, z0 + 1.5], rayon: 3 } });
  } catch (e) { insectes = null; }
}
monde.chaque(dt => { if (pailleOiseau) { pailleOiseau.objet.visible = meteo.niveau < 0.6; pailleOiseau.maj(dt > 0 ? dt : 0); } });
monde.chaque(dt => { if (insectes) { const n = meteo.niveau; insectes.vent(0.15 + n); insectes.maj(dt > 0 && n <= 0.6 ? Math.min(dt, 0.05) : 0); insectes.liste.forEach(a => { a.objet.visible = n < 0.6; }); } });
monde.chaque(dt => {
  meteo.reste -= dt; if (meteo.reste <= 0) changerMeteo();
  meteo.niveau += (meteo.cible - meteo.niveau) * Math.min(1, dt * 0.6);
  const n = meteo.niveau;
  monde.soleil.intensity = 2.4 * (1 - 0.72 * n); monde.contour.intensity = 0.9 * (1 - 0.5 * n);
  scene.environmentIntensity = 0.6 - 0.3 * n; monde.renderer.toneMappingExposure = 0.95 - 0.1 * n;
  if (scene.fog) { scene.fog.color.copy(FOG_SOL).lerp(FOG_PLUIE, n); scene.fog.near = 60 - 38 * n; scene.fog.far = 220 - 110 * n; }
  if (monde.ciel) { const u = monde.ciel.material.uniforms; u.turbidity.value = 3.2 + 18 * n; u.rayleigh.value = 1.4 - 0.9 * n; u.mieCoefficient.value = 0.004 + 0.02 * n; }
  sol.material.color.setScalar(1 - 0.3 * n); sol.material.roughness = 0.9 - 0.4 * n;
  pluie.visible = n > 0.55; pluie.material.opacity = Math.max(0, (n - 0.5) * 1.1);
  if (pluie.visible) {
    for (let i = 0; i < NB_GOUTTES; i++) { const d = gVit[i] * dt; gPos[i * 6 + 1] -= d; gPos[i * 6 + 4] -= d; if (gPos[i * 6 + 1] < 0) goutte(i, false); }
    geoPluie.attributes.position.needsUpdate = true;
  }
  const pleut = meteo.etat === 'pluie' && n > 0.6;
  if (pleut !== meteo.parapluies) basculerParapluies(pleut);
  tempsJeu += dt;
  majVent(dt); majFeuilles(dt); majParapluies(dt); majArbres(dt);
  majFaim(dt);
});

// ---------- Faim et soif : les vendeurs servent les voyageurs, ce qui rapporte des pièces ----------
function majFaim(dt) {
  if (anneauEtal) { anneauEtal.visible = vendeurChoisi === 'samoussa'; if (anneauEtal.visible) anneauEtal.scale.setScalar(1 + Math.sin(tempsJeu * 8) * 0.07); }
  if (anneauEau) { anneauEau.visible = vendeurChoisi === 'eau'; if (anneauEau.visible) anneauEau.scale.setScalar(1 + Math.sin(tempsJeu * 8) * 0.07); }
  for (const v of voyageurs) if (v.faim && v.signeFaim) { v.signeFaim.position.y = 2.1 + Math.sin(tempsJeu * 5 + v.c) * 0.07; const k = 1 + (vendeurChoisi === v.besoin ? Math.sin(tempsJeu * 9) * 0.12 : 0); v.signeFaim.scale.set(0.95 * k, 0.95 * k, 1); }
  // voyageurs assis : pastille verte quand leur car est à quai et qu'il reste une place
  for (const p of banc) if (p) {
    const ok = !!p.assis && peutEmbarquer(p.ville);
    if (ok && !p.signe) { p.signe = bulleMonte(); p.obj.add(p.signe); }
    else if (!ok && p.signe) { p.obj.remove(p.signe); p.signe = null; }
    if (p.signe) { p.signe.position.y = 1.5 + Math.sin(tempsJeu * 6 + p.obj.position.x) * 0.06; }
  }
  if (fini) return;
  faim.reste -= dt;
  if (faim.reste > 0) return;
  const chaud = meteo.etat === 'soleil' && meteo.niveau < 0.25 && nuit.niveau < 0.3; // fort soleil : on a très soif
  faim.reste = (9 + Math.random() * 7) * (chaud ? 0.55 : 1);
  if (voyageurs.filter(x => x.faim).length >= (niveau < 2 ? 1 : niveau < 6 ? 2 : 3) + (chaud ? 1 : 0)) return;
  const dispo = voyageurs.filter(x => !x.obstacle && !x.parti && !x.monte && !x.expulse && !x.faim && !x.occupe && cellules[x.r * COLS + x.c] === x);
  if (!dispo.length) return;
  const v = dispo[Math.floor(Math.random() * dispo.length)];
  const pSoif = chaud ? 0.88 : meteo.etat === 'soleil' ? 0.7 : meteo.etat === 'pluie' ? 0.25 : 0.5; // il fait chaud : on a plus soif
  const type = Math.random() < pSoif ? 'eau' : 'samoussa';
  v.faim = true; v.besoin = type; v.signeFaim = bulleBesoin(type); v.obj.add(v.signeFaim); v.signeFaim.userData.voyageur = v;
  son.clic(); voix.dire(type === 'eau' ? ['soif-h', 'soif-f'] : ['faim-h', 'faim-f'], 1); // il appelle à voix haute
  if (chaud && !faim.explique.chaud) { faim.explique.chaud = true; ui.bulle('Il fait très chaud : les voyageurs ont soif', '#ffb347'); }
  if (!faim.explique[type]) { faim.explique[type] = true; ui.bulle(type === 'eau' ? 'Un voyageur a soif ! Touche le vendeur de boissons, puis lui' : 'Un voyageur a faim ! Touche le vendeur de samoussas, puis lui', '#ffc928'); }
}
function toucherVendeur(type) {
  son.clic();
  const e = type === 'eau' ? etalEau : etal, u = e && e.userData.vendeur3d; if (u) { anime(0.3, t => { u.position.y = Math.sin(t * Math.PI) * 0.15; }, ease.lin); }
  if (!voyageurs.some(x => x.faim && x.besoin === type)) { vendeurChoisi = null; ui.bulle(type === 'eau' ? 'Personne n’a soif pour l’instant' : 'Personne n’a faim pour l’instant', '#ffc928'); return; }
  vendeurChoisi = vendeurChoisi === type ? null : type;
  if (vendeurChoisi) ui.bulle(type === 'eau' ? 'Touche le voyageur qui a soif' : 'Touche le voyageur affamé', '#ffc928');
}
async function nourrir(p) {
  const sid = session, type = vendeurChoisi;
  if (type !== p.besoin) {
    vendeurChoisi = null; son.erreur();
    ui.bulle(p.besoin === 'eau' ? 'Mon gozié lé sèk ! (J’ai soif)' : 'Mon vant i kri ! (J’ai faim)', '#ffc928');
    const x0 = p.obj.position.x; anime(0.35, t => { p.obj.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
    return;
  }
  vendeurChoisi = null; p.faim = false; p.besoin = null;
  const eau = type === 'eau', source = eau ? etalEau : etal;
  const objet = eau
    ? new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.9, roughness: 0.2 }))
    : new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 3), new THREE.MeshStandardMaterial({ color: 0xd9962b, roughness: 0.6 }));
  const a = new THREE.Vector3(); source.getWorldPosition(a); a.y = 1.1; a.z += 0.4;
  const b = p.obj.position.clone().setY(0.95);
  objet.position.copy(a); scene.add(objet); son.pop();
  await anime(0.55, t => { objet.position.lerpVectors(a, b, t); objet.position.y += Math.sin(t * Math.PI) * 1.7; objet.rotation.y += 0.35; if (eau) objet.rotation.z += 0.3; }, ease.lin);
  scene.remove(objet);
  if (sid !== session) return;
  if (p.signeFaim) { p.obj.remove(p.signeFaim); p.signeFaim = null; }
  son.croc(); setTimeout(() => { if (sid === session) son.succes(); }, 220);
  monde.particules.jet(p.obj.position.clone().setY(1.2), eau ? 0x8fd8ff : 0xffc928, { n: 14, vitesse: 2.4, vie: 0.6, eclat: 2 });
  ui.bulle(eau ? 'Glou glou, merci !' : 'Miam, merci !', '#7dff9a'); voix.dire(['merci-h', 'merci-f'], 1);
  anime(0.4, t => { const k = Math.sin(t * Math.PI); p.obj.scale.set(1 + k * 0.14, 1 - k * 0.1, 1 + k * 0.14); }, ease.lin);
  gagner((eau ? 5 : 6) + 2 * gare.pourboire, p.obj.position);
  progres(type);
}

// ---------- Chemin dans la foule (parcours en largeur) ----------
function chemin(depart) {
  const prev = new Map(), file = [[depart.c, depart.r]], cle = (c, r) => c + ',' + r;
  prev.set(cle(depart.c, depart.r), null);
  while (file.length) {
    const [c, r] = file.shift();
    if (r === 0) { // sortie vers le quai
      const pts = []; let k = cle(c, r);
      while (k) { const [cc, rr] = k.split(',').map(Number); pts.unshift(versMonde(cc, rr)); k = prev.get(k); }
      pts.push(versMonde(c, -1));
      return pts;
    }
    for (const [dc, dr] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS || prev.has(cle(nc, nr))) continue;
      if (cellules[nr * COLS + nc]) continue;
      prev.set(cle(nc, nr), cle(c, r)); file.push([nc, nr]);
    }
  }
  return null;
}

// ---------- Toucher un voyageur ----------
monde.renderer.domElement.addEventListener('pointerdown', async e => {
  if (fini) return;
  const cibles = voyageurs.filter(v => !v.obstacle && !v.parti && !v.monte && !v.expulse).map(v => v.obj);
  banc.forEach(q => { if (q && q.assis) cibles.push(q.obj); });
  if (etal) cibles.push(etal); if (etalEau) cibles.push(etalEau);
  const kar = karActuel && karActuel.pret && !karActuel.parti ? karActuel.obj : null, voit = voitureQuai && voitureQuai.gare ? voitureQuai.obj : null;
  if (kar) cibles.push(kar); if (voit) cibles.push(voit);
  const hit = monde.toucher(e, cibles);
  if (!hit) return;
  const dans = (o, racine) => { while (o && o !== racine) o = o.parent; return !!o; };
  if (kar && dans(hit.object, kar)) { departCar(karActuel); return; }
  if (voit && dans(hit.object, voit)) { son.erreur(); ui.bulle('Une voiture bloque le quai : appelle l’agent', '#ff8c1a'); return; }
  if (hit.object.userData.vendeur) { toucherVendeur(hit.object.userData.vendeur); return; }
  const p = hit.object.userData.voyageur;
  if (!p) return;
  if (p.occupe) { son.erreur(); ui.bulle(p.malaise ? 'Il faut appeler l’ambulance !' : 'Il est occupé pour l’instant', '#ffc928'); return; }
  if (p.assis) { // voyageur assis sur un banc : on le touche pour qu'il rejoigne la file du car
    if (!peutEmbarquer(p.ville)) {
      son.erreur(); ui.bulle(karActuel && karActuel.pret ? (karActuel.ville === p.ville ? 'Le car est plein' : 'Ce n’est pas mon car') : 'Mon car n’est pas encore là', '#ffc928');
      const x0 = p.obj.position.x; anime(0.35, t => { p.obj.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
      return;
    }
    banc[banc.indexOf(p)] = null; p.assis = false; p.arrive = false;
    if (p.signe) { p.obj.remove(p.signe); p.signe = null; }
    p.obj.position.y = 0; karActuel.reserves++; son.clic();
    monter(p, [p.obj.position.clone()]);
    return;
  }
  if (p.parti) return;
  if (p.faim) { // un voyageur affamé ne bouge pas tant qu'on ne l'a pas nourri
    if (vendeurChoisi) { nourrir(p); return; }
    son.erreur(); ui.bulle(p.besoin === 'eau' ? 'Mon gozié lé sèk ! Va voir le vendeur de boissons' : 'Mon vant i kri ! Va voir le vendeur de samoussas', '#ffc928');
    voix.dire(p.besoin === 'eau' ? ['soif-h', 'soif-f'] : ['faim-h', 'faim-f'], 1);
    const x0 = p.obj.position.x;
    anime(0.35, t => { p.obj.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
    return;
  }
  if (vendeurChoisi) { vendeurChoisi = null; ui.bulle('Il n’a besoin de rien', '#ffc928'); return; }
  const pts = chemin(p);
  if (!pts) {
    son.erreur();
    const x0 = p.obj.position.x;
    anime(0.35, t => { p.obj.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
    return;
  }
  pts.shift(); // la case de départ
  const versKar = peutEmbarquer(p.ville);
  if (!versKar && banc.indexOf(null) < 0) { defaite(); return; }
  p.parti = true; cellules[p.r * COLS + p.c] = null;
  E('trouve', p.obj, { couleur: VILLES[p.ville] ? VILLES[p.ville].couleur : '#ffc928' }); // petite victoire : il est sorti de la foule
  if (versKar) {
    karActuel.reserves++;
    monter(p, pts);
  } else {
    const libre = banc.indexOf(null);
    banc[libre] = p;
    son.clic();
    await marcher(p, [...pts, placeBanc(libre)]);
    p.obj.rotation.y = 0; p.arrive = true;
    E('trouve', p.obj, { couleur: '#7dff9a' });
    await anime(0.22, t => { p.obj.position.y = HAUTEUR_ASSIS * t; }, ease.douce); // il s'assoit
    p.obj.position.y = HAUTEUR_ASSIS; p.assis = true; if (p.obj.userData.disque) p.obj.userData.disque.visible = false;
    bancMax = Math.max(bancMax, banc.filter(Boolean).length);
    if (banc.every(Boolean)) { ui.bulle('Bancs pleins !', '#ff8c1a'); E('presque'); }
    verifierBlocage();
  }
});

async function victoire() {
  if (fini) return; fini = true;
  son.victoire();
  monde.particules.confettis(new THREE.Vector3(0, 2.5, zBanc()), 90);
  E('victoire'); J('petales', null, { n: 50 });
  const cible = cibleNiveau(), etoiles = gainNiveau >= cible * 1.6 ? 3 : gainNiveau >= cible ? 2 : 1; // le but : faire un maximum d’argent
  const record = gainNiveau > (gare.meilleur || 0); if (record) { gare.meilleur = gainNiveau; sauver(); }
  niveau++; stock.ecrire('kar-niveau', niveau);
  const fait = niveau - 1, PL = plan(fait), mot = MOTS[(fait - 1) % MOTS.length];
  gagner(10 * etoiles + (PL.detente ? 10 : 0) + (PL.grande ? 40 : 0)); progres('niveaux'); if (etoiles === 3) progres('trois');
  celebrerPlaisir('livraison');
  nouveauJour();
  const defi = gare.jour.defis.find(d => !d.fait), restant = gare.jour.defis.filter(d => !d.fait).length;
  const P = POOL.find(x => defi && x.id === defi.id);
  await ui.ecran({ titre: 'Tout le monde est parti !', sousTitre: `Niveau ${fait} réussi · ${etapeDe(fait)}${fait % NIVEAU_FIN === 0 ? ' · tour de l’île terminé !' : ''}`, etoiles, letchis: { etoiles, mode: TRANKIL ? 'trankil' : 'probleme' },
    texte: `${mot[2]} Mot péi : « ${mot[0]} » veut dire « ${mot[1]} ». ${innerHeight < 500 ? '' : 'Les cars jaunes roulent vers toute l’île. '}Tu as gagné ${gainNiveau} pièces dans ce niveau (objectif ${cible}) : ${gare.pieces} pièces en tout.${record ? ' Nouveau record !' : ''}`,
    info: innerHeight < 500 ? '' : P ? `🎯 Objectif du jour : ${P.texte(defi.cible)} (${defi.val} sur ${defi.cible}). Encore ${restant} à réussir pour ouvrir le coffre du jour.` : `🌋 Les trois objectifs du jour sont réussis, bravo ! Série : ${gare.serie} jour${gare.serie > 1 ? 's' : ''}.`,
    boutons: [{ id: 'ok', texte: 'Niveau suivant' }] });
  lancerNiveau();
}
async function defaite() {
  if (fini) return; fini = true;
  son.erreur(); E('defaite', null, { grave: true });
  await ui.ecran({ titre: 'Le quai est plein', texte: TRANKIL ? 'Pas de souci : on recommence ce niveau tranquillement. Astuce : fais d’abord sortir les voyageurs du car qui est à quai.' : 'Plus personne ne peut monter ni attendre : la partie est terminée. La prochaine fois, fais d’abord sortir les voyageurs du car qui est à quai.', boutons: [{ id: 'ok', texte: 'Réessayer' }] });
  lancerNiveau();
}

// =====================================================================================================
// Gare de nuit : flamboyants KwFX, billetterie, contrôleurs, ambulance, voleur et police, argent par niveau
// =====================================================================================================
let flore = null, plantesKw = [];
const tempo = new Set(); // objets temporaires de la scène (ambulance, contrôleurs, voleur…) : retirés à chaque niveau
const ajt = o => { scene.add(o); tempo.add(o); return o; };
const ret = o => { scene.remove(o); tempo.delete(o); };
const cibleNiveau = () => 30 + Math.min(((niveau - 1) % NIVEAU_FIN) + 1, 40) * 10; // l'objectif s'arrête de monter au niveau 40
function majGain() { ui.maj('gain', `${gainNiveau}/${cibleNiveau()}`); }
function perdre(m, pos) {
  const r = Math.min(m, gare.pieces); gare.pieces -= r; gainNiveau = Math.max(0, gainNiveau - m);
  ui.maj('pieces', gare.pieces); sauver(); majGain(); majPop(); if (pos && r) flotte(`-${r} 🪙`, pos);
}
function pastille(pos, texte, fond, dy = 1.9) {
  const e = etiquette(texte, { fond, couleur: '#fff', largeur: 1.5, police: 54 });
  e.position.copy(pos).setY(dy); e.rotation.x = -0.75; ajt(e);
  anime(1.0, t => { e.position.y = dy + t * 0.5; }, ease.lin).then(() => ret(e));
}
function marque(obj, texte, fond, y, largeur = 1.6) {
  const e = etiquette(texte, { fond, couleur: '#fff', largeur, police: 52 }); e.position.set(0, y, 0); e.rotation.x = -0.75; obj.add(e); return e;
}

// ---------- Flamboyants et cocotiers de KwFX ----------
function planteKw(id, x, z, ech, rot, graine) {
  const M = window.KwFX_FLORE3D; if (!M) return null;
  try {
    if (!flore) flore = M.creer(null, { THREE, scene, qualite });
    const p = flore.creer(id, { graine, fleurs: id === 'flamboyant', fruits: false, position: [x, 0, z], rotation: rot, echelle: ech });
    decor.add(p.objet); plantesKw.push(p); return p.objet;
  } catch (e) { return null; }
}
function flamboyantKw(x, z, e, rot, graine) {
  const o = planteKw('flamboyant', x, z, e * 0.42, rot, graine);
  if (o) { o.userData.hf = 3.4 * e; o.userData.sx = e; return o; }
  const f = flamboyantFleuri(e); f.position.set(x, 0, z); f.rotation.y = rot; decor.add(f); balancants.push(f); return f;
}
function cocotierKw(x, z) {
  if (planteKw('cocotier', x, z, 0.42, x * 0.7, Math.round(x + 20))) return;
  const c = cocotier(6, 0.7); c.position.set(x, 0, z); decor.add(c); balancants.push(c);
}
monde.chaque(dt => { if (flore && dt > 0) { flore.vent(0.12 + meteo.niveau * 0.7 + vent.v * 2); flore.maj(Math.min(dt, 0.05)); } });

// ---------- Lampadaires, billetterie, phares ----------
let lampes = [];
function lampadaire(x, z, avecLumiere) {
  const g = new THREE.Group(), sens = z < zBus() ? 1 : -1, metal = Std({ color: 0x2c3138, metalness: 0.6, roughness: 0.5 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 8), metal); pot.position.y = 1.8; g.add(pot);
  g.add(boite(0.1, 0.08, 0.95, metal, 0, 3.62, sens * 0.42));
  g.add(boite(0.3, 0.05, 0.44, metal, 0, 3.68, sens * 0.88));
  const mat = Std({ color: 0xfff2c0, emissive: 0xffc860, emissiveIntensity: 0.1, roughness: 0.4 });
  const bulbe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat); bulbe.scale.set(1, 0.7, 1.4); bulbe.position.set(0, 3.55, sens * 0.88); g.add(bulbe);
  g.position.set(x, 0, z); decor.add(ombrer(g, true, false));
  const halo = new THREE.Mesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.set(x, 0.04, z + sens * 0.88); decor.add(halo);
  let lumiere = null;
  if (avecLumiere) { lumiere = new THREE.PointLight(0xffd9a0, 0, 13, 1.4); lumiere.position.set(x, 3.4, z + sens * 0.88); decor.add(lumiere); }
  return { mat, min: 0.1, k: 2.6, halo, lumiere };
}
/** Billetterie : kiosque bleu avec guichet, vendeur et enseigne qui s'allume la nuit */
function billetterie() {
  const g = new THREE.Group();
  const bleu = Std({ color: 0x1e5fa8, roughness: 0.6 }), blanc = Std({ color: 0xf4f1e8, roughness: 0.7 }), bois = Std({ color: 0x8a5a30, roughness: 0.8 });
  g.add(boite(0.12, 1.4, 1.05, bleu, -0.93, 0.7, 0)); g.add(boite(0.12, 1.4, 1.05, bleu, 0.93, 0.7, 0));
  g.add(boite(1.9, 1.4, 0.1, bleu, 0, 0.7, -0.48)); g.add(boite(1.9, 0.82, 0.1, bleu, 0, 0.41, 0.48));
  g.add(boite(2.15, 0.12, 1.3, blanc, 0, 1.47, 0.02));
  g.add(boite(1.5, 0.07, 0.4, bois, 0, 0.84, 0.66));
  const vend = personnage(0x1e5fa8, false); vend.position.set(0, 0, -0.05); g.add(vend);
  const enseigne = toile(256, 80, (c, w, h) => { c.fillStyle = '#ffc400'; c.fillRect(0, 0, w, h); c.strokeStyle = '#10204a'; c.lineWidth = 8; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#10204a'; c.font = '900 44px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🎫 BILLETS', w / 2, h / 2 + 3); });
  const mat = Std({ map: enseigne, emissive: 0xffffff, emissiveMap: enseigne, emissiveIntensity: 0.05 });
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.53), mat); pan.position.set(0, 1.86, 0.5); g.add(pan);
  g.add(boite(0.05, 0.4, 0.05, bleu, -0.7, 1.7, 0.5)); g.add(boite(0.05, 0.4, 0.05, bleu, 0.7, 1.7, 0.5));
  lampes.push({ mat, min: 0.05, k: 0.95 });
  return ombrer(g);
}
function placerNuit() {
  lampes = [];
  const z0 = zBus() - 1.95, z1 = zBanc() + 0.2;
  [[-9.5, z0, 1], [9.5, z0, 1], [-15, z0, 0], [15, z0, 0], [-7, z1, 1], [7, z1, 1]].forEach(([x, z, l]) => lampes.push(lampadaire(x, z, !!l)));
  const b = billetterie(); b.position.set(5.4, 0, zBus() + 2.9); b.scale.setScalar(0.88); decor.add(b);
}
const bussPhares = [];
function ajouterPhares(obj) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const z of [-0.38, 0.38]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5.2, 18, 1, true), mat);
    c.rotation.z = Math.PI / 2; c.position.set(2.4 + 2.6, 0.62, z); c.renderOrder = 3; obj.add(c);
  }
  obj.userData.faisceaux = mat; bussPhares.push(obj);
}

// ---------- La nuit tombe de temps en temps ----------
const nuit = { niveau: 0, cible: 0, reste: 70 + Math.random() * 35 };
const SOLEIL_JOUR = monde.soleil.color.clone(), SOLEIL_NUIT = new THREE.Color(0x6f86d8), BROUILLARD_NUIT = new THREE.Color(0x0a1230);
monde.chaque(dt => {
  if (!(dt > 0)) return; dt = Math.min(dt, 0.1);
  if (!fini && !ui.voile.classList.contains('ouvert') && popActif !== 'boutique') {
    nuit.reste -= dt;
    if (nuit.reste <= 0) {
      nuit.cible = nuit.cible ? 0 : 1; nuit.reste = nuit.cible ? 40 + Math.random() * 25 : 85 + Math.random() * 40;
      ui.bulle(nuit.cible ? 'La nuit tombe : les lampadaires s’allument et le car allume ses phares' : 'Le jour se lève', nuit.cible ? '#9fb4ff' : '#ffc928');
    }
  }
  nuit.niveau += (nuit.cible - nuit.niveau) * Math.min(1, dt * 0.45);
  const n = nuit.niveau;
  monde.soleil.intensity *= 1 - 0.9 * n; monde.soleil.color.copy(SOLEIL_JOUR).lerp(SOLEIL_NUIT, n);
  monde.contour.intensity *= 1 - 0.6 * n;
  scene.environmentIntensity *= 1 - 0.78 * n;
  if (scene.fog) { scene.fog.color.lerp(BROUILLARD_NUIT, n * 0.92); }
  if (monde.ciel) { const u = monde.ciel.material.uniforms; u.rayleigh.value *= 1 - 0.95 * n; u.mieCoefficient.value *= 1 - 0.9 * n; }
  sol.material.color.multiplyScalar(1 - 0.35 * n);
  for (const l of lampes) {
    l.mat.emissiveIntensity = l.min + l.k * n;
    if (l.halo) l.halo.material.opacity = 0.3 * n;
    if (l.lumiere) l.lumiere.intensity = 28 * n;
  }
  for (let i = bussPhares.length - 1; i >= 0; i--) { const o = bussPhares[i]; if (!o.parent) { bussPhares.splice(i, 1); continue; } o.userData.faisceaux.opacity = 0.2 * n; }
});

// ---------- Contrôleurs : ils vérifient les tickets du quai, les fraudeurs vont à la billetterie ----------
const ctl = { occupe: false, prochain: 0, service: 0, agents: [] };
function creerControleur() {
  const g = creerAgent();
  g.traverse(m => { if (m.material && m.material.emissive && m.material.emissive.getHex() === 0x3a4200) { m.material = m.material.clone(); m.material.color.set(0x2f8fe0); m.material.emissive.set(0x0a2a4a); } });
  return g;
}
async function acheterTicket(p, sid) {
  p.occupe = true;
  const o = p.obj, depart = o.position.clone();
  const pan = marque(o, 'Sans ticket', '#e8402a', 1.55, 1.5);
  const guichet = new THREE.Vector3(5.4 + (Math.random() - 0.5) * 0.6, 0, zBus() + 2.9 + 1.15);
  o.userData.hop = true;
  await marcher(p, [guichet]);
  if (sid !== session) return;
  o.rotation.y = Math.PI; await attendre(0.5);
  if (sid !== session) return;
  son.succes(); gagner(8, o.position); progres('tickets'); o.remove(pan);
  p.ticket = true; if (o.userData.ticket) o.userData.ticket.visible = true;
  pastille(o.position, '🎫 Billet acheté', '#2fae55');
  await attendre(0.35);
  await marcher(p, [depart]);
  if (sid !== session) return;
  o.position.y = depart.y; p.occupe = false;
}
async function appelerControle() {
  if (ctl.occupe || Date.now() < ctl.prochain || fini) return;
  ctl.occupe = true; ctl.prochain = Date.now() + 24000; majAutresBoutons(); son.clic();
  const sid = session, zc = zBus() + 1.35;
  if (!ctl.agents.length) {
    ctl.agents = [-1, 1].map(s => { const o = creerControleur(); o.position.set(s * 12, 0, zc); ajt(o); marque(o, 'Contrôle', '#2f8fe0', 1.75, 1.3); return { obj: o, s }; });
    ui.bulle('Les contrôleurs arrivent sur le quai', '#7ec8ff');
    await Promise.all(ctl.agents.map(a => marcher(a, [new THREE.Vector3(a.s * 4.6, 0, zc)])));
    if (sid !== session) return;
    ctl.agents.forEach(a => { a.obj.rotation.y = 0; });
  }
  const liste = [...voyageurs.filter(x => !x.obstacle && !x.parti && !x.monte && !x.expulse && cellules[x.r * COLS + x.c] === x), ...banc.filter(p => p && p.assis)];
  let fraude = 0;
  for (let i = 0; i < liste.length; i++) {
    const p = liste[i]; if (p.monte || p.expulse || p.occupe) continue;
    if (p.ticket) pastille(p.obj.position, '✔', '#2fae55', 1.8);
    else { pastille(p.obj.position, '✖ Sans ticket', '#e8402a', 1.8); fraude++; acheterTicket(p, sid); }
    if (i % 3 === 2) { son.clic(); await attendre(0.16); if (sid !== session) return; }
  }
  ui.bulle(fraude ? `${fraude} voyageur${fraude > 1 ? 's' : ''} sans ticket : direction la billetterie !` : 'Tous les tickets sont en règle', fraude ? '#ffb347' : '#7dff9a');
  ctl.service = Date.now() + 24000; ctl.occupe = false; majAutresBoutons();
  await attendre(24.3);
  if (sid !== session || Date.now() < ctl.service - 100 || !ctl.agents.length) return;
  const ags = ctl.agents; ctl.agents = [];
  await Promise.all(ags.map(a => marcher(a, [new THREE.Vector3(a.s * 13, 0, zc)])));
  ags.forEach(a => ret(a.obj));
}
/** quand un car arrive, quelques voyageurs descendent : les contrôleurs, s'ils sont là, vérifient leur ticket et donnent des amendes */
async function descendre(k, sid) {
  const n = 1 + Math.floor(Math.random() * 3), couleurs = [0xc0392b, 0x2980b9, 0x8e44ad, 0x16a085, 0xd35400, 0xe0a82e];
  for (let i = 0; i < n; i++) {
    if (sid !== session || karActuel !== k) return;
    descendre1(i, sid, couleurs[Math.floor(Math.random() * couleurs.length)]);
    await attendre(0.8);
  }
}
async function descendre1(i, sid, couleur) {
  const o = personnage(couleur, Math.random() < 0.3), d = { obj: o }, fraude = Math.random() < 0.45;
  const valise = boite(0.22, 0.3, 0.12, Std({ color: 0x5a3a22 }), 0.28, 0.2, 0.05); o.add(valise);
  if (i === 0 && son.valise) son.valise(); // une valise à roulettes sur le quai
  o.position.set(1.6, 0, zBus() + 0.6); o.scale.setScalar(0.01); ajt(o);
  anime(0.25, t => o.scale.setScalar(Math.max(0.01, t)), ease.douce);
  await marcher(d, [new THREE.Vector3(1.8, 0, zBus() + 1.4), new THREE.Vector3(3.2 + i * 0.45, 0, zBus() + 1.4)]);
  if (sid !== session) return;
  if (ctl.agents.length && Date.now() < ctl.service + 3000) {
    await attendre(0.3);
    if (fraude) { son.erreur(); pastille(o.position, '✖ Amende !', '#e8402a'); gagner(12, o.position); ui.bulle('Un voyageur descendu sans ticket reçoit une amende', '#ffb347'); }
    else pastille(o.position, '✔', '#2fae55');
    await attendre(0.5);
  } else if (fraude && !faim.explique.fraude) { faim.explique.fraude = true; ui.bulle('Un voyageur est descendu sans ticket : appelle les contrôleurs', '#ffb347'); }
  await marcher(d, [new THREE.Vector3(13, 0, zBus() + 1.4)]);
  ret(o);
}

// ---------- Malaise et ambulance ----------
const mal = { reste: 30, actif: null, occupe: false, prochain: 0 };
function ambulance3D() {
  const g = new THREE.Group(), blanc = Std({ color: 0xf6f6f2, roughness: 0.45 }), rouge = Std({ color: 0xd32f2f, roughness: 0.5 }), noir = Std({ color: 0x1b1b1b, roughness: 0.7 });
  g.add(boite(3.0, 1.45, 1.05, blanc, -0.35, 0.95, 0)); g.add(boite(1.1, 0.95, 1.03, blanc, 1.7, 0.72, 0));
  g.add(boite(0.05, 0.4, 0.95, Std({ color: 0x0b1620, roughness: 0.1, metalness: 0.4 }), 2.27, 0.95, 0));
  g.add(boite(3.0, 0.16, 1.07, rouge, -0.35, 0.62, 0));
  for (const s of [-1, 1]) { g.add(boite(0.55, 0.14, 0.02, rouge, -0.4, 1.2, s * 0.53)); g.add(boite(0.14, 0.55, 0.02, rouge, -0.4, 1.2, s * 0.53)); }
  const m1 = Std({ color: 0x2a6bff, emissive: 0x2a6bff, emissiveIntensity: 1.4 }), m2 = Std({ color: 0xff3030, emissive: 0xff3030, emissiveIntensity: 1.4 });
  g.add(boite(0.3, 0.14, 0.4, m1, -0.3, 1.75, -0.28)); g.add(boite(0.3, 0.14, 0.4, m2, -0.3, 1.75, 0.28));
  g.userData.sirene = [m1, m2];
  for (const z of [-0.35, 0.35]) { const ph = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), Std({ color: 0xfff3b0, emissive: 0xffe28a, emissiveIntensity: 1 })); ph.position.set(2.27, 0.6, z); g.add(ph); }
  g.userData.roues = [];
  for (const x of [-1.2, 1.5]) for (const z of [-0.5, 0.5]) {
    const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14); geo.rotateX(Math.PI / 2);
    const r = new THREE.Mesh(geo, noir); r.position.set(x, 0.3, z); r.userData.rayon = 0.3; g.add(r); g.userData.roues.push(r);
  }
  g.scale.setScalar(1.05);
  return ombrer(g, true, false);
}
function declencherMalaise() {
  const l = [...voyageurs.filter(x => !x.obstacle && !x.parti && !x.monte && !x.expulse && !x.occupe && !x.faim && cellules[x.r * COLS + x.c] === x), ...banc.filter(p => p && p.assis && !p.occupe)];
  if (!l.length) return;
  const p = l[Math.floor(Math.random() * l.length)];
  p.occupe = true; p.malaise = { reste: 26, sec: 26, sign: null }; mal.actif = p;
  anime(0.4, t => { p.obj.rotation.z = 1.45 * t; p.obj.position.y = 0.05 + 0.17 * t; }, ease.douce);
  son.erreur(); ui.bulle('Un voyageur fait un malaise ! Appelle l’ambulance 🚑', '#ff5a3c');
  { const sid = session; voix.dire('malaise-v', 3); setTimeout(() => { if (sid === session && mal.actif === p) voix.dire('agent-malaise', 3); }, 2600); } // l’agent réagit
  majAutresBoutons();
}
function signeMalaise(p) {
  const m = p.malaise; if (m.sign) ret(m.sign);
  const e = etiquette(`🚑 ${m.sec}`, { fond: '#e8402a', couleur: '#fff', largeur: 1.5, police: 58 });
  e.position.copy(p.obj.position).add(new THREE.Vector3(-0.4, 1.35, 0)); e.rotation.x = -0.75; ajt(e); m.sign = e;
}
function perdreMalade(p) {
  const m = p.malaise; if (m && m.sign) ret(m.sign);
  p.malaise = null; mal.actif = null;
  son.erreur(); ui.bulle('Le voyageur est emmené à l’hôpital…', '#ff5a3c'); perdre(10, p.obj.position);
  p.expulse = true;
  const bi = banc.indexOf(p); if (bi >= 0) banc[bi] = null; else if (cellules[p.r * COLS + p.c] === p) cellules[p.r * COLS + p.c] = null;
  anime(0.5, t => p.obj.scale.setScalar(Math.max(0.01, 1 - t))).then(() => scene.remove(p.obj));
  if (karActuel) verifierDepart(karActuel); verifierBlocage(); majAutresBoutons();
}
async function appelerAmbulance() {
  if (mal.occupe || fini || Date.now() < mal.prochain) return;
  const p = mal.actif;
  if (!p) { ui.bulle('Personne n’a de malaise pour l’instant', '#ffc928'); return; }
  mal.occupe = true; mal.prochain = Date.now() + 12000; majAutresBoutons();
  const sid = session, amb = ambulance3D(), px = p.obj.position.x;
  const xs = Math.abs(px) < 3.4 ? (px < 0 ? -3.6 : 3.6) : Math.max(-9, Math.min(9, px));
  amb.position.set(-30, 0, zBus() - 1.15); ajt(amb); son.moteur(); son.klaxon(); voix.dire('agent-secours', 2);
  await anime(1.5, t => { rouler(amb, -30 + (xs + 30) * t); }, ease.sortie);
  if (sid !== session) return;
  const medecins = [0, 1].map(i => {
    const o = personnage(0xf4f4f4, false); o.add(boite(0.16, 0.16, 0.02, Std({ color: 0xd32f2f }), 0, 0.5, -0.19));
    o.position.set(xs + (i ? 0.5 : -0.3), 0, zBus() - 0.55); ajt(o); return { obj: o };
  });
  if (mal.actif === p && p.malaise) {
    p.malaise.soin = true;
    const c = p.obj.position;
    await Promise.all(medecins.map((m, i) => marcher(m, [new THREE.Vector3(c.x + (i ? 0.6 : -1.0), 0, c.z + 0.1)])));
    if (sid !== session) return;
    son.pop(); monde.particules.jet(c.clone().setY(0.6), 0x7dff9a, { n: 14, vitesse: 2, vie: 0.7, eclat: 2 });
    await attendre(0.8);
    if (sid !== session) return;
    const yBase = banc.includes(p) ? HAUTEUR_ASSIS : 0;
    await anime(0.4, t => { p.obj.rotation.z = 1.45 * (1 - t); p.obj.position.y = 0.22 + (yBase - 0.22) * t; }, ease.douce);
    if (p.malaise.sign) ret(p.malaise.sign);
    p.malaise = null; p.occupe = false; mal.actif = null; mal.reste = 30 + Math.random() * 25;
    son.succes(); gagner(20, p.obj.position); progres('sauves'); ui.bulle('Voyageur sauvé ! +20 🪙', '#7dff9a');
    voix.dire('malaise-merci', 3); setTimeout(() => { if (sid === session) voix.dire('agent-sauve', 2); }, 2400);
  }
  await Promise.all(medecins.map(m => marcher(m, [new THREE.Vector3(xs + 0.3, 0, zBus() - 0.7)])));
  medecins.forEach(m => ret(m.obj));
  son.moteur(); await anime(1.3, t => { rouler(amb, xs + t * 36); }, ease.entree);
  ret(amb); mal.occupe = false; majAutresBoutons();
}

// ---------- Voiture avec musique, voleur au bandana et police ----------
const vol = { thief: null, police: null, prochain: 0 };
function voleur3D() {
  const g = personnage(0x25252b, false);
  g.add(boite(0.3, 0.1, 0.2, Std({ color: 0xc0392b, roughness: 0.7 }), 0, 0.82, 0.04)); // bandana sur le visage
  g.add(boite(0.34, 0.07, 0.34, Std({ color: 0x15151a }), 0, 1.0, 0));                  // bonnet noir
  g.scale.setScalar(1.08);
  return g;
}
function creerPolicier() {
  const g = personnage(0x1d3f9f, false);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.1, 16), Std({ color: 0x10204a })); cap.position.y = 1.0; g.add(cap);
  g.add(boite(0.2, 0.03, 0.12, Std({ color: 0x10204a }), 0, 0.97, 0.17));
  g.add(boite(0.1, 0.06, 0.1, Std({ color: 0x2a6bff, emissive: 0x2a6bff, emissiveIntensity: 1.6 }), 0, 1.08, 0));
  g.add(boite(0.06, 0.06, 0.02, Std({ color: 0xffc928 }), 0.12, 0.62, 0.17));
  g.scale.setScalar(1.12);
  return g;
}
function demarrerMusique(v, sid) {
  const melodie = [0, 2, 4, 2, 0, 3, 5, 3, 1, 3, 5, 6]; let i = 0;
  v.musique = setInterval(() => {
    if (sid !== session || voitureQuai !== v || !v.gare || fini) { clearInterval(v.musique); return; }
    son.combo(melodie[i++ % melodie.length]);
    if (i % 4 === 0) pastille(v.obj.position, '♪', '#7b3fd0', 1.9);
  }, 320);
  if (niveau >= 2 && !TRANKIL && Math.random() < 0.45) lancerVoleur(v, sid);
}
async function lancerVoleur(v, sid) {
  await attendre(1.8 + Math.random());
  if (sid !== session || voitureQuai !== v || fini || vol.thief) return;
  const cibles = [...banc.filter(p => p && p.assis && !p.occupe), ...voyageurs.filter(x => !x.obstacle && !x.parti && !x.monte && !x.expulse && !x.occupe && x.r <= 1 && cellules[x.r * COLS + x.c] === x)];
  if (!cibles.length) return;
  const victime = cibles[Math.floor(Math.random() * cibles.length)];
  const o = ajt(voleur3D()); o.position.set(v.obj.position.x + 0.2, 0, zBus() + 0.95);
  const t = vol.thief = { obj: o, fuite: false, vit: 2.6 };
  ui.bulle('Un homme masqué sort de la voiture…', '#ff8c1a');
  victime.occupe = true;
  const cible = victime.obj.position.clone(); cible.z -= 0.65;
  await marcher(t, [cible]);
  if (sid !== session || vol.thief !== t) return;
  son.erreur(); ui.bulle('Au voleur ! Appelle la police 👮', '#ff5a3c'); voix.dire('agent-voleur', 3);
  pastille(victime.obj.position, 'Au voleur !', '#e8402a', 1.7);
  victime.occupe = false; t.fuite = true; majAutresBoutons();
}
async function finCapture(t, p, sid) {
  t.fuite = false; son.victoire(); ui.bulle('Voleur attrapé ! +25 🪙', '#7dff9a'); voix.dire('agent-voleur-pris', 2);
  gagner(25, t.obj.position); progres('voleurs');
  monde.particules.jet(t.obj.position.clone().setY(1), 0xffc928, { n: 18, vitesse: 3, vie: 0.8, eclat: 2 });
  await attendre(0.9);
  if (sid !== session) return;
  await Promise.all([marcher(t, [new THREE.Vector3(14, 0, zBus() + 1.0)]), marcher(p, [new THREE.Vector3(14.8, 0, zBus() + 1.0)])]);
  ret(t.obj); ret(p.obj); if (vol.thief === t) vol.thief = null; vol.police = null; majAutresBoutons();
}
function majVoleur(dt) {
  const t = vol.thief; if (!t || !t.fuite) return;
  const o = t.obj, p = vol.police;
  o.position.x -= t.vit * dt; o.position.z += (zBus() + 1.0 - o.position.z) * Math.min(1, dt * 2);
  o.position.y = Math.abs(Math.sin(tempsJeu * 10)) * 0.12; o.rotation.y = -Math.PI / 2;
  if (p) {
    const po = p.obj, d = o.position.clone().sub(po.position); d.y = 0; const L = d.length();
    po.rotation.y = Math.atan2(d.x, d.z); po.position.addScaledVector(d.normalize(), Math.min(L, 8.5 * dt)); po.position.y = Math.abs(Math.sin(tempsJeu * 12)) * 0.1;
    if (L < 0.8) { finCapture(t, p, session); return; }
  }
  if (o.position.x < -13.5) {
    t.fuite = false; ret(o); vol.thief = null;
    perdre(10); ui.bulle('Le voleur s’est enfui avec 10 pièces…', '#ff5a3c'); son.erreur();
    if (p) { vol.police = null; marcher(p, [new THREE.Vector3(14, 0, zBus() + 1.0)]).then(() => ret(p.obj)); }
    majAutresBoutons();
  }
}
function appelerPolice() {
  if (fini || vol.police) return;
  const t = vol.thief;
  if (!t || !t.fuite) { ui.bulle('Aucun voleur à poursuivre', '#ffc928'); return; }
  if (Date.now() < vol.prochain) return;
  vol.prochain = Date.now() + 14000; son.klaxon();
  const o = ajt(creerPolicier()); o.position.set(Math.min(13, t.obj.position.x + 9), 0, zBus() + 1.0);
  vol.police = { obj: o }; ui.bulle('La police arrive !', '#7ec8ff'); majAutresBoutons();
}

// ---------- Événements aléatoires, boutons d'action et remise à zéro à chaque niveau ----------
monde.chaque(dt => {
  if (!(dt > 0) || fini || ui.voile.classList.contains('ouvert') || popActif === 'boutique') return;
  dt = Math.min(dt, 0.1);
  mal.reste -= dt;
  if (mal.reste <= 0) { mal.reste = 32 + Math.random() * 28; if (niveau >= 2 && !mal.actif && !TRANKIL) declencherMalaise(); }
  const p = mal.actif;
  if (p && p.malaise) {
    const m = p.malaise;
    if (!m.soin) {
      m.reste -= dt;
      if (m.reste <= 0) { perdreMalade(p); }
      else if (Math.ceil(m.reste) !== m.sec) { m.sec = Math.ceil(m.reste); signeMalaise(p); }
    }
  }
  majVoleur(dt);
  for (const o of tempo) if (o.userData.sirene) { const on = Math.floor(tempsJeu * 5) % 2; o.userData.sirene[0].emissiveIntensity = on ? 2 : 0.2; o.userData.sirene[1].emissiveIntensity = on ? 0.2 : 2; }
});
function majAutresBoutons() {
  const r = t => Math.max(0, Math.ceil((t - Date.now()) / 1000));
  const a = r(mal.prochain), c = r(ctl.prochain), po = r(vol.prochain);
  boutonAmbu.style.display = boutonPolice.style.display = TRANKIL ? 'none' : ''; // pas de malaise ni de voleur en mode trankil
  boutonAmbu.disabled = mal.occupe || a > 0; boutonAmbu.textContent = mal.occupe ? '🚑 En route…' : a > 0 ? `🚑 ${a} s` : '🚑 Ambulance';
  boutonAmbu.classList.toggle('alerte', !!mal.actif && !mal.occupe && a === 0);
  boutonControle.disabled = ctl.occupe || c > 0; boutonControle.textContent = ctl.occupe ? '🎫 Contrôle…' : c > 0 ? `🎫 ${c} s` : '🎫 Contrôle';
  const chasse = !!vol.police, fuite = !!(vol.thief && vol.thief.fuite);
  boutonPolice.disabled = chasse || (po > 0 && !fuite); boutonPolice.textContent = chasse ? '👮 En route…' : po > 0 ? `👮 ${po} s` : '👮 Police';
  boutonPolice.classList.toggle('alerte', fuite && !chasse && po === 0);
}
function resetEvenements() {
  tempo.forEach(o => scene.remove(o)); tempo.clear();
  mal.reste = 30 + Math.random() * 20; mal.actif = null; mal.occupe = false; mal.prochain = 0;
  ctl.occupe = false; ctl.prochain = 0; ctl.service = 0; ctl.agents = [];
  vol.thief = null; vol.police = null; vol.prochain = 0;
  majAutresBoutons(); majGain();
}
setInterval(majAutresBoutons, 400);

// une erreur casse la série : le son d'erreur du jeu déclenche aussi l'effet KwFX
const erreurOrigine = son.erreur;
let dernierEffetErreur = 0;
son.erreur = function () {
  const r = erreurOrigine.apply(this, arguments); serie = 0;
  const now = performance.now(); if (now - dernierEffetErreur > 600) { dernierEffetErreur = now; E('erreur'); }
  return r;
};
// KwFX Plaisir (écho de toucher, fêtes) et KwFX Perf (résolution dynamique) : branchés comme dans Koup Kann
const PLAISIR = window.KwFX_PLAISIR, FXP = { joue: (n, o) => fx && fx.joue && fx.joue(n, o), evenement: (t, o) => fx && fx.evenement && fx.evenement(t, o) };
function celebrerPlaisir(moment) { try { if (PLAISIR) PLAISIR.celebrer(FXP, moment, innerWidth / 2, innerHeight * 0.4); } catch (e) { /* rien */ } }
try { if (PLAISIR) PLAISIR.echoToucher(FXP, { intensite: 0.3 }); } catch (e) { /* rien */ }
const PERF = (() => { try { return window.KwFX_PERF ? KwFX_PERF.installer({ THREE, renderer: monde.renderer, nom: 'kar-pei', min: 0.6, max: 1, cibleMs: 16.7 }) : null; } catch (e) { return null; } })();
ui.init({ titre: 'Kar Péi' });
ui.stat('niveau', 'Niveau', niveau);
ui.stat('kars', 'Cars', 0);
ui.stat('pieces', 'Pièces', gare.pieces);
ui.stat('gain', 'Objectif', '0');
ui.stat('meteo', 'Météo', '☀️');
if (new URLSearchParams(location.search).has('debug')) window.__kar = { oiseau: () => pailleOiseau, victoire, chemin, niveau: n => { niveau = n; stock.ecrire('kar-niveau', n); lancerNiveau(); }, plan, etapeDe, trankil: () => TRANKIL, fx: () => fx, serie: () => serie, THREE, gare, gagner, progres, majPop, acheterAmelio, jourCle, departCar, voiture: () => voitureQuai, insectes: () => insectes, fileKars: () => fileKars, monde, forcerMeteo, vent, meteo, faim, perdreParapluie, lancerRafale, etal: () => etal, nourrir, toucherVendeur, parasVolants: () => parasVolants, majFaim, voyageurs: () => voyageurs, kar: () => karActuel, banc: () => banc, appelerAgent, arriveeVoiture, volTest: () => lancerVoleur(voitureQuai, session), appelerAmbulance, appelerControle, appelerPolice, declencherMalaise, nuit, mal, ctl, vol, lancerVoleur, demarrerMusique, verifierBlocage, flore: () => flore, fileKars: () => fileKars };
son.ambiance('ville');
demarrerFx();
majPop();
lancerNiveau();
ui.chargementFini(); window.PRET = true;
{ const choix = ui.ecran({
  titre: 'Kar Péi', sousTitre: 'La gare routière est pleine de voyageurs',
  texte: 'Touche un voyageur pour le faire sortir de la foule : il monte dans son car ou s’assoit sur un banc.',
  info: innerHeight < 500 ? '' : 'Trankil : sans voleur ni retard. Animé : tous les événements.', // écran bas (paysage) : consigne seule, rien ne passe sous les boutons
  boutons: [{ id: 'trankil', texte: 'Jouer trankil 🌴' }, { id: 'anime', texte: 'Jouer animé ⚡' }],
});
  choix.then(id => { TRANKIL = id !== 'anime'; stock.ecrire('kar-trankil', TRANKIL); if (!TRANKIL) ui.bulle('Mode animé : attention au voleur et aux malaises !', '#ff8c1a'); }); }

