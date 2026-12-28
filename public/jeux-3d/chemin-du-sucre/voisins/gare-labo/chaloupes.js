/* Le va-et-vient des chaloupes du Barachois : calcul pur, sans image, testé sous Node (tests/chaloupes.test.cjs).
   Quatre chaloupes se suivent : on charge au quai, on rame jusqu'à la goélette, on décharge, on revient. Tout se déduit de l'heure t (secondes) : rien n'est gardé d'une image à l'autre.
   SOURCES : sac de vacoa de 75 kg à double emballage et transport en chaloupe (Maillard, 1862). REPÈRES : 60 sacs par voyage, 6 rameurs et un patron, la cadence, les vitesses, l'élingue de 5 sacs. Plan : x vers le large, y vers l'ouest, mètres ; cap en radians. */
(function (hote) {
  'use strict';
  const C = { bateaux: 4, sacs: 60, kg: 75, pas: 4.8, porteurs: 7, creneau: 330, escale: 300, debut: 6, elingue: 5, rameurs: 6, long: 9.2, large: 3, acc: .08 };
  const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
  /* ---- les lieux ---- */
  const D = [-.2425, .9702], T = [-.9702, -.2425];                     /* le long du quai vers la passe ; vers la terre */
  const QUAI = [-81.50, 153.48], CAPQ = Math.atan2(D[1], D[0]), CAPN = 176 * Math.PI / 180, NAV = [24.8, 563.33];
  const ALLER = [QUAI, [-81.6, 157.6], [-80.4, 162.4], [-77.6, 169.6], [-74.6, 177], [-72.7, 184], [-69, 193], [-61, 202.5], [-47, 210], [-25, 215], [5, 217], [30, 221.5], [43.5, 234], [48, 255], [49, 300], [47, 420], [48, 515], [46, 541], [39, 556], [32.4, 561.7], NAV];
  const RETOUR = [NAV, [16.6, 563.15], [8, 561.8], [2.5, 556], [1.5, 543], [5, 520], [19, 420], [32, 300], [36, 252], [35, 233], [28, 216], [10, 207.5], [-25, 205.5], [-48, 201], [-63, 194.2], [-71.4, 186.5], [-73.8, 178.5], [-71.6, 170], [-67.2, 162], [-65.2, 154.6], [-68.6, 148.4], [-75.4, 146.2], [-78.9, 148.6], QUAI];
  function route(P, c0, c1) {                                          /* courbe lisse, puis une table à pas égal */
    const n = P.length, e = (i, k) => i < 0 ? P[0][k] - 4 * (k ? Math.sin(c0) : Math.cos(c0)) : i >= n ? P[n - 1][k] + 4 * (k ? Math.sin(c1) : Math.cos(c1)) : P[i][k], B = [];
    for (let i = 0; i < n - 1; i++) { const p = [-1, 0, 1, 2].map(d => [e(i + d, 0), e(i + d, 1)]), t = [0]; for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))); for (let q = 0; q < 40; q++) { const u = mix(t[1], t[2], q / 40), L = (a, b, ta, tb) => a.map((v, k) => (v * (tb - u) + b[k] * (u - ta)) / (tb - ta)), A = L(p[0], p[1], t[0], t[1]), E = L(p[1], p[2], t[1], t[2]), F = L(p[2], p[3], t[2], t[3]); B.push(L(L(A, E, t[0], t[2]), L(E, F, t[1], t[3]), t[1], t[2])); } }
    B.push(P[n - 1]); const S = [0]; for (let i = 1; i < B.length; i++) S.push(S[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])); const lon = S[S.length - 1], N = Math.ceil(lon / .5), X = [], Y = []; let j = 0; for (let i = 0; i <= N; i++) { const s = lon * i / N; while (j < S.length - 2 && S[j + 1] < s) j++; const k = (s - S[j]) / (S[j + 1] - S[j]); X.push(mix(B[j][0], B[j + 1][0], k)); Y.push(mix(B[j][1], B[j + 1][1], k)); }
    const pt = s => { const f = Math.max(0, Math.min(1, s / lon)) * N, i = Math.min(N - 1, Math.floor(f)); return [mix(X[i], X[i + 1], f - i), mix(Y[i], Y[i + 1], f - i)]; };
    const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), tour = a => a - 2 * Math.PI * Math.round(a / 2 / Math.PI);
    return { lon, pt, cap(s) { const w = 2.6; let c = ang(pt(Math.max(0, s - w)), pt(Math.min(lon, s + w))); const f = lisse(2, 14, s), g = lisse(.5, 9, lon - s); c = c0 + tour(c - c0) * f; return c1 + tour(c - c1) * g; }, tour };
  }
  const R = { aller: route(ALLER, CAPQ, CAPN), retour: route(RETOUR, CAPN, CAPQ) }, CYCLE = C.bateaux * C.creneau, MER = CYCLE - 2 * C.escale;
  const duree = (L, v) => L / v + v / C.acc; let V = .5; for (let a = .4, b = 3, i = 0; i < 50; i++) { V = (a + b) / 2; if (duree(R.aller.lon, V) + duree(R.retour.lon, 1.25 * V) > MER) a = V; else b = V; }
  const VIT = { aller: V, retour: 1.25 * V }, TA = duree(R.aller.lon, V), TR = MER - TA;
  function marche(q, t) { const v = VIT[q], L = R[q].lon, a = C.acc, ta = v / a, Tt = duree(L, v); if (t < ta) return [a * t * t / 2, a * t]; if (t > Tt - ta) { const r = Math.max(0, Tt - t); return [L - a * r * r / 2, a * r]; } return [a * ta * ta / 2 + v * (t - ta), v]; }
  /* ---- une chaloupe à l'heure t ---- */
  function chaloupe(k, t) {
    let u = ((t - k * C.creneau) % CYCLE + CYCLE) % CYCLE; const f = (o) => Object.assign({ k, u, coup: 0, rame: 0, v: 0, vire: 0 }, o);
    const fini = e => { const c = o => o; const n = e.sacs; e.enf = mix(.10, -.11, n / C.sacs); return c(e); };
    if (u < C.escale) { const n = Math.max(0, Math.min(C.sacs, Math.floor((u - C.debut - 2.8) / C.pas) + 1)); return fini(f({ ph: 'quai', x: QUAI[0], y: QUAI[1], cap: CAPQ, sacs: n })); }
    u -= C.escale; const nage = (q, w, sacs) => { const [s, v] = marche(q, w), r = R[q], c = r.cap(s), rame = lisse(...(q === 'aller' ? [16, 23] : [6, 13]), s) * lisse(...(q === 'aller' ? [9, 17] : [19, 27]), r.lon - s), [x, y] = r.pt(s); return fini(f({ ph: q, x, y, cap: c, s, v, sacs, rame, coup: w * (q === 'aller' ? 24 : 27) / 60, vire: r.tour(r.cap(Math.min(r.lon, s + 1.5)) - r.cap(Math.max(0, s - 1.5))) / 3 })); };
    if (u < TA) return nage('aller', u, C.sacs);
    u -= TA; if (u < C.escale) { const e = elingue(u); return fini(f({ ph: 'navire', x: NAV[0], y: NAV[1], cap: CAPN, w: u, sacs: C.sacs - C.elingue * Math.max(0, Math.min(C.sacs / C.elingue, e.n + (e.t >= 9 ? 1 : 0))) })); }
    return nage('retour', u - C.escale, 0);
  }
  function elingue(u) { const w = u - C.debut, n = Math.floor(w / 24), max = C.sacs / C.elingue; return w < 0 ? { n: 0, t: 0 } : n >= max ? { n: max, t: 0 } : { n, t: w - 24 * n }; }
  /* ---- la place des sacs dans la chaloupe : rangs de 4 ou 5, du fond vers le haut (x avant, y haut, z tribord) ---- */
  const PLACES = []; [[4, 4], [4, 5], [4, 5], [4, 1]].forEach(([a, b], h) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) PLACES.push([-2.85 + .83 * i, -.38 + .255 * h, (j - (b - 1) / 2) * .475, ((i * 7 + j * 3 + h) % 5 - 2) * .02]); });
  /* ---- les porteurs : une ronde entre la pile et le bord du quai ---- */
  const BORD = [QUAI[0] - 1.45 * D[0] + 2.3 * T[0], QUAI[1] - 1.45 * D[1] + 2.3 * T[1]], RONDE = [[12.4, .55], [8.5, .85], [4, .85], [1.6, .6], [0, .1], [1.3, -.75], [4.5, -1.05], [9, -1.05], [11.9, -.65]];
  const monde = (a, b) => [BORD[0] + T[0] * a + D[0] * b, BORD[1] + T[1] * a + D[1] * b];
  const LISTE = (() => { const n = RONDE.length, B = []; for (let i = 0; i < n; i++) for (let q = 0; q < 24; q++) { const t = q / 24, p = [-1, 0, 1, 2].map(d => RONDE[(i + d + n) % n]); B.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t))); } B.push(B[0]); const S = [0]; for (let i = 1; i < B.length; i++) S.push(S[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])); return { B, S, va: S[4 * 24], lon: S[S.length - 1] }; })();
  const surRonde = s => { s = ((s % LISTE.lon) + LISTE.lon) % LISTE.lon; let i = 1; while (LISTE.S[i] < s) i++; const k = (s - LISTE.S[i - 1]) / (LISTE.S[i] - LISTE.S[i - 1]); return [0, 1].map(c => mix(LISTE.B[i - 1][c], LISTE.B[i][c], k)); };
  const TOUR = C.porteurs * C.pas, ARRET = 3.4, MARCHE = TOUR - 2 * ARRET, VP = LISTE.va / .53 / MARCHE;
  function horloge(t) { const n = Math.floor(t / C.creneau), w = t - n * C.creneau, d = C.sacs * C.pas, c = Math.max(0, Math.min(d, w - C.debut)); return { tau: n * d + c, va: lisse(C.debut - .1, C.debut + .7, w) * (1 - lisse(C.debut + d - .7, C.debut + d + .1, w)) }; }
  function porteur(j, t) {                                              /* u : temps depuis l'arrivée au bord ; le sac n part à u = 0,8 et se pose à 2,8 */
    const { tau, va } = horloge(t), a = tau - j * C.pas, i = Math.floor(a / TOUR), u = a - i * TOUR, n = i * C.porteurs + j, retour = LISTE.lon - LISTE.va, tr = MARCHE * .47, tv = MARCHE * .53; let s, v = 0, ph;
    if (u < ARRET) { s = LISTE.va; ph = 'donne'; } else if (u < ARRET + tr) { const w = u - ARRET, r = .5, V = retour / (tr - r); s = LISTE.va + (w < r ? V * w * w / 2 / r : w > tr - r ? retour - V * (tr - w) ** 2 / 2 / r : V * (w - r / 2)); v = V * Math.min(1, w / r, (tr - w) / r); ph = 'revient'; }
    else if (u < 2 * ARRET + tr) { s = 0; ph = 'prend'; } else { const w = u - 2 * ARRET - tr, r = .5, V = LISTE.va / (tv - r); s = w < r ? V * w * w / 2 / r : w > tv - r ? LISTE.va - V * (tv - w) ** 2 / 2 / r : V * (w - r / 2); v = V * Math.min(1, w / r, (tv - w) / r); ph = 'porte'; }
    const p = surRonde(s), q = surRonde(s + .25), o = surRonde(s - .25), w = u - (ph === 'prend' ? ARRET + tr : 0); let c = Math.atan2(q[1] - o[1], q[0] - o[0]); const M = Math.atan2(T[1], T[0]); c = M + c;   /* (a, b) vaut (terre, quai) : repère direct ou non, voir monde() */
    const da = [q[0] - o[0], q[1] - o[1]], dm = [T[0] * da[0] + D[0] * da[1], T[1] * da[0] + D[1] * da[1]]; c = Math.atan2(dm[1], dm[0]); const vers = Math.atan2(-T[1], -T[0]), pile = Math.atan2(T[1], T[0]), tour = R.aller.tour, pres = (x, l) => 1 - lisse(0, l, x), dB = Math.min(Math.abs(s - LISTE.va), 9), dP = Math.min(s, LISTE.lon - s);
    c += tour(vers - c) * pres(dB, 1.1); c += tour(pile - c) * pres(dP, 1.1); const [x, y] = monde(p[0], p[1]);
    return { j, n, ph, x, y, cap: c, s, v: v * va, va, w, porte: ph === 'porte' || (ph === 'donne' && u < .8) || (ph === 'prend' && w > 2.4) };
  }
  /* le sac qui passe de main en main vers la chaloupe à quai : numéro, avancement 0 à 1 */
  function envol(t) { const { tau } = horloge(t), n = Math.floor(tau / C.pas), u = tau - n * C.pas, w = t - Math.floor(t / C.creneau) * C.creneau; return u >= .8 && u < 2.8 && w > C.debut && w < C.debut + C.sacs * C.pas ? { n: ((n % C.sacs) + C.sacs) % C.sacs, porteur: ((n % C.porteurs) + C.porteurs) % C.porteurs, k: (u - .8) / 2 } : null; }
  hote.KwChaloupes = { C, R, VIT, TA, TR, CYCLE, QUAI, NAV, CAPQ, CAPN, D, T, BORD, PLACES, monde, chaloupe, elingue, porteur, envol, horloge, lisse, mix, vitessePorteur: [LISTE.va / (MARCHE * .53 - .5), (LISTE.lon - LISTE.va) / (MARCHE * .47 - .5)] };
  if (typeof module !== 'undefined') module.exports = hote.KwChaloupes;
})(typeof window !== 'undefined' ? window : globalThis);
