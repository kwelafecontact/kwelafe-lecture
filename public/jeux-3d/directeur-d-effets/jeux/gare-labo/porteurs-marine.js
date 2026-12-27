/* Les porteurs de la marine : du tas de sacs posé près du wagon jusqu'à l'entrepôt. Calcul pur, testé sous Node (tests/marine.test.cjs) ; tout se déduit de l'heure t (secondes).
   SOURCE : sac de vacoa de 75 kg (Maillard, 1862) ; à Saint-Paul, des hommes portaient les marchandises sur la tête. SUPPOSÉ : ce trajet, le nombre d'hommes et la cadence.
   Plan : zéro au coin sud-ouest de l'entrepôt, x vers la rue Royale, y vers la mer, mètres ; cap en radians. */
(function (hote) {
  'use strict';
  const C = { porteurs: 9, pas: 7, sacs: 36, kg: 75 }, lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, tour = a => a - 2 * Math.PI * Math.round(a / 2 / Math.PI);
  /* la ronde : 0 = le tas, puis le portail, la cour, l'appentis léger, la porte ; ARR = l'arrivée devant la pile ; retour par l'autre côté */
  const RONDE = [[-4.55, -3.0], [-3.1, -2.35], [-2.35, -.4], [-3.0, 2.2], [-3.95, 6.5], [-4.2, 11], [-3.95, 14.6], [-2.9, 16.55], [-1.2, 16.62], [.5, 16.62], [1.55, 16.75], [2.25, 17.1], [1.5, 17.5], [.3, 17.42], [-1.3, 17.42], [-3.2, 17.5], [-4.9, 15.9], [-5.35, 11], [-5.1, 6.5], [-4.3, 2.4], [-3.5, .1], [-3.95, -1.9]], ARR = 11;
  const n = RONDE.length, B = [], S = [0];
  for (let i = 0; i < n; i++) for (let q = 0; q < 16; q++) { const p = [-1, 0, 1, 2].map(d => RONDE[(i + d + n) % n]), t = [0]; for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))); const u = mix(t[1], t[2], q / 16), L = (a, b, ta, tb) => a.map((v, k) => (v * (tb - u) + b[k] * (u - ta)) / (tb - ta)), a = L(p[0], p[1], t[0], t[1]), e = L(p[1], p[2], t[1], t[2]), f = L(p[2], p[3], t[2], t[3]); B.push(L(L(a, e, t[0], t[2]), L(e, f, t[1], t[3]), t[1], t[2])); }
  B.push(B[0]); for (let i = 1; i < B.length; i++) S.push(S[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]));
  const LON = S[S.length - 1], VA = S[ARR * 16];
  const sur = s => { s = ((s % LON) + LON) % LON; let i = 1; while (S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1]); return [0, 1].map(c => mix(B[i - 1][c], B[i][c], k)); };
  const TOUR = C.porteurs * C.pas, ARRET = 3.4, MARCHE = TOUR - 2 * ARRET, TV = MARCHE * .53, TR = MARCHE - TV, CYCLE = C.sacs * C.pas;
  const allure = (L, T, w) => { const r = .6, V = L / (T - r); return [w < r ? V * w * w / 2 / r : w > T - r ? L - V * (T - w) ** 2 / 2 / r : V * (w - r / 2), V * Math.max(0, Math.min(1, w / r, (T - w) / r))]; };
  function porteur(j, t) {
    const a = t - j * C.pas, i = Math.floor(a / TOUR), u = a - i * TOUR; let s, v = 0, ph, w = u;
    if (u < ARRET) { s = VA; ph = 'donne'; } else if (u < ARRET + TR) { const r = allure(LON - VA, TR, u - ARRET); s = VA + r[0]; v = r[1]; ph = 'revient'; }
    else if (u < 2 * ARRET + TR) { s = 0; ph = 'prend'; w = u - ARRET - TR; } else { const r = allure(VA, TV, u - 2 * ARRET - TR); s = r[0]; v = r[1]; ph = 'porte'; }
    const p = sur(s), q = sur(s + .25), o = sur(s - .25), dB = Math.abs(s - VA), dP = Math.min(s, LON - s), pres = (x, l) => 1 - lisse(0, l, x); let c = Math.atan2(q[1] - o[1], q[0] - o[0]);
    c += tour(0 - c) * pres(dB, 1.1); c += tour(Math.PI * 1.02 - c) * pres(dP, 1.3);
    return { j, n: i * C.porteurs + j, ph, x: p[0], y: p[1], cap: c, s, v, va: 1, w };
  }
  /* le sac n : à 0,8 s il quitte la tête, à 2,8 s il est sur la pile de l'entrepôt */
  function envol(t) { const m = Math.floor(t / C.pas), u = t - m * C.pas; return u >= .8 && u < 2.8 ? { n: ((m % C.sacs) + C.sacs) % C.sacs, porteur: ((m % C.porteurs) + C.porteurs) % C.porteurs, k: (u - .8) / 2 } : null; }
  function ranges(t) { const m = Math.floor(t / C.pas), u = t - m * C.pas; return ((m % C.sacs) + C.sacs) % C.sacs + (u >= 2.8 ? 1 : 0); }      /* sacs déjà rangés, de 0 à 36 ; puis un autre tas */
  const LEVE = ARRET + TR + .7;                                                                                  /* le moment où un porteur soulève son sac, dans son tour */
  function pris(t) { return ((Math.floor((t + TOUR - LEVE) / C.pas) + 1) % C.sacs + C.sacs) % C.sacs; }                  /* sacs déjà enlevés du tas */
  /* la pile : 4 rangs de 9 sacs ; [x, y, hauteur, quart de tour] */
  const PLACES = []; for (let h = 0; h < 4; h++) for (let i = 0; i < 9; i++) PLACES.push([3.25 + .02 * ((i * 5 + h) % 3), 15.1 + .5 * i, .04 + .255 * h, ((i * 3 + h * 2) % 5 - 2) * .02]);
  const TAS = []; for (let h = 0; h < 4; h++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) TAS.push([-5.42 - .84 * i - .03 * h, -3.02 + (k - 1) * .47 - .25 * i, .02 + .255 * h, ((i * 5 + k * 3 + h) % 5 - 2) * .025]);
  hote.KwMarine = { C, RONDE, LON, VA, TOUR, TV, TR, CYCLE, LEVE, ARRET, PLACES, TAS, porteur, envol, ranges, pris, sur, lisse, mix, tour, vitesses: [VA / (TV - .6), (LON - VA) / (TR - .6)] };
  if (typeof module !== 'undefined') module.exports = hote.KwMarine;
})(typeof window !== 'undefined' ? window : globalThis);
