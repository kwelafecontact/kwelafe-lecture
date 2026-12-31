/* Le plan du jardin vivant, derrière la galerie : la liste des plantes et des animaux entre, les allées sortent. Calcul seul, testé sous Node : tests/musee-plan.test.cjs.
 * Une grande allée ; de chaque côté, des lieux (jardins, serres, volière, enclos). Chaque lieu a son allée, avec une place à droite et une à gauche tous les tant de mètres :
 * il s'allonge quand la liste grandit, se dédouble quand il devient trop long, et les lieux se suivent autant qu'il faut. On marche sur les allées seulement. */
(function (racine, f) { const P = f(); if (typeof module === 'object' && module.exports) module.exports = P; else racine.MuseeParc = P; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* pas : longueur d'une place le long de l'allée ; prof : sa profondeur ; demi : demi-largeur de l'allée ; bord : entre l'allée et la place ; marge : au-delà des places */
  const GENRES = {
    fleurs: { pas: 2.7, prof: 2.6, demi: 1.5, bord: .25, marge: 1.2 }, kour: { pas: 3.6, prof: 3.4, demi: 1.5, bord: .25, marge: 1.2 }, arbres: { pas: 5.6, prof: 5.6, demi: 1.6, bord: .3, marge: 1.4 },
    serre: { pas: 2, prof: 2.7, demi: 1.2, bord: .15, marge: .45, trame: 3, large: 9 }, vivarium: { pas: 2.4, prof: 1.2, demi: 1.5, bord: .3, marge: .8, trame: 3, large: 9 },
    voliere: { pas: 4, prof: 5, demi: 1.4, bord: .3, marge: .8, trame: 3, large: 15 }, enclos: { pas: 7, prof: 6, demi: 1.7, bord: .35, marge: 1 }
  };
  const ALLEE = 2, LMAX = 45, ENTRE = 5, INTER = 1.4;
  const longueur = (n, G) => { const l = Math.ceil(n / 2) * G.pas + 1.2; return G.trame ? Math.ceil(l / G.trame) * G.trame : l; };
  const capacite = G => { let n = 2; while (longueur(n + 2, G) <= LMAX) n += 2; return n; };
  function decouper(s) { const c = capacite(GENRES[s.genre]), n = s.pieces.length; if (n <= c) return [s]; const k = Math.ceil(n / c), t = Math.ceil(n / k), L = []; for (let i = 0; i < n; i += t) L.push(Object.assign({}, s, { pieces: s.pieces.slice(i, i + t) })); return L.map((q, i) => Object.assign(q, { suite: i + 1, suites: L.length })); }
  /* z0 : le mur du fond de la galerie (le jardin commence là et descend vers −z) */
  function plan(lieux, z0) {
    const L = lieux.filter(s => s.pieces.length).flatMap(decouper), R = [], allees = []; let z = z0 - ENTRE;
    for (let r = 0; r < L.length; r += 2) {
      const paire = L.slice(r, r + 2).map((s, j) => { const G = GENRES[s.genre], w = G.large || 2 * (G.demi + G.bord + G.prof + G.marge); return { s, G, w, c: j ? -1 : 1 }; }), W = Math.max(...paire.map(p => p.w)), zc = z - W / 2;
      paire.forEach(({ s, G, w, c }) => {
        const l = longueur(s.pieces.length, G), x0 = ALLEE + .8, q = { i: R.length, id: s.id, nom: s.nom, genre: s.genre, suite: s.suite || 0, suites: s.suites || 0, cote: c, z: zc, x0, x1: x0 + l, l, w, demi: G.demi, places: [] };
        s.pieces.forEach((p, k) => { const u = x0 + .6 + (l - 1.2) * ((k >> 1) + .5) / Math.ceil(s.pieces.length / 2), v = k % 2 ? -1 : 1, d = G.demi + G.bord; q.places.push({ id: p.id, p, lieu: q.i, vivant: true, t: s.genre, x: c * u, y: 0, z: zc + v * (d + G.prof / 2), ry: v > 0 ? Math.PI : 0, a: Math.min(G.pas, (l - 1.2) / Math.ceil(s.pieces.length / 2)) / 2, b: G.prof / 2, dev: d, v, max: [G.pas, 9, G.prof] }); });
        const a = c * ALLEE - c * .6, b = c * (x0 + l - .2); allees.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: zc - G.demi, z1: zc + G.demi, salle: -3, lieu: q.i }); R.push(q);
      });
      z -= W + INTER;
    }
    const z1 = z - 1; allees.push({ x0: -ALLEE, x1: ALLEE, z0: z1, z1: z0 - .13, salle: -3 }, { x0: -1.2, x1: 1.2, z0: z0 - .8, z1: z0 + .8, salle: -3 });
    return { lieux: R, allees, z0, z1, demi: ALLEE, large: Math.max(8, ...R.map(q => q.x1)), surface: Math.round(R.reduce((a, q) => a + q.l * q.w, 0) + (z0 - z1) * ALLEE * 2) };
  }
  /* le lieu où l'on se trouve, −1 sur la grande allée */
  function lieuDe(P, x, z) { const q = P.lieux.find(q => q.cote * x > q.x0 - .4 && q.cote * x < q.x1 && Math.abs(z - q.z) < q.w / 2); return q ? q.i : -1; }
  /* quelle espèce pour l'arbre i du fond : pas de cycle régulier, avec des places en nombre d'or les mêmes se retrouveraient côte à côte */
  const sorte = (i, n) => { let h = Math.imul(i + 1, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) % n; };
  return { sorte, plan, lieuDe, GENRES, capacite, longueur, LMAX };
});
