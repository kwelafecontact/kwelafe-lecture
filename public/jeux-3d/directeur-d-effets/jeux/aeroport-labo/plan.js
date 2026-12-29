/* Plan de l'aéroport de La Réunion Roland-Garros. Repère du monde : x est, z sud, en mètres depuis E 345 700, N 7 689 300 (RGR92 / UTM 40S).
 * Repère de travail (s, t) : s le long du parking avions et de la piste 14/32, vers le sud-est ; t vers l'aérogare.
 * Publié (Service de l'information aéronautique, AD 2 FMEE, 6 août 2026) : seuils, longueurs, largeurs, seuils décalés, pentes PAPI. Lu sur la BD ORTHO de l'IGN : marques au sol, axes, postes, passerelles. */
(function (racine) {
  'use strict';
  const A = 25.92 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
  const xz = (s, t) => [C * s - S * t, S * s + C * t], st = (x, z) => [C * x + S * z, -S * x + C * z];
  const piste = (nom, p, q, o) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return Object.assign({ nom, p, q, L, u, en: (d, e) => [p[0] + u[0] * d - u[1] * (e || 0), p[1] + u[1] * d + u[0] * (e || 0)] }, o); };
  const P14 = piste('14/32', [-1293.9, -642.2], [1108.7, 525.7], { largeur: 45, publie: 2670, seuil: 120, seuil2: 355, papi: 3.0 });
  const P12 = piste('12/30', [-1242.1, -446.2], [1891.5, 201.2], { largeur: 45, publie: 3200, seuil: 120, seuil2: 0, papi: 3.3 });
  const TAXI = 170.3, NEZ = 288;
  const postes = { 1: -650, 2: -577.4, 3: -511.3, 4: -433.2, 5: -360.6, 6: -285.2, 7: -214.8, 8: -142.5, 12: 223.3, 13: 295.6 };
  const passerelles = { 4: -398.6, 5: -326.8, 6: -255 };
  /* porte de l'aérogare en face de chaque poste (s du milieu) et mur à traverser (t) : les trains de bagages y entrent */
  const portes = { 4: [-469.1, 351], 5: [-388.9, 315], 6: [-316.9, 315], 7: [-244.9, 315] };                 // pile de chaque double passerelle (t = 290)
  // axes des voies de circulation
  const axes = {
    A: [[-422, 170.3], [-440, 164.5], [-454, 156.8], [-474, 141], [-493, 124.5], [-510.6, 106.8], [-578.4, 39], [-625, -10]],
    B: [[-218, 170.3], [-203, 166], [-190, 156], [-178, 138], [-167, 124], [-146.5, 104.4], [-80, 40], [-55, 16], [-32, -1], [-8, -9.5], [20, -12]],
    C: [[675.3, 47], [675.3, 95], [675.3, 135.8], [671.4, 151], [658.9, 166.4], [642, 176], [627, 178.3], [609, 178.3], [590, 175.4], [565, 170.8]]
  };
  const Y = '#e3a51c', W = '#e9ebe9', R = '#c0392b', CH = {
    '0': [[0, 0, 3, .8], [0, 8.2, 3, 9], [0, .8, .8, 8.2], [2.2, .8, 3, 8.2]], '1': [[1.1, 0, 1.9, 9], [.3, 6.9, 1.1, 7.7]], '2': [[0, 0, 3, .8], [0, 4.1, 3, 4.9], [0, 8.2, 3, 9], [0, .8, .8, 4.1], [2.2, 4.9, 3, 8.2]], '3': [[0, 0, 3, .8], [.7, 4.1, 3, 4.9], [0, 8.2, 3, 9], [2.2, .8, 3, 8.2]],
    '4': [[2.2, 0, 3, 9], [0, 3.6, 2.2, 4.4], [0, 4.4, .8, 9]], '5': [[0, 0, 3, .8], [0, 4.1, 3, 4.9], [0, 8.2, 3, 9], [2.2, .8, 3, 4.1], [0, 4.9, .8, 8.2]], '6': [[0, 0, 3, .8], [0, 4.1, 3, 4.9], [0, 8.2, 3, 9], [2.2, .8, 3, 4.1], [0, .8, .8, 8.2]], '7': [[0, 8.2, 3, 9], [2.2, 0, 3, 8.2]], '8': [[0, 0, 3, .8], [0, 4.1, 3, 4.9], [0, 8.2, 3, 9], [0, .8, .8, 8.2], [2.2, .8, 3, 8.2]] };
  /* marques : lignes { p:[[x,z]...], l: largeur, c, tiret:[plein, vide, départ] } et surfaces { q:[[x,z]x4], c } */
  function marques() {
    const L = [], Q = [], li = (p, l, c, tiret) => L.push({ p, l, c, tiret }), ST = p => p.map(q => xz(q[0], q[1]));
    const texte = (mot, f, h, c) => { const k = h / 9; let x = -mot.length * 3.9 * k / 2 + .45 * k; for (const ch of mot) { for (const [a, b, d, e] of CH[ch] || []) Q.push({ q: [f(x + a * k, b * k), f(x + d * k, b * k), f(x + d * k, e * k), f(x + a * k, e * k)], c }); x += 3.9 * k; } };
    const pave = (P, d0, d1, e0, e1, c) => Q.push({ q: [P.en(d0, e0), P.en(d1, e0), P.en(d1, e1), P.en(d0, e1)], c: c || W });
    const seuil = (P, d, sens) => { for (let i = 0; i < 12; i++) { const e = (i < 6 ? -21.2 + 3.4 * i : 2.4 + 3.4 * (i - 6)); pave(P, d + sens * 6, d + sens * 36, e, e + 1.8); } };
    const cote = (P, e, a, b) => li([P.en(a, e), P.en(b, e)], .9, W);
    const boucle = [[165, 0], [130, -2.5], [100, -13], [70, -26], [45, -33], [24, -32], [11, -18], [9, 0], [16, 17], [32, 27], [52, 28], [68, 20], [80, 9], [97, 1.5], [118, 0]];
    const fleche = (P, d, sens) => { pave(P, d, d + sens * 18, -.45, .45); Q.push({ q: [P.en(d + sens * 28, 0), P.en(d + sens * 18, -1.5), P.en(d + sens * 20, 0), P.en(d + sens * 18, 1.5)], c: W }); };
    // 14/32
    pave(P14, 119, 120.8, -22.5, 22.5); seuil(P14, 119, 1); texte('14', (a, b) => P14.en(170 + b * 1.12, a * 1.6), 9, W); seuil(P14, 2305, -1); pave(P14, 2302.5, 2304.3, -22.5, 22.5); texte('32', (a, b) => P14.en(2256 - b * 1.9, -a * 2.1), 9, W);
    for (const [d, n] of [[271, 3], [571, 2], [721, 2], [871, 1], [1021, 1]]) for (const c of [-1, 1]) for (let i = 0; i < n; i++) { const e = 9 + 3.3 * i; pave(P14, d, d + 22.5, c * e, c * (e + 1.8)); }
    for (const c of [-1, 1]) pave(P14, 440, 485, c * 9, c * 17);
    li([P14.en(200, 0), P14.en(2235, 0)], .45, W, [30, 30, 0]); for (const [a, b] of [[0, 733], [965, 2650]]) cote(P14, -22, a, b); for (const [a, b] of [[0, 540], [893, 1327], [1427, 2055], [2184, 2670]]) cote(P14, 22, a, b); li([P14.en(0, -22.4), P14.en(0, 22.4)], .9, W); li([P14.en(2670, -22.4), P14.en(2670, 22.4)], .9, W);
    fleche(P14, 26, 1); fleche(P14, 76, 1); for (let d = 2640; d > 2320; d -= 50) fleche(P14, d, -1); li(boucle.map(q => P14.en(...q)), .3, Y);
    // 12/30
    pave(P12, 119, 120.8, -22.5, 22.5); seuil(P12, 119, 1); texte('12', (a, b) => P12.en(168 + b * 1.8, a * 1.9), 9, W); seuil(P12, 3199, -1); texte('30', (a, b) => P12.en(3151 - b * 2, -a * 2.1), 9, W);
    for (const c of [-1, 1]) { pave(P12, 419, 464, c * 9, c * 18); pave(P12, 2755, 2800, c * 9, c * 18); }
    li([P12.en(185, 0), P12.en(560, 0)], .45, W, [30, 30, 0]); li([P12.en(725, 0), P12.en(3125, 0)], .45, W, [30, 30, 0]);
    for (const [a, b] of [[0, 395], [625, 3199]]) cote(P12, -22, a, b); for (const [a, b] of [[0, 563], [845, 3199]]) cote(P12, 22, a, b); li([P12.en(0, -22.4), P12.en(0, 22.4)], .9, W); li([P12.en(3199, -22.4), P12.en(3199, 22.4)], .9, W); fleche(P12, 16, 1); fleche(P12, 66, 1); li(boucle.map(q => P12.en(...q)), .3, Y);
    li([[3199, 0], [3130, 3], [3095, 12], [3075, -4], [3098, -18], [3140, -34], [3168, -34], [3186, -18], [3190, 0], [3178, 17], [3150, 24], [3120, 12], [3103, 0]].slice(5).map(q => P12.en(...q)), .3, Y);
    for (let i = 0; i < 3; i++) { const d = 3207 + 22 * i; li([P12.en(d + 22, -24), P12.en(d, 0), P12.en(d + 22, 24)], .9, Y); }
    // voies de circulation
    li(ST([[-690, TAXI], [565, TAXI], [609, 178.3], [866, 178.3]]), .3, Y);
    for (const k in axes) li(lisser(axes[k], 6).map(q => xz(...q)), .3, Y);
    li(lisser([[675.3, 47], [672.8, 31.7], [661.7, 12.2], [642, -4.4], [624, -10.5], [590, -12]], 6).map(q => xz(...q)), .3, Y); li(lisser([[675.3, 47], [677.8, 31.7], [689, 12.2], [708.6, -4.4], [727, -10.5], [760, -12]], 6).map(q => xz(...q)), .3, Y);
    li(lisser([[-146.5, 104.4], [-80, 40], [-73, 26], [-74, 14], [-81, 1], [-98, -11], [-120, -12]], 6).map(q => xz(...q)), .3, Y); li(lisser([[-167, 124], [-168, 138], [-160, 157], [-143, 169], [-125, 170.3]], 6).map(q => xz(...q)), .3, Y);
    // bords des voies : double trait
    for (const p of [[[-690, 159], [-600, 159], [-556, 153], [-536, 142], [-527, 124], [-527, 105], [-541, 75], [-620, 16], [-640, 16]], [[-542.6, 10], [-552, 15], [-556, 26], [-547, 45], [-503.5, 96.5], [-455, 140], [-430, 151], [-385, 157.5], [-250, 157.5], [-210, 150], [-185, 126], [-154.5, 96.4], [-118, 62], [-103, 32], [-104, 17], [-118, 10]], [[-15, 10], [-38, 18], [-60, 40], [-138, 112], [-144, 128], [-138, 144], [-118, 153], [-60, 158.6], [570, 158.6], [625, 154], [648, 140], [657, 112], [661, 78], [655, 40], [638, 18], [611, 10]], [[740, 10], [712, 18], [696, 38], [689.5, 78], [693, 112], [702, 138], [722, 155], [820, 166], [866, 166], [866, 212]]]) li(lisser(p, 4).map(q => xz(...q)), .35, Y);
    // points d'arrêt : deux traits pleins, deux tirets
    for (const [a, b, n] of [[[-528, 119], [-503.5, 96], [.68, .73]], [[-154.5, 96.4], [-138.2, 112], [-.7, .72]], [[659, 96.5], [692, 96.5], [0, 1]]]) for (let i = 0; i < 4; i++) { const f = p => xz(p[0] + n[0] * .75 * i, p[1] + n[1] * .75 * i); li([f(a), f(b)], .3, Y, i < 2 ? [.9, .9, 0] : null); }
    // parking avions
    li(ST([[-690, 213], [-109, 213]]), .35, W); li(ST([[-690, 141], [-690, 300]]), .35, W); li(ST([[-16, 214], [183, 214], [183, 221], [338, 221]]), .35, W);
    for (const k in postes) { const s = postes[k]; li(ST([[s, 213], [s, NEZ + 6]]), .3, Y); li(ST([[s - 1.6, NEZ], [s + 1.6, NEZ]]), .3, Y); for (const c of [-1, 1]) li(lisser([[s, 213], [s + c * 7, 206], [s + c * 12.6, 196], [s + c * 13.8, 186], [s + c * 11.5, 177], [s + c * 8, TAXI]], 5).map(q => xz(...q)), .25, Y);
      for (const c of [-1, 1]) texte(String(k), (a, b) => xz(s + c * 6.4 - a, 173 + b), 2.6, Y); texte(String(k), (a, b) => xz(s + 4 - a, 216 + b), 3, Y); }
    for (const k of [4, 5, 6]) { const s = postes[k]; li(ST([[s + 40, 295.5], [s + 40, 261.6], [s + 55.6, 273], [s + 55.6, 295.5]]), .3, R); for (let i = 0; i < 15; i++) { const a = s + 10 + 1.9 * i; li(ST([[a, 278], [a + 5, 262]]), .28, R); } li(ST([[s + 10, 278], [s + 41.6, 278], [s + 41.6, 262], [s + 15, 262], [s + 10, 278]]), .3, R); }
    // route de service et passage des piétons
    li(ST([[-620, 296], [-125, 296]]), .22, W); li(ST([[-620, 304.6], [-125, 304.6]]), .22, W); li(ST([[-615, 300.3], [-125, 300.3]]), .16, W, [3, 5, 0]); for (let a = -530; a < -225; a += 1.5) Q.push({ q: ST([[a, 305], [a + .6, 305], [a + .6, 307.2], [a, 307.2]]), c: W });
    return { lignes: L, surfaces: Q };
  }
  function lisser(P, n) { const O = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; O.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } O.push(P[P.length - 1]); return O; }
  /* feux de piste : [x, z, couleur, sens] ; bord blanc tous les 60 m, seuil vert, bout rouge, voies bleues */
  function feux() {
    const F = []; for (const P of [P14, P12]) { for (let d = 0; d <= P.L; d += 60) for (const c of [-1, 1]) F.push([...P.en(d, c * 24.5), 0]); for (let e = -21; e <= 21; e += 3) { F.push([...P.en(P.seuil - 3, e), 1]); F.push([...P.en(P.L + 1.5, e), 2]); F.push([...P.en(-1.5, e), 2]); F.push([...P.en(P.L - P.seuil2 + (P.seuil2 ? 3 : -1), e), 1]); } }
    const bord = [[[-690, 157], [-556, 151], [-531, 124], [-545, 74], [-622, 14]], [[-560, 26], [-500, 99], [-430, 148], [-250, 155], [-157, 98], [-100, 32]], [[-36, 16], [-136, 115], [-60, 156], [570, 156], [653, 110], [651, 40]], [[716, 18], [696, 112], [722, 153], [866, 163]]];
    for (const p of bord) for (let i = 0; i < p.length - 1; i++) { const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.max(1, Math.round(l / 28)); for (let k = 0; k < n; k++) F.push([...xz(p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n), 3]); }
    return F;
  }
  const mats = [[-619, 316], [-530, 309], [-226, 309], [0, 311], [51, 311], [94.5, 311], [153, 303], [185, 309], [259, 309], [331, 309]].map(q => xz(...q));
  const API = { xz, st, P14, P12, TAXI, NEZ, postes, passerelles, portes, axes, marques, feux, lisser, mats, tour: [-308, 229.5], manche: xz(-300, 60), source: 'SIA AD 2 FMEE (6 août 2026), IGN BD ORTHO' };
  racine.KwAeroportPlan = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
