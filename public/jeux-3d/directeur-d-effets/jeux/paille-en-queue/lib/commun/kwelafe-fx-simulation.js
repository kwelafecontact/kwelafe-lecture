/*! KwFX Simulation 1.0 (22 décembre 2026) : La Réunion entière, un vrai jour rejoué heure par heure.
 *
 *  Comme KwFX_LAVE, KwFX_HOULE et KwFX_METEO_ILE, deux parties :
 *  1. le calcul (sans image, testable sous Node) : un cyclone suit sa vraie trajectoire (Météo-France La Réunion) ; son vent tourne autour
 *     de l'œil et passe sur le vrai relief ; la pluie se renforce sur les pentes au vent ; l'eau descend dans les bassins
 *     versants ; les radiers ferment, les talus glissent, le courant se coupe, commune par commune. Une éruption suit sa vraie chronologie ;
 *  2. le rendu three.js (creer) : il s'ajoute à celui de KwFX_METEO_ILE (relief, mer, nuages en volume). L'image ne décide de rien.
 *
 *    const S = KwFX_SIMULATION.simulation({ relief: R, hydro, crues, routes, communes });   // R : KwFX_METEO_ILE.relief(KW_RELIEF_ILE)
 *    S.choisir('belal');                 // calcule toute l'histoire, heure par heure (une à deux secondes)
 *    S.aller(34.5);                      // l'île à cette heure-là : on peut avancer, reculer, sauter
 *    S.etat();                           // { heure, alerte, oeil, pluieIle, rafaleMax, sansCourant, routesFermees, ... }
 *    S.controle();                       // le calcul à côté des mesures, station par station
 *
 *  Les trajectoires, les pluies et les rafales mesurées sont des SOURCES (voir EPISODES). Le modèle, lui, est un calcul simplifié :
 *  ce n'est pas un outil de prévision. */
(function (global) {
  'use strict';
  var VERSION = '1.0', RAD = Math.PI / 180, NOEUD = 0.514444, MILLE = 1852;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function bili(z, l, h, x, y) { x = borne(x, 0, l - 1.001); y = borne(y, 0, h - 1.001); var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * l + x0; return (z[i] * (1 - fx) + z[i + 1] * fx) * (1 - fy) + (z[i + l] * (1 - fx) + z[i + l + 1] * fx) * fy; }

  /* ============ 1. Où l'on est : latitude et longitude vers la carte ============ */
  /* la carte du Studio : 17 × 16 tuiles du zoom 13 à partir de la tuile (5351, 4580) ; u et v vont de 0 à 1, v vers le sud */
  function versUV(lat, lon) { var n = 8192; return [((lon + 180) / 360 * n - 5351) / 17, ((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2 * n - 4580) / 16]; }

  /* ============ 2. Le cyclone ============ */
  /* Points de passage : [heures depuis le début de l'épisode, latitude, longitude, vent moyen (nœuds), pression (hPa), rayon des vents les plus forts
   * (milles marins), rayon moyen des vents de 34 nœuds (milles marins)]. Entre deux points, une courbe régulière. */
  function trajectoire(pts) {
    var n = pts.length, m = [], i, c;
    for (i = 0; i < n; i++) { m[i] = []; for (c = 1; c < 7; c++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; m[i][c] = (b[c] - a[c]) / ((b[0] - a[0]) || 1); } }
    return function (t) {
      var i = 0; t = borne(t, pts[0][0], pts[n - 1][0]); while (i < n - 2 && t > pts[i + 1][0]) i++;
      var p = pts[i], q = pts[i + 1], H = q[0] - p[0], s = (t - p[0]) / H, r = [t], s2 = s * s, s3 = s2 * s, c;
      for (c = 1; c < 7; c++) r[c] = c < 3 ? (2 * s3 - 3 * s2 + 1) * p[c] + (s3 - 2 * s2 + s) * H * m[i][c] + (3 * s2 - 2 * s3) * q[c] + (s3 - s2) * H * m[i + 1][c] : mix(p[c], q[c], s);
      var ds = 1 / H, d1 = (6 * s2 - 6 * s) * ds, d2 = (3 * s2 - 4 * s + 1), d3 = -d1, d4 = (3 * s2 - 2 * s);
      var vlat = d1 * p[1] + d2 * m[i][1] + d3 * q[1] + d4 * m[i + 1][1], vlon = d1 * p[2] + d2 * m[i][2] + d3 * q[2] + d4 * m[i + 1][2];   /* degrés par heure */
      return { t: t, lat: r[1], lon: r[2], vmax: r[3] * NOEUD, pression: r[4], rmw: Math.max(12, r[5]) * MILLE, r34: Math.max(60, r[6]) * MILLE, vx: vlon * 111200 * Math.cos(r[1] * RAD) / 3600, vy: -vlat * 111200 / 3600 };
    };
  }
  /* Le profil du vent : il monte jusqu'au mur de l'œil, puis baisse en puissance de la distance, de façon à valoir 34 nœuds à la distance observée. */
  function profil(c, r) {
    var x = borne(Math.log(34 * NOEUD / Math.max(c.vmax, 17.6)) / Math.log(c.rmw / Math.max(c.r34, c.rmw * 1.5)), 0.3, 0.8);
    return r < c.rmw ? c.vmax * Math.pow(r / c.rmw, 1.1) : c.vmax * Math.pow(c.rmw / r, x);
  }
  /* La pluie que porte le cyclone au-dessus de la mer, en mm/h, selon la distance à l'œil : profil R-CLIPER (Tuleya, DeMaria et Kuligowski, 2007),
   * tiré de milliers de mesures par satellite ; l'œil lui-même est sec. */
  function pluieLarge(c, r) {
    var U = 1 + (c.vmax / NOEUD - 35) / 33, T0 = Math.max(0, -1.10 + 3.96 * U), Tm = Math.max(0.5, -1.60 + 4.80 * U), rm = Math.max(18, 64.5 - 13 * U) * 1000, re = Math.max(70, 150 - 16 * U) * 1000;
    var p = r < rm ? T0 + (Tm - T0) * r / rm : Tm * Math.exp(-(r - rm) / re);
    return p * 25.4 / 24 * lisse(0.22, 0.85, r / c.rmw);
  }

  /* --- transformée de Fourier rapide, 2D, sur une grille carrée puissance de deux --- */
  function fourier(N) {
    var bits = Math.round(Math.log(N) / Math.LN2), rev = new Uint32Array(N), C = new Float64Array(N / 2), Sn = new Float64Array(N / 2), i, b, lr = new Float64Array(N), li = new Float64Array(N);
    for (i = 0; i < N; i++) { var r = 0; for (b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    for (i = 0; i < N / 2; i++) { C[i] = Math.cos(2 * Math.PI * i / N); Sn[i] = Math.sin(2 * Math.PI * i / N); }
    function ligne(re, im, o, pas, sens) {
      var i, k, j, a; for (i = 0; i < N; i++) { a = o + rev[i] * pas; lr[i] = re[a]; li[i] = im[a]; }
      for (var t = 2; t <= N; t <<= 1) { var d = t >> 1, s = N / t; for (i = 0; i < N; i += t) for (k = 0, j = i; k < d; k++, j++) { var c = C[k * s], q = sens * Sn[k * s], m = j + d, xr = lr[m] * c - li[m] * q, xi = lr[m] * q + li[m] * c; lr[m] = lr[j] - xr; li[m] = li[j] - xi; lr[j] += xr; li[j] += xi; } }
      for (i = 0; i < N; i++) { a = o + i * pas; re[a] = lr[i]; im[a] = li[i]; }
    }
    return { N: N, avant: function (re, im) { var y; for (y = 0; y < N; y++) ligne(re, im, y * N, 1, -1); for (y = 0; y < N; y++) ligne(re, im, y, N, -1); }, retour: function (re, im) { var y, n2 = N * N; for (y = 0; y < N; y++) ligne(re, im, y * N, 1, 1); for (y = 0; y < N; y++) ligne(re, im, y, N, 1); for (y = 0; y < n2; y++) { re[y] /= n2; im[y] /= n2; } } };
  }

  /* Réglages du modèle. Ajustés sur les stations de Belal et de Garance seulement ; Dina et Gamède servent de contrôle (outils/kwfx-simulation/caler.cjs). */
  var REGLAGES = { large: 1.79, oro: 0.44, cw: 0.012, hw: 3270, tau: 1050, plafond: 150, meme: 0, portee: 1490, vite: 30, entree: 11, rafale: 1.8, terre: 0.664, crete: 0.198, abri: 0.671, montee: 0 };

  /* Le vent et la pluie sur le relief, à un instant. zs : relief lissé (m) sur une grille l × h de pas dx ; ox, oy : place du centre de la grille. */
  function atmosphere(o) {
    var l = o.l, h = o.h, n = l * h, dx = o.dx, zs = o.z, terre = o.terre, G = Object.assign({}, REGLAGES, o.reglages || {}), N = 256, F = fourier(N), i, x, y, k;
    var hr = new Float64Array(N * N), hi = new Float64Array(N * N), px = (N - l) >> 1, py = (N - h) >> 1, KX = new Float64Array(N);
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) hr[(y + py) * N + x + px] = zs[y * l + x];
    F.avant(hr, hi); for (i = 0; i < N; i++) KX[i] = 2 * Math.PI * (i <= N / 2 ? i : i - N) / (N * dx);
    /* la pente que l'air sent vraiment : une petite bosse ne soulève pas toute la couche humide (filtre 1 / (1 + K Hw) de Smith et Barstad, 2004) */
    function penteVue(axe) { var re = new Float64Array(N * N), im = new Float64Array(N * N), o1 = new Float32Array(n); for (y = 0; y < N; y++) for (x = 0; x < N; x++) { k = y * N + x; var q = (axe ? KX[y] : KX[x]) / (1 + Math.hypot(KX[x], KX[y]) * G.hw); re[k] = -q * hi[k]; im[k] = q * hr[k]; } F.retour(re, im); for (y = 0; y < h; y++) for (x = 0; x < l; x++) o1[y * l + x] = re[(y + py) * N + x + px]; return o1; }
    var GX = penteVue(0), GY = penteVue(1), W = new Float32Array(n);
    /* le temps que met la pluie à se former puis à tomber : deux étapes de même durée, donc une loi gamma ; six instants de même poids */
    var DEL = [1, 3, 5, 7, 9, 11].map(function (q) { var p = q / 12, a = 0, b = 20, j; for (j = 0; j < 50; j++) { var m = (a + b) / 2; if (1 - (1 + m) * Math.exp(-m) < p) a = m; else b = m; } return a; });
    /* l'abri et la crête : ce que le vent trouve devant lui, pour seize directions */
    var ND = 16, AB = [], CR = [], d, pasM = Math.max(1, Math.round(1100 / dx));
    for (d = 0; d < ND; d++) {
      var ux = Math.cos(d / ND * 2 * Math.PI), uy = Math.sin(d / ND * 2 * Math.PI), ab = new Float32Array(n), cr = new Float32Array(n);     /* u : vers où va le vent */
      for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
        i = y * l + x; var z0 = zs[i], haut = 0, s; for (s = 1; s <= 14; s++) { var a = Math.round(x - ux * s * pasM), b = Math.round(y - uy * s * pasM); if (a < 0 || b < 0 || a >= l || b >= h) break; var e = zs[b * l + a] - z0 - s * pasM * dx * 0.07; if (e > haut) haut = e; }
        ab[i] = lisse(60, 900, haut); var a1 = bili(zs, l, h, x - ux * 3 * pasM, y - uy * 3 * pasM), a2 = bili(zs, l, h, x + ux * 2 * pasM, y + uy * 2 * pasM); cr[i] = lisse(0, 700, z0 - 0.6 * a1 - 0.4 * a2);
      }
      AB.push(ab); CR.push(cr);
    }
    function parDir(T, i, vx, vy) { var a = Math.atan2(vy, vx) / (2 * Math.PI) * ND; a = (a + ND) % ND; var a0 = a | 0, f = a - a0; return T[a0 % ND][i] * (1 - f) + T[(a0 + 1) % ND][i] * f; }
    return {
      reglages: G, abri: function (i, vx, vy) { return parDir(AB, i, vx, vy); },
      /* c : le cyclone (trajectoire(t)) avec x, y : sa place en mètres depuis le centre de la grille (y vers le sud). S : { u, v, raf, pluie } à remplir. */
      souffler: function (c, S) {
        var mx = 0, my = 0, pm = 0, cx = Math.cos(G.entree * RAD), sx = Math.sin(G.entree * RAD);
        for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
          i = y * l + x; var X = (x - (l - 1) / 2) * dx - c.x, Y = (y - (h - 1) / 2) * dx - c.y, r = Math.max(300, Math.hypot(X, Y)), V = profil(c, r);
          /* dans l'hémisphère sud, l'air tourne dans le sens des aiguilles d'une montre, et entre vers l'œil */
          var tx = -Y / r, ty = X / r, rx = -X / r, ry = -Y / r, att = Math.exp(-r / 300000), ax = V * (tx * cx + rx * sx) + 0.5 * c.vx * att, ay = V * (ty * cx + ry * sx) + 0.5 * c.vy * att, hum = Math.exp(-r / (G.portee * 1000)) * lisse(0.15, 0.9, r / c.rmw), pl = pluieLarge(c, r) * G.large;
          S.u[i] = ax; S.v[i] = ay; S.pluie[i] = pl; if (terre[i] > 0.5) { mx += ax; my += ay; pm++; }
          W[i] = (ax * GX[i] + ay * GY[i]) * hum * (1 + G.meme * pl / 10);        /* l'air humide qui monte la pente (m/s) ; la pluie déjà là en ramasse davantage */
        }
        mx /= pm || 1; my /= pm || 1;
        /* la pluie de relief : l'eau condensée en amont tombe plus loin, portée par le vent */
        var eff = G.oro * G.cw * 3600 / 6;
        for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
          i = y * l + x; var ux = S.u[i], uy = S.v[i], or = 0, j, ta = G.tau / (1 + Math.hypot(ux, uy) / G.vite) / dx; for (j = 0; j < 6; j++) { var q = DEL[j] * ta, xs = x - ux * q, ys = y - uy * q; if (xs >= 0 && ys >= 0 && xs < l - 1 && ys < h - 1) or += bili(W, l, h, xs, ys); }
          var p = S.pluie[i] * (1 - 0.5 * lisse(0, -0.3, or / 6)) + or * eff; if (p < 0.15 * S.pluie[i]) p = 0.15 * S.pluie[i]; S.pluie[i] = p > 0 ? G.plafond * (1 - Math.exp(-p / G.plafond)) : 0;
        }
        for (i = 0; i < n; i++) {
          /* le vent près du sol : freiné par la terre, coupé derrière les reliefs, plus fort sur les crêtes et en altitude */
          var u1 = S.u[i], v1 = S.v[i], v0 = Math.hypot(u1, v1) || 1e-3, ab = parDir(AB, i, u1, v1), cr = parDir(CR, i, u1, v1), te = terre[i], f = mix(1, G.terre, te) * (1 - G.abri * ab) * (1 + G.crete * cr * te) * (1 + G.montee * lisse(300, 2600, zs[i]));
          S.u[i] = u1 * f; S.v[i] = v1 * f; S.raf[i] = v0 * f * G.rafale * mix(0.9, 1, te) + 6 * lisse(10, 30, v0) * te;
        }
        S.moyen = [mx, my]; return S;
      }
    };
  }

  /* ============ 3. Les vrais jours ============ */
  /* Trajectoires : Météo-France La Réunion, « best track », Licence Ouverte 2.0 (outils/kwfx-simulation/trajectoires.py). Heures de La Réunion, comptées
   * depuis « debut ». mm : pluie mesurée, kmh : plus forte rafale mesurée. Une station est placée à un kilomètre près. Gamède : le rayon des vents de
   * 34 nœuds manque dans le fichier, 300 milles est un repère choisi pour retrouver les rafales mesurées. */
  var ST = { commerson: ['Cratère Commerson', 0.65656, 0.62586], chicots: ['Plaine des Chicots', 0.3877, 0.284], gilet: ['Grand-Îlet', 0.43039, 0.35406], palmistes: ['Plaine des Palmistes', 0.63673, 0.5176], cafres: ['Plaine des Cafres', 0.56438, 0.62582], nouvelle: ['La Nouvelle (Mafate)', 0.36378, 0.4256], cilaos: ['Cilaos', 0.4332, 0.5176],
    brule: ['Le Brûlé', 0.3877, 0.203], baril: ['Baril (Saint-Philippe)', 0.7732, 0.8563], possession: ['La Possession', 0.24752, 0.19751], benoit: ['Saint-Benoît', 0.75983, 0.39711], chaudron: ['Le Chaudron', 0.4573, 0.1519], colosse: ['Colosse (Saint-André)', 0.6808, 0.2021], gillot: ['Gillot (aéroport)', 0.50548, 0.14426], port: ['Le Port', 0.17486, 0.22649],
    hell: ['Hell-Bourg', 0.49646, 0.40656], belouve: ['Bélouve', 0.51531, 0.40136], vidot: ['Îlet à Vidot', 0.47701, 0.40057], aurere: ['Aurère (Mafate)', 0.36496, 0.33902], dosdane: ['Dos d\'Âne', 0.30993, 0.28715], fougeres: ['Plaine des Fougères', 0.4934, 0.283], maido: ['Piton Maïdo', 0.3107, 0.43], pierrefonds: ['Pierrefonds (aéroport)', 0.36626, 0.79676], rose: ['Gros Piton Sainte-Rose', 0.90572, 0.5831], panon: ['Bras-Panon', 0.6808, 0.3087], bellecombe: ['Bellecombe', 0.71698, 0.63955] };
  var EPISODES = [
    { id: 'garance', type: 'cyclone', nom: 'Cyclone Garance', court: 'Garance', an: '2025', quand: '28 février 2025', debut: '2025-02-27T00:00', duree: 60, ouvre: 31.5, eau: 1, de: 0, a: 46,
      points: [[-8, -17.6, 54.03, 65, 975, 20, 102], [-2, -17.78, 54.57, 80, 967, 22, 91], [4, -17.87, 54.93, 90, 957, 20, 104], [10, -18.25, 55.18, 95, 952, 20, 106], [16, -18.66, 55.27, 95, 950, 20, 108], [22, -18.96, 55.3, 100, 947, 22, 108], [28, -19.62, 55.3, 95, 950, 20, 104], [34, -20.87, 55.6, 85, 969, 13, 120], [40, -22.45, 55.04, 60, 980, 30, 98], [46, -24.08, 54.8, 60, 980, 33, 99], [52, -25.9, 54.64, 60, 980, 37, 86], [58, -27.74, 54.56, 50, 984, 44, 62], [64, -29.48, 54.82, 40, 992, 44, 68], [70, -31.15, 55.86, 50, 983, 44, 88], [76, -32.42, 57.35, 50, 983, 50, 130]], alertes: [[-53, 'pré-alerte'], [-10, 'orange'], [19, 'rouge'], [33, 'violette'], [36, 'rouge'], [58, 'sauvegarde']],
      mm: { chicots: 540, commerson: 533, aurere: 496, dosdane: 468, fougeres: 452, maido: 433, vidot: 430 }, kmh: { rose: 234, gillot: 214, benoit: 199, maido: 174, panon: 169, cafres: 160, pierrefonds: 159 },
      clients: 430000, courant: [[37, 180000], [42.5, 182000]], vagues: 'plus de 9 m au large de Sainte-Marie', hs: 9,
      faits: [[33.5, 'Le mur de l\'œil touche la côte nord et nord-est.'], [34, 'L\'œil entre à Sainte-Suzanne.'], [36, 'L\'œil ressort en mer à Saint-Louis.']],
      sources: ['Météo-France La Réunion, trajectoires (data.gouv.fr)', 'DEAL Réunion, retour d\'expérience sur les crues, avril 2025', 'Relevés Météo-France repris par Météo-Paris', 'Préfecture de La Réunion (foyers sans courant)'] },
    { id: 'belal', type: 'cyclone', nom: 'Cyclone Belal', court: 'Belal', an: '2024', quand: '15 janvier 2024', debut: '2024-01-13T00:00', duree: 96, ouvre: 52, eau: 1, de: 0, a: 96,
      points: [[-8, -13.22, 56.64, 30, 1001, 28, 60], [-2, -13.76, 56.5, 30, 1001, 28, 60], [4, -14.79, 55.77, 35, 997, 28, 42], [10, -15.89, 54.83, 45, 993, 26, 65], [16, -16.74, 54.24, 50, 990, 24, 98], [22, -17.52, 53.78, 60, 984, 24, 130], [28, -18.29, 53.46, 70, 975, 37, 150], [34, -19.15, 53.45, 75, 970, 46, 160], [40, -19.8, 53.48, 75, 970, 46, 160], [46, -20.11, 53.8, 75, 968, 37, 154], [52, -20.36, 54.27, 75, 968, 30, 152], [58, -20.68, 55.44, 70, 972, 22, 154], [64, -21.47, 56.01, 65, 975, 37, 175], [70, -21.54, 56.88, 65, 975, 41, 185], [76, -22.26, 58.09, 65, 975, 50, 196], [82, -22.83, 59.11, 60, 978, 56, 199], [88, -23.28, 60.2, 60, 978, 74, 202], [94, -23.45, 61.53, 60, 978, 74, 212], [100, -23.84, 62.58, 55, 980, 74, 220]], alertes: [[-11, 'pré-alerte'], [19, 'orange'], [44, 'rouge'], [54, 'violette'], [61, 'rouge'], [84, 'sauvegarde']],
      mm: { commerson: 1367, palmistes: 1019, gilet: 982, cafres: 931, nouvelle: 836, cilaos: 816, brule: 699, baril: 469, possession: 402, benoit: 345, chaudron: 324, colosse: 282, gillot: 267, port: 211 }, kmh: { maido: 217, rose: 174, cafres: 172, gillot: 170 }, ile: 520,
      clients: 430000, courant: [[58, 27000], [61, 100000], [65, 150000]], vagues: '7,3 m en moyenne, 11,6 m pour la plus haute', hs: 7.3,
      faits: [[58, 'Le mur de l\'œil touche la côte nord.'], [60, 'L\'œil passe sur Saint-Benoît.'], [62, 'L\'œil ressort en mer au Grand Brûlé.']],
      sources: ['Météo-France La Réunion, trajectoires (data.gouv.fr)', 'Météo-France, bilan présenté le 19 mars 2024 (DEAL Réunion)', 'Zinfos 974, analyse du passage de Belal', 'EDF Réunion et préfecture de La Réunion'] },
    { id: 'gamede', type: 'cyclone', nom: 'Cyclone Gamède', court: 'Gamède', an: '2007', quand: '24 au 28 février 2007', debut: '2007-02-24T00:00', duree: 108, ouvre: 20, eau: 3.15, de: 0, a: 96,
      points: [[-8, -16.44, 59.65, 70, 957, 55, 300], [-2, -16.84, 58.67, 75, 952, 50, 300], [4, -17.15, 58, 75, 952, 45, 300], [10, -17.58, 57.34, 75, 952, 40, 300], [16, -18.11, 56.47, 75, 952, 35, 300], [22, -18.52, 55.84, 80, 945, 33, 300], [28, -18.84, 55.06, 80, 945, 37, 300], [34, -18.61, 54.26, 80, 945, 35, 300], [40, -18.29, 54.11, 85, 940, 32, 300], [46, -18.51, 53.91, 90, 935, 30, 300], [52, -18.37, 53.45, 90, 935, 32, 300], [58, -18.38, 52.99, 90, 935, 32, 300], [64, -18.25, 52.83, 85, 940, 30, 300], [70, -18.33, 52.96, 80, 945, 32, 300], [76, -18.81, 53.03, 75, 952, 35, 300], [82, -19.59, 52.94, 70, 958, 30, 300], [88, -20.24, 52.89, 68, 960, 28, 300], [94, -21.32, 52.85, 65, 963, 25, 300], [100, -22.7, 51.93, 65, 965, 55, 300], [106, -23.84, 51.25, 65, 965, 55, 300], [112, -25.54, 50.6, 65, 965, 60, 300]], alertes: [[-13, 'pré-alerte'], [0, 'orange'], [22, 'rouge'], [54, 'sauvegarde']], aConfirmer: 'heures du passage en orange et en rouge',
      mm: { commerson: 4869, hell: 3633, belouve: 3139, cilaos: 2586, palmistes: 2316, chicots: 2063, vidot: 1915 }, kmh: { bellecombe: 167, gillot: 140, port: 137 }, ile: 1168,
      clients: 270000, courant: [[34, 100000], [60, 80000]], vagues: 'forte houle du nord', hs: 7,
      faits: [[32, 'Le pont de la rivière Saint-Étienne est emporté dans la matinée.'], [72, 'Record du monde : 3 929 mm en trois jours au cratère Commerson.'], [96, 'Record du monde : 4 869 mm en quatre jours.']],
      sources: ['Météo-France La Réunion, trajectoires (data.gouv.fr)', 'Météo-France, records de pluie', 'DEAL Réunion, Cellule de veille hydrologique, 2016', 'Conseil général des ponts et chaussées, rapport 005170-01, août 2007'] },
    { id: 'dina', type: 'cyclone', nom: 'Cyclone Dina', court: 'Dina', an: '2002', quand: '22 janvier 2002', debut: '2002-01-21T12:00', duree: 84, ouvre: 20, eau: 1, de: 12, a: 84, aveugle: true,
      points: [[-8, -18.84, 61.53, 90, 945, 33, 182], [-2, -18.96, 60.32, 85, 952, 31, 185], [4, -19.07, 59.5, 95, 945, 31, 190], [10, -19.26, 58.52, 100, 955, 50, 200], [16, -19.36, 57.45, 105, 947, 44, 228], [22, -19.57, 56.63, 105, 945, 43, 226], [28, -20.16, 55.63, 105, 942, 43, 220], [34, -20.35, 54.78, 105, 940, 41, 215], [40, -20.87, 54.1, 100, 942, 37, 212], [46, -21.4, 53.45, 90, 948, 31, 216], [52, -21.97, 52.97, 85, 948, 28, 215], [58, -22.89, 52.84, 80, 952, 26, 220], [64, -23.77, 52.46, 70, 960, 28, 220], [70, -24.88, 52.2, 65, 965, 28, 222], [76, -26.42, 52.19, 57, 973, 28, 231], [82, -27.58, 52.34, 57, 973, 28, 239], [88, -28.54, 52.6, 58, 973, 28, 254]], alertes: [[0.5, 'orange'], [20, 'rouge'], [48, 'fin']],
      mm: { chicots: 2036 }, kmh: { maido: 277, cafres: 220, bellecombe: 209, gillot: 187, pierrefonds: 180, port: 180 },
      clients: 260000, courant: [[34, 185000]], vagues: 'jusqu\'à 14 à 15 m sur la côte nord', hs: 8.5,
      faits: [[29.5, 'Le centre passe au plus près, au nord de l\'île. Les vagues atteignent 14 à 15 m.']],
      sources: ['Météo-France La Réunion, trajectoires (data.gouv.fr)', 'Météo-France, « Dina, 20 ans après », préfecture de La Réunion, 2022'] },
    { id: 'avril2007', type: 'eruption', lave: 'avril2007', nom: 'Éruption d\'avril 2007', court: 'La grande coulée', quand: '2 avril 2007', debut: '2007-04-02T10:00', duree: 720, ouvre: 30, eau: 0, de: 0, a: 0, temps: 'alize', alertes: [], mm: {}, kmh: {}, clients: 0, courant: [], points: null,
      reels: [['La route nationale 2 est coupée', 'route', 5.5], ['La lave entre dans la mer', 'mer', 11.4]], largeur: [1.8, 'Largeur de la coulée au bord de la mer'], volume: [200, 230], cale: true,
      faits: [[0, 'La fissure s\'ouvre à 580 m d\'altitude, au pied du rempart du Tremblet.'], [5.5, '15 h 30 : la lave coupe la route nationale 2.'], [11.4, '21 h 25 : la lave entre dans la mer.'], [80, '5 avril : l\'activité augmente, le fond du cratère Dolomieu s\'effondre.'], [96, '6 avril : plus de 100 m³ de lave par seconde.'], [697, '1er mai : l\'éruption s\'arrête.']],
      sources: ['Fournaise.info, journal du 2 avril 2007', 'Université de La Réunion, L. Michon, fiche de la coulée de 2007 (HAL)', 'Volume : Bachèlery et al. 2010 et Rhéty et al. 2017 (110 à 140 millions de m³ à terre, 90 sous la mer)'] },
    { id: 'fevrier2026', type: 'eruption', lave: 'fevrier2026', nom: 'Éruption de février 2026', court: 'La lave sur la route', quand: '13 février 2026', debut: '2026-02-13T10:00', duree: 1416, ouvre: 8, eau: 0, de: 0, a: 0, temps: 'alize', alertes: [], mm: {}, kmh: {}, clients: 0, courant: [], points: null,
      reels: [['La route nationale 2 est coupée', 'route', 670], ['La lave entre dans la mer', 'mer', 734.3]], fronts: [[3, 1500], [526, 1070]], volume: [29.9, 36.7],
      faits: [[0, 'Les fissures s\'ouvrent sur le flanc sud-sud-est, vers 2 050 m d\'altitude.'], [3, '13 h : le front est déjà vers 1 500 m.'], [526, '7 mars : le front est à 1 070 m.'], [670, '13 mars, 8 h 02 : la vraie coulée coupe la route nationale 2.'], [734.3, '16 mars : la vraie coulée entre dans la mer.'], [1032, 'La lave repart après trois jours de pause.'], [1392, '12 avril : l\'éruption s\'arrête.']],
      sources: ['OVPF-IPGP, bulletins de février à avril 2026', 'Imaz Press Réunion', 'Université de La Réunion'] },
    { id: 'houle2007', type: 'houle', nom: 'Houle australe de mai 2007', court: 'La grande houle', quand: '12 mai 2007', debut: '2007-05-11T12:00', duree: 84, ouvre: 28.5, eau: 0, de: 0, a: 0, temps: 'beau', alertes: [], mm: {}, kmh: {}, clients: 0, courant: [], points: null,
      houle: [[0, 1.8, 12, 195], [12, 2.2, 16, 208], [20, 3.2, 19, 215], [31, 6.2, 19, 218], [35, 6.4, 18, 218], [42, 5.4, 17, 216], [60, 3.4, 15, 212], [84, 2.1, 13, 205]],
      faits: [[20, 'Au matin du 12 mai, la houle du sud-ouest arrive.'], [31, '19 h : une vague de 11,3 m est mesurée à Saint-Pierre.'], [35, '23 h : 6,4 m de hauteur moyenne des plus grosses vagues.'], [42, '13 mai, 6 h : encore une vague de 9,6 m.']],
      sources: ['DEAL Réunion, fiche « Houle australe du 12 mai 2007 »', 'Agence spatiale européenne, houle suivie par le satellite Envisat (période de 19 secondes)', 'Rapport sur la houle australe, vie-publique.fr'] },
    { id: 'alize', type: 'jour', nom: 'Un jour d\'alizé', court: 'Un jour d\'alizé', quand: 'août, hiver austral', debut: '2026-08-15T00:00', duree: 24, ouvre: 8, eau: 0, de: 0, a: 0, temps: 'alize', alertes: [], mm: {}, kmh: {}, clients: 0, courant: [], points: null,
      faits: [[6.5, 'Le soleil se lève. Les cirques sont encore à l\'ombre des remparts.'], [11, 'La brise monte les pentes, les nuages se posent sur les Hauts.'], [19, 'La nuit, l\'air redescend et le ciel se dégage.']], sources: ['Onze stations de Météo-France, voir le labo Météo dynamique'] },
    { id: 'ete', type: 'jour', nom: 'Un après-midi d\'été', court: 'L\'orage d\'été', quand: 'janvier, saison des pluies', debut: '2026-01-20T00:00', duree: 24, ouvre: 14.5, eau: 0, de: 0, a: 0, temps: 'orage', alertes: [], mm: {}, kmh: {}, clients: 0, courant: [], points: null,
      faits: [[6, 'Matin clair, peu de vent.'], [13, 'L\'air chaud monte sur les pentes : les gros nuages grandissent.'], [16, 'Il pleut fort dans les Hauts, la côte reste souvent au sec.']], sources: ['Onze stations de Météo-France, voir le labo Météo dynamique'] }
  ];

  /* ============ 4. L'île : bassins, routes, communes ============ */
  /* l'embouchure des grandes rivières (à un kilomètre près) : elle donne son nom au bassin */
  var RIVIERES = [['Rivière Saint-Étienne', -21.318, 55.395], ['Rivière du Mât', -20.968, 55.688], ['Rivière des Galets', -20.955, 55.286], ['Rivière des Marsouins', -21.035, 55.714], ['Rivière de l\'Est', -21.118, 55.757], ['Rivière des Remparts', -21.382, 55.613], ['Rivière Langevin', -21.387, 55.646], ['Rivière Saint-Denis', -20.873, 55.443], ['Rivière des Pluies', -20.886, 55.503], ['Rivière Sainte-Suzanne', -20.904, 55.606], ['Rivière Saint-Jean', -20.917, 55.640], ['Rivière des Roches', -21.013, 55.703], ['Rivière d\'Abord', -21.345, 55.478], ['Ravine Saint-Gilles', -21.056, 55.222]].map(function (q) { var p = versUV(q[1], q[2]); return [q[0], p[0], p[1]]; });
  /* les bourgs (mairies, à quelques centaines de mètres près) */
  var BOURGS = { 'Saint-Denis': [-20.879, 55.448], 'Sainte-Marie': [-20.897, 55.549], 'Sainte-Suzanne': [-20.906, 55.607], 'Saint-André': [-20.963, 55.65], 'Bras-Panon': [-21.003, 55.678], 'Saint-Benoît': [-21.034, 55.716], 'La Plaine-des-Palmistes': [-21.134, 55.627], 'Sainte-Rose': [-21.127, 55.797], 'Saint-Philippe': [-21.358, 55.767], 'Saint-Joseph': [-21.379, 55.619], 'Petite-Île': [-21.355, 55.563], 'Saint-Pierre': [-21.339, 55.478], 'Le Tampon': [-21.278, 55.515], 'Entre-Deux': [-21.248, 55.471], 'Saint-Louis': [-21.286, 55.411], 'Cilaos': [-21.135, 55.471], 'Les Avirons': [-21.24, 55.339], 'L\'Étang-Salé': [-21.263, 55.38], 'Saint-Leu': [-21.169, 55.288], 'Les Trois-Bassins': [-21.106, 55.3], 'Saint-Paul': [-21.01, 55.27], 'Le Port': [-20.937, 55.292], 'La Possession': [-20.925, 55.335], 'Salazie': [-21.028, 55.54] };
  function dans(r, u, v) { var d = false, i, j; for (i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > v) !== (r[j + 1] > v) && u < (r[j] - r[i]) * (v - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; }
  function hacher(n, a) { var h = Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(a | 0, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }
  /* o : { relief, hydro, crues (modules de jeux/simulation-ile), routes, rivieres, communes (données de jeux/carte-3d-reunion) } */
  function ile(o) {
    var R = o.relief, F = 4, l = Math.floor(R.l / F), h = Math.floor(R.h / F), n = l * h, dx = R.pas * F, z = new Float32Array(n), te = new Float32Array(n), x, y, a, b, i, c;
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var s = 0, t = 0; for (b = 0; b < F; b++) for (a = 0; a < F; a++) { var q = R.z[(y * F + b) * R.l + x * F + a]; s += q; if (q > 0.5) t++; } z[y * l + x] = s / 16; te[y * l + x] = t / 16; }
    var M = { relief: R, l: l, h: h, n: n, dx: dx, z: z, terre: te, alt: function (u, v) { return Math.max(0, R.alt(u * R.l - 0.5, v * R.h - 0.5)); } };
    M.lire = function (T, u, v) { return bili(T, l, h, u * l - 0.5, v * h - 0.5); };
    M.moyenne = function (T) { var s = 0, k = 0, i; for (i = 0; i < n; i++) if (te[i] > 0.5) { s += T[i]; k++; } return s / k; };
    /* les bassins versants, sur le relief à 143 m ; pour chacun, la part de chaque case de pluie */
    if (o.hydro) {
      /* le relief à 143 m bouche les gorges étroites : on creuse d'abord le lit des vraies rivières, pour que l'eau suive leur cours */
      var zc = new Float32Array(R.z), ci; for (ci = 0; ci < 2; ci++) ((o.rivieres || [])[ci] || []).forEach(function (q) { for (var i = 0; i + 3 < q.length; i += 2) { var m = Math.max(1, Math.ceil(Math.hypot((q[i + 2] - q[i]) * R.l, (q[i + 3] - q[i + 1]) * R.h) * 2)); for (var j = 0; j <= m; j++) { var a = Math.min(R.l - 1, (q[i] + (q[i + 2] - q[i]) * j / m) * R.l | 0), b = Math.min(R.h - 1, (q[i + 1] + (q[i + 3] - q[i + 1]) * j / m) * R.h | 0), k = b * R.l + a; if (R.z[k] > 1) zc[k] = Math.max(1.2, R.z[k] - (ci ? 90 : 160)); } } });
      var H = M.H = o.hydro.analyser({ z: zc, w: R.l, h: R.h, cellM: R.pas, seuilKm2: 6, lieux: (o.communes || []).map(function (c) { var m = centre(c.r[0]); return [c.n, 'ville', m[0], m[1]]; }) });
      H.basins.forEach(function (b, i) { if (!i) return; var nom = null; RIVIERES.forEach(function (q) { var e = Math.pow(q[1] - b.u, 2) + Math.pow(q[2] - b.v, 2); if (e < 0.0009 && (!nom || e < nom[1])) nom = [q[0], e]; }); if (nom && !H.basins.some(function (c, j) { return j && j < i && c.riviere === nom[0]; })) { b.riviere = nom[0]; b.nom = nom[0]; } });
      var poids = []; for (b = 0; b < H.nb; b++) poids.push({}); for (i = 0; i < H.lab.length; i++) if (H.terre[i]) { var cx = Math.min(l - 1, (i % R.l) >> 2), cy = Math.min(h - 1, ((i / R.l) | 0) >> 2), k = cy * l + cx, w = poids[H.lab[i]]; w[k] = (w[k] || 0) + 1; }
      M.poids = poids.map(function (w) { var K = Object.keys(w), t = 0, A = new Uint16Array(K.length * 2); K.forEach(function (k, j) { A[j * 2] = +k; A[j * 2 + 1] = w[k]; t += w[k]; }); return { A: A, t: t || 1 }; });
    }
    /* les communes : à qui appartient chaque case de terre */
    if (o.communes) {
      M.communes = o.communes; M.com = new Int8Array(n).fill(-1); var bb = o.communes.map(function (c) { var e = [9, 9, -9, -9]; c.r.forEach(function (r) { for (var i = 0; i < r.length; i += 2) { e[0] = Math.min(e[0], r[i]); e[1] = Math.min(e[1], r[i + 1]); e[2] = Math.max(e[2], r[i]); e[3] = Math.max(e[3], r[i + 1]); } }); return e; });
      for (i = 0; i < n; i++) if (te[i] > 0.05) { var u = (i % l + 0.5) / l, v = (((i / l) | 0) + 0.5) / h; for (c = 0; c < bb.length; c++) if (u >= bb[c][0] && u <= bb[c][2] && v >= bb[c][1] && v <= bb[c][3] && o.communes[c].r.some(function (r) { return dans(r, u, v); })) { M.com[i] = c; break; } }
      /* où l'on habite : les cases traversées par les rues, en dessous de 1 400 m */
      M.hab = new Float32Array(n); if (o.routes) for (c = 3; c <= 6; c++) (o.routes[c] || []).forEach(function (q) { for (var i = 0; i + 1 < q.length; i += 2) { var k = Math.min(h - 1, q[i + 1] * h | 0) * l + Math.min(l - 1, q[i] * l | 0); if (te[k] > 0.05 && z[k] < 1400) M.hab[k]++; } });
      M.habTotal = new Float32Array(o.communes.length); for (i = 0; i < n; i++) if (M.com[i] >= 0) M.habTotal[M.com[i]] += M.hab[i];
      M.pop = o.communes.reduce(function (a, c) { return a + c.p; }, 0); M.centres = o.communes.map(function (c) { return centre(c.r[0]); });
    }
    /* les routes : un réseau, avec ses radiers (route sur une rivière) et ses talus raides */
    if (o.crues && o.routes && o.rivieres && M.H) {
      var G = M.G = o.crues.construire(o.routes, { wk: R.l * R.pas / 1000, hk: R.h * R.pas / 1000 }), pas = 0.0016, cases = {}, rad = [], e;
      [0, 1].forEach(function (ci) { (o.rivieres[ci] || []).forEach(function (q) { for (var i = 0; i + 3 < q.length; i += 2) { var L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), m = Math.max(1, Math.ceil(L / 0.0004)); for (var j = 0; j < m; j++) { var u = q[i] + (q[i + 2] - q[i]) * j / m, v = q[i + 1] + (q[i + 3] - q[i + 1]) * j / m, k = Math.floor(u / pas) * 10007 + Math.floor(v / pas); (cases[k] = cases[k] || []).push(u, v); } } }); });
      var surEau = function (u, v) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var c = cases[(Math.floor(u / pas) + a) * 10007 + Math.floor(v / pas) + b]; if (c) for (var i = 0; i < c.length; i += 2) if (Math.hypot(c[i] - u, c[i + 1] - v) < 0.0003) return true; } return false; };
      for (e = 0; e < G.m; e++) { if (G.C[e] < 3 || G.C[e] > 5) continue; /* les grandes routes ont des ponts */ var u1 = (G.U[G.A[e]] + G.U[G.B[e]]) / 2, v1 = (G.V[G.A[e]] + G.V[G.B[e]]) / 2, bs = M.H.idAt(u1, v1); if (bs > 0 && surEau(u1, v1)) rad.push({ u: u1, v: v1, b: bs, thr: 0.38 + 0.45 * hacher(e, 7), e: e }); }
      M.rad = rad; M.gl = o.crues.sitesGlissement(G, { alt: M.alt, bassin: function (u, v) { return M.H.idAt(u, v); } }).filter(function (s) { return s.b > 0; });
      /* une commune est « coupée » quand son bourg ne rejoint plus ni Saint-Denis ni Saint-Pierre */
      var grand = new Uint8Array(G.U.length).fill(9); for (e = 0; e < G.m; e++) { grand[G.A[e]] = Math.min(grand[G.A[e]], G.C[e]); grand[G.B[e]] = Math.min(grand[G.B[e]], G.C[e]); }
      M.ancres = (o.communes || []).map(function (c, i) { var b = BOURGS[c.n], p = b ? versUV(b[0], b[1]) : M.centres[i], best = -1, bd = 0.02, q; for (q = 0; q < grand.length; q++) { if (grand[q] > 3) continue; var d = Math.hypot(G.U[q] - p[0], G.V[q] - p[1]); if (d < bd) { bd = d; best = q; } } return best >= 0 ? best : o.crues.noeudProche(G, p[0], p[1], 0.02); }); M.base = o.crues.composantes(G, null);
      M.poles = ['Saint-Denis', 'Saint-Pierre'].map(function (nom) { var i = (o.communes || []).findIndex(function (c) { return c.n === nom; }); return i < 0 ? -1 : M.ancres[i]; });
    }
    return M;
  }
  function centre(r) { var a = 0, x = 0, y = 0, i, j; for (i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { var f = r[j] * r[i + 1] - r[i] * r[j + 1]; a += f; x += (r[j] + r[i]) * f; y += (r[j + 1] + r[i + 1]) * f; } return [x / (3 * a), y / (3 * a)]; }

  /* ============ 5. L'histoire, heure par heure ============ */
  /* le courant : la part de foyers coupés grandit avec la plus forte rafale (loi en S, réglée sur Belal, Garance et Dina), les équipes réparent ensuite */
  var COURANT = { milieu: 172, pente: 34, coupe: 2.2, repare: 60 };
  function simulation(o) {
    var M = o.ile || ile(o), hy = o.hydro, cr = o.crues, n = M.n, atm = atmosphere({ l: M.l, h: M.h, dx: M.dx, z: M.z, terre: M.terre, reglages: o.reglages }), ep = null, J = null, T = 0, ecoute = [], mem = {};
    function place(c) { var p = versUV(c.lat, c.lon); c.u = p[0]; c.v = p[1]; c.x = (p[0] - 0.5) * M.l * M.dx; c.y = (p[1] - 0.5) * M.h * M.dx; return c; }
    function vider() { return { u: new Float32Array(n), v: new Float32Array(n), raf: new Float32Array(n), pluie: new Float32Array(n), moyen: [0, 0] }; }
    function commencer(E) {
      if (E.type !== 'cyclone') { var Z = { E: E, N: 1, fait: 1, calme: true, pluie: new Float32Array(n), u: new Int8Array(n), v: new Int8Array(n), raf: new Uint8Array(n), cumul: new Float32Array(n), max: new Float32Array(n), ile: new Float32Array(1), rafMax: new Float32Array(1), priv: new Float32Array(1), acc: new Float32Array(n), oeil: function (t) { return { t: t, lat: -60, lon: 55.5, vmax: 0, pression: 1015, rmw: 1, r34: 1 }; }, nc: M.communes ? M.communes.length : 0, fermes: [[]], isoles: [[]], nRad: [0], nGl: [0] }; Z.coupe = new Float32Array(Z.nc); if (M.H) { Z.q = new Float32Array(M.H.nb); Z.Q = new Float32Array(M.H.nb); } return Z; }
      var N = Math.round(E.duree) + 1, K = { E: E, N: N, fait: 0, oeil: trajectoire(E.points), pluie: new Float32Array(N * n), u: new Int8Array(N * n), v: new Int8Array(N * n), raf: new Uint8Array(N * n), cumul: new Float32Array(N * n), max: new Float32Array(n), ile: new Float32Array(N), rafMax: new Float32Array(N), q: null, Q: null };
      K.S = vider(); K.acc = new Float32Array(n); var nc = M.communes ? M.communes.length : 0; K.coupe = new Float32Array(N * nc); K.nc = nc; K.priv = new Float32Array(N); K.maxCom = new Float32Array(nc);
      if (M.H) { K.h = hy.creerEtat(M.H); K.q = new Float32Array(N * M.H.nb); K.Q = new Float32Array(N * M.H.nb); K.mm = new Float32Array(M.H.nb); }
      if (M.G) { K.cr = cr.creerEtat(M.G, M.H.nb, M.rad, M.gl); K.nRad = new Uint16Array(N); K.nGl = new Uint16Array(N); K.fermes = []; K.isoles = []; K.trig = []; }
      return K;
    }
    function heure(K) {
      var t = K.fait, E = K.E, S = K.S, c = place(K.oeil(t)), i, b, k = t * n, mr = 0; atm.souffler(c, S);
      for (i = 0; i < n; i++) { var p = S.pluie[i] * E.eau; K.pluie[k + i] = p; K.cumul[k + i] = K.acc[i]; K.acc[i] += t >= E.de && t < E.a ? p : 0; K.u[k + i] = borne(S.u[i], -120, 120); K.v[k + i] = borne(S.v[i], -120, 120); var g = S.raf[i] * 3.6; K.raf[k + i] = borne(g / 1.5, 0, 255); if (g > K.max[i]) K.max[i] = g; if (M.terre[i] > 0.5 && g > mr) mr = g; }
      K.rafMax[t] = mr; K.ile[t] = M.moyenne(S.pluie) * E.eau;
      if (M.communes) { var tot = 0, som = new Float32Array(K.nc), po = new Float32Array(K.nc); for (i = 0; i < n; i++) { b = M.com[i]; if (b >= 0 && M.hab[i]) { som[b] += S.raf[i] * 3.6 * M.hab[i]; po[b] += M.hab[i]; } }
        for (b = 0; b < K.nc; b++) { var r = po[b] ? som[b] / po[b] : 0; if (r > K.maxCom[b]) K.maxCom[b] = r; var av = t ? K.coupe[(t - 1) * K.nc + b] : 0, but = 1 / (1 + Math.exp(-(K.maxCom[b] - COURANT.milieu) / COURANT.pente)) - 0.0005, f = r > 0.72 * K.maxCom[b] || r > 150 ? av + Math.max(0, but - av) * (1 - Math.exp(-1 / COURANT.coupe)) : av * Math.exp(-1 / COURANT.repare); K.coupe[t * K.nc + b] = Math.max(0, f); tot += f * M.communes[b].p; } K.priv[t] = tot / M.pop; }
      if (M.H) { for (b = 0; b < M.H.nb; b++) { var W = M.poids[b], s = 0; for (i = 0; i < W.A.length; i += 2) s += K.pluie[k + W.A[i]] * W.A[i + 1]; K.mm[b] = s / W.t; } hy.pas(K.h, 1, K.mm); K.q.set(K.h.q, t * M.H.nb); K.Q.set(K.h.Q, t * M.H.nb); }
      if (M.G) { cr.avancer(K.cr, 1, K.mm, K.h.q); K.nRad[t] = K.cr.nRad; K.nGl[t] = K.cr.nGl; K.trig.push(Float32Array.from(K.cr.trig)); var F = [], pr = K.fermes[t - 1]; for (i = 0; i < K.cr.coupe.length; i++) if (K.cr.coupe[i]) F.push(i); var pareil = pr && pr.length === F.length && pr.every(function (e, j) { return e === F[j]; }); K.fermes.push(pareil ? pr : F); K.isoles.push(pareil ? K.isoles[t - 1] : F.length ? Array.from(cr.isoles(M.G, K.cr.coupe, M.ancres, M.poles, M.base)).reduce(function (a, v, i) { if (v) a.push(M.communes[i].n); return a; }, []) : []); }
      K.fait++;
    }
    function trouver(id) { for (var i = 0; i < EPISODES.length; i++) if (EPISODES[i].id === id) return EPISODES[i]; return null; }
    function finir(K) { mem = {}; mem[K.E.id] = K; ep = K.E; J = K; T = Math.min(ep.ouvre || 0, ep.duree); ecoute.forEach(function (f) { f('episode', ep); }); return api; }
    function lire(A, larg, i, t) { var a = borne(Math.floor(t), 0, J.N - 1), b = Math.min(J.N - 1, a + 1), f = t - a; return A[a * larg + i] * (1 - f) + A[b * larg + i] * f; }
    function champ(A, sortie, t, fac) { var a = borne(Math.floor(t), 0, J.N - 1), b = Math.min(J.N - 1, a + 1), f = borne(t - a, 0, 1), i, ka = a * n, kb = b * n; fac = fac || 1; for (i = 0; i < n; i++) sortie[i] = (A[ka + i] * (1 - f) + A[kb + i] * f) * fac; return sortie; }
    var api = {
      version: VERSION, ile: M, episodes: EPISODES, sur: function (f) { ecoute.push(f); return api; },
      /* tout de suite (tests), ou petit à petit pour ne pas figer la page : preparer(id, suivi).then(...) */
      choisir: function (id) { var K = mem[id]; if (!K) { K = commencer(trouver(id)); while (K.fait < K.N) heure(K); } return finir(K); },
      preparer: function (id, suivi) { var K = mem[id] || commencer(trouver(id)); return new Promise(function (ok, non) { (function suite() { try { var t0 = Date.now(); while (K.fait < K.N && Date.now() - t0 < 30) heure(K); } catch (e) { non(e); return; } if (suivi) suivi(K.fait / K.N); if (K.fait < K.N) setTimeout(suite, 0); else ok(finir(K)); })(); }); },
      aller: function (t) { T = borne(t, 0, ep ? ep.duree : 0); return api; }, heure: function () { return T; }, episode: function () { return ep; }, histoire: function () { return J; },
      oeil: function (t) { return ep ? place(J.oeil(t == null ? T : t)) : null; }, champ: champ,
      date: function (t) { var d = new Date(ep.debut + ':00Z'); return new Date(d.getTime() + (t == null ? T : t) * 3600000); },
      alerte: function (t) { t = t == null ? T : t; var a = null; ep.alertes.forEach(function (q) { if (q[0] <= t) a = q[1]; }); return a; },
      /* l'île à cette heure */
      etat: function (t) {
        t = t == null ? T : t; if (!J) return null; var c = place(J.oeil(t)), d = Math.hypot(c.x, c.y) / 1000, k = Math.min(J.N - 1, Math.round(t)), q = 0, nb = M.H ? M.H.nb : 0, b, crue = 0; for (b = 1; b < nb; b++) { var v = lire(J.q, nb, b, t); if (v > 0.5) crue++; if (v > q) q = v; }
        return { episode: ep.id, t: t, date: api.date(t), alerte: api.alerte(t), oeil: { lat: c.lat, lon: c.lon, u: c.u, v: c.v, distance: d, vent: c.vmax * 3.6, pression: c.pression, rayon: c.rmw / 1000 }, pluieIle: lire(J.ile, 1, 0, t), cumulIle: M.moyenne(champ(J.cumul, new Float32Array(n), t)), rafaleMax: lire(J.rafMax, 1, 0, t), sansCourant: lire(J.priv, 1, 0, t) || 0, foyers: Math.round((lire(J.priv, 1, 0, t) || 0) * ep.clients / 1000) * 1000,
          crues: crue, debitMax: q, radiers: M.G ? J.nRad[k] : 0, glissements: M.G ? J.nGl[k] : 0, isoles: M.G ? J.isoles[k] : [] };
      },
      /* un lieu : u, v de 0 à 1 */
      lieu: function (u, v, t) {
        t = t == null ? T : t; var A = new Float32Array(n), f = function (X, k) { return M.lire(champ(X, A, t, k), u, v); }, pl = f(J.pluie), cu = f(J.cumul), rf = f(J.raf, 1.5), vu = f(J.u), vv = f(J.v), i = Math.min(M.h - 1, v * M.h | 0) * M.l + Math.min(M.l - 1, u * M.l | 0), b = M.H ? M.H.idAt(u, v) : 0, c = M.com ? M.com[i] : -1;
        return { altitude: M.alt(u, v), pluie: pl, cumul: cu, rafale: rf, ventDir: (Math.atan2(-vu, vv) / RAD + 360) % 360, commune: c >= 0 ? M.communes[c].n : null, sansCourant: c >= 0 ? lire(J.coupe, J.nc, c, t) : 0, bassin: b > 0 ? { id: b, km2: M.H.basins[b].aKm2, debit: lire(J.Q, M.H.nb, b, t), crue: lire(J.q, M.H.nb, b, t) } : null };
      },
      /* le calcul à côté des mesures */
      controle: function () {
        if (ep.type !== 'cyclone') return { mm: [], kmh: [], courant: [], ile: null }; var fin = J.acc, r = { mm: [], kmh: [], courant: [], ile: ep.ile ? [ep.ile, M.moyenne(fin)] : null }, s; for (s in ep.mm) r.mm.push({ nom: ST[s][0], u: ST[s][1], v: ST[s][2], mesure: ep.mm[s], calcul: M.lire(fin, ST[s][1], ST[s][2]) }); for (s in ep.kmh) r.kmh.push({ nom: ST[s][0], u: ST[s][1], v: ST[s][2], mesure: ep.kmh[s], calcul: M.lire(J.max, ST[s][1], ST[s][2]) });
        ep.courant.forEach(function (q) { r.courant.push({ t: q[0], mesure: q[1], calcul: lire(J.priv, 1, 0, q[0]) * ep.clients }); }); return r;
      }
    };
    return api;
  }

  /* ============ 6. Le ciel de l'épisode, pour le rendu de KwFX_METEO_ILE ============ */
  /* les bras de nuages d'un cyclone : r en rayons du mur de l'œil, a : angle, vers l'est puis le sud (même dessin que kwSpirale dans KwFX_METEO_ILE) */
  function bras(r, a, etendue, tour) { var b = 0.5 + 0.5 * Math.cos(2 * (a + 2.7 * Math.log(r + 0.05)) - tour), mur = lisse(0.45, 0.85, r) * (1 - lisse(1.7, 3.4, r)), f = 1 - lisse(0.45, 1.25, r / etendue); return Math.max(mur, (0.34 + 0.66 * lisse(0.2, 0.9, b)) * f * lisse(0.7, 1.5, r)); }
  /* remplit les champs de I (KwFX_METEO_ILE.simulation) avec l'heure t de S : c'est ce que le rendu des nuages lit */
  function peindre(S, I, t) {
    var J = S.histoire(), C = I.champs, M = S.ile, n = M.n, l = M.l, h = M.h, i, c = S.oeil(t), et = Math.min(9, Math.max(3.5, c.r34 / c.rmw * 1.15)), tour = t * 0.6, mu = 0, mv = 0, k = 0;
    if (!C || C.pluie.length !== n) return null;
    S.champ(J.pluie, C.pluie, t); S.champ(J.cumul, C.cumul, t); S.champ(J.u, C.u, t); S.champ(J.v, C.v, t);
    for (i = 0; i < n; i++) {
      var X = ((i % l) - (l - 1) / 2) * M.dx - c.x, Y = (((i / l) | 0) - (h - 1) / 2) * M.dx - c.y, r = Math.hypot(X, Y) / c.rmw, d = bras(r, Math.atan2(Y, X), et, tour), p = C.pluie[i], z = M.z[i], q = Math.max(d * d * 5, 0.42 * Math.log(1 + p) * lisse(0.3, 0.8, r));
      C.nuage[i] = q; var haut = mix(2600, 13500, borne(Math.max(lisse(0.15, 0.95, d), lisse(2, 45, p) * 0.7), 0, 1)); C.haut[i] = Math.max(haut, z + 700); C.base[i] = 640 - 180 * lisse(2, 20, p) + 0.62 * Math.max(0, z - 640); C.sol[i] = lisse(0, 90, C.cumul[i]) * M.terre[i]; if (M.terre[i] > 0.5) { mu += C.u[i]; mv += C.v[i]; k++; }
    }
    mu /= k || 1; mv /= k || 1; var w = Math.hypot(mu, mv), Q = I.situation, proche = lisse(900000, 250000, Math.hypot(c.x, c.y));
    Q.u = Math.max(5, w * 1.3); Q.dir = (Math.atan2(-mu, mv) / RAD + 360) % 360; Q.zi = mix(2600, 12500, proche); Q.inst = 0.2 + 0.6 * proche; Q.couv = 0.35 + 0.45 * proche; Q.hum = 1.15; Q.ge = 14 * proche; Q.soleil = 1 - proche;
    return { x: c.u * M.relief.l - 0.5, y: c.v * M.relief.h - 0.5, rayon: c.rmw, etendue: c.rmw * et, force: 1, tour: tour };
  }

  /* ============ 7. Le rendu : rivières, routes, trajectoire, courant ============ */
  var VS_R = ['attribute vec3 aB; attribute vec4 aD; uniform vec2 uEcran; uniform float uLarg, uMin, uPres; uniform sampler2D tBas; uniform float uNb; varying vec4 vD; varying float vQ, vL;',
    /* un ruban toujours tourné vers l'œil : aB, le point suivant ; aD : côté, largeur, numéro (bassin ou heure), chemin parcouru */
    'void main(){ vec3 p = position, q = aB; float di = distance(cameraPosition, p); p = cameraPosition + (p - cameraPosition)*.9955; q = cameraPosition + (q - cameraPosition)*.9955; vec4 a = projectionMatrix*viewMatrix*vec4(p, 1.), b = projectionMatrix*viewMatrix*vec4(q, 1.); vec2 d = (b.xy/max(b.w, .01) - a.xy/max(a.w, .01))*uEcran; float l = length(d); d = l > 1e-4 ? d/l : vec2(1., 0.);',
    '  vQ = uNb > .5 ? texture2D(tBas, vec2((aD.z + .5)/uNb, .5)).r : 0.; float w = max(uMin, uLarg*aD.y*(1. + 2.4*vQ)*uEcran.y/max(di, 1.)); vL = w; vD = aD; float c = aD.x; a.xy += vec2(-d.y, d.x)*w/uEcran*c*a.w*2.; gl_Position = a; }'].join('\n');
  var TETE = 'uniform sampler2D tNua; uniform vec2 uVise; uniform float uAvecNuages, uVoile, uTemps, uT, uAlpha, uGain; uniform vec3 uLum, uCoul; varying vec4 vD; varying float vQ, vL;\nfloat perce(){ return uAvecNuages > .5 ? mix(1., texture2D(tNua, gl_FragCoord.xy/uVise).a, uVoile) : 1.; }\n';
  var FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  var FS_EAU = TETE + 'void main(){ float b = 1. - smoothstep(.55, 1., abs(vD.x)); float v = .5 + .5*sin(vD.w*46. - uTemps*(1.5 + 7.*vQ)); vec3 c = mix(vec3(.03, .10, .12), vec3(.17, .095, .045), smoothstep(.16, .6, vQ)); c += vec3(.20, .19, .17)*v*v*(.12 + .8*vQ); gl_FragColor = vec4(c*uLum*uGain, b*uAlpha*(.45 + .55*smoothstep(.02, .5, vQ))*min(1., vL*1.1)*perce());' + FIN;
  var FS_ROUTE = TETE + 'void main(){ float b = 1. - smoothstep(.5, 1., abs(vD.x)); gl_FragColor = vec4(uCoul*uLum*uGain, b*uAlpha*perce()*min(1., vL*.9));' + FIN;
  var FS_VIF = TETE + 'void main(){ float b = 1. - smoothstep(.35, 1., abs(vD.x)); float p = .72 + .28*sin(uTemps*3.2); gl_FragColor = vec4(uCoul*uGain*p, b*uAlpha*perce());' + FIN;
  var FS_TRACE = TETE + 'void main(){ float b = 1. - smoothstep(.4, 1., abs(vD.x)); float passe = 1. - smoothstep(uT - .15, uT + .15, vD.z); float tir = step(.45, fract(vD.z*.5)); float a = mix(.55*tir, .95, passe); gl_FragColor = vec4(mix(vec3(1.), uCoul, passe)*uGain, b*a*uAlpha*perce());' + FIN;
  /* la mer : les vraies longueurs d'onde (560 m pour une houle de 19 secondes), l'ombre de l'île, l'écume du bord. Le relief des vagues est renforcé pour se voir d'avion. */
  var VS_MER = 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vP = w.xyz; w.xyz = cameraPosition + (w.xyz - cameraPosition)*.9985; gl_Position = projectionMatrix*viewMatrix*w; }';
  var FS_MER = ['uniform sampler2D tNua, tExpo, tFin, tCote; uniform vec2 uVise, uEmprise; uniform float uAvecNuages, uVoile, uTemps, uAlpha, uGain, uM, uHs; uniform vec3 uLum, uSol; uniform vec4 uTr[9]; uniform float uPente[9]; varying vec3 vP;',
    'float perce(){ return uAvecNuages > .5 ? mix(1., texture2D(tNua, gl_FragCoord.xy/uVise).a, uVoile) : 1.; }',
    'float hh(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x*p.y); } float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }',
    'void main(){ vec2 m = vP.xz*uM, uv = vP.xz/uEmprise + .5; vec2 bo = min(uv, 1. - uv); float dedans = smoothstep(0., .02, min(bo.x, bo.y)); vec2 u1 = clamp(uv, .002, .998); float hs = mix(uHs, texture2D(tExpo, u1).r*16., dedans);',
    '  float terre = textureLod(tFin, u1, 0.).b*dedans; if (terre > .17) discard; float px = max(length(dFdx(m)), length(dFdy(m)));',
    '  vec2 g = vec2(0.); float cr = 0.; vec2 br = vec2(nn(m/2600.), nn(m/2600. + 9.)) - .5; for (int i = 0; i < 9; i++){ vec4 t = uTr[i]; float v = 1. - smoothstep(.7, 2.4, t.z*px); if (v <= 0.) continue; float a = dot(m + br*900., t.xy)*t.z - uTemps*t.w + float(i)*2.4; g += t.xy*cos(a)*uPente[i]*v; cr += sin(a)*uPente[i]*v; }',
    '  float part = hs/max(uHs, .3), s = -dot(g, normalize(uSol.xz + 1e-4))*part; float cl = clamp(s*2.6, -.55, .75);',
    '  float dc = texture2D(tCote, u1).r*2550. + (1. - dedans)*2550., large = smoothstep(.8, 7., hs), W = mix(35., 430., large), br2 = nn(m/330.)*.55 + nn(m/120. + 3.)*.3 + nn(m/48. + 7.)*.15;',
    '  float bande = 1. - smoothstep(.35, 1.15, dc/W + (br2 - .5)*1.1), rang = .5 + .5*sin(dc*.045 + uTemps*.5 + br2*5.); float ecume = bande*smoothstep(.3, 1.5, hs)*mix(.4, 1., smoothstep(.3, .8, rang*.55 + br2*.65))*(.6 + .4*large);',
    '  float mout = smoothstep(.72 - .2*large, 1., cr*1.4*part + (br2 - .5))*smoothstep(3.5, 7., hs)*(1. - smoothstep(60., 260., px))*.4; ecume = clamp(ecume + mout, 0., .95);',
    '  vec3 c = cl > 0. ? vec3(.55, .66, .74) : vec3(.004, .012, .025); float a = abs(cl)*(1. - ecume); c = mix(c, vec3(.86, .9, .9), ecume/max(ecume + a, 1e-3)); a = max(a, ecume);',
    '  gl_FragColor = vec4(c*uLum*uGain, a*uAlpha*perce());', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n');
  /* o : { THREE, scene, vue (KwFX_METEO_ILE.creer), simulation, meteo (KwFX_METEO_ILE.simulation), routes, rivieres,
           mer: KwFX_SIMULATION.mer(...), fin: l'image du relief fin }. La lave se branche ensuite : brancherLave({ laves, place: { x0, y0 } }), avec KwFX_LAVE chargé. */
  function creer(o) {
    var T3 = o.THREE, V = o.vue, S = o.simulation, I = o.meteo, M = S.ile, R = M.relief, g = new T3.Group(), libere = [], temps = 0; o.scene.add(g); var W = V.voile();
    function point(u, v, plus) { return V.monde(u * R.l - 0.5, v * R.h - 0.5, M.alt(u, v) + (plus == null ? 22 : plus)); }
    function uniformes(q) { return Object.assign({ tNua: W.tNua, uVise: W.uEcran, uAvecNuages: W.uAvecNuages, uVoile: { value: 1 }, uEcran: W.uEcran, uTemps: { value: 0 }, uT: { value: 0 }, uAlpha: { value: 1 }, uGain: { value: 1 }, uLum: { value: new T3.Color(1, 1, 1) }, uCoul: { value: new T3.Color(1, 1, 1) }, uLarg: { value: 0.1 }, uMin: { value: 0.5 }, uPres: { value: 1 }, tBas: { value: null }, uNb: { value: 0 } }, q); }
    /* L : liste de { p: [Vector3...], w: largeur, z: numéro ou fonction(i) } */
    function ruban(L, fs, q, ordre) {
      var nb = 0; L.forEach(function (e) { nb += Math.max(0, e.p.length - 1); }); var P = new Float32Array(nb * 12), B = new Float32Array(nb * 12), D = new Float32Array(nb * 16), X = new Uint32Array(nb * 6), k = 0;
      L.forEach(function (e) { var ch = 0; for (var i = 0; i + 1 < e.p.length; i++, k++) { var a = e.p[i], b = e.p[i + 1], d = a.distanceTo(b); for (var s = 0; s < 4; s++) { var fin = s > 1, c = fin ? b : a, f = fin ? [2 * b.x - a.x, 2 * b.y - a.y, 2 * b.z - a.z] : [b.x, b.y, b.z], j = k * 4 + s; P[j * 3] = c.x; P[j * 3 + 1] = c.y; P[j * 3 + 2] = c.z; B[j * 3] = f[0]; B[j * 3 + 1] = f[1]; B[j * 3 + 2] = f[2]; D[j * 4] = s % 2 ? 1 : -1; D[j * 4 + 1] = e.w; D[j * 4 + 2] = typeof e.z === 'function' ? e.z(i + (fin ? 1 : 0)) : e.z || 0; D[j * 4 + 3] = ch + (fin ? d : 0); } ch += d; X.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2], k * 6); } });
      var geo = new T3.BufferGeometry(); geo.setIndex(new T3.BufferAttribute(X, 1)); geo.setAttribute('position', new T3.BufferAttribute(P, 3)); geo.setAttribute('aB', new T3.BufferAttribute(B, 3)); geo.setAttribute('aD', new T3.BufferAttribute(D, 4));
      var mat = new T3.ShaderMaterial({ uniforms: uniformes(q), vertexShader: VS_R, fragmentShader: fs, transparent: true, depthWrite: false, side: T3.DoubleSide }), me = new T3.Mesh(geo, mat); me.frustumCulled = false; me.renderOrder = ordre || 4; g.add(me); libere.push(geo, mat); return me;
    }
    function chemin(q, pas) { var p = [], i, j; for (i = 0; i + 1 < q.length; i += 2) { if (i) { var L = Math.hypot((q[i] - q[i - 2]) * R.l, (q[i + 1] - q[i - 1]) * R.h), m = Math.ceil(L / (pas || 1.5)); for (j = 1; j < m; j++) p.push(point(q[i - 2] + (q[i] - q[i - 2]) * j / m, q[i - 1] + (q[i + 1] - q[i - 1]) * j / m)); } p.push(point(q[i], q[i + 1])); } return p; }
    var nbB = M.H ? M.H.nb : 1, bB = new Uint8Array(nbB * 4), tB = new T3.DataTexture(bB, nbB, 1, T3.RGBAFormat, T3.UnsignedByteType); tB.minFilter = tB.magFilter = T3.NearestFilter; tB.needsUpdate = true; libere.push(tB);
    var eaux = [], ci; for (ci = 0; ci < 3; ci++) (o.rivieres[ci] || []).forEach(function (q) { var m = (q.length >> 2) * 2, b = M.H ? M.H.idAt(q[m], q[m + 1]) : 0; eaux.push({ p: chemin(q), w: [1, 0.55, 0.3][ci], z: b }); });
    var mEau = ruban(eaux, FS_EAU, { tBas: { value: tB }, uNb: { value: nbB }, uLarg: { value: 0.2 }, uMin: { value: 0.12 } }, 4), mCote = null;
    /* le trait de côte, pour retrouver l'île sous les nuages quand on la voit de l'espace */
    (function () { var L = [], l = R.l, h = R.h, x, y, F2 = 2; function T(a, b) { return R.z[Math.min(h - 1, b) * l + Math.min(l - 1, a)] > 0.5 ? 1 : 0; } for (y = 0; y + F2 < h; y += F2) for (x = 0; x + F2 < l; x += F2) { var k = T(x, y) + 2 * T(x + F2, y) + 4 * T(x + F2, y + F2) + 8 * T(x, y + F2); if (!k || k === 15) continue; var m = F2 / 2, n1 = [x + m, y], e1 = [x + F2, y + m], s1 = [x + m, y + F2], o1 = [x, y + m], c = { 1: [o1, n1], 2: [n1, e1], 3: [o1, e1], 4: [e1, s1], 5: [o1, n1], 6: [n1, s1], 7: [o1, s1], 8: [s1, o1], 9: [n1, s1], 10: [n1, e1], 11: [e1, s1], 12: [o1, e1], 13: [n1, e1], 14: [o1, n1] }[k]; L.push({ p: c.map(function (q) { return V.monde(q[0], q[1], 60); }), w: 1, z: 0 }); } mCote = ruban(L, FS_VIF.replace('.72 + .28*sin(uTemps*3.2)', '1.'), { uLarg: { value: 0.0001 }, uMin: { value: 0.75 }, uCoul: { value: new T3.Color(1, 0.96, 0.82) } }, 10); })();
    var rues = []; [1, 2, 3].forEach(function (c) { (o.routes[c] || []).forEach(function (q) { rues.push({ p: chemin(q, 2.5), w: [0, 1, 0.75, 0.5][c], z: 0 }); }); });
    var mRoute = ruban(rues, FS_ROUTE, { uLarg: { value: 0.11 }, uMin: { value: 0.3 }, uCoul: { value: new T3.Color(0.62, 0.58, 0.5) } }, 5);
    var mFerme = null, clef = null, mTrace = null, mOeil = null, epi = null, couA = new Float32Array(M.n), voileF = 1, montre = { routes: true, fermes: true, trace: true };
    function fermes(t) {
      var J = S.histoire(), k = Math.round(t), F = J.fermes ? J.fermes[Math.min(k, J.N - 1)] : []; if (F === clef) return; clef = F; if (mFerme) { g.remove(mFerme); mFerme.geometry.dispose(); mFerme.material.dispose(); mFerme = null; } if (!F.length) return;
      var G = M.G; mFerme = ruban(F.map(function (e) { var a = G.A[e], b = G.B[e], u1 = G.U[a], v1 = G.V[a], u2 = G.U[b], v2 = G.V[b], mu = (u1 + u2) / 2, mv = (v1 + v2) / 2, L = Math.hypot(u2 - u1, v2 - v1) || 1e-6, d = Math.max(L / 2, 0.0022); return { p: [point(mu - (u2 - u1) / L * d, mv - (v2 - v1) / L * d, 60), point(mu, mv, 60), point(mu + (u2 - u1) / L * d, mv + (v2 - v1) / L * d, 60)], w: G.C[e] < 3 ? 1.5 : 1, z: 0 }; }), FS_VIF, { uLarg: { value: 0.3 }, uMin: { value: 1.7 }, uCoul: { value: new T3.Color(1, 0.16, 0.06) } }, 8);
    }
    function trajet() {
      [mTrace, mOeil].forEach(function (m) { if (m) { g.remove(m); m.geometry.dispose(); m.material.dispose(); } }); mTrace = mOeil = null; epi = S.episode(); if (!epi || !epi.points) return; var P = epi.points, a = P[0][0], b = P[P.length - 1][0], p = [], T = [], t;
      for (t = a; t <= b; t += 0.5) { var c = S.oeil(t); p.push(V.monde(c.u * R.l - 0.5, c.v * R.h - 0.5, 260)); T.push(t); } mTrace = ruban([{ p: p, w: 1, z: function (i) { return T[i]; } }], FS_TRACE, { uLarg: { value: 0.02 }, uMin: { value: 1.3 }, uCoul: { value: new T3.Color(1, 0.62, 0.12) } }, 9);
      var an = []; for (t = 0; t <= 72; t++) an.push(new T3.Vector3(Math.cos(t / 36 * Math.PI), 0, Math.sin(t / 36 * Math.PI))); mOeil = ruban([{ p: an, w: 1, z: 0 }], FS_VIF.replace('.72 + .28*sin(uTemps*3.2)', '1.'), { uLarg: { value: 0.02 }, uMin: { value: 1 }, uCoul: { value: new T3.Color(1, 0.62, 0.12) } }, 9);
    }
    /* la mer */
    var merV = null; if (o.mer && o.fin) (function () {
      var X = o.mer, bE = new Uint8Array(X.l * X.h), tE = new T3.DataTexture(bE, X.l, X.h, T3.RedFormat, T3.UnsignedByteType), tr = [], k; tE.magFilter = tE.minFilter = T3.LinearFilter; tE.unpackAlignment = 1; var bC = cotier(R), tC = new T3.DataTexture(bC, R.l, R.h, T3.RedFormat, T3.UnsignedByteType); tC.magFilter = tC.minFilter = T3.LinearFilter; tC.unpackAlignment = 1; tC.needsUpdate = true; libere.push(tC); for (k = 0; k < 9; k++) tr.push(new T3.Vector4(1, 0, 0.02, 0.4));
      var u = uniformes({ tExpo: { value: tE }, tCote: { value: tC }, tFin: { value: o.fin }, uEmprise: { value: new T3.Vector2(R.l * R.pas * V.echelle, R.h * R.pas * V.echelle) }, uM: { value: 1 / V.echelle }, uHs: { value: 1 }, uSol: { value: new T3.Vector3(0.4, 0.8, 0.3) }, uTr: { value: tr }, uPente: { value: new Float32Array(9) } }), cote = R.l * R.pas * V.echelle * 3, geo = new T3.PlaneGeometry(cote, cote), mat = new T3.ShaderMaterial({ uniforms: u, vertexShader: VS_MER, fragmentShader: FS_MER, transparent: true, depthWrite: false }), me = new T3.Mesh(geo, mat);
      me.rotation.x = -Math.PI / 2; me.position.y = 0.03; me.frustumCulled = false; me.renderOrder = 2; g.add(me); libere.push(geo, mat, tE); merV = { mesh: me, u: u, bE: bE, tE: tE, clef: '', champ: null, trains: [] };
    })();
    /* neuf ondes autour de la direction et de la période de chaque train ; la carte des côtes n'est refaite que si la mer a changé */
    function majMer(t) {
      var L = vagues(S, t), X = o.mer, clef = L.map(function (e) { return [e.hauteur.toFixed(1), e.periode.toFixed(0), (e.direction / 4).toFixed(0)].join(); }).join('|'); merV.trains = L; if (clef === merV.clef) return; merV.clef = clef; merV.champ = X.carte(L, merV.champ); for (var i = 0; i < merV.bE.length; i++) merV.bE[i] = borne(merV.champ[i] / 16, 0, 1) * 255; merV.tE.needsUpdate = true; merV.u.uHs.value = Math.max(0.3, total(L));
      for (i = 0; i < 9; i++) { var e = L.length > 1 ? L[i < 3 ? 0 : 1] : L[0], n9 = L.length > 1 ? (i < 3 ? 3 : 6) : 9, j = i < 3 || L.length < 2 ? i : i - 3, c = (j + 0.5) / n9 - 0.5, dir = (e.direction + 180 + c * (e.serre > 15 ? 26 : 70)) * RAD, T = e.periode * (1 + 0.32 * (((j * 5) % n9) / n9 - 0.45)), kk = 4 * Math.PI * Math.PI / (9.81 * T * T); merV.u.uTr.value[i].set(Math.sin(dir), -Math.cos(dir), kk, 2 * Math.PI / T * 3); merV.u.uPente.value[i] = e.hauteur / 4 / Math.sqrt(n9 / 2) * kk * 5; }
    }
    /* la lave, dessinée par KwFX_LAVE et posée sur l'île */
    var laveV = null, LV = null; function brancherLave(q) { if (laveV || !global.KwFX_LAVE || !q || !q.laves) return laveV; LV = q.laves; var D0 = q.place || {}, gl = new T3.Group(), f0 = R.pas / LV.relief.pas, cx = (D0.x0 + (LV.l - 1) / 2 + 0.5) / f0 - 0.5, cy = (D0.y0 + (LV.h - 1) / 2 + 0.5) / f0 - 0.5, coin = V.monde(cx, cy, 0); gl.position.set(coin.x, 0, coin.z); gl.visible = false; o.scene.add(gl); laveV = global.KwFX_LAVE.creer({ THREE: T3, scene: gl, relief: LV.relief, simulation: LV, echelle: V.echelle, exag: V.exag, posee: true, voile: W, mer: false, qualite: o.qualite == null ? 1 : o.qualite, sol: q.sol || null }); if (laveV) { laveV.pere = gl; A.lave = laveV; } return laveV; }
    var A = {
      actif: true, groupe: g, lave: null, brancherLave: brancherLave, vagues: function () { return merV ? merV.trains : []; }, montrer: function (q) { Object.assign(montre, q || {}); return A; },
      /* la lumière du moment : couleur (r, v, b), gain du rendu ; voile : 1, les nuages cachent ; 0, on voit à travers */
      lumiere: function (c, gain, voile) { voileF = voile == null ? voileF : voile; g.children.forEach(function (m) { var u = m.material.uniforms; u.uLum.value.setRGB(c[0], c[1], c[2]); u.uGain.value = gain == null ? 1 : gain; u.uVoile.value = voileF; }); return A; },
      /* le soleil de la mer et de la lave ; nuit : 0 à 1 */
      soleil: function (dir, coul, force, ciel, nuit, gain) { if (merV) merV.u.uSol.value.set(dir[0], dir[1], dir[2]); if (laveV) { laveV.soleil(dir, coul, force).ambiance(ciel, [ciel[0] * 0.3, ciel[1] * 0.26, ciel[2] * 0.2]).regler({ gain: gain * (1 - 0.62 * nuit), nuit: nuit, lueur: 0.5 + 0.5 * nuit, emission: 0.4 + 0.6 * nuit, vent: [-0.9, 0, -0.35], hauteurEcran: W.uEcran.value.y || 800 }); } return A; },
      /* met tout à l'heure t : ciel, rivières, routes, courant */
      maj: function (t, dt, cam) {
        temps += dt || 0; if (S.episode() !== epi) trajet(); var J = S.histoire(), b, i, d = cam ? cam.position.length() : 200, calme = epi && epi.type !== 'cyclone';
        if (merV && epi) { majMer(t); merV.mesh.material.uniforms.uAlpha.value = lisse(1600, 500, d); merV.mesh.visible = montre.mer !== false && d < 1600; }
        if (laveV) { var oui = !!(epi && epi.lave && LV.donnees()); laveV.pere.visible = oui; if (oui) { LV.aller(t); laveV.maj(dt); } }
        if (calme) { V.cyclone(null); if (mTrace) mTrace.visible = false; if (mOeil) mOeil.visible = false; if (mFerme) mFerme.visible = false; if (epi !== A._calme) { A._calme = epi; bB.fill(0); tB.needsUpdate = true; V.courant(null); clef = null; } }
        else if (J && epi) { A._calme = null;
          V.cyclone(Object.assign(peindre(S, I, t) || {}, { partout: d > 760 })); if (M.H) { for (b = 0; b < nbB; b++) { var k = borne(Math.floor(t), 0, J.N - 1), k2 = Math.min(J.N - 1, k + 1), f = t - k; bB[b * 4] = borne(J.q[k * nbB + b] * (1 - f) + J.q[k2 * nbB + b] * f, 0, 1) * 255; } tB.needsUpdate = true; }
          fermes(t); if (M.com) { var a0 = borne(Math.floor(t), 0, J.N - 1), a1 = Math.min(J.N - 1, a0 + 1), fr = t - a0; for (i = 0; i < M.n; i++) { var c = M.com[i], x = c < 0 ? 0 : J.coupe[a0 * J.nc + c] * (1 - fr) + J.coupe[a1 * J.nc + c] * fr; couA[i] = c < 0 ? 1 : hacher(i, 3) < x * 1.02 ? 0.03 : 1; } V.courant(couA); }
          if (mTrace) mTrace.material.uniforms.uT.value = t; if (mOeil) { var o1 = S.oeil(t), p = V.monde(o1.u * R.l - 0.5, o1.v * R.h - 0.5, 260), ry = o1.rmw * V.echelle, ps = mOeil.geometry.attributes.position, bs = mOeil.geometry.attributes.aB, q; for (q = 0; q < ps.count; q++) { var s = (q >> 2) + ((q & 3) > 1 ? 1 : 0), an = s / 36 * Math.PI, a2 = (s + 1) / 36 * Math.PI; ps.setXYZ(q, p.x + Math.cos(an) * ry, p.y, p.z + Math.sin(an) * ry); bs.setXYZ(q, p.x + Math.cos(a2) * ry, p.y, p.z + Math.sin(a2) * ry); } ps.needsUpdate = bs.needsUpdate = true; mOeil.visible = montre.trace; }
        }
        if (mTrace) mTrace.visible = montre.trace && !calme; if (mFerme) mFerme.visible = montre.fermes && !calme; mRoute.visible = montre.routes && d < 420; mRoute.material.uniforms.uAlpha.value = 0.75 * lisse(420, 160, d); mEau.material.uniforms.uAlpha.value = lisse(1500, 500, d); g.children.forEach(function (m) { m.material.uniforms.uTemps.value = temps; }); mCote.visible = d > 700; mCote.material.uniforms.uAlpha.value = lisse(700, 1300, d) * 0.9; mCote.material.uniforms.uVoile.value = 0.25; return A;
      },
      etat: function () { return { rivieres: eaux.length, routes: rues.length, coupures: clef ? clef.length : 0, objets: g.children.length, mer: merV ? merV.trains : null, lave: laveV && laveV.pere.visible ? laveV.etat() : null }; },
      liberer: function () { o.scene.remove(g); if (laveV) { laveV.liberer(); o.scene.remove(laveV.pere); } [mFerme, mTrace, mOeil].forEach(function (m) { if (m) { m.geometry.dispose(); m.material.dispose(); } }); libere.forEach(function (q) { q.dispose(); }); A.actif = false; }
    };
    return A;
  }

  /* ============ 8. La mer : la houle du moment et ce qui en arrive sur chaque côte ============ */
  /* Les vagues d'un cyclone partent du mur de l'œil (hauteur d'après la pression, loi rapide de Hsu et al., NOAA), voyagent à leur vitesse de groupe et
     s'usent avec la distance ; l'alizé garde sa mer de fond. Sur la côte, on compte la part du large d'où la houle peut venir en ligne droite : l'île se fait de
     l'ombre à elle-même. REPÈRE : ni la remontée du fond ni le contour des caps (réfraction) ne sont calculés, faute de carte du fond. */
  var NDIR = 36;
  function mer(o) {
    var R = o.relief, l = R.l >> 1, h = R.h >> 1, n = l * h, terre = new Uint8Array(n), ouvert = [], x, y, d;
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var i = y * 2 * R.l + x * 2, s = (R.z[i] > 0.5) + (R.z[i + 1] > 0.5) + (R.z[i + R.l] > 0.5) + (R.z[i + R.l + 1] > 0.5); terre[y * l + x] = s > 1 ? 1 : 0; }
    /* un balayage par direction : une case voit le large si la case d'avant, du côté d'où vient la houle, le voit */
    for (d = 0; d < NDIR; d++) {
      var a = d / NDIR * 2 * Math.PI, ux = Math.sin(a), uy = -Math.cos(a), maj = Math.abs(ux) >= Math.abs(uy), k = maj ? uy / Math.abs(ux) : ux / Math.abs(uy), sg = maj ? (ux > 0 ? 1 : -1) : (uy > 0 ? 1 : -1), na = maj ? l : h, nb = maj ? h : l, V = new Float32Array(n), p, q;
      for (p = 0; p < na; p++) { var a0 = sg > 0 ? na - 1 - p : p; for (q = 0; q < nb; q++) { var id = maj ? q * l + a0 : a0 * l + q; if (terre[id]) { V[id] = 0; continue; } if (!p) { V[id] = 1; continue; } var r = q + k, r0 = Math.floor(r), f = r - r0, pa = a0 + sg, g = function (c) { return c < 0 || c >= nb ? 1 : V[maj ? c * l + pa : pa * l + c]; }; V[id] = g(r0) * (1 - f) + g(r0 + 1) * f; } }
      ouvert.push(V);
    }
    function poids(dir, serre) { var W = [], t = 0, j; for (j = 0; j < NDIR; j++) { var c = Math.cos((j * 360 / NDIR - dir) * RAD / 2), w = Math.pow(Math.max(0, Math.abs(c)), 2 * serre); W.push(w); t += w; } return W.map(function (w) { return w / t; }); }
    var api = { l: l, h: h, terre: terre, ouvert: ouvert,
      /* L : [{ hauteur, periode, direction, serre }] ; rend la hauteur significative en chaque point, en mètres */
      carte: function (L, sortie) { var S = sortie || new Float32Array(n), i, j; S.fill(0); L.forEach(function (e) { var W = poids(e.direction, e.serre || 12), H2 = e.hauteur * e.hauteur; for (j = 0; j < NDIR; j++) { if (W[j] < 0.004) continue; var w = W[j] * H2, V = ouvert[j]; for (i = 0; i < n; i++) S[i] += V[i] * w; } }); for (i = 0; i < n; i++) S[i] = Math.sqrt(S[i]); return S; },
      /* au bord de l'eau, le plus près du point (u, v) */
      lieu: function (u, v, L) { var x = borne(u * l | 0, 0, l - 1), y = borne(v * h | 0, 0, h - 1), best = -1, bd = 1e9, a, b, r = 14; for (b = -r; b <= r; b++) for (a = -r; a <= r; a++) { var X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= l || Y >= h || terre[Y * l + X]) continue; var D = a * a + b * b; if (D < bd) { bd = D; best = Y * l + X; } } if (best < 0) return null; var s = 0; L.forEach(function (e) { var W = poids(e.direction, e.serre || 12), p = 0; for (a = 0; a < NDIR; a++) p += W[a] * ouvert[a][best]; s += p * e.hauteur * e.hauteur; }); return { hauteur: Math.sqrt(s), distance: Math.sqrt(bd) * R.pas * 2 }; } };
    return api;
  }
  /* la distance à la côte en mer, par pas de 10 m (0 à 2 550 m) : deux passages sur la grille du relief */
  function cotier(R) { var l = R.l, h = R.h, D = new Float32Array(l * h), a = R.pas, b = a * 1.4142, x, y, i, B = new Uint8Array(l * h); for (i = 0; i < D.length; i++) D[i] = R.z[i] > 0.5 ? 0 : 1e6; for (y = 0; y < h; y++) for (x = 0; x < l; x++) { i = y * l + x; var v = D[i]; if (x) v = Math.min(v, D[i - 1] + a); if (y) { v = Math.min(v, D[i - l] + a); if (x) v = Math.min(v, D[i - l - 1] + b); if (x < l - 1) v = Math.min(v, D[i - l + 1] + b); } D[i] = v; } for (y = h - 1; y >= 0; y--) for (x = l - 1; x >= 0; x--) { i = y * l + x; v = D[i]; if (x < l - 1) v = Math.min(v, D[i + 1] + a); if (y < h - 1) { v = Math.min(v, D[i + l] + a); if (x) v = Math.min(v, D[i + l - 1] + b); if (x < l - 1) v = Math.min(v, D[i + l + 1] + b); } D[i] = v; B[i] = Math.min(255, Math.max(0, v - a * 0.5) / 10); } return B; }
  var ALIZE_MER = { hauteur: 1.7, periode: 8, direction: 115, serre: 5, nom: 'mer de l\'alizé' };
  /* les trains de vagues à l'heure t : la mer de l'alizé, et la houle du cyclone ou du grand Sud */
  function vagues(S, t) {
    var E = S.episode(); t = t == null ? S.heure() : t; if (!E) return [ALIZE_MER]; var L = [Object.assign({}, ALIZE_MER)];
    if (E.houle) { var P = E.houle, k = 1; while (k < P.length - 1 && P[k][0] < t) k++; var a = P[k - 1], b = P[k], f = borne((t - a[0]) / (b[0] - a[0]), 0, 1), m = [0, 1, 2, 3].map(function (i) { return mix(a[i], b[i], f); }); L.push({ hauteur: m[1], periode: m[2], direction: m[3], serre: 22, nom: 'houle australe' }); return L; }
    if (E.type && E.type !== 'cyclone') return L;
    var c = S.oeil(t), r, T, H0, i; for (i = 0, T = t; i < 5; i++) { c = S.oeil(T); r = Math.max(1000, Math.hypot(c.x, c.y)); H0 = 0.2 * Math.max(0, 1010 - (c.pression || 980)); var per = 12.1 * Math.sqrt(Math.max(0.5, H0) / 9.81); T = t - r / (0.78 * per) / 3600; }
    var x = r / c.rmw, H = H0 * (x > 1 ? 1 / Math.sqrt(x) : 0.62 + 0.38 * x), dir = (Math.atan2(c.x, -c.y) / RAD + 360) % 360; per = 12.1 * Math.sqrt(Math.max(0.5, H0) / 9.81);
    L.push({ hauteur: H, periode: per, direction: dir, serre: mix(3, 14, lisse(1.5, 8, x)), nom: 'houle du cyclone' }); return L;
  }
  function total(L) { return Math.sqrt(L.reduce(function (s, e) { return s + e.hauteur * e.hauteur; }, 0)); }

  /* ============ 9. La lave : deux éruptions rejouées à l'avance par KwFX_LAVE (outils/kwfx-simulation/laves.cjs) ============ */
  function octets64(b) { if (typeof Buffer !== 'undefined' && Buffer.from) return new Uint8Array(Buffer.from(b, 'base64')); var s = global.atob(b), o = new Uint8Array(s.length), i; for (i = 0; i < o.length; i++) o[i] = s.charCodeAt(i); return o; }
  /* o : { donnees: KW_LAVES, relief: KwFX_LAVE.relief(...), haut(x, y) : altitude du sol dessiné, en points de ce relief }. L'objet rendu se donne tel quel à KwFX_LAVE.creer. */
  function laves(o) {
    var D = o.donnees, R = o.relief, l = R.l, h = R.h, n = l * h, C = { sol0: new Float32Array(n), ep: new Float32Array(n), te: new Float32Array(n), fige: new Float32Array(n), croute: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n) }, PX = new Float32Array(n), PY = new Float32Array(n), prets = {}, E = null, B = null, T = -1, tour = 0, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { i = y * l + x; var f = R.z[i], g = o.haut ? o.haut(x, y) : f; C.sol0[i] = Math.max(f, g) + (f > 0.5 ? 3 : 1); var a = R.z[y * l + Math.min(l - 1, x + 1)] - R.z[y * l + Math.max(0, x - 1)], b = R.z[Math.min(h - 1, y + 1) * l + x] - R.z[Math.max(0, y - 1) * l + x], m = Math.hypot(a, b) || 1; PX[i] = -a / m; PY[i] = -b / m; }
    C.sol = C.sol0;
    function etatA(t) { var M = E.mesures, k = 1; while (k < M.length - 1 && M[k][0] < t) k++; var a = M[k - 1], b = M[k], f = borne((t - a[0]) / (b[0] - a[0] || 1), 0, 1); return { heures: t, volume: mix(a[1], b[1], f), surface: mix(a[2], b[2], f), front: k === 1 ? mix(E.bouche[2], b[3], f) : mix(a[3], b[3], f), largeurMer: mix(a[4], b[4], f), debit: debitA(t), route: !!E.evenements.route && t >= E.evenements.route[0], mer: !!E.evenements.mer && t >= E.evenements.mer[0] }; }
    function debitA(t) { var Q = E.debits, k; if (t >= E.fin) return 0; for (k = 1; k < Q.length; k++) if (t <= Q[k][0]) { var a = Q[k - 1], b = Q[k]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); } return 0; }
    var api = {
      relief: R, l: l, h: h, champs: C, episodes: Object.keys(D.eruptions), donnees: function () { return E; },
      preparer: function (id) { var e = D.eruptions[id]; if (!e) return Promise.reject(new Error('éruption inconnue : ' + id)); if (e !== E) api.vider(); if (prets[id]) { E = e; B = prets[id]; T = -1; return Promise.resolve(api); } return new Response(new Blob([octets64(e.d)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function (b) { var A = new Uint8Array(b), m = e.boite[2] * e.boite[3], N = e.heures.length, p, f, q; for (p = 0; p < 4; p++) for (f = 1; f < N; f++) { var d = (p * N + f) * m; for (q = 0; q < m; q++) A[d + q] += A[d + q - m]; } prets = {}; prets[id] = A; E = e; B = A; T = -1; return api; }); },
      vider: function () { C.ep.fill(0); C.te.fill(0); C.fige.fill(0); C.croute.fill(0); E = B = null; T = -1; tour++; return api; },
      aller: function (t) {
        if (!B) return api; t = borne(t, 0, E.heures[E.heures.length - 1]); if (Math.abs(t - T) < 0.004) return api; T = t; tour++; var X = E.boite, m = X[2] * X[3], N = E.heures.length, k = 1, q, a, b; while (k < N - 1 && E.heures[k] < t) k++; var f = borne((t - E.heures[k - 1]) / (E.heures[k] - E.heures[k - 1]), 0, 1), s1 = E.echelles[0] / 961, s2 = E.echelles[1] / 961;
        for (q = 0; q < m; q++) { var i = (X[1] + (q / X[2] | 0)) * l + X[0] + q % X[2], A = (k - 1) * m + q, Z = k * m + q, e0 = B[A] * B[A] * s1, e1 = B[Z] * B[Z] * s1, g0 = B[N * m + A] * B[N * m + A] * s2, g1 = B[N * m + Z] * B[N * m + Z] * s2, fq = f; if (e0 + g0 <= 0 && e1 + g1 > 0) fq = lisse(0, 0.35, f - hacher(q, 7) * 0.65);   /* le front avance case par case, il n'apparaît pas en fondu */
          C.ep[i] = mix(e0, e1, fq); C.fige[i] = mix(g0, g1, fq); a = mix(B[2 * N * m + A], B[2 * N * m + Z], fq) / 31; b = mix(B[3 * N * m + A], B[3 * N * m + Z], fq) / 31; var v = C.ep[i] > 0.05 ? a * (1.05 - b) * 0.42 : 0; C.te[i] = a; C.croute[i] = C.ep[i] > 0.02 ? mix(1, b, 0.5 + 0.5 * lisse(0.5, 0.85, a)) : 1; C.vx[i] = PX[i] * v; C.vy[i] = PY[i] * v; }
        return api;
      },
      etat: function () { return Object.assign({ pas: tour }, E ? etatA(Math.max(0, T)) : {}); }, a: etatA,
      bouches: function () { var d = E ? debitA(Math.max(0, T)) : 0; return d > 0.5 ? [{ x: E.bouche[0], y: E.bouche[1], debit: d, fissure: true, actif: true }] : []; },
      vapeurs: function () { var r = [], X = E && E.boite, q; if (!X) return r; for (q = 0; q < X[2] * X[3] && r.length < 40; q++) { var i = (X[1] + (q / X[2] | 0)) * l + X[0] + q % X[2]; if (R.z[i] <= 0.5 && C.ep[i] > 0.3 && C.te[i] > 0.12) r.push([i % l, i / l | 0]); } return r.length < 7 ? r : [0, 0, 1, 0, 2].map(function (k) { return r[Math.floor((k + 0.5) / 3 * r.length)]; }); }
    };
    return api;
  }
  var SAVOIR = {
    sujet: 'simulation de l\'île : un jour réel rejoué sur le vrai relief', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-simulation.js',
    resume: 'Rejoue un jour réel de La Réunion et le compare à ce qui s\'est passé. Cyclones Garance, Belal, Gamède et Dina sur leur trajectoire officielle : vent, pluie de relief, rivières, radiers, éboulis, communes isolées, courant, vagues. Éruptions d\'avril 2007 et de février 2026 : la coulée avance sur le relief, coupe la route, entre dans la mer. Houle australe de mai 2007 : ce qui arrive sur chaque côte. Deux jours ordinaires. Relie KwFX_METEO_ILE, KwFX_LAVE, KwFX_OMBRES_ILE et KwFX_CHAINE sur une seule horloge.',
    quand: ['raconter un cyclone, une éruption ou une grande houle qui a vraiment eu lieu', 'jeu de gestion de crise sur l\'île', 'montrer pourquoi il pleut plus dans les Hauts', 'montrer quelle côte reçoit la houle', 'comparer un calcul et des mesures avec une classe'],
    regles: [
      'Montrer le calcul à côté de la mesure, y compris quand il se trompe. Dire quel jour a servi au réglage et lequel est un contrôle à l\'aveugle.',
      'Une seule horloge : tout se lit à l\'heure t (S.aller), rien n\'avance de son côté. On peut donc reculer.',
      'Calculer d\'abord, dessiner ensuite : la pluie, les crues, les routes et la lave se vérifient sous Node, sans image.',
      'L\'eau suit les vraies rivières : graver leur lit dans un relief réduit avant de tracer les bassins, sinon un cirque se vide du mauvais côté.',
      'Les grandes routes ont des ponts : ne poser des radiers que sur les petites.',
      'Une commune est isolée quand son bourg ne rejoint plus ni Saint-Denis ni Saint-Pierre : partir de la mairie, pas du centre de la carte de la commune.',
      'Une simulation longue (la lave) se calcule à l\'avance et se range en images successives compressées : la page reste rapide et l\'histoire se parcourt dans les deux sens.',
      'La nuit fait voir la lave, le jour montre qu\'une coulée refroidie est noire. À grande vitesse, figer l\'heure de la lumière : jamais d\'alternance rapide du jour et de la nuit.',
      'La houle garde sa vraie longueur (1,56 fois le carré de la période, 560 m pour 19 secondes) et sa direction ; seul son relief est renforcé pour se voir d\'avion.',
      'Ton doux : ni maison détruite ni victime à l\'écran. Rappeler que seules comptent la vigilance de Météo-France, l\'Observatoire volcanologique et la préfecture.'
    ],
    pieges: [
      'La plus forte pluie d\'un cyclone vient du relief, pas du cyclone seul : sans le terme de pente, les Hauts sortent trois fois trop secs.',
      'Un voile d\'horizon à zéro doit être retiré, pas mélangé à du noir : la mer vue de l\'espace devenait noire.',
      'Les textures de la carte peuvent ne pas avoir de mipmaps : pour l\'écume du bord, calculer la distance à la côte.',
      'Poser la lave sur un autre terrain : altitudes prises au-dessus de ce terrain, fondu de la lueur au bord de la découpe.'
    ],
    sources: ['Trajectoires officielles de Météo-France La Réunion (data.gouv.fr, Licence Ouverte 2.0)', 'Pluie : Tuleya et al. 2007 (R-CLIPER), Smith et Barstad 2004 ; vagues : Hsu et al. (NOAA)', 'Avril 2007 : Fournaise.info, L. Michon (Université de La Réunion), Bachèlery et al. 2010, Rhéty et al. 2017', 'Février 2026 : bulletins de l\'OVPF-IPGP', 'Houle de mai 2007 : DEAL Réunion, ESA, vie-publique.fr', 'Relief Terrarium, routes OpenStreetMap, rivières TCO (carte 3D du Studio)'],
    limites: ['Modèle simple, pas une prévision.', 'Radiers, éboulis, débit de lave heure par heure : repères.', 'Gamède : la quantité totale de pluie est réglée sur les mesures.', 'Pas de carte du fond de la mer : ni remontée de la houle ni contour des caps.', 'Tunnels de lave pour l\'éruption de février 2026 seulement.', 'Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  global.KwFX_SIMULATION = { version: VERSION, versUV: versUV, trajectoire: trajectoire, profil: profil, pluieLarge: pluieLarge, fourier: fourier, atmosphere: atmosphere, ile: ile, simulation: simulation, peindre: peindre, creer: creer, mer: mer, vagues: vagues, hauteurTotale: total, laves: laves, bras: bras, EPISODES: EPISODES, STATIONS: ST, REGLAGES: REGLAGES, COURANT: COURANT, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, global.KwFX_SIMULATION);
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_SIMULATION;
})(typeof window !== 'undefined' ? window : globalThis);
