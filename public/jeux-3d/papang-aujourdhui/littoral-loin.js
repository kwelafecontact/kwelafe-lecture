// La Route du Littoral vue de loin (31 déc. 2026) : chaussées, viaduc et piles tirés du même relevé que la version détaillée (route.json), sans photo ni modèle.
// Elle prend le relais quand la version détaillée n'est pas dessinée (plus de 1,8 km), et elle est la route de la version légère, où l'on y marche et roule.
import * as T from 'three';

const PAS = 4, ENROBE = [.075, .076, .08], BETON = [.42, .41, .38], SOCLE = [.2, .19, .17];
// profil en travers, du bord gauche au bord droit : [décalage depuis le bord, hauteur], en mètres
export const PILES = { fut: [10, 7.26], embase: 11.5 };

/* Calcul pur (testé sous Node) : les faces de la route, en mètres du relevé. */
export function faces(Z) {
  const P = [], N = [], C = [], ID = [], M = [], U = [], MI = [];
  const quad = (a, b, c, d, n, k) => { // a-b au début, d-c au bout ; retourné si besoin pour regarder vers n
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = P.length / 3;
    P.push(...a, ...b, ...c, ...d); for (let t = 0; t < 4; t++) { N.push(...n); C.push(...k); }
    m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0 ? ID.push(o, o + 1, o + 2, o, o + 2, o + 3) : ID.push(o, o + 2, o + 1, o, o + 3, o + 2);
  };
  Z.routes.forEach((r, q) => {
    let av = null;
    for (let i = 0; ; i = Math.min(r.n - 1, i + PAS)) {
      const fin = i === r.n - 1;
      const [g, d] = Z.bords(r, i), w = r.voies[i] * 1.75, A = Z.chaussee(q, i, g), B = Z.chaussee(q, i, d), pont = !!r.pont[i], nx = -r.tz[i], nz = r.tx[i];
      const S = { A, B, pont, nx, nz, i, w, voies: r.voies[i], s: r.s[i] };
      if (av) {
        const a = av, b = S, haut = (p, h) => [p[0], p[1] + h, p[2]], ecart = (p, s, e, h) => [p[0] + s.nx * e, p[1] + h, p[2] + s.nz * e];
        quad(a.A, a.B, b.B, b.A, [0, 1, 0], ENROBE);
        const bas = a.pont && b.pont ? -1.1 : -9, teinte = a.pont && b.pont ? BETON : SOCLE;
        for (const [k, s] of [['A', -1], ['B', 1]]) { const n = [b.nx * s, 0, b.nz * s], m = [-n[0], 0, -n[2]];
          quad(a[k], haut(a[k], .75), haut(b[k], .75), b[k], m, BETON);            // le muret, côté route
          quad(ecart(a[k], a, .4 * s, bas), ecart(a[k], a, .4 * s, .75), ecart(b[k], b, .4 * s, .75), ecart(b[k], b, .4 * s, bas), n, bas < -2 ? teinte : BETON);
          quad(haut(a[k], .75), ecart(a[k], a, .4 * s, .75), ecart(b[k], b, .4 * s, .75), haut(b[k], .75), [0, 1, 0], BETON); }
        if (a.pont && b.pont) { // le caisson : une âme de chaque côté et le dessous
          const L = ecart(a.A, a, -.4, -1.1), L2 = ecart(b.A, b, -.4, -1.1), R = ecart(a.B, a, .4, -1.1), R2 = ecart(b.B, b, .4, -1.1), l = ecart(a.A, a, 1, -4.2), l2 = ecart(b.A, b, 1, -4.2), e = ecart(a.B, a, -4.5, -4.2), e2 = ecart(b.B, b, -4.5, -4.2);
          quad(L, l, l2, L2, [-b.nx, -.3, -b.nz], BETON); quad(R, e, e2, R2, [b.nx, -.6, b.nz], BETON); quad(l, e, e2, l2, [0, -1, 0], SOCLE); }
        // marquage : rives continues et axe T1 (3 m tous les 13 m), pour la version légère
        if (a.voies === b.voies) for (let v = 0; v <= a.voies; v++) { const off = -a.w + v * 3.5, plein = v === 0 || v === a.voies, e = plein ? .11 : .075, o = M.length / 3;
          for (const s of [a, b]) for (const t of [-e, e]) { const p = Z.chaussee(q, s.i, off + t); M.push(p[0], p[1] + .02, p[2]); U.push(plein ? .1 : (a.s + (s.s - a.s)) / 13); }
          MI.push(o, o + 1, o + 3, o, o + 3, o + 2); }
      }
      av = S; if (fin) break;
    }
  });
  const piles = []; // viaduc : fût et embase ; La Grande Chaloupe : fût seul
  for (const p of Z.ponts) for (const s of p.piles) { const c = Z.surPont(p, s); piles.push({ x: c.x, y: c.y - 4, z: c.z, yaw: Math.atan2(c.tx, c.tz), viaduc: p.genre === 'viaduc' }); }
  return { P, N, C, ID, M, U, MI, piles };
}

/* Sur la carte de l'île : l est le lieu « littoral » de littoral.js. */
export function creerLoin({ sc, l, S }) {
  const F = faces(l.Z), G = new T.Group(); G.name = 'littoral-loin';
  G.position.set(l.o[0], 0, l.o[1]); G.rotation.y = -l.th; G.scale.setScalar(S / 1000);
  // de loin, le relief n'a qu'un point tous les 100 à 400 m : la route passe un peu devant lui, sans jamais traverser un vrai cap
  const devant = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{float kD=.012*smoothstep(.25,1.5,-mvPosition.z);vec4 kP=projectionMatrix*vec4(mvPosition.xyz*(1.-kD),1.);gl_Position.z=kP.z/kP.w*gl_Position.w;}'); }; m.customProgramCacheKey = () => 'littoral-loin'; return m; };
  const geo = (p, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; };
  const g = geo(F.P, F.ID); g.setAttribute('normal', new T.Float32BufferAttribute(F.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(F.C, 3));
  G.add(new T.Mesh(g, devant(new T.MeshLambertMaterial({ vertexColors: true }))));
  const V = F.piles, beton = devant(new T.MeshLambertMaterial({ color: new T.Color(...BETON) })), m = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  const fut = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), beton, V.length), socles = V.filter(p => p.viaduc), emb = new T.InstancedMesh(new T.CylinderGeometry(PILES.embase, PILES.embase, 7.5, 20), devant(new T.MeshLambertMaterial({ color: new T.Color(.3, .29, .26) })), socles.length);
  V.forEach((p, i) => fut.setMatrixAt(i, m.compose(new T.Vector3(p.x, p.y / 2 - 2, p.z), Q.setFromAxisAngle(Y, p.yaw), new T.Vector3(PILES.fut[0], p.y + 4, PILES.fut[1]))));
  socles.forEach((p, i) => emb.setMatrixAt(i, m.makeTranslation(p.x, -.25, p.z))); G.add(fut, emb);
  if (l.leger) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 1; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 30, 1); const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping;
    const k = geo(F.M, F.MI), uv = new Float32Array(F.U.length * 2); F.U.forEach((u, i) => { uv[i * 2] = u; }); k.setAttribute('uv', new T.BufferAttribute(uv, 2));
    k.setAttribute('normal', new T.Float32BufferAttribute(F.M.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const lignes = new T.Mesh(k, new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); lignes.renderOrder = 1; G.add(lignes); l.lignes = lignes;
  }
  G.traverse(o => { o.updateMatrix(); }); sc.add(G); G.updateMatrixWorld(true);
  return G;
}

/* Le relief de l'île passe sous la route : les points de la carte (un tous les 100 m) autour de chaque bout de chaussée posé au sol descendent sous lui. */
export function degager({ ile, l, S, dansVille }) {
  const { pos, NX, NY, WK, HK } = ile, Z = l.Z; let n = 0;
  // là où le laser voit la mer, la carte de l'île avait de fausses plages grises sous le viaduc : elles s'en vont, et la mer (mer.js) prend le vrai rivage
  if (!l.leger) for (let q = 0; q < NX * NY; q++) { if (pos.getY(q) <= 0) continue; const X = pos.getX(q), Zz = pos.getZ(q); if (dansVille && dansVille(X, Zz)) continue; const [x, z] = l.loc(X, Zz), t = Z.terrain(x, z); if (t != null && t < .8) { pos.setY(q, -.03); n++; } }
  const viaduc = Z.ponts.find(p => p.genre === 'viaduc'), enMer = (x, z) => !!viaduc && viaduc.piles.some(s => { const c = Z.surPont(viaduc, s); return Math.hypot(c.x - x, c.z - z) < 75; });
  for (const r of l.Z.routes) for (let i = 0; i < r.n; i += 8) {
    const [X, y, Zz] = l.km(r.x[i], r.y[i] - (r.pont[i] ? 6 : 1.5), r.z[i]); if (dansVille && dansVille(X, Zz)) continue;
    const a = Math.floor((X / WK + .5) * (NX - 1)), b = Math.floor((Zz / HK + .5) * (NY - 1)), h = r.pont[i] && enMer(r.x[i], r.z[i]) ? -.03 : Math.max(0, y);
    for (let j = b; j <= b + 1; j++) for (let k = a; k <= a + 1; k++) { const q = j * NX + k; if (pos.getY(q) > h) { pos.setY(q, h); n++; } }
  }
  if (n) pos.needsUpdate = true; return n;
}
