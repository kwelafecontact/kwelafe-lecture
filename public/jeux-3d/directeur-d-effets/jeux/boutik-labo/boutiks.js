/* Boutiks sinwa : les boutiques chinois de La Réunion. Données du labo, à reprendre par un jeu. Place : EPSG:2975, milieu de la façade ; regard : direction où regarde la façade, en degrés depuis le nord ; sens et porte : où placer l'œil ; recul : ce qui avance devant la façade, en mètres. */
(function (g) {
  'use strict';
  var OUVRE = 6, FERME = 18.5;
  var LISTE = [
    { id: 'hasam', nom: 'La boutik olive', lieu: 'Rue Michel Ha-Sam, Saint-Denis', etat: 'relevee', attestee: true, place: [339435.2, 7690359.0], regard: 26, taille: [11.2, 4.8, 6.6], cadre: [0, 1.0, 0], sens: 1, porte: 1.05,
      dit: 'Une boutik de bois à étage, à l’angle de deux rues. En bas, chaque ouverture a ses deux volets corail.',
      vrai: 'Sa place, ses mesures, son bois olive, ses volets corail, son auvent vert et son toit rouge viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Le côté rue et l’arrière cachés, et tout l’intérieur.' },
    { id: 'domenjod', nom: 'La boutik verte de Domenjod', lieu: 'Domenjod, Sainte-Clotilde (Saint-Denis)', etat: 'relevee', attestee: true, place: [344708.6, 7686783.6], regard: 72, taille: [11.5, 8, 4.5], cadre: [0, 1.0, 0], sens: -1, porte: -.8,
      dit: 'Elle est habillée de tôle, avec un grand bandeau vert. On y monte par une petite terrasse à garde-corps.',
      vrai: 'Sa place, ses mesures, sa tôle verte, ses volets pêche, sa terrasse et ses marches viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’arrière et tout l’intérieur.' },
    { id: 'liberia', nom: 'La boutik de Libéria', lieu: 'Libéria, Bras-Panon', etat: 'relevee', attestee: true, place: [362266.9, 7676828.4], regard: 27, taille: [8.6, 15.6, 4.1], cadre: [-1.2, 1.0, 0], sens: -1, porte: .15,
      dit: 'Une boutik en dur, au carrefour, près des champs de canne. Ses pièces de derrière descendent en escalier le long de la route.',
      vrai: 'Sa place, ses mesures, son enduit crème, son bandeau bordeaux et ses volets bruns viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’angle de la réserve, l’arrière et tout l’intérieur.' },
    { id: 'sainteanne', nom: 'La vieille boutik aux losanges', lieu: 'Sainte-Anne, Saint-Benoît', etat: 'relevee', attestee: false, place: [369195.7, 7669011.4], regard: 234, taille: [8.8, 6.6, 4.5], cadre: [0, .9, 0], sens: 1, porte: 0,
      dit: 'Une façade de bois vert pâle, avec des losanges moulés et un auvent à lambrequin.',
      vrai: 'Sa place, ses losanges, ses clins et son auvent viennent d’une photo libre de 2026.', suppose: 'Que ce soit une boutik sinwa : elle en a l’allure, aucune source ne le dit. Les côtés et l’intérieur aussi sont supposés.' },
    { id: 'petitsp', nom: 'La boutik de Petit Saint-Pierre', lieu: 'Petit Saint-Pierre, Sainte-Anne (Saint-Benoît)', etat: 'relevee', attestee: true, place: [369921.5, 7667264.0], regard: 88, taille: [12.7, 7.4, 4], cadre: [0, 1, 0], sens: -1, porte: 1.0,
      dit: 'Une longue boutik de bois brun, sous un petit auvent bordeaux, derrière les barrières vertes du trottoir.',
      vrai: 'Sa place, ses clins bruns, ses volets, son bandeau bordeaux et ses barrières viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'La hauteur exacte, les côtés, l’arrière et tout l’intérieur.' },
    { id: 'routiers', nom: 'La petite boutik aux portes bleues', lieu: 'Chemin des Routiers, La Bretagne (Saint-Denis)', etat: 'relevee', attestee: true, place: [343511.1, 7686224.5], regard: 22, taille: [9.4, 6.4, 3.4], cadre: [0, 1, 0], sens: -1, porte: -1.6,
      dit: 'Toute basse, grise, avec deux grandes portes bleu nuit et un petit volet bleu.',
      vrai: 'Sa place, sa longueur, ses portes et sa petite fenêtre viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Les côtés, l’arrière et tout l’intérieur.' },
    { id: 'basriv', nom: 'La boutik au toit pointu', lieu: 'Bas de la Rivière, rue de la République (Saint-Denis)', etat: 'relevee', attestee: true, place: [338411.6, 7690298.7], regard: 268, taille: [9.5, 6.2, 6], cadre: [0, 1, 0], sens: -1, porte: -2.25,
      dit: 'Rouge, avec ses pierres d’angle peintes en blanc et son toit à quatre pans qui finit en épi.',
      vrai: 'Sa place, son rouge, ses angles blancs, son auvent vert et son toit viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'La hauteur du toit, l’arrière et tout l’intérieur.' },
    { id: 'sclot', nom: 'La boutik au losange', lieu: 'Route de Bois-de-Nèfles, Sainte-Clotilde (Saint-Denis)', etat: 'relevee', attestee: true, place: [341875.8, 7689025.4], regard: 25, taille: [6.5, 9, 4.8], cadre: [0, 1, 0], sens: 1, porte: 1.85,
      dit: 'Son pignon gris et blanc porte un grand losange. Ses pièces de derrière suivent la route sur presque vingt-sept mètres.',
      vrai: 'Sa place, sa longueur, son losange, ses festons, sa rampe et ses marches viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’autre côté, l’arrière et tout l’intérieur.' },
    { id: 'raimb', nom: 'La longue maison rouge', lieu: 'Chemin du Père-Raimbault, La Montagne (Saint-Denis)', etat: 'relevee', attestee: false, place: [333418.7, 7687760.8], regard: 233, taille: [20.6, 7, 3.7], cadre: [-0.6, 1, 0], sens: -1, porte: -7.95,
      dit: 'Une longue façade rouge, sous un auvent porté par des poteaux verts.',
      vrai: 'Sa place, sa longueur, son rouge, son auvent rose et ses poteaux verts viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Que ce soit une boutik sinwa : elle en a l’allure, aucune source ne le dit. Le talus sur lequel elle est posée n’est pas montré, et l’intérieur est supposé.' },
    { id: 'annang', nom: 'La boutik du carrefour', lieu: 'Sainte-Anne, à l’angle de la nationale (Saint-Benoît)', etat: 'relevee', attestee: true, place: [369741.0, 7668350.0], regard: 45, taille: [19.5, 8.6, 4.8], cadre: [-1.5, 1, 0], sens: 1, porte: -1.45,
      dit: 'En dur, avec de grandes ouvertures aux coins arrondis, une dalle qui déborde et un toit où l’on peut marcher.',
      vrai: 'Sa place, ses ouvertures, son soubassement bordeaux, ses fenêtres cintrées et sa dalle viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Certaines mesures, l’arrière et tout l’intérieur.' },
    { id: 'annern', nom: 'La boutik crème et bordeaux', lieu: 'Route nationale 2, Sainte-Anne (Saint-Benoît)', etat: 'relevee', attestee: true, place: [369758.7, 7668358.0], regard: 229, taille: [18.7, 7.6, 7], cadre: [4, 1.6, 0], sens: -1, porte: -2.35, recul: 5.6,
      dit: 'Une longue aile basse aux volets bordeaux et, au coin, un corps à étage qui avance vers la route.',
      vrai: 'Sa place, son plan, ses volets, sa dalle et son étage viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'La pièce où se trouve la boutik, l’arrière et tout l’intérieur.' },
    { id: 'bassinb', nom: 'La boutik de Bassin Bleu', lieu: 'Chemin Bassin Bleu, Sainte-Anne (Saint-Benoît)', etat: 'relevee', attestee: true, place: [370380.8, 7667734.2], regard: 43, taille: [12.7, 12, 6.6], cadre: [0, 1.8, 0], sens: -1, porte: 1.8,
      dit: 'Une boutik en béton : le commerce en bas, la famille en haut, derrière une loggia.',
      vrai: 'Sa place, sa hauteur, ses quatre rideaux de fer, son bandeau jaune et sa loggia viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Les côtés, l’arrière et tout l’intérieur.' },
    { id: 'reyd', nom: 'La boutik jaune au balcon fleuri', lieu: 'Route Jules-Reydellet, La Bretagne (Saint-Denis)', etat: 'relevee', attestee: false, place: [343368.0, 7684609.6], regard: 246, taille: [12.2, 11, 6.6], cadre: [-1.2, 1.8, 0], sens: -1, porte: -3.2,
      dit: 'Jaune et verte en bas, crème en haut, avec des jardinières tout le long du balcon.',
      vrai: 'Sa place, ses couleurs, ses cadres rouges, ses stores et son balcon viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Que ce soit une boutik sinwa : aucune source ne le dit. Les côtés, l’arrière et l’intérieur sont aussi supposés.' },
    { id: 'berive', nom: 'La boutik de Bérive', lieu: 'Rue du Paille-en-Queue, Bérive (Le Tampon)', etat: 'relevee', attestee: true, place: [348395.6, 7642736.1], regard: 23, taille: [15.7, 10, 6.6], cadre: [0, 1.8, 0], sens: -1, porte: -4.5,
      dit: 'Le bas est habillé de carreaux bruns, l’étage orange s’ouvre par trois loggias.',
      vrai: 'Sa place, sa largeur, ses rideaux de fer, ses carreaux et ses loggias viennent de photos libres de 2022 et de la carte de l’IGN.', suppose: 'Son aspect d’aujourd’hui, qui a pu changer, les côtés, l’arrière et tout l’intérieur.' },
    { id: 'labour', nom: 'La petite boutik d’angle', lieu: 'Rue La Bourdonnais, centre de Saint-Denis', etat: 'relevee', attestee: true, place: [338969.4, 7690853.6], regard: 164, taille: [9.4, 5.3, 4.6], cadre: [0, 1, 0], sens: 1, porte: -1.15,
      dit: 'Au coin de deux rues, un pignon blanc, quatre portes gris-bleu et un auvent vert qui tourne avec elle.',
      vrai: 'Sa place, son bardage, ses portes, son auvent et son toit à deux pans viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’arrière et tout l’intérieur.' },
    { id: 'rondpt', nom: 'La boutik du rond-point', lieu: 'La Bretagne (Saint-Denis)', etat: 'relevee', attestee: true, place: [343402.8, 7686043.4], regard: 95, taille: [12.9, 11.5, 4.3], cadre: [0, 1, 0], sens: -1, porte: -2.75,
      dit: 'Rouge, avec un haut bandeau blanc et des fruits peints sur le mur.',
      vrai: 'Sa place, sa longueur, son rouge, son bandeau, ses deux portes et sa grille viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Le dessin des fruits, refait par nous, l’arrière et tout l’intérieur.' }
  ];
  /* Le recensement : boutiques citées par le livret « Boutik Sinoi Lontan » du Département (2020) ou par la presse. Son texte et ses photos ne sont pas repris. photo : 'cherchee' = aucune photo libre trouvée assez nette pour mesurer. */
  var ATTENTE = [
    ['Saint-Denis', 'Centre, boutik grise d’angle'], ['Saint-Denis', 'Sainte-Clotilde, deuxième'], ['Saint-Denis', 'La Montagne'], ['Saint-Denis', 'Domenjod, deuxième'], ['Saint-Denis', 'Épicerie de la rue Juliette-Dodu'],
    ['Saint-Benoît', 'Centre, première'], ['Saint-Benoît', 'Centre, deuxième'], ['Saint-Benoît', 'Sainte-Anne, boutik bleue'], ['Saint-André', 'Centre'], ['Sainte-Marie', 'Centre'], ['Sainte-Rose', 'Centre'], ['Sainte-Rose', 'Bois Blanc'],
    ['Saint-Paul', 'Centre, boutik d’angle'], ['Saint-Paul', 'Centre, toit à lucarnes'], ['Saint-Paul', 'La Saline les Hauts'], ['Saint-Paul', 'Bois-de-Nèfles'], ['Le Port', 'Première'], ['Le Port', 'Rue Renaudière-de-Vaux'], ['Trois-Bassins', 'Grande Ravine'],
    ['Saint-Leu', 'Les Colimaçons'], ['Saint-Leu', 'La Chaloupe'], ['Saint-Pierre', 'Bois d’Olives'], ['Saint-Pierre', 'La Ravine des Cabris'], ['Saint-Pierre', 'Centre'], ['Saint-Joseph', 'Vincendo'], ['Saint-Joseph', 'Centre'], ['Entre-Deux', 'Boutik en bardeaux']
  ].map(function (a) { return { commune: a[0], lieu: a[1], etat: 'attente' }; });
  function ouverte(h) { h = ((+h % 24) + 24) % 24; return h >= OUVRE && h < FERME; }
  function prochain(h) { return ouverte(h) ? FERME : OUVRE; }
  g.KwBoutiks = { version: '1.1', liste: LISTE, attente: ATTENTE, OUVRE: OUVRE, FERME: FERME, ouverte: ouverte, prochain: prochain, trouver: function (id) { return LISTE.filter(function (b) { return b.id === id; })[0] || null; } };
  if (typeof module !== 'undefined') module.exports = g.KwBoutiks;
})(typeof window !== 'undefined' ? window : globalThis);
