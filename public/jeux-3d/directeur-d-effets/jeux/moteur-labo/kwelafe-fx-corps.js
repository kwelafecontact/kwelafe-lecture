/* KwFX Corps 1.0 : des objets de La Réunion qui ont un vrai poids.
 *   Calcul pur (testé sous Node) : pesanteur de l'île, air, matières, masse et inertie d'un maillage, traînée, vent, poussée de l'eau, seuils, lancer.
 *   Le contact entre les objets est calculé par Rapier (Dimforge, Apache-2.0, jeux/commun/vendor/rapier.mjs) ; ce module lui donne les vrais objets
 *   et tout ce qu'il ne connaît pas : l'air, le vent, l'eau, la terre battue qui freine ce qui roule.
 *     const RAPIER = (await import('../commun/vendor/rapier.mjs')).default; await RAPIER.init();
 *     const M = KwFX_CORPS.monde({ RAPIER, altitude: 30 });
 *     M.sol('terre'); const c = M.poser('coco', [0, 5, 0]);
 *     M.maj(dt);  c.lire(objetThree);            // position et rotation, lissées entre deux pas de calcul
 *     M.vent(120, [1, 0, 0]);                    // rafales de 120 km/h à dix mètres du sol
 *     M.prendre(c, point); M.tirer(point); M.lacher();   // le doigt tire avec une vraie force
 *   Aucun moteur modifié. Ce n'est pas un outil de sécurité : les seuils de vent sont des repères. */
(function (global) {
  'use strict';
  var VERSION = '1.0', PI = Math.PI;
  /* ---------------------------------------------------------------- petits calculs */
  function bo(x, a, b) { return x < a ? a : x > b ? b : x; }
  function add(a, b, k) { k = k == null ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function lon(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function tourner(q, v) { var x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; }
  function detourner(q, v) { return tourner([-q[0], -q[1], -q[2], q[3]], v); }
  function qmul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function qaxe(axe, a) { var n = lon(axe) || 1, s = Math.sin(a / 2) / n; return [axe[0] * s, axe[1] * s, axe[2] * s, Math.cos(a / 2)]; }
  function hasard(g) { var s = (g || 974) >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------------------------------------------------------------- la pesanteur et l'air de l'île */
  /* pesanteur normale (WGS 84) à la latitude de l'île, diminuée avec l'altitude : 9,787 à Saint-Denis, 9,778 au Piton des Neiges */
  function pesanteur(latitude, altitude) {
    var s = Math.sin((latitude == null ? -21.1 : latitude) * PI / 180), s2 = s * s, h = altitude || 0, a = 6378137, f = 1 / 298.257223563, m = 0.00344978650684;
    var g0 = 9.7803253359 * (1 + 0.00193185265241 * s2) / Math.sqrt(1 - 0.00669437999013 * s2);
    return g0 * (1 - 2 / a * (1 + f + m - 2 * f * s2) * h + 3 * h * h / (a * a));
  }
  /* masse d'un mètre cube d'air, en kilos : 27 degrés au bord de la mer si on ne dit rien */
  function air(altitude, auNiveauMer) { var h = altitude || 0, T = (auNiveauMer == null ? 27 : auNiveauMer) + 273.15 - 0.0065 * h, p = 101325 * Math.pow(1 - 0.0065 * h / 288.15, 5.2559); return p / (287.05 * T); }
  /* le vent près du sol est plus faible que celui des bulletins, donné à dix mètres (loi de puissance des rafales, repère) */
  function ventA(z, v10) { return v10 * Math.pow(bo(z, 0.25, 60) / 10, 0.11); }

  /* ---------------------------------------------------------------- les matières : kilos par mètre cube, rebond, frottement, freinage de ce qui roule */
  var MATIERES = {
    basalte: { rho: 2884, e: 0.53, mu: 0.62, roule: 0.03, preuve: 'source', dit: 'Laves du Piton de la Fournaise : 2 884 kg par mètre cube de roche pleine. Rebond 0,48 à 0,58 sur la roche (étude RN5, Cilaos).' },
    graton: { rho: 1600, e: 0.3, mu: 0.8, roule: 0.08, preuve: 'source', dit: 'Scories les plus denses de l\'éruption de juin 2014 : 1 600 kg par mètre cube.' },
    ponce: { rho: 400, e: 0.2, mu: 0.8, roule: 0.08, preuve: 'source', dit: 'Ponce dorée de l\'éruption de juin 2014 : 400 kg par mètre cube. Elle flotte.' },
    crypto: { rho: 350, e: 0.4, mu: 0.45, roule: 0.03, preuve: 'source', dit: 'Bois de cryptoméria : environ 0,35 (Cirad, La Réunion).' },
    tamarin: { rho: 606, e: 0.42, mu: 0.42, roule: 0.025, preuve: 'source', dit: 'Bois de tamarin des Hauts : 0,606 (fiches de l\'ONF).' },
    boisfer: { rho: 1080, e: 0.45, mu: 0.4, roule: 0.02, preuve: 'repère', dit: 'Bois de fer : dur et dense (Conservatoire botanique) ; on dit qu\'il ne flotte pas. Le chiffre 1,08 est un repère.' },
    terre: { rho: 1700, e: 0.38, mu: 0.62, roule: 0.035, preuve: 'source', dit: 'Sol compacté avec pierres : rebond d\'un bloc de basalte 0,34 à 0,42 (étude RN5, Cilaos, 2019).' },
    planche: { rho: 500, e: 0.45, mu: 0.42, roule: 0.012, preuve: 'repère', dit: 'Planches sciées.' },
    ciment: { rho: 2300, e: 0.5, mu: 0.6, roule: 0.012, preuve: 'repère', dit: 'Bak en ciment.' },
    fer: { rho: 7850, e: 0.35, mu: 0.4, roule: 0.01, preuve: 'source', dit: 'Fer-blanc et tôle : 7 850 kg par mètre cube.' },
    verre: { rho: 2500, e: 0.9, mu: 0.25, roule: 0.012, preuve: 'repère', dit: 'Kanèt en verre.' },
    fruit: { rho: 1020, e: 0.28, mu: 0.45, roule: 0.05, preuve: 'repère', dit: 'Un fruit pèse à peu près son volume d\'eau.' },
    bourre: { rho: 420, e: 0.25, mu: 0.6, roule: 0.05, preuve: 'repère', dit: 'Coco sec avec sa bourre : elle garde de l\'air.' },
    goni: { rho: 1150, e: 0.08, mu: 0.75, roule: 0.12, preuve: 'repère', dit: 'Toile de goni remplie de sable.' },
    gomme: { rho: 1100, e: 0.6, mu: 0.8, roule: 0.02, preuve: 'repère', dit: 'Vieux pneu.' },
    feuille: { rho: 300, e: 0.02, mu: 0.6, roule: 0, preuve: 'repère', dit: 'Feuille de manguier.' }
  };

  /* ---------------------------------------------------------------- les objets. forme : boule, cylindre (axe y), boite (demi-côtés), solide (enveloppe d'un maillage), assemblage */
  /* m : masse en kilos ; sans m, elle vient du volume et de la matière. cd : traînée par axe ; cl : aspiration du vent quand l'objet est posé */
  var OBJETS = {
    letchi: { nom: 'Letchi', matiere: 'fruit', m: 0.0235, forme: { t: 'boule', r: 0.0168 }, preuve: 'source', dit: '22 à 25 g pour la variété Kwaï Mi (Cirad).' },
    mangue: { nom: 'Mangue José', matiere: 'fruit', m: 0.25, forme: { t: 'solide', ell: [0.05, 0.036, 0.0325], lisse: 1 }, preuve: 'source', dit: '250 g en moyenne (Cirad, La Réunion).' },
    ananas: { nom: 'Ananas Victoria', matiere: 'fruit', m: 0.75, forme: { t: 'solide', ell: [0.05, 0.11, 0.05] }, preuve: 'source', dit: '600 à 900 g pour l\'export (Cirad, La Réunion).' },
    coco: { nom: 'Coco sec', matiere: 'bourre', m: 1.4, forme: { t: 'solide', ell: [0.088, 0.108, 0.086], perles: [[0, 0.0868], [0.0235, 0.0842], [-0.0235, 0.0842]] }, preuve: 'repère', dit: 'Environ 1,4 kg avec la bourre.' },
    galet: { nom: 'Galet', matiere: 'basalte', forme: { t: 'solide', ell: [0.1, 0.062, 0.08] }, preuve: 'source', dit: 'Basalte plein.' },
    galetrond: { nom: 'Galet rond', matiere: 'basalte', forme: { t: 'boule', r: 0.1 }, preuve: 'source', dit: 'Une boule de basalte de 20 cm.' },
    graton: { nom: 'Graton', matiere: 'graton', forme: { t: 'solide', ell: [0.085, 0.06, 0.072] }, preuve: 'source', dit: 'Scorie de coulée.' },
    ponce: { nom: 'Ponce dorée', matiere: 'ponce', forme: { t: 'solide', ell: [0.075, 0.055, 0.065] }, preuve: 'source', dit: 'Plus de trous que de pierre.' },
    crypto: { nom: 'Bloc de cryptoméria', matiere: 'crypto', forme: { t: 'boite', d: [0.1, 0.05, 0.05] }, preuve: 'source', dit: 'Bois léger.' },
    tamarin: { nom: 'Bloc de tamarin des Hauts', matiere: 'tamarin', forme: { t: 'boite', d: [0.1, 0.05, 0.05] }, preuve: 'source', dit: 'Le bois des bardeaux.' },
    boisfer: { nom: 'Bloc de bois de fer', matiere: 'boisfer', forme: { t: 'boite', d: [0.1, 0.05, 0.05] }, preuve: 'repère', dit: 'Un bois qui coule.' },
    billot: { nom: 'Billot de tamarin', matiere: 'tamarin', forme: { t: 'cylindre', r: 0.12, h: 0.34 }, preuve: 'source', dit: 'Un cylindre plein.' },
    roue: { nom: 'Vieille roue', matiere: 'gomme', m: 5.2, forme: { t: 'anneau', R: 0.225, a: 0.062, creux: 1 }, preuve: 'repère', dit: 'La roue qu\'on pousse avec deux bâtons.' },
    mok: { nom: 'Mok vide', matiere: 'fer', forme: { t: 'coque', r: 0.0365, h: 0.11, e: 0.0002, fonds: 1 }, preuve: 'calcul', dit: 'Fer-blanc de deux dixièmes de millimètre.' },
    mokpleine: { nom: 'Mok pleine de sable', matiere: 'fer', m: 0.62, forme: { t: 'cylindre', r: 0.0365, h: 0.11 }, preuve: 'calcul', dit: 'La même, remplie de sable sec.' },
    boule: { nom: 'Boule goni', matiere: 'goni', forme: { t: 'boule', r: 0.042 }, preuve: 'source', dit: 'Toile de jute remplie de sable (académie de La Réunion).' },
    kanet: { nom: 'Kanèt', matiere: 'verre', forme: { t: 'boule', r: 0.008 }, preuve: 'repère', dit: 'Bille de verre de 16 mm.' },
    gralo: { nom: 'Gro kanèt', matiere: 'verre', forme: { t: 'boule', r: 0.0125 }, preuve: 'repère', dit: 'Bille de verre de 25 mm.' },
    kes: { nom: 'Kès en bois', matiere: 'crypto', forme: { t: 'caisse', d: [0.25, 0.14, 0.16], e: 0.011 }, preuve: 'calcul', dit: 'Caisse de planches, comme au bazar.' },
    tikes: { nom: 'Ti kès de 5 kilos', matiere: 'crypto', forme: { t: 'caisse', d: [0.155, 0.0868, 0.0992], e: 0.0068 }, modele: 'kes', ech: 0.62, preuve: 'calcul', dit: 'Une petite caisse de planches : cinq kilos de letchis la remplissent.' },
    tole: { nom: 'Feuille de tôle', matiere: 'fer', m: 8.4, forme: { t: 'plaque', d: [0.9, 0.012, 0.42] }, cd: [1.2, 1.25, 1.2], cl: 0.62, preuve: 'calcul', dit: 'Tôle ondulée de 1,80 m sur 84 cm.' },
    seau: { nom: 'Seau en fer-blanc', matiere: 'fer', forme: { t: 'coque', r: 0.135, h: 0.26, e: 0.00055, fonds: 1 }, preuve: 'calcul', dit: 'Seau du ferblantier.' },
    chaise: { nom: 'Chaise', matiere: 'tamarin', m: 3.9, forme: { t: 'chaise' }, preuve: 'repère', dit: 'Chaise en bois.' },
    parpaing: { nom: 'Parpaing', matiere: 'ciment', m: 17, forme: { t: 'boite', d: [0.25, 0.1, 0.1] }, preuve: 'repère', dit: 'Bloc creux de 20.' },
    feuille: { nom: 'Feuille de manguier', matiere: 'feuille', m: 0.0009, forme: { t: 'plaque', d: [0.1, 0.0012, 0.026] }, cd: [0.1, 1.3, 0.5], voltige: 1, preuve: 'repère', dit: 'Moins d\'un gramme.' }
  };

  /* ce qui roule sur la terre battue : part du freinage de la matière qui agit vraiment (réglé pour qu'une kanèt s'arrête en quelques mètres) */
  var ROULE = { galetrond: 0.4, billot: 0.4, roue: 0.4, boule: 0.4, kanet: 2, gralo: 2, coco: 1.4 };

  /* ---------------------------------------------------------------- masse, centre et inertie d'un maillage fermé (théorème de la divergence, exact pour des triangles) */
  function masse(P, I, rho) {
    var V = 0, c = [0, 0, 0], xx = 0, yy = 0, zz = 0, xy = 0, yz = 0, zx = 0, n = I ? I.length : P.length / 3, S = 0;
    for (var t = 0; t < n; t += 3) {
      var i = 3 * (I ? I[t] : t), j = 3 * (I ? I[t + 1] : t + 1), k = 3 * (I ? I[t + 2] : t + 2), ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[j], by = P[j + 1], bz = P[j + 2], cx = P[k], cy = P[k + 1], cz = P[k + 2];
      var d = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); V += d; c[0] += d * (ax + bx + cx); c[1] += d * (ay + by + cy); c[2] += d * (az + bz + cz);
      xx += d * (ax * ax + bx * bx + cx * cx + ax * bx + bx * cx + cx * ax); yy += d * (ay * ay + by * by + cy * cy + ay * by + by * cy + cy * ay); zz += d * (az * az + bz * bz + cz * cz + az * bz + bz * cz + cz * az);
      xy += d * (2 * (ax * ay + bx * by + cx * cy) + ax * by + bx * ay + bx * cy + cx * by + cx * ay + ax * cy); yz += d * (2 * (ay * az + by * bz + cy * cz) + ay * bz + by * az + by * cz + cy * bz + cy * az + ay * cz); zx += d * (2 * (az * ax + bz * bx + cz * cx) + az * bx + bz * ax + bz * cx + cz * bx + cz * ax + az * cx);
      var u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az]; S += lon(croix(u, v)) / 2;
    }
    V /= 6; if (Math.abs(V) < 1e-15) return { volume: 0, surface: S, masse: 0, centre: [0, 0, 0], inertie: [0, 0, 0, 0, 0, 0] };
    c = mul(c, 1 / (24 * V)); var s = V < 0 ? -1 : 1; rho = rho == null ? 1 : rho; xx *= s * rho / 60; yy *= s * rho / 60; zz *= s * rho / 60; xy *= s * rho / 120; yz *= s * rho / 120; zx *= s * rho / 120; V *= s; var m = V * rho;
    return { volume: V, surface: S, masse: m, centre: c, inertie: [yy + zz - m * (c[1] * c[1] + c[2] * c[2]), xx + zz - m * (c[0] * c[0] + c[2] * c[2]), xx + yy - m * (c[0] * c[0] + c[1] * c[1]), -(xy - m * c[0] * c[1]), -(yz - m * c[1] * c[2]), -(zx - m * c[2] * c[0])] };
  }
  /* axes principaux d'une inertie [xx, yy, zz, xy, yz, zx] : méthode de Jacobi */
  function principal(J) {
    var A = [[J[0], J[3], J[5]], [J[3], J[1], J[4]], [J[5], J[4], J[2]]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (var it = 0; it < 24; it++) {
      var p = 0, q = 1; if (Math.abs(A[0][2]) > Math.abs(A[p][q])) { p = 0; q = 2; } if (Math.abs(A[1][2]) > Math.abs(A[p][q])) { p = 1; q = 2; }
      if (Math.abs(A[p][q]) < 1e-12 * (Math.abs(A[0][0]) + Math.abs(A[1][1]) + Math.abs(A[2][2]))) break;
      var th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c, i, x, y;
      for (i = 0; i < 3; i++) { x = A[i][p]; y = A[i][q]; A[i][p] = c * x - s * y; A[i][q] = s * x + c * y; }
      for (i = 0; i < 3; i++) { x = A[p][i]; y = A[q][i]; A[p][i] = c * x - s * y; A[q][i] = s * x + c * y; x = V[i][p]; y = V[i][q]; V[i][p] = c * x - s * y; V[i][q] = s * x + c * y; }
    }
    var d = V[0][0] * (V[1][1] * V[2][2] - V[1][2] * V[2][1]) - V[0][1] * (V[1][0] * V[2][2] - V[1][2] * V[2][0]) + V[0][2] * (V[1][0] * V[2][1] - V[1][1] * V[2][0]); if (d < 0) for (var r = 0; r < 3; r++) V[r][2] = -V[r][2];
    var tr = V[0][0] + V[1][1] + V[2][2], Q, S;
    if (tr > 0) { S = Math.sqrt(tr + 1) * 2; Q = [(V[2][1] - V[1][2]) / S, (V[0][2] - V[2][0]) / S, (V[1][0] - V[0][1]) / S, S / 4]; }
    else if (V[0][0] > V[1][1] && V[0][0] > V[2][2]) { S = Math.sqrt(1 + V[0][0] - V[1][1] - V[2][2]) * 2; Q = [S / 4, (V[0][1] + V[1][0]) / S, (V[0][2] + V[2][0]) / S, (V[2][1] - V[1][2]) / S]; }
    else if (V[1][1] > V[2][2]) { S = Math.sqrt(1 + V[1][1] - V[0][0] - V[2][2]) * 2; Q = [(V[0][1] + V[1][0]) / S, S / 4, (V[1][2] + V[2][1]) / S, (V[0][2] - V[2][0]) / S]; }
    else { S = Math.sqrt(1 + V[2][2] - V[0][0] - V[1][1]) * 2; Q = [(V[0][2] + V[2][0]) / S, (V[1][2] + V[2][1]) / S, S / 4, (V[1][0] - V[0][1]) / S]; }
    return { moments: [A[0][0], A[1][1], A[2][2]], axes: Q };
  }
  /* les points les plus loin dans n directions bien réparties (angle d'or) : l'enveloppe qui sert aux contacts */
  function enveloppe(P, n) {
    var vus = {}, r = []; n = n || 42; for (var i = 0; i < n; i++) { var y = 1 - 2 * (i + 0.5) / n, a = i * PI * (3 - Math.sqrt(5)), k = Math.sqrt(1 - y * y), d = [Math.cos(a) * k, y, Math.sin(a) * k], b = -1e9, q = 0; for (var j = 0; j < P.length; j += 3) { var s = P[j] * d[0] + P[j + 1] * d[1] + P[j + 2] * d[2]; if (s > b) { b = s; q = j; } } if (!vus[q]) { vus[q] = 1; r.push([P[q], P[q + 1], P[q + 2]]); } } return r;
  }
  function faces(E) { var F = [], n = E.length; for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) for (var k = j + 1; k < n; k++) { var N = croix(sub(E[j], E[i]), sub(E[k], E[i])), l = lon(N); if (l < 1e-12) continue; N = mul(N, 1 / l); var h = dot(N, E[i]), p = 0, m = 0; for (var q = 0; q < n && !(p && m); q++) { var e = dot(N, E[q]) - h; if (e > 1e-6) p = 1; else if (e < -1e-6) m = 1; } if (p && m) continue; if (p) { N = mul(N, -1); h = -h; } if (!F.some(function (f) { return dot(f.n, N) > 0.9999 && Math.abs(f.h - h) < 1e-5; })) F.push({ n: N, h: h }); } return F; }
  function ellipsoide(a, n) { var P = []; n = n || 60; for (var i = 0; i < n; i++) { var y = 1 - 2 * (i + 0.5) / n, t = i * PI * (3 - Math.sqrt(5)), k = Math.sqrt(1 - y * y); P.push(Math.cos(t) * k * a[0], y * a[1], Math.sin(t) * k * a[2]); } return P; }

  /* ---------------------------------------------------------------- un objet prêt pour le calcul : masse, inertie, morceaux pour les contacts, points pour l'eau, surfaces pour l'air */
  function preparer(nom, options) {
    var o = OBJETS[nom]; if (!o) throw new Error('KwFX_CORPS : objet inconnu ' + nom); options = options || {}; var f = o.forme, w = MATIERES[o.matiere], K = [], m = o.m, c = [0, 0, 0], J, V, dedans, bord, A, rond = 0, k, x, y, z;
    if (f.t === 'boule') { V = 4 / 3 * PI * f.r * f.r * f.r; m = m == null ? V * w.rho : m; k = 0.4 * m * f.r * f.r; J = [k, k, k, 0, 0, 0]; K.push({ t: 'boule', r: f.r }); bord = [f.r, f.r, f.r]; dedans = function (p) { return dot(p, p) < f.r * f.r; }; A = [PI * f.r * f.r, PI * f.r * f.r, PI * f.r * f.r]; rond = f.r; }
    else if (f.t === 'boite' || f.t === 'plaque') { x = f.d[0]; y = f.d[1]; z = f.d[2]; V = 8 * x * y * z; m = m == null ? V * w.rho : m; k = m / 3; J = [k * (y * y + z * z), k * (x * x + z * z), k * (x * x + y * y), 0, 0, 0]; K.push({ t: 'boite', d: f.d }); bord = f.d; dedans = function (p) { return Math.abs(p[0]) < x && Math.abs(p[1]) < y && Math.abs(p[2]) < z; }; A = [4 * y * z, 4 * x * z, 4 * x * y]; if (f.t === 'plaque' && nom === 'tole') V = m / w.rho; }
    else if (f.t === 'cylindre' || f.t === 'coque') {
      var r = f.r, h = f.h; V = PI * r * r * h; if (f.t === 'cylindre') { m = m == null ? V * w.rho : m; J = [m * (3 * r * r + h * h) / 12, m * r * r / 2, m * (3 * r * r + h * h) / 12, 0, 0, 0]; }
      else { var mp = 2 * PI * r * h * f.e * w.rho, mf = PI * r * r * f.e * w.rho; m = mp + mf * f.fonds; c = [0, -h / 2 * mf * f.fonds / m, 0]; var Iy = mp * r * r + f.fonds * mf * r * r / 2, It = mp * (r * r / 2 + h * h / 12) + f.fonds * mf * (r * r / 4 + h * h / 4) - m * c[1] * c[1]; J = [It, Iy, It, 0, 0, 0]; }
      K.push({ t: 'cylindre', r: r, h: h }); bord = [r, h / 2, r]; dedans = function (p) { return Math.abs(p[1]) < h / 2 && p[0] * p[0] + p[2] * p[2] < r * r; }; A = [2 * r * h, PI * r * r, 2 * r * h]; rond = r;
    }
    else if (f.t === 'anneau') { V = 2 * PI * PI * f.R * f.a * f.a; k = f.creux ? 1.5 : 0.75; J = [m * (f.R * f.R / 2 + (f.creux ? 1.25 : 0.625) * f.a * f.a), m * (f.R * f.R + k * f.a * f.a), 0, 0, 0, 0]; J[2] = J[0]; K.push({ t: 'galette', r: f.R, h: 0.004, a: f.a }); bord = [f.R + f.a, f.a, f.R + f.a]; dedans = function (p) { var d = Math.hypot(p[0], p[2]) - f.R; return d * d + p[1] * p[1] < f.a * f.a; }; A = [4 * f.a * (f.R + f.a), PI * ((f.R + f.a) * (f.R + f.a) - (f.R - f.a) * (f.R - f.a)), 4 * f.a * (f.R + f.a)]; rond = f.R + f.a; }
    else if (f.t === 'caisse' || f.t === 'chaise') {
      var L; if (f.t === 'caisse') { x = f.d[0]; y = f.d[1]; z = f.d[2]; var e = f.e / 2; L = [[[x, e, z], [0, -y + e, 0]], [[x, y, e], [0, 0, z - e]], [[x, y, e], [0, 0, -z + e]], [[e, y, z], [x - e, 0, 0]], [[e, y, z], [-x + e, 0, 0]]]; }
      else { L = [[[0.21, 0.014, 0.2], [0, 0.02, 0]], [[0.018, 0.225, 0.018], [0.185, -0.22, 0.175]], [[0.018, 0.225, 0.018], [-0.185, -0.22, 0.175]], [[0.018, 0.445, 0.018], [0.185, 0, -0.185]], [[0.018, 0.445, 0.018], [-0.185, 0, -0.185]], [[0.17, 0.075, 0.01], [0, 0.36, -0.185]]]; }
      var Vt = 0; L.forEach(function (b) { Vt += 8 * b[0][0] * b[0][1] * b[0][2]; }); m = m == null ? Vt * w.rho : m; V = Vt; var rho = m / Vt; c = [0, 0, 0]; L.forEach(function (b) { c = add(c, b[1], 8 * b[0][0] * b[0][1] * b[0][2] * rho / m); }); J = [0, 0, 0, 0, 0, 0];
      L.forEach(function (b) { var mm = 8 * b[0][0] * b[0][1] * b[0][2] * rho, d = sub(b[1], c), g = b[0]; J[0] += mm * ((g[1] * g[1] + g[2] * g[2]) / 3 + d[1] * d[1] + d[2] * d[2]); J[1] += mm * ((g[0] * g[0] + g[2] * g[2]) / 3 + d[0] * d[0] + d[2] * d[2]); J[2] += mm * ((g[0] * g[0] + g[1] * g[1]) / 3 + d[0] * d[0] + d[1] * d[1]); J[3] -= mm * d[0] * d[1]; J[4] -= mm * d[1] * d[2]; J[5] -= mm * d[2] * d[0]; K.push({ t: 'boite', d: g, p: b[1] }); });
      bord = f.t === 'caisse' ? f.d : [0.21, 0.445, 0.205]; dedans = function (p) { return L.some(function (b) { return Math.abs(p[0] - b[1][0]) < b[0][0] && Math.abs(p[1] - b[1][1]) < b[0][1] && Math.abs(p[2] - b[1][2]) < b[0][2]; }); }; A = f.t === 'caisse' ? [4 * y * z, 4 * x * z, 4 * x * y] : [0.13, 0.17, 0.2];
    }
    else {
      /* un solide quelconque : du maillage s'il est donné, sinon d'un ellipsoïde */
      var P = options.positions || ellipsoide(f.ell, f.lisse ? 260 : 90), S = options.positions ? masse(P, options.index, 1) : null; if (S && !(S.volume > 1e-9)) S = null;
      var E = enveloppe(P, options.points || (f.lisse ? 96 : 40)), Fc = faces(E); bord = [0, 0, 0]; E.forEach(function (p) { for (var i = 0; i < 3; i++) bord[i] = Math.max(bord[i], Math.abs(p[i])); });
      if (S) { V = S.volume; m = m == null ? V * w.rho : m; c = S.centre; J = S.inertie.map(function (v) { return v * m / V; }); } else { V = 4 / 3 * PI * f.ell[0] * f.ell[1] * f.ell[2]; m = m == null ? V * w.rho : m; k = m / 5; J = [k * (f.ell[1] * f.ell[1] + f.ell[2] * f.ell[2]), k * (f.ell[0] * f.ell[0] + f.ell[2] * f.ell[2]), k * (f.ell[0] * f.ell[0] + f.ell[1] * f.ell[1]), 0, 0, 0]; }
      if (f.perles) rond = f.perles[0][1]; if (f.perles) f.perles.forEach(function (b) { K.push({ t: 'boule', r: b[1], p: [0, b[0], 0] }); }); else K.push({ t: 'solide', points: E }); dedans = function (p) { for (var i = 0; i < Fc.length; i++) if (dot(Fc[i].n, p) > Fc[i].h) return false; return true; }; A = [PI * bord[1] * bord[2], PI * bord[0] * bord[2], PI * bord[0] * bord[1]];
    }
    var pr = principal(J), pts = null;
    return { nom: nom, fiche: o, matiere: w, masse: m, volume: V, centre: c, inertie: J, moments: pr.moments, axes: pr.axes, morceaux: K, demi: bord, aires: A, cd: o.cd || (f.t === 'boule' ? [0.47, 0.47, 0.47] : f.t === 'solide' ? [0.6, 0.6, 0.6] : f.t === 'cylindre' || f.t === 'coque' ? [0.9, 1.1, 0.9] : [1.1, 1.1, 1.1]), cl: o.cl == null ? 0.25 : o.cl, rond: rond, voltige: !!o.voltige, creux: f.t === 'coque' ? PI * f.r * f.r * f.h : 0,
      /* points répartis dans le volume : chacun porte sa part de la poussée de l'eau */
      flotteurs: function () { if (pts) return pts; pts = []; var n = f.t === 'coque' ? 9 : 7, i, j, l; for (i = 0; i < n; i++) for (j = 0; j < n; j++) for (l = 0; l < n; l++) { var p = [bord[0] * (2 * (i + 0.5) / n - 1), bord[1] * (2 * (j + 0.5) / n - 1), bord[2] * (2 * (l + 0.5) / n - 1)]; if (dedans(p)) pts.push(p); } if (pts.length > 160) pts = pts.filter(function (_, i) { return i % Math.ceil(pts.length / 160) === 0; }); pts.demi = bord[1] / n; return pts; } };
  }

  /* ---------------------------------------------------------------- l'air et le vent */
  /* force de l'air sur un objet dont l'axe est tourné de q ; vr : vitesse de l'air vue par l'objet */
  function trainee(o, q, vr, rho) { var l = detourner(q, vr), v = lon(vr), k = 0.5 * rho * v; return tourner(q, [k * o.cd[0] * o.aires[0] * l[0], k * o.cd[1] * o.aires[1] * l[1], k * o.cd[2] * o.aires[2] * l[2]]); }
  function vitesseLimite(m, g, rho, cd, aire) { return Math.sqrt(2 * m * g / (rho * cd * aire)); }
  /* chute avec l'air : hauteur h, durée et vitesse à l'arrivée (formules exactes pour une traînée au carré) */
  function chute(h, g, vl) { if (!isFinite(vl)) return { duree: Math.sqrt(2 * h / g), vitesse: Math.sqrt(2 * g * h) }; var v = vl * Math.sqrt(1 - Math.exp(-2 * g * h / (vl * vl))); return { duree: vl / g * Math.log(Math.exp(g * h / (vl * vl)) + Math.sqrt(Math.exp(2 * g * h / (vl * vl)) - 1)), vitesse: v }; }
  /* à quelle rafale (km/h à dix mètres) un objet posé glisse, bascule ou décolle : on prend le côté qui offre le plus de prise */
  function seuils(o, reglages) {
    reglages = reglages || {}; var g = reglages.g || 9.787, rho = reglages.air || air(30), mu = reglages.mu || (o.matiere.mu + MATIERES.terre.mu) / 2, ax = o.aires[0] >= o.aires[2] ? 0 : 2, F = o.cd[ax] * o.aires[ax], L = o.cl * o.aires[1], h = o.demi[1] + o.centre[1], b = o.demi[ax], P = o.masse * g, z = Math.max(0.25, o.demi[1]);
    function kmh(u2) { return Math.sqrt(2 * u2 / rho) / Math.pow(bo(z, 0.25, 60) / 10, 0.11) * 3.6; }
    var gl = kmh(mu * P / (F + mu * L)), ba = kmh(P * b / (F * o.demi[1] + L * b)), de = L > 0 ? kmh(P / L) : Infinity, r = { glisse: gl, bascule: ba, decolle: de }; var rl = MATIERES.terre.roule * (ROULE[o.nom] || 1); if (o.rond) r.roule = kmh(rl * P / F);
    /* un galet ou un coco couché roule autour de son grand axe : il faut lui faire passer le plat de son ovale */
    var el = o.fiche.forme.ell, ov = o.fiche.forme.t === 'boule'; if (el) { var t = el.slice().sort(function (a, b) { return a - b; }); r.roule = kmh(((t[1] * t[1] - t[0] * t[0]) / (2 * t[0] * t[1]) + rl) * P / F); ov = true; }
    r.premier = Math.min(gl, ba, de, ov ? r.roule : Infinity); r.comment = r.premier === de ? 'décolle' : r.premier === ba ? 'bascule' : r.premier === gl ? 'glisse' : 'roule'; return r;
  }
  /* une personne debout : 1,80 m et 85 kg, la phrase de Météo-France dit qu'elle ne tient plus dans une rafale de 120 km/h */
  function debout(kmh, reglages) { reglages = reglages || {}; var v = ventA(0.95, kmh / 3.6), F = 0.5 * (reglages.air || air(30)) * 0.75 * v * v, P = 85 * (reglages.g || 9.787); return { force: F, poids: P, part: F / P, tient: F * 0.95 < P * 0.3 }; }
  /* lancer : la direction basse qui atteint la cible à la vitesse v (sans l'air), ou null si c'est trop loin */
  function viser(p, cible, v, g) { var d = sub(cible, p), x = Math.hypot(d[0], d[2]), y = d[1], D = v * v * v * v - g * (g * x * x + 2 * y * v * v); if (D < 0) return null; var a = Math.atan2(v * v - Math.sqrt(D), g * x), c = Math.cos(a) * v; return [d[0] / x * c, Math.sin(a) * v, d[2] / x * c]; }
  /* une rafale n'est pas un souffle régulier : le vent moyen vaut la rafale divisée par 1,41, le rapport des tableaux de Météo-France */
  function souffle(t) { var s = 0.5 * Math.sin(t * 0.83 + 1.1) + 0.27 * Math.sin(t * 2.07 + 4) + 0.15 * Math.sin(t * 4.6 + 0.6) + 0.08 * Math.sin(t * 9.7 + 2.2); return bo(0.71 + 0.29 * s * 1.12, 0.36, 1); }

  /* ---------------------------------------------------------------- le monde : Rapier pour les contacts, le reste ici */
  var NUM = 0;
  function monde(opt) {
    var R = opt.RAPIER, g = opt.g == null ? pesanteur(opt.latitude, opt.altitude) : opt.g, rho = air(opt.altitude || 30), w = new R.World({ x: 0, y: -g, z: 0 }), dt = opt.pas || 1 / 120, liste = [], fixes = [], reste = 0, temps = 0, pasFaits = 0, U = { v: 0, d: [1, 0, 0] }, avecAir = opt.air !== false, bassin = null, main = null, chocs = [], cache = {}, nmax = Math.ceil(0.1 / dt) + 2;
    w.timestep = dt; w.integrationParameters.lengthUnit = opt.unite || 0.1; w.integrationParameters.numSolverIterations = opt.iterations || 8;
    function desc(k) { var d = k.t === 'boule' ? R.ColliderDesc.ball(k.r) : k.t === 'boite' ? R.ColliderDesc.cuboid(k.d[0], k.d[1], k.d[2]) : k.t === 'cylindre' ? R.ColliderDesc.cylinder(k.h / 2, k.r) : k.t === 'capsule' ? R.ColliderDesc.capsule(k.h, k.r) : k.t === 'galette' ? R.ColliderDesc.roundCylinder(k.h, k.r, k.a) : k.t === 'maille' ? R.ColliderDesc.trimesh(k.P, k.I) : R.ColliderDesc.convexHull(new Float32Array([].concat.apply([], k.points))); if (k.p) d.setTranslation(k.p[0], k.p[1], k.p[2]); if (k.q) d.setRotation({ x: k.q[0], y: k.q[1], z: k.q[2], w: k.q[3] }); return d; }
    function habiller(d, mat) { return d.setFriction(mat.mu).setFrictionCombineRule(R.CoefficientCombineRule.Average).setRestitution(mat.e).setRestitutionCombineRule(R.CoefficientCombineRule.Min); }
    /* un morceau de décor qui ne bouge pas (ou qu'on tourne à la main : renvoie de quoi le faire) */
    function fixe(k, p, q, mat, mobile) {
      var b = w.createRigidBody((mobile ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed()).setTranslation(p[0], p[1], p[2]).setRotation(q ? { x: q[0], y: q[1], z: q[2], w: q[3] } : { x: 0, y: 0, z: 0, w: 1 })); (Array.isArray(k) ? k : [k]).forEach(function (x) { w.createCollider(habiller(desc(x), MATIERES[mat || 'terre']), b); });
      var o = { corps: b, matiere: mat || 'terre', placer: function (p, q) { liste.forEach(function (c) { c.corps.wakeUp(); }); if (mobile) { b.setNextKinematicTranslation({ x: p[0], y: p[1], z: p[2] }); if (q) b.setNextKinematicRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }); } else { b.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); if (q) b.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true); } }, oter: function () { w.removeRigidBody(b); fixes.splice(fixes.indexOf(o), 1); } }; fixes.push(o); return o;
    }
    function sol(mat, y) { return fixe({ t: 'boite', d: [60, 0.5, 60] }, [0, (y || 0) - 0.5, 0], null, mat || 'terre'); }
    /* poser un objet du catalogue ; p est la place de son origine */
    function poser(nom, p, o) {
      o = o || {}; var cle = nom + (o.positions ? '#' + (o.cle || 'm') : ''), O = cache[cle] || (cache[cle] = preparer(nom, o)), q = o.rot || [0, 0, 0, 1], v = o.vitesse, W = o.spin;
      var d = R.RigidBodyDesc.dynamic().setTranslation(p[0], p[1], p[2]).setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }).setAdditionalMassProperties(O.masse, { x: O.centre[0], y: O.centre[1], z: O.centre[2] }, { x: O.moments[0], y: O.moments[1], z: O.moments[2] }, { x: O.axes[0], y: O.axes[1], z: O.axes[2], w: O.axes[3] }); if (v) d.setLinvel(v[0], v[1], v[2]); if (W) d.setAngvel({ x: W[0], y: W[1], z: W[2] }); if (o.vite) d.setCcdEnabled(true);
      var b = w.createRigidBody(d); O.morceaux.forEach(function (k) { w.createCollider(habiller(desc(k), O.matiere).setDensity(0), b); }); if (nom === 'letchi') b.setAngularDamping(1.6); if (nom === 'feuille') b.setAngularDamping(0.6);
      var c = { nom: nom, objet: O, corps: b, id: liste.length ? liste[liste.length - 1].id + 1 : 0, p: p.slice(), q: q.slice(), p0: p.slice(), q0: q.slice(), v: v ? v.slice() : [0, 0, 0], w: [0, 0, 0], depart: [p.slice(), q.slice()], sousEau: 0, plein: 0, touche: false, force: { air: [0, 0, 0], eau: [0, 0, 0] }, dort: false, tag: o.tag,
        /* a : où on en est entre deux pas (0 à 1) ; donne la place à un objet three.js, ou la renvoie */
        lire: function (T, a) { a = a == null ? M.part : a; var P = [0, 0, 0], Q = [0, 0, 0, 0], s = dot4(c.q0, c.q) < 0 ? -1 : 1, i; for (i = 0; i < 3; i++) P[i] = c.p0[i] + (c.p[i] - c.p0[i]) * a; for (i = 0; i < 4; i++) Q[i] = c.q0[i] + (c.q[i] * s - c.q0[i]) * a; var n = Math.sqrt(dot4(Q, Q)) || 1; Q = [Q[0] / n, Q[1] / n, Q[2] / n, Q[3] / n]; if (T) { T.position.set(P[0], P[1], P[2]); T.quaternion.set(Q[0], Q[1], Q[2], Q[3]); } return { p: P, q: Q }; },
        placer: function (p, q, v, W) { b.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); if (q) b.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true); v = v || [0, 0, 0]; W = W || [0, 0, 0]; b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); b.setAngvel({ x: W[0], y: W[1], z: W[2] }, true); relever(c); c.p0 = c.p.slice(); c.q0 = c.q.slice(); c.plein = 0; return c; },
        pousser: function (j, pt) { if (pt) b.applyImpulseAtPoint({ x: j[0], y: j[1], z: j[2] }, { x: pt[0], y: pt[1], z: pt[2] }, true); else b.applyImpulse({ x: j[0], y: j[1], z: j[2] }, true); return c; }, vitesse: function () { return lon(c.v); }, centre: function () { return add(c.p, tourner(c.q, O.centre)); }, oter: function () { if (main && main.c === c) main = null; w.removeRigidBody(b); liste.splice(liste.indexOf(c), 1); } };
      liste.push(c); return c;
    }
    function dot4(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; }
    function relever(c) { var t = c.corps.translation(), r = c.corps.rotation(), v = c.corps.linvel(), W = c.corps.angvel(); c.p = [t.x, t.y, t.z]; c.q = [r.x, r.y, r.z, r.w]; c.v = [v.x, v.y, v.z]; c.w = [W.x, W.y, W.z]; }
    /* touche-t-il quelque chose, et avec quelle pente ? */
    function appui(c) { var n = null, col = c.corps.collider(0), nb = c.corps.numColliders(); for (var i = 0; i < nb && !n; i++) { col = c.corps.collider(i); w.contactPairsWith(col, function (autre) { if (n) return; w.contactPair(col, autre, function (mf, inverse) { if (mf.numContacts() > 0 && !n) { var k = mf.normal(), s = inverse ? 1 : -1; if (k.y * s < 0) s = -s; n = { n: [k.x * s, k.y * s, k.z * s], autre: autre.parent() }; } }); }); } if (n) { var h = n.autre && n.autre.handle; n.autre = null; for (var j = 0; j < fixes.length; j++) if (fixes[j].corps.handle === h) n.autre = { kw: fixes[j].matiere }; } return n; }
    function forces(c, dtt) {
      var O = c.objet, b = c.corps, m = O.masse, C = c.centre(), F = [0, 0, 0], T = [0, 0, 0], i, k;
      /* l'eau : chaque point immergé pousse vers le haut, et freine */
      if (bassin && c.p[0] > bassin.x0 - 0.4 && c.p[0] < bassin.x1 + 0.4 && c.p[2] > bassin.z0 - 0.4 && c.p[2] < bassin.z1 + 0.4 && c.p[1] - lon(O.demi) < bassin.y) {
        var pts = O.flotteurs(), dV = (O.creux || O.volume) / pts.length, ep = lon(O.demi) / 5, dedans = 0, Fe = [0, 0, 0], ventre = O.creux ? 1 - c.plein : 1;
        for (i = 0; i < pts.length; i++) { var r = tourner(c.q, sub(pts[i], O.centre)), x = add(C, r), e = bo((bassin.y - x[1]) / ep + 0.5, 0, 1); if (e <= 0 || x[0] < bassin.x0 || x[0] > bassin.x1 || x[2] < bassin.z0 || x[2] > bassin.z1) continue; dedans += e; var f = 1000 * g * dV * e * ventre; Fe[1] += f; T[0] -= r[2] * f; T[2] += r[0] * f; }
        c.sousEau = dedans / pts.length;
        if (c.sousEau > 0) {
          if (!c.trempe) { c.trempe = true; chocs.push({ c: c, quoi: 'eau', p: [c.p[0], bassin.y, c.p[2]], vitesse: Math.abs(c.v[1]), force: m * Math.abs(c.v[1]) }); }
          var va = lon(c.v), kd = 0.5 * 1000 * va * O.cd[1] * (O.aires[0] + O.aires[1] + O.aires[2]) / 3 * c.sousEau, me = m + 0.5 * 1000 * (O.creux || O.volume) * c.sousEau, flot = 4 * c.sousEau * (1 - c.sousEau), ob = Math.sqrt(1000 * g * O.aires[1] / me), ra = kd / me + 0.6 * c.sousEau + 0.34 * ob * flot; Fe = add(Fe, c.v, -me * ra / (1 + ra * dtt)); var Im = Math.max(O.moments[0], O.moments[1], O.moments[2]), kw = 2.5 * c.sousEau + 0.34 * ob * flot + 5 * lon(c.w) * c.sousEau; T = add(T, c.w, -Im * kw / (1 + kw * dtt));
          if (O.creux) { var haut = add(c.p, tourner(c.q, [0, O.demi[1], 0])), up = tourner(c.q, [0, 1, 0])[1], levre = haut[1] - O.demi[0] * Math.sqrt(Math.max(0, 1 - up * up)); if (levre < bassin.y) c.plein = Math.min(1, c.plein + dtt * 1.6 * Math.sqrt(Math.max(0.002, bassin.y - levre)) * 3); }
        }
        c.force.eau = Fe; F = add(F, Fe);
      } else { c.sousEau = 0; c.trempe = false; c.force.eau = [0, 0, 0]; if (c.plein) c.plein = Math.max(0, c.plein - dtt * 0.7); }
      /* l'air : freinage en l'air, poussée du vent, aspiration des objets plats posés au sol */
      if (avecAir) {
        var uz = U.v ? ventA(Math.max(0.05, C[1]), U.v) * souffle(temps + C[0] * 0.09 + C[2] * 0.05) : 0, vr = sub(mul(U.d, uz), c.v), Fa = trainee(O, c.q, vr, rho), vv = lon(vr), rate = 0; if (U.abri && U.abri(C)) { vr = mul(c.v, -1); Fa = trainee(O, c.q, vr, rho); vv = lon(vr); uz = 0; }
        for (i = 0; i < 3; i++) rate = Math.max(rate, 0.5 * rho * vv * O.cd[i] * O.aires[i] / m); Fa = mul(Fa, 1 / (1 + rate * dtt)); Fa = mul(Fa, 1 - c.sousEau); F = add(F, Fa);
        if (uz > 3) { var haut2 = tourner(c.q, [0, 1, 0]), plat = Math.abs(haut2[1]), pres = C[1] - U.solY < Math.max(O.demi[0], O.demi[1], O.demi[2]) * 1.6 ? 1 : 0; if (pres && plat > 0.6) { var L = 0.5 * rho * uz * uz * O.cl * O.aires[1] * plat; F[1] += L; var am = O.demi[0] * 0.24; T = add(T, croix(mul(U.d, -am), [0, L, 0])); } c.corps.wakeUp(); }
        if (O.voltige || O.nom === 'tole') { var l = detourner(c.q, vr), vp = Math.hypot(l[0], l[2]); if (vv > 0.05) { var cp = 0.24 * Math.min(1, vp / vv), bras = tourner(c.q, [-l[0] / (vp || 1) * cp * O.demi[0] * 2, 0, -l[2] / (vp || 1) * cp * O.demi[2] * 2]); T = add(T, croix(bras, Fa)); var Il = Math.max(O.moments[0], O.moments[2]), am2 = 0.5 * rho * O.aires[1] * O.demi[2] * O.demi[2] * vv * 1.1 / Il; T = add(T, c.w, -Il * am2 / (1 + am2 * dtt)); } }
        c.force.air = Fa;
      } else c.force.air = [0, 0, 0];
      /* ce qui roule s'enfonce un peu dans la terre : un couple contraire, qui ne peut pas faire repartir en arrière */
      if (O.rond && nomRoule[c.nom] && c.sousEau < 0.3) { var a = appui(c); c.touche = !!a; if (a) { var mr = MATIERES[a.autre && a.autre.kw || 'terre'], cr = Math.max(mr ? mr.roule : 0.03, 0), W2 = lon(c.w); if (W2 > 1e-4) { var tq = cr * m * g * Math.max(0, a.n[1]) * O.rond * nomRoule[c.nom], I2 = Math.max(O.moments[0], O.moments[1]) + m * O.rond * O.rond; tq = Math.min(tq, I2 * W2 / dtt * 0.5); T = add(T, c.w, -tq / W2); } } }
      if (main && main.c === c) {
        var pr = add(C, tourner(c.q, main.l)), vp2 = sub(add(c.v, croix(c.w, sub(pr, C))), main.vt), om = 15, Fm = add(mul(sub(main.p, pr), m * om * om), vp2, -2 * m * om * 0.9); Fm[1] += m * g; main.vt = mul(main.vt, Math.exp(-dtt * 14)); var n2 = lon(Fm); main.effort = n2; if (n2 > main.max) Fm = mul(Fm, main.max / n2); F = add(F, Fm); T = add(T, croix(sub(pr, C), Fm)); T = add(T, c.w, -Math.max(O.moments[0], O.moments[1], O.moments[2]) * 7);
      }
      b.resetForces(false); b.resetTorques(false); var ev = !!(main && main.c === c); b.addForce({ x: F[0], y: F[1], z: F[2] }, ev); b.addTorque({ x: T[0], y: T[1], z: T[2] }, ev);
    }
    var nomRoule = ROULE;
    function unPas() {
      if (M.chaquePas) M.chaquePas(dt);                /* un décor qui bouge (rampe, plateau) avance au rythme du calcul, sinon il secoue ce qu'il porte */
      var i, c; for (i = 0; i < liste.length; i++) { c = liste[i]; if (c.corps.isSleeping() && !U.v && !(main && main.c === c)) { if (!c.dort) { c.corps.resetForces(false); c.corps.resetTorques(false); } c.p0 = c.p; c.q0 = c.q; c.dort = true; continue; } c.dort = false; c.va = c.v; forces(c, dt); }
      w.step(); temps += dt; pasFaits++;
      for (i = 0; i < liste.length; i++) { c = liste[i]; if (c.dort && c.corps.isSleeping()) continue; c.p0 = c.p; c.q0 = c.q; relever(c); var dv = sub(c.v, c.va || c.v); dv[1] += g * dt; var s = lon(dv); if (s > 0.35 && !(main && main.c === c)) chocs.push({ c: c, quoi: 'choc', p: c.p.slice(), vitesse: s, force: c.objet.masse * s, avant: lon(c.va), apres: lon(c.v), dir: c.va, t: temps }); }
    }
    var M = { version: ++NUM, rapier: w, g: g, air: rho, liste: liste, part: 1, pas: dt, chaquePas: null, sol: sol, fixe: fixe, poser: poser, forces: function () { return { air: avecAir, vent: U.v * 3.6 }; },
      avecAir: function (v) { avecAir = !!v; }, rafale: function () { return U.v * souffle(temps) * 3.6; }, temps: function () { return temps; }, pasFaits: function () { return pasFaits; },
      vent: function (kmh, dir, o) { U.v = kmh / 3.6; if (dir) { var n = lon(dir) || 1; U.d = mul(dir, 1 / n); } U.solY = o && o.solY || U.solY || 0; if (o && o.abri) U.abri = o.abri; if (kmh > 0) liste.forEach(function (c) { c.corps.wakeUp(); }); },
      eau: function (o) { bassin = o; liste.forEach(function (c) { c.corps.wakeUp(); }); }, bassin: function () { return bassin; },
      /* vitesse du temps comprise : maj(dt * 0.1) donne un ralenti, l'image reste lisse */
      maj: function (d) { var n = 0; reste += Math.min(Math.max(0, d), 0.1); while (reste >= dt && n < nmax) { unPas(); reste -= dt; n++; } if (n === nmax) reste = 0; M.part = reste / dt; return n; },
      avancer: function (s) { for (var n = Math.round(s / dt); n > 0; n--) unPas(); M.part = 1; return M; },
      chocs: function () { var r = chocs; chocs = []; return r; },
      prendre: function (c, pt, max) { main = { c: c, l: detourner(c.q, sub(pt, c.centre())), p: pt.slice(), max: max || 320, effort: 0, vt: [0, 0, 0], t: temps }; c.corps.wakeUp(); c.corps.enableCcd(true); }, tirer: function (p) { if (!main) return; var d = temps - main.t; if (d > 0.004) { var v = mul(sub(p, main.p), 1 / Math.min(d, 0.05)), n = lon(v); if (n > 14) v = mul(v, 14 / n); main.vt = add(mul(main.vt, 0.35), v, 0.65); main.t = temps; } main.p = p.slice(); }, lacher: function () { var c = main && main.c; main = null; return c; }, main: function () { return main; },
      /* ce qu'il y a sous le doigt */
      toucher: function (o, d, max) { var h = w.castRay(new R.Ray({ x: o[0], y: o[1], z: o[2] }, { x: d[0], y: d[1], z: d[2] }), max || 60, true); if (!h) return null; var b = h.collider.parent(); return { c: trouver(b), d: h.timeOfImpact, p: add(o, d, h.timeOfImpact), fixe: b && b.isFixed() }; },
      energie: function () { var e = 0; liste.forEach(function (c) { var O = c.objet, l = detourner(qmul(c.q, O.axes), c.w); e += 0.5 * O.masse * dot(c.v, c.v) + 0.5 * (O.moments[0] * l[0] * l[0] + O.moments[1] * l[1] * l[1] + O.moments[2] * l[2] * l[2]) + O.masse * g * c.centre()[1]; }); return e; },
      vider: function () { while (liste.length) liste[liste.length - 1].oter(); chocs = []; }, liberer: function () { w.free(); liste.length = 0; } };
    U.solY = 0; function trouver(b) { if (!b) return null; for (var i = 0; i < liste.length; i++) if (liste[i].corps.handle === b.handle) return liste[i]; return null; }
    return M;
  }

  /* ---------------------------------------------------------------- l'image (three.js, WebGLRenderer) : les objets du monde, la poussière, les forces, la trace, l'eau du bak */
  function voulu() { try { return !/[?&]corps=0/.test(global.location && global.location.search || ''); } catch (e) { return true; } }
  /* o : { THREE, scene, camera, renderer, monde, modeles : gltf, qualite : 0 à 2 } */
  function creer(o) {
    if (!voulu()) return null; var T3 = o.THREE, sc = o.scene, qual = o.qualite == null ? 1 : o.qualite, M = o.monde, grp = new T3.Group(), G = {}, lots = {}, libere = [], dt0 = 0, temps = 0, choisi = null, fl = false; grp.name = 'corps'; sc.add(grp);
    (o.modeles.scene || o.modeles).traverse(function (x) { if (!x.isMesh) return; var n = x.name, p = x.parent && x.parent.name; if (!(o.modeles.scene || o.modeles).children.some(function (c) { return c.name === n; }) && p) n = p; (G[n] = G[n] || []).push({ g: x.geometry, m: x.material }); });
    Object.keys(G).forEach(function (n) { G[n].forEach(function (q) { q.m.envMapIntensity = 1; if (q.m.normalMap) q.m.normalScale.set(1, 1); }); });
    /* kanèt : la lumière entre dans le verre, traverse la torsade de couleur et ressort de l'autre côté */
    function verre() {
      var m = new T3.MeshStandardMaterial({ color: '#ffffff', roughness: 0.03, metalness: 0, envMapIntensity: 1.5 });
      m.onBeforeCompile = function (s) {
        s.vertexShader = 'varying vec3 vLoc, vOeil;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLoc = normalize(position);\n#ifdef USE_INSTANCING\n mat4 mI = modelMatrix*instanceMatrix;\n#else\n mat4 mI = modelMatrix;\n#endif\n vOeil = (inverse(mI)*vec4(cameraPosition, 1.)).xyz - position;');
        s.fragmentShader = 'varying vec3 vLoc, vOeil;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 cat = vec3(.05, .25, .6);\n#ifdef USE_INSTANCING_COLOR\n cat = vColor.rgb;\n#elif defined(USE_COLOR)\n cat = vColor.rgb;\n#endif\n vec3 nL = normalize(vLoc), rd = refract(-normalize(vOeil), nL, 1./1.5); float lg = max(-2.*dot(rd, nL), 0.), dens = 0.; vec3 lum = vec3(0.); for (int i = 0; i < 14; i++){ vec3 p = nL + rd*lg*(float(i) + .5)/14.; float a = p.y*2.6 + atan(p.z, p.x), r = length(p.xz), w = .05 + .13*(1. - abs(p.y)); float d = abs(sin(a*1.5))*r; float k = smoothstep(w, w*.35, d)*smoothstep(.86, .70, length(p)); dens += k*(1. - dens)*.55; } vec3 fonds = mix(vec3(.34, .22, .13), vec3(.62, .78, .92), smoothstep(-.35, .45, rd.y - nL.y*.6)); diffuseColor.rgb = mix(fonds*vec3(.80, .93, .90)*(.55 + .45*lg*.5), cat*1.25, dens);'); }; return m;
    }
    G.kanet = G.gralo = [{ g: new T3.SphereGeometry(1, qual ? 28 : 18, qual ? 20 : 12), m: verre() }]; libere.push(G.kanet[0].g, G.kanet[0].m);
    var TEINTES = { kanet: ['#1d5fd0', '#d8401f', '#f0b81c', '#1f9c55', '#f4f1e6', '#7a35b5'], gralo: ['#f4f1e6'], mok: ['#ffffff', '#ffffff', '#cfe2f2', '#ffffff', '#f7e2a8', '#ffffff', '#cfe8cf', '#ffffff', '#f3c9bd', '#ffffff'] };
    var modele = { mokpleine: ['mok', 'mok_sable'], galet: ['galet0', 'galet1', 'galet2'] }, NMAX = { letchi: 240, mok: 24, kanet: 40, feuille: 80, mangue: 24 };
    function lot(nom, cle) { if (lots[cle]) return lots[cle]; var fi = OBJETS[nom], parts = [].concat(G[cle] || G[nom] || G[fi && fi.modele] || []), n = NMAX[nom] || 12; if (nom === 'letchi' && !qual) parts = G.letchi_loin; if (nom === 'mokpleine') parts = G.mok.concat(G.mok_sable); if (nom === 'feuille' && o.feuille) parts = [o.feuille];
      var l = { nom: nom, n: n, m: parts.map(function (q) { var im = new T3.InstancedMesh(q.g, q.m, n); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.name = 'corps-' + cle; if (nom === 'letchi') im.castShadow = qual > 0; grp.add(im); return im; }) }; lots[cle] = l; return l; }
    var mat = new T3.Matrix4(), P = new T3.Vector3(), Q = new T3.Quaternion(), S = new T3.Vector3(), C = new T3.Color();
    function cleDe(c) { return c.nom === 'galet' ? 'galet' + (c.id % 3) : c.nom; }
    function dessinerCorps() {
      var k, compte = {}; for (k in lots) compte[k] = 0;
      M.liste.forEach(function (c) { var cle = cleDe(c), l = lot(c.nom, cle), i = compte[cle] || 0; if (i >= l.n) return; var e = c.lire(null); P.set(e.p[0], e.p[1], e.p[2]); Q.set(e.q[0], e.q[1], e.q[2], e.q[3]); S.setScalar(c.nom === 'kanet' || c.nom === 'gralo' ? c.objet.rond : c.objet.fiche.ech || 1); mat.compose(P, Q, S);
        l.m.forEach(function (im) { im.setMatrixAt(i, mat); var t = TEINTES[c.nom]; if (l.vu !== M.version + ':' + M.liste.length || !im.instanceColor) { if (t) C.set(c.teinte || t[c.id % t.length]); else { var q = 0.86 + 0.26 * ((c.id * 0.6180339) % 1); C.setRGB(q, q * (0.97 + 0.06 * ((c.id * 0.382) % 1)), q); } im.setColorAt(i, C); im.instanceColor.needsUpdate = true; } }); compte[cle] = i + 1; });
      for (k in lots) { lots[k].vu = M.version + ':' + M.liste.length; lots[k].m.forEach(function (im) { im.count = compte[k] || 0; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; }); }
    }
    /* la poussière que lève un choc sur la terre battue */
    var NP = [40, 90, 160][qual], pg = new T3.InstancedBufferGeometry(), pp = new Float32Array(NP * 4), pv = new Float32Array(NP * 4), ip = 0; pg.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); pg.setAttribute('iP', new T3.InstancedBufferAttribute(pp, 4)); pg.setAttribute('iV', new T3.InstancedBufferAttribute(pv, 4)); pg.instanceCount = NP; for (var z = 0; z < NP; z++) pp[4 * z + 3] = -99;
    var pm = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCoul: { value: new T3.Color(0.40, 0.30, 0.215) }, uLum: { value: 1 }, uVent: { value: new T3.Vector3() } },
      vertexShader: 'attribute vec4 iP, iV; uniform float uT; uniform vec3 uVent; varying vec2 vU; varying float vA; void main(){ float a = uT - iP.w, L = iV.w; vU = position.xy; vA = a < 0. || a > L ? 0. : (1. - a/L)*smoothstep(0., .05, a); vec3 p = iP.xyz + iV.xyz*(1. - exp(-a*3.2))/3.2 + uVent*a*a*.6; p.y = max(p.y, .004); float r = (.003 + length(iV.xyz)*.055)*(1. + a*3.4); vec4 m = viewMatrix*vec4(p, 1.); m.xy += position.xy*r*step(.0001, vA); gl_Position = projectionMatrix*m; }',
      fragmentShader: 'uniform vec3 uCoul; uniform float uLum; varying vec2 vU; varying float vA; void main(){ float d = dot(vU, vU); if (d > 1. || vA <= 0.) discard; gl_FragColor = vec4(uCoul*uLum, vA*.34*pow(1. - d, 1.6));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var poudre = new T3.Mesh(pg, pm); poudre.frustumCulled = false; poudre.renderOrder = 4; grp.add(poudre); libere.push(pg, pm); var hz = hasard(77);
    function soulever(p, f, t) { t = t || 1; var n = Math.min(14, 2 + Math.round(f * 3)); for (var i = 0; i < n; i++) { var a = hz() * 6.2832, v = (0.25 + 0.55 * hz() * Math.min(2, f)) * t; pp.set([p[0] + Math.cos(a) * 0.02, 0.01, p[2] + Math.sin(a) * 0.02, temps], ip * 4); pv.set([Math.cos(a) * v, (0.12 + 0.4 * hz() * Math.min(1.6, f)) * t, Math.sin(a) * v, (0.7 + 0.9 * hz()) * (0.4 + 0.6 * t)], ip * 4); ip = (ip + 1) % NP; } pg.attributes.iP.needsUpdate = pg.attributes.iV.needsUpdate = true; }
    /* la trace : la place du corps à intervalles réguliers, comme sur une photo à éclairs */
    var NT = 160, tm = new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 8), new T3.MeshBasicMaterial({ color: '#ffffff' }), NT), traces = [], tT = 0; tm.count = 0; tm.frustumCulled = false; tm.renderOrder = 3; grp.add(tm); libere.push(tm.geometry, tm.material);
    /* les forces : des flèches en vraies proportions, le poids mesure 30 cm */
    var gF = new T3.Group(), fleches = {}; gF.visible = false; grp.add(gF); var COULF = { poids: '#ff5a36', appui: '#ffd23c', air: '#ffffff', eau: '#48c8ff' };
    Object.keys(COULF).forEach(function (n) { var m = new T3.MeshBasicMaterial({ color: COULF[n], depthTest: false, transparent: true, toneMapped: false }), g = new T3.Group(), a = new T3.Mesh(new T3.CylinderGeometry(1, 1, 1, 12), m), b = new T3.Mesh(new T3.ConeGeometry(1, 1, 16), m); a.renderOrder = b.renderOrder = 20; g.add(a, b); g.userData = { a: a, b: b, m: m }; fleches[n] = g; gF.add(g); libere.push(a.geometry, b.geometry, m); });
    function fleche(n, p, f, ech) { var g = fleches[n], l = lon(f) * ech; g.visible = l > 0.012; if (!g.visible) return; var e = Math.min(1, Math.max(0.35, l / 0.3)), t = Math.min(0.055 * e, l * 0.5), u = g.userData, D = o.camera ? Math.max(0.35, o.camera.position.distanceTo(P.set(p[0], p[1], p[2])) / 2.2) : 1; u.a.scale.set(0.0062 * D, l - t, 0.0062 * D); u.a.position.y = (l - t) / 2; u.b.scale.set(0.019 * D, t, 0.019 * D); u.b.position.y = l - t / 2; g.position.set(p[0], p[1], p[2]); g.quaternion.setFromUnitVectors(S.set(0, 1, 0), P.set(f[0], f[1], f[2]).normalize()); }
    var liss = { air: [0, 0, 0], eau: [0, 0, 0], appui: [0, 0, 0] };
    function dessinerForces() { gF.visible = fl && !!choisi && M.liste.indexOf(choisi) >= 0; if (!gF.visible) return; var c = choisi, m = c.objet.masse, e = c.lire(null), cen = add(e.p, tourner(e.q, c.objet.centre)), w0 = m * M.g, k = 0.12, a = [0, 0, 0]; if (c.va && !c.dort) a = mul(sub(c.v, c.va), 1 / M.pas); var ap = sub(sub(sub(mul(a, m), [0, -w0, 0]), c.force.air), c.force.eau); if (M.main() && M.main().c === c) ap = [0, 0, 0]; ['air', 'eau'].forEach(function (n) { for (var i = 0; i < 3; i++) liss[n][i] += (c.force[n][i] - liss[n][i]) * k; }); for (var i = 0; i < 3; i++) liss.appui[i] += (bo(ap[i], -4 * w0, 4 * w0) - liss.appui[i]) * k; var s = 0.3 / w0, d = 0.012 * (o.camera ? o.camera.position.distanceTo(P.set(cen[0], cen[1], cen[2])) : 1); fleche('poids', cen, [0, -w0, 0], s); fleche('appui', [cen[0] + d, cen[1], cen[2]], liss.appui, s); fleche('air', cen, liss.air, s); fleche('eau', [cen[0] - d, cen[1], cen[2]], liss.eau, s); }

    /* ---- l'eau du bak : la scène est d'abord dessinée sans l'eau, puis vue à travers ; les ronds sont une vraie onde sur une grille ---- */
    var B = null;
    function bassin(b) {
      if (B) { grp.remove(B.g); B.g.traverse(function (x) { if (x.geometry) x.geometry.dispose(); }); B.mat.dispose(); B.mf.dispose(); if (B.rt) { B.rt.depthTexture.dispose(); B.rt.dispose(); } B.tex.dispose(); B = null; } if (!b) return null;
      var nx = 80, nz = Math.round(80 * (b.z1 - b.z0) / (b.x1 - b.x0)), h = new Float32Array(nx * nz), v = new Float32Array(nx * nz), d = new Uint16Array(nx * nz * 4), tex = new T3.DataTexture(d, nx, nz, T3.RGBAFormat, T3.HalfFloatType); tex.magFilter = tex.minFilter = T3.LinearFilter; tex.needsUpdate = true;
      var U = { tFond: { value: null }, tProf: { value: null }, tOnde: { value: tex }, uIPV: { value: new T3.Matrix4() }, uPV: { value: new T3.Matrix4() }, uBoite: { value: new T3.Vector4(b.x0, b.x1, b.z0, b.z1) }, uY: { value: new T3.Vector2(b.fond, b.y) }, uSol: { value: new T3.Vector3(0.4, 0.8, 0.4) }, uSolCol: { value: new T3.Color(1, 1, 1) }, uCielB: { value: new T3.Color(0.7, 0.8, 0.9) }, uCielH: { value: new T3.Color(0.25, 0.45, 0.8) }, uT: { value: 0 }, uTaille: { value: new T3.Vector2(1, 1) }, uLum: { value: 1 } };
      var VS = 'varying vec3 vM; varying vec3 vN0; void main(){ vec4 m = modelMatrix*vec4(position, 1.); vM = m.xyz; vN0 = normal; gl_Position = projectionMatrix*viewMatrix*m; }';
      var FS = 'uniform sampler2D tFond, tProf, tOnde; uniform mat4 uIPV, uPV; uniform vec4 uBoite; uniform vec2 uY, uTaille; uniform vec3 uSol, uSolCol, uCielB, uCielH; uniform float uT, uLum; varying vec3 vM, vN0;\n' +
        'vec3 monde(vec2 u){ float z = texture2D(tProf, u).x; vec4 p = uIPV*vec4(vec3(u, z)*2. - 1., 1.); return p.xyz/p.w; }\n' +
        'float cau(vec2 p){ float s = 0.; for (int i = 0; i < 3; i++){ float a = float(i)*2.1 + .4; vec2 d = vec2(cos(a), sin(a)); p += .11*vec2(sin(dot(p, d.yx)*2.3 + uT*1.3 + a), cos(dot(p, d)*2.1 - uT*1.1)); } vec2 q = abs(fract(p) - .5); s = 1. - smoothstep(0., .22, min(q.x, q.y)); return s*s; }\n' +
        'void main(){ vec2 u0 = gl_FragCoord.xy/uTaille; vec3 V = normalize(vM - cameraPosition), N = vec3(0., 1., 0.); bool haut = vN0.y > .5; if (haut){ vec2 q = (vM.xz - uBoite.xz)/(uBoite.yw - uBoite.xz); vec4 w = texture2D(tOnde, q); N = normalize(vec3(-w.y, 1., -w.z)); } else N = vec3(0., 0., 1.);\n' +
        ' if (haut && dot(V, N) > 0.){ N = -N; } vec3 R = refract(V, N, 1./1.333); float prof = max(vM.y - uY.x, .02);\n' +
        ' vec3 g = monde(u0); float ep = min(length(g - vM), .9); vec4 c = uPV*vec4(vM + R*ep, 1.); vec2 u = clamp(c.xy/c.w*.5 + .5, .002, .998); vec3 f = monde(u); if (dot(f - vM, V) < 0.){ u = u0; f = g; } vec3 fd = texture2D(tFond, u).rgb; float L = clamp(length(f - vM), 0., 1.8);\n' +
        ' if (f.y < uY.y + .002 && f.y > uY.x - .1) fd *= 1. + .55*cau(f.xz*7.)*exp(-L*.8)*smoothstep(uY.x + .5, uY.x, f.y*.5 + uY.x*.5);\n' +
        ' vec3 T = exp(-vec3(.75, .16, .12)*L*1.25); vec3 col = fd*T + vec3(.10, .30, .33)*uLum*(1. - T)*.75;\n' +
        ' float F = haut ? .02 + .98*pow(1. - abs(dot(V, N)), 5.) : .025; vec3 Rf = reflect(V, N); vec3 ci = mix(uCielB, uCielH, clamp(Rf.y, 0., 1.)); if (haut) ci += uSolCol*pow(max(dot(Rf, uSol), 0.), 900.)*30.; col = mix(col, ci, F); gl_FragColor = vec4(col, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
      var mt = new T3.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS }), g = new T3.Group(), a = new T3.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0, 1, 1); a.rotateX(-PI / 2); a.translate((b.x0 + b.x1) / 2, b.y, (b.z0 + b.z1) / 2); var f = new T3.PlaneGeometry(b.x1 - b.x0, b.y - b.fond, 1, 1); f.translate((b.x0 + b.x1) / 2, (b.y + b.fond) / 2, b.z1);
      var me = new T3.Mesh(a, mt), mf = new T3.Mesh(f, mt); me.name = 'eau-du-bak'; g.add(me, mf); grp.add(g); B = { b: b, g: g, mat: mt, mf: mt, U: U, h: h, v: v, d: d, tex: tex, nx: nx, nz: nz, rt: null, cache: [] }; return B;
    }
    function onde(dt) {
      var b = B.b, nx = B.nx, nz = B.nz, h = B.h, v = B.v, i, j, dx = (b.x1 - b.x0) / nx, c2 = 0.62 * 0.62 / (dx * dx), n = 3, s = Math.min(dt, 0.033) / n;
      M.liste.forEach(function (c) { if (c.sousEau <= 0.01 || c.sousEau > 0.995) return; var r = Math.max(c.objet.demi[0], c.objet.demi[2]), q = Math.ceil(r / dx) + 1, ci = (c.p[0] - b.x0) / dx, cj = (c.p[2] - b.z0) / dx; for (var a = -q; a <= q; a++) for (var e = -q; e <= q; e++) { var x = Math.round(ci) + a, y = Math.round(cj) + e; if (x < 1 || y < 1 || x >= nx - 1 || y >= nz - 1) continue; var k = Math.exp(-(a * a + e * e) * dx * dx / (r * r) * 1.4); v[y * nx + x] += c.v[1] * k * dt * 9; } });
      while (n--) { for (j = 1; j < nz - 1; j++) for (i = 1; i < nx - 1; i++) { var p = j * nx + i; v[p] += (h[p - 1] + h[p + 1] + h[p - nx] + h[p + nx] - 4 * h[p]) * c2 * s; } for (i = 0; i < h.length; i++) { v[i] *= 1 - 1.5 * s; h[i] = bo(h[i] + v[i] * s, -0.05, 0.05); } for (i = 0; i < nx; i++) { h[i] = h[i + nx]; h[(nz - 1) * nx + i] = h[(nz - 2) * nx + i]; } for (j = 0; j < nz; j++) { h[j * nx] = h[j * nx + 1]; h[j * nx + nx - 1] = h[j * nx + nx - 2]; } }
      var H = T3.DataUtils.toHalfFloat, w = temps; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var q2 = j * nx + i, gx = (h[j * nx + Math.min(nx - 1, i + 1)] - h[j * nx + Math.max(0, i - 1)]) / (2 * dx), gz = (h[Math.min(nz - 1, j + 1) * nx + i] - h[Math.max(0, j - 1) * nx + i]) / (2 * dx); gx += 0.012 * Math.sin(i * 0.41 + j * 0.23 + w * 2.1) + 0.008 * Math.sin(i * 0.9 - j * 0.6 - w * 3); gz += 0.012 * Math.sin(j * 0.47 - i * 0.19 + w * 1.8); B.d[4 * q2] = H(h[q2]); B.d[4 * q2 + 1] = H(gx); B.d[4 * q2 + 2] = H(gz); B.d[4 * q2 + 3] = 0; } B.tex.needsUpdate = true;
    }
    function preparer() {
      if (!B) return; var r = o.renderer, t = r.getDrawingBufferSize(new T3.Vector2()), k = [0.5, 0.7, 1][qual], w = Math.max(2, Math.round(t.x * k)), h = Math.max(2, Math.round(t.y * k)); if (!B.rt || B.rt.width !== w || B.rt.height !== h) { if (B.rt) { B.rt.depthTexture.dispose(); B.rt.dispose(); } B.rt = new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, depthTexture: new T3.DepthTexture(w, h, T3.UnsignedIntType) }); }
      var cam = o.camera, av = r.getRenderTarget(), U = B.U; cam.updateMatrixWorld(); U.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uIPV.value.copy(U.uPV.value).invert(); U.uT.value = temps; B.g.visible = false; if (o.vitre) o.vitre.visible = false; var fv = gF.visible, tv = tm.visible; gF.visible = tm.visible = false; r.setRenderTarget(B.rt); r.clear(); r.render(sc, cam); r.setRenderTarget(av); gF.visible = fv; tm.visible = tv; B.g.visible = true; if (o.vitre) o.vitre.visible = true; U.tFond.value = B.rt.texture; U.tProf.value = B.rt.depthTexture;
      /* la chaîne de rendu peut dessiner dans une image plus petite que l'écran : on prend la taille de la cible en cours */
      B.g.children[0].onBeforeRender = B.g.children[1].onBeforeRender = function () { var c = r.getRenderTarget(); if (c) U.uTaille.value.set(c.width, c.height); else r.getDrawingBufferSize(U.uTaille.value); };
    }
    var V = { groupe: grp, modeles: G, bassin: bassin, preparer: preparer, soulever: soulever, forces: function (v) { fl = !!v; }, choisir: function (c) { choisi = c; }, choisi: function () { return choisi; },
      tracer: function (c, pas, coul) { traces.push({ c: c, pas: pas || 0.1, t: 0, l: [], coul: new T3.Color(coul || '#ffffff') }); }, effacer: function () { traces = []; tm.count = 0; }, traces: function () { return traces; },
      lumiere: function (l) { pm.uniforms.uLum.value = l.poussiere == null ? 1 : l.poussiere; if (B) { var U = B.U; U.uSol.value.set(l.direction[0], l.direction[1], l.direction[2]).normalize(); U.uSolCol.value.setRGB(l.couleur[0], l.couleur[1], l.couleur[2]); U.uCielB.value.setRGB(l.ciel[0] * 1.25, l.ciel[1] * 1.15, l.ciel[2]); U.uCielH.value.setRGB(l.ciel[0] * 0.6, l.ciel[1] * 0.75, l.ciel[2]); U.uLum.value = (l.ciel[0] + l.ciel[1] + l.ciel[2]) / 3; } },
      vent: function (v) { pm.uniforms.uVent.value.set(v[0], v[1], v[2]); },
      /* dt : le temps de la scène (ralenti compris) ; chocs : ceux que M.chocs() a rendus */
      maj: function (dt, chocs) {
        temps += dt; pm.uniforms.uT.value = temps; (chocs || []).forEach(function (k) { if (k.quoi === 'choc' && k.p[1] < lon(k.c.objet.demi) * 1.2 && k.vitesse > 0.9 && k.c.nom !== 'feuille' && !k.c.sousEau) { var ta = bo(lon(k.c.objet.demi) * 6, 0.1, 1); if (ta > 0.2 || k.vitesse > 1.6) soulever(k.p, Math.min(3, k.vitesse * Math.pow(k.c.objet.masse, 0.3) * 0.45), ta); } });
        traces.forEach(function (t) { if (M.liste.indexOf(t.c) < 0 || t.fini) return; t.t += dt; while (t.t >= t.pas) { t.t -= t.pas; t.l.push(t.c.p.slice()); } if (t.l.length > 60) t.fini = true; }); var n = 0; traces.forEach(function (t) { t.l.forEach(function (p) { if (n >= NT) return; var D = o.camera ? o.camera.position.distanceTo(P.set(p[0], p[1], p[2])) : 3; mat.makeScale(D * 0.0046, D * 0.0046, D * 0.0046).setPosition(p[0], p[1], p[2]); tm.setMatrixAt(n, mat); tm.setColorAt(n, t.coul); n++; }); }); tm.count = n; if (n) { tm.instanceMatrix.needsUpdate = true; tm.instanceColor.needsUpdate = true; }
        dessinerCorps(); dessinerForces(); if (B) onde(dt || 0.0001); return V;
      },
      changer: function (m) { M = m; choisi = null; V.effacer(); for (var k in lots) lots[k].vu = null; for (var i = 0; i < NP; i++) pp[4 * i + 3] = -99; pg.attributes.iP.needsUpdate = true; },
      liberer: function () { bassin(null); sc.remove(grp); for (var k in lots) lots[k].m.forEach(function (i) { i.dispose(); }); libere.forEach(function (x) { x.dispose(); }); tm.dispose(); } };
    return V;
  }
  var SAVOIR = {
    sujet: 'corps : des objets de La Réunion qui ont un vrai poids', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-corps.js',
    resume: 'Vingt-quatre objets de l\'île (letchi, coco, galet, graton, ponce, bois, mok, kanèt, kès, tôle, seau...) avec leur masse, leur inertie, leur rebond et leur frottement. Rapier calcule les contacts ; le module ajoute la pesanteur de l\'île, l\'air, le vent des bulletins, la poussée de l\'eau et la terre battue qui freine ce qui roule. Rendu three.js en instances, avec poussière, forces, traces et bassin d\'eau.',
    quand: ['objets qui tombent, roulent, glissent, se renversent ou s\'empilent', 'lancer un objet du doigt', 'ce qui flotte et ce qui coule', 'ce que le vent d\'un cyclone emporte', 'jeux lontan : la mok, kanèt, la roue', 'expliquer la physique à l\'école'],
    regles: [
      'Un objet a la masse de sa matière : on donne une forme et une matière, le calcul fait le reste. Ne jamais régler une masse au goût pour que ça tombe bien.',
      'Montrer ce que le moteur calcule à côté de ce que dit la règle (temps de chute, part sous l\'eau, angle où ça glisse). L\'écart s\'écrit, il ne se cache pas.',
      'Lourd ne veut pas dire rapide : sans air, un coco et un letchi tombent ensemble. C\'est l\'air qui retient la feuille.',
      'Sur une pente, une boule pleine passe devant un billot, et le billot devant une roue, quelle que soit leur taille.',
      'Un bois flotte selon sa densité : cryptoméria un tiers sous l\'eau, tamarin des Hauts presque deux tiers. Une ponce flotte, un graton coule.',
      'Le vent se donne comme dans les bulletins : la rafale à dix mètres du sol. Près du sol il est plus faible.',
      'Cyclone : ranger ce que le vent peut emporter AVANT l\'alerte rouge, puis rester à l\'abri. Personne ne sort pour rattraper un objet : ne jamais en faire un défi.',
      'Pas de calcul : 1/120 s ; 1/480 s pour les kanèt (sinon Rapier freine ce qui tourne très vite). Un objet lancé vite se pose avec vite: true.',
      'maj(dt * 0.1) donne un ralenti lisse : la place des objets est lissée entre deux pas.',
      'Rapier se charge à la demande (jeux/commun/vendor/rapier.mjs) : attendre init() avant de créer le monde.',
      'Le doigt tire avec une vraie force, limitée : un parpaing se traîne, un letchi vole.',
      'Bassin d\'eau : appeler V.preparer() juste avant le dessin. Avec KwFX Chaîne : sol: false, pas d\'anti-crénelage temporel, pas de reflets d\'écran.',
      'WebGLRenderer seulement. Pas de son dans le module : M.chocs() donne la force de chaque choc, le jeu choisit son bruitage.'
    ],
    sources: [
      'Basalte plein du Piton de la Fournaise : 2 884 kg par mètre cube ; ponces dorées 400 et scories opaques 1 600 kg par mètre cube, éruption de juin 2014 (Gurioli et al., 2018 ; Thivet et al., 2020).',
      'Rebond d\'un bloc de basalte : étude trajectographique de la RN5, route de Cilaos, Région Réunion, novembre 2019 (0,48 à 0,58 sur la roche, 0,34 à 0,42 sur sol compacté, 0,25 à 0,31 sur alluvions).',
      'Bois : tamarin des Hauts 0,606 (fiches de l\'ONF, bardeaux) ; cryptoméria 300 à 420 kg par mètre cube (Cirad, La Réunion).',
      'Fruits : letchi Kwaï Mi 22 à 25 g, mangue José 250 g, ananas Victoria 600 à 900 g à l\'export (Cirad, La Réunion).',
      'Vent : tableaux et consignes de Météo-France et de la préfecture de La Réunion (un adulte de 1,80 m et 85 kg ne tient plus debout dans une rafale de 120 km/h ; rafale et vent moyen : rapport de 1,41 ; « Rentrez les objets que le vent peut emporter »).',
      'La mok, kanèt et la roue : dossier « jeux lontan » de l\'académie de La Réunion.',
      'Pesanteur normale WGS 84 : 9,787 m/s2 à Saint-Denis, 9,778 au Piton des Neiges. Contacts : Rapier (Dimforge, licence Apache 2.0), documentation consultée par Context7.'
    ],
    limites: ['Bois de fer (1,08), coco sec (1,4 kg), roue, chaise, parpaing et kanèt : repères, à peser.', 'Les coefficients de traînée et d\'aspiration du vent sont des repères : les vitesses où un objet s\'envole sont un ordre de grandeur, pas une consigne de sécurité.', 'Rien ne casse ni ne se déforme : une mok ne se cabosse pas, un letchi ne s\'écrase pas.', 'L\'eau porte et freine, mais les objets ne la déplacent pas : son niveau ne monte pas.']
  };
  var API = { version: VERSION, pesanteur: pesanteur, air: air, ventA: ventA, masse: masse, principal: principal, enveloppe: enveloppe, preparer: preparer, trainee: trainee, vitesseLimite: vitesseLimite, chute: chute, seuils: seuils, debout: debout, viser: viser, souffle: souffle, monde: monde, creer: creer, voulu: voulu, matieres: function () { return JSON.parse(JSON.stringify(MATIERES)); }, objets: function () { return JSON.parse(JSON.stringify(OBJETS)); }, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, vec: { add: add, sub: sub, mul: mul, dot: dot, croix: croix, lon: lon, tourner: tourner, detourner: detourner, qaxe: qaxe, qmul: qmul, hasard: hasard } };
  global.KwFX_CORPS = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
