/*
 * KwFX · vol, météo dynamique v1.0 (7 décembre 2026) : le temps change de lui-même, et diffère d'un côté à l'autre de l'île.
 * Né du jeu « Paille-en-queue, l'île vue du ciel ». Logique pure, sans dépendance : le jeu dessine la pluie, la brume et les éclairs.
 * Principe réel : les alizés soufflent de l'est ou du sud-est ; l'air humide monte contre les montagnes, donc il pleut sur la côte au vent (est) et sur les pentes,
 * alors que la côte sous le vent (ouest) reste plus sèche et ensoleillée. L'été austral apporte averses et orages l'après-midi ; l'hiver est plus sec.
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(n) { var h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); }
  // intensités visées (0..1) : pluie, brume, nuages, sombre (ciel assombri), orage (éclairs), vent
  var ETATS = {
    clair: { id: 'clair', nom: 'Ciel dégagé', icone: '☀️', pluie: 0, brume: 0, nuages: 0.15, sombre: 0, orage: 0, vent: 0.3,
      texte: 'Ciel clair : c\'est le temps le plus fréquent sur la côte ouest, protégée du vent d\'est par les montagnes.' },
    nuageux: { id: 'nuageux', nom: 'Nuageux', icone: '⛅', pluie: 0, brume: 0.2, nuages: 0.7, sombre: 0.2, orage: 0, vent: 0.45,
      texte: 'Les alizés poussent l\'air humide contre les montagnes : il monte, refroidit et forme des nuages sur les pentes.' },
    averse: { id: 'averse', nom: 'Averses', icone: '🌦️', pluie: 0.75, brume: 0.35, nuages: 0.9, sombre: 0.45, orage: 0, vent: 0.55,
      texte: 'Sur la côte au vent (est) et sur les pentes, les averses sont fréquentes ; la côte ouest, elle, est souvent à l\'abri.' },
    orage: { id: 'orage', nom: 'Orage', icone: '⛈️', pluie: 1, brume: 0.3, nuages: 1, sombre: 0.7, orage: 1, vent: 0.8,
      texte: 'En été, la chaleur fait monter de gros nuages d\'orage l\'après-midi. L\'éclair arrive avant le tonnerre : on peut compter les secondes pour estimer la distance.' },
    brume: { id: 'brume', nom: 'Brume', icone: '🌫️', pluie: 0.05, brume: 0.9, nuages: 0.8, sombre: 0.25, orage: 0, vent: 0.2,
      texte: 'La brume monte des cirques et du volcan quand l\'air humide refroidit ; elle peut cacher les sommets en quelques minutes.' }
  };
  // probabilités par saison (somme 1)
  var TABLE = {
    ete: { clair: .28, nuageux: .27, averse: .22, orage: .15, brume: .08 },
    automne: { clair: .42, nuageux: .3, averse: .14, orage: .03, brume: .11 },
    hiver: { clair: .55, nuageux: .27, averse: .07, orage: 0, brume: .11 },
    printemps: { clair: .46, nuageux: .3, averse: .1, orage: .05, brume: .09 }
  };
  var BLOC = 130;   // secondes de jeu entre deux changements de temps
  function etatDuBloc(bloc, saisonId) {
    var t = TABLE[saisonId] || TABLE.ete, r = hash(bloc * 3.7 + (saisonId ? saisonId.length : 0)), acc = 0, k;
    for (k in t) { acc += t[k]; if (r <= acc) return ETATS[k]; }
    return ETATS.clair;
  }
  // temps global à l'instant « temps » (secondes de vol) ; forcee : identifiant d'état ou null
  function global_(temps, saisonId, forcee) {
    if (forcee && ETATS[forcee]) return ETATS[forcee];
    return etatDuBloc(Math.floor((temps || 0) / BLOC), saisonId);
  }
  // effet local : x, z en km (est = x positif), altM altitude du sol en mètres réels
  function local(g, x, z, altM, temps) {
    var est = sm(-14, 16, x);                                   // côte au vent
    var pente = sm(250, 900, altM) * (1 - sm(2300, 3000, altM)); // pentes et cirques : l'air monte
    var cellule = 0.5 + 0.5 * Math.sin(x * 0.27 + (temps || 0) * 0.011) * Math.sin(z * 0.23 - (temps || 0) * 0.008 + 1.3);
    var humide = clamp(0.2 + 0.55 * est + 0.35 * pente, 0, 1);
    var orage = g.orage ? 1 : 0;
    var pluie = g.pluie * clamp(humide * (0.65 + 0.7 * cellule) + orage * 0.25 - 0.1, 0, 1);
    var brume = clamp(g.brume * (0.5 + 0.5 * humide) + (g.id === 'brume' ? pente * 0.4 : 0), 0, 1);
    var nuages = clamp(g.nuages * (0.55 + 0.45 * humide), 0, 1);
    return { pluie: pluie, brume: brume, nuages: nuages, sombre: clamp(g.sombre * (0.65 + 0.35 * Math.max(humide, pluie)), 0, 1), orage: g.orage * clamp(0.3 + humide, 0, 1), vent: g.vent };
  }
  // éclair : intervalle aléatoire en secondes selon l'intensité d'orage
  function prochainEclair(orage) { return orage > 0.2 ? lerp(11, 4, clamp(orage, 0, 1)) * (0.6 + Math.random() * 0.8) : 99; }
  var SAVOIR = {
    sujet: 'vol-meteo', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-vol-meteo.js',
    resume: 'Météo dynamique d\'un jeu de vol : cinq temps tirés selon la saison, plus de pluie à l\'est (alizés) et sur les pentes qu\'à l\'ouest, cellules de pluie qui se déplacent, éclairs puis tonnerre en retard. Logique pure, sans dépendance.',
    regles: [
      'Météo : cinq temps (dégagé, nuageux, averses, orage, brume) qui changent d\'eux-mêmes toutes les deux minutes environ, tirés selon la saison (été austral plus pluvieux et orageux, hiver plus sec).',
      'Elle varie sur l\'île : il pleut plus à l\'est (côte au vent, alizés) et sur les pentes entre 250 et 2 300 m ; la côte ouest reste plus sèche. Des cellules de pluie se déplacent, donc on peut voler du sec à l\'averse en quelques kilomètres.',
      'Effets : le ciel s\'assombrit, la brume réduit la vue, la mer devient plus agitée et perd ses reflets, la pluie tombe en traits, les orages ont des éclairs puis un tonnerre en retard selon la distance. Aucun danger pour l\'oiseau : la météo ne fait jamais perdre.',
      'Le choix manuel (automatique, clair, averses, orage, brume) sert à observer chaque temps sans attendre.'
    ],
    pieges: [
      'La météo du jeu est un décor plausible tiré au sort selon la saison ; ce n\'est pas la météo du jour ni une prévision.',
      'Pas de cyclone dans ce module : ce serait un événement à part, avec alerte et consignes de préparation.',
      'Non testé sur iPhone ou iPad : le coût de la pluie et des éclairs reste à mesurer.'
    ]
  };
  var API = { version: '1.0', ETATS: ETATS, TABLE: TABLE, BLOC: BLOC, global: global_, local: local, prochainEclair: prochainEclair, savoir: SAVOIR };
  global.KwFX_VOL_METEO = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
