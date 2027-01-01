/*!
 * KwFX Voirie v1.8 : les vraies routes de La Réunion, d'après des mesures (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Une zone est un fichier fabriqué hors ligne (outils/kwfx-voirie/) à partir du LiDAR HD, de la BD ORTHO et de la BD TOPO de l'IGN et de photos
 * Panoramax en Licence Ouverte 2.0 : seulement des sources qui permettent de vendre un jeu (v1.4 : plus rien ne vient d'OpenStreetMap).
 * Chaque objet porte sa fiche : source, date, méthode, précision, confiance (A mesuré, B observé, C déduit d'une norme).
 *
 *   var Z = KwFX_VOIRIE.lire(zoneJson)      // calcul pur, testé sous Node
 *     Z.point(s, o) -> [x, y, z]            // s : mètres le long de l'axe ; o : mètres à gauche de l'axe ; x = est, y = altitude, z = sud
 *     Z.sonde(x, z) -> { s, o, surface, y } // l'inverse ; surface : 'chaussee' | 'mer' | 'ville' | null
 *     Z.lieu(x, z) -> la rue ou le parking sous ce point, avec son marquage ; Z.sols -> le maillage mesuré des rues et des parkings (v1.1)
 *     Z.trottoir(x, z) -> le trottoir, la voie partagée, la piste ou le bord planté sous ce point (v1.2) ; Z.D.mur -> le mur du front de mer
 *     Z.coupe(s) -> profil en travers ; Z.pente(s), Z.devers(s), Z.largeur(s) ; Z.marquage(s, o) ; Z.creux (flaques)
 *   var V = KwFX_VOIRIE.creer({ THREE, scene, renderer, zone: Z, nuage, mobilier: gltf.scene, facades: gltf.scene, palmiers: gltf.scene, arbres: gltf.scene, clotures: gltf.scene, images: { ortho, rameaux, enrobe, enrobeN, ... }, qualite: 0..2 })
 *     KwFX_VOIRIE.lireVolumes(zone) -> pans de toit et murs mesurés des bâtiments (v1.3) ; zone.facades, zone.palmiers
 *     zone.arbres -> un arbre par houppier mesuré (v1.4) : tronc et branches en carrés de 50 m, vacoas en instances, un rameau par point de feuillage
 *     zone.degradations, zone.clotures, plaques (v1.5) : fissures et rapiéçages posés sur le vrai sol, grilles et portails, tampons ; Z.hauteur(x, z) -> le sol dessiné
 *     V.calque(nom, oui) ; V.niveauC(oui) ; V.regler({ mouille, eau, nuit }) ; V.maj(camera) ; V.fiche(raycaster) ; V.liberer()
 *
 *     ouvrages d'art (v1.8) : KwFX_VOIRIE.lireViaduc(zone) -> point(s, t, h), sonde, sol, cables, fiche ; creerViaduc({ THREE, scene, zone, modele, images: { ortho, loin }, nuage, qualite })
 *     zone sans axe (v1.6) : pas de zone.axe -> tout le sol est dans zone.sols (rond-point) ; zone.murs, zone.lointain, marquage « aplat », sols 21 (galets), 22 et 23 (béton)
 * Règles : ne jamais inventer un objet ; le niveau C est signalé et se masque ; une donnée absente va dans zone.a_relever ; ne jamais afficher une
 * précision meilleure que celle de la source. WebGLRenderer seulement. ?voirie=0 coupe le rendu. Aucun moteur KwFX modifié.
 * Honnêteté : mesuré dans Chromium (rendu logiciel) seulement, fluidité sur iPhone et iPad non mesurée.
 */
(function (global) {
  'use strict';
  if (global.KwFX_VOIRIE) return;
  var VERSION = '1.15', DEMI = 10, TUILE = 125;
  function octets(b) { if (typeof Buffer !== 'undefined' && Buffer.from) { var q = Buffer.from(b, 'base64'); return q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength); } var t = atob(b), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ligne(P, s) { if (s <= P[0][0]) return P[0][1]; for (var i = 1; i < P.length; i++) if (s <= P[i][0]) return mix(P[i - 1][1], P[i][1], (s - P[i - 1][0]) / ((P[i][0] - P[i - 1][0]) || 1)); return P[P.length - 1][1]; }
  /* nuage rangé par différences (outils/kwfx-voirie/zone.py) : rend les centimètres x, y, z de chaque point */
  /* normales d'un modèle livré sans elles : la moyenne des faces voisines, les sommets confondus réunis */
  function normales(g) {
    var p = g.attributes.position, I = g.index.array, n = p.count, M = new Map(), J = new Uint32Array(n), S = [], i, a, X = [];
    for (i = 0; i < n; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = Math.round(x * 32767) + ',' + Math.round(y * 32767) + ',' + Math.round(z * 32767); X.push(x, y, z); if (!M.has(c)) { M.set(c, S.length / 3); S.push(0, 0, 0); } J[i] = M.get(c); }
    for (i = 0; i < I.length; i += 3) { var A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, ux = X[B] - X[A], uy = X[B + 1] - X[A + 1], uz = X[B + 2] - X[A + 2], vx = X[C] - X[A], vy = X[C + 1] - X[A + 1], vz = X[C + 2] - X[A + 2], f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; [A, B, C].forEach(function (k) { k = J[k / 3] * 3; for (a = 0; a < 3; a++) S[k + a] += f[a]; }); }
    var N = new Float32Array(n * 3); for (i = 0; i < n; i++) { var k = J[i] * 3, l = Math.hypot(S[k], S[k + 1], S[k + 2]) || 1; for (a = 0; a < 3; a++) N[i * 3 + a] = S[k + a] / l; } return N;
  }
  function points(A) { var b = new Uint8Array(octets(A.p)), n = A.n, P = new Int16Array(n * 3); for (var a = 0; a < 3; a++) { var v = 0, d = a * 2 * n; for (var i = 0; i < n; i++) { v = (v + (b[d + i] | b[d + n + i] << 8)) << 16 >> 16; P[i * 3 + a] = v; } } return P; }
  var TRAITS = { T1: [3, 10], T2: [3, 3.5], T3: [3, 1.33], "T'2": [0.5, 0.5], cont: null };

  /* zone sans axe (v1.6) : un rond-point n'a pas de boulevard ; tout son sol est dans zone.sols, et zone.base est l'altitude retirée aux hauteurs */
  function sansAxe(D) { D.axe = []; D.normale = []; D.n = 0; D.s0 = 0; D.pas = .5; D.marquages = D.marquages || []; D.sens = D.sens || []; D.chaussee = { nb: 2, z: '' }; D.abords = { nb: 2, ecart: [.15, 1], nord: '', sud: '' }; D.bords = { nord: { o: [], h: [], mur: [], mesure: '' }, sud: { o: [], h: [], mur: [], mesure: '' } }; return D; }
  function lire(D) {
    if (!D.axe) sansAxe(D);
    var n = D.n, nb = D.chaussee.nb, nc = D.abords.nb, zr = new Int16Array(octets(D.chaussee.z)), zn = new Int16Array(octets(D.abords.nord)), zs = new Int16Array(octets(D.abords.sud)), ec = D.abords.ecart, fin = D.s0 + Math.max(0, n - 1) * D.pas;
    function iden(s) { var q = Math.min(Math.max((s - D.s0) / D.pas, 0), n - 1.0001), i = Math.floor(q); return [i, q - i]; }
    function bord(c, s) { var q = iden(s), B = D.bords[c].o; return mix(B[q[0]], B[q[0] + 1], q[1]); }
    function sol(s, o) { var q = iden(s), A = D.axe, N = D.normale, i = q[0], f = q[1]; return [mix(A[i][0], A[i + 1][0], f) + o * mix(N[i][0], N[i + 1][0], f), mix(A[i][1], A[i + 1][1], f) + o * mix(N[i][1], N[i + 1][1], f)]; }
    function table(T, k, s, u) { var q = iden(s), j = Math.min(Math.floor(u), k - 2), g = u - j, i = q[0]; return mix(mix(T[i * k + j], T[i * k + j + 1], g), mix(T[(i + 1) * k + j], T[(i + 1) * k + j + 1], g), q[1]) / 1000; }
    function altitude(s, o) {
      var a = bord('sud', s), b = bord('nord', s);
      if (o >= a && o <= b) return table(zr, nb, s, (o - a) / (b - a) * (nb - 1));
      var d = o > b ? o - b : a - o, T = o > b ? zn : zs; if (d > ec[nc - 1]) return null; if (d <= ec[0]) return table(T, nc, s, 0);
      for (var j = 1; j < nc; j++) if (d <= ec[j]) return table(T, nc, s, j - 1 + (d - ec[j - 1]) / (ec[j] - ec[j - 1])); return null;
    }
    function point(s, o) { var p = sol(s, o), y = altitude(s, o); return [p[0], y == null ? altitude(s, o > 0 ? bord('nord', s) + ec[nc - 1] : bord('sud', s) - ec[nc - 1]) : y, p[1]]; }
    function sonde(x, z) {
      if (!n) return null;
      var best = 1e9, k = 0, A = D.axe, i, dx, dz, d; for (i = 0; i < n; i += 4) { dx = x - A[i][0]; dz = z - A[i][1]; d = dx * dx + dz * dz; if (d < best) { best = d; k = i; } }
      for (i = Math.max(0, k - 5); i < Math.min(n, k + 6); i++) { dx = x - A[i][0]; dz = z - A[i][1]; d = dx * dx + dz * dz; if (d < best) { best = d; k = i; } }
      dx = x - A[k][0]; dz = z - A[k][1]; var N = D.normale[k], s = D.s0 + k * D.pas + dx * -N[1] + dz * N[0], o = dx * N[0] + dz * N[1]; s = Math.min(fin, Math.max(D.s0, s));
      if (best > 900) return null; var a = bord('sud', s), b = bord('nord', s);
      return { s: s, o: o, surface: o < a ? (a - o < ec[nc - 1] ? 'ville' : null) : o > b ? (o - b < ec[nc - 1] ? 'mer' : null) : 'chaussee', y: altitude(s, o) };
    }
    function coupe(s) {
      var P = [], j, a = bord('sud', s), b = bord('nord', s);
      for (j = nc - 1; j >= 0; j--) P.push({ o: a - ec[j], y: altitude(s, a - ec[j]), sol: 'ville' });
      for (j = 0; j < nb; j++) { var o = a + (b - a) * j / (nb - 1); P.push({ o: o, y: altitude(s, o), sol: 'chaussee' }); }
      for (j = 0; j < nc; j++) P.push({ o: b + ec[j], y: altitude(s, b + ec[j]), sol: 'mer' });
      var q = iden(s)[0]; return { s: s, points: P, largeur: b - a, nord: { h: D.bords.nord.h[q], mesure: D.bords.nord.mesure[q] === '1' }, sud: { h: D.bords.sud.h[q], mesure: D.bords.sud.mesure[q] === '1' } };
    }
    function milieu(s) { return (bord('nord', s) + bord('sud', s)) / 2; }
    function pente(s) { var a = Math.max(D.s0, s - 10), b = Math.min(fin, s + 10); return (altitude(b, milieu(b)) - altitude(a, milieu(a))) / (b - a); }
    function devers(s) { var a = bord('sud', s) + 0.4, b = bord('nord', s) - 0.4, m = milieu(s), y = altitude(s, m); return { mer: (altitude(s, b) - y) / (b - m), ville: (altitude(s, a) - y) / (m - a) }; }
    /* les vrais creux de la chaussée : on remplit d'eau la surface mesurée (parcours par priorité), l'eau sort par les bouts et par les bordures abaissées */
    function creux() {
      var H = new Float32Array(n * nb), W = new Float32Array(n * nb), vu = new Uint8Array(n * nb), T = [], i, j, k;
      for (k = 0; k < H.length; k++) H[k] = zr[k] / 1000;
      function pousser(k, h) { var a = T.length; T.push([h, k]); while (a) { var p = (a - 1) >> 1; if (T[p][0] <= T[a][0]) break; var t = T[p]; T[p] = T[a]; T[a] = t; a = p; } }
      function tirer() { var r = T[0], q = T.pop(); if (T.length) { T[0] = q; var a = 0; for (;;) { var l = 2 * a + 1, m = a; if (l < T.length && T[l][0] < T[m][0]) m = l; if (l + 1 < T.length && T[l + 1][0] < T[m][0]) m = l + 1; if (m === a) break; var t = T[m]; T[m] = T[a]; T[a] = t; a = m; } } return r; }
      for (i = 0; i < n; i++) for (j = 0; j < nb; j++) { var sortie = i === 0 || i === n - 1 || (j === 0 && !(D.bords.sud.h[i] > 0.05)) || (j === nb - 1 && !(D.bords.nord.h[i] > 0.05)); if (sortie) { k = i * nb + j; vu[k] = 1; pousser(k, H[k]); } }
      while (T.length) { var q = tirer(); k = q[1]; W[k] = Math.max(0, q[0] - H[k]); i = (k / nb) | 0; j = k % nb; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = i + d[0], b = j + d[1], c = a * nb + b; if (a < 0 || b < 0 || a >= n || b >= nb || vu[c]) return; vu[c] = 1; pousser(c, Math.max(H[c], q[0])); }); }
      return W;
    }
    function dansLigne(m, s, o) { if (s < m.p[0][0] || s > m.p[m.p.length - 1][0] || Math.abs(o - ligne(m.p, s)) > Math.max(0.2, m.l)) return false; var t = TRAITS[m.type]; return !t || ((s - m.p[0][0]) % (t[0] + t[1])) <= t[0]; }
    function dansPassage(m, s, o) { if (s < m.s[0] || s > m.s[1]) return false; var c = limitesPave(s); return m.cote === 'mer' ? o > c[1] && o < bord('nord', s) : m.cote === 'ville' ? o < c[0] && o > bord('sud', s) : o > bord('sud', s) && o < bord('nord', s); }
    function limitesPave(s) { for (var i = 0; i < D.marquages.length; i++) { var m = D.marquages[i]; if (m.genre === 'pave' && s > m.b[0][0] - 14 && s < m.n[m.n.length - 1][0] + 14) return [ligne(m.b, s), ligne(m.n, s)]; } return [0, 0]; }
    function dansPave(m, s, o) { var a = ligne(m.b, s), b = ligne(m.n, s), g = (b - o) / ((b - a) || 1), d = mix(m.n[0][0], m.b[0][0], g), f = mix(m.n[m.n.length - 1][0], m.b[m.b.length - 1][0], g); return o > a && o < b && s >= d && s <= f; }
    var ORDRE = ['ligne', 'transversale', 'fleche', 'pieton', 'zigzag', 'pave', 'plateau'];
    function marquage(s, o) {
      var r = null, rang = 99; D.marquages.forEach(function (m) {
        var g = m.genre, d = g === 'ligne' || g === 'transversale' ? dansLigne(m, s, o) : g === 'fleche' ? s > m.s[0] && s < m.s[1] && Math.abs(o - m.o) < 0.9 : g === 'pieton' ? dansPassage(m, s, o) : g === 'zigzag' ? s > m.s[0] && s < m.s[1] && o > Math.min(m.o[0], m.o[1]) && o < Math.max(m.o[0], m.o[1]) : g === 'pave' ? dansPave(m, s, o) : g === 'plateau' ? s > m.s[0] && s < m.s[1] && o > bord('sud', s) && o < bord('nord', s) : false;
        if (d && ORDRE.indexOf(g) < rang) { r = m; rang = ORDRE.indexOf(g); } }); return r;
    }
    /* rues qui débouchent et parkings : maillage fabriqué hors ligne (outils/kwfx-voirie/rues.py), sommets en centimètres, altitudes en millimètres */
    var SO = null;
    function sols() {
      if (SO || !D.sols) return SO; function i16(t) { return new Int16Array(octets(t)); } function surf(A) { var x = i16(A.x), z = i16(A.z), y = i16(A.y), t = new Uint16Array(octets(A.t)), P = new Float32Array(A.n * 3), I = new Uint16Array(A.nt * 3), i; for (i = 0; i < A.n; i++) { P[i * 3] = x[i] / 100; P[i * 3 + 1] = y[i] / 1000; P[i * 3 + 2] = z[i] / 100; } for (i = 0; i < A.nt; i++) { I[i * 3] = t[i]; I[i * 3 + 1] = t[A.nt + i]; I[i * 3 + 2] = t[2 * A.nt + i]; } return { n: A.n, nt: A.nt, P: P, I: I }; }
      var b = surf(D.sols.bas), h = surf(D.sols.haut), v = i16(D.sols.bordure.v), m = D.sols.bordure.n, B = []; ['bord', 'roue', 'creux', 'sol'].forEach(function (k) { b[k] = new Uint8Array(octets(D.sols.bas[k])); }); h.lieu = D.sols.haut.lieu ? new Uint8Array(octets(D.sols.haut.lieu)) : new Uint8Array(h.nt).fill(255);
      for (var i = 0; i < m; i++) B.push([v[i] / 100, v[m + i] / 100, v[2 * m + i] / 1000, v[3 * m + i] / 1000, v[4 * m + i] / 100, v[5 * m + i] / 100, v[6 * m + i] / 1000, v[7 * m + i] / 1000]);
      return SO = { bas: b, haut: h, bordure: B };
    }
    function dansPoly(P, x, z) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
    /* dans le repère d'un segment a-b : u mètres le long, v mètres à gauche ; L sa longueur */
    function repere(a, b, x, z) { var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; return { u: (x - a[0]) * dx + (z - a[1]) * dz, v: (x - a[0]) * dz - (z - a[1]) * dx, L: L }; }
    function marqueRue(m, x, z) {
      var g = m.genre, q, i; if (g === 'aplat') return dansPoly(m.p, x, z); if (g === 'fleche') return Math.hypot(x - m.c[0], z - m.c[1]) < 1.4;
      if (g === 'trait') { for (i = 1; i < m.p.length; i++) { q = repere(m.p[i - 1], m.p[i], x, z); if (q.u >= 0 && q.u <= q.L && Math.abs(q.v) < Math.max(.18, m.l / 2)) return true; } return false; }
      if (g === 'places') return dansPoly([m.a, m.b, [m.b[0] + m.prof[0], m.b[1] + m.prof[1]], [m.a[0] + m.prof[0], m.a[1] + m.prof[1]]], x, z);
      q = repere(m.a, m.b, x, z); if (q.u < 0 || q.u > q.L) return false; return g === 'pieton' || g === 'damier' ? Math.abs(q.v) < m.l / 2 : q.v > 0 && q.v < m.h;
    }
    var ORDRE_R = ['fleche', 'trait', 'dents', 'pieton', 'damier', 'zigzag', 'hachures', 'places', 'aplat'];
    function lieu(x, z) {
      var r = null, m = null; (D.rues || []).forEach(function (q) { if (!r && dansPoly(q.p, x, z)) r = q; }); if (!r || (!D.axe.length && haut(x, z))) return null;
      (D.marquages_rues || []).forEach(function (q) { if (marqueRue(q, x, z) && (!m || ORDRE_R.indexOf(q.genre) < ORDRE_R.indexOf(m.genre))) m = q; }); return { rue: r, marquage: m };
    }
    /* trottoirs et bords plantés : le premier de la liste l'emporte (une dalle posée dans l'herbe est de la dalle) */
    function haut(x, z) { var L = D.trottoirs || []; for (var i = 0; i < L.length; i++) for (var j = 0; j < L[i].p.length; j++) if (dansPoly(L[i].p[j], x, z)) return L[i]; return null; }
    function trottoir(x, z) { var L = D.trottoirs || []; if (lieu(x, z)) return null; for (var i = 0; i < L.length; i++) for (var j = 0; j < L[i].p.length; j++) if (dansPoly(L[i].p[j], x, z)) return L[i]; return null; }
    /* hauteur du sol dessiné en un point : chaussée du boulevard, puis rues et trottoirs (triangles rangés par cases de 4 m), sinon abords */
    var CH = null;
    function hauteur(x, z) {
      var q = sonde(x, z); if (q && q.surface === 'chaussee') return q.y; var S = sols(), b = null; if (S) {
        if (!CH) { CH = {}; [S.bas, S.haut].forEach(function (M, m) { for (var t = 0; t < M.nt; t++) { var a = M.I[t * 3] * 3, c = M.I[t * 3 + 1] * 3, d = M.I[t * 3 + 2] * 3, P = M.P; for (var i = Math.floor(Math.min(P[a], P[c], P[d]) / 4), i1 = Math.floor(Math.max(P[a], P[c], P[d]) / 4); i <= i1; i++) for (var j = Math.floor(Math.min(P[a + 2], P[c + 2], P[d + 2]) / 4), j1 = Math.floor(Math.max(P[a + 2], P[c + 2], P[d + 2]) / 4); j <= j1; j++) (CH[i + ',' + j] = CH[i + ',' + j] || []).push(m, t); } }); }
        var L = CH[Math.floor(x / 4) + ',' + Math.floor(z / 4)] || []; for (var k = 0; k < L.length; k += 2) { var M = L[k] ? S.haut : S.bas, P = M.P, t = L[k + 1] * 3, a = M.I[t] * 3, c = M.I[t + 1] * 3, d = M.I[t + 2] * 3, e = (P[c + 2] - P[d + 2]) * (P[a] - P[d]) + (P[d] - P[c]) * (P[a + 2] - P[d + 2]); if (Math.abs(e) < 1e-9) continue;
          var u = ((P[c + 2] - P[d + 2]) * (x - P[d]) + (P[d] - P[c]) * (z - P[d + 2])) / e, v = ((P[d + 2] - P[a + 2]) * (x - P[d]) + (P[a] - P[d]) * (z - P[d + 2])) / e; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; var y = u * P[a + 1] + v * P[c + 1] + (1 - u - v) * P[d + 1]; if (b == null || y > b) b = y; } }
      return b != null ? b : q ? q.y : null;
    }
    var W = null;
    return { D: D, hauteur: hauteur, lieu: lieu, trottoir: trottoir, get sols() { return sols(); }, n: n, nb: nb, nc: nc, debut: D.s0, fin: fin, bord: bord, sol: sol, altitude: altitude, point: point, sonde: sonde, coupe: coupe, pente: pente, devers: devers, largeur: function (s) { return bord('nord', s) - bord('sud', s); }, marquage: marquage, limitesPave: limitesPave, zr: zr, zn: zn, zs: zs, get creux() { return W || (W = creux()); } };
  }

  /* volumes des bâtiments (outils/kwfx-voirie/batiments.py) : pans de toit, contours en centimètres, bas de chaque mur ; calcul pur */
  function lireVolumes(D) {
    var tous = volumesBruts(D), Z = null;
    /* un volume bas, sans bâtiment connu, posé tout entier sur la chaussée : un véhicule pris par le laser au passage, on ne le dessine pas (24 déc. 2026) */
    return tous.filter(function (o) { var P = o.r[0], n = P.length, x = 0, z = 0, k; if (o.i >= 0 && !D.libre) return true; for (k = 0; k < n; k++) { x += P[k][0] / n; z += P[k][1] / n; } if (D.libre && D.libre(x, z)) return false; /* D.libre(x, z) : un lieu modelé à part, ses volumes ne se dessinent pas (1er janv. 2027) */ if (o.i >= 0) return true; Z = Z || lire(D);
      var y = Z.hauteur(x, z); if (y == null || hauteurVolume(o, x, z) - y > 6) return true;
      return ![[x, z]].concat(P).every(function (p) { var mx = x + (p[0] - x) * .8, mz = z + (p[1] - z) * .8, q = Z.sonde(mx, mz); return (q && q.surface === 'chaussee') || !!Z.lieu(mx, mz); }); });
  }
  function volumesBruts(D) {
    var V = D.volumes, J = new Int16Array(octets(V.poly)), k = 0, L = [], n, r, i; for (n = 0; n < V.n; n++) { var o = { i: J[k++], dalle: J[k++], c: [J[k++], J[k++], J[k++]], pl: [V.plans[n * 3] / 1e5, V.plans[n * 3 + 1] / 1e5, V.plans[n * 3 + 2] / 1e3], r: [] }, nr = J[k++]; for (r = 0; r < nr; r++) { var np = J[k++], R = []; for (i = 0; i < np; i++) R.push([J[k++] / 100, J[k++] / 100, J[k] === -32768 ? null : J[k] / 100]), k++; o.r.push(R); } o.m = V.teintes && o.i >= 0 ? V.teintes[o.i] : null; L.push(o); } return L;
  }
  function hauteurVolume(o, x, z) { return o.pl[0] * x + o.pl[1] * z + o.pl[2]; }
  function volumesTriangles(T, L) {
    var P = [], N = [], U = [], C = [], I = [], F = [], q = function (v) { return Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255); }, lin = function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    function som(x, y, z, n, u, v, c, a) { P.push(x, y, z); N.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127)); U.push(Math.max(-32000, Math.min(32000, Math.round(u * 100))), Math.round(v * 100)); C.push(c[0], c[1], c[2], a); return P.length / 3 - 1; }
    L.forEach(function (o, id) {
      var ct = o.c.map(function (v) { return q(lin(v)); }), l = Math.hypot(o.pl[0], 1, o.pl[1]), nt = [-o.pl[0] / l, 1 / l, -o.pl[1] / l], vs = o.r.map(function (R) { return R.map(function (p) { return new T.Vector2(p[0], p[1]); }); }), tr = T.ShapeUtils.triangulateShape(vs[0], vs.slice(1)), b = P.length / 3, mur = o.m && !o.dalle ? o.m.map(function (v) { return q(lin(v)); }) : o.dalle ? [q(.62), q(.60), q(.55)] : [q(.50), q(.47), q(.41)];
      o.r.forEach(function (R) { R.forEach(function (p) { som(p[0], hauteurVolume(o, p[0], p[1]), p[1], nt, p[0], p[1], ct, 224); }); });
      tr.forEach(function (t) { var a = b + t[0], c = b + t[1], d = b + t[2], s = (P[c * 3] - P[a * 3]) * (P[d * 3 + 2] - P[a * 3 + 2]) - (P[d * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]); if (s < 0) I.push(a, c, d); else I.push(a, d, c); F.push(id); });
      if (o.dalle) { var b2 = P.length / 3, nb = [-nt[0], -nt[1], -nt[2]]; o.r.forEach(function (R) { R.forEach(function (p) { som(p[0], hauteurVolume(o, p[0], p[1]) - .1, p[1], nb, p[0], p[1], mur, 5); }); }); for (var ii = I.length - tr.length * 3, ff = I.length; ii < ff; ii += 3) { I.push(I[ii] - b + b2, I[ii + 2] - b + b2, I[ii + 1] - b + b2); F.push(id); } } /* dessous du débord */
      o.r.forEach(function (R) { var u = 0; R.forEach(function (p, i) { var e = R[(i + 1) % R.length], dx = e[0] - p[0], dz = e[1] - p[1], w = Math.hypot(dx, dz); if (p[2] != null && w > .02) { var n = [dz / w, 0, -dx / w], y0 = hauteurVolume(o, p[0], p[1]), y1 = hauteurVolume(o, e[0], e[1]), bb = p[2], g = Math.min(bb, y0 - .02, y1 - .02), k = som(p[0], y0, p[1], n, u, y0 - bb, mur, 5); som(e[0], y1, e[1], n, u + w, y1 - bb, mur, 5); som(e[0], g, e[1], n, u + w, g - bb, mur, 5); som(p[0], g, p[1], n, u, g - bb, mur, 5); I.push(k, k + 1, k + 2, k, k + 2, k + 3); F.push(id, id); } u += w; }); });
    });
    return { P: new Float32Array(P), N: new Int8Array(N), U: new Int16Array(U), C: new Uint8Array(C), I: new Uint32Array(I), F: F };
  }

  /* repère de la flèche : +x devant, +y à gauche */
  function fleche(poly, type, W) {
    poly([[-2, -.08], [type === 'gauche' ? .5 : .7, -.08], [type === 'gauche' ? .5 : .7, .08], [-2, .08]], W);
        if (type === 'gauche') { poly([[.5, -.08], [.66, -.08], [.66, .3], [.5, .3]], W); poly([[.1, .3], [1.06, .3], [.58, .95]], W); }
        else if (type === 'rabattement') { poly([[.7, -.08], [1.4, -.52], [1.4, -.36], [.7, .08]], W); poly([[1.1, -.12], [1.35, -.86], [2, -.78]], W); }
        else { poly([[.7, -.35], [2, 0], [.7, .35]], W); if (type === 'droit+droite') { poly([[-.6, -.08], [-.44, -.08], [-.44, -.34], [-.6, -.34]], W); poly([[-1., -.34], [-.04, -.34], [-.52, -.95]], W); } }
  }
  /* ---- le plan des marquages, dessiné en mètres dans une image par tuile de 125 m : rouge = blanc de peinture, vert = jaune, bleu = matière (0 enrobé, 128 pavage, 255 dalle) ---- */
  function dessinerTuile(Z, k, L, H, sansC) {
    var c = global.document.createElement('canvas'); c.width = L; c.height = H; var x = c.getContext('2d'), s0 = Z.debut + k * TUILE, fx = L / TUILE, fy = H / (2 * DEMI), D = Z.D;
    x.fillStyle = '#000'; x.fillRect(0, 0, L, H); x.setTransform(fx, 0, 0, -fy, -s0 * fx, H / 2);
    function poly(P, col) { x.fillStyle = col; x.beginPath(); P.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); }
    function bande(m, a, b, col) { var P = [], Q = [], s, N = Math.max(2, Math.ceil((b - a) / 1.5)); for (var i = 0; i <= N; i++) { s = mix(a, b, i / N); var o = ligne(m.p, s); P.push([s, o - m.l / 2]); Q.unshift([s, o + m.l / 2]); } poly(P.concat(Q), col); }
    D.marquages.forEach(function (m) { if (m.genre === 'plateau') poly([[m.s[0], -DEMI], [m.s[1], -DEMI], [m.s[1], DEMI], [m.s[0], DEMI]], '#0000ff'); });
    D.marquages.forEach(function (m) { if (m.genre === 'pave') poly(m.b.concat(m.n.slice().reverse()), '#000080'); });
    D.marquages.forEach(function (m) { if (m.genre === 'plateau') { var q = Z.limitesPave((m.s[0] + m.s[1]) / 2); poly([[m.s[0], q[0] - .05], [m.s[1], q[0] - .05], [m.s[1], q[1] + .05], [m.s[0], q[1] + .05]], '#0000ff'); } });
    x.globalCompositeOperation = 'lighter';
    D.marquages.forEach(function (m) {
      var W = '#ff0000', s, o;
      if (m.genre === 'ligne' || m.genre === 'transversale') { var a = m.p[0][0], b = m.p[m.p.length - 1][0], t = TRAITS[m.type]; if (!t) bande(m, a, b, W); else for (s = a; s < b; s += t[0] + t[1]) bande(m, s, Math.min(b, s + t[0]), W); }
      else if (m.genre === 'pieton') { var q = Z.limitesPave((m.s[0] + m.s[1]) / 2), e0 = Z.bord('sud', m.s[0]) + .3, e1 = Z.bord('nord', m.s[0]) - .3; if (m.cote === 'mer') e0 = q[1] + .25; if (m.cote === 'ville') e1 = q[0] - .25; var nb = Math.max(1, Math.floor((e1 - e0 + .6) / 1.1)), pas = nb > 1 ? (e1 - e0 - .5) / (nb - 1) : 0; for (var i = 0; i < nb; i++) { o = e0 + i * pas; poly([[m.s[0], o], [m.s[1], o], [m.s[1], o + .5], [m.s[0], o + .5]], W); } }
      else if (m.genre === 'fleche') { x.save(); x.translate((m.s[0] + m.s[1]) / 2, m.o); if (m.sens < 0) x.rotate(Math.PI); /* repère de la flèche : +x devant, +y à gauche */
fleche(poly, m.type, W); x.restore(); }
      else if (m.genre === 'zigzag') { var J = '#00ff00', a2 = m.s[0], b2 = m.s[1], y0 = m.o[0], y1 = m.o[1], P = []; x.strokeStyle = J; x.lineWidth = .16; x.lineJoin = 'miter'; x.beginPath(); for (i = 0; i <= 2 * m.n; i++) { P = [mix(a2, b2, i / (2 * m.n)), i % 2 ? mix(y0, y1, .12) + (y1 - y0) * .72 : y0]; if (i) x.lineTo(P[0], P[1]); else x.moveTo(P[0], P[1]); } x.stroke(); poly([[a2, y1 - Math.sign(y1 - y0) * .55], [b2, y1 - Math.sign(y1 - y0) * .55], [b2, y1], [a2, y1]], J); }
    });
    x.globalCompositeOperation = 'source-over'; return c;
  }

  /* le plan des marquages des rues et des parkings : une image par carré de sol, x vers l'est, z vers le sud ; rend deux octets par point (blanc, jaune) */
  function dessinerRues(Z, x0, z0, cote, N) {
    var c = global.document.createElement('canvas'); c.width = c.height = N; var x = c.getContext('2d', { willReadFrequently: true }), f = N / cote, W = '#ff0000', J = '#00ff00', i, k; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineJoin = 'miter';
    function base() { x.setTransform(f, 0, 0, f, -x0 * f, -z0 * f); } function poly(P, col) { x.fillStyle = col; x.beginPath(); P.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); }
    function cadre(a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; base(); x.transform(dx, dz, dz, -dx, a[0], a[1]); return L; } function rect(u, v, l, h, col) { poly([[u, v], [u + l, v], [u + l, v + h], [u, v + h]], col); }
    x.globalCompositeOperation = 'lighter';
    (Z.D.marquages_rues || []).forEach(function (m) {
      var P = m.p || (m.c ? [m.c] : [m.a, m.b]), g = m.genre; if (P.every(function (p) { return p[0] < x0 - 9 || p[0] > x0 + cote + 9 || p[1] < z0 - 9 || p[1] > z0 + cote + 9; }) && g !== 'places' && g !== 'trait' && g !== 'aplat') return; base(); var L;
      if (g === 'trait') { x.strokeStyle = W; x.lineWidth = m.l; x.setLineDash(m.t || []); x.beginPath(); P.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); x.setLineDash([]); }
      else if (g === 'aplat') poly(P, J);
      else if (g === 'places') { x.strokeStyle = W; x.lineWidth = .1; for (i = 0; i <= m.n; i++) { var a = [mix(m.a[0], m.b[0], i / m.n), mix(m.a[1], m.b[1], i / m.n)]; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + m.prof[0], a[1] + m.prof[1]); x.stroke(); } }
      else if (g === 'fleche') { x.transform(m.d[0], m.d[1], m.d[1], -m.d[0], m.c[0], m.c[1]); fleche(poly, m.type, W); }
      else { L = cadre(m.a, m.b);
        if (g === 'pieton') { k = Math.max(1, Math.round((L + .6) / 1.1)); for (i = 0; i < k; i++) rect(k > 1 ? i * (L - .5) / (k - 1) : 0, -m.l / 2, .5, m.l, W); }
        else if (g === 'dents') { k = Math.round(L / .9); for (i = 0; i < k; i++) poly([[i * L / k + .06, 0], [(i + 1) * L / k - .06, 0], [(i + .5) * L / k, m.h]], W); }
        else if (g === 'zigzag') { x.strokeStyle = J; x.lineWidth = .14; x.beginPath(); for (i = 0; i <= 2 * m.n; i++) { if (i) x.lineTo(L * i / (2 * m.n), i % 2 ? m.h : .3); else x.moveTo(0, .3); } x.stroke(); }
        else if (g === 'damier') { for (i = 0; i < Math.round(L / .5); i++) for (k = 0; k < Math.round(m.l / .5); k++) if ((i + k) % 2) rect(i * .5, -m.l / 2 + k * .5, .5, .5, W); }
        else if (g === 'hachures') { x.strokeStyle = J; x.lineWidth = .22; for (i = 0; i < m.n; i++) { x.beginPath(); x.moveTo(L * i / m.n, 0); x.lineTo(L * (i + .8) / m.n, m.h); x.stroke(); } } }
    });
    var d = x.getImageData(0, 0, N, N).data, R = new Uint8Array(N * N * 2); for (i = 0; i < N * N; i++) { R[i * 2] = d[i * 4]; R[i * 2 + 1] = d[i * 4 + 1]; } c.width = c.height = 1; return R;
  }

  function creer(q) {
    var T = q.THREE, Z = q.zone, D = Z.D, I = q.images, ql = q.qualite == null ? 1 : q.qualite, param = global.location ? new URLSearchParams(global.location.search) : null; if (param && param.get('voirie') === '0') return null;
    var G = new T.Group(), calques = {}, jeter = [], n = Z.n, nb = Z.nb, nc = Z.nc; G.name = 'kwfx-voirie'; q.scene.add(G);
    function groupe(nom) { var g = new T.Group(); g.name = nom; G.add(g); calques[nom] = g; return g; }
    var U = { uMouille: { value: 0 }, uEau: { value: 0 }, uMarques: { value: 1 }, uC: { value: 1 }, uEcart: { value: 0 }, uConf: { value: 0 }, uT: { value: 0 }, uPluie: { value: 0 }, uOrthoMel: { value: 0 }, uLoin: { value: 0 }, uOeil: { value: new T.Vector3() } };
    function rep(t, coul) { t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = coul ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = ql > 1 ? 8 : 4; t.needsUpdate = true; return t; }
    ['enrobe', 'pavage', 'dalle'].forEach(function (k) { rep(I[k], true); rep(I[k + 'N'], false); }); I.ortho.colorSpace = T.SRGBColorSpace; I.ortho.anisotropy = 4; I.ortho.needsUpdate = true;
    var OR = D.ortho; function uvOrtho(x, z) { return [(x - OR.x0) / (OR.x1 - OR.x0), 1 - (z - OR.z0) / (OR.z1 - OR.z0)]; }
    var BRUIT = 'float vh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n';

    /* chaussée : une bande par tuile de 125 m, 15 points mesurés en travers tous les 0,5 m */
    var W = Z.creux, chaussee = groupe('chaussee'), nt = Math.ceil((Z.fin - Z.debut) / TUILE), LX = ql > 0 ? 4096 : 2048, LY = ql > 0 ? 512 : 256, pasS = ql > 0 ? 1 : 2;
    var sensL = D.sens.map(function (v) { return v.o; });
    /* bibliothèque de matières péi (v1.12) : 18 carreaux sans couture, outils/voirie-blender/matieres_pei.py.
       Le choix d'une matière par surface est déduit de la nature et de la pente (niveau C) ; les teintes relevées sont gardées. */
    var MT = biblio(T, I.matieres, jeter), MGL = mglDe(MT);
    function matChaussee(plan, k, rue) { /* rue : repère [x0, z0, 1/côté, 1/côté], so = (x, z) */
      var m = new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 1 });
      m.onBeforeCompile = function (s) {
        if (MT) Object.assign(s.uniforms, MT.u);
        Object.assign(s.uniforms, U, { tPlan: { value: plan }, tE: { value: I.enrobe }, tEN: { value: I.enrobeN }, tP: { value: I.pavage }, tPN: { value: I.pavageN }, tD: { value: I.dalle }, tDN: { value: I.dalleN }, tO: { value: I.ortho }, uPl: { value: rue ? new T.Vector4(rue[0], rue[1], rue[2], rue[3]) : new T.Vector4(Z.debut + k * TUILE, -DEMI, 1 / TUILE, 1 / (2 * DEMI)) } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSO;attribute vec2 aUO;varying vec4 vSO;varying vec2 vUO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSO=aSO;vUO=aUO;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSO;varying vec2 vUO;uniform sampler2D tPlan,tE,tEN,tP,tPN,tD,tDN,tO;uniform vec4 uPl;uniform float uMouille,uEau,uMarques,uC,uConf,uT,uPluie,uOrthoMel,uLoin;vec3 kN;float kR,kFl;\n' + BRUIT + MGL)
          .replace('#include <map_fragment>', [
            'vec2 so=vSO.xy;vec4 pl=texture2D(tPlan,(so-uPl.xy)*uPl.zw);',
            rue ? 'float dalle=step(2.5,vSol),pave=0.,alv=step(.5,vSol)*(1.-dalle);' : 'float dalle=smoothstep(.7,.85,pl.b),pave=smoothstep(.25,.42,pl.b)*(1.-dalle),alv=0.;',
            'vec2 r2=mat2(.829,.559,-.559,.829)*so;float mel=smoothstep(.35,.65,vb(so*.35));vec3 cE=mix(texture2D(tE,so).rgb,texture2D(tE,r2*.83).rgb,mel);vec3 nE=mix(texture2D(tEN,so).rgb,texture2D(tEN,r2*.83).rgb,mel);',
            'float usure=vSO.z*uC;cE*=.90+.22*vb(so*vec2(.05,.6))+.08*(vb(so*1.7)-.5);' + (rue ? 'cE=mix(cE,vec3(dot(cE,vec3(.33)))*vec3(1.05,1.,.94),.6)*(1.+(vTe-1.)*1.7);' : '') + 'cE=mix(cE,cE*1.17+.012,usure*.55);nE.xy=mix(nE.xy,vec2(.5),usure*.45);',
            'float jt=min(abs(fract((so.x+.0)/2.2)-.5)*2.2,1.);vec3 cD=texture2D(tD,so*.5).rgb*(.82+.2*vb(so*.4));vec3 nD=texture2D(tDN,so*.5).rgb;cD*=1.-.18*usure;',
            'vec3 cP=texture2D(tP,so/3.).rgb*(.80+.3*vb(so*.23));vec3 nP=texture2D(tPN,so/3.).rgb;',
            (MT ? 'cE*=mix(vec3(1.),clamp(mDet(so,12)*mDet(r2*.37,12),.55,1.7),.85);nE.xy=mix(nE.xy,texture(tMn,vec3(so.x*.5,-so.y*.5,12.)).rg,.6);' : ''),
            'vec3 c=mix(mix(cE,cP,pave),cD,dalle);vec3 nn=mix(mix(nE,nP,pave),nD,dalle);',
            rue ? 'if(alv>.5){vec2 a=mat2(.944,-.33,.33,.944)*so*vec2(5.,5.);a.x+=.5*step(1.,mod(a.y,2.));vec2 t=fract(a)-.5;float fl=clamp(1.-fwidth(a.x)*1.6,0.,1.);float tr=smoothstep(.16,.24,max(abs(t.x),abs(t.y)*.8));float jo=smoothstep(.5,.46,max(abs(t.x),abs(t.y)));float bv=vb(so*2.1);vec3 cb=vec3(.165,.158,.144)*(.86+.3*bv)*(.9+.2*vh(floor(a)));vec3 cg=vec3(.085,.075,.058)*(.8+.5*vb(so*23.));c=mix(vec3(.125,.119,.107)*(.86+.3*bv),mix(cg,cb*mix(.55,1.,jo),tr),fl);nn=vec3(.5+(tr<1.?t*.35*fl:vec2(0.)),.9);}' : '',
            'float km=1.+uLoin*clamp((length(fwidth(so))-.08)*9.,0.,3.);pl.rg=min(pl.rg*km,vec2(1.));float ab=vb(so*9.)*.55+vb(so*31.)*.45;float bl=pl.r*uMarques*smoothstep(.05,.34,ab+.34-.28*usure);float ja=pl.g*uMarques*smoothstep(.05,.36,ab+.3);',
            'c=mix(c,vec3(.68,.68,.65)*(.86+.2*ab),bl*.93);c=mix(c,vec3(.62,.40,.10)*(.8+.3*ab),ja*.9);nn.xy=mix(nn.xy,vec2(.5),max(bl,ja)*.5);',
            'float bo=smoothstep(.0,.38,vSO.w);c*=mix(.80,1.,bo);c*=mix(vec3(1.62,1.50,1.34),vec3(1.34,1.30,1.22),max(max(max(pave,dalle),alv),max(bl,ja)));',
            'c=mix(c,texture2D(tO,vUO).rgb*vec3(1.42,1.,.80)*.8,uOrthoMel);if(uConf>.5){vec3 q=vec3(.12,.55,.28);if(max(bl,ja)>.3||pl.b>.25)q=vec3(.95,.62,.10);c=mix(c,q,.62);}',
            'kFl=smoothstep(1.02-uEau*.55,1.2-uEau*.55,clamp(vUO.x*0.+' + 'vCreux' + '*28.,0.,1.)+.35*vb(so*2.3)*step(.004,vCreux));kFl*=step(.01,uEau);',
            'float hu=uMouille*(.72+.28*vb(so*1.3));c*=mix(1.,.52,hu*(1.-.35*max(bl,ja)));c=mix(c,c*.72,kFl);kR=mix(nn.b,mix(.42,.30,vb(so*3.)),hu);kR=mix(kR,.035,kFl);kN=nn*2.-1.;kN.xy*=mix(1.,.55,hu)*(1.-kFl);',
            'if(uPluie>.01&&kFl>.1){vec2 g=so*7.;vec2 id=floor(g);float t=fract(uT*1.4+vh(id)*7.);vec2 d=fract(g)-.5;float r=length(d);kN.xy+=d/max(r,.05)*sin((r-t*.5)*42.)*smoothstep(.06,.0,abs(r-t*.5))*(1.-t)*.5*uPluie;}',
            'diffuseColor.rgb=c;'].join('\n'))
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;')
          .replace('#include <normal_fragment_maps>', 'vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a0=dFdx(vSO.xy),a1=dFdy(vSO.xy);vec3 qT=normalize(cross(q1,normal)*a0.x+cross(normal,q0)*a1.x),qB=normalize(cross(q1,normal)*a0.y+cross(normal,q0)*a1.y);float loin=clamp(1.-length(vViewPosition)/70.,.12,1.);normal=normalize(normal*max(kN.z,.2)+(qT*kN.x+qB*kN.y)*loin);');
        s.vertexShader = s.vertexShader.replace('varying vec2 vUO;', 'varying vec2 vUO;attribute float aCreux;varying float vCreux;').replace('vSO=aSO;', 'vSO=aSO;vCreux=aCreux;'); s.fragmentShader = s.fragmentShader.replace('varying vec2 vUO;', 'varying vec2 vUO;varying float vCreux;'); if (rue) { s.vertexShader = s.vertexShader.replace('varying vec2 vUO;', 'varying vec2 vUO;attribute vec2 aSol;varying float vSol;varying float vTe;').replace('vSO=aSO;', 'vSO=aSO;vSol=aSol.x;vTe=aSol.y;'); s.fragmentShader = s.fragmentShader.replace('varying vec2 vUO;', 'varying vec2 vUO;varying float vSol,vTe;'); }
      }; m.customProgramCacheKey = function () { return 'kwfx-voirie-chaussee' + (rue ? '-rue' : '') + (MT ? '-m' : ''); }; return m;
    }
    function trace(s, o) { var u = 0; sensL.forEach(function (L) { var c = ligne(L, s); [-.75, .75].forEach(function (d) { var e = (o - c - d) / .3; u = Math.max(u, Math.exp(-e * e)); }); }); return u; }
    var plans = [];
    for (var k = 0; k < nt; k++) (function (k) {
      var i0 = Math.round(k * TUILE / D.pas), i1 = Math.min(n - 1, i0 + TUILE / D.pas), P = [], SO = [], CR = [], UO = [], IX = [], r = 0, i, j, sub = 3;
      for (i = i0; ; i = Math.min(i1, i + pasS)) {
        var s = Z.debut + i * D.pas, a = D.bords.sud.o[i], b = D.bords.nord.o[i];
        for (j = 0; j <= (nb - 1) * sub; j++) { var f = j / sub, j0 = Math.min(nb - 2, Math.floor(f)), g = f - j0, o = a + (b - a) * f / (nb - 1), p = Z.sol(s, o), uo = uvOrtho(p[0], p[1]); P.push(p[0], mix(Z.zr[i * nb + j0], Z.zr[i * nb + j0 + 1], g) / 1000, p[1]); SO.push(s, o, trace(s, o), Math.min(o - a, b - o)); CR.push(mix(W[i * nb + j0], W[i * nb + j0 + 1], g)); UO.push(uo[0], uo[1]); }
        if (r) for (j = 0; j < (nb - 1) * sub; j++) { var w = (nb - 1) * sub + 1, e = (r - 1) * w + j; IX.push(e, e + w, e + 1, e + 1, e + w, e + w + 1); } r++; if (i === i1) break;
      }
      var g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g3.setAttribute('aSO', new T.Float32BufferAttribute(SO, 4)); g3.setAttribute('aCreux', new T.Float32BufferAttribute(CR, 1)); g3.setAttribute('aUO', new T.Float32BufferAttribute(UO, 2)); g3.setIndex(IX); g3.computeVertexNormals();
      var plan = new T.CanvasTexture(dessinerTuile(Z, k, LX, LY)); plan.anisotropy = ql > 1 ? 16 : 8; plan.colorSpace = T.NoColorSpace; plans.push(plan); var M = new T.Mesh(g3, matChaussee(plan, k)); M.receiveShadow = true; M.userData.voirie = 'chaussee'; chaussee.add(M); jeter.push(g3, plan, M.material);
    })(k);

    /* bordures et abords : la marche mesurée, puis le sol mesuré habillé par l'orthophoto */
    var abords = groupe('abords');
    function matSol(fort) {
      var m = new T.MeshStandardMaterial({ map: I.ortho, roughness: .95 });
      m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U, { tE: { value: I.enrobe }, tEN: { value: I.enrobeN } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform sampler2D tE,tEN;uniform float uMouille,uConf;\n' + BRUIT).replace('#include <map_fragment>', '#include <map_fragment>\nvec3 oc=diffuseColor.rgb*vec3(1.27,1.0,.80)*.74;float ve=smoothstep(-.004,.035,oc.g-max(oc.r,oc.b));oc=mix(mix(vec3(dot(oc,vec3(.3,.6,.1))),oc,.72),oc*vec3(.95,1.35,.62),ve);float dt=texture2D(tE,vP.xz*.7).g/.21;float hb=vb(vP.xz*38.)*.6+vb(vP.xz*vec2(97.,71.))*.4;oc*=mix(mix(1.,dt,.38),.62+.76*hb,ve)*.92;oc=mix(oc,oc*vec3(.92,1.02,.8),ve*.4);oc*=1.-.42*uMouille*(1.-ve*.5);if(uConf>.5)oc=mix(oc,vec3(.12,.55,.28),.45);diffuseColor.rgb=oc;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.45,uMouille*(1.-ve*.7));'); };
      m.customProgramCacheKey = function () { return 'kwfx-voirie-sol'; }; jeter.push(m); return m;
    }
    var mSol = matSol(), mBord = new T.MeshStandardMaterial({ map: I.dalle, color: 0x8f8b84, roughness: .9, side: T.DoubleSide }), mMur = new T.MeshStandardMaterial({ map: I.dalle, color: 0x6f6a64, roughness: .95, side: T.DoubleSide }); jeter.push(mBord, mMur);
    [['nord', Z.zn, 1], ['sud', Z.zs, -1]].forEach(function (c) {
      var B = D.bords[c[0]], P = [], UV = [], IX = [], BP = [], BU = [], BI = [], MP = [], MU = [], MI = [], i, j, r = 0, ec = D.abords.ecart, sg = c[2], larg = nc + 1;
      for (i = 0; i < n; i += pasS) {
        var s = Z.debut + i * D.pas, e = B.o[i];
        for (j = -1; j < nc; j++) { var d = j < 0 ? .16 : ec[j] + (j ? 0 : .01), p = Z.sol(s, e + sg * (j < 0 ? .15 : d)), u = uvOrtho(p[0], p[1]); P.push(p[0], c[1][i * nc + Math.max(0, j)] / 1000, p[1]); UV.push(u[0], u[1]); }
        if (r) for (j = 0; j < nc; j++) { var a = (r - 1) * larg + j; if (sg > 0) IX.push(a, a + larg, a + 1, a + 1, a + larg, a + larg + 1); else IX.push(a, a + 1, a + larg, a + 1, a + larg + 1, a + larg); }
        var mouth = B.rue && B.rue[i] === '1' && B.rue[Math.max(0, i - pasS)] === '1', yr = Z.zr[i * nb + (sg > 0 ? nb - 1 : 0)] / 1000, yh = c[1][i * nc] / 1000, pa = Z.sol(s, e), pb = Z.sol(s, e + sg * .02), pc = Z.sol(s, e + sg * .16); [[pa, yr - .06], [pb, Math.max(yr, yh)], [pc, yh + .002]].forEach(function (v, t) { BP.push(v[0][0], v[1], v[0][1]); BU.push(s / 1, t * .16); });
        if (r && !mouth) for (j = 0; j < 2; j++) { a = (r - 1) * 3 + j; BI.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
        /* muret de pierre mesuré derrière la bordure */
        var h = B.mur[i] || 0, m0 = Z.sol(s, e + sg * .2), m1 = Z.sol(s, e + sg * .5); [[m0, yr], [m0, yr + h], [m1, yr + h], [m1, yr]].forEach(function (v, t) { MP.push(v[0][0], v[1], v[0][1]); MU.push(s, t * .4); }); if (r && !mouth && h > .28 && (B.mur[i - pasS] || 0) > .28) for (j = 0; j < 3; j++) { a = (r - 1) * 4 + j; MI.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
        r++;
      }
      [[P, UV, IX, mSol, 'abords'], [BP, BU, BI, mBord, 'bordure'], [MP, MU, MI, mMur, 'muret']].forEach(function (q3) { if (!n || (q3[4] === 'abords' && Z.sols)) return; var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q3[0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q3[1], 2)); g.setIndex(q3[2]); g.computeVertexNormals(); var m = new T.Mesh(g, q3[3]); m.receiveShadow = true; m.castShadow = q3[4] === 'muret'; m.userData.voirie = q3[4]; abords.add(m); jeter.push(g); });
    });


    /* même bruit, avec un hachage qui tient à 200 m de l'origine (sinon le grain fin fait des rayures) */
    var BRUIT2 = BRUIT.replace(/float vh\(vec2 p\)\{.*?\}/, 'float vh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}');
    /* trottoirs, voie partagée, piste et bords plantés : une matière par code ; teintes vues sur photos (Panoramax 2026), dessin du grain : niveau C */
    function matTrottoir() {
      var m = new T.MeshStandardMaterial({ roughness: .95 });
      m.onBeforeCompile = function (s) {
        if (MT) Object.assign(s.uniforms, MT.u);
        Object.assign(s.uniforms, U, { tE: { value: I.enrobe }, tO: { value: I.ortho } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT;attribute vec2 aUO;varying vec4 vT;varying vec2 vUO;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vUO=aUO;vP=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying vec2 vUO;varying vec3 vP;uniform sampler2D tE,tO;uniform float uMouille,uConf,uC,uMarques;float kR,kB;\n' + BRUIT2 + MGL +
          'vec4 gra(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 k=i;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),h=vec2(vh(i+g),vh(i+g+17.3));float d=length(g+.12+.76*h-f);if(d<a){b=a;a=d;k=i+g;}else if(d<b)b=d;}return vec4(b-a,a,vh(k+3.1),vh(k+9.7));}\n')
          .replace('#include <map_fragment>', [
            'vec2 p=vP.xz;int k=int(vT.x+.5);float px=max(length(dFdx(p)),length(dFdy(p)));vec3 c=vec3(.2);kR=.93;kB=0.;float gr=vb(p*.55)*.6+vb(p*2.1)*.4;vec3 oo=texture2D(tO,vUO).rgb;float ol=dot(oo,vec3(.3,.6,.1));',
            'if(k==10){float pr=1.-smoothstep(.0015,.008,px);vec4 g=pr>.01?gra(p*105.):vec4(.3,.3,.5,.5);vec3 cail=mix(vec3(.080,.060,.045),vec3(.36,.265,.180),g.z*g.z);cail=mix(cail,vec3(.42,.37,.30),step(.92,g.w));vec3 pate=vec3(.185,.132,.090);float bo=smoothstep(.03,.16,g.x);vec3 moy=vec3(.190,.137,.094);c=mix(moy,mix(pate,cail,bo),pr)*(.80+.36*gr);c*=.94+.12*vb(p*vec2(9.,7.));c*=mix(1.,.58+.84*vb(p*mat2(.8,.6,-.6,.8)*90.),(1.-pr)*(1.-smoothstep(.006,.02,px)));kB=pr*bo*.0012;',
            'if(vT.w>.5){float j=abs(fract(vT.y/5.)-.5)*5.;j=2.5-j;float l=max(.006,px);c*=1.-.62*uC*(1.-smoothstep(l,l*1.8,j))*min(1.,.008/px+.12);}}',
            'else if(k==11){float t=vb(p*3.1)*.5+vb(p*9.)*.3+vb(p*31.)*.2;float sec=smoothstep(.52,.75,vb(p*.8)*.55+vb(p*3.7)*.45);c=mix(vec3(.055,.105,.012),vec3(.175,.265,.034),t);c=mix(c,vec3(.23,.205,.070),sec*.38);c*=.82+.36*clamp(ol*2.1,.4,1.3);float br=vb(p*vec2(170.,130.));c*=mix(1.,.62+.76*br,1.-smoothstep(.002,.012,px));kB=(t*.02+br*.006)*(1.-smoothstep(.004,.03,px));}',
            'else if(k==12){vec4 g=gra(p*vec2(62.,33.));float pr=1.-smoothstep(.003,.014,px);vec3 e=mix(vec3(.046,.030,.019),vec3(.17,.115,.072),g.z);c=mix(vec3(.088,.058,.036),e,pr)*(.7+.5*gr);c=mix(c,vec3(.045,.082,.018),smoothstep(.5,.72,vb(p*1.9))*.55);kB=pr*g.x*.006;}',
            'else if(k==13){vec4 g=gra(p*95.);float pr=1.-smoothstep(.0015,.008,px);vec3 e=mix(vec3(.080,.025,.012),vec3(.225,.088,.044),g.z);c=mix(vec3(.142,.050,.024)*mix(1.,.45+1.1*vb(p*mat2(.8,.6,-.6,.8)*75.),1.-smoothstep(.006,.022,px)),e,pr*.85)*(.72+.52*gr);c=mix(c,c*vec3(1.35,1.5,1.55),smoothstep(.55,.8,vb(p*.9+4.))*.35);kB=pr*g.x*.0035;}',
            'else if(k==20){vec4 g=gra(p*70.);float pr=1.-smoothstep(.0015,.008,px),f=smoothstep(.55,.8,vb(p*1.1)*.6+vb(p*6.)*.4);c=mix(vec3(.150,.096,.060),vec3(.235,.168,.110),vb(p*.7)*.6+vb(p*4.3)*.4);c*=mix(1.,.62+.76*g.z,pr)*(.86+.28*vb(p*31.));c=mix(c,vec3(.105,.080,.040),f*.45);kB=pr*g.x*.004;}',
            'else if(k==21){vec4 g=gra(p*vec2(7.,7.6));float pr=1.-smoothstep(.02,.09,px),d=smoothstep(.62,.18,g.y),bo=smoothstep(.05,.22,g.x)*d;vec3 ga=mix(vec3(.105,.100,.092),vec3(.33,.30,.25),g.z*g.z);ga=mix(ga,vec3(.20,.135,.10),step(.86,g.w));vec3 ci=vec3(.118,.108,.094)*(.8+.4*vb(p*31.));c=mix(vec3(.150,.138,.120),mix(ci,ga*(.75+.45*vb(p*43.+g.z*9.)),bo),pr)*(.82+.3*gr);kB=pr*bo*(1.-g.y*g.y*1.6)*.05;kR=mix(.92,.72,bo*pr);}',
            'else if(k==22||k==23){float a=vb(p*23.)*.5+vb(p*71.)*.5;vec4 g=gra(p*120.);float pr=1.-smoothstep(.0015,.008,px);c=(k==22?vec3(.150,.146,.138):vec3(.300,.292,.272))*(.74+.42*gr)*(.88+.24*a);c*=mix(1.,.80+.40*g.z,pr);c=mix(c,c*vec3(.72,.70,.66),smoothstep(.62,.85,vb(p*.37+9.))*.6);kB=pr*g.x*.0008;}',
            'else if(k==14||k==17){vec2 q=vT.yz;float h;if(k==14){vec2 a=fract(q/.075+vec2(.5))-.5;h=1.-smoothstep(.13,.20,length(a));}else{h=smoothstep(.25,.32,abs(fract(q.y/.084)-.5));}float pr=1.-smoothstep(.012,.04,px);c=(k==14?vec3(.60,.53,.38):vec3(.60,.58,.53))*(.80+.28*vb(p*4.))*mix(1.,.80+.28*h,pr);if(k==17)c=mix(c,vec3(.20,.13,.055),(1.-h)*pr*.75);kB=h*.004*pr;kR=.75;}',
            'else if(k==15||k==16){vec3 e=mix(texture2D(tE,p*1.3).rgb,texture2D(tE,p.yx*1.03+.4).rgb,vb(p*.6));c=e*vec3(1.02,.99,.95)*(.82+.3*gr);if(k==16){float ab=vb(p*17.)*.5+vb(p*61.)*.5;c=mix(c,vec3(.62,.61,.57)*(.85+.2*ab),uMarques*smoothstep(.12,.36,ab+.12));}}',
            'else if(k==18){float ab=vb(p*13.)*.5+vb(p*47.)*.5;c=vec3(.40,.215,.062)*(.72+.4*gr)*(.84+.3*ab);}',
            'else if(k==19){float j=abs(fract(vT.y)-.5);c=vec3(.235,.222,.200)*(.78+.34*gr)*(.92+.16*vb(p*40.));c*=1.-.45*smoothstep(.488,.494,j)*(1.-smoothstep(.006,.03,px));}',
            (MT ? 'if(k==13)c*=mix(vec3(1.),clamp(mDet(p,16),.45,1.8),.8);else if(k==22||k==23||k==19)c*=mix(vec3(1.),clamp(mDet(p,10),.6,1.5),.8);else if(k==15||k==16)c*=mix(vec3(1.),clamp(mDet(p,12),.6,1.6),.6);' : ''),
            'float hu=uMouille*(.75+.25*vb(p*1.3)),pl=(k==11||k==12||k==20)?.35:1.;c*=mix(1.,.55,hu*pl);kR=mix(kR,.42,hu*pl);if(uConf>.5)c=mix(c,vT.w<-.5?vec3(.95,.62,.10):vec3(.12,.55,.28),.5);diffuseColor.rgb=c;'].join('\n'))
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;')
          .replace('#include <normal_fragment_maps>', '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 gd=sign(de)*(dFdx(kB)*r1+dFdy(kB)*r2);normal=normalize(abs(de)*normal-gd);}');
      }; m.customProgramCacheKey = function () { return 'kwfx-voirie-trottoir' + (MT ? '-m' : ''); }; return m;
    }
    /* mur du front de mer : basalte sombre maçonné, vu sur photo ; appareil des pierres : niveau C */
    function matPierre(planaire, teinte) { /* v1.12 : moellons de basalte modelés dans Blender, projetés à plat */
      var m = new T.MeshStandardMaterial({ roughness: .9 }); m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U, MT.u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vS=' + (planaire ? '(abs(normal.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y));' : 'uv;'));
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;varying vec3 vP;uniform float uMouille,uConf;vec4 mn;\n' + BRUIT2 + MGL)
          .replace('#include <map_fragment>', 'vec3 st=vec3(vS.x/uPas[1],-vS.y/uPas[1],1.);mn=texture(tMn,st);vec3 c=texture(tM,st).rgb*' + teinte + '*(.86+.28*vb(vS*.6));c*=mix(1.,.55,uMouille);if(uConf>.5)c=mix(c,vec3(.12,.55,.28),.5);diffuseColor.rgb=c;')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mn.b,.4,uMouille*.7);')
          .replace('#include <normal_fragment_maps>', 'vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a0=dFdx(vS),a1=dFdy(vS);vec3 qT=cross(q1,normal)*a0.x+cross(normal,q0)*a1.x,qB=cross(q1,normal)*a0.y+cross(normal,q0)*a1.y;float iv=inversesqrt(max(max(dot(qT,qT),dot(qB,qB)),1e-12));vec2 xy=(mn.rg*2.-1.)*clamp(1.-length(vViewPosition)/110.,.2,1.);normal=normalize(normal*sqrt(max(1.-dot(xy,xy),.1))+(qT*xy.x+qB*xy.y)*iv);'); };
      m.customProgramCacheKey = function () { return 'kwfx-voirie-pierre' + (planaire ? 'p' : '') + teinte; }; return m;
    }
    function matMurMer() {
      if (MT) return matPierre(true, '.72');
      var m = new T.MeshStandardMaterial({ roughness: .93 }); m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uMouille,uConf;\n' + BRUIT2).replace('#include <map_fragment>', 'vec3 q=vP;float g=vb(q.xz*1.3+q.y*2.)*.5+vb(q.xz*7.+q.y*11.)*.3+vb(q.xz*39.+q.yy*31.)*.2;vec3 c=mix(vec3(.040,.034,.030),vec3(.150,.128,.108),g);c=mix(c,vec3(.19,.175,.15),smoothstep(.68,.85,vb(q.xz*3.+q.y*5.))*.35);c*=mix(1.,.55,uMouille);if(uConf>.5)c=mix(c,vec3(.12,.55,.28),.5);diffuseColor.rgb=c;'); }; m.customProgramCacheKey = function () { return 'kwfx-voirie-mur-mer'; }; return m;
    }

    /* gros moellons de basalte aux joints sombres (zones sans axe, v1.6) : taille d'environ 40 cm vue sur photo, dessin des pierres : niveau C */
    var MOELLON = 'vec4 moellon(vec2 p,float px){vec2 q=p*2.35;q+=.30*(vec2(vb(p*1.7),vb(p*1.7+9.3))-.5);vec2 n=floor(q),f=fract(q);float a=9.,b=9.;vec2 id=n;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=vec2(vh(n+g),vh(n+g+37.7))*.86+.07,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}float e=sqrt(b)-sqrt(a),l=1.-smoothstep(.02,.16,px),t=vh(id+3.1),u=vh(id+71.);float jo=mix(.86,smoothstep(.015,.11,e),l),gr=vb(p*26.)*.55+vb(p*71.)*.45;vec3 c=mix(vec3(.052,.049,.047),vec3(.158,.142,.126),t*.75+.12);c=mix(c,vec3(.17,.125,.095),step(.82,u)*.55);c*=.70+.56*gr;c=mix(vec3(.022,.020,.019),c,jo);return vec4(c,(smoothstep(.0,.20,e)*.020+gr*.004)*l);}';
    function matMoellons() {
      if (MT) return matPierre(false, '1.15');
      var m = new T.MeshStandardMaterial({ roughness: .92 }); m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;vP=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;varying vec3 vP;uniform float uMouille,uConf;vec4 mo;\n' + BRUIT2 + '\n' + MOELLON).replace('#include <map_fragment>', 'mo=moellon(vS,max(length(dFdx(vP)),length(dFdy(vP))));vec3 c=mo.rgb*mix(1.,.55,uMouille);if(uConf>.5)c=mix(c,vec3(.12,.55,.28),.5);diffuseColor.rgb=c;')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);float hx=dFdx(mo.a),hy=dFdy(mo.a);vec3 R1=cross(Y,normal),R2=cross(normal,X);float de=dot(X,R1);if(abs(de)>1e-7)normal=normalize(abs(de)*normal-sign(de)*(hx*R1+hy*R2));}'); }; m.customProgramCacheKey = function () { return 'kwfx-voirie-moellons'; }; return m;
    }

    /* rues et parkings : sol mesuré, un carré de 50 m par image de marquages ; trottoirs et îlots autour ; bordures à leur hauteur */
    function trottoirs(H, NN, UV) {
      var L = D.trottoirs || [], vu = {}, P = [], N2 = [], A = [], UO = [], IX = [], FL = [], i, k; if (!L.length) return;
      for (i = 0; i < H.nt; i++) { var l = H.lieu[i], t = L[l]; if (!t) continue; FL.push(l); for (k = 0; k < 3; k++) { var v = H.I[i * 3 + k], cle = v * 256 + l, j = vu[cle]; if (j == null) { j = vu[cle] = P.length / 3; var x = H.P[v * 3], z = H.P[v * 3 + 2], u = 0, w = 0, d = t.confiance === 'A' ? 0 : -1; if (t.rep) { u = (x - t.rep[0]) * t.rep[2] + (z - t.rep[1]) * t.rep[3]; w = (x - t.rep[0]) * t.rep[3] - (z - t.rep[1]) * t.rep[2]; } else if (t.genre === 'voie') { var q = Z.sonde(x, z); if (q) { u = q.s; d = 1; } } P.push(x, H.P[v * 3 + 1], z); N2.push(NN[v * 3], NN[v * 3 + 1], NN[v * 3 + 2]); A.push(t.sol, u, w, d); UO.push(UV[v * 2], UV[v * 2 + 1]); } IX.push(j); } }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N2, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(A, 4)); g.setAttribute('aUO', new T.Float32BufferAttribute(UO, 2)); g.setIndex(IX);
      var m = new T.Mesh(g, matTrottoir()); m.receiveShadow = true; m.userData.voirie = 'trottoir'; m.userData.lieux = FL; abords.add(m); jeter.push(g, m.material);
      (D.murs || (D.mur ? [D.mur] : [])).forEach(function (mur0) { var M = mur0.p, MP = [], MI = []; M.forEach(function (a, i) { var x = a[0], z = a[1], nx = a[2], nz = a[3], e = a[6], h = a[4], b = a[5]; [[0, b - .2], [0, h - .03], [.03, h], [e - .03, h], [e, h - .03], [e, b - 3]].forEach(function (c) { MP.push(x + nx * c[0], c[1], z + nz * c[0]); }); if (i) for (var j = 0; j < 5; j++) { var c = (i - 1) * 6 + j; MI.push(c, c + 6, c + 1, c + 1, c + 6, c + 7); } }); var f = (M.length - 1) * 6; [0, f].forEach(function (o) { for (var j = 1; j < 5; j++) MI.push(o, o + j, o + j + 1); });
        var gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(MP, 3)); if (D.murs) { var MS = [], sl = 0; M.forEach(function (a, i) { if (i) sl += Math.hypot(a[0] - M[i - 1][0], a[1] - M[i - 1][1]); [0, 0, .03, a[6], a[6] + .03, a[6] + .03].forEach(function (d, j) { MS.push(sl + (j > 3 ? 7.7 : 0), (j === 0 ? a[5] - .2 : j === 5 ? a[5] - 3 : a[4] - .03) + (j === 2 || j === 3 ? d : 0)); }); }); gm.setAttribute('uv', new T.Float32BufferAttribute(MS, 2)); } gm.setIndex(MI); gm = gm.toNonIndexed(); gm.computeVertexNormals(); var mm = D.murs ? matMoellons() : matMurMer(); mm.side = T.DoubleSide; var mu = new T.Mesh(gm, mm); mu.castShadow = mu.receiveShadow = true; mu.userData.voirie = 'mur-mer'; mu.userData.mur = mur0; if (mur0.corps !== 0) abords.add(mu); jeter.push(gm, mm); if (M[0].length > 7) { var RP = [], RU = [], RI = []; M.forEach(function (a, i) { [[a[6] - .02, Math.min(a[4], a[7] + .25)], [a.length > 8 ? a[8] : 1.75, a[7]]].forEach(function (c) { var x = a[0] + a[2] * c[0], z = a[1] + a[3] * c[0], u = uvOrtho(x, z); RP.push(x, c[1] - .03, z); RU.push(u[0], u[1]); }); if (i) { var k = i * 2; RI.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); var gr = new T.BufferGeometry(); gr.setAttribute('position', new T.Float32BufferAttribute(RP, 3)); gr.setAttribute('uv', new T.Float32BufferAttribute(RU, 2)); gr.setIndex(RI); gr.computeVertexNormals(); if (gr.attributes.normal.getY(0) < 0) { RI.reverse(); gr.setIndex(RI); gr.computeVertexNormals(); } var mr = new T.Mesh(gr, mSol); mr.receiveShadow = true; mr.userData.voirie = 'haut'; abords.add(mr); jeter.push(gr); } });
      herbe(P, A, IX);
    }
    /* brins d'herbe : des touffes en instances, par carrés de 8 m, fabriquées quand on s'en approche ; hauteur 5 à 9 cm : niveau C */
    var carres = {}, gBrin = null, mBrin = null, DENS = [0, 34, 70][ql], PORTEE = [0, 20, 30][ql];
    function herbe(P, A, IX) { if (!DENS) return; for (var i = 0; i < IX.length; i += 3) if (A[IX[i] * 4] === 11) { var c = Math.floor((P[IX[i] * 3] + P[IX[i + 1] * 3] + P[IX[i + 2] * 3]) / 24) + ',' + Math.floor((P[IX[i] * 3 + 2] + P[IX[i + 1] * 3 + 2] + P[IX[i + 2] * 3 + 2]) / 24), q = carres[c] = carres[c] || { t: [], x: 0, z: 0, im: null }; q.t.push([IX[i], IX[i + 1], IX[i + 2]].map(function (k) { return [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]; })); var o = c.split(','); q.x = o[0] * 8 + 4; q.z = o[1] * 8 + 4; }
      var V = [], C = [], F = [], n = 7; for (i = 0; i < n; i++) { var a = i * 2.39996, r = .028 * Math.sqrt((i + .5) / n) * 1.6, x = r * Math.cos(a), z = r * Math.sin(a), h = .05 + .04 * ((i * .618) % 1), px = -Math.sin(a) * .0042, pz = Math.cos(a) * .0042, bx = Math.cos(a) * h * .5, bz = Math.sin(a) * h * .5, k = V.length / 3; V.push(x - px, 0, z - pz, x + px, 0, z + pz, x + bx * .4 - px * .8, h * .62, z + bz * .4 - pz * .8, x + bx * .4 + px * .8, h * .62, z + bz * .4 + pz * .8, x + bx, h, z + bz); for (var j = 0; j < 5; j++) { var g = j < 2 ? .5 : j < 4 ? .95 : 1.25; C.push(g, g, g * .9); } F.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
      gBrin = new T.BufferGeometry(); gBrin.setAttribute('position', new T.Float32BufferAttribute(V, 3)); gBrin.setAttribute('color', new T.Float32BufferAttribute(C, 3)); var NB = []; for (i = 0; i < V.length / 3; i++) NB.push(0, 1, 0); gBrin.setAttribute('normal', new T.Float32BufferAttribute(NB, 3)); gBrin.setIndex(F); mBrin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }); jeter.push(gBrin, mBrin); }
    function pousser(q) {
      var S = [], g = 0, n, a = .37, b = .11, col = new T.Color(), mm = new T.Matrix4(), qq = new T.Quaternion(), hh = new T.Vector3(0, 1, 0); q.t.forEach(function (t) { var ar = Math.abs((t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) - (t[2][0] - t[0][0]) * (t[1][2] - t[0][2])) / 2; g += ar * DENS; n = Math.floor(g); g -= n; for (; n > 0; n--) { a = (a + .7548777) % 1; b = (b + .5698403) % 1; var u = a, v = b; if (u + v > 1) { u = 1 - u; v = 1 - v; } S.push([0, 1, 2].map(function (k) { return t[0][k] + (t[1][k] - t[0][k]) * u + (t[2][k] - t[0][k]) * v; })); } });
      q.im = new T.InstancedMesh(gBrin, mBrin, Math.max(1, S.length)); S.forEach(function (p, i) { var e = .75 + .75 * ((i * .618034) % 1), w = .5 + .5 * Math.sin(p[0] * 2.3) * Math.sin(p[2] * 1.9); qq.setFromAxisAngle(hh, i * 2.39996); mm.compose(new T.Vector3(p[0], p[1] - .004, p[2]), qq, new T.Vector3(e * 1.5, e, e * 1.5)); q.im.setMatrixAt(i, mm); col.setRGB(mix(.075, .19, w), mix(.14, .28, w), mix(.016, .036, w)); q.im.setColorAt(i, col); }); q.im.count = S.length; q.im.receiveShadow = true; q.im.raycast = function () {}; q.im.userData.voirie = 'herbe'; groupe2.add(q.im);
    }
    var groupe2 = new T.Group(); abords.add(groupe2);
    var rues = groupe('rues'), nr = 0, plansR = [];
    if (Z.sols) (function () {
      function teinte(x, z) { var l = Z.lieu(x, z); return l && l.rue.teinte ? Math.max(.85, Math.min(1.5, l.rue.teinte)) : 1; }
      var S = Z.sols, B = S.bas, CO = 50, MA = 1.6, NP = [512, 1024, 1024][ql], lotsR = {}, g0 = new T.BufferGeometry(), i, k; g0.setAttribute('position', new T.BufferAttribute(B.P, 3)); g0.setIndex(new T.BufferAttribute(B.I, 1)); g0.computeVertexNormals(); var NN = g0.attributes.normal.array;
      for (i = 0; i < B.nt; i++) { var cx = 0, cz = 0; for (k = 0; k < 3; k++) { cx += B.P[B.I[i * 3 + k] * 3] / 3; cz += B.P[B.I[i * 3 + k] * 3 + 2] / 3; } var c = Math.floor(cx / CO) + ',' + Math.floor(cz / CO); (lotsR[c] = lotsR[c] || []).push(i); }
      Object.keys(lotsR).forEach(function (c) {
        var o = c.split(',').map(Number), x0 = o[0] * CO - MA, z0 = o[1] * CO - MA, L = CO + 2 * MA, vu = {}, P = [], N = [], SO = [], UO = [], CR = [], SL = [], IX = []; nr++;
        lotsR[c].forEach(function (t) { for (var k = 0; k < 3; k++) { var v = B.I[t * 3 + k], cle = v * 4 + B.sol[t], n = vu[cle]; if (n == null) { n = vu[cle] = P.length / 3; var x = B.P[v * 3], z = B.P[v * 3 + 2], u = uvOrtho(x, z); P.push(x, B.P[v * 3 + 1], z); N.push(NN[v * 3], NN[v * 3 + 1], NN[v * 3 + 2]); SO.push(x, z, B.roue[v] / 255, B.bord[v] / 100); UO.push(u[0], u[1]); CR.push(B.creux[v] / 1000); SL.push(B.sol[t], teinte(x, z)); } IX.push(n); } });
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aSO', new T.Float32BufferAttribute(SO, 4)); g.setAttribute('aUO', new T.Float32BufferAttribute(UO, 2)); g.setAttribute('aCreux', new T.Float32BufferAttribute(CR, 1)); g.setAttribute('aSol', new T.Float32BufferAttribute(SL, 2)); g.setIndex(IX);
        var pl = new T.DataTexture(dessinerRues(Z, x0, z0, L, NP), NP, NP, T.RGFormat, T.UnsignedByteType); pl.generateMipmaps = true; pl.minFilter = T.LinearMipmapLinearFilter; pl.magFilter = T.LinearFilter; pl.anisotropy = ql > 1 ? 16 : 8; pl.needsUpdate = true; plansR.push(pl);
        var m = new T.Mesh(g, matChaussee(pl, 0, [x0, z0, 1 / L, 1 / L])); m.receiveShadow = true; m.userData.voirie = 'rue'; rues.add(m); jeter.push(g, pl, m.material);
      }); g0.dispose();
      var H = S.haut, UV = new Float32Array(H.n * 2), gh = new T.BufferGeometry(); for (i = 0; i < H.n; i++) { var u = uvOrtho(H.P[i * 3], H.P[i * 3 + 2]); UV[i * 2] = u[0]; UV[i * 2 + 1] = u[1]; } gh.setAttribute('position', new T.BufferAttribute(H.P, 3)); gh.setAttribute('uv', new T.BufferAttribute(UV, 2)); gh.setIndex(new T.BufferAttribute(H.I, 1)); gh.computeVertexNormals(); trottoirs(H, gh.attributes.normal.array, UV); var IO = []; for (i = 0; i < H.nt; i++) if (H.lieu[i] === 255) IO.push(H.I[i * 3], H.I[i * 3 + 1], H.I[i * 3 + 2]); gh.setIndex(IO); var mh = new T.Mesh(gh, mSol); mh.receiveShadow = true; mh.userData.voirie = 'haut'; abords.add(mh); jeter.push(gh);
      var BP = [], BU = [], BI = []; S.bordure.forEach(function (b, i) { var dx = b[4] - b[0], dz = b[5] - b[1], L = Math.hypot(dx, dz) || 1, ox = -dz / L * .15, oz = dx / L * .15, n = i * 6, w = b[0] + b[1]; [[b[0], b[2] - .06, b[1], 0], [b[0], b[3] + .006, b[1], .2], [b[0] - ox, b[3] + .006, b[1] - oz, .35], [b[4], b[6] - .06, b[5], 0], [b[4], b[7] + .006, b[5], .2], [b[4] - ox, b[7] + .006, b[5] - oz, .35]].forEach(function (v, j) { BP.push(v[0], v[1], v[2]); BU.push(w + (j > 2 ? L : 0), v[3]); }); BI.push(n, n + 3, n + 1, n + 1, n + 3, n + 4, n + 1, n + 4, n + 2, n + 2, n + 4, n + 5); });
      var gb = new T.BufferGeometry(); gb.setAttribute('position', new T.Float32BufferAttribute(BP, 3)); gb.setAttribute('uv', new T.Float32BufferAttribute(BU, 2)); gb.setIndex(BI); gb = gb.toNonIndexed(); gb.computeVertexNormals(); var mb2 = new T.Mesh(gb, mBord); mb2.receiveShadow = true; mb2.userData.voirie = 'bordure-rue'; mb2.userData.aretes = S.bordure; abords.add(mb2); jeter.push(gb);
    })();

    /* terrain autour (MNT LiDAR HD) et enveloppes des bâtiments (BD TOPO) */
    var decor = groupe('decor'), R = D.terrain, zt = new Int16Array(octets(R.z)), gt = new T.PlaneGeometry(1, 1, R.l - 1, R.h - 1), pt = gt.attributes.position, ut = gt.attributes.uv;
    for (var v = 0; v < R.h; v++) for (var h = 0; h < R.l; h++) { var id = v * R.l + h, xx = R.x0 + h * R.pas, zz = R.z0 + v * R.pas, uu = uvOrtho(xx, zz); pt.setXYZ(id, xx, zt[id] < 12 && !D.base ? -2.5 : zt[id] / 100 - .03 /* jamais à la même hauteur que la chaussée : sinon les deux scintillent */, zz); ut.setXY(id, uu[0], uu[1]); } gt.computeVertexNormals(); var mt = new T.Mesh(gt, mSol); mt.receiveShadow = true; mt.userData.voirie = 'terrain'; decor.add(mt); jeter.push(gt);
    /* relief lointain, à 12 m par point, habillé par sa propre orthophoto (v1.6) */
    if (D.lointain && I.loin) (function () { var Q = D.lointain, y = new Int16Array(octets(Q.z)), g = new T.PlaneGeometry(1, 1, Q.l - 1, Q.h - 1), P = g.attributes.position, u = g.attributes.uv, L = Q.ox1 - Q.ox0; for (var i = 0; i < Q.h; i++) for (var j = 0; j < Q.l; j++) { var k = i * Q.l + j, x = Q.x0 + j * Q.pas, z = Q.z0 + i * Q.pas; P.setXYZ(k, x, y[k] / 10, z); u.setXY(k, (x - Q.ox0) / L, 1 - (z - Q.ox0) / L); } g.computeVertexNormals(); I.loin.colorSpace = T.SRGBColorSpace; I.loin.anisotropy = 4; var m = new T.MeshStandardMaterial({ map: I.loin, roughness: 1, color: 0xb9b4a4 }), o = new T.Mesh(g, m); o.userData.voirie = 'terrain'; decor.add(o); jeter.push(g, m); })();
    /* bâtiments : pans de toit et murs mesurés au LiDAR, façades relevées faites dans Blender. Une seule matière : teinte dans la couleur (racine carrée), nature dans l'alpha (0 enduit, 1 basalte, 2 bois, 3 vitre, 4 métal, 5 bardage, 6 rideau, 7 toile, 8 béton ; 88 toit, 92 feuille, 96 écorce, 97 tronc de palmier) */
    function matBati(feuille) {
      var m = new T.MeshStandardMaterial({ roughness: .9, side: feuille ? T.DoubleSide : T.FrontSide });
      m.onBeforeCompile = function (s) {
        if (MT) Object.assign(s.uniforms, MT.u);
        Object.assign(s.uniforms, U, { tO: { value: I.ortho }, uO: { value: new T.Vector4(D.ortho.x0, D.ortho.z0, D.ortho.x1 - D.ortho.x0, D.ortho.z1 - D.ortho.z0) } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color;varying vec4 vC;varying vec2 vU;varying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=color;vU=uv*.01;vNo=normal;\n#ifdef USE_INSTANCING\nvP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvP=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec2 vU;varying vec3 vP;varying vec3 vNo;uniform sampler2D tO;uniform vec4 uO;uniform float uMouille,uConf;float kR,kB,kF;\n' + BRUIT2 + MGL + (MT ? 'vec2 mUv=vec2(0.);float mL=-1.;vec4 mR=vec4(.5,.5,.9,1.);\n' : '') + (D.murs ? '\n' + MOELLON : ''))
          .replace('#include <map_fragment>', [
            'int k=int(vC.a*100.+.5);if(k<87)k=k/10;vec3 c=vC.rgb*vC.rgb;vec2 p=vU;float px=max(length(dFdx(vP)),length(dFdy(vP)));kR=.92;kB=0.;kF=0.;float g=vb(p*1.7+vP.xz*.21)*.6+vb(p*6.3)*.4;',
            'if(k==0||k==8){float co=vb(vec2(p.x*5.3+vP.z*.3,p.y*.28))*.6+vb(vec2(p.x*17.,p.y*.7))*.4;c*=.90+.18*g;c*=mix(1.,.80+.34*co,.55);c*=mix(.80,1.,smoothstep(-.1,1.1,p.y+.5*vb(p*3.)));float gr=vb(p*61.)*.6+vb(p*127.)*.4,q=1.-smoothstep(.004,.022,px);c*=mix(1.,.90+.2*gr,q);kB=gr*.0016*q;}',
            (D.murs ? 'else if(k==1){vec4 mo=moellon(p,px);c=mo.rgb*1.05;kB=mo.a*.6;}' : '') + 'else if(k==1){float gr=vb(p*41.+vP.xz)*.6+vb(p*13.+vP.zx)*.4;c*=.62+.72*gr;c=mix(c,vec3(.16,.15,.12),smoothstep(.62,.82,vb(p*5.+vP.xz*2.))*.35);kB=gr*.004*(1.-smoothstep(.004,.03,px));}',
            'else if(k==2){float f=fract(p.x/.115),j=smoothstep(.0,.07,f)*smoothstep(1.,.93,f),q=1.-smoothstep(.01,.05,px);c*=mix(.90,.55+.45*j,q)*(.90+.18*vb(vec2(p.x*23.,p.y*1.6)));kB=j*.004*q;kR=.72;}',
            'else if(k==3){float r=vb(floor(vP.xz*.7)+floor(vP.y*.4)*3.1);vec3 v=normalize(vP-cameraPosition),n=normalize(vNo),rr=reflect(v,n);float fr=.05+.6*pow(1.-abs(dot(v,n)),3.);vec3 ci=mix(vec3(.10,.10,.09),vec3(.42,.56,.70),smoothstep(-.05,.25,rr.y));c=mix(c*(.35+.9*r),ci,fr+.10);kR=.16;}',
            'else if(k==4){c*=.92+.14*g;kR=.5;}',
            'else if(k==5){float f=fract(p.y/.21),q=1.-smoothstep(.03,.12,px);c*=mix(.90,mix(.60,1.04,smoothstep(.0,.16,f)),q)*(.94+.1*g);kB=(1.-abs(2.*f-1.))*.006*q;kR=.6;}',
            'else if(k==6){float f=fract(p.y/.095),q=1.-smoothstep(.012,.05,px);c*=mix(.86,.62+.42*sin(f*3.14159),q)*(.9+.18*g);kB=sin(f*3.14159)*.008*q;kR=.55;}',
            'else if(k==7){float f=abs(fract(p.x/1.4)-.5);c*=(.86+.2*g)*mix(1.,.82,smoothstep(.485,.497,f));kR=.95;}',
            'else if(k==88){vec2 o=(vP.xz-uO.xy)/uO.zw;vec3 oo=texture2D(tO,vec2(o.x,1.-o.y)).rgb;c=mix(c,oo,.72)*(.78+.12*vb(vP.xz*2.3));float pe=length(vNo.xz);if(' + (MT ? 'false' : 'pe>.06') + '){vec2 d=normalize(vNo.zx*vec2(1.,-1.));float f=dot(vP.xz,d)/.18,q=1.-smoothstep(.02,.09,px);kB=sin(f*6.283)*.010*q;c*=1.-.14*q*(.5-.5*sin(f*6.283));}kR=.78;}',
            'else if(k==92){c*=.50+.38*vb(vP.xz*7.+vP.y*5.);kR=.62;kF=1.;}',
            'else if(k==97){float f=fract(p.y/.13+.12*vb(vec2(p.x*6.,p.y))),q=1.-smoothstep(.012,.06,px);c*=mix(.86,mix(.60,1.05,smoothstep(0.,.22,f)),q)*(.80+.4*g);kB=f*.007*q;}',
            'else if(k==96){vec2 e=vec2(p.x*9.,p.y*1.5);float a=vb(e+vb(p*2.1)*1.6),b=vb(e*vec2(2.7,2.2)+7.),q=1.-smoothstep(.01,.07,px),f=smoothstep(.36,.60,a*.65+b*.35);c*=mix(.84,.50+.62*f,q)*(.80+.40*vb(p*1.1+vP.xz*.5));c=mix(c,vec3(.17,.20,.11),smoothstep(.60,.86,vb(vP.xz*1.7+vP.y*.45))*.38);kB=f*.014*q;kR=.95;}',
            (MT ? [
              'if(k==88){float pe=length(vNo.xz),ny=max(abs(vNo.y),.35);if(pe<=.06){mL=10.;mUv=vP.xz;}else{vec2 d=normalize(vNo.xz);mUv=vec2(dot(vP.xz,vec2(d.y,-d.x)),-dot(vP.xz,d)/ny);mL=pe<.17?7.:5.;float ro=smoothstep(1.12,1.35,c.r/max(c.g,.01))*smoothstep(1.02,1.2,c.g/max(c.b,.01))*(1.-smoothstep(.16,.30,dot(c,vec3(.3,.6,.1))));if(ro>.5)mL=6.;}}',
              'else if(k==0){mL=0.;mUv=p+vec2(vP.z*.13,0.);}else if(k==8){mL=10.;mUv=p;}else if(k==1){mL=1.;mUv=p;}else if(k==2){mL=11.;mUv=p.yx;}else if(k==5){mL=11.;mUv=p;}',
              'if(mL>=0.){int l=int(mL);vec3 st=vec3(mUv.x/uPas[l],-mUv.y/uPas[l],mL);vec3 tx=texture(tM,st).rgb;mR=texture(tMn,st);vec3 det=clamp(tx/max(uMoy[l],vec3(.02)),.35,2.2);',
              'if(k==1)c=tx*1.08*(.86+.28*vb(p*.7+vP.xz*.2));else if(mL==6.)c=mix(c*det,tx*(.8+.4*vb(vP.xz*.9)),.55);else c*=mix(vec3(1.),det,k==0?.75:1.);',
              'kR=(k==88&&mL<10.)?mix(mR.b,.5,.5):max(mR.b,.6);if(k!=3)kB=0.;}'].join('') : ''),
            'c*=mix(1.,k==3?.9:.62,uMouille*(k==92?.4:.8));kR=mix(kR,.45,uMouille*.7);if(uConf>.5)c=mix(c,k==88||(k==0&&vC.b>.985)?vec3(.12,.55,.28):vec3(.95,.62,.10),.5);diffuseColor.rgb=c;'].join('\n'))
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;')
          .replace('#include <normal_fragment_maps>', '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 gd=sign(de)*(dFdx(kB)*r1+dFdy(kB)*r2);normal=normalize(abs(de)*normal-gd);}' + (MT ? '\nif(mL>=0.){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a0=dFdx(mUv),a1=dFdy(mUv);vec3 qT=cross(q1,normal)*a0.x+cross(normal,q0)*a1.x,qB=cross(q1,normal)*a0.y+cross(normal,q0)*a1.y;float iv=inversesqrt(max(max(dot(qT,qT),dot(qB,qB)),1e-12));vec2 xy=(mR.rg*2.-1.)*clamp(1.-length(vViewPosition)/(mL==5.||mL==7.?190.:140.),.0,1.);normal=normalize(normal*sqrt(max(1.-dot(xy,xy),.1))+(qT*xy.x+qB*xy.y)*iv);}' : ''))
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nif(kF>.5){float tr=max(0.,-dot(normal,directionalLights[0].direction));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.25,.5)*directionalLights[0].color*tr*.10;}\n#endif');
      }; m.customProgramCacheKey = function () { return 'kwfx-voirie-bati' + (feuille ? 'f' : '') + (MT ? '-m' : ''); }; return m;
    }
    var bat = groupe('batiments'), mBat = null, mFeu = null, VB = null;
    if (D.volumes) {
      mBat = matBati(false); jeter.push(mBat); VB = lireVolumes(D); var gv = new T.BufferGeometry(), tr = volumesTriangles(T, VB); gv.setAttribute('position', new T.BufferAttribute(tr.P, 3)); gv.setAttribute('normal', new T.BufferAttribute(tr.N, 3, true)); gv.setAttribute('uv', new T.BufferAttribute(tr.U, 2)); gv.setAttribute('color', new T.BufferAttribute(tr.C, 4, true)); gv.setIndex(new T.BufferAttribute(tr.I, 1)); var mv0 = new T.Mesh(gv, mBat); mv0.castShadow = mv0.receiveShadow = true; mv0.userData.voirie = 'volume'; mv0.userData.faces = tr.F; bat.add(mv0); jeter.push(gv);
      if (q.facades) q.facades.children.slice().forEach(function (o) { var k = o.name.replace('facade-', ''), F = D.facades[k]; if (!F) return; o.material = mBat; o.castShadow = o.receiveShadow = true; o.userData.facade = k; bat.add(o); jeter.push(o.geometry); });
    } else { var mb = new T.MeshStandardMaterial({ color: 0xa79f8e, roughness: .95 }); jeter.push(mb);
      D.batiments.forEach(function (b) { var f = new T.Shape(b.p.map(function (p) { return new T.Vector2(p[0], -p[1]); })), g = new T.ExtrudeGeometry(f, { depth: b.h + 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, b.z - 1, 0); var m = new T.Mesh(g, mb); m.castShadow = m.receiveShadow = true; m.userData.bat = b; bat.add(m); jeter.push(g); }); }

    /* objets en instances, deux niveaux de détail */
    var CAL = { mat: 'eclairage', panneau: 'panneaux', barriere: 'mobilier', potelet: 'mobilier', abribus: 'mobilier', arret: 'mobilier', borne: 'mobilier', feu: 'feux', plaque: 'chaussee' }; ['eclairage', 'panneaux', 'mobilier', 'feux'].forEach(groupe);
    var modeles = {}, lots = [], mv = new T.Matrix4(), qv = new T.Quaternion(), up = new T.Vector3(0, 1, 0), un = new T.Vector3(1, 1, 1), lampes = [];
    if (q.mobilier) { q.mobilier.updateMatrixWorld(true); q.mobilier.children.forEach(function (o) { modeles[o.name] = o; }); }
    var parModele = {}; D.objets.forEach(function (o) { (parModele[o.modele] = parModele[o.modele] || []).push(o); });
    Object.keys(parModele).forEach(function (nom) {
      var L = parModele[nom], hm = { ocre: 6, gris: 8.15, 'gris-rue': 9.0, camera: 6, lanterne: 4.48 }[nom];
      var mats = L.map(function (o) { if (o.rue) { var oy = o.lot === 6 ? Z.hauteur(o.x, o.z) : o.y; if (oy == null) oy = o.y; o._p = [o.x, oy, o.z]; return new T.Matrix4().compose(new T.Vector3(o.x, oy, o.z), qv.setFromAxisAngle(up, Math.atan2(o.d[0], o.d[1])).clone(), new T.Vector3(1, o.ech || 1, 1)); } var i = Math.max(0, Math.min(n - 1, Math.round((o.s - Z.debut) / D.pas))), N = D.normale[i], sg = o.o > 0 ? 1 : -1, p = Z.point(o.s, o.o), dir = o.sens ? [N[1] * -o.sens, N[0] * o.sens] : [-N[0] * sg, -N[1] * sg]; /* face avant du modèle : +z */ qv.setFromAxisAngle(up, Math.atan2(dir[0], dir[1])); var ec = un.clone(); if (hm) ec.y = o.h / hm; if (o.taille) ec.y = o.taille[2] / 2.62; o._p = p; if (nom === 'pieton-velo') { p = [p[0] + dir[0] * .02, p[1], p[2] + dir[1] * .02]; } return new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), qv.clone(), ec); });
      [0, 1].forEach(function (niv) {
        var src = modeles[nom + (niv ? '_L1' : '')]; if (!src) return; var ms = []; src.traverse(function (o) { if (o.isMesh) ms.push(o); });
        ms.forEach(function (o) { var im = new T.InstancedMesh(o.geometry, o.material, L.length); im.castShadow = (!niv || nom !== 'barriere') && L[0].genre !== 'plaque'; im.receiveShadow = true; im.frustumCulled = false; im.userData.objets = L; im.userData.ids = []; G.getObjectByName(CAL[L[0].genre]).add(im); lots.push({ im: im, mats: mats, L: L, niv: niv }); if (o.material.name === 'lampe') { o.material.emissiveIntensity = 0; lampes.push(o.material); } });
      });
    });
    /* clôtures relevées : modèles Blender posés dans le repère de la zone */
    var clo = groupe('clotures'); if (q.clotures && D.clotures) q.clotures.children.slice().forEach(function (o) { var k = D.clotures[o.name]; if (!k) return; if (!mFeu) { mFeu = matBati(true); jeter.push(mFeu); } o.material = mFeu; o.castShadow = o.receiveShadow = true; o.userData.cloture = k; clo.add(o); jeter.push(o.geometry); });
    /* fissures et rapiéçages : rubans et pièces posés sur le vrai sol, tracé lu sur photo redressée ; bords dentelés : niveau C */
    (function () {
      var L = D.degradations || [], P = [], C = [], F = [], J = []; if (!L.length) return;
      function som(x, z, h, c) { P.push(x, (Z.hauteur(x, z) || 0) + h, z); C.push(c[0], c[1], c[2]); return P.length / 3 - 1; }
      L.forEach(function (g, id) {
        if (g.genre === 'rapiecage') {
          var n = g.p.length, cx = 0, cz = 0, c = [.62, .62, .64], a, b, k, j; g.p.forEach(function (p) { cx += p[0] / n; cz += p[1] / n; }); var m = som(cx, cz, .006, c), an = [];
          for (k = 0; k < n; k++) { a = g.p[k]; b = g.p[(k + 1) % n]; for (j = 0; j < 4; j++) an.push([mix(a[0], b[0], j / 4), mix(a[1], b[1], j / 4)]); }
          var i1 = an.map(function (p) { return som(mix(cx, p[0], .5), mix(cz, p[1], .5), .006, c); }), i2 = an.map(function (p) { return som(mix(cx, p[0], .965), mix(cz, p[1], .965), .006, c); }), i3 = an.map(function (p) { return som(p[0], p[1], .005, [.10, .10, .10]); }), N = an.length;
          for (k = 0; k < N; k++) { j = (k + 1) % N; J.push(m, i1[k], i1[j], i1[k], i2[k], i2[j], i1[k], i2[j], i1[j], i2[k], i3[k], i3[j], i2[k], i3[j], i2[j]); for (a = 0; a < 5; a++) F.push(id); } return;
        }
        var u = 0, av = null; for (var s = 1; s < g.p.length; s++) { var p = g.p[s - 1], q2 = g.p[s], l = Math.hypot(q2[0] - p[0], q2[1] - p[1]), nx = -(q2[1] - p[1]) / l, nz = (q2[0] - p[0]) / l, m2 = Math.max(1, Math.ceil(l / .06)); for (var e = s === 1 ? 0 : 1; e <= m2; e++) { u++; var x = mix(p[0], q2[0], e / m2), z = mix(p[1], q2[1], e / m2), d = .012 * Math.sin(u * 2.39996) + .008 * Math.sin(u * 5.1), w = g.l * (.45 + .75 * ((u * .618034) % 1)), i0 = som(x + nx * (d - w / 2), z + nz * (d - w / 2), .004, [.07, .07, .07]); som(x + nx * (d + w / 2), z + nz * (d + w / 2), .004, [.07, .07, .07]); if (av != null) { J.push(av, i0, av + 1, av + 1, i0, i0 + 1); F.push(id, id); } av = i0; } }
      });
      var gd = new T.BufferGeometry(); gd.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gd.setAttribute('color', new T.Float32BufferAttribute(C, 3)); gd.setAttribute('normal', new T.Float32BufferAttribute(P.map(function (v, i) { return i % 3 === 1 ? 1 : 0; }), 3)); gd.setAttribute('uv', new T.Float32BufferAttribute(P.reduce(function (U2, v, i) { if (i % 3 !== 1) U2.push(v * .97); return U2; }, []), 2)); gd.setIndex(J);
      var md = new T.MeshStandardMaterial({ vertexColors: true, map: I.enrobe || null, roughness: .95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), o = new T.Mesh(gd, md); o.receiveShadow = true; o.userData.voirie = 'degradation'; o.userData.faces = F; chaussee.add(o); jeter.push(gd, md);
    })();
    /* palmiers : houppiers en instances à deux niveaux, troncs placés un par un ; hauteur, houppier et (quand le laser le voit) pied mesurés */
    var pal = groupe('palmiers'), LP = D.palmiers ? D.palmiers.liste : [];
    if (q.palmiers && LP.length) {
      mFeu = matBati(true); jeter.push(mFeu); var mp = {}; q.palmiers.children.slice().forEach(function (o) { mp[o.name] = o; }); var BA = { coco: 1.5, eventail: 1, royal: 2.3, dattier: 1.3, petit: .8 }, parE = {};
      LP.forEach(function (p, i) { p.genre = 'palmier'; p._p = [p.tx, p.y + p.h - BA[p.e], p.tz]; var n = p.e === 'coco' && p.h > 7 ? 'coco-vent' : p.e; (parE[n] = parE[n] || []).push(p); p._i = i;
        p.nom = D.palmiers.noms[p.e]; p.dims = 'hauteur ' + p.h.toFixed(1).replace('.', ',') + ' m ; houppier ' + (2 * p.r).toFixed(1).replace('.', ',') + ' m de large'; p.confiance = 'A'; p.precision = 'cime ± 0,5 m ; ' + (p.pied ? 'pied et penchant ± 0,5 m (' + p.pied + ' échos du tronc)' : 'pied non vu par le laser, dessiné sous la cime (± 2 m)'); p.date = D.palmiers.date; p.source = D.palmiers.source; p.methode = 'Cime isolée dans le nuage, reconnue sur une photo recalée ; nombre et dessin des palmes : niveau C'; });
      Object.keys(parE).forEach(function (n) { var L = parE[n], mats = L.map(function (p) { var e = Math.max(.72, Math.min(1.2, p.r / 2.7)); qv.setFromAxisAngle(up, n === 'coco-vent' ? .7 * (((p._i * .618034) % 1) - .5) : p._i * 2.39996); return new T.Matrix4().compose(new T.Vector3(p._p[0], p._p[1], p._p[2]), qv, new T.Vector3(e, e * (.92 + .16 * ((p._i * .381966) % 1)), e)); });
        [0, 1].forEach(function (niv) { var o = mp['houppier-' + n + (niv ? '_L1' : '')]; if (!o) return; o.updateMatrix(); var g = o.geometry.clone(), im; jeter.push(g); im = new T.InstancedMesh(g, mFeu, L.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.objets = L; im.userData.ids = []; pal.add(im); lots.push({ im: im, mats: mats.map(function (m) { return m.clone().multiply(o.matrix); }), L: L, niv: niv }); }); });
      var tp = mp.troncs; if (tp) { tp.material = mFeu; tp.castShadow = tp.receiveShadow = true; tp.userData.voirie = 'tronc'; pal.add(tp); jeter.push(tp.geometry); }
    }
    /* arbres : tronc et branches qui rejoignent les vrais points de feuillage, vacoas en instances ; les rameaux sont posés plus bas avec le nuage */
    var LA = D.arbres ? D.arbres.liste : [], bois = groupe('arbres'), SA = D.arbres || {};
    LA.forEach(function (a, i) { var f1 = function (v) { return v.toFixed(1).replace('.', ','); }; a.genre = 'arbre'; a._i = i; a._p = [a.x, a.y + a.h * .6, a.z]; a.nom = SA.noms[a.g]; a.confiance = 'A'; a.date = SA.date; a.source = SA.source;
      a.dims = 'hauteur ' + f1(a.h) + ' m ; houppier ' + f1(2 * a.r) + ' m de large' + (a.base ? ', à partir de ' + f1(a.base) + ' m du sol' : '');
      a.precision = 'cime et largeur ± 0,5 m ; ' + (a.cache ? 'pied caché par un bâtiment, non dessiné' : a.pied ? 'pied ± 0,5 m (tronc vu par le laser)' : a.depl ? 'pied non vu : dessiné au bord de la chaussée la plus proche, sous le houppier' : 'pied non vu par le laser, dessiné sous le houppier');
      a.methode = a.g === 'vacoa' ? 'Houppier isolé dans le nuage, reconnu sur une photo recalée' + (a.groupe > 1 ? ' ; bouquet de ' + a.groupe + ' pieds, partage estimé' : '') + ' ; racines, branches et feuilles : niveau C' : 'Houppier isolé dans le nuage' + (a.g === 'feuillu' ? '' : ', famille reconnue sur une photo recalée') + ' ; feuillage posé sur les points du laser, complété par-dessous ; tronc, branches et dessin des feuilles : niveau C'; });
    if (q.arbres && LA.length) {
      if (!mFeu) { mFeu = matBati(true); jeter.push(mFeu); } var ma = {}; q.arbres.children.slice().forEach(function (o) { if (o.name.indexOf('vacoa-') === 0) { ma[o.name] = o; return; } if (!o.geometry.attributes.normal) o.geometry.setAttribute('normal', new T.BufferAttribute(normales(o.geometry), 3)); o.material = mBat || mFeu; o.castShadow = o.receiveShadow = true; o.userData.voirie = 'bois'; bois.add(o); jeter.push(o.geometry); });
      /* a.oter : un faux arbre relevé (un mât pris pour un arbre), ni bois ni feuilles (1er janv. 2027) */
      var OT = LA.filter(function (a) { return a.oter; }); if (OT.length) bois.children.forEach(function (o) { var g = o.geometry, P = g.attributes.position, J = g.index, w = new T.Vector3(), N = [], i, k; if (!J) return; o.updateMatrix(); for (i = 0; i < J.count; i += 3) { k = J.getX(i); w.fromBufferAttribute(P, k).applyMatrix4(o.matrix); var ote = OT.some(function (a) { var d = Math.hypot(w.x - a.x, w.z - a.z); return d < a.r + 1 && !LA.some(function (b) { return !b.oter && Math.hypot(w.x - b.x, w.z - b.z) < d; }); }); if (!ote) N.push(k, J.getX(i + 1), J.getX(i + 2)); } if (N.length < J.count) g.setIndex(N); });
      [0, 1].forEach(function (va) { var L = LA.filter(function (a) { return a.g === 'vacoa' && (a._i % 2) === va; }), mats = L.map(function (a) { qv.setFromAxisAngle(up, a._i * 2.39996); return new T.Matrix4().compose(new T.Vector3(a.x, a.y, a.z), qv, new T.Vector3(a.r / 2.2, a.h / 5, a.r / 2.2)); }); if (!L.length) return;
        [0, 1].forEach(function (niv) { var o = ma['vacoa-' + va + (niv ? '_L1' : '')]; if (!o) return; o.updateMatrix(); var im = new T.InstancedMesh(o.geometry, mFeu, L.length); jeter.push(o.geometry); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.objets = L; im.userData.ids = []; bois.add(im); lots.push({ im: im, mats: mats.map(function (m) { return m.clone().multiply(o.matrix); }), L: L, niv: niv }); }); });
    }
    var touffes = 0, dernier = null, loinB = [28, 55, 90][ql], loinM = [140, 220, 400][ql];
    function maj(cam, t) {
      if (t != null) U.uT.value = t; var c = cam.position; U.uOeil.value.copy(c); if (dernier && dernier.distanceTo(c) < 1.5) return; dernier = c.clone(); var np = 0; Object.keys(carres).forEach(function (k) { var q = carres[k], d = Math.hypot(q.x - c.x, q.z - c.z), y = d < PORTEE + 5 && c.y < 16; if (y && !q.im) pousser(q); if (q.im) { q.im.visible = y; if (y) np += q.im.count; } }); touffes = np;
      lots.forEach(function (l) { var k = 0; l.im.userData.ids.length = 0; for (var i = 0; i < l.L.length; i++) { var p = l.L[i]._p, d = Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z); if ((d < loinB) === (l.niv === 0) && d < loinM * (l.L[i].genre === 'barriere' ? .6 : l.L[i].genre === 'plaque' ? .35 : 2)) { l.im.setMatrixAt(k, l.mats[i]); l.im.userData.ids[k++] = i; } } l.im.count = k; l.im.instanceMatrix.needsUpdate = true; l.im.boundingSphere = null; });
    }

    /* sens de circulation : flèches de lecture posées au-dessus des voies (aide de lecture, pas un marquage réel) */
    var gs = groupe('sens'), fg = new T.ShapeGeometry(new T.Shape([[-1.2, -.18], [.3, -.18], [.3, -.6], [1.4, 0], [.3, .6], [.3, .18], [-1.2, .18]].map(function (p) { return new T.Vector2(p[0], p[1]); }))); fg.rotateX(-Math.PI / 2); jeter.push(fg);
    D.sens.forEach(function (v, i) { var m = new T.MeshBasicMaterial({ color: i ? 0x35c0ff : 0xffb020, transparent: true, opacity: .88 }), N = Math.floor((Z.fin - Z.debut) / 20), im = new T.InstancedMesh(fg, m, N); for (var k = 0; k < N; k++) { var s = Z.debut + 10 + k * 20, p = Z.point(s, ligne(v.o, s)), nn = D.normale[Math.round((s - Z.debut) / D.pas)]; qv.setFromAxisAngle(up, Math.atan2(-(nn[0] * v.sens), -nn[1] * v.sens)); mv.compose(new T.Vector3(p[0], p[1] + .35, p[2]), qv, un); im.setMatrixAt(k, mv); } im.userData.sens = v; gs.add(im); jeter.push(m); });
    if (Z.sols) (D.sens_rues || []).forEach(function (v) { var m = new T.MeshBasicMaterial({ color: 0x7ee08a, transparent: true, opacity: .9 }), Q = [], B = Z.sols.bas, i, t, L; for (i = 1; i < v.p.length; i++) { var a = v.p[i - 1], b = v.p[i]; L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (t = 5; t < L; t += 14) Q.push([mix(a[0], b[0], t / L), mix(a[1], b[1], t / L), (b[0] - a[0]) / L, (b[1] - a[1]) / L]); } var im = new T.InstancedMesh(fg, m, Q.length); Q.forEach(function (p, k) { var best = 1e9, y = 0; for (var j = 0; j < B.n; j++) { var d = Math.pow(B.P[j * 3] - p[0], 2) + Math.pow(B.P[j * 3 + 2] - p[1], 2); if (d < best) { best = d; y = B.P[j * 3 + 1]; } } mv.compose(new T.Vector3(p[0], y + .35, p[1]), qv.setFromAxisAngle(up, Math.atan2(-p[3], p[2])), un); im.setMatrixAt(k, mv); }); im.frustumCulled = false; im.userData.sens = v; gs.add(im); jeter.push(m); });
    gs.visible = false;

    /* nuage de points et carte des écarts ; feuillage : un point laser = une touffe */
    var gn = groupe('nuage'), ge = groupe('ecarts'), gf = groupe('feuillage'); gn.visible = ge.visible = false;
    if (q.nuage) {
      var N = q.nuage, nuageDe = function (A, taille, coul) { var p = points(A), c = A.c ? new Uint8Array(octets(A.c)) : null, n0 = A.n, P = new Float32Array(p.length), C = new Float32Array(p.length), e = A.e ? new Int8Array(octets(A.e)) : null, col = new T.Color(); for (var i = 0; i < A.n; i++) { P[i * 3] = p[i * 3] / 100; P[i * 3 + 1] = p[i * 3 + 1] / 100 + .01; P[i * 3 + 2] = p[i * 3 + 2] / 100; if (coul) coul(e[i] / 500, col); else col.setRGB(c[i] / 255, c[n0 + i] / 255, c[2 * n0 + i] / 255, T.SRGBColorSpace); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; } var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); var m = new T.PointsMaterial({ size: taille, vertexColors: true, sizeAttenuation: true, toneMapped: !coul }); jeter.push(g, m); return new T.Points(g, m); };
      if (N.chaussee) { gn.add(nuageDe(N.chaussee, .09)); ge.add(nuageDe(N.chaussee, .3, couleurEcart)); } gn.add(nuageDe(N.decor, .14)); if (N.rues) ge.add(nuageDe(N.rues, .3, couleurEcart));
      /* rameaux : un par point de feuillage, dessin rendu dans Blender (atlas de 8 cases), teinte de l'orthophoto, lumière d'après la place dans le houppier */
      if (N.arbres && I.rameaux && LA.length) (function () {
        var A = N.arbres, p = points(A), c = new Uint8Array(octets(A.c)), ia = new Uint8Array(octets(A.a)), K = ['figuier', 'flamboyant', 'filao', 'large', 'laurier', 'leger', 'feuillu'], TA = [1.2, 1.35, 1.45, 1.3, 1.0, 1.4, 1.25], carr = {}, v = 0, i, tx = I.rameaux; tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
        for (i = 0; i < A.n; i++) { v = (v + (ia[i] | ia[A.n + i] << 8)) << 16 >> 16; var cl = Math.floor(p[i * 3] / 5000) + ',' + Math.floor(p[i * 3 + 2] / 5000); (carr[cl] = carr[cl] || []); if (!LA[v] || !LA[v].oter) carr[cl].push(i, v); }
        var UL = { uProche: { value: 1 } }, tete = 'attribute vec4 aN;attribute vec2 aG;varying float vOm;\n', pose = '#include <begin_vertex>\n{vec3 ce=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float di=distance(ce,uOeil),rk=fract(aG.y*7.31),lo=smoothstep(45.,170.,di);transformed*=(1.+.75*lo)*step(rk,1.-.62*lo);float w=sin(uT*1.7+ce.x*.35+ce.z*.27)+.5*sin(uT*3.1+ce.x*1.3);transformed+=vec3(.022,.0,.016)*w*(position.y+.5);}\n';
        var patch = function (s, om) { Object.assign(s.uniforms, { uT: U.uT, uOeil: U.uOeil }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec3 uOeil;' + tete).replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=vec2((uv.x*.97+.015+aG.x)/8.,uv.y);\n#endif\nvOm=aN.w;').replace('#include <begin_vertex>', pose); };
        var mf = new T.MeshStandardMaterial({ roughness: .92, envMapIntensity: .22, side: T.DoubleSide, alphaTest: .42, map: tx }); mf.onBeforeCompile = function (s) { patch(s); s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalize(normalMatrix*aN.xyz);');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOm;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.34,1.08,vOm);')
            .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{float tr=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.)*.35+max(0.,-dot(normal,directionalLights[0].direction))*.16;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.3,.45)*directionalLights[0].color*tr*vOm*.5;}\n#endif'); };
        var mo = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx, alphaTest: .42, side: T.DoubleSide }); mo.onBeforeCompile = function (s) { patch(s); }; jeter.push(mf, mo);
        var eu = new T.Euler(), cc = new T.Color(), n3 = new T.Vector3(), part = [.5, .8, 1][ql];
        Object.keys(carr).forEach(function (cl) { var Q = carr[cl], n = Q.length / 2, m = Math.floor(n * part), g = new T.PlaneGeometry(1, 1), im = new T.InstancedMesh(g, mf, m), AN = new Float32Array(m * 4), AG = new Float32Array(m * 2);
          for (var k = 0; k < m; k++) { var j = Math.floor(k / part), id = Q[j * 2], a = LA[Q[j * 2 + 1]], gi = Math.max(0, K.indexOf((SA.feuille || {})[a.g] || a.g)), x = p[id * 3] / 100, y = p[id * 3 + 1] / 100, z = p[id * 3 + 2] / 100, e = Math.max(.3, (a.h - a.base) / 2), yc = a.y + a.base + e * .7, dx = (x - a.x) / a.r, dy = (y - yc) / e, dz = (z - a.z) / a.r, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
            n3.set(dx / l, dy / l + .25, dz / l).normalize(); AN[k * 4] = n3.x; AN[k * 4 + 1] = n3.y; AN[k * 4 + 2] = n3.z; AN[k * 4 + 3] = Math.max(0, Math.min(1, .15 + .45 * Math.min(1.1, l) + .32 * Math.max(-1, Math.min(1, dy)))); var h1 = (id * .6180339) % 1, h2 = (id * .7548777) % 1, h3 = (id * .5698403) % 1; AG[k * 2] = gi; AG[k * 2 + 1] = h1;
            if (gi === 2) eu.set(0, h1 * 6.283, (h2 - .5) * .5); else if (gi === 1) eu.set(-1.15 - .5 * h2, h1 * 6.283, (h3 - .5) * .5); else eu.set(-.35 - .95 * h2 * (dy > -.2 ? 1 : .3), h1 * 6.283, (h3 - .5) * 1.4); qv.setFromEuler(eu); var fin = a.r > 1.2 ? 1 : .8, t5 = TA[gi] * fin * (.85 + .4 * h3); mv.compose(new T.Vector3(x, y, z), qv, new T.Vector3(t5, t5, t5)); im.setMatrixAt(k, mv);
            var R0 = c[id], G0 = c[A.n + id], B0 = c[2 * A.n + id], li = (R0 * .3 + G0 * .59 + B0 * .11) / 255, sat = Math.max(.35, Math.min(1, li * 1.5)), v0 = .80 + .3 * h2; cc.setRGB(Math.min(1, (.34 * sat + .33 * R0 / 255) * v0), Math.min(1, (.45 * sat + .33 * G0 / 255) * v0), Math.min(1, (.12 * sat + .06 * B0 / 255) * v0), T.SRGBColorSpace); im.setColorAt(k, cc); }
          g.setAttribute('aN', new T.InstancedBufferAttribute(AN, 4)); g.setAttribute('aG', new T.InstancedBufferAttribute(AG, 2)); im.customDepthMaterial = mo; im.castShadow = ql > 0; im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 2; gf.add(im); jeter.push(g); });
      })();
      var rameauSeul = function () { if (!I.rameaux) return touffe(T); var t = I.rameaux.clone(); t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / 8, 1); t.offset.set(6 / 8, 0); t.needsUpdate = true; jeter.push(t); return t; };
      [N.feuillage, N.feuillage2, N.buissons].forEach(function (A) { if (!A) return; var p5 = points(A), c5 = new Uint8Array(octets(A.c)), nf = Math.floor(A.n * [.45, .8, 1][ql]), fe = new T.PlaneGeometry(1, 1), mf = new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide, alphaTest: .42, map: rameauSeul() }), im = new T.InstancedMesh(fe, mf, nf), eu = new T.Euler(), cc = new T.Color(); jeter.push(fe, mf);
      for (var i = 0; i < nf; i++) { var j5 = Math.floor(i * A.n / nf), w5 = i * 2.39996; eu.set(-.6 + .9 * Math.sin(i * 1.7), w5, .5 * Math.sin(i * 3.1)); qv.setFromEuler(eu); var t5 = (A === N.buissons ? .34 : 1) * (1.05 + .6 * Math.abs(Math.sin(i * 7.3))); mv.compose(new T.Vector3(p5[j5 * 3] / 100, p5[j5 * 3 + 1] / 100, p5[j5 * 3 + 2] / 100), qv, new T.Vector3(t5, t5, t5)); im.setMatrixAt(i, mv); var gr = c5[A.n + j5] / 255; cc.setRGB(.16 + .30 * gr, .24 + .36 * gr, .08 + .12 * gr, T.SRGBColorSpace); im.setColorAt(i, cc); } im.castShadow = ql > 0; im.receiveShadow = true; gf.add(im); });
    }
    function regler(r) { if (r.mouille != null) U.uMouille.value = r.mouille; if (r.eau != null) U.uEau.value = r.eau; if (r.pluie != null) U.uPluie.value = r.pluie; if (r.marques != null) U.uMarques.value = r.marques ? 1 : 0; if (r.ortho != null) U.uOrthoMel.value = r.ortho; if (r.loin != null) U.uLoin.value = r.loin ? 1 : 0; if (r.nuit != null) lampes.forEach(function (m) { m.emissiveIntensity = r.nuit * 14; }); }
    function calque(nom, oui) { if (nom === 'feuillage') bois.visible = !!oui; if (nom === 'marquages') { regler({ marques: oui }); return; } if (nom === 'confiance') { U.uConf.value = oui ? 1 : 0; return; } if (calques[nom]) calques[nom].visible = !!oui; }
    /* un arbre se touche par son houppier (ellipsoïde mesuré) ou par son bois */
    function arbreTouche(ray, dmax, pb) { if (!calques.arbres.visible) return null; var b = null, bd = dmax == null ? 1e9 : dmax, o = ray.ray.origin, d = ray.ray.direction; if (pb) { bd = 1e9; LA.forEach(function (a) { var e = Math.hypot(a.x - pb.x, a.z - pb.z) / a.r; if (!a.cache && e < bd) { bd = e; b = a; } }); return b && Object.assign({ point: pb }, b); }
      LA.forEach(function (a) { if (a.g === 'vacoa') return; var ry = (a.h - a.base) / 2, r = a.r * .8, ex = (o.x - a.x) / r, ey = (o.y - a.y - a.base - ry) / ry, ez = (o.z - a.z) / r, dx = d.x / r, dy = d.y / ry, dz = d.z / r, A = dx * dx + dy * dy + dz * dz, B = ex * dx + ey * dy + ez * dz, C = ex * ex + ey * ey + ez * ez - 1, D2 = B * B - A * C; if (C < 0 || D2 < 0) return; var t = (-B - Math.sqrt(D2)) / A; if (t > 0 && t < bd) { bd = t; b = a; } }); return b && Object.assign({ point: o.clone().addScaledVector(d, bd) }, b); }
    function fiche(ray) {
      var hits = ray.intersectObjects([calques.chaussee, calques.rues, calques.feux, calques.abords, calques.eclairage, calques.panneaux, calques.mobilier, calques.clotures, calques.batiments, calques.palmiers, calques.arbres, calques.sens].filter(function (g) { return g.visible; }), true); if (!hits.length) return null; var t = hits[0], o = t.object, x = Z.sonde(t.point.x, t.point.z), ab = arbreTouche(ray, t.distance, o.userData.voirie === 'bois' ? t.point : null); if (ab) return ab;
      if (o.userData.objets) return Object.assign({ point: t.point }, o.userData.objets[o.userData.ids[t.instanceId]]); if (o.userData.sens) return Object.assign({ point: t.point, genre: 'sens' }, o.userData.sens, { nom: 'Sens : ' + o.userData.sens.nom + ', vers ' + o.userData.sens.vers });
      if (o.userData.cloture) return Object.assign({ point: t.point, genre: 'cloture' }, o.userData.cloture); if (o.userData.voirie === 'degradation') return Object.assign({ point: t.point }, D.degradations[o.userData.faces[t.faceIndex]]);
      if (o.userData.voirie === 'tronc') { var pb = null, pd = 1e9; LP.forEach(function (p) { var k = Math.max(0, Math.min(1, (t.point.y - p.y) / (p.h - 1.5))), d = Math.hypot(mix(p.x, p.tx, k) - t.point.x, mix(p.z, p.tz, k) - t.point.z); if (d < pd) { pd = d; pb = p; } }); return Object.assign({ point: t.point }, pb); }
      if (o.userData.facade) { var fa = D.facades[o.userData.facade]; return { point: t.point, genre: 'facade', nom: fa.nom, dims: 'façade de ' + fa.l.toFixed(1).replace('.', ',') + ' m ; ' + fa.ouvertures + ' ouvertures relevées ; ici à ' + (t.point.y - fa.sol).toFixed(1).replace('.', ',') + ' m du sol', source: 'Mur et hauteur : IGN LiDAR HD ; ouvertures : Panoramax (' + fa.vues + '), Licence Ouverte 2.0', date: '2023 et 2025-2026', methode: (fa.mur === 'A' ? 'Mur placé sur ' + fa.echos + ' échos du laser' : 'Mur placé sur le bord du toit') + ' ; ouvertures lues sur une photo redressée à l’échelle ; menuiseries, volets et profondeurs : niveau C', precision: 'ouvertures : ' + fa.lu, confiance: fa.confiance }; }
      if (o.userData.voirie === 'volume') { var vi = o.userData.faces[t.faceIndex], vo = VB[vi], bid = vo.i < 0 ? null : D.volumes.ids[vo.i], nf = Object.keys(D.facades).filter(function (k) { return D.facades[k].bat === bid; })[0], ct = D.controle.toits; return { point: t.point, genre: 'batiment', nom: nf ? D.facades[nf].nom.split(',')[0] : 'Bâtiment, façades non relevées', dims: 'altitude ici ' + (t.point.y + (D.base || 0)).toFixed(2).replace('.', ',') + ' m', source: 'IGN LiDAR HD (vol du 14/08 au 14/09/2023)' + (bid ? ' ; BD TOPO ' + bid : ''), date: '2023', methode: 'Pan de toit : plan ajusté sur les points ; teinte du toit : BD ORTHO ; couleur des murs non relevés : neutre, à relever', precision: 'toits : écart médian ' + (ct.median * 100).toFixed(1).replace('.', ',') + ' cm, 95 % sous ' + Math.round(ct.p95 * 100) + ' cm', confiance: 'A' }; }
      if (o.userData.bat) return { point: t.point, genre: 'batiment', nom: 'Bâtiment (enveloppe)', dims: 'hauteur ' + o.userData.bat.h.toFixed(1) + ' m', source: 'IGN BD TOPO, ' + o.userData.bat.id, date: '2026', methode: 'Emprise et hauteur de la base ; façade non modélisée', precision: '± ' + (o.userData.bat.prec || 2.5) + ' m', confiance: 'B' };
      if (o.userData.voirie === 'rue') { var lr = Z.lieu(t.point.x, t.point.z), ru = lr && lr.rue; if (lr && lr.marquage) return Object.assign({ point: t.point }, lr.marquage, ru ? { ou: ru.nom } : {}); if (ru) return Object.assign({ point: t.point }, ru, { dims: 'surface relevée ' + ru.aire + ' m² ; altitude ici ' + (t.point.y + (D.base || 0)).toFixed(2).replace('.', ',') + ' m' }); }
      if (o.userData.voirie === 'bordure-rue') { var e = o.userData.aretes[Math.floor(t.faceIndex / 4)], he = Math.round(((e[3] - e[2]) + (e[7] - e[6])) * 50); return { point: t.point, genre: 'bordure', nom: he > 35 ? 'Bord de jardinière ou muret' : 'Bordure de trottoir', dims: 'hauteur mesurée ' + he + ' cm ; largeur 15 cm : niveau C', source: 'IGN LiDAR HD (vol du 14/08 au 14/09/2023)', date: '2023', methode: 'Écart entre les points sol des deux côtés', precision: '± 0,2 m en plan, ± 3 cm en hauteur', confiance: 'A' }; }
      if (o.userData.voirie === 'trottoir') { var tr = D.trottoirs[o.userData.lieux[t.faceIndex]], tm = D.controle[tr.sol === 10 || tr.sol === 15 || tr.sol > 20 ? 'trottoirs_temoin' : 'sols_plantes_temoin']; return Object.assign({ point: t.point }, tr, { dims: 'surface relevée ' + String(tr.aire).replace('.', ',') + ' m² ; altitude ici ' + (t.point.y + (D.base || 0)).toFixed(2).replace('.', ',') + ' m (écart médian ' + (tm.median * 100).toFixed(1).replace('.', ',') + ' cm)' }); }
      if (o.userData.voirie === 'mur-mer') { var MU = o.userData.mur, bm = null, dm = 1e9; MU.p.forEach(function (a) { var d = Math.hypot(a[0] - t.point.x, a[1] - t.point.z); if (d < dm) { dm = d; bm = a; } }); return Object.assign({ point: t.point, genre: 'mur' }, MU, { dims: (D.murs ? 'hauteur côté route ' : 'hauteur côté promenade ') + Math.round((bm[4] - bm[5]) * 100) + ' cm ; épaisseur ' + Math.round(bm[6] * 100) + ' cm' }); }
      if (o.userData.voirie === 'haut') return { point: t.point, genre: 'abords', nom: 'Sol non relevé', dims: 'altitude ' + (t.point.y + (D.base || 0)).toFixed(2).replace('.', ',') + ' m ; nature du sol à relever', source: 'IGN LiDAR HD ; aspect : BD ORTHO', date: '2023 et 2025', methode: 'Surface posée sur les points sol, habillée par l’orthophoto', precision: '± 3 cm en hauteur', confiance: 'A' };
      if (!x) return { point: t.point, genre: 'terrain', nom: 'Terrain', source: 'IGN LiDAR HD, MNT', confiance: 'A' }; if (o.userData.voirie === 'chaussee' || o.userData.voirie === 'abords') { var m = x.surface === 'chaussee' ? Z.marquage(x.s, x.o) : null; if (m) return Object.assign({ point: t.point }, m, { sSonde: x.s, oSonde: x.o }); }
      var c = Z.coupe(x.s), cote = x.o > 0 ? 'nord' : 'sud', LI = 'IGN LiDAR HD (vol du 14/08 au 14/09/2023)';
      if (o.userData.voirie === 'bordure') return { point: t.point, genre: 'bordure', nom: 'Bordure de trottoir', dims: c[cote].mesure ? 'hauteur mesurée ' + Math.round(c[cote].h * 100) + ' cm' : 'pas de marche mesurée ici', source: LI, date: '2023', methode: c[cote].mesure ? 'Marche entre points sol de part et d’autre' : 'Bord interpolé entre deux mesures ou lu sur orthophoto', precision: c[cote].mesure ? '± 0,2 m en plan, ± 3 cm en hauteur' : '± 0,5 m', confiance: c[cote].mesure ? 'A' : 'B' };
      if (o.userData.voirie === 'muret') return { point: t.point, genre: 'muret', nom: 'Muret', dims: 'hauteur ' + Math.round((D.bords[cote].mur[Math.round((x.s - Z.debut) / D.pas)] || 0) * 100) + ' cm ; épaisseur : niveau C', source: LI, date: '2023', methode: 'Hauteur prise sur les points sol', precision: '± 0,1 m', confiance: 'A' };
      return { point: t.point, genre: x.surface === 'chaussee' ? 'chaussee' : 'abords', nom: x.surface === 'chaussee' ? 'Chaussée, enrobé' : 'Trottoir et abords', dims: x.surface === 'chaussee' ? 'largeur ' + c.largeur.toFixed(2).replace('.', ',') + ' m ; pente ' + (Z.pente(x.s) * 100).toFixed(1).replace('.', ',') + ' %' : 'altitude ' + t.point.y.toFixed(2) + ' m', source: LI + ' ; teinte : BD ORTHO et Panoramax', date: '2023', methode: 'Surface moyennée sur les points sol ; grain et usure du bitume : niveau C', precision: 'altitude : écart médian ' + (D.controle.chaussee_temoin.median * 100).toFixed(1) + ' cm', confiance: 'A' };
    }
    return { version: VERSION, groupe: G, calques: calques, calque: calque, niveauC: function (oui) { U.uC.value = oui ? 1 : 0; calques.mobilier.children.forEach(function (o) { if (o.userData.objets && o.userData.objets[0].genre === 'barriere') o.visible = !!oui; }); calques.batiments.children.forEach(function (o) { if (o.userData.facade && D.facades[o.userData.facade].confiance === 'C') o.visible = !!oui; }); }, regler: regler, maj: maj, fiche: fiche, uniforms: U, etat: function () { var ca = 0; lots.forEach(function (l) { ca += l.im.count; }); return { actif: true, version: VERSION, tuiles: nt, tuilesRues: nr, touffes: touffes, trottoirs: (D.trottoirs || []).length, volumes: VB ? VB.length : 0, facades: bat.children.filter(function (o) { return o.userData.facade; }).length, palmiers: LP.length, arbres: LA.length, clotures: clo.children.length, degradations: (D.degradations || []).length, instances: ca, lampes: D.objets.filter(function (o) { return o.genre === 'mat' && o.modele !== 'camera'; }).length }; }, liberer: function () { q.scene.remove(G); jeter.forEach(function (o) { o.dispose && o.dispose(); }); } };
  }
  function couleurEcart(e, c) { var a = Math.min(1, Math.abs(e) / .1); if (a < .5) c.setRGB(mix(.05, .9, a * 2), mix(.62, .8, a * 2), mix(.3, .1, a * 2)); else c.setRGB(.95, mix(.8, .1, a * 2 - 1), .06); return c; }
  function touffe(T) { var c = global.document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); for (var i = 0; i < 46; i++) { var a = i * 2.39996, r = 52 * Math.sqrt((i + .5) / 46), v = 150 + (i * 37) % 100; x.save(); x.translate(64 + r * Math.cos(a), 64 + r * Math.sin(a)); x.rotate(a * 1.7); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.beginPath(); x.ellipse(0, 0, 10, 4.6, 0, 0, 7); x.fill(); x.restore(); } var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

  /* ---- v1.8 : les ouvrages d'art. Premier : le viaduc des Trois-Bassins (route des Tamarins) ----
     zone.type === 'viaduc' : repère (s le long du tablier, t en travers, y altitude moins la base), cotes mesurées au LiDAR ou lues dans l'article AFGC de 2008 */
  var LASER = 'IGN LiDAR HD (Licence Ouverte)', PLANS = 'article AFGC / IABSE 2008 (Charlon, Bonnefous, Frappart)';
  function fr(v, n) { return v.toFixed(n == null ? 1 : n).replace('.', ','); }
  function lireViaduc(D) {
    var R = D.repere, T = D.tablier, A = D.appuis;
    function axe(s) { return R.axe[0] * s * s + R.axe[1] * s + R.axe[2]; }
    function altitude(s, t) { return R.profil[0] * s + R.profil[1] - R.devers * Math.abs(t || 0); }
    function point(s, t, h) { var w = t + axe(s); return [R.o[0] + s * R.u[0] + w * R.v[0], altitude(s, t) + (h || 0), R.o[1] + s * R.u[1] + w * R.v[1]]; }
    function sonde(x, z) { var dx = x - R.o[0], dz = z - R.o[1], s = dx * R.u[0] + dz * R.u[1], t = dx * R.v[0] + dz * R.v[1] - axe(s), sur = s >= T.s0 && s <= T.s1 && Math.abs(t) <= T.largeur / 2;
      return { s: s, t: t, surface: sur ? (Math.abs(t) < T.tpc / 2 ? 'terre-plein' : Math.abs(t) < T.largeur / 2 - .55 ? 'chaussee' : 'rive') : null, y: sur ? altitude(s, t) : null }; }
    var grille = function (G) { var a = new Int16Array(octets(G.z)); return function (x, z) { var i = (x - G.x0) / G.pas, j = (z - G.z0) / G.pas; if (i < 0 || j < 0 || i > G.l - 1 || j > G.h - 1) return null; var i0 = Math.min(G.l - 2, Math.floor(i)), j0 = Math.min(G.h - 2, Math.floor(j)), f = i - i0, g = j - j0, k = j0 * G.l + i0; return mix(mix(a[k], a[k + 1], f), mix(a[k + G.l], a[k + G.l + 1], f), g) / G.echelle; }; };
    var pres = grille(D.terrain), loin = grille(D.lointain);
    function sol(x, z) { var y = pres(x, z); return y == null ? loin(x, z) : y; }
    var cables = [];
    Object.keys(D.mats).forEach(function (nom) { var M = D.mats[nom]; M.cables.forEach(function (c) { c.plans.forEach(function (t) {
      var sm = M.s + c.cote * 2.2, sa = M.s + c.cote * c.ancrage; cables.push({ mat: nom, cote: c.cote, t: t, ancrage: c.ancrage, haut: c.haut, pente: c.pente, ecart: c.ecart, a: point(sa, t, .22), b: point(sm, t, c.haut + c.pente * 2.2) }); }); }); });
    var PORTEES = [['C0’ – C0 (contrepoids)', A.C0b - A.C0], ['C0 – P1', A.C0 - A.P1], ['P1 – P2', A.P1 - A.P2], ['P2 – P3', A.P2 - A.P3], ['P3 – C4', A.P3 - A.C4]];
    function fiche(partie, p) {
      var C = D.controle, q = p ? sonde(p.x, p.z) : null, ici = q ? 'à ' + Math.round(A.C0 - q.s) + ' m de la culée nord' : '', f = { date: 'laser : vol d’août-septembre 2023', source: LASER };
      function r(o) { for (var k in o) f[k] = o[k]; f.ou = ici; f.partie = partie; return f; }
      var pile = partie.indexOf('pile-') === 0 ? partie.slice(5) : null, mat = partie.indexOf('mat-') === 0 ? partie.slice(4) : null;
      if (mat) { var M = D.mats[mat]; return r({ nom: 'Mât ' + mat, confiance: 'A', dims: fr(M.sommet) + ' m au-dessus de la chaussée ; ' + M.cables.filter(function (c) { return c.cote > 0; }).length + ' câbles de chaque côté', precision: '± 0,2 m', methode: 'Faces ajustées sur les points du laser', note: 'Publié : ' + (mat === 'P1' ? '18' : '9') + ' m (Le Moniteur) ; mesuré : ' + fr(M.sommet) + ' m, mesure gardée. Revêtement : plaques de béton blanc poli (AFGC).' }); }
      if (pile === 'P3') return r({ nom: 'Pile P3', confiance: 'B', dims: 'fût de ' + 8 + ' m', precision: '± 1 m en place ; section ± 1 m', source: PLANS, date: '2008', methode: 'Cachée sous le tablier : placée d’après les portées publiées' });
      if (pile) { var P = D.piles[pile]; return r({ nom: 'Pile ' + pile, confiance: 'A', dims: 'section ' + fr(2 * P.rt) + ' × ' + fr(2 * P.rs) + ' m ; fût de ' + (pile === 'P1' ? 48 : 37) + ' m (publié)', precision: 'en travers ± 0,2 m ; en long ± ' + (pile === 'P1' ? '0,3' : '1') + ' m', source: LASER + ' ; hauteur : ' + PLANS, methode: 'Ellipse ajustée sur ' + P.points + ' points de la paroi, écart médian ' + fr(P.ecart * 100) + ' cm' }); }
      if (partie === 'cables' || partie === 'ancrages') return r({ nom: partie === 'cables' ? 'Câbles extradossés' : 'Gaines d’ancrage', confiance: partie === 'cables' ? 'A' : 'C', dims: cables.length + ' câbles (37 torons, AFGC) ; ancrés tous les 10,8 m', precision: partie === 'cables' ? 'tracé ± 0,1 m ; diamètre non mesuré' : 'forme déduite', methode: 'Une droite par câble, ajustée sur le laser ; écart médian ' + fr(C.cables_temoin.median * 100) + ' cm sur ' + C.cables_temoin.points + ' points mis à part' });
      if (partie === 'chaussee') return r({ nom: 'Chaussées et terre-plein', confiance: 'A', dims: 'tablier de ' + fr(T.largeur, 2) + ' m ; pente ' + fr(Math.abs(R.profil[0]) * 100, 2) + ' % vers le nord ; dévers ' + fr(R.devers * 100) + ' %', precision: 'altitude : médiane ' + fr(C.chaussee_temoin.median * 100) + ' cm, 95 % sous ' + fr(C.chaussee_temoin.p95 * 100) + ' cm', methode: 'Deux plans en toit ajustés ; contrôle sur ' + C.chaussee_temoin.points.toLocaleString('fr-FR') + ' points mis à part' });
      if (partie === 'marquages') return r({ nom: 'Marquages', confiance: 'A', dims: 'rives à 9,5 m et 2,2 m de l’axe ; voie pointillée à 5,9 m', precision: '± 0,2 m', methode: 'Intensité du laser, bande de 10 cm' });
      if (partie === 'tablier') return r({ nom: 'Caisson du tablier', confiance: 'B', dims: '374 m ; 4 m de haut, ' + T.goussets.P1 + ' m sur P1, ' + fr(T.goussets.P2) + ' m sur P2, ' + fr(T.goussets.P3) + ' m sur P3 ; portées ' + PORTEES.slice(1).map(function (x) { return fr(x[1]); }).join(' - ') + ' m', precision: '± 0,3 m (lu sur la coupe publiée)', source: PLANS, date: '2008', methode: 'Sous la chaussée, le laser ne voit rien : cotes de l’article' });
      if (partie === 'bracons') return r({ nom: 'Bracons métalliques', confiance: 'C', dims: 'un tous les 3,60 m', precision: 'espacement déduit de la longueur d’un voussoir', source: PLANS, date: '2008', methode: 'Présence et position en travers lues sur la coupe' });
      if (partie === 'garde-corps') return r({ nom: 'Garde-corps BN4, quatre files', confiance: 'B', dims: 'environ 1,20 m', precision: 'place ± 0,2 m ; barreaux déduits', source: LASER + ' ; type : ' + PLANS, methode: 'Files vues par le laser ; modèle BN4 cité par l’article' });
      if (partie === 'corniches') return r({ nom: 'Corniches-caniveaux métalliques', confiance: 'C', dims: 'le long des deux rives', precision: 'profil déduit', source: PLANS, date: '2008', methode: 'Lues sur la coupe en travers' });
      if (partie === 'contrepoids' || partie.indexOf('culee') === 0) return r({ nom: partie === 'contrepoids' ? 'Contrepoids C’0' : 'Culée ' + partie.slice(6), confiance: partie === 'contrepoids' ? 'B' : 'C', dims: partie === 'contrepoids' ? '10 × 20 × 5,4 m (publié)' : 'volume déduit', precision: partie === 'contrepoids' ? '± 0,5 m' : 'forme non relevée', source: PLANS, date: '2008', methode: 'Position d’après les portées publiées' });
      if (partie === 'vegetation') return r({ nom: 'Végétation de la ravine', confiance: 'B', dims: D.vegetation.n.toLocaleString('fr-FR') + ' touffes', precision: 'place ± 0,5 m ; forme et espèces non relevées', methode: 'Point le plus haut du laser par case de 1,6 m, teinte de la photo aérienne' });
      return r({ nom: 'Relief', confiance: 'A', dims: q ? 'altitude ' + Math.round(p.y + D.base) + ' m' : '', precision: '± 0,5 m', source: 'IGN LiDAR HD MNT et BD ORTHO (Licence Ouverte)', methode: 'Maille de ' + fr(D.terrain.pas) + ' m près du viaduc, 12 m au loin' });
    }
    return { D: D, axe: axe, altitude: altitude, point: point, sonde: sonde, sol: sol, cables: cables, portees: PORTEES, fiche: fiche, debut: T.s0, fin: T.s1 };
  }
  var NIVEAU_V = { chaussee: 'A', marquages: 'A', cables: 'A', 'mat-P1': 'A', 'mat-P2': 'A', 'pile-P1': 'A', 'pile-P2': 'A', 'pile-P3': 'B', tablier: 'B', 'garde-corps': 'B', contrepoids: 'B', bracons: 'C', corniches: 'C', ancrages: 'C', 'culee-C0': 'C', 'culee-C4': 'C' };
  /* bibliothèque de matières péi (v1.12, partagée depuis la v1.13) : couleur et relief en deux tableaux de textures */
  function biblio(T, B, jeter) {
    var MT = null; (function () { if (!B || !B.couleur || !B.relief || !B.info) return; var n = B.info.matieres.length, t = B.info.taille, moy = [], pas = [];
      function tableau(img, couleur) { var c = document.createElement('canvas'); c.width = t; c.height = t * n; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); var d = x.getImageData(0, 0, t, t * n).data, a = new T.DataArrayTexture(new Uint8Array(d.buffer), t, t, n); a.format = T.RGBAFormat; a.wrapS = a.wrapT = T.RepeatWrapping; a.magFilter = T.LinearFilter; a.minFilter = T.LinearMipmapLinearFilter; a.generateMipmaps = true; a.anisotropy = 4; if (couleur) a.colorSpace = T.SRGBColorSpace; a.needsUpdate = true; jeter.push(a);
        if (couleur) for (var k = 0; k < n; k++) { var r = 0, g = 0, b = 0, m = 0; for (var i = k * t * t * 4; i < (k + 1) * t * t * 4; i += 4 * 37) { r += Math.pow(d[i] / 255, 2.2); g += Math.pow(d[i + 1] / 255, 2.2); b += Math.pow(d[i + 2] / 255, 2.2); m++; } moy.push(new T.Vector3(r / m, g / m, b / m)); }
        return a; }
      var col = tableau(B.couleur, true), rel = tableau(B.relief, false); B.info.matieres.forEach(function (m) { pas.push(m.metres); });
      MT = { n: n, u: { tM: { value: col }, tMn: { value: rel }, uMoy: { value: moy }, uPas: { value: pas } } }; })();
    return MT;
  }
  function mglDe(MT) {
  var MGL = MT ? '\nprecision highp sampler2DArray;uniform sampler2DArray tM,tMn;uniform vec3 uMoy[' + MT.n + '];uniform float uPas[' + MT.n + '];vec3 mDet(vec2 m,int l){return texture(tM,vec3(m.x/uPas[l],-m.y/uPas[l],float(l))).rgb/max(uMoy[l],vec3(.02));}\n' : '';
    return MGL;
  }
  /* grain d'une matière posé à plat sur une surface d'ouvrage, teinte relevée gardée : mOuv(position, couche, force) */
  var MOUV = 'vec2 mPlan(vec3 p){vec3 f=abs(normalize(cross(dFdx(p),dFdy(p))));return f.y>.7?p.xz:vec2(f.x>f.z?p.z:p.x,p.y);}vec3 mOuv(vec3 p,int l,float k){vec2 q=mPlan(p);vec3 a=clamp(mDet(q,l),.4,2.2),b=clamp(mDet(q.yx*.23+vec2(.37,.11),l),.4,2.2);return clamp(mix(vec3(1.),a,k*1.3)*mix(vec3(1.),b,k),.5,1.7);}\n';
  function creerViaduc(q) {
    var T = q.THREE, Z = q.zone, D = Z.D, I = q.images, ql = q.qualite == null ? 1 : q.qualite, param = global.location ? new URLSearchParams(global.location.search) : null; if (param && param.get('voirie') === '0') return null;
    var G = new T.Group(); G.name = 'kwfx-viaduc'; q.scene.add(G); var jeter = [], calques = {}, objets = [], U = { uMouille: { value: 0 } };
    function groupe(n) { var g = new T.Group(); g.name = n; G.add(g); calques[n] = g; return g; }
    /* le modèle Blender : mêmes matières, grain de béton et coulures calculés, mouillé par la pluie */
    var mats = {}, MT = biblio(T, I.matieres, jeter);
    function matiere(src) {
      if (mats[src.name]) return mats[src.name];
      var m = new T.MeshStandardMaterial({ color: src.color.clone(), roughness: src.roughness, metalness: src.metalness, side: T.DoubleSide }), n = src.name, grain = n === 'bitume' ? [14, .26, 0] : n === 'resine' ? [6, .14, 0] : /beton|sousface|pile/.test(n) ? [1.6, .16, 1] : n === 'mat' ? [.9, .06, .4] : [3, .04, 0];
      if (n === 'blanc') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
      var co = !MT ? null : n === 'bitume' ? [12, '.85'] : /beton|sousface|pile|mat/.test(n) ? [10, n === 'mat' ? '.45' : '.8'] : null;
      m.onBeforeCompile = function (s) {
        s.uniforms.uMouille = U.uMouille;
        if (co) Object.assign(s.uniforms, MT.u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;uniform float uMouille;float vh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vb(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z);}' + (co ? mglDe(MT) + MOUV : ''))
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + (co ? 'diffuseColor.rgb*=mOuv(vM,' + co[0] + ',' + co[1] + ');\n' : '') + '{float loin=clamp(1.-length(vViewPosition)/' + (n === 'bitume' ? '90.' : '320.') + ',0.,1.);diffuseColor.rgb*=1.+(' + grain[1].toFixed(2) + ')*((vb(vM*' + grain[0].toFixed(1) + ')-.5)*loin*1.6+(vb(vM*.23)-.5));\ndiffuseColor.rgb*=1.-' + (grain[2] * .16).toFixed(3) + '*smoothstep(.52,.8,vb(vec3(vM.x*1.7,vM.y*.09,vM.z*1.7)));diffuseColor.rgb*=mix(1.,.6,uMouille);}')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,' + (n === 'bitume' || n === 'blanc' ? '.14' : '.45') + ',uMouille);');
      };
      m.customProgramCacheKey = function () { return 'kwfx-viaduc-' + n + (co ? '-m' : ''); }; jeter.push(m); return (mats[n] = m);
    }
    if (q.modele) q.modele.children.slice().forEach(function (o) {
      var nom = o.name.replace(/_\d+$/, ''), g = calques[nom] || groupe(nom); o.traverse(function (x) { if (!x.isMesh) return; x.material = matiere(x.material); x.castShadow = !/marquages|chaussee/.test(nom); x.receiveShadow = true; x.userData.partie = nom; objets.push(x); jeter.push(x.geometry); }); g.add(o);
    });
    /* relief et photo aérienne : près (2,5 m par point) et au loin (12 m), la mer au niveau zéro */
    function terrain(nom, R, O, tex, creux) {
      var a = new Int16Array(octets(R.z)), g = new T.PlaneGeometry(1, 1, R.l - 1, R.h - 1), P = g.attributes.position, u = g.attributes.uv;
      for (var j = 0; j < R.h; j++) for (var i = 0; i < R.l; i++) { var k = j * R.l + i, x = R.x0 + i * R.pas, z = R.z0 + j * R.pas, y = a[k] / R.echelle; if (creux && x > creux.x0 + 14 && x < creux.x0 + (creux.l - 1) * creux.pas - 14 && z > creux.z0 + 14 && z < creux.z0 + (creux.h - 1) * creux.pas - 14) y -= 45; P.setXYZ(k, x, y, z); u.setXY(k, (x - O.x0) / (O.x1 - O.x0), 1 - (z - O.z0) / (O.z1 - O.z0)); }
      g.computeVertexNormals(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = ql > 0 ? 8 : 2; var m = new T.MeshStandardMaterial({ map: tex, roughness: .97 }), o = new T.Mesh(g, m); o.receiveShadow = true; o.userData.partie = 'relief'; groupe(nom).add(o); objets.push(o); jeter.push(g, m); return o;
    }
    terrain('relief', D.terrain, D.ortho, I.ortho); terrain('lointain', D.lointain, D.ortho_loin, I.loin, D.terrain);
    var mer = new T.Mesh(new T.CircleGeometry(9000, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x17506a, roughness: .35 })); mer.position.y = -D.base + .6; groupe('mer').add(mer); jeter.push(mer.geometry, mer.material);
    /* végétation : une touffe par vrai point de feuillage (la forme est la même partout : niveau C) */
    var V = D.vegetation, vp = new Int16Array(octets(V.p)), vc = new Uint8Array(octets(V.c)), nv = Math.floor(V.n * [.4, .7, 1][ql]), touf = new T.BufferGeometry(), TP = [], TN = [], nf = [14, 22, 28][ql], i;
    /* un bouquet de petites feuilles réparties à l'angle d'or ; les normales partent du centre, pour une lumière douce de houppier */
    for (i = 0; i < nf; i++) { var yy = 1 - 2 * (i + .5) / nf, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996, ray = .62 + .48 * ((i * .7548777) % 1), c = [rr * Math.cos(an) * ray, yy * ray, rr * Math.sin(an) * ray], nl = Math.hypot(c[0], c[1], c[2]);
      for (var k = 0; k < 3; k++) { var th = an * 3.1 + k * 2.0944, ph = i * 1.3 + k * 1.7, lg = .34; TP.push(c[0] + Math.cos(th) * lg, c[1] + Math.sin(ph) * lg * .7, c[2] + Math.sin(th) * lg); TN.push(c[0] / nl, c[1] / nl * .6 + .5, c[2] / nl); } }
    touf.setAttribute('position', new T.Float32BufferAttribute(TP, 3)); touf.setAttribute('normal', new T.Float32BufferAttribute(TN, 3));
    var mv = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide, envMapIntensity: .6 });
    /* les deux faces d'une feuille gardent la normale du bouquet */
    mv.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; var veg = new T.InstancedMesh(touf, mv, nv), mm = new T.Matrix4(), qq = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color();
    for (i = 0; i < nv; i++) { var j = Math.floor(i * V.n / nv), e = .55 + .55 * ((j * .6180339) % 1); qq.setFromAxisAngle(up, j * 2.39996); mm.compose(new T.Vector3(vp[j * 3] / V.echelle, vp[j * 3 + 1] / V.echelle - e * .45, vp[j * 3 + 2] / V.echelle), qq, new T.Vector3(e, e * .72, e)); veg.setMatrixAt(i, mm);
      col.setRGB(vc[j * 3] / 255, vc[j * 3 + 1] / 255, vc[j * 3 + 2] / 255, T.SRGBColorSpace).multiplyScalar(1.15 + .45 * ((j * .7548777) % 1)); veg.setColorAt(i, col); }
    veg.castShadow = false; /* plus d'un million de triangles : pas d'ombre portée, pour les tablettes */ veg.receiveShadow = true; veg.userData.partie = 'vegetation'; groupe('vegetation').add(veg); objets.push(veg); jeter.push(touf, mv);
    /* le nuage du laser, pour comparer : brut, ou coloré selon son écart au modèle */
    var nu = groupe('nuage'); nu.visible = false;
    if (q.nuage) { var N = q.nuage, p = new Int16Array(octets(N.p)), P3 = new Float32Array(N.n * 3), C1 = new Float32Array(N.n * 3), C2 = new Float32Array(N.n * 3);
      for (i = 0; i < N.n; i++) { for (var a = 0; a < 3; a++) P3[i * 3 + a] = p[i * 3 + a] / N.echelle; var s = Z.sonde(P3[i * 3], P3[i * 3 + 2]), ec = s.surface === 'chaussee' && Math.abs(P3[i * 3 + 1] - s.y) < .4 ? Math.abs(P3[i * 3 + 1] - s.y) : null;
        C1.set([.3, .85, 1], i * 3); C2.set(ec == null ? [.35, .35, .38] : ec <= .1 ? [.05, .62, .3] : ec <= .2 ? [.95, .62, .1] : [.9, .2, .15], i * 3); }
      var gn = new T.BufferGeometry(); gn.setAttribute('position', new T.BufferAttribute(P3, 3)); gn.setAttribute('color', new T.BufferAttribute(C1, 3)); var mn = new T.PointsMaterial({ size: .07, vertexColors: true }); nu.add(new T.Points(gn, mn)); jeter.push(gn, mn);
      var brut = new T.BufferAttribute(C1, 3), ecarts = new T.BufferAttribute(C2, 3); }
    var cAfaire = ['bracons', 'corniches', 'ancrages', 'culee-C0', 'culee-C4'], conf = {}, orig = [];
    function calque(nom, oui) { if (nom === 'confiance') { objets.forEach(function (o, i) { if (!orig[i]) orig[i] = o.material; var k = NIVEAU_V[o.userData.partie]; if (!k) return; if (oui) { conf[k] = conf[k] || new T.MeshStandardMaterial({ color: { A: 0x3fbf78, B: 0xf0a82c, C: 0xe4604c }[k], roughness: .9, side: T.DoubleSide }); o.material = conf[k]; } else o.material = orig[i]; }); return; }
      if (nom === 'piles') { ['pile-P1', 'pile-P2', 'pile-P3'].forEach(function (n) { if (calques[n]) calques[n].visible = !!oui; }); return; } if (nom === 'mats') { calques['mat-P1'].visible = calques['mat-P2'].visible = !!oui; return; }
      if (calques[nom]) calques[nom].visible = !!oui; }
    return { groupe: G, calques: calques, calque: calque,
      niveauC: function (oui) { cAfaire.forEach(function (n) { if (calques[n]) calques[n].visible = !!oui; }); },
      ecarts: function (oui) { if (!q.nuage) return; nu.children[0].geometry.setAttribute('color', oui ? ecarts : brut); nu.children[0].material.size = oui ? .11 : .07; nu.visible = !!oui; },
      regler: function (r) { if (r.mouille != null) U.uMouille.value = r.mouille; },
      fiche: function (ray) { var h = ray.intersectObjects(objets.filter(function (o) { var p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }))[0]; if (!h) return null; var f = Z.fiche(h.object.userData.partie, h.point); f.point = h.point; return f; },
      liberer: function () { q.scene.remove(G); jeter.forEach(function (o) { o.dispose(); }); Object.keys(conf).forEach(function (k) { conf[k].dispose(); }); } };
  }

  /* ---------- tunnel (version 1.9) : dehors mesuré au laser, dedans lu sur des photos ---------- */
  var RUE_T = 'IGN, photos 360° sur Panoramax des 17 et 18 mars 2026 (Licence Ouverte 2.0)';
  function lireTunnel(D) {
    var R = D.repere, I = D.interieur, L = D.longueur, W = I.largeur / 2;
    function axe(s) { return R.axe[0] * s * s + R.axe[1] * s + R.axe[2]; }
    function altitude(s) { return R.profil[0] * s + R.profil[1]; }
    function point(s, t, h) { var w = (t || 0) + axe(s); return [R.o[0] + s * R.u[0] + w * R.v[0], altitude(s) + (h || 0), R.o[1] + s * R.u[1] + w * R.v[1]]; }
    function sonde(x, z) { var dx = x - R.o[0], dz = z - R.o[1], s = dx * R.u[0] + dz * R.u[1], t = dx * R.v[0] + dz * R.v[1] - axe(s); return { s: s, t: t, dedans: s >= 0 && s <= L && Math.abs(t) <= W + .5 }; }
    var grille = function (G) { var a = new Int16Array(octets(G.z)); return function (x, z) { var i = (x - G.x0) / G.pas, j = (z - G.z0) / G.pas; if (i < 0 || j < 0 || i > G.l - 1 || j > G.h - 1) return null; var i0 = Math.min(G.l - 2, Math.floor(i)), j0 = Math.min(G.h - 2, Math.floor(j)), f = i - i0, g = j - j0, k = j0 * G.l + i0; return mix(mix(a[k], a[k + 1], f), mix(a[k + G.l], a[k + G.l + 1], f), g) / G.echelle; }; };
    var pres = grille(D.terrain), loin = grille(D.lointain);
    function sol(x, z) { var y = pres(x, z); return y == null ? loin(x, z) : y; }
    function fiche(partie, p) {
      var C = D.controle, q = p ? sonde(p.x, p.z) : null, ou = !q ? '' : q.s < 0 ? 'à ' + Math.round(-q.s) + ' m avant la bouche ouest' : q.s > L ? 'à ' + Math.round(q.s - L) + ' m après la bouche est' : 'à ' + Math.round(q.s) + ' m de la bouche ouest';
      function r(o) { var f = { date: 'photos : mars 2026', source: RUE_T, ou: ou, partie: partie }; for (var k in o) f[k] = o[k]; return f; }
      var forme = 'largeur ' + fr(I.largeur) + ' m, hauteur à la clé ' + fr(I.hauteur) + ' m', pm = 'forme lue sur photo ; échelle ± ' + fr(I.marge_forme) + ' m';
      if (partie === 'beton') return r({ nom: 'Voûte bétonnée', confiance: 'B', dims: forme + ' ; environ ' + Math.round(I.beton_ouest) + ' m côté ouest, ' + Math.round(I.beton_est) + ' m côté est', precision: pm + ' ; longueurs ± ' + Math.round(I.marge_longueur) + ' m', methode: 'Plein cintre sur piédroits droits, relevé sur les vues dans l’axe ; anneaux de coffrage observés, leur pas est déduit', note: 'Le laser de l’avion ne voit rien sous la roche.' });
      if (partie === 'roche') return r({ nom: 'Roche brute', confiance: 'C', dims: 'paroi irrégulière entre les deux parties bétonnées', precision: 'présence et place ± ' + Math.round(I.marge_longueur) + ' m ; relief de la paroi déduit', methode: 'Vue sur les photos ; les bosses sont calculées, jamais vers l’intérieur du gabarit' });
      if (partie === 'massif') return r({ nom: 'Massif rocheux des bouches', confiance: 'C', dims: 'paroi autour de chaque portail', precision: 'forme déduite : ni le laser ni les photos ne la mesurent', methode: 'Surface calculée pour fermer le relief autour du tunnel' });
      if (partie === 'chaussee') return r({ nom: q && q.dedans ? 'Chaussée du tunnel' : 'Chaussée, N5', confiance: q && q.dedans ? 'B' : 'A', dims: q && q.dedans ? 'une seule voie, ' + fr(I.chaussee) + ' m ; pente ' + fr(C.pente) + ' %' : 'altitude ' + (p.y + D.base).toFixed(2).replace('.', ',') + ' m', source: q && q.dedans ? 'IGN BD TOPO ; altitude : LiDAR HD aux deux bouches' : LASER, date: q && q.dedans ? '2026' : '2023', precision: q && q.dedans ? 'largeur ± 0,3 m ; pente entre les deux bouches' : 'médiane ' + fr(C.chaussee_temoin.median * 100) + ' cm, 95 % sous ' + fr(C.chaussee_temoin.p95 * 100) + ' cm', methode: q && q.dedans ? 'Droite entre les altitudes mesurées aux bouches' : 'Profil posé sur les points sol, contrôle sur ' + C.chaussee_temoin.points.toLocaleString('fr-FR') + ' points mis à part' });
      if (partie === 'marquages') return r({ nom: 'Lignes de rive', confiance: 'B', dims: 'deux lignes blanches continues', precision: 'place ± 0,2 m', methode: 'Vues dans les phares sur les photos' });
      if (partie === 'peinture' || partie === 'murs') return r({ nom: partie === 'murs' ? 'Chasse-roues et mur d’entrée' : 'Bas des parois peint en blanc', confiance: partie === 'murs' ? 'C' : 'B', dims: partie === 'murs' ? 'blocs blancs aux deux bouches ; mur en pente côté ouest' : 'environ ' + fr(I.muret) + ' m de haut', precision: '± 0,3 m', methode: 'Vus sur les photos' });
      if (partie.indexOf('portail') === 0) return r({ nom: partie === 'portail-est' ? 'Portail est, côté Cilaos' : 'Portail ouest, côté Saint-Louis', confiance: 'B', dims: partie === 'portail-est' ? 'mur en béton peint, environ 7,4 × 5,6 m' : 'mur en béton brut, environ 5,3 × 5 m', precision: 'contour ± 0,5 m ; épaisseur déduite', methode: 'Lu sur les photos 13, 14 et 50 de la série ; le laser aérien voit mal une façade verticale' });
      if (partie === 'panneaux') return r({ nom: 'Panneaux de l’entrée est', confiance: 'B', dims: 'hauteur limitée à 3 m, et le panneau bleu « tunnel »', precision: 'place ± 0,3 m ; diamètre pris égal à 85 cm (gamme normale)', methode: 'Vus de face sur la photo 50' });
      if (partie === 'equipements') return r({ nom: 'Coffrets, poteaux et câbles', confiance: 'C', dims: 'deux coffrets noirs à l’est, un à l’ouest, deux poteaux, un câble à la clé', precision: '± 1 m', methode: 'Vus sur les photos, placés à l’œil' });
      if (partie === 'lampes') return r({ nom: 'Lampes au plafond', confiance: 'C', dims: I.lampes.length + ' lampes, une tous les 24 m', precision: 'des lampes sont vues ; leur nombre et leur pas sont déduits', methode: 'À compter sur place' });
      if (partie === 'vegetation') return r({ nom: 'Végétation', confiance: 'B', dims: D.vegetation.n.toLocaleString('fr-FR') + ' touffes', precision: 'place ± 0,5 m ; forme et espèces non relevées', source: LASER + ' ; teinte : BD ORTHO', date: '2023 et 2025', methode: 'Point le plus haut du laser par case de 1,4 m' });
      return r({ nom: 'Montagne', confiance: 'A', dims: q ? 'altitude ' + Math.round(p.y + D.base) + ' m' : '', precision: '± 0,5 m', source: 'IGN LiDAR HD MNT et BD ORTHO (Licence Ouverte)', date: '2023 et 2025', methode: 'Maille de ' + fr(D.terrain.pas) + ' m près du tunnel, 8 m au loin' });
    }
    return { D: D, axe: axe, altitude: altitude, point: point, sonde: sonde, sol: sol, fiche: fiche, debut: 0, fin: L };
  }
  var NIVEAU_T = { chaussee: 'B', marquages: 'B', peinture: 'B', beton: 'B', 'portail-est': 'B', 'portail-ouest': 'B', panneaux: 'B', roche: 'C', massif: 'C', murs: 'C', equipements: 'C', lampes: 'C', relief: 'A', lointain: 'A', vegetation: 'B' };
  var DEDANS = { chaussee: 1, marquages: 1, peinture: 1, beton: 1, roche: 1, lampes: 1, equipements: 1 };
  function creerTunnel(q) {
    var T = q.THREE, Z = q.zone, D = Z.D, I = q.images, IN = D.interieur, R = D.repere, L = D.longueur, ql = q.qualite == null ? 1 : q.qualite, param = global.location ? new URLSearchParams(global.location.search) : null; if (param && param.get('voirie') === '0') return null;
    var G = new T.Group(); G.name = 'kwfx-tunnel'; q.scene.add(G); var jeter = [], calques = {}, objets = [];
    var MT = biblio(T, I.matieres, jeter);
    function groupe(n) { var g = new T.Group(); g.name = n; G.add(g); calques[n] = g; return g; }
    var lp = IN.lampes.slice(0, 12); while (lp.length < 12) lp.push(-999);
    var U = { uMouille: { value: 0 }, uJour: { value: new T.Color(1, 1, 1) }, uLampes: { value: lp }, uPhares: { value: 1 }, uCoupe: { value: 0 }, uRepere: { value: new T.Vector4(R.o[0], R.o[1], R.u[0], R.u[1]) }, uTravers: { value: new T.Vector2(R.v[0], R.v[1]) }, uAxe: { value: new T.Vector3(R.axe[0], R.axe[1], R.axe[2]) }, uProfil: { value: new T.Vector2(R.profil[0], R.profil[1]) }, uL: { value: L }, uGabarit: { value: new T.Vector2(IN.largeur / 2, IN.hauteur) } };
    var LIEU = 'uniform vec4 uRepere;uniform vec2 uTravers;uniform vec3 uAxe;uniform vec2 uProfil;uniform float uL;vec3 lieu(vec3 p){vec2 d=p.xz-uRepere.xy;float s=dot(d,uRepere.zw);float t=dot(d,uTravers)-(uAxe.x*s*s+uAxe.y*s+uAxe.z);return vec3(s,t,p.y-(uProfil.x*s+uProfil.y));}';
    /* l'intérieur ne reçoit ni le soleil ni le ciel : le jour entre par les bouches, les lampes et les phares font le reste */
    var mats = {};
    function dedans(src) {
      if (mats[src.name]) return mats[src.name];
      var n = src.name, grain = n === 'roche' ? .9 : n === 'beton' ? .5 : n === 'bitume' ? .3 : .1;
      var co = !MT ? null : n === 'beton' ? [10, '.85'] : n === 'bitume' ? [12, '.8'] : null;
      var m = new T.ShaderMaterial({ side: T.DoubleSide, fog: false, uniforms: Object.assign(co ? { tM: MT.u.tM, tMn: MT.u.tMn, uMoy: MT.u.uMoy, uPas: MT.u.uPas } : {}, { uC: { value: src.color.clone() }, uGrain: { value: grain }, uBrille: { value: n === 'lampe' ? 3 : 0 }, uMouille: U.uMouille, uJour: U.uJour, uLampes: U.uLampes, uPhares: U.uPhares, uCoupe: U.uCoupe, uRepere: U.uRepere, uTravers: U.uTravers, uAxe: U.uAxe, uProfil: U.uProfil, uL: U.uL }),
        vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vM;void main(){vM=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);\n#include <logdepthbuf_vertex>\n}',
        fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 vM;uniform vec3 uC,uJour;uniform float uGrain,uBrille,uMouille,uPhares,uCoupe;uniform float uLampes[12];' + LIEU + (co ? mglDe(MT) + MOUV : '') +
          'float vh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vb(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
          'void main(){\n#include <logdepthbuf_fragment>\nvec3 l=lieu(vM);vec3 nrm=normalize(cross(dFdx(vM),dFdy(vM)));vec3 oe=cameraPosition-vM;float dist=length(oe);vec3 ve=oe/max(dist,.001);if(dot(nrm,ve)<0.)nrm=-nrm;' +
          'float g=(vb(vM*2.3)-.5)+(vb(vM*.45)-.5)*1.4+(vb(vM*9.)-.5)*clamp(1.-dist/40.,0.,1.);vec3 col=uC*max(.15,1.+uGrain*g);' + (co ? 'col*=mOuv(vM,' + co[0] + ',' + co[1] + ');' : '') + 'col*=mix(1.,.65,uMouille*step(abs(l.y),.12));' +
          'float d=max(0.,min(l.x,uL-l.x));float jour=exp(-d/7.)*.9+exp(-d/28.)*.09;vec3 lum=uJour*jour+vec3(.006,.0065,.007);' +
          'for(int i=0;i<12;i++){vec3 v=vec3(uLampes[i]-l.x,-l.y,' + (IN.hauteur - .15).toFixed(2) + '-l.z);float r2=dot(v,v);lum+=vec3(1.,.82,.55)*(2.4/(1.+r2*.24))*(.55+.45*clamp(v.z/sqrt(r2+.01),0.,1.));}' +
          'float dedans=step(0.,l.x)*step(l.x,uL);lum+=vec3(.95,.97,1.)*uPhares*dedans*(26./(20.+dist*dist*.32))*(.25+.75*max(0.,dot(nrm,ve)));' +
          'lum=mix(lum,vec3(.55+.5*max(0.,nrm.y)+.2*abs(nrm.z)),uCoupe);gl_FragColor=vec4(col*lum+uC*uBrille,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
      jeter.push(m); return (mats[n] = m);
    }
    var dehors = {};
    function matiere(src) { if (dehors[src.name]) return dehors[src.name]; if (src.name === 'versant') { var mr = new T.MeshStandardMaterial({ color: src.color.clone(), roughness: .97, flatShading: true, side: T.DoubleSide }); mr.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <color_fragment>', '#include <color_fragment>\n{float h=vM.y*1.7+sin(vM.x*.6+vM.z*.7)*1.6;float b=.5+.25*sin(vM.x*1.9+sin(h*1.7)*2.)*sin(vM.z*1.8+h*.6)+.25*sin(vM.x*4.3+vM.z*3.9)*sin(h*3.1);diffuseColor.rgb*=.62+.6*b+.2*sin(h*2.1+b*3.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.075,.025),smoothstep(.55,.8,sin(vM.x*.9)*sin(vM.z*1.1)*.5+.5)*.7);}'); }; jeter.push(mr); return (dehors.versant = mr); } var m = new T.MeshStandardMaterial({ color: src.color.clone(), roughness: src.roughness, side: T.DoubleSide }); if (MT && src.name === 'beton') { m.onBeforeCompile = function (s) { Object.assign(s.uniforms, MT.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;' + mglDe(MT) + MOUV).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mOuv(vM,10,.85);'); }; m.customProgramCacheKey = function () { return 'kwfx-tunnel-beton'; }; } if (/facade|peinture/.test(src.name)) m.onBeforeCompile = function (s) { s.uniforms.uProfil = U.uProfil; s.uniforms.uRepere = U.uRepere; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;uniform vec2 uProfil;uniform vec4 uRepere;float vh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vb(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 h=vec2(vM.x+vM.z,vM.y);diffuseColor.rgb*=1.-.62*smoothstep(.45,.8,vb(h*vec2(2.6,.35)))*(.4+.6*vb(h*.5));diffuseColor.rgb*=.88+.24*vb(h*4.);diffuseColor.rgb*=1.-.3*smoothstep(1.2,0.,vM.y-(uProfil.x*dot(vM.xz-uRepere.xy,uRepere.zw)+uProfil.y));}'); }; jeter.push(m); if (MT && src.name === 'facade') { (function (avant) { m.onBeforeCompile = function (s) { avant(s); Object.assign(s.uniforms, MT.u); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + mglDe(MT) + MOUV).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mOuv(vM,10,.85);'); }; m.customProgramCacheKey = function () { return 'kwfx-tunnel-facade'; }; })(m.onBeforeCompile); } return (dehors[src.name] = m); }
    if (q.modele) q.modele.children.slice().forEach(function (o) {
      var nom = o.name.replace(/_\d+$/, ''), g = calques[nom] || groupe(nom); o.traverse(function (x) { if (!x.isMesh) return; x.material = DEDANS[nom] ? dedans(x.material) : matiere(x.material); x.userData.partie = nom; x.receiveShadow = x.castShadow = !DEDANS[nom]; objets.push(x); jeter.push(x.geometry); }); g.add(o);
    });
    /* la route à l'air libre : un ruban sur chaque tronçon de la N5, à la hauteur du laser */
    var route = new T.MeshStandardMaterial({ color: 0x3c3d40, roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), blanc = new T.MeshStandardMaterial({ color: 0xd2d2c8, roughness: .8, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); jeter.push(route, blanc);
    var bouts = [Z.point(0, 0, 0), Z.point(L, 0, 0)];
    function ruban(p, a, b, mat, h, tirets) { var P = [], I3 = []; for (var i = 0; i < p.length; i++) { var u = p[Math.max(0, i - 1)], w = p[Math.min(p.length - 1, i + 1)], dx = w[0] - u[0], dz = w[2] - u[2], n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; P.push(p[i][0] - dz * a, p[i][1] + h, p[i][2] + dx * a, p[i][0] - dz * b, p[i][1] + h, p[i][2] + dx * b); if (i && (!tirets || (i % 6) < 2)) { var k = i * 2; I3.push(k - 2, k - 1, k, k - 1, k + 1, k); } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I3); g.computeVertexNormals(); var m = new T.Mesh(g, mat); m.receiveShadow = true; m.userData.partie = 'chaussee'; jeter.push(g); objets.push(m); return m; }
    var rg = calques.chaussee || groupe('chaussee');
    D.routes.forEach(function (r) { var w = 2.3; rg.add(ruban(r.p, -w, w, route, .03)); rg.add(ruban(r.p, w - .3, w - .18, blanc, .035)); rg.add(ruban(r.p, -w + .18, -w + .3, blanc, .035)); });
    /* la montagne : percée là où passe le tunnel, et rabotée sous la route */
    var pts = []; D.routes.forEach(function (r) { r.p.forEach(function (p) { pts.push(p); }); });
    var cases = {}; pts.forEach(function (p) { var k = Math.round(p[0] / 6) + ':' + Math.round(p[2] / 6); (cases[k] = cases[k] || []).push(p); });
    function surRoute(x, z) { var best = null, bd = 4.3 * 4.3, cx = Math.round(x / 6), cz = Math.round(z / 6); for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) (cases[(cx + i) + ':' + (cz + j)] || []).forEach(function (p) { var d = (p[0] - x) * (p[0] - x) + (p[2] - z) * (p[2] - z); if (d < bd) { bd = d; best = p; } }); return best; }
    /* le relief lointain est à grandes mailles : partout où la route passe, ses points proches descendent sous elle (24 déc. 2026, il la recouvrait à l'est) */
    function sousRoute(x, z, y, pas) { var R2 = 2 * pas * pas + 25; for (var i = 0; i < pts.length; i++) { var p = pts[i], d = (p[0] - x) * (p[0] - x) + (p[2] - z) * (p[2] - z); if (d < R2 && y > p[1] - .6 && !(Z.sonde(p[0], p[2]).s > .8 && Z.sonde(p[0], p[2]).s < L - .8 && Math.abs(Z.sonde(p[0], p[2]).t) < 9)) y = p[1] - .6; } return y; }
    if (MT) { route.onBeforeCompile = function (s) { Object.assign(s.uniforms, MT.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;' + mglDe(MT) + MOUV).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mOuv(vG,12,.9);'); }; route.customProgramCacheKey = function () { return 'kwfx-tunnel-route'; }; }
    function percer(m, sorte) { m.onBeforeCompile = function (s) { s.uniforms.uRepere = U.uRepere; s.uniforms.uTravers = U.uTravers; s.uniforms.uAxe = U.uAxe; s.uniforms.uProfil = U.uProfil; s.uniforms.uL = U.uL; s.uniforms.uGabarit = U.uGabarit;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;uniform vec2 uGabarit;' + LIEU).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{vec3 l=lieu(vM);if(l.x>-1.2&&l.x<uL+1.2&&abs(l.y)<uGabarit.x+.6&&l.z>-2.&&l.z<uGabarit.y+.75)discard;}').replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 nn=normalize(cross(dFdx(vM),dFdy(vM)));float raide=1.-smoothstep(.34,.62,abs(nn.y));float h=vM.y*1.3+sin(vM.x*.19+vM.z*.23)*2.;float b=.5+.25*sin(vM.x*.9+sin(h*1.7)*2.)*sin(vM.z*.8+h*.6)+.25*sin(vM.x*2.3+vM.z*1.9)*sin(h*3.1);float pres=clamp(1.-length(vViewPosition)/120.,0.,1.);b=mix(.5,b,pres);vec3 roc=vec3(.13,.104,.078)*(.55+.6*b+.22*pres*sin(h*2.1+b*3.));diffuseColor.rgb=mix(diffuseColor.rgb,roc,raide*SOL);}'.replace('SOL', sorte)); }; m.customProgramCacheKey = function () { return 'kwfx-tunnel-' + sorte; }; return m; }
    function terrain(nom, Rz, O, tex, creux) {
      var a = new Int16Array(octets(Rz.z)), g = new T.PlaneGeometry(1, 1, Rz.l - 1, Rz.h - 1), P = g.attributes.position, u = g.attributes.uv;
      for (var j = 0; j < Rz.h; j++) for (var i = 0; i < Rz.l; i++) { var k = j * Rz.l + i, x = Rz.x0 + i * Rz.pas, z = Rz.z0 + j * Rz.pas, y = a[k] / Rz.echelle; if (creux) { if (x > creux.x0 + 9 && x < creux.x0 + (creux.l - 1) * creux.pas - 9 && z > creux.z0 + 9 && z < creux.z0 + (creux.h - 1) * creux.pas - 9) y -= 60; else y = sousRoute(x, z, y, Rz.pas); } else { var p = surRoute(x, z), q_ = Z.sonde(x, z); if (p && y > p[1] - .15 && !(q_.s > .8 && q_.s < L - .8 && Math.abs(q_.t) < 9)) y = p[1] - .15; } P.setXYZ(k, x, y, z); u.setXY(k, (x - O.x0) / (O.x1 - O.x0), 1 - (z - O.z0) / (O.z1 - O.z0)); }
      g.computeVertexNormals(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = ql > 0 ? 8 : 2; var m = percer(new T.MeshStandardMaterial({ map: tex, roughness: .97 }), creux ? '.5' : '.85'), o = new T.Mesh(g, m); o.receiveShadow = false; o.castShadow = false; /* les ombres sont déjà dans la photo */ o.userData.partie = nom; groupe(nom).add(o); objets.push(o); jeter.push(g, m); return o;
    }
    terrain('relief', D.terrain, D.ortho, I.ortho); terrain('lointain', D.lointain, D.ortho_loin, I.loin, D.terrain);
    /* végétation : une touffe par vrai point de feuillage (la forme est la même partout : niveau C) */
    var V = D.vegetation, vp = new Int16Array(octets(V.p)), vc = new Uint8Array(octets(V.c)), nv = Math.floor(V.n * [.35, .65, 1][ql]), TP = [], TN = [], nf = [16, 24, 30][ql], i, touf = new T.BufferGeometry();
    for (i = 0; i < nf; i++) { var yy = 1 - 2 * (i + .5) / nf, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996, ray = .62 + .48 * ((i * .7548777) % 1), c = [rr * Math.cos(an) * ray, yy * ray, rr * Math.sin(an) * ray], nl = Math.hypot(c[0], c[1], c[2]); for (var k = 0; k < 3; k++) { var th = an * 3.1 + k * 2.0944, ph = i * 1.3 + k * 1.7; TP.push(c[0] + Math.cos(th) * .22, c[1] + Math.sin(ph) * .16, c[2] + Math.sin(th) * .22); TN.push(c[0] / nl, c[1] / nl * .6 + .5, c[2] / nl); } }
    touf.setAttribute('position', new T.Float32BufferAttribute(TP, 3)); touf.setAttribute('normal', new T.Float32BufferAttribute(TN, 3));
    var mv = percer(new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide, envMapIntensity: .8 }), '0.'), veg = new T.InstancedMesh(touf, mv, nv), mm = new T.Matrix4(), qq = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color();
    for (i = 0; i < nv; i++) { var j = Math.floor(i * V.n / nv), e = .5 + .5 * ((j * .6180339) % 1); qq.setFromAxisAngle(up, j * 2.39996); mm.compose(new T.Vector3(vp[j * 3] / V.echelle, vp[j * 3 + 1] / V.echelle - e * .45, vp[j * 3 + 2] / V.echelle), qq, new T.Vector3(e, e * .75, e)); veg.setMatrixAt(i, mm); col.setRGB(vc[j * 3] / 255, vc[j * 3 + 1] / 255, vc[j * 3 + 2] / 255, T.SRGBColorSpace).multiplyScalar(1.15 + .45 * ((j * .7548777) % 1)); veg.setColorAt(i, col); }
    veg.receiveShadow = true; veg.userData.partie = 'vegetation'; groupe('vegetation').add(veg); objets.push(veg); jeter.push(touf, mv);
    var nu = groupe('nuage'); nu.visible = false;
    if (q.nuage) { var N = q.nuage, p = new Int32Array(octets(N.p)), P3 = new Float32Array(N.n * 3); for (i = 0; i < N.n * 3; i++) P3[i] = p[i] / N.echelle; var gn = new T.BufferGeometry(); gn.setAttribute('position', new T.BufferAttribute(P3, 3)); var mn = new T.PointsMaterial({ size: .09, color: 0x4fd2ff }); nu.add(new T.Points(gn, mn)); jeter.push(gn, mn); }
    var conf = {}, orig = [], cAfaire = ['roche', 'murs', 'equipements', 'lampes'];
    function calque(nom, oui) { if (nom === 'confiance') { objets.forEach(function (o, i) { if (!orig[i]) orig[i] = o.material; var k = NIVEAU_T[o.userData.partie]; if (!k || /relief|lointain|vegetation/.test(o.userData.partie)) return; if (oui) { conf[k] = conf[k] || new T.MeshBasicMaterial({ color: { A: 0x3fbf78, B: 0xf0a82c, C: 0xe4604c }[k], side: T.DoubleSide }); o.material = conf[k]; } else o.material = orig[i]; }); return; }
      if (nom === 'portails') { ['portail-est', 'portail-ouest', 'murs', 'massif'].forEach(function (n) { if (calques[n]) calques[n].visible = !!oui; }); return; }
      if (nom === 'montagne') { ['relief', 'lointain', 'vegetation'].forEach(function (n) { calques[n].visible = !!oui; }); return; }
      if (calques[nom]) calques[nom].visible = !!oui; }
    var fantome = null;
    return { groupe: G, calques: calques, calque: calque,
      /* vue en coupe : la montagne devient un voile, le tube s'éclaire */
      coupe: function (oui) { U.uCoupe.value = oui ? 1 : 0; var o = calques.relief.children[0]; if (oui && !fantome) fantome = new T.MeshBasicMaterial({ color: 0x6f8a72, wireframe: true, transparent: true, opacity: .09, depthWrite: false }); if (oui) { o.userData.mat = o.userData.mat || o.material; o.material = fantome; } else if (o.userData.mat) o.material = o.userData.mat; calques.lointain.visible = calques.vegetation.visible = !oui && calques.relief.visible; if (calques.massif) calques.massif.visible = !oui; },
      niveauC: function (oui) { cAfaire.forEach(function (n) { if (calques[n]) calques[n].visible = !!oui; }); },
      regler: function (r) { if (r.mouille != null) { U.uMouille.value = r.mouille; route.roughness = .9 - .7 * r.mouille; route.color.setHex(0x3c3d40).multiplyScalar(1 - .35 * r.mouille); } if (r.jour) U.uJour.value.copy(r.jour); if (r.phares != null) U.uPhares.value = r.phares ? 1 : 0; },
      fiche: function (ray) { var vus = objets.filter(function (o) { var p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }), h = ray.intersectObjects(vus).filter(function (h) { if (!/relief|lointain|vegetation/.test(h.object.userData.partie)) return true; var s = Z.sonde(h.point.x, h.point.z); return !(s.s > -1.2 && s.s < L + 1.2 && Math.abs(s.t) < IN.largeur / 2 + .6 && h.point.y - Z.altitude(s.s) < IN.hauteur + .75); })[0]; if (!h) return null; var f = Z.fiche(h.object.userData.partie, h.point); f.point = h.point; return f; },
      liberer: function () { q.scene.remove(G); jeter.forEach(function (o) { o.dispose(); }); if (fantome) fantome.dispose(); Object.keys(conf).forEach(function (k) { conf[k].dispose(); }); } };
  }

  var regles = ['Sous la roche le laser aérien ne voit rien : la forme d’un tunnel se lit sur une vue dans l’axe, son échelle se croise entre au moins deux sources, et la marge s’écrit.', 'Sur une image à 360°, vérifier où se trouve l’avant de la voiture avant tout calcul : ici il était à 90° du centre.', 'Caler une photo sur la ligne du ciel, redresser les murs, puis comparer le modèle à la photo depuis le même point de vue avant de dire une façade finie.', 'Écrire toutes les hauteurs d’une zone dans le même repère (altitude moins la base) : un mur resté en altitude absolue flotte dans le ciel sans aucune erreur.', 'Projeter ce qu’on a relevé sur une photo qui n’a pas servi au relevé : une pose fausse de 5 m se voit tout de suite.', 'Vérifier la pose d’une photo par un point du laser (mât, angle de mur) avant d’y lire de petits objets.', 'Une fissure se pose sur le vrai sol mesuré, avec son tracé lu sur photo ; là où aucune photo ne montre la chaussée, ne rien dessiner.', 'Jamais inventer : chaque objet a sa fiche (source, date, méthode, précision, confiance).', 'Garder 10 % des points LiDAR hors du calcul et contrôler dessus.', 'La marche d’une bordure se voit dans le LiDAR HD : la mesurer avant de prendre une norme.', 'Un mât fin ne renvoie qu’un à trois points : le placer sur l’écho, sinon par deux photos, et dire ± 1,5 m.', 'L’orthophoto ne dit pas la nature d’un revêtement : la vérifier sur une photo de rue.', 'Les marquages vont dans une image en mètres, jamais en plaques posées sur la route : pas de scintillement.', 'Le sens de circulation se tranche avec une photo, pas avec une seule base.', 'Avant d’ajuster un bord sur la marche laser, rendre la demi-maille de la grille lue (10 cm) et rejeter les ajustements en bout de recherche : ce sont du bruit.', 'Une rue ou un parking se maille par triangles contraints sur ses bords ; un parking ne se met pas dans une bande le long d’un axe.', 'Une rangée de places se compte sur les lignes, sinon sur les voitures garées, et la fiche le dit ; ce qui est caché par un arbre va dans « à relever ».', 'L’intensité du laser (points sol à retour unique) sépare l’herbe, le béton et l’enrobé, même sous les arbres : poser le bord d’une pelouse sur ce saut.', 'Une voie partagée n’est pas une piste : regarder le panneau et la photo avant de peindre un marquage vélo.', 'Un bâtiment se fait des pans de toit du laser, une façade d’une photo recalée sur la ligne du ciel puis redressée sur le plan du mur ; un mur sous un balcon ou un débord n’est pas au bord du toit.', 'Après avoir lu une façade, projeter les ouvertures sur une autre photo : l’erreur de plan saute aux yeux.', 'Le pied d’un palmier n’est mesuré que si les échos du tronc battent le hasard ; sinon le dire dans la fiche.', 'Ne reproduire ni enseigne, ni marque, ni fresque.', 'Un arbre se fait de son houppier mesuré au laser ; ses branches poussent vers les vrais points de feuillage, et la fiche dit que tronc et branches sont en niveau C.', 'L’espèce d’un arbre se dit seulement si une photo la montre ; sinon « espèce non relevée ».', 'Un sens de circulation demande deux preuves ; le trajet daté d’une voiture de relevé en est une bonne, et il a corrigé la place du Général de Gaulle.', 'Pour pouvoir vendre un jeu : seulement des données en Licence Ouverte (IGN, photos Panoramax etalab-2.0) ; ni OpenStreetMap (ODbL) ni photo CC BY-SA, dont le partage obligatoire suivrait le jeu.', 'Afficher les crédits : IGN et Panoramax (Licence Ouverte 2.0).'];
  /* 1.14 (26 déc. 2026, demande de KWélafé : « doter la voirie de compétences boostées par l'IA ») : les compétences d'apprentissage et de vision
     qui préparent les données d'une ville avant le jeu. Ce sont des outils hors ligne (outils/kwfx-voirie/ia/), pas un modèle de langage :
     régression, classes apprises sur l'infrarouge et le laser, décomposition intrinsèque de la photo. Chaque compétence dit ce qu'elle mesure et ce qu'elle devine. */
  var IA = [
    { id: 'soleil-du-vol', outil: 'outils/kwfx-voirie/ia/delumer.py', fait: 'retrouve la direction du soleil au moment de la photo aérienne par régression sur le relief LiDAR (ombrage et ombres portées)', niveau: 'B' },
    { id: 'classes-de-sol', outil: 'outils/kwfx-voirie/ia/delumer.py', fait: 'range chaque pixel dans une classe de sol apprise sur l’infrarouge (BD ORTHO IRC) et la hauteur de la végétation (MNH du LiDAR HD)', niveau: 'B' },
    { id: 'delumination', outil: 'outils/kwfx-voirie/ia/delumer.py', fait: 'sépare la photo en couleur propre et lumière du vol, retire les ombres figées des remparts ; au fond des ombres, couleur des arbres éclairés voisins et grain des houppiers tiré du MNH', niveau: 'C dans les ombres profondes (couleur reconstituée), B ailleurs' },
    { id: 'relief-fin', outil: 'outils/kwfx-voirie/ia/delumer.py', fait: 'normales du relief à 1,6 m et part du ciel visible, cuites depuis le LiDAR HD, pour que le soleil du jeu éclaire chaque ravine', niveau: 'A (mesure)' },
    { id: 'ombres-objets', outil: 'outils/kwfx-voirie/ia/ombres_objets.py', fait: 'retire de la photo les ombres des bâtiments et des arbres : ombre possible calculée sur le LiDAR (MNT + MNH) avec le soleil du vol retrouvé sur la ville, confirmée par la photo, éclairée par le rapport soleil / ombre mesuré au bout des ombres, teinte ramenée à celle du sol voisin', niveau: 'B (couleur du sol sous l’ombre reconstituée)' },
    { id: 'parois', outil: 'KwFX_SOLS 1.5', fait: 'sur une paroi, les sols photographiés sont projetés de côté et la photo étirée est adoucie', niveau: 'C (nature du sol devinée sur la couleur, sauf carte relevée)' }
  ];
  regles.push('Le jeu dessine les ombres de ses bâtiments et de ses arbres : retirer celles de la photo (outils/kwfx-voirie/ia/ombres_objets.py) ; le soleil du vol se cherche sur les ombres de la ville, et le rapport soleil / ombre se mesure au bout des ombres, sur le même sol.');
  regles.push('Avant de poser une photo aérienne sur un relief : la délumer (outils/kwfx-voirie/ia/delumer.py), sinon les ombres du jour du vol restent figées sur les remparts ; une ombre reconstituée est de niveau C et se dit.');
  var savoir = { sujet: 'voirie : les vraies routes de La Réunion d’après des mesures', version: VERSION, date: '2026-12-24', moduleNom: 'kwelafe-fx-voirie.js',
    resume: 'Une route réelle reconstruite depuis le LiDAR HD (chaussée, dévers, bordures), l’orthophoto (marquages) et des photos de rue libres (mobilier), avec une fiche et un niveau de confiance par objet, des flaques dans les vrais creux, les trottoirs, la voie partagée et les bords plantés séparés par l’intensité du laser, les bâtiments, leurs façades relevées sur photo, les palmiers, les arbres et les vacoas un par un, et un contrôle sur des points gardés à part.',
    quand: ['jeu ou atelier qui se passe sur une vraie rue de l’île', 'rouler, marcher ou traverser à un endroit précis', 'montrer une route mouillée, la nuit ou en coupe'], regles: regles,
    sources: ['IGN LiDAR HD, BD ORTHO, BD TOPO (Licence Ouverte 2.0)', 'Panoramax, photos en Licence Ouverte 2.0, regardées et jamais copiées', 'IISR, 7e partie, version consolidée du 4 avril 2025'],
    limites: ['Deux zones de Saint-Denis : le Barachois et le rond-point du boulevard Jean Jaurès.', 'Façades sur cour et rues de l’arrière : murs unis, ouvertures non relevées. Arbres : espèce à confirmer par un botaniste, troncs vus par le laser pour une vingtaine seulement.', 'Sols non relevés (terrains privés, îlot en chantier, dessous des grands arbres) : habillés par l’orthophoto et nommés « sol non relevé ».', 'Fissures : seulement celles vues sur photo libre, au carrefour de la rue Juliette Dodu ; largeur en niveau C.', 'Cotes fines du mobilier et usure en niveau C.', 'Fluidité sur iPhone et iPad non mesurée.'] };
  global.KwFX_VOIRIE = { version: VERSION, lire: lire, lireViaduc: lireViaduc, creerViaduc: creerViaduc, lireTunnel: lireTunnel, creerTunnel: creerTunnel, lireVolumes: lireVolumes, hauteurVolume: hauteurVolume, volumesTriangles: volumesTriangles, points: points, creer: creer, couleurEcart: couleurEcart, TRAITS: TRAITS, dessinerTuile: dessinerTuile, dessinerRues: dessinerRues, regles: regles, savoir: savoir, ia: IA };
  if (global.KwFX_SAVOIRS && global.KwFX_SAVOIRS.ajouter) global.KwFX_SAVOIRS.ajouter(savoir, global.KwFX_VOIRIE);
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_VOIRIE;
})(typeof window !== 'undefined' ? window : globalThis);
