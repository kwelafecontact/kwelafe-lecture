/* KwFX Kann v1.0 (23 décembre 2026) : un karo de kann, jour après jour. La canne à sucre de La Réunion calculée avec la vraie météo de l'île.
 * Global KwFX_KANN (et module.exports sous Node). Deux parties :
 *   1. un calcul pur, testé sous Node : la levée, les tiges qui tallent, les feuilles, la lumière prise, la matière sèche, le sucre, l'eau du sol
 *      couche par couche, l'arrosage, la paille, la coupe et la repousse ;
 *   2. un rendu three.js (WebGLRenderer) qui suit ce calcul : rangs de kann en instances, vent en vagues, plumets, paille, coupe à la main, sol.
 * Les équations de croissance sont celles que le Cirad décrit pour son modèle MOSICAS (Christina et Martiné, doi 10.5281/zenodo.15210220), réécrites ici
 * d'après leur description : aucune ligne de leur programme n'est reprise. Le bilan d'eau est à nous, plus simple.
 * Le climat vient des fiches de Météo-France, les mesures d'essais du Cirad à La Réunion (CC BY 4.0). Ce n'est pas un outil de conseil agricole.
 * Source : jeux/paille-en-queue/lib/commun/ (option « kann » du Cœur, jamais dans le socle). ?kann=0 coupe le rendu. Aucun moteur modifié. */
(function (racine, fabrique) {
  var API = fabrique(racine);
  if (typeof module === 'object' && module.exports) module.exports = API;
  if (racine) racine.KwFX_KANN = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function (racine) {
  'use strict';
  var VERSION = '1.0', PI = Math.PI, LN2 = Math.LN2;
  var JOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], CUMUL = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function bor(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lis(a, b, x) { var t = bor((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function alea(g) { var x = (g * 2654435761) >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

  /* ------------------------------------------------------------ les endroits : fiches climatologiques de Météo-France
     tx, tn : températures maximale et minimale moyennes (°C) ; mm : pluie ; j1, j10 : jours où il tombe au moins 1 mm, au moins 10 mm ;
     rg : rayonnement global du mois (J/cm²). Aucune de ces valeurs n'est inventée. */
  var LIEUX = {
    'la-mare': { nom: 'La Mare, Sainte-Marie', cote: 'Nord', station: 'La Mare - Cirad', id: 97418123, alt: 68, lat: -20.9035, lon: 55.5321, periode: '2001-2020', arrose: 1, dit: 'La plaine du Nord : chaude, bien éclairée, sèche de juillet à novembre.',
      tx: [30.3, 30.7, 30.2, 29.4, 27.7, 26.1, 25.4, 25.5, 26.2, 27.2, 28.6, 29.9], tn: [23.3, 23.5, 23.2, 22.3, 20.7, 19, 18.2, 18.1, 18.6, 19.8, 21.2, 22.6], mm: [299.5, 246, 274.6, 145.6, 102, 74.4, 50.1, 56.3, 55.6, 43.9, 70.4, 135.6], j1: [15.3, 13.8, 14.9, 11.6, 9.4, 8.9, 9.1, 9.1, 8.9, 7.7, 7.3, 10.8], j10: [6.9, 6.1, 6.3, 3.6, 2.9, 2.3, 1.3, 1.5, 1.5, 1.3, 1.8, 3.3], rg: [68877, 61928, 62056, 54720, 48538, 43279, 47551, 51828, 58526, 66366, 67779, 73462] },
    'saint-benoit': { nom: 'Saint-Benoît', cote: 'Est', station: 'Saint-Benoît', id: 97410238, alt: 43, lat: -21.0586, lon: 55.7192, periode: '1991-2020', arrose: 0, dit: 'La côte au vent : trois mètres et demi de pluie par an, la kann n\'a pas besoin d\'arrosage.',
      tx: [30.2, 30.5, 30.1, 29.3, 27.7, 26, 25, 25.2, 25.7, 26.6, 27.8, 29.3], tn: [22.3, 22.5, 22, 21.1, 19.5, 17.8, 17, 17.1, 17.7, 18.7, 19.9, 21.4], mm: [469.1, 541, 535.2, 349.4, 260.1, 179.2, 178.6, 154.6, 144.8, 132.6, 181.3, 330], j1: [19.9, 18.3, 19.2, 17.6, 17, 14.7, 17, 16.6, 14.5, 13.4, 12.8, 16.8], j10: [10.5, 10.1, 11, 8.6, 8, 5.1, 5.6, 4.5, 4, 4.1, 4.1, 7.1], rg: [65681, 56098, 57216, 50238, 42374, 38611, 42119, 48999, 56170, 63400, 65711, 68772] },
    'petite-ile': { nom: 'Petite-Île', cote: 'Sud', station: 'Petite-Île - Cirad', id: 97405480, alt: 155, lat: -21.3536, lon: 55.5668, periode: '2000-2020', arrose: 0, dit: 'Le Sud, face à la mer : beaucoup de soleil et de la pluie même en hiver.',
      tx: [31.5, 31.3, 30.7, 29.3, 27.4, 25.3, 24.3, 24.7, 25.7, 27.4, 29.2, 30.9], tn: [23.3, 23.4, 23, 21.9, 20.3, 18.6, 17.7, 17.6, 18, 19.2, 20.6, 22.4], mm: [163.7, 187.2, 197.4, 182, 138.2, 118.3, 135.3, 72.3, 64.7, 51, 57.8, 90.7], j1: [9.5, 11.6, 12.1, 10.9, 11.2, 12.7, 13.3, 9.3, 6.5, 5.6, 4.5, 6.2], j10: [3.5, 5.2, 5.1, 4.4, 3.2, 4, 4.3, 2.1, 1.9, 1.6, 1.4, 2.2], rg: [69489, 60177, 60005, 49084, 43925, 39280, 41914, 51276, 59017, 67384, 70583, 75832] },
    'les-avirons': { nom: 'Les Avirons', cote: 'Sud-Ouest', station: 'Les Avirons - Cirad', id: 97401540, alt: 180, lat: -21.2394, lon: 55.3275, periode: '1991-2020', arrose: 1, dit: 'La côte sous le vent : 805 mm de pluie par an, sans eau la kann souffre.',
      tx: [31.3, 31, 30.5, 29.3, 27.3, 25.6, 24.7, 25, 26.1, 27.5, 29.2, 30.6], tn: [23.1, 23.2, 22.6, 21.5, 19.9, 18.3, 17.3, 17.1, 17.7, 18.9, 20.3, 22.1], mm: [148, 126.8, 110.7, 89.3, 53, 46.1, 50.8, 26.5, 24.6, 26.9, 33.9, 68.6], j1: [8.4, 7.9, 7.3, 6.1, 4.8, 4.2, 4.4, 3, 2.5, 2.3, 2.8, 5.1], j10: [3.5, 3.7, 3.2, 2.5, 1.5, 1.5, 1.6, 0.7, 0.7, 0.6, 0.9, 2.1], rg: [63307, 54224, 54557, 45016, 41555, 36962, 39911, 45662, 52386, 60220, 61926, 68471] },
    'saint-leu': { nom: 'Étang Saint-Leu, mi-pente', cote: 'Ouest', station: 'Étang Saint-Leu - Cirad', id: 97413550, alt: 429, lat: -21.1500, lon: 55.3100, periode: '2002-2020', arrose: 1, dit: 'La mi-pente de l\'Ouest : les nuages de l\'après-midi prennent une part de la lumière.',
      tx: [28, 28.2, 27.8, 26.9, 25.3, 23.7, 22.9, 22.9, 23.5, 24.5, 25.8, 27.3], tn: [20.6, 20.7, 20.3, 19.2, 17.6, 15.9, 15, 14.8, 15.3, 16.5, 17.9, 19.5], mm: [211.9, 195.1, 178.3, 101.7, 36.2, 38.1, 23.3, 20.8, 25.9, 20.5, 55.8, 90.9], j1: [12.7, 12.1, 10.7, 7.4, 4.5, 3.3, 3.3, 2.5, 3, 3.2, 5.4, 8.6], j10: [4.7, 5.3, 4.7, 2.6, 0.9, 1.1, 0.6, 0.7, 0.7, 0.6, 1.5, 2], rg: [52611, 48181, 50049, 43779, 43034, 38899, 41563, 44487, 48071, 50250, 50262, 55648] },
    'colimacons': { nom: 'Les Colimaçons, dans les Hauts', cote: 'Ouest, 798 m', station: 'Colimaçons', id: 97413520, alt: 798, lat: -21.1303, lon: 55.3044, periode: '1991-2020', arrose: 0, dit: 'La limite haute de la kann : frais et souvent dans les nuages, elle pousse bien moins vite que sur la côte.',
      tx: [25.3, 25.5, 25.1, 24.3, 22.8, 21.1, 20.3, 20.1, 20.5, 21.5, 22.7, 24.3], tn: [18.6, 18.9, 18.4, 17.3, 15.5, 13.8, 12.9, 12.7, 13.2, 14.2, 15.6, 17.4], mm: [240.1, 227.5, 172.1, 78.6, 36.1, 29.8, 20.5, 21.6, 19.8, 32.2, 56.6, 133.9], j1: [15.1, 13.6, 11.2, 7.4, 4.2, 2.8, 3.1, 3.2, 3.2, 5.2, 8.1, 11.1], j10: [5.3, 5.7, 4.1, 2.4, 1.1, 0.8, 0.6, 0.7, 0.6, 0.9, 1.3, 3.4], rg: [45670, 40905, 43904, 39045, 38106, 34655, 36654, 39695, 41446, 42742, 43374, 45846] }
  };
  function lieu(id) { return typeof id === 'object' && id ? id : LIEUX[id] || LIEUX['la-mare']; }

  /* ------------------------------------------------------------ une année jour par jour
     Chaque mois rend exactement sa pluie et son nombre de jours de pluie moyens ; l'ordre des jours est tiré au sort (graine).
     Les averses suivent une loi de Weibull réglée sur les deux comptes de la fiche (jours de 1 mm et plus, jours de 10 mm et plus). */
  function gamma(z) { if (z < 0.5) return PI / (Math.sin(PI * z) * gamma(1 - z)); z -= 1; var c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7], x = 0.99999999999980993, i, t; for (i = 0; i < 8; i++) x += c[i] / (z + i + 1); t = z + 7.5; return Math.sqrt(2 * PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x; }
  function averses(total, n1, n10) {
    var n = Math.max(1, Math.round(n1)), p = bor(n10 / n1, 0.03, 0.9), moy = Math.max(0.6, total / n1 - 1), a = 0.25, b = 4, k = 1, i, L = [], s = 0, la;
    for (i = 0; i < 50; i++) { k = Math.sqrt(a * b); la = moy / gamma(1 + 1 / k); if (Math.exp(-Math.pow(9 / la, k)) > p) { if (moy > 9) a = k; else b = k; } else { if (moy > 9) b = k; else a = k; } }
    la = moy / gamma(1 + 1 / k); for (i = 0; i < n; i++) { var q = (i + 0.5) / n; L.push(1 + la * Math.pow(-Math.log(1 - q), 1 / k)); s += L[i]; }
    return L.map(function (x) { return x * total / s; });
  }
  function pente(t) { return 4098 * 0.6108 * Math.exp(17.27 * t / (t + 237.3)) / Math.pow(t + 237.3, 2); }
  /* eau que l'air demande (mm par jour) : formule de Makkink, réglée sur Gillot (8 m, fiche de Météo-France) et sur Vue-Belle (720 m, 30 mois mesurés) */
  function etp(t, rg, alt) { var d = pente(t), x = d / (d + 0.0665) * rg / 2.45, h = bor(alt / 720, 0, 1); return Math.max(0.4, (0.640 * x + 1.23) * (1 - h) + (0.703 * x + 0.10) * h); }
  function doux(T, j) { /* valeur du jour j (0 à 364) entre les milieux de mois */ var m = 0; while (j >= CUMUL[m + 1]) m++; var c = CUMUL[m] + JOURS[m] / 2, o = j + 0.5 < c ? -1 : 1, v = (m + o + 12) % 12, d = (JOURS[m] + JOURS[v]) / 2, u = Math.abs(j + 0.5 - c) / d; return T[m] * (1 - u) + T[v] * u; }
  function annee(id, o) {
    var L = lieu(id), h = alea(((o && o.graine) || 7) * 7919 + (L.id || 1) % 9973), f = (o && o.pluie) || 1, A = [], m, i;
    for (m = 0; m < 12; m++) {
      var n = JOURS[m], P = averses(L.mm[m], L.j1[m], L.j10[m]), O = [], R = new Array(n), S = 0, rg = L.rg[m] / 100 / n;
      for (i = 0; i < n; i++) { R[i] = 0; O.push({ i: i, v: h() + 0.35 * Math.sin((i + 9 * h()) / n * 2 * PI * 2 + m) }); }
      O.sort(function (a, b) { return a.v - b.v; }); for (i = P.length - 1; i > 0; i--) { var q = Math.floor(h() * (i + 1)), t = P[i]; P[i] = P[q]; P[q] = t; }
      for (i = 0; i < P.length && i < n; i++) R[O[i].i] = P[i] * f;
      var K = R.map(function (p) { var k = p > 0 ? 1 - 0.5 * lis(0, 30, p) - 0.08 : 1.12; S += k; return k; });
      for (i = 0; i < n; i++) { var j = CUMUL[m] + i, tx = doux(L.tx, j), tn = doux(L.tn, j), r = rg * K[i] * n / S; A.push({ jour: j, mois: m, date: i + 1, pluie: R[i], tx: tx, tn: tn, rg: r, etp: etp((tx + tn) / 2, r, L.alt) }); }
    }
    return A;
  }
  function jourDe(mois, date) { return CUMUL[mois - 1] + (date || 1) - 1; }
  function dateDe(j) { j = ((Math.floor(j) % 365) + 365) % 365; var m = 0; while (j >= CUMUL[m + 1]) m++; return { mois: m + 1, date: j - CUMUL[m] + 1, texte: (j - CUMUL[m] + 1 === 1 ? '1er' : j - CUMUL[m] + 1) + ' ' + MOIS[m] }; }

  /* ------------------------------------------------------------ les variétés
     [plantation, repousse]. Coefficients publiés par le Cirad avec MOSICAS 1.2.0. tiges : comptages des essais de La Réunion (jusqu'à 55 relevés par tranche). */
  var VARIETES = {
    R570: { nom: 'R570', dit: 'Libérée en 1978, elle s\'adapte presque partout. Déconseillée au-dessus de 550 m dans l\'Ouest et le Sud, de 300 m dans l\'Est.', haut: 550, couleur: [0.76, 0.43, 0.24], leveeBase: 13, leveeSomme: [165, 85], extinction: 0.5, foliaire: [0.0025, 0.0035], foliaireMax: 7, foliaireSoif: 0.04, racineDebut: [0.99, 0.4], racineBaisse: [0.0005, 0], racineFin: [0.4, 0.4], sucreForce: 1.2, tigeForce: 1, tigePart: 0.8, eauDebut: [86, 90], eauBaisse: [0.039, 0.066], soifPhoto: [0.3, 0.35], soifFeuille: 0.1, tiges: [14.3, 9] },
    R579: { nom: 'R579', dit: 'Libérée en 1993, pour le littoral humide ou arrosé. À éviter là où c\'est sec ou froid.', haut: 300, couleur: [0.62, 0.34, 0.30], leveeBase: 10.7, leveeSomme: [250, 150], extinction: 0.8, foliaire: [0.002, 0.003], foliaireMax: 6, foliaireSoif: 0.01, racineDebut: [0.99, 0.35], racineBaisse: [0.0005, 0], racineFin: [0.4, 0.35], sucreForce: 1.2, tigeForce: 1.5, tigePart: 0.85, eauDebut: [85, 90], eauBaisse: [0.039, 0.066], soifPhoto: [0.2, 0.35], soifFeuille: 0.35, tiges: [13.2, 9.5] },
    R585: { nom: 'R585', dit: 'Libérée en 2010, pour les Hauts de l\'Est et du Sud. À éviter dans les zones sèches.', haut: 900, couleur: [0.58, 0.54, 0.18], leveeBase: 12.4, leveeSomme: [280, 170], extinction: 0.8, foliaire: [0.002, 0.003], foliaireMax: 6, foliaireSoif: 0.01, racineDebut: [0.99, 0.4], racineBaisse: [0.0005, 0], racineFin: [0.35, 0.3], sucreForce: 1.2, tigeForce: 1.2, tigePart: 0.8, eauDebut: [86, 90], eauBaisse: [0.039, 0.066], soifPhoto: [0.2, 0.8], soifFeuille: 0.35, tiges: [16.5, 8.5] }
  };

  /* ------------------------------------------------------------ le sol : des couches de 10 cm
     ru : eau que la plante peut prendre, en mm par mètre de terre ; prof : profondeur que les racines peuvent atteindre (cm). */
  var SOLS = {
    ordinaire: { nom: 'Terre profonde', ru: 100, prof: 120, dit: 'Entre 70 et 100 mm d\'eau par mètre, des racines jusqu\'à 1,60 m (thèse Morel, Cirad).' },
    caillouteux: { nom: 'Terre à galets', ru: 80, prof: 60, dit: 'Peu de terre entre les galets : la réserve est vite vide (repère).' },
    essai: { nom: 'Sol des essais du Cirad', ru: 100, prof: 80, dit: '80 mm de réserve, la valeur donnée avec les essais.' }
  };

  /* la température et la photosynthèse : courbe de Wang et Engel, à 1 vers 30,6 °C, à 0 sous 7 °C */
  function chaleur(t) { var a = 7, o = 30.6, b = 36; if (t <= a || t >= b) return 0; var k = LN2 / Math.log((b - a) / (o - a)), x = Math.pow(t - a, k), y = Math.pow(o - a, k); return bor(Math.pow(Math.max(0, (2 * x * y - x * x) / (y * y)), 0.44), 0, 1); }
  /* tiges par m² : montée du tallage puis les plus faibles meurent à l'ombre. Réglé sur les comptages des essais de l'île (degrés-jours au-dessus de 13 °C). */
  function tallage(dj, v, repousse) { var T = v.tiges, x = repousse ? dj * 1.5 + 120 : dj, m = T[0] * lis(40, 1300, x) * (1 + 0.12 * (1 - lis(1200, 1700, x))), f = T[1]; return x < 1500 ? m : f + (T[0] - f) * Math.exp(-(x - 1500) / 700); }
  /* feuilles sorties par la tige principale depuis la levée (degrés-jours au-dessus de 10 °C) : comptages des mêmes essais */
  function feuilles(dj) { return dj < 2000 ? dj / 125 : 16 + (dj - 2000) / 180; }
  /* surface d'une feuille adulte (m²) selon son rang : 126 cm² à la cinquième, 540 cm² à partir de la dix-huitième */
  function limbe(rang) { return 0.0054 * (0.6 + 9.4 * lis(1, 18, rang)); }

  /* ------------------------------------------------------------ la culture
     o : lieu, variete, repousse (0 = plantée), debut (jour de l'année, 0 = 1er janvier), jours, arrose (mm par semaine au plus, 0 = jamais),
     paille (0 ou 1), sol, graine, pluie (facteur), meteo (tableau de jours mesurés, sinon une année moyenne), reserve (part d'eau au départ). */
  function culture(o) {
    o = o || {}; var L = lieu(o.lieu), v = typeof o.variete === 'object' && o.variete ? o.variete : VARIETES[o.variete] || VARIETES.R570, r = o.repousse ? 1 : 0, k = function (x) { return Array.isArray(x) ? x[r] : x; };
    var S = SOLS[o.sol] || (typeof o.sol === 'object' && o.sol) || SOLS.ordinaire, nb = Math.round(S.prof / 10), cap = S.ru / 10, eau = [], i, c, n = o.jours || 365, debut = o.debut || 0, M = o.meteo || null, A = M ? null : annee(L, { graine: o.graine, pluie: o.pluie }), A2 = M ? null : annee(L, { graine: (o.graine || 7) + 1, pluie: o.pluie });
    for (i = 0; i < nb; i++) eau.push(cap * (o.reserve == null ? 0.6 : o.reserve));
    var J = [], levee = 0, sorti = false, lai = 0, mst = 0, rac = 0, aer = 0, tig = 0, str = 0, age = 0, dj13 = 0, dj10 = 0, dj0 = 0, front = r ? Math.min(S.prof, 60) : 20, semaine = [0, 0], T = { pluie: 0, arrosage: 0, transpire: 0, evapore: 0, draine: 0, lumiere: 0 };
    for (i = 0; i < n; i++) {
      var w = M ? M[i] : (debut + i < 365 ? A : A2)[(debut + i) % 365]; if (!w) break;
      var t = (w.tx + w.tn) / 2, x10 = Math.max(0, t - 10); dj0 += Math.max(0, t); levee += Math.max(0, t - v.leveeBase); if (!sorti && levee >= k(v.leveeSomme)) sorti = true;
      if (sorti) { dj13 += Math.max(0, t - 13); dj10 += x10; front = Math.min(S.prof, front + 0.17 * x10); }
      /* l'eau qui arrive, couche après couche ; ce qui dépasse descend plus bas que les racines */
      var arr = 0; semaine[0] += w.pluie; semaine[1] += w.etp; if (i % 7 === 6) { if (o.arrose && i < n - 45) { var manque = 0; for (c = 0; c < nb; c++) manque += cap - eau[c]; arr = Math.max(0, Math.min(o.arrose, Math.min(manque, semaine[1] * 1.1 - semaine[0]))); } semaine = [0, 0]; }
      var q = w.pluie + arr; for (c = 0; c < nb && q > 0; c++) { var p = Math.min(q, cap - eau[c]); eau[c] += p; q -= p; } T.pluie += w.pluie; T.arrosage += arr; T.draine += q;
      /* ce que le sol nu et les feuilles demandent */
      var es = lai < 1 ? w.etp * (1 - 0.43 * lai) : w.etp / 1.1 * Math.exp(-0.4 * lai), et = w.etp * 1.15 * Math.sqrt(Math.min(1, lai / 3)); if (o.paille) es *= 0.4; et = Math.min(et, Math.max(0, w.etp * 1.15 - es));
      var ev = Math.min(es, eau[0] * 0.55); eau[0] -= ev; T.evapore += ev;
      var nr = Math.max(1, front / 10), dispo = 0, plein = 0, part = []; for (c = 0; c < nb; c++) { var d = bor(nr - c, 0, 1); part.push(d); dispo += eau[c] * d; plein += cap * d; }
      var f = bor(dispo / plein, 0.001, 1), seuil = et > 0.05 ? Math.max(0, 0.94 - 0.26 * 8 / et) : 0, sf = f < 1.5 * seuil ? Math.pow(f / (1.5 * seuil), v.soifFeuille) : 1, sp = f < seuil ? Math.pow(f / seuil, k(v.soifPhoto)) : 1;
      var tr = Math.min(et * bor(f / 0.35, 0, 1), dispo * 0.5), poids = 0; for (c = 0; c < nb; c++) poids += eau[c] * part[c] * (1.6 - c / nb); if (poids > 0) for (c = 0; c < nb; c++) eau[c] = Math.max(0, eau[c] - tr * eau[c] * part[c] * (1.6 - c / nb) / poids); T.transpire += tr;
      /* la plante */
      var ei = 0, g = 0; if (sorti) {
        if (!lai) lai = 0.05; lai = Math.max(0, lai + k(v.foliaire) * lai * (1 - lai / v.foliaireMax) * x10 * sf - v.foliaireSoif * (1 - sf) * lai);
        ei = 1 - Math.exp(-v.extinction * lai); var par = 0.5 * w.rg * ei; T.lumiere += par; g = 6 * par * sp * bor(1 - Math.pow(mst * 0.5 / 10000, 3), 0, 1) * chaleur(0.25 * w.tn + 0.75 * w.tx); mst += g;
        var kr = r ? k(v.racineFin) : Math.max(v.racineFin[0], v.racineDebut[0] - v.racineBaisse[0] * dj0), ga = g * (1 - kr); rac += g * kr; if (mst - rac <= 500) ga *= 0.7 + (mst - rac) / 500 * 0.3; aer += ga;
        if (aer > 200) { age++; var gt = v.tigePart * (1 - Math.exp(-v.tigeForce / 1000 * (aer - 200))) * ga; tig += gt; str += bor((1 - 0.6 * (1 - Math.exp(-v.sucreForce / 1000 * tig))) * gt * (1 + 0.03 * (t - 20)) * (1 - (sp - sf)), 0, gt); }
      }
      var h = Math.max(62, k(v.eauDebut) - k(v.eauBaisse) * age), frais = tig / (1 - h / 100), nt = sorti ? tallage(dj13, v, r) : 0, nf = sorti ? feuilles(dj10) : 0;
      J.push({ j: i + 1, an: (debut + i) % 365, meteo: w, arrosage: arr, levee: sorti, lai: lai, prise: ei, mst: mst / 100, aerien: aer / 100, tige: tig / 100, sucre: (tig - str) / 100, eauTige: h, frais: frais / 100, richesse: frais > 1 ? (tig - str) / frais * 100 : 0, tiges: nt, feuilles: nf, racines: front, eau: eau.slice(), reserve: f, soifFeuille: sf, soifPhoto: sp, transpire: tr, evapore: ev, demande: w.etp, croissance: g });
    }
    var der = J[J.length - 1] || null;
    return { lieu: L, variete: v, options: o, sol: S, capacite: cap, jours: J, total: T, fin: der, levee: J.findIndex(function (d) { return d.levee; }) + 1, ferme: J.findIndex(function (d) { return d.prise > 0.8; }) + 1 };
  }
  /* la forme d'une tige : longueur (m) tirée de son poids. rayon : 13,5 mm (repère, 2 à 5 cm de diamètre dans les livres), densité 1,08. */
  function tige(d, v) { if (!d || d.tiges < 0.2) return { poids: 0, longueur: 0, rayon: 0.0135 }; var ra = (v && v.nom === 'R579' ? 0.0148 : v && v.nom === 'R585' ? 0.0142 : 0.0135), kg = d.frais * 0.1 / d.tiges; return { poids: kg, longueur: kg / (1080 * PI * ra * ra), rayon: ra }; }
  /* après la coupe : la paille. 0,162 tonne sèche par tonne de cannes (mesuré à La Réunion, Cirad 2003). */
  function paille(tonnes) { return 0.162 * tonnes; }

  /* ------------------------------------------------------------ du calcul à l'image
     Ce que le jour calculé dit de la forme du champ. dates : la kann fleurit de mai à août quand elle est assez vieille (repère). */
  function forme(d, C) {
    var v = C.variete, t = tige(d, v), n = d.tiges, ech = d.levee ? Math.sqrt(limbe(Math.max(1, d.feuilles)) / 0.054) : 0, fl = 0, j = d.an;
    if (d.j > 230 && j > 125 && j < 250) fl = lis(125, 172, j) * (1 - 0.6 * lis(205, 250, j)) * lis(230, 290, d.j);
    return { longueur: Math.min(4.2, t.longueur), rayon: t.rayon, tiges: n, vertes: n > 0.2 ? bor(d.lai / n / 0.050, 0, 9) : 0, sorties: d.levee ? Math.max(1.2, d.feuilles) : 0, limbe: ech, extinction: v.extinction * d.lai, soif: bor((1 - d.reserve) * 1.6 - 0.75, 0, 1) * (d.soifPhoto < 0.97 ? 1 : 0.3), plumets: fl * 0.26 * bor((t.longueur - 1.1) / 0.5, 0, 1), couleur: v.couleur, levee: d.levee };
  }
  function param(nom) { try { var m = new RegExp('[?&]' + nom + '=([^&]*)').exec((racine && racine.location && racine.location.search) || ''); return m ? m[1] : null; } catch (e) { return null; } }

  var POSE = [
    'attribute vec4 _a; attribute vec4 _b; attribute vec4 _c; attribute vec4 iK;',
    'uniform vec4 kA; uniform vec4 kB; uniform vec4 kV; uniform float kSoif;',
    'varying vec4 vK; varying vec3 vE;',
    'float kwRafale(vec2 p){ float s = dot(p, kV.xy), q = dot(p, vec2(-kV.y, kV.x)); return .5 + .34*sin(s*.23 - kV.w*1.35 + sin(q*.13)*1.7 + sin(s*.05 + q*.07)*2.) + .16*sin(s*.71 - kV.w*2.7 + q*.33); }',
    'void kwPose(out vec3 P, out vec3 N){',
    '  mat4 im = instanceMatrix; vec2 w0 = (im*vec4(_a.x, 0., _a.y, 1.)).xz, wl = vec2(dot(im[0].xz, kV.xy), dot(im[2].xz, kV.xy));',
    '  float viv = 1. - smoothstep(kA.y - .03, kA.y + .03, _b.x*.94 + .06*iK.x), g = kwRafale(w0), H = kA.x*(.80 + .40*_b.z)*(.88 + .24*iK.y);',
    '  float pousse = min(1., H*2.5 + .12), tot = H + .85*kB.x; vec2 pe = _a.zw*pousse; vec2 pl = wl*kV.z*(.25 + g)*.16*H;',
    '  if (_b.w < .5) { float t = (1. - uv.y)/9.; float r = kB.y*(1.06 - .14*t)*viv*smoothstep(0., .12, H); P = vec3(_a.x, H*t, _a.y) + vec3(normal.x*r*KW_GROS, 0., normal.z*r*KW_GROS); P.xz += (pe + pl)*t*t; N = normal; vK = vec4(0., clamp(1. - P.y/tot, 0., 1.), t, 0.); vE = vec3(uv.x, H*t/.13 + _b.z*7., _b.z); }',
    '  else {',
    '    float rang = _b.y, h2 = _c.w, sec = smoothstep(kA.z - .55, kA.z + .55, rang), la = step(rang, kA.w - .5)*viv, u = clamp((.996 - uv.y)/.992, 0., 1.), e = (rang < 9. ? (uv.x - .012) : (uv.x - .262))/.113 - 1.;',
    '    float y0 = H + .05*kB.x - rang*.115*mix(.35, 1., smoothstep(0., 3., rang))*pousse; if (y0 < .015) { la *= smoothstep(-.42, -.05, y0)*(1. - sec); y0 = .015; } float t = clamp(y0/max(H, .05), 0., 1.);',
    '    float a0 = mix(.10 + .085*rang + .12*h2, 2.30 + .35*h2, sec), k = mix(.35 + .19*rang + .5*h2, .45 + .3*h2, sec); a0 += kSoif*.10; k *= 1. - .35*kSoif;',
    '    float L = _c.y*kB.x*mix(1., .86, sec)*la, vf = kV.z*(.25 + g); vec2 d = vec2(cos(_c.x), sin(_c.x)), s = vec2(-d.y, d.x); float tr = sin(kV.w*(4.6 + 3.*h2) + h2*43. + rang*2.1);',
    '    a0 += dot(d, wl)*vf*.16*(1. - .6*sec); k = max(.05, k + dot(d, wl)*vf*.35 + tr*.10*vf); float an = a0 + k*u; vec2 q = L/k*vec2(cos(a0) - cos(an), sin(an) - sin(a0));',
    '    float pr = min(1., .30 + 3.2*u)*pow(max(0., 1. - pow(u, 3.2)), .75), w = _c.z*pr*sqrt(max(kB.x, .05))*la*(1. - .45*kSoif)*mix(1., .8, sec);',
    '    vec3 S3 = vec3(s.x, 0., s.y), T3 = vec3(d.x*sin(an), cos(an), d.y*sin(an)), n = normalize(cross(S3, T3)); if (n.y < 0. && sec < .5) n = -n;',
    '    vec3 bs = vec3(_a.x + pe.x*t*t + pl.x*t*t, y0, _a.y + pe.y*t*t + pl.y*t*t); P = bs + vec3(d.x*q.x, q.y, d.y*q.x) + S3*w*e + n*w*abs(e)*mix(.32*(1. - u), .9, kSoif*.7); P.xz += wl*vf*.13*u*u*L; P.y = max(P.y, .01 + .02*h2);',
    '    N = normalize(n + S3*(-e*.35)); vK = vec4(sec, clamp(1. - P.y/tot, 0., 1.), u, 1.); vE = vec3(e*.5 + .5, h2, _b.z);',
    '  }',
    '}'
  ].join('\n');
  var COULEUR = [
    'varying vec4 vK; varying vec3 vE; uniform vec3 kTeinte; uniform float kSoif; uniform vec4 kB; uniform vec3 kSol; uniform vec3 kSolC; varying float vHas; varying float vBord; float kwOmbre;',
    'vec4 kwCouleur(sampler2D m){ vec4 c; if (vK.w > .5) { float e = clamp(vE.x, .01, .99); vec3 a = texture2D(m, vec2(.012 + .226*e, .996 - .992*vK.z)).rgb, b = texture2D(m, vec2(.262 + .226*e, .996 - .992*vK.z)).rgb; a *= .82 + .34*vE.y; a = mix(a, a*vec3(1.22, 1.12, .62), .35*vHas + .45*kSoif); b *= .72 + .5*vE.y; b = mix(b, b*vec3(.80, .66, .62), .5*vE.z); c = vec4(mix(a, b, vK.x), 1.); }',
    '  else { vec3 t = texture2D(m, vec2(clamp(vE.x, .505, .995), -vE.y*.5)).rgb; float l = dot(t, vec3(.35, .4, .25)); t = mix(t, l*kTeinte*4.6, .60); c = vec4(t*(.75 + .45*vE.z), 1.); } return c; }'
  ].join('\n');

  /* o : THREE, modeles (les maillages de kann.glb, par nom), rangs, longueur (m), ecart (1,50), origine [x, y, z], pente [px, pz], qualite 0 à 2 */
  function creer(o) {
    var T = o.THREE, G = new T.Group(), Mo = o.modeles, q = o.qualite == null ? 1 : o.qualite, R = o.rangs || 36, Lg = Math.round(o.longueur || 60), ec = o.ecart || 1.5, O = o.origine || [0, 0, 0], pe = o.pente || [0, 0];
    if (param('kann') === '0') return null; G.name = 'kann';
    var U = { kA: { value: new T.Vector4(0, 0, 0, 0) }, kB: { value: new T.Vector4(1, 0.0135, 1, 1) }, kV: { value: new T.Vector4(1, 0, 0.3, 0) }, kSoif: { value: 0 }, kTeinte: { value: new T.Vector3(0.5, 0.4, 0.3) }, kSol: { value: new T.Vector3(0, 1, 0) }, kSolC: { value: new T.Vector3(1, 1, 1) } };
    var src = Mo.touffe_a.material, planche = src.map, relief = src.normalMap;
    [planche, relief].forEach(function (x) { if (x) { x.wrapS = T.ClampToEdgeWrapping; x.wrapT = T.RepeatWrapping; x.anisotropy = 8; x.needsUpdate = true; } });
    function sommets(s, gros, ombre) { Object.assign(s.uniforms, U); s.defines = s.defines || {}; s.vertexShader = '#define KW_GROS ' + gros.toFixed(2) + '\n' + POSE + '\nvarying float vHas; varying float vBord;\n' + s.vertexShader; if (ombre) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 kwP, kwN; kwPose(kwP, kwN); vHas = iK.x; vBord = iK.z; vec3 transformed = kwP;'); else s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 kwP, kwN; kwPose(kwP, kwN); vHas = iK.x; vBord = iK.z; vec3 objectNormal = kwN;').replace('#include <begin_vertex>', 'vec3 transformed = kwP;'); }
    function matiere(gros) {
      var m = new T.MeshStandardMaterial({ map: planche, normalMap: q ? relief : null, roughness: 0.6, side: T.DoubleSide, envMapIntensity: 0.3 }); if (m.normalMap) m.normalScale.set(0.7, 0.7);
      m.onBeforeCompile = function (s) {
        sommets(s, gros, false); s.fragmentShader = COULEUR + '\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= kwCouleur(map); kwOmbre = mix(1., exp(-(kB.w*.80*vK.y*vK.y + .35*vK.y)*(1. - .85*vBord)), .90);')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vK.w > .5 ? mix(.55, .88, vK.x) : .62;')
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { vec3 kL = normalize((viewMatrix*vec4(kSol, 0.)).xyz), kE = normalize(vViewPosition); float ar = max(0., -dot(normal, kL)), fa = pow(clamp(-dot(kL, kE), 0., 1.), 5.); reflectedLight.directDiffuse *= mix(kwOmbre, 1., .30); reflectedLight.directSpecular *= kwOmbre*(vK.w > .5 ? .7 : .35); reflectedLight.indirectDiffuse *= kwOmbre; reflectedLight.indirectSpecular *= kwOmbre*kwOmbre; if (vK.w > .5) reflectedLight.directDiffuse += kSolC*diffuseColor.rgb*vec3(1.15, 1.25, .45)*(.26*ar + .30*fa*ar + .05*fa)*kwOmbre*kwOmbre*(1. - .55*vK.x); }');
      };
      m.customProgramCacheKey = function () { return 'kwkann' + gros + q; }; return m;
    }
    function profondeur(gros) { var m = new T.MeshDepthMaterial({ side: T.DoubleSide }); m.onBeforeCompile = function (s) { sommets(s, gros, true); }; m.customProgramCacheKey = function () { return 'kwkannO' + gros; }; return m; }
    /* les niveaux de détail : un mètre de rang chacun */
    var NIV = [['touffe_a', 1, [0, 48, 100][q]], ['touffe_b', 1.3, [160, 420, 760][q]], ['touffe_c', 1.9, R * Lg + 10]], PRES = [[0, 9], [4, 15], [6, 23]][q], M4 = new T.Matrix4(), Qt = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), V3 = new T.Vector3(), E3 = new T.Vector3(1, 1, 1);
    NIV = NIV.map(function (n) { var g = Mo[n[0]].geometry.clone(), k = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, n[2]) * 4), 4); k.setUsage(T.DynamicDrawUsage); g.setAttribute('iK', k); var me = new T.InstancedMesh(g, matiere(n[1]), Math.max(1, n[2])); me.count = 0; me.frustumCulled = false; me.castShadow = true; me.receiveShadow = true; me.customDepthMaterial = profondeur(n[1]); me.name = 'kann_' + n[0].slice(-1); me.instanceMatrix.setUsage(T.DynamicDrawUsage); G.add(me); return { me: me, k: k, max: n[2] }; });
    /* chaque mètre de rang : sa place, son hasard, coupé ou non */
    var N = R * Lg, h = alea(o.graine || 41), PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N), HA = new Float32Array(N), HB = new Float32Array(N), ROT = new Float32Array(N), COUPE = new Uint8Array(N), i, j;
    function sol(x, z) { return O[1] + pe[0] * x + pe[1] * z; }
    for (i = 0; i < R; i++) for (j = 0; j < Lg; j++) { var n0 = i * Lg + j; PX[n0] = O[0] + i * ec + (h() - 0.5) * 0.05; PZ[n0] = O[2] - (j + 0.5); PY[n0] = sol(PX[n0], PZ[n0]); HA[n0] = h(); HB[n0] = bor(0.5 + 0.55 * (Math.sin(i * 0.7 + j * 0.13) * 0.4 + Math.sin(j * 0.31 + i * 0.21) * 0.35) + (h() - 0.5) * 0.5, 0, 1); ROT[n0] = (h() < 0.5 ? PI : 0) + (h() - 0.5) * 0.10; }
    /* ce qui se pose par terre : souche, paille, cannes couchées, plumets */
    function lot(noms, max, ombre) { return noms.map(function (nm, l) { if (!Mo[nm]) return null; var m = Mo[nm].material, me; if (nm === 'plumet') { m = new T.MeshStandardMaterial({ map: m.map, alphaTest: 0.12, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.9, envMapIntensity: 0.4, color: 0xfff4ea }); } else { m = m.clone(); m.side = T.DoubleSide; m.envMapIntensity = 0.5; m.roughness = 0.75; } me = new T.InstancedMesh(Mo[nm].geometry, m, max[l]); me.count = 0; me.frustumCulled = false; me.castShadow = !!ombre; me.receiveShadow = true; me.name = 'kann_' + nm; G.add(me); return me; }); }
    var souches = lot(['souche'], [N], false)[0], pailles = lot(['paille_a', 'paille_b'], [[60, 160, 260][q], R * Lg + 40], true), cannes = lot(['cannes_a', 'cannes_b'], [[6, 26, 50][q], Math.ceil(N / 6)], true), plumets = lot(['plumet'], [[500, 1100, 1900][q]], true)[0];
    if (plumets) { plumets.material.onBeforeCompile = function (s) { Object.assign(s.uniforms, { kV: U.kV }); s.vertexShader = 'uniform vec4 kV;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec2 w = instanceMatrix[3].xz; float s0 = dot(w, kV.xy), g = .5 + .34*sin(s0*.23 - kV.w*1.35 + sin(dot(w, vec2(-kV.y, kV.x))*.13)*1.7) + .16*sin(s0*.71 - kV.w*2.7); vec2 wl = vec2(dot(instanceMatrix[0].xz, kV.xy), dot(instanceMatrix[2].xz, kV.xy)); transformed.xz += wl*kV.z*(.2 + g)*.34*position.y; }'); }; }
    var etat = { forme: null, front: 0, vent: 0.3, paille: 1 }, vu = null, fr = new T.Frustum(), PM = new T.Matrix4(), B3 = new T.Sphere(new T.Vector3(), 1), change = true;
    /* un rang de bordure reçoit le jour jusqu'en bas ; au milieu du karo la lumière s'éteint dans les feuilles */
    function bordDe(k) { var li = (k / Lg) | 0, co = k % Lg, a = Math.min(li, R - 1 - li), b = co, c = co < Lg - 1 && b > 0 && COUPE[k - 1] ? 0 : b; if (etat.front > 0) c = Math.min(c, co - etat.front * (Lg + 3) + 2); return Math.max(0, 1 - Math.min(a * 1.0, Math.max(0, c) * 0.55) * 0.55); }
    function visible(k, H) { B3.center.set(PX[k], PY[k] + H * 0.5, PZ[k]); B3.radius = 0.9 + H * 0.6; return fr.intersectsSphere(B3); }
    /* remplit les niveaux selon la distance à l'œil ; à rappeler quand l'œil bouge */
    function trier(cam) {
      PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(PM); var c = cam.position, H = etat.forme ? etat.forme.longueur + 1.4 : 1, n = [0, 0, 0], k, l, sN = 0, pN = [0, 0], cN = [0, 0], fN = 0, L = [], om = etat.forme && etat.forme.levee, fl = etat.forme ? etat.forme.plumets : 0;
      for (k = 0; k < N; k++) { var dx = PX[k] - c.x, dy = PY[k] + Math.min(H * 0.6, 1.8) - c.y, dz = PZ[k] - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 9 && !visible(k, H)) continue; L.push([d, k]); }
      L.sort(function (a, b) { return a[0] - b[0]; });
      for (l = 0; l < L.length; l++) {
        var D = L[l][0]; k = L[l][1]; M4.makeRotationY(ROT[k]); M4.setPosition(PX[k], PY[k], PZ[k]);
        if (!COUPE[k]) {
          if (om) { var z = D < PRES[0] && n[0] < NIV[0].max ? 0 : D < PRES[1] && n[1] < NIV[1].max ? 1 : 2, W = NIV[z]; W.me.setMatrixAt(n[z], M4); W.k.setXYZW(n[z], HA[k], HB[k], bordDe(k), 0); n[z]++;
            if (fl > 0.02 && plumets && D < 120 && (D < 26 || HA[k] < 32 / D)) for (j = 0; j < 9 && fN < plumets.instanceMatrix.count; j++) { var a = (k * 0.6180339 + j * 0.7548777) % 1, b = (k * 0.7548777 + j * 0.5698403) % 1; if (a > fl) continue; var He = etat.forme.longueur * (0.80 + 0.40 * b) * (0.88 + 0.24 * HB[k]); Qt.setFromAxisAngle(Y, b * 40); V3.set(PX[k] + (a - 0.2) * 0.35, PY[k] + He + 0.52, PZ[k] + (j + 0.5) / 9 - 0.5); E3.setScalar(0.72 + 0.45 * b); plumets.setMatrixAt(fN++, M4.compose(V3, Qt, E3)); E3.set(1, 1, 1); } }
          else if (D < 34) { souches.setMatrixAt(sN++, M4); }
        } else {
          if (D < 34) souches.setMatrixAt(sN++, M4);
          var li = (k / Lg) | 0, co = k % Lg; if (li % 4 === 1 && co % 2 === 0 && etat.couche) { l_(cannes, cN, D < [5, 9, 13][q], PX[k] + 0.75, PZ[k] - 0.5, (HA[k] - 0.5) * 0.35 + PI / 2, 1, 0.02); }
        }
        if ((COUPE[k] || etat.repousse) && etat.paille > 0.05 && HA[k] < etat.paille * 1.1) l_(pailles, pN, D < [4, 6.5, 9][q], PX[k] + 0.75 + (HA[k] - 0.5) * 0.2, PZ[k], HB[k] * 6.28, 1.02, 0);
      }
      function l_(P, C, pres, x, z, ro, s, y) { var w = pres && P[0] && C[0] < P[0].instanceMatrix.count ? 0 : 1; if (!P[w] || C[w] >= P[w].instanceMatrix.count) return; Qt.setFromAxisAngle(Y, ro); V3.set(x, sol(x, z) + y, z); E3.setScalar(s); P[w].setMatrixAt(C[w]++, M4.compose(V3, Qt, E3)); E3.set(1, 1, 1); }
      NIV.forEach(function (W, z2) { W.me.count = n[z2]; W.me.visible = n[z2] > 0; W.me.instanceMatrix.needsUpdate = true; W.k.needsUpdate = true; });
      [[souches, sN], [pailles[0], pN[0]], [pailles[1], pN[1]], [cannes[0], cN[0]], [cannes[1], cN[1]], [plumets, fN]].forEach(function (x) { if (x[0]) { x[0].count = x[1]; x[0].visible = x[1] > 0; x[0].instanceMatrix.needsUpdate = true; } });
      V.compte = { touffes: n.slice(), souches: sN, paille: pN.slice(), cannes: cN.slice(), plumets: fN };
    }
    var V = { groupe: G, uniforms: U, sol: sol, compte: null, planche: planche,
      /* d : un jour de culture() ; C : la culture ; r : { vent: [x, z], force, soleil: [x, y, z], lumiere: [r, v, b], paille (0 à 1), repousse } */
      regler: function (d, C, r) {
        if (d) { var f = etat.forme = forme(d, C); U.kA.value.set(f.longueur, Math.min(1, f.tiges / 14), f.vertes, f.sorties); U.kB.value.set(f.limbe, f.rayon, 1, f.extinction); U.kSoif.value = f.soif; U.kTeinte.value.set(f.couleur[0], f.couleur[1], f.couleur[2]); change = true; }
        if (r) { if (r.vent) { var m = Math.hypot(r.vent[0], r.vent[1]) || 1; U.kV.value.x = r.vent[0] / m; U.kV.value.y = r.vent[1] / m; } if (r.force != null) U.kV.value.z = r.force; if (r.soleil) U.kSol.value.set(r.soleil[0], r.soleil[1], r.soleil[2]); if (r.lumiere) U.kSolC.value.set(r.lumiere[0], r.lumiere[1], r.lumiere[2]); if (r.paille != null) etat.paille = r.paille; if (r.repousse != null) etat.repousse = r.repousse; if (r.couche != null) etat.couche = r.couche; change = true; }
        return V;
      },
      /* la coupe avance le long des rangs : part de 0 (debout) à 1 (tout coupé) */
      couper: function (part) { var lim = part * (Lg + 3); for (var k = 0; k < N; k++) { var li = (k / Lg) | 0, co = k % Lg; COUPE[k] = part > 0 && co + 2.2 * Math.abs(Math.sin(li * 1.7)) * (part < 1 ? 1 : 0) < lim ? 1 : 0; } etat.front = part; if (part > 0) etat.couche = true; change = true; return V; },
      maj: function (dt, cam) { U.kV.value.w += dt; if (!cam) return; cam.updateMatrixWorld(); var c = cam.matrixWorld.elements, s = 0; if (vu) for (var k = 0; k < 16; k++) s += Math.abs(c[k] - vu[k]) * (k > 11 ? 1 : 6); if (vu && !change && s < 0.22 && cam.aspect === V._as && cam.fov === V._fo) return; vu = Array.prototype.slice.call(c); V._as = cam.aspect; V._fo = cam.fov; change = false; trier(cam); },
      liberer: function () { G.removeFromParent(); G.traverse(function (m) { if (m.isInstancedMesh) { if (/^kann_[abc]$/.test(m.name)) m.geometry.dispose(); m.material.dispose(); m.dispose(); } }); }
    };
    if (o.scene) o.scene.add(G); return V;
  }

  var SAVOIR = {
    sujet: 'kann : un karo de canne à sucre, jour après jour', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-kann.js',
    resume: 'Un champ de canne de La Réunion qui pousse avec la vraie météo de son endroit : levée, tiges qui tallent puis se font de l\'ombre, feuilles, lumière prise, matière, sucre, eau du sol couche par couche, arrosage, paille, coupe et repousse. Le rendu en instances suit ce calcul : hauteur, nombre de tiges, feuilles vertes et sèches, plumets, vent en vagues, coupe à la main, andains, sol nu ou paillé.',
    quand: ['champ de canne à n\'importe quel âge et à n\'importe quelle altitude', 'jeu ou atelier sur la coupe, l\'arrosage, la sucrerie', 'comparer deux endroits, deux variétés, avec ou sans eau', 'décor de champ vivant en trois niveaux de détail'],
    regles: [
      'On choisit le lieu, la date et la variété ; la hauteur et le sucre se calculent, on ne les règle jamais au goût.',
      'Dire à l\'écran que c\'est le tonnage possible quand tout va bien : la moyenne de l\'île est bien plus basse (environ 76 t/ha, thèse Morel).',
      'Dans les Hauts la canne se coupe plus vieille : montrer la richesse en sucre, pas seulement les tonnes.',
      'La canne ne se sème pas : on couche des boutures, puis la souche repart après chaque coupe, cinq ou six fois.',
      'Les feuilles sèches restent accrochées à la tige : un champ adulte est brun en bas et vert en haut.',
      'Les feuilles sont sur deux rangs opposés ; l\'angle d\'or ne sert qu\'à tourner les tiges entre elles.',
      'Après la coupe, la paille reste au champ et garde l\'eau ; elle n\'est jamais brûlée dans nos images.',
      'La campagne va de juillet à décembre : proposer la coupe dans ces mois-là.',
      'Un seul vent par scène : V.regler(null, null, { vent, force }) prend celui de KwFX_METEO.',
      'Feuillage fin : avec KwFX Chaîne, image: { taa: false, fxaa: false } ; appeler V.maj(dt, camera) avant le rendu.',
      'Ce n\'est pas un outil de conseil agricole : le dire quand le jeu enseigne.'
    ],
    sources: [
      'Équations de croissance et coefficients des variétés R570, R579 et R585 : M. Christina et J.-F. Martiné, MOSICAS 1.2.0, Cirad, doi 10.5281/zenodo.15210220 ; réécrites d\'après la description du modèle.',
      'Mesures d\'essais à La Réunion (cannes, matière sèche, surface de feuilles, sucre, nombre de tiges, feuilles) : même archive, licence CC BY 4.0.',
      'Climat : fiches climatologiques de Météo-France (La Mare, Saint-Benoît, Petite-Île, Les Avirons, Étang Saint-Leu, Colimaçons, Gillot).',
      'Variétés et altitude : Cirad, étude sur la R583 dans les Hauts (agritrop 566464).',
      'Réserve en eau, profondeur des racines, moyenne de l\'île : thèse Morel (Cirad). Écart avec le possible, 96 t/ha en moyenne : Christina et al., 2021.',
      'Paille laissée par la coupe, 0,162 t par tonne de cannes : Cirad 2003 (agritrop 522352).',
      'Coupe à la main, 52 % des surfaces en 2023 : DAAF La Réunion, Agreste, juin 2025.',
      'Photos regardées, jamais copiées : Wikimedia Commons (regulator, 2008 ; B. Navez, 2006).'
    ],
    limites: ['Le tonnage calculé est celui d\'un champ sans mauvaises herbes, sans maladie, sans cyclone et bien nourri.', 'À Vue-Belle (720 m) le calcul donne environ la moitié de ce que l\'essai de 2010 a pesé ; sur la côte l\'écart est de quelques pour cent.', 'Les coefficients ont été réglés par le Cirad sur ces mêmes essais : la comparaison n\'est pas un contrôle à l\'aveugle.', 'Bilan d\'eau simplifié, effet de la paille, diamètre des tiges, floraison : repères.', 'Les averses d\'une année moyenne sont tirées au sort dans les comptes de la fiche : il n\'y a jamais de cyclone.', 'Pas de verse, pas de maladie, pas de vers blancs.']
  };
  var API = { version: VERSION, lieux: LIEUX, lieu: lieu, varietes: VARIETES, sols: SOLS, annee: annee, averses: averses, etp: etp, chaleur: chaleur, tallage: tallage, feuilles: feuilles, limbe: limbe, culture: culture, tige: tige, forme: forme, paille: paille, jourDe: jourDe, dateDe: dateDe, creer: creer, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  if (racine && racine.KwFX_SAVOIRS) racine.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  return API;
});
