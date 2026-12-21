/*!
 * KwFX TSL v1.2 : les matériaux en TSL (Three Shading Language) du cœur de KwFX (20 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * TSL est le langage de shaders de three.js : on écrit l'effet en JavaScript, en assemblant des nœuds, et three.js le traduit en WGSL
 * (WebGPU) ou en GLSL (WebGL2). Ce module range les matériaux TSL des jeux Kwélafé pour que tout jeu three.js les reprenne sans les recopier.
 *
 *   KwFX_TSL.creer({ THREE, T, renderer?, qualite?, temps? })
 *        // THREE = import('three.webgpu.js'), T = import('three.tsl.js'). Renvoie la bibliothèque, ou null (voir etat().raison)
 *        // temps : 'jeu' (défaut, le jeu appelle lib.maj(secondes) à chaque image) ou 'auto' (nœud `time` de TSL, rien à brancher)
 *
 * Les matériaux (chacun rend { materiau, regler, u }) :
 *   lib.eau(opts)        mer et lagon : vagues aux normales exactes, turquoise qui fonce avec la profondeur lue à l'écran, écume au bord
 *                        et sur les crêtes, caustiques, reflet du ciel. Le plan d'eau est horizontal (géométrie en XZ, haut = +Y).
 *   lib.lave(opts)       croûte qui se craquelle, fissures qui respirent, relief, refroidissement progressif (froid de 0 à 1)
 *   lib.lueur(opts)      letchi précieux rouge à peau granuleuse, lueur de bord, pulsation douce
 *   lib.vent(opts)       feuillage au vent : feuille 'pleine', 'palme', 'bananier' ou 'fanjan' (folioles découpées), lumière qui traverse
 *   lib.feuillage(opts)  = vent() réglé pour le feuillage tropical (bananier par défaut)
 *   lib.ventSur(m, opts) ajoute le vent à un NodeMaterial que le jeu a déjà
 *   lib.tissu(opts)      étoffe qui flotte : plis aux normales exactes, reflet de tissu, mât tenu
 *   lib.cascade(opts)    eau qui tombe : filets, bouillons au pied, bords fondus
 *   lib.pluie(opts)      rideau de pluie (traits qui tombent) à poser sur de grands plans devant la caméra
 *   lib.mouille(opts)    surface sous la pluie : elle fonce, elle brille, des ronds dans les flaques
 *   lib.brume(opts)      brume et nuages des Hauts, embruns, vapeur (nappes douces qui dérivent)
 *   lib.feu(opts)        flamme (feu de bois, fanal) sur un plan ; lib.braise(opts) : bûches et braises qui rougeoient
 *   lib.tole(opts)       tôle ondulée de kaz : ondes en relief, rouille, gouttes après la pluie
 *   lib.verre(opts)      verre du fanal (transmission), un peu de suie en haut
 *   lib.roche(opts)      type 'sable' (sable noir à paillettes d'olivine, rides, bande mouillée) ou 'basalte' (vésicules en relief)
 *   lib.ciel(opts)       dôme du ciel : dégradé, soleil, nuages qui dérivent et se font de l'ombre, voile de l'horizon, étoiles la nuit
 *   lib.nuages(opts)     nuages volumétriques (v1.2) : cumulus traversés pas à pas, ombre propre, sur une boîte ; nappe de brume (plat: true) sous la qualité 2
 * La scène :
 *   lib.heure(h)         règle le soleil et le ciel de La Réunion pour l'heure h (0 à 24) ; rend { direction, couleur, intensite, ambiance, nuit... }
 *   lib.soleil(x, y, z)  direction du soleil pour les matériaux qui laissent passer la lumière
 *   lib.eclat({ scene, camera, renderer, Bloom })   vrai éclat (bloom) : rend { rendre(), regler(), liberer() } ; Bloom = import('three-bloom.js').default
 *   lib.maj(t) ; lib.qualite() ; lib.etat()   (changer la qualité = refaire la bibliothèque avec creer())
 *   KwFX_TSL.voulu() ; KwFX_TSL.compatible(renderer) ; KwFX_TSL.catalogue() ; KwFX_TSL.conseiller(jeu) ; KwFX_TSL.cielDe(h) ; KwFX_TSL.etat()
 *
 * Chaîne de repli, toujours : sans WebGPURenderer les nœuds ne marchent pas, creer() renvoie null et le jeu garde ses matériaux
 * d'origine. KwFX_WEBGPU.choisirRendu() donne un WebGPURenderer quand le navigateur a WebGPU (et, rarement, son backend WebGL2) et un
 * WebGLRenderer classique sinon (Safari avant iOS 26, ?webgpu=0) : dans ce dernier cas, matériaux d'origine.
 * ?tsl=0 coupe tout. Aucune image à charger, aucun moteur KwFX modifié. Aucune récompense cachée, aucune voix.
 *
 * Honnêteté : testé dans Chromium (WebGPU logiciel SwiftShader, puis WebGL2) seulement. Le gain ou le coût réel sur iPhone et iPad
 * n'est pas mesuré : lancer jeux/banc-appareil/ sur l'appareil, avec et sans ?tsl=0. La qualité (0 à 4) change le nombre d'octaves de bruit
 * et coupe les détails fins (relief, caustiques) en dessous de 2. Les couleurs sont des repères d'artiste d'après photos, pas des mesures.
 */
(function (global) {
  'use strict';
  if (global.KwFX_TSL) return;
  var VERSION = '1.2', OCTAVES = [1, 1, 2, 2, 3], derniere = null, crees = 0;

  function voulu() {
    try { return !/[?&]tsl=0(&|$)/.test((global.location && global.location.search) || ''); } catch (e) { return true; }
  }
  function compatible(renderer) { return !!(renderer && renderer.isWebGPURenderer); }
  function borne(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function melange(a, b, k) { return a + (b - a) * k; }

  /* ---------- le catalogue (données pures, utilisables sans three.js) ---------- */
  var CATALOGUE = [
    { id: 'eau', nom: 'Eau, mer et lagon', pour: 'Lagon, rivière, mer des jeux de pêche, de pirates et de canyoning.',
      reglages: ['clarte (0 à 1)', 'ecume (0 à 1)', 'vagues (hauteur)', 'surface, profond (couleurs)', 'profondeurMax (mètres pour passer du turquoise au bleu)'],
      note: 'Un seul matériau pour toute la mer. Plan horizontal ; la profondeur est lue à l\'écran : poser le fond (sable) avant l\'eau.' },
    { id: 'lave', nom: 'Lave', pour: 'Piton de la Fournaise, tunnels de lave, coulées, pilon de lave.',
      reglages: ['quantite (0 à 1)', 'froid (0 à 1, la pluie ou la mer la refroidit peu à peu)', 'force', 'echelle, vitesse (à la création)'],
      note: 'La lave éclaire : ajouter une lumière ponctuelle orange au-dessus, réglée sur la même quantité.' },
    { id: 'lueur', nom: 'Lueur et letchi précieux', pour: 'Letchi précieux, lampes, braises, lumignons de Dipavali, étoiles de série.',
      reglages: ['couleur', 'lueur (couleur de la lueur)', 'intensite', 'pulsation (battements par seconde, 0 = fixe)', 'grain (relief de la peau, à la création)'],
      note: 'Le letchi précieux est rouge, jamais doré. Le vrai éclat vient de lib.eclat() (bloom).' },
    { id: 'vent', nom: 'Feuillage au vent', pour: 'Cocotiers, bananiers, fanjans, herbe, cannes : tout ce qui a un pied tenu et une pointe libre.',
      reglages: ['vent (0 à 1, branché sur la météo du jeu)', 'force', 'vitesse', 'translucide (0 à 1)', 'feuille : pleine, palme, bananier, fanjan (à la création)'],
      note: 'Les folioles sont découpées par le matériau : une palme = une simple bande, UV en long. Brancher regler({ vent }) sur KwFX_METEO.' },
    { id: 'tissu', nom: 'Étoffe qui flotte', pour: 'Drapeau de La Réunion, bannières, linge, tapis mendiant qui pend.',
      reglages: ['amplitude', 'frequence', 'vitesse', 'vent (0 à 1)', 'map (texture) ou couleur'],
      note: 'Le côté du mât reste fixe. Les plis ont leurs vraies normales : la lumière glisse dessus.' },
    { id: 'cascade', nom: 'Cascade', pour: 'Cascades, bassins, canyoning, rivières qui tombent.',
      reglages: ['debit (0 à 1)', 'vitesse', 'couleur'],
      note: 'Un plan vertical, UV en hauteur. Ajouter une nappe de lib.brume() au pied pour les embruns.' },
    { id: 'pluie', nom: 'Rideau de pluie', pour: 'Averses, avalasses, cyclones.',
      reglages: ['pluie (0 à 1)', 'vitesse', 'penche (vent qui couche la pluie)'],
      note: 'Deux ou trois grands plans devant la caméra suffisent. Une seule météo par jeu : brancher sur KwFX_METEO.' },
    { id: 'mouille', nom: 'Surface mouillée', pour: 'Sols, cours, routes et terrasses sous la pluie.',
      reglages: ['pluie (0 à 1 : ronds dans les flaques)', 'mouille (0 à 1 : la surface fonce et brille)', 'couleur ou map'],
      note: 'Le sol reste mouillé après l\'averse : baisser pluie avant mouille.' },
    { id: 'brume', nom: 'Brume, nuages et vapeur', pour: 'Hauts de l\'île, cirques, embruns de cascade, vapeur sur la lave.',
      reglages: ['densite (0 à 1)', 'vitesse', 'couleur', 'monte (la nappe s\'élève : vapeur)'],
      note: 'Des nappes posées en couches, jamais plus de cinq : chaque couche transparente coûte.' },
    { id: 'feu', nom: 'Feu de bois et braises', pour: 'Veillées, feu de camp, fanal, boucan, cuisine au feu de bois.',
      reglages: ['force (0 à 1)', 'vitesse', 'vent (la flamme se couche)'],
      note: 'lib.feu() sur deux plans croisés ; lib.braise() sur les bûches. Pas de clignotement rapide.' },
    { id: 'tole', nom: 'Tôle de kaz', pour: 'Toits de kaz, boutiques, abris, clôtures.',
      reglages: ['rouille (0 à 1)', 'gouttes (0 à 1, après la pluie)', 'couleur', 'ondes (nombre, à la création)'],
      note: 'UV : x en travers des ondes, y du faîte (1) vers la rive du toit (0). La rouille descend du haut.' },
    { id: 'verre', nom: 'Verre du fanal', pour: 'Fanal, lampe à pétrole, bocaux, vitres.',
      reglages: ['teinte', 'suie (0 à 1)'],
      note: 'Transmission vraie : coûteux. Sur appareil lent, passer simple: true (verre transparent ordinaire).' },
    { id: 'roche', nom: 'Sable noir et basalte', pour: 'Plages de sable noir, galets, coulées anciennes, falaises.',
      reglages: ['humide (0 à 1)', 'type : sable ou basalte (à la création)', 'couleur'],
      note: 'Le sable noir brille de paillettes d\'olivine vertes ; le basalte est troué de vésicules.' },
    { id: 'ciel', nom: 'Ciel de l\'île', pour: 'Fond de toute scène en extérieur : jour, coucher du soleil, nuit.',
      reglages: ['réglé par lib.heure(h)', 'nuages (0 à 1)'],
      note: 'Le même ciel sert de fond et d\'éclairage d\'environnement (PMREM) : les reflets suivent l\'heure.' },
    { id: 'nuages', nom: 'Nuages volumétriques', pour: 'Cumulus au large, nuages accrochés aux remparts des cirques, ciel de cyclone.',
      reglages: ['couverture (0 à 1)', 'densite', 'vitesse', 'pas (à la création : 10, 16 ou 26 selon la qualité)', 'proportions (l\'échelle de la boîte), echelle, opacite, devant (à la création)'],
      note: 'Un vrai volume, donc coûteux : une ou deux boîtes, loin et haut, jamais autour de la caméra ni d\'un objet. Sous la qualité 2 : nappe de brume.' }
  ];

  var SAVOIR = {
    sujet: 'tsl : matériaux en Three Shading Language', version: VERSION, date: '2026-12-21', moduleNom: 'kwelafe-fx-tsl.js',
    resume: 'Matériaux en TSL (le langage de shaders de three.js, écrit en JavaScript) rangés dans le cœur : eau à profondeur lue à l\'écran, lave, letchi précieux, feuillage découpé et translucide, étoffe, cascade, pluie, surface mouillée, brume, feu et braises, tôle de kaz, verre du fanal, sable noir et basalte, ciel selon l\'heure, nuages volumétriques, éclat (bloom) et vignette. Marche avec WebGPURenderer (WebGPU ou repli WebGL2) ; sans lui, le jeu garde ses matériaux d\'origine.',
    sources: ['Documentation three.js (TSL, NodeMaterial, bumpMap, RenderPipeline et bloom, MeshPhysicalNodeMaterial, MeshSSSNodeMaterial) consultée par Context7 le 20 décembre 2026', 'Guide TSL de three.js (nuages volumétriques : RaymarchingBox, loi de Beer à deux lobes ; brouillard volumétrique avec départ décalé), Context7, 21 décembre 2026', 'Guerrilla Games, The Real-time Volumetric Cloudscapes of Horizon Zero Dawn (SIGGRAPH 2015) : principes seulement', 'web-ocean (océan WebGPU) : écume, lueur des crêtes à contre-jour, principes seulement', 'jeux/volkan-la-pete/lave-tsl.js et decor.js : la lave, la mer et le ciel en TSL déjà en jeu', 'Photos de référence : lagon de l\'Hermitage (turquoise clair au bord, bleu après la barrière), coulées du Piton de la Fournaise', 'documentation/KWFX-TSL.md'],
    types: CATALOGUE.map(function (e) { return { id: e.id, nom: e.nom, regle: e.note }; }),
    regles: [
      'Un module TSL est une fonction creer(THREE, T) qui reçoit three.webgpu.js et three.tsl.js : le jeu les importe, le module ne les charge pas.',
      'WebGPURenderer seulement : sur un WebGLRenderer classique les NodeMaterial ne s\'affichent pas. creer() renvoie alors null et le jeu garde ses matériaux d\'origine : toujours les garder.',
      'Une famille de matériaux = un seul matériau partagé par tous les objets : un uniforme (le temps) pour tout le monde, pas un par objet.',
      'Régler par des uniformes (regler) : changer un nombre ne recompile rien ; changer la structure du graphe (qualité) oblige à refaire le matériau.',
      'Le temps vient du jeu (lib.maj(t)) pour que la pause fige l\'eau et la lave ; temps: \'auto\' pour une démonstration sans boucle.',
      'Brancher le vent et la pluie sur la météo du jeu (KwFX_METEO) : une seule météo par jeu.',
      'Déplacer des sommets ne recalcule pas les normales : les calculer soi-même. Vagues en somme de sinus = dérivée exacte ; étoffe = dérivée de l\'onde ; relief procédural = dérivées d\'écran (dFdx, dFdy) de la hauteur.',
      'Pour lire le même motif au sommet et au fragment, partir de positionGeometry (la géométrie d\'origine), pas de positionLocal ni de positionWorld.',
      'Profondeur de l\'eau : différence entre la profondeur déjà dessinée à l\'écran (viewportDepthTexture) et celle de l\'eau, matériau transparent. Le fond se dessine donc avant.',
      'Une seule feuille découpée par le matériau (masque sur les UV et alphaTest) vaut mille triangles : une palme est une bande.',
      'La lumière qui traverse une feuille se voit quand on regarde vers le soleil : émission teintée selon l\'angle entre le regard et le soleil.',
      'Le ciel sert deux fois : fond de scène et éclairage d\'environnement (PMREM), refait seulement quand l\'heure change.',
      'L\'éclat (bloom) se règle avec un seuil : seules les matières qui dépassent le blanc (lave, flamme, letchi) rayonnent. Étalonnage AgX ou ACES en sortie.',
      'Les couleurs sont des uniformes de couleur : les changer avec .value.set(), jamais en recréant le matériau.',
      'Une scène à la fois : ne construire que les matériaux de la scène affichée.',
      'Nuage volumétrique (v1.2) : le regard traverse une boîte pas à pas ; à chaque pas, un relevé décalé vers le soleil donne l\'ombre propre (loi de Beer à deux lobes). Décaler le départ d\'un pixel à l\'autre évite les bandes avec peu de pas.',
      'La mer renvoie le ciel quand on la regarde de biais (Fresnel) et la crête d\'une vague à contre-jour laisse passer la lumière : deux touches bon marché qui font le réalisme de l\'eau des grands moteurs.',
      'Un nuage peint sur le dôme paraît en relief dès qu\'on compare sa densité à celle d\'un point décalé vers le soleil : flanc éclairé, flanc à l\'ombre, cœur plus gris.'
    ],
    pieges: [
      'Testé dans Chromium (WebGPU logiciel SwiftShader puis WebGL2) seulement : le coût réel sur iPhone et iPad n\'est pas mesuré.',
      'Safari ne gère WebGPU que depuis iOS 26 : sur un appareil plus ancien, KwFX_WEBGPU choisit le WebGLRenderer classique, creer() renvoie null et le jeu garde ses matériaux d\'origine. Les nœuds tournent aussi sur le backend WebGL2 de WebGPURenderer (essai : labo, ?forcegl=1), mais le Cœur ne choisit pas ce mode de lui-même.',
      'Une capture d\'écran ne voit pas un canvas WebGPU : relire une image avec readRenderTargetPixelsAsync, ou tester le repli WebGL2.',
      'positionWorld dans un positionNode se mord la queue : déplacer à partir de positionLocal ou de positionGeometry seulement.',
      'Chaque octave de bruit coûte : 3 octaves sur toute la mer d\'un iPad ancien se paient en images par seconde. Baisser la qualité d\'abord.',
      'Sur le backend WebGL2, la qualité 4 (3 octaves sur cinq matériaux) a fait perdre le contexte en rendu logiciel : creer() la ramène à 3 sur ce backend.',
      'Le verre à transmission et l\'eau à profondeur d\'écran redessinent la scène une fois de plus : un seul de chaque par scène, et simple: true sur appareil lent.',
      'Le relief par dérivées d\'écran se voit en petits pavés de 2 pixels de près : garder la force modérée.',
      'Le nuage volumétrique ne lit pas la profondeur de la scène : un objet placé dans la boîte serait recouvert. Le poser loin et haut. Son coût sur iPhone et iPad n\'est pas mesuré : commencer par une seule boîte.',
      'Ne pas empiler avec KwFX Matières (peinture 2D sur canvas) : ce sont deux mondes, ne pas peindre deux fois la même chose.'
    ]
  };

  function conseiller(jeu) {
    jeu = jeu || {}; var l = [];
    var thematiques = { mer: 'eau', lagon: 'eau', riviere: 'eau', volcan: 'lave', lave: 'lave', lampe: 'lueur', letchi: 'lueur', jardin: 'vent', foret: 'vent', champ: 'vent', canne: 'vent', drapeau: 'tissu', tapis: 'tissu',
      cascade: 'cascade', canyoning: 'cascade', pluie: 'pluie', cyclone: 'pluie', route: 'mouille', brume: 'brume', hauts: 'brume', cirque: 'brume', feu: 'feu', veillee: 'feu', kaz: 'tole', toit: 'tole', fanal: 'verre', plage: 'roche', sable: 'roche', basalte: 'roche', ciel: 'ciel', nuit: 'ciel' };
    var id = thematiques[String(jeu.theme || '').toLowerCase()] || null;
    if (id) { var e = CATALOGUE.filter(function (x) { return x.id === id; })[0]; l.push('Pour ce thème : ' + e.nom + ' (' + e.pour + ') ' + e.note); }
    else l.push('Dire le thème du jeu (mer, volcan, cascade, pluie, kaz, veillée, plage, hauts, drapeau...) pour avoir la bonne recette.');
    if (jeu.mobile !== false) l.push('Sur iPhone et iPad : partir de la qualité 2 (deux octaves) et ne monter que si la cadence tient ; garder ?tsl=0 pour comparer.');
    if (jeu.nbMateriaux && jeu.nbMateriaux > 4) l.push('Plus de quatre matériaux TSL dans la même scène : en partager un seul par famille d\'objets.');
    if (jeu.enfants) l.push('Public enfant : pas de clignotement rapide (pulsation sous 2 battements par seconde), lueurs douces.');
    l.push('Garder le matériau d\'origine du jeu en secours : creer() renvoie null sans WebGPURenderer.');
    l.push('Régler par regler() et pas en recréant le matériau ; brancher le vent et la pluie sur la météo du jeu.');
    return { theme: id, lignes: l };
  }

  /* Le soleil de La Réunion pour une heure donnée (repère d'artiste : lever 6 h, coucher 18 h 30, le soleil passe au nord). Calcul pur, sans three.js. */
  var CIELS = [   /* heure, zénith, horizon, soleil, lumière du soleil, intensité, ambiance, nuit */
    { h: 0, z: [0.010, 0.018, 0.050], o: [0.030, 0.045, 0.090], s: [0.55, 0.62, 0.80], l: [0.55, 0.65, 0.95], i: 0.22, a: 0.22, n: 1 },
    { h: 5.2, z: [0.012, 0.022, 0.060], o: [0.060, 0.070, 0.120], s: [0.60, 0.65, 0.80], l: [0.55, 0.65, 0.95], i: 0.22, a: 0.24, n: 1 },
    { h: 6.2, z: [0.14, 0.26, 0.52], o: [0.98, 0.56, 0.36], s: [1.0, 0.62, 0.30], l: [1.0, 0.66, 0.42], i: 1.5, a: 0.5, n: 0.15 },
    { h: 8.5, z: [0.08, 0.31, 0.76], o: [0.50, 0.72, 0.90], s: [1.0, 0.95, 0.82], l: [1.0, 0.95, 0.86], i: 2.8, a: 0.85, n: 0 },
    { h: 12.5, z: [0.05, 0.27, 0.78], o: [0.42, 0.68, 0.92], s: [1.0, 0.98, 0.92], l: [1.0, 0.98, 0.94], i: 3.2, a: 1.0, n: 0 },
    { h: 16.5, z: [0.08, 0.29, 0.74], o: [0.60, 0.72, 0.84], s: [1.0, 0.90, 0.70], l: [1.0, 0.90, 0.74], i: 2.7, a: 0.85, n: 0 },
    { h: 18.1, z: [0.12, 0.20, 0.46], o: [1.0, 0.50, 0.24], s: [1.0, 0.50, 0.16], l: [1.0, 0.52, 0.26], i: 1.7, a: 0.5, n: 0.12 },
    { h: 19.3, z: [0.014, 0.026, 0.075], o: [0.085, 0.075, 0.150], s: [0.80, 0.40, 0.30], l: [0.55, 0.60, 0.90], i: 0.28, a: 0.26, n: 0.85 },
    { h: 24, z: [0.010, 0.018, 0.050], o: [0.030, 0.045, 0.090], s: [0.55, 0.62, 0.80], l: [0.55, 0.65, 0.95], i: 0.22, a: 0.22, n: 1 }
  ];
  function cielDe(h) {
    h = ((+h % 24) + 24) % 24;
    var i = 0; while (i < CIELS.length - 2 && CIELS[i + 1].h <= h) i++;
    var A = CIELS[i], B = CIELS[i + 1], k = borne((h - A.h) / (B.h - A.h), 0, 1); k = k * k * (3 - 2 * k);
    function m3(x, y) { return [melange(x[0], y[0], k), melange(x[1], y[1], k), melange(x[2], y[2], k)]; }
    var jour = (h - 6) / 12.5, el = Math.sin(borne(jour, 0, 1) * Math.PI) * 1.2, az = (jour - 0.5) * Math.PI * 0.9, nuit = melange(A.n, B.n, k);
    var d, lune = !(jour > 0.01 && jour < 0.99);
    if (!lune) { el = Math.max(el, 0.07); d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; }   /* convention des scènes : le nord, où passe le soleil, est vers +Z */
    else { var la = ((h < 12 ? h + 24 : h) - 18.5) / 11.5, ell = Math.max(0.25, Math.sin(borne(la, 0, 1) * Math.PI) * 0.9); d = [Math.sin((la - 0.5) * 2) * Math.cos(ell), Math.sin(ell), 0.45 * Math.cos(ell)]; }   /* la nuit : la lune */
    var n = Math.hypot(d[0], d[1], d[2]); d = [d[0] / n, d[1] / n, d[2] / n];
    return { heure: h, direction: d, zenith: m3(A.z, B.z), horizon: m3(A.o, B.o), disque: m3(A.s, B.s), couleur: m3(A.l, B.l), intensite: melange(A.i, B.i, k), ambiance: melange(A.a, B.a, k), nuit: nuit, lune: lune };
  }

  /* ---------- la bibliothèque, quand three.js et TSL sont là ---------- */
  function creer(o) {
    o = o || {}; derniere = null;
    var THREE = o.THREE, T = o.T || o.TSL;
    function non(raison) { derniere = raison; return null; }
    if (!voulu()) return non('coupé par ?tsl=0');
    if (!THREE || !T) return non('THREE (three.webgpu.js) ou T (three.tsl.js) manquant');
    if (o.renderer && !compatible(o.renderer)) return non('rendu WebGLRenderer classique : les nœuds TSL demandent WebGPURenderer');
    if (!THREE.MeshStandardNodeMaterial || !T.uniform || !T.mx_fractal_noise_float) return non('three.webgpu.js et three.tsl.js (r187) sont nécessaires');

    var q = borne(o.qualite == null ? 2 : Math.round(o.qualite), 0, 4), note = null;
    if (q === 4 && o.renderer && o.renderer.backend && !o.renderer.backend.isWebGPUBackend) {   /* backend WebGL2 : 3 octaves y ont fait perdre le contexte (mesuré en rendu logiciel) */
      q = 3; note = 'qualité 4 ramenée à 3 sur le backend WebGL2';
    }
    var oct = OCTAVES[q], fin = q >= 2;   /* fin : relief, caustiques et détails fins */
    var uT = T.uniform(0), t = o.temps === 'auto' && T.time ? T.time : uT;
    var vec3 = T.vec3, vec2 = T.vec2, mix = T.mix, smoothstep = T.smoothstep, float = T.float, sin = T.sin, cos = T.cos, abs = T.abs;
    var uSoleil = T.uniform(new THREE.Vector3(0.35, 0.8, -0.45)), C0 = cielDe(12.5);
    function c3(a) { return T.uniform(new THREE.Color().setRGB(a[0], a[1], a[2])); }
    var uCiel = { zenith: c3(C0.zenith), horizon: c3(C0.horizon), disque: c3(C0.disque), nuit: T.uniform(0), nuages: T.uniform(0.35), lumiere: T.uniform(1) };
    function sat(x) { return T.clamp(x, 0, 1); }
    function bruit(p, n) { return T.mx_fractal_noise_float(p, n || oct, 2, 0.5).mul(0.5).add(0.5); }
    function bruit1(p) { return T.mx_noise_float(p).mul(0.5).add(0.5); }
    function coul(v) { return T.uniform(new THREE.Color(v)); }
    function fres(puiss) { return T.pow(float(1).sub(sat(T.dot(T.normalView, T.positionViewDirection))), puiss); }
    function fournir(m, u, regler) { crees++; m.userData.kwtsl = { regler: regler }; return { materiau: m, regler: regler, u: u }; }
    function reglage(u, nombres, couleurs) {
      return function (r) {
        r = r || {};
        (nombres || []).forEach(function (k) { if (r[k] != null) u[k].value = +r[k]; });
        (couleurs || []).forEach(function (k) { if (r[k] != null) u[k].value.set(r[k]); });
      };
    }
    /* relief à partir d'une hauteur procédurale : dérivées d'écran (la recette de bumpMap, sans texture) */
    function relief(h, force) {
      var N = T.normalView, dpdx = T.dFdx(T.positionView), dpdy = T.dFdy(T.positionView);
      var r1 = T.cross(dpdy, N), r2 = T.cross(N, dpdx), det = T.dot(dpdx, r1);
      var grad = T.sign(det).mul(T.dFdx(h).mul(r1).add(T.dFdy(h).mul(r2)));
      return T.normalize(abs(det).mul(N).sub(grad.mul(force)));
    }
    /* la position dans le monde, calculée à la main : utilisable dans un positionNode */
    function mondeGeo() { return T.modelWorldMatrix.mul(T.vec4(T.positionGeometry, 1)).xyz; }
    /* la lumière qui traverse : forte quand on regarde vers le soleil */
    function contreJour(puiss) { var vue = T.normalize(T.positionWorld.sub(T.cameraPosition)); return T.pow(sat(T.dot(vue, T.normalize(uSoleil))), puiss || 3); }

    /* rampe du corps noir : braise, orange, jaune, blanc chaud */
    function rampe(h) {
      var a = mix(vec3(0.42, 0.03, 0.01), vec3(1.0, 0.30, 0.04), smoothstep(0, 0.45, h));
      var b = mix(a, vec3(1.0, 0.76, 0.26), smoothstep(0.4, 0.85, h));
      return mix(b, vec3(1.0, 0.93, 0.72), smoothstep(0.95, 1.25, h));
    }

    /* ===== eau ===== */
    var VAGUES = [[1.0, 0.25, 0.55, 1.00, 1.15], [0.6, 0.80, 0.90, 0.55, 1.55], [-0.35, 1.0, 1.60, 0.28, 2.10], [0.9, -0.5, 2.70, 0.14, 2.90]];   /* dx, dz, nombre d'onde, hauteur relative, vitesse */
    function eau(p) {
      p = p || {};
      var u = { clarte: T.uniform(p.clarte == null ? 0.6 : p.clarte), ecume: T.uniform(p.ecume == null ? 0.7 : p.ecume), vagues: T.uniform(p.vagues == null ? 0.06 : p.vagues),
        profondeurMax: T.uniform(p.profondeurMax == null ? 2.2 : p.profondeurMax), caustiques: T.uniform(p.caustiques == null ? 0.6 : p.caustiques),
        surface: coul(p.surface == null ? 0x38d6c4 : p.surface), profond: coul(p.profond == null ? 0x04467e : p.profond) };
      var ecran = p.profondeur !== 'fixe' && !!T.viewportDepthTexture;
      var m = new THREE.MeshStandardNodeMaterial({ roughness: p.roughness == null ? 0.07 : p.roughness, metalness: 0, transparent: ecran });
      var g = T.positionGeometry, ech = p.echelle || 1, h = float(0), dx = float(0), dz = float(0);
      VAGUES.forEach(function (v) {
        var n = Math.hypot(v[0], v[1]), kx = v[0] / n * v[2] * ech, kz = v[1] / n * v[2] * ech, ph = g.x.mul(kx).add(g.z.mul(kz)).add(t.mul(v[4]));
        h = h.add(sin(ph).mul(v[3])); dx = dx.add(cos(ph).mul(v[3] * kx)); dz = dz.add(cos(ph).mul(v[3] * kz));
      });
      m.positionNode = T.positionLocal.add(vec3(0, h.mul(u.vagues), 0));
      var fx = g.x.mul(ech), fz = g.z.mul(ech);
      var n1 = bruit(vec3(fx.mul(0.9).add(t.mul(0.12)), fz.mul(0.9).sub(t.mul(0.09)), t.mul(0.10)));
      var nl = vec3(dx.mul(u.vagues).negate(), 1, dz.mul(u.vagues).negate());
      if (fin) {   /* clapot fin : deux bruits décalés donnent une petite pente */
        var n2 = bruit1(vec3(fx.mul(3.1).sub(t.mul(0.35)), fz.mul(3.1).add(t.mul(0.28)), t.mul(0.4))), n3 = bruit1(vec3(fx.mul(3.1).add(11.3).add(t.mul(0.31)), fz.mul(3.1).sub(7.7), t.mul(0.37)));
        nl = nl.add(vec3(n2.sub(0.5).mul(0.22), 0, n3.sub(0.5).mul(0.22)));
      }
      m.normalNode = T.transformNormalToView(T.normalize(nl));
      var prof;
      if (ecran) { var metres = T.linearDepth(T.viewportDepthTexture()).sub(T.linearDepth()).mul(T.cameraFar.sub(T.cameraNear)); prof = sat(metres.div(u.profondeurMax)); }
      else prof = sat(float(1).sub(u.clarte).add(n1.mul(0.3)));
      var teinte = mix(u.surface, u.profond, smoothstep(0.05, 1, prof.mul(float(1.5).sub(u.clarte))));
      var crete = smoothstep(1.05, 1.7, h.add(n1.sub(0.5).mul(1.2)));
      var bord = ecran ? smoothstep(0.16, 0.0, prof.add(n1.sub(0.5).mul(0.12)).add(sin(t.mul(0.9).add(fx.mul(1.3))).mul(0.02))) : float(0);
      var mousse = sat(crete.mul(0.5).add(bord)).mul(u.ecume);
      /* v1.2 : à l'horizon la mer renvoie le ciel (Fresnel), même sans éclairage d'environnement */
      var rasant = fres(5).mul(p.reflet == null ? 0.55 : p.reflet).mul(float(1).sub(mousse));
      m.colorNode = mix(mix(teinte, mix(uCiel.horizon, uCiel.zenith, 0.35), rasant), vec3(0.97, 0.99, 0.98), mousse);
      /* v1.2 : à contre-jour, la crête de la vague laisse passer la lumière (vert d'eau) */
      var emis = !fin ? null : u.surface.mul(smoothstep(0.25, 1.4, h)).mul(contreJour(4)).mul(uCiel.lumiere).mul(p.traverse == null ? 0.45 : p.traverse);
      m.roughnessNode = mix(float(m.roughness), float(0.55), mousse);
      if (ecran) m.opacityNode = sat(mix(float(0.42), float(0.97), smoothstep(0, 0.7, prof)).add(mousse));
      if (fin) {   /* caustiques : un réseau de lignes claires dans l'eau peu profonde */
        var c1 = bruit1(vec3(fx.mul(2.2).add(t.mul(0.25)), fz.mul(2.2), t.mul(0.35))), c2 = bruit1(vec3(fx.mul(2.2).sub(t.mul(0.2)).add(5.1), fz.mul(2.2).add(t.mul(0.22)), t.mul(0.3)));
        var res = T.pow(float(1).sub(abs(c1.sub(c2)).mul(2.2)).max(0), 7);
        emis = emis.add(vec3(0.75, 1.0, 0.92).mul(res).mul(float(1).sub(prof)).mul(u.caustiques).mul(uCiel.lumiere).mul(0.35));
      }
      if (emis) m.emissiveNode = emis;
      return fournir(m, u, reglage(u, ['clarte', 'ecume', 'vagues', 'profondeurMax', 'caustiques'], ['surface', 'profond']));
    }

    /* ===== lave ===== */
    function lave(p) {
      p = p || {};
      var u = { quantite: T.uniform(p.quantite == null ? 0.8 : p.quantite), froid: T.uniform(p.froid ? +p.froid : 0), force: T.uniform(p.force == null ? 2.2 : p.force) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7, metalness: 0 });
      var pos = T.positionWorld.mul(p.echelle || 2.4).sub(vec3(0, 0, t.mul(p.vitesse == null ? 0.18 : p.vitesse)));
      var n1 = bruit(pos), n2 = bruit(pos.mul(2.3).add(vec3(7, 3, 5)));
      var plaque = sat(abs(n1.sub(0.5)).mul(5.5));                            /* 0 dans la fissure, 1 au cœur de la plaque */
      var fissure = smoothstep(float(0.16).add(u.quantite.mul(0.3)), 0.0, plaque.add(n2.sub(0.5).mul(0.2)));   /* plus il y a de lave, plus les fissures s'ouvrent */
      var souffle = sin(t.mul(0.7).add(n2.mul(6.28))).mul(0.5).add(0.5);      /* les fissures respirent lentement */
      var vivant = u.quantite.mul(float(1).sub(u.froid.mul(0.92)));
      var chaleur = vivant.mul(fissure.mul(float(0.8).add(souffle.mul(0.4))).add(smoothstep(0.6, 0.9, n2).mul(0.12)));
      var croute = mix(vec3(0.02, 0.018, 0.02), vec3(0.11, 0.075, 0.062), n2.mul(plaque));
      var refroidi = mix(croute, vec3(0.20, 0.22, 0.25).mul(n2.mul(0.6).add(0.5)), u.froid.mul(0.7));
      m.colorNode = mix(refroidi, vec3(0.5, 0.10, 0.03), sat(chaleur).mul(0.5));
      m.emissiveNode = rampe(chaleur.mul(1.15)).mul(smoothstep(0.03, 0.4, chaleur)).mul(u.force);
      m.roughnessNode = mix(float(0.45), float(0.9), plaque);
      if (fin) m.normalNode = relief(smoothstep(0.0, 0.5, plaque).mul(0.7).add(n2.mul(0.5)), p.relief == null ? 0.06 : p.relief);
      return fournir(m, u, function (r) {
        r = r || {};
        if (r.quantite != null) u.quantite.value = +r.quantite;
        if (r.force != null) u.force.value = +r.force;
        if (r.froid != null) u.froid.value = r.froid === true ? 1 : borne(+r.froid, 0, 1);
      });
    }

    /* ===== lueur : le letchi précieux ===== */
    function lueur(p) {
      p = p || {};
      var u = { couleur: coul(p.couleur == null ? 0xb3122b : p.couleur), lueur: coul(p.lueur == null ? 0xff4a2e : p.lueur),
        intensite: T.uniform(p.intensite == null ? 1.6 : p.intensite), pulsation: T.uniform(p.pulsation == null ? 0.8 : p.pulsation) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: p.roughness == null ? 0.5 : p.roughness, metalness: 0 });
      var g = T.positionGeometry.mul(p.grain == null ? 26 : p.grain);
      var cellule = T.mx_worley_noise_float ? T.mx_worley_noise_float(g) : bruit1(g);   /* les petites bosses de la peau du letchi */
      var bosse = float(1).sub(sat(cellule.mul(1.25)));
      m.colorNode = mix(u.couleur.mul(0.55), u.couleur.mul(1.25).add(vec3(0.10, 0.02, 0.03)), bosse);
      if (fin && p.grain !== 0) m.normalNode = relief(bosse, p.relief == null ? 0.012 : p.relief);
      var batt = sin(t.mul(u.pulsation).mul(6.2831853)).mul(0.5).add(0.5);
      m.emissiveNode = u.lueur.mul(fres(p.bord || 2.2).mul(1.6).add(bosse.mul(0.10)).add(0.05)).mul(float(0.75).add(batt.mul(0.25))).mul(u.intensite);
      return fournir(m, u, reglage(u, ['intensite', 'pulsation'], ['couleur', 'lueur']));
    }

    /* ===== vent, feuillage ===== */
    function masqueFeuille(type, p_folioles) {   /* rend { masque, nervure } d'après les UV : x en travers (0 à 1), y le long de la feuille */
      var uv = T.uv(), a = abs(uv.x.sub(0.5)).mul(2), y = uv.y;
      var env = T.pow(sin(sat(y).mul(3.14159)), 0.55);
      if (type === 'palme') { var s = T.fract(y.mul(p_folioles || 12).sub(a.mul(2.0))); return { masque: T.step(a, env.mul(0.96).add(0.03)).mul(T.max(T.step(a, 0.08), T.step(0.24, s))), nervure: T.step(a, 0.08) }; }
      if (type === 'fanjan') { var s1 = T.fract(y.mul(p_folioles || 15).sub(a.mul(1.2))), dent = T.fract(a.mul(5).add(y.mul(2))); return { masque: T.step(a, env.mul(0.95).add(0.03)).mul(T.max(T.step(a, 0.06), T.step(float(0.2).add(dent.mul(0.22)), s1))), nervure: T.step(a, 0.06) }; }
      if (type === 'bananier') {
        var bande = T.floor(y.mul(11)), dechire = T.step(T.hash(bande.add(3.7)), 0.45).mul(T.step(T.fract(y.mul(11)), 0.07)).mul(T.step(T.hash(bande.add(9.1)).mul(0.5).add(0.3), a));
        return { masque: T.step(a, T.pow(sin(sat(y.mul(0.94).add(0.03)).mul(3.14159)), 0.4)).mul(float(1).sub(dechire)), nervure: T.max(T.step(a, 0.06), T.step(T.fract(y.mul(34).sub(a.mul(1.2))), 0.12).mul(0.35)) };
      }
      return null;
    }
    function balancement(p, u) {
      var axeUV = p.axe === 'uv', poids = axeUV ? T.uv().y : sat(T.positionGeometry.y.div(p.hauteur || 1)); poids = poids.mul(poids);
      var w = mondeGeo(), dir = p.direction || [1, 0.35], dn = Math.hypot(dir[0], dir[1]), ax = dir[0] / dn, az = dir[1] / dn;
      var front = w.x.mul(ax).add(w.z.mul(az));
      var rafale = sin(front.mul(0.55).sub(t.mul(u.vitesse).mul(0.9))).mul(0.5).add(0.5);              /* la rafale traverse la scène */
      var fremit = sin(t.mul(u.vitesse).mul(3.1).add(w.x.mul(2.3)).add(w.z.mul(1.7)).add(T.positionGeometry.y.mul(3)));
      var amp = u.force.mul(float(0.2).add(u.vent.mul(0.8))).mul(poids);
      var pousse = amp.mul(float(0.35).add(rafale.mul(u.vent).mul(1.1))), tremble = amp.mul(fremit).mul(0.22);
      return T.positionLocal.add(vec3(pousse.mul(ax).add(tremble), pousse.mul(-0.35), pousse.mul(az).add(tremble.mul(0.6))));
    }
    function ventSur(m, p) {
      p = p || {};
      var u = { vent: T.uniform(p.vent == null ? 0.4 : p.vent), force: T.uniform(p.force == null ? 0.12 : p.force), vitesse: T.uniform(p.vitesse == null ? 1.6 : p.vitesse) };
      m.positionNode = balancement(p, u);
      return { regler: reglage(u, ['vent', 'force', 'vitesse']), u: u };
    }
    function vent(p) {
      p = p || {};
      var u = { vent: T.uniform(p.vent == null ? 0.4 : p.vent), force: T.uniform(p.force == null ? 0.12 : p.force), vitesse: T.uniform(p.vitesse == null ? 1.6 : p.vitesse),
        couleur: coul(p.couleur == null ? 0x2f7a2c : p.couleur), translucide: T.uniform(p.translucide == null ? 0.7 : p.translucide) };
      var m = new THREE.MeshStandardNodeMaterial({ map: p.map || null, roughness: p.roughness == null ? 0.55 : p.roughness, metalness: 0, side: THREE.DoubleSide });
      m.positionNode = balancement(p, u);
      var f = masqueFeuille(p.feuille, p.folioles), base = p.map ? T.texture(p.map).rgb : u.couleur, uv = T.uv();
      var teinte = base.mul(float(0.78).add(bruit1(vec3(uv.x.mul(3), uv.y.mul(7), 0)).mul(0.4)));
      if (f) { teinte = mix(teinte, teinte.mul(1.5).add(vec3(0.06, 0.08, 0.0)), f.nervure); m.opacityNode = f.masque; m.alphaTest = 0.5; }
      else if (p.alphaTest != null) m.alphaTest = p.alphaTest;
      m.colorNode = teinte;
      m.emissiveNode = teinte.mul(vec3(1.0, 1.25, 0.45)).mul(contreJour(2.5)).mul(u.translucide).mul(uCiel.lumiere).mul(1.4);   /* la lumière traverse la feuille */
      return fournir(m, u, reglage(u, ['vent', 'force', 'vitesse', 'translucide'], ['couleur']));
    }
    function feuillage(p) { p = Object.assign({ feuille: 'bananier', axe: 'uv', force: 0.22, couleur: 0x3f8f2e, translucide: 0.9 }, p || {}); return vent(p); }

    /* ===== étoffe ===== */
    function tissu(p) {
      p = p || {};
      var larg = p.largeur || 1;
      var u = { amplitude: T.uniform(p.amplitude == null ? 0.075 * larg : p.amplitude), frequence: T.uniform(p.frequence == null ? 5.2 / larg : p.frequence),
        vitesse: T.uniform(p.vitesse == null ? 3.4 : p.vitesse), vent: T.uniform(p.vent == null ? 0.5 : p.vent), couleur: coul(p.couleur == null ? 0xdddddd : p.couleur) };
      var M = THREE.MeshPhysicalNodeMaterial || THREE.MeshStandardNodeMaterial;
      var m = new M({ roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
      if (THREE.MeshPhysicalNodeMaterial && THREE.Color) { m.sheen = 0.5; m.sheenRoughness = 0.5; m.sheenColor = new THREE.Color(0xffffff); }
      var g = T.positionGeometry, tenu = sat(g.x.add(larg / 2).div(larg)), force = float(0.35).add(u.vent.mul(0.9));
      var a1 = g.x.mul(u.frequence).sub(t.mul(u.vitesse)).add(g.y.mul(1.4)), a2 = g.x.mul(u.frequence).mul(1.9).sub(t.mul(u.vitesse).mul(1.6)).sub(g.y.mul(2.6)).add(1.7);
      var prise = tenu.mul(0.85).add(tenu.mul(tenu).mul(0.3)), amp = u.amplitude.mul(force);
      var onde = sin(a1).add(sin(a2).mul(0.35));
      var tombe = tenu.mul(tenu).mul(float(1).sub(sat(u.vent.mul(1.6)))).mul(larg * 0.22);     /* sans vent, le bord libre retombe */
      m.positionNode = T.positionLocal.add(vec3(0, tombe.negate(), onde.mul(amp).mul(prise)));
      var dzdx = cos(a1).mul(u.frequence).add(cos(a2).mul(u.frequence).mul(0.665)).mul(amp).mul(prise);
      var dzdy = cos(a1).mul(1.4).sub(cos(a2).mul(0.91)).mul(amp).mul(prise);
      var nl = T.normalize(vec3(dzdx.negate(), dzdy.negate(), 1));
      m.normalNode = T.transformNormalToView(T.normalize(T.modelNormalMatrix.mul(nl))).mul(T.faceDirection);
      var trame = fin ? float(0.94).add(sin(T.uv().x.mul(520)).mul(sin(T.uv().y.mul(360))).mul(0.06)) : float(1);
      m.colorNode = (p.map ? T.texture(p.map).rgb : u.couleur).mul(trame);
      return fournir(m, u, reglage(u, ['amplitude', 'frequence', 'vitesse', 'vent'], ['couleur']));
    }

    /* ===== cascade ===== */
    function cascade(p) {
      p = p || {};
      var u = { debit: T.uniform(p.debit == null ? 0.7 : p.debit), vitesse: T.uniform(p.vitesse == null ? 1.0 : p.vitesse), couleur: coul(p.couleur == null ? 0xbfe9f2 : p.couleur) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.25, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false });
      var uv = T.uv(), chute = T.pow(float(1).sub(uv.y), 1.35);                                  /* l'eau accélère en tombant */
      var filets = bruit(vec3(uv.x.mul(p.filets || 22), chute.mul(3.2).sub(t.mul(u.vitesse).mul(1.9)), 0.0));
      var gros = bruit1(vec3(uv.x.mul(5), chute.mul(1.4).sub(t.mul(u.vitesse).mul(1.2)), 3.3));
      var blanc = smoothstep(float(0.72).sub(u.debit.mul(0.4)), 0.95, filets.mul(0.7).add(gros.mul(0.45)));
      var bouillon = smoothstep(0.2, 0.0, uv.y).mul(bruit1(vec3(uv.x.mul(9), t.mul(2.2), uv.y.mul(14))).mul(0.6).add(0.55));
      var bordX = smoothstep(0.0, 0.14, uv.x).mul(smoothstep(1.0, 0.86, uv.x)), haut = smoothstep(1.0, 0.94, uv.y);
      var eauC = mix(u.couleur.mul(0.55), vec3(1, 1, 1), sat(blanc.add(bouillon)));
      m.colorNode = eauC;
      m.emissiveNode = eauC.mul(sat(blanc.mul(0.5).add(bouillon)).mul(0.22)).mul(uCiel.lumiere);
      m.opacityNode = sat(float(0.38).add(u.debit.mul(0.3)).add(blanc.mul(0.5)).add(bouillon)).mul(bordX).mul(haut).mul(sat(u.debit.mul(3)));
      return fournir(m, u, reglage(u, ['debit', 'vitesse'], ['couleur']));
    }

    /* ===== pluie : le rideau ===== */
    function pluie(p) {
      p = p || {};
      var u = { pluie: T.uniform(p.pluie == null ? 0.6 : p.pluie), vitesse: T.uniform(p.vitesse == null ? 1.0 : p.vitesse), penche: T.uniform(p.penche == null ? 0.1 : p.penche) };
      var m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      var uv = T.uv(), n = p.colonnes || 170, x = uv.x.add(uv.y.mul(u.penche)).mul(n), col = T.floor(x), fx = T.fract(x);
      var hz = T.hash(col.add(p.graine || 1.3)), y = T.fract(uv.y.mul(p.etirement || 2.2).add(t.mul(u.vitesse).mul(hz.mul(0.8).add(1.6))).add(hz.mul(7.3)));
      var trait = smoothstep(0.09, 0.0, abs(fx.sub(0.5))).mul(smoothstep(0.0, 0.05, y)).mul(smoothstep(0.3, 0.06, y));
      var actif = T.step(hz, u.pluie.mul(0.95).add(0.05));
      m.colorNode = vec3(0.82, 0.88, 0.96).mul(uCiel.lumiere.mul(0.7).add(0.3));
      m.opacityNode = trait.mul(actif).mul(u.pluie.mul(0.3).add(0.1)).mul(smoothstep(0.0, 0.1, uv.y)).mul(smoothstep(1.0, 0.9, uv.y)).mul(sat(u.pluie.mul(8)));
      return fournir(m, u, reglage(u, ['pluie', 'vitesse', 'penche']));
    }

    /* ===== surface mouillée ===== */
    function ronds(pw, force) {   /* les ronds des gouttes dans les flaques : une goutte par case, qui s'élargit et s'efface */
      var c = pw.xz.mul(3.2), id = T.floor(c), f = T.fract(c).sub(0.5), hz = T.hash(id.x.mul(17.0).add(id.y.mul(131.0)).add(4.2));
      var age = T.fract(t.mul(0.9).add(hz.mul(5.0))), d = T.length(f.add(vec2(hz.sub(0.5).mul(0.3), T.fract(hz.mul(7.7)).sub(0.5).mul(0.3))));
      return sin(d.sub(age.mul(0.42)).mul(46)).mul(smoothstep(0.06, 0.0, abs(d.sub(age.mul(0.42))))).mul(float(1).sub(age)).mul(force);
    }
    function mouille(p) {
      p = p || {};
      var u = { pluie: T.uniform(p.pluie == null ? 0.6 : p.pluie), mouille: T.uniform(p.mouille == null ? 0.8 : p.mouille), couleur: coul(p.couleur == null ? 0x6b655e : p.couleur) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
      var pw = T.positionWorld, grain = bruit(pw.mul(p.echelle || 1.4)), fine = bruit1(pw.mul(9));
      var flaque = smoothstep(float(0.8).sub(u.mouille.mul(0.2)), float(0.86).sub(u.mouille.mul(0.14)), grain).mul(u.mouille);       /* les creux se remplissent */
      var base = (p.map ? T.texture(p.map).rgb : u.couleur).mul(float(0.75).add(fine.mul(0.5)));
      m.colorNode = base.mul(float(1).sub(u.mouille.mul(0.5))).mul(float(1).sub(flaque.mul(0.3)));
      m.roughnessNode = mix(mix(float(p.roughness == null ? 0.9 : p.roughness), float(0.62), u.mouille), float(0.04), flaque);
      if (fin) m.normalNode = relief(fine.mul(float(1).sub(flaque)).mul(0.5).add(ronds(pw, flaque.mul(u.pluie)).mul(0.5)), 0.02);
      return fournir(m, u, reglage(u, ['pluie', 'mouille'], ['couleur']));
    }

    /* ===== brume, nuages, vapeur ===== */
    function brume(p) {
      p = p || {};
      var u = { densite: T.uniform(p.densite == null ? 0.6 : p.densite), vitesse: T.uniform(p.vitesse == null ? 1.0 : p.vitesse), couleur: coul(p.couleur == null ? 0xf2f5f7 : p.couleur) };
      var m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      var uv = T.uv(), pw = T.positionWorld.mul(p.echelle || 0.35), monte = p.monte ? 1 : 0;
      var n = bruit(vec3(pw.x.add(t.mul(u.vitesse).mul(0.06)), pw.y.mul(1.6).sub(t.mul(u.vitesse).mul(0.22 * monte)), pw.z.add(t.mul(u.vitesse).mul(0.03))));
      var c = uv.sub(0.5).mul(2), bord = smoothstep(1.0, 0.25, T.length(c.mul(vec2(1, p.monte ? 0.9 : 1.15))));
      var haut = p.monte ? smoothstep(1.0, 0.2, uv.y).mul(smoothstep(0.0, 0.12, uv.y)) : float(1);
      m.colorNode = u.couleur.mul(uCiel.lumiere.mul(0.82).add(0.18));
      m.opacityNode = smoothstep(float(0.62).sub(u.densite.mul(0.42)), 0.92, n).mul(bord).mul(haut).mul(u.densite.mul(0.75).add(0.1)).mul(sat(u.densite.mul(6)));
      return fournir(m, u, reglage(u, ['densite', 'vitesse'], ['couleur']));
    }

    /* ===== feu et braises ===== */
    function feu(p) {
      p = p || {};
      var u = { force: T.uniform(p.force == null ? 0.8 : p.force), vitesse: T.uniform(p.vitesse == null ? 1.0 : p.vitesse), vent: T.uniform(p.vent == null ? 0.1 : p.vent) };
      var m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      var uv = T.uv(), y = uv.y, decal = p.graine || 0;
      var n = bruit(vec3(uv.x.mul(2.4).add(decal), y.mul(2.6).sub(t.mul(u.vitesse).mul(1.7)), t.mul(u.vitesse).mul(0.5).add(decal)));
      var n2 = bruit1(vec3(uv.x.mul(5.5).sub(decal), y.mul(5).sub(t.mul(u.vitesse).mul(2.6)), decal));
      var x = uv.x.mul(2).sub(1).add(n.sub(0.5).mul(0.7).mul(y)).sub(u.vent.mul(y).mul(y).mul(0.9));
      var corps = T.pow(float(1).sub(y), 0.75).mul(float(0.5).add(u.force.mul(0.45)).add(n.mul(0.35))).sub(T.pow(abs(x), 1.5).mul(float(0.7).add(y.mul(0.9)))).add(n2.sub(0.5).mul(0.2));
      var ardeur = smoothstep(0.0, 0.42, corps).mul(smoothstep(0.0, 0.06, y));
      m.colorNode = rampe(ardeur.mul(1.2).mul(float(1.05).sub(y.mul(0.55)))).mul(ardeur).mul(float(0.9).add(u.force.mul(1.1)));
      m.opacityNode = ardeur;
      return fournir(m, u, reglage(u, ['force', 'vitesse', 'vent']));
    }
    function braise(p) {
      p = p || {};
      var u = { force: T.uniform(p.force == null ? 0.8 : p.force) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
      var g = T.positionWorld.mul(p.echelle || 7), n1 = bruit(g), n2 = bruit1(g.mul(2.7).add(3.1));
      var veine = smoothstep(0.2, 0.0, abs(n1.sub(0.5)).mul(2)), souffle = sin(t.mul(0.9).add(n2.mul(6.28))).mul(0.5).add(0.5);
      var chaud = u.force.mul(veine.mul(float(0.55).add(souffle.mul(0.45))).add(smoothstep(0.62, 0.9, n2).mul(0.5)));
      m.colorNode = mix(vec3(0.03, 0.025, 0.022), vec3(0.28, 0.24, 0.22), smoothstep(0.55, 0.95, n2).mul(float(1).sub(veine)));   /* charbon et cendre */
      m.emissiveNode = rampe(chaud).mul(smoothstep(0.05, 0.4, chaud)).mul(2.4);
      return fournir(m, u, reglage(u, ['force']));
    }

    /* ===== tôle de kaz ===== */
    function tole(p) {
      p = p || {};
      var u = { rouille: T.uniform(p.rouille == null ? 0.45 : p.rouille), gouttes: T.uniform(p.gouttes == null ? 0 : p.gouttes), couleur: coul(p.couleur == null ? 0xb9c2c8 : p.couleur) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide });
      var uv = T.uv(), ondes = p.ondes || 14, phase = uv.x.mul(ondes * 6.2831853), creux = sin(phase).mul(0.5).add(0.5);
      var pw = T.positionWorld, tache = bruit(pw.mul(p.echelle || 2.2)), fine = bruit1(pw.mul(14));
      var coule = bruit1(vec3(uv.x.mul(ondes * 0.9), uv.y.mul(1.6), 2.2));                                  /* coulures le long des ondes */
      var rz = smoothstep(float(1.02).sub(u.rouille.mul(0.75)), float(1.18).sub(u.rouille.mul(0.6)), tache.mul(0.75).add(coule.mul(0.3)).add(float(1).sub(creux).mul(0.12)).add(uv.y.mul(0.12)));
      var rouilleC = mix(vec3(0.42, 0.17, 0.06), vec3(0.20, 0.08, 0.04), fine);
      m.colorNode = mix(u.couleur.mul(float(0.7).add(fine.mul(0.25))).mul(float(0.8).add(creux.mul(0.25))), rouilleC, rz);
      var rug = mix(float(0.5), float(0.95), rz), h = sin(phase).mul(0.5);
      m.metalnessNode = mix(float(0.5), float(0.03), rz);
      if (fin) {   /* gouttes restées dans les creux après la pluie */
        var c = vec2(uv.x.mul(ondes), uv.y.mul(p.rangs || 26)), id = T.floor(c), f = T.fract(c).sub(0.5), hz = T.hash(id.x.mul(13.0).add(id.y.mul(71.0)).add(1.1));
        var goutte = smoothstep(0.16, 0.0, T.length(f.mul(vec2(1.0, 0.55)).add(vec2(0, hz.sub(0.5).mul(0.3))))).mul(T.step(hz, u.gouttes.mul(0.6)));
        h = h.add(goutte.mul(0.9)); rug = mix(rug, float(0.03), goutte);
      }
      m.roughnessNode = rug;
      m.normalNode = relief(h, p.relief == null ? 0.022 : p.relief);
      return fournir(m, u, reglage(u, ['rouille', 'gouttes'], ['couleur']));
    }

    /* ===== verre du fanal ===== */
    function verre(p) {
      p = p || {};
      var u = { teinte: coul(p.teinte == null ? 0xf4fbff : p.teinte), suie: T.uniform(p.suie == null ? 0.3 : p.suie) };
      var vrai = !p.simple && !!THREE.MeshPhysicalNodeMaterial, m;
      if (vrai) { m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.05, metalness: 0, transmission: 1, thickness: p.epaisseur == null ? 0.02 : p.epaisseur, ior: 1.5, side: THREE.DoubleSide }); }
      else { m = new THREE.MeshStandardNodeMaterial({ roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.opacityNode = fres(2).mul(0.5).add(0.14); }
      var noir = smoothstep(0.55, 1.0, T.uv().y).mul(u.suie);
      m.colorNode = mix(u.teinte, vec3(0.10, 0.08, 0.06), noir);
      m.roughnessNode = mix(float(0.05), float(0.6), noir);
      return fournir(m, u, reglage(u, ['suie'], ['teinte']));
    }

    /* ===== sable noir et basalte ===== */
    function roche(p) {
      p = p || {};
      var sable = p.type !== 'basalte';
      var u = { humide: T.uniform(p.humide == null ? 0 : p.humide), couleur: coul(p.couleur == null ? (sable ? 0x2a2729 : 0x3a3634) : p.couleur),
        rivage: T.uniform(p.rivage == null ? -1e6 : p.rivage), largeur: T.uniform(p.largeur == null ? 1.5 : p.largeur) };
      var m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
      var pw = T.positionWorld, n = bruit(pw.mul(p.echelle || (sable ? 0.8 : 1.6)));
      var axe = p.axe === 'x' ? pw.x : pw.z, vague = sin(t.mul(0.5).add(pw.x.mul(0.6))).mul(0.12);
      var bande = sat(u.humide.add(smoothstep(u.rivage.add(u.largeur).add(vague), u.rivage.add(vague), axe.mul(p.sens || 1))));   /* la bande que la vague vient de mouiller */
      var h, teinte;
      if (sable) {
        var grainS = bruit1(pw.mul(p.grain || 38)), ride = sin(pw.x.mul(9).add(pw.z.mul(3.5)).add(n.mul(7))).mul(0.5).add(0.5);
        teinte = u.couleur.mul(float(0.84).add(grainS.mul(0.32))).add(vec3(0.03, 0.025, 0.02).mul(n));
        if (fin) {   /* paillettes d'olivine : de petits grains verts qui s'allument selon l'angle du regard */
          var c = pw.xz.mul(95), hz = T.hash(T.floor(c.x).mul(7.0).add(T.floor(c.y).mul(113.0)).add(0.7));
          var angle = T.fract(hz.mul(31.0).add(T.dot(T.positionViewDirection, vec3(3.1, 5.3, 7.7))));
          var paillette = T.step(0.955, hz).mul(smoothstep(0.75, 1.0, angle));
          m.emissiveNode = vec3(0.55, 0.85, 0.30).mul(paillette).mul(uCiel.lumiere).mul(float(1).sub(bande.mul(0.6))).mul(0.55);
        }
        h = ride.mul(0.5).add(grainS.mul(0.5));
        if (fin) m.normalNode = relief(h, 0.008);
      } else {
        var cell = T.mx_worley_noise_float ? T.mx_worley_noise_float(pw.mul(p.vesicules || 15)) : bruit1(pw.mul(9));
        var trou = smoothstep(0.26, 0.1, cell).mul(smoothstep(0.35, 0.6, n)), fineB = bruit1(pw.mul(22));   /* les vésicules viennent par plages */
        teinte = mix(u.couleur.mul(float(0.65).add(n.mul(0.7))), vec3(0.03, 0.027, 0.027), trou.mul(0.7)).add(vec3(0.05, 0.025, 0.012).mul(smoothstep(0.6, 0.9, n)));
        h = n.mul(0.8).add(fineB.mul(0.25)).sub(trou.mul(0.7));
        if (fin) m.normalNode = relief(h, 0.035);
      }
      m.colorNode = teinte.mul(float(1).sub(bande.mul(0.5)));
      m.roughnessNode = mix(float(sable ? 0.92 : 0.85), float(0.12), bande.mul(sable ? 0.9 : 0.7));
      return fournir(m, u, reglage(u, ['humide', 'rivage', 'largeur'], ['couleur']));
    }

    /* ===== ciel ===== */
    function ciel(p) {
      p = p || {};
      var m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
      var d = T.normalize(T.positionGeometry), s = T.normalize(uSoleil), haut = sat(d.y);
      var fond = mix(uCiel.horizon, uCiel.zenith, T.pow(haut, 0.42));
      var c = sat(T.dot(d, s)), halo = T.pow(c, 9).mul(0.35).add(T.pow(c, 90).mul(0.9)), disque = smoothstep(0.9993, 0.9997, c).mul(mix(float(30), float(2.5), uCiel.nuit));
      var col = fond.add(uCiel.disque.mul(halo.mul(mix(float(1), float(0.35), uCiel.nuit)).add(disque)));
      if (p.nuages !== false) {
        var qd = d.y.add(0.22), pc = vec3(d.x.div(qd).mul(1.6).add(t.mul(0.012)), d.z.div(qd).mul(1.6), t.mul(0.008));
        var brut = bruit(pc, Math.max(2, oct)), nu = smoothstep(float(0.78).sub(uCiel.nuages.mul(0.42)), 0.95, brut).mul(smoothstep(0.0, 0.18, d.y));
        var eclaire = mix(uCiel.horizon.mul(1.15).add(0.08), vec3(1, 1, 1), sat(float(1).sub(uCiel.nuit).mul(0.55))).mul(mix(float(1), float(0.22), uCiel.nuit));
        if (fin) {   /* v1.2 : le nuage se fait de l'ombre. Un second relevé, décalé vers le soleil, dit quel flanc est éclairé ; le cœur épais est plus gris */
          var vers = bruit(pc.add(vec3(s.x, s.z, 0).mul(0.11)), Math.max(2, oct)), flanc = sat(brut.sub(vers).mul(3.2).add(0.62));
          eclaire = eclaire.mul(mix(float(0.58), float(1.08), flanc)).mul(mix(float(1), float(0.8), smoothstep(0.55, 1, nu)));
          eclaire = mix(eclaire, eclaire.mul(mix(uCiel.zenith, vec3(1, 1, 1), 0.72)), float(1).sub(flanc).mul(0.5));
        }
        col = mix(col, eclaire.add(uCiel.disque.mul(T.pow(c, 6)).mul(0.5)), nu.mul(0.85));
      }
      if (fin && p.etoiles !== false) {
        var e = d.mul(140), hz = T.hash(T.floor(e.x).mul(3.0).add(T.floor(e.y).mul(157.0)).add(T.floor(e.z).mul(1013.0)));
        var pt = smoothstep(0.4, 0.0, T.length(T.fract(e).sub(0.5)));
        col = col.add(vec3(0.9, 0.95, 1.0).mul(T.step(0.992, hz)).mul(pt).mul(uCiel.nuit).mul(smoothstep(0.02, 0.3, d.y)).mul(sin(t.mul(1.3).add(hz.mul(90))).mul(0.25).add(0.75)).mul(1.6));
      }
      col = mix(col, uCiel.horizon.mul(1.04), T.pow(float(1).sub(haut), 9).mul(0.45));   /* v1.2 : voile de l'horizon (l'air épais au ras de la mer) */
      m.colorNode = col;
      return fournir(m, uCiel, function (r) { r = r || {}; if (r.nuages != null) uCiel.nuages.value = +r.nuages; });
    }

    /* ===== nuages volumétriques (v1.2) =====
       Un vrai volume : le regard traverse une boîte pas à pas et additionne la vapeur (loi de Beer à deux lobes, comme dans le guide TSL de three.js) ;
       à chaque pas, un second relevé vers le soleil donne l'ombre que le nuage se fait. Poser le matériau sur une BoxGeometry(1,1,1) mise à l'échelle.
       En dessous de la qualité 2, pas de volume : une nappe de brume (plat: true), à poser sur un plan. */
    function nuages(p) {
      p = p || {};
      var pas = p.pas || [0, 0, 10, 16, 26][q];
      if (!pas || !T.Loop || !T.Fn || !T.modelWorldMatrixInverse) { var b = brume({ densite: p.couverture == null ? 0.5 : p.couverture }); b.plat = true; return b; }
      var u = { couverture: T.uniform(p.couverture == null ? 0.5 : p.couverture), densite: T.uniform(p.densite == null ? 1 : p.densite), vitesse: T.uniform(p.vitesse == null ? 1 : p.vitesse) };
      var ech = p.echelle || 3.6, opa = p.opacite || 16, pr = p.proportions || [1, 0.3, 0.6], gr = Math.max(pr[0], pr[1], pr[2]); pr = [pr[0] / gr, pr[1] / gr, pr[2] / gr];   /* proportions = l'échelle de la boîte (largeur, hauteur, profondeur) : le bruit garde des bourgeons ronds au lieu de s'étirer */
      var m = new THREE.MeshBasicNodeMaterial({ side: p.devant ? THREE.FrontSide : THREE.BackSide, transparent: true, depthWrite: false, fog: false });   /* devant: true = faces avant : le nuage passe devant un relief pris dans la boîte (caméra toujours dehors) */
      var dens = T.Fn(function (a) {
        var pp = a[0], dr = t.mul(u.vitesse), sp = pp.mul(vec3(ech * pr[0], ech * pr[1], ech * pr[2])).add(vec3(dr.mul(0.02), 0, dr.mul(0.008)));
        var n = bruit1(sp).mul(0.66).add(bruit1(sp.mul(2.6).add(vec3(3.1, dr.mul(0.01), 1.7))).mul(0.34));
        var y = pp.y.add(0.5), profil = smoothstep(0.0, 0.1, y).mul(smoothstep(1.0, 0.3, y));   /* base plate, sommet bourgeonnant */
        var bords = smoothstep(0.5, 0.3, abs(pp.x)).mul(smoothstep(0.5, 0.3, abs(pp.z)));
        return sat(n.sub(mix(float(0.74), float(0.36), u.couverture)).mul(5)).mul(profil).mul(bords);
      });
      m.colorNode = T.Fn(function () {
        var inv = T.modelWorldMatrixInverse, ro = inv.mul(T.vec4(T.cameraPosition, 1)).xyz, rd = T.normalize(T.positionGeometry.sub(ro));
        var a0 = vec3(-0.5, -0.5, -0.5).sub(ro).div(rd), a1 = vec3(0.5, 0.5, 0.5).sub(ro).div(rd), mn = T.min(a0, a1), mx = T.max(a0, a1);
        var pres = T.max(T.max(mn.x, mn.y), mn.z).max(0), loin = T.min(T.min(mx.x, mx.y), mx.z), lp = loin.sub(pres).max(0).div(pas);
        var grain = T.interleavedGradientNoise ? T.interleavedGradientNoise(T.screenCoordinate.xy) : float(0.5);   /* départ décalé d'un pixel à l'autre : pas de bandes */
        var pos = ro.add(rd.mul(pres.add(lp.mul(grain)))).toVar(), L = T.normalize(inv.mul(T.vec4(uSoleil, 0)).xyz);
        var jour = float(1).sub(uCiel.nuit), cSoleil = mix(uCiel.disque, vec3(1, 1, 1), 0.45).mul(mix(float(0.3), float(1.25), jour)), cOmbre = mix(uCiel.zenith, uCiel.horizon, 0.55).mul(0.75).add(mix(float(0.03), float(0.16), jour));
        var col = vec3(0, 0, 0).toVar(), al = float(0).toVar();
        T.Loop(pas, function () {
          var d = dens(pos).mul(u.densite);
          T.If(d.greaterThan(0.01), function () {
            var o = dens(pos.add(L.mul(0.09))).mul(6), passe = T.exp(o.negate()).mul(0.6).add(T.exp(o.mul(0.15).negate()).mul(0.4));
            var lum = cSoleil.mul(passe).add(cOmbre.mul(pos.y.add(0.5).mul(0.6).add(0.3)));
            var k = sat(d.mul(lp).mul(opa)), reste = float(1).sub(al);
            col.addAssign(reste.mul(k).mul(lum)); al.addAssign(reste.mul(k));
            T.If(al.greaterThanEqual(0.96), function () { T.Break(); });
          });
          pos.addAssign(rd.mul(lp));
        });
        return T.vec4(col.div(al.max(0.001)), al);
      })();
      var r = fournir(m, u, reglage(u, ['couverture', 'densite', 'vitesse'])); r.plat = false; r.pas = pas; return r;
    }

    function heure(h) {
      var c = cielDe(h);
      uSoleil.value.set(c.direction[0], c.direction[1], c.direction[2]);
      uCiel.zenith.value.setRGB(c.zenith[0], c.zenith[1], c.zenith[2]); uCiel.horizon.value.setRGB(c.horizon[0], c.horizon[1], c.horizon[2]); uCiel.disque.value.setRGB(c.disque[0], c.disque[1], c.disque[2]);
      uCiel.nuit.value = c.nuit; uCiel.lumiere.value = borne(c.intensite / 3, 0.08, 1);
      return c;
    }

    /* vrai éclat : la scène passe par une chaîne de rendu, et ce qui dépasse le seuil rayonne */
    function eclat(e) {
      e = e || {};
      var Chaine = THREE.RenderPipeline || THREE.PostProcessing;
      if (!Chaine || !T.pass || !e.Bloom || !e.scene || !e.camera || !e.renderer) return null;
      var passe = T.pass(e.scene, e.camera), couleur = passe.getTextureNode('output');
      var bl = new e.Bloom(couleur, e.force == null ? 0.55 : e.force, e.rayon == null ? 0.5 : e.rayon, e.seuil == null ? 0.9 : e.seuil);
      var uVig = T.uniform(e.vignette == null ? 0 : e.vignette), sortie = couleur.add(bl);
      if (T.screenUV) sortie = sortie.mul(float(1).sub(uVig.mul(smoothstep(0.42, 1.05, T.length(T.screenUV.sub(0.5)).mul(1.55)))));   /* v1.2 : vignette douce d'objectif (0 = aucune) */
      var chaine = new Chaine(e.renderer); chaine.outputNode = sortie;
      return { rendre: function () { chaine.render(); }, regler: function (r) { r = r || {}; if (r.vignette != null) uVig.value = +r.vignette; if (r.force != null && bl.strength) bl.strength.value = +r.force; if (r.seuil != null && bl.threshold) bl.threshold.value = +r.seuil; if (r.rayon != null && bl.radius) bl.radius.value = +r.rayon; },
        liberer: function () { try { chaine.dispose && chaine.dispose(); } catch (x) { /* déjà libérée */ } } };
    }

    var lib = {
      eau: eau, lave: lave, lueur: lueur, vent: vent, feuillage: feuillage, ventSur: ventSur, tissu: tissu,
      cascade: cascade, pluie: pluie, mouille: mouille, brume: brume, feu: feu, braise: braise, tole: tole, verre: verre, roche: roche, ciel: ciel, nuages: nuages,
      heure: heure, soleil: function (x, y, z) { uSoleil.value.set(x, y, z).normalize(); }, eclat: eclat,
      maj: function (s) { uT.value = s; },
      qualite: function () { return q; },   /* lecture seule : changer la qualité, c'est refaire la bibliothèque avec creer() */
      etat: function () { return { version: VERSION, qualite: q, octaves: oct, fin: fin, temps: t === uT ? 'jeu' : 'auto', materiaux: crees, note: note }; }
    };
    return lib;
  }

  function etat() { return { version: VERSION, voulu: voulu(), raison: derniere, materiaux: crees }; }

  var API = { version: VERSION, voulu: voulu, compatible: compatible, creer: creer, catalogue: function () { return CATALOGUE.map(function (e) { return Object.assign({}, e); }); },
    conseiller: conseiller, cielDe: cielDe, etat: etat, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_TSL = API;
  if (global.KwFX) global.KwFX.tsl = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
