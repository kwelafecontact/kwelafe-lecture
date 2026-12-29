// Papang : les routes sous terre (29 décembre 2026, demande de KWélafé : « plusieurs tunnels ne sont pas ouverts »).
// pack.py laisse de côté tout ce que la BD TOPO dit « sous le sol » : à la place des tunnels il n'y avait qu'un talus. Leur tracé, leur largeur et leur altitude
// viennent de la BD TOPO (outils/papang-aujourdhui/souterrains.py → souterrains.json, IGN, Licence Ouverte 2.0) ; leur profil est calculé avec les rues (chaussees.js).
// Supposé, l'IGN ne le dit pas : la hauteur libre, la forme de la voûte, le dessin des têtes et l'éclairage. ?tunnels=0 les referme.
import * as T from 'three';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, NB = 8;
/** Prises d'air du terrain : boîtes [ax, az, bx, bz, demi-largeur, plafond a, plafond b] ; le terrain n'y est pas dessiné. Les huit plus proches de l'œil partent à la carte graphique. */
const BOITES = [];
/** Uniformes partagés par toutes les matières de la ville : prises d'air du terrain, et phares du véhicule du joueur (panneaux réfléchissants). */
export const UNIF = { uPhP: { value: new T.Vector4() }, uPhD: { value: new T.Vector3(0, 0, 1) }, uTn: { value: 0 }, uTa: { value: Array.from({ length: NB }, () => new T.Vector4()) }, uTb: { value: Array.from({ length: NB }, () => new T.Vector4()) } };
/** Film rétroréfléchissant : la nuit, un panneau renvoie la lumière des phares vers celui qui les porte ; il s'éclaire quand on l'approche et s'éteint hors du faisceau. */
export const GLSL_RETRO = 'uniform vec4 uPhP;uniform vec3 uPhD;float kwRetro(vec3 P){if(uPhP.w<.02)return 0.;vec3 v=P-uPhP.xyz;float d=max(length(v),1e-6),c=dot(v/d,uPhD);return uPhP.w*smoothstep(.80,.965,c)*(1.-smoothstep(.09,.19,d))*(.45+.55*smoothstep(.12,.03,d));}\n';
export const GLSL_T = `uniform int uTn;uniform vec4 uTa[${NB}],uTb[${NB}];\n`;
export const GLSL_C = `for(int i=0;i<${NB};i++){if(i>=uTn)break;vec2 d=uTa[i].zw-uTa[i].xy,p=vPw.xz-uTa[i].xy;float l=dot(d,d),t=dot(p,d)/l;if(t>=0.&&t<=1.&&abs(p.x*d.y-p.y*d.x)<uTb[i].x*sqrt(l)&&vPw.y<mix(uTb[i].y,uTb[i].z,t))discard;}\n`;
const der = { x: 1e9, z: 1e9 };
export function majSouterrains(p) { if (!BOITES.length || Math.abs(p.x - der.x) + Math.abs(p.z - der.z) < .004) return; der.x = p.x; der.z = p.z;
  for (const b of BOITES) { const dx = b[2] - b[0], dz = b[3] - b[1], t = clamp(((p.x - b[0]) * dx + (p.z - b[1]) * dz) / (dx * dx + dz * dz || 1e-12), 0, 1); b.d = Math.hypot(b[0] + dx * t - p.x, b[1] + dz * t - p.z); }
  const L = BOITES.filter(b => b.d < 1.5).sort((a, b) => a.d - b.d).slice(0, NB); UNIF.uTn.value = L.length; L.forEach((b, i) => { UNIF.uTa.value[i].set(b[0], b[1], b[2], b[3]); UNIF.uTb.value[i].set(b[4], b[5], b[6], 0); }); }

export async function lireSouterrains(base) {
  if (typeof location !== 'undefined' && /[?&](tunnels|chaussees29)=0/.test(location.search)) return [];
  const J = await fetch(base + 'souterrains.json').then(r => r.ok ? r.json() : null).catch(() => null); if (!J) return [];
  return J.t.map(q => { const r = { t: q.t, im: q.im, pos: -1, f: q.f, w: q.w / 1000, ht: q.h, nom: -1, titre: q.n || '', X: [], Z: [], Y: [], S: [0] }; for (let i = 0; i < q.p.length; i += 3) { r.X.push(q.p[i]); r.Z.push(q.p[i + 1]); r.Y.push(q.p[i + 2] / 1000); if (i) r.S.push(r.S[r.S.length - 1] + Math.hypot(r.X[i / 3] - r.X[i / 3 - 1], r.Z[i / 3] - r.Z[i / 3 - 1])); } r.L = r.S[r.S.length - 1]; return r; });
}

/** TU : tunnels avec leur hauteur définitive ; solNu : le relief ; sol : le sol des rues ; mat : la matière des ponts (éclairée par le soleil). */
export function creerSouterrains({ sc, TU, solNu, sol, mat }) {
  const KM = .001, L = TU.map(r => { const n = r.X.length, tx = [], tz = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = r.X[b] - r.X[a], dz = r.Z[b] - r.Z[a], l = Math.hypot(dx, dz) || 1; tx.push(dx / l); tz.push(dz / l); }
    const h = r.w / 2 + (r.t < 5 ? .0008 : .0003), ht = (r.ht || 4.3) * KM; return { r, n, tx, tz, h, ht, voute: r.t === 2 && r.L > .14, x0: Math.min(...r.X) - .012, x1: Math.max(...r.X) + .012, z0: Math.min(...r.Z) - .012, z1: Math.max(...r.Z) + .012, tr: [] }; });
  /** hauteur (km) du sol d'un tunnel sous le point, si l'on est à son niveau (y en km) ; null sinon */
  function sousTerre(x, z, y, marge = 0) { if (y == null) return null; for (const q of L) { if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; const { r, n } = q; let bd = 1e9, by = 0;
      for (let i = 1; i < n; i++) { const ax = r.X[i - 1], az = r.Z[i - 1], dx = r.X[i] - ax, dz = r.Z[i] - az, l2 = dx * dx + dz * dz || 1e-14, t0 = ((x - ax) * dx + (z - az) * dz) / l2, l = Math.sqrt(l2); if ((i === 1 && t0 * l < -.0003 || i === n - 1 && (t0 - 1) * l > .0003) && Math.abs(t0) * l < .03) { bd = 1e9; break; } /* devant une bouche : on est encore dehors */ const t = clamp(t0, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; by = r.Y[i - 1] + (r.Y[i] - r.Y[i - 1]) * t; } }
      if (bd < q.h + marge && y < by + q.ht - .0003 && y > by - .004) { sousTerre.plafond = by + q.ht; return by; } } return null; }
  /** la tranchée devant une tête : la chaussée y passe sous le terrain d'origine */
  function tranchee(x, z) { for (const q of L) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) for (const [a, b, c, d, h] of q.tr) { const dx = c - a, dz = d - b, l2 = dx * dx + dz * dz || 1e-14, l = Math.sqrt(l2), t = ((x - a) * dx + (z - b) * dz) / l; if (t > -.0015 && t < l && Math.abs((x - a) * dz - (z - b) * dx) < (h + .001) * l) return true; } return false; }
  /** les deux parois, en segments [ax, az, bx, bz, plafond, sol], à moins de `m` km du point */
  function parois(x, z, m, y) { const O = []; for (const q of L) { if (x < q.x0 - m || x > q.x1 + m || z < q.z0 - m || z > q.z1 + m) continue; const { r } = q; for (let i = 1; i < q.n; i++) { if (Math.hypot((r.X[i] + r.X[i - 1]) / 2 - x, (r.Z[i] + r.Z[i - 1]) / 2 - z) > m + .004 || y > r.Y[i] + q.ht || y < r.Y[i] - .004) continue; for (const s of [-1, 1]) { const p = j => [r.X[j] - q.tz[j] * s * q.h, r.Z[j] + q.tx[j] * s * q.h], a = p(i - 1), b = p(i); O.push([a[0], a[1], b[0], b[1], r.Y[i] + q.ht, r.Y[i]]); } } } return O; }
  // ---------- dessin
  const groupe = new T.Group(); groupe.name = 'souterrains'; const mDedans = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); let tri = 0;
  const maille = () => { const P = [], C = [], I = []; let n = 0; const v = (x, y, z, c) => { P.push(x, y, z); C.push(c[0], c[1], c[2]); return n++; }; return { v, q(a, b, c, d) { I.push(a, b, c, a, c, d); }, t(a, b, c) { I.push(a, b, c); }, fin(m, o) { if (!n) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.map((p, i) => p - o[i % 3]), 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const M = new T.Mesh(g, m); M.position.set(...o); tri += I.length / 3; groupe.add(M); return M; } }; };
  const BET = [.46, .45, .42], BET2 = [.36, .355, .33];
  for (const q of L) { const { r, n, h, ht, voute } = q, A = maille(), B = maille(), o = [r.X[0], r.Y[0], r.Z[0]], S = r.S, Lg = r.L;
    const pt = (i, f, dy) => [r.X[i] - q.tz[i] * f, r.Y[i] + dy, r.Z[i] + q.tx[i] * f];
    // tous les 2 m : la lumière des lampes et celle du jour qui entre par les bouches
    const X2 = [], pas = .002; for (let s = 0; s <= Lg + 1e-9; s += Lg / Math.max(1, Math.ceil(Lg / pas))) X2.push(Math.min(s, Lg));
    const ou = s => { let i = 1; while (i < n - 1 && S[i] < s) i++; return [i, clamp((s - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1)]; }, lieu = (s, f, dy) => { const [i, t] = ou(s), a = pt(i - 1, f, dy), b = pt(i, f, dy); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    const lum = s => { const d = Math.min(s, Lg - s) * 1000; return .30 + .62 * Math.exp(-d / 7) + .10 * (.5 + .5 * Math.cos(s * 1000 / 9 * 6.283)); }, col = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    const mur = voute ? ht * .52 : ht, prof = []; // demi-coupe : du pied droit à la voûte
    for (const s of [-1, 1]) { prof.push([[s * h, 0], [s * h, .001], [.52, .50, .46]], [[s * h, .001], [s * h, mur], [.78, .77, .72]]); }
    if (voute) { const m = 10; for (let k = 0; k < m; k++) { const a = Math.PI * k / m, b = Math.PI * (k + 1) / m; prof.push([[-Math.cos(a) * h, mur + Math.sin(a) * (ht - mur)], [-Math.cos(b) * h, mur + Math.sin(b) * (ht - mur)], [.50, .49, .46]]); } } else prof.push([[-h, ht], [h, ht], [.40, .39, .37]]);
    prof.push([[-h, .00010], [h, .00010], [.085, .086, .09]]); // la dalle sous la chaussée, trottoirs de service compris
    const larg = r.w / 2, li = [.80, .80, .76]; prof.push([[-larg, .00016], [larg, .00016], [.105, .106, .11]]);
    if (r.t < 5) for (const s of [-1, 1]) prof.push([[s * (larg - .00030), .00018], [s * (larg - .00018), .00018], li]);
    for (const [a, b, c] of prof) { let av = null; for (const s of X2) { const k = lum(s), p = lieu(s, a[0], a[1]), w = lieu(s, b[0], b[1]), l = [A.v(...p, col(c, k)), A.v(...w, col(c, k))]; if (av) A.q(av[0], l[0], l[1], av[1]); av = l; } }
    // ligne d'axe : pointillés de 3 m tous les 13 m (T1), si la chaussée porte deux voies
    if (r.t < 5 && r.w >= .0052) for (let s = .004; s + .003 < Lg; s += .013) { const k = lum(s), a = [-.00006, .00006].map(f => A.v(...lieu(s, f, .00018), col(li, k))), b = [-.00006, .00006].map(f => A.v(...lieu(s + .003, f, .00018), col(li, k))); A.q(a[0], b[0], b[1], a[1]); }
    // lampes
    if (Lg > .02) for (let s = .0045; s < Lg - .002; s += .009) for (const f of [-h * .55, h * .55]) { const dy = voute ? mur + Math.sqrt(1 - .3025) * (ht - mur) - .00012 : ht - .00008, a = [-.00011, .00011].map(e => A.v(...lieu(s, f + e, dy), [1, .95, .82])), b = [-.00011, .00011].map(e => A.v(...lieu(s + .0013, f + e, dy), [1, .95, .82])); A.q(a[0], b[0], b[1], a[1]); }
    // dalle de couverture et flancs, là où le terrain ne couvre pas l'ouvrage
    let run = null; const dehors = X2.map(s => { const p = lieu(s, 0, 0); let g = 1e9; for (const f of [-h - .0005, 0, h + .0005]) { const w = lieu(s, f, 0); g = Math.min(g, solNu(w[0], w[2])); } return g < p[1] + ht + .0006; });
    { let av = null; X2.forEach((s, i) => { if (!(dehors[i] || dehors[i - 1] || dehors[i + 1])) { av = null; return; } const e = ht + .0005, H = h + .0004, l = [B.v(...lieu(s, -H, -.0005), BET2), B.v(...lieu(s, -H, e), BET2), B.v(...lieu(s, H, e), BET), B.v(...lieu(s, H, -.0005), BET2), B.v(...lieu(s, -H, e), BET)]; if (av) { B.q(av[0], l[0], l[1], av[1]); B.q(av[4], l[4], l[2], av[2]); B.q(av[2], l[2], l[3], av[3]); } av = l; }); }
    // le terrain qui passe dans l'ouvrage n'est pas dessiné
    X2.forEach((s, i) => { const oui = dehors[i] || s < .003 || s > Lg - .003; if (oui && run == null) run = s; const fin = run != null && (!oui || i === X2.length - 1 || s - run > .04); if (fin) { const a = lieu(run, 0, ht + .00045), b = lieu(s, 0, ht + .00045); if (s > run) BOITES.push([a[0], a[2], b[0], b[2], h + .0002, a[1], b[1]]); run = oui ? s : null; } });
    // les deux têtes, et la tranchée qui y mène
    for (const b of [0, 1]) { const i = b ? n - 1 : 0, sg = b ? 1 : -1, tx = q.tx[i] * sg, tz = q.tz[i] * sg, x = r.X[i], z = r.Z[i], y = r.Y[i], P = (f, dy, av = .00006) => [x - tz * f + tx * av, y + dy, z + tx * f + tz * av];
      const H = h + .0009; let haut = ht + .0009; for (const f of [-h, 0, h]) for (const e of [0, -.0012]) { const p = P(f, 0, e); haut = Math.max(haut, Math.min(ht + .009, solNu(p[0], p[2]) - y + .0004)); }
      const bas = -.0006, F = (f, d, c = BET) => B.v(...P(f, d), c); for (const s of [-1, 1]) B.q(F(s * H, bas), F(s * h, bas), F(s * h, haut), F(s * H, haut)); // piédroits
      if (voute) { const m = 10; for (let k = 0; k < m; k++) { const a = Math.PI * k / m, c = Math.PI * (k + 1) / m, u = -Math.cos(a) * h, w = -Math.cos(c) * h; B.q(F(u, mur + Math.sin(a) * (ht - mur)), F(w, mur + Math.sin(c) * (ht - mur)), F(w, haut), F(u, haut)); } } else B.q(F(-h, ht), F(h, ht), F(h, haut), F(-h, haut));
      const C = f => B.v(...P(f, haut), BET), D = f => B.v(...P(f, haut, -.0006), BET); B.q(C(-H), C(H), D(H), D(-H)); { const a = [-H, H].map(f => B.v(...P(f, haut, -.0006), BET2)), c = [-H, H].map(f => B.v(...P(f, ht, -.0006), BET2)); B.q(a[0], a[1], c[1], c[0]); }
      // tranchée : jusqu'à 14 m devant, tant que le terrain dépasse la chaussée
      let loin = 0; const ax = d => { const u = x + tx * d, w = z + tz * d, g = sol(u, w); return [u, w, Math.abs(g - y) < .003 ? g : y]; }; for (let d = .001; d <= .014; d += .001) { const [u, w, g] = ax(d); for (const f of [-h, -h * .5, 0, h * .5, h]) if (solNu(u - tz * f, w + tx * f) > g + .00012) loin = d; }
      if (loin) { loin += .001; const e = ax(loin), he = h + .0003; BOITES.push([x - tx * .0005, z - tz * .0005, e[0], e[1], he, 9, 9]); q.tr.push([x, z, e[0], e[1], he]);
        for (const s of [-1, 0, 1]) { let av = null; for (let d = 0; d <= loin + 1e-9; d += loin / 8) { const [u, w, g0] = d ? ax(d) : [x, z, y]; let l; if (!s) l = [B.v(u + tz * he, g0 - .00004, w - tx * he, [.11, .11, .11]), B.v(u - tz * he, g0 - .00004, w + tx * he, [.11, .11, .11])]; else { const px = u - tz * s * he, pz = w + tx * s * he, t = Math.max(g0 + .0001, Math.min(g0 + ht + .008, solNu(px, pz) + .00025)), k = .00025 * s; l = [B.v(px, g0 - .0004, pz, BET2), B.v(px, t, pz, BET2), B.v(px - tz * k, t, pz + tx * k, BET), B.v(px - tz * k, g0 - .0004, pz + tx * k, BET2)]; }
            if (av) { B.q(av[0], l[0], l[1], av[1]); if (s) { B.q(av[1], l[1], l[2], av[2]); B.q(av[2], l[2], l[3], av[3]); } } av = l; } } } }
    q.dedans = A.fin(mDedans, o); const M = B.fin(mat, o); if (M) M.castShadow = M.receiveShadow = true; }
  sc.add(groupe); der.x = 1e9;
  return { L, sousTerre, tranchee, parois, groupe, boites: BOITES, triangles: () => tri, get plafond() { return sousTerre.plafond; } };
}
