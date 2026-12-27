/* KwFX Fontaine 1.0 (27 décembre 2026) : l'eau des fontaines de La Réunion.
   1. calcul pur, testé sous Node : jet, rupture, nappe, eau qui colle, vasques percées, bassin, ronds dans l'eau, vent, séchage ;
   2. rendu three.js (WebGLRenderer) qui ne montre que ce que le calcul a fait.
   Un atelier, pas un jeu. Modèles : outils/fontaine-blender/ et outils/papang-aujourdhui/. Notice : documentation/LABO-FONTAINE.md */
(function (global) {
  'use strict';
  var VERSION = '1.0.0', G = 9.81, RHO = 998, AIR = 1.18, SIGMA = 0.0725, NU = 1.0e-6, NU_AIR = 1.55e-5, PI = Math.PI, PI2 = PI * 2;
  function voulu() { try { return !/[?&]fontaine=0/.test(global.location ? global.location.search : ''); } catch (e) { return true; } }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mel(a, b, t) { return a + (b - a) * t; }
  function alea(g) { var s = g >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ===== 1. Les lois, une par une ===== */
  function sortie(h) { return Math.sqrt(2 * G * Math.max(0, h)); }                       /* Torricelli : une pression de h mètres d'eau donne cette vitesse */
  function hauteurDe(v) { return v * v / (2 * G); }
  function bars(h) { return RHO * G * h / 1e5; }
  function weber(v, d) { return RHO * v * v * d / SIGMA; }
  function reynolds(v, d) { return v * d / NU; }
  /* longueur sur laquelle un jet reste d'un seul tenant (Grant et Middleman, 1966) : lisse si l'eau sort calme, bien plus court si elle sort agitée */
  function rupture(v, d, calme) { var we = weber(v, d), re = reynolds(v, d), oh = Math.sqrt(we) / Math.max(1, re), l = 19.5 * Math.sqrt(we) * Math.pow(1 + 3 * oh, 0.85) * d, t = 8.51 * Math.pow(we, 0.32) * d; if (calme == null) calme = re < 2300 ? 1 : 0.15; return Math.max(d * 3, t + (Math.min(l, 1.2 + t) - t) * calme); }
  function onduleTous(d) { return 4.508 * d; }                                           /* longueur d'onde qui grandit le plus vite (Rayleigh, 1878) */
  function goutteDe(d, v) { var a = 1.89 * d, b = v > 0.5 ? 12 * SIGMA / (AIR * v * v) : 1; return borne(Math.min(a, b), 0.0006, 0.0062); }  /* goutte née du jet, pas plus grosse que ce que l'air laisse entier */
  function trainee(re) { return re < 1e-3 ? 24000 : re < 1000 ? 24 / re * (1 + 0.15 * Math.pow(re, 0.687)) : 0.44; }           /* Schiller et Naumann */
  function frein(v, d) { return 0.75 * trainee(v * d / NU_AIR) * AIR / RHO * v / d; }    /* 1/s : a = -frein * vitesse relative */
  function chuteLimite(d) { var v = 5, i; for (i = 0; i < 40; i++) v = 0.5 * v + 0.5 * G / Math.max(1e-6, frein(v, d) ) ; return v; }
  /* débit d'un trou percé sous h mètres d'eau ; 0,62 : veine qui se resserre */
  function trou(d, h) { return h <= 0 ? 0 : 0.62 * PI * d * d / 4 * sortie(h); }
  /* eau qui passe par-dessus un bord de longueur L : seuil épais, épaisseur critique */
  function seuil(L, h) { return h <= 0 ? 0 : L * 0.544 * Math.sqrt(G) * Math.pow(h, 1.5); }
  /* la nappe : q en m²/s (débit par mètre de bord) */
  function nappe(q) {
    var e0 = Math.pow(q * q / G, 1 / 3), v0 = q > 0 ? q / e0 : 0, we = q > 0 ? RHO * q * v0 / SIGMA : 0;   /* nombre de Weber au bord */
    return { q: q, epaisseur: e0, vitesse: v0, weber: we,
      regime: q <= 0 ? 'sec' : we < 1.4 ? 'colle' : we < 5 ? 'filets' : 'nappe',          /* 2 : seuil d'un rideau stable (Lin et Roberts, 1981) ; entre deux, des filets */
      a: function (z, ouverture) { var v = Math.sqrt(v0 * v0 + 2 * G * Math.max(0, z)); return { vitesse: v, epaisseur: q / v / (ouverture || 1) }; } };
  }
  function ecartFilets() { return PI2 * Math.sqrt(2) * Math.sqrt(SIGMA / (RHO * G)); }    /* sous un bord mouillé, les filets se rangent tous les 24 mm environ (Rayleigh-Taylor) */
  function dechire(e) { return Math.sqrt(2 * SIGMA / (RHO * Math.max(e, 1e-6))); }        /* vitesse à laquelle un trou s'ouvre dans une nappe (Taylor, 1959 ; Culick, 1960) */
  /* une goutte tombe dans l'eau : ronds seuls, ou couronne et gouttelettes (K de Mundo et coll., 1995) */
  function impact(v, d) { var we = weber(v, d), re = reynolds(v, d), K = Math.sqrt(we) * Math.pow(re, 0.25), f = v * v / (G * d), c = K > 57.7; return { weber: we, K: K, couronne: c, eclats: c ? Math.round(borne((K - 57.7) / 9, 2, 26)) : 0, vitesseEclats: c ? borne(0.28 * v, 0.3, 2.2) : 0, cavite: d * 0.6 * Math.pow(f, 0.25), bulles: v > 0.9 && we > 40 ? borne(0.02 * (v - 0.9), 0, 0.09) : 0 }; }
  /* vitesse d'un rond dans l'eau de longueur d'onde l sur h mètres de fond, tension de surface comprise */
  function vitesseRond(l, h) { var k = PI2 / l; return Math.sqrt((G / k + SIGMA / RHO * k) * Math.tanh(k * h)); }
  /* évaporation d'un film sur la pierre, en mm par heure : soleil, vent, air sec */
  function sechage(o) { o = o || {}; var T = o.temperature == null ? 27 : o.temperature, h = borne(o.humidite == null ? 0.72 : o.humidite, 0, 1), es = 0.6108 * Math.exp(17.27 * T / (T + 237.3)); return Math.max(0.01, (0.10 + 0.09 * (o.vent || 0)) * es * (1 - h) * 1.0 + 0.55 * borne(o.soleil == null ? 0.7 : o.soleil, 0, 1)); }
  /* l'arc est à 42 degrés du point opposé au soleil : au-dessus du sol seulement si le soleil est plus bas que 42 degrés */
  function arc(hauteurSoleil, direct) { return hauteurSoleil > 0 && hauteurSoleil < 42 && direct !== false ? { visible: true, sommet: 42 - hauteurSoleil } : { visible: false, sommet: 0 }; }

  /* un seul jet, suivi du départ à l'arrivée */
  function jet(o) {
    var v = o.vitesse != null ? o.vitesse : sortie(o.hauteur || 1), a = (o.angle == null ? 90 : o.angle) * PI / 180, d = o.diametre || 0.012, sol = o.sol || 0, vent = o.vent || 0, dt = o.pas || 1 / 240, L = rupture(v, d, o.calme), dg = goutteDe(d, v);
    var x = 0, y = o.depart || 0, u = v * Math.cos(a), w = v * Math.sin(a), t = 0, l = 0, haut = y, P = [[0, y, v, 0]], k = o.air === false ? 0 : 1;
    while (t < 20) { var ru = u - vent, s = Math.sqrt(ru * ru + w * w), c = lisse(0.7, 1.6, l / L), f = k * freinPaquet(s, d, dg, c), u0 = u, w0 = w; u -= f * ru * dt; w -= (G + f * w) * dt; var nx = x + (u + u0) / 2 * dt, ny = y + (w + w0) / 2 * dt; l += Math.hypot(nx - x, ny - y); t += dt; if (ny <= sol && w < 0) { var q = (y - sol) / Math.max(1e-9, y - ny); x += (nx - x) * q; y = sol; t -= dt * (1 - q); P.push([x, y, Math.hypot(u, w), c]); break; } x = nx; y = ny; if (y > haut) haut = y; P.push([x, y, Math.hypot(u, w), c]); }
    return { vitesse: v, hauteur: haut - (o.depart || 0), portee: x, duree: t, rupture: L, goutte: dg, debit: v * PI * d * d / 4, arrivee: Math.hypot(u, w), points: P };
  }
  /* dans un jet serré les gouttes s'abritent les unes les autres : l'air ne les freine qu'en partie (0,3 : repère) */
  function freinPaquet(s, d, dg, casse) { return mel(0.02 * AIR / RHO * s / d * 4, 0.30 * frein(Math.max(s, 0.01), dg), casse); }

  /* ===== 2. Les ronds dans l'eau : une seule grille, la même pour le calcul, les caustiques et l'image ===== */
  function ondes(o) {
    o = o || {}; var n = o.n || 128, R = o.rayon || 2.9, dx = 2 * R * 1.04 / n, x0 = -R * 1.04, c = o.vitesse || 0.62, am = o.amorti == null ? 0.55 : o.amorti, h = new Float32Array(n * n), v = new Float32Array(n * n), m = new Uint8Array(n * n), mo = new Float32Array(n * n), i, j, k, coeur = o.coeur || 0, nb = 0;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var X = x0 + (i + 0.5) * dx, Z = x0 + (j + 0.5) * dx, r = Math.hypot(X, Z); if (o.dedans ? o.dedans(X, Z) : (r < R && r > coeur)) { m[j * n + i] = 1; nb++; } }
    m.forEach(function (q, a) { var x = a % n, y = (a / n) | 0; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) { if (m[a]) nb--; m[a] = 0; } });
    function pas(dt) { var a = c * c / (dx * dx) * dt, f = Math.exp(-am * dt), q, s, g = Math.exp(-dt / 1.15), vis = 0.0011 / (dx * dx);
      for (j = 1; j < n - 1; j++) for (i = 1, k = j * n + 1; i < n - 1; i++, k++) { if (!m[k]) continue; q = h[k]; s = 0; if (m[k - 1]) s += h[k - 1] - q; if (m[k + 1]) s += h[k + 1] - q; if (m[k - n]) s += h[k - n] - q; if (m[k + n]) s += h[k + n] - q; v[k] = (v[k] + s * a) * f; }   /* un bord rend l'onde : aucun échange avec lui, donc rien ne se perd */
      for (k = 0; k < n * n; k++) if (m[k]) { h[k] += v[k] * dt; }
      for (j = 1; j < n - 1; j++) for (i = 1, k = j * n + 1; i < n - 1; i++, k++) if (mo[k] > 1e-4 || mo[k - 1] > 0.02 || mo[k + 1] > 0.02 || mo[k - n] > 0.02 || mo[k + n] > 0.02) { if (!m[k]) { mo[k] = 0; continue; } mo[k] = (mo[k] + (0.25 * ((m[k - 1] ? mo[k - 1] : mo[k]) + (m[k + 1] ? mo[k + 1] : mo[k]) + (m[k - n] ? mo[k - n] : mo[k]) + (m[k + n] ? mo[k + n] : mo[k])) - mo[k]) * Math.min(0.5, dt * 5)) * g; }
      return W; }
    function avancer(dt) { var e = Math.min(1 / 60, 0.5 * dx / c), q = Math.max(1, Math.ceil(dt / e)); for (var a = 0; a < Math.min(q, 6); a++) pas(dt / q); return W; }
    /* pousser l'eau : un creux au milieu, un bourrelet autour, somme nulle (le volume, lui, va dans le niveau) */
    function pousser(x, z, r, force, ecume) { r = Math.max(r, dx * 1.6); var a = Math.max(1, Math.floor((x - 3 * r - x0) / dx)), b = Math.min(n - 2, Math.ceil((x + 3 * r - x0) / dx)), p = Math.max(1, Math.floor((z - 3 * r - x0) / dx)), q = Math.min(n - 2, Math.ceil((z + 3 * r - x0) / dx)), s = 0, w = 0, e, L = [];
      for (j = p; j <= q; j++) for (i = a; i <= b; i++) { k = j * n + i; if (!m[k]) continue; e = (Math.pow(x0 + (i + 0.5) * dx - x, 2) + Math.pow(x0 + (j + 0.5) * dx - z, 2)) / (r * r); if (e > 9) continue; var g = Math.exp(-e); L.push(k, -(1 - e) * g, g); s += -(1 - e) * g; w += g; if (ecume) mo[k] = Math.min(1, mo[k] + ecume * Math.exp(-e * 0.7)); }
      if (w > 0) for (e = 0; e < L.length; e += 3) v[L[e]] += force * (L[e + 1] - s * L[e + 2] / w); return W; }
    function lire(t, x, z) { var a = borne((x - x0) / dx - 0.5, 0, n - 1.001), b = borne((z - x0) / dx - 0.5, 0, n - 1.001), p = a | 0, q = b | 0, f = a - p, g = b - q; k = q * n + p; return (t[k] * (1 - f) + t[k + 1] * f) * (1 - g) + (t[k + n] * (1 - f) + t[k + n + 1] * f) * g; }
    var W = { n: n, dx: dx, x0: x0, rayon: R, h: h, v: v, masque: m, mousse: mo, vitesse: c, pas: pas, avancer: avancer, pousser: pousser, hauteur: function (x, z) { return lire(h, x, z); }, ecume: function (x, z) { return lire(mo, x, z); }, somme: function () { var s = 0; for (k = 0; k < n * n; k++) if (m[k]) s += h[k]; return s * dx * dx; }, energie: function () { var s = 0; for (k = 0; k < n * n; k++) if (m[k]) s += h[k] * h[k] + v[k] * v[k] * 0.02; return s; }, cellules: nb, calmer: function () { h.fill(0); v.fill(0); mo.fill(0); return W; } };
    return W;
  }

  /* le bruit d'une fontaine : puissance de l'eau qui tombe (watts), qui baisse avec la distance ; trois couches : gouttes, filet, cascade. Partages : repères d'oreille, pas des mesures */
  function son(o) { var w = RHO * G * Math.max(0, o.debit) / 1000 * Math.max(0, o.chute == null ? 1 : o.chute), d = Math.max(0.6, o.distance || 1), p = Math.min(1, Math.sqrt(w / 60)) / Math.max(1, Math.pow(d / 2.5, 0.85)), c = lisse(6, 60, w), f = lisse(0.15, 3, w) * (1 - 0.65 * c); return { puissance: w, cascade: p * c, filet: Math.min(1, p * 1.5) * f, gouttes: w > 0.0005 ? (1 - lisse(0.4, 4, w)) * 0.8 / Math.max(1, d / 1.5) : 0, coupure: Math.max(900, 15000 / (1 + d * 0.12)) }; }

  /* ===== 3. Les fontaines (mètres ; y = 0 au pied du bassin). preuve : 'mesuré', 'publié' ou 'estimé' ===== */
  var PLANS = {
    'saint-pierre': {
      nom: 'Hôtel de ville de Saint-Pierre', commune: 'Saint-Pierre', genre: 'vasques', annee: '1861', modele: 'saint-pierre', haut: 5.05, socle: 5.35, dit: 'Quatre enfants soufflent dans des conques, une femme verse l\'eau de son vase. L\'eau descend de vasque en vasque.', corps: [[0.96, 0.2, 1.52], [0.14, 3.44, 5.05]],
      bassin: { r: 2.9, coeur: 0.62, bord: 0.83, fond: 0.22, niveau: 0.68, trop: 0.745, margelle: 3.5 },
      vasques: [
        { id: 'haute', r: 0.40, bord: 3.44, fond: 3.33, rb: 0.47, trous: { n: 6, y: 3.375, d: 0.019, a0: PI / 6 }, profil: [[0.47, 3.43], [0.40, 3.36], [0.26, 3.26], [0.15, 3.17], [0.13, 3.0], [0.17, 2.72], [0.24, 2.6]], vers: 'basse' },
        { id: 'basse', r: 1.02, bord: 2.49, fond: 2.30, rb: 1.11, trous: { n: 12, y: 2.40, d: 0.017, a0: PI / 12 }, profil: [[1.11, 2.47], [1.02, 2.38], [0.70, 2.28], [0.36, 2.20], [0.30, 2.05], [0.27, 1.7], [0.31, 1.35], [0.52, 0.95], [0.56, 0.72]], vers: 'bassin' }
      ],
      sources: [
        { id: 'vase', part: 0.42, n: 1, pos: [0.291, 4.875, 0.100], sens: [0.22, -0.9, 0.08], d: 0.020, v: 0.38, dans: 'haute' },
        { id: 'tritons', part: 0.58, n: 4, r: 0.915, y: 1.50, a0: PI / 4, incline: 68, d: 0.011, pression: 1, jet: true }
      ],
      debit: 2.2, debitMax: 7, hauteur: 0.55, hauteurMax: 1.6,
      preuves: { 'diamètre du bassin': 'mesuré sur la photo aérienne IGN (7,0 m dehors, 5,8 m d\'eau, socle de 10,7 m ; à 15 cm près)', 'hauteur de la fonte': 'publié par la Ville : 4,60 m', 'vasques et statue': 'mesuré sur une photo de rue de 2022 (2,2 m et 1,0 m de large ; à 10 cm près)', '12 trous et 6 déversoirs, 4 tritons, vase': 'publié (Ville de Saint-Pierre, Randopitons)', 'débit, diamètre des trous, hauteur des jets': 'estimé : aucune mesure trouvée, la fontaine était arrêtée sur les photos', 'visages, hérons, roseaux': 'estimé : trop petits sur les photos libres' } },
    'cathedrale': {
      nom: 'Place de la Cathédrale, Saint-Denis', commune: 'Saint-Denis', genre: 'vasques', annee: '1854', modele: 'cathedrale', haut: 6.35, socle: 6.0, dit: 'L\'eau monte tout en haut et retombe de la grande vasque.', corps: [[0.80, 0.7, 1.9], [0.45, 4.5, 6.35]],
      bassin: { r: 3.24, coeur: 0.72, bord: 1.27, fond: 0.70, niveau: 1.08, trop: 1.16, margelle: 3.68 },
      vasques: [{ id: 'basse', r: 1.40, bord: 4.52, fond: 4.40, rb: 1.70, trous: { n: 0 }, profil: [[1.70, 4.49], [1.45, 4.31], [1.05, 4.21], [0.75, 3.93], [0.36, 3.90], [0.16, 3.4], [0.20, 2.35], [0.60, 1.8], [0.68, 1.15]], vers: 'bassin' }],
      sources: [{ id: 'haut', part: 1, n: 1, pos: [0, 6.345, 0], sens: [0, 1, 0], d: 0.02, pression: 1, jet: true, dans: 'basse' }],
      debit: 16, debitMax: 40, hauteur: 0.7, hauteurMax: 1.8,
      preuves: { 'forme, place et taille': 'reprises du modèle de Papang (LiDAR HD de l\'IGN et photos de rue libres) ; visages et ornements fins : estimés', 'date': 'publié : offerte en 1854', 'chemin de l\'eau et débit': 'estimé : aucune photo libre de la fontaine en eau n\'a été trouvée' } },
    'wallace': {
      nom: 'Fontaine Wallace du Jardin de l\'État', commune: 'Saint-Denis', genre: 'borne', annee: '', modele: 'wallace', haut: 2.71, socle: 2.02, corps: [[0.44, 0, 1.13], [0.36, 1.9, 2.4], [0.12, 2.4, 2.75]],
      bassin: { r: 0.205, coeur: 0, bord: 1.19, fond: 1.155, niveau: 1.178, trop: 1.184, margelle: 0.235 }, vasques: [],
      sources: [{ id: 'filet', part: 1, n: 1, pos: [0, 1.965, 0], sens: [0, -1, 0], d: 0.0105, v: 0.8 }],
      debit: 0.07, debitMax: 0.16, hauteur: 0.1, hauteurMax: 0.1, dit: 'Le filet d\'eau à boire tombe du plafond, entre les quatre femmes.',
      preuves: { 'forme et taille': 'reprises du modèle de Papang (LiDAR HD de l\'IGN, photos libres) ; 2,71 m, la mesure des fontaines Wallace', 'chemin de l\'eau': 'publié : un filet tombe au centre dans une vasque', 'débit': 'estimé, 4 litres par minute', 'circuit': 'simplifié : ici l\'eau revient au filet ; en vrai elle part à l\'égout' } },
    'banc': {
      nom: 'Le banc d\'essai du jet', commune: '', genre: 'jet', annee: '', modele: 'banc', dit: 'Une cuve de laboratoire pour étudier un seul jet. Règle sa hauteur, son angle, le nombre de jets.', haut: 1, socle: 2.6,
      bassin: { r: 1.55, coeur: 0, bord: 0.42, fond: 0.08, niveau: 0.32, trop: 0.37, margelle: 1.72 }, vasques: [],
      sources: [{ id: 'jet', part: 1, n: 1, r: 0, y: 0.36, a0: 0, incline: 90, d: 0.012, pression: 1, jet: true, reglable: true }],
      debit: 0.6, debitMax: 3, hauteur: 1.6, hauteurMax: 4,
      preuves: { 'cette cuve': 'une cuve de laboratoire, pas une fontaine de l\'île : elle sert à étudier un jet seul' } }
  };
  function plans() { return Object.keys(PLANS); }
  function plan(id) { return JSON.parse(JSON.stringify(PLANS[id] || PLANS['saint-pierre'])); }

  /* ===== 4. La fontaine qui coule : des paquets d'eau lancés soixante fois par seconde, chacun avec son volume ===== */
  function simulation(o) {
    o = o || {}; var P = typeof o.type === 'object' ? o.type : plan(o.type || 'saint-pierre'), N = o.memoire || 150, rd = alea(o.graine || 974), H = 1 / 60, NS = o.secteurs == null ? 40 : o.secteurs, B = P.bassin;
    var E = { marche: o.marche !== false, debit: (o.debit == null ? P.debit : o.debit) / 1000, hauteur: o.hauteur == null ? P.hauteur : o.hauteur, vent: [0, 0], rafale: 0, temps: 0, tete: 0, horloge: 0, angle: null, nombre: null, circuit: o.circuit || 'ferme', arrivee: o.arrivee || 0, sechage: 0.6, pluie: 0 };
    var vole = 0, elan = 0, perdu = 0, entre = 0, parti = 0, V = {}, flux = [], eclats = [], main = null, U = 0, chocs = [];
    var aire = PI * (B.r * B.r - B.coeur * B.coeur), bas = { y: B.niveau, aire: aire };
    P.vasques.forEach(function (a) { a.aire = PI * a.r * a.r * 0.72; a.y = o.amorce === false ? a.fond : (a.trous.n ? a.trous.y + 0.012 : a.bord + 0.004); V[a.id] = a; a.sortQ = 0; a.bordQ = 0; a.regime = 'sec'; });
    /* chaque filet, jet ou secteur de nappe est un flux : une file de N paquets, la plus récente en tête */
    function ajoute(f) { f.i = flux.length; f.q = 0; f.v = 0; f.L = 1; f.dg = 0.004; flux.push(f); return f; }
    function monter() {
      flux = []; P.sources.forEach(function (s) { var n = s.reglable && E.nombre ? E.nombre : s.n, k; for (k = 0; k < n; k++) { var a = (s.a0 || 0) + k * PI2 / n, inc = (s.reglable && E.angle != null ? E.angle : s.incline == null ? 90 : s.incline) * PI / 180, r = s.reglable && n > 1 ? Math.max(0.22, s.r || 0) : s.r || 0; ajoute({ genre: 'jet', s: s, n: n, d0: s.d, p: s.pos ? s.pos.slice() : [r * Math.cos(a), s.y, r * Math.sin(a)], u: s.sens ? norme(s.sens) : [Math.cos(a) * Math.cos(inc), Math.sin(inc), Math.sin(a) * Math.cos(inc)], dans: s.dans }); } });
      P.vasques.forEach(function (a) { var t = a.trous, k; for (k = 0; k < t.n; k++) { var g = t.a0 + k * PI2 / t.n; ajoute({ genre: 'filet', vasque: a, n: t.n, d0: t.d, p: [a.rb * Math.cos(g), t.y, a.rb * Math.sin(g)], u: [Math.cos(g), 0, Math.sin(g)], a: g }); } });
      P.vasques.forEach(function (a) { a.premier = flux.length; for (var k = 0; k < NS; k++) { var g = (k + 0.5) * PI2 / NS; ajoute({ genre: 'nappe', vasque: a, n: NS, d0: 0.004, p: [a.rb * Math.cos(g), a.bord, a.rb * Math.sin(g)], u: [Math.cos(g), 0, Math.sin(g)], a: g, sect: k }); } });
      var n = flux.length * N; S.P = new Float32Array(n * 4); S.V = new Float32Array(n * 4); S.vol = new Float64Array(n); S.lon = new Float32Array(n); S.cas = new Float32Array(n); S.col = new Float32Array(n).fill(-1); S.flux = flux; S.lignes = flux.length; vole = 0;
    }
    function norme(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function volume() { var s = (bas.y - B.fond) * aire; P.vasques.forEach(function (a) { s += (a.y - a.fond) * a.aire; }); return { bassin: (bas.y - B.fond) * aire, vasques: s - (bas.y - B.fond) * aire, air: vole, perdu: perdu, entre: entre, sorti: parti, tuyau: elan, total: s + vole + perdu + parti + elan - entre }; }
    /* mise en marche : la colonne d'eau du tuyau a une inertie ; arrêt : elle s'arrête en une demi-seconde, puis goutte */
    function pompe(dt) { var but = E.marche ? 1 : 0; U += (but - U) * (1 - Math.exp(-dt / (E.marche ? 1.5 : 0.55))); if (!E.marche && U < 0.004) U = 0; if (E.marche && U > 0.9995) U = 1; }
    function regimes(dt) {
      var Q = E.debit * U; bas.pris = 0;
      flux.forEach(function (f) { if (f.genre === 'jet') { var s = f.s; f.q = Q * s.part / f.n; var h = E.hauteur * U * U, v = s.pression ? sortie(Math.max(0.004, h * s.pression)) : s.v * (0.25 + 0.75 * U); if (f.u[1] < 0.95 && s.jet) v = Math.min(12, v / Math.max(0.35, f.u[1])); f.v = v; f.d = f.q > 0 ? borne(Math.sqrt(4 * f.q / (PI * v)), 0.002, 0.06) : 0; } });
      P.vasques.forEach(function (a) {
        var t = a.trous, h = a.y - t.y, dispo = Math.max(0, (a.y - a.fond) * a.aire), q = t.n && a.y > t.y - t.d / 2 ? trou(t.d, Math.max(0.0008, h)) : 0, b = a.y - a.bord, qb = seuil(PI2 * a.rb, b), k; if ((q * t.n + qb) * dt > dispo) { k = dispo / ((q * t.n + qb) * dt + 1e-12); q *= k; qb *= k; }
        a.sortQ = q * t.n; a.bordQ = qb; var na = nappe(qb / (PI2 * a.rb)); a.regime = na.regime; a.nappe = na; a.y -= (a.sortQ + qb) * dt / a.aire;
        flux.forEach(function (f) { if (f.vasque !== a) return; if (f.genre === 'filet') { f.q = q; f.v = 0.97 * sortie(Math.max(0.0008, h)); f.d = q > 0 ? borne(Math.sqrt(4 * q / (PI * Math.max(f.v, 0.15))), 0.0015, 0.05) : 0; } else { f.q = qb / f.n; f.v = na.vitesse; f.d = Math.max(0.0012, na.epaisseur); f.colle = na.regime === 'colle'; } });
      });
    }
    function lancer(dt) {      /* une nouvelle rangée de paquets */
      E.tete = (E.tete + 1) % N; E.lances = (E.lances || 0) + 1; var c = E.tete, f, k, a, i, g = E.temps;
      for (i = 0; i < flux.length; i++) { f = flux[i]; k = i * N + c; a = k * 4; if (S.vol[k] > 0) poser(k, f, true); if (f.q <= 1e-9) { S.vol[k] = 0; S.P[a + 3] = 0; S.cas[k] = 1; continue; }
        S.vol[k] = f.du; f.du = 0; vole += S.vol[k]; f.L = f.genre === 'nappe' ? Math.max(0.12, 34 * f.d * Math.sqrt(Math.max(1, weber(f.v + 1, f.d)))) : rupture(f.v, f.d, f.genre === 'filet' ? 0.35 : 0.45); f.dg = goutteDe(f.d, Math.max(f.v, 2)); var tr = f.genre === 'jet' ? 0.012 : 0.02, j = f.v * tr;
        S.P[a] = f.p[0]; S.P[a + 1] = f.p[1]; S.P[a + 2] = f.p[2]; S.P[a + 3] = f.d; S.V[a] = f.u[0] * f.v + (rd() - 0.5) * j; S.V[a + 1] = f.u[1] * f.v + (rd() - 0.5) * j; S.V[a + 2] = f.u[2] * f.v + (rd() - 0.5) * j; S.lon[k] = 0; S.cas[k] = 0; S.V[a + 3] = 0; S.col[k] = f.colle ? 0 : -1; }
    }
    /* où un paquet arrive : dans une vasque, dans le bassin, ou dehors, sur la pierre */
    function poser(k, f, force) {
      var a = k * 4, x = S.P[a], y = S.P[a + 1], z = S.P[a + 2], v = S.vol[k], r = Math.hypot(x, z), s = Math.hypot(S.V[a], S.V[a + 1], S.V[a + 2]), but = null, i;
      for (i = 0; i < P.vasques.length; i++) { var q = P.vasques[i]; if (r < q.rb && Math.abs(y - q.bord) < 0.5 && f.vasque !== q) but = q; }
      if (but) but.y += v / but.aire; else if (r < B.margelle - 0.12) bas.y += v / aire; else { perdu += v; mouiller(x, z, v); }
      S.vol[k] = 0; vole -= v; S.P[a + 3] = 0; S.cas[k] = 2; if (!force && v > 0) { var dg = mel(f.d, f.dg, 0.6), im = impact(s, dg); choquer(x, y, z, s, v, im, but ? but.id : r < B.margelle - 0.12 ? 'bassin' : 'sol', f); }
    }
    function choquer(x, y, z, s, v, im, ou, f) {
      if (ou === 'bassin') { var fo = borne(Math.sqrt(v * 1e6) * s * 0.0065, 0, 0.16); S.ondes.pousser(x + (rd() - 0.5) * 0.02, z + (rd() - 0.5) * 0.02, 0.030 + 0.007 * s, fo * (0.4 + rd() * 1.2), im.bulles * borne(v * 5e5, 0.2, 3)); }
      chocs.push(ou, s, v); if (chocs.length > 900) chocs.splice(0, 300);
      var n = im.eclats * (S.eclatsMax ? 1 : 0) * borne(v * 1e6, 0.1, 1.6) * 0.055, m = Math.floor(n + rd()); for (; m > 0 && eclats.length < S.eclatsMax * 9; m--) { var a = rd() * PI2, e = im.vitesseEclats * (0.35 + rd()), l = 0.45 + rd() * 0.9; eclats.push(x, y + 0.01, z, Math.cos(a) * e * Math.cos(l), e * Math.sin(l) + 0.25, Math.sin(a) * e * Math.cos(l), 0.0009 + 0.0026 * rd() * rd(), 0, ou === 'sol' ? 1 : 0); }
    }
    function mouiller(x, z, v) { var M = S.mouille, i = Math.floor((x - M.x0) / M.dx), j = Math.floor((z - M.x0) / M.dx), a, b, w; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) { if (i + a < 0 || j + b < 0 || i + a >= M.n || j + b >= M.n) continue; w = a || b ? 0.08 : 0.36; M.eau[(j + b) * M.n + i + a] = Math.min(0.0011, M.eau[(j + b) * M.n + i + a] + v * w / (M.dx * M.dx)); } }
    function profilA(pr, l) { for (var i = 1; i < pr.length; i++) { var a = pr[i - 1], b = pr[i], e = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l <= e) return [mel(a[0], b[0], l / e), mel(a[1], b[1], l / e)]; l -= e; } return null; }
    function voler(dt) {
      var i, c, k, a, f, wx = E.vent[0], wz = E.vent[1], Py = S.P, Ve = S.V, turb = 0.22 * Math.hypot(wx, wz), nv = P.vasques.length;
      for (i = 0; i < flux.length; i++) { f = flux[i]; if (!f.vie && f.q <= 0) continue; f.vie = false;
        for (c = 0; c < N; c++) { k = i * N + c; if (S.vol[k] <= 0) continue; f.vie = true; a = k * 4;
          if (S.col[k] >= 0) { S.col[k] += dt * (0.32 + 0.25 * Math.min(1, f.q * 3e5)); var pt = profilA(f.vasque.profil, S.col[k]); if (!pt || pt[1] < bas.y) { S.V[a] = S.V[a + 1] = S.V[a + 2] = 0.3; poser(k, f); continue; } Py[a] = Math.cos(f.a) * pt[0]; Py[a + 1] = pt[1]; Py[a + 2] = Math.sin(f.a) * pt[0]; Ve[a + 3] = 0; continue; }   /* l'eau colle : elle suit la pierre */
          var u = Ve[a], v = Ve[a + 1], w = Ve[a + 2], ca = S.cas[k], ru = u - wx * (1 + ca * 0) - turb * Math.sin(E.temps * 2.1 + k * 0.37) * ca, rw = w - wz - turb * Math.cos(E.temps * 1.7 + k * 0.61) * ca, s = Math.sqrt(ru * ru + v * v + rw * rw), fr = freinPaquet(s, Math.max(0.002, f.d || f.d0), f.dg, ca), q = 1 / (1 + fr * dt);
          var u2 = wx + (u - wx) * q, w2 = wz + (w - wz) * q; if (ca > 0) { u2 += (ru - (u - wx)) * -(1 - q); w2 += (rw - (w - wz)) * -(1 - q); } var v2 = (v - G * dt) * q;
          if (main) { var mx = Py[a] - main.x, my = Py[a + 1] - main.y, mz = Py[a + 2] - main.z, md = Math.sqrt(mx * mx + my * my + mz * mz); if (md < main.r) { md = md || 0.01; var sp = Math.hypot(u2, v2, w2), nx = mx / md, ny = my / md, nz = mz / md, pr = u2 * nx + v2 * ny + w2 * nz; if (pr < 0) { u2 -= 1.35 * pr * nx; v2 -= 1.35 * pr * ny; w2 -= 1.35 * pr * nz; } u2 += (rd() - 0.5) * sp * 0.35; v2 += (rd() - 0.5) * sp * 0.2; w2 += (rd() - 0.5) * sp * 0.35; Py[a] = main.x + nx * main.r; Py[a + 1] = main.y + ny * main.r; Py[a + 2] = main.z + nz * main.r; S.lon[k] = Math.max(S.lon[k], f.L * 1.5); } }
          var ox = Py[a], oy = Py[a + 1], oz = Py[a + 2], x = ox + (u + u2) / 2 * dt, y = oy + (v + v2) / 2 * dt, z = oz + (w + w2) / 2 * dt; Ve[a] = u2; Ve[a + 1] = v2; Ve[a + 2] = w2; S.lon[k] += Math.sqrt((x - ox) * (x - ox) + (y - oy) * (y - oy) + (z - oz) * (z - oz)); S.cas[k] = lisse(0.7, 1.6, S.lon[k] / f.L); Ve[a + 3] = S.lon[k] / f.L; Py[a] = x; Py[a + 1] = y; Py[a + 2] = z; Py[a + 3] = f.d || Py[a + 3];
          if (v2 < 0) { var r2 = x * x + z * z, pose = false; for (var b = 0; b < nv; b++) { var qv = P.vasques[b], ly = Math.max(qv.y, qv.fond); if (f.vasque !== qv && r2 < qv.rb * qv.rb && oy >= ly && y < ly) { Py[a + 1] = ly; poser(k, f); pose = true; break; } } if (pose) continue;
            if (r2 < B.margelle * B.margelle ? y < (r2 < B.r * B.r ? bas.y : B.bord) : y < 0) { Py[a + 1] = r2 < B.r * B.r ? bas.y : r2 < B.margelle * B.margelle ? B.bord : 0; if (r2 >= B.r * B.r && r2 < B.margelle * B.margelle) mouiller(x, z, S.vol[k] * 0.0); poser(k, f); } }
        } }
      if (main) main.t -= dt; if (main && main.t < 0) main = null;
      for (i = 0; i < eclats.length; i += 9) { var fe = frein(Math.hypot(eclats[i + 3] - wx, eclats[i + 4], eclats[i + 5] - wz) + 0.01, eclats[i + 6] * 2), qe = 1 / (1 + fe * dt); eclats[i + 3] = wx + (eclats[i + 3] - wx) * qe; eclats[i + 5] = wz + (eclats[i + 5] - wz) * qe; eclats[i + 4] = (eclats[i + 4] - G * dt) * qe; eclats[i] += eclats[i + 3] * dt; eclats[i + 1] += eclats[i + 4] * dt; eclats[i + 2] += eclats[i + 5] * dt; eclats[i + 7] += dt; var re = Math.hypot(eclats[i], eclats[i + 2]), se = re < B.r ? bas.y : re < B.margelle ? B.bord : 0.0; if (eclats[i + 1] < se && eclats[i + 4] < 0 || eclats[i + 7] > 3) { if (re < B.r && rd() < 0.12) S.ondes.pousser(eclats[i], eclats[i + 2], 0.03, 0.012); if (re > B.r - 0.05) mouiller(eclats[i], eclats[i + 2], 6e-8 + 2e-6 * rd()); var der = eclats.length - 9; for (c = 0; c < 9; c++) eclats[i + c] = eclats[der + c]; eclats.length = der; i -= 9; } }
    }
    function etape(dt) {
      E.temps += dt; pompe(dt); regimes(dt); var i, f, q;
      /* l'eau envoyée vient du bassin (circuit fermé) ou du canal (circuit ouvert) */
      for (i = 0; i < flux.length; i++) { f = flux[i]; q = f.q * dt; f.du = (f.du || 0) + q; elan += f.genre === 'jet' ? q : 0; if (f.genre === 'jet') { if (E.circuit === 'ferme') { bas.y -= q / aire; } else entre += q; } else elan += q; }
      E.horloge += dt; if (E.horloge >= H - 1e-9) { E.horloge -= H; var av = 0; for (i = 0; i < flux.length; i++) av += flux[i].q > 1e-9 ? flux[i].du : 0; lancer(dt); elan -= av; }
      voler(dt); if (E.circuit === 'ouvert') { q = E.arrivee / 1000 * dt; entre += q; bas.y += q / aire; } var tp = seuil(0.6, bas.y - B.trop) * dt; if (tp > 0) { tp = Math.min(tp, (bas.y - B.trop) * aire); bas.y -= tp / aire; parti += tp; }
      if (bas.y > B.bord) { q = (bas.y - B.bord) * aire; bas.y = B.bord; perdu += q; for (i = 0; i < 24; i++) { var g = rd() * PI2; mouiller(Math.cos(g) * (B.margelle + 0.1), Math.sin(g) * (B.margelle + 0.1), q / 24); } }
      if (E.pluie > 0 && rd() < E.pluie * dt * 3) { var rr = Math.sqrt(rd()) * B.r, ga = rd() * PI2; S.ondes.pousser(rr * Math.cos(ga), rr * Math.sin(ga), 0.03, 0.05); }
      var M = S.mouille, e = E.sechage / 3.6e6 * dt; if (e > 0) for (i = (E.passe = ((E.passe || 0) + 1) % 8); i < M.eau.length; i += 8) if (M.eau[i] > 0) M.eau[i] = Math.max(0, M.eau[i] - e * 8); if (E.pluie > 0) { q = E.pluie / 3.6e6 * dt * 8; for (i = E.passe; i < M.eau.length; i += 8) M.eau[i] = Math.min(0.0011, M.eau[i] + q); }
    }
    function avancer(dt) { var n = Math.max(1, Math.ceil(dt / H - 1e-6)), i; for (i = 0; i < n; i++) etape(dt / n); S.ondes.avancer(Math.min(dt, 0.1)); return S; }
    function mesures() { var hmax = 0, por = 0, q = { jets: 0, trous: 0, bords: 0 }, i, k; for (i = 0; i < flux.length; i++) { var f = flux[i]; if (f.genre === 'jet') q.jets += f.q; for (k = 0; k < N; k++) if (S.vol[i * N + k] > 0 && f.genre === 'jet') { var a = (i * N + k) * 4; hmax = Math.max(hmax, S.P[a + 1] - f.p[1]); por = Math.max(por, Math.hypot(S.P[a] - f.p[0], S.P[a + 2] - f.p[2])); } } P.vasques.forEach(function (a) { q.trous += a.sortQ; q.bords += a.bordQ; }); var j = flux.filter(function (f) { return f.s && f.s.jet; })[0];
      return { debit: E.debit * U * 1000, marche: U, hauteur: hmax, portee: por, vitesse: j ? j.v : 0, diametre: j ? j.d : 0, rupture: j ? j.L : 0, goutte: j ? j.dg : 0, niveau: bas.y - B.fond, trop: bas.y - B.trop, jets: q.jets * 1000, trous: q.trous * 1000, bords: q.bords * 1000, regimes: P.vasques.map(function (a) { return { id: a.id, regime: a.regime, niveau: a.y - a.bord, debit: (a.sortQ + a.bordQ) * 1000, epaisseur: a.nappe ? a.nappe.epaisseur : 0 }; }), eclats: eclats.length / 9 }; }
    var S = { plan: P, etat: E, N: N, bassin: bas, vasques: V, ondes: ondes({ rayon: B.r, coeur: B.coeur, n: o.grille || 128 }), mouille: { n: 96, x0: -7, dx: 14 / 96, eau: new Float32Array(96 * 96) }, eclats: eclats, eclatsMax: o.eclats == null ? 500 : o.eclats, chocs: function () { var c = chocs; chocs = []; return c; },
      avancer: avancer, volume: volume, mesures: mesures, puissance: function () { return U; },
      regler: function (q) { q = q || {}; if (q.debit != null) E.debit = Math.max(0, q.debit) / 1000; if (q.hauteur != null) E.hauteur = Math.max(0, q.hauteur); if (q.vent) { E.vent = q.vent.slice(); } if (q.pluie != null) E.pluie = q.pluie; if (q.sechage != null) E.sechage = q.sechage; if (q.circuit) E.circuit = q.circuit; if (q.arrivee != null) E.arrivee = q.arrivee; if (q.marche != null) E.marche = !!q.marche; if ((q.angle !== undefined && q.angle !== E.angle) || (q.nombre !== undefined && q.nombre !== E.nombre)) { if (q.angle !== undefined) E.angle = q.angle; if (q.nombre !== undefined) E.nombre = q.nombre; for (var k = 0; k < S.vol.length; k++) if (S.vol[k] > 0) { bas.y += S.vol[k] / aire; } flux.forEach(function (f) { bas.y += (f.du || 0) / aire; }); elan = 0; monter(); } return S; },
      marche: function () { E.marche = true; return S; }, arret: function () { E.marche = false; return S; },
      toucher: function (x, z, force) { S.ondes.pousser(x, z, 0.07, force || 0.5); return S; }, main: function (x, y, z, r) { main = x == null ? null : { x: x, y: y, z: z, r: r || 0.07, t: 0.25 }; return S; } };
    monter(); return S;
  }
  /* ===== 5. L'image (three.js, WebGLRenderer) : tout ce qui se voit suit les paquets d'eau et la grille d'ondes calculés plus haut ===== */
  var G_BRUIT = [
    'float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float ha3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}',
    'float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ha3(i),ha3(i+vec3(1,0,0)),f.x),mix(ha3(i+vec3(0,1,0)),ha3(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha3(i+vec3(0,0,1)),ha3(i+vec3(1,0,1)),f.x),mix(ha3(i+vec3(0,1,1)),ha3(i+vec3(1,1,1)),f.x),f.y),f.z);}'].join('\n');
  var G_CIEL = [
    'uniform vec3 uSol,uSolC,uHaut,uHor,uSolS,uLampC;uniform float uLamp,uNiv;',
    'vec3 cielDe(vec3 d){vec3 c=mix(uHor,uHaut,pow(clamp(d.y,0.,1.),.5));c=mix(uSolS,c,smoothstep(-.10,.04,d.y));float s=max(dot(d,uSol),0.);return c+uSolC*(pow(s,700.)*9.+pow(s,40.)*.10);}',
    'uniform float uArc;',
    'vec3 spectre(float x){return clamp(vec3(smoothstep(.45,.95,x)+.35*smoothstep(.25,.0,x),smoothstep(.2,.5,x)*smoothstep(.95,.6,x),smoothstep(.6,.2,x)),0.,1.);}',
    'vec3 arcDe(vec3 vers){if(uArc<.01)return vec3(0.);float x=(degrees(acos(clamp(dot(vers,-uSol),-1.,1.)))-40.0)/2.6;return x>0.&&x<1.?spectre(x)*uSolC*uArc*sin(3.1416*x):vec3(0.);}',
    /* eau mêlée d'air : elle prend la lumière du ciel, celle du soleil, et brille à contre-jour ; yl : hauteur au-dessus du bassin, pour les lampes sous l'eau */
    'vec3 blancheur(vec3 vers,float yl){float f=max(dot(vers,uSol),0.);return (uHaut+uHor)*.40+uSolS*.22+uSolC*(.26+1.5*pow(f,5.))+uLampC*uLamp*(1.5*exp(-max(yl,0.)*.75));}'].join('\n');
  var G_PAQUETS = ['uniform highp sampler2D uP,uV,uR;uniform int uTete;uniform float uCompte,uPix,uFlou,uTemps;', 'vec4 pq(int l,int j){return texelFetch(uP,ivec2((uTete-j+MEM*4)%MEM,l),0);}', 'vec4 vq(int l,int j){return texelFetch(uV,ivec2((uTete-j+MEM*4)%MEM,l),0);}'].join('\n');
  var G_FOND = ['uniform sampler2D uFond;uniform vec2 uRes;', '#ifdef FOND', 'vec3 derriere(vec2 d){vec2 q=clamp(gl_FragCoord.xy/uRes+d,.002,.998);return textureLod(uFond,q,0.).rgb;}', 'vec3 floue(vec2 d,float l){vec2 q=clamp(gl_FragCoord.xy/uRes+d,.002,.998);return textureLod(uFond,q,l).rgb;}', '#endif'].join('\n');
  var G_FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>';
  /* petites rides : cinq trains d'ondes, vitesse de phase vraie (pesanteur et tension de surface) ; la même fonction sert à la surface et aux caustiques */
  var G_RIDES = (function () { var s = 'vec2 rides(vec2 x,float t){vec2 g=vec2(0.);float a;', L = [0.31, 0.21, 0.143, 0.097, 0.066, 0.047], i; for (i = 0; i < L.length; i++) { var k = PI2 / L[i], w = Math.sqrt((9.81 * k + SIGMA / RHO * k * k * k) * Math.tanh(k * 0.45)), an = 0.7 + i * 2.39996; s += 'a=dot(x,vec2(' + (Math.cos(an) * k).toFixed(3) + ',' + (Math.sin(an) * k).toFixed(3) + '))-t*' + w.toFixed(3) + '+2.1*sin(x.' + (i % 2 ? 'x' : 'y') + '*' + (1.7 + i * 0.6).toFixed(2) + '+t*.23);g+=vec2(' + Math.cos(an).toFixed(4) + ',' + Math.sin(an).toFixed(4) + ')*cos(a)*' + (0.42 - i * 0.045).toFixed(3) + ';'; } return s + 'return g;}'; })();
  var G_ONDES = 'uniform sampler2D uOnde;uniform vec4 uGr;uniform float uAgit,uTemps;\n' + G_RIDES + '\nvec2 ondeDe(vec2 x){return texture2D(uOnde,(x-uGr.x)*uGr.y).rg;}\nvec2 pente(vec2 x){float e=uGr.z;vec2 g=vec2(ondeDe(x+vec2(e,0.)).r-ondeDe(x-vec2(e,0.)).r,ondeDe(x+vec2(0.,e)).r-ondeDe(x-vec2(0.,e)).r)/(2.*e);float m=ondeDe(x).g;return g*1.6+rides(x,uTemps)*(uAgit*(.35+1.1*m));}';

  var V_RUBAN = G_PAQUETS + '\nattribute vec3 aR;varying float vU,vL,vId,vA,vOk,vYl,vD,vPx;varying vec3 vS,vE,vW;\nvoid main(){int l=int(aR.x+.5),j=int(aR.y+.5);vec4 p=pq(l,j),v=vq(l,j),o=pq(l,j+1);vec4 rr=texelFetch(uR,ivec2(0,l),0);vOk=(p.w>0.&&(o.w>0.||j==0))?1.:0.;vU=aR.z;vL=v.w;vId=uCompte-aR.y;vYl=p.y;' +
    'vec3 t=mat3(modelMatrix)*(v.xyz+vec3(1e-4,-1e-3,0.));vW=(modelMatrix*vec4(p.xyz,1.)).xyz;vE=normalize(cameraPosition-vW);vS=normalize(cross(normalize(t),vE));float d=p.w*sqrt(clamp(rr.w/max(length(v.xyz),.25),.35,2.2));float q=min(vL,1.2);d*=1.+.42*q*q*sin(vId*2.1+aR.x*4.)*step(.2,vL)+.10*sin(vId*.7);float larg=.5*d*(1.+2.6*max(vL-.35,0.));vD=d;' +
    'vec3 c=vW+vS*(sin(vId*.55+aR.x*9.)*d*.9*max(vL-.3,0.));float px=length(cameraPosition-vW)*uPix,m=max(larg,px*.62);vPx=m/px;vA=clamp(larg/m,.0,1.);c+=vS*vU*m;gl_Position=vOk>.5?projectionMatrix*viewMatrix*vec4(c,1.):vec4(2.,2.,2.,1.);}';
  var F_RUBAN = G_BRUIT + '\n' + G_CIEL + '\n' + G_FOND + '\nvarying float vU,vL,vId,vA,vOk,vYl,vD,vPx;varying vec3 vS,vE,vW;\nvoid main(){if(vOk<.999)discard;float u=clamp(vU,-1.,1.),z=sqrt(max(0.,1.-u*u));float b=vn(vec2(vId*.85,vU*1.7+3.)),b2=vn(vec2(vId*2.3,vU*3.1));vec3 n=normalize(vS*(u+(b2-.5)*.7*min(vL,1.))+vE*(z+.05));vec3 vers=-vE;' +
    'float blanc=smoothstep(.10,1.05,vL+(b-.5)*.55),casse=smoothstep(.55,1.45,vL+(b-.5)*1.3+abs(u)*.35);' +
    '\n#ifdef FOND\nvec3 nv=(viewMatrix*vec4(n,0.)).xyz;vec3 col=derriere(-nv.xy*vec2(uRes.y/uRes.x,1.)*(.10+.05*z))*vec3(.96,.985,1.);float op=1.;\n#else\nvec3 col=mix(uSolS,uHor,.45);float op=.42;\n#endif\n' +
    'float fr=.02+.98*pow(1.-max(dot(n,vE),0.),5.);col=mix(col,cielDe(reflect(vers,n)),min(fr,.85));col+=uSolC*pow(max(dot(reflect(vers,n),uSol),0.),260.)*5.;vec3 w=blancheur(vers,vYl-uNiv);col=mix(col,w,max(blanc*(.35+.4*b),.55*smoothstep(7.,1.5,vPx)));op=mix(op,.85,blanc);col+=uLampC*uLamp*.30*exp(-max(vYl-uNiv,0.)*.9);' +
    'float a=op*pow(vA,.55)*(1.-casse)*smoothstep(1.02,.86,abs(u));if(a<.01)discard;gl_FragColor=vec4(col,a);' + G_FIN + '}';

  var V_GOUTTE = G_BRUIT + '\n' + G_PAQUETS + '\n#ifdef LIBRE\nattribute vec4 aP,aV;\n#else\nattribute vec3 aI;\n#endif\nvarying vec2 vQ;varying float vA,vYl,vRa,vG;varying vec3 vW,vX;\nvoid main(){vec3 p,v;float s,ok=1.,g=1.,h1,h2,h3;\n#ifdef LIBRE\np=aP.xyz;v=aV.xyz;s=aP.w;h1=fract(aV.w);ok=step(1e-6,s);\n#else\n' +
    'int l=int(aI.x+.5),j=int(aI.y+.5);vec4 a=pq(l,j),b=vq(l,j),rr=texelFetch(uR,ivec2(0,l),0);float id=mod(uCompte-aI.y,4096.);h1=ha(vec2(id*.731+aI.x*3.7,aI.z*7.13+1.3));h2=ha(vec2(id*.317+aI.z*2.9,aI.x*1.71+5.));h3=ha(vec2(aI.z*4.3+aI.x,id*.517+2.));' +
    'float nap=rr.y,L=b.w;float seuil=nap>.5?.45+.75*h3:.42+.75*h3;ok=step(1e-7,a.w)*smoothstep(seuil-.12,seuil+.12,L)*step(h2,rr.z);v=b.xyz;vec3 dir=normalize(v+vec3(1e-4)),c1=normalize(cross(dir,abs(dir.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),c2=cross(dir,c1);' +
    'float an=h1*6.2831+id,e=max(L-.35,0.);float ray=rr.x*(.6+1.9*sqrt(h2)*e);p=a.xyz+v*(h3-.5)*.034+(c1*cos(an)+c2*sin(an))*ray;\nif(nap>.5)p+=c1*(h1-.5)*rr.w*.9;\ns=rr.x*(.24+.95*h2*h2)*(nap>.5?1.35:1.);\n#endif\n' +
    'vW=(modelMatrix*vec4(p,1.)).xyz;vYl=p.y;vec3 vw=mat3(modelMatrix)*v,E=cameraPosition-vW;float D=length(E);E/=D;float px=D*uPix;vec3 pv=vw-E*dot(vw,E);float sp=length(pv);vec3 t=sp>.02?pv/sp:vec3(0.,1.,0.);vX=normalize(cross(t,E));' +
    'float lon=s+sp*uFlou,w=max(s,px*.95),lo=max(lon,w);vRa=lo/w;vA=ok*clamp(s/w,0.,1.)*pow(clamp(s*1.6/lon,.0,1.),.55);vG=s/px;vQ=position.xy*vec2(1.,vRa);vec3 q=vW+vX*position.x*w*.5*1.35+t*position.y*lo*.5*1.15;gl_Position=vA>.004?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);}';
  var F_GOUTTE = G_CIEL + '\n' + G_FOND + '\nvarying vec2 vQ;varying float vA,vYl,vRa,vG;varying vec3 vW,vX;\nvoid main(){vec2 q=vQ;q.y=sign(q.y)*max(abs(q.y)-(vRa-1.),0.);float r=length(q);if(r>1.)discard;float z=sqrt(1.-r*r);vec3 E=normalize(cameraPosition-vW),vers=-E;vec3 w=blancheur(vers,vYl-uNiv)+arcDe(vers)*1.1;' +
    'vec3 n=normalize(vX*q.x+cross(E,vX)*q.y+E*(z+.02));float gros=smoothstep(2.5,9.,vG);vec3 col=w;\n#ifdef FOND\nvec3 nv=(viewMatrix*vec4(n,0.)).xyz;vec3 cl=derriere(-nv.xy*vec2(uRes.y/uRes.x,1.)*.11);cl=mix(cl,cielDe(reflect(vers,n)),.04+.8*pow(1.-z,4.));col=mix(w,cl,gros*.8);\n#endif\n' +
    'col+=uSolC*pow(max(dot(reflect(vers,n),uSol),0.),50.)*2.2*gros;float a=min(1.,vA*GAIN)*mix(.62,.9,gros)*smoothstep(1.,.55,r);if(a<.006)discard;gl_FragColor=vec4(col,a);' + G_FIN + '}';

  var V_NAPPE = G_PAQUETS + '\nattribute vec3 aR;varying float vL,vId,vOk,vYl,vEp,vT;varying vec3 vE,vW,vDir;varying vec2 vAn;\nvoid main(){int l=int(aR.x+.5),j=int(aR.y+.5);vec4 p=pq(l,j),v=vq(l,j);vOk=p.w>0.?1.:0.;vL=v.w;vId=uCompte-aR.y;vYl=p.y;vEp=p.w;vT=aR.y*.0166;float a=aR.z;vAn=vec2(cos(a),sin(a));vDir=mat3(modelMatrix)*v.xyz;vec3 q=p.xyz+vec3(vAn.x,0.,vAn.y)*.004;vW=(modelMatrix*vec4(q,1.)).xyz;vE=normalize(cameraPosition-vW);gl_Position=vOk>.5?projectionMatrix*viewMatrix*vec4(vW,1.):vec4(2.,2.,2.,1.);}';
  var F_NAPPE = G_BRUIT + '\n' + G_CIEL + '\n' + G_FOND + '\nuniform float uTemps;varying float vL,vId,vOk,vYl,vEp,vT;varying vec3 vE,vW,vDir;varying vec2 vAn;\nvoid main(){if(vOk<.999)discard;vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,vE)<0.)n=-n;float i=vId*.115;' +
    'float f1=vn3(vec3(vAn*19.,i*.30)),f2=vn3(vec3(vAn*61.,i*.8)),f3=vn3(vec3(vAn*9.,i*2.2));float filets=f1*.62+f2*.38;float trou=smoothstep(.14,1.75,vL);float reste=smoothstep(trou*.92-.10,trou*.92+.07,filets+.12);' +
    'vec3 g=vec3(vn3(vec3(vAn*15.+.7,i*1.3))-.5,vn3(vec3(vAn*21.,i*1.9))-.5,vn3(vec3(vAn*12.+3.,i*1.1))-.5);n=normalize(n+g*(.55+.8*min(vL,1.)));vec3 vers=-vE;float blanc=smoothstep(.25,1.3,vL+(f3-.5)*.7)*.75+smoothstep(.72,.95,f2)*.18;' +
    '\n#ifdef FOND\nvec3 nv=(viewMatrix*vec4(n,0.)).xyz;vec3 col=derriere(-nv.xy*vec2(uRes.y/uRes.x,1.)*.035)*vec3(.95,.985,1.);float op=1.;\n#else\nvec3 col=mix(uSolS,uHor,.45);float op=.30;\n#endif\n' +
    'float fr=.02+.98*pow(1.-max(dot(n,vE),0.),5.);col=mix(col,cielDe(reflect(vers,n)),min(fr,.8));col=mix(col,blancheur(vers,vYl-uNiv),blanc*.75);op=mix(op,.8,blanc);float a=op*reste;if(a<.02)discard;gl_FragColor=vec4(col,a);' + G_FIN + '}';

  var V_EAU = G_ONDES + '\nvarying vec3 vW,vLo;\nvoid main(){vec3 p=position;p.y+=ondeDe(p.xz).r;vLo=p;vW=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
  var F_EAU = G_BRUIT + '\n' + G_CIEL + '\n' + G_ONDES + '\n' + G_FOND + '\nuniform sampler2D uProf,uMir;uniform mat4 uMirM,projectionMatrix;uniform vec4 uBas;uniform vec2 uNF;uniform float uMirOn,uTrouble,uPlonge;uniform vec4 uLP[4];varying vec3 vW,vLo;\n' +
    'float loin(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}\nfloat bulles(vec2 x){vec2 i=floor(x),f=fract(x);float d=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),o=vec2(ha(i+g),ha(i+g+7.3));o=.5+.34*sin(uTemps*.9+6.28*o);d=min(d,length(g+o-f));}return d;}\n' +
    'void main(){float r=length(vLo.xz);vec3 E=normalize(cameraPosition-vW),vers=-E;vec2 g=pente(vLo.xz);float m=ondeDe(vLo.xz).g;vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 col;float e=0.;float cz=dot(vW-cameraPosition,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));vec3 K=vec3(.42,.075,.045)+vec3(.9,.75,1.1)*uTrouble;vec3 teinte=(uHaut*.35+uHor*.45+uSolC*.22)*mix(vec3(.10,.24,.22),vec3(.24,.27,.16),uTrouble);\n' +
    'if(uPlonge<.5){float fr=.02+.98*pow(1.-max(dot(n,E),0.),5.);\n#ifdef FOND\nvec2 q=gl_FragCoord.xy/uRes;float z0=loin(textureLod(uProf,q,0.).r);float ep=max(z0-cz,0.);vec2 dq=(viewMatrix*vec4(n.x,0.,n.z,0.)).xy*vec2(uRes.y/uRes.x,1.)*min(ep,.6)*.55/max(cz*.35,.35);vec2 q2=clamp(q+dq,.002,.998);float z1=loin(textureLod(uProf,q2,0.).r);if(z1<cz){q2=q;z1=z0;}ep=max(z1-cz,0.);vec3 fo;float ab=.004*min(ep,1.);fo.r=textureLod(uFond,q2+dq*ab*8.,0.).r;fo.g=textureLod(uFond,q2,0.).g;fo.b=textureLod(uFond,q2-dq*ab*8.,0.).b;float ch=ep*(1.+.4*max(uSol.y,.3));vec3 T=exp(-K*ch);col=fo*T+teinte*(1.-exp(-(K.g+.35)*ch*1.4));\n' +
    '#else\nfloat ch=(uBas.z-uBas.y)*2.2;col=uSolS*.30*exp(-K*ch)+teinte*.55;\n#endif\nvec3 R=reflect(vers,n);vec3 rf=cielDe(vec3(R.x,abs(R.y)+.02,R.z));\n#ifdef MIROIR\nif(uMirOn>.5){vec4 c=uMirM*vec4(vW,1.);vec2 u=c.xy/c.w+n.xz*.09;vec4 s=textureLod(uMir,clamp(u,.003,.997),0.);rf=mix(rf,s.rgb,s.a);rf+=uSolC*pow(max(dot(R,uSol),0.),700.)*9.;}\n#endif\ncol=mix(col,rf,fr);\n' +
    'for(int i=0;i<4;i++){vec2 d=vLo.xz-uLP[i].xz;col+=uLampC*uLamp*uLP[i].w*(.16*exp(-dot(d,d)*7.)+.012);}\n' +
    'e=clamp(m*1.15,0.,1.);if(e>.02){float gr=vn(vLo.xz*9.+vec2(uTemps*.35,-uTemps*.28))*.6+vn(vLo.xz*23.-uTemps*.5)*.4;float cou=smoothstep(.30,1.05,e+(gr-.5)*.95);float b1=bulles(vLo.xz*72.+g*2.),b2=bulles(vLo.xz*31.+3.+g);float an=max(smoothstep(.10,.0,abs(b2-.30)),smoothstep(.13,.0,abs(b1-.27)))*step(.35,gr+e*.35);vec3 w=blancheur(vers,0.);float lait=cou*cou;col=mix(col,w*.42+teinte*1.1,lait*.62);col=mix(col,w*.85,clamp(cou*an*(.35+.75*gr)+lait*smoothstep(.62,.95,gr+e*.25)*.75,0.,.9));}\n' +
    'float me=smoothstep(uBas.x-.02,uBas.x,r);col=mix(col,col*.75,me*.6);gl_FragColor=vec4(col,1.);\n#ifndef FOND\ngl_FragColor.a=mix(.50,.92,clamp(fr*1.6+e*.6,0.,1.));\n#endif\n}else{vec3 nn=-n;vec3 T=refract(vers,nn,1.333);vec3 R=reflect(vers,nn);vec3 des=teinte*1.3+uSolC*.05;float k=dot(T,T);if(k<.01){col=des*(.8+.5*clamp(-R.y,0.,1.));\n#ifdef FOND\nvec2 q=gl_FragCoord.xy/uRes;col=mix(col,textureLod(uFond,vec2(q.x,clamp(1.-q.y,.01,.99)),3.).rgb*exp(-K*1.2),.45);\n#endif\n' +
    '}else{col=cielDe(T);\n#ifdef FOND\nvec4 c=projectionMatrix*viewMatrix*vec4(vW+T*9.,1.);vec2 u=c.xy/c.w*.5+.5;float ok=step(0.,c.w)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);col=mix(col,textureLod(uFond,clamp(u,.002,.998),0.).rgb,ok*.9);\n#endif\nfloat f=pow(1.-max(dot(T,vec3(0.,1.,0.)),0.),4.);col=mix(col,des,f);}col=mix(col,blancheur(vers,0.)*.8,clamp(m,0.,1.)*.55);col*=exp(-K*length(cameraPosition-vW));gl_FragColor=vec4(col,1.);}' + G_FIN + '}';

  /* caustiques : la grille de la surface est projetée au fond le long du soleil réfracté ; clarté = aire de départ sur aire d'arrivée */
  var V_CAUS = G_ONDES + '\nuniform vec3 uSol;uniform vec4 uBas;varying vec2 vA,vB;\nvoid main(){vec2 x=position.xy*uBas.x*1.06;vec2 g=pente(x);vec3 n=normalize(vec3(-g.x,1.,-g.y));float h=uBas.z-uBas.y;vec3 s=-normalize(vec3(uSol.x,max(uSol.y,.12),uSol.z));vec3 a=refract(s,vec3(0.,1.,0.),.75),b=refract(s,n,.75);vA=x+a.xz/-a.y*h;vB=x+b.xz/-b.y*h;gl_Position=vec4(vB/(uBas.x*1.25),0.,1.);}';
  var F_CAUS = 'varying vec2 vA,vB;void main(){float a=abs(dFdx(vA.x)*dFdy(vA.y)-dFdx(vA.y)*dFdy(vA.x)),b=abs(dFdx(vB.x)*dFdy(vB.y)-dFdx(vB.y)*dFdy(vB.x));gl_FragColor=vec4(vec3(min(a/max(b,1e-9),7.)*.5),1.);}';

  var V_BRUME = G_BRUIT + '\nattribute vec4 aB;uniform float uTemps,uFort;uniform vec2 uVent;varying vec2 vQ;varying float vA,vYl;varying vec3 vW;\nvoid main(){float vie=2.2+1.6*aB.w,t=fract(uTemps/vie+aB.w*7.7),n=floor(uTemps/vie+aB.w*7.7);float s=.22+.75*t;vec3 p=aB.xyz+vec3(uVent.x,0.,uVent.y)*t*vie*.62+vec3(sin(n*3.1+aB.w*40.)*.18,.10*t,cos(n*2.3+aB.w*30.)*.18);vYl=p.y;vec3 c=(modelMatrix*vec4(p,1.)).xyz;vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vW=c+(X*position.x+Y*position.y)*s;vQ=position.xy+vec2(n*.37,0.);vA=uFort*sin(3.1416*t)*(1.-.4*t);vQ=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
  var F_BRUME = G_BRUIT + '\n' + G_CIEL + '\nuniform float uTemps;varying vec2 vQ;varying float vA,vYl;varying vec3 vW;\n' +
    'void main(){float r=length(vQ);if(r>1.)discard;vec3 vers=normalize(vW-cameraPosition);float d=(1.-r*r);d*=d;float n=vn(vW.xy*5.+uTemps*.2)*.6+vn(vW.zy*11.-uTemps*.3)*.4;float a=vA*d*(.35+n)*.045*smoothstep(.4,2.2,length(vW-cameraPosition));vec3 c=blancheur(vers,vYl-uNiv);vec3 s=arcDe(vers);c+=s*1.5;a*=1.+1.1*step(1e-4,dot(s,s));gl_FragColor=vec4(c,a);' + G_FIN + '}';

  /* la pierre et la fonte : grain, ombre de contact, eau qui mouille, sèche et laisse sa trace */
  var G_PIERRE = G_BRUIT + '\nuniform sampler2D uCaus,uMou;uniform vec4 uBas,uVas[3],uMg;uniform vec3 uRf;uniform float uHum,uUs,uPl,uNiv,uCausOn,uTemps;varying vec3 vFl,vFn;float fMou,fSous,fCa,fFilm,fVert,fGr;\n' +
    'float coulure(vec3 p){float a=atan(p.z,p.x),r=length(p.xz),w=0.;for(int i=0;i<3;i++){vec4 v=uVas[i];if(v.x<=0.)continue;float n=v.w>0.?v.w:23.;float k=a*n/6.28318+(v.w>0.?.5*0.:0.);float d=abs(fract(k-(v.w>0.?.5:0.))-.5)*2.;if(p.y<v.y+.03&&p.y>v.y-.75&&r<v.x+.03){float l=smoothstep(.5-.25*vn(vec2(a*n*2.,p.y*7.)),.0,1.-d);w=max(w,l*smoothstep(v.y-.75,v.y-.05,p.y));}if(p.y<v.y&&p.y>v.z&&r<v.x*.99&&vFn.y>-.2)w=1.;}return w;}\n' +
    'float bosse(vec3 p){return KIND;}';
  function habillerPierre(THREE, mat, o, U, defs) {
    var kind = o.genre === 'fonte' ? 'vn3(p*95.)*.0006+vn3(p*260.)*.00025' : o.genre === 'enduit' ? 'vn3(p*60.)*.0010+vn3(p*170.)*.0005' : 'vn3(p*14.)*.0030+vn3(p*55.)*.0011+vn3(p*170.)*.0006-smoothstep(.70,.88,vn3(p*85.))*.0014';
    mat.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { s.uniforms[k] = U[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (o.sol ? 'uniform mat4 uInv;' : '') + 'varying vec3 vFl,vFn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.sol ? 'vFl=(uInv*modelMatrix*vec4(transformed,1.)).xyz;vFn=objectNormal;' : 'vFl=transformed;vFn=objectNormal;'));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + G_PIERRE.replace('KIND', kind))
        .replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb*=vColor.rgb;\n#elif defined(USE_COLOR)\ndiffuseColor.rgb*=vColor;\n#endif\n' + [
          'float fr_=length(vFl.xz),fN=vn3(vFl*3.1),fN2=vn3(vFl*11.),fN3=vn3(vFl*37.);bool dedans=fr_<uBas.x+.03;fSous=dedans&&vFl.y<uNiv+.004?1.:0.;fMou=0.;fFilm=0.;fCa=0.;fVert=0.;fGr=.5*fN2+.5*fN3;',
          o.sol ? '' : 'diffuseColor.rgb*=' + (o.genre === 'fonte' ? '(.86+.28*fN2)' : '(.74+.34*fN+.30*(fN3-.35))') + ';',
          'vec4 eM=texture2D(uMou,(vFl.xz-uMg.x)*uMg.y);if(!dedans&&vFn.y>.3&&vFl.y<uBas.w+.2){fMou=smoothstep(.02,.30,eM.r+(fN3-.5)*.10);fFilm=smoothstep(.45,1.0,eM.r+(fN2-.5)*.5);}if(!dedans&&vFn.y<=.3&&vFl.y<uBas.w+.2)fMou=max(fMou,smoothstep(.10,.5,texture2D(uMou,(vFl.xz*(1.+.03)-uMg.x)*uMg.y).r)*.8*smoothstep(.0,.6,fN2+.2));',
          'if(dedans){float hs=vFl.y-uNiv;fMou=max(fMou,(1.-smoothstep(.02+.06*fN2,.10+.16*fN,hs))*step(.01,uNiv-uBas.y));' + (o.sol ? '' : 'float c=coulure(vFl);fMou=max(fMou,c*uHum);fMou=max(fMou,uHum*smoothstep(1.15,.25,hs+fN*.45)*(vFn.y>-.3?1.:.6));') + '}',
          'fMou=max(fMou,uPl*smoothstep(-.5,.2,vFn.y+(fN2-.5)*.6));fFilm=max(fFilm,uPl*smoothstep(.8,1.,vFn.y)*smoothstep(.55,.75,fN));fFilm=max(fFilm,uHum*fMou*' + (o.genre === 'fonte' ? '.75' : '.0') + ');',
          o.herbe ? 'fFilm=0.;fMou*=.55;' : '',
          o.sol ? '' : 'float bande=dedans?exp(-pow((vFl.y-uNiv-.015)/.045,2.)):0.;fCa=uUs*clamp(bande*(.35+.9*fN3)+' + (o.genre === 'fonte' ? 'coulure(vFl)*.55*smoothstep(.35,.75,fN3+.15)' : '0.') + ',0.,1.);fVert=uUs*smoothstep(.42,.80,fN*.55+fN2*.45+(.24-.16*vFn.z)+(vFn.y>.5?.05:0.)-smoothstep(.15,.9,vFl.y-uNiv)*.5)*' + (o.genre === 'fonte' ? '.35' : '.85') + ';',
          o.genre === 'fonte' ? 'float ro=uUs*smoothstep(.62,.86,fN2*.5+fN*.35+fN3*.28);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.062,.025),ro*.55);' : '',
          'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.105,.032)*(.6+fN3),fVert);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.54,.49),fCa*.62);',
          'diffuseColor.rgb*=mix(1.,' + (o.genre === 'fonte' ? '.72' : '.46') + ',fMou*(1.-fSous*.35));'].join('\n'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(' + (o.genre === 'fonte' ? '.20' : '.38') + ',.06,fFilm),fMou*(1.-fSous));roughnessFactor=mix(roughnessFactor,.85,max(fCa,fVert)*(1.-fMou*.7));')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.sol ? '' : '{float dd=length(vViewPosition);float kb=smoothstep(14.,2.,dd)*(1.-.8*fFilm);if(kb>.01){float b0=bosse(vFl);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float bx=dFdx(b0),by=dFdy(b0);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 gr=sign(de)*(bx*r1+by*r2);normal=normalize(mix(normal,normalize(abs(de)*normal-gr),kb));}}') + (o.sol ? 'normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),fFilm*.9));' : ''))
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#ifdef USE_COLOR_ALPHA\n{float ao=mix(.12,1.,vColor.a);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.75,1.,vColor.a);}\n#endif\nif(fSous>.5){float c=1.;if(uCausOn>.01){vec2 x=vFl.xz+uRf.xz/max(-uRf.y,.2)*(vFl.y-uBas.y);c=mix(1.,max(.45,texture2D(uCaus,x/(uBas.x*1.25)*.5+.5).r*2.),uCausOn);}reflectedLight.directDiffuse*=c;reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=.15;}');
    };
    mat.customProgramCacheKey = function () { return 'kwfontaine-' + o.genre + (o.sol ? '-sol' : '') + (o.herbe ? '-herbe' : ''); }; return mat;
  }
  var MATS = { FONTE: { c: [0.040, 0.050, 0.046], r: 0.46, genre: 'fonte' }, ENFANTS: { c: [0.34, 0.345, 0.32], r: 0.62, genre: 'fonte' }, BASALTE: { c: [0.235, 0.205, 0.175], r: 0.9, genre: 'pierre' }, MARGELLE: { c: [0.30, 0.268, 0.232], r: 0.86, genre: 'pierre' }, ENDUIT: { c: [0.23, 0.29, 0.28], r: 0.85, genre: 'enduit' }, SOCLE: { c: [0.33, 0.255, 0.19], r: 0.9, genre: 'pierre' }, PAVE: { c: [0.27, 0.135, 0.095], r: 0.93, genre: 'pierre' }, JOINT: { c: [0.20, 0.18, 0.155], r: 0.95, genre: 'pierre' }, LAITON: { c: [0.42, 0.30, 0.12], r: 0.35, genre: 'fonte', m: 0.9 } };
  var CONTEXTE = null;
  function installer(c) { CONTEXTE = c; return API; }
  function brancher(fx) { if (fx) fx.fontaine = { creer: creer, simulation: simulation, plans: plans, plan: plan }; return API; }

  function creer(o) {
    o = Object.assign({}, CONTEXTE || {}, o || {}); if (!voulu()) return null;
    var T = o.THREE, scene = o.scene, q = o.leger ? 0 : o.qualite == null ? 1 : o.qualite, L = !!o.leger, P = plan(o.type), i, j, k;
    var S = simulation({ type: o.type, debit: o.debit, hauteur: o.hauteur, memoire: L ? 90 : [110, 130, 150][q], secteurs: P.vasques.length ? (L ? 16 : [24, 32, 40][q]) : 0, grille: L ? 48 : [80, 112, 144][q], eclats: L ? 0 : [140, 320, 600][q], marche: o.marche });
    var N = S.N, B = P.bassin, gr = new T.Group(), eau = new T.Group(), g3 = o.modele || null; gr.name = 'fontaine-' + (o.type || 'saint-pierre'); eau.name = 'eau'; gr.add(eau); if (o.position) gr.position.fromArray(o.position); if (o.tour) gr.rotation.y = o.tour; if (scene) scene.add(gr);
    var fond = q > 0 && o.fond !== false, V3 = T.Vector3, V4 = T.Vector4, lignesMax = S.lignes + 24;
    function tex(w, h, t, type, fil) { var a = type === T.HalfFloatType ? new Uint16Array(w * h * t) : new Float32Array(w * h * t), x = new T.DataTexture(a, w, h, t === 4 ? T.RGBAFormat : T.RGFormat, type); x.minFilter = x.magFilter = fil || T.NearestFilter; x.needsUpdate = true; return x; }
    var tP = tex(N, lignesMax, 4, T.FloatType), tV = tex(N, lignesMax, 4, T.FloatType), tR = tex(1, lignesMax, 4, T.FloatType), W = S.ondes, tO = tex(W.n, W.n, 2, T.HalfFloatType, T.LinearFilter), M = S.mouille, tM = tex(M.n, M.n, 2, T.HalfFloatType, T.LinearFilter);
    var U = { uP: { value: tP }, uV: { value: tV }, uR: { value: tR }, uTete: { value: 0 }, uCompte: { value: 0 }, uPix: { value: 0.001 }, uFlou: { value: 1 / 130 }, uTemps: { value: 0 }, uSol: { value: new V3(0.4, 0.8, 0.4).normalize() }, uSolC: { value: new T.Color(1, 0.95, 0.85) }, uHaut: { value: new T.Color(0.25, 0.45, 0.8) }, uHor: { value: new T.Color(0.7, 0.8, 0.9) }, uSolS: { value: new T.Color(0.16, 0.2, 0.1) }, uLampC: { value: new T.Color(1, 0.78, 0.45) }, uLamp: { value: 0 }, uNiv: { value: B.niveau },
      uFond: { value: null }, uProf: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uNF: { value: new T.Vector2(0.1, 100) }, uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uMirOn: { value: 0 }, uTrouble: { value: 0.06 }, uPlonge: { value: 0 }, uOnde: { value: tO }, uGr: { value: new V4(W.x0, 1 / (W.n * W.dx), W.dx, 0) }, uAgit: { value: 0.05 }, uBas: { value: new V4(B.r, B.fond, B.niveau, B.bord) }, uCaus: { value: null }, uCausOn: { value: 0 }, uMou: { value: tM }, uMg: { value: new V4(M.x0, 1 / (M.n * M.dx), 0, 0) }, uRf: { value: new V3(0, -1, 0) },
      uHum: { value: 0 }, uUs: { value: o.usure == null ? 0.45 : o.usure }, uPl: { value: 0 }, uVas: { value: [0, 1, 2].map(function (v) { var a = P.vasques[v]; return new V4(a ? a.rb : 0, a ? (a.trous.n ? a.trous.y : a.bord) : 0, a ? a.fond - 0.02 : 0, a ? a.trous.n : 0); }) }, uVent: { value: new T.Vector2() }, uFort: { value: 0 }, uArc: { value: 0 }, uLP: { value: [0, 1, 2, 3].map(function (v) { var a = v * PI / 2 + PI / 4; return new V4(Math.cos(a) * mel(B.coeur, B.r, 0.55), B.fond + 0.06, Math.sin(a) * mel(B.coeur, B.r, 0.55), 1); }) }, uInv: { value: new T.Matrix4() } };
    var defs = { MEM: N }; if (fond) defs.FOND = 1; if (q >= 2 && o.miroir !== false) defs.MIROIR = 1;
    function nuance(v, f, x) { return new T.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U), vertexShader: v, fragmentShader: f, defines: Object.assign({}, defs, x && x.def), transparent: true, depthWrite: false, side: T.DoubleSide }, x && x.mat)); }
    var boule = new T.Sphere(new V3(0, P.haut / 2, 0), Math.max(7, P.haut));
    function maille(geo, mat, ordre) { geo.boundingSphere = boule; var m = new T.Mesh(geo, mat); m.renderOrder = ordre; m.matrixAutoUpdate = false; eau.add(m); return m; }
    var mRuban = nuance(V_RUBAN, F_RUBAN), mGoutte = nuance(V_GOUTTE, F_GOUTTE, { def: { GAIN: '1.35' } }), mLibre = nuance(V_GOUTTE, F_GOUTTE, { def: { LIBRE: 1, GAIN: '2.6' } }), mNappe = nuance(V_NAPPE, F_NAPPE), mBrume = nuance(V_BRUME, F_BRUME), mEau = nuance(V_EAU, F_EAU, { mat: { transparent: !fond, depthWrite: true } }), mVas = nuance(V_EAU, F_EAU, { mat: { transparent: !fond, depthWrite: true } }); delete mVas.defines.MIROIR;
    var ru = null, go = null, na = null, br = null, li = null;
    function monterFlux() {      /* géométries selon les flux (refaites quand on change le nombre de jets) */
      [ru, go, na].forEach(function (m) { if (m) { eau.remove(m); m.geometry.dispose(); } }); ru = go = na = null; var A = [], I = [], n = 0, F = S.flux, D = [], f, kd = L ? 1 : [2, 3, 5][q];
      F.forEach(function (f, l) { if (f.genre === 'nappe') return; for (j = 0; j < N - 1; j++) { A.push(l, j, -1, l, j, 1); if (j < N - 2) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2; } });
      if (n) { var g = new T.BufferGeometry(); g.setAttribute('aR', new T.Float32BufferAttribute(A, 3)); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(I); ru = maille(g, mRuban, 6); }
      F.forEach(function (f, l) { var c = f.genre === 'nappe' ? L ? 1 : kd : f.genre === 'jet' ? kd * 2 : kd; for (j = 1; j < N; j++) for (k = 0; k < c; k++) D.push(l, j, k); });
      var gg = new T.InstancedBufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gg.setIndex([0, 1, 2, 0, 2, 3]); gg.setAttribute('aI', new T.InstancedBufferAttribute(new Float32Array(D), 3)); gg.instanceCount = D.length / 3; go = maille(gg, mGoutte, 7);
      A = []; I = []; n = 0; P.vasques.forEach(function (v0) { var a = S.vasques[v0.id], NS = F.filter(function (f) { return f.vasque === a && f.genre === 'nappe'; }).length; for (k = 0; k <= NS; k++) { var l = a.premier + k % NS, an = F[l].a; for (j = 0; j < N - 1; j++) { A.push(l, j, an); if (k < NS && j < N - 2) { var p = n + j, r = p + N - 1; I.push(p, r, p + 1, r, r + 1, p + 1); } } n += N - 1; } });
      if (n) { var h = new T.BufferGeometry(); h.setAttribute('aR', new T.Float32BufferAttribute(A, 3)); h.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); h.setIndex(I); na = maille(h, mNappe, 5); }
    }
    monterFlux();
    /* éclaboussures libres */
    if (S.eclatsMax) { var gl = new T.InstancedBufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gl.setIndex([0, 1, 2, 0, 2, 3]); var aP = new T.InstancedBufferAttribute(new Float32Array(S.eclatsMax * 4), 4), aV = new T.InstancedBufferAttribute(new Float32Array(S.eclatsMax * 4), 4); aP.setUsage(T.DynamicDrawUsage); aV.setUsage(T.DynamicDrawUsage); gl.setAttribute('aP', aP); gl.setAttribute('aV', aV); gl.instanceCount = 0; li = maille(gl, mLibre, 8); li.userData = { P: aP, V: aV }; }
    /* la surface du bassin : anneaux de plus en plus serrés vers le bord */
    var nr = L ? 10 : [22, 36, 52][q], nt = L ? 40 : [80, 120, 168][q], pe = [], ie = []; for (i = 0; i <= nr; i++) for (j = 0; j < nt; j++) { var rr = mel(B.coeur * 0.72, B.r + 0.012, i / nr), aa = j * PI2 / nt; pe.push(rr * Math.cos(aa), 0, rr * Math.sin(aa)); if (i < nr) { var a0 = i * nt + j, a1 = i * nt + (j + 1) % nt; ie.push(a0, a1, a0 + nt, a1, a1 + nt, a0 + nt); } }
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pe, 3)); ge.setIndex(ie); var surf = maille(ge, mEau, 4); surf.matrixAutoUpdate = true;
    /* l'eau des vasques : un petit disque calme */
    var disques = P.vasques.map(function (v0) { var c = new T.CircleGeometry(v0.r * 0.99, L ? 20 : 48); c.rotateX(-PI / 2); var pm = c.attributes.position; for (i = 0; i < pm.count; i++) pm.setX(i, pm.getX(i)); var m = maille(c, mVas, 3); m.matrixAutoUpdate = true; m.userData.id = v0.id; m.scale.set(1, 1, 1); return m; });
    if (!L && q > 0) { var bb = [], cb = [0, 26, 44][q], gb = new T.InstancedBufferGeometry(); for (i = 0; i < cb; i++) { var u = (i + 0.5) / cb, ab = i * 2.39996, src = P.vasques.length && i % 3 ? P.vasques[P.vasques.length - 1] : null, rb = src ? src.rb * (1.0 + 0.25 * ((i * 0.618) % 1)) : 0.35 * Math.sqrt(u); bb.push(rb * Math.cos(ab), src ? B.niveau + 0.10 + 0.55 * ((i * 0.38) % 1) : B.niveau + 0.12 + 1.2 * ((i * 0.38) % 1), rb * Math.sin(ab), (i * 0.618) % 1); } gb.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gb.setIndex([0, 1, 2, 0, 2, 3]); gb.setAttribute('aB', new T.InstancedBufferAttribute(new Float32Array(bb), 4)); gb.instanceCount = cb; br = maille(gb, mBrume, 9); }
    /* lampes sous l'eau */
    var lampes = []; if (!L && o.lampes !== false) for (i = 0; i < (q > 1 ? 4 : 2); i++) { var pl = new T.SpotLight(0xffc27a, 0, 9, 1.4, 0.35, 1.5), lp = U.uLP.value[q > 1 ? i : i * 2]; pl.position.set(lp.x, B.fond + 0.10, lp.z); pl.target.position.set(lp.x * 0.7, 4, lp.z * 0.7); gr.add(pl, pl.target); if (q > 1) { var pf = new T.PointLight(0xffc27a, 0, 1.7, 1.2); pf.position.set(lp.x * 0.93, B.fond + 0.22, lp.z * 0.93); gr.add(pf); lampes.push(pf); } /* vers le haut : la lumière ne traverse pas le mur du bassin */ lampes.push(pl); }
    /* caustiques */
    var caus = null; if (!L && q > 0) { var cs = new T.Scene(), cc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), pg = new T.PlaneGeometry(2, 2, [0, 150, 230][q], [0, 150, 230][q]); var cm = new T.Mesh(pg, new T.ShaderMaterial({ uniforms: Object.assign({}, U), vertexShader: V_CAUS, fragmentShader: F_CAUS, side: T.DoubleSide, depthTest: false, depthWrite: false })); cm.frustumCulled = false; cs.add(cm); caus = { scene: cs, cam: cc, rt: new T.WebGLRenderTarget([0, 384, 640][q], [0, 384, 640][q], { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), clair: new T.Color(0.5, 0.5, 0.5) }; U.uCaus.value = caus.rt.texture; }
    var rtF = null, rtM = null, camM = null, plan3 = null; if (fond) { rtF = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, samples: 0 }); rtF.depthTexture = new T.DepthTexture(4, 4); U.uFond.value = rtF.texture; U.uProf.value = rtF.depthTexture; }
    if (defs.MIROIR) { rtM = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType }); camM = new T.PerspectiveCamera(); plan3 = new T.Plane(); U.uMir.value = rtM.texture; }
    var mats = {}, sols = [], pret, compte = 0, humide = 0, mPl = 0, demi = 0;
    function deplier(m) {      /* un modèle rangé sur 16 bits porte son échelle dans le nœud : on remet les mètres dans la forme, tout le calcul se fait dans le repère de la fontaine */
      m.updateMatrix(); var g = m.geometry, p = g.attributes.position; if (g.userData.kwMetres) return; if (p.array instanceof Float32Array && m.matrix.equals(new T.Matrix4())) return; var a = new Float32Array(p.count * 3), v = new V3(), n = g.attributes.normal, b = n && new Float32Array(n.count * 3), nm = new T.Matrix3().getNormalMatrix(m.matrix); for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(a, i * 3); if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(b, i * 3); } g = g.clone(); g.setAttribute('position', new T.BufferAttribute(a, 3)); if (n) g.setAttribute('normal', new T.BufferAttribute(b, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.kwMetres = true; m.geometry = g; m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); }
    function habiller(r) { r.traverse(function (m) { if (!m.isMesh) return; deplier(m); var n = String(m.material && m.material.name || m.name).split('.')[0].replace(/_\d+$/, ''), d = MATS[n], c0 = m.material && m.material.color; m.castShadow = n !== 'JOINT' && n !== 'PAVE' && n !== 'ENDUIT'; m.receiveShadow = true; if (!d && !/^[FP]-/.test(n)) { m.material = m.material.clone(); m.material.envMapIntensity = 1; if (m.geometry.attributes.color) m.material.vertexColors = true; return; } if (!d) { d = { c: [c0.r, c0.g, c0.b], r: n[0] === 'F' ? 0.46 : 0.88, genre: n[0] === 'F' ? 'fonte' : 'pierre' }; }
      if (!mats[n]) { var x = new T.MeshStandardMaterial({ color: new T.Color(d.c[0], d.c[1], d.c[2]), roughness: d.r, metalness: d.m || 0, vertexColors: !!m.geometry.attributes.color }); x.name = n; mats[n] = habillerPierre(T, x, d, U); } m.material = mats[n]; }); gr.add(r); return r; }
    if (g3) pret = Promise.resolve(habiller(g3)); else if (o.GLTFLoader && o.base != null) pret = new o.GLTFLoader().loadAsync(o.base + P.modele + (L ? '-loin' : '') + '.glb').then(function (r) { return habiller(r.scene); }).catch(function (e) { console.warn('KwFX Fontaine : modèle non chargé', e); return null; }); else pret = Promise.resolve(null);
    var half = T.DataUtils.toHalfFloat;
    function ecrire() {
      tP.image.data.set(S.P); tV.image.data.set(S.V); var R_ = tR.image.data, F = S.flux; for (i = 0; i < F.length; i++) { var f = F[i], na_ = f.genre === 'nappe', reg = na_ ? f.vasque.regime : ''; R_[i * 4] = f.dg || 0.003; R_[i * 4 + 1] = na_ ? 1 : 0; R_[i * 4 + 2] = na_ ? (reg === 'colle' ? 0.05 : reg === 'filets' ? 0.55 : 1) : borne(0.35 + f.q * 9000, 0, 1); R_[i * 4 + 3] = na_ ? PI2 * f.vasque.rb / f.n : f.v; }
      tP.needsUpdate = tV.needsUpdate = tR.needsUpdate = true; var a = tO.image.data, h = W.h, m = W.mousse, n = W.n * W.n; for (i = 0; i < n; i++) { a[i * 2] = half(h[i]); a[i * 2 + 1] = half(m[i]); } tO.needsUpdate = true;
      if ((demi++ & 7) === 0) { var b = tM.image.data, e = M.eau; for (i = 0; i < e.length; i++) b[i * 2] = half(Math.min(9, e[i] * 1000)); tM.needsUpdate = true; }
      if (li) { var e2 = S.eclats, c = e2.length / 9, p = li.userData.P.array, v = li.userData.V.array; for (i = 0; i < c; i++) { p[i * 4] = e2[i * 9]; p[i * 4 + 1] = e2[i * 9 + 1]; p[i * 4 + 2] = e2[i * 9 + 2]; p[i * 4 + 3] = e2[i * 9 + 6]; v[i * 4] = e2[i * 9 + 3]; v[i * 4 + 1] = e2[i * 9 + 4]; v[i * 4 + 2] = e2[i * 9 + 5]; v[i * 4 + 3] = (i * 0.618) % 1; } li.geometry.instanceCount = c; li.userData.P.needsUpdate = li.userData.V.needsUpdate = true; }
    }
    var A = { version: VERSION, groupe: gr, eau: eau, simulation: S, plan: P, qualite: q, leger: L, uniformes: U, matieres: mats, pret: null,
      regler: function (r) { var nb = S.lignes; S.regler(r); if (S.lignes !== nb || (r.nombre !== undefined)) monterFlux(); if (r.usure != null) U.uUs.value = r.usure; if (r.trouble != null) U.uTrouble.value = r.trouble; if (r.lampes != null) { U.uLamp.value = r.lampes; lampes.forEach(function (l) { l.intensity = r.lampes * 6; }); } return A; },
      /* la lumière de la scène : direction vers le soleil, couleurs en lumière linéaire (celle qu'une feuille blanche renvoie) */
      lumiere: function (l) { if (l.direction) U.uSol.value.fromArray(l.direction).normalize(); if (l.couleur) U.uSolC.value.fromArray(l.couleur); if (l.ciel) U.uHaut.value.fromArray(l.ciel); if (l.horizon) U.uHor.value.fromArray(l.horizon); if (l.sol) U.uSolS.value.fromArray(l.sol); var s = U.uSol.value, d = Math.max(s.y, 0.12), n = Math.hypot(s.x, d, s.z), x = -s.x / n * 0.75, z = -s.z / n * 0.75; U.uRf.value.set(x, -Math.sqrt(Math.max(0.1, 1 - x * x - z * z)), z); A.direct = l.direct == null ? 1 : l.direct; return A; },
      marche: function () { S.marche(); return A; }, arret: function () { S.arret(); return A; },
      mouillable: function (mat, p) { sols.push(mat); return habillerPierre(T, mat, { genre: 'pierre', sol: true, herbe: p && p.herbe }, U); },
      /* dt : temps de l'eau (ralenti compris) ; vrai : temps vécu, pour le séchage */
      maj: function (dt) {
        var E = S.etat; if (dt > 0) { S.avancer(Math.min(dt, 0.1)); compte = E.compte || 0; U.uTemps.value = (U.uTemps.value + dt) % 3600; }
        var u = S.puissance(), se = E.sechage / 3600; humide = u > 0.05 ? Math.min(1, humide + dt * 0.35 * u) : Math.max(0, humide - dt * se / 0.12); mPl = E.pluie > 0 ? Math.min(1, mPl + dt * E.pluie * 0.02) : Math.max(0, mPl - dt * se / 0.12); U.uHum.value = humide; U.uPl.value = mPl; U.uTete.value = E.tete; U.uCompte.value = (E.lances || 0) % 4096; U.uNiv.value = S.bassin.y; U.uBas.value.z = S.bassin.y; var ve = Math.hypot(E.vent[0], E.vent[1]); U.uAgit.value = 0.018 + 0.075 * u * borne(E.debit * 1000 / 3, 0.2, 1.6) + 0.010 * ve + (E.pluie > 0 ? 0.05 : 0); U.uVent.value.set(E.vent[0], E.vent[1]); U.uFort.value = u * borne(E.debit * 1000 / 3, 0.15, 2) * (1 + 0.12 * ve); U.uArc.value = (A.direct == null ? 1 : A.direct) * (U.uSol.value.y > 0.02 && U.uSol.value.y < Math.sin(42 * PI / 180) ? 1 : 0) * borne(u * E.debit * 900, 0, 1);
        surf.position.y = S.bassin.y; surf.updateMatrix(); disques.forEach(function (d) { var v = S.vasques[d.userData.id]; d.position.y = Math.max(v.y, v.fond + 0.002); d.visible = v.y > v.fond + 0.003; d.updateMatrix(); }); ecrire(); return A; },
      /* à appeler juste avant le dessin : l'image de ce qui est derrière l'eau, le miroir et les caustiques */
      preparer: function (renderer, sc, cam) {
        var ta = renderer.getDrawingBufferSize(new T.Vector2()), rt0 = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping, vx = eau.visible; U.uRes.value.copy(ta); if (o.resolution) U.uRes.value.set(o.resolution()[0], o.resolution()[1]); U.uPix.value = 2 * Math.tan(cam.fov * PI / 360) / ta.y; U.uNF.value.set(cam.near, cam.far); gr.updateMatrixWorld(true); eau.updateMatrixWorld(true); U.uInv.value.copy(gr.matrixWorld).invert();
        var lo = gr.worldToLocal(cam.position.clone()), rl = Math.hypot(lo.x, lo.z); U.uPlonge.value = lo.y < S.bassin.y && rl < B.r ? 1 : 0;
        if (caus) { var on = (A.direct == null ? 1 : A.direct) * borne((U.uSol.value.y - 0.06) * 5, 0, 1); U.uCausOn.value = on; if (on > 0.01) { var cc0 = renderer.getClearColor(new T.Color()), ca0 = renderer.getClearAlpha(); renderer.setRenderTarget(caus.rt); renderer.setClearColor(caus.clair, 1); renderer.clear(); var ac = renderer.autoClear; renderer.autoClear = false; renderer.render(caus.scene, caus.cam); renderer.autoClear = ac; renderer.setClearColor(cc0, ca0); } }
        if (fond || rtM) { eau.visible = false; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; var cpl = renderer.clippingPlanes;
          if (rtM && U.uPlonge.value < 0.5 && rl < 30) { var y = gr.position.y + S.bassin.y, w = Math.round(ta.x * 0.5), h = Math.round(ta.y * 0.5); if (rtM.width !== w || rtM.height !== h) rtM.setSize(w, h); cam.updateMatrixWorld(); camM.matrixAutoUpdate = false; camM.matrixWorldAutoUpdate = false; camM.projectionMatrix.copy(cam.projectionMatrix); camM.near = cam.near; camM.far = cam.far; var mi = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), fl = new T.Matrix4().makeScale(1, -1, 1); camM.matrixWorld.copy(mi).multiply(cam.matrixWorld).multiply(fl); camM.matrixWorldInverse.copy(camM.matrixWorld).invert(); camM.projectionMatrixInverse.copy(cam.projectionMatrixInverse); U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camM.projectionMatrix).multiply(camM.matrixWorldInverse); plan3.set(new V3(0, 1, 0), -y - 0.002); renderer.clippingPlanes = [plan3]; renderer.setRenderTarget(rtM); renderer.clear(); renderer.render(sc, camM); renderer.clippingPlanes = cpl; U.uMirOn.value = 1; } else U.uMirOn.value = 0;
          if (fond) { var e = q > 1 ? 0.8 : 0.55, fw = Math.max(8, Math.round(ta.x * e)), fh = Math.max(8, Math.round(ta.y * e)); if (rtF.width !== fw || rtF.height !== fh) rtF.setSize(fw, fh); renderer.setRenderTarget(rtF); renderer.clear(); renderer.render(sc, cam); }
          eau.visible = vx; renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; }
        renderer.setRenderTarget(rt0); return A; },
      /* la caméra ne traverse ni la pierre, ni la fonte, ni le sol */
      camera: function (p, m) { m = m || 0.09; var l = gr.worldToLocal(p.clone()), r = Math.hypot(l.x, l.z), x, an = r > 1e-6 ? [l.x / r, l.z / r] : [1, 0], v, pr = coupeDe(P); if (l.y < B.fond + m && r < B.r + 0.1) l.y = B.fond + m; if (r > B.r - m && r < B.margelle + m && l.y < B.bord + m) { if (l.y > B.bord - 0.12) l.y = B.bord + m; else r = r < (B.r + B.margelle) / 2 ? B.r - m : B.margelle + m; } if (r >= B.margelle && l.y < 0.1 + m) l.y = 0.1 + m; if (r <= B.r && l.y < B.fond + m) l.y = B.fond + m; x = pr(l.y); if (x > 0 && r < x + m) r = x + m; P.vasques.forEach(function (a) { if (r < a.rb + m && l.y < a.bord + m && l.y > a.fond - 0.22) { v = l.y > a.fond + 0.02; if (v) l.y = a.bord + m; else l.y = Math.min(l.y, profilY(a, r) - m); } }); l.x = an[0] * r; l.z = an[1] * r; p.copy(gr.localToWorld(l)); return p; },
      /* une autre fontaine identique, presque gratuite : même calcul, même eau, autre place */
      copier: function (c) { var g = gr.clone(true); if (c.position) g.position.fromArray(c.position); if (c.tour != null) g.rotation.y = c.tour; if (scene) scene.add(g); return g; },
      etat: function () { return Object.assign({ qualite: q, leger: L, mouille: humide, flux: S.lignes, memoire: N }, S.mesures()); },
      liberer: function () { gr.removeFromParent(); [tP, tV, tR, tO, tM].forEach(function (t) { t.dispose(); }); if (rtF) rtF.dispose(); if (rtM) rtM.dispose(); if (caus) caus.rt.dispose(); gr.traverse(function (m) { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); } };
    A.pret = pret.then(function () { return A; }); A.maj(0); return A;
  }
  function profilY(a, r) { var p = a.profil, i; for (i = 1; i < p.length; i++) if (p[i][0] <= r && p[i - 1][0] >= r) return mel(p[i - 1][1], p[i][1], (p[i - 1][0] - r) / Math.max(1e-6, p[i - 1][0] - p[i][0])); return a.fond - 0.2; }
  function coupeDe(P) { return function (y) { var x = 0; P.vasques.forEach(function (a) { var p = a.profil, i; for (i = 1; i < p.length; i++) if (y <= p[i - 1][1] && y >= p[i][1]) x = Math.max(x, mel(p[i - 1][0], p[i][0], (p[i - 1][1] - y) / Math.max(1e-6, p[i - 1][1] - p[i][1]))); }); (P.corps || []).forEach(function (c) { if (y >= c[1] && y <= c[2]) x = Math.max(x, c[0]); }); return x; }; }
  var SAVOIR = {
    sujet: 'fontaines : jet, nappe, vasques percées, bassin, pierre mouillée', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-fontaine.js',
    resume: 'L\'eau d\'une fontaine calculée paquet par paquet (jet, rupture en gouttes, vasques qui se vident par leurs trous ou débordent en filets puis en nappe, bassin au volume conservé, ronds, vent, séchage), puis dessinée en three.js. fx.fontaine.creer({ type, debit, position }).',
    quand: ['place, jardin ou cour avec une fontaine', 'jet d\'eau', 'eau qui déborde d\'un rebord', 'pierre qui se mouille et sèche'],
    regles: [
      'Le débit décide de l\'aspect : faible, l\'eau colle au rebord ; moyen, elle tombe en filets ; fort, en nappe. Ne pas choisir l\'aspect à la main.',
      'Un type de fontaine n\'entre que s\'il existe à La Réunion ; ce qui n\'est pas mesuré est écrit « estimé ».',
      'Appeler f.maj(dt), puis f.preparer(renderer, scene, camera) juste avant le dessin ; avec KwFX Chaîne, sol: false et taa: false.',
      'Dans une ville : creer({ leger: true }), puis f.copier({ position }) pour les autres, qui ne coûtent presque aucun calcul.',
      'Une seule météo : donner à f.regler le vent (m/s) et la pluie (mm/h) de KwFX_METEO.',
      'L\'arc-en-ciel ne se voit que dos au soleil, quand il est plus bas que 42 degrés et que des gouttes sont à cet endroit.' ] };
  var API = { version: VERSION, voulu: voulu, sortie: sortie, hauteurDe: hauteurDe, creer: creer, installer: installer, brancher: brancher, habiller: habillerPierre, matieres: MATS, bars: bars, weber: weber, reynolds: reynolds, rupture: rupture, onduleTous: onduleTous, goutteDe: goutteDe, trainee: trainee, frein: frein, chuteLimite: chuteLimite, trou: trou, seuil: seuil, nappe: nappe, ecartFilets: ecartFilets, dechire: dechire, impact: impact, vitesseRond: vitesseRond, sechage: sechage, son: son, arc: arc, jet: jet, ondes: ondes, plans: plans, plan: plan, simulation: simulation, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; global.KwFX_FONTAINE = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
