/* Le plan du musée : l'inventaire entre, le bâtiment sort. Calcul seul (ni image, ni three.js), testé sous Node : tests/musee-plan.test.cjs.
 * Une galerie centrale couverte d'une verrière ; de chaque côté, des salles de 9 m de large qui s'allongent par travées de 3 m selon ce qu'elles reçoivent.
 * Une salle trop longue se dédouble ; une salle de plus allonge la galerie. Rien n'est écrit pour un nombre de pièces donné. */
(function (racine, f) { const P = f(); if (typeof module === 'object' && module.exports) module.exports = P; else racine.MuseePlan = P; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const T = 3, E = .3, LARG = 9, GAL = 6, H = 4.854, PAS = LARG + E, NMAX = 12, X0 = GAL / 2 + E; // X0 : le mur côté salle
  /* ce que porte un présentoir : combien de pièces, et la place de chacune (largeur, hauteur, profondeur, en mètres) */
  const PORTE = { P: 4, S: 2, M: 2, G: 1, TL: 1, TP: 2 }, MAX = { P: [.56, .54, .5], S: [.6, 1.15, .6], M: [1.08, 1.84, .4], G: [2.25, 2.7, 2.25], GM: [2.25, 2.7, 1.3], TL: [2.1, 1.3, .05], TP: [1.0, 1.618, .05] };
  const nb = (l, t) => l.filter(p => p.pl === t).length, haut = Math.ceil;
  /* combien de présentoirs au mur et au centre pour n travées ; null si ça ne tient pas */
  function tient(l, n) {
    const murs = 2 * n + 1, cen = Math.max(0, n - 2), g = nb(l, 'G'), gC = Math.min(g, cen); let c = cen - gC;
    const p = nb(l, 'P'), iC = Math.min(c, Math.floor(p / 8)); c -= iC; const s = haut(nb(l, 'S') / 2), sC = Math.min(c, s); c -= sC;
    const m = haut(nb(l, 'M') / 2) + haut(nb(l, 'TL')) + haut(nb(l, 'TP') / 2) + (g - gC) + (s - sC) + haut((p - 8 * iC) / 4); return m <= murs ? { murs, cen, gC, iC, sC, reste: c, m } : null;
  }
  function travees(l) { for (let n = 3; n <= NMAX; n++) if (tient(l, n)) return n; return 0; }
  /* une salle trop pleine devient plusieurs salles du même nom, dans l'ordre de l'inventaire */
  function decouper(s) { if (travees(s.pieces)) return [s]; let k = 2; for (; ; k++) { const t = haut(s.pieces.length / k), L = []; for (let i = 0; i < s.pieces.length; i += t) L.push(s.pieces.slice(i, i + t)); if (L.every(travees)) return L.map((pieces, i) => Object.assign({}, s, { pieces, suite: i + 1, suites: L.length })); } }
  function paquets(l, t, n) { const q = l.filter(p => p.pl === t), r = []; for (let i = 0; i < q.length; i += n) r.push(q.slice(i, i + n)); return r; }

  /* vivant : la liste du jardin vivant (facultative) ; il s'ouvre derrière la galerie (parc-plan.js) */
  function plan(salles, vivant) {
    const R = [], modules = [], obstacles = [], allees = [];
    const mod = (nom, x, y, z, ry, salle, sx, sz) => modules.push({ nom, x, y, z, ry: ry || 0, salle: salle == null ? -1 : salle, sx: sx || 1, sz: sz || 1 });
    salles.filter(s => s.pieces.length).flatMap(decouper).forEach((s, i) => {
      const n = travees(s.pieces), t = tient(s.pieces, n), c = i % 2 ? -1 : 1, rang = i >> 1, z = -(rang * PAS + LARG / 2 + .15), D = n * T;
      /* repère de la salle : u depuis la galerie, v en travers ; local → monde */
      const S = { i, id: s.id, nom: s.nom, genre: s.genre, suite: s.suite || 0, suites: s.suites || 0, cote: c, rang, n, z, x0: X0, x1: X0 + D, nbPieces: s.pieces.length, supports: [], places: [] }; R.push(S);
      const pos = (u, v) => [c * (X0 + u), z + v];
      /* places au mur : on entre, on tourne dans le sens de la visite (mur de droite, fond, mur de gauche) */
      const murs = []; for (let k = 0; k < n; k++) murs.push({ u: T * (k + .5), v: LARG / 2, ry: Math.PI }); murs.push({ u: D, v: 0, ry: -c * Math.PI / 2 }); for (let k = n - 1; k >= 0; k--) murs.push({ u: T * (k + .5), v: -LARG / 2, ry: 0 });
      const cen = []; for (let k = 1; k < n - 1; k++) cen.push({ u: T * (k + .5), v: 0, ry: -c * Math.PI / 2 });
      /* les présentoirs, dans l'ordre de leur première pièce */
      const ordre = new Map(s.pieces.map((p, k) => [p, k])), tri = (a, b) => ordre.get(a.p[0]) - ordre.get(b.p[0]), G = paquets(s.pieces, 'G', 1).map(p => ({ t: 'G', p })), P = s.pieces.filter(p => p.pl === 'P'), SO = paquets(s.pieces, 'S', 2).map(p => ({ t: 'S', p }));
      const centre = G.splice(0, t.gC); for (let k = 0; k < t.iC; k++) centre.push({ t: 'I', p: P.splice(0, 8) }); centre.push(...SO.splice(0, t.sC)); centre.sort(tri);
      const mur = [...G.map(g => ({ t: 'GM', p: g.p })), ...SO, ...paquets(s.pieces, 'M', 2).map(p => ({ t: 'M', p })), ...paquets(s.pieces, 'TL', 1).map(p => ({ t: 'TL', p })), ...paquets(s.pieces, 'TP', 2).map(p => ({ t: 'TP', p }))]; for (let k = 0; k < P.length; k += 4) mur.push({ t: 'P', p: P.slice(k, k + 4) }); mur.sort(tri);
      const etaler = (l, q) => l.map((x, k) => [x, q[Math.min(q.length - 1, Math.floor((k + .5) * q.length / l.length))]]);   // les places libres se répartissent
      etaler(mur, murs).forEach(([x, q]) => poser(S, x, q, true)); const ec = etaler(centre, cen); ec.forEach(([x, q]) => poser(S, x, q, false));
      cen.filter(q => !ec.some(e => e[1] === q)).forEach(q => { const [x, zz] = pos(q.u, q.v); S.supports.push({ t: 'B', x, z: zz, ry: q.ry }); mod('banc', x, 0, zz, q.ry, i); obstacle(x, zz, q.ry, 1.9, .46); });
      function obstacle(x, zz, ry, l, p) { const k = Math.abs(Math.sin(ry)) > .5; obstacles.push({ x, z: zz, a: (k ? p : l) / 2, b: (k ? l : p) / 2, salle: i }); }
      function poser(S, x, q, auMur) {
        const [px, pz] = pos(q.u, q.v), co = Math.cos(q.ry), si = Math.sin(q.ry), loc = (a, b) => [px + a * co + b * si, pz - a * si + b * co], su = { t: x.t, x: px, z: pz, ry: q.ry }; S.supports.push(su);
        const place = (p, a, y, b, max, ry) => { const [X, Z] = loc(a, b); S.places.push({ id: p.id, p, t: x.t, x: X, y, z: Z, ry: q.ry + (ry || 0), max }); }, m = (nom, a, y, b, sx, sz, ry) => { const [X, Z] = loc(a, b); mod(nom, X, y, Z, q.ry + (ry || 0), i, sx, sz); }, ob = (a, b, l, p) => { const [X, Z] = loc(a, b); obstacle(X, Z, q.ry, l, p); };
        if (x.t === 'P') { m('vitrine', 0, 0, .4); m('vitrine-verre', 0, 0, .4); ob(0, .4, 2.7, .72); x.p.forEach((p, k) => place(p, (k - (x.p.length - 1) / 2) * .65, .912, .36, MAX.P)); }
        if (x.t === 'I') { m('ilot', 0, 0, 0); m('ilot-verre', 0, 0, 0); ob(0, 0, 2.4, 1.3); x.p.forEach((p, k) => { const f = k < 4 ? 1 : -1, j = k % 4, nn = k < 4 ? Math.min(4, x.p.length) : x.p.length - 4; place(p, f * (j - (nn - 1) / 2) * .575, .912, f * .3, [.5, .54, .46], f < 0 ? Math.PI : 0); }); }
        if (x.t === 'S') x.p.forEach((p, k) => { const a = x.p.length > 1 ? (k - .5) * 1.5 : 0, b = auMur ? .55 : 0; m('socle', a, 0, b); ob(a, b, .68, .68); place(p, a, 1.043, b, MAX.S); });
        if (x.t === 'G') { m('estrade', 0, 0, 0); ob(0, 0, 2.7, 2.7); place(x.p[0], 0, .16, 0, MAX.G); }
        if (x.t === 'GM') { m('estrade', 0, 0, .9, 1, .62); ob(0, .9, 2.7, 1.7); place(x.p[0], 0, .16, .9, MAX.GM); }
        if (x.t === 'M') x.p.forEach((p, k) => { const a = x.p.length > 1 ? (k - .5) * 1.42 : 0; m('panneau', a, 2.18, .03); place(p, a, 2.18, .05, MAX.M); });
        if (x.t === 'TL') { m('cadre', 0, 2.12, .04, 1.3, 1); place(x.p[0], 0, 2.12, .05, MAX.TL); }
        if (x.t === 'TP') x.p.forEach((p, k) => { const a = x.p.length > 1 ? (k - .5) * 1.42 : 0; modules.push({ nom: 'cadre', x: loc(a, .04)[0], y: 2.12, z: loc(a, .04)[1], ry: q.ry, rz: Math.PI / 2, salle: i, sx: 1, sz: 1 }); place(p, a, 2.12, .05, MAX.TP); });
        if (auMur) su.lavis = true;
      }
      /* le bâti de la salle */
      for (let k = 0; k < n; k++) for (let j = -1; j <= 1; j++) { const [x, zz] = pos(T * (k + .5), j * T); mod('sol-bois', x, 0, zz, 0, i); mod('plafond', x, 0, zz, Math.PI / 2, i); if (j) mod('spot', x, H - .06, zz, j > 0 ? 0 : Math.PI, i); }
      const xm = c * (GAL / 2 + E / 2); mod('porte', xm, 0, z, Math.PI / 2, -1); mod('porte', xm, 0, z, Math.PI / 2, i); [-1, 1].forEach(j => { mod('mur', xm, 0, z + j * T, Math.PI / 2, i); mod('mur', xm, 0, z + j * T, Math.PI / 2, -1); }); mod('sol-bois', xm, 0, z, 0, -1, .1, .7);
      for (let j = -1; j <= 1; j++) mod('mur', c * (X0 + D + E / 2), 0, z + j * T, Math.PI / 2, i);
      allees.push({ x0: Math.min(c * (X0 + .02), c * (X0 + D)), x1: Math.max(c * (X0 + .02), c * (X0 + D)), z0: z - LARG / 2, z1: z + LARG / 2, salle: i });
      allees.push({ x0: Math.min(c * (GAL / 2 - .6), c * (X0 + .6)), x1: Math.max(c * (GAL / 2 - .6), c * (X0 + .6)), z0: z - .9, z1: z + .9, salle: -1, seuil: true });
      mod('enseigne', c * (GAL / 2 - .04), 3.62, z, -c * Math.PI / 2, -1);
    });
    /* murs entre deux salles voisines : aussi longs que la plus longue des deux */
    const rangs = Math.max(1, haut(R.length / 2)), LG = rangs * PAS;
    [1, -1].forEach(c => { const L = R.filter(s => s.cote === c); for (let r = 0; r <= rangs; r++) {
      const a = L[r - 1], b = L[r], n = Math.max(a ? a.n : 0, b ? b.n : 0), zz = -r * PAS, s = (b || a || { i: -1 }).i; for (let k = 0; k < n; k++) { const x = c * (X0 + T * (k + .5)); [a, b].forEach(q => { if (q && k < q.n) mod('mur', x, 0, zz, 0, q.i); }); if (!r) mod('mur', x, 0, zz, 0, -2); }   // chaque salle a ses quatre murs, même quand la voisine n'est pas dessinée
      mod('pilier', c * (GAL / 2 + E / 2), 0, zz, 0, -1); if (n) mod('pilier', c * (X0 + n * T + E / 2), 0, zz, 0, s); [a, b].forEach(q => { if (q && q.n < n) mod('pilier', c * (X0 + q.n * T + E / 2), 0, zz, 0, q.i); });
      if (r < rangs && !b) for (let k = 0; k < 3; k++) mod('mur', c * (GAL / 2 + E / 2), 0, zz - PAS / 2 + (k - 1) * T, Math.PI / 2, -1); } });
    /* galerie : trois travées de 3,1 m par rang */
    const tg = PAS / 3, sg = tg / T; for (let k = 0; k < rangs * 3; k++) { const z = -(k + .5) * tg; [-1, 1].forEach(j => mod('sol-ciment', j * 1.5, 0, z, Math.PI / 2, -1, sg)); mod('verriere', 0, 0, z, Math.PI / 2, -1, sg); [-1, 1].forEach(j => mod('lambrequin', j * (GAL / 2 - .16), H - .02, z, Math.PI / 2, -1, sg)); if (k) [-1, 1].forEach(j => { if (k % 3) { mod('colonne', j * (GAL / 2 - .16), 0, -k * tg, 0, -1); obstacles.push({ x: j * (GAL / 2 - .16), z: -k * tg, a: .15, b: .15, salle: -1 }); } }); }
    const JP = vivant && vivant.length ? (typeof MuseeParc !== 'undefined' ? MuseeParc : require('./parc-plan.js')) : null; if (JP) [-1, -3].forEach(q => { mod('entree', 0, 0, -LG, 0, q); [-1, 1].forEach(j => mod('mur', j * 2.25, 0, -LG, 0, q, .5)); mod('pignon', 0, 0, -LG, 0, q); [-1, 1].forEach(j => mod('pilier', j * (GAL / 2 + E / 2), 0, -LG, 0, q)); }); else { [-1, 1].forEach(j => mod('mur', j * 1.5, 0, -LG, 0, -1)); mod('pignon', 0, 0, -LG, 0, -1); } mod('pignon', 0, 0, 0, 0, -1); mod('sol-pierre', 0, -.001, .08, 0, -1, 1, .06);
    /* une plante en pot au pied d'un pilier sur deux */
    const pots = []; for (let r = 1; r < rangs; r++) { const j = r % 2 ? 1 : -1; pots.push({ x: j * 2.42, z: -r * PAS, n: r }); obstacles.push({ x: j * 2.42, z: -r * PAS, a: .32, b: .32, salle: -1 }); }
    for (let r = 0; r < rangs; r++) if (r % 2) { mod('banc', 0, 0, -(r * PAS + .15 + LARG / 2), Math.PI / 2, -1); obstacles.push({ x: 0, z: -(r * PAS + .15 + LARG / 2), a: .24, b: .96, salle: -1 }); }
    /* façade : la grande entrée et sa varangue, aussi large que les deux premières salles */
    mod('entree', 0, 0, 0, 0, -1); [-1, 1].forEach(j => mod('mur', j * 2.25, 0, 0, 0, -1, .5)); mod('pignon', 0, 0, 0, 0, -2); mod('fronton', 0, 4.12, 3.2, 0, -2); mod('entree', 0, 0, 0, 0, -2); [-1, 1].forEach(j => { mod('mur', j * 2.25, 0, 0, 0, -2, .5); mod('pilier', j * (GAL / 2 + E / 2), 0, 0, 0, -2); }); const nd = R[0] ? R[0].n : 0, ng = R[1] ? R[1].n : 0, xd = X0 + nd * T + E, xg = X0 + ng * T + E;
    const nv = haut((xd + xg) / T), sv = (xd + xg) / nv / T; for (let k = 0; k < nv; k++) { const x = -xg + (k + .5) * T * sv, x1 = -xg + k * T * sv; mod('varangue', x, 0, .15, 0, -2, sv); mod('colonne-varangue', x1, 0, 2.45, 0, -2); if (Math.abs(x) > 2.2) { mod('balustrade', x, 0, 2.45, 0, -2, sv); } mod('lambrequin', x, 4.02, 2.78, 0, -2, sv); } mod('colonne-varangue', xd, 0, 2.45, 0, -2);
    allees.push({ x0: -GAL / 2, x1: GAL / 2, z0: -LG + .15, z1: -.13, salle: -1 }, { x0: -1.2, x1: 1.2, z0: -.8, z1: .8, salle: -1 }, { x0: -xg + .2, x1: xd - .2, z0: .17, z1: 2.3, salle: -2 }, { x0: -1.75, x1: 1.75, z0: 1.5, z1: 3.6, salle: -2 }, { x0: -1.75, x1: 1.75, z0: 2.9, z1: 13, salle: -2 });
    const parc = JP ? JP.plan(vivant, -LG) : null; if (parc) { allees.push(...parc.allees);
      for (const c of [1, -1]) { const L = R.filter(s => s.cote === c), d = L[L.length - 1], n = d ? d.n : 0; for (let k = 0; k < n; k++) mod('mur', c * (X0 + T * (k + .5)), 0, -LG, 0, -3); if (n) mod('pilier', c * (X0 + n * T + E / 2), 0, -LG, 0, -3); } }
    return { parc, salles: R, pots, modules, obstacles, allees, rangs, longueur: LG, large: [xg, xd], H, GAL, LARG, T, E, X0, surface: Math.round(R.reduce((a, s) => a + s.n * T * LARG, 0) + LG * GAL) };
  }
  /* est-ce qu'on peut se tenir là ? r : la carrure du visiteur */
  function libre(P, x, z, r) { r = r || .26; const dans = P.allees.some(a => x > a.x0 + (a.seuil ? 0 : r) && x < a.x1 - (a.seuil ? 0 : r) && z > a.z0 + r && z < a.z1 - r); return dans && !P.obstacles.some(o => Math.abs(x - o.x) < o.a + r && Math.abs(z - o.z) < o.b + r); }
  function sol(x, z) { return z < 2.72 ? 0 : z < 3.05 ? -.2 : -.38; }
  function salleDe(P, x, z) { const a = P.allees.find(a => !a.seuil && a.salle >= 0 && x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1); return a ? a.salle : z > 0 ? -2 : P.parc && z < P.parc.z0 ? -3 : -1; }
  return { plan, libre, sol, salleDe, travees, tient, T, H, NMAX };
});
