// =====================================================================
// Fèrm Péi · Kwélafé Production · les données du jeu
// Cultures, produits, animaux, ateliers, villageois, niveaux.
// Tout ce qui est chiffré se règle ici.
// =====================================================================

// Objets du grenier. kind : culture | animal | fabrique
export const ITEMS = {
  mayi:     { nom: 'Maïs',                prix: 2,  kind: 'culture' },
  fouraj:   { nom: 'Fourrage',            prix: 2,  kind: 'culture' },
  patat:    { nom: 'Patate douce',        prix: 5,  kind: 'culture' },
  kann:     { nom: 'Canne à sucre',       prix: 7,  kind: 'culture' },
  frez:     { nom: 'Fraise',              prix: 9,  kind: 'culture' },
  anana:    { nom: 'Ananas Victoria',     prix: 16, kind: 'culture' },
  letchi:   { nom: 'Letchi',              prix: 24, kind: 'culture' },
  vanilie:  { nom: 'Vanille Bourbon',     prix: 40, kind: 'culture' },
  ze:       { nom: 'Œuf',                 prix: 6,  kind: 'animal' },
  zecane:   { nom: 'Œuf de cane',         prix: 9,  kind: 'animal' },
  lait:     { nom: 'Lait de vache',       prix: 14, kind: 'animal' },
  laitkabri:{ nom: 'Lait de cabri',       prix: 12, kind: 'animal' },
  sik:      { nom: 'Sucre roux',          prix: 18, kind: 'fabrique' },
  jukann:   { nom: 'Jus de canne',        prix: 12, kind: 'fabrique' },
  gatopatat:{ nom: 'Gâteau patate',       prix: 48, kind: 'fabrique' },
  gatomayi: { nom: 'Gâteau maïs',         prix: 42, kind: 'fabrique' },
  fromaj:   { nom: 'Fromage de cabri',    prix: 34, kind: 'fabrique' },
  beur:     { nom: 'Beurre fermier',      prix: 30, kind: 'fabrique' },
  jusanana: { nom: "Jus d'ananas",        prix: 42, kind: 'fabrique' },
  konfitir: { nom: 'Confiture de fraise', prix: 52, kind: 'fabrique' },
  jusletchi:{ nom: 'Jus de letchi',       prix: 66, kind: 'fabrique' },
  // grande carte : cultures, verger, ruches, bassin, pêche, nouveaux ateliers
  tomat:    { nom: 'Tomate',              prix: 10, kind: 'culture' },
  piman:    { nom: 'Piment',              prix: 12, kind: 'culture' },
  banann:   { nom: 'Banane',              prix: 6,  kind: 'verger' },
  mang:     { nom: 'Mangue',              prix: 9,  kind: 'verger' },
  kok:      { nom: 'Noix de coco',        prix: 12, kind: 'verger' },
  miel:     { nom: 'Miel de letchi',      prix: 30, kind: 'verger' },
  kamaron:  { nom: 'Camarons',            prix: 22, kind: 'bassin' },
  vivano:   { nom: 'Vivaneau',            prix: 20, kind: 'peche' },
  zourit:   { nom: 'Zourit',              prix: 26, kind: 'peche' },
  ton:      { nom: 'Thon',                prix: 34, kind: 'peche' },
  konfimang:{ nom: 'Confiture de mangue', prix: 58, kind: 'fabrique' },
  gatokok:  { nom: 'Gâteau coco',         prix: 70, kind: 'fabrique' },
  gatomiel: { nom: 'Gâteau au miel',      prix: 96, kind: 'fabrique' },
  rom:      { nom: 'Rhum agricole',       prix: 64, kind: 'fabrique' },
  romarranze:{ nom: 'Rhum arrangé vanille', prix: 150, kind: 'fabrique' },
  rougay:   { nom: 'Rougail tomate',      prix: 62, kind: 'fabrique' },
  rougaipwason:{ nom: 'Rougail poisson',  prix: 100, kind: 'fabrique' },
  karizourit:{ nom: 'Cari zourit',        prix: 128, kind: 'fabrique' },
  kamaronpiman:{ nom: 'Camarons pimentés', prix: 118, kind: 'fabrique' },
};
export const ORDRE_ITEMS = Object.keys(ITEMS);

// Cultures : temps en secondes (la pousse continue quand tu es parti), graine en pièces.
export const CULTURES = {
  mayi:    { niv: 1, temps: 30,  graine: 1, xp: 1, couleur: '#f2c230', conseil: 'Le maïs pousse vite. Les poules et les canards en raffolent.' },
  fouraj:  { niv: 1, temps: 40,  graine: 1, xp: 1, couleur: '#8fc24a', conseil: 'Le fourrage nourrit les vaches et les cabris.' },
  patat:   { niv: 2, temps: 90,  graine: 2, xp: 2, couleur: '#a8508a', conseil: 'La patate douce se plaît partout, du littoral aux Hauts.' },
  kann:    { niv: 2, temps: 150, graine: 3, xp: 3, couleur: '#7a9a3a', conseil: 'La canne à sucre est la grande culture de l\'île.' },
  frez:    { niv: 3, temps: 120, graine: 4, xp: 3, couleur: '#e23a4a', conseil: 'Les fraises de la Plaine des Palmistes sont réputées.' },
  anana:   { niv: 4, temps: 240, graine: 7, xp: 5, couleur: '#f0b020', conseil: "L'ananas Victoria de La Réunion est sucré et parfumé." },
  letchi:  { niv: 6, temps: 300, graine: 10, xp: 7, couleur: '#e0344f', conseil: "Le letchi arrive pour Noël : c'est un fruit précieux." },
  vanilie: { niv: 7, temps: 420, graine: 18, xp: 12, couleur: '#4a2e18', conseil: 'La vanille Bourbon se marie à la main, comme l\'a montré Edmond Albius.' },
  tomat:   { niv: 8, temps: 100, graine: 5,  xp: 4, couleur: '#e23a2a', conseil: 'Les tomates font le bon rougail des repas créoles.' },
  piman:   { niv: 10, temps: 150, graine: 8, xp: 6, couleur: '#d8281a', conseil: 'Le piment relève le cari. Attention, il pique !' },
};
export const ORDRE_CULTURES = Object.keys(CULTURES);

// Enclos : la bête, ce qu'elle mange (par bête), ce qu'elle donne, le temps de production.
export const ENCLOS = {
  poulailler: { nom: 'Poulailler',   bete: 'poule',  niv: 1, mange: { mayi: 1 },   donne: 'ze',        temps: 60,  base: 2, tous: 3, depart: 1, max: 6, verbe: 'pondent' },
  etable:     { nom: 'Étable',       bete: 'vache',  niv: 3, mange: { fouraj: 2 }, donne: 'lait',      temps: 120, base: 1, tous: 4, depart: 3, max: 3, verbe: 'donnent du lait' },
  cabris:     { nom: 'Enclos cabris', bete: 'cabri', niv: 5, mange: { fouraj: 1 }, donne: 'laitkabri', temps: 90,  base: 2, tous: 3, depart: 5, max: 4, verbe: 'donnent du lait' },
  mare:       { nom: 'Mare aux canards', bete: 'canard', niv: 7, mange: { mayi: 1 }, donne: 'zecane',  temps: 80,  base: 2, tous: 3, depart: 7, max: 4, verbe: 'pondent' },
};
export const ORDRE_ENCLOS = Object.keys(ENCLOS);
export const nbBetes = (id, niv) => { const d = ENCLOS[id]; return Math.max(0, Math.min(d.max, d.base + Math.floor((niv - d.depart) / d.tous))); };

// Ateliers : recettes en secondes, entrées → sortie.
export const ATELIERS = {
  moulin:     { nom: 'Moulin à canne', niv: 3, recettes: [
    { id: 'sik',    ent: { kann: 2 }, sort: 'sik',    temps: 60 },
    { id: 'jukann', ent: { kann: 1 }, sort: 'jukann', temps: 40 } ] },
  fournil:    { nom: 'Four à pain',    niv: 4, recettes: [
    { id: 'gatopatat', ent: { patat: 2, sik: 1, ze: 1 }, sort: 'gatopatat', temps: 110 },
    { id: 'gatomayi',  ent: { mayi: 3, lait: 1, sik: 1 }, sort: 'gatomayi',  temps: 100 },
    { id: 'gatokok',   ent: { kok: 2, sik: 1, ze: 1 },    sort: 'gatokok',   temps: 120 },
    { id: 'gatomiel',  ent: { miel: 1, patat: 2, ze: 1 }, sort: 'gatomiel',  temps: 130 } ] },
  fromagerie: { nom: 'Fromagerie',     niv: 5, recettes: [
    { id: 'fromaj', ent: { laitkabri: 2 }, sort: 'fromaj', temps: 90 },
    { id: 'beur',   ent: { lait: 2 },      sort: 'beur',   temps: 80 } ] },
  pressoir:   { nom: 'Pressoir à jus', niv: 6, recettes: [
    { id: 'jusanana',  ent: { anana: 2 },           sort: 'jusanana',  temps: 80 },
    { id: 'konfitir',  ent: { frez: 3, sik: 1 },    sort: 'konfitir',  temps: 100 },
    { id: 'jusletchi', ent: { letchi: 3 },          sort: 'jusletchi', temps: 100 },
    { id: 'konfimang', ent: { mang: 3, sik: 1 },       sort: 'konfimang', temps: 90 } ] },
  rhumerie:   { nom: 'Rhumerie',       niv: 9, recettes: [
    { id: 'rom',        ent: { jukann: 2 },           sort: 'rom',        temps: 100 },
    { id: 'romarranze', ent: { rom: 1, vanilie: 1 },  sort: 'romarranze', temps: 150 } ] },
  kazcari:    { nom: 'Kaz à cari',     niv: 10, recettes: [
    { id: 'rougay',       ent: { tomat: 3, piman: 1 },            sort: 'rougay',       temps: 90 },
    { id: 'rougaipwason', ent: { vivano: 2, tomat: 2 },           sort: 'rougaipwason', temps: 120 },
    { id: 'kamaronpiman', ent: { kamaron: 3, piman: 1 },          sort: 'kamaronpiman', temps: 120 },
    { id: 'karizourit',   ent: { zourit: 2, tomat: 2, piman: 1 }, sort: 'karizourit',   temps: 150 } ] },
};
export const ORDRE_ATELIERS = Object.keys(ATELIERS);
export const FILE_MAX = 3;

// Sources : arbres du verger, ruches, bassin, filet. Elles se remplissent toutes seules : on cueille, ça repart.
export const SOURCES = {
  banan1:  { nom: 'Bananier',   niv: 3,  donne: 'banann',  qte: 3, temps: 150, dessin: 'bananier', verbe: 'sont mûres' },
  mang1:   { nom: 'Manguier',   niv: 4,  donne: 'mang',    qte: 3, temps: 180, dessin: 'manguier', verbe: 'sont mûres' },
  kok1:    { nom: 'Cocotier',   niv: 5,  donne: 'kok',     qte: 2, temps: 210, dessin: 'cocotier', verbe: 'sont tombées' },
  filet1:  { nom: 'Filet de pêche', niv: 6, donne: 'vivano', qte: 2, temps: 240, dessin: 'filet',  verbe: 'sont prises' },
  ruche1:  { nom: 'Ruche',      niv: 7,  donne: 'miel',    qte: 2, temps: 260, dessin: 'ruche',    verbe: 'sont prêts' },
  mang2:   { nom: 'Manguier',   niv: 8,  donne: 'mang',    qte: 3, temps: 180, dessin: 'manguier', verbe: 'sont mûres' },
  bassin:  { nom: 'Bassin à camarons', niv: 8, donne: 'kamaron', qte: 3, temps: 200, dessin: 'bassin', verbe: 'sont attrapés' },
  ruche2:  { nom: 'Ruche',      niv: 12, donne: 'miel',    qte: 2, temps: 260, dessin: 'ruche',    verbe: 'sont prêts' },
  banan2:  { nom: 'Bananier',   niv: 11, donne: 'banann',  qte: 3, temps: 150, dessin: 'bananier', verbe: 'sont mûres' },
  kok2:    { nom: 'Cocotier',   niv: 13, donne: 'kok',     qte: 2, temps: 210, dessin: 'cocotier', verbe: 'sont tombées' },
  filet2:  { nom: 'Grand filet', niv: 14, donne: 'ton',    qte: 2, temps: 300, dessin: 'filet',    verbe: 'sont pris' },
};
export const ORDRE_SOURCES = Object.keys(SOURCES);

// Le bateau part pêcher et revient avec des prises.
export const BATEAU = {
  niv: 7,
  sorties: [
    { id: 'recif', nom: 'Pêche près du récif', temps: 120, prises: { vivano: [2, 3], zourit: [1, 2] } },
    { id: 'large', nom: 'Pêche au large',      temps: 300, prises: { ton: [2, 3], vivano: [1, 2], zourit: [1, 1] } },
  ],
};

// Villageois qui passent commande.
export const VILLAGEOIS = [
  { nom: 'Gramoun Zélie',  peau: '#c98a5e', cheveux: '#ececec', chapeau: 'paille', chemise: '#c8402a' },
  { nom: 'Tonton Jo',      peau: '#8a5a38', cheveux: '#2a1a10', chapeau: 'casquette', chemise: '#2f7fb0' },
  { nom: 'Tantine Nadia',  peau: '#d9a070', cheveux: '#3a2418', chapeau: 'foulard', chemise: '#e8a020' },
  { nom: 'Ti Pierro',      peau: '#e0b080', cheveux: '#5a3a1a', chapeau: null, chemise: '#3f9a4a' },
  { nom: 'Marcel',         peau: '#b07a50', cheveux: '#808080', chapeau: 'paille', chemise: '#7a4a9a' },
  { nom: 'Mamie Josiane',  peau: '#d49a68', cheveux: '#d8d8d8', chapeau: 'foulard', chemise: '#e0507a' },
  { nom: 'Dodo',           peau: '#9a6a44', cheveux: '#1a1008', chapeau: 'casquette', chemise: '#e86a20' },
  { nom: 'Maëva',          peau: '#dcaa78', cheveux: '#1a1008', chapeau: null, chemise: '#2aa8a0' },
  { nom: 'Kévin',          peau: '#c08a5a', cheveux: '#2a1a10', chapeau: null, chemise: '#c8a020' },
  { nom: 'Zoé',            peau: '#e8bc90', cheveux: '#8a4a20', chapeau: 'paille', chemise: '#d8406a' },
  { nom: 'Gran-mèr Rosette', peau: '#c48a60', cheveux: '#f0f0f0', chapeau: 'foulard', chemise: '#b04a8a' },
  { nom: 'Gran-pèr Ernest',  peau: '#8a5a38', cheveux: '#e8e8e8', chapeau: 'paille', chemise: '#5a7a3a' },
  { nom: 'Gran-mèr Tine',    peau: '#d4a070', cheveux: '#dcdcdc', chapeau: 'foulard', chemise: '#2a8a8a' },
  { nom: 'Gran-pèr Léon',    peau: '#a07048', cheveux: '#d0d0d0', chapeau: 'casquette', chemise: '#a0522a' },
];

// Niveaux
export const NIV_MAX = 25;
export const xpPourNiveau = n => 18 + 14 * (n - 1);
export const NB_PARCELLES_MAX = 60;
// 5 champs de 12 parcelles : 0 ferme, 1 est, 2 sud, 3 littoral (cannes), 4 Hauts
export const ZONE_CHAMP = ['bas', 'bas', 'bas', 'littoral', 'hauts'];
export const zoneParcelle = i => ZONE_CHAMP[Math.floor(i / 12)];
export function nivParcelle(i) {
  const z = Math.floor(i / 12), k = i % 12;
  if (z < 3) { let n = 1; while (4 + Math.floor(n * 1.3) <= i && n < NIV_MAX) n++; return n; }
  return ZONES[zoneParcelle(i)].niv + Math.floor(k / 3);
}
export const parcOuverte = (i, niv) => niv >= nivParcelle(i);
export const nbParcelles = niv => { let n = 0; for (let i = 0; i < NB_PARCELLES_MAX; i++) if (parcOuverte(i, niv)) n++; return n; };
export const capaciteGrenier = (niv, ameliorations) => 40 + 6 * niv + 25 * ameliorations;
export const coutGrenier = ameliorations => Math.round(60 * Math.pow(ameliorations + 1, 1.5));

// Ce qui se débloque à chaque niveau, pour la fenêtre de niveau gagné.
export function nouveautes(niv) {
  const r = [];
  for (const id of ORDRE_CULTURES) if (CULTURES[id].niv === niv) r.push({ type: 'item', id });
  for (const id of ORDRE_ENCLOS) if (ENCLOS[id].niv === niv) r.push({ type: 'enclos', id });
  for (const id of ORDRE_ATELIERS) if (ATELIERS[id].niv === niv) r.push({ type: 'atelier', id });
  for (const id of ORDRE_SOURCES) if (SOURCES[id].niv === niv) r.push({ type: 'source', id });
  if (BATEAU.niv === niv) r.push({ type: 'bateau' });
  const avant = nbParcelles(niv - 1), apres = nbParcelles(niv);
  if (apres > avant) r.push({ type: 'parcelle', n: apres - avant });
  return r;
}

// Objets que le joueur peut fabriquer ou récolter au niveau donné
export function itemsDispo(niv, ateliersOuverts = true) {
  const s = new Set();
  for (const id of ORDRE_CULTURES) if (CULTURES[id].niv <= niv) s.add(id);
  for (const id of ORDRE_ENCLOS) if (ENCLOS[id].niv <= niv) s.add(ENCLOS[id].donne);
  for (const id of ORDRE_ATELIERS) if (ATELIERS[id].niv <= niv) for (const r of ATELIERS[id].recettes) s.add(r.sort);
  for (const id of ORDRE_SOURCES) if (SOURCES[id].niv <= niv) s.add(SOURCES[id].donne);
  if (niv >= BATEAU.niv) for (const so of BATEAU.sorties) for (const k of Object.keys(so.prises)) s.add(k);
  return [...s].filter(id => ITEMS[id] && !['sol', 'meuble'].includes(ITEMS[id].kind));
}

// Gains d'une commande
export const xpItem = id => Math.max(1, Math.round(ITEMS[id].prix / 3));

// Messages doux (graphie de l'Académie de La Réunion)
export const MERCI = ['Mèrsi !', 'Mèrsi boukou !', 'Bon travay !', 'Zot lé jenti !'];
export const ASTUCES = [
  'Glisse ton doigt sur les parcelles mûres pour tout récolter d\'un coup.',
  'La pluie fait pousser les cultures plus vite.',
  'Le marché cherche un produit chaque jour : il est mieux payé.',
  'Les ateliers transforment tes récoltes en produits qui valent bien plus cher.',
  'Garde un peu de maïs et de fourrage pour nourrir tes animaux.',
  'Glisse le doigt sur le fond pour te déplacer, pince avec deux doigts pour zoomer.',
  'Le bouton étoile te mène tout de suite à ce qui est prêt, même loin.',
  'Cherche les pépites qui brillent sur la carte : elles disparaissent vite.',
  'Les arbres, les ruches et le filet se remplissent tout seuls. Reviens les cueillir.',
  'Le bateau part pêcher et revient chargé, même si tu as quitté la page.',
];
// Ce que disent les gens du village quand on les touche
export const PAROLES = ['Bonzour !', 'Koman i lé ?', 'Bon travay la fèrm !', 'I fé bon ajourd\'ui.', 'Mi rant dann mon kaz.', 'Zot lé jenti !', 'Lo solèy i tape for !', 'Mi ariv pran in bon kari.'];

// =====================================================================
// LA GRANDE SAGA : zones, histoire de l'île, forêt, eau, foyers, pêche, météo
// Tout est réglable ici. Les durées sont en secondes (la pousse continue hors ligne).
// =====================================================================

// ---------------------------------------------------------------- zones de la carte (4200 x 2600)
export const ZONES = {
  bas:      { nom: 'Bas et Savanes',    niv: 1,  rect: [0, 172, 2800, 1450],     emo: '🌾', desc: 'Ta ferme, tes champs, ton verger.' },
  littoral: { nom: 'Littoral',          niv: 6,  rect: [1100, 1450, 2090, 2000], emo: '🏭', desc: 'Les cannes et l\'usine sucrière, au bord de la mer.' },
  lagon:    { nom: 'Lagon et mer',      niv: 6,  rect: [2090, 985, 3600, 2600],  emo: '🌊', desc: 'Le lagon, le récif et le large.' },
  riviere:  { nom: 'Rivière et ravine', niv: 9,  rect: [2800, 172, 3600, 985],   emo: '💧', desc: 'L\'eau douce : puiser, pêcher, laver.' },
  hauts:    { nom: 'Les Hauts',         niv: 10, rect: [0, 1450, 1100, 2600],    emo: '⛰️', desc: 'Café, épices, géranium et élevage, dans la fraîcheur.' },
  foret:    { nom: 'Forêt des Hauts',   niv: 13, rect: [1100, 2000, 2090, 2600], emo: '🌳', desc: 'Les tamarins des Hauts et le bois de la ferme.' },
};
export const ORDRE_ZONES = Object.keys(ZONES);
export function zoneDe(x, y) {
  for (const id of ['lagon', 'riviere', 'hauts', 'foret', 'littoral']) { const r = ZONES[id].rect; if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return id; }
  return 'bas';
}

// ---------------------------------------------------------------- nouveaux objets
Object.assign(ITEMS, {
  // intrants du sol
  foin:       { nom: 'Foin',                  prix: 2,   kind: 'sol' },
  fumier:     { nom: 'Fumier',                prix: 3,   kind: 'sol' },
  // vivrier péi
  bred:       { nom: 'Brèdes',                prix: 7,   kind: 'culture' },
  manyok:     { nom: 'Manioc',                prix: 9,   kind: 'culture' },
  kristofin:  { nom: 'Christophines',         prix: 8,   kind: 'culture' },
  giraumon:   { nom: 'Giraumon',              prix: 11,  kind: 'culture' },
  lentil:     { nom: 'Lentilles de Cilaos',   prix: 30,  kind: 'culture' },
  // café Bourbon pointu (1715)
  kafecerize: { nom: 'Cerises de café',       prix: 18,  kind: 'culture' },
  kafeverd:   { nom: 'Café vert',             prix: 60,  kind: 'fabrique' },
  kafetorref: { nom: 'Café Bourbon pointu',   prix: 170, kind: 'fabrique' },
  // épices (Pierre Poivre)
  jirof:      { nom: 'Girofle',               prix: 22,  kind: 'culture' },
  mizkad:     { nom: 'Muscade',               prix: 26,  kind: 'culture' },
  pwav:       { nom: 'Poivre',                prix: 20,  kind: 'culture' },
  kanel:      { nom: 'Cannelle',              prix: 24,  kind: 'culture' },
  // plantes à parfum
  geranium:   { nom: 'Géranium rosat',        prix: 18,  kind: 'culture' },
  vetiver:    { nom: 'Vétiver',               prix: 22,  kind: 'culture' },
  baierose:   { nom: 'Baie rose',             prix: 28,  kind: 'culture' },
  ylang:      { nom: 'Ylang-ylang',           prix: 30,  kind: 'culture' },
  ilgeran:    { nom: 'Huile de géranium',     prix: 260, kind: 'fabrique' },
  ilvetiver:  { nom: 'Huile de vétiver',      prix: 300, kind: 'fabrique' },
  ilylang:    { nom: 'Huile d\'ylang',        prix: 320, kind: 'fabrique' },
  vaniprep:   { nom: 'Vanille préparée',      prix: 130, kind: 'fabrique' },
  // sucre
  sikblon:    { nom: 'Sucre blond',           prix: 34,  kind: 'fabrique' },
  sikblan:    { nom: 'Sucre blanc',           prix: 52,  kind: 'fabrique' },
  sirokann:   { nom: 'Sirop de canne',        prix: 28,  kind: 'fabrique' },
  melas:      { nom: 'Mélasse',               prix: 22,  kind: 'fabrique' },
  // farines
  farinmayi:  { nom: 'Farine de maïs',        prix: 14,  kind: 'fabrique' },
  farinmanyok:{ nom: 'Farine de manioc',      prix: 24,  kind: 'fabrique' },
  // bois
  boistamarin:{ nom: 'Bois de tamarin',       prix: 24,  kind: 'bois' },
  boiscoul:   { nom: 'Bois de couleur',       prix: 20,  kind: 'bois' },
  boisfilao:  { nom: 'Bois de filao',         prix: 9,   kind: 'bois' },
  boiseuca:   { nom: 'Bois d\'eucalyptus',    prix: 8,   kind: 'bois' },
  planche:    { nom: 'Planches',              prix: 46,  kind: 'bois' },
  bardeau:    { nom: 'Bardeaux de tamarin',   prix: 30,  kind: 'bois' },
  chaise:     { nom: 'Chaise en tamarin',     prix: 150, kind: 'meuble' },
  banc:       { nom: 'Banc de varangue',      prix: 230, kind: 'meuble' },
  table:      { nom: 'Table en tamarin',      prix: 340, kind: 'meuble' },
  armoire:    { nom: 'Armoire en tamarin',    prix: 640, kind: 'meuble' },
  // animaux
  viandeporc: { nom: 'Porc de la ferme',      prix: 56,  kind: 'animal' },
  viandezebu: { nom: 'Zébu de la ferme',      prix: 88,  kind: 'animal' },
  laine:      { nom: 'Laine de brebis',       prix: 40,  kind: 'animal' },
  // pêche : rivière, lagon, large
  kamaronri:  { nom: 'Chevrettes',            prix: 24,  kind: 'peche' },
  anguille:   { nom: 'Anguille',              prix: 38,  kind: 'peche' },
  bichique:   { nom: 'Bichiques',             prix: 90,  kind: 'peche' },
  capucin:    { nom: 'Capucins nains',        prix: 16,  kind: 'peche' },
  merou:      { nom: 'Cabot (petit mérou)',   prix: 44,  kind: 'peche' },
  langouste:  { nom: 'Langouste',             prix: 120, kind: 'peche' },
  crabegirafe:{ nom: 'Crabe girafe',          prix: 64,  kind: 'peche' },
  listao:     { nom: 'Bonite listao',         prix: 42,  kind: 'peche' },
  coryphene:  { nom: 'Dorade coryphène',      prix: 70,  kind: 'peche' },
  thazard:    { nom: 'Thazard bâtard',        prix: 84,  kind: 'peche' },
  espadon:    { nom: 'Espadon',               prix: 150, kind: 'peche' },
  marlin:     { nom: 'Marlin',                prix: 260, kind: 'peche' },
});
for (const k of Object.keys(ITEMS)) if (!ORDRE_ITEMS.includes(k)) ORDRE_ITEMS.push(k);

// ---------------------------------------------------------------- cultures historiques
// zones : seules ces zones conviennent. rend : récolte normale. eau : besoin d'eau 1 à 3.
// mal : risque de maladie (0 à 1). hist : la petite histoire qui s'affiche en touchant la plante.
Object.assign(CULTURES, {
  bred:       { niv: 2,  temps: 120, graine: 3,  xp: 2, couleur: '#4aa03a', eau: 2, conseil: 'Les brèdes sont les feuilles du bon cari péi. Elles poussent vite.' },
  manyok:     { niv: 5,  temps: 300, graine: 5,  xp: 4, couleur: '#c8a070', eau: 1, conseil: 'Le manioc supporte la sécheresse. On en tire de la farine.' },
  kristofin:  { niv: 6,  temps: 240, graine: 5,  xp: 4, couleur: '#8ccc6a', eau: 2, conseil: 'La christophine grimpe sur sa tonnelle. On en fait des gratins et des rougails.' },
  giraumon:   { niv: 7,  temps: 330, graine: 6,  xp: 5, couleur: '#e8903a', eau: 2, conseil: 'Le giraumon donne un bon potage, doux et orangé.' },
  lentil:     { niv: 11, temps: 600, graine: 14, xp: 9, couleur: '#8a7a50', eau: 2, zones: ['hauts'], conseil: 'Les lentilles de Cilaos poussent en altitude. Elles sont réputées.' },
  kafecerize: { niv: 10, temps: 900, graine: 40, xp: 16, couleur: '#c8201e', eau: 2, zones: ['hauts'], mal: 0.3, maladie: 'la rouille du caféier', rend: 2,
                conseil: 'Le Bourbon pointu est un caféier nain en forme de sapin. Il pousse lentement, mais son grain est exceptionnel.',
                hist: 'En 1715, des plants de café arrivent de Moka et la Compagnie des Indes encourage cette culture à Bourbon.' },
  jirof:      { niv: 14, temps: 720, graine: 30, xp: 12, couleur: '#7a4a2a', eau: 2, zones: ['hauts'], hist: 'Pierre Poivre, intendant des îles dans les années 1760, fait acclimater le giroflier et le muscadier.' , conseil: 'Le girofle est un bouton de fleur séché.' },
  mizkad:     { niv: 15, temps: 780, graine: 34, xp: 13, couleur: '#a8704a', eau: 2, zones: ['hauts'], conseil: 'La muscade est la graine d\'un fruit, enveloppée d\'un petit voile rouge.' },
  pwav:       { niv: 14, temps: 600, graine: 26, xp: 11, couleur: '#3a3a3a', eau: 2, zones: ['hauts'], conseil: 'Le poivre pousse en liane, avec ses grappes de petites baies.' },
  kanel:      { niv: 16, temps: 840, graine: 36, xp: 14, couleur: '#b8743a', eau: 2, zones: ['hauts'], conseil: 'La cannelle est l\'écorce séchée d\'un arbre.' },
  geranium:   { niv: 18, temps: 480, graine: 20, xp: 11, couleur: '#7ab050', eau: 1, zones: ['hauts'], conseil: 'Le géranium rosat se distille au champ. Il en faut beaucoup pour un peu d\'huile.', hist: 'Venu d\'Afrique du Sud au XIXe siècle, le géranium rosat est devenu la deuxième culture d\'exportation de l\'île.' },
  vetiver:    { niv: 19, temps: 600, graine: 22, xp: 13, couleur: '#a8b060', eau: 1, zones: ['hauts'], conseil: 'On distille les racines du vétiver, qui servait d\'abord à couvrir les toits.' },
  baierose:   { niv: 20, temps: 540, graine: 26, xp: 13, couleur: '#e85a7a', eau: 1, zones: ['hauts'], conseil: 'La baie rose est la plante à parfum la plus exportée aujourd\'hui.' },
  ylang:      { niv: 21, temps: 720, graine: 30, xp: 15, couleur: '#f0d84a', eau: 3, zones: ['hauts'], conseil: 'Les fleurs d\'ylang-ylang parfument les plus grands flacons.' },
});
for (const k of Object.keys(CULTURES)) if (!ORDRE_CULTURES.includes(k)) ORDRE_CULTURES.push(k);
ORDRE_CULTURES.sort((a, b) => CULTURES[a].niv - CULTURES[b].niv);
// la canne à sucre : meilleure rendement sur le littoral (voir cachalot)
CULTURES.kann.hist = 'La canne à sucre arrive en force dès 1815 et change toute l\'île.';
CULTURES.kann.mal = 0.15; CULTURES.kann.maladie = 'le charbon de la canne';
CULTURES.vanilie.hist = 'En 1841, Edmond Albius invente la pollinisation à la main, encore utilisée partout dans le monde.';
// la campagne sucrière va de juin à décembre
export const campagneSucriere = (date = new Date()) => { const m = date.getMonth() + 1; return m >= 6 && m <= 12; };

// ---------------------------------------------------------------- enclos de plus
Object.assign(ENCLOS, {
  cochons: { nom: 'Porcherie',       bete: 'cochon', niv: 14, construction: { planches: 3, coins: 120 }, mange: { mayi: 1, bred: 1 }, donne: 'viandeporc', temps: 160, base: 1, tous: 4, depart: 14, max: 4, verbe: 'ont bien grossi' },
  zebus:   { nom: 'Enclos à zébus',  bete: 'zebu',   niv: 15, construction: { planches: 4, coins: 200 }, mange: { fouraj: 2 },        donne: 'viandezebu', temps: 220, base: 1, tous: 5, depart: 15, max: 3, verbe: 'sont prêts' },
  brebis:  { nom: 'Enclos à brebis', bete: 'brebis', niv: 17, construction: { planches: 4, coins: 260 }, mange: { fouraj: 1 },        donne: 'laine',      temps: 140, base: 2, tous: 4, depart: 17, max: 4, verbe: 'donnent leur laine' },
});
ORDRE_ENCLOS.push('cochons', 'zebus', 'brebis');
// les animaux mangent aussi du foin à la place du fourrage
export const ALIMENT_ALT = { fouraj: 'foin' };

// ---------------------------------------------------------------- ateliers de plus
Object.assign(ATELIERS, {
  moulinmayi:  { nom: 'Moulin à farine', niv: 5, recettes: [
    { id: 'farinmayi',   ent: { mayi: 3 },   sort: 'farinmayi',   temps: 50 },
    { id: 'farinmanyok', ent: { manyok: 3 }, sort: 'farinmanyok', temps: 80 } ] },
  sechoir:     { nom: 'Séchoir à vanille', niv: 8, recettes: [
    { id: 'vaniprep', ent: { vanilie: 2 }, sort: 'vaniprep', temps: 180, note: 'En vrai, la vanille est ébouillantée, étuvée puis séchée pendant plusieurs semaines.' } ] },
  usine:       { nom: 'Usine sucrière', niv: 6, energie: true, recettes: [
    { id: 'sirokann', ent: { kann: 2 }, sort: 'sirokann', temps: 70,  bagasse: 1, etapes: ['Broyage', 'Extraction du jus', 'Épuration', 'Évaporation'] },
    { id: 'melas',    ent: { kann: 2, jukann: 1 }, sort: 'melas', temps: 90, bagasse: 1, etapes: ['Broyage', 'Extraction du jus', 'Épuration', 'Cuisson'] },
    { id: 'sikblon',  ent: { kann: 4 }, sort: 'sikblon',  temps: 130, bagasse: 2, etapes: ['Broyage', 'Extraction du jus', 'Épuration', 'Évaporation', 'Cuisson', 'Centrifugation'] },
    { id: 'sikblan',  ent: { kann: 6 }, sort: 'sikblan',  temps: 200, bagasse: 3, etapes: ['Broyage', 'Extraction du jus', 'Épuration', 'Évaporation', 'Première cuisson', 'Deuxième cuisson', 'Troisième cuisson', 'Centrifugation'] } ] },
  torrefaction:{ nom: 'Torréfaction du café', niv: 10, recettes: [
    { id: 'kafeverd',   ent: { kafecerize: 3 }, sort: 'kafeverd',   temps: 100, etapes: ['Séchage', 'Décorticage'] },
    { id: 'kafetorref', ent: { kafeverd: 2 },   sort: 'kafetorref', temps: 130, etapes: ['Torréfaction', 'Refroidissement'] } ] },
  distillerie: { nom: 'Distillerie', niv: 18, recettes: [
    { id: 'ilgeran',   ent: { geranium: 8 }, sort: 'ilgeran',   temps: 220, note: 'Il faut environ 300 kg de plante pour 1 kg d\'huile essentielle de géranium.' },
    { id: 'ilvetiver', ent: { vetiver: 6 },  sort: 'ilvetiver', temps: 260, note: 'On distille les racines du vétiver.' },
    { id: 'ilylang',   ent: { ylang: 6 },    sort: 'ilylang',   temps: 260 } ] },
  scierie:     { nom: 'Scierie', niv: 13, recettes: [
    { id: 'planche',  ent: { boistamarin: 2 }, sort: 'planche', temps: 70 },
    { id: 'planche2', ent: { boiscoul: 2 },    sort: 'planche', temps: 60 },
    { id: 'bardeau',  ent: { boistamarin: 1 }, sort: 'bardeau', temps: 50 } ] },
  ebenisterie: { nom: 'Atelier d\'ébénisterie', niv: 14, recettes: [
    { id: 'chaise',  ent: { planche: 2 },             sort: 'chaise',  temps: 100 },
    { id: 'banc',    ent: { planche: 3 },             sort: 'banc',    temps: 130 },
    { id: 'table',   ent: { planche: 4 },             sort: 'table',   temps: 170 },
    { id: 'armoire', ent: { planche: 6, bardeau: 2 }, sort: 'armoire', temps: 260 } ] },
});
ORDRE_ATELIERS.push('moulinmayi', 'sechoir', 'usine', 'torrefaction', 'distillerie', 'scierie', 'ebenisterie');

// ---------------------------------------------------------------- forêt : essences et replantation
export const ESSENCES = {
  tamarin: { nom: 'Tamarin des Hauts', temps: 1200, bois: 'boistamarin', qte: 2, replant: 8, niv: 13, note: 'Endémique de La Réunion, on l\'appelle aussi « chêne de Bourbon ». Il pousse lentement et son bois tendre se travaille bien.' },
  couleur: { nom: 'Bois de couleur',   temps: 840,  bois: 'boiscoul',    qte: 2, replant: 6, niv: 15, note: 'Un bois précieux, qui demande de la patience.' },
  filao:   { nom: 'Filao',             temps: 480,  bois: 'boisfilao',   qte: 3, replant: 3, niv: 13, note: 'Il pousse vite : bon pour le chauffage.' },
  eucalyptus: { nom: 'Eucalyptus',     temps: 360,  bois: 'boiseuca',    qte: 3, replant: 3, niv: 13, note: 'Il pousse vite, pour le chauffage et la construction.' },
};
export const ORDRE_ESSENCES = Object.keys(ESSENCES);
export const NB_ARBRES_FORET = 12;
export const SOUCHES_MAX = 3; // au-delà, on replante avant de couper

// ---------------------------------------------------------------- eau
export const EAU = {
  seaux: [{ nom: 'Deux seaux', cap: 4, niv: 1, prix: 0 }, { nom: 'Le bertel', cap: 8, niv: 5, prix: 90 }, { nom: 'La charrette', cap: 14, niv: 11, prix: 280 }],
  points: {
    puits:    { nom: 'Le puits',        niv: 1, don: 3, recharge: 45, sec: true,  info: 'Il se vide un peu quand il ne pleut pas.' },
    citerne:  { nom: 'La citerne',      niv: 4, cuve: 14, info: 'Elle se remplit sous la pluie et lentement le reste du temps.' },
    ravine:   { nom: 'La ravine',       niv: 10, don: 99, recharge: 20, info: 'Beaucoup d\'eau, mais c\'est loin de la ferme.' },
    riviere:  { nom: 'La rivière',      niv: 9, don: 99, recharge: 20, info: 'Un grand débit, jusqu\'à la mer.' },
  },
  arrosage: 0.18, // part du temps de pousse gagnée à chaque seau
};

// ---------------------------------------------------------------- foyers (les maisons du village)
export const NB_FOYERS = 4;
export const FOYERS_NOMS = ['La case de Gramoun Zélie', 'La case de Tonton Jo', 'La case de Tantine Nadia', 'La case de Ti Pierro'];
export const DEMANDES_FOYER = [
  { eau: [1, 3] }, { bois: [1, 3] }, { item: 'kristofin', n: [1, 2] }, { item: 'bred', n: [2, 3] }, { item: 'manyok', n: [1, 2] }, { item: 'farinmayi', n: [1, 2] },
  { item: 'sik', n: [1, 2] }, { item: 'letchi', n: [1, 2] }, { item: 'kafetorref', n: [1, 1], niv: 12 }, { item: 'banc', n: [1, 1], niv: 13 },
];

// ---------------------------------------------------------------- pêche : bestiaire vérifié
// lieu : riviere | lagon | large. rare : 1 courant, 2 rare, 3 très rare. protege : on apprend à le relâcher.
// mois : mois d'ouverture (1 à 12). Si le mois est fermé, l'espèce est à relâcher.
export const POISSONS = {
  kamaronri:  { lieu: 'riviere', nom: 'Chevrette',            sci: 'Macrobrachium', rare: 1, force: 0.35, note: 'Une grosse crevette d\'eau douce, qu\'on appelle aussi camaron.' },
  anguille:   { lieu: 'riviere', nom: 'Anguille',             sci: 'Anguilla',      rare: 2, force: 0.6,  note: 'Elle vit en rivière et descend se reproduire en mer.' },
  bichique:   { lieu: 'riviere', nom: 'Bichiques',            sci: 'Sicyopterus lagocephalus', rare: 3, force: 0.3, mois: [9, 10, 11, 12, 1, 2], limite: 3,
                note: 'Ce sont les bébés du cabot bouche ronde. La pêche est fermée de mars à août pour les protéger, et limitée le reste de l\'année.' },
  cabot:      { lieu: 'riviere', nom: 'Cabot bouche ronde',   sci: 'Sicyopterus lagocephalus', rare: 2, force: 0.5, protege: true,
                note: 'L\'adulte du bichique. Sa pêche en rivière est interdite : on le relâche toujours.' },
  capucin:    { lieu: 'lagon',   nom: 'Capucin nain',         sci: 'Mulloidichthys flavolineatus', rare: 1, force: 0.35, note: 'Un petit poisson du lagon, très commun.' },
  merou:      { lieu: 'lagon',   nom: 'Cabot (petit mérou)', sci: 'Epinephelus', rare: 2, force: 0.6, note: 'Plusieurs mérous du lagon sont menacés : on ne garde que les petits et on laisse les gros.' },
  merougros:  { lieu: 'lagon',   nom: 'Gros mérou',           sci: 'Epinephelus', rare: 3, force: 0.8, protege: true, note: 'Plusieurs grands mérous sont menacés. On les relâche pour qu\'ils se reproduisent.' },
  langouste:  { lieu: 'lagon',   nom: 'Langouste',            sci: 'Panulirus', rare: 3, force: 0.65, mois: [4, 5, 6, 7, 8, 9, 10, 11], femelleOeufs: true,
                note: 'Pêche autorisée d\'avril à novembre seulement, jamais une femelle avec des œufs.' },
  crabegirafe:{ lieu: 'lagon',   nom: 'Crabe girafe',         sci: 'Ranina ranina', rare: 2, force: 0.55, note: 'Un crabe rouge qui vit enfoui dans le sable. Sa pêche est réglementée.' },
  zourit:     { lieu: 'lagon',   nom: 'Zourite',              sci: 'Octopus', rare: 2, force: 0.6, note: 'Le poulpe, pêché avec soin, en respectant les règles.' },
  poissonpierre: { lieu: 'lagon', nom: 'Poisson-pierre',      sci: 'Synanceia verrucosa', rare: 2, force: 0.3, venimeux: true,
                note: 'Il ressemble à un caillou et ses épines sont très venimeuses. On ne le touche jamais, on le relâche.' },
  rascasse:   { lieu: 'lagon',   nom: 'Rascasse volante',     sci: 'Pterois', rare: 2, force: 0.3, venimeux: true, note: 'Belle mais venimeuse : on la relâche sans la toucher.' },
  listao:     { lieu: 'large',   nom: 'Bonite listao',        sci: 'Katsuwonus pelamis', rare: 1, force: 0.55, note: 'Un petit thon rapide qui voyage en banc.' },
  coryphene:  { lieu: 'large',   nom: 'Dorade coryphène',     sci: 'Coryphaena hippurus', rare: 1, force: 0.65, note: 'La plus courante des pêches au large, aux reflets dorés et bleus.' },
  thazard:    { lieu: 'large',   nom: 'Thazard bâtard',       sci: 'Acanthocybium solandri', rare: 2, force: 0.75, note: 'On l\'appelle aussi thon banane, un poisson long et très rapide.' },
  espadon:    { lieu: 'large',   nom: 'Espadon',              sci: 'Xiphias gladius', rare: 3, force: 0.9, note: 'Un grand poisson à long bec, très puissant.' },
  marlin:     { lieu: 'large',   nom: 'Marlin',               sci: 'Makaira', rare: 3, force: 1.0, note: 'Le marlin bleu ou noir : le roi du large, qui peut dépasser plusieurs centaines de kilos.' },
};
export const ORDRE_POISSONS = Object.keys(POISSONS);
// ce qu'on garde dans le grenier quand on pêche l'espèce
export const POISSON_ITEM = { kamaronri: 'kamaronri', anguille: 'anguille', bichique: 'bichique', capucin: 'capucin', merou: 'merou', langouste: 'langouste', crabegirafe: 'crabegirafe', zourit: 'zourit',
  listao: 'listao', coryphene: 'coryphene', thazard: 'thazard', espadon: 'espadon', marlin: 'marlin' };
export const LIEUX_PECHE = {
  riviere: { nom: 'La rivière', niv: 9,  appats: ['vers', 'pain'] },
  lagon:   { nom: 'Le lagon',   niv: 6,  appats: ['vers', 'crevette'] },
  large:   { nom: 'Le large',   niv: 11, appats: ['crevette', 'leurre'] },
};

// ---------------------------------------------------------------- météo
export const METEOS = {
  soleil:     { nom: 'Soleil',            emo: '☀️' },
  nuages:     { nom: 'Nuageux',           emo: '⛅' },
  pluie:      { nom: 'Averses',           emo: '🌧️' },
  orage:      { nom: 'Orage',             emo: '⛈️' },
  vent:       { nom: 'Vent fort',         emo: '💨' },
  canicule:   { nom: 'Canicule',          emo: '🥵' },
  secheresse: { nom: 'Sécheresse',        emo: '🏜️' },
  cyclone:    { nom: 'Cyclone',           emo: '🌀' },
};
// cyclone : saison de novembre à avril. Alertes : jaune (72 h avant), orange (24 h avant), rouge, puis phase de sauvegarde.
// Dans le jeu, 72 h passent en 6 minutes pour que ce soit jouable.
export const saisonCyclonique = (date = new Date()) => { const m = date.getMonth() + 1; return m >= 11 || m <= 4; };
export const CYCLONE = { jaune: 360, orange: 180, rouge: 60, duree: 70, sauvegarde: 90 };

// ---------------------------------------------------------------- chapitres de l'histoire
export const CHAPITRES = [
  { id: 'cafe',    nom: 'L\'époque du café',      de: 1,  a: 13, an: '1715', teinte: 'rgba(120,80,30,.06)',
    resume: 'En 1715, des plants de café arrivent de Moka sur l\'île Bourbon. La ferme de gramoun renaît entre vivres, élevage et premiers caféiers.',
    but: 'Remets en route les champs et prépare l\'arrivée du café dans les Hauts.', favori: ['kafetorref', 'kafecerize', 'mayi', 'manyok'] },
  { id: 'canne',   nom: 'L\'époque de la canne',  de: 14, a: 17, an: '1815', teinte: 'rgba(90,120,40,.05)',
    resume: 'À partir de 1815, la canne à sucre change l\'île : usines, cachalots et campagnes sucrières. C\'est aussi le temps des épices de Pierre Poivre.',
    but: 'Fais tourner l\'usine pendant la campagne et cultive les épices.', favori: ['sikblan', 'sikblon', 'rom', 'jirof'] },
  { id: 'geranium',nom: 'L\'époque du géranium',  de: 18, a: 22, an: 'XIXe siècle', teinte: 'rgba(200,100,140,.05)',
    resume: 'Le géranium rosat, le vétiver et l\'ylang parfument l\'île. Les alambics fument dans les Hauts : c\'est la deuxième culture d\'exportation, après la canne.',
    but: 'Distille des huiles essentielles et soigne tes plantes à parfum.', favori: ['ilgeran', 'ilvetiver', 'vaniprep', 'ilylang'] },
  { id: 'moderne', nom: 'L\'île d\'aujourd\'hui', de: 23, a: 99, an: 'Aujourd\'hui', teinte: 'rgba(60,120,200,.04)',
    resume: 'Ta ferme est devenue le domaine de l\'île : on y vient pour le café, les huiles, le bois et le bon cari.',
    but: 'Garde ton domaine vivant et partage tes récoltes avec les foyers.', favori: ['karizourit', 'romarranze', 'armoire', 'kafetorref'] },
];
export const chapitreDe = niv => CHAPITRES.find(c => niv >= c.de && niv <= c.a) || CHAPITRES[CHAPITRES.length - 1];

// ---------------------------------------------------------------- fêtes (par date réelle)
export const FETES = [
  { id: 'noel',   nom: 'Noël à La Réunion', du: [12, 18], au: [12, 26], emo: '🎄', msg: 'C\'est la saison des letchis et des tables de fête : les commandes sont mieux payées.', item: 'letchi', bonus: 1.25 },
  { id: 'fetkaf', nom: 'Fèt Kaf, le 20 désanm', du: [12, 19], au: [12, 21], emo: '🕯️', msg: 'On commémore l\'abolition de l\'esclavage, le 20 décembre 1848. La ferme se souvient et les voisins se retrouvent.', item: 'kafetorref', bonus: 1.2 },
  { id: 'an',     nom: 'Nouvel an', du: [12, 30], au: [1, 2], emo: '🎆', msg: 'Bonne année ! Les foyers prennent de belles commandes.', item: 'gatokok', bonus: 1.2 },
];
export function feteDuJour(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate(), v = m * 100 + d;
  return FETES.filter(f => { const a = f.du[0] * 100 + f.du[1], b = f.au[0] * 100 + f.au[1]; return a <= b ? v >= a && v <= b : v >= a || v <= b; });
}

// ---------------------------------------------------------------- objectifs courts, moyens et longs
// stat : compteur dans S.stats. n : cible. court : 3 min, moyen : une session, long : des semaines.
export const OBJECTIFS = [
  { id: 'rec10',  type: 'court', stat: 'recoltes',  n: 10,  txt: 'Récolter 10 fois', coins: 25, xp: 6 },
  { id: 'liv3',   type: 'court', stat: 'livrees',   n: 3,   txt: 'Livrer 3 commandes', coins: 30, xp: 8 },
  { id: 'faucher', type: 'court', stat: 'fauche',   n: 6,   txt: 'Faucher 6 touffes d\'herbe', coins: 20, xp: 5 },
  { id: 'eau8',   type: 'court', stat: 'eauPortee', n: 8,   txt: 'Porter 8 seaux d\'eau', coins: 25, xp: 6 },
  { id: 'rec60',  type: 'moyen', stat: 'recoltes',  n: 60,  txt: 'Récolter 60 fois', coins: 90, xp: 20 },
  { id: 'liv12',  type: 'moyen', stat: 'livrees',   n: 12,  txt: 'Livrer 12 commandes', coins: 110, xp: 24 },
  { id: 'peche8', type: 'moyen', stat: 'peches',    n: 8,   txt: 'Pêcher 8 poissons', coins: 100, xp: 22 },
  { id: 'foyer6', type: 'moyen', stat: 'foyers',    n: 6,   txt: 'Aider 6 fois les foyers', coins: 120, xp: 24 },
  { id: 'bois10', type: 'moyen', stat: 'coupes',    n: 10,  txt: 'Couper et replanter 10 arbres', coins: 120, xp: 24 },
  { id: 'rec400', type: 'long',  stat: 'recoltes',  n: 400, txt: 'Récolter 400 fois', coins: 400, xp: 80, letchis: 1 },
  { id: 'liv60',  type: 'long',  stat: 'livrees',   n: 60,  txt: 'Livrer 60 commandes', coins: 500, xp: 90, letchis: 1 },
  { id: 'album15', type: 'long', stat: 'album',     n: 12,  txt: 'Remplir 12 pages de l\'album de pêche', coins: 450, xp: 90, letchis: 1 },
  { id: 'foyer40', type: 'long', stat: 'foyers',    n: 40,  txt: 'Aider 40 fois les foyers', coins: 600, xp: 100, letchis: 1 },
  { id: 'meuble6', type: 'long', stat: 'meubles',   n: 6,   txt: 'Fabriquer 6 meubles', coins: 520, xp: 90, letchis: 1 },
];

// ---------------------------------------------------------------- outils du sol
export const OUTILS = [
  { id: 'faucille', nom: 'Faucille',          niv: 1,  prix: 0,   foin: 1, desc: 'Pour couper l\'herbe et défricher.' },
  { id: 'sabre',    nom: 'Sabre d\'abattage', niv: 8,  prix: 160, foin: 2, desc: 'Plus de foin à chaque coup.' },
  { id: 'debroussailleuse', nom: 'Débroussailleuse', niv: 14, prix: 520, foin: 3, desc: 'Elle défriche aussi les parcelles voisines.' },
];
export const ZERBAZ_DELAI = 220; // secondes avant que les mauvaises herbes envahissent une parcelle vide
export const FANE_DELAI = 520;   // secondes avant qu'une récolte oubliée flétrisse (on peut la sauver)
export const HERBE_REPOUSSE = 110;
