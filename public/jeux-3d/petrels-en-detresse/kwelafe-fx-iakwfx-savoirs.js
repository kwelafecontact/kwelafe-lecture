/*!
 * iakwfx « Savoirs » v1.0 : la mémoire graphique de KwFX. Tout ce qu'iakwfx apprend en créant un jeu est rangé ici, dans le cœur du moteur,
 * pour pouvoir le reproduire plus tard dans n'importe quel autre jeu. Un savoir = un sujet, des sources, des règles, des pièges, un module qui l'applique.
 * Kwélafé Production · kwelafeproduction.com
 *
 *   KwFX.iakwfx.savoirs.liste()                  // les sujets connus : [{ sujet, version, date, module, resume }]
 *   KwFX.iakwfx.savoirs.consulter('sol')         // le savoir complet (sources, types, règles, pièges)
 *   KwFX.iakwfx.savoirs.avantDeCreer('sol')      // la liste à suivre AVANT de créer : références à chercher, règles, preuves à produire
 *   KwFX.iakwfx.savoirs.appliquer('sol', THREE, renderer, materiau, options)   // applique le module associé
 *   KwFX.iakwfx.savoirs.ajouter({ sujet, version, date, resume, sources, regles, pieges, module })   // ranger un nouveau savoir
 *
 * Règle de la maison : un savoir appris dans un jeu ne reste jamais dans ce jeu. On l'ajoute ici, on l'écrit dans la documentation du moteur
 * et on prévoit un test. Chargement : après kwelafe-fx-sol.js et kwelafe-fx-flore-biblio.js (et les futurs modules de savoir ; chacun s'inscrit aussi lui-même si ce fichier est déjà chargé). Ce fichier ne dépend pas d'iakwfx.js.
 */
(function (global) {
  'use strict';
  var registre = {}, modules = {};
  function ajouter(s, module) {
    if (!s || !s.sujet) throw new Error('savoir sans sujet');
    registre[s.sujet] = s; if (module) modules[s.sujet] = module; return s;
  }
  function liste() { return Object.keys(registre).map(function (k) { var s = registre[k]; return { sujet: s.sujet, version: s.version, date: s.date, module: s.moduleNom || '', resume: s.resume }; }); }
  function consulter(sujet) { return registre[sujet] || null; }
  function avantDeCreer(sujet) {
    var s = registre[sujet]; if (!s) return null;
    return {
      sujet: sujet,
      referencesAChercher: 'Chercher sur le net des photos et des fiches de référence réelles (' + (s.types ? s.types.map(function (t) { return t.nom; }).join(', ') : 'les éléments du sujet') + ') AVANT de produire, viser les détails.',
      sources: s.sources || [], regles: s.regles || [], pieges: s.pieges || [],
      preuves: ['Captures à ras du sol en paysage ET en portrait, plusieurs lieux, sans élément qui se chevauche.', 'Test automatique du module (node tests/sol.test.cjs).', 'Mesure d\'images par seconde ; ne pas déclarer Stable sans test sur iPhone et iPad.']
    };
  }
  function appliquer(sujet) {
    var m = modules[sujet]; if (!m || typeof m.appliquer !== 'function') throw new Error('Aucun module pour le savoir « ' + sujet + ' »');
    return m.appliquer.apply(m, Array.prototype.slice.call(arguments, 1));
  }
  var API = { version: '1.0', ajouter: ajouter, liste: liste, consulter: consulter, avantDeCreer: avantDeCreer, appliquer: appliquer };
  global.KwFX_SAVOIRS = API;
  if (global.KwFX) { global.KwFX.iakwfx = global.KwFX.iakwfx || {}; global.KwFX.iakwfx.savoirs = API; }
  if (global.KwFX_FLORE_BIBLIO && global.KwFX_FLORE_BIBLIO.savoir) ajouter(global.KwFX_FLORE_BIBLIO.savoir, global.KwFX_FLORE_BIBLIO);
  if (global.KwFX_VOL && global.KwFX_VOL.savoir) ajouter(global.KwFX_VOL.savoir, global.KwFX_VOL);
  if (global.KwFX_SURVIE && global.KwFX_SURVIE.savoir) ajouter(global.KwFX_SURVIE.savoir, global.KwFX_SURVIE);
  if (global.KwFX_FAUNE && global.KwFX_FAUNE.savoir) ajouter(global.KwFX_FAUNE.savoir, global.KwFX_FAUNE);
  if (global.KwFX_PLAISIR && global.KwFX_PLAISIR.savoir) ajouter(global.KwFX_PLAISIR.savoir, global.KwFX_PLAISIR);
  if (global.KwFX_SOL) { global.KwFX_SOL.savoir.moduleNom = 'kwelafe-fx-sol.js'; ajouter(global.KwFX_SOL.savoir, global.KwFX_SOL); }
  if (global.KwProgression && global.KwProgression.savoir) ajouter(global.KwProgression.savoir, global.KwProgression);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
