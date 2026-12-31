// Papang : toutes les chaussées dessinées d'un seul tenant (29 décembre 2026, demande de KWélafé : ponts mal reliés, bosses, tunnels fermés, routes transparentes).
// Avant, chaque rue était posée sur le relief laser (un point tous les 6 m), puis une rampe s'ajoutait aux ponts par-dessus ce relief : un dos d'âne d'un mètre
// et demi au bout des ponts, des marches, et des endroits où le terrain passait au-dessus de la chaussée. Ici, une route est une ligne :
//   1) les tronçons qui se continuent sont mis bout à bout (rues, ponts et tunnels ensemble) ;
//   2) leur profil en long est la courbe la plus tendue qui reste au plus près du relevé (spline de lissage, moindres carrés) ;
//      au bout d'un pont ou d'un tunnel, où le laser voit la culée ou le ravin, on suit l'altitude de la BD TOPO, recalée sur le relief des alentours ;
//   3) le relief est taillé ou remblayé sous la chaussée : rien ne la recouvre plus.
// Calcul pur, sans rendu : tests/papang-chaussees.test.cjs. Hauteurs en km comme dans ville.js. ?chaussees29=0 rend les rues d'avant.
import { cases, colonnes } from './cases.js';
import { pente, confirmee, raides, REGLES, ACTIF } from './gardes.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const trottoir = r => r.pos === 0 && (r.t === 0 || r.t === 4) && (r.f & 4) && r.im <= 5 && r.w >= .0035;
const mediane = L => { L.sort((a, b) => a - b); return L[L.length >> 1]; };

/** Courbe la plus tendue au plus près de G : minimise somme(W (h - G)²) + lam somme(h''²). Système à cinq diagonales, résolu directement. S en m. */
export function tendre(S, G, W, lam) {
  const n = S.length, H = new Float64Array(n); if (n < 3) { H.set(G); return H; }
  const D = new Float64Array(n), E = new Float64Array(n), F = new Float64Array(n), B = new Float64Array(n);
  for (let i = 0; i < n; i++) { const ds = ((S[Math.min(n - 1, i + 1)] - S[Math.max(0, i - 1)]) / 2) || .01; D[i] = W[i] * ds + 1e-9; B[i] = W[i] * ds * G[i] + 1e-9 * G[i]; }
  for (let i = 1; i < n - 1; i++) { const a = Math.max(.05, S[i] - S[i - 1]), b = Math.max(.05, S[i + 1] - S[i]), m = (a + b) / 2, p = 1 / (a * m), r = 1 / (b * m), q = -p - r, l = (lam.length ? lam[i] : lam) * m;
    D[i - 1] += l * p * p; D[i] += l * q * q; D[i + 1] += l * r * r; E[i - 1] += l * p * q; E[i] += l * q * r; F[i - 1] += l * p * r; }
  // factorisation LDLt
  for (let i = 0; i < n; i++) { const e = i + 1 < n ? E[i] / D[i] : 0, f = i + 2 < n ? F[i] / D[i] : 0;
    if (i + 1 < n) { D[i + 1] -= e * E[i]; B[i + 1] -= e * B[i]; if (i + 2 < n) E[i + 1] -= e * F[i]; } if (i + 2 < n) { D[i + 2] -= f * F[i]; B[i + 2] -= f * B[i]; } E[i] = e; F[i] = f; }
  for (let i = n - 1; i >= 0; i--) H[i] = B[i] / D[i] - (i + 1 < n ? E[i] * H[i + 1] : 0) - (i + 2 < n ? F[i] * H[i + 2] : 0);
  return H;
}
const onde = L => Math.pow(L / 6.283, 4); // les bosses plus courtes que L (m) sont effacées, les plus longues suivent le terrain

/** La hauteur (km) de la chaussée dessinée en un point, ou -1. Écrite ici, hors de dresser : une fonction gardée retient tout ce que sa voisine a sous la main,
 *  et celle-ci tenait en mémoire toutes les listes du calcul (près de 200 Mo dans Saint-Denis). */
function lireChaussee(CA, A, B) {
  const yy = new Float64Array(64), ww = new Float64Array(64);
  return (x, z) => { const c = CA.chercher(Math.floor(x / .01) * 65536 + Math.floor(z / .01)); if (c < 0) return -1; let n = 0, bd = 1e9, by = 0;
    for (let k = CA.D[c], f = CA.D[c + 1]; k < f && n < 64; k++) { const s = CA.L[k], o = s * 4, p = s * 8, dx = B[p], dz = B[p + 1], l2 = dx * dx + dz * dz || 1e-14, ex = x - A[o], ez = z - A[o + 1], tb = (ex * dx + ez * dz) / l2, l = Math.sqrt(l2); if (B[p + 6] && tb * l < -.0004 - B[p + 6] || B[p + 7] && (tb - 1) * l > .0004 + B[p + 7]) continue;
      const t = tb < 0 ? 0 : tb > 1 ? 1 : tb, d = Math.hypot(ex - dx * t, ez - dz * t), H = B[p + 5]; if (d >= H) continue; const h = B[p + 4], y = A[o + 2] + (A[o + 3] - A[o + 2]) * t + (B[p + 2] + (B[p + 3] - B[p + 2]) * t) * (ez * dx - ex * dz) / l, r = d <= h ? d / h * .5 : .5 + .5 * (d - h) / (H - h); if (r < bd) { bd = r; by = y; } yy[n] = y; const g = 1 - d / H; ww[n++] = g * g * g + 1e-5; }
    if (!n) return -1; let sy = 0, sw = 0; for (let i = 0; i < n; i++) { const e = Math.abs(yy[i] - by); if (e < .0015) { const w = e < .0009 ? ww[i] : ww[i] * (.0015 - e) / .0006; sy += w * yy[i]; sw += w; } } /* 30 déc. 2026 : la coupure nette à 40 cm faisait une marche dans les carrefours */ return sw ? sy / sw : by; };
}

/** o : { RU, TU, FH, MER, VX, VZ, X0, Z0, PX, PZ, solNu, sol, releve(x,z), fin(rue), dur(k), toitEn, basePres } ; voir ville.js */
export function dresser(o) {
  const { RU, TU = [], FH, MER, VX, VZ, X0, Z0, PX, PZ, solNu, sol, releve = () => null, fin = () => false, dur = () => false, toitEn, basePres, bord = () => null } = o, t0 = Date.now();
  const TPS = [], top = n => TPS.push(n + ' ' + (Date.now() - t0));
  const ST = { rues: 0, chaines: 0, points: 0, deblai: 0, remblai: 0, retenus: 0, tunnels: TU.length };
  // ---------- 1. tronçons échantillonnés tous les 2 m
  const T = []; const bouts = new Map(), bc = (x, z) => Math.floor(x / .003) * 65536 + Math.floor(z / .003);
  const ajouter = r => { if (r.X.length < 2) return; const X = [], Z = [], S = [], Yi = []; let s = 0; for (let i = 0; i < r.X.length; i++) { if (i) { const l = Math.hypot(r.X[i] - r.X[i - 1], r.Z[i] - r.Z[i - 1]); if (l < 2e-6 && i < r.X.length - 1) continue; const k = Math.max(1, Math.ceil(l / .002)); for (let j = 1; j < k; j++) { const f = j / k; X.push(r.X[i - 1] + (r.X[i] - r.X[i - 1]) * f); Z.push(r.Z[i - 1] + (r.Z[i] - r.Z[i - 1]) * f); S.push((s + l * f) * 1000); const a = (r.Yr || r.Y)[i - 1], b = (r.Yr || r.Y)[i]; Yi.push(a > 0 && b > 0 ? (a + (b - a) * f) * 1000 : 0); } s += l; } X.push(r.X[i]); Z.push(r.Z[i]); S.push(s * 1000); Yi.push(Math.max(0, (r.Yr || r.Y)[i]) * 1000); }
    const e = { r, X, Z, S, Yi, n: X.length, h: r.w / 2, H: r.w / 2 + (trottoir(r) ? .0016 : 0) + .0003, Y: null, D: null, no: [null, null] }; T.push(e); return e; };
  const pontes = new Set(); for (const L of RU) for (const r of L) if (r.pos > 0 && r.t < 8 && r.t >= 5) for (const e of [0, r.X.length - 1]) pontes.add(bc(r.X[e], r.Z[e]));
  for (const r of TU) if (r.t >= 5) for (const e of [0, r.X.length - 1]) pontes.add(bc(r.X[e], r.Z[e]));
  const pres = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (pontes.has(bc(x + a * .003, z + b * .003))) return true; return false; };
  for (const L of RU) for (const r of L) { if (r.t >= 8) continue; if (r.t >= 5 && !(r.pos > 0) && !(pres(r.X[0], r.Z[0]) || pres(r.X[r.X.length - 1], r.Z[r.Z.length - 1]))) continue; ajouter(r); }
  for (const r of TU) ajouter(r);
  ST.rues = T.length;
  // nœuds : les bouts qui se touchent, au même niveau
  const NO = [];
  for (const e of T) for (const b of [0, 1]) { const i = b ? e.n - 1 : 0, x = e.X[i], z = e.Z[i], y = e.Yi[i], p = e.r.pos; let N = null;
    for (let a = -1; a <= 1 && !N; a++) for (let c = -1; c <= 1 && !N; c++) for (const M of bouts.get(bc(x + a * .003, z + c * .003)) || []) if (Math.hypot(M.x - x, M.z - z) < .002 && (M.p === p || !(y > 0) || !(M.yi > 0) || Math.abs(M.yi - y) < 1.5 || Math.hypot(M.x - x, M.z - z) < .0003 && Math.abs(M.yi - y) < 7)) { N = M; break; } // le même point de la carte : les deux se touchent, même si une altitude relevée est fausse
    if (!N) { N = { x, z, p, yi: y, L: [], y: null }; NO.push(N); const c = bc(x, z); (bouts.get(c) || bouts.set(c, []).get(c)).push(N); }
    N.L.push([e, b]); e.no[b] = N; }
  // ---------- 2. chaînes : à chaque nœud, les deux tronçons qui se continuent le mieux
  const dir = (e, b) => { const i = b ? e.n - 1 : 0; let j = i; const q = b ? -1 : 1; while (j + q >= 0 && j + q < e.n && Math.abs(e.S[j] - e.S[i]) < 5) j += q; const dx = e.X[j] - e.X[i], dz = e.Z[j] - e.Z[i], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (const N of NO) { const P = [], anneau = N.L.filter(([e]) => e.r.t === 4).length > 1; for (let a = 0; a < N.L.length; a++) for (let b = a + 1; b < N.L.length; b++) { const A = N.L[a], B = N.L[b]; if (A[0] === B[0] || anneau && (A[0].r.t === 4) !== (B[0].r.t === 4)) continue; /* un giratoire reste une boucle (30 déc. 2026) : la rue y passait en spirale, 1 m plus haut au second passage */ const u = dir(...A), v = dir(...B), c = -(u[0] * v[0] + u[1] * v[1]); if (c < (N.L.length === 2 ? -.2 : .6)) continue; P.push([c - Math.abs(A[0].r.im - B[0].r.im) * .06 - (A[0].r.nom === B[0].r.nom ? 0 : .08) + (A[0].r.pos !== 0 || B[0].r.pos !== 0 ? .1 : 0), A, B]); }
    P.sort((a, b) => b[0] - a[0]); const pris = new Set(); for (const [, A, B] of P) { const ka = A[0], kb = B[0]; if (pris.has(ka) || pris.has(kb)) continue; pris.add(ka); pris.add(kb); (A[0].suite || (A[0].suite = [null, null]))[A[1]] = B; (B[0].suite || (B[0].suite = [null, null]))[B[1]] = A; } }
  // ---------- tracé en plan : une courbe douce qui passe par les points de la BD TOPO (spline de Catmull-Rom centripète). Avant, un virage était une suite de segments.
  for (const e of T) { const r = e.r; if (r.t >= 5 || r.pos !== 0 && !r.o && r.X.length < 3) continue; let X = r.X, Z = r.Z, Y = r.Yr || r.Y; const m = X.length;
    if (r.o && r.pos === 0) { const [ox, oz, oy] = r.o, k = ox.length, d0 = Math.hypot(ox[0] - X[0], oz[0] - Z[0]), d1 = Math.hypot(ox[k - 1] - X[m - 1], oz[k - 1] - Z[m - 1]); if (d0 < 1e-7 && d1 < 1e-7) { X = ox; Z = oz; Y = oy; } else if (d0 < .009 && d1 < .009) { const pr = (a, b, c, d, p, q) => (a - c) * (p - a) + (b - d) * (q - b) > 0; const g = d0 > 1e-7, h = d1 > 1e-7; if ((!g || pr(ox[0], oz[0], ox[1], oz[1], X[0], Z[0])) && (!h || pr(ox[k - 1], oz[k - 1], ox[k - 2], oz[k - 2], X[m - 1], Z[m - 1]))) { X = [...(g ? [X[0]] : []), ...ox, ...(h ? [X[m - 1]] : [])]; Z = [...(g ? [Z[0]] : []), ...oz, ...(h ? [Z[m - 1]] : [])]; Y = [...(g ? [Y[0]] : []), ...oy, ...(h ? [Y[m - 1]] : [])]; } } }
    e.pl = [X, Z, Y]; }
  for (const e of T) { if (!e.pl) continue; const [X, Z, Y] = e.pl, n = X.length; const hors = b => { const s = e.suite && e.suite[b]; if (s) { const [f, g] = s, P = f.pl || [f.X, f.Z], q = g ? P[0].length - 2 : 1; if (q >= 0 && q < P[0].length) return [P[0][q], P[1][q]]; } const i = b ? n - 1 : 0, j = b ? n - 2 : 1; return [2 * X[i] - X[j], 2 * Z[i] - Z[j]]; };
    const a = hors(0), z = hors(1), PX_ = [a[0], ...X, z[0]], PZ_ = [a[1], ...Z, z[1]], nX = [], nZ = [], nS = [], nY = []; let s = 0; const put = (x, zz, y) => { if (nX.length) s += Math.hypot(x - nX[nX.length - 1], zz - nZ[nZ.length - 1]) * 1000; nX.push(x); nZ.push(zz); nS.push(s); nY.push(y); };
    put(X[0], Z[0], Y[0] * 1000); for (let i = 1; i < n; i++) { const p = [0, 1, 2, 3].map(k => [PX_[i - 1 + k], PZ_[i - 1 + k]]), dl = k => Math.sqrt(Math.max(1e-6, Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]))), t0 = 0, t1 = dl(0), t2 = t1 + dl(1), t3 = t2 + dl(2), L = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), N = Math.max(1, Math.ceil(L / .002));
      for (let k = 1; k <= N; k++) { const u = k / N, y = Y[i - 1] > 0 && Y[i] > 0 ? (Y[i - 1] + (Y[i] - Y[i - 1]) * u) * 1000 : k === N ? Y[i] * 1000 : 0; if (k === N) { put(X[i], Z[i], y); break; } const t = t1 + (t2 - t1) * u, C = [0, 1].map(c => { const A1 = (p[0][c] * (t1 - t) + p[1][c] * (t - t0)) / (t1 - t0), A2 = (p[1][c] * (t2 - t) + p[2][c] * (t - t1)) / (t2 - t1), A3 = (p[2][c] * (t3 - t) + p[3][c] * (t - t2)) / (t3 - t2), B1 = (A1 * (t2 - t) + A2 * (t - t0)) / (t2 - t0), B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1); return (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1); }); put(C[0], C[1], y); } }
    e.X = nX; e.Z = nZ; e.S = nS; e.Yi = nY; e.n = nX.length; e.courbe = true; }
  const CH = [], vu = new Set();
  for (const e0 of T) while (!vu.has(e0)) { let e = e0, sens = 0; const tour = new Set([e0]); // remonter jusqu'au début
    for (;;) { const s = e.suite && e.suite[sens]; if (!s || tour.has(s[0]) || vu.has(s[0])) break; e = s[0]; sens = s[1] ? 0 : 1; tour.add(e); }
    const C = []; let b = sens; const vus = new Set([e.no[b]]); /* une chaîne ne repasse pas par un carrefour déjà traversé, sauf pour se refermer sur son départ */ for (;;) { C.push([e, b]); vu.add(e); vus.add(e.no[1 - b]); const s = e.suite && e.suite[1 - b]; if (!s || vu.has(s[0])) break; const f = s[0].no[1 - s[1]]; if (vus.has(f) && f !== C[0][0].no[C[0][1]]) break; if (e.no[1 - b] === C[0][0].no[C[0][1]]) break; e = s[0]; b = s[1]; } // b : le bout par lequel on entre (0 : dans le sens des points)
    let im = 9, L = 0; for (const [q] of C) { im = Math.min(im, q.r.t >= 5 ? 8 : q.r.im); L += q.S[q.n - 1]; } CH.push({ C, im, L }); }
  CH.sort((a, b) => a.im - b.im || b.L - a.L); ST.chaines = CH.length;
  // ---------- ce qui est déjà dessiné : segments rangés par cases de 10 m
  const G = new Map(), gc = (x, z) => Math.floor(x / .01) * 65536 + Math.floor(z / .01);
  const SG = []; // [e, q] : le segment q-1 → q du tronçon e
  const ranger = e => { for (let q = 1; q < e.n; q++) { const k = SG.push([e, q]) - 1, m = e.H, a0 = Math.floor((Math.min(e.X[q - 1], e.X[q]) - m) / .01), a1 = Math.floor((Math.max(e.X[q - 1], e.X[q]) + m) / .01), b0 = Math.floor((Math.min(e.Z[q - 1], e.Z[q]) - m) / .01), b1 = Math.floor((Math.max(e.Z[q - 1], e.Z[q]) + m) / .01); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const c = a * 65536 + b; (G.get(c) || G.set(c, []).get(c)).push(k); } } };
  // hauteur (m) de la chaussée déjà dessinée la plus proche, au même niveau que y ; null sinon
  const dejaLa = (x, z, y, ecart, soi, niveau) => { const L = G.get(gc(x, z)); if (!L) return null; let bd = 1e9, by = null; for (const k of L) { const [e, q] = SG[k]; if (soi.has(e) || niveau < 2 && (niveau === 0) !== (e.r.pos === 0) || niveau === 2 && e.r.pos < 0) continue; const ax = e.X[q - 1], az = e.Z[q - 1], dx = e.X[q] - ax, dz = e.Z[q] - az, l2 = dx * dx + dz * dz || 1e-12, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d > e.h || d / e.h > bd) continue; const l = Math.sqrt(l2), c = ((x - ax) * -dz + (z - az) * dx) / l, h = e.Y[q - 1] + (e.Y[q] - e.Y[q - 1]) * t + (e.D[q - 1] + (e.D[q] - e.D[q - 1]) * t) * c * 1000; if (Math.abs(h - y) > ecart) continue; bd = d / e.h; by = h; } return by; };
  // écart général entre la BD TOPO et le relief : sert là où il n'y a pas de rue au sol à côté d'un pont
  const dg = []; for (let i = 0; i < T.length; i += 7) { const e = T[i]; if (e.r.pos !== 0) continue; const q = e.n >> 1; if (e.Yi[q] > 0) dg.push(sol(e.X[q], e.Z[q]) * 1000 - e.Yi[q]); } const DG = dg.length ? mediane(dg) : 0;
  top('chaines');
  // ---------- 3. le profil de chaque chaîne, les routes principales d'abord
  for (const c of CH) { const X = [], Z = [], S = [], Yi = [], P = [], HW = [], Gd = [], W = [], Dv = [], De = [], Fx = [], soi = new Set(c.C.map(q => q[0])); let s0 = 0;
    for (const [e, b] of c.C) { const m = e.n; for (let i = 0; i < m; i++) { const q = b ? m - 1 - i : i; if (i === 0 && X.length) { De[De.length - 1].push([e, q, b ? -1 : 1]); continue; } X.push(e.X[q]); Z.push(e.Z[q]); S.push(s0 + (b ? e.S[m - 1] - e.S[q] : e.S[q])); Yi.push(e.Yi[q]); P.push(e.r.pos); HW.push(e.h); De.push([[e, q, b ? -1 : 1]]); } s0 += e.S[m - 1]; }
    const n = X.length; ST.points += n;
    // le même tracé, sans à-coup de volant : chaque virage se prend d'un seul mouvement (moins de 90 cm d'écart avec l'axe de l'IGN, dont la précision est de 1 à 2,5 m) ; les rues qui débouchent suivent
    { const w = new Float64Array(n).fill(1), X0_ = X.slice(), Z0_ = Z.slice(), nd = []; for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) w[i] = 1e4; if (P[i] !== 0) w[i] = Math.max(w[i], 6); for (const [e, q] of De[i]) for (const b of [0, 1]) if (q === (b ? e.n - 1 : 0)) { const N = e.no[b]; nd.push([i, N]); if (N.pose) { X[i] = N.x; Z[i] = N.z; w[i] = 1e4; } else if (N.L.length > 2) w[i] = Math.max(w[i], 5); } if (releve(X[i], Z[i]) != null) w[i] = 1e4; }
      if (n > 6 && c.im < 8) { const m1 = X[0], m2 = Z[0], gx = X.map(v => (v - m1) * 1000), gz = Z.map(v => (v - m2) * 1000); for (let l = onde(24), t = 0; t < 6; t++, l /= 5) { const A = tendre(S, gx, w, l), B = tendre(S, gz, w, l); let m = 0; for (let i = 0; i < n; i++) if (w[i] < 1e3) m = Math.max(m, Math.hypot(A[i] - gx[i], B[i] - gz[i])); if (m > .9 && t < 5) continue; if (m <= .9) for (let i = 1; i < n - 1; i++) { X[i] = m1 + A[i] / 1000; Z[i] = m2 + B[i] / 1000; } break; } }
      for (let i = 0; i < n; i++) if (X[i] !== X0_[i] || Z[i] !== Z0_[i]) for (const [e, q] of De[i]) { e.X[q] = X[i]; e.Z[q] = Z[i]; }
      for (const [i, N] of nd) if (!N.pose) { N.pose = true; N.x = X[i]; N.z = Z[i]; } }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tx = X[b] - X[a], tz = Z[b] - Z[a], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l; Dv.push(0); W.push(1); Fx.push(0);
      if (P[i] !== 0) { Gd.push(null); continue; }
      { const y = bord(X[i], Z[i]); if (y != null) { Gd.push(y * 1000); W[i] = 2e5; Fx[i] = 1; De[i].bord = 1; continue; } } // au bord de la ville, la rue est à la hauteur de la route de l'île qui la continue (31 déc. 2026)
      const r = releve(X[i], Z[i]); if (r != null) { Gd.push(r * 1000); W[i] = 200; Fx[i] = 1; continue; } // relevé au centimètre par « Voirie péi » : il fait foi
      if ((i & 1) && i < n - 1 && P[i + 1] === 0 && P[i - 1] === 0 && !Fx[i - 1] && releve(X[i + 1], Z[i + 1]) == null && bord(X[i + 1], Z[i + 1]) == null) { Gd.push(null); Fx[i] = 2; continue; } // un point sur deux se lit sur le relief, l'autre est au milieu
      const g = sol(X[i], Z[i]) * 1000, h = HW[i] * .9, g1 = sol(X[i] + nx * h, Z[i] + nz * h) * 1000, g2 = sol(X[i] - nx * h, Z[i] - nz * h) * 1000; Gd.push(Math.abs(g1 - g2) < 6 ? (g * 2 + g1 + g2) / 4 : g); Dv[i] = clamp((g1 - g2) / (2000 * h), -.4, .4); }
    for (let i = 1; i < n - 1; i++) if (Fx[i] === 2) { Fx[i] = 0; Gd[i] = (Gd[i - 1] + Gd[i + 1]) / 2; Dv[i] = (Dv[i - 1] + Dv[i + 1]) / 2; }
    const Sol0 = Gd.slice(); // le terrain tel qu'il est lu, avant toute correction : le garde-fou des rues volantes s'y réfère
    // altitudes de la BD TOPO inutilisables : elles plongent de plus de 35 % sur quelques mètres (point sans altitude)
    { const mv = new Uint8Array(n); for (let i = 1; i < n; i++) if (Math.abs(Yi[i] - Yi[i - 1]) > .35 * Math.max(.5, S[i] - S[i - 1])) mv[i] = mv[i - 1] = 1; for (let i = 0; i < n; i++) if (P[i] !== 0 && mv[i]) { let j = i; while (j + 1 < n && P[j + 1] !== 0) j++; let k = i; while (k > 0 && P[k - 1] !== 0) k--; let tous = true; for (let q = k; q <= j; q++) if (!mv[q] && Yi[q] > 0) tous = false; if (tous) for (let q = k; q <= j; q++) mv[q] = 0; i = j; } /* une passerelle raide d'un bout à l'autre garde son altitude, sinon plus rien ne la tient */ for (let i = 0; i < n; i++) if (mv[i]) Yi[i] = 0; }
    // digue, jetée, pont que la BD TOPO dit « au sol » : le laser voit la mer ou la ravine, très loin sous la route
    // une altitude fausse de la BD TOPO (l'allée Steve Biko, à La Possession, montait à 100 m dans le ciel, 30 déc. 2026) : elle saute d'un point à l'autre, ou s'écarte de plus de 40 m du relief ; le relief fait foi
    { const E = i => Gd[i] - Yi[i], loin = i => P[i] === 0 && !Fx[i] && Yi[i] > 0 && Math.abs(E(i) - DG) > 8, saut = (i, j) => i < 0 || j >= n || P[i] !== 0 || P[j] !== 0 || !(Yi[i] > 0) || !(Yi[j] > 0) ? false : Math.abs(Yi[i] - Yi[j]) > Math.max(2, .5 * (S[j] - S[i])); for (let i = 0; i < n; i++) { if (!loin(i)) continue; let j = i, m = 0, d = false; while (j + 1 < n && loin(j + 1)) j++; for (let q = i; q <= j; q++) { m = Math.max(m, Math.abs(E(q) - DG)); if (q > i && saut(q - 1, q)) d = true; } if (m > 40 || d || saut(i - 1, i) || saut(j, j + 1)) { ST.faux = (ST.faux || 0) + j - i + 1; for (let q = i; q <= j; q++) Yi[q] = 0; } i = j; } }
    { const E = i => Gd[i] - Yi[i]; for (let i = 0; i < n; i++) { if (P[i] !== 0 || Fx[i] || !(Yi[i] > 0)) continue; if (!(Math.abs(E(i) - DG) > (c.im <= 4 ? 6 : 12) || solNu(X[i], Z[i]) < .0003 && Yi[i] > 1)) continue; const L = []; for (let j = i; j >= 0 && S[i] - S[j] < 60; j--) if (P[j] === 0 && Yi[j] > 0 && Math.abs(E(j) - DG) < 6 && Gd[j] > .5) L.push(E(j)); for (let j = i; j < n && S[j] - S[i] < 60; j++) if (P[j] === 0 && Yi[j] > 0 && Math.abs(E(j) - DG) < 6 && Gd[j] > .5) L.push(E(j)); De[i].vol = Yi[i] + (L.length ? mediane(L) : DG); }
      for (let i = 0; i < n; i++) if (De[i].vol != null) { Gd[i] = De[i].vol; W[i] = .1; Dv[i] = 0; } }
    // ouvrages de la chaîne : altitude de la BD TOPO, recalée de chaque côté sur le relief de la rue
    const ouv = []; for (let i = 0; i < n; i++) if (P[i] !== 0) { let j = i; while (j + 1 < n && P[j + 1] !== 0) j++; ouv.push([i, j]); i = j; }
    const recal = (i, q) => { const L = []; for (let j = i; j >= 0 && j < n && Math.abs(S[j] - S[i]) < 50; j += q) { if (P[j] !== 0) break; if (Math.abs(S[j] - S[i]) >= 14 && Yi[j] > 0) L.push(Gd[j] - Yi[j]); } return L.length > 3 ? mediane(L) : null; };
    for (const [a, b] of ouv) { let da = recal(a - 1, -1), db = recal(b + 1, 1); if (da == null) da = db; if (db == null) db = da; if (da == null) da = db = DG; if (Math.abs(da) > 6) da = DG; if (Math.abs(db) > 6) db = DG;
      const L = S[b] - S[a] || 1; for (let i = a; i <= b; i++) { const ok = Yi[i] > 0; Gd[i] = ok ? Yi[i] + da + (db - da) * (S[i] - S[a]) / L : 0; W[i] = ok ? .25 : 0; }
      // un tablier ne plonge pas dans la ravine (route de Mafate) : s'il passe bien plus bas que la ligne qui joint ses deux rives, c'est cette ligne
      if (P[a] > 0 && a > 0 && b < n - 1 && P[a - 1] === 0 && P[b + 1] === 0) { const g0 = Gd[a - 1], g1 = Gd[b + 1]; let creux = 0; for (let i = a; i <= b; i++) if (W[i] > 0) creux = Math.max(creux, g0 + (g1 - g0) * (S[i] - S[a - 1]) / (S[b + 1] - S[a - 1]) - Gd[i]); if (creux > Math.max(1.5, .04 * L) && Math.abs(g1 - g0) < .15 * L + 1) { ST.creux = (ST.creux || 0) + 1; for (let i = a; i <= b; i++) { Gd[i] = g0 + (g1 - g0) * (S[i] - S[a - 1]) / (S[b + 1] - S[a - 1]); W[i] = 1; } da = db = null; } }
      if (da == null) continue;
      for (const [k, q, d] of [[a, -1, da], [b, 1, db]]) for (let i = k + q; i >= 0 && i < n && P[i] === 0 && Math.abs(S[i] - S[k]) < 24; i += q) { const f = ss(13, 24, Math.abs(S[i] - S[k])); if (Fx[i]) break; if (Yi[i] > 0 && Math.abs(Yi[i] + d - Gd[i]) < 9) { Gd[i] = Gd[i] * f + (Yi[i] + d) * (1 - f); W[i] = .15 + .85 * f; } else W[i] = f; Dv[i] *= f; } }
    // une altitude du relief qui saute par rapport à la BD TOPO (ravin, mur, toit) ne compte presque plus
    { const E = new Float64Array(n), ok = new Uint8Array(n); for (let i = 0; i < n; i++) if (P[i] === 0 && Yi[i] > 0) { E[i] = Gd[i] - Yi[i]; ok[i] = 1; }
      let m = 0, nb = 0; for (let i = 0; i < n; i++) { if (i % 5 === 0) { const L = []; for (let j = Math.max(0, i - 23); j <= Math.min(n - 1, i + 27); j += 2) if (ok[j]) L.push(E[j]); nb = L.length; m = nb ? mediane(L) : 0; } if (!ok[i] || Fx[i] || nb < 6) continue; const d = Math.abs(E[i] - m), s = fin(De[i][0][0].r) ? 2 : 1.1; if (d > s) { W[i] *= .04; Gd[i] = Yi[i] + m; Dv[i] = 0; } } }
    // la route de l'île passe parfois 5 à 10 m plus haut ou plus bas que le relief fin : la rue la rejoint en douceur, 15 % au plus, au lieu d'une rampe de 40 % sur le dernier virage (31 déc. 2026)
    for (let i = 0; i < n; i++) if (De[i].bord) for (const q of [-1, 1]) { const k = i + q; if (k < 0 || k >= n || De[k].bord || Fx[k] || P[k] !== 0) continue; const d = Gd[i] - Gd[k], L = Math.min(170, Math.abs(d) * 10 + 8); if (Math.abs(d) < .8 || Math.abs(d) > 20) continue; for (let j = k; j >= 0 && j < n && P[j] === 0 && !Fx[j] && Math.abs(S[j] - S[i]) < L; j += q) { const u = Math.abs(S[j] - S[i]) / L, f = d * (1 - u) * (1 - u) * (1 + 2 * u); Gd[j] += f; Sol0[j] += f; } }
    // rues déjà dessinées : on prend leur surface dans le carrefour
    const N0 = De[0][0], N1 = De[n - 1][0];
    for (let i = 0; i < n; i++) { if (Fx[i]) continue; const ref = W[i] > 0 ? Gd[i] : null; if (ref == null) continue; let y = dejaLa(X[i], Z[i], ref, 2.5, soi, P[i] ? 1 : 0); if (y == null && !(P[i] < 0) && (P[i] ? ouv.some(([a, b]) => i >= a && i <= b && Math.min(S[i] - S[a], S[b] - S[i]) < 9) : Math.min(S[i], S[n - 1] - S[i]) < 9)) y = dejaLa(X[i], Z[i], ref, 1.6, soi, 2); /* au bout d'un pont, la rue qui le croise a déjà sa hauteur */ if (y != null) { Gd[i] = y; W[i] = 30; Dv[i] *= .3; } }
    for (const D of De) for (const [e, q] of D) for (const b of [0, 1]) if (q === (b ? e.n - 1 : 0) && e.no[b].y != null) { const i = De.indexOf(D); Gd[i] = e.no[b].y; W[i] = 2e5; } // 30 déc. 2026 : à 3000, un petit giratoire de route nationale restait plat et ses rues arrivaient 1 m plus haut ou plus bas
    // un bout de rue s'arrête à niveau : poids un peu plus fort
    for (const i of [0, n - 1]) if (W[i] === 1) W[i] = 3;
    const Lc = Math.min(Math.max(26, S[n - 1] * .8), c.im <= 2 ? 120 : c.im === 3 ? 90 : c.im === 4 ? 64 : c.im === 8 ? 26 : 46), lam = onde(Lc); /* un tronçon court se plie plus vite qu'une longue route */ const boucle = n > 6 && De[0][0][0].no[c.C[0][1]] === c.C[n && c.C.length - 1][0].no[1 - c.C[c.C.length - 1][1]];
    // une boucle (rond-point) se referme à la même hauteur : on la déroule trois fois et on garde le tour du milieu
    const courbe = () => { const g = Gd.map(v => v || 0); if (!boucle) return tendre(S, g, W, lam); const m = n - 1, S3 = [], G3 = [], W3 = [], Lt = S[n - 1]; for (let t = 0; t < 3; t++) for (let i = 0; i < m; i++) { S3.push(S[i] + t * Lt); G3.push(i ? g[i] : W[0] >= W[m] ? g[0] : g[m]); W3.push(i ? W[i] : Math.max(W[0], W[m])); } const H = tendre(S3, G3, W3, lam), Y = new Float64Array(n); for (let i = 0; i < m; i++) Y[i] = H[m + i]; Y[m] = Y[0]; return Y; };
    let Y = courbe();
    // une rue relevée au laser tous les 2 m : la courbe reste à moins de 20 cm de la mesure ; là où le lissage s'en éloigne, le relevé pèse plus lourd
    const FI = P.map((v, i) => v === 0 && !Fx[i] && S[i] > 12 && S[n - 1] - S[i] > 12 && fin(De[i][0][0].r) && [2, 4].every(k => i < k || i >= n - k || Math.abs(Gd[i + k] - 2 * Gd[i] + Gd[i - k]) < .22 * k)); /* pas où la mesure saute elle-même (mur, talus, carrefour) */ if (FI.some(Boolean)) for (let t = 0; t < 4; t++) { let ch = false; for (let i = 0; i < n; i++) if (FI[i] && W[i] >= .9 && W[i] < 30 && Math.abs(Y[i] - Gd[i]) > .30) { W[i] = Math.min(3, W[i] * 1.6); ch = true; } if (!ch) break; Y = courbe(); }
    // un tunnel passe sous les rues qui le croisent (et sous le terrain, loin de ses bouches)
    if (c.C.some(([e]) => e.r.pos < 0)) for (let tour = 0; tour < 4; tour++) { let change = false; for (const [a, b] of ouv) for (let i = a; i <= b; i++) { if (!(P[i] < 0)) continue; const e = De[i][0][0], ht = e.r.ht || 4.3, L = G.get(gc(X[i], Z[i])) || []; let h = 1e9; for (const k of L) { const [f, q] = SG[k]; if (f.r.pos !== 0 || soi.has(f)) continue; const ax = f.X[q - 1], az = f.Z[q - 1], dx = f.X[q] - ax, dz = f.Z[q] - az, t = clamp(((X[i] - ax) * dx + (Z[i] - az) * dz) / (dx * dx + dz * dz || 1e-12), 0, 1); if (Math.hypot(ax + dx * t - X[i], az + dz * t - Z[i]) < f.H + e.h && Math.min(S[i] - S[a], S[b] - S[i]) > 3) h = Math.min(h, f.Y[q - 1] + (f.Y[q] - f.Y[q - 1]) * t); }
        const ub = h - .6 - ht; if (Y[i] > ub + .02) { Gd[i] = ub - .05; W[i] = 20; change = true; } } if (!change) break; Y = courbe(); }
    // un pont garde le passage de ce qu'il enjambe : la hauteur de la BD TOPO, ou 4,50 m si elle en donne plus
    if (ouv.some(([a]) => P[a] > 0)) for (let tour = 0; tour < 4; tour++) { let change = false; for (const [a, b] of ouv) for (let i = a; i <= b; i++) { if (!(P[i] > 0) || Fx[i] || !(Yi[i] > 0) || Math.min(S[i] - S[a], S[b] - S[i]) < 4) continue; const g = sol(X[i], Z[i]) * 1000, r = Yi[i] - g; if (!(r > 2.5 && r < 30)) continue; const bas = g + Math.min(r, 4.5); if (Y[i] < bas - .02) { Gd[i] = bas + .1 + tour * .15; W[i] = 20; change = true; } } if (!change) break; Y = courbe(); }
    // garde-fou (gardes.js) : une rue au sol reste au sol. Sans mesure sûre, la courbe partait toute seule (une rue de La Possession volait à 100 m) ; elle revient au terrain,
    // sauf là où la carte confirme la hauteur (digue, ravine franchie, route au pied d'un rempart : règle 10)
    const Yc = Y, Gc = Gd.slice(), Wc = W.slice(), sur = new Uint8Array(n), M = c.im <= 5 ? REGLES.pente : REGLES.penteChemin;
    const auSol = () => { for (let t = 0; t < 4; t++) { let ch = false; for (let i = 0; i < n; i++) { if (sur[i] || P[i] !== 0 || Fx[i] === 1 || Sol0[i] == null || Sol0[i] < .5) continue; if (Math.abs(Y[i] - Sol0[i]) <= REGLES.vol || Yi[i] > 0 && De[i].vol == null && Math.abs(Yi[i] + DG - Y[i]) < 4 && t < 1) continue; if (De[i].vol != null && Math.abs(De[i].vol - Y[i]) < 2) continue; Gd[i] = Sol0[i]; W[i] = Math.max(1, Math.min(W[i], 3) * (1 + t * 2)); ch = true; } if (!ch) break; if (!t) ST.volantes = (ST.volantes || 0) + 1; Y = courbe(); } };
    // garde-fou (gardes.js) : aucune rue plus raide que ce qu'un véhicule peut monter ; carrefours et relevés ne bougent pas
    const adoucir = () => c.im < 9 ? pente(S, Y, M, i => W[i] >= 30 || Fx[i] === 1 || P[i] !== 0) : Y;
    if (ACTIF) { auSol(); let H = adoucir();
      // règle 10 : le terrain donne une pente impossible (il lit le rempart, pas la route) et la carte confirmait la hauteur : on garde la carte, à cet endroit seulement
      if (c.im < 9 && Y !== Yc) { const L = raides(S, H, REGLES.impossible); let nb = 0; for (const s of L) for (let i = 0; i < n; i++) if (!sur[i] && Math.abs(S[i] - s) < 90 && confirmee(Yi[i], De[i].vol, DG, Yc[i], Sol0[i])) { sur[i] = 1; nb++; } if (nb) { for (let i = 0; i < n; i++) { Gd[i] = Gc[i]; W[i] = Wc[i]; } Y = Yc; auSol(); H = adoucir(); ST.carte = (ST.carte || 0) + 1; } }
      if (H !== Y) { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(H[i] - Y[i])); ST.pentes = (ST.pentes || 0) + 1; ST.penteMax = Math.max(ST.penteMax || 0, m); Y = H; } }
    // dévers : celui du relevé, adouci sur 12 m, 6 % au plus, nul sur un ouvrage
    // dans un virage, la route penche vers l'intérieur : 2,5 % pour un rayon de 250 m, 6 % à 50 m et moins (Cerema, ARP 2022 : dévers de 2,5 à 7 % selon 1/R)
    const Cr = new Float64Array(n); for (let i = 0; i < n; i++) { let a = i, b = i; while (a > 0 && S[i] - S[a] < 8) a--; while (b < n - 1 && S[b] - S[i] < 8) b++; if (a === i || b === i) continue; const ux = X[i] - X[a], uz = Z[i] - Z[a], vx = X[b] - X[i], vz = Z[b] - Z[i], lu = Math.hypot(ux, uz) || 1e-9, lv = Math.hypot(vx, vz) || 1e-9; Cr[i] = Math.asin(clamp((ux * vz - uz * vx) / (lu * lv), -1, 1)) / ((S[b] - S[a]) / 2 || 1); }
    const Dw = new Float64Array(n); for (let i = 0; i < n; i++) { if (P[i] !== 0) continue; const k = Math.abs(Cr[i]), w = W[i] >= 30 ? 0 : ss(1 / 400, 1 / 160, k), d = -Math.sign(Cr[i]) * clamp(.025 + .035 * (k - 1 / 250) / (1 / 50 - 1 / 250), .025, .06); Dw[i] = clamp(Dv[i], -.06, .06) * (1 - w) + d * w; }
    const Df = new Float64Array(n); for (let i = 0; i < n; i++) { if (P[i] !== 0) continue; let sa = 0, sw = 0; for (let j = Math.max(0, i - 12); j <= Math.min(n - 1, i + 12); j++) { const w = Math.max(0, 1 - Math.abs(S[j] - S[i]) / 20); sa += w * Dw[j]; sw += w; } Df[i] = sa / (sw || 1); }
    for (let i = 0; i < n; i++) for (const [e, q, sg] of De[i]) { if (!e.Y) { e.Y = new Float64Array(e.n); e.D = new Float64Array(e.n); e.fx = new Uint8Array(e.n); } e.Y[q] = Y[i]; e.D[q] = Df[i] * sg; e.fx[q] = Fx[i]; for (const b of [0, 1]) if (q === (b ? e.n - 1 : 0) && e.no[b].y == null) e.no[b].y = Y[i]; }
    for (const [e] of c.C) ranger(e); }
  top('profils');
  // ---------- 4. la surface : colonnes de nombres (cases.js)
  // Les places et les hauteurs en 64 bits, le reste en 32 : même chaussée au dixième de micron près, deux fois moins de mémoire
  const K = cases(), VA = colonnes(4, 65536), VB = colonnes(8, 65536, Float32Array); // ax az y0 y1 | dx dz d0 d1 h H bout0 bout1 ; hauteurs en km
  // le bout d'une rue coupe aussi les segments d'à côté (30 déc. 2026) : seul le dernier l'était, et ceux d'avant, larges de 5 m, débordaient au-delà : la N2 barrait la moitié des rues qu'elle enjambe
  const loin = (e, q, b, libre) => { const d = Math.max(0, (b ? e.S[e.n - 1] - e.S[q] : e.S[q - 1]) / 1000); return d < e.H + .001 && libre(b) ? d + 1e-6 : 0; };
  T.forEach(e => { if (e.r.pos !== 0) return; for (let q = 1; q < e.n; q++) { if (e.fx[q] && e.fx[q - 1]) continue; const ax = e.X[q - 1], az = e.Z[q - 1], bx = e.X[q], bz = e.Z[q], libre = b => { const N = e.no[b]; return N.L.length === 1 ? 1 : N.L.some(([f]) => f.r.pos !== 0) ? 2 : 0; };
    const k = VA.ajouter(ax, az, e.Y[q - 1] / 1000, e.Y[q] / 1000), m = e.H; VB.ajouter(bx - ax, bz - az, e.D[q - 1], e.D[q], e.h, e.H, loin(e, q, 0, libre), loin(e, q, 1, libre));
    for (let a = Math.floor((Math.min(ax, bx) - m) / .01); a <= Math.floor((Math.max(ax, bx) + m) / .01); a++) for (let b = Math.floor((Math.min(az, bz) - m) / .01); b <= Math.floor((Math.max(az, bz) + m) / .01); b++) K.ajouter(a * 65536 + b, k); } });
  const surface = lireChaussee(K.finir(), VA.finir(), VB.finir());
  top('surface');
  // ---------- 5. le relief sous les chaussées
  const N0 = FH.slice(), CI = new Map(), R0 = PX * 1.45;
  const viser = (e, marge) => { const R = e.H + R0; for (let q = 1; q < e.n; q++) { if (e.fx && e.fx[q] && e.fx[q - 1]) continue; const ax = e.X[q - 1], az = e.Z[q - 1], dx = e.X[q] - ax, dz = e.Z[q] - az, l2 = dx * dx + dz * dz || 1e-14, l = Math.sqrt(l2), d0 = e.S[q - 1] / 1000, d1 = (e.S[e.n - 1] - e.S[q]) / 1000, f0 = d0 < R && e.no[0].L.some(([f]) => f.r.pos !== e.r.pos), f1 = d1 < R && e.no[1].L.some(([f]) => f.r.pos !== e.r.pos);
    for (let gj = Math.max(1, Math.ceil((Math.min(az, az + dz) - R - Z0) / PZ)); gj <= Math.min(VZ - 2, Math.floor((Math.max(az, az + dz) + R - Z0) / PZ)); gj++) for (let gi = Math.max(1, Math.ceil((Math.min(ax, ax + dx) - R - X0) / PX)); gi <= Math.min(VX - 2, Math.floor((Math.max(ax, ax + dx) + R - X0) / PX)); gi++) {
      const x = X0 + gi * PX, z = Z0 + gj * PZ, tb = ((x - ax) * dx + (z - az) * dz) / l2, t = clamp(tb, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d > R) continue; if (f0 && -tb * l > d0 + .0005 || f1 && (tb - 1) * l > d1 + .0005) continue; // au-delà d'un bout d'ouvrage, le relief garde la main
      const gr = (e.Y[q] - e.Y[q - 1]) / l, c = clamp(((z - az) * dx - (x - ax) * dz) / l, -R, R), lon = clamp((tb - t) * l, -R0, R0), y = (e.Y[q - 1] + (e.Y[q] - e.Y[q - 1]) * t + gr * lon) / 1000 + (e.D[q - 1] + (e.D[q] - e.D[q - 1]) * t) * c - marge, k = gj * VX + gi, p = CI.get(k), ex = d - e.H, sousPont = e.r.pos > 0;
      if (!p) CI.set(k, [y, ex, sousPont ? 1 : 0, sousPont ? 1e9 : ex]); else { if (sousPont) p[2] = 1; else p[3] = Math.min(p[3], ex); if (y < p[0]) { p[0] = y; p[1] = ex; } } } } };
  for (const e of T) if (e.r.pos === 0) viser(e, .00004); else if (e.r.pos > 0) viser(e, .0001);
  for (const [k, [y, ex, pont, sol0]] of CI) { if (MER[k] < 200 && !(y < N0[k] && y > .0012)) continue; /* au bord de l'eau, on creuse quand même le relief qui recouvre la rue (rue Amiral Lacaze, 30 déc. 2026) */ const v0 = N0[k]; if (Math.abs(y - v0) < 1e-6) continue; const x = X0 + (k % VX) * PX, z = Z0 + Math.floor(k / VX) * PZ;
    if (y < v0) { if (ex > PX * .5 && v0 - y > .0006 && dur(k)) { ST.retenus++; continue; } let v = Math.max(y, v0 - .02); if (ex > PX * .6 && toitEn(x, z) > 0) v = Math.min(v0, Math.max(v, basePres(x, z, 0) - .003)); if (v > y + 1e-6) ST.retenus++; FH[k] = v; ST.deblai++; }
    else { if (pont || dur(k) || sol0 > PX * 1.05) continue; let b = false; for (const [a, c] of [[0, 0], [.0035, 0], [-.0035, 0], [0, .0035], [0, -.0035]]) if (toitEn(x + a, z + c) > 0) { b = true; break; } if (b) continue; FH[k] = Math.min(y, v0 + .005); ST.remblai++; } }
  top('relief');
  // contrôle : si un triangle du relief dépasse encore de la chaussée (monument, maison, voie voisine), ses trois points descendent, et rien d'autre
  ST.reprises = 0; const nu = (x, z) => { const a = clamp((x - X0) / PX, 0, VX - 1.001), b = clamp((z - Z0) / PZ, 0, VZ - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * VX + i; return u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + VX, v]] : [[k + VX + 1, u + v - 1], [k + VX, 1 - u], [k + 1, 1 - v]]; };
  for (let tour = 0; tour < 3; tour++) for (const e of T) { if (e.r.pos !== 0 || e.r.t >= 5) continue; for (let q = 0; q < e.n; q++) { if (e.fx[q]) continue; const a = Math.max(0, q - 1), b = Math.min(e.n - 1, q + 1); let tx = e.X[b] - e.X[a], tz = e.Z[b] - e.Z[a]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      for (const f of [-e.h, 0, e.h]) { const x = e.X[q] - tz * f, z = e.Z[q] + tx * f; if (solNu(x, z) < e.Y[q] / 1000 + e.D[q] * f - .00001) continue; const y = surface(x, z); if (y < 0) continue; const t = nu(x, z); let g = 0, w2 = 0; for (const [k, w] of t) { g += FH[k] * w; w2 += w * w; } const d = g - y + .00002; if (d < .00006) continue; for (const [k, w] of t) if (MER[k] >= 200 || y > .0012) FH[k] -= d * w / w2; ST.reprises++; } } }
  // les tabliers et les tunnels prennent leur hauteur ; un point tous les 4 m au plus, pour que la pente soit douce
  top('controle');
  // le tracé et la pente définitifs servent à tout ce qui suit la rue : chaussée, marquage, circulation, véhicules
  for (const e of T) { if (e.r.pos !== 0 || !e.courbe) continue; const r = e.r, X = [], Z = [], Y = [], Sv = []; let s = 0, da = 0, dc = -99; for (let q = 0; q < e.n; q++) { if (q) s += Math.hypot(e.X[q] - e.X[q - 1], e.Z[q] - e.Z[q - 1]); if (q && q < e.n - 1) { const a = Math.atan2(e.X[q + 1] - e.X[q], e.Z[q + 1] - e.Z[q]); if (dc > -9) da += Math.abs(Math.atan2(Math.sin(a - dc), Math.cos(a - dc))); dc = a; if (da < .035 && s - Sv[Sv.length - 1] < .024) continue; da = 0; } X.push(e.X[q]); Z.push(e.Z[q]); Y.push(e.Y[q] / 1000); Sv.push(s); } if (Sv.length > 1 && s > 1e-6) { r.X = X.slice(); r.Z = Z.slice(); r.S = Sv.slice(); /* au plus juste : une liste qui a grandi garde de la place vide */ r.L = s; r.Yr = r.Yr || null; r.Y = Y.slice(); } delete r.o; }
  for (const e of T) { if (e.r.pos === 0) continue; const r = e.r, X = [], Z = [], Y = [], Sv = []; let der = -9; for (let q = 0; q < e.n; q++) if (q === 0 || q === e.n - 1 || e.S[q] - der >= 3.9) { X.push(e.X[q]); Z.push(e.Z[q]); Y.push(e.Y[q] / 1000); Sv.push(e.S[q] / 1000); der = e.S[q]; } r.X = X; r.Z = Z; r.Y = Y; r.S = Sv; r.L = Sv[Sv.length - 1]; }
  // bords des chaussées plus hauts que le relief : talus et murets dessinés avec les ponts (geoPont)
  const BORDS = []; for (const e of T) { if (e.r.pos !== 0) continue; BORDS.push({ r: e.r, X: Float64Array.from(e.X), Z: Float64Array.from(e.Z), Y: Float32Array.from(e.Y, y => y / 1000), D: Float32Array.from(e.D), H: e.H, n: e.n, fx: e.fx }); }
  ST.ms = Date.now() - t0; ST.temps = TPS;
  return { surface, BORDS, ST };
}
