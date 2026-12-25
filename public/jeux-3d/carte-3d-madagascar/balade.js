/* Me balader : marche libre à hauteur d'yeux dans une scène à taille réelle. Chaque scène dit où l'on peut poser le pied :
   marche.sol(x, z, y, xAvant, zAvant) rend la hauteur du sol, ou null si l'on ne peut pas y aller. Sans rendu : testable sous Node. */
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
export function balade(marche, oeil = 1.65) {
  const B = { x: 0, y: 0, z: 0, cap: 0, inc: 0,
    // départ au plus près de (x, z) : s'il est pris (mur, eau), on cherche en spirale
    partir(x, z, y, cap, inc = 0) { B.cap = cap; B.inc = borne(inc, -.35, .35);
      for (let i = 0; i < 700; i++) { const r = .35 * Math.sqrt(i), a = i * 2.39996, px = x + r * Math.cos(a), pz = z + r * Math.sin(a), h = marche.sol(px, pz, y, px, pz);
        if (h !== null) { B.x = px; B.z = pz; B.y = h; return true; } }
      return false; },
    // avant et cote entre -1 et 1 ; on avance par petits pas et l'on glisse le long des obstacles
    pas(dt, avant, cote) { let n = Math.hypot(avant, cote); if (n < .02) return false; if (n > 1) { avant /= n; cote /= n; }
      const d = (marche.vitesse || 3.2) * Math.min(dt, .25), s = Math.sin(B.cap), c = Math.cos(B.cap), vx = (s * avant + c * cote) * d, vz = (-c * avant + s * cote) * d;
      const k = Math.max(1, Math.ceil(Math.hypot(vx, vz) / .2)); let bouge = false;
      for (let i = 0; i < k; i++) for (const [dx, dz] of [[vx / k, vz / k], [vx / k, 0], [0, vz / k]]) { if (!dx && !dz) continue; const h = marche.sol(B.x + dx, B.z + dz, B.y, B.x, B.z); if (h !== null) { B.x += dx; B.z += dz; B.y = h; bouge = true; break; } }
      return bouge; },
    tourner(dx, dy, champ = 58) { const k = champ / 58 * .0042; B.cap -= dx * k; B.inc = borne(B.inc + dy * k, -1.3, 1.35); },
    regarder(cam, foyer) { const y = B.y + oeil, c = Math.cos(B.inc); cam.position.set(B.x, y, B.z); cam.lookAt(B.x + Math.sin(B.cap) * c, y + Math.sin(B.inc), B.z - Math.cos(B.cap) * c); cam.updateMatrixWorld();
      if (foyer) foyer.set(B.x + Math.sin(B.cap) * 18, B.y, B.z - Math.cos(B.cap) * 18); },
    cle: () => [B.x.toFixed(2), B.z.toFixed(2), B.cap.toFixed(3), B.inc.toFixed(3)].join() };
  return B;
}

/* La roche rangée par cases de 2 m, pour lire le sol et les parois sans parcourir tous les triangles.
   liste : des suites de triangles, 9 nombres chacun, en coordonnées de la scène. */
export function grille(liste, pas = 2) {
  const G = new Map(), grands = [], cle = (i, j) => i * 100003 + j;
  for (const P of liste) for (let k = 0; k + 8 < P.length; k += 9) { const t = [P, k];
    const i0 = Math.floor(Math.min(P[k], P[k + 3], P[k + 6]) / pas), i1 = Math.floor(Math.max(P[k], P[k + 3], P[k + 6]) / pas), j0 = Math.floor(Math.min(P[k + 2], P[k + 5], P[k + 8]) / pas), j1 = Math.floor(Math.max(P[k + 2], P[k + 5], P[k + 8]) / pas);
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 64) { grands.push(t); continue; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = cle(i, j), l = G.get(c); if (l) l.push(t); else G.set(c, [t]); } }
  // distance le long du rayon jusqu'au triangle, ou null (Möller et Trumbore, les deux faces)
  const coupe = ([P, k], ox, oy, oz, dx, dy, dz) => { const ax = P[k + 3] - P[k], ay = P[k + 4] - P[k + 1], az = P[k + 5] - P[k + 2], bx = P[k + 6] - P[k], by = P[k + 7] - P[k + 1], bz = P[k + 8] - P[k + 2];
    const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-9) return null;
    const sx = ox - P[k], sy = oy - P[k + 1], sz = oz - P[k + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) return null;
    const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) return null;
    const d = (bx * qx + by * qy + bz * qz) / det; return d >= 0 ? d : null; };
  const autour = (x, z) => G.get(cle(Math.floor(x / pas), Math.floor(z / pas))) || [];
  return {
    // hauteur du premier sol sous (x, y, z), à moins de loin mètres
    sous(x, y, z, loin) { let m = null; for (const L of [autour(x, z), grands]) for (const t of L) { const d = coupe(t, x, y, z, 0, -1, 0); if (d !== null && d <= loin && (m === null || d < m)) m = d; } return m === null ? null : y - m; },
    // une paroi coupe-t-elle le trajet à l'horizontale ?
    paroi(ax, y, az, bx, bz, marge) { const l = Math.hypot(bx - ax, bz - az); if (!l) return false; const dx = (bx - ax) / l, dz = (bz - az) / l, n = Math.ceil((l + marge) / pas * 2), vus = new Set([grands]);
      const teste = L => L.some(t => { const d = coupe(t, ax, y, az, dx, 0, dz); return d !== null && d <= l + marge; });
      if (teste(grands)) return true;
      for (let i = 0; i <= n; i++) { const L = autour(ax + dx * (l + marge) * i / n, az + dz * (l + marge) * i / n); if (!vus.has(L)) { vus.add(L); if (teste(L)) return true; } } return false; } };
}
