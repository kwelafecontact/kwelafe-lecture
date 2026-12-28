// Le raccord entre la ville du jeu et un relevé de « Voirie péi ».
// 1) Sous l'emprise du relevé (et 50 cm autour) l'ancien décor au sol n'est plus dessiné : il ne peut plus recouvrir un marquage.
// 2) Une bordure de jonction part des sommets mêmes du relevé et rejoint le sol du jeu : aucun jour possible entre les deux.
import * as T from 'three';
import { cases } from './cases.js';
const N = 2048, D = 430, PAS = 2 * D / N, PORTE = 2, MARGE = .5;

function triangles(Z, DON) {
  const L = [], S = Z.sols;
  if (S) for (const M of [S.bas, S.haut]) for (let t = 0; t < M.nt; t++) L.push([0, 1, 2].map(k => { const a = M.I[t * 3 + k] * 3; return [M.P[a], M.P[a + 1], M.P[a + 2]]; }));
  if (DON.axe && DON.axe.length) { let av = null; for (let s = Z.debut; ; s = Math.min(Z.fin, s + .5)) {
    const a = Z.bord('sud', s), b = Z.bord('nord', s), r = []; for (let k = 0; k <= 8; k++) r.push(Z.point(s, a + (b - a) * k / 8));
    if (av) for (let k = 0; k < 8; k++) L.push([av[k], r[k], av[k + 1]], [av[k + 1], r[k], r[k + 1]]);
    av = r; if (s >= Z.fin) break; } }
  return L.filter(t => t.every(p => Number.isFinite(p[0] + p[1] + p[2])));
}

export function preparer(l) {
  const Z = l.Z, tr = triangles(Z, l.D), H = new Float32Array(N * N).fill(NaN);
  for (const [a, b, c] of tr) {
    const e = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(e) < 1e-7) continue;
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) + D) / PAS)), i1 = Math.min(N - 1, Math.ceil((Math.max(a[0], b[0], c[0]) + D) / PAS)), j0 = Math.max(0, Math.floor((Math.min(a[2], b[2], c[2]) + D) / PAS)), j1 = Math.min(N - 1, Math.ceil((Math.max(a[2], b[2], c[2]) + D) / PAS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -D + (i + .5) * PAS, z = -D + (j + .5) * PAS, u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / e, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / e;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * a[1] + v * b[1] + (1 - u - v) * c[1], k = j * N + i; if (!(H[k] >= y)) H[k] = y; }
  }
  // la surface vraiment dessinée, lue triangle par triangle (Z.hauteur répond aussi au-delà des bouts, là où rien n'est dessiné)
  const G_ = cases(), TR = new Float64Array(tr.length * 9); tr.forEach((t, n) => { for (let k = 0; k < 9; k++) TR[n * 9 + k] = t[k / 3 | 0][k % 3]; });
  for (let n = 0; n < tr.length; n++) for (let t = tr[n], i = Math.floor(Math.min(t[0][0], t[1][0], t[2][0]) / 2), i1 = Math.floor(Math.max(t[0][0], t[1][0], t[2][0]) / 2); i <= i1; i++) for (let j = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / 2), j1 = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / 2); j <= j1; j++) G_.ajouter(i * 4096 + j, n);
  const G = G_.finir();
  const hauteur = (x, z) => { const q = G.chercher(Math.floor(x / 2) * 4096 + Math.floor(z / 2)); let y = null; if (q >= 0) for (let m = G.D[q], fin = G.D[q + 1]; m < fin; m++) { const o = G.L[m] * 9, a0 = TR[o], a1 = TR[o + 1], a2 = TR[o + 2], b0 = TR[o + 3], b1 = TR[o + 4], b2 = TR[o + 5], c0 = TR[o + 6], c1 = TR[o + 7], c2 = TR[o + 8], e = (b2 - c2) * (a0 - c0) + (c0 - b0) * (a2 - c2); if (Math.abs(e) < 1e-9) continue;
      const u = ((b2 - c2) * (x - c0) + (c0 - b0) * (z - c2)) / e, v = ((c2 - a2) * (x - c0) + (a0 - c0) * (z - c2)) / e; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const h = u * a1 + v * b1 + (1 - u - v) * c1; if (y == null || h > y) y = h; } return y; };
  // le bord : les arêtes d'un seul triangle qui ont du relevé d'un côté et rien de l'autre
  const cle = p => Math.round(p[0] * 100) + ',' + Math.round(p[2] * 100), E = new Map();
  for (const t of tr) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], A = cle(a), B = cle(b); if (A === B) continue; const c = A < B ? A + ';' + B : B + ';' + A; const q = E.get(c); if (q) q.n++; else E.set(c, { n: 1, a, b }); }
  const dans = (x, z) => hauteur(x, z) != null, bord = [];
  for (const { n, a, b } of E.values()) { if (n !== 1) continue; let nx = b[2] - a[2], nz = a[0] - b[0]; const L = Math.hypot(nx, nz); if (L < .02) continue; nx /= L; nz /= L;
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, p = dans(mx + nx * .05, mz + nz * .05), m = dans(mx - nx * .05, mz - nz * .05); if (p === m) continue; if (p) { nx = -nx; nz = -nz; } bord.push({ a, b, nx, nz }); }
  // distance au bord (négative dedans) et hauteur du relevé : la matière de l'ancien décor les lit pour s'effacer
  const d = new Float32Array(N * N), h = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) { const in_ = !Number.isNaN(H[k]); d[k] = in_ ? -PORTE : PORTE; h[k] = in_ ? H[k] : -1000; }
  for (const { a, b } of bord) { const dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz;
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - PORTE + D) / PAS)), i1 = Math.min(N - 1, Math.ceil((Math.max(a[0], b[0]) + PORTE + D) / PAS)), j0 = Math.max(0, Math.floor((Math.min(a[2], b[2]) - PORTE + D) / PAS)), j1 = Math.min(N - 1, Math.ceil((Math.max(a[2], b[2]) + PORTE + D) / PAS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -D + (i + .5) * PAS, z = -D + (j + .5) * PAS, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / L2)), r = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t), k = j * N + i;
      if (r < Math.abs(d[k])) { const in_ = !Number.isNaN(H[k]); d[k] = in_ ? -r : r; if (!in_) h[k] = a[1] + (b[1] - a[1]) * t; } } }
  const data = new Uint16Array(N * N * 2); for (let k = 0; k < N * N; k++) { data[k * 2] = T.DataUtils.toHalfFloat(d[k]); data[k * 2 + 1] = T.DataUtils.toHalfFloat(h[k]); }
  const tex = new T.DataTexture(data, N, N, T.RGFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  tex.onUpdate = () => { tex.source.data = { data: null, width: N, height: N }; }; // copie rendue à la mémoire une fois sur la carte graphique
  l.raccord = { tex, bord, dans, hauteur };
  return l.raccord;
}

// L'ancien décor s'efface sous le relevé. plus : jusqu'à quelle hauteur au-dessus du relevé (m).
export function creerMasque(villes, S) {
  if (!villes.length) return null;
  const U = {}; villes.forEach((l, i) => { U['uRcT' + i] = { value: l.raccord.tex }; U['uRcA' + i] = { value: new T.Vector4(l.o[0], l.o[1], l.c, l.s) }; U['uRcY' + i] = { value: l.y0 }; if (l.raccord.actif) U['uRcF' + i] = l.raccord.actif; });
  const tete = 'varying vec3 vRc;\n' + villes.map((l, i) => `uniform sampler2D uRcT${i};uniform vec4 uRcA${i};uniform float uRcY${i};${l.raccord.actif ? `uniform float uRcF${i};` : ''}\n`).join('');
  const test = plus => villes.map((l, i) => { const D_ = l.raccord.D || D; return `{vec2 q=(vRc.xz-uRcA${i}.xy)*${(1000 / S).toFixed(6)};vec2 p=vec2(q.x*uRcA${i}.z+q.y*uRcA${i}.w,-q.x*uRcA${i}.w+q.y*uRcA${i}.z);vec2 uv=(p+${D_.toFixed(1)})/${(2 * D_).toFixed(1)};
    if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec2 t=texture2D(uRcT${i},uv).rg;if(t.r<${MARGE.toFixed(2)}${l.raccord.actif ? `&&(t.g<200.||uRcF${i}>.5)` : ''}&&(vRc.y-uRcY${i})*${(1000 / S).toFixed(6)}<t.g+${plus.toFixed(2)})discard;}}\n`; }).join('');
  return (m, plus) => {
    const avant = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { avant.call(m, s, r); Object.assign(s.uniforms, U);
      s.vertexShader = 'varying vec3 vRc;\n' + s.vertexShader.replace('#include <project_vertex>', '{vec4 r_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nr_=instanceMatrix*r_;\n#endif\nvRc=(modelMatrix*r_).xyz;}\n#include <project_vertex>');
      s.fragmentShader = tete + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + test(plus)); };
    return m;
  };
}

// La bordure de jonction, en mètres du relevé puis posée sur la carte. sol : le sol du jeu sans le relevé (km).
export function jonction(l, sol, S) {
  const { bord, dans, hauteur } = l.raccord, cle = p => Math.round(p[0] * 100) + ',' + Math.round(p[2] * 100), N_ = new Map();
  for (const e of bord) for (const p of [e.a, e.b]) { const k = cle(p), n = N_.get(k) || [0, 0]; n[0] += e.nx; n[1] += e.nz; N_.set(k, n); }
  const solM = (x, z) => { const q = l.km(x, 0, z); return (sol(q[0], q[2]) - l.y0) * 1000 / S; };
  const dehors = (p, nx, nz) => { // où la bordure s'arrête : sur le sol du jeu, ou sur le bord d'en face quand le passage est étroit
    let w = .7; w = Math.min(3.7, Math.max(w, 4 * Math.abs(solM(p[0] + nx * w, p[2] + nz * w) - p[1])));
    for (let t = .08; t <= w; t += .08) if (dans(p[0] + nx * t, p[2] + nz * t)) { const x = p[0] + nx * t, z = p[2] + nz * t; return [x, hauteur(x, z), z, 0]; }
    const x = p[0] + nx * w, z = p[2] + nz * w; return [x, solM(x, z) + .004, z, 1];
  };
  const P = [], haut = (a, b, c) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) P.push(a, c, b); else P.push(a, b, c); }; // face vers le ciel
  for (const e of bord) {
    const nA = N_.get(cle(e.a)), nB = N_.get(cle(e.b)), la = Math.hypot(nA[0], nA[1]), lb = Math.hypot(nB[0], nB[1]), A = la > .3 ? [nA[0] / la, nA[1] / la] : [e.nx, e.nz], B = lb > .3 ? [nB[0] / lb, nB[1] / lb] : [e.nx, e.nz];
    const n = Math.max(1, Math.ceil(Math.hypot(e.b[0] - e.a[0], e.b[2] - e.a[2])));
    let av = null;
    for (let i = 0; i <= n; i++) { const t = i / n, p = [e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t, e.a[2] + (e.b[2] - e.a[2]) * t];
      let nx = i === 0 ? A[0] : i === n ? B[0] : e.nx, nz = i === 0 ? A[1] : i === n ? B[1] : e.nz;
      const o = dehors(p, nx, nz);
      if (av) { haut(av.p, p, av.o); haut(p, o, av.o); if (av.o[3] && o[3]) { const a = [av.o[0], av.o[1] - .3, av.o[2]], b = [o[0], o[1] - .3, o[2]]; P.push(av.o, o, a, o, b, a); } }
      av = { p, o }; }
  }
  return P; // sommets en mètres du relevé
}
