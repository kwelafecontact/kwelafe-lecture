// Papang : dos-d'âne, plateaux, coussins, bandes rugueuses et canaux d'eaux pluviales (29 décembre 2026, demandes de KWélafé).
// Ralentisseurs : place d'après OpenStreetMap (© les contributeurs d'OpenStreetMap, ODbL) ; forme d'après le décret n° 94-447 et la norme NF P 98-300
// (dos-d'âne : 4 m de long, 10 cm de haut). Canaux : aucune donnée publique ne dit où ils sont ; ils sont posés par règle, au pied des versants, là où l'eau
// arrive sur la route. Supposé, à dire. ?ralentisseurs=0 et ?canaux=0 les retirent.
import * as T from 'three';
import { cases } from './cases.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, non = q => typeof location !== 'undefined' && new RegExp('[?&]' + q + '=0').test(location.search);
const FORME = { dos: { L: 4, h: .10 }, plateau: { L: 9, h: .10, r: 1.4 }, coussin: { L: 3.2, h: .06, r: .7 }, bandes: { L: 11, h: .013 } };
/** hauteur (m) d'un ralentisseur à s mètres de son milieu, c mètres de l'axe de la rue */
export function profilRalentisseur(g, s, c = 0, hw = 3) { const F = FORME[g], a = Math.abs(s), d = F.L / 2; if (a >= d) return 0;
  if (g === 'dos') return F.h * .5 * (1 + Math.cos(Math.PI * s / d));
  if (g === 'bandes') { const q = ((s + d) % 1 + 1) % 1; return Math.abs(s % 5.5) > 4.4 ? 0 : q < .16 ? F.h * Math.sin(Math.PI * q / .16) : 0; }
  let k = clamp((d - a) / F.r, 0, 1); k = k * k * (3 - 2 * k); if (g === 'coussin') { const v = hw > 2.4 ? hw / 2 : 0, e = .9 - Math.abs(Math.abs(c) - v); k = Math.min(k, clamp(e / .3, 0, 1)); } return F.h * k; }

export async function lireRalentisseurs(base) { if (non('ralentisseurs') || non('chaussees29')) return []; const J = await fetch(base + 'ralentisseurs.json').then(r => r.ok ? r.json() : null).catch(() => null); return J ? J.r : []; }

/** Chaque ralentisseur trouve sa rue : la chaussée la plus proche, à moins de 9 m. BORDS : axes et hauteurs des chaussées (chaussees.js), par dalle. */
export function poserRalentisseurs(liste, BORDS) {
  const G = new Map(), cle = (x, z) => Math.floor(x / .02) * 65536 + Math.floor(z / .02), L = [];
  for (const [k, B] of BORDS) for (const b of B) { if (b.r.t >= 5) continue; for (let q = 1; q < b.n; q++) { const c = cle(b.X[q], b.Z[q]); (G.get(c) || G.set(c, []).get(c)).push([b, q, k]); } }
  for (const [g, x, z] of liste) { let m = null; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [b, q, k] of G.get(cle(x, z) + a * 65536 + c) || []) { const ax = b.X[q - 1], az = b.Z[q - 1], dx = b.X[q] - ax, dz = b.Z[q] - az, l2 = dx * dx + dz * dz || 1e-14, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < .009 && (!m || d < m.d)) { const l = Math.sqrt(l2); m = { d, g, k, b, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l, hw: b.r.w * 500, y: b.Y[q - 1] + (b.Y[q] - b.Y[q - 1]) * t }; } }
    if (!m || L.some(o => Math.hypot(o.x - m.x, o.z - m.z) < .012)) continue; m.R = Math.hypot(FORME[g].L / 2, m.hw) / 1000; L.push(m); }
  const CA = cases(); L.forEach((o, i) => { for (let a = Math.floor((o.x - o.R) / .02); a <= Math.floor((o.x + o.R) / .02); a++) for (let b = Math.floor((o.z - o.R) / .02); b <= Math.floor((o.z + o.R) / .02); b++) CA.ajouter(a * 65536 + b, i); }); const C = CA.finir();
  /** surépaisseur (km) sous une roue */
  function bosse(x, z) { const q = C.chercher(cle(x, z)); if (q < 0) return 0; let h = 0; for (let k = C.D[q]; k < C.D[q + 1]; k++) { const o = L[C.L[k]], dx = (x - o.x) * 1000, dz = (z - o.z) * 1000, s = dx * o.tx + dz * o.tz, c = -dx * o.tz + dz * o.tx; if (Math.abs(c) > o.hw) continue; h = Math.max(h, profilRalentisseur(o.g, s, c, o.hw) * clamp((o.hw - Math.abs(c)) / .25, 0, 1)); } return h / 1000; }
  const BL = [.72, .72, .69], EN = [.092, .091, .088], RO = [.30, .13, .10];
  /** dessine ceux de la dalle k dans la géométrie des ponts (v : point, q4 : quadrilatère) ; sol(x, z) : la chaussée, en km */
  function dessiner(k, v, q4, sol) { for (const o of L) { if (o.k !== k) continue; const F = FORME[o.g], d = F.L / 2, W = o.hw - .12, P = (s, c, e = .00021) => { const x = o.x + (o.tx * s - o.tz * c) / 1000, z = o.z + (o.tz * s + o.tx * c) / 1000; return [x, sol(x, z) + profilRalentisseur(o.g, s, c, o.hw) / 1000 + e, z]; };
      const bande = (s0, s1, c0, c1, ns, nc, col, e) => { for (let i = 0; i < ns; i++) for (let j = 0; j < nc; j++) { const a = s0 + (s1 - s0) * i / ns, b = s0 + (s1 - s0) * (i + 1) / ns, c = c0 + (c1 - c0) * j / nc, f = c0 + (c1 - c0) * (j + 1) / nc; q4(v(...P(a, c, e), col), v(...P(a, f, e), col), v(...P(b, f, e), col), v(...P(b, c, e), col)); } };
      if (o.g === 'bandes') { for (let s = -d + .08; s < d; s += 1) if (profilRalentisseur('bandes', s) > 0) bande(s - .08, s + .08, -W, W, 1, 4, BL, .00022); continue; }
      if (o.g === 'coussin') { const u = o.hw > 2.4 ? o.hw / 2 : 0; for (const m of u ? [-u, u] : [0]) { bande(-d, d, m - .9, m + .9, 12, 6, RO, .00021); for (const g of [-1, 1]) dent(g, m); } continue; }
      bande(-d, d, -W, W, o.g === 'dos' ? 14 : 18, 4, o.g === 'plateau' ? RO : EN, .00021);
      // les dents blanches de la rampe montante, trois par voie, pointe vers le haut du ralentisseur
      const n = Math.max(2, Math.round(W * 2 / 1.1)); for (const g of [-1, 1]) for (let i = 0; i < n; i++) { const c = -W + (i + .5) * 2 * W / n; if (o.hw > 2.4 && !(o.b.r.f & 3) && Math.sign(c || 1) !== g) continue; dent(g, c); }
      function dent(g, c) { const a = -g * (d - .05), b = -g * (d - (F.r ? F.r : 1.5)), m = 4; for (let i = 0; i < m; i++) { const t = i / m, u = (i + 1) / m, w0 = .3 * (1 - t), w1 = .3 * (1 - u), s0 = a + (b - a) * t, s1 = a + (b - a) * u; q4(v(...P(s0, c - w0, .00024), BL), v(...P(s0, c + w0, .00024), BL), v(...P(s1, c + w1, .00024), BL), v(...P(s1, c - w1, .00024), BL)); } } } }
  return { L, bosse, dessiner };
}

/* ---------- canaux d'eaux pluviales : un canal de béton de 50 cm de large et 40 cm de creux, avec ses deux rives.
   Le terrain a un point tous les 6 m, on ne peut pas y creuser 50 cm : la bande est à plat, et la matière calcule pour chaque point de l'image ce que l'œil
   verrait dans le creux (paroi, fond, filet d'eau). Le creux est donc juste sous tous les angles, sans rien retirer au terrain ni piéger une roue. */
export const CANAL = { large: .00086, creux: .4, demi: .25 };
export function matiereCanal(air, bru) { const m = new T.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: T.DoubleSide });
  m.userData.u = { uBr: { value: bru } }; // sans elle, l'emplacement 0 est celui de la carte d'ombres et rien ne se dessine
  return air(m, 'canal', { tete: 'attribute vec4 aC;varying vec4 vC4;\n', corps: 'vC4=aC;' }, { tete: 'varying vec4 vC4;uniform sampler2D uBr;uniform float uMou;\n', couleur: `{vec3 w=vPw-cameraPosition;float a=dot(w.xz,vC4.yz),d=max(-w.y,1e-6),u=vC4.x,s=vC4.w;const float D=${CANAL.creux.toFixed(2)},B=${CANAL.demi.toFixed(2)};
    float n=texture2D(uBr,vec2(u,s)*.31).r,n2=texture2D(uBr,vec2(s*.045,u)).g;vec3 be=vec3(.47,.46,.42)*(.82+.30*n)*(.86+.22*n2);float joint=smoothstep(.985,1.,abs(fract(s/2.)*2.-1.));be*=1.-.45*joint;
    if(abs(u)<B){float k=a/d,q=u+k*D;if(abs(q)<B){float c=1.-abs(q)/B;vec3 fo=be*mix(.40,.62,c);float eau=smoothstep(.10,.02,abs(q-.03*sin(s*.7))-.03-.10*uMou);fo=mix(fo,vec3(.05,.065,.06),eau*(.45+.4*uMou));be=mix(fo,vec3(.10,.13,.05),smoothstep(.62,.8,n)*.55);}else{float h=(sign(k)*B-u)/(abs(k)<1e-4?1e-4:k);float p=clamp(h/D,0.,1.);be*=mix(.80,.36,p)*mix(vec3(1.),vec3(.80,.90,.72),p);}}
    else be*=smoothstep(B,B+.025,abs(u))*.12+.98;diffuseColor.rgb=be;}` }); }

/** BORDS : chaussées par dalle ; solNu : le relief ; surface : les chaussées ; toitEn : hauteur d'un bâtiment ; libre(b) : la rue peut-elle porter un canal */
export function creerCanaux({ BORDS, solNu, surface, toitEn, trottoir }) { if (non('canaux') || non('chaussees29')) return null; const L = new Map(); let km = 0; const e = CANAL.large / 2;
  for (const [k, B] of BORDS) for (const b of B) { const r = b.r; if (r.t > 3 || r.im > 5 || r.w < .0035 || trottoir(r) || b.n < 12) continue;
    for (const sg of [-1, 1]) { const f = r.w / 2 + .00012 + e, P = []; for (let q = 0; q < b.n; q++) { const a = Math.max(0, q - 1), c = Math.min(b.n - 1, q + 1); let tx = b.X[c] - b.X[a], tz = b.Z[c] - b.Z[a]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const nx = -tz * sg, nz = tx * sg, x = b.X[q] + nx * f, z = b.Z[q] + nz * f, y = b.Y[q] + b.D[q] * sg * f;
        // au pied du versant : le terrain monte au-delà du bord ; ni carrefour, ni entrée de bâtiment, ni remblai
        const g1 = solNu(b.X[q] + nx * (f + .009), b.Z[q] + nz * (f + .009)), autre = surface(b.X[q] + nx * (f + .0011), b.Z[q] + nz * (f + .0011)); P.push({ x, z, y: Math.max(y - .00002, solNu(x, z)) + .00006, nx, nz, ok: !(b.fx && b.fx[q]) && g1 - y > .0009 && autre < 0 && solNu(x, z) - y > -.00025 && solNu(x, z) - y < .0003 && !(toitEn(b.X[q] + nx * (f + .0012), b.Z[q] + nz * (f + .0012)) > 0) }); }
      // continu : on comble les trous de moins de 12 m sans carrefour, on oublie les bouts de moins de 24 m
      let i = 0; while (i < P.length) { if (!P[i].ok) { i++; continue; } let j = i, t = i; while (j + 1 < P.length && (P[j + 1].ok || j + 1 - t < 5)) { j++; if (P[j].ok) t = j; } j = t; if (j - i >= 12) { const R = P.slice(i, j + 1); (L.get(k) || L.set(k, []).get(k)).push(R); km += (R.length - 1) * .002; } i = j + 1; } } }
  function geo(k, ox, oz) { const S = L.get(k); if (!S) return null; const P = [], N = [], C = [], I = []; let n = 0; for (const R of S) { let s = 0; R.forEach((p, q) => { if (q) s += Math.hypot(p.x - R[q - 1].x, p.z - R[q - 1].z) * 1000; for (const u of [-1, 1]) { P.push(p.x + p.nx * u * e - ox, p.y, p.z + p.nz * u * e - oz); N.push(0, 1, 0); C.push(u * e * 1000, p.nx * 1, p.nz * 1, s); n++; } if (q) I.push(n - 4, n - 3, n - 1, n - 4, n - 1, n - 2); }); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('aC', new T.Float32BufferAttribute(C, 4)); G.setIndex(I); G.computeBoundingSphere(); return G; }
  return { geo, L, get km() { return km; } };
}
