// Ma fèrm péi · Kwélafé Production · kwelafeproduction.com
// Données du jeu : cultures, animaux, atelier, communes, 70 savoirs péi et 70 niveaux.
// Rien ici ne dépend du rendu : tout est testable sous Node.

export const CULTURES = {
  mais:      { nom: 'Maïs',            duree: 18,  rend: 3, prix: 4,   graine: 1,  niv: 1,  couleur: '#f2c230', saison: 'toute l\'année' },
  tomate:    { nom: 'Tomate',          duree: 24,  rend: 3, prix: 6,   graine: 1,  niv: 1,  couleur: '#d8392a', saison: 'toute l\'année' },
  chouchou:  { nom: 'Chouchou',        duree: 34,  rend: 3, prix: 9,   graine: 2,  niv: 3,  couleur: '#8cc05a', saison: 'été austral' },
  patate:    { nom: 'Patate douce',    duree: 40,  rend: 3, prix: 10,  graine: 2,  niv: 5,  couleur: '#9b5fb0', saison: 'toute l\'année' },
  bringelle: { nom: 'Bringelle',       duree: 46,  rend: 3, prix: 12,  graine: 3,  niv: 7,  couleur: '#6b3a8c', saison: 'toute l\'année' },
  canne:     { nom: 'Canne à sucre',   duree: 66,  rend: 3, prix: 14,  graine: 4,  niv: 9,  couleur: '#9bc54a', saison: 'coupe de juillet à décembre' },
  ananas:    { nom: 'Ananas Victoria', duree: 84,  rend: 2, prix: 22,  graine: 6,  niv: 12, couleur: '#f0a030', saison: 'été austral' },
  geranium:  { nom: 'Géranium rosat',  duree: 78,  rend: 3, prix: 20,  graine: 6,  niv: 15, couleur: '#e868a8', saison: 'toute l\'année' },
  vanille:   { nom: 'Vanille',         duree: 110, rend: 2, prix: 40,  graine: 10, niv: 19, couleur: '#c8b070', saison: 'récolte en hiver austral' },
  letchi:    { nom: 'Letchi',          duree: 140, rend: 5, prix: 12,  graine: 14, niv: 23, couleur: '#d8283a', saison: 'novembre à janvier', arbre: true, repousse: 80 },
  cafe:      { nom: 'Café Bourbon pointu', duree: 96, rend: 3, prix: 30, graine: 12, niv: 27, couleur: '#b83030', saison: 'récolte en hiver austral' },
  mangue:    { nom: 'Mangue',          duree: 170, rend: 4, prix: 16,  graine: 16, niv: 31, couleur: '#f09a28', saison: 'novembre à février', arbre: true, repousse: 100 },
};

export const ORDRE_CULTURES = Object.keys(CULTURES);

export const PRODUITS = {
  oeuf:     { nom: 'Œuf',               prix: 5,   niv: 1 },
  oeufc:    { nom: 'Œuf de canard',     prix: 7,   niv: 12 },
  laitc:    { nom: 'Lait de cabri',     prix: 14,  niv: 9 },
  lait:     { nom: 'Lait de vache',     prix: 12,  niv: 4 },
  sirop:    { nom: 'Sirop de canne',    prix: 46,  niv: 10 },
  farine:   { nom: 'Farine de maïs',    prix: 18,  niv: 8 },
  rougail:  { nom: 'Rougail tomate',    prix: 34,  niv: 8 },
  gateau:   { nom: 'Gâteau patate',     prix: 58,  niv: 12 },
  huile:    { nom: 'Huile de géranium', prix: 96,  niv: 16 },
  vanseche: { nom: 'Vanille séchée',    prix: 130, niv: 20 },
  confiture:{ nom: 'Confiture de letchi', prix: 54, niv: 24 },
  cafetor:  { nom: 'Café torréfié',     prix: 92,  niv: 28 },
};

// Atelier (l'usine de la ferme) : recette = { entrée: quantité }, durée en secondes
export const RECETTES = {
  farine:    { entree: { mais: 3 },                 duree: 14, niv: 8 },
  rougail:   { entree: { tomate: 3 },               duree: 16, niv: 8 },
  sirop:     { entree: { canne: 2 },                duree: 24, niv: 10 },
  gateau:    { entree: { patate: 2, oeuf: 1 },      duree: 26, niv: 12 },
  huile:     { entree: { geranium: 3 },             duree: 34, niv: 16 },
  vanseche:  { entree: { vanille: 2 },              duree: 44, niv: 20 },
  confiture: { entree: { letchi: 3 },               duree: 30, niv: 24 },
  cafetor:   { entree: { cafe: 3 },                 duree: 32, niv: 28 },
};

export const ANIMAUX = {
  poule:  { nom: 'Poule',  produit: 'oeuf',  mange: 'mais',  duree: 22, prix: 30 },
  canard: { nom: 'Canard', produit: 'oeufc', mange: 'mais',  duree: 28, prix: 60 },
  cabri:  { nom: 'Cabri',  produit: 'laitc', mange: 'canne', duree: 34, prix: 90 },
  vache:  { nom: 'Vache',  produit: 'lait',  mange: 'canne', duree: 40, prix: 120 },
};

// Emplacements d'animaux dans les enclos : type, niveau requis, prix (0 = offert)
export const EMPLACEMENTS = [
  { type: 'poule',  niv: 1,  prix: 0 },
  { type: 'poule',  niv: 4,  prix: 30 },
  { type: 'vache',  niv: 4,  prix: 120 },
  { type: 'cabri',  niv: 9,  prix: 90 },
  { type: 'canard', niv: 12, prix: 60 },
  { type: 'poule',  niv: 14, prix: 40 },
  { type: 'cabri',  niv: 20, prix: 110 },
  { type: 'canard', niv: 25, prix: 80 },
];

export const NB_PARCELLES = 20;
export const PARCELLES_DEPART = 6;
export const prixParcelle = k => 30 + (k - PARCELLES_DEPART) * 26;   // k = numéro de la parcelle (0..19)

export const COMMUNES = ['Saint-Denis', 'Sainte-Marie', 'Sainte-Suzanne', 'Saint-André', 'Bras-Panon', 'Salazie', 'Saint-Benoît',
  'La Plaine-des-Palmistes', 'Sainte-Rose', 'Saint-Philippe', 'Le Tampon', 'Saint-Joseph', 'Petite-Île', 'Saint-Pierre', 'Les Avirons',
  'L\'Étang-Salé', 'Saint-Louis', 'Cilaos', 'Entre-Deux', 'Saint-Leu', 'Trois-Bassins', 'Saint-Paul', 'Le Port', 'La Possession'];

export const CHAPITRES = [
  'Les premières graines', 'Le jardin prend forme', 'La ferme s\'agrandit', 'Les saveurs de l\'île', 'Les trésors des Hauts',
  'Le grand marché', 'Transmettre demain',
];

export const SAVOIRS = [
  'La Réunion est une île volcanique de l\'océan Indien, dans l\'archipel des Mascareignes, avec Maurice et Rodrigues.',
  'Le Piton de la Fournaise est l\'un des volcans les plus actifs du monde : il entre souvent en éruption.',
  'Le Piton des Neiges, qui culmine à environ 3 070 m, est le plus haut sommet de l\'île.',
  'Mafate, Salazie et Cilaos sont les trois cirques de l\'île.',
  'Mafate n\'a pas de route : on s\'y rend à pied ou en hélicoptère.',
  'Le lagon de La Réunion protège un récif corallien d\'environ 25 km sur la côte ouest.',
  'La canne à sucre couvre une grande partie des terres cultivées de l\'île depuis plus de deux siècles.',
  'La coupe de la canne a lieu de juillet à décembre environ : c\'est la campagne sucrière.',
  'À l\'usine, la bagasse, ce qui reste de la canne après le broyage, est brûlée pour produire de l\'électricité.',
  'Il reste deux sucreries à La Réunion : Bois-Rouge à Saint-André et Le Gol à Saint-Louis.',
  'En 1841, Edmond Albius, un garçon de 12 ans, a trouvé comment féconder la fleur de vanille à la main.',
  'La fleur de vanille ne s\'ouvre que quelques heures : il faut la féconder le jour même.',
  'La vanille Bourbon sèche pendant plusieurs mois avant d\'être vendue.',
  'La vanille est une orchidée qui grimpe le long d\'un tuteur.',
  'Le letchi vient de Chine ; à La Réunion, on le récolte vers la fin de l\'année, de novembre à janvier.',
  'La peau rouge et rugueuse du letchi se détache facilement ; sa chair blanche est sucrée et parfumée.',
  'Le géranium rosat est cultivé dans les Hauts pour son huile essentielle, utilisée en parfumerie.',
  'Il faut distiller beaucoup de feuilles de géranium pour obtenir un peu d\'huile essentielle.',
  'Le café Bourbon pointu est un café rare de La Réunion, au grain petit et pointu.',
  'Le café est cultivé à La Réunion depuis le XVIIIe siècle.',
  'L\'ananas Victoria est un petit ananas très sucré qui fait la fierté de l\'île.',
  'Le chouchou, ou christophine, pousse en grimpant sur des treilles, surtout dans les Hauts.',
  'On mange aussi les jeunes pousses du chouchou : on les appelle les brèdes chouchou.',
  'Les brèdes, des feuilles comestibles comme la brède mafane, se retrouvent dans beaucoup de caris.',
  'Le rougail tomate se prépare avec des tomates, de l\'oignon, du piment et du gingembre.',
  'Le cari est le plat de base de la cuisine réunionnaise ; on le mange avec du riz et des grains.',
  'Le safran péi, c\'est du curcuma : il donne leur couleur jaune à beaucoup de caris.',
  'Le piment oiseau, ou piment zoizo, est un tout petit piment très fort.',
  'Les achards sont des légumes marinés à l\'huile, au curcuma et au piment, servis avec les caris.',
  'La patate douce sert à faire le gâteau patate, un dessert très aimé.',
  'La bringelle, c\'est l\'aubergine : elle se cuisine en cari ou en rougail.',
  'Le maïs peut se manger grillé, bouilli ou transformé en farine.',
  'Le manguier donne ses fruits surtout pendant l\'été austral, de novembre à février.',
  'Le tangue, un petit animal venu de Madagascar, passe l\'hiver endormi dans son terrier.',
  'Le paille-en-queue, notre mascotte, niche dans les falaises ; sa longue queue blanche s\'admire en plein vol.',
  'Le tec-tec, ou tarier de La Réunion, est un petit oiseau qui n\'existe que dans l\'île.',
  'Le pétrel de Barau, le tuit-tuit, niche dans les montagnes de l\'île et risque de s\'égarer à cause des lumières.',
  'La saison des cyclones va de novembre à avril.',
  'Quand une alerte cyclone est lancée, on met le matériel à l\'abri et on rentre les animaux.',
  'L\'alerte cyclonique a plusieurs niveaux : pré-alerte, alerte orange, alerte rouge, puis alerte violette.',
  'Les kaz créoles ont souvent une varangue, une galerie couverte où l\'on se retrouve.',
  'Les lambrequins sont les dentelles de bois qui décorent les kaz créoles.',
  'Dans une kaz créole, la tôle du toit est souvent peinte en rouge, en vert ou en bleu.',
  'Le vacoa est un arbre dont les feuilles servent à tresser des sacs, des chapeaux et des paniers.',
  'Le tamarin des Hauts est un arbre des forêts de montagne dont le bois sert à faire des meubles.',
  'Le palmiste est un palmier dont le cœur se mange en salade.',
  'Le vétiver est une herbe cultivée à La Réunion pour son huile essentielle.',
  'Le rhum arrangé se prépare en laissant des fruits et des épices tremper dans du rhum.',
  'Le miel de letchi est un miel clair et très parfumé.',
  'Les abeilles font produire plus de fruits en transportant le pollen de fleur en fleur.',
  'Il pleut beaucoup sur l\'est de l\'île et moins sur la côte ouest, abritée du vent.',
  'L\'alizé est le vent régulier venu de l\'est, qui apporte la pluie sur la côte au vent.',
  'Le Maïdo est un belvédère à plus de 2 000 m qui domine le cirque de Mafate.',
  'Le marché forain est un lieu où l\'on vend fruits, légumes, épices et fleurs, souvent tôt le matin.',
  'Le 20 décembre, La Réunion fête la Liberté, en souvenir de l\'abolition de l\'esclavage en 1848.',
  'Le maloya, musique née chez les descendants d\'esclaves, est inscrit au patrimoine de l\'UNESCO depuis 2009.',
  'Les Pitons, cirques et remparts de l\'île sont inscrits au patrimoine mondial de l\'UNESCO depuis 2010.',
  'Le Parc national de La Réunion, créé en 2007, protège une grande partie des Hauts.',
  'Dipavali, la fête des lumières, est célébrée par la communauté tamoule : on allume des lampes.',
  'La marche sur le feu est une cérémonie tamoule, précédée d\'une longue période de jeûne et de prières.',
  'Le créole réunionnais, le kréol rényoné, est la langue de tous les jours de beaucoup de Réunionnais.',
  'Une kaz, en créole, c\'est une maison.',
  'Le zourit, c\'est le poulpe : on le cuisine en cari avec du rougail.',
  'Le bonbon piment est une petite boulette de pois du Cap frite, vendue en snack.',
  'Le samoussa est un petit chausson frit venu de l\'Inde, farci de légumes ou de poisson.',
  'Le goyavier donne de petits fruits rouges très parfumés.',
  'La banane poquet est une petite banane très sucrée, cultivée à La Réunion.',
  'Le compost, fait de feuilles et d\'épluchures, nourrit la terre : rien ne se perd.',
  'On alterne les cultures d\'une saison à l\'autre pour que la terre reste riche : c\'est la rotation.',
  'Préserver aujourd\'hui ce que nous voulons transmettre demain : c\'est la signature de Kwélafé Production.',
];

// ---------- 70 niveaux ----------
export const NB_NIVEAUX = 70;

function graine(n) { let s = (n * 2654435761) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// Niveau d'ouverture d'un objet (culture ou produit)
export function niveauObjet(id) {
  if (CULTURES[id]) return CULTURES[id].niv;
  if (PRODUITS[id]) return Math.max(PRODUITS[id].niv, RECETTES[id] ? RECETTES[id].niv : 0);
  return 1;
}
export function valeurObjet(id) { return CULTURES[id] ? CULTURES[id].prix : (PRODUITS[id] ? PRODUITS[id].prix : 5); }
export function nomObjet(id) { return CULTURES[id] ? CULTURES[id].nom : (PRODUITS[id] ? PRODUITS[id].nom : id); }
function palier(id) { const v = valeurObjet(id); return v < 8 ? 1 : v < 16 ? 2 : v < 30 ? 3 : v < 60 ? 4 : 5; }

// Les 12 premiers niveaux sont écrits à la main pour apprendre le jeu pas à pas.
const DEBUT = [
  [['mais', 3]],
  [['mais', 4], ['tomate', 2]],
  [['tomate', 4], ['oeuf', 2]],
  [['chouchou', 3], ['mais', 4]],
  [['oeuf', 4], ['lait', 2]],
  [['tomate', 6], ['chouchou', 4]],
  [['patate', 4], ['lait', 2], ['mais', 5]],
  [['bringelle', 4], ['tomate', 6]],
  [['farine', 2], ['patate', 4]],
  [['canne', 5], ['laitc', 2]],
  [['sirop', 1], ['bringelle', 5], ['oeuf', 4]],
  [['rougail', 2], ['canne', 6], ['oeufc', 2]],
];

function objetsDisponibles(n) {
  const l = [];
  for (const id of Object.keys(CULTURES)) if (CULTURES[id].niv <= n) l.push(id);
  for (const id of Object.keys(PRODUITS)) if (niveauObjet(id) <= n) l.push(id);
  return l;
}

export function commande(n) {
  if (n <= DEBUT.length) return DEBUT[n - 1].map(([id, q]) => ({ id, q }));
  const R = graine(n), dispo = objetsDisponibles(n);
  const lignes = 1 + (n >= 20 ? 1 : 0) + (n >= 40 ? 1 : 0) + (n >= 58 ? 1 : 0);
  const choisis = new Set();
  // une ligne porte toujours sur le dernier objet débloqué : on utilise ce qu'on vient d'apprendre
  const nouveaux = dispo.filter(id => niveauObjet(id) >= n - 3);
  if (nouveaux.length) choisis.add(nouveaux[Math.floor(R() * nouveaux.length)]);
  let garde = 0;
  while (choisis.size < lignes && garde++ < 80) choisis.add(dispo[Math.floor(R() * dispo.length)]);
  return [...choisis].map(id => {
    const brut = (3 + n / 6) / Math.pow(palier(id), 0.7);
    const q = Math.max(1, Math.round(brut * (0.85 + R() * 0.3)));
    return { id, q: PRODUITS[id] && valeurObjet(id) >= 90 ? Math.min(q, 2 + Math.floor(n / 25)) : q };
  });
}

export function niveau(n) {
  const i = n - 1, chap = Math.min(CHAPITRES.length - 1, Math.floor(i / 10));
  const commune = COMMUNES[(i * 7 + Math.floor(i / 24) * 5) % COMMUNES.length];
  const lignes = commande(n);
  return {
    n, chapitre: CHAPITRES[chap], numChapitre: chap + 1, commune,
    titre: 'Marché de ' + commune,
    lignes, savoir: SAVOIRS[i],
    pieces: 20 + n * 6, letchis: n % 5 === 0 ? 3 : 1,
  };
}

export function tousLesNiveaux() { const l = []; for (let n = 1; n <= NB_NIVEAUX; n++) l.push(niveau(n)); return l; }

// Objets de départ du joueur
export const DEPART = { pieces: 40, letchis: 0 };

// Tâches de saison (objectifs secondaires qui se répètent par paliers)
export const TACHES = [
  { id: 'recolte',  texte: 'Récolter {n} cultures',          base: 12 },
  { id: 'arrose',   texte: 'Arroser {n} parcelles',          base: 10 },
  { id: 'animaux',  texte: 'Nourrir {n} animaux',            base: 4  },
  { id: 'fabrique', texte: 'Fabriquer {n} produits à l\'atelier', base: 2 },
  { id: 'plante',   texte: 'Planter {n} graines',            base: 10 },
  { id: 'cyclone',  texte: 'Mettre la ferme à l\'abri du cyclone {n} fois', base: 1 },
];
