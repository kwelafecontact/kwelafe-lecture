/*! iakwfx pour le studio Kwélafé : adaptateur opt-in, non destructif.
 * Branche iakwfx (Gardien, Maître de jeu, Mécaniques, Atelier, Maître d'œuvre) sur KwFX 5.4 d'origine et, si présent, sur KwFX+ (KwJuice).
 * Ne modifie ni legacy/ ni baseline/ : KwFX n'est jamais réécrit, iakwfx s'y accroche par fx.iakwfx(...) comme dans les jeux du site.
 * Statut : RC, non Stable. Les mesures « en direct » (images/s, toucher) restent « à confirmer » tant qu'un vrai jeu ouvert ne les a pas produites. */
(function (global) {
  'use strict';
  var FICHIERS = ['catalogue', 'iakwfx', 'maitre', 'mecaniques', 'oeuvre', 'references-biblio', 'references', 'regles'];
  function charger(base, doc) {
    doc = doc || global.document; base = base || 'iakwfx/';
    return FICHIERS.reduce(function (p, n) {
      return p.then(function () {
        return new Promise(function (ok, ko) {
          var s = doc.createElement('script'); s.src = base + n + '.js'; s.onload = ok;
          s.onerror = function () { s.remove(); ko(new Error('module iakwfx/' + n + '.js introuvable (ouvrir l’atelier depuis le dossier du studio)')); };
          doc.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  }
  /* fx : instance KwFX 5.4 ; juice : instance KwJuice facultative ; opts.def : fiche du jeu (signature, theme, public, niveauxCrees, experiencesCreees…) */
  function brancher(fx, juice, opts) {
    opts = opts || {};
    var K = global.KwFX, sur = K && K.iakwfx && K.iakwfx.sur;
    if (!fx || (typeof fx.iakwfx !== 'function' && typeof sur !== 'function')) throw new Error('iakwfx non chargé : appeler charger() d’abord');
    if (juice && global.KwJuice && !fx.__kwJuice) global.KwJuice.brancher(fx, juice);
    var ia = typeof fx.iakwfx === 'function' ? fx.iakwfx({ jeu: opts.jeu || 'studio' }) : sur(fx, { jeu: opts.jeu || 'studio' });
    var oeuvre = ia.oeuvre({ def: opts.def || {} });
    return { ia: ia, oeuvre: oeuvre, juice: !!fx.__kwJuice };
  }
  var API = { charger: charger, brancher: brancher, fichiers: FICHIERS.slice() };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.KwIakwfxStudio = API;
})(typeof window !== 'undefined' ? window : globalThis);
