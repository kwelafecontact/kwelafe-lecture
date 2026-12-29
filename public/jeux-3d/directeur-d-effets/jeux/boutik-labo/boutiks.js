/* Boutiks sinwa : les boutiques chinois de La Réunion. Données du labo, à reprendre par un jeu. Place : EPSG:2975, milieu de la façade ; regard : direction où regarde la façade, en degrés depuis le nord. */
(function (g) {
  'use strict';
  var OUVRE = 6, FERME = 18.5;
  var LISTE = [
    { id: 'hasam', nom: 'La boutik olive', lieu: 'Rue Michel Ha-Sam, Saint-Denis', etat: 'relevee', attestee: true, place: [339435.2, 7690359.0], regard: 26, taille: [11.2, 4.8, 6.6], cadre: [0, 1.0, 0],
      dit: 'Une boutik de bois à étage, à l’angle de deux rues. En bas, chaque ouverture a ses deux volets corail.',
      vrai: 'Sa place, ses mesures, son bois olive, ses volets corail, son auvent vert et son toit rouge viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'Le côté rue et l’arrière cachés, et tout l’intérieur.' },
    { id: 'domenjod', nom: 'La boutik verte de Domenjod', lieu: 'Domenjod, Sainte-Clotilde (Saint-Denis)', etat: 'relevee', attestee: true, place: [344708.6, 7686783.6], regard: 72, taille: [11.5, 8, 4.5], cadre: [0, 1.0, 0],
      dit: 'Elle est habillée de tôle, avec un grand bandeau vert. On y monte par une petite terrasse à garde-corps.',
      vrai: 'Sa place, ses mesures, sa tôle verte, ses volets pêche, sa terrasse et ses marches viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’arrière et tout l’intérieur.' },
    { id: 'liberia', nom: 'La boutik de Libéria', lieu: 'Libéria, Bras-Panon', etat: 'relevee', attestee: true, place: [362266.9, 7676828.4], regard: 27, taille: [8.6, 15.6, 4.1], cadre: [-1.2, 1.0, 0],
      dit: 'Une boutik en dur, au carrefour, près des champs de canne. Ses pièces de derrière descendent en escalier le long de la route.',
      vrai: 'Sa place, ses mesures, son enduit crème, son bandeau bordeaux et ses volets bruns viennent de photos libres de 2026 et de la carte de l’IGN.', suppose: 'L’angle de la réserve, l’arrière et tout l’intérieur.' },
    { id: 'sainteanne', nom: 'La vieille boutik aux losanges', lieu: 'Sainte-Anne, Saint-Benoît', etat: 'relevee', attestee: false, place: [369195.7, 7669011.4], regard: 234, taille: [8.8, 6.6, 4.5], cadre: [0, .9, 0],
      dit: 'Une façade de bois vert pâle, avec des losanges moulés et un auvent à lambrequin.',
      vrai: 'Sa place, ses losanges, ses clins et son auvent viennent d’une photo libre de 2026.', suppose: 'Que ce soit une boutik sinwa : elle en a l’allure, aucune source ne le dit. Les côtés et l’intérieur aussi sont supposés.' }
  ];
  /* Le recensement : boutiques citées par le livret « Boutik Sinoi Lontan » du Département (2020) ou par la presse. Son texte et ses photos ne sont pas repris. photo : 'cherchee' = aucune photo libre trouvée assez nette pour mesurer. */
  var ATTENTE = [
    ['Saint-Denis', 'Centre, boutik blanche et verte d’angle'], ['Saint-Denis', 'Centre, boutik grise d’angle'], ['Saint-Denis', 'Bas de la Rivière, rue de la République'], ['Saint-Denis', 'La Bretagne'], ['Saint-Denis', 'Sainte-Clotilde, première'], ['Saint-Denis', 'Sainte-Clotilde, deuxième'], ['Saint-Denis', 'La Montagne'], ['Saint-Denis', 'Domenjod, deuxième'], ['Saint-Denis', 'Épicerie de la rue Juliette-Dodu'],
    ['Saint-Benoît', 'Centre, première'], ['Saint-Benoît', 'Centre, deuxième'], ['Saint-Benoît', 'Sainte-Anne, à l’angle de la nationale'], ['Saint-Benoît', 'Sainte-Anne, boutik bleue'], ['Saint-André', 'Centre'], ['Sainte-Marie', 'Centre'], ['Sainte-Rose', 'Centre'], ['Sainte-Rose', 'Bois Blanc'],
    ['Saint-Paul', 'Centre, boutik d’angle'], ['Saint-Paul', 'Centre, toit à lucarnes'], ['Saint-Paul', 'La Saline les Hauts'], ['Saint-Paul', 'Bois-de-Nèfles'], ['Le Port', 'Première'], ['Le Port', 'Rue Renaudière-de-Vaux'], ['Trois-Bassins', 'Grande Ravine'],
    ['Saint-Leu', 'Les Colimaçons'], ['Saint-Leu', 'La Chaloupe'], ['Saint-Pierre', 'Bois d’Olives'], ['Saint-Pierre', 'La Ravine des Cabris'], ['Saint-Pierre', 'Centre'], ['Saint-Joseph', 'Vincendo'], ['Saint-Joseph', 'Centre'], ['Le Tampon', 'Bérive'], ['Entre-Deux', 'Boutik en bardeaux']
  ].map(function (a) { return { commune: a[0], lieu: a[1], etat: 'attente' }; });
  function ouverte(h) { h = ((+h % 24) + 24) % 24; return h >= OUVRE && h < FERME; }
  function prochain(h) { return ouverte(h) ? FERME : OUVRE; }
  g.KwBoutiks = { version: '1.0', liste: LISTE, attente: ATTENTE, OUVRE: OUVRE, FERME: FERME, ouverte: ouverte, prochain: prochain, trouver: function (id) { return LISTE.filter(function (b) { return b.id === id; })[0] || null; } };
  if (typeof module !== 'undefined') module.exports = g.KwBoutiks;
})(typeof window !== 'undefined' ? window : globalThis);
