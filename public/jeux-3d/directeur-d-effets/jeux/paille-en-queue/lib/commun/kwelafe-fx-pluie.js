/*!
 * KwFX Pluie 0.3 : la pluie, goutte par goutte. © Kwélafé Production (2026)
 * Lot 1 : la chute et les types de pluie. Lot 2 : le choc, selon la matière touchée. Lot 3 : l'eau qui glisse et la matière qui se mouille. Les flaques et les objets dans l'eau viennent aux lots suivants.
 *
 *   const P = KwFX_PLUIE.creer({ THREE, scene, camera, qualite: 2 });
 *   P.suivre(M);                                  // M = KwFX_METEO.creer(...) : la météo commande, la pluie obéit
 *   P.regler({ intensite: 45, vent: [6, 0], genre: 'orage' });   // ou à la main : mm/h, m/s (vers x, vers z), genre de gouttes
 *   P.egouttoirs([{ genre: 'bord', a, b, surface }, { genre: 'feuillage', centre, rayon, bas, surface }]);   // ce qui goutte encore après l'averse
 *   P.lumiere({ soleil: [x, y, z], couleur, ciel, horizon, sol, lampes: [{ p, c }] });
 *   // à chaque image : P.maj(dt) ; P.preparer(renderer, scene, camera) ; puis le dessin de la scène
 *   P.ralenti = 0.005; P.grossir = 5;             // les traits redeviennent des gouttes, grossies pour les voir : le dire à l'écran
 *
 *   KwFX_PLUIE.choc(4, 8.8, 'tole');              // ce que fait une goutte de 4 mm : couronne, gouttelettes, hauteur... Matières : tole, feuille, terre, pierre, bois, eau
 *   objet.userData.kwMatiere = 'terre';           // sinon la matière se devine au nom ; KwFX_PLUIE.banc({ THREE, parent }) montre un seul choc de tout près
 *
 *   P.mouiller(matiere, { boit: 1, lisse: 0.3, coule: 0 });   // une matière de la scène fonce, brille et laisse courir l'eau ; ce qui est à l'abri reste sec
 *   const W = KwFX_PLUIE.paroi({ THREE, parent }); W.poser(objet, 'vitre'); W.pencher(90); W.pluie(45); W.maj(dt); W.dessiner(renderer);   // les gouttes glissent, de tout près
 *
 * Le calcul (vitesse, forme, tailles, nombre) est pur et se teste sous Node. Le rendu demande three.js et WebGLRenderer.
 * « ?pluie=0 » coupe le rendu. Rien n'est mesuré sur un vrai iPhone ou iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_PLUIE) return;
  var VERSION = '0.3', G = 9.81, EAU = 998, AIR = 1.204, TENSION = 0.0728, DMAX = 6, DMIN = 0.1, NC = 16;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ================================================================ 1. une goutte */
  /* Vitesse de chute dans l'air calme (m/s), D en mm. Au-dessus de 0,8 mm : ajustement d'Atlas et coll. (1973) sur les mesures de Gunn et Kinzer (1949),
     la formule même de l'étude de l'Université de La Réunion à Gillot (Réchou et coll., 2014). En dessous, la formule devient fausse : on lit les mesures. */
  var PETITES = [[0, 0], [0.1, 0.27], [0.2, 0.72], [0.3, 1.17], [0.4, 1.62], [0.5, 2.06], [0.6, 2.47], [0.7, 2.87], [0.8, 3.27]];
  function densite(altitude) { return Math.pow(1 - 2.25577e-5 * (altitude || 0), 4.2559); }          /* part de l'air du bord de mer (atmosphère type) */
  function vitesse(D, altitude) {
    var v; D = Math.max(0, D);
    if (D >= 0.8) v = 9.65 - 10.3 * Math.exp(-0.6 * D); else { v = 0; for (var i = 1; i < PETITES.length; i++) if (D <= PETITES[i][0]) { var a = PETITES[i - 1], b = PETITES[i]; v = a[1] + (b[1] - a[1]) * (D - a[0]) / (b[0] - a[0]); break; } if (D > 0.6) v += (9.65 - 10.3 * Math.exp(-0.48) - 3.27) * (D - 0.6) / 0.2; }
    return v * Math.pow(densite(altitude), -0.4);                                                       /* l'air plus léger des Hauts freine moins */
  }
  /* Hauteur sur largeur d'une goutte qui tombe (Beard et Chuang, 1987, ajustement polynomial). Ronde sous 1 mm, elle s'aplatit ensuite. Jamais une larme. */
  function forme(D) { return D < 0.7 ? 1 : borne(1.0048 + 0.00057 * D - 0.02628 * D * D + 0.003682 * D * D * D - 0.0001677 * D * D * D * D, 0.5, 1); }
  function masse(D) { return EAU * Math.PI / 6 * Math.pow(D / 1000, 3); }                               /* kg */
  function energie(D, altitude) { var v = vitesse(D, altitude); return 0.5 * masse(D) * v * v; }         /* joules */
  function oscillation(D) { return Math.sqrt(16 * TENSION / (Math.PI * Math.PI * EAU * Math.pow(D / 1000, 3))); } /* Hz, premier mode de Rayleigh */
  function weber(D, v) { return AIR * v * v * (D / 1000) / TENSION; }                                   /* le vent contre la peau de l'eau */
  function casse(D) { return D >= DMAX; }                                                               /* au-delà de 6 mm environ, l'air la gonfle comme un sac et elle éclate */
  /* Départ arrêté : la goutte accélère puis plafonne. Solution exacte d'un frottement au carré de la vitesse. */
  function chute(D, t, altitude) { var vt = vitesse(D, altitude), x = G * t / vt; return { v: vt * Math.tanh(x), z: x > 15 ? vt * vt / G * (x - Math.LN2) : vt * vt / G * Math.log(Math.cosh(x)) }; }
  function duree(D, h, altitude) { var vt = vitesse(D, altitude), k = G * h / (vt * vt); return vt / G * (k > 15 ? k + Math.LN2 : Math.log(Math.exp(k) + Math.sqrt(Math.exp(2 * k) - 1))); }
  function angle(D, vent, altitude) { return Math.atan2(vent, vitesse(D, altitude)) * 180 / Math.PI; }  /* degrés par rapport à la verticale */

  /* ================================================================ 2. toutes les gouttes : combien, et de quelles tailles */
  /* N(D) = N0 exp(-L D), L = l R^-0,21 (Marshall et Palmer, 1948). Les trois genres suivent Joss et coll. (1968, Suisse) : des repères, pas des mesures de l'île.
     N0 est recalé pour que l'eau qui tombe fasse exactement l'intensité demandée. */
  var GENRES = { bruine: { nom: 'gouttes fines', N0: 30000, l: 5.7 }, continue: { nom: 'gouttes moyennes', N0: 8000, l: 4.1 }, orage: { nom: 'grosses gouttes', N0: 1400, l: 3 } };
  function melange(a, b, t) { return { N0: Math.exp(Math.log(a.N0) + (Math.log(b.N0) - Math.log(a.N0)) * t), l: a.l + (b.l - a.l) * t }; }
  function distribution(R, genre, altitude) {
    var g = typeof genre === 'object' ? genre : GENRES[genre] || GENRES.continue, L = g.l * Math.pow(Math.max(0.01, R), -0.21), n = 240, h = (DMAX - DMIN) / n, S = { flux: 0, nombre: 0, impacts: 0, eau: 0, voile: 0, energie: 0 }, T = [], i;
    for (i = 0; i <= n; i++) { var D = DMIN + i * h, N = g.N0 * Math.exp(-L * D) * h * (i === 0 || i === n ? 0.5 : 1), v = vitesse(D, altitude), vol = Math.PI / 6 * Math.pow(D / 1000, 3); T.push([D, N, v]); S.flux += N * v * vol * 3.6e6; S.nombre += N; S.impacts += N * v; S.eau += N * vol * EAU * 1000; S.voile += N * 2 * Math.PI / 4 * D * D * 1e-6; S.energie += N * v * 0.5 * EAU * vol * v * v; }
    var k = R > 0 ? R / S.flux : 0, cum = 0, vol0 = 0; T.forEach(function (x) { x[1] *= k; vol0 += x[1] * x[0] * x[0] * x[0]; }); var med = 0; for (i = 0; i < T.length; i++) { cum += T[i][1] * Math.pow(T[i][0], 3); if (cum >= vol0 / 2) { med = T[i][0]; break; } }
    return { R: R, L: L, brut: S.flux, recalage: k, N0: g.N0 * k, nombre: S.nombre * k, impacts: S.impacts * k, eau: S.eau * k, voile: S.voile * k, visibilite: S.voile * k > 0 ? 3 / (S.voile * k) : Infinity, energie: S.energie * k, mediane: med, table: T };
    /* nombre : gouttes par m³ ; impacts : par m² et par seconde ; eau : g/m³ ; voile : part de lumière arrêtée par mètre ; visibilité : mètres (pluie seule, sans brume) ; énergie : W/m² ; médiane : mm, la moitié de l'eau est dans des gouttes plus grosses */
  }
  /* seize tailles pour le dessin : bornes serrées en bas, larges en haut */
  function classes(dist, dmin) {
    var B = [], C = [], i, k, lo = dmin || 0.3; for (i = 0; i <= NC; i++) B.push(lo * Math.pow(DMAX / lo, Math.pow(i / NC, 0.85)));
    for (k = 0; k < NC; k++) C.push({ D: 0, n: 0, s: 0 }); dist.table.forEach(function (x) { if (x[0] < lo) return; for (k = 0; k < NC - 1 && x[0] > B[k + 1]; k++); C[k].n += x[1]; C[k].s += x[1] * x[0]; });
    var tot = C.reduce(function (s, c) { return s + c.n; }, 0), cum = 0; C.forEach(function (c, j) { c.D = c.n > 0 ? c.s / c.n : (B[j] + B[j + 1]) / 2; c.v = vitesse(c.D); cum += tot ? c.n / tot : 1 / NC; c.cum = cum; }); C[NC - 1].cum = 1.001; C.total = tot; return C;
  }

  /* ================================================================ 3. les pluies de l'île */
  /* t : le temps correspondant dans KwFX_METEO. Intensité et vent : repères, sauf ce qui est cité. */
  var PLUIES = [
    { id: 'bruine', nom: 'Bruine des Hauts', t: 'farine', genre: 'bruine', R: 0.8, vent: 6, dit: 'De toutes petites gouttes, serrées, qui flottent presque. Elles mouillent sans faire de bruit.' },
    { id: 'fine', nom: 'Pluie fine', t: 'pluie', genre: 'continue', R: 3, vent: 12, dit: 'La pluie tranquille qui dure. À Gillot, la saison sèche donne en moyenne 2,5 mm par heure quand il pleut.' },
    { id: 'alize', nom: 'Pluie d\'alizé', t: 'averse', genre: 'continue', R: 7, vent: 34, dit: 'L\'air de la mer monte sur les pentes de l\'Est et se vide. Un jour d\'alizé fort, l\'Université de La Réunion a relevé plus de 7 mm par heure.' },
    { id: 'averse', nom: 'Averse tropicale', t: 'avalasse', genre: 'orage', R: 45, vent: 18, dit: 'Elle arrive d\'un coup, lourde et droite, puis s\'en va.' },
    { id: 'orage', nom: 'Orage d\'été', t: 'orage', genre: 'orage', R: 70, vent: 30, dit: 'De grosses gouttes aplaties, des rafales, des éclairs. Au Baril, le 14 avril 2014, il est tombé 94 mm en une heure.' },
    { id: 'cyclone', nom: 'Pluie de cyclone', t: 'cyclone', genre: 'orage', R: 85, vent: 130, dit: 'Le vent va plus vite que les gouttes ne tombent : la pluie passe presque à l\'horizontale. Record du monde à Foc-Foc en janvier 1966 : 1 825 mm en 24 heures, soit 76 mm par heure sans arrêt.' },
    { id: 'fin', nom: 'Fin de pluie', t: 'eclaircie', genre: 'continue', R: 1.6, vent: 9, dit: 'Le soleil passe sous les nuages pendant que les dernières gouttes tombent. Dos au soleil, on cherche l\'arc-en-ciel. Les arbres gouttent encore.' }
  ];
  function pluie(id) { for (var i = 0; i < PLUIES.length; i++) if (PLUIES[i].id === id) return PLUIES[i]; return null; }
  function genreDe(temps, conv) { return temps === 'farine' || temps === 'brume' ? 'bruine' : temps === 'orage' || temps === 'avalasse' || temps === 'grain' || temps === 'cyclone' || conv > 0.5 ? 'orage' : 'continue'; }
  /* le vent près du sol : celui des bulletins est mesuré à 10 m, au-dessus d'un terrain dégagé (loi logarithmique, rugosité d'un jardin 0,3 m) */
  function ventSol(v10, z) { return v10 * Math.log(Math.max(1.05, (z || 2) / 0.3)) / Math.log(10 / 0.3); }

  /* ================================================================ 4. ce qui goutte encore après l'averse */
  /* Une réserve qui se remplit et se vide : un toit de tôle garde très peu d'eau, un houppier en garde environ un millimètre (repère). */
  function egouttoir(o) {
    var E = { genre: o.genre || 'feuillage', surface: o.surface || 10, garde: o.garde == null ? (o.genre === 'bord' ? 0.15 : 1.1) : o.garde, stock: 0, debit: 0, recu: 0, rendu: 0, seche: 0, tau: o.genre === 'bord' ? 25 : 240 };
    E.avancer = function (R, dt, sechage) { var plu = R / 3600 * dt, tr = E.genre === 'bord' ? 1 : 0.7, s; E.recu += plu * tr; E.stock += plu * tr; s = Math.max(0, E.stock - E.garde) * (1 - Math.exp(-dt / (E.genre === 'bord' ? 4 : 12))) + Math.min(E.stock, E.garde) * (1 - Math.exp(-dt / E.tau)); E.stock -= s; E.rendu += s; var e = Math.min(E.stock, (sechage || 0) / 3600 * dt); E.stock -= e; E.seche += e; E.debit = dt > 0 ? s / dt * E.surface : 0; return E; };   /* débit en litres par seconde */
    E.gouttes = function (D) { return E.debit / 1000 / (Math.PI / 6 * Math.pow((D || 5) / 1000, 3)); };  /* gouttes par seconde */
    return E;
  }

  /* ================================================================ 5. le choc : une goutte touche une matière */
  /* seuil : on parle d'éclatement quand K = We^1/2 Re^1/4 dépasse 57,7 (Mundo, Sommerfeld et Tropea, 1995, surface dure). part : part de l'eau qui repart en gouttelettes ; lance : vitesse de départ
     sur vitesse de chute ; boit : part bue. part, lance et boit sont des repères, sauf la terre (un tiers de la vitesse : Sun et coll., 2021). couleur : ce qui est projeté avec l'eau. */
  var NU = 0.9e-6, SEUIL = 57.7, MATIERES = {
    tole: { id: 1, nom: 'Tôle', lisse: 1, part: 0.16, lance: 0.24, hausse: 0.62, boit: 0, dit: 'Dure et lisse : l\'eau s\'étale en galette, son bord se dresse en couronne et se déchire.' },
    feuille: { id: 2, nom: 'Feuille de songe', lisse: 0.6, part: 0.07, lance: 0.17, hausse: 0.7, boit: 0, perle: 1, souple: { masse: 0.0042, f: 5.5, amorti: 0.11 }, dit: 'La feuille plie, puis se redresse. Sa peau n\'aime pas l\'eau : la galette se resserre, saute et roule en perles.' },
    terre: { id: 3, nom: 'Terre rouge', lisse: 0, part: 0.05, lance: 0.33, hausse: 0.85, boit: 0.9, grains: 1, dit: 'Le choc creuse un petit cratère et jette des grains. C\'est ainsi que la pluie commence à emporter la terre nue.' },
    pierre: { id: 4, nom: 'Basalte', lisse: 0.15, part: 0.13, lance: 0.27, hausse: 0.45, boit: 0.12, dit: 'La pierre est rugueuse : l\'eau se déchire tout de suite, au ras du sol, sans belle couronne.' },
    bois: { id: 5, nom: 'Bois', lisse: 0.25, part: 0.09, lance: 0.22, hausse: 0.5, boit: 0.55, dit: 'Le bois casse une partie de la goutte et boit le reste le long de ses fibres.' },
    eau: { id: 6, nom: 'Eau', lisse: 1, part: 0.3, lance: 0.2, hausse: 1.5, boit: 0, dit: 'La goutte creuse un trou rond. Une couronne se lève, le trou se referme et lance une petite colonne, puis des ronds s\'éloignent.' }
  };
  /* sur l'eau, ce qui se passe dépend de We (Murphy et coll., 2015, d'après des chocs filmés) ; la bulle qui fait « ploc » vient des gouttes de 0,8 à 1,1 mm (Pumphrey) */
  function regimeEau(We, D) { return We < 100 ? 'fond' : We < 300 ? 'petit jet' : We < 2000 ? 'couronne' : 'dome'; }
  function choc(D, v, matiere) {
    var m = MATIERES[matiere] || MATIERES.pierre, d = D / 1000, We = EAU * v * v * d / TENSION, Re = v * d / NU, K = Math.sqrt(We) * Math.pow(Re, 0.25), M = masse(D), Ek = 0.5 * M * v * v, x = K / SEUIL, eau = m.id === 6, eclate = eau ? We >= 300 : K > SEUIL, f = eclate ? lisse(1, 3.2, eau ? Math.sqrt(We / 300) * 1.3 : x) : 0;
    var c = { D: D, v: v, matiere: matiere, We: We, Re: Re, K: K, energie: Ek, masse: M, eclate: eclate, regime: eau ? regimeEau(We, D) : eclate ? (m.lisse > 0.5 ? 'couronne' : 'déchirée') : 'étalée', part: m.part * f };
    /* la galette : diamètre le plus large = D We^1/4 (Clanet et coll., 2004), un peu moins sur une matière rugueuse */
    c.etale = d * Math.max(1, Math.pow(We, 0.25) * (0.72 + 0.28 * m.lisse)); c.tEtale = 0.62 * c.etale / v; c.tCapillaire = 2.6 * Math.sqrt(EAU * Math.pow(d / 2, 3) / TENSION);   /* temps de contact d'une goutte qui rebondit (Richard, Clanet et Quéré, 2002) */
    c.couronne = eclate && !eau ? d * borne((x - 1) * 1.1, 0, 2.2) * m.lisse : 0; c.doigts = Math.round(borne(1.1 * Math.sqrt(We) / 2, 6, 34));
    if (eau) { /* le trou dans l'eau : environ 28 % de l'énergie de la goutte creuse une demi-sphère contre la pesanteur ; la couronne et la colonne sont des repères */
      c.trou = Math.pow(4 * 0.28 * Ek / (Math.PI * EAU * G), 0.25); c.tTrou = 0.62 * Math.sqrt(c.trou / G); c.couronne = c.regime === 'fond' ? 0 : c.trou * (c.regime === 'petit jet' ? 0.18 : 0.85); c.colonne = c.regime === 'fond' ? 0 : c.trou * { 'petit jet': 1.3, couronne: 2.3, dome: 1.5 }[c.regime]; c.bulle = D >= 0.8 && D <= 1.1; }
    if (m.grains) { c.cratere = d * 1.9 * Math.pow(Math.max(0.05, Ek / 4e-4), 0.17); c.creux = c.cratere * 0.2; c.grains = Math.round(borne(26 * Math.pow(Ek / 4e-4, 0.8), 0, 60)); }
    if (m.souple) { var s = m.souple, w = 2 * Math.PI * s.f; c.plie = M * v / ((s.masse + M) * w) * 1.6; c.frequence = s.f; c.amorti = s.amorti; }
    c.hauteur = 0; c.portee = 0; gouttelettes(c, 1).forEach(function (g) { c.hauteur = Math.max(c.hauteur, sommet(g)); c.portee = Math.max(c.portee, retombe(g)); }); return c;
  }
  /* les gouttelettes : beaucoup de petites, peu de grosses (nombre en taille puissance -5/2) ; leur eau réunie fait exactement la part annoncée */
  function gouttelettes(c, graine) {
    var m = MATIERES[c.matiere], L = [], n = c.part > 0 ? Math.round(borne(8 + 9 * (c.K / SEUIL - 1), 6, 46)) : 0, i, vol = 0, al = function (k) { var x = Math.sin((k + 1) * 78.233 + (graine || 0) * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (i = 0; i < n; i++) { var u = (i + 0.5) / n, a = Math.pow(0.05, -1.5), b = Math.pow(0.22, -1.5), t = Math.pow(a + (b - a) * u, -1 / 1.5); vol += t * t * t; L.push({ t: t }); }
    var k = n ? Math.cbrt(c.part / vol) : 0; if (k > 1.6) { k = 1.6; c.part = vol * k * k * k; }
    L.forEach(function (g, j) { g.d = g.t * k * c.D; var az = j * 2.39996 + al(j) * 0.7, s = c.v * m.lance * (0.35 + 0.75 * al(j + 40)) * Math.pow(0.09 / Math.max(0.05, g.t), 0.35), el = Math.atan(m.hausse) * (0.75 + 0.5 * al(j + 90)); g.v = [Math.cos(az) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(az) * Math.cos(el) * s]; g.t0 = (c.trou ? 0.25 + 0.5 * al(j + 7) : 0.3 + 0.9 * al(j + 7)) * (c.trou ? c.tTrou : c.tEtale); g.r0 = c.trou ? c.trou * 0.95 : c.etale * 0.42; g.h0 = c.couronne * 0.9; g.az = az; g.tau = vitesse(g.d) / G; });
    c.gouttelettes = n; return L;
  }
  /* trajectoire avec l'air qui freine : une gouttelette de 0,2 mm s'arrête presque tout de suite, une de 1 mm part loin */
  function place(g, t) { var T = Math.max(0.002, g.tau), e = T * (1 - Math.exp(-t / T)); return [Math.cos(g.az) * g.r0 + g.v[0] * e, g.h0 + (g.v[1] + G * T) * e - G * T * t, Math.sin(g.az) * g.r0 + g.v[2] * e]; }
  function sommet(g) { var T = Math.max(0.002, g.tau); return place(g, T * Math.log(1 + g.v[1] / (G * T)))[1]; }
  function retombe(g) { var a = 0.001, b = 2, i; for (i = 0; i < 30; i++) { var m = (a + b) / 2; if (place(g, m)[1] > 0) a = m; else b = m; } var p = place(g, a); return Math.hypot(p[0], p[2]); }
  /* les ronds : vagues où pesanteur et peau de l'eau agissent ensemble, w² = g k + s k³ / rho. La plus lente avance à 23 cm par seconde. */
  function J0(x) { x = Math.abs(x); if (x < 8) { var y = x * x; return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * -184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); } var z = 8 / x, w = z * z, q = x - 0.785398164; return Math.sqrt(0.636619772 / x) * (Math.cos(q) * (1 + w * (-0.001098628627 + w * (0.00002734510407 + w * -0.000002073370639))) - z * Math.sin(q) * (-0.01562499995 + w * (0.0001430488765 + w * -0.000006911147651))); }
  function pulsation(k) { return Math.sqrt(G * k + TENSION / EAU * k * k * k); }
  function ronds(s, rayons, nk) { /* s : largeur du creux de départ (m). Rend une fonction h(t) -> hauteurs pour un creux de 1 */
    nk = nk || 72; var kmax = 4.2 / s, dk = kmax / nk, K = [], i, B = []; for (i = 0; i < nk; i++) { var k = (i + 0.5) * dk; K.push([pulsation(k), 2 * NU * k * k * 3, k * s * s * Math.exp(-k * k * s * s / 2) * dk]); }
    rayons.forEach(function (r) { var l = new Float32Array(nk); for (i = 0; i < nk; i++) l[i] = J0((i + 0.5) * dk * r) * K[i][2]; B.push(l); });
    return function (t, sortie) { var c = K.map(function (x) { return Math.cos(x[0] * t) * Math.exp(-x[1] * t); }), n = B.length, j; sortie = sortie || new Float32Array(n); for (j = 0; j < n; j++) { var h = 0, l = B[j]; for (i = 0; i < nk; i++) h += l[i] * c[i]; sortie[j] = -h; } return sortie; };
  }
  /* de quelle matière est un objet : userData.kwMatiere d'abord, sinon le nom de sa matière */
  function matiereDe(o, m) { var u = (o && o.userData.kwMatiere) || (m && m.userData.kwMatiere); if (u) return u; var n = ((m && m.name) || '') + ' ' + ((o && o.name) || ''); return /toit|tole|zinc|fer|laiton|vitre/i.test(n) ? 'tole' : /plante|feuil|palm|flore|arbre|herbe|gazon/i.test(n) || (m && m.alphaTest > 0) ? 'feuille' : /terre|sable/i.test(n) ? 'terre' : /pierre|sentier|beton|basalte|enrobe/i.test(n) ? 'pierre' : /eau|bassin/i.test(n) ? 'eau' : 'bois'; }

  /* ================================================================ 6. le rendu de la pluie */
  var COMMUN = [
    'uniform float uTemps, uPose, uPx, uGain, uEclair; uniform vec3 uSol, uCSol, uCiel, uHor, uTer; uniform vec4 uLampe[4]; uniform vec3 uCLampe[4];',
    'uniform sampler2D tAbri, tMat; uniform mat4 uAbri, uAbriInv; uniform float uAbriOn, uAbriBiais, uTexel; uniform vec4 uMat[8]; uniform vec3 uTerre;',
    'float ha(float n){ return fract(sin(n * 91.3458) * 47453.5453); }',
    'vec3 cielDe(vec3 d){ vec3 c = d.y > 0. ? mix(uHor, uCiel, pow(clamp(d.y, 0., 1.), .55)) : mix(uHor * .55, uTer, clamp(-d.y * 3., 0., 1.)); float s = max(dot(d, uSol), 0.); return c + uCSol * (.05 * pow(s, 8.) + .5 * pow(s, 90.)); }',
    'vec3 lampesEn(vec3 p){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 e = uLampe[i].xyz - p; c += uCLampe[i] * uLampe[i].w / (1. + dot(e, e) * 2.2); } return c; }',
    /* la carte d'abri : la scène vue depuis l'endroit d'où vient la pluie, comme une carte d'ombres. Derrière un toit, il ne pleut pas. */
    /* ce que touche la pluie au-dessus du point o : la place, la pente et la matière. uMat : part projetée, vitesse de départ, hausse, lisse */
    'vec3 depuis(vec2 c){ vec4 w = uAbriInv * vec4(vec3(c, texture2D(tAbri, c).r) * 2. - 1., 1.); return w.xyz / w.w; }',
    'void toucher(vec3 o, out vec3 h, out vec3 n, out float mat){ h = o; n = vec3(0., 1., 0.); mat = 3.; if (uAbriOn < .5) return; vec4 q = uAbri * vec4(o, 1.); vec2 c = q.xy / q.w * .5 + .5; if (c.x < .01 || c.x > .99 || c.y < .01 || c.y > .99) return; h = depuis(c); mat = floor(texture2D(tMat, c).r * 255. / 25. + .5); vec3 a = depuis(c + vec2(uTexel, 0.)) - depuis(c - vec2(uTexel, 0.)), b = depuis(c + vec2(0., uTexel)) - depuis(c - vec2(0., uTexel)); vec3 m = cross(a, b); if (m.y < 0.) m = -m; if (length(a) < .35 && length(b) < .35 && length(m) > 1e-9) n = normalize(m); if (n.y < .25) n = vec3(0., 1., 0.); }',
    'float abrite(vec3 p){ if (uAbriOn < .5) return 0.; vec4 q = uAbri * vec4(p, 1.); vec3 c = q.xyz / q.w * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 0.; return texture2D(tAbri, c.xy).r < c.z - uAbriBiais ? 1. : 0.; }'
  ].join('\n');
  var V_GOUTTE = COMMUN + [
    '', 'attribute vec4 aG; uniform vec3 uCam, uDep[' + NC + '], uVit[' + NC + ']; uniform float uD[' + NC + '], uCum[' + NC + '], uPresque, uBoite, uPart, uGros, uTurb, uBas, uPres, uPorte;',
    'varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){',
    '  int k = 0; for (int i = 0; i < ' + (NC - 1) + '; i++) if (aG.w > uCum[i]) k = i + 1;',
    '  float D = uD[k] * (.9 + .2 * ha(aG.w * 7.1)); vec3 v = uVit[k];',
    '  vec3 p = aG.xyz * uBoite + uDep[k]; float ph = ha(aG.x * 13.7 + aG.z) * 6.283; p.xz += uTurb * vec2(sin(uTemps * 1.7 + ph + p.y), cos(uTemps * 1.3 + ph * 2. + p.y * .8));',
    '  p = uCam + mod(p - uCam + uBoite * .5, vec3(uBoite)) - uBoite * .5; vec3 e = p - uCam; float dist = length(e);',
    '  float vie = step(aG.w * 0. + ha(aG.y * 31.1 + aG.w * 5.3), uPart) * step(uBas, p.y) * (1. - abrite(p));',
    '  vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p - v * uPose, 1.); float z = max(-a.z, .02), pix = uPx * z, r = D * .0005 * uGros;',
    '  if (vie < .5 || -a.z < .06 || -b.z < .06) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  vec2 dir = b.xy / -b.z - a.xy / -a.z; float l = length(dir); dir = l > 1e-6 ? dir / l : vec2(0., 1.); vec2 cote = vec2(-dir.y, dir.x);',
    '  float w = max(r, pix * .62), lon = length(v) * uPose; vGoutte = 1. - smoothstep(1.2, 5., lon / (2. * r)); vAplat = D;',
    '  vec3 q = mix(a.xyz, b.xyz, position.y * .5 + .5); q.xy += cote * w * position.x + dir * w * position.y * mix(1., 1. - .072 * max(0., D - 1.), vGoutte);',
    '  gl_Position = projectionMatrix * vec4(q, 1.); vU = position.xy; vVue = normalize(p - uCam);',
    /* une goutte qui file ne couvre chaque point qu'une petite part de la pose ; uGain rapproche ce que l'œil retient */
    '  float couvre = r / w, passe = min(1., 2. * r / max(lon, 1e-5)); vA = mix(min(1., couvre * passe * uGain), couvre, vGoutte);',
    '  vA *= smoothstep(uBoite * .5, uBoite * .38, dist) * smoothstep(max(uPres, uPresque), max(uPres, uPresque) + .5, dist);',
    /* la goutte est une petite boule d'eau : elle ramasse la lumière d'un champ très large (165 degrés : Garg et Nayar, 2007), d'où un trait plus clair que le fond */
    '  float av = max(dot(vVue, uSol), 0.); vC = uHor * .52 + uCiel * .34 + uTer * .10 + uCSol * (.035 + .55 * pow(av, 10.)) + lampesEn(p) + vec3(.75, .85, 1.) * uEclair * 1.6;',
    '}'].join('\n');
  var F_GOUTTE = COMMUN + [
    '', 'uniform sampler2D tImage; uniform float uImage; uniform vec2 uRes; varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){',
    '  float bord = 1. - abs(vU.x); vec3 c = vC; float a = vA * smoothstep(0., .55, bord) * smoothstep(1., .8, abs(vU.y));',
    '  if (vGoutte > .01) {',
    '    float d2 = dot(vU, vU); if (d2 > 1. && vGoutte > .99) discard; float nz = sqrt(max(0., 1. - d2)), f = .02 + .98 * pow(1. - nz, 5.);',
    /* dans une vraie goutte, le paysage est à l'envers : le ciel en bas, le sol en haut */
    '    vec3 dr = normalize(vVue * (.35 + nz) - vec3(0., vU.y * 1.7, 0.) - cross(vVue, vec3(0., 1., 0.)) * vU.x * 1.7); vec3 g = cielDe(dr);',
    '    if (uImage > .5) { vec2 s = gl_FragCoord.xy / uRes - vU * vec2(.16, .20) * (1.2 - nz * .3); g = mix(g, texture2D(tImage, clamp(s, .002, .998)).rgb, .8); }',
    '    g = mix(g, cielDe(reflect(vVue, normalize(vec3(vU.x, vU.y, nz)))), f) * mix(.35, 1., smoothstep(0., .5, nz)); g += uCSol * .35 * smoothstep(.93, .99, 1. - length(vU - vec2(-.35, .42)));',
    '    c = mix(c, g, vGoutte); a = mix(a, vA * smoothstep(1., .93, sqrt(d2)), vGoutte);',
    '  }',
    '  if (a < .003) discard; gl_FragColor = vec4(c, min(a, 1.));',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  /* les gouttes qui se détachent d'un toit ou d'une feuille : elles partent de l'arrêt et accélèrent */
  var V_EGOUT = COMMUN + [
    '', 'attribute vec4 aA, aB; uniform vec3 uCam; uniform float uGros; uniform vec2 uVentS; varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){ float per = aB.y, cyc = uTemps / per + aB.x, n = floor(cyc), t = fract(cyc) * per; vec3 dep = aA.xyz + vec3(ha(n + aB.x * 9.) - .5, 0., ha(n * 1.7 + aB.x * 5.) - .5) * aB.w; float vt = 9.1, D = 4.6;',
    '  float pend = .35, tt = max(0., t - pend), z = vt * vt / 9.81 * log(cosh(min(9.81 * tt / vt, 12.))), v = vt * tanh(9.81 * tt / vt); vec3 p = dep - vec3(0., z, 0.); p.xz += uVentS * tt * tt * .5;',
    '  if (aA.w < .5 || p.y < aB.z) { gl_Position = vec4(2., 2., 2., 1.); return; } vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p + vec3(0., v * uPose, 0.), 1.); float zz = max(-a.z, .02), r = D * .0005 * uGros * min(1., .4 + t / pend * .6), w = max(r, uPx * zz * .62), lon = v * uPose;',
    '  if (-a.z < .1) { gl_Position = vec4(2., 2., 2., 1.); return; } vGoutte = 1. - smoothstep(1.2, 5., lon / (2. * r)); vAplat = D; vec2 dir = vec2(0., 1.); vec3 q = mix(a.xyz, b.xyz, position.y * .5 + .5); q.xy += vec2(w * position.x, w * position.y); gl_Position = projectionMatrix * vec4(q, 1.); vU = position.xy; vVue = normalize(p - uCam);',
    '  float couvre = r / w, passe = min(1., 2. * r / max(lon, 1e-5)); vA = mix(min(1., couvre * passe * uGain * 1.5), couvre, vGoutte) * smoothstep(40., 25., zz); float av = max(dot(vVue, uSol), 0.); vC = uHor * .55 + uCiel * .35 + uTer * .1 + uCSol * (.05 + .6 * pow(av, 10.)) + lampesEn(p) + vec3(.75, .85, 1.) * uEclair * 1.6; }'].join('\n');
  /* les impacts (lot 2). Chaque choc a sa place, sa matière et sa goutte, avec les mêmes nombres que choc(). Trois dessins : les gouttelettes une par une près de l'œil, le petit panache au loin, le rond sur ce qui est mouillé. */
  var SOURCE = [
    'uniform vec3 uCam, uVit[' + NC + ']; uniform float uD[' + NC + '], uCum[' + NC + '], uPart, uRayon, uBas, uGros, uMouille;',
    '#ifdef EGOUT', 'attribute vec4 aA, aB;', '#else', 'attribute vec4 aI;', '#endif',
    'attribute vec4 aJ;',
    'bool source(out vec3 h, out vec3 n, out float mat, out float D, out float v, out float age, out float gr){',
    '#ifdef EGOUT',   /* la goutte qui tombe du toit ou d'une feuille : l'heure et la place de son arrivée sont connues */
    '  float per = aB.y, cyc = uTemps / per + aB.x, c = floor(cyc), vt = 9.1; vec3 dep = aA.xyz + vec3(ha(c + aB.x * 9.) - .5, 0., ha(c * 1.7 + aB.x * 5.) - .5) * aB.w; float H = max(.05, dep.y - aB.z), e = exp(9.81 * H / (vt * vt)), tl = vt / 9.81 * log(e + sqrt(e * e - 1.)); h = vec3(dep.x, aB.z, dep.z); h.xz += uVentS * tl * tl * .5; n = vec3(0., 1., 0.); mat = aA.w - 1.; D = 4.6; v = vt * tanh(9.81 * tl / vt); age = fract(cyc) * per - .35 - tl; gr = ha(c * 3.1 + aB.x * 77.); return aA.w > .5 && age > 0.;',
    '#else',
    '  float per = .42 + .22 * aI.w, cyc = uTemps / per + aI.z * 17., c = floor(cyc); age = fract(cyc) * per; gr = ha(c * 3.1 + aI.x * 77.); float cap = floor(atan(-viewMatrix[2][2], -viewMatrix[0][2]) * 4. + .5) / 4., a = cap + (ha(c + aI.x * 31.) - .5) * 2.7, d = uRayon * pow(ha(c * 1.3 + aI.y * 57.), 1.15); vec2 oeil = floor(uCam.xz * 2. + .5) * .5; toucher(vec3(oeil.x + cos(a) * d, uBas, oeil.y + sin(a) * d), h, n, mat);',
    '  float w = 1. - .4 * pow(ha(c * 2.3 + aI.w * 19.), 1.5); int k = 0; for (int i = 0; i < ' + (NC - 1) + '; i++) if (w > uCum[i]) k = i + 1; D = uD[k]; v = length(uVit[k]); return ha(aI.y * 91. + aI.x) < uPart;',
    '#endif', '}',
    'float vtDe(float d){ return d < .8 ? 4.1 * d : 9.65 - 10.3 * exp(-.6 * d); }',
    'vec3 lumiereEau(vec3 p){ float av = max(dot(normalize(p - uCam), uSol), 0.); return uHor * .85 + uCiel * .55 + uTer * .08 + uCSol * (.05 + .55 * pow(av, 8.)) + lampesEn(p) + vec3(.75, .85, 1.) * uEclair * 1.4; }'
  ].join('\n');
  var V_ECLAT = COMMUN + '\nuniform vec2 uVentS;\n' + SOURCE + [
    '', 'varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){ vec3 h, n; float mat, D, v, age, gr; bool ok = source(h, n, mat, D, v, age, gr); int im = int(clamp(mat, 0., 7.)); vec4 m = uMat[im]; float We = 13.7 * v * v * D, j = aJ.x, a1 = ha(gr * 91. + j * 3.7), a2 = ha(gr * 47. + j * 9.1), a3 = ha(gr * 13. + j * 5.3), fort = smoothstep(120., 1400., We);',
    '  float d = D * (.05 + .19 * a1 * a1 * a1), az = (j + a2) * 2.39996, s = v * m.y * (.35 + .75 * a2) * pow(clamp(.09 * D / max(d, .02), .2, 2.), .35), el = atan(m.z) * (.75 + .5 * a3), T = max(.004, vtDe(d) / 9.81);',
    '  vec3 tx = normalize(cross(n, abs(n.x) > .8 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), tz = cross(tx, n), u = (tx * cos(az) + tz * sin(az)) * cos(el) + n * sin(el), vi = u * s; float t = age - .003 * a3, ex = exp(-t / T); vec3 g = vec3(uVentS.x * 2., -9.81 * T, uVentS.y * 2.); g.xz *= .35; vec3 p = h + n * .003 + g * t + (vi - g) * T * (1. - ex), vv = g + (vi - g) * ex;',
    '  bool vit = ok && t > 0. && dot(p - h, n) > .0005 && a3 * .999 < clamp(fort * m.x * 7., 0., 1.); vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p - vv * uPose, 1.); float z = -a.z; if (!vit || z < .08 || -b.z < .08 || z > 9.) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  float r = d * .0005 * uGros, w = max(r, uPx * z * .62), lon = length(vv) * uPose; vec2 dir = b.xy / -b.z - a.xy / -a.z; float l = length(dir); dir = l > 1e-6 ? dir / l : vec2(0., 1.); vGoutte = 1. - smoothstep(1.2, 5., lon / (2. * r)); vAplat = d; vec3 q = mix(a.xyz, b.xyz, position.y * .5 + .5); q.xy += vec2(-dir.y, dir.x) * w * position.x + dir * w * position.y; gl_Position = projectionMatrix * vec4(q, 1.); vU = position.xy; vVue = normalize(p - uCam);',
    '  float couvre = r / w, passe = min(1., 2. * r / max(lon, 1e-5)); vA = mix(min(1., couvre * passe * uGain * 1.2), min(1., couvre * 5.), vGoutte) * smoothstep(9., 6., z); vC = lumiereEau(p); if (im == 3) { float bo = .35 + .5 * a2; vC = mix(vC, uTerre * (uHor * .9 + uCSol * .2 + lampesEn(p)), bo); vGoutte *= 1. - bo; } }'].join('\n');
  var V_IMPACT = COMMUN + '\nuniform vec2 uVentS;\n' + SOURCE + [
    '', 'varying vec2 vU; varying float vT, vA, vG, vL, vPix; varying vec3 vC;',
    'void main(){ vec3 h, n; float mat, D, v, age, gr; bool ok = source(h, n, mat, D, v, age, gr); int im = int(clamp(mat, 0., 7.)); vec4 m = uMat[im]; vG = gr; vL = m.w; float vie = .10 + .05 * gr; vT = age / vie; vec4 q = viewMatrix * vec4(h, 1.); float dist = -q.z; if (!ok || vT > 1. || dist < .4) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  float t = (.011 + .0125 * D * sqrt(m.x * 7.)) * (.7 + .6 * gr); q.xy += position.xy * t * vec2(1.5, 1.) + (viewMatrix * vec4(n, 0.)).xy * t * .85; gl_Position = projectionMatrix * q; vU = position.xy; vPix = uPx * dist / t; vA = min(1., t / (uPx * dist * 2.)) * smoothstep(uRayon, uRayon * .55, dist) * mix(.4, 1., smoothstep(1.5, 4., dist)); vC = lumiereEau(h) * .95; if (im == 3) vC = mix(vC, uTerre * (uHor + uCSol * .2 + lampesEn(h)), .4); }'].join('\n');
  var F_IMPACT = COMMUN + [
    '', 'varying vec2 vU; varying float vT, vA, vG, vL, vPix; varying vec3 vC;',
    'void main(){ float a = 0.; vec2 u = vec2(vU.x, vU.y * .5 + .5); for (int i = 0; i < 7; i++) { float f = float(i), h = ha(f * 3.7 + vG * 50.), an = (f + .5) / 7. * 3.1416 + (h - .5) * .4; vec2 v = vec2(cos(an) * (.7 + .5 * h), sin(an) * (1.3 + .7 * h)); vec2 p = v * vT * .75; p.y -= 1.35 * vT * vT; float r0 = .05 + .06 * h, r = max(r0, vPix * .9); if (p.y > -.02) a += smoothstep(r, r * .35, length((u - p) * vec2(1.5, 1.))) * (1. - vT * .6) * min(1., r0 / r * 1.6); }',
    '  float cour = abs(length(u * vec2(1., 3.2)) - (.12 + .5 * vT)); a += .45 * vL * smoothstep(.07, .0, cour) * (1. - vT); a = min(a, 1.) * vA * .9; if (a < .01) discard; gl_FragColor = vec4(vC, a);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  /* le rond : une petite vague qui s'élargit à 23 cm par seconde, couchée sur ce qui est mouillé et assez plat */
  var V_ROND = COMMUN + '\nuniform vec2 uVentS;\n' + SOURCE + [
    '', 'varying vec2 vU; varying float vA, vR; varying vec3 vN, vP, vTx, vTz;',
    'void main(){ vec3 h, n; float mat, D, v, age, gr; bool ok = source(h, n, mat, D, v, age, gr); float film = mat > 5.5 ? 1. : (mat == 4. || mat == 1.) ? .5 * uMouille : mat == 3. ? .28 * uMouille : 0., dist = length(h - uCam); if (!ok || film < .02 || n.y < .9 || dist > 11. || age > .34) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  vR = .004 * D * .6 + .23 * age; float t = vR + .022; vec3 tx = normalize(cross(n, vec3(0., 0., 1.))), tz = cross(tx, n); vec3 p = h + n * .003 + (tx * position.x + tz * position.y) * t; vU = position.xy * t; vN = n; vTx = tx; vTz = tz; vP = p; vA = film * exp(-age * 9.) * smoothstep(1.2, 3., D) * smoothstep(11., 6., dist); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position.z -= .0006 * gl_Position.w; }'].join('\n');
  var F_ROND = COMMUN + '\nuniform vec3 uCam;' + [
    '', 'varying vec2 vU; varying float vA, vR; varying vec3 vN, vP, vTx, vTz;',
    'void main(){ float r = length(vU), x = (r - vR) / .0085, p = cos(x * 3.1416) * exp(-x * x * .35) * step(-3.2, x); vec2 d = vU / max(r, 1e-4); vec3 n = normalize(vN + (vTx * d.x + vTz * d.y) * p * .55), e = normalize(vP - uCam); float f = .03 + .97 * pow(1. - max(0., dot(-e, n)), 5.), f0 = .03 + .97 * pow(1. - max(0., dot(-e, vN)), 5.); vec3 c = cielDe(reflect(e, n)) + uCSol * smoothstep(.985, .998, dot(reflect(e, n), uSol)) * 2. + vec3(.75, .85, 1.) * uEclair; float a = vA * abs(p) * (.25 + 1.6 * f); if (a < .004) discard; gl_FragColor = vec4(c * mix(.55, 1.15, step(0., p)), min(a, .9));',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  /* la passe des matières : chaque objet peint d'un gris qui dit sa matière */
  var V_MAT = ['#include <common>', '#include <uv_pars_vertex>', '#include <skinning_pars_vertex>', 'varying vec2 vUvM; void main(){ vUvM = uv; #KW', '#include <skinbase_vertex>', '#include <begin_vertex>', '#include <skinning_vertex>', '#include <project_vertex>', '}'].join('\n').replace(' #KW', '');
  var F_MAT = 'uniform float uId, uSeuil; uniform sampler2D tCouleur; uniform vec2 uRep; varying vec2 vUvM; void main(){ if (uSeuil > 0. && texture2D(tCouleur, vUvM).a < uSeuil) discard; gl_FragColor = vec4(vec3(uId * 25. / 255.), 1.); }';
  /* au loin on ne voit plus les gouttes mais des rideaux, et l'air devient laiteux : la part de lumière arrêtée vient du nombre de gouttes calculé */
  var V_RIDEAU = 'varying vec3 vP; uniform vec3 uCam; uniform float uRay; void main(){ vP = position * vec3(uRay, uRay, uRay); vec4 p = viewMatrix * vec4(uCam + vP, 1.); gl_Position = projectionMatrix * p; }';
  var F_RIDEAU = COMMUN + [
    '', 'varying vec3 vP; uniform vec3 uCam; uniform float uBas, uRay, uVoile, uDef, uPenteX, uTraits, uArc, uGrain, uPlafond;',
    'float br(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float x0 = mod(i.x, n), x1 = mod(i.x + 1., n), a = ha(x0 + i.y * 57.), b = ha(x1 + i.y * 57.), c = ha(x0 + (i.y + 1.) * 57.), d = ha(x1 + (i.y + 1.) * 57.); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }',
    'vec3 arc(float a){ vec3 c = vec3(smoothstep(1.1, 0., abs(a - 42.1)), smoothstep(1., 0., abs(a - 41.4)), smoothstep(1., 0., abs(a - 40.7))); c += .28 * vec3(smoothstep(1.7, 0., abs(a - 50.6)), smoothstep(1.7, 0., abs(a - 51.9)), smoothstep(1.7, 0., abs(a - 53.2))); return c + vec3(.05) * smoothstep(42., 30., a); }',
    /* tour : la place autour de l'oeil, de 0 à 1 ; chaque bruit a un nombre entier de motifs par tour, donc aucune couture */
    'void main(){ vec3 d = normalize(vP); float brut = atan(vP.x, vP.z), tour = brut / 6.2831853 + .5 + vP.y * uPenteX * sin(brut + 1.2) / (6.2831853 * uRay), s = 0.;',
    '  for (int i = 0; i < 2; i++) { float e = (i == 0 ? 1. : 1.9) * uGrain, n = floor(uRay * 56. * e), m = floor(uRay * 2.) + float(i); s += br(vec2(tour * n, (vP.y + uDef * (i == 0 ? 1. : .86)) * .55 * e), n) * br(vec2(tour * m, (vP.y + uDef * .5) * .05 + uTemps * .05), m); }',
    '  float raies = smoothstep(.45, 1.35, s) * uTraits, a = clamp(uVoile * (.72 + .55 * br(vec2(tour * 9., uTemps * .07), 9.)) + raies * mix(.30, .11, smoothstep(.06, .4, d.y)), 0., .94) * smoothstep(uBas - .2, uBas + uRay * .16, vP.y + uCam.y) * smoothstep(1., .55, d.y);',
    '  float av = max(dot(d, uSol), 0.); vec3 c = uHor * 1.04 + uCSol * .10 * pow(av, 6.) + vec3(.7, .82, 1.) * uEclair * .9; c += uCiel * .15; if (uPlafond > .01) { float v = br(vec2(tour * 7., d.y * 5. + uTemps * .004), 7.) * .6 + br(vec2(tour * 19., d.y * 13. + uTemps * .007), 19.) * .4, pl = uPlafond * smoothstep(-.02, .16, d.y); c = mix(c, mix(uHor, uCiel, .55 * d.y + .25) * (.74 + .42 * v), pl); a = max(a, pl); }',
    '  if (uArc > .001) { float g = degrees(acos(clamp(dot(d, -uSol), -1., 1.))); vec3 r = arc(g) * uArc * smoothstep(-.02, .05, d.y); c += r * vec3(1.25, .95, 1.) * (length(uCSol) * .22 + .9) / max(a, .1); a = max(a, .1 * smoothstep(0., .25, r.r + r.g + r.b)); }',
    '  if (a < .004) discard; gl_FragColor = vec4(c, a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');

  function coupe() { try { return /[?&]pluie=0/.test(global.location.search); } catch (e) { return false; } }
  function creer(o) {
    o = o || {}; var T = o.THREE, scene = o.scene, camera = o.camera, q = o.qualite == null ? 1 : borne(o.qualite | 0, 0, 2); if (!T || !scene || !camera || coupe()) return null;
    var COUCHES = [[{ boite: 6, n: 9000 }, { boite: 15, n: 12000 }], [{ boite: 6, n: 22000 }, { boite: 17, n: 34000 }], [{ boite: 6, n: 45000 }, { boite: 19, n: 80000 }]][q], racine = new T.Group(); racine.name = 'kwfx-pluie'; scene.add(racine);
    var vec = function (n) { return Array.from({ length: n }, function () { return new T.Vector3(); }); }, v4 = function (n) { return Array.from({ length: n }, function () { return new T.Vector4(); }); };
    var U = { uTemps: { value: 0 }, uPose: { value: 1 / 60 }, uPx: { value: 0.001 }, uGain: { value: 5 }, uEclair: { value: 0 }, uSol: { value: new T.Vector3(0.4, 0.7, 0.5).normalize() }, uCSol: { value: new T.Color(1, 1, 1) }, uCiel: { value: new T.Color(0.4, 0.5, 0.62) }, uHor: { value: new T.Color(0.7, 0.75, 0.8) }, uTer: { value: new T.Color(0.1, 0.12, 0.08) }, uLampe: { value: v4(4) }, uCLampe: { value: vec(4) }, tAbri: { value: null }, tMat: { value: null }, uTexel: { value: 1 / 512 }, uMat: { value: v4(8) }, uTerre: { value: new T.Color('#8a4326') }, uMouille: { value: 0 }, uPresque: { value: 0 }, uAbri: { value: new T.Matrix4() }, uAbriInv: { value: new T.Matrix4() }, uAbriOn: { value: 0 }, uAbriBiais: { value: 0.004 },
      uCam: { value: new T.Vector3() }, uDep: { value: vec(NC) }, uVit: { value: vec(NC) }, uD: { value: new Array(NC).fill(1) }, uCum: { value: new Array(NC).fill(1) }, uTurb: { value: 0.02 }, uGros: { value: 1 }, uBas: { value: o.sol == null ? 0 : o.sol }, tImage: { value: null }, uImage: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uVentS: { value: new T.Vector2() }, uAxe: { value: new T.Vector3() } };
    Object.keys(MATIERES).forEach(function (k) { var m = MATIERES[k]; U.uMat.value[m.id].set(m.part, m.lance, m.hausse, m.lisse); }); var tous = function (x) { x = Object.assign({}, x || {}); delete x.defs; return Object.assign({}, U, x); }, S = { R: 0, vent: [0, 0], genre: { N0: 8000, l: 4.1 }, altitude: o.altitude || 0, brume: 0, arc: 0, sechage: 0.3 }, C = { R: 0, vent: [0, 0], genre: 'continue' }, dist = distribution(0, 'continue'), cl = classes(distribution(5, 'continue'), 0.3), M = null, sale = true, abriVent = null, egs = [], t = 0, def = 0, images = 0, r0 = 1;
    var EAUX = new T.Vector4(), SENS = new T.Vector3(0, -1, 0);
    var DISPO = { transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false };
    function alea(n) { var x = 0.5, r = [], i, g = 1.32471795724; for (i = 0; i < n; i++) r.push(((i + 1) / g) % 1, ((i + 1) / (g * g)) % 1, ((i + 1) / (g * g * g) + x) % 1, (i * 0.61803398875 + 0.31) % 1); return new Float32Array(r); }
    function instances(n, vs, fs, attr, unif, ordre) { var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); Object.keys(attr).forEach(function (k) { g.setAttribute(k, attr[k].isBufferAttribute ? attr[k] : new T.InstancedBufferAttribute(attr[k], 4)); }); g.instanceCount = n; var m = new T.Mesh(g, new T.ShaderMaterial(Object.assign({ uniforms: tous(unif), vertexShader: vs, fragmentShader: fs, defines: unif && unif.defs || {} }, DISPO))); m.frustumCulled = false; m.renderOrder = ordre; m.castShadow = m.receiveShadow = false; racine.add(m); return m; }
    var gouttes = COUCHES.map(function (c, i) { var a = alea(c.n); return Object.assign(instances(c.n, V_GOUTTE, F_GOUTTE, { aG: a }, { uBoite: { value: c.boite }, uPart: { value: 0 }, uPres: { value: i ? 2.2 : 0.12 }, uPorte: { value: 0 } }, 12 - i), { boite: c.boite, nb: c.n }); });
    var NI = [2600, 8000, 14000][q], impacts = instances(NI, V_IMPACT, F_IMPACT, { aI: alea(NI), aJ: new Float32Array(NI * 4) }, { uPart: { value: 0 }, uRayon: { value: 13 } }, 11), NE = [160, 420, 700][q], eA = new Float32Array(NE * 4), eB = new Float32Array(NE * 4), egout = instances(NE, V_EGOUT, F_GOUTTE, { aA: eA, aB: eB }, {}, 13);
    /* autour de l'oeil : chaque choc lance ses gouttelettes ; plus loin, le petit panache suffit */
    var NP = [300, 1100, 1900][q], GP = [6, 8, 10][q], uP = { value: 0 }, uR = { value: 6.5 };
    function repeter(a, n, k, aA) { var r = new Float32Array(n * k * 4), i, j; for (i = 0; i < n; i++) for (j = 0; j < k; j++) r.set(a.subarray(i * 4, i * 4 + 4), (i * k + j) * 4); return r; }
    function rangs(n, k) { var r = new Float32Array(n * k * 4); for (var i = 0; i < n * k; i++) r[i * 4] = i % k; return r; }
    var aP = alea(NP), eclats = instances(NP * GP, V_ECLAT, F_GOUTTE, { aI: repeter(aP, NP, GP), aJ: rangs(NP, GP) }, { uPart: uP, uRayon: uR }, 13), ronds3 = instances(NP, V_ROND, F_ROND, { aI: aP, aJ: rangs(NP, 1) }, { uPart: uP, uRayon: uR }, 7);
    var GE = [6, 9, 11][q], eA2 = new T.InstancedBufferAttribute(new Float32Array(NE * GE * 4), 4), eB2 = new T.InstancedBufferAttribute(new Float32Array(NE * GE * 4), 4), aA1 = egout.geometry.attributes.aA, aB1 = egout.geometry.attributes.aB, DEF = { EGOUT: 1 };
    var eclatsE = instances(NE * GE, V_ECLAT, F_GOUTTE, { aA: eA2, aB: eB2, aJ: rangs(NE, GE) }, { uPart: { value: 1 }, uRayon: { value: 13 }, defs: DEF }, 13), impactsE = instances(NE, V_IMPACT, F_IMPACT, { aA: aA1, aB: aB1, aJ: new Float32Array(NE * 4) }, { uPart: { value: 1 }, uRayon: { value: 16 }, defs: DEF }, 11), rondsE = instances(NE, V_ROND, F_ROND, { aA: aA1, aB: aB1, aJ: new Float32Array(NE * 4) }, { uPart: { value: 1 }, uRayon: { value: 13 }, defs: DEF }, 7);
    var fines = gouttes.concat([impacts, egout, eclats, ronds3, eclatsE, impactsE, rondsE]);
    var cyl = new T.CylinderGeometry(1, 1, 7, 72, 1, true), RAYONS = [17, 38, 85], rideaux = RAYONS.map(function (r, i) { var m = new T.Mesh(cyl, new T.ShaderMaterial(Object.assign({ uniforms: tous({ uRay: { value: r }, uVoile: { value: 0 }, uDef: { value: 0 }, uPenteX: { value: 0 }, uTraits: { value: 0 }, uArc: { value: 0 }, uPlafond: { value: 0 }, uGrain: { value: [1, 0.8, 0.6][i] } }), vertexShader: V_RIDEAU, fragmentShader: F_RIDEAU }, DISPO, { side: T.BackSide }))); m.frustumCulled = false; m.renderOrder = 8 - i; racine.add(m); return m; });

    /* la carte d'abri */
    var ABRI = { cible: null, cam: null, centre: [0, 0, 0], rayon: 16, n: 0, mm: 0 };
    function abri(renderer) {
      var dir = new T.Vector3(S.vent[0], -vitesse(2.2, S.altitude), S.vent[1]).normalize(), n = [512, 1024, 1536][q]; if (!ABRI.cible) { ABRI.cible = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), type: T.UnsignedByteType }); ABRI.cible.texture.minFilter = ABRI.cible.texture.magFilter = T.NearestFilter; ABRI.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100); }
      var r = ABRI.rayon, k = ABRI.cam, c = new T.Vector3().fromArray(ABRI.centre); k.left = k.bottom = -r; k.right = k.top = r; k.near = 0.1; k.far = 90; k.up.set(0, 0, Math.abs(dir.z) > 0.95 ? 0 : 1); if (Math.abs(dir.z) > 0.95) k.up.set(1, 0, 0); k.position.copy(c).addScaledVector(dir, -45); k.lookAt(c); k.updateMatrixWorld(true); k.updateProjectionMatrix();
      var vis = racine.visible, cib = renderer.getRenderTarget(), om = renderer.shadowMap.autoUpdate, fond = scene.background, env = scene.fog, caches = []; racine.visible = false; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.fog = null; scene.traverse(function (x) { if (x.visible && (x.userData.kwSansAbri || x.isSky || (x.material && !Array.isArray(x.material) && x.material.transparent && !x.material.alphaTest))) { caches.push(x); x.visible = false; } });
      renderer.setRenderTarget(ABRI.cible); renderer.clear(); renderer.render(scene, k); peindre(renderer, k, n); renderer.setRenderTarget(cib); caches.forEach(function (x) { x.visible = true; }); scene.background = fond; scene.fog = env; renderer.shadowMap.autoUpdate = om; racine.visible = vis;
      U.tAbri.value = ABRI.cible.depthTexture; U.uAbri.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); U.uAbriInv.value.copy(U.uAbri.value).invert(); U.uAbriOn.value = 1; U.uAbriBiais.value = 0.06 / 90; abriVent = S.vent.slice(); sale = false; ABRI.n++;
    }
    /* même vue, mais chaque objet est peint de sa matière */
    var PEINT = {}; function peintre(id, m) { var trou = m && m.alphaTest > 0 && m.map, k = id + (trou ? m.map.uuid : '') + (m && m.side); if (!PEINT[k]) PEINT[k] = new T.ShaderMaterial({ vertexShader: V_MAT, fragmentShader: F_MAT, side: m && m.side || T.FrontSide, uniforms: { uId: { value: id }, uSeuil: { value: trou ? m.alphaTest : 0 }, tCouleur: { value: trou ? m.map : null } } }); return PEINT[k]; }
    function peindre(renderer, k, n) {
      if (!ABRI.mat) { ABRI.mat = new T.WebGLRenderTarget(n, n, { type: T.UnsignedByteType, colorSpace: T.NoColorSpace }); ABRI.mat.texture.minFilter = ABRI.mat.texture.magFilter = T.NearestFilter; } var L = [], tm = renderer.toneMapping, cc = new T.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); scene.traverse(function (x) { if (!x.isMesh || !x.visible) return; var m = Array.isArray(x.material) ? x.material[0] : x.material; L.push([x, x.material, x.onBeforeRender]); x.material = peintre((MATIERES[matiereDe(x, m)] || MATIERES.bois).id, m); x.onBeforeRender = function () {}; });
      renderer.toneMapping = T.NoToneMapping; renderer.setClearColor(new T.Color().setRGB(75 / 255, 75 / 255, 75 / 255), 1); renderer.setRenderTarget(ABRI.mat); renderer.clear(); try { renderer.render(scene, k); } catch (e) { P.sansMatiere = String(e); } L.forEach(function (l) { l[0].material = l[1]; l[0].onBeforeRender = l[2]; }); renderer.toneMapping = tm; renderer.setClearColor(cc, ca); U.tMat.value = ABRI.mat.texture; U.uTexel.value = 1.5 / n;
    }
    /* l'image derrière la goutte, seulement quand on regarde des gouttes au ralenti */
    var IMG = { cible: null }, taille = new T.Vector2();
    function preparer(renderer, sc, cam) {
      sc = sc || scene; cam = cam || camera; renderer.getDrawingBufferSize(taille); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, (renderer.getRenderTarget() || { height: taille.y }).height); U.uRes.value.copy(taille); cam.updateMatrixWorld(); cam.getWorldPosition(U.uCam.value);
      if (sale || (abriVent && Math.hypot(S.vent[0] - abriVent[0], S.vent[1] - abriVent[1]) > 1.2 + Math.hypot(S.vent[0], S.vent[1]) * 0.12)) abri(renderer);
      if (P.ralenti < 0.08 && P.refraction !== false) { var w = Math.max(2, taille.x >> 1), h = Math.max(2, taille.y >> 1); if (!IMG.cible || IMG.cible.width !== w || IMG.cible.height !== h) { if (IMG.cible) IMG.cible.dispose(); IMG.cible = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType }); } var cib = renderer.getRenderTarget(), tm = renderer.toneMapping; fines.forEach(function (m) { m.userData.v = m.visible; m.visible = false; }); renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(IMG.cible); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(cib); renderer.toneMapping = tm; fines.forEach(function (m) { m.visible = m.userData.v; }); U.tImage.value = IMG.cible.texture; U.uImage.value = 1; } else U.uImage.value = 0;
    }
    function placer() {   /* répartit les gouttes d'égouttage entre les bords de toit et les houppiers, selon leur débit */
      var act = egs.map(function (e) { return Math.min(e.e.gouttes(4.6), 4000); }), tot = act.reduce(function (a, b) { return a + b; }, 0), i = 0; P.egoutte = tot; if (tot < 0.2) { for (i = 0; i < NE; i++) eA[i * 4 + 3] = 0; suite(); return; }
      egs.forEach(function (E, j) { var f = act[j], per = E.o.genre === 'bord' ? 1.6 : 2.2, veut = Math.min(Math.ceil(f * per), Math.max(1, Math.floor(NE * f / tot))), k; per = Math.max(per, veut / Math.max(f, 1e-6)); for (k = 0; k < veut && i < NE; k++, i++) { var u = (k * 0.618034 + j * 0.37) % 1, w = (k * 0.754878 + j * 0.21) % 1, s = E.o; if (s.genre === 'bord') { eA[i * 4] = s.a[0] + (s.b[0] - s.a[0]) * u; eA[i * 4 + 1] = s.a[1] + (s.b[1] - s.a[1]) * u; eA[i * 4 + 2] = s.a[2] + (s.b[2] - s.a[2]) * u; eB[i * 4 + 3] = 0.03; } else { var r = s.rayon * Math.sqrt(u), a = w * 6.2832; eA[i * 4] = s.centre[0] + Math.cos(a) * r; eA[i * 4 + 1] = s.bas + (s.epais || 0.6) * ((k * 0.5698) % 1); eA[i * 4 + 2] = s.centre[2] + Math.sin(a) * r; eB[i * 4 + 3] = 0.5; } eA[i * 4 + 3] = 1 + (MATIERES[s.matiere] || MATIERES.terre).id; eB[i * 4] = (k * 0.414214 + j * 0.13) % 1; eB[i * 4 + 1] = per; eB[i * 4 + 2] = s.sol == null ? U.uBas.value : s.sol; } });
      for (; i < NE; i++) eA[i * 4 + 3] = 0; suite();
    }
    function suite() { aA1.needsUpdate = aB1.needsUpdate = eA2.needsUpdate = eB2.needsUpdate = true; for (var i = 0; i < NE; i++) for (var j = 0; j < GE; j++) { eA2.array.set(eA.subarray(i * 4, i * 4 + 4), (i * GE + j) * 4); eB2.array.set(eB.subarray(i * 4, i * 4 + 4), (i * GE + j) * 4); } }
    var tPl = 1;
    function maj(dt) {
      dt = borne(+dt || 0, 0, 0.1); if (M) { var e = M.etat(), h = (o.versX || 0), a = (e.ventDir + 180 + h) * Math.PI / 180, v = ventSol(e.rafale / 3.6, 2.5); C.R = e.pluie; C.vent = [Math.sin(a) * v, -Math.cos(a) * v]; C.genre = P.genre || genreDe(e.temps, e.orage); S.brume = e.brume; S.arc = e.arc; S.plafond = lisse(0.72, 0.95, e.nuages) * (e.nuit ? 0.6 : 0.92); U.uEclair.value = e.eclair * e.eclair; }
      var k = 1 - Math.exp(-dt / 0.9), gk = 1 - Math.exp(-dt / 2.5), but = typeof C.genre === 'object' ? C.genre : GENRES[C.genre] || GENRES.continue; if (P.net) { k = gk = 1; P.net = false; } S.R += (C.R - S.R) * k; if (S.R < 0.01 && C.R === 0) S.R = 0; S.vent[0] += (C.vent[0] - S.vent[0]) * k; S.vent[1] += (C.vent[1] - S.vent[1]) * k; S.genre = melange(S.genre, but, gk);
      dist = distribution(S.R, S.genre, S.altitude); if (S.R > 0) cl = classes(dist, S.genre.l > 5 ? 0.15 : 0.35);
      var dr = dt * P.ralenti, i, L = COUCHES[0].boite * COUCHES[1].boite; t += dr; images++; U.uTemps.value = t % 4096; U.uPose.value = P.pose * P.ralenti; U.uGros.value = P.grossir; U.uTurb.value = 0.015 + 0.012 * Math.min(6, Math.hypot(S.vent[0], S.vent[1])); U.uVentS.value.set(S.vent[0] * 0.5, S.vent[1] * 0.5);
      for (i = 0; i < NC; i++) { var c = cl[i], vy = vitesse(c.D, S.altitude), d = U.uDep.value[i]; U.uD.value[i] = c.D; U.uCum.value[i] = c.cum; U.uVit.value[i].set(S.vent[0], -vy, S.vent[1]); d.x = (d.x + S.vent[0] * dr) % L; d.y = (d.y - vy * dr) % L; d.z = (d.z + S.vent[1] * dr) % L; }
      P.montrees = 0; P.reelles = 0; gouttes.forEach(function (m) { var vol = Math.pow(m.boite, 3), vrai = (S.R > 0 ? cl.total : 0) * vol, part = Math.min(1, vrai / m.nb); m.material.uniforms.uPart.value = part; m.geometry.instanceCount = m.nb; m.visible = part > 0.0005; P.reelles += vrai; P.montrees += Math.min(vrai, m.nb); });
      U.uGain.value = P.contraste * (S.genre.l > 5 ? 2.2 : 1); impacts.material.uniforms.uPart.value = P.impacts === false ? 0 : borne(dist.impacts / 2600, 0, 1) * (S.genre.l > 5 ? 0.15 : 1); impacts.visible = impacts.material.uniforms.uPart.value > 0.001; S.mouille = borne((S.mouille || 0) + (S.R > 0.3 ? S.R / 12 * dt : -dt / 90), 0, 1); U.uMouille.value = S.mouille; uP.value = P.impacts === false ? 0 : borne(dist.impacts / 1500, 0, 1) * (S.genre.l > 5 ? 0.1 : 1); eclats.visible = ronds3.visible = uP.value > 0.001;
      /* le sol se couvre goutte après goutte, puis un film brille ; après la pluie le film part en quelques minutes, la matière sèche en une heure environ (repères) */
      { var dm = dr * P.temps; S.couvre = S.couvre == null ? 0 : S.couvre; if (S.R > 0.05) S.couvre += (1 - S.couvre) * (1 - Math.exp(-S.R / 3600 * dm / 0.09)); else S.couvre = Math.max(0, S.couvre - dm / 3000); var fb = S.R > 0.05 ? lisse(0.35, 1, S.couvre) * lisse(0, 6, S.R + 2) : 0; S.film = (S.film || 0) + (fb - (S.film || 0)) * (1 - Math.exp(-dm / (fb > (S.film || 0) ? 6 : 240))); EAUX.set(S.couvre, S.film, 0, 0); SENS.set(S.vent[0], -vitesse(2.2, S.altitude), S.vent[1]).normalize(); }
      def = (def + 7.2 * dr) % 4000; var beta = dist.voile + S.brume * S.brume * 0.03, avant = 0; rideaux.forEach(function (m, j) { var x = m.material.uniforms, r = RAYONS[j]; x.uVoile.value = 1 - Math.exp(-beta * (r - avant) * (j === 2 ? 2.2 : 1)); avant = r; x.uDef.value = def; x.uPenteX.value = borne(Math.hypot(S.vent[0], S.vent[1]) / 7, 0, 4) * 0.5; x.uTraits.value = lisse(0.4, 40, S.R) * (S.genre.l > 5 ? 0.15 : 1); x.uArc.value = j === 2 ? S.arc : 0; x.uPlafond.value = j === 2 ? S.plafond || 0 : 0; m.visible = x.uVoile.value > 0.003 || x.uTraits.value > 0.01 || x.uArc.value > 0.01 || x.uPlafond.value > 0.01; });
      egs.forEach(function (E) { E.e.avancer(S.R, dt * P.ralenti, S.sechage); }); tPl += dt; if (tPl > 0.8) { tPl = 0; placer(); } egout.visible = P.egoutte > 0.2; eclatsE.visible = impactsE.visible = rondsE.visible = egout.visible && P.impacts !== false;
      return P;
    }
    var P = { version: VERSION, objet: racine, uniformes: U, ralenti: 1, grossir: 1, pose: 1 / 70, contraste: 20, genre: null, net: true, impacts: true, refraction: true, temps: 1, montrees: 0, reelles: 0, egoutte: 0,
      regler: function (r) { if (r.intensite != null) C.R = Math.max(0, +r.intensite); if (r.vent) C.vent = r.vent.slice(); if (r.genre) C.genre = r.genre; if (r.altitude != null) S.altitude = +r.altitude; if (r.arc != null) S.arc = +r.arc; if (r.brume != null) S.brume = +r.brume; if (r.plafond != null) S.plafond = +r.plafond; if (r.net) P.net = true; return P; },
      suivre: function (m) { M = m || null; return P; }, maj: maj, preparer: preparer,
      abri: function (r) { r = r || {}; if (r.centre) ABRI.centre = r.centre; if (r.rayon) ABRI.rayon = r.rayon; sale = true; return P; },
      /* une matière de la scène qui se mouille : boit 0 à 1 (elle fonce), lisse 0 à 1 (elle brille), coule 0 à 1 (l'eau y court en filets). Ce qui est à l'abri reste sec. */
      mouiller: function (m, r) { if (!m || !m.isMeshStandardMaterial || m.userData.kwMouille) return false; r = r || {}; m.userData.kwMouille = 1; var uW = { value: new T.Vector3(r.boit == null ? 0.8 : r.boit, r.lisse || 0, r.coule || 0) }; greffer(m, 'kwMouille3', { tAbri: U.tAbri, uAbri: U.uAbri, uAbriOn: U.uAbriOn, uAbriBiais: U.uAbriBiais, uTexel: U.uTexel, uTemps: U.uTemps, uBas: U.uBas, kwEau: { value: EAUX }, kwSens: { value: SENS }, kwPeau: uW }, mouillage()); return true; },
      detremper: function (x) { S.couvre = borne(+x, 0, 1); S.film = S.R > 0 ? S.couvre : 0; return P; },   /* 0 : tout est sec ; 1 : tout est mouillé */
      egouttoirs: function (L) { egs = L.map(function (x) { return { o: x, e: egouttoir(x) }; }); tPl = 1; return egs.map(function (x) { return x.e; }); },
      lumiere: function (l) { if (l.soleil) U.uSol.value.fromArray(l.soleil).normalize(); [['couleur', 'uCSol'], ['ciel', 'uCiel'], ['horizon', 'uHor'], ['sol', 'uTer']].forEach(function (x) { if (l[x[0]]) U[x[1]].value.setRGB(l[x[0]][0], l[x[0]][1], l[x[0]][2]); }); if (l.lampes) for (var i = 0; i < 4; i++) { var a = l.lampes[i]; if (a) { U.uLampe.value[i].set(a.p[0], a.p[1], a.p[2], a.f == null ? 1 : a.f); U.uCLampe.value[i].fromArray(a.c); } else U.uLampe.value[i].w = 0; } return P; },
      etat: function () { return { version: VERSION, intensite: S.R, vent: S.vent.slice(), angle: angle(dist.mediane || 2, Math.hypot(S.vent[0], S.vent[1]), S.altitude), mediane: dist.mediane, vitesse: vitesse(dist.mediane || 0, S.altitude), nombre: dist.nombre, impacts: dist.impacts, eau: dist.eau, visibilite: dist.visibilite, energie: dist.energie, montrees: Math.round(P.montrees), reelles: Math.round(P.reelles), egoutte: P.egoutte, abris: ABRI.n, couvre: S.couvre || 0, film: S.film || 0, qualite: q, images: images, temps: t }; },
      liberer: function () { racine.removeFromParent(); racine.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); [ABRI.cible, ABRI.mat, IMG.cible].forEach(function (c) { if (c) { if (c.depthTexture) c.depthTexture.dispose(); c.dispose(); } }); } };
    maj(0); return P;
  }

  /* ================================================================ 7. le choc vu de tout près : une seule goutte, à sa vraie taille, sur une vraie matière */
  /* B = KwFX_PLUIE.banc({ THREE, parent }) ; B.poser(objet, 'tole', { pivot }) ; B.lancer(4) ; à chaque image B.maj(dt). Le temps ralentit fort au moment du choc puis repart : B.etat().lenteur le dit, à afficher. */
  function banc(o) {
    var T = o.THREE, racine = new T.Group(), socle = new T.Group(), VISIBLE = o.visible !== false; racine.name = 'kwfx-choc'; racine.userData.kwSansAbri = true; racine.add(socle); o.parent.add(racine);
    var eauM = function (x) { return new T.MeshPhysicalMaterial(Object.assign({ color: '#ffffff', roughness: 0.03, metalness: 0, transmission: 1, ior: 1.333, thickness: 0.004, specularIntensity: 1, envMapIntensity: 2.8, side: T.DoubleSide, attenuationColor: new T.Color('#bfe0e6'), attenuationDistance: 0.05 }, x || {})); };
    var NR = 46, NA = 84, nappe = polaire(NR, NA, eauM()), nEau = 92, mer = polaire(nEau, 72, eauM({ thickness: 0.05, attenuationColor: new T.Color('#5f9aa2'), attenuationDistance: 0.11, roughness: 0.02, side: T.FrontSide })), goutte = new T.Mesh(new T.SphereGeometry(1, 40, 28), eauM()), perles = inst(new T.SphereGeometry(1, 16, 12), eauM(), 64), grains = inst(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#5c2c1c', roughness: 0.95 }), 64), RM = []; nappe.material.side = T.FrontSide; var dos = new T.Mesh(nappe.geometry, eauM({ side: T.BackSide })); dos.frustumCulled = false; nappe.add(dos); goutte.material.side = perles.material.side = T.FrontSide;   /* deux faces séparées : une matière à deux faces se verrait une seconde fois à travers l'eau */
    racine.add(perles, grains, goutte); socle.add(nappe); racine.add(mer);
    [nappe, mer, goutte, perles].forEach(function (m) { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; }); goutte.castShadow = grains.castShadow = true; grains.frustumCulled = false;
    function inst(g, m, n) { var x = new T.InstancedMesh(g, m, n); x.instanceMatrix.setUsage(T.DynamicDrawUsage); return x; }
    function polaire(nr, na, m) { var g = new T.BufferGeometry(), I = [], i, j; g.setAttribute('position', new T.BufferAttribute(new Float32Array((nr + 1) * na * 3), 3)); for (i = 0; i < nr; i++) for (j = 0; j < na; j++) { var a = i * na + j, b = i * na + (j + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } g.setIndex(I); var x = new T.Mesh(g, m); x.userData.n = [nr, na]; return x; }
    var RE = o.rayonEau || 0.148; for (var i = 0; i <= nEau; i++) RM.push(RE * Math.pow(i / nEau, 1.45)); var COS = [], SIN = []; for (i = 0; i < 84; i++) { COS.push(Math.cos(i / 84 * 2 * Math.PI)); SIN.push(Math.sin(i / 84 * 2 * Math.PI)); } var COM = [], SIM = []; for (i = 0; i < 72; i++) { COM.push(Math.cos(i / 72 * 2 * Math.PI)); SIM.push(Math.sin(i / 72 * 2 * Math.PI)); }
    var S = { mat: 'tole', D: 4, t: 9, c: null, G: [], onde: null, buf: new Float32Array(nEau + 1), H: null, obj: null, pivot: [0, 0, 0], zone: null, perle: [], tour: 0, fin: 1.4, lent: 200, chute: 0.05 }, CH = 0.05, NG = 48, pas = 2 * CH / (NG - 1);
    /* le relief de l'objet autour du point touché : la galette d'eau l'épouse, les perles y roulent */
    function relever(obj) {
      var H = new Float32Array(NG * NG).fill(-1), v = new T.Vector3(), inv, Z = []; socle.updateMatrixWorld(true); inv = socle.matrixWorld.clone().invert(); obj.traverse(function (m) { if (!m.isMesh) return; var p = m.geometry.attributes.position, mm = inv.clone().multiply(m.matrixWorld), L = []; for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mm); if (Math.abs(v.x) > CH || Math.abs(v.z) > CH || Math.abs(v.y) > 0.03) continue; L.push([i, v.x, v.y, v.z]); var a = Math.round((v.x + CH) / pas), b = Math.round((v.z + CH) / pas), k = b * NG + a; if (v.y > H[k]) H[k] = v.y; } if (L.length) Z.push({ m: m, L: L }); });
      for (var n = 0; n < 30; n++) { var trous = 0, H2 = H.slice(); for (var b = 0; b < NG; b++) for (var a = 0; a < NG; a++) if (H[b * NG + a] === -1) { var s = 0, q = 0; for (var y = -1; y < 2; y++) for (var x = -1; x < 2; x++) { var c = a + x, d = b + y; if (c >= 0 && d >= 0 && c < NG && d < NG && H[d * NG + c] !== -1) { s += H[d * NG + c]; q++; } } if (q) H2[b * NG + a] = s / q; else trous++; } H = H2; if (!trous) break; }
      S.H = H; S.zone = Z; Z.forEach(function (z) { var g = z.m.geometry; if (!g.attributes.color) { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); z.m.material.vertexColors = true; z.m.material.needsUpdate = true; } var c = g.attributes.color, p = g.attributes.position, e = z.m.matrixWorld.getMaxScaleOnAxis(); z.k = 1 / e; z.L.forEach(function (l) { l.push(c.getX(l[0]), c.getY(l[0]), c.getZ(l[0]), p.getX(l[0]), p.getY(l[0]), p.getZ(l[0])); }); z.nm = new T.Matrix3().setFromMatrix4(new T.Matrix4().copy(z.m.matrixWorld).invert().multiply(socle.matrixWorld)); });
    }
    function h(x, z) { if (!S.H) return 0; var a = borne((x + CH) / pas, 0, NG - 1.001), b = borne((z + CH) / pas, 0, NG - 1.001), i = a | 0, j = b | 0, u = a - i, w = b - j, H = S.H, k = j * NG + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - w) + (H[k + NG] * (1 - u) + H[k + NG + 1] * u) * w; }
    /* la matière se mouille et, pour la terre, se creuse : seulement les points autour du choc */
    function marquer(t) {
      if (!S.zone || S.mat === 'eau') return; var c = S.c, m = MATIERES[S.mat], u = t < 0 ? 0 : lisse(0, c.tEtale * 2, t), r = c.etale / 2 * (S.mat === 'terre' ? 0.8 : 1), bu = m.boit * u * (0.45 + 0.55 * lisse(0, 0.5, t)), suite = 1 + 0.5 * m.boit * lisse(0.02, 0.9, t); if (Math.abs(bu - (S.bu == null ? -1 : S.bu)) < 0.004) return; S.bu = bu;
      S.zone.forEach(function (z) { var g = z.m.geometry, col = g.attributes.color, p = g.attributes.position, creuse = c.cratere && u; z.L.forEach(function (l) { var fil = S.mat === 'bois' ? Math.hypot(l[1] * 0.62, l[3] * 1.25) : Math.hypot(l[1], l[3]), br = 1 + 0.14 * Math.sin(l[1] * 1900 + l[3] * 700) * Math.sin(l[3] * 1700 - l[1] * 400) + 0.1 * Math.sin(Math.atan2(l[3], l[1]) * 7), k = 1 - 0.62 * bu * (1 - lisse(0.82, 1.08, fil / (r * suite * br))); col.setXYZ(l[0], l[4] * k, l[5] * k, l[6] * k); if (c.cratere) { var d = Math.hypot(l[1], l[3]) / (c.cratere / 2), y = (d < 1 ? -(1 - d * d) : 0) * c.creux + 0.32 * c.creux * Math.exp(-Math.pow((d - 1.15) / 0.22, 2)); y *= u; V1.set(0, y, 0).applyMatrix3(z.nm); p.setXYZ(l[0], l[7] + V1.x, l[8] + V1.y, l[9] + V1.z); } }); col.needsUpdate = true; if (c.cratere) p.needsUpdate = true; });
    }
    var V1 = new T.Vector3(), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), ECH = new T.Vector3();
    function poser(obj, matiere, r) { if (S.zone && S.c) { S.bu = null; marquer(-1); } r = r || {}; if (S.obj) S.obj.removeFromParent(); S.obj = obj; S.mat = matiere; S.pivot = r.pivot || [0, 0, -0.12]; socle.position.set(0, 0, 0); socle.rotation.set(0, 0, 0); if (obj) { socle.add(obj); relever(obj); } mer.visible = matiere === 'eau'; if (r.grains) grains.material.color.set(r.grains); lancer(S.D); return B; }
    function lancer(D) { S.D = D || S.D; S.bu = null; if (S.c) marquer(-1); S.tour++; S.c = choc(S.D, vitesse(S.D, o.altitude), S.mat); S.G = gouttelettes(S.c, S.tour); S.t = -S.chute / S.c.v; S.perle = []; S.sauter = false; if (S.c.trou) S.onde = ronds(S.c.trou * 0.55, RM); return B; }
    /* lenteur : le choc dure quelques millièmes de seconde, la suite quelques dixièmes */
    function lenteur(t) { var c = S.c, a = c.trou ? c.tTrou * 2.6 : Math.max(c.tEtale * 5, 0.008); return t < 0 ? 170 : t < a ? 420 * Math.sqrt(0.0035 / Math.max(0.0012, c.trou ? c.tTrou / 5 : c.tEtale)) : 420 * Math.pow(a / t, 1.35) + 3; }
    function dessinerNappe(t) {
      var c = S.c, m = MATIERES[S.mat], p = nappe.geometry.attributes.position, d = c.D / 1000, V = Math.PI / 6 * d * d * d, te = c.tEtale, Rm = c.etale / 2, R, Hc = 0, pen = 0.55, eau = !!c.trou, bord, i, j; if (t <= 0 || (eau && c.couronne <= 0)) { nappe.visible = false; return; }
      if (!eau) { var u = t / te; R = Rm * (1 - Math.exp(-2.6 * Math.pow(u, 0.62))); Hc = c.couronne * Math.sin(Math.PI * borne(t / (te * 5), 0, 1)); if (m.perle) { var b = lisse(te * 1.4, te * 1.4 + c.tCapillaire, t); R = R * (1 - b) + d * 0.55 * b; if (b >= 0.999) { nappe.visible = false; if (!S.sauter) sauter(); return; } } else R *= 1 - 0.10 * lisse(te * 3, te * 14, t); }
      else { var x = t / c.tTrou; R = c.trou * Math.sin(Math.PI / 2 * Math.pow(borne(x, 0.001, 1), 0.55)); Hc = c.couronne * Math.sin(Math.PI * Math.pow(borne(x / 1.5, 0, 1), 0.75)); pen = c.regime === 'dome' ? 0.35 - 0.95 * lisse(0.12, 0.85, x) : 0.45; if (x > 1.5) { nappe.visible = false; return; } }
      nappe.visible = true; var reste = 1 - c.part - (m.boit || 0) * lisse(te * 3, 0.9, t), ep = eau ? 0.0002 : V * Math.max(0, reste) / (Math.PI * R * R); if (!eau && reste < 0.12) { nappe.visible = false; return; } bord = eau ? 0.0005 : borne(ep * 2.2, 0.00008, d * 0.45) * (1 - 0.35 * lisse(te * 4, te * 12, t)); var bosse = m.perle ? lisse(te * 1.4, te * 1.4 + c.tCapillaire, t) : 0, nf = c.doigts, da = lisse(0.1, 1, t / (eau ? c.tTrou : te)), gr = S.tour * 1.7;
      for (i = 0; i <= NR; i++) { var s = i / NR; for (j = 0; j < NA; j++) { var a = j / NA * 2 * Math.PI, fi = Math.pow(0.5 + 0.5 * Math.cos(a * nf + 0.9 * Math.sin(a * 3 + gr) + gr), 2), ir = 1 + (eau ? 0.02 : 0.07 * (1 - m.lisse) + 0.02) * (Math.sin(a * 5 + gr) + 0.6 * Math.sin(a * 11 + gr * 2)) * da, r, y; if (s <= 0.6 && !eau) { var q = s / 0.6; r = R * ir * q; y = ep * 0.6 + bord * Math.exp(-Math.pow((q - 0.93) / 0.075, 2)) + bosse * d * 0.55 * Math.sqrt(Math.max(0, 1 - q * q)); if (q > 0.965) y *= 1 - (q - 0.965) / 0.035 * (Hc > d * 0.1 ? 0 : 1); } else { var w = eau ? s : (s - 0.6) / 0.4, H = Hc * (0.8 + 0.42 * fi * da); r = R * ir + pen * H * (eau && c.regime === 'dome' ? w * w * 1.35 : w * (1.1 - 0.35 * w)) + bord * 0.6 * Math.exp(-Math.pow((w - 0.95) / 0.06, 2)) * fi; y = (eau ? 0 : (Hc > d * 0.1 ? bord * 0.6 : 0)) + H * w; if (eau && c.regime === 'dome') r = Math.max(0.0004, r); } var X = COS[j] * r, Z = SIN[j] * r, k = i * NA + j; p.setXYZ(k, X, (eau ? 0 : h(X, Z)) + y + 0.00012, Z); } }
      p.needsUpdate = true; nappe.geometry.computeVertexNormals();
    }
    function dessinerEau(t) {
      var c = S.c, p = mer.geometry.attributes.position, i, j; if (!mer.visible || !c.trou) return; var x = Math.max(0, t) / c.tTrou, R = c.trou, t2 = Math.max(0, t - c.tTrou * 0.75), on = S.onde(t2, S.buf), amp = R * 0.62 * lisse(0.5, 1.1, x), trou = x < 1 ? Math.pow(x, 0.5) * (2 - Math.pow(x, 0.5)) : Math.max(0, 1 - Math.pow((x - 1) / 0.75, 2)), col = 0, tj = t - c.tTrou * 1.55, vj = Math.sqrt(2 * G * c.colonne), lj = Math.max(0.0009, c.D / 1000 * (c.regime === 'petit jet' ? 0.22 : 0.55)); if (tj > 0 && c.colonne) col = Math.max(0, vj * tj - G / 2 * tj * tj); if (S.D === 0) return;
      var Rt = R * Math.sin(Math.PI / 2 * Math.pow(borne(x, 0.001, 1), 0.55)) * (x > 1 ? 1 - 0.35 * lisse(1, 1.75, x) : 1); for (i = 0; i <= nEau; i++) { var r = RM[i], q = r / Math.max(1e-5, Rt), y = 0; if (trou > 0.001) y = (q < 1 ? -trou * Rt * Math.sqrt(1 - q * q) * (1 - 0.0 * q) : 0) + 0.10 * trou * Rt * Math.exp(-Math.pow((q - 1.08) / 0.16, 2)); y = y * (1 - lisse(0.9, 1.75, x)) + on[i] * amp * lisse(0.8, 1.75, x) * 1.0; if (r > RE * 0.9) y *= (RE - r) / (RE * 0.1); if (col > 0) { var l = lj * (1 + 1.1 * Math.exp(-col / (R * 0.5))), g = r / l; y += col * (Math.exp(-g * g * 1.4) * 0.35 + 0.65 * (g < 1 ? Math.pow(1 - g * g, 0.35) : 0)); } for (j = 0; j < 72; j++) p.setXYZ(i * 72 + j, COM[j] * r, y, SIM[j] * r); }
      p.needsUpdate = true; mer.geometry.computeVertexNormals(); S.col = col; S.tj = tj;
    }
    /* la feuille renvoie la goutte : elle se partage en perles qui sautent puis roulent selon la pente */
    function sauter() { S.sauter = true; var c = S.c, n = c.D > 3 ? 5 : c.D > 1.6 ? 3 : 1, V = (1 - c.part) * Math.pow(c.D / 1000, 3), P = [0.5, 0.2, 0.14, 0.1, 0.06].slice(0, n), s = P.reduce(function (a, b) { return a + b; }, 0); S.perle = P.map(function (f, i) { var a = i * 2.4 + S.tour, v = i ? 0.10 + 0.05 * i : 0.02; return { r: Math.cbrt(V * f / s) / 2, p: [Math.cos(a) * 0.0008 * i, 0.001, Math.sin(a) * 0.0008 * i], v: [Math.cos(a) * v, 0.26 - 0.03 * i, Math.sin(a) * v] }; }); }
    function rouler(dt) { var n = Math.min(40, Math.ceil(dt / 0.0012)), e = dt / Math.max(1, n); while (n--) S.perle.forEach(function (q) { var x = q.p[0], z = q.p[2], sol = Math.abs(x) < CH && Math.abs(z) < CH ? h(x, z) + q.r * 0.92 : -9; q.v[1] -= G * e; q.p[0] += q.v[0] * e; q.p[1] += q.v[1] * e; q.p[2] += q.v[2] * e; if (q.p[1] < sol) { q.p[1] = sol; q.v[1] = Math.abs(q.v[1]) > 0.06 ? -q.v[1] * 0.45 : 0; var gx = (h(x + 0.002, z) - h(x - 0.002, z)) / 0.004, gz = (h(x, z + 0.002) - h(x, z - 0.002)) / 0.004; q.v[0] = (q.v[0] - G * gx * 0.7 * e) * (1 - 0.5 * e); q.v[2] = (q.v[2] - G * gz * 0.7 * e) * (1 - 0.5 * e); } }); }
    function maj(dt) {
      if (!S.c) return B; S.lent = lenteur(S.t); return avancer(borne(+dt || 0, 0, 0.1) / S.lent); }
    function avancer(e) {
      var c = S.c, t, i, n = 0; S.t += e; t = S.t; if (S.t > S.fin) { if (B.boucle) lancer(S.D); else S.t = S.fin; }
      var d = c.D / 1000, f = forme(c.D), a = Math.pow(f, -1 / 3) * d / 2, b = a * f, bas = -t * c.v; goutte.visible = bas > -b * 2; if (goutte.visible) { var cu = Math.max(0, -bas), k = Math.max(0.02, 1 - cu / (2 * b)); goutte.scale.set(a, b * k, a); goutte.position.set(0, Math.max(0, bas) + b * k + h(0, 0) * 0, 0); }
      if (c.plie) { var w = 2 * Math.PI * c.frequence, y = t > 0 ? c.plie * Math.exp(-c.amorti * w * t) * Math.sin(w * t) : 0, L = Math.hypot(S.pivot[0], S.pivot[2]) || 0.1, an = -y / L; S.y = -y; ECH.set(S.pivot[2], 0, -S.pivot[0]).normalize(); socle.quaternion.setFromAxisAngle(ECH, an * -1); V1.set(-S.pivot[0], -S.pivot[1], -S.pivot[2]).applyQuaternion(socle.quaternion); socle.position.set(S.pivot[0] + V1.x, S.pivot[1] + V1.y, S.pivot[2] + V1.z); } else { socle.position.set(0, 0, 0); socle.quaternion.identity(); S.y = 0; }
      marquer(t); dessinerNappe(t); dessinerEau(t); if (S.perle.length) rouler(e);
      S.G.forEach(function (g) { var u = t - g.t0; if (u <= 0 || n >= 58) return; var p = place(g, u), r = g.d / 2000, dedans = Math.abs(p[0]) < CH && Math.abs(p[2]) < CH; if (p[1] < (dedans && !c.trou ? h(p[0], p[2]) : 0) || p[1] < -0.02) return; perles.setMatrixAt(n++, M4.compose(V1.fromArray(p), Q4.identity(), ECH.setScalar(r * lisse(0, 0.001, u)))); });
      S.perle.forEach(function (q) { if (n < 63 && q.p[1] > -0.2) perles.setMatrixAt(n++, M4.compose(V1.set(q.p[0], q.p[1] + (S.y || 0), q.p[2]), Q4.identity(), ECH.set(q.r * 1.05, q.r * 0.93, q.r * 1.05))); });
      if (S.col > 0 && c.regime !== 'dome' && S.tj > 0.012) { var vj = Math.sqrt(2 * G * c.colonne) * 1.12, yy = vj * S.tj - G / 2 * S.tj * S.tj; if (yy > 0) perles.setMatrixAt(n++, M4.compose(V1.set(0, yy + d * 0.3, 0), Q4.identity(), ECH.setScalar(d * 0.32))); }
      perles.count = n; perles.visible = n > 0; perles.instanceMatrix.needsUpdate = true; n = 0;
      if (c.grains && t > 0) for (i = 0; i < c.grains && n < 64; i++) { var z = i * 0.618034 % 1, a2 = i * 2.39996 + S.tour, vs = c.v * 0.33 * (0.12 + 0.5 * z), el = 0.7 + 0.5 * (i * 0.7548 % 1), g = { az: a2, r0: c.cratere * 0.42, h0: 0.0004, tau: 0.35, v: [Math.cos(a2) * Math.cos(el) * vs, Math.sin(el) * vs, Math.sin(a2) * Math.cos(el) * vs] }, p2 = place(g, t); if (p2[1] < h(p2[0], p2[2]) - 0.0004) continue; Q4.set(z, 0.3, i % 3 - 1, 1).normalize(); grains.setMatrixAt(n++, M4.compose(V1.fromArray(p2), Q4, ECH.setScalar(0.00022 + 0.0005 * (i * 0.5698 % 1)))); }
      grains.count = n; grains.visible = n > 0; grains.instanceMatrix.needsUpdate = true; return B;
    }
    var B = { objet: racine, socle: socle, poser: poser, lancer: lancer, maj: maj, boucle: true, aller: function (t) { var b = B.boucle; B.boucle = false; if (S.t > t) lancer(S.D); while (S.t < t - 1e-7) avancer(Math.min(0.0016, t - S.t)); S.lent = lenteur(S.t); B.boucle = b; return B; },
      etat: function () { return { matiere: S.mat, taille: S.D, temps: S.t, lenteur: S.lent, choc: S.c, plie: S.y || 0, hauteurColonne: S.col || 0 }; }, liberer: function () { racine.removeFromParent(); [nappe, dos, mer, goutte, perles, grains].forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); } };
    return B;
  }

  /* ================================================================ 8. l'eau qui glisse et la matière qui se mouille (calcul pur) */
  /* avance, recule : angles que fait le bord de l'eau quand la goutte avance ou recule. Feuille de songe : mesurés (Kumar et Bhardwaj, 2020, CC BY 4.0). Les autres sont des repères.
     boit : vitesse à laquelle la matière sèche avale l'eau (m/s) ; garde : eau qu'elle peut tenir (mm) ; traine : épaisseur du film laissé derrière (m, à 5 cm/s) ; perles : part de ce film qui se remet en gouttes. */
  var VISCO = 0.9e-6 * EAU, LC = Math.sqrt(TENSION / (EAU * G)), KRET = 24 / Math.pow(Math.PI, 3), PEAUX = {
    tole: { nom: 'Tôle peinte', avance: 84, recule: 56, boit: 0, garde: 0, traine: 5e-6, perles: 0.5, dit: 'La goutte s\'accroche à la peinture, grossit, puis file dans le creux de l\'onde. Les creux deviennent des petites ravines.' },
    vitre: { nom: 'Vitre', avance: 50, recule: 18, boit: 0, garde: 0, traine: 1.5e-5, perles: 0.75, dit: 'Le verre aime l\'eau : la goutte s\'étale, tient bon, puis descend en zigzag en laissant un chapelet de perles. Chaque goutte montre le jardin à l\'envers.' },
    feuille: { nom: 'Feuille de songe', avance: 153, recule: 144, boit: 0, garde: 0, traine: 0, perles: 0, dit: 'Presque aucune prise : la goutte reste ronde et roule dès que la feuille penche un peu, sans mouiller.' },
    bois: { nom: 'Bois', avance: 72, recule: 14, boit: 1.6e-5, garde: 0.5, traine: 2e-5, perles: 0.1, fil: 2.1, dit: 'Le bois boit le long de ses fibres : la tache s\'allonge et fonce. Une fois plein, il laisse couler.' },
    pierre: { nom: 'Basalte', avance: 62, recule: 8, boit: 5e-5, garde: 0.22, traine: 2.2e-5, perles: 0.1, dit: 'L\'eau entre dans les petits trous de la pierre. Le gris devient presque noir, puis un film brille.' },
    terre: { nom: 'Terre rouge', avance: 30, recule: 0, boit: 2.5e-3, garde: 1.4, traine: 0, perles: 0, dit: 'La terre avale tout de suite les premières gouttes. Quand ses trous sont pleins, l\'eau commence à courir dessus.' }
  };
  function rad(d) { return d * Math.PI / 180; }
  /* une goutte posée : une calotte de sphère, que son poids aplatit quand elle est grosse. V en m³. */
  function posee(V, peau) {
    var th = rad((peau.avance + peau.recule) / 2), c = Math.cos(th), hc = Math.cbrt(3 * V * Math.pow(1 - c, 2) / (Math.PI * (2 + c))), hm = 2 * LC * Math.sin(th / 2), h = hc / Math.sqrt(1 + Math.pow(hc / hm, 2)), a = Math.sqrt(Math.max(1e-10, (6 * V / (Math.PI * h) - h * h) / 3)), gros = th > Math.PI / 2;
    return { h: h, a: a, r: gros ? a / Math.max(0.2, Math.sin(th)) : a, angle: th };   /* a : rayon du contact ; r : rayon vu d'en haut */
  }
  /* ce qui retient la goutte (N) : la différence entre l'angle d'avant et l'angle d'arrière, sur sa largeur (Furmidge, 1962 ; facteur 24/pi³ d'ElSherbini et Jacobi, 2006) */
  function retenue(V, peau) { return KRET * TENSION * 2 * posee(V, peau).a * (Math.cos(rad(peau.recule)) - Math.cos(rad(peau.avance))); }
  function volume(D) { return Math.PI / 6 * Math.pow(D / 1000, 3); }
  function taille(V) { return Math.cbrt(6 * V / Math.PI) * 1000; }
  /* pente où elle part (degrés) ; 91 : même debout, elle reste accrochée */
  function penteDepart(D, peau) { var V = volume(D), s = retenue(V, peau) / (EAU * V * G); return s >= 1 ? 91 : Math.asin(s) * 180 / Math.PI; }
  function tailleDepart(pente, peau) { var a = 0.1, b = 40, i; for (i = 0; i < 50; i++) { var m = (a + b) / 2; if (penteDepart(m, peau) > pente) a = m; else b = m; } return b; }
  /* le frottement dans l'eau, presque tout près du bord : 6 mu w ln / angle. Une goutte qui roule sur une peau de songe ne frotte presque pas. */
  function freine(V, peau) { var p = posee(V, peau); return 6 * VISCO * 2 * p.a * 9 / Math.max(0.12, Math.tan(Math.min(p.angle, 1.4))) * (peau.avance > 120 ? 0.35 : 1); }
  function glisse(D, peau, pente) { var V = volume(D), F = EAU * V * G * Math.sin(rad(pente)) - retenue(V, peau); return F <= 0 ? 0 : F / freine(V, peau); }
  /* l'eau en nappe mince sur un toit : R mm/h reçus sur L mètres (Nusselt) */
  function nappeMince(R, L, pente) { var q = R / 3.6e6 * L, nu = VISCO / EAU, h = Math.cbrt(3 * nu * q / (G * Math.max(0.02, Math.sin(rad(pente))))); return { debit: q, epaisseur: h, vitesse: h > 0 ? q / h : 0 }; }
  /* pourquoi une matière mouillée fonce : la lumière renvoyée par la matière reste en partie prisonnière sous le film d'eau et a plus de chances d'être absorbée (Ångström ; Lekner et Dorf, 1988). a : part renvoyée à sec, 0 à 1. */
  var PIEGE = 1 - (1 - 0.066) / (1.333 * 1.333), RFILM = 0.02;
  function mouillee(a) { a = borne(a, 0, 1); return borne(1 - (1 - RFILM) * (1 - a) / (1 - PIEGE * a) - RFILM, 0, a); }
  /* les premières gouttes font des taches : part du sol touchée après h mm d'eau (chaque goutte de D mm mouille un rond de k fois sa taille) */
  function couverte(h, D, k) { D = D || 2; k = k || 5; return 1 - Math.exp(-h * 1.5 * k * k / D); }

  /* toute une surface inclinée. La pente descend vers +z ; relief(x, z) en mètres ; dedans(x, z) : y a-t-il de la matière ? L'eau se conserve : recu = posé + tombé + bu + rejailli + séché. */
  function surface(o) {
    var L = o.largeur || 0.3, H = o.hauteur || 0.2, peau = o.peau || PEAUX.tole, MAX = o.max || 700, rel = o.relief || function () { return 0; }, ded = o.dedans || function (x, z) { return Math.abs(x) <= L / 2 && Math.abs(z) <= H / 2; }, NX = Math.max(8, Math.round(L / 0.004)), NZ = Math.max(8, Math.round(H / 0.004)), N = NX * NZ, aire = L * H / N, k = 0, reste = 0, CL = null, clR = -1;
    var W = { gouttes: [], taches: [], tombees: [], pente: o.pente == null ? 20 : o.pente, eau: new Float32Array(N), film: new Float32Array(N), t: 0, recu: 0, tombe: 0, bu: 0, rejailli: 0, seche: 0, max: MAX, peau: peau, NX: NX, NZ: NZ };
    function al() { k++; var x = Math.sin(k * 78.233 + (o.graine || 1) * 12.9898) * 43758.5453; return x - Math.floor(x); }
    function cas(x, z) { return borne(Math.floor((z / H + 0.5) * NZ), 0, NZ - 1) * NX + borne(Math.floor((x / L + 0.5) * NX), 0, NX - 1); }
    function forme1(g) { var p = posee(g.V, peau); g.a = p.a; g.r = p.r; g.h = p.h; }
    W.poser = function (x, z, V, rebond) { if (!ded(x, z)) return null; W.recu += V; if (rebond) { W.rejailli += V * rebond; V *= 1 - rebond; } if (W.gouttes.length >= MAX) { var q, j = (al() * MAX) | 0, k2 = 0; do q = W.gouttes[(j + k2) % W.gouttes.length]; while (q.mort && ++k2 < W.gouttes.length); if (q.mort) { W.recu -= V / (1 - (rebond || 0)); if (rebond) W.rejailli -= V / (1 - rebond) * rebond; return null; } q.V += V; forme1(q); return q; } var g = { x: x, z: z, V: V, vx: 0, vz: 0, bouge: false, ne: W.t, semee: 0, grain: al(), chemin: 0 }; forme1(g); W.gouttes.push(g); W.film[cas(x, z)] = 1; return g; };
    /* il pleut R mm/h, mesurés à plat : une surface debout n'en reçoit presque pas, sauf si le vent la pousse (face : part reçue, sinon le cosinus de la pente) */
    W.pleuvoir = function (R, dt, genre, face) { if (!(R > 0)) return; if (clR !== R) { CL = classes(distribution(R, genre || 'orage'), 0.5); clR = R; } var f = face == null ? Math.max(0.08, Math.cos(rad(W.pente))) : face; reste += R / 3.6e6 * L * H * f * dt; var garde = 400; while (reste > 0 && garde--) { var u = al(), i = 0; while (i < NC - 1 && u > CL[i].cum) i++; var D = Math.max(0.4, CL[i].D), V = volume(D), c = choc(D, vitesse(D), o.choc || 'tole'); reste -= V; W.poser((al() - 0.5) * L, (al() - 0.5) * H, V, c.part); } };
    function boire(g, dt) {
      if (!peau.boit) return; var i = cas(g.x, g.z), m = Math.max(1, Math.round(g.a / 0.004)), n = 0, plein = 0, x, z, ix = i % NX, iz = (i / NX) | 0; for (z = -m; z <= m; z++) for (x = -m; x <= m; x++) { if (ix + x < 0 || ix + x >= NX || iz + z < 0 || iz + z >= NZ) continue; n++; plein += Math.min(1, W.eau[(iz + z) * NX + ix + x] / peau.garde); } plein /= n;
      var v = Math.min(g.V, peau.boit * (1 - plein) * Math.PI * g.a * g.a * dt); if (v <= 0) return; g.V -= v; g.bu = (g.bu || 0) + v; W.bu += v; var e = v / aire * 1000 / n; for (z = -m; z <= m; z++) for (x = -m; x <= m; x++) { if (ix + x < 0 || ix + x >= NX || iz + z < 0 || iz + z >= NZ) continue; W.eau[(iz + z) * NX + ix + x] += e; }
      var r = Math.sqrt(g.bu / (Math.PI * peau.garde / 1000)) + g.a; if (!g.tache || r > g.tache * 1.06) { g.tache = r; W.taches.push([g.x, g.z, r, 1]); }
    }
    W.avancer = function (dt) {
      var n = Math.max(1, Math.ceil(dt / 0.0085)), e = dt / n, s = Math.sin(rad(W.pente)), c = Math.cos(rad(W.pente)); while (n--) pas(e, s, c); return W;
    };
    function pas(e, s, c) {
      W.t += e; var G2 = W.gouttes, i, g, q = 0.0025, dec = Math.exp(-e / 3.5); if ((W.n = (W.n || 0) + 1) % 8 === 0) for (i = 0; i < N; i++) W.film[i] *= Math.pow(dec, 8);
      for (i = 0; i < G2.length; i++) {
        g = G2[i]; if (g.mort) continue; boire(g, e); if (g.V < 4e-12) { g.mort = 1; W.bu += g.V + g.semee; continue; } if (g.bu) forme1(g);
        var m = EAU * g.V, gx = (rel(g.x + q, g.z) - rel(g.x - q, g.z)) / (2 * q), gz = (rel(g.x, g.z + q) - rel(g.x, g.z - q)) / (2 * q), Fx = -m * G * c * gx, Fz = m * G * (s - c * gz), F = Math.hypot(Fx, Fz), ici = W.film[cas(g.x, g.z)], K = KRET * TENSION * 2 * g.a * (Math.cos(rad(peau.recule)) - Math.cos(rad(peau.avance))), v = Math.hypot(g.vx, g.vz);
        /* là où l'eau est déjà passée, elle passe plus facilement ; la surface n'est jamais parfaitement régulière, d'où les zigzags */
        K *= (1 - 0.45 * ici) * (0.8 + 0.4 * Math.sin(g.x * 1700 + g.z * 900 + g.grain * 6.3) * Math.sin(g.z * 1300 - g.x * 500)); if (v < 1e-4 && F <= K) { g.vx = g.vz = 0; g.bouge = false; g.arret = (g.arret || 0) + e; continue; }
        if (!g.bouge) { g.bouge = true; g.arret = 0; } var ux = v > 1e-4 ? g.vx / v : Fx / F, uz = v > 1e-4 ? g.vz / v : Fz / F, z2 = peau.recule < 100 ? 0.55 * K * Math.sin(g.chemin * 260 + g.grain * 40) * Math.sin(g.chemin * 91 + g.grain * 17) : 0, cv = freine(g.V, peau), ax = Fx - K * 0.85 * ux + z2 * uz, az = Fz - K * 0.85 * uz - z2 * ux, vx = (g.vx + ax / m * e) / (1 + cv / m * e), vz = (g.vz + az / m * e) / (1 + cv / m * e);
        if (vx * ux + vz * uz <= 0 && F <= K) { vx = vz = 0; g.bouge = false; } g.vx = vx; g.vz = vz; var dx = vx * e, dz = vz * e, d = Math.hypot(dx, dz); g.x += dx; g.z += dz; g.chemin += d; if (!d) continue;
        if (!ded(g.x, g.z)) { g.mort = 1; W.tombe += g.V + g.semee; W.tombees.push({ x: g.x, z: g.z, vx: g.vx, vz: g.vz, V: g.V, y: rel(g.x - dx * 2, g.z - dz * 2) }); continue; }
        W.film[cas(g.x, g.z)] = peau.traine ? 1 : 0; if (peau.traine) { W.taches.push([g.x, g.z, g.a * 0.9, 0]); var tr = Math.min(g.V * 0.4, peau.traine * Math.pow(Math.max(0.05, Math.hypot(vx, vz) / 0.05), 0.6667) * 2 * g.a * d * (1 - 0.8 * ici)); g.V -= tr; g.semee += tr; var pas1 = g.a * (2.2 + 2.2 * g.grain); if (g.chemin - (g.der || 0) > pas1) { g.der = g.chemin; var vb = g.semee * peau.perles; g.V += g.semee - vb; g.semee = 0; if (vb > 3e-11 && G2.length < MAX) { var b = { x: g.x - dx / d * g.a * 1.5, z: g.z - dz / d * g.a * 1.5, V: vb, vx: 0, vz: 0, bouge: false, ne: W.t, semee: 0, grain: al(), chemin: 0, fille: g }; if (ded(b.x, b.z)) { forme1(b); G2.push(b); } else g.V += vb; } else g.V += vb; } forme1(g); }
      }
      if (W.n % 2 === 0) reunir();
    }
    /* deux gouttes qui se touchent n'en font plus qu'une */
    function reunir() {
      var G2 = W.gouttes, T = {}, cl = 0.012, i, g; for (i = 0; i < G2.length; i++) { g = G2[i]; if (g.mort) continue; var a = Math.floor(g.x / cl) + 500, b = Math.floor(g.z / cl) + 500; g.ka = a; g.kb = b; (T[a * 1009 + b] = T[a * 1009 + b] || []).push(g); }
      for (i = 0; i < G2.length; i++) { g = G2[i]; if (g.mort) continue; for (var x = -1; x < 2; x++) for (var z = -1; z < 2; z++) { var l = T[(g.ka + x) * 1009 + g.kb + z]; if (!l) continue; for (var j = 0; j < l.length; j++) { var q = l[j]; if (q === g || q.mort || q.V > g.V || (q.V === g.V && q.grain > g.grain)) continue; if (q.fille === g && W.t - q.ne < 0.25) continue; var d = Math.hypot(q.x - g.x, q.z - g.z); if (d > (g.a + q.a) * 0.92) continue; var V = g.V + q.V, f = q.V / V; g.x += (q.x - g.x) * f; g.z += (q.z - g.z) * f; g.vx = g.vx * (1 - f) + q.vx * f; g.vz = g.vz * (1 - f) + q.vz * f; g.V = V; g.semee += q.semee; g.bu = (g.bu || 0) + (q.bu || 0); g.unies = (g.unies || 0) + 1; q.mort = 1; W.unions = (W.unions || 0) + 1; forme1(g); } } }
      var n = 0; for (i = 0; i < G2.length; i++) if (!G2[i].mort) G2[n++] = G2[i]; G2.length = n;
    }
    /* sécher : e mm d'eau par heure ; les petites gouttes partent les premières */
    W.secher = function (mm, dt) { var d = mm / 3.6e6 * dt, i; W.gouttes.forEach(function (g) { var v = Math.min(g.V, d * 2 * Math.PI * g.a * g.a); g.V -= v; W.seche += v; if (g.V < 4e-12) { g.mort = 1; W.seche += g.V; } else forme1(g); }); W.gouttes = W.gouttes.filter(function (g) { return !g.mort; }); for (i = 0; i < N; i++) { var b = Math.min(W.eau[i], d * 1000); W.eau[i] -= b; } };
    W.vider = function () { W.gouttes.length = W.taches.length = W.tombees.length = 0; W.eau.fill(0); W.film.fill(0); W.recu = W.tombe = W.bu = W.rejailli = W.seche = W.unions = 0; W.t = 0; reste = 0; };
    W.regler = function (r) { if (r.peau) { peau = W.peau = r.peau; W.gouttes.forEach(forme1); } if (r.pente != null) W.pente = r.pente; };
    W.bilan = function () { W.gouttes = W.gouttes.filter(function (g) { return !g.mort; }); var s = W.gouttes.reduce(function (a, g) { return a + g.V + g.semee; }, 0), m = W.gouttes.filter(function (g) { return g.bouge; }); return { gouttes: W.gouttes.length, glissent: m.length, pose: s, recu: W.recu, tombe: W.tombe, bu: W.bu, rejailli: W.rejailli, seche: W.seche, vite: m.reduce(function (a, g) { return Math.max(a, Math.hypot(g.vx, g.vz)); }, 0), grosse: W.gouttes.reduce(function (a, g) { return Math.max(a, g.V); }, 0), unions: W.unions || 0 }; };
    return W;
  }

  /* ================================================================ 9. une matière qui se mouille : à brancher sur n'importe quelle matière standard de three.js */
  /* Ce que la carte graphique calcule, partagé par la paroi et par la kour : la couleur d'une matière gorgée d'eau (Lekner et Dorf), couleur par couleur. */
  var G_MOUILLEE = 'vec3 kwMouillee(vec3 a){ a = clamp(a, 0., 1.); return clamp(1. - ' + (1 - RFILM).toFixed(4) + ' * (1. - a) / (1. - ' + PIEGE.toFixed(4) + ' * a) - ' + RFILM.toFixed(3) + ', vec3(0.), a); }\nfloat kwHa(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }\nfloat kwBr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kwHa(i), kwHa(i + vec2(1., 0.)), f.x), mix(kwHa(i + vec2(0., 1.)), kwHa(i + vec2(1.)), f.x), f.y); }\n';
  function greffer(m, cle, unif, faire) {
    var av = m.onBeforeCompile, ac = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { if (av) av.call(m, s, r); Object.assign(s.uniforms, unif); faire(s); }; m.customProgramCacheKey = function () { return (ac ? ac.call(m) : '') + cle; }; m.needsUpdate = true; return function () { m.onBeforeCompile = av; m.customProgramCacheKey = ac; m.needsUpdate = true; };
  }
  /* la kour : ce qui est dehors se mouille, ce qui est sous un toit reste sec (même carte d'abri que les gouttes) */
  function mouillage() {
    return function (s) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kwP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 kwQ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nkwQ = instanceMatrix * kwQ;\n#endif\nkwP = (modelMatrix * kwQ).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + G_MOUILLEE + [
        'varying vec3 kwP; uniform sampler2D tAbri; uniform mat4 uAbri; uniform float uAbriOn, uAbriBiais, uTexel, uTemps, uBas; uniform vec4 kwEau; uniform vec3 kwSens; uniform vec3 kwPeau;',   /* kwEau : couverte, film, vent, taches ; kwPeau : boit, lisse, coule */
        'float kwDehors(vec3 p){ if (uAbriOn < .5) return 1.; vec4 q = uAbri * vec4(p, 1.); vec3 c = q.xyz / q.w * .5 + .5; if (c.x < .01 || c.x > .99 || c.y < .01 || c.y > .99) return 1.; float s = 0., t = uTexel * 1.5; for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) s += step(c.z - uAbriBiais, texture2D(tAbri, c.xy + vec2(float(i) - 1., float(j) - 1.) * t).r); return s / 9.; }'
      ].join('\n')).replace('#include <map_fragment>', [
        'vec3 kwN = normalize(cross(dFdx(kwP), dFdy(kwP))); if (dot(kwN, cameraPosition - kwP) < 0.) kwN = -kwN; float kwPlat = smoothstep(.25, .75, kwN.y), kwFace = mix(clamp(dot(kwN, -kwSens) * 1.6, 0., 1.), 1., kwPlat);',
        'float kwDeh = (kwEau.x > .003 && kwN.y > -.3) ? kwDehors(kwP + kwN * .10 + vec3(0., .03, 0.)) : 0.;',
        /* le bas des murs reçoit ce qui rejaillit du sol */
        'float kwRej = (1. - kwPlat) * exp(-max(0., kwP.y - uBas) / .16) * .9 * kwDehors(kwP + kwN * .35 + vec3(0., .25, 0.)) * step(.003, kwEau.x);',
        'vec2 kwT = kwPlat > .5 ? kwP.xz : vec2(kwP.x + kwP.z, kwP.y); float kwPx = length(fwidth(kwT)), kwC = kwEau.x, kwTa = 0.;',
        /* les premières gouttes : des taches rondes, chacune à son moment ; de loin, on ne voit que leur moyenne */
        'for (int k = 0; k < 2; k++) { vec2 q = kwT / (k == 0 ? .034 : .019) + float(k) * 7.3, i = floor(q), f = fract(q) - .5; float h = kwHa(i + float(k) * 31.), d = length(f + (vec2(kwHa(i + 5.1), kwHa(i + 9.7)) - .5) * .5) + (kwBr(q * 3.1) - .5) * .16, r = .16 + .34 * smoothstep(h, h + .55, kwC); kwTa = max(kwTa, step(h, kwC * 1.02) * smoothstep(r, r - .09, d)); }',
        'kwTa = mix(kwTa, kwC, smoothstep(.006, .022, kwPx)); float kwPl = smoothstep(.35, .95, kwC + (kwBr(kwT * 5.) - .5) * .35 + (kwBr(kwT * 23.) - .5) * .15); kwTa = max(kwTa, kwPl);',
        'float kwM = clamp(kwTa * kwDeh * kwFace + kwRej * smoothstep(0., .5, kwC) * (.55 + .45 * kwBr(kwT * vec2(31., 19.))), 0., 1.), kwF = kwM * kwEau.y;',
        '#include <map_fragment>'].join('\n')).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, kwMouillee(diffuseColor.rgb), kwM * kwPeau.x);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float kwCr = smoothstep(.42, .66, kwBr(kwP.xz * 1.7) * .6 + kwBr(kwP.xz * 9.) * .4); roughnessFactor = mix(roughnessFactor, mix(max(.24, roughnessFactor * .5), mix(.16, .30, smoothstep(.004, .03, kwPx)), smoothstep(.35, .9, kwPeau.y)), kwF * .85 * mix((.25 + .75 * kwCr) * clamp(kwPeau.y * 2.6, 0., 1.), 1., smoothstep(.35, .9, kwPeau.y))); roughnessFactor = mix(roughnessFactor, roughnessFactor * .78, kwM * (1. - kwF)); }')
        /* sur une pente, l'eau court en filets : la surface ondule et les filets descendent */
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (kwF * kwPeau.z > .01 && kwN.y < .985) { vec3 kwD = normalize(vec3(0., -1., 0.) + kwN * kwN.y + vec3(1e-5)), kwL = normalize(cross(kwN, kwD)); float u = dot(kwP, kwL), v = dot(kwP, kwD), vit = .25 + .9 * sqrt(max(0., 1. - kwN.y * kwN.y)), e = .004; vec2 a = vec2(u * 42. + kwBr(vec2(u * 9., v * 2.3 - uTemps * vit * .7)) * 1.6, v * 3.1 - uTemps * vit * 3.1); float g = (kwBr(a + vec2(.18, 0.)) - kwBr(a - vec2(.18, 0.))) * smoothstep(.05, .012, kwPx * 1.4); normal = normalize(normal + mat3(viewMatrix) * kwL * g * .85 * kwF * kwPeau.z); }');
    };
  }

  /* ================================================================ 10. la paroi vue de près : W = KwFX_PLUIE.paroi({ THREE, parent }) */
  /* W.poser(objet, 'vitre') ; W.pencher(60) ; W.pluie(45) ; W.deposer(x, z, 4) ; W.soleil([x, y, z], 0..1) ; à chaque image W.maj(dt) puis W.dessiner(renderer) avant le dessin de la scène.
     La forme de l'eau est peinte dans une image (hauteur en millimètres) que la matière du morceau lit : elle bombe, brille, déplace ce qu'on voit dessous. Aucune copie de la scène, sauf pour la vitre et les perles. */
  function paroi(o) {
    var T = o.THREE, q = o.qualite == null ? 1 : o.qualite, racine = new T.Group(), incl = new T.Group(), dec = new T.Group(), cadre = new T.Group(), AXE = o.axe == null ? 0.045 : o.axe, NP = 900, NT = 700, W = null, S = { mat: null, obj: null, pente: 20, R: 0, H: null, L: 0.3, H0: 0.2, defaire: [], t: 0, soleil: [0.4, 0.8, 0.4], force: 1, sec: 0, vent: null };
    racine.name = 'kwfx-paroi'; racine.userData.kwSansAbri = true; o.parent.add(racine); racine.add(incl); incl.position.y = -AXE; incl.add(dec); dec.position.y = AXE; dec.add(cadre);
    var U = { tEau: { value: null }, tMou: { value: null }, uInv: { value: new T.Matrix4() }, uDim: { value: new T.Vector2(0.3, 0.2) }, uPasE: { value: new T.Vector2() }, uAxeX: { value: new T.Vector3(1, 0, 0) }, uAxeZ: { value: new T.Vector3(0, 0, 1) }, uSolL: { value: new T.Vector3(0, 1, 0) }, uSolF: { value: 1 }, uPeauP: { value: new T.Vector3() } };
    var cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scE = new T.Scene(), scM = new T.Scene(), gE = quads(NP), gM = quads(NT), cE = null, cM = null;
    function quads(n) { var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['aA', 'aB'].forEach(function (k) { var a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }); return g; }
    var MAXI = { blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide };
    /* aA : place, rayon, hauteur (mm) ; aB : direction (x, z), allongement, sinus de l'angle au bord */
    var V_EAU = 'attribute vec4 aA, aB; uniform vec2 uDim; varying vec2 vQ; varying vec4 vB; varying float vH, vG; void main(){ vQ = position.xy * 1.12; vB = aB; vH = aA.w; vG = fract(aA.x * 917. + aA.y * 533.); float al = 1. + aB.z; vec2 d = aB.xy, t = vec2(-d.y, d.x), p = aA.xy + (d * (vQ.y < 0. ? vQ.y * al : vQ.y) + t * vQ.x) * aA.z; gl_Position = vec4(p / uDim * 2., 0., 1.); }';
    var F_EAU = 'varying vec2 vQ; varying vec4 vB; varying float vH, vG; void main(){ vec2 q = vQ; float a = atan(q.y, q.x), al = 1. + vB.z; if (q.y < 0.) q.x *= 1. + vB.z * .30 * -q.y; float r = length(q) * (1. + .045 * sin(a * 3. + vG * 40.) + .035 * sin(a * 5. - vG * 71.)); if (r > 1.) discard; float s = clamp(vB.w, .08, .985), h = (sqrt(1. - r * r * s * s) - sqrt(1. - s * s)) / (1. - sqrt(1. - s * s)); gl_FragColor = vec4(vH * h, 0., 0., 1.); }';
    var mE = new T.ShaderMaterial(Object.assign({ uniforms: { uDim: U.uDim }, vertexShader: V_EAU, fragmentShader: F_EAU }, MAXI)), qE = new T.Mesh(gE, mE); qE.frustumCulled = false; scE.add(qE);
    /* les traces : rouge, eau bue par la matière ; vert, film laissé derrière une goutte */
    var F_MOU = G_MOUILLEE + 'varying vec2 vQ; varying vec4 vB; varying float vG; varying vec2 vW; void main(){ float r = length(vQ) * (1. + (kwBr(vW * 420.) - .5) * .5 + (kwBr(vW * 1300.) - .5) * .22); float m = vB.w > .95 ? smoothstep(1., .82, r) : smoothstep(1., .35, r); if (m < .004) discard; gl_FragColor = vec4(m * vB.w, vB.w > .95 ? 0. : m, 0., 1.); }', V_MOU = 'attribute vec4 aA, aB; uniform vec2 uDim; varying vec2 vQ, vW; varying vec4 vB; varying float vG; void main(){ vQ = position.xy * 1.25; vB = aB; vG = 0.; vec2 p = aA.xy + vQ * vec2(aA.z * aB.z, aA.z / aB.z); vW = p; gl_Position = vec4(p / uDim * 2., 0., 1.); }';
    var mM = new T.ShaderMaterial(Object.assign({ uniforms: { uDim: U.uDim }, vertexShader: V_MOU, fragmentShader: F_MOU }, MAXI)), qM = new T.Mesh(gM, mM); qM.frustumCulled = false; scM.add(qM);
    var scS = new T.Scene(), uS = { value: new T.Vector2() }, qS = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uS: uS }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform vec2 uS; void main(){ gl_FragColor = vec4(uS, 0., 0.); }', blending: T.CustomBlending, blendEquation: T.ReverseSubtractEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, transparent: true })); qS.frustumCulled = false; scS.add(qS);
    /* les gouttes rondes : sur la feuille de songe, et celles qui tombent du bord */
    var eauM = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, ior: 1.333, thickness: 0.006, envMapIntensity: 2.8, clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new T.Color('#bfe0e6'), attenuationDistance: 0.05 }), rondes = new T.InstancedMesh(new T.SphereGeometry(1, 24, 18), eauM, 240), chuteM = new T.MeshStandardMaterial({ color: '#dfeff2', roughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 2.8, depthWrite: false }), chute = new T.InstancedMesh(rondes.geometry, chuteM, 48), TB = [], M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(); [rondes, chute].forEach(function (m) { m.frustumCulled = false; m.castShadow = q > 0; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage); }); cadre.add(rondes); racine.add(chute);

    var NX = 90, NZ = 60;
    /* le relief du morceau, lu sur son vrai modèle : l'eau suit les creux et s'arrête au bord */
    function relever(obj) {
      cadre.updateMatrixWorld(true); var inv = cadre.matrixWorld.clone().invert(), v = new T.Vector3(), P = [], x0 = 0, z0 = 0; obj.traverse(function (m) { if (!m.isMesh || m.userData.kwHorsEau) return; var p = m.geometry.attributes.position, mm = inv.clone().multiply(m.matrixWorld); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mm); if (Math.abs(v.x) > 0.2 || Math.abs(v.z) > 0.2 || v.y < -0.045) continue; P.push(v.x, v.y, v.z); x0 = Math.max(x0, Math.abs(v.x)); z0 = Math.max(z0, Math.abs(v.z)); } });
      S.L = x0 * 2; S.H0 = z0 * 2; var H = new Float32Array(NX * NZ).fill(-9), i, n, a, b; for (i = 0; i < P.length; i += 3) { a = borne(Math.round((P[i] / S.L + 0.5) * (NX - 1)), 0, NX - 1); b = borne(Math.round((P[i + 2] / S.H0 + 0.5) * (NZ - 1)), 0, NZ - 1); if (P[i + 1] > H[b * NX + a]) H[b * NX + a] = P[i + 1]; }
      for (n = 0; n < 4; n++) { var H2 = H.slice(); for (b = 0; b < NZ; b++) for (a = 0; a < NX; a++) if (H[b * NX + a] === -9) { var s = 0, k = 0; for (var y = -1; y < 2; y++) for (var x = -1; x < 2; x++) { var c = a + x, d = b + y; if (c >= 0 && d >= 0 && c < NX && d < NZ && H[d * NX + c] !== -9) { s += H[d * NX + c]; k++; } } if (k > 2) H2[b * NX + a] = s / k; } H = H2; }
      /* un peu adouci : une goutte de 4 mm ne sent pas un grain d'un millimètre */
      for (n = 0; n < 2; n++) { H2 = H.slice(); for (b = 1; b < NZ - 1; b++) for (a = 1; a < NX - 1; a++) { k = b * NX + a; if (H[k] === -9) continue; s = 0; c = 0; [0, 1, -1, NX, -NX].forEach(function (j) { if (H[k + j] !== -9) { s += H[k + j]; c++; } }); H2[k] = s / c; } H = H2; } S.H = H;
    }
    function h(x, z) { var a = borne((x / S.L + 0.5) * (NX - 1), 0, NX - 1.001), b = borne((z / S.H0 + 0.5) * (NZ - 1), 0, NZ - 1.001), i = a | 0, j = b | 0, u = a - i, w = b - j, H = S.H, k = j * NX + i, A = H[k], B = H[k + 1], C = H[k + NX], D = H[k + NX + 1], r = Math.max(A, B, C, D); if (r === -9) return -0.05; if (A === -9) A = r; if (B === -9) B = r; if (C === -9) C = r; if (D === -9) D = r; return (A * (1 - u) + B * u) * (1 - w) + (C * (1 - u) + D * u) * w; }
    function dedans(x, z) { if (Math.abs(x) > S.L / 2 * 0.985 || Math.abs(z) > S.H0 / 2 * 0.985) return false; return S.H[Math.round((z / S.H0 + 0.5) * (NZ - 1)) * NX + Math.round((x / S.L + 0.5) * (NX - 1))] > -0.03; }
    function brancher(m, verre) {
      return greffer(m, 'kwParoi3' + (verre ? 'v' : ''), U, function (s) {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kwP, kwNL; uniform mat4 uInv;').replace('#include <project_vertex>', '#include <project_vertex>\nkwP = (uInv * modelMatrix * vec4(transformed, 1.)).xyz; kwNL = mat3(uInv) * mat3(modelMatrix) * objectNormal;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + G_MOUILLEE + 'varying vec3 kwP, kwNL; uniform sampler2D tEau, tMou; uniform vec2 uDim, uPasE; uniform vec3 uAxeX, uAxeZ, uSolL, uPeauP; uniform float uSolF;\nfloat kwEauA(vec2 p){ return texture2D(tEau, p / uDim + .5).r; }')
          .replace('#include <map_fragment>', [
            'float kwHaut = step(.25, normalize(kwNL).y) * step(abs(kwP.x), uDim.x * .5) * step(abs(kwP.z), uDim.y * .5); vec2 kwPt = kwP.xz; float kwH = kwEauA(kwPt) * kwHaut; vec2 kwE = uPasE * uDim;',
            /* pente de l'eau (sans unité), lue sur deux pas pour un bombé régulier */
            'vec2 kwG = vec2(kwEauA(kwPt + vec2(kwE.x, 0.)) - kwEauA(kwPt - vec2(kwE.x, 0.)), kwEauA(kwPt + vec2(0., kwE.y)) - kwEauA(kwPt - vec2(0., kwE.y))) / (2000. * kwE); float kwGl = length(kwG); kwG *= min(1., 2.4 / max(kwGl, 1e-4)) * kwHaut;',
            'float kwDr = smoothstep(.015, .09, kwH), kwD = kwDr * (1. - uPeauP.z); vec2 kwMo = texture2D(tMou, kwPt / uDim + .5).rg * kwHaut; float kwBu = max(kwMo.r, kwD), kwFi = kwMo.g * (1. - kwD);',
            /* ce qu'on voit sous la goutte est déplacé : elle grossit comme une loupe */
            'vec2 kwO = -kwG * kwH * .00042 * kwD; vec2 a1 = dFdx(kwPt), a2 = dFdy(kwPt); float kwDet = a1.x * a2.y - a1.y * a2.x; vec2 kwS = abs(kwDet) > 1e-14 ? vec2(a2.y * kwO.x - a2.x * kwO.y, a1.x * kwO.y - a1.y * kwO.x) / kwDet : vec2(0.); kwS = clamp(kwS, -60., 60.);',
            '#ifdef USE_MAP', 'vec4 sampledDiffuseColor = texture2D(map, vMapUv + dFdx(vMapUv) * kwS.x + dFdy(vMapUv) * kwS.y); diffuseColor *= sampledDiffuseColor;', '#endif'].join('\n'))
          .replace('#include <color_fragment>', ['#include <color_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, kwMouillee(diffuseColor.rgb), kwBu * uPeauP.x);',
            /* la goutte concentre le soleil du côté opposé et fait une petite ombre juste derrière */
            'vec2 kwLs = normalize(uSolL.xz + 1e-5); float kwInc = clamp(length(uSolL.xz) / max(.15, uSolL.y), 0., 2.), kwFo = dot(kwG, kwLs); diffuseColor.rgb *= 1. + kwD * uSolF * (1.5 * smoothstep(.05, .9, kwFo) - .38 * smoothstep(.05, .9, -kwFo)) - kwD * (1. - uSolF) * .10;',
            'float kwOm = smoothstep(.1, .9, kwEauA(kwPt + kwLs * .0016 * (.35 + kwInc))) * kwHaut * (1. - kwD); diffuseColor.rgb *= 1. - kwOm * mix(.22, .5, uSolF);',
            /* sous une perle ronde : une ombre serrée, et au milieu la lumière que la perle rassemble */
            'if (uPeauP.z > .5) { float o1 = kwEauA(kwPt + kwLs * .0012 * kwInc), o2 = kwEauA(kwPt + kwLs * .0026 * kwInc); diffuseColor.rgb *= (1. - .34 * smoothstep(.05, 1.6, o1)) * (1. + uSolF * 2.6 * smoothstep(.7, 1.6, o2) * smoothstep(.02, .3, o1)); }'].join('\n'))
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(roughnessFactor * .55, .12, uPeauP.y), kwFi * mix(.25, .6, uPeauP.y)); roughnessFactor = mix(roughnessFactor, roughnessFactor * .72, kwBu * uPeauP.x); roughnessFactor = mix(roughnessFactor, .035, kwD);')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - kwD;')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 kwB = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), kwX = mat3(viewMatrix) * uAxeX, kwZ = mat3(viewMatrix) * uAxeZ; normal = normalize(mix(normal, normalize(kwB - kwX * kwG.x - kwZ * kwG.y), kwD)); normal = normalize(mix(normal, kwB, kwFi * .5 * uPeauP.y)); }');
        if (verre) s.fragmentShader = s.fragmentShader.replace('#include <transmission_fragment>', T.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;', 'material.thickness = mix(thickness, .42, kwD);'));
      });
    }
    function cibles() { [cE, cM].forEach(function (c) { if (c) c.dispose(); }); var n = [768, 1152, 1536][q], r = S.H0 / S.L, f = { type: T.HalfFloatType, depthBuffer: false, colorSpace: T.NoColorSpace, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; cE = new T.WebGLRenderTarget(n, Math.round(n * r), Object.assign({ format: T.RGBAFormat }, f)); cM = new T.WebGLRenderTarget(n >> 1, Math.round(n * r / 2), Object.assign({ format: T.RGBAFormat }, f)); U.tEau.value = cE.texture; U.tMou.value = cM.texture; U.uPasE.value.set(1.2 / n, 1.2 / Math.round(n * r)); S.neuf = true; }
    function poser(obj, matiere, r) {
      r = r || {}; S.defaire.forEach(function (f) { f(); }); S.defaire = []; if (S.obj) S.obj.removeFromParent(); S.obj = obj; S.mat = matiere; var peau = PEAUX[matiere]; cadre.position.y = r.leve || 0; cadre.add(obj); relever(obj); obj.traverse(function (m) { if (m.isMesh && !m.userData.kwHorsEau) S.defaire.push(brancher(m.material, matiere === 'vitre')); });
      U.uDim.value.set(S.L, S.H0); U.uPeauP.value.set(peau.boit ? 1 : 0, matiere === 'tole' || matiere === 'vitre' ? 1 : 0.4, matiere === 'feuille' ? 1 : 0); cibles(); W = B.eau = surface({ largeur: S.L, hauteur: S.H0, peau: peau, pente: S.pente, relief: h, dedans: dedans, choc: MATIERES[matiere] ? matiere : 'tole', max: matiere === 'feuille' ? 240 : [420, 620, 800][q] }); TB.length = 0; S.att = []; return B;
    }
    function pencher(d) { S.pente = d; if (W) W.pente = d; incl.rotation.x = d * Math.PI / 180; return B; }
    function maj(dt) {
      if (!W) return B; dt = borne(+dt || 0, 0, 0.05); S.t += dt; if (S.R > 0) W.pleuvoir(S.R, dt, 'orage', S.face); W.avancer(dt); if (S.sec) { W.secher(S.sec, dt); }
      racine.updateMatrixWorld(true); W.tombees.forEach(function (g) { if (TB.length > 46) return; V1.set(g.x, g.y, g.z); cadre.localToWorld(V1); racine.worldToLocal(V1); V2.set(g.vx, 0, g.vz).applyQuaternion(incl.quaternion); TB.push({ p: V1.toArray(), v: [V2.x, V2.y, V2.z], r: Math.cbrt(3 * g.V / (4 * Math.PI)) }); }); W.tombees.length = 0;
      var n = 0; TB = TB.filter(function (g) { g.v[1] -= G * dt; for (var i = 0; i < 3; i++) g.p[i] += g.v[i] * dt; if (g.p[1] < (o.sol == null ? -0.2 : o.sol)) return false; chute.setMatrixAt(n++, M4.compose(V1.fromArray(g.p), Q4.identity(), V2.setScalar(g.r))); return true; }); chute.count = n; chute.visible = n > 0; chute.instanceMatrix.needsUpdate = true;
      n = 0; if (S.mat === 'feuille') W.gouttes.forEach(function (g) { if (n >= 240) return; var y = g.h * 0.5; rondes.setMatrixAt(n++, M4.compose(V1.set(g.x, h(g.x, g.z) + y * 0.96, g.z), Q4.identity(), V2.set(Math.sqrt(3 * g.V / (4 * Math.PI * y)), y, Math.sqrt(3 * g.V / (4 * Math.PI * y))))); }); rondes.count = n; rondes.visible = n > 0; rondes.instanceMatrix.needsUpdate = true; return B;
    }
    function dessiner(ren) {
      if (!W || !cE) return B; var a = gE.attributes.aA.array, b = gE.attributes.aB.array, i, n = 0, cib = ren.getRenderTarget(), ac = ren.autoClear, tm = ren.toneMapping, cc = new T.Color(), ca = ren.getClearAlpha(); ren.getClearColor(cc); var perle = S.mat === 'feuille'; for (i = 0; i < W.gouttes.length && n < NP; i++) { var g = W.gouttes[i], v = Math.hypot(g.vx, g.vz), al = Math.min(1.5, v * 6 + (g.chemin > 0.004 ? 0.25 : 0)), dx = g.dx == null ? 0 : g.dx, dz = g.dz == null ? 1 : g.dz; if (v > 0.004) { dx = g.dx = g.vx / v; dz = g.dz = g.vz / v; } a[n * 4] = g.x; a[n * 4 + 1] = g.z; a[n * 4 + 2] = perle ? g.r * 0.8 : g.r * 1.03; a[n * 4 + 3] = g.h * 1000; b[n * 4] = dx; b[n * 4 + 1] = dz; b[n * 4 + 2] = perle ? 0 : al; b[n * 4 + 3] = Math.min(0.985, Math.sin(Math.min(1.45, (PEAUX[S.mat].avance + PEAUX[S.mat].recule) / 2 * Math.PI / 180))); n++; }
      gE.instanceCount = n; qE.visible = n > 0; gE.attributes.aA.needsUpdate = gE.attributes.aB.needsUpdate = true; ren.autoClear = false; ren.toneMapping = T.NoToneMapping; ren.setClearColor(0x000000, 0); ren.setRenderTarget(cE); ren.clear(); ren.render(scE, cam); ren.setRenderTarget(cM); if (S.neuf) { ren.clear(); S.neuf = false; }
      var dt = S.t - (S.td || 0); S.td = S.t; uS.value.set(S.sec ? S.sec / 3.6e6 * dt / (PEAUX[S.mat].garde / 1000 || 1e-3) : 0, dt / 2.6); if (dt > 0) ren.render(scS, cam);
      a = gM.attributes.aA.array; b = gM.attributes.aB.array; var fil = PEAUX[S.mat].fil || 1, tours = 0; while (W.taches.length && tours++ < 6) { var L = W.taches.splice(0, NT); for (i = 0; i < L.length; i++) { a[i * 4] = L[i][0]; a[i * 4 + 1] = L[i][1]; a[i * 4 + 2] = L[i][2]; b[i * 4 + 2] = L[i][3] ? Math.sqrt(fil) : 1; b[i * 4 + 3] = L[i][3] || (PEAUX[S.mat].boit ? 0.85 : 0); } gM.instanceCount = L.length; gM.attributes.aA.needsUpdate = gM.attributes.aB.needsUpdate = true; ren.render(scM, cam); }
      ren.setRenderTarget(cib); ren.autoClear = ac; ren.toneMapping = tm; ren.setClearColor(cc, ca); racine.updateMatrixWorld(true); U.uInv.value.copy(cadre.matrixWorld).invert(); U.uAxeX.value.setFromMatrixColumn(cadre.matrixWorld, 0); U.uAxeZ.value.setFromMatrixColumn(cadre.matrixWorld, 2); V1.fromArray(S.soleil).normalize().transformDirection(U.uInv.value); U.uSolL.value.copy(V1); U.uSolF.value = S.force * lisse(0, 0.25, V1.y); return B;
    }
    var B = { objet: racine, penche: dec, cadre: cadre, eau: null, uniformes: U, poser: poser, pencher: pencher, maj: maj, dessiner: dessiner, relief: h, dedans: dedans,
      pluie: function (R, face) { S.R = Math.max(0, +R || 0); S.face = face; return B; }, secher: function (mm) { S.sec = +mm || 0; return B; }, soleil: function (d, f) { S.soleil = d.slice(); S.force = f == null ? 1 : f; return B; }, vider: function () { if (W) W.vider(); TB.length = 0; S.neuf = true; return B; },
      retirer: function () { S.defaire.forEach(function (f) { f(); }); S.defaire = []; if (S.obj) S.obj.removeFromParent(); S.obj = null; W = B.eau = null; S.mat = null; rondes.count = chute.count = 0; return B; },
      deposer: function (x, z, D) { return W ? W.poser(x, z, volume(D || 4)) : null; }, aller: function (t, pas) { for (var i = 0, n = Math.round(t / (pas || 1 / 60)); i < n; i++) maj(pas || 1 / 60); return B; },
      etat: function () { return Object.assign({ matiere: S.mat, pente: S.pente, pluie: S.R, largeur: S.L, hauteur: S.H0, temps: S.t, tombent: TB.length }, W ? W.bilan() : {}); }, liberer: function () { S.defaire.forEach(function (f) { f(); }); racine.removeFromParent(); [gE, gM, qS.geometry, mE, mM, qS.material, eauM, chuteM, rondes.geometry, cE, cM].forEach(function (x) { if (x) x.dispose(); }); } };
    pencher(20); return B;
  }

  var SAVOIR = {
    sujet: 'la pluie goutte par goutte', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-pluie.js',
    resume: 'Tailles des gouttes selon l\'intensité, vitesse de chute selon la taille et l\'altitude, forme aplatie, vent, abri sous les toits et les arbres, rideaux au loin, égouttage après l\'averse, choc et éclaboussures selon la matière (tôle, feuille, terre, basalte, bois, eau), gouttes qui s\'accrochent, glissent, laissent une trace et se réunissent, matières qui boivent, foncent et brillent. Calcul pur testé sous Node, rendu three.js.',
    regles: ['La météo commande (KwFX_METEO), la pluie obéit : P.suivre(M). Une seule pluie par scène.', 'Une goutte qui tombe n\'est jamais une larme : ronde sous 1 mm, aplatie comme un petit pain au-dessus.', 'L\'intensité choisie est exactement l\'eau qui tombe : le nombre de gouttes est recalé sur elle.', 'Pas de pluie sous un toit : la carte d\'abri se refait quand le vent tourne, appeler P.abri() quand un objet bouge.', 'La longueur du trait vient de la vitesse et du temps de pose ; au ralenti, le trait redevient une goutte.', 'Dire combien de gouttes sont dessinées sur combien il y en a vraiment.', 'Le choc suit la matière : choc(D, v, matiere). Donner userData.kwMatiere aux objets dont le nom ne le dit pas.', 'Une éclaboussure de pluie est petite et brève (quelques centimètres, un dixième de seconde) : de loin un frémissement au ras du sol, jamais une gerbe.', 'Mouillé veut dire plus foncé si la matière boit, seulement plus brillant si elle est peinte ou vernie : mouillee(a) donne la couleur, ne pas la régler au goût.', 'Une goutte ne glisse pas dès que ça penche : elle attend d\'être assez grosse (penteDepart, tailleDepart).', 'Le dessous d\'un toit reste sec : P.mouiller lit la même carte d\'abri que les gouttes.'],
    pieges: ['Des traits tous pareils : c\'est la variété des tailles qui fait la pluie.', 'Empiler le calque de pluie de KwFX_METEO, fx.averse et ce module.', 'Un anti-crénelage temporel : les gouttes y laissent des traînées.'],
    sources: ['R. Gunn et G. Kinzer (1949) ; D. Atlas et coll. (1973) : vitesse des gouttes', 'J. Marshall et W. Palmer (1948) ; J. Joss et coll. (1968) : tailles des gouttes', 'K. Beard et C. Chuang (1987) : forme des gouttes', 'A. Réchou et coll. (2014), Atmospheric Measurement Techniques 7, 409-422 : la pluie à Gillot, Université de La Réunion (CC BY 3.0)', 'C. Mundo et coll. (1995) : seuil d\'éclatement ; C. Clanet et coll. (2004) : largeur de la galette ; D. Murphy et coll. (2015) : chocs sur l\'eau ; H. Pumphrey : bulle des gouttes de 0,8 à 1,1 mm ; Sun et coll. (2021) : terre projetée au tiers de la vitesse', 'C. Furmidge (1962) ; A. ElSherbini et A. Jacobi (2006) : ce qui retient une goutte ; M. Kumar et R. Bhardwaj (2020), Scientific Reports 10, 935 (CC BY 4.0) : angles mesurés sur la feuille de songe ; J. Lekner et M. Dorf (1988) : pourquoi le mouillé est plus foncé', 'K. Garg et S. Nayar (2007) : ce que l\'œil voit d\'une goutte qui file', 'Météo-France La Réunion : record de Foc-Foc, 1 825 mm en 24 heures (janvier 1966)']
  };
  var API = { version: VERSION, vitesse: vitesse, densite: densite, forme: forme, masse: masse, energie: energie, oscillation: oscillation, weber: weber, casse: casse, chute: chute, duree: duree, angle: angle, distribution: distribution, classes: classes, melange: melange, egouttoir: egouttoir, ventSol: ventSol, genreDe: genreDe, GENRES: GENRES, PLUIES: PLUIES, pluie: pluie, MATIERES: MATIERES, choc: choc, gouttelettes: gouttelettes, place: place, sommet: sommet, retombe: retombe, ronds: ronds, pulsation: pulsation, matiereDe: matiereDe, banc: banc, PEAUX: PEAUX, posee: posee, retenue: retenue, volume: volume, taille: taille, penteDepart: penteDepart, tailleDepart: tailleDepart, glisse: glisse, nappeMince: nappeMince, mouillee: mouillee, couverte: couverte, surface: surface, paroi: paroi, creer: creer, savoir: SAVOIR };
  global.KwFX_PLUIE = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
