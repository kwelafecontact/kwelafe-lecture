/* KwMatch3 / KwJuicy : interface publique de la satisfaction visuelle (M3-V1-032, M3-V1-033). V1.0 = interface + fonctions pures.
   Le rendu actuel (motion.js) reste en place ; KwJuicy lit les mêmes données (data.js presets) pour qu'un futur moteur
   puisse le remplacer sans changer les appelants. Toutes les fonctions sont pures et déterministes. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var API = ['etat', 'interpoler', 'squashStretch', 'ondeImpact', 'rebonds', 'versReduit'];
  function borne(v, a, b) { v = +v; if (v !== v) return a; return v < a ? a : v > b ? b : v; } // NaN -> borne basse : jamais de NaN propagé au rendu
  function presets() { return (M.DATA && M.DATA.presets) || { states: {}, reducedMotion: { scaleMax: 1.025, durationMax: 90 } }; }
  function elast(id) { var p = M.FruitPhysics ? M.FruitPhysics.profil(id) : { elasticite: 1, amplitudeDeformation: 1 }; return p.elasticite * p.amplitudeDeformation; }

  // Réduit une valeur d'échelle vers 1 (mouvement réduit) : jamais plus de scaleMax d'écart.
  function versReduit(s) { var mx = presets().reducedMotion.scaleMax - 1; return 1 + borne(s - 1, -mx, mx); }

  // État nommé (press, release, drag, swap, invalid, match, fall, land) pour une pièce.
  // Renvoie { nom, ms, keyframes:[[t 0..1, sx, sy]...] }. Les déformations sont proportionnelles à l'élasticité du fruit.
  function etat(nom, pieceId, opts) {
    opts = opts || {}; var st = presets().states[nom]; if (!st) return null;
    var k = elast(pieceId), red = !!opts.reduit, ms = st.ms || st.msMin || 0, kf;
    if (st.keyframes) kf = st.keyframes.map(function (f) { return [f[0], 1 + (f[1] - 1) * k, 1 + (f[2] - 1) * k]; });
    else if (st.sx != null) kf = [[0, 1, 1], [1, 1 + (st.sx - 1) * k, 1 + (st.sy - 1) * k]];
    else if (st.stretch != null) kf = [[0, 1, 1], [1, 1 - st.compression * k, 1 + st.stretch * k]];
    else kf = [[0, 1, 1], [1, 1, 1]];
    if (red) { kf = kf.map(function (f) { return [f[0], versReduit(f[1]), versReduit(f[2])]; }); ms = Math.min(ms, presets().reducedMotion.durationMax); }
    return { nom: nom, ms: ms, keyframes: kf, reduit: red };
  }
  function interpoler(kf, t) {
    t = borne(t, 0, 1); if (!kf || !kf.length) return [1, 1];
    for (var i = 1; i < kf.length; i++) if (t <= kf[i][0]) { var a = kf[i - 1], b = kf[i], u = b[0] === a[0] ? 1 : (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    var l = kf[kf.length - 1]; return [l[1], l[2]];
  }
  // Étirement dans le sens du mouvement avec conservation de l'aire visuelle (sx * sy = 1).
  function squashStretch(vitesse, pieceId, opts) {
    var k = elast(pieceId), s = borne(Math.abs(vitesse) * 0.12 * k, 0, 0.35);
    if (opts && opts.reduit) s = Math.min(s, presets().reducedMotion.scaleMax - 1);
    return { sx: 1 / (1 + s), sy: 1 + s };
  }
  // Onde d'impact : rayon (en cases) et durée selon la force 0..1 et la masse.
  function ondeImpact(force, pieceId, opts) {
    var m = M.FruitPhysics ? M.FruitPhysics.profil(pieceId).masseIndicative : 1, f = borne(force, 0, 1);
    var o = { rayonCases: +(0.6 + 1.8 * f * Math.sqrt(m)).toFixed(3), dureeMs: Math.round(160 + 220 * f), attenuation: 0.55 };
    if (opts && opts.reduit) { o.rayonCases = Math.min(o.rayonCases, 0.5); o.dureeMs = Math.min(o.dureeMs, presets().reducedMotion.durationMax); }
    return o;
  }
  // Rebonds amortis : liste finie [{t, amplitude}] (au plus 5), amplitude décroissante, stabilisation à tempsStabilisationMs.
  function rebonds(pieceId, hauteur, opts) {
    var p = M.FruitPhysics ? M.FruitPhysics.profil(pieceId) : { intensiteRebond: 1, tempsStabilisationMs: 285 };
    var out = [], a = borne(hauteur, 0, 1) * 0.35 * p.intensiteRebond, n = 0, t = 0, dur = p.tempsStabilisationMs;
    if (opts && opts.reduit) return [];
    while (a > 0.01 && n < 5) { t += dur * Math.pow(0.55, n) * 0.5; out.push({ t: Math.round(t), amplitude: +a.toFixed(4) }); a *= 0.45; n++; }
    return out;
  }
  M.Juicy = { API: API, etat: etat, interpoler: interpoler, squashStretch: squashStretch, ondeImpact: ondeImpact, rebonds: rebonds, versReduit: versReduit };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
