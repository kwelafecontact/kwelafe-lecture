// Cyclone avec relief (17 décembre 2026) : module pur, sans DOM, testable sous Node.
// Il pose un vortex (hémisphère sud : rotation horaire) sur le terrain réel et en tire, pour chaque bassin versant de hydro.js :
// la pluie (le versant au vent reçoit bien plus que le versant abrité) et le vent (accéléré sur les hauteurs et les crêtes, freiné à l'abri).
// Tous les coefficients sont des REPÈRES de conception, à faire valider ; aucun n'est calé sur des mesures de cyclones réels.
import { reduire, champPluie } from './hydro.js';

export const NDIR = 16;
export const P = { exposantPluie: 1.4, rafale: 1.2, plafondVent: 1.1, plafondPluie24: 1000, inflow: 20 * Math.PI / 180, partTranslation: 0.5, gainAlt: 0.35, abriVent: 0.5, versantVent: 0.3 };

const binDir = (wx, wz) => ((Math.round(Math.atan2(wz, wx) / (2 * Math.PI) * NDIR) % NDIR) + NDIR) % NDIR;

/** Multiplicateur de vent dû au relief pour un vent qui souffle vers `vent` : altitude, abri derrière un relief, montée au vent. */
export function champVent(z, terre, w, h, cellM, vent) {
  const N = w * h, M = new Float32Array(N).fill(1), nrm = Math.hypot(vent[0], vent[1]) || 1, vx = vent[0] / nrm, vy = vent[1] / nrm;
  const pas = Math.max(1, Math.round(1500 / cellM)), nPas = 10;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!terre[i]) continue; const zi = z[i];
    let mx = zi, haut = 0;
    for (let k = 1; k <= nPas; k++) {
      const ux = Math.round(x - vx * pas * k), uy = Math.round(y - vy * pas * k); if (ux < 0 || uy < 0 || ux >= w || uy >= h) break;
      const zz = z[uy * w + ux]; if (zz > mx) mx = zz; if (k === 2) haut = zz;
    }
    const abri = Math.min(1, Math.max(0, (mx - zi - 300) / 1200));
    const mont = Math.max(0, Math.min(1, (zi - haut) / 600));
    M[i] = (1 + P.gainAlt * Math.min(1, zi / 2500)) * (1 - P.abriVent * abri) * (1 + P.versantVent * mont);
  }
  return M;
}

/**
 * Prépare les tables pour 16 directions de vent. H = résultat de analyser(), WK/HK = taille de la carte en km.
 * Rend le terrain à ~430 m (plus rapide), la pluie relative et le vent relatif par direction, et la pluie moyenne par bassin et par direction.
 */
export function preparer(H, WK, HK) {
  const f = 4, rd = reduire(H.z, H.w, H.h, f), w = rd.w, h = rd.h, cellM = H.cellM * f, N = w * h;
  const terre = new Uint8Array(N), lab = new Uint16Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; terre[i] = rd.z[i] > 1 ? 1 : 0;
    const sx = Math.min(H.w - 1, x * f + (f >> 1)), sy = Math.min(H.h - 1, y * f + (f >> 1)); lab[i] = terre[i] ? H.lab[sy * H.w + sx] : 0;
  }
  const nb = H.nb, Fc = [], Mv = [], Fb = [];
  for (let k = 0; k < NDIR; k++) {
    const a = k / NDIR * 2 * Math.PI, vent = [Math.cos(a), Math.sin(a)];
    const F = champPluie(rd.z, terre, w, h, cellM, vent); let s = 0, n = 0;
    for (let i = 0; i < N; i++) if (terre[i]) { F[i] = Math.pow(F[i], P.exposantPluie); s += F[i]; n++; }
    const m = s / Math.max(1, n) || 1; for (let i = 0; i < N; i++) F[i] /= m; // moyenne de l'île = 1 : la pluie totale ne change pas, elle se répartit autrement
    Fc.push(F); Mv.push(champVent(rd.z, terre, w, h, cellM, vent));
    const sb = new Float64Array(nb), nbn = new Float64Array(nb); for (let i = 0; i < N; i++) if (terre[i]) { sb[lab[i]] += F[i]; nbn[lab[i]]++; }
    Fb.push(Float32Array.from(sb, (v, j) => nbn[j] ? v / nbn[j] : 1));
  }
  // centre de chaque bassin (u, v) pour savoir d'où vient le vent chez lui
  const cu = new Float64Array(nb), cv = new Float64Array(nb), cn = new Float64Array(nb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (terre[i]) { const b = lab[i]; cu[b] += (x + .5) / w; cv[b] += (y + .5) / h; cn[b]++; } }
  const bx = new Float32Array(nb), bz = new Float32Array(nb);
  for (let b = 0; b < nb; b++) { if (cn[b]) { bx[b] = (cu[b] / cn[b] - .5) * WK; bz[b] = (cv[b] / cn[b] - .5) * HK; } }
  return { H, WK, HK, w, h, terre, lab, nb, Fc, Mv, Fb, bx, bz };
}

/** Vortex au point (x, z) en km : distance, vitesse du vent moyen sans relief (km/h) et direction (vecteur unitaire). */
export function vortex(st, x, z) {
  const dx = x - st.cp[0], dz = z - st.cp[1], d = Math.hypot(dx, dz) || 1e-6, r = Math.max(5, d - 25), VM = st.VM;
  const sp = Math.max(20, r < 25 ? VM * r / 25 : VM * Math.pow(25 / r, .6));
  // hémisphère sud : rotation horaire vue d'en haut, avec un appel d'air vers le centre ; en x est, z sud : tangente = (−dz, dx)
  const tx = -dz / d, tz = dx / d, ix = -dx / d, iz = -dz / d, c = Math.cos(P.inflow), s = Math.sin(P.inflow);
  let vx = sp * (c * tx + s * ix) + P.partTranslation * (st.vt ? st.vt[0] : 0), vz = sp * (c * tz + s * iz) + P.partTranslation * (st.vt ? st.vt[1] : 0);
  const m = Math.hypot(vx, vz) || 1e-6; return { d, r, sp: m, ux: vx / m, uz: vz / m };
}

/** Pluie du cyclone sans relief, en mm sur 24 h (même loi que l'ancien modèle, qui reste vrai au centre de l'île). */
export const pluie24 = (st, r) => r < 500 ? st.RM * Math.exp(-r / 130) : 0;

/** Pour chaque bassin : pluie en mm/h (out.mmh) et vent moyen en km/h avec le relief (out.vent), direction (out.dir). */
export function parBassin(Pr, st, out) {
  const { nb, bx, bz, Fb } = Pr;
  for (let b = 0; b < nb; b++) {
    if (!(b === 0 || Pr.H.basins[b].aKm2)) { out.mmh[b] = 0; out.vent[b] = 0; continue; }
    const v = vortex(st, bx[b], bz[b]), k = binDir(v.ux, v.uz);
    out.mmh[b] = Math.min(P.plafondPluie24, pluie24(st, v.r) * (b ? Fb[k][b] : 1)) / 24; // plafond : un record ponctuel est de 1 825 mm sur 24 h (Foc-Foc, 1966), une moyenne de bassin ne le dépasse pas
    // vent au centre du bassin avec le relief
    const mult = b ? tablesVent(Pr)[k][b] : 1;
    out.vent[b] = Math.min(st.VM * P.plafondVent, v.sp * mult); out.dir[b] = k; // le relief accélère le vent mais pas au-delà de 110 % du vent maximal du cyclone
  }
  return out;
}

/** Moyenne du multiplicateur de vent par bassin et par direction (calculée à la demande, une seule fois). */
export function tablesVent(Pr) {
  if (Pr.mvB) return Pr.mvB;
  const { nb, w, h, lab, terre, Mv } = Pr, T = [];
  for (let k = 0; k < NDIR; k++) { const s = new Float64Array(nb), n = new Float64Array(nb); for (let i = 0; i < w * h; i++) if (terre[i]) { s[lab[i]] += Mv[k][i]; n[lab[i]]++; } T.push(Float32Array.from(s, (v, j) => n[j] ? v / n[j] : 1)); }
  return (Pr.mvB = T);
}

/** Carte du vent (km/h) ou de la pluie (mm/24 h) sur la grille réduite, pour la petite carte. mode : 'vent' | 'pluie'. */
export function carte(Pr, st, mode, out) {
  const { w, h, terre, WK, HK, Fc, Mv } = Pr;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, X = ((x + .5) / w - .5) * WK, Z = ((y + .5) / h - .5) * HK, v = vortex(st, X, Z), k = binDir(v.ux, v.uz);
    out[i] = mode === 'vent' ? v.sp * (terre[i] ? Mv[k][i] : 1) : (terre[i] ? pluie24(st, v.r) * Fc[k][i] : 0);
  }
  return out;
}

/** Vent moyen (km/h) avec le relief au point (x, z) en km, et direction (compartiment vers lequel il souffle). */
export function ventAt(Pr, st, x, z) {
  const v = vortex(st, x, z), k = binDir(v.ux, v.uz);
  const px = Math.min(Pr.w - 1, Math.max(0, Math.floor((x / Pr.WK + .5) * Pr.w))), py = Math.min(Pr.h - 1, Math.max(0, Math.floor((z / Pr.HK + .5) * Pr.h))), i = py * Pr.w + px;
  return { sp: v.sp * (Pr.terre[i] ? Pr.Mv[k][i] : 1), k, d: v.d };
}
