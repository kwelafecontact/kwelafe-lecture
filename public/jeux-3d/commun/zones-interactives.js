/* Règle Kwélafé : les touchers sur les zones interactives ne se propagent pas (pas de page tournée dans Apple Books,
   pas de défilement ni de zoom accidentel). Pour les jeux dont les boutons réagissent au « click » :
   le code officiel est appliqué tel quel, puis le toucher bref est rendu au bouton sous forme de click (sinon le
   preventDefault du touchend supprimerait le click). Les boutons ajoutés plus tard sont pris en charge. */
(function () {
  var SEL = 'button, a[href], [role="button"], .zone-interactive';
  function proteger(racine) {
    (racine || document).querySelectorAll(SEL).forEach(function (element) {
      if (element.__kwZone) return; element.__kwZone = true;
      element.classList.add('zone-interactive');
      var x0 = 0, y0 = 0, court = false;
      element.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; court = true; }, { passive: true });
      element.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (Math.abs(t.clientX - x0) > 12 || Math.abs(t.clientY - y0) > 12) court = false; }, { passive: true });
      element.addEventListener('touchend', function (event) {
        event.preventDefault(); event.stopPropagation();
        if (court && !element.disabled && /^(BUTTON|A)$/.test(element.tagName) || (court && element.getAttribute('role') === 'button')) element.click();
        court = false;
      }, { passive: false });
    });
  }
  function init() {
    proteger();
    if (window.MutationObserver) new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches(SEL)) proteger(n.parentNode); proteger(n); } }); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.KwZones = { proteger: proteger };
})();
