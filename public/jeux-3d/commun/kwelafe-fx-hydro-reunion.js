/* KwFX_HYDRO : l'hydrographie réelle de La Réunion (embouchures, chutes, bassins) et les outils pour caler un réseau calculé dessus.
   v1.0 - 2026-12-07. Les coordonnées viennent de sources publiées (voir `src`) ; `~` dans une note = valeur à confirmer.
   Le réseau de RELIEF.reseau est plausible mais pas la carte réelle : ce module dit où sont les vrais points, mesure l'écart et ancre les lieux nommés sur le tracé le plus proche. */
(function (global) {
  'use strict';
  var WIKI = 'https://en.wikipedia.org/wiki/';
  // embouchures (point où la rivière atteint l'océan)
  var RIVIERES = [
    { id: 'galets', nom: 'Rivière des Galets', lat: -20.95417, lon: 55.27806, longueurKm: 36.2, src: WIKI + 'Rivi%C3%A8re_des_Galets_(R%C3%A9union)' },
    { id: 'mat', nom: 'Rivière du Mât', lat: -20.98056, lon: 55.70000, longueurKm: 34.8, src: WIKI + 'Rivi%C3%A8re_du_M%C3%A2t' },
    { id: 'remparts', nom: 'Rivière des Remparts', lat: -21.38556, lon: 55.61861, longueurKm: 27.1, src: WIKI + 'Rivi%C3%A8re_des_Remparts' },
    { id: 'marsouins', nom: 'Rivière des Marsouins', lat: -21.03083, lon: 55.71583, longueurKm: 32.3, src: WIKI + 'Rivi%C3%A8re_des_Marsouins' },
    { id: 'pluies', nom: 'Rivière des Pluies', lat: -20.88278, lon: 55.50222, longueurKm: 18.5, src: WIKI + 'Rivi%C3%A8re_des_Pluies' },
    { id: 'saint-denis', nom: 'Rivière Saint-Denis', lat: -20.87528, lon: 55.44361, longueurKm: 15.5, src: WIKI + 'Rivi%C3%A8re_Saint-Denis' },
    { id: 'est', nom: 'Rivière de l\'Est', lat: -21.10611, lon: 55.77028, longueurKm: 21.2, src: WIKI + 'Rivi%C3%A8re_de_l%27Est' },
    { id: 'roches', nom: 'Rivière des Roches', lat: -21.00528, lon: 55.70083, longueurKm: 17.9, src: WIKI + 'Rivi%C3%A8re_des_Roches_(R%C3%A9union)' },
    // Langevin : embouchure non trouvée ; point du cours en bas de vallée (repère de crue de la DEAL, code hydro 40010100)
    { id: 'langevin-cours', nom: 'Rivière Langevin (bas de vallée, repère de crue)', lat: -21.379452, lon: 55.6463235, type: 'cours', src: 'https://www.reperesdecrues.developpement-durable.gouv.fr/export/1178045/site' }
  ];
  // chutes nommées (haut en m : null = non établi, le jeu garde la marche du relief)
  var CHUTES = [
    { id: 'grand-galet', nom: 'Cascade Langevin (Grand Galet)', lat: -21.31083, lon: 55.6416, haut: 45, large: 28, riviere: 'langevin', src: 'https://www.wikipedia.com/wiki/Grand_Galet_Falls',
      texte: 'La cascade Langevin, ou Grand Galet, est formée de plusieurs filets sur une même paroi, à Saint-Joseph. Elle tombe d\'environ 45 m dans un grand bassin d\'eau claire.' },
    { id: 'niagara', nom: 'Cascade Niagara', lat: -20.91949, lon: 55.60395, haut: null, large: 22, riviere: 'sainte-suzanne', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'La cascade Niagara se trouve à Sainte-Suzanne, sur la côte au vent où il pleut le plus.' },
    { id: 'takamaka', nom: 'Cascade de Takamaka', lat: -21.09094, lon: 55.62027, haut: null, large: 24, riviere: 'marsouins', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'Takamaka, sur la rivière des Marsouins, alimente une usine hydroélectrique : l\'eau de l\'est arrosé fait tourner des turbines.' },
    { id: 'anse-cascades', nom: 'Anse des Cascades', lat: -21.18337, lon: 55.82690, haut: null, large: 14, riviere: 'cote-est', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'À l\'Anse des Cascades, de petits ruisseaux se jettent directement dans l\'océan, au bord des coulées de lave.' },
    // Trou Noir : UTM 40S 359169 ; 7640499 (Sitytrail), converti en WGS84 ; hauteur non établie
    { id: 'trou-noir', nom: 'Cascade du Trou Noir', lat: -21.33202, lon: 55.642, haut: null, large: 12, riviere: 'langevin', src: 'https://sitytrail.com/fr/trails/1114697-saintxjoseph--cascade-trou-noir',
      texte: 'La cascade du Trou Noir est en amont de Grand Galet, sur la rivière Langevin : l\'eau y est d\'un bleu azur et on peut s\'y baigner.' },
    // Biberon : Around Us (-21.11802, 55.62422, hauteur 250 m) ; Decathlon Outdoor parle de « plus de 200 m » : les deux concordent
    { id: 'biberon', nom: 'Cascade Biberon', lat: -21.11802, lon: 55.62422, haut: 250, large: 20, riviere: 'ravine-seche', src: 'https://aroundus.com/p/5352020-cascade-biberon',
      texte: 'La cascade Biberon, à la Plaine-des-Palmistes, tombe d\'environ 250 m dans un bassin encaissé. Un belvédère permet de l\'admirer en sécurité : le pied est interdit à cause des chutes de pierres.' },
    // Grand Bassin : topographic-map.com (-21.18422, 55.52983) ; hauteur non établie
    { id: 'grand-bassin', nom: 'Cascade de Grand Bassin', lat: -21.18422, lon: 55.52983, haut: null, large: 16, riviere: 'bras-de-sainte-suzanne', src: 'https://fr-fr.topographic-map.com/map-h234tp/Cascade-Grand-Bassin/',
      texte: 'À Grand Bassin, village sans route du Tampon, une cascade se jette dans le bras de rivière qui a donné son nom à l\'îlet.' }
  ];
  // bassins (vasques au pied des chutes)
  var BASSINS = [
    { id: 'aigrettes', nom: 'Bassin des Aigrettes', lat: -21.04519, lon: 55.24703, rayonM: 25, riviere: 'ravine-saint-gilles', src: 'https://www.openstreetmap.org' },
    { id: 'malheur', nom: 'Bassin Malheur', lat: -21.04449, lon: 55.24873, rayonM: 25, riviere: 'ravine-saint-gilles', src: 'https://www.openstreetmap.org' },
    { id: 'la-paix', nom: 'Bassin La Paix', lat: -21.02268, lon: 55.66931, rayonM: 30, riviere: 'marsouins', src: 'https://www.openstreetmap.org' },
    { id: 'la-mer', nom: 'Bassin La Mer', lat: -21.03351, lon: 55.66397, rayonM: 30, riviere: 'marsouins', src: 'https://www.openstreetmap.org' },
    { id: 'boeuf', nom: 'Bassin Bœuf', lat: -20.9492, lon: 55.5836, rayonM: 30, riviere: 'sainte-suzanne', src: 'https://aroundus.com/p/5352212-bassin-boeuf' },
    { id: 'grand-etang', nom: 'Grand Étang', lat: -21.09611, lon: 55.64028, rayonM: 100, riviere: 'bras-d-annette', src: WIKI + 'Grand_%C3%89tang_(R%C3%A9union)' }
  ];

  function dist2(a, b) { var dx = a[0] - b[0], dz = a[1] - b[1]; return Math.sqrt(dx * dx + dz * dz); }
  // point du tracé le plus proche de (x,z) ; pts = [[x,z,...],...] ; renvoie { i, d } (d dans l'unité des points)
  function plusProche(pts, x, z) {
    var best = Infinity, bi = -1;
    for (var i = 0; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - x, pts[i][1] - z); if (d < best) { best = d; bi = i; } }
    return { i: bi, d: bi < 0 ? Infinity : best };
  }
  // écart de chaque lieu réel au tracé calculé : conv(lat,lon) -> [x,z] en km ; pts = tous les points de tous les tracés
  function ecarts(lieux, pts, conv) {
    return lieux.map(function (l) { var q = conv(l.lat, l.lon), p = plusProche(pts, q[0], q[1]); return { id: l.id, nom: l.nom, distKm: p.d, i: p.i }; });
  }
  // bilan : quels lieux sont plus loin que tolKm d'un tracé
  function bilan(liste, tolKm) {
    var hors = liste.filter(function (e) { return !(e.distKm <= tolKm); });
    var max = liste.reduce(function (m, e) { return Math.max(m, e.distKm); }, 0);
    return { total: liste.length, conformes: liste.length - hors.length, hors: hors, maxKm: max, tolKm: tolKm };
  }
  // ancrage : si un tracé passe à moins de rayonKm du lieu réel, on le pose sur ce tracé ; sinon on garde la position réelle
  function ancrer(lieu, pts, conv, rayonKm) {
    var q = conv(lieu.lat, lieu.lon), p = plusProche(pts, q[0], q[1]);
    if (p.i >= 0 && p.d <= rayonKm) return { x: pts[p.i][0], z: pts[p.i][1], i: p.i, ancre: true, distKm: p.d };
    return { x: q[0], z: q[1], i: -1, ancre: false, distKm: p.d };
  }

  var SAVOIR = {
    sujet: 'hydrographie-reelle', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-hydro-reunion.js',
    resume: 'Les rivières, chutes et bassins nommés de La Réunion ont une position réelle. Le réseau calculé par le relief est plausible mais pas la carte : on mesure l\'écart à la réalité et on ancre les lieux nommés sur le tracé le plus proche.',
    regles: [
      'Un lieu nommé (chute, bassin, embouchure) est posé à ses coordonnées publiées, jamais « à peu près ».',
      'Mesurer d\'abord : ecarts() puis bilan() ; ne jamais dire « conforme » sans chiffre.',
      'Si un tracé calculé passe à moins de rayonKm, ancrer() pose le lieu dessus ; sinon on garde la position réelle et on le dit.',
      'Quand deux sources donnent deux valeurs (hauteur du Voile de la Mariée : filets de 1 000 m d\'altitude, chute visible d\'environ 20 m), garder les deux dans le texte et ne pas inventer.',
      'Retirer les chutes calculées qui doublent une chute nommée proche.'
    ],
    sources: [{ titre: 'Rivières et chutes de La Réunion (Wikipedia, fiches Sandre)', url: 'https://en.wikipedia.org/wiki/Rivi%C3%A8re_des_Remparts' }, { titre: 'Piscines et cascades de La Réunion (Île de La Réunion Tourisme)', url: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/' }]
  };
  var API = { version: '1.0', RIVIERES: RIVIERES, CHUTES: CHUTES, BASSINS: BASSINS, plusProche: plusProche, ecarts: ecarts, bilan: bilan, ancrer: ancrer, dist2: dist2 };
  global.KwFX_HYDRO = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
