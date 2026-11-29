// =====================================================================
// Zardin Péi · le moteur du jeu (sans affichage, testable seul)
// Météo par terroir, humidité du sol, croissance, fleurs, ravageurs,
// cyclones, récoltes et ateliers. L'interface appelle :
//   const m = creerMoteur(sauvegarde, { mode })
//   m.action(...) pendant la semaine, puis m.jour(0..6) et m.finSemaine()
// =====================================================================
import { TERROIRS, ORDRE_TERROIRS, CULTURES, CADEAUX, ATELIERS, VOISINS, SEMAINES_PAR_MOIS, saisonDe } from './donnees.js';

export const VERSION = 1;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const NB_CASES = 6;

// pluie et séchage par état du ciel (avant les multiplicateurs du terroir)
export const CIEL = {
  soleil: { nom: 'Grand soleil', pluie: 0, evap: 0.06, icone: '☀️' },
  alize: { nom: 'Alizés', pluie: 0.03, evap: 0.055, icone: '🌬️' },
  nuages: { nom: 'Nuageux', pluie: 0.06, evap: 0.03, icone: '⛅' },
  brume: { nom: 'Brume des Hauts', pluie: 0.03, evap: 0.015, icone: '🌫️' },
  avalasse: { nom: 'Avalasse', pluie: 0.34, evap: 0, icone: '🌧️' },
  orage: { nom: 'Orage', pluie: 0.3, evap: 0, icone: '⛈️' },
  cyclone: { nom: 'Cyclone', pluie: 0.6, evap: 0, icone: '🌀' },
};
const SYNOPTIQUE = {
  pluies: { beau: [0.45, 0.2, 0.17, 0.18], alize: [0.3, 0.35, 0.17, 0.18], perturbe: [0.22, 0.18, 0.3, 0.3], pluvieux: [0.22, 0.13, 0.25, 0.4] },
  seche: { beau: [0.6, 0.3, 0.07, 0.03], alize: [0.4, 0.48, 0.09, 0.03], perturbe: [0.45, 0.3, 0.2, 0.05], pluvieux: [0.5, 0.3, 0.15, 0.05] },
};
const TYPES_SYN = ['beau', 'alize', 'perturbe', 'pluvieux'];

export function moisDeSemaine(etat, s = etat.semaine) { return (etat.moisDepart + Math.floor(s / SEMAINES_PAR_MOIS)) % 12; }

// ------------------------------------------------------------- création
export function nouvellePartie(mode, date = new Date()) {
  const terroirs = {};
  for (const id of ORDRE_TERROIRS) terroirs[id] = { ouvert: id === 'kaz', cases: Array.from({ length: NB_CASES }, () => ({ plante: null, eau: id === 'ouest' ? 0.25 : 0.55 })),
    paille: 0, fumure: 0, pieges: 0, pression: 0.12, piques: 0, augmento: 0, guepes: 0, prepare: false, goutte: false };
  const e = { v: VERSION, mode, semaine: 0, moisDepart: date.getMonth(), coups: 0, coupsBonus: 0,
    terroirs, stock: {}, recoltes: {}, produits: {}, ateliers: [], fiches: ['m:saisons'], vus: {},
    etoilesTotal: 0, recoltesTotal: 0, scoreTotal: 0, semaineStats: null, commande: null, outils: { arrosoir: true },
    meteo: null, cyclone: null, journal: [], derniereSortie: -99, nouveautes: [] };
  if (mode === 'probleme') Object.assign(e.stock, CADEAUX.kaz);
  e.coups = coupsMax(e);
  genererMeteo(e);
  nouvelleCommande(e);
  return e;
}
export const coupsMax = e => (e.mode === 'trankil' ? 8 : 6) + (e.coupsBonus || 0);
export const trankil = e => e.mode === 'trankil';

// ------------------------------------------------------------- météo
function tirer(probas, rnd) { let r = rnd(), i = 0; for (; i < probas.length - 1; i++) { r -= probas[i]; if (r < 0) break; } return i; }

/** Génère les 7 jours de la semaine à venir pour chaque terroir, la prévision affichée et un éventuel cyclone. */
export function genererMeteo(e, rnd = Math.random) {
  const mois = moisDeSemaine(e), saison = saisonDe(mois);
  const t = trankil(e);
  // cyclone : seulement en saison des pluies, plus souvent de décembre à mars
  let cyclone = null;
  if (e.cyclone && e.cyclone.semaine === e.semaine) cyclone = e.cyclone;               // annoncé la semaine passée
  else e.cyclone = null;
  if (!cyclone && saison === 'pluies' && e.semaine > 2) {
    const p = (mois === 10 || mois === 3 ? 0.025 : 0.06) * (t ? 0.7 : 1);
    if (rnd() < p) e.cyclone = { semaine: e.semaine + 1, nom: nomCyclone(rnd), violette: !t && rnd() < 0.3, auLarge: t, preAlerte: true };
  }
  const jours = {}; let syn = 'beau';
  const synJours = [];
  for (let d = 0; d < 7; d++) { syn = TYPES_SYN[tirer(SYNOPTIQUE[saison][syn], rnd)]; synJours.push(syn); }
  for (const id of ORDRE_TERROIRS) {
    const T = TERROIRS[id]; jours[id] = [];
    for (let d = 0; d < 7; d++) {
      const s = synJours[d]; let etat = 'soleil';
      if (s === 'beau') etat = rnd() < T.brume * (saison === 'pluies' ? 1.2 : 0.8) ? 'brume' : 'soleil';
      else if (s === 'alize') etat = T.pluie > 1.2 ? 'nuages' : T.pluie < 0.5 ? 'soleil' : 'alize';
      else if (s === 'perturbe') etat = T.pluie < 0.5 && rnd() < 0.5 ? 'soleil' : 'nuages';
      else etat = saison === 'pluies' ? (rnd() < 0.3 ? 'orage' : 'avalasse') : (T.pluie < 0.5 ? 'nuages' : 'avalasse');
      // Cilaos est très sec l'hiver
      if (id === 'cilaos' && saison === 'seche' && (etat === 'avalasse' || etat === 'nuages') && rnd() < 0.5) etat = 'soleil';
      const frais = saison === 'seche' && etat !== 'avalasse' && rnd() < T.frais * ([5, 6, 7].includes(mois) ? 1.15 : 0.6) * (etat === 'soleil' || etat === 'alize' ? 1 : 0.7);
      jours[id].push({ etat, frais, phase: null });
    }
    if (cyclone) appliquerCyclone(jours[id], cyclone);
  }
  // la prévision des 3 premiers jours est juste dans environ 80 % des cas
  const prevision = {};
  for (const id of ORDRE_TERROIRS) prevision[id] = jours[id].slice(0, 3).map(j => (rnd() < 0.8 || j.phase) ? j.etat : ['soleil', 'nuages', 'alize'][Math.floor(rnd() * 3)]);
  e.meteo = { semaine: e.semaine, mois, saison, jours, prevision, synJours, cyclone };
}
function appliquerCyclone(j, c) {
  if (c.auLarge) { j[1].etat = 'avalasse'; j[2].etat = 'orage'; j[2].phase = 'au-large'; j[3].etat = 'nuages'; return; }
  j[0].etat = 'nuages'; j[0].phase = 'orange';
  j[1].etat = 'cyclone'; j[1].phase = 'rouge';
  j[2].etat = 'cyclone'; j[2].phase = c.violette ? 'violette' : 'rouge';
  j[3].etat = 'avalasse'; j[3].phase = 'sauvegarde';
}
const NOMS_CYCLONES = ['Ambre', 'Benoît', 'Coralie', 'Désiré', 'Élodie', 'Faustin', 'Gisèle', 'Hilaire', 'Iris', 'Jasmin', 'Kalou', 'Lina', 'Mahé', 'Noa'];
const nomCyclone = rnd => NOMS_CYCLONES[Math.floor(rnd() * NOMS_CYCLONES.length)];

// ------------------------------------------------------------- lecture d'une plante
/** Facteur de terroir : idéal 1, convenable 0,75, sinon 0,5. */
export function qualiteTerroir(c, tid) { return c.ideal.includes(tid) ? 1 : c.ok.includes(tid) ? 0.75 : 0.5; }

/** Ce que voit le joueur : stade, fleurs, fruits mûrs, besoins. */
export function lirePlante(e, tid, i) {
  const cs = e.terroirs[tid].cases[i], p = cs.plante; if (!p) return null;
  const c = CULTURES[p.id], r = { c, p, stade: 'jeune', mur: 0, vert: 0, fleurs: p.fleurs || 0, besoins: [], peutRecolter: false, gestes: [] };
  if (p.mort) { r.stade = 'mort'; return r; }
  if (p.prog < 0.12) r.stade = 'terre'; else if (p.prog < 0.5) r.stade = 'jeune'; else r.stade = 'adulte';
  if (c.type === 'unique') {
    if (p.prog >= 1) { r.stade = p.jm > c.fenetre * 7 ? 'tropMur' : 'mur'; r.mur = 1; r.peutRecolter = true; }
    else if (c.tif && p.prog >= 0.55 && p.floraison != null) r.stade = p.prog > 0.75 ? 'fruitVert' : 'fleur';
    else if (c.tif && p.prog >= 0.55) r.stade = 'adulte';
  } else if (c.type === 'continue') {
    r.mur = p.fruits.filter(f => f.j >= 7).length; r.vert = p.fruits.length - r.mur;
    if (p.prog >= 1) r.stade = p.fruits.length ? (r.mur ? 'mur' : 'fruitVert') : 'fleur';
    r.peutRecolter = r.mur > 0;
  } else if (c.type === 'bananier') {
    if (p.regime != null) { r.stade = p.regime >= c.murir * 7 ? (p.regime > (c.murir + c.fenetre) * 7 ? 'tropMur' : 'mur') : 'fruitVert'; r.mur = r.stade === 'mur' || r.stade === 'tropMur' ? 1 : 0; r.peutRecolter = !!r.mur; }
  } else if (c.type === 'arbre') {
    if (p.prog >= 1) { r.stade = { repos: 'adulte', fleur: 'fleur', fruit: 'fruitVert', mur: 'mur' }[p.cycle] || 'adulte'; if (p.cycle === 'mur') { r.mur = 1; r.peutRecolter = true; } }
  } else if (c.type === 'liane') {
    r.mur = p.fruits.filter(f => f.j >= c.fleurs.maturation * 7).length; r.vert = p.fruits.length - r.mur;
    if (p.prog >= 1) r.stade = r.fleurs ? 'fleur' : r.mur ? 'mur' : p.fruits.length ? 'fruitVert' : 'adulte';
    r.peutRecolter = r.mur > 0;
  }
  // besoins et gestes possibles
  const [mn, mx] = c.eau;
  if (cs.eau < mn - 0.05) r.besoins.push('soif'); else if (cs.eau > mx + 0.08) r.besoins.push('noye');
  if (c.tuteur && !p.tuteur) { r.besoins.push('tuteur'); r.gestes.push('tuteur'); }
  if (c.geste === 'repiquer' && p.motte && p.age >= c.motte) { r.besoins.push('repiquer'); r.gestes.push('repiquer'); }
  if (c.geste === 'repiquer' && p.motte && p.age < c.motte) r.attente = 'La motte se fortifie en pépinière.';
  if (c.geste === 'tif' && p.floraison == null && p.age >= c.tif.possible && p.prog >= 0.5) r.gestes.push('tif');
  if (c.geste === 'pincer' && p.prog >= 0.5 && !p.pinceSemaine) r.gestes.push('pincer');
  if (c.geste === 'oeilleton' && !p.oeilleton && p.prog >= 0.4 && p.regime == null) r.gestes.push('oeilleton');
  if (c.geste === 'ombrage' && p.prog >= 1 && p.ombrage == null) r.gestes.push('ombrage');
  if (c.geste === 'glu' && !p.glu) r.gestes.push('glu');
  if (r.fleurs > 0) r.gestes.unshift('polliniser');
  return r;
}

// ------------------------------------------------------------- actions de la semaine
// Chaque action renvoie { ok, msg, cout } ; elle ne dépense un coup que si elle réussit.
export function peutDepenser(e, cout = 1) { return e.coups >= cout; }
function depenser(e, cout) { e.coups -= cout; }
function fiche(e, id) { if (!e.fiches.includes(id)) { e.fiches.push(id); e.nouveautes.push(id); } }
const echec = msg => ({ ok: false, msg });

export function planter(e, tid, i, cid) {
  const T = e.terroirs[tid], cs = T.cases[i], c = CULTURES[cid];
  if (!T.ouvert) return echec('Ce terroir n\'est pas encore ouvert.');
  if (cs.plante) return echec('Cette case est déjà occupée.');
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine : passe à la semaine suivante.');
  if (!trankil(e) && !(e.stock[cid] > 0)) return echec(`Il te faut ${c.materielTexte}. Récolte d'abord pour en obtenir.`);
  if (!trankil(e)) e.stock[cid]--;
  depenser(e, 1);
  const mois = moisDeSemaine(e);
  cs.plante = { id: cid, prog: 0, sante: 1, age: 0, jm: 0, fruits: [], fleurs: 0, tuteur: false, motte: c.geste === 'repiquer', floraison: null, petit: false,
    regime: null, oeilleton: false, cycle: 'repos', induction: 0, charge: 0, ombrage: null, glu: false, pinceSemaine: false,
    moisPlante: mois, bonMois: c.moisIdeaux ? c.moisIdeaux.includes(mois) : true, mort: false, cecido: false };
  fiche(e, 'c:' + cid);
  let msg = `${c.nom} planté : ${c.materielTexte}.`;
  const q = qualiteTerroir(c, tid);
  if (q < 1) msg += q < 0.75 ? ` Ce terroir ne lui convient pas : il poussera lentement.` : ` Il pousserait encore mieux ailleurs.`;
  if (c.moisIdeaux && !cs.plante.bonMois) msg += ' Ce n\'est pas la meilleure saison pour le planter.';
  return { ok: true, msg };
}

export function arroser(e, tid) {
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  const T = e.terroirs[tid]; depenser(e, 1);
  const dose = e.outils.tuyau ? 0.45 : 0.36;
  for (const cs of T.cases) cs.eau = borne(cs.eau + dose, 0, 1);
  const noyees = T.cases.filter(cs => cs.plante && cs.eau > CULTURES[cs.plante.id].eau[1] + 0.08).length;
  return { ok: true, msg: noyees ? 'Arrosé. Attention, certaines plantes ont maintenant trop d\'eau.' : 'Arrosé : la terre fonce et boit.', son: 'arrosoir' };
}
export function pailler(e, tid) {
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  const T = e.terroirs[tid]; if (T.paille > 2) return echec('Le paillage est encore épais.');
  depenser(e, 1); T.paille = 6; fiche(e, 'm:secheresse');
  return { ok: true, msg: 'Sol paillé et couvert pour 6 semaines : il sèche moins vite et abrite les insectes alliés.' };
}
export function fumer(e, tid) {
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  const T = e.terroirs[tid]; if (T.fumure > 1) return echec('Le compost nourrit encore la terre.');
  depenser(e, 1); T.fumure = 4;
  return { ok: true, msg: 'Compost étalé : les plantes poussent mieux pendant 4 semaines.' };
}
export function ramasser(e, tid) {
  const T = e.terroirs[tid]; if (!T.piques) return echec('Aucun fruit piqué au sol.');
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  depenser(e, 1); const n = T.piques; T.augmento += n; T.piques = 0; fiche(e, 'r:augmentorium');
  return { ok: true, msg: `${n} fruit${n > 1 ? 's' : ''} piqué${n > 1 ? 's' : ''} dans l'augmentorium. Les micro-guêpes sortiront la semaine prochaine.`, n };
}
export function pieges(e, tid) {
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  const T = e.terroirs[tid]; if (T.pieges > 2) return echec('Les pièges sont encore actifs.');
  depenser(e, 1); T.pieges = 8; fiche(e, 'r:pieges');
  return { ok: true, msg: 'Pièges posés pour 8 semaines. Dans les vergers, on les pose environ un mois avant la récolte.' };
}
export function preparerCyclone(e, tid) {
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  const T = e.terroirs[tid]; if (T.prepare) return echec('Cette parcelle est déjà prête.');
  depenser(e, 1); T.prepare = true; fiche(e, 'm:cyclone');
  return { ok: true, msg: 'Bananiers haubanés, tuteurs renforcés, outils rentrés : la parcelle est prête.' };
}

/** Gestes propres à une plante. Les gestes à mini-jeu (polliniser, œilletonner) sont validés par l'interface avec un résultat. */
export function geste(e, tid, i, nom, resultat) {
  const cs = e.terroirs[tid].cases[i], p = cs.plante; if (!p) return echec('Rien à faire ici.');
  const c = CULTURES[p.id];
  if (!peutDepenser(e)) return echec('Plus de coups de main cette semaine.');
  switch (nom) {
    case 'tuteur': if (p.tuteur) return echec('Le tuteur est déjà en place.'); p.tuteur = true; depenser(e, 1);
      return { ok: true, msg: p.id === 'chouchou' ? 'La treille est montée : la liane va grimper.' : 'Tuteur planté : la liane va s\'y accrocher.' };
    case 'repiquer': if (!p.motte) return echec('Déjà repiqué.'); if (p.age < c.motte) return echec('La motte est encore trop jeune.'); p.motte = false; depenser(e, 1);
      return { ok: true, msg: 'Motte repiquée au champ, terre tassée du doigt.' };
    case 'tif': {
      if (p.floraison != null) return echec('La floraison est déjà lancée.');
      p.floraison = e.semaine; p.petit = p.age < c.tif.conseille; depenser(e, 1);
      return { ok: true, msg: p.petit ? 'Floraison déclenchée… un peu tôt : le fruit restera petit.' : 'Floraison déclenchée au bon moment : un bel ananas se prépare.' };
    }
    case 'pincer': if (p.pinceSemaine) return echec('Déjà pincé cette semaine.'); p.pinceSemaine = true; depenser(e, 1);
      ajouter(e.recoltes, 'breds', 2); e.recoltesTotal += 1; fiche(e, 'c:breds'); e.semaineStats && (e.semaineStats.recoltes += 1);
      return { ok: true, msg: 'Deux bottes de brèdes chouchou ! Ne pince pas trop souvent, le pied s\'affaiblirait.', recolte: { produit: 'breds', n: 2, etoiles: 1 } };
    case 'oeilleton': {
      if (p.oeilleton) return echec('Le successeur est déjà choisi.'); depenser(e, 1);
      p.oeilleton = true; p.successeurFaible = !resultat;
      return { ok: true, msg: resultat ? 'Bon choix : ce rejet bien placé prendra la suite.' : 'Ce rejet est un peu trop profond : il prendra la suite, mais lentement.' };
    }
    case 'ombrage': {
      if (p.ombrage != null) return echec('Déjà fait.');
      const s = saisonDe(moisDeSemaine(e)); depenser(e, 1);
      if (s !== 'seche') { p.ombrage = null; return { ok: true, msg: 'En saison des pluies, couper l\'ombrage ne stresse pas la liane. Réessaie en saison sèche.' }; }
      p.ombrage = e.semaine; return { ok: true, msg: 'Ombrage coupé en pleine saison sèche : les fleurs apparaîtront dans environ trois semaines.' };
    }
    case 'glu': if (p.glu) return echec('L\'anneau de glu est déjà posé.'); p.glu = true; depenser(e, 1); fiche(e, 'r:fourmis');
      return { ok: true, msg: 'Anneau de glu posé au pied du tuteur : les fourmis ne monteront plus.' };
    case 'polliniser': {
      if (!p.fleurs) return echec('Aucune fleur ouverte.'); depenser(e, 1);
      const reussies = borne(Math.round(resultat ?? p.fleurs), 0, p.fleurs);
      for (let k = 0; k < reussies; k++) p.fruits.push({ j: 0 });
      const ratees = p.fleurs - reussies; p.fleurs = 0; p.pollinise = true;
      if (p.id === 'vanille') fiche(e, 'h:albius');
      e.semaineStats && (e.semaineStats.fleurs += reussies);
      return { ok: true, msg: `${reussies} fleur${reussies > 1 ? 's' : ''} pollinisée${reussies > 1 ? 's' : ''}` + (ratees ? `, ${ratees} manquée${ratees > 1 ? 's' : ''}.` : ' : parfait !'), reussies };
    }
  }
  return echec('Geste inconnu.');
}
export function arracher(e, tid, i) { const cs = e.terroirs[tid].cases[i]; if (!cs.plante) return echec('Case vide.'); const n = CULTURES[cs.plante.id].nom; cs.plante = null; return { ok: true, msg: `${n} arraché : la case est libre.` }; }

// ------------------------------------------------------------- récolte (gratuite)
function ajouter(o, k, n) { o[k] = (o[k] || 0) + n; }
export function recolter(e, tid, i) {
  const T = e.terroirs[tid], cs = T.cases[i], p = cs.plante; if (!p) return echec('Rien à récolter.');
  const c = CULTURES[p.id], L = lirePlante(e, tid, i); if (!L.peutRecolter) return echec(L.stade === 'mort' ? 'La plante est morte : arrache-la.' : 'Pas encore mûr. ' + c.signe);
  const mois = moisDeSemaine(e), raisons = [];
  let etoiles = 0, n = 0, produit = p.id, parfait = false;
  if (c.ideal.includes(tid)) { etoiles++; raisons.push('bon terroir'); }
  const saisonOk = c.moisIdeaux ? p.bonMois : p.sante >= 0.7;
  if (saisonOk && !p.petit) { etoiles++; raisons.push(c.moisIdeaux ? 'bonne saison' : 'plante en forme'); }
  if (c.type === 'unique') {
    parfait = p.jm <= c.fenetre * 3.5; n = c.rendement * (p.petit ? 1 : 2) * (p.jm > c.fenetre * 7 ? 0.5 : 1);
    if (p.id === 'safran') produit = 'safran frais'; if (p.id === 'lentille') produit = 'lentilles';
    ajouter(e.stock, p.id, c.materielRetour); cs.plante = null;
  } else if (c.type === 'continue') {
    const murs = p.fruits.filter(f => f.j >= 7); parfait = murs.every(f => f.j <= 7 + c.fenetre * 7);
    n = murs.length; p.fruits = p.fruits.filter(f => f.j < 7); if (Math.random() < 0.5) ajouter(e.stock, p.id, 1);
  } else if (c.type === 'bananier') {
    parfait = p.regime <= (c.murir + c.fenetre * 0.6) * 7; n = c.rendement * (p.regime > (c.murir + c.fenetre) * 7 ? 0.5 : 1);
    p.regime = null; p.prog = p.oeilleton ? (p.successeurFaible ? 0.2 : 0.38) : 0.08; p.concurrence = !p.oeilleton; p.oeilleton = false; p.successeurFaible = false;
    ajouter(e.stock, 'banane', c.materielRetour);
  } else if (c.type === 'arbre') {
    const ind = c.induction, dansMois = ind.recolte.indexOf(mois); parfait = dansMois >= 0 && dansMois < ind.recolte.length - 1 || ind.recolte.length === 1;
    n = Math.max(1, Math.round(c.rendement * p.charge * (0.5 + p.sante / 2) * 2)); p.cycle = 'repos'; p.charge = 0;
  } else if (c.type === 'liane') {
    const m = c.fleurs.maturation * 7, murs = p.fruits.filter(f => f.j >= m); parfait = murs.every(f => f.j <= m + c.fleurs.fenetre * 7);
    n = murs.length; p.fruits = p.fruits.filter(f => f.j < m); if (p.id === 'vanille') produit = 'vanille verte';
    if (Math.random() < 0.4) ajouter(e.stock, p.id, 1);
  }
  n = Math.max(1, Math.round(n));
  if (parfait) { etoiles++; raisons.push('cueilli au bon moment'); }
  if (!trankil(e) && etoiles === 0) raisons.push('essaie un meilleur terroir ou le bon moment');
  ajouter(e.recoltes, produit, n); e.recoltesTotal += 1; e.etoilesTotal += etoiles;
  if (e.semaineStats) { e.semaineStats.recoltes += 1; e.semaineStats.etoiles += etoiles; }
  if (ATELIERS[p.id] && !e.ateliers.some(a => a.id === p.id)) e.ateliers.push({ id: p.id, etape: 0, jours: 0, semaines: 0, n });
  else if (ATELIERS[p.id]) e.ateliers.find(a => a.id === p.id).n += n;
  return { ok: true, produit, n, etoiles, raisons, parfait, msg: `${n} ${libelle(produit, n)} ${'★'.repeat(etoiles)}${'☆'.repeat(3 - etoiles)}` };
}
export function libelle(produit, n = 2) {
  const L = { songe: ['songe', 'songes'], piment: ['piment', 'piments'], chouchou: ['chouchou', 'chouchous'], breds: ['botte de brèdes', 'bottes de brèdes'],
    ananas: ['ananas', 'ananas'], banane: ['régime de bananes', 'régimes de bananes'], letchi: ['panier de letchis', 'paniers de letchis'], mangue: ['cageot de mangues', 'cageots de mangues'],
    'vanille verte': ['gousse de vanille verte', 'gousses de vanille verte'], pitaya: ['pitaya', 'pitayas'], 'safran frais': ['panier de rhizomes', 'paniers de rhizomes'],
    lentilles: ['botte de lentilles', 'bottes de lentilles'], goyavier: ['goyavier', 'goyaviers'], 'vanille noire': ['lot de vanille noire', 'lots de vanille noire'],
    'safran en poudre': ['pot de safran', 'pots de safran'], 'lentilles propres': ['sac de lentilles', 'sacs de lentilles'] };
  const l = L[produit] || [produit, produit]; return n > 1 ? l[1] : l[0];
}

// ------------------------------------------------------------- ateliers de la kaz
/** Avance une étape d'atelier réussie par le mini-jeu (étapes tenir, taper, frotter, vanner). */
export function etapeAtelier(e, id) {
  const a = e.ateliers.find(x => x.id === id); if (!a) return echec('Rien à préparer.');
  const def = ATELIERS[id], et = def.etapes[a.etape];
  if (!et || et.type === 'soleil' || et.type === 'attendre') return echec('Cette étape se fait toute seule, avec le temps.');
  a.etape++; return terminerSiFini(e, a);
}
function terminerSiFini(e, a) {
  const def = ATELIERS[a.id];
  if (a.etape >= def.etapes.length) {
    const n = a.id === 'vanille' ? Math.max(1, Math.round(a.n / 4.6)) : Math.max(1, Math.round(a.n / 2));
    ajouter(e.produits, def.produit, n); e.ateliers = e.ateliers.filter(x => x !== a);
    if (e.semaineStats) e.semaineStats.produits += 1;
    const givre = a.id === 'vanille' && Math.random() < 0.25;
    return { ok: true, fini: true, produit: def.produit, n, givre, msg: `${n} ${libelle(def.produit, n)} prêt${n > 1 ? 's' : ''} !` + (givre ? ' Du givre de vanilline brille sur les gousses.' : '') };
  }
  return { ok: true, fini: false, msg: `Étape réussie : ${def.etapes[a.etape].nom.toLowerCase()} ensuite.` };
}

// ------------------------------------------------------------- simulation d'une journée
/** Simule le jour d (0..6) sur toute l'île. Renvoie les événements à montrer. */
export function jour(e, d, rnd = Math.random) {
  const evts = [], mois = moisDeSemaine(e), saison = saisonDe(mois), tk = trankil(e);
  const kSaison = saison === 'pluies' ? 1.15 : 0.9;
  for (const tid of ORDRE_TERROIRS) {
    const T = e.terroirs[tid], P = TERROIRS[tid], j = e.meteo.jours[tid][d], ciel = CIEL[j.etat];
    if (!T.ouvert) continue;
    const pluie = ciel.pluie * P.pluie, evap = ciel.evap * P.evap * kSaison * (T.paille > 0 ? 0.6 : 1);
    let hotesMurs = 0;
    T.cases.forEach((cs, i) => {
      cs.eau = borne(cs.eau + pluie - evap, 0, 1);
      if (cs.eau > 0.72) cs.eau -= P.drain * (cs.eau - 0.72);                // le sol volcanique draine l'excès
      if (T.goutte && cs.eau < 0.3) cs.eau = 0.3;
      const p = cs.plante; if (!p || p.mort) return;
      const c = CULTURES[p.id];
      // santé
      const [mn, mx] = c.eau; let dS = 0.03;
      if (cs.eau > mx + 0.12) dS = c.sensibleExces ? -0.045 : -0.015; else if (cs.eau < mn - 0.12) dS = -0.04;
      p.sante = borne(p.sante + dS, tk ? 0.35 : 0, 1);
      if (!tk && p.sante <= 0) { p.mort = true; evts.push({ type: 'mort', tid, i, msg: `${c.nom} n'a pas tenu : ${cs.eau > mx ? 'trop d\'eau, les racines ont pourri' : 'la terre était trop sèche'}.` }); return; }
      // croissance
      let g = qualiteTerroir(c, tid);
      g *= cs.eau >= mn && cs.eau <= mx ? 1 : (cs.eau >= mn - 0.15 && cs.eau <= mx + 0.15 ? 0.55 : 0.15);
      if (c.tuteur && !p.tuteur) g *= 0.35;
      if (T.fumure > 0) g *= 1.2;
      if (c.chaleurMax && P.chaleur > c.chaleurMax) g *= 0.6;
      if (c.moisIdeaux && p.id === 'lentille' && !c.moisIdeaux.includes(mois)) g *= 0.55;
      if (p.concurrence) g *= 0.8;
      if (p.motte && p.age >= c.motte) g = 0;                               // la motte attend le repiquage
      g *= 0.5 + 0.5 * p.sante;
      if (tk) g *= 1.25;                                                   // Mi vé zoué trankil : ça pousse un peu plus vite
      avancer(e, c, p, g, j, mois, tid, i, evts);
      // fruits mûrs pour les mouches
      if (c.mouche) {
        const murs = c.type === 'continue' ? p.fruits.filter(f => f.j >= 7) : c.type === 'arbre' && p.cycle === 'mur' ? [p] : c.type === 'bananier' && p.regime > (c.murir + c.fenetre) * 7 ? [p] : [];
        hotesMurs += murs.length;
        for (const f of murs) if (rnd() < T.pression * 0.06) {
          if (c.type === 'continue') p.fruits.splice(p.fruits.indexOf(f), 1); else p.charge = Math.max(0, p.charge - 0.15);
          T.piques++; fiche(e, 'r:mouches');
          if (T.piques === 1) evts.push({ type: 'pique', tid, i, msg: 'Une mouche a piqué un fruit : ramasse-le pour l\'augmentorium.' });
        }
      }
      // fourmis sur la pitaya
      if (c.fourmis && !p.glu && p.prog > 0.4 && !tk && rnd() < 0.035) { p.sante = borne(p.sante - 0.12, 0, 1); if (p.fruits.length) p.fruits.pop(); evts.push({ type: 'fourmis', tid, i, msg: 'Des fourmis montent sur la pitaya : un anneau de glu au pied du tuteur les arrêterait.' }); fiche(e, 'r:fourmis'); }
    });
    // pression des mouches
    const cible = 0.012 * P.mouches * (saison === 'pluies' ? 1.3 : 0.7) + 0.006 * hotesMurs + 0.01 * T.piques - (T.pieges > 0 ? 0.025 : 0) - (T.guepes > 0 ? 0.03 : 0) - (saison === 'seche' ? 0.008 : 0);
    T.pression = borne(T.pression + cible, 0.03, tk ? 0.35 : 1);
    // cyclone
    if (j.phase === 'rouge' && d === 1) evts.push(...frapperCyclone(e, tid));
    if (j.etat === 'brume') fiche(e, 'm:brume');
    if (j.etat === 'avalasse') fiche(e, 'm:avalasse');
    if (j.etat === 'alize') fiche(e, 'm:alizes');
    if (j.frais) fiche(e, 'm:frais');
  }
  return evts;
}

function avancer(e, c, p, g, j, mois, tid, i, evts) {
  const vitesse = g / (c.semaines * 7);
  if (c.type === 'unique') {
    if (c.tif) {
      if (p.floraison == null) {
        p.prog = Math.min(0.55, p.prog + vitesse);
        // floraison naturelle de l'hiver (juillet, août) quand le plant est assez fort
        if ([6, 7].includes(mois) && p.age >= c.tif.conseille && p.prog >= 0.55) { p.floraison = e.semaine; evts.push({ type: 'fleur', tid, i, msg: 'L\'hiver a fait fleurir l\'ananas tout seul.' }); }
      } else p.prog += g * 0.45 / (c.tif.fruit * 7);
    } else p.prog += vitesse;
    if (p.prog >= 1) { p.prog = 1; p.jm++; if (p.jm === 1) evts.push({ type: 'mur', tid, i, msg: `${c.nom} : ${c.signe}` }); if (p.jm > c.fenetre * 14 && !trankil(e)) { p.mort = true; evts.push({ type: 'perdu', tid, i, msg: `${c.nom} est resté trop longtemps en terre et s'est abîmé.` }); } }
  } else if (c.type === 'continue') {
    p.prog = Math.min(1, p.prog + vitesse);
    for (const f of p.fruits) f.j++;
    const tombes = p.fruits.filter(f => f.j > 7 + c.fenetre * 14); if (tombes.length) { p.fruits = p.fruits.filter(f => f.j <= 7 + c.fenetre * 14); e.terroirs[tid].piques += c.mouche ? tombes.length : 0; }
  } else if (c.type === 'bananier') {
    if (p.regime == null) { p.prog += vitesse; if (p.prog >= 1) { p.prog = 1; p.regime = 0; evts.push({ type: 'fleur', tid, i, msg: 'La fleur violette du bananier pend : le régime se forme.' }); } }
    else { p.regime++; if (p.regime === c.murir * 7) evts.push({ type: 'mur', tid, i, msg: 'Le régime est bien rempli : coupe-le.' }); }
  } else if (c.type === 'arbre') {
    if (p.prog < 1) { p.prog = Math.min(1, p.prog + vitesse); return; }
    const ind = c.induction, cs = e.terroirs[tid].cases[i];
    if (mois === ind.mois[0] && p.cycle === 'repos' && !p.inductionEnCours) { p.induction = 0; p.inductionEnCours = true; }
    if (ind.mois.includes(mois)) {
      if (ind.type === 'frais') { if (j.frais && cs.eau < 0.88) p.induction += 1; if (cs.eau > 0.92) p.induction -= 0.3; }
      else { if (CIEL[j.etat].pluie < 0.02 && cs.eau < 0.45) p.induction += 1; if (cs.eau > 0.65) p.induction -= 0.3; }
      p.induction = Math.max(0, p.induction);
    }
    if (mois === ind.fleur && p.cycle === 'repos' && p.inductionEnCours) {
      p.inductionEnCours = false; p.cycle = 'fleur';
      p.charge = p.induction >= ind.besoin ? Math.min(1, 0.6 + p.induction / (ind.besoin * 3)) : 0.2;
      if (c.id === 'mangue' && !(e.terroirs[tid].paille > 0)) { p.charge *= 0.6; p.cecido = true; fiche(e, 'r:cecidomyie'); }
      evts.push({ type: 'fleur', tid, i, msg: p.induction >= ind.besoin ? `${c.nom} en pleine floraison !` + (p.cecido ? ' La cécidomyie abîme une partie des fleurs : un sol couvert l\'aurait limitée.' : '')
        : `${c.nom} fleurit à peine : l'hiver ${ind.type === 'frais' ? 'n\'a pas apporté assez de nuits fraîches' : 'n\'a pas été assez sec'}.` });
    } else if (p.cycle === 'fleur' && mois !== ind.fleur) p.cycle = 'fruit';
    if (p.cycle === 'fruit' && ind.recolte.includes(mois)) { p.cycle = 'mur'; evts.push({ type: 'mur', tid, i, msg: `${c.nom} : ${c.signe}` }); }
    if (p.cycle === 'mur' && !ind.recolte.includes(mois)) { p.cycle = 'repos'; p.charge = 0; evts.push({ type: 'perdu', tid, i, msg: `Les fruits du ${c.nom.toLowerCase()} sont tombés : la saison est passée.` }); if (c.mouche) e.terroirs[tid].piques += 3; }
  } else if (c.type === 'liane') {
    p.prog = Math.min(1, p.prog + vitesse);
    const m = c.fleurs.maturation * 7, f = c.fleurs.fenetre * 7;
    for (const x of p.fruits) x.j++;
    const abimes = p.fruits.filter(x => x.j > m + f * 2); if (abimes.length && !trankil(e)) p.fruits = p.fruits.filter(x => x.j <= m + f * 2);
  }
}

function frapperCyclone(e, tid) {
  const T = e.terroirs[tid], evts = [];
  if (trankil(e) || (e.meteo.cyclone && e.meteo.cyclone.auLarge)) return evts;
  const k = T.prepare ? 0.4 : 1, violette = e.meteo.cyclone && e.meteo.cyclone.violette ? 1.3 : 1;
  let degats = 0;
  T.cases.forEach(cs => {
    const p = cs.plante; if (!p || p.mort) return; const c = CULTURES[p.id];
    if (c.type === 'bananier' && !T.prepare) { p.prog = Math.min(p.prog, 0.3); p.regime = null; degats++; }
    else if (c.type === 'arbre') { if (p.cycle === 'mur' || p.cycle === 'fruit') { p.charge *= 1 - 0.6 * k; degats++; } p.sante = borne(p.sante - 0.25 * k * violette, 0.2, 1); }
    else if (c.type === 'continue' || c.type === 'liane') { const perdus = Math.round(p.fruits.length * 0.6 * k); p.fruits.splice(0, perdus); if (perdus) degats++; p.sante = borne(p.sante - 0.2 * k * violette, 0.2, 1); }
    else p.sante = borne(p.sante - 0.12 * k * violette, 0.2, 1);
  });
  evts.push({ type: 'cyclone', tid, msg: degats ? (T.prepare ? `${TERROIRS[tid].nom} : la parcelle préparée a bien résisté, quelques fruits sont tombés.` : `${TERROIRS[tid].nom} : le cyclone a couché des plantes et fait tomber des fruits.`) : `${TERROIRS[tid].nom} a tenu bon.` });
  return evts;
}

// ------------------------------------------------------------- fin de semaine
export function debutSemaine(e) { e.semaineStats = { recoltes: 0, etoiles: 0, produits: 0, fleurs: 0, commande: false, precieux: 0 }; }

export function finSemaine(e, rnd = Math.random) {
  const evts = [], mois = moisDeSemaine(e);
  for (const tid of ORDRE_TERROIRS) {
    const T = e.terroirs[tid]; if (!T.ouvert) continue;
    // l'augmentorium libère les micro-guêpes, les fruits laissés au sol relancent les mouches
    if (T.augmento > 0) { T.guepes = 3; T.augmento = 0; fiche(e, 'r:guepes'); evts.push({ type: 'guepes', tid, msg: 'Des micro-guêpes s\'échappent de l\'augmentorium : la pression des mouches baisse.' }); }
    if (T.piques > 0) T.pression = borne(T.pression + 0.04 * T.piques, 0, trankil(e) ? 0.35 : 1);
    if (T.paille > 0) T.paille--; if (T.fumure > 0) T.fumure--; if (T.pieges > 0) T.pieges--; if (T.guepes > 0) T.guepes--;
    if (e.meteo.cyclone) T.prepare = false;
    T.cases.forEach((cs, i) => {
      const p = cs.plante; if (!p || p.mort) return; const c = CULTURES[p.id];
      p.age++;
      // production des cultures en série (un pied pincé cette semaine donne un fruit de moins)
      if (c.type === 'continue' && p.prog >= 1 && p.sante > 0.4) {
        const n = Math.max(1, Math.round(c.rendement * (0.6 + 0.4 * p.sante) * qualiteTerroir(c, tid) - (p.pinceSemaine ? 1 : 0)));
        for (let k = 0; k < n; k++) p.fruits.push({ j: 0 });
        if (p.fruits.length > 8) p.fruits.splice(0, p.fruits.length - 8);
      }
      p.pinceSemaine = false;
      // fleurs des lianes : elles s'ouvrent pour un seul matin, à polliniser la semaine qui vient
      if (c.type === 'liane') {
        if (p.fleurs > 0 && !p.pollinise) evts.push({ type: 'fane', tid, i, msg: `Les fleurs de ${c.nom.toLowerCase()} non pollinisées sont tombées.` });
        p.fleurs = 0; p.pollinise = false;
        if (p.prog >= 1 && p.tuteur) {
          const F = c.fleurs, prochainMois = moisDeSemaine(e, e.semaine + 1);
          const stress = p.ombrage != null && e.semaine + 1 - p.ombrage >= F.stress && e.semaine + 1 - p.ombrage < F.stress + 5;
          const saisonFleur = F.mois.includes(prochainMois);
          if (stress || saisonFleur) {
            const [a, b] = F.parSemaine; let n = a + Math.floor(rnd() * (b - a + 1));
            if (stress) n = Math.round(n * 1.5); if (!stress && c.id === 'vanille' && p.ombrage == null) n = Math.max(1, n - 1);
            p.fleurs = Math.round(n * (0.5 + 0.5 * p.sante));
            if (p.fleurs) evts.push({ type: 'fleur', tid, i, msg: `${p.fleurs} fleur${p.fleurs > 1 ? 's' : ''} de ${c.nom.toLowerCase()} s'ouvriront cette semaine : à polliniser vite !` });
          }
          if (p.ombrage != null && e.semaine + 1 - p.ombrage >= F.stress + 5) p.ombrage = null;
        }
      }
    });
  }
  // ateliers qui dépendent du temps : séchage au soleil et affinage
  for (const a of [...e.ateliers]) {
    const et = ATELIERS[a.id].etapes[a.etape]; if (!et) continue;
    if (et.type === 'soleil') {
      a.jours += e.meteo.jours.kaz.filter(j => j.etat === 'soleil' || j.etat === 'alize').length;
      if (a.jours >= et.jours) { a.etape++; a.jours = 0; const r = terminerSiFini(e, a); evts.push({ type: 'atelier', msg: r.fini ? r.msg : `${ATELIERS[a.id].produit} : le séchage est fini.` }); }
      else evts.push({ type: 'atelier', msg: `Séchage en cours : ${a.jours}/${et.jours} jours de beau temps.` });
    } else if (et.type === 'attendre') {
      a.semaines++; if (a.semaines >= et.semaines) { a.etape++; a.semaines = 0; const r = terminerSiFini(e, a); evts.push({ type: 'atelier', msg: r.msg }); }
    }
  }
  // déblocage des terroirs
  for (const tid of ORDRE_TERROIRS) {
    const T = e.terroirs[tid], seuil = Math.ceil(TERROIRS[tid].deblocage * (trankil(e) ? 0.7 : 1));
    if (!T.ouvert && e.recoltesTotal >= seuil) {
      T.ouvert = true; if (!trankil(e)) for (const [k, v] of Object.entries(CADEAUX[tid])) ajouter(e.stock, k, v);
      if (tid === 'ouest') { e.outils.tuyau = true; }
      if (tid === 'cilaos') { e.outils.goutte = true; }
      evts.push({ type: 'terroir', tid, msg: `Nouveau terroir : ${TERROIRS[tid].nom} (${TERROIRS[tid].lieu}) !` + (tid === 'ouest' ? ' Le tuyau d\'arrosage arrive aussi.' : '') });
    }
  }
  if (mois === 10) fiche(e, 'h:safranfete');
  if (e.recoltes['vanille verte']) fiche(e, 'h:igp');
  // bilan
  const st = e.semaineStats || { recoltes: 0, etoiles: 0, produits: 0, fleurs: 0, commande: false, precieux: 0 };
  const score = st.etoiles * 10 + st.recoltes * 3 + st.produits * 15 + st.fleurs * 2 + (st.commande ? 20 : 0);
  e.scoreTotal += score;
  const bilan = { semaine: e.semaine, score, ...st, evts: [...evts] };
  e.semaine++;
  e.coupsBonus = st.commande ? 1 : 0;
  e.coups = coupsMax(e);
  genererMeteo(e, rnd);
  if (!e.commande) nouvelleCommande(e, rnd);
  return bilan;
}

// ------------------------------------------------------------- commandes des voisins
export function nouvelleCommande(e, rnd = Math.random) {
  const possibles = VOISINS.filter(v => produitAccessible(e, v.demande));
  if (!possibles.length) { e.commande = null; return; }
  const v = possibles[Math.floor(rnd() * possibles.length)]; e.commande = { ...v };
}
function produitAccessible(e, prod) {
  const base = { breds: 'chouchou', 'vanille noire': 'vanille', 'safran en poudre': 'safran', 'lentilles propres': 'lentille' }[prod] || prod;
  const c = CULTURES[base]; if (!c) return false;
  return ORDRE_TERROIRS.some(t => e.terroirs[t].ouvert && (c.ideal.includes(t) || c.ok.includes(t)));
}
export function livrerCommande(e) {
  const c = e.commande; if (!c) return echec('Pas de commande.');
  const reserve = c.demande in e.produits ? e.produits : e.recoltes;
  if ((reserve[c.demande] || 0) < c.n) return echec(`Il te faut ${c.n} ${libelle(c.demande, c.n)}.`);
  reserve[c.demande] -= c.n; e.commande = null; if (e.semaineStats) e.semaineStats.commande = true;
  return { ok: true, msg: `${c.nom} te remercie ! Un coup de main en plus la semaine prochaine.` };
}

// ------------------------------------------------------------- sortie goyaviers (avril à juin, dans les Hauts)
export function sortieGoyaviersPossible(e) { const m = moisDeSemaine(e); return [3, 4, 5].includes(m) && e.derniereSortie !== e.semaine && (e.terroirs.est.ouvert || e.terroirs.salazie.ouvert || trankil(e)); }
export function finSortieGoyaviers(e, n) {
  e.derniereSortie = e.semaine; ajouter(e.recoltes, 'goyavier', n); fiche(e, 'c:goyavier');
  if (n > 0) { e.recoltesTotal += 1; const et = n >= 15 ? 3 : n >= 8 ? 2 : 1; e.etoilesTotal += et; if (e.semaineStats) { e.semaineStats.recoltes++; e.semaineStats.etoiles += et; } }
  return { ok: true, msg: `${n} goyaviers cueillis à la Plaine des Palmistes.` };
}

/** Sauvegarde : l'état est déjà un objet simple. */
export const serialiser = e => JSON.stringify(e);
export function charger(txt) { try { const e = JSON.parse(txt); return e && e.v === VERSION ? e : null; } catch { return null; } }
