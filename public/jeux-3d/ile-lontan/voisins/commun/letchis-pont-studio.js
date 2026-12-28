/* Kwélafé Production : pont entre les jeux du Studio et le portefeuille de letchis du site.
   Les jeux du Studio comptaient leurs letchis seulement sur l'appareil (localStorage). Quand le jeu est servi par le site
   (adresse /jeux-3d/...), ce pont envoie aussi chaque niveau réussi au portefeuille commun, comme tous les autres jeux.
   Usage : <script src="../commun/letchis-pont-studio.js" data-jeu="identifiant-du-jeu"></script> (script classique, avant le jeu),
   puis, à la fin d'un niveau réussi : window.KwLetchisSite && KwLetchisSite.partie(etoiles, 'trankil' | 'probleme').
   Le compteur local du jeu ne change pas : le portefeuille du site s'ajoute, il ne remplace rien. */
(function (g) {
  'use strict';
  var balise = document.currentScript, jeu = (balise && balise.getAttribute('data-jeu')) || '';
  var surLeSite = !!(g.location && /\/jeux-3d\//.test(g.location.pathname));
  var dernier = 0, charge = false;

  function charger() {
    if (charge || !surLeSite || !jeu) return; charge = true;
    try {
      var s = document.createElement('script'); s.type = 'module'; s.src = '/jeux-3d/commun/letchis-classique.js'; s.setAttribute('data-jeu', jeu);
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { /* le jeu continue sans le portefeuille du site */ }
  }
  // Dans les jeux du Studio, pas de pastille fixe (elle gênerait le décor de chaque jeu) : un petit message discret
  // en haut de l'écran donne les letchis gagnés, puis disparaît seul. Il ne capte aucun toucher.
  function style() {
    if (document.getElementById('kwLtStudioCss')) return;
    var st = document.createElement('style'); st.id = 'kwLtStudioCss';
    st.textContent = '#ltPastille{display:none!important}'
      + '#kwLtStudio{position:fixed;left:0;right:0;top:max(6px,env(safe-area-inset-top));z-index:60;display:flex;justify-content:center;pointer-events:none;padding:0 8px}'
      + '#kwLtStudio #ltGains{margin:0;width:auto;padding:4px 16px 4px 10px;border-radius:999px;pointer-events:none}'
      + '#kwLtStudio #ltGains .g-ligne,#kwLtStudio #ltGains .g-missions,#kwLtStudio #ltGains .g-album,#kwLtStudio #ltGains .g-info,#kwLtStudio #ltGains .g-charge,#kwLtStudio #ltGains .g-ob,#kwLtStudio #ltGains .g-saison{display:none}'
      + '#kwLtStudio #ltGains .g-total{font-size:24px}#kwLtStudio #ltGains .lt img{width:32px;height:32px}'
      + '#kwLtStudio #ltGains:has(.g-charge){display:none}';
    document.head.appendChild(st);
  }
  function zone() {
    style();
    var c = document.getElementById('kwLtStudio');
    if (!c) { c = document.createElement('div'); c.id = 'kwLtStudio'; document.body.appendChild(c); }
    return c;
  }
  g.KwLetchisSite = {
    jeu: jeu,
    /** Un niveau réussi : 1 à 3 étoiles. Sans étoile, rien n'est envoyé. Deux appels rapprochés (compteur local puis progression) ne comptent qu'une fois. */
    partie: function (etoiles, mode) {
      try {
        var e = Math.max(0, Math.min(3, etoiles | 0)); if (!e || !surLeSite) return;
        var t = Date.now(); if (t - dernier < 2500) return; dernier = t;
        var F = g.KwLetchisFin; if (!F) return;
        var c = zone(); F.envoyer(e, mode === 'probleme' ? 'probleme' : 'trankil', c);
        clearTimeout(c._t); c._t = setTimeout(function () { try { F.cacher(); } catch (x) {} }, 5500);
      } catch (e) { /* jamais d'erreur dans le jeu */ }
    },
  };
  // le portefeuille se charge dès le départ : la pastille est déjà là quand le premier niveau se termine
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { style(); charger(); }); else { style(); charger(); }
})(window);
