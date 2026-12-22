/*!
 * KwFX Écosystème v1.0 : la chaîne de la vie à La Réunion (22 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Qui mange qui, où chacun dort, comment chaque oiseau fait son nid, pond, couve et nourrit ses petits, comment la bibe tisse sa toile.
 * Tout est du calcul (aucun dessin) : le même module sert à un labo, à un jeu, ou à la Simulation de l'île.
 *
 *   const E = KwFX_ECOSYSTEME;
 *   E.proies('papangue') ; E.mangeurs('tectec')     // les liens de la chaîne, chacun avec sa preuve
 *   E.siDisparait('bibe')                           // qui perd un repas, qui perd un ennemi, qui perd un matériau
 *   E.nid('tuit-tuit')                              // lieu, forme, matériaux, œufs, durées, soins, sommeil
 *   const T = E.toile({ graine: 3 })                // les fils de la bibe dans l'ordre où elle les pose : T.fils[i] = { a, b, type }
 *   const V = E.vivre({ graine: 7, rats: 'proteges' }) ; V.jours(365) ; V.bilan()   // un coin de forêt qui vit seul
 *   V.sur(e => …)                                   // nid, ponte, eclosion, nourri, envol, pille, perdu, mort, part (les jeunes sans territoire quittent le coin)
 *   E.brancherOiseaux(KwFX_BESTIAIRE)               // les oiseaux 3D du Bestiaire savent bâtir, couver et nourrir (s.foyer = E.foyer({...}))
 *
 * Preuves : 'source' = publié et cité ; 'calcul' = tiré d'une valeur citée ; 'repere' = ordre de grandeur, à faire valider.
 * Ce n'est pas un modèle scientifique ni un outil de prévision : les effectifs et les quantités de nourriture sont des repères.
 */
(function (global) {
  'use strict';
  if (global.KwFX_ECOSYSTEME) return;
  var VERSION = '1.0', PI = Math.PI;
  function hasard(g) { var a = g | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }

  var SRC = {
    seor: 'SEOR, fiches des oiseaux de La Réunion', onf: 'ONF, fiches oiseaux et reptiles de La Réunion (d\'après J.-M. Probst)', probstV: 'J.-M. Probst, Oiseau la vierge, Bulletin Phaethon 5 (1997)', probstT: 'J.-M. Probst, Tec-tec, Bulletin Phaethon 6 (1997)', probstP: 'J.-M. Probst, Papangue, Bulletin Phaethon (1996)', probstB: 'J.-M. Probst, fiche Oiseau blanc', oiseaux: 'oiseaux.net, Zostérops des Mascareignes',
    parc: 'Parc national de La Réunion, synthèse des avis sur la dératisation', life: 'SEOR, étude technique Life BIODIV\'OM (2024)', faulquier: 'Faulquier et al. 2009, chats harets et pétrel de Barau', pna: 'Plan national d\'actions Pétrels endémiques 2021-2030', pdc: 'Plan de conservation du Pétrel de Barau (DEAL)',
    animaux: 'Fiches du Bestiaire de La Réunion (sources dans chaque fiche)', insectes: 'Fiches du Bestiaire des insectes (sources dans chaque fiche)', bibe: 'liledelareunion.com, bibe ou néphile dorée ; L\'Atelier d\'Enzo, Nephila inaurata à La Réunion ; photos iNaturalist prises à La Réunion', nephile: 'Trichonephila, travaux sur le genre (spirale non collante gardée dans la toile)', endormi: 'Nature Océan Indien et Les Trésors de La Réunion, endormi', babouk: 'Madagasikara et La Grande Marche, araignées de La Réunion'
  };

  /* ------------------------------------------------------------ 1. les vivants */
  var MILIEUX = { foret: 'Forêt des Hauts', bas: 'Jardins et vergers des Bas', falaise: 'Falaises et remparts', etang: 'Étangs', riviere: 'Rivières', mer: 'Mer et récif' };
  function v(id, nom, genre, milieux, o) { return Object.assign({ id: id, nom: nom, genre: genre, milieux: milieux.split(' ') }, o || {}); }
  var VIVANTS = [
    v('fleurs', 'Fleurs, nectar et pollen', 'plante', 'foret bas'), v('fruits', 'Fruits et baies', 'plante', 'foret bas'), v('feuilles', 'Feuilles et herbes', 'plante', 'foret bas etang'), v('seve', 'Sève des plantes', 'plante', 'foret bas'), v('litiere', 'Feuilles mortes et humus', 'plante', 'foret bas riviere'), v('algues', 'Algues', 'plante', 'riviere etang mer'), v('herbier', 'Herbier marin', 'plante', 'mer'),
    v('chenilles', 'Chenilles', 'insecte', 'foret bas', { insectes: ['papillon-pature-m', 'vanesse-bourbon', 'salamide', 'monarque-africain', 'lampide', 'papilio-demodocus'] }), v('papillons', 'Papillons', 'insecte', 'foret bas', { insectes: ['papillon-pature-m', 'vanesse-bourbon', 'salamide', 'danaide-goudot', 'monarque-africain', 'eurema', 'lampide', 'papilio-demodocus', 'sphinx-tete-de-mort', 'neptis'] }), v('mouches', 'Mouches et moustiques', 'insecte', 'foret bas etang riviere falaise', { insectes: ['moustique-tigre', 'moustique-culex', 'mouche-domestique', 'mouche-fruits'] }), v('coleopteres', 'Scarabées, coccinelles et charançons', 'insecte', 'foret bas', { insectes: ['hanneton', 'coccinelle', 'bebete-largent', 'rhinoceros-bourbon', 'cetoine-fleurs'] }), v('phasmes', 'Phasmes', 'insecte', 'foret', { insectes: ['phasme-palmiste', 'phasme-epineux'] }), v('sauteurs', 'Grillons, sauterelles et criquets', 'insecte', 'foret bas', { insectes: ['grillon', 'sauterelle', 'criquet'] }), v('piqueurs', 'Cigales, punaises et pucerons', 'insecte', 'foret bas', { insectes: ['cigale', 'punaise-verte'] }), v('abeilles', 'Abeilles et mouches charbon', 'insecte', 'foret bas', { insectes: ['abeille', 'mouche-charbon'] }), v('guepes', 'Guêpes', 'insecte', 'bas', { insectes: ['guepe-jaune'] }), v('libellules', 'Libellules et demoiselles', 'insecte', 'etang riviere', { insectes: ['anax-imperator', 'pantale', 'hemicordulie', 'pseudagrion', 'coenagriocnemis', 'trithemis', 'diplacodes', 'zygonyx', 'ceriagrion'] }), v('mantes', 'Chipèques pardon (mantes)', 'insecte', 'bas', { insectes: ['mante-brune', 'mante-verte'] }), v('cafards', 'Cafards', 'insecte', 'bas', { insectes: ['cafard'] }), v('fourmis', 'Fourmis', 'insecte', 'foret bas', { insectes: ['fourmi'] }),
    v('vers', 'Vers de terre', 'petite bete', 'foret bas'), v('escargots', 'Escargots et limaces', 'petite bete', 'foret bas etang'), v('araignees', 'Petites araignées', 'petite bete', 'foret bas'), v('bibe', 'Bibe (néphile dorée)', 'araignee', 'foret', { sci: 'Trichonephila inaurata' }), v('babouk', 'Babouk', 'araignee', 'bas', { sci: 'Heteropoda venatoria' }),
    v('petits-poissons', 'Petits poissons', 'poisson', 'mer riviere etang'), v('calmars', 'Calmars', 'poisson', 'mer'), v('grenouilles', 'Grenouilles', 'petite bete', 'etang bas', { introduit: 1 }), v('agame', 'Agame', 'reptile', 'bas', { introduit: 1 }), v('cardinal', 'Cardinal (foudi)', 'oiseau', 'bas foret', { introduit: 1 }), v('rat', 'Rat', 'mammifere', 'foret bas falaise', { introduit: 1, menace: 1 }), v('souris', 'Souris', 'mammifere', 'foret bas falaise', { introduit: 1 }), v('chat', 'Chat retourné à l\'état sauvage', 'mammifere', 'foret bas falaise', { introduit: 1, menace: 1 }),
    v('papangue', 'Papangue', 'oiseau', 'foret bas etang', { fiche: 1 }), v('tectec', 'Tec-tec', 'oiseau', 'foret', { fiche: 1 }), v('vierge', 'Zoizo la vierge', 'oiseau', 'foret', { fiche: 1 }), v('tuit-tuit', 'Tuit-tuit', 'oiseau', 'foret', { fiche: 1 }), v('merle', 'Merle péi', 'oiseau', 'foret', { fiche: 1 }), v('oiseau-blanc', 'Zoizo blanc', 'oiseau', 'foret bas', { fiche: 1 }), v('oiseau-vert', 'Zoizo vert', 'oiseau', 'foret', { fiche: 1 }), v('hirondelle', 'Hirondelle de Bourbon', 'oiseau', 'falaise', { fiche: 1 }), v('salangane', 'Salangane', 'oiseau', 'falaise', { fiche: 1 }), v('paille-en-queue', 'Paille-en-queue', 'oiseau', 'falaise mer', { fiche: 1 }), v('petrel-barau', 'Pétrel de Barau', 'oiseau', 'falaise mer', { fiche: 1 }), v('timize', 'Timize', 'oiseau', 'falaise mer', { fiche: 1 }), v('butor', 'Butor', 'oiseau', 'etang riviere', { fiche: 1 }), v('poule-d-eau', 'Poule d\'eau', 'oiseau', 'etang', { fiche: 1 }),
    v('endormi', 'Endormi', 'reptile', 'bas', { fiche: 1, introduit: 1 }), v('lezard-bourbon', 'Lézard vert de Bourbon', 'reptile', 'foret', { fiche: 1 }), v('lezard-manapany', 'Lézard vert de Manapany', 'reptile', 'bas', { fiche: 1 }), v('petit-molosse', 'Petit molosse', 'mammifere', 'foret bas falaise', { fiche: 1 }), v('taphien', 'Taphien', 'mammifere', 'bas', { fiche: 1 }), v('roussette-noire', 'Roussette noire', 'mammifere', 'bas', { fiche: 1 }), v('tangue', 'Tangue', 'mammifere', 'foret bas', { fiche: 1, introduit: 1 }),
    v('bichique', 'Bichique', 'poisson', 'riviere', { fiche: 1 }), v('anguille-marbree', 'Anguille marbrée', 'poisson', 'riviere', { fiche: 1 }), v('chevrette', 'Chevrette', 'petite bete', 'riviere etang', { fiche: 1 }), v('tortue-verte', 'Tortue verte', 'reptile', 'mer', { fiche: 1 }), v('tortue-imbriquee', 'Tortue imbriquée', 'reptile', 'mer', { fiche: 1 }), v('dauphin-long-bec', 'Dauphin long bec', 'mammifere', 'mer', { fiche: 1 }), v('grand-dauphin', 'Grand dauphin', 'mammifere', 'mer', { fiche: 1 }), v('baleine-a-bosse', 'Baleine à bosse', 'mammifere', 'mer', { fiche: 1, note: 'Elle ne mange pas à La Réunion : elle vient mettre bas et allaiter.' })
  ], PAR = {}; VIVANTS.forEach(function (x) { PAR[x.id] = x; });

  /* ------------------------------------------------------------ 2. qui mange qui */
  /* mangeur : 'proie proie …' par source. Un « ~ » devant : repère (déduit d'une description générale, « des insectes »). « o: » : seulement les œufs et les petits. */
  var MANGE = [
    ['papangue', 'cardinal oiseau-blanc tectec agame lezard-bourbon grenouilles sauteurs coleopteres rat tangue poule-d-eau', 'probstP'], ['papangue', 'endormi souris', 'seor'],
    ['tectec', 'papillons chenilles sauteurs piqueurs vers escargots', 'seor'], ['vierge', 'papillons mouches coleopteres', 'probstV'], ['vierge', 'araignees', 'onf'], ['tuit-tuit', 'chenilles phasmes coleopteres', 'seor'], ['tuit-tuit', 'papillons araignees fruits', 'onf'],
    ['merle', 'fruits fleurs araignees ~coleopteres ~chenilles', 'onf'], ['oiseau-blanc', 'mouches papillons coleopteres fruits fleurs', 'onf'], ['oiseau-vert', 'fleurs papillons chenilles', 'onf'], ['hirondelle', 'mouches', 'seor'], ['salangane', 'mouches', 'seor'], ['paille-en-queue', 'petits-poissons calmars', 'seor'], ['petrel-barau', 'calmars petits-poissons', 'pdc'], ['timize', '~calmars ~petits-poissons', 'animaux'], ['butor', 'petits-poissons grenouilles ~libellules', 'seor'], ['poule-d-eau', 'escargots feuilles ~mouches', 'seor'],
    ['endormi', 'sauteurs papillons mouches', 'endormi'], ['endormi', '~coleopteres ~mantes', 'endormi'], ['lezard-bourbon', 'fleurs fruits araignees ~mouches', 'onf'], ['lezard-manapany', 'fleurs fruits araignees ~mouches', 'onf'], ['petit-molosse', 'papillons ~mouches ~coleopteres', 'animaux'], ['taphien', 'papillons', 'animaux'], ['roussette-noire', 'fruits ~fleurs', 'animaux'], ['tangue', 'vers fruits ~coleopteres ~escargots', 'animaux'],
    ['bibe', '~mouches ~papillons ~sauteurs ~coleopteres ~abeilles', 'bibe'], ['babouk', 'cafards ~sauteurs', 'babouk'], ['araignees', '~mouches ~fourmis', 'animaux'],
    ['chenilles', 'feuilles', 'insectes'], ['papillons', 'fleurs', 'insectes'], ['mouches', 'fleurs fruits', 'insectes'], ['coleopteres', 'feuilles fruits fleurs piqueurs', 'insectes'], ['phasmes', 'feuilles', 'insectes'], ['sauteurs', 'feuilles', 'insectes'], ['piqueurs', 'seve', 'insectes'], ['abeilles', 'fleurs', 'insectes'], ['guepes', 'chenilles', 'insectes'], ['libellules', 'mouches', 'insectes'], ['mantes', '~mouches ~papillons ~sauteurs', 'insectes'], ['cafards', 'litiere', 'insectes'], ['fourmis', 'seve ~fruits', 'insectes'], ['vers', '~litiere', 'animaux'], ['escargots', '~feuilles ~litiere', 'animaux'],
    ['cardinal', '~feuilles ~fruits', 'animaux'], ['agame', '~sauteurs ~fourmis', 'animaux'], ['grenouilles', '~mouches ~sauteurs', 'animaux'], ['souris', '~fruits ~feuilles', 'animaux'],
    ['rat', 'o:tuit-tuit', 'parc'], ['rat', 'o:petrel-barau lezard-bourbon', 'onf'], ['rat', 'o:timize', 'pna'], ['rat', '~fruits ~vers ~o:vierge ~o:merle ~o:oiseau-blanc ~o:oiseau-vert ~o:tectec', 'animaux'], ['chat', 'petrel-barau rat souris', 'faulquier'], ['chat', 'tuit-tuit', 'parc'], ['chat', 'lezard-bourbon', 'onf'], ['chat', '~tectec', 'animaux'],
    ['bichique', 'algues', 'animaux'], ['chevrette', '~algues ~litiere', 'animaux'], ['anguille-marbree', '~chevrette ~petits-poissons ~bichique', 'animaux'], ['petits-poissons', '~algues', 'animaux'], ['calmars', '~petits-poissons', 'animaux'], ['tortue-verte', 'herbier algues', 'animaux'], ['tortue-imbriquee', 'algues', 'animaux'], ['dauphin-long-bec', 'petits-poissons calmars', 'animaux'], ['grand-dauphin', 'petits-poissons', 'animaux']
  ], LIENS = [];
  MANGE.forEach(function (m) { m[1].split(' ').forEach(function (q) { var rep = q[0] === '~', id = q.replace('~', ''), o = id.indexOf('o:') === 0; id = id.replace('o:', ''); LIENS.push({ mangeur: m[0], mange: id, oeufs: o, p: rep ? 'repere' : 'source', src: SRC[m[2]] }); }); });
  /* les liens qui ne sont pas des repas */
  var SERVICES = [
    { de: 'bibe', a: 'tuit-tuit', quoi: 'Le tuit-tuit attache son nid avec des fils de toile d\'araignée.', p: 'source', src: SRC.onf + ' (toile d\'araignée ; que ce soit celle de la bibe est un repère)' },
    { de: 'oiseau-vert', a: 'fleurs', quoi: 'En buvant le nectar, il porte le pollen d\'une fleur à l\'autre.', p: 'repere', src: SRC.animaux }, { de: 'lezard-bourbon', a: 'fleurs', quoi: 'Il transporte le pollen.', p: 'source', src: SRC.animaux }, { de: 'abeilles', a: 'fleurs', quoi: 'Elles transportent le pollen.', p: 'source', src: SRC.insectes },
    { de: 'merle', a: 'fruits', quoi: 'Il avale les baies entières et sème les graines plus loin.', p: 'repere', src: SRC.animaux }, { de: 'roussette-noire', a: 'fruits', quoi: 'Elle emporte les fruits et disperse les graines.', p: 'repere', src: SRC.animaux }, { de: 'vers', a: 'feuilles', quoi: 'Ils changent les feuilles mortes en terre qui nourrit les plantes.', p: 'repere', src: SRC.animaux }
  ];
  function proies(id) { return LIENS.filter(function (l) { return l.mangeur === id; }); }
  function mangeurs(id) { return LIENS.filter(function (l) { return l.mange === id; }); }
  function services(id) { return SERVICES.filter(function (s) { return s.de === id || s.a === id; }); }
  /* étage dans la chaîne : 1 = plante, 2 = mange des plantes, et ainsi de suite (moyenne des proies + 1) */
  var ETAGES = null;
  function etage(id) {
    if (!ETAGES) { ETAGES = {}; VIVANTS.forEach(function (x) { ETAGES[x.id] = x.genre === 'plante' ? 1 : 2; }); for (var k = 0; k < 40; k++) VIVANTS.forEach(function (x) { if (x.genre === 'plante') return; var l = proies(x.id); if (l.length) ETAGES[x.id] = 1 + l.reduce(function (s, y) { return s + ETAGES[y.mange]; }, 0) / l.length; }); } return ETAGES[id];
  }
  function siDisparait(id) {
    var aFaim = mangeurs(id).filter(function (l) { return !l.oeufs; }).map(function (l) { var n = proies(l.mangeur).filter(function (x) { return !x.oeufs; }).length; return { id: l.mangeur, part: 1 / n, seul: n === 1 }; }).sort(function (a, b) { return b.part - a.part; });
    return { id: id, perdentUnRepas: aFaim, perdentUnEnnemi: proies(id).map(function (l) { return l.mange; }).filter(function (x) { return PAR[x].genre !== 'plante'; }), perdentUnService: SERVICES.filter(function (s) { return s.de === id; }) };
  }

  /* ------------------------------------------------------------ 3. les nids, les petits, le sommeil */
  /* mois : 1 = janvier. oeufs [min, max] ; jours : [min, max]. p : niveau de preuve de chaque durée. taille : diamètre et hauteur en mètres (repère). */
  function d(a, b, p, src) { return { min: a, max: b, p: p || 'source', src: src || null }; }
  var NIDS = {
    tectec: { nom: 'Tec-tec', type: 'coupe au sol', ou: 'À terre, sur un talus ou au pied d\'un arbuste, caché sous une touffe ; parfois dans un trou de mur', hauteur: [0, 0], materiaux: ['mousses', 'herbes sèches', 'fines fibres', 'plumes au fond'], mois: [9, 10, 11, 12, 1, 2], oeufs: d(2, 4), couleur: 'bleu-vert très clair, taché de roux', oeuf: [.019, .0155], construit: d(6, 10, 'repere'), couve: d(14, 16, 'source', SRC.probstT), qui: 'La femelle couve ; le mâle éloigne les intrus et rapporte à manger', nid: d(15, 18, 'source', SRC.probstT), suit: d(60, 75, 'source', SRC.onf), taille: [.10, .055], src: [SRC.probstT, SRC.onf, SRC.seor], desaccord: 'Probst écrit que les deux parents couvent, l\'ONF que c\'est la femelle.' },
    vierge: { nom: 'Zoizo la vierge', type: 'coupe profonde', ou: 'À la fourche de deux à quatre rameaux dressés', hauteur: [1.5, 4], materiaux: ['mousses', 'fibres végétales', 'plumes au fond'], mois: [9, 10, 11, 12, 1], oeufs: d(2, 3), couleur: 'blanc rosé, taché de roux', oeuf: [.019, .0155], construit: d(6, 10, 'repere'), couve: d(13, 15, 'repere'), qui: 'Les deux parents couvent', nid: d(15, 17, 'source', SRC.onf), suit: d(90, 120, 'source', SRC.onf), taille: [.075, .06], src: [SRC.probstV, SRC.onf] },
    'tuit-tuit': { nom: 'Tuit-tuit', type: 'coupe au rebord de lichen', ou: 'Dans le feuillage, à la fourche de deux branches horizontales', hauteur: [3, 7], hauteurP: 'repere', materiaux: ['lichens', 'brindilles de branle', 'fils de toile d\'araignée'], mois: [9, 10, 11, 12, 1, 2], oeufs: d(2, 3), couleur: 'bleu-vert, taché de brun', oeuf: [.025, .018], construit: d(8, 14, 'repere'), couve: d(14, 17, 'repere'), qui: 'Non dit par les sources consultées', nid: d(14, 16, 'source', SRC.onf), suit: d(75, 95, 'source', SRC.onf), taille: [.10, .05], src: [SRC.onf, SRC.seor, SRC.parc, SRC.life], pillage: 'Sans dératisation, on estime que 95 % de ses œufs sont perdus. Là où la SEOR lutte contre les rats, 72 % de réussite.' },
    merle: { nom: 'Merle péi', type: 'coupe grossière', ou: 'À la fourche d\'un arbre : bois maigre, change-écorce, mahot, mapou', hauteur: [2, 6], hauteurP: 'repere', materiaux: ['brindilles', 'mousses', 'racines', 'fibres', 'feuilles'], mois: [9, 10, 11, 12, 1], oeufs: d(2, 3), couleur: 'blanc rosé, moucheté de gris et de brun-rouge', oeuf: [.029, .0205], construit: d(7, 12, 'repere'), couve: d(13, 15, 'repere'), qui: 'Non dit par les sources consultées', nid: d(15, 17, 'source', SRC.onf), suit: d(90, 120, 'source', SRC.onf), taille: [.135, .08], src: [SRC.onf, SRC.seor] },
    'oiseau-blanc': { nom: 'Zoizo blanc', type: 'petite coupe profonde', ou: 'À la fourche d\'une branche basse : branle vert, fleur jaune, tamarin des Hauts', hauteur: [1, 5], materiaux: ['fines tiges', 'fibres', 'mousse verte au-dehors'], mois: [8, 9, 10, 11, 12, 1], oeufs: d(2, 4), couleur: 'bleu pâle', oeuf: [.018, .0135], construit: d(5, 8, 'repere'), couve: d(10, 12, 'source', SRC.probstB), qui: 'Les deux parents couvent ; des voisins sans nid aident à nourrir', nid: d(13, 15, 'source', SRC.oiseaux), suit: d(60, 120, 'source', SRC.onf), taille: [.06, .045], src: [SRC.probstB, SRC.oiseaux, SRC.onf], desaccord: 'L\'ONF écrit « blanc rosé moucheté » ; Probst et deux autres sources, « bleu pâle ». Nous avons suivi ces trois-là.' },
    'oiseau-vert': { nom: 'Zoizo vert', type: 'petite coupe serrée', ou: 'À la fourche de branches d\'arbuste', hauteur: [1.5, 5], hauteurP: 'repere', materiaux: ['fines tiges', 'mousses', 'racines', 'fibres'], mois: [7, 8, 9, 10, 11, 12], oeufs: d(2, 3), couleur: 'blanc rosé, moucheté', oeuf: [.017, .013], construit: d(5, 8, 'repere'), couve: d(10, 12, 'repere'), qui: 'Non dit par les sources consultées', nid: d(15, 17, 'source', SRC.onf), suit: d(60, 120, 'source', SRC.onf), taille: [.055, .042], src: [SRC.onf] },
    papangue: { nom: 'Papangue', type: 'plateforme', ou: 'Au sol ou presque, dans une clairière ou des broussailles', hauteur: [0, .4], materiaux: ['branches', 'tiges', 'tiges vertes au centre'], mois: [12, 1, 2, 3, 4, 5, 6, 7, 8], oeufs: d(2, 4, 'source', SRC.probstP), couleur: 'blanc craie', oeuf: [.0485, .036], construit: d(12, 20, 'repere'), couve: d(33, 36, 'source', SRC.seor), qui: 'La femelle couve ; le mâle lui apporte ses proies', nid: d(45, 50, 'source', SRC.seor), suit: d(120, 240, 'source', SRC.seor), taille: [.62, .16], src: [SRC.seor, SRC.probstP], desaccord: 'Ponte : 2 à 4 œufs chez Probst, 2 à 7 à l\'ONF.' },
    hirondelle: { nom: 'Hirondelle de Bourbon', type: 'coupe sur corniche', ou: 'Sur une étroite corniche, dans un trou de rocher ou une caverne', hauteur: [2, 30], hauteurP: 'repere', materiaux: ['tiges sèches', 'plumes'], mois: [9, 10, 11, 12], oeufs: d(2, 3), couleur: 'gris, finement taché de brun', oeuf: [.021, .015], construit: d(8, 14, 'repere'), couve: d(14, 17, 'repere'), qui: 'Non dit par les sources consultées', nid: d(20, 25, 'repere'), suit: d(10, 20, 'repere'), taille: [.13, .055], src: [SRC.seor] },
    salangane: { nom: 'Salangane', type: 'coupelle collée', ou: 'Collée à la paroi, dans le noir : cavernes, fissures, tunnels de lave', hauteur: [2, 15], hauteurP: 'repere', materiaux: ['lichens filamenteux', 'mousses', 'salive'], mois: [9, 10, 11, 12], oeufs: d(2, 2), couleur: 'blanc', oeuf: [.019, .012], construit: d(30, 45, 'repere'), couve: d(20, 25, 'repere'), qui: 'Non dit par les sources consultées', nid: d(40, 55, 'repere'), suit: d(0, 5, 'repere'), taille: [.07, .03], src: [SRC.seor, 'Photo iNaturalist d\'un nid pris à La Réunion (thierrycordenos)'] },
    'paille-en-queue': { nom: 'Paille-en-queue', type: 'creux nu', ou: 'Une crevasse de falaise d\'où l\'envol est facile', hauteur: [5, 200], hauteurP: 'repere', materiaux: ['peu ou pas'], mois: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], oeufs: d(1, 1), couleur: 'fauve tacheté', oeuf: [.054, .039], construit: d(0, 1, 'repere'), couve: d(40, 42), qui: 'Non dit par les sources consultées', nid: d(70, 85), suit: d(0, 1, 'repere'), taille: [.30, .03], src: [SRC.seor] },
    'petrel-barau': { nom: 'Pétrel de Barau', type: 'terrier', ou: 'Un terrier de 0,60 à 2 m dans l\'humus, entre 2 300 et 2 750 m', hauteur: [0, 0], materiaux: ['terre creusée'], mois: [11], oeufs: d(1, 1), couleur: 'blanc', oeuf: [.06, .044], construit: d(10, 20, 'repere'), couve: d(30, 55, 'repere'), qui: 'Non dit par les sources consultées', nid: d(105, 120, 'source', SRC.onf), suit: d(0, 1, 'repere'), taille: [.35, .2], src: [SRC.onf, SRC.pna], desaccord: 'L\'ONF écrit « environ un mois » d\'incubation, ce qui semble court pour un pétrel : à vérifier.' },
    butor: { nom: 'Butor', type: 'plateforme de branches', ou: 'Dans un arbre au bord de l\'eau', hauteur: [2, 6], hauteurP: 'repere', materiaux: ['branches'], mois: [10, 11, 12, 1, 2, 3], oeufs: d(3, 3), couleur: 'vert-bleu pâle', oeuf: [.038, .029], construit: d(7, 12, 'repere'), couve: d(21, 25, 'repere'), qui: 'Non dit par les sources consultées', nid: d(28, 35, 'repere'), suit: d(10, 20, 'repere'), taille: [.34, .10], src: [SRC.seor] },
    'poule-d-eau': { nom: 'Poule d\'eau', type: 'coupe de roseaux', ou: 'Sur l\'eau, dans les roseaux, ou dans un buisson', hauteur: [0, .5], materiaux: ['roseaux', 'feuilles'], mois: [10, 11, 12, 1, 2, 3], oeufs: d(4, 10), couleur: 'crème, taché de roux', oeuf: [.043, .031], construit: d(5, 9, 'repere'), couve: d(19, 22, 'repere'), qui: 'Non dit par les sources consultées', nid: d(1, 3, 'repere'), suit: d(40, 50, 'repere'), taille: [.30, .12], src: [SRC.seor], note: 'Ses petits nagent presque aussitôt nés.' }
  };
  var SOMMEIL = {
    papangue: ['Perché ou au sol, la nuit', 'repere'], tectec: ['Dans un buisson, plumes gonflées', 'repere'], vierge: ['Sur une branche, dans le couvert', 'repere'], 'tuit-tuit': ['Dans la canopée de sa forêt', 'repere'], merle: ['Dans les arbres', 'repere'], 'oiseau-blanc': ['Dans le feuillage, serré contre les autres', 'repere'], 'oiseau-vert': ['Dans le feuillage', 'repere'], hirondelle: ['Sur une corniche', 'repere'], salangane: ['Accrochée à la paroi de sa grotte', 'source'], 'paille-en-queue': ['Dans sa cavité de falaise', 'source'], 'petrel-barau': ['Au large, ou au terrier pendant la saison', 'source'], timize: ['Au large, ou au terrier pendant la saison', 'source'], butor: ['Sur une branche au bord de l\'eau', 'repere'], 'poule-d-eau': ['Dans les roseaux', 'repere'],
    endormi: ['Au bout d\'une branche, pâle, la queue en spirale', 'source'], 'lezard-bourbon': ['Dans une cavité', 'source'], 'lezard-manapany': ['Dans une fente du vacoa', 'source'], 'petit-molosse': ['Le jour, serré avec les autres dans une fissure', 'source'], taphien: ['Le jour, plaqué sur un tronc, tête en bas', 'source'], 'roussette-noire': ['Le jour, suspendue sous sa branche', 'source'], tangue: ['Le jour, au terrier ; des mois entiers en saison sèche', 'source'], bibe: ['Elle ne quitte pas sa toile', 'source'], babouk: ['Le jour, dans une fente ; elle chasse la nuit', 'source'], bichique: ['Posé sur sa ventouse', 'repere'], 'anguille-marbree': ['Le jour, sous une dalle', 'repere'], chevrette: ['Sous les pierres', 'repere'], 'tortue-verte': ['Posée au fond, à l\'abri d\'un rocher', 'source'], 'tortue-imbriquee': ['Calée contre le corail', 'source'], 'baleine-a-bosse': ['Entre deux eaux, presque immobile', 'source'], 'dauphin-long-bec': ['Le jour, en nageant lentement', 'source'], 'grand-dauphin': ['En nageant lentement', 'repere']
  };
  function nid(id) { return NIDS[id] || null; }
  function sommeil(id) { var s = SOMMEIL[id]; return s ? { ou: s[0], p: s[1] } : null; }
  function moyenne(x) { return (x.min + x.max) / 2; }

  /* ------------------------------------------------------------ 4. la toile de la bibe */
  /* Plan de la toile : x vers la droite, y vers le haut, en mètres, moyeu à l'origine. Ordre vrai d'une toile en roue : pont, cadre, rayons, spirale sèche qui part du centre
     (la néphile la garde), puis spirale collante posée depuis le bord. Le moyeu est plus haut que le milieu : la chasse se fait surtout en bas. */
  function toile(o) {
    o = o || {}; var r = hasard(o.graine || 1), D = o.diametre || 1, haut = D * .33, bas = D * .67, larg = D * .5, fils = [], n = o.rayons || 22, i, k, an = [];
    var ancres = o.ancres ||  [[-larg * 1.75, haut * 1.5], [larg * 1.7, haut * 1.62], [larg * 1.35, -bas * 1.05], [-larg * 1.4, -bas * 1.12]];
    function fil(a, b, t) { fils.push({ a: a, b: b, type: t }); }
    function bord(a) { var s = Math.sin(a), c = Math.cos(a), h = s > 0 ? haut : bas; return 1 / Math.sqrt(c * c / (larg * larg) + s * s / (h * h)); }
    function pt(a, q) { return [Math.cos(a) * q, Math.sin(a) * q]; }
    fil(ancres[0], ancres[1], 'pont'); fil(ancres[1], ancres[2], 'cadre'); fil(ancres[2], ancres[3], 'cadre'); fil(ancres[3], ancres[0], 'cadre');
    for (i = 0; i < n; i++) an.push((i + .5 + (r() - .5) * .35) / n * 2 * PI);
    /* où un rayon rencontre le cadre */
    function sort(a) { var best = 9, c = Math.cos(a), s = Math.sin(a); for (var j = 0; j < 4; j++) { var p = ancres[j], q = ancres[(j + 1) % 4], ex = q[0] - p[0], ey = q[1] - p[1], dd = c * ey - s * ex; if (Math.abs(dd) < 1e-9) continue; var t = (p[0] * ey - p[1] * ex) / dd, w = (p[0] * s - p[1] * c) / dd; if (t > 0 && w >= -1e-9 && w <= 1 + 1e-9 && t < best) best = t; } return best; }
    var ordre = an.map(function (a, j) { return j; }).sort(function (a, b) { return (a * 2.399963 % 1) - (b * 2.399963 % 1); }); ordre.forEach(function (j) { fil([0, 0], pt(an[j], sort(an[j])), 'rayon'); });
    /* rayons doublés vers le bord : la néphile les dédouble au lieu de les laisser s'écarter */
    var tous = an.slice(); for (i = 0; i < n; i++) { var a0 = an[i], a1 = an[(i + 1) % n] + (i === n - 1 ? 2 * PI : 0), m = (a0 + a1) / 2; fil(pt(m, bord(m) * .45), pt(m, sort(m)), 'rayon'); tous.push(m % (2 * PI)); }
    tous.sort(function (a, b) { return a - b; }); var N = tous.length;
    /* spirale sèche, du centre vers le bord */
    var tours = o.tours || 9, av = [0, 0]; for (k = N * .5; k < N * tours; k++) { var t0 = tous[k % N], q0 = bord(t0) * Math.min(1, (k / N) / tours); if (q0 < bord(t0) * .45 && k % 2) continue; var p0 = pt(t0, q0); if (av[0] || av[1]) fil(av, p0, 'seche'); av = p0; }
    /* spirale collante, du bord vers le centre, par allers-retours : demi-tours en haut, où la toile est courte */
    var pas = o.pas || .012, rangs = Math.floor((bas - .07) / pas), sens = 1; for (k = 0; k < rangs; k++) { av = null; for (i = 0; i < N; i++) { var j2 = sens > 0 ? i : N - 1 - i, a = tous[(j2 + Math.round(N * .25)) % N], q = bord(a) - k * pas; if (q < .06) { av = null; continue; } var p = pt(a, q + (r() - .5) * pas * .15); if (av) fil(av, p, 'collante'); av = p; } sens = -sens; }
    var L = {}, tot = 0; fils.forEach(function (f) { f.l = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); f.d0 = tot; tot += f.l; L[f.type] = (L[f.type] || 0) + f.l; });
    return { fils: fils, longueur: tot, par: L, diametre: D, penche: 15 * PI / 180, ancres: ancres, etapes: [['pont', 'Le premier fil, porté par le vent'], ['cadre', 'Le cadre'], ['rayon', 'Les rayons'], ['seche', 'La spirale sèche, qu\'elle garde'], ['collante', 'La spirale dorée et collante']] };
  }

  /* ------------------------------------------------------------ 5. un coin de forêt qui vit seul, jour après jour */
  /* besoin de nourriture en grammes par jour : grandeur tirée de la masse (repère) */
  var G = {          // masse (g), couples au départ, couples au plus (territoires), survie d'une année adulte, exposition du nid aux rats, régime dans les réserves
    tectec: { m: 12.6, c: 16, max: 24, an: .62, ex: .16, r: { chenilles: 1, papillons: .8, sauteurs: .8, vers: .6 } }, vierge: { m: 11, c: 14, max: 20, an: .66, ex: .16, r: { mouches: 1, papillons: 1, coleopteres: .8 } }, 'tuit-tuit': { m: 40, c: 8, max: 10, an: .80, ex: 1, r: { chenilles: 1, phasmes: .8, coleopteres: 1 } }, merle: { m: 55, c: 11, max: 14, an: .74, ex: .16, r: { fruits: 1, coleopteres: .3 } }, 'oiseau-blanc': { m: 8.5, c: 34, max: 50, an: .58, ex: .16, r: { mouches: 1, papillons: .5, fruits: .6, fleurs: .6, coleopteres: .5 } }, 'oiseau-vert': { m: 9, c: 18, max: 26, an: .62, ex: .16, r: { fleurs: 1, chenilles: .5, papillons: .4 } }
  };
  var RESERVES = { feuilles: [6000, .02], fleurs: [90, .12], fruits: [900, .06], litiere: [9000, .01], chenilles: [80, .09], papillons: [22, .08], mouches: [40, .16], coleopteres: [80, .07], phasmes: [30, .05], sauteurs: [30, .07], vers: [90, .04] };          // [quantité au plus en kg pour 20 ha, vitesse de repousse par jour] : repères
  var RATS = { libres: 50, proteges: 4.7 };          // rats par hectare : 40 à 60 sans lutte (repère cité) ; avec lutte, calculé pour retrouver 72 % de réussite
  var RISQUE = -Math.log(.05) / (RATS.libres * 32);          // calculé pour retrouver 95 % de nids de tuit-tuit perdus en 32 jours d'œufs et de petits
  function vivre(o) {
    o = o || {}; var r = hasard(o.graine || 1), V = { jour: o.jour || 0, individus: [], nids: [], reserves: {}, journal: [], rats: RATS[o.rats] || (typeof o.rats === 'number' ? o.rats : RATS.libres), bibes: 60, papangues: 1, hectares: 20 }, ec = [], num = 0, compte = {};
    function dit(type, x) { x.type = type; x.jour = V.jour; V.journal.push(x); if (V.journal.length > 4000) V.journal.splice(0, 1000); var k = x.espece; if (k) { compte[k] = compte[k] || {}; compte[k][type] = (compte[k][type] || 0) + 1; if (x.cause) compte[k]['mort:' + x.cause] = (compte[k]['mort:' + x.cause] || 0) + 1; } ec.forEach(function (f) { f(x); }); }
    V.sur = function (f) { ec.push(f); return V; };
    V.mois = function () { return Math.floor((V.jour % 365) / 30.42) + 1; }; V.annee = function () { return Math.floor(V.jour / 365) + 1; };
    function naitre(e, sexe, age) { var x = { n: ++num, espece: e, sexe: sexe, age: age, e: .8, couple: null, vivant: true }; V.individus.push(x); return x; }
    Object.keys(RESERVES).forEach(function (k) { V.reserves[k] = RESERVES[k][0] * .75; });
    Object.keys(G).forEach(function (e) { if (o.especes && o.especes.indexOf(e) < 0) return; for (var i = 0; i < G[e].c; i++) { naitre(e, 'f', 400 + r() * 900 | 0); naitre(e, 'm', 400 + r() * 900 | 0); } });
    function mourir(x, cause) { if (!x.vivant) return; x.vivant = false; dit('mort', { espece: x.espece, cause: cause, qui: x.n }); if (x.couple) { x.couple.couple = null; x.couple = null; } }
    function saison(k) { var m = V.mois(), ete = Math.cos((m - 1.5) / 12 * 2 * PI) * .5 + .5; return k === 'fleurs' ? .7 + .3 * Math.cos((m - 10) / 12 * 2 * PI) : .65 + .35 * ete; }
    V.maj = function () {
      V.jour++; var R = V.reserves, m = V.mois(), viv = V.individus, besoin = {};
      Object.keys(RESERVES).forEach(function (k) { var K = RESERVES[k][0] * saison(k), q = RESERVES[k][1]; R[k] = Math.max(RESERVES[k][0] * .01, R[k] + q * R[k] * (1 - R[k] / K)); });
      /* se nourrir : chacun prend selon ce qu'il trouve */
      viv.forEach(function (x) {
        x.age++; var g = G[x.espece], charge = x.age < 60 ? .5 : 1; if (x.nidEnCours && x.nidEnCours.etape === 'petits') charge += .45 * x.nidEnCours.petits / 2; var bes = .9 * Math.pow(g.m, .72) * charge / 1000, A = 0, k; for (k in g.r) A += g.r[k] * R[k] / RESERVES[k][0]; var trouve = 1.5 * A / (A + .2), pris = Math.min(trouve, 1 + (1 - x.e)) * bes; for (k in g.r) { var part = g.r[k] * R[k] / RESERVES[k][0] / A; R[k] = Math.max(0, R[k] - pris * part); }
        x.e = borne(x.e + (pris / bes - 1) * .35, 0, 1); x.f = trouve; if (x.e <= 0) mourir(x, 'faim'); else if (!x.couple && x.age > 330 && V.plein && V.plein[x.espece] && r() < .02) { x.vivant = false; dit('part', { espece: x.espece, qui: x.n }); } else { var s = 1 - Math.pow(g.an, 1 / 365), jeune = x.age < 365 ? 1.9 : 1; if (r() < s * jeune) mourir(x, r() < .22 ? 'papangue' : r() < .25 ? 'chat' : 'age'); }
      });
      V.individus = viv = viv.filter(function (x) { return x.vivant; });
      /* se mettre en couple, choisir un territoire, bâtir */
      Object.keys(G).forEach(function (e) {
        var N = NIDS[e], g = G[e], l = viv.filter(function (x) { return x.espece === e && x.age > 300; }), f = l.filter(function (x) { return x.sexe === 'f' && !x.couple; }), h = l.filter(function (x) { return x.sexe === 'm' && !x.couple; }); var couples = l.filter(function (x) { return x.sexe === 'f' && x.couple; }).length; while (f.length && h.length && couples < g.max) { var a = f.pop(), b = h.pop(); a.couple = b; b.couple = a; couples++; } V.plein = V.plein || {}; V.plein[e] = couples >= g.max;
        if (N.mois.indexOf(m) < 0) return; l.forEach(function (x) { if (x.sexe !== 'f' || !x.couple || x.nidEnCours || x.e < .55) return; var y = V.annee(); if (x.an !== y) { x.an = y; x.essais = 0; x.reussi = 0; } if (x.essais >= 3 || x.reussi >= (e === 'tuit-tuit' ? 1 : 2) || r() > .12) return; x.essais++; var n = { espece: e, mere: x, pere: x.couple, etape: 'batir', t: 0, dur: Math.round(N.construit.min + r() * (N.construit.max - N.construit.min)), oeufs: 0, petits: 0 }; x.nidEnCours = x.couple.nidEnCours = n; V.nids.push(n); dit('nid', { espece: e }); });
      });
      /* les nids : œufs, couvaison, petits, envol ; les rats en trouvent */
      V.nids.forEach(function (n) {
        var N = NIDS[n.espece], g = G[n.espece]; n.t++; if (!n.mere.vivant && n.etape !== 'fini') { n.etape = 'fini'; if (n.oeufs || n.petits) dit('perdu', { espece: n.espece }); }
        if (n.etape === 'fini') return; if (n.etape !== 'batir' && r() < 1 - Math.exp(-RISQUE * V.rats * g.ex)) { dit('pille', { espece: n.espece, oeufs: n.oeufs, petits: n.petits }); n.etape = 'fini'; n.pille = true; return; }
        if (n.etape === 'batir' && n.t >= n.dur) { n.etape = 'ponte'; n.t = 0; n.but = Math.round(N.oeufs.min + r() * (N.oeufs.max - N.oeufs.min)); } else if (n.etape === 'ponte') { n.oeufs++; if (n.oeufs >= n.but) { n.etape = 'couver'; n.t = 0; n.dur = Math.round(moyenne(N.couve)); dit('ponte', { espece: n.espece, oeufs: n.oeufs }); } }
        else if (n.etape === 'couver' && n.t >= n.dur) { n.petits = 0; for (var i = 0; i < n.oeufs; i++) if (r() < .9) n.petits++; n.oeufs = 0; n.etape = n.petits ? 'petits' : 'fini'; n.t = 0; n.dur = Math.round(moyenne(N.nid)); if (n.petits) dit('eclosion', { espece: n.espece, petits: n.petits }); }
        else if (n.etape === 'petits') { if (n.mere.f < .8 && n.petits > 1 && r() < .12) { n.petits--; dit('mort', { espece: n.espece, cause: 'faim au nid' }); } if (n.t >= n.dur) { for (var j = 0; j < n.petits; j++) naitre(n.espece, r() < .5 ? 'f' : 'm', 1); dit('envol', { espece: n.espece, petits: n.petits }); n.mere.reussi++; n.reussi = true; n.etape = 'fini'; } }
      });
      V.nids = V.nids.filter(function (n) { if (n.etape !== 'fini') return true; n.mere.nidEnCours = n.pere.nidEnCours = null; return false; }); return V;
    };
    V.jours = function (n) { for (var i = 0; i < n; i++) V.maj(); return V; };
    V.effectif = function (e) { return V.individus.filter(function (x) { return x.espece === e; }).length; };
    V.bilan = function () { var b = {}; Object.keys(G).forEach(function (e) { var c = compte[e] || {}; b[e] = { vivants: V.effectif(e), nids: c.nid || 0, pontes: c.ponte || 0, pilles: c.pille || 0, reussis: c.envol || 0, reussite: c.envol ? c.envol / ((c.envol || 0) + (c.pille || 0) + (c.perdu || 0)) : 0, faim: c['mort:faim'] || 0, papangue: c['mort:papangue'] || 0, chat: c['mort:chat'] || 0 }; }); return b; };
    return V;
  }

  /* ------------------------------------------------------------ 6. le foyer d'un couple, en 3D : ce que le décor donne aux oiseaux */
  /* o : { espece, morceaux (nombre de voyages), bord: perchoir au bord du nid, dedans: perchoir dans la coupe, materiaux: [[x, z, rayon] ou perchoir], petits, vitesse } */
  var ETAPES = ['batir', 'pondre', 'couver', 'nourrir', 'envol'];
  function foyer(o) {
    var N = NIDS[o.espece], F = Object.assign({ etape: 'batir', poses: 0, morceaux: 30, oeufs: 0, but: Math.round(moyenne(N.oeufs)), petits: [], chaleur: 0, age: 0, repas: 0, ecoute: null }, o);
    function dit(q, x) { if (F.ecoute) F.ecoute(q, x); }
    F.poser = function () { if (F.poses < F.morceaux) { F.poses++; dit('brin', F.poses); if (F.poses >= F.morceaux) { F.etape = 'pondre'; dit('fini'); } } };
    F.pondre = function () { F.oeufs++; dit('oeuf', F.oeufs); if (F.oeufs >= F.but) { F.etape = 'couver'; dit('couver'); } };
    F.couver = function (dt) { F.chaleur += dt / (F.dureeCouve || 40); if (F.chaleur >= 1 && F.oeufs) F.eclore(); };
    F.eclore = function () { F.petits = []; for (var i = 0; i < F.oeufs; i++) F.petits.push({ faim: .5 + .15 * i, age: 0, repas: 0 }); F.oeufs = 0; F.etape = 'nourrir'; dit('eclos', F.petits.length); };
    F.affame = function () { return F.petits.slice().sort(function (a, b) { return b.faim - a.faim; })[0] || null; };
    F.nourrir = function () { var p = F.affame(); if (!p) return null; p.faim = Math.max(0, p.faim - .55); p.repas++; F.repas++; p.avale = .8; dit('repas', p); return p; };
    F.maj = function (dt) { if (F.etape !== 'nourrir') return; F.petits.forEach(function (p) { p.faim = Math.min(1, p.faim + dt * .022); p.age = Math.min(1, p.age + dt / (F.dureeNid || 150) * (p.faim < .95 ? 1 : .3)); if (p.avale) p.avale = Math.max(0, p.avale - dt); }); if (F.petits.length && F.petits.every(function (p) { return p.age >= 1; })) { F.etape = 'envol'; dit('envol', F.petits.length); } };
    F.aller = function (e) { var i = ETAPES.indexOf(e); if (i < 0) return; F.poses = i > 0 ? F.morceaux : 0; F.oeufs = i === 2 ? F.but : 0; F.chaleur = 0; F.petits = []; F.etape = e; if (i >= 3) { F.oeufs = F.but; F.eclore(); if (i === 4) F.petits.forEach(function (p) { p.age = .98; }); } dit('etape', e); };
    return F;
  }
  /* Les trois gestes du foyer, pour les oiseaux du Bestiaire qui se perchent. Rien ne change pour un oiseau sans s.foyer. */
  function brancherOiseaux(B, ids) {
    var X = B.outils(), O = X.OISEAU, libre = X.lisserVol;
    function dist(a, p) { return Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z); }
    function va(s, pe) { if ((s.mode === 'pose' || s.mode === 'approche') && s.perche === pe) return s.mode === 'pose'; if (s.mode === 'approche' && s.ap) return false; if (s.mode === 'pose' && s.fiche.vol.bond && dist(s.p, pe.p) < s.fiche.vol.bond * .8) { if (!s.geste) O.bondir(s, pe); return false; } if (s.mode === 'pose' || s.mode === 'sol' || s.mode === 'eau') { X.decoller(s); return false; } if (s.mode === 'approche' || s.mode === 'vol' || (s.mode === 'envol' && s.enT > .45)) { if (s.perche && s.perche.pris === s) s.perche.pris = null; pe.pris = s; O.poserSur(s, pe); } return false; }
    function lacher(s) { s.posture = null; if (s.charge) { s.charge.mangee = true; s.charge = null; } libre(s); }
    function gesteDe(s) { return s.clips.picorer ? 'picorer' : 'manger'; } function duree(s) { return s.geste ? s.geste.d : .7; }
    function source(s) { var F = s.foyer, l = F.materiaux; return l[Math.floor(s.r() * l.length)]; }
    /* aller chercher un brin, le rapporter au bec, le poser et le tasser du corps */
    var batir = { debut: function (s) { lacher(s); s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) {
      var e = s.et, F = s.foyer; if (!F || F.etape !== 'batir') return 1; e.t += dt;
      if (e.ph === 0) { if (!e.c) e.c = source(s); if (va(s, e.c)) { e.ph = 1; e.a = .25; } else if (e.t > 16 && s.mode === 'pose') { e.c = null; e.t = 0; } return 0; }
      if (e.ph === 1) { e.a -= dt; if (e.a < 0 && !s.geste) { if (!e.g) { s.regardBut = null; s.jouer(gesteDe(s), 1.4); e.g = 1; e.a = duree(s) * .6; } else { if (s.monde.brin && !s.charge) { s.charge = s.monde.brin(s.p, F.espece); s.charge.prise = true; s.charge.par = s; } s.besoins.faim = Math.max(0, s.besoins.faim - .12); e.ph = 2; e.t = 0; } } return 0; }
      if (e.ph === 2) { if (!va(s, s.bord || F.bord)) return 0; e.ph = 3; e.a = .15; e.k = 0; return 0; }
      e.a -= dt; if (e.ph === 3 && e.a < 0 && !s.geste) { if (e.k < 2) { s.regardBut = null; s.jouer(gesteDe(s), 1.5); e.k++; e.a = duree(s) * .8; if (e.k === 1) { if (s.charge) { s.charge.mangee = true; s.charge = null; } F.poser(); } } else { e.ph = 4; e.a = 1.1; } }
      if (e.ph === 4) { s.posture = F.poses > F.morceaux * .35 ? 'couche' : null; if (e.a < 0) { s.posture = null; return 1; } } return 0;
    }, fin: lacher };
    /* couver : couché dans la coupe, il se relève pour tourner les œufs ; le partenaire prend la relève */
    var couver = { debut: function (s) { lacher(s); s.et = { t: 0, a: 3 }; }, tick: function (s, dt) {
      var e = s.et, F = s.foyer; if (!F || (F.etape !== 'couver' && F.etape !== 'pondre')) return 1; if (F.couveur && F.couveur !== s) return 2; if (!va(s, F.dedans)) return 0; F.couveur = s; e.t += dt; e.a -= dt; s.posture = e.leve > 0 ? null : 'couche'; if (e.leve > 0) { e.leve -= dt; if (e.leve <= 0) e.a = 5 + 4 * s.r(); return 0; }
      if (F.etape === 'pondre') { if (e.t > 3) { e.t = 0; F.pondre(); } return 0; } F.couver(dt); if (e.a < 0 && !s.geste) { e.leve = 1.6; s.posture = null; s.regardBut = null; s.jouer(gesteDe(s), 1); } return e.t > 24 && F.relais ? 1 : 0;
    }, fin: function (s) { if (s.foyer && s.foyer.couveur === s) { s.foyer.couveur = null; s.dernierCouve = s.t + 12; } lacher(s); } };
    /* nourrir : un insecte attrapé dans le feuillage, rapporté au bord du nid, donné au plus affamé */
    var nourrir = { debut: function (s) { lacher(s); s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) {
      var e = s.et, F = s.foyer; if (!F || F.etape !== 'nourrir') return 1; e.t += dt; if (e.ph === 0) { if (!e.pe) { var l = s.monde.perches.filter(function (p) { return (!p.pris || p.pris === s) && p !== F.bord && p !== F.dedans && (!p.genre || p.genre === 'branche') && dist(s.p, p.p) > .5; }); l.sort(function (a, b) { return Math.abs(dist(s.p, a.p) - 1.8) - Math.abs(dist(s.p, b.p) - 1.8); }); e.pe = l[Math.floor(s.r() * Math.min(6, l.length))]; if (!e.pe) return 2; } if (va(s, e.pe)) { e.ph = 1; e.a = .5 + .6 * s.r(); } return 0; }
      if (e.ph === 1) { e.a -= dt; if (e.a < 0 && !s.geste) { if (!e.g) { s.regardBut = null; s.jouer(gesteDe(s), 1.3); e.g = 1; e.a = duree(s) * .6; } else { if (!s.charge) { var i = s.monde.petite ? s.monde.petite(s.p.x, s.p.z) : s.monde.insecte(s.p.clone()); i.prise = true; i.par = s; s.charge = i; } s.besoins.faim = Math.max(0, s.besoins.faim - .15); e.ph = 2; } } return 0; }      // en cherchant, il se nourrit aussi
      if (e.ph === 2) { if (!s.bord && F.nourrisseur && F.nourrisseur !== s) { if (s.mode !== 'pose') X.sePoser(s, dt); return 0; } if (!va(s, s.bord || F.bord)) return 0; F.nourrisseur = s; e.ph = 3; e.a = .35; return 0; }
      e.a -= dt; if (e.ph === 3 && e.a < 0 && !s.geste) { s.regardBut = null; s.jouer(gesteDe(s), 1.2); e.a = duree(s) * .5; e.ph = 4; return 0; } if (e.ph === 4 && e.a < 0) { if (s.charge) { s.charge.mangee = true; s.charge = null; } F.nourrir(); e.ph = 5; e.a = .8; return 0; } return e.ph === 5 && e.a < 0 && !s.geste ? 1 : 0;
    }, fin: function (s) { if (s.foyer && s.foyer.nourrisseur === s) s.foyer.nourrisseur = null; lacher(s); } };
    (ids || ['tectec', 'vierge', 'tuit-tuit', 'merle', 'oiseau-blanc', 'oiseau-vert']).forEach(function (id) {
      var C = X.COMPORTEMENTS[id], Q = X.PRIORITES[id]; if (!C || C.batir) return; C.batir = batir; C.couver = couver; C.nourrir = nourrir; var i = Q.findIndex(function (q) { return q[0] === 'abri'; }) + 1;
      Q.splice(i, 0, ['batir', function (s) { return !!s.foyer && s.foyer.etape === 'batir' && s.besoins.faim < .8; }], ['nourrir', function (s) { return !!s.foyer && s.foyer.etape === 'nourrir'; }]);
      Q.splice(Q.findIndex(function (q) { return q[0] === 'dormir'; }), 0, ['couver', function (s) { return !!s.foyer && (s.foyer.etape === 'couver' || s.foyer.etape === 'pondre') && (!s.foyer.couveur || s.foyer.couveur === s) && !(s.foyer.relais && s.dernierCouve > s.t); }]);
    }); return true;
  }

  function verifier() {
    var m = []; LIENS.forEach(function (l) { if (!PAR[l.mangeur]) m.push('mangeur inconnu : ' + l.mangeur); if (!PAR[l.mange]) m.push('proie inconnue : ' + l.mange); if (!l.src) m.push('source : ' + l.mangeur + ' > ' + l.mange); });
    VIVANTS.forEach(function (x) { if (x.genre !== 'plante' && !x.note && !proies(x.id).length) m.push('ne mange rien : ' + x.id); if (x.fiche && !SOMMEIL[x.id]) m.push('sommeil : ' + x.id); if (!x.milieux.every(function (k) { return MILIEUX[k]; })) m.push('milieu : ' + x.id); });
    LIENS.forEach(function (l) { var a = PAR[l.mangeur], b = PAR[l.mange]; if (a && b && !a.milieux.some(function (k) { return b.milieux.indexOf(k) >= 0; })) m.push('jamais au même endroit : ' + l.mangeur + ' et ' + l.mange); });
    Object.keys(NIDS).forEach(function (k) { var n = NIDS[k]; ['oeufs', 'couve', 'nid', 'construit'].forEach(function (q) { if (!n[q] || ['source', 'repere', 'calcul'].indexOf(n[q].p) < 0) m.push('preuve : ' + k + ' ' + q); }); if (!n.src.length) m.push('source du nid : ' + k); }); return m;
  }

  var SAVOIR = {
    sujet: 'chaîne de la vie, nids et toile à La Réunion', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-ecosysteme.js',
    resume: 'Qui mange qui sur l\'île, où chacun dort, comment chaque oiseau bâtit, pond, couve et nourrit, comment la bibe tisse sa toile, et un coin de forêt qui vit seul jour après jour. Chaque lien et chaque durée porte sa preuve.',
    regles: ['Un animal n\'entre dans un monde qu\'avec ce qu\'il mange, ce qui le mange, son gîte et sa façon d\'avoir des petits.', 'Un nid se bâtit brin par brin : chaque voyage pose un morceau, avec les vrais matériaux de l\'espèce.', 'Les petits réclament ; le parent donne au plus affamé.', 'Montrer la prédation sans cruauté : on voit la chasse et le nid vide, jamais de sang.', 'Le rat et le chat ont été amenés par l\'homme : les endémiques ne savent pas s\'en défendre. Dire ce que font la SEOR et le Parc.', 'Une toile se tisse dans l\'ordre vrai : pont, cadre, rayons, spirale sèche, spirale collante.', 'Jamais de lieu précis pour le nid d\'une espèce menacée.'],
    pieges: ['Prendre les effectifs de vivre() pour des chiffres réels : ce sont des repères réglés pour tenir.', 'Donner à deux oiseaux le même perchoir au bord du nid : ils s\'attendent sans fin. Un bord chacun (oiseau.bord).', 'Copier une fiche sur une autre : l\'ONF décrit le même nid pour plusieurs oiseaux, il faut croiser.'],
    sources: Object.keys(SRC).map(function (k) { return SRC[k]; })
  };
  var API = { version: VERSION, SRC: SRC, MILIEUX: MILIEUX, VIVANTS: VIVANTS, LIENS: LIENS, SERVICES: SERVICES, NIDS: NIDS, ETAPES: ETAPES, RATS: RATS, vivant: function (id) { return PAR[id] || null; }, proies: proies, mangeurs: mangeurs, services: services, etage: etage, siDisparait: siDisparait, nid: nid, sommeil: sommeil, toile: toile, vivre: vivre, foyer: foyer, brancherOiseaux: brancherOiseaux, verifier: verifier, savoir: SAVOIR };
  global.KwFX_ECOSYSTEME = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
