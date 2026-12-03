/* KwMatch3 : identité de version. Ne passe à « Stable » que lorsque tous les critères d'acceptation sont validés (voir Documentation/CERTIFICATION-V1.0.md). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  M.Version = { produit: 'KwMatch3', version: '1.0.1-rc1', etape: 'V1.0 Stability & Premium Foundation + niveaux 101 à 150', statut: 'Release Candidate', date: '2026-12-03', base: 'kwelafe-lecture@7751f71', suivante: null };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
