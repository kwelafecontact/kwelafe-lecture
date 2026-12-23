/*!
 * Lien « Crédits » des jeux Kwélafé : ouvre jeux/commun/credits/ depuis l'écran titre (mentions des cartes et du relief).
 *   <script src="../commun/credits-lien.js" data-ou="#tcard"></script>
 * data-ou : la carte du titre (le lien se pose à la fin) ; data-titre : n'agir que si le titre de la carte contient ce texte.
 * Aucun moteur modifié. ?credits=0 coupe.
 */
(function () {
  'use strict';
  var s = document.currentScript, ou = s && s.getAttribute('data-ou'), titre = s && s.getAttribute('data-titre');
  if (!ou || /[?&]credits=0/.test(location.search)) return;
  var page = new URL('credits/index.html', s.src).href, attente = 0;
  function poser() {
    attente = 0;
    Array.prototype.forEach.call(document.querySelectorAll(ou), function (c) {
      if (c.querySelector('[data-kw-credits]')) return;
      if (titre && !Array.prototype.some.call(c.querySelectorAll('h1,h2,h3,b'), function (h) { return h.textContent.indexOf(titre) >= 0; })) return;
      var a = document.createElement('a');
      a.href = page; a.textContent = 'Crédits'; a.setAttribute('data-kw-credits', '');
      a.style.cssText = 'display:block;box-sizing:border-box;width:112px;min-height:44px;margin:4px auto 0;padding:11px 0;font:600 14px/22px system-ui,sans-serif;text-align:center;color:inherit;text-decoration:underline;touch-action:manipulation;position:relative;pointer-events:auto';
      ['pointerdown', 'touchstart', 'click'].forEach(function (e) { a.addEventListener(e, function (ev) { ev.stopPropagation(); }, { passive: true }); });
      c.appendChild(a);
    });
  }
  function bientot() { if (!attente) attente = setTimeout(poser, 150); }
  function debut() { poser(); if (window.MutationObserver) new MutationObserver(bientot).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', debut); else debut();
})();
