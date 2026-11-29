// =====================================================================
// Zardin Péi · Kwélafé Production · les données vérifiées du jeu
// Cultures, terroirs, fiches du carnet. Chaque fait affiché vient d'une
// source listée dans le document de conception (CIRAD, DAAF, Chambre
// d'agriculture, Météo-France, préfecture).
// Les durées sont comprimées pour le jeu (1 semaine de jeu = 1 partie),
// en gardant l'ordre des étapes et les proportions entre cultures.
// =====================================================================

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const SEMAINES_PAR_MOIS = 4;
/** Saison des pluies de novembre à avril, saison sèche et fraîche de mai à octobre. */
export const saisonDe = mois => (mois >= 10 || mois <= 3) ? 'pluies' : 'seche';

// ------------------------------------------------------------- terroirs
// pluie : multiplicateur de pluie ; evap : séchage du sol ; chaleur 0..1 ;
// frais : chance d'une nuit fraîche en saison sèche ; brume : brouillard d'après-midi.
export const TERROIRS = {
  kaz: { id: 'kaz', nom: 'Le zardin de la kaz', lieu: 'Mi-pente', pluie: 1, evap: 1, drain: 0.3, chaleur: 0.55, frais: 0.45, brume: 0.1, mouches: 0.8,
    couleurs: { ciel: '#bfe0f0', loin: '#7fa6a0', pres: '#5f8a4e', sol: '#8a5a36' }, deblocage: 0,
    texte: 'Le jardin derrière la kaz, avec sa varangue, son bertel et son van posés contre le mur.' },
  ouest: { id: 'ouest', nom: 'Côte sous le vent', lieu: 'Saint-Paul', pluie: 0.35, evap: 1.55, drain: 0.3, chaleur: 0.95, frais: 0.25, brume: 0, mouches: 1.1,
    couleurs: { ciel: '#cfe8f4', loin: '#c2a46a', pres: '#a8a04e', sol: '#a8703e', mer: '#2a8fb4' }, deblocage: 4,
    texte: 'Sec et ensoleillé : à Saint-Gilles il tombe environ 0,5 m de pluie par an. Sans arrosage, rien ne tient.' },
  est: { id: 'est', nom: 'Côte au vent', lieu: 'Sainte-Rose', pluie: 1.9, evap: 0.75, drain: 0.5, chaleur: 0.7, frais: 0.5, brume: 0.25, mouches: 0.9,
    couleurs: { ciel: '#b4cdd8', loin: '#4f7d5e', pres: '#3f7a3a', sol: '#6a4028' }, deblocage: 12,
    texte: 'Les alizés arrivent de face et déversent leur pluie : jusqu\'à 10,5 m par an dans les Hauts de Sainte-Rose.' },
  salazie: { id: 'salazie', nom: 'Cirque de Salazie', lieu: 'Hell-Bourg', pluie: 1.4, evap: 0.6, drain: 0.3, chaleur: 0.35, frais: 0.6, brume: 0.55, mouches: 0.7,
    couleurs: { ciel: '#c4d4dc', loin: '#3f6a4a', pres: '#4d8a44', sol: '#5e3e26' }, deblocage: 22,
    texte: 'Humide, frais et brumeux l\'après-midi. Le chouchou y pousse jusqu\'à l\'état sauvage.' },
  cilaos: { id: 'cilaos', nom: 'Cirque de Cilaos', lieu: 'Îlet à Cordes', pluie: 0.8, evap: 0.95, drain: 0.45, chaleur: 0.3, frais: 0.75, brume: 0.2, mouches: 0.5,
    couleurs: { ciel: '#cfe0ea', loin: '#8a7a5a', pres: '#7a8a4a', sol: '#7a5a3a' }, deblocage: 32,
    texte: 'Sec en hiver et frais. La lentille de Cilaos s\'y cultive d\'avril à septembre.' },
  sud: { id: 'sud', nom: 'Hauts du Sud', lieu: 'Plaine des Grègues', pluie: 1, evap: 1, drain: 0.35, chaleur: 0.5, frais: 0.55, brume: 0.2, mouches: 0.7,
    couleurs: { ciel: '#c8e2ee', loin: '#6a8a5a', pres: '#6f9a46', sol: '#6e4428' }, deblocage: 42,
    texte: 'Terre fertile et ensoleillée : la Plaine des Grègues est la « capitale du safran péi ».' },
};
export const ORDRE_TERROIRS = ['kaz', 'ouest', 'est', 'salazie', 'cilaos', 'sud'];

// ------------------------------------------------------------- cultures
// type : unique (une récolte), continue (récoltes en série), arbre (cycle de l'année),
//        liane (fleurs à polliniser, gousses ou fruits), bananier.
// eau : [min, max] de la jauge d'humidité du sol où la plante pousse bien.
// semaines : durée de croissance dans le jeu. fenetre : semaines de récolte au bon stade.
// signe : ce que le joueur doit lire pour cueillir au bon moment.
export const CULTURES = {
  songe: {
    id: 'songe', nom: 'Songe', latin: 'Colocasia esculenta', forme: 'songe', type: 'unique',
    materiel: 'rejet', materielTexte: 'un rejet (petite pousse prise au pied d\'un songe)',
    ideal: ['kaz', 'est', 'salazie'], ok: ['sud'], eau: [0.55, 0.95], semaines: 9, fenetre: 4, sensibleExces: false,
    moisIdeaux: [10, 11, 0], signe: 'Les vieilles feuilles fanent : le tubercule est prêt.',
    couleurs: { feuille: '#4f8a3a', fruit: '#8a6a8a', fleur: '#e8d890' }, mouche: false, rendement: 1, materielRetour: 2,
    geste: null, fait: 'On plante le songe au début de la saison des pluies. Il se récolte 6 à 7 mois plus tard, quand les vieilles feuilles fanent. On mange aussi ses jeunes feuilles.',
  },
  piment: {
    id: 'piment', nom: 'Piment', latin: 'Capsicum chinense', forme: 'piment', type: 'continue',
    materiel: 'graine', materielTexte: 'une graine semée en motte, à repiquer ensuite',
    ideal: ['kaz', 'ouest'], ok: ['sud', 'est'], eau: [0.3, 0.8], semaines: 5, fenetre: 2, motte: 2, sensibleExces: false,
    moisIdeaux: null, signe: 'Le piment se cueille vert ou rouge ; rouge, il est à point.',
    couleurs: { feuille: '#3f7a32', fruit: '#e0301e', vert: '#5aa83a', fleur: '#f4f0e0' }, mouche: true, rendement: 3, materielRetour: 3,
    geste: 'repiquer', fait: 'Le piment se sème en mottes, puis se repique au champ. Il aime la chaleur : il pousse le mieux entre 24 et 30 °C.',
  },
  chouchou: {
    id: 'chouchou', nom: 'Chouchou', latin: 'Sechium edule', forme: 'chouchou', type: 'continue',
    materiel: 'fruit', materielTexte: 'un chouchou entier qui a germé',
    ideal: ['salazie', 'kaz'], ok: ['est', 'sud'], eau: [0.45, 0.92], semaines: 6, fenetre: 2, sensibleExces: false, tuteur: true,
    moisIdeaux: null, signe: 'Le fruit se cueille environ 30 jours après l\'ouverture de la fleur femelle.',
    couleurs: { feuille: '#5a9a3e', fruit: '#b8d66a', fleur: '#f0e8a0' }, mouche: true, rendement: 2, materielRetour: 1, chaleurMax: 0.8,
    geste: 'pincer', fait: 'Le chouchou est arrivé à La Réunion en 1834. Il pousse à l\'état sauvage dans le cirque de Salazie. Ses jeunes pousses donnent les brèdes chouchou : une plante, deux légumes.',
  },
  ananas: {
    id: 'ananas', nom: 'Ananas Victoria', latin: 'Ananas comosus', forme: 'ananas', type: 'unique',
    materiel: 'rejet', materielTexte: 'un rejet, une couronne ou une bulbille',
    ideal: ['ouest'], ok: ['kaz', 'sud'], eau: [0.2, 0.6], semaines: 18, fenetre: 3, sensibleExces: true,
    tif: { possible: 7, conseille: 10, fruit: 8 }, moisIdeaux: null, signe: 'L\'écorce passe du vert au jaune doré depuis la base.',
    couleurs: { feuille: '#5a8a4a', fruit: '#e8b030', vert: '#6a9a3a', fleur: '#c868a8' }, mouche: false, rendement: 1, materielRetour: 2,
    geste: 'tif', fait: 'Le cycle de l\'ananas Victoria dure 14 à 20 mois. On déclenche souvent sa floraison par un traitement à l\'éthylène : trop tôt, le fruit reste petit. Label Rouge depuis 2006.',
  },
  banane: {
    id: 'banane', nom: 'Bananier', latin: 'Musa', forme: 'bananier', type: 'bananier',
    materiel: 'rejet', materielTexte: 'un rejet pris au pied d\'un bananier',
    ideal: ['est', 'kaz'], ok: ['sud', 'salazie'], eau: [0.5, 0.95], semaines: 12, fenetre: 2, murir: 4, sensibleExces: false,
    moisIdeaux: null, signe: 'Le régime se coupe vert et bien rempli ; il mûrit ensuite à la kaz.',
    couleurs: { feuille: '#5aa04a', fruit: '#9ac040', mur: '#f0d040', fleur: '#8a2a4a' }, mouche: true, rendement: 2, materielRetour: 1, fragileVent: true,
    geste: 'oeilleton', fait: 'Un bananier donne son régime environ un an après la plantation. On garde un seul rejet, le « successeur », bien placé : c\'est l\'œilletonnage.',
  },
  letchi: {
    id: 'letchi', nom: 'Letchi', latin: 'Litchi chinensis', forme: 'arbre', type: 'arbre',
    materiel: 'arbre', materielTexte: 'un jeune arbre déjà enraciné',
    ideal: ['est'], ok: ['kaz', 'sud'], eau: [0.35, 0.85], semaines: 10, fenetre: 4, sensibleExces: false,
    induction: { mois: [5, 6, 7], besoin: 7, type: 'frais', fleur: 8, recolte: [10, 11] },
    moisIdeaux: null, signe: 'Grappes rouge vif, de mi-novembre à fin décembre.',
    couleurs: { feuille: '#2f6a32', fruit: '#d8283a', vert: '#9ac050', fleur: '#f0e0a0', tronc: '#6a4a2a' }, mouche: false, rendement: 4, materielRetour: 0, fragileVent: true,
    geste: null, fait: 'Introduit à La Réunion en 1764. C\'est la baisse de la température et de l\'humidité de l\'hiver qui déclenche sa floraison. Environ 500 ha et 8 000 tonnes sur l\'île.',
  },
  mangue: {
    id: 'mangue', nom: 'Mangue José', latin: 'Mangifera indica', forme: 'arbre', type: 'arbre',
    materiel: 'arbre', materielTexte: 'un jeune manguier greffé',
    ideal: ['ouest'], ok: ['kaz', 'sud'], eau: [0.15, 0.6], semaines: 10, fenetre: 3, sensibleExces: true,
    induction: { mois: [5, 6, 7, 8], besoin: 9, type: 'sec', fleur: 9, recolte: [11, 0, 1] },
    moisIdeaux: null, signe: 'La mangue passe par 7 stades de maturité : on la cueille ferme et bien colorée.',
    couleurs: { feuille: '#2f5e30', fruit: '#f0a020', vert: '#7aa840', fleur: '#e8d0a0', tronc: '#5a4028' }, mouche: true, rendement: 4, materielRetour: 0, fragileVent: true,
    geste: null, fait: 'La José est une variété réunionnaise, culture de l\'Ouest. Sa floraison est menacée par la cécidomyie des fleurs ; un sol couvert abrite les insectes alliés.',
  },
  vanille: {
    id: 'vanille', nom: 'Vanille', latin: 'Vanilla planifolia', forme: 'vanille', type: 'liane',
    materiel: 'bouture', materielTexte: 'une bouture de liane, posée au pied d\'un tuteur',
    ideal: ['est'], ok: ['kaz'], eau: [0.45, 0.85], semaines: 14, sensibleExces: true, tuteur: true,
    fleurs: { mois: [8, 9, 10, 11], stress: 3, parSemaine: [2, 5], geste: 'lever', maturation: 12, fenetre: 3 },
    moisIdeaux: null, signe: 'La gousse se cueille quand sa pointe jaunit.',
    couleurs: { feuille: '#4a8a3a', fruit: '#4a7a2a', mur: '#c8b040', fleur: '#e8e8a0' }, mouche: false, rendement: 1, materielRetour: 1,
    geste: 'ombrage', fait: 'La vanille est arrivée en 1819. Sa fleur s\'ouvre le matin, se referme l\'après-midi et tombe le soir. En 1841, Edmond Albius invente le geste de la pollinisation à la main. La gousse mûrit 8 à 9 mois.',
  },
  safran: {
    id: 'safran', nom: 'Safran péi', latin: 'Curcuma longa', forme: 'safran', type: 'unique',
    materiel: 'rhizome', materielTexte: 'un morceau de rhizome avec un bourgeon',
    ideal: ['sud'], ok: ['kaz', 'ouest'], eau: [0.35, 0.75], semaines: 12, fenetre: 4, sensibleExces: true,
    moisIdeaux: [8, 9, 10], signe: 'La tige jaunit et sèche : les rhizomes sont prêts.',
    couleurs: { feuille: '#5a9a3a', fruit: '#f0a010', fleur: '#f0d0e0' }, mouche: false, rendement: 2, materielRetour: 2,
    geste: null, fait: 'À La Réunion, le curcuma s\'appelle safran péi. On arrache les rhizomes quand la tige sèche, 7 à 8 mois après la plantation. Fête « Safran en fête » chaque novembre à la Plaine des Grègues.',
  },
  lentille: {
    id: 'lentille', nom: 'Lentille de Cilaos', latin: 'Lens culinaris', forme: 'lentille', type: 'unique',
    materiel: 'graine', materielTexte: 'des graines semées en ligne, peu profond',
    ideal: ['cilaos'], ok: ['sud', 'kaz'], eau: [0.12, 0.5], semaines: 9, fenetre: 3, sensibleExces: true,
    moisIdeaux: [3, 4, 5, 6, 7, 8], signe: 'Les gousses sèchent et deviennent blondes.',
    couleurs: { feuille: '#7aa04a', fruit: '#c8a060', fleur: '#e0e0f8' }, mouche: false, rendement: 2, materielRetour: 2,
    geste: null, fait: 'La lentille de Cilaos se cultive pendant l\'hiver austral, d\'avril à septembre. Environ 130 producteurs en récoltent 50 tonnes par an. Elle craint les sols gorgés d\'eau.',
  },
  pitaya: {
    id: 'pitaya', nom: 'Pitaya', latin: 'Hylocereus', forme: 'pitaya', type: 'liane',
    materiel: 'bouture', materielTexte: 'une bouture de tige, plantée au pied d\'un tuteur',
    ideal: ['ouest'], ok: ['kaz', 'sud'], eau: [0.15, 0.55], semaines: 10, sensibleExces: true, tuteur: true,
    fleurs: { mois: [11, 0, 1, 2, 3, 4], stress: 0, parSemaine: [1, 3], geste: 'pinceau', maturation: 4, fenetre: 2 },
    moisIdeaux: null, signe: 'Le fruit vire au rose vif : on le coupe au sécateur.',
    couleurs: { feuille: '#5a9a5a', fruit: '#e8306a', mur: '#e8306a', fleur: '#f8f4e0' }, mouche: false, rendement: 1, materielRetour: 1, fourmis: true,
    geste: 'glu', fait: 'La pitaya grimpe sur un tuteur. On pollinise ses fleurs à la main ; il faut 30 jours de la fleur au fruit. Les fourmis sont son principal ravageur.',
  },
};
// Ordre d'apparition dans le sachet de plantation.
export const ORDRE_CULTURES = ['songe', 'piment', 'chouchou', 'ananas', 'mangue', 'banane', 'letchi', 'vanille', 'pitaya', 'lentille', 'safran'];
/** Matériel offert au déblocage d'un terroir (mode Mi rode problèm). */
export const CADEAUX = {
  kaz: { songe: 2, piment: 3, chouchou: 1 },
  ouest: { ananas: 2, mangue: 1, pitaya: 1 },
  est: { banane: 2, letchi: 1, vanille: 1 },
  salazie: { chouchou: 2 },
  cilaos: { lentille: 3 },
  sud: { safran: 3 },
};

// ------------------------------------------------------------- transformations
export const ATELIERS = {
  vanille: { nom: 'Préparer la vanille', produit: 'vanille noire', etapes: [
    { type: 'tenir', nom: 'Échauder', texte: 'Plonge les gousses dans l\'eau chaude : garde le thermomètre entre 65 et 75 °C pendant 3 secondes.', cible: [0.62, 0.76], duree: 3 },
    { type: 'taper', nom: 'Étuver', texte: 'Enroule les gousses chaudes dans la couverture de laine.', n: 6 },
    { type: 'soleil', nom: 'Sécher', texte: 'Les gousses sèchent au soleil : il faut 4 jours de beau temps.', jours: 4 },
    { type: 'attendre', nom: 'Affiner', texte: 'Les gousses s\'affinent en malle plusieurs mois. Patience…', semaines: 3 },
  ], fait: 'Il faut 4,2 à 5 kg de vanille verte pour obtenir 1 kg de vanille noire. Parfois, des cristaux de vanilline apparaissent : c\'est le givre.' },
  safran: { nom: 'Faire la poudre de safran', produit: 'safran en poudre', etapes: [
    { type: 'frotter', nom: 'Laver', texte: 'Frotte les rhizomes pour enlever la terre.', n: 14 },
    { type: 'soleil', nom: 'Sécher', texte: 'Les morceaux sèchent au soleil : 3 jours de beau temps.', jours: 3 },
    { type: 'taper', nom: 'Piler', texte: 'Pile les morceaux secs au mortier.', n: 10 },
  ], fait: 'La curcumine donne au safran péi sa couleur jaune orangé.' },
  lentille: { nom: 'Battre et vanner les lentilles', produit: 'lentilles propres', etapes: [
    { type: 'taper', nom: 'Battre', texte: 'Bats les plants secs pour faire tomber les graines.', n: 8 },
    { type: 'vanner', nom: 'Vanner', texte: 'Fais sauter les graines dans le van : le vent emporte les déchets.', n: 6 },
  ], fait: 'Le van, grand plateau tressé, sert à séparer les graines de leurs enveloppes.' },
};

// ------------------------------------------------------------- carnet de terrain
// Fiches débloquées en jouant. src : la source courte affichée sous la fiche.
export const FICHES = [
  ...ORDRE_CULTURES.map(id => ({ id: 'c:' + id, titre: CULTURES[id].nom, groupe: 'Cultures', texte: CULTURES[id].fait, culture: id })),
  { id: 'c:breds', titre: 'Brèdes chouchou', groupe: 'Cultures', texte: 'On pince les jeunes pousses tendres du chouchou. Trop pincer affaiblit le pied.' },
  { id: 'c:goyavier', titre: 'Goyavier', groupe: 'Cultures', texte: 'Le goyavier pousse à l\'état sauvage, de la côte au vent jusqu\'à 1 300 m. On le cueille d\'avril à juin. Très aimé pour ses fruits, il est pourtant une « peste végétale » qui gêne la forêt indigène : on ne le plante pas.' },
  { id: 'r:mouches', titre: 'Les mouches des fruits', groupe: 'Ravageurs et alliés', texte: 'Elles pondent sous la peau des fruits ; les larves les font pourrir. La Réunion compte dix espèces depuis l\'arrivée de la mouche orientale en 2017.' },
  { id: 'r:augmentorium', titre: 'L\'augmentorium', groupe: 'Ravageurs et alliés', texte: 'Une tente fermée dont une partie du toit est un filet. On y jette les fruits piqués : les mouches qui en sortent restent prisonnières, les micro-guêpes, plus petites, s\'échappent.' },
  { id: 'r:guepes', titre: 'Les micro-guêpes', groupe: 'Ravageurs et alliés', texte: 'Ces minuscules guêpes se développent dans les larves de mouches. Libérées par l\'augmentorium, elles protègent les vergers voisins.' },
  { id: 'r:pieges', titre: 'Les pièges', groupe: 'Ravageurs et alliés', texte: 'Dans les vergers de manguiers, on pose les pièges environ un mois avant la récolte.' },
  { id: 'r:cecidomyie', titre: 'La cécidomyie des fleurs', groupe: 'Ravageurs et alliés', texte: 'Ce petit moucheron abîme la floraison du manguier. Un sol couvert sous les arbres abrite les insectes qui le mangent.' },
  { id: 'r:fourmis', titre: 'Les fourmis de la pitaya', groupe: 'Ravageurs et alliés', texte: 'Elles mordent les organes de la plante. Un anneau de glu au pied du tuteur les empêche de monter.' },
  { id: 'm:saisons', titre: 'Les deux saisons', groupe: 'Le ciel', texte: 'Saison des pluies chaude de novembre à avril, saison sèche et fraîche de mai à octobre. Juillet est souvent le mois le plus froid.' },
  { id: 'm:avalasse', titre: 'L\'avalasse', groupe: 'Le ciel', texte: 'Une averse courte et violente, surtout en saison des pluies et sur la côte au vent.' },
  { id: 'm:alizes', titre: 'Les alizés', groupe: 'Le ciel', texte: 'Ces vents d\'est soufflent toute l\'année. Ils arrosent la côte au vent et laissent l\'ouest au sec.' },
  { id: 'm:frais', titre: 'Les nuits fraîches', groupe: 'Le ciel', texte: 'En hiver austral, les nuits fraîches et sèches préparent la floraison du letchi.' },
  { id: 'm:brume', titre: 'La brume des Hauts', groupe: 'Le ciel', texte: 'L\'après-midi, les nuages montent des ravines et noient les cirques dans la brume.' },
  { id: 'm:secheresse', titre: 'La sécheresse', groupe: 'Le ciel', texte: 'En 2024, la saison sèche a duré près de 7 mois. Le paillage garde l\'humidité du sol.' },
  { id: 'm:cyclone', titre: 'Les alertes cycloniques', groupe: 'Le ciel', texte: 'Pré-alerte, alerte orange (danger dans les 24 heures), alerte rouge (confinement), alerte violette (vents les plus forts), puis phase de sauvegarde. C\'est le cas de Garance en février 2025.' },
  { id: 'h:albius', titre: 'Edmond Albius', groupe: 'Histoire', texte: 'En 1841, ce jeune esclave de 12 ans invente à Bourbon le geste qui permet de polliniser la vanille à la main.' },
  { id: 'h:igp', titre: 'Vanille de l\'île de La Réunion', groupe: 'Histoire', texte: 'Une indication géographique protège la vanille de l\'Est de l\'île : Bras-Panon, Saint-André, Saint-Benoît, Sainte-Rose, Saint-Philippe…' },
  { id: 'h:safranfete', titre: 'Safran en fête', groupe: 'Histoire', texte: 'Chaque novembre, la Plaine des Grègues fête le safran péi : marché, concours et musique.' },
];

// ------------------------------------------------------------- voisins et commandes
export const VOISINS = [
  { nom: 'Tantine Josie', demande: 'piment', n: 4, texte: 'pour son rougail' },
  { nom: 'Gramoun Lucien', demande: 'breds', n: 3, texte: 'pour un bouillon de brèdes' },
  { nom: 'La boutique du coin', demande: 'chouchou', n: 3, texte: 'pour son étal du samedi' },
  { nom: 'Madame Payet', demande: 'songe', n: 2, texte: 'pour un cari songe' },
  { nom: 'Le marchand forain', demande: 'ananas', n: 1, texte: 'pour le marché de Saint-Paul' },
  { nom: 'Ti Lucas', demande: 'banane', n: 1, texte: 'pour le goûter de l\'école' },
  { nom: 'Le pâtissier', demande: 'vanille noire', n: 1, texte: 'pour ses gâteaux' },
  { nom: 'Mémé Rivière', demande: 'safran en poudre', n: 1, texte: 'pour son cari' },
  { nom: 'La cantine', demande: 'lentilles propres', n: 1, texte: 'pour le repas du jeudi' },
];
