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


// =====================================================================
// VOIX (ElevenLabs, voix françaises) : annonces de gare, agent de sécurité, voyageurs
// Une seule voix à la fois : une phrase plus importante coupe ou passe devant ; les moins
// importantes attendent leur tour (une seule en attente) ou sont ignorées si elles sont périmées.
// L'ambiance baisse pendant qu'on parle. Le bouton son du jeu coupe aussi les voix.
// =====================================================================
const NOMS_VOIX = ['ann-car-0', 'ann-car-1', 'ann-car-2', 'ann-car-3', 'ann-car-4', 'ann-car-5', 'ann-depart', 'ann-retard',
  'agent-voiture', 'agent-ticket', 'agent-malaise', 'agent-secours', 'agent-sauve', 'agent-voleur', 'agent-voleur-pris',
  'soif-h', 'soif-f', 'faim-h', 'faim-f', 'merci-h', 'merci-f', 'malaise-v', 'malaise-merci'];
const tamponsVoix = {}, enChargement = {}, dernierDit = {};
let voixEnCours = null, attente = null, gainVoix = null;

function chargerVoix(nom) {
  if (tamponsVoix[nom] || enChargement[nom]) return enChargement[nom] || Promise.resolve(tamponsVoix[nom]);
  const a = contexte(); if (!a) return Promise.resolve(null);
  return enChargement[nom] = fetch(new URL('./sons/voix/' + nom + '.mp3', import.meta.url).href)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((ok, ko) => a.decodeAudioData(b, ok, ko)))
    .then(t => { tamponsVoix[nom] = t; return t; })
    .catch(() => null);
}
function baisserAmbiance(oui) {
  if (gainAmb) gainAmb.gain.value = oui ? VOL_AMBIANCE * 0.35 : (son.actif() ? VOL_AMBIANCE : 0);
  if (gainOis) gainOis.gain.value = oui ? 0.05 : (son.actif() ? 0.16 : 0);
}
function lire(nom, priorite) {
  const a = ctx, t = tamponsVoix[nom];
  if (!a || !t) return false;
  if (!gainVoix) { gainVoix = a.createGain(); gainVoix.gain.value = 1; gainVoix.connect(a.destination); }
  const s = a.createBufferSource(); s.buffer = t; s.connect(gainVoix);
  const courante = voixEnCours = { source: s, priorite, nom };
  baisserAmbiance(true);
  s.onended = () => {
    if (voixEnCours !== courante) return;
    voixEnCours = null; baisserAmbiance(false);
    const suite = attente; attente = null;
    if (suite && Date.now() - suite.quand < 5000) voix.dire(suite.nom, suite.priorite);
  };
  s.start();
  return true;
}
export const voix = {
  /** nom : une phrase, ou une liste dont on tire une au hasard ; priorité : 1 normale, 2 importante, 3 urgente */
  dire(nom, priorite = 1) {
    if (Array.isArray(nom)) nom = nom[Math.floor(Math.random() * nom.length)];
    if (!son.actif() || document.hidden) return false;
    reveiller();
    const maintenant = Date.now();
    if (dernierDit[nom] && maintenant - dernierDit[nom] < 6000) return false; // pas deux fois la même phrase de suite
    if (voixEnCours) {
      if (priorite > voixEnCours.priorite) { try { voixEnCours.source.stop(); } catch (e) {} } // l'urgent coupe
      else { if (!attente || priorite >= attente.priorite) attente = { nom, priorite, quand: maintenant }; return false; }
    }
    if (!tamponsVoix[nom]) { chargerVoix(nom).then(() => { if (!voixEnCours && tamponsVoix[nom]) { dernierDit[nom] = Date.now(); lire(nom, priorite); } }); return false; }
    dernierDit[nom] = maintenant;
    return lire(nom, priorite);
  },
  stop() { attente = null; if (voixEnCours) { try { voixEnCours.source.stop(); } catch (e) {} } }
};
// le bouton son coupe aussi la voix en cours
const basculerAvecVoix = son.basculer;
son.basculer = function () { const r = basculerAvecVoix.apply(son, arguments); if (!son.actif()) voix.stop(); return r; };
// préchargement discret des voix après le premier toucher (le jeu reste jouable sans elles)
window.addEventListener('pointerdown', () => { NOMS_VOIX.forEach((n, i) => setTimeout(() => chargerVoix(n), 600 + i * 150)); }, { once: true });
