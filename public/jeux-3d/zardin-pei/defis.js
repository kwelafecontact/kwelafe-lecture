// =====================================================================
// Zardin Péi · défis de la semaine (refonte)
// Trois petits buts concrets par semaine de jeu, choisis selon l'état du
// zardin pour être toujours faisables, y compris en mode trankil.
// Les trois réussis : la famille vient aider, +1 coup de main la semaine
// suivante. Rien ne se perd si on n'y arrive pas : pas de minuteur, pas de
// série cassée. Module pur (aucun accès au DOM), testé sous Node.
// =====================================================================
import { saisonDe } from './donnees.js';
import * as M from './moteur.js';

export const DEFIS = {
  planter: { icone: '🌱', txt: n => n > 1 ? `Plante ${n} cultures` : 'Plante une culture' },
  ideal: { icone: '★', txt: () => 'Plante une culture sur son terroir idéal ★' },
  meteo: { icone: '⛅', txt: () => 'Regarde le bulletin météo de la semaine' },
  recolter: { icone: '🧺', txt: n => n > 1 ? `Récolte ${n} fois` : 'Fais une récolte' },
  parfait: { icone: '🌟', txt: () => 'Réussis une récolte parfaite ★★★' },
  geste: { icone: '✋', txt: () => 'Fais un geste de jardinier (tuteur, repiquage, brèdes…)' },
  polliniser: { icone: '🌼', txt: n => n > 1 ? `Pollinise ${n} fleurs` : 'Pollinise une fleur' },
  pailler: { icone: '🌾', txt: () => 'Paille une parcelle pour garder l\'humidité' },
  livrer: { icone: '🤝', txt: () => 'Livre la commande du voisinage' },
  visiter: { icone: '🗺️', txt: () => 'Va voir un autre terroir de l\'île' },
  humidite: { icone: '💧', txt: () => 'Finis la semaine sans plante assoiffée' },
  carnet: { icone: '📒', txt: () => 'Lis une nouvelle fiche du carnet' },
};

const plantes = e => {
  const out = [];
  for (const [tid, T] of Object.entries(e.terroirs)) if (T.ouvert) T.cases.forEach((cs, i) => { const L = M.lirePlante(e, tid, i); if (L && L.stade !== 'mort') out.push({ tid, i, L }); });
  return out;
};
const casesLibres = e => Object.values(e.terroirs).filter(T => T.ouvert).reduce((n, T) => n + T.cases.filter(cs => !cs.plante).length, 0);
const peutPlanter = e => casesLibres(e) > 0 && (M.trankil(e) || Object.values(e.stock).some(n => n > 0));

/** Choisit les trois défis de la semaine. rnd : hasard (remplaçable pour les tests). */
export function nouveauxDefis(e, rnd = Math.random) {
  let liste;
  if (e.semaine === 0) liste = [['planter', 3], ['ideal', 1], ['meteo', 1]];
  else {
    const P = plantes(e), prets = P.filter(x => x.L.peutRecolter).length, bientot = P.filter(x => x.L.peutRecolter || (x.L.p.prog || 0) >= 0.75).length;
    const cand = [];
    if (bientot) cand.push(['recolter', Math.max(1, Math.min(3, bientot)), 3]);
    if (prets) cand.push(['parfait', 1, 1.5]);
    if (peutPlanter(e)) { cand.push(['planter', Math.min(2, casesLibres(e)), 1.2]); cand.push(['ideal', 1, 1]); }
    if (P.some(x => x.L.gestes.some(g => g !== 'polliniser'))) cand.push(['geste', 1, 2]);
    const fleurs = P.reduce((n, x) => n + (x.L.fleurs || 0), 0); if (fleurs) cand.push(['polliniser', Math.min(3, fleurs), 2.5]);
    if (saisonDe(M.moisDeSemaine(e)) === 'seche' && P.length) cand.push(['pailler', 1, 1.2]);
    if (e.commande) { const c = e.commande, r = c.demande in e.produits ? e.produits : e.recoltes; if ((r[c.demande] || 0) >= c.n - 1) cand.push(['livrer', 1, 2]); }
    if (Object.values(e.terroirs).filter(T => T.ouvert).length > 1) cand.push(['visiter', 1, 0.8]);
    if (P.length) cand.push(['humidite', 1, 1]);
    if (e.fiches.length < 30) cand.push(['carnet', 1, 0.4]);
    cand.push(['meteo', 1, 0.3]);
    liste = [];
    while (liste.length < 3 && cand.length) {
      const tot = cand.reduce((s, c) => s + c[2], 0); let r = rnd() * tot, k = 0;
      for (; k < cand.length - 1; k++) { r -= cand[k][2]; if (r < 0) break; }
      const [id, n] = cand.splice(k, 1)[0]; liste.push([id, n]);
    }
  }
  e.defis = { semaine: e.semaine, liste: liste.map(([id, n]) => ({ id, n, prog: 0, fait: false })), recompense: false };
  return e.defis;
}

/** Les défis de la semaine en cours (les crée au besoin, par exemple sur une ancienne sauvegarde). */
export function defisDe(e) { if (!e.defis || e.defis.semaine !== e.semaine) nouveauxDefis(e); return e.defis; }

/** Le jeu signale ce qui vient de se passer. Renvoie les défis qui viennent d'être réussis. */
export function signaler(e, id, n = 1) {
  const D = defisDe(e), faits = [];
  for (const d of D.liste) if (d.id === id && !d.fait) { d.prog = Math.min(d.n, d.prog + n); if (d.prog >= d.n) { d.fait = true; faits.push(d); } }
  return faits;
}

/** À la fin des 7 jours, avant le bilan : vérifie le défi d'humidité. */
export function verifierFinSemaine(e) {
  const P = plantes(e);
  return P.length && !P.some(x => x.L.besoins.includes('soif')) ? signaler(e, 'humidite') : [];
}

export const tousFaits = e => { const D = defisDe(e); return D.liste.length > 0 && D.liste.every(d => d.fait); };
export const nbFaits = e => defisDe(e).liste.filter(d => d.fait).length;
export const texte = d => DEFIS[d.id].txt(d.n);
