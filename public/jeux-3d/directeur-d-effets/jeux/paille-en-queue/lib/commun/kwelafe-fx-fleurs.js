/* KwFX Fleurs 1.1 (KwFX_FLEURS, 22 décembre 2026) : plantes à fleurs de La Réunion qui poussent, fleurissent et fructifient.
 * Méthode : les vraies règles, puis de vraies données, puis l'image obéit au calcul.
 *  - Les organes (feuille, bouton, fleur, fruit, écorce, plantule) sont modelés dans Blender : outils/fleurs-blender/, modeles/fleurs-pei.glb (lot 1) et fleurs-pei-2.glb (lot 2).
 *  - Ce module calcule la plante : chaque bourgeon reçoit de la lumière (loi de Beer-Lambert dans le feuillage), pousse, se ramifie ou meurt ;
 *    les feuilles suivent la disposition de l'espèce ; le bois s'épaissit selon la règle de Léonard de Vinci ; la couleur des feuilles vient de leurs pigments.
 *  - Même graine = même plante. Le calcul marche sans image (Node).
 * Usage : const F = KwFX_FLEURS.creer({ THREE, scene, organes: gltf.scene }); F.planter('fleur-jaune', { graine: 1, age: 1, mois: 12 }); F.vent(.3); F.maj(dt, camera); F.retirer();
 * Preuves : 'source' (publiée), 'calcul', 'repere' (choisi ou relevé sur photo, à valider). Statut et limites : documentation/KWFX-FLEURS.md */
(function (g) {
  'use strict';
  var VERSION = '1.1', PI = Math.PI, OR = 2 * PI * (1 - 2 / (1 + Math.sqrt(5))), MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var S = {
    cbnm: { t: 'Conservatoire botanique national de Mascarin, Plantes natives de La Réunion (2023)', u: 'https://www.cbnm.org/wp-content/uploads/2023/06/CBNM_PlantesNativesDeLaReunion_part2_A-H.pdf' },
    cbnm2: { t: 'Conservatoire botanique national de Mascarin, Plantes natives de La Réunion (2023), I à Z', u: 'https://www.cbnm.org/wp-content/uploads/2023/06/CBNM_PlantesNativesDeLaReunion_part2_I-Z.pdf' },
    parc: { t: 'Parc national de La Réunion, Plantes indigènes pour l\'aménagement agricole (2024)', u: 'https://reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2024-02/LIVRAISON_PN_PALETTES_VEGETALES_A4_200224-VF-avec%20compression.pdf' },
    domb: { t: 'Dombeyoideae, base des Dombeya, fiche Dombeya reclinata', u: 'https://dombeya.myspecies.info/en/taxonomy/term/249/descriptions' },
    rando: { t: 'Randopitons, La flore de La Réunion', u: 'https://randopitons.re/flore#foret' },
    lacau: { t: 'Collège Lacaussade, fiche Fleur jaune (2022)', u: 'https://etab.ac-reunion.fr/clg-lacaussade/wp-content/uploads/sites/75/2022/07/fleur-jaune.pdf' },
    lacamb: { t: 'Collège Lacaussade, fiche Ambaville (2022)', u: 'https://etab.ac-reunion.fr/clg-lacaussade/wp-content/uploads/sites/75/2022/07/AMBAVILLE.pdf' },
    schoel: { t: 'Lycée Victor-Schœlcher, fiche technique Fleur jaune (2026)', u: 'https://etab.ac-reunion.fr/lyc-victor-schoelcher/wp-content/uploads/sites/93/2026/05/EDD_Fiche_Tech_Fleur_Jaune.pdf' },
    onf: { t: 'ONF, Miels, ruchers et plantes endémiques de La Réunion (2009)', u: 'https://www.doc-developpement-durable.org/file/Elevages/apiculture/plantes_melliferes/ONF_LaReunion_rapport_final_mellifere_2009.pdf' },
    dep: { t: 'Département de La Réunion, La forêt de bois de couleur des Bas', u: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_bois_couleur_bas.pdf' },
    orch: { t: 'American Orchid Society, Calanthe sylvatica', u: 'https://orchids.org/grexes/246319' },
    gisd: { t: 'UICN, Global Invasive Species Database, Hedychium gardnerianum', u: 'https://iucngisd.org/gisd/species.php?sc=57' },
    wfdb: { t: 'World Flora DB, Hedychium gardnerianum (flore citée)', u: 'https://worldfloradb.net/plants/hedychium-gardnerianum-sheppard-ex-ker-gawl' },
    nz: { t: 'Flora of New Zealand, Hedychium gardnerianum', u: 'https://floraseries.landcareresearch.co.nz/taxa/5c73f870-7a03-425f-bd39-0803751bf399' },
    cirCor: { t: 'Cirad, Arbres de La Réunion, Chassalia corallioides', u: 'https://arbres-reunion.cirad.fr/especes/rubiaceae/chassalia_corallioides_cordem_verdc.html' },
    cirFor: { t: 'Cirad, Arbres de La Réunion, Forgesia racemosa', u: 'https://arbres-reunion.cirad.fr/especes/escalloniaceae/forgesia_racemosa_j_f_gmel.html' },
    cirQui: { t: 'Cirad, Arbres de La Réunion, Mussaenda landia', u: 'https://arbres-reunion.cirad.fr/especes/rubiaceae/mussaenda_landia_poir.html' },
    cirAph: { t: 'Cirad, Arbres de La Réunion, Aphloia theiformis', u: 'https://arbres-reunion.cirad.fr/especes/aphloiaceae/aphloia_theiformis_dc_benn.html' },
    domCil: { t: 'Dombeyoideae, base des Dombeya, fiche Dombeya ciliata', u: 'https://dombeya.myspecies.info/en/taxonomy/term/262/descriptions' },
    domFic: { t: 'Dombeyoideae, base des Dombeya, fiche Dombeya ficulnea', u: 'https://dombeya.myspecies.info/en/taxonomy/term/254/descriptions' },
    masc: { t: 'Mascarine, Conservatoire botanique national de Mascarin, Chassalia corallioides (floraison d\'après la flore de Cordemoy)', u: 'https://mascarine.cbnm.org/index.php/flore/index-de-la-flore/nom?code_taxref=706038' },
    ptr: { t: 'Pl@ntTreeRun, Cirad, les arbres de La Réunion', u: 'http://publish.plantnet-project.org/project/planttreerun' },
    inat: { t: 'Photos observées sur iNaturalist (non recopiées)', u: 'https://www.inaturalist.org' },
    commons: { t: 'Photos observées sur Wikimedia Commons (non recopiées)', u: 'https://commons.wikimedia.org' }
  };
  function m(nom, v, p, src, modele) { return { nom: nom, v: v, p: p, src: src ? S[src] : null, modele: modele }; }
  /* disp : 'croisee' (paires croisées à 90 degrés), 'spirale' (angle d'or), 'rangs' (deux rangs) */
  var ESPECES = [
    { id: 'fleur-jaune', nom: 'Fleur jaune', latin: 'Hypericum lanceolatum', famille: 'Hypéricacées', statut: 'Indigène de La Réunion et de la Grande Comore', type: 'arbuste', H: 1.7, vueFleur: 0.85, oeil: [.018, .125], organe: { feuille: .033, fleur: .06 },
      flo: [1, 2, 6, 7, 8, 9, 10, 11, 12], duree: 2.0, fruits: 3.2, fanee: .9, preuveFlo: 'source',
      ecole: 'La fleur fanée ne tombe pas : elle sèche sur le rameau et devient brun orangé. Sur le même pied, tu vois donc l\'or des fleurs neuves et le roux des anciennes.',
      mesures: [m('Hauteur', '1 à 7 m', 'source', 'cbnm', '1,4 m, jeune adulte'), m('Feuille', '1,7 à 5 cm sur 0,3 à 1 cm, sans pétiole', 'source', 'cbnm', '3,3 sur 0,7 cm'), m('Disposition des feuilles', 'opposées', 'source', 'cbnm', 'paires croisées à 90°'), m('Pétales', '5, longs de 25 à 38 mm', 'source', 'cbnm', '5, longs de 31 mm'), m('Étamines', '5 faisceaux, 15 à 24 mm', 'source', 'cbnm', '5 faisceaux, 19 mm'), m('Capsule', '12 à 18 mm', 'source', 'cbnm', '19 mm avec le bec'), m('Altitude', '500 à 1 800 m, une sous-espèce monte jusqu\'à 2 600 m', 'source', 'lacau'), m('Floraison', 'de juin à février', 'source', 'parc'), m('Graine', 'environ 1 mm', 'source', 'schoel')],
      valider: ['Écart entre deux paires de feuilles : 13 mm, relevé sur photo', 'Nombre d\'étamines par faisceau : 15 au modèle'], sources: ['cbnm', 'parc', 'lacau', 'schoel', 'rando', 'commons'],
      c: { seve: 330, T: 12, tiges: 4, ouv: .42, uc: 0.17, declin: .90, en: .013, disp: 'croisee', ang: .95, angLat: .62, lat: 3, pLat: 0.8, haut: .30, photo: .55, jit: .10, seuil: 0.12, R: .80, k: .5, vie: 3.3, term: 1, pFlo: 0.72, florif: 4, eps: 2.3, bout: .0011, bois: '#8f6248', rameau: '#b0704a', chl: 44, car: 9, ant: 1.5, antV: 5, incl: .30, rug: .50, dessous: [1.25, .02], fut: 0 } },
    { id: 'ambaville', nom: 'Ambaville', latin: 'Hubertia ambavilla', famille: 'Astéracées', statut: 'Endémique de La Réunion et de Maurice', type: 'arbuste', H: 1.35, vueFleur: 0.65, oeil: [.046, .16], organe: { feuille: .022, fleur: .05 },
      flo: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], duree: 3, fruits: 1.6, preuveFlo: 'source',
      ecole: 'Une seule petite « fleur » d\'ambaville est un bouquet : cinq fleurs blanches en languette autour de plusieurs fleurs jaunes. Après, chaque graine part au vent avec son parachute.',
      mesures: [m('Hauteur', '1 à 4 m', 'source', 'cbnm', '1,1 m'), m('Feuille', '1,1 à 3,3 cm sur 0,2 à 1,1 cm, entière ou à quelques dents', 'source', 'cbnm', '2,25 sur 0,56 cm'), m('Disposition des feuilles', 'alternes', 'source', 'cbnm', 'spirale à l\'angle d\'or'), m('Languettes', '5, longues de 5,2 à 6,5 mm', 'source', 'cbnm', '5, longues de 6 mm'), m('Fruit', '1,8 à 3 mm, avec une aigrette de 3 à 5,4 mm', 'source', 'cbnm', 'aigrette de 5,2 mm'), m('Floraison', 'toute l\'année', 'source', 'parc'), m('Feuillage', 'très dense, vert clair', 'source', 'lacamb')],
      valider: ['Nombre de capitules par bouquet : 27 au modèle, relevé sur photo', 'Écart entre deux feuilles : 7,5 mm, relevé sur photo'], sources: ['cbnm', 'parc', 'lacamb', 'rando', 'commons'],
      c: { seve: 330, T: 11, tiges: 5, ouv: .50, uc: 0.135, declin: .92, en: .0075, disp: 'spirale', ang: .80, angLat: .60, lat: 3, pLat: 0.72, haut: .34, photo: .55, jit: .11, seuil: 0.14, R: .72, k: .5, vie: 2.9, term: 1, pFlo: 0.78, florif: 3, eps: 2.3, bout: .0012, bois: '#85705c', rameau: '#93a062', chl: 30, car: 7, ant: 0, antV: 1, incl: .25, rug: .52, dessous: [1.30, .03], fut: 0 } },
    { id: 'mahot-rouge', nom: 'Mahot rouge', latin: 'Dombeya reclinata', famille: 'Malvacées', statut: 'Endémique de La Réunion', type: 'arbre', H: 6.4, vueFleur: -0.1, oeil: [.058, .105], organe: { feuille: .10, fleur: .09 },
      flo: [1, 2, 3, 4], duree: 1.5, fruits: 3.5, preuveFlo: 'source',
      ecole: 'Il y a des mahots mâles et des mahots femelles. Ses grandes feuilles de velours, vert roux, se reconnaissent de loin dans la forêt des Hauts.',
      mesures: [m('Hauteur', '6 à 10 m', 'source', 'cbnm', '6,4 m'), m('Feuille', '7 à 13 cm sur 6 à 14 cm, base en cœur, bord denté', 'source', 'cbnm', '10 sur 12,5 cm'), m('Pétiole', '7 à 12 cm', 'source', 'cbnm', '9 cm'), m('Nervures', '7 à 9 à la base', 'source', 'domb', '9'), m('Inflorescence', 'en boule, 13 à 30 fleurs tournées vers le bas', 'source', 'domb', '22 fleurs, angle d\'or'), m('Pétales', '5, longs de 8 à 10 mm chez le mâle, blancs', 'source', 'cbnm', '5, longs de 10 mm'), m('Étamines', 'environ 15', 'source', 'cbnm', '15'), m('Fruit', 'environ 5 mm (Mascarin) ou 9 à 11 mm (base Dombeya)', 'source', 'domb', '9 mm'), m('Floraison', 'de janvier à avril', 'source', 'domb'), m('Altitude', '1 000 à 1 800 m', 'source', 'domb')],
      valider: ['Taille du fruit : deux sources se contredisent', 'Longueur du pédoncule : 5,5 cm, repère', 'Le modèle montre un pied mâle'], sources: ['cbnm', 'domb', 'rando'],
      c: { seve: 400, T: 12, tiges: 1, ouv: 0, uc: .62, declin: .84, en: .070, disp: 'spirale', ang: 1.05, angLat: .78, lat: 3, pLat: .66, haut: .20, photo: .60, jit: .13, seuil: .24, R: 2.5, k: .5, vie: 1.95, term: 0, pFlo: 0.4, axN: 2, axPend: 0.55, florif: 5, eps: 2.15, bout: .0040, bois: '#8a8074', rameau: '#9c7440', chl: 27, car: 8, ant: 1.8, antV: 2, jeune: 1.6, incl: .40, rug: .85, dessous: [1.12, .035], fut: .26 } },
    { id: 'petit-tamarin', nom: 'Petit tamarin des Hauts', latin: 'Sophora denudata', famille: 'Fabacées', statut: 'Endémique de La Réunion selon Mascarin et Randopitons', type: 'petit arbre', H: 3.4, vueFleur: -0.02, oeil: [.050, .23], organe: { feuille: .10, fleur: .09 },
      flo: [7, 8, 9, 10], duree: 1.5, fruits: 4, preuveFlo: 'repere',
      ecole: 'Sa gousse ressemble à un chapelet : chaque renflement cache une graine. Ses fleurs jaunes sont pleines de nectar.',
      mesures: [m('Hauteur', '3 à 10 m', 'source', 'cbnm2', '3,4 m'), m('Feuille', 'composée, axe de 5 à 14 cm', 'source', 'cbnm2', 'axe de 10 cm, 25 folioles'), m('Foliole', '0,6 à 1,7 cm sur 0,3 à 0,8 cm, bout rond', 'source', 'cbnm2', '1,25 sur 0,56 cm'), m('Pétales', '5, environ 25 mm, jaune orangé', 'source', 'cbnm2', '23 à 26 mm'), m('Étamines', '10', 'source', 'cbnm2', '10'), m('Pédicelle', '8 à 25 mm', 'source', 'cbnm2', '16 mm'), m('Gousse', '8 à 14 cm, segmentée, bord ailé, 4 à 6 graines', 'source', 'cbnm2', '10,5 cm, 5 graines'), m('Nectar', 'très abondant', 'source', 'onf')],
      valider: ['Mois de floraison : non trouvés dans nos sources, juillet à octobre est un repère', 'Nombre de folioles : 25 au modèle, relevé sur photo', 'Catégorie de menace à relire dans la Liste rouge 2023'], sources: ['cbnm2', 'onf', 'rando', 'commons'],
      c: { seve: 420, T: 12, tiges: 1, ouv: 0, uc: .36, declin: .88, en: .027, disp: 'spirale', ang: .95, angLat: .82, lat: 3, pLat: .66, haut: .10, photo: .62, jit: .16, seuil: .25, R: 1.9, k: .5, vie: 1.75, term: 0, pFlo: 0.42, axN: 2, axPend: .90, florif: 5, eps: 2.2, bout: .0024, bois: '#8b8378', rameau: '#9a8250', chl: 34, car: 7, ant: 0, antV: 0, incl: .45, rug: .60, dessous: [1.35, .045], fut: .18 } },
    { id: 'petit-rempart', nom: 'Petit bois de rempart', latin: 'Agarista buxifolia', famille: 'Éricacées', statut: 'Indigène, plante des Mascareignes', type: 'arbrisseau', H: 1.45, vueFleur: 0.12, oeil: [.045, .19], organe: { feuille: .042, fleur: .085 },
      flo: [11, 12, 1, 2, 3, 4], duree: 2, fruits: 4, preuveFlo: 'repere', danger: 'Très toxique : on regarde, on ne goûte pas et on ne cueille pas.',
      ecole: 'Chaque grelot rouge est une fleur aux pétales soudés, l\'ouverture tournée vers le bas. Toute la plante est très toxique.',
      mesures: [m('Hauteur', '0,2 à 5 m', 'source', 'cbnm', '1,3 m'), m('Feuille', '2 à 6 cm sur 1,8 à 3 cm, base en cœur, dure', 'source', 'cbnm', '3,6 sur 2,1 cm'), m('Disposition des feuilles', 'alternes, dressées', 'source', 'cbnm', 'spirale à l\'angle d\'or'), m('Fleur', '8 à 9 mm, rouge', 'source', 'cbnm', '8,4 mm'), m('Pédicelle', '5 à 15 mm', 'source', 'cbnm', '5 à 11 mm'), m('Fruit', 'capsule de 7 à 9 mm sur 7 à 11 mm', 'source', 'cbnm', '7,6 sur 9 mm'), m('Toxicité', 'très toxique', 'source', 'rando')],
      valider: ['Mois de floraison : non trouvés, novembre à avril est un repère', 'Nombre de fleurs par grappe : 16 au modèle, relevé sur photo'], sources: ['cbnm', 'rando', 'commons'],
      c: { seve: 230, T: 12, tiges: 4, ouv: .45, uc: 0.14, declin: .92, en: .013, disp: 'spirale', ang: .72, angLat: .58, lat: 3, pLat: .74, haut: .36, photo: .50, jit: .11, seuil: 0.13, R: .62, k: .5, vie: 2.6, term: 1, pFlo: .46, florif: 4, eps: 2.3, bout: .0014, bois: '#6d6258', rameau: '#a35a44', chl: 50, car: 9, ant: 0, antJ: 14, antV: 9, incl: .20, rug: .34, dessous: [1.45, .045], fut: 0 } },
    { id: 'losto-cafe', nom: 'Losto café', latin: 'Gaertnera vaginata', famille: 'Rubiacées', statut: 'Endémique de La Réunion', type: 'arbuste', H: 2.3, vueFleur: 0.62, oeil: [.040, .18], organe: { feuille: .092, fleur: .07 },
      flo: [11, 12, 1, 2, 3, 4], duree: 2, fruits: 2.6, preuveFlo: 'source',
      ecole: 'Il est de la famille du café. Selon le pied, c\'est le pistil qui dépasse de la fleur, ou bien les étamines : il a besoin d\'un voisin différent pour faire des graines.',
      mesures: [m('Hauteur', '2 à 8 m', 'source', 'cbnm', '2,3 m'), m('Feuille', '2,5 à 15,5 cm sur 1 à 5 cm', 'source', 'cbnm', '9,2 sur 3,1 cm'), m('Disposition des feuilles', 'opposées, une paire croise la suivante à angle droit', 'source', 'rando', 'paires croisées à 90°'), m('Fleur', 'environ 25 mm, blanche, 5 lobes, odorante', 'source', 'cbnm', '25 mm'), m('Fruit', '7 à 15 mm, violet noirâtre', 'source', 'cbnm', '10 mm'), m('Floraison', 'de novembre à avril', 'source', 'parc'), m('Fructification', 'de mars à juin', 'source', 'parc')],
      valider: ['Nombre de fleurs par bouquet : 21 au modèle, relevé sur photo', 'Le modèle montre la forme aux étamines cachées'], sources: ['cbnm', 'parc', 'rando', 'commons'],
      c: { seve: 180, T: 11, tiges: 2, ouv: .28, uc: 0.26, declin: .90, en: .046, disp: 'croisee', ang: .92, angLat: .66, lat: 2, pLat: .66, haut: .30, photo: .55, jit: .09, seuil: 0.14, R: 1.05, k: .5, vie: 2.9, term: 1, pFlo: .52, florif: 4, eps: 2.2, bout: .0021, bois: '#867b6c', rameau: '#7f9148', chl: 54, car: 10, ant: 0, antV: 2, incl: .45, rug: .30, dessous: [1.35, .03], fut: .08 } },
    { id: 'calanthe', nom: 'Calanthe', latin: 'Calanthe sylvatica', famille: 'Orchidacées', statut: 'Indigène, protégée par arrêté préfectoral', type: 'orchidée de sous-bois', H: .62, vueFleur: 0.12, oeil: [.345, .42], organe: { feuille: .32, fleur: .46 },
      flo: [11, 12, 1, 2, 3, 4, 5], duree: 2.6, fruits: 2, preuveFlo: 'source', danger: 'Protégée : on ne la cueille pas et on ne la déterre pas.',
      ecole: 'Cette orchidée ne vit pas sur un arbre : elle pousse par terre, à l\'ombre. Selon les pieds, ses fleurs sont blanches, roses ou violettes. Elle est protégée.',
      mesures: [m('Hauteur', '35 à 50 cm, parfois plus d\'un mètre', 'source', 'dep', '60 cm'), m('Fleur', '4 cm', 'source', 'orch', '4 cm'), m('Partie fleurie', '24 cm', 'source', 'orch', '23 cm'), m('Nombre de fleurs', 'une vingtaine', 'source', 'rando', '20'), m('Floraison', 'de novembre à mai', 'source', 'dep'), m('Couleur', 'blanche, rose ou violette', 'source', 'dep', 'lilas')],
      valider: ['Feuilles : 32 sur 9 cm, cinq par pied, relevé sur photo', 'Longueur de l\'éperon : 26 mm, relevé sur photo'], sources: ['dep', 'orch', 'rando', 'commons'],
      c: { herbe: 'rosette', pieds: 3, feuilles: 5, chl: 38, car: 8, ant: 0, antV: 0, rug: .48, dessous: [1.15, .02], bois: '#7d9a4a', rameau: '#7d9a4a' } },
    { id: 'longose-jaune', nom: 'Longose jaune', latin: 'Hedychium gardnerianum', famille: 'Zingibéracées', statut: 'Introduit, très envahissant', type: 'grande herbe', H: 1.95, vueFleur: 0.16, oeil: [.17, .66], organe: { feuille: .34, fleur: .34 }, envahissante: true,
      flo: [1, 2, 3, 4], duree: 2.2, fruits: 2.6, preuveFlo: 'repere', danger: 'Envahissante : elle étouffe la forêt. On ne la plante pas, on ne jette pas ses rhizomes dans la nature.',
      ecole: 'Elle sent bon et elle est belle, mais elle étouffe les jeunes arbres du pays. Un petit bout de rhizome oublié suffit pour qu\'elle repousse.',
      mesures: [m('Tiges', '1,5 à 2 m', 'source', 'gisd', '1,45 à 1,75 m sans l\'épi'), m('Feuille', '20 à 45 cm sur 10 à 15 cm', 'source', 'wfdb', '34 sur 10 cm'), m('Disposition des feuilles', 'sur deux rangs', 'source', 'commons', 'deux rangs'), m('Épi', '25 à 45 cm, bractées étroites qui ne se recouvrent pas', 'source', 'wfdb', '32 cm'), m('Étamine', 'rouge vif, 5 cm', 'source', 'wfdb', '5 cm'), m('Labelle', '2,5 cm sur 1,5 cm, fendu', 'source', 'wfdb', '2,6 sur 1,5 cm'), m('Tube de la fleur', 'environ 5 cm', 'source', 'nz', '4,6 cm'), m('Capsule', '1,5 à 1,8 cm, orange dedans, graines rouge vif', 'source', 'nz', '1,7 cm'), m('Rhizome', 'jusqu\'à 3,5 cm de diamètre', 'source', 'gisd', '3,2 cm')],
      valider: ['Mois de floraison à La Réunion : non trouvés, janvier à avril est un repère', 'Nombre de tiges par touffe : 9 au modèle'], sources: ['gisd', 'wfdb', 'nz', 'onf', 'rando', 'commons'],
      c: { herbe: 'touffe', pieds: 9, feuilles: 11, chl: 42, car: 9, ant: 0, antV: 0, rug: .36, dessous: [1.20, .025], bois: '#8a7a4c', rameau: '#7f9f48' } },
    /* ---------- lot 2 : arbres et arbustes de la forêt humide, organes dans modeles/fleurs-pei-2.glb ---------- */
    { id: 'bois-corail', lot: 2, nom: 'Bois de corail', latin: 'Chassalia corallioides', famille: 'Rubiacées', statut: 'Endémique de La Réunion', type: 'arbrisseau de sous-bois', H: 2.4, aire: 40e-4, vueFleur: .28, oeil: [.062, .23], organe: { feuille: .155, fleur: .095 },
      flo: [12, 1, 2], duree: 1.5, fruits: 3.4, preuveFlo: 'source',
      ecole: 'Son nom vient de son bouquet : des branches épaisses, blanches, roses ou rouges, comme un morceau de corail. Il vit à l\'ombre des grands arbres et pousse très lentement.',
      mesures: [m('Hauteur', '1,2 à 5 m', 'source', 'cbnm', '2,3 m'), m('Feuille', '10 à 20 cm sur 1,5 à 7 cm', 'source', 'cbnm', '13,5 sur 4,6 cm'), m('Disposition des feuilles', 'opposées ou par trois, parfois par quatre', 'source', 'cbnm', 'par deux, parfois par trois'), m('Fleur', 'tube de 12 à 16 mm, blanc teinté de violet, 5 lobes', 'source', 'cbnm', '16 mm'), m('Axes du bouquet', 'blancs, roses ou rouges', 'source', 'cirCor', 'ivoire puis rose corail'), m('Fruit', '7 à 10 mm, deux graines', 'source', 'cbnm', '9 mm'), m('Floraison', 'décembre, janvier, février', 'source', 'masc'), m('Altitude', '700 à 1 400 m, forêt humide', 'source', 'cirCor')],
      valider: ['Couleur du fruit mûr : rouge pourpre selon Mascarin, bleu noir selon le Cirad ; le modèle montre les trois âges, blanc verdâtre, rouge et bleu noir', 'Nombre de fleurs par bouquet : relevé sur photo'], sources: ['cbnm', 'cirCor', 'masc', 'rando', 'commons', 'inat'],
      c: { seve: 140, T: 11, tiges: 3, ouv: .30, uc: .30, declin: .90, en: .056, disp: 'croisee', trois: .30, ang: 1.08, angLat: .70, lat: 2, pLat: .68, haut: .30, photo: .50, jit: .09, seuil: .12, R: .95, k: .5, vie: 2.7, term: 1, pFlo: .55, florif: 4, eps: 2.2, bout: .0024, bois: '#8a7d6c', rameau: '#55783c', chl: 45, car: 9, ant: 0, antV: 1, incl: .55, rug: .42, dessous: [1.25, .03], fut: .08 } },
    { id: 'laurent-martin', lot: 2, nom: 'Bois de Laurent Martin', latin: 'Forgesia racemosa', famille: 'Escalloniacées', statut: 'Endémique de La Réunion, seule espèce de son genre au monde', type: 'arbuste', H: 3.4, aire: 27e-4, vueFleur: -.02, oeil: [.046, .16], organe: { feuille: .128, fleur: .068 },
      flo: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11], duree: 2, fruits: 3, preuveFlo: 'source',
      ecole: 'Il n\'a aucun proche parent sur la Terre : il est tout seul dans son genre, et il ne vit qu\'à La Réunion. Après la fleur, deux petites cornes restent sur le fruit.',
      mesures: [m('Hauteur', '2 à 8 m', 'source', 'cbnm', '3,1 m'), m('Feuille', '5 à 17 cm sur 2,2 à 5,3 cm, finement dentée', 'source', 'cbnm', '11 sur 3,8 cm'), m('Disposition des feuilles', 'alternes, en bouquets au bout des rameaux', 'source', 'cbnm', 'angle d\'or, serrées au bout'), m('Fleurs', '10 à 25 par grappe', 'source', 'cbnm', '12'), m('Pétales', 'environ 10 mm, blancs ou roses, raie rose foncé', 'source', 'cbnm', 'clochette de 13 mm'), m('Sépales', 'environ 10 mm', 'source', 'cbnm', '10 mm'), m('Capsule', '7 à 9 mm, les styles restent', 'source', 'cbnm', '7,6 mm sans les cornes'), m('Floraison', 'presque toute l\'année : janvier à mai, puis juillet à novembre', 'source', 'ptr'), m('Altitude', '600 à 2 300 m', 'source', 'cirFor')],
      valider: ['Longueur de la queue des fleurs : 3 mm selon Mascarin, bien plus sur les photos ; le modèle suit les photos (17 mm)', 'Longueur des grappes et place des clochettes : relevées sur photo'], sources: ['cbnm', 'cirFor', 'ptr', 'rando', 'inat'],
      c: { seve: 300, T: 12, tiges: 1, ouv: 0, uc: .31, declin: .90, en: .021, disp: 'spirale', bouquet: 2.3, ang: 1.05, angLat: .92, lat: 3, pLat: .66, haut: .06, photo: .60, jit: .14, seuil: .18, R: 1.9, k: .5, vie: 2.0, term: 0, pFlo: .46, axN: 2, axPend: .95, florif: 5, eps: 2.2, bout: .0030, bois: '#857467', rameau: '#8d6a4c', chl: 46, car: 9, ant: 0, antJ: 7, antV: 3, incl: .30, rug: .30, dessous: [1.35, .03], fut: .10 } },
    { id: 'quinquina-pays', lot: 2, nom: 'Quinquina pays', latin: 'Mussaenda landia', famille: 'Rubiacées', statut: 'Endémique de La Réunion et de Maurice', type: 'petit arbre', H: 4.6, aire: 47e-4, vueFleur: .55, oeil: [.062, .23], organe: { feuille: .133, fleur: .095 },
      flo: [2, 3, 4, 5], duree: 1.6, fruits: 3, preuveFlo: 'repere', danger: 'Plante médicinale : on n\'en prépare pas sans l\'avis d\'un tisaneur, d\'un pharmacien ou d\'un médecin.',
      ecole: 'Ses étoiles blanches sentent bon. Quand il n\'est pas en fleur, presque personne ne le remarque dans la forêt. Certains livres l\'appellent Bremeria landia : c\'est la même plante.',
      mesures: [m('Hauteur', '4 à 5 m (Cirad), 7 m (Randopitons)', 'source', 'cirQui', '4 m'), m('Disposition des feuilles', 'opposées', 'source', 'cirQui', 'paires croisées à 90°'), m('Fleurs', 'jusqu\'à une dizaine, blanches, odorantes, long tube et 5 lobes en étoile', 'source', 'cirQui', '5 ouvertes et des boutons'), m('Fruit', 'capsule verte puis brune, très nombreuses graines', 'source', 'cirQui', '10 mm'), m('Écorce', 'lisse, gris brun', 'source', 'cirQui', 'lisse')],
      valider: ['Mois de floraison : non trouvés ; février à mai vient de photos datées', 'Taille de la fleur : 5 cm, relevée sur des photos dans la main', 'Taille de la feuille : 12 sur 5,4 cm, relevée sur photo'], sources: ['cirQui', 'cbnm2', 'rando', 'inat'],
      c: { seve: 230, T: 12, tiges: 2, ouv: .22, uc: .43, declin: .90, en: .058, disp: 'croisee', ang: 1.0, angLat: .72, lat: 2, pLat: .64, haut: .24, photo: .55, jit: .10, seuil: .15, R: 1.35, k: .5, vie: 2.9, term: 1, pFlo: .48, florif: 5, eps: 2.2, bout: .0027, bois: '#8d8172', rameau: '#8a9c4c', ecorce: 'commun.lisse', chl: 43, car: 10, ant: 0, antV: 2, incl: .45, rug: .30, dessous: [1.30, .03], fut: .10 } },
    { id: 'mahot-blanc', lot: 2, nom: 'Mahot blanc', latin: 'Dombeya ciliata', famille: 'Malvacées', statut: 'Endémique de La Réunion', type: 'arbre', H: 8.2, aire: 118e-4, vueFleur: .30, oeil: [.064, .15], organe: { feuille: .13, fleur: .082 },
      flo: [1, 2], duree: 1.4, fruits: 3.2, preuveFlo: 'source',
      ecole: 'Ses fleurs se serrent en boule au-dessus des feuilles, alors que celles du mahot rouge pendent. Regarde le bout de la feuille : elle a souvent trois petites pointes.',
      mesures: [m('Hauteur', '8 à 20 m (Mascarin), jusqu\'à 10 m (base Dombeya)', 'source', 'cbnm', '8 m'), m('Feuille', '6 à 18 cm sur 7 à 19 cm, base en cœur, bout à trois pointes', 'source', 'cbnm', '15 sur 13 cm'), m('Queue de la feuille', '5 à 17 cm', 'source', 'cbnm', '10 cm'), m('Nervures', '7 à 9 à la base, ou plus', 'source', 'domCil', '9'), m('Fleurs', '10 à 30 en boule dressée', 'source', 'domCil', '20'), m('Pétales', '5, longs de 8 à 10 mm, blancs à rose pâle', 'source', 'cbnm', '5, longs de 9,8 mm'), m('Étamines', 'environ 15, roses', 'source', 'cbnm', '15'), m('Floraison', 'janvier et février', 'source', 'domCil'), m('Altitude', '400 à 1 600 m', 'source', 'domCil')],
      valider: ['Rareté : préoccupation mineure selon Mascarin, rare selon la base Dombeya', 'Longueur du pédoncule : 6 cm, relevé sur photo', 'Le modèle montre un pied mâle'], sources: ['cbnm', 'domCil', 'rando', 'inat'],
      c: { seve: 430, T: 12, tiges: 1, ouv: 0, uc: .76, declin: .85, en: .085, disp: 'spirale', ang: 1.02, angLat: .78, lat: 3, pLat: .66, haut: .22, photo: .60, jit: .12, seuil: .24, R: 3.0, k: .5, vie: 2.5, term: 0, pFlo: .44, axN: 2, axPend: -.55, florif: 5, eps: 2.15, bout: .0042, bois: '#a0968a', rameau: '#8c9356', ecorce: 'commun.lisse', chl: 30, car: 9, ant: 0, antV: 4, incl: .40, rug: .62, dessous: [1.18, .03], fut: .14 } },
    { id: 'petit-mahot', lot: 2, nom: 'Petit mahot', latin: 'Dombeya ficulnea', famille: 'Malvacées', statut: 'Endémique de La Réunion', type: 'arbre en dôme', H: 8.8, aire: 58e-4, vueFleur: .30, oeil: [.030, .115], organe: { feuille: .085, fleur: .052 }, variante: 'rose',
      flo: [4, 5, 6, 7, 8, 9], duree: 1.8, fruits: 3, preuveFlo: 'source',
      ecole: 'Selon le pied, ses fleurs sont blanches au cœur roux, ou roses au cœur rouge : change la graine pour voir les deux. Le dessous de ses feuilles est roux et doux comme du velours. C\'est un des emblèmes du Parc national.',
      mesures: [m('Hauteur', '8 à 12 m', 'source', 'domFic', '8,2 m'), m('Feuille', 'la plus petite des mahots, presque ronde, base en cœur, bout arrondi', 'source', 'domFic', '8,6 sur 8,2 cm'), m('Nervures', '5 à 7 à la base', 'source', 'domFic', '7'), m('Queue de la feuille', '1 à 7 cm', 'source', 'domFic', '3,4 cm'), m('Fleurs', '3 à 30 en boule, souvent 15 à 20', 'source', 'domFic', '14'), m('Couleur des fleurs', 'blanches ou roses', 'source', 'domFic', 'une couleur par pied'), m('Capsule', '4 à 6 mm', 'source', 'domFic', '5,8 mm'), m('Écorce', 'lisse, à bandes blanches en travers', 'source', 'ptr', 'lisse à bandes'), m('Floraison', 'd\'avril à septembre', 'source', 'domFic'), m('Altitude', '600 à 2 000 m', 'source', 'domFic')],
      valider: ['Taille du limbe : 8,5 cm, relevée sur photo', 'La page de Randopitons ne nomme pas de « petit mahot » : ce nom vient de Pl@ntNet et de la base Dombeya', 'Une couleur par pied : à confirmer'], sources: ['domFic', 'cbnm', 'ptr', 'parc', 'inat'],
      c: { dome: 7, seve: 640, T: 12, tiges: 1, ouv: 0, uc: .86, declin: .86, en: .066, disp: 'spirale', ang: 1.0, angLat: .82, lat: 3, pLat: .68, haut: .16, photo: .62, jit: .18, seuil: .22, R: 3.3, k: .5, vie: 2.5, term: 0, pFlo: .46, axN: 2, axPend: -.45, florif: 5, eps: 2.15, bout: .0036, bois: '#97897a', rameau: '#94693c', ecorce: 'commun.lisse', chl: 40, car: 9, ant: 0, antV: 2, jeune: 1.4, incl: .40, rug: .78, dessous: [1, 0], dos: ['#b98a55', .82], fut: .10 } },
    { id: 'joli-coeur', lot: 2, nom: 'Joli cœur', latin: 'Pittosporum senacia', famille: 'Pittosporacées', statut: 'Indigène des Mascareignes, de Madagascar et des Seychelles', type: 'petit arbre', H: 5.0, aire: 22e-4, vueFleur: .75, oeil: [.030, .125], organe: { feuille: .110, fleur: .045 },
      flo: [10, 11, 12, 1, 2, 3], duree: 1.8, fruits: 3.6, preuveFlo: 'source', danger: 'Plante médicinale, laxative à forte dose : on n\'en prépare pas sans l\'avis d\'un tisaneur, d\'un pharmacien ou d\'un médecin.',
      ecole: 'Froisse une feuille : elle sent la carotte ou la mangue verte. Son fruit orange s\'ouvre en deux, et ses graines rouges collent aux plumes des oiseaux, qui les emportent.',
      mesures: [m('Hauteur', '4 à 8 m', 'source', 'cbnm2', '4,5 m'), m('Feuille', '7 à 15 cm sur 2 à 5 cm, bord ondulé', 'source', 'cbnm2', '10 sur 3,4 cm'), m('Disposition des feuilles', 'alternes, en bouquets au sommet', 'source', 'cbnm2', 'angle d\'or, serrées au bout'), m('Pétales', '5, de 6 à 9,5 mm, blancs puis jaunes', 'source', 'cbnm2', '5, longs de 9,2 mm'), m('Étamines', '5', 'source', 'cbnm2', '5'), m('Fruit', '5 à 10 mm, orange, s\'ouvre en deux, 4 à 10 graines rouges et collantes', 'source', 'cbnm2', '10 mm, 8 graines'), m('Floraison', 'd\'octobre à mars', 'source', 'parc'), m('Fructification', 'de mars à juin', 'source', 'parc')],
      valider: ['Nombre de fleurs par bouquet : 14 au modèle, relevé sur photo', 'Graines emportées par les oiseaux : à confirmer pour La Réunion'], sources: ['cbnm2', 'parc', 'ptr', 'rando', 'commons', 'inat'],
      c: { dome: 7, seve: 480, T: 12, tiges: 1, ouv: 0, uc: .50, declin: .88, en: .028, disp: 'spirale', bouquet: 2.0, ang: 1.0, angLat: .76, lat: 3, pLat: .68, haut: .14, photo: .58, jit: .13, seuil: .20, R: 1.7, k: .5, vie: 2.9, term: 1, pFlo: .52, florif: 5, eps: 2.2, bout: .0026, bois: '#b0a590', rameau: '#9c9a62', ecorce: 'commun.lisse', chl: 38, car: 10, ant: 0, antV: 1, incl: .30, rug: .34, dessous: [1.30, .035], fut: .10 } },
    { id: 'change-ecorce', lot: 2, nom: 'Change écorce', latin: 'Aphloia theiformis', famille: 'Aphloiacées', statut: 'Indigène, seule espèce de sa famille', type: 'petit arbre', H: 5.8, aire: 13.4e-4, vueFleur: .25, oeil: [.016, .070], organe: { feuille: .071, fleur: .026 },
      flo: [10, 11], duree: 1.6, fruits: 4.5, fanee: .6, preuveFlo: 'source', danger: 'Plante médicinale : on n\'en prépare pas sans l\'avis d\'un tisaneur, d\'un pharmacien ou d\'un médecin.',
      ecole: 'Son écorce s\'enroule et tombe en plaques ; dessous, le tronc est lisse et roux. Sa fleur n\'a pas de pétales : ce sont ses dizaines d\'étamines qui font la houppe.',
      mesures: [m('Hauteur', '3 à 15 m', 'source', 'cbnm', '4,6 m'), m('Feuille', '3 à 8 cm sur 1,2 à 4,5 cm, finement dentée', 'source', 'cbnm', '6,6 sur 2,9 cm'), m('Disposition des feuilles', 'alternes, souvent sur deux rangs', 'source', 'cbnm', 'deux rangs'), m('Sépales', '5 ou 6, de 5 à 6 mm ; pas de pétales', 'source', 'cbnm', '5, longs de 5,2 mm'), m('Étamines', 'très nombreuses, 4 à 6 mm', 'source', 'cbnm', '76, longues de 5 à 7 mm'), m('Fruit', 'baie blanche de 6 à 8 mm, 8 à 12 graines', 'source', 'cbnm', '8 mm'), m('Écorce', 'brune, tombe en plaques, plus claire dessous', 'source', 'cirAph', 'plaques qui s\'enroulent'), m('Floraison', 'octobre et novembre', 'source', 'parc'), m('Altitude', 'du bord de mer à 2 000 m', 'source', 'cirAph')],
      valider: ['Mois de floraison : octobre et novembre selon le Parc national, avril à juillet selon Pl@ntTreeRun ; le modèle suit le Parc', 'En zone sèche, les feuilles du jeune plant sont petites et très découpées : le modèle ne les montre pas'], sources: ['cbnm', 'parc', 'cirAph', 'ptr', 'rando', 'commons', 'inat'],
      c: { dome: 7, seve: 1000, T: 12, tiges: 1, ouv: 0, uc: .44, declin: .88, en: .034, disp: 'rangs', ang: 1.10, angLat: .84, lat: 3, pLat: .68, haut: .12, photo: .60, jit: .15, seuil: .20, R: 2.0, k: .5, vie: 2.6, term: 0, pFlo: .42, axN: 3, axPend: .10, axLong: 10, florif: 5, eps: 2.2, bout: .0020, bois: '#a18671', rameau: '#b0724a', ecorce: 'commun.pele', chl: 36, car: 9, ant: 0, antJ: 5, antV: 5, incl: .65, rug: .38, dessous: [1.30, .03], fut: .12 } }
  ];
  var PAR = {}; ESPECES.forEach(function (e) { PAR[e.id] = e; });

  /* ---------- outils ---------- */
  function alea(n) { var a = (n * 2654435761) >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hach(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  var lisse = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, borne = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function crx(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function plus(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function tourner(v, u, a) { var c = Math.cos(a), s = Math.sin(a), w = crx(u, v), d = dot(u, v) * (1 - c); return [v[0] * c + w[0] * s + u[0] * d, v[1] * c + w[1] * s + u[1] * d, v[2] * c + w[2] * s + u[2] * d]; }
  function perp(d) { return norm(crx(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); }
  function lin(h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); }

  /* couleur d'une feuille selon ses pigments : la lumière traverse deux fois la feuille, chaque pigment en retient une part (Beer-Lambert).
     chl et car en microgrammes par cm2 ; ant et brun sans unité. Coefficients sur trois couleurs : repères, réglés sur l'allure des feuilles vertes, jaunes et rouges. */
  function couleur(chl, car, ant, brun) {
    var kC = [.0270, .0122, .0480], kK = [0, .0110, .150], kA = [.004, .115, .060], kB = [.42, 1.05, 2.0], o = [];
    for (var i = 0; i < 3; i++) o.push([.70, .68, .50][i] * Math.exp(-2 * (kC[i] * chl + kK[i] * car + kA[i] * ant + kB[i] * brun)) + [.016, .020, .012][i]);
    return o;
  }

  /* ---------- la plante ligneuse : une unité de croissance (UC) par bourgeon et par pas ---------- */
  function simuler(E, graine) {
    var c = E.c, R = alea(graine * 7919 + E.id.length * 101 + E.id.charCodeAt(0)), U = [], T = c.T, H = E.H, mail = Math.max(H, c.R * 2) / 26, n = 40, G = new Float32Array(n * n * n), ox = -n * mail / 2, oy = -2 * mail, prof = 13;
    var cell = function (p) { var x = Math.floor((p[0] - ox) / mail), y = Math.floor((p[1] - oy) / mail), z = Math.floor((p[2] - ox) / mail); return x < 0 || y < 0 || z < 0 || x >= n || y >= n || z >= n ? -1 : (y * n + z) * n + x; };
    var lum = function (p) { var i = cell(p); return i < 0 ? 1 : Math.exp(-c.k * G[i]); };
    var surfF = aireFeuille(E), parN = c.disp === 'croisee' ? 2 : 1, div = c.disp === 'croisee' ? PI / 2 : c.disp === 'rangs' ? PI : OR;
    function ombrer(t) {   /* surface de feuilles traversée par la lumière avant d'arriver dans chaque case */
      G.fill(0);
      U.forEach(function (u) {
        if (u.mort <= t || t - u.n > c.vie) return; var p = plus(u.a, u.d, u.L / 2), x = Math.floor((p[0] - ox) / mail), y = Math.floor((p[1] - oy) / mail), z = Math.floor((p[2] - ox) / mail), S = u.nn * parN * surfF;
        for (var q = 0; q < prof; q++) { var yy = y - q; if (yy < 0) break; var r = Math.ceil(q / 3), f = S / ((2 * r + 1) * (2 * r + 1) * mail * mail) * (q ? 1 : .5); if (yy >= n) continue; for (var i = -r; i <= r; i++) for (var j = -r; j <= r; j++) { var X = x + i, Z = z + j; if (X >= 0 && Z >= 0 && X < n && Z < n) G[(yy * n + Z) * n + X] += f; } }
      });
    }
    function naitre(par, a, d, ref, az, ordre, t, vig) {
      var I = lum(plus(a, d, mail)), haut = borne((H * 1.02 - a[1]) / (H * .22), .12, 1), large = borne((c.R * 1.05 - Math.hypot(a[0], a[2])) / (c.R * .35), .15, 1), L = c.uc * Math.pow(c.declin, ordre) * (.60 + .40 * I) * (.86 + .28 * R()) * Math.min(haut, ordre || c.tiges > 1 ? large : 1) * vig, nn = Math.max(2, Math.round(L / c.en)); L = nn * c.en;
      var gr = [0, 0, 0]; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (e) { var l = lum(plus(a, e, mail * 1.5)); gr = plus(gr, e, l); });
      var tronc = ordre === 0 && c.tiges === 1, d2 = norm(plus(plus(plus(d, gr, c.photo * (tronc ? .12 : .5)), [0, 1, 0], tronc ? .5 : c.haut), [R() - .5, (R() - .5) * .6, R() - .5], c.jit * 2)); ref = norm(plus(ref, d2, -dot(ref, d2)));
      var u = { i: U.length, p: par, a: a, d: d2, L: L, nn: nn, ref: ref, az: az, o: ordre, n: t, mort: 99, I: I, fl: false, bout: true, v: vig }; u.b = plus(a, d2, L); U.push(u); return u;
    }
    for (var s = 0; s < c.tiges; s++) { var a = s * OR + R(), o = c.tiges > 1 ? c.ouv * (.35 + .65 * Math.sqrt((s + .4) / c.tiges)) : .03; naitre(-1, [Math.sin(a) * .02 * (c.tiges > 1 ? 1 : 0), 0, Math.cos(a) * .02 * (c.tiges > 1 ? 1 : 0)], norm([Math.sin(a) * o, 1, Math.cos(a) * o]), perp([0, 1, 0]), R() * 6, 0, s < 2 ? 0 : 1 + (s > 3 ? 1 : 0), 1); }
    for (var t = 1; t < T; t++) {
      ombrer(t); var N = U.length, cand = [], seve = Math.max(3, Math.round(c.seve * Math.pow((t + 1) / T, 1.7)));
      for (var i = 0; i < N; i++) {
        var u = U[i]; if (u.mort <= t || u.n > t - 1) continue; var I = lum(plus(u.b, u.d, mail * .5));
        if (u.n === t - 1) {   /* la pousse de l'an passé : elle fleurit au bout, ou continue, et donne des branches près du sommet */
          if (c.term && t >= c.florif && I > .32 && R() < c.pFlo) { u.fl = true; u.bout = false; }
          if (u.o < 7) for (var j = 0; j < c.lat; j++) {
            var nd = u.nn - 1 - j * (parN === 2 ? 1 : 2) - (u.fl ? 0 : 1) - (u.o === 0 && c.tiges === 1 ? Math.floor(R() * 3) : 0); if (nd < 0) break; var chance = c.pLat * (.35 + .65 * I) * (u.fl && j === 0 ? 1.5 : 1);
            for (var k = 0; k < (parN === 2 && j === 0 ? 2 : 1); k++) if (R() < chance && I > c.seuil) { var az = u.az + nd * div + k * PI, e = tourner(u.ref, u.d, az), an = c.angLat * (.85 + .3 * R()), dl = norm(plus([u.d[0] * Math.cos(an), u.d[1] * Math.cos(an), u.d[2] * Math.cos(an)], e, Math.sin(an))); cand.push([Math.sqrt(I) * (.30 + .70 * R()), i, plus(u.a, u.d, (nd + .5) * c.en), dl, perp(dl), R() * 6, u.o + 1]); }
          }
        }
        if (u.bout && I > c.seuil && !(c.dome && u.o === 0 && t > c.dome)) {   /* dome : le tronc s'arrête, les branches prennent le relais */
           u.bout = false; cand.push([(u.o === 0 && c.tiges === 1 ? 2 : 1.12) * Math.sqrt(I) * (.30 + .70 * R()), i, u.b, u.d, u.ref, u.az + u.nn * div, u.o]); }
      }
      cand.sort(function (a, b) { return b[0] - a[0]; }).slice(0, seve).forEach(function (q) { naitre(q[1], q[2], q[3], q[4], q[5], q[6], t, 1); });   /* la sève ne suffit pas pour tous : les bourgeons les mieux éclairés poussent d'abord */
      /* élagage naturel : une branche qui n'a rien fait pousser depuis deux pas meurt ; le bas du tronc se dégage */
      var der = U.map(function (u) { return u.mort <= t ? -9 : u.n; }); for (i = U.length - 1; i >= 0; i--) if (U[i].p >= 0) der[U[i].p] = Math.max(der[U[i].p], der[i]);
      for (i = 0; i < U.length; i++) { u = U[i]; if (u.mort <= t) continue; var pm = u.p >= 0 && U[u.p].mort <= t, bas = c.fut && u.o === 1 && U[u.p] && U[u.p].o === 0 && u.a[1] < c.fut * H * Math.min(1, t / T * 1.3) && t - u.n > 2; if (pm || bas || (u.o > 0 && t - der[i] > 2.5)) u.mort = t; }
    }
    return { U: U, T: T, div: div, parN: parN };
  }
  function aireFeuille(E) { return E.aire || { 'fleur-jaune': 1.5e-4, 'ambaville': .85e-4, 'mahot-rouge': 95e-4, 'petit-tamarin': 12e-4, 'petit-rempart': 5.2e-4, 'losto-cafe': 19e-4, 'calanthe': 165e-4, 'longose-jaune': 240e-4 }[E.id]; }

  /* matrice d'un organe : axe de l'organe sur y, dessus de la feuille sur z, échelle k ; rangée comme three.js (par colonnes) */
  function matrice(L, p, y, z, k) { y = norm(y); z = plus(z, y, -dot(z, y)); if (Math.hypot(z[0], z[1], z[2]) < 1e-4) z = perp(y); z = norm(z); var x = crx(y, z); L.push(x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, p[0], p[1], p[2], 1); }
  function Plan() { this.o = {}; this.surface = 0; this.fleurs = 0; this.ouvertes = 0; this.feuilles = 0; this.haut = 0; this.large = 0; this.vedettes = {}; }
  Plan.prototype.pose = function (nom, p, y, z, k, c, bout) { var l = this.o[nom] || (this.o[nom] = { m: [], c: [], a: [], n: 0 }); matrice(l.m, p, y, z, k); l.c.push(c[0], c[1], c[2]); l.a.push(bout == null ? 1 : bout, hach(p[0] * 91 + l.n, p[1] * 57 + p[2] * 33)); l.n++; };
  Plan.prototype.tronc = function (nom, a, b, r0, r1, c, roulis) { var d = plus(b, a, -1), L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-5) return; d = norm(d); var l = this.o[nom] || (this.o[nom] = { m: [], c: [], a: [], n: 0 }), z = roulis ? tourner(perp(d), d, roulis) : perp(d), x = crx(d, z), e = Math.min(r0 * .35, L * .2); L += 2 * e; l.m.push(x[0] * r0, x[1] * r0, x[2] * r0, 0, d[0] * L, d[1] * L, d[2] * L, 0, z[0] * r0, z[1] * r0, z[2] * r0, 0, a[0] - d[0] * e, a[1] - d[1] * e, a[2] - d[2] * e, 1); l.c.push(c[0], c[1], c[2]); l.a.push(r1 / r0, 0); l.n++; if (b[1] > this.haut) this.haut = b[1]; this.large = Math.max(this.large, Math.hypot(b[0], b[2])); };
  /* une fleur connaît son mois : bouton, fleur ouverte, fleur sèche, fruit, puis rien */
  function stade(E, h1, h2, mois) { var t0 = E.flo[Math.floor(h1 * E.flo.length) % E.flo.length] + h2 * .98, du = E.duree || 1.25, d = (((mois - t0) % 12) + 18) % 12 - 6 + (du - 1.25) / 2; if (d < -1.3) return null; if (d < -.45) return ['bouton', .45 + .55 * lisse((d + 1.3) / .85)]; d -= du - .45; if (d < 0) return ['fleur', 1]; if (E.fanee && d < E.fanee) return ['fanee', 1]; if (d < E.fruits) return ['fruit', .55 + .45 * lisse(d / 1.1)]; return null; }
  function teinteFeuille(E, a, vie, h, I) {
    var c = E.c, chl = c.chl * (.30 + .70 * lisse(a / (.75 * (c.jeune || 1)))) * (.86 + .28 * h) * (1.05 - .18 * (I == null ? .6 : I)), car = c.car, ant = (c.antJ || 0) * (1 - lisse(a / .55)) + (c.ant || 0), brun = 0, f = (vie - a);
    if (f < .22) { var s = 1 - f / .22; chl *= 1 - .92 * lisse(s * 1.4); ant += (c.antV || 0) * s; brun = .30 * lisse(s * 1.8 - .8); } return couleur(chl, car, ant, brun);
  }
  /* bouquet : les feuilles se serrent vers le bout de la pousse, au lieu d'être espacées régulièrement */
  function rang(c, x, L) { return c.bouquet ? L * (1 - Math.pow(1 - x, c.bouquet)) : L * x; }
  function planLigneux(E, sim, tt, mois, graine) {
    var P = new Plan(), c = E.c, U = sim.U, n = U.length, r = new Float32Array(n), vit = [], i, j, k, u, brun = lin(c.bois), vert = lin(c.rameau), aire = aireFeuille(E), ex = c.eps;
    for (i = 0; i < n; i++) { u = U[i]; vit[i] = u.n < tt && u.mort > tt && (u.p < 0 || vit[u.p]); }
    for (i = n - 1; i >= 0; i--) { if (!vit[i]) continue; u = U[i]; r[i] = Math.pow(r[i] + Math.pow(c.bout, ex) * (1 + .35 * Math.max(0, tt - u.n - 1)), 1 / ex); if (u.p >= 0) r[u.p] += Math.pow(r[i], ex); }
    /* r[u.p] cumule r^e des enfants : règle de Léonard de Vinci */
    var fin = new Float32Array(n); for (i = 0; i < n; i++) if (vit[i] && U[i].p >= 0 && U[i].o === U[U[i].p].o) fin[U[i].p] = Math.max(fin[U[i].p], r[i]);
    for (i = 0; i < n; i++) {
      if (!vit[i]) continue; u = U[i]; var g1 = lisse((tt - u.n) / .85), L = u.L * g1, b = plus(u.a, u.d, L), rb = fin[i] || c.bout * .9, ag = tt - u.n, jeune = ag < 1.6, col = jeune ? vert : brun, q = lisse((ag - 1) / 1.2), nu = .82 + .36 * hach(i, 3); col = [0, 1, 2].map(function (w) { return (vert[w] * (1 - q) + brun[w] * q) * nu; });
      var ec = c.ecorce || 'commun.bois', pel = ec === 'commun.pele'; if (pel && r[i] < .008) ec = 'commun.lisse';
      P.tronc(jeune ? 'commun.tige' : ec, u.a, b, Math.max(r[i], rb), fin[i] || u.fl ? rb : rb * .30, col, pel ? 6.28 * hach(i, 5) : 0); var w = c.trois && hach(i, 12) < c.trois ? 3 : sim.parN, dv = w === 3 ? PI / 3 : sim.div;   /* w : feuilles par nœud (deux en face, ou trois en couronne) */
      if (ag < c.vie + .5) for (j = 0; j < u.nn; j++) {
        var na = borne(ag / .55 - .75 * j / u.nn, 0, 1); if (na <= 0) break; var vie = c.vie * (.80 + .40 * hach(i * 3.1, j)), aF = ag * 1.0 - .25 * j / u.nn; if (aF > vie) continue; var p = plus(u.a, u.d, rang(c, (j + .5) / u.nn, L)), taille = lisse(na * 1.15) * (.80 + .36 * Math.sin(PI * (j + 1.2) / (u.nn + 1.6))) * (1.10 - .22 * u.I) * (.92 + .16 * hach(j, i));
        for (k = 0; k < w; k++) {
          var e = tourner(u.ref, u.d, u.az + j * dv + k * 2 * PI / w), an = c.ang * (.80 + .20 * na) * (.92 + .16 * hach(i + k, j * 7)), y = norm(plus([u.d[0] * Math.cos(an), u.d[1] * Math.cos(an), u.d[2] * Math.cos(an)], e, Math.sin(an))), z = norm(plus(plus(u.d, y, -dot(u.d, y)), [0, 1, 0], c.incl * 1.6));   /* le dessus se tourne vers le ciel */
          P.pose(E.id + '.feuille', plus(p, e, rb * .7), y, z, taille, teinteFeuille(E, aF, vie, hach(i, j + k * 31), u.I)); P.surface += aire * taille * taille; P.feuilles++;
        }
      }
      if (tt < c.florif) continue; var lumi = u.I > .30;
      if (u.fl && ag > .8 && ag < 2.3) fleurir(plus(b, u.d, -.001), norm(plus(u.d, [0, 1, 0], .35)), u.ref, i, 0);
      if (!c.term && lumi && ag > .55 && ag < 1.5) for (j = 0; j < c.axN; j++) if (hach(i * 1.7, j + 11) < c.pFlo) { var nd = Math.max(0, u.nn - 1 - Math.floor(hach(i, j + 5) * Math.min(c.axLong || 5, u.nn))), e2 = tourner(u.ref, u.d, u.az + nd * sim.div), d2 = norm(plus(norm(plus(u.d, e2, 1.1)), [0, -1, 0], c.axPend * 2)); fleurir(plus(plus(u.a, u.d, c.bouquet ? rang(c, (nd + .55) / u.nn, L) : (nd + .55) * c.en), e2, rb), d2, e2, i, j + 1); }
    }
    function fleurir(p, y, z, i, j) { var s = stade(E, hach(i * 2.3, j + .5), hach(i, j + 8.1), mois); P.fleurs++; if (!s) return; if (s[0] === 'fleur') P.ouvertes++; P.pose(E.id + '.' + (s[0] === 'fleur' && E.variante && graine % 2 === 0 ? E.variante : s[0]), p, y, z, s[1] * (.92 + .16 * hach(i, j + 2)), [1, 1, 1]); }
    /* feuilles tombées : elles ont fini leur vie, elles sèchent au pied */
    var nT = Math.round(borne(P.feuilles * .02, 0, 70) * lisse((tt - 2.5) / 3)), Rf = Math.max(.25, P.large);
    for (i = 0; i < nT; i++) { var ra = Rf * Math.sqrt(hach(i, 71)) * 1.05, an2 = i * OR, s2 = hach(i, 72); P.pose(E.id + '.feuille', [Math.sin(an2) * ra, .006 + .004 * s2, Math.cos(an2) * ra], [Math.cos(i * 2.2), .04, Math.sin(i * 2.2)], [(.5 - s2) * .5, 1, (.5 - hach(i, 9)) * .5], .9, couleur(1 + 3 * s2, 5, (c.antV || 0) * .5, .30 + .5 * hach(i, 73))); }
    P.pied = Math.exp(-c.k * P.surface / Math.max(.01, PI * P.large * P.large)); return P;
  }
  /* herbes : chaque tige a son âge ; les plus anciennes au centre */
  function planHerbe(E, graine, a, mois) {
    var P = new Plan(), c = E.c, R = alea(graine * 31 + 5), i, j, vert = lin(c.rameau), aire = aireFeuille(E);
    if (c.herbe === 'rosette') {
      for (i = 0; i < c.pieds; i++) {
        var az0 = R() * 6.28, d0 = i ? .13 + .05 * R() : 0, an = i * 2.4 + R(), b0 = [Math.sin(an) * d0, 0, Math.cos(an) * d0], dec = i * .16, f = lisse((a - dec) / (.62)); if (f <= .02) continue; P.tronc('commun.tige', plus(b0, [0, 1, 0], -.01), plus(b0, [0, 1, 0], .035 * f), .011 * f, .008 * f, [vert[0] * 1.2, vert[1] * 1.1, vert[2]]);
        for (j = 0; j < c.feuilles; j++) { var fj = lisse((a - dec) / .62 * 1.5 - j * .12), az = az0 + j * 2.45 + .2 * R(), ec = .30 + .13 * j / c.feuilles + .16 * R(), y = [Math.sin(az) * Math.sin(ec), Math.cos(ec), Math.cos(az) * Math.sin(ec)], k = fj * (.80 + .24 * R()) * (i ? .88 : 1); if (k < .03) continue; P.pose(E.id + '.feuille', plus(b0, [0, .02 * f, 0], 1), y, [-Math.sin(az) * Math.cos(ec), Math.sin(ec), -Math.cos(az) * Math.cos(ec)], k, teinteFeuille(E, fj * 1.2, j === 0 && i === 0 ? 1.32 : 9, R(), .5)); P.surface += aire * k * k; P.feuilles++; P.large = Math.max(P.large, d0 + .26 * k); P.haut = Math.max(P.haut, .26 * k); }
        var h1 = (i + .5) / c.pieds, h2 = R(), la = az0 + 1.1; if (a - dec > .66) { var s = stade(E, h1, h2, mois); P.fleurs++; if (s) { if (s[0] === 'fleur') P.ouvertes++; var kk = s[1] * (1.12 + .16 * R()) * (i ? .92 : 1.08); P.pose(E.id + '.' + s[0], plus(b0, [0, .02, 0], 1), norm([Math.sin(la) * .10, 1, Math.cos(la) * .10]), [Math.sin(la), 0, Math.cos(la)], kk, [1, 1, 1]); P.haut = Math.max(P.haut, .02 + .46 * kk); } }
      }
      P.pied = Math.exp(-.5 * P.surface / Math.max(.01, PI * P.large * P.large)); return P;
    }
    /* longose : rhizome qui avance et se divise, tiges de feuilles sur deux rangs, épi au sommet */
    var tip = [[0, .002, 0]], dir = [[1, 0, .2]], av = null;
    for (i = 0; i < c.pieds; i++) {
      var br = i % 3 === 2 ? 1 : 0, src = tip[Math.max(0, tip.length - 1 - br)], dd = norm(tourner(dir[Math.max(0, dir.length - 1 - br)], [0, 1, 0], (br ? 1.1 : .5) * (R() - .5) * 2)), bb = plus(src, dd, i ? .085 + .05 * R() : 0); bb = [bb[0], .002, bb[2]]; tip.push(bb); dir.push(dd); var dec2 = i * .062, vie2 = a - dec2, HT = 1.45 + .32 * R(), az1 = R() * 6.28, pen = .16 + .34 * R(), azp = Math.atan2(bb[0], bb[2]) + (R() - .5), h3 = R(), h4 = R(), rr = R(); if (vie2 <= .01) continue; if (i) P.tronc('commun.bois', src, bb, .016, .015, [.36, .24, .12]);
      var ft = lisse(vie2 / .45), Ht = HT * ft, m2 = 9, prev = bb, dt = [0, 1, 0], pts = [bb]; for (j = 0; j < m2; j++) { var w = (j + 1) / m2, inc = pen * w * w * 2.2; dt = norm([Math.sin(azp) * inc, 1, Math.cos(azp) * inc]); var nx = plus(prev, dt, Ht / m2); P.tronc('commun.tige', prev, nx, .0115 * (1.12 - .55 * (w - 1 / m2)) * (.5 + .5 * ft), .0115 * (1.12 - .55 * w) * (.5 + .5 * ft), [vert[0] * (1.15 - .2 * w), vert[1], vert[2]]); prev = nx; pts.push(nx); }
      for (j = 0; j < c.feuilles; j++) { var u1 = .26 + .72 * (j + .5) / c.feuilles, fj2 = lisse(vie2 / .45 * 1.7 - u1 * .75), pj = u1 * m2, q0 = Math.floor(pj), pp = plus(pts[q0], plus(pts[Math.min(m2, q0 + 1)], pts[q0], -1), pj - q0), az2 = az1 + j * PI + .10 * (R() - .5), e3 = 1.02 - .34 * u1 + .10 * R(), k3 = fj2 * (.74 + .42 * Math.sin(PI * borne(u1 * 1.02 - .04, 0, 1))) * (.92 + .16 * R()); if (k3 < .03) continue; var y3 = [Math.sin(az2) * Math.sin(e3), Math.cos(e3), Math.cos(az2) * Math.sin(e3)]; P.pose(E.id + '.feuille', pp, y3, [-Math.sin(az2) * Math.cos(e3), Math.sin(e3), -Math.cos(az2) * Math.cos(e3)], k3, teinteFeuille(E, fj2 * 1.3, j === 0 && i < 2 ? 1.42 : 9, R(), .5)); P.surface += aire * k3 * k3; P.feuilles++; P.large = Math.max(P.large, Math.hypot(pp[0], pp[2]) + .25 * k3); }
      if (vie2 > .42 && rr < .80) { var s4 = stade(E, h3, h4, mois); P.fleurs++; if (s4) { if (s4[0] === 'fleur') P.ouvertes++; P.pose(E.id + '.' + s4[0], pts[m2], norm(plus(dt, [0, 1, 0], .8)), [Math.sin(az1), 0, Math.cos(az1)], s4[1] * (.92 + .20 * hach(i, 4)), [1, 1, 1]); P.haut = Math.max(P.haut, pts[m2][1] + .3); } }
    }
    P.pied = Math.exp(-.5 * P.surface / Math.max(.01, PI * P.large * P.large)); return P;
  }
  var cache = {};
  function etape(age) { return age < .035 ? 'Graine' : age < .10 ? 'Plantule' : age < .42 ? 'Jeune plant' : age < .62 ? 'Premières fleurs' : age < .9 ? 'Grande' : 'Adulte'; }
  /** plan('fleur-jaune', { graine, age: 0 à 1, mois: 1 à 12,99 }) : la liste des organes, leur place et leur couleur, sans aucune image */
  function plan(id, o) {
    var E = PAR[id]; if (!E) throw new Error('plante inconnue : ' + id); o = o || {}; var gr = o.graine || 1, age = o.age == null ? 1 : borne(o.age, 0, 1), mois = o.mois || E.flo[0] + .5, P, cle = id + ':' + gr;
    if (age < .10) {   /* la graine, puis la plantule */
      P = new Plan(); var h = Math.max(.012, Math.min(.05, (E.organe.feuille || .03) * .7)), f = lisse((age - .03) / .07);
      if (age < .05) P.pose('commun.graine', [0, h * .10, 0], [1, .25, .3], [0, 1, 0], h * .16, [1, 1, 1]); if (age >= .03 && E.c.herbe) { for (var w = 0; w < 2; w++) P.pose(E.id + '.feuille', [0, 0, 0], [w ? .30 : -.22, 1, .08], [w ? -1 : 1, .3, .2], h * (.10 + (w ? .75 : 1) * f) * .8 / E.organe.feuille, teinteFeuille(E, .5, 9, .5, .5)); P.feuilles = 2; }
      else if (age >= .03) { P.pose('commun.plantule', [0, 0, 0], [0, 1, 0], [0, 0, 1], h * (.08 + .92 * f), [1, 1, 1]); P.feuilles = 2; } P.haut = h * (.15 + f); P.large = h * .6; P.pied = 1; P.mini = true;
    } else if (E.c.herbe) P = planHerbe(E, gr, (age - .10) / .90 * 1.18, mois);
    else { var sim = cache[cle]; if (!sim) { var ks = Object.keys(cache); if (ks.length > 12) delete cache[ks[0]]; sim = cache[cle] = simuler(E, gr); } P = planLigneux(E, sim, .55 + (age - .10) / .90 * (sim.T - .55), mois, gr); }
    P.id = id; P.age = age; P.mois = mois; P.etape = etape(age); P.lai = P.surface / Math.max(1e-4, PI * P.large * P.large); return P;
  }
  function phrase(id, mois) { var E = PAR[id], n = Math.floor(mois), o = E.flo.indexOf(n) >= 0; return (o ? 'En ' + MOIS[n - 1] + ', la plante fleurit' : 'En ' + MOIS[n - 1] + ', la plante n\'est pas en fleur') + (E.preuveFlo === 'source' ? '.' : ' (mois à confirmer).'); }

  /* ---------- l'image ---------- */
  var VENT = 'uniform float kwT, kwV, kwH, kwP;\nattribute vec2 kwA;\nvec3 kwVent(vec3 p){ float h=clamp(p.y/kwH,0.,1.4), a=kwV*h*h*kwH*.050, w=6.2832*(.34+.55/sqrt(kwH+.3)); float s=sin(kwT*w+p.x*.7+p.z*.5), s2=sin(kwT*w*2.63+p.x*2.9-p.z*2.1); return vec3((.55+.45*s)*a+s2*a*.22, -a*a*.35/kwH, (s*.32+s2*.24)*a); }\n';
  function vertex(sh, bois) {
    sh.vertexShader = VENT + sh.vertexShader.replace('#include <begin_vertex>', bois ? 'vec3 transformed = vec3(position); transformed.xz *= mix(1., kwA.x, clamp(position.y,0.,1.));' :
      'vec3 transformed = vec3(position); { float b = kwV*.42*sin(kwT*(4.5+4.*kwA.y)+kwA.y*43.) + kwP*(.16+.10*kwA.y), c=cos(b), s=sin(b); transformed.yz = mat2(c,-s,s,c)*transformed.yz; }')
      .replace('#include <project_vertex>', 'vec4 mvPosition = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix*mvPosition;\n#endif\nmvPosition.xyz += kwVent(mvPosition.xyz);\nmvPosition = modelViewMatrix*mvPosition;\ngl_Position = projectionMatrix*mvPosition;')
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\nvec4 worldPosition = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nworldPosition = instanceMatrix*worldPosition;\n#endif\nworldPosition.xyz += kwVent(worldPosition.xyz);\nworldPosition = modelMatrix*worldPosition;\n#endif');
  }
  /** creer({ THREE, scene, organes }) : organes = la scène du fichier du lot de la plante, ou [scène de fleurs-pei.glb, scène de fleurs-pei-2.glb] pour planter dans les deux */
  function creer(o) {
    var T = o.THREE, G = new T.Group(), LOTS, lotE = 0, geo, tex, rel, un = { kwT: { value: 0 }, kwV: { value: .12 }, kwH: { value: 1 }, kwP: { value: 0 } }, mats = {}, M = {}, P = null, E = null, opt = {}, derniere = null, sale = true, loin = o.loin !== false;
    G.name = 'KwFX Fleurs';
    LOTS = [].concat(o.organes).map(function (sc) { var q = { geo: {}, tex: null, rel: null }; sc.updateMatrixWorld(true); sc.traverse(function (x) { if (!x.isMesh) return; q.geo[x.name.replace(/\./g, '')] = x.geometry; if (!q.tex && x.material.map) { q.tex = x.material.map; q.rel = x.material.normalMap; } }); if (q.tex) q.tex.anisotropy = 8; return q; });
    function prendreLot(e) { lotE = Math.min(e.lot || 1, LOTS.length) - 1; geo = LOTS[lotE].geo; tex = LOTS[lotE].tex; rel = LOTS[lotE].rel; } prendreLot({});
    var cleG = function (nom, h) { return (nom + h).replace(/\./g, ''); };
    function matiere(genre, e) {   /* genre : bois, feuille, fleur */
      var k = genre + (genre === 'bois' ? lotE : e.id); if (mats[k]) return mats[k]; var c = e.c, tr = genre === 'feuille' ? 1 : genre === 'fleur' ? .75 : 0;
      var t = new T.MeshStandardMaterial({ map: tex, normalMap: rel, vertexColors: true, roughness: genre === 'feuille' ? c.rug : genre === 'fleur' ? .55 : .88, metalness: 0, side: T.DoubleSide }); t.color.setScalar(2.92); t.normalScale.set(genre === 'bois' ? 1 : .55, genre === 'bois' ? 1 : .55); if (genre === 'fleur') t.color.setRGB(3.0, 2.92, 2.80); if (genre === 'bois') t.color.setScalar(4.1); t.name = 'KwFX Fleurs ' + k;
      var de = genre === 'feuille' ? c.dessous : [1, 0], dc = genre === 'feuille' && c.dos ? lin(c.dos[0]).concat(c.dos[1]) : [0, 0, 0, 0], u2 = { kwTr: { value: tr }, kwD: { value: new T.Vector2(de[0], de[1]) }, kwB: { value: new T.Vector4(dc[0], dc[1], dc[2], dc[3]) } };
      t.onBeforeCompile = function (sh) {
        Object.assign(sh.uniforms, un, u2); vertex(sh, genre === 'bois');
        /* lumière du ciel : entre les feuilles et les pétales elle rebondit et perd son bleu */
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 kd = max( material.diffuseColor, vec3( .002 ) ), ki = reflectedLight.indirectDiffuse / kd; reflectedLight.indirectDiffuse = mix( ki, vec3( dot( ki, vec3( .3333 ) ) ) * vec3( 1.05, 1.02, .93 ), ' + (genre === 'fleur' ? '.85' : '.60') + ' ) * kd; }');
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb*kwD.x + kwD.y, kwB.rgb * (sampledDiffuseColor.g / .342), kwB.a);');
        /* contre-jour : ce que la feuille ne garde pas la traverse ; multiplié par l'ombre portée des autres feuilles, déjà comprise dans directLight.color */
        sh.fragmentShader = 'uniform float kwTr; uniform vec2 kwD; uniform vec4 kwB;\n' + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nvoid RE_Direct_Kw( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n float dos = saturate( dot( - geometryNormal, directLight.direction ) );\n reflectedLight.directDiffuse += dos * kwTr * directLight.color * RECIPROCAL_PI * ( material.diffuseColor * .55 + .22 * sqrt( max( material.diffuseColor, vec3( 0. ) ) ) * vec3( .85, 1., .30 ) * step( .5, kwTr ) * ( kwTr > .9 ? 1. : 0. ) );\n}\n#undef RE_Direct\n#define RE_Direct RE_Direct_Kw');
      };
      t.customProgramCacheKey = function () { return 'kwfleurs2' + genre; }; mats[k] = t; return t;
    }
    var prof = {}; function profondeur(bois) { if (prof[bois]) return prof[bois]; var d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); d.onBeforeCompile = function (sh) { Object.assign(sh.uniforms, un); vertex(sh, bois); }; d.customProgramCacheKey = function () { return 'kwfleursp' + bois; }; return (prof[bois] = d); }
    function lot(cle, nom, h, n, genre) {   /* un InstancedMesh par organe et par finesse, agrandi au besoin */
      var L = M[cle]; if (L && L.cap >= n) return L; if (L) { G.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.dispose(); }
      var s = geo[cleG(nom, h)]; if (!s) throw new Error('organe absent du modèle : ' + nom + '.' + h); var cap = Math.max(8, Math.ceil(n * 1.25)), q = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach(function (a) { if (s.attributes[a]) q.setAttribute(a, s.attributes[a]); }); q.setIndex(s.index); var A = new T.InstancedBufferAttribute(new Float32Array(cap * 2), 2); q.setAttribute('kwA', A); if (!s.boundingSphere) s.computeBoundingSphere(); q.boundingSphere = s.boundingSphere;
      var me = new T.InstancedMesh(q, matiere(genre, E), cap); me.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); me.castShadow = me.receiveShadow = true; me.customDepthMaterial = profondeur(genre === 'bois'); me.frustumCulled = false; me.name = cle; G.add(me); return (M[cle] = { mesh: me, cap: cap, a: A, tri: (s.index ? s.index.count : s.attributes.position.count) / 3 });
    }
    function verser() {
      Object.keys(M).forEach(function (k) { M[k].mesh.count = 0; M[k].mesh.visible = false; });
      Object.keys(P.o).forEach(function (nom) { var l = P.o[nom], ge = /^commun\.(bois|lisse|pele|tige)$/.test(nom) ? 'bois' : /feuille$/.test(nom) ? 'feuille' : 'fleur', L = lot(nom + '.b', nom, '.b', l.n, ge); l.ge = ge; l.f = l.f || Float32Array.from(l.m); L.mesh.instanceMatrix.array.set(l.f); L.mesh.instanceColor.array.set(l.c); L.a.array.set(l.a); L.mesh.count = l.n; L.mesh.visible = l.n > 0; L.mesh.instanceMatrix.needsUpdate = L.mesh.instanceColor.needsUpdate = L.a.needsUpdate = true; l.pres = ''; });
      sale = true;
    }
    /* de près, l'organe fin remplace l'organe léger ; au plus 220 feuilles, 90 rameaux et 14 fleurs à la fois */
    function finesse(cam) {
      var v = cam.position; if (!sale && derniere && Math.hypot(v.x - derniere[0], v.y - derniere[1], v.z - derniere[2]) < .03 * derniere[3]) return; var plusPres = 1e9;
      Object.keys(P.o).forEach(function (nom) {
        var l = P.o[nom], T0 = l.ge === 'feuille' ? E.organe.feuille * 13 : l.ge === 'fleur' ? (nom.indexOf('commun') === 0 ? 1 : E.organe.fleur * 9) : E.organe.feuille * 16, max = l.ge === 'feuille' ? 220 : l.ge === 'fleur' ? 14 : 90, c = [], f = l.f;
        for (var i = 0; i < l.n; i++) { var j = i * 16 + 12, d = Math.hypot(f[j] - v.x + G.position.x, f[j + 1] - v.y + G.position.y, f[j + 2] - v.z + G.position.z); if (d < plusPres) plusPres = d; if (d < T0) c.push([d, i]); }
        c.sort(function (a, b) { return a[0] - b[0]; }); c = c.slice(0, max).map(function (x) { return x[1]; }); var cle = c.slice().sort(function (a, b) { return a - b; }).join(); if (cle === l.pres) return; l.pres = cle; var L = M[nom + '.b'], a = L.mesh.instanceMatrix.array; a.set(f); c.forEach(function (i) { a.fill(0, i * 16, i * 16 + 16); }); L.mesh.instanceMatrix.needsUpdate = true;
        if (!c.length) { if (M[nom + '.h']) { M[nom + '.h'].mesh.count = 0; M[nom + '.h'].mesh.visible = false; } return; } var K = lot(nom + '.h', nom, '.h', max, l.ge); c.forEach(function (i, q) { K.mesh.instanceMatrix.array.set(f.subarray(i * 16, i * 16 + 16), q * 16); for (var w = 0; w < 3; w++) K.mesh.instanceColor.array[q * 3 + w] = l.c[i * 3 + w]; K.a.array[q * 2] = l.a[i * 2]; K.a.array[q * 2 + 1] = l.a[i * 2 + 1]; }); K.mesh.count = c.length; K.mesh.visible = true; K.mesh.instanceMatrix.needsUpdate = K.mesh.instanceColor.needsUpdate = K.a.needsUpdate = true;
      }); derniere = [v.x, v.y, v.z, Math.max(.05, plusPres)]; sale = false;
    }
    if (o.scene) o.scene.add(G);
    var F = {
      objet: G, version: VERSION,
      planter: function (id, q) { if (!PAR[id]) throw new Error('plante inconnue : ' + id); if (E && E.id !== id) Object.keys(M).forEach(function (k) { G.remove(M[k].mesh); M[k].mesh.geometry.dispose(); M[k].mesh.dispose(); delete M[k]; }); E = PAR[id]; prendreLot(E); opt = Object.assign({ graine: 1, age: 1, mois: E.flo[Math.floor(E.flo.length / 2)] + .5 }, q || {}); return F.regler({}); },
      regler: function (q) { Object.assign(opt, q || {}); P = plan(E.id, opt); un.kwH.value = Math.max(.05, P.haut); verser(); return F.etat(); },
      maj: function (dt, cam) { un.kwT.value += dt || 0; if (cam && P && loin) finesse(cam); }, vent: function (v) { un.kwV.value = v; },
      /* de combien le vent déplace en ce moment un point de la plante (même calcul que VENT) : la caméra le suit quand on regarde une fleur de près */
      bercement: function (p) { var H = un.kwH.value, h = borne(p[1] / H, 0, 1.4), a = un.kwV.value * h * h * H * .050, w = 6.2832 * (.34 + .55 / Math.sqrt(H + .3)), t = un.kwT.value, s = Math.sin(t * w + p[0] * .7 + p[2] * .5), s2 = Math.sin(t * w * 2.63 + p[0] * 2.9 - p[2] * 2.1); return [(.55 + .45 * s) * a + s2 * a * .22, -a * a * .35 / H, (s * .32 + s2 * .24) * a]; }, pluie: function (b) { un.kwP.value = b ? 1 : 0; Object.keys(mats).forEach(function (k) { if (k.indexOf('feuille') === 0) mats[k].roughness = E ? (b ? Math.max(.12, PAR[k.slice(7)].c.rug * .5) : PAR[k.slice(7)].c.rug) : .5; }); },
      /* où regarder : la plante, une fleur, une feuille. Rend { p: [x, y, z], d: distance conseillée, n: vers où se tourner } */
      cible: function (quoi, az) {
        if (quoi === 'plante' || !quoi) return { p: [0, P.haut * .5, 0], d: Math.max(.10, Math.max(P.haut * 1.02, P.large * 1.55)) * 1.26 }; var noms = quoi === 'fleur' ? ['fleur', E.variante || 'fleur', 'bouton', 'fruit', 'fanee'] : ['feuille'], l = null; noms.some(function (n) { l = P.o[E.id + '.' + n]; return l; }); if (!l) return null;
        /* on choisit l'organe le plus dégagé : peu de feuilles entre lui et l'œil, peu entre lui et le soleil (az = côté éclairé) */
        var t = quoi === 'fleur' ? E.organe.fleur : E.organe.feuille, ce = quoi === 'fleur' ? E.oeil[0] / t : .5, D = quoi === 'fleur' ? E.oeil[1] : t * 2.2, fe = P.o[E.id + '.feuille'], ob = [], i, j, q, tf = E.organe.feuille, lx = 0, lz = 0;
        if (quoi === 'fleur' && l.n) { var no = null; noms.some(function (n) { if (P.o[E.id + '.' + n]) { no = E.id + '.' + n; return true; } }); var gp = geo[cleG(no, '.b')], v = gp && gp.attributes.position, nv = 0; for (i = 0; v && i < v.count; i++) if (Math.abs(v.getY(i) - ce * t) < D * .22) { lx += v.getX(i); lz += v.getZ(i); nv++; } if (nv) { lx /= nv; lz /= nv; } }   /* un bouquet qui penche n'est pas dans l'axe de sa queue */
        for (i = 0; fe && i < fe.n; i++) for (q = 0; q < (tf > .07 ? 2 : 1); q++) { j = i * 16; var ff = tf * (tf > .07 ? .38 + .40 * q : .5); ob.push([fe.m[j + 12] + fe.m[j + 4] * ff, fe.m[j + 13] + fe.m[j + 5] * ff, fe.m[j + 14] + fe.m[j + 6] * ff]); }   /* une grande feuille cache par deux endroits */
        ['commun.bois', 'commun.lisse', 'commun.pele', 'commun.tige'].forEach(function (n) { var b = P.o[n]; for (i = 0; b && i < b.n; i++) for (q = 0; q < 3; q++) { j = i * 16; var f0 = (q + .5) / 3; ob.push([b.m[j + 12] + b.m[j + 4] * f0, b.m[j + 13] + b.m[j + 5] * f0, b.m[j + 14] + b.m[j + 6] * f0]); } });
        var L = [], S0 = [Math.cos(.7) * Math.cos(az), Math.sin(.7), Math.cos(.7) * Math.sin(az)], ray = D * .17 + tf * .25, genant = function (c, d, max) { var n = 0; for (var o2 = 0; o2 < ob.length; o2++) { var x = ob[o2][0] - c[0], y = ob[o2][1] - c[1], z = ob[o2][2] - c[2], s = x * d[0] + y * d[1] + z * d[2]; if (s < t * .12 || s > max) continue; if (x * x + y * y + z * z - s * s < ray * ray) n++; } return n; };
        for (i = 0; i < l.n; i++) { j = i * 16; var h = l.m[j + 13] + l.m[j + 5] * t * ce; if (h < P.haut * .15) continue; var k = Math.hypot(l.m[j + 4], l.m[j + 5], l.m[j + 6]); L.push([(l.m[j + 12] * Math.cos(az) + l.m[j + 14] * Math.sin(az)) / Math.max(.05, P.large) - Math.abs(h / P.haut - .62) * .7 + .8 * k, j]); }
        L.sort(function (a, b) { return b[0] - a[0]; }); var top = null; L.slice(0, 48).forEach(function (w) {
          var b = w[1], c = [0, 1, 2].map(function (u) { return l.m[b + 12 + u] + l.m[b + 4 + u] * t * ce + l.m[b + u] * lx + l.m[b + 8 + u] * lz; }), a0 = Math.atan2(l.m[b + 14], l.m[b + 12]), e0 = quoi === 'fleur' ? E.vueFleur : Math.asin(borne(l.m[b + 9] / Math.max(1e-6, Math.hypot(l.m[b + 8], l.m[b + 9], l.m[b + 10])), .15, .95)) * .75, soleil = genant(c, S0, P.large * 2);
          [-.7, -.35, 0, .35, .7].forEach(function (da) { var a1 = a0 + da, d = [Math.cos(e0) * Math.cos(a1), Math.sin(e0), Math.cos(e0) * Math.sin(a1)], s = 1.4 * genant(c, d, D * .62) + .35 * Math.min(8, soleil) + 2.2 * (1 - Math.cos(a1 - az)) + .5 * Math.abs(da) - w[0]; if (!top || s < top.s) top = { s: s, p: c, d: D, az: a1, el: e0 }; });
        });
        return top;
      },
      etat: function () { var tri = 0; Object.keys(M).forEach(function (k) { tri += M[k].tri * M[k].mesh.count; }); return { id: E.id, etape: P.etape, hauteur: P.haut, largeur: P.large, feuilles: P.feuilles, surface: P.surface, lai: P.lai, pied: P.pied, fleurs: P.ouvertes, triangles: Math.round(tri), lots: G.children.filter(function (x) { return x.visible; }).length }; },
      retirer: function () { if (G.parent) G.parent.remove(G); Object.keys(M).forEach(function (k) { M[k].mesh.geometry.dispose(); M[k].mesh.dispose(); }); M = {}; Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); }
    };
    return F;
  }
  var API = { version: VERSION, MOIS: MOIS, especes: function () { return ESPECES.map(function (e) { return { id: e.id, lot: e.lot || 1, nom: e.nom, latin: e.latin, famille: e.famille, type: e.type, statut: e.statut, hauteur: e.H, floraison: e.flo.slice(), preuveFloraison: e.preuveFlo, envahissante: !!e.envahissante }; }); }, fiche: function (id) { var e = PAR[id]; if (!e) return null; return { id: e.id, lot: e.lot || 1, nom: e.nom, latin: e.latin, famille: e.famille, type: e.type, statut: e.statut, danger: e.danger || '', ecole: e.ecole, mesures: e.mesures, valider: e.valider, floraison: e.flo.slice(), preuveFloraison: e.preuveFlo, sources: e.sources.map(function (s) { return S[s]; }) }; }, plan: plan, phrase: phrase, couleur: couleur, etape: etape, creer: creer };
  g.KwFX_FLEURS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var SAVOIR = {
    sujet: 'fleurs-pei', ou: 'commun', moduleNom: 'kwelafe-fx-fleurs.js', version: VERSION, date: '2026-12-22',
    resume: 'Plantes à fleurs de La Réunion qui poussent, fleurissent et fructifient : la plante est calculée (lumière, sève, ramification, disposition des feuilles, pigments, mois), ses organes sont modelés dans Blender.',
    types: [
      { id: 'lumiere', nom: 'Lumière dans le feuillage', regle: 'La lumière qui reste après une épaisseur de feuilles S vaut exp(-0,5 S). Sous un seuil, le bourgeon ne pousse plus et la branche finit par mourir.' },
      { id: 'seve', nom: 'La sève ne suffit pas pour tous', regle: 'À chaque pas, seul un nombre limité de bourgeons pousse, les mieux éclairés d\'abord : la forme de l\'arbre en sort.' },
      { id: 'bois', nom: 'Épaisseur du bois', regle: 'Le rayon d\'une branche à la puissance 2,15 à 2,3 est la somme de ceux de ses rameaux (Léonard de Vinci). L\'exposant est un repère.' },
      { id: 'pigments', nom: 'Couleur des feuilles', regle: 'Chlorophylle, caroténoïdes, anthocyanes et brun retiennent chacun une part de la lumière. La feuille qui vieillit perd d\'abord sa chlorophylle : elle jaunit, rougit, puis brunit.' },
      { id: 'mois', nom: 'Calendrier', regle: 'Chaque inflorescence tire son mois dans la saison de l\'espèce, puis passe de bouton à fleur, puis à fruit.' }
    ],
    regles: ['La vraie disposition des feuilles d\'abord ; l\'angle d\'or seulement quand la plante le suit.', 'KwFX_FLEURS.creer({ THREE, scene, organes }) puis planter(id, { graine, age, mois }), maj(dt, camera) ; plan(id, options) calcule sans image. Chaque plante dit son lot : lot 1 dans fleurs-pei.glb, lot 2 dans fleurs-pei-2.glb ; ne charger que le fichier utile.', 'Une fleur connaît son mois : bouton, fleur, fruit. Un mois sans source est affiché « à confirmer ».', 'Le bois s\'épaissit selon la règle de Léonard de Vinci, la lumière baisse dans le feuillage selon Beer-Lambert, la couleur des feuilles vient de leurs pigments.', 'Deux finesses par organe : la fine seulement près de l\'œil. Contre-jour : la lumière qui traverse la feuille est coupée par l\'ombre des autres.', 'Une envahissante ou une plante protégée le dit toujours à l\'écran. Pas de lieu précis pour une espèce menacée. Pas d\'hibiscus.'],
    pieges: ['Un pétale blanc à l\'ombre prend le bleu du ciel : le module rend la lumière indirecte plus neutre entre les pétales.', 'De près, un rameau passe devant la fleur : cible() choisit l\'organe le plus dégagé, et la caméra coupe ce qui est trop proche.', 'Une orchidée ou un longose n\'a pas deux cotylédons : sa plantule est faite de ses propres feuilles.', 'Dans nappe(), une courbe positive ramène la pointe vers l\'axe de la fleur ; un lobe recourbé vers le dehors demande une courbe négative.', 'Une écorce qui pèle se fait avec de vraies plaques qui se soulèvent, et seulement sur le vieux bois.'],
    sources: Object.keys(S).map(function (k) { return S[k].t; })
  };
  API.savoir = SAVOIR; API.regles = function () { return SAVOIR.regles.slice(); };
  if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
