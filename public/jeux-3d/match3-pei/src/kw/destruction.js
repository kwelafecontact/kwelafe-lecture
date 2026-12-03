/* KwMatch3 / Destruction : signatures de destruction (M3-V1-034). Données uniquement : ce module décrit CE QUI se casse,
   KwFX Next décide comment le montrer. Les noms de destruction sont ceux déjà utilisés par ia.js (famille « destruction » de KwFX Next). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var FAMILLES = ['organique', 'liquide', 'dissolution', 'poussiere', 'fragmentation', 'prismatique', 'multicouche'];
  var PAR_FRAGMENTATION = {
    organique: { effets: ['organique', 'liquide'], projectionJus: true, pulpe: true, graines: true, coque: false, secondaires: ['gouttes'] },
    dissolution: { effets: ['dissolution', 'poussiere'], projectionJus: false, pulpe: false, graines: false, coque: false, secondaires: ['poussiere'] },
    fragmentation: { effets: ['fragmentation'], projectionJus: false, pulpe: false, graines: false, coque: true, secondaires: ['eclats'] },
    prismatique: { effets: ['prismatique'], projectionJus: false, pulpe: false, graines: false, coque: false, secondaires: ['etincelles'] }
  };
  var ONDES_CHOC = { fusee_h: { rayonCases: 1.2, forme: 'ligne' }, fusee_v: { rayonCases: 1.2, forme: 'ligne' }, volcan: { rayonCases: 1.5, forme: 'disque' }, eclair: { rayonCases: 0.8, forme: 'point' }, prisme: { rayonCases: 2, forme: 'disque' } };
  // Pièces animées individuellement par vague (le reste est couvert par l'effet de groupe). Mêmes valeurs que fx.js BUDGET_DETRUIRE.
  var BUDGET = { safe: 0, low: 5, medium: 10, high: 16, ultra: 24 };
  function signature(pieceId) {
    var p = M.FruitPhysics ? M.FruitPhysics.profil(pieceId) : { typeFragmentation: 'organique', couleurPulpe: '#FFD27A', typeJus: 'jus', resistanceCoque: 0.3 };
    var base = PAR_FRAGMENTATION[p.typeFragmentation] || PAR_FRAGMENTATION.organique;
    return { piece: pieceId, fragmentation: p.typeFragmentation, effets: base.effets.slice(), projectionJus: base.projectionJus, typeJus: p.typeJus, couleur: p.couleurPulpe, pulpe: base.pulpe, graines: base.graines, coque: base.coque || p.resistanceCoque >= 0.6, secondaires: base.secondaires.slice(), resistanceCoque: p.resistanceCoque };
  }
  function ondeChoc(pouvoir) { return ONDES_CHOC[pouvoir] || null; }
  function budget(qualite, reduit) { if (reduit) return 0; return BUDGET[qualite] != null ? BUDGET[qualite] : BUDGET.medium; }
  M.Destruction = { FAMILLES: FAMILLES, BUDGET: BUDGET, signature: signature, ondeChoc: ondeChoc, budget: budget };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
