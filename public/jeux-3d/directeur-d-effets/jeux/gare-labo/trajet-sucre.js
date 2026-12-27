/* Le chemin d'un sac de sucre, de la gare au navire : calcul pur, testé sous Node (tests/chemin-sucre.test.cjs). Huit scènes ; chaque scène règle l'heure de son décor (marine, port) pour que le sac suivi soit au bon endroit.
   SOURCES : 25 km/h, vitesse des trains de marchandises en 1889 (Les colonies françaises) ; sac de 75 kg (Maillard, 1862). SUPPOSÉ : le wagon arrêté devant la marine, la charrette et sa route, le nombre de sacs, les temps. */
(function (hote) {
  'use strict';
  const N = typeof module !== 'undefined', M = N ? require('./porteurs-marine.js') : hote.KwMarine, P = N ? require('./chaloupes.js') : hote.KwChaloupes, lisse = M.lisse, mix = M.mix;
  /* ---- le train : départ doux, 25 km/h, arrêt doux ---- */
  const VT = 25 / 3.6, AT = .22, train = L => { const ta = VT / AT, da = VT * ta / 2, T = L / VT + ta; return { T, a(t) { t = Math.max(0, Math.min(T, t)); return t < ta ? [AT * t * t / 2, AT * t] : t > T - ta ? [L - AT * (T - t) ** 2 / 2, AT * (T - t)] : [da + VT * (t - ta), VT]; } }; };
  /* ---- à la gare : un homme va du hangar au wagon (plan : x le long de la voie, y vers le hangar) ---- */
  const HG = [6.2, 8.35], WG = [3.55, 2.05], LG = Math.hypot(WG[0] - HG[0], WG[1] - HG[1]), TG = LG / .95 + .6;
  function porteurGare(t) { const c = Math.atan2(WG[1] - HG[1], WG[0] - HG[0]); if (t < 3.4) { const k = lisse(2.3, 3.4, t); return { ph: 'prend', w: t, x: HG[0], y: HG[1], cap: c + Math.PI * (1 - k), s: 0, v: 0, va: 1 }; } t -= 3.4; if (t < TG) { const r = .6, V = LG / (TG - r), s = t < r ? V * t * t / 2 / r : t > TG - r ? LG - V * (TG - t) ** 2 / 2 / r : V * (t - r / 2); return { ph: 'porte', w: t, x: mix(HG[0], WG[0], s / LG), y: mix(HG[1], WG[1], s / LG), cap: c, s, v: V * Math.min(1, t / r, (TG - t) / r), va: 1 }; } return { ph: 'donne', w: t - TG, x: WG[0], y: WG[1], cap: c, s: LG, v: 0, va: 1 }; }
  /* ---- la marine : le porteur 3, au moment où il prend son sac ---- */
  const JM = 3, T0M = JM * M.C.pas + M.TOUR + M.ARRET + M.TR, nM = ((Math.round((T0M + M.ARRET + M.TV - JM * M.C.pas) / M.TOUR) * M.C.porteurs + JM) % M.C.sacs + M.C.sacs) % M.C.sacs;
  /* ---- la charrette (repère de la marine) : l'avenue, puis la pente vers le quai ---- */
  const ROUTE = [[16.2, 8], [16.6, 24], [17.5, 44], [20, 62], [25, 84], [33, 108], [42.5, 130], [50.5, 147], [56.5, 160], [61, 170.5]], VC = .95;
  const route = (() => { const B = [], n = ROUTE.length, g = i => ROUTE[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) for (let q = 0; q < 12; q++) { const t = q / 12, p = [g(i - 1), g(i), g(i + 1), g(i + 2)]; B.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t))); } B.push(ROUTE[n - 1]); const S = [0]; for (let i = 1; i < B.length; i++) S.push(S[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])); const lon = S[S.length - 1]; return { lon, a(s) { s = Math.max(0, Math.min(lon, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1]); return [0, 1].map(c => mix(B[i - 1][c], B[i][c], k)); } }; })();
  const CHARGE = []; for (let h = 0; h < 2; h++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) CHARGE.push([(j - 1) * .465, .945 + .255 * h, -.47 - .845 * i - .04 * h]);   /* 18 sacs : 1 350 kg */
  const D1 = 30, D2 = 26, charrette = t => t < D1 ? 3.4 + VC * Math.max(0, t - 2) : route.lon - VC * Math.max(0, D1 + D2 - 4 - t);   /* on coupe le milieu du chemin */
  /* ---- le quai et la chaloupe : le porteur 2, un sac du dessus ---- */
  const JP = 2, cherche = () => { for (let t = P.C.creneau * 5 + 150; t < P.C.creneau * 5 + 260; t += .05) if (P.porteur(JP, t).ph !== 'prend' && P.porteur(JP, t + .05).ph === 'prend') return t + .05; }, T0P = cherche(), finP = (() => { let t = T0P; while (P.porteur(JP, t).ph !== 'donne') t += .05; return t; })();
  const vol = P.envol(finP + 1.4), nP = vol ? vol.n : 0, KB = [0, 1, 2, 3].find(k => P.chaloupe(k, finP).ph === 'quai'), depart = (() => { let t = finP; while (P.chaloupe(KB, t).ph !== 'aller') t += .25; return t; })(), arrive = (() => { let t = depart; while (P.chaloupe(KB, t).ph !== 'navire') t += .25; return t; })();
  const TE = arrive + P.C.debut + 24 * Math.floor((59 - nP) / P.C.elingue);
  const MER = [[depart + 14, 17], [depart + 84, 17], [depart + 215, 15], [arrive - 26, 22]], merA = t => { for (const [a, d] of MER) { if (t < d) return a + t; t -= d; } return MER[3][0] + MER[3][1]; };
  const SCENES = [
    { k: 'gare', d: 3.4 + TG + 3.6 }, { k: 'train', d: 0 }, { k: 'marine', d: 3.4 + M.TV + 4.4 }, { k: 'charrette', d: D1 + D2 }, { k: 'quai', d: finP - T0P + 4.6 }, { k: 'chaloupe', d: MER.reduce((a, m) => a + m[1], 0) }, { k: 'navire', d: 24 }];
  hote.KwSucre = { VT, train, HG, WG, TG, porteurGare, JM, T0M, nM, route, VC, CHARGE, D1, D2, charrette, JP, T0P, finP, nP, KB, depart, arrive, TE, MER, merA, SCENES };
  if (N) module.exports = hote.KwSucre;
})(typeof window !== 'undefined' ? window : globalThis);
