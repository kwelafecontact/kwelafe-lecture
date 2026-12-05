/*!
 * KwFX V7.3 « Universal Engine » (RC9.10), branché dans KwFX comme un module de plus.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Le moteur V7.3 (kwfx-v73/kwfx-v73.browser.js) apporte : monde vivant (horloge, faim, heure), gameplay (toucher, récompense, difficulté,
 * niveaux, pédagogie, rejouabilité), gouverneur de performance (images/s, stabilité, budget), recherche et comportements (vent, animaux,
 * poissons, humains, mémoire). Il ne dessine rien lui-même : le jeu garde son rendu.
 *
 * Il se charge tout seul dans chaque jeu qui charge kwelafe-fx.js, et il est piloté par la boucle du gouverneur v5.6 :
 * AUCUNE seconde boucle requestAnimationFrame n'est ajoutée.
 *
 *   const fx = KwFX.init({ ... });
 *   fx.v73.pret()          // true quand le moteur est chargé
 *   fx.v73.etat()          // { version, perf:{fps,ticks,scale...}, monde:{age,food,hour}, statut }
 *   fx.v73.moteur          // le moteur complet : .gameplay .living .performance .research .behavior .graphics .assets
 *   fx.v73.frame(dtMs)     // pour un jeu qui a sa propre boucle et pas de gouverneur
 *   KwFX.v73.version       // '7.3-rc9.10'
 *
 * Interrupteur : KwFX.init({ v73: false }), ?kwfx73=0 dans l'adresse, ou localStorage.setItem('kwfx-v73', '0').
 * Un échec (fichier manquant, erreur du moteur) ne gêne jamais le jeu. Statut du moteur : candidat, non certifié (voir kwfx-v73/README.md).
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX V7.3 : chargez kwelafe-fx.js avant ce fichier.'); return; }
  if (KwFX.v73 && KwFX.v73.version) return;

  var VERSION = '7.3-rc9.10';
  var BASE = (function () { try { var sc = document.currentScript; return sc && sc.src ? sc.src.replace(/[^\/]*$/, '') : ''; } catch (e) { return ''; } })();
  var chargement = null;

  function voulu(opt) {
    try {
      if (opt && opt.v73 === false) return false;
      if (global.location && /[?&]kwfx73=0/.test(global.location.search)) return false;
      if (global.localStorage && global.localStorage.getItem('kwfx-v73') === '0') return false;
      return true;
    } catch (e) { return true; }
  }

  /* Le fichier du moteur (52 Ko) se charge une seule fois pour toute la page. */
  function charger() {
    if (global.KwFXV73) return Promise.resolve(true);
    if (chargement) return chargement;
    chargement = new Promise(function (ok) {
      try {
        if (!BASE || !global.document) return ok(false);
        var s = global.document.createElement('script'); s.src = BASE + 'kwfx-v73/kwfx-v73.browser.js?v=1'; s.async = true;
        s.onload = function () { ok(!!global.KwFXV73); }; s.onerror = function () { chargement = null; ok(false); };
        global.document.head.appendChild(s);
      } catch (e) { ok(false); }
    });
    return chargement;
  }

  KwFX.extension('v73', function (fx) {
    if (!voulu(fx.opt) || (fx.opt && fx.opt.support === 'epub')) return;
    var mode = (fx.opt && fx.opt.dimension === '3d') ? '3d' : '2d';
    var moteur = null, dernier = null, erreurs = 0, vivant = true, reduit = false;
    try { reduit = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* rien */ }

    function creer() {
      if (moteur || !vivant || !global.KwFXV73) return;
      try { moteur = global.KwFXV73.create({ mode: mode, reducedMotion: false, render: function () { /* le rendu reste celui du jeu */ } }); }
      catch (e) { erreurs++; moteur = null; }
    }

    var V = {
      version: VERSION,
      pret: function () { return !!moteur; },
      get moteur() { return moteur; },
      frame: function (dtMs) {
        if (!moteur || !vivant) return null;
        try { dernier = moteur.frame(Math.min(Math.max(+dtMs || 0, 0), 500)); return dernier; }
        catch (e) { if (++erreurs > 20) { vivant = false; } return null; }
      },
      etat: function () {
        return { version: VERSION, pret: !!moteur, actif: vivant, erreurs: erreurs, mode: mode,
          perf: dernier && dernier.perf || null, monde: dernier && dernier.world || null, statut: moteur ? moteur.status() : null };
      }
    };
    fx.v73 = V;
    fx._v73image = function (dtMs) { V.frame(dtMs); };   /* appelé par la boucle du gouverneur v5.6 à chaque image */

    var detruire = fx.detruire;
    if (typeof detruire === 'function') {
      fx.detruire = function () {
        vivant = false; fx._v73image = null;
        try { if (moteur) moteur.dispose(); } catch (e) { /* rien */ }
        moteur = null; return detruire.apply(fx, arguments);
      };
    }
    charger().then(creer);
  });

  KwFX.v73 = { version: VERSION, charger: charger, etat: function () { var f = KwFX._derniere; return f && f.v73 ? f.v73.etat() : { version: VERSION, pret: false }; } };
})(typeof window !== 'undefined' ? window : globalThis);
