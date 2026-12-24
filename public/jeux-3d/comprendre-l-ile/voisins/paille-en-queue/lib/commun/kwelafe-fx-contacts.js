/*!
 * KwFX Contacts v1.2 : ce qui se touche ne se traverse pas (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Demande de KWélafé : un chat ne met pas la tête dans un tronc, ses pattes ne s'enfoncent pas dans le sol, on ne traverse pas un caillou,
 * deux oiseaux ne tiennent pas dans la même place, un arbre ne flotte pas, on ne voit pas à travers les objets, et le décor réagit à qui passe.
 *
 *   const C = KwFX_CONTACTS;
 *   const S = C.solide({ THREE, boite: [[-6, -1, -6], [6, 5, 6]] });  S.ajouter(arbre) ; S.ajouter(rochersEnInstances) ; S.ranger();
 *   S.proche(x, y, z, R, o)       // le point de surface le plus proche à moins de R : { p, n, d } ; d est négatif si on est dedans ; null si rien
 *   S.pousser(centre, rayon, o)   // le déplacement qui sort une boule de la matière (vecteur), ou null
 *   S.rayon(origine, direction, longueur, o)   // le premier contact sur une ligne : { t, n } ou null ; un 5e argument (t, nx, ny, nz) reçoit tous les contacts, dans le désordre
 *   const h = C.solMaille(THREE, meshDuSol, repli)   // la hauteur du sol TEL QU'IL EST DESSINÉ, triangle par triangle, et non celle de la formule
 *   C.asseoir(h, x, z, r)         // la hauteur où poser un tronc de rayon r pour que rien ne flotte, même sur une pente
 *   C.volumes(THREE, animal)      // les boules qui remplissent un modèle à os, relevées sur ses vrais sommets, attachées à ses os
 *   C.degager(S, h, camera, cible, proche)   // l'œil ne traverse ni le sol ni la matière
 *   C.demeleur({ sol })          // les feuilles, fleurs et fruits d'une plante calculée ne se traversent plus, ni les tiges, ni les gaulettes, ni la terre (KwFX_POTAGER)
 *   C.traverse(S, G, matrice)   // combien un modèle posé là passe à travers le décor : G range des lignes qui partent de ses os et finissent sur sa peau (insectes, petits animaux)
 *   C.eviter(S, p, d, o)         // en vol : tourne la direction d pour contourner ce qui est devant, et tient sa distance
 *   C.foulage({ THREE })          // uniformes et morceau de shader : l'herbe et les feuilles mortes s'écartent sous les pas, le feuillage frémit
 *
 * Les solides sont les triangles que la carte graphique dessine, rangés dans une grille : pas de cylindre approché, donc pas d'écart entre ce
 * qu'on voit et ce qui arrête. Le feuillage n'est pas un solide : il plie.
 * Limites : ce n'est pas un moteur physique (voir KwFX_CORPS et KwFX_RAPIER) ; les solides ne bougent pas une fois rangés.
 */
(function (global) {
  'use strict';
  if (global.KwFX_CONTACTS) return;
  var VERSION = '1.2', PI = Math.PI, SOUPLE = /feuille|petale|herbe|aile|etamine|baie|fleur|mousse|palme|herbier|epi\b|algue|fruit|argent|mangue|seve|lampe|halo/i;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ------------------------------------------------------------ les triangles d'un objet, en mètres dans le monde */
  function sommets(g) { var a = g.attributes.position, n = a.count, t = new Float32Array(n * 3), i; for (i = 0; i < n; i++) { t[i * 3] = a.getX(i); t[i * 3 + 1] = a.getY(i); t[i * 3 + 2] = a.getZ(i); } return t; }
  /* parcourt les triangles : f(ax, ay, az, bx, by, bz, cx, cy, cz) ; une instance = un exemplaire */
  function triangles(THREE, obj, garder, dansBoite, f) {
    obj.updateWorldMatrix(true, true); var M = new THREE.Matrix4(), P = new THREE.Matrix4();
    obj.traverse(function (m) {
      if (!m.isMesh || m.isSkinnedMesh || !garder(m)) return; var g = m.geometry, V = sommets(g), ix = g.index ? g.index.array : null, n = ix ? ix.length : V.length / 3, W = new Float32Array(V.length), k, i, N = m.isInstancedMesh ? m.count : 1; if (!g.boundingSphere) g.computeBoundingSphere(); var bs = g.boundingSphere, c = new THREE.Vector3();
      for (k = 0; k < N; k++) {
        if (m.isInstancedMesh) { m.getMatrixAt(k, P); M.multiplyMatrices(m.matrixWorld, P); } else M.copy(m.matrixWorld); var e = M.elements, r = bs.radius * M.getMaxScaleOnAxis(); c.copy(bs.center).applyMatrix4(M); if (!dansBoite(c.x, c.y, c.z, r)) continue;
        for (i = 0; i < V.length; i += 3) { var x = V[i], y = V[i + 1], z = V[i + 2]; W[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } var inv = M.determinant() < 0;
        for (i = 0; i < n; i += 3) { var a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + (inv ? 2 : 1)] : i + (inv ? 2 : 1)) * 3, d = (ix ? ix[i + (inv ? 1 : 2)] : i + (inv ? 1 : 2)) * 3; f(W[a], W[a + 1], W[a + 2], W[b], W[b + 1], W[b + 2], W[d], W[d + 1], W[d + 2]); }
      }
    });
  }

  /* ------------------------------------------------------------ la matière */
  function solide(o) {
    var THREE = o.THREE, B0 = o.boite[0], B1 = o.boite[1], T = new Float32Array(9 * 4096), nt = 0, c = o.cellule || .16, nx, ny, nz, deb = null, lis = null, vu = null, tour = 0;
    while (Math.ceil((B1[0] - B0[0]) / c) * Math.ceil((B1[1] - B0[1]) / c) * Math.ceil((B1[2] - B0[2]) / c) > (o.cases || 420000)) c *= 1.15; nx = Math.max(1, Math.ceil((B1[0] - B0[0]) / c)); ny = Math.max(1, Math.ceil((B1[1] - B0[1]) / c)); nz = Math.max(1, Math.ceil((B1[2] - B0[2]) / c));
    function dur(m) { var n = [].concat(m.material).map(function (x) { return x && x.name || ''; }).join(' '); return !SOUPLE.test(n + ' ' + m.name); }
    var S = { cellule: c, boite: o.boite, n: 0, V3: THREE.Vector3 };
    S.ajouter = function (obj, garder) {
      triangles(THREE, obj, garder || o.garder || dur, function (x, y, z, r) { return x + r > B0[0] && x - r < B1[0] && y + r > B0[1] && y - r < B1[1] && z + r > B0[2] && z - r < B1[2]; }, function (ax, ay, az, bx, by, bz, cx, cy, cz) {
        if (Math.max(ax, bx, cx) < B0[0] || Math.min(ax, bx, cx) > B1[0] || Math.max(ay, by, cy) < B0[1] || Math.min(ay, by, cy) > B1[1] || Math.max(az, bz, cz) < B0[2] || Math.min(az, bz, cz) > B1[2]) return;
        if (nt * 9 + 9 > T.length) { var q = new Float32Array(T.length * 2); q.set(T); T = q; } var i = nt * 9; T[i] = ax; T[i + 1] = ay; T[i + 2] = az; T[i + 3] = bx; T[i + 4] = by; T[i + 5] = bz; T[i + 6] = cx; T[i + 7] = cy; T[i + 8] = cz; nt++;
      }); S.n = nt; return S;
    };
    function cases(t, f) { var i = t * 9, x0 = borne(Math.floor((Math.min(T[i], T[i + 3], T[i + 6]) - B0[0]) / c), 0, nx - 1), x1 = borne(Math.floor((Math.max(T[i], T[i + 3], T[i + 6]) - B0[0]) / c), 0, nx - 1), y0 = borne(Math.floor((Math.min(T[i + 1], T[i + 4], T[i + 7]) - B0[1]) / c), 0, ny - 1), y1 = borne(Math.floor((Math.max(T[i + 1], T[i + 4], T[i + 7]) - B0[1]) / c), 0, ny - 1), z0 = borne(Math.floor((Math.min(T[i + 2], T[i + 5], T[i + 8]) - B0[2]) / c), 0, nz - 1), z1 = borne(Math.floor((Math.max(T[i + 2], T[i + 5], T[i + 8]) - B0[2]) / c), 0, nz - 1); for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) f((z * ny + y) * nx + x); }
    /* rangement : chaque triangle dans les cases qu'il touche (comptage, puis remplissage) */
    S.ranger = function () { var N = nx * ny * nz, t, i, s = 0; deb = new Int32Array(N + 1); for (t = 0; t < nt; t++) cases(t, function (k) { deb[k + 1]++; }); for (i = 0; i < N; i++) deb[i + 1] += deb[i]; lis = new Int32Array(deb[N]); var ou = deb.slice(0, N); for (t = 0; t < nt; t++) cases(t, function (k) { lis[ou[k]++] = t; }); vu = new Int32Array(nt); T = T.slice(0, nt * 9); return S; };
    /* point d'un triangle le plus proche (Ericson, Real-Time Collision Detection) */
    var q = [0, 0, 0];
    function surTriangle(i, px, py, pz) {
      var ax = T[i], ay = T[i + 1], az = T[i + 2], abx = T[i + 3] - ax, aby = T[i + 4] - ay, abz = T[i + 5] - az, acx = T[i + 6] - ax, acy = T[i + 7] - ay, acz = T[i + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz, v, w;
      if (d1 <= 0 && d2 <= 0) { q[0] = ax; q[1] = ay; q[2] = az; return; } var bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { q[0] = ax + abx; q[1] = ay + aby; q[2] = az + abz; return; }
      var vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3 || 1e-12); q[0] = ax + abx * v; q[1] = ay + aby * v; q[2] = az + abz * v; return; }
      var cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { q[0] = ax + acx; q[1] = ay + acy; q[2] = az + acz; return; }
      var vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { w = d2 / (d2 - d6 || 1e-12); q[0] = ax + acx * w; q[1] = ay + acy * w; q[2] = az + acz * w; return; }
      var va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1e-12); q[0] = ax + abx + (acx - abx) * w; q[1] = ay + aby + (acy - aby) * w; q[2] = az + abz + (acz - abz) * w; return; }
      var dn = 1 / (va + vb + vc || 1e-12); v = vb * dn; w = vc * dn; q[0] = ax + abx * v + acx * w; q[1] = ay + aby * v + acy * w; q[2] = az + abz * v + acz * w;
    }
    S.proche = function (px, py, pz, R, r) {
      if (!lis || px + R < B0[0] || px - R > B1[0] || py + R < B0[1] || py - R > B1[1] || pz + R < B0[2] || pz - R > B1[2]) return null;
      var x0 = borne(Math.floor((px - R - B0[0]) / c), 0, nx - 1), x1 = borne(Math.floor((px + R - B0[0]) / c), 0, nx - 1), y0 = borne(Math.floor((py - R - B0[1]) / c), 0, ny - 1), y1 = borne(Math.floor((py + R - B0[1]) / c), 0, ny - 1), z0 = borne(Math.floor((pz - R - B0[2]) / c), 0, nz - 1), z1 = borne(Math.floor((pz + R - B0[2]) / c), 0, nz - 1), m = R * R, qx = 0, qy = 0, qz = 0, sx = 0, sy = 0, sz = 0, fort = -1, trouve = false; tour++;
      for (var z = z0; z <= z1; z++) for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var k = (z * ny + y) * nx + x; for (var j = deb[k], f = deb[k + 1]; j < f; j++) { var t = lis[j]; if (vu[t] === tour) continue; vu[t] = tour; var i = t * 9; surTriangle(i, px, py, pz); var dx = px - q[0], dy = py - q[1], dz = pz - q[2], d = dx * dx + dy * dy + dz * dz; if (d > m * 1.0002 + 1e-12) continue;
        var ux = T[i + 3] - T[i], uy = T[i + 4] - T[i + 1], uz = T[i + 5] - T[i + 2], wx = T[i + 6] - T[i], wy = T[i + 7] - T[i + 1], wz = T[i + 8] - T[i + 2], Nx = uy * wz - uz * wy, Ny = uz * wx - ux * wz, Nz = ux * wy - uy * wx, L = Math.sqrt(Nx * Nx + Ny * Ny + Nz * Nz); if (L < 1e-12) continue; Nx /= L; Ny /= L; Nz /= L; var ac = Math.abs(Nx * dx + Ny * dy + Nz * dz) / (Math.sqrt(d) || 1);          // sur une arête, la face qui regarde le mieux le point donne le sens
        if (trouve && d > m * .9998 - 1e-12 && ac <= fort) continue; m = Math.min(m, d); trouve = true; fort = ac; qx = q[0]; qy = q[1]; qz = q[2]; sx = Nx; sy = Ny; sz = Nz; } }
      if (!trouve) return null; r = r || {}; var ex = px - qx, ey = py - qy, ez = pz - qz, l = Math.sqrt(ex * ex + ey * ey + ez * ez), s = ex * sx + ey * sy + ez * sz >= 0 ? 1 : -1; r.x = qx; r.y = qy; r.z = qz; r.d = l * s; if (l > 1e-7) { r.nx = ex / l * s; r.ny = ey / l * s; r.nz = ez / l * s; } else { r.nx = sx; r.ny = sy; r.nz = sz; } return r;
    };
    var _r = {};
    S.pousser = function (p, rayon, v) { var h = S.proche(p.x, p.y, p.z, rayon, _r); if (!h || h.d >= rayon) return null; var k = rayon - h.d; v = v || new THREE.Vector3(); return v.set(h.nx * k, h.ny * k, h.nz * k); };
    /* une ligne : on avance de case en case */
    S.rayon = function (a, d, L, r, tous) {
      if (!lis) return null; var t0 = 0, t1 = L, i, A = [a.x, a.y, a.z], D = [d.x, d.y, d.z]; for (i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (A[i] < B0[i] || A[i] > B1[i]) return null; continue; } var u = (B0[i] - A[i]) / D[i], w = (B1[i] - A[i]) / D[i]; if (u > w) { var s = u; u = w; w = s; } t0 = Math.max(t0, u); t1 = Math.min(t1, w); } if (t0 > t1) return null; tour++;
      var N = [nx, ny, nz], I = [0, 0, 0], pas = [0, 0, 0], tm = [1e9, 1e9, 1e9], td = [1e9, 1e9, 1e9], best = null; for (i = 0; i < 3; i++) { var x = A[i] + D[i] * (t0 + 1e-6); I[i] = borne(Math.floor((x - B0[i]) / c), 0, N[i] - 1); if (Math.abs(D[i]) > 1e-9) { pas[i] = D[i] > 0 ? 1 : -1; tm[i] = (B0[i] + (I[i] + (pas[i] > 0 ? 1 : 0)) * c - A[i]) / D[i]; td[i] = c / Math.abs(D[i]); } }
      for (var garde = 0; garde < 4000; garde++) {
        var k = (I[2] * ny + I[1]) * nx + I[0]; for (var j = deb[k]; j < deb[k + 1]; j++) { var t = lis[j]; if (vu[t] === tour) continue; vu[t] = tour; i = t * 9; var e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2], px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, de = e1x * px + e1y * py + e1z * pz; if (Math.abs(de) < 1e-14) continue; var iv = 1 / de, tx = a.x - T[i], ty = a.y - T[i + 1], tz = a.z - T[i + 2], U = (tx * px + ty * py + tz * pz) * iv; if (U < -1e-6 || U > 1 + 1e-6) continue; var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, V = (d.x * qx + d.y * qy + d.z * qz) * iv; if (V < -1e-6 || U + V > 1 + 1e-6) continue; var tt = (e2x * qx + e2y * qy + e2z * qz) * iv; if (tous) { if (tt > 1e-6 && tt <= L) tous(tt, e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x); continue; } if (tt > 1e-6 && tt <= L && (!best || tt < best.t)) { best = r || {}; best.t = tt; best.nx = e1y * e2z - e1z * e2y; best.ny = e1z * e2x - e1x * e2z; best.nz = e1x * e2y - e1y * e2x; } }
        var m = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2); if (best && best.t <= tm[m]) break; if (tm[m] > t1) break; I[m] += pas[m]; if (I[m] < 0 || I[m] >= N[m]) break; tm[m] += td[m];
      }
      if (best) { var l = Math.hypot(best.nx, best.ny, best.nz) || 1; best.nx /= l; best.ny /= l; best.nz /= l; } return best;
    };
    /* le dessus d'un objet bas (caillou, souche) sous une patte : la hauteur du premier solide en descendant depuis y0, ou null */
    var _a = null, _b = null; S.dessus = function (x, z, y0, y1) { _a = _a || new THREE.Vector3(); _b = _b || new THREE.Vector3(0, -1, 0); _a.set(x, y0, z); var h = S.rayon(_a, _b, y0 - y1, _r); return h ? y0 - h.t : null; };
    return S;
  }

  /* ------------------------------------------------------------ le sol tel qu'il est dessiné */
  /* Deux grilles de recherche : fine près du centre, large au loin. Hors du maillage, la formule de repli répond. */
  function solMaille(THREE, mesh, repli, o) {
    o = o || {}; var T = [], X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; triangles(THREE, mesh, function () { return true; }, function () { return true; }, function (ax, ay, az, bx, by, bz, cx, cy, cz) { T.push(ax, ay, az, bx, by, bz, cx, cy, cz); X0 = Math.min(X0, ax, bx, cx); X1 = Math.max(X1, ax, bx, cx); Z0 = Math.min(Z0, az, bz, cz); Z1 = Math.max(Z1, az, bz, cz); }); T = new Float32Array(T); var n = T.length / 9, C = o.centre || [0, 0], RP = Math.min(o.pres || 24, Math.max(X1 - X0, Z1 - Z0) / 2 + 1);
    function grille(x0, z0, x1, z1, nb) { var c = Math.max((x1 - x0), (z1 - z0)) / nb, nx = Math.max(1, Math.ceil((x1 - x0) / c)), nz = Math.max(1, Math.ceil((z1 - z0) / c)), N = nx * nz, deb = new Int32Array(N + 1), lis, t;
      function cases(t, f) { var i = t * 9, a = Math.floor((Math.min(T[i], T[i + 3], T[i + 6]) - x0) / c), b = Math.floor((Math.max(T[i], T[i + 3], T[i + 6]) - x0) / c), d = Math.floor((Math.min(T[i + 2], T[i + 5], T[i + 8]) - z0) / c), e = Math.floor((Math.max(T[i + 2], T[i + 5], T[i + 8]) - z0) / c); if (b < 0 || e < 0 || a >= nx || d >= nz) return; for (var z = Math.max(0, d); z <= Math.min(nz - 1, e); z++) for (var x = Math.max(0, a); x <= Math.min(nx - 1, b); x++) f(z * nx + x); }
      for (t = 0; t < n; t++) cases(t, function (k) { deb[k + 1]++; }); for (var i = 0; i < N; i++) deb[i + 1] += deb[i]; lis = new Int32Array(deb[N]); var ou = deb.slice(0, N); for (t = 0; t < n; t++) cases(t, function (k) { lis[ou[k]++] = t; });
      return function (x, z) { var a = Math.floor((x - x0) / c), b = Math.floor((z - z0) / c); if (a < 0 || b < 0 || a >= nx || b >= nz) return null; var k = b * nx + a, m = null; for (var j = deb[k]; j < deb[k + 1]; j++) { var i = lis[j] * 9, x1_ = T[i], z1_ = T[i + 2], ux = T[i + 3] - x1_, uz = T[i + 5] - z1_, vx = T[i + 6] - x1_, vz = T[i + 8] - z1_, de = ux * vz - uz * vx; if (Math.abs(de) < 1e-12) continue; var px = x - x1_, pz = z - z1_, u = (px * vz - pz * vx) / de, v = (ux * pz - uz * px) / de; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; var y = T[i + 1] + u * (T[i + 4] - T[i + 1]) + v * (T[i + 7] - T[i + 1]); if (m === null || y > m) m = y; } return m; }; }
    var pres = grille(C[0] - RP, C[1] - RP, C[0] + RP, C[1] + RP, 128), loin = grille(X0, Z0, X1 + 1e-3, Z1 + 1e-3, 96);
    var h = function (x, z) { var y = Math.abs(x - C[0]) < RP && Math.abs(z - C[1]) < RP ? pres(x, z) : null; if (y === null) y = loin(x, z); return y === null ? (repli ? repli(x, z) : 0) : y; }; h.triangles = n; h.repli = repli; return h;
  }
  /* Poser un tronc de rayon r : la hauteur du point le plus bas de son pied. Rien ne flotte du côté de la descente. */
  function asseoir(h, x, z, r) { var y = h(x, z), i, a; for (i = 0; i < 8; i++) { a = i * PI / 4; y = Math.min(y, h(x + Math.sin(a) * r, z + Math.cos(a) * r)); } return y; }

  /* ------------------------------------------------------------ le volume d'un animal : des boules attachées à ses os */
  /* o : { racine (objet qui porte les os), mailles (SkinnedMesh à lire), os: { nom: os }, exclure (noms d'os sans volume : pattes, ailes, queue) }
   * Le modèle doit être dans sa pose de repos, sans rotation. Chaque boule : { o: os, c: centre dans l'os, r: rayon, z: place le long du corps, tete: vrai pour la tête }. */
  function volumes(THREE, o) {
    var v = new THREE.Vector3(), P = [], ex = o.exclure || /pied|doigt|inf|sup|main|pouce|orteil|griffe|aile|remige|bras|avant|cuisse|jambe|tarse|^d\d|queue|moustache|paupiere|oreille|huppe|plume|membrane|_pe_|_pi_|langue|humerus|radius|carpe|metac|phal|filet/i;
    o.racine.updateWorldMatrix(true, true); var inv = new THREE.Matrix4().copy(o.racine.matrixWorld).invert();
    o.mailles.forEach(function (m) { if (!m.isSkinnedMesh) return; var g = m.geometry, n = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pas = Math.max(1, Math.floor(n / 2600)), B = m.skeleton.bones; m.skeleton.update(); for (var i = 0; i < n; i += pas) { var b = 0, w = -1, k; for (k = 0; k < 4; k++) { var q = sw.getComponent(i, k); if (q > w) { w = q; b = si.getComponent(i, k); } } var bo = B[b]; if (!bo || ex.test(bo.name)) continue; m.getVertexPosition(i, v); m.localToWorld(v); v.applyMatrix4(inv); P.push([v.x, v.y, v.z, bo.name]); } });
    if (P.length < 12) return []; var tete = P.filter(function (p) { return /tete|bec|mandibule|machoire|crane|museau|gueule/i.test(p[3]); }), corps = P.filter(function (p) { return tete.indexOf(p) < 0; }), R = [];
    function boules(L, nb, t) { if (L.length < 6) return; var z0 = 1e9, z1 = -1e9; L.forEach(function (p) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }); var lo = z1 - z0; if (!(lo > 0)) return; for (var j = 0; j < nb; j++) { var a = z0 + lo * j / nb, b = z0 + lo * (j + 1) / nb, q = L.filter(function (p) { return p[2] >= a - lo * .02 && p[2] <= b + lo * .02; }); if (q.length < 4) continue; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, nom = {}; q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); nom[p[3]] = (nom[p[3]] || 0) + 1; }); var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (a + b) / 2, d = q.map(function (p) { return Math.hypot(p[0] - cx, p[1] - cy); }).sort(function (e, f) { return e - f; }), os = Object.keys(nom).sort(function (e, f) { return nom[f] - nom[e]; })[0]; R.push({ os: os, w: new THREE.Vector3(cx, cy, cz), r: Math.max(d[Math.floor(d.length * .88)], (b - a) * .45), z: cz, tete: !!t }); } }
    /* un corps long (anguille) demande plus de boules, sinon un autre passe entre deux */
    boules(corps, 5, false); if (R.length) { var zz = corps.map(function (p) { return p[2]; }), lg = Math.max.apply(null, zz) - Math.min.apply(null, zz), rq = corps.map(function (p) { var o = corps.filter(function (y) { return Math.abs(y[2] - p[2]) < lg * .02; }).map(function (y) { return y[1]; }); return Math.max.apply(null, o) - Math.min.apply(null, o); }).sort(function (x, y) { return x - y; })[corps.length >> 1], nb = Math.min(14, Math.round(lg / Math.max(rq, 1e-4) * .8)); if (nb > 6) { R.length = 0; boules(corps, nb, false); } } boules(tete, 3, true); var W = o.racine.matrixWorld, iv = new THREE.Matrix4(), e = o.racine.matrixWorld.getMaxScaleOnAxis();
    return R.map(function (b) { var bo = o.os[b.os]; b.o = bo; b.w.applyMatrix4(W); b.c = b.w.clone().applyMatrix4(iv.copy(bo.matrixWorld).invert()); b.r *= e; b.p = new THREE.Vector3(); return b; });
  }
  function placerVolumes(L) { for (var i = 0; i < L.length; i++) L[i].p.copy(L[i].c).applyMatrix4(L[i].o.matrixWorld); return L; }

  /* ------------------------------------------------------------ l'œil */
  /* La caméra reste hors de la matière : si un solide passe entre elle et ce qu'elle regarde de tout près, elle se met devant ; dans tous les cas elle garde sa distance de vue proche. */
  var _c = null, _d = null, _e = {}; function degager(S, h, cam, cible, marge, o) {
    var V = cam.position.constructor; _c = _c || new V(); _d = _d || new V(); o = o || {}; var i, p = cam.position; for (i = 0; i < 4; i++) { var q = S && S.proche(p.x, p.y, p.z, marge, _e); if (!q || q.d >= marge) break; var k = marge - q.d + 1e-4; p.x += q.nx * k; p.y += q.ny * k; p.z += q.nz * k; }
    /* dedans, loin de toute paroi : on revient vers ce qu'on regarde jusqu'à ressortir */
    if (S && cible) { _d.copy(p).sub(cible); var L = _d.length(); if (L > 1e-4) { _d.divideScalar(L); var t = S.rayon(p, _c.copy(_d).negate(), L, _e); if (t && t.nx * _d.x + t.ny * _d.y + t.nz * _d.z < 0) { /* on touche d'abord l'envers d'une face : l'œil est dans la matière */ p.addScaledVector(_d, -(t.t + marge)); } } }
    if (h) { var y = h(p.x, p.z) + marge; if (p.y < y) p.y = y; } return p;
  }
  /* L'œil hors des animaux : chaque boule de l'animal repousse la caméra. */
  function horsDe(L, cam, marge) { var p = cam.position; L.forEach(function (b) { var dx = p.x - b.p.x, dy = p.y - b.p.y, dz = p.z - b.p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), m = b.r + marge; if (d < m && d > 1e-6) { var k = (m - d) / d; p.x += dx * k; p.y += dy * k; p.z += dz * k; } }); return p; }

  /* ------------------------------------------------------------ poser un modèle dans un feuillage serré, voler sans rien traverser */
  /* G : lignes [ax, ay, az, bx, by, bz, ...] dans le repère du modèle, d'un os vers un point de sa peau. Une ligne coupée = ce point est de l'autre côté d'une feuille ou dans le bois.
     Rend la somme des profondeurs, plus « pas » par ligne coupée : zéro veut dire que rien ne se traverse. */
  var _t0 = null, _t1 = null, _tr = {}; function traverse(S, G, M, pas, max) {
    if (!S || !G) return 0; var V = S.V3; _t0 = _t0 || new V(); _t1 = _t1 || new V(); var n = 0, i; pas = pas || 0; for (i = 0; i < G.length; i += 6) {
      _t0.set(G[i], G[i + 1], G[i + 2]).applyMatrix4(M); _t1.set(G[i + 3], G[i + 4], G[i + 5]).applyMatrix4(M).sub(_t0); var l = _t1.length(); if (l < 1e-6) continue; _t1.multiplyScalar(1 / l); var h = S.rayon(_t0, _t1, l, _tr); if (h) { n += pas + Math.abs((l - h.t) * (h.nx * _t1.x + h.ny * _t1.y + h.nz * _t1.z)); if (n > max) return n; } } return n;
  }
  /* o : rayon (la distance à garder), loin (jusqu'où il regarde devant), force. Rend vrai si la direction a changé. */
  var _ev = {}; function eviter(S, p, d, o) {
    if (!S) return false; var R = o.rayon, F = o.force || 1, x = d.x, y = d.y, z = d.z, vu = false, h = S.rayon(p, d, o.loin, _ev), s, k;
    if (h) { k = (1 - h.t / o.loin) * F; s = h.nx * d.x + h.ny * d.y + h.nz * d.z > 0 ? -1 : 1; var c = -s * (h.nx * d.x + h.ny * d.y + h.nz * d.z); x += h.nx * s * k * (.6 + 1.2 * c); y += h.ny * s * k * (.6 + 1.2 * c) + k * c * .7; z += h.nz * s * k * (.6 + 1.2 * c); if (c > .9) { x += -h.nz * k * .5; z += h.nx * k * .5; } vu = true; }
    h = R > 0 ? S.proche(p.x, p.y, p.z, R, _ev) : null; if (h) { var ex = p.x - h.x, ey = p.y - h.y, ez = p.z - h.z, l = Math.sqrt(ex * ex + ey * ey + ez * ez); if (l > 1e-5) { k = (1 - l / R) * 1.6 * F / l; x += ex * k; y += ey * k; z += ez * k; vu = true; } }
    if (vu) { s = Math.sqrt(x * x + y * y + z * z) || 1; d.set(x / s, y / s, z / s); } return vu;
  }

  /* ------------------------------------------------------------ le décor réagit : herbe et feuilles mortes sous les pas, feuillage qui frémit */
  /* Les corps proches sont donnés au shader sous forme de boules (x, y, z, rayon). Ce qui est souple s'écarte et se couche, puis se relève lentement. */
  function foulage(o) {
    var THREE = o.THREE, N = o.n || 16, F = { n: N, u: { kwCorps: { value: [] }, kwChoc: { value: [] }, kwH: { value: 0 }, kwBrise: { value: .2 } } }, tr = [], t = 0, chocs = []; for (var i = 0; i < N; i++) F.u.kwCorps.value.push(new THREE.Vector4(0, -999, 0, .001)); for (i = 0; i < 4; i++) F.u.kwChoc.value.push(new THREE.Vector4(0, -999, 0, 0));
    F.tete = 'uniform vec4 kwCorps[' + N + ']; uniform vec4 kwChoc[4]; uniform float kwH, kwBrise;\n';
    /* à mettre après #include <begin_vertex> ; kp : base de la touffe dans le monde, w : le sommet dans le monde ; le bas reste planté */
    F.corps = 'vec3 kwPlier(vec3 w, float base) { vec3 q = vec3(0.); for (int i = 0; i < ' + N + '; i++) { vec4 b = kwCorps[i]; vec3 e = w - b.xyz; float hh = max(0., w.y - base); float d = length(e.xz), r = b.w * 1.25; if (d < r && e.y < b.w && e.y > -4. * b.w) { float k = 1. - d / r; vec2 s = d > 1e-4 ? e.xz / d : vec2(1., 0.); q.xz += s * min(k * r * .8, hh * .9); float plat = max(0., w.y - (b.y - b.w * .92)); q.y -= min(min(plat, hh * .85), hh) * smoothstep(0., .35, k); } } return q; }\n' +
      'vec3 kwFremir(vec3 w, float t) { vec3 q = vec3(0.); for (int i = 0; i < 4; i++) { vec4 b = kwChoc[i]; float k = b.w * exp(-dot(w - b.xyz, w - b.xyz) * 14.); q += k * vec3(sin(t * 31. + w.y * 40.), cos(t * 27. + w.x * 37.), sin(t * 23. + w.z * 41.)) * .012; } return q; }\n' +
      /* le feuillage d'un arbre : il s'ouvre autour du corps d'un oiseau, frémit quand il se pose, et bouge à peine dans le vent */
      'vec3 kwEcarter(vec3 w) { vec3 q = vec3(sin(kwH * 1.6 + w.x * 2.1 + w.z * 1.3) + .5 * sin(kwH * 4.3 + w.y * 7.), .4 * sin(kwH * 2.3 + w.x * 3.7), cos(kwH * 1.3 + w.z * 2.4)) * .0022 * (.3 + 2. * kwBrise); for (int i = 0; i < ' + N + '; i++) { vec4 b = kwCorps[i]; vec3 e = w - b.xyz; float d = length(e), r = b.w * 1.12 + .004; if (d < r) q += (d > 1e-4 ? e / d : vec3(0., 1., 0.)) * (r - d); } return q; }\n';
    /* L : boules des animaux [{ p: Vector3, r }] ; la trace garde les places d'il y a une seconde, qui s'effacent */
    F.maj = function (dt, L, oeil, vent) { t += dt; F.u.kwH.value = t; if (vent != null) F.u.kwBrise.value += (vent - F.u.kwBrise.value) * Math.min(1, dt * 2); tr.forEach(function (x) { x.a += dt; }); tr = tr.filter(function (x) { return x.a < 1.6; }); F.pas = (F.pas || 0) - dt; if (F.pas < 0) { F.pas = .32; L.forEach(function (b) { if (b.bas) tr.push({ x: b.p.x, y: b.p.y, z: b.p.z, r: b.r, a: 0 }); }); if (tr.length > 24) tr.splice(0, tr.length - 24); }
      var q = L.map(function (b) { return [b.p.x, b.p.y, b.p.z, b.r]; }).concat(tr.map(function (x) { return [x.x, x.y + x.r * x.a / 1.6 * .9, x.z, x.r * (1 - x.a / 1.6)]; })); if (oeil && q.length > N) q.sort(function (a, b) { return Math.hypot(a[0] - oeil.x, a[2] - oeil.z) - Math.hypot(b[0] - oeil.x, b[2] - oeil.z); }); for (var i = 0; i < N; i++) { var b = q[i], v = F.u.kwCorps.value[i]; if (b) v.set(b[0], b[1], b[2], Math.max(b[3], .001)); else v.set(0, -999, 0, .001); }
      chocs.forEach(function (c) { c.f *= Math.pow(.5, dt / .28); }); chocs = chocs.filter(function (c) { return c.f > .02; }); for (i = 0; i < 4; i++) { var c = chocs[i]; F.u.kwChoc.value[i].set(c ? c.x : 0, c ? c.y : -999, c ? c.z : 0, c ? c.f : 0); } };
    F.choc = function (p, f) { chocs.unshift({ x: p.x, y: p.y, z: p.z, f: f == null ? 1 : f }); if (chocs.length > 4) chocs.length = 4; }; F.chocs = function () { return chocs.length; };
    return F;
  }


  /* ------------------------------------------------------------ les feuilles : chacune à sa place */
  /* Calcul pur (Node ou page). Une feuille : { b: attache [x,y,z], T: triangles rétrécis (n × 9), V: sommets, R: portée } */
  function uneFeuille(T, b) { var R = 0, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (var i = 0; i < T.length; i += 3) { var d = Math.hypot(T[i] - b[0], T[i + 1] - b[1], T[i + 2] - b[2]); if (d > R) R = d; for (var k = 0; k < 3; k++) { if (T[i + k] < bb[k]) bb[k] = T[i + k]; if (T[i + k] > bb[k + 3]) bb[k + 3] = T[i + k]; } } return { b: b, T: T, bb: bb, R: R }; }
  /* pos : sommets ; ix : triangles ; attache(P, a, z) rend l'extrémité tenue par le bois ; etroit : part de la largeur gardée (le bord transparent d'une image ne compte pas) */
  function decouper(pos, ix, o) {
    o = o || {}; var N = pos.length / 3, pa = new Int32Array(N), i, j, k, cle = new Map(), et = o.etroit == null ? .74 : o.etroit; for (i = 0; i < N; i++) pa[i] = i; function rac(q) { while (pa[q] !== q) q = pa[q] = pa[pa[q]]; return q; }
    for (i = 0; i < N; i++) { k = Math.round(pos[i * 3] * 2e4) + '_' + Math.round(pos[i * 3 + 1] * 2e4) + '_' + Math.round(pos[i * 3 + 2] * 2e4); j = cle.get(k); if (j == null) cle.set(k, i); else pa[rac(i)] = rac(j); } for (i = 0; i < ix.length; i += 3) { var r0 = rac(ix[i]); pa[rac(ix[i + 1])] = r0; pa[rac(ix[i + 2])] = r0; }
    var G = new Map(); for (i = 0; i < ix.length; i += 3) { k = rac(ix[i]); if (!G.has(k)) G.set(k, []); G.get(k).push(ix[i], ix[i + 1], ix[i + 2]); }
    var L = []; G.forEach(function (t) {
      var V = Array.from(new Set(t)), P = V.map(function (v) { return [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]; }), a = P[0], z = P[0], d = -1; P.forEach(function (p) { var l = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); if (l > d) { d = l; z = p; } }); d = -1; P.forEach(function (p) { var l = Math.hypot(p[0] - z[0], p[1] - z[1], p[2] - z[2]); if (l > d) { d = l; a = p; } }); if (!(d > 0)) return;
      function bout(q) { var c = [0, 0, 0], n = 0; P.forEach(function (p) { if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < d * .10) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; } }); return [c[0] / n, c[1] / n, c[2] / n]; } a = bout(a); z = bout(z); if (o.attache && !o.attache(a, z)) { var w = a; a = z; z = w; }
      /* la nervure : la moyenne des sommets, tranche par tranche ; on rapproche les bords d'elle */
      var ax = [z[0] - a[0], z[1] - a[1], z[2] - a[2]], l2 = ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2], NB = 9, ne = []; for (i = 0; i < NB; i++) ne.push([0, 0, 0, 0]); function part(p) { return Math.min(NB - 1, Math.max(0, Math.round(((p[0] - a[0]) * ax[0] + (p[1] - a[1]) * ax[1] + (p[2] - a[2]) * ax[2]) / l2 * (NB - 1)))); } P.forEach(function (p) { var q = ne[part(p)]; q[0] += p[0]; q[1] += p[1]; q[2] += p[2]; q[3]++; });
      var T = new Float64Array(t.length * 3); t.forEach(function (v, n) { var p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], q = ne[part(p)]; for (var c = 0; c < 3; c++) T[n * 3 + c] = q[c] / q[3] + (p[c] - q[c] / q[3]) * et; });
      /* près de l'attache, les feuilles d'un bouquet se serrent pour de vrai : on ne compte pas ce bout-là */
      var pied = Math.sqrt(l2) * (o.pied == null ? .10 : o.pied), G2 = []; for (i = 0; i < T.length; i += 9) if (Math.hypot((T[i] + T[i + 3] + T[i + 6]) / 3 - a[0], (T[i + 1] + T[i + 4] + T[i + 7]) / 3 - a[1], (T[i + 2] + T[i + 5] + T[i + 8]) / 3 - a[2]) > pied) for (j = 0; j < 9; j++) G2.push(T[i + j]); if (G2.length) T = Float64Array.from(G2); var f = uneFeuille(T, a); f.V = V; f.t = t; f.long = Math.sqrt(l2); f.bout = z; L.push(f);
    }); return L;
  }
  function segTri(p, ip, iq, q, k) { var ax = q[k], ay = q[k + 1], az = q[k + 2], e1x = q[k + 3] - ax, e1y = q[k + 4] - ay, e1z = q[k + 5] - az, e2x = q[k + 6] - ax, e2y = q[k + 7] - ay, e2z = q[k + 8] - az, dx = p[iq] - p[ip], dy = p[iq + 1] - p[ip + 1], dz = p[iq + 2] - p[ip + 2], hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, de = e1x * hx + e1y * hy + e1z * hz; if (de > -1e-14 && de < 1e-14) return false; var f = 1 / de, sx = p[ip] - ax, sy = p[ip + 1] - ay, sz = p[ip + 2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return false; var qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) return false; var t = f * (e2x * qx + e2y * qy + e2z * qz); return t >= 0 && t <= 1; }
  function triTri(p, i, q, j) { for (var c = 0; c < 3; c++) { if (Math.min(p[i + c], p[i + 3 + c], p[i + 6 + c]) > Math.max(q[j + c], q[j + 3 + c], q[j + 6 + c]) || Math.max(p[i + c], p[i + 3 + c], p[i + 6 + c]) < Math.min(q[j + c], q[j + 3 + c], q[j + 6 + c])) return false; } return segTri(p, i, i + 3, q, j) || segTri(p, i + 3, i + 6, q, j) || segTri(p, i + 6, i, q, j) || segTri(q, j, j + 3, p, i) || segTri(q, j + 3, j + 6, p, i) || segTri(q, j + 6, j, p, i); }
  function croisent(A, B) { for (var c = 0; c < 3; c++) if (A.bb[c] > B.bb[c + 3] || A.bb[c + 3] < B.bb[c]) return false; for (var i = 0; i < A.T.length; i += 9) for (var j = 0; j < B.T.length; j += 9) if (triTri(A.T, i, B.T, j)) return true; return false; }
  /* une feuille tournée autour de son attache : q quaternion [x,y,z,w], s échelle */
  function tournee(f, q, s) { var T = new Float64Array(f.T.length), b = f.b; for (var i = 0; i < T.length; i += 3) { var x = (f.T[i] - b[0]) * s, y = (f.T[i + 1] - b[1]) * s, z = (f.T[i + 2] - b[2]) * s, tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); T[i] = b[0] + x + q[3] * tx + q[1] * tz - q[2] * ty; T[i + 1] = b[1] + y + q[3] * ty + q[2] * tx - q[0] * tz; T[i + 2] = b[2] + z + q[3] * tz + q[0] * ty - q[1] * tx; } var g = uneFeuille(T, b); g.q = q; g.s = s; return g; }
  function casier(L, pas) { var M = new Map(); function cles(bb, f) { for (var x = Math.floor(bb[0] / pas); x <= Math.floor(bb[3] / pas); x++) for (var y = Math.floor(bb[1] / pas); y <= Math.floor(bb[4] / pas); y++) for (var z = Math.floor(bb[2] / pas); z <= Math.floor(bb[5] / pas); z++) f(x + '_' + y + '_' + z); } L.forEach(function (f, i) { cles(f.bb, function (k) { if (!M.has(k)) M.set(k, []); M.get(k).push(i); }); });
    return { voisins: function (bb) { var S = new Set(); cles(bb, function (k) { var l = M.get(k); if (l) l.forEach(function (i) { S.add(i); }); }); return S; }, bouge: function (i, avant, apres) { cles(avant, function (k) { var l = M.get(k), j = l ? l.indexOf(i) : -1; if (j >= 0) l.splice(j, 1); }); cles(apres, function (k) { if (!M.has(k)) M.set(k, []); M.get(k).push(i); }); } }; }
  /* Écarter les feuilles qui se croisent : chacune tourne un peu autour de son attache, du plus petit angle qui la libère. o.bois : triangles du bois (Float64Array), o.passes, o.max (radians), o.graine.
   * Rend { feuilles: [{ q, s, ote }], avant, apres }. Le bois ne compte pas près de l'attache. */
  function separer(L, o) {
    o = o || {}; var N = L.length, g = o.graine || 7, i, p; function al() { g = (g * 1103515245 + 12345) % 2147483648; return g / 2147483648; } if (!N) return { feuilles: [], avant: 0, apres: 0 };
    var lm = L.map(function (f) { return f.long; }).sort(function (a, b) { return a - b; })[N >> 1], C = L.map(function (f) { return Object.assign(uneFeuille(f.T, f.b), { q: [0, 0, 0, 1], s: 1 }); }), K = casier(C, lm * .6), bois = null; if (o.bois && o.bois.length) { var B = []; for (i = 0; i < o.bois.length; i += 9) B.push(uneFeuille(o.bois.subarray(i, i + 9), [o.bois[i], o.bois[i + 1], o.bois[i + 2]])); bois = casier(B, lm * .6); }
    function gene(f, i, borneN) { var n = 0; K.voisins(f.bb).forEach(function (j) { if (j === i || n >= borneN || C[j].ote) return; if (Math.hypot(C[j].b[0] - f.b[0], C[j].b[1] - f.b[1], C[j].b[2] - f.b[2]) > f.R + C[j].R) return; if (croisent(f, C[j])) n++; }); if (bois && n < borneN) { var W = null; bois.voisins(f.bb).forEach(function (j) { if (n >= borneN) return; if (!W) { var l = L[i].long * .22, t = []; for (var k = 0; k < f.T.length; k += 9) { var x = (f.T[k] + f.T[k + 3] + f.T[k + 6]) / 3 - f.b[0], y = (f.T[k + 1] + f.T[k + 4] + f.T[k + 7]) / 3 - f.b[1], z = (f.T[k + 2] + f.T[k + 5] + f.T[k + 8]) / 3 - f.b[2]; if (Math.hypot(x, y, z) > l) for (var c = 0; c < 9; c++) t.push(f.T[k + c]); } W = uneFeuille(Float64Array.from(t), f.b); } if (W.T.length && croisent(W, B[j])) n += .5; }); } if (o.vides && n < borneN) for (var v = 0; v < o.vides.length; v++) if (dansVide(f, o.vides[v])) { n++; break; } return n; }
    /* un perchoir garde un peu de place libre : la feuille passe à côté de l'oiseau, pas dans sa tête. o.vides : [[x, y, z, rayon]] */
    function dansVide(f, s) { for (var c = 0; c < 3; c++) if (f.bb[c] > s[c] + s[3] || f.bb[c + 3] < s[c] - s[3]) return false; for (var i = 0; i < f.T.length; i += 9) { var T = f.T, k = [0, 3, 6]; for (var a = 0; a < 3; a++) { var u = i + k[a], w = i + k[(a + 1) % 3], x = T[w] - T[u], y = T[w + 1] - T[u + 1], z = T[w + 2] - T[u + 2], l = x * x + y * y + z * z, t = l ? borne(((s[0] - T[u]) * x + (s[1] - T[u + 1]) * y + (s[2] - T[u + 2]) * z) / l, 0, 1) : 0; if (Math.hypot(T[u] + x * t - s[0], T[u + 1] + y * t - s[1], T[u + 2] + z * t - s[2]) < s[3]) return true; } } return false; }
    function compte() { var n = 0; for (var i = 0; i < N; i++) if (!C[i].ote) K.voisins(C[i].bb).forEach(function (j) { if (j > i && !C[j].ote && croisent(C[i], C[j])) n++; }); return n; }
    var avant = compte(), MX = o.max || .75, faites = 0; for (p = 0; p < (o.passes == null ? 14 : o.passes); p++) {
      var A = []; for (i = 0; i < N; i++) if (!C[i].ote) { var n = gene(C[i], i, 99); if (n) A.push([i, n]); } if (!A.length) break; A.sort(function (a, b) { return b[1] - a[1]; }); faites = p + 1; var amp = MX * Math.min(1.4, .3 + p * .09), sm = p < 4 ? .94 : p < 9 ? .84 : .66;
      A.forEach(function (e) { var i = e[0], n0 = gene(C[i], i, 99); if (!n0) return; var best = C[i], note = n0 + .0001, fini = false; for (var t = 0; t < 26 && !fini; t++) { var x = al() * 2 - 1, y = al() * 2 - 1, z = al() * 2 - 1, l = Math.hypot(x, y, z) || 1, an = amp * (.15 + .85 * (t + 1) / 26) * (.6 + .4 * al()), s = 1 - (1 - sm) * al(), h = Math.sin(an / 2) / l, f = tournee(L[i], [x * h, y * h, z * h, Math.cos(an / 2)], s), n = gene(f, i, note); if (n < note - .001) { note = n; best = f; if (!n) fini = true; } } if (best !== C[i]) { K.bouge(i, C[i].bb, best.bb); C[i] = best; } });
    }
    if (o.oter !== false) for (i = 0; i < N; i++) { if (!C[i].ote && gene(C[i], i, 1) >= 1) C[i].ote = true; }
    return { feuilles: C.map(function (f) { return { q: f.q, s: f.s, ote: !!f.ote }; }), avant: avant, apres: compte(), otees: C.filter(function (f) { return f.ote; }).length, passes: faites };
  }

  /* ------------------------------------------------------------ les organes d'une plante calculée (KwFX_POTAGER) : feuilles, fleurs, fruits, tiges, gaulettes, terre */
  /* Chaque organe est tenu par son attache. Celui qui traverse un voisin tourne un peu autour d'elle, du plus petit angle qui le libère ; un fruit peut aussi pendre un peu plus bas ou plus loin
   * (son pédoncule s'allonge d'autant). Rien n'est retiré. Calcul pur, en petits morceaux : D.avancer(ms) rend true quand c'est fini.
   * D.organe({ forme: { pos, ix }, m: matrice 4 × 4 en colonnes, kx, genre: 'feuille' | 'fleur' | 'fruit' | 'fixe', e: { q, s, d } déjà trouvé, cle, bas }) ; D.bois(a, b, r0, r1) ; D.sol = (x, z) => hauteur. */
  var ANGLES = { feuille: [.10, .20, .32, .46, .62, .80, 1], fleur: [.12, .28, .5, .75], fruit: [.10, .22, .38, .7, 1.1, 1.45] }, PIED = { feuille: .15, fleur: .22, fruit: .10, fixe: 0 };
  function demeleur(o) {
    o = o || {}; var L = [], D = { sol: o.sol || null }, G = null, file = null, pos = 0, tour = 0, change = 0, tours = o.tours || 7, g = o.graine || 7, etat = 0, mis = 0, nb0 = 0; function al() { g = (g * 1103515245 + 12345) % 2147483648; return g / 2147483648; }
    function poser(f, q, s, d, T) {   /* les triangles de l'organe, tourné, dans le monde */
      var V = f.V, n = V.length, b = f.b, bx = 1e9, by = 1e9, bz = 1e9, cx = -1e9, cy = -1e9, cz = -1e9, a = q[0], c = q[1], e = q[2], w = q[3], ox = b[0] + d[0], oy = b[1] + d[1], oz = b[2] + d[2]; for (var i = 0; i < n; i += 3) { var x = V[i] * s, y = V[i + 1] * s, z = V[i + 2] * s, tx = 2 * (c * z - e * y), ty = 2 * (e * x - a * z), tz = 2 * (a * y - c * x), X = ox + x + w * tx + c * tz - e * ty, Y = oy + y + w * ty + e * tx - a * tz, Z = oz + z + w * tz + a * ty - c * tx; T[i] = X; T[i + 1] = Y; T[i + 2] = Z; if (X < bx) bx = X; if (X > cx) cx = X; if (Y < by) by = Y; if (Y > cy) cy = Y; if (Z < bz) bz = Z; if (Z > cz) cz = Z; } return [bx, by, bz, cx, cy, cz];
    }
    function bornes(T) { var n = T.length / 9, B = new Float64Array(n * 6); for (var i = 0; i < n; i++) for (var c = 0; c < 3; c++) { var x = T[i * 9 + c], y = T[i * 9 + 3 + c], z = T[i * 9 + 6 + c]; B[i * 6 + c] = x < y ? x < z ? x : z : y < z ? y : z; B[i * 6 + 3 + c] = x > y ? x > z ? x : z : y > z ? y : z; } return B; }
    function touche(T, bb, B) {
      var b = B.bb; if (bb[0] > b[3] || bb[3] < b[0] || bb[1] > b[4] || bb[4] < b[1] || bb[2] > b[5] || bb[5] < b[2]) return false; var U = B.T, t = B.tb || (B.tb = bornes(U)), nb = 0, P = touche.P, a0 = bb[0], a1 = bb[1], a2 = bb[2], a3 = bb[3], a4 = bb[4], a5 = bb[5], j, i, k;
      for (j = 0; j < t.length; j += 6) if (t[j] <= a3 && t[j + 3] >= a0 && t[j + 1] <= a4 && t[j + 4] >= a1 && t[j + 2] <= a5 && t[j + 5] >= a2) P[nb++] = j; if (!nb) return false; var b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5];
      for (i = 0; i < T.length; i += 9) {
        var x = T[i], y = T[i + 3], z = T[i + 6], x0 = x < y ? x < z ? x : z : y < z ? y : z, x1 = x > y ? x > z ? x : z : y > z ? y : z; if (x0 > b3 || x1 < b0) continue; x = T[i + 1]; y = T[i + 4]; z = T[i + 7]; var y0 = x < y ? x < z ? x : z : y < z ? y : z, y1 = x > y ? x > z ? x : z : y > z ? y : z; if (y0 > b4 || y1 < b1) continue; x = T[i + 2]; y = T[i + 5]; z = T[i + 8]; var z0 = x < y ? x < z ? x : z : y < z ? y : z, z1 = x > y ? x > z ? x : z : y > z ? y : z; if (z0 > b5 || z1 < b2) continue;
        for (k = 0; k < nb; k++) { j = P[k]; if (t[j] > x1 || t[j + 3] < x0 || t[j + 1] > y1 || t[j + 4] < y0 || t[j + 2] > z1 || t[j + 5] < z0) continue; j = j / 6 * 9; if (segTri(T, i, i + 3, U, j) || segTri(T, i + 3, i + 6, U, j) || segTri(T, i + 6, i, U, j) || segTri(U, j, j + 3, T, i) || segTri(U, j + 3, j + 6, T, i) || segTri(U, j + 6, j, T, i)) return true; }
      } return false;
    }
    touche.P = [];
    D.organe = function (x) {
      var m = x.m, F = x.forme, kx = x.kx == null ? 1 : x.kx, P = F.pos, I = F.ix, n = P.length / 3, W = new Float64Array(n * 3), R = 0, i, c; for (i = 0; i < n; i++) { var u = P[i * 3] * kx, v = P[i * 3 + 1], w = P[i * 3 + 2]; for (c = 0; c < 3; c++) W[i * 3 + c] = m[c] * u + m[4 + c] * v + m[8 + c] * w; R = Math.max(R, Math.hypot(W[i * 3], W[i * 3 + 1], W[i * 3 + 2])); }
      var pied = R * PIED[x.genre], V = []; for (i = 0; i < I.length; i += 3) { var a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3; if (pied && Math.hypot(W[a] + W[b] + W[d], W[a + 1] + W[b + 1] + W[d + 1], W[a + 2] + W[b + 2] + W[d + 2]) / 3 < pied) continue; V.push(W[a], W[a + 1], W[a + 2], W[b], W[b + 1], W[b + 2], W[d], W[d + 1], W[d + 2]); } if (!V.length) return null;
      var e = x.e || { q: [0, 0, 0, 1], s: 1, d: [0, 0, 0] }, f = { V: Float64Array.from(V), b: [m[12], m[13], m[14]], R: R, genre: x.genre, x: x, e: e, neuf: false, T: new Float64Array(V.length), vois: null, mou: x.genre !== 'fixe', glisse: x.genre === 'fruit' && x.glisse !== false ? Math.min(.16, R * 1.1 + .02) : 0 }; f.bb = poser(f, e.q, e.s, e.d, f.T); L.push(f); return f;
    };
    D.bois = function (a, b, r0, r1) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); if (l < 1e-5) return; d = [d[0] / l, d[1] / l, d[2] / l]; var h = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], n = Math.hypot(x[0], x[1], x[2]); x = [x[0] / n, x[1] / n, x[2] / n]; var y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], T = [], N = 5; function p(k, t) { var an = k * 2 * PI / N, r = (t ? r1 : r0) * 1.08, o2 = t ? b : a, c = Math.cos(an) * r, s = Math.sin(an) * r; T.push(o2[0] + x[0] * c + y[0] * s, o2[1] + x[1] * c + y[1] * s, o2[2] + x[2] * c + y[2] * s); } for (var k = 0; k < N; k++) { p(k, 0); p(k + 1, 0); p(k, 1); p(k + 1, 0); p(k + 1, 1); p(k, 1); }
      var bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (var i = 0; i < T.length; i++) { var c = i % 3; if (T[i] < bb[c]) bb[c] = T[i]; if (T[i] > bb[c + 3]) bb[c + 3] = T[i]; } L.push({ genre: 'bois', a: a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2: l * l, r: Math.max(r0, r1), T: Float64Array.from(T), bb: bb, mou: false }); };
    function portee(f) { if (f.V) { var r = f.R + (f.glisse || 0), b = f.b; return f.mou ? [b[0] - r, b[1] - r, b[2] - r, b[0] + r, b[1] + r, b[2] + r] : f.bb; } return f.bb; }
    function ranger() { var r = L.filter(function (f) { return f.V; }).map(function (f) { return f.R; }).sort(function (a, b) { return a - b; }), pas = Math.max(.012, (r[Math.floor(r.length * .6)] || .05) * 1.5); G = { M: new Map(), pas: pas, vu: new Int32Array(L.length).fill(-1) }; L.forEach(function (f, i) { cases(portee(f), function (k) { var l = G.M.get(k); if (!l) G.M.set(k, l = []); l.push(i); }); }); }
    function cases(b, fn) { var p = G.pas; for (var x = Math.floor(b[0] / p); x <= Math.floor(b[3] / p); x++) for (var y = Math.floor(b[1] / p); y <= Math.floor(b[4] / p); y++) for (var z = Math.floor(b[2] / p); z <= Math.floor(b[5] / p); z++) fn((x + 4096) * 67108864 + (y + 4096) * 8192 + z + 4096); }
    /* ceux que l'organe i pourrait toucher ; la tige qui le porte n'en est pas, sauf s'il s'y replie */
    function voisins(i) { var f = L[i], N = [], b = portee(f); cases(b, function (k) { var l = G.M.get(k); if (l) for (var u = 0; u < l.length; u++) { var j = l[u]; if (j === i || G.vu[j] === i) continue; G.vu[j] = i; var h = L[j], c; if (h.genre === 'bois') { var vx = f.b[0] - h.a[0], vy = f.b[1] - h.a[1], vz = f.b[2] - h.a[2], t = borne((vx * h.d[0] + vy * h.d[1] + vz * h.d[2]) / h.l2, 0, 1); if (Math.hypot(vx - h.d[0] * t, vy - h.d[1] * t, vz - h.d[2] * t) < h.r + .004) { if (!touche(f.T, f.bb, h)) N.push(j); continue; } } else if (h.genre === 'fixe' && f.genre === 'fixe' || h.genre === 'fleur' && f.genre === 'fleur' && !o.fleurs) continue; c = portee(h); if (b[0] > c[3] || b[3] < c[0] || b[1] > c[4] || b[4] < c[1] || b[2] > c[5] || b[5] < c[2]) continue; N.push(j); } }); return N; }
    function gene(f, T, bb, max) { var n = 0, V = f.vois; if (D.sol && bb[1] < .10 && f.x.sol !== false) { var pire = 0; for (var i = 0; i < T.length; i += 3) { var h = D.sol(T[i], T[i + 2]) - T[i + 1]; if (h > pire) pire = h; } if (pire > .002) n += 1 + Math.min(1, pire * 12); } for (i = 0; i < V.length && n < max; i++) if (touche(T, bb, L[V[i]])) { n += 1; if (i > 3) { var w = V[i]; V[i] = V[i >> 1]; V[i >> 1] = w; } } return n; }   /* celui qui gêne passe devant : au prochain essai on le sait plus vite */
    var TT = new Float64Array(9);
    function essayer(i) {
      var f = L[i]; if (!f.vois) f.vois = voisins(i); if (TT.length < f.V.length) TT = new Float64Array(f.V.length * 2); var T = TT.subarray(0, f.V.length), n = gene(f, f.T, f.bb, 99); if (!n) return 0; var best = null, note = n, but = tour === 0 ? n * .4 : tour === 1 ? n * .2 : 0,   /* aux deux premiers tours on se contente d'un net mieux : les voisins vont bouger aussi */
        A = ANGLES[f.genre], mx = (o.max || 1) * (f.genre === 'feuille' ? .95 : 1), k, j, u, base = al() * 6.283;
      function un(q, s, d) { var bb = poser(f, q, s, d, T), m = gene(f, T, bb, note); if (m < note) { note = m; best = { q: q, s: s, d: d }; } return note <= but; }
      var fini = false; if (f.glisse && !fini) { var lim = f.glisse, H = [[0, -1, 0]]; for (u = 0; u < 6; u++) H.push([Math.cos(base + u * 1.0472), 0, Math.sin(base + u * 1.0472)]); for (u = 0; u < 5; u++) H.push([Math.cos(base + .5 + u * 1.2566) * .75, -.66, Math.sin(base + .5 + u * 1.2566) * .75]); if (f.x.bas) H = H.slice(1, 7); for (k = 1; k <= 5 && !fini; k++) for (u = 0; u < H.length && !fini; u++) { var r = lim * k / 5 * (.85 + .15 * al()); fini = un([0, 0, 0, 1], 1, [H[u][0] * r, H[u][1] * r, H[u][2] * r]); } }
      for (k = tour < 2 && n > 3 && A.length > 4 ? 2 : 0; k < A.length && !fini && !f.x.bas; k++) { var an = A[k] * mx, nb = k < 2 ? 6 : 9; for (j = 0; j < nb && !fini; j++) { var y = 1 - 2 * (j + .5) / nb, rr = Math.sqrt(1 - y * y), ph = base + j * 2.39996 + k, si = Math.sin(an / 2), s = f.genre === 'feuille' && tour > 1 ? 1 - .05 * Math.min(4, tour) * al() : 1; fini = un([Math.cos(ph) * rr * si, y * si, Math.sin(ph) * rr * si, Math.cos(an / 2)], s, f.genre === 'fruit' ? f.e.d : [0, 0, 0]); } }
      /* un fruit reste au plus près de sa place : on raccourcit le pédoncule tant qu'il ne retouche rien */
      if (best && (best.d[0] || best.d[1] || best.d[2])) { var tb = 0, ht = 1; for (k = 0; k < 5; k++) { var mi = (tb + ht) / 2, dm = [best.d[0] * mi, best.d[1] * mi, best.d[2] * mi], b2 = poser(f, best.q, best.s, dm, T); if (gene(f, T, b2, note + .01) <= note) ht = mi; else tb = mi; } best.d = [best.d[0] * ht, best.d[1] * ht, best.d[2] * ht]; }
      if (best) { f.e = best; f.neuf = true; f.bb = poser(f, best.q, best.s, best.d, f.T); f.tb = null; return note ? 2 : 3; } return 1;
    }
    D.avancer = function (ms) { var deb = Date.now(), fin = deb + (ms || 5); if (etat === 0) { ranger(); file = []; ['fruit', 'fleur', 'feuille'].forEach(function (ge) { L.forEach(function (f, i) { if (f.mou && f.genre === ge) file.push(i); }); }); etat = 1; nb0 = file.length; if (!nb0) etat = 2; } while (etat === 1) { if (pos >= file.length) { file = file.filter(function (i) { return L[i].reste; }); pos = 0; tour++; if (!file.length || change < nb0 * .02 || tour >= tours) { etat = 2; break; } change = 0; } var i = file[pos++], r = essayer(i); if (r > 1) { change++; L[i].reste = true; } else L[i].reste = r === 1; var t = Date.now(); if (t >= fin) break; if (mis + t - deb > (o.duree || 9000)) { etat = 2; break; } } mis += Date.now() - deb; return etat === 2; };
    /** les organes déplacés : [{ cle…, e }] */
    D.resultat = function () { return L.filter(function (f) { return f.neuf; }).map(function (f) { return { x: f.x, e: f.e }; }); };
    D.compte = function () { if (!G) ranger(); var n = 0, t = 0; L.forEach(function (f, i) { if (!f.mou) return; if (!f.vois) f.vois = voisins(i); var a = gene(f, f.T, f.bb, 99); if (a) t++; n += a; }); return { organes: L.filter(function (f) { return f.mou; }).length, genes: t, contacts: n }; };
    return D;
  }

  /* ------------------------------------------------------------ les animaux du Bestiaire (KwFX_BESTIAIRE appelle ces fonctions quand le monde porte M.contacts) */
  /* o : { THREE, monde, sol (maillage du sol), objets (ce qui est solide), marge, bas, haut, cellule, foulage }
   * Rend M.contacts : cap() contourne, corps() arrête, vol() évite en l'air, place() juge un perchoir, finir() garde la tête, le ventre et la queue hors du sol et de la matière. */
  var RX_TETE = /^(tete|mandibule|museau|crete|oeil|oreille|paupiere)/, RX_MEMBRE = /^(ar_|av_|pec_|cuisse|jambe|tarse|d\d|bras|avant|cavant|main|alula|cbras|cmain|pli|uropode|rame|ant\d|antb|p[345]_|pin_|pt_|lobe|caudale|dorsale|ventouse|humerus|radius|poignet|f\d|pouce|orteils|genou|femur|tibia|talon)|^(p|s|t|r)\d/, RX_QUEUE = /^(queue|q)\d+$/;
  /* moteur : [os d'attache, un de chaque côté, points gardés, angle permis, quand : v en l'air, p posé, t toujours, n en nageant] */
  var APP = { vol: [['bras', 1, 7, .95, 'v'], ['queue', 0, 5, .6, 'v'], ['d1', 1, 2, .9, 'p'], ['d2', 1, 2, .9, 'p'], ['d3', 1, 2, .9, 'p'], ['d4', 1, 2, .9, 'p']], chiro: [['bras', 1, 9, .95, 't'], ['cuisse', 1, 3, .5, 't']], nage: [['av_sup', 1, 4, .7, 't'], ['ar_sup', 1, 3, .7, 't'], ['queue', 0, 2, .6, 't']], riviere: [['pec', 1, 3, 1.1, 't'], ['caudale', 0, 3, .7, 't'], ['pin_sup', 1, 5, .7, 't'], ['ant1', 1, 4, .9, 't'], ['antb', 1, 2, .9, 't'], ['uropode', 1, 2, .8, 't'], ['ventouse', 0, 1, .4, 't']], cetace: [['pec', 1, 3, .5, 't']] };
  function animaux(o) {
    var THREE = o.THREE, M = o.monde, V3 = THREE.Vector3, z = M.zone, R0 = Math.min(z.r + (o.marge == null ? 3 : o.marge), 46), S = solide({ THREE: THREE, boite: [[z.c[0] - R0, o.bas == null ? -3 : o.bas, z.c[1] - R0], [z.c[0] + R0, o.haut == null ? z.h + 4 : o.haut, z.c[1] + R0]], cellule: o.cellule || .2, cases: 700000 });
    function voulu(m) { if (m === o.sol || m.userData.kwSouple || !m.visible) return false; var l = [].concat(m.material), n = m.name + ' ' + l.map(function (x) { return x.name || ''; }).join(' '); return !SOUPLE.test(n) && !l.some(function (x) { return x.isShaderMaterial || (x.transparent && x.depthWrite === false) || x.kwEau; }); }
    (o.objets || []).forEach(function (g) { S.ajouter(g, voulu); }); S.ranger();
    /* un solide se dessine des deux côtés : par le bout coupé d'une branche ou sous une pierre, on ne voit pas le jour au travers */
    (o.objets || []).forEach(function (g) { g.traverse(function (m) { if (!m.isMesh || !voulu(m) || m.userData.kwEnvers) return; [].concat(m.material).forEach(function (x) { if (x.side === THREE.FrontSide && !x.transparent) { x.side = THREE.DoubleSide; x.shadowSide = THREE.BackSide; x.needsUpdate = true; } }); }); });
    var K = { solide: S, monde: M, foulage: o.foulage || null, compte: { pousse: 0, tete: 0 } }, a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), f = new V3(), u = new V3(), q = new THREE.Quaternion(), h = {}, HAUT = new V3(0, 1, 0);
    function sol(x, y) { return M.hauteurSol(x, y); }
    /* chercher plus loin que le rayon : une boule entièrement dans le bois ne touche plus la surface, il faut quand même la trouver */
    function pres(x, y, w, r, k) { return S.proche(x, y, w, Math.max(r, Math.min(r * 2.2 + .02 * (k || 1), .5)), h); }
    function duSol(s) { return s.moteur === 'surface' ? !!(M.support && M.support.sol) : s.moteur === 'vol' ? s.mode === 'sol' : s.moteur === 'riviere' ? s.mode === 'pose' : false; }
    K.duSol = duSol;
    /* le dessus d'une pierre basse compte comme du sol pour une patte : on monte dessus au lieu de passer au travers */
    K.marche = function (x, z, pas, y) { if (y == null) y = sol(x, z); var t = S.dessus(x, z, y + pas, y - .01); return t != null && t > y ? t : y; };

    /* une patte ne se pose pas dans un tronc ni dans une grosse pierre : elle glisse à côté */
    K.pied = function (Q, r) { for (var i = 0; i < 3; i++) { if (!S.proche(Q.p.x, Q.p.y + r * .9, Q.p.z, r * 2.5 + .04, h) || h.d >= r) return; var nh = Math.hypot(h.nx, h.nz); if (nh < .3) return; var w = (r - h.d) / nh; Q.p.x += h.nx * w; Q.p.z += h.nz * w; Q.p.y = sol(Q.p.x, Q.p.z); } };
    /* ---- le relevé d'un animal : ses volumes et ses points, une fois par modèle */
    function lire(s, garder, n) {          // points de la peau les plus écartés les uns des autres, attachés à leur os
      var L = [], w = new V3(), inv = new THREE.Matrix4(); (s.niveaux.haut || []).forEach(function (m) { if (!m.isSkinnedMesh) return; var g = m.geometry, N = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pas = Math.max(1, Math.floor(N / 1800)), B = m.skeleton.bones; m.skeleton.update(); for (var i = 0; i < N; i += pas) { var k0 = 0, wm = -1; for (var k = 0; k < 4; k++) { var x = sw.getComponent(i, k); if (x > wm) { wm = x; k0 = si.getComponent(i, k); } } if (!B[k0] || !garder(B[k0].name)) continue; m.getVertexPosition(i, w); m.localToWorld(w); L.push({ os: B[k0].name, w: w.clone() }); } });
      if (!L.length) return []; var bas = L[0]; L.forEach(function (p) { if (p.w.y < bas.w.y) bas = p; }); var R = [bas], D = L.map(function (p) { return p.w.distanceTo(bas.w); }); while (R.length < Math.min(n, L.length)) { var j = 0; for (var i = 1; i < L.length; i++) if (D[i] > D[j]) j = i; if (D[j] <= 0) break; R.push(L[j]); for (i = 0; i < L.length; i++) D[i] = Math.min(D[i], L[i].w.distanceTo(L[j].w)); }
      return R.map(function (p) { return { os: p.os, w: p.w, c: p.w.clone().applyMatrix4(inv.copy(s.os[p.os].matrixWorld).invert()) }; });
    }
    function relever(s) {
      var P = { corps: [], tete: [], vol: [], queue: [], pieds: {} }, sq = s.moteur === 'surface' || s.moteur === 'branche', qu = function (n) { return sq && RX_QUEUE.test(n) || n === 'queue'; };
      P.vol = volumes(THREE, { racine: s.objet, mailles: s.niveaux.haut || [], os: s.os, exclure: { test: function (n) { return RX_MEMBRE.test(n) || qu(n); } } }).map(function (v) { return { os: v.os, c: v.c, r: v.r / s.taille, z: v.z, y: v.w.y / s.taille, tete: v.tete }; });
      P.corps = lire(s, function (n) { return !RX_TETE.test(n) && !RX_MEMBRE.test(n) && !qu(n) && n !== 'langue'; }, 14); P.tete = lire(s, function (n) { return RX_TETE.test(n); }, 12); if (s.moteur === 'surface') P.membres = lire(s, function (n) { return RX_MEMBRE.test(n); }, 20);
      ['av', 'ar'].forEach(function (k) { ['G', 'D'].forEach(function (g) { var l = lire(s, function (n) { return n === k + '_pied_' + g || n === k + '_doigts_' + g; }, 1); if (l.length) P.pieds[k + g] = l[0].w.y; }); });
      var noms = Object.keys(s.os).filter(function (n) { return sq && RX_QUEUE.test(n) || (s.moteur === 'riviere' && /^c\d+$/.test(n)); }).sort(function (x, y) { return +x.replace(/\D/g, '') - +y.replace(/\D/g, ''); }); if (noms.length > 2) {
        var ra = {}; noms.forEach(function (n) { ra[n] = []; }); (s.niveaux.haut || []).forEach(function (m) { if (!m.isSkinnedMesh) return; var g = m.geometry, N = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = m.skeleton.bones, w = new V3(); for (var i = 0; i < N; i += 2) { var k0 = 0, wm = -1; for (var k = 0; k < 4; k++) { var x = sw.getComponent(i, k); if (x > wm) { wm = x; k0 = si.getComponent(i, k); } } var n = B[k0] && B[k0].name; if (!ra[n]) continue; m.getVertexPosition(i, w); m.localToWorld(w); a.setFromMatrixPosition(s.os[n].matrixWorld); var j = noms.indexOf(n); if (noms[j + 1]) b.setFromMatrixPosition(s.os[noms[j + 1]].matrixWorld); else b.copy(a).add(c.copy(a).sub(d.setFromMatrixPosition(s.os[noms[j - 1]].matrixWorld))); c.copy(b).sub(a); var t = borne(d.copy(w).sub(a).dot(c) / (c.lengthSq() || 1), 0, 1); ra[n].push(w.distanceTo(a.addScaledVector(c, t))); } });
        P.queue = noms.map(function (n) { var l = ra[n].sort(function (x, y) { return x - y; }); return { os: n, r: (l.length ? l[Math.floor(l.length * .8)] : .002) / s.taille }; });
      }
      /* ce qui dépasse du corps : ailes, queue, doigts, pinces, antennes, nageoires. Chaque groupe tourne autour de son attache pour rester dehors. */
      P.libres = []; (APP[s.moteur] || []).forEach(function (x) { (x[1] ? ['_G', '_D'] : ['']).forEach(function (g) { var o0 = s.os[x[0] + g]; if (!o0) return; var fa = {}; o0.traverse(function (y) { if (y.isBone) fa[y.name] = 1; }); var l = lire(s, function (n) { return fa[n]; }, x[2]); if (!l.length) return; a.setFromMatrixPosition(o0.matrixWorld); var bras = Math.max.apply(null, l.map(function (y) { return y.w.distanceTo(a); })) / s.taille; P.libres.push({ os: x[0] + g, L: l, bras: bras, max: x[3], quand: x[4] }); }); });
      P.dos = s.moteur === 'vol' || s.moteur === 'chiro' ? lire(s, function (n) { return /^(queue|main|cmain|cbras|t\d|[prs]\d|f\d|avant)/.test(n); }, 16).map(function (y) { return [y.w.x / s.taille, y.w.y / s.taille, y.w.z / s.taille]; }) : [];
      P.rayon = P.vol.length ? Math.max.apply(null, P.vol.map(function (v) { return v.r; })) : .1; P.large = P.vol.length ? Math.max.apply(null, P.vol.filter(function (v) { return !v.tete; }).map(function (v) { return v.r; }).concat([P.rayon * .5])) : .1; P.z0 = Math.min.apply(null, P.vol.map(function (v) { return v.z; }).concat([0])); P.z1 = Math.max.apply(null, P.vol.map(function (v) { return v.z; }).concat([0])); return P;
    }
    /* appelée une fois, l'animal dans sa pose de repos, à l'origine et sans rotation */
    K.mesurer = function (s) {
      if (s.contact) return s.contact; var cle = '_contacts_' + (s.compId || ''), P = s.modele[cle]; if (!P) { s.modele.tailleC = s.taille; var p0 = s.objet.position.clone(), q0 = s.objet.quaternion.clone(), po = {}, k; for (k in s.poids) po[k] = s.poids[k]; var nv = s.niveau, g = s.fiche.riviere && s.fiche.riviere.pont && s.clips.nage ? 'nage' : s.clips.pose && s.moteur !== 'nage' ? 'pose' : s.clips.repos ? 'repos' : s.clips.debout ? 'debout' : Object.keys(s.clips)[0]; s.choisirNiveau('haut'); s.objet.position.set(0, 0, 0); s.objet.quaternion.identity(); var w = {}; w[g] = 1; s.melanger(w, 1e-4, 1); s.mixer.update(0); s.objet.updateMatrixWorld(true); P = s.modele[cle] = relever(s); s.melanger(po, 1e-4, 1); s.mixer.update(0); s.brute = null; s.choisirNiveau(nv || 'haut'); s.objet.position.copy(p0); s.objet.quaternion.copy(q0); s.objet.updateMatrixWorld(true); }
      s.contact = { P: P, L: P.vol.map(function (v) { return { o: s.os[v.os], c: v.c, r: v.r * s.taille, z: v.z, y: v.y, tete: v.tete, p: new V3(0, -99, 0), bas: false }; }), leve: 0, devie: 0, frein: 1, tD: 0, vise: new V3(), tV: 0, res: new V3() }; return s.contact;
    };

    /* ---- à terre : voir l'obstacle de loin, choisir le côté libre */
    function libreA(s, x, z, ang, L, larg, y) {          // longueur libre devant, sur deux lignes à la largeur du corps
      var m = L, sx = Math.sin(ang), cz = Math.cos(ang), i, t; u.set(sx, 0, cz); for (i = -1; i < 2; i++) { a.set(x + cz * larg * i, 0, z - sx * larg * i); a.y = sol(a.x, a.z) + y; b.set(a.x + sx * L, 0, a.z + cz * L); b.y = sol(b.x, b.z) + y; u.copy(b).sub(a); var l = u.length(); u.divideScalar(l); t = S.rayon(a, u, l, h); if (t && t.t < m) m = t.t; if (i === 0 && S.proche(a.x, a.y, a.z, larg * .5, h) && h.d < 0) return 0; } return m;
    }
    /* cap voulu en entrée, cap à suivre en sortie ; c.frein ralentit devant l'obstacle ; reste : distance jusqu'au but */
    K.cap = function (s, voulu, reste, vit, dt) {
      var C = s.contact; if (!C) return voulu; C.tD -= dt; if (C.tD > 0) return voulu + C.devie; C.tD = .07 + .03 * s.r(); var g = s.g || s.p, k = s.taille, lo = (C.P.z1 - C.P.z0) * k, larg = C.P.large * k * 1.12, av = Math.max(0, C.P.z1) * k, L = Math.min(Math.max(lo * 1.5, vit * .55) + av, Math.max(reste, av) + larg * .2), y = Math.max(.35 * (s.haut || lo * .3), .012 * k), best = 0, m = -1e9, i, x = g.x, zz = g.z, n0 = libreA(s, x, zz, voulu, L, larg, y);
      if (n0 >= L * .98) { C.devie *= .5; if (Math.abs(C.devie) < .04) C.devie = 0; if (C.devie && libreA(s, x, zz, voulu + C.devie, L, larg, y) < L * .98) C.devie = 0; C.frein = 1; } else {
        for (i = -7; i < 8; i++) { var da = i * .33, l = i ? libreA(s, x, zz, voulu + da, L, larg, y) : n0, n = Math.min(l / L, 1) * 1.7 - Math.abs(da) * .42 - Math.abs(da - C.devie) * .22; if (l < av * 1.05) n -= 2; if (n > m) { m = n; best = da; C.frein = borne((l - av * .9) / Math.max(L - av, .01) * 1.6, .18, 1); } } C.devie = best; }
      M.animaux.forEach(function (o2) {          // on contourne aussi les autres, par leur dos
        if (o2 === s || !o2.contact || !duSol(o2) || s.fonce || o2 === s.cible || s.cible === o2) return; var g2 = o2.g || o2.p, dx = g2.x - x, dz = g2.z - zz, D = Math.hypot(dx, dz), R = larg + o2.contact.P.large * o2.taille; if (D > R * 3.2 || D < 1e-4 || D > reste) return; var er = Math.atan2(dx, dz) - voulu - C.devie; er = Math.atan2(Math.sin(er), Math.cos(er)); if (Math.abs(er) < Math.atan2(R * 1.15, D)) C.devie += (er > 0 ? -1 : 1) * (Math.atan2(R * 1.3, D) - Math.abs(er)); });
      C.devie = borne(C.devie, -2.4, 2.4); return voulu + C.devie;
    };
    /* le corps ne pénètre rien : chaque volume repousse l'animal, à plat ; rend vrai s'il a fallu pousser */
    K.corps = function (s, cap, dt) {
      var C = s.contact, g = s.g || s.p, k = s.taille, t, i, v, sx = Math.sin(cap), cz = Math.cos(cap), touche = false, dy = g.y; if (!C) return false; var pi = s.mode === 'sol' && s.piedSol, z0 = pi ? -pi.z : 0, H0 = pi ? -pi.y : (s.haut || 0) * k;
      for (t = 0; t < 3; t++) { var px = 0, pz = 0, w = 0; for (i = 0; i < C.L.length; i++) { v = C.L[i]; var r = v.r * (v.tete ? 1.05 : .96), x = g.x + sx * (v.z + z0), zz = g.z + cz * (v.z + z0), y = sol(x, zz) + Math.max(v.r * .8, H0 + v.y * k); if (!pres(x, y, zz, r, s.k) || h.d >= r) continue; var pe = r - h.d, nh = Math.hypot(h.nx, h.nz); if (nh < .25) continue; if (pe > w) { w = pe; px = h.nx / nh * pe; pz = h.nz / nh * pe; } } if (w < 5e-4) break; g.x += px * .9; g.z += pz * .9; touche = true; K.compte.pousse++; }
      if (C.res.lengthSq() > 1e-9) { g.x += C.res.x * .5; g.z += C.res.z * .5; C.res.multiplyScalar(.5); touche = true; }
      M.animaux.forEach(function (o2) {          // deux corps au sol : volume contre volume
        if (o2 === s || !o2.contact || !o2.objet.visible || !duSol(o2) || s.tient || o2.tient || s.colle || o2.prise) return; var g2 = o2.g || o2.p, D = Math.hypot(g2.x - g.x, g2.z - g.z); if (D > (C.P.z1 - C.P.z0) * k + (o2.contact.P.z1 - o2.contact.P.z0) * o2.taille) return; var ml = 0, mx = 0, mz = 0, c2 = o2.cap, s2 = Math.sin(c2), k2 = Math.cos(c2);
        C.L.forEach(function (v) { var x = g.x + sx * v.z, zz = g.z + cz * v.z; o2.contact.L.forEach(function (w2) { var ex = x - (g2.x + s2 * w2.z), ez = zz - (g2.z + k2 * w2.z), l = Math.hypot(ex, ez), R = (v.r + w2.r) * .92; if (l < R && l > 1e-6 && R - l > ml) { ml = R - l; mx = ex / l; mz = ez / l; } }); }); if (ml > 0) { var kk = Math.min(1, dt * 12) * .6; g.x += mx * ml * kk; g.z += mz * ml * kk; } });
      if (touche) g.y = dy; return touche;
    };
    /* un oiseau posé sur l'eau contourne le bois flotté et la berge, et ne passe pas à travers */
    K.flot = function (s) {
      var C = s.contact, p = s.p, k = s.taille, t, i, sx = Math.sin(s.cap), cz = Math.cos(s.cap); if (!C) return; C.tF = (C.tF || 0) - 1 / 30; if ((s.vSBut || 0) > .02) {
        var av = C.P.z1 * k + .35 + s.vS, larg = C.P.large * k, lib = function (x) { return ligne(p, d.set(Math.sin(x), 0, Math.cos(x)), av * 2, larg); };
        if (C.tF > 0) s.capS = C.capF; else if (ligne(p, d.set(Math.sin(s.capS), 0, Math.cos(s.capS)), av, larg) < av) {          // la route est barrée : le côté libre le plus proche, tenu un moment, sinon il hésite sur place derrière un tronc flottant
          var m = -1e9, c0 = s.capS; C.nF = (C.nF || 0) + 1; for (i = 1; i <= 8; i++) [1, -1].forEach(function (z) { var x = c0 + z * i * PI / 8, n = lib(x) / av - i * .10 + (z === C.zF ? .35 : 0); if (n > m) { m = n; C.capF = x; C.zz = z; } }); if (s.t - (C.tZ || -9) > 14) C.nF = 1; C.tZ = s.t; C.zF = C.nF % 6 === 0 ? -C.zz : C.zz; C.tF = .7 + .5 * Math.min(C.nF, 6) * s.r(); s.capS = C.capF; }
      }
      for (t = 0; t < 3; t++) { var w = 0, px = 0, pz = 0; for (i = 0; i < C.P.vol.length; i++) { var v = C.P.vol[i], R = v.r * k * .95; if (!pres(p.x + sx * v.z * k, p.y + v.y * k, p.z + cz * v.z * k, R, s.k) || h.d >= R) continue; var nh = Math.hypot(h.nx, h.nz); if (nh < .2 || R - h.d <= w) continue; w = R - h.d; px = h.nx / nh * w; pz = h.nz / nh * w; } if (w < 5e-4) break; p.x += px * .9; p.z += pz * .9; }
    };
    /* le point calculé sur l'axe du tronc est ramené sur l'écorce telle qu'elle est dessinée */
    K.ecorce = function (Q, R) { if (S.proche(Q.p.x, Q.p.y, Q.p.z, R, h) && h.nx * Q.n.x + h.ny * Q.n.y + h.nz * Q.n.z > .1) { Q.p.set(h.x, h.y, h.z); Q.n.x += h.nx * .5; Q.n.y += h.ny * .5; Q.n.z += h.nz * .5; Q.n.normalize(); } return Q; };
    /* un bond ou une ligne droite : la voie est-elle libre pour ce corps ? */
    K.voie = function (s, de, vers) { var l = Math.hypot(vers.x - de.x, vers.z - de.z); return libreA(s, de.x, de.z, Math.atan2(vers.x - de.x, vers.z - de.z), l + s.contact.P.z1 * s.taille, s.contact.P.large * s.taille, Math.max(.35 * (s.haut || .02), .012)) >= l + s.contact.P.z1 * s.taille * .8; };

    /* ---- en l'air et dans l'eau : le but est déplacé tant que la route n'est pas libre */
    var ESSAIS = [[0, 0], [.45, 0], [-.45, 0], [0, .45], [.9, .1], [-.9, .1], [0, -.35], [1.4, .1], [-1.4, .1], [.5, .6], [-.5, .6], [2.1, .2], [-2.1, .2], [2.8, .3]];
    function ligne(p, dir, L, env) { var m = L, i, t; c.set(dir.z, 0, -dir.x); if (c.lengthSq() < 1e-6) c.set(1, 0, 0); c.normalize(); for (i = -1; i < 2; i++) { a.copy(p).addScaledVector(c, env * i); t = S.rayon(a, dir, L, h); if (t && t.t < m) m = t.t; } return m; }
    K.vol = function (s, but, dt, arret) {
      var C = s.contact, p = s.p; if (!C) return but; var k = s.taille, D = e.copy(but).sub(p), dist = D.length(); C.tV -= dt; if (dist < 1e-3) return but; D.divideScalar(dist); var env = C.P.rayon * k + (s.moteur === 'nage' || s.moteur === 'riviere' ? 0 : .20 * s.fiche.encombrement * s.k), L = Math.max(.25 + env, Math.min((s.allure || 1) * .95 + env, 14)), fin = arret == null ? L : Math.min(L, dist - arret); if (fin < .05) { C.evite = false; return but; }
      if (C.evite && C.tV > 0) return C.vise; var ici = f.set(Math.sin(s.cap), borne((s.vy || 0) / Math.max(s.allure || 1, .3), -.8, .8), Math.cos(s.cap)).normalize(), lb = ligne(p, D, fin, env), li = ligne(p, ici, L * .8, env); if (lb >= fin && li >= L * .8) { C.evite = false; return but; }
      var m = -1e9, bx = 0, by = 0, bz = 0, ab = Math.atan2(D.x, D.z), eb = Math.asin(borne(D.y, -1, 1)); ESSAIS.forEach(function (q0) { var an = ab + q0[0], el = borne(eb + q0[1], -.9, 1.1); d.set(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)); if (p.y + d.y * L < sol(p.x + d.x * L, p.z + d.z * L) + env * .6) return; var l = ligne(p, d, L, env), n = l / L * 2.2 - Math.abs(q0[0]) * .35 - Math.abs(q0[1]) * .4 + .5 * d.dot(ici); if (n > m) { m = n; bx = d.x; by = d.y; bz = d.z; } }); if (m < -1e8) return but; C.evite = true; C.tV = .16; return C.vise.set(p.x + bx * L * 1.4, p.y + by * L * 1.4, p.z + bz * L * 1.4);
    };
    /* depuis un perchoir ou un nid, le côté le plus ouvert : un point au large d'où reprendre l'arrivée de face */
    K.large = function (s, pe, L) {
      if (pe.auLarge) return pe.auLarge; var m = -1e9, o = new V3(pe.p[0], pe.p[1] + .35 * s.k + .1, pe.p[2]), r = null; for (var i = 0; i < 24; i++) { var an = i * PI / 12; [.12, .5].forEach(function (el) { d.set(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)); var l = ligne(o, d, L, s.contact.P.large * s.taille) - el; if (l > m) { m = l; r = [d.x, d.y, d.z]; } }); } return pe.auLarge = [o.x + r[0] * L * .9, o.y + r[1] * L * .9, o.z + r[2] * L * .9];
    };
    /* avant de sauter d'une branche : le cap libre le plus proche de celui où l'oiseau regarde */
    var _ob = {};
    K.partir = function (s) {
      var C = s.contact; if (!C) return s.cap; var p = s.p, L = 1.2 + 2.2 * s.fiche.encombrement * s.k, env = C.P.rayon * s.taille + .22 * s.fiche.encombrement * s.k, m = -1e9, cap = s.cap, i, g = [0, 0];
      for (i = 0; i <= 24; i++) {          // des deux côtés, de proche en proche : la tête et la queue doivent passer pendant qu'il tourne
        var cote = i % 2, an = (cote ? 1 : -1) * Math.ceil(i / 2) * PI / 9, l = 0, n; if (i) { for (var j = 0; j < 2; j++) { q.setFromAxisAngle(HAUT, s.cap + an - (cote ? 1 : -1) * j * PI / 18); C.P.vol.forEach(function (v) { a.set(0, v.y, v.z).multiplyScalar(s.taille).applyQuaternion(q); var R = v.r * s.taille; if (pres(p.x + a.x, p.y + a.y, p.z + a.z, R, s.k) && h.d < R) g[cote] = Math.max(g[cote], R - h.d); }); } }
        [.35, .8].forEach(function (el) { d.set(Math.sin(s.cap + an) * Math.cos(el), Math.sin(el), Math.cos(s.cap + an) * Math.cos(el)); l += ligne(p, d, L, env) / 2; }); n = l / L * 2 - Math.abs(an) * .22 - (i && g[cote] > .006 ? 1 + g[cote] * 30 : 0); if (n > m) { m = n; cap = s.cap + an; }
      }
      return cap;
    };
    /* sortir une boule de la matière, et des autres animaux ; k : force (1 en vol, moins en se posant) */
    K.sortir = function (s, k, avecAutres) {
      var C = s.contact; if (!C) return false; var R = C.P.rayon * s.taille * k, p = s.p, touche = false, i;
      /* à dix mètres par seconde on avance de trente centimètres par image : sans regarder le trajet, on se retrouve de l'autre côté de la roche */
      C.av = C.av || p.clone(); C.avT = C.avT == null ? -9 : C.avT; var lon = C.av.distanceTo(p); if (s.t - C.avT < .12 && lon > R * .6 && lon < 1.6 && R > .002) { d.copy(p).sub(C.av).divideScalar(lon); var ob = S.rayon(C.av, d, lon + R, _ob); if (ob && ob.nx * d.x + ob.ny * d.y + ob.nz * d.z < 0) { var reste = lon + R - ob.t, dn = ob.nx * d.x + ob.ny * d.y + ob.nz * d.z; p.copy(C.av).addScaledVector(d, Math.max(0, ob.t - R)); p.x += (d.x - dn * ob.nx) * reste * .8 + ob.nx * .01; p.y += (d.y - dn * ob.ny) * reste * .8 + ob.ny * .01; p.z += (d.z - dn * ob.nz) * reste * .8 + ob.nz * .01; touche = true; if (s.mode !== 'approche' || !s.ap) { var gx = Math.sin(s.cap) - (Math.sin(s.cap) * ob.nx + Math.cos(s.cap) * ob.nz) * ob.nx, gz = Math.cos(s.cap) - (Math.sin(s.cap) * ob.nx + Math.cos(s.cap) * ob.nz) * ob.nz; if (gx * gx + gz * gz > .01) { var gc = Math.atan2(gx, gz) - s.cap; s.cap += borne(Math.atan2(Math.sin(gc), Math.cos(gc)), -.25, .25); } } } }
      for (i = 0; i < 3 && R > .002; i++) { if (!pres(p.x, p.y, p.z, R, s.k) || h.d >= R) break; var w = R - h.d; p.x += h.nx * w; p.y += h.ny * w; p.z += h.nz * w; touche = true; K.compte.pousse++; var vn = Math.sin(s.cap) * h.nx + Math.cos(s.cap) * h.nz; if (vn < -.2 && s.mode !== 'approche') { var tx = Math.sin(s.cap) - vn * h.nx, tz = Math.cos(s.cap) - vn * h.nz; if (tx * tx + tz * tz > .01) { var dc = Math.atan2(tx, tz) - s.cap; s.cap += borne(Math.atan2(Math.sin(dc), Math.cos(dc)), -.12, .12); } } }
      C.av.copy(p); C.avT = s.t; if (avecAutres !== false) K.ecarter(s, 1); return touche;
    };
    var PROCHES = /tetee|frotte|passage|parade|dispute|nourrir|couver|colonie/;
    K.ecarter = function (s, k) {
      var C = s.contact; if (!C) return; M.animaux.forEach(function (o2) { if (o2 === s || !o2.contact || !o2.objet.visible || o2.par === s || s.nid && s.nid === o2.nid) return; var ser = PROCHES.test(s.courant || '') ? (PROCHES.test(o2.courant || '') ? .62 : .85) : 1;          // une caresse ou une tétée se touche, sans se traverser
        var R0 = (s.fiche.encombrement * s.k + o2.fiche.encombrement * o2.k), D = s.p.distanceTo(o2.p); if (D > R0) return; var ml = 0, n = d.set(0, 0, 0); C.L.forEach(function (v) { o2.contact.L.forEach(function (w) { if (v.p.y < -90 || w.p.y < -90) return; a.copy(v.p).sub(w.p); var l = a.length(), R = (v.r + w.r) * ser; if (l < R && R - l > ml) { ml = R - l; if (l < 1e-5) n.set(1, 0, 0); else n.copy(a).divideScalar(l); } }); }); if (ml > 0) { if (s.moteur === 'cetace' || s.moteur === 'nage') n.y *= .6; s.p.addScaledVector(n, ml * .35 * k); if (s.g && s.moteur === 'riviere') { s.g.x += n.x * ml * .35 * k; s.g.z += n.z * ml * .35 * k; } } });
    };

    /* la finale vers un perchoir : la courbe passe-t-elle à côté du tronc ? A = { a, va, b, d }, fin = [x, y, z] vitesse d'arrivée */
    K.courbe = function (s, A, fin) { var R = s.contact.P.large * s.taille * .9, i, lg = A.a.distanceTo(A.b), N = Math.max(12, Math.min(40, Math.ceil(lg / Math.max(R * 1.6, .03)))); for (i = 2; i < N - 1; i++) { var x = i / N, x2 = x * x, x3 = x2 * x, h1 = 2 * x3 - 3 * x2 + 1, h2 = x3 - 2 * x2 + x, h4 = x3 - x2; a.set(0, 0, 0).addScaledVector(A.a, h1).addScaledVector(A.va, h2 * A.d).addScaledVector(A.b, 1 - h1); a.x += fin[0] * h4 * A.d; a.y += fin[1] * h4 * A.d; a.z += fin[2] * h4 * A.d; var db = Math.hypot(a.x - A.b.x, a.y - A.b.y, a.z - A.b.z), da = Math.hypot(a.x - A.a.x, a.y - A.a.y, a.z - A.a.z), r = R * Math.min(1, db / (R * 3), .3 + da / (R * 3)); if (i > 2) { d.copy(a).sub(f); var ls = d.length(); if (ls > 1e-4 && db > R && S.rayon(f, d.divideScalar(ls), ls, _ob)) return false; } f.copy(a); if (r < .004) continue; if (!K.duSol(s) && a.y < sol(a.x, a.z) + r * .5 && a.y < A.b.y) return false; if (pres(a.x, a.y, a.z, r, s.k) && h.d < r) return false; } return true; };
    /* par où aborder un perchoir caché : le point dégagé le plus proche autour de lui, ou null si la ligne droite est libre */
    K.abord = function (s, P, L, dt, force) {
      var C = s.contact, i, j; C.tA = (C.tA || 0) - dt; if (C.tA > 0 && C.abP === P.x + P.z) return C.ab; C.tA = .25; C.abP = P.x + P.z; var env = C.P.large * s.taille; d.set(P.x, P.y + env * 1.6, P.z); e.copy(d).sub(s.p); var D = e.length(); if (D < 1e-3) return C.ab = null; e.divideScalar(D); if (!force && ligne(s.p, e, D, env * .7) >= D * .97) return C.ab = null;
      var m = 1e9, bx = null; for (j = 0; j < 3; j++) for (i = 0; i < 16; i++) { var an = i * PI / 8, el = [.05, .35, -.2][j]; f.set(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)); if (d.y + f.y * L < sol(d.x + f.x * L, d.z + f.z * L) + env * 2) continue; if (ligne(d, f, L, env * .7) < L * .97) continue; var l = Math.hypot(d.x + f.x * L - s.p.x, d.y + f.y * L - s.p.y, d.z + f.z * L - s.p.z); if (l < m) { m = l; bx = bx || new V3(); bx.copy(d).addScaledVector(f, L * 1.05); } } return C.ab = m < 1e8 && m > .3 ? bx : null;
    };
    /* ---- un perchoir convient-il à cet oiseau ? on y pose son corps, des deux côtés, et on regarde s'il entre dans le bois */
    K.place = function (s, pe) {
      if (!s.contact || pe.sol) return { ok: true, caps: null }; var cle = s.modele.variante.fichier; pe.essais = pe.essais || {}; var E = pe.essais[cle]; if (E) return E; var ax = Math.atan2(pe.axe[0], pe.axe[2]), L = pe.genre === 'corniche' ? [pe.cap || 0, PI / 2 - .3, .3 - PI / 2, PI / 2 + .2, -.2 - PI / 2] : pe.cap != null ? [pe.cap] : [ax + PI / 2, ax - PI / 2], P = s.contact.P, k = s.taille, r = L.map(function (cap) { q.setFromAxisAngle(HAUT, cap); b.copy(s.pied || a.set(0, 0, 0)).applyQuaternion(q); var ox = pe.p[0] - b.x, oy = pe.p[1] - b.y + (s.fiche.semelle || .004), oz = pe.p[2] - b.z, m = 0; P.vol.forEach(function (v) { a.set(0, v.y, v.z).multiplyScalar(k); a.applyQuaternion(q); var R = v.r * k * .8; if (pres(a.x + ox, a.y + oy, a.z + oz, R, s.k) && h.d < R) m = Math.max(m, R - h.d); }); P.dos.forEach(function (y) { a.set(y[0], y[1], y[2]).multiplyScalar(k); a.applyQuaternion(q); if (pres(a.x + ox, a.y + oy, a.z + oz, .05 * s.k, s.k) && h.d < 0) m = Math.max(m, -h.d); }); return { cap: cap, m: m }; });
      var tol = P.rayon * k * .30, bon = r.filter(function (x) { return x.m <= tol; }); if (pe.genre === 'corniche') bon = bon.sort(function (x, y) { return x.m - y.m; }).slice(0, 1); E = pe.essais[cle] = { ok: bon.length > 0, caps: bon.map(function (x) { return x.cap; }), m: r.map(function (x) { return x.m; }) }; return E;
    };
    /* deux oiseaux au même nid : les corps se touchent-ils, chacun à sa place (atteinte ou visée) ? */
    function corpsA(s, pe) { var X = global.KwFX_BESTIAIRE.outils(), cap = s.perche === pe && s.mode === 'pose' ? s.cap : X.capPose(s, pe, s.cap), F = X.OISEAU.placePosee(s, pe, cap), qq = new THREE.Quaternion().setFromAxisAngle(HAUT, cap); return s.contact.P.vol.map(function (v) { var w = new V3(0, v.y, v.z).multiplyScalar(s.taille).applyQuaternion(qq); return [F.x + w.x, F.y + w.y, F.z + w.z, v.r * s.taille]; }); }
    K.heurt = function (s, pe, o2) { if (!s.contact || !o2.contact || !o2.perche) return false; if (pe === o2.perche) return true; var A = corpsA(s, pe), B = corpsA(o2, o2.perche); return A.some(function (p) { return B.some(function (r) { return Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) < (p[3] + r[3]) * .95; }); }); };
    /* le même contrôle pour un gîte de chauve-souris ; sous une branche, elle se tourne du côté où elle a de la place. P = placeGite(s, g) */
    K.gite = function (s, g, placer) {
      if (!s.contact) return true; var cle = s.modele.variante.fichier; g.essais = g.essais || {}; if (g.essais[cle] != null) return g.essais[cle]; if (g.genre === 'fissure') return g.essais[cle] = true;
      var br = g.genre === 'branche', c0 = g.cap || 0, L = br ? [0, .5, -.5, 1, -1, PI / 2, -PI / 2, 2.1, -2.1, 2.6, -2.6, PI] : [0], best = 1e9, cap = c0, pts = s.contact.P.vol.map(function (v) { return [0, v.y, v.z, v.r * .75]; }).concat(s.contact.P.dos.map(function (y) { return [y[0], y[1], y[2], 0]; }));
      L.forEach(function (x) { if (best < 1e-4) return; if (br) g.cap = c0 + x; var P = placer(s, g), m = 0; pts.forEach(function (y) { a.set(y[0], y[1], y[2]).multiplyScalar(s.taille).applyQuaternion(P.q).add(P.p); if (pres(a.x, a.y, a.z, Math.max(y[3] * s.taille, .08 * s.k), s.k) && h.d < y[3] * s.taille * (br ? 1 : .2)) m = Math.max(m, y[3] * s.taille - h.d); }); if (m < best - 1e-4) { best = m; cap = g.cap; } });
      if (br) g.cap = cap; g.gene = best; return g.essais[cle] = best < s.contact.P.rayon * s.taille * .45;
    };
    /* le point d'appui relevé sur le modèle est ramené sur le dessus de la branche telle qu'elle est dessinée */
    K.perches = function (l) { l.forEach(function (p) { if (p.genre === 'corniche' || p.genre === 'terrier' || p.genre === 'mur' || p.recale) return; p.recale = true; var t = S.dessus(p.p[0], p.p[2], p.p[1] + .05, p.p[1] - .06); if (t != null) p.p[1] = t; }); };

    /* ---- après l'animation : tête, ventre, queue */
    function monde1(s, p, o1) { return (o1 || a).copy(p.c).applyMatrix4(s.os[p.os].matrixWorld); }
    function tourner(os, axe, an) { _m.extractRotation(os.parent.matrixWorld); _q.setFromRotationMatrix(_m); _p.setFromAxisAngle(axe, an); os.quaternion.premultiply(_q).premultiply(_p).premultiply(_q.invert()); os.updateWorldMatrix(false, true); }
    var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), COUS = { vol: ['cou1', 'cou2', 'tete'], surface: ['cou', 'tete'], chiro: ['cou1', 'tete'], branche: ['cou', 'tete'], nage: ['cou1', 'cou2', 'tete'], sable: ['cou1', 'cou2', 'tete'], riviere: ['tete'] };
    function teteLibre(s, C) {
      var os = COUS[s.moteur], i, n, j; if (!os || !s.os[os[0]] || !C.P.tete.length) return; var ds = duSol(s) || s.moteur === 'sable' || s.moteur === 'riviere', enV = s.moteur === 'vol' && (s.mode === 'vol' || s.mode === 'envol' || s.mode === 'frappe'); if (enV || s.moteur === 'chiro' && s.mode !== 'pose') return; var rg = s.gite && s.gite.genre !== 'branche' ? .45 : .92; os = os.filter(function (x) { return s.os[x]; }); C.res.set(0, 0, 0); var tot = 0;
      for (i = 0; i < 6; i++) {
        var w = 0, an = 0; b.setFromMatrixPosition(s.os[os[0]].matrixWorld); if (ds) for (j = 0; j < C.P.tete.length; j++) { monde1(s, C.P.tete[j]); var y = sol(a.x, a.z) + .001 - a.y; if (y > w) { w = y; e.copy(a); d.set(0, y, 0); } }
        for (j = 0; j < C.L.length; j++) { var v = C.L[j]; if (!v.tete) continue; a.copy(v.c).applyMatrix4(v.o.matrixWorld); var r = v.r * rg; if (pres(a.x, a.y, a.z, r, s.k) && r - h.d > w && !(ds && h.ny > .8)) { w = r - h.d; e.copy(a); d.set(h.nx * w, h.ny * w, h.nz * w); } }
        if (w < 6e-4) break; K.compte.tete++; e.sub(b); var l2 = e.lengthSq(); f.crossVectors(e, d); var fl = f.length(); if (fl < 1e-9 || l2 < 1e-9) { C.res.copy(d); break; } f.divideScalar(fl); an = Math.min(fl / l2 * 1.15, .5, 1.5 - tot); if (an <= 0) { C.res.copy(d); break; } tot += an; for (n = 0; n < os.length; n++) tourner(s.os[os[n]], f, an / os.length); C.res.copy(d);
      }
      if (i < 6 && w < 6e-4) C.res.set(0, 0, 0); if (!duSol(s)) C.res.set(0, 0, 0); C.res.y = 0; var rl = C.res.length(); if (rl > .05 * s.k) C.res.multiplyScalar(.05 * s.k / rl);
    }
    function ventreLibre(s, C, dt) {          // le point le plus bas du corps reste au-dessus du sol (ou de l'écorce) : on lève ce qu'il faut, on redescend quand on peut
      var T1 = C.P.corps, i, m = 1e9, chi = s.moteur === 'chiro', ec = chi || s.moteur === 'surface' && M.support && !M.support.sol; if (!T1.length || s.saut) return; if (ec) { m = .03; for (i = 0; i < T1.length; i++) { monde1(s, T1[i]); if (S.proche(a.x, a.y, a.z, .03 * Math.max(s.k, .5), h)) m = Math.min(m, h.d); } } else { for (i = 0; i < T1.length; i++) { monde1(s, T1[i]); m = Math.min(m, a.y - sol(a.x, a.z)); } if (C.P.membres && s.pattesLibres > .5) for (i = 0; i < C.P.membres.length; i++) { monde1(s, C.P.membres[i]); m = Math.min(m, a.y - sol(a.x, a.z)); } }
      var vise = Math.max(0, C.leve - m + .0008), lim = chi ? .5 * C.P.rayon * s.taille : .35 * (s.haut || .05) + .05 * s.k; vise = Math.min(vise, lim); C.leve = vise > C.leve ? C.leve + (vise - C.leve) * (1 - Math.pow(.5, dt / .02)) : C.leve + (vise - C.leve) * (1 - Math.pow(.5, dt / .25)); if (C.leve < 1e-5) C.leve = 0;
    }
    /* une anguille posée repose de tout son long : elle ne flotte pas entre deux pierres */
    function queueLibre(s, C) {
      var Q = C.P.queue, i, ds = duSol(s) || s.moteur === 'riviere', epouse = s.moteur === 'riviere' && s.mode === 'pose' && s.fiche.riviere.pont && !s.geste; if (Q.length < 3) return; for (i = 0; i < Q.length; i++) {
        var o1 = s.os[Q[i].os], n = Q[i + 1] && s.os[Q[i + 1].os]; b.setFromMatrixPosition(o1.matrixWorld); if (n) e.setFromMatrixPosition(n.matrixWorld); else { var av = s.os[Q[i - 1].os]; e.copy(b).add(d.copy(b).sub(c.setFromMatrixPosition(av.matrixWorld))); }
        var r = (Q[i + 1] || Q[i]).r * s.taille * .9, w = 0; d.set(0, 0, 0); if (ds) { var y = sol(e.x, e.z) + r - e.y; if (y > 0) { w = y; d.set(0, y, 0); } else if (epouse && y < -.004) { w = 4e-4; d.set(0, Math.max(y * .85, -.6 * e.distanceTo(b)), 0); } } if (S.proche(e.x, e.y, e.z, r + .05 * s.k + .02, h) && r - h.d > w) { w = r - h.d; d.set(h.nx * w, h.ny * w, h.nz * w); } if (w < 3e-4) continue; e.sub(b); f.crossVectors(e, d); var fl = f.length(), l2 = e.lengthSq(); if (fl < 1e-10 || l2 < 1e-10) continue; f.divideScalar(fl); tourner(o1, f, Math.min(Math.asin(borne(fl / l2, 0, 1)) * 1.05, .9)); }
    }
    /* ailes, doigts, pinces, antennes, nageoires : le point le plus enfoncé fait tourner tout le membre autour de son attache */
    function libres(s, C) {
      var i, j, n, vol = s.moteur === 'vol', enV = vol && s.mode !== 'pose' && s.mode !== 'sol' && s.mode !== 'eau' && !(s.mode === 'envol' && s.enT < .2);
      for (i = 0; i < C.P.libres.length; i++) {
        var G = C.P.libres[i], o1 = s.os[G.os]; if (G.quand === 'v' ? !enV : G.quand === 'p' ? enV || s.pixels < 90 : false) continue; var B = G.bras * s.taille, Rr = Math.min(Math.max(B * .7, .03 * s.k), .3), tot = 0;
        for (n = 0; n < 3; n++) {
          var w = 0; b.setFromMatrixPosition(o1.matrixWorld); for (j = 0; j < G.L.length; j++) { monde1(s, G.L[j]); var y = sol(a.x, a.z) + .0008 - a.y; if (y > w && y < B * 1.05) { w = y; e.copy(a); d.set(0, y, 0); } if (S.proche(a.x, a.y, a.z, Rr, h) && h.d < 0 && -h.d > w) { w = -h.d; e.copy(a); d.set(h.nx * w, h.ny * w, h.nz * w); } }
          if (w < 5e-4) break; e.sub(b); f.crossVectors(e, d); var fl = f.length(), l2 = e.lengthSq(); if (fl < 1e-10 || l2 < 1e-10) break; f.divideScalar(fl); var an = Math.min(Math.asin(borne(fl / l2, 0, 1)) * 1.1, G.max - tot); if (an < 1e-3) break; tot += an; tourner(o1, f, an);
        }
      }
    }
    K.finir = function (s, dt) { var C = s.contact; if (!C || (s.niveau === 'loin' && s.pixels < 40)) return; if (duSol(s) || s.moteur === 'surface' || s.moteur === 'chiro' && s.mode === 'pose' && s.gite && s.gite.genre === 'ecorce') { ventreLibre(s, C, dt); queueLibre(s, C); } else { C.leve = 0; if (s.moteur === 'branche' || s.moteur === 'riviere') queueLibre(s, C); } teteLibre(s, C); libres(s, C); K.placer(s); };
    K.placer = function (s) { var C = s.contact, ds = duSol(s); C.L.forEach(function (v) { v.p.copy(v.c).applyMatrix4(v.o.matrixWorld); v.bas = ds; }); };
    /* ---- l'œil : jamais dans un tronc, sous le sol ou dans un animal, et assez loin pour que le plan de coupe n'ouvre rien */
    K.oeil = function (cam, cible) {
      var t = Math.tan(cam.fov * PI / 360), g = cam.near * Math.sqrt(1 + t * t * (1 + cam.aspect * cam.aspect)) * 1.25 + .002, i; for (i = 0; i < 2; i++) { degager(S, null, cam, cible, g); K.boules().forEach(function (v) { if (v.p.y < -90) return; var dx = cam.position.x - v.p.x, dy = cam.position.y - v.p.y, dz = cam.position.z - v.p.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz), m = v.r * 1.15 + g; if (l < m && l > 1e-6) { l = (m - l) / l; cam.position.x += dx * l; cam.position.y += dy * l; cam.position.z += dz * l; } }); }
      if (!M.paroi) { var y = sol(cam.position.x, cam.position.z) + g; if (cam.position.y < y && cam.position.y > y - 3) cam.position.y = y; } return cam;
    };
    /* ---- à chaque image : l'herbe et le feuillage s'écartent, un oiseau qui se pose fait frémir, un petit fruit poussé roule */
    K.legers = M.legers || [];
    K.chaque = function (dt, cam) {
      M.animaux.forEach(function (s) { if (!s.contact) return; var m = s.mode; if (s.contact.mode !== m) { var avt = s.contact.mode; s.contact.mode = m; if (avt && (m === 'pose' || m === 'envol') && (s.moteur === 'vol' || s.moteur === 'chiro')) K.choc(s.p, Math.min(1.6, .45 + s.contact.P.rayon * s.taille * 9)); } });
      if (K.foulage) K.foulage.maj(dt, K.boules(), cam && cam.position, M.meteo ? M.meteo.vent : null);
      K.legers.forEach(function (q) { if (!q.o.visible || q.tenu && q.tenu()) { q.vx = q.vz = 0; return; } var p = q.o.position, vit = Math.hypot(q.vx || 0, q.vz || 0); q.vx = q.vx || 0; q.vz = q.vz || 0;
        M.animaux.forEach(function (s) { if (!s.contact || !duSol(s)) return; if (Math.hypot(s.p.x - p.x, s.p.z - p.z) > s.fiche.encombrement * s.k * 1.2 + q.r) return; s.contact.L.forEach(function (v) { var dx = p.x - v.p.x, dz = p.z - v.p.z, dy = p.y - v.p.y, l = Math.hypot(dx, dz), R = v.r * .95 + q.r; if (Math.abs(dy) > R || l >= R || l < 1e-5) return; var k = R - l; p.x += dx / l * k; p.z += dz / l * k; q.vx += dx / l * Math.min(k / Math.max(dt, .008) * .5, .5); q.vz += dz / l * Math.min(k / Math.max(dt, .008) * .5, .5); }); });
        if (vit < .002 && !q.vx && !q.vz) return; var e2 = .02, gx = (sol(p.x + e2, p.z) - sol(p.x - e2, p.z)) / (2 * e2), gz = (sol(p.x, p.z + e2) - sol(p.x, p.z - e2)) / (2 * e2); if (vit > .01) { q.vx -= gx * 5 * dt; q.vz -= gz * 5 * dt; } var fr = Math.pow(.5, dt / .22); q.vx *= fr; q.vz *= fr; if (Math.hypot(q.vx, q.vz) < .004) { q.vx = q.vz = 0; }
        p.x += q.vx * dt; p.z += q.vz * dt; if (S.proche(p.x, p.y + q.r * .5, p.z, q.r, h) && h.d < q.r) { p.x += h.nx * (q.r - h.d); p.z += h.nz * (q.r - h.d); var vn = q.vx * h.nx + q.vz * h.nz; if (vn < 0) { q.vx -= 1.4 * vn * h.nx; q.vz -= 1.4 * vn * h.nz; } } p.y = sol(p.x, p.z) + (q.dy || 0); var an = Math.hypot(q.vx, q.vz) * dt / q.r; if (an > 1e-5) { a.set(q.vz, 0, -q.vx).normalize(); _p.setFromAxisAngle(a, an); q.o.quaternion.premultiply(_p); } if (q.maj) q.maj(p.x, p.z); });
    };
    /* toutes les boules des animaux présents, pour la caméra et pour l'herbe */
    K.boules = function (proches) { var R = []; M.animaux.forEach(function (s) { if (!s.contact || !s.objet.visible) return; s.contact.L.forEach(function (v) { if (proches && v.p.y - sol(v.p.x, v.p.z) > v.r * 3.5) return; R.push(v); }); }); return R; };
    /* un choc sur un perchoir ou dans un feuillage : il frémit */
    K.choc = function (p, f1) { if (K.foulage) K.foulage.choc(p, f1); };
    if (M.perches && M.perches.length) K.perches(M.perches); M.contacts = K; return K;
  }

  var SAVOIR = {
    sujet: 'contacts : ce qui se touche ne se traverse pas', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-contacts.js',
    resume: 'Les solides sont les triangles dessinés, rangés dans une grille ; le sol est lu dans son maillage et non dans sa formule ; un animal est fait de boules relevées sur ses sommets et attachées à ses os. Avec cela, un animal contourne un tronc, garde sa tête dehors, pose ses pattes sur ce qu\'on voit, et l\'herbe plie sous lui.',
    regles: [
      'Ce qui arrête est ce qu\'on voit : prendre les triangles dessinés, pas un cylindre approché.',
      'La hauteur du sol se lit dans le maillage affiché (solMaille). La formule qui a servi à le fabriquer passe au-dessus ou au-dessous entre deux sommets : les pattes s\'enfoncent, les arbres flottent.',
      'Un tronc se pose à la hauteur du point le plus bas de son pied (asseoir), jamais à celle de son centre.',
      'L\'animal voit l\'obstacle avant de le toucher : il tourne de loin, ralentit, et la poussée ne sert qu\'en dernier recours.',
      'La tête est un volume à part : elle bouge plus que le corps, donc elle se corrige après le regard.',
      'Une place (perchoir, coupe du nid) n\'a qu\'un occupant, réservée dès le départ et rendue en partant.',
      'Dans un feuillage serré, un petit animal choisit sa place : on essaie des positions et on garde la première où rien ne se traverse (traverse), avant de se poser et non après.',
      'En vol, on contourne ce qui est devant (eviter) ; le pas qui entrerait dans la matière glisse le long, il ne traverse jamais.',
      'La caméra est un corps comme un autre : elle ne traverse ni un tronc ni un animal, sinon on voit à travers.'
    ],
    pieges: ['Compter le feuillage comme un solide : l\'animal reste bloqué dans l\'herbe. Le feuillage plie.', 'Pousser sans prévenir : l\'animal vibre contre l\'obstacle. Il faut d\'abord le faire tourner.', 'Mesurer les volumes dans une pose déjà tournée : les boules partent à côté des os.'],
    sources: ['C. Ericson, Real-Time Collision Detection (2005), point le plus proche d\'un triangle', 'A. Amanatides et A. Woo, A Fast Voxel Traversal Algorithm for Ray Tracing (1987)', 'C. Reynolds, Steering Behaviors for Autonomous Characters (1999)']
  };
  var A = { VERSION: VERSION, solide: solide, solMaille: solMaille, asseoir: asseoir, volumes: volumes, placerVolumes: placerVolumes, degager: degager, horsDe: horsDe, traverse: traverse, eviter: eviter, foulage: foulage, feuillage: { decouper: decouper, separer: separer, croisent: croisent, tournee: tournee, casier: casier, uneFeuille: uneFeuille }, demeleur: demeleur, animaux: animaux, SOUPLE: SOUPLE, SAVOIR: SAVOIR };
  global.KwFX_CONTACTS = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, A); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
