// Coulée de lave de la Simulation de l'île : la lave descend le relief réel, plus vite sur forte pente, s'étale sur le plat,
// et s'arrête quand le volume émis est épuisé. Module pur (aucun accès à la page) : il se teste sous Node.
// Calculé : temps d'arrivée par cellule (plus court chemin, vitesse selon la pente), surface couverte par le volume
// (volume / épaisseur), bassins versants et rivières atteints (avec l'heure d'arrivée), arrivée à la mer.
// Pluie et rivières (opt.meteo) : la pluie refroidit la croûte et freine un peu le front ; dans un cours d'eau qui coule, la lave
// se fige plus vite (frein plus fort, selon le débit) et fait de la vapeur. vapeurs() donne les points de vapeur à dessiner.
// REPÈRES à valider (aucun calage sur une éruption réelle) : vitesses, épaisseur, débit d'émission, tolérance en montée,
// freins de la pluie et des rivières, durée de vie de la vapeur.

/** Paramètres (repères). Vitesses en km/h, épaisseur en m, débit en m³/s. */
export const P = { vref: 1.2, penteRef: 0.15, expo: 0.6, vmin: 0.12, vmax: 3, epais: 3, debit: 40, tolMont: 2, rivKm2: 3, larg: 250, largMax: 4, pluieRef: 40, frPluie: 0.25, frRiv: 0.55, facMin: 0.25, vieVap: 6, vieFront: 2 };
// larg : largeur du chenal (m) à la pente de référence ; elle se rétrécit sur forte pente et s'élargit sur le plat (jusqu'à largMax fois).
// pluieRef : pluie (mm/h) à partir de laquelle le frein de pluie est au maximum (frPluie) ; frRiv : frein maximal dans une rivière à plein débit ;
// facMin : la vitesse ne descend jamais sous ce facteur ; vieVap, vieFront : durée de vie (h) de la vapeur de contact et de la vapeur du front.

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];

function tas(cap) {
  const K = new Float64Array(cap + 1), I = new Int32Array(cap + 1); let n = 0;
  return {
    get n() { return n; },
    push(k, i) { let c = ++n; while (c > 1) { const p = c >> 1; if (K[p] <= k) break; K[c] = K[p]; I[c] = I[p]; c = p; } K[c] = k; I[c] = i; },
    pop() {
      const ri = I[1], rk = K[1], k = K[n], i = I[n]; n--; let c = 1;
      for (;;) { let l = c << 1; if (l > n) break; if (l < n && K[l + 1] < K[l]) l++; if (K[l] >= k) break; K[c] = K[l]; I[c] = I[l]; c = l; }
      K[c] = k; I[c] = i; return [rk, ri];
    }
  };
}

const val = (a, b) => (typeof a === 'number' ? a : (a && a[b]) || 0);

/** Facteur de vitesse (1 = lave sèche) pour une pluie (mm/h) et, si la cellule est un cours d'eau, un débit relatif q (0..1). */
export function facteur(mmh, q, enRiviere) {
  const fp = 1 - P.frPluie * Math.min(1, Math.max(0, mmh) / P.pluieRef), fr = enRiviere ? 1 - P.frRiv * Math.min(1, Math.max(0, q)) : 1;
  return Math.max(P.facMin, fp * fr);
}

/** Vitesse de la lave (km/h) pour une pente (m/m). */
export function vitesse(pente) {
  const s = Math.max(0, pente);
  return Math.min(P.vmax, Math.max(P.vmin, P.vref * Math.pow(s / P.penteRef, P.expo)));
}

/**
 * Simule une coulée depuis la cellule (ix,iz) de la grille d'analyse H (voir hydro.js : z, w, h, cellM, terre, lab, acc).
 * volMm3 : volume émis en millions de m³ ; debit : m³/s.
 * Retourne l'ordre d'arrivée des cellules couvertes et les bassins, rivières et mer atteints.
 */
export function simuler(H, ix, iz, opt = {}) {
  const { w, h, z, terre, lab, acc, cellM } = H, N = w * h;
  const vol = (opt.volMm3 ?? 6) * 1e6, Q = opt.debit ?? P.debit, ep = opt.epais ?? P.epais;
  const cellA = cellM * cellM, nTot = Math.max(1, Math.min(opt.maxCells ?? 1e9, Math.round(vol / ep / cellA))), tFin = vol / Q / 3600;
  const src = iz * w + ix, M = opt.meteo || null;
  const fac = new Float32Array(N).fill(1), enRiv = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (terre[c]) { const r = acc[c] * H.cellKm2 >= P.rivKm2; enRiv[c] = r ? 1 : 0; if (M) fac[c] = facteur(val(M.pluie, lab[c]), val(M.riv, lab[c]), r); }
  // 1. Chenal : plus forte pente depuis la source (D8 sur le relief rempli de hydro.js), largeur selon la pente locale
  const permis = new Uint8Array(N), chemin = [];
  for (let c = src, k = 0; c >= 0 && k < N; c = H.rec[c], k++) { chemin.push(c); if (!terre[c]) break; }
  for (let i = 0; i < chemin.length; i++) {
    const c = chemin[i], r = H.rec[c], L = r >= 0 ? Math.hypot(((c % w) - (r % w)), (((c / w) | 0) - ((r / w) | 0))) * cellM : cellM;
    const s = r >= 0 ? Math.max(0.005, (z[c] - z[r]) / L) : P.penteRef;
    const W = P.larg * Math.min(P.largMax, Math.max(0.6, Math.sqrt(P.penteRef / s))), rc = Math.max(0.5, W / 2 / cellM), cx = c % w, cy = (c / w) | 0, R = Math.ceil(rc);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= w || y >= h || Math.hypot(dx, dy) > rc) continue;
      if (terre[y * w + x]) permis[y * w + x] = 1;
    }
  }
  permis[src] = 1;
  // 2. Arrivée : plus court chemin (vitesse selon la pente) dans le chenal, sans remonter de plus que la tolérance
  const t = new Float32Array(N).fill(Infinity), fait = new Uint8Array(N), ordre = [];
  const T = tas(N * 4); t[src] = 0; T.push(0, src);
  let mer = null, merCell = -1;
  while (T.n && ordre.length < nTot) {
    const [tc, c] = T.pop(); if (fait[c]) continue; fait[c] = 1; ordre.push(c);
    const x = c % w, y = (c / w) | 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const m = ny * w + nx;
      if (!terre[m]) { if (mer === null || tc < mer) { mer = tc; merCell = c; } continue; }
      if (fait[m] || !permis[m] || z[m] > z[c] + P.tolMont) continue;
      const L = ((d & 1) ? cellM * Math.SQRT2 : cellM), s = (z[c] - z[m]) / L;
      const tm = tc + (L / 1000) / (vitesse(s) * fac[m]);
      if (tm < t[m]) { t[m] = tm; T.push(tm, m); }
    }
  }
  const n = ordre.length, idx = Int32Array.from(ordre), ta = Float32Array.from(ordre, c => t[c]);
  // Bassins et rivières atteints
  const parB = new Map(), riv = [];
  for (let k = 0; k < n; k++) {
    const c = idx[k], b = lab[c], tk = ta[k];
    let e = parB.get(b); if (!e) { e = { b, t: tk, cellules: 0 }; parB.set(b, e); } e.cellules++;
    if (acc[c] * H.cellKm2 >= P.rivKm2) riv.push({ cell: c, t: tk, b });
  }
  const bassins = [...parB.values()].sort((a, b) => a.t - b.t);
  const f = Float32Array.from(ordre, c => fac[c]), riviere = Uint8Array.from(ordre, c => enRiv[c]);
  let somF = 0; for (let k = 0; k < n; k++) somF += f[k];
  // Longueur : distance de la source à la cellule la plus lointaine (km), et chemin le plus long suivi par les parents
  let longueur = 0; { const sx = src % w, sy = (src / w) | 0; for (let k = 0; k < n; k++) { const c = idx[k]; longueur = Math.max(longueur, Math.hypot((c % w) - sx, ((c / w) | 0) - sy) * cellM / 1000); } }
  const surfaceKm2 = n * cellA / 1e6;
  return { f, riviere, frein: n ? 1 - somF / n : 0, meteo: M, n, nTot, cellA, idx, t: ta, tFin, mer, merCell, bassins, rivieres: riv, longueurKm: longueur, surfaceKm2, volMm3: vol / 1e6, debit: Q, epais: ep, src, w, h };
}

/** Nombre de cellules couvertes à l'heure T (heures depuis le début de l'éruption) : préfixe de l'ordre d'arrivée. */
export function actives(R, T) {
  if (T <= 0) return 0;
  const emis = Math.min(R.nTot, Math.floor(Math.min(T, R.tFin) * 3600 * R.debit / R.epais / R.cellA));
  let k = 0; while (k < R.n && R.t[k] <= T) k++;
  return Math.min(k, emis);
}

/** Heure (h) où la cellule i de l'ordre d'arrivée est couverte : son arrivée, ou son tour d'émission si le débit est le facteur limitant. */
export function instant(R, i) { return Math.max(R.t[i], (i + 1) * R.cellA * R.epais / R.debit / 3600); }

/**
 * Points de vapeur à l'heure T (cellules 0..k déjà couvertes), avec la météo du moment (M.pluie en mm/h, M.riv en débit relatif 0..1, nombre ou tableau par bassin).
 * Contact : lave récente dans un cours d'eau qui coule. Front : lave toute fraîche sous la pluie. Retourne au plus opt.max points {cell, force 0..1, type}.
 */
export function vapeurs(R, T, k, M, opt = {}) {
  const max = opt.max ?? 48, out = [], lab = opt.lab;
  if (!M || !lab) return out;
  const lim = Math.min(k, R.n);
  for (let i = 0; i < lim; i++) {
    const c = R.idx[i], b = lab[c], age = T - instant(R, i), q = Math.min(1, val(M.riv, b)), mm = Math.min(1, val(M.pluie, b) / P.pluieRef);
    if (age < 0) continue;
    if (R.riviere[i] && q > 0.03 && age < P.vieVap) out.push({ cell: c, force: Math.min(1, q * 1.2) * (1 - age / P.vieVap), type: 'contact' });
    else if (mm > 0.05 && age < P.vieFront) out.push({ cell: c, force: 0.6 * mm * (1 - age / P.vieFront), type: 'front' });
  }
  out.sort((a, b) => b.force - a.force);
  return out.slice(0, max);
}

/** Bassins touchés à l'heure T (avec leur heure de première arrivée) et rivières coupées. */
export function atteints(R, T, k) {
  const lim = k === undefined ? actives(R, T) : k, vu = new Set(R.idx.subarray(0, lim));
  return { bassins: R.bassins.filter(b => b.t <= T), rivieres: R.rivieres.filter(r => r.t <= T && vu.has(r.cell)) };
}
