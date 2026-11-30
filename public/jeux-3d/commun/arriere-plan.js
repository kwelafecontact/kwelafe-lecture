/* Arrière-plan : quand l'onglet est caché ou l'écran verrouillé, tous les contextes audio du jeu sont suspendus,
   puis relancés au retour. À charger AVANT le code du jeu (il suit les AudioContext créés ensuite).
   Les jeux qui utilisent kwelafe.js ou le gestionnaire de performances ont déjà la même règle : inutile pour eux. */
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || AC.__kwSuivi) return;
  var liste = [], etaient = [];
  function Suivi(a) { var c = new AC(a); liste.push(c); return c; }
  Suivi.prototype = AC.prototype; Suivi.__kwSuivi = true;
  window.AudioContext = Suivi; if (window.webkitAudioContext) window.webkitAudioContext = Suivi;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      etaient = liste.filter(function (c) { return c.state === 'running'; });
      etaient.forEach(function (c) { try { c.suspend(); } catch (e) { /* rien */ } });
    } else {
      etaient.forEach(function (c) { try { if (c.state !== 'closed') c.resume(); } catch (e) { /* rien */ } });
      etaient = [];
    }
  });
})();
