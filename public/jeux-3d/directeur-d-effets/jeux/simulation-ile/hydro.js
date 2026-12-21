// Hydrologie de la Simulation de l'île : bassins versants calculés sur le relief réel, pluie selon le versant et l'altitude,
// débit de chaque bassin avec retard. Module pur (aucun accès à la page) : il se teste sous Node.
// Ce qui est calculé : écoulement D8 après remplissage des cuvettes (Priority-Flood, Barnes 2014), surfaces drainées, bassins,
// plus long chemin, temps de concentration (formule de Kirpich). Ce qui est un REPÈRE à valider : le champ de pluie (versant, altitude),
// le seuil de crue, les réservoirs. Aucun chiffre ici n'est une mesure de station.

/** Moyenne par blocs f×f d'un relief (mètres) : w,h → w2,h2. */
export function reduire(z, w, h, f) {
  const w2 = Math.floor(w / f), h2 = Math.floor(h / f), o = new Float32Array(w2 * h2), n = f * f;
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
    let s = 0;
    for (let j = 0; j < f; j++) { const r = (y * f + j) * w + x * f; for (let i = 0; i < f; i++) s += z[r + i]; }
    o[y * w2 + x] = s / n;
  }
  return { z: o, w: w2, h: h2 };
}

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];

// Tas binaire de (clé, indice) sur tableaux typés.
function tas(cap) {
  const K = new Float64Array(cap + 1), I = new Int32Array(cap + 1); let n = 0;
  return {
    get n() { return n; },
    push(k, i) { let c = ++n; while (c > 1) { const p = c >> 1; if (K[p] <= k) break; K[c] = K[p]; I[c] = I[p]; c = p; } K[c] = k; I[c] = i; },
    pop() {
      const ri = I[1], k = K[n], i = I[n]; n--; let c = 1;
      for (;;) { let l = c << 1; if (l > n) break; if (l < n && K[l + 1] < K[l]) l++; if (K[l] >= k) break; K[c] = K[l]; I[c] = I[l]; c = l; }
      K[c] = k; I[c] = i; return ri;
    }
  };
}

/**
 * Analyse un relief.
 * @param {{z:Float32Array,w:number,h:number,cellM:number,seuilKm2?:number,vent?:number[],lieux?:Array}} o
 *  z : altitudes en mètres, ligne par ligne, nord en haut ; cellM : côté d'une cellule en mètres ;
 *  seuilKm2 : surface minimale d'un bassin nommé (les autres forment les « petits bassins côtiers ») ;
 *  vent : direction vers laquelle souffle l'alizé, en (est, sud), par défaut vers l'ouest-nord-ouest ;
 *  lieux : [nom, type, u, v] pour nommer chaque bassin d'après l'embouchure la plus proche.
 */
export function analyser(o) {
  const { z, w, h, cellM } = o, N = w * h, seuil = o.seuilKm2 ?? 6, mer = o.mer ?? 1;
  const cellKm2 = cellM * cellM / 1e6;
  const terre = new Uint8Array(N); for (let i = 0; i < N; i++) terre[i] = z[i] > mer ? 1 : 0;
  // 1. Priority-Flood : altitude remplie, ordre de dépilement (amont après aval), receveur de découverte
  const fill = new Float64Array(N), vu = new Uint8Array(N), ordre = new Int32Array(N), par = new Int32Array(N).fill(-1);
  const T = tas(N); const eps = 1e-3; let nOrd = 0;
  const cote = i => { const x = i % w, y = (i / w) | 0; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return true; for (let d = 0; d < 8; d++) { if (!terre[(y + DY[d]) * w + x + DX[d]]) return true; } return false; };
  for (let i = 0; i < N; i++) if (terre[i] && cote(i)) { vu[i] = 1; fill[i] = z[i]; T.push(z[i], i); }
  while (T.n) {
    const c = T.pop(); ordre[nOrd++] = c; const x = c % w, y = (c / w) | 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx; if (!terre[n] || vu[n]) continue; vu[n] = 1;
      fill[n] = Math.max(z[n], fill[c] + eps); par[n] = c; T.push(fill[n], n);
    }
  }
  // 2. Receveur D8 : plus forte pente vers une cellule remplie plus basse ; repli sur le parent
  const rec = new Int32Array(N).fill(-1), dist = new Float32Array(N);
  for (let k = 0; k < nOrd; k++) {
    const c = ordre[k]; if (par[c] < 0) continue; const x = c % w, y = (c / w) | 0; let best = par[c], bs = -1;
    for (let d = 0; d < 8; d++) {
      const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx; if (!terre[n] || fill[n] >= fill[c]) continue;
      const L = (d & 1) ? cellM * Math.SQRT2 : cellM, s = (fill[c] - fill[n]) / L; if (s > bs) { bs = s; best = n; }
    }
    rec[c] = best;
  }
  // 3. Surfaces drainées (cellules) : de l'amont vers l'aval = ordre inverse
  const acc = new Float32Array(N); for (let i = 0; i < N; i++) if (terre[i]) acc[i] = 1;
  for (let k = nOrd - 1; k >= 0; k--) { const c = ordre[k], r = rec[c]; if (r >= 0) acc[r] += acc[c]; }
  // 4. Bassins : les exutoires (rec<0) d'au moins `seuil` km² ; les autres → 0 (petits bassins côtiers)
  const idEx = new Int32Array(N).fill(-1), cand = [];
  for (let k = 0; k < nOrd; k++) { const c = ordre[k]; if (rec[c] < 0 && acc[c] * cellKm2 >= seuil) { cand.push(c); } }
  cand.sort((a, b) => acc[b] - acc[a]); cand.forEach((c, i) => { idEx[c] = i + 1; });
  const lab = new Uint16Array(N), long = new Float32Array(N);
  for (let k = 0; k < nOrd; k++) {
    const c = ordre[k], r = rec[c];
    if (r < 0) { lab[c] = idEx[c] > 0 ? idEx[c] : 0; long[c] = 0; }
    else { lab[c] = lab[r]; const d = Math.abs(((c % w) - (r % w))) + Math.abs((((c / w) | 0) - ((r / w) | 0))); long[c] = long[r] + (d === 2 ? cellM * Math.SQRT2 : cellM); }
  }
  // 5. Statistiques par bassin
  const nb = cand.length + 1, B = []; for (let i = 0; i < nb; i++) B.push({ id: i, cells: 0, zmax: -1e9, zsum: 0, Lmax: 0, zFar: 0, fsum: 0 });
  // 6. Pluie relative : altitude, versant au vent / abrité (repères)
  const vent = o.vent || [-0.93, -0.37]; const F = champPluie(z, terre, w, h, cellM, vent);
  for (let i = 0; i < N; i++) {
    if (!terre[i]) continue; const b = B[lab[i]]; b.cells++; b.zsum += z[i]; b.fsum += F[i]; if (z[i] > b.zmax) b.zmax = z[i];
    if (long[i] > b.Lmax) { b.Lmax = long[i]; b.zFar = z[i]; }
  }
  const lieux = o.lieux || [];
  for (let i = 1; i < nb; i++) {
    const b = B[i], ex = cand[i - 1], eu = (ex % w + .5) / w, ev = ((ex / w) | 0) + .5; b.ex = ex; b.u = eu; b.v = ev / h;
    b.aKm2 = b.cells * cellKm2; b.zOut = z[ex]; b.zmean = b.zsum / b.cells; b.F = b.fsum / b.cells;
    b.Lkm = b.Lmax / 1000; const dz = Math.max(5, b.zFar - Math.max(0, b.zOut)), S = Math.max(0.005, dz / Math.max(500, b.Lmax));
    b.pente = S; b.tcH = 0.0195 * Math.pow(Math.max(500, b.Lmax), 0.77) * Math.pow(S, -0.385) / 60; // Kirpich, minutes → heures
    b.K = Math.max(0.25, 0.3 * b.tcH); // deux réservoirs en cascade : décalage ≈ 0,6 tc
    let nom = '', dm = 1e9; for (const p of lieux) { const d = (p[2] - b.u) ** 2 + (p[3] - b.v) ** 2; if (d < dm) { dm = d; nom = p[0]; } }
    b.nom = nom ? 'Bassin de ' + nom : 'Bassin ' + i;
  }
  B[0].nom = 'Petits bassins côtiers'; B[0].aKm2 = B[0].cells * cellKm2; B[0].F = B[0].cells ? B[0].fsum / B[0].cells : 1; B[0].K = 0.5; B[0].tcH = 1.5; B[0].Lkm = 0; B[0].zmean = B[0].cells ? B[0].zsum / B[0].cells : 0; B[0].zmax = Math.max(0, B[0].zmax);
  return {
    w, h, cellM, cellKm2, z, terre, lab, acc, rec, F, basins: B, nb,
    /** Bassin au point (u,v) ∈ [0,1]² de la carte, 0 en mer ou petits bassins. */
    idAt(u, v) { const x = Math.min(w - 1, Math.max(0, (u * w) | 0)), y = Math.min(h - 1, Math.max(0, (v * h) | 0)); return terre[y * w + x] ? lab[y * w + x] : 0; },
    pluieAt(u, v) { const x = Math.min(w - 1, Math.max(0, (u * w) | 0)), y = Math.min(h - 1, Math.max(0, (v * h) | 0)); return F[y * w + x]; }
  };
}

/** Pluie relative (1 = moyenne de l'île) : courbe d'altitude × abri derrière un relief × montée sur le versant au vent. REPÈRE. */
export function champPluie(z, terre, w, h, cellM, vent) {
  const N = w * h, F = new Float32Array(N), nrm = Math.hypot(vent[0], vent[1]) || 1, vx = vent[0] / nrm, vy = vent[1] / nrm;
  const pas = Math.max(1, Math.round(1500 / cellM)), nPas = 10; // on regarde jusqu'à ~15 km au vent
  let somme = 0, nT = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!terre[i]) continue; const zi = z[i];
    let mx = zi, haut = 0;
    for (let k = 1; k <= nPas; k++) {
      const ux = Math.round(x - vx * pas * k), uy = Math.round(y - vy * pas * k); if (ux < 0 || uy < 0 || ux >= w || uy >= h) break; // « au vent » = d'où vient l'alizé
      const zz = z[uy * w + ux]; if (zz > mx) mx = zz; if (k === 2) haut = zz;
    }
    const abri = Math.min(1, Math.max(0, (mx - zi - 300) / 1200));            // un relief bien plus haut au vent → abri
    const mont = Math.max(-1, Math.min(1, (zi - haut) / 600));                 // on monte vers l'intérieur par le vent → pluie en plus
    const g = 0.35 + 0.9 * Math.exp(-(((zi - 900) / 1000) ** 2));              // courbe d'altitude : maximum vers 900 m, sec au-dessus de l'inversion
    const f = g * (1 - 0.8 * abri) * (1 + 0.5 * mont);
    F[i] = f; somme += f; nT++;
  }
  const moy = somme / Math.max(1, nT) || 1; for (let i = 0; i < N; i++) F[i] = terre[i] ? F[i] / moy : 0;
  return F;
}

/** État dynamique : réservoir de sol, deux réservoirs en cascade (retard), réservoir lent (débit de base). */
export function creerEtat(H) {
  const n = H.nb, e = {
    H, Sw: new Float64Array(n), Si: new Float64Array(n), S1: new Float64Array(n), S2: new Float64Array(n), Sb: new Float64Array(n),
    Q: new Float32Array(n), q: new Float32Array(n), c: new Float32Array(n), Qref: new Float64Array(n), t: 0
  };
  for (let i = 0; i < n; i++) { const b = H.basins[i]; e.Qref[i] = Math.max(0.01, (b.aKm2 || 0) * E.crueMmH / 3.6); }
  return e;
}
export const E = { imax: 40, crueMmH: 30, capSol: 60, tSol: 36, tBase: 60, partBase: 0.2, partLent: 0.25, tLent: 10 }; // paramètres (repères)

/** Fait avancer de dtH heures simulées avec une intensité de pluie 0..1 (1 ≈ E.imax mm/h au point moyen). */
export function pas(e, dtH, pluie) {
  const H = e.H;
  if (!(dtH > 0)) { for (let i = 0; i < e.Q.length; i++) { const b = H.basins[i]; if (!b.aKm2) continue; e.Q[i] = e.S2[i] / b.K + e.Si[i] / E.tLent + e.Sb[i] / E.tBase; e.q[i] = Math.min(1, e.Q[i] / e.Qref[i]); } return e; }
  const sub = Math.max(1, Math.ceil(dtH / 0.25)), d = dtH / sub;
  for (let s = 0; s < sub; s++) for (let i = 0; i < e.Q.length; i++) {
    const b = H.basins[i]; if (!b.aKm2) continue;
    const im = typeof pluie === 'number' ? pluie * E.imax * (b.F || 1) : (pluie[i] || 0); // mm/h sur ce bassin (un nombre = pluie relative de l'île ; un tableau = mm/h par bassin)
    const w = Math.min(1, e.Sw[i] / E.capSol), c = 0.1 + 0.8 * w * w;            // part qui ruisselle (sol de plus en plus mouillé)
    const inf = im * (1 - c);
    e.Sw[i] = Math.max(0, e.Sw[i] + (inf * (1 - E.partBase) - e.Sw[i] / E.tSol) * d); e.c[i] = c;
    const Qtot = im * c * b.aKm2 / 3.6, Qin = Qtot * (1 - E.partLent), K = b.K;  // m³/s : une partie du ruissellement passe par l'écoulement lent des versants
    const a = Math.exp(-d / K), S1 = e.S1[i], S2 = e.S2[i];
    const S1n = Qin * K + (S1 - Qin * K) * a;                                   // premier réservoir (solution exacte du pas)
    const Q1m = Qin + (S1 / K - Qin) * (K / d) * (1 - a);                        // son débit moyen sur le pas alimente le second
    e.S1[i] = S1n; e.S2[i] = Q1m * K + (S2 - Q1m * K) * a;
    const Ql = Qtot * E.partLent; e.Si[i] = Ql * E.tLent + (e.Si[i] - Ql * E.tLent) * Math.exp(-d / E.tLent);
    const Qb = inf * E.partBase * b.aKm2 / 3.6; e.Sb[i] = Qb * E.tBase + (e.Sb[i] - Qb * E.tBase) * Math.exp(-d / E.tBase);
    e.Q[i] = e.S2[i] / K + e.Si[i] / E.tLent + e.Sb[i] / E.tBase;
    e.q[i] = Math.min(1, e.Q[i] / e.Qref[i]);
  }
  e.t += dtH; return e;
}

/** Débit relatif moyen de l'île (pondéré par la surface), pour les éléments qui lisent un seul niveau. */
export function niveauIle(e) { let s = 0, a = 0; for (let i = 1; i < e.q.length; i++) { const A = e.H.basins[i].aKm2; s += e.q[i] * A; a += A; } return a ? s / a : 0; }
