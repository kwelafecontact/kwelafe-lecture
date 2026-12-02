// Fèrm Péi : besoins, demandes, livraisons et conséquences.
// Le joueur possède tous les objets. Chaque foyer consomme chaque jour, a besoin d'outils pour travailler,
// et demande ce qui lui manque. Sans nourriture : faim puis mort. Sans soins : jardin abandonné, kaz en ruine.
import { OBJ, prixDe, nomDe, icDe } from './objets.js';

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
export const JOURS_MOIS = 28;   // mois de jeu : 28 jours (simplification)
export const dateJeu = jour => { const j = Math.max(0, jour - 1); return { mois: Math.floor(j / JOURS_MOIS) % 12, jm: j % JOURS_MOIS + 1 }; };
export const libDate = jour => { const d = dateJeu(jour); return d.jm + ' ' + MOIS[d.mois].toLowerCase(); };

// Outils nécessaires par activité : sans l'outil, la tâche est impossible
export const OUTIL_DE = { canne: 'sabre-a-canne', cafe: 'panier-de-cueillette', girofle: 'perche-a-girofle', bois: 'hache', geranium: 'serpette', mais: 'panier-de-cueillette', patate: 'bêche', chouchou: 'panier-de-cueillette', jardin: 'arrosoir', peche: 'ligne-de-peche', vouve: 'nasse-vouve', releve: 'nasse-vouve', fumer: 'marmite-en-fonte' };
OUTIL_DE.patate = 'beche'; OUTIL_DE.vouve = 'nasse-vouve'; OUTIL_DE.releve = 'nasse-vouve';
const USURE = 0.06;   // fraction d'usure par tâche

const REPAS = ['riz', 'grains-rouges', 'lentilles', 'pain', 'farine-de-manioc'];
const ACCOMP = ['poulet', 'poisson-frais', 'boucane', 'saucisse', 'oeufs', 'morue-sechee', 'cochon'];
const LEGUME = ['chouchou', 'bredes-mafane', 'patate-douce', 'giraumon', 'tomate', 'oignon', 'manioc'];
const DEPART = {
  'riz': 14, 'grains-rouges': 3, 'huile-de-tournesol': 3, 'sel': 2, 'sucre-roux': 3, 'bois-de-chauffe': 10, 'allumettes': 3, 'savon-de-marseille': 2,
  'poulet': 3, 'oeufs': 6, 'chouchou': 4, 'tomate': 3, 'oignon': 3, 'planches-de-bois': 3, 'clous': 3, 'peinture-blanche': 1,
};
export const slugs = l => l;
const sl = n => n.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ID = n => (OBJ[n] ? n : sl(n));
const OUTILS_BASE = ['sabre-a-canne', 'panier-de-cueillette', 'perche-a-girofle', 'hache', 'serpette', 'beche', 'arrosoir', 'ligne-de-peche', 'nasse-vouve', 'marmite-en-fonte'];

export function creerFoyer(id) {
  const f = { stock: {}, outils: {}, argent: 20, dette: 0, faim: 0, mort: false, kaz: 1, demandes: {}, mal: 0, abandon: 0 };
  for (const k in DEPART) if (OBJ[k]) f.stock[k] = DEPART[k] + ((Number(id) || 0) % 3);
  OUTILS_BASE.forEach((o, i) => { if (OBJ[o] && ((Number(id) || 0) + i) % 3 !== 0) f.outils[o] = 1; });   // chacun possède une partie des outils : il devra demander les autres
  return f;
}
export const a = (f, k) => f.stock[k] || 0;
const prend = (f, k, n = 1) => { if ((f.stock[k] || 0) >= n) { f.stock[k] -= n; return true; } return false; };
export const demander = (f, k, n, raison) => demande(f, k, n, raison);
const demande = (f, k, n, raison) => { if (!OBJ[k]) return; const d = f.demandes[k]; if (!d) f.demandes[k] = { n, raison }; else d.n = Math.max(d.n, n); };

// un jour passe : repas, consommation, usure du logement, jardin
export function jourSuivant(f, id, ctx = {}) {
  const ev = [];
  if (f.mort) return ev;
  f.argent += 12 + Math.round((ctx.travail || 0) * 1.5);
  if (f.dette > 0) { const r = Math.min(f.argent, f.dette); f.argent -= r; f.dette -= r; ev.push({ t: 'remb', n: r }); }
  // repas : une base (riz...), un accompagnement, un légume
  const base = REPAS.find(k => a(f, k) > 0), acc = ACCOMP.find(k => a(f, k) > 0), leg = LEGUME.find(k => a(f, k) > 0);
  if (base) { prend(f, base); if (acc && Math.random() < 0.8) prend(f, acc); if (leg) prend(f, leg); f.faim = Math.max(0, f.faim - 1); }
  else if (leg || acc) { prend(f, leg || acc); f.faim += 0.5; }
  else f.faim += 1;
  if (f.faim >= 3) ev.push({ t: 'faim', n: f.faim });
  if (f.faim >= 6) { f.mort = true; ev.push({ t: 'mort' }); return ev; }
  // consommations
  if (!prend(f, 'bois-de-chauffe')) demande(f, 'bois-de-chauffe', 8, 'Pour cuisiner');
  if (Math.random() < 0.4) prend(f, 'huile-de-tournesol'); if (Math.random() < 0.3) prend(f, 'sel'); if (Math.random() < 0.25) prend(f, 'allumettes'); if (Math.random() < 0.2) prend(f, 'savon-de-marseille');
  // logement : la kaz se dégrade, l'entretien demande planches, clous et peinture
  f.kaz = Math.max(0, f.kaz - 0.035 - (ctx.pluie ? 0.02 : 0));
  if (f.kaz < 0.75 && a(f, 'planches-de-bois') > 0 && a(f, 'clous') > 0) { prend(f, 'planches-de-bois'); prend(f, 'clous'); f.kaz = Math.min(1, f.kaz + 0.3); ev.push({ t: 'repare' }); }
  else if (f.kaz < 0.75) { demande(f, 'planches-de-bois', 4, 'Ma kaz s’abîme'); demande(f, 'clous', 6, 'Ma kaz s’abîme'); }
  if (f.kaz < 0.35) ev.push({ t: 'ruine' });
  // jardin : sans arrosoir ni graines, il se dégrade puis est abandonné
  if (!(f.outils.arrosoir > 0)) f.abandon += 1; else f.abandon = Math.max(0, f.abandon - 0.5);
  // besoins prévisibles
  if (a(f, base || 'riz') < 4) demande(f, 'riz', 12, 'Pour manger');
  for (const k of ['grains-rouges', 'huile-de-tournesol', 'sel', 'sucre-roux', 'allumettes', 'savon-de-marseille', 'oeufs', 'poulet', 'chouchou']) if (a(f, k) < 2) demande(f, k, 6, 'Pour la cuisine');
  for (const k of OUTILS_BASE) if (!(f.outils[k] > 0.15)) demande(f, k, 1, 'Pour mon travail');
  if (ctx.fete) for (const k of ctx.fete) demande(f, k, 2, 'Pour la fête');
  return ev;
}
// l'outil d'une tâche : présent ? (la tâche en consomme un peu)
export const aOutil = (f, k) => { const o = OUTIL_DE[k]; return !o || !OBJ[o] || (f.outils[o] || 0) > 0.05; };
export function useOutil(f, k) { const o = OUTIL_DE[k]; if (o && f.outils[o] > 0) { f.outils[o] = Math.max(0, f.outils[o] - USURE); if (f.outils[o] < 0.15) demande(f, o, 1, 'Mon outil est usé'); } }
export const manque = (f, k) => { const o = OUTIL_DE[k]; if (!o) return null; if (!OBJ[o]) return null; if ((f.outils[o] || 0) > 0.05) return null; demande(f, o, 1, 'Il me manque cet outil'); return o; };
export const OUTILS_NOMS = new Set(OUTILS_BASE);
// prix de vente au village (marge du joueur) et livraison
export const prixVente = (k, n) => Math.max(1, Math.ceil(prixDe(k) * n * 1.25));
export function livrer(f, k, n) {
  const d = f.demandes[k]; if (!d) return null; const q = n || d.n, cout = prixVente(k, q);
  if (OUTILS_BASE.includes(k) && d.n === 1 && !(f.outils[k] > 0.15)) f.outils[k] = 1; else f.stock[k] = (f.stock[k] || 0) + q;
  const payeMaintenant = Math.min(f.argent, cout); f.argent -= payeMaintenant; f.dette += cout - payeMaintenant;
  delete f.demandes[k]; if (f.faim > 0 && ['riz', 'pain', 'lentilles', 'grains-rouges'].includes(k)) f.faim = Math.max(0, f.faim - 1);
  return { n: q, cout, paye: payeMaintenant, credit: cout - payeMaintenant };
}
export const liste = f => Object.entries(f.demandes).map(([k, d]) => ({ k, nom: nomDe(k), ic: icDe(k), n: OUTILS_BASE.includes(k) ? 1 : d.n, raison: d.raison, cout: prixVente(k, OUTILS_BASE.includes(k) ? 1 : d.n) }));
export const urgence = f => f.faim >= 2 || f.kaz < 0.4;
