// Fèrm Péi : la vie du village d'autrefois (simulation).
// Un jour dure 12 minutes (1 heure de jeu = 30 s). Chaque villageois a son métier : il se réveille, travaille
// (canne, café, girofle, bois, bêtes, marché), déjeune, rend visite à un ami, soupe, danse le samedi soir et dort.
// La charrette à bœufs porte la canne coupée jusqu'à la rhumerie. Le marché vend le café, le girofle et la canne.
// Des événements bloquent la vie du village (arbre tombé, roue cassée) : seul le joueur peut les lever.
import * as BAP from './batiments-photo.js';
import * as BP from './betes-photo.js';
import * as HAB from './habitants-photo.js';
import * as MAINS from './mains-photo.js';
import * as ARP from './arbres-photo.js';
import { VILLAGEOIS } from './donnees.js';
import { KAZ_STYLES, kazGeom } from './dessin.js';
import { FAITS } from './patrimoine.js';
import { creerFoyer, jourSuivant, aOutil, useOutil, manque, livrer, liste, urgence, demander, libDate, dateJeu, MOIS, OUTIL_DE, a as stockDe } from './besoins.js';
import { nomDe, icDe, OBJ } from './objets.js';
import { lampadaires, dessinerLampadaire, dessinerParc, PARCS } from './parcs.js';
import { COMM, OUVERT, PRODUITS_BOULANGERIE, PRODUITS_MAIRIE, PRODUITS_MARCHE, SERVICES, nomService, dessinerBoulangerie, dessinerMairie, dessinerPompiers, dessinerPolice, dessinerUsine, campagne } from './commerces.js';
import { creerAme, majAme, dominante, souvenir, climat, PAROLES_EMO } from './ame.js';
import { EGLISE, MOSQUEE, TEMPLE, BOUTIQUE, dessinerEglise, dessinerMosquee, dessinerTemple, dessinerBoutique, dessinerVouve, dessinerFumoir, dessinerBarque, BARQUES } from './lieux.js';

export const METIERS = [   // un ou plusieurs métiers par villageois
  { m: ['cafe', 'soins'], nom: 'cueille le café et soigne les bêtes' },
  { m: ['canne', 'charrette'], nom: 'coupe la canne et mène la charrette' },
  { m: ['marche'], nom: 'tient le marché' },
  { m: ['bois'], nom: 'coupe du bois' },
  { m: ['canne'], nom: 'coupe la canne' },
  { m: ['girofle', 'marche'], nom: 'cueille le girofle et vend au marché' },
  { m: ['charrette', 'bois'], nom: 'conduit la charrette et coupe du bois' },
  { m: ['marche', 'cafe'], nom: 'vend le café au marché' },
  { m: ['canne', 'girofle'], nom: 'coupe la canne et cueille le girofle' },
  { m: ['soins'], nom: 'soigne les bêtes' },
];
const ACT = {
  canne: { ic: '🪓', txt: 'Je coupe la canne', d: 13 }, cafe: { ic: '☕', txt: 'Je cueille le café', d: 14 },
  girofle: { ic: '🌿', txt: 'Je cueille le girofle', d: 14 }, bois: { ic: '🪓', txt: 'Je coupe du bois', d: 14 },
  geranium: { ic: '🌸', txt: 'Je coupe le géranium', d: 14 },
  mais: { ic: '🌽', txt: 'Je cueille le maïs', d: 13 }, patate: { ic: '🍠', txt: 'J’arrache les patates douces', d: 13 }, chouchou: { ic: '🥒', txt: 'Je cueille les chouchous', d: 13 },
  fumer: { ic: '🍖', txt: 'Je fume le boucané', d: 18 }, vouve: { ic: '🪝', txt: 'Je pose ma vouve', d: 14 }, releve: { ic: '🐟', txt: 'Je relève ma vouve', d: 12 },
  jardin: { ic: '🌺', txt: 'J’arrose mes fleurs', d: 6 },
  gep: { ic: '🐝', txt: 'Rod lo gèp : je cherche un nid de guêpes', d: 16 }, tangue: { ic: '🐕', txt: 'Je chasse le tangue avec mon chien', d: 18 }, peche: { ic: '🎣', txt: 'Je pêche', d: 18 }, soins: { ic: '🌾', txt: 'Je soigne les bêtes', d: 12 }, marche: { ic: '🧺', txt: 'Je vends au marché', d: 18 },
};
// chasse aux guêpes (rod lo gèp), chasse au tangue avec un chien, pêche : étapes par fraction du temps de l'activité
const ETAPES = {
  fumer: [[0, 'Je sale et j’épice la viande'], [0.34, 'J’allume le feu de bois sous le fumoir'], [0.7, 'La viande boucane dans la fumée']],
  vouve: [[0, 'Je choisis le canal de la rivière'], [0.4, 'Je plante les piquets'], [0.75, 'Je tends le filet de la vouve']],
  releve: [[0, 'Je vais voir ma vouve'], [0.4, 'Je soulève la nasse'], [0.75, 'Des bichiques ! Je les verse dans le panier']],
  gep: [[0, 'Je repère le nid de guêpes'], [0.34, 'J’enfume le nid : les guêpes s’éloignent'], [0.7, 'Je prélève le nid et ses larves']],
  tangue: [[0, 'Mon chien cherche la piste'], [0.4, 'Le chien aboie : un tangue !'], [0.72, 'Je prends le tangue à la main']],
  peche: [[0, 'Je lance la ligne'], [0.3, 'J’attends que ça morde'], [0.75, 'Ça mord ! Je remonte le poisson']],
};
// jardins créoles fleuris (plantes des vieux jardins de La Réunion : anthurium, hibiscus, bougainvillier, aloe vera, géranium rosat, basilic, rose ancienne, orchidée)
const FLEURS = ['anthurium', 'hibiscus', 'bougainvillier', 'rose', 'geranium', 'orchidee', 'aloe', 'basilic'];
const NOM_FLEUR = { anthurium: 'anthurium', hibiscus: 'hibiscus', bougainvillier: 'bougainvillier', rose: 'rose ancienne', geranium: 'géranium rosat', orchidee: 'orchidée', aloe: 'aloe vera', basilic: 'basilic' };
const JARDINIERS = [0, 2, 5, 7, 10, 11, 12, 13];
// semaine : le jour 1 est un lundi ; samedi = jour % 7 === 6 ; marché de fruits et légumes les mardi, jeudi et samedi (6 h à 13 h)
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const jsem = s => s.jour % 7;
const marcheOuvert = s => [2, 4, 6].includes(jsem(s)) && s.h >= 6 && s.h < 13;
const boutiqueOuverte = s => s.h >= 7 && s.h < 18 && !(jsem(s) === 0 && s.h >= 12);
export const CHAMPS_VIVRIERS = [{ c: 'mais', x0: 1900, y0: 840, x1: 2100, y1: 990 }, { c: 'patate', x0: 2020, y0: 2000, x1: 2220, y1: 2150 }, { c: 'chouchou', x0: 260, y0: 1640, x1: 460, y1: 1790 }, { c: 'mais', x0: 2140, y0: 1800, x1: 2340, y1: 1950 }];
// la boutique chinoise : économie locale (prix qui bougent selon le stock), monnaie du jeu = ☆
const PANTRY = ['luil', 'farine', 'ris', 'sik'], NOM_PAN = { luil: 'huile', farine: 'farine', ris: 'riz', sik: 'sucre' }, DON_PAN = { luil: 'in boutèy luil', farine: 'in sak farine', ris: 'in sak ri', sik: 'in ti sak sik' };
const PRIX_BASE = { luil: 8, farine: 5, ris: 6, sik: 4 };
const FUMOIRS = [0, 3, 5];
// devant la kaz, à gauche de la plate-bande : contre le pignon, la vue isométrique le cachait
const fumPos = i => BAP.actif ? { x: KAZ_X[i] - 140, y: KAZ_Y + 58 } : { x: KAZ_X[i] - KAZ_STYLES[i % KAZ_STYLES.length].W / 2 - 40, y: KAZ_Y - 8 };
// vraies recettes réunionnaises, étape par étape
const RECETTES = [
  { nom: 'carry poulet', e: ['Je coupe l’oignon, l’ail et le gingembre', 'Je fais dorer le poulet avec l’oignon', 'Le carry mijote avec le thym et le safran péi', 'Carry poulet, riz et rougail tomate : à table !'] },
  { nom: 'carry cochon', e: ['Je coupe le cochon en morceaux', 'Je fais revenir l’oignon, l’ail et le gingembre', 'Le carry cochon mijote doucement avec le thym', 'Carry cochon, riz et grains : à table !'] },
  { nom: 'rougail saucisse', e: ['Je fais griller les saucisses sur le feu de bois', 'Je fais revenir l’oignon et les tomates', 'Je mélange avec le gingembre et le piment', 'Rougail saucisse et riz blanc : à table !'] },
  { nom: 'carry boucané', e: ['Je fais bouillir le boucané pour le dessaler', 'Je fais revenir l’oignon, la tomate et le thym', 'Le boucané mijote dans le carry', 'Carry boucané, riz et brèdes : à table !'] },
];
const PRIX_NEW = { mais: 3, patate: 4, chouchou: 3, boucane: 11 };
const PRIX = { canne: 3, cafe: 9, girofle: 12, geranium: 14, ...PRIX_NEW };
const PRODUIT = ['canne', 'cafe', 'girofle', 'geranium', 'mais', 'patate', 'chouchou', 'boucane'], NOM_P = { canne: 'canne', cafe: 'café', girofle: 'girofle', geranium: 'géranium', mais: 'maïs', patate: 'patate douce', chouchou: 'chouchou', boucane: 'boucané' };
const CULT = { canne: 'kann', girofle: 'jirof' };
export const MARCHE = { x: 960, y: 452 }, CHAMP = { x: 1534, y: 1556 };
export const CHAMPS_CANNE = [{ x0: 58, y0: 700, x1: 200, y1: 1800 }, { x0: 70, y0: 2240, x1: 540, y1: 2530 }, { x0: 1560, y0: 1470, x1: 2000, y1: 1630 }, { x0: 1062, y0: 1430, x1: 1190, y1: 1930 }, { x0: 2762, y0: 520, x1: 2990, y1: 840 }, { x0: 712, y0: 2370, x1: 1090, y1: 2540 }, { x0: 2330, y0: 2090, x1: 2640, y1: 2230 }, { x0: 2900, y0: 2370, x1: 3300, y1: 2500 }];
const JOUR_S = 720, LONG_JOUR = 24;
// les sept kaz du village : chaque kaz a son parc animal avec ses propres animaux (jamais la même quantité d'une kaz à l'autre)
export const KAZ_X = [160, 470, 2060, 2430, 2740, 3190, 3360], KAZ_Y = 374;
export const KAZ_DE = [0, 1, 2, 3, 4, 4, 5, 0, 1, 6, 5, 6, 3, 2];     // Zélie et Maëva, Jo et Kévin, Marcel et Josiane partagent leur kaz
const KAZ_ANIMAUX = [
  { poule: 5, canard: 0, oie: 2, chien: 1, chat: 0 }, { poule: 3, canard: 2, oie: 0, chien: 0, chat: 1 }, { poule: 2, canard: 4, oie: 1, chien: 1, chat: 0 },
  { poule: 0, canard: 3, oie: 3, chien: 0, chat: 1 }, { poule: 4, canard: 1, oie: 0, chien: 1, chat: 1 }, { poule: 6, canard: 0, oie: 1, chien: 0, chat: 0 }, { poule: 1, canard: 2, oie: 2, chien: 1, chat: 1 },
];
const COUL = { poule: ['#f6ecd8', '#b8482a', '#7a4a2a', '#2a2a2a', '#e8c070'], canard: ['#f6f2e6', '#8a6a40', '#3a5a3a'], chien: ['#8a5a2a', '#2a2a2a', '#d8c090'], chat: ['#d89a50', '#4a4a4a', '#e8e0d0', '#2a2a2a'] };
// conversations en créole réunionnais (à valider avec la graphie de l'Académie)
const CAUSERIES = [
  ['Bonzour, koman i lé ?', 'Mi lé byin, mèrsi. È ou ?'], ['Kosa ou i fé zordi ?', 'Mi koup kann pou la sharèt.'], ['Zordi i fé shod !', 'Wi, alon bwar in ti kafé !'],
  ['Mi sava o marshé vann mon kafé.', 'Bonn shans ! Mi artrouv ou la-ba.'], ['Mi donn a manzé bann poul.', 'Mi koné, zot i atann ou.'], ['Samdi swar i ni in bal !', 'Wi, mi sar dansé ziska la nwit !'],
  ['Mi artourn la kaz, i fé nwar.', 'Bonn nwit, a demin !'], ['Mi koup in ti boi pou lo fé.', 'Bon travay, mon zami !'], ['Ou la pa vi mon ti shien ?', 'Wi, i gambade dann lo zardin.'],
  ['Mèrsi pou lo ti kafé !', 'Pa de kwa, i fé plézir.'], ['Boudié i éklèr zordi !', 'Wi, lo tan lé bon pou la kann.'], ['I sa fé in ti kari pou midi.', 'Mmm, mi sant lo bon kari d\'ici !'],
];
const CAUSERIES_PB = [['Lo shemin lé bloké !', 'Fo ède, mi ariv !'], ['In gro pié d\'bwa lé tonbé !', 'Alon ranmas sa vitman !']];
const CAUSERIES_PLUIE = [['I tonm lo lapli, pran out parapli !', 'Mèrsi, mi lé paré.'], ['Lo shemin i vien bouèr !', 'Fé atansion, i glis !']];
const AIDES = ['fann du bois', 'arrozé lo zardin', 'répar la barièr', 'porté de l\'o'];
const fase = (h, jour) => h < 5.5 || h >= 22 ? 'nuit' : h < 7 ? 'reveil' : h < 12 ? 'travail' : h < 13.5 ? 'dej' : h < 17 ? 'travail' : h < 19 ? 'visite' : h < 22 ? (jour % 7 === 6 ? 'fete' : 'soir') : 'nuit';
const NOM_FASE = { nuit: '🌙 Nuit', reveil: '🐓 Réveil', travail: '⚒ Au travail', dej: '🍲 Déjeuner', visite: '🤝 Visites', soir: '🏠 Soirée', fete: '🎶 Bal du samedi' };
// calendrier des fêtes (mois de jeu de 28 jours ; dates simplifiées, à valider) : mois:jour -> fête
const CAL = { '0:1': 'pandiale', '1:12': 'chinois', '1:20': 'cavadee', '2:20': 'aid', '6:21': 'choca', '8:19': 'salette', '9:14': 'lentilles', '10:8': 'dipavali', '11:20': 'desanm', '11:25': 'noel' };
const evtDuJour = s => { if (V0.forceEvt) return V0.forceEvt; const d = dateJeu(s.jour), c = CAL[d.mois + ':' + d.jm]; if (c) return c; const j = jsem(s); if (j !== 6 && j !== 0) return null; const sem = Math.floor((s.jour + 1) / 7) % 4; return sem === 1 ? 'vacoa' : sem === 2 ? 'chouchou' : null; };
const V0 = {};
const EVT = {
  vacoa: { nom: '🧺 Fèt Vakoa', titre: 'FÈT VAKOA', stand: ['🧺', '👜', '🎩'], tresse: 'Je tresse un panier en vacoa', mange: 'Je goûte le carry saucisse et le palmiste', danse: 'On danse au bal de la fête du vacoa !', ban: '#8a6a2a' },
  pandiale: { nom: '🔥 Marche sur le feu (Pandialé)', titre: 'PANDIALÉ', stand: ['🔥', '🌺', '🥥'], tresse: 'Je prépare les fleurs d’offrande', mange: 'Je mange le repas végétarien du temple', danse: 'On chante et on danse pour Pandialé !', ban: '#b3401a', besoin: ['fleurs-d-offrande', 'bois-de-brasier', 'noix-de-coco-d-offrande'] },
  chinois: { nom: '🐉 Nouvel an chinois', titre: 'NOUVEL AN CHINOIS', stand: ['🏮', '🥟', '🧧'], tresse: 'J’accroche les lanternes rouges', mange: 'Je mange des nems et des gâteaux de riz', danse: 'On regarde la danse du dragon !', ban: '#c4202a', besoin: ['lanternes-rouges', 'dragon-en-tissu', 'petards'] },
  cavadee: { nom: '🦚 Cavadee', titre: 'CAVADEE', stand: ['🦚', '🌼', '🥛'], tresse: 'Je prépare le cavadee de fleurs', mange: 'Je mange après le jeûne', danse: 'On suit la procession en chantant !', ban: '#d19a1b', besoin: ['guirlandes-de-fleurs', 'encens', 'bananes-d-offrande'] },
  dipavali: { nom: '🪔 Dipavali', titre: 'DIPAVALI', stand: ['🪔', '🌸', '🍬'], tresse: 'Je dessine un rangoli devant la porte', mange: 'Je goûte les gâteaux du Dipavali', danse: 'On danse sous les lampes du Dipavali !', ban: '#e08a1e', besoin: ['lampes-diya', 'poudre-de-rangoli', 'huile-de-lampe'] },
  aid: { nom: '🌙 Aïd', titre: 'AÏD', stand: ['🌙', '🍬', '🌴'], tresse: 'Je prépare les sucreries', mange: 'Je partage le repas de l’Aïd', danse: 'On se retrouve en famille pour l’Aïd !', ban: '#1f7a55', besoin: ['dattes', 'sucreries', 'tapis-de-priere'] },
  salette: { nom: '⛪ Notre-Dame de la Salette', titre: 'LA SALETTE', stand: ['⛪', '🕯️', '🌹'], tresse: 'Je prépare les cierges', mange: 'Je mange un pique-nique en famille', danse: 'On chante après la grande messe !', ban: '#3b6ea8', besoin: ['cierges', 'bougies-de-procession', 'chapelet'] },
  lentilles: { nom: '🫘 Fête des lentilles', titre: 'FÈT LANTIY', stand: ['🫘', '🍲', '🧺'], tresse: 'Je trie les lentilles', mange: 'Je mange un carry lentilles', danse: 'On danse à la fête des lentilles !', ban: '#7a5a2a', besoin: ['lentilles-de-cilaos', 'marmite-en-fonte', 'tables'] },
  choca: { nom: '🌿 Fête du choca', titre: 'FÈT CHOKA', stand: ['🌿', '🧶', '🪢'], tresse: 'Je tresse la fibre de choca', mange: 'Je goûte le rougail et le riz', danse: 'On danse à la fête du choca !', ban: '#5f8a3a', besoin: ['fibre-de-choca', 'tables', 'chaises'] },
  desanm: { nom: '🎆 20 désanm', titre: '20 DÉSANM', stand: ['🎆', '🍚', '🥁'], tresse: 'J’accroche les banderoles', mange: 'Je mange un bon carry', danse: 'On danse le maloya pour le 20 désanm !', ban: '#a02a2a', besoin: ['banderoles', 'sono', 'kayamb'] },
  noel: { nom: '🎄 Noël', titre: 'NOËL', stand: ['🎄', '🎁', '🍫'], tresse: 'Je décore le sapin', mange: 'Je mange le repas de Noël', danse: 'On chante des chants de Noël !', ban: '#2a7a3a', besoin: ['sapin', 'guirlandes-de-noel', 'creche'] },
  chouchou: { nom: '🥒 Fèt Shoushou', titre: 'FÈT SHOUSHOU', stand: ['🥒', '🥘', '🌿'], tresse: 'Je tresse la paille de chouchou', mange: 'Je mange du gratin de chouchou', danse: 'On danse à la fête du chouchou !', ban: '#3e7a34' },
};
const rnd = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)];

function D_plante(c, q, x, y, t, seed) {
  const g = q.g, sc = 0.34 + 0.66 * g, soif = q.w < 0.2, bal = Math.sin(t * 1.4 + seed) * 0.03 + (soif ? 0.22 : 0), fl = g > 0.7 && !soif || g > 0.9;
  c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 1, 14 * sc, 3.4 * sc, 0, 0, 7); c.fill(); c.rotate(bal); c.scale(sc, sc);
  if (ARP.actif) { c.restore(); c.save(); c.translate(x, y); if (ARP.fleur(c, q.t, g, soif, bal, seed)) { if (soif) { c.font = '12px serif'; c.textAlign = 'center'; c.fillText('💧', 0, -42 * sc - 8); } c.restore(); return; } c.rotate(bal); c.scale(sc, sc); }
  const vert = soif ? '#7a8a3a' : '#2f8a3a', feuille = (a, l, w2) => { c.save(); c.rotate(a); c.fillStyle = vert; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w2, -l * 0.5, 0, -l); c.quadraticCurveTo(-w2, -l * 0.5, 0, 0); c.fill(); c.restore(); };
  const petales = (cx2, cy2, n, r, col, cen) => { c.fillStyle = col; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + seed; c.beginPath(); c.ellipse(cx2 + Math.cos(a) * r * 0.7, cy2 + Math.sin(a) * r * 0.7, r * 0.6, r * 0.4, a, 0, 7); c.fill(); } if (cen) { c.fillStyle = cen; c.beginPath(); c.arc(cx2, cy2, r * 0.3, 0, 7); c.fill(); } };
  switch (q.t) {
    case 'anthurium': feuille(-0.5, 22, 7); feuille(0.5, 22, 7); feuille(0, 26, 8); c.strokeStyle = vert; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(3, -32); c.stroke(); if (fl) { c.fillStyle = '#d82a3a'; c.beginPath(); c.moveTo(3, -26); c.bezierCurveTo(-8, -34, -6, -46, 3, -50); c.bezierCurveTo(12, -46, 14, -34, 3, -26); c.fill(); c.strokeStyle = '#f0c040'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, -34); c.lineTo(8, -44); c.stroke(); } break;
    case 'hibiscus': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -16, 17, 17, 0, 0, 7); c.fill(); c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke(); if (fl) { petales(-6, -22, 5, 9, '#e8203a', '#f0d040'); petales(9, -12, 5, 7, '#ff7a3a', '#f0d040'); } break;
    case 'bougainvillier': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -16, 19, 15, 0, 0, 7); c.fill(); if (fl) for (let k = 0; k < 14; k++) { c.fillStyle = k % 3 ? '#d02a8a' : '#f060b0'; c.beginPath(); c.arc(Math.sin(k * 2.1 + seed) * 15, -16 + Math.cos(k * 1.7) * 11, 3.2, 0, 7); c.fill(); } break;
    case 'rose': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -12, 13, 12, 0, 0, 7); c.fill(); c.strokeStyle = '#4a2a1a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke(); if (fl) for (const [a, b] of [[-5, -16], [6, -20], [3, -9]]) { c.fillStyle = '#f08aa8'; c.beginPath(); c.arc(a, b, 5, 0, 7); c.fill(); c.strokeStyle = '#c04a70'; c.lineWidth = 1; c.beginPath(); c.arc(a, b, 2.6, 0, 5); c.stroke(); } break;
    case 'geranium': for (let k = -2; k <= 2; k++) feuille(k * 0.5, 15, 6); if (fl) for (let k = 0; k < 5; k++) { c.strokeStyle = vert; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -6); c.lineTo((k - 2) * 5, -24); c.stroke(); petales((k - 2) * 5, -26, 5, 4, '#f08ac0', '#fff'); } break;
    case 'orchidee': c.fillStyle = '#9a6a3a'; c.fillRect(-7, -6, 14, 8); feuille(-0.6, 16, 4); feuille(0.6, 16, 4); c.strokeStyle = '#4a7a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(14, -34, 22, -22); c.stroke(); if (fl) for (let k = 0; k < 5; k++) petales(4 + k * 4, -24 - Math.sin(k) * 8 + k * 0.5, 5, 3.4, k % 2 ? '#fff' : '#d8a0f0', '#f0d040'); break;
    case 'aloe': for (let k = -3; k <= 3; k++) { c.save(); c.rotate(k * 0.35); c.fillStyle = soif ? '#7a9a5a' : '#4a9a6a'; c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, -26 + Math.abs(k) * 2); c.lineTo(3, 0); c.fill(); c.restore(); } if (fl) { c.strokeStyle = '#4a7a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(2, -38); c.stroke(); c.fillStyle = '#ff8a2a'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(2, -34 + k * 3, 2.4, 3.6, 0, 0, 7); c.fill(); } } break;
    default: for (let k = -3; k <= 3; k++) feuille(k * 0.4, 14 + (k % 2) * 3, 5); if (fl) for (let k = 0; k < 4; k++) { c.fillStyle = '#fff'; c.beginPath(); c.arc((k - 1.5) * 4, -18 - (k % 2) * 4, 1.8, 0, 7); c.fill(); }   // basilic
  }
  if (soif) { c.font = '12px serif'; c.textAlign = 'center'; c.fillText('💧', 0, -46); }
  c.restore();
}
export function creerVie(A) {
  const V = { cart: null, cool: 60, evt: null, bubbles: [] };
  const sim = () => { const S = A.S(); if (!S) return null; if (!S.sim) S.sim = { h: 6, jour: 1, stock: { canne: 0, cafe: 0, girofle: 0, geranium: 0 }, vendu: 0, cartes: 0 }; if (S.sim.stock.geranium == null) S.sim.stock.geranium = 0; return S.sim; };
  V.sim = sim;
  V.phase = () => { const s = sim(); return s ? fase(s.h, s.jour) : 'travail'; };
  V.ms = ms => { const s = sim(); return s ? Date.UTC(2026, 0, 1) + ((s.h - 4 + 48) % 24) * 3600000 : ms; };   // éclairage : l'heure du jeu
  const heureTxt = s => { const h = Math.floor(s.h), m = Math.floor((s.h - h) * 60 / 10) * 10; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

  // ------------------------------------------------------------- choix d'une activité
  const epoque = () => { const n = (A.S() || {}).niv || 1; return n < 14 ? 'cafe' : n < 18 ? 'canne' : 'geranium'; };
  const lieu = (cle, p) => {
    const nb = Math.max(1, A.nbParcelles());
    if (cle === 'mais' || cle === 'patate' || cle === 'chouchou') { const f = choix(CHAMPS_VIVRIERS.filter(q => q.c === cle)); return { x: rnd(f.x0 + 24, f.x1 - 24), y: f.y1 + 22 }; }
    if (cle === 'fumer') { const i = KAZ_DE[p.id], f = fumPos(i); return { x: f.x + 26, y: f.y + 20, fum: i }; }
    if (cle === 'vouve') { const l = rivages(); if (l.length) { const q = choix(l); return { x: q.x, y: q.y }; } cle = 'bois'; }
    if (cle === 'releve') { const q = sim().vouves.find(v => v.pret); if (q) return { x: q.x - 36, y: q.y, vv: q }; cle = 'bois'; }
    if (cle === 'peche') { const l = rivages(); if (l.length) { const q = choix(l); return { x: q.x, y: q.y }; } cle = 'bois'; }
    if (cle === 'tangue') { const q = A.posArbre((p.id * 5 + Math.floor(Math.random() * 6)) % 8); return { x: q.x - 60, y: q.y + 30 }; }
    if (cle === 'gep') { const q = A.posArbre((p.id * 2 + 1 + Math.floor(Math.random() * 5)) % 8); return { x: q.x + 30, y: q.y + 24, nid: { x: q.x, y: q.y - 70 } }; }
    if (cle === 'bois') { try { const i = (p.id * 3 + Math.floor(Math.random() * 4)) % 8, q = A.posArbre(i); return { x: q.x + 24, y: q.y + 16 }; } catch (e) { /* repli ci-dessous */ } }
    if (cle === 'soins') { const b = A.BAT[choix(['poulailler', 'etable', 'cabris'])]; return { x: b.x + rnd(-40, 40), y: b.y + 26 }; }
    if (cle === 'marche') { const k = p.id % 5; return { x: MARCHE.x - 120 + k * 60, y: MARCHE.y + 34 }; }
    if (cle === 'canne' && Math.random() < 0.55) { const f = choix(CHAMPS_CANNE); return { x: rnd(f.x0 + 30, f.x1 - 30), y: f.y1 + 20 }; }   // dans les grands champs de canne
    let i = Math.floor(Math.random() * nb); const S = A.S();
    if (CULT[cle]) { const l = []; for (let k = 0; k < nb; k++) if (S.parcelles[k] && S.parcelles[k].c === CULT[cle]) l.push(k); if (l.length) i = choix(l); }   // la vraie parcelle de la culture quand il y en a une
    const q = A.parcPos(i); return { x: q.x + rnd(-30, 30), y: q.y + 40 };
  };
  let rivage = null;
  const rivages = () => { if (rivage) return rivage; rivage = []; try { for (let y = 520; y < 2400; y += 60) for (let x = 1500; x < 3560; x += 20) if (A.dansMer(x, y)) { rivage.push({ x: x - 34, y }); break; } } catch (e) { /* pas de mer */ } return rivage; };
  const eco = () => { const sm = sim(); if (!sm.eco) sm.eco = { prix: { ...PRIX_BASE }, stock: { luil: 12, farine: 14, ris: 16, sik: 12 }, caisse: 0, jour: -1 };
    if (!sm.garde) { sm.garde = KAZ_X.map((_, i) => ({ luil: 1 + (i % 3), farine: (i + 1) % 3 + 1, ris: 2 + (i % 2), sik: 1 + (i % 2) })); sm.bourse = KAZ_X.map(() => 25); }
    if (!sm.vouves) sm.vouves = [];
    if (sm.eco.jour !== sm.jour) { sm.eco.jour = sm.jour; for (const k of PANTRY) { const st = sm.eco.stock[k]; if (st < 8) sm.eco.stock[k] += 8; const rar = st < 5 ? 1.3 : st > 14 ? 0.85 : 1; sm.eco.prix[k] = Math.max(2, Math.round(PRIX_BASE[k] * rar * (0.9 + Math.random() * 0.25))); } }
    return sm.eco; };
  V.eco = eco;
  const savoir = cle => { const f = FAITS[cle]; if (!f) return; V.vus = V.vus || {}; const n = performance.now(); if (V.vus[cle] && n - V.vus[cle] < 240000) return; if (V.dernierSavoir && n - V.dernierSavoir < 20000) return; V.vus[cle] = n; V.dernierSavoir = n; const un = f.texte.split(/(?<=[.!?])\s/)[0]; A.toast('📜 ' + f.titre + ' : ' + (un.length > 150 ? un.slice(0, 147) + '…' : un), 5200); };
  V.savoir = savoir;
  const vAme = p => p.ame ? (1 + p.ame.emo.peur * 0.55) * (1 - p.ame.emo.fatigue * 0.22) * (p.ame.emo.joie > 0.8 ? 1.06 : 1) : 1;
  const mood = (p, d) => { p.humeur = Math.max(0, Math.min(1, (p.humeur ?? 0.6) + d)); };
  const casse = () => { const S = A.S(), sm = sim(); return sm ? (sm.casse = sm.casse || {}) : {}; };
  const foyers = () => { const sm = sim(); if (!sm) return {}; return (sm.foyers = sm.foyers || {}); };
  const foyer = id => { const fo = foyers(); if (!fo[id]) { fo[id] = creerFoyer(id); if (id === 'place' || SERVICES[id]) { fo[id].stock = {}; fo[id].outils = {}; fo[id].argent = id === 'place' ? 120 : 160; } if (SERVICES[id]) { const S2 = SERVICES[id]; for (const k of S2.ess) { if (S2.equip.includes(k) && !S2.conso[k]) fo[id].outils[k] = 1; else fo[id].stock[k] = 3; } } } return fo[id]; };
  V.foyerDe = foyer; V.stockDe = stockDe;
  const home = p => { const c = casse(); let i = KAZ_DE[p.id]; for (let k = 0; k < KAZ_X.length && c[i] != null; k++) i = (i + 1) % KAZ_X.length; return i; };   // une kaz cassée : on dort chez un voisin
  V.ameDe = id => { const p = A.passants().find(q => q.id === id); return p && p.ame ? { ...p.ame, dom: dominante(p.ame) } : null; };
  V.climat = () => V.climatNow || climat(V.ames || []);
  V.casser = (i, n) => { const c = casse(); c[i] = 0; A.toast('🌀 Le cyclone a cassé une kaz !', 2600); };
  const feuPos = i => { const st = KAZ_STYLES[i % KAZ_STYLES.length]; return { x: KAZ_X[i] - st.W / 2 - 20, y: KAZ_Y + 16 }; };
  const choisir0 = (p, fo) => {
    const s = sim(), f = fo || fase(s.h, s.jour), mt = METIERS[p.id % METIERS.length], base = { fase: f, t: 0 };
    const maison = { x: p.abri, y: p.y0 + 14 }, iK = home(p);
    if (f === 'orage' || f === 'pluie') return { ...base, k: 'abri', ...maison, maison: true, ic: '🌧️', txt: 'Je m’abrite de la pluie', d: 1e9 };
    { const a = p.ame, e = a && a.emo;
      if (e && (e.peur > 0.72 || A.cyc())) return { ...base, k: 'abri', ...maison, maison: true, ic: '😨', txt: 'J’ai peur, je reste chez moi', d: 14 };
      if (e && e.fatigue > 0.85 && (f === 'travail' || f === 'visite') && !p.job) return { ...base, k: 'abri', ...maison, maison: true, ic: '😴', txt: 'Je me repose un peu, je suis fatigué', d: 12 };
      if (e && f === 'soir' && a.traits.fetard > 0.72 && e.joie > 0.55 && !evtDuJour(sim())) return { ...base, k: 'fete', x: MARCHE.x + rnd(-120, 220), y: MARCHE.y + 120 + rnd(0, 40), ic: '💃', txt: 'Une petite danse sur la place !', danse: true, d: rnd(14, 24) }; }
    if (V.evt && V.evt.type === 'arbre' && (f === 'travail')) { mood(p, -0.08); return { ...base, k: 'attente', ...near(V.evt, p), ic: '⛔', txt: 'La route est bloquée !', d: 1e9 }; }
    if (f === 'nuit') return { ...base, k: 'dormir', ...maison, maison: true, dort: true, ic: '💤', txt: 'Je dors', d: 1e9 };
    if (f === 'reveil') return { ...base, k: 'reveil', x: KAZ_X[iK], y: KAZ_Y + 34, ic: '🐓', txt: 'Bonjour le jour !', d: 1e9 };
    eco();
    if ((V.forceFete || (d => d.getMonth() === 11 && d.getDate() === 20)(new Date())) && s.h >= 10 && s.h < 20) { V.savoir('fetkaf'); return { ...base, k: 'fete', x: MARCHE.x + (p.id % 5 - 2) * 46 + rnd(-8, 8), y: MARCHE.y + 120 + Math.floor(p.id / 5) * 34, ic: '🥁', txt: 'Fét kaf : on fête la liberté avec un kabar !', danse: true, d: 1e9 }; }
    { const ev = evtDuJour(s); if (ev && s.h >= 9.5 && s.h < 22) { V.savoir(ev); const E = EVT[ev], r = Math.random();
      if (r < 0.28) return { ...base, k: 'fete', x: MARCHE.x - 220 + (p.id % 4) * 150 + rnd(-14, 14), y: MARCHE.y + 176, ic: '🧺', txt: E.tresse, d: rnd(14, 24) };
      if (r < 0.56) return { ...base, k: 'fete', x: MARCHE.x + rnd(-250, 250), y: MARCHE.y + 196 + rnd(0, 20), ic: '🍽️', txt: E.mange, d: rnd(10, 18) };
      return { ...base, k: 'fete', x: MARCHE.x + 140 + (p.id % 5) * 34 + rnd(-8, 8), y: MARCHE.y + 138 + Math.floor(p.id / 5) * 30, ic: '💃', txt: E.danse, danse: true, d: rnd(16, 28) }; } }
    const js = jsem(s), culte = (lieu, ic, txt) => ({ ...base, k: 'culte', x: lieu.x + rnd(-62, 62), y: lieu.y + 52 + rnd(0, 16), ic, txt, d: 9, lieuC: lieu === EGLISE ? 'eglise' : lieu === MOSQUEE ? 'mosquee' : 'temple' });
    if (js === 0 && s.h >= 7.5 && s.h < 10.5 && p.id % 3 === 0) return culte(EGLISE, '⛪', 'Je vais à la messe du dimanche');
    if (js === 5 && s.h >= 12 && s.h < 13.5 && p.id % 3 === 1) return culte(MOSQUEE, '🕌', 'Je vais prier à la mosquée');
    if (js === 5 && s.h >= 17 && s.h < 19 && p.id % 3 === 2) return culte(TEMPLE, '🛕', 'Je vais au temple tamoul');
    if (f === 'dej' || f === 'soir') {
      mood(p, 0.12);
      if (p.id % 2 === (f === 'dej' ? 0 : 1) && !(V.evt)) { const fp = feuPos(iK); const rc = RECETTES[(s.jour + p.id) % RECETTES.length]; return { ...base, k: 'cuisine', x: fp.x + 16, y: fp.y + 8, ic: '🍲', txt: 'Je prépare un ' + rc.nom, feu: iK, rc, d: 1e9 }; }   // cuisine au feu de bois dans le jardin
      return { ...base, k: 'repas', ...maison, maison: true, ic: '🍛', txt: f === 'dej' ? 'Je déjeune' : 'Je soupe en famille', d: 1e9 };
    }
    if (f === 'visite') { const ami = passantsAutre(p), ik = KAZ_DE[ami.id]; return { ...base, k: 'visite', x: KAZ_X[ik] + 26, y: KAZ_Y + 46, ic: '🤝', txt: 'Je rends visite à ' + VILLAGEOIS[ami.id].nom.split(' ')[0], d: 1e9, ami: ami.id }; }
    if (f === 'fete') mood(p, 0.2);
    if (f === 'fete') return { ...base, k: 'fete', x: MARCHE.x + (p.id % 5 - 2) * 46 + rnd(-8, 8), y: MARCHE.y + 120 + Math.floor(p.id / 5) * 34, ic: '🎶', txt: 'On danse !', danse: true, d: 1e9 };
    if (JARDINIERS.includes(p.id) && Math.random() < 0.55 && !A.orage()) { const pl = PLOTS.find(q => q.owner === p.id); if (pl) { const pts = Array.from({ length: pl.n }, (_, m) => ({ ...pPos(pl, m), y: pl.y + 16, plante: [pl, m] })); const l = pts[pts.length - 1]; return { ...base, k: 'jardin', ...ACT.jardin, pts, x: l.x, y: l.y, d: 7, ic: '🌺', txt: 'J’arrose les fleurs de mon jardin' }; } }
    // le cyclone a cassé des kaz : tout le village aide à reconstruire
    const cs = Object.keys(casse());
    if (cs.length && Math.random() < 0.7) { const j = +choix(cs), st = KAZ_STYLES[j % KAZ_STYLES.length]; return { ...base, k: 'recons', x: KAZ_X[j] + rnd(-st.W / 2, st.W / 2), y: KAZ_Y + 44, ic: '🔨', txt: 'Nous reconstruisons une kaz ensemble', d: 7, kaz: j }; }
    // travail : parfois les courses ou un coup de main aux voisins
    const r = Math.random(), r0 = Math.random(), gard = s.garde[iK], manque = PANTRY.find(k => gard[k] < 1);
    // commerces du centre-bourg : le villageois vient demander, c'est le joueur qui vend
    if (OUVERT.boulangerie(s) && svcOK('boulangerie') && (f === 'reveil' || r0 < 0.16)) return visiteComm(p, base, 'boulangerie', 'J’y vais acheter du pain et un gâteau péi');
    if (OUVERT.mairie(s) && svcOK('mairie') && r0 > 0.9) return visiteComm(p, base, 'mairie', 'Je vais à la mairie pour une démarche');
    if (manque && boutiqueOuverte(s) && Math.random() < 0.7) return { ...base, k: 'boutique', x: BOUTIQUE.x + rnd(-40, 40), y: BOUTIQUE.y + 40 + rnd(0, 10), ic: '🛒', txt: 'J’achète ' + NOM_PAN[manque] + ' à la boutik shinoi', d: 8, item: manque };
    if (r < 0.14 && marcheOuvert(s)) return { ...base, k: 'courses', x: MARCHE.x + rnd(-110, 110), y: MARCHE.y + 40, ic: '🧺', txt: 'Je fais les courses au marché de fruits et légumes', d: 9 };
    if (r < 0.27) { const don = PANTRY.find(k => gard[k] >= 2), voisin = don && KAZ_X.map((_, j) => j).find(j => j !== iK && PANTRY.some(k => s.garde[j][k] < 1 && gard[k] >= 2)); if (voisin != null) { const k2 = PANTRY.find(k => s.garde[voisin][k] < 1 && gard[k] >= 2), st2 = KAZ_STYLES[voisin % KAZ_STYLES.length]; return { ...base, k: 'aide', x: KAZ_X[voisin] - st2.W / 2 - 4, y: KAZ_Y + 36, ic: '🤲', txt: 'Je porte ' + NOM_PAN[k2] + ' à mon voisin', d: 7, voisin, don: k2 }; } }
    if (r < 0.27) { const j = (iK + 1 + Math.floor(Math.random() * (KAZ_X.length - 1))) % KAZ_X.length, st = KAZ_STYLES[j % KAZ_STYLES.length]; return { ...base, k: 'aide', x: KAZ_X[j] - st.W / 2 - 4, y: KAZ_Y + 36, ic: '🤲', txt: 'J’aide mon voisin à ' + choix(AIDES), d: 10, voisin: j }; }
    if (r >= 0.4 && r < 0.5 && !A.orage() && s.h >= 6 && s.h < 16) { const pret = s.vouves.some(v => v.pret), cle3 = pret ? 'releve' : (s.vouves.length < 4 && s.h < 11 ? 'vouve' : null); if (cle3) { const lg = lieu(cle3, p); return { ...base, k: cle3, ...lg, ...ACT[cle3], d: ACT[cle3].d * (1.5 - (p.humeur ?? 0.6)) }; } }
    if (r >= 0.5 && r < 0.62) { const cle4 = ['mais', 'patate', 'chouchou'][(p.id + s.jour) % 3], lg = lieu(cle4, p); return { ...base, k: cle4, ...lg, ...ACT[cle4], d: ACT[cle4].d * (1.5 - (p.humeur ?? 0.6)) }; }
    if (r >= 0.62 && r < 0.72 && FUMOIRS.includes(iK)) { const lg = lieu('fumer', p); return { ...base, k: 'fumer', ...lg, ...ACT.fumer, d: ACT.fumer.d * (1.5 - (p.humeur ?? 0.6)) }; }
    if ((V.forceBarque || (r >= 0.27 && r < 0.4)) && !A.orage() && (s.h >= 7 && s.h < 17)) { const cle2 = V.forceBarque ? 'peche' : ['gep', 'tangue', 'peche'][(p.id + s.jour) % 3]; let lg = lieu(cle2, p), bq = null;
      if (cle2 === 'peche' && (V.forceBarque || Math.random() < 0.65)) { const b = barqueLibre(); if (b) { let ox = b.x + 60; for (let k = 0; k < 14 && !A.dansMer(ox, b.y); k++) ox += 30; ox += 90 + Math.random() * 160; const oy = b.y + (Math.random() - 0.5) * 120; if (A.dansMer(ox, oy)) { lg = { x: ox, y: oy }; bq = b.i; V.savoir('barque'); } } }
      if (bq != null) return { ...base, k: 'peche', ...lg, ...ACT.peche, txt: 'Je sors en barque pêcher', barque: bq, d: ACT.peche.d * 1.8 }; return { ...base, k: cle2, ...lg, ...ACT[cle2], d: ACT[cle2].d * (1.5 - (p.humeur ?? 0.6)), nid: lg.nid }; }
    let cle = choix(mt.m); const ep = epoque();
    if (ep === 'cafe' && (cle === 'girofle' || (cle === 'canne' && Math.random() < 0.7))) cle = 'cafe';       // 1715 à 1815 : le café domine
    else if (ep === 'canne' && cle === 'cafe' && Math.random() < 0.6) cle = 'canne';
    else if (ep === 'geranium' && (cle === 'girofle' || cle === 'cafe') && Math.random() < 0.6) cle = 'geranium';
    if (cle === 'marche' && !marcheOuvert(s)) cle = mt.m.find(x => x !== 'marche') || 'soins';
    if (cle === 'charrette') {
      if (V.cart || s.stock[cargo()] >= 3 && !V.cart) return { ...base, k: 'charrette', x: CHAMP.x - 40, y: CHAMP.y + 40, ic: '🐂', txt: 'La charrette est prête', d: 1e9 };
      cle = 'canne';
    }
    if (cle === 'soins' && Math.random() < 0.7) {   // le portail du parc s'ouvre, le villageois entre donner à manger
      const j = Math.random() < 0.6 ? iK : Math.floor(Math.random() * KAZ_X.length), g = kazGeom(j), gx = KAZ_X[j] + g.gx, gy = KAZ_Y + g.gy;
      return { ...base, k: 'soins', pen: j, ic: '🌾', txt: 'Je donne à manger aux bêtes', d: 10 * (1.5 - (p.humeur ?? 0.6)),
        pts: [{ x: gx, y: gy + 20 }, { x: gx, y: gy + 6, ouvre: 'g' + j }, { x: gx + 2, y: gy - 10, ouvre: 'g' + j }], out: [{ x: gx, y: gy + 6, ouvre: 'g' + j }, { x: gx, y: gy + 22, ouvre: 'g' + j }], x: gx + 2, y: gy - 10 };
    }
    if (cle === 'marche') return { ...base, k: 'marche', ...lieu(cle, p), ...ACT.marche };
    return { ...base, k: cle, ...lieu(cle, p), ...ACT[cle], d: ACT[cle].d * (1.5 - (p.humeur ?? 0.6)) };
  };
  const decorer = (p, a) => {      // chemins d'entrée et de sortie par la porte
    const iK = home(p), kx = KAZ_X[iK], porteIn = { x: kx, y: KAZ_Y + 2, ouvre: 'p' + iK }, seuil = { x: kx, y: KAZ_Y + 26, ouvre: 'p' + iK }, rue = { x: kx, y: KAZ_Y + 42 };
    const sortie = p.dedans ? [porteIn, seuil, rue] : [];
    if (p.dedans) { p.x = kx; p.y = KAZ_Y + 2; }
    a.i = 0;
    if (a.maison) { a.x = kx; a.y = KAZ_Y + 2; a.pts = p.dedans ? [] : [rue, seuil, porteIn]; }
    else if (a.pts) a.pts = [...sortie, ...a.pts];
    else a.pts = [...sortie, { x: a.x, y: a.y }];
    return a;
  };
  const choisir = (p, fo) => {
    const a = choisir0(p, fo), F = foyer(p.id); if (F.mort) return a;
    const rest = (ic, txt, d) => ({ fase: a.fase, t: 0, k: 'abri', x: p.abri, y: p.y0 + 14, maison: true, ic, txt, d });
    if (F.faim >= 4 && a.k !== 'abri') return decorer(p, rest('🥣', 'J’ai trop faim pour travailler…', 12));
    if (OUTIL_DE[a.k]) { const m = manque(F, a.k); if (m) { p.bulle = { txt: `Il me faut ${nomDe(m)} !`, t: 0, d: 6 }; return decorer(p, rest('🙁', `Sans ${nomDe(m).toLowerCase()}, je ne peux pas travailler`, 10)); } useOutil(F, a.k); p.travailJ = (p.travailJ || 0) + 1; }
    return decorer(p, a);
  };
  const cargo = () => { const sm = sim(); if (sm && campagne(sm) && (sm.stock.canne || 0) >= 3) return 'canne'; return epoque() === 'cafe' ? 'cafe' : 'canne'; };   // en campagne, la charrette porte la canne à l'usine
  const near = (e, p) => ({ x: e.x + (p.id % 5 - 2) * 34, y: e.y + 40 + Math.floor(p.id / 5) * 22 });
  // les barques de pêche : échouées sur la plage, mises à l'eau par les pêcheurs
  let plageBq = null;
  const barquesPlage = V.barques = () => { if (plageBq) return plageBq; const l = rivages(); plageBq = []; if (!l.length) return plageBq; BARQUES.forEach((b, i) => { const q = l[Math.min(l.length - 1, Math.floor((i + 0.5) * l.length / BARQUES.length))]; plageBq.push({ ...b, x: q.x - 40, y: q.y, i }); }); return plageBq; };
  const barqueLibre = () => { const util = new Set(A.passants().filter(q => q.vie && q.vie.barque != null).map(q => q.vie.barque)); return barquesPlage().find(b => !util.has(b.i)); };
  const passantsAutre = p => { const l = A.passants().filter(q => q !== p); return l[(p.id + 1 + (sim().jour % 4)) % l.length] || p; };


  // ------------------------------------------------------------- commerces et services : le joueur vend, les services ont leurs besoins
  const LIEUX = { boulangerie: ['🥖', 'Boulangerie péi'], mairie: ['🏛️', 'Mairie'], boutique: ['🛒', 'Boutik shinoi'], marche: ['🧺', 'Marché forain'] };
  const svcF = id => foyer(id);
  const svcOK = id => { const F = svcF(id), S2 = SERVICES[id]; return S2.ess.every(k => stockDe(F, k) > 0 || (F.outils[k] || 0) > 0.05); };
  V.svcOK = svcOK;
  const visiteComm = (p, base, k, txt) => { const b = COMM[k]; return { ...base, k, x: b.x + rnd(-34, 34), y: b.y + 40 + rnd(0, 10), ic: b.ic, txt, d: 7 }; };
  const commande = (p, v, lieu, item, n, pan) => {      // le villageois demande : au joueur de vendre (carnet des commandes)
    const s = sim(), F = foyer(p.id); if (!item || !OBJ[item]) return; const [ic, nom] = LIEUX[lieu] || ['🛒', lieu];
    const d = F.demandes[item]; if (d) { d.n = Math.max(d.n, n); d.lieu = lieu; d.exp = s.jour * 24 + s.h + 8; if (pan) d.pan = pan; } else F.demandes[item] = { n, raison: ic + ' ' + nom, lieu, exp: s.jour * 24 + s.h + 8, pan };
    p.bulle = { txt: 'Bonjour patron ! ' + n + ' ' + nomDe(item).toLowerCase() + ', s’il vous plaît !', t: 0, d: 7 }; mood(p, 0.02); V.savoir && V.savoir(lieu);
  };
  // un jour passe pour les services : consommation, usure, besoins
  V.passeJourServices = s => {
    for (const id in SERVICES) {
      const F = svcF(id), S2 = SERVICES[id];
      for (const k in S2.conso) if (Math.random() < S2.conso[k] && stockDe(F, k) > 0) F.stock[k]--;
      for (const k of S2.equip) { if (Math.random() < 0.05 && (F.outils[k] || 0) > 0) F.outils[k] = Math.max(0, F.outils[k] - 0.2); }
      for (const k of S2.ess) if (!(stockDe(F, k) > 0) && !(F.outils[k] > 0.05)) demander(F, k, S2.equip.includes(k) ? 1 : 6, S2.texte);
      for (const k in S2.conso) if (stockDe(F, k) < 2) demander(F, k, 6, S2.texte);
      for (const k of S2.equip) if (!S2.conso[k] && !(F.outils[k] > 0.2)) demander(F, k, 1, S2.texte);
      F.service = { ok: svcOK(id) };
    }
    // usine sucrière : reçoit les cannes coupées, fait du sucre et du jus (campagne de juin à décembre) : c'est l'atelier usine du joueur, une seule usine ; la canne ne se stocke pas
    { const st = s.stock, n0 = st.canne || 0;
      if (n0 > 0) {
        if (campagne(s) && svcOK('usine')) {
          const F = svcF('usine'), n = Math.min(n0, 18), sucre = Math.min(Math.floor(n / 3), stockDe(F, 'sacs-de-sucre')), jus = Math.min(n - sucre * 3, stockDe(F, 'bouteilles-de-jus'));
          st.canne -= n; F.stock['sacs-de-sucre'] -= sucre; F.stock['bouteilles-de-jus'] -= jus; eco().stock.sik += sucre; { const at = A.S().ateliers; if (at && at.usine) at.usine.bag = (at.usine.bag || 0) + n; }   // la canne broyée donne la bagasse de l'atelier
          const gain = sucre * 10 + jus * 5; if (gain > 0) { s.vendu += gain; A.gagner(gain); }
          A.toast(`🏭 L’usine a broyé ${n} cannes : ${sucre} sac(s) de sucre et ${jus} bouteille(s) de jus de canne (+${gain} ☆). La bagasse chauffe la chaudière.`, 4200); V.savoir('usine');
        } else if (!campagne(s)) { st.canne = Math.floor(n0 * 0.6); }
        else A.toast('🏭 Les cannes attendent : l’usine manque de matériel (📦 commandes du village).', 3400);
      } }
    // une commande non servie expire : le villageois repart déçu
    const now = s.jour * 24 + s.h;
    for (const p of A.passants()) { const F = foyer(p.id); let rate = false; for (const k in F.demandes) { const d = F.demandes[k]; if (d.lieu && d.exp && d.exp < now) { delete F.demandes[k]; rate = true; } } if (rate) { mood(p, -0.06); p.bulle = { txt: 'Personne pour me servir, tant pis…', t: 0, d: 5 }; } }
    // incendie de cuisine : les pompiers l'éteignent s'ils ont leur matériel, sinon la kaz est endommagée
    if (Math.random() < 0.1) { const i = Math.floor(Math.random() * KAZ_X.length), c = casse(); if (c[i] == null) {
      if (svcOK('pompiers')) { const F = svcF('pompiers'); for (const k of ['extincteur', 'trousse-de-secours']) if (stockDe(F, k) > 0 && Math.random() < 0.5) F.stock[k]--; A.toast('🚒 Un feu de cuisine a pris : les pompiers l’ont éteint à temps !', 3600); V.pompierT = performance.now() + 14000; }
      else { c[i] = 0; A.toast('🔥 Un feu de cuisine a détruit une kaz ! Les pompiers n’avaient pas leur matériel (📦 commandes du village).', 4600); } } }
  };
  V.testCommande = (i, lieu) => { const p = A.passants()[i]; commande(p, {}, lieu, choix({ boulangerie: PRODUITS_BOULANGERIE, mairie: PRODUITS_MAIRIE, marche: PRODUITS_MARCHE }[lieu] || PRODUITS_MARCHE), 2); return foyer(p.id).demandes; };
  V.policeStop = nuit => { if (!svcOK('police') || Math.random() > 0.6) return false; V.policeT = performance.now() + 14000; A.toast(nuit ? '🚓 La police a mis en fuite un voleur !' : '🚓 La police a écarté un chien errant !', 3000); return true; };

  const fin = (p, v) => {      // ce que produit un geste de travail terminé
    const s = sim(), ec = A.ecran(p.x, p.y, 70);
    savoir({ usine: 'usine', boulangerie: 'boulangerie', mairie: 'mairie', gep: 'gep', tangue: 'tangue', vouve: 'vouve', releve: 'vouve', boutique: 'boutique', jardin: 'jardin', culte: v.lieuC, cuisine: 'carry', fumer: 'carry', bois: null }[v.k]);
    if (PRODUIT.includes(v.k)) { s.stock[v.k] = (s.stock[v.k] || 0) + 1; A.flotte(p.x, p.y, '+1 ' + NOM_P[v.k], '#e8f8c0', 96); mood(p, 0.03); }
    else if (v.k === 'bois') { if (A.place(1)) { A.ajouter('boiseuca', 1); A.flotte(p.x, p.y, '+1 bois', '#f0d8b0', 96); } }
    else if (v.k === 'soins') { if (v.pen == null) for (const id of ['poulailler', 'etable', 'cabris']) (A.betes()[id] || []).forEach(b => b.heureux = 1); A.flotte(p.x, p.y, '♥', '#ffc0d0', 96); mood(p, 0.04); }
    else if (v.k === 'marche') vendre(p);
    else if (v.k === 'boutique') commande(p, v, 'boutique', { luil: 'huile-de-tournesol', farine: 'farine-de-ble', ris: 'riz', sik: 'sucre-roux' }[v.item], 2, v.item);
    else if (v.k === 'boulangerie') commande(p, v, 'boulangerie', choix(PRODUITS_BOULANGERIE), 1 + (p.id % 3));
    else if (v.k === 'mairie') commande(p, v, 'mairie', choix(PRODUITS_MAIRIE), 1 + (p.id % 2));
    else if (v.k === 'culte') { mood(p, 0.1); A.flotte(p.x, p.y, v.lieuC === 'eglise' ? '🙏 Amen' : v.lieuC === 'mosquee' ? '🤲 Allahou akbar' : '🪔 Om', '#fff', 96); }
    else if (v.k === 'fumer') { s.stock.boucane = (s.stock.boucane || 0) + 1; A.flotte(p.x, p.y, '+1 boucané fumé', '#f0d0b0', 96); mood(p, 0.05); A.xp(1); }
    else if (v.k === 'vouve') { s.vouves.push({ x: v.x + 34, y: v.y, t0: s.jour * 24 + s.h, pret: false }); A.flotte(p.x, p.y, '🪝 Vouve posée', '#c0e8ff', 96); A.xp(1); }
    else if (v.k === 'releve') { const q = v.vv; if (q && s.vouves.includes(q)) { s.vouves.splice(s.vouves.indexOf(q), 1); s.vendu += 7; A.gagner(7, A.ecran(p.x, p.y, 60)); A.flotte(p.x, p.y, '+ bichiques de la vouve', '#e0f4ff', 96); mood(p, 0.06); A.xp(2); } }
    else if (v.k === 'courses') { vendre(p); commande(p, v, 'marche', choix(PRODUITS_MARCHE), 2 + (p.id % 3)); mood(p, 0.05); A.flotte(p.x, p.y, '🧺 Mèrsi !', '#fff', 96); }
    else if (v.k === 'aide') { mood(p, 0.08); const q = A.passants().find(o => KAZ_DE[o.id] === v.voisin); if (v.don) { s.garde[KAZ_DE[p.id]][v.don] -= 1; s.garde[v.voisin][v.don] += 1; if (q) q.bulle = { txt: 'Mèrsi pou ' + DON_PAN[v.don] + ' !', t: 3.4, d: 0 }; A.flotte(p.x, p.y, 'Tyin, ' + DON_PAN[v.don] + ' pou ou !', '#fff', 96); } if (q) mood(q, 0.1); A.flotte(p.x, p.y, 'Mèrsi voizin !', '#fff', 96); A.xp(1); }
    else if (v.k === 'cuisine') { mood(p, 0.1); }
    else if (v.k === 'jardin') { mood(p, 0.08); A.flotte(p.x, p.y, '🌺 Mon jardin est beau !', '#ffd0e0', 96); A.xp(1); }
    else if (v.k === 'gep') { s.vendu += 6; A.gagner(6, A.ecran(p.x, p.y, 60)); A.flotte(p.x, p.y, '+1 nid de guêpes (larves)', '#ffe8a0', 96); mood(p, 0.06); A.xp(1); }
    else if (v.k === 'tangue') { A.gagner(8, A.ecran(p.x, p.y, 60)); A.flotte(p.x, p.y, '+1 tangue', '#e8d0b0', 96); mood(p, 0.07); A.xp(1); }
    else if (v.k === 'peche' && v.barque != null) { A.gagner(11, A.ecran(p.x, p.y, 60)); A.flotte(p.x, p.y, '+2 poissons de la barque', '#c0e8ff', 96); mood(p, 0.08); A.xp(2); }
    else if (v.k === 'peche') { A.gagner(5, A.ecran(p.x, p.y, 60)); A.flotte(p.x, p.y, '+1 poisson', '#c0e8ff', 96); mood(p, 0.05); A.xp(1); }
    else if (v.k === 'recons') { const c = casse(); if (c[v.kaz] != null) { const F = foyer(p.id), pF = foyer('place'); const src = stockDe(F, 'planches-de-bois') > 0 ? F : (A.passants().map(q => foyer(q.id)).find(q => stockDe(q, 'planches-de-bois') > 0)); if (!src && !V.forceMat) { demander(F, 'planches-de-bois', 6, 'Pour reconstruire la kaz'); demander(F, 'clous', 6, 'Pour reconstruire la kaz'); A.flotte(p.x, p.y, '🪵 Il me faut des planches !', '#ffd6a0', 96); return; } if (src) src.stock['planches-de-bois']--; c[v.kaz] += 0.2; mood(p, 0.04); A.flotte(p.x, p.y, '🔨', '#fff', 96); A.son('tink', 0.14, 0.8, 300, 500); if (c[v.kaz] >= 1) { delete c[v.kaz]; A.passants().forEach(q => { if (KAZ_DE[q.id] === v.kaz) foyer(q.id).kaz = 0.85; }); A.toast('🏠 La kaz est reconstruite, mèrsi tout le monde !', 2600); A.xp(4); A.gagner(12, A.ecran(KAZ_X[v.kaz], KAZ_Y - 40)); } } }
    A.son('tink', 0.12, 1.1 + Math.random() * 0.5, 500, 700); void ec;
  };
  const vendre = p => {
    const s = sim(), ouv = marcheOuvert(s), liste = ouv ? ['boucane', 'chouchou', 'patate', 'mais', 'geranium', 'girofle', 'cafe'] : ['geranium', 'girofle', 'cafe'];
    const k = liste.find(c => (s.stock[c] || 0) >= (c === 'canne' && epoque() !== 'cafe' ? 6 : c === 'canne' ? 4 : 1)); if (!k) return;
    s.stock[k]--; const gain = PRIX[k]; s.vendu += gain; eco(); s.bourse[KAZ_DE[p.id]] += Math.round(gain * 0.6); A.gagner(gain, A.ecran(MARCHE.x, MARCHE.y, 40));
    A.flotte(MARCHE.x, MARCHE.y, '+' + gain + ' ☆ ' + NOM_P[k], '#fff2b0', 70);
  };

  // ------------------------------------------------------------- un villageois vit sa vie
  V.tick = (dt, p) => {
    const s = sim(); if (!s) return false;
    if (p.job || p.ret) { p.dort = false; p.agit = false; p.danse = false; return false; }
    if (A.orage()) { p.dort = false; p.agit = false; p.danse = false; p.vie = null; return false; }
    let v = p.vie; const f = fase(s.h, s.jour);
    if (!v || v.fini || v.fase !== f || (V.evt && V.evt.type === 'arbre' && v.k !== 'attente' && v.k !== 'dormir' && f === 'travail')) { if (v && v.dort && f !== 'nuit') p.dort = false; v = p.vie = choisir(p); }
    if (v.k === 'charrette' && V.cart) { const c = V.cart; v.x = c.x - 52 * c.dir; v.y = c.y + 14; }
    const dx = v.x - p.x, dy = v.y - p.y, d = Math.hypot(dx, dy), vit = (v.k === 'charrette' && V.cart ? 60 : 92) * vAme(p);
    if (d > 6) { const pas = Math.min(d, vit * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; p.pause = 0; p.agit = false; p.danse = false; return true; }
    p.pause = 1; if (v.k === 'visite' && !v.salue) { v.salue = true; mood(p, 0.1); A.flotte(p.x, p.y, choix(['Bonjour !', 'Ça va ?', 'Un ti café ?', 'Mi arrive !']), '#fff', 96); }
    v.t += dt; p.agit = v.k !== 'dormir' && v.k !== 'repas' && v.k !== 'reveil' && v.k !== 'attente' && v.k !== 'charrette'; p.danse = !!v.danse;
    if (v.dort) p.dort = true;
    if (v.k === 'repas' || v.k === 'visite') p.agit = false;
    if (v.t >= v.d) { fin(p, v); v.fini = true; }
    return true;
  };

  V.tick = (dt, p) => {
    const s = sim(); if (!s) return false;
    if (p.job || p.ret) { p.dedans = false; p.dort = false; p.agit = false; p.danse = false; return false; }
    const m = A.meteo(), orage = m === 'orage', pluie = m === 'pluie';
    const f = orage || (pluie && !p.para) ? (orage ? 'orage' : 'pluie') : fase(s.h, s.jour);
    if (p.causer > 0 && !p.dedans) { p.causer -= dt; p.pause = 1; p.agit = false; p.danse = false; return true; }
    let v = p.vie;
    const gene = V.evt && V.evt.type === 'arbre' && f === 'travail';
    if (!v || v.fini || v.fase !== f || (gene && v.k !== 'attente' && v.k !== 'dormir')) v = p.vie = choisir(p, f === 'orage' || f === 'pluie' ? f : null);
    if (v.k === 'charrette' && V.cart) { const c = V.cart; v.x = c.x - 52 * c.dir; v.y = c.y + 14; }
    let cur = null, tx = v.x, ty = v.y; if (v.pts && v.i < v.pts.length) { cur = v.pts[v.i]; tx = cur.x; ty = cur.y; }
    v.ouvre = cur && cur.ouvre || null;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), boue = (A.S().boue || 0), vit = (v.k === 'charrette' && V.cart ? 60 : 92) * vAme(p) * (1 - 0.18 * boue) * (pluie && !p.para ? 1.25 : 1);
    if (cur && p.dedans) p.dedans = false;
    if (d > 6) { const pas = Math.min(d, vit * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; p.pause = 0; p.agit = false; p.danse = false; return true; }
    if (cur) { if (cur.plante) V.arroser(cur.plante[0], cur.plante[1], p); v.i++; return true; }
    p.pause = 1; if (v.maison && !p.dedans) { p.dedans = true; p.x = v.x; p.y = v.y; }
    p.dort = !!(p.dedans && v.k === 'dormir');
    if (v.k === 'visite' && !v.salue) { v.salue = true; mood(p, 0.1); A.flotte(p.x, p.y, choix(['Bonjour !', 'Ça va ?', 'Un ti kafé ?', 'Mi arrive !']), '#fff', 96); }
    v.t += dt; p.agit = !['dormir', 'repas', 'reveil', 'attente', 'charrette', 'abri', 'visite'].includes(v.k); p.danse = !!v.danse;
    if (ETAPES[v.k]) { const fr = v.t / v.d; let e = ETAPES[v.k][0][1]; for (const [a, tx2] of ETAPES[v.k]) if (fr >= a) e = tx2; v.txt = e; v.etape = ETAPES[v.k].filter(q => fr >= q[0]).length - 1; p.agit = v.k !== 'tangue' || v.etape === 2;
      if (v.k === 'tangue') { const dg = v.dog = v.dog || { x: p.x - 30, y: p.y + 6, dir: 1, ph: 0, tx: p.x, ty: p.y }; dg.ph += dt * 11; const tx3 = v.etape === 0 ? p.x + Math.sin(v.t * 1.3) * 110 : p.x + p.dir * 44, ty3 = v.etape === 0 ? p.y + 10 + Math.cos(v.t * 2.1) * 22 : p.y + 6; const dx3 = tx3 - dg.x, dy3 = ty3 - dg.y, d3 = Math.hypot(dx3, dy3); if (d3 > 3) { dg.x += dx3 / d3 * 78 * dt; dg.y += dy3 / d3 * 78 * dt; dg.dir = Math.sign(dx3) || dg.dir; } if (v.etape === 1 && Math.sin(v.t * 14) > 0.3) v.aboie = true; else v.aboie = false; }
      if (v.k === 'peche') p.agit = false; }
    if (v.k === 'cuisine') { v.t = Math.min(v.t, 1e8); p.agit = true; const kz = V.kz[v.feu]; if (kz) kz.feu = 2; if (v.fase === 'dej' || v.fase === 'soir') { v.mange = v.mange || 0; v.mange += dt; if (v.rc) v.txt = v.rc.nom[0].toUpperCase() + v.rc.nom.slice(1) + ' : ' + v.rc.e[Math.min(3, Math.floor(v.mange / 4.6))]; if (v.mange > 18) { v.k = 'repas'; p.agit = false; v.ic = '🍛'; v.txt = 'Je mange le ' + (v.rc ? v.rc.nom : 'cari'); const g = sim().garde[KAZ_DE[p.id]]; g.luil = Math.max(0, g.luil - 0.5); g.ris = Math.max(0, g.ris - 0.5); g.farine = Math.max(0, g.farine - 0.2); g.sik = Math.max(0, g.sik - 0.2); } } }
    if (v.k === 'fumer' && v.fum != null && V.kz[v.fum]) V.kz[v.fum].fumeT = 2;
    if (v.pen != null && !v.sorti && V.kz[v.pen]) { v.gather = (v.gather || 0) - dt; if (v.gather <= 0) { v.gather = 1.1; const kz = V.kz[v.pen], g = kazGeom(v.pen); for (const a of kz.animaux) if (a.pen) { a.tx = Math.max(KAZ_X[v.pen] + g.px0 + 6, Math.min(KAZ_X[v.pen] + g.px1 - 6, p.x + rnd(-16, 16))); a.ty = Math.max(KAZ_Y + g.py0 + 4, Math.min(KAZ_Y + g.py1 - 3, p.y + rnd(-2, 10))); } } }
    if (v.out) {
      if (!v.sorti) { if (v.t >= v.d) { v.sorti = true; v.pts = v.out; v.i = 0; v.t = 0; fin(p, v); } return true; }
      v.fini = true; return true;
    }
    if (v.t >= v.d) { fin(p, v); v.fini = true; }
    return true;
  };

  // ------------------------------------------------------------- portes, fenêtres, animaux, discussions, faune
  V.kz = KAZ_X.map((x, i) => ({ x, i, porte: 0, fen: 0, portail: 0, tP: -9, tG: -9, feu: 0, lit: false, dedans: 0, animaux: [] }));
  const regionPen = i => { const g = kazGeom(i), x = KAZ_X[i]; return { x0: x + g.px0 + 6, x1: x + g.px1 - 6, y0: KAZ_Y + g.py0 + 5, y1: KAZ_Y + g.py1 - 3 }; };
  V.kz.forEach((kz, i) => {
    const comp = KAZ_ANIMAUX[i], reg = regionPen(i), g = kazGeom(i);
    for (const t of ['poule', 'canard', 'oie', 'chien', 'chat']) for (let n = 0; n < comp[t]; n++) {
      const pen = t === 'poule' || t === 'canard' || t === 'oie';
      const a = { t, c: COUL[t] ? COUL[t][(i * 2 + n) % COUL[t].length] : '#fff', pen, dir: Math.random() < 0.5 ? 1 : -1, ph: Math.random() * 6, w: Math.random() * 2 };
      if (pen) { a.x = rnd(reg.x0, reg.x1); a.y = rnd(reg.y0, reg.y1); }
      else if (t === 'chien') { a.x = KAZ_X[i] + rnd(-g.W / 2, g.W / 2); a.y = KAZ_Y + rnd(32, 38); }
      else { a.x = KAZ_X[i] + g.W / 2 - 8; a.y = KAZ_Y + 4; a.spot = 0; }
      a.tx = a.x; a.ty = a.y; kz.animaux.push(a);
    }
  });
  const PLOTS = []; KAZ_X.forEach((x, i) => { const own = JARDINIERS.filter(id => KAZ_DE[id] === i); own.forEach((id, k) => { const w = 224 / own.length; PLOTS.push({ kaz: i, owner: id, x0: x - 112 + k * w + 6, x1: x - 112 + (k + 1) * w - 6, y: KAZ_Y + 70, n: own.length > 1 ? 4 : 5 }); }); });
  const jardins = () => { const sm = sim(); if (!sm) return []; if (!sm.jardin || sm.jardin.length !== PLOTS.length) sm.jardin = PLOTS.map((pl, j) => Array.from({ length: pl.n }, (_, m) => ({ t: FLEURS[(pl.kaz * 3 + j * 2 + m * 5) % FLEURS.length], g: 0.5 + ((m * 37 + j * 11) % 50) / 100, w: 0.7, r: 0 }))); return sm.jardin; };
  const pPos = (pl, m) => ({ x: pl.x0 + (m + 0.5) * (pl.x1 - pl.x0) / pl.n, y: pl.y });
  V.PLOTS = PLOTS; V.fumPos = fumPos; V.FUMOIRS = FUMOIRS; V.jardins = jardins; V.gouttes = [];
  V.arroser = (pl, m, p) => { const pl2 = jardins()[PLOTS.indexOf(pl)][m], q = pPos(pl, m); pl2.w = 1; pl2.g = Math.min(1, pl2.g + 0.06); for (let k = 0; k < 8; k++) V.gouttes.push({ x: q.x + rnd(-8, 8), y: q.y - 24 - rnd(0, 8), vy: rnd(30, 60), t: 0.5 }); A.son('tink', 0.08, 1.6, 900, 1300); if (p) A.flotte(q.x, q.y, '💧', '#cfe8ff', 64); };
  const talk = { cool: 6 }, faune = { oiseaux: [], papillons: [], abeilles: [] };
  const fleursPos = () => { const l = []; for (let i = 0; i < KAZ_X.length; i++) { const st = KAZ_STYLES[i % KAZ_STYLES.length], x = KAZ_X[i]; l.push({ x: x - st.W / 2 - 4, y: KAZ_Y + 14 }, { x: x + 30, y: KAZ_Y + 18 }, { x: x - 26, y: KAZ_Y + 18 }); } for (const b of ['ruche1', 'ruche2']) if (A.BAT[b]) l.push({ x: A.BAT[b].x, y: A.BAT[b].y - 30 }); return l; };
  const initFaune = () => {
    const fl = fleursPos();
    for (let i = 0; i < 16; i++) { const f0 = fl[i % fl.length]; faune.papillons.push({ x: f0.x + rnd(-20, 20), y: f0.y - rnd(10, 40), tx: f0.x, ty: f0.y - 20, c: ['#ff8ab0', '#ffd24a', '#7ab8ff', '#fff', '#ff9a3c'][i % 5], ph: rnd(0, 6), f: f0 }); }
    for (let i = 0; i < 14; i++) { const f0 = fl[(i * 3 + 1) % fl.length]; faune.abeilles.push({ x: f0.x, y: f0.y - 10, ph: rnd(0, 6), f: f0, t: rnd(0, 6) }); }
    for (let i = 0; i < 9; i++) faune.oiseaux.push({ k: ['vierge', 'tisserin', 'paille', 'bulbul'][i % 4], x: rnd(100, 3500), y: rnd(120, 330), vx: (Math.random() < 0.5 ? -1 : 1) * rnd(38, 72), ph: rnd(0, 6), pose: null, tPose: rnd(4, 14) });
  };
  let faneInit = false;
  const vivre = (dt, s, f) => {
    V.t = (V.t || 0) + dt; const orage = A.meteo() === 'orage', pluie = A.meteo() === 'pluie', nuit = s.h < 5.8 || s.h >= 19.2;
    for (const kz of V.kz) { kz.demP = false; kz.demG = false; kz.dedans = 0; }
    for (const p of A.passants()) { if (p.dedans) V.kz[home(p)].dedans++; const v = p.vie; if (v && v.ouvre && !p.job) { const k = V.kz[+v.ouvre.slice(1)]; if (k) { if (v.ouvre[0] === 'p') kz_p(k); else kz_g(k); } } if (p.bulle) { if (p.bulle.d > 0) p.bulle.d -= dt; else if ((p.bulle.t -= dt) <= 0) p.bulle = null; } }
    function kz_p(k) { k.demP = true; } function kz_g(k) { k.demG = true; }
    V.kz.forEach((kz, i) => {
      if (kz.demP) kz.tP = V.t; if (kz.demG) kz.tG = V.t;
      const ap = V.t - kz.tP < 1.3 ? 1 : 0, ag = V.t - kz.tG < 1.5 ? 1 : 0, k = Math.min(1, dt * 5); kz.porte += (ap - kz.porte) * k; kz.portail += (ag - kz.portail) * k;
      const ouv = !orage && !pluie && s.h >= 6.3 + i * 0.12 && s.h < 18.2 + i * 0.15 ? 1 : 0; kz.fen += (ouv - kz.fen) * Math.min(1, dt * 1.6);   // les fenêtres s'ouvrent le matin et se ferment le soir ou sous la pluie
      kz.lit = (nuit || orage || pluie || s.h >= 18) && kz.dedans > 0; kz.feu = Math.max(0, kz.feu - dt);
      for (const a of kz.animaux) {    // les animaux vivent leur vie dans le parc et le jardin
        if (a.vole) continue;
        if (nuit && a.t !== 'chien') { a.ph += 0; continue; }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), vit = a.t === 'chien' ? 34 : a.t === 'chat' ? 22 : a.t === 'oie' ? 12 : 14;
        a.w -= dt;
        if (d < 2 || a.w <= 0) {
          a.w = rnd(1.5, 5);
          if (a.pen) { const r = regionPen(i); a.tx = rnd(r.x0, r.x1); a.ty = rnd(r.y0, r.y1); }
          else if (a.t === 'chien') { const g = kazGeom(i); a.tx = KAZ_X[i] + rnd(-g.W / 2 - 14, g.W / 2 + 6); a.ty = KAZ_Y + rnd(32, 40); }
          else { const g = kazGeom(i), sp = [{ x: KAZ_X[i] + g.W / 2 - 8, y: KAZ_Y + 4 }, { x: KAZ_X[i] - g.W / 2 + 4, y: KAZ_Y + 6 }, { x: KAZ_X[i] + 12, y: KAZ_Y + 20 }, { x: KAZ_X[i] - 20, y: KAZ_Y + 12 }]; const q = choix(sp); a.tx = q.x; a.ty = q.y; a.w = rnd(5, 12); }
        } else { const pas = Math.min(d, vit * dt); a.x += dx / d * pas; a.y += dy / d * pas; if (Math.abs(dx) > 1) a.dir = Math.sign(dx); const fo = BP.foulee(a.t); a.ph += fo ? pas / fo * Math.PI * 2 : dt * (a.t === 'chien' ? 11 : 8); }
      }
    });
    // discussions en créole : deux villageois proches se parlent (bulles)
    talk.cool -= dt;
    if (talk.cool <= 0) {
      talk.cool = rnd(3, 6); const ps = A.passants().filter(p => !p.dedans && !p.bulle && (!p.vie || p.vie.k !== 'dormir'));
      for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) {
        const p = ps[a], q = ps[b]; if (Math.hypot(p.x - q.x, p.y - q.y) > 95 || Math.random() > 0.5) continue;
        const l = V.evt ? choix(CAUSERIES_PB) : pluie ? choix(CAUSERIES_PLUIE) : choix(CAUSERIES);
        p.bulle = { txt: l[0], t: 3.4, d: 0 }; q.bulle = { txt: l[1], t: 3.4, d: 2.6 }; mood(p, 0.04); mood(q, 0.04);
        if (!p.job && !q.job) { p.causer = 6; q.causer = 6; p.dir = Math.sign(q.x - p.x) || p.dir; q.dir = Math.sign(p.x - q.x) || q.dir; }
        a = ps.length; break;
      }
    }
    // chiens errants (le jour) et voleurs (à la nuit tombée)
    V.vols = V.vols || []; V.coolVol = (V.coolVol ?? 40) - dt;
    const penAnim = i => V.kz[i].animaux.filter(a => a.pen && !a.vole), cassesV = casse();
    if (V.coolVol <= 0 && V.vols.length < 2 && !orage) {
      const nuitV = s.h >= 20.5 || s.h < 4.5, jourV = s.h >= 7 && s.h < 19;
      const cand = KAZ_X.map((_, i) => i).filter(i => penAnim(i).length && cassesV[i] == null);
      if (cand.length && (nuitV || jourV) && V.policeStop(nuitV)) V.coolVol = 70;
      else if (cand.length && (nuitV || jourV)) {
        const i = choix(cand), g = kazGeom(i), px = KAZ_X[i] + (g.px0 + g.px1) / 2, py = KAZ_Y + (g.py0 + g.py1) / 2, gauche = Math.random() < 0.5;
        const v = { type: nuitV ? 'voleur' : 'chien', kaz: i, x: gauche ? -40 : 3640, y: KAZ_Y + 62, dir: gauche ? 1 : -1, ph: 0, st: 'entre', tx: px, ty: py, taps: 0, need: nuitV ? 3 : 1, loot: null, sortie: gauche ? -60 : 3660, secousse: 0 };
        if (nuitV && Math.random() < 0.45) { const k = ['canne', 'cafe', 'girofle', 'geranium'].find(c2 => s.stock[c2] > 0); const objets = ['une bêche', 'une lanterne', 'une marmite', 'un panier', 'une machette']; v.cible = 'objet'; v.tx = KAZ_X[i] + 26; v.ty = KAZ_Y + 40; v.objet = k ? { stock: k } : { nom: choix(objets) }; }
        V.vols.push(v); V.coolVol = nuitV ? rnd(70, 130) : rnd(90, 160);
        V.volT = V.t || 0; A.toast(nuitV ? '🌙 Un voleur rôde près des kaz !' : '🐕 Un chien errant s’approche d’un parc !', 2600);
      } else V.coolVol = 20;
    }
    for (const v of V.vols) {
      v.ph += dt * 10; v.secousse = Math.max(0, v.secousse - dt);
      const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy), vit = v.type === 'chien' ? 120 : 76;
      if (v.st === 'entre') {
        if (d > 5) { v.x += dx / d * vit * dt; v.y += dy / d * vit * dt; v.dir = Math.sign(dx) || v.dir; }
        else { const kz = V.kz[v.kaz];
          if (v.cible === 'objet') { v.loot = v.objet; if (v.objet.stock) { s.stock[v.objet.stock]--; v.txt = '1 ' + NOM_P[v.objet.stock]; } else v.txt = v.objet.nom; }
          else { const l = penAnim(v.kaz); if (!l.length) { v.st = 'fuit'; continue; } const a = choix(l); a.vole = true; v.loot = { animal: a }; v.txt = 'un animal'; }
          v.st = 'fuit'; v.tx = v.sortie; v.ty = KAZ_Y + 62; A.flotte(v.x, v.y, v.type === 'chien' ? '🐕 Au voleur !' : '🥷 Au voleur !', '#ffd0d0', 60); A.son('tink', 0.2, 0.6, 200, 300); }
      } else if (v.st === 'fuit') {
        const vf = vit * (v.secousse > 0 ? 0.3 : 1) * (v.type === 'voleur' ? 1.25 : 1), dx2 = v.tx - v.x; v.x += Math.sign(dx2) * vf * dt; v.y += (KAZ_Y + 62 - v.y) * Math.min(1, dt * 2); v.dir = Math.sign(dx2) || v.dir;
        if (v.loot && v.loot.animal) { const a = v.loot.animal; a.x = v.x + v.dir * 8; a.y = v.y - 2; a.dir = v.dir; a.ph = v.ph; }
        if (Math.abs(dx2) < 6) { v.fini = true; if (v.loot) { if (v.loot.animal) { const kz = V.kz[v.kaz], a = v.loot.animal; kz.animaux.splice(kz.animaux.indexOf(a), 1); kz.perdus = kz.perdus || []; kz.perdus.push({ a, t: V.t + 150 }); A.toast('😢 Un animal a été volé !', 2800); } else if (v.loot.nom) A.toast('😢 On a volé ' + v.loot.nom + ' !', 2800); else A.toast('😢 On a volé du ' + NOM_P[v.loot.stock] + ' !', 2800); } }
      }
    }
    V.vols = V.vols.filter(v => !v.fini);
    for (const kz of V.kz) if (kz.perdus && kz.perdus.length) { const r = kz.perdus.find(q => V.t >= q.t); if (r) { kz.perdus.splice(kz.perdus.indexOf(r), 1); const a = r.a, rg = regionPen(kz.i); a.vole = false; a.x = rnd(rg.x0, rg.x1); a.y = rnd(rg.y0, rg.y1); a.tx = a.x; a.ty = a.y; kz.animaux.push(a); } }   // un voisin ramène un animal plus tard
    // cloche de l'église le dimanche, vouves prêtes, marché
    V.cloche = jsem(s) === 0 && s.h >= 7.6 && s.h < 8.3; V.priere = jsem(s) === 5 && s.h >= 12 && s.h < 13.5; V.fetet = jsem(s) === 5 && s.h >= 17 && s.h < 19;
    for (const q of s.vouves || []) if (!q.pret && s.jour * 24 + s.h - q.t0 >= 6) q.pret = true;
    for (const kz of V.kz) kz.fumeT = Math.max(0, (kz.fumeT || 0) - dt);
    eco();
    // le jardin pousse : l'eau fait grandir, la pluie arrose, les fleurs se renouvellent
    { const J = jardins(); for (let j = 0; j < J.length; j++) for (const q of J[j]) { if (pluie || orage) q.w = 1; if (q.w > 0.05) q.g = Math.min(1, q.g + dt / 140); q.w = Math.max(0, q.w - dt / 80); q.r += dt; if (q.g >= 1 && q.r > 150 + (j * 17) % 40) { q.r = 0; q.g = 0.2; } } }
    for (const g of V.gouttes) { g.y += g.vy * dt; g.t -= dt; } V.gouttes = V.gouttes.filter(g => g.t > 0);
    // la boue : la pluie détrempe les chemins de terre, le soleil les sèche
    const cy = !!A.cyc(); if (V.cycPrev && !cy) { const c = casse(), n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) { const i = Math.floor(Math.random() * KAZ_X.length); if (c[i] == null) c[i] = 0; } A.toast('🌀 Le cyclone a cassé ' + Object.keys(c).length + ' kaz. Il faut les reconstruire !', 3200); } V.cycPrev = cy;
    { const ev = V.evtK, cz = !!A.cyc(), ca = casse(); V.ames = [];
      for (const p of A.passants()) { const a = p.ame || (p.ame = creerAme(p.id)); V.ames.push(a); const v = p.vie, k = v && v.k;
        const monde = { orage, cyclone: cz, pluie, fete: !!ev || f === 'fete' || (k === 'fete'), danse: !!p.danse, nuit: s.h >= 19.2 || s.h < 5.8, marche: k === 'marche' || k === 'courses', culte: k === 'culte', volRecent: V.volT != null && (V.t || 0) - V.volT < 25, kazCassee: ca[home(p)] != null, dort: !!p.dort, travaille: !!p.agit && !p.danse && k !== 'fete', mange: k === 'repas' || k === 'boutique' || (k === 'fete' && v.ic === '🍽️'), repos: k === 'abri' || k === 'visite', abrite: !!p.dedans || k === 'abri', entoure: !!p.causer || k === 'visite' };
        const avant = a.dernier; majAme(a, monde, dt); const d = dominante(a); a.dernier = d.k;
        a.bulleCd -= dt; if (a.bulleCd <= 0 && d.k !== 'calme' && d.k !== avant && !p.bulle && !p.dedans && !p.dort && PAROLES_EMO[d.k]) { const L = PAROLES_EMO[d.k]; p.bulle = { txt: L[Math.floor(Math.random() * L.length)], t: 3.4, d: 0 }; a.bulleCd = rnd(14, 30); if (d.k === 'peur') souvenir(a, 'j’ai eu peur pendant le gros temps'); if (d.k === 'joie') souvenir(a, 'quelle belle fête, j’étais heureux'); }
        if (cz && avant !== 'peur' && d.k === 'peur') souvenir(a, 'le cyclone m’a fait très peur', 0.9); } V.climatNow = climat(V.ames); }
    const S = A.S(); for (const p of A.passants()) p.para = (pluie || orage) && p.id % 2 === 0; S.boue = Math.max(0, Math.min(1, (S.boue || 0) + dt * (orage ? 0.02 : pluie ? 0.012 : -0.004)));
    // oiseaux, papillons et abeilles
    if (!faneInit) { faneInit = true; initFaune(); }
    for (const o of faune.oiseaux) {
      if (pluie || orage) { o.pose = null; continue; }
      if (o.pose) { o.tPose -= dt; if (o.tPose <= 0) { o.pose = null; o.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(40, 70); o.tPose = rnd(8, 20); } continue; }
      o.x += o.vx * dt; o.ph += dt * (o.k === 'paille' ? 5 : 11); o.y += Math.sin(o.ph * 0.35) * 14 * dt;
      if (o.x < -60) o.x = 3660; if (o.x > 3660) o.x = -60;
      o.tPose -= dt; if (o.tPose <= 0 && o.k !== 'paille') { const i = Math.floor(Math.random() * KAZ_X.length), st = KAZ_STYLES[i % KAZ_STYLES.length]; o.pose = { x: KAZ_X[i] + rnd(-st.W / 4, st.W / 4), y: KAZ_Y - 98 }; o.x = o.pose.x; o.y = o.pose.y; o.tPose = rnd(4, 9); }
    }
    if (!nuit && !pluie && !orage) {
      for (const b of faune.papillons) { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy); b.ph += dt * 12; if (d < 8) { if (Math.random() < 0.02) { const fl = fleursPos(); b.f = choix(fl); b.tx = b.f.x + rnd(-24, 24); b.ty = b.f.y - rnd(8, 34); } else { b.tx = b.f.x + rnd(-24, 24); b.ty = b.f.y - rnd(8, 34); } } else { b.x += dx / d * 26 * dt + Math.sin(b.ph * 0.4) * 18 * dt; b.y += dy / d * 26 * dt + Math.cos(b.ph * 0.5) * 14 * dt; } }
      for (const b of faune.abeilles) { b.t += dt * 3; b.ph += dt * 40; b.x = b.f.x + Math.sin(b.t) * 26 + Math.sin(b.t * 2.3) * 8; b.y = b.f.y - 8 + Math.sin(b.t * 2) * 14; if (Math.random() < 0.004) { b.f = choix(fleursPos()); } }
    }
  };
  V.faune = faune;

  // ------------------------------------------------------------- le temps, les événements, la charrette
  let chipH = null, chipA = null, chipT = 0;
  V.demandeFete = ev => { const pl = foyer('place'), E = EVT[ev]; pl.argent += 200; demander(pl, 'feu-d-artifice', 1, 'Feu d’artifice de ' + (E ? E.titre : 'la fête')); (E && E.besoin || []).forEach(k => demander(pl, k, 2, 'Décor : ' + (E ? E.titre : 'fête'))); };
  V.feuOK = s => { if (V.forceFete) return true; if (V.feuJour === s.jour) return V.feuVal; V.feuJour = s.jour; const pl = foyer('place'); if (stockDe(pl, 'feu-d-artifice') > 0) { pl.stock['feu-d-artifice']--; V.feuVal = true; } else { V.feuVal = false; if (V.evtK) A.toast('🎆 Pas de feu d’artifice ce soir : la place n’en a pas reçu. Livre-en depuis le carnet du village (📦).', 4200); } return V.feuVal; };
  V.passeJour = s => {
    const sm = sim(); let neuf = 0; sm.tombes = sm.tombes || [];
    for (const p of A.passants()) {
      const F = foyer(p.id); if (F.mort) continue; const nom = p.look.nom, avant = Object.keys(F.demandes).length;
      const ev = jourSuivant(F, p.id, { travail: p.travailJ || 0, pluie: A.meteo() !== 'soleil' }); p.travailJ = 0; neuf += Math.max(0, Object.keys(F.demandes).length - avant);
      for (const e of ev) {
        if (e.t === 'remb' && e.n > 0) A.gagner(e.n);
        else if (e.t === 'faim') { A.toast(`😟 ${nom} a faim depuis ${Math.floor(e.n)} jour(s) ! Livre-lui à manger (📦 carnet du village).`, 4200); p.bulle = { txt: 'J’ai faim… du riz, s’il vous plaît !', t: 0, d: 8 }; V.savoir('besoins'); }
        else if (e.t === 'mort') { sm.tombes.push({ x: p.x, y: p.y, nom, jour: s.jour }); A.toast(`🕯️ ${nom} est mort de faim… Le village est en deuil.`, 5200); const am = p.ame; if (am) souvenir(am, 'Un voisin est mort de faim', -0.6); }
        else if (e.t === 'ruine') { const c = casse(), i = KAZ_DE[p.id]; if (c[i] == null) { c[i] = 0; A.toast(`🏚️ La kaz de ${nom} tombe en ruine ! Il faut des planches et des clous.`, 4200); } }
        else if (e.t === 'repare') A.flotte(p.x, p.y, '🔨 Kaz réparée', '#d8f0c0', 96);
      }
      if (F.abandon >= 3) { jardins().forEach((J, j) => { if (PLOTS[j].owner === p.id) J.forEach(q => { q.w = 0; q.g = Math.max(0.05, q.g - 0.2); }); }); }
    }
    V.passeJourServices(s);
    if (neuf > 0) A.toast(`📦 ${neuf} nouvelle(s) demande(s) au village. Ouvre le carnet du village pour livrer.`, 3200);
  };
  V.demandes = () => { const fo = foyers(), out = []; for (const id in fo) { const F = fo[id]; if (F.mort) continue; const l = liste(F); if (!l.length) continue; const pp = id === 'place' || SERVICES[id] ? null : A.passants().find(q => String(q.id) === id); out.push({ id, nom: id === 'place' ? '🎪 Place du village (fête)' : SERVICES[id] ? nomService(id) : (pp ? pp.look.nom : 'Villageois ' + id), urgent: urgence(F), faim: F.faim, kaz: F.kaz, argent: F.argent, dette: F.dette, liste: l }); } return out; };
  V.livrer = (id, k) => { const F = foyer(id), meta = F.demandes[k] ? { ...F.demandes[k] } : {}, r = livrer(F, k); if (!r) return null;
    if (SERVICES[id]) { const e = OBJ[k], eq = SERVICES[id].equip.includes(k); if (eq && !SERVICES[id].conso[k]) { F.outils[k] = 1; F.stock[k] = Math.max(0, (F.stock[k] || 0) - r.n); } }
    const ppC = A.passants().find(q => String(q.id) === String(id)); if (meta.pan && ppC) sim().garde[KAZ_DE[ppC.id]][meta.pan] += 2;
    if (meta.lieu && OBJ[k] && ['boulang', 'fruit', 'legume', 'aliment'].includes(OBJ[k].cat)) { F.faim = Math.max(0, F.faim - 0.5); if (ppC) mood(ppC, 0.08); } if (r.paye > 0) A.gagner(r.paye); A.son('tink', 0.2, 1, 500, 800); const pp = A.passants().find(q => String(q.id) === String(id)); if (pp) { pp.bulle = { txt: 'Mèrsi ! ' + nomDe(k) + ' !', t: 0, d: 6 }; if (pp.ame) souvenir(pp.ame, 'Le patron m’a livré ' + nomDe(k), 0.3); } return r; };
  V.livrerUrgent = () => { let n = 0; for (const d of V.demandes()) if (d.urgent) for (const it of d.liste) if (V.livrer(d.id, it.k)) n++; return n; };
  V.maj = dt => {
    { const ps = A.passants(); for (let i = ps.length - 1; i >= 0; i--) if (foyer(ps[i].id).mort) ps.splice(i, 1); }
    V0.forceEvt = V.forceEvt;
    const s = sim(); if (!s) return; dt = Math.max(0, Math.min(0.1, dt));
    const avant = s.h; s.h += dt * LONG_JOUR / JOUR_S;
    if (s.h >= 24) { s.h -= 24; s.jour++; V.passeJour(s); A.toast(`Jour ${s.jour} · ${libDate(s.jour)} : le village a gagné ${s.vendu} ☆ au marché hier.`, 3200); s.vendu = 0; }
    const f = fase(s.h, s.jour), fa = fase(avant, s.jour);
    { const ev = evtDuJour(s); V.evtK = ev && s.h >= 9.5 && s.h < 22.5 ? ev : null;
      if (ev && V.evtVu !== s.jour && s.h >= 9.5) { V.evtVu = s.jour; V.demandeFete(ev); A.toast(EVT[ev].nom + ' à la place du village : tressage, bonne cuisine, bal… et feu d’artifice ce soir !', 4200); V.savoir(ev); }
      const fet = V.evtK || ((V.forceFete || (d => d.getMonth() === 11 && d.getDate() === 20)(new Date())) && s.h >= 10 && s.h < 22) || f === 'fete';
      V.feux = V.feux || []; V.fusees = V.fusees || [];
      if (fet && s.h >= 20 && s.h < 22.2 && (V.evtK || V.forceFete) && !A.orage() && V.feuOK(s)) { V.feuCd = (V.feuCd || 0) - dt; if (V.feuCd <= 0) { V.feuCd = rnd(0.9, 2.2); V.fusees.push({ x: MARCHE.x + rnd(-300, 300), y: MARCHE.y + 40, ty: MARCHE.y - rnd(190, 320), t: 0, c: choix(['#ff4d6d', '#ffd23f', '#5fc8ff', '#7dff9b', '#ff9a3c', '#c58aff', '#ffffff']) }); } }
      for (let i = V.fusees.length - 1; i >= 0; i--) { const q = V.fusees[i]; q.t += dt; q.y -= 330 * dt; if (q.y <= q.ty) { V.fusees.splice(i, 1); const n = 46; for (let k = 0; k < n; k++) { const an = k / n * 6.2832, v = 70 + Math.random() * 90; V.feux.push({ x: q.x, y: q.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, vie: 1.3 + Math.random() * 0.7, c: Math.random() < 0.25 ? '#fff6c8' : q.c }); } const e = A.ecran(q.x, q.y); A.FX('etincelles', { x: e.x, y: e.y, intensite: 0.5 }); A.son('parfait', 0.2, 0.7 + Math.random() * 0.5, 180, 520); } }
      for (let i = V.feux.length - 1; i >= 0; i--) { const q = V.feux[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 75 * dt; q.vx *= 0.985; if (q.t > q.vie) V.feux.splice(i, 1); } }
    if (f !== fa && f === 'fete') A.toast('Samedi soir : bal au marché, tout le village danse !', 3200);
    if (f === 'fete' && Math.random() < dt * 0.8) { const e = A.ecran(MARCHE.x + rnd(-100, 100), MARCHE.y + 80); A.FX('etincelles', { x: e.x, y: e.y, intensite: 0.4 }); }
    // événement qui bloque la vie du village
    V.cool -= dt;
    if (!V.evt && V.cool <= 0 && f === 'travail') {
      if (V.cart && !V.cart.bloque && Math.random() < 0.5) { V.cart.bloque = true; V.evt = { type: 'roue', x: V.cart.x, y: V.cart.y, ic: '⚙️', txt: 'Roue de charrette cassée !' }; }
      else if (!V.cart) { V.evt = { type: 'arbre', x: rnd(900, 2800), y: 432, ic: '🌳', txt: 'Un arbre bloque la route !' }; }
      if (V.evt) { A.toast('⚠ ' + V.evt.txt + ' Touche-le pour aider.', 3600); A.son('tink', 0.5, 0.6, 300, 200); }
      V.cool = 20;
    }
    if (V.evt && V.evt.type === 'roue' && V.cart) { V.evt.x = V.cart.x; V.evt.y = V.cart.y; }
    // charrette à bœufs
    const c = V.cart;
    if (!c && s.stock[cargo()] >= 3 && f === 'travail' && !V.evt) {
      const cond = A.passants().find(p => !p.job && !p.dort && METIERS[p.id % METIERS.length].m.includes('charrette'));
      if (cond) { const ct = cargo(); s.stock[ct] -= 3; const u = A.BAT.rhumerie, us = A.BAT.usine;
        V.cart = ct === 'canne'
          ? { x: CHAMP.x, y: CHAMP.y + 14, dir: 1, wp: [{ x: CHAMP.x - 40, y: us.y + 86 }, { x: us.x + 80, y: us.y + 86 }], i: 0, bloque: false, ph: 0, charge: 3, type: ct, usine: true }
          : { x: CHAMP.x, y: CHAMP.y + 14, dir: -1, wp: [{ x: CHAMP.x, y: 1360 }, { x: 1240, y: 1360 }, { x: 1240, y: u.y + 40 }, { x: u.x + 110, y: u.y + 40 }], i: 0, bloque: false, ph: 0, charge: 3, type: ct };
        A.toast(ct === 'cafe' ? 'La charrette à bœufs porte les sacs de café au grenier.' : 'La charrette à bœufs part livrer la canne à l’usine.', 2600); }
    } else if (c && !c.bloque && !(V.evt && V.evt.type === 'arbre') && f !== 'nuit') {
      const w = c.wp[c.i], dx = w.x - c.x, dy = w.y - c.y, d = Math.hypot(dx, dy), pas = 62 * dt;
      if (d < 8) { c.i++; if (c.i >= c.wp.length && c.usine && !c.retour) { A.ajouter('kann', c.charge); A.gagner(10, A.ecran(c.x, c.y)); A.flotte(c.x, c.y, `+${c.charge} canne à l’usine`, '#e8f8c0', 90); A.xp(2); c.retour = true; c.charge = 0; c.wp = [...c.wp].reverse().slice(1).concat([{ x: CHAMP.x, y: CHAMP.y + 14 }]); c.i = 0; } else if (c.i >= c.wp.length) { if (c.type === 'cafe') { A.gagner(14, A.ecran(c.x, c.y)); A.flotte(c.x, c.y, '3 sacs de café livrés', '#f0d8b0', 90); } else { A.ajouter('kann', c.charge); A.gagner(10, A.ecran(c.x, c.y)); A.flotte(c.x, c.y, `+${c.charge} canne livrée`, '#e8f8c0', 90); } A.xp(2); V.cart = null; } }
      else { c.x += dx / d * pas; c.y += dy / d * pas; c.dir = Math.sign(dx) || c.dir; c.ph += BP.actif ? pas / BP.foulee('zebu', 70) * Math.PI * 2 : dt * 3; }
    }
    // la brouette : un paysan coupe de la canne au champ et la pousse jusqu'à l'usine, puis revient (aller-retour)
    { const us = A.BAT.usine, B0 = V.brou, jour = f !== 'nuit' && f !== 'orage';
      if (!jour) V.brou = null;
      else if (!B0 && us) { const ch = CHAMPS_CANNE[3]; V.brou = { x: ch.x1 + 20, y: 1500, dir: 1, ph: 0, charge: 0, pause: 4, etat: 'coupe', i: 0, wp: [{ x: 1240, y: 1500 }, { x: 1240, y: us.y + 70 }, { x: us.x - 50, y: us.y + 70 }] }; }
      else if (B0) {
        if (B0.pause > 0) { B0.pause -= dt; if (B0.pause <= 0 && B0.etat === 'coupe') { B0.etat = 'va'; B0.charge = 3; B0.i = 0; B0.dir = 1; } else if (B0.pause <= 0 && B0.etat === 'decharge') { B0.etat = 'retour'; B0.charge = 0; B0.i = 0; B0.wp = [{ x: 1240, y: us.y + 70 }, { x: 1240, y: 1500 }, { x: CHAMPS_CANNE[3].x1 + 20, y: 1500 }]; B0.dir = -1; } }
        else { const w = B0.wp[B0.i], dx = w.x - B0.x, dy = w.y - B0.y, d = Math.hypot(dx, dy), pas = 78 * dt;
          if (d < 6) { B0.i++; if (B0.i >= B0.wp.length) { if (B0.etat === 'va') { B0.etat = 'decharge'; B0.pause = 3; A.ajouter('kann', 1); A.gagner(4, A.ecran(B0.x, B0.y)); A.flotte(B0.x, B0.y, '+1 canne à l’usine', '#e8f8c0', 70); } else { B0.etat = 'coupe'; B0.pause = 4; B0.wp = [{ x: 1240, y: 1500 }, { x: 1240, y: us.y + 70 }, { x: us.x - 50, y: us.y + 70 }]; B0.i = 0; B0.dir = 1; } } }
          else { B0.x += dx / d * pas; B0.y += dy / d * pas; B0.dir = Math.sign(dx) || B0.dir; B0.ph += dt * 6; } } } }
    vivre(dt, s, f);
    // pastilles de l'écran
    chipT -= dt; if (chipT > 0) return; chipT = 0.5;
    const ev0 = evtDuJour(s), dj = dateJeu(s.jour), jn = JOURS[jsem(s)], hab = A.passants().length;
    const ic = f === 'nuit' ? '🌙' : f === 'orage' || f === 'pluie' ? '🌧️' : (s.h < 7.5 || s.h > 17.5) ? '🌅' : '☀️';
    const l2 = jn[0].toUpperCase() + jn.slice(1) + ' ' + dj.jm + ' ' + MOIS[dj.mois].toLowerCase() + ' · jour ' + s.jour;
    const l3 = '👥 ' + hab + ' habitant' + (hab > 1 ? 's' : '') + ' · ' + (ev0 && s.h >= 9.5 && s.h < 22 ? EVT[ev0].nom : NOM_FASE[f]) + (marcheOuvert(s) ? ' · 🛒' : '');
    const h = ic + ' ' + heureTxt(s) + l2 + l3;
    if (!chipH) { chipH = document.createElement('div'); chipH.id = 'vie-horloge'; chipH.style.cssText = 'position:fixed;left:50%;top:8px;z-index:6;background:linear-gradient(180deg,#fffdf2,#fbe9b8);border:2px solid #5a3a1c;border-radius:18px;padding:5px 14px;color:#4a2c12;pointer-events:none;box-shadow:0 3px 0 #5a3a1c,0 6px 14px rgba(0,0,0,.18);display:flex;gap:10px;align-items:center;font-family:system-ui,sans-serif'; document.body.appendChild(chipH);
      const sy = document.createElement('style'); sy.textContent = '#vie-horloge .hh{font:800 24px/1 system-ui,sans-serif;white-space:nowrap}#vie-horloge .hd{font:700 12px/1.3 system-ui,sans-serif;white-space:nowrap}#vie-horloge .hd b{font-weight:800}@media (max-width:560px){#vie-horloge{padding:3px 8px;gap:5px;border-radius:14px}#vie-horloge .hh{font-size:15px}#vie-horloge .hd{font-size:9px}#vie-horloge .h3{display:none}}'; document.head.appendChild(sy); }
    if (h !== chipH.dataset.h) { chipH.dataset.h = h; chipH.innerHTML = `<div class="hh">${ic} ${heureTxt(s)}</div><div class="hd"><b>${l2}</b><div class="h3">${l3}</div></div>`; }
    const a = V.evt ? '⚠ ' + V.evt.txt : '';
    if (a && !chipA) { chipA = document.createElement('button'); chipA.id = 'vie-alerte'; chipA.style.cssText = 'position:fixed;right:10px;top:146px;z-index:6;background:#fff0e0;border:2px solid #c8402a;border-radius:16px;padding:6px 12px;font:700 13px system-ui,sans-serif;color:#9a2410;cursor:pointer'; chipA.onclick = () => { if (V.evt) A.centrer(V.evt.x, V.evt.y); }; document.body.appendChild(chipA); }
    if (chipA) { chipA.style.display = a ? 'block' : 'none'; if (a) chipA.textContent = a + ' (voir)'; }
  };

  V.evtSous = p => { if (!V.evt) return null; const l = A.loc(p, V.evt.x, V.evt.y); return Math.hypot(l.x - V.evt.x, l.y - (V.evt.y - 30)) < 70 ? V.evt : null; };
  V.volSous = p => V.vols && V.vols.find(v => { if (!((v.st === 'fuit' && v.loot) || v.st === 'entre')) return false; const l = A.loc(p, v.x, v.y); return Math.hypot(l.x - v.x, l.y - (v.y - 18)) < 60; });
  V.taper = v => {      // un clic fait lâcher la prise (chien : 1 clic, voleur : 3 clics)
    v.taps++; v.secousse = 0.6; A.son('tink', 0.25, 1.2, 500, 800); A.flotte(v.x, v.y, v.taps >= v.need ? '✋ Lâche !' : '💥 ' + v.taps + '/' + v.need, '#fff', 56);
    if (v.taps < v.need) return;
    if (v.loot) { if (v.loot.animal) { const a = v.loot.animal; a.vole = false; a.x = v.x + v.dir * 10; a.y = KAZ_Y + 60; const rg = regionPen(v.kaz); a.tx = rnd(rg.x0, rg.x1); a.ty = rnd(rg.y0, rg.y1); a.pen = true; a.w = 0.1; } else if (v.loot.stock) sim().stock[v.loot.stock]++; v.loot = null; }
    v.st = 'fuit'; v.tx = v.x < 1800 ? -60 : 3660; v.sortie = v.tx; v.need = 0; v.taps = 99; v.libere = true; A.xp(3); A.toast(v.type === 'chien' ? 'Bravo ! L’animal est sauvé.' : 'Bravo ! Le voleur a tout lâché.', 2400); A.FX('etincelles', { ...A.ecran(v.x, v.y - 30), intensite: 0.7 });
  };
  V.resoudre = () => {
    const e = V.evt; if (!e) return; V.evt = null; V.cool = rnd(45, 90);
    if (e.type === 'roue' && V.cart) V.cart.bloque = false;
    const ec = A.ecran(e.x, e.y, 40); A.FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.8 }); A.son('parfait', 0.5, 1, 600, 1300);
    A.flotte(e.x, e.y, 'Merci ! La vie reprend', '#fff', 90); A.xp(3); A.toast('Merci ! Le village reprend sa vie.', 2200);
  };

  // ------------------------------------------------------------- dessin
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const dessinerBrouette = (c, x, y, dir, ph, charge, coupe, t) => {
    if (MAINS.actif) { c.save(); c.translate(x - dir * 14, y - 4); c.scale(dir, 1); const ok = MAINS.brouette(c, ph, charge, coupe, t); c.restore(); if (ok) return; }
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 6, 30, 7, 0, 0, 7); c.fill(); c.scale(dir, 1);
    const pas = Math.sin(ph) * 3;
    if (!HAB.personne((c.translate(-8, 4), c), 'coupeur', coupe ? 9 : Math.floor(((ph / 6.283 % 1) + 1) % 1 * 8))) { c.translate(8, -4);
    c.fillStyle = '#4a3a2a'; c.fillRect(-14 + pas, -34, 6, 18); c.fillRect(-4 - pas, -34, 6, 18);      // jambes
    c.fillStyle = '#c8402a'; rr(c, -17, -56, 22, 26, 6); c.fill();                                      // chemise
    c.fillStyle = '#b07a4a'; c.beginPath(); c.arc(-6, -64, 7, 0, 7); c.fill();                          // tête
    c.fillStyle = '#e8c868'; c.beginPath(); c.ellipse(-6, -68, 13, 4, 0, 0, 7); c.fill(); c.beginPath(); c.arc(-6, -70, 7, Math.PI, 0); c.fill();   // chapeau de paille
    } else c.translate(8, -4);
    if (coupe) { c.strokeStyle = '#9aa0a8'; c.lineWidth = 3; c.beginPath(); c.moveTo(4, -48); c.lineTo(20 + Math.sin(t * 9) * 8, -30); c.stroke(); }
    else { c.strokeStyle = '#6a4a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -46); c.lineTo(16, -30); c.stroke(); }
    c.fillStyle = '#8a5a28'; c.beginPath(); c.moveTo(14, -34); c.lineTo(52, -34); c.lineTo(46, -14); c.lineTo(20, -14); c.closePath(); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < charge; i++) { c.strokeStyle = '#7ea83a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(20 + i * 9, -34); c.lineTo(28 + i * 9, -56 - (i % 2) * 5); c.stroke(); }
    c.save(); c.translate(54, -8); c.rotate(ph); c.strokeStyle = '#2a1a0a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke(); c.restore();
    c.restore();
  };
  const dessinerCharrette = (c, x, y, dir, ph, charge, D) => {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 10, 66, 12, 0, 0, 7); c.fill();
    c.save(); c.scale(dir, 1);
    if (BP.actif) { c.strokeStyle = '#6a3e1c'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(74, -10); c.lineTo(168, -34); c.stroke(); D.dessinerBete(c, 'zebu', 142, 6, 70, 1, ph, 0, 0); }          // le bœuf moka tire : il est devant, dans le sens de la marche
    else { D.dessinerBete(c, 'zebu', 0 - 78, 4, 66, 1, ph, 0, 0); c.fillStyle = '#7a4a22'; c.fillRect(-46, -2, 40, 5); }
    c.fillStyle = '#9a6a30'; rr(c, 0, -34, 78, 30, 4); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12 + i * 18, -34); c.lineTo(12 + i * 18, -4); c.stroke(); }
    for (let i = 0; i < Math.max(0, charge); i++) { c.strokeStyle = '#7ea83a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(4 + i * 8, -34); c.lineTo(34 + i * 10, -62 - (i % 2) * 6); c.stroke(); c.strokeStyle = '#a8d060'; c.lineWidth = 2; c.stroke(); }
    for (const wx of [18, 62]) { c.save(); c.translate(wx, 0); c.rotate(ph * (BP.actif ? 0.55 : 0.9)); c.strokeStyle = '#3a2410'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.stroke(); c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.rotate(Math.PI / 4); } c.restore(); }
    c.restore(); c.restore();
  };
  V.dessiner = (c, ajout, t, D) => {
    const s = sim(); if (!s) return;
    // la place du village : pavés, kiosque à musique, guirlandes, stands de fête, feu d'artifice
    ajout(MARCHE.x, MARCHE.y - 195, () => { c.save(); if (A.sol) A.sol(); c.translate(MARCHE.x, MARCHE.y + 95);          // pavés posés à plat : debout, ils cachaient les parcelles
      c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(0, 8, 350, 128, 0, 0, 7); c.fill();
      const g = c.createRadialGradient(0, 0, 40, 0, 0, 340); g.addColorStop(0, '#e6d3a8'); g.addColorStop(1, '#cdb584'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 340, 120, 0, 0, 7); c.fill();
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 4; c.stroke();
      c.save(); c.beginPath(); c.ellipse(0, 0, 336, 116, 0, 0, 7); c.clip(); c.strokeStyle = 'rgba(120,90,50,.28)'; c.lineWidth = 1.2;
      for (let y = -118; y <= 118; y += 14) { c.beginPath(); c.moveTo(-340, y); c.lineTo(340, y); c.stroke(); const off = ((y + 118) / 14) % 2 ? 0 : 18; for (let x = -340 + off; x < 340; x += 36) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14); c.stroke(); } }
      c.strokeStyle = 'rgba(176,60,40,.35)'; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 300, 98, 0, 0, 7); c.stroke(); c.restore(); c.restore(); }, -1e9);
    const KQ = BAP.actif ? [232, 128] : [250, 66]; ajout(MARCHE.x + KQ[0], MARCHE.y + KQ[1], () => { c.save(); c.translate(MARCHE.x + KQ[0], MARCHE.y + KQ[1]); if (BAP.batiment(c, 'kiosque', t)) { c.restore(); return; }
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 18, 74, 20, 0, 0, 7); c.fill();
      c.fillStyle = '#9a6a3a'; c.beginPath(); c.ellipse(0, 12, 66, 18, 0, 0, 7); c.fill(); c.fillStyle = '#c69456'; c.beginPath(); c.ellipse(0, 6, 66, 18, 0, 0, 7); c.fill();
      for (const px of [-52, -26, 26, 52]) { c.fillStyle = '#f4ead2'; c.fillRect(px - 3, -58, 6, 62); c.fillStyle = '#c8402a'; c.fillRect(px - 3, -36, 6, 6); }
      c.fillStyle = '#ffffff'; c.strokeStyle = '#7a3a22'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-78, -56); c.lineTo(0, -108); c.lineTo(78, -56); c.closePath(); c.fill(); c.stroke();
      for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#ffffff' : '#c8402a'; const x0 = -78 + k * 31; c.beginPath(); c.moveTo(x0, -56); c.lineTo(Math.max(-78, Math.min(78, x0 + 31)), -56); c.lineTo(0, -108); c.closePath(); c.fill(); }
      c.strokeStyle = '#7a3a22'; c.beginPath(); c.moveTo(-78, -56); c.lineTo(0, -108); c.lineTo(78, -56); c.closePath(); c.stroke();
      c.fillStyle = '#2f9a5a'; c.fillRect(-1.5, -126, 3, 20); c.fillStyle = '#e8a020'; c.beginPath(); c.moveTo(1.5, -126); c.lineTo(20, -120 + Math.sin(t * 4) * 2); c.lineTo(1.5, -114); c.fill();
      c.fillStyle = '#5a3a1c'; c.fillRect(-26, 2, 52, 6); c.font = '17px serif'; c.textAlign = 'center'; c.fillText('🎺', -12, 0); c.fillText('🪘', 12, 0); c.restore(); });
    { const E = EVT[V.evtK || ''], nuit = s.h >= 18.4 || s.h < 5.8, fete = V.evtK || V.fetet === 'x' || (V.forceFete);
      if (E) { ajout(MARCHE.x, MARCHE.y + 150, () => { c.save(); c.translate(MARCHE.x, MARCHE.y + 150);
        for (let i = 0; i < 3; i++) { const x = -220 + i * 150; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x, 30, 56, 10, 0, 0, 7); c.fill();
          c.fillStyle = '#7a4a22'; c.fillRect(x - 46, -34, 5, 62); c.fillRect(x + 41, -34, 5, 62);
          for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff6e0' : E.ban; c.fillRect(x - 46 + k * 15.4, -38, 15.4, 22); }
          c.fillStyle = '#b07a3a'; c.fillRect(x - 44, 2, 88, 10); c.fillStyle = '#8a5a28'; c.fillRect(x - 44, 12, 88, 18);
          c.font = '22px serif'; c.textAlign = 'center'; E.stand.forEach((e, k) => c.fillText(e, x - 26 + k * 26, 0)); }
        c.fillStyle = '#5a3a1c'; c.fillRect(-300, -96, 5, 126); c.fillRect(150, -96, 5, 126);
        c.fillStyle = E.ban; c.strokeStyle = '#3a2410'; c.lineWidth = 3; rr(c, -296, -104, 446, 34, 8); c.fill(); c.stroke();
        c.fillStyle = '#fff6e0'; c.font = '800 20px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(E.nom.slice(2).trim().toUpperCase() + '  ' + E.nom.slice(0, 2), -73, -87); c.restore(); }); }
      if (E && V.evtK) { const K = V.evtK; ajout(MARCHE.x, MARCHE.y + 92, () => { c.save(); c.translate(MARCHE.x, MARCHE.y + 92); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        if (K === 'pandiale') { c.fillStyle = '#3a2a22'; rr(c, -110, 0, 180, 34, 6); c.fill(); for (let k = 0; k < 36; k++) { const x = -104 + (k % 12) * 14.6, y = 6 + Math.floor(k / 12) * 10, fl = 0.5 + 0.5 * Math.sin(t * 5 + k * 1.7); c.fillStyle = `rgba(255,${90 + fl * 110 | 0},20,${0.65 + fl * 0.35})`; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
          c.fillStyle = '#f4f0e6'; rr(c, 84, 4, 56, 28, 8); c.fill(); c.font = '16px serif'; c.fillStyle = '#7a5a3a'; c.fillText('lait', 112, 23); c.font = '28px serif'; c.fillText('🔥', -60, -6 + Math.sin(t * 6) * 2); c.fillText('🔥', 10, -6 + Math.cos(t * 6) * 2); }
        else if (K === 'chinois') { for (let k = 0; k < 14; k++) { const x = -170 + k * 26, y = Math.sin(t * 3 + k * 0.7) * 14, r = k === 13 ? 13 : 10 - (k === 0 ? 0 : 0); c.fillStyle = k % 2 ? '#e0a020' : '#c4202a'; c.beginPath(); c.arc(x, y, k === 13 ? 14 : 10, 0, 7); c.fill(); }
          c.font = '30px serif'; c.fillText('🐉', 192, Math.sin(t * 3 + 9.1) * 14 + 8); for (let k = 0; k < 6; k++) { c.font = '22px serif'; c.fillText('🏮', -200 + k * 80, -56 + Math.sin(t * 2 + k) * 3); } }
        else if (K === 'dipavali') { const cols = ['#ff4d6d', '#ffd23f', '#5fc8ff', '#7dff9b', '#ff9a3c', '#c58aff']; for (let a = 0; a < 3; a++) { c.fillStyle = cols[a * 2]; c.beginPath(); c.ellipse(-80 + a * 90, 12, 40 - a * 2, 12, 0, 0, 7); c.fill(); c.fillStyle = cols[a * 2 + 1]; c.beginPath(); c.ellipse(-80 + a * 90, 12, 26, 7, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-80 + a * 90, 12, 10, 3, 0, 0, 7); c.fill(); }
          for (let k = 0; k < 18; k++) { const x = -190 + k * 22; c.fillStyle = '#b5651d'; c.fillRect(x - 5, -4, 10, 5); c.fillStyle = `rgba(255,200,60,${0.7 + 0.3 * Math.sin(t * 7 + k)})`; c.beginPath(); c.ellipse(x, -9, 3, 6 + Math.sin(t * 8 + k * 2), 0, 0, 7); c.fill(); } }
        else if (K === 'cavadee') { c.strokeStyle = '#8a5a28'; c.lineWidth = 5; c.beginPath(); c.arc(0, 20, 110, Math.PI, 0); c.stroke(); for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI; c.font = '20px serif'; c.fillText(k % 2 ? '🌼' : '🌺', Math.cos(a) * 110, 20 + Math.sin(a) * 110 + 6); } c.font = '30px serif'; c.fillText('🦚', 0, 18); }
        else if (K === 'aid') { c.font = '44px serif'; c.fillText('🌙', 0, -50 + Math.sin(t * 1.5) * 4); for (let k = 0; k < 7; k++) { c.font = '20px serif'; c.fillText(k % 2 ? '🏮' : '⭐', -150 + k * 50, -20 + Math.sin(t * 2 + k) * 3); } }
        else if (K === 'salette') { c.fillStyle = '#e8e2d2'; c.fillRect(-4, -44, 8, 70); c.fillRect(-20, -30, 40, 8); for (let k = 0; k < 9; k++) { const x = -120 + k * 30; c.fillStyle = '#fff6d6'; c.fillRect(x - 3, 6, 6, 18); c.fillStyle = `rgba(255,190,60,${0.75 + 0.25 * Math.sin(t * 9 + k * 3)})`; c.beginPath(); c.ellipse(x, 2, 3, 6, 0, 0, 7); c.fill(); } }
        else if (K === 'noel') { c.fillStyle = '#5a3a1c'; c.fillRect(-5, 12, 10, 14); for (let k = 0; k < 4; k++) { c.fillStyle = '#2a7a3a'; c.beginPath(); c.moveTo(0, -70 + k * 22); c.lineTo(-18 - k * 12, -34 + k * 22 + 8); c.lineTo(18 + k * 12, -34 + k * 22 + 8); c.closePath(); c.fill(); } for (let k = 0; k < 14; k++) { c.fillStyle = ['#ff4d6d', '#ffd23f', '#5fc8ff'][k % 3]; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5 + k); c.beginPath(); c.arc(Math.sin(k * 2.3) * (10 + k * 3), -60 + k * 6, 3, 0, 7); c.fill(); c.globalAlpha = 1; } c.font = '24px serif'; c.fillText('⭐', 0, -76); }
        else if (K === 'desanm') { for (let k = 0; k < 5; k++) { const x = -120 + k * 60; c.fillStyle = k % 2 ? '#c4202a' : '#2a7a3a'; c.fillRect(x - 3, -60, 6, 80); c.fillStyle = k % 2 ? '#2a7a3a' : '#c4202a'; c.beginPath(); c.moveTo(x + 3, -60); c.lineTo(x + 30, -52 + Math.sin(t * 4 + k) * 3); c.lineTo(x + 3, -42); c.fill(); } c.font = '26px serif'; c.fillText('🥁', -40, 22); c.fillText('🥁', 40, 22); }
        else if (K === 'lentilles' || K === 'choca') { c.font = '30px serif'; const em = K === 'lentilles' ? ['🫘', '🧺', '🌾'] : ['🌿', '🧶', '🧺']; for (let k = 0; k < 7; k++) c.fillText(em[k % 3], -150 + k * 50, 22); }
        c.restore(); }); }
      if (E || fete || jsem(s) === 6) ajout(MARCHE.x, MARCHE.y - 60, () => { c.save(); c.translate(MARCHE.x, MARCHE.y);
        const A1 = [-196, -62], A2 = [250, -20]; const col = ['#ff4d6d', '#ffd23f', '#5fc8ff', '#7dff9b', '#ff9a3c', '#c58aff'];
        for (const [dy, sag] of [[0, 34], [-14, 24]]) { c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.4; c.beginPath(); for (let k = 0; k <= 30; k++) { const u = k / 30, x = A1[0] + (A2[0] - A1[0]) * u, y = A1[1] + dy + (A2[1] - A1[1]) * u + Math.sin(u * Math.PI) * sag; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
          for (let k = 1; k < 20; k++) { const u = k / 20, x = A1[0] + (A2[0] - A1[0]) * u, y = A1[1] + dy + (A2[1] - A1[1]) * u + Math.sin(u * Math.PI) * sag, cc = col[k % 6]; const on = !nuit || (Math.sin(t * 3 + k) > -0.7);
            if (nuit && on) { c.globalCompositeOperation = 'lighter'; c.fillStyle = cc; c.globalAlpha = 0.28; c.beginPath(); c.arc(x, y + 3, 11, 0, 7); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } c.fillStyle = on ? cc : '#444'; c.beginPath(); c.arc(x, y + 3, 3.4, 0, 7); c.fill(); } }
        c.restore(); }); }
    ajout(MARCHE.x, MARCHE.y + 200, () => { if (!(V.fusees && V.fusees.length) && !(V.feux && V.feux.length)) return; c.save(); c.globalCompositeOperation = 'lighter';
      for (const q of V.fusees) { c.strokeStyle = q.c; c.globalAlpha = 0.85; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + Math.sin(q.t * 18) * 2, q.y + 26); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q.x, q.y, 3, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over'; for (const q of V.feux) { const a = Math.max(0, 1 - q.t / q.vie); c.globalAlpha = a * 0.5; c.fillStyle = q.c; c.beginPath(); c.arc(q.x - q.vx * 0.05, q.y - q.vy * 0.05, 3.2, 0, 7); c.fill(); c.globalAlpha = a; c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, 4.4 * (0.5 + a), 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(q.x, q.y, 1.8 * (0.4 + a), 0, 7); c.fill(); }
      c.globalCompositeOperation = 'lighter'; for (const q of V.feux) { const a = Math.max(0, 1 - q.t / q.vie); c.globalAlpha = a * 0.16; c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, 14, 0, 7); c.fill(); }
      c.restore(); });
    ajout(MARCHE.x, MARCHE.y, () => {          // le marché lontan
      c.save(); c.translate(MARCHE.x, MARCHE.y); const photo = BAP.batiment(c, 'marche', t); if (!photo) {
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 40, 190, 20, 0, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) { const x = -135 + i * 135;
        c.fillStyle = '#7a4a22'; c.fillRect(x - 54, -68, 6, 108); c.fillRect(x + 48, -68, 6, 108);
        for (let k = 0; k < 6; k++) { c.fillStyle = (k + i) % 2 ? '#fff6e0' : ['#c8402a', '#e8a020', '#2f9a5a'][i]; c.beginPath(); c.moveTo(x - 60 + k * 20, -70); c.lineTo(x - 40 + k * 20, -70); c.lineTo(x - 40 + k * 20, -44); c.quadraticCurveTo(x - 50 + k * 20, -36, x - 60 + k * 20, -44); c.fill(); }
        c.fillStyle = '#b07a3a'; c.fillRect(x - 52, -4, 104, 14); c.fillStyle = '#8a5a28'; c.fillRect(x - 52, 10, 104, 28);
        c.font = '22px serif'; c.textAlign = 'center'; c.fillText(['☕', '🌿', '🎋'][i], x - 22, -10); c.fillText(['🥭', '🍌', '🍍'][i], x + 22, -10); }
      }
      const ferme = !marcheOuvert(s); if (photo) { c.translate(-130, 100); c.scale(.72, .72); }
      if (ferme && !photo) { c.fillStyle = 'rgba(70,60,50,.45)'; c.fillRect(-190, -70, 380, 110); }
      c.fillStyle = '#fff6e0'; c.strokeStyle = ferme ? '#8a3a2a' : '#5a3a1c'; c.lineWidth = 3; rr(c, -130, ferme ? -128 : -112, 260, ferme ? 54 : 30, 10); c.fill(); c.stroke();
      c.fillStyle = '#5a3a1c'; c.font = '700 17px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Marché lontan', 0, ferme ? -112 : -97);
      if (ferme) { c.fillStyle = '#8a3a2a'; c.font = '700 12px system-ui,sans-serif'; c.fillText('Fermé · mardi, jeudi, samedi', 0, -88); }
      c.restore();
    });
    for (const b of barquesPlage()) { const pe = A.passants().find(q => q.vie && q.vie.barque === b.i && q.vie.k === 'peche'); const nuitB = s.h >= 18.8 || s.h < 5.6;
      if (pe) { const enMer = A.dansMer(pe.x, pe.y) || Math.hypot(pe.x - b.x, pe.y - b.y) < 70; if (enMer) ajout(pe.x, pe.y - 3, () => dessinerBarque(c, pe.x - pe.dir * 6, pe.y + 12, pe.dir || 1, t, b, { moteurOn: !pe.agit || (pe.vie.etape || 0) < 1, nuit: nuitB })); else ajout(b.x, b.y, () => dessinerBarque(c, b.x, b.y + 8, 1, t, b, { echouee: true, nuit: nuitB })); }
      else ajout(b.x, b.y, () => dessinerBarque(c, b.x, b.y + 8, 1, t, b, { echouee: true, nuit: nuitB })); }
    ajout(EGLISE.x, EGLISE.y, () => { c.save(); c.translate(EGLISE.x, EGLISE.y); dessinerEglise(c, t, V.cloche); c.restore(); });
    ajout(MOSQUEE.x, MOSQUEE.y, () => { c.save(); c.translate(MOSQUEE.x, MOSQUEE.y); dessinerMosquee(c, t, V.priere); c.restore(); });
    ajout(TEMPLE.x, TEMPLE.y, () => { c.save(); c.translate(TEMPLE.x, TEMPLE.y); dessinerTemple(c, t, V.fetet); c.restore(); });
    { // lampadaires (allumés de 18 h à 6 h) et parcs fleuris
      const h = s.h, lum = h >= 17.6 ? Math.min(1, (h - 17.6) / 1.2) : h < 6.4 ? Math.min(1, (6.4 - h) / 1.0) : 0, on = lum > 0.08;
      V.glows = V.glows || []; if (!V.lamp) V.lamp = [...lampadaires((x, y) => A.lampeOK(x, y)), ...PARCS.flatMap(p => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: p.x + a * (p.rx - 10), y: p.y + b * (p.ry - 6) })))];
      for (const L of V.lamp) ajout(L.x, L.y, () => { dessinerLampadaire(c, L.x, L.y, on); if (on) { const l = BAP.lampe() || [10, -62]; V.glows.push([L.x, L.y, 120, lum, l[0], l[1]]); } });
      for (const P of PARCS) { ajout(P.x, P.y, () => { c.save(); if (A.sol) A.sol(); dessinerParc(c, P, t, 'sol'); c.restore(); }, -1e9); ajout(P.x, P.y + P.ry * 0.3, () => { c.save(); if (A.bill) A.bill(P.x, P.y); dessinerParc(c, P, t, 'debout', A.bill); c.restore(); }); }
    }
    { const nw = performance.now(), B = COMM;
      ajout(B.boulangerie.x, B.boulangerie.y, () => { c.save(); c.translate(B.boulangerie.x, B.boulangerie.y); dessinerBoulangerie(c, t, OUVERT.boulangerie(s) && svcOK('boulangerie'), s.h < 9); c.restore(); });
      ajout(B.mairie.x, B.mairie.y, () => { c.save(); c.translate(B.mairie.x, B.mairie.y); dessinerMairie(c, t, OUVERT.mairie(s), svcOK('mairie')); c.restore(); });
      ajout(B.pompiers.x, B.pompiers.y, () => { c.save(); c.translate(B.pompiers.x, B.pompiers.y); dessinerPompiers(c, t, svcOK('pompiers'), (V.pompierT || 0) > nw); c.restore(); });
      ajout(B.police.x, B.police.y, () => { c.save(); c.translate(B.police.x, B.police.y); dessinerPolice(c, t, svcOK('police'), (V.policeT || 0) > nw); c.restore(); }); }
    ajout(BOUTIQUE.x, BOUTIQUE.y, () => { c.save(); c.translate(BOUTIQUE.x, BOUTIQUE.y); dessinerBoutique(c, t, eco().prix, boutiqueOuverte(s)); c.restore(); });
    for (const q of s.vouves || []) ajout(q.x, q.y, () => dessinerVouve(c, q.x, q.y, t, q.pret ? 1 : 0));
    for (const i of FUMOIRS) { const { x: fx, y: fy } = fumPos(i); ajout(fx, fy, () => { c.save(); c.translate(fx, fy); dessinerFumoir(c, t, V.kz[i].fumeT > 0); c.restore(); }); }
    const hz2 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    // boue sur les chemins de terre quand il pleut
    const bo = A.S().boue || 0;
    if (bo > 0.04) ajout(0, -1e5, () => { c.save(); for (let n = 0; n < 70; n++) { const x = 100 + hz2(n, 1) * 3400, y = 372 + hz2(n, 2) * 92, rx = 18 + hz2(n, 3) * 34; c.globalAlpha = Math.min(0.75, bo * 0.9); c.fillStyle = '#5a3c22'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.32, 0, 0, 7); c.fill(); if (bo > 0.45) { c.globalAlpha = (bo - 0.4) * 0.5; c.fillStyle = '#8fb0c0'; c.beginPath(); c.ellipse(x - 2, y - 1, rx * 0.6, rx * 0.16, 0, 0, 7); c.fill(); } }
      for (const m of [[1240, 0.2], [700, 0.5], [1240, 0.8]]) for (let n = 0; n < 14; n++) { const y = 460 + hz2(n, m[1] * 9) * 460; c.globalAlpha = Math.min(0.7, bo * 0.85); c.fillStyle = '#5a3c22'; c.beginPath(); c.ellipse(m[0] + (hz2(n, 4) - 0.5) * 24, y, 14 + hz2(n, 5) * 14, 5, 0, 0, 7); c.fill(); } c.restore(); });
    for (const v of V.vols || []) ajout(v.x, v.y, () => {
      if (v.type === 'chien') D.dessinerAnimalKaz(c, { t: 'chien', c: '#6a6a58' }, v.x, v.y, v.dir, v.ph, t, 0);
      else { c.save(); c.translate(v.x + (v.secousse > 0 ? Math.sin(t * 60) * 3 : 0), v.y); c.scale(v.dir, 1); const m = Math.sin(v.ph) * 3;
        if (!HAB.personne(c, 'voleur', v.pause > 0 ? 8 : Math.floor(((v.ph / 6.283 % 1) + 1) % 1 * 8))) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 1, 11, 3, 0, 0, 7); c.fill();
        c.strokeStyle = '#1a1a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, -12); c.lineTo(-2 + m, 0); c.moveTo(2, -12); c.lineTo(2 - m, 0); c.stroke();
        c.fillStyle = '#22222c'; c.beginPath(); c.moveTo(-9, -12); c.lineTo(-6, -36); c.lineTo(6, -36); c.lineTo(9, -12); c.closePath(); c.fill();
        c.fillStyle = '#c8a07a'; c.beginPath(); c.arc(0, -42, 6, 0, 7); c.fill(); c.fillStyle = '#22222c'; c.beginPath(); c.arc(0, -44, 7, Math.PI, 0); c.fill(); c.fillRect(-9, -45, 18, 2.5);
        c.fillStyle = '#fff'; c.fillRect(2, -43, 2, 1.6); } if (v.loot) { c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(-10, -24, 8, 10, 0, 0, 7); c.fill(); c.fillStyle = '#5a3a1a'; c.fillRect(-12, -35, 5, 3); } c.restore(); }
      if (v.loot || v.st === 'entre') { c.save(); c.font = '20px serif'; c.textAlign = 'center'; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 8); c.fillText('⚠️', v.x, v.y - 62); c.restore(); }
      if (v.loot && v.loot.animal) D.dessinerAnimalKaz(c, v.loot.animal, v.loot.animal.x, v.loot.animal.y, v.dir, v.ph, t, 4);
    });
    for (const p of A.passants()) { const v = p.vie; if (!v || p.dedans) continue;
      if (v.k === 'gep' && v.nid) ajout(v.nid.x, v.nid.y + 30, () => { const n = v.nid; c.save(); c.translate(n.x, n.y); if (v.etape < 2) { c.fillStyle = '#c8b090'; c.beginPath(); c.ellipse(0, 0, 11, 14, 0, 0, 7); c.fill(); c.strokeStyle = '#9a8060'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(0, -8 + k * 5, 10 - Math.abs(k - 1.5) * 1.3, 0.2, Math.PI - 0.2); c.stroke(); } c.fillStyle = '#222'; c.beginPath(); c.arc(0, 12, 3, 0, 7); c.fill(); }
        for (let k = 0; k < (v.etape === 1 ? 3 : 7); k++) { const a = t * 3 + k * 1.9, r2 = v.etape === 1 ? 30 : 16; c.fillStyle = '#f0c020'; c.beginPath(); c.arc(Math.cos(a) * r2 * (v.etape === 1 ? 1 + (t * 0.6 % 1) : 1), Math.sin(a * 1.3) * 10 - 2, 1.8, 0, 7); c.fill(); }
        if (v.etape === 1) for (let k = 0; k < 5; k++) { const a = ((t * 0.7 + k / 5) % 1); c.globalAlpha = (1 - a) * 0.5; c.fillStyle = '#ccc'; c.beginPath(); c.arc(Math.sin(t + k * 2) * 8, 18 - a * 40, 5 + a * 8, 0, 7); c.fill(); } c.restore(); });
      if (v.k === 'tangue' && v.dog) { const dg = v.dog; ajout(dg.x, dg.y, () => { D.dessinerAnimalKaz(c, { t: 'chien', c: '#8a5a2a' }, dg.x, dg.y, dg.dir, dg.ph, t, v.aboie ? 3 : 0); if (v.aboie) { c.save(); c.font = '700 12px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#4a2c12'; c.lineWidth = 3; c.strokeText('Ouah !', dg.x, dg.y - 26); c.fillText('Ouah !', dg.x, dg.y - 26); c.restore(); } }); if (v.etape === 1 || v.etape === 2) ajout(dg.x + 40, dg.y - 2, () => { if (v.etape === 2) return; c.save(); c.translate(dg.x + dg.dir * 36, dg.y); c.fillStyle = '#7a5a3a'; c.beginPath(); c.ellipse(0, -5, 10, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#4a3220'; c.lineWidth = 1.2; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 2.6, -9); c.lineTo(k * 3.4, -14); c.stroke(); } c.restore(); }); }
      if (v.k === 'peche' && v.etape >= 1) ajout(p.x + p.dir * 24, p.y + 2, () => { const fx = p.x + p.dir * 24 + p.dir * 24, fy = p.y + 8; c.save(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(fx, fy, 8 + (t * 8 % 8), 3 + (t * 3 % 3), 0, 0, 7); c.stroke(); if (v.etape === 2) { c.font = '16px serif'; c.textAlign = 'center'; c.fillText('🐟', fx, fy - 12 - Math.abs(Math.sin(t * 7)) * 8); } c.restore(); }); }
    if (BAP.actif) { const J = jardins(); PLOTS.forEach((pl, j) => { const mx = (pl.x0 + pl.x1) / 2; ajout(mx, pl.y - 12, () => { c.save(); c.translate(mx, pl.y - 12); c.transform(1, 0, 0, 1, 0, 0); BAP.batiment(c, pl.n > 4 ? 'bande' : 'demibande', t); c.restore(); }); J[j].forEach((q, m) => { const o = pPos(pl, m); ajout(o.x, o.y + 2, () => D_plante(c, q, o.x, o.y + 2, t, m + j)); }); }); }
    else { const J = jardins(); PLOTS.forEach((pl, j) => ajout((pl.x0 + pl.x1) / 2, pl.y + 12, () => {
        c.save(); c.fillStyle = '#6a4a2a'; rr(c, pl.x0 - 4, pl.y - 6, pl.x1 - pl.x0 + 8, 30, 8); c.fill(); c.fillStyle = '#4a3220'; rr(c, pl.x0, pl.y - 2, pl.x1 - pl.x0, 22, 6); c.fill();
        c.fillStyle = '#9a9a92'; for (let k = 0; k < 9; k++) { c.beginPath(); c.ellipse(pl.x0 - 3 + k * (pl.x1 - pl.x0 + 6) / 8, pl.y + 24, 4, 2.4, 0, 0, 7); c.fill(); }   // bordure de pierres
        J[j].forEach((q, m) => { const o = pPos(pl, m); D_plante(c, q, o.x, o.y + 10, t, m + j); }); c.restore(); })); }
    for (const g of V.gouttes) ajout(g.x, g.y + 400, () => { c.fillStyle = 'rgba(160,210,255,.85)'; c.beginPath(); c.ellipse(g.x, g.y, 1.4, 2.6, 0, 0, 7); c.fill(); });
    for (const tb of (s.tombes || [])) ajout(tb.x, tb.y, () => { c.save(); c.translate(tb.x, tb.y); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 2, 14, 4, 0, 0, 7); c.fill(); c.fillStyle = '#9a9690'; c.fillRect(-9, -22, 18, 24); c.beginPath(); c.arc(0, -22, 9, Math.PI, 0); c.fill(); c.fillStyle = '#5a5650'; c.fillRect(-1.5, -26, 3, 14); c.fillRect(-6, -21, 12, 3); c.fillStyle = '#e07a9a'; c.fillRect(-8, 0, 4, 3); c.fillStyle = '#f6d34a'; c.fillRect(4, 0, 4, 3); c.restore(); });
    const casses = casse();
    V.kz.forEach((kz, i) => {
      const x = KAZ_X[i], cassee = casses[i] != null, st = KAZ_STYLES[i % KAZ_STYLES.length];
      ajout(x, KAZ_Y + 28, () => { c.save(); c.translate(x, KAZ_Y);
        if (cassee) {
          c.save(); c.beginPath(); c.rect(-300, -44, 700, 200); c.clip(); D.dessinerKaz(c, i); c.restore();          // le toit est arraché : on ne voit plus que les murs
          c.fillStyle = '#6a4a2a'; for (let k = 0; k < 5; k++) { c.save(); c.translate(-st.W / 2 + 20 + k * st.W / 5, -44 + (k % 2) * 3); c.rotate(-0.4 + k * 0.2); c.fillRect(-2, -34, 4, 36); c.restore(); }
          c.fillStyle = '#9aa0a0'; for (let k = 0; k < 4; k++) { c.save(); c.translate(-st.W / 2 - 30 + k * 36 + hz2(k, i) * 20, 24 + (k % 2) * 6); c.rotate(0.3 + k); c.fillRect(-16, -2, 32, 5); c.restore(); }   // tôles et planches au sol
          const pr = casses[i]; if (pr > 0) { c.fillStyle = '#c89a5a'; c.fillRect(-st.W / 2 - 6, -44 - pr * 40, 5, 44 + pr * 40); c.fillRect(st.W / 2 + 1, -44 - pr * 40, 5, 44 + pr * 40); c.fillStyle = '#8a3a2a'; c.fillRect(-st.W / 2 - 6, -44 - pr * 40, st.W + 12, 5); }   // l'échafaudage monte à mesure que la kaz est refaite
          c.fillStyle = '#e8a020'; c.font = '28px serif'; c.textAlign = 'center'; c.fillText('🔨', 0, -62 - Math.abs(Math.sin(t * 4)) * 5);
        } else if (!(window.__kaz3d && window.__kaz3d(i))) { D.dessinerKaz(c, i); D.dessinerKazVivant(c, i, { porte: kz.porte, fen: kz.fen, portail: kz.portail, lit: kz.lit }); }
        if (kz.feu > 0 || kz.feuT > 0) { const f0 = feuPos(i), fx = f0.x - x, fy = f0.y - KAZ_Y; c.fillStyle = '#6a6a6a'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(fx + Math.cos(k * 1.05) * 9, fy + Math.sin(k * 1.05) * 4, 3, 0, 7); c.fill(); }
          c.fillStyle = '#3a2a1a'; c.fillRect(fx - 8, fy - 2, 16, 3); const fl = 5 + Math.sin(t * 14 + i) * 2; c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(fx - 5, fy - 1); c.quadraticCurveTo(fx, fy - fl * 2.4, fx + 5, fy - 1); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(fx - 2.5, fy - 1); c.quadraticCurveTo(fx, fy - fl * 1.4, fx + 2.5, fy - 1); c.fill();
          c.fillStyle = '#2a2a2a'; c.beginPath(); c.ellipse(fx, fy - 9, 8, 5, 0, 0, 7); c.fill(); c.fillRect(fx - 8, fy - 14, 16, 5);   // la marmite de cari
          for (let k = 0; k < 4; k++) { const a = ((t * 0.5 + k / 4) % 1); c.globalAlpha = (1 - a) * 0.35; c.fillStyle = '#ddd'; c.beginPath(); c.arc(fx + Math.sin(t + k) * 6 + a * 8, fy - 20 - a * 36, 4 + a * 6, 0, 7); c.fill(); } c.globalAlpha = 1; }
        c.restore(); });
      for (const a of kz.animaux) if (!a.vole) ajout(a.x, a.y, () => D.dessinerAnimalKaz(c, a, a.x, a.y, a.dir, a.ph, t, 0));
    });
    ajout(CHAMP.x, CHAMP.y + 14, () => { if (!V.cart) dessinerCharrette(c, CHAMP.x, CHAMP.y + 14, -1, 0, Math.min(2, s.stock[cargo()]), D); });   // la charrette attend au champ
    if (V.cart) { const k = V.cart; ajout(k.x, k.y, () => dessinerCharrette(c, k.x, k.y, k.dir, k.ph, k.charge, D)); }
    if (V.brou) { const k = V.brou; ajout(k.x, k.y, () => dessinerBrouette(c, k.x, k.y, k.dir, k.ph, k.charge, k.etat === 'coupe' && k.pause > 0, t)); }
    if (V.evt) { const e = V.evt; ajout(e.x, e.y + 2, () => {
      c.save(); c.translate(e.x, e.y);
      if (e.type === 'arbre') { c.fillStyle = '#6a3e1a'; rr(c, -90, -22, 180, 30, 14); c.fill(); c.fillStyle = '#4a8a3a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-80 + i * 32, -26 + (i % 2) * 8, 22, 0, 7); c.fill(); } }
      const a = 0.6 + 0.3 * Math.sin(t * 6); c.globalAlpha = a; c.strokeStyle = '#c8402a'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 105, 34, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
      c.font = '34px serif'; c.textAlign = 'center'; c.fillText('⚠️', 0, -70 - Math.abs(Math.sin(t * 4)) * 8); c.restore(); }); }
  };
  // outils de travail : chaque métier a le sien (pioche pour planter, sabre pour la canne, hache pour le bois...)
  const OUTIL = { jardin: 'arrosoir', gep: 'torche', peche: 'ligne', canne: 'sabre', bois: 'hache', cafe: 'panier', girofle: 'perche', geranium: 'serpette', soins: 'seau', marche: 'balance', courses: 'cabas', recons: 'marteau', cuisine: 'louche', aide: 'beche', charrette: 'aiguillon' };
  V.outilDe = p => { const v = p.vie; if (!v || p.dedans || p.dort) return null; let o = OUTIL[v.k]; if (!o) return null; if ((v.k === 'cafe' || v.k === 'girofle' || v.k === 'geranium') && v.t < v.d * 0.4) o = 'pioche'; return o; };   // on bêche d'abord, on cueille ensuite
  // ce que tient un villageois photographié : dessiné dans la main, derrière le corps si la main est cachée. (0, 0) : ses pieds.
  V.tenu = (c, p, t, k, devant) => {
    const m = MAINS.main(k.id, k.image, k.dir); if (!m || m.devant !== devant) return; const o = V.outilDe(p);
    if (o) MAINS.outil(c, o, m, k.dir, k.trav || p.vie.k === 'cuisine', t, p.id);
    if (p.para && !p.dedans && !p.dort) MAINS.parapluie(c, p.id % 4, o ? -k.dir * 6 : m.x, m.y - 6, k.dir, t);      // une main prise par l'outil : le parapluie passe contre l'autre épaule
  };
  V.outil = (c, p, t) => {
    const o = V.outilDe(p); if (!o) return; const v = p.vie, trav = p.agit && v.k !== 'cuisine' || v.k === 'cuisine';
    const sw = trav ? Math.sin(t * 8 + p.id) : 0, d = p.dir || 1, x = p.x + d * 13, y = p.y - 30;
    c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(-0.5 + sw * 0.9); c.lineCap = 'round'; c.lineJoin = 'round';
    const bois = '#7a4a22', fer = '#aab0b6', manche = (l, w = 3) => { c.strokeStyle = bois; c.lineWidth = w; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -l); c.stroke(); };
    if (o === 'sabre') { manche(8, 3); c.fillStyle = fer; c.beginPath(); c.moveTo(-1.5, -8); c.lineTo(-1.5, -34); c.quadraticCurveTo(7, -36, 5, -26); c.lineTo(1.5, -8); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -32); c.stroke(); }
    else if (o === 'hache') { manche(26); c.fillStyle = fer; c.beginPath(); c.moveTo(0, -26); c.lineTo(11, -30); c.lineTo(11, -16); c.lineTo(0, -19); c.closePath(); c.fill(); }
    else if (o === 'pioche') { manche(28); c.strokeStyle = '#8a9096'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-11, -22); c.quadraticCurveTo(0, -32, 11, -22); c.stroke(); }
    else if (o === 'beche') { manche(26); c.fillStyle = fer; c.fillRect(-5, -34, 10, 9); }
    else if (o === 'perche') { manche(36, 2.4); c.strokeStyle = '#6a8a3a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -38, 5, 0, 5); c.stroke(); }
    else if (o === 'serpette') { manche(8); c.strokeStyle = fer; c.lineWidth = 2.6; c.beginPath(); c.arc(5, -14, 7, Math.PI * 0.9, Math.PI * 2.1); c.stroke(); }
    else if (o === 'marteau') { manche(22); c.fillStyle = '#6a6a72'; c.fillRect(-7, -28, 14, 7); }
    else if (o === 'louche') { manche(20, 2.4); c.fillStyle = '#9a9aa2'; c.beginPath(); c.arc(0, -22, 4.5, 0, 7); c.fill(); }
    else if (o === 'aiguillon') { manche(34, 2.2); c.fillStyle = fer; c.fillRect(-1, -38, 2, 5); }
    else if (o === 'arrosoir') { c.rotate(0.3); c.fillStyle = '#4a8aa8'; c.fillRect(-7, -6, 13, 11); c.strokeStyle = '#3a6a88'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -6, 6, Math.PI, 0); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(6, -1); c.lineTo(15, -9); c.stroke(); c.fillStyle = '#3a6a88'; c.fillRect(13, -12, 5, 4); }
    else if (o === 'torche') { manche(24, 2.6); c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-4, -24); c.quadraticCurveTo(0, -38 - Math.sin(t * 16) * 3, 4, -24); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-2, -24); c.quadraticCurveTo(0, -32, 2, -24); c.fill(); }
    else if (o === 'ligne') { c.rotate(0.6 - sw * 0.05); manche(40, 2); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(14, -30, 22, -2); c.stroke(); c.fillStyle = '#d83a3a'; c.beginPath(); c.arc(22, -2 + Math.sin(t * 3) * 1.5, 2.4, 0, 7); c.fill(); }
    else if (o === 'panier') { c.rotate(0.5 - sw * 0.9); c.fillStyle = '#c89a4a'; c.beginPath(); c.moveTo(-9, -4); c.lineTo(9, -4); c.lineTo(6, 8); c.lineTo(-6, 8); c.closePath(); c.fill(); c.strokeStyle = '#8a6a2a'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -4, 9, Math.PI, 0); c.stroke(); c.fillStyle = '#7a1a1a'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-4 + k * 4, -5, 2.2, 0, 7); c.fill(); } }
    else if (o === 'cabas') { c.rotate(0.5); c.fillStyle = '#d8b878'; c.fillRect(-8, -2, 16, 14); c.strokeStyle = '#8a6a2a'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -2, 6, Math.PI, 0); c.stroke(); c.fillStyle = '#4a9a38'; c.beginPath(); c.arc(-3, -3, 3, 0, 7); c.fill(); }
    else if (o === 'seau') { c.rotate(0.4); c.fillStyle = '#9a7a4a'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(7, -2); c.lineTo(5, 10); c.lineTo(-5, 10); c.closePath(); c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -2, 7, Math.PI, 0); c.stroke(); }
    else if (o === 'balance') { c.rotate(0.3); c.strokeStyle = '#6a4a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -8); c.lineTo(10, -8); c.moveTo(0, -8); c.lineTo(0, 6); c.stroke(); c.fillStyle = '#d8b040'; c.beginPath(); c.arc(-10, -4, 4, 0, Math.PI); c.arc(10, -4, 4, 0, Math.PI); c.fill(); }
    c.restore(); };
  V.parapluie = (c, p, t) => {
    if (!p.para || p.dedans || p.dort) return; const x = p.x, y = p.y - 66, col = ['#d83a3a', '#2a6ad8', '#f0b020', '#2a9a5a'][p.id % 4];
    c.save(); c.strokeStyle = '#4a3a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, y + 18); c.lineTo(x + 4, y - 14); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 26, y - 12); c.quadraticCurveTo(x + 4, y - 48, x + 34, y - 12); for (let k = 0; k < 4; k++) c.quadraticCurveTo(x - 26 + 15 * (k + 0.5) + k * 0, y - 6, x + 34 - (3 - k) * 15 + 0, y - 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + 4, y - 34); c.lineTo(x - 26 + k * 15, y - 12); c.stroke(); } c.restore(); };
  V.bulle = (c, p, t, zoomOK) => {      // bulle de discussion en créole
    const b = p.bulle; if (!b || b.d > 0 || p.dedans || !zoomOK) return;
    c.save(); c.font = '700 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(b.txt).width + 18, x = p.x, y = p.y - 112;
    c.globalAlpha = Math.min(1, b.t * 2); c.fillStyle = '#fffdf2'; c.strokeStyle = '#6a4a22'; c.lineWidth = 2; rr(c, x - w / 2, y - 14, w, 28, 12); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 6, y + 13); c.lineTo(x, y + 23); c.lineTo(x + 6, y + 13); c.closePath(); c.fillStyle = '#fffdf2'; c.fill(); c.stroke(); c.fillStyle = '#3a2410'; c.fillText(b.txt, x, y + 1); c.restore(); };
  V.faune_dessiner = (c, ajout, t) => {
    for (const o of faune.oiseaux) ajout(o.x, o.pose ? o.y + 4 : o.y + 140, () => { c.save(); c.translate(o.x, o.y); c.scale(o.vx < 0 ? -1 : 1, 1); const col = { vierge: '#c8402a', tisserin: '#f0c020', paille: '#fff', bulbul: '#5a4a3a' }[o.k], ail = o.pose ? 0 : Math.sin(o.ph) * 6;
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 6, 3.4, 0, 0, 7); c.fill(); c.beginPath(); c.arc(5.5, -2, 2.6, 0, 7); c.fill(); c.fillStyle = '#e8a020'; c.beginPath(); c.moveTo(8, -2); c.lineTo(11, -1.4); c.lineTo(8, -0.6); c.fill();
      if (o.k === 'paille') { c.strokeStyle = '#d83030'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-22, 4); c.stroke(); } else { c.fillStyle = col; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-11, 2); c.lineTo(-5, 2); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(-1, -1); c.lineTo(-4, -6 - ail); c.lineTo(3, -1); c.fill(); c.restore(); });
    for (const b of faune.papillons) ajout(b.x, b.y + 30, () => { c.save(); c.translate(b.x, b.y); const w = Math.abs(Math.sin(b.ph)) * 4 + 1; c.fillStyle = b.c; c.beginPath(); c.ellipse(-2.5, 0, w, 3.4, -0.4, 0, 7); c.ellipse(2.5, 0, w, 3.4, 0.4, 0, 7); c.fill(); c.fillStyle = '#333'; c.fillRect(-0.5, -3, 1, 6); c.restore(); });
    for (const b of faune.abeilles) ajout(b.x, b.y + 20, () => { c.save(); c.translate(b.x, b.y); c.fillStyle = '#f0c020'; c.beginPath(); c.ellipse(0, 0, 3, 2, 0, 0, 7); c.fill(); c.fillStyle = '#222'; c.fillRect(-0.8, -2, 1, 4); c.fillRect(1, -2, 1, 4); c.fillStyle = 'rgba(255,255,255,.7)'; const w = Math.sin(b.ph) * 2; c.beginPath(); c.ellipse(-1, -2.5, 2.2, 1 + Math.abs(w) * 0.4, 0, 0, 7); c.fill(); c.restore(); });
  };
  V.pastille = (c, p, t, zoomOK) => {    // petit pictogramme de l'activité au-dessus de chaque villageois
    const v = p.vie; if (!v || p.job || !v.ic) return;
    if (p.dedans) { const x0 = KAZ_X[home(p)] + (p.id % 2 ? 22 : -22), y0 = KAZ_Y - 112; c.save(); c.globalAlpha = 0.92; c.fillStyle = '#fff'; c.beginPath(); c.arc(x0, y0, 12, 0, 7); c.fill(); c.font = '14px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ic, x0, y0 + 1); c.restore(); return; }
    const y = p.y - 76 - Math.sin(t * 3 + p.id) * 1.5;
    c.save(); c.globalAlpha = 0.92; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, y, 12, 0, 7); c.fill(); c.font = '14px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ic, p.x, y + 1);
    if (zoomOK) { const d = p.ame ? dominante(p.ame) : null; if (d && d.k !== 'calme') { c.font = '13px serif'; c.fillText(d.ic, p.x, y + 18); } else { const n = Math.round((p.humeur ?? 0.6) * 3); c.font = '10px serif'; c.fillText('♥'.repeat(n) || '·', p.x, y + 17); } }
    if (zoomOK) { c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(v.txt).width + 12; c.fillStyle = 'rgba(255,252,240,.92)'; rr(c, p.x - w / 2, y - 40, w, 20, 8); c.fill(); c.fillStyle = '#4a2c12'; c.fillText(v.txt, p.x, y - 30); }
    c.restore();
  };
  return V;
}
