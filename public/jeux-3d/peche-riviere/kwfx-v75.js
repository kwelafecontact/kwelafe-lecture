/* Pêche de rivière : branchement du moteur KwFX (V7.5 Unified, cœur 5.7) et d'iakwfx.
   Tout est facultatif : une erreur ici ne gêne jamais le jeu. Aucune voix, aucun achat, aucune pression. */
(function () {
  'use strict';
  var fx = window.__kwPecheFx;
  if (!fx) return;
  var $ = function (i) { return document.getElementById(i); };
  var etat = { rendu: null, champ: null, etal: '', mix: false, ia: null };
  var ETAL = { auto: 'lagon', clear: 'lagon', wind: 'lagon', rain: 'aquarelle', storm: 'cyclone', flood: 'cyclone', recovery: 'aube' };

  function gouv() { try { return fx._gouverneur || null; } catch (e) { return null; } }
  function palier() { try { var g = gouv(); return g ? g.palier() : 5; } catch (e) { return 5; } }

  function heureJeu() {
    try { var g = typeof game !== 'undefined' ? game : null; if (g && g.duree && g.t >= 0) return 9 + 8.5 * Math.min(1, g.t / g.duree); } catch (e) {}
    return 11;
  }
  /* Rendu (étalonnage des couleurs, vignette, grain) et Tourbillon (souffle dans les particules) : seulement si l'appareil suit (palier 3 ou plus). */
  function majV5() {
    try {
      var ok = palier() >= 2, scene = $('stage');
      if (ok && !etat.rendu && scene && typeof fx.rendu2d === 'function') {
        etat.rendu = fx.rendu2d({ cible: scene, etalonnage: 'lagon', vignette: 0.18, grain: palier() >= 5 ? 0.03 : 0 });
        etat.etal = 'lagon';
      }
      if (!ok && etat.rendu) { etat.rendu.liberer(); etat.rendu = null; }
      if (ok && !etat.champ && typeof fx.champs === 'function') {
        var c = fx.champs();
        etat.champ = { c: c, h: [c.turbulence({ force: 45, echelle: 0.008 }), c.souffle({ angle: 0.1, force: 30 })] };
      }
      if (!ok && etat.champ) { etat.champ.h.forEach(function (h) { try { h.retirer(); } catch (e) {} }); etat.champ = null; }
      var sel = $('river-weather-mode'), mode = sel ? sel.value : 'auto', e = ETAL[mode] || 'lagon';
      var beau = (mode === 'auto' || mode === 'clear' || mode === 'wind');
      if (etat.rendu && beau && typeof etat.rendu.heure === 'function') {
        /* Beau temps : la journée avance pendant la partie (9 h le matin, 17 h 30 au soir), lumière dorée vers la fin. */
        var h = heureJeu(), cle = 'h' + Math.round(h * 3);
        if (cle !== etat.etal) { etat.etal = cle; etat.rendu.heure(h, 2500); try { window.__kwpDecor && window.__kwpDecor.heure(h); } catch (x) {} }
      } else if (etat.rendu && e !== etat.etal) { etat.etal = e; etat.rendu.etalonnage(e, 1500); try { window.__kwpDecor && window.__kwpDecor.heure(12); } catch (x) {} }
      if (!etat.mix && typeof fx.mixage === 'function') { fx.mixage().piece('foret'); etat.mix = true; }
    } catch (e) { /* jamais bloquant */ }
  }

  /* Record affiché avant la partie (première raison de rejouer) */
  var REC = 'kw-peche-record';
  function lireRecord() { try { return parseInt(localStorage.getItem(REC) || '0', 10) || 0; } catch (e) { return 0; } }
  function afficherRecord() {
    var st = $('kwp-start'); if (!st) return;
    var r = $('kwp-record');
    if (!r) { r = document.createElement('span'); r.id = 'kwp-record'; r.className = 'kwp-sub'; st.appendChild(r); }
    var v = lireRecord();
    r.textContent = v > 0 ? 'Ton record : ' + v + ' points' : 'Pas encore de record : à toi de jouer !';
  }
  /* Boutons du bassin : au moins 10 px entre eux, texte lisible, cibles de 44 px */
  var css = document.createElement('style');
  css.textContent = '#kwp-record{display:block;margin-top:8px;color:#ffe9a8}#kw-v2-bar{gap:12px}#kw-v2-bar button,#kw-campaign-actions button{min-height:44px;margin:2px 0}#kw-campaign-actions{display:flex;flex-wrap:wrap;gap:12px}#kw-save-settings button,#kw-save-settings label{font-size:15px;min-height:44px}#kw-save-settings button{margin:8px 0}@media (max-width:520px) and (orientation:portrait){#ltPastille{left:106px!important;transform:none!important;height:38px!important;padding:0 10px 0 4px!important}#ltPastille .serie{display:none!important}#ltPastille img{width:28px!important;height:28px!important}}';
  document.head.appendChild(css);
  afficherRecord();
  try { var d = document.createElement('script'); d.src = '/jeux-3d/peche-riviere/decor.js?v=2'; d.async = true; document.head.appendChild(d); } catch (e) {}
  try { var j = document.createElement('script'); j.src = '/jeux-3d/peche-riviere/jeu.js?v=2'; j.async = true; document.head.appendChild(j); } catch (e) {}

  /* Réponses du moteur aux gestes du jeu : chaque petite victoire a son effet. */
  function enrober(nom, apres) {
    try {
      var P = Riviere.prototype, o = P[nom];
      if (typeof o !== 'function' || o.__kw75) return;
      var n = function () {
        var av = { prises: this.prises | 0, gmax: this.gmax | 0, serie: this.serieMax | 0 };
        var r = o.apply(this, arguments);
        try { apres(this, av); } catch (e) {}
        return r;
      };
      n.__kw75 = 1; P[nom] = n;
    } catch (e) { /* jamais bloquant */ }
  }
  function ev(nom, o) { try { fx.evenement(nom, o || {}); } catch (e) {} }
  enrober('rater', function () { ev('erreur'); });
  enrober('attraper', function (g, av) {
    if ((g.prises | 0) <= av.prises) return;
    try { if (etat.rendu) etat.rendu.impact(0.22); if (window.__kwpDecor) window.__kwpDecor.eclat(); } catch (x) {}
    if ((g.serieMax | 0) > av.serie && g.serieMax % 3 === 0) ev('combo');
    else if ((g.gmax | 0) > av.gmax && g.prises >= 3) ev('record');
  });
  enrober('finir', function (g) {
    var ok = g.pts >= g.objectif;
    try { if (g.prises > 0 && g.pts > lireRecord()) { localStorage.setItem(REC, String(Math.round(g.pts))); ev('record'); } afficherRecord(); } catch (x) {}
    ev(ok ? 'victoire' : (g.pts >= g.objectif * 0.8 ? 'presque' : 'erreur'));
    /* Letchis communs : les letchis gagnés ici s'ajoutent à ceux des autres jeux. */
    try {
      if (window.KwLetchisFin) {
        var e = !ok ? 0 : (g.pts >= Math.round(g.objectif * 1.9) ? 3 : g.pts >= Math.round(g.objectif * 1.4) ? 2 : 1);
        var m = $('mode'), main = document.querySelector('main');
        window.KwLetchisFin.envoyer(e, m && m.value === 'probleme' ? 'probleme' : 'trankil', main, $('result'));
      }
    } catch (x) {}
  });
  var rej = $('restart');
  if (rej) rej.addEventListener('click', function () { try { window.KwLetchisFin && window.KwLetchisFin.cacher(); } catch (e) {} });

  /* iakwfx : ergonomie (zones de toucher, marges), Maître de jeu (mesure le plaisir de jeu, ajoute ou retire de petits effets). */
  try {
    if (typeof fx.iakwfx === 'function') {
      etat.ia = fx.iakwfx({ jeu: 'peche-riviere' });
      if (window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) etat.ia.maitre({ auto: true, journal: false, sans: ['relanceCreux', 'etincelleSurprise'] });
      setTimeout(function () { try { etat.ia.corrigerBoutons(); } catch (e) {} }, 1500);
    }
  } catch (e) { etat.ia = null; }

  window.__kwPecheIa = etat.ia;
  majV5();
  setInterval(majV5, 2000);
  window.__kwPecheV75 = function () { return { rendu: !!etat.rendu, champs: !!etat.champ, mixage: etat.mix, palier: palier(), ia: !!etat.ia, unifie: window.KwFX && window.KwFX.unified && window.KwFX.unified.version }; };
})();
