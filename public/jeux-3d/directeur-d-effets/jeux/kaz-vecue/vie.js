/* La kaz vécue : calcul pur. Une recette de vie + un plan + des meubles => usure, soleil, fumée, mains, humidité, poussière, lumière.
   Essai privé, 30 décembre 2026. Aucune dépendance. */
export const RECETTES = {
  gramoun: { nom: 'Gramoun', graine: 11, ans: 62, lat: -21, facade: 95, feu: 5, menage: .8, humide: .35, sel: 0,
    gens: [{ pas: 1, parcours: { 'lit>potager': 3, 'potager>bascule': 5, 'bascule>porte': 7, 'bascule>console': 4, 'potager>table': 3, 'lit>armoire': 2, 'porte>potager': 4, 'lit>bascule': 3 } }],
    objets: { savate: 1, panier: 1 } },
  famille: { nom: 'Famille', graine: 23, ans: 14, lat: -21, facade: 95, feu: .4, menage: .5, humide: .3, sel: 0,
    gens: [{ pas: 1, parcours: { 'lit>potager': 5, 'potager>table': 14, 'porte>potager': 9, 'lit>armoire': 5, 'potager>porte': 6 } }, { pas: 1.1, parcours: { 'lit>porte': 4, 'porte>table': 6, 'table>fauteuil': 4, 'fauteuil>table': 4 } },
      { pas: 2.2, parcours: { 'lit1>porte': 14, 'porte>table': 12, 'lit1>table': 8, 'fauteuil>porte': 12, 'lit1>potager': 6 } }],
    objets: { savate: 5, panier: 1, bassine: 1 } },
  jeune: { nom: 'Jeune', graine: 37, ans: 3, lat: -21, facade: 95, feu: .3, menage: .45, humide: .2, sel: 0,
    gens: [{ pas: 1.3, parcours: { 'lit>potager': 4, 'potager>fauteuil': 6, 'fauteuil>porte': 7, 'lit>fauteuil': 5, 'porte>potager': 4, 'potager>table': 3 } }], objets: { savate: 2, panier: 1 } },
};
const R = Math.PI / 180;
export function soleil(rec, jour, heure) { // direction vers le soleil dans le repère de la kaz (z = façade)
  const dec = 23.45 * R * Math.sin(2 * Math.PI * (284 + jour) / 365), h = (heure - 12) * 15 * R, la = rec.lat * R;
  const y = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h), est = -Math.cos(dec) * Math.sin(h), nord = Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(h);
  const az = Math.atan2(est, nord), c = Math.hypot(est, nord), A = rec.facade * R; return [c * Math.cos(az - A + Math.PI / 2), y, c * Math.cos(az - A)];
}
function alea(g) { let s = g * 7919 % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

export function maison(P, meubles, l = 0) { // l : l'étage
  const X = P.W / 2 - P.e, Z = P.D / 2 - P.e, y0 = P.fh + l * P.H + (l ? .092 : .024), y1 = P.fh + (l + 1) * P.H - (l === P.L - 1 ? .155 : .045), hp = y0 + 2.08, toitY = P.fh + (l + 1) * P.H + .05, toit = [-P.W / 2 - .5, P.W / 2 + .5, -P.D / 2 - .6, P.D / 2 + Math.max(P.vd, .35) + .25];
  const cl = P.cloisons.filter(c => c.l === l), ouv = P.ouvertures.filter(o => o.l === l), boites = meubles.filter(m => m.b[1] < y1 && m.b[1] > y0 - .2 && m.b[4] - m.b[1] > .15).map(m => m.b);
  const NUL = { t: 1e9, s: 'rien' };
  /* un rayon parti du dedans : ce qu'il touche en premier */
  function rayon(o, d, avecMeubles) {
    let t = 1e9, s = '', n = 0, tx = d[0] > 0 ? (X - o[0]) / d[0] : d[0] < 0 ? (-X - o[0]) / d[0] : 1e9, tz = d[2] > 0 ? (Z - o[2]) / d[2] : d[2] < 0 ? (-Z - o[2]) / d[2] : 1e9, ty = d[1] > 0 ? (y1 - o[1]) / d[1] : d[1] < 0 ? (y0 - o[1]) / d[1] : 1e9;
    if (ty < t) { t = ty; s = d[1] > 0 ? 'plafond' : 'sol'; } if (tx < t) { t = tx; s = d[0] > 0 ? 'd' : 'g'; } if (tz < t) { t = tz; s = d[2] > 0 ? 'av' : 'ar'; }
    for (const c of cl) { const i = c.axe === 'x' ? 0 : 2, j = 2 - i; if (!d[i]) continue; const k = (c.p - o[i]) / d[i]; if (k > 1e-3 && k < t) { const u = o[j] + d[j] * k, y = o[1] + d[1] * k; if (u > c.a && u < c.b && !(c.porte != null && Math.abs(u - c.porte) < .43 && y < hp)) { t = k; s = 'cloison'; } } }
    if (avecMeubles) for (const b of boites) { let a = 1e-3, z = t; for (let i = 0; i < 3 && a < z; i++) { const q = 1 / (d[i] || 1e-9); let u = (b[i] - o[i]) * q, v = (b[i + 3] - o[i]) * q; if (u > v) { const w = u; u = v; v = w; } if (u > a) a = u; if (v < z) z = v; } if (a < z && a > .02) { t = a; s = 'meuble'; } }
    if (s === 'd' || s === 'g' || s === 'av' || s === 'ar') { const h = (s === 'd' || s === 'g') ? o[2] + d[2] * t : o[0] + d[0] * t, y = o[1] + d[1] * t;
      for (const q of ouv) if (q.f === s && Math.abs(h - (s === 'd' || s === 'g' ? q.z : q.x)) < q.w / 2 - .03 && y > q.y + .03 && y < q.y + q.h - .03) {
        if (d[1] > 0) { const k = (toitY - o[1]) / d[1], x = o[0] + d[0] * k, z = o[2] + d[2] * k; if (x > toit[0] && x < toit[1] && z > toit[2] && z < toit[3]) return { t, s: 'auvent' }; return { t, s: 'ciel' }; } return { t, s: 'dehors' }; } }
    return { t, s };
  }
  const E = P.esc, arrivee = l && E ? (E.axe === 'x' ? [E.haut + .45, (E.a + E.b) / 2] : [(E.a + E.b) / 2, E.haut - .45]) : null;
  return { l, hy: P.L > 1 ? P.H : y1 - y0, /* même grille à chaque étage */ arrivee, trou: l && E ? E.tremie : null, toitY, toit, X, Z, y0, y1, hp, cl, ouv, boites, rayon };
}

const ALB = { sol: [.36, .19, .1], plafond: [.8, .76, .67], cloison: [.72, .62, .42], meuble: [.25, .14, .08], av: [.5, .66, .6], ar: [.5, .66, .6], g: [.5, .66, .6], d: [.5, .66, .6] };
/* la lumière du moment, en deux rebonds, dans une petite grille */
/* la nuit : lampes = [{ p, c, boite }], chacune éclaire sa pièce ; la lumière directe se dessine au pixel, ici on suit ce que les murs renvoient */
export function lumiere(M, rec, jour, heure, lampes = null, pas = .3, nr = 128) {
  const s = soleil(rec, jour, heure), S = Math.max(0, s[1]) > .02 ? [7 * 1, 6.1, 4.9] : [0, 0, 0], tiede = Math.min(1, s[1] * 2.2), SOL = [S[0], S[1] * (.62 + .38 * tiede), S[2] * (.35 + .65 * tiede)], NUIT = !!lampes, CIEL = NUIT ? [.012, .018, .034] : [.95, 1.12, 1.4], DEH = NUIT ? [.005, .008, .008] : [.34, .4, .24], AUV = NUIT ? [.02, .014, .007] : [.42, .4, .34];
  const lp = (p, n) => { const o = [0, 0, 0]; for (const q of lampes) { const b = q.boite; if (p[0] < b[0] || p[0] > b[1] || p[2] < b[2] || p[2] > b[3] || p[1] < b[4] || p[1] > b[5]) continue; const x = q.p[0] - p[0], y = q.p[1] - p[1], z = q.p[2] - p[2], d2 = x * x + y * y + z * z + .02, k = (x * n[0] + y * n[1] + z * n[2]) / Math.sqrt(d2); if (k > 0) for (let j = 0; j < 3; j++) o[j] += q.c[j] * k / d2 / Math.PI; } return o; };
  const nx = Math.ceil(2 * M.X / pas), ny = Math.ceil(M.hy / pas), nz = Math.ceil(2 * M.Z / pas), N = nx * ny * nz, L = [new Float32Array(N * 3), new Float32Array(N * 3)], D = new Float32Array(N * 3), dirs = [];
  for (let i = 0; i < nr; i++) { const y = 1 - 2 * (i + .5) / nr, r = Math.sqrt(1 - y * y), a = i * 2.39996323; dirs.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  const lu = (A, p, k) => { const x = Math.min(nx - 1, Math.max(0, (p[0] + M.X) / (2 * M.X) * nx | 0)), y = Math.min(ny - 1, Math.max(0, (p[1] - M.y0) / (M.y1 - M.y0) * ny | 0)), z = Math.min(nz - 1, Math.max(0, (p[2] + M.Z) / (2 * M.Z) * nz | 0)); return A[(x + nx * (y + ny * z)) * 3 + k]; };
  const NORM = { sol: [0, 1, 0], plafond: [0, -1, 0], av: [0, 0, -1], ar: [0, 0, 1], g: [1, 0, 0], d: [-1, 0, 0] };
  const PX = x => -M.X + (x + .5) / nx * 2 * M.X, PZ = z => -M.Z + (z + .5) / nz * 2 * M.Z, separe = (axe, a, b, u) => M.cl.some(c => c.axe === axe && (a - c.p) * (b - c.p) < 0 && u > c.a && u < c.b);
  const mx = new Uint8Array(nx * nz), mz = new Uint8Array(nx * nz); for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { mx[x + nx * z] = x < nx - 1 && !separe('x', PX(x), PX(x + 1), PZ(z)) ? 1 : 0; mz[x + nx * z] = z < nz - 1 && !separe('z', PZ(z), PZ(z + 1), PX(x)) ? 1 : 0; }
  function lisser(A) { for (let it = 0; it < 5; it++) { const C = A.slice(); let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const v = []; if (mx[x + nx * z]) v.push(i + 1); if (x && mx[x - 1 + nx * z]) v.push(i - 1); if (mz[x + nx * z]) v.push(i + nx * ny); if (z && mz[x + nx * (z - 1)]) v.push(i - nx * ny); if (y) v.push(i - nx); if (y < ny - 1) v.push(i + nx); for (let j = 0; j < 3; j++) { let t = C[i * 3 + j] * 2; for (const k of v) t += C[k * 3 + j]; A[i * 3 + j] = t / (2 + v.length); } } } }
  for (let b = 0; b < 3; b++) { const A = L[(b + 1) % 2], B = L[b % 2]; let i = 0;
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) {
      const o = [-M.X + (x + .5) / nx * 2 * M.X, M.y0 + (y + .5) / ny * (M.y1 - M.y0), -M.Z + (z + .5) / nz * 2 * M.Z], c = [0, 0, 0], m = [0, 0, 0];
      const ph = ((i * .61803 + b * .37) % 1) * 6.28318, cp = Math.cos(ph), sp = Math.sin(ph); for (const d0 of dirs) { const d = [d0[0] * cp - d0[2] * sp, d0[1], d0[0] * sp + d0[2] * cp], h = M.rayon(o, d, true); let r; if (h.s === 'ciel') r = CIEL; else if (h.s === 'dehors') r = DEH; else if (h.s === 'auvent') r = AUV; else {
          const e = Math.max(0, h.t - .04), p = [o[0] + d[0] * e, o[1] + d[1] * e, o[2] + d[2] * e], al = ALB[h.s], n = NORM[h.s] || [-d[0], -d[1], -d[2]], k = n[0] * s[0] + n[1] * s[1] + n[2] * s[2]; let so = 0; if (!NUIT && k > 0 && s[1] > .02 && M.rayon(p, s, true).s === 'ciel') so = k / Math.PI;
          const e2 = NUIT ? lp(p, n) : null; r = [0, 1, 2].map(j => al[j] * (NUIT ? e2[j] + (b ? lu(A, p, j) : 0) : SOL[j] * so + (b ? lu(A, p, j) : .02))); }
        const l = r[0] * .3 + r[1] * .6 + r[2] * .1; for (let j = 0; j < 3; j++) { c[j] += r[j]; m[j] += d[j] * l; } }
      for (let j = 0; j < 3; j++) { B[i * 3 + j] = c[j] / nr; D[i * 3 + j] = m[j] / nr * 3; } } lisser(B); if (b === 2) lisser(D); }
  return { lire: (p) => { let t = 0; for (let j = 0; j < 3; j++) t += lu(L[0], p, j) * [.3, .6, .1][j]; return t; }, nx, ny, nz, L: L[0], D, soleil: s, couleur: SOL, nuit: NUIT };
}

/* là-haut on dort, on range, on travaille : moins de pas, pas de feu */
export const HAUT = r => ({ ...r, graine: r.graine + 5, feu: 0, humide: r.humide * .3, gens: [{ pas: 1, parcours: { 'lit>porte': 5, 'lit>armoire': 2, 'lit1>porte': 5, 'console>porte': 3, 'fauteuil>porte': 4, 'bascule>porte': 3, 'chaise>porte': 2 } }] });
export function vivre(M, rec, meubles) { meubles = meubles.filter(m => m.b[1] > M.y0 - .2 && m.b[1] < M.y1);
  const t0 = performance.now(), al = alea(rec.graine), pas = .05, gx = Math.round(2 * M.X / pas), gz = Math.round(2 * M.Z / pas), G = gx * gz, plein = new Uint8Array(G), X = i => -M.X + (i % gx + .5) * pas, Z = i => -M.Z + ((i / gx | 0) + .5) * pas, id = (x, z) => Math.min(gx - 1, Math.max(0, (x + M.X) / pas | 0)) + gx * Math.min(gz - 1, Math.max(0, (z + M.Z) / pas | 0));
  for (let i = 0; i < G; i++) { const x = X(i), z = Z(i); if (Math.abs(x) > M.X - .2 || Math.abs(z) > M.Z - .2 || (M.trou && x > M.trou[0] - .1 && x < M.trou[1] + .1 && z > M.trou[2] - .1 && z < M.trou[3] + .1)) plein[i] = 1;
    for (const c of M.cl) { const a = c.axe === 'x' ? x : z, u = c.axe === 'x' ? z : x; if (Math.abs(a - c.p) < .2 && u > c.a - .1 && u < c.b + .1 && !(c.porte != null && Math.abs(u - c.porte) < .24)) plein[i] = 1; }
    for (const m of meubles) if (m.b[4] - m.b[1] > .15 && m.b[1] < M.y0 + .6 && x > m.b[0] - .16 && x < m.b[3] + .16 && z > m.b[2] - .16 && z < m.b[5] + .16) plein[i] = m.nom === 'chaise' ? 2 : 1; }
  /* les lieux de la journée, devant chaque meuble */
  const lieux = {}, porte = M.ouv.find(o => o.porte), libre = (x, z) => { let b = -1, bd = 1e9; for (let i = 0; i < G; i++) if (!plein[i]) { const d = (X(i) - x) ** 2 + (Z(i) - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  if (M.arrivee) lieux.porte = libre(...M.arrivee); else lieux.porte = libre(porte.x, M.Z - .22);
  for (const m of meubles) if (!lieux[m.nom]) { const cx = (m.b[0] + m.b[3]) / 2, cz = (m.b[2] + m.b[5]) / 2, w = Math.abs(Math.sin(m.ry)) > .7 ? m.b[3] - m.b[0] : m.b[5] - m.b[2]; lieux[m.nom] = libre(cx + Math.sin(m.ry) * (w / 2 + .3), cz + Math.cos(m.ry) * (w / 2 + .3)); }
  const trajets = {}; let parJour = 0; for (const g of rec.gens) for (const [k, n] of Object.entries(g.parcours)) { trajets[k] = (trajets[k] || 0) + n * g.pas; parJour += n; }
  const pass = new Float32Array(G), contacts = new Map(), manquants = [], V = 6, dep = {}; for (const k in trajets) { const [a, b] = k.split('>'); if (lieux[a] == null || lieux[b] == null || lieux[a] < 0) { manquants.push(k); continue; } (dep[a] = dep[a] || []).push([b, trajets[k]]); }
  for (const a in dep) for (let v = 0; v < V; v++) { // six humeurs de marche : personne ne passe deux fois au même endroit
    const f = [al() * 6, al() * 6, al() * 6, al() * 6], cout = i => (plein[i] === 2 ? 5 : 1) * (1 + .5 * Math.sin(X(i) * 2.1 + f[0]) * Math.sin(Z(i) * 1.7 + f[1]) + .3 * Math.sin(X(i) * 5 + f[2]) * Math.sin(Z(i) * 4 + f[3])), D = new Float32Array(G).fill(1e9), pr = new Int32Array(G).fill(-1), seaux = []; D[lieux[a]] = 0; seaux[0] = [lieux[a]];
    for (let s = 0; s < seaux.length; s++) for (let q = 0; seaux[s] && q < seaux[s].length; q++) { const i = seaux[s][q]; if ((D[i] * 4 | 0) < s) continue; const x = i % gx, z = i / gx | 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= gx || nz >= gz) continue; const j = nx + gx * nz; if (plein[j] === 1) continue; const d = D[i] + cout(j) * (dx && dz ? 1.414 : 1); if (d < D[j] - 1e-4) { D[j] = d; pr[j] = i; const k = Math.max(s, d * 4 | 0); (seaux[k] = seaux[k] || []).push(j); } } }
    for (const [b, n] of dep[a]) { if (D[lieux[b]] > 1e8) { if (!v) manquants.push(a + '>' + b + ' (bouché)'); continue; } for (let i = lieux[b]; i >= 0; i = pr[i]) pass[i] += n * 2 / V;
      for (const c of M.cl) if (c.porte != null) for (let i = lieux[b]; i >= 0 && pr[i] >= 0; i = pr[i]) { const u = c.axe === 'x' ? X : Z, w = c.axe === 'x' ? Z : X; if ((u(i) - c.p) * (u(pr[i]) - c.p) <= 0 && Math.abs(w(i) - c.porte) < .5) { contacts.set(c, (contacts.get(c) || 0) + n * 2 / V); break; } } } }
  const flou = (A, r) => { let a = A; for (let ax = 0; ax < 2; ax++) { const b = new Float32Array(G); for (let z = 0; z < gz; z++) for (let x = 0; x < gx; x++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const nx = ax ? x : x + k, nz = ax ? z + k : z; if (nx < 0 || nz < 0 || nx >= gx || nz >= gz) continue; const g = Math.exp(-2.2 * k * k / r / r); s += a[nx + gx * nz] * g; w += g; } b[x + gx * z] = s / w; } a = b; } return a; };
  const large = flou(pass, 5), occ = new Float32Array(G); for (let i = 0; i < G; i++) { const x = X(i), z = Z(i); for (const m of meubles) if (m.b[1] < M.y0 + .35 && m.b[4] - m.b[1] > .12 && x > m.b[0] && x < m.b[3] && z > m.b[2] && z < m.b[5]) occ[i] = /chaise|table|gueridon|bascule|console|fauteuil/.test(m.nom) ? .55 : 1; }
  const ombre = flou(occ, 5), bord = new Float32Array(G); for (let i = 0; i < G; i++) { const x = X(i), z = Z(i); let d = Math.min(M.X - Math.abs(x), M.Z - Math.abs(z)); for (const c of M.cl) { const a = c.axe === 'x' ? x : z, u = c.axe === 'x' ? z : x; if (u > c.a && u < c.b && Math.abs(u - (c.porte ?? 99)) > .45) d = Math.min(d, Math.abs(a - c.p)); } bord[i] = Math.exp(-d / .16); }
  /* le volume : soleil des années, fumée, mains, humidité */
  const p3 = .15, nx = Math.ceil(2 * M.X / p3), ny = Math.ceil(M.hy / p3), nz = Math.ceil(2 * M.Z / p3), N = nx * ny * nz, vol = new Uint8Array(N * 4), px = x => -M.X + (x + .5) / nx * 2 * M.X, py = y => M.y0 + (y + .5) / ny * (M.y1 - M.y0), pz = z => -M.Z + (z + .5) / nz * 2 * M.Z;
  const rais = []; for (const j of [355, 20, 80, 130, 172, 265]) for (let h = 6.5; h < 18; h += .75) { const s = soleil(rec, j, h); if (s[1] > .04) rais.push([s, Math.min(1, s[1] * 2.5)]); }
  const feu = meubles.find(m => m.nom === 'potager') || meubles.find(m => m.nom === 'cuisiniere') || meubles.find(m => m.nom === 'foyer'); let C = new Float32Array(N); const F = feu ? [Math.min(nx - 1, ((feu.b[0] + feu.b[3]) / 2 + M.X) / (2 * M.X) * nx | 0), Math.min(ny - 1, (feu.b[4] + .15 - M.y0) / (M.y1 - M.y0) * ny | 0), Math.min(nz - 1, ((feu.b[2] + feu.b[5]) / 2 + M.Z) / (2 * M.Z) * nz | 0)] : null;
  const passe = (axe, u, a, b, y) => { for (const c of M.cl) if (c.axe === axe && (a - c.p) * (b - c.p) < 0 && u > c.a && u < c.b) return (Math.abs(u - (c.porte ?? 99)) < .43 && y < M.hp) ? 1 : y > M.hp + .15 ? .12 : 0; return 1; };
  const Tx = new Float32Array(N).fill(1), Tz = new Float32Array(N).fill(1), fuite = new Float32Array(N); { let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { Tx[i] = x < nx - 1 ? passe('x', pz(z), px(x), px(x + 1), py(y)) : 0; Tz[i] = z < nz - 1 ? passe('z', px(x), pz(z), pz(z + 1), py(y)) : 0;
    for (const o of M.ouv) { const mur = o.f === 'g' ? x === 0 : o.f === 'd' ? x === nx - 1 : o.f === 'av' ? z === nz - 1 : z === 0, u = o.f === 'g' || o.f === 'd' ? pz(z) - o.z : px(x) - o.x; if (mur && Math.abs(u) < o.w / 2 && py(y) > o.y && py(y) < o.y + o.h) fuite[i] = .5; } } }
  if (F) for (let it = 0; it < 420; it++) { const B = new Float32Array(N); let i = 0; C[F[0] + nx * (F[1] + ny * F[2])] = 60;
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const c = C[i]; let f = 0; if (x < nx - 1) f += Tx[i] * (C[i + 1] - c); if (x) f += Tx[i - 1] * (C[i - 1] - c); if (z < nz - 1) f += Tz[i] * (C[i + nx * ny] - c); if (z) f += Tz[i - nx * ny] * (C[i - nx * ny] - c); f *= .15; if (y) f += .28 * C[i - nx]; if (y < ny - 1) f -= .28 * c; if (y < ny - 1) f += .06 * C[i + nx]; if (y) f -= .06 * c; B[i] = (c + f) * (1 - fuite[i]) * .998; } C = B; }
  const mains = []; for (const [c, n] of contacts) for (const s of [-1, 1]) mains.push([c.axe === 'x' ? c.p : c.porte + s * .47, M.y0 + 1.08, c.axe === 'x' ? c.porte + s * .47 : c.p, n]);
  for (const m of meubles) if (/chaise|fauteuil|bascule|table|armoire|coffre/.test(m.nom)) mains.push([(m.b[0] + m.b[3]) / 2, Math.min(m.b[4], M.y0 + 1.1), (m.b[2] + m.b[5]) / 2, parJour * (m.nom === 'table' ? .45 : .22)]);
  let i = 0; const K = rec.feu * rec.ans / 40 * Math.min(1, M.X * M.Z / 17) ** 2 /* une petite paillote laisse filer sa fumée par le chaume */;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const o = [px(x), py(y), pz(z)]; let s = 0; for (const [d, w] of rais) if (M.rayon(o, d, false).s === 'ciel') s += w;
    let h = 0; for (const m of mains) { const d2 = (o[0] - m[0]) ** 2 + ((o[1] - m[1]) / 1.5) ** 2 + (o[2] - m[2]) ** 2; if (d2 < .3) h += m[3] * Math.exp(-d2 / .035); }
    vol[i * 4] = 255 * (1 - Math.exp(-s * rec.ans / 90)); vol[i * 4 + 1] = 255 * (1 - Math.exp(-C[i] * K * .5)); vol[i * 4 + 2] = 255 * (1 - Math.exp(-h * rec.ans / 170)); vol[i * 4 + 3] = 255 * Math.min(1, rec.humide * Math.min(1.4, rec.ans / 30) * Math.exp(-(o[1] - M.y0) / .42)); }
  const sol = new Uint8Array(G * 4); for (let q = 0; q < G; q++) { const u = 1 - Math.exp(-large[q] * 365 * rec.ans / 21000); sol[q * 4] = 255 * u; sol[q * 4 + 1] = 255 * Math.min(1, ombre[q] * 1.25); sol[q * 4 + 2] = 255 * Math.min(1, (1 - u) * (1 - rec.menage) * Math.min(1, rec.ans / 15) * (bord[q] * .9 + ombre[q] * .6 + .12)); sol[q * 4 + 3] = 255 * bord[q]; }
  return { sol, gx, gz, vol, nx, ny, nz, lieux, X, Z, manquants, parJour, ms: performance.now() - t0, octets: sol.length + vol.length };
}
