// Papang : des dizaines de milliers de petits morceaux (bouts de rue, marques au sol, triangles) rangés en colonnes de nombres (28 décembre 2026).
// Un objet JavaScript par morceau remplissait la mémoire : à chaque grand nettoyage, le navigateur les relisait tous et l'image s'arrêtait.
// Un tableau de nombres, il ne le relit pas. Mêmes nombres, même ordre, mêmes réponses.

/** Une liste de lignes de `n` nombres qui grandit. */
export function colonnes(n, place = 1024) {
  let V = new Float64Array(n * place), k = 0;
  return { n, ajouter(...a) { if ((k + 1) * n > V.length) { const W = new Float64Array(V.length * 2); W.set(V); V = W; } for (let i = 0; i < n; i++) V[k * n + i] = a[i]; return k++; },
    finir() { V = V.slice(0, k * n); return V; }, get V() { return V; }, get length() { return k; } };
}

/** Quels morceaux dans quelle case : ajouter(case, morceau), puis finir() rend { debut, fin, L } à lire par chercher(case). */
export function cases() {
  let C = new Float64Array(4096), M = new Int32Array(4096), k = 0;
  return { ajouter(c, m) { if (k === M.length) { const a = new Float64Array(k * 2), b = new Int32Array(k * 2); a.set(C); b.set(M); C = a; M = b; } C[k] = c; M[k++] = m; },
    finir() {
      const I = new Map(), N = []; for (let i = 0; i < k; i++) { const q = I.get(C[i]); if (q === undefined) { I.set(C[i], N.length); N.push(1); } else N[q]++; }
      const D = new Int32Array(N.length + 1); for (let i = 0; i < N.length; i++) D[i + 1] = D[i] + N[i];
      const p = D.slice(), L = new Int32Array(k); for (let i = 0; i < k; i++) L[p[I.get(C[i])]++] = M[i]; // l'ordre d'arrivée est gardé dans chaque case
      C = M = null; const T = { L, D, i: -1, cases: N.length, /** le numéro de la case, ou -1 ; ses morceaux sont L[D[q]] à L[D[q + 1] - 1] */ chercher(c) { const q = I.get(c); return q === undefined ? -1 : q; } };
      return T; } };
}

/** Une liste d'objets à champs numériques, rangée en nombres et rendue objet par objet quand on la parcourt. */
export class Lignes {
  constructor(champs) { this.champs = champs; this.V = null; this.length = 0; }
  push(o) { const c = this.champs, n = c.length; if (!this.V) this.V = new Float64Array(n * 16); else if ((this.length + 1) * n > this.V.length) { const W = new Float64Array(this.V.length * 2); W.set(this.V); this.V = W; }
    for (let i = 0; i < n; i++) this.V[this.length * n + i] = o[c[i]]; return ++this.length; }
  *[Symbol.iterator]() { const c = this.champs, n = c.length; for (let k = 0; k < this.length; k++) { const o = {}; for (let i = 0; i < n; i++) o[c[i]] = this.V[k * n + i]; yield o; } }
}

/** La chaussée au profil des rues de la ville basse (ville.js, PROF) : en un point, la hauteur en km, ou -1. Écrite ici pour ne rien retenir des listes du calcul.
 *  Dans un carrefour, les chaussées se fondent l'une dans l'autre (poids qui s'annule au bord de chacune). */
export function surfaceProfil(rues, profil) {
  const K = cases(), S = colonnes(7, 32768), cle = (x, z) => Math.floor(x / .01) * 65536 + Math.floor(z / .01);
  for (const r of rues) { const P = profil(r), E = P.E, n = P.S.length; for (let q = 1; q < n; q++) { if (P.tenu[q] || P.tenu[q - 1]) continue; const ax = E.X[q - 1], az = E.Z[q - 1];
    K.ajouter(cle((E.X[q] + ax) / 2, (E.Z[q] + az) / 2), S.ajouter(ax, az, E.X[q] - ax, E.Z[q] - az, P.Y[q - 1], P.Y[q], P.hw)); } }
  return lireProfil(K.finir(), S.finir());
}
function lireProfil(K, V) {
  return (x, z) => { let sy = 0, sw = 0; const c0 = Math.floor(x / .01) * 65536 + Math.floor(z / .01);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = K.chercher(c0 + a * 65536 + b); if (c < 0) continue;
      for (let k = K.D[c], fin = K.D[c + 1]; k < fin; k++) { const o = K.L[k] * 7, ax = V[o], az = V[o + 1], dx = V[o + 2], dz = V[o + 3], hw = V[o + 6], t0 = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-12); if (t0 < -.05 || t0 > 1.05) continue;
        const t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0, d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d >= hw) continue;
        const y = (V[o + 4] + (V[o + 5] - V[o + 4]) * t) / 1000 - .000002, f = 1 - d / hw, w = f * f * f + 1e-4; sy += w * y; sw += w; } }
    return sw ? sy / sw : -1; };
}
