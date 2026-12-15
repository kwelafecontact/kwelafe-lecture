/* KwMoteur Systèmes : physique, animation, déplacement. Module autonome, aucun moteur modifié. */
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.KwMoteur = Object.assign(root.KwMoteur || {}, m); })(this, function () {
  /* ---------- Physique : sphères et boîtes alignées, pas fixe, grille de voisinage ---------- */
  function Monde(opt) {
    opt = opt || {};
    const m = { g: opt.g == null ? -9.8 : opt.g, sol: opt.sol == null ? 0 : opt.sol, corps: [], pas: 1 / 120, reste: 0, limites: opt.limites || null, nCollisions: 0 };
    m.ajouter = function (c) {
      const b = Object.assign({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, r: .5, masse: 1, rebond: .45, frott: .985, fixe: false, forme: 'sphere', demi: [.5, .5, .5] }, c);
      b.inv = b.fixe ? 0 : 1 / b.masse; b.id = m.corps.length; m.corps.push(b); return b;
    };
    function rayon(b) { return b.forme === 'boite' ? Math.max(b.demi[0], b.demi[1], b.demi[2]) : b.r; }
    function pas(dt) {
      const C = m.corps, n = C.length;
      for (let i = 0; i < n; i++) { const b = C[i]; if (b.fixe) continue; b.vy += m.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const bas = b.forme === 'boite' ? b.demi[1] : b.r;
        if (b.y < m.sol + bas) { b.y = m.sol + bas; if (b.vy < 0) b.vy = -b.vy * b.rebond; if (Math.abs(b.vy) < .25) b.vy = 0; const f = Math.pow(b.frott, dt * 120); b.vx *= f; b.vz *= f; }
        if (m.limites) { const L = m.limites; if (b.x < L.x0) { b.x = L.x0; b.vx = Math.abs(b.vx) * b.rebond; } if (b.x > L.x1) { b.x = L.x1; b.vx = -Math.abs(b.vx) * b.rebond; } if (b.z < L.z0) { b.z = L.z0; b.vz = Math.abs(b.vz) * b.rebond; } if (b.z > L.z1) { b.z = L.z1; b.vz = -Math.abs(b.vz) * b.rebond; } } }
      /* grille spatiale : évite le test de toutes les paires */
      const cel = 2, G = new Map();
      for (let i = 0; i < n; i++) { const b = C[i], k = Math.floor(b.x / cel) + ',' + Math.floor(b.z / cel); let a = G.get(k); if (!a) G.set(k, a = []); a.push(i); }
      for (let i = 0; i < n; i++) { const a = C[i], cx = Math.floor(a.x / cel), cz = Math.floor(a.z / cel);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = G.get((cx + dx) + ',' + (cz + dz)); if (!l) continue;
          for (const j of l) { if (j <= i) continue; const b = C[j]; if (a.inv + b.inv === 0) continue;
            const ra = rayon(a), rb = rayon(b), ddx = b.x - a.x, ddy = b.y - a.y, ddz = b.z - a.z, d2 = ddx * ddx + ddy * ddy + ddz * ddz, rr = ra + rb;
            if (d2 >= rr * rr || d2 === 0) continue;
            const d = Math.sqrt(d2), nx = ddx / d, ny = ddy / d, nz = ddz / d, pen = rr - d, s = a.inv + b.inv;
            a.x -= nx * pen * a.inv / s; a.y -= ny * pen * a.inv / s; a.z -= nz * pen * a.inv / s; b.x += nx * pen * b.inv / s; b.y += ny * pen * b.inv / s; b.z += nz * pen * b.inv / s;
            const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
            if (vn < 0) { const e = Math.min(a.rebond, b.rebond), jn = -(1 + e) * vn / s; a.vx -= jn * nx * a.inv; a.vy -= jn * ny * a.inv; a.vz -= jn * nz * a.inv; b.vx += jn * nx * b.inv; b.vy += jn * ny * b.inv; b.vz += jn * nz * b.inv; m.nCollisions++; } } } }
    }
    m.maj = function (dt) { m.reste += Math.min(dt, .1); while (m.reste >= m.pas) { pas(m.pas); m.reste -= m.pas; } };
    m.energie = function () { let e = 0; for (const b of m.corps) { if (b.fixe) continue; e += .5 * b.masse * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) + b.masse * -m.g * (b.y - m.sol); } return e; };
    return m;
  }


  /* ---------- Physique rigide : boîtes qui tournent et s'empilent, sphères ----------
     Impulsions séquentielles avec accumulation d'impulsion entre les pas (démarrage à chaud), frottement, rebond.
     Contacts boîte-boîte par sommets dans l'autre boîte (les contacts arête contre arête ne sont pas détectés). */
  const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]) };
  const Q = { mul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
    norm(q) { const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / n, q[1] / n, q[2] / n, q[3] / n]; },
    mat(q) { const [x, y, z, w] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]; },
    euler(ex, ey, ez) { const c = (a) => Math.cos(a / 2), s = (a) => Math.sin(a / 2); const qx = [s(ex), 0, 0, c(ex)], qy = [0, s(ey), 0, c(ey)], qz = [0, 0, s(ez), c(ez)]; return Q.norm(Q.mul(Q.mul(qy, qx), qz)); } };
  const M3 = { vec: (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]], tvec: (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]] };
  function MondeRigide(opt) {
    opt = opt || {};
    const m = { g: opt.g == null ? -9.8 : opt.g, sol: opt.sol || 0, corps: [], pas: 1 / 120, reste: 0, iter: opt.iter || 12, contacts: 0, cache: new Map(), mu: .6 };
    m.ajouter = function (c) {
      const b = Object.assign({ forme: 'boite', demi: [.5, .5, .5], r: .5, masse: 1, p: [0, 1, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], rebond: .2, frott: .6, fixe: false }, c);
      b.id = m.corps.length; b.inv = b.fixe ? 0 : 1 / b.masse; let I;
      if (b.forme === 'sphere') { const i = .4 * b.masse * b.r * b.r; I = [i, i, i]; } else { const [x, y, z] = b.demi.map(d => 2 * d), k = b.masse / 12; I = [k * (y * y + z * z), k * (x * x + z * z), k * (x * x + y * y)]; }
      b.invIloc = b.fixe ? [0, 0, 0] : I.map(i => 1 / i); m.corps.push(b); return b; };
    const R = b => Q.mat(b.q);
    function invI(b) { const M = R(b), d = b.invIloc; const T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T[i][j] = M[i][0] * d[0] * M[j][0] + M[i][1] * d[1] * M[j][1] + M[i][2] * d[2] * M[j][2]; return T; }
    function coins(b) { const M = R(b), [hx, hy, hz] = b.demi, o = []; for (let i = 0; i < 8; i++) { const l = [(i & 1 ? 1 : -1) * hx, (i & 2 ? 1 : -1) * hy, (i & 4 ? 1 : -1) * hz]; o.push(V.add(b.p, M3.vec(M, l))); } return o; }
    function bas(b) { return b.forme === 'sphere' ? b.r : Math.hypot(b.demi[0], b.demi[1], b.demi[2]); }
    function dansBoite(B, pt, depuis) { const M = R(B), l = M3.tvec(M, V.sub(pt, B.p)), lc = M3.tvec(M, V.sub(depuis, B.p)), h = B.demi, eps = .015;
      if (Math.abs(l[0]) > h[0] + eps || Math.abs(l[1]) > h[1] + eps || Math.abs(l[2]) > h[2] + eps) return null;
      let k = 0, best = Math.abs(lc[0]) / h[0]; for (let i = 1; i < 3; i++) { const r = Math.abs(lc[i]) / h[i]; if (r > best) { best = r; k = i; } }
      const depth = h[k] - Math.abs(l[k]); if (depth <= 0) return null; const n = [0, 0, 0]; n[k] = lc[k] >= 0 ? 1 : -1; return { n: M3.vec(M, n), depth }; }
    function generer() {
      const C = [], B = m.corps;
      for (const a of B) { if (a.forme === 'sphere') { const d = m.sol - (a.p[1] - a.r); if (d > 0) C.push({ a, b: null, pt: [a.p[0], m.sol, a.p[2]], n: [0, -1, 0], depth: d, key: a.id + ':g' }); }
        else { const cs = coins(a); cs.forEach((c, k) => { if (c[1] < m.sol) C.push({ a, b: null, pt: c, n: [0, -1, 0], depth: m.sol - c[1], key: a.id + ':g:' + k }); }); } }
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.inv + b.inv === 0) continue; if (V.len(V.sub(a.p, b.p)) > bas(a) + bas(b)) continue;
        if (a.forme === 'sphere' && b.forme === 'sphere') { const d = V.sub(b.p, a.p), l = V.len(d), rr = a.r + b.r; if (l < rr && l > 1e-9) C.push({ a, b, pt: V.add(a.p, V.mul(d, a.r / l)), n: V.mul(d, 1 / l), depth: rr - l, key: a.id + ':' + b.id + ':s' }); continue; }
        if (a.forme === 'sphere' || b.forme === 'sphere') { const S = a.forme === 'sphere' ? a : b, X = a.forme === 'sphere' ? b : a, M = R(X), l = M3.tvec(M, V.sub(S.p, X.p)), h = X.demi, c = [Math.max(-h[0], Math.min(h[0], l[0])), Math.max(-h[1], Math.min(h[1], l[1])), Math.max(-h[2], Math.min(h[2], l[2]))], dl = V.sub(l, c), dd = V.len(dl);
          if (dd > 1e-9 && dd < S.r) { const nW = M3.vec(M, V.mul(dl, 1 / dd)); const pt = V.add(X.p, M3.vec(M, c)); const n = S === a ? V.mul(nW, -1) : nW; C.push({ a, b, pt, n, depth: S.r - dd, key: a.id + ':' + b.id + ':sb' }); } continue; }
        coins(a).forEach((c, k) => { const r = dansBoite(b, c, a.p); if (r) C.push({ a, b, pt: c, n: V.mul(r.n, -1), depth: r.depth, key: a.id + ':' + b.id + ':a' + k }); });
        coins(b).forEach((c, k) => { const r = dansBoite(a, c, b.p); if (r) C.push({ a, b, pt: c, n: r.n, depth: r.depth, key: a.id + ':' + b.id + ':b' + k }); }); }
      return C; }
    function vit(b, r) { return V.add(b.v, V.cross(b.w, r)); }
    function pas(dt) {
      for (const b of m.corps) { if (b.fixe) continue; b.v[1] += m.g * dt; }
      const C = generer(); m.contacts = C.length; const nouveau = new Map();
      for (const c of C) { const a = c.a, b = c.b; c.ra = V.sub(c.pt, a.p); c.rb = b ? V.sub(c.pt, b.p) : null; c.Ia = invI(a); c.Ib = b ? invI(b) : null;
        const n = c.n; const k = (r, I, inv) => { if (!r) return 0; const rn = V.cross(r, n); return inv + V.dot(V.cross(M3.vec(I, rn), r), n); };
        c.kn = a.inv + (b ? b.inv : 0) + k(c.ra, c.Ia, 0) + k(c.rb, c.Ib, 0); if (c.kn < 1e-9) c.kn = 1e-9;
        const t1 = Math.abs(n[1]) < .9 ? V.cross(n, [0, 1, 0]) : V.cross(n, [1, 0, 0]); c.t1 = V.mul(t1, 1 / V.len(t1)); c.t2 = V.cross(n, c.t1);
        const vr = V.sub(b ? vit(b, c.rb) : [0, 0, 0], vit(a, c.ra)); const vn0 = V.dot(vr, n); const e = Math.min(a.rebond, b ? b.rebond : a.rebond);
        c.cible = vn0 < -1.2 ? -e * vn0 : 0; c.bias = .2 / dt * Math.max(c.depth - .004, 0); c.mu = Math.sqrt(a.frott * (b ? b.frott : a.frott)); c.jn = 0; c.jt1 = 0; c.jt2 = 0;
        const ancien = m.cache.get(c.key); if (ancien) { c.jn = ancien.jn * .9; c.jt1 = ancien.jt1 * .9; c.jt2 = ancien.jt2 * .9; appliquer(c, V.add(V.add(V.mul(n, c.jn), V.mul(c.t1, c.jt1)), V.mul(c.t2, c.jt2))); } }
      function appliquer(c, P) { const a = c.a, b = c.b; if (!a.fixe) { a.v = V.sub(a.v, V.mul(P, a.inv)); a.w = V.sub(a.w, M3.vec(c.Ia, V.cross(c.ra, P))); } if (b && !b.fixe) { b.v = V.add(b.v, V.mul(P, b.inv)); b.w = V.add(b.w, M3.vec(c.Ib, V.cross(c.rb, P))); } }
      for (let it = 0; it < m.iter; it++) for (const c of C) { const a = c.a, b = c.b, n = c.n;
        let vr = V.sub(b ? vit(b, c.rb) : [0, 0, 0], vit(a, c.ra)); const vn = V.dot(vr, n);
        let dj = -(vn - Math.max(c.cible, c.bias)) / c.kn; const jn = Math.max(0, c.jn + dj); dj = jn - c.jn; c.jn = jn; appliquer(c, V.mul(n, dj));
        for (const [t, nom] of [[c.t1, 'jt1'], [c.t2, 'jt2']]) { vr = V.sub(b ? vit(b, c.rb) : [0, 0, 0], vit(a, c.ra)); const vt = V.dot(vr, t); const kt = c.kn; let djt = -vt / kt; const lim = c.mu * c.jn; const nv = Math.max(-lim, Math.min(lim, c[nom] + djt)); djt = nv - c[nom]; c[nom] = nv; appliquer(c, V.mul(t, djt)); } }
      for (const c of C) nouveau.set(c.key, { jn: c.jn, jt1: c.jt1, jt2: c.jt2 }); m.cache = nouveau;
      for (const b of m.corps) { if (b.fixe) continue; const amort = Math.pow(.9995, dt * 120); b.v = V.mul(b.v, amort); b.w = V.mul(b.w, Math.pow(.997, dt * 120));
        if (V.len(b.v) < .03 && V.len(b.w) < .05 && C.some(c => c.a === b || c.b === b)) { b.v = V.mul(b.v, .6); b.w = V.mul(b.w, .6); }
        b.p = V.add(b.p, V.mul(b.v, dt)); const dq = Q.mul([b.w[0] * dt * .5, b.w[1] * dt * .5, b.w[2] * dt * .5, 0], b.q); b.q = Q.norm([b.q[0] + dq[0], b.q[1] + dq[1], b.q[2] + dq[2], b.q[3] + dq[3]]); } }
    m.maj = function (dt) { m.reste += Math.min(dt, .1); let n = 0; while (m.reste >= m.pas && n++ < 12) { pas(m.pas); m.reste -= m.pas; } };
    m.vitesseMax = () => Math.max(0, ...m.corps.filter(b => !b.fixe).map(b => V.len(b.v) + V.len(b.w)));
    m.angleAuSol = b => { const M = R(b); let mx = 0; for (let i = 0; i < 3; i++) mx = Math.max(mx, Math.abs(M[1][i])); return Math.acos(Math.min(1, mx)) * 180 / Math.PI; };
    return m;
  }

  /* ---------- Animation : machine à états avec transitions fondues ---------- */
  function Animateur(etats, depart) {
    const a = { etats, courant: depart, precedent: null, t: 0, fondu: 0, duree: 0, params: {}, evenements: [] };
    a.vers = function (nom, duree) { if (nom === a.courant || !etats[nom]) return false; const e = etats[a.courant]; if (e && e.sortie && e.sortie.indexOf(nom) < 0 && e.sortie.length) return false;
      a.precedent = a.courant; a.courant = nom; a.fondu = 0; a.duree = duree == null ? .2 : duree; a.t = 0; a.evenements.push(nom); return true; };
    a.maj = function (dt) { a.t += dt; if (a.precedent) { a.fondu += dt; if (a.fondu >= a.duree) a.precedent = null; }
      const e = etats[a.courant]; if (e && e.auto) for (const r of e.auto) { if (r.si(a, a.params)) { a.vers(r.vers, r.fondu); break; } }
      const poids = a.precedent && a.duree > 0 ? Math.min(1, a.fondu / a.duree) : 1;
      return { etat: a.courant, avant: a.precedent, poids, t: a.t }; };
    return a;
  }
  function courbe(nom, t) { t = Math.max(0, Math.min(1, t)); switch (nom) { case 'entree': return t * t * t; case 'sortie': return 1 - Math.pow(1 - t, 3); case 'doux': return t * t * (3 - 2 * t); case 'elastique': return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * 2.0944) + 1; case 'rebond': { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; } default: return t; } }

  /* ---------- Déplacement : grille de navigation, A*, lissage, évitement ---------- */
  function Grille(l, h, bloque) { const g = { l, h, b: new Uint8Array(l * h) }; if (bloque) for (let i = 0; i < l * h; i++) g.b[i] = bloque(i % l, (i / l) | 0) ? 1 : 0;
    g.libre = (x, y) => x >= 0 && y >= 0 && x < l && y < h && !g.b[y * l + x]; g.bloquer = (x, y, v) => { if (x >= 0 && y >= 0 && x < l && y < h) g.b[y * l + x] = v === false ? 0 : 1; }; return g; }
  function chemin(g, x0, y0, x1, y1) {
    if (!g.libre(x1, y1) || !g.libre(x0, y0)) return null; const W = g.l, N = W * g.h, cout = new Float32Array(N).fill(1e9), pere = new Int32Array(N).fill(-1), ferme = new Uint8Array(N);
    const ouvert = [], h = (x, y) => { const dx = Math.abs(x - x1), dy = Math.abs(y - y1); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
    const push = (i, f) => { ouvert.push([f, i]); let k = ouvert.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (ouvert[p][0] <= ouvert[k][0]) break; [ouvert[p], ouvert[k]] = [ouvert[k], ouvert[p]]; k = p; } };
    const pop = () => { const t = ouvert[0], d = ouvert.pop(); if (ouvert.length) { ouvert[0] = d; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < ouvert.length && ouvert[l][0] < ouvert[m][0]) m = l; if (r < ouvert.length && ouvert[r][0] < ouvert[m][0]) m = r; if (m === k) break; [ouvert[m], ouvert[k]] = [ouvert[k], ouvert[m]]; k = m; } } return t; };
    const s = y0 * W + x0, e = y1 * W + x1; cout[s] = 0; push(s, h(x0, y0));
    while (ouvert.length) { const [, i] = pop(); if (ferme[i]) continue; ferme[i] = 1; if (i === e) break; const x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!g.libre(nx, ny)) continue; if (dx && dy && (!g.libre(x + dx, y) || !g.libre(x, y + dy))) continue;
        const j = ny * W + nx, c = cout[i] + (dx && dy ? 1.414 : 1); if (c < cout[j]) { cout[j] = c; pere[j] = i; push(j, c + h(nx, ny)); } } }
    if (pere[e] < 0 && s !== e) return null; const p = []; for (let i = e; i >= 0; i = pere[i]) { p.push([i % W, (i / W) | 0]); if (i === s) break; } return p.reverse();
  }
  function vue(g, x0, y0, x1, y1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) + 1; for (let i = 0; i <= n; i++) { const t = i / n; if (!g.libre(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t))) return false; } return true; }
  function lisser(g, p) { if (!p || p.length < 3) return p; const r = [p[0]]; let a = 0; while (a < p.length - 1) { let b = p.length - 1; while (b > a + 1 && !vue(g, p[a][0], p[a][1], p[b][0], p[b][1])) b--; r.push(p[b]); a = b; } return r; }
  /* évitement simple entre agents (séparation) */
  function separer(agents, rayon, force) { for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) { const a = agents[i], b = agents[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 0 && d < rayon) { const k = (rayon - d) / rayon * force / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } } }
  function suivre(agent, chem, vitesse, dt) { if (!chem || !chem.length) return true; if (agent.i == null) agent.i = 0; const c = chem[Math.min(agent.i, chem.length - 1)], dx = c[0] - agent.x, dz = c[1] - agent.z, d = Math.hypot(dx, dz), pas = vitesse * dt; if (d <= pas) { agent.x = c[0]; agent.z = c[1]; agent.i++; return agent.i >= chem.length; } agent.x += dx / d * pas; agent.z += dz / d * pas; agent.cap = Math.atan2(dx, dz); return false; }
  return { Monde, MondeRigide, Quat: Q, Animateur, courbe, Grille, chemin, lisser, vue, separer, suivre, version: '1.1' };
});
