/* KwFX Patine v1.0 (23 décembre 2026) : la matière et le temps. Ce que la pluie, le sel, la main et le feu font à un objet.
 * Global KwFX_PATINE (et module.exports sous Node). Deux parties :
 *   1. un calcul pur, testé sous Node : le chemin de l'eau sur la vraie forme de l'objet (elle descend la pente, stagne dans les creux, déborde,
 *      goutte des bords), l'eau qui remplit un récipient, le métal perdu en microns année après année selon l'endroit de l'île ;
 *   2. un rendu three.js (WebGLRenderer) qui suit ce calcul : fer qui rouille puis se perce, cuivre qui brunit puis verdit où l'eau reste,
 *      zinc qui devient mat, bois qui grise, basalte qui moussit, noir du feu, poli de la main, film d'eau et gouttes.
 * Il n'existe pas de mesure publiée de la vitesse de corrosion à La Réunion (le CIRBAT a lancé une cartographie en 2022, résultats non trouvés) :
 * les vitesses sont CALCULÉES avec la loi mesurée à Maurice et la norme ISO 9224. L'écran doit le dire.
 * Source : jeux/paille-en-queue/lib/commun/ (option « patine » du Cœur, jamais dans le socle). ?patine=0 coupe le rendu. Aucun moteur modifié. */
(function (racine, fabrique) {
  var API = fabrique(racine);
  if (typeof module === 'object' && module.exports) module.exports = API;
  if (racine) racine.KwFX_PATINE = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function (racine) {
  'use strict';
  var VERSION = '1.0', PI = Math.PI;
  function lis(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  /* ------------------------------------------------------------ les endroits de l'île
     pluie (mm par an) : stations de Météo-France, voir KwFX_METEO_ILE. temperature : 24,8 °C au bord de mer moins 0,0059 °C par mètre.
     sel (mg de chlorure par m² et par jour) : loi mesurée à Maurice, voir sel(). humidite : repère. */
  var LIEUX = {
    'sainte-rose': { nom: 'Sainte-Rose, face à la mer', court: 'Sainte-Rose', alt: 20, pluie: 3773, averses: 205, humidite: 80, mer: 0.1, vent: 1, dit: 'Côte au vent, sans barrière de corail : la houle casse et le sel vole.' },
    'le-port': { nom: 'Le Port, côte sous le vent', court: 'Le Port', alt: 9, pluie: 636, averses: 48, humidite: 72, mer: 0.8, vent: 0, dit: 'Côte à l\'abri des alizés : peu de pluie, moins de sel.' },
    'plaine-des-palmistes': { nom: 'Plaine des Palmistes, dans les Hauts', court: 'Plaine des Palmistes', alt: 1032, pluie: 4634, averses: 235, humidite: 90, mer: 17, vent: 1, dit: 'Loin de la mer mais presque toujours mouillée.' },
    'cilaos': { nom: 'Cilaos, dans le cirque', court: 'Cilaos', alt: 1197, pluie: 1905, averses: 105, humidite: 76, mer: 20, vent: 0, dit: 'Derrière les remparts : l\'air y est plus sec et sans sel.' },
    'kaz': { nom: 'Dans la kaz', court: 'La kaz', alt: 200, pluie: 0, humidite: 70, mer: 5, vent: 0, dedans: true, dit: 'Ni pluie ni embruns : la main, la fumée et la poussière font le travail.' }
  };
  function lieu(id) { return typeof id === 'object' && id ? id : LIEUX[id] || LIEUX['le-port']; }
  function temperature(l) { return 24.8 - 0.0059 * lieu(l).alt; }
  /* le sel qui se dépose : 345,9 / d^0,42 (d en km) sur les côtes au vent de Maurice ; derrière une montagne la loi ne vaut plus : 57 mesurés à Port-Louis */
  function sel(l) { l = lieu(l); if (l.dedans) return 5; var d = Math.max(0.02, l.mer), s = 345.9 * Math.pow(d, -0.42); if (!l.vent) s = Math.min(57, s * 0.25); return s * Math.exp(-l.alt / 900); }

  /* ------------------------------------------------------------ le métal perdu
     Bornes de l'ISO 9223, en microns la première année : C1, C2, C3, C4, C5, CX. */
  var CLASSES = ['C1', 'C2', 'C3', 'C4', 'C5', 'CX'], BORNES = { acier: [1.3, 25, 50, 80, 200, 700], zinc: [0.1, 0.7, 2.1, 4.2, 8.4, 25], cuivre: [0.1, 0.6, 1.3, 2.8, 5.6, 10] };
  var EXPOSANT = { acier: 0.523, zinc: 0.813, cuivre: 0.667 };   /* ISO 9224 : perte = vitesse × années^b, puis droite après vingt ans */
  /* l'acier nu, première année, d'après le sel : droites posées sur les mesures de Maurice (Port-Louis, La Gaulette, La Rosa, Fond du Sac, Gris-Gris) */
  function parSel(s) { return s < 214.6 ? 2.72 * Math.pow(Math.max(1, s), 0.44) : 28.9 * Math.pow(s / 214.6, 1.324); }
  function acier(l) { l = lieu(l); var r = parSel(sel(l)) * Math.exp(0.033 * (l.humidite - 75) + 0.040 * (temperature(l) - 25)); return l.dedans ? r * 0.18 : r; }
  function classe(r) { for (var i = 0; i < 6; i++) if (r <= BORNES.acier[i]) return CLASSES[i]; return 'CX'; }
  /* le zinc et le cuivre : même place dans la même classe que l'acier */
  function autre(m, r) { var A = BORNES.acier, B = BORNES[m], i = 0; while (i < 5 && r > A[i]) i++; if (i === 0) return B[0] * r / A[0]; var t = Math.log(r / A[i - 1]) / Math.log(A[i] / A[i - 1]); return B[i - 1] * Math.pow(B[i] / B[i - 1], t); }
  function vitesse(metal, l) { var r = acier(l); return metal === 'acier' ? r : autre(metal, r); }
  /* soin : 0 laissé, 1 frotté et huilé. abri : sous la varangue, le sel et l'humidité restent mais plus la pluie */
  function perte(metal, l, ans, o) {
    o = o || {}; var r = vitesse(metal, l), b = EXPOSANT[metal], t = Math.max(0, ans); if (!t) return 0;
    var d = t <= 20 ? Math.pow(t, b) : Math.pow(20, b) + b * Math.pow(20, b - 1) * (t - 20);
    return r * d * (1 - 0.94 * Math.min(1, o.soin || 0)) * (o.abri && !lieu(l).dedans ? 0.6 : 1);
  }
  /* combien d'années pour perdre tant de microns */
  function duree(metal, l, microns, o) { var a = 0, b = 1; while (perte(metal, l, b, o) < microns && b < 1e5) b *= 2; for (var i = 0; i < 40; i++) { var m = (a + b) / 2; if (perte(metal, l, m, o) < microns) a = m; else b = m; } return b >= 1e5 ? Infinity : b; }

  /* les matières : densité (kg/m³), métal de la loi, ce qui la mène */
  var MATIERES = {
    fonte: { nom: 'fonte', densite: 7200, metal: 'acier' }, fer: { nom: 'fer forgé', densite: 7800, metal: 'acier' }, cuivre: { nom: 'cuivre', densite: 8900, metal: 'cuivre' }, soudure: { nom: 'soudure à l\'étain', densite: 8500, metal: 'cuivre' },
    zinc: { nom: 'zinc', densite: 7140, metal: 'zinc' }, bois: { nom: 'bois', densite: 850 }, bois_noir: { nom: 'bois noirci', densite: 850 }, basalte: { nom: 'basalte', densite: 2400 }, terre: { nom: 'terre cuite', densite: 1900 }, glacure: { nom: 'terre vernissée', densite: 1900 }
  };
  function matiereDe(nom) { nom = String(nom || '').replace(/^kw_/, '').replace(/\.\d+$/, ''); return MATIERES[nom] ? nom : null; }

  /* ------------------------------------------------------------ des rayons dans un maillage (arbre de boîtes) */
  function arbre(P, T) {
    var n = T.length / 3, B = new Float32Array(n * 6), C = new Float32Array(n * 3), i, k, ordre = new Uint32Array(n);
    for (i = 0; i < n; i++) { ordre[i] = i; for (k = 0; k < 3; k++) { var a = P[T[3 * i] * 3 + k], b = P[T[3 * i + 1] * 3 + k], c = P[T[3 * i + 2] * 3 + k]; B[6 * i + k] = Math.min(a, b, c); B[6 * i + 3 + k] = Math.max(a, b, c); C[3 * i + k] = (a + b + c) / 3; } }
    var boites = [], noeuds = [];   /* noeuds : [gauche, droite] ou [-1 - début, nombre] */
    (function batir(d, f) {
      var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], id = noeuds.length / 2, j, q; for (j = d; j < f; j++) for (q = 0; q < 3; q++) { var o = ordre[j] * 6; if (B[o + q] < b[q]) b[q] = B[o + q]; if (B[o + 3 + q] > b[3 + q]) b[3 + q] = B[o + 3 + q]; }
      boites.push.apply(boites, b); noeuds.push(0, 0); if (f - d <= 4) { noeuds[2 * id] = -1 - d; noeuds[2 * id + 1] = f - d; return id; }
      var ax = 0, l = -1; for (q = 0; q < 3; q++) if (b[3 + q] - b[q] > l) { l = b[3 + q] - b[q]; ax = q; }
      var s = ordre.subarray(d, f); Array.prototype.sort.call(s, function (x, y) { return C[3 * x + ax] - C[3 * y + ax]; }); var m = (d + f) >> 1, g = batir(d, m), r = batir(m, f); noeuds[2 * id] = g; noeuds[2 * id + 1] = r; return id;
    })(0, n);
    var BO = new Float32Array(boites), NO = new Int32Array(noeuds), pile = new Int32Array(64);
    /* distance du premier triangle touché, ou -1 ; `tout` : s'arrêter au premier trouvé */
    function rayon(ox, oy, oz, dx, dy, dz, max, tout) {
      var ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, h = 0, best = max, quel = -1; pile[h++] = 0;
      while (h) {
        var nd = pile[--h], o = nd * 6, t1 = (BO[o] - ox) * ix, t2 = (BO[o + 3] - ox) * ix, a = Math.min(t1, t2), b = Math.max(t1, t2); t1 = (BO[o + 1] - oy) * iy; t2 = (BO[o + 4] - oy) * iy; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); t1 = (BO[o + 2] - oz) * iz; t2 = (BO[o + 5] - oz) * iz; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); if (b < Math.max(a, 0) || a > best) continue;
        var g = NO[2 * nd]; if (g >= 0) { pile[h++] = g; pile[h++] = NO[2 * nd + 1]; continue; }
        for (var j = -1 - g, f = j + NO[2 * nd + 1]; j < f; j++) {
          var t = ordre[j] * 3, A = T[t] * 3, B1 = T[t + 1] * 3, C1 = T[t + 2] * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], e1x = P[B1] - ax, e1y = P[B1 + 1] - ay, e1z = P[B1 + 2] - az, e2x = P[C1] - ax, e2y = P[C1 + 1] - ay, e2z = P[C1 + 2] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-14 && det < 1e-14) continue;
          var inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; var d = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (d > 0 && d < best) { best = d; quel = ordre[j]; if (tout) return best; }
        }
      }
      rayon.triangle = quel; return quel < 0 ? -1 : best;
    }
    return { rayon: rayon };
  }
  /* un tas : le plus bas sort d'abord */
  function Tas() { this.k = []; this.v = []; }
  Tas.prototype.push = function (k, v) { var K = this.k, V = this.v, i = K.length; K.push(k); V.push(v); while (i) { var p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; };
  Tas.prototype.pop = function () { var K = this.k, V = this.v, r = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { var i = 0; for (;;) { var c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; };

  /* des directions bien réparties (angle d'or) dans un cône autour de +Y ; cos : pondérées par le cosinus */
  function cone(n, demi, cos) { var L = [], or = PI * (3 - Math.sqrt(5)), c0 = Math.cos(demi); for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, y = cos ? Math.sqrt(1 - t * (1 - c0 * c0)) : 1 - t * (1 - c0), r = Math.sqrt(1 - y * y), a = i * or; L.push([r * Math.cos(a), y, r * Math.sin(a)]); } return L; }

  /* ------------------------------------------------------------ préparer un objet
     morceaux : [{ pos: Float32Array, idx: Uint32Array, matiere, nom }] dans le repère de l'objet posé (Y vers le haut, mètres, sol à 0).
     Rend la forme soudée (les sommets confondus d'un même noeud n'en font qu'un), les aires, les normales, les voisins. */
  function forme(morceaux) {
    var P = [], T = [], part = [], vers = [], mats = [];
    var G = {}; morceaux.forEach(function (m, q) { var cle = m.noeud === undefined ? 'q' + q : m.noeud, M = G[cle] = G[cle] || new Map(), v = new Uint32Array(m.pos.length / 3); for (var i = 0; i < v.length; i++) { var c = Math.round(m.pos[3 * i] * 5e4) + ',' + Math.round(m.pos[3 * i + 1] * 5e4) + ',' + Math.round(m.pos[3 * i + 2] * 5e4), k = M.get(c); if (k === undefined) { k = part.length; M.set(c, k); P.push(m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]); part.push(q); } v[i] = k; } vers.push(v);
      var ix = m.idx, n = ix ? ix.length : v.length; for (i = 0; i < n; i += 3) { var a = v[ix ? ix[i] : i], b = v[ix ? ix[i + 1] : i + 1], d = v[ix ? ix[i + 2] : i + 2]; if (a !== b && b !== d && a !== d) { T.push(a, b, d); mats.push(q); } } });
    P = new Float32Array(P); T = new Uint32Array(T); var n = part.length, N = new Float32Array(3 * n), A = new Float32Array(n), V = [], i, k; for (i = 0; i < n; i++) V.push([]);
    for (i = 0; i < T.length; i += 3) { var a = T[i], b = T[i + 1], c = T[i + 2], ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], wx = P[3 * c] - P[3 * a], wy = P[3 * c + 1] - P[3 * a + 1], wz = P[3 * c + 2] - P[3 * a + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, s = Math.sqrt(nx * nx + ny * ny + nz * nz) / 6; [a, b, c].forEach(function (q) { N[3 * q] += nx; N[3 * q + 1] += ny; N[3 * q + 2] += nz; A[q] += s; }); V[a].push(b, c); V[b].push(a, c); V[c].push(a, b); }
    for (i = 0; i < n; i++) { var l = Math.sqrt(N[3 * i] * N[3 * i] + N[3 * i + 1] * N[3 * i + 1] + N[3 * i + 2] * N[3 * i + 2]) || 1; for (k = 0; k < 3; k++) N[3 * i + k] /= l; V[i] = Array.from(new Set(V[i])); }
    /* les pièces d'un seul tenant */
    var C = new Int32Array(n).fill(-1), nc = 0; for (i = 0; i < n; i++) { if (C[i] >= 0) continue; var q = [i]; C[i] = nc; while (q.length) { var d = q.pop(); for (k = 0; k < V[d].length; k++) if (C[V[d][k]] < 0) { C[V[d][k]] = nc; q.push(V[d][k]); } } nc++; }
    return { P: P, T: T, N: N, A: A, V: V, part: part, vers: vers, tri: mats, n: n, piece: C, pieces: nc, morceaux: morceaux };
  }
  /* le volume (m³) de chaque pièce d'un seul tenant, mesuré depuis son propre milieu, puis le poids d'après la matière qui la couvre le plus */
  function volumes(F) {
    var P = F.P, n = F.pieces, V = new Float64Array(n), M = new Float64Array(n * 3), K = new Float64Array(n), D = [], i, k; for (i = 0; i < n; i++) D.push({}); for (i = 0; i < F.n; i++) { K[F.piece[i]]++; for (k = 0; k < 3; k++) M[3 * F.piece[i] + k] += P[3 * i + k]; } for (i = 0; i < n; i++) for (k = 0; k < 3; k++) M[3 * i + k] /= K[i];
    for (i = 0; i < F.T.length; i += 3) { var q = F.piece[F.T[i]], x = M[3 * q], y = M[3 * q + 1], z = M[3 * q + 2], a = F.T[i] * 3, b = F.T[i + 1] * 3, c = F.T[i + 2] * 3, ax = P[a] - x, ay = P[a + 1] - y, az = P[a + 2] - z, bx = P[b] - x, by = P[b + 1] - y, bz = P[b + 2] - z, cx = P[c] - x, cy = P[c + 1] - y, cz = P[c + 2] - z; V[q] += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6; var m = F.morceaux[F.tri[i / 3]].matiere; D[q][m] = (D[q][m] || 0) + 1; }
    return Array.from(V, function (v, i) { return { volume: Math.abs(v), matiere: Object.keys(D[i]).sort(function (a, b) { return D[i][b] - D[i][a]; })[0] }; });
  }
  function poids(F) { var t = 0, L = {}; volumes(F).forEach(function (v) { var d = MATIERES[v.matiere]; if (!d) return; var k = v.volume * d.densite; L[v.matiere] = (L[v.matiere] || 0) + k; t += k; }); return { total: t, detail: L }; }

  /* ------------------------------------------------------------ le chemin de l'eau
     Chaque sommet reçoit de la pluie selon sa pente et ce qui le couvre, puis la passe à son voisin le plus bas. Un creux se remplit jusqu'à son seuil
     (comme un bassin sur un relief), puis déborde. Au bord d'un surplomb l'eau goutte, et tombe sur ce qu'il y a dessous. */
  function eaux(F, o) {
    o = o || {}; var P = F.P, N = F.N, A = F.A, V = F.V, n = F.n, S = o.arbre || arbre(P, F.T), i, j, k, dirs = cone(o.gouttes || 24, (o.angle || 14) * PI / 180, false), pluie = new Float32Array(n), e = 2e-4, tout = 0; dirs.forEach(function (d) { tout += 1; });
    for (i = 0; i < n; i++) { var s = 0; for (k = 0; k < dirs.length; k++) { var d = dirs[k], c = N[3 * i] * d[0] + N[3 * i + 1] * d[1] + N[3 * i + 2] * d[2]; if (c <= 0) continue; if (S.rayon(P[3 * i] + N[3 * i] * e, P[3 * i + 1] + N[3 * i + 1] * e, P[3 * i + 2] + N[3 * i + 2] * e, d[0], d[1], d[2], 9, true) < 0) s += c / d[1]; } pluie[i] = s / tout; }
    /* inondation par priorité, depuis les endroits d'où l'eau goutte */
    var niveau = new Float32Array(n), vers = new Int32Array(n).fill(-1), vu = new Uint8Array(n), goutte = new Uint8Array(n), T = new Tas(), ordre = [];
    for (i = 0; i < n; i++) { var bas = true; for (j = 0; j < V[i].length; j++) if (P[3 * V[i][j] + 1] < P[3 * i + 1] - 1e-7) { bas = false; break; } if (bas && N[3 * i + 1] <= 0.12) { goutte[i] = 1; vu[i] = 1; niveau[i] = P[3 * i + 1]; T.push(niveau[i], i); } }
    while (T.k.length) { i = T.pop(); ordre.push(i); for (j = 0; j < V[i].length; j++) { var q = V[i][j]; if (vu[q]) continue; vu[q] = 1; niveau[q] = Math.max(P[3 * q + 1], niveau[i]); vers[q] = i; T.push(niveau[q], q); } }
    var plein = new Uint8Array(n); for (i = 0; i < n; i++) plein[i] = vu[i] && niveau[i] > P[3 * i + 1] + 1e-5 ? 1 : 0;
    /* hors des creux, l'eau prend la plus forte pente */
    for (i = 0; i < n; i++) { if (plein[i] || goutte[i]) continue; var best = 0, b = -1; for (j = 0; j < V[i].length; j++) { q = V[i][j]; if (plein[q]) { b = -1; break; } var dy = P[3 * i + 1] - P[3 * q + 1]; if (dy <= 0) continue; var l = Math.hypot(P[3 * i] - P[3 * q], dy, P[3 * i + 2] - P[3 * q + 2]), g = dy / l; if (g > best) { best = g; b = q; } } if (b >= 0) vers[i] = b; }
    var debit = new Float32Array(n), apport = new Float32Array(n), chute = new Int32Array(n).fill(-1);
    /* où tombent les gouttes */
    for (i = 0; i < n; i++) if (goutte[i]) { if (S.rayon(P[3 * i], P[3 * i + 1] - e, P[3 * i + 2], 1e-5, -1, 1e-5, 9, false) >= 0) { var t = S.rayon.triangle; if (t >= 0) { var m = -1, dm = 1e9; for (k = 0; k < 3; k++) { q = F.T[3 * t + k]; var dd = Math.hypot(P[3 * q] - P[3 * i], P[3 * q + 2] - P[3 * i + 2]); if (dd < dm) { dm = dd; m = q; } } if (N[3 * m + 1] > 0) chute[i] = m; } } }
    for (var tour = 0; tour < 3; tour++) {
      for (i = 0; i < n; i++) debit[i] = A[i] * pluie[i] + apport[i];
      for (k = ordre.length - 1; k >= 0; k--) { i = ordre[k]; if (vers[i] >= 0) debit[vers[i]] += debit[i]; }
      apport.fill(0); for (i = 0; i < n; i++) if (chute[i] >= 0) apport[chute[i]] += debit[i];
    }
    return { pluie: pluie, debit: debit, niveau: niveau, vers: vers, goutte: goutte, plein: plein, chute: chute, ordre: ordre, arbre: S };
  }
  /* le plus grand récipient de l'objet : sa contenance, sa courbe de remplissage, ce qu'il capte d'une pluie */
  function recipient(F, E) {
    var P = F.P, n = F.n, V = F.V, vu = new Uint8Array(n), best = null, i, j;
    for (i = 0; i < n; i++) { if (!E.plein[i] || vu[i]) continue; var L = [i], q = [i], b = E.niveau[i], y0 = 1e9; vu[i] = 1; while (q.length) { var a = q.pop(); if (P[3 * a + 1] < y0) y0 = P[3 * a + 1]; if (E.niveau[a] > b) b = E.niveau[a]; for (j = 0; j < V[a].length; j++) { var c = V[a][j]; if (E.plein[c] && !vu[c]) { vu[c] = 1; L.push(c); q.push(c); } } } if (!best || L.length > best.L.length) best = { L: L, haut: b, bas: y0 }; }
    if (!best) return null; var dans = new Uint8Array(n); best.L.forEach(function (a) { dans[a] = 1; });
    function litres(y) { var s = 0; for (var t = 0; t < F.T.length; t += 3) { var a = F.T[t], b = F.T[t + 1], c = F.T[t + 2]; if (!dans[a] && !dans[b] && !dans[c]) continue; var pr = ((P[3 * b + 2] - P[3 * a + 2]) * (P[3 * c] - P[3 * a]) - (P[3 * b] - P[3 * a]) * (P[3 * c + 2] - P[3 * a + 2])) / 2, h = (Math.max(0, y - P[3 * a + 1]) + Math.max(0, y - P[3 * b + 1]) + Math.max(0, y - P[3 * c + 1])) / 3; s += pr * h; } return s * 1000; }
    var courbe = [], N = 32; for (i = 0; i <= N; i++) { var y = best.bas + (best.haut - best.bas) * i / N; courbe.push(Math.max(i ? courbe[i - 1] : 0, litres(y))); }
    /* la surface qui capte : tout ce dont l'eau passe par le récipient */
    var capte = new Uint8Array(n), s = 0; for (i = 0; i < E.ordre.length; i++) { var o = E.ordre[i]; capte[o] = dans[o] || (E.vers[o] >= 0 && capte[E.vers[o]] && !E.goutte[o]) ? 1 : 0; if (dans[o] || capte[o]) s += F.A[o] * E.pluie[o]; }
    return { litres: courbe[N], courbe: courbe, haut: best.haut, bas: best.bas, capte: s, dans: dans, sommets: best.L.length };
  }
  function hauteurDe(R, litres) { var C = R.courbe, n = C.length - 1; if (litres <= 0) return R.bas; if (litres >= C[n]) return R.haut; var i = 1; while (C[i] < litres) i++; var t = (litres - C[i - 1]) / Math.max(1e-9, C[i] - C[i - 1]); return R.bas + (R.haut - R.bas) * (i - 1 + t) / n; }
  /* l'eau d'un récipient laissé dehors. La pluie tombe par averses : `averses` jours de pluie par an (repère), hauteur tirée au sort autour de la moyenne, toujours
     la même suite pour la même graine ; chaque jour l'évaporation reprend quelques millimètres (repère). semaine : l'eau y est restée sept jours de suite. */
  function remplir(R, l, jours, o) {
    o = o || {}; l = lieu(l); var x = (o.graine || 974) * 7919 + 13, h = function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }, n = l.averses || 0, moy = n ? l.pluie / n : 0, ev = o.evaporation === undefined ? Math.max(1.2, 5.2 - l.alt * 0.0022 - (l.humidite - 72) * 0.06) : o.evaporation, v = o.litres || 0, plein = -1, deb = 0, suite = 0, longue = 0, premier = -1, surf = R.capte * 0.85, J = []; h(); h();
    for (var j = 1; j <= jours; j++) { var mm = h() < n / 365.25 ? -Math.log(1 - 0.999 * h()) * moy : 0; v += R.capte * mm; if (v > R.litres) { deb += v - R.litres; v = R.litres; if (plein < 0) plein = j; } v = Math.max(0, v - surf * ev); if (v > R.capte * 2) { suite++; if (suite > longue) longue = suite; if (suite === 7 && premier < 0) premier = j; } else suite = 0; J.push({ jour: j, pluie: mm, litres: v }); }
    return { litres: v, plein: plein, deborde: deb, semaine: premier, longue: longue, evaporation: ev, jours: J };
  }

  /* ------------------------------------------------------------ ce que chaque sommet retient de sa vie
     pluie : part de la pluie qu'il reçoit ; creux : l'eau y reste (0 à 0,5), ou il est dans le récipient (0,75) ; coule : l'eau qui passe ;
     feu : la flamme le lèche ; ouvert : le ciel qu'il voit ; main : la main s'y pose ; arete : saillie (1) ou rentrant (0) ; epaisseur : mm de matière dessous */
  function champs(F, o) {
    o = o || {}; var P = F.P, N = F.N, n = F.n, V = F.V, S = arbre(P, F.T), E = eaux(F, { arbre: S, gouttes: o.gouttes }), R = recipient(F, E), i, j, k, C = {}; ['pluie', 'creux', 'coule', 'feu', 'ouvert', 'main', 'arete', 'epaisseur'].forEach(function (c) { C[c] = new Float32Array(n); });
    var ciel = cone(o.rayons || 40, PI / 2, true), e = 2.5e-4, feu = o.feu, grand = R && R.litres > 0.05 ? R.dans : null;
    var FL = []; if (feu) for (i = 0; i < 26; i++) { var a = i * 2.39996, r = feu.rayon * Math.sqrt((i + 0.5) / 26); FL.push([feu.x + r * Math.cos(a), feu.y + (feu.haut || 0.12) * (1 - Math.pow(r / feu.rayon, 2)) * ((i * 7) % 5) / 5, feu.z + r * Math.sin(a)]); }
    for (i = 0; i < n; i++) {
      var x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], nx = N[3 * i], ny = N[3 * i + 1], nz = N[3 * i + 2], ox = x + nx * e, oy = y + ny * e, oz = z + nz * e;
      C.pluie[i] = Math.min(1, E.pluie[i]);
      /* le ciel vu autour de la normale : un repère posé sur elle */
      var tx = Math.abs(ny) < 0.9 ? 0 : 1, ty = Math.abs(ny) < 0.9 ? 1 : 0, ux = ty * nz, uy = -tx * nz, uz = tx * ny - ty * nx, ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; var wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux, s = 0;
      for (k = 0; k < ciel.length; k++) { var d = ciel[k], dx = ux * d[0] + nx * d[1] + wx * d[2], dy = uy * d[0] + ny * d[1] + wy * d[2], dz = uz * d[0] + nz * d[1] + wz * d[2]; if (dy < 0 && y / -dy < 0.25 && o.sol !== false) { s += 0.25; continue; } if (S.rayon(ox, oy, oz, dx, dy, dz, 0.35, true) < 0) s++; } C.ouvert[i] = s / ciel.length;
      /* ce qu'il y a de matière dessous */
      var t = S.rayon(x - nx * 1e-5, y - ny * 1e-5, z - nz * 1e-5, -nx, -ny, -nz, 0.4, false); C.epaisseur[i] = t < 0 ? 400 : t * 1000;
      if (feu) { s = 0; for (k = 0; k < FL.length; k++) { var fx = FL[k][0] - x, fy = FL[k][1] - y, fz = FL[k][2] - z, fl = Math.hypot(fx, fy, fz) || 1e-6, co = (nx * fx + ny * fy + nz * fz) / fl; if (co < -0.35) continue; if (S.rayon(ox, oy, oz, fx / fl, fy / fl, fz / fl, fl, true) < 0) s += (co + 0.35) / 1.35 / (1 + Math.pow(fl / (feu.portee || 0.16), 2)); } C.feu[i] = Math.min(1, s / FL.length * 2.1); }
      if (o.mains) for (k = 0; k < o.mains.length; k++) { var m = o.mains[k], dm = Math.hypot(x - m[0], y - m[1], z - m[2]) / m[3]; C.main[i] = Math.max(C.main[i], lis(1, 0.45, dm)); }
      /* saillie ou rentrant : où sont les voisins par rapport à la normale */
      s = 0; for (j = 0; j < V[i].length; j++) { var q = V[i][j], vx = P[3 * q] - x, vy = P[3 * q + 1] - y, vz = P[3 * q + 2] - z; s += (vx * nx + vy * ny + vz * nz) / (vx * vx + vy * vy + vz * vz + 1e-9); } C.arete[i] = Math.max(0, Math.min(1, 0.5 - s / Math.max(1, V[i].length) * 0.0035));
      var larg = Math.sqrt(F.A[i]) || 1e-3; C.coule[i] = Math.min(1, Math.log(1 + E.debit[i] / larg / 0.03) / Math.log(1 + 1.6 / 0.03));
      /* creux qui gardent l'eau ; le bord d'où la goutte pend reste mouillé aussi */
      if (grand && grand[i]) C.creux[i] = 0.75; else if (E.plein[i]) C.creux[i] = 0.18 + 0.32 * lis(0, 0.004, E.niveau[i] - y); else if (E.goutte[i] && E.debit[i] > 1e-6) C.creux[i] = 0.32 * lis(0, 2e-4, E.debit[i]);
    }
    /* l'humidité gagne un peu autour */
    for (k = 0; k < 2; k++) ['creux', 'coule', 'feu', 'arete'].forEach(function (c) { var G = C[c], H = new Float32Array(n); for (var i = 0; i < n; i++) { if (c === 'creux' && G[i] > 0.6) { H[i] = G[i]; continue; } var s = G[i] * 2, w = 2; for (var j = 0; j < V[i].length; j++) { var g = G[V[i][j]]; if (c === 'creux' && g > 0.6) g = 0.3; s += g; w++; } H[i] = s / w; if (c === 'creux') H[i] = Math.max(H[i], G[i] * 0.85); } C[c] = H; });
    return { champs: C, eaux: E, recipient: R, arbre: S };
  }
  /* huit nombres par sommet, sur un octet : deux paquets de quatre. L'épaisseur est rangée en racine (0 à 25 mm). */
  function ranger(F, C, q) { var v = F.vers[q], n = v.length, A = new Uint8Array(4 * n), B = new Uint8Array(4 * n), o = function (x) { return Math.max(0, Math.min(255, Math.round(255 * x))); }; for (var i = 0; i < n; i++) { var k = v[i]; A[4 * i] = o(C.pluie[k]); A[4 * i + 1] = o(C.creux[k]); A[4 * i + 2] = o(C.coule[k]); A[4 * i + 3] = o(C.feu[k]); B[4 * i] = o(C.ouvert[k]); B[4 * i + 1] = o(C.main[k]); B[4 * i + 2] = o(C.arete[k]); B[4 * i + 3] = o(Math.sqrt(Math.min(25, C.epaisseur[k]) / 25)); } return [A, B]; }
  /* des gouttes à suivre : leur chemin, point par point, jusqu'au bord, et la hauteur où elles tombent */
  function chemins(F, E, combien, graine) {
    var L = [], x = graine || 974, h = function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }, c = 0, S = new Float32Array(F.n), i; for (i = 0; i < F.n; i++) { c += F.A[i] * E.pluie[i]; S[i] = c; } if (!c) return L;
    for (var g = 0; g < combien * 6 && L.length < combien; g++) { var u = h() * c, a = 0, b = F.n - 1; while (a < b) { var m = (a + b) >> 1; if (S[m] < u) a = m + 1; else b = m; } var p = [], k = a, garde = 0; while (k >= 0 && garde++ < 900) { p.push(k); if (E.plein[k]) break; if (E.goutte[k]) break; k = E.vers[k]; } if (p.length < 6) continue; var pts = new Float32Array(p.length * 3); for (i = 0; i < p.length; i++) for (var d = 0; d < 3; d++) { var s = 0, w = 0; for (var z = -3; z <= 3; z++) { var r = p[Math.max(0, Math.min(p.length - 1, i + z))]; s += F.P[3 * r + d] + F.N[3 * r + d] * 6e-4; w++; } pts[3 * i + d] = s / w; } var f = p[p.length - 1]; L.push({ points: pts, tombe: !!E.goutte[f], jusqua: E.chute[f] >= 0 ? F.P[3 * E.chute[f] + 1] : 0 }); }
    return L;
  }

  /* ============================================================ le rendu (three.js, WebGLRenderer) */
  /* La fine pellicule d'oxyde du cuivre donne ses couleurs avant de brunir : lumière renvoyée par le dessus et par le dessous de la couche.
     Indices du cuivre et de la cuprite à 650, 550 et 450 nm : ordres de grandeur des tables optiques usuelles (repère). */
  var CU = [[0.21, 3.67], [1.02, 2.58], [1.15, 2.40]], CUPRITE = [[2.85, 0.02], [2.95, 0.12], [3.05, 0.75]], ONDE = [650, 550, 450];
  function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function cdiv(a, b) { var d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
  function fresnel(n1, n2) { return cdiv([n1[0] - n2[0], -(n1[1] - n2[1])], [n1[0] + n2[0], -(n1[1] + n2[1])]); }
  function film(nm) { return ONDE.map(function (l, i) { var r01 = fresnel([1, 0], CUPRITE[i]), r12 = fresnel(CUPRITE[i], CU[i]), d = 2 * PI * nm / l, a = 2 * d * CUPRITE[i][0], k = Math.exp(-2 * d * CUPRITE[i][1]), e = [k * Math.cos(a), -k * Math.sin(a)], x = cmul(r12, e), h = [r01[0] + x[0], r01[1] + x[1]], b = cmul(r01, x), t = cdiv(h, [1 + b[0], b[1]]); return Math.min(1, t[0] * t[0] + t[1] * t[1]); }); }

  /* une image de bruits sans couture : R nuages, G grain, B bulles (distance au plus proche), A taches.
     Des nuages flous tirés d'un bruit blanc, et non d'un quadrillage : une grille se voit dès que la lumière rase. */
  function bruits(n) {
    var D = new Uint8Array(n * n * 4), h = function (x, y, g) { var s = Math.sin(x * 127.1 + y * 311.7 + g * 74.7) * 43758.5453; return s - Math.floor(s); };
    function flou(A, r) { var B = new Float32Array(n * n), i, j, k, p, s, w = 1 / (2 * r + 1); for (p = 0; p < 3; p++) { for (j = 0; j < n; j++) { s = 0; for (k = -r; k <= r; k++) s += A[j * n + ((k % n) + n) % n]; for (i = 0; i < n; i++) { B[j * n + i] = s * w; s += A[j * n + (i + r + 1) % n] - A[j * n + ((i - r) % n + n) % n]; } } for (i = 0; i < n; i++) { s = 0; for (k = -r; k <= r; k++) s += B[(((k % n) + n) % n) * n + i]; for (j = 0; j < n; j++) { A[j * n + i] = s * w; s += B[((j + r + 1) % n) * n + i] - B[(((j - r) % n + n) % n) * n + i]; } } } return A; }
    function nuage(f, g) { var A = new Float32Array(n * n), i, m = 0, v = 0, x = 7919 * g + 31, t; for (i = 0; i < A.length; i++) { x = (x + 0x6D2B79F5) | 0; t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; A[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; } var r = Math.round(n / f * 0.26); if (r > 0) flou(A, r); for (i = 0; i < A.length; i++) m += A[i]; m /= A.length; for (i = 0; i < A.length; i++) v += (A[i] - m) * (A[i] - m); v = Math.sqrt(v / A.length) || 1; for (i = 0; i < A.length; i++) A[i] = Math.max(0, Math.min(1, 0.5 + (A[i] - m) / v * 0.215)); return A; }
    function cel(u, v, f, g) { var x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y), d = 9; for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var c = ((i + a) % f + f) % f, e = ((j + b) % f + f) % f, t = h(c, e, g + 5), dx = i + a + 0.15 + 0.7 * h(c, e, g) - x, dy = j + b + 0.15 + 0.7 * h(c, e, g + 9) - y, q = Math.sqrt(dx * dx + dy * dy) / (0.25 + 0.75 * t); if (q < d) d = q; } return Math.min(1, d); }
    var N = [nuage(4, 1), nuage(8, 2), nuage(16, 3), nuage(32, 4), nuage(32, 6), nuage(64, 7), nuage(256, 8), nuage(6, 21), nuage(13, 23)];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var u = x / n, v = y / n, p = y * n + x, o = p * 4; D[o] = 255 * (0.5 * N[0][p] + 0.27 * N[1][p] + 0.15 * N[2][p] + 0.08 * N[3][p]); D[o + 1] = 255 * (0.5 * N[4][p] + 0.3 * N[5][p] + 0.2 * N[6][p]); D[o + 2] = 255 * Math.min(cel(u, v, 9, 11), cel(u, v, 21, 17)); D[o + 3] = 255 * (0.6 * N[7][p] + 0.4 * N[8][p]); }
    return D;
  }

  var TETE_V = 'attribute vec4 _kwa; attribute vec4 _kwb; attribute float kwFrotte; varying vec4 vKa; varying vec4 vKb; varying vec3 vKp; varying vec3 vKn; varying vec3 vKw; varying float vKf; uniform vec4 uKt; uniform vec4 uKs;\n';
  var GLSL = [
    'varying vec4 vKa; varying vec4 vKb; varying vec3 vKp; varying vec3 vKn; varying vec3 vKw; varying float vKf;',
    'uniform sampler2D uKb; uniform sampler2D uKfilm; uniform vec4 uKt; uniform vec4 uKs; uniform vec4 uKe; uniform vec4 uKx; uniform mat3 uKm; uniform float uKr;',
    /* uKt : microns perdus, années, abri, soin. uKs : pluie du lieu (0-1), mousse, dedans, noir du feu. uKe : pluie en ce moment, niveau de l'eau (m), temps, usage de la main. uKx : grosseur des bulles, eau trouble, neuf, - */
    'vec4 kt(vec3 p, vec3 w){ return texture2D(uKb, p.yz)*w.x + texture2D(uKb, p.zx + .37)*w.y + texture2D(uKb, p.xy + .71)*w.z; }',
    'vec3 kwC; float kwR, kwM, kwH, kwA;',
    'float ks(float a, float b, float x){ return smoothstep(a, b, x); }',
    'void patine(){',
    ' vec3 n = normalize(vKn), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec3 p = vKp; float px = max(length(fwidth(p)), 1e-6);',
    ' vec4 a = kt(p*3.1, w), b = kt(p*13., w); float fin = 1. - ks(.0006, .0022, px); vec4 c = mix(vec4(.5), kt(p*52., w), fin); vec4 co = kt(p*vec3(17., 1.1, 17.) + .19, w);',
    ' float pl = vKa.x*(1. - uKt.z)*(1. - uKs.z), re = min(vKa.y, .5)*2.*(1. - uKt.z)*(1. - uKs.z), cl = vKa.z*(1. - uKt.z)*(1. - uKs.z), dans = step(.6, vKa.y), ou = vKb.x, ma = vKb.y*uKe.w, ar = vKb.z*2. - 1., ep = 25.*vKb.w*vKb.w;',
    ' float haut = dot(normalize(vKw - vKp + n*0.) , vec3(0.)) + n.y; float traine = ks(.42, .72, co.r*.75 + b.r*.25)*cl;',
    ' float sous = dans*ks(.004, -.002, vKw.y - uKe.y)*step(-.5, uKe.y), ligne = dans*exp(-pow((vKw.y - uKe.y)/.006, 2.))*step(-.5, uKe.y);',
    ' float mo = .55 + .35*pl + 1.0*re + .55*traine + .30*(1. - ou) + .9*sous + .8*ligne + .5*ks(.03, .0, vKw.y)*(1. - uKs.z);',
    ' float frotte = clamp(vKf*1.55 - .10 - .75*(1. - vKf*.55)*(b.r*.45 + c.g*.30 + a.r*.35), 0., 1.); float d = uKt.x*mo*(.45 + 1.1*a.r)*(1. - .8*ma)*exp(-10.*frotte); float an = uKt.y;',
    ' kwA = mix(1., ou, .82); kwH = 0.; kwC = vec3(.5); kwR = .8; kwM = 0.;',
    ' float vert = 0., poreux = 0.; vec3 g = kwMatiere(d, an, a, b, c, co, pl, re, cl, traine, ou, ma, ar, mo, px, vert, poreux, frotte);',
    /* le bois, la pierre et la terre moussissent où ça reste mouillé, et vers le bas */
    ' float mou = uKs.y*poreux*ks(.52, .86, a.r*.45 + b.a*.25 + .42*re + .20*pl + .16*(1. - ou) + .12*max(0., n.y) + .22*ks(.09, 0., vKw.y))*(1. - frotte); g = mix(g, mix(vec3(.034, .050, .014), vec3(.118, .142, .036), c.g*.45 + b.r*.35 + a.g*.4 - .1), mou*.92); kwR = mix(kwR, 1., mou); kwH += mou*(.0011 + .0014*c.g);',
    /* le noir du feu : d'abord un voile brun, puis la suie mate */
    ' float fe = clamp(vKa.w*uKs.w*(1. - .85*frotte)*(1. - .5*ma), 0., 1.), su = ks(.05, .55, fe + (a.r - .5)*.22 + (b.r - .5)*.12); g = mix(g, vec3(.030, .017, .010), .75*ks(.0, .35, su)); g = mix(g, vec3(.0085, .0078, .0074)*(.7 + .7*c.g), su); kwR = mix(kwR, mix(.42, .97, su), su); kwM *= 1. - su; kwH += su*c.g*.00025;',
    /* à l'intérieur, la poussière se pose sur ce qui regarde le haut */
    ' float po = uKs.z*(1. - exp(-an/9.))*ks(.35, .95, n.y)*ou*(1. - ma)*(1. - uKt.w)*(1. - frotte)*(.55 + .45*b.r)*(1. - .55*poreux); g = mix(g, vec3(.215, .185, .145), po*.55); kwR = mix(kwR, .97, po); kwM *= 1. - po;',
    /* l'eau en ce moment : elle fonce ce qui boit, elle vernit ce qui ne boit pas */
    ' float ru = ks(.48, .66, texture2D(uKb, vec2(co.r*.13 + p.x*2.1 + p.z*2.7, p.y*1.3 + uKe.z*.22)).r); ru = mix(ru, ks(.35, .75, a.r*.5 + b.r*.5), ks(.55, .85, abs(n.y))); float eau = uKe.x*clamp(pl*(.55 + .45*c.g) + cl*.55*(.35 + .65*ru) + re, 0., 1.); eau = max(eau, sous); g *= mix(1., mix(.80, .46, poreux), eau); kwR = mix(kwR, mix(.07, .30, poreux*(1. - ru)), eau*.9); kwA *= 1.;',
    ' kwH *= 1. - .88*ks(.0005, .0026, px); kwC = g; }'
  ].join('\n');

  /* chaque matière : ce que devient sa surface quand elle a perdu d microns en an années */
  var RECETTES = {
    fer: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 neuf = mix(vec3(.082, .084, .089), vec3(.150, .152, .157), b.g*.6 + a.r*.4); neuf *= .72 + .56*c.g; kwR = .52 + .16*c.g + .1*b.r; kwM = .55; kwH = c.g*kwGrain*.00028 + b.g*kwGrain*.00022;',
      ' neuf = mix(neuf, mix(vec3(.215, .205, .190), vec3(.340, .325, .300), c.g*.5 + b.g*.5), frotte*(.60 + .4*c.g)); kwR = mix(kwR, .34, frotte); kwM = mix(kwM, .95, frotte);',
      ' float seme = b.g*.45 + c.g*.35 + a.a*.35, t = d*(.30 + 1.45*seme), couv = ks(.5, 6.5, t); float vieux = 1. - exp(-an/7.), gros = clamp(log(max(t, 1.)/12.)/3.4, 0., 1.);',
      /* rouille jeune orange (lépidocrocite), puis brune et jaune (goethite), noire dessous (magnétite) */
      ' vec3 jeune = mix(vec3(.400, .130, .030), vec3(.270, .080, .022), b.r), brune = mix(vec3(.150, .062, .027), vec3(.072, .036, .021), a.a), ocre = vec3(.340, .175, .055), noire = vec3(.030, .020, .016);',
      ' vec3 ro = mix(jeune, brune, clamp(vieux*.92 - .35*re*(1. - uKs.z) - .22*traine, 0., 1.)); ro = mix(ro, ocre, ks(.60, .82, b.a*.6 + a.r*.4)*.42*(1. - uKs.z)); ro = mix(ro, noire, gros*ks(.45, .78, b.r*.6 + c.r*.4)*.65); ro *= .66 + .68*c.g; ro = mix(ro, dot(ro, vec3(.42, .42, .16))*vec3(1.02, .84, .72), uKs.z*.62);',
      ' vec3 g = mix(neuf, ro, couv); kwR = mix(kwR, .93, couv); kwM = mix(kwM, 0., ks(.1, .8, couv));',
      /* la rouille gonfle, cloque et s'écaille */
      ' float pla = ks(.10, .55, b.b), ec = gros*(1. - pla); kwH += couv*(b.g*.00020 + c.g*.00016) + gros*(b.r*.0011 + pla*.00085 + a.r*.0010); g *= 1. - .55*ec*couv;',
      /* l'huile : le métal reste noir et satiné */
      ' float hu = uKt.w*(1. - couv*.6); g = mix(g, g*vec3(.62, .60, .60), hu); kwR = mix(kwR, .40, hu*.8);',
      /* la main use et lustre */
      ' g = mix(g, mix(vec3(.060, .046, .037), vec3(.115, .094, .078), c.g), ma*.7*(1. - .6*ks(60., 400., d))); kwR = mix(kwR, .38, ma*.75); kwM = mix(kwM, .5, ma*.6);',
      /* mangé des deux côtés : le métal se perce */
      ' float ep = 25.*vKb.w*vKb.w, dp = 2.*uKt.x*.001*(.95 + .55*(1. - uKt.z)*ks(.16, .02, vKp.y)); if (dp > ep*(.62 + .95*a.a + .45*(b.r - .5))) discard; return g; }'].join('\n'),
    cuivre: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' float nm = (mix(22., 6., uKs.z)*sqrt(an*12.*mo)*(.75 + .5*a.r) + 3.)*(1. - .95*frotte)*(1. - .7*uKt.w); vec3 g = texture2D(uKfilm, vec2(clamp(nm/200., .0025, .9975), .5)).rgb; g *= vec3(1., .80, .62); g = mix(g, vec3(.30, .125, .068), .62*ks(12., 60., nm)); kwR = .30 + .10*c.g; kwM = 1.; kwH = b.r*.00010;',
      ' float br = ks(45., 160., nm*(.8 + .4*b.r)); vec3 brun = mix(vec3(.112, .056, .038), vec3(.046, .029, .023), clamp(a.a*.7 + .5*ks(300., 1400., nm) - .25*ma, 0., 1.)); brun = mix(brun, vec3(.180, .092, .060), ks(.60, .82, b.a)*.30); brun *= .74 + .52*c.g; g = mix(g, brun, br); kwM = mix(kwM, .38, br); kwR = mix(kwR, .46 + .14*b.r, br);',
      /* le vert-de-gris : il faut plusieurs microns et de l'eau qui reste */
      ' float ve = ks(2.6, 9.5, d*(.45 + .55*mo)*(.55 + .9*b.a)*(.8 + .5*a.a) + 2.2*re*ks(.5, 4., d)); vec3 vg = mix(vec3(.105, .235, .175), vec3(.270, .420, .330), b.g*.7 + c.g*.3); vg = mix(vg, vec3(.045, .090, .080), ks(.55, .85, co.r)*.45); g = mix(g, vg, ve); kwR = mix(kwR, .95, ve); kwM *= 1. - ve; kwH += ve*(c.g*.00025 + b.g*.00025); g = mix(g, vec3(.33, .17, .10), ma*.45*(1. - ve)); kwR = mix(kwR, .30, ma*.6); kwM = mix(kwM, .8, ma*.5); vert = ve; return g; }'].join('\n'),
    soudure: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' float v = ks(.02, .9, (1. - exp(-an/14.))*(.6 + .8*b.r)); vec3 g = mix(vec3(.50, .505, .51), mix(vec3(.205, .225, .185), vec3(.385, .405, .340), b.g), v); g = mix(g, vec3(.15, .27, .20), v*ks(.45, .75, b.a)*.55); g *= .75 + .5*c.g; kwR = mix(.38, .95, v); kwM = mix(.85, 0., v); kwH = b.g*.0006 + c.g*.0003; return g; }'].join('\n'),
    zinc: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' float t = d*(.6 + .8*b.r)*(1. - .4*uKt.w), m = ks(.02, .75, t); vec3 g = mix(vec3(.62, .635, .655), mix(vec3(.150, .156, .162), vec3(.275, .282, .288), a.a*.6 + b.g*.4), m); kwR = mix(.30, .66 + .14*b.r, m); kwM = mix(1., .42, m); kwH = b.r*.00010 + c.g*.00005;',
      ' float bl = ks(.55, .82, .62*re + .40*traine + .34*b.a + .20*(1. - ou))*ks(.4, 3., d); g = mix(g, mix(vec3(.42, .43, .42), vec3(.62, .63, .61), c.g), bl*.85); kwR = mix(kwR, .97, bl); kwM *= 1. - bl; kwH += bl*c.g*.0002;',
      ' float ra = ks(.70, .74, texture2D(uKb, vec2(vKp.x*1.3 + vKp.z*2.9 + vKp.y*.9, vKp.y*31. + vKp.x*7.)).r)*ks(.55, .70, a.r)*m; g = mix(g, vec3(.40, .41, .42), ra*.5); g = mix(g, vec3(.075, .078, .08), ks(.66, .80, b.a*.7 + a.r*.3)*.45*m*(1. - bl)); g = mix(g, vec3(.45, .46, .47), ma*.5); kwR = mix(kwR, .38, ma*.6); return g; }'].join('\n'),
    bois: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 q = uKm*vKp; float r = length(q.xz); vec3 n = uKm*normalize(vKn), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; float fi = kt(q*vec3(46., 1.7, 46.), w).r, fl = kt(q*vec3(15., .62, 15.) + .4, w).r, cer = sin((r*1.0 + .006*a.r)*2400.); float bout = ks(.75, .95, abs(n.y)); float f = mix(fi*.6 + fl*.4, .5 + .22*cer*(1. - ks(.0004, .0014, px)) + .2*(b.r - .5), bout);',
      ' vec3 g = mix(vec3(.170, .070, .032), vec3(.360, .185, .090), f); g = mix(g, vec3(.095, .038, .020), ks(.62, .80, fl)*.7); g *= .74 + .52*kt(q*vec3(4.3, .16, 4.3) + .8, w).r; float dd = uKs.z, vi = 1. - exp(-an/14.); vec3 brun = mix(vec3(.050, .029, .020), vec3(.165, .096, .063), f); g = mix(g, brun, vi*(dd*.95 + (1. - dd)*.35));',
      /* dehors, le soleil et la pluie enlèvent le brun : le bois grise en quelques saisons */
      ' float gr = (1. - dd)*(1. - exp(-an/1.6))*(.45 + .55*pl)*(1. - .8*uKt.w)*(.65 + .35*ou); g = mix(g, mix(vec3(.105, .100, .092), vec3(.330, .318, .292), f), gr*.92);',
      ' float fe = ks(.80 - .20*vi*(1. - .7*dd), .86, kt(q*vec3(30., .9, 30.) + .13, w).a)*(1. - bout)*vi*(1. - .8*ks(.0005, .0020, px)); g *= 1. - .82*fe; kwH = f*.00045*(.4 + gr) - fe*.0016 + c.g*.00010; kwR = mix(.62, .90, max(gr, .3*vi)); kwR = mix(kwR, .50, uKt.w*.6);',
      ' g = mix(g, g*vec3(.70, .62, .58), ma*.6); kwR = mix(kwR, .30, ma*.75); poreux = 1.; return g; }'].join('\n'),
    bois_noir: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 n = uKm*normalize(vKn), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; float f = kt(uKm*vKp*vec3(40., 2.2, 40.), w).r; vec3 g = mix(vec3(.050, .026, .015), vec3(.120, .062, .034), f); g = mix(g, vec3(.020, .014, .011)*(1. + f), 1. - exp(-an/10.)); float gr = (1. - uKs.z)*(1. - exp(-an/2.5))*pl; g = mix(g, vec3(.17, .165, .155)*(.7 + .6*f), gr*.8*(1. - .7*uKt.w)); kwH = f*.00016; kwR = mix(.55, .85, gr); kwR = mix(kwR, .26, ma*.8); poreux = .8; return g; }'].join('\n'),
    basalte: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 n = normalize(vKn), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; float s = uKx.x, b1 = kt(vKp*5.2/s, w).b, b2 = kt(vKp*11./s + .3, w).b, b3 = mix(.8, kt(vKp*26./s + .6, w).b, 1. - ks(.0008, .0026, px)); float bu = uKx.w, t1 = ks(.25, .10, b1)*bu, t2 = ks(.31, .13, b2)*mix(.25, 1., bu), t3 = ks(.44, .17, b3)*mix(.45, 1., bu), tr = max(max(t1, t2), t3*.95);',
      ' vec3 g = mix(vec3(.088, .083, .078), vec3(.158, .150, .141), a.r*.5 + b.g*.5)*(.72 + .56*kt(vKp*.9 + .5, w).r); g *= .52 + .96*c.g; g = mix(g, vec3(.30, .30, .28), ks(.86, .93, c.g)*.30*(1. - ks(.0005, .0015, px))); g *= 1. - .68*tr; g *= .82 + .36*ks(.35, .65, b.r); kwH = -(t1*.0034 + t2*.0019 + t3*.0013)*s + b.r*.0022 + b.g*.0009 + c.g*.0004; kwR = .96; kwA *= 1. - .55*tr;',
      /* les lichens, en ronds pâles, très lents */
      ' float li = (1. - uKs.z)*ks(.60, .74, b.a*.55 + a.a*.45 + .10*pl)*ks(4., 45., an)*(1. - tr)*(.12 + .88*ks(.1, .6, uKs.x)); g = mix(g, mix(vec3(.215, .225, .175), vec3(.360, .365, .300), c.g), li*.72); g = mix(g, g*.78, ma*.5); kwR = mix(kwR, .6, ma*.6); poreux = 1.; return g; }'].join('\n'),
    terre: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 g = mix(vec3(.420, .270, .155), vec3(.530, .375, .230), a.r*.6 + b.g*.4); g *= .84 + .32*c.g; float v = 1. - exp(-an/18.); vec3 sale = mix(vec3(.170, .122, .080), vec3(.330, .240, .148), ks(.24, .76, a.a*.42 + b.r*.33 + co.r*.12 + c.r*.13)); g = mix(g, sale, v*.80); g = mix(g, vec3(.070, .048, .034), v*ks(.60, .82, b.a*.4 + co.r*.4 + c.r*.2)*.42); g = mix(g, vec3(.50, .47, .41), (1. - uKs.z)*v*ks(.62, .82, co.a*.6 + b.r*.4)*.45*(1. - uKt.z)); kwH = b.g*.00030 + c.g*.00018 + co.r*.0002; kwR = .90; kwR = mix(kwR, .62, ma*.5); poreux = 1.; return g; }'].join('\n'),
    glacure: [
      'vec3 kwMatiere(float d, float an, vec4 a, vec4 b, vec4 c, vec4 co, float pl, float re, float cl, float traine, float ou, float ma, float ar, float mo, float px, inout float vert, inout float poreux, float frotte){',
      ' vec3 g = mix(vec3(.500, .325, .105), vec3(.640, .470, .215), a.r*.6 + b.r*.4); g = mix(g, vec3(.30, .145, .045), ks(.60, .85, a.a)*.6); g *= .90 + .2*c.g; kwR = .20 + .12*b.r; kwH = b.r*.00012; float v = 1. - exp(-an/25.), ecl = ks(.80 - .26*v, .84 - .22*v, b.a*.65 + .35*c.a + .16*ar); g = mix(g, vec3(.380, .245, .145)*(.8 + .4*c.g), ecl); kwR = mix(kwR, .92, ecl); kwH -= ecl*.0006; float cr = 1. - ks(.0, .10, abs(b.b - .55)); g *= 1. - .22*cr*v; g = mix(g, g*vec3(.62, .55, .48), v*.45*b.r); poreux = ecl*.8; return g; }'].join('\n')
  };
  RECETTES.fonte = RECETTES.fer; var GRAIN = { fonte: '2.6', fer: '1.0' };

  /* { THREE, objet, fiche, matieres, fibre, bulles, reflets } : l'objet reprend sa matière. Rend null si ?patine=0.
     matieres : { nom de matière du modèle: 'bois' } ; fibre : sens du bois ; bulles : 0 à 1 pour le basalte ; reflets : force des reflets sur le métal quand la lumière du ciel est réglée très bas. */
  function creer(o) {
    if (racine && racine.location && /[?&]patine=0/.test(racine.location.search || '')) return null;
    var T3 = o.THREE, V = {}, mats = [], U = { uKb: { value: null }, uKfilm: { value: null }, uKe: { value: new T3.Vector4(0, -9, 0, 1) } }, i, etat = { lieu: 'kaz', ans: 60, abri: 0, soin: 0, feu: 0, main: 1, pluie: 0, litres: 0 };
    if (!creer.bruit) { var n = 256, t = new T3.DataTexture(bruits(n), n, n, T3.RGBAFormat); t.wrapS = t.wrapT = T3.RepeatWrapping; t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; creer.bruit = t; var f = new Uint8Array(256 * 4); for (i = 0; i < 256; i++) { var c = film(i / 255 * 200); for (var k = 0; k < 3; k++) f[4 * i + k] = 255 * c[k]; f[4 * i + 3] = 255; } var tf = new T3.DataTexture(f, 256, 1, T3.RGBAFormat); tf.minFilter = tf.magFilter = T3.LinearFilter; tf.needsUpdate = true; creer.film = tf; }
    U.uKb.value = creer.bruit; U.uKfilm.value = creer.film;
    var mailles = []; o.objet.updateMatrixWorld(true); o.objet.traverse(function (m) { if (m.isMesh) mailles.push(m); });
    /* un objet venu d'ailleurs n'a pas ses champs : on les calcule ici, avec moins de rayons */
    function lireForme() { var inv = new T3.Matrix4().copy(o.objet.matrixWorld).invert(), L = mailles.map(function (m) { var g = m.geometry, p = g.attributes.position, M = new T3.Matrix4().multiplyMatrices(inv, m.matrixWorld), v = new T3.Vector3(), P = new Float32Array(p.count * 3); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; } return { pos: P, idx: g.index ? g.index.array : null, matiere: quelle(m), noeud: (m.parent && m.parent !== o.objet && m.parent.children.length > 1 && !m.parent.parent.isScene ? m.parent.name : m.name) }; }); return forme(L); }
    function quelle(m) { return (o.matieres && (o.matieres[m.material.name] || o.matieres['*'])) || matiereDe(m.material.name) || 'fer'; }
    if (mailles.some(function (m) { return !m.geometry.attributes._kwa; })) { var F0 = lireForme(), C0 = champs(F0, { rayons: 12, gouttes: 8, feu: o.fiche && o.fiche.patine && o.fiche.patine.feu, mains: o.fiche && o.fiche.patine && o.fiche.patine.mains }); mailles.forEach(function (m, q) { var R = ranger(F0, C0.champs, q); m.geometry.setAttribute('_kwa', new T3.BufferAttribute(R[0], 4, true)); m.geometry.setAttribute('_kwb', new T3.BufferAttribute(R[1], 4, true)); }); V._forme = { F: F0, C: C0 }; }
    mailles.forEach(function (m) {
      var nom = quelle(m), rec = RECETTES[nom] || RECETTES.fer, u = { uKt: { value: new T3.Vector4(0, 0, 0, 0) }, uKs: { value: new T3.Vector4(0, 0, 0, 0) }, uKx: { value: new T3.Vector4(/dessous/.test(m.name + (m.parent ? m.parent.name : '')) ? 1.55 : 0.95, 0, 0, o.bulles == null ? 1 : o.bulles) } }, mt = new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 }), fi = (o.fibre && (o.fibre[m.name] || (m.parent && o.fibre[m.parent.name]))) || (o.fiche && o.fiche.patine && o.fiche.patine.fibre && (o.fiche.patine.fibre[m.name] || (m.parent && o.fiche.patine.fibre[m.parent.name]))) || (nom === 'bois_noir' ? [1, 0, 0] : [0, 1, 0]); u.uKr = { value: o.reflets || 1 }; u.uKm = { value: new T3.Matrix3().setFromMatrix4(new T3.Matrix4().makeRotationFromQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(fi[0], fi[1], fi[2]).normalize(), new T3.Vector3(0, 1, 0)))) };
      m.geometry.setAttribute('kwFrotte', new T3.BufferAttribute(new Float32Array(m.geometry.attributes.position.count), 1)); mt.name = 'patine_' + nom; mt.customProgramCacheKey = function () { return 'kwpatine-' + nom; };
      mt.onBeforeCompile = function (s) {
        Object.assign(s.uniforms, U, u);
        s.vertexShader = TETE_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKa = _kwa; vKb = _kwb; vKf = kwFrotte; vKp = position; vKn = normal;' + (/^fer$|^fonte$/.test(nom) ? '\n { float e = .025*_kwb.w*_kwb.w, k = uKt.x*1e-6*(.6 + .8*min(_kwa.y, .5) + .35*_kwa.x); transformed -= normal*min(k, e*.42); }' : '')).replace('#include <project_vertex>', '#include <project_vertex>\n vKw = (modelMatrix*vec4(transformed, 1.)).xyz;');
        s.fragmentShader = (GRAIN[nom] ? '#define kwGrain ' + GRAIN[nom] + '\n' : '') + GLSL.replace('vec3 kwC;', 'vec3 kwC;').replace('float ks(float a', 'float ks(float a').replace('void patine(){', rec + '\nvoid patine(){') + '\n' + s.fragmentShader
          .replace('#include <map_fragment>', '#include <map_fragment>\n patine(); diffuseColor.rgb = kwC;')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = clamp(kwR, .04, 1.); metalnessFactor = clamp(kwM, 0., 1.);')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec2 dh = vec2(dFdx(kwH), dFdy(kwH)); float lim = length(sx) + length(sy); dh = clamp(dh, -lim*.9, lim*.9); vec3 gr = sign(de)*(dh.x*r1 + dh.y*r2); normal = normalize(abs(de)*normal - gr); }')
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= kwA; reflectedLight.indirectSpecular *= mix(kwA*kwA, 1., .12)*mix(1., uKr, max(kwM, 1. - smoothstep(.15, .5, kwR)));');
      };
      m.userData.avant = m.material; m.material = mt; m.castShadow = m.receiveShadow = true; mats.push({ m: m, mt: mt, u: u, nom: nom });
    });
    V.materiaux = mats; V.etat = etat;
    /* lieu, ans, abri (0/1), soin (0-1), feu (0-1), main (0-1), pluie (0-1), litres dans le récipient */
    V.regler = function (r) {
      Object.assign(etat, r || {}); var l = lieu(etat.lieu), mou = l.dedans ? 0 : Math.min(1, l.pluie / 3600) * Math.min(1, Math.max(0, (l.humidite - 60) / 26)) * (1 - Math.exp(-etat.ans / 5)) * (etat.abri ? 0.25 : 1) * (1 - 0.95 * etat.soin);
      mats.forEach(function (x) { var d = MATIERES[x.nom] || {}, p = d.metal ? perte(d.metal, l, etat.ans, { soin: etat.soin, abri: etat.abri }) : 0; x.u.uKt.value.set(p, etat.ans, etat.abri ? 1 : 0, etat.soin); x.u.uKs.value.set(Math.min(1, l.pluie / 4000), mou, l.dedans ? 1 : 0, etat.feu); });
      var R = o.fiche && o.fiche.calcul && o.fiche.calcul.recipient; U.uKe.value.x = l.dedans || etat.abri ? 0 : etat.pluie; U.uKe.value.y = R && etat.litres > 0.02 ? hauteurDe(R, etat.litres) : -9; U.uKe.value.w = etat.main; if (V.eau) V.eau.poser(etat.litres); return V;
    };
    /* l'eau dans le récipient */
    (function () {
      var R = o.fiche && o.fiche.calcul && o.fiche.calcul.recipient; if (!R || !R.rayons) return; var N = 48, g = new T3.BufferGeometry(), P = new Float32Array((N * 4 + 1) * 3), I = [], mt = new T3.MeshStandardMaterial({ color: 0x0a120f, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.84, envMapIntensity: 0.42 }), uT = { value: 0 }, uP = { value: 0 }; for (var a = 0; a < N; a++) { var b = (a + 1) % N; I.push(0, 1 + b, 1 + a); for (var k = 0; k < 3; k++) { var x = 1 + k * N; I.push(x + a, x + b, x + N + a, x + b, x + N + b, x + N + a); } }
      g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('normal', new T3.BufferAttribute(new Float32Array(P.length).map(function (_, i) { return i % 3 === 1 ? 1 : 0; }), 3));
      mt.onBeforeCompile = function (s) { s.uniforms.uT = uT; s.uniforms.uP = uP; s.vertexShader = 'varying vec3 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = position;'); s.fragmentShader = 'varying vec3 vE; uniform float uT; uniform float uP;\nfloat eh(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 g = vec2(0.), q = vE.xz*34.; for (int j = 0; j < 3; j++){ vec2 u = q*(1. + .37*float(j)) + float(j)*3.7, c = floor(u); float t = uT*1.1 + eh(c)*7., k = floor(t), f = t - k; vec2 e = u - c - .5 - (vec2(eh(c + k), eh(c + k + 9.)) - .5)*.6; float r = length(e), w = sin((r - f*.7)*42.)*exp(-abs(r - f*.7)*13.)*(1. - f)*(1. - smoothstep(.34, .5, r)); g += e/max(r, .01)*w; } vec3 nw = normalize(vec3(-g.x*uP*.8, 1., -g.y*uP*.8)); normal = normalize((viewMatrix*vec4(nw, 0.)).xyz); }'); };
      var me = new T3.Mesh(g, mt); me.name = 'eau'; me.receiveShadow = true; me.visible = false; me.renderOrder = 2; o.objet.add(me);
      V.eau = { maille: me, temps: uT, pluie: uP, poser: function (litres) { if (!(litres > 0.02)) { me.visible = false; return; } var y = hauteurDe(R, litres), f = (y - R.bas) / (R.haut - R.bas) * (R.rayons.length - 1), i = Math.min(R.rayons.length - 2, Math.floor(f)), t = f - i, A = R.rayons[i], B = R.rayons[i + 1], n = A.length, p = g.attributes.position; p.setXYZ(0, R.x || 0, y, R.z || 0); for (var a = 0; a < N; a++) { var u = a / N * n, q = Math.floor(u) % n, v = u - Math.floor(u), r = (A[q] * (1 - v) + A[(q + 1) % n] * v) * (1 - t) + (B[q] * (1 - v) + B[(q + 1) % n] * v) * t, an = a / N * 2 * PI; for (var k = 0; k < 4; k++) p.setXYZ(1 + k * N + a, (R.x || 0) + Math.cos(an) * r * (k + 1) / 4, y, (R.z || 0) + Math.sin(an) * r * (k + 1) / 4); } p.needsUpdate = true; g.computeBoundingSphere(); me.visible = true; } };
    })();
    /* le doigt frotte : le métal revient à nu là où il passe (repère de l'objet) */
    V.frotter = function (pt, rayon, force) { var n = 0; mats.forEach(function (x) { if (!/fer|fonte|cuivre|zinc/.test(x.nom)) return; var p = x.m.geometry.attributes.position, a = x.m.geometry.attributes.kwFrotte, L = x.m.worldToLocal(pt.clone()), r2 = rayon * rayon, q = false; for (var i = 0; i < p.count; i++) { var dx = p.getX(i) - L.x, dy = p.getY(i) - L.y, dz = p.getZ(i) - L.z, d = dx * dx + dy * dy + dz * dz; if (d < r2) { var v = Math.min(1, a.getX(i) + (force || 0.3) * (1 - d / r2)); if (v !== a.getX(i)) { a.setX(i, v); q = true; n++; } } } if (q) a.needsUpdate = true; }); return n; };
    V.salir = function () { mats.forEach(function (x) { var a = x.m.geometry.attributes.kwFrotte; a.array.fill(0); a.needsUpdate = true; }); };
    /* des gouttes qui suivent le chemin calculé */
    V.gouttes = function (combien) {
      if (V._g) return V._g; var K = V._forme || (V._forme = (function () { var F = lireForme(); return { F: F, C: { eaux: eaux(F, { gouttes: 8 }) } }; })()), L = chemins(K.F, K.C.eaux, combien || 90), g = new T3.SphereGeometry(1, 8, 6), mt = new T3.MeshStandardMaterial({ color: 0x8d9499, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.42, envMapIntensity: 1.4 }), me = new T3.InstancedMesh(g, mt, L.length), M = new T3.Matrix4(), q = new T3.Quaternion(), p = new T3.Vector3(), s = new T3.Vector3(), S = L.map(function (c, i) { return { t: -((i * 0.618) % 1) * 3.2, c: c, k: 0.7 + 0.6 * ((i * 0.381) % 1) }; }); me.frustumCulled = false; me.name = 'gouttes'; o.objet.add(me); me.visible = false;
      V._g = { maille: me, maj: function (dt, vue) { me.visible = vue; if (!vue) return; S.forEach(function (x, i) { x.t += dt * x.k; var n = x.c.points.length / 3, d = n / 34, r = 0.0015 * (0.8 + 0.5 * x.k), P = x.c.points; if (x.t < 0) { M.makeScale(0, 0, 0); } else if (x.t < d) { var f = x.t / d * (n - 1), a = Math.floor(f), b = Math.min(n - 1, a + 1), u = f - a; p.set(P[3 * a] * (1 - u) + P[3 * b] * u, P[3 * a + 1] * (1 - u) + P[3 * b + 1] * u, P[3 * a + 2] * (1 - u) + P[3 * b + 2] * u); s.set(r, r * 1.5, r); M.compose(p, q, s); } else { var h = x.t - d - 0.25, e = P[3 * n - 2], y = h < 0 ? e - r * 0.8 * (h + 0.25) / 0.25 : e - 4.9 * h * h; if (!x.c.tombe || y < x.c.jusqua) { x.t = -0.4 - ((i * 0.618) % 1) * 2; M.makeScale(0, 0, 0); } else { p.set(P[3 * n - 3], y, P[3 * n - 1]); s.set(r * 1.1, r * 1.7, r * 1.1); M.compose(p, q, s); } } me.setMatrixAt(i, M); }); me.instanceMatrix.needsUpdate = true; } }; return V._g;
    };
    V.maj = function (dt) { U.uKe.value.z += dt; if (V.eau) { V.eau.temps.value += dt; V.eau.pluie.value = U.uKe.value.x; } if (V._g) V._g.maj(dt, U.uKe.value.x > 0.05); };
    /* ce que dit le calcul, en clair */
    V.dire = function () { var l = lieu(etat.lieu), L = []; mats.forEach(function (x) { var d = MATIERES[x.nom]; if (!d.metal || L.some(function (q) { return q.nom === d.nom; })) return; L.push({ nom: d.nom, metal: d.metal, microns: perte(d.metal, l, etat.ans, { soin: etat.soin, abri: etat.abri }), parAn: vitesse(d.metal, l) * (1 - 0.94 * etat.soin) * (etat.abri && !l.dedans ? 0.6 : 1) }); }); return L; };
    V.liberer = function () { mats.forEach(function (x) { x.m.material = x.m.userData.avant; x.mt.dispose(); }); if (V._g) { V._g.maille.removeFromParent(); V._g.maille.dispose(); } if (V.eau) { V.eau.maille.removeFromParent(); V.eau.maille.geometry.dispose(); } };
    V.regler({}); return V;
  }
  var SAVOIR = {
    sujet: 'patine : la matière et le temps', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-patine.js',
    resume: 'Un objet posé quelque part à La Réunion vieillit selon son endroit : le chemin de l\'eau est calculé sur sa vraie forme, le métal perdu en microns suit le sel et l\'humidité du lieu, puis la matière le montre (fonte qui rouille et se perce, cuivre qui brunit et verdit où l\'eau reste, zinc qui se ternit, bois qui grise, basalte qui moussit, terre cuite qui se tache, noir du feu, poli de la main, pluie, eau dans le récipient, doigt qui remet le métal à nu).',
    quand: ['objets lontan, outils, tôles, portails, jeux de patrimoine', 'laisser passer le temps, comparer dehors et dedans', 'expliquer pourquoi on essuie, on huile, on range', 'eau qui dort et moustiques', 'donner une matière crédible à un modèle sans texture'],
    regles: [
      'L\'âge et le lieu décident de l\'aspect : V.regler({ lieu, ans }). On ne choisit jamais une couleur de rouille au goût.',
      'La rouille suit l\'eau : elle est plus forte sous les bords, dans les creux et le long des coulures. La main, elle, lustre et protège.',
      'Au bord de mer au vent, le fer nu se mange des dizaines de fois plus vite qu\'à Cilaos ; dans la kaz il tient des siècles.',
      'Dehors la rouille est orange puis brune ; dedans elle reste brun sombre. Le cuivre brunit d\'abord et ne verdit qu\'avec des années et de l\'eau.',
      'Dire à l\'écran que les vitesses sont calculées : aucune mesure de corrosion n\'est publiée à La Réunion.',
      'Un récipient dehors se remplit averse par averse et déborde : rappeler qu\'on vide l\'eau au moins une fois par semaine à cause des moustiques.',
      'Un objet de musée se regarde sur la page du musée : sa photo n\'est ni copiée ni publiée, elle sert à relever les formes.',
      'Un modèle porte ses champs calculés à l\'avance (_KWA, _KWB) par outils/objets3d/champs.cjs ; sans eux, creer() les calcule à l\'ouverture, plus lentement.',
      'Bois : donner le sens du fil (fiche.patine.fibre ou fibre: { nom: [x, y, z] }), sinon le veinage est vertical.',
      'Sols et décors en basalte : bulles: 0.2 ; 1 pour une meule.',
      'Une seule météo par jeu : V.regler({ pluie }) prend celle de KwFX_METEO. Pas de son dans le module.',
      'WebGLRenderer seulement. Avec KwFX Chaîne : pas d\'anti-crénelage temporel ni de reflets d\'écran ; le reflet du ciel bleu teinte tout en bleu si scene.environmentIntensity dépasse 0,2.'
    ],
    sources: [
      'Objets : notices du musée de Villèle, Saint-Gilles-les-Hauts (marmite 1989.96, trépied 1989.118, karo 1990.1, chauffe-bain 1989.116, bandège 1989.113, moulin à maïs 1989.126, pilon et calou 1989.103, jarre de Biot 1989.107).',
      'Sel et acier : mesures faites à Maurice (Seechurn, Wharton, Surnam, université de Southampton) ; aucune mesure publiée trouvée pour La Réunion, le CIRBAT y a lancé une cartographie en février 2022.',
      'Classes d\'air et perte au fil des années : normes ISO 9223 et ISO 9224.',
      'Pluie : stations de Météo-France (Le Port 636, Cilaos 1 905, Plaine des Palmistes 4 634, Gros Piton Sainte-Rose 3 773 mm par an).',
      'Moustiques : ARS La Réunion (vider ce qui retient l\'eau au moins une fois par semaine).'
    ],
    limites: ['Humidité, nombre d\'averses, évaporation, effet de l\'huile et de l\'abri : repères.', 'La loi du sel vient de Maurice : à La Réunion la côte est plus raide et la houle plus forte, l\'écart n\'est pas connu.', 'Les couleurs sont réglées à l\'œil d\'après les photos des notices, pas mesurées.', 'Un métal percé disparaît par endroits : il ne plie pas, ne casse pas et ne tombe pas.', 'La mousse, le lichen et la poussière sont des repères visuels.']
  };
  var API = { version: VERSION, lieux: LIEUX, lieu: lieu, temperature: temperature, sel: sel, vitesse: vitesse, classe: classe, perte: perte, duree: duree, bornes: BORNES, matieres: MATIERES, matiereDe: matiereDe, arbre: arbre, forme: forme, volumes: volumes, poids: poids, eaux: eaux, recipient: recipient, hauteurDe: hauteurDe, remplir: remplir, champs: champs, ranger: ranger, chemins: chemins, film: film, creer: creer, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  if (racine && racine.KwFX_SAVOIRS) racine.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  return API;
});
