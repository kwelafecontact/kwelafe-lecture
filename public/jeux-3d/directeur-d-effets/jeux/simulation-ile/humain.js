// Conséquences humaines d'une éruption dans la Simulation de l'île : foyers menacés par la coulée (avec le délai avant son arrivée),
// évacuation sur le réseau routier (avec les routes coupées), panache de gaz et de cendres sous le vent.
// Module pur (aucun accès à la page) : il se teste sous Node. S'appuie sur lave.js (coulée) et crues.js (graphe des routes).
// REPÈRES à valider (aucun calage sur une éruption réelle, ni 2004 ni 2007) : rayon autour de la lave, 3,3 habitants par foyer
// (chiffre déjà utilisé dans la page), temps de préparation, facteur de ralentissement des routes pendant l'évacuation, hauteur du
// panache, seuils d'exposition, portée des cendres. Le panache est un modèle gaussien de sol plat (coefficients de Briggs, terrain
// non pris en compte) : il montre un sens et un ordre de grandeur, pas une concentration mesurable.
import { instant } from './lave.js';
import { distances } from './crues.js';

export const P = {
  rayonKm: 0.15,       // un foyer est touché si une cellule de lave est à moins de cette distance
  alerteKm: 0.6,       // zone d'alerte autour de la lave
  hab: 3.3,            // habitants par foyer
  prepH: 1,            // heures pour se préparer avant de partir
  horizonH: 0.5,       // la lave qui arrive sur une route dans ce délai après la préparation la coupe pour l'évacuation
  facEvac: 0.5,        // vitesse des routes pendant l'évacuation (circulation dense)
  hGaz: 100,           // m : hauteur effective du panache de gaz (éruption effusive, repère)
  hCendres: 50,        // m : hauteur effective des cendres
  lCendresKm: 4,       // km : décroissance des retombées de cendres
  seuilFort: 0.2,      // indice relatif d'exposition
  seuilSensible: 0.02,
  calme: 5             // km/h : en dessous, pas de direction de panache
};
const VENTS = { alize: { nom: 'Alizé (de l\'est-sud-est, 15 km/h)', dir: 110, kmh: 15 }, ouest: { nom: 'Vent d\'ouest (de l\'ouest-nord-ouest, 12 km/h)', dir: 290, kmh: 12 }, calme: { nom: 'Vent faible (3 km/h)', dir: 110, kmh: 3 } };
export { VENTS };

/**
 * Foyers menacés par la coulée complète. KP : positions des kaz (x, z, dx, dz par kaz, en km). cellXZ(cell) donne [x, z] d'une cellule de lave.
 * Renvoie { n, idx (kaz), t (h depuis le début de l'éruption), alerte (kaz à moins de alerteKm sans être touchés) }.
 */
export function foyers(R, cellXZ, KP, opt = {}) {
  const ray = opt.rayonKm ?? P.rayonKm, al = opt.alerteKm ?? P.alerteKm, gs = al, g = new Map(), key = (i, j) => i * 100003 + j;
  if (!R) return { n: 0, idx: new Int32Array(0), t: new Float32Array(0), alerte: new Int32Array(0) };
  const X = new Float32Array(R.n), Z = new Float32Array(R.n), Tm = new Float32Array(R.n);
  for (let i = 0; i < R.n; i++) { const [x, z] = cellXZ(R.idx[i]); X[i] = x; Z[i] = z; Tm[i] = instant(R, i); const k = key(Math.floor(x / gs), Math.floor(z / gs)); (g.get(k) || g.set(k, []).get(k)).push(i) }
  const idx = [], t = [], alerte = [], nk = KP.length / 4;
  for (let q = 0; q < nk; q++) {
    const x = KP[q * 4], z = KP[q * 4 + 1], i0 = Math.floor(x / gs), j0 = Math.floor(z / gs); let bd = al * al, bt = Infinity, touch = false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = g.get(key(i0 + a, j0 + b)); if (!L) continue;
      for (const c of L) { const d = (X[c] - x) ** 2 + (Z[c] - z) ** 2; if (d <= ray * ray) { touch = true; if (Tm[c] < bt) bt = Tm[c] } else if (d < bd) bd = d } }
    if (touch) { idx.push(q); t.push(bt) } else if (bd < al * al) alerte.push(q);
  }
  return { n: idx.length, idx: Int32Array.from(idx), t: Float32Array.from(t), alerte: Int32Array.from(alerte) };
}

/** Foyers déjà touchés à l'heure act (heures depuis le début de l'éruption). */
export function touches(F, act) { let n = 0; for (let i = 0; i < F.n; i++) if (F.t[i] <= act) n++; return n; }

/**
 * Évacuation : pour chaque foyer menacé, temps pour rejoindre le plus proche point sûr (communes ancrées, routes non coupées, vitesse × facEvac)
 * comparé au délai d'arrivée de la lave moins la préparation. G : graphe de crues.js ; coupe : arêtes coupées ; sources : sommets sûrs.
 */
export function evacuation(G, coupe, sources, F, KP, opt = {}) {
  const prep = opt.prepH ?? P.prepH, dist = distances(G, coupe, sources, { facteur: opt.facEvac ?? P.facEvac });
  let tropTard = 0, sansRoute = 0; const marges = [], mins = [];
  for (let i = 0; i < F.n; i++) {
    const q = F.idx[i], u = KP[q * 4] / G.wk + .5, v = KP[q * 4 + 1] / G.hk + .5;
    let nd = -1, bd = 1e9; { const r = 0.012, rr = Math.ceil(r / G.gs), i0 = Math.floor(u / G.gs), j0 = Math.floor(v / G.gs);
      for (let a = -rr; a <= rr; a++) for (let b = -rr; b <= rr; b++) { const L = G.grille.get((i0 + a) * 4099 + (j0 + b)); if (!L) continue; for (const m of L) { if (!isFinite(dist[m])) continue; const d = (G.U[m] - u) ** 2 + (G.V[m] - v) ** 2; if (d < bd) { bd = d; nd = m } } } }
    if (nd < 0) { sansRoute++; continue; }
    const evacH = dist[nd] / 60, marge = F.t[i] - prep - evacH; mins.push(dist[nd]); marges.push(marge); if (marge < 0) tropTard++;
  }
  mins.sort((a, b) => a - b); marges.sort((a, b) => a - b);
  return { tropTard, sansRoute, evacMinMed: mins.length ? mins[mins.length >> 1] : null, margeMinH: marges.length ? marges[0] : null, n: F.n };
}

/**
 * Panache sous le vent : indice relatif d'exposition 0..1 au sol. type 'gaz' ou 'cendres'. src {x, z} en km, dir = direction d'où vient le vent (degrés, 0 = nord, 90 = est),
 * kmh = vitesse. Le terrain n'est pas pris en compte.
 */
export function panache(src, dir, kmh, type = 'gaz', opt = {}) {
  const th = dir * Math.PI / 180, wx = -Math.sin(th), wz = Math.cos(th);  // vecteur vers où va le vent (x vers l'est, z vers le sud)
  const calme = kmh < P.calme, H = type === 'gaz' ? (opt.h ?? P.hGaz) : (opt.h ?? P.hCendres), u = Math.max(1, kmh) / 3.6, Lc = opt.lKm ?? P.lCendresKm;
  const sy = x => 0.08 * x / Math.sqrt(1 + 0.0001 * x), sz = x => 0.06 * x / Math.sqrt(1 + 0.0015 * x);
  const C = (s, c) => { const x = s * 1000, y = c * 1000, a = sy(x), b = sz(x); let v = Math.exp(-y * y / (2 * a * a)) * Math.exp(-H * H / (2 * b * b)) / (a * b * u); if (type !== 'gaz') v *= Math.exp(-s / Lc); return v };
  let cmax = 0; for (let s = 0.3; s <= 60; s *= 1.05) cmax = Math.max(cmax, C(s, 0));
  const conc = (x, z) => {
    const dx = x - src.x, dz = z - src.z;
    if (calme) { const r = Math.hypot(dx, dz); return r < 0.2 ? 0 : Math.min(1, Math.exp(-r / (type === 'gaz' ? 3 : 1.5))) }
    const s = dx * wx + dz * wz, c = -dx * wz + dz * wx; if (s < 0.3) return 0; return Math.min(1, C(s, c) / cmax);
  };
  /** Contour au sol (largeur où l'indice vaut seuil) : liste de {x, z, w} le long du vent, jusqu'à lKm. */
  const ruban = (seuil = P.seuilSensible, lKm = 40, pas = 40) => {
    const pts = [];
    for (let i = 1; i <= pas; i++) { const s = 0.3 * Math.pow(lKm / 0.3, i / pas); let w = 0; for (let c = 0; c < 30; c += 0.05) { if (conc(src.x + s * wx - c * wz, src.z + s * wz + c * wx) >= seuil) w = c; else if (w > 0) break }
      if (w > 0) pts.push({ x: src.x + s * wx, z: src.z + s * wz, w, wx, wz }) }
    return pts;
  };
  return { conc, ruban, dir, kmh, type, calme, vers: [wx, wz] };
}

/** Foyers exposés : compte au-dessus des deux seuils et liste des plus exposés (au plus max). */
export function exposes(KP, pan, opt = {}) {
  const f = opt.seuilFort ?? P.seuilFort, s = opt.seuilSensible ?? P.seuilSensible, max = opt.max ?? 600, nk = KP.length / 4; let fort = 0, sens = 0; const liste = [];
  for (let q = 0; q < nk; q++) { const v = pan.conc(KP[q * 4], KP[q * 4 + 1]); if (v >= f) { fort++; sens++; if (liste.length < max) liste.push(q) } else if (v >= s) sens++ }
  return { fort, sensible: sens, liste: Int32Array.from(liste) };
}
