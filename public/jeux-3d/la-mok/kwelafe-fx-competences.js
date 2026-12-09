/*!
 * KwFX Compétences v1.0 « Cent savoir-faire » : le registre des 100 compétences ajoutées au cœur de KwFX le 7 décembre 2026.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Chaque compétence est une petite fonction qui marche seule (aucune dépendance), testée, et décrite pour qu'iakwfx puisse la choisir.
 * Cinq familles de 20 (plus le lot 6 « savoirs » venu du web) : pedagogie, confort, performance, sensation, reunion (fichiers kwelafe-fx-competences-*.js, à charger après celui-ci).
 *
 *   KwFX_COMPETENCES.liste('pedagogie')        // [{ id, famille, titre, resume, quand }] (toutes les familles sans argument)
 *   KwFX_COMPETENCES.consulter('ressort')      // la fiche complète d'une compétence
 *   KwFX_COMPETENCES.appliquer('ressort', ...) // exécute la compétence ; les arguments sont ceux décrits dans sa fiche (resume)
 *   KwFX_COMPETENCES.chercher('lune')          // retrouver une compétence par mot-clé (titre, résumé, quand)
 *   KwFX_COMPETENCES.verifier()                // contrôle interne : { total, familles, erreurs }
 *
 * Règles de la maison : aucune récompense cachée, aucun minuteur qui culpabilise, aucune voix ; les textes sont doux et sans tirets longs.
 * Si KwFX.iakwfx.savoirs est chargé, chaque famille y est inscrite (sujet « competences-<famille> »).
 */
(function (global, usine) {
  'use strict';
  var M = usine(global);
  if (typeof module === 'object' && module.exports) module.exports = M;
  global.KwFX_COMPETENCES = global.KwFX_COMPETENCES || M;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  var reg = {}, ordre = [];
  var FAMILLES = { pedagogie: 'Apprendre en jouant', confort: 'Confort et accessibilité', performance: 'Fluidité et légèreté', sensation: 'Sensation de jeu', reunion: 'La Réunion et le monde', savoirs: 'Savoirs venus du web (lot 6, sources citées)' };

  function ajouter(liste) {
    liste.forEach(function (c) {
      if (!c || !c.id || !c.famille || !c.titre || !c.resume || !c.quand || typeof c.appliquer !== 'function') throw new Error('compétence incomplète : ' + (c && c.id));
      if (!FAMILLES[c.famille]) throw new Error('famille inconnue : ' + c.famille);
      if (reg[c.id]) throw new Error('compétence en double : ' + c.id);
      reg[c.id] = c; ordre.push(c.id);
    });
    return ordre.length;
  }
  function fiche(c) { var f = { id: c.id, famille: c.famille, titre: c.titre, resume: c.resume, quand: c.quand }; if (c.source) f.source = c.source; return f; }
  function liste(famille) { return ordre.filter(function (id) { return !famille || reg[id].famille === famille; }).map(function (id) { return fiche(reg[id]); }); }
  function consulter(id) { return reg[id] ? fiche(reg[id]) : null; }
  function appliquer(id) {
    var c = reg[id]; if (!c) throw new Error('compétence inconnue : ' + id);
    return c.appliquer.apply(null, Array.prototype.slice.call(arguments, 1));
  }
  function sansAccent(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function chercher(mot) {
    var m = sansAccent(mot || ''); if (!m) return [];
    return liste().filter(function (c) { return sansAccent(c.id + ' ' + c.titre + ' ' + c.resume + ' ' + c.quand).indexOf(m) >= 0; });
  }
  function verifier() {
    var erreurs = [], par = {};
    ordre.forEach(function (id) { var c = reg[id]; par[c.famille] = (par[c.famille] || 0) + 1; if (/—/.test(c.titre + c.resume + c.quand)) erreurs.push(id + ' : tiret long'); });
    return { total: ordre.length, familles: par, erreurs: erreurs };
  }
  function inscrireSavoirs() {
    var S = global.KwFX && global.KwFX.iakwfx && global.KwFX.iakwfx.savoirs; if (!S || !S.ajouter) return false;
    Object.keys(FAMILLES).forEach(function (f) {
      var l = liste(f); if (!l.length) return;
      S.ajouter({
        sujet: 'competences-' + f, version: 1, date: '2026-12-07', moduleNom: 'KwFX_COMPETENCES',
        resume: FAMILLES[f] + ' : ' + l.length + ' compétences (' + l.map(function (c) { return c.id; }).join(', ') + ')',
        sources: (M.SOURCES && M.SOURCES[f]) || ['Documentation KwFX : documentation/KWFX-COMPETENCES.md'],
        regles: ['Appeler KwFX_COMPETENCES.consulter(id) avant d\'utiliser une compétence.', 'Aucune récompense cachée, aucun minuteur qui culpabilise, aucune voix.'].concat((M.REGLES && M.REGLES[f]) || []),
        pieges: ['Mesuré dans Node et Chromium seulement : à vérifier sur iPhone et iPad.']
      });
    });
    return true;
  }
  var M = { version: 1.1, FAMILLES: FAMILLES, SOURCES: {}, REGLES: {}, ajouter: ajouter, liste: liste, consulter: consulter, appliquer: appliquer, chercher: chercher, verifier: verifier, inscrireSavoirs: inscrireSavoirs };
  return M;
});
