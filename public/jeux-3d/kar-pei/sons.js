// =====================================================================
// KAR PÉI : vrais bruitages ElevenLabs (Sound Effects v3, aucune voix)
// Remplace les sons de synthèse du jeu par des fichiers .mp3 (dossier sons/).
// Si un fichier n'est pas encore chargé (ou introuvable), le son de synthèse d'origine
// joue à la place : le jeu ne reste jamais muet. Le bouton son du jeu coupe tout.
// =====================================================================
import { son } from '../commun/kwelafe.js';

const FICHIERS = {
  clic: ['clic', 0.7], pop: ['pop', 0.8], succes: ['succes', 0.7], victoire: ['victoire', 0.8],
  erreur: ['erreur', 0.55], klaxon: ['klaxon', 0.55], moteur: ['moteur', 0.5],
  parapluie: ['parapluie', 0.6], parapluieFerme: ['parapluie-ferme', 0.5],
  souffle: ['souffle', 0.7], croc: ['croc', 0.8],
  porteCar: ['porte-car', 0.6], valise: ['valise', 0.4], ticket: ['ticket', 0.6], // nouveaux (9 déc. 2026)
};
// sons sans équivalent de synthèse : s'ils ne sont pas prêts, un petit clic les remplace
const REPLI = { porteCar: 'clic', valise: 'clic', ticket: 'clic' };
const VOL_AMBIANCE = 0.22;

let ctx = null, sortie = null, gainAmb = null, ambiance = null, oiseaux = null, gainOis = null;
const tampons = {};
const origine = {};

function contexte() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  sortie = ctx.createGain(); sortie.connect(ctx.destination);
  return ctx;
}
function reveiller() {
  const a = contexte();
  if (a && (a.state === 'suspended' || a.state === 'interrupted')) a.resume().catch(() => {});
  return a;
}
function charger(nom) {
  const a = contexte(); if (!a) return Promise.resolve(null);
  return fetch(new URL('./sons/' + nom + '.mp3', import.meta.url).href)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((ok, ko) => a.decodeAudioData(b, ok, ko)))
    .catch(() => null);
}
function jouer(cle, volume, vitesse) {
  const a = ctx, t = tampons[cle];
  if (!a || !t || !son.actif()) return false;
  const s = a.createBufferSource(); s.buffer = t;
  if (vitesse) s.playbackRate.value = vitesse;
  const g = a.createGain(); g.gain.value = volume;
  s.connect(g).connect(sortie); s.start();
  return true;
}

// Chaque son du jeu : le fichier ElevenLabs s'il est prêt, sinon la synthèse d'origine
Object.keys(FICHIERS).forEach(methode => {
  const [nom, volume] = FICHIERS[methode];
  origine[methode] = son[methode] || (REPLI[methode] ? () => { if (REPLI[methode] === 'clic' && methode === 'ticket') origine.clic && origine.clic.call(son); } : undefined);
  son[methode] = function () {
    // petite variation de hauteur pour que les sons répétés (clic, croc, parapluie) ne lassent pas
    const v = (methode === 'victoire' || methode === 'succes' || methode === 'klaxon') ? 1 : 0.95 + Math.random() * 0.1;
    if (!jouer(nom, volume, v)) return origine[methode].apply(son, arguments);
  };
});

// Ambiance de la gare routière : boucle douce (quartier calme, oiseaux, vent léger)
function majAmbiance() { if (gainAmb) gainAmb.gain.value = son.actif() ? VOL_AMBIANCE : 0; if (gainOis) gainOis.gain.value = son.actif() ? 0.16 : 0; }
function lancerAmbiance() {
  if (ambiance || !tampons.ville || !ctx) return;
  ambiance = ctx.createBufferSource(); ambiance.buffer = tampons.ville; ambiance.loop = true;
  gainAmb = ctx.createGain(); gainAmb.gain.value = 0;
  ambiance.connect(gainAmb).connect(ctx.destination);
  ambiance.start();
  if (tampons.oiseaux) { // oiseaux et brise de palmiers par-dessus la ville, très doux
    oiseaux = ctx.createBufferSource(); oiseaux.buffer = tampons.oiseaux; oiseaux.loop = true;
    gainOis = ctx.createGain(); gainOis.gain.value = 0; oiseaux.connect(gainOis).connect(ctx.destination); oiseaux.start();
  }
  majAmbiance();
}
const basculerOrigine = son.basculer;
son.basculer = function () { const r = basculerOrigine.apply(son, arguments); majAmbiance(); return r; };
const ambianceOrigine = son.ambiance;
son.ambiance = function (type) {
  if (type !== 'ville') return ambianceOrigine.apply(son, arguments);
  // le jeu appelle cette fonction une fois au démarrage : on lance la boucle ElevenLabs au premier toucher
  // (si elle n'est pas prête, on garde l'ambiance de synthèse d'origine)
  const demarrer = () => {
    reveiller();
    if (tampons.ville) lancerAmbiance(); else { son._amb = false; ambianceOrigine.call(son, 'ville'); }
  };
  window.addEventListener('pointerdown', demarrer, { once: true });
};

// iOS / Safari : le son démarre au premier toucher, et reprend après un verrouillage d'écran
window.addEventListener('pointerdown', () => { reveiller(); }, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {}); else reveiller();
});

// Chargement : on prépare le contexte et on décode les fichiers dès l'ouverture du jeu
const aCharger = Object.values(FICHIERS).map(([nom]) => nom).filter((n, i, t) => t.indexOf(n) === i).concat('ville', 'oiseaux');
aCharger.forEach(nom => charger(nom).then(t => {
  if (!t) return;
  tampons[nom] = t;
}));
