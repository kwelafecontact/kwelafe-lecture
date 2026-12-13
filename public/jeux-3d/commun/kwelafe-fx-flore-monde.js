/*!
 * KwFX Flore du monde  v1.0 « Forêt des étages » : qui pousse où sur toute l'île, et sous quelle forme le dessiner de près et de loin
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Marcher sur l'île » (7 décembre 2026). Il relie la bibliothèque de flore (fiches, formations par étage)
 * aux recettes 3D de flore3d : pour un point de l'île (altitude, côté du vent) il dit quelles espèces plantent le décor, avec quelle
 * probabilité, quelle taille, quelle silhouette simple pour les arbres lointains, et ce qui garnit le sol (herbes, fougères, buissons).
 * Il ne dessine rien lui-même : le jeu (ou un autre moteur) place les instances.
 *
 *   KwFX_FLORE_MONDE.choisir(alt, sousLeVent, r)      // r entre 0 et 1 : id de fiche (« benjoin », « grand-natte »…) d'avant la colonisation
 *   KwFX_FLORE_MONDE.meta['benjoin']                  // { forme, jeu, h:[min,max] m, couleur, arbre }
 *   KwFX_FLORE_MONDE.hauteur('benjoin', r)            // hauteur en mètres pour un tirage r
 *   KwFX_FLORE_MONDE.densiteArbres(alt, sousLeVent)   // arbres par case de 30 m
 *   KwFX_FLORE_MONDE.sousBois(alt, sousLeVent)        // [{ k: 'herbe'|'fougeresol'|'scaevola', par: nombre par case de 30 m }]
 *   KwFX_FLORE_MONDE.epiphytes(id)                    // espèces qui poussent sur le tronc de cette espèce (ou [])
 *   KwFX_FLORE_MONDE.sousLeVent(lon)                  // vrai du côté abrité de l'alizé (ouest)
 *   KwFX_FLORE_MONDE.lonLat(pxCarte, pyCarte)         // pixels de la carte KwWalker 1280 x 1024 vers longitude, latitude
 *
 * Honnêteté : les espèces sont placées par FORMATION VÉGÉTALE (étage d'altitude et côté du vent), pas à l'endroit exact où elles poussent.
 * La limite entre côté au vent et côté sous le vent est une règle simple (longitude) et non une carte des pluies. Les silhouettes
 * lointaines sont des formes simples (couronne ronde, parasol, colonne, buisson, touffe, palme) teintées par espèce.
 */
(function (global) {
  'use strict';
  var B = global.KwFX_FLORE_BIBLIO;

  /* forme : silhouette simple pour le lointain ; jeu : type d'interaction du jeu de survie ; h : hauteur adulte en mètres (fiche ou recette) */
  var M = {
    'tamarin-des-hauts': { forme: 'parasol', jeu: 'tamarin', h: [8, 14], couleur: '#6a8f58' },
    'petit-tamarin-des-hauts': { forme: 'buisson', jeu: 'arbre', h: [2.5, 5], couleur: '#7a9a60' },
    'bois-de-couleurs-des-hauts': { forme: 'rond', jeu: 'arbre', h: [9, 14], couleur: '#3f7a48' },
    'mahot': { forme: 'rond', jeu: 'arbre', h: [4, 7], couleur: '#5a9050' },
    'calumet': { forme: 'touffe', jeu: 'arbre', h: [4, 6], couleur: '#8a9a40' },
    'fanjan': { forme: 'fougere', jeu: 'arbre', h: [3, 4.5], couleur: '#4a8a46' },
    'fanjan-male': { forme: 'fougere', jeu: 'arbre', h: [2.5, 3.8], couleur: '#58964a' },
    'palmiste-rouge': { forme: 'palme', jeu: 'palmiste', h: [8, 14], couleur: '#3d7a3a' },
    'palmiste-des-hauts': { forme: 'palme', jeu: 'palmiste', h: [6, 10], couleur: '#3d7a3a' },
    'latanier-rouge': { forme: 'eventail', jeu: 'latanier', h: [4, 8], couleur: '#5f8f3a' },
    'benjoin': { forme: 'parasol', jeu: 'arbre', h: [8, 12], couleur: '#6a9a52' },
    'grand-natte': { forme: 'colonne', jeu: 'arbre', h: [15, 22], couleur: '#2f6a3c' },
    'labourdonnaisia': { forme: 'colonne', jeu: 'arbre', h: [14, 20], couleur: '#3a7442' },
    'bois-blanc': { forme: 'rond', jeu: 'arbre', h: [8, 12], couleur: '#6a9e55' },
    'bois-de-rempart': { forme: 'rond', jeu: 'arbre', h: [8, 12], couleur: '#5c964e' },
    'agarista': { forme: 'rond', jeu: 'arbre', h: [10, 13], couleur: '#548f4c' },
    'bois-de-nefles': { forme: 'rond', jeu: 'arbre', h: [4, 8], couleur: '#5a9250' },
    'bois-de-pintade': { forme: 'rond', jeu: 'arbre', h: [3, 6], couleur: '#6a9c52' },
    'bois-de-prune-rat': { forme: 'rond', jeu: 'arbre', h: [4, 7], couleur: '#4e8a48' },
    'bois-de-quivi': { forme: 'rond', jeu: 'arbre', h: [4, 8], couleur: '#5a9650' },
    'bois-de-rongue': { forme: 'rond', jeu: 'arbre', h: [4, 8], couleur: '#4a8446' },
    'vacoa-des-hauts': { forme: 'touffe', jeu: 'arbre', h: [4, 7], couleur: '#6a9a3e' },
    'scaevola': { forme: 'buisson', jeu: 'arbre', h: [1.5, 3], couleur: '#8cc05e' },
    'branle-vert': { forme: 'buisson', jeu: 'arbre', h: [2, 4], couleur: '#3f6e3c' },
    'branle-filao': { forme: 'buisson', jeu: 'arbre', h: [2.5, 5], couleur: '#46703e' },
    'branle-blanc': { forme: 'buisson', jeu: 'arbre', h: [2, 3.5], couleur: '#6a8a64' },
    'ambaville-blanc': { forme: 'buisson', jeu: 'arbre', h: [1.5, 3], couleur: '#7f9a78' }
  };
  Object.keys(M).forEach(function (id) { M[id].arbre = true; });
  /* épiphytes : poussent sur les troncs des arbres de forêt humide, sans les parasiter */
  var EPI_FORETS = { 'grand-natte': 1, 'labourdonnaisia': 1, 'bois-de-couleurs-des-hauts': 1, 'bois-blanc': 1, 'bois-de-rempart': 1, 'agarista': 1, 'mahot': 1, 'fanjan': .6, 'fanjan-male': .6 };
  var EPI = [['nid-d-oiseau', 'nidoiseau'], ['faham', 'faham'], ['petite-comete', 'angraecum']];
  function epiphytes(id) { return EPI_FORETS[id] ? EPI.map(function (e) { return e[1]; }) : []; }

  /* hauteur en mètres (r de 0 à 1) */
  function hauteur(id, r) { var m = M[id]; if (!m) return 6; return m.h[0] + (m.h[1] - m.h[0]) * r; }

  /* côté du vent : l'alizé arrive de l'est et du sud-est ; l'ouest est abrité (règle simple, pas une carte des pluies) */
  function sousLeVent(lon) { return lon < 55.43; }
  /* pixels de la carte KwWalker (1280 x 1024, tuiles de 256 px à partir de la tuile 1337/1145 au niveau 11) vers longitude et latitude */
  function lonLat(px, py) {
    var tx = (px + 100) / 256 + 1337, ty = py / 256 + 1145;
    var lon = tx / 2048 * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * ty / 2048))) * 180 / Math.PI;
    return { lon: lon, lat: lat };
  }

  /* tableau de tirage par étage de 80 m et par côté, mis en mémoire */
  var CACHE = {};
  function tableau(alt, lee) {
    var k = Math.round(alt / 80) + (lee ? 'o' : 'e');
    if (CACHE[k]) return CACHE[k];
    var L = B ? B.especesPour({ alt: Math.round(alt / 80) * 80 + 40, sousLeVent: !!lee, avantColonisation: true }).filter(function (e) { return M[e.id]; }) : [];
    var tot = L.reduce(function (a, e) { return a + e.poids; }, 0) || 1, c = 0;
    return (CACHE[k] = L.map(function (e) { c += e.poids / tot; return { id: e.id, c: c }; }));
  }
  function choisir(alt, lee, r) {
    var T = tableau(alt, lee);
    for (var i = 0; i < T.length; i++) if (r <= T[i].c) return T[i].id;
    return T.length ? T[T.length - 1].id : null;
  }

  /* arbres par case de 30 m, selon la formation (forêts denses des étages humides, savane clairsemée, lande rase d'altitude) */
  function densiteArbres(alt, lee) {
    if (alt < 4 || alt > 3100) return 0;
    var f = B ? B.formationA(alt, { sousLeVent: !!lee }) : null, id = f ? f.id : '';
    return { littoral: 3, 'semi-seche': 4, 'hygrophile-basse': 8, 'hygrophile-moyenne': 8, 'bois-de-couleurs': 8, tamarinaie: 5, 'fourre-pandanus': 7, altimontain: 5 }[id] || 4;
  }
  /* sol : ce qui pousse entre les arbres */
  function sousBois(alt, lee) {
    if (alt < 4 || alt > 3100) return [];
    var f = B ? B.formationA(alt, { sousLeVent: !!lee }) : null, id = f ? f.id : '';
    switch (id) {
      case 'littoral': return [{ k: 'herbe', par: 14 }, { k: 'scaevola', par: 2 }];
      case 'semi-seche': return [{ k: 'herbe', par: 26 }];
      case 'hygrophile-basse': case 'hygrophile-moyenne': return [{ k: 'fougeresol', par: 7 }, { k: 'herbe', par: 8 }];
      case 'bois-de-couleurs': case 'fourre-pandanus': return [{ k: 'fougeresol', par: 9 }, { k: 'herbe', par: 6 }];
      case 'tamarinaie': return [{ k: 'herbe', par: 22 }, { k: 'fougeresol', par: 2 }];
      case 'altimontain': return [{ k: 'herbe', par: 10 }];
      default: return [{ k: 'herbe', par: 12 }];
    }
  }
  /* teinte de l'herbe selon l'étage : sèche et dorée sous le vent à basse altitude, vert tendre et humide au vent */
  function teinteHerbe(alt, lee) { return lee && alt < 750 ? '#a08c3c' : alt > 1700 ? '#6e7e4c' : alt < 40 ? '#78963c' : '#5a8c30'; }

  var API = { version: '1.0', meta: M, hauteur: hauteur, choisir: choisir, densiteArbres: densiteArbres, sousBois: sousBois, epiphytes: epiphytes, sousLeVent: sousLeVent, lonLat: lonLat, teinteHerbe: teinteHerbe };
  var SAVOIR = {
    sujet: 'flore-monde', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-flore-monde.js',
    resume: 'Forêt des étages : choisit les espèces de La Réunion selon l\'altitude et le côté du vent, avec hauteur, silhouette lointaine, sous-bois (herbes, fougères, buissons) et épiphytes sur les troncs.',
    sources: B ? B.sources.map(function (s) { return { titre: s.titre, url: s.url }; }) : [],
    types: Object.keys(M).map(function (id) { return { id: id, nom: B && B.fiche(id) ? B.fiche(id).nom : id, ou: M[id].forme, altitude: '', regle: M[id].jeu }; }),
    regles: [
      'Poser les plantes par formation végétale (altitude et côté du vent) : jamais une seule essence partout.',
      'Un monde d\'avant la colonisation ne contient aucune plante introduite : le tirage ne regarde que les fiches avantColonisation.',
      'Garnir TOUS les étages : littoral, savane à lataniers, forêts humides, bois de couleurs, tamarinaie, lande d\'altitude ; rien n\'est laissé nu sans raison.',
      'Les arbres lointains sont des silhouettes simples teintées par espèce, à la même hauteur que le modèle détaillé de près.',
      'Le sol compte autant que les arbres : herbes, fougères, buissons ; les épiphytes (nid d\'oiseau, faham, petite comète) se posent sur les troncs des forêts humides.'
    ],
    pieges: [
      'Le côté du vent est une règle de longitude (ouest abrité), pas une carte des pluies.',
      'Plusieurs recettes servent de forme à des espèces voisines (voir la fidélité des fiches) : à remplacer par des modèles fidèles avec photos.',
      'Le placement est tiré au hasard dans la formation : ce n\'est pas une carte des arbres réels.'
    ]
  };
  API.savoir = SAVOIR;
  global.KwFX_FLORE_MONDE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
