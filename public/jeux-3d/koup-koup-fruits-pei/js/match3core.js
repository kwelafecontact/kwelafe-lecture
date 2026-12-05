// Logique pure du match-3 (aucun DOM) : plateau, alignements, formes, pièces spéciales, chute, mélange.
// Plateau P = { cols, rows, cells, nTypes, rng, nextId }. Une case = null ou { id, t, s }.
//   t : type de fruit (indice dans la liste du niveau), -1 pour le prisme (ne s'aligne jamais)
//   s : 0 normal, 1 rayon horizontal (vide la ligne), 2 rayon vertical (vide la colonne), 3 bombe 3×3, 4 prisme (vide un type)
export const COLS = 7, ROWS = 7;
export const ORDRE = ["letchi", "ananas", "goyave", "passion", "mangue", "banane", "pitaya", "goyavier"];
export const NB_NIVEAUX = 8;
export const SPECIAL = { RAYON_H: 1, RAYON_V: 2, BOMBE: 3, PRISME: 4 };

export function niveauConfig(n) {
  const k = Math.max(1, Math.min(NB_NIVEAUX, n | 0 || 1));
  const types = Math.min(7, 5 + (k >= 3 ? 1 : 0) + (k >= 6 ? 1 : 0));
  return { niveau: k, fruits: ORDRE.slice(0, types), cible: ORDRE[(k - 1) % types], but: 8 + k, coups: 20 + (k > 5 ? 2 : 0) };
}
export function etoilesPour(coupsRestants) { return coupsRestants >= 8 ? 3 : coupsRestants >= 4 ? 2 : 1; }

const K = (P, c, r) => r * P.cols + c;
const colOf = (P, i) => i % P.cols, rowOf = (P, i) => (i / P.cols) | 0;
const tuile = (P, t, s = 0) => ({ id: P.nextId++, t, s });

export function creerPlateau(rng, nTypes, cols = COLS, rows = ROWS) {
  const P = { cols, rows, cells: new Array(cols * rows).fill(null), nTypes, rng, nextId: 1 };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let t, n = 0;
    do {
      t = (rng() * nTypes) | 0; n++;
      const a = c >= 2 && P.cells[K(P, c - 1, r)].t === t && P.cells[K(P, c - 2, r)].t === t;
      const b = r >= 2 && P.cells[K(P, c, r - 1)].t === t && P.cells[K(P, c, r - 2)].t === t;
      if (!a && !b) break;
    } while (n < 40);
    P.cells[K(P, c, r)] = tuile(P, t);
  }
  if (!aDesCoups(P)) melanger(P);
  return P;
}

/** Alignements (≥3) regroupés en formes. Retourne [{ t, cells:[i], shape, hMax, vMax, inter }]. */
export function trouverGroupes(P) {
  const { cols, rows, cells } = P, runs = [];
  const tt = (c, r) => { const x = cells[r * cols + c]; return x && x.t >= 0 ? x.t : null; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols;) {
    const t = tt(c, r); if (t === null) { c++; continue; }
    let e = c; while (e + 1 < cols && tt(e + 1, r) === t) e++;
    if (e - c >= 2) { const idx = []; for (let x = c; x <= e; x++) idx.push(r * cols + x); runs.push({ h: true, t, idx }); }
    c = e + 1;
  }
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows;) {
    const t = tt(c, r); if (t === null) { r++; continue; }
    let e = r; while (e + 1 < rows && tt(c, e + 1) === t) e++;
    if (e - r >= 2) { const idx = []; for (let y = r; y <= e; y++) idx.push(y * cols + c); runs.push({ h: false, t, idx }); }
    r = e + 1;
  }
  const parent = runs.map((_, i) => i), find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map();
  runs.forEach((run, i) => { for (const x of run.idx) { if (owner.has(x)) parent[find(i)] = find(owner.get(x)); else owner.set(x, i); } });
  const by = new Map();
  runs.forEach((run, i) => { const g = find(i); if (!by.has(g)) by.set(g, []); by.get(g).push(run); });
  const out = [];
  for (const rs of by.values()) {
    const set = new Set(); let hMax = 0, vMax = 0;
    for (const run of rs) { run.idx.forEach(x => set.add(x)); if (run.h) hMax = Math.max(hMax, run.idx.length); else vMax = Math.max(vMax, run.idx.length); }
    let inter = null;
    if (hMax && vMax) for (const a of rs) if (a.h) for (const b of rs) if (!b.h) for (const x of a.idx) if (b.idx.includes(x)) {
      const fin = run => x === run.idx[0] || x === run.idx[run.idx.length - 1];
      inter = { i: x, bout: fin(a) && fin(b) };
    }
    let shape = "3";
    if (Math.max(hMax, vMax) >= 5) shape = "5";
    else if (inter) shape = inter.bout ? "L" : "T";
    else if (hMax === 4) shape = "4h"; else if (vMax === 4) shape = "4v";
    out.push({ t: rs[0].t, cells: [...set].sort((a, b) => a - b), shape, hMax, vMax, inter });
  }
  return out;
}

const SPECIAL_DE_FORME = { "4h": SPECIAL.RAYON_H, "4v": SPECIAL.RAYON_V, T: SPECIAL.BOMBE, L: SPECIAL.BOMBE, "5": SPECIAL.PRISME };
const BONUS_FORME = { "3": 0, "4h": 20, "4v": 20, T: 30, L: 30, "5": 50 };

function typeFrequent(P) {
  const n = new Array(P.nTypes).fill(0); for (const x of P.cells) if (x && x.t >= 0) n[x.t]++;
  let b = 0; for (let i = 1; i < n.length; i++) if (n[i] > n[b]) b = i; return b;
}

/**
 * Résout une étape : alignements actuels et pièces spéciales forcées.
 * opts : { hints:[indices préférés pour le pivot], forces:[i...] (spéciaux déclenchés par échange), prismType }
 * Retourne null s'il n'y a rien à résoudre, sinon { groups, cleared:[{i,tile}], spawns:[{i,s,t}], actives:[{i,s}], score }.
 * Applique le résultat au plateau (cases vidées = null, pièces spéciales posées).
 */
export function resoudre(P, opts = {}) {
  const groups = trouverGroupes(P), forces = opts.forces || [];
  if (!groups.length && !forces.length) return null;
  const clear = new Set(), spawns = [], gInfo = [];
  for (const g of groups) {
    g.cells.forEach(i => clear.add(i));
    let pivot = null;
    if (SPECIAL_DE_FORME[g.shape]) {
      pivot = (opts.hints || []).find(h => g.cells.includes(h));
      if (pivot === undefined || pivot === null) pivot = g.inter ? g.inter.i : g.cells[g.cells.length >> 1];
      if (P.cells[pivot].s) pivot = null; // une pièce spéciale déjà présente est déclenchée, pas remplacée
    }
    gInfo.push({ shape: g.shape, t: g.t, cells: g.cells, pivot });
    if (pivot !== null) spawns.push({ i: pivot, s: SPECIAL_DE_FORME[g.shape], t: g.shape === "5" ? -1 : g.t });
  }
  for (const f of forces) clear.add(f);
  const spawnIdx = new Set(spawns.map(s => s.i));
  // propagation des pièces spéciales (réaction en chaîne)
  const actives = [], vu = new Set(), file = [...clear];
  while (file.length) {
    const i = file.pop(); if (vu.has(i)) continue; vu.add(i);
    const x = P.cells[i]; if (!x || !x.s || spawnIdx.has(i)) continue;
    actives.push({ i, s: x.s });
    const c = colOf(P, i), r = rowOf(P, i), add = j => { if (!clear.has(j) && !spawnIdx.has(j)) { clear.add(j); } if (!vu.has(j)) file.push(j); };
    if (x.s === SPECIAL.RAYON_H) for (let cc = 0; cc < P.cols; cc++) add(K(P, cc, r));
    else if (x.s === SPECIAL.RAYON_V) for (let rr = 0; rr < P.rows; rr++) add(K(P, c, rr));
    else if (x.s === SPECIAL.BOMBE) { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const cc = c + dc, rr = r + dr; if (cc >= 0 && cc < P.cols && rr >= 0 && rr < P.rows) add(K(P, cc, rr)); } }
    else if (x.s === SPECIAL.PRISME) {
      const t = opts.prismType != null && actives.length === 1 && forces.includes(i) ? opts.prismType : typeFrequent(P);
      P.cells.forEach((y, j) => { if (y && y.t === t) add(j); });
    }
  }
  for (const i of spawnIdx) clear.delete(i);
  const cleared = [];
  for (const i of [...clear].sort((a, b) => a - b)) { const x = P.cells[i]; if (x) { cleared.push({ i, tile: { ...x } }); P.cells[i] = null; } }
  for (const sp of spawns) { const x = P.cells[sp.i]; x.s = sp.s; x.t = sp.t; }
  let score = cleared.length * 10; for (const g of gInfo) score += BONUS_FORME[g.shape] || 0; score += actives.length * 25;
  return { groups: gInfo, cleared, spawns, actives, score };
}

/** Gravité + remplissage. Retourne { fall:[{id,from,to}], neu:[{id,tile,to,fromRow}] }. */
export function chute(P) {
  const fall = [], neu = [];
  for (let c = 0; c < P.cols; c++) {
    let w = P.rows - 1;
    for (let r = P.rows - 1; r >= 0; r--) {
      const x = P.cells[K(P, c, r)];
      if (x) { if (r !== w) { P.cells[K(P, c, w)] = x; P.cells[K(P, c, r)] = null; fall.push({ id: x.id, from: K(P, c, r), to: K(P, c, w) }); } w--; }
    }
    for (let r = w, k = 1; r >= 0; r--, k++) {
      const x = tuile(P, (P.rng() * P.nTypes) | 0); P.cells[K(P, c, r)] = x;
      neu.push({ id: x.id, tile: { ...x }, to: K(P, c, r), fromRow: -k });
    }
  }
  return { fall, neu };
}

export function voisins(P, i) {
  const c = colOf(P, i), r = rowOf(P, i), out = [];
  if (c + 1 < P.cols) out.push(i + 1); if (r + 1 < P.rows) out.push(i + P.cols); return out;
}
export function adjacents(P, a, b) { return (Math.abs(colOf(P, a) - colOf(P, b)) + Math.abs(rowOf(P, a) - rowOf(P, b))) === 1; }

/** Un échange est valide s'il crée un alignement ou s'il met en jeu une pièce spéciale. Ne modifie pas le plateau. */
export function echangeValide(P, a, b) {
  const x = P.cells[a], y = P.cells[b]; if (!x || !y) return false;
  if (x.s || y.s) return true;
  P.cells[a] = y; P.cells[b] = x;
  const ok = trouverGroupes(P).length > 0;
  P.cells[a] = x; P.cells[b] = y; return ok;
}
export function echanger(P, a, b) { const t = P.cells[a]; P.cells[a] = P.cells[b]; P.cells[b] = t; }

export function aDesCoups(P) {
  for (let i = 0; i < P.cells.length; i++) for (const j of voisins(P, i)) if (echangeValide(P, i, j)) return true;
  return false;
}
/** Mélange les types (les pièces spéciales gardent leur type et leur place) jusqu'à un plateau sans alignement et jouable. */
export function melanger(P) {
  const idx = P.cells.map((x, i) => (x && !x.s ? i : -1)).filter(i => i >= 0);
  for (let essai = 0; essai < 200; essai++) {
    const ts = idx.map(i => P.cells[i].t);
    for (let k = ts.length - 1; k > 0; k--) { const j = (P.rng() * (k + 1)) | 0; [ts[k], ts[j]] = [ts[j], ts[k]]; }
    idx.forEach((i, k) => { P.cells[i].t = ts[k]; });
    if (trouverGroupes(P).length === 0 && aDesCoups(P)) return true;
  }
  // dernier recours : retirage complet des types
  for (let essai = 0; essai < 500; essai++) {
    idx.forEach(i => { P.cells[i].t = (P.rng() * P.nTypes) | 0; });
    if (trouverGroupes(P).length === 0 && aDesCoups(P)) return true;
  }
  return false;
}
