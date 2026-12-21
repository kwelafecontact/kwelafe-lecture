// Crues, routes coupées, glissements de terrain et isolement dans la Simulation de l'île.
// Module pur (aucun accès à la page) : il se teste sous Node. Il s'appuie sur hydro.js (débit relatif q de chaque bassin) et sur le
// réseau routier de la carte (classes 1 à 5), transformé en graphe.
// Ce qui est calculé : le graphe des routes, ses composantes connexes avec et sans coupures, le plus court chemin (Dijkstra) qui évite les
// coupures, la saturation des sols de chaque bassin (réservoir qui se vide), le déclenchement et le déblaiement des glissements.
// Ce qui est un REPÈRE à valider : les vitesses par classe de route, les seuils de saturation des glissements (150 à 350 mm cumulés),
// la part de pentes instables, le délai de déblaiement, les deux pôles de secours (Saint-Denis, Saint-Pierre). Aucun chiffre ici
// n'est une mesure : rien n'est calé sur un événement réel.

export const P = {
  snap: 0.0003,        // fusion des sommets de routes voisins (unités de carte, ≈ 25 m)
  jointure: 0.0009,    // un bout de route isolé se raccorde au sommet le plus proche dans ce rayon (≈ 70 m)
  raccord: 0.0045,     // deux tronçons séparés par moins de cette distance (≈ 350 m) sont reliés : jonctions perdues par la simplification de la carte
  vkmh: [0, 90, 80, 60, 45, 35], // vitesse des secours par classe de route (repères)
  pasPente: 0.0015,    // distance pour mesurer la pente (≈ 110 m)
  penteMin: 0.47,      // pente (tan) à partir de laquelle un talus peut glisser (≈ 25°)
  penteMax: 1.0,       // ≈ 45° : seuil le plus bas
  crit0: 350,          // saturation (mm) qui déclenche un glissement sur pente modérée (repère)
  critMin: 150,        // … sur pente très forte
  tauSat: 60,          // heures : vidange du réservoir de saturation
  deblaiH: 24,         // heures minimum avant déblaiement (si la saturation est retombée)
  rearme: 0.5,         // le site se réarme quand la saturation repasse sous cette part du seuil
  caseSite: 0.003,     // au plus un site par case de cette taille (≈ 230 m)
  partInstable: 0.35   // part des pentes raides qui sont des talus instables (repère)
};

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const hash = (n, a, b) => { let h = Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(a | 0, 0x85ebca6b) ^ Math.imul(b | 0, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

// ---------- graphe routier ----------
/** roads[classe] = liste de polylignes [u0,v0,u1,v1,...] en coordonnées de carte (0..1). wk et hk : largeur et hauteur de la carte en km. */
export function construire(roads, o = {}) {
  const classes = o.classes || [1, 2, 3, 4, 5], wk = o.wk || 1, hk = o.hk || 1, snap = o.snap || P.snap, jointure = o.jointure == null ? P.jointure : o.jointure;
  const idx = new Map(), U = [], V = [];
  const noeud = (u, v) => { const k = Math.round(u / snap) * 100003 + Math.round(v / snap); let n = idx.get(k); if (n === undefined) { n = U.length; idx.set(k, n); U.push(u); V.push(v) } return n };
  const ar = new Map(); // arête dédoublonnée : clé -> [a, b, classe]
  const addE = (a, b, c) => { if (a === b) return; const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * 4194304 + hi, e = ar.get(k); if (!e) ar.set(k, [lo, hi, c]); else if (c < e[2]) e[2] = c };
  const bouts = [];
  for (const ci of classes) for (const q of roads[ci] || []) {
    let p = -1, f = -1;
    for (let i = 0; i + 1 < q.length; i += 2) { const n = noeud(q[i], q[i + 1]); if (p >= 0) addE(p, n, ci); else f = n; p = n }
    if (f >= 0) { bouts.push([f, ci]); if (p !== f) bouts.push([p, ci]) }
  }
  const n = U.length, Uf = Float32Array.from(U), Vf = Float32Array.from(V);
  const gs = 0.004, grille = new Map(), gk = (i, j) => i * 4099 + j;
  for (let i = 0; i < n; i++) { const k = gk(Math.floor(Uf[i] / gs), Math.floor(Vf[i] / gs)); (grille.get(k) || grille.set(k, []).get(k)).push(i) }
  // bouts de route libres : raccord au sommet le plus proche (les jonctions simplifiées par la carte ne partagent plus de sommet)
  if (jointure > 0) {
    const deg = new Int32Array(n); for (const e of ar.values()) { deg[e[0]]++; deg[e[1]]++ }
    const ex = new Set(); for (const [k] of ar) ex.add(k);
    const rr = Math.ceil(jointure / gs);
    for (const [b, ci] of bouts) {
      if (deg[b] !== 1) continue;
      const ci0 = Math.floor(Uf[b] / gs), cj0 = Math.floor(Vf[b] / gs); let best = -1, bd = jointure * jointure;
      for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { const L = grille.get(gk(ci0 + i, cj0 + j)); if (!L) continue; for (const m of L) { if (m === b) continue; const lo = Math.min(m, b), hi = Math.max(m, b); if (ex.has(lo * 4194304 + hi)) continue; const d = (Uf[m] - Uf[b]) ** 2 + (Vf[m] - Vf[b]) ** 2; if (d < bd) { bd = d; best = m } } }
      if (best >= 0) addE(b, best, ci);
    }
  }
  // composantes séparées par un petit trou (jonction perdue dans les données) : on les relie par leur paire de sommets la plus proche
  let raccords = 0;
  const raccord = o.raccord == null ? P.raccord : o.raccord;
  if (raccord > 0) {
    const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
    const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x] } return x };
    for (const e of ar.values()) { const a = find(e[0]), b = find(e[1]); if (a !== b) par[a] = b }
    const rr = Math.ceil(raccord / gs), cand = [];
    for (let a = 0; a < n; a++) {
      const ra = find(a), i0 = Math.floor(Uf[a] / gs), j0 = Math.floor(Vf[a] / gs); let best = -1, bd = raccord * raccord;
      for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { const L = grille.get(gk(i0 + i, j0 + j)); if (!L) continue; for (const b of L) { if (find(b) === ra) continue; const d = (Uf[a] - Uf[b]) ** 2 + (Vf[a] - Vf[b]) ** 2; if (d < bd) { bd = d; best = b } } }
      if (best >= 0) cand.push([bd, a, best]);
    }
    cand.sort((x, y) => x[0] - y[0]);
    for (const [, a, b] of cand) { const ra = find(a), rb = find(b); if (ra === rb) continue; par[ra] = rb; addE(a, b, 4); raccords++ }
  }
  const E = [...ar.values()], m = E.length, A = new Int32Array(m), B = new Int32Array(m), C = new Uint8Array(m), Ls = new Float32Array(m);
  for (let e = 0; e < m; e++) { A[e] = E[e][0]; B[e] = E[e][1]; C[e] = E[e][2]; Ls[e] = Math.hypot((Uf[B[e]] - Uf[A[e]]) * wk, (Vf[B[e]] - Vf[A[e]]) * hk) }
  const off = new Int32Array(n + 1); for (let e = 0; e < m; e++) { off[A[e] + 1]++; off[B[e] + 1]++ }
  for (let i = 0; i < n; i++) off[i + 1] += off[i];
  const fill = off.slice(0, n), adj = new Int32Array(2 * m); for (let e = 0; e < m; e++) { adj[fill[A[e]]++] = e; adj[fill[B[e]]++] = e }
  return { n, m, U: Uf, V: Vf, A, B, C, L: Ls, off, adj, wk, hk, grille, gs, raccords };
}

/** Sommet de route le plus proche de (u,v) dans un rayon (unités de carte), ou -1. */
export function noeudProche(G, u, v, rayon = 0.01, filtre) {
  const rr = Math.max(1, Math.ceil(rayon / G.gs)), i0 = Math.floor(u / G.gs), j0 = Math.floor(v / G.gs); let best = -1, bd = rayon * rayon;
  for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { const L = G.grille.get((i0 + i) * 4099 + (j0 + j)); if (!L) continue; for (const m of L) { if (filtre && !filtre(m)) continue; const d = (G.U[m] - u) ** 2 + (G.V[m] - v) ** 2; if (d < bd) { bd = d; best = m } } }
  return best;
}
/** Arête de route la plus proche de (u,v) dans un rayon, ou -1 (distance au segment, en carte). */
export function areteProche(G, u, v, rayon = 0.0015) {
  const rr = Math.max(1, Math.ceil(rayon / G.gs)), i0 = Math.floor(u / G.gs), j0 = Math.floor(v / G.gs); let best = -1, bd = rayon * rayon; const vu = new Set();
  for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { const L = G.grille.get((i0 + i) * 4099 + (j0 + j)); if (!L) continue;
    for (const m of L) for (let k = G.off[m]; k < G.off[m + 1]; k++) { const e = G.adj[k]; if (vu.has(e)) continue; vu.add(e);
      const ax = G.U[G.A[e]], ay = G.V[G.A[e]], bx = G.U[G.B[e]], by = G.V[G.B[e]], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? clamp(((u - ax) * dx + (v - ay) * dy) / l2, 0, 1) : 0, d = (ax + t * dx - u) ** 2 + (ay + t * dy - v) ** 2; if (d < bd) { bd = d; best = e } } }
  return best;
}

// ---------- connexité ----------
/** Composantes connexes en ignorant les arêtes coupées (coupe[e] ≠ 0). Renvoie un Int32Array : numéro de composante de chaque sommet. */
export function composantes(G, coupe) {
  const par = new Int32Array(G.n); for (let i = 0; i < G.n; i++) par[i] = i;
  const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x] } return x };
  for (let e = 0; e < G.m; e++) { if (coupe && coupe[e]) continue; const a = find(G.A[e]), b = find(G.B[e]); if (a !== b) par[a] > par[b] ? par[a] = b : par[b] = a }
  const c = new Int32Array(G.n); for (let i = 0; i < G.n; i++) c[i] = find(i); return c;
}

/**
 * Qui est isolé ? `lieux` : sommets d'ancrage (ou -1) ; `poles` : sommets des deux pôles de secours.
 * Un lieu est isolé s'il rejoignait un pôle sans coupure et n'en rejoint plus aucun avec les coupures. `base` : composantes sans coupure.
 */
export function isoles(G, coupe, lieux, poles, base) {
  const cb = base || composantes(G, null), ce = composantes(G, coupe);
  const pb = new Set(), pe = new Set(); for (const p of poles) if (p >= 0) { pb.add(cb[p]); pe.add(ce[p]) }
  const out = new Uint8Array(lieux.length);
  for (let i = 0; i < lieux.length; i++) { const n = lieux[i]; if (n < 0) continue; if (pb.has(cb[n]) && !pe.has(ce[n])) out[i] = 1 }
  return out;
}

// ---------- plus court chemin ----------
function tas() { const k = [], v = []; return {
  get n() { return k.length },
  push(a, b) { let i = k.length; k.push(a); v.push(b); while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= a) break; k[i] = k[p]; v[i] = v[p]; i = p } k[i] = a; v[i] = b },
  pop() { const ra = k[0], rb = v[0], a = k.pop(), b = v.pop(), n = k.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= a) break; k[i] = k[c]; v[i] = v[c]; i = c } k[i] = a; v[i] = b } return [ra, rb] } } }

/** Plus court chemin en temps, depuis un ou plusieurs sommets de départ, en évitant les arêtes coupées. facteur(e) optionnel (ralentissement). */
export function itineraire(G, coupe, sources, cible, o = {}) {
  if (cible < 0) return null;
  const dist = new Float64Array(G.n).fill(Infinity), prec = new Int32Array(G.n).fill(-1), src = new Int32Array(G.n).fill(-1), h = tas();
  for (const s of sources) if (s >= 0) { dist[s] = 0; src[s] = s; h.push(0, s) }
  const vk = o.vkmh || P.vkmh;
  while (h.n) { const [d, a] = h.pop(); if (d > dist[a]) continue; if (a === cible) break;
    for (let k = G.off[a]; k < G.off[a + 1]; k++) { const e = G.adj[k]; if (coupe && coupe[e]) continue; const b = G.A[e] === a ? G.B[e] : G.A[e], f = o.facteur ? o.facteur(e) : 1, t = G.L[e] / Math.max(5, vk[G.C[e]] || 30) * 60 / Math.max(.05, f), nd = d + t;
      if (nd < dist[b]) { dist[b] = nd; prec[b] = e; src[b] = src[a]; h.push(nd, b) } } }
  if (!isFinite(dist[cible])) return null;
  const noeuds = [cible]; let km = 0, x = cible; while (prec[x] >= 0) { const e = prec[x]; km += G.L[e]; x = G.A[e] === x ? G.B[e] : G.A[e]; noeuds.push(x) }
  noeuds.reverse(); return { noeuds, km, min: dist[cible], depart: src[cible] };
}

/** Temps (minutes) du plus court chemin depuis le plus proche des sommets de départ, vers tous les sommets (Infinity si inaccessible). */
export function distances(G, coupe, sources, o = {}) {
  const dist = new Float64Array(G.n).fill(Infinity), h = tas(), vk = o.vkmh || P.vkmh;
  for (const s of sources) if (s >= 0) { dist[s] = 0; h.push(0, s) }
  while (h.n) { const [d, a] = h.pop(); if (d > dist[a]) continue;
    for (let k = G.off[a]; k < G.off[a + 1]; k++) { const e = G.adj[k]; if (coupe && coupe[e]) continue; const b = G.A[e] === a ? G.B[e] : G.A[e], f = o.facteur == null ? 1 : o.facteur, nd = d + G.L[e] / Math.max(5, vk[G.C[e]] || 30) * 60 / Math.max(.05, f);
      if (nd < dist[b]) { dist[b] = nd; h.push(nd, b) } } }
  return dist;
}

// ---------- coupures : radiers et glissements ----------
/** Radiers : sites {u, v, b (bassin), thr (seuil de débit relatif)} rattachés à l'arête de route la plus proche. */
export function lierRadiers(G, sites, rayon = 0.0012) { return sites.map(s => ({ ...s, e: areteProche(G, s.u, s.v, rayon) })).filter(s => s.e >= 0) }

/**
 * Sites de glissement : talus raides au bord des routes. alt(u,v) en mètres, bassin(u,v) → numéro de bassin.
 * Un site par case, puis une part `partInstable` seulement est instable. Seuil de saturation plus bas quand la pente est plus forte.
 */
export function sitesGlissement(G, o) {
  const d = o.pas || P.pasPente, wk = G.wk, hk = G.hk, cases = new Map();
  const pente = (u, v) => { const gx = (o.alt(u + d, v) - o.alt(u - d, v)) / (2 * d * wk * 1000), gz = (o.alt(u, v + d) - o.alt(u, v - d)) / (2 * d * hk * 1000); return Math.hypot(gx, gz) };
  for (let n = 0; n < G.n; n++) { if (G.off[n + 1] === G.off[n]) continue; const u = G.U[n], v = G.V[n], s = pente(u, v); if (s < P.penteMin) continue;
    const k = Math.floor(u / P.caseSite) * 100003 + Math.floor(v / P.caseSite), c = cases.get(k); if (!c || s > c.s) cases.set(k, { n, u, v, s }) }
  const sites = [];
  for (const c of cases.values()) { if (hash(c.n, 11, 5) >= P.partInstable) continue; const e = G.adj[G.off[c.n]], f = clamp((c.s - P.penteMin) / (P.penteMax - P.penteMin), 0, 1);
    sites.push({ n: c.n, e, u: c.u, v: c.v, pente: c.s, b: o.bassin ? o.bassin(c.u, c.v) : 1, crit: (P.critMin + (P.crit0 - P.critMin) * (1 - f)) * (0.8 + 0.4 * hash(c.n, 3, 9)) }) }
  return sites;
}

/** État des crues : saturation par bassin (mm), glissements déclenchés (heure) et déblayés. */
export function creerEtat(G, nb, radiers, glissements) {
  return { G, nb, sat: new Float32Array(nb), t: 0, rad: radiers || [], gl: glissements || [], trig: new Float32Array((glissements || []).length).fill(-1), coupe: new Uint8Array(G.m), nRad: 0, nGl: 0, cum: new Float32Array(nb), pic: new Float32Array(nb) };
}
/** Avance de dtH heures avec la pluie par bassin (mm/h, tableau) et le débit relatif q de chaque bassin (hydro.js). Met à jour e.coupe. */
export function avancer(e, dtH, mmh, q) {
  if (dtH > 0) { const a = Math.exp(-dtH / P.tauSat); for (let b = 1; b < e.nb; b++) { const r = mmh ? (mmh[b] || 0) : 0; e.sat[b] = r * P.tauSat + (e.sat[b] - r * P.tauSat) * a; e.cum[b] += r * dtH; if (e.sat[b] > e.pic[b]) e.pic[b] = e.sat[b] } e.t += dtH }
  e.coupe.fill(0); let nr = 0, ng = 0;
  for (const r of e.rad) { const qb = q ? q[r.b] : 0; if (qb > r.thr) { e.coupe[r.e] = 1; nr++ } }
  for (let i = 0; i < e.gl.length; i++) { const s = e.gl[i], sat = e.sat[s.b] || 0;
    if (e.trig[i] < 0 && sat >= s.crit) e.trig[i] = e.t;
    else if (e.trig[i] >= 0 && e.t - e.trig[i] >= P.deblaiH && sat < s.crit * P.rearme) e.trig[i] = -1;
    if (e.trig[i] >= 0) { e.coupe[s.e] = 1; ng++ } }
  if (e.ext) for (let i = 0; i < e.ext.length; i++) if (e.ext[i]) e.coupe[i] = 1; // coupures venues d'ailleurs (coulée de lave)
  e.nRad = nr; e.nGl = ng; return e;
}
export function remiseAZero(e) { e.sat.fill(0); e.cum.fill(0); e.pic.fill(0); e.trig.fill(-1); e.t = 0; e.coupe.fill(0); e.nRad = e.nGl = 0; return e }
