/*
 * KwFX · vol, île vivante v1.0 (7 décembre 2026) : saisons, baleines, nuages, villages, défis. Logique pure, sans dépendance.
 * Né du jeu « Paille-en-queue, l'île vue du ciel » ; les connaissances restent ici pour être réutilisées par d'autres jeux.
 * Les chiffres viennent de sources publiques (Globice, Parc national, Météo-France) ; ce qui est approximatif est marqué « ~ ».
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // ----- Saisons de l'hémisphère sud : été austral de décembre à mars (chaud, pluvieux, cyclones), hiver de juin à septembre (frais, sec, baleines)
  var SAISONS = {
    ete: { id: 'ete', nom: 'Été austral', icone: '☀️', nuages: 0.72, brume: 0.55, baleines: false, teinte: [1.0, 0.97, 0.9],
      texte: 'De décembre à mars, c\'est l\'été austral : chaud, humide, avec de gros nuages l\'après-midi sur les Hauts. C\'est aussi la saison des cyclones.' },
    automne: { id: 'automne', nom: 'Automne austral', icone: '🍂', nuages: 0.45, brume: 0.4, baleines: false, teinte: [1.0, 0.98, 0.94],
      texte: 'D\'avril à mai, l\'air se rafraîchit et devient plus sec ; les pluies s\'espacent.' },
    hiver: { id: 'hiver', nom: 'Hiver austral', icone: '🐋', nuages: 0.38, brume: 0.7, baleines: true, teinte: [0.94, 0.97, 1.0],
      texte: 'De juin à septembre, c\'est l\'hiver austral : frais, sec, ciel clair sur la côte. Les baleines à bosse arrivent pour se reproduire et mettre bas.' },
    printemps: { id: 'printemps', nom: 'Printemps austral', icone: '🌸', nuages: 0.4, brume: 0.35, baleines: false, teinte: [1.0, 0.98, 0.93],
      texte: 'D\'octobre à novembre, les jours rallongent et la chaleur revient. Les dernières baleines repartent vers l\'Antarctique.' }
  };
  function saisonDeMois(m) { // m = 1..12
    if (m === 12 || m <= 3) return SAISONS.ete;
    if (m <= 5) return SAISONS.automne;
    if (m <= 9) return SAISONS.hiver;
    return SAISONS.printemps;
  }
  // ----- Baleines à bosse : présentes de juillet à octobre (~), 12 à 16 m, souffle haut, sauts (« breaching »)
  var BALEINES = { MOIS: [7, 8, 9, 10], LONGUEUR_M: 14, NB: 4, SAUT_TOUS_LES: [22, 55], SOUFFLE_TOUS_LES: [9, 18],
    texte: 'Les baleines à bosse (Megaptera novaeangliae) quittent l\'Antarctique pour La Réunion de juillet à octobre environ. Elles mesurent 12 à 16 m, soufflent un jet d\'eau et sautent parfois hors de l\'eau. Il faut les observer à distance, avec des professionnels.' };
  function baleinesPresentes(mois, saisonForcee) { if (saisonForcee) return saisonForcee === 'hiver'; return BALEINES.MOIS.indexOf(mois) >= 0; }
  // ----- Nuages : plafond sur les Hauts (~1 800 à 2 500 m selon le jour), nappes dans les cirques le matin, brouillard au volcan
  var NUAGES = { PLAFOND_M: [1900, 2500], MATIN_CIRQUES: ['mafate', 'cilaos', 'salazie'], VOLCAN_HAUT_M: 2100,
    texte: 'Sur La Réunion, les alizés poussent l\'air humide contre les montagnes : il monte, refroidit et forme des nuages sur les Hauts, surtout l\'après-midi. Le matin, des nappes de brume remplissent les cirques.' };
  function couvertNuages(saison, phase) { // phase du jour 0 aube, 0,5 plein jour, 1 soir
    var l = clamp((phase - 0.2) * 2, 0, 1) * (1 - clamp((phase - 0.85) * 4, 0, 1));
    return clamp(saison.nuages * (0.55 + 0.6 * l), 0, 1);
  }
  function brumeMatin(saison, phase) { return clamp((0.36 - phase) / 0.36, 0, 1) * (0.6 + saison.brume * 0.6); }
  // ----- Villages et champs : tailles visibles, couleurs des cases créoles et toits (rouge, tôle, vert)
  var VILLAGES = { MAISON_M: 8, ECHELLE: 2.2, // les maisons sont agrandies un peu plus de deux fois pour rester lisibles du ciel
    COULEURS: [0xf3ead8, 0xf2d27a, 0xe9a8a0, 0xb8dcc9, 0xd7e6f3, 0xf6c28b], TOITS: [0xb5412c, 0x8e3b2a, 0x6f7a80, 0x3f6f4a],
    TAILLE: { 'saint-denis': 46, 'saint-pierre': 38, 'saint-paul': 30, 'le-tampon': 28, 'saint-andre': 26, 'saint-louis': 26, 'saint-benoit': 24, 'le-port': 22, 'saint-gilles': 24, 'saint-leu': 20, 'saint-joseph': 18, 'plaine-palmistes': 14, 'plaine-cafres': 14, 'hell-bourg': 12, 'cilaos': 14, 'gillot': 14, 'etang-sale': 12, 'sainte-rose': 12, 'saint-philippe': 10, 'cap-mechant': 4, 'maido': 4, 'mafate': 8, 'fournaise': 0, 'neiges': 0, 'salazie': 8 },
    CANNE: ['saint-andre', 'saint-benoit', 'sainte-rose', 'saint-louis', 'saint-pierre', 'saint-joseph', 'saint-paul', 'saint-leu', 'le-port', 'saint-philippe'], CANNE_ALT_M: [15, 650],
    texte: 'La canne à sucre couvre une grande partie des terres basses de l\'île, entre le bord de mer et environ 600 m. Les maisons se serrent le long de la route du littoral et des routes en lacets.' };
  var ROUTE = ['saint-gilles', 'saint-paul', 'le-port', 'saint-denis', 'gillot', 'saint-andre', 'saint-benoit', 'sainte-rose', 'saint-philippe', 'saint-joseph', 'saint-pierre', 'saint-louis', 'etang-sale', 'saint-leu', 'saint-gilles'];
  // ----- Défis doux : jamais de punition, le chrono n'est qu'un souvenir
  var TOUR = { ORDRE: ROUTE.slice(0, ROUTE.length - 1), RAYON: 1.15 };
  function tourCreer() { return { actif: false, i: 0, t: 0, fini: false, temps: 0 }; }
  function tourDemarrer(T) { T.actif = true; T.i = 0; T.t = 0; T.fini = false; }
  function tourPas(T, e, sites, dt) {
    if (!T.actif || T.fini) return null;
    T.t += dt;
    var id = TOUR.ORDRE[T.i], s = null;
    for (var k = 0; k < sites.length; k++) if (sites[k].id === id) { s = sites[k]; break; }
    if (!s) { T.i++; return null; }
    if (Math.hypot(e.x - s.x, e.z - s.z) < Math.max(TOUR.RAYON, (s.r || 1) * 0.9)) {
      T.i++;
      if (T.i >= TOUR.ORDRE.length) { T.fini = true; T.actif = false; T.temps = T.t; return 'fini'; }
      return 'point';
    }
    return null;
  }
  function tourCible(T, sites) { var id = TOUR.ORDRE[T.i]; for (var k = 0; k < sites.length; k++) if (sites[k].id === id) return sites[k]; return null; }
  function chrono(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ' min ' + (s < 10 ? '0' : '') + s + ' s'; }
  var ALBUM = { MAX: 12, LARGEUR: 240,
    texte: 'L\'album se remplit avec les photos que tu prends : chaque cliché garde le lieu le plus proche, le moment de la journée et la saison.' };
  var SAVOIR = {
    sujet: 'vol-vivant', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-vol-vivant.js',
    resume: 'Île vivante d\'un jeu de vol : saisons de l\'hémisphère sud, baleines à bosse de juillet à octobre, nuages et brume des Hauts, villages, tour guidé et album de photos. Logique pure, sans dépendance ; tracé et positions approximatifs.',
    regles: [
      'Saisons : l\'île suit les saisons de l\'hémisphère sud (été austral de décembre à mars, hiver de juin à septembre) ; la saison choisit la quantité de nuages, la brume du matin et la présence des baleines.',
      'Baleines à bosse : de juillet à octobre, 4 baleines de 14 m nagent au large de la côte ouest, soufflent et sautent tous les 20 à 60 secondes ; elles sont dessinées à leur taille réelle.',
      'Nuages : un plafond de nuages sur les Hauts entre 1 900 et 2 500 m, qui s\'épaissit l\'après-midi, des nappes de brume dans les cirques le matin, et du brouillard sur le volcan.',
      'Villages : de petites cases groupées autour de chaque ville, agrandies un peu plus de deux fois pour rester visibles du ciel ; la canne à sucre ondule dans les terres basses (15 à 650 m) ; une route suit le tour de l\'île.',
      'Mer : le récif de l\'Ermitage et de Saint-Gilles casse les vagues au large d\'un lagon turquoise ; le soleil laisse des reflets scintillants, et de petits bancs de poissons sombres se voient sous la surface dans les lagons.',
      'Défis : le tour de l\'île se fait sans pression (le temps est un souvenir, jamais une punition) ; l\'album garde 12 photos ; les saisons changent le décor.'
    ],
    pieges: [
      'Le tracé de la route, les positions des maisons et des champs sont des approximations (villes placées d\'après les coordonnées, maisons tirées au hasard) ; ce n\'est pas un cadastre.',
      'Les baleines sont placées au hasard au large de la côte ouest ; leur présence suit seulement la saison.',
      'Pas de test sur un vrai iPhone ou iPad : le coût des nuages, des champs et des maisons reste à valider.'
    ]
  };
  var API = { version: '1.0', SAISONS: SAISONS, saison: saisonDeMois, BALEINES: BALEINES, baleinesPresentes: baleinesPresentes, NUAGES: NUAGES, couvertNuages: couvertNuages, brumeMatin: brumeMatin,
    VILLAGES: VILLAGES, ROUTE: ROUTE, TOUR: TOUR, tour: { creer: tourCreer, demarrer: tourDemarrer, pas: tourPas, cible: tourCible }, chrono: chrono, ALBUM: ALBUM, savoir: SAVOIR };
  global.KwFX_VOL_VIVANT = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
