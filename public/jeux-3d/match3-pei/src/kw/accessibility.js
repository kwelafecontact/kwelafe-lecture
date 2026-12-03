/* KwMatch3 / Accessibility : profils graphiques adaptatifs et réduction des animations (M3-V1-037, M3-V1-038).
   DÉCISION DOCUMENTÉE : le réglage système « Réduire les animations » est IGNORÉ par défaut (décision de KWélafé, app.js ligne 26 :
   sinon aucun effet sur ses appareils). Le réglage du jeu « Mouvement réduit » est toujours respecté. Un joueur qui veut que le jeu suive
   le réglage système peut l'obtenir avec respecterSysteme = true (non branché dans l'interface en V1.0). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var QUALITES = ['safe', 'low', 'medium', 'high', 'ultra'];
  function budgetsPack() { return (M.DATA && M.DATA.kwfxEvents && M.DATA.kwfxEvents.budget) || { ultra: 160, high: 100, medium: 60, low: 24, safe: 0 }; }

  // réglage : 'auto' | 'oui' | 'non' (réglage du jeu). systemeReduit : valeur de prefers-reduced-motion.
  function reduitEffectif(o) {
    o = o || {}; var r = o.reglage || 'auto';
    if (r === 'oui') return true; if (r === 'non') return false;
    return !!(o.respecterSysteme && o.systemeReduit);
  }
  // Qualité automatique selon l'appareil. Entrées facultatives : coeurs (hardwareConcurrency), memoireGo (deviceMemory), ecranPx (largeur).
  function qualiteAuto(a) {
    a = a || {}; var c = a.coeurs, m = a.memoireGo;
    if ((c != null && c <= 2) || (m != null && m <= 2)) return 'low';
    if ((c != null && c <= 4) || (m != null && m <= 4)) return 'medium';
    if (c != null && c >= 8 && (m == null || m >= 8)) return 'high';
    return 'medium';
  }
  function profilGraphique(o) {
    o = o || {}; var red = reduitEffectif(o), q = o.qualite || 'auto';
    if (q === 'auto') q = qualiteAuto(o.appareil); if (QUALITES.indexOf(q) < 0) q = 'medium';
    if (red) q = 'safe';
    var rm = (M.DATA && M.DATA.presets && M.DATA.presets.reducedMotion) || { scaleMax: 1.025, durationMax: 90 };
    return { qualite: q, reduit: red, budgetParticules: budgetsPack()[q], secousse: !red && q !== 'safe', flash: !red && q !== 'safe',
      deformationMax: red ? rm.scaleMax : 1.35, dureeMaxMs: red ? rm.durationMax : null, pixelRatioMax: q === 'low' || q === 'safe' ? 1.5 : q === 'medium' ? 2 : 3 };
  }
  M.Accessibility = { QUALITES: QUALITES, reduitEffectif: reduitEffectif, qualiteAuto: qualiteAuto, profilGraphique: profilGraphique };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
