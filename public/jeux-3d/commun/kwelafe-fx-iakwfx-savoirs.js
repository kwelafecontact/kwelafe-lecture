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
    if (s && !s.sujet && registre.vol) return completer('vol', s);   // sous-module du vol (météo, vie de l'île)
    if (!s || !s.sujet) throw new Error('savoir sans sujet');
    registre[s.sujet] = s; if (module) modules[s.sujet] = module; return s;
  }
  // Un sous-module (météo, vie de l'île) complète un savoir existant au lieu d'en ouvrir un nouveau.
  function completer(sujet, extra) {
    var base = registre[sujet]; if (!base || !extra) return base || null;
    ['regles', 'pieges', 'sources'].forEach(function (k) { if (extra[k]) base[k] = (base[k] || []).concat(extra[k].filter(function (x) { return (base[k] || []).indexOf(x) < 0; })); });
    return base;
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
  var API = { version: '1.0', ajouter: ajouter, completer: completer, liste: liste, consulter: consulter, avantDeCreer: avantDeCreer, appliquer: appliquer };
  global.KwFX_SAVOIRS = API;
  if (global.KwFX) { global.KwFX.iakwfx = global.KwFX.iakwfx || {}; global.KwFX.iakwfx.savoirs = API; }
  if (global.KwFX_FLORE_BIBLIO && global.KwFX_FLORE_BIBLIO.savoir) ajouter(global.KwFX_FLORE_BIBLIO.savoir, global.KwFX_FLORE_BIBLIO);
  if (global.KwFX_VOL && global.KwFX_VOL.savoir) ajouter(global.KwFX_VOL.savoir, global.KwFX_VOL);
  if (global.KwFX_SURVIE && global.KwFX_SURVIE.savoir) ajouter(global.KwFX_SURVIE.savoir, global.KwFX_SURVIE);
  if (global.KwFX_SOL) { global.KwFX_SOL.savoir.moduleNom = 'kwelafe-fx-sol.js'; ajouter(global.KwFX_SOL.savoir, global.KwFX_SOL); }
  if (global.KwFX_FORET_DENSE && global.KwFX_FORET_DENSE.savoir) ajouter(global.KwFX_FORET_DENSE.savoir, global.KwFX_FORET_DENSE);
  if (global.KwFX_CASCADE && global.KwFX_CASCADE.savoir) ajouter(global.KwFX_CASCADE.savoir, global.KwFX_CASCADE);
  if (global.KwFX_MONDE3D && global.KwFX_MONDE3D.savoir) ajouter(global.KwFX_MONDE3D.savoir, global.KwFX_MONDE3D);
  if (global.KwFX_FAUNE && global.KwFX_FAUNE.savoir) ajouter(global.KwFX_FAUNE.savoir, global.KwFX_FAUNE);
  if (global.KwFX_OISEAUX && global.KwFX_OISEAUX.savoir) ajouter(global.KwFX_OISEAUX.savoir, global.KwFX_OISEAUX);
  if (global.KwFX_GUEPES && global.KwFX_GUEPES.savoir) ajouter(global.KwFX_GUEPES.savoir, global.KwFX_GUEPES);
  if (global.KwFX_PLAISIR && global.KwFX_PLAISIR.savoir) ajouter(global.KwFX_PLAISIR.savoir, global.KwFX_PLAISIR);
  if (global.KwProgression && global.KwProgression.savoir) ajouter(global.KwProgression.savoir, global.KwProgression);
  if (global.KwFX_BOUCLES && global.KwFX_BOUCLES.savoir) ajouter(global.KwFX_BOUCLES.savoir, global.KwFX_BOUCLES);
  if (global.KwFX_BEAUTE && global.KwFX_BEAUTE.savoir) ajouter(global.KwFX_BEAUTE.savoir, global.KwFX_BEAUTE);
  if (global.KwFX_CINEMA && global.KwFX_CINEMA.savoir) ajouter(global.KwFX_CINEMA.savoir, global.KwFX_CINEMA);
  if (global.KwFX_CIEL && global.KwFX_CIEL.savoir) ajouter(global.KwFX_CIEL.savoir, global.KwFX_CIEL);
  if (global.KwFX_BANC && global.KwFX_BANC.savoir) ajouter(global.KwFX_BANC.savoir, global.KwFX_BANC);
  if (global.KwFX_VOL_METEO && global.KwFX_VOL_METEO.savoir) completer('vol', global.KwFX_VOL_METEO.savoir);
  if (global.KwFX_VOL_SON && global.KwFX_VOL_SON.savoir) ajouter(global.KwFX_VOL_SON.savoir, global.KwFX_VOL_SON);
  if (global.KwFX_VOL_VIVANT && global.KwFX_VOL_VIVANT.savoir) completer('vol', global.KwFX_VOL_VIVANT.savoir);
  // Savoirs sans objet savoir propre : rangés ici pour que avantDeCreer() les connaisse.
  if (global.KwFX_QUIZ) ajouter({ sujet: 'quiz éducatif', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-quiz.js',
    resume: 'Banques de questions sourcées, tirage sans répétition, progression par jeu, jalons 50/100/150, fenêtre autonome portrait et paysage ; letchis via l\'événement kwletchis.',
    sources: ['kwelafe-quiz-agriculture.js', 'kwelafe-quiz-eau.js', 'kwelafe-quiz-nature.js', 'kwelafe-quiz-risques.js', 'kwelafe-quiz-routes.js'],
    regles: ['Un jeu Kwélafé a au minimum 150 questions ou niveaux : charger les banques thématiques du cœur au lieu de les écrire dans le jeu.', 'La bonne réponse est déclarée en premier, le module mélange.', 'Un fait par question, une explication courte, aucune punition.'],
    pieges: ['Ne pas recopier le module dans le jeu : charger commun/kwelafe-fx-quiz.js.', 'Vérifier chaque fait réunionnais sur une source avant d\'ajouter une question.'] }, global.KwFX_QUIZ);
  if (global.KwFX_SONOTHEQUE) ajouter({ sujet: 'sonothèque', version: global.KwFX_SONOTHEQUE.version || '1.1', date: '2026-12-07', moduleNom: 'kwelafe-fx-sonotheque.js',
    resume: 'Catalogue des bruitages et musiques instrumentales des jeux, par groupe et catégorie (kwfx-sons/biblio/). Jamais de voix.',
    regles: ['Chercher un son existant dans la sonothèque avant d\'en générer un nouveau.', 'Bruitages et ambiances seulement, jamais de voix ni de minuteur qui culpabilise.'],
    pieges: ['Le chemin de base est kwfx-sons/biblio/ : copier le dossier avec le jeu s\'il est servi hors du site.'] }, global.KwFX_SONOTHEQUE);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
