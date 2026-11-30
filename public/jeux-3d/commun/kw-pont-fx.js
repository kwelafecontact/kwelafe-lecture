/* Pont KwFX pour les jeux qui ont leur propre code (Tap Tap Moustik, Le marché des jus…).
   Script classique, à charger avant le jeu. Il charge kwelafe-fx.js (un seul fichier commun) si la page ne l'a pas fait,
   met les événements en attente tant que KwFX n'est pas prêt, et ne rejoue aucun son (sons: false : le jeu garde les siens).
     KwPontFx.ev('bonne');                          // un événement KwFX
     KwPontFx.son('prise');                         // un son du jeu traduit en événement (table KwPontFx.table)
     KwPontFx.lier(objetSon, { tape: 'bonne' });    // enveloppe les fonctions d'un objet de sons */
(function () {
  var fx = null, essaye = false, file = [], base = (document.currentScript && document.currentScript.src) || '';
  var P = window.KwPontFx = {
    table: { prise: 'bonne', panier: 'bonne', caisse: 'bonus', niveau: 'niveau', etoile: 'bonus', dore: 'pepite', faux: 'erreur', guepe: 'erreur', fache: 'erreur',
             tape: 'bonne', oups: 'erreur', pique: 'erreur', vide: 'bonne', gong: 'presque' },
    ev: function (type, d) {
      if (!fx) { charger(); if (file.length < 6) file.push([type, d]); return; }
      try { fx.evenement(type, d || {}); } catch (e) { /* un effet raté ne bloque jamais le jeu */ }
    },
    son: function (nom) { var t = P.table[nom]; if (t) P.ev(t); },
    lier: function (objet, table) {
      Object.keys(table).forEach(function (nom) {
        var f = objet[nom]; if (typeof f !== 'function') return;
        objet[nom] = function () { var r = f.apply(this, arguments); P.ev(table[nom]); return r; };
      });
    }
  };
  function demarrer() {
    try {
      fx = window.KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', sons: false, messages: true, dprMax: 1.5 });
      file.splice(0).forEach(function (e) { P.ev(e[0], e[1]); });
    } catch (e) { fx = null; }
  }
  function charger() {
    if (essaye) return; essaye = true;
    if (window.KwFX) return demarrer();
    var s = document.createElement('script');
    s.src = base.replace(/[^\/]*$/, '') + 'kwelafe-fx.js?v=46'; s.async = true; s.onload = demarrer;
    document.head.appendChild(s);
  }
  window.addEventListener('pointerdown', charger, { once: true, capture: true });
  setTimeout(charger, 1500);
})();
