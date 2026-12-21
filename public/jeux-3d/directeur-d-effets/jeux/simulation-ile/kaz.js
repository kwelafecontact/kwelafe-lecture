// Emplacement des kaz créoles de la Simulation de l'île : contrôle (audit) et placement sans chevauchement ni collision.
// Module pur (aucun accès à la page) : il se teste sous Node. Distances en km (repère du monde de la page).
// Une kaz est un disque de rayon 0,7 × son échelle (corps 1,03 × 0,81 plus la varangue devant) ; une route ou une rivière est une bande
// de sa largeur d'affichage. REPÈRES à valider : le rayon de la kaz, la marge de 2 m, les pentes maximales, le décalage de 20 à 32 m.
export const P = { rayon: 0.7, marge: 0.002, penteMax: 0.4, hMin: 5, hMax: 1100 };

/** Grille de segments : lignes = [{pts: [x, z, x, z, ...], w: largeur}] ; cell en km. */
export function grille(lignes, cell = 0.05) {
  const g = new Map(), key = (i, j) => i * 100003 + j, seg = [];
  for (const L of lignes) { const p = L.pts; for (let i = 0; i + 3 < p.length; i += 2) {
    const s = { ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], hw: L.w / 2 }; seg.push(s);
    const n = Math.max(1, Math.ceil(Math.hypot(s.bx - s.ax, s.bz - s.az) / (cell / 2)));
    const vu = new Set(); for (let k = 0; k <= n; k++) { const x = s.ax + (s.bx - s.ax) * k / n, z = s.az + (s.bz - s.az) * k / n, kk = key(Math.floor(x / cell), Math.floor(z / cell)); if (vu.has(kk)) continue; vu.add(kk); (g.get(kk) || g.set(kk, []).get(kk)).push(s) } } }
  return { g, cell, key, n: seg.length };
}
/** Distance libre (km) du point au bord de la bande la plus proche (distance au segment moins demi-largeur) ; Infinity si rien à moins de rmax. */
export function libre(G, x, z, rmax = 0.06) {
  if (!G) return Infinity; const c = G.cell, i0 = Math.floor(x / c), j0 = Math.floor(z / c), r = Math.max(1, Math.ceil(rmax / c)); let best = Infinity;
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const L = G.g.get(G.key(i0 + a, j0 + b)); if (!L) continue;
    for (const s of L) { const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0, d = Math.hypot(s.ax + t * dx - x, s.az + t * dz - z) - s.hw; if (d < best) best = d } }
  return best;
}
/**
 * Contrôle d'une liste de kaz [{x, z, sc, y0?}] : paires qui se chevauchent, kaz sur une route, dans une rivière, en mer, sur trop de pente.
 * routes, rivieres : grilles de grille(). alt(x, z) → altitude en mètres ; pente(x, z) → pente (tan) ; facultatifs.
 */
export function audit(kaz, routes, rivieres, o = {}) {
  const ray = o.rayon ?? P.rayon, marge = o.marge ?? P.marge, g = new Map(), key = (i, j) => i * 100003 + j, cs = 0.05; let paires = 0, surRoute = 0, surRiviere = 0, enMer = 0, raide = 0;
  const bad = { paires: [], route: [], riviere: [] };
  kaz.forEach((k, i) => { const kk = key(Math.floor(k.x / cs), Math.floor(k.z / cs)); (g.get(kk) || g.set(kk, []).get(kk)).push(i) });
  kaz.forEach((k, i) => {
    const r = ray * k.sc, i0 = Math.floor(k.x / cs), j0 = Math.floor(k.z / cs);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = g.get(key(i0 + a, j0 + b)); if (!L) continue; for (const j of L) { if (j <= i) continue; const q = kaz[j]; if (Math.hypot(k.x - q.x, k.z - q.z) < r + ray * q.sc - 1e-9) { paires++; if (bad.paires.length < 20) bad.paires.push([i, j]) } } }
    if (libre(routes, k.x, k.z) < r + marge - 1e-9) { surRoute++; if (bad.route.length < 20) bad.route.push(i) }
    if (libre(rivieres, k.x, k.z) < r + marge - 1e-9) { surRiviere++; if (bad.riviere.length < 20) bad.riviere.push(i) }
    if (o.alt && o.alt(k.x, k.z) < P.hMin) enMer++;
    if (o.pente && o.pente(k.x, k.z) > (o.penteMax ?? P.penteMax)) raide++;
  });
  return { n: kaz.length, paires, surRoute, surRiviere, enMer, raide, bad };
}
/** Une candidate (x, z, sc) est-elle libre ? placées : grille de hachage des kaz déjà posées {g, key, cs, list}. */
export function creerRegistre(cs = 0.05) { return { g: new Map(), cs, list: [] }; }
export function peutPoser(reg, routes, rivieres, x, z, sc, o = {}) {
  const ray = o.rayon ?? P.rayon, marge = o.marge ?? P.marge, r = ray * sc;
  if (libre(routes, x, z) < r + marge) return false; if (libre(rivieres, x, z) < r + marge) return false;
  const cs = reg.cs, i0 = Math.floor(x / cs), j0 = Math.floor(z / cs);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = reg.g.get((i0 + a) * 100003 + (j0 + b)); if (!L) continue; for (const q of L) if (Math.hypot(x - q.x, z - q.z) < r + ray * q.sc) return false }
  return true;
}
export function poser(reg, x, z, sc) { const k = { x, z, sc }, key = Math.floor(x / reg.cs) * 100003 + Math.floor(z / reg.cs); (reg.g.get(key) || reg.g.set(key, []).get(key)).push(k); reg.list.push(k); return k; }
