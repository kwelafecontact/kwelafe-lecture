/* Confort et robustesse communs aux jeux 3D Kwélafé (Studio).
   À charger en premier, sans attribut defer. Ne change rien au jeu quand tout va bien :
   - perte du contexte WebGL (iOS vide parfois la mémoire graphique) : message doux et bouton pour reprendre,
     le jeu se rétablit seul s'il le peut ;
   - boucle d'erreurs (plus de 20 erreurs en 3 s) : message « petit souci » avec bouton pour relancer,
     au lieu d'un écran figé sans explication ;
   - rotation de l'iPad ou de l'iPhone : nouveau calcul de la taille après stabilisation (iOS donne parfois l'ancienne) ;
   - retour depuis l'arrière-plan ou le cache de page : taille recalculée ;
   - pas de zoom au pincement, pas de menu contextuel ni de sélection au toucher long, pas de rebond de la page. */
(function () {
  if (window.__kwConfort) return; window.__kwConfort = true;
  var css = document.createElement('style');
  css.textContent = 'html,body{overscroll-behavior:none;-webkit-touch-callout:none;-webkit-text-size-adjust:100%}' +
    'canvas{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '#kw-confort{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:rgba(8,18,30,.78);' +
    'font-family:"Baloo 2",Nunito,system-ui,sans-serif;color:#fff;text-align:center;padding:max(20px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left))}' +
    '#kw-confort.on{display:flex}#kw-confort div{max-width:420px}#kw-confort b{display:block;font-size:26px;margin-bottom:6px}' +
    '#kw-confort span{display:block;font-size:17px;opacity:.92;margin-bottom:16px}' +
    '#kw-confort button{min-height:48px;min-width:160px;border:0;border-radius:24px;background:#ffd23f;color:#3a2a00;font:800 18px "Baloo 2",Nunito,system-ui,sans-serif;padding:0 26px;touch-action:manipulation}';
  (document.head || document.documentElement).appendChild(css);

  var boite = null;
  function montrer(titre, texte, bouton, action) {
    if (!boite) {
      boite = document.createElement('div'); boite.id = 'kw-confort'; boite.setAttribute('role', 'alertdialog');
      boite.innerHTML = '<div><b></b><span></span><button type="button"></button></div>';
      (document.body || document.documentElement).appendChild(boite);
    }
    boite.querySelector('b').textContent = titre; boite.querySelector('span').textContent = texte;
    var bt = boite.querySelector('button'); bt.textContent = bouton; bt.onclick = action;
    boite.classList.add('on');
  }
  function cacher() { if (boite) boite.classList.remove('on'); }
  function recharger() { try { location.reload(); } catch (e) { location.href = location.href; } }

  // 1. Contexte WebGL perdu : l'événement ne remonte pas, on l'écoute en capture
  var minuteurCtx = 0;
  window.addEventListener('webglcontextlost', function (e) {
    try { e.preventDefault(); } catch (x) { /* rien */ }
    clearTimeout(minuteurCtx);
    minuteurCtx = setTimeout(function () { montrer('Le dessin s’est interrompu', 'Ton appareil a repris de la mémoire. Ta progression est gardée.', 'Reprendre', recharger); }, 2500);
  }, true);
  window.addEventListener('webglcontextrestored', function () { clearTimeout(minuteurCtx); cacher(); try { dispatchEvent(new Event('resize')); } catch (e) { /* rien */ } }, true);

  // 2. Boucle d'erreurs
  var erreurs = [];
  function noter() {
    var t = Date.now(); erreurs.push(t);
    while (erreurs.length && t - erreurs[0] > 3000) erreurs.shift();
    if (erreurs.length > 20) { erreurs.length = 0; montrer('Petit souci', 'Le jeu a eu un accroc. On le relance ? Ta progression est gardée.', 'Relancer', recharger); }
  }
  window.addEventListener('error', function (e) { if (e && e.target && e.target !== window) return; noter(); });
  window.addEventListener('unhandledrejection', function () { /* les promesses ratées (son, réseau) ne gênent pas le jeu */ });

  // 3. Rotation et retours
  var t1 = 0, t2 = 0;
  function recalculer() { try { dispatchEvent(new Event('resize')); } catch (e) { /* rien */ } }
  window.addEventListener('orientationchange', function () { clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(recalculer, 250); t2 = setTimeout(recalculer, 700); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { setTimeout(recalculer, 60); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(recalculer, 120); });

  // 4. Gestes
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('contextmenu', function (e) { if (!/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) e.preventDefault(); });
})();
